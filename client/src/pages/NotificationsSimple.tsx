import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Bell, 
  Mail, 
  Clock, 
  AlertTriangle, 
  CheckCircle,
  Settings,
  Users,
  Send,
  Calendar
} from "lucide-react";

interface NotificationSettings {
  emailEnabled: boolean;
  adminEmail: string;
  thresholds: {
    delayedDays: number;
    warrantyExpiryDays: number;
    overdueTicketDays: number;
  };
  schedules: {
    dailyDigestTime: string;
    weeklyDigestDay: number;
    delayedDeviceCheck: string;
  };
}

interface NotificationStats {
  totalSent: number;
  sentToday: number;
  delayedDevices: number;
  overdueTickets: number;
  expiringWarranties: number;
}

export function NotificationsSimple() {
  const [settings, setSettings] = useState<NotificationSettings>({
    emailEnabled: true,
    adminEmail: 'admin@nsea.local',
    thresholds: {
      delayedDays: 10,
      warrantyExpiryDays: 30,
      overdueTicketDays: 7,
    },
    schedules: {
      dailyDigestTime: '09:00',
      weeklyDigestDay: 1,
      delayedDeviceCheck: '10:00',
    },
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch notification statistics
  const { data: stats, isLoading: statsLoading } = useQuery<NotificationStats>({
    queryKey: ["/api/notifications/stats"],
    queryFn: async () => {
      try {
        const response = await apiRequest("GET", "/api/notifications/stats");
        return response;
      } catch (error) {
        console.error("Stats error:", error);
        return {
          totalSent: 0,
          sentToday: 0,
          delayedDevices: 0,
          overdueTickets: 0,
          expiringWarranties: 0,
        };
      }
    },
  });

  // Fetch current settings
  const { data: currentSettings } = useQuery<NotificationSettings>({
    queryKey: ["/api/notifications/settings"],
    queryFn: async () => {
      try {
        const response = await apiRequest("GET", "/api/notifications/settings");
        return response;
      } catch (error) {
        console.error("Settings error:", error);
        return settings;
      }
    },
  });

  // Update settings when fetched
  useEffect(() => {
    if (currentSettings) {
      setSettings(currentSettings);
    }
  }, [currentSettings]);

  // Save settings mutation
  const saveSettingsMutation = useMutation({
    mutationFn: async (newSettings: NotificationSettings) => {
      return await apiRequest("PUT", "/api/notifications/settings", newSettings);
    },
    onSuccess: () => {
      toast({
        title: "Settings Saved",
        description: "Notification settings have been updated successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save settings",
        variant: "destructive",
      });
    },
  });

  // Test email mutation
  const testEmailMutation = useMutation({
    mutationFn: async (email: string) => {
      return await apiRequest("POST", "/api/notifications/test-email", { email });
    },
    onSuccess: () => {
      toast({
        title: "Test Email Sent",
        description: "Check your email inbox for the test notification.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send test email",
        variant: "destructive",
      });
    },
  });

  const handleSaveSettings = () => {
    saveSettingsMutation.mutate(settings);
  };

  const handleTestEmail = () => {
    testEmailMutation.mutate(settings.adminEmail);
  };

  if (statsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading notification settings...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Gradient Background */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-rose-600 via-pink-600 to-purple-700 p-8 text-white shadow-2xl">
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-12 -translate-x-12"></div>
        
        <div className="relative z-10 flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold tracking-tight mb-2 bg-gradient-to-r from-white to-rose-100 bg-clip-text text-transparent">
              Notification Settings
            </h1>
            <p className="text-rose-100 text-lg">
              Configure email notifications and alert thresholds
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Badge className="bg-white/20 backdrop-blur-sm border-white/30 text-white">
              {stats?.totalSent || 0} sent today
            </Badge>
          </div>
        </div>
      </div>

      {/* Statistics Overview */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Mail className="h-4 w-4 text-blue-500" />
              <div>
                <p className="text-sm font-medium">Total Sent</p>
                <p className="text-2xl font-bold">{stats?.totalSent || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Send className="h-4 w-4 text-green-500" />
              <div>
                <p className="text-sm font-medium">Sent Today</p>
                <p className="text-2xl font-bold">{stats?.sentToday || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-4 w-4 text-orange-500" />
              <div>
                <p className="text-sm font-medium">Delayed Devices</p>
                <p className="text-2xl font-bold">{stats?.delayedDevices || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4 text-red-500" />
              <div>
                <p className="text-sm font-medium">Overdue Tickets</p>
                <p className="text-2xl font-bold">{stats?.overdueTickets || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Calendar className="h-4 w-4 text-purple-500" />
              <div>
                <p className="text-sm font-medium">Expiring Warranties</p>
                <p className="text-2xl font-bold">{stats?.expiringWarranties || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Email Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Mail className="h-5 w-5" />
            <span>Email Configuration</span>
          </CardTitle>
          <CardDescription>
            Configure email notifications and delivery settings
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="email-enabled">Enable Email Notifications</Label>
              <p className="text-sm text-gray-500">Receive automated email alerts</p>
            </div>
            <Switch
              id="email-enabled"
              checked={settings.emailEnabled}
              onCheckedChange={(checked) => setSettings(prev => ({ ...prev, emailEnabled: checked }))}
            />
          </div>

          <Separator />

          <div className="space-y-2">
            <Label htmlFor="admin-email">Admin Email Address</Label>
            <Input
              id="admin-email"
              type="email"
              value={settings.adminEmail}
              onChange={(e) => setSettings(prev => ({ ...prev, adminEmail: e.target.value }))}
              placeholder="admin@example.com"
            />
          </div>

          <div className="flex space-x-2">
            <Button 
              onClick={handleTestEmail} 
              variant="outline"
              disabled={testEmailMutation.isPending}
            >
              <Send className="h-4 w-4 mr-2" />
              {testEmailMutation.isPending ? "Sending..." : "Send Test Email"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Alert Thresholds */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <AlertTriangle className="h-5 w-5" />
            <span>Alert Thresholds</span>
          </CardTitle>
          <CardDescription>
            Configure when to trigger different types of notifications
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="delayed-days">Delayed Device Threshold (Days)</Label>
              <Input
                id="delayed-days"
                type="number"
                value={settings.thresholds?.delayedDays || 10}
                onChange={(e) => setSettings(prev => ({
                  ...prev,
                  thresholds: { ...prev.thresholds, delayedDays: parseInt(e.target.value) }
                }))}
                min="1"
                max="30"
              />
              <p className="text-xs text-gray-500">Days before marking device as delayed</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="warranty-days">Warranty Expiry Alert (Days)</Label>
              <Input
                id="warranty-days"
                type="number"
                value={settings.thresholds?.warrantyExpiryDays || 30}
                onChange={(e) => setSettings(prev => ({
                  ...prev,
                  thresholds: { ...prev.thresholds, warrantyExpiryDays: parseInt(e.target.value) }
                }))}
                min="1"
                max="90"
              />
              <p className="text-xs text-gray-500">Days before warranty expires</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="overdue-days">Overdue Ticket Threshold (Days)</Label>
              <Input
                id="overdue-days"
                type="number"
                value={settings.thresholds?.overdueTicketDays || 7}
                onChange={(e) => setSettings(prev => ({
                  ...prev,
                  thresholds: { ...prev.thresholds, overdueTicketDays: parseInt(e.target.value) }
                }))}
                min="1"
                max="30"
              />
              <p className="text-xs text-gray-500">Days before marking ticket as overdue</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Schedule Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Clock className="h-5 w-5" />
            <span>Notification Schedule</span>
          </CardTitle>
          <CardDescription>
            Configure when automated notifications are sent
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="daily-time">Daily Digest Time</Label>
              <Input
                id="daily-time"
                type="time"
                value={settings.schedules?.dailyDigestTime || '09:00'}
                onChange={(e) => setSettings(prev => ({
                  ...prev,
                  schedules: { ...prev.schedules, dailyDigestTime: e.target.value }
                }))}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="weekly-day">Weekly Digest Day</Label>
              <select 
                id="weekly-day"
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                value={settings.schedules?.weeklyDigestDay || 1}
                onChange={(e) => setSettings(prev => ({
                  ...prev,
                  schedules: { ...prev.schedules, weeklyDigestDay: parseInt(e.target.value) }
                }))}
              >
                <option value={1}>Monday</option>
                <option value={2}>Tuesday</option>
                <option value={3}>Wednesday</option>
                <option value={4}>Thursday</option>
                <option value={5}>Friday</option>
                <option value={6}>Saturday</option>
                <option value={0}>Sunday</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="check-time">Delayed Device Check Time</Label>
              <Input
                id="check-time"
                type="time"
                value={settings.schedules?.delayedDeviceCheck || '10:00'}
                onChange={(e) => setSettings(prev => ({
                  ...prev,
                  schedules: { ...prev.schedules, delayedDeviceCheck: e.target.value }
                }))}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex justify-end space-x-2">
        <Button 
          onClick={handleSaveSettings}
          disabled={saveSettingsMutation.isPending}
        >
          <CheckCircle className="h-4 w-4 mr-2" />
          {saveSettingsMutation.isPending ? "Saving..." : "Save Settings"}
        </Button>
      </div>
    </div>
  );
}

export default NotificationsSimple;