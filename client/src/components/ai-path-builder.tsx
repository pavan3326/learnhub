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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sparkles,
  Target,
  Layers,
  Expand,
  Clock,
  AlertTriangle,
  CheckCircle2,
  GripVertical,
  Award,
  Loader2,
  ArrowRight,
} from "lucide-react";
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
  const [suggestion, setSuggestion] = useState<PathSuggestion | null>(null);
  const [clusterResult, setClusterResult] = useState<ClusterResult | null>(null);
  const [selectedClusterIndex, setSelectedClusterIndex] = useState<number | null>(null);

  // Mode 1: Goal-driven generation
  const goalMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/cms/ai/generate-path", {
        goal,
        maxDurationMins: maxDuration ? parseInt(maxDuration) : undefined,
        maxUnits: maxUnits ? parseInt(maxUnits) : undefined,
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
      return await apiRequest("POST", "/api/cms/ai/cluster-paths", {}) as ClusterResult;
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
        pathId: existingPathId,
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
      }) as { path: { pathId: string }; badge: { title: string } | null };
    },
    onSuccess: (data: { path: { pathId: string }; badge: { title: string } | null }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/paths"] });
      toast({
        title: "Learning path created!",
        description: data.badge ? `Badge "${data.badge.title}" also generated.` : "Navigate to path to review and publish.",
      });
      onOpenChange(false);
      resetState();
      navigate(`/cms/paths/${data.path.pathId}`);
    },
    onError: (error: Error) => {
      toast({ title: "Failed to create path", description: error.message, variant: "destructive" });
    },
  });

  const resetState = () => {
    setSuggestion(null);
    setClusterResult(null);
    setSelectedClusterIndex(null);
    setGoal("");
    setMaxDuration("");
    setMaxUnits("");
  };

  const isLoading = goalMutation.isPending || clusterMutation.isPending || extendMutation.isPending;
  const activeSuggestion = selectedClusterIndex !== null && clusterResult
    ? clusterResult.paths[selectedClusterIndex]
    : suggestion;

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) resetState(); onOpenChange(v); }}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            AI Learning Path Builder
          </DialogTitle>
          <DialogDescription>
            Describe a learning goal and let AI assemble the optimal learning path from your published content.
          </DialogDescription>
        </DialogHeader>

        {!activeSuggestion ? (
          // ─── Input Phase ────────────────────────────────
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="goal" className="gap-1"><Target className="h-3.5 w-3.5" /> Goal-Driven</TabsTrigger>
              <TabsTrigger value="cluster" className="gap-1"><Layers className="h-3.5 w-3.5" /> Auto-Cluster</TabsTrigger>
              <TabsTrigger value="extend" disabled={!existingPathId} className="gap-1"><Expand className="h-3.5 w-3.5" /> Extend Path</TabsTrigger>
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
              <div className="flex items-center gap-2">
                <Switch checked={generateBadge} onCheckedChange={setGenerateBadge} id="badge" />
                <Label htmlFor="badge" className="flex items-center gap-1">
                  <Award className="h-4 w-4" /> Auto-generate completion badge
                </Label>
              </div>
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
                <p className="text-sm text-muted-foreground">AI will analyze all your published content and identify natural learning path clusters based on topic overlap, skill progression, and difficulty levels.</p>
              </Card>
              <div className="flex items-center gap-2">
                <Switch checked={generateBadge} onCheckedChange={setGenerateBadge} id="badge-cluster" />
                <Label htmlFor="badge-cluster" className="flex items-center gap-1">
                  <Award className="h-4 w-4" /> Auto-generate completion badges
                </Label>
              </div>
              <Button
                className="w-full"
                onClick={() => clusterMutation.mutate()}
                disabled={isLoading}
              >
                {clusterMutation.isPending ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Analyzing content...</> : <><Layers className="h-4 w-4 mr-2" /> Discover Learning Paths</>}
              </Button>

              {/* Cluster results list */}
              {clusterResult && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold">{clusterResult.paths.length} learning paths identified</h3>
                  {clusterResult.paths.map((p, i) => (
                    <Card
                      key={i}
                      className="p-4 cursor-pointer hover:border-primary transition-colors"
                      onClick={() => { setSelectedClusterIndex(i); }}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="font-medium">{p.title}</h4>
                          <p className="text-sm text-muted-foreground mt-1">{p.description}</p>
                          <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                            <span>{p.units.length} units</span>
                            <span><Clock className="h-3 w-3 inline" /> {p.estimatedDurationMins}min</span>
                            <Badge variant="outline" className="text-xs">{p.difficultyProgression}</Badge>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                      </div>
                    </Card>
                  ))}

                  {clusterResult.crossPathDependencies.length > 0 && (
                    <Card className="p-3 bg-muted/50">
                      <h4 className="text-xs font-semibold mb-1">Cross-Path Dependencies</h4>
                      {clusterResult.crossPathDependencies.map((dep, i) => (
                        <p key={i} className="text-xs text-muted-foreground">
                          {dep.from} → {dep.to}: {dep.reason}
                        </p>
                      ))}
                    </Card>
                  )}
                </div>
              )}
            </TabsContent>

            <TabsContent value="extend" className="space-y-4 mt-4">
              <Card className="p-4">
                <p className="text-sm text-muted-foreground">AI will analyze the current path's topic and skill coverage, identify gaps, and suggest additional units from your published catalog to make it more complete.</p>
              </Card>
              <Button
                className="w-full"
                onClick={() => extendMutation.mutate()}
                disabled={!existingPathId || isLoading}
              >
                {extendMutation.isPending ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Analyzing path...</> : <><Expand className="h-4 w-4 mr-2" /> Suggest Extensions</>}
              </Button>
            </TabsContent>
          </Tabs>
        ) : (
          // ─── Review Phase ───────────────────────────────
          <PathReviewPanel
            suggestion={activeSuggestion}
            generateBadge={generateBadge}
            onGenerateBadgeChange={setGenerateBadge}
            onAccept={() => acceptMutation.mutate(activeSuggestion)}
            onBack={() => {
              if (selectedClusterIndex !== null) {
                setSelectedClusterIndex(null);
              } else {
                setSuggestion(null);
              }
            }}
            isAccepting={acceptMutation.isPending}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

// ─── Path Review Panel ─────────────────────────────────────────────────────

function PathReviewPanel({
  suggestion,
  generateBadge,
  onGenerateBadgeChange,
  onAccept,
  onBack,
  isAccepting,
}: {
  suggestion: PathSuggestion;
  generateBadge: boolean;
  onGenerateBadgeChange: (v: boolean) => void;
  onAccept: () => void;
  onBack: () => void;
  isAccepting: boolean;
}) {
  const relevanceColor = (score: number) => {
    if (score >= 80) return "text-green-600 bg-green-100 dark:bg-green-900/30";
    if (score >= 60) return "text-amber-600 bg-amber-100 dark:bg-amber-900/30";
    return "text-red-600 bg-red-100 dark:bg-red-900/30";
  };

  const difficultyBadge = (prog: string) => {
    const map: Record<string, string> = {
      "beginner-to-intermediate": "bg-blue-100 text-blue-800 dark:bg-blue-900/30",
      "beginner-to-advanced": "bg-purple-100 text-purple-800 dark:bg-purple-900/30",
      "intermediate-to-advanced": "bg-orange-100 text-orange-800 dark:bg-orange-900/30",
      "single-level": "bg-gray-100 text-gray-800 dark:bg-gray-900/30",
    };
    return map[prog] || "";
  };

  return (
    <div className="flex flex-col gap-4 flex-1 min-h-0">
      <ScrollArea className="flex-1 min-h-0">
        <div className="space-y-4 pr-3">
          {/* Header info */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">{suggestion.title}</h3>
              <Badge className={difficultyBadge(suggestion.difficultyProgression)}>
                {suggestion.difficultyProgression}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">{suggestion.description}</p>
            {suggestion.objective && (
              <p className="text-sm"><strong>Objective:</strong> {suggestion.objective}</p>
            )}
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {suggestion.estimatedDurationMins > 0 ? `~${Math.round(suggestion.estimatedDurationMins / 60 * 10) / 10}h` : "Duration TBD"}</span>
              <span>{suggestion.units.length} units</span>
              <span>{suggestion.skillsCovered.length} skills</span>
              <span>{suggestion.topicsCovered.length} topics</span>
            </div>
          </div>

          {/* Gaps warning */}
          {suggestion.gaps.length > 0 && (
            <Card className="p-3 border-amber-200 bg-amber-50 dark:bg-amber-900/10 dark:border-amber-800">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                <div>
                  <h4 className="text-sm font-medium text-amber-800 dark:text-amber-400">Knowledge Gaps Detected</h4>
                  {suggestion.gaps.map((gap, i) => (
                    <p key={i} className="text-xs text-amber-700 dark:text-amber-500 mt-1">
                      <strong>{gap.description}</strong> — {gap.suggestedAction}
                    </p>
                  ))}
                </div>
              </div>
            </Card>
          )}

          {/* Unit list */}
          <div className="space-y-2">
            {suggestion.units.map((unit, i) => (
              <div key={unit.unitId} className="flex items-start gap-3 p-3 rounded-lg border">
                <div className="flex flex-col items-center gap-1">
                  <span className="text-xs font-mono text-muted-foreground w-6 text-center">{i + 1}</span>
                  <GripVertical className="h-3.5 w-3.5 text-muted-foreground/50" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium truncate">{unit.title}</span>
                    <Badge variant="outline" className={`text-xs shrink-0 ${relevanceColor(unit.relevanceScore)}`}>
                      {unit.relevanceScore}%
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{unit.rationale}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Topics & Skills */}
          <div className="grid grid-cols-2 gap-3">
            {suggestion.topicsCovered.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold mb-1">Topics Covered</h4>
                <div className="flex flex-wrap gap-1">
                  {suggestion.topicsCovered.map(t => <Badge key={t} variant="secondary" className="text-xs">{t}</Badge>)}
                </div>
              </div>
            )}
            {suggestion.skillsCovered.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold mb-1">Skills Built</h4>
                <div className="flex flex-wrap gap-1">
                  {suggestion.skillsCovered.map(s => <Badge key={s} variant="outline" className="text-xs">{s}</Badge>)}
                </div>
              </div>
            )}
          </div>
        </div>
      </ScrollArea>

      {/* Actions — pinned at bottom */}
      <div className="flex items-center justify-between pt-2 border-t shrink-0">
        <Button variant="outline" onClick={onBack}>Back</Button>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Switch checked={generateBadge} onCheckedChange={onGenerateBadgeChange} id="badge-review" />
            <Label htmlFor="badge-review" className="text-sm flex items-center gap-1">
              <Award className="h-3.5 w-3.5" /> Badge
            </Label>
          </div>
          <Button onClick={onAccept} disabled={isAccepting}>
            {isAccepting ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Creating...</> : <><CheckCircle2 className="h-4 w-4 mr-2" /> Accept & Create Path</>}
          </Button>
        </div>
      </div>
    </div>
  );
}
