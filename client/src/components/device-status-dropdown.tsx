import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { StatusBadge } from "@/components/status-badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Settings, CheckCircle } from "lucide-react";

interface DeviceStatusDropdownProps {
  deviceId: number;
  currentStatus: string;
  onStatusChange?: () => void;
  disabled?: boolean;
}

const statusOptions = [
  { value: "under_review", label: "Under Review" },
  { value: "repair_in_progress", label: "Repair In Progress" },
  { value: "repaired_ready", label: "Repaired - Ready" },
  { value: "sent_to_agent", label: "Sent to Agent" },
  { value: "awaiting_replacement", label: "Awaiting Replacement" },
  { value: "replaced_ready", label: "Replaced - Ready" },
  { value: "delivered_to_customer", label: "Delivered to Customer" },
];

export function DeviceStatusDropdown({ 
  deviceId, 
  currentStatus, 
  onStatusChange, 
  disabled = false 
}: DeviceStatusDropdownProps) {
  const [selectedStatus, setSelectedStatus] = useState(currentStatus);
  const [notes, setNotes] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [pendingStatus, setPendingStatus] = useState("");
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const statusUpdateMutation = useMutation({
    mutationFn: async ({ status, notes }: { status: string; notes: string }) => {
      const response = await apiRequest("PUT", `/api/devices/${deviceId}/status`, {
        deviceId,
        newStatus: status,
        notes,
      });
      return await response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Status Updated",
        description: `Device status changed to "${statusOptions.find(s => s.value === data.status)?.label}"`,
      });
      
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ["/api/devices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/devices", deviceId] });
      queryClient.invalidateQueries({ queryKey: ["/api/devices", deviceId, "status-logs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      
      setIsDialogOpen(false);
      setIsConfirmOpen(false);
      setNotes("");
      onStatusChange?.();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update device status",
        variant: "destructive",
      });
    },
  });

  const handleStatusSelect = (value: string) => {
    if (value === currentStatus) return;
    
    setPendingStatus(value);
    setSelectedStatus(value);
    setIsDialogOpen(true);
  };

  const handleConfirmChange = () => {
    setIsDialogOpen(false);
    setIsConfirmOpen(true);
  };

  const handleFinalConfirm = () => {
    statusUpdateMutation.mutate({ 
      status: pendingStatus, 
      notes: notes || `Status changed from "${statusOptions.find(s => s.value === currentStatus)?.label}" to "${statusOptions.find(s => s.value === pendingStatus)?.label}"` 
    });
  };

  const handleCancel = () => {
    setSelectedStatus(currentStatus);
    setPendingStatus("");
    setNotes("");
    setIsDialogOpen(false);
    setIsConfirmOpen(false);
  };

  return (
    <>
      <div className="flex items-center gap-2">
        <StatusBadge status={currentStatus} />
        <Select 
          value={selectedStatus} 
          onValueChange={handleStatusSelect}
          disabled={disabled || statusUpdateMutation.isPending}
        >
          <SelectTrigger className="w-[200px]">
            <Settings className="w-4 h-4 mr-2" />
            <SelectValue placeholder="Change Status" />
          </SelectTrigger>
          <SelectContent>
            {statusOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${
                    option.value === currentStatus ? 'bg-green-500' : 'bg-gray-300'
                  }`} />
                  {option.label}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Status Change Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Change Device Status</DialogTitle>
            <DialogDescription>
              You are about to change the status from{" "}
              <span className="font-semibold">
                {statusOptions.find(s => s.value === currentStatus)?.label}
              </span>{" "}
              to{" "}
              <span className="font-semibold">
                {statusOptions.find(s => s.value === pendingStatus)?.label}
              </span>
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="notes">Notes (Optional)</Label>
              <Textarea
                id="notes"
                placeholder="Add any notes about this status change..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button onClick={handleConfirmChange}>
              Continue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog */}
      <AlertDialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Status Change</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to change the device status? This action will be logged and cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleCancel}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleFinalConfirm}
              disabled={statusUpdateMutation.isPending}
            >
              {statusUpdateMutation.isPending ? "Updating..." : "Confirm Change"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}