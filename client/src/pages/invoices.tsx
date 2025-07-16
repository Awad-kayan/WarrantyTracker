import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Plus, Search, Receipt, User, Calendar, DollarSign, Package, ShoppingCart } from 'lucide-react';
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
    case 'draft': return 'bg-gray-100 text-gray-800 border-gray-300';
    case 'sent': return 'bg-blue-100 text-blue-800 border-blue-300';
    case 'paid': return 'bg-green-100 text-green-800 border-green-300';
    case 'overdue': return 'bg-red-100 text-red-800 border-red-300';
    case 'cancelled': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    case 'refunded': return 'bg-purple-100 text-purple-800 border-purple-300';
    default: return 'bg-gray-100 text-gray-800 border-gray-300';
  }
};

const isOverdue = (dueDate: string | null, status: string): boolean => {
  if (!dueDate || status === 'paid' || status === 'cancelled') return false;
  return new Date(dueDate) < new Date();
};

export default function Invoices() {
  const [searchTerm, setSearchTerm] = useState('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: invoices = [], isLoading, error } = useQuery({
    queryKey: ['/api/invoices', searchTerm],
    queryFn: async () => {
      const response = await apiRequest('GET', `/api/invoices?search=${encodeURIComponent(searchTerm)}`);
      return response;
    },
  });

  const updateInvoiceMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      const response = await apiRequest('PUT', `/api/invoices/${id}`, data);
      return response;
    },
    onSuccess: (invoice) => {
      toast({
        title: "Invoice Updated",
        description: `Invoice ${invoice.invoiceNumber} has been updated successfully.`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/invoices'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update invoice",
        variant: "destructive",
      });
    },
  });

  const handleMarkAsPaid = (invoiceId: number) => {
    updateInvoiceMutation.mutate({
      id: invoiceId,
      data: { status: 'paid', paidDate: new Date().toISOString() }
    });
  };

  const handleMarkAsSent = (invoiceId: number) => {
    updateInvoiceMutation.mutate({
      id: invoiceId,
      data: { status: 'sent' }
    });
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    queryClient.invalidateQueries({ queryKey: ['/api/invoices', searchTerm] });
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Receipt className="h-6 w-6 text-green-600" />
            <h1 className="text-2xl font-bold">Invoices</h1>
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
          <Receipt className="h-6 w-6 text-red-600" />
          <h1 className="text-2xl font-bold">Invoices</h1>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-red-600">
              <p>Error loading invoices: {error.message}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const safeInvoices = safeArray(invoices);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Receipt className="h-6 w-6 text-green-600" />
          <h1 className="text-2xl font-bold">Invoices</h1>
        </div>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="mb-6">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search invoices by number, customer..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button type="submit">Search</Button>
        </div>
      </form>

      {/* Invoices Grid */}
      {safeInvoices.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-gray-500">
              <Receipt className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No invoices found</p>
              {searchTerm && (
                <p className="text-sm mt-2">Try adjusting your search criteria</p>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {safeInvoices.map((invoice) => {
            const overdueStatus = isOverdue(invoice.dueDate, invoice.status);
            const displayStatus = overdueStatus ? 'overdue' : invoice.status;
            
            return (
              <Card key={invoice.id} className="hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg font-semibold text-green-600">
                        {safeString(invoice.invoiceNumber)}
                      </CardTitle>
                      <p className="text-sm text-gray-600 mt-1">
                        {invoice.customer ? safeString(invoice.customer.name) : 'Unknown Customer'}
                      </p>
                    </div>
                    <Badge 
                      variant="outline" 
                      className={getStatusColor(displayStatus)}
                    >
                      {displayStatus.replace('_', ' ')}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <DollarSign className="h-4 w-4 text-green-600" />
                    <span className="font-medium">
                      {formatCurrency(safeNumber(invoice.totalAmount))}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Calendar className="h-4 w-4" />
                    <span>
                      Issued: {safeDate(invoice.issueDate) ? format(safeDate(invoice.issueDate)!, 'MMM d, yyyy') : 'Unknown date'}
                    </span>
                  </div>

                  {invoice.dueDate && (
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Calendar className="h-4 w-4" />
                      <span className={overdueStatus ? 'text-red-600 font-medium' : ''}>
                        Due: {format(safeDate(invoice.dueDate)!, 'MMM d, yyyy')}
                      </span>
                    </div>
                  )}

                  {invoice.paidDate && (
                    <div className="flex items-center gap-2 text-sm text-green-600">
                      <Calendar className="h-4 w-4" />
                      <span>
                        Paid: {format(safeDate(invoice.paidDate)!, 'MMM d, yyyy')}
                      </span>
                    </div>
                  )}

                  {invoice.order && (
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <ShoppingCart className="h-4 w-4" />
                      <span>From Order: {safeString(invoice.order.orderNumber)}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <User className="h-4 w-4" />
                    <span>
                      {invoice.createdBy ? safeString(invoice.createdBy.firstName) + ' ' + safeString(invoice.createdBy.lastName) : 'Unknown user'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Package className="h-4 w-4" />
                    <span>{safeArray(invoice.items).length} items</span>
                  </div>

                  {invoice.paidAmount && safeNumber(invoice.paidAmount) > 0 && (
                    <div className="flex items-center gap-2 text-sm text-green-600">
                      <DollarSign className="h-4 w-4" />
                      <span>
                        Paid: {formatCurrency(safeNumber(invoice.paidAmount))}
                      </span>
                    </div>
                  )}

                  <div className="flex gap-2 pt-2">
                    {invoice.status === 'draft' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleMarkAsSent(invoice.id)}
                        disabled={updateInvoiceMutation.isPending}
                        className="flex-1"
                      >
                        Mark as Sent
                      </Button>
                    )}
                    {(invoice.status === 'sent' || overdueStatus) && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleMarkAsPaid(invoice.id)}
                        disabled={updateInvoiceMutation.isPending}
                        className="flex-1 border-green-300 text-green-700 hover:bg-green-50"
                      >
                        Mark as Paid
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}