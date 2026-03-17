import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Flame, Calendar } from "lucide-react";
import { useMemo } from "react";

interface HeatmapDay {
  date: string;
  count: number;
}

function getIntensity(count: number, max: number): string {
  if (count === 0) return "bg-muted";
  const ratio = count / Math.max(max, 1);
  if (ratio <= 0.25) return "bg-emerald-200 dark:bg-emerald-900";
  if (ratio <= 0.5) return "bg-emerald-400 dark:bg-emerald-700";
  if (ratio <= 0.75) return "bg-emerald-500 dark:bg-emerald-500";
  return "bg-emerald-600 dark:bg-emerald-400";
}

export function ActivityHeatmap() {
  const { data: heatmapData } = useQuery<HeatmapDay[]>({
    queryKey: ["/api/learner/activity-heatmap?days=365"],
    staleTime: 5 * 60 * 1000,
  });

  const { grid, stats, maxCount } = useMemo(() => {
    const dayMap = new Map<string, number>();
    let maxCount = 0;
    (heatmapData || []).forEach((d: HeatmapDay) => {
      const dateStr = typeof d.date === "string" ? d.date.split("T")[0] : d.date;
      dayMap.set(dateStr, d.count);
      if (d.count > maxCount) maxCount = d.count;
    });

    // Build 52 weeks × 7 days grid
    const today = new Date();
    const grid: Array<{ date: string; count: number; dayOfWeek: number }> = [];
    for (let i = 364; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];
      grid.push({
        date: dateStr,
        count: dayMap.get(dateStr) || 0,
        dayOfWeek: d.getDay(),
      });
    }

    // Calculate stats
    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;
    let totalActiveDays = 0;
    for (let i = grid.length - 1; i >= 0; i--) {
      if (grid[i].count > 0) {
        totalActiveDays++;
        if (i === grid.length - 1 || (i < grid.length - 1 && grid[i + 1].count > 0)) {
          tempStreak++;
        } else {
          tempStreak = 1;
        }
      } else {
        if (tempStreak > longestStreak) longestStreak = tempStreak;
        tempStreak = 0;
      }
    }
    if (tempStreak > longestStreak) longestStreak = tempStreak;

    // Current streak (from today backwards)
    for (let i = grid.length - 1; i >= 0; i--) {
      if (grid[i].count > 0) currentStreak++;
      else break;
    }

    return {
      grid,
      maxCount,
      stats: { currentStreak, longestStreak, totalActiveDays },
    };
  }, [heatmapData]);

  // Group by weeks (columns)
  const weeks: typeof grid[] = [];
  for (let i = 0; i < grid.length; i += 7) {
    weeks.push(grid.slice(i, i + 7));
  }

  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  return (
    <Card className="p-4 col-span-full" data-testid="activity-heatmap" role="region" aria-label={`Activity heatmap: ${stats.currentStreak} day streak, ${stats.totalActiveDays} active days`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <h3 className="font-semibold text-sm" id="heatmap-heading">Activity</h3>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Flame className="h-3 w-3 text-orange-500" />
            {stats.currentStreak}d streak
          </span>
          <span>{stats.totalActiveDays} active days</span>
        </div>
      </div>

      <TooltipProvider delayDuration={100}>
        <div className="overflow-x-auto" role="img" aria-labelledby="heatmap-heading" aria-describedby="heatmap-legend">
          <div className="flex gap-[3px] min-w-[700px]">
            {weeks.map((week, wi) => (
              <div key={wi} className="flex flex-col gap-[3px]">
                {week.map((day) => (
                  <Tooltip key={day.date}>
                    <TooltipTrigger asChild>
                      <div
                        className={`w-[11px] h-[11px] rounded-[2px] ${getIntensity(day.count, maxCount)} transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 outline-none`}
                        data-testid={`heatmap-day-${day.date}`}
                        tabIndex={0}
                        role="gridcell"
                        aria-label={`${day.count} activities on ${new Date(day.date + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`}
                      />
                    </TooltipTrigger>
                    <TooltipContent side="top" className="text-xs">
                      <p className="font-medium">{day.count} activities</p>
                      <p className="text-muted-foreground">{new Date(day.date + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</p>
                    </TooltipContent>
                  </Tooltip>
                ))}
              </div>
            ))}
          </div>
        </div>
      </TooltipProvider>

      <div className="flex items-center justify-between mt-2">
        <div className="flex items-center gap-1 text-xs text-muted-foreground" id="heatmap-legend">
          <span>Less</span>
          <div className="w-[11px] h-[11px] rounded-[2px] bg-muted" />
          <div className="w-[11px] h-[11px] rounded-[2px] bg-emerald-200 dark:bg-emerald-900" />
          <div className="w-[11px] h-[11px] rounded-[2px] bg-emerald-400 dark:bg-emerald-700" />
          <div className="w-[11px] h-[11px] rounded-[2px] bg-emerald-500 dark:bg-emerald-500" />
          <div className="w-[11px] h-[11px] rounded-[2px] bg-emerald-600 dark:bg-emerald-400" />
          <span>More</span>
        </div>
      </div>
    </Card>
  );
}
