import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useToast } from "@/hooks/use-toast";
import { useRoute, useLocation } from "wouter";
import {
  ArrowLeft, Save, Plus, Trash2, GripVertical, Eye,
  CheckCircle2, ChevronUp, ChevronDown, Loader2, ClipboardList,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface QuestionOption {
  optionId?: string;
  label: string;
  value: string;
  description?: string;
  orderIndex: number;
}

interface Question {
  questionId?: string;
  questionText: string;
  helpText?: string;
  questionType: string;
  isRequired: boolean;
  orderIndex: number;
  config: Record<string, any>;
  options: QuestionOption[];
}

interface Step {
  stepId?: string;
  title: string;
  description?: string;
  icon?: string;
  orderIndex: number;
  questions: Question[];
}

interface FullQuestionnaire {
  questionnaireId: string;
  questionnaireType: string;
  productId: string | null;
  title: string;
  description: string | null;
  status: string;
  versionNo: number;
  steps: Step[];
}

const QUESTION_TYPES = [
  { value: "single_select", label: "Single Select (Radio)" },
  { value: "multi_select", label: "Multi Select (Checkboxes)" },
  { value: "slider", label: "Slider (Range)" },
  { value: "slider_group", label: "Slider Group (Multiple)" },
  { value: "number_slider", label: "Number Slider" },
];

const ICONS = [
  "User", "Briefcase", "Target", "Brain", "Clock",
  "Star", "Heart", "Shield", "BookOpen", "Award",
  "Zap", "Globe", "TrendingUp", "Settings", "MessageSquare",
];

function emptyOption(index: number): QuestionOption {
  return { label: "", value: "", orderIndex: index };
}

function emptyQuestion(index: number): Question {
  return {
    questionText: "",
    questionType: "single_select",
    isRequired: false,
    orderIndex: index,
    config: {},
    options: [emptyOption(0)],
  };
}

function emptyStep(index: number): Step {
  return {
    title: "",
    orderIndex: index,
    questions: [emptyQuestion(0)],
  };
}

export default function CMSQuestionnaireBuilder() {
  const [, params] = useRoute("/cms/questionnaires/:id");
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const questionnaireId = params?.id;

  const [steps, setSteps] = useState<Step[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isDirty, setIsDirty] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const { data: questionnaire, isLoading } = useQuery<FullQuestionnaire>({
    queryKey: [`/api/cms/questionnaires/${questionnaireId}`],
    enabled: !!questionnaireId,
  });

  useEffect(() => {
    if (questionnaire) {
      setTitle(questionnaire.title);
      setDescription(questionnaire.description || "");
      setSteps(
        questionnaire.steps.length > 0
          ? questionnaire.steps
          : [emptyStep(0)]
      );
    }
  }, [questionnaire]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      // Save metadata
      await apiRequest("PATCH", `/api/cms/questionnaires/${questionnaireId}`, {
        title,
        description,
      });
      // Save structure
      await apiRequest("PUT", `/api/cms/questionnaires/${questionnaireId}/structure`, {
        steps: steps.map((s, si) => ({
          ...s,
          orderIndex: si,
          questions: s.questions.map((q, qi) => ({
            ...q,
            orderIndex: qi,
            options: q.options.map((o, oi) => ({
              ...o,
              orderIndex: oi,
            })),
          })),
        })),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/cms/questionnaires/${questionnaireId}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/cms/questionnaires"] });
      setIsDirty(false);
      toast({ title: "Questionnaire saved" });
    },
    onError: (error: Error) => {
      toast({ title: "Error saving", description: error.message, variant: "destructive" });
    },
  });

  const publishMutation = useMutation({
    mutationFn: async () => {
      // Save first, then publish
      await saveMutation.mutateAsync();
      await apiRequest("PATCH", `/api/cms/questionnaires/${questionnaireId}`, { status: "published" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/cms/questionnaires/${questionnaireId}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/cms/questionnaires"] });
      toast({ title: "Questionnaire published!", description: "Learners will now see this questionnaire." });
    },
    onError: (error: Error) => {
      toast({ title: "Error publishing", description: error.message, variant: "destructive" });
    },
  });

  const updateStep = (si: number, updates: Partial<Step>) => {
    setSteps((prev) => prev.map((s, i) => (i === si ? { ...s, ...updates } : s)));
    setIsDirty(true);
  };

  const updateQuestion = (si: number, qi: number, updates: Partial<Question>) => {
    setSteps((prev) =>
      prev.map((s, i) =>
        i === si
          ? { ...s, questions: s.questions.map((q, j) => (j === qi ? { ...q, ...updates } : q)) }
          : s
      )
    );
    setIsDirty(true);
  };

  const updateOption = (si: number, qi: number, oi: number, updates: Partial<QuestionOption>) => {
    setSteps((prev) =>
      prev.map((s, i) =>
        i === si
          ? {
              ...s,
              questions: s.questions.map((q, j) =>
                j === qi
                  ? { ...q, options: q.options.map((o, k) => (k === oi ? { ...o, ...updates } : o)) }
                  : q
              ),
            }
          : s
      )
    );
    setIsDirty(true);
  };

  const addStep = () => {
    setSteps((prev) => [...prev, emptyStep(prev.length)]);
    setIsDirty(true);
  };

  const removeStep = (si: number) => {
    setSteps((prev) => prev.filter((_, i) => i !== si));
    setIsDirty(true);
  };

  const moveStep = (si: number, dir: -1 | 1) => {
    setSteps((prev) => {
      const arr = [...prev];
      const ni = si + dir;
      if (ni < 0 || ni >= arr.length) return arr;
      [arr[si], arr[ni]] = [arr[ni], arr[si]];
      return arr;
    });
    setIsDirty(true);
  };

  const addQuestion = (si: number) => {
    setSteps((prev) =>
      prev.map((s, i) =>
        i === si ? { ...s, questions: [...s.questions, emptyQuestion(s.questions.length)] } : s
      )
    );
    setIsDirty(true);
  };

  const removeQuestion = (si: number, qi: number) => {
    setSteps((prev) =>
      prev.map((s, i) => (i === si ? { ...s, questions: s.questions.filter((_, j) => j !== qi) } : s))
    );
    setIsDirty(true);
  };

  const addOption = (si: number, qi: number) => {
    setSteps((prev) =>
      prev.map((s, i) =>
        i === si
          ? {
              ...s,
              questions: s.questions.map((q, j) =>
                j === qi ? { ...q, options: [...q.options, emptyOption(q.options.length)] } : q
              ),
            }
          : s
      )
    );
    setIsDirty(true);
  };

  const removeOption = (si: number, qi: number, oi: number) => {
    setSteps((prev) =>
      prev.map((s, i) =>
        i === si
          ? {
              ...s,
              questions: s.questions.map((q, j) =>
                j === qi ? { ...q, options: q.options.filter((_, k) => k !== oi) } : q
              ),
            }
          : s
      )
    );
    setIsDirty(true);
  };

  if (isLoading) {
    return (
      <div className="flex-1 overflow-auto p-4 md:p-6 space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!questionnaire) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <p className="text-muted-foreground">Questionnaire not found</p>
      </div>
    );
  }

  const hasContent = steps.some((s) => s.title && s.questions.some((q) => q.questionText));

  return (
    <div className="flex-1 overflow-auto p-4 md:p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/cms/questionnaires")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <ClipboardList className="h-5 w-5" />
              Questionnaire Builder
            </h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant={questionnaire.questionnaireType === "onboarding" ? "default" : "secondary"}>
                {questionnaire.questionnaireType}
              </Badge>
              <Badge variant={questionnaire.status === "published" ? "default" : "outline"}>
                {questionnaire.status}
              </Badge>
              {isDirty && <Badge variant="outline" className="text-amber-600 border-amber-300">Unsaved changes</Badge>}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setPreviewOpen(!previewOpen)}>
            <Eye className="h-4 w-4 mr-2" /> Preview
          </Button>
          <Button
            variant="outline"
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending || !isDirty}
          >
            {saveMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Save Draft
          </Button>
          <Button
            onClick={() => publishMutation.mutate()}
            disabled={publishMutation.isPending || !hasContent}
          >
            {publishMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CheckCircle2 className="h-4 w-4 mr-2" />}
            Publish
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Builder Panel */}
        <div className="lg:col-span-2 space-y-4">
          {/* Metadata */}
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Title</Label>
                  <Input
                    value={title}
                    onChange={(e) => { setTitle(e.target.value); setIsDirty(true); }}
                    placeholder="Questionnaire title"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Input
                    value={description}
                    onChange={(e) => { setDescription(e.target.value); setIsDirty(true); }}
                    placeholder="Brief description"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Steps */}
          {steps.map((step, si) => (
            <Card key={si} className="border-l-4 border-l-primary/30">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 flex-1">
                    <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab" />
                    <span className="text-xs font-semibold text-muted-foreground bg-muted px-2 py-0.5 rounded">
                      Step {si + 1}
                    </span>
                    <Input
                      value={step.title}
                      onChange={(e) => updateStep(si, { title: e.target.value })}
                      placeholder="Step title (e.g., About You)"
                      className="font-medium h-8"
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => moveStep(si, -1)} disabled={si === 0}>
                      <ChevronUp className="h-3 w-3" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => moveStep(si, 1)} disabled={si === steps.length - 1}>
                      <ChevronDown className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive"
                      onClick={() => removeStep(si)}
                      disabled={steps.length <= 1}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
                <div className="flex gap-3 mt-2">
                  <div className="flex-1">
                    <Input
                      value={step.description || ""}
                      onChange={(e) => updateStep(si, { description: e.target.value })}
                      placeholder="Step description (optional)"
                      className="h-7 text-sm"
                    />
                  </div>
                  <Select value={step.icon || ""} onValueChange={(v) => updateStep(si, { icon: v })}>
                    <SelectTrigger className="w-32 h-7 text-sm">
                      <SelectValue placeholder="Icon" />
                    </SelectTrigger>
                    <SelectContent>
                      {ICONS.map((icon) => (
                        <SelectItem key={icon} value={icon}>{icon}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {step.questions.map((question, qi) => (
                  <div key={qi} className="border rounded-lg p-3 space-y-3 bg-muted/30">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs text-muted-foreground mt-2">Q{qi + 1}</span>
                      <div className="flex-1 space-y-2">
                        <Input
                          value={question.questionText}
                          onChange={(e) => updateQuestion(si, qi, { questionText: e.target.value })}
                          placeholder="Question text"
                          className="font-medium"
                        />
                        <Input
                          value={question.helpText || ""}
                          onChange={(e) => updateQuestion(si, qi, { helpText: e.target.value })}
                          placeholder="Help text (optional)"
                          className="text-sm h-7"
                        />
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive shrink-0"
                        onClick={() => removeQuestion(si, qi)}
                        disabled={step.questions.length <= 1}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>

                    <div className="flex items-center gap-3">
                      <Select
                        value={question.questionType}
                        onValueChange={(v) => updateQuestion(si, qi, { questionType: v })}
                      >
                        <SelectTrigger className="w-48 h-8 text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {QUESTION_TYPES.map((t) => (
                            <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={question.isRequired}
                          onCheckedChange={(v) => updateQuestion(si, qi, { isRequired: v })}
                          className="scale-75"
                        />
                        <Label className="text-xs">Required</Label>
                      </div>
                    </div>

                    {/* Slider Config */}
                    {(question.questionType === "slider" || question.questionType === "number_slider") && (
                      <div className="flex gap-3">
                        <div className="space-y-1">
                          <Label className="text-xs">Min</Label>
                          <Input
                            type="number"
                            value={question.config.min ?? 0}
                            onChange={(e) => updateQuestion(si, qi, { config: { ...question.config, min: Number(e.target.value) } })}
                            className="h-7 w-20 text-sm"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Max</Label>
                          <Input
                            type="number"
                            value={question.config.max ?? 100}
                            onChange={(e) => updateQuestion(si, qi, { config: { ...question.config, max: Number(e.target.value) } })}
                            className="h-7 w-20 text-sm"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Step</Label>
                          <Input
                            type="number"
                            value={question.config.step ?? 1}
                            onChange={(e) => updateQuestion(si, qi, { config: { ...question.config, step: Number(e.target.value) } })}
                            className="h-7 w-20 text-sm"
                          />
                        </div>
                        {question.questionType === "number_slider" && (
                          <div className="space-y-1">
                            <Label className="text-xs">Unit</Label>
                            <Input
                              value={question.config.unit ?? ""}
                              onChange={(e) => updateQuestion(si, qi, { config: { ...question.config, unit: e.target.value } })}
                              placeholder="hrs/wk"
                              className="h-7 w-24 text-sm"
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {/* Slider Group Items */}
                    {question.questionType === "slider_group" && (
                      <div className="space-y-2">
                        <div className="flex gap-3 mb-1">
                          <div className="space-y-1">
                            <Label className="text-xs">Min</Label>
                            <Input
                              type="number"
                              value={question.config.min ?? 0}
                              onChange={(e) => updateQuestion(si, qi, { config: { ...question.config, min: Number(e.target.value) } })}
                              className="h-7 w-20 text-sm"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Max</Label>
                            <Input
                              type="number"
                              value={question.config.max ?? 3}
                              onChange={(e) => updateQuestion(si, qi, { config: { ...question.config, max: Number(e.target.value) } })}
                              className="h-7 w-20 text-sm"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Labels (comma-sep)</Label>
                            <Input
                              value={(question.config.labels || []).join(", ")}
                              onChange={(e) => updateQuestion(si, qi, { config: { ...question.config, labels: e.target.value.split(",").map((s: string) => s.trim()) } })}
                              placeholder="None, Basic, Intermediate, Expert"
                              className="h-7 w-64 text-sm"
                            />
                          </div>
                        </div>
                        <Label className="text-xs font-medium">Slider Items</Label>
                        {question.options.map((opt, oi) => (
                          <div key={oi} className="flex items-center gap-2">
                            <Input
                              value={opt.label}
                              onChange={(e) => updateOption(si, qi, oi, { label: e.target.value, value: e.target.value })}
                              placeholder="Item label"
                              className="h-7 text-sm"
                            />
                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeOption(si, qi, oi)} disabled={question.options.length <= 1}>
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        ))}
                        <Button variant="outline" size="sm" onClick={() => addOption(si, qi)} className="h-7 text-xs">
                          <Plus className="h-3 w-3 mr-1" /> Add Item
                        </Button>
                      </div>
                    )}

                    {/* Options for single_select / multi_select */}
                    {(question.questionType === "single_select" || question.questionType === "multi_select") && (
                      <div className="space-y-2">
                        <Label className="text-xs font-medium">Options</Label>
                        {question.options.map((opt, oi) => (
                          <div key={oi} className="flex items-center gap-2">
                            <Input
                              value={opt.label}
                              onChange={(e) => updateOption(si, qi, oi, { label: e.target.value, value: opt.value || e.target.value })}
                              placeholder="Option label"
                              className="h-7 text-sm flex-1"
                            />
                            <Input
                              value={opt.value}
                              onChange={(e) => updateOption(si, qi, oi, { value: e.target.value })}
                              placeholder="Value"
                              className="h-7 text-sm w-32"
                            />
                            <Input
                              value={opt.description || ""}
                              onChange={(e) => updateOption(si, qi, oi, { description: e.target.value })}
                              placeholder="Desc (opt)"
                              className="h-7 text-sm w-40"
                            />
                            <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={() => removeOption(si, qi, oi)} disabled={question.options.length <= 1}>
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        ))}
                        <Button variant="outline" size="sm" onClick={() => addOption(si, qi)} className="h-7 text-xs">
                          <Plus className="h-3 w-3 mr-1" /> Add Option
                        </Button>
                      </div>
                    )}
                  </div>
                ))}

                <Button variant="outline" size="sm" onClick={() => addQuestion(si)} className="w-full">
                  <Plus className="h-4 w-4 mr-2" /> Add Question
                </Button>
              </CardContent>
            </Card>
          ))}

          <Button variant="outline" onClick={addStep} className="w-full border-dashed border-2 py-6">
            <Plus className="h-4 w-4 mr-2" /> Add Step
          </Button>
        </div>

        {/* Preview Panel */}
        <div className="lg:col-span-1">
          <Card className="sticky top-6">
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <Eye className="h-4 w-4" /> Live Preview
              </CardTitle>
            </CardHeader>
            <CardContent>
              <QuestionnairePreview steps={steps} title={title} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

// Live preview component mimicking the learner-facing dialog
function QuestionnairePreview({ steps, title }: { steps: Step[]; title: string }) {
  const [previewStep, setPreviewStep] = useState(0);

  const validSteps = steps.filter((s) => s.title);
  if (validSteps.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-8">
        Add steps and questions to see a preview
      </p>
    );
  }

  const currentStep = validSteps[previewStep] || validSteps[0];
  const progress = ((previewStep + 1) / validSteps.length) * 100;

  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold">{title || "Untitled"}</p>
      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
        <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${progress}%` }} />
      </div>

      {/* Step tabs */}
      <div className="flex gap-1">
        {validSteps.map((s, i) => (
          <button
            key={i}
            onClick={() => setPreviewStep(i)}
            className={`flex-1 text-center text-[9px] py-1 rounded-sm transition-colors ${
              i === previewStep
                ? "bg-primary/10 text-primary font-medium"
                : i < previewStep
                ? "text-muted-foreground"
                : "text-muted-foreground/40"
            }`}
          >
            {s.title}
          </button>
        ))}
      </div>

      {/* Questions preview */}
      <div className="space-y-3 min-h-[120px]">
        {currentStep?.questions?.filter((q) => q.questionText).map((q, qi) => (
          <div key={qi} className="space-y-1">
            <p className="text-xs font-medium">
              {q.questionText}
              {q.isRequired && <span className="text-destructive ml-1">*</span>}
            </p>
            {q.helpText && <p className="text-[10px] text-muted-foreground">{q.helpText}</p>}

            {q.questionType === "single_select" && (
              <div className="space-y-1">
                {q.options.filter((o) => o.label).map((o, oi) => (
                  <div key={oi} className="flex items-center gap-1.5 text-[10px] p-1 border rounded">
                    <div className="h-3 w-3 rounded-full border border-muted-foreground" />
                    <span>{o.label}</span>
                    {o.description && <span className="text-muted-foreground">— {o.description}</span>}
                  </div>
                ))}
              </div>
            )}

            {q.questionType === "multi_select" && (
              <div className="space-y-1">
                {q.options.filter((o) => o.label).map((o, oi) => (
                  <div key={oi} className="flex items-center gap-1.5 text-[10px] p-1 border rounded">
                    <div className="h-3 w-3 rounded-sm border border-muted-foreground" />
                    <span>{o.label}</span>
                  </div>
                ))}
              </div>
            )}

            {(q.questionType === "slider" || q.questionType === "number_slider") && (
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-muted rounded-full">
                  <div className="h-full w-1/3 bg-primary rounded-full" />
                </div>
                <span className="text-[10px] text-muted-foreground">
                  {q.config.min ?? 0}–{q.config.max ?? 100}
                  {q.config.unit ? ` ${q.config.unit}` : ""}
                </span>
              </div>
            )}

            {q.questionType === "slider_group" && (
              <div className="space-y-1">
                {q.options.filter((o) => o.label).map((o, oi) => (
                  <div key={oi} className="space-y-0.5">
                    <span className="text-[10px]">{o.label}</span>
                    <div className="h-1 bg-muted rounded-full">
                      <div className="h-full w-1/4 bg-primary rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Navigation */}
      <div className="flex justify-between pt-2 border-t">
        <Button
          variant="outline"
          size="sm"
          className="h-6 text-[10px]"
          onClick={() => setPreviewStep(Math.max(0, previewStep - 1))}
          disabled={previewStep === 0}
        >
          Back
        </Button>
        <Button
          size="sm"
          className="h-6 text-[10px]"
          onClick={() => setPreviewStep(Math.min(validSteps.length - 1, previewStep + 1))}
          disabled={previewStep === validSteps.length - 1}
        >
          {previewStep === validSteps.length - 1 ? "Complete" : "Next"}
        </Button>
      </div>
    </div>
  );
}
