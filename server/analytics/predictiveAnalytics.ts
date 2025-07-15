import { logger } from '../utils/logger';
import { redisCache, CACHE_KEYS, CACHE_TTL } from '../cache/redisCache';
import { storage } from '../storage';
import { businessDaysCalculator } from '../utils/businessDays';

// Predictive analytics types
interface PredictiveInsight {
  id: string;
  type: 'device_delay' | 'warranty_expiry' | 'technician_overload' | 'seasonal_trend' | 'failure_pattern';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  recommendation: string;
  confidence: number; // 0-100
  affectedEntities: string[];
  predictedDate?: Date;
  impact: {
    devices: number;
    customers: number;
    revenue: number;
  };
  createdAt: Date;
  validUntil: Date;
}

interface PeriodComparison {
  metric: string;
  currentPeriod: {
    value: number;
    period: string;
    startDate: Date;
    endDate: Date;
  };
  previousPeriod: {
    value: number;
    period: string;
    startDate: Date;
    endDate: Date;
  };
  change: {
    absolute: number;
    percentage: number;
    trend: 'up' | 'down' | 'stable';
  };
  analysis: string;
}

interface SeasonalTrend {
  metric: string;
  season: 'spring' | 'summer' | 'fall' | 'winter';
  historicalAverage: number;
  currentValue: number;
  deviation: number;
  pattern: 'increasing' | 'decreasing' | 'stable' | 'cyclical';
}

interface DeviceFailurePattern {
  model: string;
  vendor: string;
  failureRate: number;
  avgRepairTime: number;
  commonIssues: string[];
  riskScore: number;
  recommendations: string[];
}

class PredictiveAnalyticsEngine {
  private insights: Map<string, PredictiveInsight> = new Map();
  private analysisCache: Map<string, any> = new Map();

  constructor() {
    this.scheduleAnalysis();
  }

  // Schedule periodic analysis
  private scheduleAnalysis(): void {
    // Run analysis every 6 hours
    setInterval(async () => {
      await this.runFullAnalysis();
    }, 6 * 60 * 60 * 1000);

    // Initial analysis
    setTimeout(() => this.runFullAnalysis(), 5000);
  }

  // Run comprehensive predictive analysis
  async runFullAnalysis(): Promise<void> {
    try {
      logger.info('Starting predictive analytics analysis');

      await Promise.all([
        this.analyzeDeviceDelays(),
        this.analyzeWarrantyExpiry(),
        this.analyzeTechnicianWorkload(),
        this.analyzeSeasonalTrends(),
        this.analyzeFailurePatterns(),
      ]);

      logger.info('Predictive analytics analysis completed', {
        insightsGenerated: this.insights.size,
      });
    } catch (error) {
      logger.error('Predictive analytics analysis failed', { error: error.message });
    }
  }

  // Analyze potential device delays
  private async analyzeDeviceDelays(): Promise<void> {
    try {
      const devices = await storage.getDevices();
      const currentDate = new Date();
      const delayThreshold = 7; // business days
      
      let potentialDelays = 0;
      const affectedDevices: string[] = [];

      for (const device of devices) {
        if (device.status === 'delivered_to_customer' || device.status === 'lost_rejected') {
          continue;
        }

        const daysSinceReceived = await businessDaysCalculator.calculateBusinessDays(
          new Date(device.receivedDate),
          currentDate
        );

        // Predict delays based on current status and time elapsed
        let riskScore = 0;
        
        if (daysSinceReceived > 5) riskScore += 30;
        if (daysSinceReceived > 10) riskScore += 40;
        if (device.status === 'under_review' && daysSinceReceived > 3) riskScore += 25;
        if (device.status === 'repair_in_progress' && daysSinceReceived > 7) riskScore += 30;

        if (riskScore > 50) {
          potentialDelays++;
          affectedDevices.push(device.id);
        }
      }

      if (potentialDelays > 0) {
        const insight: PredictiveInsight = {
          id: `delay_prediction_${Date.now()}`,
          type: 'device_delay',
          severity: potentialDelays > 10 ? 'high' : potentialDelays > 5 ? 'medium' : 'low',
          title: 'Potential Device Processing Delays',
          description: `${potentialDelays} devices are at risk of experiencing processing delays`,
          recommendation: 'Review device statuses and consider redistributing workload among technicians',
          confidence: 78,
          affectedEntities: affectedDevices,
          impact: {
            devices: potentialDelays,
            customers: potentialDelays,
            revenue: potentialDelays * 150, // Estimated impact
          },
          createdAt: new Date(),
          validUntil: new Date(Date.now() + 24 * 60 * 60 * 1000),
        };

        this.insights.set(insight.id, insight);
        await redisCache.set(`insight:${insight.id}`, insight, CACHE_TTL.MEDIUM);
      }
    } catch (error) {
      logger.error('Device delay analysis failed', { error: error.message });
    }
  }

