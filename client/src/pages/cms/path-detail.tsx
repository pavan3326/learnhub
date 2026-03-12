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
  Route,
  Target,
  ClipboardCheck,
} from "lucide-react";
import { Sparkles } from "lucide-react";
import { StatusWorkflow, StatusBadge } from "@/components/cms/status-workflow";
import { CommentsPanel } from "@/components/cms/comments-panel";
import { VersionHistoryPanel } from "@/components/cms/version-history-panel";
import { SchedulePanel } from "@/components/cms/schedule-panel";
import { AIPathBuilder } from "@/components/ai-path-builder";

interface CMSPath {
  pathId: string;
  pathKey: string;
  title: string;
  description: string | null;
  objective: string | null;
  status: string;
  versionNo: number;
  createdAt: string;
  updatedAt: string | null;
  scheduledPublishAt: string | null;
  scheduledUnpublishAt: string | null;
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
}

interface CMSAssessment {
  assessmentId: string;
  assessmentKey: string;
  title: string;
  assessmentType: string;
  status: string;
  passingScore: number | null;
  timeLimitMinutes: number | null;
}

interface LinkedAssessment extends CMSAssessment {
  linkId: string;
  mode: string;
  requiredPass: boolean;
  orderIndex: number;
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

export default function CMSPathDetail() {
  const [, params] = useRoute("/cms/paths/:id");
  const pathId = params?.id;
  const { toast } = useToast();
  const [showLinkDialog, setShowLinkDialog] = useState(false);
  const [selectedUnitId, setSelectedUnitId] = useState<string>("");
  const [showAssessmentDialog, setShowAssessmentDialog] = useState(false);
  const [selectedAssessmentId, setSelectedAssessmentId] = useState<string>("");
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [isAIExtendOpen, setIsAIExtendOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    title: "",
    pathKey: "",
    description: "",
    objective: "",
  });

  const { data: path, isLoading: loadingPath } = useQuery<CMSPath>({
    queryKey: ["/api/cms/paths", pathId],
    enabled: !!pathId,
  });

  const { data: linkedUnits, isLoading: loadingUnits } = useQuery<LinkedUnit[]>({
    queryKey: ["/api/cms/paths", pathId, "units"],
    queryFn: async () => {
      const res = await fetch(`/api/cms/paths/${pathId}/units`);
      return res.json();
    },
    enabled: !!pathId,
  });

  const { data: allUnits } = useQuery<CMSUnit[]>({
    queryKey: ["/api/cms/units"],
  });

  const { data: linkedAssessments = [], isLoading: loadingAssessments } = useQuery<LinkedAssessment[]>({
    queryKey: ["/api/cms/paths", pathId, "assessments"],
    enabled: !!pathId,
  });

  const { data: allAssessments = [] } = useQuery<CMSAssessment[]>({
    queryKey: ["/api/cms/assessments"],
  });

