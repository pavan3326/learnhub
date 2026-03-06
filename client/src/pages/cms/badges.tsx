import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, BadgeCheck, MoreHorizontal, Edit, Trash2, Upload } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Link, useLocation } from "wouter";
import type { CMSBadge } from "@shared/schema";

export default function CMSBadges() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importPreview, setImportPreview] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const { data: badges, isLoading } = useQuery<CMSBadge[]>({
    queryKey: ["/api/cms/badges"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: { title: string; badgeKey: string; description?: string }) => {
      return await apiRequest("POST", "/api/cms/badges", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/badges"] });
      setIsCreateOpen(false);
      toast({ title: "Badge created successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error creating badge", description: error.message, variant: "destructive" });
    },
  });

  const importMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("POST", "/api/cms/badges/import", data);
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/badges"] });
      setIsImportOpen(false);
      setImportFile(null);
      setImportPreview(null);
      toast({ title: `Imported ${data.imported} badge(s) successfully` });
      // Navigate to first badge if single import
      if (data.badges?.length === 1 && data.badges[0].badge?.badgeId) {
        navigate(`/cms/badges/${data.badges[0].badge.badgeId}`);
      }
    },
    onError: (error: Error) => {
      toast({ title: "Import failed", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/cms/badges/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/badges"] });
      toast({ title: "Badge deleted successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Cannot delete badge", description: error.message, variant: "destructive" });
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
    e.target.value = "";
  };

  // Normalize preview to array for display
  const previewBadges = importPreview
    ? Array.isArray(importPreview) ? importPreview : (importPreview.badges ?? [importPreview])
    : [];

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    createMutation.mutate({
      title: formData.get("title") as string,
      badgeKey: formData.get("badgeKey") as string,
      description: formData.get("description") as string,
    });
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full" data-testid="cms-badges">
      <div className="flex-1 overflow-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-page-title">Badges</h1>
          <p className="text-muted-foreground">Manage achievement badges</p>
        </div>
        <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleFileSelect}
          />
          <Button variant="outline" onClick={() => fileInputRef.current?.click()} data-testid="button-import-badge">
            <Upload className="h-4 w-4 mr-2" />
            Import JSON
          </Button>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-badge">
              <Plus className="h-4 w-4 mr-2" />
              Create Badge
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Badge</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input id="title" name="title" required placeholder="e.g., Quick Learner" data-testid="input-title" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="badgeKey">Badge Key</Label>
                <Input id="badgeKey" name="badgeKey" required placeholder="e.g., quick-learner" data-testid="input-badge-key" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea id="description" name="description" placeholder="How to earn this badge..." data-testid="input-description" />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit">
                  {createMutation.isPending ? "Creating..." : "Create"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {badges?.length === 0 ? (
        <Card className="p-12 text-center">
          <BadgeCheck className="h-12 w-12 mx-auto text-muted-foreground" />
          <h3 className="mt-4 text-lg font-medium">No badges yet</h3>
          <p className="text-muted-foreground mt-1">Create your first achievement badge.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {badges?.map((badge) => (
            <Link key={badge.badgeId} href={`/cms/badges/${badge.badgeId}`}>
              <Card className="hover-elevate cursor-pointer h-full" data-testid={`card-badge-${badge.badgeId}`}>
                <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-2">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-base truncate">{badge.title}</CardTitle>
                    <CardDescription className="text-xs">{badge.badgeKey}</CardDescription>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild onClick={(e) => e.preventDefault()}>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link href={`/cms/badges/${badge.badgeId}`}>
                          <Edit className="h-4 w-4 mr-2" />
                          Edit
                        </Link>
                      </DropdownMenuItem>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}>
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Badge</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete "{badge.title}"? This will also remove all associated rules. This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              onClick={() => deleteMutation.mutate(badge.badgeId)}
                              disabled={deleteMutation.isPending}
                            >
                              {deleteMutation.isPending ? "Deleting..." : "Delete"}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </CardHeader>
                <CardContent>
                  {badge.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2">{badge.description}</p>
                  )}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
      {/* Import Preview Dialog */}
      <Dialog open={isImportOpen} onOpenChange={(open) => { setIsImportOpen(open); if (!open) { setImportFile(null); setImportPreview(null); } }}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Import Badges from JSON</DialogTitle>
          </DialogHeader>
          {previewBadges.length > 0 && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">{previewBadges.length} badge(s) found in file</p>
              <div className="space-y-3">
                {previewBadges.map((b: any, i: number) => (
                  <div key={i} className="rounded-md border p-4 space-y-2">
                    <p className="text-sm font-medium">{b.title}</p>
                    {b.badgeKey && <p className="text-xs text-muted-foreground">Key: {b.badgeKey}</p>}
                    {b.description && <p className="text-xs text-muted-foreground">{b.description}</p>}
                    {Array.isArray(b.rules) && b.rules.length > 0 && (
                      <div className="mt-1 space-y-1">
                        <p className="text-xs font-medium">Rules ({b.rules.length}):</p>
                        {b.rules.map((r: any, ri: number) => (
                          <p key={ri} className="text-xs text-muted-foreground pl-2">
                            • {r.ruleType}{r.ruleParams ? ` — ${JSON.stringify(r.ruleParams)}` : ""}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => { setIsImportOpen(false); setImportFile(null); setImportPreview(null); }}>
                  Cancel
                </Button>
                <Button onClick={() => importMutation.mutate(importPreview)} disabled={importMutation.isPending}>
                  {importMutation.isPending ? "Importing..." : `Import ${previewBadges.length} Badge(s)`}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}
