import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { TopBar } from "@/components/top-bar";
import { DataTable } from "@/components/data-table";
import { StatusChip } from "@/components/status-chip";
import { ProgressBar } from "@/components/progress-bar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CourseCard } from "@/components/course-card";
import type { CourseWithProgress, ProgressStatus } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";
import { LayoutGrid, List, ArrowRight } from "lucide-react";
import { useState } from "react";

export default function MyLearning() {
  const [, navigate] = useLocation();
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [activeTab, setActiveTab] = useState<"all" | ProgressStatus>("all");

  const { data: courses, isLoading } = useQuery<CourseWithProgress[]>({
    queryKey: ["/api/learner/courses"],
  });

  const filteredCourses = courses?.filter((c) => {
    if (activeTab === "all") return true;
    return c.status === activeTab;
  }) || [];

  const columns = [
    {
      key: "title",
      header: "Course",
      sortable: true,
      render: (course: CourseWithProgress) => (
        <div className="flex flex-col gap-1 min-w-0 max-w-[200px]">
          <span className="font-medium text-foreground truncate">{course.title}</span>
          {course.category && (
            <span className="text-xs text-muted-foreground truncate">{course.category}</span>
          )}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (course: CourseWithProgress) => <StatusChip status={course.status} size="sm" />,
    },
    {
      key: "progress",
      header: "Progress",
      sortable: true,
      render: (course: CourseWithProgress) => (
        <div className="w-24 sm:w-32">
          <ProgressBar value={course.progress} showLabel size="sm" />
        </div>
      ),
    },
    {
      key: "dueDate",
      header: "Due Date",
      sortable: true,
      render: (course: CourseWithProgress) =>
        course.dueDate ? (
          <span className="text-sm text-muted-foreground whitespace-nowrap">
            {formatDistanceToNow(new Date(course.dueDate), { addSuffix: true })}
          </span>
        ) : (
          <span className="text-sm text-muted-foreground whitespace-nowrap">No due date</span>
        ),
    },
    {
      key: "lastAccessedAt",
      header: "Last Accessed",
      sortable: true,
      render: (course: CourseWithProgress) =>
        course.lastAccessedAt ? (
          <span className="text-sm text-muted-foreground whitespace-nowrap">
            {formatDistanceToNow(new Date(course.lastAccessedAt), { addSuffix: true })}
          </span>
        ) : (
          <span className="text-sm text-muted-foreground whitespace-nowrap">Never</span>
        ),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (course: CourseWithProgress) => (
        <Button
          size="sm"
          variant="ghost"
          className="gap-1"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/course/${course.id}/learn`);
          }}
          data-testid={`button-continue-${course.id}`}
        >
          {course.status === "not_started" ? "Start" : "Continue"}
          <ArrowRight className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  const statusCounts = {
    all: courses?.length ?? 0,
    in_progress: courses?.filter((c) => c.status === "in_progress").length ?? 0,
    not_started: courses?.filter((c) => c.status === "not_started").length ?? 0,
    completed: courses?.filter((c) => c.status === "completed").length ?? 0,
    overdue: courses?.filter((c) => c.status === "overdue").length ?? 0,
  };

  return (
    <div className="flex flex-col h-full">
      <TopBar title="My Learning" />

      <main className="flex-1 overflow-auto p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)}>
            <TabsList>
              <TabsTrigger value="all" data-testid="tab-all">
                All ({statusCounts.all})
              </TabsTrigger>
              <TabsTrigger value="in_progress" data-testid="tab-in-progress">
                In Progress ({statusCounts.in_progress})
              </TabsTrigger>
              <TabsTrigger value="not_started" data-testid="tab-not-started">
                Not Started ({statusCounts.not_started})
              </TabsTrigger>
              <TabsTrigger value="completed" data-testid="tab-completed">
                Completed ({statusCounts.completed})
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex items-center gap-2">
            <Button
              variant={viewMode === "grid" ? "secondary" : "ghost"}
              size="icon"
              onClick={() => setViewMode("grid")}
              data-testid="button-view-grid"
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
            <Button
              variant={viewMode === "list" ? "secondary" : "ghost"}
              size="icon"
              onClick={() => setViewMode("list")}
              data-testid="button-view-list"
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {viewMode === "grid" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                onContinue={(id) => navigate(`/course/${id}/learn`)}
                onOpen={(id) => navigate(`/course/${id}`)}
              />
            ))}
          </div>
        ) : (
          <DataTable
            data={filteredCourses}
            columns={columns}
            isLoading={isLoading}
            onRowClick={(course) => navigate(`/course/${course.id}`)}
            emptyMessage="No courses found"
            testIdPrefix="courses-table"
          />
        )}
      </main>
    </div>
  );
}
