import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, ClipboardList, MoreHorizontal, Edit, Trash2, Eye, CheckCircle2, FileEdit } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { useLocation } from "wouter";

interface Questionnaire {
  questionnaireId: string;
  questionnaireType: string;
  productId: string | null;
  title: string;
  description: string | null;
  status: string;
  versionNo: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export default function CMSQuestionnaires() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newType, setNewType] = useState<string>("onboarding");
  const [newDescription, setNewDescription] = useState("");
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const { data: questionnaires, isLoading } = useQuery<Questionnaire[]>({
    queryKey: ["/api/cms/questionnaires"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: { title: string; questionnaireType: string; description?: string }) => {
      const res = await apiRequest("POST", "/api/cms/questionnaires", data);
      return (res as Response).json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/questionnaires"] });
      setIsCreateOpen(false);
      setNewTitle("");
      setNewDescription("");
      toast({ title: "Questionnaire created" });
      navigate(`/cms/questionnaires/${data.questionnaireId}`);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/cms/questionnaires/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/questionnaires"] });
      toast({ title: "Questionnaire deleted" });
    },
    onError: (error: Error) => {
      toast({ title: "Error deleting", description: error.message, variant: "destructive" });
    },
  });

  const publishMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("PATCH", `/api/cms/questionnaires/${id}`, { status: "published" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/questionnaires"] });
      toast({ title: "Questionnaire published" });
    },
    onError: (error: Error) => {
      toast({ title: "Error publishing", description: error.message, variant: "destructive" });
    },
  });

  return (
    <div className="flex-1 overflow-auto p-4 md:p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ClipboardList className="h-6 w-6" />
            Questionnaires
          </h1>
          <p className="text-muted-foreground">
            Configure onboarding and enrollment questionnaires for learners
          </p>
        </div>
        <Button onClick={() => setIsCreateOpen(true)}>
          <Plus className="h-4 w-4 mr-2" /> New Questionnaire
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      ) : !questionnaires?.length ? (
        <Card className="p-12 text-center">
          <ClipboardList className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No questionnaires yet</h3>
          <p className="text-muted-foreground mb-4">
            Create a questionnaire to customize the onboarding or enrollment experience for learners.
          </p>
          <Button onClick={() => setIsCreateOpen(true)}>
            <Plus className="h-4 w-4 mr-2" /> Create First Questionnaire
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {questionnaires.map((q: any) => (
            <Card key={q.questionnaireId} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-base truncate">{q.title}</CardTitle>
                    {q.description && (
                      <CardDescription className="text-sm mt-1 line-clamp-2">{q.description}</CardDescription>
                    )}
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="shrink-0">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => navigate(`/cms/questionnaires/${q.questionnaireId}`)}>
                        <Edit className="h-4 w-4 mr-2" /> Edit
                      </DropdownMenuItem>
                      {q.status === "draft" && (
                        <DropdownMenuItem onClick={() => publishMutation.mutate(q.questionnaireId)}>
                          <CheckCircle2 className="h-4 w-4 mr-2" /> Publish
                        </DropdownMenuItem>
                      )}
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive">
                            <Trash2 className="h-4 w-4 mr-2" /> Delete
                          </DropdownMenuItem>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete questionnaire?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will permanently delete "{q.title}" and all its steps, questions, and options.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => deleteMutation.mutate(q.questionnaireId)}>
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2 mb-3">
                  <Badge variant={q.questionnaireType === "onboarding" ? "default" : "secondary"}>
                    {q.questionnaireType === "onboarding" ? "Onboarding" : "Enrollment"}
                  </Badge>
                  <Badge variant={q.status === "published" ? "default" : "outline"}>
                    {q.status === "published" ? "Published" : "Draft"}
                  </Badge>
                  <span className="text-xs text-muted-foreground">v{q.versionNo}</span>
                </div>
                {q.publishedAt && (
                  <p className="text-xs text-muted-foreground">
                    Published: {new Date(q.publishedAt).toLocaleDateString()}
                  </p>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full mt-3"
                  onClick={() => navigate(`/cms/questionnaires/${q.questionnaireId}`)}
                >
                  <FileEdit className="h-4 w-4 mr-2" /> Open Builder
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Questionnaire</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate({ title: newTitle, questionnaireType: newType, description: newDescription || undefined });
            }}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label>Title</Label>
              <Input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., New Employee Onboarding"
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Type</Label>
              <Select value={newType} onValueChange={setNewType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="onboarding">Onboarding (Post-Login)</SelectItem>
                  <SelectItem value="enrollment">Enrollment (Product-Level)</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {newType === "onboarding"
                  ? "Shown once after a learner's first login to personalize their experience."
                  : "Shown when a learner enrolls in a specific product to tailor the learning path."}
              </p>
            </div>
            <div className="space-y-2">
              <Label>Description (optional)</Label>
              <Textarea
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Brief description of this questionnaire's purpose"
                rows={2}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={!newTitle || createMutation.isPending}>
                {createMutation.isPending ? "Creating..." : "Create"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
