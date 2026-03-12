import { useQuery, useMutation } from "@tanstack/react-query";
import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/data-table";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  FileCheck,
  CheckCircle,
  Clock,
  AlertTriangle,
  User,
  Loader2,
  Search,
  Edit,
} from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow, format } from "date-fns";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface AssessmentAttempt {
  id: string;
  attemptId: string;
  assessmentId: string;
  userId: string;
  status: string;
  score: number | null;
  startedAt: string | null;
  submittedAt: string | null;
  answers: Record<string, any> | null;
  learnerName: string;
  learnerEmail: string;
  assessmentTitle: string;
  cohortName: string;
}

export default function InstructorGrading() {
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAttempt, setSelectedAttempt] = useState<AssessmentAttempt | null>(null);
  const [gradeScore, setGradeScore] = useState("");
  const [gradeFeedback, setGradeFeedback] = useState("");

  const { data: attempts, isLoading, isError } = useQuery<AssessmentAttempt[]>({
    queryKey: ["/api/instructor/assessment-attempts", statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (statusFilter !== "all") {
        params.append("status", statusFilter);
      }
      const response = await fetch(`/api/instructor/assessment-attempts?${params.toString()}`);
      if (!response.ok) throw new Error("Failed to fetch attempts");
      return response.json();
    },
  });

  const gradeMutation = useMutation({
    mutationFn: async ({ attemptId, score, feedback }: { attemptId: string; score: number; feedback: string }) => {
      return apiRequest("PATCH", `/api/instructor/assessment-attempts/${attemptId}/grade`, { 
        score, 
        feedback, 
        status: "graded" 
      });
    },
    onSuccess: () => {
      toast({
        title: "Grade saved",
        description: "The assessment has been graded successfully.",
      });
      setSelectedAttempt(null);
      setGradeScore("");
      setGradeFeedback("");
      queryClient.invalidateQueries({ queryKey: ["/api/instructor/assessment-attempts", statusFilter] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save grade.",
        variant: "destructive",
      });
    },
  });

  const handleGrade = (attempt: AssessmentAttempt) => {
    setSelectedAttempt(attempt);
    setGradeScore(attempt.score?.toString() || "");
    setGradeFeedback("");
  };

  const handleSaveGrade = () => {
    if (!selectedAttempt) return;
    const score = parseInt(gradeScore);
    if (isNaN(score) || score < 0 || score > 100) {
      toast({
        title: "Invalid score",
        description: "Score must be a number between 0 and 100.",
        variant: "destructive",
      });
      return;
    }
    gradeMutation.mutate({
      attemptId: selectedAttempt.attemptId,
      score,
      feedback: gradeFeedback,
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "submitted":
        return <Badge className="bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300">Submitted</Badge>;
      case "graded":
        return <Badge className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300">Graded</Badge>;
      case "in_progress":
        return <Badge className="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">In Progress</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const filteredAttempts = (attempts || []).filter(attempt => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      attempt.learnerName.toLowerCase().includes(query) ||
      attempt.learnerEmail.toLowerCase().includes(query) ||
      attempt.assessmentTitle.toLowerCase().includes(query) ||
      attempt.cohortName.toLowerCase().includes(query)
    );
  });

  const columns = [
    {
      key: "learner",
      header: "Learner",
      render: (attempt: AssessmentAttempt) => (
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
            <User className="h-4 w-4 text-muted-foreground" />
          </div>
          <div>
            <p className="font-medium" data-testid={`text-learner-name-${attempt.id}`}>
              {attempt.learnerName}
            </p>
            <p className="text-xs text-muted-foreground">{attempt.learnerEmail}</p>
          </div>
        </div>
      ),
    },
    {
      key: "assessment",
      header: "Assessment",
      render: (attempt: AssessmentAttempt) => (
        <div>
          <p className="font-medium" data-testid={`text-assessment-title-${attempt.id}`}>
            {attempt.assessmentTitle}
          </p>
          <p className="text-xs text-muted-foreground">{attempt.cohortName}</p>
        </div>
      ),
    },
    {
      key: "submittedAt",
      header: "Submitted",
      sortable: true,
      render: (attempt: AssessmentAttempt) => (
        <div>
          {attempt.submittedAt ? (
            <>
              <p className="text-sm">
                {formatDistanceToNow(new Date(attempt.submittedAt), { addSuffix: true })}
              </p>
              <p className="text-xs text-muted-foreground">
                {format(new Date(attempt.submittedAt), "MMM d, yyyy HH:mm")}
              </p>
            </>
          ) : (
            <span className="text-muted-foreground">-</span>
          )}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (attempt: AssessmentAttempt) => getStatusBadge(attempt.status),
    },
    {
      key: "score",
      header: "Score",
      render: (attempt: AssessmentAttempt) => (
        <span className="font-medium" data-testid={`text-score-${attempt.id}`}>
          {attempt.score !== null ? `${attempt.score}%` : "-"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (attempt: AssessmentAttempt) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleGrade(attempt)}
          disabled={attempt.status === "in_progress"}
          data-testid={`button-grade-${attempt.id}`}
        >
          <Edit className="h-4 w-4 mr-1" />
          {attempt.status === "graded" ? "Edit Grade" : "Grade"}
        </Button>
      ),
    },
  ];

  const pendingCount = (attempts || []).filter(a => a.status === "submitted").length;
  const gradedCount = (attempts || []).filter(a => a.status === "graded").length;

  if (isError) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="Grading" />
        <main className="flex-1 flex items-center justify-center p-6">
          <Card className="p-8 text-center max-w-md">
            <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Failed to load grading data</h3>
            <p className="text-muted-foreground">Please try refreshing the page or contact support.</p>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Grading" />

      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-muted-foreground">
            Review and grade assessment submissions from your cohorts
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                <Clock className="h-6 w-6 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="text-2xl font-bold" data-testid="text-pending-count">
                  {pendingCount}
                </p>
                <p className="text-sm text-muted-foreground">Pending Review</p>
              </div>
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-2xl font-bold" data-testid="text-graded-count">
                  {gradedCount}
                </p>
                <p className="text-sm text-muted-foreground">Graded</p>
              </div>
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <FileCheck className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-2xl font-bold" data-testid="text-total-count">
                  {(attempts || []).length}
                </p>
                <p className="text-sm text-muted-foreground">Total Attempts</p>
              </div>
            </div>
          </Card>
        </div>

        <Card className="p-4">
          <div className="flex flex-wrap gap-4">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search learners, assessments..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-search"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]" data-testid="select-status">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="submitted">Submitted</SelectItem>
                <SelectItem value="graded">Graded</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </Card>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : filteredAttempts.length === 0 ? (
          <Card className="p-12 text-center">
            <FileCheck className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No assessment attempts found</h3>
            <p className="text-muted-foreground">
              {searchQuery ? "Try adjusting your search or filters." : "Assessment submissions from your cohort learners will appear here."}
            </p>
          </Card>
        ) : (
          <DataTable
            data={filteredAttempts}
            columns={columns}
            isLoading={false}
            searchPlaceholder=""
            testIdPrefix="grading"
          />
        )}
      </main>

      <Dialog open={!!selectedAttempt} onOpenChange={(open) => !open && setSelectedAttempt(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Grade Assessment</DialogTitle>
            <DialogDescription>
              {selectedAttempt?.assessmentTitle} - {selectedAttempt?.learnerName}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Score (0-100)</label>
              <Input
                type="number"
                min="0"
                max="100"
                value={gradeScore}
                onChange={(e) => setGradeScore(e.target.value)}
                placeholder="Enter score"
                data-testid="input-score"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Feedback (optional)</label>
              <Textarea
                value={gradeFeedback}
                onChange={(e) => setGradeFeedback(e.target.value)}
                placeholder="Enter feedback for the learner..."
                rows={4}
                data-testid="input-feedback"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedAttempt(null)}>
              Cancel
            </Button>
            <Button
              onClick={handleSaveGrade}
              disabled={gradeMutation.isPending}
              data-testid="button-save-grade"
            >
              {gradeMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Grade"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
