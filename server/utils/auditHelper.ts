import { storage } from "../storage";
import { InsertAuditLog } from "@shared/schema";

export interface AuditContext {
  userId: string;
  userName: string;
  userRole: 'admin' | 'technician' | 'support';
  ipAddress?: string;
  userAgent?: string;
}

export async function logAuditEvent(
  action: 'create' | 'update' | 'delete' | 'login' | 'logout' | 'status_change' | 'assign' | 'archive' | 'restore',
  entity: 'device' | 'customer' | 'user' | 'vendor' | 'ticket' | 'delivery' | 'internal_note' | 'system_settings',
  entityId: string,
  context: AuditContext,
  details: Record<string, any> = {}
): Promise<void> {
  try {
    const auditLog: InsertAuditLog = {
      action,
      entity,
      entityId,
      userId: context.userId,
      userName: context.userName,
      userRole: context.userRole,
      details,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    };

    await storage.createAuditLog(auditLog);
  } catch (error) {
    console.error('Failed to log audit event:', error);
    // Don't throw error to avoid breaking the main operation
  }
}

export function getAuditContext(req: any): AuditContext {
  const user = req.user || {};
  const ipAddress = req.ip || req.connection.remoteAddress || req.socket.remoteAddress;
  const userAgent = req.get('User-Agent');

  return {
    userId: user.id || 'unknown',
    userName: user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.email || 'Unknown User',
    userRole: user.role || 'support',
    ipAddress,
    userAgent,
  };
}

export function compareObjects(oldObj: any, newObj: any): { before: any; after: any; changes: string[] } {
  const changes: string[] = [];
  const before: any = {};
  const after: any = {};

  const allKeys = new Set([...Object.keys(oldObj || {}), ...Object.keys(newObj || {})]);

  for (const key of allKeys) {
    if (oldObj?.[key] !== newObj?.[key]) {
      changes.push(key);
      before[key] = oldObj?.[key];
      after[key] = newObj?.[key];
    }
  }

  return { before, after, changes };
}