  // Analyze warranty expiry patterns
  private async analyzeWarrantyExpiry(): Promise<void> {
    try {
      const devices = await storage.getDevices();
      const currentDate = new Date();
      const expiryWindow = 30; // days
      
      let expiringWarranties = 0;
      const affectedDevices: string[] = [];

      for (const device of devices) {
        if (device.warrantyExpiry) {
          const expiryDate = new Date(device.warrantyExpiry);
          const daysUntilExpiry = Math.ceil((expiryDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24));
          
          if (daysUntilExpiry > 0 && daysUntilExpiry <= expiryWindow) {
            expiringWarranties++;
            affectedDevices.push(device.id);
          }
        }
      }

      if (expiringWarranties > 0) {
        const insight: PredictiveInsight = {
          id: `warranty_expiry_${Date.now()}`,
          type: 'warranty_expiry',
          severity: expiringWarranties > 20 ? 'high' : expiringWarranties > 10 ? 'medium' : 'low',
          title: 'Upcoming Warranty Expiries',
          description: `${expiringWarranties} device warranties will expire within ${expiryWindow} days`,
          recommendation: 'Contact customers to discuss warranty extension options',
          confidence: 95,
          affectedEntities: affectedDevices,
          impact: {
            devices: expiringWarranties,
            customers: expiringWarranties,
            revenue: expiringWarranties * 200, // Potential extension revenue
          },
          createdAt: new Date(),
          validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        };

        this.insights.set(insight.id, insight);
        await redisCache.set(`insight:${insight.id}`, insight, CACHE_TTL.MEDIUM);
      }
    } catch (error) {
      logger.error('Warranty expiry analysis failed', { error: error.message });
    }
  }

  // Analyze technician workload
  private async analyzeTechnicianWorkload(): Promise<void> {
    try {
      const devices = await storage.getDevices();
      const users = await storage.getUsers();
      const technicians = users.filter(user => user.role === 'technician');
      
      const workloadMap = new Map<string, { count: number; avgDays: number }>();
      
      for (const device of devices) {
        if (device.assignedTechnicianId && device.status !== 'delivered_to_customer') {
          const current = workloadMap.get(device.assignedTechnicianId) || { count: 0, avgDays: 0 };
          
          const daysSinceAssigned = await businessDaysCalculator.calculateBusinessDays(
            new Date(device.receivedDate),
            new Date()
          );
          
          workloadMap.set(device.assignedTechnicianId, {
            count: current.count + 1,
            avgDays: (current.avgDays * current.count + daysSinceAssigned) / (current.count + 1),
          });
        }
      }

      const overloadedTechnicians = Array.from(workloadMap.entries())
        .filter(([_, workload]) => workload.count > 8 || workload.avgDays > 10)
        .map(([techId]) => techId);

      if (overloadedTechnicians.length > 0) {
        const insight: PredictiveInsight = {
          id: `technician_overload_${Date.now()}`,
          type: 'technician_overload',
          severity: overloadedTechnicians.length > 3 ? 'high' : 'medium',
          title: 'Technician Workload Imbalance',
          description: `${overloadedTechnicians.length} technicians are experiencing high workload`,
          recommendation: 'Consider redistributing devices or hiring additional technicians',
          confidence: 85,
          affectedEntities: overloadedTechnicians,
          impact: {
            devices: Array.from(workloadMap.values()).reduce((sum, w) => sum + w.count, 0),
            customers: Array.from(workloadMap.values()).reduce((sum, w) => sum + w.count, 0),
            revenue: -500 * overloadedTechnicians.length, // Potential delay cost
          },
          createdAt: new Date(),
          validUntil: new Date(Date.now() + 48 * 60 * 60 * 1000),
        };

        this.insights.set(insight.id, insight);
        await redisCache.set(`insight:${insight.id}`, insight, CACHE_TTL.MEDIUM);
      }
    } catch (error) {
      logger.error('Technician workload analysis failed', { error: error.message });
    }
  }

