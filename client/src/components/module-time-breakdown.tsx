import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Clock, FileText, Layers } from "lucide-react";

interface ModuleTime {
  moduleId: string;
  title: string;
  durationMinutes: number;
  lessonCount: number;
}

interface ModuleTimeBreakdownProps {
  courseId: string;
}

export function ModuleTimeBreakdown({ courseId }: ModuleTimeBreakdownProps) {
  const { data: moduleTimes, isLoading } = useQuery<ModuleTime[]>({
    queryKey: ["/api/courses", courseId, "module-times"],
    enabled: !!courseId,
  });

  if (isLoading) {
    return (
      <Card className="p-4">
        <h4 className="text-sm font-medium mb-3">Time by Module</h4>
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-10" />
          ))}
        </div>
      </Card>
    );
  }

  if (!moduleTimes || moduleTimes.length === 0) return null;

  const totalDuration = moduleTimes.reduce((sum, m) => sum + m.durationMinutes, 0);

  const formatDuration = (minutes: number) => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  return (
    <Card className="p-4" data-testid="module-time-breakdown">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-sm font-medium">Time by Module</h4>
        <span className="text-xs text-muted-foreground">
          Total: {formatDuration(totalDuration)}
        </span>
      </div>

      <div className="space-y-2">
        {moduleTimes.map((module, index) => {
          const percentage = totalDuration > 0 
            ? Math.round((module.durationMinutes / totalDuration) * 100) 
            : 0;
          
          return (
            <div
              key={module.moduleId}
              className="p-2 rounded-lg bg-muted/50"
              data-testid={`module-time-${module.moduleId}`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-medium text-muted-foreground">
                  {index + 1}.
                </span>
                <span className="text-sm font-medium truncate flex-1">
                  {module.title}
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  <span>{formatDuration(module.durationMinutes)}</span>
                </div>
                <div className="flex items-center gap-1">
                  <FileText className="h-3 w-3" />
                  <span>{module.lessonCount} lessons</span>
                </div>
                <div className="ml-auto">
                  <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
