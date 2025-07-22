import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  BookOpen, 
  Monitor, 
  Users, 
  Ticket, 
  Settings, 
  FileText, 
  Download,
  User,
  Shield,
  Globe,
  Image,
  HelpCircle,
  CheckCircle,
  AlertTriangle,
  Info
} from 'lucide-react';

interface UserGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  language?: 'ar' | 'en';
}

export function UserGuideModal({ isOpen, onClose, language = 'en' }: UserGuideModalProps) {
  const [selectedSection, setSelectedSection] = useState('overview');

  const isArabic = language === 'ar';

  const content = {
    ar: {
      title: 'دليل المستخدم المصور',
      subtitle: 'Nsea Warranty System',
      tabs: {
        overview: 'نظرة عامة',
        login: 'تسجيل الدخول',
        dashboard: 'لوحة التحكم',
        devices: 'إدارة الأجهزة',
        customers: 'إدارة العملاء',
        tickets: 'نظام التذاكر',
        reports: 'التقارير',
        files: 'إدارة الملفات',
        workflow: 'سير العمل الكامل'
      },
      sections: {
        overview: {
          title: 'نظرة عامة على النظام',
          description: 'نظام شامل لإدارة الأجهزة والعملاء والضمانات',
          userTypes: [
            { type: 'المشرف', role: 'Admin', desc: 'صلاحيات كاملة لإدارة النظام', icon: Shield },
            { type: 'الفني', role: 'Technician', desc: 'العمل على الأجهزة المخصصة', icon: User },
            { type: 'الدعم الفني', role: 'Support', desc: 'عرض المعلومات وإنشاء التذاكر', icon: HelpCircle }
          ]
        },
        login: {
          title: 'تسجيل الدخول للنظام',
          steps: [
            { step: 1, title: 'فتح النظام', desc: 'افتح المتصفح وادخل على رابط النظام' },
            { step: 2, title: 'أدخل البيانات', desc: 'البريد الإلكتروني وكلمة المرور' },
            { step: 3, title: 'تسجيل الدخول', desc: 'اضغط على زر "تسجيل الدخول"' }
          ],
          demoAccounts: [
            { type: 'مشرف', email: 'admin@example.com', password: 'admin123' },
            { type: 'فني', email: 'tech@example.com', password: 'tech123' },
            { type: 'دعم فني', email: 'support@example.com', password: 'support123' }
          ]
        },
        dashboard: {
          title: 'لوحة التحكم الرئيسية',
          features: [
            { name: 'إحصائيات سريعة', desc: 'عدد الأجهزة والعملاء والتذاكر' },
            { name: 'التنبيهات', desc: 'الأجهزة المتأخرة والتذاكر المعلقة' },
            { name: 'الوصول السريع', desc: 'إنشاء جهاز أو عميل جديد' },
            { name: 'النشاط الأخير', desc: 'آخر التحديثات في النظام' }
          ]
        }
      }
    },
    en: {
      title: 'Illustrated User Guide',
      subtitle: 'Warranty Management System',
      tabs: {
        overview: 'Overview',
        login: 'Login',
        dashboard: 'Dashboard',
        devices: 'Device Management',
        customers: 'Customer Management',
        tickets: 'Ticket System',
        reports: 'Reports',
        files: 'File Management'
      },
      sections: {
        overview: {
          title: 'System Overview',
          description: 'Comprehensive system for managing devices, customers, and warranties',
          userTypes: [
            { type: 'Admin', role: 'Administrator', desc: 'Full system management permissions', icon: Shield },
            { type: 'Technician', role: 'Technical Staff', desc: 'Work on assigned devices', icon: User },
            { type: 'Support', role: 'Support Staff', desc: 'View information and create tickets', icon: HelpCircle }
          ]
        },
        login: {
          title: 'System Login',
          steps: [
            { step: 1, title: 'Open System', desc: 'Launch browser and navigate to system URL' },
            { step: 2, title: 'Enter Credentials', desc: 'Email address and password' },
            { step: 3, title: 'Sign In', desc: 'Click the "Sign In" button' }
          ],
          demoAccounts: [
            { type: 'Admin', email: 'admin@example.com', password: 'admin123' },
            { type: 'Technician', email: 'tech@example.com', password: 'tech123' },
            { type: 'Support', email: 'support@example.com', password: 'support123' }
          ]
        },
        dashboard: {
          title: 'Main Dashboard',
          features: [
            { name: 'Quick Statistics', desc: 'Device count, customers, and tickets' },
            { name: 'Alerts', desc: 'Delayed devices and pending tickets' },
            { name: 'Quick Access', desc: 'Create new device or customer' },
            { name: 'Recent Activity', desc: 'Latest system updates' }
          ]
        }
      }
    }
  };

  const currentContent = content[language];

  const renderOverview = () => (
    <div className="space-y-6">
      <div className="text-center">
        <img 
          src="/attached_assets/logo.png_1752258373518.png" 
          alt="System Logo" 
          className="w-32 h-auto mx-auto mb-4"
        />
        <h3 className="text-xl font-semibold mb-2">{currentContent.sections.overview.title}</h3>
        <p className="text-muted-foreground">{currentContent.sections.overview.description}</p>
      </div>

      <div className="grid gap-4">
        <h4 className="font-medium text-lg mb-2">
          {isArabic ? 'أنواع المستخدمين' : 'User Types'}
        </h4>
        {currentContent.sections.overview.userTypes.map((user, index) => (
          <Card key={index}>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-3">
                <user.icon className="h-5 w-5 text-primary" />
                <div>
                  <CardTitle className="text-lg">{user.type}</CardTitle>
                  <CardDescription>{user.role}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{user.desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  const renderLogin = () => (
    <div className="space-y-6">
      <div className="text-center">
        <img 
          src="/attached_assets/image_1752770754348.png" 
          alt="Login Screen" 
          className="w-full max-w-md mx-auto rounded-lg border mb-4"
        />
        <h3 className="text-xl font-semibold mb-2">{currentContent.sections.login.title}</h3>
      </div>

      <div className="space-y-4">
        <h4 className="font-medium text-lg">
          {isArabic ? 'خطوات تسجيل الدخول' : 'Login Steps'}
        </h4>
        {currentContent.sections.login.steps.map((step, index) => (
          <div key={index} className="flex items-start gap-3 p-3 border rounded-lg">
            <Badge variant="outline" className="mt-0.5">{step.step}</Badge>
            <div>
              <h5 className="font-medium">{step.title}</h5>
              <p className="text-sm text-muted-foreground">{step.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-4">
        <h4 className="font-medium text-lg">
          {isArabic ? 'حسابات التجربة' : 'Demo Accounts'}
        </h4>
        <div className="grid gap-3">
          {currentContent.sections.login.demoAccounts.map((account, index) => (
            <Card key={index}>
              <CardContent className="pt-4">
                <div className="grid grid-cols-3 gap-2 text-sm">
                  <div>
                    <span className="font-medium">{isArabic ? 'النوع' : 'Type'}:</span>
                    <br />
                    {account.type}
                  </div>
                  <div>
                    <span className="font-medium">{isArabic ? 'البريد' : 'Email'}:</span>
                    <br />
                    <code className="text-xs bg-muted px-1 rounded">{account.email}</code>
                  </div>
                  <div>
                    <span className="font-medium">{isArabic ? 'كلمة المرور' : 'Password'}:</span>
                    <br />
                    <code className="text-xs bg-muted px-1 rounded">{account.password}</code>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );

  const renderDashboard = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl font-semibold mb-2">{currentContent.sections.dashboard.title}</h3>
        <p className="text-muted-foreground mb-4">
          {isArabic ? 'لوحة التحكم تحتوي على العناصر التالية:' : 'The dashboard contains the following elements:'}
        </p>
      </div>

      <div className="space-y-4">
        {currentContent.sections.dashboard.features.map((feature, index) => (
          <Card key={index}>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-500" />
                {feature.name}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{feature.desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-6">
        <h4 className="font-medium text-lg mb-3">
          {isArabic ? 'الشريط الجانبي' : 'Sidebar Navigation'}
        </h4>
        <div className="grid grid-cols-2 gap-2 text-sm">
          {[
            { icon: Monitor, label: isArabic ? 'لوحة التحكم' : 'Dashboard' },
            { icon: Monitor, label: isArabic ? 'الأجهزة' : 'Devices' },
            { icon: Users, label: isArabic ? 'العملاء' : 'Customers' },
            { icon: Ticket, label: isArabic ? 'التذاكر' : 'Tickets' },
            { icon: FileText, label: isArabic ? 'التقارير' : 'Reports' },
            { icon: Settings, label: isArabic ? 'الإعدادات' : 'Settings' }
          ].map((item, index) => (
            <div key={index} className="flex items-center gap-2 p-2 border rounded">
              <item.icon className="h-4 w-4" />
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderDevices = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl font-semibold mb-2">
          {isArabic ? 'إدارة الأجهزة' : 'Device Management'}
        </h3>
        <p className="text-muted-foreground mb-4">
          {isArabic ? 'كيفية إضافة وإدارة الأجهزة في النظام' : 'How to add and manage devices in the system'}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="h-5 w-5 text-blue-500" />
            {isArabic ? 'حالات الجهاز' : 'Device Status'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3">
            {[
              { status: '🔍', ar: 'تحت المراجعة', en: 'Under Review', desc_ar: 'الجهاز قيد الفحص', desc_en: 'Device being inspected' },
              { status: '🔧', ar: 'قيد الإصلاح', en: 'Repair In Progress', desc_ar: 'يتم إصلاحه داخلياً', desc_en: 'Being repaired internally' },
              { status: '✅', ar: 'جاهز للتسليم', en: 'Repaired - Ready', desc_ar: 'جاهز للتسليم', desc_en: 'Ready for delivery' },
              { status: '📤', ar: 'مع المورد', en: 'Sent to Agent', desc_ar: 'عند المورد', desc_en: 'With vendor' },
              { status: '⏳', ar: 'في انتظار القطع', en: 'Awaiting Parts', desc_ar: 'في انتظار القطع', desc_en: 'Waiting for parts' },
              { status: '🔄', ar: 'في انتظار البديل', en: 'Awaiting Replacement', desc_ar: 'يحتاج استبدال', desc_en: 'Needs replacement' }
            ].map((item, index) => (
              <div key={index} className="flex items-center gap-3 p-2 border rounded">
                <span className="text-lg">{item.status}</span>
                <div>
                  <div className="font-medium">{isArabic ? item.ar : item.en}</div>
                  <div className="text-xs text-muted-foreground">{isArabic ? item.desc_ar : item.desc_en}</div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderFileManagement = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl font-semibold mb-2">
          {isArabic ? 'إدارة الملفات' : 'File Management'}
        </h3>
        <p className="text-muted-foreground mb-4">
          {isArabic ? 'نظام إدارة الملفات والمرفقات' : 'File and attachment management system'}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Image className="h-5 w-5 text-green-500" />
            {isArabic ? 'أنواع الملفات المدعومة' : 'Supported File Types'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            <div>
              <h5 className="font-medium mb-2">{isArabic ? 'الصور' : 'Images'}</h5>
              <div className="flex flex-wrap gap-2">
                {['.jpg', '.jpeg', '.png', '.gif', '.bmp'].map((ext) => (
                  <Badge key={ext} variant="secondary">{ext}</Badge>
                ))}
              </div>
            </div>
            <div>
              <h5 className="font-medium mb-2">{isArabic ? 'المستندات' : 'Documents'}</h5>
              <div className="flex flex-wrap gap-2">
                {['.pdf', '.doc', '.docx', '.txt'].map((ext) => (
                  <Badge key={ext} variant="secondary">{ext}</Badge>
                ))}
              </div>
            </div>
            <div>
              <h5 className="font-medium mb-2">{isArabic ? 'جداول البيانات' : 'Spreadsheets'}</h5>
              <div className="flex flex-wrap gap-2">
                {['.xls', '.xlsx', '.csv'].map((ext) => (
                  <Badge key={ext} variant="secondary">{ext}</Badge>
                ))}
              </div>
            </div>
            <div>
              <h5 className="font-medium mb-2">{isArabic ? 'الملفات المضغوطة' : 'Archives'}</h5>
              <div className="flex flex-wrap gap-2">
                {['.zip', '.rar', '.7z'].map((ext) => (
                  <Badge key={ext} variant="secondary">{ext}</Badge>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-4 p-3 bg-muted rounded-lg">
            <div className="flex items-center gap-2 text-sm">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              <span className="font-medium">
                {isArabic ? 'الحد الأقصى للحجم:' : 'Maximum Size:'}
              </span>
              <span>10 MB {isArabic ? 'لكل ملف' : 'per file'}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="h-5 w-5 text-blue-500" />
            {isArabic ? 'تصدير البيانات' : 'Data Export'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center mb-4">
            <img 
              src="/attached_assets/image_1752766307264.png" 
              alt="Export Reports" 
              className="w-full max-w-xs mx-auto rounded-lg border"
            />
          </div>
          <div className="space-y-3">
            {[
              { format: 'Excel (.xlsx)', desc: isArabic ? 'تقارير مفصلة' : 'Detailed reports' },
              { format: 'PDF', desc: isArabic ? 'فواتير وشهادات' : 'Invoices and certificates' },
              { format: 'CSV', desc: isArabic ? 'بيانات خام للتحليل' : 'Raw data for analysis' }
            ].map((item, index) => (
              <div key={index} className="flex justify-between items-center p-2 border rounded">
                <span className="font-medium">{item.format}</span>
                <span className="text-sm text-muted-foreground">{item.desc}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderWorkflow = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl font-semibold mb-2">سير العمل الكامل</h3>
        <p className="text-muted-foreground mb-4">
          دليل شامل من استلام الجهاز من العميل حتى إرجاعه
        </p>
      </div>

      <div className="space-y-4">
        {[
          {
            step: 1,
            title: 'استلام الجهاز من العميل',
            items: [
              'إضافة عميل جديد إذا لم يكن موجود',
              'تسجيل الجهاز مع جميع التفاصيل',
              'إدخال وصف المشكلة',
              'تحديد المورد والفني المسؤول',
              'إضافة ملاحظات أولية وصور'
            ]
          },
          {
            step: 2,
            title: 'فحص الجهاز وتشخيص المشكلة',
            items: [
              'تحديث حالة الجهاز إلى "قيد المراجعة"',
              'فحص شامل للجهاز',
              'توثيق نتائج الفحص',
              'تحديد الأجزاء المطلوبة',
              'تقدير مدة الإصلاح'
            ]
          },
          {
            step: 3,
            title: 'التواصل مع المورد',
            items: [
              'إنشاء تذكرة للمورد',
              'تحديد الأولوية والموضوع',
              'إرفاق الملفات والصور',
              'متابعة ردود المورد',
              'تسجيل جميع المراسلات'
            ]
          },
          {
            step: 4,
            title: 'عملية الإصلاح',
            items: [
              'إصلاح داخلي أو طلب قطع غيار',
              'تحديث الحالة حسب نوع الإصلاح',
              'توثيق خطوات الإصلاح',
              'طلب استبدال إذا لزم الأمر',
              'متابعة مع المورد للقطع'
            ]
          },
          {
            step: 5,
            title: 'اختبار الجهاز',
            items: [
              'فحص شامل بعد الإصلاح',
              'اختبار جميع الوظائف',
              'توثيق نتائج الاختبار',
              'تحديث الحالة إلى "جاهز"',
              'إضافة ملاحظات للعميل'
            ]
          },
          {
            step: 6,
            title: 'إشعار العميل',
            items: [
              'إشعار تلقائي عند الجاهزية',
              'إشعار يدوي إضافي',
              'الاتصال الهاتفي بالعميل',
              'تنسيق موعد الاستلام',
              'إرسال تفاصيل الإصلاح'
            ]
          },
          {
            step: 7,
            title: 'تسليم الجهاز للعميل',
            items: [
              'تسجيل بيانات التسليم',
              'الحصول على توقيع العميل',
              'تحديث الحالة إلى "تم التسليم"',
              'أرشفة الجهاز',
              'طباعة إيصال التسليم'
            ]
          }
        ].map((workflow, index) => (
          <Card key={index} className="border-r-4 border-r-blue-500">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-3">
                <div className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center font-bold text-sm">
                  {workflow.step}
                </div>
                {workflow.title}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {workflow.items.map((item, itemIndex) => (
                  <li key={itemIndex} className="flex items-start gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                    <span className="text-sm">{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="bg-blue-50 border-blue-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-blue-700">
            <Info className="h-5 w-5" />
            ملاحظات مهمة
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500 mt-0.5" />
              <span>يجب توثيق جميع الخطوات في النظام لضمان المتابعة الصحيحة</span>
            </div>
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500 mt-0.5" />
              <span>التذاكر تصنف تلقائياً حسب العمر: عادي (أخضر), تحذير (أصفر), متأخر (أحمر)</span>
            </div>
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500 mt-0.5" />
              <span>النظام يرسل إشعارات تلقائية للإدارة عند الأجهزة المتأخرة (+10 أيام عمل)</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderContent = () => {
    switch (selectedSection) {
      case 'overview':
        return renderOverview();
      case 'login':
        return renderLogin();
      case 'dashboard':
        return renderDashboard();
      case 'devices':
        return renderDevices();
      case 'files':
        return renderFileManagement();
      case 'workflow':
        return renderWorkflow();
      default:
        return renderOverview();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className={`max-w-4xl max-h-[90vh] ${isArabic ? 'rtl' : 'ltr'}`}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            {currentContent.title}
          </DialogTitle>
          <p className="text-muted-foreground">{currentContent.subtitle}</p>
        </DialogHeader>

        <Tabs value={selectedSection} onValueChange={setSelectedSection} className="flex-1">
          <TabsList className="grid w-full grid-cols-6 mb-4">
            {Object.entries(currentContent.tabs).slice(0, 6).map(([key, label]) => (
              <TabsTrigger key={key} value={key} className="text-xs">
                {label}
              </TabsTrigger>
            ))}
          </TabsList>

          <ScrollArea className="h-[60vh] pr-4">
            <TabsContent value={selectedSection} className="mt-0">
              {renderContent()}
            </TabsContent>
          </ScrollArea>
        </Tabs>

        <div className="flex justify-between items-center pt-4 border-t">
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedSection(language === 'ar' ? 'files' : 'overview')}
            >
              <Globe className="h-4 w-4 mr-1" />
              {language === 'ar' ? 'English' : 'العربية'}
            </Button>
          </div>
          <Button onClick={onClose}>
            {isArabic ? 'إغلاق' : 'Close'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}