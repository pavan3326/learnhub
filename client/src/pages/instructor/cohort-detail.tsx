import { useQuery } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { TopBar } from "@/components/top-bar";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { DataTable } from "@/components/data-table";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/progress-bar";
import { StatusChip } from "@/components/status-chip";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { CohortWithStats, UserWithStats, ProgressStatus } from "@shared/schema";
import { Users, BookOpen, TrendingUp, Mail, Download } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface CohortLearner extends UserWithStats {
  progress: number;
  status: ProgressStatus;
  lastActivity?: Date | null;
  overdueCount: number;
}

export default function CohortDetail() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();

  const { data: cohort, isLoading: cohortLoading } = useQuery<CohortWithStats>({
    queryKey: ["/api/instructor/cohorts", id],
  });

  const { data: learners, isLoading: learnersLoading } = useQuery<CohortLearner[]>({
    queryKey: ["/api/instructor/cohorts", id, "learners"],
  });

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const columns = [
    {
      key: "name",
      header: "Learner",
      sortable: true,
      render: (learner: CohortLearner) => (
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarImage src={learner.avatarUrl || undefined} />
            <AvatarFallback className="text-xs">
              {getInitials(learner.name)}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium text-foreground">{learner.name}</p>
            <p className="text-sm text-muted-foreground">{learner.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (learner: CohortLearner) => (
        <StatusChip status={learner.status} size="sm" />
      ),
    },
    {
      key: "progress",
      header: "Progress",
      sortable: true,
      render: (learner: CohortLearner) => (
        <div className="flex items-center gap-3">
          <ProgressBar value={learner.progress} size="sm" className="w-24" />
          <span className="text-sm font-medium">{learner.progress}%</span>
        </div>
      ),
    },
    {
      key: "completedCourses",
      header: "Courses",
      render: (learner: CohortLearner) => (
        <span className="text-sm">
          {learner.completedCourses} / {learner.enrolledCourses}
        </span>
      ),
    },
    {
      key: "overdueCount",
      header: "Overdue",
      sortable: true,
      render: (learner: CohortLearner) =>
        learner.overdueCount > 0 ? (
          <Badge variant="destructive">{learner.overdueCount}</Badge>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      key: "lastActivity",
      header: "Last Active",
      sortable: true,
      render: (learner: CohortLearner) =>
        learner.lastActivity ? (
          <span className="text-sm text-muted-foreground">
            {formatDistanceToNow(new Date(learner.lastActivity), { addSuffix: true })}
          </span>
        ) : (
          <span className="text-sm text-muted-foreground">Never</span>
        ),
    },
  ];

  if (cohortLoading) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="" />
        <main className="flex-1 overflow-auto p-6 space-y-6">
          <Skeleton className="h-8 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
          <Skeleton className="h-96" />
        </main>
      </div>
    );
  }

  if (!cohort) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="Cohort Not Found" />
        <main className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground">Cohort not found</p>
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <TopBar title="" />

      <main className="flex-1 overflow-auto p-6 space-y-6">
        <Breadcrumbs
          items={[
            { label: "My Cohorts", href: "/instructor/cohorts" },
            { label: cohort.name },
          ]}
        />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground" data-testid="cohort-name">
              {cohort.name}
            </h1>
            {cohort.description && (
              <p className="text-muted-foreground mt-1">{cohort.description}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" className="gap-2" data-testid="button-send-reminder">
              <Mail className="h-4 w-4" />
              Send Reminder
            </Button>
            <Button variant="outline" className="gap-2" data-testid="button-export-report">
              <Download className="h-4 w-4" />
              Export Report
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{cohort.learnerCount}</p>
                <p className="text-sm text-muted-foreground">Total Learners</p>
              </div>
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <BookOpen className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{cohort.courseCount}</p>
                <p className="text-sm text-muted-foreground">Assigned Courses</p>
              </div>
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{cohort.completionRate}%</p>
                <p className="text-sm text-muted-foreground">Completion Rate</p>
              </div>
            </div>
          </Card>
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-4">Learners</h2>
          <DataTable
            data={learners || []}
            columns={columns}
            isLoading={learnersLoading}
            onRowClick={(learner) => navigate(`/instructor/learners/${learner.id}`)}
            searchPlaceholder="Search learners..."
            testIdPrefix="learners-table"
          />
        </div>
      </main>
    </div>
  );
}
