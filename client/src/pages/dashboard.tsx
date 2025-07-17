import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useLocation } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { LoadingSpinner, LoadingOverlay } from '@/components/ui/loading-spinner';
import { 
  TrendingUp, TrendingDown, Monitor, Users, 
  Package, Clock, CheckCircle, XCircle, 
  AlertTriangle, Wrench, Shield, Target, 
  Plus, Ticket, ArrowRight, Activity,
  Calendar, BarChart3, Zap, Star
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
  const [, setLocation] = useLocation();

  // Handle quick action clicks
  const handleRegisterDevice = () => {
    setLocation('/devices');
  };

  const handleCreateTicket = () => {
    setLocation('/tickets');
  };

  const handleViewDevices = () => {
    setLocation('/devices');
  };

  const handleViewReplacementDevices = () => {
    setLocation('/devices?filter=replacement-issued');
  };

  const handleExportReport = () => {
    setLocation('/reports');
  };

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
      replacementIssued: devicesArray.filter(d => d.replacementIssued && d.status !== 'delivered_to_customer').length,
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
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
        <div className="flex items-center justify-center h-screen">
          <LoadingSpinner size="lg" text="Loading dashboard data..." />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Enhanced Header with Modern Design */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 opacity-95"></div>
        <div className="absolute inset-0 bg-white/5 backdrop-blur-sm"></div>
        
        <div className="relative z-10">
          <div className="container mx-auto px-4 py-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shadow-lg">
                  <Activity className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h1 className="text-4xl font-bold tracking-tight text-white mb-2">
                    📊 Warranty Dashboard
                  </h1>
                  <p className="text-blue-100 text-lg font-medium">
                    Real-time analytics and performance insights
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-4">
                <select 
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="px-4 py-2 bg-white/20 backdrop-blur-sm border border-white/30 rounded-lg text-white font-medium focus:outline-none focus:ring-2 focus:ring-white/50 hover:bg-white/30 transition-all duration-200"
                >
                  <option value="7" className="text-gray-800">Last 7 days</option>
                  <option value="30" className="text-gray-800">Last 30 days</option>
                  <option value="90" className="text-gray-800">Last 90 days</option>
                  <option value="365" className="text-gray-800">Last year</option>
                </select>
                <Button 
                  onClick={handleExportReport}
                  className="bg-white/20 backdrop-blur-sm border border-white/30 text-white hover:bg-white/30 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
                >
                  <Calendar className="w-4 h-4 mr-2" />
                  Export Report
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8 space-y-8">

        {/* Enhanced Key Metrics with Modern Design */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="group border-0 shadow-lg hover:shadow-xl transition-all duration-300 bg-gradient-to-br from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100">
            <CardContent className="p-6 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-400/5 to-indigo-400/5"></div>
              <div className="absolute -top-4 -right-4 w-24 h-24 bg-gradient-to-br from-blue-200/20 to-indigo-200/20 rounded-full blur-xl group-hover:scale-150 transition-transform duration-500"></div>
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-600 shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                    <Monitor className="w-7 h-7" />
                  </div>
                  <span className="text-4xl font-bold text-blue-900 group-hover:text-blue-700 transition-colors duration-300">
                    {stats.totalDevices}
                  </span>
                </div>
                <h3 className="text-base font-bold text-blue-800 mb-2">Total Devices</h3>
                <p className="text-sm text-blue-700 leading-relaxed">Under warranty management</p>
                <div className="mt-3 flex items-center text-xs text-blue-600 font-medium">
                  <Package className="w-3 h-3 mr-1" />
                  <span>Active monitoring</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="group border-0 shadow-lg hover:shadow-xl transition-all duration-300 bg-gradient-to-br from-green-50 to-emerald-50 hover:from-green-100 hover:to-emerald-100">
            <CardContent className="p-6 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-green-400/5 to-emerald-400/5"></div>
              <div className="absolute -top-4 -right-4 w-24 h-24 bg-gradient-to-br from-green-200/20 to-emerald-200/20 rounded-full blur-xl group-hover:scale-150 transition-transform duration-500"></div>
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-gradient-to-br from-green-100 to-emerald-100 text-green-600 shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                    <Users className="w-7 h-7" />
                  </div>
                  <span className="text-4xl font-bold text-green-900 group-hover:text-green-700 transition-colors duration-300">
                    {stats.totalCustomers}
                  </span>
                </div>
                <h3 className="text-base font-bold text-green-800 mb-2">Total Customers</h3>
                <p className="text-sm text-green-700 leading-relaxed">Active customer base</p>
                <div className="mt-3 flex items-center text-xs text-green-600 font-medium">
                  <Target className="w-3 h-3 mr-1" />
                  <span>Service network</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="group border-0 shadow-lg hover:shadow-xl transition-all duration-300 bg-gradient-to-br from-purple-50 to-violet-50 hover:from-purple-100 hover:to-violet-100">
            <CardContent className="p-6 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-purple-400/5 to-violet-400/5"></div>
              <div className="absolute -top-4 -right-4 w-24 h-24 bg-gradient-to-br from-purple-200/20 to-violet-200/20 rounded-full blur-xl group-hover:scale-150 transition-transform duration-500"></div>
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-gradient-to-br from-purple-100 to-violet-100 text-purple-600 shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                    <Ticket className="w-7 h-7" />
                  </div>
                  <span className="text-4xl font-bold text-purple-900 group-hover:text-purple-700 transition-colors duration-300">
                    {stats.totalTickets}
                  </span>
                </div>
                <h3 className="text-base font-bold text-purple-800 mb-2">Agent Tickets</h3>
                <p className="text-sm text-purple-700 leading-relaxed">Support communications</p>
                <div className="mt-3 flex items-center text-xs text-purple-600 font-medium">
                  <AlertTriangle className="w-3 h-3 mr-1" />
                  <span>{stats.ticketStats.open} open tickets</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="group border-0 shadow-lg hover:shadow-xl transition-all duration-300 bg-gradient-to-br from-orange-50 to-amber-50 hover:from-orange-100 hover:to-amber-100">
            <CardContent className="p-6 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-orange-400/5 to-amber-400/5"></div>
              <div className="absolute -top-4 -right-4 w-24 h-24 bg-gradient-to-br from-orange-200/20 to-amber-200/20 rounded-full blur-xl group-hover:scale-150 transition-transform duration-500"></div>
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-gradient-to-br from-orange-100 to-amber-100 text-orange-600 shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                    <Clock className="w-7 h-7" />
                  </div>
                  <span className="text-4xl font-bold text-orange-900 group-hover:text-orange-700 transition-colors duration-300">
                    {Math.round(stats.avgRepairTime)}d
                  </span>
                </div>
                <h3 className="text-base font-bold text-orange-800 mb-2">Avg Repair Time</h3>
                <p className="text-sm text-orange-700 leading-relaxed">Average completion time</p>
                <div className="mt-3 flex items-center text-xs text-orange-600 font-medium">
                  <Wrench className="w-3 h-3 mr-1" />
                  <span>Efficiency metric</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Enhanced Performance Dashboard */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardHeader className="bg-gradient-to-r from-slate-50 to-gray-50 rounded-t-lg">
              <CardTitle className="text-xl font-bold text-gray-800 flex items-center">
                <BarChart3 className="w-5 h-5 mr-2 text-blue-600" />
                Device Status Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-6">
                <span className="text-sm font-medium text-gray-600">Total Devices</span>
                <span className="text-3xl font-bold text-gray-800">{stats.totalDevices}</span>
              </div>
              
              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Completion Rate</span>
                  <span className="font-semibold text-green-600">
                    {formatPercentage(stats.totalDevices > 0 ? (stats.deviceStats.deliveredToCustomer / stats.totalDevices) * 100 : 0)}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-green-400 to-emerald-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${stats.totalDevices > 0 ? (stats.deviceStats.deliveredToCustomer / stats.totalDevices) * 100 : 0}%` }}
                  ></div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="text-sm font-medium text-gray-700">Under Review</span>
                    <Badge className="bg-gray-100 text-gray-700 border-gray-300">{stats.deviceStats.underReview}</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                    <span className="text-sm font-medium text-blue-700">Repair in Progress</span>
                    <Badge className="bg-blue-100 text-blue-700 border-blue-300">{stats.deviceStats.repairInProgress}</Badge>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                    <span className="text-sm font-medium text-green-700">Repaired Ready</span>
                    <Badge className="bg-green-100 text-green-700 border-green-300">{stats.deviceStats.repairedReady}</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-lg">
                    <span className="text-sm font-medium text-emerald-700">Delivered</span>
                    <Badge className="bg-emerald-100 text-emerald-700 border-emerald-300">{stats.deviceStats.deliveredToCustomer}</Badge>
                  </div>
                </div>
              </div>
              
              {stats.deviceStats.delayedDevices > 0 && (
                <div className="mt-4 p-4 bg-gradient-to-r from-orange-50 to-red-50 rounded-lg border border-orange-200">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-orange-700 flex items-center">
                      <AlertTriangle className="w-4 h-4 mr-2" />
                      Delayed Devices
                    </span>
                    <Badge className="bg-orange-100 text-orange-700 border-orange-300">{stats.deviceStats.delayedDevices}</Badge>
                  </div>
                  <p className="text-xs text-orange-600 mt-1">Devices delayed more than 10 days</p>
                </div>
              )}

              {stats.deviceStats.replacementIssued > 0 && (
                <div className="mt-4 p-4 bg-gradient-to-r from-teal-50 to-cyan-50 rounded-lg border border-teal-200">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-teal-700 flex items-center">
                      <Package className="w-4 h-4 mr-2" />
                      Replacement Devices Issued
                    </span>
                    <Badge className="bg-teal-100 text-teal-700 border-teal-300">{stats.deviceStats.replacementIssued}</Badge>
                  </div>
                  <p className="text-xs text-teal-600 mt-1">Pending vendor replacements</p>
                  <div className="mt-2 flex items-center">
                    <Button 
                      onClick={handleViewReplacementDevices}
                      variant="outline" 
                      size="sm"
                      className="text-teal-700 border-teal-300 hover:bg-teal-50"
                    >
                      View List →
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardHeader className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-t-lg">
              <CardTitle className="text-xl font-bold text-gray-800 flex items-center">
                <Shield className="w-5 h-5 mr-2 text-purple-600" />
                Warranty Analytics
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-6">
                <span className="text-sm font-medium text-gray-600">Total Warranties</span>
                <span className="text-3xl font-bold text-gray-800">
                  {stats.warrantyStats.underWarranty + stats.warrantyStats.warrantyExpired + stats.warrantyStats.extendedWarranty}
                </span>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                    <span className="text-sm font-medium text-green-700">Under Warranty</span>
                    <Badge className="bg-green-100 text-green-700 border-green-300">{stats.warrantyStats.underWarranty}</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                    <span className="text-sm font-medium text-purple-700">Extended Warranty</span>
                    <Badge className="bg-purple-100 text-purple-700 border-purple-300">{stats.warrantyStats.extendedWarranty}</Badge>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                    <span className="text-sm font-medium text-red-700">Warranty Expired</span>
                    <Badge className="bg-red-100 text-red-700 border-red-300">{stats.warrantyStats.warrantyExpired}</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                    <span className="text-sm font-medium text-blue-700">Active Coverage</span>
                    <Badge className="bg-blue-100 text-blue-700 border-blue-300">
                      {formatPercentage(
                        ((stats.warrantyStats.underWarranty + stats.warrantyStats.extendedWarranty) / 
                        (stats.warrantyStats.underWarranty + stats.warrantyStats.warrantyExpired + stats.warrantyStats.extendedWarranty)) * 100 || 0
                      )}
                    </Badge>
                  </div>
                </div>
              </div>
              
              <div className="mt-4 p-4 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg border border-indigo-200">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-indigo-700 flex items-center">
                    <Star className="w-4 h-4 mr-2" />
                    Warranty Coverage
                  </span>
                  <span className="text-lg font-bold text-indigo-700">
                    {formatPercentage(
                      ((stats.warrantyStats.underWarranty + stats.warrantyStats.extendedWarranty) / 
                      (stats.warrantyStats.underWarranty + stats.warrantyStats.warrantyExpired + stats.warrantyStats.extendedWarranty)) * 100 || 0
                    )}
                  </span>
                </div>
                <p className="text-xs text-indigo-600 mt-1">Active warranty coverage rate</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Enhanced Top Issues Section */}
        <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
          <CardHeader className="bg-gradient-to-r from-red-50 to-orange-50 rounded-t-lg">
            <CardTitle className="text-xl font-bold text-gray-800 flex items-center">
              <AlertTriangle className="w-5 h-5 mr-2 text-red-600" />
              Top Issues Reported
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-4">
              {stats.topIssues.length > 0 ? (
                stats.topIssues.map((issue, index) => (
                  <div key={index} className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-slate-50 rounded-lg border border-gray-200 hover:shadow-md transition-all duration-200">
                    <div className="flex items-center space-x-4">
                      <div className={`flex items-center justify-center w-10 h-10 rounded-full font-bold text-white ${
                        index === 0 ? 'bg-gradient-to-r from-red-500 to-red-600' :
                        index === 1 ? 'bg-gradient-to-r from-orange-500 to-orange-600' :
                        index === 2 ? 'bg-gradient-to-r from-yellow-500 to-yellow-600' :
                        'bg-gradient-to-r from-gray-500 to-gray-600'
                      }`}>
                        {index + 1}
                      </div>
                      <div>
                        <div className="font-semibold text-gray-800 text-lg">{issue.issue}</div>
                        <div className="text-sm text-gray-600 font-medium">{issue.count} reported cases</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-2xl text-gray-800">{formatPercentage(issue.percentage)}</div>
                      <div className="text-sm text-gray-600 font-medium">of total issues</div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <AlertTriangle className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <h3 className="text-lg font-semibold mb-2">No Issues Reported</h3>
                  <p className="text-sm">All systems are running smoothly!</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions Section */}
        <Card className="border-0 shadow-lg bg-gradient-to-r from-slate-50 to-gray-50">
          <CardHeader className="bg-gradient-to-r from-indigo-50 to-blue-50 rounded-t-lg">
            <CardTitle className="text-xl font-bold text-gray-800 flex items-center">
              <Zap className="w-5 h-5 mr-2 text-indigo-600" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Button 
                onClick={handleRegisterDevice}
                className="h-16 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
              >
                <Plus className="w-5 h-5 mr-2" />
                Register New Device
              </Button>
              <Button 
                onClick={handleCreateTicket}
                className="h-16 bg-gradient-to-r from-purple-500 to-violet-600 hover:from-purple-600 hover:to-violet-700 text-white shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
              >
                <Ticket className="w-5 h-5 mr-2" />
                Create Agent Ticket
              </Button>
              <Button 
                onClick={handleViewDevices}
                className="h-16 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
              >
                <ArrowRight className="w-5 h-5 mr-2" />
                View All Devices
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}