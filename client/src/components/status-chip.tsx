import { Badge } from "@/components/ui/badge";
import type { ProgressStatus } from "@shared/schema";
import { CheckCircle2, Clock, AlertCircle, Circle } from "lucide-react";

interface StatusChipProps {
  status: ProgressStatus;
  size?: "sm" | "default";
}

const statusConfig: Record<ProgressStatus, { label: string; className: string; icon: typeof Circle }> = {
  not_started: {
    label: "Not Started",
    className: "bg-muted text-muted-foreground border-muted-border",
    icon: Circle,
  },
  in_progress: {
    label: "In Progress",
    className: "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800",
    icon: Clock,
  },
  completed: {
    label: "Completed",
    className: "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800",
    icon: CheckCircle2,
  },
  overdue: {
    label: "Overdue",
    className: "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800",
    icon: AlertCircle,
  },
};

export function StatusChip({ status, size = "default" }: StatusChipProps) {
  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <Badge
      variant="outline"
      className={`${config.className} ${size === "sm" ? "text-xs px-2 py-0.5" : ""} gap-1.5 font-medium`}
      data-testid={`status-chip-${status}`}
    >
      <Icon className={size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5"} />
      {config.label}
    </Badge>
  );
}
