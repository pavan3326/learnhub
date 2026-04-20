import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { PageTransition, StaggerContainer, StaggerItem } from "@/components/motion";
import {
  Bell,
  CheckCheck,
  Trash2,
  Filter,
  Loader2,
  BookOpen,
  PartyPopper,
  Trophy,
  Megaphone,
  AlarmClock,
  AlertTriangle,
  BellRing,
  Inbox,
  Sparkles,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth-context";
import { useLocation } from "wouter";
import { formatDistanceToNow } from "date-fns";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

const typeConfig: Record<string, { icon: React.ComponentType<{ className?: string }>; bg: string; fg: string; label: string }> = {
  enrollment: { icon: BookOpen, bg: "bg-blue-100 dark:bg-blue-900/30", fg: "text-blue-600 dark:text-blue-400", label: "Enrollment" },
  completion: { icon: PartyPopper, bg: "bg-green-100 dark:bg-green-900/30", fg: "text-green-600 dark:text-green-400", label: "Completion" },
  achievement: { icon: Trophy, bg: "bg-purple-100 dark:bg-purple-900/30", fg: "text-purple-600 dark:text-purple-400", label: "Achievement" },
  announcement: { icon: Megaphone, bg: "bg-amber-100 dark:bg-amber-900/30", fg: "text-amber-600 dark:text-amber-400", label: "Announcement" },
  reminder: { icon: AlarmClock, bg: "bg-orange-100 dark:bg-orange-900/30", fg: "text-orange-600 dark:text-orange-400", label: "Reminder" },
  deadline: { icon: AlertTriangle, bg: "bg-red-100 dark:bg-red-900/30", fg: "text-red-600 dark:text-red-400", label: "Deadline" },
  new_content: { icon: Sparkles, bg: "bg-teal-100 dark:bg-teal-900/30", fg: "text-teal-600 dark:text-teal-400", label: "New Content" },
};

const defaultConfig = { icon: BellRing, bg: "bg-gray-100 dark:bg-gray-800", fg: "text-gray-600 dark:text-gray-400", label: "Notification" };

export default function Notifications() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const { toast } = useToast();

  const { data, isLoading } = useQuery<{ notifications: any[]; unreadCount: number }>({
    queryKey: ["/api/notifications", { limit: 50, unread: filter === "unread" }],
    queryFn: () =>
      fetch(`/api/notifications?limit=50${filter === "unread" ? "&unread=true" : ""}`, {
        credentials: "include",
      }).then((r) => r.json()),
    enabled: !!user,
  });

  const markAllRead = useMutation<unknown, unknown, void>({
    mutationFn: () => apiRequest("PATCH", "/api/notifications/mark-all-read"),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["/api/notifications"] });
      const prev = queryClient.getQueriesData({ queryKey: ["/api/notifications"] });
      queryClient.setQueriesData({ queryKey: ["/api/notifications"] }, (old: any) => {
        if (!old) return old;
        return {
          ...old,
          unreadCount: 0,
          notifications: old.notifications?.map((n: any) => ({ ...n, isRead: true })) || [],
        };
      });
      return { prev };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
      toast({ title: "All notifications marked as read" });
    },
    onError: (_err: unknown, _vars: unknown, context: any) => {
      context?.prev?.forEach(([key, val]: [any, any]) => queryClient.setQueryData(key, val));
    },
  });

  const markOneRead = useMutation<unknown, unknown, string>({
    mutationFn: (id: string) => apiRequest("PATCH", `/api/notifications/${id}/read`),
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({ queryKey: ["/api/notifications"] });
      const prev = queryClient.getQueriesData({ queryKey: ["/api/notifications"] });
      queryClient.setQueriesData({ queryKey: ["/api/notifications"] }, (old: any) => {
        if (!old) return old;
        return {
          ...old,
          unreadCount: Math.max(0, (old.unreadCount || 0) - 1),
          notifications: old.notifications?.map((n: any) =>
            n.id === id ? { ...n, isRead: true } : n
          ) || [],
        };
      });
      return { prev };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
    },
    onError: (_err: unknown, _vars: unknown, context: any) => {
      context?.prev?.forEach(([key, val]: [any, any]) => queryClient.setQueryData(key, val));
    },
  });

  const deleteNotification = useMutation<unknown, unknown, string>({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/notifications/${id}`),
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({ queryKey: ["/api/notifications"] });
      const prev = queryClient.getQueriesData({ queryKey: ["/api/notifications"] });
      queryClient.setQueriesData({ queryKey: ["/api/notifications"] }, (old: any) => {
        if (!old) return old;
        const removed = old.notifications?.find((n: any) => n.id === id);
        return {
          ...old,
          unreadCount: removed && !removed.isRead ? Math.max(0, (old.unreadCount || 0) - 1) : old.unreadCount,
          notifications: old.notifications?.filter((n: any) => n.id !== id) || [],
        };
      });
      return { prev };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
    },
    onError: (_err: unknown, _vars: unknown, context: any) => {
      context?.prev?.forEach(([key, val]: [any, any]) => queryClient.setQueryData(key, val));
    },
  });

  const notificationList = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Notifications" />

      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
        <PageTransition>
        {/* Header controls */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Inbox className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="font-medium">
                {unreadCount > 0
                  ? `${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}`
                  : "All caught up!"}
              </p>
              <p className="text-xs text-muted-foreground">{notificationList.length} total</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={filter === "all" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter("all")}
            >
              All
            </Button>
            <Button
              variant={filter === "unread" ? "default" : "outline"}
              size="sm"
              className="gap-1"
              onClick={() => setFilter("unread")}
            >
              <Filter className="h-3.5 w-3.5" />
              Unread{unreadCount > 0 && ` (${unreadCount})`}
            </Button>
            {unreadCount > 0 && (
              <Button
                variant="outline"
                size="sm"
                className="gap-1"
                onClick={() => markAllRead.mutate()}
                disabled={markAllRead.isPending}
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </Button>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-20 skeleton-shimmer rounded-xl" />
            ))}
          </div>
        ) : notificationList.length === 0 ? (
          <EmptyState
            title={filter === "unread" ? "All caught up!" : "No notifications yet"}
            description={filter === "unread"
              ? "You've read all your notifications. Great job staying on top of things!"
              : "Notifications about enrollments, deadlines, completions, and announcements will appear here as you learn."}
            variant="default"
          />
        ) : (
          <StaggerContainer className="space-y-2">
            {notificationList.map((n: any) => {
              const config = typeConfig[n.type] || defaultConfig;
              const IconComp = config.icon;
              return (
                <StaggerItem key={n.id}>
                  <Card
                    className={`overflow-hidden transition-all hover:shadow-md cursor-pointer ${
                      !n.isRead ? "ring-1 ring-primary/20 bg-primary/[0.02]" : ""
                    }`}
                    onClick={() => {
                      if (!n.isRead) markOneRead.mutate(n.id);
                      if (n.link) setLocation(n.link);
                    }}
                  >
                    <div className="flex items-start gap-4 p-4">
                      <div className={`w-10 h-10 rounded-full shrink-0 flex items-center justify-center ${config.bg}`}>
                        <IconComp className={`h-5 w-5 ${config.fg}`} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-0.5">
                          <p className={`text-sm ${!n.isRead ? "font-semibold" : "font-medium"}`}>
                            {n.title}
                          </p>
                          {!n.isRead && (
                            <span className="h-2 w-2 rounded-full bg-primary shrink-0" />
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-2">{n.message}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <Badge variant="secondary" className={`text-xs ${config.bg} ${config.fg} border-0`}>
                            {config.label}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                          </span>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="shrink-0 h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteNotification.mutate(n.id);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </Card>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        )}
        </PageTransition>
      </main>
    </div>
  );
}
