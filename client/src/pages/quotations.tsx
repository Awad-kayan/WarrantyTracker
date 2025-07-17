import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, FileText, Search, Edit, Trash2, Eye, Calculator, ShoppingCart, Minus, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { Quotation, QuotationWithRelations, Customer, Product } from '@shared/schema';

// Helper functions
const safeArray = (value: any) => Array.isArray(value) ? value : [];
const safeString = (value: any) => value ? String(value) : '';
const safeNumber = (value: any) => value ? Number(value) : 0;
const safeDate = (value: any) => {
  if (!value) return '';
  try {
    return new Date(value).toLocaleDateString();
  } catch {
    return '';
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'draft': return 'bg-gray-100 text-gray-800';
    case 'sent': return 'bg-blue-100 text-blue-800';
    case 'accepted': return 'bg-green-100 text-green-800';
    case 'rejected': return 'bg-red-100 text-red-800';
    case 'expired': return 'bg-yellow-100 text-yellow-800';
    case 'converted': return 'bg-purple-100 text-purple-800';
    default: return 'bg-gray-100 text-gray-800';
  }
};

const getStatusText = (status: string) => {
  switch (status) {
    case 'draft': return 'Draft';
    case 'sent': return 'Sent';
    case 'accepted': return 'Accepted';
    case 'rejected': return 'Rejected';
    case 'expired': return 'Expired';
    case 'converted': return 'Converted';
    default: return 'Unknown';
  }
};

// Quotation form schema
const quotationFormSchema = z.object({
  title: z.string().min(1, "Quotation title is required"),
  customerId: z.number().min(1, "Customer is required"),
  clientName: z.string().min(1, "Client name is required"),
  clientEmail: z.string().email("Valid email is required"),
  clientPhone: z.string().min(1, "Phone number is required"),
  validityPeriod: z.enum(["7_days", "15_days", "30_days", "60_days", "90_days"]).default("30_days"),
  paymentTerms: z.enum(["net_30", "net_60", "net_90", "cash_on_delivery", "advance_payment"]).default("net_30"),
  taxRate: z.number().min(0).max(100).default(0), // Display as percentage
  discountType: z.enum(["percentage", "amount"]).default("amount"),
  discountValue: z.number().min(0).default(0), // Discount value (percentage or amount)
  notes: z.string().optional(),
  internalNotes: z.string().optional(),
  items: z.array(z.object({
    productId: z.number().min(1, "Product is required"),
    modelNumber: z.string().min(1, "Model number is required"),
    description: z.string().min(1, "Description is required"),
    quantity: z.number().min(1, "Quantity must be at least 1"),
    unitPrice: z.number().min(0, "Unit price must be positive"),
    cost: z.number().min(0, "Cost must be positive"),
    itemDiscountType: z.enum(["none", "percentage", "amount"]).default("none"),
    itemDiscountValue: z.number().min(0).default(0),
    notes: z.string().optional(),
  })).min(1, "At least one item is required"),
});

type QuotationFormData = z.infer<typeof quotationFormSchema>;

