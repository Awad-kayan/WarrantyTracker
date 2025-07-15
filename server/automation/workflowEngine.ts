import { storage } from '../storage';
import { logger } from '../utils/logger';
import { webhookManager } from '../integrations/webhookManager';
import { auditLogger } from '../security/auditLogger';
import { emailService } from '../emailService';

export interface WorkflowRule {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  trigger: WorkflowTrigger;
  conditions: WorkflowCondition[];
  actions: WorkflowAction[];
  priority: number;
  createdBy: string;
  createdAt: Date;
  lastTriggered?: Date;
  triggerCount: number;
  successCount: number;
  failureCount: number;
}

export interface WorkflowTrigger {
  type: 'event' | 'schedule' | 'manual';
  event?: string; // e.g., 'device.status_changed', 'ticket.created'
  schedule?: string; // cron expression
  conditions?: Record<string, any>;
}

export interface WorkflowCondition {
  field: string;
  operator: 'equals' | 'not_equals' | 'contains' | 'greater_than' | 'less_than' | 'exists' | 'not_exists';
  value: any;
  logicalOperator?: 'and' | 'or';
}

export interface WorkflowAction {
  type: 'update_status' | 'send_notification' | 'create_ticket' | 'assign_technician' | 'send_email' | 'webhook' | 'create_reminder';
  parameters: Record<string, any>;
}

export interface WorkflowExecution {
  id: string;
  ruleId: string;
  triggerData: any;
  status: 'pending' | 'running' | 'completed' | 'failed';
  startedAt: Date;
  completedAt?: Date;
  error?: string;
  actions: {
    type: string;
    status: 'pending' | 'completed' | 'failed';
    result?: any;
    error?: string;
  }[];
}

class WorkflowEngine {
  private rules: Map<string, WorkflowRule> = new Map();
  private executions: Map<string, WorkflowExecution> = new Map();
  private scheduledJobs: Map<string, NodeJS.Timer> = new Map();

  constructor() {
    // Initialize with default rules
    this.initializeDefaultRules();
    
    // Start execution processor
    this.startExecutionProcessor();
  }

