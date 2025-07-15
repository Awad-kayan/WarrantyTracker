import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { 
  Globe, 
  Building, 
  Users, 
  Settings, 
  CreditCard,
  Activity,
  CheckCircle,
  XCircle,
  AlertCircle,
  Plus,
  Edit,
  Trash2,
  PauseCircle,
  PlayCircle,
  BarChart3,
  DollarSign,
  Calendar,
  Package
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { format } from 'date-fns';

// Types for multi-tenant management
interface TenantConfig {
  id: string;
  name: string;
  domain: string;
  subdomain: string;
  status: 'active' | 'inactive' | 'suspended';
  plan: 'starter' | 'professional' | 'enterprise';
  settings: {
    maxUsers: number;
    maxDevices: number;
    maxStorage: number;
    features: string[];
    customBranding: boolean;
    apiAccess: boolean;
    advancedReporting: boolean;
    multiLanguage: boolean;
  };
  createdAt: string;
  updatedAt: string;
  expiresAt?: string;
}

interface TenantUsage {
  tenantId: string;
  period: string;
  users: number;
  devices: number;
  storage: number;
  apiCalls: number;
  features: Record<string, number>;
  lastUpdated: string;
}

interface TenantBilling {
  tenantId: string;
  plan: string;
  monthlyFee: number;
  usage: {
    users: number;
    devices: number;
    storage: number;
    apiCalls: number;
  };
  limits: {
    users: number;
    devices: number;
    storage: number;
    apiCalls: number;
  };
  overageCharges: number;
  nextBillingDate: string;
}

export default function MultiTenant() {
  const [selectedTenant, setSelectedTenant] = useState<TenantConfig | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [newTenant, setNewTenant] = useState({
    name: '',
    domain: '',
    subdomain: '',
    plan: 'starter',
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch tenant configurations
  const { data: tenants = [] } = useQuery<TenantConfig[]>({
    queryKey: ['/api/multi-tenant/tenants'],
    refetchInterval: 30000,
  });

  // Fetch tenant usage data
  const { data: tenantUsage = [] } = useQuery<TenantUsage[]>({
    queryKey: ['/api/multi-tenant/usage'],
    refetchInterval: 30000,
  });

  // Fetch tenant billing data
  const { data: tenantBilling = [] } = useQuery<TenantBilling[]>({
    queryKey: ['/api/multi-tenant/billing'],
    refetchInterval: 30000,
  });

  // Fetch tenant analytics
  const { data: analytics } = useQuery({
    queryKey: ['/api/multi-tenant/analytics'],
    refetchInterval: 60000,
  });

  // Create tenant mutation
  const createTenant = useMutation({
    mutationFn: async (tenantData: any) => {
      const response = await fetch('/api/multi-tenant/tenants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(tenantData),
      });
      if (!response.ok) throw new Error('Failed to create tenant');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/multi-tenant/tenants'] });
      setShowCreateDialog(false);
      setNewTenant({ name: '', domain: '', subdomain: '', plan: 'starter' });
      toast({
        title: 'Success',
        description: 'Tenant created successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create tenant',
        variant: 'destructive',
      });
    },
  });

  // Update tenant mutation
  const updateTenant = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await fetch(`/api/multi-tenant/tenants/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to update tenant');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/multi-tenant/tenants'] });
      setShowEditDialog(false);
      toast({
        title: 'Success',
        description: 'Tenant updated successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update tenant',
        variant: 'destructive',
      });
    },
  });

  // Delete tenant mutation
  const deleteTenant = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/multi-tenant/tenants/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to delete tenant');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/multi-tenant/tenants'] });
      toast({
        title: 'Success',
        description: 'Tenant deleted successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete tenant',
        variant: 'destructive',
      });
    },
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'inactive':
        return 'bg-gray-100 text-gray-800';
      case 'suspended':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'inactive':
        return <PauseCircle className="h-4 w-4 text-gray-500" />;
      case 'suspended':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-500" />;
    }
  };

  const getPlanColor = (plan: string) => {
    switch (plan) {
      case 'starter':
        return 'bg-blue-100 text-blue-800';
      case 'professional':
        return 'bg-purple-100 text-purple-800';
      case 'enterprise':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getTenantUsage = (tenantId: string) => {
    return tenantUsage.find(usage => usage.tenantId === tenantId);
  };

  const getTenantBilling = (tenantId: string) => {
    return tenantBilling.find(billing => billing.tenantId === tenantId);
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Multi-Tenant Management</h1>
          <p className="text-gray-500 mt-2">Manage tenant organizations, usage, and billing</p>
        </div>
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Tenant
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Create New Tenant</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Organization Name</Label>
                <Input
                  id="name"
                  value={newTenant.name}
                  onChange={(e) => setNewTenant({ ...newTenant, name: e.target.value })}
                  placeholder="Acme Corporation"
                />
              </div>
              <div>
                <Label htmlFor="domain">Domain</Label>
                <Input
                  id="domain"
                  value={newTenant.domain}
                  onChange={(e) => setNewTenant({ ...newTenant, domain: e.target.value })}
                  placeholder="acme.com"
                />
              </div>
              <div>
                <Label htmlFor="subdomain">Subdomain</Label>
                <Input
                  id="subdomain"
                  value={newTenant.subdomain}
                  onChange={(e) => setNewTenant({ ...newTenant, subdomain: e.target.value })}
                  placeholder="acme"
                />
              </div>
              <div>
                <Label htmlFor="plan">Plan</Label>
                <Select value={newTenant.plan} onValueChange={(value) => setNewTenant({ ...newTenant, plan: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="starter">Starter</SelectItem>
                    <SelectItem value="professional">Professional</SelectItem>
                    <SelectItem value="enterprise">Enterprise</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={() => createTenant.mutate(newTenant)}
                  disabled={createTenant.isPending}
                >
                  Create
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="tenants" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="tenants">Tenants</TabsTrigger>
          <TabsTrigger value="usage">Usage</TabsTrigger>
          <TabsTrigger value="billing">Billing</TabsTrigger>
        </TabsList>

        <TabsContent value="tenants" className="space-y-6">
          {/* Tenant Overview */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Tenants</p>
                    <p className="text-2xl font-bold">{tenants.length}</p>
                  </div>
                  <Building className="h-8 w-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Active</p>
                    <p className="text-2xl font-bold text-green-600">
                      {tenants.filter(t => t.status === 'active').length}
                    </p>
                  </div>
                  <CheckCircle className="h-8 w-8 text-green-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Inactive</p>
                    <p className="text-2xl font-bold text-gray-600">
                      {tenants.filter(t => t.status === 'inactive').length}
                    </p>
                  </div>
                  <PauseCircle className="h-8 w-8 text-gray-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Suspended</p>
                    <p className="text-2xl font-bold text-red-600">
                      {tenants.filter(t => t.status === 'suspended').length}
                    </p>
                  </div>
                  <XCircle className="h-8 w-8 text-red-500" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Tenant List */}
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {tenants.map((tenant) => {
              const usage = getTenantUsage(tenant.id);
              const billing = getTenantBilling(tenant.id);
              
              return (
                <Card key={tenant.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(tenant.status)}
                        <CardTitle className="text-lg">{tenant.name}</CardTitle>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={getStatusColor(tenant.status)}>
                          {tenant.status}
                        </Badge>
                        <Badge className={getPlanColor(tenant.plan)}>
                          {tenant.plan}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="text-sm">
                        <p className="text-gray-600">Domain: <span className="font-medium">{tenant.domain}</span></p>
                        <p className="text-gray-600">Subdomain: <span className="font-medium">{tenant.subdomain}</span></p>
                      </div>
                      
                      {usage && (
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span>Users:</span>
                            <span>{usage.users}/{tenant.settings.maxUsers}</span>
                          </div>
                          <Progress value={(usage.users / tenant.settings.maxUsers) * 100} className="h-2" />
                          
                          <div className="flex justify-between text-sm">
                            <span>Devices:</span>
                            <span>{usage.devices}/{tenant.settings.maxDevices}</span>
                          </div>
                          <Progress value={(usage.devices / tenant.settings.maxDevices) * 100} className="h-2" />
                          
                          <div className="flex justify-between text-sm">
                            <span>Storage:</span>
                            <span>{formatBytes(usage.storage)}/{formatBytes(tenant.settings.maxStorage)}</span>
                          </div>
                          <Progress value={(usage.storage / tenant.settings.maxStorage) * 100} className="h-2" />
                        </div>
                      )}
                      
                      {billing && (
                        <div className="bg-gray-50 p-3 rounded-lg">
                          <div className="flex justify-between text-sm">
                            <span>Monthly Fee:</span>
                            <span className="font-medium">${billing.monthlyFee}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span>Overage:</span>
                            <span className="font-medium">${billing.overageCharges}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span>Next Billing:</span>
                            <span className="font-medium">{format(new Date(billing.nextBillingDate), 'MMM dd')}</span>
                          </div>
                        </div>
                      )}
                      
                      <div className="flex justify-between items-center pt-3 border-t">
                        <div className="text-xs text-gray-500">
                          Created: {format(new Date(tenant.createdAt), 'MMM dd, yyyy')}
                        </div>
                        <div className="flex gap-2">
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => {
                              setSelectedTenant(tenant);
                              setShowEditDialog(true);
                            }}
                          >
                            <Edit className="h-3 w-3" />
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => {
                              if (confirm('Are you sure you want to delete this tenant?')) {
                                deleteTenant.mutate(tenant.id);
                              }
                            }}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="usage" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Users Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {tenantUsage.map((usage, index) => {
                    const tenant = tenants.find(t => t.id === usage.tenantId);
                    if (!tenant) return null;
                    
                    return (
                      <div key={index} className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{tenant.name}</p>
                          <p className="text-sm text-gray-500">{usage.users} users</p>
                        </div>
                        <div className="w-32">
                          <Progress value={(usage.users / tenant.settings.maxUsers) * 100} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Device Usage</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {tenantUsage.map((usage, index) => {
                    const tenant = tenants.find(t => t.id === usage.tenantId);
                    if (!tenant) return null;
                    
                    return (
                      <div key={index} className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{tenant.name}</p>
                          <p className="text-sm text-gray-500">{usage.devices} devices</p>
                        </div>
                        <div className="w-32">
                          <Progress value={(usage.devices / tenant.settings.maxDevices) * 100} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="billing" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {tenantBilling.map((billing, index) => {
              const tenant = tenants.find(t => t.id === billing.tenantId);
              if (!tenant) return null;
              
              return (
                <Card key={index}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <DollarSign className="h-5 w-5" />
                      {tenant.name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Plan:</span>
                        <Badge className={getPlanColor(billing.plan)}>
                          {billing.plan}
                        </Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Monthly Fee:</span>
                        <span className="font-medium">${billing.monthlyFee}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Overage Charges:</span>
                        <span className="font-medium">${billing.overageCharges}</span>
                      </div>
                      <div className="flex justify-between font-medium border-t pt-3">
                        <span>Total:</span>
                        <span>${billing.monthlyFee + billing.overageCharges}</span>
                      </div>
                      <div className="text-xs text-gray-500">
                        Next billing: {format(new Date(billing.nextBillingDate), 'MMM dd, yyyy')}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>

      {/* Edit Tenant Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Tenant</DialogTitle>
          </DialogHeader>
          {selectedTenant && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Organization Name</Label>
                  <Input defaultValue={selectedTenant.name} />
                </div>
                <div>
                  <Label>Status</Label>
                  <Select defaultValue={selectedTenant.status}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                      <SelectItem value="suspended">Suspended</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Plan</Label>
                  <Select defaultValue={selectedTenant.plan}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="starter">Starter</SelectItem>
                      <SelectItem value="professional">Professional</SelectItem>
                      <SelectItem value="enterprise">Enterprise</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Max Users</Label>
                  <Input type="number" defaultValue={selectedTenant.settings.maxUsers} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Max Devices</Label>
                  <Input type="number" defaultValue={selectedTenant.settings.maxDevices} />
                </div>
                <div>
                  <Label>Max Storage (GB)</Label>
                  <Input type="number" defaultValue={selectedTenant.settings.maxStorage / (1024 * 1024 * 1024)} />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowEditDialog(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={() => {
                    // Handle update logic here
                    setShowEditDialog(false);
                  }}
                >
                  Update
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}