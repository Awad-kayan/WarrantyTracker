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
      {/* Enhanced Header with Modern Design */}
      <div className="relative overflow-hidden bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 text-white">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="absolute inset-0 opacity-30">
          <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent"></div>
        </div>
        <div className="relative px-6 py-12">
          <div className="container mx-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-6">
                <div className="w-20 h-20 rounded-3xl bg-white/20 backdrop-blur-sm flex items-center justify-center shadow-2xl border border-white/20">
                  <BarChart3 className="w-10 h-10 text-white" />
                </div>
                <div>
                  <h1 className="text-5xl font-bold tracking-tight mb-2">
                    🚀 Custom Report Builder
                  </h1>
                  <p className="text-blue-100 text-xl font-medium">
                    Create, manage, and export custom reports with advanced formatting options
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-4">
                <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
                  <DialogTrigger asChild>
                    <Button className="bg-white/20 backdrop-blur-sm border border-white/30 text-white hover:bg-white/30 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 px-6 py-3">
                      <Plus className="h-5 w-5 mr-2" />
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
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <Tabs defaultValue="reports" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3 bg-white/80 backdrop-blur-sm border border-gray-200 rounded-xl shadow-lg p-1">
          <TabsTrigger value="reports" className="rounded-lg font-semibold transition-all duration-200 data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg">
            <FileText className="w-4 h-4 mr-2" />
            Reports
          </TabsTrigger>
          <TabsTrigger value="history" className="rounded-lg font-semibold transition-all duration-200 data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg">
            <Clock className="w-4 h-4 mr-2" />
            Execution History
          </TabsTrigger>
          <TabsTrigger value="templates" className="rounded-lg font-semibold transition-all duration-200 data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg">
            <Settings className="w-4 h-4 mr-2" />
            Templates
          </TabsTrigger>
        </TabsList>

        <TabsContent value="reports" className="space-y-6">
          {/* Enhanced Report Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="group border-0 cursor-pointer hover:shadow-xl hover:scale-105 transition-all duration-300 bg-gradient-to-br from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 shadow-lg hover:shadow-blue-200/50">
              <CardContent className="p-6 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-400/5 to-indigo-400/5"></div>
                <div className="absolute -top-4 -right-4 w-24 h-24 bg-gradient-to-br from-blue-200/20 to-indigo-200/20 rounded-full blur-xl group-hover:scale-150 transition-transform duration-500"></div>
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-600 shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                      <FileText className="w-7 h-7" />
                    </div>
                    <span className="text-4xl font-bold text-blue-900 group-hover:text-blue-700 transition-colors duration-300">
                      {reports.length}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-blue-800 mb-2">Total Reports</h3>
                  <p className="text-sm text-blue-700 leading-relaxed">All custom reports in the system</p>
                </div>
              </CardContent>
            </Card>

            <Card className="group border-0 cursor-pointer hover:shadow-xl hover:scale-105 transition-all duration-300 bg-gradient-to-br from-green-50 to-emerald-50 hover:from-green-100 hover:to-emerald-100 shadow-lg hover:shadow-green-200/50">
              <CardContent className="p-6 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-green-400/5 to-emerald-400/5"></div>
                <div className="absolute -top-4 -right-4 w-24 h-24 bg-gradient-to-br from-green-200/20 to-emerald-200/20 rounded-full blur-xl group-hover:scale-150 transition-transform duration-500"></div>
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-gradient-to-br from-green-100 to-emerald-100 text-green-600 shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                      <Share2 className="w-7 h-7" />
                    </div>
                    <span className="text-4xl font-bold text-green-900 group-hover:text-green-700 transition-colors duration-300">
                      {reports.filter(r => r.isPublic).length}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-green-800 mb-2">Public Reports</h3>
                  <p className="text-sm text-green-700 leading-relaxed">Shared reports available to all users</p>
                </div>
              </CardContent>
            </Card>

            <Card className="group border-0 cursor-pointer hover:shadow-xl hover:scale-105 transition-all duration-300 bg-gradient-to-br from-purple-50 to-violet-50 hover:from-purple-100 hover:to-violet-100 shadow-lg hover:shadow-purple-200/50">
              <CardContent className="p-6 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-purple-400/5 to-violet-400/5"></div>
                <div className="absolute -top-4 -right-4 w-24 h-24 bg-gradient-to-br from-purple-200/20 to-violet-200/20 rounded-full blur-xl group-hover:scale-150 transition-transform duration-500"></div>
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-gradient-to-br from-purple-100 to-violet-100 text-purple-600 shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                      <BarChart3 className="w-7 h-7" />
                    </div>
                    <span className="text-4xl font-bold text-purple-900 group-hover:text-purple-700 transition-colors duration-300">
                      {reports.filter(r => r.config.dataSource === 'devices').length}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-purple-800 mb-2">Device Reports</h3>
                  <p className="text-sm text-purple-700 leading-relaxed">Reports focused on device data</p>
                </div>
              </CardContent>
            </Card>

            <Card className="group border-0 cursor-pointer hover:shadow-xl hover:scale-105 transition-all duration-300 bg-gradient-to-br from-orange-50 to-amber-50 hover:from-orange-100 hover:to-amber-100 shadow-lg hover:shadow-orange-200/50">
              <CardContent className="p-6 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-orange-400/5 to-amber-400/5"></div>
                <div className="absolute -top-4 -right-4 w-24 h-24 bg-gradient-to-br from-orange-200/20 to-amber-200/20 rounded-full blur-xl group-hover:scale-150 transition-transform duration-500"></div>
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-gradient-to-br from-orange-100 to-amber-100 text-orange-600 shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                      <Users className="w-7 h-7" />
                    </div>
                    <span className="text-4xl font-bold text-orange-900 group-hover:text-orange-700 transition-colors duration-300">
                      {reports.filter(r => r.config.dataSource === 'customers').length}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-orange-800 mb-2">Customer Reports</h3>
                  <p className="text-sm text-orange-700 leading-relaxed">Reports focused on customer data</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Enhanced Report List */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {reports.map((report) => (
              <Card key={report.id} className="group border-0 hover:shadow-2xl transition-all duration-300 bg-white/80 backdrop-blur-sm shadow-lg hover:shadow-blue-500/20">
                <CardHeader className="pb-4 border-b border-gray-100">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center text-blue-600 shadow-md group-hover:scale-110 transition-transform duration-300">
                        {getDataSourceIcon(report.config.dataSource)}
                      </div>
                      <CardTitle className="text-lg font-bold text-gray-900 group-hover:text-blue-600 transition-colors duration-300">
                        {report.name}
                      </CardTitle>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={`${getDataSourceColor(report.config.dataSource)} shadow-sm`}>
                        {report.config.dataSource}
                      </Badge>
                      {report.isPublic && (
                        <Badge variant="outline" className="border-green-200 text-green-700 bg-green-50">
                          <Globe className="h-3 w-3 mr-1" />
                          Public
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="space-y-4">
                    <p className="text-sm text-gray-600 leading-relaxed">{report.description}</p>
                    
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                        {report.config.fields.filter(f => f.visible).length} fields
                      </Badge>
                      <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                        {report.config.filters.length} filters
                      </Badge>
                      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                        {report.config.aggregations.length} aggregations
                      </Badge>
                    </div>
                    
                    <div className="flex justify-between items-center pt-4 border-t border-gray-100">
                      <div className="text-xs text-gray-500 space-y-1">
                        <p className="flex items-center gap-1">
                          <span className="w-1.5 h-1.5 bg-blue-500 rounded-full"></span>
                          By: {report.createdBy}
                        </p>
                        <p className="flex items-center gap-1">
                          <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                          Updated: {format(new Date(report.updatedAt), 'MMM dd, yyyy')}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => previewReport.mutate(report.id)}
                          disabled={previewReport.isPending}
                          className="hover:bg-blue-50 hover:border-blue-200 hover:text-blue-700 transition-colors duration-200"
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
                          className="hover:bg-green-50 hover:border-green-200 hover:text-green-700 transition-colors duration-200"
                        >
                          <Play className="h-3 w-3" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          className="hover:bg-purple-50 hover:border-purple-200 hover:text-purple-700 transition-colors duration-200"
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
                          className="hover:bg-red-50 hover:border-red-200 hover:text-red-700 transition-colors duration-200"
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

          {/* Enhanced Report Preview */}
          {previewData.length > 0 && (
            <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
              <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b border-green-100">
                <CardTitle className="text-xl font-bold text-green-900 flex items-center gap-2">
                  <Eye className="w-5 h-5" />
                  Report Preview
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="overflow-x-auto bg-white rounded-xl shadow-inner border border-gray-100">
                  <table className="w-full text-sm">
                    <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                      <tr className="border-b border-gray-200">
                        {previewData.length > 0 && Object.keys(previewData[0]).map((key) => (
                          <th key={key} className="text-left p-4 font-semibold text-gray-700 uppercase text-xs tracking-wider">
                            {key}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {previewData.slice(0, 10).map((row, index) => (
                        <tr key={index} className="hover:bg-blue-50/50 transition-colors duration-200">
                          {Object.values(row).map((value: any, i) => (
                            <td key={i} className="p-4 text-gray-700 whitespace-nowrap">
                              {String(value)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {previewData.length > 10 && (
                    <div className="p-4 bg-gray-50 border-t border-gray-200">
                      <p className="text-sm text-gray-600 flex items-center gap-2">
                        <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                        Showing first 10 rows of {previewData.length} total rows
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="history" className="space-y-6">
          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-blue-100">
              <CardTitle className="text-xl font-bold text-blue-900 flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Execution History
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4">
                {executionHistory.map((execution: any, index: number) => (
                  <div key={index} className="group flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:shadow-md hover:border-blue-200 transition-all duration-200 bg-white/50">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                        {getExecutionStatus(execution.status)}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors duration-200">{execution.reportName}</p>
                        <p className="text-sm text-gray-500 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {format(new Date(execution.executedAt), 'MMM dd, yyyy HH:mm')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 shadow-sm">
                        {execution.format}
                      </Badge>
                      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 shadow-sm">
                        {execution.recordCount} records
                      </Badge>
                      {execution.downloadUrl && (
                        <Button size="sm" variant="outline" asChild className="hover:bg-blue-50 hover:border-blue-200 hover:text-blue-700 shadow-sm">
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
              <Card key={index} className="group border-0 hover:shadow-2xl transition-all duration-300 bg-white/80 backdrop-blur-sm shadow-lg hover:shadow-purple-500/20">
                <CardHeader className="pb-4 border-b border-gray-100">
                  <CardTitle className="text-lg font-bold text-gray-900 group-hover:text-purple-600 transition-colors duration-300 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-100 to-violet-100 flex items-center justify-center text-purple-600 shadow-md group-hover:scale-110 transition-transform duration-300">
                      {getDataSourceIcon(template.dataSource)}
                    </div>
                    {template.name}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4">
                  <p className="text-sm text-gray-600 mb-6 leading-relaxed">{template.description}</p>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
                      <p className="text-sm font-semibold text-purple-700">Included Fields:</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {template.fields.map((field) => (
                        <Badge key={field} variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-200 shadow-sm">
                          {field}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <Button 
                    className="w-full mt-6 bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-700 hover:to-violet-700 text-white border-0 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200" 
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
                    <Settings className="w-4 h-4 mr-2" />
                    Use Template
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Enhanced Run Report Dialog */}
      <Dialog open={showRunDialog} onOpenChange={setShowRunDialog}>
        <DialogContent className="sm:max-w-[500px] bg-white/95 backdrop-blur-sm border-0 shadow-2xl">
          <DialogHeader className="text-center pb-6">
            <DialogTitle className="text-2xl font-bold text-gray-900 flex items-center justify-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-green-100 to-emerald-100 flex items-center justify-center text-green-600 shadow-lg">
                <Play className="w-6 h-6" />
              </div>
              Generate Report
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <div className="space-y-3">
              <Label htmlFor="exportFormat" className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Export Format
              </Label>
              <Select value={exportFormat} onValueChange={(value: any) => setExportFormat(value)}>
                <SelectTrigger className="h-12 border-gray-200 bg-white/80 backdrop-blur-sm shadow-sm hover:shadow-md transition-all duration-200">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white/95 backdrop-blur-sm border-0 shadow-xl">
                  <SelectItem value="csv" className="cursor-pointer hover:bg-blue-50 transition-colors">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-green-600" />
                      CSV
                    </div>
                  </SelectItem>
                  <SelectItem value="excel" className="cursor-pointer hover:bg-blue-50 transition-colors">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-green-600" />
                      Excel
                    </div>
                  </SelectItem>
                  <SelectItem value="pdf" className="cursor-pointer hover:bg-blue-50 transition-colors">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-red-600" />
                      PDF
                    </div>
                  </SelectItem>
                  <SelectItem value="json" className="cursor-pointer hover:bg-blue-50 transition-colors">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-600" />
                      JSON
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
              <Button 
                variant="outline" 
                onClick={() => setShowRunDialog(false)}
                className="px-6 py-3 hover:bg-gray-50 transition-colors duration-200"
              >
                Cancel
              </Button>
              <Button 
                onClick={() => {
                  if (selectedReport) {
                    runReport.mutate({ reportId: selectedReport.id, format: exportFormat });
                  }
                }}
                disabled={runReport.isPending}
                className="px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white border-0 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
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