  // Initialize default workflow rules
  private initializeDefaultRules(): void {
    const defaultRules: Omit<WorkflowRule, 'id' | 'createdAt' | 'triggerCount' | 'successCount' | 'failureCount'>[] = [
      {
        name: 'Auto-assign devices to technicians',
        description: 'Automatically assign new devices to available technicians based on workload',
        enabled: true,
        trigger: {
          type: 'event',
          event: 'device.created',
        },
        conditions: [
          {
            field: 'assignedTechnicianId',
            operator: 'not_exists',
            value: null,
          },
        ],
        actions: [
          {
            type: 'assign_technician',
            parameters: {
              strategy: 'least_loaded',
            },
          },
        ],
        priority: 1,
        createdBy: 'system',
      },
      {
        name: 'Notify on delayed devices',
        description: 'Send notifications when devices are delayed beyond threshold',
        enabled: true,
        trigger: {
          type: 'schedule',
          schedule: '0 9 * * *', // Daily at 9 AM
        },
        conditions: [
          {
            field: 'daysSinceReceived',
            operator: 'greater_than',
            value: 10,
          },
          {
            field: 'status',
            operator: 'not_equals',
            value: 'delivered_to_customer',
          },
        ],
        actions: [
          {
            type: 'send_notification',
            parameters: {
              type: 'delayed_device',
              priority: 'high',
            },
          },
          {
            type: 'send_email',
            parameters: {
              template: 'delayed_device_alert',
              recipients: ['admin@example.com'],
            },
          },
        ],
        priority: 2,
        createdBy: 'system',
      },
      {
        name: 'Auto-create tickets for warranty issues',
        description: 'Automatically create agent tickets for devices with warranty issues',
        enabled: true,
        trigger: {
          type: 'event',
          event: 'device.status_changed',
        },
        conditions: [
          {
            field: 'status',
            operator: 'equals',
            value: 'awaiting_replacement',
          },
          {
            field: 'warrantyStatus',
            operator: 'equals',
            value: 'active',
          },
        ],
        actions: [
          {
            type: 'create_ticket',
            parameters: {
              priority: 'high',
              subject: 'Warranty replacement required',
              assignTo: 'warranty_team',
            },
          },
        ],
        priority: 1,
        createdBy: 'system',
      },
      {
        name: 'Send delivery reminders',
        description: 'Send reminders for devices ready for delivery',
        enabled: true,
        trigger: {
          type: 'schedule',
          schedule: '0 14 * * *', // Daily at 2 PM
        },
        conditions: [
          {
            field: 'status',
            operator: 'equals',
            value: 'repaired_ready',
          },
          {
            field: 'daysSinceRepaired',
            operator: 'greater_than',
            value: 2,
          },
        ],
        actions: [
          {
            type: 'send_notification',
            parameters: {
              type: 'delivery_reminder',
              priority: 'medium',
            },
          },
          {
            type: 'create_reminder',
            parameters: {
              type: 'delivery_followup',
              dueDate: '+1d',
            },
          },
        ],
        priority: 3,
        createdBy: 'system',
      },
    ];

    defaultRules.forEach(rule => {
      const workflowRule: WorkflowRule = {
        ...rule,
        id: `rule_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        createdAt: new Date(),
        triggerCount: 0,
        successCount: 0,
        failureCount: 0,
      };
      this.rules.set(workflowRule.id, workflowRule);
    });

    logger.info('Default workflow rules initialized', { count: defaultRules.length });
  }

  // Create a new workflow rule
  async createRule(rule: Omit<WorkflowRule, 'id' | 'createdAt' | 'triggerCount' | 'successCount' | 'failureCount'>): Promise<WorkflowRule> {
    const workflowRule: WorkflowRule = {
      ...rule,
      id: `rule_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date(),
      triggerCount: 0,
      successCount: 0,
      failureCount: 0,
    };

    this.rules.set(workflowRule.id, workflowRule);

    // Schedule if it's a scheduled rule
    if (rule.trigger.type === 'schedule' && rule.trigger.schedule) {
      this.scheduleRule(workflowRule);
    }

    logger.info('Workflow rule created', {
      ruleId: workflowRule.id,
      name: workflowRule.name,
      trigger: workflowRule.trigger,
    });

    return workflowRule;
  }

  // Trigger workflow rules for an event
  async triggerEvent(event: string, data: any, context?: any): Promise<void> {
    const relevantRules = Array.from(this.rules.values())
      .filter(rule => rule.enabled && rule.trigger.type === 'event' && rule.trigger.event === event)
      .sort((a, b) => a.priority - b.priority);

    if (relevantRules.length === 0) {
      logger.debug('No workflow rules found for event', { event });
      return;
    }

    logger.info('Triggering workflow rules for event', {
      event,
      ruleCount: relevantRules.length,
    });

    for (const rule of relevantRules) {
      await this.executeRule(rule, data, context);
    }
  }

  // Execute a workflow rule
  private async executeRule(rule: WorkflowRule, triggerData: any, context?: any): Promise<void> {
    const execution: WorkflowExecution = {
      id: `exec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      ruleId: rule.id,
      triggerData,
      status: 'pending',
      startedAt: new Date(),
      actions: rule.actions.map(action => ({
        type: action.type,
        status: 'pending',
      })),
    };

    this.executions.set(execution.id, execution);
    rule.triggerCount++;
    
    try {
      // Check conditions
      if (!await this.evaluateConditions(rule.conditions, triggerData, context)) {
        logger.debug('Workflow rule conditions not met', {
          ruleId: rule.id,
          executionId: execution.id,
        });
        execution.status = 'completed';
        execution.completedAt = new Date();
        this.executions.set(execution.id, execution);
        return;
      }

      execution.status = 'running';
      this.executions.set(execution.id, execution);

      logger.info('Executing workflow rule', {
        ruleId: rule.id,
        executionId: execution.id,
        actionCount: rule.actions.length,
      });

      // Execute actions
      for (let i = 0; i < rule.actions.length; i++) {
        const action = rule.actions[i];
        const executionAction = execution.actions[i];

        try {
          const result = await this.executeAction(action, triggerData, context);
          executionAction.status = 'completed';
          executionAction.result = result;
        } catch (error) {
          executionAction.status = 'failed';
          executionAction.error = error.message;
          
          logger.error('Workflow action failed', {
            ruleId: rule.id,
            executionId: execution.id,
            actionType: action.type,
            error: error.message,
          });
        }
      }

      execution.status = 'completed';
      execution.completedAt = new Date();
      rule.successCount++;
      
      logger.info('Workflow rule executed successfully', {
        ruleId: rule.id,
        executionId: execution.id,
        duration: execution.completedAt.getTime() - execution.startedAt.getTime(),
      });

    } catch (error) {
      execution.status = 'failed';
      execution.error = error.message;
      execution.completedAt = new Date();
      rule.failureCount++;
      
      logger.error('Workflow rule execution failed', {
        ruleId: rule.id,
        executionId: execution.id,
        error: error.message,
      });
    }

    rule.lastTriggered = new Date();
    this.rules.set(rule.id, rule);
    this.executions.set(execution.id, execution);
  }

  // Evaluate workflow conditions
  private async evaluateConditions(conditions: WorkflowCondition[], data: any, context?: any): Promise<boolean> {
    if (conditions.length === 0) return true;

    let result = true;
    let currentLogicalOp = 'and';

    for (const condition of conditions) {
      const conditionResult = await this.evaluateCondition(condition, data, context);
      
      if (currentLogicalOp === 'and') {
        result = result && conditionResult;
      } else {
        result = result || conditionResult;
      }

      currentLogicalOp = condition.logicalOperator || 'and';
    }

    return result;
  }

  // Evaluate a single condition
  private async evaluateCondition(condition: WorkflowCondition, data: any, context?: any): Promise<boolean> {
    const fieldValue = this.getFieldValue(condition.field, data, context);

    switch (condition.operator) {
      case 'equals':
        return fieldValue === condition.value;
      case 'not_equals':
        return fieldValue !== condition.value;
      case 'contains':
        return typeof fieldValue === 'string' && fieldValue.includes(condition.value);
      case 'greater_than':
        return Number(fieldValue) > Number(condition.value);
      case 'less_than':
        return Number(fieldValue) < Number(condition.value);
      case 'exists':
        return fieldValue !== null && fieldValue !== undefined;
      case 'not_exists':
        return fieldValue === null || fieldValue === undefined;
      default:
        return false;
    }
  }

  // Get field value from data or context
  private getFieldValue(field: string, data: any, context?: any): any {
    // Support nested field access with dot notation
    const parts = field.split('.');
    let value = data;

    for (const part of parts) {
      if (value === null || value === undefined) break;
      value = value[part];
    }

    // If not found in data, check context
    if (value === undefined && context) {
      value = context[field];
    }

    return value;
  }

  // Execute a workflow action
  private async executeAction(action: WorkflowAction, triggerData: any, context?: any): Promise<any> {
    switch (action.type) {
      case 'update_status':
        return await this.executeUpdateStatus(action.parameters, triggerData);
      case 'send_notification':
        return await this.executeSendNotification(action.parameters, triggerData);
      case 'create_ticket':
        return await this.executeCreateTicket(action.parameters, triggerData);
      case 'assign_technician':
        return await this.executeAssignTechnician(action.parameters, triggerData);
      case 'send_email':
        return await this.executeSendEmail(action.parameters, triggerData);
      case 'webhook':
        return await this.executeWebhook(action.parameters, triggerData);
      case 'create_reminder':
        return await this.executeCreateReminder(action.parameters, triggerData);
      default:
        throw new Error(`Unknown action type: ${action.type}`);
    }
  }

  // Execute update status action
  private async executeUpdateStatus(parameters: any, triggerData: any): Promise<any> {
    const { deviceId, status, notes } = parameters;
    const id = deviceId || triggerData.id;
    
    if (!id) throw new Error('Device ID is required for update status action');

    const result = await storage.updateDeviceStatus({
      deviceId: id,
      status,
      notes,
      technicianId: 'system',
    });

    return { deviceId: id, newStatus: status, result };
  }

  // Execute send notification action
  private async executeSendNotification(parameters: any, triggerData: any): Promise<any> {
    // This would integrate with the notification system
    logger.info('Workflow notification sent', {
      type: parameters.type,
      priority: parameters.priority,
      deviceId: triggerData.id,
    });

    return { sent: true, type: parameters.type };
  }

  // Execute create ticket action
  private async executeCreateTicket(parameters: any, triggerData: any): Promise<any> {
    const ticket = await storage.createAgentTicket({
      deviceId: triggerData.id,
      subject: parameters.subject,
      message: parameters.message || 'Automatically generated ticket',
      priority: parameters.priority || 'medium',
      status: 'open',
      createdBy: 'system',
    });

    return { ticketId: ticket.id, ticketNumber: ticket.ticketNumber };
  }

  // Execute assign technician action
  private async executeAssignTechnician(parameters: any, triggerData: any): Promise<any> {
    const { strategy } = parameters;
    
    // Get available technicians
    const technicians = await storage.getAllUsers();
    const availableTechnicians = technicians.filter(u => u.role === 'technician');
    
    if (availableTechnicians.length === 0) {
      throw new Error('No available technicians');
    }

    let selectedTechnician;
    
    if (strategy === 'least_loaded') {
      // Get technician workloads
      const workloads = await Promise.all(
        availableTechnicians.map(async (tech) => {
          const devices = await storage.getDevices('', '', tech.id, 'technician');
          return { technician: tech, workload: devices.length };
        })
      );
      
      // Find technician with least workload
      workloads.sort((a, b) => a.workload - b.workload);
      selectedTechnician = workloads[0].technician;
    } else {
      // Random assignment
      selectedTechnician = availableTechnicians[Math.floor(Math.random() * availableTechnicians.length)];
    }

    // Assign technician
    await storage.updateDevice(triggerData.id, {
      assignedTechnicianId: selectedTechnician.id,
    });

    return { 
      technicianId: selectedTechnician.id, 
      technicianName: `${selectedTechnician.firstName} ${selectedTechnician.lastName}` 
    };
  }

  // Execute send email action
  private async executeSendEmail(parameters: any, triggerData: any): Promise<any> {
    const { template, recipients } = parameters;
    
    // This would integrate with the email service
    logger.info('Workflow email sent', {
      template,
      recipients,
      deviceId: triggerData.id,
    });

    return { sent: true, template, recipients };
  }

  // Execute webhook action
  private async executeWebhook(parameters: any, triggerData: any): Promise<any> {
    await webhookManager.triggerWebhook(parameters.event, triggerData, {
      userId: 'system',
      userEmail: 'system@nsea.local',
    });

    return { webhookTriggered: true, event: parameters.event };
  }

  // Execute create reminder action
  private async executeCreateReminder(parameters: any, triggerData: any): Promise<any> {
    // This would integrate with a reminder system
    logger.info('Workflow reminder created', {
      type: parameters.type,
      dueDate: parameters.dueDate,
      deviceId: triggerData.id,
    });

    return { reminderCreated: true, type: parameters.type };
  }

  // Schedule a workflow rule
  private scheduleRule(rule: WorkflowRule): void {
    if (rule.trigger.type !== 'schedule' || !rule.trigger.schedule) return;

    // Parse cron expression (simplified)
    const cronPattern = rule.trigger.schedule;
    
    // For now, implement basic scheduling
    // In production, you'd use a proper cron parser like node-cron
    const interval = this.parseCronToInterval(cronPattern);
    
    if (interval) {
      const timer = setInterval(async () => {
        if (rule.enabled) {
          await this.executeRule(rule, {}, { scheduled: true });
        }
      }, interval);
      
      this.scheduledJobs.set(rule.id, timer);
      
      logger.info('Workflow rule scheduled', {
        ruleId: rule.id,
        schedule: cronPattern,
        interval,
      });
    }
  }

  // Parse cron expression to interval (simplified)
  private parseCronToInterval(cronPattern: string): number | null {
    // Simplified cron parsing - in production use a proper library
    if (cronPattern === '0 9 * * *') return 24 * 60 * 60 * 1000; // Daily at 9 AM
    if (cronPattern === '0 14 * * *') return 24 * 60 * 60 * 1000; // Daily at 2 PM
    if (cronPattern === '0 * * * *') return 60 * 60 * 1000; // Every hour
    if (cronPattern === '*/5 * * * *') return 5 * 60 * 1000; // Every 5 minutes
    
    return null;
  }

  // Start execution processor
  private startExecutionProcessor(): void {
    setInterval(() => {
      this.cleanupOldExecutions();
    }, 60000); // Cleanup every minute
  }

  // Cleanup old executions
  private cleanupOldExecutions(): void {
    const cutoffTime = new Date(Date.now() - 24 * 60 * 60 * 1000); // 24 hours ago
    let cleanedCount = 0;

    for (const [executionId, execution] of this.executions.entries()) {
      if (execution.startedAt < cutoffTime) {
        this.executions.delete(executionId);
        cleanedCount++;
      }
    }

    if (cleanedCount > 0) {
      logger.debug('Cleaned up old workflow executions', { count: cleanedCount });
    }
  }

  // Get all workflow rules
  getRules(): WorkflowRule[] {
    return Array.from(this.rules.values());
  }

  // Get workflow rule by ID
  getRule(ruleId: string): WorkflowRule | undefined {
    return this.rules.get(ruleId);
  }

  // Update workflow rule
  async updateRule(ruleId: string, updates: Partial<WorkflowRule>): Promise<WorkflowRule> {
    const rule = this.rules.get(ruleId);
    if (!rule) {
      throw new Error(`Workflow rule not found: ${ruleId}`);
    }

    const updated = { ...rule, ...updates };
    this.rules.set(ruleId, updated);

    // Reschedule if needed
    if (updated.trigger.type === 'schedule') {
      const existingTimer = this.scheduledJobs.get(ruleId);
      if (existingTimer) {
        clearInterval(existingTimer);
        this.scheduledJobs.delete(ruleId);
      }
      
      if (updated.enabled) {
        this.scheduleRule(updated);
      }
    }

    logger.info('Workflow rule updated', { ruleId, updates: Object.keys(updates) });

    return updated;
  }

  // Delete workflow rule
  async deleteRule(ruleId: string): Promise<boolean> {
    const rule = this.rules.get(ruleId);
    if (!rule) return false;

    // Clear scheduled job
    const timer = this.scheduledJobs.get(ruleId);
    if (timer) {
      clearInterval(timer);
      this.scheduledJobs.delete(ruleId);
    }

    // Remove rule
    this.rules.delete(ruleId);

    logger.info('Workflow rule deleted', { ruleId });

    return true;
  }

  // Get workflow statistics
  getWorkflowStats(): {
    totalRules: number;
    activeRules: number;
    totalExecutions: number;
    successfulExecutions: number;
    failedExecutions: number;
    recentExecutions: WorkflowExecution[];
    rulePerformance: { ruleId: string; name: string; triggerCount: number; successRate: number }[];
  } {
    const rules = Array.from(this.rules.values());
    const executions = Array.from(this.executions.values());
    
    const totalRules = rules.length;
    const activeRules = rules.filter(r => r.enabled).length;
    const totalExecutions = executions.length;
    const successfulExecutions = executions.filter(e => e.status === 'completed').length;
    const failedExecutions = executions.filter(e => e.status === 'failed').length;
    
    const recentExecutions = executions
      .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime())
      .slice(0, 20);

    const rulePerformance = rules.map(rule => ({
      ruleId: rule.id,
      name: rule.name,
      triggerCount: rule.triggerCount,
      successRate: rule.triggerCount > 0 ? (rule.successCount / rule.triggerCount) * 100 : 0,
    }));

    return {
      totalRules,
      activeRules,
      totalExecutions,
      successfulExecutions,
      failedExecutions,
      recentExecutions,
      rulePerformance,
    };
  }

  // Manual trigger for a rule
  async manualTrigger(ruleId: string, data: any): Promise<WorkflowExecution> {
    const rule = this.rules.get(ruleId);
    if (!rule) {
      throw new Error(`Workflow rule not found: ${ruleId}`);
    }

    await this.executeRule(rule, data, { manual: true });
    
    // Return the most recent execution for this rule
    const executions = Array.from(this.executions.values())
      .filter(e => e.ruleId === ruleId)
      .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());
    
    return executions[0];
  }
}

export const workflowEngine = new WorkflowEngine();