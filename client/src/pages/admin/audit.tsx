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
  FileText,
  Download,
  Calendar,
  User,
  Settings,
  BookOpen,
  Users,
  Shield,
  Search,
} from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow, format } from "date-fns";

interface AuditLogEntry {
  id: string;
  action: string;
  category: "user" | "course" | "cohort" | "enrollment" | "system" | "auth";
  actor: string;
  actorRole: string;
  target?: string;
  details: string;
  ipAddress: string;
  timestamp: Date;
}

const auditLogs: AuditLogEntry[] = [
  {
    id: "1",
    action: "User Created",
    category: "user",
    actor: "Admin User",
    actorRole: "admin",
    target: "john.smith@example.com",
    details: "Created new user account with learner role",
    ipAddress: "192.168.1.100",
    timestamp: new Date(Date.now() - 1000 * 60 * 15),
  },
  {
    id: "2",
    action: "Course Enrollment",
    category: "enrollment",
    actor: "Admin User",
    actorRole: "admin",
    target: "Leadership Fundamentals",
    details: "Enrolled 25 learners from Sales Team cohort",
    ipAddress: "192.168.1.100",
    timestamp: new Date(Date.now() - 1000 * 60 * 45),
  },
  {
    id: "3",
    action: "Login Success",
    category: "auth",
    actor: "Jane Instructor",
    actorRole: "instructor",
    details: "Successful login from Chrome on Windows",
    ipAddress: "10.0.0.55",
    timestamp: new Date(Date.now() - 1000 * 60 * 60),
  },
  {
    id: "4",
    action: "Course Settings Updated",
    category: "course",
    actor: "Admin User",
    actorRole: "admin",
    target: "Sales Training Q1",
    details: "Changed enrollment mode from open to assigned",
    ipAddress: "192.168.1.100",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2),
  },
  {
    id: "5",
    action: "Cohort Created",
    category: "cohort",
    actor: "Admin User",
    actorRole: "admin",
    target: "Engineering Team Q1",
    details: "Created new cohort with 30 initial members",
    ipAddress: "192.168.1.100",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 3),
  },
  {
    id: "6",
    action: "Password Reset",
    category: "auth",
    actor: "Admin User",
    actorRole: "admin",
    target: "demo_learner",
    details: "Admin initiated password reset for user",
    ipAddress: "192.168.1.100",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 5),
  },
  {
    id: "7",
    action: "User Deactivated",
    category: "user",
    actor: "Admin User",
    actorRole: "admin",
    target: "former.employee@example.com",
    details: "User account deactivated",
    ipAddress: "192.168.1.100",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24),
  },
  {
    id: "8",
    action: "System Settings Changed",
    category: "system",
    actor: "Admin User",
    actorRole: "admin",
    details: "Updated notification settings for due date reminders",
    ipAddress: "192.168.1.100",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 48),
  },
];

export default function AuditLog() {
  const { toast } = useToast();
  const [dateRange, setDateRange] = useState("7days");
  const [category, setCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const handleExport = () => {
    const headers = ["Timestamp", "Action", "Category", "Actor", "Target", "Details", "IP Address"];
    const rows = auditLogs.map((log) => [
      format(log.timestamp, "yyyy-MM-dd HH:mm:ss"),
      log.action,
      log.category,
      log.actor,
      log.target || "-",
      log.details,
      log.ipAddress,
    ]);

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-log-${format(new Date(), "yyyy-MM-dd")}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast({
      title: "Export complete",
      description: "Audit log has been downloaded as CSV.",
    });
  };

  const categoryIcons = {
    user: User,
    course: BookOpen,
    cohort: Users,
    enrollment: BookOpen,
    system: Settings,
    auth: Shield,
  };

  const categoryColors = {
    user: "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300",
    course: "bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300",
    cohort: "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300",
    enrollment: "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300",
    system: "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300",
    auth: "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300",
  };

  const filteredLogs = auditLogs.filter((log) => {
    if (category !== "all" && log.category !== category) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        log.action.toLowerCase().includes(query) ||
        log.actor.toLowerCase().includes(query) ||
        log.target?.toLowerCase().includes(query) ||
        log.details.toLowerCase().includes(query)
      );
    }
    return true;
  });

  const columns = [
    {
      key: "timestamp",
      header: "Time",
      sortable: true,
      render: (log: AuditLogEntry) => (
        <div>
          <p className="text-sm font-medium">
            {formatDistanceToNow(log.timestamp, { addSuffix: true })}
          </p>
          <p className="text-xs text-muted-foreground">
            {format(log.timestamp, "MMM d, yyyy HH:mm")}
          </p>
        </div>
      ),
    },
    {
      key: "action",
      header: "Action",
      sortable: true,
      render: (log: AuditLogEntry) => {
        const Icon = categoryIcons[log.category];
        return (
          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded ${categoryColors[log.category]}`}>
              <Icon className="h-3.5 w-3.5" />
            </div>
            <span className="font-medium">{log.action}</span>
          </div>
        );
      },
    },
    {
      key: "actor",
      header: "Actor",
      render: (log: AuditLogEntry) => (
        <div>
          <p className="text-sm">{log.actor}</p>
          <Badge variant="secondary" className="text-xs mt-1">
            {log.actorRole}
          </Badge>
        </div>
      ),
    },
    {
      key: "target",
      header: "Target",
      render: (log: AuditLogEntry) => (
        <span className="text-sm text-muted-foreground">{log.target || "-"}</span>
      ),
    },
    {
      key: "details",
      header: "Details",
      render: (log: AuditLogEntry) => (
        <p className="text-sm text-muted-foreground max-w-xs truncate">
          {log.details}
        </p>
      ),
    },
    {
      key: "ipAddress",
      header: "IP Address",
      render: (log: AuditLogEntry) => (
        <code className="text-xs bg-muted px-1.5 py-0.5 rounded">
          {log.ipAddress}
        </code>
      ),
    },
  ];

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Audit Log" />

      <main className="flex-1 overflow-auto p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-muted-foreground">
            Track all system activities and changes
          </p>
          <Button variant="outline" className="gap-2" onClick={handleExport} data-testid="button-export">
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>

        <Card className="p-4">
          <div className="flex flex-wrap gap-4">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search actions, actors, targets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-search"
              />
            </div>
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger className="w-[180px]" data-testid="select-date-range">
                <Calendar className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Date range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="24hours">Last 24 hours</SelectItem>
                <SelectItem value="7days">Last 7 days</SelectItem>
                <SelectItem value="30days">Last 30 days</SelectItem>
                <SelectItem value="90days">Last 90 days</SelectItem>
              </SelectContent>
            </Select>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-[180px]" data-testid="select-category">
                <FileText className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="user">User</SelectItem>
                <SelectItem value="course">Course</SelectItem>
                <SelectItem value="cohort">Cohort</SelectItem>
                <SelectItem value="enrollment">Enrollment</SelectItem>
                <SelectItem value="auth">Authentication</SelectItem>
                <SelectItem value="system">System</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </Card>

        <DataTable
          data={filteredLogs}
          columns={columns}
          isLoading={false}
          searchPlaceholder=""
          testIdPrefix="audit-log"
        />
      </main>
    </div>
  );
}
