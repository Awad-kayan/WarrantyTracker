import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, Brain, Zap, TrendingUp, Settings, Shield, Activity } from 'lucide-react';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

interface DeviceHealthAnalysis {
  deviceId: number;
  healthScore: number;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  failurePrediction: {
    probability: number;
    timeToFailure: number;
    confidence: number;
    mainFactors: string[];
  };
  recommendations: string[];
}

interface WorkflowRule {
  id: number;
  name: string;
  description?: string;
  triggerType: string;
  isActive: boolean;
  executionCount: number;
  lastTriggered?: string;
}

interface AIOverview {
  devices: {
    total: number;
    averageHealthScore: number;
    riskDistribution: {
      low: number;
      medium: number;
      high: number;
      critical: number;
    };
  };
  workflows: {
    totalRules: number;
    activeRules: number;
    totalExecutions: number;
  };
  insights: {
    highRiskDevices: number;
    automationRate: number;
  };
}

const AIManagement: React.FC = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [healthAnalysis, setHealthAnalysis] = useState<DeviceHealthAnalysis | null>(null);

  // Query for AI dashboard overview
  const { data: aiOverview, isLoading: overviewLoading } = useQuery<AIOverview>({
    queryKey: ['/api/ai/dashboard/overview'],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Query for workflow rules
  const { data: workflowRules, isLoading: rulesLoading } = useQuery<WorkflowRule[]>({
    queryKey: ['/api/ai/workflow/rules'],
  });

  // Mutation for creating default workflow rules
  const createDefaultRules = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/ai/workflow/create-defaults');
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Default workflow rules created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/ai/workflow/rules'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create default workflow rules",
        variant: "destructive",
      });
    }
  });

  // Mutation for analyzing device health
  const analyzeDevice = useMutation({
    mutationFn: async (deviceId: string) => {
      const res = await apiRequest('GET', `/api/ai/predictive/device-health/${deviceId}`);
      return res.json();
    },
    onSuccess: (data: DeviceHealthAnalysis) => {
      setHealthAnalysis(data);
      toast({
        title: "Analysis Complete",
        description: `Device health score: ${data.healthScore}% (${data.riskLevel} risk)`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to analyze device health",
        variant: "destructive",
      });
    }
  });

  // Mutation for generating predictive alerts
  const generateAlerts = useMutation({
    mutationFn: async (deviceId: string) => {
      const res = await apiRequest('POST', `/api/ai/predictive/generate-alerts/${deviceId}`);
      return res.json();
    },
    onSuccess: (data: any) => {
      toast({
        title: "Alerts Generated",
        description: `Generated ${data.length} predictive alerts`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to generate alerts",
        variant: "destructive",
      });
    }
  });

  const getRiskBadgeColor = (riskLevel: string) => {
    switch (riskLevel) {
      case 'low': return 'bg-green-100 text-green-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'critical': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getHealthScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    if (score >= 40) return 'text-orange-600';
    return 'text-red-600';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-2">
        <Brain className="w-8 h-8 text-blue-600" />
        <div>
          <h1 className="text-2xl font-bold">AI-Powered Device Management</h1>
          <p className="text-gray-600">Predictive maintenance and workflow automation</p>
        </div>
      </div>

      {/* AI Overview Dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Devices</CardTitle>
            <Activity className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {overviewLoading ? '...' : aiOverview?.devices.total || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              Average Health: {' '}
              <span className={getHealthScoreColor(aiOverview?.devices.averageHealthScore || 0)}>
                {aiOverview?.devices.averageHealthScore || 0}%
              </span>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">High Risk Devices</CardTitle>
            <AlertCircle className="w-4 h-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {overviewLoading ? '...' : aiOverview?.insights.highRiskDevices || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              Require immediate attention
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Workflows</CardTitle>
            <Zap className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {overviewLoading ? '...' : aiOverview?.workflows.activeRules || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              of {aiOverview?.workflows.totalRules || 0} total rules
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Automation Rate</CardTitle>
            <TrendingUp className="w-4 h-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {overviewLoading ? '...' : aiOverview?.insights.automationRate || 0}%
            </div>
            <p className="text-xs text-muted-foreground">
              Workflow efficiency
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Risk Distribution */}
      {aiOverview && (
        <Card>
          <CardHeader>
            <CardTitle>Device Risk Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {aiOverview.devices.riskDistribution.low}
                </div>
                <Badge className="bg-green-100 text-green-800">Low Risk</Badge>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-600">
                  {aiOverview.devices.riskDistribution.medium}
                </div>
                <Badge className="bg-yellow-100 text-yellow-800">Medium Risk</Badge>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">
                  {aiOverview.devices.riskDistribution.high}
                </div>
                <Badge className="bg-orange-100 text-orange-800">High Risk</Badge>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">
                  {aiOverview.devices.riskDistribution.critical}
                </div>
                <Badge className="bg-red-100 text-red-800">Critical Risk</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Device Health Analysis Tool */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Shield className="w-5 h-5" />
            <span>Device Health Analysis</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex space-x-2">
            <Input
              placeholder="Enter Device ID"
              value={selectedDeviceId}
              onChange={(e) => setSelectedDeviceId(e.target.value)}
              className="flex-1"
            />
            <Button 
              onClick={() => analyzeDevice.mutate(selectedDeviceId)}
              disabled={!selectedDeviceId || analyzeDevice.isPending}
            >
              {analyzeDevice.isPending ? 'Analyzing...' : 'Analyze Health'}
            </Button>
            <Button
              variant="outline"
              onClick={() => generateAlerts.mutate(selectedDeviceId)}
              disabled={!selectedDeviceId || generateAlerts.isPending}
            >
              {generateAlerts.isPending ? 'Generating...' : 'Generate Alerts'}
            </Button>
          </div>

          {healthAnalysis && (
            <div className="border rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">Device ID: {healthAnalysis.deviceId}</h4>
                <Badge className={getRiskBadgeColor(healthAnalysis.riskLevel)}>
                  {healthAnalysis.riskLevel.toUpperCase()} RISK
                </Badge>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Health Score</p>
                  <p className={`text-2xl font-bold ${getHealthScoreColor(healthAnalysis.healthScore)}`}>
                    {healthAnalysis.healthScore}%
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Failure Probability</p>
                  <p className="text-2xl font-bold">
                    {Math.round(healthAnalysis.failurePrediction.probability * 100)}%
                  </p>
                </div>
              </div>

              <div>
                <p className="text-sm text-gray-600 mb-2">Time to Failure</p>
                <p className="text-lg font-medium">
                  {healthAnalysis.failurePrediction.timeToFailure} days
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-600 mb-2">Main Risk Factors</p>
                <div className="flex flex-wrap gap-2">
                  {healthAnalysis.failurePrediction.mainFactors.map((factor, index) => (
                    <Badge key={index} variant="outline">{factor}</Badge>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-sm text-gray-600 mb-2">Recommendations</p>
                <ul className="space-y-1">
                  {healthAnalysis.recommendations.map((rec, index) => (
                    <li key={index} className="text-sm">• {rec}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Workflow Rules Management */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Settings className="w-5 h-5" />
              <span>Workflow Automation Rules</span>
            </div>
            <Button
              onClick={() => createDefaultRules.mutate()}
              disabled={createDefaultRules.isPending}
              size="sm"
            >
              {createDefaultRules.isPending ? 'Creating...' : 'Create Defaults'}
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {rulesLoading ? (
            <div className="text-center py-4">Loading workflow rules...</div>
          ) : workflowRules && workflowRules.length > 0 ? (
            <div className="space-y-3">
              {workflowRules.map((rule) => (
                <div key={rule.id} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium">{rule.name}</h4>
                      <p className="text-sm text-gray-600">{rule.description}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge variant={rule.isActive ? "default" : "secondary"}>
                        {rule.isActive ? "Active" : "Inactive"}
                      </Badge>
                      <Badge variant="outline">
                        {rule.executionCount} executions
                      </Badge>
                    </div>
                  </div>
                  <div className="mt-2 text-sm text-gray-600">
                    Trigger: {rule.triggerType} | 
                    Last triggered: {rule.lastTriggered ? format(new Date(rule.lastTriggered), "PPP p") : 'Never'}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              No workflow rules found. Create default rules to get started.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AIManagement;