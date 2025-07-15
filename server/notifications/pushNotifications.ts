import { logger } from '../utils/logger';
import { redisCache, CACHE_KEYS, CACHE_TTL } from '../cache/redisCache';
import { storage } from '../storage';

// Push notification subscription
interface PushSubscription {
  id: string;
  userId: string;
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  userAgent?: string;
  createdAt: Date;
  lastUsed?: Date;
}

// Push notification message
interface PushMessage {
  id: string;
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  image?: string;
  tag?: string;
  data?: any;
  actions?: PushAction[];
  timestamp: Date;
  ttl?: number;
}

// Push notification action
interface PushAction {
  action: string;
  title: string;
  icon?: string;
}

// Push notification types
type PushNotificationType = 
  | 'device_status_changed'
  | 'ticket_assigned'
  | 'delivery_ready'
  | 'warranty_expiring'
  | 'system_alert'
  | 'reminder';

// Push notification template
interface PushNotificationTemplate {
  type: PushNotificationType;
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  actions?: PushAction[];
  data?: any;
}

class PushNotificationService {
  private subscriptions: Map<string, PushSubscription> = new Map();
  private templates: Map<PushNotificationType, PushNotificationTemplate> = new Map();
  private vapidKeys: { publicKey: string; privateKey: string };

  constructor() {
    this.vapidKeys = {
      publicKey: process.env.VAPID_PUBLIC_KEY || 'BNmSMPXQF3K2J0eQHgGYQ3ULKrWjHvP9rVxNnCvN8X9lMgCJjF2PVkKUJ8J9LnQ',
      privateKey: process.env.VAPID_PRIVATE_KEY || 'FYmk2eYiJGHgzHvUJF3sM2CK8hPyQoQH8V5tJqUVDFr4',
    };

    this.initializeTemplates();
  }

  // Initialize notification templates
  private initializeTemplates(): void {
    const templates: PushNotificationTemplate[] = [
      {
        type: 'device_status_changed',
        title: 'Device Status Updated',
        body: 'The status of your device has been updated',
        icon: '/icons/device-icon.png',
        badge: '/icons/badge.png',
        actions: [
          { action: 'view', title: 'View Device', icon: '/icons/view.png' },
          { action: 'dismiss', title: 'Dismiss' },
        ],
      },
      {
        type: 'ticket_assigned',
        title: 'Ticket Assigned',
        body: 'A new ticket has been assigned to you',
        icon: '/icons/ticket-icon.png',
        badge: '/icons/badge.png',
        actions: [
          { action: 'view', title: 'View Ticket', icon: '/icons/view.png' },
          { action: 'dismiss', title: 'Dismiss' },
        ],
      },
      {
        type: 'delivery_ready',
        title: 'Device Ready for Delivery',
        body: 'Your device is ready for pickup or delivery',
        icon: '/icons/delivery-icon.png',
        badge: '/icons/badge.png',
        actions: [
          { action: 'schedule', title: 'Schedule Pickup', icon: '/icons/schedule.png' },
          { action: 'view', title: 'View Details', icon: '/icons/view.png' },
        ],
      },
      {
        type: 'warranty_expiring',
        title: 'Warranty Expiring Soon',
        body: 'Your device warranty will expire soon',
        icon: '/icons/warranty-icon.png',
        badge: '/icons/badge.png',
        actions: [
          { action: 'extend', title: 'Extend Warranty', icon: '/icons/extend.png' },
          { action: 'view', title: 'View Details', icon: '/icons/view.png' },
        ],
      },
      {
        type: 'system_alert',
        title: 'System Alert',
        body: 'Important system notification',
        icon: '/icons/alert-icon.png',
        badge: '/icons/badge.png',
        actions: [
          { action: 'view', title: 'View Alert', icon: '/icons/view.png' },
          { action: 'dismiss', title: 'Dismiss' },
        ],
      },
      {
        type: 'reminder',
        title: 'Reminder',
        body: 'You have a pending reminder',
        icon: '/icons/reminder-icon.png',
        badge: '/icons/badge.png',
        actions: [
          { action: 'view', title: 'View Reminder', icon: '/icons/view.png' },
          { action: 'snooze', title: 'Snooze', icon: '/icons/snooze.png' },
        ],
      },
    ];

    templates.forEach(template => {
      this.templates.set(template.type, template);
    });

    logger.info('Push notification templates initialized', { count: templates.length });
  }

