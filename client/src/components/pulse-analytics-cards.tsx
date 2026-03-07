import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, TrendingUp, CheckCircle2, Award, BarChart3 } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";

interface PulseData {
  activeNow: number;
  enrollmentTrend: Array<{ date: string; count: number }>;
  completionTrend: Array<{ date: string; count: number }>;
  scoreTrend: Array<{ date: string; avg_score: number }>;
  badgeTrend: Array<{ date: string; count: number }>;
}

function SparklineCard({
  title,
  value,
  subtitle,
  icon: Icon,
  data,
  dataKey,
  color,
}: {
  title: string;
  value: string | number;
  subtitle: string;
  icon: typeof Users;
  data: Array<Record<string, any>>;
  dataKey: string;
  color: string;
}) {
  return (
    <Card className="p-4 relative overflow-hidden" data-testid={`pulse-card-${title.toLowerCase().replace(/\s/g, "-")}`}>
      <div className="flex items-start justify-between mb-1">
        <div>
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{title}</p>
          <p className="text-2xl font-bold mt-1">{value}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
        </div>
        <div className={`p-2 rounded-lg bg-opacity-10`} style={{ backgroundColor: `${color}20` }}>
          <Icon className="h-4 w-4" style={{ color }} />
        </div>
      </div>
      {data.length > 1 && (
        <div className="h-10 mt-2 -mx-1">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id={`grad-${title}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.3} />
                  <stop offset="100%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey={dataKey}
                stroke={color}
                strokeWidth={1.5}
                fill={`url(#grad-${title})`}
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

export function PulseAnalyticsCards() {
  const { data: pulse, isLoading } = useQuery<PulseData>({
    queryKey: ["/api/admin/pulse-stats"],
    refetchInterval: 60000, // refresh every minute
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4" data-testid="pulse-analytics-loading">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
    );
  }

  if (!pulse) return null;

  const enrollmentsToday = pulse.enrollmentTrend.reduce((sum: number, d: { date: string; count: number }) => sum + d.count, 0);
  const completionsWeek = pulse.completionTrend.slice(-7).reduce((sum: number, d: { date: string; count: number }) => sum + d.count, 0);
  const latestScore = pulse.scoreTrend.length > 0 ? pulse.scoreTrend[pulse.scoreTrend.length - 1].avg_score : 0;
  const totalBadges = pulse.badgeTrend.reduce((sum: number, d: { date: string; count: number }) => sum + d.count, 0);

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4" data-testid="pulse-analytics">
      <SparklineCard
        title="Active Now"
        value={pulse.activeNow}
        subtitle="Users online"
        icon={Users}
        data={[]}
        dataKey="count"
        color="#3b82f6"
      />
      <SparklineCard
        title="Enrollments"
        value={enrollmentsToday}
        subtitle="Last 7 days"
        icon={TrendingUp}
        data={pulse.enrollmentTrend}
        dataKey="count"
        color="#22c55e"
      />
      <SparklineCard
        title="Completions"
        value={completionsWeek}
        subtitle="This week"
        icon={CheckCircle2}
        data={pulse.completionTrend}
        dataKey="count"
        color="#8b5cf6"
      />
      <SparklineCard
        title="Avg Score"
        value={`${latestScore}%`}
        subtitle="Latest trend"
        icon={BarChart3}
        data={pulse.scoreTrend}
        dataKey="avg_score"
        color="#f59e0b"
      />
      <SparklineCard
        title="Badges"
        value={totalBadges}
        subtitle="Last 30 days"
        icon={Award}
        data={pulse.badgeTrend}
        dataKey="count"
        color="#ec4899"
      />
    </div>
  );
}
