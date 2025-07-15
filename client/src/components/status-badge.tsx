import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: string;
  className?: string;
}

const statusStyles = {
  under_review: "bg-blue-100 text-blue-800 hover:bg-blue-200",
  repair_in_progress: "bg-yellow-100 text-yellow-800 hover:bg-yellow-200",
  repaired_ready: "bg-green-100 text-green-800 hover:bg-green-200",
  sent_to_agent: "bg-purple-100 text-purple-800 hover:bg-purple-200",
  awaiting_replacement: "bg-orange-100 text-orange-800 hover:bg-orange-200",
  replaced_ready: "bg-emerald-100 text-emerald-800 hover:bg-emerald-200",
  delivered_to_customer: "bg-gray-100 text-gray-800 hover:bg-gray-200",
  archived: "bg-slate-100 text-slate-700 hover:bg-slate-200",
};

const statusLabels = {
  under_review: "Under Review",
  repair_in_progress: "Repair In Progress",
  repaired_ready: "Repaired - Ready",
  sent_to_agent: "Sent to Agent",
  awaiting_replacement: "Awaiting Replacement",
  replaced_ready: "Replaced - Ready",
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
