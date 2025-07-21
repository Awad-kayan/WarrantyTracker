import { useParams } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { format } from 'date-fns';
import { 
  User, Mail, Phone, Building, MapPin, Calendar, 
  DollarSign, ShoppingCart, Package, FileText, 
  TrendingUp, AlertCircle, CheckCircle, Clock,
  Star, Award, Target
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

const formatDate = (date: string | null | undefined): string => {
  if (!date) return 'N/A';
  
  try {
    const parsedDate = new Date(date);
    if (isNaN(parsedDate.getTime())) {
      return 'Invalid Date';
    }
    return format(parsedDate, "PPP");
  } catch (error) {
    return 'Invalid Date';
  }
};

interface CustomerMetrics {
  totalOrders: number;
  totalSpent: number;
  totalQuotations: number;
  acceptedQuotations: number;
  avgOrderValue: number;
  conversionRate: number;
  lastOrderDate: string | null;
  customerSince: string;
  ordersByStatus: {
    pending: number;
    confirmed: number;
    shipped: number;
    delivered: number;
  };
  topProducts: Array<{
    name: string;
    quantity: number;
    totalSpent: number;
  }>;
}

export default function CustomerDetails() {
  const { id } = useParams<{ id: string }>();
  const customerId = parseInt(id || '0');

  // Fetch customer data
  const { data: customer, isLoading: customerLoading } = useQuery({
    queryKey: ['/api/customers', customerId],
    queryFn: () => apiRequest('GET', `/api/customers/${customerId}`),
    enabled: !!customerId,
  });

  // Fetch customer orders
  const { data: orders = [], isLoading: ordersLoading } = useQuery({
    queryKey: ['/api/orders', 'customer', customerId],
    queryFn: () => apiRequest('GET', `/api/orders?customerId=${customerId}`),
    enabled: !!customerId,
  });

  // Fetch customer quotations
  const { data: quotations = [], isLoading: quotationsLoading } = useQuery({
    queryKey: ['/api/quotations', 'customer', customerId],
    queryFn: () => apiRequest('GET', `/api/quotations?customerId=${customerId}`),
    enabled: !!customerId,
  });

  // Fetch customer invoices
  const { data: invoices = [], isLoading: invoicesLoading } = useQuery({
    queryKey: ['/api/invoices', 'customer', customerId],
    queryFn: () => apiRequest('GET', `/api/invoices?customerId=${customerId}`),
    enabled: !!customerId,
  });

  // Calculate customer metrics
  const metrics: CustomerMetrics = {
    totalOrders: safeArray(orders).length,
    totalSpent: safeArray(invoices)
      .filter(invoice => invoice.status === 'paid')
      .reduce((sum, invoice) => sum + safeNumber(invoice.totalAmount), 0),
    totalQuotations: safeArray(quotations).length,
    acceptedQuotations: safeArray(quotations).filter(q => q.status === 'accepted').length,
    avgOrderValue: safeArray(orders).length > 0 
      ? safeArray(orders).reduce((sum, order) => sum + safeNumber(order.totalAmount), 0) / safeArray(orders).length
      : 0,
    conversionRate: safeArray(quotations).length > 0 
      ? (safeArray(quotations).filter(q => q.status === 'accepted').length / safeArray(quotations).length) * 100
      : 0,
    lastOrderDate: safeArray(orders).length > 0 
      ? safeArray(orders).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0].createdAt
      : null,
    customerSince: customer?.createdAt || '',
    ordersByStatus: {
      pending: safeArray(orders).filter(o => o.status === 'pending').length,
      confirmed: safeArray(orders).filter(o => o.status === 'confirmed').length,
      shipped: safeArray(orders).filter(o => o.shippingStatus === 'shipped').length,
      delivered: safeArray(orders).filter(o => o.shippingStatus === 'delivered').length,
    },
    topProducts: []
  };

  // Calculate top products
  const productMap = new Map<string, { quantity: number; totalSpent: number }>();
  safeArray(orders).forEach(order => {
    if (order.items && Array.isArray(order.items)) {
      order.items.forEach(item => {
        const productName = item.product?.name || 'Unknown Product';
        const existing = productMap.get(productName) || { quantity: 0, totalSpent: 0 };
        existing.quantity += safeNumber(item.quantity);
        existing.totalSpent += safeNumber(item.totalPrice);
        productMap.set(productName, existing);
      });
    }
  });

  metrics.topProducts = Array.from(productMap.entries())
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.totalSpent - a.totalSpent)
    .slice(0, 5);

  const isLoading = customerLoading || ordersLoading || quotationsLoading || invoicesLoading;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900">Customer Not Found</h2>
          <p className="text-gray-600">The customer you're looking for doesn't exist.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
              <User className="h-8 w-8 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{customer.name}</h1>
              <p className="text-gray-600">{customer.company}</p>
              <div className="flex items-center space-x-4 mt-2">
                {customer.email && (
                  <div className="flex items-center space-x-1 text-sm text-gray-500">
                    <Mail className="h-4 w-4" />
                    <span>{customer.email}</span>
                  </div>
                )}
                {customer.phone && (
                  <div className="flex items-center space-x-1 text-sm text-gray-500">
                    <Phone className="h-4 w-4" />
                    <span>{customer.phone}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="flex items-center space-x-1 text-sm text-gray-500">
              <Calendar className="h-4 w-4" />
              <span>Customer since {formatDate(metrics.customerSince)}</span>
            </div>
            {metrics.lastOrderDate && (
              <div className="flex items-center space-x-1 text-sm text-gray-500 mt-1">
                <Clock className="h-4 w-4" />
                <span>Last order: {formatDate(metrics.lastOrderDate)}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Spent</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(metrics.totalSpent)}</div>
            <div className="text-xs text-gray-500">
              From {metrics.totalOrders} orders
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalOrders}</div>
            <div className="text-xs text-gray-500">
              Avg: {formatCurrency(metrics.avgOrderValue)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Quotations</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalQuotations}</div>
            <div className="text-xs text-gray-500">
              {metrics.acceptedQuotations} accepted
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Conversion Rate</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.conversionRate.toFixed(1)}%</div>
            <div className="text-xs text-gray-500">
              Quote to order
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Customer Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Customer Performance</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Quote Conversion Rate</span>
                <span className="font-semibold">{metrics.conversionRate.toFixed(1)}%</span>
              </div>
              <Progress value={metrics.conversionRate} className="h-2" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Total Orders</span>
                  <Badge variant="default">{metrics.totalOrders}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Total Quotations</span>
                  <Badge variant="secondary">{metrics.totalQuotations}</Badge>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Avg Order Value</span>
                  <Badge variant="outline">{formatCurrency(metrics.avgOrderValue)}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Total Spent</span>
                  <Badge variant="default" className="bg-green-100 text-green-800">
                    {formatCurrency(metrics.totalSpent)}
                  </Badge>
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
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Pending</span>
                  <Badge variant="secondary">{metrics.ordersByStatus.pending}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Confirmed</span>
                  <Badge variant="default" className="bg-blue-100 text-blue-800">
                    {metrics.ordersByStatus.confirmed}
                  </Badge>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Shipped</span>
                  <Badge variant="default" className="bg-purple-100 text-purple-800">
                    {metrics.ordersByStatus.shipped}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Delivered</span>
                  <Badge variant="default" className="bg-green-100 text-green-800">
                    {metrics.ordersByStatus.delivered}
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
          <CardTitle className="text-lg font-semibold">Top Products Purchased</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {metrics.topProducts.length > 0 ? (
              metrics.topProducts.map((product, index) => (
                <div key={product.name} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-600 rounded-full font-semibold">
                      {index + 1}
                    </div>
                    <div>
                      <div className="font-medium">{product.name}</div>
                      <div className="text-sm text-gray-500">{product.quantity} units</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold">{formatCurrency(product.totalSpent)}</div>
                    <div className="text-sm text-gray-500">Total spent</div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                No purchase history available
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Recent Orders */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Recent Orders</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {safeArray(orders).slice(0, 5).map((order) => (
              <div key={order.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <div>
                    <div className="font-medium">{order.orderNumber}</div>
                    <div className="text-sm text-gray-500">{formatDate(order.createdAt)}</div>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <Badge variant="outline">{order.status}</Badge>
                  <div className="text-right">
                    <div className="font-semibold">{formatCurrency(order.totalAmount)}</div>
                  </div>
                </div>
              </div>
            ))}
            {safeArray(orders).length === 0 && (
              <div className="text-center py-8 text-gray-500">
                No orders found
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}