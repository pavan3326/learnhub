import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { TopBar } from "@/components/top-bar";
import { BadgeCard, BadgeCardInline } from "@/components/badge-card";
import { BadgeShareDialog } from "@/components/badge-share";
import { Award, Trophy, Medal, TrendingUp, Star, Crown, Flame, Share2 } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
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
    track?: string | null;
  } | null;
}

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

// ─── Category labels ─────────────────────────────────────────────────────────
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

// ─── Rank icons ──────────────────────────────────────────────────────────────
const rankIcons = [Trophy, Medal, Award];
const rankColors = ["text-amber-500", "text-slate-400", "text-amber-700"];

export default function Achievements() {
  const { data: badges, isLoading: badgesLoading } = useQuery<IssuedBadge[]>({
    queryKey: ["/api/learner/badges"],
  });

  const { data: userPoints, isLoading: pointsLoading } = useQuery<UserPoints>({
    queryKey: ["/api/learner/points"],
  });

  const { data: leaderboard, isLoading: leaderboardLoading } = useQuery<LeaderboardEntry[]>({
    queryKey: ["/api/leaderboard"],
  });

  const earnedBadges: IssuedBadge[] = badges || [];
  const totalXP = earnedBadges.reduce((sum: number, ib: IssuedBadge) => sum + (ib.badge?.points || 0), 0);

  // Group badges by category
  const byCategory = earnedBadges.reduce<Record<string, IssuedBadge[]>>((acc: Record<string, IssuedBadge[]>, ib: IssuedBadge) => {
    const cat = ib.badge?.category || "uncategorized";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(ib);
    return acc;
  }, {});

  // Group by tier
  const byTier = earnedBadges.reduce<Record<string, IssuedBadge[]>>((acc: Record<string, IssuedBadge[]>, ib: IssuedBadge) => {
    const tier = ib.badge?.tier || "untiered";
    if (!acc[tier]) acc[tier] = [];
    acc[tier].push(ib);
    return acc;
  }, {});

  const isLoading = badgesLoading || pointsLoading;
  const leaderboardEntries: LeaderboardEntry[] = leaderboard || [];

  const [shareBadge, setShareBadge] = useState<IssuedBadge | null>(null);

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <TopBar title="Achievements" />

      {/* Hero Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4 text-center">
          <Award className="h-8 w-8 mx-auto mb-2 text-primary" />
          <p className="text-2xl font-bold">{earnedBadges.length}</p>
          <p className="text-sm text-muted-foreground">Badges Earned</p>
        </Card>
        <Card className="p-4 text-center">
          <Star className="h-8 w-8 mx-auto mb-2 text-yellow-500" />
          <p className="text-2xl font-bold">{totalXP.toLocaleString()}</p>
          <p className="text-sm text-muted-foreground">Badge XP</p>
        </Card>
        <Card className="p-4 text-center">
          <Crown className="h-8 w-8 mx-auto mb-2 text-violet-500" />
          <p className="text-2xl font-bold">{userPoints?.level || 1}</p>
          <p className="text-sm text-muted-foreground">Level</p>
        </Card>
        <Card className="p-4 text-center">
          <Flame className="h-8 w-8 mx-auto mb-2 text-orange-500" />
          <p className="text-2xl font-bold">{userPoints?.currentStreak || 0}</p>
          <p className="text-sm text-muted-foreground">Day Streak</p>
        </Card>
      </div>

      {/* XP Progress Bar */}
      {userPoints && (
        <Card className="p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              <span className="font-semibold">Level {userPoints.level}</span>
            </div>
            <span className="text-sm text-muted-foreground">
              {userPoints.totalPoints.toLocaleString()} XP total
            </span>
          </div>
          <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Badge Gallery — takes 2 columns */}
        <div className="lg:col-span-2 space-y-6">
          <Tabs defaultValue="all">
            <TabsList>
              <TabsTrigger value="all">All Badges</TabsTrigger>
              <TabsTrigger value="category">By Category</TabsTrigger>
              <TabsTrigger value="tier">By Tier</TabsTrigger>
            </TabsList>

            {/* All badges grid */}
            <TabsContent value="all" className="mt-4">
              {badgesLoading ? (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <Skeleton key={i} className="h-24 rounded-lg" />
                  ))}
                </div>
              ) : earnedBadges.length === 0 ? (
                <Card className="p-8 text-center">
                  <Award className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground">No badges earned yet</p>
                  <p className="text-sm text-muted-foreground mt-1">Complete courses and assessments to earn badges</p>
                </Card>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                  {earnedBadges.map((ib) => (
                    <div
                      key={ib.issuedId}
                      title={ib.badge?.description || ""}
                      className="group cursor-pointer relative"
                      onClick={() => setShareBadge(ib)}
                    >
                      <BadgeCard
                        title={ib.badge?.title || "Badge"}
                        tier={ib.badge?.tier}
                        category={ib.badge?.category}
                        shape={ib.badge?.shape}
                        colors={ib.badge?.colors}
                        iconUrl={ib.badge?.iconUrl}
                        points={ib.badge?.points}
                        size="md"
                      />
                      <div className="absolute top-0 right-0 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Share2 className="h-3.5 w-3.5 text-muted-foreground" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* By Category */}
            <TabsContent value="category" className="mt-4 space-y-6">
              {Object.entries(byCategory).map(([cat, catBadges]) => (
                <div key={cat}>
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    {categoryLabels[cat] || cat}
                    <Badge variant="secondary">{catBadges.length}</Badge>
                  </h3>
                  <div className="space-y-2">
                    {catBadges.map((ib: IssuedBadge) => (
                      <BadgeCardInline
                        key={ib.issuedId}
                        title={ib.badge?.title || "Badge"}
                        tier={ib.badge?.tier}
                        category={ib.badge?.category}
                        colors={ib.badge?.colors}
                        iconUrl={ib.badge?.iconUrl}
                        points={ib.badge?.points}
                        description={ib.badge?.description}
                      />
                    ))}
                  </div>
                </div>
              ))}
              {Object.keys(byCategory).length === 0 && (
                <p className="text-muted-foreground text-center py-8">No badges earned yet</p>
              )}
            </TabsContent>

            {/* By Tier */}
            <TabsContent value="tier" className="mt-4 space-y-6">
              {tierOrder.filter(t => byTier[t]).map((tier) => (
                <div key={tier}>
                  <h3 className="font-semibold mb-3 flex items-center gap-2 capitalize">
                    {tier}
                    <Badge variant="secondary">{byTier[tier].length}</Badge>
                  </h3>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                    {byTier[tier].map((ib) => (
                      <BadgeCard
                        key={ib.issuedId}
                        title={ib.badge?.title || "Badge"}
                        tier={ib.badge?.tier}
                        category={ib.badge?.category}
                        shape={ib.badge?.shape}
                        colors={ib.badge?.colors}
                        iconUrl={ib.badge?.iconUrl}
                        points={ib.badge?.points}
                        size="md"
                      />
                    ))}
                  </div>
                </div>
              ))}
              {byTier["untiered"] && byTier["untiered"].length > 0 && (
                <div>
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    Other
                    <Badge variant="secondary">{byTier["untiered"].length}</Badge>
                  </h3>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                    {byTier["untiered"].map((ib) => (
                      <BadgeCard
                        key={ib.issuedId}
                        title={ib.badge?.title || "Badge"}
                        tier={ib.badge?.tier}
                        category={ib.badge?.category}
                        shape={ib.badge?.shape}
                        colors={ib.badge?.colors}
                        iconUrl={ib.badge?.iconUrl}
                        points={ib.badge?.points}
                        size="md"
                      />
                    ))}
                  </div>
                </div>
              )}
              {earnedBadges.length === 0 && (
                <p className="text-muted-foreground text-center py-8">No badges earned yet</p>
              )}
            </TabsContent>
          </Tabs>
        </div>

        {/* Leaderboard sidebar */}
        <div className="space-y-4">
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
                    <Skeleton key={i} className="h-12" />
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

          {/* Recent badges */}
          {earnedBadges.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Award className="h-5 w-5 text-primary" />
                  Recent
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {earnedBadges.slice(0, 5).map((ib) => (
                  <div key={ib.issuedId} className="flex items-center gap-2 text-sm">
                    <BadgeCard
                      title={ib.badge?.title || "Badge"}
                      tier={ib.badge?.tier}
                      category={ib.badge?.category}
                      shape={ib.badge?.shape}
                      colors={ib.badge?.colors}
                      size="sm"
                      showLabel={false}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{ib.badge?.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(ib.issuedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Share Dialog */}
      <BadgeShareDialog
        open={!!shareBadge}
        onOpenChange={(open) => { if (!open) setShareBadge(null); }}
        badge={{
          title: shareBadge?.badge?.title || "Badge",
          tier: shareBadge?.badge?.tier,
          category: shareBadge?.badge?.category,
          shape: shareBadge?.badge?.shape,
          colors: shareBadge?.badge?.colors,
          iconUrl: shareBadge?.badge?.iconUrl,
          points: shareBadge?.badge?.points,
          description: shareBadge?.badge?.description,
          earnedDate: shareBadge?.issuedAt,
        }}
      />
    </div>
  );
}
