import { db } from "../db";
import { devices, deviceHealthScores, deviceAnalytics, predictiveAlerts } from "@shared/schema";
import { eq, and, desc, gte, lte, sql } from "drizzle-orm";
import { getCached, setCached, cacheKeys } from "../cache";
import { logger } from "../utils/logger";

export interface DeviceHealthAnalysis {
  deviceId: number;
  healthScore: number;
  riskLevel: "low" | "medium" | "high" | "critical";
  failurePrediction: {
    probability: number;
    timeToFailure: number; // days
    confidence: number;
    mainFactors: string[];
  };
  recommendations: string[];
}

export interface PredictiveAlert {
  id: number;
  deviceId: number;
  alertType: "maintenance_due" | "failure_predicted" | "performance_degradation" | "warranty_expiry";
  severity: "low" | "medium" | "high" | "critical";
  title: string;
  message: string;
  recommendedActions: string[];
  isActive: boolean;
  createdAt: Date;
}

export class PredictiveMaintenanceEngine {
  private static instance: PredictiveMaintenanceEngine;
  private analysisCache = new Map<number, DeviceHealthAnalysis>();
  private readonly CACHE_TTL = 1000 * 60 * 60; // 1 hour

  public static getInstance(): PredictiveMaintenanceEngine {
    if (!PredictiveMaintenanceEngine.instance) {
      PredictiveMaintenanceEngine.instance = new PredictiveMaintenanceEngine();
    }
    return PredictiveMaintenanceEngine.instance;
  }

  /**
   * Analyze device health using AI-powered algorithms
   */
  async analyzeDeviceHealth(deviceId: number): Promise<DeviceHealthAnalysis> {
    const cacheKey = `device_health_${deviceId}`;
    const cached = getCached<DeviceHealthAnalysis>(cacheKey);
    
    if (cached) {
      logger.debug(`Cache hit for device health analysis: ${deviceId}`);
      return cached;
    }

    try {
      // Get device information
      const device = await db.query.devices.findFirst({
        where: eq(devices.id, deviceId),
        with: {
          customer: true,
          statusLogs: {
            orderBy: desc(sql`created_at`),
            limit: 10
          },
          agentTickets: {
            orderBy: desc(sql`created_at`),
            limit: 5
          }
        }
      });

      if (!device) {
        throw new Error(`Device ${deviceId} not found`);
      }

      // Get existing analytics data
      const analytics = await db.query.deviceAnalytics.findFirst({
        where: eq(deviceAnalytics.deviceId, deviceId),
        orderBy: desc(deviceAnalytics.analysisDate)
      });

      // Calculate health score using ML-inspired algorithms
      const healthAnalysis = await this.calculateHealthScore(device, analytics);

      // Store the analysis in the database
      await db.insert(deviceHealthScores).values({
        deviceId,
        healthScore: healthAnalysis.healthScore,
        riskLevel: healthAnalysis.riskLevel,
        failurePrediction: healthAnalysis.failurePrediction,
        predictedFailureDate: healthAnalysis.failurePrediction.timeToFailure > 0 
          ? new Date(Date.now() + healthAnalysis.failurePrediction.timeToFailure * 24 * 60 * 60 * 1000)
          : null,
        confidence: healthAnalysis.failurePrediction.confidence,
        factors: healthAnalysis.failurePrediction.mainFactors,
        recommendations: healthAnalysis.recommendations,
      }).onConflictDoUpdate({
        target: deviceHealthScores.deviceId,
        set: {
          healthScore: healthAnalysis.healthScore,
          riskLevel: healthAnalysis.riskLevel,
          failurePrediction: healthAnalysis.failurePrediction,
          predictedFailureDate: healthAnalysis.failurePrediction.timeToFailure > 0 
            ? new Date(Date.now() + healthAnalysis.failurePrediction.timeToFailure * 24 * 60 * 60 * 1000)
            : null,
          confidence: healthAnalysis.failurePrediction.confidence,
          factors: healthAnalysis.failurePrediction.mainFactors,
          recommendations: healthAnalysis.recommendations,
          lastAnalyzed: new Date(),
          updatedAt: new Date()
        }
      });

      // Cache the result
      setCached(cacheKey, healthAnalysis, this.CACHE_TTL);
      
      logger.info(`Device health analysis completed for device ${deviceId}: ${healthAnalysis.healthScore}% health`);
      return healthAnalysis;

    } catch (error) {
      logger.error(`Error analyzing device health for device ${deviceId}:`, error);
      throw error;
    }
  }

