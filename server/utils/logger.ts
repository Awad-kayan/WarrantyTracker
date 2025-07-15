// Enhanced logging utility for the NSEA Warranty System
import fs from 'fs';
import path from 'path';

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  data?: any;
  stack?: string;
}

class Logger {
  private logDir: string;
  private logFile: string;
  private maxLogSize: number = 50 * 1024 * 1024; // 50MB
  private maxLogFiles: number = 5;

  constructor() {
    this.logDir = path.join(process.cwd(), 'logs');
    this.logFile = path.join(this.logDir, 'app.log');
    this.ensureLogDirectory();
  }

  private ensureLogDirectory(): void {
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  private formatLogEntry(level: LogLevel, message: string, data?: any): LogEntry {
    return {
      timestamp: new Date().toISOString(),
      level,
      message,
      data,
      stack: level === 'error' ? new Error().stack : undefined,
    };
  }

  private writeToFile(entry: LogEntry): void {
    try {
      const logLine = JSON.stringify(entry) + '\n';
      
      // Check file size and rotate if necessary
      if (fs.existsSync(this.logFile)) {
        const stats = fs.statSync(this.logFile);
        if (stats.size >= this.maxLogSize) {
          this.rotateLogFile();
        }
      }
      
      fs.appendFileSync(this.logFile, logLine);
    } catch (error) {
      console.error('Failed to write to log file:', error);
    }
  }

  private rotateLogFile(): void {
    try {
      // Rotate existing log files
      for (let i = this.maxLogFiles - 1; i >= 1; i--) {
        const oldFile = path.join(this.logDir, `app.log.${i}`);
        const newFile = path.join(this.logDir, `app.log.${i + 1}`);
        
        if (fs.existsSync(oldFile)) {
          if (i === this.maxLogFiles - 1) {
            fs.unlinkSync(oldFile);
          } else {
            fs.renameSync(oldFile, newFile);
          }
        }
      }
      
      // Move current log file to .1
      if (fs.existsSync(this.logFile)) {
        fs.renameSync(this.logFile, path.join(this.logDir, 'app.log.1'));
      }
    } catch (error) {
      console.error('Failed to rotate log file:', error);
    }
  }

  private log(level: LogLevel, message: string, data?: any): void {
    const entry = this.formatLogEntry(level, message, data);
    
    // Console output with colors
    const colors = {
      debug: '\x1b[36m', // Cyan
      info: '\x1b[32m',  // Green
      warn: '\x1b[33m',  // Yellow
      error: '\x1b[31m', // Red
    };
    
    const reset = '\x1b[0m';
    const color = colors[level] || '';
    
    const consoleMessage = `${color}[${level.toUpperCase()}]${reset} ${entry.timestamp} - ${message}`;
    
    if (data) {
      console.log(consoleMessage, data);
    } else {
      console.log(consoleMessage);
    }
    
    // Write to file
    this.writeToFile(entry);
  }

  debug(message: string, data?: any): void {
    this.log('debug', message, data);
  }

  info(message: string, data?: any): void {
    this.log('info', message, data);
  }

  warn(message: string, data?: any): void {
    this.log('warn', message, data);
  }

  error(message: string, data?: any): void {
    this.log('error', message, data);
  }

  // Query log files
  getLogFiles(): string[] {
    try {
      return fs.readdirSync(this.logDir)
        .filter(file => file.startsWith('app.log'))
        .sort()
        .reverse();
    } catch (error) {
      console.error('Failed to read log directory:', error);
      return [];
    }
  }

  // Read log file
  readLogFile(filename: string = 'app.log'): LogEntry[] {
    try {
      const filePath = path.join(this.logDir, filename);
      
      if (!fs.existsSync(filePath)) {
        return [];
      }
      
      const content = fs.readFileSync(filePath, 'utf8');
      const lines = content.trim().split('\n');
      
      return lines
        .filter(line => line.trim())
        .map(line => {
          try {
            return JSON.parse(line);
          } catch {
            return null;
          }
        })
        .filter(entry => entry !== null);
    } catch (error) {
      console.error('Failed to read log file:', error);
      return [];
    }
  }

  // Clear log files
  clearLogs(): void {
    try {
      const files = this.getLogFiles();
      files.forEach(file => {
        fs.unlinkSync(path.join(this.logDir, file));
      });
      this.info('Log files cleared');
    } catch (error) {
      this.error('Failed to clear log files', { error: error.message });
    }
  }

  // Get log statistics
  getLogStats(): {
    totalEntries: number;
    entriesByLevel: Record<LogLevel, number>;
    oldestEntry?: string;
    newestEntry?: string;
    logFiles: string[];
  } {
    try {
      const files = this.getLogFiles();
      let totalEntries = 0;
      const entriesByLevel: Record<LogLevel, number> = {
        debug: 0,
        info: 0,
        warn: 0,
        error: 0,
      };
      let oldestEntry: string | undefined;
      let newestEntry: string | undefined;

      files.forEach(file => {
        const entries = this.readLogFile(file);
        totalEntries += entries.length;

        entries.forEach(entry => {
          if (entry.level in entriesByLevel) {
            entriesByLevel[entry.level]++;
          }

          if (!oldestEntry || entry.timestamp < oldestEntry) {
            oldestEntry = entry.timestamp;
          }
          if (!newestEntry || entry.timestamp > newestEntry) {
            newestEntry = entry.timestamp;
          }
        });
      });

      return {
        totalEntries,
        entriesByLevel,
        oldestEntry,
        newestEntry,
        logFiles: files,
      };
    } catch (error) {
      console.error('Failed to get log stats:', error);
      return {
        totalEntries: 0,
        entriesByLevel: { debug: 0, info: 0, warn: 0, error: 0 },
        logFiles: [],
      };
    }
  }
}

// Create singleton instance
export const logger = new Logger();

// Export types for use in other modules
export type { LogLevel, LogEntry };