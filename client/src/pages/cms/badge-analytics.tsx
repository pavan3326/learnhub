import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { TopBar } from "@/components/top-bar";
import { BadgeCard } from "@/components/badge-card";
import { Award, TrendingUp, Users, BarChart3, Target } from "lucide-react";
import { Link } from "wouter";

// ─── Types ────────────────────────────────────────────────────────────────────
interface BadgeStat {
  badgeId: string;
  title: string;
  category: string | null;
  tier: string | null;
  points: number | null;
  status: string;
  issuedCount: number;
}

interface BadgeAnalytics {
  totalBadges: number;
  publishedBadges: number;
  totalIssued: number;
  byCategory: Record<string, { count: number; issued: number }>;
  byTier: Record<string, { count: number; issued: number }>;
  topBadges: BadgeStat[];
  badges: BadgeStat[];
}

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
  uncategorized: "Uncategorized",
};

const tierLabels: Record<string, string> = {
  platinum: "Platinum",
  gold: "Gold",
  silver: "Silver",
  bronze: "Bronze",
  untiered: "Untiered",
};

const tierBarColors: Record<string, string> = {
  platinum: "bg-violet-500",
  gold: "bg-yellow-500",
  silver: "bg-gray-400",
  bronze: "bg-orange-500",
  untiered: "bg-muted-foreground",
};

export default function CMSBadgeAnalytics() {
  const { data, isLoading, isError } = useQuery<BadgeAnalytics>({
    queryKey: ["/api/cms/badges/analytics"],
  });

  if (isLoading) {
    return (
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <TopBar title="Badge Analytics" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <TopBar title="Badge Analytics" />
        <Card className="p-8 text-center">
          <p className="text-muted-foreground">Failed to load badge analytics</p>
        </Card>
      </div>
    );
  }

  const topBadges: BadgeStat[] = data.topBadges as BadgeStat[];
  const allBadges: BadgeStat[] = data.badges as BadgeStat[];
  const tierEntries: [string, { count: number; issued: number }][] = Object.entries(data.byTier) as [string, { count: number; issued: number }][];
  const categoryEntries: [string, { count: number; issued: number }][] = Object.entries(data.byCategory) as [string, { count: number; issued: number }][];
  const maxIssued = Math.max(...topBadges.map((b) => b.issuedCount), 1);

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <TopBar title="Badge Analytics" />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Award className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold">{data.totalBadges}</p>
              <p className="text-xs text-muted-foreground">Total Badges</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-500/10">
              <Target className="h-5 w-5 text-green-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">{data.publishedBadges}</p>
              <p className="text-xs text-muted-foreground">Published</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/10">
              <Users className="h-5 w-5 text-blue-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">{data.totalIssued}</p>
              <p className="text-xs text-muted-foreground">Total Issued</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-500/10">
              <TrendingUp className="h-5 w-5 text-amber-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">
                {data.totalBadges > 0 ? (data.totalIssued / data.totalBadges).toFixed(1) : "0"}
              </p>
              <p className="text-xs text-muted-foreground">Avg. Issuance</p>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Badges */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-5 w-5" />
              Most Earned Badges
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {topBadges.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No badges issued yet</p>
            ) : (
              topBadges.map((b) => (
                <Link key={b.badgeId} href={`/cms/badges/${b.badgeId}`} className="block">
                  <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors">
                    <BadgeCard
                      title={b.title}
                      tier={b.tier}
                      category={b.category}
                      size="sm"
                      showLabel={false}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{b.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full"
                            style={{ width: `${(b.issuedCount / maxIssued) * 100}%` }}
                          />
                        </div>
                        <span className="text-xs text-muted-foreground w-8 text-right">{b.issuedCount}</span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        {/* Distribution by Tier */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Distribution by Tier</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {tierEntries.map(([tier, stats]) => (
              <div key={tier}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium">{tierLabels[tier] || tier}</span>
                  <span className="text-xs text-muted-foreground">
                    {stats.count} badges · {stats.issued} issued
                  </span>
                </div>
                <div className="h-3 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${tierBarColors[tier] || "bg-primary"}`}
                    style={{ width: `${data.totalBadges > 0 ? (stats.count / data.totalBadges) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Distribution by Category */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Distribution by Category</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
              {categoryEntries.map(([cat, stats]) => (
                <div key={cat} className="text-center p-3 rounded-lg border">
                  <BadgeCard
                    title={categoryLabels[cat] || cat}
                    category={cat}
                    size="sm"
                    showLabel={false}
                    className="mx-auto mb-2"
                  />
                  <p className="text-xs font-medium">{categoryLabels[cat] || cat}</p>
                  <p className="text-lg font-bold">{stats.count}</p>
                  <p className="text-[10px] text-muted-foreground">{stats.issued} issued</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* All Badges Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">All Badges</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 pr-4">Badge</th>
                  <th className="text-left py-2 pr-4">Category</th>
                  <th className="text-left py-2 pr-4">Tier</th>
                  <th className="text-left py-2 pr-4">Points</th>
                  <th className="text-left py-2 pr-4">Status</th>
                  <th className="text-right py-2">Issued</th>
                </tr>
              </thead>
              <tbody>
                {allBadges.map((b) => (
                  <tr key={b.badgeId} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="py-2 pr-4">
                      <Link href={`/cms/badges/${b.badgeId}`} className="font-medium text-primary hover:underline">
                        {b.title}
                      </Link>
                    </td>
                    <td className="py-2 pr-4 text-muted-foreground">
                      {categoryLabels[b.category || ""] || b.category || "—"}
                    </td>
                    <td className="py-2 pr-4">
                      {b.tier ? (
                        <Badge variant="secondary" className="capitalize">{b.tier}</Badge>
                      ) : "—"}
                    </td>
                    <td className="py-2 pr-4 text-muted-foreground">{b.points || "—"}</td>
                    <td className="py-2 pr-4">
                      <Badge variant={b.status === "published" ? "default" : "secondary"} className="capitalize">
                        {b.status}
                      </Badge>
                    </td>
                    <td className="py-2 text-right font-semibold">{b.issuedCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
