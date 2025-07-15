import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  ArrowLeft,
  Users, 
  Package, 
  Clock, 
  Wrench, 
  CheckCircle, 
  XCircle,
  Building,
  Mail,
  Phone,
  MapPin,
  Calendar,
  TrendingUp,
  Activity,
  Eye
} from "lucide-react";
import { format } from "date-fns";

// Safe helper functions
const safeArray = (arr: any): any[] => Array.isArray(arr) ? arr : [];
const safeString = (str: any): string => typeof str === 'string' ? str : '';
const safeNumber = (num: any): number => typeof num === 'number' ? num : 0;
const safeDate = (date: any): Date => date instanceof Date ? date : new Date(date);

// Status display configuration
const statusConfig = {
  "under_review": { 
    label: "Under Review", 
    color: "bg-yellow-100 text-yellow-800",
    icon: Clock
  },
  "repair_in_progress": { 
    label: "Repair In Progress", 
    color: "bg-blue-100 text-blue-800",
    icon: Wrench
  },
  "repaired_ready": { 
    label: "Repaired - Ready", 
    color: "bg-green-100 text-green-800",
    icon: CheckCircle
  },
  "sent_to_agent": { 
    label: "Sent to Agent", 
    color: "bg-purple-100 text-purple-800",
    icon: Activity
  },
  "awaiting_replacement": { 
    label: "Awaiting Replacement", 
    color: "bg-orange-100 text-orange-800",
    icon: Clock
  },
  "replaced_ready": { 
    label: "Replaced - Ready", 
    color: "bg-green-100 text-green-800",
    icon: CheckCircle
  },
  "delivered_to_customer": { 
    label: "Delivered to Customer", 
    color: "bg-gray-100 text-gray-800",
    icon: CheckCircle
  },
  "lost_or_rejected": { 
    label: "Lost or Rejected", 
    color: "bg-red-100 text-red-800",
    icon: XCircle
  }
};

