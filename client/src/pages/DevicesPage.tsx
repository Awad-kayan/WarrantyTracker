import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import SimpleDeviceModal from "@/components/modals/simple-device-modal";
import { 
  Plus, 
  Search, 
  Package,
  Eye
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
  customer: {
    id: number;
    name: string;
    phone: string;
  };
  vendor: {
    id: number;
    name: string;
  } | null;
}

const statusColors: Record<string, string> = {
  received_from_customer: "bg-blue-100 text-blue-800",
  sent_to_vendor: "bg-yellow-100 text-yellow-800",
  received_from_vendor: "bg-purple-100 text-purple-800",
  delivered_to_customer: "bg-green-100 text-green-800",
};

const statusLabels: Record<string, string> = {
  received_from_customer: "Received from Customer",
  sent_to_vendor: "Sent to Vendor",
  received_from_vendor: "Received from Vendor",
  delivered_to_customer: "Delivered to Customer",
};

export function DevicesPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [isDeviceModalOpen, setIsDeviceModalOpen] = useState(false);

  const { data: devices = [], isLoading } = useQuery<Device[]>({
    queryKey: ["/api/devices", { search: searchTerm, status: statusFilter }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (searchTerm) params.append("search", searchTerm);
      if (statusFilter) params.append("status", statusFilter);
      
      const response = await fetch(`/api/devices?${params}`);
      if (!response.ok) {
        throw new Error("Failed to fetch devices");
      }
      return response.json();
    },
  });

  const filteredDevices = devices.filter(device => 
    !searchTerm || 
    device.serialNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    device.deviceModel.toLowerCase().includes(searchTerm.toLowerCase()) ||
    device.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
    device.customer.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading devices...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Devices</h1>
          <p className="text-gray-600">Manage device warranties and status</p>
        </div>
        <Button 
          className="flex items-center space-x-2"
          onClick={() => setIsDeviceModalOpen(true)}
        >
          <Plus className="h-4 w-4" />
          <span>Add Device</span>
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-4 items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search devices..."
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
          <option value="">All Statuses</option>
          {Object.entries(statusLabels).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </div>

      {/* Devices Grid */}
      {filteredDevices.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Package className="h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No devices found</h3>
            <p className="text-gray-600 text-center max-w-sm">
              {searchTerm || statusFilter 
                ? "No devices match your current filters. Try adjusting your search."
                : "No devices have been added yet. Add your first device to get started."
              }
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDevices.map((device) => (
            <Card key={device.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">{device.brand} {device.deviceModel}</CardTitle>
                    <CardDescription>S/N: {device.serialNumber}</CardDescription>
                  </div>
                  <Badge className={statusColors[device.status] || "bg-gray-100 text-gray-800"}>
                    {statusLabels[device.status] || device.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="text-sm font-medium text-gray-700">Customer</div>
                  <div className="text-sm text-gray-600">{device.customer.name}</div>
                  <div className="text-sm text-gray-500">{device.customer.phone}</div>
                </div>

                {device.vendor && (
                  <div>
                    <div className="text-sm font-medium text-gray-700">Vendor</div>
                    <div className="text-sm text-gray-600">{device.vendor.name}</div>
                  </div>
                )}

                <div>
                  <div className="text-sm font-medium text-gray-700">Issue</div>
                  <div className="text-sm text-gray-600 line-clamp-2">{device.issueDescription}</div>
                </div>

                <div>
                  <div className="text-sm font-medium text-gray-700">Received</div>
                  <div className="text-sm text-gray-600">
                    {new Date(device.receivedDate).toLocaleDateString()}
                  </div>
                </div>

                <div className="pt-2">
                  <Link to={`/devices/${device.id}`}>
                    <Button variant="outline" size="sm" className="w-full flex items-center space-x-2">
                      <Eye className="h-4 w-4" />
                      <span>View Details</span>
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      
      {/* Device Modal */}
      <SimpleDeviceModal 
        open={isDeviceModalOpen} 
        onOpenChange={setIsDeviceModalOpen} 
      />
    </div>
  );
}