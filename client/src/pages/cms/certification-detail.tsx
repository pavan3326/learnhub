import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  Award,
  Edit,
  Calendar,
  Clock,
  Plus,
  Trash2,
  CheckCircle,
  Target,
  BookOpen,
  GraduationCap,
  FileImage,
  Palette,
  Type,
  Eye,
  Sparkles,
  Loader2,
  Check,
  PenLine,
  LayoutTemplate,
  Download,
} from "lucide-react";
import { StatusWorkflow } from "@/components/cms/status-workflow";
import { VersionHistoryPanel } from "@/components/cms/version-history-panel";
import {
  CERTIFICATE_TEMPLATES,
  getTemplate,
  getDefaultTemplate,
  renderPreviewHTML,
  type CertificateTemplateConfig,
  type CertificateTemplate,
} from "@/lib/certificate-templates";

interface CMSCertification {
  certId: string;
  certKey: string;
  title: string;
  description: string | null;
  validityDays: number | null;
  certificateTemplateAssetId: string | null;
  templateId: string | null;
  templateConfig: CertificateTemplateConfig | null;
  status: string;
  versionNo: number;
  createdAt: string;
  updatedAt: string | null;
}

interface CMSCertificationRule {
  id: string;
  certId: string;
  ruleType: string;
  ruleParams: Record<string, any>;
}

const ruleTypeLabels: Record<string, { label: string; icon: any; description: string; requiresEntityId: boolean }> = {
  assessment_pass: { label: "Pass Assessment", icon: CheckCircle, description: "Learner must pass a specific assessment", requiresEntityId: true },
  unit_complete: { label: "Complete Unit", icon: BookOpen, description: "Learner must complete a specific unit", requiresEntityId: true },
  path_complete: { label: "Complete Path", icon: Target, description: "Learner must complete an entire learning path", requiresEntityId: true },
  product_complete: { label: "Complete Product", icon: GraduationCap, description: "Learner must complete all content in a product", requiresEntityId: true },
};

