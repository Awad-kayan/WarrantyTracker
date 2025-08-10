import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RefreshCw, TrendingUp, AlertTriangle, CheckCircle, Brain, BarChart3 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface AIInsights {
  commonIssues: {
    issue: string;
    frequency: number;
    suggestedSolution: string;
  }[];
  vendorPerformance: {
    vendorName: string;
    avgRepairTime: number;
    successRate: number;
    recommendation: string;
  }[];
  predictedTimelines: {
    deviceId: number;
    estimatedCompletion: string;
    confidence: number;
  }[];
  recommendations: string[];
  summary: string;
}

interface DeviceTrends {
  trends: string[];
  insights: string[];
  alerts: string[];
}

export default function AIInsightsPage() {
  const [timeframe, setTimeframe] = useState<'week' | 'month' | 'quarter'>('month');
  const { toast } = useToast();

  const { data: insights, isLoading: insightsLoading, refetch: refetchInsights } = useQuery<AIInsights>({
    queryKey: ['/api/ai/insights'],
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const { data: trends, isLoading: trendsLoading, refetch: refetchTrends } = useQuery<DeviceTrends>({
    queryKey: ['/api/ai/trends', timeframe],
    staleTime: 5 * 60 * 1000,
  });

  const handleRefresh = async () => {
    try {
      await Promise.all([refetchInsights(), refetchTrends()]);
      toast({
        title: "تم التحديث",
        description: "تم تحديث التحليلات الذكية بنجاح",
      });
    } catch (error) {
      toast({
        title: "خطأ",
        description: "فشل في تحديث التحليلات",
        variant: "destructive",
      });
    }
  };

  const isLoading = insightsLoading || trendsLoading;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">AI Analytics</h1>
          <p className="text-gray-600 mt-1">تحليلات ذكية مدعومة بالذكاء الاصطناعي</p>
        </div>
        <div className="flex gap-2">
          <Select value={timeframe} onValueChange={(value: 'week' | 'month' | 'quarter') => setTimeframe(value)}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">أسبوع واحد</SelectItem>
              <SelectItem value="month">شهر واحد</SelectItem>
              <SelectItem value="quarter">ثلاثة أشهر</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={handleRefresh} disabled={isLoading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            تحديث
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="h-3 bg-gray-200 rounded"></div>
                  <div className="h-3 bg-gray-200 rounded w-5/6"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Tabs defaultValue="insights" className="space-y-6">
          <TabsList>
            <TabsTrigger value="insights" className="flex items-center gap-2">
              <Brain className="w-4 h-4" />
              التحليلات الذكية
            </TabsTrigger>
            <TabsTrigger value="trends" className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              الاتجاهات والتوقعات
            </TabsTrigger>
          </TabsList>

          <TabsContent value="insights" className="space-y-6">
            {/* Summary */}
            {insights?.summary && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Brain className="w-5 h-5 text-blue-600" />
                    ملخص التحليلات
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-700 leading-relaxed">{insights.summary}</p>
                </CardContent>
              </Card>
            )}

            {/* Common Issues */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-orange-600" />
                  المشاكل الشائعة
                </CardTitle>
                <CardDescription>
                  تحليل أكثر المشاكل تكراراً والحلول المقترحة
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {insights?.commonIssues?.map((issue, index) => (
                    <div key={index} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-gray-900">{issue.issue}</h4>
                        <Badge variant="secondary">{issue.frequency} مرة</Badge>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">{issue.suggestedSolution}</p>
                      <Progress value={(issue.frequency / Math.max(...(insights?.commonIssues?.map(i => i.frequency) || [1]))) * 100} className="h-2" />
                    </div>
                  )) || (
                    <p className="text-gray-500 text-center py-4">لا توجد بيانات كافية لتحليل المشاكل</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Vendor Performance */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-green-600" />
                  أداء الموردين
                </CardTitle>
                <CardDescription>
                  تحليل أداء الموردين وأوقات الإصلاح
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {insights?.vendorPerformance?.map((vendor, index) => (
                    <div key={index} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-gray-900">{vendor.vendorName}</h4>
                        <div className="flex gap-2">
                          <Badge variant={vendor.successRate >= 80 ? "default" : "secondary"}>
                            {vendor.successRate}% نجاح
                          </Badge>
                          <Badge variant="outline">{vendor.avgRepairTime} يوم</Badge>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600">{vendor.recommendation}</p>
                      <Progress value={vendor.successRate} className="h-2 mt-2" />
                    </div>
                  )) || (
                    <p className="text-gray-500 text-center py-4">لا توجد بيانات كافية لتحليل أداء الموردين</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Predicted Timelines */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-blue-600" />
                  التوقعات الزمنية
                </CardTitle>
                <CardDescription>
                  توقعات إنجاز الأجهزة الحالية
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {insights?.predictedTimelines?.map((prediction, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded">
                      <div>
                        <span className="font-medium">جهاز #{prediction.deviceId}</span>
                        <p className="text-sm text-gray-600">
                          التاريخ المتوقع: {new Date(prediction.estimatedCompletion).toLocaleDateString('ar-SA')}
                        </p>
                      </div>
                      <Badge variant={prediction.confidence >= 80 ? "default" : "secondary"}>
                        ثقة {prediction.confidence}%
                      </Badge>
                    </div>
                  )) || (
                    <p className="text-gray-500 text-center py-4">لا توجد أجهزة قيد المعالجة حالياً</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Recommendations */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="w-5 h-5 text-purple-600" />
                  التوصيات الذكية
                </CardTitle>
                <CardDescription>
                  اقتراحات لتحسين العمليات
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {insights?.recommendations?.map((recommendation, index) => (
                    <div key={index} className="flex items-start gap-2 p-3 bg-blue-50 rounded-lg">
                      <CheckCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                      <p className="text-sm text-gray-700">{recommendation}</p>
                    </div>
                  )) || (
                    <p className="text-gray-500 text-center py-4">لا توجد توصيات متاحة</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="trends" className="space-y-6">
            {/* Trends */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">الاتجاهات</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {trends?.trends?.map((trend, index) => (
                      <div key={index} className="flex items-start gap-2">
                        <TrendingUp className="w-4 h-4 text-green-600 mt-1 flex-shrink-0" />
                        <p className="text-sm text-gray-700">{trend}</p>
                      </div>
                    )) || (
                      <p className="text-gray-500 text-sm">لا توجد اتجاهات متاحة</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">الرؤى التحليلية</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {trends?.insights?.map((insight, index) => (
                      <div key={index} className="flex items-start gap-2">
                        <Brain className="w-4 h-4 text-blue-600 mt-1 flex-shrink-0" />
                        <p className="text-sm text-gray-700">{insight}</p>
                      </div>
                    )) || (
                      <p className="text-gray-500 text-sm">لا توجد رؤى متاحة</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">التنبيهات</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {trends?.alerts?.map((alert, index) => (
                      <div key={index} className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-orange-600 mt-1 flex-shrink-0" />
                        <p className="text-sm text-gray-700">{alert}</p>
                      </div>
                    )) || (
                      <p className="text-gray-500 text-sm">لا توجد تنبيهات</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}