  // Analyze seasonal trends
  private async analyzeSeasonalTrends(): Promise<void> {
    try {
      const devices = await storage.getDevices();
      const currentMonth = new Date().getMonth();
      const currentSeason = this.getSeason(currentMonth);
      
      // Analyze device intake patterns by season
      const seasonalData = this.groupDevicesBySeason(devices);
      const currentSeasonData = seasonalData[currentSeason] || { count: 0, avgRepairTime: 0 };
      
      // Calculate historical average for this season
      const historicalAverage = this.calculateSeasonalAverage(seasonalData, currentSeason);
      
      if (currentSeasonData.count > historicalAverage * 1.2) {
        const insight: PredictiveInsight = {
          id: `seasonal_trend_${Date.now()}`,
          type: 'seasonal_trend',
          severity: currentSeasonData.count > historicalAverage * 1.5 ? 'high' : 'medium',
          title: 'Seasonal Demand Increase',
          description: `Current ${currentSeason} device intake is ${Math.round(((currentSeasonData.count - historicalAverage) / historicalAverage) * 100)}% above historical average`,
          recommendation: 'Consider increasing staffing or extending hours during peak season',
          confidence: 70,
          affectedEntities: [],
          impact: {
            devices: currentSeasonData.count - historicalAverage,
            customers: currentSeasonData.count - historicalAverage,
            revenue: (currentSeasonData.count - historicalAverage) * 180,
          },
          createdAt: new Date(),
          validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        };

        this.insights.set(insight.id, insight);
        await redisCache.set(`insight:${insight.id}`, insight, CACHE_TTL.MEDIUM);
      }
    } catch (error) {
      logger.error('Seasonal trend analysis failed', { error: error.message });
    }
  }

  // Analyze device failure patterns
  private async analyzeFailurePatterns(): Promise<void> {
    try {
      const devices = await storage.getDevices();
      const modelFailureMap = new Map<string, { total: number; failures: number; avgRepairTime: number }>();
      
      for (const device of devices) {
        const model = device.model || 'Unknown';
        const current = modelFailureMap.get(model) || { total: 0, failures: 0, avgRepairTime: 0 };
        
        current.total++;
        if (device.status === 'repair_in_progress' || device.status === 'sent_to_agent') {
          current.failures++;
        }
        
        if (device.repairedDate && device.receivedDate) {
          const repairTime = await businessDaysCalculator.calculateBusinessDays(
            new Date(device.receivedDate),
            new Date(device.repairedDate)
          );
          current.avgRepairTime = (current.avgRepairTime * (current.total - 1) + repairTime) / current.total;
        }
        
        modelFailureMap.set(model, current);
      }

      const problematicModels = Array.from(modelFailureMap.entries())
        .filter(([_, data]) => data.total > 5 && (data.failures / data.total) > 0.3)
        .map(([model]) => model);

      if (problematicModels.length > 0) {
        const insight: PredictiveInsight = {
          id: `failure_pattern_${Date.now()}`,
          type: 'failure_pattern',
          severity: problematicModels.length > 3 ? 'high' : 'medium',
          title: 'Device Model Failure Pattern',
          description: `${problematicModels.length} device models show high failure rates`,
          recommendation: 'Review repair procedures for these models and consider vendor communication',
          confidence: 82,
          affectedEntities: problematicModels,
          impact: {
            devices: Array.from(modelFailureMap.values()).reduce((sum, d) => sum + d.failures, 0),
            customers: Array.from(modelFailureMap.values()).reduce((sum, d) => sum + d.failures, 0),
            revenue: -300 * problematicModels.length,
          },
          createdAt: new Date(),
          validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        };

        this.insights.set(insight.id, insight);
        await redisCache.set(`insight:${insight.id}`, insight, CACHE_TTL.MEDIUM);
      }
    } catch (error) {
      logger.error('Failure pattern analysis failed', { error: error.message });
    }
  }

