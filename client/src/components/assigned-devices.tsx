import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Wrench, User, MapPin, Calendar, Link } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { toast } from '@/hooks/use-toast';

interface AssignedDevicesProps {
  className?: string;
}

// Helper functions for safe data handling
const safeArray = (value: any) => Array.isArray(value) ? value : [];
const safeString = (value: any) => value ? String(value) : '';
const safeNumber = (value: any) => value ? Number(value) : 0;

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
    queryFn: () => apiRequest('GET', '/api/devices'),
    enabled: user?.role === 'technician',
  });

  // Filter devices assigned to current technician
  const assignedDevices = useMemo(() => {
    const safeDevices = safeArray(devices);
    return safeDevices.filter((device: any) => 
      device && device.assignedTechnicianId === user?.id
    );
  }, [devices, user?.id]);

  // Status update mutation
  const updateStatusMutation = useMutation({
    mutationFn: async (update: any) => {
      return await apiRequest('PUT', `/api/devices/${update.deviceId}/status`, {
        newStatus: update.newStatus,
        notes: update.notes,
      });
    },
    onSuccess: () => {
      toast({
        title: "Status Updated",
        description: "Device status has been updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/devices"] });
      setStatusUpdate({ newStatus: "", notes: "" });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update device status",
        variant: "destructive",
      });
    },
  });

  const handleStatusUpdate = async () => {
    if (!selectedDevice || !statusUpdate.newStatus) return;

    updateStatusMutation.mutate({
      deviceId: selectedDevice.id,
      newStatus: statusUpdate.newStatus,
      notes: statusUpdate.notes,
    });
  };

  // Calculate status counts
  const statusCounts = useMemo(() => {
    const counts = {
      under_review: 0,
      repair_in_progress: 0,
      repaired_ready: 0,
      sent_to_agent: 0,
      awaiting_replacement: 0,
      replaced_ready: 0,
    };

    assignedDevices.forEach((device: any) => {
      if (device && device.status && counts.hasOwnProperty(device.status)) {
        counts[device.status as keyof typeof counts]++;
      }
    });

    return Object.entries(counts).map(([status, count]) => ({
      status,
      count,
    }));
  }, [assignedDevices]);

  const getStatusLabel = (status: string) => {
    const statusLabels = {
      under_review: "Under Review",
      repair_in_progress: "In Progress",
      repaired_ready: "Repaired",
      sent_to_agent: "Sent to Agent",
      awaiting_replacement: "Awaiting Replacement",
      replaced_ready: "Replacement Ready",
    };
    return statusLabels[status as keyof typeof statusLabels] || status;
  };

  const getStatusColor = (status: string) => {
    const statusColors = {
      under_review: "bg-blue-100 text-blue-800",
      repair_in_progress: "bg-yellow-100 text-yellow-800",
      repaired_ready: "bg-green-100 text-green-800",
      sent_to_agent: "bg-purple-100 text-purple-800",
      awaiting_replacement: "bg-orange-100 text-orange-800",
      replaced_ready: "bg-emerald-100 text-emerald-800",
    };
    return statusColors[status as keyof typeof statusColors] || "bg-gray-100 text-gray-800";
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-32">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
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
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {statusCounts.map((statusCount) => (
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
        {assignedDevices.map((device) => (
          <Card key={device.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <CardTitle className="text-lg">
                    {safeString(device.brand)} {safeString(device.model)}
                  </CardTitle>
                  <CardDescription className="text-sm">
                    S/N: {safeString(device.serialNumber)}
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
                  <span>{safeString(device.customer?.name) || "Unknown Customer"}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <span>{safeString(device.customer?.address) || "No address"}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span>
                    {device.createdAt ? new Date(device.createdAt).toLocaleDateString() : "N/A"}
                  </span>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label className="text-sm font-medium">Issue Description</Label>
                <p className="text-sm text-muted-foreground">
                  {safeString(device.issueDescription) || "No description provided"}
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
                          {safeString(selectedDevice?.brand)} {safeString(selectedDevice?.model)} 
                          (S/N: {safeString(selectedDevice?.serialNumber)})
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
                  <Link className="h-4 w-4 mr-2" />
                  View Details
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {assignedDevices.length === 0 && (
        <Card>
          <CardContent className="flex items-center justify-center h-32">
            <div className="text-center">
              <Wrench className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-muted-foreground">No devices assigned to you yet</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}