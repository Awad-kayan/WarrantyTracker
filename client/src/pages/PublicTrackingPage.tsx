import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { AlertCircle, Package, Truck, CheckCircle, Clock, Search, Phone, Globe } from "lucide-react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";

// Use the same interfaces as CustomerTrackingPage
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

export default function PublicTrackingPage() {
  const [serialNumber, setSerialNumber] = useState("");
  const [hasSearched, setHasSearched] = useState(false);

  // Query for tracking by serial number - public endpoint
  const { data: trackingInfo, isLoading, error, refetch } = useQuery<TrackingInfo>({
    queryKey: ['/api/track', serialNumber],
    enabled: false, // Don't auto-run
    retry: false,
  });

  const handleSearch = async () => {
    if (!serialNumber.trim()) return;
    setHasSearched(true);
    await refetch();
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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="text-center">
            <div className="flex justify-center items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <Globe className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-3xl font-bold text-gray-900">Networks Sea</h1>
            </div>
            <p className="text-gray-600">تتبع حالة جهازك - Nsea Warranty System</p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-6 space-y-8">
        {/* Instructions */}
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="text-blue-900 flex items-center gap-2">
              <Search className="w-5 h-5" />
              كيفية تتبع جهازك
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold">1</div>
                <span>أدخل رقم التسلسل المكتوب على الجهاز</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold">2</div>
                <span>اضغط على زر البحث</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold">3</div>
                <span>تابع حالة جهازك مباشرة</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Search Form */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="w-5 h-5" />
              تتبع جهازك
            </CardTitle>
            <CardDescription>
              أدخل رقم التسلسل الخاص بجهازك للاطلاع على حالته الحالية
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="أدخل رقم التسلسل (مثال: ABC123)"
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                className="flex-1 text-lg"
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              />
              <Button 
                onClick={handleSearch} 
                disabled={isLoading || !serialNumber.trim()}
                className="px-6"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    جاري البحث...
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4 mr-2" />
                    بحث
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Results */}
        {hasSearched && (
          <>
            {error && (
              <Card className="border-red-200 bg-red-50">
                <CardContent className="py-8 text-center">
                  <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-red-800 mb-2">الجهاز غير موجود</h3>
                  <p className="text-red-600 mb-4">
                    تأكد من رقم التسلسل وحاول مرة أخرى، أو تواصل معنا للمساعدة
                  </p>
                  <div className="flex justify-center gap-4">
                    <Button variant="outline" onClick={() => setSerialNumber("")}>
                      محاولة أخرى
                    </Button>
                    <Button variant="outline">
                      <Phone className="w-4 h-4 mr-2" />
                      اتصل بنا
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {trackingInfo && (
              <div className="space-y-6">
                {/* Success Header */}
                <Card className="border-green-200 bg-green-50">
                  <CardContent className="py-6 text-center">
                    <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-3" />
                    <h3 className="text-xl font-semibold text-green-800 mb-1">تم العثور على جهازك!</h3>
                    <p className="text-green-700">{trackingInfo.statusMessage}</p>
                  </CardContent>
                </Card>

                {/* Device Info */}
                <Card className="shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <Package className="w-5 h-5" />
                        معلومات الجهاز
                      </span>
                      <Badge className={getStatusColor(trackingInfo.device.status)} variant="secondary">
                        {trackingInfo.statusMessage}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div>
                          <p className="text-sm font-medium text-gray-600">الرقم التسلسلي</p>
                          <p className="text-lg font-semibold text-gray-900">{trackingInfo.device.serialNumber}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-600">الماركة والموديل</p>
                          <p className="text-lg font-semibold text-gray-900">
                            {trackingInfo.device.brand} {trackingInfo.device.model}
                          </p>
                        </div>
                      </div>
                      <div className="space-y-4">
                        <div>
                          <p className="text-sm font-medium text-gray-600">وصف المشكلة</p>
                          <p className="text-gray-900">{trackingInfo.device.issueDescription}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-600">تاريخ الاستلام</p>
                          <p className="text-gray-900">
                            {trackingInfo.device.receivedDate 
                              ? format(new Date(trackingInfo.device.receivedDate), 'PPP', { locale: ar })
                              : 'غير محدد'
                            }
                          </p>
                        </div>
                      </div>
                    </div>
                    
                    {trackingInfo.device.estimatedCompletion && (
                      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                          <Clock className="w-5 h-5 text-blue-600" />
                          <span className="font-medium text-blue-900">التاريخ المتوقع للإنجاز</span>
                        </div>
                        <p className="text-lg font-semibold text-blue-800">
                          {format(new Date(trackingInfo.device.estimatedCompletion), 'PPP', { locale: ar })}
                        </p>
                      </div>
                    )}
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
                      <div className="flex items-center justify-between text-sm">
                        <span>مكتمل</span>
                        <span>{Math.round(calculateProgress(trackingInfo.timeline))}%</span>
                      </div>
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
                    <CardDescription>تفاصيل كل مرحلة من مراحل معالجة جهازك</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-6">
                      {trackingInfo.timeline.map((step, index) => (
                        <div key={index} className="flex items-start gap-4">
                          <div className={`p-3 rounded-full ${step.completed ? 'bg-green-100' : 'bg-gray-100'}`}>
                            {getStatusIcon(step.step, step.completed)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-2">
                              <h4 className={`font-semibold ${step.completed ? 'text-green-800' : 'text-gray-500'}`}>
                                {step.step}
                              </h4>
                              {step.date && (
                                <span className="text-sm text-gray-500 bg-gray-100 px-2 py-1 rounded">
                                  {format(new Date(step.date), 'PPP', { locale: ar })}
                                </span>
                              )}
                            </div>
                            <p className="text-gray-700 leading-relaxed">{step.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Contact Information */}
                <Card className="border-blue-200 bg-blue-50">
                  <CardHeader>
                    <CardTitle className="text-blue-900">هل تحتاج مساعدة؟</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <h4 className="font-medium text-blue-900 mb-2">اتصل بنا</h4>
                        <p className="text-blue-800">+966 XX XXX XXXX</p>
                      </div>
                      <div>
                        <h4 className="font-medium text-blue-900 mb-2">راسلنا</h4>
                        <p className="text-blue-800">support@nsea.com.sa</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </>
        )}

        {/* Footer */}
        <div className="text-center py-8 text-gray-500 text-sm">
          <p>© 2025 Networks Sea. جميع الحقوق محفوظة</p>
        </div>
      </div>
    </div>
  );
}