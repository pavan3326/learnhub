import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { TopBar } from "@/components/top-bar";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { DataTable } from "@/components/data-table";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/progress-bar";
import { StatusChip } from "@/components/status-chip";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import type { CohortWithStats, UserWithStats, ProgressStatus } from "@shared/schema";
import { Users, BookOpen, TrendingUp, Mail, Download, AlertCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface CohortLearner extends UserWithStats {
  progress: number;
  status: ProgressStatus;
  lastActivity?: Date | null;
  overdueCount: number;
}

export default function CohortDetail() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [isReminderDialogOpen, setIsReminderDialogOpen] = useState(false);
  const [reminderMessage, setReminderMessage] = useState("");
  const [isExporting, setIsExporting] = useState(false);

  const { data: cohort, isLoading: cohortLoading, isError: cohortError } = useQuery<CohortWithStats>({
    queryKey: ["/api/instructor/cohorts", id],
  });

  const { data: learners, isLoading: learnersLoading } = useQuery<CohortLearner[]>({
    queryKey: ["/api/instructor/cohorts", id, "learners"],
  });

  const reminderMutation = useMutation({
    mutationFn: async (data: { cohortId: string; message: string }) => {
      return apiRequest("POST", `/api/instructor/cohorts/${data.cohortId}/reminder`, { message: data.message });
    },
    onSuccess: () => {
      toast({
        title: "Reminder sent",
        description: `Reminder sent to ${learners?.length || 0} learners in ${cohort?.name}.`,
      });
      setIsReminderDialogOpen(false);
      setReminderMessage("");
    },
    onError: () => {
      toast({
        title: "Failed to send reminder",
        description: "Please try again later.",
        variant: "destructive",
      });
    },
  });

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const handleSendReminder = async () => {
    if (!id) return;
    reminderMutation.mutate({ cohortId: id, message: reminderMessage });
  };

  const handleExportReport = async () => {
    setIsExporting(true);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    
    const csvContent = [
      ["Name", "Email", "Progress", "Status", "Completed Courses", "Enrolled Courses", "Overdue", "Last Activity"].join(","),
      ...(learners || []).map((l) =>
        [
          `"${l.name}"`,
          l.email,
          `${l.progress}%`,
          l.status,
          l.completedCourses,
          l.enrolledCourses,
          l.overdueCount,
          l.lastActivity ? new Date(l.lastActivity).toLocaleDateString() : "Never",
        ].join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${cohort?.name.replace(/\s+/g, "_")}_report.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);

    setIsExporting(false);
    toast({
      title: "Report exported",
      description: "The cohort report has been downloaded as a CSV file.",
    });
  };

  const columns = [
    {
      key: "name",
      header: "Learner",
      sortable: true,
      render: (learner: CohortLearner) => (
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarImage src={learner.avatarUrl || undefined} />
            <AvatarFallback className="text-xs">
              {getInitials(learner.name)}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium text-foreground">{learner.name}</p>
            <p className="text-sm text-muted-foreground">{learner.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (learner: CohortLearner) => (
        <StatusChip status={learner.status} size="sm" />
      ),
    },
    {
      key: "progress",
      header: "Progress",
      sortable: true,
      render: (learner: CohortLearner) => (
        <div className="flex items-center gap-3">
          <ProgressBar value={learner.progress} size="sm" className="w-24" />
          <span className="text-sm font-medium">{learner.progress}%</span>
        </div>
      ),
    },
    {
      key: "completedCourses",
      header: "Courses",
      render: (learner: CohortLearner) => (
        <span className="text-sm">
          {learner.completedCourses} / {learner.enrolledCourses}
        </span>
      ),
    },
    {
      key: "overdueCount",
      header: "Overdue",
      sortable: true,
      render: (learner: CohortLearner) =>
        learner.overdueCount > 0 ? (
          <Badge variant="destructive">{learner.overdueCount}</Badge>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      key: "lastActivity",
      header: "Last Active",
      sortable: true,
      render: (learner: CohortLearner) =>
        learner.lastActivity ? (
          <span className="text-sm text-muted-foreground">
            {formatDistanceToNow(new Date(learner.lastActivity), { addSuffix: true })}
          </span>
        ) : (
          <span className="text-sm text-muted-foreground">Never</span>
        ),
    },
  ];

  if (cohortLoading) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="" />
        <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
          <Skeleton className="h-8 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
          <Skeleton className="h-96" />
        </main>
      </div>
    );
  }

  if (cohortError) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="" />
        <main className="flex-1 flex items-center justify-center p-6">
          <Card className="p-8 text-center max-w-md">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Failed to load cohort</h3>
            <p className="text-muted-foreground">Please try refreshing the page or contact support.</p>
          </Card>
        </main>
      </div>
    );
  }

  if (!cohort) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="Cohort Not Found" />
        <main className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground">Cohort not found</p>
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <TopBar title="" />

      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
        <Breadcrumbs
          items={[
            { label: "My Cohorts", href: "/instructor/cohorts" },
            { label: cohort.name },
          ]}
        />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground" data-testid="cohort-name">
              {cohort.name}
            </h1>
            {cohort.description && (
              <p className="text-muted-foreground mt-1">{cohort.description}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="gap-2"
              onClick={() => setIsReminderDialogOpen(true)}
              data-testid="button-send-reminder"
            >
              <Mail className="h-4 w-4" />
              Send Reminder
            </Button>
            <Button
              variant="outline"
              className="gap-2"
              onClick={handleExportReport}
              disabled={isExporting}
              data-testid="button-export-report"
            >
              <Download className="h-4 w-4" />
              {isExporting ? "Exporting..." : "Export Report"}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{cohort.learnerCount}</p>
                <p className="text-sm text-muted-foreground">Total Learners</p>
              </div>
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <BookOpen className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{cohort.courseCount}</p>
                <p className="text-sm text-muted-foreground">Assigned Courses</p>
              </div>
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{cohort.completionRate}%</p>
                <p className="text-sm text-muted-foreground">Completion Rate</p>
              </div>
            </div>
          </Card>
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-4">Learners</h2>
          <DataTable
            data={learners || []}
            columns={columns}
            isLoading={learnersLoading}
            onRowClick={(learner) => navigate(`/instructor/learners/${learner.id}`)}
            searchPlaceholder="Search learners..."
            testIdPrefix="learners-table"
          />
        </div>

        <Dialog open={isReminderDialogOpen} onOpenChange={setIsReminderDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Send Reminder</DialogTitle>
              <DialogDescription>
                Send a reminder to all {cohort.learnerCount} learners in {cohort.name}.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <Textarea
                placeholder="Enter your reminder message (optional)..."
                value={reminderMessage}
                onChange={(e) => setReminderMessage(e.target.value)}
                rows={4}
                data-testid="input-reminder-message"
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsReminderDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleSendReminder}
                disabled={reminderMutation.isPending}
                className="gap-2"
                data-testid="button-confirm-reminder"
              >
                {reminderMutation.isPending ? (
                  "Sending..."
                ) : (
                  <>
                    <Mail className="h-4 w-4" />
                    Send Reminder
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
