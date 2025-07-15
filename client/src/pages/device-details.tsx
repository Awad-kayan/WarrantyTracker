import { useState } from "react";
import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/status-badge";
import { DeviceStatusDropdown } from "@/components/device-status-dropdown";
import { DeviceTimeline } from "@/components/device-timeline";
import DeviceTicketModal from "@/components/modals/device-ticket-modal";
import { ArrowLeft, Calendar, Clock, User, FileText, Truck, MessageSquare, Package, CheckCircle, AlertCircle, Mail, Phone, Edit, Plus, Ticket, FileImage, Download, Filter, Image, Eye } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";

interface DeviceDetailsProps {
  params: { id: string };
}

export default function DeviceDetails({ params }: DeviceDetailsProps) {
  const deviceId = parseInt(params.id);
  const { user } = useAuth();
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
  const [editingTicket, setEditingTicket] = useState<any>(null);
  const [alertLevelFilter, setAlertLevelFilter] = useState<string>("all");

  const { data: device, isLoading: deviceLoading } = useQuery({
    queryKey: ["/api/devices", deviceId],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/devices/${deviceId}`);
      return response;
    },
    enabled: !isNaN(deviceId) && deviceId > 0,
  });

  const { data: statusLogs = [], isLoading: logsLoading } = useQuery({
    queryKey: ["/api/devices", deviceId, "logs"],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/devices/${deviceId}/logs`);
      return response;
    },
  });

  const { data: agentTickets = [], isLoading: ticketsLoading } = useQuery({
    queryKey: ["/api/agent-tickets", { deviceId }],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/agent-tickets?deviceId=${deviceId}`);
      return response;
    },
  });

  const { data: deliveries = [], isLoading: deliveriesLoading } = useQuery({
    queryKey: ["/api/deliveries", { deviceId }],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/deliveries?deviceId=${deviceId}`);
      return response;
    },
  });

  const { data: tickets = [], isLoading: ticketsLoading } = useQuery({
    queryKey: ["/api/tickets", { deviceId }],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/tickets?deviceId=${deviceId}`);
      return response;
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
    if (!status || typeof status !== 'string') return 'Unknown';
    return status.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
  };

  // Helper function to calculate alert level based on ticket age
  const getAlertLevel = (ticket: any) => {
    const status = ticket.status?.toLowerCase();
    if (status !== "open") {
      return "Normal"; // Closed tickets are not urgent
    }
    
    const createdDate = new Date(ticket.createdAt);
    const daysSince = Math.floor((Date.now() - createdDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysSince > 7) {
      return "Overdue";
    } else if (daysSince > 3) {
      return "Warning";
    } else {
      return "Normal";
    }
  };

  const getAlertLevelBadge = (alertLevel: string) => {
    switch (alertLevel) {
      case "Overdue":
        return <Badge variant="destructive" className="bg-red-100 text-red-800">High Alert</Badge>;
      case "Warning":
        return <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-300">Medium Alert</Badge>;
      case "Normal":
        return <Badge variant="secondary" className="bg-green-100 text-green-800">Low Alert</Badge>;
      default:
        return <Badge variant="secondary">Low Alert</Badge>;
    }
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
        <div className="flex items-center gap-4">
          <DeviceStatusDropdown 
            deviceId={deviceId} 
            currentStatus={device.status} 
            disabled={!user || (user.role !== 'admin' && user.role !== 'technician')}
          />
          <Link href={`/devices/${deviceId}/edit`}>
            <Button variant="outline" size="sm">
              <Edit className="w-4 h-4 mr-2" />
              Edit
            </Button>
          </Link>
        </div>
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
                    {device.vendor && (
                      <div className="flex items-center">
                        <span className="text-sm font-medium text-gray-500 w-20">Vendor:</span>
                        <span className="text-sm text-gray-900">{device.vendor.name}</span>
                      </div>
                    )}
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
                      <div className="flex items-center">
                        <span className="text-sm text-gray-900">{device.customer?.email}</span>
                        <a href={`mailto:${device.customer?.email}`} className="ml-2 text-blue-600 hover:text-blue-800">
                          <Mail className="w-4 h-4" />
                        </a>
                      </div>
                    </div>
                    {device.customer?.phone && (
                      <div className="flex items-center">
                        <span className="text-sm font-medium text-gray-500 w-20">Phone:</span>
                        <div className="flex items-center">
                          <span className="text-sm text-gray-900">{device.customer.phone}</span>
                          <a href={`tel:${device.customer.phone}`} className="ml-2 text-blue-600 hover:text-blue-800">
                            <Phone className="w-4 h-4" />
                          </a>
                        </div>
                      </div>
                    )}
                    {device.customer?.company && (
                      <div className="flex items-center">
                        <span className="text-sm font-medium text-gray-500 w-20">Company:</span>
                        <span className="text-sm text-gray-900">{device.customer.company}</span>
                      </div>
                    )}
                    <div className="flex items-center">
                      <span className="text-sm font-medium text-gray-500 w-20">Customer ID:</span>
                      <span className="text-sm text-gray-900">#{device.customer?.id}</span>
                    </div>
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
                    {device.receivedDate ? format(new Date(device.receivedDate), "MMM d, yyyy") : 'Unknown'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Clock className="w-4 h-4 text-gray-400 mr-2" />
                    <span className="text-sm text-gray-600">Time in system</span>
                  </div>
                  <span className="text-sm font-medium">
                    {device.createdAt ? formatDistanceToNow(new Date(device.createdAt), { addSuffix: true }) : 'Unknown'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <FileText className="w-4 h-4 text-gray-400 mr-2" />
                    <span className="text-sm text-gray-600">Status changes</span>
                  </div>
                  <span className="text-sm font-medium">{device.statusHistory?.length || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <MessageSquare className="w-4 h-4 text-gray-400 mr-2" />
                    <span className="text-sm text-gray-600">Agent tickets</span>
                  </div>
                  <span className="text-sm font-medium">{agentTickets.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Truck className="w-4 h-4 text-gray-400 mr-2" />
                    <span className="text-sm text-gray-600">Deliveries</span>
                  </div>
                  <span className="text-sm font-medium">{deliveries.length}</span>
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

      {/* Status Timeline */}
      <DeviceTimeline statusLogs={statusLogs} isLoading={logsLoading} />

      {/* Tabs for detailed information */}
      <Tabs defaultValue="status-history" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="status-history">Status History</TabsTrigger>
          <TabsTrigger value="tickets">Tickets ({tickets.length})</TabsTrigger>
          <TabsTrigger value="agent-tickets">Agent Tickets ({agentTickets.length})</TabsTrigger>
          <TabsTrigger value="deliveries">Deliveries ({deliveries.length})</TabsTrigger>
          <TabsTrigger value="notes">Internal Notes</TabsTrigger>
        </TabsList>
        
        <TabsContent value="status-history" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Status History</CardTitle>
              <CardDescription>Complete timeline of status changes for this device</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-4">
                  <div className="text-gray-500">Loading status history...</div>
                </div>
              ) : !Array.isArray(device.statusHistory) || device.statusHistory.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500">No status changes recorded yet.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {Array.isArray(device.statusHistory) && device.statusHistory.slice().reverse().map((historyEntry: any, index: number) => (
                    <div key={`${historyEntry.changedAt}-${index}`} className="flex items-start space-x-4 p-4 rounded-lg border bg-gray-50">
                      <div className="flex-shrink-0">
                        <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                          <span className="text-white text-xs font-medium">{index + 1}</span>
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            {index > 0 && device.statusHistory[index - 1] && (
                              <>
                                <Badge className={getStatusColor(device.statusHistory[index - 1].status)}>
                                  {formatStatus(device.statusHistory[index - 1].status)}
                                </Badge>
                                <span className="text-gray-400">→</span>
                              </>
                            )}
                            <Badge className={getStatusColor(historyEntry.status)}>
                              {formatStatus(historyEntry.status)}
                            </Badge>
                          </div>
                          <span className="text-sm text-gray-500">
                            {format(new Date(historyEntry.changedAt), "MMM d, yyyy 'at' h:mm a")}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center space-x-4">
                          <div className="flex items-center">
                            <User className="w-4 h-4 text-gray-400 mr-1" />
                            <span className="text-sm text-gray-600">
                              {historyEntry.changedBy}
                            </span>
                          </div>
                          <span className="text-sm text-gray-400">
                            {formatDistanceToNow(new Date(historyEntry.changedAt), { addSuffix: true })}
                          </span>
                        </div>
                        {historyEntry.notes && (
                          <div className="mt-2 text-sm text-gray-700 bg-white p-2 rounded border">
                            {historyEntry.notes}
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
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Device Tickets</CardTitle>
                  <CardDescription>Internal tickets for this device</CardDescription>
                </div>
                <Button
                  onClick={() => setIsTicketModalOpen(true)}
                  size="sm"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  New Ticket
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {ticketsLoading ? (
                <div className="text-center py-4">
                  <div className="text-gray-500">Loading tickets...</div>
                </div>
              ) : tickets.length === 0 ? (
                <div className="text-center py-8">
                  <Ticket className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500 mb-2">No tickets found</p>
                  <p className="text-gray-400 text-sm">Create a new ticket to get started</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {tickets.map((ticket: any) => (
                    <div key={ticket.id} className="border rounded-lg p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                            <Ticket className="w-5 h-5 text-blue-600" />
                          </div>
                          <div>
                            <div className="font-medium text-lg">#{ticket.ticketNumber}</div>
                            <div className="text-xs text-gray-500 flex items-center">
                              <User className="w-3 h-3 mr-1" />
                              {ticket.createdBy?.firstName} {ticket.createdBy?.lastName}
                              <span className="mx-2">•</span>
                              <Calendar className="w-3 h-3 mr-1" />
                              {formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Badge 
                            variant={ticket.status === 'open' ? 'default' : 
                                   ticket.status === 'in_progress' ? 'secondary' : 
                                   ticket.status === 'resolved' ? 'outline' : 'destructive'}
                          >
                            {ticket.status.replace('_', ' ')}
                          </Badge>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingTicket(ticket);
                              setIsTicketModalOpen(true);
                            }}
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Edit
                          </Button>
                        </div>
                      </div>
                      
                      {/* Ticket Notes */}
                      {ticket.notes && (
                        <div className="mb-3">
                          <h5 className="font-medium text-gray-900 mb-2">Notes</h5>
                          <div className="bg-gray-50 p-3 rounded border">
                            <p className="text-sm text-gray-700 whitespace-pre-wrap">{ticket.notes}</p>
                          </div>
                        </div>
                      )}
                      
                      {/* File Attachment */}
                      {ticket.attachmentUrl && (
                        <div className="mb-3">
                          <h5 className="font-medium text-gray-900 mb-2">Attachment</h5>
                          <div className="bg-gray-50 p-3 rounded border">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-2">
                                {ticket.attachmentType === 'image' ? (
                                  <FileImage className="w-5 h-5 text-blue-600" />
                                ) : (
                                  <FileText className="w-5 h-5 text-red-600" />
                                )}
                                <span className="text-sm text-gray-600">
                                  {ticket.attachmentType === 'image' ? 'Image File' : 'PDF Document'}
                                </span>
                                <Badge variant="outline" className="text-xs">
                                  {ticket.attachmentType === 'image' ? 'IMG' : 'PDF'}
                                </Badge>
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  // Open attachment in new tab
                                  window.open(ticket.attachmentUrl, '_blank');
                                }}
                              >
                                <Download className="w-4 h-4 mr-1" />
                                View
                              </Button>
                            </div>
                            {ticket.attachmentType === 'image' && (
                              <div className="mt-3">
                                <img 
                                  src={ticket.attachmentUrl} 
                                  alt="Ticket attachment" 
                                  className="max-w-full h-auto rounded border max-h-48 object-contain"
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                      
                      <div className="text-xs text-gray-400 border-t pt-2">
                        Created: {format(new Date(ticket.createdAt), "MMM d, yyyy 'at' h:mm a")}
                        {ticket.updatedAt !== ticket.createdAt && (
                          <span className="ml-4">
                            Updated: {format(new Date(ticket.updatedAt), "MMM d, yyyy 'at' h:mm a")}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="agent-tickets" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Agent Tickets</CardTitle>
                  <CardDescription>Communication history with external agents</CardDescription>
                </div>
                <div className="flex items-center space-x-2">
                  <Filter className="w-4 h-4 text-gray-500" />
                  <Select value={alertLevelFilter} onValueChange={setAlertLevelFilter}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="Filter by alert level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Tickets</SelectItem>
                      <SelectItem value="Overdue">High Alert</SelectItem>
                      <SelectItem value="Warning">Medium Alert</SelectItem>
                      <SelectItem value="Normal">Low Alert</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {ticketsLoading ? (
                <div className="text-center py-4">
                  <div className="text-gray-500">Loading agent tickets...</div>
                </div>
              ) : !Array.isArray(agentTickets) || agentTickets.length === 0 ? (
                <div className="text-center py-8">
                  <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No agent tickets found for this device.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {Array.isArray(agentTickets) && agentTickets
                    .filter((ticket: any) => {
                      if (alertLevelFilter === "all") return true;
                      return getAlertLevel(ticket) === alertLevelFilter;
                    })
                    .map((ticket: any) => (
                    <div key={ticket.id} className="border rounded-lg p-4 bg-gray-50">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                            <MessageSquare className="w-5 h-5 text-blue-600" />
                          </div>
                          <div>
                            <h4 className="font-medium text-gray-900">{ticket.subject}</h4>
                            <p className="text-sm text-gray-500">
                              Ticket #{ticket.id} • {ticket.agentName}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="flex flex-col items-end space-y-1">
                            {getAlertLevelBadge(getAlertLevel(ticket))}
                            <Badge variant={ticket.priority === 'high' ? 'destructive' : ticket.priority === 'medium' ? 'default' : 'secondary'}>
                              {ticket.priority} priority
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-500 mt-2">
                            {format(new Date(ticket.createdAt), "MMM d, yyyy 'at' h:mm a")}
                          </p>
                        </div>
                      </div>
                      <div className="bg-white p-3 rounded border">
                        <p className="text-sm text-gray-700 whitespace-pre-wrap">{ticket.description}</p>
                      </div>
                      <div className="flex items-center justify-between mt-3 pt-3 border-t">
                        <div className="flex items-center space-x-4">
                          <div className="flex items-center text-sm text-gray-500">
                            <User className="w-4 h-4 mr-1" />
                            Created by {ticket.createdBy?.firstName} {ticket.createdBy?.lastName}
                          </div>
                          <div className="flex items-center text-sm text-gray-500">
                            <Clock className="w-4 h-4 mr-1" />
                            {formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}
                          </div>
                        </div>
                        {ticket.contactEmail && (
                          <div className="flex items-center text-sm text-gray-500">
                            <Mail className="w-4 h-4 mr-1" />
                            {ticket.contactEmail}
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

        <TabsContent value="deliveries" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Deliveries</CardTitle>
              <CardDescription>Delivery records and confirmations</CardDescription>
            </CardHeader>
            <CardContent>
              {deliveriesLoading ? (
                <div className="text-center py-4">
                  <div className="text-gray-500">Loading deliveries...</div>
                </div>
              ) : !Array.isArray(deliveries) || deliveries.length === 0 ? (
                <div className="text-center py-8">
                  <Truck className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No deliveries recorded for this device.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {Array.isArray(deliveries) && deliveries.map((delivery: any) => (
                    <div key={delivery.id} className="border rounded-lg p-4 bg-gray-50">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                            {delivery.deliveredAt ? (
                              <CheckCircle className="w-5 h-5 text-green-600" />
                            ) : (
                              <Truck className="w-5 h-5 text-yellow-600" />
                            )}
                          </div>
                          <div>
                            <h4 className="font-medium text-gray-900">
                              {delivery.deliveredAt ? 'Delivered' : 'In Transit'}
                            </h4>
                            <p className="text-sm text-gray-500">
                              Delivery #{delivery.id} • {delivery.deliveryMethod}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <Badge variant={delivery.deliveredAt ? 'default' : 'secondary'}>
                            {delivery.deliveredAt ? 'Completed' : 'Pending'}
                          </Badge>
                          <p className="text-sm text-gray-500 mt-1">
                            {delivery.deliveredAt ? 
                              format(new Date(delivery.deliveredAt), "MMM d, yyyy 'at' h:mm a") :
                              format(new Date(delivery.createdAt), "MMM d, yyyy 'at' h:mm a")
                            }
                          </p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                        <div className="space-y-2">
                          <h5 className="font-medium text-gray-900">Delivery Address</h5>
                          <div className="text-sm text-gray-700 bg-white p-2 rounded border">
                            {delivery.deliveryAddress}
                          </div>
                        </div>
                        {delivery.trackingNumber && (
                          <div className="space-y-2">
                            <h5 className="font-medium text-gray-900">Tracking Information</h5>
                            <div className="text-sm text-gray-700 bg-white p-2 rounded border">
                              <div className="flex items-center">
                                <Package className="w-4 h-4 mr-1" />
                                {delivery.trackingNumber}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {delivery.recipientName && (
                        <div className="bg-white p-3 rounded border mb-3">
                          <h5 className="font-medium text-gray-900 mb-2">Recipient Information</h5>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <span className="text-sm font-medium text-gray-500">Name:</span>
                              <span className="text-sm text-gray-900 ml-2">{delivery.recipientName}</span>
                            </div>
                            {delivery.recipientPhone && (
                              <div>
                                <span className="text-sm font-medium text-gray-500">Phone:</span>
                                <span className="text-sm text-gray-900 ml-2">{delivery.recipientPhone}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {delivery.notes && (
                        <div className="bg-white p-3 rounded border mb-3">
                          <h5 className="font-medium text-gray-900 mb-2">Delivery Notes</h5>
                          <p className="text-sm text-gray-700 whitespace-pre-wrap">{delivery.notes}</p>
                        </div>
                      )}

                      {delivery.signature && (
                        <div className="bg-white p-3 rounded border mb-3">
                          <h5 className="font-medium text-gray-900 mb-2">Customer Signature</h5>
                          <div className="space-y-3">
                            <div className="border rounded-lg p-2 bg-gray-50">
                              <img 
                                src={delivery.signature} 
                                alt="Customer signature" 
                                className="max-w-full h-auto rounded"
                                style={{ maxHeight: '150px' }}
                              />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                              <div>
                                <span className="font-medium text-gray-500">Delivered Date:</span>
                                <span className="text-gray-900 ml-2">
                                  {delivery.deliveredDate ? 
                                    format(new Date(delivery.deliveredDate), "MMM d, yyyy 'at' h:mm a") :
                                    "Not specified"
                                  }
                                </span>
                              </div>
                              <div>
                                <span className="font-medium text-gray-500">Delivered By:</span>
                                <span className="text-gray-900 ml-2">{delivery.deliveredBy || "Not specified"}</span>
                              </div>
                            </div>
                            <div className="flex items-center text-sm text-green-600">
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Signature verified and recorded
                            </div>
                          </div>
                        </div>
                      )}

                      {delivery.attachmentUrl && (
                        <div className="bg-white p-3 rounded border mb-3">
                          <h5 className="font-medium text-gray-900 mb-2">Delivery Attachment</h5>
                          <div className="space-y-3">
                            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border">
                              <div className="flex items-center space-x-3">
                                {delivery.attachmentType === 'pdf' ? (
                                  <FileText className="w-5 h-5 text-red-500" />
                                ) : (
                                  <Image className="w-5 h-5 text-blue-500" />
                                )}
                                <div>
                                  <p className="text-sm font-medium text-gray-900">
                                    {delivery.attachmentType === 'pdf' ? 'PDF Document' : 'Image File'}
                                  </p>
                                  <p className="text-xs text-gray-500">
                                    Delivery confirmation document
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center space-x-2">
                                {delivery.attachmentType === 'image' && (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => window.open(delivery.attachmentUrl, '_blank')}
                                  >
                                    <Eye className="w-4 h-4 mr-1" />
                                    View
                                  </Button>
                                )}
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => window.open(delivery.attachmentUrl, '_blank')}
                                >
                                  <Download className="w-4 h-4 mr-1" />
                                  Download
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-3 border-t">
                        <div className="flex items-center space-x-4">
                          <div className="flex items-center text-sm text-gray-500">
                            <User className="w-4 h-4 mr-1" />
                            Processed by {delivery.createdBy?.firstName} {delivery.createdBy?.lastName}
                          </div>
                          <div className="flex items-center text-sm text-gray-500">
                            <Clock className="w-4 h-4 mr-1" />
                            {formatDistanceToNow(new Date(delivery.createdAt), { addSuffix: true })}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notes" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Internal Notes</CardTitle>
              <CardDescription>Internal notes and observations from status changes</CardDescription>
            </CardHeader>
            <CardContent>
              {logsLoading ? (
                <div className="text-center py-4">
                  <div className="text-gray-500">Loading internal notes...</div>
                </div>
              ) : (
                <div className="space-y-4">
                  {statusLogs.filter((log: any) => log.notes).length === 0 ? (
                    <div className="text-center py-8">
                      <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-500">No internal notes recorded for this device.</p>
                    </div>
                  ) : (
                    statusLogs
                      .filter((log: any) => log.notes)
                      .map((log: any, index: number) => (
                        <div key={log.id} className="border rounded-lg p-4 bg-gray-50">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center space-x-3">
                              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                                <FileText className="w-5 h-5 text-blue-600" />
                              </div>
                              <div>
                                <h4 className="font-medium text-gray-900">
                                  Status Change: {formatStatus(log.newStatus)}
                                </h4>
                                <p className="text-sm text-gray-500">
                                  {log.technician?.firstName} {log.technician?.lastName}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-sm text-gray-500">
                                {format(new Date(log.createdAt), "MMM d, yyyy 'at' h:mm a")}
                              </p>
                              <p className="text-sm text-gray-400">
                                {formatDistanceToNow(new Date(log.createdAt), { addSuffix: true })}
                              </p>
                            </div>
                          </div>
                          <div className="bg-white p-3 rounded border">
                            <p className="text-sm text-gray-700 whitespace-pre-wrap">{log.notes}</p>
                          </div>
                        </div>
                      ))
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Device Ticket Modal */}
      <DeviceTicketModal
        open={isTicketModalOpen}
        onOpenChange={(open) => {
          setIsTicketModalOpen(open);
          if (!open) {
            setEditingTicket(null);
          }
        }}
        deviceId={deviceId}
        ticket={editingTicket}
      />
    </div>
  );
}