import { logger } from '../utils/logger';
import { storage } from '../storage';

export interface AuditLogEntry {
  id: string;
  userId: string;
  userEmail: string;
  action: string;
  resource: string;
  resourceId?: string;
  details: Record<string, any>;
  ipAddress: string;
  userAgent: string;
  timestamp: Date;
  success: boolean;
  errorMessage?: string;
  sessionId?: string;
}

export type AuditAction = 
  | 'login'
  | 'logout'
  | 'login_failed'
  | 'password_change'
  | '2fa_enable'
  | '2fa_disable'
  | '2fa_verify'
  | 'device_create'
  | 'device_update'
  | 'device_delete'
  | 'device_status_change'
  | 'customer_create'
  | 'customer_update'
  | 'customer_delete'
  | 'vendor_create'
  | 'vendor_update'
  | 'vendor_delete'
  | 'ticket_create'
  | 'ticket_update'
  | 'ticket_delete'
  | 'delivery_create'
  | 'delivery_update'
  | 'user_create'
  | 'user_update'
  | 'user_delete'
  | 'user_role_change'
  | 'settings_update'
  | 'api_key_create'
  | 'api_key_delete'
  | 'backup_create'
  | 'backup_restore'
  | 'data_export'
  | 'system_maintenance'
  | 'cache_clear'
  | 'notification_send';

class AuditLogger {
  private auditLogs: AuditLogEntry[] = [];
  private readonly MAX_LOGS = 10000; // Keep last 10k logs in memory

  // Log an audit event
  async logAudit(params: {
    userId: string;
    userEmail: string;
    action: AuditAction;
    resource: string;
    resourceId?: string;
    details?: Record<string, any>;
    ipAddress: string;
    userAgent: string;
    success: boolean;
    errorMessage?: string;
    sessionId?: string;
  }): Promise<void> {
    const entry: AuditLogEntry = {
      id: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
      ...params,
      details: params.details || {},
    };

    // Add to memory storage
    this.auditLogs.unshift(entry);
    
    // Keep only recent logs in memory
    if (this.auditLogs.length > this.MAX_LOGS) {
      this.auditLogs = this.auditLogs.slice(0, this.MAX_LOGS);
    }

    // Log to structured logger
    const logLevel = params.success ? 'info' : 'warn';
    logger[logLevel]('Audit log entry', {
      auditId: entry.id,
      userId: params.userId,
      action: params.action,
      resource: params.resource,
      resourceId: params.resourceId,
      success: params.success,
      ipAddress: params.ipAddress,
      timestamp: entry.timestamp,
    });

    // Store in database for persistence (async, don't wait)
    this.storeAuditLog(entry).catch(error => {
      logger.error('Failed to store audit log', { error, auditId: entry.id });
    });
  }

  // Store audit log in database
  private async storeAuditLog(entry: AuditLogEntry): Promise<void> {
    try {
      // Note: This would typically go to a dedicated audit table
      // For now, we'll use the existing system to store audit logs
      const auditData = {
        id: entry.id,
        userId: entry.userId,
        userEmail: entry.userEmail,
        action: entry.action,
        resource: entry.resource,
        resourceId: entry.resourceId,
        details: JSON.stringify(entry.details),
        ipAddress: entry.ipAddress,
        userAgent: entry.userAgent,
        timestamp: entry.timestamp,
        success: entry.success,
        errorMessage: entry.errorMessage,
        sessionId: entry.sessionId,
      };

      // Store in a hypothetical audit logs table
      // await storage.createAuditLog(auditData);
    } catch (error) {
      logger.error('Failed to persist audit log', { error, auditId: entry.id });
    }
  }

  // Get audit logs with filtering
  getAuditLogs(params: {
    userId?: string;
    action?: AuditAction;
    resource?: string;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
    offset?: number;
  }): AuditLogEntry[] {
    let filteredLogs = this.auditLogs;

    // Apply filters
    if (params.userId) {
      filteredLogs = filteredLogs.filter(log => log.userId === params.userId);
    }

    if (params.action) {
      filteredLogs = filteredLogs.filter(log => log.action === params.action);
    }

    if (params.resource) {
      filteredLogs = filteredLogs.filter(log => log.resource === params.resource);
    }

    if (params.startDate) {
      filteredLogs = filteredLogs.filter(log => log.timestamp >= params.startDate!);
    }

    if (params.endDate) {
      filteredLogs = filteredLogs.filter(log => log.timestamp <= params.endDate!);
    }

    // Apply pagination
    const offset = params.offset || 0;
    const limit = params.limit || 100;
    
    return filteredLogs.slice(offset, offset + limit);
  }

