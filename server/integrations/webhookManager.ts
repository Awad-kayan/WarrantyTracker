import { logger } from '../utils/logger';
import { auditLogger } from '../security/auditLogger';
import fetch from 'node-fetch';

export interface WebhookEndpoint {
  id: string;
  url: string;
  name: string;
  description: string;
  events: WebhookEvent[];
  active: boolean;
  secret?: string;
  headers?: Record<string, string>;
  retryPolicy: {
    maxRetries: number;
    backoffMultiplier: number;
    maxBackoffSeconds: number;
  };
  createdBy: string;
  createdAt: Date;
  lastTriggered?: Date;
  totalDeliveries: number;
  successfulDeliveries: number;
  failedDeliveries: number;
}

export type WebhookEvent = 
  | 'device.created'
  | 'device.updated'
  | 'device.deleted'
  | 'device.status_changed'
  | 'customer.created'
  | 'customer.updated'
  | 'customer.deleted'
  | 'ticket.created'
  | 'ticket.updated'
  | 'ticket.resolved'
  | 'delivery.created'
  | 'delivery.completed'
  | 'vendor.created'
  | 'vendor.updated'
  | 'user.created'
  | 'user.updated'
  | 'notification.sent'
  | 'backup.completed'
  | 'report.generated';

export interface WebhookPayload {
  id: string;
  event: WebhookEvent;
  timestamp: Date;
  data: any;
  metadata: {
    source: string;
    version: string;
    userId?: string;
    userEmail?: string;
    ipAddress?: string;
  };
}

export interface WebhookDelivery {
  id: string;
  webhookId: string;
  payload: WebhookPayload;
  url: string;
  httpStatus?: number;
  response?: string;
  error?: string;
  attempts: number;
  deliveredAt?: Date;
  createdAt: Date;
  nextRetryAt?: Date;
}

class WebhookManager {
  private webhooks: Map<string, WebhookEndpoint> = new Map();
  private pendingDeliveries: WebhookDelivery[] = [];
  private deliveryHistory: WebhookDelivery[] = [];
  private readonly MAX_HISTORY = 1000;
  private readonly DELIVERY_TIMEOUT = 30000; // 30 seconds

  constructor() {
    // Start delivery processor
    this.startDeliveryProcessor();
  }

