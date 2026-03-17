import { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  GraduationCap,
  Target,
  Rocket,
  ArrowRight,
  BookOpen,
  Award,
  Sparkles,
} from "lucide-react";

const GOALS = [
  { id: "foundation", label: "Build foundational knowledge", icon: BookOpen, desc: "Start with the basics and build up" },
  { id: "certify", label: "Get certified", icon: Award, desc: "Earn credentials to advance your career" },
  { id: "upskill", label: "Close skill gaps", icon: Target, desc: "Fill in what you're missing" },
  { id: "explore", label: "Explore new topics", icon: Sparkles, desc: "Browse and discover what interests you" },
];

const STEPS = [
  { title: "Welcome", icon: GraduationCap },
  { title: "Your Goal", icon: Target },
  { title: "Let's Go", icon: Rocket },
];

export function WelcomeTour() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const storageKey = `learnhub_welcome_seen_${user?.id}`;
  const alreadySeen = user ? localStorage.getItem(storageKey) === "1" : true;

  const [open, setOpen] = useState(!alreadySeen);
  const [step, setStep] = useState(0);
  const [selectedGoal, setSelectedGoal] = useState<string | null>(null);

  if (!user || alreadySeen) return null;

  const dismiss = () => {
    localStorage.setItem(storageKey, "1");
    setOpen(false);
  };

  const handleFinish = (destination: string) => {
    dismiss();
    navigate(destination);
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent
        className="sm:max-w-lg p-0 overflow-hidden"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        {/* Progress */}
        <Progress value={((step + 1) / STEPS.length) * 100} className="h-1 rounded-none" />

        <div className="p-6 pb-8">
          {/* Step 1: Welcome */}
          {step === 0 && (
            <div className="text-center space-y-6">
              <div className="mx-auto w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center">
                <GraduationCap className="h-10 w-10 text-primary" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">Welcome to LearnHub!</h2>
                <p className="text-muted-foreground mt-2 max-w-sm mx-auto">
                  Hi <span className="font-medium text-foreground">{user.name.split(" ")[0]}</span>! 
                  Let's get you started on your learning journey. This will only take a moment.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-4 pt-2">
                <div className="text-center p-3 rounded-lg bg-muted/50">
                  <BookOpen className="h-5 w-5 mx-auto mb-1 text-primary" />
                  <p className="text-xs font-medium">Learn</p>
                  <p className="text-[10px] text-muted-foreground">Courses & paths</p>
                </div>
                <div className="text-center p-3 rounded-lg bg-muted/50">
                  <Target className="h-5 w-5 mx-auto mb-1 text-primary" />
                  <p className="text-xs font-medium">Practice</p>
                  <p className="text-[10px] text-muted-foreground">Assessments & labs</p>
                </div>
                <div className="text-center p-3 rounded-lg bg-muted/50">
                  <Award className="h-5 w-5 mx-auto mb-1 text-primary" />
                  <p className="text-xs font-medium">Achieve</p>
                  <p className="text-[10px] text-muted-foreground">Badges & certs</p>
                </div>
              </div>
              <Button className="w-full gap-2" size="lg" onClick={() => setStep(1)}>
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Button>
              <button
                className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                onClick={dismiss}
              >
                Skip tour
              </button>
            </div>
          )}

          {/* Step 2: Pick a Goal */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="text-center">
                <h2 className="text-xl font-bold">What's your main goal?</h2>
                <p className="text-sm text-muted-foreground mt-1">This helps us personalize your experience</p>
              </div>
              <div className="space-y-2">
                {GOALS.map((goal) => (
                  <button
                    key={goal.id}
                    className={`w-full flex items-center gap-3 p-3 rounded-lg border text-left transition-all ${
                      selectedGoal === goal.id
                        ? "border-primary bg-primary/5 ring-1 ring-primary"
                        : "border-border hover:border-primary/40 hover:bg-muted/50"
                    }`}
                    onClick={() => setSelectedGoal(goal.id)}
                  >
                    <div className={`p-2 rounded-lg ${selectedGoal === goal.id ? "bg-primary/10" : "bg-muted"}`}>
                      <goal.icon className={`h-4 w-4 ${selectedGoal === goal.id ? "text-primary" : "text-muted-foreground"}`} />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{goal.label}</p>
                      <p className="text-xs text-muted-foreground">{goal.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setStep(0)}>Back</Button>
                <Button className="flex-1 gap-2" onClick={() => setStep(2)} disabled={!selectedGoal}>
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Let's Go */}
          {step === 2 && (
            <div className="text-center space-y-6">
              <div className="mx-auto w-20 h-20 rounded-2xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <Rocket className="h-10 w-10 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">You're all set!</h2>
                <p className="text-muted-foreground mt-2 max-w-sm mx-auto">
                  Choose where to start. You can always change direction from your dashboard.
                </p>
              </div>
              <div className="space-y-3">
                <Button
                  className="w-full gap-2 h-12"
                  size="lg"
                  onClick={() => handleFinish("/catalog")}
                >
                  <BookOpen className="h-5 w-5" />
                  Browse the Catalog
                </Button>
                <Button
                  variant="outline"
                  className="w-full gap-2 h-12"
                  size="lg"
                  onClick={() => handleFinish("/")}
                >
                  <GraduationCap className="h-5 w-5" />
                  Go to Dashboard
                </Button>
              </div>
              <button
                className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                onClick={() => setStep(1)}
              >
                ← Go back
              </button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
