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
import type { CMSProductWithProgress } from "@shared/schema";
import { format } from "date-fns";
import { CheckCircle2, Clock, BookOpen, ArrowRight, GraduationCap, Route } from "lucide-react";
import { PageTransition } from "@/components/motion";

interface HistoryItem extends CMSProductWithProgress {
  status: string;
  progress: number;
}

export default function LearningHistory() {
  const [, navigate] = useLocation();

  const { data: history, isLoading } = useQuery<HistoryItem[]>({
    queryKey: ["/api/learner/history"],
  });

  const completedCount = history?.filter(h => h.status === "completed").length || 0;
  const inProgressCount = history?.filter(h => h.status === "in_progress").length || 0;

  const columns = [
    {
      key: "title",
      header: "Product",
      sortable: true,
      render: (item: HistoryItem) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <BookOpen className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="font-medium text-foreground truncate">{item.title}</p>
            {item.difficulty && (
              <Badge variant="outline" className="text-xs mt-0.5">{item.difficulty}</Badge>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (item: HistoryItem) => (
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
      render: (item: HistoryItem) => (
        <div className="w-32">
          <ProgressBar value={item.progress} showLabel size="sm" />
        </div>
      ),
    },
    {
      key: "completedAt",
      header: "Completed",
      sortable: true,
      render: (item: HistoryItem) =>
        item.completedAt ? (
          <span className="text-muted-foreground text-sm">
            {format(new Date(item.completedAt), "MMM d, yyyy")}
          </span>
        ) : (
          <span className="text-muted-foreground text-sm">—</span>
        ),
    },
    {
      key: "lastAccessedAt",
      header: "Last Accessed",
      sortable: true,
      render: (item: HistoryItem) =>
        item.lastAccessedAt ? (
          <span className="text-muted-foreground text-sm">
            {format(new Date(item.lastAccessedAt), "MMM d, yyyy")}
          </span>
        ) : (
          <span className="text-muted-foreground text-sm">—</span>
        ),
    },
    {
      key: "actions",
      header: "",
      render: (item: HistoryItem) => (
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

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Learning History" />

      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
        <PageTransition>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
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
                    <p className="text-2xl font-bold">{history?.length || 0}</p>
                    <p className="text-sm text-muted-foreground">Total Accessed</p>
                  </div>
                </div>
              </Card>
              <Card className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{completedCount}</p>
                    <p className="text-sm text-muted-foreground">Completed</p>
                  </div>
                </div>
              </Card>
              <Card className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
                    <Clock className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{inProgressCount}</p>
                    <p className="text-sm text-muted-foreground">In Progress</p>
                  </div>
                </div>
              </Card>
            </>
          )}
        </div>

        {!isLoading && (!history || history.length === 0) ? (
          <EmptyState
            title="No learning history yet"
            description="Once you start learning, your activity and progress will be tracked here."
            variant="courses"
            suggestions={[
              { icon: GraduationCap, label: "Browse Catalog", description: "Find your first course", onClick: () => navigate("/catalog") },
              { icon: Route, label: "Learning Paths", description: "Start a guided journey", onClick: () => navigate("/paths") },
            ]}
          />
        ) : (
          <DataTable
            data={history || []}
            columns={columns}
            isLoading={isLoading}
            searchPlaceholder="Search history..."
            testIdPrefix="history-table"
          />
        )}
        </PageTransition>
      </main>
    </div>
  );
}
