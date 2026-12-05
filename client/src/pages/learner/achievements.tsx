import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { TopBar } from "@/components/top-bar";
import { KPICard } from "@/components/kpi-card";
import { BadgeCard } from "@/components/badge-card";
import { BadgeDetailDrawer, type CatalogBadge } from "@/components/badge-detail-drawer";
import {
  Award, Trophy, Medal, TrendingUp, Star, Crown, Flame,
  Search, Lock, CheckCircle2, Filter, X,
} from "lucide-react";
import { PageTransition, StaggerContainer, StaggerItem, FadeIn } from "@/components/motion";

// ─── Types ────────────────────────────────────────────────────────────────────
interface UserPoints {
  totalPoints: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
  coursesCompleted: number;
  lessonsCompleted: number;
  badgesEarned?: number;
}

interface LeaderboardEntry {
  rank: number;
  userId: string;
  name: string;
  avatarUrl?: string | null;
  totalPoints: number;
  level: number;
  coursesCompleted: number;
}

// ─── Constants ───────────────────────────────────────────────────────────────
const categoryLabels: Record<string, string> = {
  domain_mastery: "Domain Mastery",
  regulatory: "Regulatory",
  advisory: "Advisory",
  wealthtech: "WealthTech",
  architecture: "Architecture",
  operations: "Operations",
  analytics: "Analytics",
  security: "Security",
  learning_path: "Learning Path",
  legendary: "Legendary",
};

const tierOrder = ["platinum", "gold", "silver", "bronze"];
const tierLabels: Record<string, string> = {
  platinum: "Platinum",
  gold: "Gold",
  silver: "Silver",
  bronze: "Bronze",
};

const rankIcons = [Trophy, Medal, Award];
const rankColors = ["text-amber-500", "text-slate-400", "text-amber-700"];

// ─── Collection Progress Ring ────────────────────────────────────────────────
function CollectionRing({ earned, total }: { earned: number; total: number }) {
  const pct = total > 0 ? (earned / total) * 100 : 0;
  const r = 38;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  return (
    <div className="relative w-24 h-24 flex items-center justify-center">
      <svg width="96" height="96" viewBox="0 0 96 96" className="transform -rotate-90">
        <circle cx="48" cy="48" r={r} fill="none" stroke="currentColor" strokeWidth="4" className="text-muted/30" />
        <circle
          cx="48" cy="48" r={r} fill="none"
          stroke="url(#ringGrad)" strokeWidth="4" strokeLinecap="round"
          strokeDasharray={circ} strokeDashoffset={offset}
          className="transition-all duration-700"
        />
        <defs>
          <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#3373A7" />
            <stop offset="100%" stopColor="#7D57C1" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-bold">{earned}/{total}</span>
        <span className="text-[10px] text-muted-foreground">collected</span>
      </div>
    </div>
  );
}

