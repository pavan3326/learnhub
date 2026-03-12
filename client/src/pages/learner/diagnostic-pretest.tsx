import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ProgressBar } from "@/components/progress-bar";
import { Badge } from "@/components/ui/badge";
import { TopBar } from "@/components/top-bar";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Brain, ChevronRight, ChevronLeft, CheckCircle2,
  SkipForward, AlertTriangle, Target, Loader2,
} from "lucide-react";

interface DiagnosticQuestion {
  questionId: string;
  questionType: string;
  questionText: string;
  difficulty: string;
  points: number;
  metadata: any;
}

interface DiagnosticPayload {
  questions: DiagnosticQuestion[];
  unitMap: Record<string, string[]>;
  unitTitles: Record<string, string>;
  totalQuestions: number;
}

interface DiagnosticResultData {
  resultId: string;
  overallScore: number;
  unitProficiencies: Record<string, { correct: number; total: number; score: number }>;
  recommendedPlan: Record<string, string>;
  exemptionThreshold: number;
  exemptedCount: number;
  requiredCount: number;
}

export default function DiagnosticPreTest() {
  const { productId } = useParams();
  const [, navigate] = useLocation();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<DiagnosticResultData | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: diagnostic, isLoading } = useQuery<DiagnosticPayload>({
    queryKey: [`/api/learner/diagnostics/${productId}/generate`],
    queryFn: () => apiRequest("POST", `/api/learner/diagnostics/${productId}/generate`, { questionsPerUnit: 3 }) as Promise<DiagnosticPayload>,
    enabled: !!productId,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      apiRequest("POST", `/api/learner/diagnostics/${productId}/submit`, {
        answers,
        unitMap: diagnostic?.unitMap,
      }) as Promise<DiagnosticResultData>,
    onSuccess: (data: DiagnosticResultData) => {
      setResult(data);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to submit diagnostic.", variant: "destructive" });
    },
  });

  const acceptPlanMutation = useMutation({
    mutationFn: () => apiRequest("POST", `/api/learner/diagnostics/${productId}/accept-plan`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/learner/product-enrollments`] });
      toast({ title: "Plan accepted!", description: "Your exempted units have been marked." });
      navigate(`/learn/product/${productId}`);
    },
  });

  const questions = diagnostic?.questions || [];
  const currentQ = questions[currentIndex];
  const progress = questions.length > 0 ? ((currentIndex + 1) / questions.length) * 100 : 0;

  const options = useMemo(() => {
    if (!currentQ?.metadata?.options) return [];
    return Array.isArray(currentQ.metadata.options) ? currentQ.metadata.options : [];
  }, [currentQ]);

  if (isLoading) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="Diagnostic Pre-Test" />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="Diagnostic Pre-Test" />
        <div className="flex-1 flex items-center justify-center p-6">
          <Card className="p-8 text-center max-w-md">
            <AlertTriangle className="h-12 w-12 text-amber-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">No Diagnostic Available</h2>
            <p className="text-muted-foreground mb-4">This product doesn't have enough assessment questions for a diagnostic.</p>
            <Button onClick={() => navigate(`/learn/product/${productId}`)}>
              Continue to Product
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  // Results view
  if (result) {
    const proficiencies = Object.entries(result.unitProficiencies);
    return (
      <div className="flex flex-col h-full">
        <TopBar title="Diagnostic Results" />
        <main className="flex-1 overflow-auto p-4 md:p-6">
          <div className="max-w-2xl mx-auto space-y-6">
            <Card className="p-6 text-center">
              <div className="relative w-24 h-24 mx-auto mb-4">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="8" className="text-muted" />
                  <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="8"
                    className={result.overallScore >= result.exemptionThreshold ? "text-green-500" : "text-primary"}
                    strokeDasharray={`${2 * Math.PI * 45}`}
                    strokeDashoffset={`${2 * Math.PI * 45 * (1 - result.overallScore / 100)}`}
                    strokeLinecap="round"
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-2xl font-bold">
                  {result.overallScore}%
                </span>
              </div>
              <h2 className="text-xl font-bold">Your Diagnostic Score</h2>
              <p className="text-muted-foreground mt-1">
                {result.exemptedCount > 0
                  ? `You can skip ${result.exemptedCount} unit${result.exemptedCount > 1 ? "s" : ""} based on your knowledge.`
                  : "All units are recommended for you to complete."}
              </p>
            </Card>

            <Card className="p-6">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <Target className="h-4 w-4" />
                Personalized Learning Plan
              </h3>
              <div className="space-y-3">
                {proficiencies.map(([unitId, prof]) => {
                  const unitTitle = diagnostic?.unitTitles?.[unitId] || unitId;
                  const planStatus = result.recommendedPlan[unitId];
                  return (
                    <div key={unitId} className="flex items-center gap-3 p-3 border rounded-lg">
                      {planStatus === "exempted" ? (
                        <CheckCircle2 className="h-5 w-5 text-green-500 shrink-0" />
                      ) : (
                        <Brain className="h-5 w-5 text-primary shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{unitTitle}</p>
                        <p className="text-xs text-muted-foreground">
                          {prof.correct}/{prof.total} correct · {prof.score}%
                        </p>
                      </div>
                      <Badge variant={planStatus === "exempted" ? "secondary" : "default"} className="shrink-0">
                        {planStatus === "exempted" ? "Skip" : "Required"}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </Card>

            <div className="flex gap-3 justify-center">
              <Button variant="outline" onClick={() => navigate(`/learn/product/${productId}`)}>
                <SkipForward className="h-4 w-4 mr-1" /> Skip, Do Everything
              </Button>
              <Button onClick={() => acceptPlanMutation.mutate()} disabled={acceptPlanMutation.isPending}>
                <CheckCircle2 className="h-4 w-4 mr-1" />
                {acceptPlanMutation.isPending ? "Applying..." : "Accept Plan"}
              </Button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Question taking view
  return (
    <div className="flex flex-col h-full">
      <TopBar title="Diagnostic Pre-Test" />
      <main className="flex-1 overflow-auto p-4 md:p-6">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-primary" />
              <span className="text-sm font-medium">Question {currentIndex + 1} of {questions.length}</span>
            </div>
            <Badge variant="outline" className="capitalize">{currentQ.difficulty}</Badge>
          </div>

          <ProgressBar value={progress} size="sm" />

          <Card className="p-6">
            <p className="text-lg font-medium mb-6" data-testid="diagnostic-question-text">
              {currentQ.questionText}
            </p>

            <RadioGroup
              value={answers[currentQ.questionId] || ""}
              onValueChange={(v) => setAnswers({ ...answers, [currentQ.questionId]: v })}
            >
              <div className="space-y-3">
                {options.map((option: any, idx: number) => {
                  const optionValue = typeof option === "string" ? option : option.value || option.text || String(idx);
                  const optionLabel = typeof option === "string" ? option : option.text || option.label || String(idx);
                  return (
                    <label
                      key={idx}
                      className={`flex items-center gap-3 p-4 border rounded-lg cursor-pointer transition-colors hover:bg-accent ${answers[currentQ.questionId] === String(optionValue) ? "border-primary bg-primary/5" : ""}`}
                    >
                      <RadioGroupItem value={String(optionValue)} />
                      <span className="text-sm">{optionLabel}</span>
                    </label>
                  );
                })}
              </div>
            </RadioGroup>
          </Card>

          <div className="flex justify-between">
            <Button
              variant="outline"
              onClick={() => setCurrentIndex(Math.max(0, currentIndex - 1))}
              disabled={currentIndex === 0}
            >
              <ChevronLeft className="h-4 w-4 mr-1" /> Previous
            </Button>

            {currentIndex < questions.length - 1 ? (
              <Button onClick={() => setCurrentIndex(currentIndex + 1)}>
                Next <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            ) : (
              <Button
                onClick={() => submitMutation.mutate()}
                disabled={submitMutation.isPending}
              >
                {submitMutation.isPending ? (
                  <><Loader2 className="h-4 w-4 mr-1 animate-spin" /> Submitting...</>
                ) : (
                  <><CheckCircle2 className="h-4 w-4 mr-1" /> Submit Diagnostic</>
                )}
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
