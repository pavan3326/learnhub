import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  User, Briefcase, Target, Brain, Clock,
  ChevronRight, ChevronLeft, Check, Sparkles,
} from "lucide-react";

// Fallback hardcoded steps used when no CMS questionnaire is published
const FALLBACK_STEPS = [
  { title: "About You", icon: User, desc: "Your role & experience" },
  { title: "Familiarity", icon: Briefcase, desc: "Product knowledge" },
  { title: "Goals", icon: Target, desc: "What you want to achieve" },
  { title: "Learning Style", icon: Brain, desc: "How you learn best" },
  { title: "Commitment", icon: Clock, desc: "Time & confidence" },
];

const ROLES = [
  "Financial Advisor", "Wealth Manager", "Portfolio Manager",
  "Relationship Manager", "Team Lead", "Operations", "Other",
];

const EXPERIENCE_LEVELS = [
  { value: "beginner", label: "Beginner", desc: "New to the field (0-2 years)" },
  { value: "intermediate", label: "Intermediate", desc: "Some experience (2-5 years)" },
  { value: "advanced", label: "Advanced", desc: "Highly experienced (5+ years)" },
];

const GOALS = [
  "Get certified", "Build foundational knowledge", "Close skill gaps",
  "Stay updated on regulations", "Improve client outcomes", "Career advancement",
];

const STYLES = [
  { value: "visual", label: "Visual", desc: "Videos, diagrams, charts" },
  { value: "reading", label: "Reading", desc: "Articles, documentation" },
  { value: "interactive", label: "Interactive", desc: "Labs, exercises, quizzes" },
  { value: "mixed", label: "Mixed", desc: "A blend of everything" },
];

const ICON_MAP: Record<string, typeof User> = {
  User, Briefcase, Target, Brain, Clock,
};

interface ProfileData {
  primaryRole: string;
  experienceLevel: string;
  learningGoals: string[];
  productFamiliarity: Record<string, string>;
  stylePreferences: Record<string, boolean>;
  weeklyTimeHours: number;
  skillConfidence: Record<string, number>;
}

// Dynamic questionnaire types from CMS
interface QOption {
  optionId: string;
  label: string;
  value: string;
  description?: string;
}

interface QQuestion {
  questionId: string;
  questionText: string;
  helpText?: string;
  questionType: string;
  isRequired: boolean;
  config: Record<string, any>;
  options: QOption[];
}

interface QStep {
  stepId: string;
  title: string;
  description?: string;
  icon?: string;
  questions: QQuestion[];
}

interface DynamicQuestionnaire {
  questionnaireId: string;
  title: string;
  description?: string;
  steps: QStep[];
  existingAnswers?: Record<string, any>;
}