export default function CustomerDetails() {
  const { id } = useParams();
  
  const { data: customer, isLoading: customerLoading } = useQuery({
    queryKey: ["/api/customers", id],
    enabled: !!id,
  });

  const { data: devices = [], isLoading: devicesLoading } = useQuery({
    queryKey: ["/api/devices"],
  });

  if (customerLoading || devicesLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="text-center py-8">
        <h2 className="text-2xl font-bold text-gray-900">Customer Not Found</h2>
        <p className="text-gray-600 mt-2">The customer you're looking for doesn't exist.</p>
        <Button 
          onClick={() => window.history.back()}
          className="mt-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Go Back
        </Button>
      </div>
    );
  }

  // Filter devices for this customer
  const customerDevices = safeArray(devices).filter(device => device.customerId === parseInt(id));

  // Calculate device metrics
  const deviceMetrics = {
    total: customerDevices.length,
    underReview: customerDevices.filter(d => d.status === "under_review").length,
    inRepair: customerDevices.filter(d => d.status === "repair_in_progress").length,
    repaired: customerDevices.filter(d => 
      d.status === "repaired_ready" || 
      d.status === "replaced_ready"
    ).length,
    delivered: customerDevices.filter(d => d.status === "delivered_to_customer").length,
    lostOrRejected: customerDevices.filter(d => d.status === "lost_or_rejected").length,
    sentToAgent: customerDevices.filter(d => d.status === "sent_to_agent").length,
    awaitingReplacement: customerDevices.filter(d => d.status === "awaiting_replacement").length,
  };

  // Calculate warranty statistics
  const warrantyStats = {
    underWarranty: customerDevices.filter(d => d.warrantyStatus === "under_warranty").length,
    expired: customerDevices.filter(d => d.warrantyStatus === "warranty_expired").length,
    extended: customerDevices.filter(d => d.warrantyStatus === "extended_warranty").length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button
            variant="outline"
            onClick={() => window.history.back()}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Customer Details</h1>
            <p className="text-gray-600">Comprehensive customer information and device history</p>
          </div>
        </div>
      </div>

      {/* Customer Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Users className="w-5 h-5 mr-2" />
            Customer Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold">{safeString(customer.name)}</h3>
                <p className="text-sm text-gray-500">Customer ID: {customer.id}</p>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center text-sm">
                  <Mail className="w-4 h-4 mr-2 text-gray-400" />
                  {safeString(customer.email)}
                </div>
                
                {customer.phone && (
                  <div className="flex items-center text-sm">
                    <Phone className="w-4 h-4 mr-2 text-gray-400" />
                    {safeString(customer.phone)}
                  </div>
                )}
                
                {customer.company && (
                  <div className="flex items-center text-sm">
                    <Building className="w-4 h-4 mr-2 text-gray-400" />
                    {safeString(customer.company)}
                  </div>
                )}
                
                {customer.address && (
                  <div className="flex items-center text-sm">
                    <MapPin className="w-4 h-4 mr-2 text-gray-400" />
                    {safeString(customer.address)}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h4 className="font-medium text-gray-900">Account Statistics</h4>
                <div className="mt-2 grid grid-cols-2 gap-4">
                  <div className="text-center p-3 bg-blue-50 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">{deviceMetrics.total}</div>
                    <div className="text-sm text-gray-600">Total Devices</div>
                  </div>
                  <div className="text-center p-3 bg-green-50 rounded-lg">
                    <div className="text-2xl font-bold text-green-600">{deviceMetrics.delivered}</div>
                    <div className="text-sm text-gray-600">Delivered</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Device Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <Link href={`/devices?status=under_review&customer=${customer.id}`}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Under Review</p>
                  <p className="text-2xl font-bold text-yellow-600">{deviceMetrics.underReview}</p>
                </div>
                <Clock className="w-8 h-8 text-yellow-600" />
              </div>
            </CardContent>
          </Link>
        </Card>

        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <Link href={`/devices?status=repair_in_progress&customer=${customer.id}`}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">In Repair</p>
                  <p className="text-2xl font-bold text-blue-600">{deviceMetrics.inRepair}</p>
                </div>
                <Wrench className="w-8 h-8 text-blue-600" />
              </div>
            </CardContent>
          </Link>
        </Card>

        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <Link href={`/devices?status=repaired_ready&customer=${customer.id}`}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Repaired</p>
                  <p className="text-2xl font-bold text-green-600">{deviceMetrics.repaired}</p>
                </div>
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
            </CardContent>
          </Link>
        </Card>

        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <Link href={`/devices?status=delivered_to_customer&customer=${customer.id}`}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Delivered</p>
                  <p className="text-2xl font-bold text-gray-600">{deviceMetrics.delivered}</p>
                </div>
                <CheckCircle className="w-8 h-8 text-gray-600" />
              </div>
            </CardContent>
          </Link>
        </Card>
      </div>

      {/* Additional Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <TrendingUp className="w-5 h-5 mr-2" />
              Device Status Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Sent to Agent</span>
                <Badge variant="secondary">{deviceMetrics.sentToAgent}</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Awaiting Replacement</span>
                <Badge variant="secondary">{deviceMetrics.awaitingReplacement}</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Lost or Rejected</span>
                <Badge variant="destructive">{deviceMetrics.lostOrRejected}</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Activity className="w-5 h-5 mr-2" />
              Warranty Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Under Warranty</span>
                <Badge className="bg-green-100 text-green-800">{warrantyStats.underWarranty}</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Warranty Expired</span>
                <Badge className="bg-red-100 text-red-800">{warrantyStats.expired}</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Extended Warranty</span>
                <Badge className="bg-blue-100 text-blue-800">{warrantyStats.extended}</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Device History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Package className="w-5 h-5 mr-2" />
            Device History ({customerDevices.length} devices)
          </CardTitle>
          <CardDescription>
            Complete list of all devices registered by this customer
          </CardDescription>
        </CardHeader>
        <CardContent>
          {customerDevices.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Package className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p>No devices registered yet</p>
              <p className="text-sm">This customer hasn't registered any devices</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Device</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Warranty</TableHead>
                  <TableHead>Received Date</TableHead>
                  <TableHead>Issue</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customerDevices.map((device) => {
                  const statusInfo = statusConfig[device.status] || statusConfig["under_review"];
                  const StatusIcon = statusInfo.icon;
                  
                  return (
                    <TableRow key={device.id}>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                            <Package className="w-4 h-4 text-blue-600" />
                          </div>
                          <div>
                            <div className="font-medium">{safeString(device.model)}</div>
                            <div className="text-sm text-gray-500">SN: {safeString(device.serialNumber)}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={statusInfo.color}>
                          <StatusIcon className="w-3 h-3 mr-1" />
                          {statusInfo.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={device.warrantyStatus === "under_warranty" ? "default" : "secondary"}>
                          {device.warrantyStatus === "under_warranty" ? "Active" : 
                           device.warrantyStatus === "warranty_expired" ? "Expired" : "Extended"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center text-sm">
                          <Calendar className="w-3 h-3 mr-1 text-gray-400" />
                          {format(safeDate(device.receivedDate), 'MMM dd, yyyy')}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="max-w-xs truncate text-sm text-gray-600">
                          {safeString(device.issueDescription)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/devices/${device.id}`}>
                            <Eye className="w-4 h-4" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}