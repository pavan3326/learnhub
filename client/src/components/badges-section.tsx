import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Award, Trophy, Star, Target, Zap, Medal, Shield, Crown } from "lucide-react";

interface IssuedBadge {
  issuedId: string;
  badgeId: string;
  userId: string;
  issuedAt: string;
  badge: {
    badgeId: string;
    title: string;
    description: string | null;
    badgeKey: string;
    iconUrl?: string | null;
  } | null;
}

const badgeIcons: Record<string, typeof Award> = {
  first_course: Trophy,
  streak_7: Zap,
  streak_30: Star,
  completionist: Target,
  fast_learner: Medal,
  top_performer: Crown,
  helper: Shield,
  default: Award,
};

const badgeColors: Record<string, string> = {
  first_course: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  streak_7: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  streak_30: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  completionist: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  fast_learner: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
  top_performer: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400",
  default: "bg-muted text-muted-foreground",
};

export function BadgesSection() {
  const { data: badges, isLoading, isError, refetch } = useQuery<IssuedBadge[]>({
    queryKey: ["/api/learner/badges"],
  });

  if (isLoading) {
    return (
      <Card className="p-4" data-testid="badges-section-loading">
        <div className="flex items-center gap-2 mb-4">
          <Award className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Badges</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-24" />
          ))}
        </div>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card className="p-4" data-testid="badges-section-error">
        <div className="flex items-center gap-2 mb-4">
          <Award className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Badges</h3>
        </div>
        <div className="text-center py-4 text-muted-foreground">
          <p className="text-sm">Failed to load badges</p>
          <button onClick={() => refetch()} className="text-xs text-primary underline mt-1" data-testid="button-retry-badges">
            Retry
          </button>
        </div>
      </Card>
    );
  }

  const displayBadges = badges && badges.length > 0 ? badges : [];

  return (
    <Card className="p-4" data-testid="badges-section">
      <div className="flex items-center gap-2 mb-4">
        <Award className="h-5 w-5 text-primary" />
        <h3 className="font-semibold">Badges Earned</h3>
        <Badge variant="secondary" className="ml-auto">
          {displayBadges.length}
        </Badge>
      </div>
      {displayBadges.length === 0 ? (
        <div className="text-center py-4 text-muted-foreground">
          <Award className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">Complete courses to earn badges</p>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {displayBadges.slice(0, 8).map((ib) => {
            const badgeKey = ib.badge?.badgeKey || "default";
            const IconComponent = badgeIcons[badgeKey] || badgeIcons.default;
            const colorClass = badgeColors[badgeKey] || badgeColors.default;
            const iconUrl = ib.badge?.iconUrl;
            return (
              <div
                key={ib.issuedId}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full ${colorClass}`}
                data-testid={`badge-${ib.badgeId}`}
                title={ib.badge?.description || ""}
              >
                {iconUrl ? (
                  <img
                    src={iconUrl}
                    alt={ib.badge?.title || "Badge"}
                    className="h-5 w-5 rounded-full object-cover"
                  />
                ) : (
                  <IconComponent className="h-4 w-4" />
                )}
                <span className="text-sm font-medium">{ib.badge?.title || "Badge"}</span>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
