import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  Shield, 
  FileText, 
  Webhook, 
  Settings, 
  Users, 
  Activity, 
  TrendingUp, 
  AlertTriangle,
  CheckCircle,
  Clock,
  Database,
  Zap,
  Globe,
  FileBarChart,
  Cog,
  Bell,
  Lock,
  Eye
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { formatDistanceToNow } from 'date-fns';

interface SecurityStats {
  totalSessions: number;
  activeSessions: number;
  twoFactorUsers: number;
  suspiciousActivity: number;
  auditLogsCount: number;
  failedLogins: number;
}

interface ReportStats {
  totalReports: number;
  executedToday: number;
  scheduledReports: number;
  popularTypes: { type: string; count: number }[];
}

interface WebhookStats {
  totalWebhooks: number;
  activeWebhooks: number;
  totalDeliveries: number;
  successRate: number;
  failedDeliveries: number;
}

interface WorkflowStats {
  totalRules: number;
  activeRules: number;
  totalExecutions: number;
  successRate: number;
  recentExecutions: number;
}

export default function EnterpriseDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  
  // Security stats
  const { data: securityStats, isLoading: securityLoading } = useQuery<SecurityStats>({
    queryKey: ['/api/admin/security/stats'],
    refetchInterval: 30000,
  });

  // Report stats
  const { data: reportStats, isLoading: reportLoading } = useQuery<ReportStats>({
    queryKey: ['/api/reports/stats'],
    refetchInterval: 60000,
  });

  // Webhook stats
  const { data: webhookStats, isLoading: webhookLoading } = useQuery<WebhookStats>({
    queryKey: ['/api/webhooks/stats'],
    refetchInterval: 30000,
  });

  // Workflow stats
  const { data: workflowStats, isLoading: workflowLoading } = useQuery<WorkflowStats>({
    queryKey: ['/api/workflows/stats'],
    refetchInterval: 30000,
  });

  // System health
  const { data: systemHealth, isLoading: healthLoading } = useQuery({
    queryKey: ['/health'],
    refetchInterval: 15000,
  });

  // Recent audit logs
  const { data: auditLogs, isLoading: auditLoading } = useQuery({
    queryKey: ['/api/audit/logs', { limit: 10 }],
    refetchInterval: 30000,
  });

  const getHealthColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'text-green-600';
      case 'warning': return 'text-yellow-600';
      case 'critical': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getHealthIcon = (status: string) => {
    switch (status) {
      case 'healthy': return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'warning': return <AlertTriangle className="w-4 h-4 text-yellow-600" />;
      case 'critical': return <AlertTriangle className="w-4 h-4 text-red-600" />;
      default: return <Clock className="w-4 h-4 text-gray-600" />;
    }
  };

  if (securityLoading || reportLoading || webhookLoading || workflowLoading || healthLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Enterprise Dashboard</h1>
          <p className="text-gray-600">System administration and monitoring</p>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline" size="sm">
            <Settings className="w-4 h-4 mr-2" />
            Settings
          </Button>
          <Button variant="outline" size="sm">
            <FileBarChart className="w-4 h-4 mr-2" />
            Reports
          </Button>
        </div>
      </div>

      {/* System Health Alert */}
      {systemHealth?.overall === 'warning' && (
        <Alert className="border-yellow-200 bg-yellow-50">
          <AlertTriangle className="h-4 w-4 text-yellow-600" />
          <AlertDescription className="text-yellow-800">
            System health warning detected. Please check individual components.
          </AlertDescription>
        </Alert>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <Shield className="w-4 h-4 mr-2" />
              Security
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{securityStats?.activeSessions || 0}</div>
            <p className="text-xs text-gray-600">Active Sessions</p>
            <div className="flex items-center mt-2">
              <Lock className="w-3 h-3 mr-1 text-green-600" />
              <span className="text-xs text-green-600">
                {securityStats?.twoFactorUsers || 0} 2FA enabled
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <FileText className="w-4 h-4 mr-2" />
              Reports
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reportStats?.totalReports || 0}</div>
            <p className="text-xs text-gray-600">Total Reports</p>
            <div className="flex items-center mt-2">
              <TrendingUp className="w-3 h-3 mr-1 text-blue-600" />
              <span className="text-xs text-blue-600">
                {reportStats?.executedToday || 0} executed today
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <Webhook className="w-4 h-4 mr-2" />
              Webhooks
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{webhookStats?.activeWebhooks || 0}</div>
            <p className="text-xs text-gray-600">Active Webhooks</p>
            <div className="flex items-center mt-2">
              <CheckCircle className="w-3 h-3 mr-1 text-green-600" />
              <span className="text-xs text-green-600">
                {webhookStats?.successRate || 0}% success rate
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <Cog className="w-4 h-4 mr-2" />
              Workflows
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{workflowStats?.activeRules || 0}</div>
            <p className="text-xs text-gray-600">Active Rules</p>
            <div className="flex items-center mt-2">
              <Activity className="w-3 h-3 mr-1 text-purple-600" />
              <span className="text-xs text-purple-600">
                {workflowStats?.recentExecutions || 0} recent executions
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="reports">Reports</TabsTrigger>
          <TabsTrigger value="integrations">Integrations</TabsTrigger>
          <TabsTrigger value="automation">Automation</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* System Health */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Database className="w-5 h-5 mr-2" />
                  System Health
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Database</span>
                    <div className="flex items-center">
                      {getHealthIcon(systemHealth?.database)}
                      <span className={`ml-2 text-sm ${getHealthColor(systemHealth?.database)}`}>
                        {systemHealth?.database || 'Unknown'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Cache</span>
                    <div className="flex items-center">
                      {getHealthIcon(systemHealth?.cache)}
                      <span className={`ml-2 text-sm ${getHealthColor(systemHealth?.cache)}`}>
                        {systemHealth?.cache || 'Unknown'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">API</span>
                    <div className="flex items-center">
                      {getHealthIcon(systemHealth?.api)}
                      <span className={`ml-2 text-sm ${getHealthColor(systemHealth?.api)}`}>
                        {systemHealth?.api || 'Unknown'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Notifications</span>
                    <div className="flex items-center">
                      {getHealthIcon(systemHealth?.notifications)}
                      <span className={`ml-2 text-sm ${getHealthColor(systemHealth?.notifications)}`}>
                        {systemHealth?.notifications || 'Unknown'}
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Activity className="w-5 h-5 mr-2" />
                  Recent Audit Activity
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {auditLogs?.slice(0, 5).map((log: any) => (
                    <div key={log.id} className="flex items-center justify-between text-sm">
                      <div className="flex items-center">
                        <Badge variant="outline" className="mr-2">
                          {log.action}
                        </Badge>
                        <span className="text-gray-600">{log.userEmail}</span>
                      </div>
                      <span className="text-xs text-gray-500">
                        {formatDistanceToNow(new Date(log.timestamp), { addSuffix: true })}
                      </span>
                    </div>
                  ))}
                  {(!auditLogs || auditLogs.length === 0) && (
                    <div className="text-center text-gray-500 py-4">
                      No recent audit activity
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Performance Metrics */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <TrendingUp className="w-5 h-5 mr-2" />
                Performance Metrics
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">99.9%</div>
                  <div className="text-xs text-gray-600">Uptime</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">150ms</div>
                  <div className="text-xs text-gray-600">Avg Response</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">85%</div>
                  <div className="text-xs text-gray-600">Cache Hit Rate</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-orange-600">0.1%</div>
                  <div className="text-xs text-gray-600">Error Rate</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Authentication Security</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Total Sessions</span>
                    <span className="font-medium">{securityStats?.totalSessions || 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Active Sessions</span>
                    <span className="font-medium">{securityStats?.activeSessions || 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">2FA Enabled Users</span>
                    <span className="font-medium">{securityStats?.twoFactorUsers || 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Failed Logins (24h)</span>
                    <span className="font-medium text-red-600">{securityStats?.failedLogins || 0}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Audit & Monitoring</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Audit Log Entries</span>
                    <span className="font-medium">{securityStats?.auditLogsCount || 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Suspicious Activity</span>
                    <span className="font-medium text-yellow-600">{securityStats?.suspiciousActivity || 0}</span>
                  </div>
                  <div className="mt-4">
                    <Button size="sm" className="w-full">
                      <Eye className="w-4 h-4 mr-2" />
                      View Full Audit Log
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="reports" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Report Statistics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Total Reports</span>
                    <span className="font-medium">{reportStats?.totalReports || 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Executed Today</span>
                    <span className="font-medium">{reportStats?.executedToday || 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Scheduled Reports</span>
                    <span className="font-medium">{reportStats?.scheduledReports || 0}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Popular Report Types</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {reportStats?.popularTypes?.map((type, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <span className="text-sm capitalize">{type.type}</span>
                      <span className="font-medium">{type.count}</span>
                    </div>
                  ))}
                  {(!reportStats?.popularTypes || reportStats.popularTypes.length === 0) && (
                    <div className="text-center text-gray-500 py-4">
                      No report data available
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="integrations" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Webhook Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Total Webhooks</span>
                    <span className="font-medium">{webhookStats?.totalWebhooks || 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Active Webhooks</span>
                    <span className="font-medium">{webhookStats?.activeWebhooks || 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Success Rate</span>
                    <span className="font-medium text-green-600">{webhookStats?.successRate || 0}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Failed Deliveries</span>
                    <span className="font-medium text-red-600">{webhookStats?.failedDeliveries || 0}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Integration Health</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Total Deliveries</span>
                    <span className="font-medium">{webhookStats?.totalDeliveries || 0}</span>
                  </div>
                  <div className="mt-4">
                    <Button size="sm" className="w-full">
                      <Webhook className="w-4 h-4 mr-2" />
                      Manage Webhooks
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="automation" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Workflow Statistics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Total Rules</span>
                    <span className="font-medium">{workflowStats?.totalRules || 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Active Rules</span>
                    <span className="font-medium">{workflowStats?.activeRules || 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Success Rate</span>
                    <span className="font-medium text-green-600">{workflowStats?.successRate || 0}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Recent Executions</span>
                    <span className="font-medium">{workflowStats?.recentExecutions || 0}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Automation Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Total Executions</span>
                    <span className="font-medium">{workflowStats?.totalExecutions || 0}</span>
                  </div>
                  <div className="mt-4">
                    <Button size="sm" className="w-full">
                      <Cog className="w-4 h-4 mr-2" />
                      Manage Workflows
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}