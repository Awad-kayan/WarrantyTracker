import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  BarChart3, 
  PieChart, 
  TrendingUp, 
  Download,
  Calendar,
  Clock,
  Users,
  Package,
  Building2,
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw
} from "lucide-react";
import { format } from "date-fns";

interface ReportParams {
  dateFrom: string;
  dateTo: string;
  reportType: string;
  vendorId?: string;
  status?: string;
  format: 'csv' | 'pdf' | 'excel';
}

interface PerformanceMetrics {
  totalDevices: number;
  avgProcessingTime: number;
  devicesByStatus: Array<{ status: string; count: number; percentage: number }>;
  devicesByVendor: Array<{ vendorName: string; count: number; avgTime: number }>;
  monthlyTrends: Array<{ month: string; received: number; delivered: number }>;
  customerSatisfaction: {
    avgRating: number;
    totalRatings: number;
    distribution: Array<{ rating: number; count: number }>;
  };
  topIssues: Array<{ issue: string; count: number; avgResolutionTime: number }>;
}

export function AdvancedReports() {
  const [reportParams, setReportParams] = useState<ReportParams>({
    dateFrom: format(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
    dateTo: format(new Date(), 'yyyy-MM-dd'),
    reportType: 'performance',
    format: 'csv'
  });

  const { toast } = useToast();

  // Fetch performance metrics
  const { data: metrics, isLoading: metricsLoading, refetch: refetchMetrics } = useQuery<PerformanceMetrics>({
    queryKey: ["/api/reports/performance", reportParams.dateFrom, reportParams.dateTo],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/reports/performance?dateFrom=${reportParams.dateFrom}&dateTo=${reportParams.dateTo}`);
      return response;
    },
  });

  // Fetch vendors for filter
  const { data: vendors } = useQuery({
    queryKey: ["/api/vendors"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/vendors");
      return response;
    },
  });

  const handleGenerateReport = async () => {
    try {
      const queryParams = new URLSearchParams({
        ...reportParams,
        vendorId: reportParams.vendorId || '',
        status: reportParams.status || ''
      }).toString();

      const response = await apiRequest("GET", `/api/reports/generate?${queryParams}`);
      
      if (reportParams.format === 'csv') {
        // Download CSV
        const blob = new Blob([response.data], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `report_${reportParams.reportType}_${reportParams.dateFrom}_${reportParams.dateTo}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
      }

      toast({
        title: "Report Generated",
        description: `${reportParams.reportType} report has been generated successfully.`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to generate report",
        variant: "destructive",
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'delivered_to_customer': return 'bg-green-500';
      case 'received_from_vendor': return 'bg-blue-500';
      case 'sent_to_vendor': return 'bg-yellow-500';
      case 'received_from_customer': return 'bg-orange-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'delivered_to_customer': return 'Delivered';
      case 'received_from_vendor': return 'Received from Vendor';
      case 'sent_to_vendor': return 'Sent to Vendor';
      case 'received_from_customer': return 'Received';
      default: return status;
    }
  };

  if (metricsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading performance analytics...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Advanced Reports & Analytics</h1>
          <p className="text-gray-600">Comprehensive performance metrics and custom reports</p>
        </div>
        <Button onClick={() => refetchMetrics()} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh Data
        </Button>
      </div>

      {/* Report Generation Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Download className="h-5 w-5" />
            <span>Custom Report Generator</span>
          </CardTitle>
          <CardDescription>
            Generate detailed reports with custom filters and date ranges
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date-from">From Date</Label>
              <Input
                id="date-from"
                type="date"
                value={reportParams.dateFrom}
                onChange={(e) => setReportParams(prev => ({ ...prev, dateFrom: e.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="date-to">To Date</Label>
              <Input
                id="date-to"
                type="date"
                value={reportParams.dateTo}
                onChange={(e) => setReportParams(prev => ({ ...prev, dateTo: e.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <Label>Report Type</Label>
              <Select 
                value={reportParams.reportType} 
                onValueChange={(value) => setReportParams(prev => ({ ...prev, reportType: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="performance">Performance Summary</SelectItem>
                  <SelectItem value="vendor">Vendor Analysis</SelectItem>
                  <SelectItem value="customer">Customer Report</SelectItem>
                  <SelectItem value="timetracking">Time Tracking</SelectItem>
                  <SelectItem value="financial">Financial Summary</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Vendor Filter</Label>
              <Select 
                value={reportParams.vendorId || ''} 
                onValueChange={(value) => setReportParams(prev => ({ ...prev, vendorId: value || undefined }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Vendors" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Vendors</SelectItem>
                  {Array.isArray(vendors) && vendors.map((vendor: any) => (
                    <SelectItem key={vendor.id} value={vendor.id.toString()}>
                      {vendor.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Status Filter</Label>
              <Select 
                value={reportParams.status || ''} 
                onValueChange={(value) => setReportParams(prev => ({ ...prev, status: value || undefined }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Statuses</SelectItem>
                  <SelectItem value="received_from_customer">Received</SelectItem>
                  <SelectItem value="sent_to_vendor">Sent to Vendor</SelectItem>
                  <SelectItem value="received_from_vendor">Received from Vendor</SelectItem>
                  <SelectItem value="delivered_to_customer">Delivered</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Export Format</Label>
              <Select 
                value={reportParams.format} 
                onValueChange={(value: 'csv' | 'pdf' | 'excel') => setReportParams(prev => ({ ...prev, format: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="csv">CSV File</SelectItem>
                  <SelectItem value="excel">Excel File</SelectItem>
                  <SelectItem value="pdf">PDF Document</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <Button onClick={handleGenerateReport}>
              <Download className="h-4 w-4 mr-2" />
              Generate Report
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Performance Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Package className="h-4 w-4 text-blue-500" />
              <div>
                <p className="text-sm font-medium">Total Devices</p>
                <p className="text-2xl font-bold">{metrics?.totalDevices || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4 text-green-500" />
              <div>
                <p className="text-sm font-medium">Avg Processing Time</p>
                <p className="text-2xl font-bold">{metrics?.avgProcessingTime || 0} days</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Users className="h-4 w-4 text-orange-500" />
              <div>
                <p className="text-sm font-medium">Customer Rating</p>
                <p className="text-2xl font-bold">{metrics?.customerSatisfaction?.avgRating?.toFixed(1) || 'N/A'}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <TrendingUp className="h-4 w-4 text-purple-500" />
              <div>
                <p className="text-sm font-medium">Completion Rate</p>
                <p className="text-2xl font-bold">
                  {metrics?.devicesByStatus ? 
                    Math.round((metrics.devicesByStatus.find(s => s.status === 'delivered_to_customer')?.percentage || 0)) + '%'
                    : 'N/A'
                  }
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Device Status Distribution */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <PieChart className="h-5 w-5" />
            <span>Device Status Distribution</span>
          </CardTitle>
          <CardDescription>
            Current distribution of devices across different status stages
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              {metrics?.devicesByStatus?.map((statusItem, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className={`w-4 h-4 rounded-full ${getStatusColor(statusItem.status)}`}></div>
                    <span className="font-medium">{getStatusLabel(statusItem.status)}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant="secondary">{statusItem.count} devices</Badge>
                    <span className="text-sm text-gray-500">{statusItem.percentage}%</span>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-medium mb-3">Status Summary</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>In Progress:</span>
                  <span className="font-medium">
                    {metrics?.devicesByStatus?.filter(s => s.status !== 'delivered_to_customer')
                      .reduce((sum, item) => sum + item.count, 0) || 0} devices
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Completed:</span>
                  <span className="font-medium text-green-600">
                    {metrics?.devicesByStatus?.find(s => s.status === 'delivered_to_customer')?.count || 0} devices
                  </span>
                </div>
                <Separator />
                <div className="flex justify-between font-medium">
                  <span>Total:</span>
                  <span>{metrics?.totalDevices || 0} devices</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Vendor Performance */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Building2 className="h-5 w-5" />
            <span>Vendor Performance Analysis</span>
          </CardTitle>
          <CardDescription>
            Performance metrics and processing times by vendor
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {metrics?.devicesByVendor?.map((vendor, index) => (
              <div key={index} className="p-4 border rounded-lg">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-medium">{vendor.vendorName}</h4>
                  <Badge variant="outline">{vendor.count} devices</Badge>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Average Processing Time:</span>
                    <div className="font-medium">{vendor.avgTime} days</div>
                  </div>
                  <div>
                    <span className="text-gray-500">Performance Rating:</span>
                    <div className="font-medium">
                      {vendor.avgTime <= 7 ? (
                        <span className="text-green-600 flex items-center">
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Excellent
                        </span>
                      ) : vendor.avgTime <= 14 ? (
                        <span className="text-yellow-600 flex items-center">
                          <AlertTriangle className="h-4 w-4 mr-1" />
                          Good
                        </span>
                      ) : (
                        <span className="text-red-600 flex items-center">
                          <XCircle className="h-4 w-4 mr-1" />
                          Needs Improvement
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Monthly Trends */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <BarChart3 className="h-5 w-5" />
            <span>Monthly Trends</span>
          </CardTitle>
          <CardDescription>
            Device intake and delivery trends over time
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {metrics?.monthlyTrends?.map((month, index) => (
              <div key={index} className="p-4 border rounded-lg">
                <div className="flex justify-between items-center mb-2">
                  <h4 className="font-medium">{month.month}</h4>
                  <div className="flex space-x-4 text-sm">
                    <Badge variant="outline">
                      <Package className="h-3 w-3 mr-1" />
                      {month.received} received
                    </Badge>
                    <Badge variant="outline">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      {month.delivered} delivered
                    </Badge>
                  </div>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full" 
                    style={{ width: `${month.received > 0 ? (month.delivered / month.received) * 100 : 0}%` }}
                  ></div>
                </div>
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>Completion Rate</span>
                  <span>{month.received > 0 ? Math.round((month.delivered / month.received) * 100) : 0}%</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default AdvancedReports;