import { useQuery } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Truck, Calendar, User, CheckCircle, Phone, Mail, MapPin, Package, FileText } from "lucide-react";
import { format } from "date-fns";

export default function DeliveryDetails() {
  const { id } = useParams();
  const [, setLocation] = useLocation();

  const { data: delivery, isLoading } = useQuery({
    queryKey: ["/api/deliveries", id],
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[...Array(2)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-6 bg-gray-200 rounded w-3/4"></div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-full"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!delivery) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Delivery Not Found</h2>
        <p className="text-gray-600 mb-6">The delivery record you're looking for doesn't exist.</p>
        <Button onClick={() => setLocation("/deliveries")}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Deliveries
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button
            variant="ghost"
            onClick={() => setLocation("/deliveries")}
            className="p-2"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Delivery Details</h1>
            <div className="flex items-center space-x-2 mt-1">
              <span className="text-sm text-gray-500">
                ID: {delivery.id}
              </span>
              <span className="text-sm text-gray-500">•</span>
              <span className="text-sm text-gray-500">
                Delivered: {format(new Date(delivery.deliveredDate), "PPP")}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Device Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Package className="w-5 h-5 mr-2" />
              Device Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-gray-500">Device Model</p>
              <p className="text-lg font-semibold">{delivery.device?.model || 'Unknown Device'}</p>
            </div>
            
            <div>
              <p className="text-sm font-medium text-gray-500">Serial Number</p>
              <p className="text-sm text-gray-900">{delivery.device?.serialNumber || 'N/A'}</p>
            </div>
            
            <div>
              <p className="text-sm font-medium text-gray-500">Device Type</p>
              <p className="text-sm text-gray-900">{delivery.device?.deviceType || 'N/A'}</p>
            </div>
            
            {delivery.device?.issueDescription && (
              <div>
                <p className="text-sm font-medium text-gray-500">Issue Description</p>
                <p className="text-sm text-gray-900">{delivery.device.issueDescription}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Customer Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <User className="w-5 h-5 mr-2" />
              Customer Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-gray-500">Customer Name</p>
              <p className="text-lg font-semibold">{delivery.device?.customer?.name || 'Unknown Customer'}</p>
            </div>
            
            {delivery.device?.customer?.email && (
              <div className="flex items-center space-x-3">
                <Mail className="w-4 h-4 text-gray-400" />
                <div>
                  <p className="text-sm font-medium">Email</p>
                  <p className="text-sm text-gray-600">{delivery.device.customer.email}</p>
                </div>
              </div>
            )}
            
            {delivery.device?.customer?.phone && (
              <div className="flex items-center space-x-3">
                <Phone className="w-4 h-4 text-gray-400" />
                <div>
                  <p className="text-sm font-medium">Phone</p>
                  <p className="text-sm text-gray-600">{delivery.device.customer.phone}</p>
                </div>
              </div>
            )}
            
            {delivery.device?.customer?.address && (
              <div className="flex items-start space-x-3">
                <MapPin className="w-4 h-4 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-sm font-medium">Address</p>
                  <p className="text-sm text-gray-600">{delivery.device.customer.address}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Delivery Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Truck className="w-5 h-5 mr-2" />
              Delivery Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center space-x-3">
              <Calendar className="w-4 h-4 text-gray-400" />
              <div>
                <p className="text-sm font-medium">Delivery Date</p>
                <p className="text-sm text-gray-900">
                  {format(new Date(delivery.deliveredDate), "PPPP")}
                </p>
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-gray-500">Delivered By</p>
              <p className="text-sm text-gray-900">{delivery.deliveredBy}</p>
            </div>

            <div>
              <p className="text-sm font-medium text-gray-500">Collected By</p>
              <p className="text-sm text-gray-900">{delivery.collectedBy || 'Not specified'}</p>
            </div>

            <div>
              <p className="text-sm font-medium text-gray-500">Customer Signature</p>
              {delivery.customerSignature ? (
                <div className="space-y-2">
                  <Badge className="bg-green-100 text-green-800">
                    <CheckCircle className="w-3 h-3 mr-1" />
                    Signed
                  </Badge>
                  <div className="border rounded-lg p-4 bg-gray-50">
                    <img 
                      src={delivery.customerSignature} 
                      alt="Customer Signature" 
                      className="max-w-full h-auto"
                      style={{ maxHeight: '120px' }}
                    />
                  </div>
                </div>
              ) : (
                <Badge className="bg-gray-100 text-gray-800">
                  No Signature
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Additional Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <FileText className="w-5 h-5 mr-2" />
              Additional Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {delivery.notes && (
              <div>
                <p className="text-sm font-medium text-gray-500">Delivery Notes</p>
                <p className="text-sm text-gray-900">{delivery.notes}</p>
              </div>
            )}

            <div>
              <p className="text-sm font-medium text-gray-500">Recorded By</p>
              <p className="text-sm text-gray-900">
                {delivery.createdBy?.firstName} {delivery.createdBy?.lastName || ''}
              </p>
            </div>

            <div>
              <p className="text-sm font-medium text-gray-500">Record Created</p>
              <p className="text-sm text-gray-900">
                {format(new Date(delivery.createdAt), "PPP p")}
              </p>
            </div>

            {delivery.updatedAt && new Date(delivery.updatedAt).getTime() !== new Date(delivery.createdAt).getTime() && (
              <div>
                <p className="text-sm font-medium text-gray-500">Last Updated</p>
                <p className="text-sm text-gray-900">
                  {format(new Date(delivery.updatedAt), "PPP p")}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}