  // Register push subscription
  async registerSubscription(userId: string, subscription: {
    endpoint: string;
    keys: { p256dh: string; auth: string };
    userAgent?: string;
  }): Promise<string> {
    const subscriptionId = `push_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const pushSubscription: PushSubscription = {
      id: subscriptionId,
      userId,
      endpoint: subscription.endpoint,
      keys: subscription.keys,
      userAgent: subscription.userAgent,
      createdAt: new Date(),
    };

    this.subscriptions.set(subscriptionId, pushSubscription);

    // Cache subscription for quick access
    await redisCache.set(
      `push_subscription:${userId}:${subscriptionId}`,
      pushSubscription,
      CACHE_TTL.VERY_LONG
    );

    logger.info('Push subscription registered', {
      subscriptionId,
      userId,
      endpoint: subscription.endpoint,
    });

    return subscriptionId;
  }

  // Unregister push subscription
  async unregisterSubscription(subscriptionId: string): Promise<boolean> {
    const subscription = this.subscriptions.get(subscriptionId);
    if (!subscription) {
      return false;
    }

    this.subscriptions.delete(subscriptionId);
    await redisCache.delete(`push_subscription:${subscription.userId}:${subscriptionId}`);

    logger.info('Push subscription unregistered', {
      subscriptionId,
      userId: subscription.userId,
    });

    return true;
  }

  // Get user subscriptions
  async getUserSubscriptions(userId: string): Promise<PushSubscription[]> {
    const userSubscriptions: PushSubscription[] = [];

    for (const subscription of this.subscriptions.values()) {
      if (subscription.userId === userId) {
        userSubscriptions.push(subscription);
      }
    }

    return userSubscriptions;
  }

  // Send push notification
  async sendNotification(
    userId: string,
    type: PushNotificationType,
    data?: any,
    customMessage?: Partial<PushMessage>
  ): Promise<boolean> {
    try {
      const subscriptions = await this.getUserSubscriptions(userId);
      if (subscriptions.length === 0) {
        logger.debug('No push subscriptions found for user', { userId });
        return false;
      }

      const template = this.templates.get(type);
      if (!template) {
        logger.error('Push notification template not found', { type });
        return false;
      }

      const message: PushMessage = {
        id: `push_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        title: customMessage?.title || template.title,
        body: customMessage?.body || template.body,
        icon: customMessage?.icon || template.icon,
        badge: customMessage?.badge || template.badge,
        tag: customMessage?.tag || type,
        data: { ...template.data, ...data },
        actions: customMessage?.actions || template.actions,
        timestamp: new Date(),
        ttl: customMessage?.ttl || 86400, // 24 hours
      };

      const sendPromises = subscriptions.map(subscription => 
        this.sendToSubscription(subscription, message)
      );

      const results = await Promise.allSettled(sendPromises);
      const successCount = results.filter(r => r.status === 'fulfilled').length;
      const failureCount = results.filter(r => r.status === 'rejected').length;

      logger.info('Push notification sent', {
        userId,
        type,
        messageId: message.id,
        subscriptions: subscriptions.length,
        successful: successCount,
        failed: failureCount,
      });

      // Cache notification for analytics
      await redisCache.set(
        `push_notification:${message.id}`,
        { ...message, userId, type, successful: successCount, failed: failureCount },
        CACHE_TTL.LONG
      );

