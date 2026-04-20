import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  Medal,
  Edit,
  Calendar,
  Plus,
  Trash2,
  CheckCircle,
  Target,
  BookOpen,
  GraduationCap,
  ImageIcon,
  Sparkles,
  Loader2,
  Palette,
} from "lucide-react";
import { StatusWorkflow } from "@/components/cms/status-workflow";
import { MediaPicker } from "@/components/cms/media-picker";
import { BadgeCard } from "@/components/badge-card";

interface CMSBadge {
  badgeId: string;
  badgeKey: string;
  title: string;
  description: string | null;
  iconAssetId: string | null;
  category: string | null;
  tier: string | null;
  track: string | null;
  points: number;
  shape: string | null;
  colors: string[] | null;
  isLegendary: boolean;
  isHidden: boolean;
  status: string;
  createdAt: string;
  updatedAt: string | null;
}

interface CMSBadgeRule {
  id: string;
  badgeId: string;
  ruleType: string;
  ruleParams: Record<string, any>;
}

const ruleTypeLabels: Record<string, { label: string; icon: any; description: string; requiresEntityId: boolean }> = {
  assessment_pass: { label: "Pass Assessment", icon: CheckCircle, description: "Learner must pass a specific assessment", requiresEntityId: true },
  unit_complete: { label: "Complete Unit", icon: BookOpen, description: "Learner must complete a specific unit", requiresEntityId: true },
  path_complete: { label: "Complete Path", icon: Target, description: "Learner must complete an entire learning path", requiresEntityId: true },
  product_complete: { label: "Complete Product", icon: GraduationCap, description: "Learner must complete all content in a product", requiresEntityId: true },
};

