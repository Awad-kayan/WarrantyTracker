import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/auth-utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  Plus, 
  Search, 
  Settings, 
  Eye, 
  Edit3,
  Trash2,
  Filter,
  Download,
  Upload,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Clock,
  Wrench,
  Package,
  Truck,
  User,
  Calendar,
  Building2
} from "lucide-react";
import { format } from "date-fns";
import { StatusBadge } from "@/components/status-badge";
import { DeviceStatusDropdown } from "@/components/device-status-dropdown";
import { Link } from "wouter";

interface Device {
  id: number;
  model: string;
  serialNumber: string;
  status: string;
  warrantyStatus: string;
  receivedDate: string;
  issueDescription: string;
  customer: {
    id: number;
    name: string;
    email: string;
    phone: string;
    company: string;
  };
  statusLogs: any[];
  agentTickets: any[];
  deliveries: any[];
  createdAt: string;
  updatedAt: string;
}

// Safe data helpers
const safeArray = (data: any): any[] => {
  return Array.isArray(data) ? data : [];
};

const safeString = (value: any): string => {
  return value && typeof value === 'string' ? value : '';
};

const safeDate = (dateString: string | null | undefined): Date => {
  if (!dateString) return new Date();
  const date = new Date(dateString);
  return isNaN(date.getTime()) ? new Date() : date;
};

const getStatusIcon = (status: string) => {
  const iconMap: { [key: string]: React.ReactNode } = {
    'under_review': <Clock className="w-4 h-4" />,
    'repair_in_progress': <Wrench className="w-4 h-4" />,
    'repaired_ready': <CheckCircle className="w-4 h-4" />,
    'sent_to_agent': <Package className="w-4 h-4" />,
    'awaiting_replacement': <AlertCircle className="w-4 h-4" />,
    'replaced_ready': <CheckCircle className="w-4 h-4" />,
    'delivered_to_customer': <Truck className="w-4 h-4" />
  };
  return iconMap[status] || <Settings className="w-4 h-4" />;
};

const formatStatus = (status: string): string => {
  const statusMap: { [key: string]: string } = {
    'under_review': 'تحت المراجعة',
    'repair_in_progress': 'قيد الإصلاح',
    'repaired_ready': 'تم الإصلاح - جاهز',
    'sent_to_agent': 'مرسل للوكيل',
    'awaiting_replacement': 'في انتظار الاستبدال',
    'replaced_ready': 'تم الاستبدال - جاهز',
    'delivered_to_customer': 'تم التسليم للعميل'
  };
  return statusMap[status] || status;
};