      return successCount > 0;
    } catch (error) {
      logger.error('Push notification send failed', {
        userId,
        type,
        error: error.message,
      });
      return false;
    }
  }

  // Send to specific subscription
  private async sendToSubscription(
    subscription: PushSubscription,
    message: PushMessage
  ): Promise<boolean> {
    try {
      // Mock implementation - in production, use web-push library
      const payload = JSON.stringify({
        title: message.title,
        body: message.body,
        icon: message.icon,
        badge: message.badge,
        image: message.image,
        tag: message.tag,
        data: message.data,
        actions: message.actions,
        timestamp: message.timestamp.getTime(),
      });

      // Update last used timestamp
      subscription.lastUsed = new Date();
      this.subscriptions.set(subscription.id, subscription);

      logger.debug('Push notification sent to subscription', {
        subscriptionId: subscription.id,
        endpoint: subscription.endpoint,
        messageId: message.id,
        payloadSize: payload.length,
      });

      return true;
    } catch (error) {
      logger.error('Push notification to subscription failed', {
        subscriptionId: subscription.id,
        error: error.message,
      });
      return false;
    }
  }

  // Send broadcast notification
  async sendBroadcast(
    type: PushNotificationType,
    data?: any,
    customMessage?: Partial<PushMessage>,
    userFilter?: (userId: string) => boolean
  ): Promise<{
    totalUsers: number;
    successfulUsers: number;
    failedUsers: number;
    totalSubscriptions: number;
    successfulSubscriptions: number;
  }> {
    const userSubscriptions = new Map<string, PushSubscription[]>();

    // Group subscriptions by user
    for (const subscription of this.subscriptions.values()) {
      if (!userFilter || userFilter(subscription.userId)) {
        if (!userSubscriptions.has(subscription.userId)) {
          userSubscriptions.set(subscription.userId, []);
        }
        userSubscriptions.get(subscription.userId)!.push(subscription);
      }
    }

    const results = {
      totalUsers: userSubscriptions.size,
      successfulUsers: 0,
      failedUsers: 0,
      totalSubscriptions: 0,
      successfulSubscriptions: 0,
    };

    for (const [userId, subscriptions] of userSubscriptions.entries()) {
      results.totalSubscriptions += subscriptions.length;
      
      try {
        const success = await this.sendNotification(userId, type, data, customMessage);
        if (success) {
          results.successfulUsers++;
          results.successfulSubscriptions += subscriptions.length;
        } else {
          results.failedUsers++;
        }
      } catch (error) {
        results.failedUsers++;
        logger.error('Broadcast notification failed for user', {
          userId,
          error: error.message,
        });
      }
    }

    logger.info('Broadcast notification completed', {
      type,
      ...results,
    });

    return results;
  }

  // Send notification to specific users
  async sendToUsers(
    userIds: string[],
    type: PushNotificationType,
    data?: any,
    customMessage?: Partial<PushMessage>
  ): Promise<{ successful: number; failed: number }> {
    const results = { successful: 0, failed: 0 };

    const sendPromises = userIds.map(async (userId) => {
      try {
        const success = await this.sendNotification(userId, type, data, customMessage);
        if (success) {
          results.successful++;
        } else {
          results.failed++;
        }
      } catch (error) {
        results.failed++;
        logger.error('Notification to user failed', {
          userId,
          error: error.message,
        });
      }
    });

    await Promise.allSettled(sendPromises);

    logger.info('Bulk notification completed', {
      type,
      totalUsers: userIds.length,
      ...results,
    });

    return results;
  }

  // Get notification statistics
  async getNotificationStats(): Promise<{
    totalSubscriptions: number;
    activeSubscriptions: number;
    subscriptionsByUser: Record<string, number>;
    recentNotifications: any[];
    notificationsByType: Record<string, number>;
  }> {
    const totalSubscriptions = this.subscriptions.size;
    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    let activeSubscriptions = 0;
    const subscriptionsByUser: Record<string, number> = {};

    for (const subscription of this.subscriptions.values()) {
      if (!subscription.lastUsed || subscription.lastUsed >= oneWeekAgo) {
        activeSubscriptions++;
      }

      subscriptionsByUser[subscription.userId] = (subscriptionsByUser[subscription.userId] || 0) + 1;
    }

    // Get recent notifications from cache
    const recentNotifications: any[] = [];
    const notificationsByType: Record<string, number> = {};

    // This would typically fetch from a database or cache
    // For now, return mock data
    return {
      totalSubscriptions,
      activeSubscriptions,
      subscriptionsByUser,
      recentNotifications,
      notificationsByType,
    };
  }

  // Clean up expired subscriptions
  async cleanupExpiredSubscriptions(): Promise<number> {
    const now = new Date();
    const expiredThreshold = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); // 30 days
    const expiredSubscriptions: string[] = [];

    for (const [id, subscription] of this.subscriptions.entries()) {
      if (subscription.lastUsed && subscription.lastUsed < expiredThreshold) {
        expiredSubscriptions.push(id);
      }
    }

    for (const id of expiredSubscriptions) {
      const subscription = this.subscriptions.get(id);
      if (subscription) {
        this.subscriptions.delete(id);
        await redisCache.delete(`push_subscription:${subscription.userId}:${id}`);
      }
    }

    if (expiredSubscriptions.length > 0) {
      logger.info('Expired push subscriptions cleaned up', {
        count: expiredSubscriptions.length,
      });
    }

    return expiredSubscriptions.length;
  }

  // Get VAPID public key
  getVapidPublicKey(): string {
    return this.vapidKeys.publicKey;
  }

  // Test notification
  async testNotification(userId: string): Promise<boolean> {
    return await this.sendNotification(userId, 'system_alert', {
      test: true,
    }, {
      title: 'Test Notification',
      body: 'This is a test push notification from NSEA Warranty System',
    });
  }

  // Schedule notification
  async scheduleNotification(
    userId: string,
    type: PushNotificationType,
    scheduledTime: Date,
    data?: any,
    customMessage?: Partial<PushMessage>
  ): Promise<string> {
    const scheduleId = `schedule_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const delay = scheduledTime.getTime() - Date.now();
    
    if (delay <= 0) {
      // Send immediately if scheduled time is in the past
      await this.sendNotification(userId, type, data, customMessage);
      return scheduleId;
    }

    setTimeout(async () => {
      try {
        await this.sendNotification(userId, type, data, customMessage);
        logger.info('Scheduled notification sent', {
          scheduleId,
          userId,
          type,
          scheduledTime: scheduledTime.toISOString(),
        });
      } catch (error) {
        logger.error('Scheduled notification failed', {
          scheduleId,
          userId,
          type,
          error: error.message,
        });
      }
    }, delay);

    logger.info('Notification scheduled', {
      scheduleId,
      userId,
      type,
      scheduledTime: scheduledTime.toISOString(),
      delay,
    });

    return scheduleId;
  }

  // Update notification template
  updateTemplate(type: PushNotificationType, template: Partial<PushNotificationTemplate>): void {
    const existingTemplate = this.templates.get(type);
    if (existingTemplate) {
      this.templates.set(type, { ...existingTemplate, ...template });
      logger.info('Push notification template updated', { type });
    }
  }

  // Get all templates
  getTemplates(): Map<PushNotificationType, PushNotificationTemplate> {
    return new Map(this.templates);
  }
}

// Create singleton instance
export const pushNotificationService = new PushNotificationService();

// Export types for use in other modules
export type { 
  PushSubscription, 
  PushMessage, 
  PushNotificationType, 
  PushNotificationTemplate,
  PushAction 
};