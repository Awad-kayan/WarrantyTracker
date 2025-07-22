import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/status-badge";
import { AdvancedFilters, type DeviceFilters } from "@/components/advanced-filters";
import { exportDevicesCSV } from "@/lib/exports";
import { Search, Plus, Download, Eye, Edit, Trash2, FileSignature, Archive } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Link, useLocation } from "wouter";
import DeviceModal from "@/components/modals/device-modal";
import DeliveryConfirmationModal from "@/components/modals/delivery-confirmation-modal";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

// Helper functions for safe data handling
const safeArray = (arr: any): any[] => Array.isArray(arr) ? arr : [];
const safeString = (str: any): string => typeof str === 'string' ? str : '';
const safeNumber = (num: any): number => typeof num === 'number' ? num : 0;

export default function DevicesNew() {
  const [location] = useLocation();
  const [filters, setFilters] = useState<DeviceFilters>({
    search: "",
    status: "",
    serialNumber: "",
    customerName: "",
    dateRange: { start: null, end: null },
    delayed: false,
    replacementIssued: false,
    customerId: "",
    vendorId: ""
  });
  const [deviceModalOpen, setDeviceModalOpen] = useState(false);
  const [deliveryConfirmationModalOpen, setDeliveryConfirmationModalOpen] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState<any>(null);
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Debug: Force show user info
  console.log('🔥 DEBUG - User from useAuth:', user);
  console.log('🔥 DEBUG - User role:', user?.role);
  
  // Fetch user directly to debug
  const { data: directUserData } = useQuery({
    queryKey: ["/api/auth/me"],
    queryFn: async () => {
      const response = await fetch("/api/auth/me", { credentials: "include" });
      if (!response.ok) throw new Error("Not authenticated");
      const data = await response.json();
      console.log('🔥 DEBUG - Direct user fetch:', data);
      return data;
    }
  });



  const { data: devices = [], isLoading, error } = useQuery({
    queryKey: ["/api/devices"],
  });

  const { data: customers = [] } = useQuery<any[]>({
    queryKey: ["/api/customers"],
  });

  // Handle confirm delivery
  const handleConfirmDelivery = (device: any) => {
    setSelectedDevice(device);
    setDeliveryConfirmationModalOpen(true);
  };

  // Delete device mutation
  const deleteDeviceMutation = useMutation({
    mutationFn: async (deviceId: number) => {
      return await apiRequest("DELETE", `/api/devices/${deviceId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/devices"] });
      toast({
        title: "Device deleted",
        description: "The device has been successfully deleted.",
      });
    },
    onError: (error: any) => {
      const errorMessage = error?.message || 'Failed to delete device';
      if (errorMessage.includes("Access denied") || errorMessage.includes("Admin role required")) {
        toast({
          title: "Access Denied",
          description: "You don't have permission to delete devices. Only administrators can perform delete operations.",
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

  const handleDeleteDevice = (deviceId: number) => {
    if (user?.role !== 'admin') {
      toast({
        title: "Access Denied",
        description: "You don't have permission to delete devices. Only administrators can perform delete operations.",
        variant: "destructive",
      });
      return;
    }
    
    if (confirm("Are you sure you want to delete this device? This action cannot be undone.")) {
      deleteDeviceMutation.mutate(deviceId);
    }
  };

  // Handle URL parameters for status filtering, delayed filter, and customer filtering
  useEffect(() => {
    // Use both wouter location and browser location to handle URL parameters
    const browserLocation = window.location.search;
    const urlParams = new URLSearchParams(browserLocation);
    const statusParam = urlParams.get('status');
    const filterParam = urlParams.get('filter');
    const customerParam = urlParams.get('customer');
    
    console.log('URL parsing:', { 
      wouterLocation: location, 
      browserSearch: browserLocation,
      statusParam, 
      filterParam,
      customerParam 
    });
    
    let newFilters = { ...filters };
    
    if (statusParam) {
      // Convert from display format back to database format
      const statusMap: { [key: string]: string } = {
        'Warranty Check': 'warranty_check',
        'Warranty Expired': 'warranty_expired',
        'Sent to Vendor': 'sent_to_vendor',
        'With Vendor': 'with_vendor',
        'Received from Vendor': 'received_from_vendor',
        'Ready for Delivery': 'ready_for_delivery',
        'Delivered To Customer': 'delivered_to_customer'
      };
      
      const dbStatus = statusMap[statusParam] || statusParam;
      console.log('Setting status filter:', statusParam, '->', dbStatus);
      newFilters.status = dbStatus;
    }
    
    // Handle customer filter
    if (customerParam) {
      console.log('Setting customer filter:', customerParam);
      // Find customer name from customer ID
      const customer = customers.find((c: any) => c.id === parseInt(customerParam));
      if (customer) {
        newFilters.customerName = customer.name;
        console.log('Found customer:', customer.name);
      }
    }
    
    // Handle delayed filter
    if (filterParam === 'delayed') {
      console.log('Setting delayed filter');
      newFilters.delayed = true;
    }
    
    // Handle replacement issued filter
    if (filterParam === 'replacement-issued') {
      console.log('Setting replacement issued filter');
      newFilters.replacementIssued = true;
    }
    
    // Reset filters if no parameters
    if (!statusParam && !filterParam && !customerParam) {
      console.log('No query parameters, resetting filters');
      newFilters = { 
        search: "",
        status: "",
        serialNumber: "",
        customerName: "",
        dateRange: { start: null, end: null },
        delayed: false,
        replacementIssued: false,
        customerId: "",
        vendorId: ""
      };
    }
    
    setFilters(newFilters);
  }, [location, customers]);
  
  // Also listen for popstate events to handle URL changes
  useEffect(() => {
    const handlePopState = () => {
      const browserLocation = window.location.search;
      const urlParams = new URLSearchParams(browserLocation);
      const statusParam = urlParams.get('status');
      const filterParam = urlParams.get('filter');
      const customerParam = urlParams.get('customer');
      
      console.log('PopState event:', { browserLocation, statusParam, filterParam, customerParam });
      
      let newFilters = { ...filters };
      
      if (statusParam) {
        const statusMap: { [key: string]: string } = {
          'Warranty Check': 'warranty_check',
          'Warranty Expired': 'warranty_expired',
          'Sent to Vendor': 'sent_to_vendor',
          'With Vendor': 'with_vendor',
          'Received from Vendor': 'received_from_vendor',
          'Ready for Delivery': 'ready_for_delivery',
          'Delivered To Customer': 'delivered_to_customer'
        };
        
        const dbStatus = statusMap[statusParam] || statusParam;
        newFilters.status = dbStatus;
      }
      
      if (customerParam) {
        const customer = customers.find((c: any) => c.id === parseInt(customerParam));
        if (customer) {
          newFilters.customerName = customer.name;
        }
      }
      
      if (filterParam === 'delayed') {
        newFilters.delayed = true;
      } else if (filterParam === 'replacement-issued') {
        newFilters.replacementIssued = true;
      }
      
      if (!statusParam && !filterParam && !customerParam) {
        newFilters = { ...filters, status: "", delayed: false, replacementIssued: false, customerName: "" };
      }
      
      setFilters(newFilters);
    };
    
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [customers]);

  const handleFiltersChange = (newFilters: DeviceFilters) => {
    setFilters(newFilters);
  };

  // Business day calculation (same logic as in dashboard)
  const getBusinessDaysDifference = (startDate: Date, endDate: Date): number => {
    let count = 0;
    let currentDate = new Date(startDate);
    
    while (currentDate <= endDate) {
      const dayOfWeek = currentDate.getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) { // Not Sunday (0) or Saturday (6)
        count++;
      }
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return count;
  };

  const handleExportCSV = () => {
    exportDevicesCSV();
  };

  // Filter devices based on current filters (exclude archived devices)
  console.log('Filtering devices with filters:', filters);
  const filteredDevices = safeArray(devices).filter((device: any) => {
    // Exclude archived devices from main devices list
    if (device.status === 'archived') {
      return false;
    }

    const deviceData = {
      id: safeNumber(device.id),
      model: safeString(device.model),
      serialNumber: safeString(device.serialNumber),
      status: safeString(device.status),
      customerName: safeString(device.customer?.name || ''),
      createdAt: device.createdAt ? new Date(device.createdAt) : new Date(),
    };

    // Apply search filter
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      const searchableText = `${deviceData.model} ${deviceData.serialNumber} ${deviceData.customerName}`.toLowerCase();
      if (!searchableText.includes(searchTerm)) {
        return false;
      }
    }

    // Apply status filter
    if (filters.status && deviceData.status !== filters.status) {
      console.log('Status filter applied:', {
        deviceId: deviceData.id,
        deviceStatus: deviceData.status,
        filterStatus: filters.status,
        matches: deviceData.status === filters.status
      });
      return false;
    }

    // Apply serial number filter
    if (filters.serialNumber && !deviceData.serialNumber.toLowerCase().includes(filters.serialNumber.toLowerCase())) {
      return false;
    }

    // Apply customer name filter
    if (filters.customerName && !deviceData.customerName.toLowerCase().includes(filters.customerName.toLowerCase())) {
      return false;
    }

    // Apply date range filter
    if (filters.dateRange.start && deviceData.createdAt < filters.dateRange.start) {
      return false;
    }
    if (filters.dateRange.end && deviceData.createdAt > filters.dateRange.end) {
      return false;
    }

    // Apply delayed filter
    if (filters.delayed) {
      const lastUpdate = device.updatedAt ? new Date(device.updatedAt) : new Date(device.createdAt);
      const now = new Date();
      const businessDaysDiff = getBusinessDaysDifference(lastUpdate, now);
      
      // Only show devices that have been delayed for more than 10 business days
      if (businessDaysDiff <= 10) {
        return false;
      }
    }

    // Apply replacement issued filter - temporarily disable this strict filtering
    if (filters.replacementIssued && device.replacementIssued !== true) {
      return false;
    }

    return true;
  });

  if (error) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="text-red-500 mb-2">Error loading data</div>
          <p className="text-gray-600">An error occurred while loading the devices list</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Devices</h1>
          <div className="flex items-center space-x-2">
            <p className="text-gray-600">Manage and track all devices</p>
            {filters.status && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                Filtered by: {filters.status.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
              </span>
            )}
            {filters.delayed && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                Showing delayed devices (10+ business days)
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Button onClick={handleExportCSV} variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
          <Button variant="outline" asChild>
            <Link href="/devices/archived">
              <Archive className="w-4 h-4 mr-2" />
              Archived Devices
            </Link>
          </Button>
          <Button
            className="bg-blue-600 hover:bg-blue-700"
            onClick={() => setDeviceModalOpen(true)}
          >
            <Plus className="w-4 h-4 mr-2" />
            Register Device
          </Button>
        </div>
      </div>

      <AdvancedFilters 
        onFiltersChange={handleFiltersChange}
        isLoading={isLoading}
        initialFilters={filters}
      />

      <Card>
        <CardHeader>
          <CardTitle>Devices List</CardTitle>
          <CardDescription>
            Total devices: {filteredDevices.length}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : filteredDevices.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-gray-500 mb-2">No devices found</div>
              <p className="text-gray-400">No devices match the specified criteria</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-4 font-medium">Device ID</th>
                    <th className="text-left p-4 font-medium">Model</th>
                    <th className="text-left p-4 font-medium">Serial Number</th>
                    <th className="text-left p-4 font-medium">Customer</th>
                    <th className="text-left p-4 font-medium">Vendor</th>
                    <th className="text-left p-4 font-medium">Status</th>
                    <th className="text-left p-4 font-medium">Replacement</th>
                    <th className="text-left p-4 font-medium">Created Date</th>
                    <th className="text-left p-4 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDevices.map((device: any) => {
                    const deviceData = {
                      id: safeNumber(device.id),
                      model: safeString(device.model),
                      serialNumber: safeString(device.serialNumber),
                      status: safeString(device.status),
                      customerName: safeString(device.customer?.name || 'Not specified'),
                      vendorName: safeString(device.vendor?.name || 'No vendor'),
                      createdAt: device.createdAt ? new Date(device.createdAt) : new Date(),
                    };

                    return (
                      <tr key={deviceData.id} className="border-b hover:bg-gray-50">
                        <td className="p-4 font-medium">#{deviceData.id}</td>
                        <td className="p-4">{deviceData.model}</td>
                        <td className="p-4 font-mono text-sm">{deviceData.serialNumber}</td>
                        <td className="p-4">{deviceData.customerName}</td>
                        <td className="p-4 text-sm text-gray-600">{deviceData.vendorName}</td>
                        <td className="p-4">
                          <StatusBadge status={deviceData.status} />
                        </td>
                        <td className="p-4">
                          <Badge variant={device.replacementIssued ? 'default' : 'secondary'} className="text-xs">
                            {device.replacementIssued ? 'Yes' : 'No'}
                          </Badge>
                        </td>
                        <td className="p-4 text-sm text-gray-500">
                          {formatDistanceToNow(deviceData.createdAt, { addSuffix: true })}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center space-x-2">
                            <Button variant="outline" size="sm" asChild>
                              <Link href={`/devices/${deviceData.id}`}>
                                <Eye className="w-4 h-4 mr-1" />
                                View
                              </Link>
                            </Button>
                            <Button variant="outline" size="sm" asChild>
                              <Link href={`/devices/${deviceData.id}/edit`}>
                                <Edit className="w-4 h-4 mr-1" />
                                Edit
                              </Link>
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="text-red-600 hover:text-red-700 bg-red-50"
                              onClick={() => handleDeleteDevice(deviceData.id)}
                              disabled={deleteDeviceMutation.isPending}
                              style={{ 
                                backgroundColor: '#fef2f2', 
                                borderColor: '#dc2626', 
                                color: '#dc2626' 
                              }}
                            >
                              <Trash2 className="w-4 h-4 mr-1" />
                              Delete
                            </Button>
                            {deviceData.status === 'delivered_to_customer' && (
                              <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => handleConfirmDelivery(device)}
                                className="text-green-600 hover:text-green-700"
                              >
                                <FileSignature className="w-4 h-4 mr-1" />
                                Confirm Delivery
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modals */}
      <DeviceModal
        open={deviceModalOpen}
        onOpenChange={setDeviceModalOpen}
      />
      <DeliveryConfirmationModal
        open={deliveryConfirmationModalOpen}
        onOpenChange={setDeliveryConfirmationModalOpen}
        device={selectedDevice}
      />
    </div>
  );
}