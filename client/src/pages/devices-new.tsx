import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import { AdvancedFilters, type DeviceFilters } from "@/components/advanced-filters";
import { exportDevicesCSV } from "@/lib/exports";
import { Search, Plus, Download, Eye, Edit, Trash2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Link } from "wouter";

// Helper functions for safe data handling
const safeArray = (arr: any): any[] => Array.isArray(arr) ? arr : [];
const safeString = (str: any): string => typeof str === 'string' ? str : '';
const safeNumber = (num: any): number => typeof num === 'number' ? num : 0;

export default function DevicesNew() {
  const [filters, setFilters] = useState<DeviceFilters>({
    search: "",
    status: "",
    serialNumber: "",
    customerName: "",
    dateRange: { start: null, end: null }
  });

  const { data: devices = [], isLoading, error } = useQuery({
    queryKey: ["/api/devices"],
  });

  const handleFiltersChange = (newFilters: DeviceFilters) => {
    setFilters(newFilters);
  };

  const handleExportCSV = () => {
    exportDevicesCSV();
  };

  // Filter devices based on current filters
  const filteredDevices = safeArray(devices).filter((device: any) => {
    const deviceData = {
      id: safeNumber(device.id),
      model: safeString(device.model),
      serialNumber: safeString(device.serialNumber),
      status: safeString(device.status),
      customerName: safeString(device.customer?.name || ''),
      createdAt: device.createdAt ? new Date(device.createdAt) : new Date(),
    };

    // Apply search filter
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      const searchableText = `${deviceData.model} ${deviceData.serialNumber} ${deviceData.customerName}`.toLowerCase();
      if (!searchableText.includes(searchTerm)) {
        return false;
      }
    }

    // Apply status filter
    if (filters.status && deviceData.status !== filters.status) {
      return false;
    }

    // Apply serial number filter
    if (filters.serialNumber && !deviceData.serialNumber.toLowerCase().includes(filters.serialNumber.toLowerCase())) {
      return false;
    }

    // Apply customer name filter
    if (filters.customerName && !deviceData.customerName.toLowerCase().includes(filters.customerName.toLowerCase())) {
      return false;
    }

    // Apply date range filter
    if (filters.dateRange.start && deviceData.createdAt < filters.dateRange.start) {
      return false;
    }
    if (filters.dateRange.end && deviceData.createdAt > filters.dateRange.end) {
      return false;
    }

    return true;
  });

  if (error) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="text-red-500 mb-2">خطأ في تحميل البيانات</div>
          <p className="text-gray-600">حدث خطأ أثناء تحميل قائمة الأجهزة</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">الأجهزة</h1>
          <p className="text-gray-600">إدارة وتتبع جميع الأجهزة</p>
        </div>
        <div className="flex items-center space-x-2">
          <Button onClick={handleExportCSV} variant="outline">
            <Download className="w-4 h-4 mr-2" />
            تصدير CSV
          </Button>
          <Button asChild>
            <Link href="/devices/new">
              <Plus className="w-4 h-4 mr-2" />
              إضافة جهاز
            </Link>
          </Button>
        </div>
      </div>

      <AdvancedFilters 
        onFiltersChange={handleFiltersChange}
        isLoading={isLoading}
      />

      <Card>
        <CardHeader>
          <CardTitle>قائمة الأجهزة</CardTitle>
          <CardDescription>
            إجمالي الأجهزة: {filteredDevices.length}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : filteredDevices.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-gray-500 mb-2">لا توجد أجهزة</div>
              <p className="text-gray-400">لم يتم العثور على أجهزة تطابق المعايير المحددة</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b">
                    <th className="text-right p-4 font-medium">رقم الجهاز</th>
                    <th className="text-right p-4 font-medium">الموديل</th>
                    <th className="text-right p-4 font-medium">الرقم التسلسلي</th>
                    <th className="text-right p-4 font-medium">العميل</th>
                    <th className="text-right p-4 font-medium">الحالة</th>
                    <th className="text-right p-4 font-medium">تاريخ الإنشاء</th>
                    <th className="text-right p-4 font-medium">الإجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDevices.map((device: any) => {
                    const deviceData = {
                      id: safeNumber(device.id),
                      model: safeString(device.model),
                      serialNumber: safeString(device.serialNumber),
                      status: safeString(device.status),
                      customerName: safeString(device.customer?.name || 'غير محدد'),
                      createdAt: device.createdAt ? new Date(device.createdAt) : new Date(),
                    };

                    return (
                      <tr key={deviceData.id} className="border-b hover:bg-gray-50">
                        <td className="p-4 font-medium">#{deviceData.id}</td>
                        <td className="p-4">{deviceData.model}</td>
                        <td className="p-4 font-mono text-sm">{deviceData.serialNumber}</td>
                        <td className="p-4">{deviceData.customerName}</td>
                        <td className="p-4">
                          <StatusBadge status={deviceData.status} />
                        </td>
                        <td className="p-4 text-sm text-gray-500">
                          {formatDistanceToNow(deviceData.createdAt, { addSuffix: true })}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center space-x-2">
                            <Button variant="outline" size="sm" asChild>
                              <Link href={`/devices/${deviceData.id}`}>
                                <Eye className="w-4 h-4 mr-1" />
                                عرض
                              </Link>
                            </Button>
                            <Button variant="outline" size="sm" asChild>
                              <Link href={`/devices/${deviceData.id}/edit`}>
                                <Edit className="w-4 h-4 mr-1" />
                                تعديل
                              </Link>
                            </Button>
                            <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700">
                              <Trash2 className="w-4 h-4 mr-1" />
                              حذف
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}