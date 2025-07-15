import { storage } from '../storage';
import { logger } from '../utils/logger';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

export interface ReportConfig {
  id: string;
  name: string;
  description: string;
  type: 'device' | 'customer' | 'ticket' | 'vendor' | 'performance' | 'audit';
  fields: string[];
  filters: Record<string, any>;
  sorting: { field: string; direction: 'asc' | 'desc' }[];
  groupBy?: string;
  aggregations?: { field: string; operation: 'count' | 'sum' | 'avg' | 'min' | 'max' }[];
  dateRange?: { start: Date; end: Date };
  format: 'csv' | 'excel' | 'pdf' | 'json';
  schedule?: {
    frequency: 'daily' | 'weekly' | 'monthly';
    time: string;
    recipients: string[];
  };
  createdBy: string;
  createdAt: Date;
  lastRun?: Date;
}

export interface ReportData {
  config: ReportConfig;
  data: any[];
  metadata: {
    totalRecords: number;
    generatedAt: Date;
    executionTime: number;
    filters: Record<string, any>;
  };
}

class ReportBuilder {
  private savedReports: Map<string, ReportConfig> = new Map();
  private reportHistory: Map<string, ReportData[]> = new Map();

  // Create a new report configuration
  async createReport(config: Omit<ReportConfig, 'id' | 'createdAt' | 'lastRun'>): Promise<ReportConfig> {
    const reportConfig: ReportConfig = {
      ...config,
      id: `report_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date(),
    };

    this.savedReports.set(reportConfig.id, reportConfig);
    
    logger.info('Report configuration created', {
      reportId: reportConfig.id,
      name: reportConfig.name,
      type: reportConfig.type,
      createdBy: reportConfig.createdBy,
    });

    return reportConfig;
  }

  // Execute a report
  async executeReport(reportId: string): Promise<ReportData> {
    const startTime = Date.now();
    const config = this.savedReports.get(reportId);
    
    if (!config) {
      throw new Error(`Report configuration not found: ${reportId}`);
    }

    logger.info('Executing report', { reportId, name: config.name, type: config.type });

    let data: any[] = [];
    
    try {
      // Fetch data based on report type
      switch (config.type) {
        case 'device':
          data = await this.executeDeviceReport(config);
          break;
        case 'customer':
          data = await this.executeCustomerReport(config);
          break;
        case 'ticket':
          data = await this.executeTicketReport(config);
          break;
        case 'vendor':
          data = await this.executeVendorReport(config);
          break;
        case 'performance':
          data = await this.executePerformanceReport(config);
          break;
        case 'audit':
          data = await this.executeAuditReport(config);
          break;
        default:
          throw new Error(`Unsupported report type: ${config.type}`);
      }

      // Apply filters
      data = this.applyFilters(data, config.filters);

      // Apply sorting
      data = this.applySorting(data, config.sorting);

      // Apply grouping and aggregations
      if (config.groupBy) {
        data = this.applyGrouping(data, config.groupBy, config.aggregations);
      }

      // Update last run time
      config.lastRun = new Date();
      this.savedReports.set(reportId, config);

      const executionTime = Date.now() - startTime;
      
      const reportData: ReportData = {
        config,
        data,
        metadata: {
          totalRecords: data.length,
          generatedAt: new Date(),
          executionTime,
          filters: config.filters,
        },
      };

      // Store in history
      const history = this.reportHistory.get(reportId) || [];
      history.unshift(reportData);
      if (history.length > 10) history.pop(); // Keep last 10 runs
      this.reportHistory.set(reportId, history);

      logger.info('Report executed successfully', {
        reportId,
        recordCount: data.length,
        executionTime,
      });

      return reportData;
    } catch (error) {
      logger.error('Report execution failed', { reportId, error });
      throw error;
    }
  }

  // Execute device report
  private async executeDeviceReport(config: ReportConfig): Promise<any[]> {
    const devices = await storage.getDevices();
    
    return devices.map(device => ({
      id: device.id,
      model: device.model,
      brand: device.brand,
      serialNumber: device.serialNumber,
      customerName: device.customer?.name,
      customerEmail: device.customer?.email,
      status: device.status,
      issueDescription: device.issueDescription,
      warrantyStatus: device.warrantyStatus,
      receivedDate: device.receivedDate,
      repairedDate: device.repairedDate,
      deliveredDate: device.deliveredDate,
      vendorName: device.vendor?.name,
      assignedTechnician: device.assignedTechnician?.firstName + ' ' + device.assignedTechnician?.lastName,
      estimatedCost: device.estimatedCost,
      actualCost: device.actualCost,
      createdAt: device.createdAt,
      updatedAt: device.updatedAt,
    }));
  }

  // Execute customer report
  private async executeCustomerReport(config: ReportConfig): Promise<any[]> {
    const customers = await storage.getCustomers();
    
    return customers.map(customer => ({
      id: customer.id,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      company: customer.company,
      address: customer.address,
      totalDevices: customer.devices?.length || 0,
      activeDevices: customer.devices?.filter(d => d.status !== 'delivered_to_customer').length || 0,
      createdAt: customer.createdAt,
      updatedAt: customer.updatedAt,
    }));
  }

  // Execute ticket report
  private async executeTicketReport(config: ReportConfig): Promise<any[]> {
    const tickets = await storage.getAgentTickets();
    
    return tickets.map(ticket => ({
      id: ticket.id,
      ticketNumber: ticket.ticketNumber,
      deviceId: ticket.deviceId,
      deviceModel: ticket.device?.model,
      customerName: ticket.device?.customer?.name,
      subject: ticket.subject,
      message: ticket.message,
      priority: ticket.priority,
      status: ticket.status,
      createdBy: ticket.createdBy?.firstName + ' ' + ticket.createdBy?.lastName,
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt,
    }));
  }

  // Execute vendor report
  private async executeVendorReport(config: ReportConfig): Promise<any[]> {
    const vendors = await storage.getVendors();
    
    return vendors.map(vendor => ({
      id: vendor.id,
      name: vendor.name,
      contactEmail: vendor.contactEmail,
      contactPhone: vendor.contactPhone,
      address: vendor.address,
      website: vendor.website,
      specialties: vendor.specialties,
      totalDevices: vendor.devices?.length || 0,
      activeDevices: vendor.devices?.filter(d => d.status !== 'delivered_to_customer').length || 0,
      createdAt: vendor.createdAt,
      updatedAt: vendor.updatedAt,
    }));
  }

  // Execute performance report
  private async executePerformanceReport(config: ReportConfig): Promise<any[]> {
    const statusCounts = await storage.getStatusCounts();
    const delayedCount = await storage.getDelayedDevicesCount();
    const replacementCount = await storage.getReplacementIssuedDevicesCount();
    
    return [
      {
        metric: 'Total Devices',
        value: statusCounts.reduce((sum, item) => sum + item.count, 0),
        category: 'devices',
        timestamp: new Date(),
      },
      {
        metric: 'Delayed Devices',
        value: delayedCount,
        category: 'performance',
        timestamp: new Date(),
      },
      {
        metric: 'Replacement Issued',
        value: replacementCount,
        category: 'devices',
        timestamp: new Date(),
      },
      ...statusCounts.map(item => ({
        metric: item.status,
        value: item.count,
        category: 'status',
        timestamp: new Date(),
      })),
    ];
  }

  // Execute audit report
  private async executeAuditReport(config: ReportConfig): Promise<any[]> {
    // This would integrate with the audit logger
    return [
      {
        date: new Date(),
        totalEvents: 0,
        successfulEvents: 0,
        failedEvents: 0,
        topActions: [],
        topUsers: [],
      }
    ];
  }

  // Apply filters to data
  private applyFilters(data: any[], filters: Record<string, any>): any[] {
    if (!filters || Object.keys(filters).length === 0) return data;

    return data.filter(record => {
      return Object.entries(filters).every(([field, value]) => {
        if (value === null || value === undefined || value === '') return true;
        
        const recordValue = record[field];
        
        // Handle different filter types
        if (typeof value === 'string') {
          return recordValue?.toString().toLowerCase().includes(value.toLowerCase());
        }
        
        if (typeof value === 'object' && value.start && value.end) {
          // Date range filter
          const recordDate = new Date(recordValue);
          return recordDate >= new Date(value.start) && recordDate <= new Date(value.end);
        }
        
        return recordValue === value;
      });
    });
  }

  // Apply sorting to data
  private applySorting(data: any[], sorting: { field: string; direction: 'asc' | 'desc' }[]): any[] {
    if (!sorting || sorting.length === 0) return data;

    return data.sort((a, b) => {
      for (const sort of sorting) {
        const aValue = a[sort.field];
        const bValue = b[sort.field];
        
        let comparison = 0;
        
        if (aValue < bValue) comparison = -1;
        else if (aValue > bValue) comparison = 1;
        
        if (comparison !== 0) {
          return sort.direction === 'asc' ? comparison : -comparison;
        }
      }
      return 0;
    });
  }

  // Apply grouping and aggregations
  private applyGrouping(data: any[], groupBy: string, aggregations?: { field: string; operation: string }[]): any[] {
    const groups = data.reduce((acc, record) => {
      const key = record[groupBy];
      if (!acc[key]) acc[key] = [];
      acc[key].push(record);
      return acc;
    }, {} as Record<string, any[]>);

    return Object.entries(groups).map(([key, records]) => {
      const result = { [groupBy]: key, count: records.length };
      
      if (aggregations) {
        aggregations.forEach(agg => {
          const values = records.map(r => r[agg.field]).filter(v => v !== null && v !== undefined);
          
          switch (agg.operation) {
            case 'sum':
              result[`${agg.field}_sum`] = values.reduce((sum, val) => sum + Number(val), 0);
              break;
            case 'avg':
              result[`${agg.field}_avg`] = values.reduce((sum, val) => sum + Number(val), 0) / values.length;
              break;
            case 'min':
              result[`${agg.field}_min`] = Math.min(...values.map(Number));
              break;
            case 'max':
              result[`${agg.field}_max`] = Math.max(...values.map(Number));
              break;
          }
        });
      }
      
      return result;
    });
  }

  // Export report data in different formats
  async exportReport(reportData: ReportData, format: 'csv' | 'excel' | 'pdf' | 'json'): Promise<Buffer | string> {
    switch (format) {
      case 'csv':
        return this.exportCSV(reportData);
      case 'excel':
        return this.exportExcel(reportData);
      case 'pdf':
        return this.exportPDF(reportData);
      case 'json':
        return JSON.stringify(reportData, null, 2);
      default:
        throw new Error(`Unsupported export format: ${format}`);
    }
  }

  // Export as CSV
  private exportCSV(reportData: ReportData): string {
    const { data } = reportData;
    if (data.length === 0) return '';

    const headers = Object.keys(data[0]);
    const csvRows = [
      headers.join(','),
      ...data.map(row => 
        headers.map(header => {
          const value = row[header];
          return typeof value === 'string' ? `"${value.replace(/"/g, '""')}"` : value;
        }).join(',')
      ),
    ];

    return csvRows.join('\n');
  }

  // Export as Excel
  private exportExcel(reportData: ReportData): Buffer {
    const { data, config } = reportData;
    
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, config.name);
    
    return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  }

  // Export as PDF
  private exportPDF(reportData: ReportData): Buffer {
    const { data, config, metadata } = reportData;
    
    const doc = new jsPDF();
    
    // Title
    doc.setFontSize(18);
    doc.text(config.name, 14, 22);
    
    // Metadata
    doc.setFontSize(10);
    doc.text(`Generated: ${metadata.generatedAt.toLocaleString()}`, 14, 35);
    doc.text(`Records: ${metadata.totalRecords}`, 14, 42);
    doc.text(`Execution Time: ${metadata.executionTime}ms`, 14, 49);
    
    // Table
    if (data.length > 0) {
      const headers = Object.keys(data[0]);
      const rows = data.map(row => headers.map(header => row[header]));
      
      (doc as any).autoTable({
        head: [headers],
        body: rows,
        startY: 60,
        styles: { fontSize: 8 },
        headStyles: { fillColor: [66, 139, 202] },
      });
    }
    
    return Buffer.from(doc.output('arraybuffer'));
  }

  // Get saved reports
  getSavedReports(userId?: string): ReportConfig[] {
    const reports = Array.from(this.savedReports.values());
    return userId ? reports.filter(r => r.createdBy === userId) : reports;
  }

  // Get report by ID
  getReport(reportId: string): ReportConfig | undefined {
    return this.savedReports.get(reportId);
  }

  // Update report configuration
  async updateReport(reportId: string, updates: Partial<ReportConfig>): Promise<ReportConfig> {
    const existing = this.savedReports.get(reportId);
    if (!existing) {
      throw new Error(`Report not found: ${reportId}`);
    }

    const updated = { ...existing, ...updates };
    this.savedReports.set(reportId, updated);
    
    logger.info('Report configuration updated', { reportId, updates: Object.keys(updates) });
    
    return updated;
  }

  // Delete report
  async deleteReport(reportId: string): Promise<boolean> {
    const deleted = this.savedReports.delete(reportId);
    if (deleted) {
      this.reportHistory.delete(reportId);
      logger.info('Report deleted', { reportId });
    }
    return deleted;
  }

  // Get report history
  getReportHistory(reportId: string): ReportData[] {
    return this.reportHistory.get(reportId) || [];
  }

  // Get report statistics
  getReportStats(): {
    totalReports: number;
    reportsByType: Record<string, number>;
    recentExecutions: { reportId: string; name: string; executedAt: Date }[];
    topUsers: { userId: string; reportCount: number }[];
  } {
    const reports = Array.from(this.savedReports.values());
    
    const reportsByType = reports.reduce((acc, report) => {
      acc[report.type] = (acc[report.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const recentExecutions = reports
      .filter(r => r.lastRun)
      .sort((a, b) => b.lastRun!.getTime() - a.lastRun!.getTime())
      .slice(0, 10)
      .map(r => ({ reportId: r.id, name: r.name, executedAt: r.lastRun! }));

    const userCounts = reports.reduce((acc, report) => {
      acc[report.createdBy] = (acc[report.createdBy] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const topUsers = Object.entries(userCounts)
      .map(([userId, reportCount]) => ({ userId, reportCount }))
      .sort((a, b) => b.reportCount - a.reportCount)
      .slice(0, 10);

    return {
      totalReports: reports.length,
      reportsByType,
      recentExecutions,
      topUsers,
    };
  }
}

export const reportBuilder = new ReportBuilder();