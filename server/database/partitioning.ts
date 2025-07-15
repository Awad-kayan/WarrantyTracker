import { logger } from '../utils/logger';
import { redisCache, CACHE_TTL } from '../cache/redisCache';
import { pool } from '../db';
import { format } from 'date-fns';

// Partition configuration
interface PartitionConfig {
  tableName: string;
  partitionType: 'range' | 'hash' | 'list';
  partitionColumn: string;
  partitionInterval: 'monthly' | 'weekly' | 'daily' | 'yearly';
  retentionPeriod?: number; // in days
  enabled: boolean;
}

// Partition management
interface PartitionInfo {
  schemaName: string;
  tableName: string;
  partitionName: string;
  partitionExpression: string;
  rowCount: number;
  sizeBytes: number;
  createdAt: Date;
  lastAccessed: Date;
}

class DatabasePartitioning {
  private partitionConfigs: Map<string, PartitionConfig> = new Map();
  private partitionInfo: Map<string, PartitionInfo[]> = new Map();

  constructor() {
    this.initializePartitionConfigs();
    this.schedulePartitionMaintenance();
  }

  // Initialize partition configurations
  private initializePartitionConfigs(): void {
    const defaultConfigs: PartitionConfig[] = [
      {
        tableName: 'devices',
        partitionType: 'range',
        partitionColumn: 'received_date',
        partitionInterval: 'monthly',
        retentionPeriod: 365, // 1 year
        enabled: true,
      },
      {
        tableName: 'agent_tickets',
        partitionType: 'range',
        partitionColumn: 'created_at',
        partitionInterval: 'monthly',
        retentionPeriod: 180, // 6 months
        enabled: true,
      },
      {
        tableName: 'status_logs',
        partitionType: 'range',
        partitionColumn: 'created_at',
        partitionInterval: 'weekly',
        retentionPeriod: 90, // 3 months
        enabled: true,
      },
      {
        tableName: 'deliveries',
        partitionType: 'range',
        partitionColumn: 'delivered_at',
        partitionInterval: 'monthly',
        retentionPeriod: 365, // 1 year
        enabled: true,
      },
      {
        tableName: 'internal_notes',
        partitionType: 'range',
        partitionColumn: 'created_at',
        partitionInterval: 'monthly',
        retentionPeriod: 180, // 6 months
        enabled: true,
      },
    ];

    defaultConfigs.forEach(config => {
      this.partitionConfigs.set(config.tableName, config);
    });

    logger.info('Partition configurations initialized', { count: this.partitionConfigs.size });
  }

  // Schedule partition maintenance
  private schedulePartitionMaintenance(): void {
    // Run maintenance daily at 2 AM
    const runMaintenance = () => {
      const now = new Date();
      if (now.getHours() === 2 && now.getMinutes() === 0) {
        this.performPartitionMaintenance();
      }
    };

    setInterval(runMaintenance, 60000); // Check every minute
    
    // Run initial maintenance after 30 seconds
    setTimeout(() => this.performPartitionMaintenance(), 30000);
  }

  // Create partitioned table
  async createPartitionedTable(tableName: string): Promise<void> {
    const config = this.partitionConfigs.get(tableName);
    if (!config || !config.enabled) {
      logger.warn('Partition config not found or disabled', { tableName });
      return;
    }

    try {
      // Check if table is already partitioned
      const existingPartitions = await this.getExistingPartitions(tableName);
      if (existingPartitions.length > 0) {
        logger.info('Table is already partitioned', { tableName, partitionCount: existingPartitions.length });
        return;
      }

      // Create master table with partitioning
      const masterTableDDL = await this.generateMasterTableDDL(tableName, config);
      await pool.query(masterTableDDL);

      // Create initial partitions
      await this.createInitialPartitions(tableName, config);

      logger.info('Partitioned table created successfully', { tableName });
    } catch (error) {
      logger.error('Failed to create partitioned table', { tableName, error: error.message });
      throw error;
    }
  }

