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

// Translation texts
const translations = {
  ar: {
    title: "Networks Sea",
    subtitle: "تتبع حالة جهازك - Nsea Warranty System",
    howToTrack: "كيفية تتبع جهازك",
    step1: "أدخل رقم التسلسل المكتوب على الجهاز",
    step2: "اضغط على زر البحث",
    step3: "تابع حالة جهازك مباشرة",
    trackDevice: "تتبع جهازك",
    trackDescription: "أدخل رقم التسلسل الخاص بجهازك للاطلاع على حالته الحالية",
    serialPlaceholder: "أدخل رقم التسلسل (مثال: ABC123)",
    searching: "جاري البحث...",
    search: "بحث",
    deviceNotFound: "الجهاز غير موجود",
    deviceNotFoundDesc: "تأكد من رقم التسلسل وحاول مرة أخرى، أو تواصل معنا للمساعدة",
    tryAnother: "محاولة أخرى",
    contactUs: "اتصل بنا",
    deviceInfo: "معلومات الجهاز",
    currentStatus: "الحالة الحالية",
    timeline: "خط زمني للعملية",
    nextStep: "الخطوة التالية",
    customerInfo: "معلومات العميل",
    contactSupport: "للاستفسار أو المساعدة",
    supportEmail: "support@nsea.com.sa",
    phone: "الهاتف"
  },
  en: {
    title: "Networks Sea",
    subtitle: "Track Your Device - Nsea Warranty System",
    howToTrack: "How to Track Your Device",
    step1: "Enter the serial number written on the device",
    step2: "Click the search button",
    step3: "Follow your device status directly",
    trackDevice: "Track Your Device",
    trackDescription: "Enter your device serial number to check its current status",
    serialPlaceholder: "Enter serial number (example: ABC123)",
    searching: "Searching...",
    search: "Search",
    deviceNotFound: "Device Not Found",
    deviceNotFoundDesc: "Please check the serial number and try again, or contact us for assistance",
    tryAnother: "Try Another",
    contactUs: "Contact Us",
    deviceInfo: "Device Information",
    currentStatus: "Current Status",
    timeline: "Process Timeline",
    nextStep: "Next Step",
    customerInfo: "Customer Information",
    contactSupport: "For inquiries or assistance",
    supportEmail: "support@nsea.com.sa",
    phone: "Phone"
  }
};

export default function PublicTrackingPage() {
  const [serialNumber, setSerialNumber] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const [language, setLanguage] = useState<'ar' | 'en'>('ar');

  const t = translations[language];

  // Query for tracking by serial number - public endpoint
  const { data: trackingInfo, isLoading, error, refetch } = useQuery<TrackingInfo>({
    queryKey: ['/api/track', serialNumber],
    queryFn: async () => {
      const response = await fetch(`/api/track/${serialNumber}`);
      if (!response.ok) {
        throw new Error('Device not found');
      }
      return response.json();
    },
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
          <div className="flex justify-between items-center">
            <div className="text-center flex-1">
              <div className="flex justify-center items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                  <Globe className="w-6 h-6 text-white" />
                </div>
                <h1 className="text-3xl font-bold text-gray-900">{t.title}</h1>
              </div>
              <p className="text-gray-600">{t.subtitle}</p>
            </div>
            
            {/* Language Toggle */}
            <div className="flex bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setLanguage('ar')}
                className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                  language === 'ar' 
                    ? 'bg-white text-blue-600 shadow-sm' 
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                العربية
              </button>
              <button
                onClick={() => setLanguage('en')}
                className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                  language === 'en' 
                    ? 'bg-white text-blue-600 shadow-sm' 
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                English
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-6 space-y-8">
        {/* Instructions */}
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className={`text-blue-900 flex items-center gap-2 ${language === 'ar' ? 'text-right' : 'text-left'}`}>
              <Search className="w-5 h-5" />
              {t.howToTrack}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 text-sm ${language === 'ar' ? 'text-right' : 'text-left'}`}>
              <div className={`flex items-center gap-2 ${language === 'ar' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold">1</div>
                <span>{t.step1}</span>
              </div>
              <div className={`flex items-center gap-2 ${language === 'ar' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold">2</div>
                <span>{t.step2}</span>
              </div>
              <div className={`flex items-center gap-2 ${language === 'ar' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold">3</div>
                <span>{t.step3}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Search Form */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className={`flex items-center gap-2 ${language === 'ar' ? 'text-right' : 'text-left'}`}>
              <Search className="w-5 h-5" />
              {t.trackDevice}
            </CardTitle>
            <CardDescription className={language === 'ar' ? 'text-right' : 'text-left'}>
              {t.trackDescription}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className={`flex gap-2 ${language === 'ar' ? 'flex-row-reverse' : 'flex-row'}`}>
              <Input
                placeholder={t.serialPlaceholder}
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                className={`flex-1 text-lg ${language === 'ar' ? 'text-right' : 'text-left'}`}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                dir={language === 'ar' ? 'rtl' : 'ltr'}
              />
              <Button 
                onClick={handleSearch} 
                disabled={isLoading || !serialNumber.trim()}
                className="px-6"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    {t.searching}
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4 mr-2" />
                    {t.search}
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
                  <h3 className={`text-xl font-semibold text-red-800 mb-2 ${language === 'ar' ? 'text-right' : 'text-left'}`}>
                    {t.deviceNotFound}
                  </h3>
                  <p className={`text-red-600 mb-4 ${language === 'ar' ? 'text-right' : 'text-left'}`}>
                    {t.deviceNotFoundDesc}
                  </p>
                  
                  {/* Contact Information */}
                  <div className={`bg-white p-4 rounded-lg mb-4 ${language === 'ar' ? 'text-right' : 'text-left'}`}>
                    <h4 className="font-semibold text-gray-800 mb-2">{t.contactSupport}</h4>
                    <div className="space-y-2 text-sm text-gray-600">
                      <div className={`flex items-center gap-2 ${language === 'ar' ? 'flex-row-reverse' : 'flex-row'}`}>
                        <Phone className="w-4 h-4" />
                        <span>+966 11 123 4567</span>
                      </div>
                      <div className={`flex items-center gap-2 ${language === 'ar' ? 'flex-row-reverse' : 'flex-row'}`}>
                        <Package className="w-4 h-4" />
                        <span>{t.supportEmail}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex justify-center gap-4">
                    <Button variant="outline" onClick={() => {setSerialNumber(""); setHasSearched(false);}}>
                      {t.tryAnother}
                    </Button>
                    <Button 
                      variant="outline"
                      onClick={() => window.open(`mailto:${t.supportEmail}?subject=Device Tracking Inquiry&body=Serial Number: ${serialNumber}`, '_blank')}
                    >
                      <Phone className="w-4 h-4 mr-2" />
                      {t.contactUs}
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