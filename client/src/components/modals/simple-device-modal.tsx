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
import { useAuth } from "@/contexts/AuthContext";

const deviceSchema = z.object({
  customerId: z.string().min(1, "Customer selection is required"),
  vendorId: z.string().min(1, "Vendor selection is required"),
  deviceModel: z.string().min(1, "Device model is required"),
  brand: z.string().min(1, "Brand is required"),
  serialNumber: z.string().min(1, "Serial number is required"),
  issueDescription: z.string().min(1, "Issue description is required"),
  warrantyStatus: z.enum(["under_warranty", "warranty_expired", "extended_warranty"]),
  receivedDate: z.string().min(1, "Received date is required"),
});

type DeviceFormData = z.infer<typeof deviceSchema>;

interface SimpleDeviceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function SimpleDeviceModal({ open, onOpenChange }: SimpleDeviceModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const form = useForm<DeviceFormData>({
    resolver: zodResolver(deviceSchema),
    defaultValues: {
      customerId: "",
      vendorId: "",
      deviceModel: "",
      brand: "",
      serialNumber: "",
      issueDescription: "",
      warrantyStatus: "under_warranty",
      receivedDate: new Date().toISOString().split('T')[0],
    },
  });

  // Fetch customers with explicit queryFn
  const { data: customers = [], isLoading: customersLoading, error: customersError } = useQuery<any[]>({
    queryKey: ["/api/customers"],
    queryFn: async () => {
      const response = await fetch("/api/customers", {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch customers: ${response.statusText}`);
      }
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
      const response = await fetch("/api/vendors", {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch vendors: ${response.statusText}`);
      }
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
      const response = await fetch("/api/brands", {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch brands: ${response.statusText}`);
      }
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/devices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      form.reset();
      onOpenChange(false);
      toast({
        title: "Success",
        description: "Device registered successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to register device",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: DeviceFormData) => {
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
                  <FormItem>
                    <FormLabel>Customer *</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select customer" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {customersLoading ? (
                          <SelectItem value="loading" disabled>Loading customers...</SelectItem>
                        ) : customersError ? (
                          <SelectItem value="error" disabled>Error: {customersError.message}</SelectItem>
                        ) : !customers || customers.length === 0 ? (
                          <SelectItem value="empty" disabled>No customers found</SelectItem>
                        ) : (
                          customers.map((customer: any) => (
                            <SelectItem key={customer.id} value={customer.id.toString()}>
                              {customer.name} - {customer.email || 'No email'}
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
                name="vendorId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Vendor *</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select vendor" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {vendorsLoading ? (
                          <SelectItem value="loading" disabled>Loading vendors...</SelectItem>
                        ) : vendorsError ? (
                          <SelectItem value="error" disabled>Error: {vendorsError.message}</SelectItem>
                        ) : !vendors || vendors.length === 0 ? (
                          <SelectItem value="empty" disabled>No vendors found</SelectItem>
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
                  <FormItem>
                    <FormLabel>Brand *</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select brand" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {brandsLoading ? (
                          <SelectItem value="loading" disabled>Loading brands...</SelectItem>
                        ) : brandsError ? (
                          <SelectItem value="error" disabled>Error: {brandsError.message}</SelectItem>
                        ) : !brands || brands.length === 0 ? (
                          <SelectItem value="empty" disabled>No brands found</SelectItem>
                        ) : (
                          brands.map((brand: any) => (
                            <SelectItem key={brand.id} value={brand.name.toLowerCase()}>
                              {brand.name}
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
                        <SelectItem value="extended_warranty">Extended Warranty</SelectItem>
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