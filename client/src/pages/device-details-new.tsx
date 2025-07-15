import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/auth-utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { 
  Settings, 
  Clock, 
  User, 
  MessageSquare, 
  Truck, 
  CheckCircle,
  Package,
  Mail,
  AlertCircle,
  Calendar,
  MapPin,
  Phone,
  Building,
  FileText,
  Edit3,
  Eye,
  ArrowLeft
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { DeviceStatusDropdown } from "@/components/device-status-dropdown";
import { StatusBadge } from "@/components/status-badge";
import { InternalNotes } from "@/components/internal-notes";

interface DeviceDetailsProps {
  params: { id: string };
}

// Safe data helpers
const safeArray = (data: any): any[] => {
  return Array.isArray(data) ? data : [];
};

const safeDate = (dateString: string | null | undefined): Date => {
  if (!dateString) return new Date();
  const date = new Date(dateString);
  return isNaN(date.getTime()) ? new Date() : date;
};

const safeString = (value: any): string => {
  return value && typeof value === 'string' ? value : '';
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

const getStatusColor = (status: string): string => {
  const colorMap: { [key: string]: string } = {
    'under_review': 'bg-yellow-100 text-yellow-800',
    'repair_in_progress': 'bg-blue-100 text-blue-800',
    'repaired_ready': 'bg-green-100 text-green-800',
    'sent_to_agent': 'bg-purple-100 text-purple-800',
    'awaiting_replacement': 'bg-orange-100 text-orange-800',
    'replaced_ready': 'bg-emerald-100 text-emerald-800',
    'delivered_to_customer': 'bg-gray-100 text-gray-800'
  };
  return colorMap[status] || 'bg-gray-100 text-gray-800';
};

export default function DeviceDetailsNew({ params }: DeviceDetailsProps) {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const [selectedTab, setSelectedTab] = useState("overview");

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "غير مسموح",
        description: "يتم تسجيل الدخول الآن...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [isAuthenticated, authLoading, toast]);

  // Fetch device details
  const { data: device, isLoading: deviceLoading, error: deviceError } = useQuery({
    queryKey: ['/api/devices', params.id],
    enabled: isAuthenticated,
    retry: false,
  });

  // Fetch status logs
  const { data: statusLogsData, isLoading: logsLoading } = useQuery({
    queryKey: ['/api/devices', params.id, 'logs'],
    enabled: isAuthenticated,
    retry: false,
  });

  // Fetch agent tickets
  const { data: ticketsData, isLoading: ticketsLoading } = useQuery({
    queryKey: ['/api/agent-tickets'],
    enabled: isAuthenticated,
    retry: false,
  });

  // Fetch deliveries
  const { data: deliveriesData, isLoading: deliveriesLoading } = useQuery({
    queryKey: ['/api/deliveries'],
    enabled: isAuthenticated,
    retry: false,
  });

  // Handle unauthorized errors
  useEffect(() => {
    if (deviceError && isUnauthorizedError(deviceError as Error)) {
      toast({
        title: "غير مسموح",
        description: "يتم تسجيل الدخول الآن...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [deviceError, toast]);

  // Status update mutation
  const updateStatusMutation = useMutation({
    mutationFn: async (data: { deviceId: number; newStatus: string; notes: string }) => {
      await apiRequest(`/api/devices/${data.deviceId}/status`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/devices'] });
      queryClient.invalidateQueries({ queryKey: ['/api/devices', params.id] });
      queryClient.invalidateQueries({ queryKey: ['/api/devices', params.id, 'logs'] });
      toast({
        title: "تم التحديث",
        description: "تم تحديث حالة الجهاز بنجاح",
      });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "غير مسموح",
          description: "يتم تسجيل الدخول الآن...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء تحديث الحالة",
        variant: "destructive",
      });
    },
  });

  // Loading states
  if (authLoading || deviceLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">جاري تحميل تفاصيل الجهاز...</p>
        </div>
      </div>
    );
  }

  // Error states
  if (!device) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-8">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">الجهاز غير موجود</h1>
          <p className="text-gray-600 mb-4">لم يتم العثور على الجهاز المطلوب</p>
          <Button onClick={() => window.history.back()} variant="outline">
            <ArrowLeft className="w-4 h-4 mr-2" />
            العودة
          </Button>
        </div>
      </div>
    );
  }

  // Safe data extraction
  const statusLogs = safeArray(statusLogsData);
  const agentTickets = safeArray(ticketsData).filter((ticket: any) => ticket.deviceId === device.id);
  const deliveries = safeArray(deliveriesData).filter((delivery: any) => delivery.deviceId === device.id);

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-2 mb-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.history.back()}
                className="mr-2"
              >
                <ArrowLeft className="w-4 h-4 mr-1" />
                العودة
              </Button>
              <h1 className="text-3xl font-bold text-gray-900">
                تفاصيل الجهاز #{device.id}
              </h1>
            </div>
            <p className="text-gray-600">
              {safeString(device.model)} • {safeString(device.customer?.name)}
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <StatusBadge status={device.status} />
            <DeviceStatusDropdown
              deviceId={device.id}
              currentStatus={device.status}
              onStatusChange={() => {
                queryClient.invalidateQueries({ queryKey: ['/api/devices'] });
                queryClient.invalidateQueries({ queryKey: ['/api/devices', params.id] });
              }}
            />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
          <TabsTrigger value="tickets">Tickets</TabsTrigger>
          <TabsTrigger value="deliveries">Deliveries</TabsTrigger>
          <TabsTrigger value="internal-notes">Internal Notes</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Device Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Settings className="w-5 h-5 mr-2" />
                  معلومات الجهاز
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">الموديل</label>
                    <p className="text-sm text-gray-900">{safeString(device.model) || 'غير محدد'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">الرقم التسلسلي</label>
                    <p className="text-sm text-gray-900">{safeString(device.serialNumber) || 'غير محدد'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">حالة الضمان</label>
                    <Badge variant={device.warrantyStatus === 'under_warranty' ? 'default' : 'secondary'}>
                      {device.warrantyStatus === 'under_warranty' ? 'تحت الضمان' : 'خارج الضمان'}
                    </Badge>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">تاريخ الاستلام</label>
                    <p className="text-sm text-gray-900">
                      {format(safeDate(device.receivedDate), "dd/MM/yyyy")}
                    </p>
                  </div>
                </div>
                <Separator />
                <div>
                  <label className="text-sm font-medium text-gray-500">وصف المشكلة</label>
                  <p className="text-sm text-gray-900 mt-1 p-2 bg-gray-50 rounded">
                    {safeString(device.issueDescription) || 'لا يوجد وصف'}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Customer Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <User className="w-5 h-5 mr-2" />
                  معلومات العميل
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">الاسم</label>
                    <p className="text-sm text-gray-900">{safeString(device.customer?.name) || 'غير محدد'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">البريد الإلكتروني</label>
                    <p className="text-sm text-gray-900">{safeString(device.customer?.email) || 'غير محدد'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">الهاتف</label>
                    <p className="text-sm text-gray-900">{safeString(device.customer?.phone) || 'غير محدد'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">الشركة</label>
                    <p className="text-sm text-gray-900">{safeString(device.customer?.company) || 'غير محدد'}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Clock className="w-5 h-5 mr-2" />
                سجل الحالة
              </CardTitle>
              <CardDescription>تاريخ التغييرات على حالة الجهاز</CardDescription>
            </CardHeader>
            <CardContent>
              {logsLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                  <p className="text-gray-600">جاري تحميل السجل...</p>
                </div>
              ) : statusLogs.length === 0 ? (
                <div className="text-center py-8">
                  <Clock className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">لا توجد تغييرات مسجلة</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {statusLogs.map((log: any, index: number) => (
                    <div key={log.id} className="flex items-start space-x-4 p-4 rounded-lg border bg-gray-50">
                      <div className="flex-shrink-0">
                        <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                          <span className="text-white text-xs font-medium">{index + 1}</span>
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            {log.oldStatus && (
                              <>
                                <Badge className={getStatusColor(log.oldStatus)}>
                                  {formatStatus(log.oldStatus)}
                                </Badge>
                                <span className="text-gray-400">→</span>
                              </>
                            )}
                            <Badge className={getStatusColor(log.newStatus)}>
                              {formatStatus(log.newStatus)}
                            </Badge>
                          </div>
                          <span className="text-sm text-gray-500">
                            {format(safeDate(log.createdAt), "dd/MM/yyyy HH:mm")}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center space-x-4">
                          <div className="flex items-center">
                            <User className="w-4 h-4 text-gray-400 mr-1" />
                            <span className="text-sm text-gray-600">
                              {safeString(log.technician?.firstName)} {safeString(log.technician?.lastName)}
                            </span>
                          </div>
                          <span className="text-sm text-gray-400">
                            {formatDistanceToNow(safeDate(log.createdAt), { addSuffix: true })}
                          </span>
                        </div>
                        {log.notes && (
                          <div className="mt-2 text-sm text-gray-700 bg-white p-2 rounded border">
                            {safeString(log.notes)}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tickets Tab */}
        <TabsContent value="tickets" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <MessageSquare className="w-5 h-5 mr-2" />
                تذاكر الوكيل
              </CardTitle>
              <CardDescription>تاريخ التواصل مع الوكلاء الخارجيين</CardDescription>
            </CardHeader>
            <CardContent>
              {ticketsLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                  <p className="text-gray-600">جاري تحميل التذاكر...</p>
                </div>
              ) : agentTickets.length === 0 ? (
                <div className="text-center py-8">
                  <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">لا توجد تذاكر لهذا الجهاز</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {agentTickets.map((ticket: any) => (
                    <div key={ticket.id} className="border rounded-lg p-4 bg-gray-50">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                            <MessageSquare className="w-5 h-5 text-blue-600" />
                          </div>
                          <div>
                            <h4 className="font-medium text-gray-900">{safeString(ticket.subject)}</h4>
                            <p className="text-sm text-gray-500">
                              تذكرة #{ticket.id} • {safeString(ticket.agentName)}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <Badge variant={ticket.priority === 'high' ? 'destructive' : 'default'}>
                            {ticket.priority === 'high' ? 'عالية' : 'عادية'}
                          </Badge>
                          <p className="text-sm text-gray-500 mt-1">
                            {format(safeDate(ticket.createdAt), "dd/MM/yyyy HH:mm")}
                          </p>
                        </div>
                      </div>
                      <div className="bg-white p-3 rounded border">
                        <p className="text-sm text-gray-700">{safeString(ticket.description)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Deliveries Tab */}
        <TabsContent value="deliveries" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Truck className="w-5 h-5 mr-2" />
                سجل التسليم
              </CardTitle>
              <CardDescription>سجل عمليات التسليم والتأكيدات</CardDescription>
            </CardHeader>
            <CardContent>
              {deliveriesLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                  <p className="text-gray-600">جاري تحميل عمليات التسليم...</p>
                </div>
              ) : deliveries.length === 0 ? (
                <div className="text-center py-8">
                  <Truck className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">لا توجد عمليات تسليم لهذا الجهاز</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {deliveries.map((delivery: any) => (
                    <div key={delivery.id} className="border rounded-lg p-4 bg-gray-50">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                            {delivery.deliveredAt ? (
                              <CheckCircle className="w-5 h-5 text-green-600" />
                            ) : (
                              <Truck className="w-5 h-5 text-yellow-600" />
                            )}
                          </div>
                          <div>
                            <h4 className="font-medium text-gray-900">
                              {delivery.deliveredAt ? 'تم التسليم' : 'قيد التسليم'}
                            </h4>
                            <p className="text-sm text-gray-500">
                              عملية #{delivery.id} • {safeString(delivery.deliveryMethod)}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <Badge variant={delivery.deliveredAt ? 'default' : 'secondary'}>
                            {delivery.deliveredAt ? 'مكتمل' : 'معلق'}
                          </Badge>
                          <p className="text-sm text-gray-500 mt-1">
                            {format(safeDate(delivery.createdAt), "dd/MM/yyyy HH:mm")}
                          </p>
                        </div>
                      </div>
                      <div className="bg-white p-3 rounded border">
                        <p className="text-sm text-gray-700">{safeString(delivery.deliveryAddress)}</p>
                        {delivery.notes && (
                          <p className="text-sm text-gray-600 mt-2">{safeString(delivery.notes)}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Internal Notes Tab */}
        <TabsContent value="internal-notes" className="space-y-6">
          <InternalNotes deviceId={device.id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}