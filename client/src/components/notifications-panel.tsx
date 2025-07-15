import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Bell, 
  AlertTriangle, 
  Clock, 
  User, 
  Package, 
  ExternalLink,
  BellRing,
  CheckCircle
} from "lucide-react";
import { useLocation } from "wouter";

interface Notification {
  id: string;
  type: 'delayed_device' | 'overdue_ticket' | 'technician_overload';
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  deviceId?: number;
  ticketId?: number;
  technicianId?: string;
  createdAt: string;
  actionUrl?: string;
}

interface NotificationsPanelProps {
  className?: string;
  maxHeight?: string;
  showTitle?: boolean;
  compact?: boolean;
}

export function NotificationsPanel({ 
  className = "", 
  maxHeight = "400px",
  showTitle = true,
  compact = false
}: NotificationsPanelProps) {
  const [, setLocation] = useLocation();
  const { data: notifications = [], isLoading, error } = useQuery<Notification[]>({
    queryKey: ["/api/notifications"],
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
  });

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'delayed_device':
        return <Package className="h-4 w-4" />;
      case 'overdue_ticket':
        return <Clock className="h-4 w-4" />;
      case 'technician_overload':
        return <User className="h-4 w-4" />;
      default:
        return <Bell className="h-4 w-4" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'delayed_device':
        return 'Delayed Device';
      case 'overdue_ticket':
        return 'Overdue Ticket';
      case 'technician_overload':
        return 'Workload Alert';
      default:
        return 'Notification';
    }
  };

  const highPriorityCount = notifications.filter(n => n.priority === 'high').length;
  const mediumPriorityCount = notifications.filter(n => n.priority === 'medium').length;
  const totalCount = notifications.length;

  if (isLoading) {
    return (
      <Card className={className}>
        {showTitle && (
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center">
              <Bell className="h-5 w-5 mr-2" />
              Notifications
            </CardTitle>
          </CardHeader>
        )}
        <CardContent>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-full"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className={className}>
        {showTitle && (
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center">
              <Bell className="h-5 w-5 mr-2" />
              Notifications
            </CardTitle>
          </CardHeader>
        )}
        <CardContent>
          <div className="text-center py-4">
            <AlertTriangle className="h-8 w-8 text-red-500 mx-auto mb-2" />
            <p className="text-sm text-gray-600">Failed to load notifications</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      {showTitle && (
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center justify-between">
            <div className="flex items-center">
              {totalCount > 0 ? (
                <BellRing className="h-5 w-5 mr-2 text-orange-500" />
              ) : (
                <Bell className="h-5 w-5 mr-2" />
              )}
              Notifications
            </div>
            {totalCount > 0 && (
              <div className="flex items-center space-x-2">
                {highPriorityCount > 0 && (
                  <Badge className="bg-red-100 text-red-800 text-xs">
                    {highPriorityCount} high
                  </Badge>
                )}
                {mediumPriorityCount > 0 && (
                  <Badge className="bg-yellow-100 text-yellow-800 text-xs">
                    {mediumPriorityCount} medium
                  </Badge>
                )}
                <Badge variant="outline" className="text-xs">
                  {totalCount} total
                </Badge>
              </div>
            )}
          </CardTitle>
        </CardHeader>
      )}
      
      <CardContent className="pt-0">
        {notifications.length === 0 ? (
          <div className="text-center py-8">
            <CheckCircle className="h-8 w-8 text-green-500 mx-auto mb-2" />
            <p className="text-sm text-gray-600">No notifications</p>
            <p className="text-xs text-gray-500 mt-1">All systems are running smoothly</p>
          </div>
        ) : (
          <ScrollArea className={`pr-4`} style={{ maxHeight }}>
            <div className="space-y-3">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-3 rounded-lg border ${getPriorityColor(notification.priority)} ${
                    compact ? 'p-2' : 'p-3'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-3 flex-1">
                      <div className="flex-shrink-0 mt-0.5">
                        {getNotificationIcon(notification.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <h4 className={`font-medium ${compact ? 'text-sm' : 'text-sm'}`}>
                            {notification.title}
                          </h4>
                          <Badge variant="outline" className="text-xs ml-2">
                            {getTypeLabel(notification.type)}
                          </Badge>
                        </div>
                        <p className={`text-gray-600 ${compact ? 'text-xs' : 'text-sm'}`}>
                          {notification.description}
                        </p>
                        <div className="flex items-center justify-between mt-2">
                          <Badge 
                            className={`text-xs ${getPriorityColor(notification.priority)}`}
                          >
                            {notification.priority.toUpperCase()} PRIORITY
                          </Badge>
                          {notification.actionUrl && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-xs h-7"
                              onClick={() => setLocation(notification.actionUrl!)}
                            >
                              <ExternalLink className="h-3 w-3 mr-1" />
                              View Details
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}

// Notification Badge Component for Dashboard
export function NotificationBadge() {
  const { data: notifications = [] } = useQuery<Notification[]>({
    queryKey: ["/api/notifications"],
    refetchInterval: 5 * 60 * 1000,
  });

  const highPriorityCount = notifications.filter(n => n.priority === 'high').length;
  const totalCount = notifications.length;

  if (totalCount === 0) {
    return (
      <div className="relative">
        <Bell className="h-5 w-5 text-gray-400" />
      </div>
    );
  }

  return (
    <div className="relative">
      <BellRing className="h-5 w-5 text-orange-500" />
      {totalCount > 0 && (
        <Badge
          className={`absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0 text-xs ${
            highPriorityCount > 0 ? 'bg-red-500' : 'bg-orange-500'
          }`}
        >
          {totalCount > 99 ? '99+' : totalCount}
        </Badge>
      )}
    </div>
  );
}