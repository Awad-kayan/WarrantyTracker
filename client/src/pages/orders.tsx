import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Plus, Search, ShoppingCart, User, Calendar, DollarSign, Package, Receipt } from 'lucide-react';
import { format } from 'date-fns';

// Helper functions for safe data handling
const safeString = (value: any): string => {
  if (value === null || value === undefined) return '';
  return String(value);
};

const safeNumber = (value: any): number => {
  if (value === null || value === undefined) return 0;
  const num = Number(value);
  return isNaN(num) ? 0 : num;
};

const safeArray = (value: any): any[] => {
  if (Array.isArray(value)) return value;
  return [];
};

const safeDate = (value: any): Date | null => {
  if (!value) return null;
  const date = new Date(value);
  return isNaN(date.getTime()) ? null : date;
};

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount / 100);
};

const getStatusColor = (status: string): string => {
  switch (status) {
    case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    case 'confirmed': return 'bg-blue-100 text-blue-800 border-blue-300';
    case 'processing': return 'bg-orange-100 text-orange-800 border-orange-300';
    case 'shipped': return 'bg-purple-100 text-purple-800 border-purple-300';
    case 'delivered': return 'bg-green-100 text-green-800 border-green-300';
    case 'cancelled': return 'bg-red-100 text-red-800 border-red-300';
    case 'refunded': return 'bg-gray-100 text-gray-800 border-gray-300';
    default: return 'bg-gray-100 text-gray-800 border-gray-300';
  }
};

const getShippingStatusColor = (status: string): string => {
  switch (status) {
    case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    case 'preparing': return 'bg-blue-100 text-blue-800 border-blue-300';
    case 'shipped': return 'bg-purple-100 text-purple-800 border-purple-300';
    case 'in_transit': return 'bg-orange-100 text-orange-800 border-orange-300';
    case 'delivered': return 'bg-green-100 text-green-800 border-green-300';
    case 'returned': return 'bg-red-100 text-red-800 border-red-300';
    default: return 'bg-gray-100 text-gray-800 border-gray-300';
  }
};

export default function Orders() {
  const [searchTerm, setSearchTerm] = useState('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: orders = [], isLoading, error } = useQuery({
    queryKey: ['/api/orders', searchTerm],
    queryFn: async () => {
      const response = await apiRequest('GET', `/api/orders?search=${encodeURIComponent(searchTerm)}`);
      return response;
    },
  });

  const generateInvoiceMutation = useMutation({
    mutationFn: async (orderId: number) => {
      const response = await apiRequest('POST', `/api/orders/${orderId}/generate-invoice`);
      return response;
    },
    onSuccess: (invoice) => {
      toast({
        title: "Invoice Generated",
        description: `Invoice ${invoice.invoiceNumber} has been generated successfully.`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/orders'] });
      queryClient.invalidateQueries({ queryKey: ['/api/invoices'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to generate invoice",
        variant: "destructive",
      });
    },
  });

  const handleGenerateInvoice = (orderId: number) => {
    generateInvoiceMutation.mutate(orderId);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    queryClient.invalidateQueries({ queryKey: ['/api/orders', searchTerm] });
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-6 w-6 text-blue-600" />
            <h1 className="text-2xl font-bold">Orders</h1>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="space-y-2">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="h-3 bg-gray-200 rounded"></div>
                <div className="h-3 bg-gray-200 rounded w-5/6"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="flex items-center gap-2 mb-6">
          <ShoppingCart className="h-6 w-6 text-red-600" />
          <h1 className="text-2xl font-bold">Orders</h1>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-red-600">
              <p>Error loading orders: {error.message}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const safeOrders = safeArray(orders);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <ShoppingCart className="h-6 w-6 text-blue-600" />
          <h1 className="text-2xl font-bold">Orders</h1>
        </div>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="mb-6">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search orders by number, customer..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button type="submit">Search</Button>
        </div>
      </form>

      {/* Orders Grid */}
      {safeOrders.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-gray-500">
              <ShoppingCart className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No orders found</p>
              {searchTerm && (
                <p className="text-sm mt-2">Try adjusting your search criteria</p>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {safeOrders.map((order) => (
            <Card key={order.id} className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg font-semibold text-blue-600">
                      {safeString(order.orderNumber)}
                    </CardTitle>
                    <p className="text-sm text-gray-600 mt-1">
                      {order.customer ? safeString(order.customer.name) : 'Unknown Customer'}
                    </p>
                  </div>
                  <div className="flex flex-col gap-1">
                    <Badge 
                      variant="outline" 
                      className={getStatusColor(safeString(order.status))}
                    >
                      {safeString(order.status).replace('_', ' ')}
                    </Badge>
                    <Badge 
                      variant="outline" 
                      className={getShippingStatusColor(safeString(order.shippingStatus))}
                    >
                      {safeString(order.shippingStatus).replace('_', ' ')}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2 text-sm">
                  <DollarSign className="h-4 w-4 text-green-600" />
                  <span className="font-medium">
                    {formatCurrency(safeNumber(order.totalAmount))}
                  </span>
                </div>
                
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Calendar className="h-4 w-4" />
                  <span>
                    {safeDate(order.createdAt) ? format(safeDate(order.createdAt)!, 'MMM d, yyyy') : 'Unknown date'}
                  </span>
                </div>

                {order.quotation && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Package className="h-4 w-4" />
                    <span>From Quote: {safeString(order.quotation.quotationNumber)}</span>
                  </div>
                )}

                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <User className="h-4 w-4" />
                  <span>
                    {order.createdBy ? safeString(order.createdBy.firstName) + ' ' + safeString(order.createdBy.lastName) : 'Unknown user'}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Package className="h-4 w-4" />
                  <span>{safeArray(order.items).length} items</span>
                </div>

                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Receipt className="h-4 w-4" />
                  <span>{safeArray(order.invoices).length} invoices</span>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleGenerateInvoice(order.id)}
                    disabled={generateInvoiceMutation.isPending}
                    className="flex-1"
                  >
                    <Receipt className="h-4 w-4 mr-1" />
                    {generateInvoiceMutation.isPending ? 'Generating...' : 'Generate Invoice'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}