import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { 
  ArrowLeft,
  Package,
  User,
  Building2,
  Clock,
  AlertTriangle
} from "lucide-react";

interface Device {
  id: number;
  serialNumber: string;
  deviceModel: string;
  brand: string;
  status: string;
  warrantyStatus: string;
  issueDescription: string;
  receivedDate: string;
  sentToVendorDate?: string;
  receivedFromVendorDate?: string;
  deliveredDate?: string;
  notes?: string;
  customer: {
    id: number;
    name: string;
    phone: string;
    email?: string;
    address?: string;
  };
  vendor?: {
    id: number;
    name: string;
    contactPerson?: string;
    phone?: string;
    email?: string;
  };
  assignedTechnician?: {
    id: string;
    firstName: string;
    lastName: string;
  };
}

interface StatusLog {
  id: number;
  previousStatus?: string;
  newStatus: string;
  notes?: string;
  changedBy: {
    firstName: string;
    lastName: string;
  };
  createdAt: string;
}

const statusColors: Record<string, string> = {
  warranty_check: "bg-yellow-100 text-yellow-800",
  warranty_expired: "bg-red-100 text-red-800",
  sent_to_vendor: "bg-blue-100 text-blue-800",
  with_vendor: "bg-purple-100 text-purple-800",
  received_from_vendor: "bg-indigo-100 text-indigo-800",
  ready_for_delivery: "bg-cyan-100 text-cyan-800",
  delivered_to_customer: "bg-green-100 text-green-800",
};

const statusLabels: Record<string, string> = {
  warranty_check: "Warranty Check",
  warranty_expired: "Warranty Expired",
  sent_to_vendor: "Sent to Vendor",
  with_vendor: "With Vendor",
  received_from_vendor: "Received from Vendor",
  ready_for_delivery: "Ready for Delivery",
  delivered_to_customer: "Delivered to Customer",
};