export default function DevicesNew() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [isAddingDevice, setIsAddingDevice] = useState(false);

  // Fetch devices
  const { data: devicesData, isLoading: devicesLoading, error: devicesError } = useQuery({
    queryKey: ['/api/devices'],
    enabled: isAuthenticated,
    retry: false,
  });

  // Fetch customers for device creation
  const { data: customersData } = useQuery({
    queryKey: ['/api/customers'],
    enabled: isAuthenticated,
    retry: false,
  });

  // Handle unauthorized errors
  React.useEffect(() => {
    if (devicesError && isUnauthorizedError(devicesError as Error)) {
      toast({
        title: "غير مسموح",
        description: "يتم تسجيل الدخول الآن...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [devicesError, toast]);

  // Safe data extraction
  const devices = safeArray(devicesData);
  const customers = safeArray(customersData);

  // Filter devices
  const filteredDevices = devices.filter((device: Device) => {
    const matchesSearch = !searchTerm || 
      safeString(device.model).toLowerCase().includes(searchTerm.toLowerCase()) ||
      safeString(device.serialNumber).toLowerCase().includes(searchTerm.toLowerCase()) ||
      safeString(device.customer?.name).toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = !statusFilter || device.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  // Loading states
  if (authLoading || devicesLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">جاري تحميل الأجهزة...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">إدارة الأجهزة</h1>
          <p className="text-gray-600 mt-1">
            إجمالي الأجهزة: {devices.length} | المفلترة: {filteredDevices.length}
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            onClick={() => queryClient.invalidateQueries({ queryKey: ['/api/devices'] })}
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            تحديث
          </Button>
          <Button onClick={() => setIsAddingDevice(true)}>
            <Plus className="w-4 h-4 mr-2" />
            إضافة جهاز جديد
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="w-5 h-5 mr-2" />
            المرشحات
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="search">البحث</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  id="search"
                  placeholder="البحث في الموديل، الرقم التسلسلي، أو العميل..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="status">فلترة حسب الحالة</Label>
              <select
                id="status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full p-2 border rounded-md"
              >
                <option value="">جميع الحالات</option>
                <option value="under_review">تحت المراجعة</option>
                <option value="repair_in_progress">قيد الإصلاح</option>
                <option value="repaired_ready">تم الإصلاح - جاهز</option>
                <option value="sent_to_agent">مرسل للوكيل</option>
                <option value="awaiting_replacement">في انتظار الاستبدال</option>
                <option value="replaced_ready">تم الاستبدال - جاهز</option>
                <option value="delivered_to_customer">تم التسليم للعميل</option>
              </select>
            </div>
            <div className="flex items-end">
              <Button
                variant="outline"
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("");
                }}
                className="w-full"
              >
                مسح المرشحات
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Devices Grid */}
      {filteredDevices.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <Settings className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">لا توجد أجهزة</h3>
            <p className="text-gray-600 mb-4">
              {devices.length === 0 
                ? "لم يتم تسجيل أي أجهزة بعد" 
                : "لا توجد أجهزة تطابق المرشحات المحددة"}
            </p>
            {devices.length === 0 && (
              <Button onClick={() => setIsAddingDevice(true)}>
                <Plus className="w-4 h-4 mr-2" />
                إضافة أول جهاز
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDevices.map((device: Device) => (
            <Card key={device.id} className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2">
                    {getStatusIcon(device.status)}
                    <div>
                      <CardTitle className="text-lg">{safeString(device.model) || 'غير محدد'}</CardTitle>
                      <CardDescription>#{device.id}</CardDescription>
                    </div>
                  </div>
                  <StatusBadge status={device.status} />
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="font-medium text-gray-500">الرقم التسلسلي:</span>
                    <p className="text-gray-900">{safeString(device.serialNumber) || 'غير محدد'}</p>
                  </div>
                  <div>
                    <span className="font-medium text-gray-500">الضمان:</span>
                    <Badge variant={device.warrantyStatus === 'under_warranty' ? 'default' : 'secondary'} className="text-xs">
                      {device.warrantyStatus === 'under_warranty' ? 'تحت الضمان' : 'خارج الضمان'}
                    </Badge>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center space-x-2 text-sm">
                    <User className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-900">{safeString(device.customer?.name) || 'غير محدد'}</span>
                  </div>
                  <div className="flex items-center space-x-2 text-sm">
                    <Building2 className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-600">{safeString(device.customer?.company) || 'غير محدد'}</span>
                  </div>
                  <div className="flex items-center space-x-2 text-sm">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-600">
                      {format(safeDate(device.receivedDate), "dd/MM/yyyy")}
                    </span>
                  </div>
                </div>

                {device.issueDescription && (
                  <div className="bg-gray-50 p-2 rounded text-sm">
                    <span className="font-medium text-gray-500">المشكلة:</span>
                    <p className="text-gray-700 mt-1 line-clamp-2">
                      {safeString(device.issueDescription)}
                    </p>
                  </div>
                )}

                <div className="flex items-center justify-between pt-4 border-t">
                  <div className="flex items-center space-x-2">
                    <Link href={`/devices/${device.id}`}>
                      <Button variant="outline" size="sm">
                        <Eye className="w-4 h-4 mr-1" />
                        عرض
                      </Button>
                    </Link>
                    <Link href={`/devices/${device.id}/edit`}>
                      <Button variant="outline" size="sm">
                        <Edit3 className="w-4 h-4 mr-1" />
                        تعديل
                      </Button>
                    </Link>
                  </div>
                  <DeviceStatusDropdown
                    deviceId={device.id}
                    currentStatus={device.status}
                    onStatusChange={() => {
                      queryClient.invalidateQueries({ queryKey: ['/api/devices'] });
                    }}
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">إجمالي الأجهزة</p>
                <p className="text-2xl font-bold text-gray-900">{devices.length}</p>
              </div>
              <Settings className="w-8 h-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">قيد الإصلاح</p>
                <p className="text-2xl font-bold text-yellow-600">
                  {devices.filter((d: Device) => d.status === 'repair_in_progress').length}
                </p>
              </div>
              <Wrench className="w-8 h-8 text-yellow-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">جاهز للتسليم</p>
                <p className="text-2xl font-bold text-green-600">
                  {devices.filter((d: Device) => d.status === 'repaired_ready' || d.status === 'replaced_ready').length}
                </p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">تم التسليم</p>
                <p className="text-2xl font-bold text-blue-600">
                  {devices.filter((d: Device) => d.status === 'delivered_to_customer').length}
                </p>
              </div>
              <Truck className="w-8 h-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}