import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useRef, useState } from "react";
import SignatureCanvas from "react-signature-canvas";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Package, User, FileSignature, CheckCircle, X } from "lucide-react";

const deliveryConfirmationSchema = z.object({
  recipientName: z.string().min(1, "Recipient name is required"),
  recipientPhone: z.string().optional(),
  deliveryAddress: z.string().min(1, "Delivery address is required"),
  deliveredBy: z.string().min(1, "Delivered by field is required"),
  notes: z.string().optional(),
  signature: z.string().optional(),
});

type DeliveryConfirmationFormData = z.infer<typeof deliveryConfirmationSchema>;

interface DeliveryConfirmationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  device: any;
}

export default function DeliveryConfirmationModal({ open, onOpenChange, device }: DeliveryConfirmationModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const signatureRef = useRef<SignatureCanvas>(null);
  const [signatureData, setSignatureData] = useState<string>("");

  const form = useForm<DeliveryConfirmationFormData>({
    resolver: zodResolver(deliveryConfirmationSchema),
    defaultValues: {
      recipientName: device?.customer?.name || "",
      recipientPhone: device?.customer?.phone || "",
      deliveryAddress: device?.customer?.address || "",
      deliveredBy: "",
      notes: "",
      signature: "",
    },
  });

  const { data: currentUser } = useQuery({
    queryKey: ["/api/auth/user"],
  });

  const createDeliveryMutation = useMutation({
    mutationFn: async (deliveryData: any) => {
      const response = await apiRequest("POST", "/api/deliveries", deliveryData);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/deliveries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/devices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/devices", device.id] });
      toast({
        title: "Delivery Confirmed",
        description: "Delivery confirmation has been recorded successfully with customer signature.",
      });
      onOpenChange(false);
      form.reset();
      clearSignature();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to confirm delivery. Please try again.",
        variant: "destructive",
      });
    },
  });

  const clearSignature = () => {
    if (signatureRef.current) {
      signatureRef.current.clear();
      setSignatureData("");
      form.setValue("signature", "");
    }
  };

  const onSubmit = async (data: DeliveryConfirmationFormData) => {
    // Get signature data before submitting
    if (signatureRef.current && !signatureRef.current.isEmpty()) {
      const signatureDataUrl = signatureRef.current.toDataURL();
      data.signature = signatureDataUrl;
    }

    if (!data.signature) {
      toast({
        title: "Signature Required",
        description: "Please provide a customer signature to confirm delivery.",
        variant: "destructive",
      });
      return;
    }

    const deliveryData = {
      ...data,
      deviceId: device.id,
      deliveryDate: new Date(),
      deliveredDate: new Date(),
    };

    await createDeliveryMutation.mutateAsync(deliveryData);
  };

  const handleSignatureEnd = () => {
    if (signatureRef.current) {
      const signatureDataUrl = signatureRef.current.toDataURL();
      setSignatureData(signatureDataUrl);
      form.setValue("signature", signatureDataUrl);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <FileSignature className="w-5 h-5 mr-2" />
            Confirm Device Delivery
          </DialogTitle>
          <DialogDescription>
            Record delivery confirmation with customer signature for final handover.
          </DialogDescription>
        </DialogHeader>

        {/* Device Information */}
        <div className="bg-blue-50 p-4 rounded-lg mb-6">
          <h3 className="font-semibold text-blue-900 mb-2 flex items-center">
            <Package className="w-4 h-4 mr-2" />
            Device Information
          </h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-medium">Model:</span> {device?.model}
            </div>
            <div>
              <span className="font-medium">Serial:</span> {device?.serialNumber}
            </div>
            <div>
              <span className="font-medium">Customer:</span> {device?.customer?.name}
            </div>
            <div>
              <span className="font-medium">Email:</span> {device?.customer?.email}
            </div>
          </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="recipientName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Recipient Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter recipient name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="recipientPhone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Recipient Phone</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter recipient phone number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="deliveryAddress"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Delivery Address</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Enter delivery address" {...field} />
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
                    <Input placeholder="Enter who delivered the device" {...field} />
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
                  <FormLabel>Additional Notes</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Any additional notes about the delivery" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Signature Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-900 flex items-center">
                  <User className="w-4 h-4 mr-2" />
                  Customer Signature
                </h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={clearSignature}
                >
                  <X className="w-4 h-4 mr-1" />
                  Clear
                </Button>
              </div>
              
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                <SignatureCanvas
                  ref={signatureRef}
                  canvasProps={{
                    className: "w-full h-40 border rounded",
                    style: { background: 'white' }
                  }}
                  onEnd={handleSignatureEnd}
                />
                <p className="text-sm text-gray-500 mt-2 text-center">
                  Please sign above to confirm device delivery
                </p>
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={createDeliveryMutation.isPending}
                className="bg-green-600 hover:bg-green-700"
              >
                {createDeliveryMutation.isPending ? (
                  "Saving..."
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Save & Confirm Delivery
                  </>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}