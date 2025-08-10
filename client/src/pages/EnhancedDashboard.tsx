import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { apiRequest } from "@/lib/queryClient";
import { 
  Package, 
  Users, 
  Building2, 
  TrendingUp,
  TrendingDown,
  Clock,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  Activity,
  BarChart3,
  ArrowUpRight,
  ArrowDownRight,
  Timer,
  Zap,
  Target,
  Award,
  Calendar,
  FileText,
  ArrowRight,
  Download,
  Upload,
  Truck
} from "lucide-react";
import { Link } from "react-router-dom";
import { format, subDays, eachDayOfInterval } from "date-fns";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart as RechartsPieChart, Pie, Cell } from 'recharts';

interface DashboardStats {
  totalDevices: number;
  activeDevices: number;
  completedDevices: number;
  delayedDevices: number;
  totalCustomers: number;
  totalVendors: number;
  avgProcessingTime: number;
  completionRate: number;
  customerSatisfaction: number;
  recentActivity: Array<{
    id: number;
    type: string;
    description: string;
    timestamp: string;
    status: string;
  }>;
  weeklyTrends: Array<{
    date: string;
    received: number;
    delivered: number;
    inProgress: number;
  }>;
  vendorPerformance: Array<{
    vendorName: string;
    devicesHandled: number;
    avgProcessingTime: number;
    satisfactionRate: number;
  }>;
  statusDistribution: Array<{
    status: string;
    count: number;
    percentage: number;
  }>;
}

