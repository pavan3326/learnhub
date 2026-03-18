import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useState } from "react";
import {
  ArrowLeft,
  Edit,
  Eye,
  FileText,
  Video,
  HelpCircle,
  ClipboardList,
  Package,
  Plus,
  Trash2,
  CheckCircle,
  Tag,
  Lightbulb,
  BookOpen,
  X,
  Link2,
  Zap,
  Layers,
  Route,
  Image as ImageIcon,
  Code,
  Globe,
  Paperclip,
  Music,
  AlertCircle,
  ChevronDown,
  GripVertical,
  Monitor,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusWorkflow, StatusBadge } from "@/components/cms/status-workflow";
import { VersionHistoryPanel } from "@/components/cms/version-history-panel";
import { AutoDurationButton } from "@/components/cms/auto-duration-button";

interface CMSUnit {
  unitId: string;
  unitKey: string;
  title: string;
  description: string | null;
  unitType: string;
  estimatedDurationMins: number | null;
  status: string;
  version: number;
  createdAt: string;
  updatedAt: string | null;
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
  assessmentPosition: string;
  isRequired: boolean;
}

interface CMSSkill {
  skillId: string;
  skillKey: string;
  name: string;
  description: string | null;
}

interface CMSTopic {
  topicId: string;
  topicKey: string;
  name: string;
  description: string | null;
}

interface CMSFAQ {
  faqId: string;
  question: string;
  answer: string;
  category: string | null;
}

interface PrerequisiteUnit extends CMSUnit {
  isRequired: boolean;
  linkId: string;
}

interface Simulation {
  simulationId: string;
  title: string;
  description: string | null;
  simulationType: string;
  status: string;
  link?: {
    linkId: string;
    isMandatory: boolean;
    isAssessment: boolean;
    orderIndex: number;
  };
}

interface CMSUnitBlock {
  blockId: string;
  blockKey: string;
  blockType: string;
  contentData: any;
  orderIndex: number;
}

function getBlockTypeIcon(blockType: string) {
  switch (blockType) {
    case "text": return <FileText className="h-4 w-4" />;
    case "video": return <Video className="h-4 w-4" />;
    case "image": return <ImageIcon className="h-4 w-4" />;
    case "file": return <Paperclip className="h-4 w-4" />;
    case "document": return <FileText className="h-4 w-4" />;
    case "quiz": return <HelpCircle className="h-4 w-4" />;
    case "code": return <Code className="h-4 w-4" />;
    case "embed": return <Globe className="h-4 w-4" />;
    case "callout": return <AlertCircle className="h-4 w-4" />;
    case "audio": return <Music className="h-4 w-4" />;
    case "accordion": return <ChevronDown className="h-4 w-4" />;
    case "tabs": return <BookOpen className="h-4 w-4" />;
    case "scorm": return <Package className="h-4 w-4" />;
    default: return <FileText className="h-4 w-4" />;
  }
}

function getBlockLabel(block: CMSUnitBlock): string {
  const data = block.contentData;
  if (data?.title) return data.title;
  if (block.blockType === "text" && data?.content) {
    // Extract first line of text content (strip HTML)
    const stripped = data.content.replace(/<[^>]*>/g, '').trim();
    return stripped.length > 60 ? stripped.slice(0, 60) + '…' : stripped || 'Text Block';
  }
  if (block.blockType === "video") return data?.videoUrl ? 'Video' : 'Video Block';
  if (block.blockType === "quiz") return data?.question ? data.question.slice(0, 60) : 'Quiz Block';
  const typeLabels: Record<string, string> = {
    text: "Text Block", video: "Video Block", image: "Image Block",
    file: "File Attachment", document: "Document", quiz: "Knowledge Check",
    code: "Code Block", embed: "Embed", callout: "Callout",
    audio: "Audio Block", accordion: "Accordion", tabs: "Tabs",
    scorm: "SCORM Content",
  };
  return typeLabels[block.blockType] || `Block ${block.orderIndex + 1}`;
}


