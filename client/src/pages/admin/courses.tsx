import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { TopBar } from "@/components/top-bar";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { EmptyState } from "@/components/empty-state";
import type { Course } from "@shared/schema";
import { BookOpen, Clock, RefreshCw } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";

export default function AdminCourses() {
  const [, navigate] = useLocation();

  const { data: courses, isLoading, refetch } = useQuery<Course[]>({
    queryKey: ["/api/admin/courses"],
  });

  const toggleCourseMutation = useMutation({
    mutationFn: async ({ courseId, isEnabled }: { courseId: string; isEnabled: boolean }) => {
      return apiRequest("PUT", `/api/admin/courses/${courseId}`, { isEnabled });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/courses"] });
    },
  });

  const formatDuration = (minutes?: number | null) => {
    if (!minutes) return "—";
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  const enrollmentModeColors: Record<string, string> = {
    mandatory: "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300",
    "self-enroll": "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300",
    request: "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300",
  };

  const columns = [
    {
      key: "title",
      header: "Course",
      sortable: true,
      render: (course: Course) => (
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
            <BookOpen className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="font-medium text-foreground">{course.title}</p>
            {course.category && (
              <p className="text-sm text-muted-foreground">{course.category}</p>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "level",
      header: "Level",
      render: (course: Course) =>
        course.level ? (
          <Badge variant="secondary" className="capitalize">
            {course.level}
          </Badge>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      key: "duration",
      header: "Duration",
      render: (course: Course) => (
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <Clock className="h-4 w-4" />
          <span>{formatDuration(course.duration)}</span>
        </div>
      ),
    },
    {
      key: "enrollmentMode",
      header: "Enrollment",
      render: (course: Course) => {
        const mode = course.enrollmentMode || "mandatory";
        return (
          <Badge className={enrollmentModeColors[mode] || enrollmentModeColors.mandatory}>
            {mode.replace("-", " ")}
          </Badge>
        );
      },
    },
    {
      key: "isEnabled",
      header: "Status",
      render: (course: Course) => (
        <div className="flex items-center gap-2">
          <Switch
            checked={course.isEnabled ?? true}
            onCheckedChange={(checked) => {
              toggleCourseMutation.mutate({
                courseId: course.id,
                isEnabled: checked,
              });
            }}
            data-testid={`switch-course-${course.id}`}
          />
          <span className="text-sm text-muted-foreground">
            {course.isEnabled ? "Enabled" : "Disabled"}
          </span>
        </div>
      ),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (course: Course) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/admin/courses/${course.id}`);
          }}
          data-testid={`button-configure-${course.id}`}
        >
          Configure
        </Button>
      ),
    },
  ];

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Course Management" />

      <main className="flex-1 overflow-auto p-6 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <p className="text-muted-foreground">
            Configure course visibility, enrollment modes, and completion rules
          </p>
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => refetch()}
            data-testid="button-sync-courses"
          >
            <RefreshCw className="h-4 w-4" />
            Sync from Strapi
          </Button>
        </div>

        {!isLoading && (!courses || courses.length === 0) ? (
          <EmptyState
            title="No courses available"
            description="Sync courses from Strapi to get started."
            actionLabel="Sync Courses"
            onAction={() => refetch()}
            variant="courses"
          />
        ) : (
          <DataTable
            data={courses || []}
            columns={columns}
            isLoading={isLoading}
            onRowClick={(course) => navigate(`/admin/courses/${course.id}`)}
            searchPlaceholder="Search courses..."
            testIdPrefix="courses-table"
          />
        )}
      </main>
    </div>
  );
}
