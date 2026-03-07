import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
} from "lucide-react";
import { StatusWorkflow } from "@/components/cms/status-workflow";
import { MediaPicker } from "@/components/cms/media-picker";
import { VersionHistoryPanel } from "@/components/cms/version-history-panel";

interface CMSCertification {
  certId: string;
  certKey: string;
  title: string;
  description: string | null;
  validityDays: number | null;
  certificateTemplateAssetId: string | null;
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

  const handleTemplateChange = (value: { url: string; assetId?: string }) => {
    updateCertMutation.mutate({ certificateTemplateAssetId: value.assetId || null });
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
      <div className="flex-1 overflow-auto p-6 space-y-6">
      <div className="flex items-center gap-4">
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
          <CardTitle className="flex items-center gap-2">
            <FileImage className="h-5 w-5" />
            Certificate Template
          </CardTitle>
        </CardHeader>
        <CardContent>
          <MediaPicker
            value={cert.certificateTemplateAssetId || undefined}
            onChange={handleTemplateChange}
            accept={["image"]}
            placeholder="Upload certificate template image"
          />
          {cert.certificateTemplateAssetId && (
            <p className="text-xs text-muted-foreground mt-2">Template asset linked: {cert.certificateTemplateAssetId.slice(0, 8)}...</p>
          )}
        </CardContent>
      </Card>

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
