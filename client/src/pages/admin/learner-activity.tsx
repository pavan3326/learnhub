import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/data-table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import {
  Activity,
  Download,
  Calendar,
  User,
  BookOpen,
  Shield,
  Search,
  Loader2,
  LogIn,
  LogOut,
  ClipboardCheck,
  Route,
  Heart,
  StickyNote,
  Video,
  FileText,
  Award,
  Play,
  CheckCircle2,
  GraduationCap,
  CalendarDays,
  TrendingUp,
  Crown,
  AlertTriangle,
} from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow, format, subDays } from "date-fns";
import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import type { ActivityEvent } from "@shared/schema";

type ActivityEventWithId = ActivityEvent & { id: string; userName?: string | null };

// Human-readable labels for event types
const eventTypeLabels: Record<string, string> = {
  login: "Logged in",
  logout: "Logged out",
  enroll_course: "Enrolled in course",
  enroll_product: "Enrolled in product",
  complete_product: "Completed product",
  update_enrollment: "Updated enrollment",
  start_assessment: "Started assessment",
  save_assessment: "Saved assessment answers",
  submit_assessment: "Submitted assessment",
  complete_unit: "Completed unit",
  update_unit_progress: "Updated unit progress",
  subscribe_path: "Subscribed to path",
  unsubscribe_path: "Unsubscribed from path",
  video_progress: "Watched video",
  create_bookmark: "Created video bookmark",
  delete_bookmark: "Deleted video bookmark",
  document_progress: "Read document",
  create_document_note: "Created document note",
  delete_document_note: "Deleted document note",
  add_wishlist: "Added to wishlist",
  remove_wishlist: "Removed from wishlist",
  write_review: "Wrote review",
  create_note: "Created note",
  update_note: "Updated note",
  delete_note: "Deleted note",
  create_calendar_event: "Created calendar event",
  update_calendar_event: "Updated calendar event",
  scorm_initialize: "Started SCORM session",
  scorm_commit: "Saved SCORM progress",
  scorm_finish: "Finished SCORM session",
};

// Icon mapping for event types
const eventTypeIcons: Record<string, typeof Activity> = {
  login: LogIn,
  logout: LogOut,
  enroll_course: GraduationCap,
  enroll_product: GraduationCap,
  complete_product: CheckCircle2,
  update_enrollment: GraduationCap,
  start_assessment: ClipboardCheck,
  save_assessment: ClipboardCheck,
  submit_assessment: ClipboardCheck,
  complete_unit: CheckCircle2,
  update_unit_progress: BookOpen,
  subscribe_path: Route,
  unsubscribe_path: Route,
  video_progress: Video,
  create_bookmark: Video,
  delete_bookmark: Video,
  document_progress: FileText,
  create_document_note: FileText,
  delete_document_note: FileText,
  add_wishlist: Heart,
  remove_wishlist: Heart,
  write_review: Award,
  create_note: StickyNote,
  update_note: StickyNote,
  delete_note: StickyNote,
  create_calendar_event: CalendarDays,
  update_calendar_event: CalendarDays,
  scorm_initialize: Play,
  scorm_commit: Play,
  scorm_finish: Play,
};

// Color classes for event categories
const eventCategoryColors: Record<string, string> = {
  auth: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  learning: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  assessment: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  engagement: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
  content: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-200",
};

function getEventCategory(eventType: string): string {
  if (["login", "logout"].includes(eventType)) return "auth";
  if (["enroll_course", "enroll_product", "complete_product", "update_enrollment", "complete_unit", "update_unit_progress", "subscribe_path", "unsubscribe_path"].includes(eventType)) return "learning";
  if (["start_assessment", "save_assessment", "submit_assessment"].includes(eventType)) return "assessment";
  if (["video_progress", "create_bookmark", "delete_bookmark", "document_progress", "create_document_note", "delete_document_note", "scorm_initialize", "scorm_commit", "scorm_finish"].includes(eventType)) return "content";
  return "engagement";
}

