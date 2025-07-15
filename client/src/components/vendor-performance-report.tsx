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
  Building2, 
  Package, 
  Ticket, 
  Clock, 
  AlertTriangle,
  TrendingUp,
  TrendingDown
} from "lucide-react";

interface VendorPerformanceData {
  vendorId: number;
  vendorName: string;
  totalDevices: number;
  totalTickets: number;
  averageProcessingDays: number;
  overdueTicketsCount: number;
  overduePercentage: number;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

export default function VendorPerformanceReport() {
  const { data: vendorData = [], isLoading, error } = useQuery<VendorPerformanceData[]>({
    queryKey: ["/api/reports/vendor-performance"],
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
            <p className="text-gray-600">There was an error loading the vendor performance report.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const totalDevicesAcrossVendors = vendorData.reduce((sum, vendor) => sum + vendor.totalDevices, 0);
  const totalTicketsAcrossVendors = vendorData.reduce((sum, vendor) => sum + vendor.totalTickets, 0);
  const averageProcessingTime = vendorData.length > 0 
    ? Math.round(vendorData.reduce((sum, vendor) => sum + vendor.averageProcessingDays, 0) / vendorData.length)
    : 0;
  const totalOverdueTickets = vendorData.reduce((sum, vendor) => sum + vendor.overdueTicketsCount, 0);

  // Data for charts
  const deviceChartData = vendorData.map(vendor => ({
    name: vendor.vendorName,
    devices: vendor.totalDevices,
    tickets: vendor.totalTickets,
  }));

  const processingTimeChartData = vendorData.map(vendor => ({
    name: vendor.vendorName,
    processingDays: vendor.averageProcessingDays,
    overduePercentage: vendor.overduePercentage,
  }));

  const overdueData = vendorData.map((vendor, index) => ({
    name: vendor.vendorName,
    value: vendor.overdueTicketsCount,
    percentage: vendor.overduePercentage,
    fill: COLORS[index % COLORS.length],
  }));

  const getPerformanceScore = (vendor: VendorPerformanceData) => {
    let score = 100;
    
    // Deduct points for high overdue percentage
    score -= vendor.overduePercentage * 0.8;
    
    // Deduct points for long processing time
    if (vendor.averageProcessingDays > 14) {
      score -= (vendor.averageProcessingDays - 14) * 2;
    }
    
    return Math.max(0, Math.round(score));
  };

  const getPerformanceBadge = (score: number) => {
    if (score >= 90) return <Badge className="bg-green-100 text-green-800">Excellent</Badge>;
    if (score >= 75) return <Badge className="bg-blue-100 text-blue-800">Good</Badge>;
    if (score >= 60) return <Badge className="bg-yellow-100 text-yellow-800">Average</Badge>;
    return <Badge className="bg-red-100 text-red-800">Poor</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Vendors</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{vendorData.length}</div>
            <p className="text-xs text-muted-foreground">
              Active vendor partnerships
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Devices</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalDevicesAcrossVendors}</div>
            <p className="text-xs text-muted-foreground">
              Across all vendors
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Processing Time</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{averageProcessingTime} days</div>
            <p className="text-xs text-muted-foreground">
              {averageProcessingTime <= 10 ? (
                <span className="text-green-600 flex items-center">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  Performing well
                </span>
              ) : (
                <span className="text-red-600 flex items-center">
                  <TrendingDown className="h-3 w-3 mr-1" />
                  Needs improvement
                </span>
              )}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue Tickets</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{totalOverdueTickets}</div>
            <p className="text-xs text-muted-foreground">
              {totalTicketsAcrossVendors > 0 
                ? `${Math.round((totalOverdueTickets / totalTicketsAcrossVendors) * 100)}% of total`
                : 'No tickets'
              }
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Device & Ticket Volume by Vendor</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={deviceChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="devices" fill="#8884d8" name="Devices" />
                <Bar dataKey="tickets" fill="#82ca9d" name="Tickets" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Processing Time by Vendor</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={processingTimeChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="processingDays" fill="#ffc658" name="Avg Days" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Overdue Tickets Distribution */}
      {totalOverdueTickets > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Overdue Tickets Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={overdueData.filter(d => d.value > 0)}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percentage }) => `${name}: ${percentage}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {overdueData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Detailed Table */}
      <Card>
        <CardHeader>
          <CardTitle>Detailed Vendor Performance</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vendor</TableHead>
                <TableHead className="text-center">Devices</TableHead>
                <TableHead className="text-center">Tickets</TableHead>
                <TableHead className="text-center">Avg Processing</TableHead>
                <TableHead className="text-center">Overdue</TableHead>
                <TableHead className="text-center">Performance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vendorData.map((vendor) => {
                const performanceScore = getPerformanceScore(vendor);
                return (
                  <TableRow key={vendor.vendorId}>
                    <TableCell className="font-medium">
                      <div className="flex items-center">
                        <Building2 className="h-4 w-4 mr-2 text-gray-500" />
                        {vendor.vendorName}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline">{vendor.totalDevices}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline">{vendor.totalTickets}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <span className={`font-medium ${
                        vendor.averageProcessingDays <= 10 ? 'text-green-600' : 
                        vendor.averageProcessingDays <= 20 ? 'text-yellow-600' : 'text-red-600'
                      }`}>
                        {vendor.averageProcessingDays} days
                      </span>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center space-x-2">
                        <span className={`font-medium ${
                          vendor.overduePercentage === 0 ? 'text-green-600' :
                          vendor.overduePercentage <= 20 ? 'text-yellow-600' : 'text-red-600'
                        }`}>
                          {vendor.overdueTicketsCount}
                        </span>
                        <span className="text-sm text-gray-500">
                          ({vendor.overduePercentage}%)
                        </span>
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

      {vendorData.length === 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <Building2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No Vendor Data</h3>
              <p className="text-gray-600">
                No vendor performance data available. Vendors and their associated devices will appear here once data is available.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}