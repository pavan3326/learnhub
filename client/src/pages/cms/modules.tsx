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
import { Plus, Layers, MoreHorizontal, Edit, Trash2, Eye, Send } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { CMSModule, CMSStatus } from "@shared/schema";
import { Link, useLocation } from "wouter";

const statusColors: Record<CMSStatus, string> = {
  draft: "bg-muted text-muted-foreground",
  in_review: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  published: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  archived: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
};

export default function CMSModules() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const { data: modules, isLoading } = useQuery<CMSModule[]>({
    queryKey: ["/api/cms/modules"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: { title: string; moduleKey: string; shortDescription?: string }) => {
      return await apiRequest("POST", "/api/cms/modules", data) as CMSModule;
    },
    onSuccess: (data: CMSModule) => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/modules"] });
      setIsCreateOpen(false);
      toast({ title: "Module created - opening details..." });
      navigate(`/cms/modules/${data.moduleId}`);
    },
    onError: (error: Error) => {
      toast({ title: "Error creating module", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/cms/modules/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/modules"] });
      toast({ title: "Module deleted" });
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: CMSStatus }) => {
      return await apiRequest("POST", `/api/cms/modules/${id}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/modules"] });
      toast({ title: "Status updated" });
    },
  });

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    createMutation.mutate({
      title: formData.get("title") as string,
      moduleKey: formData.get("moduleKey") as string,
      shortDescription: formData.get("shortDescription") as string,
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
    <div className="flex flex-col h-full" data-testid="cms-modules">
      <div className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-page-title">Modules</h1>
          <p className="text-muted-foreground">Manage reusable learning modules</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-module">
              <Plus className="h-4 w-4 mr-2" />
              Create Module
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Module</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input id="title" name="title" required placeholder="e.g., Variables and Data Types" data-testid="input-title" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="moduleKey">Module Key</Label>
                <Input id="moduleKey" name="moduleKey" required placeholder="e.g., variables-data-types" data-testid="input-module-key" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="shortDescription">Short Description</Label>
                <Textarea id="shortDescription" name="shortDescription" placeholder="Brief description..." data-testid="input-description" />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)} data-testid="button-cancel">
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit">
                  {createMutation.isPending ? "Creating..." : "Create Module"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {modules?.length === 0 ? (
        <Card className="p-12 text-center">
          <Layers className="h-12 w-12 mx-auto text-muted-foreground" />
          <h3 className="mt-4 text-lg font-medium">No modules yet</h3>
          <p className="text-muted-foreground mt-1">Create your first reusable module to get started.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {modules?.map((module) => (
            <Card key={module.moduleId} className="hover-elevate" data-testid={`card-module-${module.moduleId}`}>
              <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
                <div className="flex-1 min-w-0">
                  <CardTitle className="text-lg break-words">{module.title}</CardTitle>
                  <CardDescription className="text-sm">{module.moduleKey}</CardDescription>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" data-testid={`button-menu-${module.moduleId}`}>
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild>
                      <Link href={`/cms/modules/${module.moduleId}`}>
                        <Eye className="h-4 w-4 mr-2" />
                        View Details
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href={`/cms/modules/${module.moduleId}`}>
                        <Edit className="h-4 w-4 mr-2" />
                        Edit
                      </Link>
                    </DropdownMenuItem>
                    {module.status === "draft" && (
                      <DropdownMenuItem onClick={() => statusMutation.mutate({ id: module.moduleId, status: "in_review" })}>
                        <Send className="h-4 w-4 mr-2" />
                        Submit for Review
                      </DropdownMenuItem>
                    )}
                    {module.status === "in_review" && (
                      <DropdownMenuItem onClick={() => statusMutation.mutate({ id: module.moduleId, status: "published" })}>
                        <Send className="h-4 w-4 mr-2" />
                        Publish
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                      className="text-destructive"
                      onSelect={(e) => {
                        e.preventDefault();
                        setTimeout(() => {
                          if (confirm("Are you sure you want to delete this module?")) {
                            deleteMutation.mutate(module.moduleId);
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
                  <Badge className={statusColors[module.status as CMSStatus]}>{module.status}</Badge>
                  {module.shortDescription && (
                    <p className="text-sm text-muted-foreground line-clamp-2">{module.shortDescription}</p>
                  )}
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    {module.estimatedDurationMins && <span>{module.estimatedDurationMins} mins</span>}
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
