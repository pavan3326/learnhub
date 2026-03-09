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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  AlertTriangle,
  Info,
  AlertCircle,
  Loader2,
  LogIn,
  LogOut,
} from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow, format, subDays } from "date-fns";
import type { AuditLog } from "@shared/schema";

type AuditLogWithId = AuditLog & { id: string };

export default function AuditLogPage() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("audit");
  const [dateRange, setDateRange] = useState("7days");
  const [entityType, setEntityType] = useState("all");
  const [severity, setSeverity] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 25;

  const getDateRangeFilter = () => {
    const now = new Date();
    switch (dateRange) {
      case "24hours":
        return subDays(now, 1);
      case "7days":
        return subDays(now, 7);
      case "30days":
        return subDays(now, 30);
      case "90days":
        return subDays(now, 90);
      default:
        return subDays(now, 7);
    }
  };

  const buildQueryParams = () => {
    const params = new URLSearchParams();
    params.append("limit", String(pageSize));
    params.append("offset", String(page * pageSize));
    params.append("fromDate", getDateRangeFilter().toISOString());
    
    if (activeTab === "access") {
      params.append("entityType", "auth");
    } else {
      if (entityType !== "all") {
        params.append("entityType", entityType);
      } else {
        params.append("excludeEntityType", "auth");
      }
      if (severity !== "all") {
        params.append("severity", severity);
      }
    }
    return params.toString();
  };

  const { data, isLoading, refetch } = useQuery<{ logs: AuditLog[]; total: number }>({
    queryKey: ["/api/admin/audit-logs", activeTab, dateRange, entityType, severity, page],
    queryFn: async () => {
      const response = await fetch(`/api/admin/audit-logs?${buildQueryParams()}`);
      if (!response.ok) throw new Error("Failed to fetch audit logs");
      return response.json();
    },
  });

  const handleExport = async () => {
    try {
      const exportParams = new URLSearchParams();
      exportParams.append("limit", "1000");
      exportParams.append("fromDate", getDateRangeFilter().toISOString());
      if (activeTab === "access") {
        exportParams.append("entityType", "auth");
      } else {
        exportParams.append("excludeEntityType", "auth");
      }
      const response = await fetch(`/api/admin/audit-logs?${exportParams.toString()}`);
      const result = await response.json();
      const logs = result.logs as AuditLog[];
      
      const headers = activeTab === "access"
        ? ["Timestamp", "Action", "User", "IP Address", "User Agent"]
        : ["Timestamp", "Action", "Entity Type", "Actor", "Entity Name", "Details", "Severity", "IP Address"];
      const rows = logs.map((log) => activeTab === "access"
        ? [
            log.createdAt ? format(new Date(log.createdAt), "yyyy-MM-dd HH:mm:ss") : "",
            log.action === "login" ? "Logged in" : "Logged out",
            log.actorName || "",
            log.ipAddress || "",
            log.userAgent || "",
          ]
        : [
            log.createdAt ? format(new Date(log.createdAt), "yyyy-MM-dd HH:mm:ss") : "",
            actionLabels[log.action] || log.action,
            log.entityType || "",
            log.actorName || "",
            log.entityName || "",
            JSON.stringify(log.details || {}),
            log.severity || "info",
            log.ipAddress || "",
          ],
      );

      const csv = [headers.join(","), ...rows.map((r) => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(","))].join("\n");
      const blob = new Blob([csv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${activeTab === "access" ? "access-log" : "audit-log"}-${format(new Date(), "yyyy-MM-dd")}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: "Export complete",
        description: "Audit log has been downloaded as CSV.",
      });
    } catch (error) {
      toast({
        title: "Export failed",
        description: "Could not export audit logs.",
        variant: "destructive",
      });
    }
  };

  const entityTypeIcons: Record<string, typeof User> = {
    user: User,
    product: BookOpen,
    module: BookOpen,
    unit: BookOpen,
    course: BookOpen,
    cohort: Users,
    enrollment: BookOpen,
    system: Settings,
  };

  const entityTypeColors: Record<string, string> = {
    user: "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300",
    product: "bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300",
    module: "bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300",
    unit: "bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300",
    course: "bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300",
    cohort: "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300",
    enrollment: "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300",
    system: "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300",
  };

  const actionLabels: Record<string, string> = {
    create_product: "Created product",
    update_product: "Updated product",
    delete_product: "Deleted product",
    change_status: "Changed status",
    create_module: "Created module",
    update_module: "Updated module",
    delete_module: "Deleted module",
    create_unit: "Created unit",
    update_unit: "Updated unit",
    delete_unit: "Deleted unit",
    create_user: "Created user",
    update_user: "Updated user",
    deactivate_user: "Deactivated user",
    reset_password: "Reset password",
    create_enrollment: "Created enrollment",
    create_cohort: "Created cohort",
    add_cohort_member: "Added cohort member",
    login: "Logged in",
    logout: "Logged out",
  };

  const severityIcons: Record<string, typeof Info> = {
    info: Info,
    warning: AlertTriangle,
    error: AlertCircle,
    critical: AlertCircle,
  };

  const severityColors: Record<string, string> = {
    info: "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300",
    warning: "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300",
    error: "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300",
    critical: "bg-red-200 dark:bg-red-900/50 text-red-800 dark:text-red-200",
  };

  const rawLogs = data?.logs || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / pageSize);

  // Add id property for DataTable compatibility
  const logs = rawLogs.map(log => ({ ...log, id: log.logId }));

  const filteredLogs = logs.filter((log) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      log.action?.toLowerCase().includes(query) ||
      log.actorName?.toLowerCase().includes(query) ||
      log.entityName?.toLowerCase().includes(query) ||
      JSON.stringify(log.details || {}).toLowerCase().includes(query)
    );
  });

  const columns = [
    {
      key: "createdAt",
      header: "Time",
      sortable: true,
      render: (log: AuditLogWithId) => (
        <div>
          <p className="text-sm font-medium" data-testid={`text-timestamp-${log.logId}`}>
            {log.createdAt ? formatDistanceToNow(new Date(log.createdAt), { addSuffix: true }) : "-"}
          </p>
          <p className="text-xs text-muted-foreground">
            {log.createdAt ? format(new Date(log.createdAt), "MMM d, yyyy HH:mm") : ""}
          </p>
        </div>
      ),
    },
    {
      key: "action",
      header: "Action",
      sortable: true,
      render: (log: AuditLogWithId) => {
        const Icon = entityTypeIcons[log.entityType || "system"] || Settings;
        const colorClass = entityTypeColors[log.entityType || "system"] || entityTypeColors.system;
        return (
          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded ${colorClass}`}>
              <Icon className="h-3.5 w-3.5" />
            </div>
            <span className="font-medium" data-testid={`text-action-${log.logId}`}>{actionLabels[log.action] || log.action}</span>
          </div>
        );
      },
    },
    {
      key: "actor",
      header: "Actor",
      render: (log: AuditLogWithId) => (
        <div>
          <p className="text-sm" data-testid={`text-actor-${log.logId}`}>{log.actorName || "System"}</p>
        </div>
      ),
    },
    {
      key: "entityName",
      header: "Target",
      render: (log: AuditLogWithId) => (
        <span className="text-sm text-muted-foreground" data-testid={`text-target-${log.logId}`}>
          {log.entityName || "-"}
        </span>
      ),
    },
    {
      key: "severity",
      header: "Severity",
      render: (log: AuditLogWithId) => {
        const sev = log.severity || "info";
        const SevIcon = severityIcons[sev] || Info;
        const colorClass = severityColors[sev] || severityColors.info;
        return (
          <Badge className={`gap-1 ${colorClass}`} data-testid={`badge-severity-${log.logId}`}>
            <SevIcon className="h-3 w-3" />
            {sev}
          </Badge>
        );
      },
    },
    {
      key: "ipAddress",
      header: "IP Address",
      render: (log: AuditLogWithId) => (
        <code className="text-xs bg-muted px-1.5 py-0.5 rounded" data-testid={`text-ip-${log.logId}`}>
          {log.ipAddress || "-"}
        </code>
      ),
    },
  ];

  const accessLogColumns = [
    {
      key: "createdAt",
      header: "Time",
      sortable: true,
      render: (log: AuditLogWithId) => (
        <div>
          <p className="text-sm font-medium">
            {log.createdAt ? formatDistanceToNow(new Date(log.createdAt), { addSuffix: true }) : "-"}
          </p>
          <p className="text-xs text-muted-foreground">
            {log.createdAt ? format(new Date(log.createdAt), "MMM d, yyyy HH:mm:ss") : ""}
          </p>
        </div>
      ),
    },
    {
      key: "action",
      header: "Action",
      sortable: true,
      render: (log: AuditLogWithId) => {
        const isLogin = log.action === "login";
        const Icon = isLogin ? LogIn : LogOut;
        return (
          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded ${isLogin ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300" : "bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300"}`}>
              <Icon className="h-3.5 w-3.5" />
            </div>
            <span className="font-medium">{isLogin ? "Logged in" : "Logged out"}</span>
          </div>
        );
      },
    },
    {
      key: "actor",
      header: "User",
      render: (log: AuditLogWithId) => (
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm">{log.actorName || "Unknown"}</span>
        </div>
      ),
    },
    {
      key: "ipAddress",
      header: "IP Address",
      render: (log: AuditLogWithId) => (
        <code className="text-xs bg-muted px-1.5 py-0.5 rounded">
          {log.ipAddress || "-"}
        </code>
      ),
    },
    {
      key: "userAgent",
      header: "Browser / Device",
      render: (log: AuditLogWithId) => (
        <span className="text-xs text-muted-foreground truncate max-w-[250px] block">
          {log.userAgent || "-"}
        </span>
      ),
    },
  ];

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setPage(0);
    setSearchQuery("");
    setEntityType("all");
    setSeverity("all");
  };

  const currentColumns = activeTab === "access" ? accessLogColumns : columns;
  const emptyMessage = activeTab === "access"
    ? "Login and logout activities will appear here."
    : "System activity will appear here as actions are performed.";

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Audit Log" />

      <main className="flex-1 overflow-auto p-6 space-y-6">
        <Tabs value={activeTab} onValueChange={handleTabChange}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <TabsList>
              <TabsTrigger value="audit" className="gap-2">
                <FileText className="h-4 w-4" />
                Audit Trail
              </TabsTrigger>
              <TabsTrigger value="access" className="gap-2">
                <Shield className="h-4 w-4" />
                Access Log
              </TabsTrigger>
            </TabsList>
            <div className="flex items-center gap-2">
              <p className="text-sm text-muted-foreground">
                {total} entries
              </p>
              <Button variant="outline" className="gap-2" onClick={handleExport} data-testid="button-export">
                <Download className="h-4 w-4" />
                Export CSV
              </Button>
            </div>
          </div>

          <Card className="p-4 mt-4">
            <div className="flex flex-wrap gap-4">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder={activeTab === "access" ? "Search users..." : "Search actions, actors, targets..."}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                  data-testid="input-search"
                />
              </div>
              <Select value={dateRange} onValueChange={(v) => { setDateRange(v); setPage(0); }}>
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
              {activeTab === "audit" && (
                <>
                  <Select value={entityType} onValueChange={(v) => { setEntityType(v); setPage(0); }}>
                    <SelectTrigger className="w-[180px]" data-testid="select-entity-type">
                      <FileText className="h-4 w-4 mr-2" />
                      <SelectValue placeholder="Entity Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="user">User</SelectItem>
                      <SelectItem value="product">Product</SelectItem>
                      <SelectItem value="module">Module</SelectItem>
                      <SelectItem value="unit">Unit</SelectItem>
                      <SelectItem value="course">Course</SelectItem>
                      <SelectItem value="cohort">Cohort</SelectItem>
                      <SelectItem value="enrollment">Enrollment</SelectItem>
                      <SelectItem value="system">System</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={severity} onValueChange={(v) => { setSeverity(v); setPage(0); }}>
                    <SelectTrigger className="w-[150px]" data-testid="select-severity">
                      <AlertTriangle className="h-4 w-4 mr-2" />
                      <SelectValue placeholder="Severity" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Severities</SelectItem>
                      <SelectItem value="info">Info</SelectItem>
                      <SelectItem value="warning">Warning</SelectItem>
                      <SelectItem value="error">Error</SelectItem>
                      <SelectItem value="critical">Critical</SelectItem>
                    </SelectContent>
                  </Select>
                </>
              )}
            </div>
          </Card>

          <div className="mt-4">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : filteredLogs.length === 0 ? (
              <Card className="p-12 text-center">
                <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No {activeTab === "access" ? "access" : "audit"} logs found</h3>
                <p className="text-muted-foreground">
                  {searchQuery ? "Try adjusting your search or filters." : emptyMessage}
                </p>
              </Card>
            ) : (
              <>
                <DataTable
                  data={filteredLogs}
                  columns={currentColumns}
                  isLoading={false}
                  searchPlaceholder=""
                  testIdPrefix="audit-log"
                />
                
                {totalPages > 1 && (
                  <div className="flex items-center justify-between mt-4">
                    <p className="text-sm text-muted-foreground">
                      Showing {page * pageSize + 1}-{Math.min((page + 1) * pageSize, total)} of {total} entries
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(p => Math.max(0, p - 1))}
                        disabled={page === 0}
                        data-testid="button-prev-page"
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                        disabled={page >= totalPages - 1}
                        data-testid="button-next-page"
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </Tabs>
      </main>
    </div>
  );
}
