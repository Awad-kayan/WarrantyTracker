import { logger } from '../utils/logger';
import { redisCache, CACHE_KEYS, CACHE_TTL } from '../cache/redisCache';
import cron from 'node-cron';
import { storage } from '../storage';
import { businessDaysCalculator } from '../utils/businessDays';

// Email configuration
interface EmailConfig {
  from: string;
  replyTo?: string;
  templates: {
    deviceReceived: string;
    deviceDelayed: string;
    deviceReady: string;
    deviceDelivered: string;
    ticketCreated: string;
    ticketUpdated: string;
    warrantyExpiring: string;
    systemAlert: string;
  };
  thresholds: {
    delayedDays: number;
    warrantyExpiryDays: number;
    overdueTicketDays: number;
  };
}

// Email template data
interface EmailTemplateData {
  device?: any;
  customer?: any;
  ticket?: any;
  technician?: any;
  vendor?: any;
  [key: string]: any;
}

// Email notification types
type EmailNotificationType = 
  | 'device_received'
  | 'device_delayed'
  | 'device_ready'
  | 'device_delivered'
  | 'ticket_created'
  | 'ticket_updated'
  | 'warranty_expiring'
  | 'system_alert';

// Email recipient configuration
interface EmailRecipient {
  email: string;
  name?: string;
  role?: string;
  preferences?: {
    immediate: boolean;
    daily: boolean;
    weekly: boolean;
    types: EmailNotificationType[];
  };
}

class EmailNotificationService {
  private config: EmailConfig;
  private recipients: Map<string, EmailRecipient> = new Map();
  private isInitialized = false;

  constructor() {
    this.config = {
      from: 'NSEA Warranty System <noreply@nsea.local>',
      replyTo: 'support@nsea.local',
      templates: {
        deviceReceived: 'device_received',
        deviceDelayed: 'device_delayed',
        deviceReady: 'device_ready',
        deviceDelivered: 'device_delivered',
        ticketCreated: 'ticket_created',
        ticketUpdated: 'ticket_updated',
        warrantyExpiring: 'warranty_expiring',
        systemAlert: 'system_alert',
      },
      thresholds: {
        delayedDays: 10,
        warrantyExpiryDays: 30,
        overdueTicketDays: 7,
      },
    };

    this.initializeDefaultRecipients();
    this.scheduleCronJobs();
  }

  // Initialize default recipients
  private initializeDefaultRecipients(): void {
    const defaultRecipients: EmailRecipient[] = [
      {
        email: 'admin@nsea.local',
        name: 'System Administrator',
        role: 'admin',
        preferences: {
          immediate: true,
          daily: true,
          weekly: true,
          types: [
            'device_received',
            'device_delayed',
            'device_ready',
            'device_delivered',
            'ticket_created',
            'ticket_updated',
            'warranty_expiring',
            'system_alert',
          ],
        },
      },
      {
        email: 'support@nsea.local',
        name: 'Support Team',
        role: 'support',
        preferences: {
          immediate: true,
          daily: true,
          weekly: false,
          types: [
            'device_received',
            'device_delayed',
            'ticket_created',
            'ticket_updated',
          ],
        },
      },
      {
        email: 'technician@nsea.local',
        name: 'Technician Team',
        role: 'technician',
        preferences: {
          immediate: false,
          daily: true,
          weekly: false,
          types: [
            'device_received',
            'device_ready',
            'warranty_expiring',
          ],
        },
      },
    ];

    defaultRecipients.forEach(recipient => {
      this.recipients.set(recipient.email, recipient);
    });

    logger.info('Default email recipients initialized', { count: defaultRecipients.length });
  }

  // Schedule cron jobs for periodic notifications
  private scheduleCronJobs(): void {
    // Daily digest at 9 AM
    cron.schedule('0 9 * * *', async () => {
      await this.sendDailyDigest();
    });

    // Weekly digest on Monday at 9 AM
    cron.schedule('0 9 * * 1', async () => {
      await this.sendWeeklyDigest();
    });

    // Check for delayed devices every 2 hours
    cron.schedule('0 */2 * * *', async () => {
      await this.checkDelayedDevices();
    });

    // Check for warranty expiry daily at 8 AM
    cron.schedule('0 8 * * *', async () => {
      await this.checkWarrantyExpiry();
    });

    // Check for overdue tickets every 4 hours
    cron.schedule('0 */4 * * *', async () => {
      await this.checkOverdueTickets();
    });

    logger.info('Email notification cron jobs scheduled');
  }

