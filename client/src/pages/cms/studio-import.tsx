import { useState, useMemo, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CloudDownload,
  Search,
  Package,
  Layers,
  FileCode,
  CheckCircle2,
  XCircle,
  ArrowRight,
  ArrowLeft,
  Loader2,
  ClipboardCheck,
  BadgeCheck,
  Tags,
  Eye,
  AlertTriangle,
  History,
  Circle,
  BookOpen,
  RefreshCw,
} from "lucide-react";

interface StudioProject {
  vvid: string;
  title: string;
  description?: string;
  status: string;
  version: number;
  estimatedDurationMins?: number;
  difficulty?: string;
  createdAt?: string;
  updatedAt?: string;
  importedToLMS?: boolean;
  importedVersion?: number | null;
  importStatus?: string | null;
  existingUnitId?: string | null;
}

interface CMSProduct {
  productId: string;
  title: string;
  productKey: string;
  status: string;
}

interface CMSModule {
  moduleId: string;
  title: string;
  moduleKey: string;
  status: string;
}

type Step = "select" | "projects" | "preview";

export default function StudioImport() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Wizard step
  const [step, setStep] = useState<Step>("select");

  // Step 1 — Product & Module selection
  const [selectedProductId, setSelectedProductId] = useState("");
  const [selectedModuleId, setSelectedModuleId] = useState("");
  const [unitTitle, setUnitTitle] = useState("");

  // Step 2 — Studio project selection
  const [search, setSearch] = useState("");
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set());

  // Step 3 — Preview & overrides
  const [previewData, setPreviewData] = useState<any>(null);
  const [skipBadge, setSkipBadge] = useState(false);
  const [skipAssessment, setSkipAssessment] = useState(false);
  const [removedTopics, setRemovedTopics] = useState<Set<string>>(new Set());
  const [removedSkills, setRemovedSkills] = useState<Set<string>>(new Set());

  // History view
  const [showHistory, setShowHistory] = useState(false);

  // Queries
  const { data: products, isLoading: loadingProducts } = useQuery<CMSProduct[]>({
    queryKey: ["/api/cms/products"],
  });

  const { data: modules, isLoading: loadingModules } = useQuery<CMSModule[]>({
    queryKey: ["/api/cms/modules"],
  });

  const { data: studioProjects, isLoading: loadingStudio, error: studioError } = useQuery<any>({
    queryKey: ["/api/cms/studio/projects", search],
    queryFn: async () => {
      const params = new URLSearchParams({ status: "published" });
      if (search) params.set("search", search);
      const res = await fetch(`/api/cms/studio/projects?${params}`, { credentials: "include" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Error ${res.status}`);
      }
      return res.json();
    },
    enabled: step === "projects",
  });

  const { data: importHistory } = useQuery<any[]>({
    queryKey: ["/api/cms/studio/imports"],
    enabled: showHistory,
  });

  const projectsList: StudioProject[] = useMemo(() => {
    if (!studioProjects) return [];
    return studioProjects.projects || studioProjects || [];
  }, [studioProjects]);

  // Preview mutation
  const previewMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/cms/studio/import/preview", {
        productId: selectedProductId,
        moduleId: selectedModuleId,
        studioProjectIds: Array.from(selectedProjects),
        unitTitle: unitTitle || undefined,
      });
    },
    onSuccess: (data: any) => {
      setPreviewData(data.preview);
      setStep("preview");
    },
    onError: (error: Error) => {
      toast({ title: "Preview failed", description: error.message, variant: "destructive" });
    },
  });

  // ── Import progress state ──
  interface ImportStep {
    step: number;
    label: string;
    detail?: string;
    status: "pending" | "active" | "done";
  }

  const IMPORT_STEP_LABELS = [
    "Validating import request",
    "Creating Learning Unit",
    "Creating content blocks",
    "Building assessment",
    "Creating achievement badge",
    "Linking taxonomy",
    "Recording import",
  ];

  const [importProgress, setImportProgress] = useState<ImportStep[]>([]);
  const [importRunning, setImportRunning] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importComplete, setImportComplete] = useState(false);
  const [importMessage, setImportMessage] = useState("");

  const startImport = useCallback(async () => {
    // Initialize all steps as pending
    const initialSteps: ImportStep[] = IMPORT_STEP_LABELS.map((label, i) => ({
      step: i,
      label,
      status: "pending" as const,
    }));
    // Mark step 0 as active
    initialSteps[0].status = "active";
    setImportProgress(initialSteps);
    setImportRunning(true);
    setImportError(null);
    setImportComplete(false);
    setImportMessage("");

    try {
      const body = JSON.stringify({
        productId: selectedProductId,
        moduleId: selectedModuleId,
        studioProjectIds: Array.from(selectedProjects),
        preview: previewData,
        overrides: {
          unitTitle: unitTitle || undefined,
          skipBadge,
          skipAssessment,
          removedTopics: Array.from(removedTopics),
          removedSkills: Array.from(removedSkills),
        },
      });

      const response = await fetch("/api/cms/studio/import/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        credentials: "include",
      });

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response stream");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const event = JSON.parse(line.slice(6));

            if (event.type === "progress") {
              setImportProgress(prev => prev.map(s => {
                if (s.step < event.step) return { ...s, status: "done" };
                if (s.step === event.step) return { ...s, status: "active", label: event.label, detail: event.detail };
                return s;
              }));
            } else if (event.type === "complete") {
              setImportProgress(prev => prev.map(s => ({ ...s, status: "done" as const })));
              setImportComplete(true);
              setImportMessage(event.message || "Import completed successfully");
              // Invalidate queries
              queryClient.invalidateQueries({ queryKey: ["/api/cms/studio"] });
              queryClient.invalidateQueries({ queryKey: ["/api/cms/units"] });
              queryClient.invalidateQueries({ queryKey: ["/api/cms/assessments"] });
              queryClient.invalidateQueries({ queryKey: ["/api/cms/badges"] });
            } else if (event.type === "error") {
              setImportError(event.error);
            }
          } catch { /* non-JSON line */ }
        }
      }
    } catch (err: any) {
      setImportError(err.message || "Import failed");
    } finally {
      setImportRunning(false);
    }
  }, [selectedProductId, selectedModuleId, selectedProjects, previewData, unitTitle, skipBadge, skipAssessment, removedTopics, removedSkills, queryClient]);

  const closeProgressAndReset = useCallback(() => {
    setImportProgress([]);
    setImportComplete(false);
    setImportError(null);
    setImportMessage("");
    if (importComplete) {
      setStep("select");
      setSelectedProjects(new Set());
      setPreviewData(null);
      setSkipBadge(false);
      setSkipAssessment(false);
      setRemovedTopics(new Set());
      setRemovedSkills(new Set());
    }
  }, [importComplete]);

  const toggleProject = (vvid: string) => {
    setSelectedProjects((prev) => {
      const next = new Set(prev);
      if (next.has(vvid)) next.delete(vvid);
      else next.add(vvid);
      return next;
    });
  };

  const canProceedToProjects = selectedProductId && selectedModuleId;
  const canProceedToPreview = selectedProjects.size > 0;

  // ──────── RENDER ──────── //

  return (
    <div className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <CloudDownload className="h-6 w-6" />
            Studio Import
          </h1>
          <p className="text-muted-foreground mt-1">
            Import SCORM content, assessments, and badges from LMS Video Studio projects
          </p>
        </div>
        <Button
          variant={showHistory ? "default" : "outline"}
          size="sm"
          onClick={() => setShowHistory(!showHistory)}
        >
          <History className="h-4 w-4 mr-1" />
          Import History
        </Button>
      </div>

      {/* History panel */}
      {showHistory && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Import History</CardTitle>
          </CardHeader>
          <CardContent>
            {!importHistory || importHistory.length === 0 ? (
              <p className="text-muted-foreground text-sm">No imports yet.</p>
            ) : (
              <div className="space-y-2">
                {importHistory.map((imp: any) => (
                  <div
                    key={imp.importId}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div>
                      <p className="font-medium">{imp.studioProjectTitle || imp.studioProjectId}</p>
                      <p className="text-xs text-muted-foreground">
                        Version {imp.studioVersion} &bull; Unit: {imp.unitId?.slice(0, 8)}...
                        &bull; {new Date(imp.importedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <Badge variant={imp.importStatus === "completed" ? "default" : "destructive"}>
                      {imp.importStatus}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step indicators */}
      <div className="flex items-center gap-4">
        {[
          { key: "select" as const, num: 1, label: "Select Product & Module" },
          { key: "projects" as const, num: 2, label: "Choose Studio Projects" },
          { key: "preview" as const, num: 3, label: "Preview & Confirm" },
        ].map((s, i) => (
          <div key={s.key} className="flex items-center gap-2">
            {i > 0 && <ArrowRight className="h-4 w-4 text-muted-foreground" />}
            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                step === s.key
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-background text-foreground flex items-center justify-center text-xs font-bold">
                {s.num}
              </span>
              {s.label}
            </div>
          </div>
        ))}
      </div>

      {/* ── STEP 1: Select Product & Module ── */}
      {step === "select" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Select Target Product & Module
            </CardTitle>
            <CardDescription>
              Choose where the imported content will be placed in the content hierarchy
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Product</Label>
                {loadingProducts ? (
                  <Skeleton className="h-10 w-full" />
                ) : (
                  <Select value={selectedProductId} onValueChange={setSelectedProductId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a product..." />
                    </SelectTrigger>
                    <SelectContent>
                      {products
                        ?.filter((p: CMSProduct) => p.status === "published" || p.status === "draft")
                        .map((p: CMSProduct) => (
                          <SelectItem key={p.productId} value={p.productId}>
                            <span className="flex items-center gap-2"><Package className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{p.title}<span className={`h-1.5 w-1.5 rounded-full shrink-0 ${p.status === "published" ? "bg-green-500" : "bg-amber-500"}`} /></span>
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              <div className="space-y-2">
                <Label>Module</Label>
                {loadingModules ? (
                  <Skeleton className="h-10 w-full" />
                ) : (
                  <Select value={selectedModuleId} onValueChange={setSelectedModuleId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a module..." />
                    </SelectTrigger>
                    <SelectContent>
                      {modules?.map((m: CMSModule) => (
                        <SelectItem key={m.moduleId} value={m.moduleId}>
                          <span className="flex items-center gap-2"><BookOpen className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{m.title}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Learning Unit Title (optional — auto-generated from project name if blank)</Label>
              <Input
                placeholder="e.g. Mutual Fund Basics"
                value={unitTitle}
                onChange={(e) => setUnitTitle(e.target.value)}
              />
            </div>

            <div className="flex justify-end">
              <Button
                disabled={!canProceedToProjects}
                onClick={() => setStep("projects")}
              >
                Next: Select Studio Projects
                <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── STEP 2: Choose Studio Projects ── */}
      {step === "projects" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Layers className="h-5 w-5" />
              Choose Studio Projects
            </CardTitle>
            <CardDescription>
              Select one or more published projects from LMS Video Studio to import as SCORM blocks
            </CardDescription>
            {/* Context banner — selected product, module, LU */}
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              <Badge variant="outline" className="gap-1"><Package className="h-3 w-3" />{products?.find((p: CMSProduct) => p.productId === selectedProductId)?.title}</Badge>
              <ArrowRight className="h-3 w-3 text-muted-foreground" />
              <Badge variant="outline" className="gap-1"><BookOpen className="h-3 w-3" />{modules?.find((m: CMSModule) => m.moduleId === selectedModuleId)?.title}</Badge>
              {unitTitle && (
                <>
                  <ArrowRight className="h-3 w-3 text-muted-foreground" />
                  <Badge variant="outline" className="gap-1"><FileCode className="h-3 w-3" />{unitTitle}</Badge>
                </>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Search bar + refresh */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search projects..."
                  className="pl-9"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <Button
                variant="outline"
                size="icon"
                disabled={loadingStudio}
                onClick={() => queryClient.invalidateQueries({ queryKey: ["/api/cms/studio/projects"] })}
                title="Refresh projects from Studio"
              >
                <RefreshCw className={`h-4 w-4 ${loadingStudio ? "animate-spin" : ""}`} />
              </Button>
            </div>

            {/* Error state */}
            {studioError && (
              <div className="p-4 bg-destructive/10 text-destructive rounded-lg flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 flex-shrink-0" />
                <div>
                  <p className="font-medium">Unable to connect to Studio API</p>
                  <p className="text-sm">{(studioError as Error).message}</p>
                </div>
              </div>
            )}

            {/* Loading state */}
            {loadingStudio && (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-20 w-full" />
                ))}
              </div>
            )}

            {/* Projects grid */}
            {!loadingStudio && !studioError && projectsList.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <CloudDownload className="h-10 w-10 mx-auto mb-2 opacity-40" />
                <p>No published projects found in LMS Video Studio</p>
              </div>
            )}

            {!loadingStudio && projectsList.length > 0 && (
              <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                {projectsList.map((project) => {
                  const isSelected = selectedProjects.has(project.vvid);
                  const alreadyImported = project.importedToLMS && project.importStatus === "completed";

                  return (
                    <div
                      key={project.vvid}
                      className={`flex items-center gap-3 p-3 border rounded-lg transition-colors ${
                        previewMutation.isPending
                          ? "opacity-60 cursor-not-allowed"
                          : isSelected
                          ? "border-primary bg-primary/5 cursor-pointer"
                          : alreadyImported
                          ? "border-green-200 bg-green-50 dark:bg-green-950/20 cursor-default"
                          : "hover:bg-muted/50 cursor-pointer"
                      }`}
                      onClick={() => !alreadyImported && !previewMutation.isPending && toggleProject(project.vvid)}
                    >
                      <Checkbox
                        checked={isSelected}
                        disabled={!!alreadyImported || previewMutation.isPending}
                        onCheckedChange={() => toggleProject(project.vvid)}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium truncate">{project.title}</p>
                          {alreadyImported && (
                            <Badge variant="secondary" className="text-xs">
                              <CheckCircle2 className="h-3 w-3 mr-1" />
                              Imported v{project.importedVersion}
                            </Badge>
                          )}
                        </div>
                        {project.description && (
                          <p className="text-sm text-muted-foreground truncate">{project.description}</p>
                        )}
                        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                          {project.estimatedDurationMins && (
                            <span>{project.estimatedDurationMins} min</span>
                          )}
                          {project.difficulty && (
                            <Badge variant="outline" className="text-xs py-0">
                              {project.difficulty}
                            </Badge>
                          )}
                          <span>v{project.version}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <Separator />

            <div className="flex items-center justify-between">
              <Button variant="outline" onClick={() => setStep("select")}>
                <ArrowLeft className="mr-1 h-4 w-4" />
                Back
              </Button>
              <div className="flex items-center gap-3">
                <span className="text-sm text-muted-foreground">
                  {selectedProjects.size} project{selectedProjects.size !== 1 ? "s" : ""} selected
                </span>
                <Button
                  disabled={!canProceedToPreview || previewMutation.isPending}
                  onClick={() => previewMutation.mutate()}
                >
                  {previewMutation.isPending ? (
                    <>
                      <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                      Generating preview...
                    </>
                  ) : (
                    <>
                      <Eye className="mr-1 h-4 w-4" />
                      Preview Import
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── STEP 3: Preview & Confirm ── */}
      {step === "preview" && previewData && (
        <div className="space-y-4">
          {/* Summary card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                Import Preview
              </CardTitle>
              <CardDescription>
                Review everything that will be created. Toggle sections on or off, then confirm.
              </CardDescription>
              {/* Context banner — selected product, module, LU */}
              <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                <Badge variant="outline" className="gap-1"><Package className="h-3 w-3" />{products?.find((p: CMSProduct) => p.productId === selectedProductId)?.title}</Badge>
                <ArrowRight className="h-3 w-3 text-muted-foreground" />
                <Badge variant="outline" className="gap-1"><BookOpen className="h-3 w-3" />{modules?.find((m: CMSModule) => m.moduleId === selectedModuleId)?.title}</Badge>
                <ArrowRight className="h-3 w-3 text-muted-foreground" />
                <Badge variant="outline" className="gap-1"><FileCode className="h-3 w-3" />{unitTitle || previewData.learningUnit?.title || "Auto-generated"}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 md:grid-cols-4">
                {[
                  { label: "Learning Unit", count: 1, icon: FileCode },
                  { label: "SCORM Blocks", count: previewData.summary?.breakdown?.scormAssets || 0, icon: Package },
                  { label: "Questions", count: previewData.summary?.breakdown?.assessmentQuestions || 0, icon: ClipboardCheck },
                  {
                    label: "New Topics + Skills",
                    count:
                      (previewData.summary?.breakdown?.topics || 0) +
                      (previewData.summary?.breakdown?.skills || 0),
                    icon: Tags,
                  },
                ].map(({ label, count, icon: Icon }) => (
                  <div key={label} className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                    <Icon className="h-5 w-5 text-primary" />
                    <div>
                      <p className="text-lg font-bold">{count}</p>
                      <p className="text-xs text-muted-foreground">{label}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Unit title override */}
          <Card>
            <CardContent className="pt-6 space-y-3">
              <Label>Learning Unit Title</Label>
              <Input
                value={unitTitle || previewData.learningUnit?.title || ""}
                onChange={(e) => setUnitTitle(e.target.value)}
              />
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <Badge variant="outline">{previewData.learningUnit?.unitType}</Badge>
                <Badge variant="outline">{previewData.learningUnit?.difficulty}</Badge>
                <span>{previewData.learningUnit?.estimatedDurationMins} min</span>
              </div>
            </CardContent>
          </Card>

          {/* Toggle sections */}
          <Accordion type="multiple" defaultValue={["assessment", "badge", "taxonomy"]} className="space-y-2">
            {/* Assessment */}
            {previewData.assessment && (
              <AccordionItem value="assessment" className="border rounded-lg px-4">
                <AccordionTrigger className="hover:no-underline">
                  <div className="flex items-center gap-2">
                    <ClipboardCheck className="h-4 w-4" />
                    <span>Assessment — {previewData.assessment.questionCount} questions</span>
                    <Switch
                      checked={!skipAssessment}
                      onCheckedChange={(v) => setSkipAssessment(!v)}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  {skipAssessment ? (
                    <p className="text-sm text-muted-foreground italic">Assessment creation skipped</p>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center gap-4 text-sm">
                        <span>Passing: {previewData.assessment.passingScore}%</span>
                        {previewData.assessment.timeLimit && (
                          <span>Time limit: {previewData.assessment.timeLimit} min</span>
                        )}
                        <span>Shuffle: {previewData.assessment.shuffleQuestions ? "Yes" : "No"}</span>
                      </div>
                      <div className="space-y-1 max-h-[400px] overflow-y-auto">
                        {previewData.assessment.questions?.map((q: any, idx: number) => (
                          <div key={idx} className="py-2 border-b last:border-0">
                            <div className="flex items-center gap-2 text-sm">
                              <Badge variant="outline" className="text-xs shrink-0">
                                {q.type}
                              </Badge>
                              {q.difficulty && (
                                <Badge variant="secondary" className="text-xs shrink-0">
                                  {q.difficulty}
                                </Badge>
                              )}
                              <span className="font-medium">{q.text}</span>
                            </div>
                            {q.options?.length > 0 && (
                              <div className="ml-6 mt-1 space-y-0.5">
                                {q.options.map((opt: any, oi: number) => {
                                  const optText = typeof opt === "string" ? opt : (opt.text || opt.label || opt.value || "");
                                  const isCorrect = typeof opt === "object"
                                    ? (opt.isCorrect || opt.correct)
                                    : (q.correctAnswer === oi || q.correctAnswer === optText);
                                  return (
                                    <div key={oi} className={`text-xs flex items-center gap-1.5 ${isCorrect ? "text-green-600 dark:text-green-400 font-medium" : "text-muted-foreground"}`}>
                                      {isCorrect ? <CheckCircle2 className="h-3 w-3 shrink-0" /> : <span className="w-3 h-3 shrink-0 inline-block rounded-full border border-muted-foreground/40" />}
                                      {optText}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                            {q.explanation && (
                              <p className="ml-6 mt-1 text-xs text-muted-foreground italic">💡 {q.explanation}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </AccordionContent>
              </AccordionItem>
            )}

            {/* Badge */}
            <AccordionItem value="badge" className="border rounded-lg px-4">
              <AccordionTrigger className="hover:no-underline">
                <div className="flex items-center gap-2">
                  <BadgeCheck className="h-4 w-4" />
                  <span>Badge {previewData.badge ? `— ${previewData.badge.title}` : "(AI generation pending)"}</span>
                  <Switch
                    checked={!skipBadge}
                    onCheckedChange={(v) => setSkipBadge(!v)}
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
              </AccordionTrigger>
              <AccordionContent>
                {skipBadge ? (
                  <p className="text-sm text-muted-foreground italic">Badge creation skipped</p>
                ) : previewData.badge ? (
                  <div className="flex gap-6 items-start">
                    {/* Badge visual */}
                    <div className="flex-shrink-0">
                      <div
                        className="w-20 h-20 rounded-full flex items-center justify-center shadow-lg border-4"
                        style={{
                          background: `linear-gradient(135deg, ${previewData.badge.colors?.[0] || '#1a365d'}, ${previewData.badge.colors?.[1] || '#63b3ed'})`,
                          borderColor: previewData.badge.colors?.[0] || '#1a365d',
                        }}
                      >
                        <BadgeCheck className="h-10 w-10 text-white drop-shadow" />
                      </div>
                      <p className="text-xs text-center mt-1.5 font-medium">{previewData.badge.shape}</p>
                    </div>
                    {/* Badge details */}
                    <div className="flex-1 space-y-2">
                      <h4 className="font-semibold text-base">{previewData.badge.title}</h4>
                      <p className="text-sm text-muted-foreground">{previewData.badge.description}</p>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge className="capitalize">{previewData.badge.tier}</Badge>
                        <Badge variant="secondary">{previewData.badge.category?.replace(/_/g, ' ')}</Badge>
                        <Badge variant="outline">{previewData.badge.points} pts</Badge>
                      </div>
                      {previewData.badge.colors && (
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-muted-foreground text-xs">Colors:</span>
                          {previewData.badge.colors.map((c: string, i: number) => (
                            <span key={i} className="inline-flex items-center gap-1">
                              <span className="w-4 h-4 rounded-full border" style={{ backgroundColor: c }} />
                              <span className="text-xs text-muted-foreground">{c}</span>
                            </span>
                          ))}
                        </div>
                      )}
                      {previewData.badge.rules && (
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <span className="text-muted-foreground text-xs">Award rules:</span>
                          {previewData.badge.rules.map((r: string, i: number) => (
                            <Badge key={i} variant="outline" className="text-xs">{r.replace(/_/g, ' ')}</Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="py-2 text-sm text-muted-foreground flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-yellow-500" />
                    AI badge generation unavailable. A basic badge will be created on import.
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>

            {/* Taxonomy */}
            <AccordionItem value="taxonomy" className="border rounded-lg px-4">
              <AccordionTrigger className="hover:no-underline">
                <div className="flex items-center gap-2">
                  <Tags className="h-4 w-4" />
                  <span>
                    Taxonomy {previewData.taxonomy
                      ? `— ${previewData.taxonomy.topics?.length || 0} topics, ${previewData.taxonomy.skills?.length || 0} skills`
                      : "(AI generation pending)"}
                  </span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="space-y-3">
                {!previewData.taxonomy ? (
                  <div className="py-2 text-sm text-muted-foreground flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-yellow-500" />
                    AI taxonomy generation unavailable. No topics or skills will be auto-linked.
                  </div>
                ) : (<>
                  {/* Topics */}
                  {previewData.taxonomy.topics?.length > 0 && (
                    <div>
                      <p className="text-sm font-medium mb-2">Topics</p>
                      <div className="flex flex-wrap gap-2">
                        {previewData.taxonomy.topics.map((t: any) => {
                          const isRemoved = removedTopics.has(t.name);
                          return (
                            <Badge
                              key={t.name}
                              variant={isRemoved ? "outline" : t.action === "reuse" ? "secondary" : "default"}
                              className={`cursor-pointer select-none ${isRemoved ? "line-through opacity-50" : ""}`}
                              onClick={() => {
                                const next = new Set(removedTopics);
                                if (next.has(t.name)) next.delete(t.name);
                                else next.add(t.name);
                                setRemovedTopics(next);
                              }}
                            >
                              {t.action === "reuse" ? "↻ " : "+ "}
                              {t.name}
                              {isRemoved && <XCircle className="h-3 w-3 ml-1" />}
                            </Badge>
                          );
                        })}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Click to toggle. ↻ = reuse existing, + = create new
                      </p>
                    </div>
                  )}

                  {/* Skills */}
                  {previewData.taxonomy.skills?.length > 0 && (
                    <div>
                      <p className="text-sm font-medium mb-2">Skills</p>
                      <div className="flex flex-wrap gap-2">
                        {previewData.taxonomy.skills.map((s: any) => {
                          const isRemoved = removedSkills.has(s.name);
                          return (
                            <Badge
                              key={s.name}
                              variant={isRemoved ? "outline" : s.action === "reuse" ? "secondary" : "default"}
                              className={`cursor-pointer select-none ${isRemoved ? "line-through opacity-50" : ""}`}
                              onClick={() => {
                                const next = new Set(removedSkills);
                                if (next.has(s.name)) next.delete(s.name);
                                else next.add(s.name);
                                setRemovedSkills(next);
                              }}
                            >
                              {s.action === "reuse" ? "↻ " : "+ "}
                              {s.name}
                              {s.proficiencyLevel && ` (${s.proficiencyLevel})`}
                              {isRemoved && <XCircle className="h-3 w-3 ml-1" />}
                            </Badge>
                          );
                        })}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Click to toggle. ↻ = reuse existing, + = create new
                      </p>
                    </div>
                  )}

                  {/* Tags */}
                  {previewData.taxonomy.tags?.length > 0 && (
                    <div>
                      <p className="text-sm font-medium mb-1">Tags</p>
                      <div className="flex flex-wrap gap-1">
                        {previewData.taxonomy.tags.map((tag: string) => (
                          <Badge key={tag} variant="outline" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </>)}
              </AccordionContent>
            </AccordionItem>
          </Accordion>

          {/* SCORM blocks summary */}
          {previewData.scormAssets?.length > 0 && (
            <Card>
              <CardContent className="pt-6">
                <p className="font-medium mb-2">SCORM Packages ({previewData.scormAssets.length})</p>
                <div className="space-y-2">
                  {previewData.scormAssets.map((a: any) => (
                    <div key={a.studioProjectId} className="flex items-center gap-2 text-sm p-2 bg-muted/50 rounded">
                      <Package className="h-4 w-4" />
                      <span>{a.fileName}</span>
                      <Badge variant="outline" className="text-xs">{a.scormVersion}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Actions */}
          <div className="flex items-center justify-between pt-2">
            <Button variant="outline" onClick={() => setStep("projects")} disabled={importRunning}>
              <ArrowLeft className="mr-1 h-4 w-4" />
              Back to Projects
            </Button>
            <Button
              size="lg"
              disabled={importRunning}
              onClick={startImport}
            >
              <CheckCircle2 className="mr-2 h-4 w-4" />
              Confirm Import
            </Button>
          </div>
        </div>
      )}

      {/* ── Import Progress Modal ── */}
      <Dialog
        open={importProgress.length > 0}
        onOpenChange={() => { if (!importRunning) closeProgressAndReset(); }}
      >
        <DialogContent
          className="sm:max-w-md"
          onPointerDownOutside={e => { if (importRunning) e.preventDefault(); }}
          onEscapeKeyDown={e => { if (importRunning) e.preventDefault(); }}
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {importComplete ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  Import Complete
                </>
              ) : importError ? (
                <>
                  <XCircle className="h-5 w-5 text-red-600" />
                  Import Failed
                </>
              ) : (
                <>
                  <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                  Importing from Studio...
                </>
              )}
            </DialogTitle>
          </DialogHeader>

          <div className="py-4 space-y-1">
            {importProgress.map((s) => (
              <div
                key={s.step}
                className={`flex items-start gap-3 py-2 px-3 rounded-lg transition-all duration-300 ${
                  s.status === "active" ? "bg-blue-50 dark:bg-blue-950/30" :
                  s.status === "done" ? "bg-green-50/50 dark:bg-green-950/20" :
                  "opacity-50"
                }`}
              >
                <div className="mt-0.5 flex-shrink-0">
                  {s.status === "done" ? (
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                  ) : s.status === "active" ? (
                    <Loader2 className="h-4 w-4 text-blue-600 animate-spin" />
                  ) : (
                    <Circle className="h-4 w-4 text-muted-foreground/40" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm leading-tight ${
                    s.status === "active" ? "font-medium text-blue-900 dark:text-blue-100" :
                    s.status === "done" ? "text-green-800 dark:text-green-200" :
                    "text-muted-foreground"
                  }`}>
                    {s.label}
                  </p>
                  {s.detail && s.status === "active" && (
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">{s.detail}</p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {importError && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800">
              <p className="text-sm text-red-800 dark:text-red-200">{importError}</p>
            </div>
          )}

          {importComplete && (
            <div className="p-3 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800">
              <p className="text-sm text-green-800 dark:text-green-200">{importMessage}</p>
            </div>
          )}

          {!importRunning && (
            <div className="flex justify-end pt-2">
              <Button onClick={closeProgressAndReset}>
                {importComplete ? "Done" : "Close"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
