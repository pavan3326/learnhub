import { useQuery, useMutation } from "@tanstack/react-query";
import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { DataTable } from "@/components/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertCircle,
  Users,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Download,
  Mail,
  Filter,
} from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { apiRequest } from "@/lib/queryClient";

interface LearnerProgress {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  cohort: string;
  coursesAssigned: number;
  coursesCompleted: number;
  overallProgress: number;
  status: "on_track" | "at_risk" | "overdue" | "completed";
  lastActivity: string | null;
}

export default function LearnerProgressPage() {
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState("all");
  const [cohortFilter, setCohortFilter] = useState("all");

  const { data: learners, isLoading, isError } = useQuery<LearnerProgress[]>({
    queryKey: ["/api/instructor/learner-progress"],
  });

  const reminderMutation = useMutation({
    mutationFn: async (userId: string) => {
      return apiRequest("POST", `/api/instructor/learners/${userId}/reminder`, {});
    },
    onSuccess: (_data, userId) => {
      const learner = learners?.find(l => l.id === userId);
      toast({
        title: "Reminder sent",
        description: `A reminder notification has been sent to ${learner?.name || "the learner"}.`,
      });
    },
    onError: () => {
      toast({
        title: "Failed to send reminder",
        description: "Please try again later.",
        variant: "destructive",
      });
    },
  });

  const allLearners = learners || [];

  const filteredLearners = allLearners.filter((learner) => {
    if (statusFilter !== "all" && learner.status !== statusFilter) return false;
    if (cohortFilter !== "all" && learner.cohort !== cohortFilter) return false;
    return true;
  });

  const stats = {
    total: allLearners.length,
    onTrack: allLearners.filter((l) => l.status === "on_track").length,
    atRisk: allLearners.filter((l) => l.status === "at_risk").length,
    overdue: allLearners.filter((l) => l.status === "overdue").length,
    completed: allLearners.filter((l) => l.status === "completed").length,
  };

  const handleSendReminder = (learner: LearnerProgress) => {
    reminderMutation.mutate(learner.id);
  };

  const handleExport = () => {
    const headers = ["Name", "Email", "Cohort", "Progress", "Status", "Last Activity"];
    const rows = filteredLearners.map((l) => [
      l.name,
      l.email,
      l.cohort,
      `${l.overallProgress}%`,
      l.status,
      l.lastActivity || "Never",
    ]);

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `learner-progress-${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast({
      title: "Export complete",
      description: "Progress report has been downloaded.",
    });
  };

  const getInitials = (name: string) => {
    return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
  };

  const statusConfig = {
    on_track: {
      label: "On Track",
      color: "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300",
      icon: CheckCircle2,
    },
    at_risk: {
      label: "At Risk",
      color: "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300",
      icon: AlertTriangle,
    },
    overdue: {
      label: "Overdue",
      color: "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300",
      icon: Clock,
    },
    completed: {
      label: "Completed",
      color: "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300",
      icon: CheckCircle2,
    },
  };

  const columns = [
    {
      key: "name",
      header: "Learner",
      sortable: true,
      render: (learner: LearnerProgress) => (
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarImage src={learner.avatarUrl} />
            <AvatarFallback className="text-xs">{getInitials(learner.name)}</AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium">{learner.name}</p>
            <p className="text-sm text-muted-foreground">{learner.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: "cohort",
      header: "Cohort",
      sortable: true,
    },
    {
      key: "progress",
      header: "Progress",
      render: (learner: LearnerProgress) => (
        <div className="w-32">
          <div className="flex items-center justify-between text-sm mb-1">
            <span>{learner.coursesCompleted}/{learner.coursesAssigned} courses</span>
            <span className="font-medium">{learner.overallProgress}%</span>
          </div>
          <Progress value={learner.overallProgress} className="h-2" />
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (learner: LearnerProgress) => {
        const config = statusConfig[learner.status];
        const Icon = config.icon;
        return (
          <Badge className={config.color}>
            <Icon className="h-3 w-3 mr-1" />
            {config.label}
          </Badge>
        );
      },
    },
    {
      key: "lastActivity",
      header: "Last Activity",
      sortable: true,
      render: (learner: LearnerProgress) => (
        <span className="text-sm text-muted-foreground">
          {learner.lastActivity
            ? formatDistanceToNow(new Date(learner.lastActivity), { addSuffix: true })
            : "Never"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      render: (learner: LearnerProgress) => (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => handleSendReminder(learner)}
          disabled={learner.status === "completed" || reminderMutation.isPending}
          data-testid={`button-remind-${learner.id}`}
        >
          <Mail className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  const cohortNames = Array.from(new Set(allLearners.map((l) => l.cohort)));

  if (isError) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="Learner Progress" />
        <main className="flex-1 flex items-center justify-center p-6">
          <Card className="p-8 text-center max-w-md">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Failed to load progress data</h3>
            <p className="text-muted-foreground">Please try refreshing the page or contact support.</p>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Learner Progress" />

      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
        {isLoading ? (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-20" />
              ))}
            </div>
            <Skeleton className="h-12" />
            <Skeleton className="h-96" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <Card className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <Users className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stats.total}</p>
                    <p className="text-sm text-muted-foreground">Total Learners</p>
                  </div>
                </div>
              </Card>
              <Card className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
                    <TrendingUp className="h-5 w-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stats.onTrack}</p>
                    <p className="text-sm text-muted-foreground">On Track</p>
                  </div>
                </div>
              </Card>
              <Card className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/30">
                    <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stats.atRisk}</p>
                    <p className="text-sm text-muted-foreground">At Risk</p>
                  </div>
                </div>
              </Card>
              <Card className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-red-100 dark:bg-red-900/30">
                    <Clock className="h-5 w-5 text-red-600 dark:text-red-400" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stats.overdue}</p>
                    <p className="text-sm text-muted-foreground">Overdue</p>
                  </div>
                </div>
              </Card>
              <Card className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
                    <CheckCircle2 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stats.completed}</p>
                    <p className="text-sm text-muted-foreground">Completed</p>
                  </div>
                </div>
              </Card>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[160px]" data-testid="select-status">
                    <Filter className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="on_track">On Track</SelectItem>
                    <SelectItem value="at_risk">At Risk</SelectItem>
                    <SelectItem value="overdue">Overdue</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={cohortFilter} onValueChange={setCohortFilter}>
                  <SelectTrigger className="w-[180px]" data-testid="select-cohort">
                    <Users className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Cohort" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Cohorts</SelectItem>
                    {cohortNames.map((name) => (
                      <SelectItem key={name} value={name}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button variant="outline" className="gap-2" onClick={handleExport} data-testid="button-export">
                <Download className="h-4 w-4" />
                Export Report
              </Button>
            </div>

            {allLearners.length === 0 ? (
              <Card className="p-12 text-center">
                <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No learners found</h3>
                <p className="text-muted-foreground">
                  Learner progress will appear here once cohort members are enrolled in courses.
                </p>
              </Card>
            ) : (
              <DataTable
                data={filteredLearners}
                columns={columns}
                isLoading={false}
                searchPlaceholder="Search learners..."
                testIdPrefix="progress-table"
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