  // Send immediate email notification
  async sendNotification(
    type: EmailNotificationType,
    data: EmailTemplateData,
    customRecipients?: string[]
  ): Promise<boolean> {
    try {
      const cacheKey = `email_sent:${type}:${JSON.stringify(data)}`;
      
      // Check if we've already sent this notification recently (prevent duplicates)
      const recentlySent = await redisCache.get(cacheKey);
      if (recentlySent) {
        logger.debug('Email notification skipped - recently sent', { type, data });
        return true;
      }

      const recipients = customRecipients || this.getRecipientsForType(type, 'immediate');
      if (recipients.length === 0) {
        logger.debug('No recipients for email notification', { type });
        return true;
      }

      const subject = this.generateSubject(type, data);
      const htmlContent = this.generateHtmlContent(type, data);
      const textContent = this.generateTextContent(type, data);

      // Send email using SendGrid (mock implementation)
      const emailSent = await this.sendEmail({
        to: recipients,
        subject,
        html: htmlContent,
        text: textContent,
      });

      if (emailSent) {
        // Cache to prevent duplicate sends for 1 hour
        await redisCache.set(cacheKey, true, CACHE_TTL.LONG);
        
        logger.info('Email notification sent successfully', {
          type,
          recipients: recipients.length,
          subject,
        });
      }

      return emailSent;
    } catch (error) {
      logger.error('Email notification failed', {
        type,
        error: error.message,
        data,
      });
      return false;
    }
  }

