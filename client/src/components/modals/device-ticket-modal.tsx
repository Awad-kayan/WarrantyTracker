import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
import { Upload, X, FileText, FileImage } from "lucide-react";

const ticketSchema = z.object({
  deviceId: z.number().min(1, "Device is required"),
  notes: z.string().min(1, "Notes are required"),
  status: z.enum(["open", "in_progress", "resolved", "closed"]).default("open"),
  attachmentUrl: z.string().optional(),
  attachmentType: z.enum(["pdf", "image"]).optional(),
});

type TicketFormData = z.infer<typeof ticketSchema>;

interface DeviceTicketModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deviceId: number;
  ticket?: any;
}

export default function DeviceTicketModal({ 
  open, 
  onOpenChange, 
  deviceId, 
  ticket 
}: DeviceTicketModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedFileName, setSelectedFileName] = useState<string>("");

  const form = useForm<TicketFormData>({
    resolver: zodResolver(ticketSchema),
    defaultValues: {
      deviceId: deviceId,
      notes: ticket?.notes || "",
      status: ticket?.status || "open",
      attachmentUrl: ticket?.attachmentUrl || "",
      attachmentType: ticket?.attachmentType || undefined,
    },
  });

  const createTicketMutation = useMutation({
    mutationFn: async (ticketData: TicketFormData) => {
      const response = await apiRequest("POST", "/api/tickets", ticketData);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tickets"] });
      queryClient.invalidateQueries({ queryKey: [`/api/devices/${deviceId}`] });
      toast({
        title: "Success",
        description: "Ticket created successfully",
      });
      onOpenChange(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create ticket",
        variant: "destructive",
      });
    },
  });

  const updateTicketMutation = useMutation({
    mutationFn: async (ticketData: TicketFormData) => {
      const response = await apiRequest("PUT", `/api/tickets/${ticket.id}`, ticketData);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tickets"] });
      queryClient.invalidateQueries({ queryKey: [`/api/devices/${deviceId}`] });
      toast({
        title: "Success",
        description: "Ticket updated successfully",
      });
      onOpenChange(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update ticket",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: TicketFormData) => {
    if (ticket) {
      updateTicketMutation.mutate(data);
    } else {
      createTicketMutation.mutate(data);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File Too Large",
          description: "Please select a file smaller than 10MB",
          variant: "destructive",
        });
        return;
      }

      // Validate file type
      const allowedTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg'];
      if (!allowedTypes.includes(file.type)) {
        toast({
          title: "Invalid File Type",
          description: "Please select a PDF, PNG, or JPG file",
          variant: "destructive",
        });
        return;
      }

      const fileType = file.type.startsWith('image/') ? 'image' : 'pdf';
      const fileUrl = URL.createObjectURL(file);
      
      form.setValue('attachmentUrl', fileUrl);
      form.setValue('attachmentType', fileType);
      setSelectedFileName(file.name);
      
      toast({
        title: "File Selected",
        description: `${file.name} ready for upload`,
      });
    }
  };

  const removeAttachment = () => {
    form.setValue('attachmentUrl', '');
    form.setValue('attachmentType', undefined);
    setSelectedFileName('');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {ticket ? "Edit Ticket" : "Create New Ticket"}
          </DialogTitle>
          <DialogDescription>
            {ticket ? "Update the ticket details" : "Create a new ticket for this device"}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter ticket notes..."
                      {...field}
                      rows={4}
                    />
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
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="open">Open</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                      <SelectItem value="closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-2">
              <label className="text-sm font-medium">Attachment</label>
              
              {form.watch('attachmentUrl') ? (
                <div className="flex items-center justify-between p-3 border rounded-lg bg-gray-50">
                  <div className="flex items-center space-x-2">
                    {form.watch('attachmentType') === 'image' ? (
                      <FileImage className="w-5 h-5 text-blue-600" />
                    ) : (
                      <FileText className="w-5 h-5 text-red-600" />
                    )}
                    <div className="flex flex-col">
                      <span className="text-sm text-gray-600">
                        {selectedFileName || `${form.watch('attachmentType') === 'image' ? 'Image' : 'PDF'} file`}
                      </span>
                      <span className="text-xs text-gray-400">
                        {form.watch('attachmentType') === 'image' ? 'Image File' : 'PDF Document'}
                      </span>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={removeAttachment}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              ) : (
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="file-upload"
                  />
                  <label
                    htmlFor="file-upload"
                    className="flex flex-col items-center justify-center cursor-pointer"
                  >
                    <Upload className="w-8 h-8 text-gray-400 mb-2" />
                    <span className="text-sm text-gray-600">
                      Click to upload PDF or image
                    </span>
                    <span className="text-xs text-gray-400 mt-1">
                      Max file size: 10MB
                    </span>
                  </label>
                </div>
              )}
            </div>

            <div className="flex justify-end space-x-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createTicketMutation.isPending || updateTicketMutation.isPending}
              >
                {createTicketMutation.isPending || updateTicketMutation.isPending
                  ? "Saving..."
                  : ticket
                  ? "Update Ticket"
                  : "Create Ticket"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}