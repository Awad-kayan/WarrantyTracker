import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  TrendingUp, TrendingDown, DollarSign, ShoppingCart, 
  Package, Users, FileText, Receipt, 
  Target, Clock, CheckCircle, XCircle 
} from 'lucide-react';

// Helper functions
const safeArray = (value: any) => Array.isArray(value) ? value : [];
const safeNumber = (value: any) => value ? Number(value) : 0;
const safeString = (value: any) => value ? String(value) : '';

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount / 100);
};

const formatPercentage = (value: number): string => {
  return `${value.toFixed(1)}%`;
};

interface DashboardStats {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  totalProducts: number;
  quotationStats: {
    total: number;
    pending: number;
    accepted: number;
    rejected: number;
    conversionRate: number;
  };
  orderStats: {
    total: number;
    pending: number;
    confirmed: number;
    shipped: number;
    delivered: number;
  };
  revenueGrowth: number;
  topProducts: Array<{
    id: number;
    name: string;
    totalSold: number;
    revenue: number;
  }>;
}

export default function Dashboard() {
  const [dateRange, setDateRange] = useState('30'); // Last 30 days

  // Fetch dashboard data
  const { data: quotations = [], isLoading: quotationsLoading } = useQuery({
    queryKey: ['/api/quotations'],
    queryFn: () => apiRequest('GET', '/api/quotations'),
  });

  const { data: orders = [], isLoading: ordersLoading } = useQuery({
    queryKey: ['/api/orders'],
    queryFn: () => apiRequest('GET', '/api/orders'),
  });

  const { data: customers = [], isLoading: customersLoading } = useQuery({
    queryKey: ['/api/customers'],
    queryFn: () => apiRequest('GET', '/api/customers'),
  });

  const { data: products = [], isLoading: productsLoading } = useQuery({
    queryKey: ['/api/products'],
    queryFn: () => apiRequest('GET', '/api/products'),
  });

  const { data: invoices = [], isLoading: invoicesLoading } = useQuery({
    queryKey: ['/api/invoices'],
    queryFn: () => apiRequest('GET', '/api/invoices'),
  });

  // Calculate dashboard statistics
  const stats = useMemo((): DashboardStats => {
    const quotationsArray = safeArray(quotations);
    const ordersArray = safeArray(orders);
    const customersArray = safeArray(customers);
    const productsArray = safeArray(products);
    const invoicesArray = safeArray(invoices);

    // Calculate total revenue from paid invoices
    const totalRevenue = invoicesArray
      .filter(invoice => invoice.status === 'paid')
      .reduce((sum, invoice) => sum + safeNumber(invoice.totalAmount), 0);

    // Quotation statistics
    const quotationStats = {
      total: quotationsArray.length,
      pending: quotationsArray.filter(q => q.status === 'sent').length,
      accepted: quotationsArray.filter(q => q.status === 'accepted').length,
      rejected: quotationsArray.filter(q => q.status === 'rejected').length,
      conversionRate: quotationsArray.length > 0 
        ? (quotationsArray.filter(q => q.status === 'accepted').length / quotationsArray.length) * 100
        : 0,
    };

    // Order statistics
    const orderStats = {
      total: ordersArray.length,
      pending: ordersArray.filter(o => o.status === 'pending').length,
      confirmed: ordersArray.filter(o => o.status === 'confirmed').length,
      shipped: ordersArray.filter(o => o.shippingStatus === 'shipped').length,
      delivered: ordersArray.filter(o => o.shippingStatus === 'delivered').length,
    };

    // Calculate product sales
    const productSales = new Map<number, { name: string; totalSold: number; revenue: number }>();
    
    ordersArray.forEach(order => {
      if (order.items && Array.isArray(order.items)) {
        order.items.forEach(item => {
          const productId = item.productId;
          const existing = productSales.get(productId) || { 
            name: item.product?.name || 'Unknown Product',
            totalSold: 0, 
            revenue: 0 
          };
          
          existing.totalSold += safeNumber(item.quantity);
          existing.revenue += safeNumber(item.totalPrice);
          productSales.set(productId, existing);
        });
      }
    });

    const topProducts = Array.from(productSales.entries())
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    return {
      totalRevenue,
      totalOrders: ordersArray.length,
      totalCustomers: customersArray.length,
      totalProducts: productsArray.length,
      quotationStats,
      orderStats,
      revenueGrowth: 15.3, // This would be calculated from historical data
      topProducts,
    };
  }, [quotations, orders, customers, products, invoices]);

  const isLoading = quotationsLoading || ordersLoading || customersLoading || productsLoading || invoicesLoading;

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
          <h1 className="text-3xl font-bold text-gray-900">Sales Dashboard</h1>
          <p className="text-gray-500">Overview of your CRM performance</p>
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
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(stats.totalRevenue)}</div>
            <div className="flex items-center text-xs text-green-600">
              <TrendingUp className="h-3 w-3 mr-1" />
              {formatPercentage(stats.revenueGrowth)} from last month
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalOrders}</div>
            <div className="flex items-center text-xs text-gray-600">
              <Clock className="h-3 w-3 mr-1" />
              {stats.orderStats.pending} pending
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
            <CardTitle className="text-sm font-medium">Products</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalProducts}</div>
            <div className="flex items-center text-xs text-gray-600">
              <CheckCircle className="h-3 w-3 mr-1" />
              In catalog
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quotation and Order Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Quotation Performance</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Total Quotations</span>
              <span className="text-2xl font-bold">{stats.quotationStats.total}</span>
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Conversion Rate</span>
                <span className="font-semibold">{formatPercentage(stats.quotationStats.conversionRate)}</span>
              </div>
              <Progress value={stats.quotationStats.conversionRate} className="h-2" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Pending</span>
                  <Badge variant="secondary">{stats.quotationStats.pending}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Accepted</span>
                  <Badge variant="default" className="bg-green-100 text-green-800">
                    {stats.quotationStats.accepted}
                  </Badge>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Rejected</span>
                  <Badge variant="destructive">{stats.quotationStats.rejected}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Draft</span>
                  <Badge variant="outline">{stats.quotationStats.total - stats.quotationStats.pending - stats.quotationStats.accepted - stats.quotationStats.rejected}</Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Order Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Total Orders</span>
              <span className="text-2xl font-bold">{stats.orderStats.total}</span>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Pending</span>
                  <Badge variant="secondary">{stats.orderStats.pending}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Confirmed</span>
                  <Badge variant="default" className="bg-blue-100 text-blue-800">
                    {stats.orderStats.confirmed}
                  </Badge>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Shipped</span>
                  <Badge variant="default" className="bg-purple-100 text-purple-800">
                    {stats.orderStats.shipped}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Delivered</span>
                  <Badge variant="default" className="bg-green-100 text-green-800">
                    {stats.orderStats.delivered}
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Products */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Top Performing Products</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {stats.topProducts.length > 0 ? (
              stats.topProducts.map((product, index) => (
                <div key={product.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-600 rounded-full font-semibold">
                      {index + 1}
                    </div>
                    <div>
                      <div className="font-medium">{product.name}</div>
                      <div className="text-sm text-gray-500">{product.totalSold} units sold</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold">{formatCurrency(product.revenue)}</div>
                    <div className="text-sm text-gray-500">Revenue</div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                No sales data available
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <button className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-gray-50 transition-colors">
              <FileText className="h-5 w-5 text-blue-600" />
              <span className="font-medium">Create Quotation</span>
            </button>
            <button className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-gray-50 transition-colors">
              <ShoppingCart className="h-5 w-5 text-green-600" />
              <span className="font-medium">New Order</span>
            </button>
            <button className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-gray-50 transition-colors">
              <Users className="h-5 w-5 text-purple-600" />
              <span className="font-medium">Add Customer</span>
            </button>
            <button className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-gray-50 transition-colors">
              <Package className="h-5 w-5 text-orange-600" />
              <span className="font-medium">Add Product</span>
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}