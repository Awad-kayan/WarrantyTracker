import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { 
  Trash2, 
  AlertTriangle, 
  CheckCircle, 
  Users, 
  Laptop, 
  Building2,
  Ticket,
  Truck,
  Shield,
  Database,
  RefreshCw,
  Download,
  Package
} from "lucide-react";

interface CleanupStats {
  users: number;
  devices: number;
  customers: number;
  vendors: number;
  tickets: number;
  deliveries: number;
  demoUsers: number;
}

export default function DataCleanup() {
  const { toast } = useToast();
  const [isCleanupModalOpen, setIsCleanupModalOpen] = useState(false);
  const [cleanupOptions, setCleanupOptions] = useState({
    users: true,
    devices: false,
    customers: false,
    vendors: false,
    tickets: false,
    deliveries: false,
  });

  // Get current data statistics
  const { data: stats, isLoading: statsLoading, refetch } = useQuery<CleanupStats>({
    queryKey: ["/api/admin/cleanup-stats"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/admin/cleanup-stats");
      return response.json();
    },
  });

  // Cleanup mutation
  const cleanupMutation = useMutation({
    mutationFn: async (options: typeof cleanupOptions) => {
      const response = await apiRequest("POST", "/api/admin/cleanup-demo-data", options);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "فشل في تنظيف البيانات");
      }
      return response.json();
    },
    onSuccess: (data) => {
      console.log("Cleanup response:", data);
      if (data.success === false) {
        toast({
          title: "تنظيف البيانات مكتمل مع أخطاء",
          description: `تم حذف ${data.deletedCount} عنصر. ${data.errors?.length || 0} أخطاء`,
          variant: "destructive",
        });
        
        // Log errors for debugging
        if (data.errors && data.errors.length > 0) {
          console.error("Cleanup errors:", data.errors);
        }
      } else {
        const message = data.deletedCount === 0 
          ? "لا توجد بيانات تجريبية للحذف" 
          : `تم حذف ${data.deletedCount} عنصر من البيانات التجريبية`;
        
        toast({
          title: "تم تنظيف البيانات بنجاح",
          description: message,
        });
      }
      refetch();
      setIsCleanupModalOpen(false);
    },
    onError: (error: Error) => {
      console.error("Cleanup error:", error);
      toast({
        title: "خطأ في تنظيف البيانات",
        description: error.message || "فشل في تنظيف البيانات",
        variant: "destructive",
      });
    },
  });

  const handleCleanup = () => {
    if (window.confirm("هل أنت متأكد من حذف البيانات التجريبية؟ هذا الإجراء لا يمكن التراجع عنه.")) {
      cleanupMutation.mutate(cleanupOptions);
    }
  };

  // System export function
  const handleSystemExport = () => {
    // Create a temporary link to trigger download
    const link = document.createElement('a');
    link.href = '/api/admin/export-system';
    link.download = `warranty-system-export-${new Date().toISOString().split('T')[0]}.zip`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast({
      title: "تم بدء تصدير النظام",
      description: "سيتم تنزيل النظام كملف ZIP خلال لحظات",
    });
  };

  const getDemoUsersList = () => {
    const demoEmails = [
      'admin@demo.com',
      'test@example.com', 
      'tech@example.com',
      'support@example.com',
      'gjj@gmail.com',
      'GFD@gmail.com',
      'technician@test.com',
      'newuser@test.com'
    ];
    return demoEmails;
  };

  if (statsLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">تنظيف البيانات التجريبية</h1>
          <p className="text-gray-600">إزالة البيانات التجريبية والوهمية من النظام</p>
        </div>
        
        <div className="flex gap-2">
          <Button 
            onClick={handleSystemExport}
            variant="outline"
            className="border-green-600 text-green-600 hover:bg-green-50"
          >
            <Download className="h-4 w-4 mr-2" />
            تصدير النظام
          </Button>
          <Button 
            onClick={() => setIsCleanupModalOpen(true)}
            variant="destructive"
            className="bg-red-600 hover:bg-red-700"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            بدء التنظيف
          </Button>
        </div>
      </div>

      {/* تحذير مهم */}
      <Alert className="border-red-200 bg-red-50">
        <AlertTriangle className="h-4 w-4 text-red-600" />
        <AlertDescription className="text-red-800">
          <strong>تحذير مهم:</strong> تأكد من عمل نسخة احتياطية من قاعدة البيانات قبل تنظيف البيانات. هذا الإجراء لا يمكن التراجع عنه.
        </AlertDescription>
      </Alert>

      {/* إحصائيات الحالة */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">إجمالي المستخدمين</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.users || 0}</div>
            <p className="text-xs text-muted-foreground">
              {stats?.demoUsers || 0} مستخدم تجريبي
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">إجمالي الأجهزة</CardTitle>
            <Laptop className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.devices || 0}</div>
            <p className="text-xs text-muted-foreground">جميع الأجهزة</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">إجمالي العملاء</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.customers || 0}</div>
            <p className="text-xs text-muted-foreground">جميع العملاء</p>
          </CardContent>
        </Card>
      </div>

      {/* قائمة المستخدمين التجريبيين */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            المستخدمون التجريبيون المكتشفون
          </CardTitle>
          <CardDescription>
            هؤلاء هم المستخدمون الذين سيتم حذفهم عند تنظيف البيانات
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {getDemoUsersList().map((email) => (
              <div key={email} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Users className="h-4 w-4 text-gray-500" />
                  <span className="font-medium">{email}</span>
                </div>
                <Badge variant="secondary" className="bg-red-100 text-red-800">
                  تجريبي
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* خيارات التنظيف */}
      {isCleanupModalOpen && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              خيارات التنظيف
            </CardTitle>
            <CardDescription>
              اختر نوع البيانات التي تريد حذفها
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="users"
                  checked={cleanupOptions.users}
                  onCheckedChange={(checked) => 
                    setCleanupOptions(prev => ({ ...prev, users: checked as boolean }))
                  }
                />
                <label htmlFor="users" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                  المستخدمون التجريبيون (موصى به)
                </label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="devices"
                  checked={cleanupOptions.devices}
                  onCheckedChange={(checked) => 
                    setCleanupOptions(prev => ({ ...prev, devices: checked as boolean }))
                  }
                />
                <label htmlFor="devices" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                  الأجهزة التجريبية
                </label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="customers"
                  checked={cleanupOptions.customers}
                  onCheckedChange={(checked) => 
                    setCleanupOptions(prev => ({ ...prev, customers: checked as boolean }))
                  }
                />
                <label htmlFor="customers" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                  العملاء التجريبيون
                </label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="vendors"
                  checked={cleanupOptions.vendors}
                  onCheckedChange={(checked) => 
                    setCleanupOptions(prev => ({ ...prev, vendors: checked as boolean }))
                  }
                />
                <label htmlFor="vendors" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                  المورِّدون التجريبيون
                </label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="tickets"
                  checked={cleanupOptions.tickets}
                  onCheckedChange={(checked) => 
                    setCleanupOptions(prev => ({ ...prev, tickets: checked as boolean }))
                  }
                />
                <label htmlFor="tickets" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                  التذاكر التجريبية
                </label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="deliveries"
                  checked={cleanupOptions.deliveries}
                  onCheckedChange={(checked) => 
                    setCleanupOptions(prev => ({ ...prev, deliveries: checked as boolean }))
                  }
                />
                <label htmlFor="deliveries" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                  التسليمات التجريبية
                </label>
              </div>
            </div>

            <div className="flex gap-2 pt-4">
              <Button 
                onClick={handleCleanup}
                disabled={cleanupMutation.isPending}
                variant="destructive"
              >
                {cleanupMutation.isPending ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4 mr-2" />
                )}
                {cleanupMutation.isPending ? "جاري التنظيف..." : "تأكيد التنظيف"}
              </Button>
              <Button 
                variant="outline"
                onClick={() => setIsCleanupModalOpen(false)}
              >
                إلغاء
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* تصدير النظام */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            تصدير النظام الكامل
          </CardTitle>
          <CardDescription>
            احصل على نسخة كاملة من النظام قبل النشر
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="bg-green-50 p-4 rounded-lg border border-green-200">
              <h3 className="font-medium text-green-800 mb-2">ما يشمله التصدير:</h3>
              <ul className="text-sm text-green-700 space-y-1">
                <li>• جميع ملفات الكود المصدري (client, server, shared)</li>
                <li>• ملفات التكوين (package.json, tsconfig.json, etc.)</li>
                <li>• جميع ملفات التوثيق (عربي وإنجليزي)</li>
                <li>• تصدير كامل لقاعدة البيانات</li>
                <li>• تعليمات التثبيت والتشغيل</li>
                <li>• سكريبت تنظيف البيانات التجريبية</li>
              </ul>
            </div>
            
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <h3 className="font-medium text-blue-800 mb-2">فوائد التصدير:</h3>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• نسخة احتياطية كاملة من النظام</li>
                <li>• إمكانية تشغيل النظام على أي خادم</li>
                <li>• توثيق شامل للنظام</li>
                <li>• سهولة النقل والتوزيع</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* تعليمات التنظيف اليدوي */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            تعليمات التنظيف اليدوي
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            <p>إذا كنت تفضل التنظيف اليدوي، يمكنك استخدام سكريبت SQL المتوفر في ملف <code>cleanup_demo_data.sql</code></p>
            <div className="bg-gray-100 p-3 rounded-lg">
              <p className="font-medium">خطوات التنظيف اليدوي:</p>
              <ol className="list-decimal list-inside mt-2 space-y-1">
                <li>عمل نسخة احتياطية من قاعدة البيانات</li>
                <li>تشغيل سكريبت cleanup_demo_data.sql</li>
                <li>التحقق من النتائج</li>
                <li>اختبار النظام</li>
              </ol>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}