export default function CMSCertificationDetail() {
  const [, params] = useRoute("/cms/certifications/:id");
  const certId = params?.id;
  const { toast } = useToast();
  const [isAddRuleOpen, setIsAddRuleOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isTemplateStudioOpen, setIsTemplateStudioOpen] = useState(false);

  const updateCertMutation = useMutation({
    mutationFn: async (data: Record<string, any>) => {
      return apiRequest("PUT", `/api/cms/certifications/${certId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/certifications", certId] });
      toast({ title: "Certification updated" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to update", description: error.message, variant: "destructive" });
    },
  });

  const handleTemplateChange = (templateId: string, config: CertificateTemplateConfig) => {
    updateCertMutation.mutate({ templateId, templateConfig: config });
  };
  const [newRuleType, setNewRuleType] = useState<string>("");
  const [newRuleEntityId, setNewRuleEntityId] = useState("");

  const { data: cert, isLoading } = useQuery<CMSCertification>({
    queryKey: ["/api/cms/certifications", certId],
    enabled: !!certId,
  });

  const { data: rules = [], isLoading: rulesLoading } = useQuery<CMSCertificationRule[]>({
    queryKey: ["/api/cms/certifications", certId, "rules"],
    enabled: !!certId,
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
      return apiRequest("POST", `/api/cms/certifications/${certId}/rules`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/certifications", certId, "rules"] });
      setIsAddRuleOpen(false);
      setNewRuleType("");
      setNewRuleEntityId("");
      toast({ title: "Rule added", description: "Certification requirement rule has been added" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add rule", variant: "destructive" });
    },
  });

  const deleteRuleMutation = useMutation({
    mutationFn: async (ruleId: string) => {
      return apiRequest("DELETE", `/api/cms/certifications/${certId}/rules/${ruleId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/certifications", certId, "rules"] });
      toast({ title: "Rule removed", description: "Certification requirement rule has been removed" });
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

  if (!cert) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground">Certification not found</p>
        <Link href="/cms/certifications">
          <Button variant="outline" className="mt-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Certifications
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full" data-testid="cms-certification-detail">
      <div className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
      <div className="flex items-center flex-wrap gap-4">
        <Link href="/cms/certifications">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <Award className="h-6 w-6 text-amber-500" />
            <h1 className="text-2xl font-semibold" data-testid="text-cert-title">{cert.title}</h1>
            <StatusWorkflow 
              entityType="certifications" 
              entityId={certId!} 
              currentStatus={cert.status}
              queryKey={["/api/cms/certifications", certId]}
            />
          </div>
          <p className="text-muted-foreground">{cert.certKey}</p>
        </div>
        <Button variant="outline" data-testid="button-edit" onClick={() => setIsEditOpen(true)}>
          <Edit className="h-4 w-4 mr-2" />
          Edit Certification
        </Button>
      </div>

      {/* Edit Certification Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Certification</DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => {
            e.preventDefault();
            const formData = new FormData(e.currentTarget);
            updateCertMutation.mutate({
              title: formData.get("title") as string,
              certKey: formData.get("certKey") as string,
              description: formData.get("description") as string || null,
              validityDays: parseInt(formData.get("validityDays") as string) || null,
            }, { onSuccess: () => setIsEditOpen(false) });
          }} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-title">Title</Label>
              <Input id="edit-title" name="title" defaultValue={cert.title} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-certKey">Certification Key</Label>
              <Input id="edit-certKey" name="certKey" defaultValue={cert.certKey} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-validityDays">Validity (days)</Label>
              <Input id="edit-validityDays" name="validityDays" type="number" defaultValue={cert.validityDays ?? ""} placeholder="365" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea id="edit-description" name="description" defaultValue={cert.description || ""} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={updateCertMutation.isPending}>
                {updateCertMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Card>
        <CardHeader>
          <CardTitle>Certification Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {cert.description && (
            <div>
              <label className="text-sm font-medium">Description</label>
              <p className="text-muted-foreground">{cert.description}</p>
            </div>
          )}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="text-sm font-medium flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Validity
              </label>
              <p className="text-muted-foreground">
                {cert.validityDays ? `${cert.validityDays} days` : "No expiration"}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium">Version</label>
              <p className="text-muted-foreground">{cert.versionNo || 1}</p>
            </div>
            <div>
              <label className="text-sm font-medium flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Created
              </label>
              <p className="text-muted-foreground">{new Date(cert.createdAt).toLocaleDateString()}</p>
            </div>
            <div>
              <label className="text-sm font-medium">Updated</label>
              <p className="text-muted-foreground">
                {cert.updatedAt ? new Date(cert.updatedAt).toLocaleDateString() : "Never"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <LayoutTemplate className="h-5 w-5" />
              Certificate Template
            </CardTitle>
            <Button onClick={() => setIsTemplateStudioOpen(true)} className="gap-2">
              <Palette className="h-4 w-4" />
              {cert.templateId ? "Edit Template" : "Choose Template"}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {cert.templateId ? (
            <TemplatePreviewCard
              templateId={cert.templateId}
              config={cert.templateConfig || getTemplate(cert.templateId)?.defaultConfig || getDefaultTemplate().defaultConfig}
            />
          ) : (
            <div className="text-center py-8 text-muted-foreground border-2 border-dashed rounded-lg">
              <LayoutTemplate className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p className="font-medium">No template selected</p>
              <p className="text-sm">Choose a premium template to customize your certification's look</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Template Studio Dialog */}
      <TemplateStudioDialog
        open={isTemplateStudioOpen}
        onOpenChange={setIsTemplateStudioOpen}
        currentTemplateId={cert.templateId}
        currentConfig={cert.templateConfig}
        onSave={handleTemplateChange}
        isSaving={updateCertMutation.isPending}
      />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>Requirements</CardTitle>
            <CardDescription>
              Rules that learners must satisfy to earn this certification. All rules must be met (AND logic).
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
              <Award className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No requirements configured yet</p>
              <p className="text-sm">Add completion rules to define how learners earn this certification</p>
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
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <Icon className="h-5 w-5 text-primary" />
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
                            Are you sure you want to remove this requirement rule? Learners who haven't yet earned this certification may be affected.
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

      <VersionHistoryPanel
        entityType="certification"
        entityId={certId!}
        currentData={cert}
        onRestore={() => queryClient.invalidateQueries({ queryKey: ["/api/cms/certifications", certId] })}
      />

      <Dialog open={isAddRuleOpen} onOpenChange={setIsAddRuleOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Requirement Rule</DialogTitle>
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

// ─── Template Preview Card (shown on main page) ───────────────────────────

function TemplatePreviewCard({ templateId, config }: { templateId: string; config: CertificateTemplateConfig }) {
  const template = getTemplate(templateId);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const previewHTML = useMemo(() => renderPreviewHTML(templateId, config), [templateId, config]);

  useEffect(() => {
    if (iframeRef.current) {
      const doc = iframeRef.current.contentDocument;
      if (doc) {
        doc.open();
        doc.write(previewHTML);
        doc.close();
      }
    }
  }, [previewHTML]);

  if (!template) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <Badge variant="secondary">{template.name}</Badge>
        <span className="text-xs text-muted-foreground">{template.category}</span>
      </div>
      <div className="border rounded-lg overflow-hidden bg-muted/30">
        <iframe
          ref={iframeRef}
          className="w-full border-0 pointer-events-none"
          style={{ height: "260px", transform: "scale(0.85)", transformOrigin: "top center" }}
          title="Certificate preview"
          sandbox="allow-same-origin"
        />
      </div>
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded-full border" style={{ backgroundColor: config.primaryColor }} />
          Primary
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded-full border" style={{ backgroundColor: config.accentColor }} />
          Accent
        </span>
        <span>{config.fontFamily.split(",")[0].replace(/'/g, "")}</span>
        {config.signatoryName && <span>Signed by: {config.signatoryName}</span>}
      </div>
    </div>
  );
}

// ─── Template Studio Dialog (gallery + config editor + preview) ────────────

function TemplateStudioDialog({
  open,
  onOpenChange,
  currentTemplateId,
  currentConfig,
  onSave,
  isSaving,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  currentTemplateId: string | null;
  currentConfig: CertificateTemplateConfig | null;
  onSave: (templateId: string, config: CertificateTemplateConfig) => void;
  isSaving: boolean;
}) {
  const { toast } = useToast();
  const [selectedId, setSelectedId] = useState<string>(currentTemplateId || "");
  const [config, setConfig] = useState<CertificateTemplateConfig | null>(null);
  const [activeTab, setActiveTab] = useState<string>(currentTemplateId ? "customize" : "gallery");
  const [aiPrompt, setAiPrompt] = useState("");
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Initialize config when opening or selecting a new template
  useEffect(() => {
    if (open) {
      if (currentTemplateId && currentConfig) {
        setSelectedId(currentTemplateId);
        setConfig({ ...currentConfig });
        setActiveTab("customize");
      } else {
        setSelectedId("");
        setConfig(null);
        setActiveTab("gallery");
      }
    }
  }, [open, currentTemplateId, currentConfig]);

  const handleSelectTemplate = useCallback((templateId: string) => {
    const template = getTemplate(templateId);
    if (!template) return;
    setSelectedId(templateId);
    // Preserve org-level config if switching templates
    setConfig((prev) => ({
      ...template.defaultConfig,
      ...(prev && {
        organizationName: prev.organizationName,
        organizationLogoUrl: prev.organizationLogoUrl,
        signatoryName: prev.signatoryName,
        signatoryTitle: prev.signatoryTitle,
        signatorySignatureUrl: prev.signatorySignatureUrl,
        secondSignatoryName: prev.secondSignatoryName,
        secondSignatoryTitle: prev.secondSignatoryTitle,
        secondSignatorySignatureUrl: prev.secondSignatorySignatureUrl,
        showQrCode: prev.showQrCode,
        showExpiry: prev.showExpiry,
        showVerifyUrl: prev.showVerifyUrl,
      }),
    }));
    setActiveTab("customize");
  }, []);

  const updateConfig = useCallback((patch: Partial<CertificateTemplateConfig>) => {
    setConfig((prev) => prev ? { ...prev, ...patch } : null);
  }, []);

  // Live preview rendering
  const previewHTML = useMemo(() => {
    if (!selectedId || !config) return "";
    return renderPreviewHTML(selectedId, config);
  }, [selectedId, config]);

  useEffect(() => {
    if (iframeRef.current && previewHTML) {
      const doc = iframeRef.current.contentDocument;
      if (doc) {
        doc.open();
        doc.write(previewHTML);
        doc.close();
      }
    }
  }, [previewHTML]);

  const handleSave = () => {
    if (!selectedId || !config) return;
    onSave(selectedId, config);
    toast({ title: "Template saved", description: "Certificate template has been updated." });
    onOpenChange(false);
  };

  // AI Refine mutation
  const aiRefineMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/cms/ai/refine-certificate-template", {
        currentTemplateId: selectedId,
        currentConfig: config,
        instruction: aiPrompt,
      }) as { updatedConfig: Partial<CertificateTemplateConfig> };
    },
    onSuccess: (data: { updatedConfig: Partial<CertificateTemplateConfig> }) => {
      updateConfig(data.updatedConfig);
      setAiPrompt("");
      toast({ title: "Template refined", description: "AI has applied your styling changes." });
    },
    onError: (error: Error) => {
      toast({ title: "AI refinement failed", description: error.message, variant: "destructive" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[92vh] overflow-hidden flex flex-col p-0">
        <DialogHeader className="px-6 pt-6 pb-0">
          <DialogTitle className="flex items-center gap-2">
            <LayoutTemplate className="h-5 w-5 text-primary" />
            Certificate Template Studio
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
          <div className="px-6">
            <TabsList className="grid w-full grid-cols-3 mt-3">
              <TabsTrigger value="gallery" className="gap-1.5">
                <LayoutTemplate className="h-3.5 w-3.5" /> Gallery
              </TabsTrigger>
              <TabsTrigger value="customize" className="gap-1.5" disabled={!selectedId}>
                <Palette className="h-3.5 w-3.5" /> Customize
              </TabsTrigger>
              <TabsTrigger value="preview" className="gap-1.5" disabled={!selectedId}>
                <Eye className="h-3.5 w-3.5" /> Preview
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Gallery tab */}
          <TabsContent value="gallery" className="flex-1 overflow-auto px-6 pb-6 mt-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {CERTIFICATE_TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => handleSelectTemplate(t.id)}
                  className={`text-left rounded-xl border-2 overflow-hidden transition-all hover:shadow-lg hover:scale-[1.02] ${
                    selectedId === t.id ? "border-primary ring-2 ring-primary/20" : "border-transparent hover:border-border"
                  }`}
                >
                  {/* Color preview swatch */}
                  <div
                    className="h-28 relative flex items-center justify-center"
                    style={{ background: t.previewColors.bg }}
                  >
                    {/* Simulated cert layout */}
                    <div className="text-center px-3">
                      <div className="text-[7px] tracking-[2px] mb-1 opacity-60" style={{ color: t.previewColors.text }}>
                        CERTIFICATE
                      </div>
                      <div className="w-8 h-[1px] mx-auto mb-1" style={{ backgroundColor: t.previewColors.accent }} />
                      <div className="text-[9px] font-bold" style={{ color: t.previewColors.text }}>
                        Sample Name
                      </div>
                      <div className="text-[6px] mt-0.5" style={{ color: t.previewColors.accent }}>
                        "Certification Title"
                      </div>
                    </div>
                    {selectedId === t.id && (
                      <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                        <Check className="h-3 w-3 text-primary-foreground" />
                      </div>
                    )}
                  </div>
                  <div className="p-3 bg-background">
                    <p className="font-semibold text-sm">{t.name}</p>
                    <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{t.description}</p>
                    <Badge variant="outline" className="mt-2 text-[10px]">{t.category}</Badge>
                  </div>
                </button>
              ))}
            </div>
          </TabsContent>

          {/* Customize tab — config editor + live mini preview */}
          <TabsContent value="customize" className="flex-1 overflow-auto px-6 pb-6 mt-4">
            {selectedId && config && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left: config controls */}
                <div className="space-y-6">
                  {/* Colors */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold flex items-center gap-2">
                      <Palette className="h-4 w-4" /> Colors & Style
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs">Primary Color</Label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={config.primaryColor}
                            onChange={(e) => updateConfig({ primaryColor: e.target.value })}
                            className="w-8 h-8 rounded border cursor-pointer"
                          />
                          <Input
                            value={config.primaryColor}
                            onChange={(e) => updateConfig({ primaryColor: e.target.value })}
                            className="h-8 text-xs font-mono"
                          />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Accent Color</Label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={config.accentColor}
                            onChange={(e) => updateConfig({ accentColor: e.target.value })}
                            className="w-8 h-8 rounded border cursor-pointer"
                          />
                          <Input
                            value={config.accentColor}
                            onChange={(e) => updateConfig({ accentColor: e.target.value })}
                            className="h-8 text-xs font-mono"
                          />
                        </div>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Border Style</Label>
                      <Select value={config.borderStyle} onValueChange={(v: CertificateTemplateConfig["borderStyle"]) => updateConfig({ borderStyle: v })}>
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ornamental">Ornamental (double rule + corners)</SelectItem>
                          <SelectItem value="thin-rule">Thin Rule (subtle line)</SelectItem>
                          <SelectItem value="gradient">Gradient Strip (left accent)</SelectItem>
                          <SelectItem value="none">No Border</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Typography */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold flex items-center gap-2">
                      <Type className="h-4 w-4" /> Typography
                    </h3>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Font Family</Label>
                      <Select
                        value={config.fontFamily}
                        onValueChange={(v) => updateConfig({ fontFamily: v })}
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {[
                            { value: "'Playfair Display', serif", label: "Playfair Display (Elegant Serif)" },
                            { value: "'Cormorant Garamond', serif", label: "Cormorant Garamond (Classic Serif)" },
                            { value: "'Libre Baskerville', serif", label: "Libre Baskerville (Refined Serif)" },
                            { value: "'DM Serif Display', serif", label: "DM Serif Display (Bold Serif)" },
                            { value: "'Inter', sans-serif", label: "Inter (Clean Sans)" },
                            { value: "'Plus Jakarta Sans', sans-serif", label: "Plus Jakarta Sans (Modern Sans)" },
                            { value: "'Montserrat', sans-serif", label: "Montserrat (Strong Sans)" },
                            { value: "'Space Grotesk', sans-serif", label: "Space Grotesk (Tech Sans)" },
                            { value: "'DM Sans', sans-serif", label: "DM Sans (Versatile Sans)" },
                          ].map((f) => (
                            <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Header Text</Label>
                      <Input
                        value={config.customHeaderText}
                        onChange={(e) => updateConfig({ customHeaderText: e.target.value })}
                        className="h-8 text-xs"
                        placeholder="CERTIFICATE OF COMPLETION"
                      />
                    </div>
                  </div>

                  {/* Organization */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold flex items-center gap-2">
                      <Award className="h-4 w-4" /> Organization
                    </h3>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Organization Name</Label>
                      <Input
                        value={config.organizationName}
                        onChange={(e) => updateConfig({ organizationName: e.target.value })}
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Logo URL</Label>
                      <Input
                        value={config.organizationLogoUrl}
                        onChange={(e) => updateConfig({ organizationLogoUrl: e.target.value })}
                        className="h-8 text-xs"
                        placeholder="https://..."
                      />
                    </div>
                  </div>

                  {/* Signatories */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold flex items-center gap-2">
                      <PenLine className="h-4 w-4" /> Signatories
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs">Signatory 1 Name</Label>
                        <Input
                          value={config.signatoryName}
                          onChange={(e) => updateConfig({ signatoryName: e.target.value })}
                          className="h-8 text-xs"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Signatory 1 Title</Label>
                        <Input
                          value={config.signatoryTitle}
                          onChange={(e) => updateConfig({ signatoryTitle: e.target.value })}
                          className="h-8 text-xs"
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Signatory 1 Signature URL</Label>
                      <Input
                        value={config.signatorySignatureUrl}
                        onChange={(e) => updateConfig({ signatorySignatureUrl: e.target.value })}
                        className="h-8 text-xs"
                        placeholder="https://... (optional)"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs">Signatory 2 Name</Label>
                        <Input
                          value={config.secondSignatoryName}
                          onChange={(e) => updateConfig({ secondSignatoryName: e.target.value })}
                          className="h-8 text-xs"
                          placeholder="Optional"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Signatory 2 Title</Label>
                        <Input
                          value={config.secondSignatoryTitle}
                          onChange={(e) => updateConfig({ secondSignatoryTitle: e.target.value })}
                          className="h-8 text-xs"
                          placeholder="Optional"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Toggles */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold">Display Options</h3>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Switch checked={config.showQrCode} onCheckedChange={(v) => updateConfig({ showQrCode: v })} id="show-qr" />
                        <Label htmlFor="show-qr" className="text-xs">Show QR verification code</Label>
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch checked={config.showExpiry} onCheckedChange={(v) => updateConfig({ showExpiry: v })} id="show-expiry" />
                        <Label htmlFor="show-expiry" className="text-xs">Show expiry date</Label>
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch checked={config.showVerifyUrl} onCheckedChange={(v) => updateConfig({ showVerifyUrl: v })} id="show-verify" />
                        <Label htmlFor="show-verify" className="text-xs">Show verification URL</Label>
                      </div>
                    </div>
                  </div>

                  {/* AI Refine */}
                  <div className="space-y-3 p-4 bg-primary/5 rounded-lg border border-primary/10">
                    <h3 className="text-sm font-semibold flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-primary" /> AI Refine
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Describe how you'd like to tweak the design and AI will adjust the template config.
                    </p>
                    <Textarea
                      value={aiPrompt}
                      onChange={(e) => setAiPrompt(e.target.value)}
                      placeholder='e.g., "Make it more luxurious with gold tones" or "Use a modern sans-serif font with darker colors"'
                      rows={2}
                      className="resize-none text-xs"
                    />
                    <Button
                      size="sm"
                      className="w-full gap-1.5"
                      onClick={() => aiRefineMutation.mutate()}
                      disabled={aiPrompt.trim().length < 5 || aiRefineMutation.isPending}
                    >
                      {aiRefineMutation.isPending
                        ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Refining...</>
                        : <><Sparkles className="h-3.5 w-3.5" /> Apply AI Refinement</>
                      }
                    </Button>
                  </div>
                </div>

                {/* Right: live preview */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold flex items-center gap-2">
                    <Eye className="h-4 w-4" /> Live Preview
                  </h3>
                  <div className="border rounded-lg overflow-hidden bg-muted/30 sticky top-0">
                    <iframe
                      ref={iframeRef}
                      className="w-full border-0"
                      style={{ height: "400px", transform: "scale(0.75)", transformOrigin: "top left", width: "133.33%" }}
                      title="Certificate live preview"
                      sandbox="allow-same-origin"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground text-center">
                    Changes are reflected live. Save when you're happy with the design.
                  </p>
                </div>
              </div>
            )}
          </TabsContent>

          {/* Full preview tab */}
          <TabsContent value="preview" className="flex-1 overflow-auto px-6 pb-6 mt-4">
            {selectedId && config && (
              <div className="flex flex-col items-center gap-4">
                <div className="border rounded-lg overflow-hidden shadow-lg w-full max-w-4xl">
                  <iframe
                    srcDoc={previewHTML}
                    className="w-full border-0"
                    style={{ height: "560px" }}
                    title="Certificate full preview"
                    sandbox="allow-same-origin"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Full-size preview with sample data. Actual certificates will use real learner information.
                </p>
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Bottom action bar */}
        <div className="flex items-center justify-between px-6 py-4 border-t bg-muted/30">
          <div className="text-sm text-muted-foreground">
            {selectedId ? (
              <span className="flex items-center gap-2">
                <Check className="h-4 w-4 text-green-600" />
                Template: <strong>{getTemplate(selectedId)?.name}</strong>
              </span>
            ) : (
              "Select a template from the gallery"
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={!selectedId || !config || isSaving}
              className="gap-1.5"
            >
              {isSaving
                ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving...</>
                : <><Check className="h-4 w-4" /> Save Template</>
              }
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
