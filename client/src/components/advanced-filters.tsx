import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Search, 
  Filter, 
  X, 
  Calendar as CalendarIcon,
  Download,
  RefreshCw,
  Settings
} from "lucide-react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";

interface AdvancedFiltersProps {
  onFiltersChange: (filters: DeviceFilters) => void;
  isLoading?: boolean;
}

export interface DeviceFilters {
  search: string;
  status: string;
  serialNumber: string;
  customerName: string;
  dateRange: {
    start: Date | null;
    end: Date | null;
  };
}

export function AdvancedFilters({ onFiltersChange, isLoading }: AdvancedFiltersProps) {
  const [filters, setFilters] = useState<DeviceFilters>({
    search: "",
    status: "all",
    serialNumber: "",
    customerName: "",
    dateRange: {
      start: null,
      end: null,
    },
  });

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [activeFiltersCount, setActiveFiltersCount] = useState(0);

  useEffect(() => {
    const count = Object.values(filters).reduce((acc, value) => {
      if (typeof value === 'string' && value.trim() !== '') return acc + 1;
      if (typeof value === 'object' && value !== null) {
        const range = value as { start: Date | null; end: Date | null };
        if (range.start || range.end) return acc + 1;
      }
      return acc;
    }, 0);
    setActiveFiltersCount(count);
  }, [filters]);

  const handleFilterChange = (key: keyof DeviceFilters, value: any) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    onFiltersChange(newFilters);
  };

  const handleDateRangeChange = (type: 'start' | 'end', date: Date | undefined) => {
    const newRange = { ...filters.dateRange, [type]: date || null };
    handleFilterChange('dateRange', newRange);
  };

  const clearAllFilters = () => {
    const clearedFilters: DeviceFilters = {
      search: "",
      status: "all",
      serialNumber: "",
      customerName: "",
      dateRange: {
        start: null,
        end: null,
      },
    };
    setFilters(clearedFilters);
    onFiltersChange(clearedFilters);
  };

  const statusOptions = [
    { value: "all", label: "جميع الحالات" },
    { value: "under_review", label: "تحت المراجعة" },
    { value: "repair_in_progress", label: "قيد الإصلاح" },
    { value: "repaired_ready", label: "تم الإصلاح - جاهز" },
    { value: "sent_to_agent", label: "مرسل للوكيل" },
    { value: "awaiting_replacement", label: "في انتظار الاستبدال" },
    { value: "replaced_ready", label: "تم الاستبدال - جاهز" },
    { value: "delivered_to_customer", label: "تم التسليم للعميل" },
  ];

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center">
            <Filter className="w-5 h-5 mr-2" />
            الفلاتر المتقدمة
            {activeFiltersCount > 0 && (
              <Badge variant="secondary" className="ml-2">
                {activeFiltersCount}
              </Badge>
            )}
          </CardTitle>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAdvanced(!showAdvanced)}
            >
              <Settings className="w-4 h-4 mr-1" />
              {showAdvanced ? 'إخفاء' : 'إظهار'} المتقدم
            </Button>
            {activeFiltersCount > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={clearAllFilters}
                disabled={isLoading}
              >
                <X className="w-4 h-4 mr-1" />
                مسح الكل
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Basic Search */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="search">البحث العام</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                id="search"
                placeholder="بحث في جميع الحقول..."
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                className="pl-10"
                disabled={isLoading}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="status">الحالة</Label>
            <Select 
              value={filters.status} 
              onValueChange={(value) => handleFilterChange('status', value)}
              disabled={isLoading}
            >
              <SelectTrigger>
                <SelectValue placeholder="اختر الحالة" />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {showAdvanced && (
          <>
            <Separator />
            <div className="space-y-4">
              <h4 className="font-semibold text-gray-900">الفلاتر المتقدمة</h4>
              
              {/* Advanced Filters */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="serialNumber">الرقم التسلسلي</Label>
                  <Input
                    id="serialNumber"
                    placeholder="البحث بالرقم التسلسلي..."
                    value={filters.serialNumber}
                    onChange={(e) => handleFilterChange('serialNumber', e.target.value)}
                    disabled={isLoading}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="customerName">اسم العميل</Label>
                  <Input
                    id="customerName"
                    placeholder="البحث باسم العميل..."
                    value={filters.customerName}
                    onChange={(e) => handleFilterChange('customerName', e.target.value)}
                    disabled={isLoading}
                  />
                </div>
              </div>

              {/* Date Range */}
              <div className="space-y-2">
                <Label>نطاق التاريخ</Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm text-gray-600">من تاريخ</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full justify-start text-left"
                          disabled={isLoading}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {filters.dateRange.start ? 
                            format(filters.dateRange.start, "PPP", { locale: ar }) : 
                            "اختر التاريخ"
                          }
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={filters.dateRange.start || undefined}
                          onSelect={(date) => handleDateRangeChange('start', date)}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm text-gray-600">إلى تاريخ</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full justify-start text-left"
                          disabled={isLoading}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {filters.dateRange.end ? 
                            format(filters.dateRange.end, "PPP", { locale: ar }) : 
                            "اختر التاريخ"
                          }
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={filters.dateRange.end || undefined}
                          onSelect={(date) => handleDateRangeChange('end', date)}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Active Filters Summary */}
        {activeFiltersCount > 0 && (
          <>
            <Separator />
            <div className="space-y-2">
              <Label className="text-sm font-medium">الفلاتر النشطة:</Label>
              <div className="flex flex-wrap gap-2">
                {filters.search && (
                  <Badge variant="outline" className="flex items-center gap-1">
                    بحث: {filters.search}
                    <X 
                      className="w-3 h-3 cursor-pointer" 
                      onClick={() => handleFilterChange('search', '')}
                    />
                  </Badge>
                )}
                {filters.status && (
                  <Badge variant="outline" className="flex items-center gap-1">
                    حالة: {statusOptions.find(s => s.value === filters.status)?.label}
                    <X 
                      className="w-3 h-3 cursor-pointer" 
                      onClick={() => handleFilterChange('status', '')}
                    />
                  </Badge>
                )}
                {filters.serialNumber && (
                  <Badge variant="outline" className="flex items-center gap-1">
                    رقم تسلسلي: {filters.serialNumber}
                    <X 
                      className="w-3 h-3 cursor-pointer" 
                      onClick={() => handleFilterChange('serialNumber', '')}
                    />
                  </Badge>
                )}
                {filters.customerName && (
                  <Badge variant="outline" className="flex items-center gap-1">
                    عميل: {filters.customerName}
                    <X 
                      className="w-3 h-3 cursor-pointer" 
                      onClick={() => handleFilterChange('customerName', '')}
                    />
                  </Badge>
                )}
                {(filters.dateRange.start || filters.dateRange.end) && (
                  <Badge variant="outline" className="flex items-center gap-1">
                    تاريخ: {filters.dateRange.start ? format(filters.dateRange.start, "dd/MM/yyyy") : '...'} - {filters.dateRange.end ? format(filters.dateRange.end, "dd/MM/yyyy") : '...'}
                    <X 
                      className="w-3 h-3 cursor-pointer" 
                      onClick={() => handleFilterChange('dateRange', { start: null, end: null })}
                    />
                  </Badge>
                )}
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}