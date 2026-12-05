import { SidebarTrigger } from "@/components/ui/sidebar";
import { ThemeToggle } from "./theme-toggle";
import { Button } from "@/components/ui/button";
import { SearchAutocomplete } from "./search-autocomplete";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Bell, CheckCheck, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth-context";
import { useLocation } from "wouter";
import { formatDistanceToNow } from "date-fns";

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface TopBarProps {
  title?: string;
  subtitle?: string;
  breadcrumbs?: BreadcrumbItem[];
  showSearch?: boolean;
}

const typeIcons: Record<string, string> = {
  enrollment: "📚",
  completion: "🎉",
  achievement: "🏆",
  announcement: "📢",
  reminder: "⏰",
  deadline: "⚠️",
  new_content: "✨",
};

export function TopBar({ title, subtitle, breadcrumbs, showSearch = true }: TopBarProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const { data } = useQuery<{ notifications: any[]; unreadCount: number }>({
    queryKey: ["/api/notifications", { limit: 5 }],
    queryFn: () => fetch("/api/notifications?limit=5", { credentials: "include" }).then(r => r.json()),
    refetchInterval: 30_000,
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

  const unreadCount = data?.unreadCount || 0;
  const recentNotifications = data?.notifications || [];

  return (
    <header className="sym-header flex items-center justify-between gap-4 p-4 sticky top-0 z-40">
      {/* Symphony HDR: Forest Green gradient header, the system's one gradient and strongest brand cue */}
      <div className="flex items-center gap-2 sm:gap-4 min-w-0">
        <SidebarTrigger data-testid="button-sidebar-toggle" className="flex-shrink-0" aria-label="Toggle sidebar" />
        {title && (
          <h1 className="text-lg sm:text-xl font-semibold text-white truncate" data-testid="page-title">
            {title}
          </h1>
        )}
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        {showSearch && <SearchAutocomplete />}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative" data-testid="button-notifications" aria-label="Notifications">
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 flex items-center justify-center text-[10px] font-bold leading-none bg-destructive text-destructive-foreground border border-background rounded-full">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <div className="p-3 border-b flex items-center justify-between">
              <h3 className="font-semibold text-sm">Notifications</h3>
              {unreadCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs gap-1"
                  onClick={(e) => { e.preventDefault(); markAllRead.mutate(); }}
                >
                  <CheckCheck className="h-3 w-3" />
                  Mark all read
                </Button>
              )}
            </div>
            {recentNotifications.length === 0 ? (
              <div className="p-6 text-center">
                <Bell className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">You're all caught up!</p>
                <p className="text-xs text-muted-foreground mt-1">Notifications will appear here as they arrive.</p>
              </div>
            ) : (
              <>
                {recentNotifications.map((n: any) => (
                  <DropdownMenuItem
                    key={n.id}
                    className={`flex items-start gap-3 p-3 cursor-pointer ${!n.isRead ? "bg-primary/5" : ""}`}
                    onClick={() => {
                      if (!n.isRead) markOneRead.mutate(n.id);
                      if (n.link) setLocation(n.link);
                    }}
                  >
                    <span className="text-lg mt-0.5 shrink-0">{typeIcons[n.type] || "🔔"}</span>
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm leading-tight ${!n.isRead ? "font-semibold" : ""}`}>{n.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.message}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                      </p>
                    </div>
                    {!n.isRead && (
                      <span className="h-2 w-2 rounded-full bg-primary shrink-0 mt-1.5" />
                    )}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="p-3 justify-center text-sm text-primary cursor-pointer"
                  onClick={() => setLocation("/notifications")}
                >
                  <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                  View all notifications
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        <ThemeToggle />
      </div>
    </header>
  );
}
