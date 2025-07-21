import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: string;
  className?: string;
}

const statusStyles = {
  warranty_check: "bg-blue-100 text-blue-800 hover:bg-blue-200",
  warranty_expired: "bg-red-100 text-red-800 hover:bg-red-200",
  sent_to_vendor: "bg-purple-100 text-purple-800 hover:bg-purple-200",
  with_vendor: "bg-orange-100 text-orange-800 hover:bg-orange-200",
  received_from_vendor: "bg-yellow-100 text-yellow-800 hover:bg-yellow-200",
  ready_for_delivery: "bg-green-100 text-green-800 hover:bg-green-200",
  delivered_to_customer: "bg-gray-100 text-gray-800 hover:bg-gray-200",
  archived: "bg-slate-100 text-slate-700 hover:bg-slate-200",
};

const statusLabels = {
  warranty_check: "Warranty Check",
  warranty_expired: "Warranty Expired",
  sent_to_vendor: "Sent to Vendor",
  with_vendor: "With Vendor",
  received_from_vendor: "Received from Vendor",
  ready_for_delivery: "Ready for Delivery",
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