export default function CMSBadgeDetail() {
  const [, params] = useRoute("/cms/badges/:id");
  const badgeId = params?.id;
  const { toast } = useToast();
  const [isAddRuleOpen, setIsAddRuleOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const updateBadgeMutation = useMutation({
    mutationFn: async (data: Record<string, any>) => {
      return apiRequest("PUT", `/api/cms/badges/${badgeId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/badges", badgeId] });
      toast({ title: "Badge updated" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to update", description: error.message, variant: "destructive" });
    },
  });

  const handleIconChange = (value: { url: string; assetId?: string }) => {
    updateBadgeMutation.mutate({ iconAssetId: value.assetId || null });
  };
  const [newRuleType, setNewRuleType] = useState<string>("");
  const [newRuleEntityId, setNewRuleEntityId] = useState("");
  const [isAIEnhancing, setIsAIEnhancing] = useState(false);

  const categoryOptions = [
    { value: "domain_mastery", label: "Domain Mastery" },
    { value: "regulatory", label: "Regulatory" },
    { value: "advisory", label: "Advisory" },
    { value: "wealthtech", label: "WealthTech" },
    { value: "architecture", label: "Architecture" },
    { value: "operations", label: "Operations" },
    { value: "analytics", label: "Analytics" },
    { value: "security", label: "Security" },
    { value: "learning_path", label: "Learning Path" },
    { value: "legendary", label: "Legendary" },
  ];

  const tierOptions = [
    { value: "bronze", label: "Bronze (100 XP)" },
    { value: "silver", label: "Silver (250 XP)" },
    { value: "gold", label: "Gold (500 XP)" },
    { value: "platinum", label: "Platinum (1000 XP)" },
  ];

  const shapeOptions = [
    { value: "seal", label: "Seal — Certification" },
    { value: "shield", label: "Shield — Governance" },
    { value: "hexagon", label: "Hexagon — Technology" },
    { value: "column", label: "Column — Institutional" },
    { value: "ribbon", label: "Ribbon — Milestone" },
    { value: "circle", label: "Circle — Foundational" },
  ];

  const tierPoints: Record<string, number> = { bronze: 100, silver: 250, gold: 500, platinum: 1000 };

  const aiEnhanceMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/cms/badges/ai-enhance", {
        title: badge?.title,
        description: badge?.description,
        category: badge?.category,
        tier: badge?.tier,
      });
    },
    onSuccess: (data: any) => {
      if (data.title || data.category || data.tier) {
        const updates: Record<string, any> = {};
        if (data.title) updates.title = data.title;
        if (data.description) updates.description = data.description;
        if (data.category) updates.category = data.category;
        if (data.tier) updates.tier = data.tier;
        if (data.track) updates.track = data.track;
        if (data.shape) updates.shape = data.shape;
        if (data.colors) updates.colors = data.colors;
        if (data.points) updates.points = data.points;
        updateBadgeMutation.mutate(updates);
        toast({ title: "Badge enhanced with AI", description: "Metadata updated with AI suggestions" });
      }
    },
    onError: (error: Error) => {
      toast({ title: "AI Enhancement Failed", description: error.message, variant: "destructive" });
    },
  });

  const { data: badge, isLoading } = useQuery<CMSBadge>({
    queryKey: ["/api/cms/badges", badgeId],
    enabled: !!badgeId,
  });

  const { data: rules = [], isLoading: rulesLoading } = useQuery<CMSBadgeRule[]>({
    queryKey: ["/api/cms/badges", badgeId, "rules"],
    enabled: !!badgeId,
  });

  // Entity lists for rule picker
  const { data: allAssessments = [] } = useQuery<any[]>({
    queryKey: ["/api/cms/assessments"],
    enabled: newRuleType === "assessment_pass",
  });

  const { data: allUnits = [] } = useQuery<any[]>({
    queryKey: ["/api/cms/units"],
    enabled: newRuleType === "unit_complete",
  });

  const { data: allPaths = [] } = useQuery<any[]>({
    queryKey: ["/api/cms/paths"],
    enabled: newRuleType === "path_complete",
  });

  const { data: allProducts = [] } = useQuery<any[]>({
    queryKey: ["/api/cms/products"],
    enabled: newRuleType === "product_complete",
  });

  const getEntityOptions = () => {
    switch (newRuleType) {
      case "assessment_pass": return allAssessments.map((a: any) => ({ id: a.assessmentId, label: a.title }));
      case "unit_complete": return allUnits.map((u: any) => ({ id: u.unitId, label: u.title }));
      case "path_complete": return allPaths.map((p: any) => ({ id: p.pathId, label: p.title }));
      case "product_complete": return allProducts.map((p: any) => ({ id: p.productId, label: p.title }));
      default: return [];
    }
  };

  const addRuleMutation = useMutation({
    mutationFn: async (data: { ruleType: string; ruleParams: Record<string, any> }) => {
      return apiRequest("POST", `/api/cms/badges/${badgeId}/rules`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/badges", badgeId, "rules"] });
      setIsAddRuleOpen(false);
      setNewRuleType("");
      setNewRuleEntityId("");
      toast({ title: "Rule added", description: "Badge trigger rule has been added" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add rule", variant: "destructive" });
    },
  });

  const deleteRuleMutation = useMutation({
    mutationFn: async (ruleId: string) => {
      return apiRequest("DELETE", `/api/cms/badges/${badgeId}/rules/${ruleId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/badges", badgeId, "rules"] });
      toast({ title: "Rule removed", description: "Badge trigger rule has been removed" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to remove rule", variant: "destructive" });
    },
  });

  const handleAddRule = () => {
    if (!newRuleType) return;
    
    // All rule types require an entity ID
    if (!newRuleEntityId.trim()) {
      toast({ title: "Entity required", description: "Please select an entity for this rule.", variant: "destructive" });
      return;
    }
    
    const ruleParams: Record<string, any> = {};
    if (newRuleType === "assessment_pass" && newRuleEntityId) {
      ruleParams.assessmentId = newRuleEntityId;
    } else if (newRuleType === "unit_complete" && newRuleEntityId) {
      ruleParams.unitId = newRuleEntityId;
    } else if (newRuleType === "path_complete" && newRuleEntityId) {
      ruleParams.pathId = newRuleEntityId;
    } else if (newRuleType === "product_complete" && newRuleEntityId) {
      ruleParams.productId = newRuleEntityId;
    }
    
    addRuleMutation.mutate({ ruleType: newRuleType, ruleParams });
  };

  const getEntityIdLabel = () => {
    switch (newRuleType) {
      case "assessment_pass": return "Assessment ID";
      case "unit_complete": return "Unit ID";
      case "path_complete": return "Learning Path ID";
      case "product_complete": return "Product ID";
      default: return "Entity ID";
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!badge) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground">Badge not found</p>
        <Link href="/cms/badges">
          <Button variant="outline" className="mt-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Badges
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full" data-testid="cms-badge-detail">
      <div className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
      <div className="flex items-center flex-wrap gap-4">
        <Link href="/cms/badges">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <Medal className="h-6 w-6 text-purple-500" />
            <h1 className="text-2xl font-semibold" data-testid="text-badge-title">{badge.title}</h1>
            <StatusWorkflow 
              entityType="badges" 
              entityId={badgeId!} 
              currentStatus={badge.status}
              queryKey={["/api/cms/badges", badgeId]}
            />
          </div>
          <p className="text-muted-foreground">{badge.badgeKey}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" data-testid="button-edit" onClick={() => setIsEditOpen(true)}>
            <Edit className="h-4 w-4 mr-2" />
            Edit Badge
          </Button>
          <Button
            variant="secondary"
            onClick={() => aiEnhanceMutation.mutate()}
            disabled={aiEnhanceMutation.isPending}
          >
            {aiEnhanceMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
            AI Enhance
          </Button>
        </div>
      </div>

      {/* Edit Badge Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Badge</DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => {
            e.preventDefault();
            const formData = new FormData(e.currentTarget);
            const tier = formData.get("tier") as string;
            updateBadgeMutation.mutate({
              title: formData.get("title") as string,
              badgeKey: formData.get("badgeKey") as string,
              description: formData.get("description") as string || null,
              category: formData.get("category") as string || null,
              tier: tier || null,
              track: formData.get("track") as string || null,
              points: tier ? tierPoints[tier] : (parseInt(formData.get("points") as string) || null),
              shape: formData.get("shape") as string || null,
            }, { onSuccess: () => setIsEditOpen(false) });
          }} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
            <div className="space-y-2">
              <Label htmlFor="edit-title">Title</Label>
              <Input id="edit-title" name="title" defaultValue={badge.title} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-badgeKey">Badge Key</Label>
              <Input id="edit-badgeKey" name="badgeKey" defaultValue={badge.badgeKey} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea id="edit-description" name="description" defaultValue={badge.description || ""} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-category">Category</Label>
                <select id="edit-category" name="category" defaultValue={badge.category || ""} className="w-full rounded-md border p-2 text-sm bg-background">
                  <option value="">None</option>
                  {categoryOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-tier">Tier</Label>
                <select id="edit-tier" name="tier" defaultValue={badge.tier || ""} className="w-full rounded-md border p-2 text-sm bg-background">
                  <option value="">None</option>
                  {tierOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-shape">Shape</Label>
                <select id="edit-shape" name="shape" defaultValue={badge.shape || ""} className="w-full rounded-md border p-2 text-sm bg-background">
                  <option value="">None</option>
                  {shapeOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-points">Points (auto from tier)</Label>
                <Input id="edit-points" name="points" type="number" defaultValue={badge.points || ""} placeholder="Auto-set by tier" />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-track">Track / Domain</Label>
              <Input id="edit-track" name="track" defaultValue={badge.track || ""} placeholder="e.g. Mutual Fund Advisory" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={updateBadgeMutation.isPending}>
                {updateBadgeMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Card>
        <CardHeader>
          <CardTitle>Badge Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Badge Visual Preview */}
          <div className="flex justify-center py-4 bg-muted/30 rounded-lg">
            <BadgeCard
              title={badge.title}
              tier={badge.tier}
              category={badge.category}
              shape={badge.shape}
              colors={badge.colors}
              iconUrl={badge.iconAssetId ? undefined : undefined}
              points={badge.points}
              size="lg"
            />
          </div>
          {badge.description && (
            <div>
              <label className="text-sm font-medium">Description</label>
              <p className="text-muted-foreground">{badge.description}</p>
            </div>
          )}
          {(badge.category || badge.tier || badge.shape || badge.track) && (
            <div className="flex flex-wrap gap-2">
              {badge.category && (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary">
                  <Palette className="h-3 w-3" />
                  {categoryOptions.find(o => o.value === badge.category)?.label || badge.category}
                </span>
              )}
              {badge.tier && (
                <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                  badge.tier === "platinum" ? "bg-violet-100 text-violet-700 dark:bg-violet-900 dark:text-violet-300" :
                  badge.tier === "gold" ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300" :
                  badge.tier === "silver" ? "bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300" :
                  "bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300"
                }`}>
                  <Medal className="h-3 w-3" />
                  {badge.tier.charAt(0).toUpperCase() + badge.tier.slice(1)}
                  {badge.points ? ` · ${badge.points} XP` : ""}
                </span>
              )}
              {badge.shape && (
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-muted text-muted-foreground">
                  {shapeOptions.find(o => o.value === badge.shape)?.label || badge.shape}
                </span>
              )}
              {badge.track && (
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                  {badge.track}
                </span>
              )}
            </div>
          )}
          {badge.colors && badge.colors.length > 0 && (
            <div>
              <label className="text-sm font-medium">Colors</label>
              <div className="flex gap-2 mt-1">
                {badge.colors.map((color: string, idx: number) => (
                  <div key={idx} className="flex items-center gap-1">
                    <div className="w-5 h-5 rounded border" style={{ backgroundColor: color }} />
                    <span className="text-xs text-muted-foreground">{color}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Created
              </label>
              <p className="text-muted-foreground">{new Date(badge.createdAt).toLocaleDateString()}</p>
            </div>
            <div>
              <label className="text-sm font-medium">Updated</label>
              <p className="text-muted-foreground">
                {badge.updatedAt ? new Date(badge.updatedAt).toLocaleDateString() : "Never"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ImageIcon className="h-5 w-5" />
            Badge Icon
          </CardTitle>
        </CardHeader>
        <CardContent>
          <MediaPicker
            value={badge.iconAssetId ? { assetId: badge.iconAssetId, type: "asset" } : undefined}
            onChange={handleIconChange}
            accept={["image"]}
            placeholder="Upload badge icon image"
          />
          {badge.iconAssetId && (
            <p className="text-xs text-muted-foreground mt-2">Icon asset linked: {badge.iconAssetId.slice(0, 8)}...</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>Trigger Rules</CardTitle>
            <CardDescription>
              Rules that determine when this badge is awarded. All rules must be met (AND logic).
            </CardDescription>
          </div>
          <Button onClick={() => setIsAddRuleOpen(true)} data-testid="button-add-rule">
            <Plus className="h-4 w-4 mr-2" />
            Add Rule
          </Button>
        </CardHeader>
        <CardContent>
          {rulesLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : rules.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Medal className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No trigger rules configured yet</p>
              <p className="text-sm">Add rules to define how learners earn this badge</p>
            </div>
          ) : (
            <div className="space-y-3">
              {rules.map((rule) => {
                const ruleInfo = ruleTypeLabels[rule.ruleType] || { label: rule.ruleType, icon: CheckCircle, description: "" };
                const Icon = ruleInfo.icon;
                return (
                  <div 
                    key={rule.id} 
                    className="flex items-center gap-4 p-4 border rounded-lg"
                    data-testid={`rule-${rule.id}`}
                  >
                    <div className="h-10 w-10 rounded-full bg-purple-500/10 flex items-center justify-center">
                      <Icon className="h-5 w-5 text-purple-500" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{ruleInfo.label}</p>
                      <p className="text-sm text-muted-foreground">
                        {ruleInfo.description}
                        {Object.keys(rule.ruleParams).length > 0 && (
                          <span className="ml-2 text-xs">
                            (ID: {Object.values(rule.ruleParams)[0]})
                          </span>
                        )}
                      </p>
                    </div>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button 
                          variant="ghost" 
                          size="icon"
                          disabled={deleteRuleMutation.isPending}
                          data-testid={`button-delete-rule-${rule.id}`}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Rule</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to remove this trigger rule? Learners who haven't yet earned this badge may be affected.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction 
                            onClick={() => deleteRuleMutation.mutate(rule.id)}
                            className="bg-destructive text-destructive-foreground"
                          >
                            Delete Rule
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isAddRuleOpen} onOpenChange={setIsAddRuleOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Trigger Rule</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Rule Type</label>
              <Select value={newRuleType} onValueChange={setNewRuleType}>
                <SelectTrigger data-testid="select-rule-type">
                  <SelectValue placeholder="Select a rule type" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(ruleTypeLabels).map(([key, { label }]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {newRuleType && (
              <div>
                <label className="text-sm font-medium mb-2 block">
                  {getEntityIdLabel()} (Required)
                </label>
                <Select value={newRuleEntityId} onValueChange={setNewRuleEntityId}>
                  <SelectTrigger data-testid="select-entity-id">
                    <SelectValue placeholder={`Select ${getEntityIdLabel().toLowerCase()}`} />
                  </SelectTrigger>
                  <SelectContent>
                    {getEntityOptions().map((option: { id: string; label: string }) => (
                      <SelectItem key={option.id} value={option.id}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {getEntityOptions().length === 0 && (
                  <p className="text-xs text-muted-foreground mt-1">
                    No entities available. Create the required entity first.
                  </p>
                )}
              </div>
            )}
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button 
              onClick={handleAddRule}
              disabled={!newRuleType || addRuleMutation.isPending}
              data-testid="button-confirm-add-rule"
            >
              Add Rule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}
