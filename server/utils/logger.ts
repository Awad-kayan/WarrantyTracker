interface LogEntry {
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'debug';
  message: string;
  context?: Record<string, any>;
  userId?: string;
  action?: string;
  ip?: string;
  userAgent?: string;
}

class Logger {
  private logs: LogEntry[] = [];
  private maxLogs = 10000;

  private formatMessage(level: LogEntry['level'], message: string, context?: Record<string, any>): LogEntry {
    return {
      timestamp: new Date().toISOString(),
      level,
      message,
      context,
    };
  }

  info(message: string, context?: Record<string, any>): void {
    const entry = this.formatMessage('info', message, context);
    this.logs.push(entry);
    console.log(`[INFO] ${entry.timestamp}: ${message}`, context ? JSON.stringify(context) : '');
    this.cleanup();
  }

  warn(message: string, context?: Record<string, any>): void {
    const entry = this.formatMessage('warn', message, context);
    this.logs.push(entry);
    console.warn(`[WARN] ${entry.timestamp}: ${message}`, context ? JSON.stringify(context) : '');
    this.cleanup();
  }

  error(message: string, context?: Record<string, any>): void {
    const entry = this.formatMessage('error', message, context);
    this.logs.push(entry);
    console.error(`[ERROR] ${entry.timestamp}: ${message}`, context ? JSON.stringify(context) : '');
    this.cleanup();
  }

  debug(message: string, context?: Record<string, any>): void {
    if (process.env.NODE_ENV === 'development') {
      const entry = this.formatMessage('debug', message, context);
      this.logs.push(entry);
      console.debug(`[DEBUG] ${entry.timestamp}: ${message}`, context ? JSON.stringify(context) : '');
      this.cleanup();
    }
  }

  // Audit logging for user actions
  audit(action: string, userId: string, details?: Record<string, any>, req?: any): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: 'info',
      message: `User action: ${action}`,
      context: details,
      userId,
      action,
      ip: req?.ip,
      userAgent: req?.get('User-Agent'),
    };
    
    this.logs.push(entry);
    console.log(`[AUDIT] ${entry.timestamp}: ${action} by ${userId}`, details ? JSON.stringify(details) : '');
    this.cleanup();
  }

  private cleanup(): void {
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs);
    }
  }

  // Get recent logs for monitoring
  getRecentLogs(count: number = 100, level?: LogEntry['level']): LogEntry[] {
    let filteredLogs = this.logs;
    
    if (level) {
      filteredLogs = this.logs.filter(log => log.level === level);
    }
    
    return filteredLogs.slice(-count);
  }

  // Get logs for a specific user
  getUserLogs(userId: string, count: number = 50): LogEntry[] {
    return this.logs
      .filter(log => log.userId === userId)
      .slice(-count);
  }

  // Get error logs for debugging
  getErrorLogs(count: number = 50): LogEntry[] {
    return this.logs
      .filter(log => log.level === 'error')
      .slice(-count);
  }
}

export const logger = new Logger();