  // Generate master table DDL
  private async generateMasterTableDDL(tableName: string, config: PartitionConfig): Promise<string> {
    // Get existing table structure
    const tableInfo = await pool.query(`
      SELECT column_name, data_type, is_nullable, column_default, character_maximum_length
      FROM information_schema.columns
      WHERE table_name = $1
      ORDER BY ordinal_position
    `, [tableName]);

    if (tableInfo.rows.length === 0) {
      throw new Error(`Table ${tableName} does not exist`);
    }

    // Generate column definitions
    const columnDefs = tableInfo.rows.map(row => {
      let columnDef = `${row.column_name} ${row.data_type}`;
      
      if (row.character_maximum_length) {
        columnDef += `(${row.character_maximum_length})`;
      }
      
      if (row.is_nullable === 'NO') {
        columnDef += ' NOT NULL';
      }
      
      if (row.column_default) {
        columnDef += ` DEFAULT ${row.column_default}`;
      }
      
      return columnDef;
    }).join(',\n  ');

    // Generate partition clause
    let partitionClause = '';
    switch (config.partitionType) {
      case 'range':
        partitionClause = `PARTITION BY RANGE (${config.partitionColumn})`;
        break;
      case 'hash':
        partitionClause = `PARTITION BY HASH (${config.partitionColumn})`;
        break;
      case 'list':
        partitionClause = `PARTITION BY LIST (${config.partitionColumn})`;
        break;
    }

    return `
      CREATE TABLE ${tableName}_partitioned (
        ${columnDefs}
      ) ${partitionClause};
    `;
  }

  // Create initial partitions
  private async createInitialPartitions(tableName: string, config: PartitionConfig): Promise<void> {
    const currentDate = new Date();
    const partitionsToCreate = this.calculateInitialPartitions(currentDate, config);

    for (const partition of partitionsToCreate) {
      await this.createPartition(tableName, partition.name, partition.rangeStart, partition.rangeEnd);
    }
  }

  // Calculate initial partitions
  private calculateInitialPartitions(currentDate: Date, config: PartitionConfig): Array<{
    name: string;
    rangeStart: string;
    rangeEnd: string;
  }> {
    const partitions: Array<{ name: string; rangeStart: string; rangeEnd: string }> = [];
    
    // Create partitions for past, current, and future periods
    for (let i = -3; i <= 3; i++) {
      const date = new Date(currentDate);
      
      let rangeStart: Date;
      let rangeEnd: Date;
      let partitionName: string;
      
      switch (config.partitionInterval) {
        case 'monthly':
          date.setMonth(date.getMonth() + i);
          rangeStart = new Date(date.getFullYear(), date.getMonth(), 1);
          rangeEnd = new Date(date.getFullYear(), date.getMonth() + 1, 1);
          partitionName = `${config.tableName}_${format(rangeStart, 'yyyy_MM')}`;
          break;
        case 'weekly':
          date.setDate(date.getDate() + (i * 7));
          rangeStart = new Date(date);
          rangeStart.setDate(date.getDate() - date.getDay());
          rangeEnd = new Date(rangeStart);
          rangeEnd.setDate(rangeStart.getDate() + 7);
          partitionName = `${config.tableName}_${format(rangeStart, 'yyyy_ww')}`;
          break;
        case 'daily':
          date.setDate(date.getDate() + i);
          rangeStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
          rangeEnd = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
          partitionName = `${config.tableName}_${format(rangeStart, 'yyyy_MM_dd')}`;
          break;
        case 'yearly':
          date.setFullYear(date.getFullYear() + i);
          rangeStart = new Date(date.getFullYear(), 0, 1);
          rangeEnd = new Date(date.getFullYear() + 1, 0, 1);
          partitionName = `${config.tableName}_${format(rangeStart, 'yyyy')}`;
          break;
      }
      
      partitions.push({
        name: partitionName,
        rangeStart: rangeStart.toISOString(),
        rangeEnd: rangeEnd.toISOString(),
      });
    }
    
    return partitions;
  }

