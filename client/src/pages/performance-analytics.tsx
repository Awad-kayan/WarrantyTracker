import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { 
  TrendingUp, 
  Clock, 
  CheckCircle, 
  AlertTriangle,
  Users,
  Target,
  Activity,
  Star
} from "lucide-react";

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

export default function PerformanceAnalytics() {
  const [selectedPeriod, setSelectedPeriod] = useState("monthly");
  const [selectedTechnician, setSelectedTechnician] = useState("all");

  const { data: performanceData = [], isLoading: isPerformanceLoading } = useQuery({
    queryKey: ["/api/performance/metrics", selectedPeriod, selectedTechnician],
  });

  const { data: technicianStats = [], isLoading: isStatsLoading } = useQuery({
    queryKey: ["/api/performance/technician-stats"],
  });

  const { data: deviceTypeStats = [], isLoading: isDeviceStatsLoading } = useQuery({
    queryKey: ["/api/performance/device-stats"],
  });

  const { data: kpiMetrics = [], isLoading: isKpiLoading } = useQuery({
    queryKey: ["/api/performance/kpi-metrics", selectedPeriod],
  });

  const { data: technicians = [] } = useQuery({
    queryKey: ["/api/users"],
  });

  const technicianOptions = technicians.filter((user: any) => user.role === 'technician');

  // Calculate overall metrics
  const overallMetrics = {
    totalDevices: technicianStats.reduce((sum: number, stat: any) => sum + stat.totalDevicesAssigned, 0),
    completedDevices: technicianStats.reduce((sum: number, stat: any) => sum + stat.totalDevicesCompleted, 0),
    averageRepairTime: technicianStats.reduce((sum: number, stat: any) => sum + parseFloat(stat.averageRepairTime), 0) / technicianStats.length || 0,
    overallCompletionRate: technicianStats.reduce((sum: number, stat: any) => sum + parseFloat(stat.completionRate), 0) / technicianStats.length || 0,
    customerSatisfaction: technicianStats.reduce((sum: number, stat: any) => sum + parseFloat(stat.customerSatisfactionScore), 0) / technicianStats.length || 0,
  };

  // Prepare chart data
  const technicianPerformanceData = technicianStats.map((stat: any) => ({
    name: stat.technician?.firstName + ' ' + stat.technician?.lastName,
    completionRate: parseFloat(stat.completionRate),
    averageRepairTime: parseFloat(stat.averageRepairTime),
    satisfaction: parseFloat(stat.customerSatisfactionScore),
    totalCompleted: stat.totalDevicesCompleted,
  }));

  const deviceTypeData = deviceTypeStats.map((stat: any) => ({
    name: stat.deviceType,
    totalDevices: stat.totalDevices,
    averageRepairTime: parseFloat(stat.averageRepairTime),
    failureRate: parseFloat(stat.failureRate),
    successRate: parseFloat(stat.repairSuccessRate),
  }));

  const kpiData = kpiMetrics.map((kpi: any) => ({
    metric: kpi.metricName,
    value: parseFloat(kpi.metricValue),
    target: parseFloat(kpi.targetValue) || 0,
    achievement: kpi.targetValue ? (parseFloat(kpi.metricValue) / parseFloat(kpi.targetValue)) * 100 : 100,
  }));

  if (isPerformanceLoading || isStatsLoading || isDeviceStatsLoading || isKpiLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Performance Analytics</h1>
            <p className="text-gray-600">Advanced performance metrics and insights</p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="pb-2">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-gray-200 rounded w-1/2"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Performance Analytics</h1>
          <p className="text-gray-600">Advanced performance metrics and insights</p>
        </div>
        <div className="flex gap-2">
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Period" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="daily">Daily</SelectItem>
              <SelectItem value="weekly">Weekly</SelectItem>
              <SelectItem value="monthly">Monthly</SelectItem>
              <SelectItem value="quarterly">Quarterly</SelectItem>
              <SelectItem value="yearly">Yearly</SelectItem>
            </SelectContent>
          </Select>
          <Select value={selectedTechnician} onValueChange={setSelectedTechnician}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Technician" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Technicians</SelectItem>
              {technicianOptions.map((tech: any) => (
                <SelectItem key={tech.id} value={tech.id}>
                  {tech.firstName} {tech.lastName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Devices</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overallMetrics.totalDevices}</div>
            <p className="text-xs text-muted-foreground">
              {overallMetrics.completedDevices} completed
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overallMetrics.overallCompletionRate.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">
              Average across all technicians
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Repair Time</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overallMetrics.averageRepairTime.toFixed(1)}h</div>
            <p className="text-xs text-muted-foreground">
              Hours per device
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Customer Satisfaction</CardTitle>
            <Star className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overallMetrics.customerSatisfaction.toFixed(1)}/5</div>
            <p className="text-xs text-muted-foreground">
              Average rating
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Technicians</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{technicianStats.length}</div>
            <p className="text-xs text-muted-foreground">
              Total technicians
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="technicians" className="space-y-4">
        <TabsList>
          <TabsTrigger value="technicians">Technician Performance</TabsTrigger>
          <TabsTrigger value="devices">Device Analysis</TabsTrigger>
          <TabsTrigger value="kpi">KPI Metrics</TabsTrigger>
        </TabsList>

        <TabsContent value="technicians" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Completion Rate by Technician</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={technicianPerformanceData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="completionRate" fill="#8884d8" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Average Repair Time</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={technicianPerformanceData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Line type="monotone" dataKey="averageRepairTime" stroke="#82ca9d" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
          
          <Card>
            <CardHeader>
              <CardTitle>Technician Performance Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {technicianStats.map((stat: any) => (
                  <div key={stat.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                        <Users className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <p className="font-medium">
                          {stat.technician?.firstName} {stat.technician?.lastName}
                        </p>
                        <p className="text-sm text-gray-600">
                          {stat.totalDevicesCompleted} of {stat.totalDevicesAssigned} devices completed
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <Badge variant={parseFloat(stat.completionRate) >= 80 ? "default" : "secondary"}>
                        {parseFloat(stat.completionRate).toFixed(1)}% completion
                      </Badge>
                      <Badge variant="outline">
                        {parseFloat(stat.averageRepairTime).toFixed(1)}h avg
                      </Badge>
                      <Badge variant={parseFloat(stat.customerSatisfactionScore) >= 4 ? "default" : "secondary"}>
                        {parseFloat(stat.customerSatisfactionScore).toFixed(1)}/5 rating
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="devices" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Device Type Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={deviceTypeData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="totalDevices"
                    >
                      {deviceTypeData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Repair Success Rate by Device Type</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={deviceTypeData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="successRate" fill="#00C49F" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
          
          <Card>
            <CardHeader>
              <CardTitle>Device Type Analysis</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {deviceTypeStats.map((stat: any) => (
                  <div key={stat.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center">
                        <Activity className="h-5 w-5 text-green-600" />
                      </div>
                      <div>
                        <p className="font-medium">{stat.deviceType}</p>
                        <p className="text-sm text-gray-600">
                          {stat.totalDevices} devices processed
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <Badge variant="outline">
                        {parseFloat(stat.averageRepairTime).toFixed(1)}h avg repair
                      </Badge>
                      <Badge variant={parseFloat(stat.failureRate) < 10 ? "default" : "destructive"}>
                        {parseFloat(stat.failureRate).toFixed(1)}% failure
                      </Badge>
                      <Badge variant={parseFloat(stat.repairSuccessRate) >= 90 ? "default" : "secondary"}>
                        {parseFloat(stat.repairSuccessRate).toFixed(1)}% success
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="kpi" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>KPI Performance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {kpiData.map((kpi: any, index: number) => (
                  <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-full bg-purple-100 flex items-center justify-center">
                        <Target className="h-5 w-5 text-purple-600" />
                      </div>
                      <div>
                        <p className="font-medium">{kpi.metric}</p>
                        <p className="text-sm text-gray-600">
                          Current: {kpi.value.toFixed(2)} | Target: {kpi.target.toFixed(2)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="w-32 bg-gray-200 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full ${
                            kpi.achievement >= 100 ? 'bg-green-500' : 
                            kpi.achievement >= 75 ? 'bg-yellow-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${Math.min(kpi.achievement, 100)}%` }}
                        />
                      </div>
                      <Badge variant={kpi.achievement >= 100 ? "default" : "secondary"}>
                        {kpi.achievement.toFixed(1)}%
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}