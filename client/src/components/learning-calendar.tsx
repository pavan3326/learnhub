import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, Clock, AlertCircle, CheckCircle2, Target, Bell, ChevronLeft, ChevronRight } from "lucide-react";
import { format, isToday, isTomorrow, isPast, addDays, startOfMonth, endOfMonth, eachDayOfInterval, getDay, isSameMonth, isSameDay, addMonths, subMonths } from "date-fns";
import { useState, useMemo } from "react";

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

const eventTypeConfig: Record<string, { icon: typeof Calendar; color: string; dotColor: string }> = {
  deadline: { icon: AlertCircle, color: "text-red-500", dotColor: "bg-red-500" },
  scheduled: { icon: Clock, color: "text-blue-500", dotColor: "bg-blue-500" },
  reminder: { icon: Bell, color: "text-amber-500", dotColor: "bg-amber-500" },
  milestone: { icon: Target, color: "text-green-500", dotColor: "bg-green-500" },
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function LearningCalendar() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const { data: events, isLoading, isError, refetch } = useQuery<CalendarEvent[]>({
    queryKey: ["/api/learner/calendar", format(currentMonth, "yyyy-MM")],
    queryFn: async () => {
      const monthStart = startOfMonth(currentMonth);
      const monthEnd = endOfMonth(currentMonth);
      const params = new URLSearchParams({
        startDate: monthStart.toISOString(),
        endDate: monthEnd.toISOString(),
      });
      const res = await fetch(`/api/learner/calendar?${params}`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch calendar events");
      return res.json();
    },
  });

  // Build calendar days for current month view
  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
    
    // Pad start with empty days for alignment
    const startPadding = getDay(monthStart);
    return { days, startPadding };
  }, [currentMonth]);

  // Map events to dates for quick lookup
  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    events?.forEach((event) => {
      const dateKey = format(new Date(event.eventDate), "yyyy-MM-dd");
      const existing = map.get(dateKey) || [];
      existing.push(event);
      map.set(dateKey, existing);
    });
    return map;
  }, [events]);

  // Events for the selected date
  const selectedDateEvents = useMemo(() => {
    if (!selectedDate) return [];
    const dateKey = format(selectedDate, "yyyy-MM-dd");
    return eventsByDate.get(dateKey) || [];
  }, [selectedDate, eventsByDate]);

  // Upcoming events list
  const upcomingEvents = useMemo(() => {
    return events
      ?.filter((e) => !e.isCompleted && !isPast(new Date(e.eventDate)))
      .sort((a, b) => new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime())
      .slice(0, 5) || [];
  }, [events]);

  if (isLoading) {
    return (
      <Card className="p-4" data-testid="calendar-loading">
        <div className="flex items-center gap-2 mb-4">
          <Calendar className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Learning Calendar</h3>
        </div>
        <Skeleton className="h-64" />
      </Card>
    );
  }

  if (isError) {
    return (
      <Card className="p-4" data-testid="calendar-error">
        <div className="flex items-center gap-2 mb-4">
          <Calendar className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Learning Calendar</h3>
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

  const formatEventDate = (dateStr: string) => {
    const date = new Date(dateStr);
    if (isToday(date)) return "Today";
    if (isTomorrow(date)) return "Tomorrow";
    return format(date, "MMM d");
  };

  return (
    <Card className="p-4" data-testid="learning-calendar">
      {/* Month Header with Navigation */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Learning Calendar</h3>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
            data-testid="button-prev-month"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-medium min-w-[120px] text-center">
            {format(currentMonth, "MMMM yyyy")}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
            data-testid="button-next-month"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="mb-4">
        {/* Weekday headers */}
        <div className="grid grid-cols-7 gap-0.5 mb-1">
          {WEEKDAYS.map((day) => (
            <div key={day} className="text-center text-xs font-medium text-muted-foreground py-1">
              {day}
            </div>
          ))}
        </div>

        {/* Day cells */}
        <div className="grid grid-cols-7 gap-0.5">
          {/* Empty padding cells */}
          {Array.from({ length: calendarDays.startPadding }).map((_, i) => (
            <div key={`pad-${i}`} className="h-9" />
          ))}

          {/* Actual day cells */}
          {calendarDays.days.map((day) => {
            const dateKey = format(day, "yyyy-MM-dd");
            const dayEvents = eventsByDate.get(dateKey) || [];
            const isSelected = selectedDate && isSameDay(day, selectedDate);
            const today = isToday(day);
            const hasDeadline = dayEvents.some((e) => e.eventType === "deadline" && !e.isCompleted);
            const hasEvents = dayEvents.length > 0;

            return (
              <button
                key={dateKey}
                onClick={() => setSelectedDate(isSelected ? null : day)}
                className={`h-9 rounded-md text-xs font-medium relative flex flex-col items-center justify-center transition-colors
                  ${today ? "bg-primary text-primary-foreground" : ""}
                  ${isSelected && !today ? "bg-accent ring-1 ring-primary" : ""}
                  ${!today && !isSelected ? "hover:bg-accent" : ""}
                  ${hasDeadline && !today ? "text-red-600 dark:text-red-400 font-bold" : ""}
                `}
                data-testid={`calendar-day-${dateKey}`}
              >
                {format(day, "d")}
                {hasEvents && (
                  <div className="flex gap-0.5 absolute bottom-0.5">
                    {dayEvents.slice(0, 3).map((evt, i) => {
                      const config = eventTypeConfig[evt.eventType] || eventTypeConfig.deadline;
                      return (
                        <div
                          key={i}
                          className={`h-1 w-1 rounded-full ${today ? "bg-primary-foreground" : config.dotColor}`}
                        />
                      );
                    })}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Date Events */}
      {selectedDate && (
        <div className="mb-4 border-t pt-3">
          <h4 className="text-sm font-medium mb-2">
            {isToday(selectedDate) ? "Today" : format(selectedDate, "EEEE, MMM d")}
          </h4>
          {selectedDateEvents.length === 0 ? (
            <p className="text-xs text-muted-foreground">No events on this day</p>
          ) : (
            <div className="space-y-2">
              {selectedDateEvents.map((event) => {
                const config = eventTypeConfig[event.eventType] || eventTypeConfig.deadline;
                const IconComponent = config.icon;
                return (
                  <div key={event.eventId} className="flex items-center gap-2 text-sm">
                    <IconComponent className={`h-3.5 w-3.5 ${config.color}`} />
                    <span className={`flex-1 truncate ${event.isCompleted ? "line-through text-muted-foreground" : ""}`}>
                      {event.title}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(event.eventDate), "h:mm a")}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Upcoming Events Section */}
      <div className="border-t pt-3">
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-sm font-medium">Upcoming</h4>
          {upcomingEvents.length > 0 && (
            <Badge variant="secondary" className="text-xs">
              {upcomingEvents.length}
            </Badge>
          )}
        </div>

        {upcomingEvents.length === 0 ? (
          <div className="text-center py-3 text-muted-foreground">
            <CheckCircle2 className="h-6 w-6 mx-auto mb-1 opacity-50" />
            <p className="text-xs">No upcoming deadlines</p>
          </div>
        ) : (
          <div className="space-y-2">
            {upcomingEvents.map((event) => {
              const config = eventTypeConfig[event.eventType] || eventTypeConfig.deadline;
              const IconComponent = config.icon;
              const eventDate = new Date(event.eventDate);
              const isUrgent = isToday(eventDate) || isTomorrow(eventDate);

              return (
                <div
                  key={event.eventId}
                  className={`flex items-start gap-2 p-2 rounded-lg border text-sm ${
                    isUrgent ? "border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-900/20" : "border-border"
                  }`}
                  data-testid={`calendar-event-${event.eventId}`}
                >
                  <IconComponent className={`h-4 w-4 mt-0.5 ${config.color}`} />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate text-sm">{event.title}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`text-xs font-medium ${isUrgent ? "text-red-600 dark:text-red-400" : ""}`}>
                      {formatEventDate(event.eventDate)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Card>
  );
}
