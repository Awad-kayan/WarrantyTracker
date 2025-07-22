import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Settings, 
  Database, 
  Trash2, 
  Download,
  Upload,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Clock,
  HardDrive,
  BarChart3,
  Shield,
  Archive,
  FileText,
  Search,
  Filter,
  Zap,
  Package
} from "lucide-react";
import { format } from "date-fns";

interface SystemStats {
  database: {
    totalDevices: number;
    totalCustomers: number;
    totalVendors: number;
    totalBrands: number;
    totalUsers: number;
    databaseSize: string;
    lastBackup: string;
  };
  performance: {
    averageResponseTime: number;
    cacheHitRate: number;
    activeConnections: number;
    memoryUsage: string;
    uptime: string;
  };
  storage: {
    totalFiles: number;
    storageUsed: string;
    storageAvailable: string;
    unusedFiles: number;
  };
}

interface CleanupStats {
  duplicateDevices: number;
  orphanedRecords: number;
  unusedAttachments: number;
  oldStatusLogs: number;
  estimatedSavings: string;
}

export default function SystemTools() {
  const [cleanupInProgress, setCleanupInProgress] = useState(false);
  const [backupInProgress, setBackupInProgress] = useState(false);
  const [selectedCleanupOptions, setSelectedCleanupOptions] = useState<string[]>([]);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch system statistics
  const { data: stats, isLoading: statsLoading, refetch: refetchStats } = useQuery<SystemStats>({
    queryKey: ["/api/system/stats"],
    queryFn: async () => {
      try {
        const response = await apiRequest("GET", "/api/system/stats");
        return response;
      } catch (error) {
        console.error("System stats error:", error);
        return {
          database: {
            totalDevices: 0,
            totalCustomers: 0,
            totalVendors: 0,
            totalBrands: 0,
            totalUsers: 0,
            databaseSize: "0 MB",
            lastBackup: "Never"
          },
          performance: {
            averageResponseTime: 0,
            cacheHitRate: 0,
            activeConnections: 0,
            memoryUsage: "0 MB",
            uptime: "0 minutes"
          },
          storage: {
            totalFiles: 0,
            storageUsed: "0 MB",
            storageAvailable: "Unlimited",
            unusedFiles: 0
          }
        };
      }
    },
  });

  // Fetch cleanup analysis
  const { data: cleanupStats, isLoading: cleanupLoading } = useQuery<CleanupStats>({
    queryKey: ["/api/system/cleanup-analysis"],
    queryFn: async () => {
      try {
        const response = await apiRequest("GET", "/api/system/cleanup-analysis");
        return response;
      } catch (error) {
        console.error("Cleanup analysis error:", error);
        return {
          duplicateDevices: 0,
          orphanedRecords: 0,
          unusedAttachments: 0,
          oldStatusLogs: 0,
          estimatedSavings: "0 MB"
        };
      }
    },
  });

  // Database backup mutation
  const backupMutation = useMutation({
    mutationFn: async () => {
      setBackupInProgress(true);
      return await apiRequest("POST", "/api/system/backup");
    },
    onSuccess: (data) => {
      toast({
        title: "Backup Created",
        description: `Database backup created successfully. Size: ${data.size}`,
      });
      refetchStats();
    },
    onError: (error: any) => {
      toast({
        title: "Backup Failed",
        description: error.message || "Failed to create database backup",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setBackupInProgress(false);
    },
  });

  // System cleanup mutation
  const cleanupMutation = useMutation({
    mutationFn: async (options: string[]) => {
      setCleanupInProgress(true);
      return await apiRequest("POST", "/api/system/cleanup", { options });
    },
    onSuccess: (data) => {
      toast({
        title: "System Cleanup Complete",
        description: `Cleaned up ${data.itemsRemoved} items. Freed ${data.spaceSaved} of storage.`,
      });
      refetchStats();
      queryClient.invalidateQueries({ queryKey: ["/api/system/cleanup-analysis"] });
    },
    onError: (error: any) => {
      toast({
        title: "Cleanup Failed",
        description: error.message || "Failed to perform system cleanup",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setCleanupInProgress(false);
    },
  });

  // Cache clear mutation
  const clearCacheMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/system/clear-cache");
    },
    onSuccess: () => {
      toast({
        title: "Cache Cleared",
        description: "System cache has been cleared successfully.",
      });
      refetchStats();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to clear cache",
        variant: "destructive",
      });
    },
  });

  // System optimization mutation
  const optimizeMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/system/optimize");
    },
    onSuccess: (data) => {
      toast({
        title: "System Optimized",
        description: `Database optimized. Performance improved by ${data.improvement}%.`,
      });
      refetchStats();
    },
    onError: (error: any) => {
      toast({
        title: "Optimization Failed",
        description: error.message || "Failed to optimize system",
        variant: "destructive",
      });
    },
  });

  const handleCleanupOptionChange = (option: string, checked: boolean) => {
    if (checked) {
      setSelectedCleanupOptions(prev => [...prev, option]);
    } else {
      setSelectedCleanupOptions(prev => prev.filter(o => o !== option));
    }
  };

  const handleSystemCleanup = () => {
    if (selectedCleanupOptions.length === 0) {
      toast({
        title: "No Options Selected",
        description: "Please select at least one cleanup option.",
        variant: "destructive",
      });
      return;
    }
    cleanupMutation.mutate(selectedCleanupOptions);
  };

  if (statsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading system tools...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Gradient Background */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-orange-600 via-red-600 to-pink-700 p-8 text-white shadow-2xl">
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-12 -translate-x-12"></div>
        
        <div className="relative z-10 flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold tracking-tight mb-2 bg-gradient-to-r from-white to-orange-100 bg-clip-text text-transparent">
              System Tools & Maintenance
            </h1>
            <p className="text-orange-100 text-lg">
              Database cleanup, backup management, and system optimization
            </p>
          </div>
          <Button 
            onClick={() => refetchStats()} 
            className="bg-white/20 backdrop-blur-sm border-white/30 text-white hover:bg-white/30 transition-all"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh Stats
          </Button>
        </div>
      </div>

      {/* System Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="relative overflow-hidden bg-gradient-to-br from-blue-50 to-blue-100 border-0 shadow-lg hover:shadow-xl transition-all duration-300">
          <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-500 to-blue-600"></div>
          <CardContent className="p-4 pt-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-lg">
                <Database className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-sm font-medium text-blue-800">Database Size</p>
                <p className="text-2xl font-bold text-blue-900">{stats?.database?.databaseSize || "0 MB"}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <BarChart3 className="h-4 w-4 text-green-500" />
              <div>
                <p className="text-sm font-medium">Cache Hit Rate</p>
                <p className="text-2xl font-bold">{stats?.performance?.cacheHitRate || 0}%</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <HardDrive className="h-4 w-4 text-orange-500" />
              <div>
                <p className="text-sm font-medium">Storage Used</p>
                <p className="text-2xl font-bold">{stats?.storage?.storageUsed || "0 MB"}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4 text-purple-500" />
              <div>
                <p className="text-sm font-medium">System Uptime</p>
                <p className="text-2xl font-bold">{stats?.performance?.uptime || "0 minutes"}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Database Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Database className="h-5 w-5" />
            <span>Database Information</span>
          </CardTitle>
          <CardDescription>
            Current database statistics and records count
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{stats?.database?.totalDevices || 0}</div>
              <div className="text-sm text-gray-600">Devices</div>
            </div>
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">{stats?.database?.totalCustomers || 0}</div>
              <div className="text-sm text-gray-600">Customers</div>
            </div>
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-orange-600">{stats?.database?.totalVendors || 0}</div>
              <div className="text-sm text-gray-600">Vendors</div>
            </div>
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-purple-600">{stats?.database?.totalBrands || 0}</div>
              <div className="text-sm text-gray-600">Brands</div>
            </div>
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-red-600">{stats?.database?.totalUsers || 0}</div>
              <div className="text-sm text-gray-600">Users</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* System Cleanup */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Trash2 className="h-5 w-5" />
            <span>System Cleanup</span>
          </CardTitle>
          <CardDescription>
            Clean up unnecessary data and optimize database performance
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {cleanupLoading ? (
            <div className="text-center py-4">Loading cleanup analysis...</div>
          ) : (
            <>
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  Found {cleanupStats?.duplicateDevices} duplicate devices, {cleanupStats?.orphanedRecords} orphaned records, 
                  and {cleanupStats?.unusedAttachments} unused attachments. 
                  Estimated savings: {cleanupStats?.estimatedSavings}
                </AlertDescription>
              </Alert>

              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="duplicate-devices"
                    onChange={(e) => handleCleanupOptionChange('duplicates', e.target.checked)}
                  />
                  <Label htmlFor="duplicate-devices">Remove duplicate device records ({cleanupStats?.duplicateDevices})</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="orphaned-records"
                    onChange={(e) => handleCleanupOptionChange('orphaned', e.target.checked)}
                  />
                  <Label htmlFor="orphaned-records">Clean up orphaned database records ({cleanupStats?.orphanedRecords})</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="unused-attachments"
                    onChange={(e) => handleCleanupOptionChange('attachments', e.target.checked)}
                  />
                  <Label htmlFor="unused-attachments">Remove unused file attachments ({cleanupStats?.unusedAttachments})</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="old-logs"
                    onChange={(e) => handleCleanupOptionChange('logs', e.target.checked)}
                  />
                  <Label htmlFor="old-logs">Archive old status logs (older than 1 year) ({cleanupStats?.oldStatusLogs})</Label>
                </div>
              </div>

              <div className="flex space-x-2 pt-4">
                <Button 
                  onClick={handleSystemCleanup}
                  disabled={cleanupInProgress || selectedCleanupOptions.length === 0}
                  variant="destructive"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  {cleanupInProgress ? "Cleaning..." : "Start Cleanup"}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Backup & Restore */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Archive className="h-5 w-5" />
            <span>Backup & Restore</span>
          </CardTitle>
          <CardDescription>
            Create database backups and manage restore points
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div>
              <div className="font-medium">Last Backup</div>
              <div className="text-sm text-gray-600">{stats?.database?.lastBackup || "Never"}</div>
            </div>
            <Badge variant={stats?.database?.lastBackup === "Never" ? "destructive" : "secondary"}>
              {stats?.database?.lastBackup === "Never" ? "No Backup" : "Backed Up"}
            </Badge>
          </div>

          <div className="flex space-x-2">
            <Button 
              onClick={() => backupMutation.mutate()}
              disabled={backupInProgress}
            >
              <Download className="h-4 w-4 mr-2" />
              {backupInProgress ? "Creating Backup..." : "Create Backup"}
            </Button>

            <Button variant="outline">
              <Upload className="h-4 w-4 mr-2" />
              Restore from Backup
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Performance Tools */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Zap className="h-5 w-5" />
            <span>Performance Tools</span>
          </CardTitle>
          <CardDescription>
            System optimization and performance enhancement tools
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-3 border rounded-lg">
              <div className="font-medium mb-2">Cache Management</div>
              <div className="text-sm text-gray-600 mb-3">
                Clear system cache to free memory and improve performance
              </div>
              <Button 
                onClick={() => clearCacheMutation.mutate()}
                disabled={clearCacheMutation.isPending}
                size="sm"
                variant="outline"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Clear Cache
              </Button>
            </div>

            <div className="p-3 border rounded-lg">
              <div className="font-medium mb-2">Database Optimization</div>
              <div className="text-sm text-gray-600 mb-3">
                Optimize database indexes and queries for better performance
              </div>
              <Button 
                onClick={() => optimizeMutation.mutate()}
                disabled={optimizeMutation.isPending}
                size="sm"
                variant="outline"
              >
                <Settings className="h-4 w-4 mr-2" />
                Optimize Database
              </Button>
            </div>
          </div>

          <Separator />

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Response Time:</span>
              <div className="font-medium">{stats?.performance?.averageResponseTime || 0}ms</div>
            </div>
            <div>
              <span className="text-gray-500">Active Connections:</span>
              <div className="font-medium">{stats?.performance?.activeConnections || 0}</div>
            </div>
            <div>
              <span className="text-gray-500">Memory Usage:</span>
              <div className="font-medium">{stats?.performance?.memoryUsage || "0 MB"}</div>
            </div>
            <div>
              <span className="text-gray-500">Cache Hit Rate:</span>
              <div className="font-medium">{stats?.performance?.cacheHitRate || 0}%</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Storage Management */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <HardDrive className="h-5 w-5" />
            <span>Storage Management</span>
          </CardTitle>
          <CardDescription>
            Monitor and manage file storage and attachments
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <div className="flex justify-between">
                <span>Total Files:</span>
                <span className="font-medium">{stats?.storage?.totalFiles || 0}</span>
              </div>
              <div className="flex justify-between">
                <span>Storage Used:</span>
                <span className="font-medium">{stats?.storage?.storageUsed || "0 MB"}</span>
              </div>
              <div className="flex justify-between">
                <span>Available:</span>
                <span className="font-medium">{stats?.storage?.storageAvailable || "Unlimited"}</span>
              </div>
              <div className="flex justify-between text-orange-600">
                <span>Unused Files:</span>
                <span className="font-medium">{stats?.storage?.unusedFiles || 0}</span>
              </div>
            </div>

            <div className="space-y-3">
              <Button variant="outline" size="sm" className="w-full">
                <FileText className="h-4 w-4 mr-2" />
                Export File List
              </Button>
              <Button variant="outline" size="sm" className="w-full">
                <Search className="h-4 w-4 mr-2" />
                Find Large Files
              </Button>
              <Button variant="outline" size="sm" className="w-full">
                <Filter className="h-4 w-4 mr-2" />
                Clean Orphaned Files
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}