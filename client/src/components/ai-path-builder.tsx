import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import {
  Sparkles,
  Target,
  Layers,
  Expand,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Award,
  Loader2,
  ArrowRight,
  ArrowLeft,
  BookOpen,
  Route,
  Tags,
  Hash,
  BarChart3,
  Eye,
  Medal,
  ClipboardCheck,
  Filter,
  ChevronDown,
  ChevronUp,
  Package,
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { useLocation } from "wouter";

interface PathUnit {
  unitId: string;
  title: string;
  relevanceScore: number;
  rationale: string;
  position: number;
}

interface PathSuggestion {
  title: string;
  pathKey: string;
  description: string;
  objective: string;
  estimatedDurationMins: number;
  difficultyProgression: string;
  units: PathUnit[];
  gaps: Array<{ description: string; suggestedAction: string }>;
  skillsCovered: string[];
  topicsCovered: string[];
}

interface ClusterResult {
  paths: PathSuggestion[];
  crossPathDependencies: Array<{ from: string; to: string; reason: string }>;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existingPathId?: string; // for Mode 3 extension
}

export function AIPathBuilder({ open, onOpenChange, existingPathId }: Props) {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState(existingPathId ? "extend" : "goal");
  const [goal, setGoal] = useState("");
  const [maxDuration, setMaxDuration] = useState("");
  const [maxUnits, setMaxUnits] = useState("");
  const [generateBadge, setGenerateBadge] = useState(true);
  const [generateCert, setGenerateCert] = useState(true);
  const [generateAssessment, setGenerateAssessment] = useState(true);
  const [suggestion, setSuggestion] = useState<PathSuggestion | null>(null);
  const [clusterResult, setClusterResult] = useState<ClusterResult | null>(null);
  const [selectedClusterIndex, setSelectedClusterIndex] = useState<number | null>(null);
  const [acceptedClusterPaths, setAcceptedClusterPaths] = useState<Set<number>>(new Set());
  const [acceptingClusterIndex, setAcceptingClusterIndex] = useState<number | null>(null);
  const [selectedExtendPathId, setSelectedExtendPathId] = useState("");
  const [scopeExpanded, setScopeExpanded] = useState(false);
  const [selectedProductIds, setSelectedProductIds] = useState<Set<string>>(new Set());

  // Fetch products for scope picker
  const { data: allProducts } = useQuery<Array<{ productId: string; title: string; status: string }>>({
    queryKey: ["/api/cms/products"],
    enabled: open,
  });

  // Fetch existing paths for Extend tab dropdown
  const { data: existingPaths } = useQuery<Array<{ pathId: string; title: string; status: string }>>({ 
    queryKey: ["/api/cms/paths"],
    enabled: open,
  });

  const effectiveExtendPathId = existingPathId || selectedExtendPathId;

  // Mode 1: Goal-driven generation
  const goalMutation = useMutation({
    mutationFn: async () => {
      const productIds = selectedProductIds.size > 0 ? Array.from(selectedProductIds) : undefined;
      return await apiRequest("POST", "/api/cms/ai/generate-path", {
        goal,
        maxDurationMins: maxDuration ? parseInt(maxDuration) : undefined,
        maxUnits: maxUnits ? parseInt(maxUnits) : undefined,
        productIds,
      }) as PathSuggestion;
    },
    onSuccess: (data: PathSuggestion) => {
      setSuggestion(data);
      toast({ title: "Learning path generated", description: `${data.units.length} units selected` });
    },
    onError: (error: Error) => {
      toast({ title: "Generation failed", description: error.message, variant: "destructive" });
    },
  });

  // Mode 2: Content clustering
  const clusterMutation = useMutation({
    mutationFn: async () => {
      const productIds = selectedProductIds.size > 0 ? Array.from(selectedProductIds) : undefined;
      return await apiRequest("POST", "/api/cms/ai/cluster-paths", {
        productIds,
      }) as ClusterResult;
    },
    onSuccess: (data: ClusterResult) => {
      setClusterResult(data);
      toast({ title: "Clusters identified", description: `${data.paths.length} learning paths suggested` });
    },
    onError: (error: Error) => {
      toast({ title: "Clustering failed", description: error.message, variant: "destructive" });
    },
  });

  // Mode 3: Extend existing path
  const extendMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/cms/ai/extend-path", {
        pathId: effectiveExtendPathId,
      }) as PathSuggestion;
    },
    onSuccess: (data: PathSuggestion) => {
      setSuggestion(data);
      toast({ title: "Extension suggestions ready", description: `${data.units.length} units in expanded path` });
    },
    onError: (error: Error) => {
      toast({ title: "Extension failed", description: error.message, variant: "destructive" });
    },
  });

  // Accept and save path
  const acceptMutation = useMutation({
    mutationFn: async (pathSuggestion: PathSuggestion) => {
      return await apiRequest("POST", "/api/cms/ai/accept-path", {
        suggestion: pathSuggestion,
        generateBadge,
        generateCert,
        generateAssessment,
      }) as { path: { pathId: string }; badge: { title: string } | null; certification: { title: string } | null; assessment: { title: string; questionsCreated: number } | null; _clusterIndex?: number };
    },
    onSuccess: (data: { path: { pathId: string }; badge: { title: string } | null; certification: { title: string } | null; assessment: { title: string; questionsCreated: number } | null; _clusterIndex?: number }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/paths"] });
      const extras = [
        data.badge && `Badge "${data.badge.title}"`,
        data.certification && `Cert "${data.certification.title}"`,
        data.assessment && `Assessment (${data.assessment.questionsCreated} questions)`,
      ].filter(Boolean).join(" + ");
      toast({
        title: "Learning path created!",
        description: extras ? `${extras} also generated.` : "Navigate to path to review and publish.",
      });

      // In cluster mode: track accepted path but stay open for remaining paths
      if (clusterResult && acceptingClusterIndex !== null) {
        setAcceptedClusterPaths(prev => new Set(prev).add(acceptingClusterIndex));
        setSelectedClusterIndex(null); // go back to cluster list
        setAcceptingClusterIndex(null);
      } else {
        onOpenChange(false);
        resetState();
        navigate(`/cms/paths/${data.path.pathId}`);
      }
    },
    onError: (error: Error) => {
      toast({ title: "Failed to create path", description: error.message, variant: "destructive" });
    },
  });

  const resetState = () => {
    setSuggestion(null);
    setClusterResult(null);
    setSelectedClusterIndex(null);
    setAcceptedClusterPaths(new Set());
    setSelectedExtendPathId("");
    setGoal("");
    setMaxDuration("");
    setMaxUnits("");
    setSelectedProductIds(new Set());
    setScopeExpanded(false);
  };

  const isLoading = goalMutation.isPending || clusterMutation.isPending || extendMutation.isPending;
  const activeSuggestion = selectedClusterIndex !== null && clusterResult
    ? clusterResult.paths[selectedClusterIndex]
    : suggestion;

  // Determine current phase
  const phase: "input" | "cluster-list" | "review" = activeSuggestion
    ? "review"
    : clusterResult
    ? "cluster-list"
    : "input";

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) resetState(); onOpenChange(v); }}>
      <DialogContent className="max-w-5xl max-h-[92vh] overflow-hidden flex flex-col p-0">
        <DialogHeader className="px-6 pt-6 pb-0">
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            AI Learning Path Builder
          </DialogTitle>
          <DialogDescription>
            Describe a learning goal and let AI assemble the optimal learning path from your published content.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-auto px-6 pb-6">
          {phase === "input" && (
            // ─── Input Phase ────────────────────────────────
            <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-4">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="goal" className="gap-1"><Target className="h-3.5 w-3.5" /> Goal-Driven</TabsTrigger>
                <TabsTrigger value="cluster" className="gap-1"><Layers className="h-3.5 w-3.5" /> Auto-Cluster</TabsTrigger>
                <TabsTrigger value="extend" className="gap-1"><Expand className="h-3.5 w-3.5" /> Extend Path</TabsTrigger>
              </TabsList>

              <TabsContent value="goal" className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="goal">Describe your learning goal</Label>
                  <Textarea
                    id="goal"
                    value={goal}
                    onChange={(e) => setGoal(e.target.value)}
                    placeholder="e.g., Create a path that takes a new relationship manager from zero to independently advising HNI clients on mutual fund portfolio construction, including regulatory compliance..."
                    rows={4}
                    className="resize-none"
                  />
                  <p className="text-xs text-muted-foreground">Be specific about target persona, competency level, and domain areas.</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="maxDuration">Max Duration (minutes)</Label>
                    <Input
                      id="maxDuration"
                      type="number"
                      value={maxDuration}
                      onChange={(e) => setMaxDuration(e.target.value)}
                      placeholder="e.g., 480"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="maxUnits">Max Units</Label>
                    <Input
                      id="maxUnits"
                      type="number"
                      value={maxUnits}
                      onChange={(e) => setMaxUnits(e.target.value)}
                      placeholder="e.g., 15"
                    />
                  </div>
                </div>

                {/* Content Scope Picker */}
                <div className="border rounded-lg">
                  <button
                    type="button"
                    className="flex items-center justify-between w-full p-3 text-sm font-medium hover:bg-muted/50 transition-colors"
                    onClick={() => setScopeExpanded(!scopeExpanded)}
                  >
                    <span className="flex items-center gap-2">
                      <Filter className="h-4 w-4 text-muted-foreground" />
                      Content Scope
                      {selectedProductIds.size > 0 && (
                        <Badge variant="secondary" className="text-xs">{selectedProductIds.size} product{selectedProductIds.size > 1 ? "s" : ""} selected</Badge>
                      )}
                      {selectedProductIds.size === 0 && (
                        <span className="text-muted-foreground font-normal">All content</span>
                      )}
                    </span>
                    {scopeExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                  {scopeExpanded && (
                    <div className="px-3 pb-3 space-y-2 border-t">
                      <p className="text-xs text-muted-foreground pt-2">Narrow the content catalog AI draws from. Leave all unchecked to use the full catalog.</p>
                      {(allProducts ?? []).filter((p: { status: string }) => p.status === "published").length === 0 ? (
                        <p className="text-xs text-muted-foreground italic">No published products found.</p>
                      ) : (
                        <div className="grid gap-1.5 max-h-40 overflow-auto">
                          {(allProducts ?? []).filter((p: { status: string }) => p.status === "published").map((product: { productId: string; title: string; status: string }) => (
                            <label key={product.productId} className="flex items-center gap-2 text-sm cursor-pointer hover:bg-muted/50 rounded px-2 py-1">
                              <Checkbox
                                checked={selectedProductIds.has(product.productId)}
                                onCheckedChange={(checked) => {
                                  setSelectedProductIds(prev => {
                                    const next = new Set(prev);
                                    if (checked) next.add(product.productId);
                                    else next.delete(product.productId);
                                    return next;
                                  });
                                }}
                              />
                              <Package className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                              {product.title}
                            </label>
                          ))}
                        </div>
                      )}
                      {selectedProductIds.size > 0 && (
                        <Button variant="ghost" size="sm" className="text-xs h-7" onClick={() => setSelectedProductIds(new Set())}>
                          Clear selection
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Switch checked={generateBadge} onCheckedChange={setGenerateBadge} id="badge" />
                  <Label htmlFor="badge" className="flex items-center gap-1">
                    <Award className="h-4 w-4" /> Auto-generate completion badge
                  </Label>              </div>
              <div className="flex items-center gap-2">
                <Switch checked={generateCert} onCheckedChange={setGenerateCert} id="cert" />
                <Label htmlFor="cert" className="flex items-center gap-1">
                  <Medal className="h-4 w-4" /> Auto-generate certification
                </Label>                </div>
              <div className="flex items-center gap-2">
                <Switch checked={generateAssessment} onCheckedChange={setGenerateAssessment} id="assessment" />
                <Label htmlFor="assessment" className="flex items-center gap-1">
                  <ClipboardCheck className="h-4 w-4" /> Auto-generate final assessment
                </Label>                </div>
                <Button
                  className="w-full"
                  onClick={() => goalMutation.mutate()}
                  disabled={goal.trim().length < 10 || isLoading}
                >
                  {goalMutation.isPending ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Generating...</> : <><Sparkles className="h-4 w-4 mr-2" /> Generate Learning Path</>}
                </Button>
              </TabsContent>

              <TabsContent value="cluster" className="space-y-4 mt-4">
                <Card className="p-4">
                  <p className="text-sm text-muted-foreground">AI will analyze your published content and identify natural learning path clusters based on topic overlap, skill progression, and difficulty levels.</p>
                </Card>

                {/* Content Scope Picker */}
                <div className="border rounded-lg">
                  <button
                    type="button"
                    className="flex items-center justify-between w-full p-3 text-sm font-medium hover:bg-muted/50 transition-colors"
                    onClick={() => setScopeExpanded(!scopeExpanded)}
                  >
                    <span className="flex items-center gap-2">
                      <Filter className="h-4 w-4 text-muted-foreground" />
                      Content Scope
                      {selectedProductIds.size > 0 && (
                        <Badge variant="secondary" className="text-xs">{selectedProductIds.size} product{selectedProductIds.size > 1 ? "s" : ""} selected</Badge>
                      )}
                      {selectedProductIds.size === 0 && (
                        <span className="text-muted-foreground font-normal">All content</span>
                      )}
                    </span>
                    {scopeExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                  {scopeExpanded && (
                    <div className="px-3 pb-3 space-y-2 border-t">
                      <p className="text-xs text-muted-foreground pt-2">Select products to narrow content scope. Leave all unchecked to use the full catalog.</p>
                      {(allProducts ?? []).filter((p: { status: string }) => p.status === "published").length === 0 ? (
                        <p className="text-xs text-muted-foreground italic">No published products found.</p>
                      ) : (
                        <div className="grid gap-1.5 max-h-40 overflow-auto">
                          {(allProducts ?? []).filter((p: { status: string }) => p.status === "published").map((product: { productId: string; title: string; status: string }) => (
                            <label key={product.productId} className="flex items-center gap-2 text-sm cursor-pointer hover:bg-muted/50 rounded px-2 py-1">
                              <Checkbox
                                checked={selectedProductIds.has(product.productId)}
                                onCheckedChange={(checked) => {
                                  setSelectedProductIds(prev => {
                                    const next = new Set(prev);
                                    if (checked) next.add(product.productId);
                                    else next.delete(product.productId);
                                    return next;
                                  });
                                }}
                              />
                              <Package className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                              {product.title}
                            </label>
                          ))}
                        </div>
                      )}
                      {selectedProductIds.size > 0 && (
                        <Button variant="ghost" size="sm" className="text-xs h-7" onClick={() => setSelectedProductIds(new Set())}>
                          Clear selection
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Switch checked={generateBadge} onCheckedChange={setGenerateBadge} id="badge-cluster" />
                  <Label htmlFor="badge-cluster" className="flex items-center gap-1">
                    <Award className="h-4 w-4" /> Auto-generate completion badges
                  </Label>              </div>
              <div className="flex items-center gap-2">
                <Switch checked={generateCert} onCheckedChange={setGenerateCert} id="cert-cluster" />
                <Label htmlFor="cert-cluster" className="flex items-center gap-1">
                  <Medal className="h-4 w-4" /> Auto-generate certifications
                </Label>                </div>
              <div className="flex items-center gap-2">
                <Switch checked={generateAssessment} onCheckedChange={setGenerateAssessment} id="assessment-cluster" />
                <Label htmlFor="assessment-cluster" className="flex items-center gap-1">
                  <ClipboardCheck className="h-4 w-4" /> Auto-generate assessments
                </Label>                </div>
                <Button
                  className="w-full"
                  onClick={() => clusterMutation.mutate()}
                  disabled={isLoading}
                >
                  {clusterMutation.isPending ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Analyzing content...</> : <><Layers className="h-4 w-4 mr-2" /> Discover Learning Paths</>}
                </Button>
              </TabsContent>

              <TabsContent value="extend" className="space-y-4 mt-4">
                <Card className="p-4">
                  <p className="text-sm text-muted-foreground">AI will analyze the selected path's topic and skill coverage, identify gaps, and suggest additional units from your published catalog to make it more complete.</p>
                </Card>
                {!existingPathId && (
                  <div className="space-y-2">
                    <Label>Select a learning path to extend</Label>
                    <Select value={selectedExtendPathId} onValueChange={setSelectedExtendPathId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose an existing learning path..." />
                      </SelectTrigger>
                      <SelectContent>
                        {(existingPaths ?? ([] as Array<{ pathId: string; title: string; status?: string }>)).map((p: { pathId: string; title: string; status?: string }) => (
                          <SelectItem key={p.pathId} value={p.pathId}>
                            <span className="flex items-center gap-2"><Route className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{p.title}</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <Button
                  className="w-full"
                  onClick={() => extendMutation.mutate()}
                  disabled={!effectiveExtendPathId || isLoading}
                >
                  {extendMutation.isPending ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Analyzing path...</> : <><Expand className="h-4 w-4 mr-2" /> Suggest Extensions</>}
                </Button>
              </TabsContent>
            </Tabs>
          )}

          {phase === "cluster-list" && clusterResult && (
            // ─── Cluster Results Phase ────────────────────
            <ClusterResultsPanel
              clusterResult={clusterResult}
              generateBadge={generateBadge}
              onGenerateBadgeChange={setGenerateBadge}
              generateCert={generateCert}
              onGenerateCertChange={setGenerateCert}
              generateAssessment={generateAssessment}
              onGenerateAssessmentChange={setGenerateAssessment}
              acceptedPaths={acceptedClusterPaths}
              onSelectPath={(index) => setSelectedClusterIndex(index)}
              onAcceptPath={(pathSuggestion, index) => {
                setAcceptingClusterIndex(index);
                acceptMutation.mutate(pathSuggestion);
              }}
              onBack={() => setClusterResult(null)}
              isAccepting={acceptMutation.isPending}
            />
          )}

          {phase === "review" && activeSuggestion && (
            // ─── Single Path Review Phase ─────────────────
            <PathReviewPanel
              suggestion={activeSuggestion}
              generateBadge={generateBadge}
              onGenerateBadgeChange={setGenerateBadge}
              generateCert={generateCert}
              onGenerateCertChange={setGenerateCert}
              generateAssessment={generateAssessment}
              onGenerateAssessmentChange={setGenerateAssessment}
              onAccept={() => {
                if (selectedClusterIndex !== null) {
                  setAcceptingClusterIndex(selectedClusterIndex);
                }
                acceptMutation.mutate(activeSuggestion);
              }}
              onBack={() => {
                if (selectedClusterIndex !== null) {
                  setSelectedClusterIndex(null);
                } else {
                  setSuggestion(null);
                }
              }}
              isAccepting={acceptMutation.isPending}
              backLabel={selectedClusterIndex !== null ? "Back to All Paths" : "Back"}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Cluster Results Panel (Studio-Import-inspired layout) ─────────────────

function ClusterResultsPanel({
  clusterResult,
  generateBadge,
  onGenerateBadgeChange,
  generateCert,
  onGenerateCertChange,
  generateAssessment,
  onGenerateAssessmentChange,
  acceptedPaths,
  onSelectPath,
  onAcceptPath,
  onBack,
  isAccepting,
}: {
  clusterResult: ClusterResult;
  generateBadge: boolean;
  onGenerateBadgeChange: (v: boolean) => void;
  generateCert: boolean;
  onGenerateCertChange: (v: boolean) => void;
  generateAssessment: boolean;
  onGenerateAssessmentChange: (v: boolean) => void;
  acceptedPaths: Set<number>;
  onSelectPath: (index: number) => void;
  onAcceptPath: (path: PathSuggestion, index: number) => void;
  onBack: () => void;
  isAccepting: boolean;
}) {
  const totalUnits = clusterResult.paths.reduce((sum, p) => sum + p.units.length, 0);
  const totalDuration = clusterResult.paths.reduce((sum, p) => sum + p.estimatedDurationMins, 0);
  const allSkills = new Set(clusterResult.paths.flatMap(p => p.skillsCovered));
  const allTopics = new Set(clusterResult.paths.flatMap(p => p.topicsCovered));

  return (
    <div className="space-y-5 mt-4">
      {/* Summary stat cards */}
      <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
        {[
          { label: "Learning Paths", count: clusterResult.paths.length, icon: Layers, color: "text-blue-600" },
          { label: "Total Units", count: totalUnits, icon: BookOpen, color: "text-green-600" },
          { label: "Total Duration", count: `${Math.round(totalDuration / 60 * 10) / 10}h`, icon: Clock, color: "text-purple-600" },
          { label: "Skills Covered", count: allSkills.size, icon: BarChart3, color: "text-orange-600" },
        ].map(({ label, count, icon: Icon, color }) => (
          <div key={label} className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg border">
            <Icon className={`h-5 w-5 ${color} shrink-0`} />
            <div>
              <p className="text-lg font-bold">{count}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Badge, Cert & Assessment toggles */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <Switch checked={generateBadge} onCheckedChange={onGenerateBadgeChange} id="badge-cluster-review" />
          <Label htmlFor="badge-cluster-review" className="flex items-center gap-1 text-sm">
            <Award className="h-4 w-4" /> Auto-generate badges
          </Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch checked={generateCert} onCheckedChange={onGenerateCertChange} id="cert-cluster-review" />
          <Label htmlFor="cert-cluster-review" className="flex items-center gap-1 text-sm">
            <Medal className="h-4 w-4" /> Auto-generate certification
          </Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch checked={generateAssessment} onCheckedChange={onGenerateAssessmentChange} id="assessment-cluster-review" />
          <Label htmlFor="assessment-cluster-review" className="flex items-center gap-1 text-sm">
            <ClipboardCheck className="h-4 w-4" /> Auto-generate assessment
          </Label>
        </div>
      </div>

      {/* Path cards with full details */}
      <Accordion type="multiple" defaultValue={clusterResult.paths.map((_, i) => `path-${i}`)} className="space-y-3">
        {clusterResult.paths.map((path, index) => {
          const avgRelevance = path.units.length > 0
            ? Math.round(path.units.reduce((s, u) => s + u.relevanceScore, 0) / path.units.length)
            : 0;

          return (
            <AccordionItem key={index} value={`path-${index}`} className="border rounded-lg">
              <AccordionTrigger className="px-4 hover:no-underline">
                <div className="flex items-center gap-3 flex-1 min-w-0 text-left">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary text-sm font-bold shrink-0">
                    {index + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-sm truncate">{path.title}</h4>
                    <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><BookOpen className="h-3 w-3" /> {path.units.length} units</span>
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {path.estimatedDurationMins}min</span>
                      <Badge variant="outline" className="text-[10px] py-0 h-4">{path.difficultyProgression}</Badge>
                      {path.gaps.length > 0 && (
                        <span className="flex items-center gap-0.5 text-amber-600"><AlertTriangle className="h-3 w-3" /> {path.gaps.length} gap{path.gaps.length > 1 ? "s" : ""}</span>
                      )}
                    </div>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-4 pb-4">
                <div className="space-y-4">
                  {/* Description and Objective */}
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">{path.description}</p>
                    {path.objective && (
                      <p className="text-sm"><span className="font-medium">Objective:</span> {path.objective}</p>
                    )}
                  </div>

                  {/* Mini stat row */}
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <Badge variant="secondary" className="gap-1"><Clock className="h-3 w-3" /> {path.estimatedDurationMins > 60 ? `${(path.estimatedDurationMins / 60).toFixed(1)}h` : `${path.estimatedDurationMins}min`}</Badge>
                    <Badge variant="secondary" className="gap-1"><BarChart3 className="h-3 w-3" /> Avg relevance: {avgRelevance}%</Badge>
                    <Badge variant="secondary" className="gap-1"><Tags className="h-3 w-3" /> {path.skillsCovered.length} skills</Badge>
                    <Badge variant="secondary" className="gap-1"><Hash className="h-3 w-3" /> {path.topicsCovered.length} topics</Badge>
                  </div>

                  {/* Units table */}
                  <div>
                    <h5 className="text-xs font-semibold mb-2 uppercase tracking-wider text-muted-foreground">Units Sequence</h5>
                    <div className="border rounded-lg overflow-hidden">
                      <div className="grid grid-cols-[2rem_1fr_4rem] gap-2 px-3 py-1.5 bg-muted/50 text-xs font-medium text-muted-foreground border-b">
                        <span>#</span>
                        <span>Unit Title & Rationale</span>
                        <span className="text-right">Score</span>
                      </div>
                      <div className="max-h-[240px] overflow-y-auto divide-y">
                        {path.units.map((unit, ui) => (
                          <div key={unit.unitId} className="grid grid-cols-[2rem_1fr_4rem] gap-2 px-3 py-2 hover:bg-muted/30 items-start">
                            <span className="text-xs font-mono text-muted-foreground pt-0.5">{ui + 1}</span>
                            <div className="min-w-0">
                              <p className="text-sm font-medium leading-tight">{unit.title}</p>
                              <p className="text-xs text-muted-foreground mt-0.5 leading-snug">{unit.rationale}</p>
                            </div>
                            <div className="text-right">
                              <Badge variant="outline" className={`text-xs ${relevanceColor(unit.relevanceScore)}`}>
                                {unit.relevanceScore}%
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Gaps */}
                  {path.gaps.length > 0 && (
                    <div className="p-3 rounded-lg border-amber-200 bg-amber-50 dark:bg-amber-900/10 dark:border-amber-800 border">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                        <div>
                          <h5 className="text-xs font-semibold text-amber-800 dark:text-amber-400">Knowledge Gaps</h5>
                          {path.gaps.map((gap, gi) => (
                            <p key={gi} className="text-xs text-amber-700 dark:text-amber-500 mt-1">
                              <strong>{gap.description}</strong> — {gap.suggestedAction}
                            </p>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Topics and Skills */}
                  <div className="grid grid-cols-2 gap-3">
                    {path.topicsCovered.length > 0 && (
                      <div>
                        <h5 className="text-xs font-semibold mb-1.5 uppercase tracking-wider text-muted-foreground">Topics</h5>
                        <div className="flex flex-wrap gap-1">
                          {path.topicsCovered.map(t => <Badge key={t} variant="secondary" className="text-xs">{t}</Badge>)}
                        </div>
                      </div>
                    )}
                    {path.skillsCovered.length > 0 && (
                      <div>
                        <h5 className="text-xs font-semibold mb-1.5 uppercase tracking-wider text-muted-foreground">Skills</h5>
                        <div className="flex flex-wrap gap-1">
                          {path.skillsCovered.map(s => <Badge key={s} variant="outline" className="text-xs">{s}</Badge>)}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Action buttons for this path */}
                  <div className="flex items-center justify-end gap-2 pt-1">
                    {acceptedPaths.has(index) ? (
                      <Badge variant="secondary" className="text-green-700 bg-green-100 dark:bg-green-900/30 gap-1 py-1.5 px-3">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Created
                      </Badge>
                    ) : (
                      <>
                        <Button variant="outline" size="sm" onClick={() => onSelectPath(index)}>
                          <Eye className="h-3.5 w-3.5 mr-1" /> Full Review
                        </Button>
                        <Button size="sm" onClick={() => onAcceptPath(path, index)} disabled={isAccepting}>
                          {isAccepting ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <CheckCircle2 className="h-3.5 w-3.5 mr-1" />}
                          Accept & Create
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>

      {/* Cross-path dependencies */}
      {clusterResult.crossPathDependencies.length > 0 && (
        <Card className="bg-muted/30">
          <CardContent className="pt-4">
            <h4 className="text-xs font-semibold mb-2 uppercase tracking-wider text-muted-foreground">Cross-Path Dependencies</h4>
            <div className="space-y-1">
              {clusterResult.crossPathDependencies.map((dep, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <Badge variant="outline" className="text-xs">{dep.from}</Badge>
                  <ArrowRight className="h-3 w-3 text-muted-foreground" />
                  <Badge variant="outline" className="text-xs">{dep.to}</Badge>
                  <span className="text-xs text-muted-foreground">— {dep.reason}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Bottom actions */}
      <div className="flex items-center justify-between pt-2 border-t">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </Button>
      </div>
    </div>
  );
}

// ─── Path Review Panel (full detail view for single path) ──────────────────

function PathReviewPanel({
  suggestion,
  generateBadge,
  onGenerateBadgeChange,
  generateCert,
  onGenerateCertChange,
  generateAssessment,
  onGenerateAssessmentChange,
  onAccept,
  onBack,
  isAccepting,
  backLabel = "Back",
}: {
  suggestion: PathSuggestion;
  generateBadge: boolean;
  onGenerateBadgeChange: (v: boolean) => void;
  generateCert: boolean;
  onGenerateCertChange: (v: boolean) => void;
  generateAssessment: boolean;
  onGenerateAssessmentChange: (v: boolean) => void;
  onAccept: () => void;
  onBack: () => void;
  isAccepting: boolean;
  backLabel?: string;
}) {
  const avgRelevance = suggestion.units.length > 0
    ? Math.round(suggestion.units.reduce((s, u) => s + u.relevanceScore, 0) / suggestion.units.length)
    : 0;

  return (
    <div className="space-y-5 mt-4">
      {/* Path header card */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1 flex-1 min-w-0">
              <CardTitle className="text-xl">{suggestion.title}</CardTitle>
              <CardDescription className="text-sm">{suggestion.description}</CardDescription>
              {suggestion.objective && (
                <p className="text-sm pt-1"><span className="font-medium">Objective:</span> {suggestion.objective}</p>
              )}
            </div>
            <Badge className={`shrink-0 ${difficultyBadge(suggestion.difficultyProgression)}`}>
              {suggestion.difficultyProgression}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
            {[
              { label: "Units", count: suggestion.units.length, icon: BookOpen, color: "text-blue-600" },
              { label: "Duration", count: suggestion.estimatedDurationMins > 60 ? `${(suggestion.estimatedDurationMins / 60).toFixed(1)}h` : `${suggestion.estimatedDurationMins}min`, icon: Clock, color: "text-green-600" },
              { label: "Avg Relevance", count: `${avgRelevance}%`, icon: BarChart3, color: "text-purple-600" },
              { label: "Skills + Topics", count: `${suggestion.skillsCovered.length} + ${suggestion.topicsCovered.length}`, icon: Tags, color: "text-orange-600" },
            ].map(({ label, count, icon: Icon, color }) => (
              <div key={label} className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                <Icon className={`h-5 w-5 ${color} shrink-0`} />
                <div>
                  <p className="text-lg font-bold">{count}</p>
                  <p className="text-xs text-muted-foreground">{label}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Gaps warning */}
      {suggestion.gaps.length > 0 && (
        <Card className="border-amber-200 bg-amber-50 dark:bg-amber-900/10 dark:border-amber-800">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
              <div className="space-y-1">
                <h4 className="text-sm font-semibold text-amber-800 dark:text-amber-400">Knowledge Gaps Detected</h4>
                {suggestion.gaps.map((gap, i) => (
                  <p key={i} className="text-sm text-amber-700 dark:text-amber-500">
                    <strong>{gap.description}</strong> — {gap.suggestedAction}
                  </p>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Expandable sections */}
      <Accordion type="multiple" defaultValue={["units", "taxonomy"]} className="space-y-2">
        {/* Units sequence */}
        <AccordionItem value="units" className="border rounded-lg px-4">
          <AccordionTrigger className="hover:no-underline">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4" />
              <span className="font-medium">Learning Units — {suggestion.units.length} units in sequence</span>
            </div>
          </AccordionTrigger>
          <AccordionContent>
            <div className="border rounded-lg overflow-hidden">
              <div className="grid grid-cols-[2.5rem_1fr_4.5rem] gap-2 px-3 py-2 bg-muted/50 text-xs font-medium text-muted-foreground border-b">
                <span>Step</span>
                <span>Unit Title & Rationale</span>
                <span className="text-right">Relevance</span>
              </div>
              <div className="divide-y">
                {suggestion.units.map((unit, i) => (
                  <div key={unit.unitId} className="grid grid-cols-[2.5rem_1fr_4.5rem] gap-2 px-3 py-2.5 hover:bg-muted/30 items-start">
                    <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold">
                      {i + 1}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium leading-tight">{unit.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{unit.rationale}</p>
                    </div>
                    <div className="text-right">
                      <Badge variant="outline" className={`text-xs ${relevanceColor(unit.relevanceScore)}`}>
                        {unit.relevanceScore}%
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Skills & Topics */}
        <AccordionItem value="taxonomy" className="border rounded-lg px-4">
          <AccordionTrigger className="hover:no-underline">
            <div className="flex items-center gap-2">
              <Tags className="h-4 w-4" />
              <span className="font-medium">
                Taxonomy — {suggestion.skillsCovered.length} skills, {suggestion.topicsCovered.length} topics
              </span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-3">
            {suggestion.topicsCovered.length > 0 && (
              <div>
                <p className="text-sm font-medium mb-2">Topics Covered</p>
                <div className="flex flex-wrap gap-1.5">
                  {suggestion.topicsCovered.map(t => <Badge key={t} variant="secondary" className="text-xs">{t}</Badge>)}
                </div>
              </div>
            )}
            {suggestion.skillsCovered.length > 0 && (
              <div>
                <p className="text-sm font-medium mb-2">Skills Built</p>
                <div className="flex flex-wrap gap-1.5">
                  {suggestion.skillsCovered.map(s => <Badge key={s} variant="outline" className="text-xs">{s}</Badge>)}
                </div>
              </div>
            )}
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      {/* Actions — pinned at bottom */}
      <div className="flex items-center justify-between pt-3 border-t">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-1" /> {backLabel}
        </Button>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Switch checked={generateBadge} onCheckedChange={onGenerateBadgeChange} id="badge-review" />
            <Label htmlFor="badge-review" className="text-sm flex items-center gap-1">
              <Award className="h-3.5 w-3.5" /> Badge
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <Switch checked={generateCert} onCheckedChange={onGenerateCertChange} id="cert-review" />
            <Label htmlFor="cert-review" className="text-sm flex items-center gap-1">
              <Medal className="h-3.5 w-3.5" /> Cert
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <Switch checked={generateAssessment} onCheckedChange={onGenerateAssessmentChange} id="assessment-review" />
            <Label htmlFor="assessment-review" className="text-sm flex items-center gap-1">
              <ClipboardCheck className="h-3.5 w-3.5" /> Quiz
            </Label>
          </div>
          <Button size="lg" onClick={onAccept} disabled={isAccepting}>
            {isAccepting ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Creating...</> : <><CheckCircle2 className="h-4 w-4 mr-2" /> Accept & Create Path</>}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Shared Helpers ────────────────────────────────────────────────────────

function relevanceColor(score: number) {
  if (score >= 80) return "text-green-600 bg-green-100 dark:bg-green-900/30";
  if (score >= 60) return "text-amber-600 bg-amber-100 dark:bg-amber-900/30";
  return "text-red-600 bg-red-100 dark:bg-red-900/30";
}

function difficultyBadge(prog: string) {
  const map: Record<string, string> = {
    "beginner-to-intermediate": "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
    "beginner-to-advanced": "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
    "intermediate-to-advanced": "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
    "single-level": "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300",
  };
  return map[prog] || "";
}
