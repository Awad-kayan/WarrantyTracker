import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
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
  const [, setLocation] = useLocation();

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

  // Helper functions for safe array operations
  const safeArray = (value: any) => Array.isArray(value) ? value : [];
  const safeDevices = safeArray(devices);
  const safeCustomers = safeArray(customers);
  const safeTickets = safeArray(tickets);
  const safeDeliveries = safeArray(deliveries);
  const safeStatusCounts = safeArray(statusCounts);
  const safeTopReturnedModels = safeArray(topReturnedModels);

  // Calculate metrics
  const totalDevices = safeDevices.length;
  const totalCustomers = safeCustomers.length;
  const totalTickets = safeTickets.length;
  const totalDeliveries = safeDeliveries.length;

  const completedDevices = safeDevices.filter((d: any) => d.status === 'delivered_to_customer').length;
  const completionRate = totalDevices > 0 ? Math.round((completedDevices / totalDevices) * 100) : 0;

  const respondedTickets = safeTickets.filter((t: any) => t.responseDate).length;
  const ticketResponseRate = totalTickets > 0 ? Math.round((respondedTickets / totalTickets) * 100) : 0;

  const avgProcessingTime = safeDevices.length > 0 ? 
    Math.round(safeDevices.reduce((acc: number, device: any) => {
      const received = new Date(device.receivedDate);
      const updated = new Date(device.updatedAt || device.createdAt);
      return acc + (updated.getTime() - received.getTime()) / (1000 * 60 * 60 * 24);
    }, 0) / safeDevices.length) : 0;

  const handleExportCSV = () => {
    switch (reportType) {
      case "devices":
        exportDevicesCSV();
        break;
      case "replacement-devices":
        // Export replacement devices
        window.open("/api/export/replacement-devices", "_blank");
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Enhanced Header with Modern Design */}
      <div className="relative overflow-hidden bg-gradient-to-r from-green-600 via-teal-600 to-blue-600 text-white">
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
                    📊 Reports & Analytics
                  </h1>
                  <p className="text-green-100 text-xl font-medium">
                    Comprehensive analytics and export functionality for all your data
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-4">
                <Select value={dateRange} onValueChange={setDateRange}>
                  <SelectTrigger className="w-40 h-12 bg-white/20 backdrop-blur-sm border border-white/30 text-white hover:bg-white/30 shadow-lg">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white/95 backdrop-blur-sm border-0 shadow-xl">
                    <SelectItem value="7">Last 7 days</SelectItem>
                    <SelectItem value="30">Last 30 days</SelectItem>
                    <SelectItem value="90">Last 90 days</SelectItem>
                    <SelectItem value="365">Last year</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={reportType} onValueChange={setReportType}>
                  <SelectTrigger className="w-48 h-12 bg-white/20 backdrop-blur-sm border border-white/30 text-white hover:bg-white/30 shadow-lg">
                    <SelectValue placeholder="Select report type" />
                  </SelectTrigger>
                  <SelectContent className="bg-white/95 backdrop-blur-sm border-0 shadow-xl">
                    <SelectItem value="devices">Devices Report</SelectItem>
                    <SelectItem value="replacement-devices">Replacement Devices Report</SelectItem>
                    <SelectItem value="customers">Customers Report</SelectItem>
                    <SelectItem value="tickets">Tickets Report</SelectItem>
                    <SelectItem value="deliveries">Deliveries Report</SelectItem>
                  </SelectContent>
                </Select>
                <Button 
                  onClick={handleExportCSV}
                  className="bg-white/20 backdrop-blur-sm border border-white/30 text-white hover:bg-white/30 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 px-6 py-3 h-12"
                >
                  <Download className="h-5 w-5 mr-2" />
                  Export Data
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">

        {/* Enhanced Reports Tabs */}
        <Tabs defaultValue="overview" className="w-full space-y-6">
          <TabsList className="grid w-full grid-cols-3 bg-white/80 backdrop-blur-sm border border-gray-200 rounded-xl shadow-lg p-1">
            <TabsTrigger value="overview" className="rounded-lg font-semibold transition-all duration-200 data-[state=active]:bg-gradient-to-r data-[state=active]:from-green-600 data-[state=active]:to-teal-600 data-[state=active]:text-white data-[state=active]:shadow-lg flex items-center space-x-2">
              <BarChart3 className="w-4 h-4" />
              <span>Overview</span>
            </TabsTrigger>
            <TabsTrigger value="vendors" className="rounded-lg font-semibold transition-all duration-200 data-[state=active]:bg-gradient-to-r data-[state=active]:from-green-600 data-[state=active]:to-teal-600 data-[state=active]:text-white data-[state=active]:shadow-lg flex items-center space-x-2">
              <Building2 className="w-4 h-4" />
              <span>Vendor Performance</span>
            </TabsTrigger>
            <TabsTrigger value="technicians" className="rounded-lg font-semibold transition-all duration-200 data-[state=active]:bg-gradient-to-r data-[state=active]:from-green-600 data-[state=active]:to-teal-600 data-[state=active]:text-white data-[state=active]:shadow-lg flex items-center space-x-2">
              <UserCheck className="w-4 h-4" />
              <span>Technician KPIs</span>
            </TabsTrigger>
          </TabsList>

        <TabsContent value="overview" className="space-y-6 mt-6">

          {/* Enhanced Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card 
              onClick={() => setLocation('/devices')}
              className="group border-0 cursor-pointer hover:shadow-xl hover:scale-105 transition-all duration-300 bg-gradient-to-br from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 shadow-lg hover:shadow-blue-200/50"
            >
              <CardContent className="p-6 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-400/5 to-indigo-400/5"></div>
                <div className="absolute -top-4 -right-4 w-24 h-24 bg-gradient-to-br from-blue-200/20 to-indigo-200/20 rounded-full blur-xl group-hover:scale-150 transition-transform duration-500"></div>
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-600 shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                      <Smartphone className="w-7 h-7" />
                    </div>
                    <span className="text-4xl font-bold text-blue-900 group-hover:text-blue-700 transition-colors duration-300">
                      {totalDevices}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-blue-800 mb-2">Total Devices</h3>
                  <p className="text-sm text-blue-700 leading-relaxed">All registered devices in the system</p>
                  <div className="mt-3 flex items-center text-xs text-blue-600 font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <span>Click to view all devices →</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card 
              onClick={() => setLocation('/devices?status=delivered_to_customer')}
              className="group border-0 cursor-pointer hover:shadow-xl hover:scale-105 transition-all duration-300 bg-gradient-to-br from-green-50 to-emerald-50 hover:from-green-100 hover:to-emerald-100 shadow-lg hover:shadow-green-200/50"
            >
              <CardContent className="p-6 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-green-400/5 to-emerald-400/5"></div>
                <div className="absolute -top-4 -right-4 w-24 h-24 bg-gradient-to-br from-green-200/20 to-emerald-200/20 rounded-full blur-xl group-hover:scale-150 transition-transform duration-500"></div>
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-gradient-to-br from-green-100 to-emerald-100 text-green-600 shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                      <CheckCircle className="w-7 h-7" />
                    </div>
                    <span className="text-4xl font-bold text-green-900 group-hover:text-green-700 transition-colors duration-300">
                      {completionRate}%
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-green-800 mb-2">Completion Rate</h3>
                  <p className="text-sm text-green-700 leading-relaxed">Devices delivered to customers</p>
                  <div className="mt-3 flex items-center text-xs text-green-600 font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <span>Click to view delivered devices →</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card 
              onClick={() => setLocation('/customers')}
              className="group border-0 cursor-pointer hover:shadow-xl hover:scale-105 transition-all duration-300 bg-gradient-to-br from-purple-50 to-violet-50 hover:from-purple-100 hover:to-violet-100 shadow-lg hover:shadow-purple-200/50"
            >
              <CardContent className="p-6 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-purple-400/5 to-violet-400/5"></div>
                <div className="absolute -top-4 -right-4 w-24 h-24 bg-gradient-to-br from-purple-200/20 to-violet-200/20 rounded-full blur-xl group-hover:scale-150 transition-transform duration-500"></div>
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-gradient-to-br from-purple-100 to-violet-100 text-purple-600 shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                      <Users className="w-7 h-7" />
                    </div>
                    <span className="text-4xl font-bold text-purple-900 group-hover:text-purple-700 transition-colors duration-300">
                      {totalCustomers}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-purple-800 mb-2">Total Customers</h3>
                  <p className="text-sm text-purple-700 leading-relaxed">Unique customers served</p>
                  <div className="mt-3 flex items-center text-xs text-purple-600 font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <span>Click to view customer list →</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card 
              onClick={() => setLocation('/devices/replacement-issued')}
              className="group border-0 cursor-pointer hover:shadow-xl hover:scale-105 transition-all duration-300 bg-gradient-to-br from-orange-50 to-amber-50 hover:from-orange-100 hover:to-amber-100 shadow-lg hover:shadow-orange-200/50"
            >
              <CardContent className="p-6 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-orange-400/5 to-amber-400/5"></div>
                <div className="absolute -top-4 -right-4 w-24 h-24 bg-gradient-to-br from-orange-200/20 to-amber-200/20 rounded-full blur-xl group-hover:scale-150 transition-transform duration-500"></div>
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-gradient-to-br from-orange-100 to-amber-100 text-orange-600 shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                      <Clock className="w-7 h-7" />
                    </div>
                    <span className="text-4xl font-bold text-orange-900 group-hover:text-orange-700 transition-colors duration-300">
                      {safeDevices.filter(d => d.replacementIssued).length}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-orange-800 mb-2">Replacement Issued</h3>
                  <p className="text-sm text-orange-700 leading-relaxed">Devices with replacement issued</p>
                  <div className="mt-3 flex items-center text-xs text-orange-600 font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <span>Click to view replacement devices →</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Enhanced Charts and Analytics */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Status Distribution */}
            <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
              <CardHeader className="bg-gradient-to-r from-slate-50 to-gray-50 rounded-t-lg">
                <CardTitle className="text-xl font-bold text-gray-800 flex items-center">
                  <BarChart3 className="w-5 h-5 mr-2 text-blue-600" />
                  Status Distribution
                </CardTitle>
                <CardDescription className="text-gray-600">Current device status breakdown</CardDescription>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-4">
                  {safeStatusCounts.map((status: any, index: number) => {
                    const percentage = totalDevices > 0 ? Math.round((status.count / totalDevices) * 100) : 0;
                    const colors = [
                      'bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-orange-500', 
                      'bg-red-500', 'bg-indigo-500', 'bg-pink-500', 'bg-teal-500'
                    ];
                    return (
                      <div key={status.status} className="group flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-all duration-200">
                        <div className="flex items-center space-x-3">
                          <div className={`w-4 h-4 rounded-full ${colors[index % colors.length]} shadow-lg group-hover:scale-110 transition-transform duration-200`}></div>
                          <span className="text-sm font-semibold text-gray-700 capitalize">
                            {status.status.replace('_', ' ')}
                          </span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <span className="text-sm font-medium text-gray-500">{status.count}</span>
                          <Badge className="bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-800 font-bold hover:from-blue-200 hover:to-indigo-200 transition-all duration-200">
                            {percentage}%
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Performance Metrics */}
            <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
              <CardHeader className="bg-gradient-to-r from-slate-50 to-gray-50 rounded-t-lg">
                <CardTitle className="text-xl font-bold text-gray-800 flex items-center">
                  <TrendingUp className="w-5 h-5 mr-2 text-green-600" />
                  Performance Metrics
                </CardTitle>
                <CardDescription className="text-gray-600">Key performance indicators</CardDescription>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-6">
                  <div className="group flex items-center justify-between p-4 rounded-lg hover:bg-gradient-to-r hover:from-green-50 hover:to-emerald-50 transition-all duration-200">
                    <div>
                      <p className="text-sm font-bold text-gray-800">Ticket Response Rate</p>
                      <p className="text-xs text-gray-600">Agent tickets with responses</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge className={ticketResponseRate >= 80 ? 
                        "bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 font-bold" : 
                        "bg-gradient-to-r from-yellow-100 to-orange-100 text-yellow-800 font-bold"}>
                        {ticketResponseRate}%
                      </Badge>
                      {ticketResponseRate >= 80 ? 
                        <TrendingUp className="w-4 h-4 text-green-600" /> : 
                        <AlertCircle className="w-4 h-4 text-yellow-600" />
                      }
                    </div>
                  </div>

                  <div className="group flex items-center justify-between p-4 rounded-lg hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 transition-all duration-200">
                    <div>
                      <p className="text-sm font-bold text-gray-800">Active Tickets</p>
                      <p className="text-xs text-gray-600">Tickets awaiting response</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge className="bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-800 font-bold">
                        {totalTickets - respondedTickets}
                      </Badge>
                    </div>
                  </div>

                  <div className="group flex items-center justify-between p-4 rounded-lg hover:bg-gradient-to-r hover:from-green-50 hover:to-emerald-50 transition-all duration-200">
                    <div>
                      <p className="text-sm font-bold text-gray-800">Delivery Success Rate</p>
                      <p className="text-xs text-gray-600">Successful deliveries</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge className="bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 font-bold">
                        {totalDeliveries > 0 ? Math.round((totalDeliveries / completedDevices) * 100) : 0}%
                      </Badge>
                      <CheckCircle className="w-4 h-4 text-green-600" />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Enhanced Top Returned Models */}
          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardHeader className="bg-gradient-to-r from-slate-50 to-gray-50 rounded-t-lg">
              <CardTitle className="text-xl font-bold text-gray-800 flex items-center">
                <Smartphone className="w-5 h-5 mr-2 text-purple-600" />
                Top Returned Device Models
              </CardTitle>
              <CardDescription className="text-gray-600">Most frequently returned device models in the last 30 days</CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <div className="h-80 p-4 bg-gradient-to-br from-purple-50 to-indigo-50 rounded-lg">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topReturnedModels} margin={{ top: 20, right: 30, left: 20, bottom: 80 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis 
                      dataKey="model" 
                      angle={-45}
                      textAnchor="end"
                      height={80}
                      interval={0}
                      tick={{ fontSize: 12, fill: '#475569' }}
                    />
                    <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                    <Tooltip 
                      formatter={(value, name) => [value, name === 'count' ? 'Returns' : name]}
                      labelFormatter={(label) => `Model: ${label}`}
                      contentStyle={{
                        backgroundColor: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                      }}
                    />
                    <Bar dataKey="count" fill="url(#colorGradient)" radius={[4, 4, 0, 0]} />
                    <defs>
                      <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#8b5cf6" />
                        <stop offset="100%" stopColor="#3b82f6" />
                      </linearGradient>
                    </defs>
                  </BarChart>
                </ResponsiveContainer>
              </div>
          
              {/* Enhanced Table View */}
              <div className="mt-6">
                <h4 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                  <FileText className="w-5 h-5 mr-2 text-purple-600" />
                  Detailed Breakdown
                </h4>
                <div className="overflow-x-auto rounded-lg shadow-sm">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gradient-to-r from-purple-50 to-indigo-50">
                      <tr>
                        <th className="px-6 py-4 text-left text-xs font-bold text-purple-700 uppercase tracking-wider">
                          Model
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-purple-700 uppercase tracking-wider">
                          Brand
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-purple-700 uppercase tracking-wider">
                          Total Returns
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-purple-700 uppercase tracking-wider">
                          Percentage
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {safeTopReturnedModels.map((model: any, index: number) => {
                        const totalReturns = safeTopReturnedModels.reduce((sum: number, m: any) => sum + m.count, 0);
                        const percentage = totalReturns > 0 ? ((model.count / totalReturns) * 100).toFixed(1) : '0.0';
                        return (
                          <tr key={index} className="hover:bg-gradient-to-r hover:from-purple-50 hover:to-indigo-50 transition-all duration-200">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm font-bold text-gray-900">{model.model}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-700">{model.brand || 'N/A'}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm font-semibold text-gray-900">{model.count}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <Badge className="bg-gradient-to-r from-purple-100 to-indigo-100 text-purple-800 font-bold">
                                {percentage}%
                              </Badge>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                
                {safeTopReturnedModels.length === 0 && (
                  <div className="text-center py-12 text-gray-500 bg-gradient-to-r from-gray-50 to-slate-50 rounded-lg">
                    <Smartphone className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                    <p className="text-lg font-medium">No returned devices found in the last 30 days</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Enhanced Export Options */}
          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardHeader className="bg-gradient-to-r from-slate-50 to-gray-50 rounded-t-lg">
              <CardTitle className="text-xl font-bold text-gray-800 flex items-center">
                <Download className="w-5 h-5 mr-2 text-teal-600" />
                Export Data
              </CardTitle>
              <CardDescription className="text-gray-600">Download reports in CSV format with detailed data</CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Button
                  onClick={() => {
                    setReportType("devices");
                    handleExportCSV();
                  }}
                  className="group bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 flex items-center justify-center"
                >
                  <Download className="w-4 h-4 mr-2 group-hover:animate-bounce" />
                  Export Devices
                </Button>
                
                <Button
                  onClick={() => {
                    setReportType("customers");
                    handleExportCSV();
                  }}
                  className="group bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 flex items-center justify-center"
                >
                  <Download className="w-4 h-4 mr-2 group-hover:animate-bounce" />
                  Export Customers
                </Button>
                
                <Button
                  onClick={() => {
                    setReportType("tickets");
                    handleExportCSV();
                  }}
                  className="group bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 flex items-center justify-center"
                >
                  <Download className="w-4 h-4 mr-2 group-hover:animate-bounce" />
                  Export Tickets
                </Button>
                
                <Button
                  onClick={() => {
                    setReportType("deliveries");
                    handleExportCSV();
                  }}
                  className="group bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 flex items-center justify-center"
                >
                  <Download className="w-4 h-4 mr-2 group-hover:animate-bounce" />
                  Export Deliveries
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="vendors" className="space-y-6 mt-6">
          <div className="bg-white/80 backdrop-blur-sm rounded-lg shadow-lg p-6">
            <VendorPerformanceReport />
          </div>
        </TabsContent>

        <TabsContent value="technicians" className="space-y-6 mt-6">
          <div className="bg-white/80 backdrop-blur-sm rounded-lg shadow-lg p-6">
            <TechnicianPerformanceReport />
          </div>
        </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