  // Send daily digest
  async sendDailyDigest(): Promise<void> {
    try {
      const recipients = this.getRecipientsForType('system_alert', 'daily');
      if (recipients.length === 0) return;

      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);

      // Gather daily statistics
      const devices = await storage.getDevices();
      const tickets = await storage.getAgentTickets();
      const deliveries = await storage.getDeliveries();

      const dailyStats = {
        date: today.toISOString().split('T')[0],
        newDevices: devices.filter(d => 
          new Date(d.createdAt) >= yesterday && new Date(d.createdAt) < today
        ).length,
        repairedDevices: devices.filter(d => 
          d.repairedDate && new Date(d.repairedDate) >= yesterday && new Date(d.repairedDate) < today
        ).length,
        deliveredDevices: deliveries.filter(d => 
          new Date(d.deliveredAt) >= yesterday && new Date(d.deliveredAt) < today
        ).length,
        newTickets: tickets.filter(t => 
          new Date(t.createdAt) >= yesterday && new Date(t.createdAt) < today
        ).length,
        delayedDevices: 0, // Will be calculated
        overdueTickets: 0, // Will be calculated
      };

      // Calculate delayed devices
      for (const device of devices) {
        if (device.status !== 'delivered_to_customer') {
          const isDelayed = await businessDaysCalculator.isDelayed(
            new Date(device.receivedDate),
            this.config.thresholds.delayedDays
          );
          if (isDelayed) {
            dailyStats.delayedDevices++;
          }
        }
      }

      // Calculate overdue tickets
      for (const ticket of tickets) {
        if (ticket.status !== 'closed') {
          const isOverdue = await businessDaysCalculator.isDelayed(
            new Date(ticket.createdAt),
            this.config.thresholds.overdueTicketDays
          );
          if (isOverdue) {
            dailyStats.overdueTickets++;
          }
        }
      }

      const subject = `Daily Digest - ${dailyStats.date}`;
      const htmlContent = this.generateDailyDigestHtml(dailyStats);
      const textContent = this.generateDailyDigestText(dailyStats);

      await this.sendEmail({
        to: recipients,
        subject,
        html: htmlContent,
        text: textContent,
      });

      logger.info('Daily digest sent successfully', {
        recipients: recipients.length,
        stats: dailyStats,
      });
    } catch (error) {
      logger.error('Daily digest failed', { error: error.message });
    }
  }

  // Send weekly digest
  async sendWeeklyDigest(): Promise<void> {
    try {
      const recipients = this.getRecipientsForType('system_alert', 'weekly');
      if (recipients.length === 0) return;

      const today = new Date();
      const lastWeek = new Date(today);
      lastWeek.setDate(lastWeek.getDate() - 7);

      // Gather weekly statistics
      const devices = await storage.getDevices();
      const tickets = await storage.getAgentTickets();
      const deliveries = await storage.getDeliveries();

      const weeklyStats = {
        weekEnding: today.toISOString().split('T')[0],
        newDevices: devices.filter(d => 
          new Date(d.createdAt) >= lastWeek && new Date(d.createdAt) < today
        ).length,
        repairedDevices: devices.filter(d => 
          d.repairedDate && new Date(d.repairedDate) >= lastWeek && new Date(d.repairedDate) < today
        ).length,
        deliveredDevices: deliveries.filter(d => 
          new Date(d.deliveredAt) >= lastWeek && new Date(d.deliveredAt) < today
        ).length,
        newTickets: tickets.filter(t => 
          new Date(t.createdAt) >= lastWeek && new Date(t.createdAt) < today
        ).length,
        resolvedTickets: tickets.filter(t => 
          t.status === 'closed' && t.updatedAt && 
          new Date(t.updatedAt) >= lastWeek && new Date(t.updatedAt) < today
        ).length,
        averageRepairTime: 0, // Would be calculated from actual data
        customerSatisfaction: 0, // Would be calculated from actual data
      };

      const subject = `Weekly Digest - Week Ending ${weeklyStats.weekEnding}`;
      const htmlContent = this.generateWeeklyDigestHtml(weeklyStats);
      const textContent = this.generateWeeklyDigestText(weeklyStats);

      await this.sendEmail({
        to: recipients,
        subject,
        html: htmlContent,
        text: textContent,
      });

      logger.info('Weekly digest sent successfully', {
        recipients: recipients.length,
        stats: weeklyStats,
      });
    } catch (error) {
      logger.error('Weekly digest failed', { error: error.message });
    }
  }

  // Check for delayed devices
  async checkDelayedDevices(): Promise<void> {
    try {
      const devices = await storage.getDevices();
      const delayedDevices = [];

      for (const device of devices) {
        if (device.status !== 'delivered_to_customer') {
          const isDelayed = await businessDaysCalculator.isDelayed(
            new Date(device.receivedDate),
            this.config.thresholds.delayedDays
          );
          
          if (isDelayed) {
            delayedDevices.push(device);
          }
        }
      }

      if (delayedDevices.length > 0) {
        for (const device of delayedDevices) {
          await this.sendNotification('device_delayed', { device });
        }
      }

      logger.info('Delayed devices check completed', { count: delayedDevices.length });
    } catch (error) {
      logger.error('Delayed devices check failed', { error: error.message });
    }
  }

  // Check for warranty expiry
  async checkWarrantyExpiry(): Promise<void> {
    try {
      const devices = await storage.getDevices();
      const expiringDevices = [];

      const thresholdDate = new Date();
      thresholdDate.setDate(thresholdDate.getDate() + this.config.thresholds.warrantyExpiryDays);

      for (const device of devices) {
        if (device.warrantyExpiry) {
          const warrantyExpiry = new Date(device.warrantyExpiry);
          if (warrantyExpiry <= thresholdDate && warrantyExpiry > new Date()) {
            expiringDevices.push(device);
          }
        }
      }

      if (expiringDevices.length > 0) {
        for (const device of expiringDevices) {
          await this.sendNotification('warranty_expiring', { device });
        }
      }

      logger.info('Warranty expiry check completed', { count: expiringDevices.length });
    } catch (error) {
      logger.error('Warranty expiry check failed', { error: error.message });
    }
  }

  // Check for overdue tickets
  async checkOverdueTickets(): Promise<void> {
    try {
      const tickets = await storage.getAgentTickets();
      const overdueTickets = [];

      for (const ticket of tickets) {
        if (ticket.status !== 'closed') {
          const isOverdue = await businessDaysCalculator.isDelayed(
            new Date(ticket.createdAt),
            this.config.thresholds.overdueTicketDays
          );
          
          if (isOverdue) {
            overdueTickets.push(ticket);
          }
        }
      }

      if (overdueTickets.length > 0) {
        for (const ticket of overdueTickets) {
          await this.sendNotification('ticket_updated', { ticket });
        }
      }

      logger.info('Overdue tickets check completed', { count: overdueTickets.length });
    } catch (error) {
      logger.error('Overdue tickets check failed', { error: error.message });
    }
  }

  // Get recipients for notification type and frequency
  private getRecipientsForType(type: EmailNotificationType, frequency: 'immediate' | 'daily' | 'weekly'): string[] {
    const recipients: string[] = [];

    for (const recipient of this.recipients.values()) {
      if (recipient.preferences) {
        const hasFrequency = recipient.preferences[frequency];
        const hasType = recipient.preferences.types.includes(type);
        
        if (hasFrequency && hasType) {
          recipients.push(recipient.email);
        }
      }
    }

    return recipients;
  }

  // Generate email subject
  private generateSubject(type: EmailNotificationType, data: EmailTemplateData): string {
    switch (type) {
      case 'device_received':
        return `New Device Received - ${data.device?.model || 'Unknown'}`;
      case 'device_delayed':
        return `Device Delayed - ${data.device?.model || 'Unknown'} (${data.device?.id})`;
      case 'device_ready':
        return `Device Ready for Pickup - ${data.device?.model || 'Unknown'}`;
      case 'device_delivered':
        return `Device Delivered - ${data.device?.model || 'Unknown'}`;
      case 'ticket_created':
        return `New Ticket Created - ${data.ticket?.subject || 'Unknown'}`;
      case 'ticket_updated':
        return `Ticket Updated - ${data.ticket?.subject || 'Unknown'}`;
      case 'warranty_expiring':
        return `Warranty Expiring Soon - ${data.device?.model || 'Unknown'}`;
      case 'system_alert':
        return `System Alert - ${data.title || 'Unknown'}`;
      default:
        return 'NSEA Warranty System Notification';
    }
  }

  // Generate HTML content
  private generateHtmlContent(type: EmailNotificationType, data: EmailTemplateData): string {
    const baseHtml = `
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; margin: 0; padding: 20px; background-color: #f5f5f5; }
            .container { max-width: 600px; margin: 0 auto; background-color: white; padding: 20px; border-radius: 8px; }
            .header { background-color: #1e40af; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
            .content { padding: 20px; }
            .footer { background-color: #f8f9fa; padding: 15px; text-align: center; border-radius: 0 0 8px 8px; }
            .button { background-color: #1e40af; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; }
            .alert { padding: 15px; margin: 10px 0; border-radius: 4px; }
            .alert-warning { background-color: #fef3c7; border: 1px solid #f59e0b; }
            .alert-info { background-color: #dbeafe; border: 1px solid #3b82f6; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>NSEA Warranty System</h1>
            </div>
            <div class="content">
              ${this.getContentForType(type, data)}
            </div>
            <div class="footer">
              <p>This is an automated notification from NSEA Warranty System</p>
              <p>If you have any questions, please contact support@nsea.local</p>
            </div>
          </div>
        </body>
      </html>
    `;

    return baseHtml;
  }

  // Generate text content
  private generateTextContent(type: EmailNotificationType, data: EmailTemplateData): string {
    switch (type) {
      case 'device_received':
        return `New device received: ${data.device?.model} (ID: ${data.device?.id})\nCustomer: ${data.customer?.name}\nReceived: ${data.device?.receivedDate}`;
      case 'device_delayed':
        return `Device delayed: ${data.device?.model} (ID: ${data.device?.id})\nCustomer: ${data.customer?.name}\nReceived: ${data.device?.receivedDate}\nThis device has been delayed beyond the standard processing time.`;
      case 'device_ready':
        return `Device ready for pickup: ${data.device?.model} (ID: ${data.device?.id})\nCustomer: ${data.customer?.name}\nStatus: ${data.device?.status}`;
      case 'device_delivered':
        return `Device delivered: ${data.device?.model} (ID: ${data.device?.id})\nCustomer: ${data.customer?.name}\nDelivered: ${data.device?.deliveredDate}`;
      default:
        return 'NSEA Warranty System Notification';
    }
  }

  // Get content for specific notification type
  private getContentForType(type: EmailNotificationType, data: EmailTemplateData): string {
    switch (type) {
      case 'device_received':
        return `
          <h2>New Device Received</h2>
          <div class="alert alert-info">
            <p><strong>Device:</strong> ${data.device?.model || 'Unknown'}</p>
            <p><strong>ID:</strong> ${data.device?.id || 'Unknown'}</p>
            <p><strong>Customer:</strong> ${data.customer?.name || 'Unknown'}</p>
            <p><strong>Received:</strong> ${data.device?.receivedDate || 'Unknown'}</p>
            <p><strong>Issue:</strong> ${data.device?.issueDescription || 'Not specified'}</p>
          </div>
        `;
      case 'device_delayed':
        return `
          <h2>Device Processing Delayed</h2>
          <div class="alert alert-warning">
            <p><strong>Device:</strong> ${data.device?.model || 'Unknown'}</p>
            <p><strong>ID:</strong> ${data.device?.id || 'Unknown'}</p>
            <p><strong>Customer:</strong> ${data.customer?.name || 'Unknown'}</p>
            <p><strong>Received:</strong> ${data.device?.receivedDate || 'Unknown'}</p>
            <p><strong>Current Status:</strong> ${data.device?.status || 'Unknown'}</p>
            <p>This device has been delayed beyond the standard processing time. Please review and take appropriate action.</p>
          </div>
        `;
      default:
        return '<p>Notification content not available.</p>';
    }
  }

  // Generate daily digest HTML
  private generateDailyDigestHtml(stats: any): string {
    return `
      <h2>Daily Digest - ${stats.date}</h2>
      <div class="content">
        <h3>Daily Statistics</h3>
        <ul>
          <li>New Devices: ${stats.newDevices}</li>
          <li>Repaired Devices: ${stats.repairedDevices}</li>
          <li>Delivered Devices: ${stats.deliveredDevices}</li>
          <li>New Tickets: ${stats.newTickets}</li>
        </ul>
        
        ${stats.delayedDevices > 0 || stats.overdueTickets > 0 ? `
          <div class="alert alert-warning">
            <h4>Attention Required</h4>
            <ul>
              ${stats.delayedDevices > 0 ? `<li>Delayed Devices: ${stats.delayedDevices}</li>` : ''}
              ${stats.overdueTickets > 0 ? `<li>Overdue Tickets: ${stats.overdueTickets}</li>` : ''}
            </ul>
          </div>
        ` : ''}
      </div>
    `;
  }

  // Generate daily digest text
  private generateDailyDigestText(stats: any): string {
    return `Daily Digest - ${stats.date}\n\nDaily Statistics:\n- New Devices: ${stats.newDevices}\n- Repaired Devices: ${stats.repairedDevices}\n- Delivered Devices: ${stats.deliveredDevices}\n- New Tickets: ${stats.newTickets}\n\nDelayed Devices: ${stats.delayedDevices}\nOverdue Tickets: ${stats.overdueTickets}`;
  }

  // Generate weekly digest HTML
  private generateWeeklyDigestHtml(stats: any): string {
    return `
      <h2>Weekly Digest - Week Ending ${stats.weekEnding}</h2>
      <div class="content">
        <h3>Weekly Statistics</h3>
        <ul>
          <li>New Devices: ${stats.newDevices}</li>
          <li>Repaired Devices: ${stats.repairedDevices}</li>
          <li>Delivered Devices: ${stats.deliveredDevices}</li>
          <li>New Tickets: ${stats.newTickets}</li>
          <li>Resolved Tickets: ${stats.resolvedTickets}</li>
        </ul>
        
        <h3>Performance Metrics</h3>
        <ul>
          <li>Average Repair Time: ${stats.averageRepairTime} days</li>
          <li>Customer Satisfaction: ${stats.customerSatisfaction}%</li>
        </ul>
      </div>
    `;
  }

  // Generate weekly digest text
  private generateWeeklyDigestText(stats: any): string {
    return `Weekly Digest - Week Ending ${stats.weekEnding}\n\nWeekly Statistics:\n- New Devices: ${stats.newDevices}\n- Repaired Devices: ${stats.repairedDevices}\n- Delivered Devices: ${stats.deliveredDevices}\n- New Tickets: ${stats.newTickets}\n- Resolved Tickets: ${stats.resolvedTickets}\n\nPerformance Metrics:\n- Average Repair Time: ${stats.averageRepairTime} days\n- Customer Satisfaction: ${stats.customerSatisfaction}%`;
  }

  // Mock email sending function (replace with actual SendGrid implementation)
  private async sendEmail(params: {
    to: string[];
    subject: string;
    html: string;
    text: string;
  }): Promise<boolean> {
    try {
      // Mock implementation - in production, use SendGrid API
      logger.info('Email sent (mock)', {
        to: params.to,
        subject: params.subject,
        from: this.config.from,
      });
      return true;
    } catch (error) {
      logger.error('Email send failed', { error: error.message });
      return false;
    }
  }

  // Add or update recipient
  addRecipient(recipient: EmailRecipient): void {
    this.recipients.set(recipient.email, recipient);
    logger.info('Email recipient added', { email: recipient.email, role: recipient.role });
  }

  // Remove recipient
  removeRecipient(email: string): boolean {
    const removed = this.recipients.delete(email);
    if (removed) {
      logger.info('Email recipient removed', { email });
    }
    return removed;
  }

  // Get all recipients
  getRecipients(): EmailRecipient[] {
    return Array.from(this.recipients.values());
  }

  // Update configuration
  updateConfig(config: Partial<EmailConfig>): void {
    this.config = { ...this.config, ...config };
    logger.info('Email configuration updated', { config });
  }

  // Get configuration
  getConfig(): EmailConfig {
    return { ...this.config };
  }

  // Manual trigger for testing
  async triggerManualCheck(): Promise<void> {
    await Promise.all([
      this.checkDelayedDevices(),
      this.checkWarrantyExpiry(),
      this.checkOverdueTickets(),
    ]);
  }
}

// Create singleton instance
export const emailNotificationService = new EmailNotificationService();

// Export types for use in other modules
export type { EmailNotificationType, EmailRecipient, EmailTemplateData };