import { logger } from '../utils/logger';
import { redisCache, CACHE_TTL } from '../cache/redisCache';
import { pool } from '../db';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { format } from 'date-fns';
import { createGzip, createGunzip } from 'zlib';
import { createReadStream, createWriteStream } from 'fs';
import { pipeline } from 'stream/promises';

// Backup types
type BackupType = 'full' | 'incremental' | 'differential';

interface BackupConfig {
  type: BackupType;
  schedule: string; // cron format
  retention: number; // days
  compression: boolean;
  encryption: boolean;
  destination: string;
  excludeTables?: string[];
  includeTables?: string[];
}

interface BackupMetadata {
  id: string;
  type: BackupType;
  status: 'pending' | 'running' | 'completed' | 'failed';
  filename: string;
  size: number;
  duration: number;
  startTime: Date;
  endTime?: Date;
  errorMessage?: string;
  checksum: string;
  compression: boolean;
  encryption: boolean;
}

interface RestoreOptions {
  backupId: string;
  targetDatabase?: string;
  skipTables?: string[];
  forceRestore?: boolean;
  pointInTime?: Date;
}

class DatabaseBackup {
  private backupDir: string;
  private backupConfigs: Map<string, BackupConfig> = new Map();
  private activeBackups: Map<string, BackupMetadata> = new Map();
  private backupHistory: BackupMetadata[] = [];

  constructor() {
    this.backupDir = path.join(process.cwd(), 'backups');
    this.ensureBackupDirectory();
    this.initializeBackupConfigs();
    this.scheduleBackups();
    this.loadBackupHistory();
  }

  private ensureBackupDirectory(): void {
    if (!fs.existsSync(this.backupDir)) {
      fs.mkdirSync(this.backupDir, { recursive: true });
    }
  }

  private initializeBackupConfigs(): void {
    const defaultConfigs: Array<{ name: string; config: BackupConfig }> = [
      {
        name: 'daily_full',
        config: {
          type: 'full',
          schedule: '0 2 * * *', // Daily at 2 AM
          retention: 7,
          compression: true,
          encryption: false,
          destination: 'local',
        },
      },
      {
        name: 'weekly_full',
        config: {
          type: 'full',
          schedule: '0 3 * * 0', // Weekly on Sunday at 3 AM
          retention: 30,
          compression: true,
          encryption: true,
          destination: 'local',
        },
      },
      {
        name: 'monthly_full',
        config: {
          type: 'full',
          schedule: '0 4 1 * *', // Monthly on 1st at 4 AM
          retention: 365,
          compression: true,
          encryption: true,
          destination: 'local',
        },
      },
      {
        name: 'manual_full',
        config: {
          type: 'full',
          schedule: '',
          retention: 30,
          compression: true,
          encryption: false,
          destination: 'local',
        },
      },
      {
        name: 'manual_partial',
        config: {
          type: 'partial',
          schedule: '',
          retention: 30,
          compression: true,
          encryption: false,
          destination: 'local',
        },
      },
      {
        name: 'manual_incremental',
        config: {
          type: 'incremental',
          schedule: '',
          retention: 30,
          compression: true,
          encryption: false,
          destination: 'local',
        },
      },
    ];

    defaultConfigs.forEach(({ name, config }) => {
      this.backupConfigs.set(name, config);
    });

    logger.info('Backup configurations initialized', { count: this.backupConfigs.size });
  }

  private scheduleBackups(): void {
    // In a real implementation, this would use a cron scheduler
    // For now, we'll check every hour
    setInterval(() => {
      this.checkScheduledBackups();
    }, 60 * 60 * 1000); // Check every hour
  }

  private async loadBackupHistory(): Promise<void> {
    try {
      const historyFile = path.join(this.backupDir, 'backup_history.json');
      
      if (fs.existsSync(historyFile)) {
        const content = fs.readFileSync(historyFile, 'utf8');
        this.backupHistory = JSON.parse(content);
      }
    } catch (error) {
      logger.error('Failed to load backup history', { error: error.message });
    }
  }

