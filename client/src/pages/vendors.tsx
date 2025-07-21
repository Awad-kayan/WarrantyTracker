import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Edit, Trash2, Globe, Mail, Phone, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import VendorModal from "@/components/modals/vendor-modal";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";

export default function Vendors() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedVendor, setSelectedVendor] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const { data: vendors = [], isLoading } = useQuery({
    queryKey: ["/api/vendors"],
  });

  // Query to get device counts for each vendor
  const { data: deviceCounts = {} } = useQuery({
    queryKey: ["/api/devices/vendor-counts"],
  });

  const deleteVendorMutation = useMutation({
    mutationFn: async (vendorId: number) => {
      const response = await apiRequest("DELETE", `/api/vendors/${vendorId}`);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vendors"] });
      toast({
        title: "Success",
        description: "Vendor deleted successfully",
      });
    },
    onError: (error: any) => {
      console.error("Vendor deletion error:", error);
      if (error.message.includes("Access denied") || 
          error.message.includes("Admin role required") ||
          error.message.includes("You don't have permission")) {
        toast({
          title: "Access Denied",
          description: "You don't have permission to delete vendors. Only administrators can perform delete operations.",
          variant: "destructive",
        });
        return;
      }
      
      toast({
        title: "Error",
        description: error.message || "Failed to delete vendor",
        variant: "destructive",
      });
    },
  });

  const filteredVendors = vendors.filter((vendor: any) =>
    vendor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    vendor.contactEmail?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleViewVendorDetails = (vendorId: number) => {
    setLocation(`/vendors/${vendorId}`);
  };

  const handleEditVendor = (vendor: any) => {
    setSelectedVendor(vendor);
    setIsModalOpen(true);
  };

  const handleDeleteVendor = (vendorId: number) => {
    if (window.confirm("Are you sure you want to delete this vendor?")) {
      deleteVendorMutation.mutate(vendorId);
    }
  };

  const handleCloseModal = () => {
    setSelectedVendor(null);
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Vendors</h1>
          <p className="text-gray-600">Manage your vendor database</p>
        </div>
        <Button onClick={() => setIsModalOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Add Vendor
        </Button>
      </div>

      <div className="flex items-center space-x-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Search vendors..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="text-sm text-gray-500">
          {filteredVendors.length} of {vendors.length} vendors
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-6 bg-gray-200 rounded w-3/4"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-full"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredVendors.map((vendor: any) => (
            <Card key={vendor.id} className="relative">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{vendor.name}</CardTitle>
                    <Badge variant={vendor.isActive ? "default" : "secondary"}>
                      {vendor.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleViewVendorDetails(vendor.id)}
                      title="View vendor details"
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditVendor(vendor)}
                      title="Edit vendor"
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    {user?.role === 'admin' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteVendor(vendor.id)}
                        title="Delete vendor"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {vendor.contactEmail && (
                    <div className="flex items-center space-x-2 text-sm text-gray-600">
                      <Mail className="w-4 h-4" />
                      <span>{vendor.contactEmail}</span>
                    </div>
                  )}
                  {vendor.contactPhone && (
                    <div className="flex items-center space-x-2 text-sm text-gray-600">
                      <Phone className="w-4 h-4" />
                      <span>{vendor.contactPhone}</span>
                    </div>
                  )}
                  {vendor.website && (
                    <div className="flex items-center space-x-2 text-sm text-gray-600">
                      <Globe className="w-4 h-4" />
                      <a
                        href={vendor.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        {vendor.website}
                      </a>
                    </div>
                  )}
                  {vendor.address && (
                    <div className="text-sm text-gray-600 line-clamp-2">
                      {vendor.address}
                    </div>
                  )}
                  {vendor.notes && (
                    <div className="text-sm text-gray-500 line-clamp-2">
                      {vendor.notes}
                    </div>
                  )}
                  <div className="text-sm space-y-1">
                    <div className="text-blue-600 font-medium">
                      {deviceCounts[vendor.id]?.total || 0} total devices
                    </div>
                    <div className="text-green-600 font-medium">
                      {deviceCounts[vendor.id]?.returned || 0} returned devices
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {filteredVendors.length === 0 && !isLoading && (
        <div className="text-center py-12">
          <p className="text-gray-500">No vendors found</p>
          <Button
            variant="outline"
            onClick={() => setIsModalOpen(true)}
            className="mt-4"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add First Vendor
          </Button>
        </div>
      )}

      <VendorModal
        open={isModalOpen}
        onOpenChange={handleCloseModal}
        vendor={selectedVendor}
      />
    </div>
  );
}