export default function Quotations() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isProductDialogOpen, setIsProductDialogOpen] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch quotations
  const { data: quotations = [], isLoading, error } = useQuery<QuotationWithRelations[]>({
    queryKey: ['/api/quotations'],
    refetchInterval: 30000,
  });

  // Fetch customers and products for dropdowns
  const { data: customers = [] } = useQuery<Customer[]>({
    queryKey: ['/api/customers'],
  });

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ['/api/products'],
  });

  // Safe array helpers
  const safeProducts = Array.isArray(products) ? products : [];
  const safeCustomers = Array.isArray(customers) ? customers : [];
  
  // Filter products based on search
  const filteredProducts = safeProducts.filter(product => 
    product.name.toLowerCase().includes(productSearch.toLowerCase()) ||
    product.sku?.toLowerCase().includes(productSearch.toLowerCase()) ||
    product.brand?.toLowerCase().includes(productSearch.toLowerCase())
  );

  // Quotation form
  const form = useForm<QuotationFormData>({
    resolver: zodResolver(quotationFormSchema),
    defaultValues: {
      title: '',
      customerId: 0,
      clientName: '',
      clientEmail: '',
      clientPhone: '',
      validityPeriod: '30_days',
      paymentTerms: 'net_30',
      taxRate: 0,
      discountType: 'amount',
      discountValue: 0,
      notes: '',
      internalNotes: '',
      items: [{ 
        productId: 0, 
        modelNumber: '', 
        description: '', 
        quantity: 1, 
        unitPrice: 0, 
        cost: 0, 
        itemDiscountType: 'none', 
        itemDiscountValue: 0, 
        notes: '' 
      }],
    },
  });

  const { fields: itemFields, append: appendItem, remove: removeItem } = useFieldArray({
    control: form.control,
    name: 'items',
  });

  // Create quotation mutation
  const createQuotationMutation = useMutation({
    mutationFn: async (data: QuotationFormData) => {
      // Calculate totals with item-level discounts
      const subtotalDollars = data.items.reduce((sum, item) => {
        const itemTotal = item.unitPrice * item.quantity;
        let itemDiscountAmount = 0;
        
        if (item.itemDiscountType === 'percentage') {
          itemDiscountAmount = (itemTotal * item.itemDiscountValue) / 100;
        } else if (item.itemDiscountType === 'amount') {
          itemDiscountAmount = item.itemDiscountValue;
        }
        
        return sum + (itemTotal - itemDiscountAmount);
      }, 0);

      // Calculate overall discount
      let overallDiscountAmount = 0;
      if (data.discountType === 'percentage') {
        overallDiscountAmount = (subtotalDollars * data.discountValue) / 100;
      } else if (data.discountType === 'amount') {
        overallDiscountAmount = data.discountValue;
      }

      const subtotalAfterDiscount = subtotalDollars - overallDiscountAmount;
      const taxAmountDollars = (subtotalAfterDiscount * data.taxRate) / 100;
      const totalAmountDollars = subtotalAfterDiscount + taxAmountDollars;

      // Create quotation - backend expects dollars, will convert to cents
      const quotation = await apiRequest('POST', '/api/quotations', {
        title: data.title,
        customerId: data.customerId,
        clientName: data.clientName,
        clientEmail: data.clientEmail,
        clientPhone: data.clientPhone,
        validityPeriod: data.validityPeriod,
        paymentTerms: data.paymentTerms,
        subtotal: subtotalDollars,
        taxRate: data.taxRate, // Send as percentage, backend will convert to basis points
        taxAmount: taxAmountDollars,
        discountType: data.discountType,
        discountValue: data.discountValue,
        discountAmount: overallDiscountAmount,
        totalAmount: totalAmountDollars,
        notes: data.notes,
        internalNotes: data.internalNotes,
      });

      // Create quotation items
      for (const item of data.items) {
        await apiRequest('POST', `/api/quotations/${quotation.id}/items`, {
          productId: item.productId,
          modelNumber: item.modelNumber,
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice, // Backend will convert to cents
          cost: item.cost, // Backend will convert to cents
          itemDiscountType: item.itemDiscountType,
          itemDiscountValue: item.itemDiscountValue,
          notes: item.notes,
        });
      }

      return quotation;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/quotations'] });
      toast({ title: 'Success', description: 'Quotation created successfully' });
      setIsCreateDialogOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create quotation',
        variant: 'destructive',
      });
    },
  });

  // Delete quotation mutation
  const deleteQuotationMutation = useMutation({
    mutationFn: (id: number) => apiRequest('DELETE', `/api/quotations/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/quotations'] });
      toast({ title: 'Success', description: 'Quotation deleted successfully' });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete quotation',
        variant: 'destructive',
      });
    },
  });

  const convertToOrderMutation = useMutation({
    mutationFn: (id: number) => apiRequest('POST', `/api/quotations/${id}/convert-to-order`),
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: ['/api/quotations'] });
      queryClient.invalidateQueries({ queryKey: ['/api/orders'] });
      toast({ 
        title: 'Success', 
        description: `Quotation converted to order ${order.orderNumber} successfully` 
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to convert quotation to order',
        variant: 'destructive',
      });
    },
  });

  // Product form schema
  const productFormSchema = z.object({
    name: z.string().min(1, "Product name is required"),
    sku: z.string().optional(),
    brand: z.string().optional(),
    category: z.string().optional(),
    price: z.number().min(0, "Price must be positive"),
    costPrice: z.number().min(0, "Cost price must be positive").optional(),
    description: z.string().optional(),
    stockQuantity: z.number().min(0, "Stock quantity must be positive").optional(),
    isActive: z.boolean().default(true),
  });

  type ProductFormData = z.infer<typeof productFormSchema>;

  // Product form
  const productForm = useForm<ProductFormData>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: '',
      sku: '',
      brand: '',
      category: '',
      price: 0,
      costPrice: 0,
      description: '',
      stockQuantity: 0,
      isActive: true,
    },
  });

  // Create product mutation
  const createProductMutation = useMutation({
    mutationFn: async (data: ProductFormData) => {
      return await apiRequest('POST', '/api/products', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/products'] });
      setIsProductDialogOpen(false);
      productForm.reset();
      toast({
        title: 'Success',
        description: 'Product created successfully',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to create product',
        variant: 'destructive',
      });
    },
  });

  // Filter quotations
  const filteredQuotations = useMemo(() => {
    const quotationsArray = safeArray(quotations);
    
    return quotationsArray.filter((quotation) => {
      const matchesSearch = 
        safeString(quotation.quotationNumber).toLowerCase().includes(searchTerm.toLowerCase()) ||
        safeString(quotation.customer?.name).toLowerCase().includes(searchTerm.toLowerCase()) ||
        safeString(quotation.customer?.email).toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === 'all' || quotation.status === statusFilter;
      
      return matchesSearch && matchesStatus;
    });
  }, [quotations, searchTerm, statusFilter]);

  // Calculate stats
  const stats = useMemo(() => {
    const quotationsArray = safeArray(quotations);
    
    return {
      total: quotationsArray.length,
      draft: quotationsArray.filter(q => q.status === 'draft').length,
      sent: quotationsArray.filter(q => q.status === 'sent').length,
      accepted: quotationsArray.filter(q => q.status === 'accepted').length,
      totalValue: quotationsArray.reduce((sum, q) => sum + safeNumber(q.totalAmount), 0),
    };
  }, [quotations]);

  const handleDelete = (id: number) => {
    if (window.confirm('Are you sure you want to delete this quotation?')) {
      deleteQuotationMutation.mutate(id);
    }
  };

  const handleConvertToOrder = (id: number) => {
    if (window.confirm('Are you sure you want to convert this quotation to an order?')) {
      convertToOrderMutation.mutate(id);
    }
  };

  const handleExportPDF = async (id: number) => {
    try {
      const response = await fetch(`/api/quotations/${id}/pdf`, {
        method: 'GET',
        credentials: 'include',
      });
      
      if (!response.ok) {
        throw new Error('Failed to export PDF');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `quotation-${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({
        title: 'Success',
        description: 'PDF exported successfully',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to export PDF',
        variant: 'destructive',
      });
    }
  };

  if (error) {
    return (
      <div className="p-6">
        <div className="text-center py-8 text-red-600">
          Error loading quotations: {error.message}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Quotations</h1>
          <p className="text-gray-600">Manage customer quotations and proposals</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Create Quotation
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Quotation</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit((data) => createQuotationMutation.mutate(data))} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Quotation Title *</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter quotation title" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="customerId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Customer *</FormLabel>
                        <Select 
                          onValueChange={(value) => {
                            const customerId = parseInt(value);
                            field.onChange(customerId);
                            
                            // Auto-fill client information based on selected customer
                            const selectedCustomer = safeCustomers.find(c => c.id === customerId);
                            if (selectedCustomer) {
                              form.setValue('clientName', selectedCustomer.name);
                              form.setValue('clientEmail', selectedCustomer.email);
                              form.setValue('clientPhone', selectedCustomer.phone || '');
                            }
                          }} 
                          value={field.value?.toString()}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select customer" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {safeCustomers.map((customer) => (
                              <SelectItem key={customer.id} value={customer.id.toString()}>
                                {customer.name} ({customer.email})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="clientName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Client Name *</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter client name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="clientEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Client Email *</FormLabel>
                        <FormControl>
                          <Input {...field} type="email" placeholder="Enter client email" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="clientPhone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Client Phone *</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter client phone" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="validityPeriod"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Validity Period</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select validity period" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="7_days">7 Days</SelectItem>
                            <SelectItem value="15_days">15 Days</SelectItem>
                            <SelectItem value="30_days">30 Days</SelectItem>
                            <SelectItem value="60_days">60 Days</SelectItem>
                            <SelectItem value="90_days">90 Days</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="paymentTerms"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Payment Terms</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select payment terms" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="net_30">Net 30</SelectItem>
                            <SelectItem value="net_60">Net 60</SelectItem>
                            <SelectItem value="net_90">Net 90</SelectItem>
                            <SelectItem value="cash_on_delivery">Cash on Delivery</SelectItem>
                            <SelectItem value="advance_payment">Advance Payment</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="taxRate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tax Rate (%)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            step="0.1" 
                            placeholder="0" 
                            {...field} 
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="discountType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Discount Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select discount type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="percentage">Percentage (%)</SelectItem>
                            <SelectItem value="amount">Fixed Amount ($)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="discountValue"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Discount Value</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            step="0.01" 
                            placeholder="0.00" 
                            {...field} 
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Items Section */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label className="text-base font-medium">Items *</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => appendItem({ 
                        productId: 0, 
                        modelNumber: '', 
                        description: '', 
                        quantity: 1, 
                        unitPrice: 0, 
                        cost: 0, 
                        itemDiscountType: 'none', 
                        itemDiscountValue: 0, 
                        notes: '' 
                      })}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Item
                    </Button>
                  </div>
                  
                  <div className="space-y-3">
                    {itemFields.map((field, index) => {
                      // Calculate total for this item
                      const itemData = form.watch(`items.${index}`);
                      const itemTotal = (itemData?.quantity || 0) * (itemData?.unitPrice || 0);
                      
                      return (
                        <div key={field.id} className="grid grid-cols-1 lg:grid-cols-8 gap-2 items-end p-4 border rounded-lg">
                          <FormField
                            control={form.control}
                            name={`items.${index}.productId`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Product *</FormLabel>
                                <div className="flex gap-2">
                                  <Select 
                                    onValueChange={(value) => {
                                      const productId = parseInt(value);
                                      field.onChange(productId);
                                      
                                      // Auto-fill product information
                                      const selectedProduct = safeProducts.find(p => p.id === productId);
                                      if (selectedProduct) {
                                        form.setValue(`items.${index}.modelNumber`, selectedProduct.model || selectedProduct.sku || '');
                                        form.setValue(`items.${index}.description`, selectedProduct.description || selectedProduct.name || '');
                                        form.setValue(`items.${index}.unitPrice`, parseFloat(selectedProduct.price) || 0);
                                        form.setValue(`items.${index}.cost`, parseFloat(selectedProduct.costPrice) || 0);
                                      }
                                    }} 
                                    value={field.value?.toString()}
                                  >
                                    <FormControl>
                                      <SelectTrigger>
                                        <SelectValue placeholder="Select product" />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      <div className="p-2 border-b">
                                        <Input
                                          placeholder="Search by name or SKU..."
                                          value={productSearch}
                                          onChange={(e) => setProductSearch(e.target.value)}
                                          className="mb-2"
                                        />
                                      </div>
                                      {filteredProducts.length > 0 ? (
                                        filteredProducts.map((product) => (
                                          <SelectItem key={product.id} value={product.id.toString()}>
                                            {product.name} ({product.sku}) - ${product.price}
                                          </SelectItem>
                                        ))
                                      ) : (
                                        <div className="p-2 text-gray-500">No products found</div>
                                      )}
                                      <div className="p-2 border-t">
                                        <Button
                                          type="button"
                                          variant="outline"
                                          size="sm"
                                          className="w-full"
                                          onClick={() => setIsProductDialogOpen(true)}
                                        >
                                          <Plus className="h-4 w-4 mr-2" />
                                          Add New Product
                                        </Button>
                                      </div>
                                    </SelectContent>
                                  </Select>
                                </div>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={form.control}
                            name={`items.${index}.modelNumber`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Model Number *</FormLabel>
                                <FormControl>
                                  <Input {...field} placeholder="Model number" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={form.control}
                            name={`items.${index}.description`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Description *</FormLabel>
                                <FormControl>
                                  <Input {...field} placeholder="Description" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={form.control}
                            name={`items.${index}.quantity`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Quantity *</FormLabel>
                                <FormControl>
                                  <Input 
                                    type="number" 
                                    min="1" 
                                    {...field} 
                                    onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={form.control}
                            name={`items.${index}.unitPrice`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Unit Price *</FormLabel>
                                <FormControl>
                                  <Input 
                                    type="number" 
                                    step="0.01" 
                                    min="0" 
                                    {...field} 
                                    onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={form.control}
                            name={`items.${index}.cost`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Cost</FormLabel>
                                <FormControl>
                                  <Input 
                                    type="number" 
                                    step="0.01" 
                                    min="0" 
                                    {...field} 
                                    onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <div className="space-y-2">
                            <Label className="text-sm font-medium">Total</Label>
                            <div className="px-3 py-2 bg-gray-50 border rounded-md text-sm font-medium">
                              ${itemTotal.toFixed(2)}
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeItem(index)}
                              disabled={itemFields.length === 1}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Minus className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Notes</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Customer-facing notes" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="internalNotes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Internal Notes</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Internal notes (not visible to customer)" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div className="flex justify-end space-x-2 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsCreateDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createQuotationMutation.isPending}>
                    {createQuotationMutation.isPending ? 'Creating...' : 'Create Quotation'}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Total Quotations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.total}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Draft</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-600">{stats.draft}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Sent</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.sent}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Accepted</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.accepted}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Total Value</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">${stats.totalValue.toFixed(2)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Search quotations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="sent">Sent</SelectItem>
            <SelectItem value="accepted">Accepted</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
            <SelectItem value="expired">Expired</SelectItem>
            <SelectItem value="converted">Converted</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Quotations Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Quotations ({filteredQuotations.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">Loading quotations...</div>
          ) : filteredQuotations.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              {searchTerm || statusFilter !== 'all' ? 'No quotations match your filters' : 'No quotations found'}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Quotation #</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Validity</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredQuotations.map((quotation) => (
                  <TableRow key={quotation.id}>
                    <TableCell className="font-medium">
                      {safeString(quotation.quotationNumber)}
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{safeString(quotation.customer?.name)}</div>
                        <div className="text-sm text-gray-500">{safeString(quotation.customer?.email)}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(quotation.status)}>
                        {getStatusText(quotation.status)}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">
                      ${safeNumber(quotation.totalAmount).toFixed(2)}
                    </TableCell>
                    <TableCell>
                      {safeString(quotation.validityPeriod).replace('_', ' ')}
                    </TableCell>
                    <TableCell>
                      {safeDate(quotation.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          title="View quotation"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          title="Edit quotation"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-green-600 hover:text-green-700"
                          onClick={() => handleExportPDF(quotation.id)}
                          title="Export PDF"
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                        {quotation.status === 'accepted' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-blue-600 hover:text-blue-700"
                            onClick={() => handleConvertToOrder(quotation.id)}
                            title="Convert to order"
                            disabled={convertToOrderMutation.isPending}
                          >
                            <ShoppingCart className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                          onClick={() => handleDelete(quotation.id)}
                          title="Delete quotation"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Add Product Dialog */}
      <Dialog open={isProductDialogOpen} onOpenChange={setIsProductDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Product</DialogTitle>
            <DialogDescription>
              Create a new product to add to your quotations
            </DialogDescription>
          </DialogHeader>
          <Form {...productForm}>
            <form onSubmit={productForm.handleSubmit((data) => createProductMutation.mutate(data))} className="space-y-4">
              <FormField
                control={productForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Product Name *</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter product name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={productForm.control}
                  name="sku"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>SKU</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Product SKU" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={productForm.control}
                  name="brand"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Brand</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Product brand" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={productForm.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Product category" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={productForm.control}
                  name="price"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Price ($) *</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.01" 
                          {...field} 
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          placeholder="0.00" 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={productForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <textarea 
                        {...field} 
                        className="w-full p-2 border rounded-md resize-none"
                        rows={3}
                        placeholder="Product description"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsProductDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={createProductMutation.isPending}>
                  {createProductMutation.isPending ? 'Creating...' : 'Create Product'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}