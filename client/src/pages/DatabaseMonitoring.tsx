import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Database, 
  Activity, 
  Clock, 
  HardDrive, 
  Zap,
  AlertTriangle,
  CheckCircle,
  XCircle,
  TrendingUp,
  TrendingDown,
  Server,
  Users,
  FileText,
  BarChart3,
  RefreshCw,
  Download,
  Settings,
  Monitor
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, BarChart, Bar } from 'recharts';
import { format } from 'date-fns';

// Types for database monitoring
interface DatabaseHealth {
  overall: 'healthy' | 'warning' | 'critical';
  uptime: number;
  connections: {
    active: number;
    idle: number;
    max: number;
  };
  performance: {
    queryTime: number;
    throughput: number;
    slowQueries: number;
  };
  storage: {
    used: number;
    total: number;
    growth: number;
  };
  lastChecked: string;
}

interface DatabaseMetrics {
  timestamp: string;
  cpu: number;
  memory: number;
  disk: number;
  connections: number;
  queryTime: number;
  throughput: number;
}

interface TableStats {
  name: string;
  size: number;
  rows: number;
  growth: number;
  lastUpdated: string;
  indexUsage: number;
}

interface QueryPerformance {
  query: string;
  avgTime: number;
  totalCalls: number;
  frequency: number;
  lastExecuted: string;
}

interface BackupStatus {
  type: 'full' | 'incremental' | 'differential';
  status: 'completed' | 'running' | 'failed';
  timestamp: string;
  size: number;
  duration: number;
}

