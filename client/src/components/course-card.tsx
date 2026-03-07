import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusChip } from "./status-chip";
import { ProgressBar } from "./progress-bar";
import type { CourseWithProgress } from "@shared/schema";
import { Clock, Calendar, ArrowRight, BookOpen } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface CourseCardProps {
  course: CourseWithProgress;
  onContinue?: (courseId: string) => void;
  onOpen?: (courseId: string) => void;
}

export function CourseCard({ course, onContinue, onOpen }: CourseCardProps) {
  const hasStarted = course.status !== "not_started";
  
  const formatDuration = (minutes?: number | null) => {
    if (!minutes) return null;
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  return (
    <Card 
      className="overflow-hidden hover-elevate group cursor-pointer"
      onClick={() => onOpen?.(course.id)}
      data-testid={`course-card-${course.id}`}
    >
      <div className="relative aspect-video bg-gradient-to-br from-primary/20 to-primary/5">
        {course.thumbnailUrl ? (
          <img 
            src={course.thumbnailUrl} 
            alt={course.title}
            loading="lazy"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <BookOpen className="h-12 w-12 text-primary/40" />
          </div>
        )}
        <div className="absolute top-3 right-3">
          <StatusChip status={course.status} size="sm" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
      </div>
      
      <div className="p-4 space-y-4">
        <div>
          <h3 className="font-semibold text-lg text-foreground line-clamp-1 group-hover:text-primary transition-colors" data-testid="course-title">
            {course.title}
          </h3>
          {course.description && (
            <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
              {course.description}
            </p>
          )}
        </div>
        
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          {course.duration && (
            <div className="flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              <span>{formatDuration(course.duration)}</span>
            </div>
          )}
          {course.dueDate && (
            <div className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              <span>Due {formatDistanceToNow(new Date(course.dueDate), { addSuffix: true })}</span>
            </div>
          )}
        </div>

        {hasStarted && (
          <ProgressBar value={course.progress} showLabel size="sm" />
        )}

        <div className="flex items-center justify-between pt-2">
          {course.lastAccessedAt && (
            <span className="text-xs text-muted-foreground">
              Last accessed {formatDistanceToNow(new Date(course.lastAccessedAt), { addSuffix: true })}
            </span>
          )}
          <Button 
            size="sm" 
            className="ml-auto gap-1"
            onClick={(e) => {
              e.stopPropagation();
              onContinue?.(course.id);
            }}
            data-testid={`button-continue-${course.id}`}
          >
            {hasStarted ? "Continue" : "Start"}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
