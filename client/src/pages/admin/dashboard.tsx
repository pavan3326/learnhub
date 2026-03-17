import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { TopBar } from "@/components/top-bar";
import { KPICard } from "@/components/kpi-card";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PulseAnalyticsCards } from "@/components/pulse-analytics-cards";
import type { AdminStats, CMSProduct } from "@shared/schema";
import {
  Users,
  TrendingUp,
  AlertTriangle,
  BookOpen,
  GraduationCap,
  Plus,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Package,
  Layers,
  Bell,
  MessageSquare,
  Activity,
  Settings,
  Database,
  HardDrive,
  Mail,
  Brain,
  KeyRound,
} from "lucide-react";

type HealthStatus = "healthy" | "degraded" | "down";

interface SystemHealth {
  database: HealthStatus;
  fileStorage: HealthStatus;
  email: HealthStatus;
  ai: HealthStatus;
  sessionStore: HealthStatus;
  storageProvider: string;
}

export default function AdminDashboard() {
  const [, navigate] = useLocation();

  const { data: stats, isLoading: statsLoading } = useQuery<AdminStats>({
    queryKey: ["/api/admin/stats"],
  });

  const { data: products } = useQuery<CMSProduct[]>({
    queryKey: ["/api/cms/products"],
  });

  const { data: enrollmentStats } = useQuery<{ productId: string; enrollmentCount: number }[]>({
    queryKey: ["/api/admin/product-enrollment-stats"],
  });

  const { data: health } = useQuery<SystemHealth>({
    queryKey: ["/api/admin/health"],
  });

  // Calculate CMS-based metrics
  const totalProducts = products?.length ?? 0;
  const publishedProducts = products?.filter(p => p.status === "published").length ?? 0;
  const totalProductEnrollments = enrollmentStats?.reduce((sum, s) => sum + s.enrollmentCount, 0) ?? 0;

  const healthColors = {
    healthy: "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300",
    degraded: "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300",
    down: "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300",
  };

  const healthIcons = {
    healthy: CheckCircle2,
    degraded: AlertTriangle,
    down: XCircle,
  };

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Admin Dashboard" />

      <main className="flex-1 overflow-auto p-4 sm:p-6 space-y-6">
        <PulseAnalyticsCards />

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
          {statsLoading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-28" />
            ))
          ) : (
            <>
              <KPICard
                title="Total Users"
                value={stats?.totalUsers ?? 0}
                icon={Users}
                data-testid="kpi-total-users"
              />
              <KPICard
                title="Active Users"
                value={stats?.activeUsers ?? 0}
                icon={Users}
                subtitle="Last 30 days"
                data-testid="kpi-active-users"
              />
              <KPICard
                title="Products"
                value={totalProducts}
                icon={Package}
                subtitle={`${publishedProducts} published`}
                data-testid="kpi-products"
              />
              <KPICard
                title="Enrollments"
                value={totalProductEnrollments}
                icon={GraduationCap}
                data-testid="kpi-enrollments"
              />
              <KPICard
                title="Completion"
                value={`${stats?.completionRate ?? 0}%`}
                icon={TrendingUp}
                data-testid="kpi-completion-rate"
              />
              <KPICard
                title="Overdue"
                value={stats?.overdueCount ?? 0}
                icon={AlertTriangle}
                subtitle={stats?.overdueCount ? "Needs attention" : "On track"}
                data-testid="kpi-overdue"
              />
            </>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold">Quick Actions</h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              <Button
                variant="outline"
                className="h-auto py-4 flex flex-col items-center gap-2"
                onClick={() => navigate("/admin/users?action=create")}
                data-testid="button-create-user"
              >
                <Plus className="h-5 w-5 text-primary" />
                <span>Add User</span>
              </Button>
              <Button
                variant="outline"
                className="h-auto py-4 flex flex-col items-center gap-2"
                onClick={() => navigate("/admin/cohorts?action=create")}
                data-testid="button-create-cohort"
              >
                <Users className="h-5 w-5 text-primary" />
                <span>Create Cohort</span>
              </Button>
              <Button
                variant="outline"
                className="h-auto py-4 flex flex-col items-center gap-2"
                onClick={() => navigate("/cms/products")}
                data-testid="button-manage-products"
              >
                <Package className="h-5 w-5 text-primary" />
                <span>Manage Products</span>
              </Button>
              <Button
                variant="outline"
                className="h-auto py-4 flex flex-col items-center gap-2"
                onClick={() => navigate("/admin/reports")}
                data-testid="button-view-reports"
              >
                <BookOpen className="h-5 w-5 text-primary" />
                <span>View Reports</span>
              </Button>
              <Button
                variant="outline"
                className="h-auto py-4 flex flex-col items-center gap-2"
                onClick={() => navigate("/admin/notifications")}
                data-testid="button-notifications"
              >
                <Bell className="h-5 w-5 text-primary" />
                <span>Notifications</span>
              </Button>
              <Button
                variant="outline"
                className="h-auto py-4 flex flex-col items-center gap-2"
                onClick={() => navigate("/admin/feedback")}
                data-testid="button-feedback"
              >
                <MessageSquare className="h-5 w-5 text-primary" />
                <span>Feedback</span>
              </Button>
              <Button
                variant="outline"
                className="h-auto py-4 flex flex-col items-center gap-2"
                onClick={() => navigate("/admin/learner-activity")}
                data-testid="button-learner-activity"
              >
                <Activity className="h-5 w-5 text-primary" />
                <span>Learner Activity</span>
              </Button>
              <Button
                variant="outline"
                className="h-auto py-4 flex flex-col items-center gap-2"
                onClick={() => navigate("/admin/settings")}
                data-testid="button-settings"
              >
                <Settings className="h-5 w-5 text-primary" />
                <span>Settings</span>
              </Button>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold">System Health</h2>
              <Button
                variant="ghost"
                size="sm"
                className="gap-1"
                onClick={() => navigate("/admin/integrations")}
              >
                View Details
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
            <div className="space-y-3">
              {[
                { name: "PostgreSQL", key: "database" as const, icon: Database },
                { name: `File Storage (${health?.storageProvider || "local"})`, key: "fileStorage" as const, icon: HardDrive },
                { name: "Email Service", key: "email" as const, icon: Mail },
                { name: "AI Services (OpenAI)", key: "ai" as const, icon: Brain },
                { name: "Session Store", key: "sessionStore" as const, icon: KeyRound },
              ].map((service) => {
                const status = health?.[service.key] || "healthy";
                const StatusIcon = healthIcons[status];
                const ServiceIcon = service.icon;
                return (
                  <div
                    key={service.key}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                    data-testid={`health-${service.key}`}
                  >
                    <div className="flex items-center gap-2">
                      <ServiceIcon className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium text-sm">{service.name}</span>
                    </div>
                    <Badge className={healthColors[status]}>
                      <StatusIcon className="h-3.5 w-3.5 mr-1" />
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold">Recent Alerts</h2>
            <Button variant="ghost" size="sm" className="gap-1" onClick={() => navigate("/admin/audit")}>
              View All<span className="sr-only"> alerts</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
          <div className="space-y-3">
            {stats?.overdueCount && stats.overdueCount > 0 ? (
              <div className="flex items-start gap-4 p-4 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
                <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-amber-800 dark:text-amber-200">
                    Overdue enrollments detected
                  </p>
                  <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                    {stats.overdueCount} learners have overdue learning assignments. Consider sending reminders.
                  </p>
                </div>
              </div>
            ) : null}
            <div className="flex items-start gap-4 p-4 rounded-lg bg-muted/50">
              <Layers className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">CMS Products Overview</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {totalProducts} learning products in system. {publishedProducts} published and available in learner catalog.
                </p>
              </div>
            </div>
            {health && Object.values(health).some(s => s !== "healthy") ? (
              <div className="flex items-start gap-4 p-4 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
                <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-amber-800 dark:text-amber-200">System status — Degraded</p>
                  <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                    {Object.entries(health).filter(([, s]) => s !== "healthy").map(([k]) => k).join(", ")} reporting issues. Check Integrations page for details.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-4 p-4 rounded-lg bg-muted/50">
                <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium">System status</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    All services operating normally.
                  </p>
                </div>
              </div>
            )}
          </div>
        </Card>
      </main>
    </div>
  );
}
