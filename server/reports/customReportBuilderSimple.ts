import { logger } from '../utils/logger';
import { storage } from '../storage';
// Simple CSV stringify function to replace csv-stringify dependency
function stringifyCSV(data: any[][]): string {
  return data.map(row => 
    row.map(cell => {
      const str = String(cell || '');
      // Escape quotes and wrap in quotes if contains comma, quote, or newline
      if (str.includes('"') || str.includes(',') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    }).join(',')
  ).join('\n');
}
import fs from 'fs';
import path from 'path';
import { nanoid } from 'nanoid';

// Simple report configuration types
interface ReportConfig {
  id: string;
  name: string;
  description: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  isPublic: boolean;
  config: {
    dataSource: 'devices' | 'customers' | 'tickets' | 'deliveries' | 'combined';
    fields: ReportField[];
    filters: ReportFilter[];
    sorting: ReportSort[];
  };
}

interface ReportField {
  name: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'boolean' | 'select';
  visible: boolean;
  sortable: boolean;
  filterable: boolean;
}

interface ReportFilter {
  field: string;
  operator: 'equals' | 'contains' | 'greater_than' | 'less_than';
  value: any;
  condition?: 'and' | 'or';
}

interface ReportSort {
  field: string;
  direction: 'asc' | 'desc';
  priority: number;
}

interface ExportOptions {
  format: 'csv' | 'json';
  filename?: string;
  includeMetadata?: boolean;
}

interface ReportResult {
  config: ReportConfig;
  data: any[];
  metadata: {
    generatedAt: Date;
    totalRecords: number;
    filteredRecords: number;
    executionTime: number;
  };
}

export class CustomReportBuilderSimple {
  private reportsDir: string;
  private reportConfigs: Map<string, ReportConfig> = new Map();

  constructor() {
    this.reportsDir = path.join(process.cwd(), 'reports');
    if (!fs.existsSync(this.reportsDir)) {
      fs.mkdirSync(this.reportsDir, { recursive: true });
    }
    
    // Initialize with default reports
    this.initializeDefaultReports();
  }

  private initializeDefaultReports() {
    // Customer Analytics Report
    const customerReport: ReportConfig = {
      id: 'customer-analytics',
      name: 'Customer Analytics',
      description: 'Customer behavior and device history analysis',
      createdBy: 'system',
      createdAt: new Date(),
      updatedAt: new Date(),
      isPublic: false,
      config: {
        dataSource: 'customers',
        fields: [
          { name: 'name', label: 'Customer Name', type: 'text', visible: true, sortable: true, filterable: true },
          { name: 'email', label: 'Email', type: 'text', visible: true, sortable: true, filterable: true },
          { name: 'phone', label: 'Phone', type: 'text', visible: true, sortable: false, filterable: true },
          { name: 'company', label: 'Company', type: 'text', visible: true, sortable: true, filterable: true }
        ],
        filters: [],
        sorting: [{ field: 'name', direction: 'asc', priority: 1 }]
      }
    };

    // Device Status Report
    const deviceReport: ReportConfig = {
      id: 'device-status',
      name: 'Device Status Report',
      description: 'Current status of all devices in the system',
      createdBy: 'system',
      createdAt: new Date(),
      updatedAt: new Date(),
      isPublic: true,
      config: {
        dataSource: 'devices',
        fields: [
          { name: 'model', label: 'Device Model', type: 'text', visible: true, sortable: true, filterable: true },
          { name: 'serialNumber', label: 'Serial Number', type: 'text', visible: true, sortable: true, filterable: true },
          { name: 'status', label: 'Status', type: 'select', visible: true, sortable: true, filterable: true },
          { name: 'issueDescription', label: 'Issue', type: 'text', visible: true, sortable: false, filterable: true }
        ],
        filters: [],
        sorting: [{ field: 'createdAt', direction: 'desc', priority: 1 }]
      }
    };

    this.reportConfigs.set(customerReport.id, customerReport);
    this.reportConfigs.set(deviceReport.id, deviceReport);
  }

  // Create a new report configuration
  async createReport(config: Omit<ReportConfig, 'id' | 'createdAt' | 'updatedAt'>): Promise<ReportConfig> {
    const reportConfig: ReportConfig = {
      ...config,
      id: nanoid(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.reportConfigs.set(reportConfig.id, reportConfig);
    
    logger.info('Report configuration created', { reportId: reportConfig.id, name: reportConfig.name });
    
    return reportConfig;
  }

  // Get all report configurations
  async getReportConfigs(): Promise<ReportConfig[]> {
    return Array.from(this.reportConfigs.values());
  }

  // Get a specific report configuration
  async getReportConfig(reportId: string): Promise<ReportConfig | null> {
    return this.reportConfigs.get(reportId) || null;
  }

  // Update a report configuration
  async updateReportConfig(reportId: string, updates: Partial<ReportConfig>): Promise<ReportConfig | null> {
    const existing = this.reportConfigs.get(reportId);
    if (!existing) return null;

    const updated = {
      ...existing,
      ...updates,
      id: reportId, // Prevent ID changes
      updatedAt: new Date(),
    };

    this.reportConfigs.set(reportId, updated);
    
    logger.info('Report configuration updated', { reportId, name: updated.name });
    
    return updated;
  }

  // Delete a report configuration
  async deleteReportConfig(reportId: string): Promise<boolean> {
    const deleted = this.reportConfigs.delete(reportId);
    
    if (deleted) {
      logger.info('Report configuration deleted', { reportId });
    }
    
    return deleted;
  }

  // Execute a report
  async executeReport(reportId: string, additionalFilters?: ReportFilter[]): Promise<ReportResult> {
    const startTime = Date.now();
    const config = this.reportConfigs.get(reportId);
    
    if (!config) {
      throw new Error(`Report configuration not found: ${reportId}`);
    }

    // Get data based on data source
    let data: any[] = [];
    
    try {
      switch (config.config.dataSource) {
        case 'devices':
          data = await storage.getDevices();
          break;
        case 'customers':
          data = await storage.getCustomers();
          break;
        case 'tickets':
          data = await storage.getAgentTickets();
          break;
        case 'deliveries':
          data = await storage.getDeliveries();
          break;
        case 'combined':
          // Get all data types and combine
          const [devices, customers, tickets, deliveries] = await Promise.all([
            storage.getDevices(),
            storage.getCustomers(),
            storage.getAgentTickets(),
            storage.getDeliveries()
          ]);
          data = [...devices, ...customers, ...tickets, ...deliveries];
          break;
      }
    } catch (error) {
      logger.error('Error fetching data for report', { error: error.message, reportId });
      throw error;
    }

    const totalRecords = data.length;

    // Apply filters
    let filteredData = data;
    const allFilters = [...config.config.filters];
    if (additionalFilters) {
      allFilters.push(...additionalFilters);
    }
    
    filteredData = this.applyFilters(filteredData, allFilters);

    // Apply sorting
    filteredData = this.applySorting(filteredData, config.config.sorting);

    // Format fields
    const formattedData = this.formatFields(filteredData, config.config.fields);

    const executionTime = Date.now() - startTime;

    return {
      config,
      data: formattedData,
      metadata: {
        generatedAt: new Date(),
        totalRecords,
        filteredRecords: formattedData.length,
        executionTime,
      },
    };
  }

  // Export report
  async exportReport(reportId: string, options: ExportOptions, additionalFilters?: ReportFilter[]): Promise<string> {
    const result = await this.executeReport(reportId, additionalFilters);
    
    const filename = options.filename || `${result.config.name}_${Date.now()}`;
    const outputPath = path.join(this.reportsDir, `${filename}.${options.format}`);

    try {
      switch (options.format) {
        case 'csv':
          await this.exportToCSV(result, outputPath, options);
          break;
        case 'json':
          await this.exportToJSON(result, outputPath, options);
          break;
        default:
          throw new Error(`Unsupported export format: ${options.format}`);
      }

      logger.info('Report exported successfully', { 
        reportId, 
        format: options.format,
        filename: outputPath 
      });

      return outputPath;
    } catch (error) {
      logger.error('Failed to export report', { error: error.message, reportId, format: options.format });
      throw error;
    }
  }

  // Apply filters to data
  private applyFilters(data: any[], filters: ReportFilter[]): any[] {
    if (filters.length === 0) return data;

    return data.filter(record => {
      let result = true;
      let currentCondition: 'and' | 'or' = 'and';

      for (const filter of filters) {
        const fieldValue = this.getFieldValue(record, filter.field);
        const filterResult = this.evaluateFilter(fieldValue, filter.operator, filter.value);

        if (currentCondition === 'and') {
          result = result && filterResult;
        } else {
          result = result || filterResult;
        }

        currentCondition = filter.condition || 'and';
      }

      return result;
    });
  }

  // Apply sorting
  private applySorting(data: any[], sorting: ReportSort[]): any[] {
    if (sorting.length === 0) return data;

    return data.sort((a, b) => {
      for (const sort of sorting.sort((x, y) => x.priority - y.priority)) {
        const aValue = this.getFieldValue(a, sort.field);
        const bValue = this.getFieldValue(b, sort.field);
        
        let comparison = 0;
        
        if (aValue < bValue) comparison = -1;
        else if (aValue > bValue) comparison = 1;
        
        if (sort.direction === 'desc') comparison *= -1;
        
        if (comparison !== 0) return comparison;
      }
      
      return 0;
    });
  }

  // Format fields
  private formatFields(data: any[], fields: ReportField[]): any[] {
    const visibleFields = fields.filter(f => f.visible);
    
    return data.map(record => {
      const formatted: any = {};
      
      for (const field of visibleFields) {
        const value = this.getFieldValue(record, field.name);
        formatted[field.name] = this.formatValue(value, field.type);
      }
      
      return formatted;
    });
  }

  // Get field value with dot notation support
  private getFieldValue(record: any, fieldPath: string): any {
    const keys = fieldPath.split('.');
    let value = record;
    
    for (const key of keys) {
      value = value?.[key];
      if (value === undefined || value === null) break;
    }
    
    return value;
  }

  // Evaluate filter condition
  private evaluateFilter(fieldValue: any, operator: string, filterValue: any): boolean {
    switch (operator) {
      case 'equals':
        return fieldValue === filterValue;
      case 'contains':
        return String(fieldValue).toLowerCase().includes(String(filterValue).toLowerCase());
      case 'greater_than':
        return Number(fieldValue) > Number(filterValue);
      case 'less_than':
        return Number(fieldValue) < Number(filterValue);
      default:
        return false;
    }
  }

  // Format value based on type
  private formatValue(value: any, type: string): any {
    if (value === null || value === undefined) return '';

    switch (type) {
      case 'date':
        return new Date(value).toLocaleDateString();
      case 'number':
        return Number(value) || 0;
      case 'boolean':
        return Boolean(value);
      default:
        return String(value);
    }
  }

  // Export to CSV
  private async exportToCSV(result: ReportResult, outputPath: string, options: ExportOptions): Promise<void> {
    const headers = result.config.config.fields.filter(f => f.visible).map(f => f.label);
    const records = result.data.map(record => 
      result.config.config.fields.filter(f => f.visible).map(f => record[f.name])
    );

    const csvContent = stringifyCSV([headers, ...records]);

    let content = csvContent;

    if (options.includeMetadata) {
      const metadata = [
        ['Generated At', result.metadata.generatedAt.toISOString()],
        ['Total Records', result.metadata.totalRecords],
        ['Filtered Records', result.metadata.filteredRecords],
        ['Execution Time (ms)', result.metadata.executionTime],
        [''], // Empty row
      ];

      const metadataContent = stringifyCSV(metadata);
      content = metadataContent + '\n' + content;
    }

    await fs.promises.writeFile(outputPath, content, 'utf8');
  }

  // Export to JSON
  private async exportToJSON(result: ReportResult, outputPath: string, options: ExportOptions): Promise<void> {
    const exportData: any = {
      data: result.data,
    };

    if (options.includeMetadata) {
      exportData.metadata = result.metadata;
      exportData.config = {
        name: result.config.name,
        description: result.config.description,
        dataSource: result.config.config.dataSource,
      };
    }

    await fs.promises.writeFile(outputPath, JSON.stringify(exportData, null, 2), 'utf8');
  }
}

// Export singleton instance
export const customReportBuilderSimple = new CustomReportBuilderSimple();