import { Button } from "@/components/ui/button";
import { LucideIcon, BookOpen, Users, BarChart3, FolderOpen } from "lucide-react";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  variant?: "default" | "courses" | "users" | "reports" | "files";
}

const variantIcons: Record<string, LucideIcon> = {
  default: FolderOpen,
  courses: BookOpen,
  users: Users,
  reports: BarChart3,
  files: FolderOpen,
};

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  variant = "default",
}: EmptyStateProps) {
  const Icon = icon || variantIcons[variant];

  return (
    <div className="flex flex-col items-center justify-center py-16 px-4" data-testid="empty-state">
      <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-6">
        <Icon className="h-10 w-10 text-muted-foreground" />
      </div>
      <h3 className="text-xl font-semibold text-foreground mb-2" data-testid="empty-state-title">
        {title}
      </h3>
      <p className="text-muted-foreground text-center max-w-md mb-6" data-testid="empty-state-description">
        {description}
      </p>
      {actionLabel && onAction && (
        <Button onClick={onAction} data-testid="empty-state-action">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
