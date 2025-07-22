import React from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { ArrowLeft, Save } from "lucide-react";

const editDeviceSchema = z.object({
  deviceModel: z.string().min(1, "Device model is required"),
  brand: z.string().min(1, "Brand is required"),
  serialNumber: z.string().min(1, "Serial number is required"),
  issueDescription: z.string().min(1, "Issue description is required"),
  warrantyStatus: z.enum(["under_warranty", "warranty_expired"]),
  status: z.enum(["received_from_customer", "sent_to_vendor", "received_from_vendor", "delivered_to_customer"]),
  notes: z.string().optional(),
});

type EditDeviceFormData = z.infer<typeof editDeviceSchema>;

const statusOptions = [
  { value: "received_from_customer", label: "Received from Customer" },
  { value: "sent_to_vendor", label: "Sent to Vendor" },
  { value: "received_from_vendor", label: "Received from Vendor" },
  { value: "delivered_to_customer", label: "Delivered to Customer" },
];

const warrantyOptions = [
  { value: "under_warranty", label: "Under Warranty" },
  { value: "warranty_expired", label: "Warranty Expired" },
];

export function DeviceEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: device, isLoading } = useQuery({
    queryKey: ["/api/devices", id],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/devices/${id}`);
      return await response.json();
    },
    enabled: !!id,
  });

  const { data: brands = [] } = useQuery({
    queryKey: ["/api/brands"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/brands");
      return await response.json();
    },
  });

  const form = useForm<EditDeviceFormData>({
    resolver: zodResolver(editDeviceSchema),
    defaultValues: {
      deviceModel: "",
      brand: "",
      serialNumber: "",
      issueDescription: "",
      warrantyStatus: "under_warranty",
      status: "received_from_customer",
      notes: "",
    },
  });

  // Reset form when device data is loaded
  React.useEffect(() => {
    if (device) {
      form.reset({
        deviceModel: device.deviceModel || "",
        brand: device.brand || "",
        serialNumber: device.serialNumber || "",
        issueDescription: device.issueDescription || "",
        warrantyStatus: device.warrantyStatus || "under_warranty",
        status: device.status || "received_from_customer",
        notes: device.notes || "",
      });
    }
  }, [device, form]);

  const updateDeviceMutation = useMutation({
    mutationFn: async (data: EditDeviceFormData) => {
      const response = await apiRequest("PUT", `/api/devices/${id}`, data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/devices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/devices", id] });
      toast({
        title: "تم التحديث بنجاح",
        description: "تم تحديث بيانات الجهاز بنجاح",
      });
      navigate(`/devices/${id}`);
    },
    onError: (error: any) => {
      toast({
        title: "فشل التحديث",
        description: error.message || "فشل في تحديث بيانات الجهاز",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: EditDeviceFormData) => {
    updateDeviceMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading device details...</div>
      </div>
    );
  }

  if (!device) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Device not found</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        
        <h1 className="text-3xl font-bold">Edit Device</h1>
        <p className="text-gray-600">Update device information and status</p>
      </div>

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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select brand" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {brands.map((brand: any) => (
                            <SelectItem key={brand.id} value={brand.name}>
                              {brand.name}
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
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select warranty status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {warrantyOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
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
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {statusOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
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
                    <FormLabel>Issue Description *</FormLabel>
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

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Additional notes..."
                        rows={3}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex gap-4 justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate(-1)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={updateDeviceMutation.isPending}
                >
                  <Save className="w-4 h-4 mr-2" />
                  {updateDeviceMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}