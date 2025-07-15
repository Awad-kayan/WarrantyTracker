import { db } from "../db";
import { devices, agentTickets, customers, users } from "@shared/schema";
import { eq, sql, and, gte, ne } from "drizzle-orm";
import { getBusinessDaysDifference } from "../utils/businessDays";
import { logger } from "../utils/logger";
import { getCached, setCached, cacheKeys } from "../cache";

export interface NotificationRule {
  id: string;
  type: 'delayed_device' | 'overdue_ticket' | 'technician_overload' | 'warranty_expiry' | 'replacement_needed';
  enabled: boolean;
  threshold: number;
  priority: 'low' | 'medium' | 'high';
  description: string;
  checkInterval: number; // in minutes
  lastCheck?: Date;
}

export interface SystemNotification {
  id: string;
  type: NotificationRule['type'];
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  deviceId?: number;
  ticketId?: number;
  technicianId?: string;
  createdAt: Date;
  actionUrl?: string;
  metadata?: Record<string, any>;
}

export interface NotificationStats {
  totalNotifications: number;
  highPriority: number;
  mediumPriority: number;
  lowPriority: number;
  byType: Record<string, number>;
}

class NotificationEngine {
  private defaultRules: NotificationRule[] = [
    {
      id: 'delayed_device',
      type: 'delayed_device',
      enabled: true,
      threshold: 10, // business days
      priority: 'medium',
      description: 'Devices without status updates for extended periods',
      checkInterval: 60, // every hour
    },
    {
      id: 'overdue_ticket',
      type: 'overdue_ticket',
      enabled: true,
      threshold: 7, // days
      priority: 'high',
      description: 'Agent tickets open for too long',
      checkInterval: 30, // every 30 minutes
    },
    {
      id: 'technician_overload',
      type: 'technician_overload',
      enabled: true,
      threshold: 5, // device count
      priority: 'medium',
      description: 'Technicians with too many active devices',
      checkInterval: 120, // every 2 hours
    },
    {
      id: 'warranty_expiry',
      type: 'warranty_expiry',
      enabled: true,
      threshold: 30, // days before expiry
      priority: 'low',
      description: 'Devices with warranties expiring soon',
      checkInterval: 1440, // daily
    },
    {
      id: 'replacement_needed',
      type: 'replacement_needed',
      enabled: true,
      threshold: 3, // failed repair attempts
      priority: 'high',
      description: 'Devices requiring replacement after multiple repairs',
      checkInterval: 240, // every 4 hours
    },
  ];

  private rules: NotificationRule[] = [...this.defaultRules];
  private cache = new Map<string, any>();

  // Get current notification rules
  getRules(): NotificationRule[] {
    return this.rules;
  }

  // Update notification rules
  updateRules(newRules: NotificationRule[]): void {
    this.rules = newRules;
    logger.info('Notification rules updated', { ruleCount: newRules.length });
  }

  // Check for delayed devices
  private async checkDelayedDevices(): Promise<SystemNotification[]> {
    const rule = this.rules.find(r => r.type === 'delayed_device');
    if (!rule?.enabled) return [];

    const notifications: SystemNotification[] = [];
    const now = new Date();

    try {
      const delayedDevices = await db
        .select({
          id: devices.id,
          serialNumber: devices.serialNumber,
          model: devices.model,
          status: devices.status,
          receivedDate: devices.receivedDate,
          updatedAt: devices.updatedAt,
          customerName: customers.name,
        })
        .from(devices)
        .leftJoin(customers, eq(devices.customerId, customers.id))
        .where(and(
          ne(devices.status, 'delivered_to_customer'),
          ne(devices.status, 'archived'),
          gte(devices.receivedDate, sql`NOW() - INTERVAL '90 days'`)
        ));

      for (const device of delayedDevices) {
        const lastUpdateDate = new Date(device.updatedAt || device.receivedDate);
        const businessDaysStale = getBusinessDaysDifference(lastUpdateDate, now);
        
        if (businessDaysStale > rule.threshold) {
          const priority = businessDaysStale > 20 ? 'high' : businessDaysStale > 15 ? 'medium' : 'low';
          
          notifications.push({
            id: `delayed_device_${device.id}`,
            type: 'delayed_device',
            title: 'Device Status Update Overdue',
            description: `${device.model} (${device.serialNumber}) from ${device.customerName} has no status update for ${businessDaysStale} business days`,
            priority,
            deviceId: device.id,
            createdAt: now,
            actionUrl: `/devices/${device.id}`,
            metadata: {
              businessDaysStale,
              lastUpdateDate: lastUpdateDate.toISOString(),
              deviceModel: device.model,
              serialNumber: device.serialNumber,
              customerName: device.customerName,
            },
          });
        }
      }
    } catch (error) {
      logger.error('Error checking delayed devices', { error });
    }

    return notifications;
  }