  // Get audit statistics
  getAuditStats(timeRange: '24h' | '7d' | '30d' = '24h'): {
    totalEvents: number;
    successfulEvents: number;
    failedEvents: number;
    topActions: { action: string; count: number }[];
    topUsers: { userId: string; userEmail: string; count: number }[];
    recentActivity: AuditLogEntry[];
  } {
    const now = new Date();
    const timeRangeMs = {
      '24h': 24 * 60 * 60 * 1000,
      '7d': 7 * 24 * 60 * 60 * 1000,
      '30d': 30 * 24 * 60 * 60 * 1000,
    };

    const startTime = new Date(now.getTime() - timeRangeMs[timeRange]);
    const recentLogs = this.auditLogs.filter(log => log.timestamp >= startTime);

    // Calculate statistics
    const totalEvents = recentLogs.length;
    const successfulEvents = recentLogs.filter(log => log.success).length;
    const failedEvents = totalEvents - successfulEvents;

    // Top actions
    const actionCounts = new Map<string, number>();
    recentLogs.forEach(log => {
      actionCounts.set(log.action, (actionCounts.get(log.action) || 0) + 1);
    });
    const topActions = Array.from(actionCounts.entries())
      .map(([action, count]) => ({ action, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Top users
    const userCounts = new Map<string, { userEmail: string; count: number }>();
    recentLogs.forEach(log => {
      const current = userCounts.get(log.userId) || { userEmail: log.userEmail, count: 0 };
      userCounts.set(log.userId, { userEmail: log.userEmail, count: current.count + 1 });
    });
    const topUsers = Array.from(userCounts.entries())
      .map(([userId, data]) => ({ userId, userEmail: data.userEmail, count: data.count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Recent activity (last 20 events)
    const recentActivity = recentLogs.slice(0, 20);

    return {
      totalEvents,
      successfulEvents,
      failedEvents,
      topActions,
      topUsers,
      recentActivity,
    };
  }

  // Export audit logs
  exportAuditLogs(params: {
    startDate?: Date;
    endDate?: Date;
    userId?: string;
    action?: AuditAction;
    format: 'json' | 'csv';
  }): string {
    const logs = this.getAuditLogs({
      userId: params.userId,
      action: params.action,
      startDate: params.startDate,
      endDate: params.endDate,
      limit: 10000,
    });

    if (params.format === 'json') {
      return JSON.stringify(logs, null, 2);
    }

    // CSV format
    const headers = [
      'ID',
      'Timestamp',
      'User ID',
      'User Email',
      'Action',
      'Resource',
      'Resource ID',
      'Success',
      'IP Address',
      'User Agent',
      'Details',
      'Error Message',
    ];

    const csvRows = [
      headers.join(','),
      ...logs.map(log => [
        log.id,
        log.timestamp.toISOString(),
        log.userId,
        log.userEmail,
        log.action,
        log.resource,
        log.resourceId || '',
        log.success.toString(),
        log.ipAddress,
        `"${log.userAgent.replace(/"/g, '""')}"`,
        `"${JSON.stringify(log.details).replace(/"/g, '""')}"`,
        log.errorMessage || '',
      ].join(','))
    ];

    return csvRows.join('\n');
  }

  // Clear old audit logs
  clearOldLogs(olderThan: Date): number {
    const initialCount = this.auditLogs.length;
    this.auditLogs = this.auditLogs.filter(log => log.timestamp >= olderThan);
    const clearedCount = initialCount - this.auditLogs.length;
    
    if (clearedCount > 0) {
      logger.info('Cleared old audit logs', { count: clearedCount });
    }
    
    return clearedCount;
  }
}

export const auditLogger = new AuditLogger();

// Helper function to get client IP and user agent
export function getClientInfo(req: any): { ipAddress: string; userAgent: string } {
  return {
    ipAddress: req.ip || req.connection.remoteAddress || 'unknown',
    userAgent: req.get('User-Agent') || 'unknown',
  };
}