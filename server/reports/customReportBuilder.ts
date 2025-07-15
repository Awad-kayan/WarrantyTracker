import { logger } from '../utils/logger';
import { redisCache, CACHE_KEYS, CACHE_TTL } from '../cache/redisCache';
import { storage } from '../storage';
import { businessDaysCalculator } from '../utils/businessDays';
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { stringify } from 'csv-stringify/sync';
import fs from 'fs';
import path from 'path';

// Report configuration types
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
    grouping: ReportGrouping[];
    aggregations: ReportAggregation[];
    formatting: ReportFormatting;
  };
}

interface ReportField {
  name: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'boolean' | 'select' | 'calculated';
  width?: number;
  format?: string;
  calculation?: string; // For calculated fields
  visible: boolean;
  sortable: boolean;
  filterable: boolean;
}

interface ReportFilter {
  field: string;
  operator: 'equals' | 'not_equals' | 'contains' | 'not_contains' | 'starts_with' | 'ends_with' | 'greater_than' | 'less_than' | 'between' | 'in' | 'not_in' | 'is_null' | 'is_not_null';
  value: any;
  condition?: 'and' | 'or';
}

interface ReportSort {
  field: string;
  direction: 'asc' | 'desc';
  priority: number;
}

interface ReportGrouping {
  field: string;
  type: 'group' | 'section';
  showTotals: boolean;
  pageBreak: boolean;
}

interface ReportAggregation {
  field: string;
  function: 'count' | 'sum' | 'avg' | 'min' | 'max' | 'distinct_count';
  label: string;
  format?: string;
}

interface ReportFormatting {
  pageSize: 'A4' | 'Letter' | 'Legal';
  orientation: 'portrait' | 'landscape';
  margins: { top: number; right: number; bottom: number; left: number };
  headerFooter: {
    includeHeader: boolean;
    includeFooter: boolean;
    headerText: string;
    footerText: string;
  };
  styling: {
    fontSize: number;
    fontFamily: string;
    headerStyle: any;
    dataStyle: any;
    alternateRowColor: boolean;
  };
}

// Report execution result
interface ReportResult {
  id: string;
  config: ReportConfig;
  data: any[];
  metadata: {
    totalRecords: number;
    filteredRecords: number;
    generatedAt: Date;
    executionTime: number;
  };
  aggregations: Record<string, any>;
}

// Export options
interface ExportOptions {
  format: 'excel' | 'pdf' | 'csv' | 'json';
  filename?: string;
  includeCharts?: boolean;
  includeMetadata?: boolean;
  compression?: boolean;
}

class CustomReportBuilder {
  private reports: Map<string, ReportConfig> = new Map();
  private reportsDir: string;

  constructor() {
    this.reportsDir = path.join(process.cwd(), 'reports');
    this.ensureReportsDirectory();
    this.loadReports();
  }

  private ensureReportsDirectory(): void {
    if (!fs.existsSync(this.reportsDir)) {
      fs.mkdirSync(this.reportsDir, { recursive: true });
    }
  }

  private async loadReports(): Promise<void> {
    try {
      const reportConfigs = await storage.getReportConfigurations();
      
      for (const config of reportConfigs) {
        this.reports.set(config.id, config);
      }

      logger.info('Report configurations loaded', { count: this.reports.size });
    } catch (error) {
      logger.error('Failed to load report configurations', { error: error.message });
    }
  }