  // Check for overdue tickets
  private async checkOverdueTickets(): Promise<SystemNotification[]> {
    const rule = this.rules.find(r => r.type === 'overdue_ticket');
    if (!rule?.enabled) return [];

    const notifications: SystemNotification[] = [];
    const now = new Date();

    try {
      const overdueTickets = await db
        .select({
          id: agentTickets.id,
          subject: agentTickets.subject,
          priority: agentTickets.priority,
          status: agentTickets.status,
          createdAt: agentTickets.createdAt,
          deviceId: agentTickets.deviceId,
          deviceModel: devices.model,
          deviceSerial: devices.serialNumber,
          customerName: customers.name,
        })
        .from(agentTickets)
        .leftJoin(devices, eq(agentTickets.deviceId, devices.id))
        .leftJoin(customers, eq(devices.customerId, customers.id))
        .where(and(
          eq(agentTickets.status, 'open'),
          sql`${agentTickets.createdAt} < NOW() - INTERVAL '${rule.threshold} days'`
        ));

      for (const ticket of overdueTickets) {
        const daysOld = Math.floor((now.getTime() - new Date(ticket.createdAt).getTime()) / (1000 * 60 * 60 * 24));
        const priority = daysOld > 14 ? 'high' : daysOld > 10 ? 'medium' : 'low';

        notifications.push({
          id: `overdue_ticket_${ticket.id}`,
          type: 'overdue_ticket',
          title: 'Overdue Agent Ticket',
          description: `Ticket "${ticket.subject}" for ${ticket.deviceModel} (${ticket.deviceSerial}) from ${ticket.customerName} is ${daysOld} days overdue`,
          priority,
          ticketId: ticket.id,
          deviceId: ticket.deviceId,
          createdAt: now,
          actionUrl: `/agent-tickets/${ticket.id}`,
          metadata: {
            daysOld,
            subject: ticket.subject,
            deviceModel: ticket.deviceModel,
            serialNumber: ticket.deviceSerial,
            customerName: ticket.customerName,
          },
        });
      }
    } catch (error) {
      logger.error('Error checking overdue tickets', { error });
    }

    return notifications;
  }

  // Check for technician overload
  private async checkTechnicianOverload(): Promise<SystemNotification[]> {
    const rule = this.rules.find(r => r.type === 'technician_overload');
    if (!rule?.enabled) return [];

    const notifications: SystemNotification[] = [];
    const now = new Date();

    try {
      const technicianWorkload = await db
        .select({
          technicianId: devices.assignedTechnicianId,
          deviceCount: sql<number>`count(*)`,
          technicianName: users.firstName,
          technicianLastName: users.lastName,
        })
        .from(devices)
        .leftJoin(users, eq(devices.assignedTechnicianId, users.id))
        .where(and(
          eq(devices.status, 'repair_in_progress'),
          ne(devices.assignedTechnicianId, sql`null`)
        ))
        .groupBy(devices.assignedTechnicianId, users.firstName, users.lastName)
        .having(sql`count(*) > ${rule.threshold}`);

      for (const technician of technicianWorkload) {
        const priority = technician.deviceCount > 10 ? 'high' : technician.deviceCount > 7 ? 'medium' : 'low';

        notifications.push({
          id: `technician_overload_${technician.technicianId}`,
          type: 'technician_overload',
          title: 'Technician Workload Alert',
          description: `${technician.technicianName} ${technician.technicianLastName} has ${technician.deviceCount} devices in repair (threshold: ${rule.threshold})`,
          priority,
          technicianId: technician.technicianId,
          createdAt: now,
          actionUrl: `/devices?assignedTechnician=${technician.technicianId}`,
          metadata: {
            deviceCount: technician.deviceCount,
            threshold: rule.threshold,
            technicianName: `${technician.technicianName} ${technician.technicianLastName}`,
          },
        });
      }
    } catch (error) {
      logger.error('Error checking technician overload', { error });
    }

    return notifications;
  }

