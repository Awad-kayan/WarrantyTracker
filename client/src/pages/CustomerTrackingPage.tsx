import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { AlertCircle, Package, Truck, CheckCircle, Clock, Search, Phone } from "lucide-react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";

interface TrackingInfo {
  device: {
    id: number;
    serialNumber: string;
    brand: string;
    model: string;
    issueDescription: string;
    status: string;
    receivedDate: string | null;
    estimatedCompletion: string | null;
  };
  customer: {
    name: string;
    phone: string;
    email: string;
  };
  vendor: {
    name: string;
    address: string;
  } | null;
  timeline: {
    step: string;
    date: string | null;
    completed: boolean;
    description: string;
  }[];
  statusMessage: string;
  nextStep: string;
  estimatedDays: number;
}

export default function CustomerTrackingPage() {
  const [serialNumber, setSerialNumber] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [searchType, setSearchType] = useState<'serial' | 'phone'>('serial');

  // Query for tracking by serial number
  const { data: trackingInfo, isLoading: trackingLoading, error: trackingError } = useQuery<TrackingInfo>({
    queryKey: ['/api/track', serialNumber],
    enabled: !!serialNumber && searchType === 'serial',
    retry: false,
  });

  // Query for devices by phone
  const { data: customerDevices, isLoading: devicesLoading, error: devicesError } = useQuery<any[]>({
    queryKey: ['/api/track/customer', phoneNumber],
    enabled: !!phoneNumber && searchType === 'phone',
    retry: false,
  });

  const handleSearch = () => {
    // Queries will automatically run based on enabled conditions
  };

  const getStatusIcon = (status: string, completed: boolean) => {
    if (!completed) return <Clock className="w-5 h-5 text-gray-400" />;
    
    switch (status) {
      case 'استلام الجهاز':
        return <Package className="w-5 h-5 text-blue-600" />;
      case 'إرسال للمورد':
        return <Truck className="w-5 h-5 text-orange-600" />;
      case 'استلام من المورد':
        return <Package className="w-5 h-5 text-purple-600" />;
      case 'تسليم للعميل':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      default:
        return <AlertCircle className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'received_from_customer':
        return 'bg-blue-100 text-blue-800';
      case 'sent_to_vendor':
        return 'bg-orange-100 text-orange-800';
      case 'received_from_vendor':
        return 'bg-purple-100 text-purple-800';
      case 'delivered_to_customer':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const calculateProgress = (timeline: any[]) => {
    const completedSteps = timeline.filter(step => step.completed).length;
    return (completedSteps / timeline.length) * 100;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-4">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-gray-900">تتبع طلبك</h1>
          <p className="text-gray-600">تابع حالة جهازك في أي وقت</p>
        </div>

        {/* Search Card */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="w-5 h-5" />
              البحث عن الجهاز
            </CardTitle>
            <CardDescription>
              يمكنك البحث باستخدام رقم التسلسل أو رقم الهاتف
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-4">
              <Button
                variant={searchType === 'serial' ? 'default' : 'outline'}
                onClick={() => setSearchType('serial')}
                className="flex items-center gap-2"
              >
                <Package className="w-4 h-4" />
                رقم التسلسل
              </Button>
              <Button
                variant={searchType === 'phone' ? 'default' : 'outline'}
                onClick={() => setSearchType('phone')}
                className="flex items-center gap-2"
              >
                <Phone className="w-4 h-4" />
                رقم الهاتف
              </Button>
            </div>

            <div className="flex gap-2">
              {searchType === 'serial' ? (
                <Input
                  placeholder="أدخل رقم التسلسل (مثال: ABC123)"
                  value={serialNumber}
                  onChange={(e) => setSerialNumber(e.target.value)}
                  className="flex-1"
                />
              ) : (
                <Input
                  placeholder="أدخل رقم الهاتف"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="flex-1"
                />
              )}
              <Button onClick={handleSearch} disabled={trackingLoading || devicesLoading}>
                <Search className="w-4 h-4 mr-2" />
                بحث
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Results */}
        {searchType === 'serial' && serialNumber && (
          <>
            {trackingLoading && (
              <Card className="animate-pulse">
                <CardContent className="py-8">
                  <div className="space-y-4">
                    <div className="h-4 bg-gray-200 rounded w-3/4 mx-auto"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2 mx-auto"></div>
                  </div>
                </CardContent>
              </Card>
            )}

            {trackingError && (
              <Card className="border-red-200 bg-red-50">
                <CardContent className="py-8 text-center">
                  <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-red-800 mb-2">الجهاز غير موجود</h3>
                  <p className="text-red-600">تأكد من رقم التسلسل وحاول مرة أخرى</p>
                </CardContent>
              </Card>
            )}

            {trackingInfo && (
              <div className="space-y-6">
                {/* Device Info */}
                <Card className="shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span>معلومات الجهاز</span>
                      <Badge className={getStatusColor(trackingInfo.device.status)}>
                        {trackingInfo.statusMessage}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-600">الرقم التسلسلي</p>
                        <p className="font-medium">{trackingInfo.device.serialNumber}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">الماركة والموديل</p>
                        <p className="font-medium">{trackingInfo.device.brand} {trackingInfo.device.model}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">وصف المشكلة</p>
                        <p className="font-medium">{trackingInfo.device.issueDescription}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">تاريخ الاستلام</p>
                        <p className="font-medium">
                          {trackingInfo.device.receivedDate 
                            ? format(new Date(trackingInfo.device.receivedDate), 'PPP', { locale: ar })
                            : 'غير محدد'
                          }
                        </p>
                      </div>
                      {trackingInfo.device.estimatedCompletion && (
                        <div>
                          <p className="text-sm text-gray-600">التاريخ المتوقع للإنجاز</p>
                          <p className="font-medium text-green-600">
                            {format(new Date(trackingInfo.device.estimatedCompletion), 'PPP', { locale: ar })}
                          </p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Progress */}
                <Card className="shadow-lg">
                  <CardHeader>
                    <CardTitle>التقدم الحالي</CardTitle>
                    <CardDescription>{trackingInfo.nextStep}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <Progress value={calculateProgress(trackingInfo.timeline)} className="h-3" />
                      <p className="text-center text-sm text-gray-600">
                        {trackingInfo.timeline.filter(step => step.completed).length} من {trackingInfo.timeline.length} مراحل مكتملة
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Timeline */}
                <Card className="shadow-lg">
                  <CardHeader>
                    <CardTitle>مراحل العملية</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {trackingInfo.timeline.map((step, index) => (
                        <div key={index} className="flex items-start gap-4">
                          <div className={`p-2 rounded-full ${step.completed ? 'bg-green-100' : 'bg-gray-100'}`}>
                            {getStatusIcon(step.step, step.completed)}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <h4 className={`font-medium ${step.completed ? 'text-green-800' : 'text-gray-500'}`}>
                                {step.step}
                              </h4>
                              {step.date && (
                                <span className="text-sm text-gray-500">
                                  {format(new Date(step.date), 'PPP', { locale: ar })}
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-gray-600 mt-1">{step.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Customer & Vendor Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>معلومات العميل</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div>
                          <p className="text-sm text-gray-600">الاسم</p>
                          <p className="font-medium">{trackingInfo.customer.name}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">الهاتف</p>
                          <p className="font-medium">{trackingInfo.customer.phone}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {trackingInfo.vendor && (
                    <Card>
                      <CardHeader>
                        <CardTitle>معلومات المورد</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          <div>
                            <p className="text-sm text-gray-600">اسم المورد</p>
                            <p className="font-medium">{trackingInfo.vendor.name}</p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-600">العنوان</p>
                            <p className="font-medium">{trackingInfo.vendor.address}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {/* Phone Search Results */}
        {searchType === 'phone' && phoneNumber && (
          <>
            {devicesLoading && (
              <Card className="animate-pulse">
                <CardContent className="py-8">
                  <div className="space-y-4">
                    <div className="h-4 bg-gray-200 rounded w-3/4 mx-auto"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2 mx-auto"></div>
                  </div>
                </CardContent>
              </Card>
            )}

            {devicesError && (
              <Card className="border-red-200 bg-red-50">
                <CardContent className="py-8 text-center">
                  <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-red-800 mb-2">لم يتم العثور على أجهزة</h3>
                  <p className="text-red-600">تأكد من رقم الهاتف وحاول مرة أخرى</p>
                </CardContent>
              </Card>
            )}

            {customerDevices && customerDevices.length > 0 && (
              <Card className="shadow-lg">
                <CardHeader>
                  <CardTitle>أجهزتك المسجلة</CardTitle>
                  <CardDescription>تم العثور على {customerDevices.length} جهاز</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {customerDevices.map((device, index) => (
                      <div key={index} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium">{device.brand} {device.model}</h4>
                          <Badge className={getStatusColor(device.status)}>
                            {device.statusMessage}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600 mb-2">
                          الرقم التسلسلي: {device.serialNumber}
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSearchType('serial');
                            setSerialNumber(device.serialNumber);
                          }}
                        >
                          تتبع هذا الجهاز
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
}