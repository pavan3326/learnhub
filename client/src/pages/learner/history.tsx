import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { TopBar } from "@/components/top-bar";
import { DataTable } from "@/components/data-table";
import { StatusChip } from "@/components/status-chip";
import { ProgressBar } from "@/components/progress-bar";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format } from "date-fns";
import {
  CheckCircle2,
  Clock,
  BookOpen,
  ArrowRight,
  GraduationCap,
  Route,
  Award,
  Timer,
} from "lucide-react";
import { PageTransition } from "@/components/motion";
import { ProductThumbnail } from "@/components/product-thumbnail";
import { useState } from "react";

interface HistoryProduct {
  productId: string;
  title: string;
  shortDescription?: string | null;
  difficulty?: string | null;
  thumbnailUrl?: string | null;
  status: string;
  progress: number;
  enrolledAt?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  lastAccessedAt?: string | null;
  moduleCount?: number;
  completedModules?: number;
  unitCount?: number;
  completedUnits?: number;
  timeSpentSecs?: number;
  score?: number | null;
}

interface HistoryPath {
  pathId: string;
  title: string;
  description?: string | null;
  difficulty?: string | null;
  status: string;
  unitsCompleted: number;
  totalUnits: number;
  progressPercent: number;
  startedAt?: string | null;
  completedAt?: string | null;
  lastAccessedAt?: string | null;
}

interface HistoryData {
  products: HistoryProduct[];
  paths: HistoryPath[];
  totalCerts: number;
}

