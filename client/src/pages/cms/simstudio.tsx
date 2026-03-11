import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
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
    onSuccess: (data) => {
      setAvailableImages(data.images);
      setPackageTitle(data.title);
      setSelectedImages(new Set(data.images));
      // Use the resolved packageId from server (handles asset: prefix → real package)
      setResolvedPackageId(data.packageId);
      setStep("select-images");
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error?.message || "Failed to load SCORM slides. The package may need processing.", variant: "destructive" });
    },
  });

  const generateMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/simulations/generate-from-scorm", {
        packageId: resolvedPackageId || selectedPackageId,
        selectedImages: Array.from(selectedImages),
      }) as { simulationId: string };
    },
    onSuccess: (data) => {
      toast({ title: "Success!", description: "AI simulation generated. Opening editor..." });
      onGenerated(data.simulationId);
      handleReset();
    },
    onError: (error: any) => {
      const msg = error?.message || "AI generation failed. Please try again.";
      // Extract JSON error from "500: {"error":"..."}" format
      let description = msg;
      try {
        const jsonMatch = msg.match(/\d+:\s*(\{.*\})/);
        if (jsonMatch) description = JSON.parse(jsonMatch[1]).error || msg;
      } catch {}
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
            Select a SCORM package from the list below. Both processed packages and unprocessed SCORM files from the Media Library are shown. The AI will analyze its content and generate an interactive simulation.
          </p>

          {scormPackages.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>No SCORM packages found.</p>
              <p className="text-xs mt-1">Upload a SCORM ZIP in the Asset Library first.</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[400px] overflow-auto">
              {scormPackages.map((pkg) => (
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
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {(pkg as any)._isAsset ? "Processing..." : ""}
                    </div>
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
                Select which slides to include as simulation steps ({selectedImages.size} of {availableImages.length} selected)
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={handleReset}>
              <ArrowLeft className="h-4 w-4 mr-1" /> Back
            </Button>
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedImages(new Set(availableImages))}
            >
              Select All
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedImages(new Set())}
            >
              Deselect All
            </Button>
          </div>

          <div className="grid grid-cols-3 gap-3 max-h-[350px] overflow-auto">
            {availableImages.map((img) => {
              const isSelected = selectedImages.has(img);
              const pkg = scormPackages.find(p => p.packageId === selectedPackageId || p.packageId === resolvedPackageId);
              const imageUrl = resolvedPackageId ? `/api/scorm-content/${resolvedPackageId}/${img}` : (pkg ? `/api/scorm-content/${pkg.packageId}/${img}` : "");
              return (
                <div
                  key={img}
                  className={`relative border-2 rounded-lg overflow-hidden cursor-pointer transition-all ${
                    isSelected ? "border-primary ring-2 ring-primary/20" : "border-muted hover:border-muted-foreground/30"
                  }`}
                  onClick={() => toggleImage(img)}
                >
                  <img
                    src={imageUrl}
                    alt={img}
                    className="w-full h-24 object-cover"
                    loading="lazy"
                  />
                  <div className="absolute top-1 right-1">
                    {isSelected && (
                      <div className="bg-primary text-primary-foreground rounded-full p-0.5">
                        <CheckCircle className="h-3 w-3" />
                      </div>
                    )}
                  </div>
                  <p className="text-[10px] text-muted-foreground p-1 truncate">{img.split("/").pop()}</p>
                </div>
              );
            })}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button
              onClick={handleGenerate}
              disabled={selectedImages.size === 0}
              className="bg-purple-600 hover:bg-purple-700"
            >
              <Wand2 className="h-4 w-4 mr-2" />
              Generate Simulation ({selectedImages.size} slides)
            </Button>
          </DialogFooter>
        </div>
      )}

      {step === "generating" && (
        <div className="text-center py-12 space-y-4">
          <Loader2 className="h-12 w-12 animate-spin mx-auto text-purple-500" />
          <div>
            <p className="font-medium text-lg">AI is generating your simulation...</p>
            <p className="text-sm text-muted-foreground mt-1">
              Analyzing SCORM content, placing hotspots, creating voice-over scripts.
              <br />This may take 15-30 seconds.
            </p>
          </div>
        </div>
      )}
    </DialogContent>
  );
}

