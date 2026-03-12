import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Route, MoreHorizontal, Edit, Trash2, Eye, Send, Sparkles, GitBranch } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { CMSLearningPath, CMSStatus } from "@shared/schema";
import { Link, useLocation } from "wouter";
import { AIPathBuilder } from "@/components/ai-path-builder";
import { PrerequisiteInference } from "@/components/prerequisite-inference";

const statusColors: Record<CMSStatus, string> = {
  draft: "bg-muted text-muted-foreground",
  in_review: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  published: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  archived: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
};

export default function CMSPaths() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isAIBuilderOpen, setIsAIBuilderOpen] = useState(false);
  const [isPrereqOpen, setIsPrereqOpen] = useState(false);
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const { data: paths, isLoading } = useQuery<CMSLearningPath[]>({
    queryKey: ["/api/cms/paths"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: { title: string; pathKey: string; description?: string; objective?: string }) => {
      return await apiRequest("POST", "/api/cms/paths", data) as CMSLearningPath;
    },
    onSuccess: (data: CMSLearningPath) => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/paths"] });
      setIsCreateOpen(false);
      toast({ title: "Learning path created - opening details..." });
      navigate(`/cms/paths/${data.pathId}`);
    },
    onError: (error: Error) => {
      toast({ title: "Error creating path", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/cms/paths/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/paths"] });
      toast({ title: "Path deleted" });
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: CMSStatus }) => {
      return await apiRequest("POST", `/api/cms/paths/${id}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/paths"] });
      toast({ title: "Status updated" });
    },
  });

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    createMutation.mutate({
      title: formData.get("title") as string,
      pathKey: formData.get("pathKey") as string,
      description: formData.get("description") as string,
      objective: formData.get("objective") as string,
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
    <div className="flex flex-col h-full" data-testid="cms-paths">
      <div className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-page-title">Learning Paths</h1>
          <p className="text-muted-foreground">Manage guided learning paths</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setIsPrereqOpen(true)}>
            <GitBranch className="h-4 w-4 mr-2" />
            Infer Prerequisites
          </Button>
          <Button variant="outline" onClick={() => setIsAIBuilderOpen(true)}>
            <Sparkles className="h-4 w-4 mr-2" />
            AI Path Builder
          </Button>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-path">
              <Plus className="h-4 w-4 mr-2" />
              Create Path
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Learning Path</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input id="title" name="title" required placeholder="e.g., Python Developer Path" data-testid="input-title" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pathKey">Path Key</Label>
                <Input id="pathKey" name="pathKey" required placeholder="e.g., python-developer" data-testid="input-path-key" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea id="description" name="description" placeholder="Describe the learning path..." data-testid="input-description" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="objective">Learning Objective</Label>
                <Textarea id="objective" name="objective" placeholder="What will learners achieve?" data-testid="input-objective" />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)} data-testid="button-cancel">
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit">
                  {createMutation.isPending ? "Creating..." : "Create Path"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      {paths?.length === 0 ? (
        <Card className="p-12 text-center">
          <Route className="h-12 w-12 mx-auto text-muted-foreground" />
          <h3 className="mt-4 text-lg font-medium">No learning paths yet</h3>
          <p className="text-muted-foreground mt-1">Create your first learning path to guide learners.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {paths?.map((path) => (
            <Card key={path.pathId} className="hover-elevate" data-testid={`card-path-${path.pathId}`}>
              <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
                <div className="flex-1 min-w-0">
                  <CardTitle className="text-lg truncate">{path.title}</CardTitle>
                  <CardDescription className="text-sm">{path.pathKey}</CardDescription>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" data-testid={`button-menu-${path.pathId}`}>
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild>
                      <Link href={`/cms/paths/${path.pathId}`}>
                        <Eye className="h-4 w-4 mr-2" />
                        View Details
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href={`/cms/paths/${path.pathId}`}>
                        <Edit className="h-4 w-4 mr-2" />
                        Edit
                      </Link>
                    </DropdownMenuItem>
                    {path.status === "draft" && (
                      <DropdownMenuItem onClick={() => statusMutation.mutate({ id: path.pathId, status: "in_review" })}>
                        <Send className="h-4 w-4 mr-2" />
                        Submit for Review
                      </DropdownMenuItem>
                    )}
                    {path.status === "in_review" && (
                      <DropdownMenuItem onClick={() => statusMutation.mutate({ id: path.pathId, status: "published" })}>
                        <Send className="h-4 w-4 mr-2" />
                        Publish
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                      className="text-destructive"
                      onSelect={(e) => {
                        e.preventDefault();
                        setTimeout(() => {
                          if (confirm("Are you sure you want to delete this path?")) {
                            deleteMutation.mutate(path.pathId);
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
                  <Badge className={statusColors[path.status as CMSStatus]}>{path.status}</Badge>
                  {path.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2">{path.description}</p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      </div>

      <AIPathBuilder open={isAIBuilderOpen} onOpenChange={setIsAIBuilderOpen} />
      <PrerequisiteInference open={isPrereqOpen} onOpenChange={setIsPrereqOpen} />
    </div>
  );
}