function formatTimeSpent(secs: number): string {
  if (!secs || secs === 0) return "—";
  if (secs < 60) return `${secs}s`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hours}h ${remMins}m` : `${hours}h`;
}

export default function LearningHistory() {
  const [, navigate] = useLocation();
  const [tab, setTab] = useState<"courses" | "paths">("courses");

  const { data, isLoading } = useQuery<HistoryData>({
    queryKey: ["/api/learner/history"],
  });

  const products = (data?.products || []).map((p) => ({ ...p, id: p.productId }));
  const paths = (data?.paths || []).map((p) => ({ ...p, id: p.pathId }));
  const completedProducts = products.filter((h: HistoryProduct) => h.status === "completed").length;
  const totalTimeSpent = products.reduce((sum: number, p: HistoryProduct) => sum + (p.timeSpentSecs || 0), 0);

  const productColumns = [
    {
      key: "title",
      header: "Course",
      sortable: true,
      render: (item: HistoryProduct) => (
        <div className="flex items-center gap-3">
          <div className="w-12 h-8 rounded overflow-hidden shrink-0 bg-muted">
            <ProductThumbnail title={item.title} thumbnailUrl={item.thumbnailUrl} className="w-full h-full object-cover" />
          </div>
          <div className="min-w-0">
            <p className="font-medium text-foreground truncate max-w-[220px]">{item.title}</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              {item.difficulty && (
                <Badge variant="outline" className="text-[10px] capitalize">{item.difficulty}</Badge>
              )}
              {item.unitCount != null && (
                <span className="text-[10px] text-muted-foreground">
                  {item.completedUnits ?? 0}/{item.unitCount} units
                </span>
              )}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (item: HistoryProduct) => (
        <StatusChip
          status={item.status === "completed" ? "completed" : item.status === "in_progress" ? "in_progress" : "not_started"}
          size="sm"
        />
      ),
    },
    {
      key: "progress",
      header: "Progress",
      sortable: true,
      render: (item: HistoryProduct) => (
        <div className="w-28">
          <ProgressBar value={item.progress} showLabel size="sm" />
        </div>
      ),
    },
    {
      key: "timeSpentSecs",
      header: "Time Spent",
      sortable: true,
      render: (item: HistoryProduct) => (
        <span className="text-sm text-muted-foreground flex items-center gap-1">
          <Timer className="h-3.5 w-3.5" />
          {formatTimeSpent(item.timeSpentSecs || 0)}
        </span>
      ),
    },
    {
      key: "enrolledAt",
      header: "Enrolled",
      sortable: true,
      render: (item: HistoryProduct) =>
        item.enrolledAt ? (
          <span className="text-muted-foreground text-xs">
            {format(new Date(item.enrolledAt), "MMM d, yyyy")}
          </span>
        ) : (
          <span className="text-muted-foreground text-xs">—</span>
        ),
    },
    {
      key: "completedAt",
      header: "Completed",
      sortable: true,
      render: (item: HistoryProduct) =>
        item.completedAt ? (
          <span className="text-muted-foreground text-xs flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3 text-green-500" />
            {format(new Date(item.completedAt), "MMM d, yyyy")}
          </span>
        ) : (
          <span className="text-muted-foreground text-xs">—</span>
        ),
    },
    {
      key: "actions",
      header: "",
      render: (item: HistoryProduct) => (
        <Button
          variant="ghost"
          size="sm"
          className="gap-1"
          onClick={() => navigate(`/learn/product/${item.productId}`)}
        >
          {item.status === "completed" ? "Review" : "Continue"}
          <ArrowRight className="h-3.5 w-3.5" />
        </Button>
      ),
    },
  ];

  const pathColumns = [
    {
      key: "title",
      header: "Learning Path",
      sortable: true,
      render: (item: HistoryPath) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center shrink-0">
            <Route className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="min-w-0">
            <p className="font-medium text-foreground truncate max-w-[220px]">{item.title}</p>
            {item.difficulty && (
              <Badge variant="outline" className="text-[10px] capitalize mt-0.5">{item.difficulty}</Badge>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (item: HistoryPath) => (
        <StatusChip
          status={item.status === "completed" ? "completed" : item.status === "in_progress" ? "in_progress" : "not_started"}
          size="sm"
        />
      ),
    },
    {
      key: "progressPercent",
      header: "Progress",
      sortable: true,
      render: (item: HistoryPath) => (
        <div className="w-28">
          <ProgressBar value={item.progressPercent} showLabel size="sm" />
        </div>
      ),
    },
    {
      key: "unitsCompleted",
      header: "Units",
      render: (item: HistoryPath) => (
        <span className="text-sm text-muted-foreground">
          {item.unitsCompleted}/{item.totalUnits}
        </span>
      ),
    },
    {
      key: "startedAt",
      header: "Started",
      sortable: true,
      render: (item: HistoryPath) =>
        item.startedAt ? (
          <span className="text-muted-foreground text-xs">
            {format(new Date(item.startedAt), "MMM d, yyyy")}
          </span>
        ) : (
          <span className="text-muted-foreground text-xs">—</span>
        ),
    },
    {
      key: "completedAt",
      header: "Completed",
      sortable: true,
      render: (item: HistoryPath) =>
        item.completedAt ? (
          <span className="text-muted-foreground text-xs flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3 text-green-500" />
            {format(new Date(item.completedAt), "MMM d, yyyy")}
          </span>
        ) : (
          <span className="text-muted-foreground text-xs">—</span>
        ),
    },
    {
      key: "actions",
      header: "",
      render: (item: HistoryPath) => (
        <Button
          variant="ghost"
          size="sm"
          className="gap-1"
          onClick={() => navigate(`/path/${item.pathId}`)}
        >
          {item.status === "completed" ? "Review" : "Continue"}
          <ArrowRight className="h-3.5 w-3.5" />
        </Button>
      ),
    },
  ];

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Learning History" />

      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
        <PageTransition>
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-20 skeleton-shimmer rounded-xl" />
              ))
            ) : (
              <>
                <Card className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <BookOpen className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{products.length}</p>
                      <p className="text-xs text-muted-foreground">Courses</p>
                    </div>
                  </div>
                </Card>
                <Card className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{completedProducts}</p>
                      <p className="text-xs text-muted-foreground">Completed</p>
                    </div>
                  </div>
                </Card>
                <Card className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-indigo-100 dark:bg-indigo-900/30">
                      <Route className="h-5 w-5 text-indigo-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{paths.length}</p>
                      <p className="text-xs text-muted-foreground">Paths</p>
                    </div>
                  </div>
                </Card>
                <Card className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/30">
                      <Timer className="h-5 w-5 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{formatTimeSpent(totalTimeSpent)}</p>
                      <p className="text-xs text-muted-foreground">Time Spent</p>
                    </div>
                  </div>
                </Card>
                <Card className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-rose-100 dark:bg-rose-900/30">
                      <Award className="h-5 w-5 text-rose-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{data?.totalCerts || 0}</p>
                      <p className="text-xs text-muted-foreground">Certificates</p>
                    </div>
                  </div>
                </Card>
              </>
            )}
          </div>

          {/* Tab Switcher */}
          <Tabs value={tab} onValueChange={(v) => setTab(v as "courses" | "paths")}>
            <TabsList>
              <TabsTrigger value="courses" className="gap-1.5">
                <BookOpen className="h-4 w-4" />
                Courses ({products.length})
              </TabsTrigger>
              <TabsTrigger value="paths" className="gap-1.5">
                <Route className="h-4 w-4" />
                Learning Paths ({paths.length})
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Courses Tab */}
          {tab === "courses" && (
            <>
              {!isLoading && products.length === 0 ? (
                <EmptyState
                  title="No learning history yet"
                  description="Once you start learning, your course activity and progress will be tracked here."
                  variant="courses"
                  suggestions={[
                    { icon: GraduationCap, label: "Browse Catalog", description: "Find your first course", onClick: () => navigate("/catalog") },
                    { icon: Route, label: "Learning Paths", description: "Start a guided journey", onClick: () => navigate("/paths") },
                  ]}
                />
              ) : (
                <DataTable
                  data={products}
                  columns={productColumns}
                  isLoading={isLoading}
                  searchPlaceholder="Search courses..."
                  testIdPrefix="history-table"
                />
              )}
            </>
          )}

          {/* Paths Tab */}
          {tab === "paths" && (
            <>
              {!isLoading && paths.length === 0 ? (
                <EmptyState
                  title="No path history yet"
                  description="Subscribe to a learning path to track your progress here."
                  variant="courses"
                  suggestions={[
                    { icon: Route, label: "Browse Paths", description: "Explore learning paths", onClick: () => navigate("/paths") },
                  ]}
                />
              ) : (
                <DataTable
                  data={paths}
                  columns={pathColumns}
                  isLoading={isLoading}
                  searchPlaceholder="Search paths..."
                  testIdPrefix="path-history-table"
                />
              )}
            </>
          )}
        </PageTransition>
      </main>
    </div>
  );
}
