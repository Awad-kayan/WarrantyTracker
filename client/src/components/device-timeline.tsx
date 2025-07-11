import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Clock, User, FileText, CheckCircle } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";

interface StatusLog {
  id: number;
  deviceId: number;
  oldStatus: string | null;
  newStatus: string;
  notes: string;
  createdAt: string;
  technician: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
  };
}

interface DeviceTimelineProps {
  statusLogs: StatusLog[];
  isLoading?: boolean;
}

const statusLabels = {
  under_review: "Under Review",
  repair_in_progress: "Repair In Progress",
  repaired_ready: "Repaired - Ready",
  sent_to_agent: "Sent to Agent",
  awaiting_replacement: "Awaiting Replacement",
  replaced_ready: "Replaced - Ready",
  delivered_to_customer: "Delivered to Customer",
};

const statusIcons = {
  under_review: "🔍",
  repair_in_progress: "🔧",
  repaired_ready: "✅",
  sent_to_agent: "📤",
  awaiting_replacement: "⏳",
  replaced_ready: "🔄",
  delivered_to_customer: "🚚",
};

export function DeviceTimeline({ statusLogs, isLoading }: DeviceTimelineProps) {
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Status Timeline
          </CardTitle>
          <CardDescription>
            Loading device status history...
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-start gap-4">
                <div className="w-8 h-8 bg-gray-200 rounded-full" />
                <div className="flex-1">
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
                  <div className="h-3 bg-gray-200 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!statusLogs.length) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Status Timeline
          </CardTitle>
          <CardDescription>
            No status changes recorded yet
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">
            <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No status changes have been recorded for this device yet.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="w-5 h-5" />
          Status Timeline
        </CardTitle>
        <CardDescription>
          Complete history of device status changes
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {statusLogs.map((log, index) => (
            <div key={log.id} className="flex items-start gap-4">
              {/* Timeline indicator */}
              <div className="flex flex-col items-center">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-sm">
                  {statusIcons[log.newStatus as keyof typeof statusIcons] || "📋"}
                </div>
                {index < statusLogs.length - 1 && (
                  <div className="w-0.5 h-8 bg-gray-200 mt-2" />
                )}
              </div>
              
              {/* Timeline content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="text-xs">
                        {statusLabels[log.newStatus as keyof typeof statusLabels] || log.newStatus}
                      </Badge>
                      {log.oldStatus && (
                        <span className="text-xs text-gray-500">
                          from {statusLabels[log.oldStatus as keyof typeof statusLabels] || log.oldStatus}
                        </span>
                      )}
                    </div>
                    
                    {log.notes && (
                      <p className="text-sm text-gray-600 mb-2">
                        {log.notes}
                      </p>
                    )}
                    
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <User className="w-3 h-3" />
                      <span>
                        {log.technician.firstName} {log.technician.lastName}
                      </span>
                      <span className="text-gray-400">•</span>
                      <span title={format(new Date(log.createdAt), "PPpp")}>
                        {formatDistanceToNow(new Date(log.createdAt), { addSuffix: true })}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Avatar className="w-6 h-6">
                      <AvatarFallback className="text-xs">
                        {log.technician.firstName[0]}{log.technician.lastName[0]}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}