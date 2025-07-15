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
  Package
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
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600">Comprehensive overview of system status</p>
        </div>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="analytics">Advanced Analytics</TabsTrigger>
          <TabsTrigger value="backup">Backup</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <DashboardOverview />
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <AdvancedDashboard />
        </TabsContent>

        <TabsContent value="backup" className="space-y-6">
          <DataBackup />
        </TabsContent>
      </Tabs>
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
      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statusCounts.map((status: any) => {
          const Icon = statusIcons[status.status as keyof typeof statusIcons];
          const colorClass = statusColors[status.status as keyof typeof statusColors];
          
          return (
            <Card 
              key={status.status} 
              className="cursor-pointer hover:bg-gray-50 transition-colors duration-200"
              onClick={() => handleStatusClick(status.status)}
            >
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${colorClass}`}>
                    {Icon && <Icon className="w-5 h-5" />}
                  </div>
                  <span className="text-2xl font-semibold text-gray-900">
                    {status.count}
                  </span>
                </div>
                <h3 className="text-sm font-medium text-gray-800 mb-1">
                  {status.status.split('_').map((word: string) => 
                    word.charAt(0).toUpperCase() + word.slice(1)
                  ).join(' ')}
                </h3>
                <p className="text-xs text-gray-500">{status.description}</p>
                <div className="mt-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                  <p className="text-xs text-blue-600">Click to view devices</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Alert Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Delayed Devices Alert Card */}
        <Card 
          className="border-orange-200 bg-orange-50 cursor-pointer hover:bg-orange-100 transition-colors duration-200"
          onClick={handleDelayedDevicesClick}
        >
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-orange-100 text-orange-600">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <span className="text-2xl font-semibold text-orange-900">
                {isLoadingDelayed ? (
                  <span className="animate-pulse">...</span>
                ) : (
                  delayedDevicesData?.count || 0
                )}
              </span>
            </div>
            <h3 className="text-sm font-medium text-orange-800 mb-1">
              Delayed Devices
            </h3>
            <p className="text-xs text-orange-600">
              Devices pending update for over 10 business days
            </p>
            <div className="mt-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
              <p className="text-xs text-orange-700">Click to view delayed devices</p>
            </div>
          </CardContent>
        </Card>

        {/* Replacement Issued Devices Card */}
        <Card 
          className="border-purple-200 bg-purple-50 cursor-pointer hover:bg-purple-100 transition-colors duration-200"
          onClick={handleReplacementIssuedClick}
        >
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-purple-100 text-purple-600">
                <Package className="w-5 h-5" />
              </div>
              <span className="text-2xl font-semibold text-purple-900">
                {isLoadingReplacement ? (
                  <span className="animate-pulse">...</span>
                ) : (
                  replacementIssuedData?.count || 0
                )}
              </span>
            </div>
            <h3 className="text-sm font-medium text-purple-800 mb-1">
              Replacement Issued
            </h3>
            <p className="text-xs text-purple-600">
              Devices with replacement issued to customer
            </p>
            <div className="mt-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
              <p className="text-xs text-purple-700">Click to view replacement devices</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Devices */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Recent Devices</CardTitle>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={exportDevicesCSV}
                  >
                    <Download className="w-4 h-4 mr-1" />
                    Export
                  </Button>
                  <Button variant="link" size="sm" asChild>
                    <Link href="/devices">
                      View All
                    </Link>
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {isLoadingDevices ? (
                <div className="flex items-center justify-center py-8">
                  <div className="text-gray-500">Loading devices...</div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Device
                        </th>
                        <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Customer
                        </th>
                        <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Updated
                        </th>
                        <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {recentDevices.slice(0, 5).map((device: any) => (
                        <tr key={device.id} className="hover:bg-gray-50">
                          <td className="py-4 px-4">
                            <div>
                              <p className="text-sm font-medium text-gray-900">
                                {device.model}
                              </p>
                              <p className="text-xs text-gray-500">
                                SN: {device.serialNumber}
                              </p>
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <div>
                              <p className="text-sm text-gray-900">
                                {device.customer?.name}
                              </p>
                              <p className="text-xs text-gray-500">
                                {device.customer?.email}
                              </p>
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <StatusBadge status={device.status} />
                          </td>
                          <td className="py-4 px-4">
                            <p className="text-sm text-gray-900">
                              {formatDistanceToNow(new Date(device.updatedAt || device.createdAt), { addSuffix: true })}
                            </p>
                          </td>
                          <td className="py-4 px-4">
                            <Button variant="ghost" size="sm" asChild>
                              <Link href={`/devices/${device.id}`}>
                                <Eye className="w-4 h-4" />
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
          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <Button
                  variant="outline"
                  className="w-full flex items-center justify-between"
                  onClick={handleRegisterDevice}
                >
                  <div className="flex items-center">
                    <Plus className="w-4 h-4 text-blue-600 mr-3" />
                    <span className="text-sm text-gray-900">Register Device</span>
                  </div>
                  <span className="text-gray-400">→</span>
                </Button>
                
                <Button
                  variant="outline"
                  className="w-full flex items-center justify-between"
                  onClick={handleCreateAgentTicket}
                >
                  <div className="flex items-center">
                    <Ticket className="w-4 h-4 text-blue-600 mr-3" />
                    <span className="text-sm text-gray-900">Create Agent Ticket</span>
                  </div>
                  <span className="text-gray-400">→</span>
                </Button>
                
                <Button
                  variant="outline"
                  className="w-full flex items-center justify-between"
                  onClick={handleSearchDevices}
                >
                  <div className="flex items-center">
                    <Search className="w-4 h-4 text-blue-600 mr-3" />
                    <span className="text-sm text-gray-900">Search Devices</span>
                  </div>
                  <span className="text-gray-400">→</span>
                </Button>
                
                <Button
                  variant="outline"
                  className="w-full flex items-center justify-between"
                  onClick={exportDevicesCSV}
                >
                  <div className="flex items-center">
                    <Download className="w-4 h-4 text-blue-600 mr-3" />
                    <span className="text-sm text-gray-900">Export Report</span>
                  </div>
                  <span className="text-gray-400">→</span>
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Notifications Panel */}
          <NotificationsPanel maxHeight="300px" compact={true} />

          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingActivity ? (
                <div className="flex items-center justify-center py-8">
                  <div className="text-gray-500">Loading activity...</div>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentActivity.slice(0, 4).map((activity: any, index: number) => {
                    const Icon = getActivityIcon(activity.type);
                    const colorClass = getActivityColor(activity.type);
                    
                    return (
                      <div key={index} className="flex items-start space-x-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${colorClass}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm text-gray-900">
                            {activity.description}
                          </p>
                          <p className="text-xs text-gray-500">
                            {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
                            {activity.user && ` by ${activity.user}`}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                  <Button 
                    variant="link" 
                    size="sm" 
                    className="mt-4"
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
