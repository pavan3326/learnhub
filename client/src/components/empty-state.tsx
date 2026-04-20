import React from "react";
import { Button } from "@/components/ui/button";
import { LucideIcon, BookOpen, Users, BarChart3, FolderOpen, ArrowRight } from "lucide-react";

interface Suggestion {
  icon: LucideIcon;
  label: string;
  description?: string;
  onClick: () => void;
}

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  action?: React.ReactNode;
  variant?: "default" | "courses" | "users" | "reports" | "files";
  /** Contextual suggestions shown as action cards below the description */
  suggestions?: Suggestion[];
}

const variantIcons: Record<string, LucideIcon> = {
  default: FolderOpen,
  courses: BookOpen,
  users: Users,
  reports: BarChart3,
  files: FolderOpen,
};

function EmptyIllustration({ variant }: { variant: string }) {
  const baseClass = "w-32 h-32 mb-2";
  
  if (variant === "courses") {
    return (
      <svg className={baseClass} viewBox="0 0 128 128" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="24" y="32" width="80" height="64" rx="6" className="fill-muted stroke-muted-foreground/30" strokeWidth="2"/>
        <rect x="32" y="44" width="48" height="4" rx="2" className="fill-primary/40"/>
        <rect x="32" y="54" width="64" height="3" rx="1.5" className="fill-muted-foreground/20"/>
        <rect x="32" y="62" width="56" height="3" rx="1.5" className="fill-muted-foreground/20"/>
        <rect x="32" y="70" width="40" height="3" rx="1.5" className="fill-muted-foreground/20"/>
        <circle cx="96" cy="80" r="16" className="fill-primary/10 stroke-primary/50" strokeWidth="2"/>
        <path d="M92 80L95 83L101 77" className="stroke-primary" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M16 32L64 8L112 32" className="stroke-primary/30" strokeWidth="2" fill="none"/>
      </svg>
    );
  }

  if (variant === "users") {
    return (
      <svg className={baseClass} viewBox="0 0 128 128" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="64" cy="44" r="16" className="fill-muted stroke-muted-foreground/30" strokeWidth="2"/>
        <path d="M36 96C36 80 48 68 64 68C80 68 92 80 92 96" className="stroke-muted-foreground/30" strokeWidth="2" fill="none"/>
        <circle cx="36" cy="52" r="10" className="fill-primary/10 stroke-primary/30" strokeWidth="1.5"/>
        <circle cx="92" cy="52" r="10" className="fill-primary/10 stroke-primary/30" strokeWidth="1.5"/>
        <path d="M18 92C18 82 26 74 36 74" className="stroke-primary/20" strokeWidth="1.5" fill="none"/>
        <path d="M110 92C110 82 102 74 92 74" className="stroke-primary/20" strokeWidth="1.5" fill="none"/>
        <rect x="56" y="96" width="16" height="4" rx="2" className="fill-primary/30"/>
      </svg>
    );
  }

  if (variant === "reports") {
    return (
      <svg className={baseClass} viewBox="0 0 128 128" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="20" y="24" width="88" height="80" rx="6" className="fill-muted stroke-muted-foreground/30" strokeWidth="2"/>
        <rect x="32" y="80" width="12" height="16" rx="2" className="fill-primary/40"/>
        <rect x="50" y="64" width="12" height="32" rx="2" className="fill-primary/30"/>
        <rect x="68" y="48" width="12" height="48" rx="2" className="fill-primary/50"/>
        <rect x="86" y="56" width="12" height="40" rx="2" className="fill-primary/20"/>
        <path d="M32 60L50 48L68 36L86 44" className="stroke-primary" strokeWidth="2" fill="none" strokeLinecap="round"/>
        <circle cx="32" cy="60" r="3" className="fill-primary"/>
        <circle cx="50" cy="48" r="3" className="fill-primary"/>
        <circle cx="68" cy="36" r="3" className="fill-primary"/>
        <circle cx="86" cy="44" r="3" className="fill-primary"/>
      </svg>
    );
  }

  // Default / files
  return (
    <svg className={baseClass} viewBox="0 0 128 128" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M28 28H72L88 44V100C88 103.3 85.3 106 82 106H34C30.7 106 28 103.3 28 100V28Z" className="fill-muted stroke-muted-foreground/30" strokeWidth="2"/>
      <path d="M72 28V44H88" className="stroke-muted-foreground/30" strokeWidth="2" fill="none"/>
      <rect x="40" y="56" width="36" height="3" rx="1.5" className="fill-muted-foreground/20"/>
      <rect x="40" y="64" width="28" height="3" rx="1.5" className="fill-muted-foreground/20"/>
      <rect x="40" y="72" width="32" height="3" rx="1.5" className="fill-muted-foreground/20"/>
      <circle cx="92" cy="88" r="20" className="fill-primary/10 stroke-primary/40" strokeWidth="2"/>
      <path d="M86 88L90 92L98 84" className="stroke-primary" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  action,
  variant = "default",
  suggestions,
}: EmptyStateProps) {
  const Icon = icon || variantIcons[variant];

  return (
    <div className="flex flex-col items-center justify-center py-16 px-4" data-testid="empty-state">
      <EmptyIllustration variant={variant} />
      <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mb-4">
        <Icon className="h-8 w-8 text-muted-foreground/60" />
      </div>
      <h3 className="text-xl font-semibold text-foreground mb-2" data-testid="empty-state-title">
        {title}
      </h3>
      <p className="text-muted-foreground text-center max-w-md mb-6" data-testid="empty-state-description">
        {description}
      </p>
      {suggestions && suggestions.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6 w-full max-w-lg">
          {suggestions.map((s, i) => (
            <button
              key={i}
              className="flex items-center gap-3 p-3 rounded-lg border border-border hover:border-primary/40 hover:bg-muted/50 text-left transition-all group"
              onClick={s.onClick}
            >
              <div className="p-2 rounded-lg bg-primary/10 shrink-0">
                <s.icon className="h-4 w-4 text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium group-hover:text-primary transition-colors">{s.label}</p>
                {s.description && <p className="text-xs text-muted-foreground">{s.description}</p>}
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0 transition-colors" />
            </button>
          ))}
        </div>
      )}
      {actionLabel && onAction && (
        <Button onClick={onAction} data-testid="empty-state-action">
          {actionLabel}
        </Button>
      )}
      {action}
    </div>
  );
}
