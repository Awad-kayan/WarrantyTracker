import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { Wrench, Eye, Calendar, User, MapPin } from "lucide-react";

interface AssignedDevicesProps {
  className?: string;
}

export function AssignedDevices({ className }: AssignedDevicesProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedDevice, setSelectedDevice] = useState<any>(null);
  const [statusUpdate, setStatusUpdate] = useState({
    newStatus: "",
    notes: "",
  });

  // Get assigned devices for technician
  const { data: devices = [], isLoading } = useQuery({
    queryKey: ["/api/devices"],
    enabled: user?.role === 'technician',
  });

  // Get device status counts
  const { data: statusCounts = [] } = useQuery({
    queryKey: ["/api/dashboard/devices-by-status"],
    enabled: user?.role === 'technician',
  });

  // Status update mutation
  const updateStatusMutation = useMutation({
    mutationFn: async (update: any) => {
      await apiRequest(`/api/devices/${update.deviceId}/status`, {
        method: "PUT",
        body: JSON.stringify({
          newStatus: update.newStatus,
          notes: update.notes,
        }),
      });
    },
    onSuccess: () => {
      toast({
        title: "Status Updated",
        description: "Device status has been updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/devices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/devices-by-status"] });
      setSelectedDevice(null);
      setStatusUpdate({ newStatus: "", notes: "" });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update device status",
        variant: "destructive",
      });
    },
  });

  const handleStatusUpdate = () => {
    if (!selectedDevice || !statusUpdate.newStatus) return;

    updateStatusMutation.mutate({
      deviceId: selectedDevice.id,
      newStatus: statusUpdate.newStatus,
      notes: statusUpdate.notes,
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "under_review":
        return "bg-yellow-100 text-yellow-800";
      case "repair_in_progress":
        return "bg-blue-100 text-blue-800";
      case "repaired_ready":
        return "bg-green-100 text-green-800";
      case "sent_to_agent":
        return "bg-purple-100 text-purple-800";
      case "awaiting_replacement":
        return "bg-orange-100 text-orange-800";
      case "replaced_ready":
        return "bg-emerald-100 text-emerald-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "under_review":
        return "Under Review";
      case "repair_in_progress":
        return "In Progress";
      case "repaired_ready":
        return "Repaired";
      case "sent_to_agent":
        return "Sent to Agent";
      case "awaiting_replacement":
        return "Awaiting Replacement";
      case "replaced_ready":
        return "Replacement Ready";
      default:
        return status;
    }
  };

  if (user?.role !== 'technician') {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">This page is only available for technicians.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">Loading assigned devices...</p>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">My Assigned Devices</h2>
          <p className="text-muted-foreground">
            Devices assigned to you for repair and maintenance
          </p>
        </div>
      </div>

      {/* Status Summary */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statusCounts.map((statusCount: any) => (
          <Card key={statusCount.status}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {getStatusLabel(statusCount.status)}
              </CardTitle>
              <Wrench className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{statusCount.count}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Devices List */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {devices.map((device: any) => (
          <Card key={device.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <CardTitle className="text-lg">{device.brand} {device.model}</CardTitle>
                  <CardDescription className="text-sm">
                    S/N: {device.serialNumber}
                  </CardDescription>
                </div>
                <Badge className={getStatusColor(device.status)} variant="secondary">
                  {getStatusLabel(device.status)}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span>{device.customer?.name || "Unknown Customer"}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <span>{device.customer?.address || "No address"}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span>
                    {new Date(device.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label className="text-sm font-medium">Issue Description</Label>
                <p className="text-sm text-muted-foreground">
                  {device.issueDescription || "No description provided"}
                </p>
              </div>

              <div className="flex gap-2">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => setSelectedDevice(device)}
                    >
                      <Wrench className="h-4 w-4 mr-2" />
                      Update Status
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle>Update Device Status</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label>Device</Label>
                        <p className="text-sm text-muted-foreground">
                          {selectedDevice?.brand} {selectedDevice?.model} (S/N: {selectedDevice?.serialNumber})
                        </p>
                      </div>

                      <div>
                        <Label htmlFor="status">New Status</Label>
                        <Select
                          value={statusUpdate.newStatus}
                          onValueChange={(value) => setStatusUpdate(prev => ({...prev, newStatus: value}))}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="under_review">Under Review</SelectItem>
                            <SelectItem value="repair_in_progress">In Progress</SelectItem>
                            <SelectItem value="repaired_ready">Repaired</SelectItem>
                            <SelectItem value="sent_to_agent">Sent to Agent</SelectItem>
                            <SelectItem value="awaiting_replacement">Awaiting Replacement</SelectItem>
                            <SelectItem value="replaced_ready">Replacement Ready</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label htmlFor="notes">Notes</Label>
                        <Textarea
                          id="notes"
                          placeholder="Add any notes about the status change..."
                          value={statusUpdate.notes}
                          onChange={(e) => setStatusUpdate(prev => ({...prev, notes: e.target.value}))}
                          rows={3}
                        />
                      </div>

                      <Button 
                        onClick={handleStatusUpdate}
                        disabled={!statusUpdate.newStatus || updateStatusMutation.isPending}
                        className="w-full"
                      >
                        {updateStatusMutation.isPending ? "Updating..." : "Update Status"}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>

                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => window.open(`/device/${device.id}`, '_blank')}
                >
                  <Eye className="h-4 w-4 mr-2" />
                  View Details
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {devices.length === 0 && (
        <div className="text-center py-8">
          <p className="text-muted-foreground">No devices assigned to you yet.</p>
        </div>
      )}
    </div>
  );
}