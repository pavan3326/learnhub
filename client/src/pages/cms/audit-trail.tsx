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
  Award,
  Search,
  AlertTriangle,
  Info,
  AlertCircle,
  Loader2,
  Route,
  ClipboardCheck,
  GraduationCap,
} from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow, format, subDays } from "date-fns";
import type { AuditLog } from "@shared/schema";

type AuditLogWithId = AuditLog & { id: string };

export default function CMSAuditTrail() {
  const { toast } = useToast();
  const [dateRange, setDateRange] = useState("7days");
  const [entityType, setEntityType] = useState("all");
  const [severity, setSeverity] = useState("all");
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

  const buildQueryParams = () => {
    const params = new URLSearchParams();
    params.append("limit", String(pageSize));
    params.append("offset", String(page * pageSize));
    params.append("fromDate", getDateRangeFilter().toISOString());
    if (entityType !== "all") params.append("entityType", entityType);
    if (severity !== "all") params.append("severity", severity);
    return params.toString();
  };

  const { data, isLoading } = useQuery<{ logs: AuditLog[]; total: number }>({
    queryKey: ["/api/cms/audit-logs", dateRange, entityType, severity, page],
    queryFn: async () => {
      const response = await fetch(`/api/cms/audit-logs?${buildQueryParams()}`);
      if (!response.ok) throw new Error("Failed to fetch audit logs");
      return response.json();
    },
  });

  const handleExport = async () => {
    try {
      const response = await fetch(`/api/cms/audit-logs?limit=1000&fromDate=${getDateRangeFilter().toISOString()}`);
      const result = await response.json();
      const logs = result.logs as AuditLog[];

      const headers = ["Timestamp", "Action", "Entity Type", "Actor", "Entity Name", "Details", "Severity", "IP Address"];
      const rows = logs.map((log) => [
        log.createdAt ? format(new Date(log.createdAt), "yyyy-MM-dd HH:mm:ss") : "",
        log.action,
        log.entityType || "",
        log.actorName || "",
        log.entityName || "",
        JSON.stringify(log.details || {}),
        log.severity || "info",
        log.ipAddress || "",
      ]);

      const csv = [headers.join(","), ...rows.map((r) => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(","))].join("\n");
      const blob = new Blob([csv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `cms-audit-trail-${format(new Date(), "yyyy-MM-dd")}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({ title: "Export complete", description: "Audit trail has been downloaded as CSV." });
    } catch {
      toast({ title: "Export failed", description: "Could not export audit logs.", variant: "destructive" });
    }
  };

  const entityTypeIcons: Record<string, typeof User> = {
    product: BookOpen,
    module: BookOpen,
    unit: BookOpen,
    path: Route,
    assessment: ClipboardCheck,
    badge: Award,
    certification: GraduationCap,
    questionnaire: ClipboardCheck,
    system: Settings,
  };

  const entityTypeColors: Record<string, string> = {
    product: "bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300",
    module: "bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300",
    unit: "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300",
    path: "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300",
    assessment: "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300",
    badge: "bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300",
    certification: "bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300",
    questionnaire: "bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300",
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
    create_path: "Created path",
    update_path: "Updated path",
    delete_path: "Deleted path",
    create_assessment: "Created assessment",
    update_assessment: "Updated assessment",
    delete_assessment: "Deleted assessment",
    import_assessment: "Imported assessment",
    create_badge: "Created badge",
    update_badge: "Updated badge",
    import_badges: "Imported badges",
    create_certification: "Created certification",
    update_certification: "Updated certification",
    create_user: "Created user",
    update_user: "Updated user",
    deactivate_user: "Deactivated user",
    reset_password: "Reset password",
    create_enrollment: "Created enrollment",
    create_cohort: "Created cohort",
    add_cohort_member: "Added cohort member",
    grade_assessment: "Graded assessment",
    link_module: "Linked module",
    unlink_module: "Unlinked module",
    link_path: "Linked path",
    unlink_path: "Unlinked path",
    link_unit: "Linked unit",
    unlink_unit: "Unlinked unit",
    link_assessment: "Linked assessment",
    unlink_assessment: "Unlinked assessment",
    link_topic: "Linked topic",
    unlink_topic: "Unlinked topic",
    link_persona: "Linked persona",
    unlink_persona: "Unlinked persona",
    link_skill: "Linked skill",
    unlink_skill: "Unlinked skill",
    link_faq: "Linked FAQ",
    unlink_faq: "Unlinked FAQ",
    link_feature: "Linked feature",
    unlink_feature: "Unlinked feature",
    auto_duration_applied: "Auto-calculated duration",
    restore_version: "Restored version",
    create_questionnaire: "Created questionnaire",
    update_questionnaire: "Updated questionnaire",
    delete_questionnaire: "Deleted questionnaire",
    update_questionnaire_structure: "Updated questionnaire structure",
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

  const rawLogs: AuditLog[] = data?.logs || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / pageSize);

  const logs: AuditLogWithId[] = rawLogs.map((log: AuditLog) => ({ ...log, id: log.logId }));

  const filteredLogs = logs.filter((log: AuditLogWithId) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      log.action?.toLowerCase().includes(query) ||
      log.actorName?.toLowerCase().includes(query) ||
      log.entityName?.toLowerCase().includes(query) ||
      (actionLabels[log.action] || "").toLowerCase().includes(query) ||
      JSON.stringify(log.details || {}).toLowerCase().includes(query)
    );
  });

  const renderDetails = (log: AuditLogWithId) => {
    if (!log.details) return null;
    const details = log.details as Record<string, unknown>;
    if (details.from && details.to) {
      return (
        <div className="flex items-center gap-1 text-xs">
          <Badge variant="outline" className="text-[10px]">{String(details.from)}</Badge>
          <span className="text-muted-foreground">→</span>
          <Badge variant="outline" className="text-[10px]">{String(details.to)}</Badge>
        </div>
      );
    }
    return null;
  };

  const columns = [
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
            <div>
              <span className="font-medium text-sm">{actionLabels[log.action] || log.action}</span>
              {renderDetails(log)}
            </div>
          </div>
        );
      },
    },
    {
      key: "actor",
      header: "Actor",
      render: (log: AuditLogWithId) => (
        <p className="text-sm">{log.actorName || "System"}</p>
      ),
    },
    {
      key: "entityName",
      header: "Target",
      render: (log: AuditLogWithId) => (
        <div>
          <p className="text-sm text-muted-foreground truncate max-w-[200px]">{log.entityName || "-"}</p>
          <p className="text-[10px] text-muted-foreground capitalize">{log.entityType}</p>
        </div>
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
          <Badge className={`gap-1 ${colorClass}`}>
            <SevIcon className="h-3 w-3" />
            {sev}
          </Badge>
        );
      },
    },
    {
      key: "ipAddress",
      header: "IP",
      render: (log: AuditLogWithId) => (
        <code className="text-xs bg-muted px-1.5 py-0.5 rounded">
          {log.ipAddress || "-"}
        </code>
      ),
    },
  ];

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Audit Trail" />

      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-muted-foreground">
              Complete record of all content and system changes ({total} entries)
            </p>
          </div>
          <Button variant="outline" className="gap-2" onClick={handleExport}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>

        {/* Filters */}
        <Card className="p-4">
          <div className="flex flex-wrap gap-4">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search actions, actors, targets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={dateRange} onValueChange={(v) => { setDateRange(v); setPage(0); }}>
              <SelectTrigger className="w-full sm:w-[180px]">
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
            <Select value={entityType} onValueChange={(v) => { setEntityType(v); setPage(0); }}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <FileText className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Entity Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="product">Product</SelectItem>
                <SelectItem value="module">Module</SelectItem>
                <SelectItem value="unit">Unit</SelectItem>
                <SelectItem value="path">Path</SelectItem>
                <SelectItem value="assessment">Assessment</SelectItem>
                <SelectItem value="badge">Badge</SelectItem>
                <SelectItem value="certification">Certification</SelectItem>
                <SelectItem value="questionnaire">Questionnaire</SelectItem>
              </SelectContent>
            </Select>
            <Select value={severity} onValueChange={(v) => { setSeverity(v); setPage(0); }}>
              <SelectTrigger className="w-[150px]">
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
          </div>
        </Card>

        {/* Data */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : filteredLogs.length === 0 ? (
          <Card className="p-12 text-center">
            <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No audit entries found</h3>
            <p className="text-muted-foreground">
              {searchQuery ? "Try adjusting your search or filters." : "Content changes will appear here as actions are performed."}
            </p>
          </Card>
        ) : (
          <>
            <DataTable
              data={filteredLogs}
              columns={columns}
              isLoading={false}
              searchPlaceholder=""
              testIdPrefix="cms-audit"
            />

            {totalPages > 1 && (
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  Showing {page * pageSize + 1}-{Math.min((page + 1) * pageSize, total)} of {total} entries
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(p => Math.max(0, p - 1))}
                    disabled={page === 0}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                    disabled={page >= totalPages - 1}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