  /**
   * Calculate health score using AI-inspired algorithms
   */
  private async calculateHealthScore(device: any, analytics: any): Promise<DeviceHealthAnalysis> {
    const factors = {
      age: this.calculateAgeFactor(device.createdAt),
      statusHistory: this.calculateStatusHistoryFactor(device.statusLogs),
      ticketFrequency: this.calculateTicketFrequencyFactor(device.agentTickets),
      warrantyStatus: this.calculateWarrantyFactor(device.warrantyStatus),
      timeInRepair: this.calculateRepairTimeFactor(device.statusLogs),
      customerBehavior: this.calculateCustomerBehaviorFactor(device, analytics)
    };

    // Weighted scoring algorithm
    const weights = {
      age: 0.15,
      statusHistory: 0.25,
      ticketFrequency: 0.20,
      warrantyStatus: 0.10,
      timeInRepair: 0.20,
      customerBehavior: 0.10
    };

    const healthScore = Math.round(
      factors.age * weights.age +
      factors.statusHistory * weights.statusHistory +
      factors.ticketFrequency * weights.ticketFrequency +
      factors.warrantyStatus * weights.warrantyStatus +
      factors.timeInRepair * weights.timeInRepair +
      factors.customerBehavior * weights.customerBehavior
    );

    const riskLevel = this.determineRiskLevel(healthScore);
    const failurePrediction = this.predictFailure(healthScore, factors);
    const recommendations = this.generateRecommendations(healthScore, factors, device);

    return {
      deviceId: device.id,
      healthScore,
      riskLevel,
      failurePrediction,
      recommendations
    };
  }

  private calculateAgeFactor(createdAt: Date): number {
    const ageInDays = Math.floor((Date.now() - new Date(createdAt).getTime()) / (24 * 60 * 60 * 1000));
    
    if (ageInDays < 30) return 100;
    if (ageInDays < 90) return 90;
    if (ageInDays < 180) return 80;
    if (ageInDays < 365) return 70;
    if (ageInDays < 730) return 60;
    return 50;
  }

  private calculateStatusHistoryFactor(statusLogs: any[]): number {
    if (!statusLogs || statusLogs.length === 0) return 100;

    const repairStatuses = ['repair_in_progress', 'awaiting_replacement'];
    const repairCount = statusLogs.filter(log => repairStatuses.includes(log.status)).length;
    
    if (repairCount === 0) return 100;
    if (repairCount === 1) return 85;
    if (repairCount === 2) return 70;
    if (repairCount === 3) return 55;
    return 40;
  }

  private calculateTicketFrequencyFactor(agentTickets: any[]): number {
    if (!agentTickets || agentTickets.length === 0) return 100;

    const recentTickets = agentTickets.filter(ticket => {
      const ticketDate = new Date(ticket.createdAt);
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      return ticketDate > thirtyDaysAgo;
    });

    if (recentTickets.length === 0) return 100;
    if (recentTickets.length === 1) return 85;
    if (recentTickets.length === 2) return 70;
    if (recentTickets.length === 3) return 55;
    return 40;
  }

  private calculateWarrantyFactor(warrantyStatus: string): number {
    switch (warrantyStatus) {
      case 'under_warranty': return 100;
      case 'extended_warranty': return 85;
      case 'warranty_expired': return 60;
      default: return 70;
    }
  }

