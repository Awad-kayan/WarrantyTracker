import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { 
  FileText, 
  Download, 
  Edit, 
  Trash2, 
  Plus,
  Play,
  Share2,
  Calendar,
  Filter,
  Settings,
  BarChart3,
  Users,
  Clock,
  Globe,
  CheckCircle,
  XCircle,
  AlertCircle,
  Eye
} from 'lucide-react';
import { format } from 'date-fns';

// Types for custom reports
interface ReportConfig {
  id: string;
  name: string;
  description: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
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
  calculation?: string;
  visible: boolean;
  sortable: boolean;
  filterable: boolean;
}

interface ReportFilter {
  field: string;
  operator: string;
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

export default function CustomReports() {
  const [selectedReport, setSelectedReport] = useState<ReportConfig | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showRunDialog, setShowRunDialog] = useState(false);
  const [previewData, setPreviewData] = useState<any[]>([]);
  const [exportFormat, setExportFormat] = useState<'csv' | 'excel' | 'pdf' | 'json'>('csv');
  const [newReport, setNewReport] = useState({
    name: '',
    description: '',
    dataSource: 'devices',
    isPublic: false,
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch report configurations
  const { data: reports = [] } = useQuery<ReportConfig[]>({
    queryKey: ['/api/reports/custom'],
    refetchInterval: 30000,
  });

  // Fetch report execution history
  const { data: executionHistory = [] } = useQuery({
    queryKey: ['/api/reports/execution-history'],
    refetchInterval: 30000,
  });

  // Fetch available fields for data sources
  const { data: availableFields = {} } = useQuery({
    queryKey: ['/api/reports/available-fields'],
  });

  // Create report mutation
  const createReport = useMutation({
    mutationFn: async (reportData: any) => {
      const response = await fetch('/api/reports/custom', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(reportData),
      });
      if (!response.ok) throw new Error('Failed to create report');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/reports/custom'] });
      setShowCreateDialog(false);
      setNewReport({ name: '', description: '', dataSource: 'devices', isPublic: false });
      toast({
        title: 'Success',
        description: 'Report created successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create report',
        variant: 'destructive',
      });
    },
  });

  // Run report mutation
  const runReport = useMutation({
    mutationFn: async ({ reportId, format }: { reportId: string; format: string }) => {
      const response = await fetch(`/api/reports/custom/${reportId}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ format }),
      });
      if (!response.ok) throw new Error('Failed to run report');
      return response.json();
    },
    onSuccess: (data) => {
      if (data.downloadUrl) {
        window.open(data.downloadUrl, '_blank');
      }
      queryClient.invalidateQueries({ queryKey: ['/api/reports/execution-history'] });
      setShowRunDialog(false);
      toast({
        title: 'Success',
        description: 'Report generated successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to run report',
        variant: 'destructive',
      });
    },
  });

  // Preview report mutation
  const previewReport = useMutation({
    mutationFn: async (reportId: string) => {
      const response = await fetch(`/api/reports/custom/${reportId}/preview`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to preview report');
      return response.json();
    },
    onSuccess: (data) => {
      setPreviewData(data.data || []);
      toast({
        title: 'Success',
        description: 'Report preview generated',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to preview report',
        variant: 'destructive',
      });
    },
  });

  // Delete report mutation
  const deleteReport = useMutation({
    mutationFn: async (reportId: string) => {
      const response = await fetch(`/api/reports/custom/${reportId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to delete report');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/reports/custom'] });
      toast({
        title: 'Success',
        description: 'Report deleted successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete report',
        variant: 'destructive',
      });
    },
  });

