import { Progress } from "@/components/ui/progress";

interface ProgressBarProps {
  value: number;
  showLabel?: boolean;
  size?: "sm" | "default";
  className?: string;
}

export function ProgressBar({ value, showLabel = false, size = "default", className = "" }: ProgressBarProps) {
  return (
    <div className={`flex items-center gap-3 ${className}`} data-testid="progress-bar">
      <Progress 
        value={value} 
        className={size === "sm" ? "h-1.5" : "h-2"} 
      />
      {showLabel && (
        <span className="text-sm font-medium text-muted-foreground min-w-[3rem] text-right" data-testid="progress-label">
          {Math.round(value)}%
        </span>
      )}
    </div>
  );
}
