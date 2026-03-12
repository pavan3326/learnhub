import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, ClipboardCheck, MoreHorizontal, Edit, Trash2, Eye, Clock, Target, Upload } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { CMSAssessment, CMSStatus } from "@shared/schema";
import { Link, useLocation } from "wouter";

const statusColors: Record<CMSStatus, string> = {
  draft: "bg-muted text-muted-foreground",
  in_review: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  published: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  archived: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
};

export default function CMSAssessments() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importPreview, setImportPreview] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const { data: assessments, isLoading } = useQuery<CMSAssessment[]>({
    queryKey: ["/api/cms/assessments"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: { title: string; assessmentKey: string; description?: string; assessmentType?: string; timeLimitMins?: number; passScorePercent?: number }) => {
      return await apiRequest("POST", "/api/cms/assessments", data) as CMSAssessment;
    },
    onSuccess: (data: CMSAssessment) => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/assessments"] });
      setIsCreateOpen(false);
      toast({ title: "Assessment created - opening details..." });
      navigate(`/cms/assessments/${data.assessmentId}`);
    },
    onError: (error: Error) => {
      toast({ title: "Error creating assessment", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/cms/assessments/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/assessments"] });
      toast({ title: "Assessment deleted" });
    },
  });

  const importMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("POST", "/api/cms/assessments/import", data);
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/assessments"] });
      setIsImportOpen(false);
      setImportFile(null);
      setImportPreview(null);
      toast({ title: `Assessment imported — ${data.questionsCreated} questions created` });
      if (data.assessment?.assessmentId) {
        navigate(`/cms/assessments/${data.assessment.assessmentId}`);
      }
    },
    onError: (error: Error) => {
      toast({ title: "Import failed", description: error.message, variant: "destructive" });
    },
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target?.result as string);
        setImportPreview(parsed);
        setIsImportOpen(true);
      } catch {
        toast({ title: "Invalid JSON file", variant: "destructive" });
      }
    };
    reader.readAsText(file);
    // Reset input so re-selecting same file triggers change
    e.target.value = "";
  };

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    createMutation.mutate({
      title: formData.get("title") as string,
      assessmentKey: formData.get("assessmentKey") as string,
      description: formData.get("description") as string,
      assessmentType: formData.get("assessmentType") as string,
      timeLimitMins: parseInt(formData.get("timeLimitMins") as string) || undefined,
      passScorePercent: parseInt(formData.get("passScorePercent") as string) || undefined,
    });
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full" data-testid="cms-assessments">
      <div className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-page-title">Assessments</h1>
          <p className="text-muted-foreground">Manage tests, quizzes, and evaluations</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleFileSelect}
          />
          <Button variant="outline" onClick={() => fileInputRef.current?.click()} data-testid="button-import-assessment">
            <Upload className="h-4 w-4 mr-2" />
            Import JSON
          </Button>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-assessment">
              <Plus className="h-4 w-4 mr-2" />
              Create Assessment
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Assessment</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input id="title" name="title" required placeholder="e.g., Python Basics Quiz" data-testid="input-title" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="assessmentKey">Assessment Key</Label>
                <Input id="assessmentKey" name="assessmentKey" required placeholder="e.g., python-basics-quiz" data-testid="input-assessment-key" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="assessmentType">Type</Label>
                <Select name="assessmentType" defaultValue="quiz">
                  <SelectTrigger data-testid="select-type">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="quiz">Quiz</SelectItem>
                    <SelectItem value="exam">Exam</SelectItem>
                    <SelectItem value="practice">Practice</SelectItem>
                    <SelectItem value="survey">Survey</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="timeLimitMins">Time Limit (mins)</Label>
                  <Input id="timeLimitMins" name="timeLimitMins" type="number" placeholder="30" data-testid="input-time-limit" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="passScorePercent">Pass Score (%)</Label>
                  <Input id="passScorePercent" name="passScorePercent" type="number" placeholder="70" data-testid="input-pass-score" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea id="description" name="description" placeholder="Describe the assessment..." data-testid="input-description" />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)} data-testid="button-cancel">
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit">
                  {createMutation.isPending ? "Creating..." : "Create Assessment"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
        </div>

        {/* Import Assessment Dialog */}
        <Dialog open={isImportOpen} onOpenChange={(open) => { setIsImportOpen(open); if (!open) { setImportFile(null); setImportPreview(null); } }}>
          <DialogContent className="max-w-lg max-h-[85vh] flex flex-col">
            <DialogHeader>
              <DialogTitle>Import Assessment from JSON</DialogTitle>
            </DialogHeader>
            {importPreview && (
              <div className="space-y-4 flex-1 min-h-0 flex flex-col">
                <div className="rounded-md border p-4 space-y-2 flex-1 min-h-0 overflow-auto">
                  <p className="text-sm"><span className="font-medium">Title:</span> {importPreview.title}</p>
                  {importPreview.description && <p className="text-sm text-muted-foreground">{importPreview.description}</p>}
                  <div className="flex gap-4 text-xs text-muted-foreground">
                    <span>Questions: {importPreview.questions?.length ?? 0}</span>
                    {importPreview.timeLimit && <span>Time: {importPreview.timeLimit} mins</span>}
                    {importPreview.passingScore && <span>Pass: {importPreview.passingScore}%</span>}
                    {importPreview.totalMarks && <span>Marks: {importPreview.totalMarks}</span>}
                  </div>
                  {importPreview.questions && (
                    <div className="mt-2 space-y-1">
                      {importPreview.questions.map((q: any, i: number) => (
                        <p key={i} className="text-xs text-muted-foreground truncate">
                          {i + 1}. [{q.type}] {q.question?.substring(0, 80)}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex justify-end gap-2 shrink-0 pt-2">
                  <Button variant="outline" onClick={() => { setIsImportOpen(false); setImportFile(null); setImportPreview(null); }}>
                    Cancel
                  </Button>
                  <Button onClick={() => importMutation.mutate(importPreview)} disabled={importMutation.isPending}>
                    {importMutation.isPending ? "Importing..." : "Import Assessment"}
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>

      {assessments?.length === 0 ? (
        <Card className="p-12 text-center">
          <ClipboardCheck className="h-12 w-12 mx-auto text-muted-foreground" />
          <h3 className="mt-4 text-lg font-medium">No assessments yet</h3>
          <p className="text-muted-foreground mt-1">Create your first assessment to evaluate learners.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {assessments?.map((assessment) => (
            <Card key={assessment.assessmentId} className="hover-elevate" data-testid={`card-assessment-${assessment.assessmentId}`}>
              <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
                <div className="flex-1 min-w-0">
                  <CardTitle className="text-lg truncate">{assessment.title}</CardTitle>
                  <CardDescription className="text-sm">{assessment.assessmentKey}</CardDescription>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" data-testid={`button-menu-${assessment.assessmentId}`}>
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild>
                      <Link href={`/cms/assessments/${assessment.assessmentId}`}>
                        <Eye className="h-4 w-4 mr-2" />
                        View Details
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href={`/cms/assessments/${assessment.assessmentId}`}>
                        <Edit className="h-4 w-4 mr-2" />
                        Edit
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="text-destructive"
                      onSelect={(e) => {
                        e.preventDefault();
                        setTimeout(() => {
                          if (confirm("Are you sure you want to delete this assessment?")) {
                            deleteMutation.mutate(assessment.assessmentId);
                          }
                        }, 0);
                      }}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Badge className={statusColors[assessment.status as CMSStatus]}>{assessment.status}</Badge>
                    {assessment.assessmentType && <Badge variant="outline" className="capitalize">{assessment.assessmentType}</Badge>}
                  </div>
                  {assessment.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2">{assessment.description}</p>
                  )}
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    {assessment.timeLimitMins && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {assessment.timeLimitMins} mins
                      </span>
                    )}
                    {assessment.passScorePercent && (
                      <span className="flex items-center gap-1">
                        <Target className="h-3 w-3" />
                        {assessment.passScorePercent}% to pass
                      </span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      </div>
    </div>
  );
}
