import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { AdvancedSearch } from '@/components/ui/advanced-search';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertTriangle,
  Package,
  Plus,
  Edit,
  Trash2,
  Download,
  Upload,
  Search,
  Filter,
  BarChart3,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  CheckCircle,
  Zap
} from 'lucide-react';

interface InventoryItem {
  id: string;
  name: string;
  partNumber: string;
  category: string;
  description: string;
  quantity: number;
  minimumStock: number;
  unitCost: number;
  vendor: string;
  location: string;
  status: 'in_stock' | 'low_stock' | 'out_of_stock';
  lastUpdated: string;
  usageHistory: {
    month: string;
    used: number;
    received: number;
  }[];
}

export default function Inventory() {
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [searchFilters, setSearchFilters] = useState({});
  const queryClient = useQueryClient();

  // Fetch inventory data
  const { data: inventory = [], isLoading } = useQuery({
    queryKey: ['/api/inventory'],
    queryFn: () => apiRequest('GET', '/api/inventory'),
  });

  // Calculate inventory statistics
  const stats = useMemo(() => {
    const totalItems = inventory.length;
    const lowStock = inventory.filter((item: InventoryItem) => item.status === 'low_stock').length;
    const outOfStock = inventory.filter((item: InventoryItem) => item.status === 'out_of_stock').length;
    const totalValue = inventory.reduce((sum: number, item: InventoryItem) => sum + (item.quantity * item.unitCost), 0);
    
    return {
      totalItems,
      lowStock,
      outOfStock,
      totalValue,
      inStock: totalItems - lowStock - outOfStock
    };
  }, [inventory]);

  // Add new item mutation
  const addItemMutation = useMutation({
    mutationFn: (newItem: Partial<InventoryItem>) => 
      apiRequest('POST', '/api/inventory', newItem),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/inventory'] });
      setIsAddDialogOpen(false);
    }
  });

  // Update item mutation
  const updateItemMutation = useMutation({
    mutationFn: ({ id, ...updates }: { id: string } & Partial<InventoryItem>) => 
      apiRequest('PUT', `/api/inventory/${id}`, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/inventory'] });
      setIsEditDialogOpen(false);
    }
  });

  // Delete item mutation
  const deleteItemMutation = useMutation({
    mutationFn: (id: string) => 
      apiRequest('DELETE', `/api/inventory/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/inventory'] });
    }
  });

  const handleSearch = (filters: any) => {
    setSearchFilters(filters);
  };

  const handleClearSearch = () => {
    setSearchFilters({});
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      in_stock: { label: 'In Stock', variant: 'success' as const, icon: CheckCircle },
      low_stock: { label: 'Low Stock', variant: 'warning' as const, icon: AlertTriangle },
      out_of_stock: { label: 'Out of Stock', variant: 'destructive' as const, icon: AlertCircle }
    };
    const config = statusConfig[status as keyof typeof statusConfig];
    const Icon = config.icon;
    
    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="w-3 h-3" />
        {config.label}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
        <div className="flex items-center justify-center h-screen">
          <LoadingSpinner size="lg" text="Loading inventory data..." />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Header */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 opacity-95"></div>
        <div className="absolute inset-0 bg-white/5 backdrop-blur-sm"></div>
        
        <div className="relative z-10">
          <div className="container mx-auto px-4 py-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shadow-lg">
                  <Package className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h1 className="text-4xl font-bold tracking-tight text-white mb-2">
                    📦 Inventory Management
                  </h1>
                  <p className="text-blue-100 text-lg font-medium">
                    Track spare parts and stock levels
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-4">
                <Button 
                  onClick={() => setIsAddDialogOpen(true)}
                  className="bg-white/20 backdrop-blur-sm border border-white/30 text-white hover:bg-white/30"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Item
                </Button>
                <Button 
                  variant="outline"
                  className="bg-white/20 backdrop-blur-sm border border-white/30 text-white hover:bg-white/30"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8 space-y-8">
        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          <Card className="group border-0 shadow-lg hover:shadow-xl transition-all duration-300">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600">
                  <Package className="w-6 h-6" />
                </div>
                <span className="text-2xl font-bold text-blue-900">{stats.totalItems}</span>
              </div>
              <h3 className="text-sm font-medium text-gray-600 mt-2">Total Items</h3>
            </CardContent>
          </Card>

          <Card className="group border-0 shadow-lg hover:shadow-xl transition-all duration-300">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center text-green-600">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <span className="text-2xl font-bold text-green-900">{stats.inStock}</span>
              </div>
              <h3 className="text-sm font-medium text-gray-600 mt-2">In Stock</h3>
            </CardContent>
          </Card>

          <Card className="group border-0 shadow-lg hover:shadow-xl transition-all duration-300">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-xl bg-yellow-100 flex items-center justify-center text-yellow-600">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <span className="text-2xl font-bold text-yellow-900">{stats.lowStock}</span>
              </div>
              <h3 className="text-sm font-medium text-gray-600 mt-2">Low Stock</h3>
            </CardContent>
          </Card>

          <Card className="group border-0 shadow-lg hover:shadow-xl transition-all duration-300">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-xl bg-red-100 flex items-center justify-center text-red-600">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <span className="text-2xl font-bold text-red-900">{stats.outOfStock}</span>
              </div>
              <h3 className="text-sm font-medium text-gray-600 mt-2">Out of Stock</h3>
            </CardContent>
          </Card>

          <Card className="group border-0 shadow-lg hover:shadow-xl transition-all duration-300">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center text-purple-600">
                  <BarChart3 className="w-6 h-6" />
                </div>
                <span className="text-2xl font-bold text-purple-900">${stats.totalValue.toFixed(0)}</span>
              </div>
              <h3 className="text-sm font-medium text-gray-600 mt-2">Total Value</h3>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filter */}
        <Card className="border-0 shadow-lg">
          <CardContent className="p-6">
            <AdvancedSearch
              onSearch={handleSearch}
              onClear={handleClearSearch}
              placeholder="Search inventory items, part numbers, vendors..."
            />
          </CardContent>
        </Card>

        {/* Inventory Table */}
        <Card className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="w-5 h-5" />
              Inventory Items
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item Name</TableHead>
                  <TableHead>Part Number</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Unit Cost</TableHead>
                  <TableHead>Vendor</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {inventory.map((item: InventoryItem) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell className="font-mono text-sm">{item.partNumber}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{item.category}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{item.quantity}</span>
                        <span className="text-sm text-muted-foreground">
                          (min: {item.minimumStock})
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>${item.unitCost.toFixed(2)}</TableCell>
                    <TableCell>{item.vendor}</TableCell>
                    <TableCell>{getStatusBadge(item.status)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedItem(item);
                            setIsEditDialogOpen(true);
                          }}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteItemMutation.mutate(item.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Add Item Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add New Inventory Item</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Item Name</Label>
              <Input id="name" placeholder="Enter item name" />
            </div>
            <div>
              <Label htmlFor="partNumber">Part Number</Label>
              <Input id="partNumber" placeholder="Enter part number" />
            </div>
            <div>
              <Label htmlFor="category">Category</Label>
              <Input id="category" placeholder="Enter category" />
            </div>
            <div>
              <Label htmlFor="quantity">Quantity</Label>
              <Input id="quantity" type="number" placeholder="Enter quantity" />
            </div>
            <div>
              <Label htmlFor="minimumStock">Minimum Stock</Label>
              <Input id="minimumStock" type="number" placeholder="Enter minimum stock" />
            </div>
            <div>
              <Label htmlFor="unitCost">Unit Cost</Label>
              <Input id="unitCost" type="number" step="0.01" placeholder="Enter unit cost" />
            </div>
            <div>
              <Label htmlFor="vendor">Vendor</Label>
              <Input id="vendor" placeholder="Enter vendor name" />
            </div>
            <div>
              <Label htmlFor="location">Location</Label>
              <Input id="location" placeholder="Enter location" />
            </div>
            <div className="col-span-2">
              <Label htmlFor="description">Description</Label>
              <Input id="description" placeholder="Enter description" />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-6">
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => {}}>
              Add Item
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}