  private calculateRepairTimeFactor(statusLogs: any[]): number {
    if (!statusLogs || statusLogs.length === 0) return 100;

    const repairLogs = statusLogs.filter(log => log.status === 'repair_in_progress');
    if (repairLogs.length === 0) return 100;

    const totalRepairTime = repairLogs.reduce((total, log) => {
      const repairStart = new Date(log.createdAt);
      const repairEnd = new Date(); // Assuming current time if still in repair
      return total + (repairEnd.getTime() - repairStart.getTime());
    }, 0);

    const avgRepairDays = totalRepairTime / (24 * 60 * 60 * 1000) / repairLogs.length;

    if (avgRepairDays < 3) return 100;
    if (avgRepairDays < 7) return 85;
    if (avgRepairDays < 14) return 70;
    if (avgRepairDays < 30) return 55;
    return 40;
  }

  private calculateCustomerBehaviorFactor(device: any, analytics: any): number {
    // Base score if no analytics data
    if (!analytics || !analytics.customerBehavior) return 80;

    // Analyze customer behavior patterns
    const behavior = analytics.customerBehavior;
    let score = 80;

    // Frequent returns reduce score
    if (behavior.returnFrequency > 2) score -= 20;
    if (behavior.avgUsageIntensity > 0.8) score -= 10;
    if (behavior.maintenanceCompliance < 0.5) score -= 15;

    return Math.max(40, score);
  }

  private determineRiskLevel(healthScore: number): "low" | "medium" | "high" | "critical" {
    if (healthScore >= 80) return "low";
    if (healthScore >= 60) return "medium";
    if (healthScore >= 40) return "high";
    return "critical";
  }

  private predictFailure(healthScore: number, factors: any): any {
    const baseConfidence = 0.8;
    let timeToFailure = 0;
    let probability = 0;

    if (healthScore < 40) {
      timeToFailure = 7; // 1 week
      probability = 0.9;
    } else if (healthScore < 60) {
      timeToFailure = 30; // 1 month
      probability = 0.7;
    } else if (healthScore < 80) {
      timeToFailure = 90; // 3 months
      probability = 0.5;
    } else {
      timeToFailure = 180; // 6 months
      probability = 0.3;
    }

    const mainFactors = [];
    if (factors.age < 70) mainFactors.push("Device age");
    if (factors.statusHistory < 70) mainFactors.push("Repair history");
    if (factors.ticketFrequency < 70) mainFactors.push("Support tickets");
    if (factors.timeInRepair < 70) mainFactors.push("Repair duration");

    return {
      probability,
      timeToFailure,
      confidence: Math.round(baseConfidence * 100),
      mainFactors
    };
  }

  private generateRecommendations(healthScore: number, factors: any, device: any): string[] {
    const recommendations = [];

    if (healthScore < 40) {
      recommendations.push("Immediate inspection recommended");
      recommendations.push("Consider device replacement");
    } else if (healthScore < 60) {
      recommendations.push("Schedule preventive maintenance");
      recommendations.push("Monitor device closely");
    } else if (healthScore < 80) {
      recommendations.push("Regular maintenance check");
      recommendations.push("Update device firmware if available");
    }

    if (factors.age < 60) {
      recommendations.push("Device nearing end of life - plan replacement");
    }

    if (factors.ticketFrequency < 60) {
      recommendations.push("Investigate recurring issues");
    }

    if (factors.timeInRepair < 60) {
      recommendations.push("Optimize repair processes");
    }

    if (device.warrantyStatus === 'warranty_expired') {
      recommendations.push("Consider extended warranty");
    }

    return recommendations;
  }

  /**
   * Generate predictive alerts based on health analysis
   */
  async generatePredictiveAlerts(deviceId: number): Promise<PredictiveAlert[]> {
    const healthAnalysis = await this.analyzeDeviceHealth(deviceId);
    const alerts = [];

    // Failure prediction alert
    if (healthAnalysis.failurePrediction.probability > 0.7) {
      const alert = await this.createAlert({
        deviceId,
        alertType: "failure_predicted",
        severity: healthAnalysis.riskLevel,
        title: "Device Failure Predicted",
        message: `Device has ${Math.round(healthAnalysis.failurePrediction.probability * 100)}% chance of failure within ${healthAnalysis.failurePrediction.timeToFailure} days`,
        recommendedActions: healthAnalysis.recommendations
      });
      alerts.push(alert);
    }

    // Performance degradation alert
    if (healthAnalysis.healthScore < 60) {
      const alert = await this.createAlert({
        deviceId,
        alertType: "performance_degradation",
        severity: healthAnalysis.riskLevel,
        title: "Performance Degradation Detected",
        message: `Device health score is ${healthAnalysis.healthScore}%, indicating performance issues`,
        recommendedActions: healthAnalysis.recommendations
      });
      alerts.push(alert);
    }

    // Maintenance due alert
    if (healthAnalysis.healthScore < 80 && healthAnalysis.riskLevel !== "low") {
      const alert = await this.createAlert({
        deviceId,
        alertType: "maintenance_due",
        severity: "medium",
        title: "Maintenance Required",
        message: "Device requires preventive maintenance to avoid potential issues",
        recommendedActions: ["Schedule maintenance check", "Update device firmware"]
      });
      alerts.push(alert);
    }

    return alerts;
  }

