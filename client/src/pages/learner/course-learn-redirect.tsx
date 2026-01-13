import { useQuery } from "@tanstack/react-query";
import { useParams, useLocation, Redirect } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import type { CourseWithProgress } from "@shared/schema";

export default function CourseLeanRedirect() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();

  const { data: course, isLoading, error } = useQuery<CourseWithProgress>({
    queryKey: ["/api/courses", id],
  });

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Loading course...</p>
        </div>
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p className="text-muted-foreground">Course not found</p>
      </div>
    );
  }

  // Find the first lesson in the first module
  const firstModule = course.modules?.[0];
  const firstLesson = firstModule?.lessons?.[0];

  if (firstLesson) {
    return <Redirect to={`/lesson/${firstLesson.id}`} />;
  }

  // No lessons found, redirect back to course overview
  return <Redirect to={`/course/${id}`} />;
}
