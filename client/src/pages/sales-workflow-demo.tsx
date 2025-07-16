import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  FileText, ArrowRight, ShoppingCart, Receipt, 
  CheckCircle, User, Package, DollarSign,
  Calendar, Clock, Eye
} from 'lucide-react';

export default function SalesWorkflowDemo() {
  const [currentStep, setCurrentStep] = useState(1);

  const steps = [
    {
      id: 1,
      title: "إنشاء عرض السعر",
      description: "إنشاء عرض سعر جديد للعميل",
      icon: FileText,
      color: "bg-blue-500",
      status: "active"
    },
    {
      id: 2,
      title: "مراجعة العرض",
      description: "مراجعة وإرسال العرض للعميل",
      icon: Eye,
      color: "bg-yellow-500",
      status: "pending"
    },
    {
      id: 3,
      title: "قبول العرض",
      description: "موافقة العميل على العرض",
      icon: CheckCircle,
      color: "bg-green-500",
      status: "pending"
    },
    {
      id: 4,
      title: "تحويل إلى طلب",
      description: "تحويل العرض المقبول إلى طلب",
      icon: ShoppingCart,
      color: "bg-purple-500",
      status: "pending"
    },
    {
      id: 5,
      title: "إنشاء الفاتورة",
      description: "إنشاء فاتورة من الطلب",
      icon: Receipt,
      color: "bg-orange-500",
      status: "pending"
    }
  ];

  const demoData = {
    customer: {
      name: "أحمد حسن",
      company: "شركة التقنية المتقدمة",
      email: "ahmed@techcorp.com",
      phone: "+971-50-123-4567"
    },
    quotation: {
      number: "QUO-2025-001",
      date: "2025-01-16",
      validUntil: "2025-02-15",
      items: [
        { name: "Cisco Catalyst 2960-X Switch", quantity: 2, price: 1299.99 },
        { name: "Netgear Nighthawk Router", quantity: 1, price: 299.99 }
      ],
      subtotal: 2899.97,
      tax: 145.00,
      total: 3044.97
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          دليل عملية المبيعات
        </h1>
        <p className="text-gray-600">
          من عرض السعر إلى الفاتورة النهائية
        </p>
      </div>

      {/* Progress Steps */}
      <div className="flex justify-center">
        <div className="flex items-center space-x-4 rtl:space-x-reverse">
          {steps.map((step, index) => (
            <div key={step.id} className="flex items-center">
              <div
                className={`flex items-center justify-center w-12 h-12 rounded-full ${
                  step.id <= currentStep ? step.color : 'bg-gray-300'
                } text-white cursor-pointer transition-all duration-300`}
                onClick={() => setCurrentStep(step.id)}
              >
                <step.icon className="h-6 w-6" />
              </div>
              {index < steps.length - 1 && (
                <ArrowRight className="h-5 w-5 text-gray-400 mx-2" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Step Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Current Step Info */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 rtl:space-x-reverse">
              <div className={`p-2 rounded-full ${steps[currentStep - 1].color} text-white`}>
                {(() => {
                  const Icon = steps[currentStep - 1].icon;
                  return <Icon className="h-5 w-5" />;
                })()}
              </div>
              <span>{steps[currentStep - 1].title}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">
              {steps[currentStep - 1].description}
            </p>
            
            {/* Step-specific content */}
            {currentStep === 1 && (
              <div className="space-y-4">
                <h3 className="font-semibold">الخطوات المطلوبة:</h3>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center space-x-2 rtl:space-x-reverse">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span>اختيار العميل من القائمة</span>
                  </li>
                  <li className="flex items-center space-x-2 rtl:space-x-reverse">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span>إضافة المنتجات والكميات</span>
                  </li>
                  <li className="flex items-center space-x-2 rtl:space-x-reverse">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span>تحديد شروط الدفع</span>
                  </li>
                  <li className="flex items-center space-x-2 rtl:space-x-reverse">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span>إضافة ملاحظات إضافية</span>
                  </li>
                </ul>
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-4">
                <h3 className="font-semibold">مراجعة العرض:</h3>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center space-x-2 rtl:space-x-reverse">
                    <Eye className="h-4 w-4 text-blue-500" />
                    <span>مراجعة تفاصيل العرض</span>
                  </li>
                  <li className="flex items-center space-x-2 rtl:space-x-reverse">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span>التأكد من صحة الأسعار</span>
                  </li>
                  <li className="flex items-center space-x-2 rtl:space-x-reverse">
                    <FileText className="h-4 w-4 text-orange-500" />
                    <span>إرسال العرض للعميل</span>
                  </li>
                </ul>
              </div>
            )}

            {currentStep === 3 && (
              <div className="space-y-4">
                <h3 className="font-semibold">موافقة العميل:</h3>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center space-x-2 rtl:space-x-reverse">
                    <Clock className="h-4 w-4 text-yellow-500" />
                    <span>انتظار رد العميل</span>
                  </li>
                  <li className="flex items-center space-x-2 rtl:space-x-reverse">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span>تحديث حالة العرض إلى "مقبول"</span>
                  </li>
                </ul>
              </div>
            )}

            {currentStep === 4 && (
              <div className="space-y-4">
                <h3 className="font-semibold">تحويل إلى طلب:</h3>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center space-x-2 rtl:space-x-reverse">
                    <ShoppingCart className="h-4 w-4 text-purple-500" />
                    <span>الضغط على زر "تحويل إلى طلب"</span>
                  </li>
                  <li className="flex items-center space-x-2 rtl:space-x-reverse">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span>إنشاء طلب جديد تلقائياً</span>
                  </li>
                  <li className="flex items-center space-x-2 rtl:space-x-reverse">
                    <Calendar className="h-4 w-4 text-blue-500" />
                    <span>تحديد تاريخ التسليم المتوقع</span>
                  </li>
                </ul>
              </div>
            )}

            {currentStep === 5 && (
              <div className="space-y-4">
                <h3 className="font-semibold">إنشاء الفاتورة:</h3>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center space-x-2 rtl:space-x-reverse">
                    <Receipt className="h-4 w-4 text-orange-500" />
                    <span>إنشاء فاتورة من الطلب</span>
                  </li>
                  <li className="flex items-center space-x-2 rtl:space-x-reverse">
                    <DollarSign className="h-4 w-4 text-green-500" />
                    <span>تحديد شروط الدفع</span>
                  </li>
                  <li className="flex items-center space-x-2 rtl:space-x-reverse">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span>إرسال الفاتورة للعميل</span>
                  </li>
                </ul>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Demo Data */}
        <Card>
          <CardHeader>
            <CardTitle>مثال عملي</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Customer Info */}
            <div className="p-4 bg-gray-50 rounded-lg">
              <h3 className="font-semibold mb-2 flex items-center">
                <User className="h-4 w-4 mr-2" />
                معلومات العميل
              </h3>
              <div className="space-y-1 text-sm">
                <p><strong>الاسم:</strong> {demoData.customer.name}</p>
                <p><strong>الشركة:</strong> {demoData.customer.company}</p>
                <p><strong>البريد:</strong> {demoData.customer.email}</p>
                <p><strong>الهاتف:</strong> {demoData.customer.phone}</p>
              </div>
            </div>

            {/* Quotation Info */}
            <div className="p-4 bg-blue-50 rounded-lg">
              <h3 className="font-semibold mb-2 flex items-center">
                <FileText className="h-4 w-4 mr-2" />
                تفاصيل العرض
              </h3>
              <div className="space-y-1 text-sm">
                <p><strong>رقم العرض:</strong> {demoData.quotation.number}</p>
                <p><strong>التاريخ:</strong> {demoData.quotation.date}</p>
                <p><strong>صالح حتى:</strong> {demoData.quotation.validUntil}</p>
                <Badge variant="outline" className="mt-2">
                  {currentStep >= 3 ? 'مقبول' : 'في الانتظار'}
                </Badge>
              </div>
            </div>

            {/* Items */}
            <div className="p-4 bg-green-50 rounded-lg">
              <h3 className="font-semibold mb-2 flex items-center">
                <Package className="h-4 w-4 mr-2" />
                المنتجات
              </h3>
              <div className="space-y-2">
                {demoData.quotation.items.map((item, index) => (
                  <div key={index} className="flex justify-between text-sm">
                    <span>{item.name} × {item.quantity}</span>
                    <span>${item.price.toFixed(2)}</span>
                  </div>
                ))}
                <div className="border-t pt-2 mt-2">
                  <div className="flex justify-between font-semibold">
                    <span>المجموع:</span>
                    <span>${demoData.quotation.total.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Navigation */}
            <div className="flex justify-between pt-4">
              <Button
                variant="outline"
                onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
                disabled={currentStep === 1}
              >
                السابق
              </Button>
              <Button
                onClick={() => setCurrentStep(Math.min(5, currentStep + 1))}
                disabled={currentStep === 5}
              >
                التالي
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>الإجراءات السريعة</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button className="flex items-center space-x-2 rtl:space-x-reverse">
              <FileText className="h-4 w-4" />
              <span>إنشاء عرض سعر جديد</span>
            </Button>
            <Button className="flex items-center space-x-2 rtl:space-x-reverse" variant="outline">
              <Eye className="h-4 w-4" />
              <span>عرض العروض الحالية</span>
            </Button>
            <Button className="flex items-center space-x-2 rtl:space-x-reverse" variant="outline">
              <ShoppingCart className="h-4 w-4" />
              <span>عرض الطلبات</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}