  // Create new report configuration
  async createReport(userId: string, reportData: Omit<ReportConfig, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>): Promise<ReportConfig> {
    const reportId = `report_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const config: ReportConfig = {
      id: reportId,
      createdBy: userId,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...reportData,
    };

    try {
      await storage.createReportConfiguration(config);
      this.reports.set(reportId, config);
      
      await redisCache.set(`report:${reportId}`, config, CACHE_TTL.VERY_LONG);
      
      logger.info('Report created successfully', { reportId, name: config.name });
      return config;
    } catch (error) {
      logger.error('Failed to create report', { error: error.message, reportId });
      throw error;
    }
  }

  // Update report configuration
  async updateReport(reportId: string, updates: Partial<ReportConfig>): Promise<ReportConfig> {
    const config = this.reports.get(reportId);
    if (!config) {
      throw new Error(`Report not found: ${reportId}`);
    }

    const updatedConfig = { ...config, ...updates, updatedAt: new Date() };

    try {
      await storage.updateReportConfiguration(reportId, updatedConfig);
      this.reports.set(reportId, updatedConfig);
      
      await redisCache.set(`report:${reportId}`, updatedConfig, CACHE_TTL.VERY_LONG);
      
      logger.info('Report updated successfully', { reportId });
      return updatedConfig;
    } catch (error) {
      logger.error('Failed to update report', { error: error.message, reportId });
      throw error;
    }
  }

  // Delete report configuration
  async deleteReport(reportId: string): Promise<void> {
    const config = this.reports.get(reportId);
    if (!config) {
      throw new Error(`Report not found: ${reportId}`);
    }

    try {
      await storage.deleteReportConfiguration(reportId);
      this.reports.delete(reportId);
      
      await redisCache.delete(`report:${reportId}`);
      
      logger.info('Report deleted successfully', { reportId });
    } catch (error) {
      logger.error('Failed to delete report', { error: error.message, reportId });
      throw error;
    }
  }

  // Get report configuration
  async getReport(reportId: string): Promise<ReportConfig | null> {
    const cached = await redisCache.get<ReportConfig>(`report:${reportId}`);
    if (cached) return cached;

    const config = this.reports.get(reportId);
    if (config) {
      await redisCache.set(`report:${reportId}`, config, CACHE_TTL.VERY_LONG);
    }

    return config || null;
  }

  // List all reports
  async listReports(userId?: string): Promise<ReportConfig[]> {
    const allReports = Array.from(this.reports.values());
    
    if (userId) {
      return allReports.filter(report => report.createdBy === userId || report.isPublic);
    }
    
    return allReports;
  }

  // Execute report
  async executeReport(reportId: string, additionalFilters?: ReportFilter[]): Promise<ReportResult> {
    const config = await this.getReport(reportId);
    if (!config) {
      throw new Error(`Report not found: ${reportId}`);
    }

    const startTime = Date.now();
    
    try {
      // Get data based on data source
      const rawData = await this.getDataSource(config.config.dataSource);
      
      // Apply filters
      const filters = [...config.config.filters, ...(additionalFilters || [])];
      const filteredData = this.applyFilters(rawData, filters);
      
      // Apply sorting
      const sortedData = this.applySorting(filteredData, config.config.sorting);
      
      // Apply grouping
      const groupedData = this.applyGrouping(sortedData, config.config.grouping);
      
      // Calculate aggregations
      const aggregations = this.calculateAggregations(filteredData, config.config.aggregations);
      
      // Select and format fields
      const formattedData = this.formatFields(groupedData, config.config.fields);
      
      const executionTime = Date.now() - startTime;
      
      const result: ReportResult = {
        id: reportId,
        config,
        data: formattedData,
        metadata: {
          totalRecords: rawData.length,
          filteredRecords: filteredData.length,
          generatedAt: new Date(),
          executionTime,
        },
        aggregations,
      };

      logger.info('Report executed successfully', { 
        reportId, 
        totalRecords: result.metadata.totalRecords,
        filteredRecords: result.metadata.filteredRecords,
        executionTime 
      });

      return result;
    } catch (error) {
      logger.error('Failed to execute report', { error: error.message, reportId });
      throw error;
    }
  }

  // Export report
  async exportReport(reportId: string, options: ExportOptions, additionalFilters?: ReportFilter[]): Promise<string> {
    const result = await this.executeReport(reportId, additionalFilters);
    
    const filename = options.filename || `${result.config.name}_${Date.now()}`;
    const outputPath = path.join(this.reportsDir, `${filename}.${options.format}`);

    try {
      switch (options.format) {
        case 'excel':
          await this.exportToExcel(result, outputPath, options);
          break;
        case 'pdf':
          await this.exportToPDF(result, outputPath, options);
          break;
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

  // Get data source
  private async getDataSource(dataSource: string): Promise<any[]> {
    switch (dataSource) {
      case 'devices':
        return await storage.getDevices();
      case 'customers':
        return await storage.getCustomers();
      case 'tickets':
        return await storage.getAgentTickets();
      case 'deliveries':
        return await storage.getDeliveries();
      case 'combined':
        const [devices, customers, tickets, deliveries] = await Promise.all([
          storage.getDevices(),
          storage.getCustomers(),
          storage.getAgentTickets(),
          storage.getDeliveries(),
        ]);
        
        // Create combined dataset with relationships
        return devices.map(device => ({
          ...device,
          customer: customers.find(c => c.id === device.customerId),
          tickets: tickets.filter(t => t.deviceId === device.id),
          deliveries: deliveries.filter(d => d.deviceId === device.id),
        }));
      default:
        throw new Error(`Unsupported data source: ${dataSource}`);
    }
  }

  // Apply filters
  private applyFilters(data: any[], filters: ReportFilter[]): any[] {
    return data.filter(record => {
      let result = true;
      let currentCondition = 'and';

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

  // Apply grouping
  private applyGrouping(data: any[], grouping: ReportGrouping[]): any[] {
    if (grouping.length === 0) return data;

    const grouped = new Map<string, any[]>();
    
    for (const record of data) {
      const groupKey = grouping.map(g => this.getFieldValue(record, g.field)).join('|');
      
      if (!grouped.has(groupKey)) {
        grouped.set(groupKey, []);
      }
      
      grouped.get(groupKey)!.push(record);
    }

    // Convert back to flat array with group headers
    const result: any[] = [];
    
    for (const [groupKey, records] of grouped) {
      const groupValues = groupKey.split('|');
      
      // Add group header
      result.push({
        _isGroupHeader: true,
        _groupValues: groupValues,
        _recordCount: records.length,
      });
      
      // Add records
      result.push(...records);
    }

    return result;
  }

  // Calculate aggregations
  private calculateAggregations(data: any[], aggregations: ReportAggregation[]): Record<string, any> {
    const results: Record<string, any> = {};

    for (const agg of aggregations) {
      const values = data.map(record => this.getFieldValue(record, agg.field))
        .filter(value => value !== null && value !== undefined);

      switch (agg.function) {
        case 'count':
          results[agg.label] = data.length;
          break;
        case 'sum':
          results[agg.label] = values.reduce((sum, val) => sum + (Number(val) || 0), 0);
          break;
        case 'avg':
          const sum = values.reduce((sum, val) => sum + (Number(val) || 0), 0);
          results[agg.label] = values.length > 0 ? sum / values.length : 0;
          break;
        case 'min':
          results[agg.label] = values.length > 0 ? Math.min(...values.map(Number)) : 0;
          break;
        case 'max':
          results[agg.label] = values.length > 0 ? Math.max(...values.map(Number)) : 0;
          break;
        case 'distinct_count':
          results[agg.label] = new Set(values).size;
          break;
      }
    }

    return results;
  }

  // Format fields
  private formatFields(data: any[], fields: ReportField[]): any[] {
    const visibleFields = fields.filter(f => f.visible);
    
    return data.map(record => {
      const formatted: any = {};
      
      for (const field of visibleFields) {
        let value = this.getFieldValue(record, field.name);
        
        if (field.type === 'calculated' && field.calculation) {
          value = this.evaluateCalculation(record, field.calculation);
        }
        
        formatted[field.name] = this.formatValue(value, field.type, field.format);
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
      case 'not_equals':
        return fieldValue !== filterValue;
      case 'contains':
        return String(fieldValue).toLowerCase().includes(String(filterValue).toLowerCase());
      case 'not_contains':
        return !String(fieldValue).toLowerCase().includes(String(filterValue).toLowerCase());
      case 'starts_with':
        return String(fieldValue).toLowerCase().startsWith(String(filterValue).toLowerCase());
      case 'ends_with':
        return String(fieldValue).toLowerCase().endsWith(String(filterValue).toLowerCase());
      case 'greater_than':
        return Number(fieldValue) > Number(filterValue);
      case 'less_than':
        return Number(fieldValue) < Number(filterValue);
      case 'between':
        return Number(fieldValue) >= Number(filterValue[0]) && Number(fieldValue) <= Number(filterValue[1]);
      case 'in':
        return Array.isArray(filterValue) && filterValue.includes(fieldValue);
      case 'not_in':
        return Array.isArray(filterValue) && !filterValue.includes(fieldValue);
      case 'is_null':
        return fieldValue === null || fieldValue === undefined;
      case 'is_not_null':
        return fieldValue !== null && fieldValue !== undefined;
      default:
        return true;
    }
  }

  // Evaluate calculated field
  private evaluateCalculation(record: any, calculation: string): any {
    // Simple calculation evaluation - in production, use a proper expression parser
    try {
      // Replace field references with actual values
      const evaluatedCalculation = calculation.replace(/\{([^}]+)\}/g, (match, fieldName) => {
        const value = this.getFieldValue(record, fieldName);
        return JSON.stringify(value);
      });
      
      // Use Function constructor for safe evaluation (avoid eval)
      return new Function('return ' + evaluatedCalculation)();
    } catch (error) {
      logger.error('Failed to evaluate calculation', { calculation, error: error.message });
      return null;
    }
  }

  // Format value based on type and format
  private formatValue(value: any, type: string, format?: string): any {
    if (value === null || value === undefined) return '';

    switch (type) {
      case 'date':
        const date = new Date(value);
        return format ? date.toLocaleDateString(undefined, { dateStyle: format as any }) : date.toISOString().split('T')[0];
      case 'number':
        const num = Number(value);
        return format ? num.toLocaleString(undefined, { style: format as any }) : num;
      case 'boolean':
        return value ? 'Yes' : 'No';
      default:
        return String(value);
    }
  }

  // Export to Excel
  private async exportToExcel(result: ReportResult, outputPath: string, options: ExportOptions): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(result.config.name);

    // Add headers
    const headers = result.config.config.fields.filter(f => f.visible).map(f => f.label);
    worksheet.addRow(headers);

    // Style headers
    const headerRow = worksheet.getRow(1);
    headerRow.eachCell((cell) => {
      cell.font = { bold: true };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0E0E0' } };
    });

    // Add data
    for (const record of result.data) {
      const row = result.config.config.fields.filter(f => f.visible).map(f => record[f.name]);
      worksheet.addRow(row);
    }

    // Add metadata sheet if requested
    if (options.includeMetadata) {
      const metadataSheet = workbook.addWorksheet('Metadata');
      metadataSheet.addRow(['Generated At', result.metadata.generatedAt.toISOString()]);
      metadataSheet.addRow(['Total Records', result.metadata.totalRecords]);
      metadataSheet.addRow(['Filtered Records', result.metadata.filteredRecords]);
      metadataSheet.addRow(['Execution Time (ms)', result.metadata.executionTime]);
      
      // Add aggregations
      for (const [key, value] of Object.entries(result.aggregations)) {
        metadataSheet.addRow([key, value]);
      }
    }

    await workbook.xlsx.writeFile(outputPath);
  }

  // Export to PDF
  private async exportToPDF(result: ReportResult, outputPath: string, options: ExportOptions): Promise<void> {
    const doc = new PDFDocument({
      size: result.config.config.formatting.pageSize,
      layout: result.config.config.formatting.orientation,
      margins: result.config.config.formatting.margins,
    });

    doc.pipe(fs.createWriteStream(outputPath));

    // Add title
    doc.fontSize(16).text(result.config.name, { align: 'center' });
    doc.moveDown();

    // Add metadata
    doc.fontSize(10)
       .text(`Generated: ${result.metadata.generatedAt.toLocaleString()}`)
       .text(`Total Records: ${result.metadata.totalRecords}`)
       .text(`Filtered Records: ${result.metadata.filteredRecords}`)
       .moveDown();

    // Add table headers
    const headers = result.config.config.fields.filter(f => f.visible).map(f => f.label);
    const tableTop = doc.y;
    let currentY = tableTop;

    // Draw headers
    doc.fontSize(8).fillColor('black');
    headers.forEach((header, i) => {
      doc.text(header, 50 + i * 80, currentY, { width: 75 });
    });

    currentY += 20;

    // Draw data rows
    result.data.forEach((record, rowIndex) => {
      if (currentY > doc.page.height - 100) {
        doc.addPage();
        currentY = 50;
      }

      const row = result.config.config.fields.filter(f => f.visible).map(f => record[f.name]);
      
      row.forEach((cell, i) => {
        doc.text(String(cell), 50 + i * 80, currentY, { width: 75 });
      });

      currentY += 15;
    });

    doc.end();
  }

  // Export to CSV
  private async exportToCSV(result: ReportResult, outputPath: string, options: ExportOptions): Promise<void> {
    const headers = result.config.config.fields.filter(f => f.visible).map(f => f.label);
    const rows = result.data.map(record => 
      result.config.config.fields.filter(f => f.visible).map(f => record[f.name])
    );

    const csvContent = stringify([headers, ...rows]);
    fs.writeFileSync(outputPath, csvContent);
  }

  // Export to JSON
  private async exportToJSON(result: ReportResult, outputPath: string, options: ExportOptions): Promise<void> {
    const exportData = {
      config: result.config,
      data: result.data,
      metadata: result.metadata,
      aggregations: result.aggregations,
    };

    fs.writeFileSync(outputPath, JSON.stringify(exportData, null, 2));
  }

  // Get available fields for data source
  async getAvailableFields(dataSource: string): Promise<ReportField[]> {
    const baseFields: Record<string, ReportField[]> = {
      devices: [
        { name: 'id', label: 'Device ID', type: 'text', visible: true, sortable: true, filterable: true },
        { name: 'model', label: 'Model', type: 'text', visible: true, sortable: true, filterable: true },
        { name: 'serialNumber', label: 'Serial Number', type: 'text', visible: true, sortable: true, filterable: true },
        { name: 'status', label: 'Status', type: 'select', visible: true, sortable: true, filterable: true },
        { name: 'receivedDate', label: 'Received Date', type: 'date', visible: true, sortable: true, filterable: true },
        { name: 'repairedDate', label: 'Repaired Date', type: 'date', visible: true, sortable: true, filterable: true },
        { name: 'warrantyExpiry', label: 'Warranty Expiry', type: 'date', visible: true, sortable: true, filterable: true },
      ],
      customers: [
        { name: 'id', label: 'Customer ID', type: 'text', visible: true, sortable: true, filterable: true },
        { name: 'name', label: 'Name', type: 'text', visible: true, sortable: true, filterable: true },
        { name: 'email', label: 'Email', type: 'text', visible: true, sortable: true, filterable: true },
        { name: 'company', label: 'Company', type: 'text', visible: true, sortable: true, filterable: true },
        { name: 'phone', label: 'Phone', type: 'text', visible: true, sortable: true, filterable: true },
      ],
      tickets: [
        { name: 'id', label: 'Ticket ID', type: 'text', visible: true, sortable: true, filterable: true },
        { name: 'deviceId', label: 'Device ID', type: 'text', visible: true, sortable: true, filterable: true },
        { name: 'priority', label: 'Priority', type: 'select', visible: true, sortable: true, filterable: true },
        { name: 'status', label: 'Status', type: 'select', visible: true, sortable: true, filterable: true },
        { name: 'createdAt', label: 'Created Date', type: 'date', visible: true, sortable: true, filterable: true },
      ],
      deliveries: [
        { name: 'id', label: 'Delivery ID', type: 'text', visible: true, sortable: true, filterable: true },
        { name: 'deviceId', label: 'Device ID', type: 'text', visible: true, sortable: true, filterable: true },
        { name: 'deliveredAt', label: 'Delivered At', type: 'date', visible: true, sortable: true, filterable: true },
        { name: 'collectorName', label: 'Collector Name', type: 'text', visible: true, sortable: true, filterable: true },
      ],
    };

    return baseFields[dataSource] || [];
  }
}

// Create singleton instance
export const customReportBuilder = new CustomReportBuilder();

// Export types for use in other modules
export type { ReportConfig, ReportResult, ReportField, ReportFilter, ReportSort, ReportGrouping, ReportAggregation, ExportOptions };