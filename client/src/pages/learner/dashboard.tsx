import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { KPICard } from "@/components/kpi-card";
import { CourseCard } from "@/components/course-card";
import { StatusChip } from "@/components/status-chip";
import { ProgressBar } from "@/components/progress-bar";
import { EmptyState } from "@/components/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { TopBar } from "@/components/top-bar";
import { BadgesSection } from "@/components/badges-section";
import { LeaderboardWidget } from "@/components/leaderboard-widget";
import { LearningCalendar } from "@/components/learning-calendar";
import { TimeSpentAnalytics } from "@/components/time-spent-analytics";
import { CertificateShowcase } from "@/components/certificate-showcase";
import type { CourseWithProgress, DashboardStats } from "@shared/schema";
import { BookOpen, CheckCircle2, Clock, AlertTriangle, ArrowRight, Play } from "lucide-react";

export default function LearnerDashboard() {
  const [, navigate] = useLocation();

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/learner/stats"],
  });

  const { data: courses, isLoading: coursesLoading } = useQuery<CourseWithProgress[]>({
    queryKey: ["/api/learner/courses"],
  });

  const { data: lastAccessed } = useQuery<CourseWithProgress | null>({
    queryKey: ["/api/learner/last-accessed"],
  });

  const inProgressCourses = courses?.filter((c) => c.status === "in_progress") || [];
  const upcomingCourses = courses?.filter((c) => c.status === "not_started").slice(0, 3) || [];

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Dashboard" />
      
      <main className="flex-1 overflow-auto p-6 space-y-8">
        {lastAccessed && (
          <Card className="p-6 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border-primary/20" data-testid="continue-learning-card">
            <div className="flex flex-col md:flex-row md:items-center gap-6">
              <div className="flex-1 space-y-3">
                <p className="text-sm font-medium text-primary uppercase tracking-wide">Continue Learning</p>
                <h2 className="text-2xl font-bold text-foreground">{lastAccessed.title}</h2>
                <div className="flex items-center gap-4">
                  <ProgressBar value={lastAccessed.progress} showLabel className="max-w-xs" />
                  <StatusChip status={lastAccessed.status} size="sm" />
                </div>
              </div>
              <Button 
                size="lg" 
                className="gap-2 shrink-0"
                onClick={() => navigate(`/course/${lastAccessed.id}`)}
                data-testid="button-resume-learning"
              >
                <Play className="h-5 w-5" />
                Resume
              </Button>
            </div>
          </Card>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {statsLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-32" />
            ))
          ) : (
            <>
              <KPICard
                title="Total Courses"
                value={stats?.totalCourses ?? 0}
                icon={BookOpen}
                subtitle="Assigned to you"
              />
              <KPICard
                title="In Progress"
                value={stats?.inProgress ?? 0}
                icon={Clock}
                trend={{ value: 12, isPositive: true }}
              />
              <KPICard
                title="Completed"
                value={stats?.completed ?? 0}
                icon={CheckCircle2}
                trend={{ value: 8, isPositive: true }}
              />
              <KPICard
                title="Overdue"
                value={stats?.overdue ?? 0}
                icon={AlertTriangle}
                subtitle={stats?.overdue ? "Needs attention" : "All caught up!"}
              />
            </>
          )}
        </div>

        <section>
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="text-xl font-semibold text-foreground">In Progress</h2>
            <Button 
              variant="ghost" 
              className="gap-1"
              onClick={() => navigate("/my-learning")}
              data-testid="button-view-all-courses"
            >
              View All
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>

          {coursesLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-80" />
              ))}
            </div>
          ) : inProgressCourses.length === 0 ? (
            <EmptyState
              variant="courses"
              title="No courses in progress"
              description="Start a new course from your assigned courses or browse the catalog."
              actionLabel="Browse Catalog"
              onAction={() => navigate("/catalog")}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {inProgressCourses.slice(0, 3).map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  onContinue={(id) => navigate(`/course/${id}/learn`)}
                  onOpen={(id) => navigate(`/course/${id}`)}
                />
              ))}
            </div>
          )}
        </section>

        {upcomingCourses.length > 0 && (
          <section>
            <h2 className="text-xl font-semibold text-foreground mb-4">Not Started</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {upcomingCourses.map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  onContinue={(id) => navigate(`/course/${id}/learn`)}
                  onOpen={(id) => navigate(`/course/${id}`)}
                />
              ))}
            </div>
          </section>
        )}

        <section>
          <h2 className="text-xl font-semibold text-foreground mb-4">Your Learning Stats</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <TimeSpentAnalytics />
            <BadgesSection />
            <CertificateShowcase />
          </div>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground mb-4">Stay on Track</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <LearningCalendar />
            <LeaderboardWidget />
          </div>
        </section>
      </main>
    </div>
  );
}
