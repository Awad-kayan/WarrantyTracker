import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useRef, useEffect, useState } from "react";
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
  FormDescription,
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
import { Trash2, Upload, FileText, Image, X } from "lucide-react";

const deliverySchema = z.object({
  deviceId: z.number().min(1, "Device is required"),
  recipientName: z.string().min(1, "Recipient name is required"),
  recipientPhone: z.string().optional(),
  deliveryAddress: z.string().min(1, "Delivery address is required"),
  deliveryDate: z.string().min(1, "Delivery date is required"),
  deliveredDate: z.string().optional(),
  deliveredBy: z.string().optional(),
  signature: z.string().optional(),
  attachmentUrl: z.string().optional(),
  attachmentType: z.string().optional(),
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
  const [uploading, setUploading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<{ url: string; type: string; originalName: string } | null>(null);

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
      attachmentUrl: delivery?.attachmentUrl || "",
      attachmentType: delivery?.attachmentType || "",
      notes: delivery?.notes || "",
    },
  });

  // Load existing signature if editing
  const loadExistingSignature = () => {
    if (delivery?.signature && signatureRef.current) {
      const img = new globalThis.Image();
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
    if (open && delivery?.attachmentUrl) {
      setUploadedFile({
        url: delivery.attachmentUrl,
        type: delivery.attachmentType || "pdf",
        originalName: delivery.attachmentUrl.split('/').pop() || "attachment"
      });
    }
  }, [open, delivery?.signature, delivery?.attachmentUrl]);

  const createDeliveryMutation = useMutation({
    mutationFn: async (deliveryData: any) => {
      const response = await apiRequest("POST", "/api/deliveries", deliveryData);
      return await response.json();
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
      return await response.json();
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
    form.setValue("signature", "");
  };

  const saveSignature = () => {
    if (signatureRef.current) {
      const signatureData = signatureRef.current.toDataURL();
      form.setValue("signature", signatureData);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedTypes.includes(file.type)) {
      toast({
        title: "Invalid file type",
        description: "Please select a PDF, JPG, or PNG file.",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please select a file smaller than 5MB.",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await apiRequest("POST", "/api/upload", formData);
      const result = await response.json();
      
      setUploadedFile({
        url: result.url,
        type: result.type,
        originalName: result.originalName
      });
      
      form.setValue("attachmentUrl", result.url);
      form.setValue("attachmentType", result.type);
      
      toast({
        title: "File uploaded successfully",
        description: `${result.originalName} has been uploaded.`,
      });
    } catch (error) {
      toast({
        title: "Upload failed",
        description: "Failed to upload file. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const removeFile = () => {
    setUploadedFile(null);
    form.setValue("attachmentUrl", "");
    form.setValue("attachmentType", "");
  };

  const onSubmit = async (data: DeliveryFormData) => {
    // Get signature data before submitting
    if (signatureRef.current && !signatureRef.current.isEmpty()) {
      const signatureData = signatureRef.current.toDataURL();
      data.signature = signatureData;
    }

    const deliveryData = {
      ...data,
      deliveryDate: new Date(data.deliveryDate),
      deliveredDate: data.deliveredDate ? new Date(data.deliveredDate) : null,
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

        {Array.isArray(devices) && devices.length === 0 && !delivery && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
            <div className="flex items-center">
              <div className="text-yellow-800">
                <p className="font-medium">No Devices Available</p>
                <p className="text-sm">You need to register devices first before creating delivery records.</p>
              </div>
            </div>
          </div>
        )}

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="deviceId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Device</FormLabel>
                    <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value ? field.value.toString() : undefined}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select device" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Array.isArray(devices) && devices.length > 0 ? (
                          devices.map((device: any) => (
                            <SelectItem key={device.id} value={device.id.toString()}>
                              {device.model} - {device.serialNumber}
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value="no-devices" disabled>
                            No devices available - Add devices first
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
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
              
              <FormField
                control={form.control}
                name="deliveryAddress"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Delivery Address</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter delivery address" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="deliveryDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Delivery Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="deliveredDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Delivered Date (Optional)</FormLabel>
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
                name="signature"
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

            {/* File Upload */}
            <div>
              <FormItem>
                <FormLabel>Delivery Attachment (Optional)</FormLabel>
                <FormDescription>
                  Upload a delivery confirmation, signed receipt, or supplier response (PDF, JPG, PNG - max 5MB)
                </FormDescription>
                <div className="space-y-4">
                  {!uploadedFile ? (
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                      <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-sm text-gray-600 mb-2">
                        Click to select a file or drag and drop
                      </p>
                      <p className="text-xs text-gray-500">
                        PDF, JPG, PNG (max 5MB)
                      </p>
                      <Input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={handleFileUpload}
                        disabled={uploading}
                        className="mt-2"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border">
                      <div className="flex items-center space-x-3">
                        {uploadedFile.type === 'pdf' ? (
                          <FileText className="w-5 h-5 text-red-500" />
                        ) : (
                          <Image className="w-5 h-5 text-blue-500" />
                        )}
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {uploadedFile.originalName}
                          </p>
                          <p className="text-xs text-gray-500">
                            {uploadedFile.type === 'pdf' ? 'PDF Document' : 'Image File'}
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={removeFile}
                        className="text-red-500 hover:text-red-700"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                  {uploading && (
                    <div className="text-center py-2">
                      <p className="text-sm text-gray-600">Uploading file...</p>
                    </div>
                  )}
                </div>
              </FormItem>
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
