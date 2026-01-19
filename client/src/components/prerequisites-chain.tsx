import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle, Lock, ArrowRight, BookOpen, AlertCircle } from "lucide-react";
import type { Course } from "@shared/schema";

interface PrerequisiteInfo {
  prerequisiteCourseId: string;
  isMandatory: boolean;
}

interface Enrollment {
  courseId: string;
  progress: number;
  status: string;
}

interface PrerequisitesChainProps {
  courseId: string;
}

export function PrerequisitesChain({ courseId }: PrerequisitesChainProps) {
  const [, navigate] = useLocation();

  const { data: prerequisites, isLoading: prereqLoading } = useQuery<PrerequisiteInfo[]>({
    queryKey: ["/api/courses", courseId, "prerequisites"],
  });

  const { data: courses, isLoading: coursesLoading } = useQuery<Course[]>({
    queryKey: ["/api/catalog"],
  });

  const { data: enrollments, isLoading: enrollmentsLoading } = useQuery<Enrollment[]>({
    queryKey: ["/api/learner/courses"],
  });

  const isLoading = prereqLoading || (prerequisites && prerequisites.length > 0 && (coursesLoading || enrollmentsLoading));

  if (isLoading) {
    return (
      <Card className="p-4">
        <Skeleton className="h-16 w-full" />
      </Card>
    );
  }

  if (!prerequisites || prerequisites.length === 0) {
    return null;
  }

  const getCourse = (id: string) => courses?.find((c) => c.id === id);
  
  const getEnrollment = (id: string) => enrollments?.find((e) => e.courseId === id);

  const isCompleted = (id: string) => {
    const enrollment = getEnrollment(id);
    return enrollment?.status === "completed" || enrollment?.progress === 100;
  };

  const allMandatoryComplete = prerequisites
    .filter((p) => p.isMandatory)
    .every((p) => isCompleted(p.prerequisiteCourseId));

  return (
    <Card className="p-6" data-testid="prerequisites-section">
      <div className="flex items-center gap-2 mb-4">
        <Lock className="h-5 w-5 text-muted-foreground" />
        <h3 className="font-semibold">Prerequisites</h3>
        {!allMandatoryComplete && (
          <Badge variant="outline" className="ml-2 gap-1 text-amber-600 border-amber-300">
            <AlertCircle className="h-3 w-3" />
            Required
          </Badge>
        )}
      </div>

      <p className="text-sm text-muted-foreground mb-4">
        Complete these courses before starting this one:
      </p>

      <div className="space-y-3">
        {prerequisites.map((prereq, index) => {
          const course = getCourse(prereq.prerequisiteCourseId);
          const completed = isCompleted(prereq.prerequisiteCourseId);

          if (!course) return null;

          return (
            <div key={prereq.prerequisiteCourseId} className="flex items-center gap-3">
              {index > 0 && (
                <div className="absolute left-5 -translate-y-7 h-6 w-0.5 bg-muted" />
              )}
              <div className={`relative flex items-center justify-center h-10 w-10 rounded-full shrink-0 ${
                completed 
                  ? "bg-green-100 dark:bg-green-900/30" 
                  : "bg-muted"
              }`}>
                {completed ? (
                  <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
                ) : (
                  <span className="text-sm font-medium text-muted-foreground">{index + 1}</span>
                )}
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm truncate">
                    {course.title}
                  </span>
                  {prereq.isMandatory ? (
                    <Badge variant="secondary" className="text-xs shrink-0">
                      Required
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-xs shrink-0">
                      Recommended
                    </Badge>
                  )}
                </div>
                {completed && (
                  <span className="text-xs text-green-600 dark:text-green-400">Completed</span>
                )}
              </div>

              <Button
                variant="ghost"
                size="sm"
                className="shrink-0"
                onClick={() => navigate(`/course/${course.id}`)}
                data-testid={`button-view-prereq-${course.id}`}
              >
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          );
        })}
      </div>

      {!allMandatoryComplete && (
        <div className="mt-4 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
          <p className="text-sm text-amber-700 dark:text-amber-400">
            Complete the required prerequisites to unlock this course.
          </p>
        </div>
      )}

      {allMandatoryComplete && prerequisites.some((p) => p.isMandatory) && (
        <div className="mt-4 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <p className="text-sm text-green-700 dark:text-green-400 flex items-center gap-2">
            <CheckCircle className="h-4 w-4" />
            All required prerequisites completed! You can start this course.
          </p>
        </div>
      )}
    </Card>
  );
}
