import fs from 'fs';
import path from 'path';
import { format } from 'date-fns';
import { logger } from '../utils/logger';

export interface SimpleBackupMetadata {
  id: string;
  filename: string;
  size: number;
  status: 'completed' | 'failed';
  startTime: Date;
  endTime: Date;
  duration: number;
  type: 'full' | 'partial';
  tables?: string[];
}

class SimpleBackupManager {
  private backupDir: string;
  private backupHistory: SimpleBackupMetadata[] = [];

  constructor() {
    this.backupDir = path.join(process.cwd(), 'backups');
    this.ensureBackupDirectory();
    this.loadBackupHistory();
  }

  private ensureBackupDirectory(): void {
    if (!fs.existsSync(this.backupDir)) {
      fs.mkdirSync(this.backupDir, { recursive: true });
    }
  }

  private loadBackupHistory(): void {
    try {
      const historyFile = path.join(this.backupDir, 'backup_history.json');
      if (fs.existsSync(historyFile)) {
        const content = fs.readFileSync(historyFile, 'utf8');
        this.backupHistory = JSON.parse(content);
      }
    } catch (error) {
      logger.error('Failed to load backup history:', error);
    }
  }

  private saveBackupHistory(): void {
    try {
      const historyFile = path.join(this.backupDir, 'backup_history.json');
      fs.writeFileSync(historyFile, JSON.stringify(this.backupHistory, null, 2));
    } catch (error) {
      logger.error('Failed to save backup history:', error);
    }
  }

  async createSimpleBackup(type: 'full' | 'partial', tables?: string[]): Promise<string> {
    const startTime = new Date();
    const backupId = `backup_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const timestamp = format(startTime, 'yyyy-MM-dd_HH-mm-ss');
    const filename = `${type}_backup_${timestamp}.sql`;
    const filepath = path.join(this.backupDir, filename);

    try {
      // Import storage dynamically to avoid circular dependencies
      const storage = (await import('../storage')).default;
      const sqlStatements: string[] = [];

      // Header
      sqlStatements.push('-- Warranty Tracker Database Backup');
      sqlStatements.push(`-- Generated on: ${startTime.toISOString()}`);
      sqlStatements.push(`-- Type: ${type}`);
      sqlStatements.push('');

      // Define all available tables
      const allTables = ['devices', 'customers', 'users', 'vendors', 'agent_tickets', 'deliveries', 'status_logs'];
      const tablesToBackup = type === 'full' ? allTables : (tables || []);

      let totalRecords = 0;

      for (const table of tablesToBackup) {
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
            sqlStatements.push(`-- Table: ${table}`);
            sqlStatements.push(`-- Records: ${data.length}`);
            sqlStatements.push('');

            data.forEach((record, index) => {
              sqlStatements.push(`-- Record ${index + 1}:`);
              sqlStatements.push(`-- ${JSON.stringify(record, null, 2)}`);
              sqlStatements.push('');
            });

            totalRecords += data.length;
          }
        } catch (error) {
          sqlStatements.push(`-- Error backing up table ${table}: ${error.message}`);
          logger.error(`Error backing up table ${table}:`, error);
        }
      }

      // Footer
      sqlStatements.push('-- Backup Summary');
      sqlStatements.push(`-- Total Records: ${totalRecords}`);
      sqlStatements.push(`-- Tables Backed Up: ${tablesToBackup.join(', ')}`);
      sqlStatements.push(`-- Backup completed at: ${new Date().toISOString()}`);

      const backupContent = sqlStatements.join('\n');
      fs.writeFileSync(filepath, backupContent);

      const endTime = new Date();
      const stats = fs.statSync(filepath);

      const metadata: SimpleBackupMetadata = {
        id: backupId,
        filename,
        size: stats.size,
        status: 'completed',
        startTime,
        endTime,
        duration: endTime.getTime() - startTime.getTime(),
        type,
        tables: tablesToBackup
      };

      this.backupHistory.push(metadata);
      this.saveBackupHistory();

      logger.info('Simple backup created successfully:', {
        backupId,
        filename,
        size: stats.size,
        duration: metadata.duration
      });

      return backupId;
    } catch (error) {
      logger.error('Simple backup failed:', error);
      
      const metadata: SimpleBackupMetadata = {
        id: backupId,
        filename,
        size: 0,
        status: 'failed',
        startTime,
        endTime: new Date(),
        duration: Date.now() - startTime.getTime(),
        type,
        tables
      };

      this.backupHistory.push(metadata);
      this.saveBackupHistory();

      throw error;
    }
  }

  listBackups(): SimpleBackupMetadata[] {
    return this.backupHistory.sort((a, b) => 
      new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
    );
  }

  getBackup(backupId: string): SimpleBackupMetadata | undefined {
    return this.backupHistory.find(backup => backup.id === backupId);
  }

  getBackupFilePath(backupId: string): string | null {
    const backup = this.getBackup(backupId);
    if (!backup) return null;
    
    const filepath = path.join(this.backupDir, backup.filename);
    return fs.existsSync(filepath) ? filepath : null;
  }

  deleteBackup(backupId: string): boolean {
    const backup = this.getBackup(backupId);
    if (!backup) return false;

    try {
      const filepath = path.join(this.backupDir, backup.filename);
      if (fs.existsSync(filepath)) {
        fs.unlinkSync(filepath);
      }

      this.backupHistory = this.backupHistory.filter(b => b.id !== backupId);
      this.saveBackupHistory();

      return true;
    } catch (error) {
      logger.error('Failed to delete backup:', error);
      return false;
    }
  }
}

export const simpleBackupManager = new SimpleBackupManager();