import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Clock, TrendingUp, Flame, Target } from "lucide-react";

interface ExtendedStats {
  totalCourses: number;
  inProgress: number;
  completed: number;
  overdue: number;
  totalTimeSpentMins: number;
  totalPoints: number;
  currentLevel: number;
  currentStreak: number;
  badgesCount: number;
  certificatesCount: number;
}

export function TimeSpentAnalytics() {
  const { data: stats, isLoading, isError, refetch } = useQuery<ExtendedStats>({
    queryKey: ["/api/learner/extended-stats"],
  });

  if (isLoading) {
    return (
      <Card className="p-4" data-testid="stats-loading">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Learning Stats</h3>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card className="p-4" data-testid="stats-error">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Learning Stats</h3>
        </div>
        <div className="text-center py-4 text-muted-foreground">
          <p className="text-sm">Failed to load stats</p>
          <button onClick={() => refetch()} className="text-xs text-primary underline mt-1" data-testid="button-retry-stats">
            Retry
          </button>
        </div>
      </Card>
    );
  }

  const formatTime = (minutes: number) => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours < 24) return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days}d`;
  };

  const statItems = [
    {
      label: "Time Learned",
      value: formatTime(stats?.totalTimeSpentMins || 0),
      icon: Clock,
      color: "text-blue-500",
    },
    {
      label: "Current Streak",
      value: `${stats?.currentStreak || 0} days`,
      icon: Flame,
      color: "text-orange-500",
    },
    {
      label: "Level",
      value: stats?.currentLevel || 1,
      icon: TrendingUp,
      color: "text-green-500",
    },
    {
      label: "Certificates",
      value: stats?.certificatesCount || 0,
      icon: Target,
      color: "text-purple-500",
    },
  ];

  return (
    <Card className="p-4" data-testid="time-spent-analytics">
      <div className="flex items-center gap-2 mb-4">
        <Clock className="h-5 w-5 text-primary" />
        <h3 className="font-semibold">Learning Stats</h3>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {statItems.map((item) => {
          const IconComponent = item.icon;
          return (
            <div
              key={item.label}
              className="p-3 rounded-lg bg-muted/50"
              data-testid={`stat-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
            >
              <div className="flex items-center gap-2 mb-1">
                <IconComponent className={`h-4 w-4 ${item.color}`} />
                <span className="text-xs text-muted-foreground">{item.label}</span>
              </div>
              <p className="text-xl font-bold">{item.value}</p>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
