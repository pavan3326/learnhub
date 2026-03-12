import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  Plus,
  Trash2,
  GripVertical,
  FileText,
  Edit,
  Eye,
  ChevronUp,
  ChevronDown,
  BookOpen,
} from "lucide-react";
import { StatusWorkflow, StatusBadge } from "@/components/cms/status-workflow";
import { CommentsPanel } from "@/components/cms/comments-panel";
import { VersionHistoryPanel } from "@/components/cms/version-history-panel";
import { AutoDurationButton } from "@/components/cms/auto-duration-button";

interface CMSModule {
  moduleId: string;
  moduleKey: string;
  title: string;
  description: string | null;
  estimatedDurationMins: number | null;
  status: string;
  version: number;
  createdAt: string;
  updatedAt: string | null;
}

interface CMSUnit {
  unitId: string;
  unitKey: string;
  title: string;
  description: string | null;
  unitType: string;
  status: string;
}

interface LinkedUnit extends CMSUnit {
  linkId: string;
  orderIndex: number;
  isRequired: boolean;
  completionRule: string;
}


function getUnitTypeBadge(unitType: string) {
  const types: Record<string, { label: string; className: string }> = {
    lesson: { label: "Lesson", className: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400" },
    video: { label: "Video", className: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400" },
    quiz: { label: "Quiz", className: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400" },
    assignment: { label: "Assignment", className: "bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-400" },
    scorm: { label: "SCORM", className: "bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-400" },
  };
  const t = types[unitType] || { label: unitType, className: "" };
  return <Badge className={t.className}>{t.label}</Badge>;
}

export default function CMSModuleDetail() {
  const [, params] = useRoute("/cms/modules/:id");
  const moduleId = params?.id;
  const { toast } = useToast();
  const [showLinkDialog, setShowLinkDialog] = useState(false);
  const [selectedUnitId, setSelectedUnitId] = useState<string>("");
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [inlineTitle, setInlineTitle] = useState("");
  const [editForm, setEditForm] = useState({
    title: "",
    moduleKey: "",
    shortDescription: "",
    estimatedDurationMins: "",
  });

  const { data: module, isLoading: loadingModule } = useQuery<CMSModule>({
    queryKey: ["/api/cms/modules", moduleId],
    enabled: !!moduleId,
  });

  const { data: linkedUnits, isLoading: loadingUnits } = useQuery<LinkedUnit[]>({
    queryKey: ["/api/cms/modules", moduleId, "units"],
    queryFn: async () => {
      const res = await fetch(`/api/cms/modules/${moduleId}/units`);
      return res.json();
    },
    enabled: !!moduleId,
  });

  const { data: allUnits } = useQuery<CMSUnit[]>({
    queryKey: ["/api/cms/units"],
  });

  const linkUnitMutation = useMutation({
    mutationFn: async (unitId: string) => {
      const orderIndex = (linkedUnits?.length || 0);
      return apiRequest("POST", `/api/cms/modules/${moduleId}/units`, {
        unitId,
        orderIndex,
        isRequired: true,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/modules", moduleId, "units"] });
      setShowLinkDialog(false);
      setSelectedUnitId("");
      toast({ title: "Unit linked successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to link unit", description: error.message, variant: "destructive" });
    },
  });

  const unlinkUnitMutation = useMutation({
    mutationFn: async (unitId: string) => {
      return apiRequest("DELETE", `/api/cms/modules/${moduleId}/units/${unitId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/modules", moduleId, "units"] });
      toast({ title: "Unit unlinked successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to unlink unit", description: error.message, variant: "destructive" });
    },
  });

  const reorderUnitsMutation = useMutation({
    mutationFn: async (unitIds: string[]) => {
      return apiRequest("PUT", `/api/cms/modules/${moduleId}/units/reorder`, { unitIds });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/modules", moduleId, "units"] });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to reorder", description: error.message, variant: "destructive" });
    },
  });

  const updateModuleMutation = useMutation({
    mutationFn: async (data: typeof editForm) => {
      return apiRequest("PUT", `/api/cms/modules/${moduleId}`, {
        title: data.title,
        moduleKey: data.moduleKey,
        shortDescription: data.shortDescription || null,
        estimatedDurationMins: data.estimatedDurationMins ? parseInt(data.estimatedDurationMins) : null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/modules", moduleId] });
      queryClient.invalidateQueries({ queryKey: ["/api/cms/modules"] });
      setShowEditDialog(false);
      toast({ title: "Module updated successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to update module", description: error.message, variant: "destructive" });
    },
  });

  const openEditDialog = () => {
    if (module) {
      setEditForm({
        title: module.title || "",
        moduleKey: module.moduleKey || "",
        shortDescription: (module as any).shortDescription || "",
        estimatedDurationMins: module.estimatedDurationMins?.toString() || "",
      });
      setShowEditDialog(true);
    }
  };

  const moveUnit = (index: number, direction: "up" | "down") => {
    if (!linkedUnits) return;
    const newIndex = direction === "up" ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= linkedUnits.length) return;
    
    const newOrder = [...linkedUnits];
    [newOrder[index], newOrder[newIndex]] = [newOrder[newIndex], newOrder[index]];
    reorderUnitsMutation.mutate(newOrder.map(u => u.unitId));
  };

  const availableUnits = allUnits?.filter(
    u => !linkedUnits?.some(lu => lu.unitId === u.unitId)
  );

  if (loadingModule) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!module) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground">Module not found</p>
        <Link href="/cms/modules">
          <Button variant="outline" className="mt-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Modules
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full" data-testid="cms-module-detail">
      <div className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
      <div className="flex items-center flex-wrap gap-4">
        <Link href="/cms/modules">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            {editingTitle ? (
              <Input
                value={inlineTitle}
                onChange={(e) => setInlineTitle(e.target.value)}
                className="text-2xl font-semibold h-auto py-1 px-2"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter" && inlineTitle.trim()) {
                    updateModuleMutation.mutate({ ...editForm, title: inlineTitle.trim() });
                    setEditingTitle(false);
                  } else if (e.key === "Escape") {
                    setEditingTitle(false);
                  }
                }}
                onBlur={() => {
                  if (inlineTitle.trim() && inlineTitle.trim() !== module?.title) {
                    updateModuleMutation.mutate({ ...editForm, title: inlineTitle.trim() });
                  }
                  setEditingTitle(false);
                }}
                data-testid="input-inline-title"
              />
            ) : (
              <h1
                className={`text-2xl font-semibold ${isEditing ? "cursor-pointer hover:bg-muted/50 px-2 py-1 rounded -mx-2" : ""}`}
                data-testid="text-module-title"
                onClick={() => {
                  if (isEditing && module) {
                    setInlineTitle(module.title);
                    setEditingTitle(true);
                  }
                }}
                title={isEditing ? "Click to edit title" : undefined}
              >
                {module.title}
                {isEditing && <Edit className="inline h-3.5 w-3.5 ml-2 text-muted-foreground" />}
              </h1>
            )}
            <StatusWorkflow 
              entityType="modules" 
              entityId={moduleId!} 
              currentStatus={module.status}
              queryKey={["/api/cms/modules", moduleId]}
            />
          </div>
          <p className="text-muted-foreground">{module.moduleKey}</p>
        </div>
        <Button
          variant={isEditing ? "default" : "outline"}
          data-testid="button-toggle-edit"
          onClick={() => setIsEditing(!isEditing)}
        >
          {isEditing ? (
            <><Eye className="h-4 w-4 mr-2" />Done Editing</>
          ) : (
            <><Edit className="h-4 w-4 mr-2" />Edit Module</>
          )}
        </Button>
        {isEditing && (
          <Button variant="outline" data-testid="button-edit-details" onClick={openEditDialog}>
            <Edit className="h-4 w-4 mr-2" />
            Edit Details
          </Button>
        )}
        <Button variant="outline" data-testid="button-preview" onClick={() => toast({ title: "Preview", description: "Preview modules by opening a product that contains this module in learner view." })}>
          <Eye className="h-4 w-4 mr-2" />
          Preview
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Module Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {module.description && (
            <div>
              <label className="text-sm font-medium">Description</label>
              <p className="text-muted-foreground">{module.description}</p>
            </div>
          )}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <div className="flex items-center gap-1">
                <label className="text-sm font-medium">Est. Duration</label>
                <AutoDurationButton
                  entityType="module"
                  entityId={module.moduleId}
                  currentDuration={module.estimatedDurationMins}
                  queryKey={["/api/cms/modules", moduleId!]}
                />
              </div>
              <p className="text-muted-foreground">
                {module.estimatedDurationMins ? `${module.estimatedDurationMins} min` : "Not set"}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium">Version</label>
              <p className="text-muted-foreground">{module.version}</p>
            </div>
            <div>
              <label className="text-sm font-medium">Created</label>
              <p className="text-muted-foreground">{new Date(module.createdAt).toLocaleDateString()}</p>
            </div>
            <div>
              <label className="text-sm font-medium">Updated</label>
              <p className="text-muted-foreground">
                {module.updatedAt ? new Date(module.updatedAt).toLocaleDateString() : "Never"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Linked Learning Units
            </CardTitle>
            <CardDescription>
              Units included in this module. Reorder to set learning sequence.
            </CardDescription>
          </div>
          {isEditing && (
            <Button onClick={() => setShowLinkDialog(true)} data-testid="button-link-unit">
              <Plus className="h-4 w-4 mr-2" />
              Link Unit
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {loadingUnits ? (
            <div className="space-y-2">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-16" />
              ))}
            </div>
          ) : linkedUnits && linkedUnits.length > 0 ? (
            <div className="space-y-2">
              {linkedUnits.sort((a, b) => a.orderIndex - b.orderIndex).map((unit, index) => (
                <div
                  key={unit.linkId}
                  className="flex items-center gap-3 p-3 border rounded-lg hover-elevate"
                  data-testid={`linked-unit-${unit.unitId}`}
                >
                  {isEditing && (
                    <div className="flex flex-col gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        disabled={index === 0}
                        onClick={() => moveUnit(index, "up")}
                        data-testid={`button-move-up-${unit.unitId}`}
                      >
                        <ChevronUp className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        disabled={index === linkedUnits.length - 1}
                        onClick={() => moveUnit(index, "down")}
                        data-testid={`button-move-down-${unit.unitId}`}
                      >
                        <ChevronDown className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                  {isEditing && <GripVertical className="h-4 w-4 text-muted-foreground" />}
                  <div className="flex-1">
                    <div className="font-medium">{unit.title}</div>
                    <div className="text-sm text-muted-foreground">{unit.unitKey}</div>
                  </div>
                  {getUnitTypeBadge(unit.unitType)}
                  <StatusBadge status={unit.status} />
                  {unit.isRequired && (
                    <Badge variant="outline">Required</Badge>
                  )}
                  <Link href={`/cms/units/${unit.unitId}`}>
                    <Button variant="ghost" size="icon" data-testid={`button-view-${unit.unitId}`}>
                      <Eye className="h-4 w-4" />
                    </Button>
                  </Link>
                  {isEditing && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => unlinkUnitMutation.mutate(unit.unitId)}
                      data-testid={`button-unlink-${unit.unitId}`}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No units linked yet</p>
              <p className="text-sm">Link learning units to build your module content</p>
            </div>
          )}
        </CardContent>
      </Card>

      <CommentsPanel
        entityType="module"
        entityId={moduleId!}
        title="Review Comments"
      />

      <VersionHistoryPanel
        entityType="module"
        entityId={moduleId!}
        currentData={module}
        onRestore={() => queryClient.invalidateQueries({ queryKey: ["/api/cms/modules", moduleId] })}
      />

      <Dialog open={showLinkDialog} onOpenChange={setShowLinkDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Link Unit to Module</DialogTitle>
            <DialogDescription>
              Select a learning unit to add to this module.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Select value={selectedUnitId} onValueChange={setSelectedUnitId}>
              <SelectTrigger data-testid="select-unit">
                <SelectValue placeholder="Select a unit" />
              </SelectTrigger>
              <SelectContent>
                {availableUnits?.map((unit) => (
                  <SelectItem key={unit.unitId} value={unit.unitId}>
                    <span className="flex items-center gap-2"><FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{unit.title} ({unit.unitKey})</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {availableUnits?.length === 0 && (
              <p className="text-sm text-muted-foreground">
                All units are already linked or no units exist.
                <Link href="/cms/units" className="text-primary ml-1">Create a unit first.</Link>
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowLinkDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => linkUnitMutation.mutate(selectedUnitId)}
                disabled={!selectedUnitId || linkUnitMutation.isPending}
                data-testid="button-confirm-link"
              >
                Link Unit
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Module</DialogTitle>
            <DialogDescription>
              Update module details.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-title">Title</Label>
              <Input
                id="edit-title"
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                placeholder="Module title"
                data-testid="input-edit-title"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-moduleKey">Module Key</Label>
              <Input
                id="edit-moduleKey"
                value={editForm.moduleKey}
                onChange={(e) => setEditForm({ ...editForm, moduleKey: e.target.value })}
                placeholder="module-key"
                data-testid="input-edit-module-key"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-shortDescription">Short Description</Label>
              <Textarea
                id="edit-shortDescription"
                value={editForm.shortDescription}
                onChange={(e) => setEditForm({ ...editForm, shortDescription: e.target.value })}
                placeholder="Brief description..."
                data-testid="input-edit-description"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-duration">Estimated Duration (mins)</Label>
              <Input
                id="edit-duration"
                type="number"
                value={editForm.estimatedDurationMins}
                onChange={(e) => setEditForm({ ...editForm, estimatedDurationMins: e.target.value })}
                placeholder="e.g., 30"
                data-testid="input-edit-duration"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)} data-testid="button-cancel-edit">
              Cancel
            </Button>
            <Button
              onClick={() => updateModuleMutation.mutate(editForm)}
              disabled={!editForm.title.trim() || updateModuleMutation.isPending}
              data-testid="button-save-module"
            >
              {updateModuleMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}
