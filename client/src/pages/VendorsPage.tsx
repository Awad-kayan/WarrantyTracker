import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import VendorModal from "@/components/modals/vendor-modal";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Plus, 
  Search, 
  Building2,
  Phone,
  Mail,
  MapPin,
  Package,
  User,
  Edit,
  Trash2,
  Eye
} from "lucide-react";

interface Vendor {
  id: number;
  name: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  address?: string;
  isActive: boolean;
  deviceCount: number;
  activeDevices: number;
  createdAt: string;
  lastActivity?: string;
}

export function VendorsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [isVendorModalOpen, setIsVendorModalOpen] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: vendors = [], isLoading } = useQuery<Vendor[]>({
    queryKey: ["/api/vendors", { search: searchTerm, status: statusFilter }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (searchTerm) params.append("search", searchTerm);
      if (statusFilter) params.append("status", statusFilter);
      
      const response = await fetch(`/api/vendors?${params}`);
      if (!response.ok) {
        throw new Error("Failed to fetch vendors");
      }
      return response.json();
    },
  });

  const filteredVendors = vendors.filter(vendor => {
    const matchesSearch = !searchTerm || 
      vendor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (vendor.contactPerson && vendor.contactPerson.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (vendor.phone && vendor.phone.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (vendor.email && vendor.email.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStatus = !statusFilter || 
      (statusFilter === "active" && vendor.isActive) ||
      (statusFilter === "inactive" && !vendor.isActive);
    
    return matchesSearch && matchesStatus;
  });

  // Delete vendor mutation
  const deleteVendorMutation = useMutation({
    mutationFn: async (vendorId: number) => {
      return await apiRequest("DELETE", `/api/vendors/${vendorId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vendors"] });
      toast({
        title: "Vendor deleted",
        description: "The vendor has been successfully deleted.",
      });
    },
    onError: (error: any) => {
      const errorMessage = error?.message || 'Failed to delete vendor';
      if (errorMessage.includes("Access denied") || errorMessage.includes("Admin role required")) {
        toast({
          title: "Access Denied",
          description: "You don't have permission to delete vendors. Only administrators can perform delete operations.",
          variant: "destructive",
        });
        return;
      }
      if (errorMessage.includes("Cannot delete vendor because they have") && errorMessage.includes("devices")) {
        toast({
          title: "Cannot Delete Vendor",
          description: "This vendor has devices associated with them. Please remove or reassign the devices first, then try deleting the vendor again.",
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

  const handleDeleteVendor = (vendorId: number) => {
    if (user?.role !== 'admin') {
      toast({
        title: "Access Denied",
        description: "You don't have permission to delete vendors. Only administrators can perform delete operations.",
        variant: "destructive",
      });
      return;
    }
    
    if (confirm("Are you sure you want to delete this vendor? This action cannot be undone.")) {
      deleteVendorMutation.mutate(vendorId);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading vendors...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Gradient Background */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-purple-600 via-indigo-600 to-blue-700 p-8 text-white shadow-2xl">
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-12 -translate-x-12"></div>
        
        <div className="relative z-10 flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold tracking-tight mb-2 bg-gradient-to-r from-white to-purple-100 bg-clip-text text-transparent">
              Vendors
            </h1>
            <p className="text-purple-100 text-lg">
              Manage vendor partnerships and device assignments
            </p>
          </div>
          <Button 
            className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-lg hover:shadow-xl transition-all duration-300"
            onClick={() => setIsVendorModalOpen(true)}
          >
            <Plus className="h-4 w-4 mr-2" />
            <span>Add Vendor</span>
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-4 items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search vendors..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {/* Vendors Grid */}
      {filteredVendors.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Building2 className="h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No vendors found</h3>
            <p className="text-gray-600 text-center max-w-sm">
              {searchTerm || statusFilter
                ? "No vendors match your current filters. Try adjusting your search."
                : "No vendors have been added yet. Add your first vendor partner to get started."
              }
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredVendors.map((vendor) => (
            <Card key={vendor.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">{vendor.name}</CardTitle>
                    {vendor.contactPerson && (
                      <CardDescription className="flex items-center space-x-1 mt-1">
                        <User className="h-3 w-3" />
                        <span>{vendor.contactPerson}</span>
                      </CardDescription>
                    )}
                  </div>
                  <div className="flex space-x-1">
                    <Badge variant={vendor.isActive ? "default" : "secondary"}>
                      {vendor.isActive ? "Active" : "Inactive"}
                    </Badge>
                    {vendor.activeDevices > 0 && (
                      <Badge variant="outline">
                        {vendor.activeDevices} Devices
                      </Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  {vendor.phone && (
                    <div className="flex items-center space-x-2 text-sm text-gray-600">
                      <Phone className="h-4 w-4" />
                      <span>{vendor.phone}</span>
                    </div>
                  )}

                  {vendor.email && (
                    <div className="flex items-center space-x-2 text-sm text-gray-600">
                      <Mail className="h-4 w-4" />
                      <span>{vendor.email}</span>
                    </div>
                  )}

                  {vendor.address && (
                    <div className="flex items-start space-x-2 text-sm text-gray-600">
                      <MapPin className="h-4 w-4 mt-0.5" />
                      <span className="line-clamp-2">{vendor.address}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between text-sm border-t pt-3">
                  <div className="flex items-center space-x-2 text-gray-600">
                    <Package className="h-4 w-4" />
                    <span>{vendor.deviceCount} Total Devices</span>
                  </div>
                </div>

                <div className="text-xs text-gray-500">
                  <div>Partner since: {new Date(vendor.createdAt).toLocaleDateString()}</div>
                  {vendor.lastActivity && (
                    <div>Last activity: {new Date(vendor.lastActivity).toLocaleDateString()}</div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="flex-1 min-w-[100px]"
                    onClick={(e) => {
                      e.preventDefault();
                      console.log("View Details clicked for vendor:", vendor.id);
                      console.log("Using React Router navigate to devices with vendor filter");
                      navigate(`/devices?vendor=${vendor.id}`);
                    }}
                  >
                    <Eye className="h-4 w-4 mr-1" />
                    View Details
                  </Button>
                  {user?.role === 'admin' && (
                    <>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="text-blue-600 hover:text-blue-700"
                        onClick={() => navigate(`/vendors/${vendor.id}/edit`)}
                      >
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="text-red-600 hover:text-red-700"
                        onClick={() => handleDeleteVendor(vendor.id)}
                        disabled={deleteVendorMutation.isPending}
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
      
      {/* Vendor Modal */}
      <VendorModal 
        open={isVendorModalOpen} 
        onOpenChange={setIsVendorModalOpen} 
      />
    </div>
  );
}