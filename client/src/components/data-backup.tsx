import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/auth-utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Download, 
  Upload, 
  Database, 
  Shield, 
  Clock, 
  CheckCircle, 
  AlertTriangle,
  RefreshCw,
  FileText,
  Settings,
  Cloud,
  HardDrive,
  Archive
} from "lucide-react";
import { format } from "date-fns";

interface BackupItem {
  id: string;
  name: string;
  type: 'full' | 'partial' | 'incremental';
  size: number;
  createdAt: string;
  status: 'completed' | 'in_progress' | 'failed';
  tables: string[];
  recordCount: number;
}

interface BackupProps {
  className?: string;
}

const safeArray = (data: any): any[] => {
  return Array.isArray(data) ? data : [];
};

const safeString = (value: any): string => {
  return value && typeof value === 'string' ? value : '';
};

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 بايت';
  const k = 1024;
  const sizes = ['بايت', 'كيلوبايت', 'ميجابايت', 'جيجابايت'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const getBackupTypeLabel = (type: string): string => {
  const typeMap: { [key: string]: string } = {
    'full': 'نسخة كاملة',
    'partial': 'نسخة جزئية',
    'incremental': 'نسخة تزايدية'
  };
  return typeMap[type] || type;
};

const getStatusColor = (status: string): string => {
  const colorMap: { [key: string]: string } = {
    'completed': 'bg-green-100 text-green-800',
    'in_progress': 'bg-blue-100 text-blue-800',
    'failed': 'bg-red-100 text-red-800'
  };
  return colorMap[status] || 'bg-gray-100 text-gray-800';
};

const getStatusIcon = (status: string) => {
  const iconMap: { [key: string]: React.ReactNode } = {
    'completed': <CheckCircle className="w-4 h-4 text-green-600" />,
    'in_progress': <Clock className="w-4 h-4 text-blue-600" />,
    'failed': <AlertTriangle className="w-4 h-4 text-red-600" />
  };
  return iconMap[status] || <Clock className="w-4 h-4 text-gray-600" />;
};

export function DataBackup({ className }: BackupProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [backupType, setBackupType] = useState<'full' | 'partial' | 'incremental'>('full');
  const [selectedTables, setSelectedTables] = useState<string[]>([]);
  const [isCreatingBackup, setIsCreatingBackup] = useState(false);
  const [backupProgress, setBackupProgress] = useState(0);

  // Mock backup data (in real app, this would come from API)
  const backupHistory: BackupItem[] = [
    {
      id: '1',
      name: 'backup_full_2025_01_11',
      type: 'full',
      size: 1048576,
      createdAt: '2025-01-11T10:00:00Z',
      status: 'completed',
      tables: ['users', 'devices', 'customers', 'status_logs'],
      recordCount: 1250
    },
    {
      id: '2',
      name: 'backup_partial_2025_01_10',
      type: 'partial',
      size: 524288,
      createdAt: '2025-01-10T15:30:00Z',
      status: 'completed',
      tables: ['devices', 'status_logs'],
      recordCount: 750
    },
    {
      id: '3',
      name: 'backup_incremental_2025_01_09',
      type: 'incremental',
      size: 262144,
      createdAt: '2025-01-09T08:15:00Z',
      status: 'failed',
      tables: ['devices'],
      recordCount: 0
    }
  ];

  const availableTables = [
    { name: 'users', label: 'المستخدمون', recordCount: 25 },
    { name: 'devices', label: 'الأجهزة', recordCount: 150 },
    { name: 'customers', label: 'العملاء', recordCount: 75 },
    { name: 'status_logs', label: 'سجل الحالة', recordCount: 500 },
    { name: 'agent_tickets', label: 'تذاكر الوكلاء', recordCount: 200 },
    { name: 'deliveries', label: 'التسليمات', recordCount: 100 }
  ];

  // Create backup mutation
  const createBackupMutation = useMutation({
    mutationFn: async (data: { type: string; tables: string[] }) => {
      setIsCreatingBackup(true);
      setBackupProgress(0);
      
      // Simulate backup progress
      const progressInterval = setInterval(() => {
        setBackupProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 500);

      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 5000));
      
      clearInterval(progressInterval);
      setBackupProgress(100);
      
      return { success: true, backupId: Date.now().toString() };
    },
    onSuccess: () => {
      toast({
        title: "تم إنشاء النسخة الاحتياطية",
        description: "تم إنشاء النسخة الاحتياطية بنجاح",
      });
      setIsCreatingBackup(false);
      setBackupProgress(0);
    },
    onError: (error: Error) => {
      toast({
        title: "خطأ في إنشاء النسخة الاحتياطية",
        description: "حدث خطأ أثناء إنشاء النسخة الاحتياطية",
        variant: "destructive",
      });
      setIsCreatingBackup(false);
      setBackupProgress(0);
    },
  });

  // Download backup mutation
  const downloadBackupMutation = useMutation({
    mutationFn: async (backupId: string) => {
      // Simulate download
      await new Promise(resolve => setTimeout(resolve, 1000));
      return { success: true };
    },
    onSuccess: () => {
      toast({
        title: "تم تحميل النسخة الاحتياطية",
        description: "تم تحميل النسخة الاحتياطية بنجاح",
      });
    },
    onError: () => {
      toast({
        title: "خطأ في التحميل",
        description: "حدث خطأ أثناء تحميل النسخة الاحتياطية",
        variant: "destructive",
      });
    },
  });

  const handleCreateBackup = () => {
    const tables = backupType === 'full' ? availableTables.map(t => t.name) : selectedTables;
    createBackupMutation.mutate({ type: backupType, tables });
  };

  const handleDownloadBackup = (backupId: string) => {
    downloadBackupMutation.mutate(backupId);
  };

  const handleTableSelection = (tableName: string) => {
    setSelectedTables(prev => 
      prev.includes(tableName) 
        ? prev.filter(t => t !== tableName)
        : [...prev, tableName]
    );
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">النسخ الاحتياطية</h2>
          <p className="text-gray-600">إدارة وإنشاء النسخ الاحتياطية للبيانات</p>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline">
            <RefreshCw className="w-4 h-4 mr-2" />
            تحديث القائمة
          </Button>
        </div>
      </div>

      {/* Backup Progress */}
      {isCreatingBackup && (
        <Alert>
          <Database className="w-4 h-4" />
          <AlertDescription>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span>جاري إنشاء النسخة الاحتياطية...</span>
                <span>{backupProgress}%</span>
              </div>
              <Progress value={backupProgress} className="w-full" />
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Create Backup */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Shield className="w-5 h-5 mr-2" />
            إنشاء نسخة احتياطية جديدة
          </CardTitle>
          <CardDescription>اختر نوع النسخة الاحتياطية والجداول المطلوبة</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                نوع النسخة الاحتياطية
              </label>
              <select
                value={backupType}
                onChange={(e) => setBackupType(e.target.value as 'full' | 'partial' | 'incremental')}
                className="w-full p-2 border rounded-md"
                disabled={isCreatingBackup}
              >
                <option value="full">نسخة كاملة</option>
                <option value="partial">نسخة جزئية</option>
                <option value="incremental">نسخة تزايدية</option>
              </select>
            </div>
          </div>

          {backupType === 'partial' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                اختر الجداول
              </label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {availableTables.map(table => (
                  <div key={table.name} className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id={table.name}
                      checked={selectedTables.includes(table.name)}
                      onChange={() => handleTableSelection(table.name)}
                      className="rounded border-gray-300"
                      disabled={isCreatingBackup}
                    />
                    <label htmlFor={table.name} className="text-sm text-gray-700">
                      {table.label} ({table.recordCount})
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <Button 
              onClick={handleCreateBackup}
              disabled={isCreatingBackup || (backupType === 'partial' && selectedTables.length === 0)}
            >
              <Database className="w-4 h-4 mr-2" />
              إنشاء نسخة احتياطية
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Backup History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Archive className="w-5 h-5 mr-2" />
            سجل النسخ الاحتياطية
          </CardTitle>
          <CardDescription>النسخ الاحتياطية المتاحة للتحميل والاستعادة</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {backupHistory.map((backup) => (
              <div key={backup.id} className="border rounded-lg p-4 bg-gray-50">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <Database className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-900">{backup.name}</h4>
                      <p className="text-sm text-gray-500">
                        {getBackupTypeLabel(backup.type)} • {backup.recordCount} سجل
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center space-x-2 mb-1">
                      {getStatusIcon(backup.status)}
                      <Badge className={getStatusColor(backup.status)}>
                        {backup.status === 'completed' ? 'مكتمل' : 
                         backup.status === 'in_progress' ? 'قيد التنفيذ' : 'فشل'}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-500">
                      {format(new Date(backup.createdAt), "dd/MM/yyyy HH:mm")}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                  <div>
                    <span className="text-sm font-medium text-gray-500">الحجم:</span>
                    <span className="text-sm text-gray-900 ml-2">{formatFileSize(backup.size)}</span>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">الجداول:</span>
                    <span className="text-sm text-gray-900 ml-2">{backup.tables.join(', ')}</span>
                  </div>
                </div>

                <div className="flex justify-end space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDownloadBackup(backup.id)}
                    disabled={backup.status !== 'completed' || downloadBackupMutation.isPending}
                  >
                    <Download className="w-4 h-4 mr-1" />
                    تحميل
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={backup.status !== 'completed'}
                  >
                    <Upload className="w-4 h-4 mr-1" />
                    استعادة
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Storage Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <HardDrive className="w-5 h-5 mr-2" />
            معلومات التخزين
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <Cloud className="w-12 h-12 text-blue-500 mx-auto mb-2" />
              <h3 className="text-lg font-semibold text-gray-900">السحابة</h3>
              <p className="text-sm text-gray-500">1.2 جيجابايت مستخدم</p>
              <p className="text-sm text-gray-500">من 10 جيجابايت</p>
            </div>
            <div className="text-center">
              <HardDrive className="w-12 h-12 text-green-500 mx-auto mb-2" />
              <h3 className="text-lg font-semibold text-gray-900">محلي</h3>
              <p className="text-sm text-gray-500">856 ميجابايت</p>
              <p className="text-sm text-gray-500">متاح للتحميل</p>
            </div>
            <div className="text-center">
              <Archive className="w-12 h-12 text-purple-500 mx-auto mb-2" />
              <h3 className="text-lg font-semibold text-gray-900">الأرشيف</h3>
              <p className="text-sm text-gray-500">15 نسخة احتياطية</p>
              <p className="text-sm text-gray-500">مؤرشفة</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}