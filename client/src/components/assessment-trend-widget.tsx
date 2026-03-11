import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { BarChart3, TrendingUp, TrendingDown, Minus, Trophy } from "lucide-react";

interface AttemptData {
  attemptId: string;
  assessmentTitle: string;
  percentScore: number;
  passed: boolean;
  submittedAt: string | null;
}

interface TrendSummary {
  totalAttempts: number;
  avgScore: number;
  passRate: number;
  recentPassRate: number;
  trend: "improving" | "declining" | "steady";
  bestScore: number;
}

interface AssessmentTrendData {
  attempts: AttemptData[];
  summary: TrendSummary;
}

export function AssessmentTrendWidget() {
  const { data, isLoading } = useQuery<AssessmentTrendData>({
    queryKey: ["/api/learner/assessment-trend"],
  });

  if (isLoading) {
    return (
      <Card className="p-6">
        <Skeleton className="h-6 w-48 mb-4" />
        <Skeleton className="h-32 mb-4" />
        <div className="grid grid-cols-3 gap-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16" />)}
        </div>
      </Card>
    );
  }

  if (!data || data.attempts.length === 0) {
    return (
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-3">
          <BarChart3 className="h-5 w-5 text-primary" />
          <h3 className="font-semibold text-lg">Assessment Performance</h3>
        </div>
        <p className="text-sm text-muted-foreground">Complete your first assessment to see your performance trend here.</p>
      </Card>
    );
  }

  const { attempts, summary } = data;
  const TrendIcon = summary.trend === "improving" ? TrendingUp : summary.trend === "declining" ? TrendingDown : Minus;
  const trendColor = summary.trend === "improving" ? "text-emerald-500" : summary.trend === "declining" ? "text-amber-500" : "text-muted-foreground";
  const trendLabel = summary.trend === "improving" ? "Improving" : summary.trend === "declining" ? "Needs attention" : "Steady";

  // Calculate chart dimensions
  const chartHeight = 100;
  const chartWidth = 280;
  const maxScore = 100;
  const passLine = 70; // typical pass threshold

  // Build sparkline points
  const displayAttempts = attempts.slice(-12); // last 12 for chart
  const pointSpacing = displayAttempts.length > 1 ? chartWidth / (displayAttempts.length - 1) : chartWidth / 2;
  const points = displayAttempts.map((a: AttemptData, i: number) => ({
    x: i * pointSpacing,
    y: chartHeight - (a.percentScore / maxScore) * chartHeight,
    score: a.percentScore,
    passed: a.passed,
  }));

  const pathD = points.length > 0
    ? `M ${points.map((p: { x: number; y: number }) => `${p.x},${p.y}`).join(" L ")}`
    : "";

  const passLineY = chartHeight - (passLine / maxScore) * chartHeight;

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-primary" />
          <h3 className="font-semibold text-lg">Assessment Performance</h3>
        </div>
        <div className={`flex items-center gap-1 text-xs font-medium ${trendColor}`}>
          <TrendIcon className="h-3.5 w-3.5" />
          {trendLabel}
        </div>
      </div>

      {/* Sparkline chart */}
      <div className="relative mb-5 overflow-hidden">
        <svg
          viewBox={`-8 -8 ${chartWidth + 16} ${chartHeight + 16}`}
          className="w-full h-auto"
          style={{ maxHeight: `${chartHeight + 16}px` }}
        >
          {/* Pass threshold line */}
          <line
            x1={0} y1={passLineY}
            x2={chartWidth} y2={passLineY}
            stroke="currentColor"
            strokeWidth={1}
            strokeDasharray="4 3"
            className="text-muted-foreground/30"
          />
          <text x={chartWidth + 4} y={passLineY + 3} className="text-[8px] fill-muted-foreground">
            {passLine}%
          </text>

          {/* Area fill */}
          {points.length > 1 && (
            <path
              d={`${pathD} L ${points[points.length - 1].x},${chartHeight} L ${points[0].x},${chartHeight} Z`}
              className="fill-primary/10"
            />
          )}

          {/* Line */}
          {points.length > 1 && (
            <path
              d={pathD}
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-primary"
            />
          )}

          {/* Dots */}
          {points.map((p: { x: number; y: number; passed: boolean }, i: number) => (
            <circle
              key={i}
              cx={p.x}
              cy={p.y}
              r={3}
              className={p.passed ? "fill-emerald-500" : "fill-destructive"}
              stroke="white"
              strokeWidth={1.5}
            />
          ))}
        </svg>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-4 gap-2">
        <div className="text-center p-2 rounded-lg bg-muted/50">
          <p className="text-lg font-bold">{summary.avgScore}%</p>
          <p className="text-[10px] text-muted-foreground leading-tight">Avg Score</p>
        </div>
        <div className="text-center p-2 rounded-lg bg-muted/50">
          <p className="text-lg font-bold">{summary.passRate}%</p>
          <p className="text-[10px] text-muted-foreground leading-tight">Pass Rate</p>
        </div>
        <div className="text-center p-2 rounded-lg bg-muted/50">
          <div className="flex justify-center">
            <Trophy className="h-4 w-4 text-amber-500 mb-0.5" />
          </div>
          <p className="text-lg font-bold">{summary.bestScore}%</p>
          <p className="text-[10px] text-muted-foreground leading-tight">Best</p>
        </div>
        <div className="text-center p-2 rounded-lg bg-muted/50">
          <p className="text-lg font-bold">{summary.totalAttempts}</p>
          <p className="text-[10px] text-muted-foreground leading-tight">Attempts</p>
        </div>
      </div>

      {/* Recent attempts list */}
      {displayAttempts.length > 0 && (
        <div className="mt-4 space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Recent</p>
          {displayAttempts.slice(-4).reverse().map((a: AttemptData) => (
            <div key={a.attemptId} className="flex items-center justify-between text-xs py-1">
              <span className="truncate flex-1 mr-2 text-muted-foreground">{a.assessmentTitle}</span>
              <Badge variant={a.passed ? "default" : "destructive"} className="text-[10px] px-1.5 py-0">
                {a.percentScore}%
              </Badge>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
