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
  FileCheck,
  Clock,
  AlertCircle,
  Eye,
  FileText,
  Video,
  HelpCircle,
  ClipboardList,
  Package,
  Plus,
  Trash2,
  CheckCircle,
} from "lucide-react";

interface CMSUnit {
  unitId: string;
  unitKey: string;
  title: string;
  description: string | null;
  unitType: string;
  estimatedDuration: number | null;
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

function getStatusBadge(status: string) {
  switch (status) {
    case "published":
      return <Badge className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"><FileCheck className="h-3 w-3 mr-1" />Published</Badge>;
    case "in_review":
      return <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"><Clock className="h-3 w-3 mr-1" />In Review</Badge>;
    default:
      return <Badge variant="secondary"><AlertCircle className="h-3 w-3 mr-1" />Draft</Badge>;
  }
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
  const [assessmentDialogOpen, setAssessmentDialogOpen] = useState(false);

  const { data: unit, isLoading } = useQuery<CMSUnit>({
    queryKey: ["/api/cms/units", unitId],
    enabled: !!unitId,
  });

  const { data: linkedAssessments = [], isLoading: assessmentsLoading } = useQuery<LinkedAssessment[]>({
    queryKey: ["/api/cms/units", unitId, "assessments"],
    enabled: !!unitId,
  });

  const { data: allAssessments = [] } = useQuery<CMSAssessment[]>({
    queryKey: ["/api/cms/assessments"],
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

  const linkedAssessmentIds = new Set(linkedAssessments.map(l => l.assessmentId));
  const availableAssessments = allAssessments.filter(a => !linkedAssessmentIds.has(a.assessmentId));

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
    <div className="p-6 space-y-6" data-testid="cms-unit-detail">
      <div className="flex items-center gap-4">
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
            {getStatusBadge(unit.status)}
          </div>
          <p className="text-muted-foreground">{unit.unitKey}</p>
        </div>
        <Link href={`/cms/units/${unitId}/edit`}>
          <Button variant="outline" data-testid="button-edit">
            <Edit className="h-4 w-4 mr-2" />
            Edit Unit
          </Button>
        </Link>
        <Button variant="outline" data-testid="button-preview">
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
              <label className="text-sm font-medium">Est. Duration</label>
              <p className="text-muted-foreground">
                {unit.estimatedDuration ? `${unit.estimatedDuration} min` : "Not set"}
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
        <CardHeader>
          <CardTitle>Content Blocks</CardTitle>
          <CardDescription>
            Content blocks that make up this learning unit.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Content blocks editor coming soon</p>
            <p className="text-sm">Use the Edit button to add content blocks to this unit</p>
          </div>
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
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => unlinkAssessmentMutation.mutate(assessment.assessmentId)}
                    disabled={unlinkAssessmentMutation.isPending}
                    data-testid={`button-unlink-${assessment.assessmentId}`}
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
        <CardHeader>
          <CardTitle>Usage</CardTitle>
          <CardDescription>
            Where this unit is being used (reuse tracking).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Reuse tracking coming soon</p>
            <p className="text-sm">See which modules include this unit</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
