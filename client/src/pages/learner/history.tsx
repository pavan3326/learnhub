import { useQuery } from "@tanstack/react-query";
import { TopBar } from "@/components/top-bar";
import { DataTable } from "@/components/data-table";
import { StatusChip } from "@/components/status-chip";
import { EmptyState } from "@/components/empty-state";
import type { CourseWithProgress } from "@shared/schema";
import { format } from "date-fns";

export default function LearningHistory() {
  const { data: history, isLoading } = useQuery<CourseWithProgress[]>({
    queryKey: ["/api/learner/history"],
  });

  const columns = [
    {
      key: "title",
      header: "Course",
      sortable: true,
      render: (course: CourseWithProgress) => (
        <div>
          <p className="font-medium text-foreground">{course.title}</p>
          {course.category && (
            <p className="text-sm text-muted-foreground">{course.category}</p>
          )}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (course: CourseWithProgress) => (
        <StatusChip status={course.status} size="sm" />
      ),
    },
    {
      key: "progress",
      header: "Progress",
      sortable: true,
      render: (course: CourseWithProgress) => (
        <span className="font-medium">{course.progress}%</span>
      ),
    },
    {
      key: "lastAccessedAt",
      header: "Last Accessed",
      sortable: true,
      render: (course: CourseWithProgress) =>
        course.lastAccessedAt ? (
          <span className="text-muted-foreground">
            {format(new Date(course.lastAccessedAt), "MMM d, yyyy")}
          </span>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
  ];

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Learning History" />

      <main className="flex-1 overflow-auto p-6">
        {!isLoading && (!history || history.length === 0) ? (
          <EmptyState
            title="No learning history"
            description="Your completed and accessed courses will appear here."
            variant="courses"
          />
        ) : (
          <DataTable
            data={history || []}
            columns={columns}
            isLoading={isLoading}
            searchPlaceholder="Search history..."
            testIdPrefix="history-table"
          />
        )}
      </main>
    </div>
  );
}
