import { db } from "../db";
import { 
  workflowRules, 
  workflowExecutions, 
  automationLogs, 
  devices, 
  users, 
  smartAssignmentRules,
  technicianWorkloads,
  statusLogs
} from "@shared/schema";
import { eq, and, desc, asc, sql, or, lt, gte } from "drizzle-orm";
import { getCached, setCached, cacheKeys } from "../cache";
import { logger } from "../utils/logger";
import { sendEmail } from "../emailService";

export interface WorkflowRule {
  id: number;
  name: string;
  description?: string;
  triggerType: "device_status_change" | "time_based" | "performance_threshold" | "manual_trigger";
  triggerConditions: any;
  actions: WorkflowAction[];
  priority: "low" | "medium" | "high" | "critical";
  isActive: boolean;
  createdBy: string;
  executionCount: number;
  lastTriggered?: Date;
}

export interface WorkflowAction {
  type: "assign_technician" | "send_notification" | "update_status" | "create_ticket" | "send_email" | "escalate_priority";
  parameters: any;
  conditions?: any;
}

export interface WorkflowExecution {
  id: number;
  workflowRuleId: number;
  deviceId?: number;
  triggeredBy?: string;
  status: "pending" | "running" | "completed" | "failed" | "cancelled";
  executionData: any;
  results?: any;
  errorMessage?: string;
  startedAt: Date;
  completedAt?: Date;
}

export interface TechnicianWorkload {
  technicianId: string;
  currentWorkload: number;
  maxCapacity: number;
  specializations: string[];
  availability: any;
  performanceMetrics: any;
}

export class WorkflowAutomationEngine {
  private static instance: WorkflowAutomationEngine;
  private executionQueue: WorkflowExecution[] = [];
  private isProcessing = false;
  
  public static getInstance(): WorkflowAutomationEngine {
    if (!WorkflowAutomationEngine.instance) {
      WorkflowAutomationEngine.instance = new WorkflowAutomationEngine();
    }
    return WorkflowAutomationEngine.instance;
  }

  /**
   * Create a new workflow rule
   */
  async createWorkflowRule(ruleData: Omit<WorkflowRule, 'id' | 'executionCount' | 'lastTriggered'>): Promise<WorkflowRule> {
    try {
      const [rule] = await db.insert(workflowRules).values({
        name: ruleData.name,
        description: ruleData.description,
        triggerType: ruleData.triggerType,
        triggerConditions: ruleData.triggerConditions,
        actions: ruleData.actions,
        priority: ruleData.priority,
        isActive: ruleData.isActive,
        createdBy: ruleData.createdBy,
        executionCount: 0
      }).returning();

      logger.info(`Workflow rule created: ${rule.name} (ID: ${rule.id})`);
      return {
        id: rule.id,
        name: rule.name,
        description: rule.description,
        triggerType: rule.triggerType,
        triggerConditions: rule.triggerConditions,
        actions: rule.actions || [],
        priority: rule.priority,
        isActive: rule.isActive,
        createdBy: rule.createdBy,
        executionCount: rule.executionCount,
        lastTriggered: rule.lastTriggered
      };
    } catch (error) {
      logger.error("Error creating workflow rule:", error);
      throw error;
    }
  }

  /**
   * Trigger workflow rules based on device status changes
   */
  async triggerDeviceStatusWorkflows(deviceId: number, oldStatus: string, newStatus: string, triggeredBy: string): Promise<void> {
    try {
      // Get all active workflow rules for device status changes
      const rules = await db.query.workflowRules.findMany({
        where: and(
          eq(workflowRules.triggerType, "device_status_change"),
          eq(workflowRules.isActive, true)
        ),
        orderBy: desc(workflowRules.priority)
      });

      for (const rule of rules) {
        const conditions = rule.triggerConditions;
        
        // Check if this rule applies to the status change
        if (this.evaluateStatusChangeConditions(conditions, oldStatus, newStatus, deviceId)) {
          await this.executeWorkflow(rule.id, {
            deviceId,
            oldStatus,
            newStatus,
            triggeredBy
          });
        }
      }
    } catch (error) {
      logger.error("Error triggering device status workflows:", error);
    }
  }