export default function LearnerActivityPage() {
  const { toast } = useToast();
  const [dateRange, setDateRange] = useState("7days");
  const [eventCategory, setEventCategory] = useState("all");
  const [entityType, setEntityType] = useState("all");
  const [userFilter, setUserFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 25;

  const getDateRangeFilter = () => {
    const now = new Date();
    switch (dateRange) {
      case "24hours": return subDays(now, 1);
      case "7days": return subDays(now, 7);
      case "30days": return subDays(now, 30);
      case "90days": return subDays(now, 90);
      default: return subDays(now, 7);
    }
  };

  const getDaysCount = () => {
    switch (dateRange) {
      case "24hours": return 1;
      case "7days": return 7;
      case "30days": return 30;
      case "90days": return 90;
      default: return 7;
    }
  };

  // Map front-end categories to sets of event types for server-side filter
  const categoryToEventTypes: Record<string, string[]> = {
    auth: ["login", "logout"],
    learning: ["enroll_course", "enroll_product", "complete_product", "update_enrollment", "complete_unit", "update_unit_progress", "subscribe_path", "unsubscribe_path"],
    assessment: ["start_assessment", "save_assessment", "submit_assessment"],
    content: ["video_progress", "create_bookmark", "delete_bookmark", "document_progress", "create_document_note", "delete_document_note", "scorm_initialize", "scorm_commit", "scorm_finish"],
    engagement: ["add_wishlist", "remove_wishlist", "write_review", "create_note", "update_note", "delete_note", "create_calendar_event", "update_calendar_event"],
  };

  const buildQueryParams = () => {
    const params = new URLSearchParams();
    params.set("limit", String(pageSize));
    params.set("offset", String(page * pageSize));
    params.set("fromDate", getDateRangeFilter().toISOString());
    if (entityType !== "all") params.set("entityType", entityType);
    // When a category is selected, send the first event type of that category to server
    // (server filters by eventType); for full match we also do client-side filtering
    if (eventCategory !== "all") {
      const types = categoryToEventTypes[eventCategory];
      if (types && types.length > 0) params.set("eventType", types[0]);
    }
    if (userFilter !== "all") params.set("userId", userFilter);
    return params.toString();
  };

  // Learners list for user filter dropdown
  const { data: usersData } = useQuery<{ id: string; name: string }[]>({
    queryKey: ["/api/admin/users"],
    queryFn: async () => {
      const resp = await fetch("/api/admin/users");
      if (!resp.ok) return [];
      const all: any[] = await resp.json();
      return all.filter((u: any) => u.role === "learner").map((u: any) => ({ id: u.id, name: u.name || u.email }));
    },
  });

  // Activity insights for trend chart, top/inactive learners
  const { data: insights } = useQuery<{
    trend: { date: string; count: number }[];
    topLearners: { userId: string; name: string; eventCount: number }[];
    inactiveLearners: { id: string; name: string; email: string; lastActivity: string | null }[];
  }>({
    queryKey: ["/api/admin/activity-insights", dateRange],
    queryFn: async () => {
      const resp = await fetch(`/api/admin/activity-insights?days=${getDaysCount()}`);
      if (!resp.ok) throw new Error("Failed");
      return resp.json();
    },
  });

  const { data, isLoading } = useQuery<{ events: ActivityEvent[]; total: number; categoryCounts?: { learning: number; assessment: number; content: number; auth: number } }>({
    queryKey: ["/api/admin/activity-events", dateRange, eventCategory, entityType, page],
    queryFn: async () => {
      const response = await fetch(`/api/admin/activity-events?${buildQueryParams()}`);
      if (!response.ok) throw new Error("Failed to fetch activity events");
      return response.json();
    },
  });

  const events: ActivityEventWithId[] = (data?.events || []).map((e: any) => ({
    ...e,
    id: e.eventId,
  }));

  // Client-side search + category filter
  const filteredEvents = events.filter((e) => {
    // Category filter (client-side since server only supports single eventType)
    if (eventCategory !== "all") {
      const category = getEventCategory(e.eventType);
      if (category !== eventCategory) return false;
    }
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      (e.eventType || "").toLowerCase().includes(q) ||
      (e.entityName || "").toLowerCase().includes(q) ||
      (e.entityType || "").toLowerCase().includes(q) ||
      (e.userName || "").toLowerCase().includes(q) ||
      (eventTypeLabels[e.eventType] || "").toLowerCase().includes(q) ||
      JSON.stringify(e.metadata || {}).toLowerCase().includes(q)
    );
  });

  const total = data?.total || 0;
  const totalPages = Math.ceil(total / pageSize);

  const renderMetadata = (event: ActivityEvent) => {
    const meta = event.metadata as Record<string, unknown> | null;
    if (!meta || Object.keys(meta).length === 0) return null;

    const highlights: string[] = [];
    if (meta.score !== undefined) highlights.push(`Score: ${meta.score}%`);
    if (meta.passed !== undefined) highlights.push(meta.passed ? "Passed" : "Failed");
    if (meta.percentWatched !== undefined) highlights.push(`Watched: ${meta.percentWatched}%`);
    if (meta.percentViewed !== undefined) highlights.push(`Read: ${meta.percentViewed}%`);
    if (meta.rating !== undefined) highlights.push(`Rating: ${meta.rating}/5`);
    if (meta.lessonStatus) highlights.push(`Status: ${meta.lessonStatus}`);
    if (meta.attemptNumber) highlights.push(`Attempt #${meta.attemptNumber}`);
    if (meta.status) highlights.push(`→ ${meta.status}`);
    if (meta.unitCompleted) highlights.push("Unit completed");

    if (highlights.length === 0) return null;
    return (
      <div className="flex flex-wrap gap-1 mt-1">
        {highlights.map((h, i) => (
          <Badge key={i} variant="outline" className="text-[10px] px-1.5 py-0">
            {h}
          </Badge>
        ))}
      </div>
    );
  };

  const columns = [
    {
      key: "createdAt" as keyof ActivityEventWithId,
      header: "Time",
      render: (event: ActivityEventWithId) => (
        <div className="text-xs">
          <div className="font-medium">
            {formatDistanceToNow(new Date(event.createdAt!), { addSuffix: true })}
          </div>
          <div className="text-muted-foreground">
            {format(new Date(event.createdAt!), "MMM d, yyyy HH:mm")}
          </div>
        </div>
      ),
    },
    {
      key: "eventType" as keyof ActivityEventWithId,
      header: "Event",
      render: (event: ActivityEventWithId) => {
        const Icon = eventTypeIcons[event.eventType] || Activity;
        const category = getEventCategory(event.eventType);
        const colorClass = eventCategoryColors[category] || eventCategoryColors.engagement;
        return (
          <div className="flex items-start gap-2">
            <div className={`p-1.5 rounded ${colorClass}`}>
              <Icon className="h-3.5 w-3.5" />
            </div>
            <div>
              <div className="text-sm font-medium">
                {eventTypeLabels[event.eventType] || event.eventType}
              </div>
              {renderMetadata(event)}
            </div>
          </div>
        );
      },
    },
    {
      key: "userId" as keyof ActivityEventWithId,
      header: "Learner",
      render: (event: ActivityEventWithId) => (
        <div className="flex items-center gap-2">
          <User className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-sm">{event.userName || "Unknown"}</span>
        </div>
      ),
    },
    {
      key: "entityType" as keyof ActivityEventWithId,
      header: "Entity",
      render: (event: ActivityEventWithId) => (
        <div>
          <Badge variant="outline" className="text-[10px] mb-0.5">
            {event.entityType || "-"}
          </Badge>
          <div className="text-xs text-muted-foreground">
            {event.entityName || "-"}
          </div>
        </div>
      ),
    },
    {
      key: "eventId" as keyof ActivityEventWithId,
      header: "Category",
      render: (event: ActivityEventWithId) => {
        const category = getEventCategory(event.eventType);
        const colorClass = eventCategoryColors[category] || "";
        return (
          <Badge className={`text-[10px] ${colorClass}`}>
            {category}
          </Badge>
        );
      },
    },
  ];

  const handleExport = async () => {
    try {
      const response = await fetch(
        `/api/admin/activity-events?limit=1000&fromDate=${getDateRangeFilter().toISOString()}`
      );
      if (!response.ok) throw new Error("Export failed");
      const result = await response.json();
      const allEvents = result.events as ActivityEvent[];

      const headers = ["Timestamp", "Event Type", "Event Label", "Learner Name", "Entity Type", "Entity Name", "Category", "Metadata", "User ID"];
      const rows = allEvents.map((e: any) => [
        e.createdAt ? format(new Date(e.createdAt), "yyyy-MM-dd HH:mm:ss") : "",
        e.eventType,
        eventTypeLabels[e.eventType] || e.eventType,
        e.userName || "Unknown",
        e.entityType || "",
        e.entityName || "",
        getEventCategory(e.eventType),
        JSON.stringify(e.metadata || {}),
        e.userId,
      ]);

      const csv = [
        headers.join(","),
        ...rows.map((r) =>
          r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")
        ),
      ].join("\n");

      const blob = new Blob([csv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `learner-activity-${format(new Date(), "yyyy-MM-dd")}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({ title: "Export complete", description: `Exported ${allEvents.length} activity events` });
    } catch {
      toast({ title: "Export failed", description: "Could not export activity events", variant: "destructive" });
    }
  };

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Learner Activity Log" />
      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Activity className="h-6 w-6 text-primary" />
              Learner Activity Log
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              Track all learner interactions — logins, enrollments, progress, assessments, and more
            </p>
          </div>
          <Button variant="outline" onClick={handleExport} className="gap-2">
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>

        {/* Filters */}
        <Card className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search events, entities, metadata..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            {/* Date Range */}
            <Select value={dateRange} onValueChange={(v) => { setDateRange(v); setPage(0); }}>
              <SelectTrigger className="w-[160px]">
                <Calendar className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="24hours">Last 24 Hours</SelectItem>
                <SelectItem value="7days">Last 7 Days</SelectItem>
                <SelectItem value="30days">Last 30 Days</SelectItem>
                <SelectItem value="90days">Last 90 Days</SelectItem>
              </SelectContent>
            </Select>

            {/* Event Category */}
            <Select value={eventCategory} onValueChange={(v) => { setEventCategory(v); setPage(0); }}>
              <SelectTrigger className="w-[160px]">
                <Activity className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="auth">Auth</SelectItem>
                <SelectItem value="learning">Learning</SelectItem>
                <SelectItem value="assessment">Assessment</SelectItem>
                <SelectItem value="content">Content</SelectItem>
                <SelectItem value="engagement">Engagement</SelectItem>
              </SelectContent>
            </Select>

            {/* Learner Filter */}
            <Select value={userFilter} onValueChange={(v) => { setUserFilter(v); setPage(0); }}>
              <SelectTrigger className="w-[180px]">
                <User className="h-4 w-4 mr-2" />
                <SelectValue placeholder="All Learners" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Learners</SelectItem>
                {(usersData || []).map((u) => (
                  <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Entity Type */}
            <Select value={entityType} onValueChange={(v) => { setEntityType(v); setPage(0); }}>
              <SelectTrigger className="w-[160px]">
                <Shield className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Entities</SelectItem>
                <SelectItem value="auth">Auth</SelectItem>
                <SelectItem value="course">Course</SelectItem>
                <SelectItem value="product">Product</SelectItem>
                <SelectItem value="unit">Unit</SelectItem>
                <SelectItem value="assessment">Assessment</SelectItem>
                <SelectItem value="path">Path</SelectItem>
                <SelectItem value="note">Note</SelectItem>
                <SelectItem value="calendar">Calendar</SelectItem>
                <SelectItem value="wishlist">Wishlist</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </Card>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: "Total Events", value: total, icon: Activity, color: "text-blue-600" },
            { label: "Learning", value: data?.categoryCounts?.learning ?? 0, icon: BookOpen, color: "text-green-600" },
            { label: "Assessments", value: data?.categoryCounts?.assessment ?? 0, icon: ClipboardCheck, color: "text-purple-600" },
            { label: "Content", value: data?.categoryCounts?.content ?? 0, icon: Video, color: "text-cyan-600" },
            { label: "Auth", value: data?.categoryCounts?.auth ?? 0, icon: Shield, color: "text-amber-600" },
          ].map((stat) => (
            <Card key={stat.label} className="p-3 flex items-center gap-3">
              <stat.icon className={`h-5 w-5 ${stat.color}`} />
              <div>
                <div className="text-lg font-bold">{stat.value}</div>
                <div className="text-xs text-muted-foreground">{stat.label}</div>
              </div>
            </Card>
          ))}
        </div>

        {/* Activity Trend + Insights Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Trend Chart */}
          <Card className="lg:col-span-2 p-4">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-semibold">Activity Trend</h3>
            </div>
            {insights?.trend && insights.trend.length > 0 ? (
              <ResponsiveContainer width="100%" height={180}>
                <AreaChart data={insights.trend}>
                  <defs>
                    <linearGradient id="activityGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                  <XAxis dataKey="date" tickFormatter={(d) => format(new Date(d), "MMM d")} tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} width={30} />
                  <Tooltip
                    labelFormatter={(d) => format(new Date(d as string), "MMM d, yyyy")}
                    formatter={(value: number) => [value, "Events"]}
                  />
                  <Area type="monotone" dataKey="count" stroke="hsl(var(--primary))" fill="url(#activityGrad)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[180px] flex items-center justify-center text-muted-foreground text-sm">No trend data</div>
            )}
          </Card>

          {/* Top Learners + Inactive */}
          <div className="flex flex-col gap-4">
            {/* Top Learners */}
            <Card className="p-4 flex-1">
              <div className="flex items-center gap-2 mb-3">
                <Crown className="h-4 w-4 text-amber-500" />
                <h3 className="text-sm font-semibold">Top Learners</h3>
              </div>
              {insights?.topLearners && insights.topLearners.length > 0 ? (
                <div className="space-y-2">
                  {insights.topLearners.slice(0, 5).map((l, i) => (
                    <div key={l.userId} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`text-xs font-bold w-4 ${i === 0 ? "text-amber-500" : i === 1 ? "text-gray-400" : i === 2 ? "text-orange-400" : "text-muted-foreground"}`}>
                          {i + 1}
                        </span>
                        <span className="truncate">{l.name || "Unknown"}</span>
                      </div>
                      <Badge variant="secondary" className="text-[10px] shrink-0">{l.eventCount}</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">No data</p>
              )}
            </Card>

            {/* Inactive Learners */}
            <Card className="p-4 flex-1">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="h-4 w-4 text-red-500" />
                <h3 className="text-sm font-semibold">Inactive Learners</h3>
              </div>
              {insights?.inactiveLearners && insights.inactiveLearners.length > 0 ? (
                <div className="space-y-2">
                  {insights.inactiveLearners.slice(0, 5).map((l) => (
                    <div key={l.id} className="flex items-center justify-between text-sm">
                      <span className="truncate text-muted-foreground">{l.name || l.email}</span>
                      <span className="text-[10px] text-muted-foreground shrink-0">
                        {l.lastActivity ? formatDistanceToNow(new Date(l.lastActivity), { addSuffix: true }) : "Never"}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">All learners active</p>
              )}
            </Card>
          </div>
        </div>

        {/* Data Table */}
        {isLoading ? (
          <Card className="p-12 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </Card>
        ) : filteredEvents.length === 0 ? (
          <Card className="p-12 text-center text-muted-foreground">
            <Activity className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <h3 className="font-medium mb-1">No activity events found</h3>
            <p className="text-sm">Try adjusting the filters or date range</p>
          </Card>
        ) : (
          <DataTable data={filteredEvents} columns={columns} />
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Showing {page * pageSize + 1}–{Math.min((page + 1) * pageSize, total)} of {total} events
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 0}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages - 1}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
