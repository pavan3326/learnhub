import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { TopBar } from "@/components/top-bar";
import { KPICard } from "@/components/kpi-card";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ProgressBar } from "@/components/progress-bar";
import type { InstructorStats, CohortWithStats } from "@shared/schema";
import { Users, TrendingUp, AlertTriangle, BookOpen, ArrowRight, Activity } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface RecentActivity {
  id: string;
  learnerName: string;
  learnerAvatar?: string;
  action: string;
  courseName: string;
  timestamp: Date;
}

export default function InstructorDashboard() {
  const [, navigate] = useLocation();

  const { data: stats, isLoading: statsLoading, isError: statsError } = useQuery<InstructorStats>({
    queryKey: ["/api/instructor/stats"],
  });

  const { data: cohorts, isLoading: cohortsLoading } = useQuery<CohortWithStats[]>({
    queryKey: ["/api/instructor/cohorts"],
  });

  const { data: recentActivity } = useQuery<RecentActivity[]>({
    queryKey: ["/api/instructor/activity"],
  });

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  if (statsError) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="Instructor Dashboard" />
        <main className="flex-1 flex items-center justify-center p-6">
          <Card className="p-8 text-center max-w-md">
            <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Failed to load dashboard</h3>
            <p className="text-muted-foreground">Please try refreshing the page or contact support.</p>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Instructor Dashboard" />

      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {statsLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-32" />
            ))
          ) : (
            <>
              <KPICard
                title="Active Learners"
                value={stats?.activeLearners ?? 0}
                icon={Users}
              />
              <KPICard
                title="Completion Rate"
                value={`${stats?.completionRate ?? 0}%`}
                icon={TrendingUp}
              />
              <KPICard
                title="Overdue"
                value={stats?.overdueCount ?? 0}
                icon={AlertTriangle}
                subtitle={stats?.overdueCount ? "Needs follow-up" : "All on track"}
              />
              <KPICard
                title="Total Cohorts"
                value={stats?.totalCohorts ?? 0}
                icon={BookOpen}
              />
            </>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section>
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2 className="text-xl font-semibold text-foreground">My Cohorts</h2>
              <Button
                variant="ghost"
                className="gap-1"
                onClick={() => navigate("/instructor/cohorts")}
                data-testid="button-view-all-cohorts"
              >
                View All<span className="sr-only"> cohorts</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>

            {cohortsLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-24" />
                ))}
              </div>
            ) : !cohorts?.length ? (
              <Card className="p-8 text-center">
                <Users className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">No cohorts assigned</p>
              </Card>
            ) : (
              <div className="space-y-3">
                {cohorts.slice(0, 4).map((cohort) => (
                  <Card
                    key={cohort.id}
                    className="p-4 hover-elevate cursor-pointer"
                    onClick={() => navigate(`/instructor/cohorts/${cohort.id}`)}
                    data-testid={`cohort-card-${cohort.id}`}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-foreground truncate">
                          {cohort.name}
                        </h3>
                        <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                          <span>{cohort.learnerCount} learners</span>
                          <span>{cohort.courseCount} courses</span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <Badge variant="secondary">
                          {cohort.completionRate}% complete
                        </Badge>
                        <ProgressBar
                          value={cohort.completionRate}
                          size="sm"
                          className="w-24"
                        />
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>

          <section>
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2 className="text-xl font-semibold text-foreground">Recent Activity</h2>
              <Button variant="ghost" className="gap-1" onClick={() => navigate("/instructor/cohorts")} data-testid="button-view-all-activity">
                View All<span className="sr-only"> activity</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>

            <Card className="divide-y">
              {!recentActivity?.length ? (
                <div className="p-8 text-center">
                  <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground">No recent activity</p>
                </div>
              ) : (
                recentActivity.slice(0, 5).map((activity) => (
                  <div
                    key={activity.id}
                    className="flex items-center gap-4 p-4"
                    data-testid={`activity-${activity.id}`}
                  >
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={activity.learnerAvatar} />
                      <AvatarFallback className="text-xs">
                        {getInitials(activity.learnerName)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm">
                        <span className="font-medium">{activity.learnerName}</span>
                        <span className="text-muted-foreground"> {activity.action} </span>
                        <span className="font-medium">{activity.courseName}</span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </Card>
          </section>
        </div>
      </main>
    </div>
  );
}
