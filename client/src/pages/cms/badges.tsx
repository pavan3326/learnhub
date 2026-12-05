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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, BadgeCheck, MoreHorizontal, Edit, Trash2, Upload, Sparkles, Loader2, BarChart3, Search, Filter, Package, Route } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Link, useLocation } from "wouter";
import { BadgeCard } from "@/components/badge-card";
import type { CMSBadge } from "@shared/schema";

export default function CMSBadges() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isAIOpen, setIsAIOpen] = useState(false);
  const [aiScope, setAIScope] = useState<string>("");
  const [aiScopeId, setAIScopeId] = useState<string>("");
  const [aiPreview, setAIPreview] = useState<any[]>([]);
  const [aiSelected, setAISelected] = useState<Set<number>>(new Set());
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importPreview, setImportPreview] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterTier, setFilterTier] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterSource, setFilterSource] = useState("all");
  const [filterLinkedTo, setFilterLinkedTo] = useState("all");

  const { data: badges, isLoading } = useQuery<(CMSBadge & { rules?: { ruleType: string; ruleParams: any }[] })[]>({
    queryKey: ["/api/cms/badges"],
  });

  // Derive linked-to type from rules
  const getBadgeLinkedTo = (badge: CMSBadge & { rules?: { ruleType: string; ruleParams: any }[] }): string | null => {
    const rules = badge.rules || [];
    if (rules.some((r: any) => r.ruleType === "path_complete")) return "Learning Path";
    if (rules.some((r: any) => r.ruleType === "product_complete")) return "Product";
    if (rules.some((r: any) => r.ruleType === "unit_complete")) return "Learning Unit";
    if (rules.some((r: any) => r.ruleType === "assessment_pass")) return "Assessment";
    return null;
  };

  const filteredBadges = badges?.filter((badge: CMSBadge & { rules?: { ruleType: string; ruleParams: any }[] }) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      if (!badge.title.toLowerCase().includes(q) && !badge.badgeKey.toLowerCase().includes(q)) return false;
    }
    if (filterCategory !== "all" && badge.category !== filterCategory) return false;
    if (filterTier !== "all" && badge.tier !== filterTier) return false;
    if (filterStatus !== "all" && badge.status !== filterStatus) return false;
    if (filterSource !== "all" && badge.source !== filterSource) return false;
    if (filterLinkedTo !== "all") {
      const linkedTo = getBadgeLinkedTo(badge);
      if (filterLinkedTo === "path" && linkedTo !== "Learning Path") return false;
      if (filterLinkedTo === "unit" && linkedTo !== "Learning Unit") return false;
      if (filterLinkedTo === "product" && linkedTo !== "Product") return false;
      if (filterLinkedTo === "assessment" && linkedTo !== "Assessment") return false;
      if (filterLinkedTo === "none" && linkedTo !== null) return false;
    }
    return true;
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

  // AI Badge Generation
  const { data: allProducts = [] } = useQuery<any[]>({
    queryKey: ["/api/cms/products"],
    enabled: isAIOpen,
  });

  const { data: allPaths = [] } = useQuery<any[]>({
    queryKey: ["/api/cms/paths"],
    enabled: isAIOpen,
  });

  const aiGenerateMutation = useMutation({
    mutationFn: async (data: { scope: string; productId?: string; pathId?: string }) => {
      return await apiRequest("POST", "/api/cms/badges/ai-generate", data);
    },
    onSuccess: (data: any) => {
      const badges = data.badges || [];
      setAIPreview(badges);
      setAISelected(new Set(badges.map((_: any, i: number) => i)));
      if (badges.length === 0) {
        toast({ title: "No badges generated", description: "AI returned no badge suggestions for this content.", variant: "destructive" });
      }
    },
    onError: (error: Error) => {
      toast({ title: "AI Generation Failed", description: error.message, variant: "destructive" });
    },
  });

  const aiImportMutation = useMutation({
    mutationFn: async (badges: any[]) => {
      return await apiRequest("POST", "/api/cms/badges/import", { badges });
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/badges"] });
      setIsAIOpen(false);
      setAIPreview([]);
      setAISelected(new Set());
      setAIScope("");
      setAIScopeId("");
      toast({ title: `Imported ${data.imported} AI-generated badge(s) successfully` });
    },
    onError: (error: Error) => {
      toast({ title: "Import failed", description: error.message, variant: "destructive" });
    },
  });

  const handleAIGenerate = () => {
    if (!aiScope || !aiScopeId) {
      toast({ title: "Select a scope", description: "Choose a product or learning path to generate badges for.", variant: "destructive" });
      return;
    }
    aiGenerateMutation.mutate({
      scope: aiScope,
      ...(aiScope === "product" ? { productId: aiScopeId } : { pathId: aiScopeId }),
    });
  };

  const handleAIImport = () => {
    const selected = aiPreview.filter((_, i) => aiSelected.has(i)).map(b => ({ ...b, source: "ai" }));
    if (selected.length === 0) {
      toast({ title: "No badges selected", variant: "destructive" });
      return;
    }
    aiImportMutation.mutate(selected);
  };

  const toggleAISelect = (index: number) => {
    setAISelected(prev => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const tierColors: Record<string, string> = {
    bronze: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
    silver: "bg-slate-100 text-slate-800 dark:bg-slate-800/50 dark:text-slate-300",
    gold: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
    platinum: "bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-300",
  };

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
      <div className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-page-title">Badges</h1>
          <p className="text-muted-foreground">Manage achievement badges</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
        <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleFileSelect}
          />
          <Link href="/cms/badges/analytics">
            <Button variant="outline">
              <BarChart3 className="h-4 w-4 mr-2" />
              Analytics
            </Button>
          </Link>
          <Button variant="outline" onClick={() => fileInputRef.current?.click()} data-testid="button-import-badge">
            <Upload className="h-4 w-4 mr-2" />
            Import JSON
          </Button>
          <Button variant="outline" onClick={() => setIsAIOpen(true)} data-testid="button-ai-generate">
            <Sparkles className="h-4 w-4 mr-2" />
            AI Generate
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
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search badges..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={filterCategory} onValueChange={setFilterCategory}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Category" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            <SelectItem value="domain_mastery">Domain Mastery</SelectItem>
            <SelectItem value="regulatory">Regulatory</SelectItem>
            <SelectItem value="advisory">Advisory</SelectItem>
            <SelectItem value="wealthtech">WealthTech</SelectItem>
            <SelectItem value="architecture">Architecture</SelectItem>
            <SelectItem value="operations">Operations</SelectItem>
            <SelectItem value="analytics">Analytics</SelectItem>
            <SelectItem value="security">Security</SelectItem>
            <SelectItem value="learning_path">Learning Path</SelectItem>
            <SelectItem value="legendary">Legendary</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterTier} onValueChange={setFilterTier}>
          <SelectTrigger className="w-[130px]"><SelectValue placeholder="Tier" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Tiers</SelectItem>
            <SelectItem value="bronze">Bronze</SelectItem>
            <SelectItem value="silver">Silver</SelectItem>
            <SelectItem value="gold">Gold</SelectItem>
            <SelectItem value="platinum">Platinum</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterSource} onValueChange={setFilterSource}>
          <SelectTrigger className="w-[130px]"><SelectValue placeholder="Source" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Sources</SelectItem>
            <SelectItem value="manual">Manual</SelectItem>
            <SelectItem value="ai">AI Generated</SelectItem>
            <SelectItem value="import">Imported</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterLinkedTo} onValueChange={setFilterLinkedTo}>
          <SelectTrigger className="w-[155px]"><SelectValue placeholder="Linked To" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="path">Learning Path</SelectItem>
            <SelectItem value="unit">Learning Unit</SelectItem>
            <SelectItem value="product">Product</SelectItem>
            <SelectItem value="assessment">Assessment</SelectItem>
            <SelectItem value="none">Unlinked</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-[130px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="published">Published</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {badges?.length === 0 ? (
        <Card className="p-12 text-center">
          <BadgeCheck className="h-12 w-12 mx-auto text-muted-foreground" />
          <h3 className="mt-4 text-lg font-medium">No badges yet</h3>
          <p className="text-muted-foreground mt-1">Create your first achievement badge.</p>
        </Card>
      ) : filteredBadges?.length === 0 ? (
        <Card className="p-12 text-center">
          <Filter className="h-12 w-12 mx-auto text-muted-foreground" />
          <h3 className="mt-4 text-lg font-medium">No badges match filters</h3>
          <p className="text-muted-foreground mt-1">Try adjusting your search or filter criteria.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredBadges?.map((badge: CMSBadge & { rules?: { ruleType: string; ruleParams: any }[] }) => {
            const linkedTo = getBadgeLinkedTo(badge);
            const badgeSource = badge.source;
            return (
            <Link key={badge.badgeId} href={`/cms/badges/${badge.badgeId}`}>
              <Card className="hover-elevate cursor-pointer h-full group transition-shadow" data-testid={`card-badge-${badge.badgeId}`}>
                <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-2">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className="flex-shrink-0 pt-0.5">
                      <BadgeCard
                        title={badge.title}
                        tier={badge.tier}
                        category={badge.category}
                        shape={badge.shape}
                        colors={badge.colors}
                        points={badge.points}
                        size="sm"
                        showLabel={false}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-sm font-semibold truncate">{badge.title}</CardTitle>
                      <CardDescription className="text-[11px] font-mono break-all leading-snug mt-0.5">{badge.badgeKey}</CardDescription>
                      <div className="flex flex-wrap items-center gap-1 mt-1.5">
                        {badge.tier && (
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${tierColors[badge.tier] || "bg-muted text-muted-foreground"}`}>
                            {badge.tier}
                          </span>
                        )}
                        {badge.category && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground font-medium">
                            {badge.category.replace(/_/g, " ")}
                          </span>
                        )}
                        {badge.points && badge.points > 0 && (
                          <span className="text-[10px] text-muted-foreground font-medium">{badge.points} XP</span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1 mt-1">
                        {linkedTo && (
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                            linkedTo === "Learning Path" ? "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300" :
                            linkedTo === "Learning Unit" ? "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300" :
                            linkedTo === "Product" ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300" :
                            "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300"
                          }`}>
                            {linkedTo === "Learning Path" ? "LP" : linkedTo === "Learning Unit" ? "LU" : linkedTo === "Product" ? "Product" : "Assessment"}
                          </span>
                        )}
                        {badgeSource === "ai" && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300 font-medium flex items-center gap-0.5">
                            <Sparkles className="h-2.5 w-2.5" /> AI
                          </span>
                        )}
                        {badge.status && (
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                            badge.status === "published" ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300" :
                            badge.status === "draft" ? "bg-gray-100 text-gray-600 dark:bg-gray-800/50 dark:text-gray-300" :
                            "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"
                          }`}>
                            {badge.status}
                          </span>
                        )}
                      </div>
                    </div>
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
          ); })}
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

      {/* AI Badge Generation Dialog */}
      <Dialog open={isAIOpen} onOpenChange={(open) => { setIsAIOpen(open); if (!open) { setAIPreview([]); setAISelected(new Set()); setAIScope(""); setAIScopeId(""); } }}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-amber-500" />
              AI Badge Generator
            </DialogTitle>
          </DialogHeader>

          {aiPreview.length === 0 ? (
            <div className="space-y-4 py-2">
              <p className="text-sm text-muted-foreground">
                Select a product academy or learning path to automatically generate professional BFSI competency badges with AI.
              </p>
              <div className="space-y-3">
                <div>
                  <Label>Scope</Label>
                  <Select value={aiScope} onValueChange={(v) => { setAIScope(v); setAIScopeId(""); }}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select scope..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="product">Product Academy</SelectItem>
                      <SelectItem value="path">Learning Path</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {aiScope === "product" && (
                  <div>
                    <Label>Product</Label>
                    <Select value={aiScopeId} onValueChange={setAIScopeId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select product..." />
                      </SelectTrigger>
                      <SelectContent>
                        {allProducts.map((p: any) => (
                          <SelectItem key={p.productId} value={p.productId}><span className="flex items-center gap-2"><Package className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{p.title}</span></SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                {aiScope === "path" && (
                  <div>
                    <Label>Learning Path</Label>
                    <Select value={aiScopeId} onValueChange={setAIScopeId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select learning path..." />
                      </SelectTrigger>
                      <SelectContent>
                        {allPaths.map((p: any) => (
                          <SelectItem key={p.pathId} value={p.pathId}><span className="flex items-center gap-2"><Route className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{p.title}</span></SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setIsAIOpen(false)}>Cancel</Button>
                <Button 
                  onClick={handleAIGenerate} 
                  disabled={!aiScope || !aiScopeId || aiGenerateMutation.isPending}
                >
                  {aiGenerateMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Generating with AI...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 mr-2" />
                      Generate Badges
                    </>
                  )}
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  {aiPreview.length} badge(s) generated — {aiSelected.size} selected
                </p>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setAISelected(new Set(aiPreview.map((_: any, i: number) => i)))}>
                    Select All
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setAISelected(new Set())}>
                    Deselect All
                  </Button>
                </div>
              </div>
              <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
                {aiPreview.map((b: any, i: number) => (
                  <div 
                    key={i} 
                    className={`rounded-lg border p-4 space-y-2 cursor-pointer transition-colors ${aiSelected.has(i) ? "border-primary bg-primary/5" : "opacity-60"}`}
                    onClick={() => toggleAISelect(i)}
                  >
                    <div className="flex items-start gap-3">
                      <Checkbox 
                        checked={aiSelected.has(i)} 
                        onCheckedChange={() => toggleAISelect(i)}
                        className="mt-1"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-semibold">{b.title}</p>
                          {b.tier && (
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${tierColors[b.tier] || ""}`}>
                              {b.tier}
                            </span>
                          )}
                          {b.category && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">
                              {b.category.replace(/_/g, " ")}
                            </span>
                          )}
                          {b.points > 0 && (
                            <span className="text-[10px] text-muted-foreground">{b.points} XP</span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{b.description}</p>
                        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                          {b.shape && (
                            <span className="text-[10px] text-muted-foreground">Shape: {b.shape}</span>
                          )}
                          {b.track && (
                            <span className="text-[10px] text-muted-foreground">Track: {b.track.replace(/_/g, " ")}</span>
                          )}
                          {b.colors && Array.isArray(b.colors) && (
                            <span className="flex items-center gap-1">
                              <span className="w-3 h-3 rounded-full inline-block border" style={{ backgroundColor: b.colors[0] }} />
                              <span className="w-3 h-3 rounded-full inline-block border" style={{ backgroundColor: b.colors[1] }} />
                            </span>
                          )}
                        </div>
                        {Array.isArray(b.rules) && b.rules.length > 0 && (
                          <div className="mt-1.5">
                            <p className="text-[10px] font-medium text-muted-foreground">Rules ({b.rules.length}):</p>
                            {b.rules.map((r: any, ri: number) => (
                              <p key={ri} className="text-[10px] text-muted-foreground pl-2">
                                • {r.ruleType}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex justify-between gap-2 pt-2">
                <Button variant="outline" onClick={() => { setAIPreview([]); setAISelected(new Set()); }}>
                  ← Back
                </Button>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setIsAIOpen(false)}>Cancel</Button>
                  <Button 
                    onClick={handleAIImport} 
                    disabled={aiSelected.size === 0 || aiImportMutation.isPending}
                  >
                    {aiImportMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Importing...
                      </>
                    ) : (
                      `Import ${aiSelected.size} Badge(s)`
                    )}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}
