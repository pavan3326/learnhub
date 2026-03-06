import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Flame, Target, Trophy, Zap } from "lucide-react";

interface UserPoints {
  totalPoints: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
  coursesCompleted: number;
  lessonsCompleted: number;
  badgesEarned: number;
  totalTimeSpentMins: number;
}

const DAILY_GOAL_MINS = 30;

export function StreakWidget() {
  const { data: points, isLoading } = useQuery<UserPoints>({
    queryKey: ["/api/learner/points"],
  });

  if (isLoading) {
    return (
      <Card className="overflow-hidden">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Flame className="h-5 w-5 text-muted-foreground" />
            Learning Streak
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6">
            <div className="h-[88px] w-[88px] rounded-full flex-shrink-0 skeleton-shimmer" />
            <div className="flex-1 space-y-3">
              <div className="h-8 w-24 skeleton-shimmer rounded-md" />
              <div className="h-4 w-32 skeleton-shimmer rounded-md" />
              <div className="h-4 w-28 skeleton-shimmer rounded-md" />
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!points) return null;

  const streakDays = points.currentStreak || 0;
  // Show total hours learned with a rolling goal (avoid fake "daily" metric)
  const totalHours = Math.floor((points.totalTimeSpentMins || 0) / 60);
  const totalMins = (points.totalTimeSpentMins || 0) % 60;
  const totalDisplay = totalHours > 0 ? `${totalHours}h ${totalMins}m` : `${totalMins}m`;
  
  // Use streak-based goal: if streak > 0, ring is full; otherwise show lessons completed vs a target
  const lessonsTarget = 10;
  const lessonsDone = Math.min(points.lessonsCompleted || 0, lessonsTarget);
  const goalPercent = Math.min(100, (lessonsDone / lessonsTarget) * 100);
  const goalComplete = goalPercent >= 100;

  // Circular progress ring
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (goalPercent / 100) * circumference;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Flame className={`h-5 w-5 ${streakDays > 0 ? "text-orange-500 flame-active" : "text-muted-foreground"}`} />
          Learning Streak
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-6">
          {/* Circular progress ring */}
          <div className="relative flex-shrink-0">
            <svg width="88" height="88" className="-rotate-90">
              <circle
                cx="44"
                cy="44"
                r={radius}
                fill="none"
                className="stroke-muted"
                strokeWidth="6"
              />
              <circle
                cx="44"
                cy="44"
                r={radius}
                fill="none"
                className={goalComplete ? "stroke-green-500" : "stroke-primary"}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                style={{ transition: "stroke-dashoffset 0.6s ease-out" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-sm font-bold">{totalDisplay}</span>
              <span className="text-[10px] text-muted-foreground">learned</span>
            </div>
          </div>

          {/* Stats column */}
          <div className="flex-1 space-y-3">
            <div className="flex items-center gap-2">
              <Zap className={`h-4 w-4 ${streakDays > 0 ? "text-orange-500" : "text-muted-foreground"}`} />
              <span className="font-semibold text-2xl">{streakDays}</span>
              <span className="text-sm text-muted-foreground">day streak</span>
            </div>
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-500" />
              <span className="text-sm text-muted-foreground">Best: {points.longestStreak || 0} days</span>
            </div>
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-primary" />
              <span className="text-sm text-muted-foreground">
                {goalComplete ? "Goal reached!" : `${lessonsDone}/${lessonsTarget} units completed`}
              </span>
            </div>
          </div>
        </div>

        {/* Streak flame row */}
        {streakDays > 0 && (
          <div className="mt-4 flex items-center gap-1 justify-center">
            {Array.from({ length: Math.min(streakDays, 7) }).map((_, i) => (
              <div
                key={i}
                className="w-8 h-8 rounded-full bg-orange-500/10 flex items-center justify-center"
              >
                <Flame className="h-4 w-4 text-orange-500" />
              </div>
            ))}
            {streakDays > 7 && (
              <span className="text-sm text-muted-foreground ml-1">+{streakDays - 7}</span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