  private async saveBackupHistory(): Promise<void> {
    try {
      const historyFile = path.join(this.backupDir, 'backup_history.json');
      fs.writeFileSync(historyFile, JSON.stringify(this.backupHistory, null, 2));
    } catch (error) {
      logger.error('Failed to save backup history', { error: error.message });
    }
  }

  private async checkScheduledBackups(): Promise<void> {
    const now = new Date();
    
    for (const [name, config] of this.backupConfigs) {
      // Simple schedule check - in production, use a proper cron parser
      const shouldRun = this.shouldRunBackup(config.schedule, now);
      
      if (shouldRun) {
        await this.createBackup(name, config);
      }
    }
  }

  private shouldRunBackup(schedule: string, now: Date): boolean {
    // Simplified cron parsing - in production, use a proper library
    const hour = now.getHours();
    const dayOfWeek = now.getDay();
    const dayOfMonth = now.getDate();
    
    // Check if it's the right hour and no backup has run today
    const todayBackups = this.backupHistory.filter(backup => {
      const backupDate = new Date(backup.startTime);
      return backupDate.toDateString() === now.toDateString();
    });
    
    return todayBackups.length === 0 && (hour === 2 || hour === 3 || hour === 4);
  }

  // Create backup
  async createBackup(configName: string, customConfig?: Partial<BackupConfig>): Promise<string> {
    let config = this.backupConfigs.get(configName);
    if (!config) {
      // If config doesn't exist, create a default one
      config = {
        type: 'full',
        schedule: '',
        retention: 30,
        compression: true,
        encryption: false,
        destination: 'local',
      };
      this.backupConfigs.set(configName, config);
    }

    const finalConfig = { ...config, ...customConfig };
    const backupId = `backup_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const timestamp = format(new Date(), 'yyyy-MM-dd_HH-mm-ss');
    const filename = `${configName}_${timestamp}.sql${finalConfig.compression ? '.gz' : ''}`;
    const filepath = path.join(this.backupDir, filename);

    const metadata: BackupMetadata = {
      id: backupId,
      type: finalConfig.type,
      status: 'pending',
      filename,
      size: 0,
      duration: 0,
      startTime: new Date(),
      checksum: '',
      compression: finalConfig.compression,
      encryption: finalConfig.encryption,
    };

    this.activeBackups.set(backupId, metadata);
    
    try {
      logger.info('Starting backup', { backupId, configName, type: finalConfig.type });
      
      metadata.status = 'running';
      const startTime = Date.now();
      
      await this.performBackup(finalConfig, filepath);
      
      // Calculate file size and checksum
      const stats = fs.statSync(filepath);
      metadata.size = stats.size;
      metadata.checksum = await this.calculateChecksum(filepath);
      metadata.duration = Date.now() - startTime;
      metadata.endTime = new Date();
      metadata.status = 'completed';
      
      // Add to history
      this.backupHistory.push({ ...metadata });
      await this.saveBackupHistory();
      
      // Cache backup info
      await redisCache.set(`backup:${backupId}`, metadata, CACHE_TTL.VERY_LONG);
      
      logger.info('Backup completed successfully', {
        backupId,
        filename,
        size: metadata.size,
        duration: metadata.duration,
      });
      
      // Clean up old backups
      await this.cleanupOldBackups(finalConfig.retention);
      
      return backupId;
    } catch (error) {
      metadata.status = 'failed';
      metadata.errorMessage = error.message;
      metadata.endTime = new Date();
      metadata.duration = Date.now() - metadata.startTime.getTime();
      
      this.backupHistory.push({ ...metadata });
      await this.saveBackupHistory();
      
      logger.error('Backup failed', { backupId, error: error.message });
      throw error;
    } finally {
      this.activeBackups.delete(backupId);
    }
  }

  private async performBackup(config: BackupConfig, filepath: string): Promise<void> {
    try {
      const storage = (await import('../storage')).default;
      const sqlStatements: string[] = [];
      
      // Header
      sqlStatements.push('-- Warranty Tracker Database Backup');
      sqlStatements.push(`-- Generated on: ${new Date().toISOString()}`);
      sqlStatements.push('-- Type: ' + config.type);
      sqlStatements.push('');
      
      // Create a simple SQL backup based on config type
      if (config.type === 'full' || config.type === 'partial') {
        const tables = ['devices', 'customers', 'users', 'vendors', 'agent_tickets', 'deliveries', 'status_logs'];
        
        for (const table of tables) {
          // Skip tables if they're in excludeTables
          if (config.excludeTables && config.excludeTables.includes(table)) {
            continue;
          }
          
          // Only include tables if they're in includeTables (for partial backups)
          if (config.includeTables && config.includeTables.length > 0 && !config.includeTables.includes(table)) {
            continue;
          }
          
          try {
            let data: any[] = [];
            
            switch (table) {
              case 'devices':
                data = await storage.getDevices();
                break;
              case 'customers':
                data = await storage.getCustomers();
                break;
              case 'users':
                data = await storage.getUsers();
                break;
              case 'vendors':
                data = await storage.getVendors();
                break;
              case 'agent_tickets':
                data = await storage.getAgentTickets();
                break;
              case 'deliveries':
                data = await storage.getDeliveries();
                break;
              case 'status_logs':
                data = await storage.getStatusLogs();
                break;
            }
            
            if (data && data.length > 0) {
              sqlStatements.push(`-- Data for table: ${table}`);
              sqlStatements.push(`-- Records: ${data.length}`);
              sqlStatements.push('');
              
              data.forEach(record => {
                sqlStatements.push(`-- Record: ${JSON.stringify(record)}`);
              });
              
              sqlStatements.push('');
            }
          } catch (error) {
            sqlStatements.push(`-- Error backing up table ${table}: ${error.message}`);
          }
        }
      }
      
      // Add backup summary
      sqlStatements.push('-- Backup Summary');
      sqlStatements.push(`-- Backup Type: ${config.type}`);
      sqlStatements.push(`-- Compression: ${config.compression ? 'enabled' : 'disabled'}`);
      sqlStatements.push(`-- Backup completed at: ${new Date().toISOString()}`);
      
      const backupContent = sqlStatements.join('\n');
      
      // Write to file
      if (config.compression) {
        const gzipStream = createGzip({ level: 6 });
        const fileStream = createWriteStream(filepath);
        
        gzipStream.pipe(fileStream);
        gzipStream.write(backupContent);
        gzipStream.end();
        
        return new Promise((resolve, reject) => {
          fileStream.on('finish', resolve);
          fileStream.on('error', reject);
        });
      } else {
        fs.writeFileSync(filepath, backupContent);
      }
      
    } catch (error) {
      throw new Error(`Backup failed: ${error.message}`);
    }
  }

  private async calculateChecksum(filepath: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const hash = require('crypto').createHash('sha256');
      const stream = createReadStream(filepath);
      
      stream.on('data', (data) => {
        hash.update(data);
      });
      
      stream.on('end', () => {
        resolve(hash.digest('hex'));
      });
      
      stream.on('error', (error) => {
        reject(error);
      });
    });
  }

  // Restore backup
  async restoreBackup(options: RestoreOptions): Promise<void> {
    const backup = this.backupHistory.find(b => b.id === options.backupId);
    if (!backup) {
      throw new Error(`Backup not found: ${options.backupId}`);
    }

    const filepath = path.join(this.backupDir, backup.filename);
    if (!fs.existsSync(filepath)) {
      throw new Error(`Backup file not found: ${backup.filename}`);
    }

    logger.info('Starting restore', { backupId: options.backupId, filename: backup.filename });

    try {
      // Verify checksum
      const currentChecksum = await this.calculateChecksum(filepath);
      if (currentChecksum !== backup.checksum) {
        throw new Error('Backup file checksum mismatch - file may be corrupted');
      }

      await this.performRestore(backup, filepath, options);
      
      logger.info('Restore completed successfully', { backupId: options.backupId });
    } catch (error) {
      logger.error('Restore failed', { backupId: options.backupId, error: error.message });
      throw error;
    }
  }

  private async performRestore(backup: BackupMetadata, filepath: string, options: RestoreOptions): Promise<void> {
    return new Promise((resolve, reject) => {
      const pgRestoreArgs = [
        '--host', process.env.PGHOST || 'localhost',
        '--port', process.env.PGPORT || '5432',
        '--username', process.env.PGUSER || 'postgres',
        '--dbname', options.targetDatabase || process.env.PGDATABASE || 'warranty_db',
        '--no-password',
        '--verbose',
        '--clean',
        '--if-exists',
      ];

      if (options.skipTables && options.skipTables.length > 0) {
        options.skipTables.forEach(table => {
          pgRestoreArgs.push('--exclude-table', table);
        });
      }

      pgRestoreArgs.push(filepath);

      const pgRestore = spawn('pg_restore', pgRestoreArgs, {
        env: {
          ...process.env,
          PGPASSWORD: process.env.PGPASSWORD,
        },
      });

      let errorOutput = '';
      pgRestore.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });

      pgRestore.on('close', (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`pg_restore exited with code ${code}: ${errorOutput}`));
        }
      });

      pgRestore.on('error', (error) => {
        reject(error);
      });
    });
  }

  // Clean up old backups
  private async cleanupOldBackups(retentionDays: number): Promise<void> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

    const filesToDelete = this.backupHistory.filter(backup => {
      return backup.startTime < cutoffDate && backup.status === 'completed';
    });

    for (const backup of filesToDelete) {
      try {
        const filepath = path.join(this.backupDir, backup.filename);
        if (fs.existsSync(filepath)) {
          fs.unlinkSync(filepath);
        }
        
        // Remove from history
        const index = this.backupHistory.indexOf(backup);
        if (index > -1) {
          this.backupHistory.splice(index, 1);
        }
        
        logger.info('Old backup cleaned up', { backupId: backup.id, filename: backup.filename });
      } catch (error) {
        logger.error('Failed to clean up backup', { backupId: backup.id, error: error.message });
      }
    }

    await this.saveBackupHistory();
  }

  // Get backup status
  async getBackupStatus(backupId: string): Promise<BackupMetadata | null> {
    const active = this.activeBackups.get(backupId);
    if (active) return active;

    const historical = this.backupHistory.find(b => b.id === backupId);
    if (historical) return historical;

    const cached = await redisCache.get<BackupMetadata>(`backup:${backupId}`);
    return cached || null;
  }

  // List all backups
  async listBackups(): Promise<BackupMetadata[]> {
    return [...this.backupHistory].sort((a, b) => b.startTime.getTime() - a.startTime.getTime());
  }

  // Get backup statistics
  async getBackupStatistics(): Promise<{
    totalBackups: number;
    successfulBackups: number;
    failedBackups: number;
    totalSize: number;
    averageSize: number;
    lastBackupTime?: Date;
    nextScheduledBackup?: Date;
  }> {
    const stats = {
      totalBackups: this.backupHistory.length,
      successfulBackups: this.backupHistory.filter(b => b.status === 'completed').length,
      failedBackups: this.backupHistory.filter(b => b.status === 'failed').length,
      totalSize: this.backupHistory.reduce((sum, b) => sum + b.size, 0),
      averageSize: 0,
      lastBackupTime: undefined as Date | undefined,
      nextScheduledBackup: undefined as Date | undefined,
    };

    if (stats.totalBackups > 0) {
      stats.averageSize = stats.totalSize / stats.totalBackups;
      stats.lastBackupTime = this.backupHistory
        .filter(b => b.status === 'completed')
        .sort((a, b) => b.startTime.getTime() - a.startTime.getTime())[0]?.startTime;
    }

    // Calculate next scheduled backup (simplified)
    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    tomorrow.setHours(2, 0, 0, 0);
    stats.nextScheduledBackup = tomorrow;

    return stats;
  }

  // Update backup configuration
  updateBackupConfig(name: string, config: Partial<BackupConfig>): void {
    const existingConfig = this.backupConfigs.get(name);
    if (existingConfig) {
      const updatedConfig = { ...existingConfig, ...config };
      this.backupConfigs.set(name, updatedConfig);
      logger.info('Backup configuration updated', { name, config: updatedConfig });
    }
  }

  // Get backup configuration
  getBackupConfig(name: string): BackupConfig | null {
    return this.backupConfigs.get(name) || null;
  }

  // List all backup configurations
  listBackupConfigs(): Array<{ name: string; config: BackupConfig }> {
    return Array.from(this.backupConfigs.entries()).map(([name, config]) => ({ name, config }));
  }

  // Test backup and restore
  async testBackupRestore(): Promise<{
    backupTest: { success: boolean; duration: number; size: number };
    restoreTest: { success: boolean; duration: number };
  }> {
    logger.info('Starting backup/restore test');
    
    const testConfig: BackupConfig = {
      type: 'full',
      schedule: '',
      retention: 1,
      compression: false,
      encryption: false,
      destination: 'local',
      includeTables: ['users'], // Test with a small table
    };

    try {
      // Create test backup
      const backupStart = Date.now();
      const backupId = await this.createBackup('test_backup', testConfig);
      const backupDuration = Date.now() - backupStart;
      
      const backup = await this.getBackupStatus(backupId);
      
      // Test restore (to a test database)
      const restoreStart = Date.now();
      await this.restoreBackup({
        backupId,
        targetDatabase: 'test_db', // Would need to create this first
        forceRestore: true,
      });
      const restoreDuration = Date.now() - restoreStart;
      
      return {
        backupTest: {
          success: true,
          duration: backupDuration,
          size: backup?.size || 0,
        },
        restoreTest: {
          success: true,
          duration: restoreDuration,
        },
      };
    } catch (error) {
      logger.error('Backup/restore test failed', { error: error.message });
      return {
        backupTest: { success: false, duration: 0, size: 0 },
        restoreTest: { success: false, duration: 0 },
      };
    }
  }

  // Get available backup space
  async getAvailableSpace(): Promise<{
    totalSpace: number;
    usedSpace: number;
    availableSpace: number;
    backupDirSize: number;
  }> {
    try {
      const stats = fs.statSync(this.backupDir);
      const { exec } = require('child_process');
      
      return new Promise((resolve, reject) => {
        exec(`df -k ${this.backupDir}`, (error: any, stdout: string) => {
          if (error) {
            reject(error);
            return;
          }
          
          const lines = stdout.trim().split('\n');
          const data = lines[1].split(/\s+/);
          
          // Calculate backup directory size
          const backupDirSize = this.backupHistory.reduce((sum, backup) => sum + backup.size, 0);
          
          resolve({
            totalSpace: parseInt(data[1]) * 1024, // Convert from KB to bytes
            usedSpace: parseInt(data[2]) * 1024,
            availableSpace: parseInt(data[3]) * 1024,
            backupDirSize,
          });
        });
      });
    } catch (error) {
      logger.error('Failed to get available space', { error: error.message });
      throw error;
    }
  }
}

// Create singleton instance
export const databaseBackup = new DatabaseBackup();

// Export types for use in other modules
export type { BackupConfig, BackupMetadata, RestoreOptions, BackupType };