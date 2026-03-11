import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, TrendingDown, Minus, Timer, BookCheck, Flame, Target } from "lucide-react";

interface WeeklyGoalsData {
  weeklyGoalHours: number;
  thisWeek: {
    timeSpentMins: number;
    unitsCompleted: number;
    activeDays: number;
  };
  velocity: {
    avgUnitsPerWeek: number;
    avgTimePerWeekMins: number;
    trend: "up" | "down" | "flat";
    weeklyHistory: Array<{ weekNum: number; unitsCompleted: number; timeSecs: number }>;
  };
}

export function WeeklyGoalsWidget() {
  const { data, isLoading } = useQuery<WeeklyGoalsData>({
    queryKey: ["/api/learner/weekly-goals"],
  });

  if (isLoading) {
    return (
      <Card className="p-6">
        <Skeleton className="h-6 w-48 mb-4" />
        <Skeleton className="h-32 w-32 mx-auto rounded-full mb-4" />
        <div className="grid grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16" />)}
        </div>
      </Card>
    );
  }

  if (!data) return null;

  const goalMins = data.weeklyGoalHours * 60;
  const spentMins = data.thisWeek.timeSpentMins;
  const progressPct = goalMins > 0 ? Math.min(Math.round((spentMins / goalMins) * 100), 100) : 0;
  const spentHours = (spentMins / 60).toFixed(1);
  const goalHours = data.weeklyGoalHours;

  // SVG ring dimensions
  const size = 140;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (progressPct / 100) * circumference;

  const TrendIcon = data.velocity.trend === "up" ? TrendingUp : data.velocity.trend === "down" ? TrendingDown : Minus;
  const trendColor = data.velocity.trend === "up" ? "text-emerald-500" : data.velocity.trend === "down" ? "text-amber-500" : "text-muted-foreground";
  const trendLabel = data.velocity.trend === "up" ? "Ahead of pace" : data.velocity.trend === "down" ? "Behind pace" : "On track";

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Target className="h-5 w-5 text-primary" />
          <h3 className="font-semibold text-lg">Weekly Goal</h3>
        </div>
        <div className={`flex items-center gap-1 text-xs font-medium ${trendColor}`}>
          <TrendIcon className="h-3.5 w-3.5" />
          {trendLabel}
        </div>
      </div>

      {/* Goal Ring */}
      <div className="flex justify-center mb-5">
        <div className="relative">
          <svg width={size} height={size} className="-rotate-90">
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth={strokeWidth}
              className="text-muted/20"
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              strokeLinecap="round"
              className={progressPct >= 100 ? "text-emerald-500" : "text-primary"}
              style={{ transition: "stroke-dashoffset 0.5s ease" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-bold">{spentHours}</span>
            <span className="text-xs text-muted-foreground">/ {goalHours}h</span>
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-3">
        <div className="text-center p-2 rounded-lg bg-muted/50">
          <div className="flex justify-center mb-1">
            <Timer className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-lg font-semibold">{spentMins}</p>
          <p className="text-[10px] text-muted-foreground leading-tight">Mins This Week</p>
        </div>
        <div className="text-center p-2 rounded-lg bg-muted/50">
          <div className="flex justify-center mb-1">
            <BookCheck className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-lg font-semibold">{data.thisWeek.unitsCompleted}</p>
          <p className="text-[10px] text-muted-foreground leading-tight">Units Done</p>
        </div>
        <div className="text-center p-2 rounded-lg bg-muted/50">
          <div className="flex justify-center mb-1">
            <Flame className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-lg font-semibold">{data.velocity.avgUnitsPerWeek}</p>
          <p className="text-[10px] text-muted-foreground leading-tight">Avg Units/Wk</p>
        </div>
      </div>
    </Card>
  );
}