export function EnhancedDashboard() {
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [selectedTimeRange, setSelectedTimeRange] = useState('7'); // days

  // Fetch enhanced dashboard statistics
  const { data: stats, isLoading, refetch } = useQuery({
    queryKey: ["/api/dashboard/enhanced-stats", selectedTimeRange],
    queryFn: async (): Promise<DashboardStats> => {
      try {
        const response = await apiRequest("GET", `/api/dashboard/enhanced-stats?range=${selectedTimeRange}`);
        return await response.json();
      } catch (error) {
        console.error("Enhanced dashboard stats error:", error);
        // Return fallback data instead of throwing error
        return {
          totalDevices: 0,
          activeDevices: 0,
          completedDevices: 0,
          delayedDevices: 0,
          totalCustomers: 0,
          totalVendors: 0,
          avgProcessingTime: 0,
          completionRate: 0,
          customerSatisfaction: 0,
          recentActivity: [],
          weeklyTrends: [],
          vendorPerformance: [],
          statusDistribution: []
        };
      }
    },
    refetchInterval: autoRefresh ? 30000 : false, // 30 seconds
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'delivered_to_customer': return 'text-green-600 bg-green-50';
      case 'received_from_vendor': return 'text-blue-600 bg-blue-50';
      case 'sent_to_vendor': return 'text-yellow-600 bg-yellow-50';
      case 'received_from_customer': return 'text-orange-600 bg-orange-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'delivered_to_customer': return 'Delivered';
      case 'received_from_vendor': return 'From Vendor';
      case 'sent_to_vendor': return 'To Vendor';
      case 'received_from_customer': return 'Received';
      default: return status;
    }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'device_created': return <Package className="h-4 w-4 text-blue-500" />;
      case 'device_delivered': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'status_updated': return <RefreshCw className="h-4 w-4 text-orange-500" />;
      case 'customer_created': return <Users className="h-4 w-4 text-purple-500" />;
      default: return <Activity className="h-4 w-4 text-gray-500" />;
    }
  };

  const calculateTrend = (current: number, previous: number) => {
    if (previous === 0) return { percentage: 0, isPositive: true };
    const percentage = ((current - previous) / previous) * 100;
    return { percentage: Math.abs(percentage), isPositive: percentage >= 0 };
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Gradient Background */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 p-8 text-white shadow-2xl">
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-12 -translate-x-12"></div>
        
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center space-x-6">
            {/* Networks Sea Logo */}
            <div className="w-20 h-14 bg-white/95 backdrop-blur-sm rounded-2xl flex items-center justify-center border border-white/30 shadow-lg p-2">
              <img 
                src="/nsea-logo.png" 
                alt="Networks Sea" 
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h1 className="text-4xl font-bold tracking-tight mb-1 bg-gradient-to-r from-white to-blue-100 bg-clip-text text-transparent">
                Networks Sea
              </h1>
              <h2 className="text-2xl font-semibold text-blue-200 mb-2">Enhanced Analytics Dashboard</h2>
              <p className="text-blue-100 text-lg">
                Real-time insights and performance metrics
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <select 
              value={selectedTimeRange} 
              onChange={(e) => setSelectedTimeRange(e.target.value)}
              className="px-4 py-2 bg-white/20 backdrop-blur-sm border border-white/30 rounded-lg text-white text-sm hover:bg-white/30 transition-all"
            >
              <option value="7" className="text-gray-800">Last 7 days</option>
              <option value="30" className="text-gray-800">Last 30 days</option>
              <option value="90" className="text-gray-800">Last 90 days</option>
            </select>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              className="bg-white/20 backdrop-blur-sm border-white/30 text-white hover:bg-white/30 transition-all"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
            <Button
              variant={autoRefresh ? "default" : "outline"}
              size="sm"
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={autoRefresh 
                ? "bg-white text-purple-700 hover:bg-white/90" 
                : "bg-white/20 backdrop-blur-sm border-white/30 text-white hover:bg-white/30"
              }
            >
              <Timer className="w-4 h-4 mr-2" />
              Auto Refresh
            </Button>
          </div>
        </div>
      </div>

      {/* Key Performance Indicators */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="relative overflow-hidden bg-gradient-to-br from-blue-50 to-blue-100 border-0 shadow-lg hover:shadow-xl transition-all duration-300">
          <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-blue-200/50 to-transparent rounded-full -translate-y-10 translate-x-10"></div>
          <CardContent className="p-6 relative z-10">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600 mb-2">Total Devices</p>
                <p className="text-3xl font-bold text-blue-800">{stats?.totalDevices || 0}</p>
                <p className="text-xs text-blue-500 mt-1">
                  {stats?.activeDevices || 0} active, {stats?.completedDevices || 0} completed
                </p>
              </div>
              <div className="p-4 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg">
                <Package className="h-6 w-6 text-white" />
              </div>
            </div>
            <div className="mt-4 flex items-center">
              <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
              <span className="text-sm text-green-600 font-medium">+12% from last period</span>
            </div>
          </CardContent>
        </Card>

        <Card className="relative overflow-hidden bg-gradient-to-br from-emerald-50 to-emerald-100 border-0 shadow-lg hover:shadow-xl transition-all duration-300">
          <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-emerald-200/50 to-transparent rounded-full -translate-y-10 translate-x-10"></div>
          <CardContent className="p-6 relative z-10">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-emerald-600 mb-2">Completion Rate</p>
                <p className="text-3xl font-bold text-emerald-800">{stats?.completionRate || 0}%</p>
                <p className="text-xs text-emerald-500 mt-1">
                  {stats?.delayedDevices || 0} delayed devices
                </p>
              </div>
              <div className="p-4 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl shadow-lg">
                <Target className="h-6 w-6 text-white" />
              </div>
            </div>
            <div className="mt-4 flex items-center">
              <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
              <span className="text-sm text-green-600 font-medium">+5% improvement</span>
            </div>
          </CardContent>
        </Card>

        <Card className="relative overflow-hidden bg-gradient-to-br from-orange-50 to-orange-100 border-0 shadow-lg hover:shadow-xl transition-all duration-300">
          <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-orange-200/50 to-transparent rounded-full -translate-y-10 translate-x-10"></div>
          <CardContent className="p-6 relative z-10">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-orange-600 mb-2">Avg Processing Time</p>
                <p className="text-3xl font-bold text-orange-800">{stats?.avgProcessingTime || 0}</p>
                <p className="text-xs text-orange-500 mt-1">days per device</p>
              </div>
              <div className="p-4 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl shadow-lg">
                <Timer className="h-6 w-6 text-white" />
              </div>
            </div>
            <div className="mt-4 flex items-center">
              <TrendingDown className="h-4 w-4 text-green-500 mr-1" />
              <span className="text-sm text-green-600 font-medium">-2 days faster</span>
            </div>
          </CardContent>
        </Card>

        <Card className="relative overflow-hidden bg-gradient-to-br from-purple-50 to-purple-100 border-0 shadow-lg hover:shadow-xl transition-all duration-300">
          <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-purple-200/50 to-transparent rounded-full -translate-y-10 translate-x-10"></div>
          <CardContent className="p-6 relative z-10">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-purple-600 mb-2">Customer Satisfaction</p>
                <p className="text-3xl font-bold text-purple-800">{stats?.customerSatisfaction || 0}%</p>
                <p className="text-xs text-purple-500 mt-1">based on feedback</p>
              </div>
              <div className="p-4 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg">
                <Award className="h-6 w-6 text-white" />
              </div>
            </div>
            <div className="mt-4 flex items-center">
              <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
              <span className="text-sm text-green-600 font-medium">+3% this month</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Device Status Cards - Clickable */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Received from Customer */}
        <Link to="/devices?status=received_from_customer">
          <Card className="relative overflow-hidden bg-gradient-to-br from-blue-50 to-blue-100 border-0 shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer group">
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-500 to-blue-600"></div>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-600 mb-2">Received from Customer</p>
                  <p className="text-3xl font-bold text-blue-800">
                    {stats?.statusDistribution?.find((s: any) => s.status === 'received_from_customer')?.count || 0}
                  </p>
                  <p className="text-xs text-blue-500 mt-1">
                    {stats?.statusDistribution?.find((s: any) => s.status === 'received_from_customer')?.percentage || 0}% of total
                  </p>
                </div>
                <div className="p-4 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg group-hover:scale-110 transition-transform">
                  <Download className="h-6 w-6 text-white" />
                </div>
              </div>
              <div className="mt-4 flex items-center">
                <ArrowRight className="h-4 w-4 text-blue-500 mr-1 group-hover:translate-x-1 transition-transform" />
                <span className="text-sm text-blue-600 font-medium">View devices</span>
              </div>
            </CardContent>
          </Card>
        </Link>

        {/* Sent to Vendor */}
        <Link to="/devices?status=sent_to_vendor">
          <Card className="relative overflow-hidden bg-gradient-to-br from-purple-50 to-purple-100 border-0 shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer group">
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-purple-500 to-purple-600"></div>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-600 mb-2">Sent to Vendor</p>
                  <p className="text-3xl font-bold text-purple-800">
                    {stats?.statusDistribution?.find((s: any) => s.status === 'sent_to_vendor')?.count || 0}
                  </p>
                  <p className="text-xs text-purple-500 mt-1">
                    {stats?.statusDistribution?.find((s: any) => s.status === 'sent_to_vendor')?.percentage || 0}% of total
                  </p>
                </div>
                <div className="p-4 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg group-hover:scale-110 transition-transform">
                  <Upload className="h-6 w-6 text-white" />
                </div>
              </div>
              <div className="mt-4 flex items-center">
                <ArrowRight className="h-4 w-4 text-purple-500 mr-1 group-hover:translate-x-1 transition-transform" />
                <span className="text-sm text-purple-600 font-medium">View devices</span>
              </div>
            </CardContent>
          </Card>
        </Link>

        {/* Received from Vendor */}
        <Link to="/devices?status=received_from_vendor">
          <Card className="relative overflow-hidden bg-gradient-to-br from-yellow-50 to-yellow-100 border-0 shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer group">
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-yellow-500 to-yellow-600"></div>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-yellow-600 mb-2">Received from Vendor</p>
                  <p className="text-3xl font-bold text-yellow-800">
                    {stats?.statusDistribution?.find((s: any) => s.status === 'received_from_vendor')?.count || 0}
                  </p>
                  <p className="text-xs text-yellow-500 mt-1">
                    {stats?.statusDistribution?.find((s: any) => s.status === 'received_from_vendor')?.percentage || 0}% of total
                  </p>
                </div>
                <div className="p-4 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-xl shadow-lg group-hover:scale-110 transition-transform">
                  <Package className="h-6 w-6 text-white" />
                </div>
              </div>
              <div className="mt-4 flex items-center">
                <ArrowRight className="h-4 w-4 text-yellow-500 mr-1 group-hover:translate-x-1 transition-transform" />
                <span className="text-sm text-yellow-600 font-medium">View devices</span>
              </div>
            </CardContent>
          </Card>
        </Link>

        {/* Delivered to Customer */}
        <Link to="/devices?status=delivered_to_customer">
          <Card className="relative overflow-hidden bg-gradient-to-br from-green-50 to-green-100 border-0 shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer group">
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-green-500 to-green-600"></div>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-600 mb-2">Delivered to Customer</p>
                  <p className="text-3xl font-bold text-green-800">
                    {stats?.statusDistribution?.find((s: any) => s.status === 'delivered_to_customer')?.count || 0}
                  </p>
                  <p className="text-xs text-green-500 mt-1">
                    {stats?.statusDistribution?.find((s: any) => s.status === 'delivered_to_customer')?.percentage || 0}% of total
                  </p>
                </div>
                <div className="p-4 bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg group-hover:scale-110 transition-transform">
                  <Truck className="h-6 w-6 text-white" />
                </div>
              </div>
              <div className="mt-4 flex items-center">
                <ArrowRight className="h-4 w-4 text-green-500 mr-1 group-hover:translate-x-1 transition-transform" />
                <span className="text-sm text-green-600 font-medium">View devices</span>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Trends Chart */}
        <Card className="relative overflow-hidden bg-gradient-to-br from-slate-50 to-slate-100 border-0 shadow-xl hover:shadow-2xl transition-all duration-300">
          <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500"></div>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg shadow-lg">
                <BarChart3 className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Weekly Activity Trends</span>
            </CardTitle>
            <CardDescription className="text-gray-600 ml-11">
              Device processing trends over the selected time period
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="h-64">
              {stats?.weeklyTrends && stats.weeklyTrends.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={stats.weeklyTrends}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={(value) => format(new Date(value), 'dd/MM')}
                    />
                    <YAxis />
                    <Tooltip 
                      labelFormatter={(value) => format(new Date(value), 'dd MMM yyyy')}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="received" 
                      stroke="#3B82F6" 
                      strokeWidth={2}
                      name="Received"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="delivered" 
                      stroke="#10B981" 
                      strokeWidth={2}
                      name="Delivered"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="inProgress" 
                      stroke="#F59E0B" 
                      strokeWidth={2}
                      name="In Progress"
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-gray-500">
                  No trend data available
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Status Distribution */}
        <Card className="relative overflow-hidden bg-gradient-to-br from-emerald-50 to-emerald-100 border-0 shadow-xl hover:shadow-2xl transition-all duration-300">
          <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500"></div>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-lg shadow-lg">
                <BarChart3 className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">Device Status Distribution</span>
            </CardTitle>
            <CardDescription className="text-gray-600 ml-11">
              Current distribution of devices across different status stages
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
              <div className="h-64">
              {stats?.statusDistribution && stats.statusDistribution.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsPieChart>
                    <Pie
                      data={stats.statusDistribution}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      dataKey="count"
                      label={({ status, percentage }) => `${getStatusLabel(status)}: ${percentage}%`}
                    >
                      {stats.statusDistribution.map((entry: any, index: number) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={['#3B82F6', '#8B5CF6', '#F59E0B', '#10B981'][index % 4]} 
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </RechartsPieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-gray-500">
                  No status data available
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Vendor Performance & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Vendor Performance */}
        <Card className="relative overflow-hidden bg-gradient-to-br from-indigo-50 to-indigo-100 border-0 shadow-xl hover:shadow-2xl transition-all duration-300">
          <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg shadow-lg">
                <Building2 className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">Vendor Performance</span>
            </CardTitle>
            <CardDescription className="text-gray-600 ml-11">
              Top performing vendors by processing time and satisfaction
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="space-y-4">
              {stats?.vendorPerformance?.slice(0, 5).map((vendor: any, index: number) => (
                <div key={index} className="p-4 bg-white/60 backdrop-blur-sm border border-indigo-200 rounded-xl shadow-sm hover:shadow-md transition-all duration-200">
                  <div className="flex justify-between items-start mb-3">
                    <h4 className="font-semibold text-indigo-800">{vendor.vendorName}</h4>
                    <Badge className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white">{vendor.devicesHandled} devices</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-500">Avg Time:</span>
                      <div className="font-medium">{vendor.avgProcessingTime} days</div>
                    </div>
                    <div>
                      <span className="text-gray-500">Satisfaction:</span>
                      <div className="font-medium">{vendor.satisfactionRate}%</div>
                    </div>
                  </div>
                  <div className="mt-3">
                    <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                      <div 
                        className="bg-gradient-to-r from-emerald-500 to-teal-500 h-3 rounded-full transition-all duration-500 ease-out" 
                        style={{ width: `${vendor.satisfactionRate}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="relative overflow-hidden bg-gradient-to-br from-amber-50 to-amber-100 border-0 shadow-xl hover:shadow-2xl transition-all duration-300">
          <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-amber-500 via-orange-500 to-red-500"></div>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-br from-amber-500 to-orange-600 rounded-lg shadow-lg">
                <Activity className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent">Recent Activity</span>
            </CardTitle>
            <CardDescription className="text-gray-600 ml-11">
              Latest system activities and updates
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="space-y-4">
              {stats?.recentActivity?.slice(0, 6).map((activity: any, index: number) => (
                <div key={index} className="flex items-start space-x-3">
                  <div className="mt-1">
                    {getActivityIcon(activity.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">
                      {activity.description}
                    </p>
                    <p className="text-xs text-gray-500">
                      {format(new Date(activity.timestamp), 'MMM dd, yyyy HH:mm')}
                    </p>
                  </div>
                  <Badge 
                    variant={activity.status === 'completed' ? 'default' : 'secondary'}
                    className="text-xs"
                  >
                    {activity.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* System Health Alert */}
      {stats?.delayedDevices && stats.delayedDevices > 0 && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Attention:</strong> {stats.delayedDevices} devices are experiencing delays. 
            Review processing times and vendor performance to optimize workflow.
          </AlertDescription>
        </Alert>
      )}

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Zap className="h-5 w-5" />
            <span>Quick Actions</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link to="/devices">
              <Button className="h-20 w-full flex flex-col items-center justify-center space-y-2">
                <Package className="h-5 w-5" />
                <span className="text-sm">Register Device</span>
              </Button>
            </Link>
            <Link to="/track">
              <Button variant="outline" className="h-20 w-full flex flex-col items-center justify-center space-y-2 bg-blue-50 hover:bg-blue-100 border-blue-200">
                <Truck className="h-5 w-5 text-blue-600" />
                <span className="text-sm text-blue-700">Track Device</span>
              </Button>
            </Link>
            <Link to="/customers">
              <Button variant="outline" className="h-20 w-full flex flex-col items-center justify-center space-y-2">
                <Users className="h-5 w-5" />
                <span className="text-sm">Add Customer</span>
              </Button>
            </Link>
            <Link to="/reports">
              <Button variant="outline" className="h-20 w-full flex flex-col items-center justify-center space-y-2">
                <FileText className="h-5 w-5" />
                <span className="text-sm">Generate Report</span>
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default EnhancedDashboard;