import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import CustomerModal from "@/components/modals/customer-modal";
import SimpleDeviceModal from "@/components/modals/simple-device-modal";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Plus, 
  Search, 
  Users,
  Phone,
  Mail,
  MapPin,
  Package,
  Eye,
  Smartphone,
  Edit,
  Trash2
} from "lucide-react";

interface Customer {
  id: number;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  deviceCount: number;
  activeDevices: number;
  createdAt: string;
  lastActivity?: string;
}

export function CustomersPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [isDeviceModalOpen, setIsDeviceModalOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: customers = [], isLoading } = useQuery<Customer[]>({
    queryKey: ["/api/customers", { search: searchTerm }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (searchTerm) params.append("search", searchTerm);
      
      const response = await fetch(`/api/customers?${params}`);
      if (!response.ok) {
        throw new Error("Failed to fetch customers");
      }
      return response.json();
    },
  });

  // Fetch devices for each customer to show device count
  const { data: devices = [] } = useQuery({
    queryKey: ["/api/devices"],
    queryFn: async () => {
      const response = await fetch("/api/devices");
      if (!response.ok) {
        throw new Error("Failed to fetch devices");
      }
      return response.json();
    },
  });

  // Group devices by customer
  const customerDeviceCounts = devices.reduce((acc: Record<number, number>, device: any) => {
    acc[device.customerId] = (acc[device.customerId] || 0) + 1;
    return acc;
  }, {});

  const filteredCustomers = customers.filter(customer => 
    !searchTerm || 
    customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.phone.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (customer.email && customer.email.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  // Delete customer mutation
  const deleteCustomerMutation = useMutation({
    mutationFn: async (customerId: number) => {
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
      const errorMessage = error?.message || 'Failed to delete customer';
      if (errorMessage.includes("Access denied") || errorMessage.includes("Admin role required")) {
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
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  const handleDeleteCustomer = (customerId: number) => {
    if (user?.role !== 'admin') {
      toast({
        title: "Access Denied",
        description: "You don't have permission to delete customers. Only administrators can perform delete operations.",
        variant: "destructive",
      });
      return;
    }
    
    if (confirm("Are you sure you want to delete this customer? This action cannot be undone.")) {
      deleteCustomerMutation.mutate(customerId);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading customers...</div>
      </div>
    );
  }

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
              Manage customer information and device history
            </p>
          </div>
          <Button 
            className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white shadow-lg hover:shadow-xl transition-all duration-300"
            onClick={() => setIsCustomerModalOpen(true)}
          >
            <Plus className="h-4 w-4 mr-2" />
            <span>Add Customer</span>
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          placeholder="Search customers..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Customers Grid */}
      {filteredCustomers.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No customers found</h3>
            <p className="text-gray-600 text-center max-w-sm">
              {searchTerm 
                ? "No customers match your search. Try a different search term."
                : "No customers have been added yet. Add your first customer to get started."
              }
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCustomers.map((customer) => (
            <Card key={customer.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">{customer.name}</CardTitle>
                    <CardDescription className="flex items-center space-x-1 mt-1">
                      <Phone className="h-3 w-3" />
                      <span>{customer.phone}</span>
                    </CardDescription>
                  </div>
                  <div className="flex space-x-1">
                    {(customerDeviceCounts[customer.id] || 0) > 0 && (
                      <Badge variant="outline" className="text-xs">
                        <Smartphone className="h-3 w-3 mr-1" />
                        {customerDeviceCounts[customer.id]} devices
                      </Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {customer.email && (
                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <Mail className="h-4 w-4" />
                    <span>{customer.email}</span>
                  </div>
                )}

                {customer.address && (
                  <div className="flex items-start space-x-2 text-sm text-gray-600">
                    <MapPin className="h-4 w-4 mt-0.5" />
                    <span className="line-clamp-2">{customer.address}</span>
                  </div>
                )}

                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center space-x-2 text-gray-600">
                    <Package className="h-4 w-4" />
                    <span>{customerDeviceCounts[customer.id] || 0} Devices</span>
                  </div>
                </div>

                <div className="text-xs text-gray-500 border-t pt-3">
                  <div>Customer since: {new Date(customer.createdAt).toLocaleDateString()}</div>
                  {customer.lastActivity && (
                    <div>Last activity: {new Date(customer.lastActivity).toLocaleDateString()}</div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="flex-1 min-w-[100px]"
                    onClick={(e) => {
                      e.preventDefault();
                      console.log("View Details clicked for customer:", customer.id);
                      console.log("Using React Router navigate to devices with customer filter");
                      navigate(`/devices?customer=${customer.id}`);
                    }}
                  >
                    <Eye className="h-4 w-4 mr-1" />
                    View Details
                  </Button>
                  <Button 
                    variant="default" 
                    size="sm" 
                    className="flex-1 min-w-[100px]"
                    onClick={() => {
                      setSelectedCustomerId(customer.id.toString());
                      setIsDeviceModalOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add Device
                  </Button>
                  {user?.role === 'admin' && (
                    <>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="text-blue-600 hover:text-blue-700"
                        onClick={() => navigate(`/customers/${customer.id}/edit`)}
                      >
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="text-red-600 hover:text-red-700"
                        onClick={() => handleDeleteCustomer(customer.id)}
                        disabled={deleteCustomerMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4 mr-1" />
                        Delete
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      
      <CustomerModal 
        open={isCustomerModalOpen} 
        onOpenChange={setIsCustomerModalOpen} 
      />
      
      <SimpleDeviceModal 
        open={isDeviceModalOpen} 
        onOpenChange={setIsDeviceModalOpen}
        preSelectedCustomerId={selectedCustomerId}
      />
    </div>
  );
}