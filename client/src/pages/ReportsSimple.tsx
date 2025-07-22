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

export function ReportsSimple() {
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
      try {
        const response = await apiRequest("GET", `/api/reports/performance?dateFrom=${reportParams.dateFrom}&dateTo=${reportParams.dateTo}`);
        return await response.json();
      } catch (error) {
        console.error("Performance metrics error:", error);
        return {
          totalDevices: 0,
          avgProcessingTime: 0,
          devicesByStatus: [],
          devicesByVendor: [],
          monthlyTrends: [],
          customerSatisfaction: { avgRating: 0, totalRatings: 0, distribution: [] },
          topIssues: []
        };
      }
    },
  });

  // Fetch vendors for filter
  const { data: vendors } = useQuery({
    queryKey: ["/api/vendors"],
    queryFn: async () => {
      try {
        const response = await apiRequest("GET", "/api/vendors");
        return await response.json();
      } catch (error) {
        console.error("Vendors error:", error);
        return [];
      }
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
        const blob = new Blob([response], { type: 'text/csv' });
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
      {/* Header with Gradient Background */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 p-8 text-white shadow-2xl">
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-12 -translate-x-12"></div>
        
        <div className="relative z-10 flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold tracking-tight mb-2 bg-gradient-to-r from-white to-emerald-100 bg-clip-text text-transparent">
              Reports & Analytics
            </h1>
            <p className="text-emerald-100 text-lg">
              Performance metrics and custom reports with advanced filtering
            </p>
          </div>
          <Button 
            onClick={() => refetchMetrics()} 
            className="bg-white/20 backdrop-blur-sm border-white/30 text-white hover:bg-white/30 transition-all"
            size="sm"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh Data
          </Button>
        </div>
      </div>

      {/* Report Generation Section */}
      <Card className="relative overflow-hidden bg-gradient-to-br from-blue-50 to-blue-100 border-0 shadow-xl hover:shadow-2xl transition-all duration-300">
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500"></div>
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center space-x-3">
            <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg shadow-lg">
              <Download className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Custom Report Generator</span>
          </CardTitle>
          <CardDescription className="text-gray-600 ml-11">
            Generate detailed reports with custom filters and date ranges
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-2">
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
                value={reportParams.vendorId || 'all_vendors'} 
                onValueChange={(value) => setReportParams(prev => ({ ...prev, vendorId: value === 'all_vendors' ? undefined : value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Vendors" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all_vendors">All Vendors</SelectItem>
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
                value={reportParams.status || 'all_statuses'} 
                onValueChange={(value) => setReportParams(prev => ({ ...prev, status: value === 'all_statuses' ? undefined : value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all_statuses">All Statuses</SelectItem>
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

          <div className="mt-6 flex justify-end">
            <Button 
              onClick={handleGenerateReport}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg hover:shadow-xl transition-all duration-300"
            >
              <Download className="h-4 w-4 mr-2" />
              Generate Report
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Performance Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="relative overflow-hidden bg-gradient-to-br from-blue-50 to-blue-100 border-0 shadow-lg hover:shadow-xl transition-all duration-300">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-blue-600"></div>
          <CardContent className="p-6">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg">
                <Package className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Total Devices</p>
                <p className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-blue-700 bg-clip-text text-transparent">{metrics?.totalDevices || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="relative overflow-hidden bg-gradient-to-br from-emerald-50 to-emerald-100 border-0 shadow-lg hover:shadow-xl transition-all duration-300">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 to-emerald-600"></div>
          <CardContent className="p-6">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl shadow-lg">
                <Clock className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Avg Processing Time</p>
                <p className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-emerald-700 bg-clip-text text-transparent">{metrics?.avgProcessingTime || 0} days</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="relative overflow-hidden bg-gradient-to-br from-amber-50 to-amber-100 border-0 shadow-lg hover:shadow-xl transition-all duration-300">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-amber-500 to-amber-600"></div>
          <CardContent className="p-6">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-gradient-to-br from-amber-500 to-amber-600 rounded-xl shadow-lg">
                <Users className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Customer Rating</p>
                <p className="text-3xl font-bold bg-gradient-to-r from-amber-600 to-amber-700 bg-clip-text text-transparent">{metrics?.customerSatisfaction?.avgRating?.toFixed(1) || 'N/A'}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="relative overflow-hidden bg-gradient-to-br from-purple-50 to-purple-100 border-0 shadow-lg hover:shadow-xl transition-all duration-300">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-500 to-purple-600"></div>
          <CardContent className="p-6">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg">
                <TrendingUp className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Completion Rate</p>
                <p className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-purple-700 bg-clip-text text-transparent">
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
      <Card className="relative overflow-hidden bg-gradient-to-br from-rose-50 to-rose-100 border-0 shadow-xl hover:shadow-2xl transition-all duration-300">
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-rose-500 via-pink-500 to-fuchsia-500"></div>
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center space-x-3">
            <div className="p-2 bg-gradient-to-br from-rose-500 to-pink-600 rounded-lg shadow-lg">
              <PieChart className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-rose-600 to-pink-600 bg-clip-text text-transparent">Device Status Distribution</span>
          </CardTitle>
          <CardDescription className="text-gray-600 ml-11">
            Current distribution of devices across different status stages
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-2">
          <div className="space-y-4">
            {metrics?.devicesByStatus?.map((statusItem, index) => (
              <div key={index} className="flex items-center justify-between p-4 bg-white/60 backdrop-blur-sm border border-rose-200 rounded-xl shadow-sm hover:shadow-md transition-all duration-200">
                <div className="flex items-center space-x-3">
                  <div className={`w-5 h-5 rounded-full ${getStatusColor(statusItem.status)} shadow-lg`}></div>
                  <span className="font-semibold text-rose-800">{getStatusLabel(statusItem.status)}</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Badge className="bg-gradient-to-r from-rose-500 to-pink-600 text-white">{statusItem.count} devices</Badge>
                  <span className="text-lg font-bold text-rose-700">{statusItem.percentage}%</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Vendor Performance */}
      <Card className="relative overflow-hidden bg-gradient-to-br from-indigo-50 to-indigo-100 border-0 shadow-xl hover:shadow-2xl transition-all duration-300">
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center space-x-3">
            <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg shadow-lg">
              <Building2 className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">Vendor Performance Analysis</span>
          </CardTitle>
          <CardDescription className="text-gray-600 ml-11">
            Performance metrics and processing times by vendor
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-2">
          <div className="space-y-4">
            {metrics?.devicesByVendor?.map((vendor, index) => (
              <div key={index} className="p-4 bg-white/60 backdrop-blur-sm border border-indigo-200 rounded-xl shadow-sm hover:shadow-md transition-all duration-200">
                <div className="flex justify-between items-start mb-3">
                  <h4 className="font-semibold text-indigo-800">{vendor.vendorName}</h4>
                  <Badge className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white">{vendor.count} devices</Badge>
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
    </div>
  );
}

export default ReportsSimple;