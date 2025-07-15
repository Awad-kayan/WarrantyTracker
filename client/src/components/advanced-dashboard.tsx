import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend
} from 'recharts';
import { 
  TrendingUp, 
  TrendingDown, 
  Activity, 
  Users, 
  Settings, 
  Clock,
  CheckCircle,
  AlertTriangle,
  Calendar,
  FileText,
  Download,
  Filter,
  Smartphone
} from "lucide-react";
import { format, subDays, startOfDay, endOfDay } from "date-fns";

// Safe data helpers
const safeArray = (data: any): any[] => {
  return Array.isArray(data) ? data : [];
};

const safeNumber = (value: any): number => {
  return typeof value === 'number' && !isNaN(value) ? value : 0;
};

const safeString = (value: any): string => {
  return value && typeof value === 'string' ? value : '';
};

interface DashboardProps {
  className?: string;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

const formatStatus = (status: string): string => {
  const statusMap: { [key: string]: string } = {
    'under_review': 'Under Review',
    'repair_in_progress': 'Repair In Progress',
    'repaired_ready': 'Repaired - Ready',
    'sent_to_agent': 'Sent to Agent',
    'awaiting_replacement': 'Awaiting Replacement',
    'replaced_ready': 'Replaced - Ready',
    'delivered_to_customer': 'Delivered to Customer'
  };
  return statusMap[status] || status;
};

export function AdvancedDashboard({ className }: DashboardProps) {
  const [dateRange, setDateRange] = useState(30);
  const [selectedMetric, setSelectedMetric] = useState('devices');

  // Fetch dashboard data
  const { data: statusCounts } = useQuery({
    queryKey: ['/api/dashboard/status-counts'],
    retry: false,
  });

  const { data: recentActivity } = useQuery({
    queryKey: ['/api/dashboard/recent-activity'],
    retry: false,
  });

  const { data: devices } = useQuery({
    queryKey: ['/api/devices'],
    retry: false,
  });

  const { data: customers } = useQuery({
    queryKey: ['/api/customers'],
    retry: false,
  });

  const { data: topReturnedModels } = useQuery({
    queryKey: ['/api/dashboard/top-returned-models'],
    retry: false,
  });

  // Process data safely
  const safeStatusCounts = safeArray(statusCounts);
  const safeRecentActivity = safeArray(recentActivity);
  const safeDevices = safeArray(devices);
  const safeCustomers = safeArray(customers);

  // Calculate metrics
  const totalDevices = safeDevices.length;
  const activeRepairs = safeDevices.filter(d => d.status === 'repair_in_progress').length;
  const completedRepairs = safeDevices.filter(d => d.status === 'repaired_ready' || d.status === 'replaced_ready').length;
  const deliveredDevices = safeDevices.filter(d => d.status === 'delivered_to_customer').length;

  // Prepare chart data
  const statusChartData = safeStatusCounts.map(item => ({
    name: formatStatus(item.status),
    value: safeNumber(item.count),
    count: safeNumber(item.count)
  }));

  // Weekly trend data (mock data for demo)
  const weeklyTrendData = [
    { date: 'الاثنين', devices: 12, repairs: 8, deliveries: 5 },
    { date: 'الثلاثاء', devices: 15, repairs: 10, deliveries: 7 },
    { date: 'الأربعاء', devices: 18, repairs: 12, deliveries: 9 },
    { date: 'الخميس', devices: 20, repairs: 15, deliveries: 11 },
    { date: 'الجمعة', devices: 16, repairs: 13, deliveries: 8 },
    { date: 'السبت', devices: 14, repairs: 11, deliveries: 6 },
    { date: 'الأحد', devices: 10, repairs: 7, deliveries: 4 }
  ];

  // Performance metrics
  const performanceMetrics = [
    {
      title: 'Average Repair Time',
      value: '3.2 Days',
      change: '-12%',
      trend: 'down',
      icon: Clock,
      color: 'text-green-600'
    },
    {
      title: 'Completion Rate',
      value: '94%',
      change: '+8%',
      trend: 'up',
      icon: CheckCircle,
      color: 'text-blue-600'
    },
    {
      title: 'Customer Satisfaction',
      value: '4.8/5',
      change: '+0.2',
      trend: 'up',
      icon: Users,
      color: 'text-purple-600'
    },
    {
      title: 'Pending Devices',
      value: '3',
      change: '-2',
      trend: 'down',
      icon: AlertTriangle,
      color: 'text-orange-600'
    }
  ];

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Advanced Dashboard</h2>
          <p className="text-gray-600">Comprehensive analytics and detailed statistics</p>
        </div>
        <div className="flex items-center space-x-2">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(Number(e.target.value))}
            className="border rounded-md px-3 py-2 text-sm"
          >
            <option value={7}>آخر 7 أيام</option>
            <option value={30}>آخر 30 يوم</option>
            <option value={90}>آخر 90 يوم</option>
          </select>
          <Button variant="outline" size="sm">
            <Download className="w-4 h-4 mr-2" />
            تصدير التقرير
          </Button>
        </div>
      </div>