function LinkToUnitDialog({ simulation, onClose }: { simulation: Simulation; onClose: () => void }) {
  const { toast } = useToast();
  const [selectedUnitId, setSelectedUnitId] = useState<string>("");
  const [isAssessment, setIsAssessment] = useState(false);
  const [isMandatory, setIsMandatory] = useState(true);

  const { data: units = [] } = useQuery<CMSLearningUnit[]>({
    queryKey: ["/api/cms/units"],
  });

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
    onError: () => {
      toast({ title: "Error", description: "Failed to link simulation", variant: "destructive" });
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
  });

  const linkedUnitIds = new Set(existingLinks.map(l => l.unitId));
  const availableUnits = units.filter(u => !linkedUnitIds.has(u.unitId));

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
              {existingLinks.map((link) => {
                const unit = units.find(u => u.unitId === link.unitId);
                return (
                  <div key={link.linkId} className="flex items-center justify-between p-2 bg-muted rounded-md">
                    <div className="flex items-center gap-2">
                      {link.isAssessment ? (
                        <ClipboardCheck className="h-4 w-4 text-orange-500" />
                      ) : (
                        <BookOpen className="h-4 w-4 text-blue-500" />
                      )}
                      <span className="text-sm">{unit?.title || "Unknown unit"}</span>
                      <Badge variant="outline" className="text-xs">
                        {link.isAssessment ? "Assessment" : "Practice"}
                      </Badge>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => unlinkMutation.mutate(link.linkId)}
                      data-testid={`button-unlink-${link.linkId}`}
                    >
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
            <SelectTrigger data-testid="select-unit">
              <SelectValue placeholder="Select a unit..." />
            </SelectTrigger>
            <SelectContent>
              {availableUnits.length === 0 ? (
                <SelectItem value="none" disabled>No available units</SelectItem>
              ) : (
                availableUnits.map((unit) => (
                  <SelectItem key={unit.unitId} value={unit.unitId}>
                    {unit.title}
                  </SelectItem>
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
              <Switch
                id="is-assessment"
                checked={isAssessment}
                onCheckedChange={setIsAssessment}
                data-testid="switch-is-assessment"
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="is-mandatory" className="text-sm font-medium">Mandatory</Label>
                <p className="text-xs text-muted-foreground">Learners must complete to progress</p>
              </div>
              <Switch
                id="is-mandatory"
                checked={isMandatory}
                onCheckedChange={setIsMandatory}
                data-testid="switch-is-mandatory"
              />
            </div>
          </div>
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>Done</Button>
        <Button
          onClick={() => linkMutation.mutate({ unitId: selectedUnitId, isAssessment, isMandatory })}
          disabled={!selectedUnitId || linkMutation.isPending}
          data-testid="button-confirm-link"
        >
          <Link className="h-4 w-4 mr-2" />
          Link to Unit
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

export default function SimStudioPage() {
  const { toast } = useToast();
  const [selectedSimulation, setSelectedSimulation] = useState<string | null>(null);
  const [linkingSimulation, setLinkingSimulation] = useState<Simulation | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isAIGenerating, setIsAIGenerating] = useState(false);
  const [newSimTitle, setNewSimTitle] = useState("");
  const [newSimDescription, setNewSimDescription] = useState("");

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
      toast({ title: "Success", description: "Simulation created successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create simulation", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/simulations/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/simulations"] });
      toast({ title: "Deleted", description: "Simulation deleted" });
    },
  });

  if (selectedSimulation) {
    return (
      <SimulationEditor
        simulationId={selectedSimulation}
        onBack={() => setSelectedSimulation(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">SimStudio</h1>
          <p className="text-muted-foreground">Create interactive click-through training simulations</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setIsAIGenerating(true)}
            className="border-purple-300 text-purple-700 hover:bg-purple-50"
          >
            <Wand2 className="h-4 w-4 mr-2" />
            AI Generate from SCORM
          </Button>
          <Dialog open={isCreating} onOpenChange={setIsCreating}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-simulation">
              <Plus className="h-4 w-4 mr-2" />
              New Simulation
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Simulation</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="sim-title">Title</Label>
                <Input
                  id="sim-title"
                  value={newSimTitle}
                  onChange={(e) => setNewSimTitle(e.target.value)}
                  placeholder="Enter simulation title"
                  data-testid="input-simulation-title"
                />
              </div>
              <div>
                <Label htmlFor="sim-desc">Description</Label>
                <Textarea
                  id="sim-desc"
                  value={newSimDescription}
                  onChange={(e) => setNewSimDescription(e.target.value)}
                  placeholder="Describe what learners will practice..."
                  data-testid="input-simulation-description"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreating(false)}>Cancel</Button>
              <Button
                onClick={() => createMutation.mutate({ title: newSimTitle, description: newSimDescription })}
                disabled={!newSimTitle.trim() || createMutation.isPending}
                data-testid="button-confirm-create-simulation"
              >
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
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-5 bg-muted rounded w-3/4" />
                <div className="h-4 bg-muted rounded w-1/2 mt-2" />
              </CardHeader>
              <CardContent>
                <div className="h-32 bg-muted rounded" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : simulations.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Target className="h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">No Simulations Yet</h3>
            <p className="text-muted-foreground mb-4">Create your first interactive training simulation</p>
            <Button onClick={() => setIsCreating(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Simulation
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {simulations.map((sim) => (
            <Card key={sim.simulationId} className="hover-elevate cursor-pointer" data-testid={`card-simulation-${sim.simulationId}`}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg">{sim.title}</CardTitle>
                    {sim.category && (
                      <Badge variant="secondary" className="mt-1">{sim.category}</Badge>
                    )}
                  </div>
                  <Badge variant={sim.status === "published" ? "default" : "outline"}>
                    {sim.status || "draft"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                  {sim.description || "No description provided"}
                </p>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Layers className="h-4 w-4" />
                    {(sim as any).totalSteps || 0} steps
                  </span>
                  <span className="flex items-center gap-1">
                    <Target className="h-4 w-4" />
                    {sim.passingScore || 80}% to pass
                  </span>
                </div>
              </CardContent>
              <CardFooter className="gap-2">
                <Button 
                  variant="outline" 
                  className="flex-1" 
                  onClick={() => setSelectedSimulation(sim.simulationId)}
                  data-testid={`button-edit-simulation-${sim.simulationId}`}
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => setLinkingSimulation(sim)}
                  data-testid={`button-link-simulation-${sim.simulationId}`}
                >
                  <Link className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(sim.simulationId)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Link to Unit Dialog */}
      <Dialog open={!!linkingSimulation} onOpenChange={(open) => !open && setLinkingSimulation(null)}>
        {linkingSimulation && (
          <LinkToUnitDialog 
            simulation={linkingSimulation} 
            onClose={() => setLinkingSimulation(null)} 
          />
        )}
      </Dialog>

      {/* AI Generate from SCORM Dialog */}
      <Dialog open={isAIGenerating} onOpenChange={setIsAIGenerating}>
        {isAIGenerating && (
          <AIGenerateDialog
            open={isAIGenerating}
            onClose={() => setIsAIGenerating(false)}
            onGenerated={(simulationId) => {
              setIsAIGenerating(false);
              queryClient.invalidateQueries({ queryKey: ["/api/simulations"] });
              setSelectedSimulation(simulationId);
            }}
          />
        )}
      </Dialog>
    </div>
  );
}

function SimulationEditor({ simulationId, onBack }: { simulationId: string; onBack: () => void }) {
  const { toast } = useToast();
  const [selectedStepIndex, setSelectedStepIndex] = useState(0);
  const [isAddingStep, setIsAddingStep] = useState(false);
  const [editingSettings, setEditingSettings] = useState(false);
  const [hotspotMode, setHotspotMode] = useState<"select" | "add">("select");
  const [selectedHotspot, setSelectedHotspot] = useState<string | null>(null);
  const [generatingAudio, setGeneratingAudio] = useState(false);
  const audioRef = useState<HTMLAudioElement | null>(null);

  const { data: simulation, isLoading } = useQuery<SimulationWithSteps>({
    queryKey: ["/api/simulations", simulationId, "full"],
    queryFn: async () => {
      const res = await fetch(`/api/simulations/${simulationId}/full`);
      if (!res.ok) throw new Error("Failed to fetch simulation");
      return res.json();
    },
  });

  const updateSimMutation = useMutation({
    mutationFn: async (data: Partial<Simulation>) => {
      return await apiRequest("PUT", `/api/simulations/${simulationId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/simulations", simulationId, "full"] });
      toast({ title: "Saved", description: "Simulation updated" });
    },
  });

  const createStepMutation = useMutation({
    mutationFn: async (data: { title: string; instructions?: string; screenshotUrl?: string }) => {
      const orderIndex = simulation?.steps?.length || 0;
      return await apiRequest("POST", `/api/simulations/${simulationId}/steps`, { ...data, orderIndex });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/simulations", simulationId, "full"] });
      setIsAddingStep(false);
      toast({ title: "Success", description: "Step added" });
    },
  });

  const updateStepMutation = useMutation({
    mutationFn: async ({ stepId, data }: { stepId: string; data: Partial<SimulationStep> }) => {
      return await apiRequest("PUT", `/api/simulation-steps/${stepId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/simulations", simulationId, "full"] });
    },
  });

  const deleteStepMutation = useMutation({
    mutationFn: async (stepId: string) => {
      return await apiRequest("DELETE", `/api/simulation-steps/${stepId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/simulations", simulationId, "full"] });
      setSelectedStepIndex(0);
    },
  });

  const createHotspotMutation = useMutation({
    mutationFn: async ({ stepId, data }: { stepId: string; data: Partial<SimulationHotspot> }) => {
      return await apiRequest("POST", `/api/simulation-steps/${stepId}/hotspots`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/simulations", simulationId, "full"] });
      setHotspotMode("select");
    },
  });

  const updateHotspotMutation = useMutation({
    mutationFn: async ({ hotspotId, data }: { hotspotId: string; data: Partial<SimulationHotspot> }) => {
      return await apiRequest("PUT", `/api/simulation-hotspots/${hotspotId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/simulations", simulationId, "full"] });
    },
  });

  const deleteHotspotMutation = useMutation({
    mutationFn: async (hotspotId: string) => {
      return await apiRequest("DELETE", `/api/simulation-hotspots/${hotspotId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/simulations", simulationId, "full"] });
      setSelectedHotspot(null);
    },
  });

  const publishMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("PUT", `/api/simulations/${simulationId}`, { status: "published" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/simulations", simulationId, "full"] });
      toast({ title: "Published!", description: "Simulation is now live for learners" });
    },
  });

  const generateAudioMutation = useMutation({
    mutationFn: async (voice?: string) => {
      setGeneratingAudio(true);
      return await apiRequest("POST", `/api/simulations/${simulationId}/generate-audio`, { voice: voice || "nova" }) as {
        stepsGenerated: number;
        hotspotsGenerated: number;
      };
    },
    onSuccess: (data) => {
      setGeneratingAudio(false);
      queryClient.invalidateQueries({ queryKey: ["/api/simulations", simulationId, "full"] });
      toast({ title: "Audio Generated!", description: `Generated ${data.stepsGenerated} step + ${data.hotspotsGenerated} hotspot audio files` });
    },
    onError: (error: any) => {
      setGeneratingAudio(false);
      toast({ title: "Error", description: error?.message || "Failed to generate audio", variant: "destructive" });
    },
  });

  if (isLoading || !simulation) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-muted-foreground">Loading simulation...</p>
        </div>
      </div>
    );
  }

  const currentStep = simulation.steps[selectedStepIndex];

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (hotspotMode !== "add" || !currentStep) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const xPercent = ((e.clientX - rect.left) / rect.width) * 100;
    const yPercent = ((e.clientY - rect.top) / rect.height) * 100;

    createHotspotMutation.mutate({
      stepId: currentStep.stepId,
      data: {
        xPercent: Math.round(xPercent),
        yPercent: Math.round(yPercent),
        widthPercent: 10,
        heightPercent: 8,
        hotspotType: "click",
        isCorrect: true,
        isRequired: true,
      },
    });
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={onBack}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{simulation.title}</h1>
            <p className="text-sm text-muted-foreground">
              {simulation.steps.length} steps | {simulation.status || "draft"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {simulation.enableVoiceOver && (
            <Button
              variant="outline"
              onClick={() => generateAudioMutation.mutate()}
              disabled={generatingAudio || simulation.steps.length === 0}
            >
              {generatingAudio ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Generating Audio...</>
              ) : (
                <><Headphones className="h-4 w-4 mr-2" /> Generate Audio</>
              )}
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => window.open(`/learn/simulations/${simulationId}`, '_blank')}
            disabled={simulation.steps.length === 0}
            title={simulation.steps.length === 0 ? "Add at least one step to preview" : "Preview as learner"}
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            Preview
          </Button>
          <Button variant="outline" onClick={() => setEditingSettings(true)}>
            <Settings className="h-4 w-4 mr-2" />
            Settings
          </Button>
          <Button 
            onClick={() => publishMutation.mutate()}
            disabled={simulation.status === "published" || simulation.steps.length === 0}
            data-testid="button-publish-simulation"
          >
            <Play className="h-4 w-4 mr-2" />
            {simulation.status === "published" ? "Published" : "Publish"}
          </Button>
        </div>
      </div>

      <div className="flex-1 flex gap-4 min-h-0">
        <div className="w-64 flex flex-col bg-muted/30 rounded-lg p-3">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold">Steps</h3>
            <Button size="sm" variant="ghost" onClick={() => setIsAddingStep(true)}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <ScrollArea className="flex-1">
            <div className="space-y-2">
              {simulation.steps.map((step, index) => (
                <div
                  key={step.stepId}
                  className={`p-3 rounded-md cursor-pointer transition-colors ${
                    index === selectedStepIndex
                      ? "bg-primary text-primary-foreground"
                      : "bg-background hover-elevate"
                  }`}
                  onClick={() => setSelectedStepIndex(index)}
                  data-testid={`step-item-${index}`}
                >
                  <div className="flex items-center gap-2">
                    <GripVertical className="h-4 w-4 opacity-50" />
                    <span className="text-sm font-medium">Step {index + 1}</span>
                    {step.hotspots?.length > 0 && (
                      <Badge variant="secondary" className="ml-auto text-xs">
                        {step.hotspots.length}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs mt-1 opacity-80 truncate">{step.title || "Untitled"}</p>
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>

        <div className="flex-1 flex flex-col min-h-0">
          {currentStep ? (
            <>
              <div className="flex items-center gap-2 mb-3">
                <Input
                  value={currentStep.title || ""}
                  onChange={(e) => updateStepMutation.mutate({ stepId: currentStep.stepId, data: { title: e.target.value } })}
                  placeholder="Step title"
                  className="flex-1"
                  data-testid="input-step-title"
                />
                <Button
                  variant={hotspotMode === "add" ? "default" : "outline"}
                  onClick={() => setHotspotMode(hotspotMode === "add" ? "select" : "add")}
                  data-testid="button-toggle-hotspot-mode"
                >
                  <Target className="h-4 w-4 mr-2" />
                  {hotspotMode === "add" ? "Adding Hotspot" : "Add Hotspot"}
                </Button>
                <Button variant="ghost" size="icon" onClick={() => deleteStepMutation.mutate(currentStep.stepId)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              <Textarea
                value={currentStep.instructions || ""}
                onChange={(e) => updateStepMutation.mutate({ stepId: currentStep.stepId, data: { instructions: e.target.value } })}
                placeholder="Enter instructions for this step (e.g., 'Click on the Submit button')"
                className="mb-3"
                data-testid="input-step-instruction"
              />

              {simulation.enableVoiceOver && (
                <div className="mb-3">
                  <div className="flex items-center justify-between mb-1">
                    <Label className="text-xs text-muted-foreground flex items-center gap-1">
                      <Volume2 className="h-3 w-3" /> Voice-Over Script
                    </Label>
                    {(currentStep as any).voiceOverUrl && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 px-2 text-xs gap-1"
                        onClick={() => {
                          const audio = new Audio((currentStep as any).voiceOverUrl);
                          audio.play();
                        }}
                      >
                        <Headphones className="h-3 w-3" /> Play Audio
                      </Button>
                    )}
                  </div>
                  <Textarea
                    value={currentStep.voiceOverText || ""}
                    onChange={(e) => updateStepMutation.mutate({ stepId: currentStep.stepId, data: { voiceOverText: e.target.value } })}
                    placeholder="Voice narration for this step (e.g., 'Now click the Submit button to proceed. We'll fill up the rest of the form automatically.')"
                    className="text-sm"
                    rows={2}
                    data-testid="input-step-voiceover"
                  />
                </div>
              )}

              {simulation.showHints && (
                <div className="mb-3">
                  <Label className="text-xs text-muted-foreground flex items-center gap-1 mb-1">
                    <Lightbulb className="h-3 w-3" /> Hint Text (shown after wrong attempts)
                  </Label>
                  <Textarea
                    value={currentStep.hintText || ""}
                    onChange={(e) => updateStepMutation.mutate({ stepId: currentStep.stepId, data: { hintText: e.target.value } })}
                    placeholder="Hint: Look for the blue Submit button at the bottom of the form."
                    className="text-sm"
                    rows={2}
                  />
                </div>
              )}

              <Card className="flex-1 overflow-hidden">
                <div 
                  className="relative w-full h-full bg-muted/50"
                  style={{ cursor: hotspotMode === "add" ? "crosshair" : "default" }}
                  onClick={handleCanvasClick}
                  data-testid="canvas-hotspot-editor"
                >
                  {currentStep.screenshotUrl ? (
                    <div className="relative w-full h-full">
                      <img
                        src={currentStep.screenshotUrl}
                        alt="Step screenshot"
                        className="w-full h-full object-contain"
                      />
                      <div className="absolute top-2 right-2">
                        <MediaPicker
                          value={{ url: currentStep.screenshotUrl, type: "url" }}
                          onChange={(value) => updateStepMutation.mutate({ stepId: currentStep.stepId, data: { screenshotUrl: value.url } })}
                          accept={["image"]}
                          title="Change Screenshot"
                        >
                          <Button size="sm" variant="secondary" data-testid="button-change-screenshot">
                            <ImageIcon className="h-4 w-4 mr-2" />
                            Change
                          </Button>
                        </MediaPicker>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <div className="text-center">
                        <ImageIcon className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                        <p className="text-muted-foreground mb-2">No screenshot uploaded</p>
                        <MediaPicker
                          onChange={(value) => updateStepMutation.mutate({ stepId: currentStep.stepId, data: { screenshotUrl: value.url } })}
                          accept={["image"]}
                          title="Select Screenshot"
                          placeholder="Upload or select screenshot"
                        />
                      </div>
                    </div>
                  )}

                  {currentStep.hotspots?.map((hotspot) => {
                    const isDragSource = hotspot.hotspotType === "drag" && hotspot.dropTargetId;
                    const isDropTarget = currentStep.hotspots.some(h => h.dropTargetId === hotspot.hotspotId);
                    return (
                      <div
                        key={hotspot.hotspotId}
                        className={`absolute border-2 rounded transition-colors cursor-pointer ${
                          selectedHotspot === hotspot.hotspotId
                            ? "border-blue-500 bg-blue-500/20"
                            : isDragSource
                            ? "border-purple-500 bg-purple-500/20 hover:bg-purple-500/30 border-dashed"
                            : isDropTarget
                            ? "border-orange-500 bg-orange-500/20 hover:bg-orange-500/30"
                            : hotspot.isCorrect
                            ? "border-green-500 bg-green-500/20 hover:bg-green-500/30"
                            : "border-red-500 bg-red-500/20 hover:bg-red-500/30"
                        }`}
                        style={{
                          left: `${hotspot.xPercent}%`,
                          top: `${hotspot.yPercent}%`,
                          width: `${hotspot.widthPercent || 10}%`,
                          height: `${hotspot.heightPercent || 8}%`,
                          transform: "translate(-50%, -50%)",
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedHotspot(hotspot.hotspotId);
                        }}
                        data-testid={`hotspot-${hotspot.hotspotId}`}
                      >
                        <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-xs font-medium whitespace-nowrap bg-background px-1 rounded flex items-center gap-1">
                          {isDragSource && <GripHorizontal className="h-3 w-3" />}
                          {isDropTarget && <Square className="h-3 w-3" />}
                          {hotspot.label || (isDragSource ? "Drag" : isDropTarget ? "Drop Target" : hotspot.isCorrect ? "Correct" : "Incorrect")}
                        </div>
                      </div>
                    );
                  })}

                  {hotspotMode === "add" && (
                    <div className="absolute inset-0 bg-primary/5 pointer-events-none flex items-center justify-center">
                      <Badge className="pointer-events-none">Click anywhere to add a hotspot</Badge>
                    </div>
                  )}
                </div>
              </Card>
            </>
          ) : (
            <Card className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <Layers className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-xl font-semibold mb-2">No Steps Yet</h3>
                <p className="text-muted-foreground mb-4">Add your first step to begin building the simulation</p>
                <Button onClick={() => setIsAddingStep(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add First Step
                </Button>
              </div>
            </Card>
          )}
        </div>

        {selectedHotspot && currentStep && (
          <HotspotPropertiesPanel
            hotspot={currentStep.hotspots.find((h) => h.hotspotId === selectedHotspot)!}
            allHotspots={currentStep.hotspots}
            onUpdate={(data) => updateHotspotMutation.mutate({ hotspotId: selectedHotspot, data })}
            onDelete={() => deleteHotspotMutation.mutate(selectedHotspot)}
            onClose={() => setSelectedHotspot(null)}
          />
        )}
      </div>

      <Dialog open={isAddingStep} onOpenChange={setIsAddingStep}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Step</DialogTitle>
          </DialogHeader>
          <AddStepForm
            onSubmit={(data) => createStepMutation.mutate(data)}
            isPending={createStepMutation.isPending}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={editingSettings} onOpenChange={setEditingSettings}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Simulation Settings</DialogTitle>
          </DialogHeader>
          <SimulationSettingsForm
            simulation={simulation}
            onSave={(data) => {
              updateSimMutation.mutate(data);
              setEditingSettings(false);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AddStepForm({ onSubmit, isPending }: { onSubmit: (data: { title: string; instructions?: string; screenshotUrl?: string }) => void; isPending: boolean }) {
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [screenshotUrl, setScreenshotUrl] = useState("");

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="step-title">Step Title</Label>
        <Input
          id="step-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g., Click the Submit button"
          data-testid="input-new-step-title"
        />
      </div>
      <div>
        <Label htmlFor="step-instructions">Instructions</Label>
        <Textarea
          id="step-instructions"
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          placeholder="Detailed instructions for the learner..."
        />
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
        <Button
          onClick={() => onSubmit({ title, instructions, screenshotUrl })}
          disabled={!title.trim() || isPending}
          data-testid="button-confirm-add-step"
        >
          Add Step
        </Button>
      </DialogFooter>
    </div>
  );
}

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
    <Card className="w-72">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm">Hotspot Properties</CardTitle>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <XCircle className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label htmlFor="hotspot-label">Label</Label>
          <Input
            id="hotspot-label"
            value={hotspot.label || ""}
            onChange={(e) => onUpdate({ label: e.target.value })}
            placeholder="e.g., Submit Button"
            data-testid="input-hotspot-label"
          />
        </div>

        <div>
          <Label htmlFor="hotspot-type">Hotspot Type</Label>
          <Select
            value={hotspot.hotspotType || "click"}
            onValueChange={(value) => onUpdate({ hotspotType: value as any, dropTargetId: value !== "drag" ? null : hotspot.dropTargetId })}
          >
            <SelectTrigger data-testid="select-hotspot-type">
              <SelectValue />
            </SelectTrigger>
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
            <Label htmlFor="expected-input">Expected Input</Label>
            <Input
              id="expected-input"
              value={hotspot.expectedValue || ""}
              onChange={(e) => onUpdate({ expectedValue: e.target.value })}
              placeholder="Expected text..."
            />
          </div>
        )}

        {hotspot.hotspotType === "drag" && (
          <div className="space-y-2">
            <Label htmlFor="drop-target">Drop Target</Label>
            <Select
              value={hotspot.dropTargetId || "none"}
              onValueChange={(value) => onUpdate({ dropTargetId: value === "none" ? null : value })}
            >
              <SelectTrigger data-testid="select-drop-target">
                <SelectValue placeholder="Select drop target..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No target selected</SelectItem>
                {availableDropTargets.map((target) => (
                  <SelectItem key={target.hotspotId} value={target.hotspotId}>
                    {target.label || `Hotspot at (${target.xPercent}%, ${target.yPercent}%)`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              First create another hotspot to use as the drop zone, then select it here.
            </p>
            {availableDropTargets.length === 0 && (
              <p className="text-xs text-orange-500">
                Add another hotspot first to use as the drop target.
              </p>
            )}
          </div>
        )}

        <div className="flex items-center justify-between">
          <Label htmlFor="is-correct">Correct Answer</Label>
          <Switch
            id="is-correct"
            checked={hotspot.isCorrect || false}
            onCheckedChange={(checked) => onUpdate({ isCorrect: checked })}
            data-testid="switch-hotspot-correct"
          />
        </div>

        <div className="flex items-center justify-between">
          <Label htmlFor="is-required">Required</Label>
          <Switch
            id="is-required"
            checked={hotspot.isRequired || false}
            onCheckedChange={(checked) => onUpdate({ isRequired: checked })}
          />
        </div>

        <Separator />

        <div>
          <Label htmlFor="feedback-correct">Feedback (Correct)</Label>
          <Textarea
            id="feedback-correct"
            value={hotspot.feedbackCorrect || ""}
            onChange={(e) => onUpdate({ feedbackCorrect: e.target.value })}
            placeholder="Great job! You clicked the right spot."
          />
        </div>

        <div>
          <Label htmlFor="feedback-incorrect">Feedback (Incorrect)</Label>
          <Textarea
            id="feedback-incorrect"
            value={hotspot.feedbackIncorrect || ""}
            onChange={(e) => onUpdate({ feedbackIncorrect: e.target.value })}
            placeholder="Try again. Look for..."
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <Label htmlFor="hotspot-voiceover" className="flex items-center gap-1">
              <Volume2 className="h-3 w-3" /> Voice-Over Text
            </Label>
            {(hotspot as any).voiceOverUrl && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs gap-1"
                onClick={() => {
                  const audio = new Audio((hotspot as any).voiceOverUrl);
                  audio.play();
                }}
              >
                <Headphones className="h-3 w-3" /> Play
              </Button>
            )}
          </div>
          <Textarea
            id="hotspot-voiceover"
            value={hotspot.voiceOverText || ""}
            onChange={(e) => onUpdate({ voiceOverText: e.target.value })}
            placeholder="Narration when this action is performed (e.g., 'Great! We'll fill up the rest of the form.')"
            className="text-sm"
            rows={2}
          />
        </div>

        <Button variant="destructive" className="w-full" onClick={onDelete} data-testid="button-delete-hotspot">
          <Trash2 className="h-4 w-4 mr-2" />
          Delete Hotspot
        </Button>
      </CardContent>
    </Card>
  );
}

function SimulationSettingsForm({
  simulation,
  onSave,
}: {
  simulation: Simulation;
  onSave: (data: Partial<Simulation>) => void;
}) {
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
        <Label htmlFor="settings-title">Title</Label>
        <Input id="settings-title" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>

      <div>
        <Label htmlFor="settings-description">Description</Label>
        <Textarea id="settings-description" value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>

      <div>
        <Label htmlFor="settings-category">Category</Label>
        <Input id="settings-category" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g., Software Training" />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="settings-passing">Passing Score (%)</Label>
          <Input id="settings-passing" type="number" min={0} max={100} value={passingScore} onChange={(e) => setPassingScore(parseInt(e.target.value))} />
        </div>
        <div>
          <Label htmlFor="settings-points">Points Reward</Label>
          <Input id="settings-points" type="number" min={0} value={pointsReward} onChange={(e) => setPointsReward(parseInt(e.target.value))} />
        </div>
      </div>

      <div>
        <Label htmlFor="settings-attempts">Max Attempts (0 = unlimited)</Label>
        <Input id="settings-attempts" type="number" min={0} value={maxAttempts} onChange={(e) => setMaxAttempts(parseInt(e.target.value))} />
      </div>

      <div className="flex items-center justify-between">
        <Label htmlFor="settings-hints">Show Hints</Label>
        <Switch id="settings-hints" checked={showHints} onCheckedChange={setShowHints} />
      </div>

      <div className="flex items-center justify-between">
        <Label htmlFor="settings-feedback">Show Feedback</Label>
        <Switch id="settings-feedback" checked={showFeedback} onCheckedChange={setShowFeedback} />
      </div>

      <Separator />

      <div className="flex items-center justify-between">
        <Label htmlFor="settings-voiceover" className="flex items-center gap-2">
          <Volume2 className="h-4 w-4" /> Enable Voice-Over
        </Label>
        <Switch id="settings-voiceover" checked={enableVoiceOver} onCheckedChange={setEnableVoiceOver} />
      </div>

      {enableVoiceOver && (
        <div>
          <Label htmlFor="settings-speed">Voice Speed ({voiceOverSpeed}%)</Label>
          <Input
            id="settings-speed"
            type="range"
            min={50}
            max={200}
            step={10}
            value={voiceOverSpeed}
            onChange={(e) => setVoiceOverSpeed(parseInt(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-muted-foreground mt-1">
            <span>Slow</span>
            <span>Normal</span>
            <span>Fast</span>
          </div>
        </div>
      )}

      <DialogFooter>
        <Button
          onClick={() => onSave({ title, description, category, passingScore, pointsReward, maxAttempts, showHints, showFeedback, enableVoiceOver, voiceOverSpeed })}
          data-testid="button-save-simulation-settings"
        >
          Save Settings
        </Button>
      </DialogFooter>
    </div>
  );
}
