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

  // Fetch backup data from API
  const { data: backupHistory = [] } = useQuery({
    queryKey: ['/api/database/backups'],
    refetchInterval: 5000, // Refresh every 5 seconds
  });

  const availableTables = [
    { name: 'users', label: 'Users', recordCount: 25 },
    { name: 'devices', label: 'Devices', recordCount: 150 },
    { name: 'customers', label: 'Customers', recordCount: 75 },
    { name: 'status_logs', label: 'Status Logs', recordCount: 500 },
    { name: 'agent_tickets', label: 'Agent Tickets', recordCount: 200 },
    { name: 'deliveries', label: 'Deliveries', recordCount: 100 }
  ];

  // Create backup mutation
  const createBackupMutation = useMutation({
    mutationFn: async (data: { type: string; tables: string[] }) => {
      setIsCreatingBackup(true);
      setBackupProgress(0);
      
      // Start progress simulation
      const progressInterval = setInterval(() => {
        setBackupProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 500);

      try {
        // Create backup using real API
        const configName = data.type === 'full' ? 'manual_full' : 'manual_partial';
        const response = await apiRequest('POST', '/api/database/backups', {
          configName,
          customConfig: {
            type: data.type,
            compression: true,
            encryption: false,
            destination: 'local',
            includeTables: data.type === 'partial' ? data.tables : undefined
          }
        });
        
        clearInterval(progressInterval);
        setBackupProgress(100);
        
        return await response.json();
      } catch (error) {
        clearInterval(progressInterval);
        throw error;
      }
    },
    onSuccess: (data) => {
      toast({
        title: "Backup Created",
        description: "Backup created successfully",
      });
      setIsCreatingBackup(false);
      setBackupProgress(0);
      queryClient.invalidateQueries({ queryKey: ['/api/database/backups'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Backup Creation Error",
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
      // Download backup file
      const response = await fetch(`/api/database/backups/${backupId}/download`);
      if (!response.ok) {
        throw new Error('Failed to download backup');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup_${backupId}.sql`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      return { success: true };
    },
    onSuccess: () => {
      toast({
        title: "Backup Downloaded",
        description: "Backup downloaded successfully",
      });
    },
    onError: () => {
      toast({
        title: "Download Error",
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
          <p className="text-gray-600">Manage and create data backups</p>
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
            {backupHistory.length === 0 ? (
              <div className="text-center py-8">
                <Database className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No backups found</h3>
                <p className="text-gray-500">Create your first backup to see it here</p>
              </div>
            ) : (
              backupHistory.map((backup) => (
                <div key={backup.id} className="border rounded-lg p-4 bg-gray-50">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <Database className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900">{backup.filename || backup.name}</h4>
                        <p className="text-sm text-gray-500">
                          {getBackupTypeLabel(backup.type)} • {backup.size ? formatFileSize(backup.size) : 'Unknown size'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center space-x-2 mb-1">
                        {getStatusIcon(backup.status)}
                        <Badge className={getStatusColor(backup.status)}>
                          {backup.status === 'completed' ? 'Completed' : 
                           backup.status === 'in_progress' ? 'In Progress' : 'Failed'}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-500">
                        {format(new Date(backup.startTime || backup.createdAt), "PPP")}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                    <div>
                      <span className="text-sm font-medium text-gray-500">الحجم:</span>
                      <span className="text-sm text-gray-900 ml-2">{backup.size ? formatFileSize(backup.size) : 'Unknown'}</span>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-500">المدة:</span>
                      <span className="text-sm text-gray-900 ml-2">{backup.duration ? `${Math.round(backup.duration / 1000)}s` : 'N/A'}</span>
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
              ))
            )}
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