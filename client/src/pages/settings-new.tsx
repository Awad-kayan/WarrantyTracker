import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";
import { LanguageSettings } from "@/components/multilingual-interface";
import { DataBackup } from "@/components/data-backup";
import { 
  Settings as SettingsIcon, 
  Users, 
  Shield, 
  Bell, 
  Database,
  Save,
  Plus,
  Edit,
  Trash2,
  User,
  Mail,
  Phone,
  Download,
  Languages,
  HardDrive,
  Palette
} from "lucide-react";

export default function SettingsNew() {
  const { user } = useAuth();
  
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">الإعدادات</h1>
          <p className="text-gray-600">إدارة إعدادات النظام والمستخدمين</p>
        </div>
      </div>

      <Tabs defaultValue="general" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="general">عام</TabsTrigger>
          <TabsTrigger value="language">اللغة</TabsTrigger>
          <TabsTrigger value="backup">النسخ الاحتياطية</TabsTrigger>
          <TabsTrigger value="notifications">الإشعارات</TabsTrigger>
          <TabsTrigger value="users">المستخدمين</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-6">
          <GeneralSettings />
        </TabsContent>

        <TabsContent value="language" className="space-y-6">
          <LanguageSettings />
        </TabsContent>

        <TabsContent value="backup" className="space-y-6">
          <DataBackup />
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <NotificationSettings />
        </TabsContent>

        <TabsContent value="users" className="space-y-6">
          <UserManagement />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function GeneralSettings() {
  const [settings, setSettings] = useState({
    autoAssignTickets: false,
    requireSignature: true,
    backupFrequency: "daily",
    retentionPeriod: "365",
    maintenanceMode: false,
  });

  const handleSaveSettings = () => {
    console.log("Saving general settings:", settings);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <SettingsIcon className="w-5 h-5 mr-2" />
          الإعدادات العامة
        </CardTitle>
        <CardDescription>
          إعدادات النظام الأساسية والخيارات العامة
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="autoAssign">تخصيص التذاكر تلقائياً</Label>
              <p className="text-sm text-gray-500">
                تخصيص التذاكر الجديدة تلقائياً للفنيين المتاحين
              </p>
            </div>
            <Switch
              id="autoAssign"
              checked={settings.autoAssignTickets}
              onCheckedChange={(checked) => 
                setSettings(prev => ({ ...prev, autoAssignTickets: checked }))
              }
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="requireSignature">توقيع مطلوب للتسليم</Label>
              <p className="text-sm text-gray-500">
                يتطلب توقيع العميل عند تسليم الجهاز
              </p>
            </div>
            <Switch
              id="requireSignature"
              checked={settings.requireSignature}
              onCheckedChange={(checked) => 
                setSettings(prev => ({ ...prev, requireSignature: checked }))
              }
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="maintenanceMode">وضع الصيانة</Label>
              <p className="text-sm text-gray-500">
                تفعيل وضع الصيانة للنظام (يمنع المستخدمين من الوصول)
              </p>
            </div>
            <Switch
              id="maintenanceMode"
              checked={settings.maintenanceMode}
              onCheckedChange={(checked) => 
                setSettings(prev => ({ ...prev, maintenanceMode: checked }))
              }
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="backupFrequency">تكرار النسخ الاحتياطية</Label>
            <Select 
              value={settings.backupFrequency} 
              onValueChange={(value) => 
                setSettings(prev => ({ ...prev, backupFrequency: value }))
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="اختر التكرار" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="hourly">كل ساعة</SelectItem>
                <SelectItem value="daily">يومياً</SelectItem>
                <SelectItem value="weekly">أسبوعياً</SelectItem>
                <SelectItem value="monthly">شهرياً</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="retentionPeriod">مدة الاحتفاظ بالبيانات (أيام)</Label>
            <Input
              id="retentionPeriod"
              type="number"
              value={settings.retentionPeriod}
              onChange={(e) => 
                setSettings(prev => ({ ...prev, retentionPeriod: e.target.value }))
              }
              placeholder="365"
            />
          </div>

          <div className="pt-4">
            <Button onClick={handleSaveSettings} className="w-full">
              <Save className="w-4 h-4 mr-2" />
              حفظ الإعدادات
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function NotificationSettings() {
  const [notifications, setNotifications] = useState({
    email: true,
    sms: false,
    push: true,
    statusUpdates: true,
    deliveryAlerts: true,
    ticketReminders: true,
  });

  const handleSaveNotifications = () => {
    console.log("Saving notifications:", notifications);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Bell className="w-5 h-5 mr-2" />
          إعدادات الإشعارات
        </CardTitle>
        <CardDescription>
          إدارة طريقة استلام الإشعارات والتنبيهات
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="emailNotifications">إشعارات البريد الإلكتروني</Label>
              <p className="text-sm text-gray-500">
                استلام الإشعارات عبر البريد الإلكتروني
              </p>
            </div>
            <Switch
              id="emailNotifications"
              checked={notifications.email}
              onCheckedChange={(checked) => 
                setNotifications(prev => ({ ...prev, email: checked }))
              }
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="smsNotifications">إشعارات الرسائل النصية</Label>
              <p className="text-sm text-gray-500">
                استلام الإشعارات عبر الرسائل النصية
              </p>
            </div>
            <Switch
              id="smsNotifications"
              checked={notifications.sms}
              onCheckedChange={(checked) => 
                setNotifications(prev => ({ ...prev, sms: checked }))
              }
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="pushNotifications">الإشعارات الفورية</Label>
              <p className="text-sm text-gray-500">
                استلام الإشعارات الفورية في المتصفح
              </p>
            </div>
            <Switch
              id="pushNotifications"
              checked={notifications.push}
              onCheckedChange={(checked) => 
                setNotifications(prev => ({ ...prev, push: checked }))
              }
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="statusUpdates">تحديثات الحالة</Label>
              <p className="text-sm text-gray-500">
                إشعارات عند تغيير حالة الجهاز
              </p>
            </div>
            <Switch
              id="statusUpdates"
              checked={notifications.statusUpdates}
              onCheckedChange={(checked) => 
                setNotifications(prev => ({ ...prev, statusUpdates: checked }))
              }
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="deliveryAlerts">تنبيهات التسليم</Label>
              <p className="text-sm text-gray-500">
                إشعارات عند تسليم الأجهزة للعملاء
              </p>
            </div>
            <Switch
              id="deliveryAlerts"
              checked={notifications.deliveryAlerts}
              onCheckedChange={(checked) => 
                setNotifications(prev => ({ ...prev, deliveryAlerts: checked }))
              }
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="ticketReminders">تذكيرات التذاكر</Label>
              <p className="text-sm text-gray-500">
                تذكيرات بالتذاكر المعلقة والمواعيد
              </p>
            </div>
            <Switch
              id="ticketReminders"
              checked={notifications.ticketReminders}
              onCheckedChange={(checked) => 
                setNotifications(prev => ({ ...prev, ticketReminders: checked }))
              }
            />
          </div>

          <div className="pt-4">
            <Button onClick={handleSaveNotifications} className="w-full">
              <Save className="w-4 h-4 mr-2" />
              حفظ إعدادات الإشعارات
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function UserManagement() {
  const { data: users = [], isLoading } = useQuery({
    queryKey: ["/api/users"],
  });

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "admin":
        return "bg-red-100 text-red-800";
      case "technician":
        return "bg-blue-100 text-blue-800";
      case "support":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center">
              <Users className="w-5 h-5 mr-2" />
              إدارة المستخدمين
            </CardTitle>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              إضافة مستخدم
            </Button>
          </div>
          <CardDescription>
            إدارة المستخدمين والأدوار والصلاحيات
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {users.map((user: any) => (
              <div
                key={user.id}
                className="flex items-center justify-between p-4 border rounded-lg"
              >
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                    <User className="w-5 h-5 text-gray-600" />
                  </div>
                  <div>
                    <div className="font-medium">{user.firstName} {user.lastName}</div>
                    <div className="text-sm text-gray-500 flex items-center">
                      <Mail className="w-4 h-4 mr-1" />
                      {user.email}
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge className={getRoleBadgeColor(user.role)}>
                    {user.role}
                  </Badge>
                  <Button variant="outline" size="sm">
                    <Edit className="w-4 h-4 mr-1" />
                    تعديل
                  </Button>
                  <Button variant="outline" size="sm">
                    <Trash2 className="w-4 h-4 mr-1" />
                    حذف
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}