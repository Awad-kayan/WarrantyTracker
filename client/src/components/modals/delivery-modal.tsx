import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useRef, useEffect } from "react";
import SignatureCanvas from "react-signature-canvas";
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
import { Trash2 } from "lucide-react";

const deliverySchema = z.object({
  deviceId: z.number().min(1, "Device is required"),
  recipientName: z.string().min(1, "Recipient name is required"),
  recipientPhone: z.string().optional(),
  deliveryAddress: z.string().min(1, "Delivery address is required"),
  deliveryDate: z.string().min(1, "Delivery date is required"),
  deliveredDate: z.string().optional(),
  deliveredBy: z.string().optional(),
  signature: z.string().optional(),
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
  const signatureRef = useRef<SignatureCanvas>(null);

  const form = useForm<DeliveryFormData>({
    resolver: zodResolver(deliverySchema),
    defaultValues: {
      deviceId: delivery?.deviceId || 0,
      recipientName: delivery?.recipientName || "",
      recipientPhone: delivery?.recipientPhone || "",
      deliveryAddress: delivery?.deliveryAddress || "",
      deliveryDate: delivery?.deliveryDate ? new Date(delivery.deliveryDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      deliveredDate: delivery?.deliveredDate ? new Date(delivery.deliveredDate).toISOString().split('T')[0] : "",
      deliveredBy: delivery?.deliveredBy || "",
      signature: delivery?.signature || "",
      notes: delivery?.notes || "",
    },
  });

  // Load existing signature if editing
  const loadExistingSignature = () => {
    if (delivery?.signature && signatureRef.current) {
      const img = new Image();
      img.onload = () => {
        const canvas = signatureRef.current?.getCanvas();
        if (canvas) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0);
          }
        }
      };
      img.src = delivery.signature;
    }
  };

  const { data: devices = [] } = useQuery({
    queryKey: ["/api/devices"],
  });

  // Load existing signature when modal opens
  useEffect(() => {
    if (open && delivery?.signature) {
      setTimeout(() => loadExistingSignature(), 100);
    }
  }, [open, delivery?.signature]);

  const createDeliveryMutation = useMutation({
    mutationFn: async (deliveryData: any) => {
      const response = await apiRequest("/api/deliveries", {
        method: "POST",
        body: JSON.stringify(deliveryData),
      });
      return response;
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
      const response = await apiRequest(`/api/deliveries/${delivery.id}`, {
        method: "PUT",
        body: JSON.stringify(deliveryData),
      });
      return response;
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

  const clearSignature = () => {
    signatureRef.current?.clear();
    form.setValue("customerSignature", "");
  };

  const saveSignature = () => {
    if (signatureRef.current) {
      const signatureData = signatureRef.current.toDataURL();
      form.setValue("customerSignature", signatureData);
    }
  };

  const onSubmit = async (data: DeliveryFormData) => {
    // Get signature data before submitting
    if (signatureRef.current && !signatureRef.current.isEmpty()) {
      const signatureData = signatureRef.current.toDataURL();
      data.customerSignature = signatureData;
    }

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
              
            </div>

            {/* Customer Signature */}
            <div>
              <FormField
                control={form.control}
                name="customerSignature"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Customer Signature</FormLabel>
                    <div className="space-y-4">
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 bg-gray-50">
                        <SignatureCanvas
                          ref={signatureRef}
                          penColor="black"
                          canvasProps={{
                            width: 500,
                            height: 200,
                            className: "signature-canvas bg-white rounded border w-full",
                            style: { width: '100%', height: '200px' }
                          }}
                          onEnd={saveSignature}
                        />
                      </div>
                      <div className="flex justify-between items-center">
                        <p className="text-sm text-gray-600">
                          Please sign above to confirm delivery
                        </p>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={clearSignature}
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Clear Signature
                        </Button>
                      </div>
                      {field.value && (
                        <div className="mt-2">
                          <p className="text-sm text-green-600">✓ Signature captured</p>
                        </div>
                      )}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 gap-4">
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