  const linkUnitMutation = useMutation({
    mutationFn: async (unitId: string) => {
      const orderIndex = (linkedUnits?.length || 0);
      return apiRequest("POST", `/api/cms/paths/${pathId}/units`, { unitId, orderIndex });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/paths", pathId, "units"] });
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
      return apiRequest("DELETE", `/api/cms/paths/${pathId}/units/${unitId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/paths", pathId, "units"] });
      toast({ title: "Unit removed from path" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to unlink unit", description: error.message, variant: "destructive" });
    },
  });

  const linkAssessmentMutation = useMutation({
    mutationFn: async (assessmentId: string) => {
      const orderIndex = linkedAssessments.length;
      return apiRequest("POST", `/api/cms/paths/${pathId}/assessments`, { assessmentId, mode: "required", requiredPass: true, orderIndex });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/paths", pathId, "assessments"] });
      setShowAssessmentDialog(false);
      setSelectedAssessmentId("");
      toast({ title: "Assessment linked successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to link assessment", description: error.message, variant: "destructive" });
    },
  });

  const unlinkAssessmentMutation = useMutation({
    mutationFn: async (assessmentId: string) => {
      return apiRequest("DELETE", `/api/cms/paths/${pathId}/assessments/${assessmentId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/paths", pathId, "assessments"] });
      toast({ title: "Assessment removed from path" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to unlink assessment", description: error.message, variant: "destructive" });
    },
  });

  const updatePathMutation = useMutation({
    mutationFn: async (data: typeof editForm) => {
      return apiRequest("PUT", `/api/cms/paths/${pathId}`, {
        title: data.title,
        pathKey: data.pathKey,
        description: data.description || null,
        objective: data.objective || null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/paths", pathId] });
      queryClient.invalidateQueries({ queryKey: ["/api/cms/paths"] });
      setShowEditDialog(false);
      toast({ title: "Learning path updated successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to update path", description: error.message, variant: "destructive" });
    },
  });

  const openEditDialog = () => {
    if (path) {
      setEditForm({
        title: path.title || "",
        pathKey: path.pathKey || "",
        description: path.description || "",
        objective: path.objective || "",
      });
      setShowEditDialog(true);
    }
  };

  const availableAssessments = allAssessments.filter(
    a => !linkedAssessments.some(la => la.assessmentId === a.assessmentId)
  );

  const availableUnits = allUnits?.filter(
    u => !linkedUnits?.some(lu => lu.unitId === u.unitId)
  );

  if (loadingPath) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!path) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground">Learning Path not found</p>
        <Link href="/cms/paths">
          <Button variant="outline" className="mt-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Paths
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full" data-testid="cms-path-detail">
      <div className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
      <div className="flex items-center flex-wrap gap-4">
        <Link href="/cms/paths">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <Route className="h-6 w-6" />
            <h1 className="text-2xl font-semibold" data-testid="text-path-title">{path.title}</h1>
            <StatusWorkflow 
              entityType="paths" 
              entityId={pathId!} 
              currentStatus={path.status}
              queryKey={["/api/cms/paths", pathId]}
            />
          </div>
          <p className="text-muted-foreground">{path.pathKey}</p>
        </div>
        <Button variant="outline" onClick={() => setIsAIExtendOpen(true)}>
          <Sparkles className="h-4 w-4 mr-2" />
          AI Extend
        </Button>
        <Button variant="outline" data-testid="button-edit" onClick={openEditDialog}>
          <Edit className="h-4 w-4 mr-2" />
          Edit Path
        </Button>
        <Button variant="outline" data-testid="button-preview" onClick={() => toast({ title: "Preview", description: "Preview paths by opening a product that contains this path in learner view." })}>
          <Eye className="h-4 w-4 mr-2" />
          Preview
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Path Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {path.description && (
            <div>
              <label className="text-sm font-medium">Description</label>
              <p className="text-muted-foreground">{path.description}</p>
            </div>
          )}
          {path.objective && (
            <div>
              <label className="text-sm font-medium flex items-center gap-2">
                <Target className="h-4 w-4" />
                Objective
              </label>
              <p className="text-muted-foreground">{path.objective}</p>
            </div>
          )}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium">Version</label>
              <p className="text-muted-foreground">{path.versionNo || 1}</p>
            </div>
            <div>
              <label className="text-sm font-medium">Created</label>
              <p className="text-muted-foreground">{new Date(path.createdAt).toLocaleDateString()}</p>
            </div>
            <div>
              <label className="text-sm font-medium">Updated</label>
              <p className="text-muted-foreground">
                {path.updatedAt ? new Date(path.updatedAt).toLocaleDateString() : "Never"}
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
              Linked Units ({linkedUnits?.length || 0})
            </CardTitle>
            <CardDescription>
              Units in this learning path. Order determines progression.
            </CardDescription>
          </div>
          <Button onClick={() => setShowLinkDialog(true)} data-testid="button-link-unit">
            <Plus className="h-4 w-4 mr-2" />
            Link Unit
          </Button>
        </CardHeader>
        <CardContent>
          {loadingUnits ? (
            <Skeleton className="h-32 w-full" />
          ) : !linkedUnits || linkedUnits.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No units linked yet</p>
              <p className="text-sm">Add units to create the learning path</p>
            </div>
          ) : (
            <div className="space-y-2">
              {linkedUnits.map((unit, index) => (
                <div
                  key={unit.unitId}
                  className="flex items-center gap-3 p-3 rounded-lg border bg-card"
                  data-testid={`unit-${unit.unitId}`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground text-sm font-medium w-6">{index + 1}.</span>
                  </div>
                  <GripVertical className="h-4 w-4 text-muted-foreground" />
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
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => unlinkUnitMutation.mutate(unit.unitId)}
                    disabled={unlinkUnitMutation.isPending}
                    data-testid={`button-unlink-${unit.unitId}`}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5" />
              Linked Assessments ({linkedAssessments.length})
            </CardTitle>
            <CardDescription>
              Assessments required to complete this learning path.
            </CardDescription>
          </div>
          <Button onClick={() => setShowAssessmentDialog(true)} data-testid="button-link-assessment">
            <Plus className="h-4 w-4 mr-2" />
            Link Assessment
          </Button>
        </CardHeader>
        <CardContent>
          {loadingAssessments ? (
            <Skeleton className="h-32 w-full" />
          ) : linkedAssessments.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <ClipboardCheck className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No assessments linked yet</p>
              <p className="text-sm">Add assessments to require completion</p>
            </div>
          ) : (
            <div className="space-y-2">
              {linkedAssessments.map((assessment) => (
                <div
                  key={assessment.assessmentId}
                  className="flex items-center gap-3 p-3 rounded-lg border bg-card"
                  data-testid={`assessment-${assessment.assessmentId}`}
                >
                  <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
                  <div className="flex-1">
                    <div className="font-medium">{assessment.title}</div>
                    <div className="text-sm text-muted-foreground">{assessment.assessmentKey}</div>
                  </div>
                  <Badge variant="outline">{assessment.assessmentType}</Badge>
                  <StatusBadge status={assessment.status} />
                  {assessment.requiredPass && (
                    <Badge>Pass Required</Badge>
                  )}
                  <Link href={`/cms/assessments/${assessment.assessmentId}`}>
                    <Button variant="ghost" size="icon" data-testid={`button-view-assessment-${assessment.assessmentId}`}>
                      <Eye className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => unlinkAssessmentMutation.mutate(assessment.assessmentId)}
                    disabled={unlinkAssessmentMutation.isPending}
                    data-testid={`button-unlink-assessment-${assessment.assessmentId}`}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <SchedulePanel
          entityType="path"
          entityId={pathId!}
          currentStatus={path.status}
          scheduledPublishAt={path.scheduledPublishAt}
          scheduledUnpublishAt={path.scheduledUnpublishAt}
          onUpdate={() => queryClient.invalidateQueries({ queryKey: ["/api/cms/paths", pathId] })}
        />
        <CommentsPanel
          entityType="path"
          entityId={pathId!}
          title="Review Comments"
        />
      </div>

      <VersionHistoryPanel
        entityType="path"
        entityId={pathId!}
        currentData={path}
        onRestore={() => queryClient.invalidateQueries({ queryKey: ["/api/cms/paths", pathId] })}
      />

      <Dialog open={showLinkDialog} onOpenChange={setShowLinkDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Link Unit to Path</DialogTitle>
            <DialogDescription>
              Select a unit to add to this learning path.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Select value={selectedUnitId} onValueChange={setSelectedUnitId}>
              <SelectTrigger data-testid="select-unit">
                <SelectValue placeholder="Select a unit..." />
              </SelectTrigger>
              <SelectContent>
                {availableUnits?.map((unit) => (
                  <SelectItem key={unit.unitId} value={unit.unitId}>
                    <span className="flex items-center gap-2"><FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{unit.title} ({unit.unitKey})</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowLinkDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => linkUnitMutation.mutate(selectedUnitId)}
              disabled={!selectedUnitId || linkUnitMutation.isPending}
              data-testid="button-confirm-link"
            >
              {linkUnitMutation.isPending ? "Linking..." : "Link Unit"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showAssessmentDialog} onOpenChange={setShowAssessmentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Link Assessment to Path</DialogTitle>
            <DialogDescription>
              Select an assessment to require for this learning path completion.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Select value={selectedAssessmentId} onValueChange={setSelectedAssessmentId}>
              <SelectTrigger data-testid="select-assessment">
                <SelectValue placeholder="Select an assessment..." />
              </SelectTrigger>
              <SelectContent>
                {availableAssessments.map((assessment) => (
                  <SelectItem key={assessment.assessmentId} value={assessment.assessmentId}>
                    <span className="flex items-center gap-2"><ClipboardCheck className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{assessment.title} ({assessment.assessmentKey})</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowAssessmentDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => linkAssessmentMutation.mutate(selectedAssessmentId)}
              disabled={!selectedAssessmentId || linkAssessmentMutation.isPending}
              data-testid="button-confirm-link-assessment"
            >
              {linkAssessmentMutation.isPending ? "Linking..." : "Link Assessment"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Learning Path</DialogTitle>
            <DialogDescription>
              Update learning path details.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-title">Title</Label>
              <Input
                id="edit-title"
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                placeholder="Learning path title"
                data-testid="input-edit-title"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-pathKey">Path Key</Label>
              <Input
                id="edit-pathKey"
                value={editForm.pathKey}
                onChange={(e) => setEditForm({ ...editForm, pathKey: e.target.value })}
                placeholder="path-key"
                data-testid="input-edit-path-key"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                placeholder="Describe the learning path..."
                data-testid="input-edit-description"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-objective">Learning Objective</Label>
              <Textarea
                id="edit-objective"
                value={editForm.objective}
                onChange={(e) => setEditForm({ ...editForm, objective: e.target.value })}
                placeholder="What will learners achieve?"
                data-testid="input-edit-objective"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)} data-testid="button-cancel-edit">
              Cancel
            </Button>
            <Button
              onClick={() => updatePathMutation.mutate(editForm)}
              disabled={!editForm.title.trim() || updatePathMutation.isPending}
              data-testid="button-save-path"
            >
              {updatePathMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AIPathBuilder
        open={isAIExtendOpen}
        onOpenChange={setIsAIExtendOpen}
        existingPathId={pathId!}
      />
      </div>
    </div>
  );
}