export function DeviceDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: device, isLoading } = useQuery<Device>({
    queryKey: ["/api/devices", id],
    queryFn: async () => {
      const response = await fetch(`/api/devices/${id}`);
      if (!response.ok) {
        throw new Error("Failed to fetch device details");
      }
      return response.json();
    },
    enabled: !!id,
  });

  const { data: statusLogs = [] } = useQuery<StatusLog[]>({
    queryKey: ["/api/devices", id, "status-logs"],
    queryFn: async () => {
      const response = await fetch(`/api/devices/${id}/status-logs`);
      if (!response.ok) {
        throw new Error("Failed to fetch status logs");
      }
      return response.json();
    },
    enabled: !!id,
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ status, notes }: { status: string; notes?: string }) => {
      const response = await fetch(`/api/devices/${id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status, notes }),
      });
      
      if (!response.ok) {
        throw new Error("Failed to update device status");
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/devices", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/devices", id, "status-logs"] });
      toast({
        title: "Success",
        description: "Device status updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update status",
        variant: "destructive",
      });
    },
  });

  if (isLoading || !device) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading device details...</div>
      </div>
    );
  }

  const canAdvanceStatus = (currentStatus: string) => {
    const statusFlow = [
      'warranty_check',
      'sent_to_vendor',
      'with_vendor',
      'received_from_vendor',
      'ready_for_delivery',
      'delivered_to_customer'
    ];
    
    const currentIndex = statusFlow.indexOf(currentStatus);
    return currentIndex >= 0 && currentIndex < statusFlow.length - 1;
  };

  const getNextStatus = (currentStatus: string) => {
    const statusFlow = [
      'warranty_check',
      'sent_to_vendor',
      'with_vendor',
      'received_from_vendor',
      'ready_for_delivery',
      'delivered_to_customer'
    ];
    
    const currentIndex = statusFlow.indexOf(currentStatus);
    return currentIndex >= 0 && currentIndex < statusFlow.length - 1 
      ? statusFlow[currentIndex + 1] 
      : null;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => navigate("/devices")}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Devices
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {device.brand} {device.deviceModel}
            </h1>
            <p className="text-gray-600">S/N: {device.serialNumber}</p>
          </div>
        </div>
        <Badge className={statusColors[device.status] || "bg-gray-100 text-gray-800"}>
          {statusLabels[device.status] || device.status}
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Device Information */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Package className="h-5 w-5" />
                <span>Device Information</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm font-medium text-gray-700">Serial Number</div>
                  <div className="text-sm text-gray-900">{device.serialNumber}</div>
                </div>
                <div>
                  <div className="text-sm font-medium text-gray-700">Model</div>
                  <div className="text-sm text-gray-900">{device.deviceModel}</div>
                </div>
                <div>
                  <div className="text-sm font-medium text-gray-700">Brand</div>
                  <div className="text-sm text-gray-900">{device.brand}</div>
                </div>
                <div>
                  <div className="text-sm font-medium text-gray-700">Warranty Status</div>
                  <div className="text-sm text-gray-900 capitalize">
                    {device.warrantyStatus.replace(/_/g, ' ')}
                  </div>
                </div>
              </div>
              
              <Separator />
              
              <div>
                <div className="text-sm font-medium text-gray-700 mb-2">Issue Description</div>
                <div className="text-sm text-gray-900 bg-gray-50 p-3 rounded-md">
                  {device.issueDescription}
                </div>
              </div>

              {device.notes && (
                <div>
                  <div className="text-sm font-medium text-gray-700 mb-2">Notes</div>
                  <div className="text-sm text-gray-900 bg-gray-50 p-3 rounded-md">
                    {device.notes}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Status History */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Clock className="h-5 w-5" />
                <span>Status History</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {statusLogs.map((log) => (
                  <div key={log.id} className="flex items-start space-x-3">
                    <div className="flex-shrink-0 w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <Badge className={statusColors[log.newStatus] || "bg-gray-100 text-gray-800"}>
                          {statusLabels[log.newStatus] || log.newStatus}
                        </Badge>
                        <span className="text-sm text-gray-500">
                          {new Date(log.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="text-sm text-gray-600 mt-1">
                        Changed by {log.changedBy.firstName} {log.changedBy.lastName}
                      </div>
                      {log.notes && (
                        <div className="text-sm text-gray-600 mt-1 italic">
                          "{log.notes}"
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Customer Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <User className="h-5 w-5" />
                <span>Customer</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <div className="font-medium">{device.customer.name}</div>
                <div className="text-sm text-gray-600">{device.customer.phone}</div>
                {device.customer.email && (
                  <div className="text-sm text-gray-600">{device.customer.email}</div>
                )}
              </div>
              {device.customer.address && (
                <div className="text-sm text-gray-600">
                  {device.customer.address}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Vendor Information */}
          {device.vendor && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Building2 className="h-5 w-5" />
                  <span>Vendor</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <div className="font-medium">{device.vendor.name}</div>
                  {device.vendor.contactPerson && (
                    <div className="text-sm text-gray-600">{device.vendor.contactPerson}</div>
                  )}
                  {device.vendor.phone && (
                    <div className="text-sm text-gray-600">{device.vendor.phone}</div>
                  )}
                  {device.vendor.email && (
                    <div className="text-sm text-gray-600">{device.vendor.email}</div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Action Buttons */}
          <Card>
            <CardHeader>
              <CardTitle>Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {canAdvanceStatus(device.status) && (
                <Button 
                  className="w-full"
                  onClick={() => {
                    const nextStatus = getNextStatus(device.status);
                    if (nextStatus) {
                      updateStatusMutation.mutate({ status: nextStatus });
                    }
                  }}
                  disabled={updateStatusMutation.isPending}
                >
                  {updateStatusMutation.isPending ? "Updating..." : `Move to ${statusLabels[getNextStatus(device.status) || ''] || 'Next Status'}`}
                </Button>
              )}

              {device.status === 'warranty_check' && device.warrantyStatus === 'under_warranty' && (
                <Button 
                  variant="outline"
                  className="w-full"
                  onClick={() => updateStatusMutation.mutate({ status: 'warranty_expired' })}
                  disabled={updateStatusMutation.isPending}
                >
                  Mark Warranty Expired
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Timestamps */}
          <Card>
            <CardHeader>
              <CardTitle>Timeline</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="text-sm">
                <div className="font-medium text-gray-700">Received</div>
                <div className="text-gray-600">
                  {new Date(device.receivedDate).toLocaleString()}
                </div>
              </div>
              
              {device.sentToVendorDate && (
                <div className="text-sm">
                  <div className="font-medium text-gray-700">Sent to Vendor</div>
                  <div className="text-gray-600">
                    {new Date(device.sentToVendorDate).toLocaleString()}
                  </div>
                </div>
              )}

              {device.receivedFromVendorDate && (
                <div className="text-sm">
                  <div className="font-medium text-gray-700">Received from Vendor</div>
                  <div className="text-gray-600">
                    {new Date(device.receivedFromVendorDate).toLocaleString()}
                  </div>
                </div>
              )}

              {device.deliveredDate && (
                <div className="text-sm">
                  <div className="font-medium text-gray-700">Delivered</div>
                  <div className="text-gray-600">
                    {new Date(device.deliveredDate).toLocaleString()}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}