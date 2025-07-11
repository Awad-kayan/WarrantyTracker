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

const deliverySchema = z.object({
  deviceId: z.number().min(1, "Device is required"),
  deliveredDate: z.string().min(1, "Delivered date is required"),
  deliveredBy: z.string().min(1, "Delivered by is required"),
  customerSignature: z.string().optional(),
  notes: z.string().optional(),
});

type DeliveryFormData = z.infer<typeof deliverySchema>;

interface DeliveryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  delivery?: any;
}

export default function DeliveryModal({ open, onOpenChange, delivery }: DeliveryModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<DeliveryFormData>({
    resolver: zodResolver(deliverySchema),
    defaultValues: {
      deviceId: delivery?.deviceId || 0,
      deliveredDate: delivery?.deliveredDate ? new Date(delivery.deliveredDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      deliveredBy: delivery?.deliveredBy || "",
      customerSignature: delivery?.customerSignature || "",
      notes: delivery?.notes || "",
    },
  });

  const { data: devices = [] } = useQuery({
    queryKey: ["/api/devices"],
  });

  const createDeliveryMutation = useMutation({
    mutationFn: async (deliveryData: any) => {
      const response = await apiRequest("POST", "/api/deliveries", deliveryData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/deliveries"] });
      toast({
        title: "Success",
        description: "Delivery record created successfully",
      });
      onOpenChange(false);
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create delivery record",
        variant: "destructive",
      });
    },
  });

  const updateDeliveryMutation = useMutation({
    mutationFn: async (deliveryData: any) => {
      const response = await apiRequest("PUT", `/api/deliveries/${delivery.id}`, deliveryData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/deliveries"] });
      toast({
        title: "Success",
        description: "Delivery record updated successfully",
      });
      onOpenChange(false);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update delivery record",
        variant: "destructive",
      });
    },
  });

  const onSubmit = async (data: DeliveryFormData) => {
    const deliveryData = {
      ...data,
      deliveredDate: new Date(data.deliveredDate),
    };

    if (delivery) {
      await updateDeliveryMutation.mutateAsync(deliveryData);
    } else {
      await createDeliveryMutation.mutateAsync(deliveryData);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {delivery ? "Edit Delivery Record" : "Create Delivery Record"}
          </DialogTitle>
          <DialogDescription>
            {delivery ? "Update delivery record information and customer details." : "Record a new delivery confirmation with customer signature."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="deviceId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Device</FormLabel>
                    <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value ? field.value.toString() : ""}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select device" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {devices.map((device: any) => (
                          <SelectItem key={device.id} value={device.id.toString()}>
                            {device.model} - {device.serialNumber}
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
                name="deliveredDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Delivered Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="deliveredBy"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Delivered By</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter delivery person name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="customerSignature"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Customer Signature</FormLabel>
                    <FormControl>
                      <Input placeholder="Signature data (optional)" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter any delivery notes..."
                      rows={4}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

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
                disabled={createDeliveryMutation.isPending || updateDeliveryMutation.isPending}
                className="bg-primary hover:bg-primary-hover"
              >
                {createDeliveryMutation.isPending || updateDeliveryMutation.isPending ? (
                  "Saving..."
                ) : (
                  delivery ? "Update Delivery" : "Create Delivery"
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
