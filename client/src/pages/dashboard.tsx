import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  TrendingUp, TrendingDown, Monitor, Users, 
  Package, Clock, CheckCircle, XCircle, 
  AlertTriangle, Wrench, Shield, Target
} from 'lucide-react';

// Helper functions
const safeArray = (value: any) => Array.isArray(value) ? value : [];
const safeNumber = (value: any) => value ? Number(value) : 0;
const safeString = (value: any) => value ? String(value) : '';

const formatPercentage = (value: number): string => {
  return `${value.toFixed(1)}%`;
};

interface DashboardStats {
  totalDevices: number;
  totalCustomers: number;
  totalTickets: number;
  deviceStats: {
    underReview: number;
    repairInProgress: number;
    repairedReady: number;
    deliveredToCustomer: number;
    delayedDevices: number;
  };
  warrantyStats: {
    underWarranty: number;
    warrantyExpired: number;
    extendedWarranty: number;
  };
  ticketStats: {
    open: number;
    inProgress: number;
    resolved: number;
    closed: number;
  };
  avgRepairTime: number;
  topIssues: Array<{
    issue: string;
    count: number;
    percentage: number;
  }>;
}

export default function Dashboard() {
  const [dateRange, setDateRange] = useState('30'); // Last 30 days

  // Fetch dashboard data
  const { data: devices = [], isLoading: devicesLoading } = useQuery({
    queryKey: ['/api/devices'],
    queryFn: () => apiRequest('GET', '/api/devices'),
  });

  const { data: customers = [], isLoading: customersLoading } = useQuery({
    queryKey: ['/api/customers'],
    queryFn: () => apiRequest('GET', '/api/customers'),
  });

  const { data: tickets = [], isLoading: ticketsLoading } = useQuery({
    queryKey: ['/api/agent-tickets'],
    queryFn: () => apiRequest('GET', '/api/agent-tickets'),
  });

  // Calculate dashboard statistics
  const stats = useMemo((): DashboardStats => {
    const devicesArray = safeArray(devices);
    const customersArray = safeArray(customers);
    const ticketsArray = safeArray(tickets);

    // Device statistics by status
    const deviceStats = {
      underReview: devicesArray.filter(d => d.status === 'under_review').length,
      repairInProgress: devicesArray.filter(d => d.status === 'repair_in_progress').length,
      repairedReady: devicesArray.filter(d => d.status === 'repaired_ready').length,
      deliveredToCustomer: devicesArray.filter(d => d.status === 'delivered_to_customer').length,
      delayedDevices: devicesArray.filter(d => {
        const daysSinceReceived = Math.floor((Date.now() - new Date(d.receivedDate).getTime()) / (1000 * 60 * 60 * 24));
        return daysSinceReceived > 10;
      }).length,
    };

    // Warranty statistics
    const warrantyStats = {
      underWarranty: devicesArray.filter(d => d.warrantyStatus === 'under_warranty').length,
      warrantyExpired: devicesArray.filter(d => d.warrantyStatus === 'warranty_expired').length,
      extendedWarranty: devicesArray.filter(d => d.warrantyStatus === 'extended_warranty').length,
    };

    // Ticket statistics
    const ticketStats = {
      open: ticketsArray.filter(t => t.status === 'open').length,
      inProgress: ticketsArray.filter(t => t.status === 'in_progress').length,
      resolved: ticketsArray.filter(t => t.status === 'resolved').length,
      closed: ticketsArray.filter(t => t.status === 'closed').length,
    };

    // Calculate average repair time
    const completedDevices = devicesArray.filter(d => d.status === 'delivered_to_customer');
    const totalRepairTime = completedDevices.reduce((sum, device) => {
      const repairTime = Math.floor((Date.now() - new Date(device.receivedDate).getTime()) / (1000 * 60 * 60 * 24));
      return sum + repairTime;
    }, 0);
    const avgRepairTime = completedDevices.length > 0 ? totalRepairTime / completedDevices.length : 0;

    // Calculate top issues from tickets
    const issueCount = new Map<string, number>();
    ticketsArray.forEach(ticket => {
      const issue = ticket.subject || 'Unknown Issue';
      issueCount.set(issue, (issueCount.get(issue) || 0) + 1);
    });

    const topIssues = Array.from(issueCount.entries())
      .map(([issue, count]) => ({
        issue,
        count,
        percentage: ticketsArray.length > 0 ? (count / ticketsArray.length) * 100 : 0
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      totalDevices: devicesArray.length,
      totalCustomers: customersArray.length,
      totalTickets: ticketsArray.length,
      deviceStats,
      warrantyStats,
      ticketStats,
      avgRepairTime,
      topIssues,
    };
  }, [devices, customers, tickets]);

  const isLoading = devicesLoading || customersLoading || ticketsLoading;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Warranty Dashboard</h1>
          <p className="text-gray-500">Overview of device warranty management</p>
        </div>
        <div className="flex items-center space-x-2">
          <select 
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="365">Last year</option>
          </select>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Devices</CardTitle>
            <Monitor className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalDevices}</div>
            <div className="flex items-center text-xs text-blue-600">
              <Package className="h-3 w-3 mr-1" />
              Under warranty management
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Customers</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalCustomers}</div>
            <div className="flex items-center text-xs text-gray-600">
              <Target className="h-3 w-3 mr-1" />
              Active customer base
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Agent Tickets</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalTickets}</div>
            <div className="flex items-center text-xs text-gray-600">
              <Clock className="h-3 w-3 mr-1" />
              {stats.ticketStats.open} open tickets
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Repair Time</CardTitle>
            <Wrench className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{Math.round(stats.avgRepairTime)} days</div>
            <div className="flex items-center text-xs text-gray-600">
              <CheckCircle className="h-3 w-3 mr-1" />
              Average completion time
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Device Status Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Device Status Overview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Total Devices</span>
              <span className="text-2xl font-bold">{stats.totalDevices}</span>
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Completion Rate</span>
                <span className="font-semibold">
                  {formatPercentage(stats.totalDevices > 0 ? (stats.deviceStats.deliveredToCustomer / stats.totalDevices) * 100 : 0)}
                </span>
              </div>
              <Progress value={stats.totalDevices > 0 ? (stats.deviceStats.deliveredToCustomer / stats.totalDevices) * 100 : 0} className="h-2" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Under Review</span>
                  <Badge variant="secondary">{stats.deviceStats.underReview}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Repair in Progress</span>
                  <Badge variant="default" className="bg-blue-100 text-blue-800">
                    {stats.deviceStats.repairInProgress}
                  </Badge>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Repaired Ready</span>
                  <Badge variant="default" className="bg-green-100 text-green-800">{stats.deviceStats.repairedReady}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Delivered</span>
                  <Badge variant="outline">{stats.deviceStats.deliveredToCustomer}</Badge>
                </div>
              </div>
            </div>
            
            {stats.deviceStats.delayedDevices > 0 && (
              <div className="mt-4 p-3 bg-orange-50 rounded-lg">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-orange-700">Delayed Devices</span>
                  <Badge variant="destructive">{stats.deviceStats.delayedDevices}</Badge>
                </div>
                <p className="text-xs text-orange-600 mt-1">Devices delayed more than 10 days</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Warranty Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Total Warranties</span>
              <span className="text-2xl font-bold">{stats.warrantyStats.underWarranty + stats.warrantyStats.warrantyExpired + stats.warrantyStats.extendedWarranty}</span>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Under Warranty</span>
                  <Badge variant="default" className="bg-green-100 text-green-800">
                    {stats.warrantyStats.underWarranty}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Expired</span>
                  <Badge variant="destructive">{stats.warrantyStats.warrantyExpired}</Badge>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Extended</span>
                  <Badge variant="outline">{stats.warrantyStats.extendedWarranty}</Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Issues */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Top Issues Reported</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {stats.topIssues.length > 0 ? (
              stats.topIssues.map((issue, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="flex items-center justify-center w-8 h-8 bg-red-100 text-red-600 rounded-full font-semibold">
                      {index + 1}
                    </div>
                    <div>
                      <div className="font-medium">{issue.issue}</div>
                      <div className="text-sm text-gray-500">{issue.count} reported cases</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold">{formatPercentage(issue.percentage)}</div>
                    <div className="text-sm text-gray-500">of total issues</div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                No issues reported yet
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}