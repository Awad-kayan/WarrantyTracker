import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/status-badge";
import { AdvancedFilters, type DeviceFilters } from "@/components/advanced-filters";
import SimpleDeviceModal from "@/components/modals/simple-device-modal";
import { exportDevicesCSV } from "@/lib/exports";
import { exportDevicesPDF } from "@/lib/pdf-export";
import { Search, Plus, Download, Eye, Edit, Trash2, FileDown, Settings, CalendarIcon, AlertTriangle, Package } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { cn } from "@/lib/utils";

// PDF Export form schema
const pdfExportSchema = z.object({
  statusFilter: z.string().optional(),
  dateRange: z.object({
    start: z.date().optional(),
    end: z.date().optional(),
  }).optional(),
  includeCustomerDetails: z.boolean().default(false),
  includeIssueDescription: z.boolean().default(false),
});

type PDFExportFormData = z.infer<typeof pdfExportSchema>;

export default function Devices() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  
  console.log("🔥 Devices component rendered! URL:", window.location.href);
  console.log("🔥 Search params:", window.location.search);
  console.log("🔥 React Router location:", location);
  console.log("🔥 React Router searchParams:", Object.fromEntries(searchParams));
  
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [filters, setFilters] = useState<DeviceFilters>({
    search: "",
    status: "",
    serialNumber: "",
    customerName: "",
    dateRange: { start: null, end: null },
    replacementIssued: false,
    customerId: "",
    vendorId: ""
  });
  const [isDeviceModalOpen, setIsDeviceModalOpen] = useState(false);
  const [isPdfExportModalOpen, setIsPdfExportModalOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deviceToDelete, setDeviceToDelete] = useState<{id: number, status: string, model: string} | null>(null);
  
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Handle URL parameters for status filtering and customer filtering
  useEffect(() => {
    console.log("🚀 === Devices Page useEffect Started ===");
    console.log("🚀 Reading URL parameters from searchParams:", Object.fromEntries(searchParams));
    const statusParam = searchParams.get('status');
    const filterParam = searchParams.get('filter');
    const customerParam = searchParams.get('customer');
    const vendorParam = searchParams.get('vendor');
    console.log("🚀 Extracted params:", { statusParam, filterParam, customerParam, vendorParam });
    
    if (statusParam) {
      console.log("Applying status filter:", statusParam);
      // Convert from display format back to database format
      const statusMap: { [key: string]: string } = {
        'Received from Customer': 'received_from_customer',
        'Sent to Vendor': 'sent_to_vendor',
        'Received from Vendor': 'received_from_vendor',
        'Delivered to Customer': 'delivered_to_customer'
      };
      
      const dbStatus = statusMap[statusParam] || statusParam;
      setFilters(prev => ({ ...prev, status: dbStatus }));
      setStatusFilter(dbStatus);
    }
    
    // Handle replacement-issued filter
    if (filterParam === 'replacement-issued') {
      console.log("Applying replacement filter");
      setFilters(prev => ({ ...prev, replacementIssued: true }));
    }
    
    // Handle customer filter
    if (customerParam) {
      console.log("Applying customer filter for customer ID:", customerParam);
      setFilters(prev => {
        const newFilters = { ...prev, customerId: customerParam };
        console.log("Updated filters:", newFilters);
        return newFilters;
      });
    }
    
    // Handle vendor filter
    if (vendorParam) {
      console.log("Applying vendor filter for vendor ID:", vendorParam);
      setFilters(prev => {
        const newFilters = { ...prev, vendorId: vendorParam };
        console.log("Updated filters:", newFilters);
        return newFilters;
      });
    }
    
    console.log("🚀 === URL Parameters Processing Complete ===");
  }, [searchParams]);

  const { data: devices = [], isLoading } = useQuery({
    queryKey: ["/api/devices"],
    queryFn: async () => {
      console.log("🔥 Fetching devices from API...");
      const response = await apiRequest("GET", "/api/devices");
      const data = await response.json();
      console.log("🔥 API Response data:", data);
      return Array.isArray(data) ? data : [];
    },
  });

  console.log("🔥 Raw devices data:", devices);
  console.log("🔥 Devices length:", devices?.length);
  console.log("🔥 Current filters:", filters);
  
  const filteredDevices = (devices || []).filter((device: any) => {
    // Basic search filter
    const matchesSearch = !filters.search || 
      (device.model || '').toLowerCase().includes(filters.search.toLowerCase()) ||
      (device.serialNumber || '').toLowerCase().includes(filters.search.toLowerCase()) ||
      (device.customer?.name || '').toLowerCase().includes(filters.search.toLowerCase()) ||
      (device.issueDescription || '').toLowerCase().includes(filters.search.toLowerCase());
    
    // Status filter
    const matchesStatus = !filters.status || device.status === filters.status;
    
    // Serial number filter
    const matchesSerial = !filters.serialNumber || 
      (device.serialNumber || '').toLowerCase().includes(filters.serialNumber.toLowerCase());
    
    // Customer name filter
    const matchesCustomer = !filters.customerName || 
      (device.customer?.name || '').toLowerCase().includes(filters.customerName.toLowerCase());
    
    // Customer ID filter (for direct customer selection)
    const matchesCustomerId = !filters.customerId || 
      device.customerId?.toString() === filters.customerId;
    
    if (filters.customerId) {
      console.log("Filtering by customer ID:", filters.customerId, "Device customer ID:", device.customerId, "Matches:", matchesCustomerId);
    }
    
    // Vendor ID filter (for direct vendor selection)
    const matchesVendorId = !filters.vendorId || 
      device.vendorId?.toString() === filters.vendorId;
    
    if (filters.vendorId) {
      console.log("Filtering by vendor ID:", filters.vendorId, "Device vendor ID:", device.vendorId, "Matches:", matchesVendorId);
    }
    
    // Date range filter
    const matchesDateRange = (!filters.dateRange.start && !filters.dateRange.end) || 
      (filters.dateRange.start && filters.dateRange.end &&
       new Date(device.receivedDate) >= filters.dateRange.start && 
       new Date(device.receivedDate) <= filters.dateRange.end) ||
      (filters.dateRange.start && !filters.dateRange.end &&
       new Date(device.receivedDate) >= filters.dateRange.start) ||
      (!filters.dateRange.start && filters.dateRange.end &&
       new Date(device.receivedDate) <= filters.dateRange.end);
    
    // Replacement issued filter
    const matchesReplacementIssued = !filters.replacementIssued || 
      (device.replacementIssued && device.status !== 'delivered_to_customer');
    
    const finalMatch = matchesSearch && matchesStatus && matchesSerial && matchesCustomer && matchesCustomerId && matchesVendorId && matchesDateRange && matchesReplacementIssued;
    
    if (!finalMatch && device.id) {
      console.log(`🔥 Device ${device.id} filtered out:`, {
        matchesSearch, matchesStatus, matchesSerial, matchesCustomer, 
        matchesCustomerId, matchesVendorId, matchesDateRange, matchesReplacementIssued
      });
    }
    
    return finalMatch;
  });
  
  console.log("🔥 Filtered devices count:", filteredDevices.length);

  // PDF Export form
  const pdfExportForm = useForm<PDFExportFormData>({
    resolver: zodResolver(pdfExportSchema),
    defaultValues: {
      statusFilter: "all",
      includeCustomerDetails: false,
      includeIssueDescription: false,
    },
  });

  const handlePdfExport = (data: PDFExportFormData) => {
    const exportOptions = {
      statusFilter: data.statusFilter === "all" ? undefined : data.statusFilter,
      dateRange: data.dateRange && data.dateRange.start && data.dateRange.end 
        ? { start: data.dateRange.start, end: data.dateRange.end }
        : undefined,
      includeCustomerDetails: data.includeCustomerDetails,
      includeIssueDescription: data.includeIssueDescription,
    };
    
    exportDevicesPDF(filteredDevices, exportOptions);
    setIsPdfExportModalOpen(false);
  };

  // Delete mutation
  const deleteDeviceMutation = useMutation({
    mutationFn: async (deviceId: number) => {
      await apiRequest("DELETE", `/api/devices/${deviceId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/devices"] });
      toast({
        title: "Device deleted",
        description: "The device has been successfully deleted.",
      });
      setDeleteDialogOpen(false);
      setDeviceToDelete(null);
    },
    onError: (error: Error) => {
      if (error.message.includes("Access denied") || 
          error.message.includes("Admin role required") ||
          error.message.includes("You don't have permission")) {
        toast({
          title: "Access Denied",
          description: "You don't have permission to delete devices. Only administrators can perform delete operations.",
          variant: "destructive",
        });
        return;
      }
      
      toast({
        title: "Error",
        description: error.message || "Failed to delete device",
        variant: "destructive",
      });
    },
  });

  const handleDeleteDevice = (deviceId: number, deviceStatus: string, deviceModel: string) => {
    console.log('🔥 Delete device clicked:', { deviceId, deviceStatus, deviceModel, userRole: user?.role });
    
    // Allow deletion of all devices (admin can delete delivered devices)
    setDeviceToDelete({ id: deviceId, status: deviceStatus, model: deviceModel });
    setDeleteDialogOpen(true);
  };

  const handleFiltersChange = (newFilters: DeviceFilters) => {
    setFilters(newFilters);
  };

  const confirmDelete = () => {
    if (deviceToDelete) {
      deleteDeviceMutation.mutate(deviceToDelete.id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with Gradient Background */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700 p-8 text-white shadow-2xl">
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-12 -translate-x-12"></div>
        
        <div className="relative z-10 flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold tracking-tight mb-2 bg-gradient-to-r from-white to-blue-100 bg-clip-text text-transparent">
              Devices
            </h1>
            <p className="text-blue-100 text-lg">
              Manage and track all warranty devices with advanced filtering
            </p>
          </div>
          <div className="flex items-center space-x-3">
          <Button
            className="bg-white/20 backdrop-blur-sm border-white/30 text-white hover:bg-white/30 transition-all"
            onClick={() => exportDevicesCSV(filteredDevices)}
          >
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
          <Dialog open={isPdfExportModalOpen} onOpenChange={setIsPdfExportModalOpen}>
            <DialogTrigger asChild>
              <Button className="bg-white/20 backdrop-blur-sm border-white/30 text-white hover:bg-white/30 transition-all">
                <FileDown className="w-4 h-4 mr-2" />
                Export PDF
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Export PDF Report</DialogTitle>
                <DialogDescription>
                  Configure your PDF export settings and filters
                </DialogDescription>
              </DialogHeader>
              
              <Form {...pdfExportForm}>
                <form onSubmit={pdfExportForm.handleSubmit(handlePdfExport)} className="space-y-4">
                  <FormField
                    control={pdfExportForm.control}
                    name="statusFilter"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status Filter</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="all">All Statuses</SelectItem>
                            <SelectItem value="under_review">Under Review</SelectItem>
                            <SelectItem value="repair_in_progress">Repair In Progress</SelectItem>
                            <SelectItem value="repaired_ready">Repaired - Ready</SelectItem>
                            <SelectItem value="sent_to_agent">Sent to Agent</SelectItem>
                            <SelectItem value="awaiting_replacement">Awaiting Replacement</SelectItem>
                            <SelectItem value="replaced_ready">Replaced - Ready</SelectItem>
                            <SelectItem value="delivered_to_customer">Delivered to Customer</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={pdfExportForm.control}
                      name="dateRange.start"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Start Date</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant={"outline"}
                                  className={cn(
                                    "w-full pl-3 text-left font-normal",
                                    !field.value && "text-muted-foreground"
                                  )}
                                >
                                  {field.value ? (
                                    format(field.value, "PPP")
                                  ) : (
                                    <span>Pick a date</span>
                                  )}
                                  <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                disabled={(date) =>
                                  date > new Date() || date < new Date("1900-01-01")
                                }
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={pdfExportForm.control}
                      name="dateRange.end"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>End Date</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant={"outline"}
                                  className={cn(
                                    "w-full pl-3 text-left font-normal",
                                    !field.value && "text-muted-foreground"
                                  )}
                                >
                                  {field.value ? (
                                    format(field.value, "PPP")
                                  ) : (
                                    <span>Pick a date</span>
                                  )}
                                  <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                disabled={(date) =>
                                  date > new Date() || date < new Date("1900-01-01")
                                }
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="space-y-3">
                    <FormField
                      control={pdfExportForm.control}
                      name="includeCustomerDetails"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>Include Customer Details</FormLabel>
                            <div className="text-sm text-gray-500">
                              Add customer contact information to the report
                            </div>
                          </div>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={pdfExportForm.control}
                      name="includeIssueDescription"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>Include Issue Descriptions</FormLabel>
                            <div className="text-sm text-gray-500">
                              Add detailed issue descriptions on separate pages
                            </div>
                          </div>
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="flex justify-end space-x-3 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsPdfExportModalOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit">
                      <FileDown className="w-4 h-4 mr-2" />
                      Export PDF
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
          <Button
            className="bg-white/20 backdrop-blur-sm border-white/30 text-white hover:bg-white/30 transition-all disabled:opacity-50"
            onClick={() => exportDevicesPDF(filteredDevices, { 
              statusFilter: filters.status || undefined 
            })}
            disabled={filteredDevices.length === 0}
          >
            <FileDown className="w-4 h-4 mr-2" />
            Quick PDF
          </Button>
          <Button
            onClick={() => setIsDeviceModalOpen(true)}
            className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-lg hover:shadow-xl transition-all duration-300"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Device
          </Button>
          </div>
        </div>
      </div>

      {/* Advanced Filters */}
      <AdvancedFilters onFiltersChange={handleFiltersChange} isLoading={isLoading} />

      {/* Devices Table */}
      <Card className="relative overflow-hidden bg-gradient-to-br from-slate-50 to-slate-100 border-0 shadow-xl hover:shadow-2xl transition-all duration-300">
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-slate-500 via-gray-500 to-zinc-500"></div>
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center space-x-3">
            <div className="p-2 bg-gradient-to-br from-slate-500 to-gray-600 rounded-lg shadow-lg">
              <Package className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-slate-600 to-gray-600 bg-clip-text text-transparent">Device List</span>
          </CardTitle>
          <CardDescription className="text-gray-600 ml-11">
            {filteredDevices.length} device{filteredDevices.length !== 1 ? 's' : ''} found
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-2">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-gray-500">Loading devices...</div>
            </div>
          ) : filteredDevices.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">No devices found matching your criteria.</p>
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
                      Status
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Warranty
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Received
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Updated
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredDevices.map((device: any) => (
                    <tr key={device.id} className="hover:bg-gray-50">
                      <td className="py-4 px-4">
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {device.model}
                          </p>
                          <p className="text-xs text-gray-500">
                            SN: {device.serialNumber}
                          </p>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div>
                          <p className="text-sm text-gray-900">
                            {device.customer?.name || 'Unknown'}
                          </p>
                          <p className="text-xs text-gray-500">
                            {device.customer?.email || 'No email'}
                          </p>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <StatusBadge status={device.status} />
                      </td>
                      <td className="py-4 px-4">
                        <span className="text-sm text-gray-900 capitalize">
                          {device.warrantyStatus ? device.warrantyStatus.replace(/_/g, ' ') : 'Unknown'}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <span className="text-sm text-gray-900">
                          {device.receivedDate ? format(new Date(device.receivedDate), "PPP") : 'Unknown'}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <span className="text-sm text-gray-900">
                          {(device.updatedAt || device.createdAt) ? formatDistanceToNow(new Date(device.updatedAt || device.createdAt), { addSuffix: true }) : 'Unknown'}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center space-x-2">
                          <Link to={`/devices/${device.id}`}>
                            <Button variant="ghost" size="sm">
                              <Eye className="w-4 h-4" />
                            </Button>
                          </Link>
                          <Link to={`/devices/${device.id}/edit`}>
                            <Button variant="ghost" size="sm">
                              <Edit className="w-4 h-4" />
                            </Button>
                          </Link>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleDeleteDevice(device.id, device.status, device.model)}
                            className="text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100"
                            disabled={deleteDeviceMutation.isPending}
                            style={{ 
                              backgroundColor: '#fef2f2', 
                              borderColor: '#dc2626', 
                              color: '#dc2626' 
                            }}
                            title={`Admin can delete any device - Status: ${device.status}`}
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

      <SimpleDeviceModal
        open={isDeviceModalOpen}
        onOpenChange={setIsDeviceModalOpen}
      />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              Delete Device
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p>Are you sure you want to delete this device? This action cannot be undone.</p>
              {deviceToDelete && (
                <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                  <p className="font-medium text-gray-900">{deviceToDelete.model}</p>
                  <p className="text-sm text-gray-600">Status: {deviceToDelete.status ? deviceToDelete.status.replace(/_/g, ' ') : 'Unknown'}</p>
                  <p className="text-sm text-gray-600">ID: #{deviceToDelete.id}</p>
                  {deviceToDelete.status === 'delivered_to_customer' && (
                    <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded">
                      <p className="text-sm text-yellow-800 font-medium">⚠️ Warning: This device has been delivered to the customer.</p>
                      <p className="text-xs text-yellow-700">Only proceed if you're sure this deletion is necessary.</p>
                    </div>
                  )}
                </div>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={deleteDeviceMutation.isPending}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteDeviceMutation.isPending ? "Deleting..." : "Delete Device"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
