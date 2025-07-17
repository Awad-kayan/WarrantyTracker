import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { AlertCircle, Download, Database, Server, FileText, Calendar, Clock, CheckCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from '@/hooks/use-toast';
import { format } from 'date-fns';

interface SimpleBackupMetadata {
  id: string;
  filename: string;
  size: number;
  status: 'completed' | 'failed';
  startTime: string;
  endTime: string;
  duration: number;
  type: 'full' | 'partial';
  tables?: string[];
}

const SimpleBackupComponent: React.FC = () => {
  const queryClient = useQueryClient();
  const [backupType, setBackupType] = useState<'full' | 'partial'>('full');
  const [selectedTables, setSelectedTables] = useState<string[]>([]);
  const [isCreatingBackup, setIsCreatingBackup] = useState(false);
  const [backupProgress, setBackupProgress] = useState(0);

  // Fetch backup list
  const { data: backupList = [], isLoading, error } = useQuery<SimpleBackupMetadata[]>({
    queryKey: ['/api/database/backups'],
    refetchInterval: 5000,
  });

  // Available tables for partial backup
  const availableTables = [
    { name: 'devices', label: 'Devices', description: 'All device warranty records' },
    { name: 'customers', label: 'Customers', description: 'Customer information' },
    { name: 'users', label: 'Users', description: 'System users' },
    { name: 'vendors', label: 'Vendors', description: 'Vendor information' },
    { name: 'agent_tickets', label: 'Agent Tickets', description: 'Support tickets' },
    { name: 'deliveries', label: 'Deliveries', description: 'Delivery records' },
    { name: 'status_logs', label: 'Status Logs', description: 'Device status history' }
  ];

  // Handle table selection
  const handleTableToggle = (tableName: string) => {
    setSelectedTables(prev => 
      prev.includes(tableName) 
        ? prev.filter(t => t !== tableName)
        : [...prev, tableName]
    );
  };

  // Create backup mutation
  const createBackupMutation = useMutation({
    mutationFn: async (data: { type: 'full' | 'partial'; tables?: string[] }) => {
      setIsCreatingBackup(true);
      setBackupProgress(10);
      
      // Progress simulation
      const progressInterval = setInterval(() => {
        setBackupProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 20;
        });
      }, 1000);

      try {
        const response = await fetch('/api/database/backups', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({
            configName: data.type === 'full' ? 'manual_full' : 'manual_partial',
            customConfig: {
              type: data.type,
              compression: true,
              encryption: false,
              destination: 'local',
              includeTables: data.type === 'partial' ? data.tables : undefined
            }
          })
        });

        if (!response.ok) {
          throw new Error('Failed to create backup');
        }

        const result = await response.json();
        
        clearInterval(progressInterval);
        setBackupProgress(100);
        
        return result;
      } catch (error) {
        clearInterval(progressInterval);
        setBackupProgress(0);
        throw error;
      }
    },
    onSuccess: () => {
      toast({
        title: "نسخة احتياطية",
        description: "تم إنشاء النسخة الاحتياطية بنجاح",
      });
      setIsCreatingBackup(false);
      setBackupProgress(0);
      queryClient.invalidateQueries({ queryKey: ['/api/database/backups'] });
    },
    onError: (error: Error) => {
      toast({
        title: "خطأ في النسخة الاحتياطية",
        description: `حدث خطأ: ${error.message}`,
        variant: "destructive",
      });
      setIsCreatingBackup(false);
      setBackupProgress(0);
    },
  });

  // Download backup mutation
  const downloadBackupMutation = useMutation({
    mutationFn: async (backupId: string) => {
      const response = await fetch(`/api/database/backups/${backupId}/download`, {
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to download backup');
      }

      const blob = await response.blob();
      const backup = backupList.find(b => b.id === backupId);
      const filename = backup?.filename || `backup_${backupId}.sql`;

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    },
    onSuccess: () => {
      toast({
        title: "تحميل النسخة الاحتياطية",
        description: "تم تحميل النسخة الاحتياطية بنجاح",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "خطأ في التحميل",
        description: `حدث خطأ: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const handleCreateBackup = () => {
    if (backupType === 'partial' && selectedTables.length === 0) {
      toast({
        title: "اختر الجداول",
        description: "يجب اختيار جدول واحد على الأقل للنسخة الجزئية",
        variant: "destructive",
      });
      return;
    }

    createBackupMutation.mutate({
      type: backupType,
      tables: backupType === 'partial' ? selectedTables : undefined
    });
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  };

  const formatDuration = (ms: number): string => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Database className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-500" />
          <p>جاري تحميل قائمة النسخ الاحتياطية...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          خطأ في تحميل النسخ الاحتياطية: {error.message}
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Create Backup Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Server className="h-5 w-5" />
            إنشاء نسخة احتياطية
          </CardTitle>
          <CardDescription>
            إنشاء نسخة احتياطية جديدة من قاعدة البيانات
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="backup-type">نوع النسخة الاحتياطية</Label>
              <Select value={backupType} onValueChange={(value: 'full' | 'partial') => setBackupType(value)}>
                <SelectTrigger>
                  <SelectValue placeholder="اختر نوع النسخة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="full">نسخة كاملة</SelectItem>
                  <SelectItem value="partial">نسخة جزئية</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {backupType === 'partial' && (
            <div className="space-y-3">
              <Label>الجداول المطلوبة</Label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {availableTables.map((table) => (
                  <div key={table.name} className="flex items-center space-x-2 p-3 border rounded-lg">
                    <Checkbox
                      id={table.name}
                      checked={selectedTables.includes(table.name)}
                      onCheckedChange={() => handleTableToggle(table.name)}
                    />
                    <div className="flex-1 min-w-0">
                      <Label htmlFor={table.name} className="text-sm font-medium cursor-pointer">
                        {table.label}
                      </Label>
                      <p className="text-xs text-gray-500 mt-1">{table.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {isCreatingBackup && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 animate-spin" />
                <span className="text-sm">جاري إنشاء النسخة الاحتياطية...</span>
              </div>
              <Progress value={backupProgress} className="w-full" />
            </div>
          )}

          <Button 
            onClick={handleCreateBackup}
            disabled={isCreatingBackup}
            className="w-full"
          >
            {isCreatingBackup ? 'جاري الإنشاء...' : 'إنشاء نسخة احتياطية'}
          </Button>
        </CardContent>
      </Card>

      {/* Backup History Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            سجل النسخ الاحتياطية
          </CardTitle>
          <CardDescription>
            النسخ الاحتياطية المتاحة للتحميل والاستعادة
          </CardDescription>
        </CardHeader>
        <CardContent>
          {backupList.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Database className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>لا توجد نسخ احتياطية متاحة</p>
            </div>
          ) : (
            <div className="space-y-4">
              {backupList.map((backup) => (
                <div key={backup.id} className="border rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-800">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-medium">{backup.filename}</h3>
                        <Badge variant={backup.status === 'completed' ? 'default' : 'destructive'}>
                          {backup.status === 'completed' ? 'مكتملة' : 'فشل'}
                        </Badge>
                        <Badge variant={backup.type === 'full' ? 'secondary' : 'outline'}>
                          {backup.type === 'full' ? 'كاملة' : 'جزئية'}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          {format(new Date(backup.startTime), 'PPP')}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {formatDuration(backup.duration)}
                        </span>
                        <span>{formatFileSize(backup.size)}</span>
                      </div>
                      {backup.tables && backup.tables.length > 0 && (
                        <div className="mt-2">
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            الجداول: {backup.tables.join(', ')}
                          </p>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {backup.status === 'completed' && (
                        <CheckCircle className="h-5 w-5 text-green-500" />
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => downloadBackupMutation.mutate(backup.id)}
                        disabled={backup.status !== 'completed' || downloadBackupMutation.isPending}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        تحميل
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default SimpleBackupComponent;