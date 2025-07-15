import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusBadge } from "@/components/status-badge";
import { exportDevicesCSV } from "@/lib/exports";
import { AdvancedDashboard } from "@/components/advanced-dashboard";
import { DataBackup } from "@/components/data-backup";
import { NotificationsPanel } from "@/components/notifications-panel";
import { useLocation, Link } from "wouter";
import { useState } from "react";
import DeviceModal from "@/components/modals/device-modal";
import TicketModal from "@/components/modals/ticket-modal";
import { 
  Search, 
  Wrench, 
  CheckCircle, 
  Truck, 
  Download,
  Eye,
  Plus,
  Ticket,
  FileText,
  CheckCircle2,
  BarChart3,
  Database,
  Clock,
  AlertTriangle,
  Package,
  Activity
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

const statusIcons = {
  under_review: Search,
  repair_in_progress: Wrench,
  repaired_ready: CheckCircle,
  delivered_to_customer: Truck,
};

const statusColors = {
  under_review: "bg-blue-100 text-blue-600",
  repair_in_progress: "bg-yellow-100 text-yellow-600",
  repaired_ready: "bg-green-100 text-green-600",
  delivered_to_customer: "bg-purple-100 text-purple-600",
};

export default function Dashboard() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Enhanced Header with Gradient */}
      <div className="relative overflow-hidden bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 text-white">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="relative px-6 py-8">
          <div className="flex justify-between items-center">
            <div className="space-y-2">
              <h1 className="text-4xl font-bold tracking-tight">
                Dashboard
              </h1>
              <p className="text-blue-100 text-lg">
                Comprehensive system overview and analytics
              </p>
            </div>
            <div className="hidden md:flex items-center space-x-6">
              <div className="text-center">
                <BarChart3 className="w-8 h-8 mx-auto mb-2 text-blue-200" />
                <p className="text-sm text-blue-100">Analytics</p>
              </div>
              <div className="text-center">
                <Database className="w-8 h-8 mx-auto mb-2 text-purple-200" />
                <p className="text-sm text-purple-100">Data</p>
              </div>
              <div className="text-center">
                <Clock className="w-8 h-8 mx-auto mb-2 text-indigo-200" />
                <p className="text-sm text-indigo-100">Real-time</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Tabs */}
      <div className="px-6 -mt-4 relative z-10">
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-3 bg-white/80 backdrop-blur-sm shadow-xl border-0 rounded-xl p-1">
            <TabsTrigger 
              value="overview" 
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-500 data-[state=active]:text-white font-medium transition-all duration-300 rounded-lg"
            >
              Overview
            </TabsTrigger>
            <TabsTrigger 
              value="analytics" 
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-indigo-500 data-[state=active]:text-white font-medium transition-all duration-300 rounded-lg"
            >
              Advanced Analytics
            </TabsTrigger>
            <TabsTrigger 
              value="backup" 
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-indigo-500 data-[state=active]:to-blue-500 data-[state=active]:text-white font-medium transition-all duration-300 rounded-lg"
            >
              Backup
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6 mt-6">
            <DashboardOverview />
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6 mt-6">
            <AdvancedDashboard />
          </TabsContent>

          <TabsContent value="backup" className="space-y-6 mt-6">
            <DataBackup />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function DashboardOverview() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Overview</h2>
          <p className="text-gray-600">Statistics and recent activities</p>
        </div>
      </div>
      <DashboardContent />
    </div>
  );
}

