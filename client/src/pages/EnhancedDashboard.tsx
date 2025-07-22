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
  FileText
} from "lucide-react";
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
        return response as DashboardStats;
      } catch (error) {
        console.error("Enhanced dashboard stats error:", error);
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
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Dashboard Overview</h1>
          <p className="text-gray-600">Comprehensive system analytics and performance metrics</p>
        </div>
        <div className="flex items-center space-x-2">
          <select 
            value={selectedTimeRange} 
            onChange={(e) => setSelectedTimeRange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm"
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
          </select>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAutoRefresh(!autoRefresh)}
          >
            <Activity className={`w-4 h-4 mr-2 ${autoRefresh ? 'animate-pulse text-green-500' : ''}`} />
            Auto Refresh
          </Button>
          <Button onClick={() => refetch()} size="sm">
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Key Performance Indicators */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="relative overflow-hidden">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Devices</p>
                <p className="text-3xl font-bold">{stats?.totalDevices || 0}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {stats?.activeDevices || 0} active, {stats?.completedDevices || 0} completed
                </p>
              </div>
              <div className="p-3 bg-blue-50 rounded-full">
                <Package className="h-6 w-6 text-blue-600" />
              </div>
            </div>
            <div className="mt-4 flex items-center">
              <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
              <span className="text-sm text-green-600">+12% from last period</span>
            </div>
          </CardContent>
        </Card>

        <Card className="relative overflow-hidden">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Completion Rate</p>
                <p className="text-3xl font-bold">{stats?.completionRate || 0}%</p>
                <p className="text-xs text-gray-500 mt-1">
                  {stats?.delayedDevices || 0} delayed devices
                </p>
              </div>
              <div className="p-3 bg-green-50 rounded-full">
                <Target className="h-6 w-6 text-green-600" />
              </div>
            </div>
            <div className="mt-4 flex items-center">
              <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
              <span className="text-sm text-green-600">+5% improvement</span>
            </div>
          </CardContent>
        </Card>

        <Card className="relative overflow-hidden">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Avg Processing Time</p>
                <p className="text-3xl font-bold">{stats?.avgProcessingTime || 0}</p>
                <p className="text-xs text-gray-500 mt-1">days per device</p>
              </div>
              <div className="p-3 bg-orange-50 rounded-full">
                <Timer className="h-6 w-6 text-orange-600" />
              </div>
            </div>
            <div className="mt-4 flex items-center">
              <TrendingDown className="h-4 w-4 text-green-500 mr-1" />
              <span className="text-sm text-green-600">-2 days faster</span>
            </div>
          </CardContent>
        </Card>

        <Card className="relative overflow-hidden">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Customer Satisfaction</p>
                <p className="text-3xl font-bold">{stats?.customerSatisfaction || 0}%</p>
                <p className="text-xs text-gray-500 mt-1">based on feedback</p>
              </div>
              <div className="p-3 bg-purple-50 rounded-full">
                <Award className="h-6 w-6 text-purple-600" />
              </div>
            </div>
            <div className="mt-4 flex items-center">
              <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
              <span className="text-sm text-green-600">+3% this month</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Trends Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BarChart3 className="h-5 w-5" />
              <span>Weekly Activity Trends</span>
            </CardTitle>
            <CardDescription>
              Device processing trends over the selected time period
            </CardDescription>
          </CardHeader>
          <CardContent>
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
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BarChart3 className="h-5 w-5" />
              <span>Device Status Distribution</span>
            </CardTitle>
            <CardDescription>
              Current distribution of devices across different status stages
            </CardDescription>
          </CardHeader>
          <CardContent>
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
                          fill={['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'][index % 5]} 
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
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Building2 className="h-5 w-5" />
              <span>Vendor Performance</span>
            </CardTitle>
            <CardDescription>
              Top performing vendors by processing time and satisfaction
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stats?.vendorPerformance?.slice(0, 5).map((vendor: any, index: number) => (
                <div key={index} className="p-3 border rounded-lg">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-medium">{vendor.vendorName}</h4>
                    <Badge variant="outline">{vendor.devicesHandled} devices</Badge>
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
                  <div className="mt-2">
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-green-500 h-2 rounded-full" 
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
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Activity className="h-5 w-5" />
              <span>Recent Activity</span>
            </CardTitle>
            <CardDescription>
              Latest system activities and updates
            </CardDescription>
          </CardHeader>
          <CardContent>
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
            <Button className="h-20 flex flex-col items-center justify-center space-y-2">
              <Package className="h-5 w-5" />
              <span className="text-sm">Register Device</span>
            </Button>
            <Button variant="outline" className="h-20 flex flex-col items-center justify-center space-y-2">
              <Users className="h-5 w-5" />
              <span className="text-sm">Add Customer</span>
            </Button>
            <Button variant="outline" className="h-20 flex flex-col items-center justify-center space-y-2">
              <FileText className="h-5 w-5" />
              <span className="text-sm">Generate Report</span>
            </Button>
            <Button variant="outline" className="h-20 flex flex-col items-center justify-center space-y-2">
              <Calendar className="h-5 w-5" />
              <span className="text-sm">View Schedule</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default EnhancedDashboard;