  // Check for warranty expiry
  private async checkWarrantyExpiry(): Promise<SystemNotification[]> {
    const rule = this.rules.find(r => r.type === 'warranty_expiry');
    if (!rule?.enabled) return [];

    const notifications: SystemNotification[] = [];
    const now = new Date();

    try {
      const expiringDevices = await db
        .select({
          id: devices.id,
          serialNumber: devices.serialNumber,
          model: devices.model,
          warrantyExpiryDate: devices.warrantyExpiryDate,
          customerName: customers.name,
        })
        .from(devices)
        .leftJoin(customers, eq(devices.customerId, customers.id))
        .where(and(
          sql`${devices.warrantyExpiryDate} IS NOT NULL`,
          sql`${devices.warrantyExpiryDate} BETWEEN NOW() AND NOW() + INTERVAL '${rule.threshold} days'`,
          ne(devices.status, 'delivered_to_customer'),
          ne(devices.status, 'archived')
        ));

      for (const device of expiringDevices) {
        const daysUntilExpiry = Math.ceil((new Date(device.warrantyExpiryDate!).getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        const priority = daysUntilExpiry <= 7 ? 'high' : daysUntilExpiry <= 14 ? 'medium' : 'low';

        notifications.push({
          id: `warranty_expiry_${device.id}`,
          type: 'warranty_expiry',
          title: 'Warranty Expiring Soon',
          description: `Warranty for ${device.model} (${device.serialNumber}) from ${device.customerName} expires in ${daysUntilExpiry} days`,
          priority,
          deviceId: device.id,
          createdAt: now,
          actionUrl: `/devices/${device.id}`,
          metadata: {
            daysUntilExpiry,
            warrantyExpiryDate: device.warrantyExpiryDate,
            deviceModel: device.model,
            serialNumber: device.serialNumber,
            customerName: device.customerName,
          },
        });
      }
    } catch (error) {
      logger.error('Error checking warranty expiry', { error });
    }

    return notifications;
  }

  // Get all notifications
  async getNotifications(): Promise<SystemNotification[]> {
    const cacheKey = cacheKeys.NOTIFICATIONS;
    
    // Check cache first
    const cached = getCached<SystemNotification[]>(cacheKey);
    if (cached) {
      return cached;
    }

    const notifications: SystemNotification[] = [];

    // Run all checks in parallel
    const [
      delayedDevices,
      overdueTickets,
      technicianOverload,
      warrantyExpiry,
    ] = await Promise.all([
      this.checkDelayedDevices(),
      this.checkOverdueTickets(),
      this.checkTechnicianOverload(),
      this.checkWarrantyExpiry(),
    ]);

    notifications.push(
      ...delayedDevices,
      ...overdueTickets,
      ...technicianOverload,
      ...warrantyExpiry
    );

    // Sort by priority and creation date
    const priorityOrder = { high: 3, medium: 2, low: 1 };
    notifications.sort((a, b) => {
      const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
      if (priorityDiff !== 0) return priorityDiff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    // Cache the results
    setCached(cacheKey, notifications, 5 * 60 * 1000); // 5 minutes cache

    logger.info('Notifications generated', { 
      total: notifications.length,
      high: notifications.filter(n => n.priority === 'high').length,
      medium: notifications.filter(n => n.priority === 'medium').length,
      low: notifications.filter(n => n.priority === 'low').length,
    });

    return notifications;
  }

  // Get notification statistics
  async getNotificationStats(): Promise<NotificationStats> {
    const notifications = await this.getNotifications();
    
    const stats: NotificationStats = {
      totalNotifications: notifications.length,
      highPriority: notifications.filter(n => n.priority === 'high').length,
      mediumPriority: notifications.filter(n => n.priority === 'medium').length,
      lowPriority: notifications.filter(n => n.priority === 'low').length,
      byType: {},
    };

    // Count by type
    for (const notification of notifications) {
      stats.byType[notification.type] = (stats.byType[notification.type] || 0) + 1;
    }

    return stats;
  }

  // Get notifications by type
  async getNotificationsByType(type: NotificationRule['type']): Promise<SystemNotification[]> {
    const notifications = await this.getNotifications();
    return notifications.filter(n => n.type === type);
  }

  // Get notifications by priority
  async getNotificationsByPriority(priority: 'low' | 'medium' | 'high'): Promise<SystemNotification[]> {
    const notifications = await this.getNotifications();
    return notifications.filter(n => n.priority === priority);
  }

  // Clear notifications cache
  clearCache(): void {
    this.cache.clear();
  }
}

export const notificationEngine = new NotificationEngine();