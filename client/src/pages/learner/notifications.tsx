import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Bell,
  CheckCheck,
  Trash2,
  Filter,
  Loader2,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth-context";
import { useLocation } from "wouter";
import { formatDistanceToNow } from "date-fns";
import { useState } from "react";

const typeIcons: Record<string, string> = {
  enrollment: "📚",
  completion: "🎉",
  achievement: "🏆",
  announcement: "📢",
  reminder: "⏰",
  deadline: "⚠️",
};

const typeLabels: Record<string, string> = {
  enrollment: "Enrollment",
  completion: "Completion",
  achievement: "Achievement",
  announcement: "Announcement",
  reminder: "Reminder",
  deadline: "Deadline",
};

const typeBadgeColors: Record<string, string> = {
  enrollment: "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300",
  completion: "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300",
  achievement: "bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300",
  announcement: "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300",
  reminder: "bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300",
  deadline: "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300",
};

export default function Notifications() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const { data, isLoading } = useQuery<{ notifications: any[]; unreadCount: number }>({
    queryKey: ["/api/notifications", { limit: 50, unread: filter === "unread" }],
    queryFn: () =>
      fetch(`/api/notifications?limit=50${filter === "unread" ? "&unread=true" : ""}`, {
        credentials: "include",
      }).then((r) => r.json()),
    enabled: !!user,
  });

  const markAllRead = useMutation({
    mutationFn: () => apiRequest("PATCH", "/api/notifications/mark-all-read"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
    },
  });

  const markOneRead = useMutation({
    mutationFn: (id: string) => apiRequest("PATCH", `/api/notifications/${id}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
    },
  });

  const deleteNotification = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/notifications/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
    },
  });

  const notificationList = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Notifications" />

      <main className="flex-1 overflow-auto p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <p className="text-muted-foreground">
              {unreadCount > 0
                ? `You have ${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}`
                : "All caught up!"}
            </p>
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
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : notificationList.length === 0 ? (
          <Card className="p-12 text-center">
            <Bell className="h-12 w-12 mx-auto mb-4 text-muted-foreground/30" />
            <h3 className="text-lg font-semibold mb-2">
              {filter === "unread" ? "No unread notifications" : "No notifications yet"}
            </h3>
            <p className="text-sm text-muted-foreground">
              {filter === "unread"
                ? "You've read all your notifications."
                : "Notifications about enrollments, completions, and announcements will appear here."}
            </p>
          </Card>
        ) : (
          <Card>
            {notificationList.map((n: any, idx: number) => (
              <div key={n.id}>
                <div
                  className={`flex items-start gap-4 p-4 transition-colors hover:bg-muted/50 cursor-pointer ${
                    !n.isRead ? "bg-primary/5" : ""
                  }`}
                  onClick={() => {
                    if (!n.isRead) markOneRead.mutate(n.id);
                    if (n.link) setLocation(n.link);
                  }}
                >
                  <span className="text-2xl mt-0.5 shrink-0">
                    {typeIcons[n.type] || "🔔"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className={`text-sm ${!n.isRead ? "font-semibold" : "font-medium"}`}>
                        {n.title}
                      </p>
                      {!n.isRead && (
                        <span className="h-2 w-2 rounded-full bg-primary shrink-0" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{n.message}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge className={typeBadgeColors[n.type] || "bg-gray-100 text-gray-700"}>
                        {typeLabels[n.type] || n.type}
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
                {idx < notificationList.length - 1 && <Separator />}
              </div>
            ))}
          </Card>
        )}
      </main>
    </div>
  );
}
