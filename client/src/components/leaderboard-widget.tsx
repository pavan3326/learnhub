import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Trophy, Medal, Award, TrendingUp } from "lucide-react";

interface LeaderboardEntry {
  rank: number;
  userId: string;
  name: string;
  avatarUrl?: string | null;
  totalPoints: number;
  level: number;
  coursesCompleted: number;
}

interface UserPoints {
  totalPoints: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
  coursesCompleted: number;
  lessonsCompleted: number;
}

const rankIcons = [Trophy, Medal, Award];
const rankColors = [
  "text-amber-500",
  "text-slate-400",
  "text-amber-700",
];

export function LeaderboardWidget() {
  const { data: leaderboard, isLoading: leaderboardLoading, isError: leaderboardError, refetch: refetchLeaderboard } = useQuery<LeaderboardEntry[]>({
    queryKey: ["/api/leaderboard"],
    staleTime: 60 * 1000,
  });

  const { data: userPoints, isLoading: pointsLoading, isError: pointsError, refetch: refetchPoints } = useQuery<UserPoints>({
    queryKey: ["/api/learner/points"],
    staleTime: 60 * 1000,
  });

  const isLoading = leaderboardLoading || pointsLoading;
  const isError = leaderboardError || pointsError;

  if (isLoading) {
    return (
      <Card className="p-4" data-testid="leaderboard-loading">
        <div className="flex items-center gap-2 mb-4">
          <Trophy className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Leaderboard</h3>
        </div>
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12" />
          ))}
        </div>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card className="p-4" data-testid="leaderboard-error">
        <div className="flex items-center gap-2 mb-4">
          <Trophy className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Leaderboard</h3>
        </div>
        <div className="text-center py-4 text-muted-foreground">
          <p className="text-sm">Failed to load leaderboard</p>
          <button onClick={() => { refetchLeaderboard(); refetchPoints(); }} className="text-xs text-primary underline mt-1" data-testid="button-retry-leaderboard">
            Retry
          </button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4" data-testid="leaderboard-widget">
      <div className="flex items-center gap-2 mb-4">
        <Trophy className="h-5 w-5 text-primary" />
        <h3 className="font-semibold">Leaderboard</h3>
      </div>

      {userPoints && (
        <div className="mb-4 p-3 rounded-lg bg-primary/10 border border-primary/20">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Your Points</p>
              <p className="text-2xl font-bold text-primary">{userPoints.totalPoints.toLocaleString()}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Level</p>
              <p className="text-xl font-semibold">{userPoints.level}</p>
            </div>
          </div>
          {userPoints.currentStreak > 0 && (
            <div className="mt-2 flex items-center gap-1 text-sm text-orange-600 dark:text-orange-400">
              <TrendingUp className="h-4 w-4" />
              <span>{userPoints.currentStreak} day streak!</span>
            </div>
          )}
        </div>
      )}

      {leaderboard && leaderboard.length > 0 ? (
        <div className="space-y-2">
          {leaderboard.slice(0, 5).map((entry, index) => {
            const RankIcon = rankIcons[index] || null;
            const rankColor = rankColors[index] || "text-muted-foreground";
            return (
              <div
                key={entry.userId}
                className="flex items-center gap-3 p-2 rounded-lg hover-elevate"
                data-testid={`leaderboard-entry-${entry.rank}`}
              >
                <div className={`w-6 text-center font-bold ${rankColor}`}>
                  {RankIcon ? <RankIcon className="h-5 w-5 mx-auto" /> : entry.rank}
                </div>
                <Avatar className="h-8 w-8">
                  <AvatarImage src={entry.avatarUrl || undefined} />
                  <AvatarFallback>{entry.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{entry.name}</p>
                  <p className="text-xs text-muted-foreground">Level {entry.level}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{entry.totalPoints.toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground">pts</p>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-4 text-muted-foreground">
          <Trophy className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">No leaderboard data yet</p>
        </div>
      )}
    </Card>
  );
}
