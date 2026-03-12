import { useQuery } from "@tanstack/react-query";
import { TopBar } from "@/components/top-bar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { KPICard } from "@/components/kpi-card";
import { Skeleton } from "@/components/ui/skeleton";
import { StarRating } from "@/components/star-rating";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ThumbsUp,
  ThumbsDown,
  TrendingUp,
  MessageSquare,
  Star,
  ClipboardCheck,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface NpsStats {
  avgScore: number;
  promoters: number;
  passives: number;
  detractors: number;
  npsScore: number;
  total: number;
}

interface UnitFeedbackItem {
  feedbackId: string;
  userId: string;
  unitId: string;
  sentiment: "positive" | "negative";
  tags: string[];
  comment: string | null;
  createdAt: string;
  unitTitle?: string;
  userName?: string;
}

interface CourseSurveyItem {
  surveyId: string;
  userId: string;
  productId: string;
  overallRating: number;
  relevanceRating: number;
  difficultyRating: number;
  npsScore: number | null;
  canApplyInRole: number | null;
  mostValuable: string | null;
  improvements: string | null;
  createdAt: string;
  productTitle?: string;
  userName?: string;
}

export default function FeedbackAnalytics() {
  const { data: npsStats, isLoading: npsLoading } = useQuery<NpsStats>({
    queryKey: ["/api/admin/feedback/nps-stats"],
  });

  const { data: unitFeedback, isLoading: unitLoading } = useQuery<UnitFeedbackItem[]>({
    queryKey: ["/api/admin/feedback/unit-feedback"],
  });

  const { data: courseSurveys, isLoading: surveyLoading } = useQuery<CourseSurveyItem[]>({
    queryKey: ["/api/admin/feedback/course-surveys"],
  });

  // Compute unit feedback aggregates
  const unitStats = (() => {
    if (!unitFeedback) return { positive: 0, negative: 0, total: 0, rate: 0, topTags: [] as { tag: string; count: number }[] };
    const positive = unitFeedback.filter((f: UnitFeedbackItem) => f.sentiment === "positive").length;
    const negative = unitFeedback.filter((f: UnitFeedbackItem) => f.sentiment === "negative").length;
    const tags: Record<string, number> = {};
    unitFeedback.forEach((f: UnitFeedbackItem) => {
      (f.tags || []).forEach((t: string) => { tags[t] = (tags[t] || 0) + 1; });
    });
    const topTags = Object.entries(tags)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 8)
      .map(([tag, count]) => ({ tag, count }));
    return { positive, negative, total: unitFeedback.length, rate: unitFeedback.length > 0 ? Math.round(positive / unitFeedback.length * 100) : 0, topTags };
  })();

  // Course survey aggregates
  const surveyStats = (() => {
    if (!courseSurveys || courseSurveys.length === 0) return { avgOverall: 0, avgRelevance: 0, avgDifficulty: 0, total: 0 };
    const avg = (vals: number[]) => vals.length > 0 ? +(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : 0;
    return {
      avgOverall: avg(courseSurveys.map((s: CourseSurveyItem) => s.overallRating)),
      avgRelevance: avg(courseSurveys.map((s: CourseSurveyItem) => s.relevanceRating)),
      avgDifficulty: avg(courseSurveys.map((s: CourseSurveyItem) => s.difficultyRating)),
      total: courseSurveys.length,
    };
  })();

  const difficultyLabels: Record<number, string> = { 1: "Too Easy", 2: "Easy", 3: "Just Right", 4: "Challenging", 5: "Too Hard" };
  const likertLabels: Record<number, string> = { 1: "Strongly Disagree", 2: "Disagree", 3: "Neutral", 4: "Agree", 5: "Strongly Agree" };
  const tagLabels: Record<string, string> = {
    too_basic: "Too Basic", too_advanced: "Too Advanced", too_long: "Too Long",
    too_short: "Too Short", needs_examples: "Needs Examples", outdated: "Outdated",
    great_content: "Great Content", well_structured: "Well Structured", practical: "Practical",
  };

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Feedback & Analytics" />

      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
        {/* KPI Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <KPICard
            title="Platform NPS"
            value={npsLoading ? "..." : `${npsStats?.npsScore ?? 0}`}
            icon={TrendingUp}
            subtitle={npsStats ? `${npsStats.total} responses` : ""}
          />
          <KPICard
            title="Unit Satisfaction"
            value={unitLoading ? "..." : `${unitStats.rate}%`}
            icon={ThumbsUp}
            subtitle={`${unitStats.total} responses`}
          />
          <KPICard
            title="Avg Course Rating"
            value={surveyLoading ? "..." : `${surveyStats.avgOverall}/5`}
            icon={Star}
            subtitle={`${surveyStats.total} surveys`}
          />
          <KPICard
            title="Content Relevance"
            value={surveyLoading ? "..." : `${surveyStats.avgRelevance}/5`}
            icon={ClipboardCheck}
            subtitle="Avg relevance score"
          />
        </div>

        <Tabs defaultValue="nps">
          <TabsList>
            <TabsTrigger value="nps">Platform NPS</TabsTrigger>
            <TabsTrigger value="units">Unit Feedback</TabsTrigger>
            <TabsTrigger value="courses">Course Surveys</TabsTrigger>
          </TabsList>

          {/* NPS Tab */}
          <TabsContent value="nps" className="space-y-4">
            {npsLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : npsStats ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="p-6 text-center">
                  <p className="text-sm text-muted-foreground mb-2">Promoters (9-10)</p>
                  <p className="text-3xl font-bold text-green-600">{npsStats.promoters}</p>
                </Card>
                <Card className="p-6 text-center">
                  <p className="text-sm text-muted-foreground mb-2">Passives (7-8)</p>
                  <p className="text-3xl font-bold text-amber-600">{npsStats.passives}</p>
                </Card>
                <Card className="p-6 text-center">
                  <p className="text-sm text-muted-foreground mb-2">Detractors (0-6)</p>
                  <p className="text-3xl font-bold text-red-600">{npsStats.detractors}</p>
                </Card>
              </div>
            ) : (
              <Card className="p-6 text-center text-muted-foreground">No NPS data yet.</Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="text-base">NPS Score Breakdown</CardTitle>
                <CardDescription>
                  NPS = % Promoters - % Detractors. Score ranges from -100 to +100.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {npsStats && npsStats.total > 0 ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-4">
                      <div className="flex-1 bg-muted rounded-full h-4 overflow-hidden flex">
                        <div className="bg-red-500 h-full" style={{ width: `${(npsStats.detractors / npsStats.total) * 100}%` }} />
                        <div className="bg-amber-400 h-full" style={{ width: `${(npsStats.passives / npsStats.total) * 100}%` }} />
                        <div className="bg-green-500 h-full" style={{ width: `${(npsStats.promoters / npsStats.total) * 100}%` }} />
                      </div>
                      <span className="text-lg font-bold min-w-[4rem] text-right">{npsStats.npsScore}</span>
                    </div>
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Avg Score: {npsStats.avgScore}/10</span>
                      <span>{npsStats.total} total responses</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No responses collected yet.</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Unit Feedback Tab */}
          <TabsContent value="units" className="space-y-4">
            {/* Tag Cloud */}
            {unitStats.topTags.length > 0 && (
              <Card className="p-6">
                <h3 className="text-sm font-semibold mb-3">Top Feedback Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {unitStats.topTags.map(({ tag, count }) => (
                    <Badge key={tag} variant="secondary" className="text-sm">
                      {tagLabels[tag] || tag} ({count})
                    </Badge>
                  ))}
                </div>
              </Card>
            )}

            {/* Recent unit feedback */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <MessageSquare className="h-4 w-4" />
                  Recent Unit Feedback
                </CardTitle>
              </CardHeader>
              <CardContent>
                {unitLoading ? (
                  <Skeleton className="h-32 w-full" />
                ) : unitFeedback && unitFeedback.length > 0 ? (
                  <div className="space-y-3 max-h-[400px] overflow-y-auto">
                    {unitFeedback.slice(0, 50).map((fb: UnitFeedbackItem) => (
                      <div key={fb.feedbackId} className="flex items-start gap-3 p-3 rounded-lg border">
                        {fb.sentiment === "positive" ? (
                          <ThumbsUp className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
                        ) : (
                          <ThumbsDown className="h-4 w-4 text-red-500 mt-0.5 shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-medium">{fb.unitTitle || fb.unitId}</span>
                            <span className="text-xs text-muted-foreground">by {fb.userName || "Learner"}</span>
                            <span className="text-xs text-muted-foreground">
                              {formatDistanceToNow(new Date(fb.createdAt), { addSuffix: true })}
                            </span>
                          </div>
                          {fb.tags && fb.tags.length > 0 && (
                            <div className="flex gap-1 mt-1">
                              {fb.tags.map((t: string) => (
                                <Badge key={t} variant="outline" className="text-xs">{tagLabels[t] || t}</Badge>
                              ))}
                            </div>
                          )}
                          {fb.comment && (
                            <p className="text-sm text-muted-foreground mt-1">{fb.comment}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No unit feedback collected yet.</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Course Surveys Tab */}
          <TabsContent value="courses" className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="p-4 text-center">
                <p className="text-xs text-muted-foreground mb-1">Avg Overall</p>
                <div className="flex justify-center"><StarRating rating={surveyStats.avgOverall} size="sm" showValue /></div>
              </Card>
              <Card className="p-4 text-center">
                <p className="text-xs text-muted-foreground mb-1">Avg Relevance</p>
                <div className="flex justify-center"><StarRating rating={surveyStats.avgRelevance} size="sm" showValue /></div>
              </Card>
              <Card className="p-4 text-center">
                <p className="text-xs text-muted-foreground mb-1">Avg Difficulty</p>
                <p className="text-lg font-bold">{difficultyLabels[Math.round(surveyStats.avgDifficulty)] || surveyStats.avgDifficulty}</p>
              </Card>
              <Card className="p-4 text-center">
                <p className="text-xs text-muted-foreground mb-1">Total Surveys</p>
                <p className="text-lg font-bold">{surveyStats.total}</p>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <ClipboardCheck className="h-4 w-4" />
                  Recent Course Surveys
                </CardTitle>
              </CardHeader>
              <CardContent>
                {surveyLoading ? (
                  <Skeleton className="h-32 w-full" />
                ) : courseSurveys && courseSurveys.length > 0 ? (
                  <div className="space-y-3 max-h-[400px] overflow-y-auto">
                    {courseSurveys.slice(0, 50).map((survey: CourseSurveyItem) => (
                      <div key={survey.surveyId} className="p-3 rounded-lg border space-y-2">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-sm font-medium">{survey.productTitle || survey.productId}</span>
                            <span className="text-xs text-muted-foreground ml-2">by {survey.userName || "Learner"}</span>
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(survey.createdAt), { addSuffix: true })}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 text-xs flex-wrap">
                          <span>Overall: <StarRating rating={survey.overallRating} size="sm" /></span>
                          <span>Relevance: <StarRating rating={survey.relevanceRating} size="sm" /></span>
                          <span>Difficulty: {difficultyLabels[survey.difficultyRating] || survey.difficultyRating}</span>
                          {survey.npsScore != null && <span>NPS: {survey.npsScore}/10</span>}
                          {survey.canApplyInRole != null && <span>Apply: {likertLabels[survey.canApplyInRole]}</span>}
                        </div>
                        {survey.mostValuable && (
                          <p className="text-xs text-muted-foreground"><strong>Most valuable:</strong> {survey.mostValuable}</p>
                        )}
                        {survey.improvements && (
                          <p className="text-xs text-muted-foreground"><strong>Improvements:</strong> {survey.improvements}</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No course surveys collected yet.</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
