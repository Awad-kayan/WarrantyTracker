import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Package, Search, Edit, Trash2, Eye, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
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
import type { Product } from '@shared/schema';

// Helper functions
const safeArray = (value: any) => Array.isArray(value) ? value : [];
const safeString = (value: any) => value ? String(value) : '';
const safeNumber = (value: any) => value ? Number(value) : 0;

const getCategoryColor = (category: string) => {
  switch (category) {
    case 'routers': return 'bg-blue-100 text-blue-800';
    case 'switches': return 'bg-green-100 text-green-800';
    case 'access_points': return 'bg-purple-100 text-purple-800';
    case 'firewalls': return 'bg-red-100 text-red-800';
    case 'cables': return 'bg-yellow-100 text-yellow-800';
    case 'adapters': return 'bg-indigo-100 text-indigo-800';
    case 'accessories': return 'bg-gray-100 text-gray-800';
    default: return 'bg-gray-100 text-gray-800';
  }
};

const getCategoryText = (category: string) => {
  switch (category) {
    case 'routers': return 'Routers';
    case 'switches': return 'Switches';
    case 'access_points': return 'Access Points';
    case 'firewalls': return 'Firewalls';
    case 'cables': return 'Cables';
    case 'adapters': return 'Adapters';
    case 'accessories': return 'Accessories';
    default: return 'Unknown';
  }
};

const getStockStatus = (stock: number, minimum: number) => {
  if (stock === 0) return { text: 'Out of Stock', color: 'bg-red-100 text-red-800' };
  if (stock <= minimum) return { text: 'Low Stock', color: 'bg-yellow-100 text-yellow-800' };
  return { text: 'In Stock', color: 'bg-green-100 text-green-800' };
};

export default function Products() {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [stockFilter, setStockFilter] = useState<string>('all');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch products
  const { data: products = [], isLoading, error } = useQuery<Product[]>({
    queryKey: ['/api/products'],
    queryFn: () => apiRequest('/api/products'),
    refetchInterval: 30000,
  });

  // Delete product mutation
  const deleteProductMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/products/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/products'] });
      toast({ title: 'Success', description: 'Product deleted successfully' });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete product',
        variant: 'destructive',
      });
    },
  });

  // Filter products
  const filteredProducts = useMemo(() => {
    const productsArray = safeArray(products);
    
    return productsArray.filter((product) => {
      const matchesSearch = 
        safeString(product.name).toLowerCase().includes(searchTerm.toLowerCase()) ||
        safeString(product.brand).toLowerCase().includes(searchTerm.toLowerCase()) ||
        safeString(product.model).toLowerCase().includes(searchTerm.toLowerCase()) ||
        safeString(product.sku).toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesCategory = categoryFilter === 'all' || product.category === categoryFilter;
      
      const matchesStock = stockFilter === 'all' || 
        (stockFilter === 'in_stock' && product.stockQuantity > product.minimumStock) ||
        (stockFilter === 'low_stock' && product.stockQuantity <= product.minimumStock && product.stockQuantity > 0) ||
        (stockFilter === 'out_of_stock' && product.stockQuantity === 0);
      
      return matchesSearch && matchesCategory && matchesStock;
    });
  }, [products, searchTerm, categoryFilter, stockFilter]);

  // Calculate stats
  const stats = useMemo(() => {
    const productsArray = safeArray(products);
    
    return {
      total: productsArray.length,
      inStock: productsArray.filter(p => p.stockQuantity > p.minimumStock).length,
      lowStock: productsArray.filter(p => p.stockQuantity <= p.minimumStock && p.stockQuantity > 0).length,
      outOfStock: productsArray.filter(p => p.stockQuantity === 0).length,
      totalValue: productsArray.reduce((sum, p) => sum + (safeNumber(p.price) * safeNumber(p.stockQuantity)), 0),
    };
  }, [products]);

  const handleDelete = (id: number) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      deleteProductMutation.mutate(id);
    }
  };

  if (error) {
    return (
      <div className="p-6">
        <div className="text-center py-8 text-red-600">
          Error loading products: {error.message}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Products</h1>
          <p className="text-gray-600">Manage your product catalog and inventory</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Add Product
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add New Product</DialogTitle>
            </DialogHeader>
            <div className="p-4">
              <p className="text-gray-600">Product creation form will be implemented here.</p>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Total Products</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.total}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">In Stock</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.inStock}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Low Stock</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats.lowStock}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Out of Stock</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.outOfStock}</div>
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
            placeholder="Search products..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="Filter by category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            <SelectItem value="routers">Routers</SelectItem>
            <SelectItem value="switches">Switches</SelectItem>
            <SelectItem value="access_points">Access Points</SelectItem>
            <SelectItem value="firewalls">Firewalls</SelectItem>
            <SelectItem value="cables">Cables</SelectItem>
            <SelectItem value="adapters">Adapters</SelectItem>
            <SelectItem value="accessories">Accessories</SelectItem>
          </SelectContent>
        </Select>
        
        <Select value={stockFilter} onValueChange={setStockFilter}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="Filter by stock" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Stock Levels</SelectItem>
            <SelectItem value="in_stock">In Stock</SelectItem>
            <SelectItem value="low_stock">Low Stock</SelectItem>
            <SelectItem value="out_of_stock">Out of Stock</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Products Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Products ({filteredProducts.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">Loading products...</div>
          ) : filteredProducts.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              {searchTerm || categoryFilter !== 'all' || stockFilter !== 'all' ? 'No products match your filters' : 'No products found'}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProducts.map((product) => {
                  const stockStatus = getStockStatus(product.stockQuantity, product.minimumStock);
                  return (
                    <TableRow key={product.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{safeString(product.name)}</div>
                          <div className="text-sm text-gray-500">
                            {safeString(product.brand)} {safeString(product.model)}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={getCategoryColor(product.category)}>
                          {getCategoryText(product.category)}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {safeString(product.sku)}
                      </TableCell>
                      <TableCell className="font-medium">
                        ${safeNumber(product.price).toFixed(2)}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>{safeNumber(product.stockQuantity)} units</div>
                          <div className="text-gray-500">Min: {safeNumber(product.minimumStock)}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={stockStatus.color}>
                          {stockStatus.text}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            title="View product"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            title="Edit product"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                            onClick={() => handleDelete(product.id)}
                            title="Delete product"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}