  // Create single partition
  private async createPartition(tableName: string, partitionName: string, rangeStart: string, rangeEnd: string): Promise<void> {
    try {
      const createPartitionSQL = `
        CREATE TABLE ${partitionName} PARTITION OF ${tableName}_partitioned
        FOR VALUES FROM ('${rangeStart}') TO ('${rangeEnd}');
      `;
      
      await pool.query(createPartitionSQL);
      
      // Create indexes on partition
      await this.createPartitionIndexes(partitionName, tableName);
      
      logger.debug('Partition created', { partitionName, rangeStart, rangeEnd });
    } catch (error) {
      if (error.code !== '42P07') { // Ignore "already exists" errors
        logger.error('Failed to create partition', { partitionName, error: error.message });
        throw error;
      }
    }
  }

  // Create indexes on partition
  private async createPartitionIndexes(partitionName: string, tableName: string): Promise<void> {
    const config = this.partitionConfigs.get(tableName);
    if (!config) return;

    try {
      // Create index on partition column
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_${partitionName}_${config.partitionColumn}
        ON ${partitionName} (${config.partitionColumn});
      `);

      // Create additional indexes based on table type
      const additionalIndexes = this.getAdditionalIndexes(tableName);
      for (const index of additionalIndexes) {
        await pool.query(`
          CREATE INDEX IF NOT EXISTS idx_${partitionName}_${index.name}
          ON ${partitionName} (${index.columns.join(', ')});
        `);
      }
    } catch (error) {
      logger.error('Failed to create partition indexes', { partitionName, error: error.message });
    }
  }

  // Get additional indexes for table
  private getAdditionalIndexes(tableName: string): Array<{ name: string; columns: string[] }> {
    const indexMap: Record<string, Array<{ name: string; columns: string[] }>> = {
      devices: [
        { name: 'customer_id', columns: ['customer_id'] },
        { name: 'status', columns: ['status'] },
        { name: 'assigned_technician_id', columns: ['assigned_technician_id'] },
      ],
      agent_tickets: [
        { name: 'device_id', columns: ['device_id'] },
        { name: 'priority', columns: ['priority'] },
        { name: 'status', columns: ['status'] },
      ],
      status_logs: [
        { name: 'device_id', columns: ['device_id'] },
        { name: 'changed_by', columns: ['changed_by'] },
      ],
      deliveries: [
        { name: 'device_id', columns: ['device_id'] },
        { name: 'collector_name', columns: ['collector_name'] },
      ],
      internal_notes: [
        { name: 'device_id', columns: ['device_id'] },
        { name: 'created_by', columns: ['created_by'] },
        { name: 'priority', columns: ['priority'] },
      ],
    };

    return indexMap[tableName] || [];
  }

  // Get existing partitions
  private async getExistingPartitions(tableName: string): Promise<PartitionInfo[]> {
    try {
      const result = await pool.query(`
        SELECT 
          schemaname,
          tablename,
          pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size,
          pg_total_relation_size(schemaname||'.'||tablename) as size_bytes
        FROM pg_tables 
        WHERE tablename LIKE $1
        ORDER BY tablename;
      `, [`${tableName}_%`]);

      return result.rows.map(row => ({
        schemaName: row.schemaname,
        tableName: tableName,
        partitionName: row.tablename,
        partitionExpression: '', // Would need additional query to get this
        rowCount: 0, // Would need additional query to get this
        sizeBytes: parseInt(row.size_bytes) || 0,
        createdAt: new Date(),
        lastAccessed: new Date(),
      }));
    } catch (error) {
      logger.error('Failed to get existing partitions', { tableName, error: error.message });
      return [];
    }
  }

  // Perform partition maintenance
  async performPartitionMaintenance(): Promise<void> {
    logger.info('Starting partition maintenance');

    try {
      for (const [tableName, config] of this.partitionConfigs) {
        if (!config.enabled) continue;

        await this.createFuturePartitions(tableName, config);
        await this.dropOldPartitions(tableName, config);
        await this.updatePartitionStatistics(tableName);
      }

      logger.info('Partition maintenance completed successfully');
    } catch (error) {
      logger.error('Partition maintenance failed', { error: error.message });
    }
  }

  // Create future partitions
  private async createFuturePartitions(tableName: string, config: PartitionConfig): Promise<void> {
    const currentDate = new Date();
    const futurePartitions = this.calculateFuturePartitions(currentDate, config);

    for (const partition of futurePartitions) {
      // Check if partition already exists
      const exists = await this.partitionExists(partition.name);
      if (!exists) {
        await this.createPartition(tableName, partition.name, partition.rangeStart, partition.rangeEnd);
      }
    }
  }

  // Calculate future partitions
  private calculateFuturePartitions(currentDate: Date, config: PartitionConfig): Array<{
    name: string;
    rangeStart: string;
    rangeEnd: string;
  }> {
    const partitions: Array<{ name: string; rangeStart: string; rangeEnd: string }> = [];
    
    // Create partitions for next 3 periods
    for (let i = 1; i <= 3; i++) {
      const date = new Date(currentDate);
      
      let rangeStart: Date;
      let rangeEnd: Date;
      let partitionName: string;
      
      switch (config.partitionInterval) {
        case 'monthly':
          date.setMonth(date.getMonth() + i);
          rangeStart = new Date(date.getFullYear(), date.getMonth(), 1);
          rangeEnd = new Date(date.getFullYear(), date.getMonth() + 1, 1);
          partitionName = `${config.tableName}_${format(rangeStart, 'yyyy_MM')}`;
          break;
        case 'weekly':
          date.setDate(date.getDate() + (i * 7));
          rangeStart = new Date(date);
          rangeStart.setDate(date.getDate() - date.getDay());
          rangeEnd = new Date(rangeStart);
          rangeEnd.setDate(rangeStart.getDate() + 7);
          partitionName = `${config.tableName}_${format(rangeStart, 'yyyy_ww')}`;
          break;
        case 'daily':
          date.setDate(date.getDate() + i);
          rangeStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
          rangeEnd = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
          partitionName = `${config.tableName}_${format(rangeStart, 'yyyy_MM_dd')}`;
          break;
        case 'yearly':
          date.setFullYear(date.getFullYear() + i);
          rangeStart = new Date(date.getFullYear(), 0, 1);
          rangeEnd = new Date(date.getFullYear() + 1, 0, 1);
          partitionName = `${config.tableName}_${format(rangeStart, 'yyyy')}`;
          break;
      }
      
      partitions.push({
        name: partitionName,
        rangeStart: rangeStart.toISOString(),
        rangeEnd: rangeEnd.toISOString(),
      });
    }
    
    return partitions;
  }

  // Drop old partitions
  private async dropOldPartitions(tableName: string, config: PartitionConfig): Promise<void> {
    if (!config.retentionPeriod) return;

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - config.retentionPeriod);

    const existingPartitions = await this.getExistingPartitions(tableName);
    
    for (const partition of existingPartitions) {
      const partitionDate = this.extractPartitionDate(partition.partitionName, config);
      
      if (partitionDate && partitionDate < cutoffDate) {
        await this.dropPartition(partition.partitionName);
      }
    }
  }

  // Extract partition date from name
  private extractPartitionDate(partitionName: string, config: PartitionConfig): Date | null {
    try {
      const parts = partitionName.split('_');
      const datePart = parts.slice(-1)[0]; // Get last part
      
      switch (config.partitionInterval) {
        case 'monthly':
          // Format: table_2024_01
          const [year, month] = datePart.split('_');
          return new Date(parseInt(year), parseInt(month) - 1, 1);
        case 'weekly':
          // Format: table_2024_01 (week number)
          const [weekYear, week] = datePart.split('_');
          return new Date(parseInt(weekYear), 0, 1 + (parseInt(week) - 1) * 7);
        case 'daily':
          // Format: table_2024_01_15
          const [dayYear, dayMonth, day] = datePart.split('_');
          return new Date(parseInt(dayYear), parseInt(dayMonth) - 1, parseInt(day));
        case 'yearly':
          // Format: table_2024
          return new Date(parseInt(datePart), 0, 1);
      }
    } catch (error) {
      logger.error('Failed to extract partition date', { partitionName, error: error.message });
    }
    
    return null;
  }

  // Check if partition exists
  private async partitionExists(partitionName: string): Promise<boolean> {
    try {
      const result = await pool.query(`
        SELECT 1 FROM pg_tables WHERE tablename = $1 LIMIT 1;
      `, [partitionName]);
      
      return result.rows.length > 0;
    } catch (error) {
      logger.error('Failed to check partition existence', { partitionName, error: error.message });
      return false;
    }
  }

  // Drop partition
  private async dropPartition(partitionName: string): Promise<void> {
    try {
      await pool.query(`DROP TABLE IF EXISTS ${partitionName};`);
      logger.info('Partition dropped', { partitionName });
    } catch (error) {
      logger.error('Failed to drop partition', { partitionName, error: error.message });
    }
  }

  // Update partition statistics
  private async updatePartitionStatistics(tableName: string): Promise<void> {
    try {
      const partitions = await this.getExistingPartitions(tableName);
      
      for (const partition of partitions) {
        await pool.query(`ANALYZE ${partition.partitionName};`);
      }
      
      logger.debug('Partition statistics updated', { tableName, partitionCount: partitions.length });
    } catch (error) {
      logger.error('Failed to update partition statistics', { tableName, error: error.message });
    }
  }

  // Get partition statistics
  async getPartitionStatistics(tableName: string): Promise<{
    totalPartitions: number;
    totalSize: number;
    totalRows: number;
    partitions: PartitionInfo[];
  }> {
    const cacheKey = `partition_stats:${tableName}`;
    const cached = await redisCache.get(cacheKey);
    if (cached) return cached;

    try {
      const partitions = await this.getExistingPartitions(tableName);
      
      // Get detailed statistics for each partition
      const detailedPartitions = await Promise.all(partitions.map(async (partition) => {
        const rowCountResult = await pool.query(`
          SELECT COUNT(*) as count FROM ${partition.partitionName};
        `);
        
        return {
          ...partition,
          rowCount: parseInt(rowCountResult.rows[0]?.count || '0'),
        };
      }));

      const stats = {
        totalPartitions: detailedPartitions.length,
        totalSize: detailedPartitions.reduce((sum, p) => sum + p.sizeBytes, 0),
        totalRows: detailedPartitions.reduce((sum, p) => sum + p.rowCount, 0),
        partitions: detailedPartitions,
      };

      await redisCache.set(cacheKey, stats, CACHE_TTL.MEDIUM);
      return stats;
    } catch (error) {
      logger.error('Failed to get partition statistics', { tableName, error: error.message });
      throw error;
    }
  }

  // Get partition configuration
  getPartitionConfig(tableName: string): PartitionConfig | null {
    return this.partitionConfigs.get(tableName) || null;
  }

  // Update partition configuration
  updatePartitionConfig(tableName: string, config: Partial<PartitionConfig>): void {
    const existingConfig = this.partitionConfigs.get(tableName);
    if (existingConfig) {
      const updatedConfig = { ...existingConfig, ...config };
      this.partitionConfigs.set(tableName, updatedConfig);
      logger.info('Partition configuration updated', { tableName, config: updatedConfig });
    }
  }

  // Get all partition configurations
  getAllPartitionConfigs(): PartitionConfig[] {
    return Array.from(this.partitionConfigs.values());
  }

  // Initialize all configured partitions
  async initializeAllPartitions(): Promise<void> {
    logger.info('Initializing all partitions');
    
    for (const [tableName, config] of this.partitionConfigs) {
      if (config.enabled) {
        try {
          await this.createPartitionedTable(tableName);
        } catch (error) {
          logger.error('Failed to initialize partition', { tableName, error: error.message });
        }
      }
    }
    
    logger.info('All partitions initialized');
  }
}

// Create singleton instance
export const databasePartitioning = new DatabasePartitioning();

// Export types for use in other modules
export type { PartitionConfig, PartitionInfo };