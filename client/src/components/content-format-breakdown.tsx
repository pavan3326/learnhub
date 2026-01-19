import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Video, BookOpen, HelpCircle, Gamepad2 } from "lucide-react";

interface ContentBreakdown {
  video: number;
  reading: number;
  quiz: number;
  interactive: number;
}

interface ContentFormatBreakdownProps {
  courseId: string;
}

const formatConfig = [
  { key: "video", label: "Video", icon: Video, color: "bg-blue-500" },
  { key: "reading", label: "Reading", icon: BookOpen, color: "bg-green-500" },
  { key: "quiz", label: "Quiz", icon: HelpCircle, color: "bg-purple-500" },
  { key: "interactive", label: "Interactive", icon: Gamepad2, color: "bg-orange-500" },
];

export function ContentFormatBreakdown({ courseId }: ContentFormatBreakdownProps) {
  const { data: breakdown, isLoading } = useQuery<ContentBreakdown>({
    queryKey: ["/api/courses", courseId, "content-breakdown"],
    enabled: !!courseId,
  });

  if (isLoading) {
    return (
      <Card className="p-4">
        <h4 className="text-sm font-medium mb-3">Content Format</h4>
        <Skeleton className="h-4 w-full mb-2" />
        <Skeleton className="h-16" />
      </Card>
    );
  }

  if (!breakdown) return null;

  const hasContent = Object.values(breakdown).some((v) => v > 0);
  if (!hasContent) return null;

  return (
    <Card className="p-4" data-testid="content-format-breakdown">
      <h4 className="text-sm font-medium mb-3">Content Format</h4>
      
      <div className="flex h-3 rounded-full overflow-hidden mb-3">
        {formatConfig.map(({ key, color }) => {
          const percentage = breakdown[key as keyof ContentBreakdown] || 0;
          if (percentage === 0) return null;
          return (
            <div
              key={key}
              className={`${color}`}
              style={{ width: `${percentage}%` }}
              data-testid={`format-bar-${key}`}
            />
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {formatConfig.map(({ key, label, icon: Icon, color }) => {
          const percentage = breakdown[key as keyof ContentBreakdown] || 0;
          if (percentage === 0) return null;
          return (
            <div
              key={key}
              className="flex items-center gap-2 text-sm"
              data-testid={`format-item-${key}`}
            >
              <div className={`w-3 h-3 rounded-sm ${color}`} />
              <Icon className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-muted-foreground">{label}</span>
              <span className="ml-auto font-medium">{percentage}%</span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
