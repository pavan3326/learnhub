import { useQuery } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { TopBar } from "@/components/top-bar";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ProgressRing } from "@/components/progress-ring";
import { StatusChip } from "@/components/status-chip";
import { ProgressBar } from "@/components/progress-bar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import type { CourseWithProgress, ModuleWithLessons, LessonWithProgress } from "@shared/schema";
import { Clock, Calendar, Play, CheckCircle2, Lock, BookOpen, FileText, Video, FileQuestion, Star } from "lucide-react";
import { CourseReviews } from "@/components/course-reviews";
import { StarRating } from "@/components/star-rating";
import { PrerequisitesChain } from "@/components/prerequisites-chain";
import { formatDistanceToNow, format } from "date-fns";

const contentTypeIcons: Record<string, typeof FileText> = {
  text: FileText,
  video: Video,
  document: BookOpen,
  quiz: FileQuestion,
};

interface Enrollment {
  id: string;
  courseId: string;
}

export default function CourseOverview() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();

  const { data: course, isLoading } = useQuery<CourseWithProgress>({
    queryKey: ["/api/courses", id],
  });

  const { data: courseRating } = useQuery<{ averageRating: number; totalReviews: number }>({
    queryKey: ["/api/courses", id, "rating"],
    enabled: !!id,
  });

  const { data: enrolledCourses } = useQuery<Enrollment[]>({
    queryKey: ["/api/learner/courses"],
    select: (data: any[]) => data.map((c) => ({ id: c.id, courseId: c.id })),
  });

  const isEnrolled = enrolledCourses?.some((e) => e.courseId === id) ?? false;

  const formatDuration = (minutes?: number | null) => {
    if (!minutes) return "—";
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours} hours`;
  };

  const handleStartCourse = () => {
    if (course?.modules?.[0]?.lessons?.[0]) {
      navigate(`/lesson/${course.modules[0].lessons[0].id}`);
    }
  };

  const handleContinueCourse = () => {
    navigate(`/course/${id}/learn`);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="Course Overview" />
        <main className="flex-1 overflow-auto p-6 space-y-6">
          <Skeleton className="h-8 w-64" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <Skeleton className="h-48" />
              <Skeleton className="h-96" />
            </div>
            <Skeleton className="h-80" />
          </div>
        </main>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="Course Not Found" />
        <main className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground">Course not found</p>
        </main>
      </div>
    );
  }

  const hasStarted = course.status !== "not_started";

  return (
    <div className="flex flex-col h-full">
      <TopBar title="" />

      <main className="flex-1 overflow-auto p-6 space-y-6">
        <Breadcrumbs
          items={[
            { label: "My Learning", href: "/my-learning" },
            { label: course.title },
          ]}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="relative aspect-video rounded-lg overflow-hidden bg-gradient-to-br from-primary/20 to-primary/5">
              {course.thumbnailUrl ? (
                <img
                  src={course.thumbnailUrl}
                  alt={course.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  <BookOpen className="h-24 w-24 text-primary/30" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
              <div className="absolute bottom-6 left-6 right-6">
                <StatusChip status={course.status} />
                <h1 className="text-3xl font-bold text-white mt-3" data-testid="course-title">
                  {course.title}
                </h1>
                <div className="flex items-center gap-4 mt-3 text-white/80">
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4" />
                    <span>{formatDuration(course.duration)}</span>
                  </div>
                  {course.modules && (
                    <span>{course.modules.length} modules</span>
                  )}
                  {course.level && (
                    <span className="capitalize">{course.level}</span>
                  )}
                  {courseRating && courseRating.totalReviews > 0 && (
                    <div className="flex items-center gap-1.5">
                      <StarRating
                        rating={courseRating.averageRating}
                        size="sm"
                        showValue
                        totalReviews={courseRating.totalReviews}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            <PrerequisitesChain courseId={id!} />

            {course.description && (
              <Card className="p-6">
                <h2 className="text-lg font-semibold mb-3">About this course</h2>
                <p className="text-muted-foreground leading-relaxed">
                  {course.description}
                </p>
              </Card>
            )}

            <div>
              <h2 className="text-lg font-semibold mb-4">Course Content</h2>
              <Accordion type="multiple" className="space-y-3">
                {course.modules?.map((module, moduleIndex) => (
                  <AccordionItem
                    key={module.id}
                    value={module.id}
                    className="border rounded-lg px-4"
                  >
                    <AccordionTrigger className="hover:no-underline py-4">
                      <div className="flex items-center gap-4 flex-1 text-left">
                        <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-sm font-medium">
                          {moduleIndex + 1}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-medium">{module.title}</h3>
                          <p className="text-sm text-muted-foreground">
                            {module.lessons?.length || 0} lessons
                          </p>
                        </div>
                        <div className="w-24 mr-4">
                          <ProgressBar value={module.progress} size="sm" />
                        </div>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="space-y-2 pb-4">
                        {module.lessons?.map((lesson, lessonIndex) => {
                          const Icon = contentTypeIcons[lesson.contentType || "text"] || FileText;
                          const isCompleted = lesson.status === "completed";
                          const isLocked = false; // Could be based on prerequisites

                          return (
                            <div
                              key={lesson.id}
                              className={`flex items-center gap-4 p-3 rounded-lg hover-elevate cursor-pointer ${
                                isLocked ? "opacity-50" : ""
                              }`}
                              onClick={() => !isLocked && navigate(`/lesson/${lesson.id}`)}
                              data-testid={`lesson-${lesson.id}`}
                            >
                              <div className={`h-8 w-8 rounded-full flex items-center justify-center ${
                                isCompleted
                                  ? "bg-green-100 dark:bg-green-900/30"
                                  : "bg-muted"
                              }`}>
                                {isLocked ? (
                                  <Lock className="h-4 w-4 text-muted-foreground" />
                                ) : isCompleted ? (
                                  <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                                ) : (
                                  <Icon className="h-4 w-4 text-muted-foreground" />
                                )}
                              </div>
                              <div className="flex-1">
                                <p className="font-medium text-sm">{lesson.title}</p>
                                <p className="text-xs text-muted-foreground capitalize">
                                  {lesson.contentType} • {formatDuration(lesson.duration)}
                                </p>
                              </div>
                              <StatusChip status={lesson.status} size="sm" />
                            </div>
                          );
                        })}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>

            <CourseReviews courseId={id!} isEnrolled={isEnrolled} />
          </div>

          <div className="space-y-6">
            <Card className="p-6 sticky top-6">
              <div className="flex flex-col items-center text-center mb-6">
                <ProgressRing progress={course.progress} size={120} strokeWidth={10} />
                <p className="text-sm text-muted-foreground mt-2">
                  {course.progress === 100
                    ? "Course completed!"
                    : `${100 - course.progress}% remaining`}
                </p>
              </div>

              <Button
                className="w-full gap-2"
                size="lg"
                onClick={hasStarted ? handleContinueCourse : handleStartCourse}
                data-testid="button-start-continue"
              >
                <Play className="h-5 w-5" />
                {hasStarted ? "Continue Learning" : "Start Course"}
              </Button>

              <div className="mt-6 space-y-4">
                {course.dueDate && (
                  <div className="flex items-center gap-3 text-sm">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="font-medium">Due Date</p>
                      <p className="text-muted-foreground">
                        {format(new Date(course.dueDate), "MMM d, yyyy")}
                      </p>
                    </div>
                  </div>
                )}

                {course.lastAccessedAt && (
                  <div className="flex items-center gap-3 text-sm">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="font-medium">Last Accessed</p>
                      <p className="text-muted-foreground">
                        {formatDistanceToNow(new Date(course.lastAccessedAt), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                )}

                {course.category && (
                  <div className="flex items-center gap-3 text-sm">
                    <BookOpen className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="font-medium">Category</p>
                      <p className="text-muted-foreground">{course.category}</p>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
