import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Mail, Clock, CheckCircle, AlertTriangle } from "lucide-react";

export default function EmailNotifications() {
  const { toast } = useToast();
  const [lastCheckResult, setLastCheckResult] = useState<any>(null);

  const checkDelayedDevicesMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("/api/notifications/check-delayed", "POST");
    },
    onSuccess: (data) => {
      setLastCheckResult(data);
      toast({
        title: "Delayed Device Check Complete",
        description: `Sent ${data.sentNotifications} notifications for ${data.delayedDevicesCount} delayed devices`,
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to check delayed devices",
        variant: "destructive",
      });
    },
  });

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Email Notifications</h1>
        <p className="text-gray-600">Manage and monitor automated email notifications for device events</p>
      </div>

      <div className="grid gap-6">
        {/* Email Notification Types */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Mail className="w-5 h-5" />
              <span>Automated Email Notifications</span>
            </CardTitle>
            <CardDescription>
              The system automatically sends email notifications for the following events:
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 border rounded-lg">
                <div className="flex items-center space-x-2 mb-2">
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  <h3 className="font-medium">New Device Registered</h3>
                </div>
                <p className="text-sm text-gray-600">
                  Sent when a new device is added to the system
                </p>
              </div>
              
              <div className="p-4 border rounded-lg">
                <div className="flex items-center space-x-2 mb-2">
                  <AlertTriangle className="w-4 h-4 text-orange-500" />
                  <h3 className="font-medium">Device Delayed (10+ days)</h3>
                </div>
                <p className="text-sm text-gray-600">
                  Sent for devices not updated in over 10 days
                </p>
              </div>
              
              <div className="p-4 border rounded-lg">
                <div className="flex items-center space-x-2 mb-2">
                  <Mail className="w-4 h-4 text-blue-500" />
                  <h3 className="font-medium">New Agent Ticket</h3>
                </div>
                <p className="text-sm text-gray-600">
                  Sent when a new agent ticket is created
                </p>
              </div>
              
              <div className="p-4 border rounded-lg">
                <div className="flex items-center space-x-2 mb-2">
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  <h3 className="font-medium">Device Delivered</h3>
                </div>
                <p className="text-sm text-gray-600">
                  Sent when a device is marked as delivered to customer
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Manual Delayed Device Check */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Clock className="w-5 h-5" />
              <span>Manual Delayed Device Check</span>
            </CardTitle>
            <CardDescription>
              Manually check for delayed devices and send notifications
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-yellow-800">
                  <strong>Note:</strong> This will check all devices in the system and send email notifications 
                  for any devices that haven't been updated in over 10 days (excluding delivered and archived devices).
                </p>
              </div>
              
              <Button
                onClick={() => checkDelayedDevicesMutation.mutate()}
                disabled={checkDelayedDevicesMutation.isPending}
                className="w-full sm:w-auto"
              >
                {checkDelayedDevicesMutation.isPending ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Checking Delayed Devices...
                  </>
                ) : (
                  <>
                    <Clock className="w-4 h-4 mr-2" />
                    Check Delayed Devices Now
                  </>
                )}
              </Button>
              
              {lastCheckResult && (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <h4 className="font-medium text-green-800 mb-2">Last Check Results:</h4>
                  <ul className="text-sm text-green-700 space-y-1">
                    <li>• Total devices checked: {lastCheckResult.delayedDevicesCount}</li>
                    <li>• Notifications sent: {lastCheckResult.sentNotifications}</li>
                  </ul>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Email Configuration */}
        <Card>
          <CardHeader>
            <CardTitle>Email Configuration</CardTitle>
            <CardDescription>
              Current email notification settings
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-600">Admin Email</label>
                  <p className="text-sm text-gray-900 font-mono bg-gray-50 px-2 py-1 rounded">
                    admin@nsea.local
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">From Email</label>
                  <p className="text-sm text-gray-900 font-mono bg-gray-50 px-2 py-1 rounded">
                    notifications@nsea.local
                  </p>
                </div>
              </div>
              
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>Email Service:</strong> Powered by SendGrid for reliable email delivery
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}