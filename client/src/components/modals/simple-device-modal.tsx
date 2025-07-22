import { useState, useEffect } from "react";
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
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/contexts/AuthContext";

const deviceSchema = z.object({
  customerId: z.string().min(1, "Customer selection is required"),
  vendorId: z.string().min(1, "Vendor selection is required"),
  deviceModel: z.string().min(1, "Device model is required"),
  brand: z.string().min(1, "Brand is required"),
  serialNumber: z.string().min(1, "Serial number is required"),
  issueDescription: z.string().min(1, "Issue description is required"),
  warrantyStatus: z.enum(["under_warranty", "warranty_expired"]),
  receivedDate: z.string().min(1, "Received date is required"),
});

type DeviceFormData = z.infer<typeof deviceSchema>;

interface SimpleDeviceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preSelectedCustomerId?: string;
}

export default function SimpleDeviceModal({ open, onOpenChange, preSelectedCustomerId }: SimpleDeviceModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  // Search states
  const [customerOpen, setCustomerOpen] = useState(false);
  const [vendorOpen, setVendorOpen] = useState(false);
  const [brandOpen, setBrandOpen] = useState(false);

  const form = useForm<DeviceFormData>({
    resolver: zodResolver(deviceSchema),
    defaultValues: {
      customerId: preSelectedCustomerId || "",
      vendorId: "",
      deviceModel: "",
      brand: "",
      serialNumber: "",
      issueDescription: "",
      warrantyStatus: "under_warranty",
      receivedDate: new Date().toISOString().split('T')[0],
    },
  });

  // Update form when preSelectedCustomerId changes
  useEffect(() => {
    if (preSelectedCustomerId) {
      form.setValue("customerId", preSelectedCustomerId);
    }
  }, [preSelectedCustomerId, form]);

  // Fetch customers with explicit queryFn
  const { data: customers = [], isLoading: customersLoading, error: customersError } = useQuery<any[]>({
    queryKey: ["/api/customers"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/customers");
      return response.json();
    },
    enabled: !!user && open,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  // Fetch vendors with explicit queryFn
  const { data: vendors = [], isLoading: vendorsLoading, error: vendorsError } = useQuery<any[]>({
    queryKey: ["/api/vendors"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/vendors");
      return response.json();
    },
    enabled: !!user && open,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  // Fetch brands with explicit queryFn
  const { data: brands = [], isLoading: brandsLoading, error: brandsError } = useQuery<any[]>({
    queryKey: ["/api/brands"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/brands");
      return response.json();
    },
    enabled: !!user && open,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });



  const createDeviceMutation = useMutation({
    mutationFn: async (data: DeviceFormData) => {
      const deviceData = {
        ...data,
        customerId: parseInt(data.customerId),
        vendorId: parseInt(data.vendorId),
        // Keep receivedDate as string - backend will handle conversion
      };
      const response = await apiRequest("POST", "/api/devices", deviceData);
      return await response.json();
    },
    onSuccess: (newDevice) => {
      console.log("Device created successfully:", newDevice);
      
      // Invalidate all related queries
      queryClient.invalidateQueries({ queryKey: ["/api/devices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/enhanced-stats"] });
      
      // Reset form and close modal
      form.reset();
      onOpenChange(false);
      
      toast({
        title: "نجح التسجيل",
        description: "تم تسجيل الجهاز بنجاح",
      });
      
      // Force refresh the devices list after a short delay
      setTimeout(() => {
        queryClient.refetchQueries({ queryKey: ["/api/devices"] });
      }, 100);
    },
    onError: (error: any) => {
      console.error("Device creation error:", error);
      toast({
        title: "فشل التسجيل",
        description: error.message || "فشل في تسجيل الجهاز",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: DeviceFormData) => {
    console.log("Form data being submitted:", data);
    console.log("Customer ID:", data.customerId, "Vendor ID:", data.vendorId);
    createDeviceMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Register New Device</DialogTitle>
          <DialogDescription>
            Add a new device to the warranty tracking system.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="customerId"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Customer *</FormLabel>
                    <Popover open={customerOpen} onOpenChange={setCustomerOpen}>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={customerOpen}
                            className={cn(
                              "w-full justify-between",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value
                              ? customers?.find((customer: any) => customer.id.toString() === field.value)?.name
                              : "Select customer..."}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-[400px] p-0">
                        <Command>
                          <CommandInput placeholder="Search customers..." />
                          <CommandList>
                            <CommandEmpty>No customer found.</CommandEmpty>
                            <CommandGroup>
                              {customersLoading ? (
                                <CommandItem disabled>Loading customers...</CommandItem>
                              ) : customersError ? (
                                <CommandItem disabled>Error: {customersError.message}</CommandItem>
                              ) : !customers || customers.length === 0 ? (
                                <CommandItem disabled>No customers found</CommandItem>
                              ) : (
                                customers.map((customer: any) => (
                                  <CommandItem
                                    key={customer.id}
                                    value={`${customer.name} ${customer.email || ''} ${customer.company || ''}`}
                                    onSelect={() => {
                                      form.setValue("customerId", customer.id.toString());
                                      setCustomerOpen(false);
                                    }}
                                  >
                                    <Check
                                      className={cn(
                                        "mr-2 h-4 w-4",
                                        field.value === customer.id.toString()
                                          ? "opacity-100"
                                          : "opacity-0"
                                      )}
                                    />
                                    <div>
                                      <div className="font-medium">{customer.name}</div>
                                      <div className="text-sm text-muted-foreground">
                                        {customer.email || 'No email'} {customer.company && `• ${customer.company}`}
                                      </div>
                                    </div>
                                  </CommandItem>
                                ))
                              )}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="vendorId"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Vendor *</FormLabel>
                    <Popover open={vendorOpen} onOpenChange={setVendorOpen}>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={vendorOpen}
                            className={cn(
                              "w-full justify-between",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value
                              ? vendors?.find((vendor: any) => vendor.id.toString() === field.value)?.name
                              : "Select vendor..."}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-[400px] p-0">
                        <Command>
                          <CommandInput placeholder="Search vendors..." />
                          <CommandList>
                            <CommandEmpty>No vendor found.</CommandEmpty>
                            <CommandGroup>
                              {vendorsLoading ? (
                                <CommandItem disabled>Loading vendors...</CommandItem>
                              ) : vendorsError ? (
                                <CommandItem disabled>Error: {vendorsError.message}</CommandItem>
                              ) : !vendors || vendors.length === 0 ? (
                                <CommandItem disabled>No vendors found</CommandItem>
                              ) : (
                                vendors.map((vendor: any) => (
                                  <CommandItem
                                    key={vendor.id}
                                    value={`${vendor.name} ${vendor.contactPerson || ''} ${vendor.email || ''}`}
                                    onSelect={() => {
                                      form.setValue("vendorId", vendor.id.toString());
                                      setVendorOpen(false);
                                    }}
                                  >
                                    <Check
                                      className={cn(
                                        "mr-2 h-4 w-4",
                                        field.value === vendor.id.toString()
                                          ? "opacity-100"
                                          : "opacity-0"
                                      )}
                                    />
                                    <div>
                                      <div className="font-medium">{vendor.name}</div>
                                      <div className="text-sm text-muted-foreground">
                                        {vendor.contactPerson && `Contact: ${vendor.contactPerson}`}
                                        {vendor.email && ` • ${vendor.email}`}
                                      </div>
                                    </div>
                                  </CommandItem>
                                ))
                              )}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="deviceModel"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Device Model *</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter device model" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="brand"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Brand *</FormLabel>
                    <Popover open={brandOpen} onOpenChange={setBrandOpen}>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={brandOpen}
                            className={cn(
                              "w-full justify-between",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value
                              ? brands?.find((brand: any) => brand.name === field.value)?.name
                              : "Select brand..."}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-[400px] p-0">
                        <Command>
                          <CommandInput placeholder="Search brands..." />
                          <CommandList>
                            <CommandEmpty>No brand found.</CommandEmpty>
                            <CommandGroup>
                              {brandsLoading ? (
                                <CommandItem disabled>Loading brands...</CommandItem>
                              ) : brandsError ? (
                                <CommandItem disabled>Error: {brandsError.message}</CommandItem>
                              ) : !brands || brands.length === 0 ? (
                                <CommandItem disabled>No brands found</CommandItem>
                              ) : (
                                brands.map((brand: any) => (
                                  <CommandItem
                                    key={brand.id}
                                    value={`${brand.name} ${brand.description || ''}`}
                                    onSelect={() => {
                                      form.setValue("brand", brand.name);
                                      setBrandOpen(false);
                                    }}
                                  >
                                    <Check
                                      className={cn(
                                        "mr-2 h-4 w-4",
                                        field.value === brand.name
                                          ? "opacity-100"
                                          : "opacity-0"
                                      )}
                                    />
                                    <div>
                                      <div className="font-medium">{brand.name}</div>
                                      {brand.description && (
                                        <div className="text-sm text-muted-foreground">
                                          {brand.description}
                                        </div>
                                      )}
                                    </div>
                                  </CommandItem>
                                ))
                              )}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="serialNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Serial Number *</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter serial number" {...field} />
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
                    <FormLabel>Warranty Status *</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select warranty status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="under_warranty">Under Warranty</SelectItem>
                        <SelectItem value="warranty_expired">Warranty Expired</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="receivedDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Received Date *</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="issueDescription"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Issue Description *</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Describe the issue with the device..." 
                      className="min-h-[100px]"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end space-x-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createDeviceMutation.isPending}>
                {createDeviceMutation.isPending ? "Registering..." : "Register Device"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}