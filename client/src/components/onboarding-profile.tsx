import { useState } from "react";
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

const STEPS = [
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

interface ProfileData {
  primaryRole: string;
  experienceLevel: string;
  learningGoals: string[];
  productFamiliarity: Record<string, string>;
  stylePreferences: Record<string, boolean>;
  weeklyTimeHours: number;
  skillConfidence: Record<string, number>;
}

export function OnboardingProfile({ onComplete }: { onComplete?: () => void }) {
  const [open, setOpen] = useState(true);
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

  const progress = ((step + 1) / STEPS.length) * 100;
  const canAdvance = () => {
    if (step === 0) return profile.primaryRole && profile.experienceLevel;
    if (step === 2) return profile.learningGoals.length > 0;
    return true;
  };

  const handleNext = () => {
    if (step < STEPS.length - 1) setStep(step + 1);
    else mutation.mutate(profile);
  };

  const handleDismiss = () => {
    setOpen(false);
    onComplete?.();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) handleDismiss(); }}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto" data-testid="onboarding-profile-dialog">
        <DialogTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          Personalize Your Learning
        </DialogTitle>
        <DialogDescription>
          Help us tailor your experience. This takes about 1 minute.
        </DialogDescription>

        <Progress value={progress} className="h-1.5" />

        <div className="flex gap-1 mb-2">
          {STEPS.map((s, i) => (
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
          {step === 0 && (
            <>
              <div className="space-y-2">
                <Label className="text-sm font-medium">What's your primary role?</Label>
                <RadioGroup value={profile.primaryRole} onValueChange={(v) => setProfile({ ...profile, primaryRole: v })}>
                  <div className="grid grid-cols-2 gap-2">
                    {ROLES.map((role) => (
                      <label key={role} className="flex items-center gap-2 p-2 border rounded-md cursor-pointer hover:bg-accent text-sm">
                        <RadioGroupItem value={role} />
                        {role}
                      </label>
                    ))}
                  </div>
                </RadioGroup>
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Experience level</Label>
                <RadioGroup value={profile.experienceLevel} onValueChange={(v) => setProfile({ ...profile, experienceLevel: v })}>
                  {EXPERIENCE_LEVELS.map((level) => (
                    <label key={level.value} className="flex items-center gap-3 p-3 border rounded-md cursor-pointer hover:bg-accent">
                      <RadioGroupItem value={level.value} />
                      <div>
                        <div className="text-sm font-medium">{level.label}</div>
                        <div className="text-xs text-muted-foreground">{level.desc}</div>
                      </div>
                    </label>
                  ))}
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
          <Button onClick={handleNext} disabled={!canAdvance() || mutation.isPending} data-testid="btn-profile-next">
            {step < STEPS.length - 1 ? (
              <>Next <ChevronRight className="h-4 w-4 ml-1" /></>
            ) : mutation.isPending ? (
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
