import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Plus, Edit, Trash2, Phone, Mail, Building, Eye } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/auth-utils";
import { useAuth } from "@/hooks/use-auth";

export default function Customers() {
  const [searchTerm, setSearchTerm] = useState("");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { data: customers = [], isLoading } = useQuery({
    queryKey: ["/api/customers", searchTerm],
  });

  // Delete customer mutation
  const deleteCustomerMutation = useMutation({
    mutationFn: async (customerId: number) => {
      console.log('Deleting customer with ID:', customerId);
      return await apiRequest("DELETE", `/api/customers/${customerId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      toast({
        title: "Customer deleted",
        description: "The customer has been successfully deleted.",
      });
    },
    onError: (error: any) => {
      console.log('Customer deletion error:', error);
      
      // Check if the error is a response with a message
      const errorMessage = error?.message || error?.response?.data?.message || 'Unknown error';
      
      if (errorMessage.includes("Access denied") || 
          errorMessage.includes("Admin role required") ||
          errorMessage.includes("You don't have permission")) {
        toast({
          title: "Access Denied",
          description: "You don't have permission to delete customers. Only administrators can perform delete operations.",
          variant: "destructive",
        });
        return;
      }
      
      if (errorMessage.includes("Cannot delete customer because they have devices")) {
        toast({
          title: "Cannot Delete Customer",
          description: "This customer has devices associated with them. Please remove or reassign the devices first, then try deleting the customer again.",
          variant: "destructive",
        });
        return;
      }
      
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized", 
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      
      toast({
        title: "Error",
        description: errorMessage || "Failed to delete customer. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Handle view customer details
  const handleViewDetails = (customerId: number) => {
    console.log('View details clicked, ID:', customerId);
    if (!customerId) {
      toast({
        title: "Error",
        description: "Customer ID is missing",
        variant: "destructive",
      });
      return;
    }
    setLocation(`/customers/${customerId}`);
  };

  // Handle edit customer
  const handleEdit = (customerId: number) => {
    console.log('Edit customer clicked, ID:', customerId);
    if (!customerId) {
      toast({
        title: "Error",
        description: "Customer ID is missing",
        variant: "destructive",
      });
      return;
    }
    setLocation(`/customers/edit/${customerId}`);
  };

  // Handle delete customer
  const handleDelete = async (customerId: number, customerName: string) => {
    console.log('Delete customer clicked, ID:', customerId, 'Name:', customerName);
    if (!customerId) {
      toast({
        title: "Error",
        description: "Customer ID is missing",
        variant: "destructive",
      });
      return;
    }
    
    // Check if customer has devices first
    try {
      const response = await apiRequest("GET", "/api/devices");
      const devices = await response.json();
      const customerDevices = devices.filter((device: any) => device.customerId === customerId);
      
      if (customerDevices.length > 0) {
        const deviceList = customerDevices.map((device: any) => `${device.model} (${device.serialNumber})`).join(', ');
        
        toast({
          title: "Cannot Delete Customer",
          description: `This customer has ${customerDevices.length} device(s) associated: ${deviceList}. Please remove or reassign these devices first.`,
          variant: "destructive",
        });
        return;
      }
    } catch (error) {
      console.log('Error checking devices:', error);
    }
    
    if (window.confirm(`Are you sure you want to delete customer "${customerName}"? This action cannot be undone.`)) {
      deleteCustomerMutation.mutate(customerId);
    }
  };

  const filteredCustomers = (customers as any[]).filter((customer: any) => {
    return !searchTerm || 
      customer.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      customer.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      customer.company?.toLowerCase().includes(searchTerm.toLowerCase());
  });

  console.log('Customers data:', customers);
  console.log('Filtered customers:', filteredCustomers);

  return (
    <div className="space-y-6">
      {/* Header with Gradient Background */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 p-8 text-white shadow-2xl">
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-12 -translate-x-12"></div>
        
        <div className="relative z-10 flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold tracking-tight mb-2 bg-gradient-to-r from-white to-emerald-100 bg-clip-text text-transparent">
              Customers
            </h1>
            <p className="text-emerald-100 text-lg">
              Customer information and contact details management
            </p>
          </div>
          <Button 
            className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white shadow-lg hover:shadow-xl transition-all duration-300"
            onClick={() => setLocation("/customers/new")}
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Customer
          </Button>
        </div>
      </div>

      {/* Search */}
      <Card className="relative overflow-hidden bg-gradient-to-br from-blue-50 to-blue-100 border-0 shadow-xl hover:shadow-2xl transition-all duration-300">
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500"></div>
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center space-x-3">
            <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg shadow-lg">
              <Search className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Search Customers</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Search customers by name, email, or company..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Customers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-full flex items-center justify-center py-8">
            <div className="text-gray-500">Loading customers...</div>
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="col-span-full text-center py-8">
            <p className="text-gray-500">No customers found matching your criteria.</p>
          </div>
        ) : (
          filteredCustomers.map((customer: any) => (
            <Card key={customer.id} className="relative overflow-hidden bg-gradient-to-br from-gray-50 to-gray-100 border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{customer.name}</CardTitle>
                  <div className="flex space-x-1">
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => handleViewDetails(customer.id)}
                      title="View customer details"
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => handleEdit(customer.id)}
                      title="Edit customer"
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    {user?.role === 'admin' && (
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => handleDelete(customer.id, customer.name)}
                        disabled={deleteCustomerMutation.isPending}
                        title="Delete customer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <Mail className="w-4 h-4" />
                  <span>{customer.email}</span>
                </div>
                
                {customer.phone && (
                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <Phone className="w-4 h-4" />
                    <span>{customer.phone}</span>
                  </div>
                )}
                
                {customer.company && (
                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <Building className="w-4 h-4" />
                    <span>{customer.company}</span>
                  </div>
                )}
                
                <div className="pt-2 border-t border-gray-200">
                  <p className="text-xs text-gray-500">
                    Added {formatDistanceToNow(new Date(customer.createdAt), { addSuffix: true })}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
