import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  Clock,
  Zap,
  Activity,
  Calendar,
  BarChart3,
  PieChart,
  LineChart,
  RefreshCw
} from 'lucide-react';
import { LineChart as RechartsLineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart as RechartsPieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import { format } from 'date-fns';

// Types for predictive analytics
interface PredictiveInsight {
  id: string;
  type: 'device_delay' | 'warranty_expiry' | 'technician_overload' | 'seasonal_trend' | 'failure_pattern';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  recommendation: string;
  confidence: number;
  affectedEntities: string[];
  predictedDate?: string;
  impact: {
    devices: number;
    customers: number;
    revenue: number;
  };
  createdAt: string;
  validUntil: string;
}

interface PeriodComparison {
  metric: string;
  currentPeriod: {
    value: number;
    period: string;
    startDate: string;
    endDate: string;
  };
  previousPeriod: {
    value: number;
    period: string;
    startDate: string;
    endDate: string;
  };
  change: {
    absolute: number;
    percentage: number;
    trend: 'up' | 'down' | 'stable';
  };
  analysis: string;
}

interface SeasonalTrend {
  metric: string;
  season: 'spring' | 'summer' | 'fall' | 'winter';
  historicalAverage: number;
  currentValue: number;
  deviation: number;
  pattern: 'increasing' | 'decreasing' | 'stable' | 'cyclical';
}

interface DeviceFailurePattern {
  model: string;
  vendor: string;
  failureRate: number;
  avgRepairTime: number;
  commonIssues: string[];
  riskScore: number;
  recommendations: string[];
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

export default function Analytics() {
  const [selectedTimeRange, setSelectedTimeRange] = useState('30d');
  const [selectedMetric, setSelectedMetric] = useState('devices');
  const [refreshInterval, setRefreshInterval] = useState(30000);

  // Fetch predictive insights
  const { data: insights = [] } = useQuery<PredictiveInsight[]>({
    queryKey: ['/api/analytics/predictive-insights'],
    refetchInterval: refreshInterval,
  });

  // Fetch period comparisons
  const { data: periodComparisons = [] } = useQuery<PeriodComparison[]>({
    queryKey: ['/api/analytics/period-comparisons', selectedTimeRange],
    refetchInterval: refreshInterval,
  });

  // Fetch seasonal trends
  const { data: seasonalTrends = [] } = useQuery<SeasonalTrend[]>({
    queryKey: ['/api/analytics/seasonal-trends'],
    refetchInterval: refreshInterval,
  });

  // Fetch device failure patterns
  const { data: failurePatterns = [] } = useQuery<DeviceFailurePattern[]>({
    queryKey: ['/api/analytics/device-failure-patterns'],
    refetchInterval: refreshInterval,
  });

  // Fetch analytics dashboard data
  const { data: dashboardData } = useQuery({
    queryKey: ['/api/analytics/dashboard', selectedTimeRange],
    refetchInterval: refreshInterval,
  });

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'high':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low':
        return 'bg-green-100 text-green-800 border-green-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
      case 'high':
        return <AlertTriangle className="h-4 w-4" />;
      case 'medium':
        return <Clock className="h-4 w-4" />;
      case 'low':
        return <Activity className="h-4 w-4" />;
      default:
        return <Activity className="h-4 w-4" />;
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="h-4 w-4 text-green-500" />;
      case 'down':
        return <TrendingDown className="h-4 w-4 text-red-500" />;
      default:
        return <Activity className="h-4 w-4 text-gray-500" />;
    }
  };

  const formatPercentage = (value: number) => {
    return `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`;
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(value);
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Predictive Analytics</h1>
          <p className="text-gray-500 mt-2">AI-powered insights and forecasting for your warranty management system</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={selectedTimeRange} onValueChange={setSelectedTimeRange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">7 days</SelectItem>
              <SelectItem value="30d">30 days</SelectItem>
              <SelectItem value="90d">90 days</SelectItem>
              <SelectItem value="1y">1 year</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      <Tabs defaultValue="insights" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="insights">Insights</TabsTrigger>
          <TabsTrigger value="comparisons">Comparisons</TabsTrigger>
          <TabsTrigger value="trends">Trends</TabsTrigger>
          <TabsTrigger value="patterns">Patterns</TabsTrigger>
        </TabsList>

        <TabsContent value="insights" className="space-y-6">
          {/* Insights Overview */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Critical Insights</p>
                    <p className="text-2xl font-bold text-red-600">
                      {insights.filter(i => i.severity === 'critical').length}
                    </p>
                  </div>
                  <AlertTriangle className="h-8 w-8 text-red-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">High Priority</p>
                    <p className="text-2xl font-bold text-orange-600">
                      {insights.filter(i => i.severity === 'high').length}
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
                    <p className="text-sm font-medium text-gray-600">Medium Priority</p>
                    <p className="text-2xl font-bold text-yellow-600">
                      {insights.filter(i => i.severity === 'medium').length}
                    </p>
                  </div>
                  <Clock className="h-8 w-8 text-yellow-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Low Priority</p>
                    <p className="text-2xl font-bold text-green-600">
                      {insights.filter(i => i.severity === 'low').length}
                    </p>
                  </div>
                  <Activity className="h-8 w-8 text-green-500" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Insights List */}
          <div className="space-y-4">
            {insights.map((insight) => (
              <Card key={insight.id}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0">
                        {getSeverityIcon(insight.severity)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-lg font-semibold text-gray-900">{insight.title}</h3>
                          <Badge className={getSeverityColor(insight.severity)}>
                            {insight.severity}
                          </Badge>
                          <Badge variant="outline">
                            {insight.confidence}% confidence
                          </Badge>
                        </div>
                        <p className="text-gray-600 mb-3">{insight.description}</p>
                        <div className="bg-blue-50 p-3 rounded-lg mb-3">
                          <p className="text-sm font-medium text-blue-900 mb-1">Recommendation:</p>
                          <p className="text-sm text-blue-800">{insight.recommendation}</p>
                        </div>
                        <div className="grid grid-cols-3 gap-4 text-sm">
                          <div>
                            <p className="font-medium text-gray-600">Impact on Devices</p>
                            <p className="text-lg font-bold">{insight.impact.devices}</p>
                          </div>
                          <div>
                            <p className="font-medium text-gray-600">Affected Customers</p>
                            <p className="text-lg font-bold">{insight.impact.customers}</p>
                          </div>
                          <div>
                            <p className="font-medium text-gray-600">Revenue Impact</p>
                            <p className="text-lg font-bold">{formatCurrency(insight.impact.revenue)}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="text-right text-sm text-gray-500">
                      <p>Generated: {format(new Date(insight.createdAt), 'MMM dd, yyyy')}</p>
                      <p>Valid until: {format(new Date(insight.validUntil), 'MMM dd, yyyy')}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="comparisons" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {periodComparisons.map((comparison, index) => (
              <Card key={index}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    {getTrendIcon(comparison.change.trend)}
                    {comparison.metric}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center">
                        <p className="text-sm text-gray-600">Current Period</p>
                        <p className="text-2xl font-bold">{comparison.currentPeriod.value.toLocaleString()}</p>
                        <p className="text-xs text-gray-500">
                          {format(new Date(comparison.currentPeriod.startDate), 'MMM dd')} - {format(new Date(comparison.currentPeriod.endDate), 'MMM dd')}
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-sm text-gray-600">Previous Period</p>
                        <p className="text-2xl font-bold">{comparison.previousPeriod.value.toLocaleString()}</p>
                        <p className="text-xs text-gray-500">
                          {format(new Date(comparison.previousPeriod.startDate), 'MMM dd')} - {format(new Date(comparison.previousPeriod.endDate), 'MMM dd')}
                        </p>
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-2 mb-2">
                        {getTrendIcon(comparison.change.trend)}
                        <span className={`text-lg font-bold ${
                          comparison.change.trend === 'up' ? 'text-green-600' : 
                          comparison.change.trend === 'down' ? 'text-red-600' : 'text-gray-600'
                        }`}>
                          {formatPercentage(comparison.change.percentage)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">{comparison.analysis}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="trends" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {seasonalTrends.map((trend, index) => (
              <Card key={index}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-5 w-5" />
                    {trend.metric} - {trend.season}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-600">Historical Average</p>
                        <p className="text-2xl font-bold">{trend.historicalAverage.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Current Value</p>
                        <p className="text-2xl font-bold">{trend.currentValue.toLocaleString()}</p>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-2">Deviation from Average</p>
                      <div className="flex items-center gap-2">
                        <Progress 
                          value={Math.abs(trend.deviation)} 
                          className="flex-1"
                        />
                        <span className={`text-sm font-medium ${
                          trend.deviation > 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {formatPercentage(trend.deviation)}
                        </span>
                      </div>
                    </div>
                    <div>
                      <Badge variant="outline" className="capitalize">
                        {trend.pattern}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="patterns" className="space-y-6">
          <div className="space-y-6">
            {failurePatterns.map((pattern, index) => (
              <Card key={index}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>{pattern.model} ({pattern.vendor})</span>
                    <Badge 
                      variant={pattern.riskScore > 70 ? 'destructive' : pattern.riskScore > 40 ? 'secondary' : 'outline'}
                    >
                      Risk: {pattern.riskScore}%
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div>
                      <h4 className="font-medium mb-2">Failure Statistics</h4>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Failure Rate:</span>
                          <span className="text-sm font-medium">{pattern.failureRate.toFixed(1)}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Avg Repair Time:</span>
                          <span className="text-sm font-medium">{pattern.avgRepairTime} days</span>
                        </div>
                      </div>
                    </div>
                    <div>
                      <h4 className="font-medium mb-2">Common Issues</h4>
                      <div className="space-y-1">
                        {pattern.commonIssues.map((issue, i) => (
                          <Badge key={i} variant="outline" className="text-xs">
                            {issue}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h4 className="font-medium mb-2">Recommendations</h4>
                      <ul className="text-sm text-gray-600 space-y-1">
                        {pattern.recommendations.map((rec, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-blue-500">•</span>
                            <span>{rec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}