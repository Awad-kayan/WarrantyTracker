import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { exportDevicesCSV } from "@/lib/exports";
import VendorPerformanceReport from "@/components/vendor-performance-report";
import TechnicianPerformanceReport from "@/components/technician-performance-report";
import { 
  Download, 
  FileText, 
  BarChart3, 
  TrendingUp, 
  Users, 
  Clock,
  CheckCircle,
  AlertCircle,
  Smartphone,
  Building2,
  UserCheck
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer
} from 'recharts';

export default function Reports() {
  const [dateRange, setDateRange] = useState("30");
  const [reportType, setReportType] = useState("devices");

  const { data: statusCounts = [] } = useQuery({
    queryKey: ["/api/dashboard/status-counts"],
  });

  const { data: devices = [] } = useQuery({
    queryKey: ["/api/devices"],
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["/api/customers"],
  });

  const { data: tickets = [] } = useQuery({
    queryKey: ["/api/agent-tickets"],
  });

  const { data: deliveries = [] } = useQuery({
    queryKey: ["/api/deliveries"],
  });

  const { data: topReturnedModels = [] } = useQuery({
    queryKey: ["/api/dashboard/top-returned-models"],
  });

  // Calculate metrics
  const totalDevices = devices.length;
  const totalCustomers = customers.length;
  const totalTickets = tickets.length;
  const totalDeliveries = deliveries.length;

  const completedDevices = devices.filter((d: any) => d.status === 'delivered_to_customer').length;
  const completionRate = totalDevices > 0 ? Math.round((completedDevices / totalDevices) * 100) : 0;

  const respondedTickets = tickets.filter((t: any) => t.responseDate).length;
  const ticketResponseRate = totalTickets > 0 ? Math.round((respondedTickets / totalTickets) * 100) : 0;

  const avgProcessingTime = devices.length > 0 ? 
    Math.round(devices.reduce((acc: number, device: any) => {
      const received = new Date(device.receivedDate);
      const updated = new Date(device.updatedAt || device.createdAt);
      return acc + (updated.getTime() - received.getTime()) / (1000 * 60 * 60 * 24);
    }, 0) / devices.length) : 0;

  const handleExportCSV = () => {
    switch (reportType) {
      case "devices":
        exportDevicesCSV();
        break;
      case "customers":
        // Export customers
        window.open("/api/export/customers", "_blank");
        break;
      case "tickets":
        // Export tickets
        window.open("/api/export/tickets", "_blank");
        break;
      case "deliveries":
        // Export deliveries
        window.open("/api/export/deliveries", "_blank");
        break;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Reports</h1>
          <p className="text-gray-500">Analytics and export functionality</p>
        </div>
        <div className="flex items-center space-x-3">
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
              <SelectItem value="365">Last year</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Reports Tabs */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview" className="flex items-center space-x-2">
            <BarChart3 className="w-4 h-4" />
            <span>Overview</span>
          </TabsTrigger>
          <TabsTrigger value="vendors" className="flex items-center space-x-2">
            <Building2 className="w-4 h-4" />
            <span>Vendor Performance</span>
          </TabsTrigger>
          <TabsTrigger value="technicians" className="flex items-center space-x-2">
            <UserCheck className="w-4 h-4" />
            <span>Technician KPIs</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6 mt-6">

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-blue-600" />
              </div>
              <span className="text-2xl font-semibold text-gray-900">{totalDevices}</span>
            </div>
            <h3 className="text-sm font-medium text-gray-800 mt-4">Total Devices</h3>
            <p className="text-xs text-gray-500">All registered devices</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <span className="text-2xl font-semibold text-gray-900">{completionRate}%</span>
            </div>
            <h3 className="text-sm font-medium text-gray-800 mt-4">Completion Rate</h3>
            <p className="text-xs text-gray-500">Devices delivered to customers</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <Users className="w-5 h-5 text-purple-600" />
              </div>
              <span className="text-2xl font-semibold text-gray-900">{totalCustomers}</span>
            </div>
            <h3 className="text-sm font-medium text-gray-800 mt-4">Total Customers</h3>
            <p className="text-xs text-gray-500">Unique customers served</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                <Clock className="w-5 h-5 text-orange-600" />
              </div>
              <span className="text-2xl font-semibold text-gray-900">{avgProcessingTime}d</span>
            </div>
            <h3 className="text-sm font-medium text-gray-800 mt-4">Avg Processing Time</h3>
            <p className="text-xs text-gray-500">Days from receipt to completion</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts and Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Status Distribution</CardTitle>
            <CardDescription>Current device status breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {statusCounts.map((status: any) => {
                const percentage = totalDevices > 0 ? Math.round((status.count / totalDevices) * 100) : 0;
                return (
                  <div key={status.status} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                      <span className="text-sm font-medium capitalize">
                        {status.status.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-gray-500">{status.count}</span>
                      <Badge variant="secondary">{percentage}%</Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Performance Metrics */}
        <Card>
          <CardHeader>
            <CardTitle>Performance Metrics</CardTitle>
            <CardDescription>Key performance indicators</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">Ticket Response Rate</p>
                  <p className="text-xs text-gray-500">Agent tickets with responses</p>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge className={ticketResponseRate >= 80 ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}>
                    {ticketResponseRate}%
                  </Badge>
                  {ticketResponseRate >= 80 ? 
                    <TrendingUp className="w-4 h-4 text-green-600" /> : 
                    <AlertCircle className="w-4 h-4 text-yellow-600" />
                  }
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">Active Tickets</p>
                  <p className="text-xs text-gray-500">Tickets awaiting response</p>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge className="bg-blue-100 text-blue-800">
                    {totalTickets - respondedTickets}
                  </Badge>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">Delivery Success Rate</p>
                  <p className="text-xs text-gray-500">Successful deliveries</p>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge className="bg-green-100 text-green-800">
                    {totalDeliveries > 0 ? Math.round((totalDeliveries / completedDevices) * 100) : 0}%
                  </Badge>
                  <CheckCircle className="w-4 h-4 text-green-600" />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Returned Models */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Smartphone className="w-5 h-5 mr-2" />
            Top Returned Device Models
          </CardTitle>
          <CardDescription>Most frequently returned device models in the last 30 days</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topReturnedModels} margin={{ top: 20, right: 30, left: 20, bottom: 80 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="model" 
                  angle={-45}
                  textAnchor="end"
                  height={80}
                  interval={0}
                  tick={{ fontSize: 12 }}
                />
                <YAxis />
                <Tooltip 
                  formatter={(value, name) => [value, name === 'count' ? 'Returns' : name]}
                  labelFormatter={(label) => `Model: ${label}`}
                />
                <Bar dataKey="count" fill="#8884d8" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          
          {/* Table View */}
          <div className="mt-6">
            <h4 className="text-sm font-medium text-gray-900 mb-4">Detailed Breakdown</h4>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Model
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Brand
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total Returns
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Percentage
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {topReturnedModels.map((model: any, index: number) => {
                    const totalReturns = topReturnedModels.reduce((sum: number, m: any) => sum + m.count, 0);
                    const percentage = totalReturns > 0 ? ((model.count / totalReturns) * 100).toFixed(1) : '0.0';
                    return (
                      <tr key={index} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">{model.model}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{model.brand || 'N/A'}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{model.count}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Badge variant="secondary">{percentage}%</Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            
            {topReturnedModels.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                No returned devices found in the last 30 days
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Export Options */}
      <Card>
        <CardHeader>
          <CardTitle>Export Data</CardTitle>
          <CardDescription>Download reports in CSV format</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Button
              variant="outline"
              onClick={() => {
                setReportType("devices");
                handleExportCSV();
              }}
              className="flex items-center justify-center"
            >
              <Download className="w-4 h-4 mr-2" />
              Export Devices
            </Button>
            
            <Button
              variant="outline"
              onClick={() => {
                setReportType("customers");
                handleExportCSV();
              }}
              className="flex items-center justify-center"
            >
              <Download className="w-4 h-4 mr-2" />
              Export Customers
            </Button>
            
            <Button
              variant="outline"
              onClick={() => {
                setReportType("tickets");
                handleExportCSV();
              }}
              className="flex items-center justify-center"
            >
              <Download className="w-4 h-4 mr-2" />
              Export Tickets
            </Button>
            
            <Button
              variant="outline"
              onClick={() => {
                setReportType("deliveries");
                handleExportCSV();
              }}
              className="flex items-center justify-center"
            >
              <Download className="w-4 h-4 mr-2" />
              Export Deliveries
            </Button>
          </div>
        </CardContent>
      </Card>
        </TabsContent>

        <TabsContent value="vendors" className="space-y-6 mt-6">
          <VendorPerformanceReport />
        </TabsContent>

        <TabsContent value="technicians" className="space-y-6 mt-6">
          <TechnicianPerformanceReport />
        </TabsContent>
      </Tabs>
    </div>
  );
}
