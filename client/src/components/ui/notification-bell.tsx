import { useState, useEffect } from "react";
import { Bell, AlertCircle, Clock, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
  timestamp: Date;
  read: boolean;
}

export function NotificationBell() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Fetch notifications from API
  const { data: devices = [] } = useQuery({
    queryKey: ['/api/devices'],
    queryFn: () => apiRequest('GET', '/api/devices'),
    refetchInterval: 30000 // Refresh every 30 seconds
  });

  const { data: tickets = [] } = useQuery({
    queryKey: ['/api/agent-tickets'],
    queryFn: () => apiRequest('GET', '/api/agent-tickets'),
    refetchInterval: 30000
  });

  // Generate notifications based on system state
  useEffect(() => {
    const newNotifications: Notification[] = [];
    
    // Check for delayed devices
    const delayedDevices = devices.filter((device: any) => {
      const daysSinceReceived = Math.floor((Date.now() - new Date(device.receivedDate).getTime()) / (1000 * 60 * 60 * 24));
      return daysSinceReceived > 10 && device.status !== 'delivered_to_customer';
    });

    if (delayedDevices.length > 0) {
      newNotifications.push({
        id: 'delayed-devices',
        title: 'Delayed Devices Alert',
        message: `${delayedDevices.length} devices have been delayed for more than 10 days`,
        type: 'warning',
        timestamp: new Date(),
        read: false
      });
    }

    // Check for overdue tickets
    const overdueTickets = tickets.filter((ticket: any) => {
      const daysSinceCreated = Math.floor((Date.now() - new Date(ticket.createdAt).getTime()) / (1000 * 60 * 60 * 24));
      return daysSinceCreated > 7 && ticket.status === 'open';
    });

    if (overdueTickets.length > 0) {
      newNotifications.push({
        id: 'overdue-tickets',
        title: 'Overdue Tickets',
        message: `${overdueTickets.length} tickets are overdue for more than 7 days`,
        type: 'error',
        timestamp: new Date(),
        read: false
      });
    }

    // Check for warranty expiry
    const expiringSoon = devices.filter((device: any) => {
      const warrantyEnd = new Date(device.warrantyEnd);
      const daysUntilExpiry = Math.floor((warrantyEnd.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
      return daysUntilExpiry <= 30 && daysUntilExpiry > 0;
    });

    if (expiringSoon.length > 0) {
      newNotifications.push({
        id: 'warranty-expiry',
        title: 'Warranty Expiry Alert',
        message: `${expiringSoon.length} devices have warranties expiring within 30 days`,
        type: 'info',
        timestamp: new Date(),
        read: false
      });
    }

    setNotifications(newNotifications);
    setUnreadCount(newNotifications.filter(n => !n.read).length);
  }, [devices, tickets]);

  const markAsRead = (id: string) => {
    setNotifications(prev => 
      prev.map(n => n.id === id ? { ...n, read: true } : n)
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'warning': return <AlertCircle className="w-4 h-4 text-yellow-500" />;
      case 'error': return <AlertCircle className="w-4 h-4 text-red-500" />;
      case 'info': return <Clock className="w-4 h-4 text-blue-500" />;
      case 'success': return <Zap className="w-4 h-4 text-green-500" />;
      default: return <Bell className="w-4 h-4" />;
    }
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0 text-xs"
            >
              {unreadCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <Card className="border-0 shadow-lg">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Notifications</CardTitle>
              {unreadCount > 0 && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={markAllAsRead}
                  className="text-xs"
                >
                  Mark all read
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="max-h-96 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="p-4 text-center text-muted-foreground">
                  <Bell className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No new notifications</p>
                </div>
              ) : (
                notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`p-4 border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors ${
                      !notification.read ? 'bg-blue-50' : ''
                    }`}
                    onClick={() => markAsRead(notification.id)}
                  >
                    <div className="flex items-start gap-3">
                      {getIcon(notification.type)}
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="font-medium text-sm">{notification.title}</h4>
                          {!notification.read && (
                            <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          {notification.message}
                        </p>
                        <p className="text-xs text-muted-foreground mt-2">
                          {notification.timestamp.toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </PopoverContent>
    </Popover>
  );
}