  // Register a new webhook endpoint
  async registerWebhook(params: {
    url: string;
    name: string;
    description: string;
    events: WebhookEvent[];
    secret?: string;
    headers?: Record<string, string>;
    createdBy: string;
  }): Promise<WebhookEndpoint> {
    const webhook: WebhookEndpoint = {
      id: `webhook_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      url: params.url,
      name: params.name,
      description: params.description,
      events: params.events,
      active: true,
      secret: params.secret,
      headers: params.headers,
      retryPolicy: {
        maxRetries: 3,
        backoffMultiplier: 2,
        maxBackoffSeconds: 300,
      },
      createdBy: params.createdBy,
      createdAt: new Date(),
      totalDeliveries: 0,
      successfulDeliveries: 0,
      failedDeliveries: 0,
    };

    this.webhooks.set(webhook.id, webhook);

    logger.info('Webhook registered', {
      webhookId: webhook.id,
      url: webhook.url,
      events: webhook.events,
      createdBy: webhook.createdBy,
    });

    return webhook;
  }

  // Trigger webhook for an event
  async triggerWebhook(event: WebhookEvent, data: any, metadata: {
    userId?: string;
    userEmail?: string;
    ipAddress?: string;
  }): Promise<void> {
    const relevantWebhooks = Array.from(this.webhooks.values())
      .filter(webhook => webhook.active && webhook.events.includes(event));

    if (relevantWebhooks.length === 0) {
      logger.debug('No webhooks registered for event', { event });
      return;
    }

    const payload: WebhookPayload = {
      id: `payload_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      event,
      timestamp: new Date(),
      data,
      metadata: {
        source: 'nsea-warranty-system',
        version: '1.0.0',
        ...metadata,
      },
    };

    // Create delivery jobs for each webhook
    for (const webhook of relevantWebhooks) {
      const delivery: WebhookDelivery = {
        id: `delivery_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        webhookId: webhook.id,
        payload,
        url: webhook.url,
        attempts: 0,
        createdAt: new Date(),
      };

      this.pendingDeliveries.push(delivery);
      webhook.totalDeliveries++;
      this.webhooks.set(webhook.id, webhook);
    }

    logger.info('Webhook triggered', {
      event,
      payloadId: payload.id,
      webhookCount: relevantWebhooks.length,
    });
  }

  // Process pending deliveries
  private async startDeliveryProcessor(): Promise<void> {
    setInterval(async () => {
      await this.processDeliveries();
    }, 5000); // Process every 5 seconds
  }

  // Process webhook deliveries
  private async processDeliveries(): Promise<void> {
    if (this.pendingDeliveries.length === 0) return;

    const deliveriesToProcess = this.pendingDeliveries.filter(delivery => {
      return !delivery.nextRetryAt || delivery.nextRetryAt <= new Date();
    });

    for (const delivery of deliveriesToProcess) {
      await this.deliverWebhook(delivery);
    }
  }

  // Deliver a single webhook
  private async deliverWebhook(delivery: WebhookDelivery): Promise<void> {
    const webhook = this.webhooks.get(delivery.webhookId);
    if (!webhook || !webhook.active) {
      this.removeDelivery(delivery.id);
      return;
    }

    delivery.attempts++;
    
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'User-Agent': 'NSEA-Webhook-Delivery/1.0',
        'X-Webhook-ID': webhook.id,
        'X-Webhook-Event': delivery.payload.event,
        'X-Webhook-Delivery': delivery.id,
        'X-Webhook-Timestamp': delivery.payload.timestamp.toISOString(),
        ...webhook.headers,
      };

      // Add signature if secret is provided
      if (webhook.secret) {
        const signature = this.generateSignature(delivery.payload, webhook.secret);
        headers['X-Webhook-Signature'] = signature;
      }

      const response = await fetch(webhook.url, {
        method: 'POST',
        headers,
        body: JSON.stringify(delivery.payload),
        timeout: this.DELIVERY_TIMEOUT,
      });

      delivery.httpStatus = response.status;
      delivery.response = await response.text();

      if (response.ok) {
        delivery.deliveredAt = new Date();
        webhook.successfulDeliveries++;
        webhook.lastTriggered = new Date();
        
        logger.info('Webhook delivered successfully', {
          webhookId: webhook.id,
          deliveryId: delivery.id,
          httpStatus: delivery.httpStatus,
          attempts: delivery.attempts,
        });

        this.removeDelivery(delivery.id);
      } else {
        throw new Error(`HTTP ${response.status}: ${delivery.response}`);
      }
    } catch (error) {
      delivery.error = error.message;
      webhook.failedDeliveries++;
      
      logger.warn('Webhook delivery failed', {
        webhookId: webhook.id,
        deliveryId: delivery.id,
        error: error.message,
        attempts: delivery.attempts,
      });

      // Retry logic
      if (delivery.attempts < webhook.retryPolicy.maxRetries) {
        const backoffSeconds = Math.min(
          webhook.retryPolicy.backoffMultiplier ** (delivery.attempts - 1),
          webhook.retryPolicy.maxBackoffSeconds
        );
        delivery.nextRetryAt = new Date(Date.now() + backoffSeconds * 1000);
        
        logger.info('Webhook delivery scheduled for retry', {
          webhookId: webhook.id,
          deliveryId: delivery.id,
          nextRetryAt: delivery.nextRetryAt,
          attempt: delivery.attempts,
        });
      } else {
        logger.error('Webhook delivery failed permanently', {
          webhookId: webhook.id,
          deliveryId: delivery.id,
          finalError: error.message,
          totalAttempts: delivery.attempts,
        });
        
        this.removeDelivery(delivery.id);
      }
    }

    // Update webhook stats
    this.webhooks.set(webhook.id, webhook);
    
    // Add to history
    this.deliveryHistory.unshift({ ...delivery });
    if (this.deliveryHistory.length > this.MAX_HISTORY) {
      this.deliveryHistory.pop();
    }
  }

  // Generate webhook signature
  private generateSignature(payload: WebhookPayload, secret: string): string {
    const crypto = require('crypto');
    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(JSON.stringify(payload));
    return `sha256=${hmac.digest('hex')}`;
  }

  // Remove delivery from pending queue
  private removeDelivery(deliveryId: string): void {
    this.pendingDeliveries = this.pendingDeliveries.filter(d => d.id !== deliveryId);
  }

  // Get webhook by ID
  getWebhook(webhookId: string): WebhookEndpoint | undefined {
    return this.webhooks.get(webhookId);
  }

  // Get all webhooks
  getWebhooks(userId?: string): WebhookEndpoint[] {
    const webhooks = Array.from(this.webhooks.values());
    return userId ? webhooks.filter(w => w.createdBy === userId) : webhooks;
  }

  // Update webhook
  async updateWebhook(webhookId: string, updates: Partial<WebhookEndpoint>): Promise<WebhookEndpoint> {
    const webhook = this.webhooks.get(webhookId);
    if (!webhook) {
      throw new Error(`Webhook not found: ${webhookId}`);
    }

    const updated = { ...webhook, ...updates };
    this.webhooks.set(webhookId, updated);

    logger.info('Webhook updated', {
      webhookId,
      updates: Object.keys(updates),
    });

    return updated;
  }

  // Delete webhook
  async deleteWebhook(webhookId: string): Promise<boolean> {
    const webhook = this.webhooks.get(webhookId);
    if (!webhook) return false;

    // Remove pending deliveries
    this.pendingDeliveries = this.pendingDeliveries.filter(d => d.webhookId !== webhookId);
    
    // Remove webhook
    this.webhooks.delete(webhookId);

    logger.info('Webhook deleted', { webhookId });

    return true;
  }

  // Test webhook endpoint
  async testWebhook(webhookId: string): Promise<{ success: boolean; response?: string; error?: string }> {
    const webhook = this.webhooks.get(webhookId);
    if (!webhook) {
      throw new Error(`Webhook not found: ${webhookId}`);
    }

    const testPayload: WebhookPayload = {
      id: `test_${Date.now()}`,
      event: 'device.created',
      timestamp: new Date(),
      data: { test: true, message: 'This is a test webhook delivery' },
      metadata: {
        source: 'nsea-warranty-system',
        version: '1.0.0',
      },
    };

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'User-Agent': 'NSEA-Webhook-Test/1.0',
        'X-Webhook-ID': webhook.id,
        'X-Webhook-Event': testPayload.event,
        'X-Webhook-Test': 'true',
        ...webhook.headers,
      };

      if (webhook.secret) {
        const signature = this.generateSignature(testPayload, webhook.secret);
        headers['X-Webhook-Signature'] = signature;
      }

      const response = await fetch(webhook.url, {
        method: 'POST',
        headers,
        body: JSON.stringify(testPayload),
        timeout: this.DELIVERY_TIMEOUT,
      });

      const responseText = await response.text();

      logger.info('Webhook test completed', {
        webhookId,
        success: response.ok,
        httpStatus: response.status,
      });

      return {
        success: response.ok,
        response: responseText,
      };
    } catch (error) {
      logger.error('Webhook test failed', {
        webhookId,
        error: error.message,
      });

      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Get webhook statistics
  getWebhookStats(): {
    totalWebhooks: number;
    activeWebhooks: number;
    totalDeliveries: number;
    successfulDeliveries: number;
    failedDeliveries: number;
    pendingDeliveries: number;
    eventStats: Record<WebhookEvent, number>;
    recentDeliveries: WebhookDelivery[];
  } {
    const webhooks = Array.from(this.webhooks.values());
    
    const totalWebhooks = webhooks.length;
    const activeWebhooks = webhooks.filter(w => w.active).length;
    const totalDeliveries = webhooks.reduce((sum, w) => sum + w.totalDeliveries, 0);
    const successfulDeliveries = webhooks.reduce((sum, w) => sum + w.successfulDeliveries, 0);
    const failedDeliveries = webhooks.reduce((sum, w) => sum + w.failedDeliveries, 0);
    const pendingDeliveries = this.pendingDeliveries.length;

    // Event statistics
    const eventStats: Record<string, number> = {};
    this.deliveryHistory.forEach(delivery => {
      eventStats[delivery.payload.event] = (eventStats[delivery.payload.event] || 0) + 1;
    });

    // Recent deliveries
    const recentDeliveries = this.deliveryHistory.slice(0, 20);

    return {
      totalWebhooks,
      activeWebhooks,
      totalDeliveries,
      successfulDeliveries,
      failedDeliveries,
      pendingDeliveries,
      eventStats: eventStats as Record<WebhookEvent, number>,
      recentDeliveries,
    };
  }

  // Get delivery history for a webhook
  getDeliveryHistory(webhookId: string): WebhookDelivery[] {
    return this.deliveryHistory.filter(d => d.webhookId === webhookId);
  }

  // Pause webhook
  async pauseWebhook(webhookId: string): Promise<boolean> {
    const webhook = this.webhooks.get(webhookId);
    if (!webhook) return false;

    webhook.active = false;
    this.webhooks.set(webhookId, webhook);

    logger.info('Webhook paused', { webhookId });

    return true;
  }

  // Resume webhook
  async resumeWebhook(webhookId: string): Promise<boolean> {
    const webhook = this.webhooks.get(webhookId);
    if (!webhook) return false;

    webhook.active = true;
    this.webhooks.set(webhookId, webhook);

    logger.info('Webhook resumed', { webhookId });

    return true;
  }
}

export const webhookManager = new WebhookManager();