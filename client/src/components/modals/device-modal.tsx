import { useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Plus, Check, ChevronsUpDown, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";

const deviceSchema = z.object({
  customerId: z.number().min(1, "Customer selection is required"),
  vendorId: z.number().min(1, "Vendor selection is required"),
  model: z.string().min(1, "Device model is required"),
  brand: z.string().min(1, "Brand is required"),
  serialNumber: z.string().min(1, "Serial number is required"),
  issueDescription: z.string().min(1, "Issue description is required"),
  warrantyStatus: z.enum(["under_warranty", "warranty_expired", "extended_warranty"]),
  receivedDate: z.string().min(1, "Received date is required"),
});

const newCustomerSchema = z.object({
  name: z.string().min(1, "Customer name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().optional(),
  company: z.string().optional(),
  address: z.string().optional(),
});

const newVendorSchema = z.object({
  name: z.string().min(1, "Vendor name is required"),
  contactPerson: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional(),
  website: z.string().optional(),
  address: z.string().optional(),
});

type DeviceFormData = z.infer<typeof deviceSchema>;
type NewCustomerFormData = z.infer<typeof newCustomerSchema>;
type NewVendorFormData = z.infer<typeof newVendorSchema>;

interface DeviceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function DeviceModal({ open, onOpenChange }: DeviceModalProps) {
  const [isCreatingCustomer, setIsCreatingCustomer] = useState(false);
  const [isCreatingVendor, setIsCreatingVendor] = useState(false);
  const [customerSearchOpen, setCustomerSearchOpen] = useState(false);
  const [vendorSearchOpen, setVendorSearchOpen] = useState(false);
  const [customerSearchTerm, setCustomerSearchTerm] = useState("");
  const [vendorSearchTerm, setVendorSearchTerm] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user, isLoading: authLoading } = useAuth();

  // Show loading message if not authenticated
  if (!user && !authLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Authentication Required</DialogTitle>
          </DialogHeader>
          <div className="p-6 text-center">
            <p className="text-gray-600">Please log in to register a new device.</p>
            <Button 
              className="mt-4" 
              onClick={() => onOpenChange(false)}
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  const form = useForm<DeviceFormData>({
    resolver: zodResolver(deviceSchema),
    defaultValues: {
      customerId: 0,
      vendorId: 0,
      model: "",
      brand: "",
      serialNumber: "",
      issueDescription: "",
      warrantyStatus: "under_warranty",
      receivedDate: new Date().toISOString().split('T')[0],
    },
  });

  const newCustomerForm = useForm<NewCustomerFormData>({
    resolver: zodResolver(newCustomerSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      company: "",
      address: "",
    },
  });

  const newVendorForm = useForm<NewVendorFormData>({
    resolver: zodResolver(newVendorSchema),
    defaultValues: {
      name: "",
      contactPerson: "",
      email: "",
      phone: "",
      website: "",
      address: "",
    },
  });

  const { data: customers = [], isLoading: customersLoading, error: customersError } = useQuery<any[]>({
    queryKey: ["/api/customers"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/customers");
      return response.json();
    },
    enabled: !!user && open,
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Memoized customer search functionality
  const searchableCustomers = useMemo(() => {
    if (!customers || !Array.isArray(customers)) return [];
    
    const mapped = customers.map((customer: any) => ({
      value: customer.id,
      label: `${customer.name} - ${customer.email}`,
      name: customer.name,
      email: customer.email,
      company: customer.company || '',
    }));

    // Filter by search term
    if (!customerSearchTerm) return mapped;
    
    return mapped.filter(customer => 
      customer.name.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
      customer.email.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
      customer.company.toLowerCase().includes(customerSearchTerm.toLowerCase())
    );
  }, [customers, customerSearchTerm]);

  const { data: vendors = [], isLoading: vendorsLoading, error: vendorsError } = useQuery<any[]>({
    queryKey: ["/api/vendors"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/vendors");
      return response.json();
    },
    enabled: !!user && open,
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Memoized vendor search functionality
  const searchableVendors = useMemo(() => {
    if (!vendors || !Array.isArray(vendors)) return [];
    
    const mapped = vendors.map((vendor: any) => ({
      value: vendor.id,
      label: vendor.name,
      name: vendor.name,
      contactPerson: vendor.contactPerson || '',
      email: vendor.email || '',
    }));

    // Filter by search term
    if (!vendorSearchTerm) return mapped;
    
    return mapped.filter(vendor => 
      vendor.name.toLowerCase().includes(vendorSearchTerm.toLowerCase()) ||
      vendor.contactPerson.toLowerCase().includes(vendorSearchTerm.toLowerCase()) ||
      vendor.email.toLowerCase().includes(vendorSearchTerm.toLowerCase())
    );
  }, [vendors, vendorSearchTerm]);

  // Fetch brands
  const { data: brands = [], isLoading: brandsLoading, error: brandsError } = useQuery<any[]>({
    queryKey: ["/api/brands"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/brands");
      return response.json();
    },
    enabled: !!user && open,
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const createCustomerMutation = useMutation({
    mutationFn: async (customerData: any) => {
      const response = await apiRequest("POST", "/api/customers", customerData);
      return await response.json();
    },
    onSuccess: (newCustomer) => {
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      // Set the newly created customer as selected
      form.setValue("customerId", newCustomer.id);
      setIsCreatingCustomer(false);
      newCustomerForm.reset();
      toast({
        title: "Success",
        description: "Customer created successfully",
      });
    },
    onError: (error: any) => {
      console.error("Customer creation error:", error);
      let errorMessage = "Failed to create customer";
      
      if (error?.message) {
        errorMessage = error.message;
      }
      
      toast({
        title: "Customer Creation Failed",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  const createVendorMutation = useMutation({
    mutationFn: async (vendorData: any) => {
      const response = await apiRequest("POST", "/api/vendors", vendorData);
      return await response.json();
    },
    onSuccess: (newVendor) => {
      queryClient.invalidateQueries({ queryKey: ["/api/vendors"] });
      // Set the newly created vendor as selected
      form.setValue("vendorId", newVendor.id);
      setIsCreatingVendor(false);
      newVendorForm.reset();
      toast({
        title: "Success",
        description: "Vendor created successfully",
      });
    },
    onError: (error: any) => {
      console.error("Vendor creation error:", error);
      let errorMessage = "Failed to create vendor";
      
      if (error?.message) {
        errorMessage = error.message;
      }
      
      toast({
        title: "Vendor Creation Failed",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  const createDeviceMutation = useMutation({
    mutationFn: async (deviceData: any) => {
      const response = await apiRequest("POST", "/api/devices", deviceData);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/devices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({
        title: "Success",
        description: "Device registered successfully",
      });
      onOpenChange(false);
      form.reset();
    },
    onError: (error: any) => {
      console.error("Device creation error:", error);
      let errorMessage = "Failed to register device";
      let errorDetails = null;
      
      // Extract error from the response if it's an HTTP error
      if (error?.message) {
        errorMessage = error.message;
      }
      
      // Try to parse additional error details if available
      try {
        if (error?.response?.data) {
          const errorData = error.response.data;
          if (errorData.message) {
            errorMessage = errorData.message;
          }
          if (errorData.errors) {
            errorDetails = errorData.errors;
          }
        }
      } catch (e) {
        // If parsing fails, use the original error message
      }
      
      // Create detailed error message
      let displayMessage = errorMessage;
      if (errorDetails && Array.isArray(errorDetails)) {
        displayMessage = errorMessage + "\n\nDetails:\n" + errorDetails.join("\n");
      }
      
      toast({
        title: "Registration Failed",
        description: displayMessage,
        variant: "destructive",
      });
    },
  });

  const onSubmit = async (data: DeviceFormData) => {
    try {
      // Create device with selected customer
      await createDeviceMutation.mutateAsync({
        customerId: data.customerId,
        vendorId: data.vendorId,
        model: data.model,
        serialNumber: data.serialNumber,
        issueDescription: data.issueDescription,
        warrantyStatus: data.warrantyStatus,
        receivedDate: new Date(data.receivedDate),
      });
    } catch (error) {
      console.error("Error in onSubmit:", error);
      
      // Error handling is now done in the mutation's onError callback
      // This catch block handles any unexpected errors not caught by mutations
      if (!createDeviceMutation.error) {
        toast({
          title: "Unexpected Error",
          description: "An unexpected error occurred. Please try again.",
          variant: "destructive",
        });
      }
    }
  };

  const onNewCustomerSubmit = async (data: NewCustomerFormData) => {
    await createCustomerMutation.mutateAsync(data);
  };

  const onNewVendorSubmit = async (data: NewVendorFormData) => {
    await createVendorMutation.mutateAsync(data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Register New Device</DialogTitle>
          <DialogDescription>
            Register a new device under warranty by providing customer and device details.
          </DialogDescription>
        </DialogHeader>

        {!isCreatingCustomer && !isCreatingVendor ? (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Customer Selection */}
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-sm font-medium text-gray-900">Customer Selection</h4>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsCreatingCustomer(true)}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    New Customer
                  </Button>
                </div>
                
                <FormField
                  control={form.control}
                  name="customerId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Select Customer</FormLabel>
                      <Popover open={customerSearchOpen} onOpenChange={setCustomerSearchOpen}>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              role="combobox"
                              aria-expanded={customerSearchOpen}
                              className="w-full justify-between"
                            >
                              {field.value
                                ? searchableCustomers.find((customer) => customer.value === field.value)?.label
                                : "Select customer..."}
                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-full p-0">
                          <div className="p-2">
                            <div className="relative">
                              <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-500" />
                              <Input
                                placeholder="Search customers..."
                                value={customerSearchTerm}
                                onChange={(e) => setCustomerSearchTerm(e.target.value)}
                                className="pl-8 pr-8"
                              />
                              {customerSearchTerm && (
                                <button
                                  type="button"
                                  className="absolute right-2 top-2.5 h-4 w-4 text-gray-500 hover:text-gray-700"
                                  onClick={() => setCustomerSearchTerm("")}
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </div>
                          <div className="max-h-[300px] overflow-y-auto">
                            {customersLoading ? (
                              <div className="p-4 text-center text-sm text-gray-500">
                                Loading customers...
                              </div>
                            ) : customersError ? (
                              <div className="p-4 text-center text-sm text-red-500">
                                Error loading customers
                              </div>
                            ) : searchableCustomers.length === 0 ? (
                              <div className="p-4 text-center text-sm text-gray-500">
                                No customers found.
                              </div>
                            ) : (
                              searchableCustomers.map((customer) => (
                                <div
                                  key={customer.value}
                                  className="flex items-center p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100"
                                  onClick={() => {
                                    field.onChange(customer.value);
                                    setCustomerSearchOpen(false);
                                    setCustomerSearchTerm("");
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      field.value === customer.value ? "opacity-100" : "opacity-0"
                                    )}
                                  />
                                  <div className="flex flex-col">
                                    <div className="font-medium">{customer.name}</div>
                                    <div className="text-sm text-gray-500">{customer.email}</div>
                                    {customer.company && (
                                      <div className="text-xs text-gray-400">{customer.company}</div>
                                    )}
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

            {/* Device Information */}
            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-4">Device Information</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="vendorId"
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex justify-between items-center">
                        <FormLabel>Vendor *</FormLabel>
                        {user?.role === "support" && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setIsCreatingVendor(true)}
                            className="text-xs"
                          >
                            <Plus className="w-3 h-3 mr-1" />
                            Add Vendor
                          </Button>
                        )}
                      </div>
                      <Popover open={vendorSearchOpen} onOpenChange={setVendorSearchOpen}>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              role="combobox"
                              aria-expanded={vendorSearchOpen}
                              className="w-full justify-between"
                            >
                              {field.value
                                ? searchableVendors.find((vendor) => vendor.value === field.value)?.label
                                : "Select vendor..."}
                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-full p-0">
                          <div className="p-2">
                            <div className="relative">
                              <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-500" />
                              <Input
                                placeholder="Search vendors..."
                                value={vendorSearchTerm}
                                onChange={(e) => setVendorSearchTerm(e.target.value)}
                                className="pl-8 pr-8"
                              />
                              {vendorSearchTerm && (
                                <button
                                  type="button"
                                  className="absolute right-2 top-2.5 h-4 w-4 text-gray-500 hover:text-gray-700"
                                  onClick={() => setVendorSearchTerm("")}
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </div>
                          <div className="max-h-[300px] overflow-y-auto">
                            {vendorsLoading ? (
                              <div className="p-4 text-center text-sm text-gray-500">
                                Loading vendors...
                              </div>
                            ) : vendorsError ? (
                              <div className="p-4 text-center text-sm text-red-500">
                                Error loading vendors
                              </div>
                            ) : searchableVendors.length === 0 ? (
                              <div className="p-4 text-center text-sm text-gray-500">
                                No vendors found.
                              </div>
                            ) : (
                              searchableVendors.map((vendor) => (
                                <div
                                  key={vendor.value}
                                  className="flex items-center p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100"
                                  onClick={() => {
                                    field.onChange(vendor.value);
                                    setVendorSearchOpen(false);
                                    setVendorSearchTerm("");
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      field.value === vendor.value ? "opacity-100" : "opacity-0"
                                    )}
                                  />
                                  <div className="flex flex-col">
                                    <div className="font-medium">{vendor.name}</div>
                                    {vendor.contactPerson && (
                                      <div className="text-sm text-gray-500">{vendor.contactPerson}</div>
                                    )}
                                    {vendor.email && (
                                      <div className="text-xs text-gray-400">{vendor.email}</div>
                                    )}
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="model"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Device Model</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter device model" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="serialNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Serial Number</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter serial number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="receivedDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Received Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="warrantyStatus"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Warranty Status</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select warranty status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="under_warranty">Under Warranty</SelectItem>
                          <SelectItem value="warranty_expired">Warranty Expired</SelectItem>
                          <SelectItem value="extended_warranty">Extended Warranty</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Issue Description */}
            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-4">Issue Description</h4>
              <FormField
                control={form.control}
                name="issueDescription"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Textarea
                        placeholder="Describe the issue with the device..."
                        rows={4}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Form Actions */}
            <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createDeviceMutation.isPending || createCustomerMutation.isPending}
                className="bg-primary hover:bg-primary-hover"
              >
                {createDeviceMutation.isPending || createCustomerMutation.isPending ? (
                  "Registering..."
                ) : (
                  "Register Device"
                )}
              </Button>
            </div>
          </form>
        </Form>
      ) : isCreatingCustomer ? (
        <Form {...newCustomerForm}>
          <form onSubmit={newCustomerForm.handleSubmit(onNewCustomerSubmit)} className="space-y-6">
            <div className="flex justify-between items-center mb-4">
              <h4 className="text-sm font-medium text-gray-900">New Customer Information</h4>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsCreatingCustomer(false)}
              >
                Back to Selection
              </Button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={newCustomerForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Customer Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter customer name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={newCustomerForm.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email Address</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="Enter email address" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={newCustomerForm.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number</FormLabel>
                    <FormControl>
                      <Input type="tel" placeholder="Enter phone number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={newCustomerForm.control}
                name="company"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter company name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <FormField
              control={newCustomerForm.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Address</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Enter customer address" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="flex justify-end space-x-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreatingCustomer(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createCustomerMutation.isPending}
              >
                {createCustomerMutation.isPending ? "Creating..." : "Create Customer"}
              </Button>
            </div>
          </form>
        </Form>
        ) : (
          <Form {...newVendorForm}>
            <form onSubmit={newVendorForm.handleSubmit(onNewVendorSubmit)} className="space-y-6">
              <div className="flex justify-between items-center mb-4">
                <h4 className="text-sm font-medium text-gray-900">New Vendor Information</h4>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsCreatingVendor(false)}
                >
                  Back to Selection
                </Button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={newVendorForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Vendor Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter vendor name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={newVendorForm.control}
                  name="contactPerson"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contact Person</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter contact person" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={newVendorForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email Address</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="Enter email address" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={newVendorForm.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone Number</FormLabel>
                      <FormControl>
                        <Input type="tel" placeholder="Enter phone number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={newVendorForm.control}
                  name="website"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Website</FormLabel>
                      <FormControl>
                        <Input type="url" placeholder="https://example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={newVendorForm.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Enter vendor address" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="flex justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCreatingVendor(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createVendorMutation.isPending}
                >
                  {createVendorMutation.isPending ? "Creating..." : "Create Vendor"}
                </Button>
              </div>
            </form>
          </Form>
      )}
    </DialogContent>
  </Dialog>
);
}