  const getDataSourceIcon = (dataSource: string) => {
    switch (dataSource) {
      case 'devices':
        return <BarChart3 className="h-4 w-4" />;
      case 'customers':
        return <Users className="h-4 w-4" />;
      case 'tickets':
        return <FileText className="h-4 w-4" />;
      case 'deliveries':
        return <Calendar className="h-4 w-4" />;
      case 'combined':
        return <Globe className="h-4 w-4" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  const getDataSourceColor = (dataSource: string) => {
    switch (dataSource) {
      case 'devices':
        return 'bg-blue-100 text-blue-800';
      case 'customers':
        return 'bg-green-100 text-green-800';
      case 'tickets':
        return 'bg-yellow-100 text-yellow-800';
      case 'deliveries':
        return 'bg-purple-100 text-purple-800';
      case 'combined':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getExecutionStatus = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'running':
        return <Clock className="h-4 w-4 text-blue-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-500" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Enhanced Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200 shadow-sm">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg">
                <BarChart3 className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                  Custom Report Builder
                </h1>
                <p className="text-gray-600 mt-2 text-lg">Create, manage, and export custom reports with advanced formatting options</p>
              </div>
            </div>
            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
              <DialogTrigger asChild>
                <Button className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white border-0 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Report
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Create New Report</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Report Name</Label>
                <Input
                  id="name"
                  value={newReport.name}
                  onChange={(e) => setNewReport({ ...newReport, name: e.target.value })}
                  placeholder="Monthly Device Report"
                />
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={newReport.description}
                  onChange={(e) => setNewReport({ ...newReport, description: e.target.value })}
                  placeholder="Detailed report of device status and performance"
                />
              </div>
              <div>
                <Label htmlFor="dataSource">Data Source</Label>
                <Select value={newReport.dataSource} onValueChange={(value) => setNewReport({ ...newReport, dataSource: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="devices">Devices</SelectItem>
                    <SelectItem value="customers">Customers</SelectItem>
                    <SelectItem value="tickets">Agent Tickets</SelectItem>
                    <SelectItem value="deliveries">Deliveries</SelectItem>
                    <SelectItem value="combined">Combined Data</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="isPublic"
                  checked={newReport.isPublic}
                  onCheckedChange={(checked) => setNewReport({ ...newReport, isPublic: checked as boolean })}
                />
                <Label htmlFor="isPublic">Make report public</Label>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={() => createReport.mutate(newReport)}
                  disabled={createReport.isPending}
                >
                  Create & Configure
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <Tabs defaultValue="reports" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="reports">Reports</TabsTrigger>
          <TabsTrigger value="history">Execution History</TabsTrigger>
          <TabsTrigger value="templates">Templates</TabsTrigger>
        </TabsList>

        <TabsContent value="reports" className="space-y-6">
          {/* Report Overview */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Reports</p>
                    <p className="text-2xl font-bold">{reports.length}</p>
                  </div>
                  <FileText className="h-8 w-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Public Reports</p>
                    <p className="text-2xl font-bold text-green-600">
                      {reports.filter(r => r.isPublic).length}
                    </p>
                  </div>
                  <Share2 className="h-8 w-8 text-green-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Device Reports</p>
                    <p className="text-2xl font-bold text-blue-600">
                      {reports.filter(r => r.config.dataSource === 'devices').length}
                    </p>
                  </div>
                  <BarChart3 className="h-8 w-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Customer Reports</p>
                    <p className="text-2xl font-bold text-purple-600">
                      {reports.filter(r => r.config.dataSource === 'customers').length}
                    </p>
                  </div>
                  <Users className="h-8 w-8 text-purple-500" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Report List */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {reports.map((report) => (
              <Card key={report.id} className="hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {getDataSourceIcon(report.config.dataSource)}
                      <CardTitle className="text-lg">{report.name}</CardTitle>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={getDataSourceColor(report.config.dataSource)}>
                        {report.config.dataSource}
                      </Badge>
                      {report.isPublic && (
                        <Badge variant="outline">
                          <Globe className="h-3 w-3 mr-1" />
                          Public
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <p className="text-sm text-gray-600">{report.description}</p>
                    
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline">
                        {report.config.fields.filter(f => f.visible).length} fields
                      </Badge>
                      <Badge variant="outline">
                        {report.config.filters.length} filters
                      </Badge>
                      <Badge variant="outline">
                        {report.config.aggregations.length} aggregations
                      </Badge>
                    </div>
                    
                    <div className="flex justify-between items-center pt-3 border-t">
                      <div className="text-xs text-gray-500">
                        <p>By: {report.createdBy}</p>
                        <p>Updated: {format(new Date(report.updatedAt), 'MMM dd, yyyy')}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => previewReport.mutate(report.id)}
                          disabled={previewReport.isPending}
                        >
                          <Eye className="h-3 w-3" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => {
                            setSelectedReport(report);
                            setShowRunDialog(true);
                          }}
                        >
                          <Play className="h-3 w-3" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => {
                            if (confirm('Are you sure you want to delete this report?')) {
                              deleteReport.mutate(report.id);
                            }
                          }}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Report Preview */}
          {previewData.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Report Preview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        {previewData.length > 0 && Object.keys(previewData[0]).map((key) => (
                          <th key={key} className="text-left p-2 font-medium">{key}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {previewData.slice(0, 10).map((row, index) => (
                        <tr key={index} className="border-b">
                          {Object.values(row).map((value: any, i) => (
                            <td key={i} className="p-2">{String(value)}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {previewData.length > 10 && (
                    <p className="text-sm text-gray-500 mt-2">
                      Showing first 10 rows of {previewData.length} total rows
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="history" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Execution History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {executionHistory.map((execution: any, index: number) => (
                  <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      {getExecutionStatus(execution.status)}
                      <div>
                        <p className="font-medium">{execution.reportName}</p>
                        <p className="text-sm text-gray-500">
                          {format(new Date(execution.executedAt), 'MMM dd, yyyy HH:mm')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{execution.format}</Badge>
                      <Badge variant="outline">{execution.recordCount} records</Badge>
                      {execution.downloadUrl && (
                        <Button size="sm" variant="outline" asChild>
                          <a href={execution.downloadUrl} target="_blank" rel="noopener noreferrer">
                            <Download className="h-3 w-3" />
                          </a>
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="templates" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                name: 'Device Status Report',
                description: 'Comprehensive overview of all device statuses',
                dataSource: 'devices',
                fields: ['model', 'vendor', 'status', 'customerName', 'createdAt'],
              },
              {
                name: 'Customer Analytics',
                description: 'Customer behavior and device history analysis',
                dataSource: 'customers',
                fields: ['name', 'email', 'deviceCount', 'totalValue', 'lastActivity'],
              },
              {
                name: 'Ticket Performance',
                description: 'Agent ticket response times and resolution rates',
                dataSource: 'tickets',
                fields: ['subject', 'priority', 'status', 'createdAt', 'responseTime'],
              },
            ].map((template, index) => (
              <Card key={index}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    {getDataSourceIcon(template.dataSource)}
                    {template.name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 mb-4">{template.description}</p>
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Included Fields:</p>
                    <div className="flex flex-wrap gap-1">
                      {template.fields.map((field) => (
                        <Badge key={field} variant="outline" className="text-xs">
                          {field}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <Button 
                    className="w-full mt-4" 
                    variant="outline"
                    onClick={() => {
                      setNewReport({
                        name: template.name,
                        description: template.description,
                        dataSource: template.dataSource,
                        isPublic: false,
                      });
                      setShowCreateDialog(true);
                    }}
                  >
                    Use Template
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Run Report Dialog */}
      <Dialog open={showRunDialog} onOpenChange={setShowRunDialog}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Run Report</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="exportFormat">Export Format</Label>
              <Select value={exportFormat} onValueChange={(value: any) => setExportFormat(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="csv">CSV</SelectItem>
                  <SelectItem value="excel">Excel</SelectItem>
                  <SelectItem value="pdf">PDF</SelectItem>
                  <SelectItem value="json">JSON</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowRunDialog(false)}>
                Cancel
              </Button>
              <Button 
                onClick={() => {
                  if (selectedReport) {
                    runReport.mutate({ reportId: selectedReport.id, format: exportFormat });
                  }
                }}
                disabled={runReport.isPending}
              >
                <Download className="h-4 w-4 mr-2" />
                Generate Report
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}