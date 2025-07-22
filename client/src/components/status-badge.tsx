import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: string;
  className?: string;
}

const statusStyles = {
  received_from_customer: "bg-blue-100 text-blue-800 hover:bg-blue-200",
  sent_to_vendor: "bg-purple-100 text-purple-800 hover:bg-purple-200",
  received_from_vendor: "bg-yellow-100 text-yellow-800 hover:bg-yellow-200",
  delivered_to_customer: "bg-green-100 text-green-800 hover:bg-green-200",
  archived: "bg-slate-100 text-slate-700 hover:bg-slate-200",
};

const statusLabels = {
  received_from_customer: "Received from Customer",
  sent_to_vendor: "Sent to Vendor",
  received_from_vendor: "Received from Vendor",
  delivered_to_customer: "Delivered to Customer",
  archived: "Archived",
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const safeStatus = status || 'unknown';
  return (
    <Badge
      className={cn(
        "text-xs font-medium",
        statusStyles[safeStatus as keyof typeof statusStyles] || "bg-gray-100 text-gray-800",
        className
      )}
    >
      {statusLabels[safeStatus as keyof typeof statusLabels] || safeStatus}
    </Badge>
  );
}
