import { Badge } from "@/components/ui/badge";
import { Zap, Clock } from "lucide-react";

interface MicrolearningBadgeProps {
  durationMinutes?: number | null;
  showIcon?: boolean;
}

export function MicrolearningBadge({ durationMinutes, showIcon = true }: MicrolearningBadgeProps) {
  if (!durationMinutes) return null;

  const isMicrolearning = durationMinutes <= 10;
  const isBiteSize = durationMinutes <= 5;

  if (!isMicrolearning) return null;

  const label = isBiteSize ? "5-min lesson" : `${durationMinutes}-min`;
  const variant = isBiteSize ? "default" : "secondary";
  const Icon = isBiteSize ? Zap : Clock;

  return (
    <Badge
      variant={variant}
      className="gap-1 text-xs"
      data-testid="microlearning-badge"
    >
      {showIcon && <Icon className="h-3 w-3" />}
      {label}
    </Badge>
  );
}

interface LessonDurationBadgeProps {
  durationMinutes?: number | null;
}

export function LessonDurationBadge({ durationMinutes }: LessonDurationBadgeProps) {
  if (!durationMinutes) return null;

  const formatDuration = (minutes: number) => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  const isBiteSize = durationMinutes <= 5;
  const isMicrolearning = durationMinutes <= 10;

  return (
    <Badge
      variant={isBiteSize ? "default" : isMicrolearning ? "secondary" : "outline"}
      className="gap-1 text-xs"
      data-testid="lesson-duration-badge"
    >
      {isBiteSize && <Zap className="h-3 w-3" />}
      {formatDuration(durationMinutes)}
    </Badge>
  );
}
