import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, Clock, AlertCircle, CheckCircle2, Target, Bell } from "lucide-react";
import { format, isToday, isTomorrow, isPast, addDays } from "date-fns";

interface CalendarEvent {
  eventId: string;
  userId: string;
  title: string;
  description: string | null;
  eventType: "deadline" | "scheduled" | "reminder" | "milestone";
  courseId: string | null;
  eventDate: string;
  isCompleted: boolean;
}

const eventTypeConfig: Record<string, { icon: typeof Calendar; color: string }> = {
  deadline: { icon: AlertCircle, color: "text-red-500" },
  scheduled: { icon: Clock, color: "text-blue-500" },
  reminder: { icon: Bell, color: "text-amber-500" },
  milestone: { icon: Target, color: "text-green-500" },
};

export function LearningCalendar() {
  const { data: events, isLoading, isError, refetch } = useQuery<CalendarEvent[]>({
    queryKey: ["/api/learner/calendar"],
  });

  if (isLoading) {
    return (
      <Card className="p-4" data-testid="calendar-loading">
        <div className="flex items-center gap-2 mb-4">
          <Calendar className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Upcoming</h3>
        </div>
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card className="p-4" data-testid="calendar-error">
        <div className="flex items-center gap-2 mb-4">
          <Calendar className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Upcoming</h3>
        </div>
        <div className="text-center py-4 text-muted-foreground">
          <p className="text-sm">Failed to load calendar</p>
          <button onClick={() => refetch()} className="text-xs text-primary underline mt-1" data-testid="button-retry-calendar">
            Retry
          </button>
        </div>
      </Card>
    );
  }

  const upcomingEvents = events
    ?.filter((e) => !e.isCompleted && !isPast(new Date(e.eventDate)))
    .sort((a, b) => new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime())
    .slice(0, 5) || [];

  const formatEventDate = (dateStr: string) => {
    const date = new Date(dateStr);
    if (isToday(date)) return "Today";
    if (isTomorrow(date)) return "Tomorrow";
    return format(date, "MMM d");
  };

  return (
    <Card className="p-4" data-testid="learning-calendar">
      <div className="flex items-center gap-2 mb-4">
        <Calendar className="h-5 w-5 text-primary" />
        <h3 className="font-semibold">Upcoming Deadlines</h3>
        {upcomingEvents.length > 0 && (
          <Badge variant="secondary" className="ml-auto">
            {upcomingEvents.length}
          </Badge>
        )}
      </div>

      {upcomingEvents.length === 0 ? (
        <div className="text-center py-4 text-muted-foreground">
          <CheckCircle2 className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">No upcoming deadlines</p>
          <p className="text-xs mt-1">You're all caught up!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {upcomingEvents.map((event) => {
            const config = eventTypeConfig[event.eventType] || eventTypeConfig.deadline;
            const IconComponent = config.icon;
            const eventDate = new Date(event.eventDate);
            const isUrgent = isToday(eventDate) || isTomorrow(eventDate);

            return (
              <div
                key={event.eventId}
                className={`flex items-start gap-3 p-3 rounded-lg border ${
                  isUrgent ? "border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-900/20" : "border-border"
                }`}
                data-testid={`calendar-event-${event.eventId}`}
              >
                <IconComponent className={`h-5 w-5 mt-0.5 ${config.color}`} />
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{event.title}</p>
                  {event.description && (
                    <p className="text-sm text-muted-foreground truncate">{event.description}</p>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <p className={`text-sm font-medium ${isUrgent ? "text-red-600 dark:text-red-400" : ""}`}>
                    {formatEventDate(event.eventDate)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {format(eventDate, "h:mm a")}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