  // Get period comparison data
  async getPeriodComparison(
    metric: string,
    currentPeriod: { start: Date; end: Date },
    previousPeriod: { start: Date; end: Date }
  ): Promise<PeriodComparison> {
    const cacheKey = `period_comparison:${metric}:${currentPeriod.start.toISOString()}:${previousPeriod.start.toISOString()}`;
    
    const cached = await redisCache.get<PeriodComparison>(cacheKey);
    if (cached) return cached;

    try {
      const devices = await storage.getDevices();
      const tickets = await storage.getAgentTickets();
      const deliveries = await storage.getDeliveries();

      const currentValue = await this.calculateMetricValue(metric, currentPeriod, devices, tickets, deliveries);
      const previousValue = await this.calculateMetricValue(metric, previousPeriod, devices, tickets, deliveries);

      const change = {
        absolute: currentValue - previousValue,
        percentage: previousValue > 0 ? ((currentValue - previousValue) / previousValue) * 100 : 0,
        trend: currentValue > previousValue ? 'up' as const : 
               currentValue < previousValue ? 'down' as const : 'stable' as const,
      };

      const comparison: PeriodComparison = {
        metric,
        currentPeriod: {
          value: currentValue,
          period: this.formatPeriod(currentPeriod),
          startDate: currentPeriod.start,
          endDate: currentPeriod.end,
        },
        previousPeriod: {
          value: previousValue,
          period: this.formatPeriod(previousPeriod),
          startDate: previousPeriod.start,
          endDate: previousPeriod.end,
        },
        change,
        analysis: this.generateAnalysis(metric, change),
      };

      await redisCache.set(cacheKey, comparison, CACHE_TTL.MEDIUM);
      return comparison;
    } catch (error) {
      logger.error('Period comparison calculation failed', { error: error.message });
      throw error;
    }
  }

  // Calculate metric value for a period
  private async calculateMetricValue(
    metric: string,
    period: { start: Date; end: Date },
    devices: any[],
    tickets: any[],
    deliveries: any[]
  ): Promise<number> {
    const periodDevices = devices.filter(d => {
      const date = new Date(d.receivedDate);
      return date >= period.start && date <= period.end;
    });

    const periodTickets = tickets.filter(t => {
      const date = new Date(t.createdAt);
      return date >= period.start && date <= period.end;
    });

    const periodDeliveries = deliveries.filter(d => {
      const date = new Date(d.deliveredAt);
      return date >= period.start && date <= period.end;
    });

    switch (metric) {
      case 'devices_received':
        return periodDevices.length;
      case 'devices_repaired':
        return periodDevices.filter(d => d.repairedDate).length;
      case 'devices_delivered':
        return periodDeliveries.length;
      case 'tickets_created':
        return periodTickets.length;
      case 'avg_repair_time':
        const repairedDevices = periodDevices.filter(d => d.repairedDate && d.receivedDate);
        if (repairedDevices.length === 0) return 0;
        
        let totalRepairTime = 0;
        for (const device of repairedDevices) {
          const repairTime = await businessDaysCalculator.calculateBusinessDays(
            new Date(device.receivedDate),
            new Date(device.repairedDate)
          );
          totalRepairTime += repairTime;
        }
        return totalRepairTime / repairedDevices.length;
      case 'customer_satisfaction':
        // Mock calculation - in real implementation, this would come from customer feedback
        return 85 + Math.random() * 10;
      default:
        return 0;
    }
  }

  // Helper methods
  private getSeason(month: number): 'spring' | 'summer' | 'fall' | 'winter' {
    if (month >= 2 && month <= 4) return 'spring';
    if (month >= 5 && month <= 7) return 'summer';
    if (month >= 8 && month <= 10) return 'fall';
    return 'winter';
  }

  private groupDevicesBySeason(devices: any[]): Record<string, { count: number; avgRepairTime: number }> {
    const seasonalData: Record<string, { count: number; avgRepairTime: number }> = {
      spring: { count: 0, avgRepairTime: 0 },
      summer: { count: 0, avgRepairTime: 0 },
      fall: { count: 0, avgRepairTime: 0 },
      winter: { count: 0, avgRepairTime: 0 },
    };

    devices.forEach(device => {
      const month = new Date(device.receivedDate).getMonth();
      const season = this.getSeason(month);
      seasonalData[season].count++;
    });

    return seasonalData;
  }

