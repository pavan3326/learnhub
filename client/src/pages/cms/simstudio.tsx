import { useState, useRef, useCallback, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { MediaPicker } from "@/components/cms/media-picker";
import { 
  Plus, 
  Edit, 
  Trash2, 
  Play, 
  Settings, 
  Image as ImageIcon, 
  MousePointer, 
  Move, 
  Target,
  Layers,
  Save,
  ArrowLeft,
  ArrowRight,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  CheckCircle,
  XCircle,
  HelpCircle,
  GripVertical,
  Copy,
  MoreVertical,
  Link,
  Unlink,
  BookOpen,
  ClipboardCheck,
  GripHorizontal,
  Square,
  Volume2,
  VolumeX,
  Wand2,
  Loader2,
  Headphones,
  ExternalLink,
  Lightbulb,
  AlertTriangle,
  Maximize2,
  Minimize2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  FileText,
  PanelRightClose,
  PanelRight,
} from "lucide-react";
import type { Simulation, SimulationStep, SimulationHotspot, CMSLearningUnit, SimulationUnitLink } from "@shared/schema";

type SimulationWithSteps = Simulation & {
  steps: (SimulationStep & { hotspots: SimulationHotspot[] })[];
  totalSteps: number;
};

// ─── AI Generate from SCORM Dialog ──────────────────────────────────────────

interface ScormPackageOrAsset {
  packageId: string;
  assetId?: string;
  title?: string | null;
  description?: string | null;
  scormVersion?: string | null;
  totalSlides?: number | null;
  status?: string;
  createdAt?: string | null;
  _isAsset?: boolean;
}

function AIGenerateDialog({ open, onClose, onGenerated }: { 
  open: boolean; 
  onClose: () => void;
  onGenerated: (simulationId: string) => void;
}) {
  const { toast } = useToast();
  const [step, setStep] = useState<"select-package" | "select-images" | "generating">("select-package");
  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(null);
  const [resolvedPackageId, setResolvedPackageId] = useState<string | null>(null);
  const [availableImages, setAvailableImages] = useState<string[]>([]);
  const [selectedImages, setSelectedImages] = useState<Set<string>>(new Set());
  const [packageTitle, setPackageTitle] = useState("");

  const { data: scormPackages = [] } = useQuery<ScormPackageOrAsset[]>({
    queryKey: ["/api/scorm-packages"],
    enabled: open,
  });

  const loadSlidesMutation = useMutation({
    mutationFn: async (packageId: string) => {
      return await apiRequest("GET", `/api/scorm-packages/${encodeURIComponent(packageId)}/slides`) as { images: string[]; title: string; description: string; packageId: string };
    },
    onSuccess: (data: { images: string[]; title: string; description: string; packageId: string }) => {
      setAvailableImages(data.images);
      setPackageTitle(data.title);
      setSelectedImages(new Set(data.images));
      setResolvedPackageId(data.packageId);
      setStep("select-images");
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error?.message || "Failed to load SCORM slides.", variant: "destructive" });
    },
  });

  const generateMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/simulations/generate-from-scorm", {
        packageId: resolvedPackageId || selectedPackageId,
        selectedImages: Array.from(selectedImages),
      }) as { simulationId: string };
    },
    onSuccess: (data: { simulationId: string }) => {
      toast({ title: "Success!", description: "AI simulation generated. Opening editor..." });
      onGenerated(data.simulationId);
      handleReset();
    },
    onError: (error: any) => {
      const msg = error?.message || "AI generation failed. Please try again.";
      let description = msg;
      try {
        const jsonMatch = msg.match(/\d+:\s*(\{.*\})/);
        if (jsonMatch) description = JSON.parse(jsonMatch[1]).error || msg;
      } catch { /* ignore parse error */ }
      toast({ title: "Error", description, variant: "destructive" });
      setStep("select-images");
    },
  });

  const handleSelectPackage = (packageId: string) => {
    setSelectedPackageId(packageId);
    loadSlidesMutation.mutate(packageId);
  };

  const toggleImage = (img: string) => {
    setSelectedImages(prev => {
      const next = new Set(prev);
      if (next.has(img)) next.delete(img);
      else next.add(img);
      return next;
    });
  };

  const handleGenerate = () => {
    setStep("generating");
    generateMutation.mutate();
  };

  const handleReset = () => {
    setStep("select-package");
    setSelectedPackageId(null);
    setResolvedPackageId(null);
    setAvailableImages([]);
    setSelectedImages(new Set());
    setPackageTitle("");
  };

  return (
    <DialogContent className="max-w-2xl max-h-[80vh] overflow-auto">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Wand2 className="h-5 w-5 text-purple-500" />
          AI Generate Simulation from SCORM
        </DialogTitle>
      </DialogHeader>

      {step === "select-package" && (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Select a SCORM package. The AI will analyze its content and generate an interactive simulation.
          </p>
          {scormPackages.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>No SCORM packages found.</p>
              <p className="text-xs mt-1">Upload a SCORM ZIP in the Asset Library first.</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[400px] overflow-auto">
              {scormPackages.map((pkg: ScormPackageOrAsset) => (
                <div
                  key={pkg.packageId}
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                  onClick={() => handleSelectPackage(pkg.packageId)}
                >
                  <div className="flex items-center gap-2">
                    <div>
                      <p className="font-medium">{pkg.title || "Untitled Package"}</p>
                      <p className="text-xs text-muted-foreground">
                        {pkg._isAsset ? "Media Library" : `SCORM ${pkg.scormVersion || ""}`}
                        {pkg.totalSlides ? ` • ${pkg.totalSlides} slides` : ""}
                      </p>
                    </div>
                    {(pkg as any)._isAsset && (
                      <Badge variant="outline" className="text-[10px] h-5">Unprocessed</Badge>
                    )}
                  </div>
                  {loadSlidesMutation.isPending && selectedPackageId === pkg.packageId ? (
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                  ) : (
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {step === "select-images" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">{packageTitle}</p>
              <p className="text-sm text-muted-foreground">
                Select slides for simulation steps ({selectedImages.size}/{availableImages.length})
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={handleReset}>
              <ArrowLeft className="h-4 w-4 mr-1" /> Back
            </Button>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setSelectedImages(new Set(availableImages))}>Select All</Button>
            <Button variant="outline" size="sm" onClick={() => setSelectedImages(new Set())}>Deselect All</Button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[350px] overflow-auto">
            {availableImages.map((img) => {
              const isSelected = selectedImages.has(img);
              const imageUrl = resolvedPackageId ? `/api/scorm-content/${resolvedPackageId}/${img}` : "";
              return (
                <div
                  key={img}
                  className={`relative border-2 rounded-lg overflow-hidden cursor-pointer transition-all ${
                    isSelected ? "border-primary ring-2 ring-primary/20" : "border-muted hover:border-muted-foreground/30"
                  }`}
                  onClick={() => toggleImage(img)}
                >
                  <img src={imageUrl} alt={img} className="w-full h-24 object-cover" loading="lazy" />
                  {isSelected && (
                    <div className="absolute top-1 right-1 bg-primary text-primary-foreground rounded-full p-0.5">
                      <CheckCircle className="h-3 w-3" />
                    </div>
                  )}
                  <p className="text-[10px] text-muted-foreground p-1 truncate">{img.split("/").pop()}</p>
                </div>
              );
            })}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={handleGenerate} disabled={selectedImages.size === 0} className="bg-purple-600 hover:bg-purple-700">
              <Wand2 className="h-4 w-4 mr-2" />
              Generate ({selectedImages.size} slides)
            </Button>
          </DialogFooter>
        </div>
      )}

      {step === "generating" && (
        <div className="text-center py-12 space-y-4">
          <Loader2 className="h-12 w-12 animate-spin mx-auto text-purple-500" />
          <div>
            <p className="font-medium text-lg">AI is generating your simulation...</p>
            <p className="text-sm text-muted-foreground mt-1">Analyzing content, placing hotspots, creating voice-over scripts.<br />This may take 15-30 seconds.</p>
          </div>
        </div>
      )}
    </DialogContent>
  );
}

// ─── Link to Unit Dialog ────────────────────────────────────────────────────

function LinkToUnitDialog({ simulation, onClose }: { simulation: Simulation; onClose: () => void }) {
  const { toast } = useToast();
  const [selectedUnitId, setSelectedUnitId] = useState<string>("");
  const [isAssessment, setIsAssessment] = useState(false);
  const [isMandatory, setIsMandatory] = useState(true);

  const { data: units = [] } = useQuery<CMSLearningUnit[]>({ queryKey: ["/api/cms/units"] });
  const { data: existingLinks = [] } = useQuery<SimulationUnitLink[]>({
    queryKey: ["/api/simulations", simulation.simulationId, "links"],
  });

  const linkMutation = useMutation({
    mutationFn: async (data: { unitId: string; isAssessment: boolean; isMandatory: boolean }) => {
      return await apiRequest("POST", `/api/simulations/${simulation.simulationId}/link`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/simulations", simulation.simulationId, "links"] });
      toast({ title: "Linked", description: `Simulation linked to unit as ${isAssessment ? "assessment" : "practice content"}` });
      setSelectedUnitId("");
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error?.message || "Failed to link simulation", variant: "destructive" });
    },
  });

  const unlinkMutation = useMutation({
    mutationFn: async (linkId: string) => {
      return await apiRequest("DELETE", `/api/simulation-unit-links/${linkId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/simulations", simulation.simulationId, "links"] });
      toast({ title: "Unlinked", description: "Simulation unlinked from unit" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error?.message || "Failed to unlink", variant: "destructive" });
    },
  });

  const linkedUnitIds = new Set(existingLinks.map((l: SimulationUnitLink) => l.unitId));
  const availableUnits = units.filter((u: CMSLearningUnit) => !linkedUnitIds.has(u.unitId));

  return (
    <DialogContent className="max-w-lg">
      <DialogHeader>
        <DialogTitle>Link Simulation to Unit</DialogTitle>
      </DialogHeader>
      <div className="space-y-4">
        {existingLinks.length > 0 && (
          <div className="space-y-2">
            <Label className="text-sm font-medium">Currently Linked To</Label>
            <div className="space-y-2 max-h-40 overflow-auto">
              {existingLinks.map((link: SimulationUnitLink) => {
                const unit = units.find((u: CMSLearningUnit) => u.unitId === link.unitId);
                return (
                  <div key={link.linkId} className="flex items-center justify-between p-2 bg-muted rounded-md">
                    <div className="flex items-center gap-2">
                      {link.isAssessment ? <ClipboardCheck className="h-4 w-4 text-orange-500" /> : <BookOpen className="h-4 w-4 text-blue-500" />}
                      <span className="text-sm">{unit?.title || "Unknown unit"}</span>
                      <Badge variant="outline" className="text-xs">{link.isAssessment ? "Assessment" : "Practice"}</Badge>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => unlinkMutation.mutate(link.linkId)}>
                      <Unlink className="h-4 w-4" />
                    </Button>
                  </div>
                );
              })}
            </div>
            <Separator className="my-3" />
          </div>
        )}

        <div className="space-y-3">
          <Label>Add New Link</Label>
          <Select value={selectedUnitId} onValueChange={setSelectedUnitId}>
            <SelectTrigger><SelectValue placeholder="Select a unit..." /></SelectTrigger>
            <SelectContent>
              {availableUnits.length === 0 ? (
                <SelectItem value="none" disabled>No available units</SelectItem>
              ) : (
                availableUnits.map((unit: CMSLearningUnit) => (
                  <SelectItem key={unit.unitId} value={unit.unitId}><span className="flex items-center gap-2"><FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{unit.title}</span></SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="is-assessment" className="text-sm font-medium">Graded Assessment</Label>
                <p className="text-xs text-muted-foreground">Count as a scored assessment vs practice content</p>
              </div>
              <Switch id="is-assessment" checked={isAssessment} onCheckedChange={setIsAssessment} />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="is-mandatory" className="text-sm font-medium">Mandatory</Label>
                <p className="text-xs text-muted-foreground">Learners must complete to progress</p>
              </div>
              <Switch id="is-mandatory" checked={isMandatory} onCheckedChange={setIsMandatory} />
            </div>
          </div>
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>Done</Button>
        <Button onClick={() => linkMutation.mutate({ unitId: selectedUnitId, isAssessment, isMandatory })} disabled={!selectedUnitId || linkMutation.isPending}>
          <Link className="h-4 w-4 mr-2" /> Link to Unit
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

// ─── Listing Page ───────────────────────────────────────────────────────────

export default function SimStudioPage() {
  const { toast } = useToast();
  const [selectedSimulation, setSelectedSimulation] = useState<string | null>(null);
  const [linkingSimulation, setLinkingSimulation] = useState<Simulation | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isAIGenerating, setIsAIGenerating] = useState(false);
  const [newSimTitle, setNewSimTitle] = useState("");
  const [newSimDescription, setNewSimDescription] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const { data: simulations = [], isLoading } = useQuery<Simulation[]>({
    queryKey: ["/api/simulations"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: { title: string; description?: string }) => {
      return await apiRequest("POST", "/api/simulations", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/simulations"] });
      setIsCreating(false);
      setNewSimTitle("");
      setNewSimDescription("");
      toast({ title: "Success", description: "Simulation created" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error?.message || "Failed to create simulation", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/simulations/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/simulations"] });
      setConfirmDelete(null);
      toast({ title: "Deleted", description: "Simulation deleted" });
    },
    onError: (error: any) => {
      setConfirmDelete(null);
      toast({ title: "Delete failed", description: error?.message || "Failed to delete simulation. You may not have permission.", variant: "destructive" });
    },
  });

  if (selectedSimulation) {
    return <SimulationEditor simulationId={selectedSimulation} onBack={() => setSelectedSimulation(null)} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">SimStudio</h1>
          <p className="text-muted-foreground">Create interactive click-through training simulations</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setIsAIGenerating(true)} className="border-purple-300 text-purple-700 hover:bg-purple-50">
            <Wand2 className="h-4 w-4 mr-2" /> AI Generate from SCORM
          </Button>
          <Dialog open={isCreating} onOpenChange={setIsCreating}>
            <DialogTrigger asChild>
              <Button><Plus className="h-4 w-4 mr-2" /> New Simulation</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Create New Simulation</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="sim-title">Title</Label>
                  <Input id="sim-title" value={newSimTitle} onChange={(e) => setNewSimTitle(e.target.value)} placeholder="Enter simulation title" />
                </div>
                <div>
                  <Label htmlFor="sim-desc">Description</Label>
                  <Textarea id="sim-desc" value={newSimDescription} onChange={(e) => setNewSimDescription(e.target.value)} placeholder="Describe what learners will practice..." />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsCreating(false)}>Cancel</Button>
                <Button onClick={() => createMutation.mutate({ title: newSimTitle, description: newSimDescription })} disabled={!newSimTitle.trim() || createMutation.isPending}>
                  Create
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-52 skeleton-shimmer rounded-xl" />
          ))}
        </div>
      ) : simulations.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Target className="h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">No Simulations Yet</h3>
            <p className="text-muted-foreground mb-4">Create your first interactive training simulation</p>
            <Button onClick={() => setIsCreating(true)}><Plus className="h-4 w-4 mr-2" /> Create Simulation</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {simulations.map((sim: Simulation) => (
            <Card key={sim.simulationId} className="hover-elevate cursor-pointer group">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-lg truncate">{sim.title}</CardTitle>
                    {sim.category && <Badge variant="secondary" className="mt-1">{sim.category}</Badge>}
                  </div>
                  <Badge variant={sim.status === "published" ? "default" : "outline"}>{sim.status || "draft"}</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground line-clamp-2 mb-4">{sim.description || "No description"}</p>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1"><Layers className="h-4 w-4" /> {(sim as any).totalSteps || 0} steps</span>
                  <span className="flex items-center gap-1"><Target className="h-4 w-4" /> {sim.passingScore || 80}% to pass</span>
                </div>
              </CardContent>
              <CardFooter className="gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setSelectedSimulation(sim.simulationId)}>
                  <Edit className="h-4 w-4 mr-2" /> Edit
                </Button>
                <Button variant="ghost" size="icon" onClick={() => setLinkingSimulation(sim)}>
                  <Link className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => setConfirmDelete(sim.simulationId)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Confirm Delete Dialog */}
      <Dialog open={!!confirmDelete} onOpenChange={(open) => !open && setConfirmDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-destructive" /> Delete Simulation</DialogTitle>
            <DialogDescription>This will permanently delete the simulation and all its steps, hotspots, and learner attempt data. This cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDelete(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => confirmDelete && deleteMutation.mutate(confirmDelete)} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Trash2 className="h-4 w-4 mr-2" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!linkingSimulation} onOpenChange={(open) => !open && setLinkingSimulation(null)}>
        {linkingSimulation && <LinkToUnitDialog simulation={linkingSimulation} onClose={() => setLinkingSimulation(null)} />}
      </Dialog>

      <Dialog open={isAIGenerating} onOpenChange={setIsAIGenerating}>
        {isAIGenerating && (
          <AIGenerateDialog open={isAIGenerating} onClose={() => setIsAIGenerating(false)} onGenerated={(simulationId) => {
            setIsAIGenerating(false);
            queryClient.invalidateQueries({ queryKey: ["/api/simulations"] });
            setSelectedSimulation(simulationId);
          }} />
        )}
      </Dialog>
    </div>
  );
}

// ─── Simulation Editor ──────────────────────────────────────────────────────

function SimulationEditor({ simulationId, onBack }: { simulationId: string; onBack: () => void }) {
  const { toast } = useToast();
  const [selectedStepIndex, setSelectedStepIndex] = useState(0);
  const [isAddingStep, setIsAddingStep] = useState(false);
  const [editingSettings, setEditingSettings] = useState(false);
  const [hotspotMode, setHotspotMode] = useState<"select" | "add">("select");
  const [selectedHotspot, setSelectedHotspot] = useState<string | null>(null);
  const [generatingAudio, setGeneratingAudio] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [confirmDeleteStep, setConfirmDeleteStep] = useState<string | null>(null);
  const [confirmDeleteHotspot, setConfirmDeleteHotspot] = useState<string | null>(null);
  const [showRightPanel, setShowRightPanel] = useState(true);

  // Hotspot drag/resize state
  const [draggingHotspot, setDraggingHotspot] = useState<string | null>(null);
  const [resizingHotspot, setResizingHotspot] = useState<{ id: string; edge: string } | null>(null);
  const [dragStart, setDragStart] = useState<{ x: number; y: number; origX: number; origY: number; origW: number; origH: number } | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  // Canvas zoom
  const [canvasZoom, setCanvasZoom] = useState(100);

  // Preview state
  const [previewStepIndex, setPreviewStepIndex] = useState(0);
  const [previewFeedback, setPreviewFeedback] = useState<{ type: "correct" | "incorrect" | null; message: string }>({ type: null, message: "" });
  const [previewShowHint, setPreviewShowHint] = useState(false);
  const [previewAttempts, setPreviewAttempts] = useState(0);

  const queryKey = ["/api/simulations", simulationId, "full"];

  const { data: simulation, isLoading } = useQuery<SimulationWithSteps>({
    queryKey,
    queryFn: async () => {
      const res = await fetch(`/api/simulations/${simulationId}/full`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch simulation");
      return res.json();
    },
  });

  // ─── Mutations with proper error handling ──────────────────────────────

  const updateSimMutation = useMutation({
    mutationFn: async (data: Partial<Simulation>) => apiRequest("PUT", `/api/simulations/${simulationId}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      toast({ title: "Saved", description: "Simulation updated" });
    },
    onError: (e: any) => toast({ title: "Save failed", description: e?.message || "Error", variant: "destructive" }),
  });

  const createStepMutation = useMutation({
    mutationFn: async (data: { title: string; instructions?: string; screenshotUrl?: string }) => {
      const orderIndex = simulation?.steps?.length || 0;
      return apiRequest("POST", `/api/simulations/${simulationId}/steps`, { ...data, orderIndex });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      setIsAddingStep(false);
      toast({ title: "Step added" });
    },
    onError: (e: any) => toast({ title: "Failed to add step", description: e?.message || "Error", variant: "destructive" }),
  });

  const updateStepMutation = useMutation({
    mutationFn: async ({ stepId, data }: { stepId: string; data: Partial<SimulationStep> }) =>
      apiRequest("PUT", `/api/simulation-steps/${stepId}`, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
    onError: (e: any) => toast({ title: "Failed to update step", description: e?.message || "Error", variant: "destructive" }),
  });

  const deleteStepMutation = useMutation({
    mutationFn: async (stepId: string) => apiRequest("DELETE", `/api/simulation-steps/${stepId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      setConfirmDeleteStep(null);
      if (selectedStepIndex > 0) setSelectedStepIndex(prev => prev - 1);
      toast({ title: "Step deleted" });
    },
    onError: (e: any) => {
      setConfirmDeleteStep(null);
      toast({ title: "Failed to delete step", description: e?.message || "Error", variant: "destructive" });
    },
  });

  const duplicateStepMutation = useMutation({
    mutationFn: async (step: SimulationStep & { hotspots: SimulationHotspot[] }) => {
      const newStep = await apiRequest("POST", `/api/simulations/${simulationId}/steps`, {
        title: `${step.title} (copy)`,
        instructions: step.instructions,
        screenshotUrl: step.screenshotUrl,
        voiceOverText: step.voiceOverText,
        hintText: step.hintText,
        successMessage: step.successMessage,
        failureMessage: step.failureMessage,
        orderIndex: (simulation?.steps?.length || 0),
        pointsValue: step.pointsValue,
      }) as SimulationStep;
      // Duplicate hotspots
      for (const h of step.hotspots) {
        await apiRequest("POST", `/api/simulation-steps/${newStep.stepId}/hotspots`, {
          hotspotType: h.hotspotType,
          label: h.label,
          xPercent: h.xPercent,
          yPercent: h.yPercent,
          widthPercent: h.widthPercent,
          heightPercent: h.heightPercent,
          isCorrect: h.isCorrect,
          isRequired: h.isRequired,
          expectedValue: h.expectedValue,
          feedbackCorrect: h.feedbackCorrect,
          feedbackIncorrect: h.feedbackIncorrect,
          voiceOverText: h.voiceOverText,
          orderIndex: h.orderIndex,
        });
      }
      return newStep;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      toast({ title: "Step duplicated" });
    },
    onError: (e: any) => toast({ title: "Failed to duplicate", description: e?.message || "Error", variant: "destructive" }),
  });

  const reorderStepsMutation = useMutation({
    mutationFn: async (stepIds: string[]) => apiRequest("POST", `/api/simulations/${simulationId}/reorder-steps`, { stepIds }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
    onError: (e: any) => toast({ title: "Reorder failed", description: e?.message || "Error", variant: "destructive" }),
  });

  const createHotspotMutation = useMutation({
    mutationFn: async ({ stepId, data }: { stepId: string; data: Partial<SimulationHotspot> }) =>
      apiRequest("POST", `/api/simulation-steps/${stepId}/hotspots`, data),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey });
      setHotspotMode("select");
      if (data?.hotspotId) setSelectedHotspot(data.hotspotId);
      toast({ title: "Hotspot added" });
    },
    onError: (e: any) => toast({ title: "Failed to add hotspot", description: e?.message || "Error", variant: "destructive" }),
  });

  const updateHotspotMutation = useMutation({
    mutationFn: async ({ hotspotId, data }: { hotspotId: string; data: Partial<SimulationHotspot> }) =>
      apiRequest("PUT", `/api/simulation-hotspots/${hotspotId}`, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
    onError: (e: any) => toast({ title: "Failed to update hotspot", description: e?.message || "Error", variant: "destructive" }),
  });

  const deleteHotspotMutation = useMutation({
    mutationFn: async (hotspotId: string) => apiRequest("DELETE", `/api/simulation-hotspots/${hotspotId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      setSelectedHotspot(null);
      setConfirmDeleteHotspot(null);
      toast({ title: "Hotspot deleted" });
    },
    onError: (e: any) => {
      setConfirmDeleteHotspot(null);
      toast({ title: "Failed to delete hotspot", description: e?.message || "Error", variant: "destructive" });
    },
  });

  const publishMutation = useMutation({
    mutationFn: async () => apiRequest("PUT", `/api/simulations/${simulationId}`, { status: "published" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: ["/api/simulations"] });
      toast({ title: "Published!", description: "Simulation is now live for learners" });
    },
    onError: (e: any) => toast({ title: "Publish failed", description: e?.message || "Error", variant: "destructive" }),
  });

  const generateAudioMutation = useMutation({
    mutationFn: async () => {
      setGeneratingAudio(true);
      return await apiRequest("POST", `/api/simulations/${simulationId}/generate-audio`, { voice: "nova" }) as {
        stepsGenerated: number; hotspotsGenerated: number;
      };
    },
    onSuccess: (data: { stepsGenerated: number; hotspotsGenerated: number }) => {
      setGeneratingAudio(false);
      queryClient.invalidateQueries({ queryKey });
      toast({ title: "Audio generated!", description: `${data.stepsGenerated} step + ${data.hotspotsGenerated} hotspot audio files` });
    },
    onError: (e: any) => {
      setGeneratingAudio(false);
      toast({ title: "Audio generation failed", description: e?.message || "Error", variant: "destructive" });
    },
  });

  // ─── Helpers ───────────────────────────────────────────────────────────

  const moveStep = useCallback((fromIndex: number, direction: "up" | "down") => {
    if (!simulation) return;
    const toIndex = direction === "up" ? fromIndex - 1 : fromIndex + 1;
    if (toIndex < 0 || toIndex >= simulation.steps.length) return;
    const stepIds = simulation.steps.map((s: SimulationStep) => s.stepId);
    [stepIds[fromIndex], stepIds[toIndex]] = [stepIds[toIndex], stepIds[fromIndex]];
    reorderStepsMutation.mutate(stepIds);
    setSelectedStepIndex(toIndex);
  }, [simulation, reorderStepsMutation]);

  const getCanvasPercent = useCallback((e: React.MouseEvent) => {
    if (!canvasRef.current) return null;
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    };
  }, []);

  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (hotspotMode !== "add" || !simulation) return;
    const currentStep = simulation.steps[selectedStepIndex];
    if (!currentStep) return;
    const pos = getCanvasPercent(e);
    if (!pos) return;

    createHotspotMutation.mutate({
      stepId: currentStep.stepId,
      data: {
        xPercent: Math.round(pos.x * 10) / 10,
        yPercent: Math.round(pos.y * 10) / 10,
        widthPercent: 12,
        heightPercent: 8,
        hotspotType: "click",
        isCorrect: true,
        isRequired: true,
        label: `Hotspot ${(currentStep.hotspots?.length || 0) + 1}`,
      },
    });
  }, [hotspotMode, simulation, selectedStepIndex, createHotspotMutation, getCanvasPercent]);

  // ─── Hotspot drag/resize handlers ──────────────────────────────────────

  const handleHotspotMouseDown = useCallback((e: React.MouseEvent, hotspot: SimulationHotspot, action: "move" | string) => {
    e.stopPropagation();
    e.preventDefault();
    const pos = getCanvasPercent(e);
    if (!pos) return;

    if (action === "move") {
      setDraggingHotspot(hotspot.hotspotId);
      setDragStart({
        x: pos.x, y: pos.y,
        origX: hotspot.xPercent, origY: hotspot.yPercent,
        origW: hotspot.widthPercent || 10, origH: hotspot.heightPercent || 8,
      });
    } else {
      setResizingHotspot({ id: hotspot.hotspotId, edge: action });
      setDragStart({
        x: pos.x, y: pos.y,
        origX: hotspot.xPercent, origY: hotspot.yPercent,
        origW: hotspot.widthPercent || 10, origH: hotspot.heightPercent || 8,
      });
    }
    setSelectedHotspot(hotspot.hotspotId);
  }, [getCanvasPercent]);

  const handleCanvasMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragStart) return;
    const pos = getCanvasPercent(e);
    if (!pos) return;
    const dx = pos.x - dragStart.x;
    const dy = pos.y - dragStart.y;

    if (draggingHotspot) {
      const el = canvasRef.current?.querySelector(`[data-hotspot-id="${CSS.escape(draggingHotspot)}"]`) as HTMLElement;
      if (el) {
        el.style.left = `${Math.max(0, Math.min(100, dragStart.origX + dx))}%`;
        el.style.top = `${Math.max(0, Math.min(100, dragStart.origY + dy))}%`;
      }
    } else if (resizingHotspot) {
      const el = canvasRef.current?.querySelector(`[data-hotspot-id="${CSS.escape(resizingHotspot.id)}"]`) as HTMLElement;
      if (el) {
        let newW = dragStart.origW;
        let newH = dragStart.origH;
        const edge = resizingHotspot.edge;
        if (edge.includes("e")) newW = Math.max(4, dragStart.origW + dx * 2);
        if (edge.includes("w")) newW = Math.max(4, dragStart.origW - dx * 2);
        if (edge.includes("s")) newH = Math.max(3, dragStart.origH + dy * 2);
        if (edge.includes("n")) newH = Math.max(3, dragStart.origH - dy * 2);
        el.style.width = `${newW}%`;
        el.style.height = `${newH}%`;
      }
    }
  }, [draggingHotspot, resizingHotspot, dragStart, getCanvasPercent]);

  const handleCanvasMouseUp = useCallback((e: React.MouseEvent) => {
    if (!dragStart) return;
    const pos = getCanvasPercent(e);
    if (!pos) return;
    const dx = pos.x - dragStart.x;
    const dy = pos.y - dragStart.y;

    if (draggingHotspot && (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5)) {
      updateHotspotMutation.mutate({
        hotspotId: draggingHotspot,
        data: {
          xPercent: Math.round(Math.max(0, Math.min(100, dragStart.origX + dx)) * 10) / 10,
          yPercent: Math.round(Math.max(0, Math.min(100, dragStart.origY + dy)) * 10) / 10,
        },
      });
    } else if (resizingHotspot) {
      let newW = dragStart.origW;
      let newH = dragStart.origH;
      const edge = resizingHotspot.edge;
      if (edge.includes("e")) newW = Math.max(4, dragStart.origW + dx * 2);
      if (edge.includes("w")) newW = Math.max(4, dragStart.origW - dx * 2);
      if (edge.includes("s")) newH = Math.max(3, dragStart.origH + dy * 2);
      if (edge.includes("n")) newH = Math.max(3, dragStart.origH - dy * 2);

      updateHotspotMutation.mutate({
        hotspotId: resizingHotspot.id,
        data: { widthPercent: Math.round(newW * 10) / 10, heightPercent: Math.round(newH * 10) / 10 },
      });
    }

    setDraggingHotspot(null);
    setResizingHotspot(null);
    setDragStart(null);
  }, [draggingHotspot, resizingHotspot, dragStart, getCanvasPercent, updateHotspotMutation]);

  // ─── Preview handlers ─────────────────────────────────────────────────

  const resetPreview = useCallback(() => {
    setPreviewStepIndex(0);
    setPreviewFeedback({ type: null, message: "" });
    setPreviewShowHint(false);
    setPreviewAttempts(0);
  }, []);

  const handlePreviewClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!simulation || previewFeedback.type === "correct") return;
    const step = simulation.steps[previewStepIndex];
    if (!step) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * 100;
    const clickY = ((e.clientY - rect.top) / rect.height) * 100;

    const clickHotspots = step.hotspots.filter((h: SimulationHotspot) => h.hotspotType === "click" || !h.hotspotType);
    const hit = clickHotspots.find((h: SimulationHotspot) => {
      const hw = (h.widthPercent || 10) / 2;
      const hh = (h.heightPercent || 8) / 2;
      return clickX >= h.xPercent - hw && clickX <= h.xPercent + hw &&
             clickY >= h.yPercent - hh && clickY <= h.yPercent + hh;
    });

    if (hit?.isCorrect) {
      setPreviewFeedback({ type: "correct", message: hit.feedbackCorrect || step.successMessage || "Correct!" });
      setTimeout(() => {
        if (previewStepIndex < simulation.steps.length - 1) {
          setPreviewStepIndex(prev => prev + 1);
          setPreviewFeedback({ type: null, message: "" });
          setPreviewShowHint(false);
          setPreviewAttempts(0);
        } else {
          setPreviewFeedback({ type: "correct", message: "Simulation complete! All steps finished." });
        }
      }, 1200);
    } else {
      setPreviewAttempts(prev => prev + 1);
      const msg = hit?.feedbackIncorrect || step.failureMessage || "Not quite right. Try again!";
      setPreviewFeedback({ type: "incorrect", message: msg });
    }
  }, [simulation, previewStepIndex, previewFeedback.type]);

  // ─── Keyboard navigation ──────────────────────────────────────────────

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (previewMode || !simulation) return;
      // Don't intercept when typing in inputs
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedStepIndex(prev => Math.max(0, prev - 1));
        setSelectedHotspot(null);
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedStepIndex(prev => Math.min((simulation?.steps?.length || 1) - 1, prev + 1));
        setSelectedHotspot(null);
      } else if (e.key === "Delete" && selectedHotspot) {
        setConfirmDeleteHotspot(selectedHotspot);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [simulation, previewMode, selectedHotspot]);

  // ─── Save status tracking ─────────────────────────────────────────────

  const isSaving = updateSimMutation.isPending || updateStepMutation.isPending || 
    updateHotspotMutation.isPending || createHotspotMutation.isPending || 
    deleteHotspotMutation.isPending || createStepMutation.isPending || 
    deleteStepMutation.isPending || reorderStepsMutation.isPending ||
    duplicateStepMutation.isPending;

  // ─── Loading & guard ──────────────────────────────────────────────────

  if (isLoading || !simulation) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const currentStep = simulation.steps[selectedStepIndex];
  const previewStep = simulation.steps[previewStepIndex];

  // ─── RENDER ────────────────────────────────────────────────────────────

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col">
      {/* Top toolbar */}
      <div className="flex items-center justify-between mb-3 flex-shrink-0">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => { if (previewMode) { setPreviewMode(false); } else { onBack(); } }}>
            <ArrowLeft className="h-4 w-4 mr-1" /> {previewMode ? "Exit Preview" : "Back"}
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold leading-tight">{simulation.title}</h1>
              {isSaving ? (
                <Badge variant="outline" className="text-[10px] h-5 gap-1 animate-pulse"><Loader2 className="h-2.5 w-2.5 animate-spin" /> Saving...</Badge>
              ) : (
                <Badge variant="outline" className="text-[10px] h-5 gap-1 text-green-600 border-green-200"><CheckCircle className="h-2.5 w-2.5" /> Saved</Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">{simulation.steps.length} steps &middot; {simulation.status || "draft"}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {simulation.enableVoiceOver && (
            <Button variant="outline" size="sm" onClick={() => generateAudioMutation.mutate()} disabled={generatingAudio || simulation.steps.length === 0}>
              {generatingAudio ? <><Loader2 className="h-4 w-4 mr-1 animate-spin" /> Generating...</> : <><Headphones className="h-4 w-4 mr-1" /> Audio</>}
            </Button>
          )}
          <Button
            variant={previewMode ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setPreviewMode(!previewMode);
              if (!previewMode) resetPreview();
            }}
            disabled={simulation.steps.length === 0}
          >
            {previewMode ? <><EyeOff className="h-4 w-4 mr-1" /> Exit Preview</> : <><Eye className="h-4 w-4 mr-1" /> Preview</>}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setEditingSettings(true)}>
            <Settings className="h-4 w-4 mr-1" /> Settings
          </Button>
          <Button
            size="sm"
            onClick={() => publishMutation.mutate()}
            disabled={simulation.status === "published" || simulation.steps.length === 0 || publishMutation.isPending}
          >
            <Play className="h-4 w-4 mr-1" />
            {simulation.status === "published" ? "Published" : "Publish"}
          </Button>
        </div>
      </div>

      {/* ─── PREVIEW MODE ─────────────────────────────────────────────── */}
      {previewMode ? (
        <div className="flex-1 flex flex-col min-h-0 border rounded-lg overflow-hidden bg-background">
          {/* Preview top bar */}
          <div className="flex items-center justify-between px-4 py-2 border-b bg-muted/30">
            <div className="flex items-center gap-3">
              <Eye className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Preview Mode</span>
              <Badge variant="outline" className="text-xs">Step {previewStepIndex + 1} of {simulation.steps.length}</Badge>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={resetPreview}>
                <RotateCcw className="h-4 w-4 mr-1" /> Restart
              </Button>
            </div>
          </div>
          {/* Progress bar */}
          <div className="h-1.5 bg-muted">
            <div className="h-full bg-primary transition-all duration-300" style={{ width: `${((previewStepIndex + 1) / simulation.steps.length) * 100}%` }} />
          </div>
          {/* Preview content */}
          {previewStep ? (
            <div className="flex-1 flex flex-col min-h-0 p-4">
              <p className="text-sm text-muted-foreground mb-3">{previewStep.instructions || previewStep.title}</p>
              <div className="flex-1 relative rounded-lg overflow-auto bg-muted/50 cursor-pointer" onClick={handlePreviewClick}>
                {previewStep.screenshotUrl ? (
                  <img src={previewStep.screenshotUrl} alt="Step" className="w-full block" draggable={false} />
                ) : (
                  <div className="flex items-center justify-center h-full text-muted-foreground">No image for this step</div>
                )}
                {/* Feedback overlay */}
                {previewFeedback.type && (
                  <div className={`absolute top-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg flex items-center gap-2 shadow-lg z-10 ${
                    previewFeedback.type === "correct" ? "bg-green-100 text-green-700 border border-green-300" : "bg-red-100 text-red-700 border border-red-300"
                  }`}>
                    {previewFeedback.type === "correct" ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                    {previewFeedback.message}
                  </div>
                )}
                {/* Hint */}
                {previewShowHint && previewStep.hintText && (
                  <div className="absolute bottom-4 left-4 right-4 bg-amber-100 border border-amber-300 rounded-lg p-3 text-amber-800 text-sm z-10">
                    <div className="flex items-start gap-2">
                      <Lightbulb className="h-4 w-4 mt-0.5 flex-shrink-0" />
                      <span>{previewStep.hintText}</span>
                    </div>
                  </div>
                )}
              </div>
              {/* Preview footer */}
              <div className="flex items-center justify-between mt-3">
                <div>
                  {simulation.showHints && previewStep.hintText && !previewShowHint && previewAttempts > 0 && (
                    <Button variant="outline" size="sm" onClick={() => setPreviewShowHint(true)}>
                      <HelpCircle className="h-4 w-4 mr-1" /> Show Hint
                    </Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">Click on the correct area to proceed</p>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground">No steps to preview</div>
          )}
        </div>
      ) : (
        /* ─── EDITOR MODE ────────────────────────────────────────────── */
        <div className="flex-1 flex gap-3 min-h-0">
          {/* Left sidebar: Step list */}
          <div className="w-56 flex flex-col bg-muted/30 rounded-lg p-2 flex-shrink-0">
            <div className="flex items-center justify-between mb-2 px-1">
              <h3 className="font-semibold text-sm">Steps</h3>
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setIsAddingStep(true)}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <ScrollArea className="flex-1">
              <div className="space-y-1">
                {simulation.steps.map((step: SimulationStep & { hotspots: SimulationHotspot[] }, index: number) => (
                  <div
                    key={step.stepId}
                    className={`group relative p-2 rounded-md cursor-pointer transition-colors ${
                      index === selectedStepIndex ? "bg-primary text-primary-foreground" : "bg-background hover:bg-muted"
                    }`}
                    onClick={() => { setSelectedStepIndex(index); setSelectedHotspot(null); }}
                  >
                    <div className="flex items-center gap-1.5">
                      {/* Step thumbnail */}
                      {step.screenshotUrl ? (
                        <img src={step.screenshotUrl} alt="" className="w-10 h-7 object-cover rounded border flex-shrink-0" />
                      ) : (
                        <div className="w-10 h-7 rounded border bg-muted flex items-center justify-center flex-shrink-0">
                          <ImageIcon className="h-3 w-3 text-muted-foreground" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <span className="text-xs font-medium">Step {index + 1}</span>
                        <p className="text-[10px] opacity-70 truncate">{step.title || "Untitled"}</p>
                      </div>
                      {step.hotspots?.length > 0 && (
                        <Badge variant="secondary" className="text-[10px] h-4 px-1 ml-auto">{step.hotspots.length}</Badge>
                      )}
                    </div>
                    {/* Step action buttons (visible on hover / selected) */}
                    <div className={`absolute right-1 top-1 flex items-center gap-0.5 ${index === selectedStepIndex ? "opacity-100" : "opacity-0 group-hover:opacity-100"} transition-opacity`}>
                      <TooltipProvider delayDuration={200}>
                        <Tooltip><TooltipTrigger asChild>
                          <Button size="icon" variant="ghost" className="h-5 w-5" onClick={(e) => { e.stopPropagation(); moveStep(index, "up"); }} disabled={index === 0}>
                            <ChevronUp className="h-3 w-3" />
                          </Button>
                        </TooltipTrigger><TooltipContent side="right" className="text-xs">Move up</TooltipContent></Tooltip>
                        <Tooltip><TooltipTrigger asChild>
                          <Button size="icon" variant="ghost" className="h-5 w-5" onClick={(e) => { e.stopPropagation(); moveStep(index, "down"); }} disabled={index === simulation.steps.length - 1}>
                            <ChevronDown className="h-3 w-3" />
                          </Button>
                        </TooltipTrigger><TooltipContent side="right" className="text-xs">Move down</TooltipContent></Tooltip>
                        <Tooltip><TooltipTrigger asChild>
                          <Button size="icon" variant="ghost" className="h-5 w-5" onClick={(e) => { e.stopPropagation(); duplicateStepMutation.mutate(step); }}>
                            <Copy className="h-3 w-3" />
                          </Button>
                        </TooltipTrigger><TooltipContent side="right" className="text-xs">Duplicate</TooltipContent></Tooltip>
                        <Tooltip><TooltipTrigger asChild>
                          <Button size="icon" variant="ghost" className="h-5 w-5 text-destructive" onClick={(e) => { e.stopPropagation(); setConfirmDeleteStep(step.stepId); }}>
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </TooltipTrigger><TooltipContent side="right" className="text-xs">Delete</TooltipContent></Tooltip>
                      </TooltipProvider>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
            {simulation.steps.length > 0 && (
              <div className="mt-2 pt-2 border-t">
                <Button size="sm" variant="outline" className="w-full text-xs" onClick={() => setIsAddingStep(true)}>
                  <Plus className="h-3 w-3 mr-1" /> Add Step
                </Button>
              </div>
            )}
          </div>

          {/* Center: Canvas area — THE HERO */}
          <div className="flex-1 flex flex-col min-h-0 min-w-0">
            {currentStep ? (
              <>
                {/* Canvas with floating toolbar */}
                <Card className="flex-1 relative min-h-0">
                  {/* Top-left: Zoom controls */}
                  <div className="absolute top-2 left-2 z-30 flex items-center gap-1 bg-background/90 border rounded-md p-0.5 shadow-sm">
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setCanvasZoom(z => Math.max(50, z - 25))} disabled={canvasZoom <= 50}>
                      <ZoomOut className="h-3 w-3" />
                    </Button>
                    <span className="text-[10px] font-medium w-8 text-center">{canvasZoom}%</span>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setCanvasZoom(z => Math.min(200, z + 25))} disabled={canvasZoom >= 200}>
                      <ZoomIn className="h-3 w-3" />
                    </Button>
                    {canvasZoom !== 100 && (
                      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setCanvasZoom(100)}>
                        <RotateCcw className="h-3 w-3" />
                      </Button>
                    )}
                  </div>

                  {/* Top-right: Canvas action toolbar */}
                  <div className="absolute top-2 right-2 z-30 flex items-center gap-1">
                    <Button
                      variant={hotspotMode === "add" ? "default" : "secondary"}
                      size="sm"
                      className="h-7 text-xs shadow-sm"
                      onClick={() => setHotspotMode(hotspotMode === "add" ? "select" : "add")}
                    >
                      <Target className="h-3 w-3 mr-1" />
                      {hotspotMode === "add" ? "Adding..." : "Add Hotspot"}
                    </Button>
                    {currentStep.screenshotUrl && (
                      <MediaPicker
                        value={{ url: currentStep.screenshotUrl, type: "url" }}
                        onChange={(value) => updateStepMutation.mutate({ stepId: currentStep.stepId, data: { screenshotUrl: value.url } })}
                        accept={["image"]}
                        title="Change Screenshot"
                      >
                        <Button size="sm" variant="secondary" className="h-7 text-xs shadow-sm">
                          <ImageIcon className="h-3 w-3 mr-1" /> Change
                        </Button>
                      </MediaPicker>
                    )}
                    <Button
                      variant="secondary"
                      size="icon"
                      className="h-7 w-7 shadow-sm"
                      onClick={() => setShowRightPanel(!showRightPanel)}
                      title={showRightPanel ? "Hide properties panel" : "Show properties panel"}
                    >
                      {showRightPanel ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRight className="h-3.5 w-3.5" />}
                    </Button>
                  </div>

                  {/* Bottom-center: Step navigation */}
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 bg-background/90 border rounded-md px-2 py-0.5 shadow-sm">
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setSelectedStepIndex(Math.max(0, selectedStepIndex - 1))} disabled={selectedStepIndex === 0}>
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </Button>
                    <span className="text-[10px] font-medium px-1">
                      Step {selectedStepIndex + 1} / {simulation.steps.length}
                    </span>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setSelectedStepIndex(Math.min(simulation.steps.length - 1, selectedStepIndex + 1))} disabled={selectedStepIndex === simulation.steps.length - 1}>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                    <Separator orientation="vertical" className="h-4 mx-1" />
                    <span className="text-[10px] text-muted-foreground">
                      {currentStep.hotspots?.length || 0} hotspot{(currentStep.hotspots?.length || 0) !== 1 ? "s" : ""}
                    </span>
                    {!currentStep.hotspots?.some((h: SimulationHotspot) => h.isCorrect) && (
                      <AlertTriangle className="h-3 w-3 text-amber-500" />
                    )}
                  </div>

                  <div className="w-full h-full overflow-auto">
                  <div
                    ref={canvasRef}
                    className={`relative w-full bg-muted/30 ${hotspotMode === "add" ? "cursor-crosshair" : ""}`}
                    onClick={handleCanvasClick}
                    onMouseMove={(draggingHotspot || resizingHotspot) ? handleCanvasMouseMove : undefined}
                    onMouseUp={(draggingHotspot || resizingHotspot) ? handleCanvasMouseUp : undefined}
                    onMouseLeave={(draggingHotspot || resizingHotspot) ? handleCanvasMouseUp : undefined}
                  >
                    <div className="relative" style={canvasZoom !== 100 ? { transform: `scale(${canvasZoom / 100})`, transformOrigin: "top left", width: `${10000 / canvasZoom}%` } : undefined}>
                    {currentStep.screenshotUrl ? (
                      <img
                        ref={imgRef}
                        src={currentStep.screenshotUrl}
                        alt="Step screenshot"
                        className="w-full block"
                        draggable={false}
                      />
                    ) : (
                      <div className="flex items-center justify-center min-h-[400px]">
                        <div className="text-center">
                          <ImageIcon className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                          <p className="text-sm text-muted-foreground mb-2">Upload a screenshot for this step</p>
                          <MediaPicker
                            onChange={(value) => updateStepMutation.mutate({ stepId: currentStep.stepId, data: { screenshotUrl: value.url } })}
                            accept={["image"]}
                            title="Select Screenshot"
                            placeholder="Upload or select screenshot"
                          />
                        </div>
                      </div>
                    )}

                    {/* Render hotspots */}
                    {currentStep.hotspots?.map((hotspot: SimulationHotspot) => {
                      const isSelected = selectedHotspot === hotspot.hotspotId;
                      const isDragSource = hotspot.hotspotType === "drag" && hotspot.dropTargetId;
                      const isDropTarget = currentStep.hotspots.some((h: SimulationHotspot) => h.dropTargetId === hotspot.hotspotId);
                      const colorClass = isSelected ? "border-blue-500 bg-blue-500/25 ring-2 ring-blue-400/50"
                        : isDragSource ? "border-purple-500 bg-purple-500/20 border-dashed"
                        : isDropTarget ? "border-orange-500 bg-orange-500/20"
                        : hotspot.isCorrect ? "border-green-500 bg-green-500/20 hover:bg-green-500/30"
                        : "border-red-500 bg-red-500/20 hover:bg-red-500/30";

                      return (
                        <div
                          key={hotspot.hotspotId}
                          data-hotspot-id={hotspot.hotspotId}
                          className={`absolute border-2 rounded transition-colors ${colorClass} ${hotspotMode !== "add" ? "cursor-move" : "pointer-events-none"}`}
                          style={{
                            left: `${hotspot.xPercent}%`,
                            top: `${hotspot.yPercent}%`,
                            width: `${hotspot.widthPercent || 10}%`,
                            height: `${hotspot.heightPercent || 8}%`,
                            transform: "translate(-50%, -50%)",
                          }}
                          onClick={(e) => { e.stopPropagation(); setSelectedHotspot(hotspot.hotspotId); }}
                          onMouseDown={(e) => hotspotMode !== "add" && handleHotspotMouseDown(e, hotspot, "move")}
                        >
                          {/* Label */}
                          <div className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-medium whitespace-nowrap bg-background/90 px-1.5 py-0.5 rounded shadow-sm flex items-center gap-0.5">
                            {hotspot.hotspotType === "type" && <MousePointer className="h-2.5 w-2.5" />}
                            {hotspot.hotspotType === "drag" && <GripHorizontal className="h-2.5 w-2.5" />}
                            {hotspot.label || (hotspot.isCorrect ? "Correct" : "Wrong")}
                          </div>
                          {/* Resize handles (when selected) */}
                          {isSelected && hotspotMode !== "add" && (
                            <>
                              {["n", "s", "e", "w", "ne", "nw", "se", "sw"].map(edge => (
                                <div
                                  key={edge}
                                  className={`absolute w-2.5 h-2.5 bg-blue-500 border border-white rounded-sm z-10 ${
                                    edge === "n" ? "-top-1.5 left-1/2 -translate-x-1/2 cursor-n-resize" :
                                    edge === "s" ? "-bottom-1.5 left-1/2 -translate-x-1/2 cursor-s-resize" :
                                    edge === "e" ? "top-1/2 -right-1.5 -translate-y-1/2 cursor-e-resize" :
                                    edge === "w" ? "top-1/2 -left-1.5 -translate-y-1/2 cursor-w-resize" :
                                    edge === "ne" ? "-top-1.5 -right-1.5 cursor-ne-resize" :
                                    edge === "nw" ? "-top-1.5 -left-1.5 cursor-nw-resize" :
                                    edge === "se" ? "-bottom-1.5 -right-1.5 cursor-se-resize" :
                                    "-bottom-1.5 -left-1.5 cursor-sw-resize"
                                  }`}
                                  onMouseDown={(e) => handleHotspotMouseDown(e, hotspot, edge)}
                                />
                              ))}
                            </>
                          )}
                        </div>
                      );
                    })}

                    {/* Add hotspot overlay */}
                    {hotspotMode === "add" && (
                      <div className="absolute inset-0 bg-primary/5 pointer-events-none flex items-center justify-center">
                        <Badge className="pointer-events-none shadow-lg">Click anywhere to place a hotspot</Badge>
                      </div>
                    )}
                    </div>{/* end zoom wrapper */}
                  </div>
                  </div>{/* end scroll wrapper */}
                </Card>
              </>
            ) : (
              <Card className="flex-1 flex items-center justify-center">
                <div className="text-center">
                  <Layers className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                  <h3 className="text-lg font-semibold mb-1">No Steps Yet</h3>
                  <p className="text-sm text-muted-foreground mb-4">Add your first step to begin building</p>
                  <Button onClick={() => setIsAddingStep(true)}><Plus className="h-4 w-4 mr-2" /> Add First Step</Button>
                </div>
              </Card>
            )}
          </div>

          {/* Right sidebar: Unified Properties Panel (always visible when panel open + step exists) */}
          {showRightPanel && currentStep && (
            <div className="w-72 flex-shrink-0 flex flex-col bg-muted/30 rounded-lg overflow-hidden border">
              {/* Panel header */}
              <div className="flex items-center justify-between px-3 py-2 border-b bg-background">
                <span className="text-sm font-semibold flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5" /> Properties
                </span>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setShowRightPanel(false)}>
                  <XCircle className="h-4 w-4" />
                </Button>
              </div>
              <ScrollArea className="flex-1">
                <div className="p-3 space-y-3">
                  {/* ─── Hotspot Properties (shown when a hotspot is selected) ─── */}
                  {selectedHotspot && (() => {
                    const hotspot = currentStep.hotspots.find((h: SimulationHotspot) => h.hotspotId === selectedHotspot);
                    if (!hotspot) return null;
                    return (
                      <>
                        <div className="flex items-center justify-between">
                          <Label className="text-xs font-semibold uppercase tracking-wider text-primary">Hotspot</Label>
                          <Button variant="ghost" size="sm" className="h-5 px-1.5 text-[10px]" onClick={() => setSelectedHotspot(null)}>
                            Done
                          </Button>
                        </div>
                        <div>
                          <Label className="text-xs">Label</Label>
                          <DebouncedInput value={hotspot.label || ""} onSave={(v) => updateHotspotMutation.mutate({ hotspotId: selectedHotspot, data: { label: v } })} placeholder="e.g., Submit Button" className="h-8 text-sm" />
                        </div>
                        <div>
                          <Label className="text-xs">Type</Label>
                          <Select value={hotspot.hotspotType || "click"} onValueChange={(v) => updateHotspotMutation.mutate({ hotspotId: selectedHotspot, data: { hotspotType: v as any, dropTargetId: v !== "drag" ? null : hotspot.dropTargetId } })}>
                            <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="click">Click</SelectItem>
                              <SelectItem value="type">Type Text</SelectItem>
                              <SelectItem value="select">Select Option</SelectItem>
                              <SelectItem value="drag">Drag & Drop</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        {hotspot.hotspotType === "type" && (
                          <div>
                            <Label className="text-xs">Expected Input</Label>
                            <DebouncedInput value={hotspot.expectedValue || ""} onSave={(v) => updateHotspotMutation.mutate({ hotspotId: selectedHotspot, data: { expectedValue: v } })} placeholder="Expected text..." className="h-8 text-sm" />
                          </div>
                        )}
                        {hotspot.hotspotType === "drag" && (
                          <div>
                            <Label className="text-xs">Drop Target</Label>
                            <Select value={hotspot.dropTargetId || "none"} onValueChange={(v) => updateHotspotMutation.mutate({ hotspotId: selectedHotspot, data: { dropTargetId: v === "none" ? null : v } })}>
                              <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="Select drop target..." /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="none">No target</SelectItem>
                                {currentStep.hotspots.filter((h: SimulationHotspot) => h.hotspotId !== hotspot.hotspotId).map((t: SimulationHotspot) => (
                                  <SelectItem key={t.hotspotId} value={t.hotspotId}>{t.label || `Hotspot ${t.xPercent}%,${t.yPercent}%`}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        )}
                        <div>
                          <Label className="text-xs font-medium">Position & Size</Label>
                          <div className="grid grid-cols-2 gap-2 mt-1">
                            <div>
                              <Label className="text-[10px] text-muted-foreground">X %</Label>
                              <Input type="number" step="0.1" min={0} max={100} value={hotspot.xPercent} onChange={(e) => updateHotspotMutation.mutate({ hotspotId: selectedHotspot, data: { xPercent: parseFloat(e.target.value) || 0 } })} className="h-7 text-xs" />
                            </div>
                            <div>
                              <Label className="text-[10px] text-muted-foreground">Y %</Label>
                              <Input type="number" step="0.1" min={0} max={100} value={hotspot.yPercent} onChange={(e) => updateHotspotMutation.mutate({ hotspotId: selectedHotspot, data: { yPercent: parseFloat(e.target.value) || 0 } })} className="h-7 text-xs" />
                            </div>
                            <div>
                              <Label className="text-[10px] text-muted-foreground">Width %</Label>
                              <Input type="number" step="0.1" min={2} max={50} value={hotspot.widthPercent || 10} onChange={(e) => updateHotspotMutation.mutate({ hotspotId: selectedHotspot, data: { widthPercent: parseFloat(e.target.value) || 10 } })} className="h-7 text-xs" />
                            </div>
                            <div>
                              <Label className="text-[10px] text-muted-foreground">Height %</Label>
                              <Input type="number" step="0.1" min={2} max={50} value={hotspot.heightPercent || 8} onChange={(e) => updateHotspotMutation.mutate({ hotspotId: selectedHotspot, data: { heightPercent: parseFloat(e.target.value) || 8 } })} className="h-7 text-xs" />
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Correct Answer</Label>
                          <Switch checked={hotspot.isCorrect || false} onCheckedChange={(v) => updateHotspotMutation.mutate({ hotspotId: selectedHotspot, data: { isCorrect: v } })} />
                        </div>
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Required</Label>
                          <Switch checked={hotspot.isRequired || false} onCheckedChange={(v) => updateHotspotMutation.mutate({ hotspotId: selectedHotspot, data: { isRequired: v } })} />
                        </div>
                        <div>
                          <Label className="text-xs">Feedback (Correct)</Label>
                          <DebouncedTextarea value={hotspot.feedbackCorrect || ""} onSave={(v) => updateHotspotMutation.mutate({ hotspotId: selectedHotspot, data: { feedbackCorrect: v } })} placeholder="Great job!" className="text-xs" rows={2} />
                        </div>
                        <div>
                          <Label className="text-xs">Feedback (Incorrect)</Label>
                          <DebouncedTextarea value={hotspot.feedbackIncorrect || ""} onSave={(v) => updateHotspotMutation.mutate({ hotspotId: selectedHotspot, data: { feedbackIncorrect: v } })} placeholder="Try again..." className="text-xs" rows={2} />
                        </div>
                        {simulation.enableVoiceOver && (
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <Label className="text-xs flex items-center gap-1"><Volume2 className="h-3 w-3" /> Voice-Over</Label>
                              {(hotspot as any).voiceOverUrl && (
                                <Button variant="ghost" size="sm" className="h-5 px-2 text-[10px] gap-1"
                                  onClick={() => { const a = new Audio((hotspot as any).voiceOverUrl); a.play(); }}>
                                  <Headphones className="h-3 w-3" /> Play
                                </Button>
                              )}
                            </div>
                            <DebouncedTextarea value={hotspot.voiceOverText || ""} onSave={(v) => updateHotspotMutation.mutate({ hotspotId: selectedHotspot, data: { voiceOverText: v } })} placeholder="Narration text..." className="text-xs" rows={2} />
                          </div>
                        )}
                        <Button variant="destructive" size="sm" className="w-full" onClick={() => setConfirmDeleteHotspot(selectedHotspot)}>
                          <Trash2 className="h-3 w-3 mr-1" /> Delete Hotspot
                        </Button>
                        <Separator />
                      </>
                    );
                  })()}

                  {/* ─── Step Properties (always shown) ─── */}
                  <div className="flex items-center gap-1.5 mb-1">
                    <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Step Details</Label>
                  </div>
                  <div>
                    <Label className="text-xs">Title</Label>
                    <DebouncedInput
                      value={currentStep.title || ""}
                      onSave={(v) => updateStepMutation.mutate({ stepId: currentStep.stepId, data: { title: v } })}
                      placeholder="Step title"
                      className="h-8 text-sm"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Instructions</Label>
                    <DebouncedTextarea
                      value={currentStep.instructions || ""}
                      onSave={(v) => updateStepMutation.mutate({ stepId: currentStep.stepId, data: { instructions: v } })}
                      placeholder="Instructions for the learner (e.g., 'Click on the Submit button')"
                      className="text-xs"
                      rows={3}
                    />
                  </div>
                  {simulation.enableVoiceOver && (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <Label className="text-xs text-muted-foreground flex items-center gap-1">
                          <Volume2 className="h-3 w-3" /> Voice-Over Script
                        </Label>
                        {(currentStep as any).voiceOverUrl && (
                          <Button variant="ghost" size="sm" className="h-5 px-2 text-[10px] gap-1"
                            onClick={() => { const a = new Audio((currentStep as any).voiceOverUrl); a.play(); }}>
                            <Headphones className="h-3 w-3" /> Play
                          </Button>
                        )}
                      </div>
                      <DebouncedTextarea
                        value={currentStep.voiceOverText || ""}
                        onSave={(v) => updateStepMutation.mutate({ stepId: currentStep.stepId, data: { voiceOverText: v } })}
                        placeholder="Voice narration for this step..."
                        className="text-xs"
                        rows={2}
                      />
                    </div>
                  )}
                  {simulation.showHints && (
                    <div>
                      <Label className="text-xs text-muted-foreground flex items-center gap-1">
                        <Lightbulb className="h-3 w-3" /> Hint Text
                      </Label>
                      <DebouncedTextarea
                        value={currentStep.hintText || ""}
                        onSave={(v) => updateStepMutation.mutate({ stepId: currentStep.stepId, data: { hintText: v } })}
                        placeholder="Hint shown after wrong attempts..."
                        className="text-xs"
                        rows={2}
                      />
                    </div>
                  )}
                  <div>
                    <Label className="text-xs">Success Message</Label>
                    <DebouncedTextarea
                      value={currentStep.successMessage || ""}
                      onSave={(v) => updateStepMutation.mutate({ stepId: currentStep.stepId, data: { successMessage: v } })}
                      placeholder="Correct! Well done."
                      className="text-xs"
                      rows={1}
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Failure Message</Label>
                    <DebouncedTextarea
                      value={currentStep.failureMessage || ""}
                      onSave={(v) => updateStepMutation.mutate({ stepId: currentStep.stepId, data: { failureMessage: v } })}
                      placeholder="Not quite. Try again!"
                      className="text-xs"
                      rows={1}
                    />
                  </div>
                </div>
              </ScrollArea>
            </div>
          )}
        </div>
      )}

      {/* ─── Dialogs ─────────────────────────────────────────────────── */}

      <Dialog open={isAddingStep} onOpenChange={setIsAddingStep}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add New Step</DialogTitle></DialogHeader>
          <AddStepForm onSubmit={(data) => createStepMutation.mutate(data)} isPending={createStepMutation.isPending} />
        </DialogContent>
      </Dialog>

      <Dialog open={editingSettings} onOpenChange={setEditingSettings}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Simulation Settings</DialogTitle></DialogHeader>
          <SimulationSettingsForm simulation={simulation} onSave={(data) => { updateSimMutation.mutate(data); setEditingSettings(false); }} />
        </DialogContent>
      </Dialog>

      {/* Confirm delete step */}
      <Dialog open={!!confirmDeleteStep} onOpenChange={(open) => !open && setConfirmDeleteStep(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-destructive" /> Delete Step</DialogTitle>
            <DialogDescription>This will delete the step and all its hotspots. This cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDeleteStep(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => confirmDeleteStep && deleteStepMutation.mutate(confirmDeleteStep)} disabled={deleteStepMutation.isPending}>
              {deleteStepMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Trash2 className="h-4 w-4 mr-1" />} Delete Step
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm delete hotspot */}
      <Dialog open={!!confirmDeleteHotspot} onOpenChange={(open) => !open && setConfirmDeleteHotspot(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-destructive" /> Delete Hotspot</DialogTitle>
            <DialogDescription>Remove this hotspot from the step?</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDeleteHotspot(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => confirmDeleteHotspot && deleteHotspotMutation.mutate(confirmDeleteHotspot)} disabled={deleteHotspotMutation.isPending}>
              {deleteHotspotMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Trash2 className="h-4 w-4 mr-1" />} Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── Debounced Input (saves on blur/enter, not every keystroke) ──────────────

function DebouncedInput({ value, onSave, ...props }: { value: string; onSave: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "onBlur" | "value">) {
  const [local, setLocal] = useState(value);
  useEffect(() => { setLocal(value); }, [value]);
  return (
    <Input
      {...props}
      value={local}
      onChange={(e) => setLocal(e.target.value)}
      onBlur={() => { if (local !== value) onSave(local); }}
      onKeyDown={(e) => { if (e.key === "Enter") { e.currentTarget.blur(); } }}
    />
  );
}

function DebouncedTextarea({ value, onSave, ...props }: { value: string; onSave: (v: string) => void } & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange" | "onBlur" | "value">) {
  const [local, setLocal] = useState(value);
  useEffect(() => { setLocal(value); }, [value]);
  return (
    <Textarea
      {...props}
      value={local}
      onChange={(e) => setLocal(e.target.value)}
      onBlur={() => { if (local !== value) onSave(local); }}
    />
  );
}

// ─── Add Step Form ──────────────────────────────────────────────────────────

function AddStepForm({ onSubmit, isPending }: { onSubmit: (data: { title: string; instructions?: string; screenshotUrl?: string }) => void; isPending: boolean }) {
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [screenshotUrl, setScreenshotUrl] = useState("");

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="step-title">Step Title</Label>
        <Input id="step-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Click the Submit button" />
      </div>
      <div>
        <Label htmlFor="step-instructions">Instructions</Label>
        <Textarea id="step-instructions" value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="Detailed instructions for the learner..." />
      </div>
      <div>
        <Label>Screenshot (optional)</Label>
        <MediaPicker
          value={screenshotUrl ? { url: screenshotUrl, type: "url" } : undefined}
          onChange={(value) => setScreenshotUrl(value.url)}
          accept={["image"]}
          title="Select Screenshot"
          placeholder="Upload or select screenshot"
        />
      </div>
      <DialogFooter>
        <Button onClick={() => onSubmit({ title, instructions, screenshotUrl })} disabled={!title.trim() || isPending}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null} Add Step
        </Button>
      </DialogFooter>
    </div>
  );
}

// ─── Hotspot Properties Panel ───────────────────────────────────────────────

function HotspotPropertiesPanel({
  hotspot,
  allHotspots,
  onUpdate,
  onDelete,
  onClose,
}: {
  hotspot: SimulationHotspot;
  allHotspots: SimulationHotspot[];
  onUpdate: (data: Partial<SimulationHotspot>) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const availableDropTargets = allHotspots.filter(h => h.hotspotId !== hotspot.hotspotId);

  return (
    <div className="w-64 flex-shrink-0 flex flex-col bg-muted/30 rounded-lg overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 border-b bg-background">
        <span className="text-sm font-semibold">Hotspot Properties</span>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onClose}>
          <XCircle className="h-4 w-4" />
        </Button>
      </div>
      <ScrollArea className="flex-1">
        <div className="p-3 space-y-3">
          <div>
            <Label className="text-xs">Label</Label>
            <DebouncedInput value={hotspot.label || ""} onSave={(v) => onUpdate({ label: v })} placeholder="e.g., Submit Button" className="h-8 text-sm" />
          </div>

          <div>
            <Label className="text-xs">Type</Label>
            <Select value={hotspot.hotspotType || "click"} onValueChange={(v) => onUpdate({ hotspotType: v as any, dropTargetId: v !== "drag" ? null : hotspot.dropTargetId })}>
              <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="click">Click</SelectItem>
                <SelectItem value="type">Type Text</SelectItem>
                <SelectItem value="select">Select Option</SelectItem>
                <SelectItem value="drag">Drag & Drop</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {hotspot.hotspotType === "type" && (
            <div>
              <Label className="text-xs">Expected Input</Label>
              <DebouncedInput value={hotspot.expectedValue || ""} onSave={(v) => onUpdate({ expectedValue: v })} placeholder="Expected text..." className="h-8 text-sm" />
            </div>
          )}

          {hotspot.hotspotType === "drag" && (
            <div>
              <Label className="text-xs">Drop Target</Label>
              <Select value={hotspot.dropTargetId || "none"} onValueChange={(v) => onUpdate({ dropTargetId: v === "none" ? null : v })}>
                <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="Select drop target..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No target</SelectItem>
                  {availableDropTargets.map((t) => (
                    <SelectItem key={t.hotspotId} value={t.hotspotId}>{t.label || `Hotspot ${t.xPercent}%,${t.yPercent}%`}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <Separator />

          {/* Position & Size controls */}
          <div>
            <Label className="text-xs font-medium">Position & Size</Label>
            <div className="grid grid-cols-2 gap-2 mt-1">
              <div>
                <Label className="text-[10px] text-muted-foreground">X %</Label>
                <Input type="number" step="0.1" min={0} max={100} value={hotspot.xPercent} onChange={(e) => onUpdate({ xPercent: parseFloat(e.target.value) || 0 })} className="h-7 text-xs" />
              </div>
              <div>
                <Label className="text-[10px] text-muted-foreground">Y %</Label>
                <Input type="number" step="0.1" min={0} max={100} value={hotspot.yPercent} onChange={(e) => onUpdate({ yPercent: parseFloat(e.target.value) || 0 })} className="h-7 text-xs" />
              </div>
              <div>
                <Label className="text-[10px] text-muted-foreground">Width %</Label>
                <Input type="number" step="0.1" min={2} max={50} value={hotspot.widthPercent || 10} onChange={(e) => onUpdate({ widthPercent: parseFloat(e.target.value) || 10 })} className="h-7 text-xs" />
              </div>
              <div>
                <Label className="text-[10px] text-muted-foreground">Height %</Label>
                <Input type="number" step="0.1" min={2} max={50} value={hotspot.heightPercent || 8} onChange={(e) => onUpdate({ heightPercent: parseFloat(e.target.value) || 8 })} className="h-7 text-xs" />
              </div>
            </div>
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <Label className="text-xs">Correct Answer</Label>
            <Switch checked={hotspot.isCorrect || false} onCheckedChange={(v) => onUpdate({ isCorrect: v })} />
          </div>

          <div className="flex items-center justify-between">
            <Label className="text-xs">Required</Label>
            <Switch checked={hotspot.isRequired || false} onCheckedChange={(v) => onUpdate({ isRequired: v })} />
          </div>

          <Separator />

          <div>
            <Label className="text-xs">Feedback (Correct)</Label>
            <DebouncedTextarea value={hotspot.feedbackCorrect || ""} onSave={(v) => onUpdate({ feedbackCorrect: v })} placeholder="Great job!" className="text-xs" rows={2} />
          </div>

          <div>
            <Label className="text-xs">Feedback (Incorrect)</Label>
            <DebouncedTextarea value={hotspot.feedbackIncorrect || ""} onSave={(v) => onUpdate({ feedbackIncorrect: v })} placeholder="Try again..." className="text-xs" rows={2} />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <Label className="text-xs flex items-center gap-1"><Volume2 className="h-3 w-3" /> Voice-Over</Label>
              {(hotspot as any).voiceOverUrl && (
                <Button variant="ghost" size="sm" className="h-5 px-2 text-[10px] gap-1"
                  onClick={() => { const a = new Audio((hotspot as any).voiceOverUrl); a.play(); }}>
                  <Headphones className="h-3 w-3" /> Play
                </Button>
              )}
            </div>
            <DebouncedTextarea value={hotspot.voiceOverText || ""} onSave={(v) => onUpdate({ voiceOverText: v })} placeholder="Narration text..." className="text-xs" rows={2} />
          </div>

          <Button variant="destructive" size="sm" className="w-full" onClick={onDelete}>
            <Trash2 className="h-3 w-3 mr-1" /> Delete Hotspot
          </Button>
        </div>
      </ScrollArea>
    </div>
  );
}

// ─── Simulation Settings Form ───────────────────────────────────────────────

function SimulationSettingsForm({ simulation, onSave }: { simulation: Simulation; onSave: (data: Partial<Simulation>) => void }) {
  const [title, setTitle] = useState(simulation.title);
  const [description, setDescription] = useState(simulation.description || "");
  const [category, setCategory] = useState(simulation.category || "");
  const [passingScore, setPassingScore] = useState(simulation.passingScore || 80);
  const [pointsReward, setPointsReward] = useState(simulation.pointsReward || 100);
  const [maxAttempts, setMaxAttempts] = useState(simulation.maxAttempts || 0);
  const [showHints, setShowHints] = useState(simulation.showHints ?? true);
  const [showFeedback, setShowFeedback] = useState(simulation.showFeedback ?? true);
  const [enableVoiceOver, setEnableVoiceOver] = useState(simulation.enableVoiceOver ?? false);
  const [voiceOverSpeed, setVoiceOverSpeed] = useState(simulation.voiceOverSpeed || 100);

  return (
    <div className="space-y-4">
      <div>
        <Label>Title</Label>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div>
        <Label>Description</Label>
        <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div>
        <Label>Category</Label>
        <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g., Software Training" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Passing Score (%)</Label>
          <Input type="number" min={0} max={100} value={passingScore} onChange={(e) => setPassingScore(parseInt(e.target.value))} />
        </div>
        <div>
          <Label>Points Reward</Label>
          <Input type="number" min={0} value={pointsReward} onChange={(e) => setPointsReward(parseInt(e.target.value))} />
        </div>
      </div>
      <div>
        <Label>Max Attempts (0 = unlimited)</Label>
        <Input type="number" min={0} value={maxAttempts} onChange={(e) => setMaxAttempts(parseInt(e.target.value))} />
      </div>
      <div className="flex items-center justify-between">
        <Label>Show Hints</Label>
        <Switch checked={showHints} onCheckedChange={setShowHints} />
      </div>
      <div className="flex items-center justify-between">
        <Label>Show Feedback</Label>
        <Switch checked={showFeedback} onCheckedChange={setShowFeedback} />
      </div>
      <Separator />
      <div className="flex items-center justify-between">
        <Label className="flex items-center gap-2"><Volume2 className="h-4 w-4" /> Enable Voice-Over</Label>
        <Switch checked={enableVoiceOver} onCheckedChange={setEnableVoiceOver} />
      </div>
      {enableVoiceOver && (
        <div>
          <Label>Voice Speed ({voiceOverSpeed}%)</Label>
          <Input type="range" min={50} max={200} step={10} value={voiceOverSpeed} onChange={(e) => setVoiceOverSpeed(parseInt(e.target.value))} className="w-full" />
          <div className="flex justify-between text-xs text-muted-foreground mt-1"><span>Slow</span><span>Normal</span><span>Fast</span></div>
        </div>
      )}
      <DialogFooter>
        <Button onClick={() => onSave({ title, description, category, passingScore, pointsReward, maxAttempts, showHints, showFeedback, enableVoiceOver, voiceOverSpeed })}>
          Save Settings
        </Button>
      </DialogFooter>
    </div>
  );
}