  private async createAlert(alertData: any): Promise<PredictiveAlert> {
    const [alert] = await db.insert(predictiveAlerts).values({
      deviceId: alertData.deviceId,
      alertType: alertData.alertType,
      severity: alertData.severity,
      title: alertData.title,
      message: alertData.message,
      recommendedActions: alertData.recommendedActions,
      isActive: true
    }).returning();

    return {
      id: alert.id,
      deviceId: alert.deviceId,
      alertType: alert.alertType,
      severity: alert.severity,
      title: alert.title,
      message: alert.message,
      recommendedActions: alert.recommendedActions || [],
      isActive: alert.isActive,
      createdAt: alert.createdAt
    };
  }

  /**
   * Get active alerts for a device
   */
  async getActiveAlerts(deviceId: number): Promise<PredictiveAlert[]> {
    const alerts = await db.query.predictiveAlerts.findMany({
      where: and(
        eq(predictiveAlerts.deviceId, deviceId),
        eq(predictiveAlerts.isActive, true)
      ),
      orderBy: desc(predictiveAlerts.createdAt)
    });

    return alerts.map(alert => ({
      id: alert.id,
      deviceId: alert.deviceId,
      alertType: alert.alertType,
      severity: alert.severity,
      title: alert.title,
      message: alert.message,
      recommendedActions: alert.recommendedActions || [],
      isActive: alert.isActive,
      createdAt: alert.createdAt
    }));
  }

  /**
   * Acknowledge an alert
   */
  async acknowledgeAlert(alertId: number, acknowledgedBy: string): Promise<void> {
    await db.update(predictiveAlerts)
      .set({
        acknowledgedBy,
        acknowledgedAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(predictiveAlerts.id, alertId));

    logger.info(`Alert ${alertId} acknowledged by ${acknowledgedBy}`);
  }

  /**
   * Resolve an alert
   */
  async resolveAlert(alertId: number): Promise<void> {
    await db.update(predictiveAlerts)
      .set({
        isActive: false,
        resolvedAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(predictiveAlerts.id, alertId));

    logger.info(`Alert ${alertId} resolved`);
  }

  /**
   * Get health scores for multiple devices
   */
  async getDeviceHealthScores(deviceIds: number[]): Promise<Map<number, DeviceHealthAnalysis>> {
    const results = new Map<number, DeviceHealthAnalysis>();

    for (const deviceId of deviceIds) {
      try {
        const analysis = await this.analyzeDeviceHealth(deviceId);
        results.set(deviceId, analysis);
      } catch (error) {
        logger.error(`Error getting health score for device ${deviceId}:`, error);
      }
    }

    return results;
  }

  /**
   * Update device analytics data
   */
  async updateDeviceAnalytics(deviceId: number, analyticsData: any): Promise<void> {
    await db.insert(deviceAnalytics).values({
      deviceId,
      usagePatterns: analyticsData.usagePatterns,
      environmentalFactors: analyticsData.environmentalFactors,
      performanceMetrics: analyticsData.performanceMetrics,
      errorFrequency: analyticsData.errorFrequency || 0,
      maintenanceHistory: analyticsData.maintenanceHistory,
      customerBehavior: analyticsData.customerBehavior,
    });

    logger.info(`Device analytics updated for device ${deviceId}`);
  }
}