  /**
   * Execute a workflow rule
   */
  async executeWorkflow(workflowRuleId: number, executionData: any): Promise<WorkflowExecution> {
    try {
      // Create workflow execution record
      const [execution] = await db.insert(workflowExecutions).values({
        workflowRuleId,
        deviceId: executionData.deviceId,
        triggeredBy: executionData.triggeredBy,
        executionStatus: "pending",
        executionData,
        startedAt: new Date()
      }).returning();

      // Update rule execution count
      await db.update(workflowRules)
        .set({ 
          executionCount: sql`${workflowRules.executionCount} + 1`,
          lastTriggered: new Date(),
          updatedAt: new Date()
        })
        .where(eq(workflowRules.id, workflowRuleId));

      // Add to execution queue
      this.executionQueue.push({
        id: execution.id,
        workflowRuleId: execution.workflowRuleId,
        deviceId: execution.deviceId,
        triggeredBy: execution.triggeredBy,
        status: execution.executionStatus,
        executionData: execution.executionData,
        startedAt: execution.startedAt
      });

      // Process the queue
      this.processExecutionQueue();

      logger.info(`Workflow execution queued: ${execution.id} for rule ${workflowRuleId}`);
      return {
        id: execution.id,
        workflowRuleId: execution.workflowRuleId,
        deviceId: execution.deviceId,
        triggeredBy: execution.triggeredBy,
        status: execution.executionStatus,
        executionData: execution.executionData,
        startedAt: execution.startedAt
      };
    } catch (error) {
      logger.error("Error executing workflow:", error);
      throw error;
    }
  }