// ─── Badge Catalog Card (with locked state) ─────────────────────────────────
function CatalogBadgeCard({
  badge,
  onClick,
}: {
  badge: CatalogBadge;
  onClick: () => void;
}) {
  const colorsArr = Array.isArray(badge.colors)
    ? badge.colors
    : badge.colors ? Object.values(badge.colors) : null;

  return (
    <div
      className="group cursor-pointer relative flex flex-col items-center"
      onClick={onClick}
    >
      {/* Locked overlay ring */}
      {!badge.earned && (
        <div className="absolute -inset-1 rounded-full border-2 border-dashed border-muted-foreground/20 z-0" />
      )}
      <div className={!badge.earned ? "opacity-40 grayscale" : ""}>
        <BadgeCard
          title={badge.title}
          tier={badge.tier}
          category={badge.category}
          shape={badge.shape}
          colors={colorsArr}
          iconUrl={badge.iconUrl}
          points={badge.points}
          size="md"
        />
      </div>
      {/* Lock / check overlay */}
      {!badge.earned ? (
        <div className="absolute top-0 right-0 bg-muted/80 rounded-full p-0.5">
          <Lock className="h-3 w-3 text-muted-foreground" />
        </div>
      ) : (
        <div className="absolute top-0 right-0 bg-green-500/90 rounded-full p-0.5">
          <CheckCircle2 className="h-3 w-3 text-white" />
        </div>
      )}
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────
export default function Achievements() {
  const { data: catalog, isLoading: catalogLoading } = useQuery<CatalogBadge[]>({
    queryKey: ["/api/learner/badge-catalog"],
    staleTime: 2 * 60 * 1000,
  });

  const { data: userPoints, isLoading: pointsLoading } = useQuery<UserPoints>({
    queryKey: ["/api/learner/points"],
  });

  const { data: leaderboard, isLoading: leaderboardLoading } = useQuery<LeaderboardEntry[]>({
    queryKey: ["/api/leaderboard"],
  });

  // Filters
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState<string | null>(null);
  const [filterTier, setFilterTier] = useState<string | null>(null);
  const [detailBadge, setDetailBadge] = useState<CatalogBadge | null>(null);

  const allBadges: CatalogBadge[] = catalog || [];
  const earnedBadges = allBadges.filter((b) => b.earned);
  const totalXP = earnedBadges.reduce((sum, b) => sum + (b.points || 0), 0);

  // Filtered list
  const filtered = useMemo(() => {
    let list = allBadges;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          (b.description || "").toLowerCase().includes(q) ||
          (b.category || "").toLowerCase().includes(q)
      );
    }
    if (filterCategory) list = list.filter((b) => b.category === filterCategory);
    if (filterTier) list = list.filter((b) => b.tier === filterTier);
    return list;
  }, [allBadges, search, filterCategory, filterTier]);

  // Group helpers
  const byCategory = useMemo(() => {
    const map: Record<string, CatalogBadge[]> = {};
    for (const b of filtered) {
      const cat = b.category || "uncategorized";
      if (!map[cat]) map[cat] = [];
      map[cat].push(b);
    }
    return map;
  }, [filtered]);

  const byTier = useMemo(() => {
    const map: Record<string, CatalogBadge[]> = {};
    for (const b of filtered) {
      const tier = b.tier || "untiered";
      if (!map[tier]) map[tier] = [];
      map[tier].push(b);
    }
    return map;
  }, [filtered]);

  // Available filter values
  const availableCategories = useMemo(
    () => Array.from(new Set(allBadges.map((b) => b.category).filter(Boolean))) as string[],
    [allBadges]
  );
  const availableTiers = useMemo(
    () => tierOrder.filter((t) => allBadges.some((b) => b.tier === t)),
    [allBadges]
  );

  const hasFilters = !!search || !!filterCategory || !!filterTier;
  const leaderboardEntries: LeaderboardEntry[] = leaderboard || [];

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Achievements" />

      <main className="flex-1 overflow-auto p-4 md:p-6">
        <PageTransition className="space-y-8">

      {/* Hero Stats — KPICard style matching Dashboard */}
      <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StaggerItem><KPICard
          title="Badges Collected"
          value={`${earnedBadges.length}/${allBadges.length}`}
          icon={Award}
          subtitle={allBadges.length - earnedBadges.length > 0
            ? `${allBadges.length - earnedBadges.length} remaining`
            : "All collected!"}
        /></StaggerItem>
        <StaggerItem><KPICard
          title="Badge XP"
          value={totalXP.toLocaleString()}
          icon={Star}
          subtitle={totalXP > 0 ? "From earned badges" : "Earn badges for XP"}
        /></StaggerItem>
        <StaggerItem><KPICard
          title="Level"
          value={userPoints?.level || 1}
          icon={Crown}
          subtitle={userPoints
            ? `${1000 - (userPoints.totalPoints % 1000)} XP to next`
            : "Keep learning!"}
        /></StaggerItem>
        <StaggerItem><KPICard
          title="Day Streak"
          value={userPoints?.currentStreak || 0}
          icon={Flame}
          subtitle={userPoints?.longestStreak
            ? `Best: ${userPoints.longestStreak} days`
            : "Start a streak!"}
        /></StaggerItem>
      </StaggerContainer>

      {/* XP Progress */}
      <FadeIn>
      {userPoints && (
        <Card className="p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-primary/10">
                <TrendingUp className="h-4 w-4 text-primary" />
              </div>
              <span className="font-semibold text-sm">Level {userPoints.level}</span>
            </div>
            <span className="text-sm text-muted-foreground">
              {userPoints.totalPoints.toLocaleString()} XP total
            </span>
          </div>
          <div className="w-full h-2.5 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary to-primary/60 rounded-full transition-all"
              style={{ width: `${Math.min(100, (userPoints.totalPoints % 1000) / 10)}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {1000 - (userPoints.totalPoints % 1000)} XP to next level
          </p>
        </Card>
      )}
      </FadeIn>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Badge Vault — 2 columns */}
        <div className="lg:col-span-2 space-y-4">
          {/* Search & Filters */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search badges..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              <Filter className="h-3.5 w-3.5 text-muted-foreground" />
              {/* Category chips */}
              {availableCategories.map((cat) => (
                <button
                  key={cat}
                  onClick={() =>
                    setFilterCategory(filterCategory === cat ? null : cat)
                  }
                  className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                    filterCategory === cat
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-muted/50 text-muted-foreground border-transparent hover:border-border"
                  }`}
                >
                  {categoryLabels[cat] || cat}
                </button>
              ))}
              <span className="w-px h-4 bg-border" />
              {/* Tier chips */}
              {availableTiers.map((t) => (
                <button
                  key={t}
                  onClick={() => setFilterTier(filterTier === t ? null : t)}
                  className={`text-xs px-2.5 py-1 rounded-full border transition-colors capitalize ${
                    filterTier === t
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-muted/50 text-muted-foreground border-transparent hover:border-border"
                  }`}
                >
                  {tierLabels[t] || t}
                </button>
              ))}
              {hasFilters && (
                <button
                  onClick={() => {
                    setSearch("");
                    setFilterCategory(null);
                    setFilterTier(null);
                  }}
                  className="text-xs text-muted-foreground hover:text-foreground ml-1 flex items-center gap-0.5"
                >
                  <X className="h-3 w-3" /> Clear
                </button>
              )}
            </div>
          </div>

          {/* Tabs */}
          <Tabs defaultValue="collection">
            <TabsList>
              <TabsTrigger value="collection">
                Collection
                <Badge variant="secondary" className="ml-1.5 text-[10px] px-1.5">
                  {filtered.length}
                </Badge>
              </TabsTrigger>
              <TabsTrigger value="earned">
                Earned
                <Badge variant="secondary" className="ml-1.5 text-[10px] px-1.5">
                  {filtered.filter((b) => b.earned).length}
                </Badge>
              </TabsTrigger>
              <TabsTrigger value="category">By Category</TabsTrigger>
              <TabsTrigger value="tier">By Tier</TabsTrigger>
            </TabsList>

            {/* Collection — all badges, earned first, then locked */}
            <TabsContent value="collection" className="mt-4">
              {catalogLoading ? (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <div key={i} className="h-24 skeleton-shimmer rounded-xl" />
                  ))}
                </div>
              ) : filtered.length === 0 ? (
                <Card className="p-8 text-center">
                  <Award className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground">
                    {hasFilters ? "No badges match your filters" : "No badges available yet"}
                  </p>
                  {hasFilters && (
                    <button
                      onClick={() => {
                        setSearch("");
                        setFilterCategory(null);
                        setFilterTier(null);
                      }}
                      className="text-sm text-primary underline mt-2"
                    >
                      Clear filters
                    </button>
                  )}
                </Card>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                  {/* Earned badges first, then locked */}
                  {[...filtered]
                    .sort((a, b) => (a.earned === b.earned ? 0 : a.earned ? -1 : 1))
                    .map((b) => (
                      <CatalogBadgeCard
                        key={b.badgeId}
                        badge={b}
                        onClick={() => setDetailBadge(b)}
                      />
                    ))}
                </div>
              )}
            </TabsContent>

            {/* Earned Only */}
            <TabsContent value="earned" className="mt-4">
              {(() => {
                const earned = filtered.filter((b) => b.earned);
                if (catalogLoading) {
                  return (
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="h-24 skeleton-shimmer rounded-xl" />
                      ))}
                    </div>
                  );
                }
                if (earned.length === 0) {
                  return (
                    <Card className="p-8 text-center">
                      <Award className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                      <p className="text-muted-foreground">No badges earned yet</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Complete courses and assessments to earn badges
                      </p>
                    </Card>
                  );
                }
                return (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                    {earned.map((b) => (
                      <CatalogBadgeCard
                        key={b.badgeId}
                        badge={b}
                        onClick={() => setDetailBadge(b)}
                      />
                    ))}
                  </div>
                );
              })()}
            </TabsContent>

            {/* By Category */}
            <TabsContent value="category" className="mt-4 space-y-6">
              {Object.entries(byCategory).map(([cat, catBadges]) => {
                const catEarned = catBadges.filter((b) => b.earned).length;
                return (
                  <div key={cat}>
                    <h3 className="font-semibold mb-3 flex items-center gap-2">
                      {categoryLabels[cat] || cat}
                      <Badge variant="secondary">
                        {catEarned}/{catBadges.length}
                      </Badge>
                    </h3>
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                      {catBadges.map((b) => (
                        <CatalogBadgeCard
                          key={b.badgeId}
                          badge={b}
                          onClick={() => setDetailBadge(b)}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
              {Object.keys(byCategory).length === 0 && (
                <p className="text-muted-foreground text-center py-8">No badges available</p>
              )}
            </TabsContent>

            {/* By Tier */}
            <TabsContent value="tier" className="mt-4 space-y-6">
              {tierOrder
                .filter((t) => byTier[t])
                .map((tier) => {
                  const tierEarned = byTier[tier].filter((b) => b.earned).length;
                  return (
                    <div key={tier}>
                      <h3 className="font-semibold mb-3 flex items-center gap-2 capitalize">
                        {tierLabels[tier] || tier}
                        <Badge variant="secondary">
                          {tierEarned}/{byTier[tier].length}
                        </Badge>
                      </h3>
                      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                        {byTier[tier].map((b) => (
                          <CatalogBadgeCard
                            key={b.badgeId}
                            badge={b}
                            onClick={() => setDetailBadge(b)}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              {byTier["untiered"] && byTier["untiered"].length > 0 && (
                <div>
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    Other
                    <Badge variant="secondary">{byTier["untiered"].length}</Badge>
                  </h3>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                    {byTier["untiered"].map((b) => (
                      <CatalogBadgeCard
                        key={b.badgeId}
                        badge={b}
                        onClick={() => setDetailBadge(b)}
                      />
                    ))}
                  </div>
                </div>
              )}
              {Object.keys(byTier).length === 0 && (
                <p className="text-muted-foreground text-center py-8">No badges available</p>
              )}
            </TabsContent>
          </Tabs>
        </div>

        {/* Right sidebar */}
        <div className="space-y-4">
          {/* Collection Progress */}
          <Card className="p-5 flex flex-col items-center">
            <CollectionRing earned={earnedBadges.length} total={allBadges.length} />
            <p className="mt-2 text-sm font-semibold">Badge Vault</p>
            <p className="text-xs text-muted-foreground">
              {allBadges.length - earnedBadges.length} badges remaining
            </p>
          </Card>

          {/* Leaderboard */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Trophy className="h-5 w-5 text-amber-500" />
                Leaderboard
              </CardTitle>
            </CardHeader>
            <CardContent>
              {leaderboardLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="h-12 skeleton-shimmer rounded-xl" />
                  ))}
                </div>
              ) : leaderboardEntries.length > 0 ? (
                <div className="space-y-2">
                  {leaderboardEntries.slice(0, 10).map((entry, index) => {
                    const RankIcon = rankIcons[index] || null;
                    const rankColor = rankColors[index] || "text-muted-foreground";
                    return (
                      <div
                        key={entry.userId}
                        className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors"
                      >
                        <div className={`w-6 text-center font-bold ${rankColor}`}>
                          {RankIcon ? <RankIcon className="h-5 w-5 mx-auto" /> : entry.rank}
                        </div>
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={entry.avatarUrl || undefined} />
                          <AvatarFallback>{entry.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{entry.name}</p>
                          <p className="text-xs text-muted-foreground">Lvl {entry.level}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-sm">{entry.totalPoints.toLocaleString()}</p>
                          <p className="text-[10px] text-muted-foreground">XP</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No leaderboard data yet
                </p>
              )}
            </CardContent>
          </Card>

          {/* Recent earned */}
          {earnedBadges.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Award className="h-5 w-5 text-primary" />
                  Recently Earned
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {earnedBadges
                  .sort((a, b) =>
                    new Date(b.earnedAt || 0).getTime() - new Date(a.earnedAt || 0).getTime()
                  )
                  .slice(0, 5)
                  .map((b) => {
                    const colorsArr = Array.isArray(b.colors) ? b.colors
                      : b.colors ? Object.values(b.colors) : null;
                    return (
                      <div
                        key={b.badgeId}
                        className="flex items-center gap-2 text-sm cursor-pointer hover:bg-muted/50 rounded-lg p-1 -mx-1 transition-colors"
                        onClick={() => setDetailBadge(b)}
                      >
                        <BadgeCard
                          title={b.title}
                          tier={b.tier}
                          category={b.category}
                          shape={b.shape}
                          colors={colorsArr}
                          size="sm"
                          showLabel={false}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-medium truncate">{b.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {b.earnedAt
                              ? new Date(b.earnedAt).toLocaleDateString()
                              : ""}
                          </p>
                        </div>
                      </div>
                    );
                  })}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Badge Detail Drawer */}
      <BadgeDetailDrawer
        badge={detailBadge}
        open={!!detailBadge}
        onOpenChange={(open) => {
          if (!open) setDetailBadge(null);
        }}
      />
        </PageTransition>
      </main>
    </div>
  );
}
