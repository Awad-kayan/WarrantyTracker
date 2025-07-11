import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import { ArrowLeft, Save, Loader2 } from "lucide-react";
import { Link } from "wouter";

const deviceEditSchema = z.object({
  customerId: z.number().min(1, "Customer is required"),
  model: z.string().min(1, "Model is required"),
  serialNumber: z.string().min(1, "Serial number is required"),
  issueDescription: z.string().min(1, "Issue description is required"),
  status: z.enum([
    "under_review",
    "repair_in_progress",
    "repaired_ready",
    "sent_to_agent",
    "awaiting_replacement",
    "replaced_ready",
    "delivered_to_customer"
  ]),
  warrantyStatus: z.enum(["under_warranty", "warranty_expired", "extended_warranty"]),
  receivedDate: z.string().min(1, "Received date is required"),
});

type DeviceEditFormData = z.infer<typeof deviceEditSchema>;

interface DeviceEditProps {
  params: { id: string };
}

export default function DeviceEdit({ params }: DeviceEditProps) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const deviceId = parseInt(params.id);

  // Fetch device data
  const { data: device, isLoading: isLoadingDevice } = useQuery({
    queryKey: ["/api/devices", deviceId],
    queryFn: async () => {
      const response = await apiRequest(`/api/devices/${deviceId}`);
      return response;
    },
  });

  // Fetch customers for dropdown
  const { data: customers = [] } = useQuery({
    queryKey: ["/api/customers"],
  });

  const form = useForm<DeviceEditFormData>({
    resolver: zodResolver(deviceEditSchema),
    defaultValues: {
      customerId: 0,
      model: "",
      serialNumber: "",
      issueDescription: "",
      status: "under_review",
      warrantyStatus: "under_warranty",
      receivedDate: new Date().toISOString().split('T')[0],
    },
  });

  // Update form when device data loads
  useEffect(() => {
    if (device) {
      form.reset({
        customerId: device.customerId,
        model: device.model,
        serialNumber: device.serialNumber,
        issueDescription: device.issueDescription,
        status: device.status,
        warrantyStatus: device.warrantyStatus,
        receivedDate: device.receivedDate ? new Date(device.receivedDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      });
    }
  }, [device, form]);

  const updateDeviceMutation = useMutation({
    mutationFn: async (data: DeviceEditFormData) => {
      const response = await apiRequest(`/api/devices/${deviceId}`, {
        method: "PUT",
        body: JSON.stringify(data),
      });
      return response;
    },
    onSuccess: () => {
      toast({
        title: "Device updated",
        description: "Device information has been successfully updated.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/devices"] });
      setLocation(`/devices/${deviceId}`);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update device",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: DeviceEditFormData) => {
    updateDeviceMutation.mutate(data);
  };

  if (isLoadingDevice) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin" />
        <span className="ml-2">Loading device...</span>
      </div>
    );
  }

  if (!device) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500">Device not found</p>
        <Link href="/devices">
          <Button variant="outline" className="mt-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Devices
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link href={`/devices/${deviceId}`}>
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Edit Device</h1>
            <p className="text-gray-500">Update device information and status</p>
          </div>
        </div>
      </div>

      {/* Edit Form */}
      <Card>
        <CardHeader>
          <CardTitle>Device Information</CardTitle>
          <CardDescription>
            Update the device details below
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="customerId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Customer</FormLabel>
                      <Select 
                        onValueChange={(value) => field.onChange(parseInt(value))}
                        value={field.value.toString()}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select customer" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {customers.map((customer: any) => (
                            <SelectItem key={customer.id} value={customer.id.toString()}>
                              {customer.name} ({customer.email})
                            </SelectItem>
                          ))}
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
                        <Input {...field} placeholder="e.g., iPhone 14 Pro" />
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
                        <Input {...field} placeholder="e.g., ABC123456789" />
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
                        <Input {...field} type="date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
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

                <FormField
                  control={form.control}
                  name="warrantyStatus"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Warranty Status</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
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

              <FormField
                control={form.control}
                name="issueDescription"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Issue Description</FormLabel>
                    <FormControl>
                      <Textarea 
                        {...field} 
                        placeholder="Describe the issue in detail..."
                        rows={4}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end space-x-3">
                <Link href={`/devices/${deviceId}`}>
                  <Button type="button" variant="outline">
                    Cancel
                  </Button>
                </Link>
                <Button 
                  type="submit" 
                  disabled={updateDeviceMutation.isPending}
                >
                  {updateDeviceMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Update Device
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}