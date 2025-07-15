import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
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
  Legend
} from "recharts";
import { 
  User, 
  Package, 
  CheckCircle, 
  Clock, 
  TrendingUp,
  TrendingDown,
  Activity,
  Target,
  AlertTriangle
} from "lucide-react";

interface TechnicianPerformanceData {
  technicianId: string;
  technicianName: string;
  totalDevicesHandled: number;
  devicesDelivered: number;
  deliveryRate: number;
  averageProcessingDays: number;
  devicesInProgress: number;
  recentActivity: number;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

export default function TechnicianPerformanceReport() {
  const { data: technicianData = [], isLoading, error } = useQuery<TechnicianPerformanceData[]>({
    queryKey: ["/api/reports/technician-performance"],
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div className="h-4 bg-gray-200 rounded w-24"></div>
                <div className="h-4 w-4 bg-gray-200 rounded"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-32"></div>
              </CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardHeader>
            <div className="h-6 bg-gray-200 rounded w-48"></div>
          </CardHeader>
          <CardContent>
            <div className="h-64 bg-gray-200 rounded"></div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center">
            <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Unable to Load Report</h3>
            <p className="text-gray-600">There was an error loading the technician performance report.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const totalDevicesHandled = technicianData.reduce((sum, tech) => sum + tech.totalDevicesHandled, 0);
  const totalDevicesDelivered = technicianData.reduce((sum, tech) => sum + tech.devicesDelivered, 0);
  const avgDeliveryRate = technicianData.length > 0 
    ? Math.round(technicianData.reduce((sum, tech) => sum + tech.deliveryRate, 0) / technicianData.length)
    : 0;
  const totalInProgress = technicianData.reduce((sum, tech) => sum + tech.devicesInProgress, 0);

  // Data for charts
  const deviceHandlingChart = technicianData.map(tech => ({
    name: tech.technicianName,
    handled: tech.totalDevicesHandled,
    delivered: tech.devicesDelivered,
    inProgress: tech.devicesInProgress,
  }));

  const deliveryRateChart = technicianData.map(tech => ({
    name: tech.technicianName,
    deliveryRate: tech.deliveryRate,
    avgProcessingDays: tech.averageProcessingDays,
  }));

  const workloadData = technicianData.map((tech, index) => ({
    name: tech.technicianName,
    value: tech.devicesInProgress,
    fill: COLORS[index % COLORS.length],
  }));

  const getPerformanceRating = (tech: TechnicianPerformanceData) => {
    let score = 0;
    
    // Delivery rate weight: 40%
    score += (tech.deliveryRate / 100) * 40;
    
    // Processing time weight: 30% (lower is better)
    const processingScore = tech.averageProcessingDays <= 10 ? 30 : 
                           tech.averageProcessingDays <= 20 ? 20 : 10;
    score += processingScore;
    
    // Recent activity weight: 20%
    score += Math.min(tech.recentActivity / 10, 1) * 20;
    
    // Workload balance weight: 10%
    score += Math.min(tech.devicesInProgress / 5, 1) * 10;
    
    return Math.round(score);
  };

  const getPerformanceBadge = (score: number) => {
    if (score >= 85) return <Badge className="bg-green-100 text-green-800">Excellent</Badge>;
    if (score >= 70) return <Badge className="bg-blue-100 text-blue-800">Good</Badge>;
    if (score >= 55) return <Badge className="bg-yellow-100 text-yellow-800">Average</Badge>;
    return <Badge className="bg-red-100 text-red-800">Needs Improvement</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Technicians</CardTitle>
            <User className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{technicianData.length}</div>
            <p className="text-xs text-muted-foreground">
              Team members handling devices
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Devices Handled</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalDevicesHandled}</div>
            <p className="text-xs text-muted-foreground">
              Across all technicians
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Delivery Rate</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgDeliveryRate}%</div>
            <p className="text-xs text-muted-foreground">
              {avgDeliveryRate >= 80 ? (
                <span className="text-green-600 flex items-center">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  Excellent performance
                </span>
              ) : (
                <span className="text-yellow-600 flex items-center">
                  <TrendingDown className="h-3 w-3 mr-1" />
                  Room for improvement
                </span>
              )}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Devices In Progress</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalInProgress}</div>
            <p className="text-xs text-muted-foreground">
              Currently being processed
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Device Handling Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={deviceHandlingChart}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="handled" fill="#8884d8" name="Total Handled" />
                <Bar dataKey="delivered" fill="#82ca9d" name="Delivered" />
                <Bar dataKey="inProgress" fill="#ffc658" name="In Progress" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Delivery Rate & Processing Time</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={deliveryRateChart}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="deliveryRate" fill="#0088FE" name="Delivery Rate %" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Current Workload Distribution */}
      {totalInProgress > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Current Workload Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={workloadData.filter(d => d.value > 0)}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {workloadData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Detailed Technician KPIs Table */}
      <Card>
        <CardHeader>
          <CardTitle>Technician KPIs</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Technician</TableHead>
                <TableHead className="text-center">Devices Handled</TableHead>
                <TableHead className="text-center">Delivered</TableHead>
                <TableHead className="text-center">Delivery Rate</TableHead>
                <TableHead className="text-center">Avg Processing</TableHead>
                <TableHead className="text-center">In Progress</TableHead>
                <TableHead className="text-center">Recent Activity</TableHead>
                <TableHead className="text-center">Performance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {technicianData.map((technician) => {
                const performanceScore = getPerformanceRating(technician);
                return (
                  <TableRow key={technician.technicianId}>
                    <TableCell className="font-medium">
                      <div className="flex items-center">
                        <User className="h-4 w-4 mr-2 text-gray-500" />
                        {technician.technicianName}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline">{technician.totalDevicesHandled}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center space-x-1">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <span>{technician.devicesDelivered}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge className={`${
                        technician.deliveryRate >= 80 ? 'bg-green-100 text-green-800' :
                        technician.deliveryRate >= 60 ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {technician.deliveryRate}%
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <span className={`font-medium ${
                        technician.averageProcessingDays <= 10 ? 'text-green-600' : 
                        technician.averageProcessingDays <= 20 ? 'text-yellow-600' : 'text-red-600'
                      }`}>
                        {technician.averageProcessingDays} days
                      </span>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center space-x-1">
                        <Clock className="h-4 w-4 text-blue-500" />
                        <span>{technician.devicesInProgress}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center space-x-1">
                        <Activity className="h-4 w-4 text-purple-500" />
                        <span>{technician.recentActivity}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      {getPerformanceBadge(performanceScore)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {technicianData.length === 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <User className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No Technician Data</h3>
              <p className="text-gray-600">
                No technician performance data available. Data will appear here once technicians start handling devices.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}