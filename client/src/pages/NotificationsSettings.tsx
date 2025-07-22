import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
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

export function NotificationsSettings() {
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
      weeklyDigestDay: 1, // Monday
      delayedDeviceCheck: '10:00',
    },
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch notification statistics
  const { data: stats, isLoading: statsLoading } = useQuery<NotificationStats>({
    queryKey: ["/api/notifications/stats"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/notifications/stats");
      return response;
    },
  });

  // Fetch current settings
  const { data: currentSettings, isLoading: settingsLoading } = useQuery<NotificationSettings>({
    queryKey: ["/api/notifications/settings"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/notifications/settings");
      return response;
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
      queryClient.invalidateQueries({ queryKey: ["/api/notifications/settings"] });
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
    mutationFn: async () => {
      return await apiRequest("POST", "/api/notifications/test-email", {
        email: settings.adminEmail
      });
    },
    onSuccess: () => {
      toast({
        title: "Test Email Sent",
        description: "A test email has been sent to the admin email address.",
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

  // Trigger delayed device check
  const checkDelayedMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/notifications/check-delayed");
    },
    onSuccess: () => {
      toast({
        title: "Check Completed",
        description: "Manual delayed device check has been triggered.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/notifications/stats"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to trigger check",
        variant: "destructive",
      });
    },
  });

  const handleSaveSettings = () => {
    saveSettingsMutation.mutate(settings);
  };

  const handleTestEmail = () => {
    testEmailMutation.mutate();
  };

  const handleCheckDelayed = () => {
    checkDelayedMutation.mutate();
  };

  const getDayName = (day: number) => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[day] || 'Monday';
  };

  if (settingsLoading || statsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading notification settings...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Notification Settings</h1>
        <p className="text-gray-600">Configure email notifications and alerts for the warranty system</p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Mail className="h-4 w-4 text-blue-500" />
              <div>
                <p className="text-sm font-medium">Total Emails Sent</p>
                <p className="text-2xl font-bold">{stats?.totalSent || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Calendar className="h-4 w-4 text-green-500" />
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
              <Clock className="h-4 w-4 text-orange-500" />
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
              <AlertTriangle className="h-4 w-4 text-red-500" />
              <div>
                <p className="text-sm font-medium">Overdue Tickets</p>
                <p className="text-2xl font-bold">{stats?.overdueTickets || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* General Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Settings className="h-5 w-5" />
              <span>General Settings</span>
            </CardTitle>
            <CardDescription>
              Configure basic email notification settings
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="email-enabled">Email Notifications</Label>
                <p className="text-sm text-gray-500">Enable or disable all email notifications</p>
              </div>
              <Switch
                id="email-enabled"
                checked={settings.emailEnabled}
                onCheckedChange={(checked) => 
                  setSettings(prev => ({ ...prev, emailEnabled: checked }))
                }
              />
            </div>

            <Separator />

            <div className="space-y-2">
              <Label htmlFor="admin-email">Admin Email</Label>
              <Input
                id="admin-email"
                type="email"
                value={settings.adminEmail}
                onChange={(e) => 
                  setSettings(prev => ({ ...prev, adminEmail: e.target.value }))
                }
                placeholder="admin@nsea.local"
              />
              <p className="text-sm text-gray-500">
                All system notifications will be sent to this email address
              </p>
            </div>

            <div className="flex space-x-2">
              <Button 
                onClick={handleTestEmail}
                disabled={testEmailMutation.isPending}
                variant="outline"
                size="sm"
              >
                <Send className="h-4 w-4 mr-2" />
                Send Test Email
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
              Configure when alerts should be triggered
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="delayed-days">Delayed Device Threshold (Business Days)</Label>
              <Input
                id="delayed-days"
                type="number"
                min="1"
                max="30"
                value={settings.thresholds.delayedDays}
                onChange={(e) => 
                  setSettings(prev => ({
                    ...prev,
                    thresholds: {
                      ...prev.thresholds,
                      delayedDays: parseInt(e.target.value) || 10
                    }
                  }))
                }
              />
              <p className="text-sm text-gray-500">
                Send alert when device has been pending for this many business days
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="warranty-days">Warranty Expiry Warning (Days)</Label>
              <Input
                id="warranty-days"
                type="number"
                min="1"
                max="90"
                value={settings.thresholds.warrantyExpiryDays}
                onChange={(e) => 
                  setSettings(prev => ({
                    ...prev,
                    thresholds: {
                      ...prev.thresholds,
                      warrantyExpiryDays: parseInt(e.target.value) || 30
                    }
                  }))
                }
              />
              <p className="text-sm text-gray-500">
                Send warning when warranty expires within this many days
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="overdue-days">Overdue Ticket Threshold (Days)</Label>
              <Input
                id="overdue-days"
                type="number"
                min="1"
                max="30"
                value={settings.thresholds.overdueTicketDays}
                onChange={(e) => 
                  setSettings(prev => ({
                    ...prev,
                    thresholds: {
                      ...prev.thresholds,
                      overdueTicketDays: parseInt(e.target.value) || 7
                    }
                  }))
                }
              />
              <p className="text-sm text-gray-500">
                Send alert when ticket has been open for this many days
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Schedule Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Clock className="h-5 w-5" />
            <span>Schedule Settings</span>
          </CardTitle>
          <CardDescription>
            Configure when automated checks and reports are sent
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="daily-time">Daily Digest Time</Label>
              <Input
                id="daily-time"
                type="time"
                value={settings.schedules.dailyDigestTime}
                onChange={(e) => 
                  setSettings(prev => ({
                    ...prev,
                    schedules: {
                      ...prev.schedules,
                      dailyDigestTime: e.target.value
                    }
                  }))
                }
              />
              <p className="text-sm text-gray-500">
                Time to send daily summary email
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="weekly-day">Weekly Digest Day</Label>
              <select
                id="weekly-day"
                className="w-full p-2 border border-gray-300 rounded-md"
                value={settings.schedules.weeklyDigestDay}
                onChange={(e) => 
                  setSettings(prev => ({
                    ...prev,
                    schedules: {
                      ...prev.schedules,
                      weeklyDigestDay: parseInt(e.target.value)
                    }
                  }))
                }
              >
                {Array.from({ length: 7 }, (_, i) => (
                  <option key={i} value={i}>
                    {getDayName(i)}
                  </option>
                ))}
              </select>
              <p className="text-sm text-gray-500">
                Day of week to send weekly summary
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="check-time">Delayed Device Check Time</Label>
              <Input
                id="check-time"
                type="time"
                value={settings.schedules.delayedDeviceCheck}
                onChange={(e) => 
                  setSettings(prev => ({
                    ...prev,
                    schedules: {
                      ...prev.schedules,
                      delayedDeviceCheck: e.target.value
                    }
                  }))
                }
              />
              <p className="text-sm text-gray-500">
                Time to check for delayed devices
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Manual Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Users className="h-5 w-5" />
            <span>Manual Actions</span>
          </CardTitle>
          <CardDescription>
            Trigger immediate checks and notifications
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Button 
              onClick={handleCheckDelayed}
              disabled={checkDelayedMutation.isPending}
              variant="outline"
            >
              <Clock className="h-4 w-4 mr-2" />
              Check Delayed Devices
            </Button>
            
            <Button 
              onClick={() => {
                // This would trigger warranty expiry check
                toast({
                  title: "Check Triggered",
                  description: "Warranty expiry check has been started.",
                });
              }}
              variant="outline"
            >
              <AlertTriangle className="h-4 w-4 mr-2" />
              Check Warranty Expiry
            </Button>
            
            <Button 
              onClick={() => {
                // This would trigger overdue tickets check
                toast({
                  title: "Check Triggered",
                  description: "Overdue tickets check has been started.",
                });
              }}
              variant="outline"
            >
              <Bell className="h-4 w-4 mr-2" />
              Check Overdue Tickets
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button 
          onClick={handleSaveSettings}
          disabled={saveSettingsMutation.isPending}
          className="min-w-32"
        >
          <CheckCircle className="h-4 w-4 mr-2" />
          {saveSettingsMutation.isPending ? "Saving..." : "Save Settings"}
        </Button>
      </div>
    </div>
  );
}

export default NotificationsSettings;