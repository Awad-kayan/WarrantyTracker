import { NotificationsPanel } from "@/components/notifications-panel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { format } from 'date-fns';
import { 
  AlertTriangle, 
  Clock, 
  Package, 
  User, 
  TrendingUp,
  Bell,
  ExternalLink
} from "lucide-react";

interface NotificationStats {
  total: number;
  high: number;
  medium: number;
  low: number;
  delayedDevices: number;
  overdueTickets: number;
  technicianOverload: number;
}

export default function NotificationsPage() {
  const { data: notifications = [] } = useQuery({
    queryKey: ["/api/notifications"],
    refetchInterval: 5 * 60 * 1000,
  });

  const stats: NotificationStats = {
    total: notifications.length,
    high: notifications.filter((n: any) => n.priority === 'high').length,
    medium: notifications.filter((n: any) => n.priority === 'medium').length,
    low: notifications.filter((n: any) => n.priority === 'low').length,
    delayedDevices: notifications.filter((n: any) => n.type === 'delayed_device').length,
    overdueTickets: notifications.filter((n: any) => n.type === 'overdue_ticket').length,
    technicianOverload: notifications.filter((n: any) => n.type === 'technician_overload').length,
  };

  return (
    <div className="space-y-6">
      {/* Header with Gradient Background */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-rose-600 via-pink-600 to-purple-700 p-8 text-white shadow-2xl">
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-12 -translate-x-12"></div>
        
        <div className="relative z-10 flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold tracking-tight mb-2 bg-gradient-to-r from-white to-rose-100 bg-clip-text text-transparent">
              Notifications
            </h1>
            <p className="text-rose-100 text-lg">
              Monitor system alerts and bottlenecks
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Badge className="bg-white/20 backdrop-blur-sm border-white/30 text-white">
              Last updated: {format(new Date(), "p")}
            </Badge>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Notifications</CardTitle>
            <Bell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">
              {stats.total === 0 ? 'All clear' : 'Require attention'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">High Priority</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.high}</div>
            <p className="text-xs text-muted-foreground">
              {stats.high === 0 ? 'No urgent issues' : 'Urgent action needed'}
            </p>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:bg-orange-50 transition-colors">
          <Link href="/devices?filter=delayed">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Delayed Devices</CardTitle>
              <Package className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">{stats.delayedDevices}</div>
              <p className="text-xs text-muted-foreground">
                Over 10 business days stale
              </p>
              <div className="flex items-center mt-2 text-xs text-orange-600">
                <ExternalLink className="h-3 w-3 mr-1" />
                Click to view filtered list
              </div>
            </CardContent>
          </Link>
        </Card>

        <Card className="cursor-pointer hover:bg-yellow-50 transition-colors">
          <Link href="/tickets?filter=overdue">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Overdue Tickets</CardTitle>
              <Clock className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">{stats.overdueTickets}</div>
              <p className="text-xs text-muted-foreground">
                Over 7 days without response
              </p>
              <div className="flex items-center mt-2 text-xs text-yellow-600">
                <ExternalLink className="h-3 w-3 mr-1" />
                Click to view filtered list
              </div>
            </CardContent>
          </Link>
        </Card>
      </div>

      {/* Priority Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Priority Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <span className="text-sm font-medium">High Priority</span>
                </div>
                <Badge className="bg-red-100 text-red-800">{stats.high}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                  <span className="text-sm font-medium">Medium Priority</span>
                </div>
                <Badge className="bg-yellow-100 text-yellow-800">{stats.medium}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                  <span className="text-sm font-medium">Low Priority</span>
                </div>
                <Badge className="bg-blue-100 text-blue-800">{stats.low}</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Notification Types</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Package className="h-4 w-4 text-orange-500" />
                  <span className="text-sm font-medium">Delayed Devices</span>
                </div>
                <Badge variant="outline">{stats.delayedDevices}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Clock className="h-4 w-4 text-yellow-500" />
                  <span className="text-sm font-medium">Overdue Tickets</span>
                </div>
                <Badge variant="outline">{stats.overdueTickets}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <User className="h-4 w-4 text-blue-500" />
                  <span className="text-sm font-medium">Workload Alerts</span>
                </div>
                <Badge variant="outline">{stats.technicianOverload}</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">System Health</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Overall Status</span>
                <Badge className={
                  stats.high > 0 ? 'bg-red-100 text-red-800' :
                  stats.medium > 0 ? 'bg-yellow-100 text-yellow-800' :
                  'bg-green-100 text-green-800'
                }>
                  {stats.high > 0 ? 'Critical' : 
                   stats.medium > 0 ? 'Warning' : 
                   'Good'}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Auto-refresh</span>
                <Badge variant="outline" className="text-xs">
                  5 min
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Response Time</span>
                <Badge variant="outline" className="text-xs">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  Normal
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Notifications List */}
      <NotificationsPanel 
        maxHeight="600px"
        showTitle={false}
        className="w-full"
      />
    </div>
  );
}