import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { TopBar } from "@/components/top-bar";
import { DataTable } from "@/components/data-table";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/progress-bar";
import { EmptyState } from "@/components/empty-state";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { CohortWithStats } from "@shared/schema";
import { Users } from "lucide-react";

export default function InstructorCohorts() {
  const [, navigate] = useLocation();

  const { data: cohorts, isLoading } = useQuery<CohortWithStats[]>({
    queryKey: ["/api/instructor/cohorts"],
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
      header: "Cohort",
      sortable: true,
      render: (cohort: CohortWithStats) => (
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
            <Users className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="font-medium text-foreground truncate">{cohort.name}</p>
            {cohort.description && (
              <p className="text-sm text-muted-foreground line-clamp-1">
                {cohort.description}
              </p>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "learnerCount",
      header: "Learners",
      sortable: true,
      render: (cohort: CohortWithStats) => (
        <span className="font-medium">{cohort.learnerCount}</span>
      ),
    },
    {
      key: "courseCount",
      header: "Courses",
      sortable: true,
      render: (cohort: CohortWithStats) => (
        <span>{cohort.courseCount}</span>
      ),
    },
    {
      key: "completionRate",
      header: "Completion",
      sortable: true,
      render: (cohort: CohortWithStats) => (
        <div className="flex items-center gap-2">
          <ProgressBar value={cohort.completionRate} size="sm" className="w-16 sm:w-24" />
          <span className="text-sm font-medium whitespace-nowrap">{cohort.completionRate}%</span>
        </div>
      ),
    },
    {
      key: "instructor",
      header: "Instructor",
      render: (cohort: CohortWithStats) =>
        cohort.instructor ? (
          <div className="flex items-center gap-2 min-w-0">
            <Avatar className="h-6 w-6 flex-shrink-0">
              <AvatarImage src={cohort.instructor.avatarUrl || undefined} />
              <AvatarFallback className="text-xs">
                {getInitials(cohort.instructor.name)}
              </AvatarFallback>
            </Avatar>
            <span className="text-sm truncate">{cohort.instructor.name}</span>
          </div>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
  ];

  return (
    <div className="flex flex-col h-full">
      <TopBar title="My Cohorts" />

      <main className="flex-1 overflow-auto p-4 md:p-6">
        {!isLoading && (!cohorts || cohorts.length === 0) ? (
          <EmptyState
            title="No cohorts assigned"
            description="You don't have any cohorts assigned to you yet."
            variant="users"
          />
        ) : (
          <DataTable
            data={cohorts || []}
            columns={columns}
            isLoading={isLoading}
            onRowClick={(cohort) => navigate(`/instructor/cohorts/${cohort.id}`)}
            searchPlaceholder="Search cohorts..."
            testIdPrefix="cohorts-table"
          />
        )}
      </main>
    </div>
  );
}