export default function DatabaseMonitoring() {
  const [selectedTimeRange, setSelectedTimeRange] = useState('24h');
  const [selectedMetric, setSelectedMetric] = useState('performance');
  const [refreshInterval, setRefreshInterval] = useState(30000);

  // Fetch database health
  const { data: health } = useQuery<DatabaseHealth>({
    queryKey: ['/api/database/health'],
    refetchInterval: 10000,
  });

  // Fetch database metrics
  const { data: metrics = [] } = useQuery<DatabaseMetrics[]>({
    queryKey: ['/api/database/metrics', selectedTimeRange],
    refetchInterval: refreshInterval,
  });

  // Fetch table statistics
  const { data: tableStats = [] } = useQuery<TableStats[]>({
    queryKey: ['/api/database/table-stats'],
    refetchInterval: 60000,
  });

  // Fetch query performance
  const { data: queryPerformance = [] } = useQuery<QueryPerformance[]>({
    queryKey: ['/api/database/query-performance'],
    refetchInterval: 60000,
  });

  // Fetch backup status
  const { data: backupStatus = [] } = useQuery<BackupStatus[]>({
    queryKey: ['/api/database/backup-status'],
    refetchInterval: 300000, // 5 minutes
  });

  const getHealthColor = (health: string) => {
    switch (health) {
      case 'healthy':
        return 'text-green-600';
      case 'warning':
        return 'text-yellow-600';
      case 'critical':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  const getHealthIcon = (health: string) => {
    switch (health) {
      case 'healthy':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
      case 'critical':
        return <XCircle className="h-5 w-5 text-red-500" />;
      default:
        return <Activity className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'running':
        return 'bg-blue-100 text-blue-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatUptime = (seconds: number) => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${days}d ${hours}h ${minutes}m`;
  };

  const formatDuration = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
    return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Database Monitoring</h1>
          <p className="text-gray-500 mt-2">Monitor database performance, health, and optimization opportunities</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={selectedTimeRange} onValueChange={setSelectedTimeRange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1h">1 hour</SelectItem>
              <SelectItem value="6h">6 hours</SelectItem>
              <SelectItem value="24h">24 hours</SelectItem>
              <SelectItem value="7d">7 days</SelectItem>
              <SelectItem value="30d">30 days</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Health Status Alert */}
      {health && health.overall !== 'healthy' && (
        <Alert className="mb-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Database health status: <span className={`font-medium ${getHealthColor(health.overall)}`}>
              {health.overall.toUpperCase()}
            </span>
            {health.overall === 'critical' && ' - Immediate attention required'}
            {health.overall === 'warning' && ' - Performance degradation detected'}
          </AlertDescription>
        </Alert>
      )}

      {/* Health Overview */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Overall Health</p>
                <div className="flex items-center gap-2 mt-1">
                  {health && getHealthIcon(health.overall)}
                  <span className={`text-lg font-bold ${health && getHealthColor(health.overall)}`}>
                    {health?.overall || 'Unknown'}
                  </span>
                </div>
              </div>
              <Database className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Uptime</p>
                <p className="text-lg font-bold">
                  {health ? formatUptime(health.uptime) : '-'}
                </p>
              </div>
              <Clock className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Connections</p>
                <p className="text-lg font-bold">
                  {health ? `${health.connections.active}/${health.connections.max}` : '-'}
                </p>
              </div>
              <Users className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Query Time</p>
                <p className="text-lg font-bold">
                  {health ? `${health.performance.queryTime}ms` : '-'}
                </p>
              </div>
              <Zap className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Storage Used</p>
                <p className="text-lg font-bold">
                  {health ? `${((health.storage.used / health.storage.total) * 100).toFixed(1)}%` : '-'}
                </p>
              </div>
              <HardDrive className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="performance" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="storage">Storage</TabsTrigger>
          <TabsTrigger value="queries">Queries</TabsTrigger>
          <TabsTrigger value="backups">Backups</TabsTrigger>
          <TabsTrigger value="optimization">Optimization</TabsTrigger>
        </TabsList>

        <TabsContent value="performance" className="space-y-6">
          {/* Performance Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Database Performance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={metrics}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="timestamp" 
                        tickFormatter={(value) => format(new Date(value), 'HH:mm')}
                      />
                      <YAxis />
                      <Tooltip 
                        labelFormatter={(value) => format(new Date(value), 'MMM dd HH:mm')}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="queryTime" 
                        stroke="#8884d8" 
                        strokeWidth={2}
                        name="Query Time (ms)"
                      />
                      <Line 
                        type="monotone" 
                        dataKey="throughput" 
                        stroke="#82ca9d" 
                        strokeWidth={2}
                        name="Throughput (q/s)"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Server className="h-5 w-5" />
                  Resource Usage
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={metrics}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="timestamp" 
                        tickFormatter={(value) => format(new Date(value), 'HH:mm')}
                      />
                      <YAxis />
                      <Tooltip 
                        labelFormatter={(value) => format(new Date(value), 'MMM dd HH:mm')}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="cpu" 
                        stackId="1"
                        stroke="#8884d8" 
                        fill="#8884d8"
                        name="CPU %"
                      />
                      <Area 
                        type="monotone" 
                        dataKey="memory" 
                        stackId="1"
                        stroke="#82ca9d" 
                        fill="#82ca9d"
                        name="Memory %"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Connection Stats */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Connection Statistics
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center">
                  <p className="text-sm text-gray-600">Active Connections</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {health?.connections.active || 0}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-600">Idle Connections</p>
                  <p className="text-2xl font-bold text-green-600">
                    {health?.connections.idle || 0}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-600">Max Connections</p>
                  <p className="text-2xl font-bold text-gray-600">
                    {health?.connections.max || 0}
                  </p>
                </div>
              </div>
              <div className="mt-4">
                <p className="text-sm text-gray-600 mb-2">Connection Usage</p>
                <Progress 
                  value={health ? (health.connections.active / health.connections.max) * 100 : 0} 
                  className="h-3"
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="storage" className="space-y-6">
          {/* Storage Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Storage</p>
                    <p className="text-2xl font-bold">
                      {health ? formatBytes(health.storage.total) : '-'}
                    </p>
                  </div>
                  <HardDrive className="h-8 w-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Used Storage</p>
                    <p className="text-2xl font-bold">
                      {health ? formatBytes(health.storage.used) : '-'}
                    </p>
                  </div>
                  <HardDrive className="h-8 w-8 text-orange-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Growth Rate</p>
                    <p className="text-2xl font-bold">
                      {health ? `${health.storage.growth}%` : '-'}
                    </p>
                  </div>
                  <TrendingUp className="h-8 w-8 text-green-500" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Table Statistics */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Table Statistics
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Table Name</th>
                      <th className="text-right p-2">Size</th>
                      <th className="text-right p-2">Rows</th>
                      <th className="text-right p-2">Growth</th>
                      <th className="text-right p-2">Index Usage</th>
                      <th className="text-right p-2">Last Updated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tableStats.map((table, index) => (
                      <tr key={index} className="border-b">
                        <td className="p-2 font-medium">{table.name}</td>
                        <td className="p-2 text-right">{formatBytes(table.size)}</td>
                        <td className="p-2 text-right">{table.rows.toLocaleString()}</td>
                        <td className="p-2 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {table.growth > 0 ? (
                              <TrendingUp className="h-3 w-3 text-green-500" />
                            ) : (
                              <TrendingDown className="h-3 w-3 text-red-500" />
                            )}
                            {table.growth.toFixed(1)}%
                          </div>
                        </td>
                        <td className="p-2 text-right">{table.indexUsage}%</td>
                        <td className="p-2 text-right text-gray-500">
                          {format(new Date(table.lastUpdated), 'MMM dd HH:mm')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="queries" className="space-y-6">
          {/* Query Performance */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Query Performance Analysis
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {queryPerformance.map((query, index) => (
                  <div key={index} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex-1">
                        <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                          {query.query.substring(0, 100)}...
                        </code>
                      </div>
                      <div className="flex gap-2 ml-4">
                        <Badge variant="outline">{query.avgTime}ms avg</Badge>
                        <Badge variant="outline">{query.totalCalls} calls</Badge>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-gray-600">Average Time</p>
                        <p className="font-medium">{query.avgTime}ms</p>
                      </div>
                      <div>
                        <p className="text-gray-600">Frequency</p>
                        <p className="font-medium">{query.frequency}/min</p>
                      </div>
                      <div>
                        <p className="text-gray-600">Last Executed</p>
                        <p className="font-medium">{format(new Date(query.lastExecuted), 'MMM dd HH:mm')}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="backups" className="space-y-6">
          {/* Backup Status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Download className="h-5 w-5" />
                Backup Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {backupStatus.map((backup, index) => (
                  <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                      <div>
                        <p className="font-medium capitalize">{backup.type} Backup</p>
                        <p className="text-sm text-gray-500">
                          {format(new Date(backup.timestamp), 'MMM dd, yyyy HH:mm')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={getStatusColor(backup.status)}>
                        {backup.status}
                      </Badge>
                      <div className="text-right text-sm">
                        <p>{formatBytes(backup.size)}</p>
                        <p className="text-gray-500">{formatDuration(backup.duration)}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="optimization" className="space-y-6">
          {/* Optimization Recommendations */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Optimization Recommendations
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="border-l-4 border-yellow-500 pl-4">
                  <h4 className="font-medium text-yellow-800">Index Optimization</h4>
                  <p className="text-sm text-gray-600">
                    Consider adding indexes to frequently queried columns to improve performance.
                  </p>
                </div>
                <div className="border-l-4 border-blue-500 pl-4">
                  <h4 className="font-medium text-blue-800">Connection Pooling</h4>
                  <p className="text-sm text-gray-600">
                    Optimize connection pool settings to reduce overhead and improve throughput.
                  </p>
                </div>
                <div className="border-l-4 border-green-500 pl-4">
                  <h4 className="font-medium text-green-800">Query Optimization</h4>
                  <p className="text-sm text-gray-600">
                    Review slow queries and consider query rewriting or adding appropriate indexes.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}