  private calculateSeasonalAverage(seasonalData: Record<string, { count: number; avgRepairTime: number }>, currentSeason: string): number {
    const otherSeasons = Object.keys(seasonalData).filter(s => s !== currentSeason);
    const totalCount = otherSeasons.reduce((sum, season) => sum + seasonalData[season].count, 0);
    return totalCount / otherSeasons.length;
  }

  private formatPeriod(period: { start: Date; end: Date }): string {
    return `${period.start.toLocaleDateString()} - ${period.end.toLocaleDateString()}`;
  }

  private generateAnalysis(metric: string, change: { percentage: number; trend: string }): string {
    const direction = change.trend === 'up' ? 'increased' : change.trend === 'down' ? 'decreased' : 'remained stable';
    const magnitude = Math.abs(change.percentage);
    
    let significance = 'slightly';
    if (magnitude > 50) significance = 'dramatically';
    else if (magnitude > 20) significance = 'significantly';
    else if (magnitude > 10) significance = 'moderately';

    return `${metric.replace('_', ' ')} has ${significance} ${direction} by ${magnitude.toFixed(1)}%`;
  }

  // Public API methods
  async getInsights(): Promise<PredictiveInsight[]> {
    const cacheKey = 'predictive_insights';
    const cached = await redisCache.get<PredictiveInsight[]>(cacheKey);
    if (cached) return cached;

    const insights = Array.from(this.insights.values())
      .filter(insight => insight.validUntil > new Date())
      .sort((a, b) => {
        const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
        return severityOrder[b.severity] - severityOrder[a.severity];
      });

    await redisCache.set(cacheKey, insights, CACHE_TTL.SHORT);
    return insights;
  }

  async getFailurePatterns(): Promise<DeviceFailurePattern[]> {
    const devices = await storage.getDevices();
    const patterns = new Map<string, DeviceFailurePattern>();

    for (const device of devices) {
      const key = `${device.model || 'Unknown'}_${device.vendor || 'Unknown'}`;
      
      if (!patterns.has(key)) {
        patterns.set(key, {
          model: device.model || 'Unknown',
          vendor: device.vendor || 'Unknown',
          failureRate: 0,
          avgRepairTime: 0,
          commonIssues: [],
          riskScore: 0,
          recommendations: [],
        });
      }

      const pattern = patterns.get(key)!;
      // Update pattern data based on device information
      // This would be more sophisticated in a real implementation
    }

    return Array.from(patterns.values());
  }

  async getSeasonalTrends(): Promise<SeasonalTrend[]> {
    const devices = await storage.getDevices();
    const currentMonth = new Date().getMonth();
    const currentSeason = this.getSeason(currentMonth);
    
    const seasonalData = this.groupDevicesBySeason(devices);
    
    return Object.entries(seasonalData).map(([season, data]) => ({
      metric: 'device_intake',
      season: season as 'spring' | 'summer' | 'fall' | 'winter',
      historicalAverage: this.calculateSeasonalAverage(seasonalData, season),
      currentValue: data.count,
      deviation: data.count - this.calculateSeasonalAverage(seasonalData, season),
      pattern: data.count > this.calculateSeasonalAverage(seasonalData, season) ? 'increasing' : 'decreasing',
    }));
  }

  async getDashboardComparisons(): Promise<PeriodComparison[]> {
    const now = new Date();
    const currentMonth = {
      start: new Date(now.getFullYear(), now.getMonth(), 1),
      end: new Date(now.getFullYear(), now.getMonth() + 1, 0),
    };
    const previousMonth = {
      start: new Date(now.getFullYear(), now.getMonth() - 1, 1),
      end: new Date(now.getFullYear(), now.getMonth(), 0),
    };

    const metrics = [
      'devices_received',
      'devices_repaired',
      'devices_delivered',
      'tickets_created',
      'avg_repair_time',
      'customer_satisfaction',
    ];

    const comparisons = await Promise.all(
      metrics.map(metric => this.getPeriodComparison(metric, currentMonth, previousMonth))
    );

    return comparisons;
  }

  async clearInsights(): Promise<void> {
    this.insights.clear();
    await redisCache.delete('predictive_insights');
  }
}

// Create singleton instance
export const predictiveAnalyticsEngine = new PredictiveAnalyticsEngine();

// Export types for use in other modules
export type { PredictiveInsight, PeriodComparison, SeasonalTrend, DeviceFailurePattern };