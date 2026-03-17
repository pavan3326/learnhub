import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Award, ChevronRight } from "lucide-react";
import { BadgeCard } from "@/components/badge-card";
import { Link } from "wouter";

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
    tier?: string | null;
    category?: string | null;
    shape?: string | null;
    colors?: string[] | null;
    points?: number | null;
  } | null;
}

export function BadgesSection() {
  const { data: badges, isLoading, isError, refetch } = useQuery<IssuedBadge[]>({
    queryKey: ["/api/learner/badges"],
    staleTime: 2 * 60 * 1000,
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
        <Link href="/achievements" className="text-xs text-primary hover:underline flex items-center gap-0.5">
          View All<span className="sr-only"> badges</span> <ChevronRight className="h-3 w-3" />
        </Link>
      </div>
      {displayBadges.length === 0 ? (
        <div className="text-center py-4 text-muted-foreground">
          <Award className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">Complete courses to earn badges</p>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3" role="list" aria-label="Earned badges">
          {displayBadges.slice(0, 8).map((ib) => (
            <div key={ib.issuedId} data-testid={`badge-${ib.badgeId}`} role="listitem" aria-label={`${ib.badge?.title || 'Badge'}: ${ib.badge?.description || ''}`}>
              <BadgeCard
                title={ib.badge?.title || "Badge"}
                tier={ib.badge?.tier}
                category={ib.badge?.category}
                shape={ib.badge?.shape}
                colors={ib.badge?.colors}
                iconUrl={ib.badge?.iconUrl}
                points={ib.badge?.points}
                size="sm"
              />
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
