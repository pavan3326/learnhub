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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, FileCode, MoreHorizontal, Edit, Trash2, Eye, Send, Video, FileText, Headphones, Code, HelpCircle } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { CMSLearningUnit, CMSStatus } from "@shared/schema";
import { Link, useLocation } from "wouter";

const statusColors: Record<CMSStatus, string> = {
  draft: "bg-muted text-muted-foreground",
  in_review: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  published: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  archived: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
};

const unitTypeIcons: Record<string, typeof FileCode> = {
  video: Video,
  article: FileText,
  audio: Headphones,
  interactive: Code,
  quiz: HelpCircle,
};

export default function CMSUnits() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const { data: units, isLoading } = useQuery<CMSLearningUnit[]>({
    queryKey: ["/api/cms/units"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: { title: string; contentKey: string; summary?: string; unitType?: string; difficulty?: string }) => {
      return await apiRequest("POST", "/api/cms/units", data) as CMSLearningUnit;
    },
    onSuccess: (data: CMSLearningUnit) => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/units"] });
      setIsCreateOpen(false);
      toast({ title: "Learning unit created - opening editor..." });
      navigate(`/cms/units/${data.unitId}/edit`);
    },
    onError: (error: Error) => {
      toast({ title: "Error creating unit", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/cms/units/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/units"] });
      toast({ title: "Unit deleted" });
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: CMSStatus }) => {
      return await apiRequest("POST", `/api/cms/units/${id}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/units"] });
      toast({ title: "Status updated" });
    },
  });

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    createMutation.mutate({
      title: formData.get("title") as string,
      contentKey: formData.get("contentKey") as string,
      summary: formData.get("summary") as string,
      unitType: formData.get("unitType") as string,
      difficulty: formData.get("difficulty") as string,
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
    <div className="flex flex-col h-full" data-testid="cms-units">
      <div className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-page-title">Learning Units</h1>
          <p className="text-muted-foreground">Manage reusable content units</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-unit">
              <Plus className="h-4 w-4 mr-2" />
              Create Unit
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Learning Unit</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input id="title" name="title" required placeholder="e.g., Introduction to Variables" data-testid="input-title" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contentKey">Content Key</Label>
                <Input id="contentKey" name="contentKey" required placeholder="e.g., intro-variables" data-testid="input-content-key" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="unitType">Unit Type</Label>
                <Select name="unitType" defaultValue="article">
                  <SelectTrigger data-testid="select-unit-type">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="video">Video</SelectItem>
                    <SelectItem value="article">Article</SelectItem>
                    <SelectItem value="audio">Audio</SelectItem>
                    <SelectItem value="interactive">Interactive</SelectItem>
                    <SelectItem value="quiz">Quiz</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="difficulty">Difficulty</Label>
                <Select name="difficulty" defaultValue="beginner">
                  <SelectTrigger data-testid="select-difficulty">
                    <SelectValue placeholder="Select difficulty" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="beginner">Beginner</SelectItem>
                    <SelectItem value="intermediate">Intermediate</SelectItem>
                    <SelectItem value="advanced">Advanced</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="summary">Summary</Label>
                <Textarea id="summary" name="summary" placeholder="Brief summary..." data-testid="input-summary" />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)} data-testid="button-cancel">
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit">
                  {createMutation.isPending ? "Creating..." : "Create Unit"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {units?.length === 0 ? (
        <Card className="p-12 text-center">
          <FileCode className="h-12 w-12 mx-auto text-muted-foreground" />
          <h3 className="mt-4 text-lg font-medium">No learning units yet</h3>
          <p className="text-muted-foreground mt-1">Create your first learning unit to get started.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {units?.map((unit) => {
            const TypeIcon = unitTypeIcons[unit.unitType || "article"] || FileCode;
            return (
              <Card key={unit.unitId} className="hover-elevate" data-testid={`card-unit-${unit.unitId}`}>
                <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <TypeIcon className="h-4 w-4 text-muted-foreground" />
                      <CardTitle className="text-lg break-words">{unit.title}</CardTitle>
                    </div>
                    <CardDescription className="text-sm">{unit.contentKey}</CardDescription>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" data-testid={`button-menu-${unit.unitId}`}>
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link href={`/cms/units/${unit.unitId}`}>
                          <Eye className="h-4 w-4 mr-2" />
                          View Details
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href={`/cms/units/${unit.unitId}/edit`}>
                          <Edit className="h-4 w-4 mr-2" />
                          Edit
                        </Link>
                      </DropdownMenuItem>
                      {unit.status === "draft" && (
                        <DropdownMenuItem onClick={() => statusMutation.mutate({ id: unit.unitId, status: "in_review" })}>
                          <Send className="h-4 w-4 mr-2" />
                          Submit for Review
                        </DropdownMenuItem>
                      )}
                      {unit.status === "in_review" && (
                        <DropdownMenuItem onClick={() => statusMutation.mutate({ id: unit.unitId, status: "published" })}>
                          <Send className="h-4 w-4 mr-2" />
                          Publish
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem
                        className="text-destructive"
                        onClick={() => {
                          if (confirm("Are you sure you want to delete this unit?")) {
                            deleteMutation.mutate(unit.unitId);
                          }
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
                      <Badge className={statusColors[unit.status as CMSStatus]}>{unit.status}</Badge>
                      {unit.unitType && <Badge variant="outline" className="capitalize">{unit.unitType}</Badge>}
                    </div>
                    {unit.summary && (
                      <p className="text-sm text-muted-foreground line-clamp-2">{unit.summary}</p>
                    )}
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      {unit.difficulty && <span className="capitalize">{unit.difficulty}</span>}
                      {unit.estimatedDurationMins && <span>{unit.estimatedDurationMins} mins</span>}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
      </div>
    </div>
  );
}
