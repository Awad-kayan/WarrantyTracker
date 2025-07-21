import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import DeliveryModal from "@/components/modals/delivery-modal";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Search, Plus, Edit, Trash2, Truck, Calendar, User, CheckCircle, Eye } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { useLocation } from "wouter";

export default function Deliveries() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isDeliveryModalOpen, setIsDeliveryModalOpen] = useState(false);
  const [editingDelivery, setEditingDelivery] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const { data: deliveries = [], isLoading } = useQuery({
    queryKey: ["/api/deliveries"],
  });

  const deleteDeliveryMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/deliveries/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/deliveries"] });
      toast({
        title: "Success",
        description: "Delivery record deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete delivery record",
        variant: "destructive",
      });
    },
  });

  const filteredDeliveries = deliveries.filter((delivery: any) => {
    if (!searchTerm) return true;
    
    const searchLower = searchTerm.toLowerCase();
    const deviceModel = delivery.device?.model || '';
    const customerName = delivery.device?.customer?.name || '';
    const deliveredBy = delivery.deliveredBy || '';
    
    return deviceModel.toLowerCase().includes(searchLower) ||
           customerName.toLowerCase().includes(searchLower) ||
           deliveredBy.toLowerCase().includes(searchLower);
  });

  const handleViewDeliveryDetails = (deliveryId: number) => {
    setLocation(`/deliveries/${deliveryId}`);
  };

  const handleEditDelivery = (delivery: any) => {
    setEditingDelivery(delivery);
    setIsDeliveryModalOpen(true);
  };

  const handleDeleteDelivery = (id: number) => {
    if (confirm("Are you sure you want to delete this delivery record?")) {
      deleteDeliveryMutation.mutate(id);
    }
  };

  const handleModalClose = () => {
    setIsDeliveryModalOpen(false);
    setEditingDelivery(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Deliveries</h1>
          <p className="text-gray-500">Delivery tracking and confirmations</p>
        </div>
        <Button
          onClick={() => setIsDeliveryModalOpen(true)}
          className="bg-primary hover:bg-primary-hover"
        >
          <Plus className="w-4 h-4 mr-2" />
          Record Delivery
        </Button>
      </div>

      {/* Search */}
      <Card>
        <CardHeader>
          <CardTitle>Search Deliveries</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Search deliveries by device, customer, or delivery person..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Deliveries Table */}
      <Card>
        <CardHeader>
          <CardTitle>Delivery Records</CardTitle>
          <CardDescription>
            {filteredDeliveries.length} delivery record{filteredDeliveries.length !== 1 ? 's' : ''} found
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-gray-500">Loading deliveries...</div>
            </div>
          ) : filteredDeliveries.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">No delivery records found matching your criteria.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Device
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Customer
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Delivered By
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Delivered Date
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Signature
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Recorded By
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredDeliveries.map((delivery: any) => (
                    <tr key={delivery.id} className="hover:bg-gray-50">
                      <td className="py-4 px-4">
                        <div className="flex items-center">
                          <Truck className="w-4 h-4 text-blue-600 mr-2" />
                          <div>
                            <p className="text-sm font-medium text-gray-900">
                              {delivery.device?.model || 'Unknown Device'}
                            </p>
                            <p className="text-xs text-gray-500">
                              SN: {delivery.device?.serialNumber || 'N/A'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div>
                          <p className="text-sm text-gray-900">
                            {delivery.device?.customer?.name || 'Unknown Customer'}
                          </p>
                          <p className="text-xs text-gray-500">
                            {delivery.device?.customer?.email || 'No email'}
                          </p>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span className="text-sm text-gray-900">
                          {delivery.deliveredBy}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center text-sm text-gray-900">
                          <Calendar className="w-4 h-4 mr-1" />
                          {format(new Date(delivery.deliveredDate), "PPP")}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        {delivery.customerSignature ? (
                          <Badge className="bg-green-100 text-green-800">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Signed
                          </Badge>
                        ) : (
                          <Badge className="bg-gray-100 text-gray-800">
                            No Signature
                          </Badge>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center text-sm text-gray-900">
                          <User className="w-4 h-4 mr-1" />
                          {delivery.createdBy?.firstName || 'Unknown'}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewDeliveryDetails(delivery.id)}
                            title="View delivery details"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditDelivery(delivery)}
                            title="Edit delivery"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteDelivery(delivery.id)}
                            disabled={deleteDeliveryMutation.isPending}
                            title="Delete delivery"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <DeliveryModal
        open={isDeliveryModalOpen}
        onOpenChange={handleModalClose}
        delivery={editingDelivery}
      />
    </div>
  );
}