function getUnitTypeIcon(unitType: string) {
  switch (unitType) {
    case "lesson":
      return <FileText className="h-5 w-5" />;
    case "video":
      return <Video className="h-5 w-5" />;
    case "quiz":
      return <HelpCircle className="h-5 w-5" />;
    case "assignment":
      return <ClipboardList className="h-5 w-5" />;
    case "scorm":
      return <Package className="h-5 w-5" />;
    default:
      return <FileText className="h-5 w-5" />;
  }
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

export default function CMSUnitDetail() {
  const [, params] = useRoute("/cms/units/:id");
  const unitId = params?.id;
  const { toast } = useToast();
  const [assessmentDialogOpen, setAssessmentDialogOpen] = useState(false);
  const [showSkillDialog, setShowSkillDialog] = useState(false);
  const [selectedSkillId, setSelectedSkillId] = useState<string>("");
  const [showTopicDialog, setShowTopicDialog] = useState(false);
  const [selectedTopicId, setSelectedTopicId] = useState<string>("");
  const [showFaqDialog, setShowFaqDialog] = useState(false);
  const [selectedFaqId, setSelectedFaqId] = useState<string>("");
  const [showPrerequisiteDialog, setShowPrerequisiteDialog] = useState(false);
  const [selectedPrerequisiteId, setSelectedPrerequisiteId] = useState<string>("");
  const [showSimulationDialog, setShowSimulationDialog] = useState(false);
  const [selectedSimulationId, setSelectedSimulationId] = useState<string>("");
  const [isEditing, setIsEditing] = useState(false);

  const { data: unit, isLoading } = useQuery<CMSUnit>({
    queryKey: ["/api/cms/units", unitId],
    enabled: !!unitId,
  });

  const { data: contentBlocks = [], isLoading: blocksLoading } = useQuery<CMSUnitBlock[]>({
    queryKey: ["/api/cms/units", unitId, "blocks"],
    enabled: !!unitId,
  });

  const { data: linkedAssessments = [], isLoading: assessmentsLoading } = useQuery<LinkedAssessment[]>({
    queryKey: ["/api/cms/units", unitId, "assessments"],
    enabled: !!unitId,
  });

  const { data: allAssessments = [] } = useQuery<CMSAssessment[]>({
    queryKey: ["/api/cms/assessments"],
  });

  const { data: linkedSkills = [] } = useQuery<CMSSkill[]>({
    queryKey: ["/api/cms/units", unitId, "skills"],
    enabled: !!unitId,
  });

  const { data: allSkills = [] } = useQuery<CMSSkill[]>({
    queryKey: ["/api/cms/skills"],
  });

  const { data: linkedTopics = [] } = useQuery<CMSTopic[]>({
    queryKey: ["/api/cms/units", unitId, "topics"],
    enabled: !!unitId,
  });

  const { data: allTopics = [] } = useQuery<CMSTopic[]>({
    queryKey: ["/api/cms/topics"],
  });

  const { data: linkedFaqs = [] } = useQuery<CMSFAQ[]>({
    queryKey: ["/api/cms/units", unitId, "faqs"],
    enabled: !!unitId,
  });

  const { data: allFaqs = [] } = useQuery<CMSFAQ[]>({
    queryKey: ["/api/cms/faqs"],
  });

  const { data: prerequisites = [] } = useQuery<PrerequisiteUnit[]>({
    queryKey: ["/api/cms/units", unitId, "prerequisites"],
    enabled: !!unitId,
  });

  const { data: allUnits = [] } = useQuery<CMSUnit[]>({
    queryKey: ["/api/cms/units"],
  });

  const { data: linkedSimulations = [], isLoading: simulationsLoading } = useQuery<Simulation[]>({
    queryKey: ["/api/units", unitId, "simulations"],
    queryFn: async () => {
      const res = await fetch(`/api/units/${unitId}/simulations`);
      return res.json();
    },
    enabled: !!unitId,
  });

  const { data: allSimulations = [] } = useQuery<Simulation[]>({
    queryKey: ["/api/simulations"],
    queryFn: async () => {
      const res = await fetch("/api/simulations");
      return res.json();
    },
  });

  const { data: usedInData } = useQuery<{ modules: any[]; paths: any[] }>({
    queryKey: ["/api/cms/units", unitId, "used-in"],
    queryFn: async () => {
      const res = await fetch(`/api/cms/units/${unitId}/used-in`);
      return res.json();
    },
    enabled: !!unitId,
  });

  const linkAssessmentMutation = useMutation({
    mutationFn: async (assessmentId: string) => {
      return apiRequest("POST", `/api/cms/units/${unitId}/assessments`, {
        assessmentId,
        assessmentPosition: "end",
        isRequired: true,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/units", unitId, "assessments"] });
      setAssessmentDialogOpen(false);
    },
  });

  const unlinkAssessmentMutation = useMutation({
    mutationFn: async (assessmentId: string) => {
      return apiRequest("DELETE", `/api/cms/units/${unitId}/assessments/${assessmentId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/units", unitId, "assessments"] });
    },
  });

  const linkSkillMutation = useMutation({
    mutationFn: async (skillId: string) => {
      return apiRequest("POST", `/api/cms/units/${unitId}/skills`, { skillId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/units", unitId, "skills"] });
      setShowSkillDialog(false);
      setSelectedSkillId("");
      toast({ title: "Skill added" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to add skill", description: error.message, variant: "destructive" });
    },
  });

  const unlinkSkillMutation = useMutation({
    mutationFn: async (skillId: string) => {
      return apiRequest("DELETE", `/api/cms/units/${unitId}/skills/${skillId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/units", unitId, "skills"] });
      toast({ title: "Skill removed" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to remove skill", description: error.message, variant: "destructive" });
    },
  });

  const linkTopicMutation = useMutation({
    mutationFn: async (topicId: string) => {
      return apiRequest("POST", `/api/cms/units/${unitId}/topics`, { topicId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/units", unitId, "topics"] });
      setShowTopicDialog(false);
      setSelectedTopicId("");
      toast({ title: "Topic added" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to add topic", description: error.message, variant: "destructive" });
    },
  });

  const unlinkTopicMutation = useMutation({
    mutationFn: async (topicId: string) => {
      return apiRequest("DELETE", `/api/cms/units/${unitId}/topics/${topicId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/units", unitId, "topics"] });
      toast({ title: "Topic removed" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to remove topic", description: error.message, variant: "destructive" });
    },
  });

  const linkFaqMutation = useMutation({
    mutationFn: async (faqId: string) => {
      return apiRequest("POST", `/api/cms/units/${unitId}/faqs`, { faqId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/units", unitId, "faqs"] });
      setShowFaqDialog(false);
      setSelectedFaqId("");
      toast({ title: "FAQ linked" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to link FAQ", description: error.message, variant: "destructive" });
    },
  });

  const unlinkFaqMutation = useMutation({
    mutationFn: async (faqId: string) => {
      return apiRequest("DELETE", `/api/cms/units/${unitId}/faqs/${faqId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/units", unitId, "faqs"] });
      toast({ title: "FAQ unlinked" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to unlink FAQ", description: error.message, variant: "destructive" });
    },
  });

  const linkPrerequisiteMutation = useMutation({
    mutationFn: async (prerequisiteUnitId: string) => {
      return apiRequest("POST", `/api/cms/units/${unitId}/prerequisites`, { prerequisiteUnitId, isRequired: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/units", unitId, "prerequisites"] });
      setShowPrerequisiteDialog(false);
      setSelectedPrerequisiteId("");
      toast({ title: "Prerequisite added" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to add prerequisite", description: error.message, variant: "destructive" });
    },
  });

  const unlinkPrerequisiteMutation = useMutation({
    mutationFn: async (prerequisiteUnitId: string) => {
      return apiRequest("DELETE", `/api/cms/units/${unitId}/prerequisites/${prerequisiteUnitId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/units", unitId, "prerequisites"] });
      toast({ title: "Prerequisite removed" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to remove prerequisite", description: error.message, variant: "destructive" });
    },
  });

  const linkSimulationMutation = useMutation({
    mutationFn: async (simulationId: string) => {
      return apiRequest("POST", `/api/simulations/${simulationId}/link`, {
        unitId,
        isMandatory: false,
        isAssessment: false,
        orderIndex: linkedSimulations.length,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/units", unitId, "simulations"] });
      setShowSimulationDialog(false);
      setSelectedSimulationId("");
      toast({ title: "Simulation linked" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to link simulation", description: error.message, variant: "destructive" });
    },
  });

  const unlinkSimulationMutation = useMutation({
    mutationFn: async (linkId: string) => {
      return apiRequest("DELETE", `/api/simulation-unit-links/${linkId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/units", unitId, "simulations"] });
      toast({ title: "Simulation unlinked" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to unlink simulation", description: error.message, variant: "destructive" });
    },
  });

  const linkedAssessmentIds = new Set(linkedAssessments.map(l => l.assessmentId));
  const availableAssessments = allAssessments.filter(a => !linkedAssessmentIds.has(a.assessmentId));

  const availableSkills = allSkills.filter(
    s => !linkedSkills.some(ls => ls.skillId === s.skillId)
  );

  const availableTopics = allTopics.filter(
    t => !linkedTopics.some(lt => lt.topicId === t.topicId)
  );

  const availableFaqs = allFaqs.filter(
    f => !linkedFaqs.some(lf => lf.faqId === f.faqId)
  );

  const availablePrerequisites = allUnits.filter(
    u => u.unitId !== unitId && !prerequisites.some(p => p.unitId === u.unitId)
  );

  const availableSimulations = allSimulations.filter(
    s => !linkedSimulations.some(ls => ls.simulationId === s.simulationId)
  );

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!unit) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground">Unit not found</p>
        <Link href="/cms/units">
          <Button variant="outline" className="mt-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Units
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full" data-testid="cms-unit-detail">
      <div className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
      <div className="flex items-center flex-wrap gap-4">
        <Link href="/cms/units">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            {getUnitTypeIcon(unit.unitType)}
            <h1 className="text-2xl font-semibold" data-testid="text-unit-title">{unit.title}</h1>
            {getUnitTypeBadge(unit.unitType)}
            <StatusWorkflow 
              entityType="units" 
              entityId={unitId!} 
              currentStatus={unit.status}
              queryKey={["/api/cms/units", unitId]}
            />
          </div>
          <p className="text-muted-foreground">{unit.unitKey}</p>
        </div>
        <Button
          variant={isEditing ? "default" : "outline"}
          data-testid="button-toggle-edit"
          onClick={() => setIsEditing(!isEditing)}
        >
          {isEditing ? (
            <><Eye className="h-4 w-4 mr-2" />Done Editing</>
          ) : (
            <><Edit className="h-4 w-4 mr-2" />Edit Unit</>
          )}
        </Button>
        {isEditing && (
          <Link href={`/cms/units/${unitId}/edit`}>
            <Button variant="outline" data-testid="button-edit-content">
              <Edit className="h-4 w-4 mr-2" />
              Edit Content
            </Button>
          </Link>
        )}
        <Button variant="outline" data-testid="button-preview"
          onClick={() => window.open(`/learn/units/${unitId}`, '_blank')}>
          <Eye className="h-4 w-4 mr-2" />
          Preview
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Unit Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {unit.description && (
            <div>
              <label className="text-sm font-medium">Description</label>
              <p className="text-muted-foreground">{unit.description}</p>
            </div>
          )}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="text-sm font-medium">Unit Type</label>
              <p className="text-muted-foreground capitalize">{unit.unitType}</p>
            </div>
            <div>
              <div className="flex items-center gap-1">
                <label className="text-sm font-medium">Est. Duration</label>
                <AutoDurationButton
                  entityType="unit"
                  entityId={unit.unitId}
                  currentDuration={unit.estimatedDurationMins}
                  queryKey={["/api/cms/units", unitId!]}
                />
              </div>
              <p className="text-muted-foreground">
                {unit.estimatedDurationMins ? `${unit.estimatedDurationMins} min` : "Not set"}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium">Version</label>
              <p className="text-muted-foreground">{unit.version}</p>
            </div>
            <div>
              <label className="text-sm font-medium">Created</label>
              <p className="text-muted-foreground">{new Date(unit.createdAt).toLocaleDateString()}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>Content Blocks</CardTitle>
            <CardDescription>
              Content blocks that make up this learning unit ({contentBlocks.length} {contentBlocks.length === 1 ? 'block' : 'blocks'}).
            </CardDescription>
          </div>
          {isEditing && (
            <Link href={`/cms/units/${unitId}/edit`}>
              <Button size="sm" variant="outline">
                <Edit className="h-4 w-4 mr-1" />
                Edit Blocks
              </Button>
            </Link>
          )}
        </CardHeader>
        <CardContent>
          {blocksLoading ? (
            <Skeleton className="h-20 w-full" />
          ) : contentBlocks.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No content blocks yet</p>
              <p className="text-sm">Use the Edit button to add content blocks to this unit</p>
            </div>
          ) : (
            <div className="space-y-2">
              {[...contentBlocks].sort((a, b) => a.orderIndex - b.orderIndex).map((block, idx) => (
                <div
                  key={block.blockId}
                  className="flex items-center gap-3 p-3 border rounded-md hover:bg-accent/30 transition-colors"
                  data-testid={`content-block-${block.blockId}`}
                >
                  <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-muted text-muted-foreground shrink-0">
                    <GripVertical className="h-4 w-4 opacity-50" />
                  </div>
                  <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-primary/10 text-primary shrink-0">
                    {getBlockTypeIcon(block.blockType)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{getBlockLabel(block)}</p>
                    <p className="text-xs text-muted-foreground capitalize">{block.blockType} • #{idx + 1}</p>
                  </div>
                  <Badge variant="outline" className="text-xs capitalize shrink-0">
                    {block.blockType}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>Assessments</CardTitle>
            <CardDescription>
              Quizzes and exams linked to this unit.
            </CardDescription>
          </div>
          {isEditing && (
            <Dialog open={assessmentDialogOpen} onOpenChange={setAssessmentDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" data-testid="button-link-assessment">
                  <Plus className="h-4 w-4 mr-1" />
                  Link Assessment
                </Button>
              </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Link Assessment to Unit</DialogTitle>
              </DialogHeader>
              <ScrollArea className="max-h-[400px]">
                {availableAssessments.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No assessments available to link. Create assessments first.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {availableAssessments.map((assessment) => (
                      <div
                        key={assessment.assessmentId}
                        className="flex items-center justify-between p-3 border rounded-md hover-elevate"
                        data-testid={`assessment-option-${assessment.assessmentId}`}
                      >
                        <div>
                          <p className="font-medium">{assessment.title}</p>
                          <p className="text-sm text-muted-foreground">
                            {assessment.assessmentType} {assessment.passingScore && `• ${assessment.passingScore}% to pass`}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => linkAssessmentMutation.mutate(assessment.assessmentId)}
                          disabled={linkAssessmentMutation.isPending}
                          data-testid={`button-link-${assessment.assessmentId}`}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">Cancel</Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          )}
        </CardHeader>
        <CardContent>
          {assessmentsLoading ? (
            <Skeleton className="h-20 w-full" />
          ) : linkedAssessments.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <ClipboardList className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No assessments linked</p>
              <p className="text-sm">Link assessments to test learner comprehension</p>
            </div>
          ) : (
            <div className="space-y-2">
              {linkedAssessments.map((assessment) => (
                <div
                  key={assessment.assessmentId}
                  className="flex items-center justify-between p-3 border rounded-md"
                  data-testid={`linked-assessment-${assessment.assessmentId}`}
                >
                  <div className="flex items-center gap-3">
                    <ClipboardList className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium">{assessment.title}</p>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span className="capitalize">{assessment.assessmentType}</span>
                        <span>•</span>
                        <span>{assessment.assessmentPosition}</span>
                        {assessment.isRequired && (
                          <>
                            <span>•</span>
                            <Badge variant="secondary" className="text-xs">
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Required
                            </Badge>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  {isEditing && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => unlinkAssessmentMutation.mutate(assessment.assessmentId)}
                      disabled={unlinkAssessmentMutation.isPending}
                      data-testid={`button-unlink-${assessment.assessmentId}`}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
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
              <Link2 className="h-5 w-5" />
              Prerequisites
            </CardTitle>
            <CardDescription>Units that must be completed before this unit</CardDescription>
          </div>
          {isEditing && (
          <Dialog open={showPrerequisiteDialog} onOpenChange={setShowPrerequisiteDialog}>
            <DialogTrigger asChild>
              <Button size="sm" data-testid="button-add-prerequisite">
                <Plus className="h-4 w-4 mr-2" />
                Add Prerequisite
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Prerequisite Unit</DialogTitle>
              </DialogHeader>
              <ScrollArea className="max-h-[400px]">
                {availablePrerequisites.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No available units to add as prerequisites
                  </p>
                ) : (
                  <div className="space-y-2">
                    {availablePrerequisites.map((prereq) => (
                      <div
                        key={prereq.unitId}
                        className="flex items-center justify-between p-3 border rounded-md hover-elevate"
                        data-testid={`prerequisite-option-${prereq.unitId}`}
                      >
                        <div>
                          <p className="font-medium">{prereq.title}</p>
                          <p className="text-sm text-muted-foreground">
                            {prereq.unitKey} • {prereq.unitType}
                          </p>
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => linkPrerequisiteMutation.mutate(prereq.unitId)}
                          disabled={linkPrerequisiteMutation.isPending}
                          data-testid={`button-link-prereq-${prereq.unitId}`}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">Cancel</Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          )}
        </CardHeader>
        <CardContent>
          {prerequisites.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Link2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No prerequisites configured</p>
              <p className="text-sm">Add prerequisite units that must be completed first</p>
            </div>
          ) : (
            <div className="space-y-2">
              {prerequisites.map((prereq) => (
                <div
                  key={prereq.unitId}
                  className="flex items-center justify-between p-3 border rounded-md"
                  data-testid={`linked-prerequisite-${prereq.unitId}`}
                >
                  <div className="flex items-center gap-3">
                    {getUnitTypeIcon(prereq.unitType)}
                    <div>
                      <p className="font-medium">{prereq.title}</p>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>{prereq.unitKey}</span>
                        <span>•</span>
                        <span className="capitalize">{prereq.unitType}</span>
                        {prereq.isRequired && (
                          <>
                            <span>•</span>
                            <Badge variant="secondary" className="text-xs">
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Required
                            </Badge>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  {isEditing && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => unlinkPrerequisiteMutation.mutate(prereq.unitId)}
                      disabled={unlinkPrerequisiteMutation.isPending}
                      data-testid={`button-unlink-prereq-${prereq.unitId}`}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Lightbulb className="h-4 w-4" />
              Skills ({linkedSkills.length})
            </CardTitle>
            {isEditing && (
              <Button size="sm" variant="outline" onClick={() => setShowSkillDialog(true)} data-testid="button-add-skill">
                <Plus className="h-3 w-3 mr-1" />
                Add
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {linkedSkills.length === 0 ? (
              <p className="text-sm text-muted-foreground">No skills assigned</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {linkedSkills.map((skill) => (
                  <div key={skill.skillId} className="flex items-center gap-1">
                    <Badge variant="secondary">{skill.name}</Badge>
                    {isEditing && (
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => unlinkSkillMutation.mutate(skill.skillId)}
                        disabled={unlinkSkillMutation.isPending}
                        data-testid={`button-remove-skill-${skill.skillId}`}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Tag className="h-4 w-4" />
              Topics ({linkedTopics.length})
            </CardTitle>
            {isEditing && (
              <Button size="sm" variant="outline" onClick={() => setShowTopicDialog(true)} data-testid="button-add-topic">
                <Plus className="h-3 w-3 mr-1" />
                Add
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {linkedTopics.length === 0 ? (
              <p className="text-sm text-muted-foreground">No topics assigned</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {linkedTopics.map((topic) => (
                  <div key={topic.topicId} className="flex items-center gap-1">
                    <Badge variant="secondary">{topic.name}</Badge>
                    {isEditing && (
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => unlinkTopicMutation.mutate(topic.topicId)}
                        disabled={unlinkTopicMutation.isPending}
                        data-testid={`button-remove-topic-${topic.topicId}`}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpen className="h-4 w-4" />
              FAQs ({linkedFaqs.length})
            </CardTitle>
            {isEditing && (
              <Button size="sm" variant="outline" onClick={() => setShowFaqDialog(true)} data-testid="button-add-faq">
                <Plus className="h-3 w-3 mr-1" />
                Add
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {linkedFaqs.length === 0 ? (
              <p className="text-sm text-muted-foreground">No FAQs linked</p>
            ) : (
              <div className="space-y-2">
                {linkedFaqs.map((faq) => (
                  <div key={faq.faqId} className="flex items-center justify-between p-2 border rounded-md">
                    <p className="text-sm truncate flex-1">{faq.question}</p>
                    {isEditing && (
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => unlinkFaqMutation.mutate(faq.faqId)}
                        disabled={unlinkFaqMutation.isPending}
                        data-testid={`button-remove-faq-${faq.faqId}`}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5" />
              Simulations
            </CardTitle>
            <CardDescription>
              Interactive simulations linked to this unit.
            </CardDescription>
          </div>
          {isEditing && (
            <Button size="sm" onClick={() => setShowSimulationDialog(true)} data-testid="button-link-simulation">
              <Plus className="h-4 w-4 mr-1" />
              Link Simulation
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {simulationsLoading ? (
            <Skeleton className="h-20 w-full" />
          ) : linkedSimulations.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Zap className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No simulations linked</p>
              <p className="text-sm">Link interactive simulations to enhance hands-on learning</p>
            </div>
          ) : (
            <div className="space-y-2">
              {linkedSimulations.map((sim) => (
                <div
                  key={sim.simulationId}
                  className="flex items-center justify-between p-3 border rounded-md"
                  data-testid={`linked-simulation-${sim.simulationId}`}
                >
                  <div className="flex items-center gap-3">
                    <Zap className="h-5 w-5 text-amber-500" />
                    <div>
                      <p className="font-medium">{sim.title}</p>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span className="capitalize">{sim.simulationType}</span>
                        {sim.link?.isMandatory && (
                          <>
                            <span>•</span>
                            <Badge variant="secondary" className="text-xs">
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Mandatory
                            </Badge>
                          </>
                        )}
                        {sim.link?.isAssessment && (
                          <>
                            <span>•</span>
                            <Badge variant="outline" className="text-xs">Assessment</Badge>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  {isEditing && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => sim.link && unlinkSimulationMutation.mutate(sim.link.linkId)}
                      disabled={unlinkSimulationMutation.isPending}
                      data-testid={`button-unlink-sim-${sim.simulationId}`}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Usage</CardTitle>
          <CardDescription>
            Where this unit is being used (reuse tracking).
          </CardDescription>
        </CardHeader>
        <CardContent>
          {usedInData && (usedInData.modules.length > 0 || usedInData.paths.length > 0) ? (
            <div className="space-y-4">
              {usedInData.modules.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                    <Layers className="h-4 w-4" />
                    Modules ({usedInData.modules.length})
                  </h4>
                  <div className="space-y-1">
                    {usedInData.modules.map((mod: any) => (
                      <Link key={mod.moduleId} href={`/cms/modules/${mod.moduleId}`}>
                        <div className="p-2 border rounded-md hover:bg-accent cursor-pointer">
                          <p className="text-sm font-medium">{mod.title}</p>
                          <p className="text-xs text-muted-foreground">{mod.moduleKey}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              {usedInData.paths.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                    <Route className="h-4 w-4" />
                    Learning Paths ({usedInData.paths.length})
                  </h4>
                  <div className="space-y-1">
                    {usedInData.paths.map((path: any) => (
                      <Link key={path.pathId} href={`/cms/paths/${path.pathId}`}>
                        <div className="p-2 border rounded-md hover:bg-accent cursor-pointer">
                          <p className="text-sm font-medium">{path.title}</p>
                          <p className="text-xs text-muted-foreground">{path.pathKey}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Not used in any modules or paths yet</p>
              <p className="text-sm">Link this unit to modules or paths to see usage here</p>
            </div>
          )}
        </CardContent>
      </Card>

      <VersionHistoryPanel
        entityType="unit"
        entityId={unitId!}
        currentData={unit}
        onRestore={() => queryClient.invalidateQueries({ queryKey: ["/api/cms/units", unitId] })}
      />

      <Dialog open={showSkillDialog} onOpenChange={setShowSkillDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Skill</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Select value={selectedSkillId} onValueChange={setSelectedSkillId}>
              <SelectTrigger data-testid="select-skill">
                <SelectValue placeholder="Select a skill" />
              </SelectTrigger>
              <SelectContent>
                {availableSkills.map((skill) => (
                  <SelectItem key={skill.skillId} value={skill.skillId}>
                    <span className="flex items-center gap-2"><Zap className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{skill.name}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {availableSkills.length === 0 && (
              <p className="text-sm text-muted-foreground">
                All skills are already linked or no skills exist.
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowSkillDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => linkSkillMutation.mutate(selectedSkillId)}
                disabled={!selectedSkillId || linkSkillMutation.isPending}
                data-testid="button-confirm-add-skill"
              >
                Add Skill
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showTopicDialog} onOpenChange={setShowTopicDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Topic</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Select value={selectedTopicId} onValueChange={setSelectedTopicId}>
              <SelectTrigger data-testid="select-topic">
                <SelectValue placeholder="Select a topic" />
              </SelectTrigger>
              <SelectContent>
                {availableTopics.map((topic) => (
                  <SelectItem key={topic.topicId} value={topic.topicId}>
                    <span className="flex items-center gap-2"><Layers className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{topic.name}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {availableTopics.length === 0 && (
              <p className="text-sm text-muted-foreground">
                All topics are already linked or no topics exist.
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowTopicDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => linkTopicMutation.mutate(selectedTopicId)}
                disabled={!selectedTopicId || linkTopicMutation.isPending}
                data-testid="button-confirm-add-topic"
              >
                Add Topic
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showFaqDialog} onOpenChange={setShowFaqDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Link FAQ</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Select value={selectedFaqId} onValueChange={setSelectedFaqId}>
              <SelectTrigger data-testid="select-faq">
                <SelectValue placeholder="Select a FAQ" />
              </SelectTrigger>
              <SelectContent>
                {availableFaqs.map((faq) => (
                  <SelectItem key={faq.faqId} value={faq.faqId}>
                    <span className="flex items-center gap-2"><HelpCircle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{faq.question}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {availableFaqs.length === 0 && (
              <p className="text-sm text-muted-foreground">
                All FAQs are already linked or no FAQs exist.
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowFaqDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => linkFaqMutation.mutate(selectedFaqId)}
                disabled={!selectedFaqId || linkFaqMutation.isPending}
                data-testid="button-confirm-add-faq"
              >
                Link FAQ
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showSimulationDialog} onOpenChange={setShowSimulationDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Link Simulation to Unit</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Select value={selectedSimulationId} onValueChange={setSelectedSimulationId}>
              <SelectTrigger data-testid="select-simulation">
                <SelectValue placeholder="Select a simulation" />
              </SelectTrigger>
              <SelectContent>
                {availableSimulations.map((sim) => (
                  <SelectItem key={sim.simulationId} value={sim.simulationId}>
                    <span className="flex items-center gap-2"><Monitor className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{sim.title} ({sim.simulationType})</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {availableSimulations.length === 0 && (
              <p className="text-sm text-muted-foreground">
                All simulations are already linked or no simulations exist.
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowSimulationDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => linkSimulationMutation.mutate(selectedSimulationId)}
                disabled={!selectedSimulationId || linkSimulationMutation.isPending}
                data-testid="button-confirm-link-simulation"
              >
                Link Simulation
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}
