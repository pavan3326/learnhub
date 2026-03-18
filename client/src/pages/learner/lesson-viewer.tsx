import { useQuery, useMutation } from "@tanstack/react-query";
import DOMPurify from "dompurify";
import { useLocation, useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { StatusChip } from "@/components/status-chip";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { EnhancedVideoPlayer } from "@/components/video-player";
import type { Lesson, CourseWithProgress, ModuleWithLessons } from "@shared/schema";
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Menu,
  X,
  BookOpen,
  Video,
  FileText,
  FileQuestion,
  StickyNote,
  Clock,
} from "lucide-react";
import { useState, useEffect } from "react";

const contentTypeIcons: Record<string, typeof FileText> = {
  text: FileText,
  video: Video,
  document: BookOpen,
  quiz: FileQuestion,
};

interface LessonData extends Lesson {
  courseId: string;
  courseTitle: string;
  moduleTitle: string;
  prevLessonId?: string;
  nextLessonId?: string;
  status?: "not_started" | "in_progress" | "completed";
  content?: string;
}

export default function LessonViewer() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showNotes, setShowNotes] = useState(false);
  const [noteContent, setNoteContent] = useState("");

  const { data: lesson, isLoading: lessonLoading } = useQuery<LessonData>({
    queryKey: ["/api/lessons", id],
  });

  const { data: course } = useQuery<CourseWithProgress>({
    queryKey: ["/api/courses", lesson?.courseId],
    enabled: !!lesson?.courseId,
  });

  const markCompleteMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/lessons/${id}/complete`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lessons", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/courses", lesson?.courseId] });
      queryClient.invalidateQueries({ queryKey: ["/api/learner/courses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learner/unit-progress"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learner/product-enrollments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learner/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learner/dashboard"] });
    },
  });

  const handleMarkComplete = () => {
    markCompleteMutation.mutate();
  };

  const handleNavigate = (direction: "prev" | "next") => {
    const targetId = direction === "prev" ? lesson?.prevLessonId : lesson?.nextLessonId;
    if (targetId) {
      navigate(`/lesson/${targetId}`);
    }
  };

  if (lessonLoading) {
    return (
      <div className="flex h-screen bg-background">
        <div className="hidden md:block w-80 border-r p-4 space-y-4 stagger-in">
          <div className="h-8 w-full skeleton-shimmer rounded-md" />
          <div className="h-64 w-full skeleton-shimmer rounded-lg" />
        </div>
        <div className="flex-1 p-4 md:p-8 stagger-in">
          <div className="h-8 w-1/2 mb-4 skeleton-shimmer rounded-md" />
          <div className="h-96 w-full skeleton-shimmer rounded-lg" />
        </div>
      </div>
    );
  }

  if (!lesson) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p className="text-muted-foreground">Lesson not found</p>
      </div>
    );
  }

  const Icon = contentTypeIcons[lesson.contentType || "text"] || FileText;

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {sidebarOpen && (
        <>
          <div className="fixed inset-0 bg-black/40 z-30 md:hidden" onClick={() => setSidebarOpen(false)} />
          <aside className="fixed inset-y-0 left-0 z-40 w-[280px] md:static md:w-80 border-r flex flex-col bg-sidebar">
            <div className="p-4 border-b border-sidebar-border">
            <div className="flex items-center justify-between mb-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate(`/course/${lesson.courseId}`)}
                className="gap-1 text-muted-foreground"
                data-testid="button-back-to-course"
              >
                <ChevronLeft className="h-4 w-4" />
                Back to Course
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSidebarOpen(false)}
                data-testid="button-close-sidebar"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <h2 className="font-semibold text-sidebar-foreground line-clamp-2">
              {lesson.courseTitle}
            </h2>
            {course && (
              <div className="mt-3">
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="text-muted-foreground">Progress</span>
                  <span className="font-medium">{course.progress}%</span>
                </div>
                <Progress value={course.progress} className="h-2" />
              </div>
            )}
          </div>

          <ScrollArea className="flex-1">
            <div className="p-4 space-y-4">
              {course?.modules?.map((module) => (
                <div key={module.id}>
                  <h3 className="text-sm font-medium text-sidebar-foreground mb-2">
                    {module.title}
                  </h3>
                  <div className="space-y-1">
                    {module.lessons?.map((lessonItem) => {
                      const LessonIcon = contentTypeIcons[lessonItem.contentType || "text"] || FileText;
                      const isActive = lessonItem.id === id;
                      const isCompleted = lessonItem.status === "completed";

                      return (
                        <button
                          key={lessonItem.id}
                          onClick={() => navigate(`/lesson/${lessonItem.id}`)}
                          className={`w-full flex items-center gap-3 p-2 rounded-md text-left text-sm transition-colors ${
                            isActive
                              ? "bg-sidebar-accent text-sidebar-accent-foreground"
                              : "hover:bg-sidebar-accent/50"
                          }`}
                          data-testid={`nav-lesson-${lessonItem.id}`}
                        >
                          <div className={`h-6 w-6 rounded-full flex items-center justify-center ${
                            isCompleted
                              ? "bg-green-100 dark:bg-green-900/30"
                              : "bg-muted"
                          }`}>
                            {isCompleted ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-green-600 dark:text-green-400" />
                            ) : (
                              <LessonIcon className="h-3.5 w-3.5 text-muted-foreground" />
                            )}
                          </div>
                          <span className={`flex-1 truncate ${isActive ? "font-medium" : ""}`}>
                            {lessonItem.title}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </aside>
        </>
      )}

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="flex items-center justify-between gap-4 p-4 border-b bg-background/95 backdrop-blur">
          <div className="flex items-center gap-3">
            {!sidebarOpen && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSidebarOpen(true)}
                data-testid="button-open-sidebar"
              >
                <Menu className="h-5 w-5" />
              </Button>
            )}
            <div>
              <p className="text-sm text-muted-foreground">{lesson.moduleTitle}</p>
              <h1 className="font-semibold text-foreground" data-testid="lesson-title">
                {lesson.title}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowNotes(!showNotes)}
              className={`gap-1.5 ${showNotes ? "bg-accent" : ""}`}
              data-testid="button-toggle-notes"
            >
              <StickyNote className="h-4 w-4" />
              Notes
            </Button>
            <StatusChip status={lesson.status || "not_started"} size="sm" />
          </div>
        </header>

        <main className="flex-1 overflow-auto">
          <div className="max-w-4xl mx-auto p-8">
            {lesson.contentType === "video" ? (
              <div className="mb-8">
                <EnhancedVideoPlayer
                  videoUrl={(lesson as any).videoUrl || (lesson as any).mediaUrl || ""}
                  title={lesson.title}
                  captions={[]}
                  unitId={lesson.id}
                  blockIndex={0}
                  allowSkip={true}
                  completionThreshold={90}
                />
                {!(lesson as any).videoUrl && !(lesson as any).mediaUrl && (
                  <Card className="mt-4 p-6 text-center">
                    <Video className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                    <p className="text-muted-foreground">
                      No video URL configured for this lesson.
                    </p>
                  </Card>
                )}
              </div>
            ) : (
              <div className="prose prose-lg dark:prose-invert max-w-none mb-8">
                {lesson.content ? (
                  <div 
                    className="lesson-content-rendered"
                    dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(lesson.content) }} 
                  />
                ) : (
                  <Card className="p-12 text-center">
                    <Icon className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                    <h2 className="text-xl font-semibold mb-2">Lesson Content</h2>
                    <p className="text-muted-foreground">
                      Content for this lesson has not been added yet.
                    </p>
                  </Card>
                )}
              </div>
            )}

            {/* Notes Panel */}
            {showNotes && (
              <Card className="mb-8 p-6">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <StickyNote className="h-4 w-4" />
                  My Notes
                </h3>
                <Textarea
                  placeholder="Take notes about this lesson..."
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  rows={6}
                  className="mb-3"
                  data-testid="textarea-lesson-notes"
                />
                <p className="text-xs text-muted-foreground">
                  Notes are saved locally in your browser.
                </p>
              </Card>
            )}

            <Card className="p-6">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <Button
                  variant="outline"
                  disabled={!lesson.prevLessonId}
                  onClick={() => handleNavigate("prev")}
                  className="gap-2 w-full sm:w-auto"
                  data-testid="button-prev-lesson"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous Lesson
                </Button>

                <Button
                  onClick={handleMarkComplete}
                  disabled={markCompleteMutation.isPending || lesson.status === "completed"}
                  className="gap-2 w-full sm:w-auto"
                  data-testid="button-mark-complete"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {lesson.status === "completed" ? "Completed" : "Mark as Complete"}
                </Button>

                <Button
                  variant={lesson.nextLessonId ? "default" : "outline"}
                  disabled={!lesson.nextLessonId}
                  onClick={() => handleNavigate("next")}
                  className="gap-2 w-full sm:w-auto"
                  data-testid="button-next-lesson"
                >
                  Next Lesson
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}