export function OnboardingProfile({ onComplete, isEditing, externalOpen, onOpenChange }: { 
  onComplete?: () => void;
  isEditing?: boolean;
  externalOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [internalOpen, setInternalOpen] = useState(true);
  const open = externalOpen !== undefined ? externalOpen : internalOpen;
  const setOpen = (v: boolean) => {
    setInternalOpen(v);
    onOpenChange?.(v);
  };
  const [step, setStep] = useState(0);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [profile, setProfile] = useState<ProfileData>({
    primaryRole: "",
    experienceLevel: "",
    learningGoals: [],
    productFamiliarity: {},
    stylePreferences: {},
    weeklyTimeHours: 3,
    skillConfidence: {},
  });

  // Answers for dynamic questionnaire keyed by questionId
  const [dynamicAnswers, setDynamicAnswers] = useState<Record<string, any>>({});

  // Fetch CMS-configured questionnaire
  const { data: dynamicQ, isLoading: loadingQ, isError: questErr } = useQuery<DynamicQuestionnaire | null>({
    queryKey: ["/api/questionnaire/onboarding"],
    retry: 1,
  });

  const useDynamic = !questErr && !!dynamicQ?.steps?.length;

  const mutation = useMutation({
    mutationFn: (data: ProfileData) => apiRequest("POST", "/api/learner/profile", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/learner/profile"] });
      toast({ title: "Profile saved!", description: "Your learning experience is now personalized." });
      setOpen(false);
      onComplete?.();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save profile. Please try again.", variant: "destructive" });
    },
  });

  const dynamicMutation = useMutation({
    mutationFn: (data: { answers: Record<string, any> }) =>
      apiRequest("POST", `/api/questionnaire/${dynamicQ!.questionnaireId}/respond`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/questionnaire/onboarding"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learner/profile"] });
      toast({ title: "Profile saved!", description: "Your learning experience is now personalized." });
      setOpen(false);
      onComplete?.();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save profile. Please try again.", variant: "destructive" });
    },
  });

  const dSteps: QStep[] = dynamicQ?.steps ?? [];
  const stepTitles: { title: string }[] = useDynamic
    ? dSteps.map((s) => ({ title: s.title }))
    : FALLBACK_STEPS;
  const totalSteps = stepTitles.length;
  const progress = ((step + 1) / totalSteps) * 100;

  const canAdvance = () => {
    if (!useDynamic) {
      if (step === 0) return profile.primaryRole && profile.experienceLevel;
      if (step === 2) return profile.learningGoals.length > 0;
      return true;
    }
    // For dynamic: check required questions
    const currentStep = dynamicQ!.steps[step];
    if (!currentStep) return true;
    return currentStep.questions
      .filter((q: QQuestion) => q.isRequired)
      .every((q: QQuestion) => {
        const answer = dynamicAnswers[q.questionId];
        if (answer === undefined || answer === null || answer === "") return false;
        if (Array.isArray(answer) && answer.length === 0) return false;
        return true;
      });
  };

  const handleNext = () => {
    if (step < totalSteps - 1) {
      setStep(step + 1);
    } else {
      if (useDynamic) {
        dynamicMutation.mutate({ answers: dynamicAnswers });
      } else {
        mutation.mutate(profile);
      }
    }
  };

  const handleDismiss = () => {
    setOpen(false);
    onComplete?.();
  };

  const isPending = mutation.isPending || dynamicMutation.isPending;

  // If the CMS questionnaire returned null (already completed or doesn't exist)
  // and there was no error, auto-dismiss instead of showing fallback
  const alreadyCompleted = !loadingQ && !questErr && dynamicQ === null;
  useEffect(() => {
    if (alreadyCompleted && !isEditing) {
      setOpen(false);
      onComplete?.();
    }
  }, [alreadyCompleted]);

  // Don't show dialog while loading CMS questionnaire
  if (loadingQ || (alreadyCompleted && !isEditing)) return null;

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) handleDismiss(); }}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto" data-testid="onboarding-profile-dialog">
        <DialogTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          {useDynamic ? dynamicQ!.title : "Personalize Your Learning"}
        </DialogTitle>
        <DialogDescription>
          {useDynamic && dynamicQ!.description
            ? dynamicQ!.description
            : "Help us tailor your experience. This takes about 1 minute."}
        </DialogDescription>

        <Progress value={progress} className="h-1.5" />

        <div className="flex gap-1 mb-2">
          {stepTitles.map((s, i) => (
            <button
              key={i}
              onClick={() => i <= step && setStep(i)}
              className={`flex-1 text-center text-[10px] py-1 rounded-sm transition-colors ${i === step ? "bg-primary/10 text-primary font-medium" : i < step ? "text-muted-foreground" : "text-muted-foreground/40"}`}
            >
              {s.title}
            </button>
          ))}
        </div>

        <div className="space-y-4 min-h-[200px]">
          {useDynamic ? (
            <DynamicStepRenderer
              step={dynamicQ!.steps[step]}
              answers={dynamicAnswers}
              setAnswers={setDynamicAnswers}
            />
          ) : (
            <FallbackStepRenderer
              step={step}
              profile={profile}
              setProfile={setProfile}
            />
          )}
        </div>

        <div className="flex justify-between pt-2">
          <div>
            {step > 0 ? (
              <Button variant="outline" onClick={() => setStep(step - 1)} data-testid="btn-profile-back">
                <ChevronLeft className="h-4 w-4 mr-1" /> Back
              </Button>
            ) : (
              <Button variant="ghost" size="sm" onClick={handleDismiss} data-testid="btn-profile-skip">
                Skip for now
              </Button>
            )}
          </div>
          <Button onClick={handleNext} disabled={!canAdvance() || isPending} data-testid="btn-profile-next">
            {step < totalSteps - 1 ? (
              <>Next <ChevronRight className="h-4 w-4 ml-1" /></>
            ) : isPending ? (
              "Saving..."
            ) : (
              <><Check className="h-4 w-4 mr-1" /> Complete</>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Dynamic CMS-configured step renderer ──────────────────────────────────

function DynamicStepRenderer({
  step,
  answers,
  setAnswers,
}: {
  step: QStep;
  answers: Record<string, any>;
  setAnswers: React.Dispatch<React.SetStateAction<Record<string, any>>>;
}) {
  if (!step) return null;

  const setAnswer = (questionId: string, value: any) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  return (
    <div className="space-y-4">
      {step.description && (
        <p className="text-sm text-muted-foreground">{step.description}</p>
      )}
      {step.questions.map((q) => (
        <div key={q.questionId} className="space-y-2">
          <Label className="text-sm font-medium">
            {q.questionText}
            {q.isRequired && <span className="text-destructive ml-1">*</span>}
          </Label>
          {q.helpText && <p className="text-xs text-muted-foreground">{q.helpText}</p>}

          {q.questionType === "single_select" && (
            <RadioGroup
              value={answers[q.questionId] || ""}
              onValueChange={(v) => setAnswer(q.questionId, v)}
            >
              <div className="grid grid-cols-2 gap-2">
                {q.options.map((o) => (
                  <label key={o.optionId} className="flex items-start gap-2 p-3 border rounded-md cursor-pointer hover:bg-accent text-sm min-w-0">
                    <RadioGroupItem value={o.value} className="mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <span className="break-words">{o.label}</span>
                      {o.description && <span className="text-xs text-muted-foreground block break-words">{o.description}</span>}
                    </div>
                  </label>
                ))}
              </div>
            </RadioGroup>
          )}

          {q.questionType === "multi_select" && (
            <div className="grid grid-cols-1 gap-2">
              {q.options.map((o) => {
                const selected: string[] = answers[q.questionId] || [];
                return (
                  <label key={o.optionId} className="flex items-center gap-2 p-3 border rounded-md cursor-pointer hover:bg-accent">
                    <Checkbox
                      checked={selected.includes(o.value)}
                      onCheckedChange={(checked) => {
                        setAnswer(
                          q.questionId,
                          checked
                            ? [...selected, o.value]
                            : selected.filter((v) => v !== o.value)
                        );
                      }}
                    />
                    <span className="text-sm">{o.label}</span>
                  </label>
                );
              })}
            </div>
          )}

          {q.questionType === "slider" && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{(q.config.labels?.[0]) ? q.config.labels[0] : (q.config.min ?? 0)}</span>
                <span>{(q.config.labels?.[q.config.labels.length - 1]) ? q.config.labels[q.config.labels.length - 1] : (q.config.max ?? 100)}</span>
              </div>
              <Slider
                min={q.config.min ?? 0}
                max={q.config.max ?? 100}
                step={q.config.step ?? 1}
                value={[answers[q.questionId] ?? q.config.min ?? 0]}
                onValueChange={([v]) => setAnswer(q.questionId, v)}
                className="cursor-pointer"
              />
              {q.config.labels && (
                <p className="text-xs text-center text-muted-foreground">
                  {q.config.labels[answers[q.questionId] ?? 0] || ""}
                </p>
              )}
            </div>
          )}

          {q.questionType === "number_slider" && (
            <div className="flex items-center gap-4">
              <Slider
                min={q.config.min ?? 1}
                max={q.config.max ?? 20}
                step={q.config.step ?? 1}
                value={[answers[q.questionId] ?? q.config.min ?? 1]}
                onValueChange={([v]) => setAnswer(q.questionId, v)}
                className="flex-1 cursor-pointer"
              />
              <span className="text-sm font-medium w-16 text-right">
                {answers[q.questionId] ?? q.config.min ?? 1} {q.config.unit || ""}
              </span>
            </div>
          )}

          {q.questionType === "slider_group" && (
            <div className="space-y-3">
              {q.options.map((o) => {
                const groupAnswers: Record<string, number> = answers[q.questionId] || {};
                const labels = q.config.labels || [];
                return (
                  <div key={o.optionId} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span>{o.label}</span>
                      <span className="text-muted-foreground text-xs">
                        {labels[groupAnswers[o.value] ?? 0] ? labels[groupAnswers[o.value] ?? 0] : (groupAnswers[o.value] ?? "Not set")}
                      </span>
                    </div>
                    <Slider
                      min={q.config.min ?? 0}
                      max={q.config.max ?? 3}
                      step={q.config.step ?? 1}
                      value={[groupAnswers[o.value] ?? 0]}
                      onValueChange={([v]) => setAnswer(q.questionId, { ...groupAnswers, [o.value]: v })}
                      className="cursor-pointer"
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Fallback hardcoded step renderer (original behavior) ─────────────────

function FallbackStepRenderer({
  step,
  profile,
  setProfile,
}: {
  step: number;
  profile: ProfileData;
  setProfile: React.Dispatch<React.SetStateAction<ProfileData>>;
}) {
  return (
    <>
      {step === 0 && (
            <>
              <div className="space-y-2">
                <Label className="text-sm font-medium">What's your primary role?</Label>
                <RadioGroup value={profile.primaryRole} onValueChange={(v) => setProfile({ ...profile, primaryRole: v })}>
                  <div className="grid grid-cols-2 gap-2">
                    {ROLES.map((role) => (
                      <label key={role} className="flex items-start gap-2 p-3 border rounded-md cursor-pointer hover:bg-accent text-sm min-w-0">
                        <RadioGroupItem value={role} className="mt-0.5 shrink-0" />
                        <span className="break-words">{role}</span>
                      </label>
                    ))}
                  </div>
                </RadioGroup>
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Experience level</Label>
                <RadioGroup value={profile.experienceLevel} onValueChange={(v) => setProfile({ ...profile, experienceLevel: v })}>
                  <div className="grid grid-cols-2 gap-2">
                    {EXPERIENCE_LEVELS.map((level) => (
                      <label key={level.value} className="flex items-start gap-3 p-3 border rounded-md cursor-pointer hover:bg-accent min-w-0">
                        <RadioGroupItem value={level.value} className="mt-0.5 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-sm font-medium">{level.label}</div>
                          <div className="text-xs text-muted-foreground break-words">{level.desc}</div>
                        </div>
                      </label>
                    ))}
                  </div>
                </RadioGroup>
              </div>
            </>
          )}

          {step === 1 && (
            <div className="space-y-3">
              <Label className="text-sm font-medium">Rate your familiarity with these areas</Label>
              <p className="text-xs text-muted-foreground">Slide to indicate your knowledge level</p>
              {["Wealth Management", "Financial Planning", "Risk & Compliance", "Portfolio Management", "Client Advisory"].map((area) => (
                <div key={area} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span>{area}</span>
                    <span className="text-muted-foreground text-xs">
                      {(profile.productFamiliarity[area] as string) || "Not set"}
                    </span>
                  </div>
                  <Slider
                    min={0}
                    max={3}
                    step={1}
                    value={[["None", "Basic", "Intermediate", "Expert"].indexOf(profile.productFamiliarity[area] || "None")]}
                    onValueChange={([v]) => {
                      const labels = ["None", "Basic", "Intermediate", "Expert"];
                      setProfile({
                        ...profile,
                        productFamiliarity: { ...profile.productFamiliarity, [area]: labels[v] },
                      });
                    }}
                    className="cursor-pointer"
                  />
                </div>
              ))}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <Label className="text-sm font-medium">What are your learning goals?</Label>
              <p className="text-xs text-muted-foreground">Select all that apply</p>
              <div className="grid grid-cols-1 gap-2">
                {GOALS.map((goal) => (
                  <label key={goal} className="flex items-center gap-2 p-3 border rounded-md cursor-pointer hover:bg-accent">
                    <Checkbox
                      checked={profile.learningGoals.includes(goal)}
                      onCheckedChange={(checked) => {
                        setProfile({
                          ...profile,
                          learningGoals: checked
                            ? [...profile.learningGoals, goal]
                            : profile.learningGoals.filter((g) => g !== goal),
                        });
                      }}
                    />
                    <span className="text-sm">{goal}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <Label className="text-sm font-medium">How do you prefer to learn?</Label>
              <RadioGroup
                value={Object.entries(profile.stylePreferences).find(([, v]) => v)?.[0] || ""}
                onValueChange={(v) => setProfile({ ...profile, stylePreferences: { [v]: true } })}
              >
                {STYLES.map((style) => (
                  <label key={style.value} className="flex items-center gap-3 p-3 border rounded-md cursor-pointer hover:bg-accent">
                    <RadioGroupItem value={style.value} />
                    <div>
                      <div className="text-sm font-medium">{style.label}</div>
                      <div className="text-xs text-muted-foreground">{style.desc}</div>
                    </div>
                  </label>
                ))}
              </RadioGroup>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium">How many hours per week can you dedicate?</Label>
                <div className="flex items-center gap-4">
                  <Slider
                    min={1}
                    max={20}
                    step={1}
                    value={[profile.weeklyTimeHours]}
                    onValueChange={([v]) => setProfile({ ...profile, weeklyTimeHours: v })}
                    className="flex-1"
                  />
                  <span className="text-sm font-medium w-16 text-right">{profile.weeklyTimeHours} hrs/wk</span>
                </div>
              </div>
              <div className="space-y-3">
                <Label className="text-sm font-medium">Rate your confidence in these skills</Label>
                {["Financial Analysis", "Client Communication", "Regulatory Compliance", "Technology Tools"].map((skill) => (
                  <div key={skill} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span>{skill}</span>
                      <span className="text-xs text-muted-foreground">{profile.skillConfidence[skill] ?? 50}%</span>
                    </div>
                    <Slider
                      min={0}
                      max={100}
                      step={10}
                      value={[profile.skillConfidence[skill] ?? 50]}
                      onValueChange={([v]) => setProfile({ ...profile, skillConfidence: { ...profile.skillConfidence, [skill]: v } })}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
    </>
  );
}
