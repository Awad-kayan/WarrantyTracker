import { useState } from "react";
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
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Plus } from "lucide-react";

const deviceSchema = z.object({
  customerName: z.string().min(1, "Customer name is required"),
  customerEmail: z.string().email("Valid email is required"),
  customerPhone: z.string().optional(),
  customerCompany: z.string().optional(),
  vendorId: z.number().optional().nullable(),
  model: z.string().min(1, "Device model is required"),
  serialNumber: z.string().min(1, "Serial number is required"),
  issueDescription: z.string().min(1, "Issue description is required"),
  warrantyStatus: z.enum(["under_warranty", "warranty_expired", "extended_warranty"]),
  receivedDate: z.string().min(1, "Received date is required"),
});

type DeviceFormData = z.infer<typeof deviceSchema>;

interface DeviceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function DeviceModal({ open, onOpenChange }: DeviceModalProps) {
  const [isCreatingCustomer, setIsCreatingCustomer] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<DeviceFormData>({
    resolver: zodResolver(deviceSchema),
    defaultValues: {
      customerName: "",
      customerEmail: "",
      customerPhone: "",
      customerCompany: "",
      vendorId: null,
      model: "",
      serialNumber: "",
      issueDescription: "",
      warrantyStatus: "under_warranty",
      receivedDate: new Date().toISOString().split('T')[0],
    },
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["/api/customers"],
  });

  const { data: vendors = [], isLoading: vendorsLoading, error: vendorsError } = useQuery({
    queryKey: ["/api/vendors"],
  });

  const createCustomerMutation = useMutation({
    mutationFn: async (customerData: any) => {
      const response = await apiRequest("POST", "/api/customers", customerData);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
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
      // Create or find customer
      let customer = customers.find(
        (c: any) => c.email === data.customerEmail
      );

      if (!customer) {
        customer = await createCustomerMutation.mutateAsync({
          name: data.customerName,
          email: data.customerEmail,
          phone: data.customerPhone,
          company: data.customerCompany,
        });
      }

      // Create device
      await createDeviceMutation.mutateAsync({
        customerId: customer.id,
        vendorId: data.vendorId || undefined,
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
      if (!createCustomerMutation.error && !createDeviceMutation.error) {
        toast({
          title: "Unexpected Error",
          description: "An unexpected error occurred. Please try again.",
          variant: "destructive",
        });
      }
    }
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

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Customer Information */}
            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-4">Customer Information</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="customerName"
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
                  control={form.control}
                  name="customerEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contact Email</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="Enter email address" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="customerPhone"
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
                  control={form.control}
                  name="customerCompany"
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
                      <FormLabel>Vendor (Optional)</FormLabel>
                      <Select
                        value={field.value ? field.value.toString() : "no-vendor"}
                        onValueChange={(value) => field.onChange(value === "no-vendor" ? null : parseInt(value))}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select vendor" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="no-vendor">No vendor</SelectItem>
                          {vendorsLoading ? (
                            <SelectItem value="loading" disabled>Loading vendors...</SelectItem>
                          ) : vendorsError ? (
                            <SelectItem value="error" disabled>Error loading vendors</SelectItem>
                          ) : vendors.length === 0 ? (
                            <SelectItem value="no-vendors" disabled>No vendors available</SelectItem>
                          ) : (
                            vendors.map((vendor: any) => (
                              <SelectItem key={vendor.id} value={vendor.id.toString()}>
                                {vendor.name}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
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
      </DialogContent>
    </Dialog>
  );
}
