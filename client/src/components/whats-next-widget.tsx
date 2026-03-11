import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertTriangle, Clock, Target, RefreshCw, Zap, Play, ArrowRight, Lightbulb, Sparkles } from "lucide-react";

const iconMap: Record<string, React.ElementType> = {
  AlertTriangle,
  Clock,
  Target,
  RefreshCw,
  Zap,
  Play,
  Sparkles,
};

const colorMap: Record<string, string> = {
  overdue: "text-destructive bg-destructive/10 border-destructive/20",
  deadline: "text-amber-600 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-950 dark:border-amber-800",
  almost_done: "text-emerald-600 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-950 dark:border-emerald-800",
  retry_assessment: "text-blue-600 bg-blue-50 border-blue-200 dark:text-blue-400 dark:bg-blue-950 dark:border-blue-800",
  idle: "text-purple-600 bg-purple-50 border-purple-200 dark:text-purple-400 dark:bg-purple-950 dark:border-purple-800",
  start: "text-primary bg-primary/10 border-primary/20",
};

interface Nudge {
  type: string;
  icon: string;
  title: string;
  description: string;
  link?: string;
  priority: number;
}

export function WhatsNextWidget() {
  const [, navigate] = useLocation();

  const { data: nudges, isLoading } = useQuery<Nudge[]>({
    queryKey: ["/api/learner/whats-next"],
  });

  if (isLoading) {
    return (
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Skeleton className="h-5 w-5" />
          <Skeleton className="h-6 w-40" />
        </div>
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      </Card>
    );
  }

  if (!nudges || nudges.length === 0) {
    return (
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-3">
          <Lightbulb className="h-5 w-5 text-amber-500" />
          <h3 className="font-semibold text-lg">What's Next</h3>
        </div>
        <p className="text-sm text-muted-foreground">You're all caught up! Browse the catalog to discover new content.</p>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <Lightbulb className="h-5 w-5 text-amber-500" />
        <h3 className="font-semibold text-lg">What's Next</h3>
      </div>
      <div className="space-y-3">
        {nudges.map((nudge: Nudge, i: number) => {
          const IconComponent = iconMap[nudge.icon] || Lightbulb;
          const colors = colorMap[nudge.type] || colorMap.start;

          return (
            <div
              key={i}
              className={`flex items-start gap-3 p-3 rounded-lg border ${colors} cursor-pointer transition-all hover:shadow-sm`}
              onClick={() => nudge.link && navigate(nudge.link)}
            >
              <div className="shrink-0 mt-0.5">
                <IconComponent className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium leading-tight">{nudge.title}</p>
                <p className="text-xs mt-1 opacity-80">{nudge.description}</p>
              </div>
              {nudge.link && (
                <ArrowRight className="h-4 w-4 shrink-0 mt-0.5 opacity-50" />
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