function DashboardContent() {
  const [, setLocation] = useLocation();
  const [deviceModalOpen, setDeviceModalOpen] = useState(false);
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  
  const { data: statusCounts = [], isLoading: isLoadingCounts } = useQuery({
    queryKey: ["/api/dashboard/status-counts"],
  });

  const { data: recentActivity = [], isLoading: isLoadingActivity } = useQuery({
    queryKey: ["/api/dashboard/recent-activity"],
  });

  const { data: recentDevices = [], isLoading: isLoadingDevices } = useQuery({
    queryKey: ["/api/devices"],
  });

  const { data: delayedDevicesData, isLoading: isLoadingDelayed } = useQuery({
    queryKey: ["/api/dashboard/delayed-devices-count"],
  });

  const { data: replacementIssuedData, isLoading: isLoadingReplacement } = useQuery({
    queryKey: ["/api/dashboard/replacement-issued-count"],
  });

  const handleStatusClick = (status: string) => {
    // Convert status to proper format for URL
    const statusLabel = status.split('_').map((word: string) => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
    
    console.log('Dashboard click:', { status, statusLabel, url: `/devices?status=${encodeURIComponent(statusLabel)}` });
    setLocation(`/devices?status=${encodeURIComponent(statusLabel)}`);
  };

  const handleDelayedDevicesClick = () => {
    setLocation('/devices?filter=delayed');
  };

  const handleReplacementIssuedClick = () => {
    setLocation('/devices?filter=replacement-issued');
  };

  // Quick Actions handlers
  const handleRegisterDevice = () => {
    setDeviceModalOpen(true);
  };

  const handleCreateAgentTicket = () => {
    setTicketModalOpen(true);
  };

  const handleSearchDevices = () => {
    setLocation('/devices');
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'status_change':
        return CheckCircle2;
      case 'ticket_created':
        return Ticket;
      case 'delivery_made':
        return Truck;
      default:
        return FileText;
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'status_change':
        return "bg-green-100 text-green-600";
      case 'ticket_created':
        return "bg-blue-100 text-blue-600";
      case 'delivery_made':
        return "bg-purple-100 text-purple-600";
      default:
        return "bg-gray-100 text-gray-600";
    }
  };

  return (
    <div className="space-y-8">
      {/* Enhanced Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statusCounts.map((status: any) => {
          const Icon = statusIcons[status.status as keyof typeof statusIcons];
          const colorClass = statusColors[status.status as keyof typeof statusColors];
          
          return (
            <Card 
              key={status.status} 
              className="group cursor-pointer hover:shadow-xl hover:scale-105 transition-all duration-300 bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-blue-200/50"
              onClick={() => handleStatusClick(status.status)}
            >
              <CardContent className="p-6 relative overflow-hidden">
                {/* Background gradient */}
                <div className="absolute inset-0 bg-gradient-to-br from-white/50 to-transparent"></div>
                
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colorClass} shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                      {Icon && <Icon className="w-6 h-6" />}
                    </div>
                    <span className="text-3xl font-bold text-gray-900 group-hover:text-blue-600 transition-colors duration-300">
                      {status.count}
                    </span>
                  </div>
                  
                  <h3 className="text-sm font-semibold text-gray-800 mb-2">
                    {status.status.split('_').map((word: string) => 
                      word.charAt(0).toUpperCase() + word.slice(1)
                    ).join(' ')}
                  </h3>
                  
                  <p className="text-xs text-gray-600 leading-relaxed">{status.description}</p>
                  
                  <div className="mt-3 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-1 group-hover:translate-y-0">
                    <div className="flex items-center text-xs text-blue-600 font-medium">
                      <span>Click to view devices</span>
                      <span className="ml-1 group-hover:translate-x-1 transition-transform duration-300">→</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Enhanced Alert Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Delayed Devices Alert Card */}
        <Card 
          className="group border-0 cursor-pointer hover:shadow-xl hover:scale-105 transition-all duration-300 bg-gradient-to-br from-orange-50 to-amber-50 hover:from-orange-100 hover:to-amber-100 shadow-lg hover:shadow-orange-200/50"
          onClick={handleDelayedDevicesClick}
        >
          <CardContent className="p-6 relative overflow-hidden">
            {/* Animated background pattern */}
            <div className="absolute inset-0 bg-gradient-to-br from-orange-400/5 to-amber-400/5"></div>
            <div className="absolute -top-4 -right-4 w-24 h-24 bg-gradient-to-br from-orange-200/20 to-amber-200/20 rounded-full blur-xl group-hover:scale-150 transition-transform duration-500"></div>
            
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-gradient-to-br from-orange-100 to-amber-100 text-orange-600 shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                  <AlertTriangle className="w-7 h-7" />
                </div>
                <span className="text-4xl font-bold text-orange-900 group-hover:text-orange-700 transition-colors duration-300">
                  {isLoadingDelayed ? (
                    <span className="animate-pulse">...</span>
                  ) : (
                    delayedDevicesData?.count || 0
                  )}
                </span>
              </div>
              
              <h3 className="text-base font-bold text-orange-800 mb-2">
                Delayed Devices
              </h3>
              <p className="text-sm text-orange-700 leading-relaxed">
                Devices pending update for over 10 business days
              </p>
              
              <div className="mt-4 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-2 group-hover:translate-y-0">
                <div className="flex items-center text-sm text-orange-800 font-semibold">
                  <span>Click to view delayed devices</span>
                  <span className="ml-2 group-hover:translate-x-1 transition-transform duration-300">→</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Replacement Issued Devices Card */}
        <Card 
          className="group border-0 cursor-pointer hover:shadow-xl hover:scale-105 transition-all duration-300 bg-gradient-to-br from-purple-50 to-indigo-50 hover:from-purple-100 hover:to-indigo-100 shadow-lg hover:shadow-purple-200/50"
          onClick={handleReplacementIssuedClick}
        >
          <CardContent className="p-6 relative overflow-hidden">
            {/* Animated background pattern */}
            <div className="absolute inset-0 bg-gradient-to-br from-purple-400/5 to-indigo-400/5"></div>
            <div className="absolute -top-4 -right-4 w-24 h-24 bg-gradient-to-br from-purple-200/20 to-indigo-200/20 rounded-full blur-xl group-hover:scale-150 transition-transform duration-500"></div>
            
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-gradient-to-br from-purple-100 to-indigo-100 text-purple-600 shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                  <Package className="w-7 h-7" />
                </div>
                <span className="text-4xl font-bold text-purple-900 group-hover:text-purple-700 transition-colors duration-300">
                  {isLoadingReplacement ? (
                    <span className="animate-pulse">...</span>
                  ) : (
                    replacementIssuedData?.count || 0
                  )}
                </span>
              </div>
              
              <h3 className="text-base font-bold text-purple-800 mb-2">
                Replacement Issued
              </h3>
              <p className="text-sm text-purple-700 leading-relaxed">
                Devices with replacement issued to customer
              </p>
              
              <div className="mt-4 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-2 group-hover:translate-y-0">
                <div className="flex items-center text-sm text-purple-800 font-semibold">
                  <span>Click to view replacement devices</span>
                  <span className="ml-2 group-hover:translate-x-1 transition-transform duration-300">→</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Enhanced Recent Devices */}
        <div className="lg:col-span-2">
          <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
            <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-t-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center">
                    <FileText className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-lg font-bold text-gray-900">Recent Devices</CardTitle>
                    <p className="text-sm text-gray-600">Latest device updates</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={exportDevicesCSV}
                    className="border-blue-200 hover:bg-blue-50 hover:border-blue-300 transition-all duration-200"
                  >
                    <Download className="w-4 h-4 mr-1" />
                    Export
                  </Button>
                  <Button variant="default" size="sm" asChild className="bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600">
                    <Link href="/devices">
                      View All
                    </Link>
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {isLoadingDevices ? (
                <div className="flex items-center justify-center py-12">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <div className="text-gray-500 font-medium">Loading devices...</div>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gradient-to-r from-slate-50 to-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="text-left py-4 px-6 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Device
                        </th>
                        <th className="text-left py-4 px-6 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Customer
                        </th>
                        <th className="text-left py-4 px-6 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="text-left py-4 px-6 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Updated
                        </th>
                        <th className="text-left py-4 px-6 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {recentDevices.slice(0, 5).map((device: any) => (
                        <tr key={device.id} className="hover:bg-gradient-to-r hover:from-blue-50/50 hover:to-indigo-50/50 transition-all duration-200">
                          <td className="py-4 px-6">
                            <div>
                              <p className="text-sm font-semibold text-gray-900">
                                {device.model}
                              </p>
                              <p className="text-xs text-gray-500">
                                SN: {device.serialNumber}
                              </p>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <div>
                              <p className="text-sm font-semibold text-gray-900">
                                {device.customer?.name || 'Unknown'}
                              </p>
                              <p className="text-xs text-gray-500">
                                {device.customer?.email || 'No email'}
                              </p>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <StatusBadge status={device.status} />
                          </td>
                          <td className="py-4 px-6">
                            <p className="text-sm text-gray-900 font-medium">
                              {formatDistanceToNow(new Date(device.updatedAt || device.createdAt), { addSuffix: true })}
                            </p>
                          </td>
                          <td className="py-4 px-6">
                            <Button
                              variant="outline"
                              size="sm"
                              asChild
                              className="border-blue-200 hover:bg-blue-50 hover:border-blue-300 hover:scale-105 transition-all duration-200"
                            >
                              <Link href={`/devices/${device.id}`}>
                                <Eye className="w-4 h-4 mr-1" />
                                View
                              </Link>
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions & Recent Activity */}
        <div className="space-y-6">
          {/* Enhanced Quick Actions */}
          <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
            <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-t-lg">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-white" />
                </div>
                <div>
                  <CardTitle className="text-lg font-bold text-gray-900">Quick Actions</CardTitle>
                  <p className="text-sm text-gray-600">Common tasks</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-3">
                <Button
                  variant="outline"
                  className="group w-full flex items-center justify-between border-green-200 hover:bg-green-50 hover:border-green-300 hover:scale-105 transition-all duration-200"
                  onClick={handleRegisterDevice}
                >
                  <div className="flex items-center">
                    <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center mr-3 group-hover:bg-green-200 transition-colors">
                      <Plus className="w-4 h-4 text-green-600" />
                    </div>
                    <span className="text-sm font-medium text-gray-900">Register Device</span>
                  </div>
                  <span className="text-gray-400 group-hover:text-green-600 group-hover:translate-x-1 transition-all duration-200">→</span>
                </Button>
                
                <Button
                  variant="outline"
                  className="group w-full flex items-center justify-between border-blue-200 hover:bg-blue-50 hover:border-blue-300 hover:scale-105 transition-all duration-200"
                  onClick={handleCreateAgentTicket}
                >
                  <div className="flex items-center">
                    <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center mr-3 group-hover:bg-blue-200 transition-colors">
                      <Ticket className="w-4 h-4 text-blue-600" />
                    </div>
                    <span className="text-sm font-medium text-gray-900">Create Agent Ticket</span>
                  </div>
                  <span className="text-gray-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all duration-200">→</span>
                </Button>
                
                <Button
                  variant="outline"
                  className="group w-full flex items-center justify-between border-purple-200 hover:bg-purple-50 hover:border-purple-300 hover:scale-105 transition-all duration-200"
                  onClick={handleSearchDevices}
                >
                  <div className="flex items-center">
                    <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center mr-3 group-hover:bg-purple-200 transition-colors">
                      <Search className="w-4 h-4 text-purple-600" />
                    </div>
                    <span className="text-sm font-medium text-gray-900">Search Devices</span>
                  </div>
                  <span className="text-gray-400 group-hover:text-purple-600 group-hover:translate-x-1 transition-all duration-200">→</span>
                </Button>
                
                <Button
                  variant="outline"
                  className="group w-full flex items-center justify-between border-indigo-200 hover:bg-indigo-50 hover:border-indigo-300 hover:scale-105 transition-all duration-200"
                  onClick={exportDevicesCSV}
                >
                  <div className="flex items-center">
                    <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center mr-3 group-hover:bg-indigo-200 transition-colors">
                      <Download className="w-4 h-4 text-indigo-600" />
                    </div>
                    <span className="text-sm font-medium text-gray-900">Export Report</span>
                  </div>
                  <span className="text-gray-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all duration-200">→</span>
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Notifications Panel */}
          <NotificationsPanel maxHeight="300px" compact={true} />

          {/* Enhanced Recent Activity */}
          <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
            <CardHeader className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-t-lg">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center">
                  <Activity className="w-5 h-5 text-white" />
                </div>
                <div>
                  <CardTitle className="text-lg font-bold text-gray-900">Recent Activity</CardTitle>
                  <p className="text-sm text-gray-600">Latest updates</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              {isLoadingActivity ? (
                <div className="flex items-center justify-center py-8">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-600 mx-auto mb-4"></div>
                    <div className="text-gray-500 font-medium">Loading activity...</div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentActivity.slice(0, 4).map((activity: any, index: number) => {
                    const Icon = getActivityIcon(activity.type);
                    const colorClass = getActivityColor(activity.type);
                    
                    return (
                      <div key={index} className="group flex items-start space-x-3 p-3 rounded-lg hover:bg-amber-50/50 transition-all duration-200">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${colorClass} group-hover:scale-110 transition-transform duration-200`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900 leading-relaxed">
                            {activity.description}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
                            {activity.user && (
                              <span className="text-amber-600 font-medium">
                                {` by ${activity.user}`}
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                  <Button 
                    variant="default" 
                    size="sm" 
                    className="w-full mt-4 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 border-0"
                    onClick={() => setLocation('/activity')}
                  >
                    View All Activity
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Modals */}
      <DeviceModal
        open={deviceModalOpen}
        onOpenChange={setDeviceModalOpen}
      />
      <TicketModal
        open={ticketModalOpen}
        onOpenChange={setTicketModalOpen}
      />
    </div>
  );
}
