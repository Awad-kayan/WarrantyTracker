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

const ticketSchema = z.object({
  ticketNumber: z.string().min(1, "Ticket number is required"),
  deviceId: z.number().min(1, "Device is required"),
  sentDate: z.string().min(1, "Sent date is required"),
  responseDate: z.string().optional(),
  notes: z.string().optional(),
});

type TicketFormData = z.infer<typeof ticketSchema>;

interface TicketModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ticket?: any;
}

export default function TicketModal({ open, onOpenChange, ticket }: TicketModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<TicketFormData>({
    resolver: zodResolver(ticketSchema),
    defaultValues: {
      ticketNumber: ticket?.ticketNumber || "",
      deviceId: ticket?.deviceId || 0,
      sentDate: ticket?.sentDate ? new Date(ticket.sentDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      responseDate: ticket?.responseDate ? new Date(ticket.responseDate).toISOString().split('T')[0] : "",
      notes: ticket?.notes || "",
    },
  });

  const { data: devices = [] } = useQuery({
    queryKey: ["/api/devices"],
  });

  const createTicketMutation = useMutation({
    mutationFn: async (ticketData: any) => {
      const response = await apiRequest("POST", "/api/agent-tickets", ticketData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/agent-tickets"] });
      toast({
        title: "Success",
        description: "Agent ticket created successfully",
      });
      onOpenChange(false);
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create agent ticket",
        variant: "destructive",
      });
    },
  });

  const updateTicketMutation = useMutation({
    mutationFn: async (ticketData: any) => {
      const response = await apiRequest("PUT", `/api/agent-tickets/${ticket.id}`, ticketData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/agent-tickets"] });
      toast({
        title: "Success",
        description: "Agent ticket updated successfully",
      });
      onOpenChange(false);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update agent ticket",
        variant: "destructive",
      });
    },
  });

  const onSubmit = async (data: TicketFormData) => {
    const ticketData = {
      ...data,
      sentDate: new Date(data.sentDate),
      responseDate: data.responseDate ? new Date(data.responseDate) : null,
    };

    if (ticket) {
      await updateTicketMutation.mutateAsync(ticketData);
    } else {
      await createTicketMutation.mutateAsync(ticketData);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {ticket ? "Edit Agent Ticket" : "Create Agent Ticket"}
          </DialogTitle>
          <DialogDescription>
            {ticket ? "Update agent ticket information and response details." : "Create a new agent ticket to track external communications."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="ticketNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Ticket Number</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter ticket number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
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
                name="sentDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sent Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="responseDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Response Date</FormLabel>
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
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter any additional notes..."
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
                disabled={createTicketMutation.isPending || updateTicketMutation.isPending}
                className="bg-primary hover:bg-primary-hover"
              >
                {createTicketMutation.isPending || updateTicketMutation.isPending ? (
                  "Saving..."
                ) : (
                  ticket ? "Update Ticket" : "Create Ticket"
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