      {/* Performance Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {performanceMetrics.map((metric, index) => (
          <Card key={index}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">{metric.title}</p>
                  <p className="text-2xl font-bold text-gray-900">{metric.value}</p>
                  <div className={`flex items-center text-sm ${
                    metric.trend === 'up' ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {metric.trend === 'up' ? (
                      <TrendingUp className="w-4 h-4 mr-1" />
                    ) : (
                      <TrendingDown className="w-4 h-4 mr-1" />
                    )}
                    {metric.change}
                  </div>
                </div>
                <metric.icon className={`w-8 h-8 ${metric.color}`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Returned Models */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Smartphone className="w-5 h-5 mr-2" />
              Top Returned Device Models
            </CardTitle>
            <CardDescription>Most frequently returned device models and brands</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={safeArray(topReturnedModels)} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="model" 
                    angle={-45}
                    textAnchor="end"
                    height={80}
                    interval={0}
                  />
                  <YAxis />
                  <Tooltip 
                    formatter={(value, name) => [value, name === 'count' ? 'Count' : name]}
                    labelFormatter={(label) => `Model: ${label}`}
                  />
                  <Bar dataKey="count" fill="#8884d8" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
        {/* Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Activity className="w-5 h-5 mr-2" />
              Device Status Distribution
            </CardTitle>
            <CardDescription>Percentage of devices by status</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusChartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {statusChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Weekly Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <TrendingUp className="w-5 h-5 mr-2" />
              Weekly Trend
            </CardTitle>
            <CardDescription>Rate of devices, repairs, and deliveries</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weeklyTrendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="devices" stroke="#8884d8" name="Devices" />
                  <Line type="monotone" dataKey="repairs" stroke="#82ca9d" name="Repairs" />
                  <Line type="monotone" dataKey="deliveries" stroke="#ffc658" name="Deliveries" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Analytics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <BarChart className="w-5 h-5 mr-2" />
            تحليلات مفصلة
          </CardTitle>
          <CardDescription>إحصائيات تفصيلية للأجهزة والحالات</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="#8884d8" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Activity className="w-5 h-5 mr-2" />
            Recent Activity
          </CardTitle>
          <CardDescription>Latest operations and updates</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {safeRecentActivity.slice(0, 5).map((activity, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <Activity className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{safeString(activity.description)}</p>
                    <p className="text-sm text-gray-500">{safeString(activity.type)}</p>
                  </div>
                </div>
                <div className="text-right">
                  <Badge variant="outline">{safeString(activity.status)}</Badge>
                  <p className="text-sm text-gray-500 mt-1">
                    {activity.createdAt ? format(new Date(activity.createdAt), "HH:mm") : 'الآن'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <Settings className="w-12 h-12 text-blue-500 mx-auto mb-2" />
              <h3 className="text-lg font-semibold text-gray-900">Total Devices</h3>
              <p className="text-3xl font-bold text-blue-600">{totalDevices}</p>
              <p className="text-sm text-gray-500">in the system</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <Users className="w-12 h-12 text-green-500 mx-auto mb-2" />
              <h3 className="text-lg font-semibold text-gray-900">Active Customers</h3>
              <p className="text-3xl font-bold text-green-600">{safeCustomers.length}</p>
              <p className="text-sm text-gray-500">registered customers</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <CheckCircle className="w-12 h-12 text-purple-500 mx-auto mb-2" />
              <h3 className="text-lg font-semibold text-gray-900">Completion Rate</h3>
              <p className="text-3xl font-bold text-purple-600">
                {totalDevices > 0 ? Math.round((completedRepairs / totalDevices) * 100) : 0}%
              </p>
              <p className="text-sm text-gray-500">of devices</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}