  /**
   * Process the workflow execution queue
   */
  private async processExecutionQueue(): Promise<void> {
    if (this.isProcessing || this.executionQueue.length === 0) return;

    this.isProcessing = true;
    
    try {
      while (this.executionQueue.length > 0) {
        const execution = this.executionQueue.shift()!;
        await this.processWorkflowExecution(execution);
      }
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Process a single workflow execution
   */
  private async processWorkflowExecution(execution: WorkflowExecution): Promise<void> {
    try {
      // Update execution status to running
      await db.update(workflowExecutions)
        .set({ executionStatus: "running" })
        .where(eq(workflowExecutions.id, execution.id));

      // Get the workflow rule
      const rule = await db.query.workflowRules.findFirst({
        where: eq(workflowRules.id, execution.workflowRuleId)
      });

      if (!rule) {
        throw new Error(`Workflow rule ${execution.workflowRuleId} not found`);
      }

      const results = [];
      const actions = rule.actions || [];

      // Execute each action in sequence
      for (const action of actions) {
        try {
          const actionResult = await this.executeAction(action, execution);
          results.push(actionResult);
          
          // Log the action execution
          await this.logActionExecution(execution.id, action, "completed", actionResult);
        } catch (actionError) {
          logger.error(`Action execution failed:`, actionError);
          await this.logActionExecution(execution.id, action, "failed", null, actionError.message);
          results.push({ action: action.type, error: actionError.message });
        }
      }

      // Update execution status to completed
      await db.update(workflowExecutions)
        .set({ 
          executionStatus: "completed",
          results,
          completedAt: new Date()
        })
        .where(eq(workflowExecutions.id, execution.id));

      logger.info(`Workflow execution completed: ${execution.id}`);
    } catch (error) {
      logger.error(`Workflow execution failed: ${execution.id}`, error);
      
      // Update execution status to failed
      await db.update(workflowExecutions)
        .set({ 
          executionStatus: "failed",
          errorMessage: error.message,
          completedAt: new Date()
        })
        .where(eq(workflowExecutions.id, execution.id));
    }
  }

  /**
   * Execute a single workflow action
   */
  private async executeAction(action: WorkflowAction, execution: WorkflowExecution): Promise<any> {
    switch (action.type) {
      case "assign_technician":
        return await this.assignTechnician(action.parameters, execution);
      
      case "send_notification":
        return await this.sendNotification(action.parameters, execution);
      
      case "update_status":
        return await this.updateDeviceStatus(action.parameters, execution);
      
      case "create_ticket":
        return await this.createTicket(action.parameters, execution);
      
      case "send_email":
        return await this.sendEmailAction(action.parameters, execution);
      
      case "escalate_priority":
        return await this.escalatePriority(action.parameters, execution);
      
      default:
        throw new Error(`Unknown action type: ${action.type}`);
    }
  }

  /**
   * Smart technician assignment based on workload and specialization
   */
  private async assignTechnician(parameters: any, execution: WorkflowExecution): Promise<any> {
    try {
      if (!execution.deviceId) {
        throw new Error("Device ID is required for technician assignment");
      }

      // Get device information
      const device = await db.query.devices.findFirst({
        where: eq(devices.id, execution.deviceId)
      });

      if (!device) {
        throw new Error(`Device ${execution.deviceId} not found`);
      }

      // Find the best technician using smart assignment rules
      const bestTechnician = await this.findBestTechnician(device, parameters);

      if (!bestTechnician) {
        throw new Error("No suitable technician found");
      }

      // Assign the technician to the device
      await db.update(devices)
        .set({ 
          assignedTechnicianId: bestTechnician.id,
          updatedAt: new Date()
        })
        .where(eq(devices.id, execution.deviceId));

      // Update technician workload
      await this.updateTechnicianWorkload(bestTechnician.id, 1);

      logger.info(`Device ${execution.deviceId} assigned to technician ${bestTechnician.id}`);
      return { 
        action: "assign_technician", 
        technicianId: bestTechnician.id,
        deviceId: execution.deviceId,
        success: true 
      };
    } catch (error) {
      logger.error("Error assigning technician:", error);
      return { action: "assign_technician", error: error.message, success: false };
    }
  }

  /**
   * Find the best technician for a device assignment
   */
  private async findBestTechnician(device: any, parameters: any): Promise<any> {
    try {
      // Get all technicians with their workloads
      const technicians = await db.query.users.findMany({
        where: eq(users.role, "technician"),
        with: {
          technicianWorkload: true
        }
      });

      // Filter available technicians
      const availableTechnicians = technicians.filter(tech => {
        const workload = tech.technicianWorkload?.[0];
        return !workload || workload.currentWorkload < workload.maxCapacity;
      });

      if (availableTechnicians.length === 0) {
        return null;
      }

      // Score technicians based on workload and specialization
      const scoredTechnicians = availableTechnicians.map(tech => {
        const workload = tech.technicianWorkload?.[0];
        const currentLoad = workload?.currentWorkload || 0;
        const maxCapacity = workload?.maxCapacity || 10;
        const specializations = workload?.specializations || [];

        let score = 100;
        
        // Reduce score based on current workload
        score -= (currentLoad / maxCapacity) * 50;
        
        // Boost score for relevant specializations
        if (parameters.requiredSpecialization && specializations.includes(parameters.requiredSpecialization)) {
          score += 25;
        }
        
        // Boost score for device type specialization
        if (device.deviceType && specializations.includes(device.deviceType)) {
          score += 15;
        }

        return { technician: tech, score };
      });

      // Sort by score and return the best technician
      scoredTechnicians.sort((a, b) => b.score - a.score);
      return scoredTechnicians[0]?.technician;
    } catch (error) {
      logger.error("Error finding best technician:", error);
      return null;
    }
  }

  /**
   * Update technician workload
   */
  private async updateTechnicianWorkload(technicianId: string, increment: number): Promise<void> {
    try {
      // Try to update existing workload
      const updated = await db.update(technicianWorkloads)
        .set({ 
          currentWorkload: sql`${technicianWorkloads.currentWorkload} + ${increment}`,
          lastUpdated: new Date()
        })
        .where(eq(technicianWorkloads.technicianId, technicianId));

      // If no rows updated, create new workload record
      if (updated.rowCount === 0) {
        await db.insert(technicianWorkloads).values({
          technicianId,
          currentWorkload: Math.max(0, increment),
          maxCapacity: 10,
          specializations: [],
          availability: {},
          performanceMetrics: {}
        });
      }
    } catch (error) {
      logger.error("Error updating technician workload:", error);
    }
  }

  /**
   * Send notification action
   */
  private async sendNotification(parameters: any, execution: WorkflowExecution): Promise<any> {
    try {
      // This would integrate with a notification service
      // For now, we'll log the notification
      logger.info(`Notification sent: ${parameters.message} to ${parameters.recipient}`);
      
      return { 
        action: "send_notification", 
        recipient: parameters.recipient,
        message: parameters.message,
        success: true 
      };
    } catch (error) {
      return { action: "send_notification", error: error.message, success: false };
    }
  }

  /**
   * Update device status action
   */
  private async updateDeviceStatus(parameters: any, execution: WorkflowExecution): Promise<any> {
    try {
      if (!execution.deviceId) {
        throw new Error("Device ID is required for status update");
      }

      await db.update(devices)
        .set({ 
          status: parameters.newStatus,
          updatedAt: new Date()
        })
        .where(eq(devices.id, execution.deviceId));

      // Log the status change
      await db.insert(statusLogs).values({
        deviceId: execution.deviceId,
        status: parameters.newStatus,
        technicianId: execution.triggeredBy || "system",
        notes: parameters.notes || "Automated status update"
      });

      return { 
        action: "update_status", 
        deviceId: execution.deviceId,
        newStatus: parameters.newStatus,
        success: true 
      };
    } catch (error) {
      return { action: "update_status", error: error.message, success: false };
    }
  }

  /**
   * Create ticket action
   */
  private async createTicket(parameters: any, execution: WorkflowExecution): Promise<any> {
    try {
      // Implementation depends on your ticket system
      // This is a placeholder
      return { 
        action: "create_ticket", 
        ticketId: "AUTO-" + Date.now(),
        success: true 
      };
    } catch (error) {
      return { action: "create_ticket", error: error.message, success: false };
    }
  }

  /**
   * Send email action
   */
  private async sendEmailAction(parameters: any, execution: WorkflowExecution): Promise<any> {
    try {
      const emailSent = await sendEmail({
        to: parameters.recipient,
        subject: parameters.subject,
        html: parameters.content
      });

      return { 
        action: "send_email", 
        recipient: parameters.recipient,
        success: emailSent 
      };
    } catch (error) {
      return { action: "send_email", error: error.message, success: false };
    }
  }

  /**
   * Escalate priority action
   */
  private async escalatePriority(parameters: any, execution: WorkflowExecution): Promise<any> {
    try {
      // Implementation for priority escalation
      return { 
        action: "escalate_priority", 
        deviceId: execution.deviceId,
        newPriority: parameters.priority,
        success: true 
      };
    } catch (error) {
      return { action: "escalate_priority", error: error.message, success: false };
    }
  }

  /**
   * Log action execution
   */
  private async logActionExecution(
    executionId: number,
    action: WorkflowAction,
    status: "pending" | "completed" | "failed" | "skipped",
    result?: any,
    errorMessage?: string
  ): Promise<void> {
    try {
      await db.insert(automationLogs).values({
        workflowExecutionId: executionId,
        actionType: action.type,
        actionData: action.parameters,
        status,
        result,
        errorMessage
      });
    } catch (error) {
      logger.error("Error logging action execution:", error);
    }
  }

  /**
   * Evaluate status change conditions
   */
  private evaluateStatusChangeConditions(
    conditions: any,
    oldStatus: string,
    newStatus: string,
    deviceId: number
  ): boolean {
    try {
      // Check if conditions match
      if (conditions.fromStatus && conditions.fromStatus !== oldStatus) {
        return false;
      }
      
      if (conditions.toStatus && conditions.toStatus !== newStatus) {
        return false;
      }
      
      if (conditions.deviceTypes && conditions.deviceTypes.length > 0) {
        // Would need to check device type from database
        // For now, return true
      }
      
      return true;
    } catch (error) {
      logger.error("Error evaluating status change conditions:", error);
      return false;
    }
  }

  /**
   * Get workflow executions for a device
   */
  async getDeviceWorkflowExecutions(deviceId: number): Promise<WorkflowExecution[]> {
    try {
      const executions = await db.query.workflowExecutions.findMany({
        where: eq(workflowExecutions.deviceId, deviceId),
        orderBy: desc(workflowExecutions.startedAt),
        with: {
          workflowRule: true,
          logs: true
        }
      });

      return executions.map(exec => ({
        id: exec.id,
        workflowRuleId: exec.workflowRuleId,
        deviceId: exec.deviceId,
        triggeredBy: exec.triggeredBy,
        status: exec.executionStatus,
        executionData: exec.executionData,
        results: exec.results,
        errorMessage: exec.errorMessage,
        startedAt: exec.startedAt,
        completedAt: exec.completedAt
      }));
    } catch (error) {
      logger.error("Error getting device workflow executions:", error);
      return [];
    }
  }

  /**
   * Get all workflow rules
   */
  async getWorkflowRules(): Promise<WorkflowRule[]> {
    try {
      const rules = await db.query.workflowRules.findMany({
        orderBy: [desc(workflowRules.priority), asc(workflowRules.name)]
      });

      return rules.map(rule => ({
        id: rule.id,
        name: rule.name,
        description: rule.description,
        triggerType: rule.triggerType,
        triggerConditions: rule.triggerConditions,
        actions: rule.actions || [],
        priority: rule.priority,
        isActive: rule.isActive,
        createdBy: rule.createdBy,
        executionCount: rule.executionCount,
        lastTriggered: rule.lastTriggered
      }));
    } catch (error) {
      logger.error("Error getting workflow rules:", error);
      return [];
    }
  }

  /**
   * Create default workflow rules
   */
  async createDefaultWorkflowRules(createdBy: string): Promise<void> {
    try {
      const defaultRules = [
        {
          name: "Auto-assign on device registration",
          description: "Automatically assign devices to technicians when they are registered",
          triggerType: "device_status_change" as const,
          triggerConditions: {
            toStatus: "under_review"
          },
          actions: [
            {
              type: "assign_technician" as const,
              parameters: {
                autoAssign: true,
                loadBalancing: true
              }
            }
          ],
          priority: "medium" as const,
          isActive: true,
          createdBy
        },
        {
          name: "Escalate long repairs",
          description: "Escalate devices that have been in repair for more than 7 days",
          triggerType: "time_based" as const,
          triggerConditions: {
            status: "repair_in_progress",
            daysInStatus: 7
          },
          actions: [
            {
              type: "escalate_priority" as const,
              parameters: {
                priority: "high"
              }
            },
            {
              type: "send_notification" as const,
              parameters: {
                recipient: "admin",
                message: "Device has been in repair for more than 7 days"
              }
            }
          ],
          priority: "high" as const,
          isActive: true,
          createdBy
        },
        {
          name: "Notify on repair completion",
          description: "Send notification when device repair is completed",
          triggerType: "device_status_change" as const,
          triggerConditions: {
            toStatus: "repaired_ready"
          },
          actions: [
            {
              type: "send_notification" as const,
              parameters: {
                recipient: "customer",
                message: "Your device repair has been completed"
              }
            }
          ],
          priority: "medium" as const,
          isActive: true,
          createdBy
        }
      ];

      for (const rule of defaultRules) {
        await this.createWorkflowRule(rule);
      }

      logger.info("Default workflow rules created");
    } catch (error) {
      logger.error("Error creating default workflow rules:", error);
    }
  }

  /**
   * Toggle workflow rule status
   */
  async toggleWorkflowRule(ruleId: number, isActive: boolean): Promise<void> {
    try {
      await db.update(workflowRules)
        .set({ isActive, updatedAt: new Date() })
        .where(eq(workflowRules.id, ruleId));

      logger.info(`Workflow rule ${ruleId} ${isActive ? 'activated' : 'deactivated'}`);
    } catch (error) {
      logger.error("Error toggling workflow rule:", error);
      throw error;
    }
  }

  /**
   * Manual workflow trigger
   */
  async triggerWorkflowManually(ruleId: number, deviceId: number, triggeredBy: string): Promise<WorkflowExecution> {
    try {
      const rule = await db.query.workflowRules.findFirst({
        where: eq(workflowRules.id, ruleId)
      });

      if (!rule) {
        throw new Error(`Workflow rule ${ruleId} not found`);
      }

      if (!rule.isActive) {
        throw new Error(`Workflow rule ${ruleId} is not active`);
      }

      return await this.executeWorkflow(ruleId, {
        deviceId,
        triggeredBy,
        manualTrigger: true
      });
    } catch (error) {
      logger.error("Error triggering workflow manually:", error);
      throw error;
    }
  }
}