import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusBadge } from "@/components/status-badge";
import { ArrowLeft, Calendar, Clock, User, FileText, Truck, MessageSquare } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { Link } from "wouter";

export default function DeviceDetails() {
  const { id } = useParams<{ id: string }>();
  const deviceId = parseInt(id || "0");

  const { data: device, isLoading: deviceLoading } = useQuery({
    queryKey: ["/api/devices", deviceId],
    queryFn: async () => {
      const response = await fetch(`/api/devices/${deviceId}`);
      if (!response.ok) throw new Error("Failed to fetch device");
      return response.json();
    },
  });

  const { data: statusLogs = [], isLoading: logsLoading } = useQuery({
    queryKey: ["/api/devices", deviceId, "status-logs"],
    queryFn: async () => {
      const response = await fetch(`/api/devices/${deviceId}/status-logs`);
      if (!response.ok) throw new Error("Failed to fetch status logs");
      return response.json();
    },
  });

  if (deviceLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-gray-500">Loading device details...</div>
      </div>
    );
  }

  if (!device) {
    return (
      <div className="text-center py-8">
        <h2 className="text-2xl font-semibold text-gray-900">Device Not Found</h2>
        <p className="text-gray-500 mt-2">The device you're looking for doesn't exist.</p>
        <Link href="/devices">
          <Button className="mt-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Devices
          </Button>
        </Link>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "under_review":
        return "bg-blue-100 text-blue-800";
      case "repair_in_progress":
        return "bg-yellow-100 text-yellow-800";
      case "repaired_ready":
        return "bg-green-100 text-green-800";
      case "sent_to_agent":
        return "bg-purple-100 text-purple-800";
      case "awaiting_replacement":
        return "bg-orange-100 text-orange-800";
      case "replaced_ready":
        return "bg-emerald-100 text-emerald-800";
      case "delivered_to_customer":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const formatStatus = (status: string) => {
    return status.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link href="/devices">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Devices
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">{device.model}</h1>
            <p className="text-gray-500">Serial: {device.serialNumber}</p>
          </div>
        </div>
        <StatusBadge status={device.status} />
      </div>

      {/* Device Information */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Device Information</CardTitle>
              <CardDescription>Details about the device and its current status</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-medium text-gray-900 mb-3">Device Details</h4>
                  <div className="space-y-2">
                    <div className="flex items-center">
                      <span className="text-sm font-medium text-gray-500 w-20">Model:</span>
                      <span className="text-sm text-gray-900">{device.model}</span>
                    </div>
                    <div className="flex items-center">
                      <span className="text-sm font-medium text-gray-500 w-20">Serial:</span>
                      <span className="text-sm text-gray-900">{device.serialNumber}</span>
                    </div>
                    <div className="flex items-center">
                      <span className="text-sm font-medium text-gray-500 w-20">Status:</span>
                      <Badge className={getStatusColor(device.status)}>
                        {formatStatus(device.status)}
                      </Badge>
                    </div>
                    <div className="flex items-center">
                      <span className="text-sm font-medium text-gray-500 w-20">Warranty:</span>
                      <Badge variant="outline">
                        {formatStatus(device.warrantyStatus)}
                      </Badge>
                    </div>
                  </div>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900 mb-3">Customer Information</h4>
                  <div className="space-y-2">
                    <div className="flex items-center">
                      <span className="text-sm font-medium text-gray-500 w-20">Name:</span>
                      <span className="text-sm text-gray-900">{device.customer?.name}</span>
                    </div>
                    <div className="flex items-center">
                      <span className="text-sm font-medium text-gray-500 w-20">Email:</span>
                      <span className="text-sm text-gray-900">{device.customer?.email}</span>
                    </div>
                    {device.customer?.phone && (
                      <div className="flex items-center">
                        <span className="text-sm font-medium text-gray-500 w-20">Phone:</span>
                        <span className="text-sm text-gray-900">{device.customer.phone}</span>
                      </div>
                    )}
                    {device.customer?.company && (
                      <div className="flex items-center">
                        <span className="text-sm font-medium text-gray-500 w-20">Company:</span>
                        <span className="text-sm text-gray-900">{device.customer.company}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader>
              <CardTitle>Quick Stats</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Calendar className="w-4 h-4 text-gray-400 mr-2" />
                    <span className="text-sm text-gray-600">Received</span>
                  </div>
                  <span className="text-sm font-medium">
                    {format(new Date(device.receivedDate), "MMM d, yyyy")}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Clock className="w-4 h-4 text-gray-400 mr-2" />
                    <span className="text-sm text-gray-600">Time in system</span>
                  </div>
                  <span className="text-sm font-medium">
                    {formatDistanceToNow(new Date(device.createdAt), { addSuffix: true })}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <FileText className="w-4 h-4 text-gray-400 mr-2" />
                    <span className="text-sm text-gray-600">Status changes</span>
                  </div>
                  <span className="text-sm font-medium">{statusLogs.length}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Issue Description */}
      <Card>
        <CardHeader>
          <CardTitle>Issue Description</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-700 whitespace-pre-wrap">{device.issueDescription}</p>
        </CardContent>
      </Card>

      {/* Tabs for detailed information */}
      <Tabs defaultValue="status-history" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="status-history">Status History</TabsTrigger>
          <TabsTrigger value="tickets">Agent Tickets</TabsTrigger>
          <TabsTrigger value="deliveries">Deliveries</TabsTrigger>
        </TabsList>
        
        <TabsContent value="status-history" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Status History</CardTitle>
              <CardDescription>Complete timeline of status changes for this device</CardDescription>
            </CardHeader>
            <CardContent>
              {logsLoading ? (
                <div className="text-center py-4">
                  <div className="text-gray-500">Loading status history...</div>
                </div>
              ) : statusLogs.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500">No status changes recorded yet.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {statusLogs.map((log: any, index: number) => (
                    <div key={log.id} className="flex items-start space-x-4 p-4 rounded-lg border bg-gray-50">
                      <div className="flex-shrink-0">
                        <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                          <span className="text-white text-xs font-medium">{index + 1}</span>
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            {log.oldStatus && (
                              <>
                                <Badge className={getStatusColor(log.oldStatus)}>
                                  {formatStatus(log.oldStatus)}
                                </Badge>
                                <span className="text-gray-400">→</span>
                              </>
                            )}
                            <Badge className={getStatusColor(log.newStatus)}>
                              {formatStatus(log.newStatus)}
                            </Badge>
                          </div>
                          <span className="text-sm text-gray-500">
                            {format(new Date(log.createdAt), "MMM d, yyyy 'at' h:mm a")}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center space-x-4">
                          <div className="flex items-center">
                            <User className="w-4 h-4 text-gray-400 mr-1" />
                            <span className="text-sm text-gray-600">
                              {log.technician?.firstName} {log.technician?.lastName}
                            </span>
                          </div>
                          <span className="text-sm text-gray-400">
                            {formatDistanceToNow(new Date(log.createdAt), { addSuffix: true })}
                          </span>
                        </div>
                        {log.notes && (
                          <div className="mt-2 text-sm text-gray-700 bg-white p-2 rounded border">
                            {log.notes}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tickets" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Agent Tickets</CardTitle>
              <CardDescription>Communication history with external agents</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No agent tickets found for this device.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="deliveries" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Deliveries</CardTitle>
              <CardDescription>Delivery records and confirmations</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <Truck className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No deliveries recorded for this device.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}