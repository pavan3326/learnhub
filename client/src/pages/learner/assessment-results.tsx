import { useRoute, Link, useSearch } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/lib/auth-context";
import { celebrateCompletion } from "@/lib/confetti";
import { PageTransition, StaggerContainer, StaggerItem, FadeIn } from "@/components/motion";
import { TopBar } from "@/components/top-bar";
import { AnimatedCounter, SuccessCheckmark, FloatingXP, LoadingWithTips } from "@/components/ui/animated-components";
import { 
  ArrowLeft, 
  CheckCircle2, 
  XCircle, 
  Trophy,
  Clock,
  Target,
  RotateCcw,
  Info,
  HelpCircle,
  Lightbulb
} from "lucide-react";
import type { CMSTip } from "@shared/schema";

interface QuestionOption {
  optionId: string;
  optionText: string;
  isCorrect: boolean;
  orderIndex: number;
}

interface Question {
  questionId: string;
  questionType: string;
  questionText: string;
  points: number;
  explanation?: string;
  metadata?: {
    matchPairs?: { left: string; right: string }[];
    blankAnswer?: string;
    acceptableAnswers?: string[];
    modelAnswer?: string;
    gradingMode?: string;
    [key: string]: any;
  };
  options: QuestionOption[];
}

interface Assessment {
  assessmentId: string;
  title: string;
  description?: string;
  passScorePercent?: number;
  maxAttempts?: number;
}

interface Attempt {
  attemptId: string;
  assessmentId: string;
  attemptNumber: number;
  status: string;
  answers: Record<string, string>;
  score: number;
  maxScore: number;
  percentScore: number;
  passed: boolean;
  startedAt: string;
  submittedAt: string;
  timeSpentSecs: number;
}

interface ResultsData {
  attempt: Attempt;
  assessment: Assessment;
  questions: Question[];
}

export default function AssessmentResults() {
  const [, params] = useRoute("/learn/assessments/:assessmentId/results/:attemptId");
  const { assessmentId, attemptId } = params || {};
  const { user } = useAuth();
  const searchString = useSearch();

  // Navigation context passed through from assessment-take
  const searchParams = new URLSearchParams(searchString);
  const pathId = searchParams.get("pathId");
  const productId = searchParams.get("productId");
  const unitId = searchParams.get("unitId");
  const contextQuery = [
    pathId && `pathId=${pathId}`,
    productId && `productId=${productId}`,
    unitId && `unitId=${unitId}`,
  ].filter(Boolean).join("&");

  // Where to go back to based on context
  const backUrl = pathId ? `/path/${pathId}` : productId ? `/learn/products/${productId}` : "/learn/dashboard";
  const backLabel = pathId ? "Back to Path" : productId ? "Back to Course" : "Back to Dashboard";

  const { data, isLoading, error } = useQuery<ResultsData>({
    queryKey: ["/api/learner/attempts", attemptId, "results"],
    queryFn: async () => {
      const res = await fetch(`/api/learner/attempts/${attemptId}/results`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch results");
      return res.json();
    },
    enabled: !!attemptId && !!user,
  });

  const [showXP, setShowXP] = useState(false);

  // Celebrate when passed
  useEffect(() => {
    if (data?.attempt?.passed) {
      celebrateCompletion();
      // Show floating XP after a short delay
      setTimeout(() => setShowXP(true), 600);
    }
  }, [data?.attempt?.passed]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (mins > 0) {
      return `${mins}m ${secs}s`;
    }
    return `${secs}s`;
  };

  if (isLoading) {
    return <LoadingWithTips title="Calculating Your Results..." />;
  }

  if (error || !data) {
    return (
      <div className="p-6 text-center">
        <XCircle className="h-12 w-12 mx-auto mb-4 text-destructive" />
        <h2 className="text-xl font-semibold mb-2">Results Not Available</h2>
        <p className="text-muted-foreground mb-4">Could not load assessment results.</p>
        <Link href={backUrl}>
          <Button data-testid="button-back-dashboard">
            <ArrowLeft className="h-4 w-4 mr-2" />
            {backLabel}
          </Button>
        </Link>
      </div>
    );
  }

  const { attempt, assessment, questions } = data;

  // Compute correct count across all question types
  const correctCount = questions.filter((q) => {
    const answer = attempt.answers[q.questionId];
    if (!answer) return false;
    const qType = q.questionType;
    const meta = q.metadata || {};

    if (qType === "fill_blank") {
      const acceptable: string[] = meta.acceptableAnswers
        ? meta.acceptableAnswers.map((a: string) => a.trim().toLowerCase())
        : meta.blankAnswer
          ? [meta.blankAnswer.trim().toLowerCase()]
          : [];
      return acceptable.includes(answer.trim().toLowerCase());
    }
    if (qType === "matching") {
      try {
        const submitted: { left: string; right: string }[] = JSON.parse(answer);
        const correct = meta.matchPairs || [];
        return correct.length > 0 && correct.every((cp: any) =>
          submitted.some((sp: any) =>
            sp.left?.trim().toLowerCase() === cp.left?.trim().toLowerCase() &&
            sp.right?.trim().toLowerCase() === cp.right?.trim().toLowerCase()
          )
        );
      } catch { return false; }
    }
    if (qType === "short_answer") {
      if (meta.gradingMode === "exact" && meta.modelAnswer) {
        return answer.trim().toLowerCase() === meta.modelAnswer.trim().toLowerCase();
      }
      return false; // manual grading
    }
    if (qType === "multi_choice") {
      const selectedIds = answer.split(",").map((s: string) => s.trim()).filter(Boolean);
      const correctIds = q.options.filter(o => o.isCorrect).map(o => o.optionId);
      return correctIds.length > 0 &&
        correctIds.every(id => selectedIds.includes(id)) &&
        selectedIds.every(id => correctIds.includes(id));
    }
    // single_choice, true_false
    const correctOption = q.options.find(o => o.isCorrect);
    if (correctOption && correctOption.optionId === answer) return true;
    // Fallback for true_false: match by option text for legacy answers
    if (qType === "true_false") {
      const matchedOption = q.options.find(o => o.optionText?.toLowerCase() === answer?.toLowerCase());
      return matchedOption ? matchedOption.isCorrect : false;
    }
    return false;
  }).length;

  // Helper to determine if a question was answered correctly
  const isQuestionCorrect = (question: Question): boolean | null => {
    const answer = attempt.answers[question.questionId];
    if (!answer) return false;
    const qType = question.questionType;
    const meta = question.metadata || {};

    if (qType === "short_answer" && meta.gradingMode !== "exact") return null; // needs manual review
    if (qType === "fill_blank") {
      const acceptable: string[] = meta.acceptableAnswers
        ? meta.acceptableAnswers.map((a: string) => a.trim().toLowerCase())
        : meta.blankAnswer ? [meta.blankAnswer.trim().toLowerCase()] : [];
      return acceptable.includes(answer.trim().toLowerCase());
    }
    if (qType === "matching") {
      try {
        const submitted: { left: string; right: string }[] = JSON.parse(answer);
        const correct = meta.matchPairs || [];
        const matchCount = correct.filter((cp: any) =>
          submitted.some((sp: any) =>
            sp.left?.trim().toLowerCase() === cp.left?.trim().toLowerCase() &&
            sp.right?.trim().toLowerCase() === cp.right?.trim().toLowerCase()
          )
        ).length;
        return matchCount === correct.length;
      } catch { return false; }
    }
    if (qType === "short_answer" && meta.gradingMode === "exact" && meta.modelAnswer) {
      return answer.trim().toLowerCase() === meta.modelAnswer.trim().toLowerCase();
    }
    if (qType === "multi_choice") {
      const selectedIds = answer.split(",").map((s: string) => s.trim()).filter(Boolean);
      const correctIds = question.options.filter(o => o.isCorrect).map(o => o.optionId);
      return correctIds.length > 0 &&
        correctIds.every(id => selectedIds.includes(id)) &&
        selectedIds.every(id => correctIds.includes(id));
    }
    const correctOption = question.options.find(o => o.isCorrect);
    if (correctOption && correctOption.optionId === answer) return true;
    // Fallback for true_false: match by option text for legacy answers
    if (qType === "true_false") {
      const matchedOption = question.options.find(o => o.optionText?.toLowerCase() === answer?.toLowerCase());
      return matchedOption ? matchedOption.isCorrect : false;
    }
    return false;
  };

  return (
    <div className="flex flex-col h-full">
    <TopBar title="Assessment Results" />
    <div className="flex-1 overflow-y-auto">
    <PageTransition>
    <div className="p-6 max-w-4xl mx-auto space-y-6 pb-12">
      {/* Floating XP */}
      <FloatingXP points={attempt.score} show={showXP} onDone={() => setShowXP(false)} />

      <FadeIn>
      <div className="flex items-center gap-4">
        <Link href={backUrl}>
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-assessment-title">{assessment.title}</h1>
          <p className="text-muted-foreground">Assessment Results - Attempt #{attempt.attemptNumber}</p>
        </div>
      </div>
      </FadeIn>

      <FadeIn delay={0.15}>
      <Card className={attempt.passed ? "border-green-500" : "border-red-500"} data-testid="card-score-summary">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row items-center gap-6">
            {/* Animated score circle */}
            <div className="relative flex items-center justify-center w-32 h-32">
              {attempt.passed && <SuccessCheckmark size={128} className="absolute inset-0 opacity-10" />}
              <div className="flex items-center justify-center w-32 h-32 rounded-full border-4" style={{ borderColor: attempt.passed ? "#60A563" : "#D32F2F" }}>
                <div className="text-center">
                  <div className="text-3xl font-bold" data-testid="text-percent-score">
                    <AnimatedCounter value={attempt.percentScore} suffix="%" duration={1.2} />
                  </div>
                  <div className="text-sm text-muted-foreground">Score</div>
                </div>
              </div>
            </div>
            
            <div className="flex-1 space-y-4">
              <div className="flex items-center gap-2">
                {attempt.passed ? (
                  <>
                    <Trophy className="h-6 w-6 text-green-500" />
                    <span className="text-xl font-semibold text-green-600" data-testid="text-pass-status">Passed!</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-6 w-6 text-red-500" />
                    <span className="text-xl font-semibold text-red-600" data-testid="text-pass-status">Not Passed</span>
                  </>
                )}
              </div>
              
              <StaggerContainer className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StaggerItem>
                <div className="text-center p-3 bg-muted rounded-lg">
                  <Target className="h-5 w-5 mx-auto mb-1 text-muted-foreground" />
                  <div className="font-semibold" data-testid="text-score"><AnimatedCounter value={attempt.score} duration={1} />/{attempt.maxScore}</div>
                  <div className="text-xs text-muted-foreground">Points</div>
                </div>
                </StaggerItem>
                <StaggerItem>
                <div className="text-center p-3 bg-muted rounded-lg">
                  <Clock className="h-5 w-5 mx-auto mb-1 text-muted-foreground" />
                  <div className="font-semibold" data-testid="text-time-spent">{formatTime(attempt.timeSpentSecs)}</div>
                  <div className="text-xs text-muted-foreground">Time</div>
                </div>
                </StaggerItem>
                <StaggerItem>
                <div className="text-center p-3 bg-muted rounded-lg">
                  <CheckCircle2 className="h-5 w-5 mx-auto mb-1 text-muted-foreground" />
                  <div className="font-semibold"><AnimatedCounter value={correctCount} duration={0.8} />/{questions.length}</div>
                  <div className="text-xs text-muted-foreground">Correct</div>
                </div>
                </StaggerItem>
                <StaggerItem>
                <div className="text-center p-3 bg-muted rounded-lg">
                  <RotateCcw className="h-5 w-5 mx-auto mb-1 text-muted-foreground" />
                  <div className="font-semibold">#{attempt.attemptNumber}</div>
                  <div className="text-xs text-muted-foreground">Attempt</div>
                </div>
                </StaggerItem>
              </StaggerContainer>

              {assessment.passScorePercent && (
                <div className="text-sm text-muted-foreground">
                  Passing score: {assessment.passScorePercent}%
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
      </FadeIn>

      <PostAssessmentTip />

      <FadeIn delay={0.3}>
      <Card>
        <CardHeader>
          <CardTitle>Answer Review</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6 stagger-in">
          {questions.map((question, idx) => {
            const userAnswer = attempt.answers[question.questionId];
            const correct = isQuestionCorrect(question);
            const meta = question.metadata || {};

            return (
              <div key={question.questionId} className="border rounded-lg p-4" data-testid={`card-question-review-${idx}`}>
                <div className="flex items-start gap-3 mb-3">
                  <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                    correct === null ? "bg-yellow-100 text-yellow-600" :
                    correct ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600"
                  }`}>
                    {correct === null ? <HelpCircle className="h-5 w-5" /> :
                     correct ? <CheckCircle2 className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium">Question {idx + 1}</span>
                      <Badge variant="outline">{question.points} pt{question.points !== 1 ? "s" : ""}</Badge>
                      <Badge variant="secondary" className="text-xs capitalize">{question.questionType.replace("_", " ")}</Badge>
                    </div>
                    <p className="text-foreground">{question.questionText}</p>
                  </div>
                </div>

                <div className="space-y-2 ml-11">
                  {/* Option-based questions: single_choice, multi_choice, true_false */}
                  {(question.questionType === "single_choice" || question.questionType === "true_false" || question.questionType === "mcq") && (
                    <>
                      {question.options.map((option) => {
                        const isSelected = option.optionId === userAnswer ||
                          (question.questionType === "true_false" && option.optionText?.toLowerCase() === userAnswer?.toLowerCase());
                        const isThisCorrect = option.isCorrect;

                        let className = "p-3 rounded-lg border ";
                        if (isThisCorrect) {
                          className += "bg-green-50 border-green-300 dark:bg-green-950 dark:border-green-800";
                        } else if (isSelected && !isThisCorrect) {
                          className += "bg-red-50 border-red-300 dark:bg-red-950 dark:border-red-800";
                        } else {
                          className += "bg-muted/30";
                        }

                        return (
                          <div key={option.optionId} className={className}>
                            <div className="flex items-center gap-2">
                              {isThisCorrect && <CheckCircle2 className="h-4 w-4 text-green-600" />}
                              {isSelected && !isThisCorrect && <XCircle className="h-4 w-4 text-red-600" />}
                              <span className={isSelected ? "font-medium" : ""}>{option.optionText}</span>
                              {isSelected && <Badge variant="secondary" className="ml-auto">Your answer</Badge>}
                              {isThisCorrect && <Badge variant="default" className="ml-auto bg-green-600">Correct</Badge>}
                            </div>
                          </div>
                        );
                      })}
                    </>
                  )}

                  {/* Multi-choice question review */}
                  {(question.questionType === "multi_choice" || question.questionType === "multiple_choice" || question.questionType === "multi_select") && (
                    <>
                      {question.options.map((option) => {
                        const selectedIds = userAnswer ? userAnswer.split(",").map(s => s.trim()) : [];
                        const isSelected = selectedIds.includes(option.optionId);
                        const isThisCorrect = option.isCorrect;

                        let className = "p-3 rounded-lg border ";
                        if (isThisCorrect) {
                          className += "bg-green-50 border-green-300 dark:bg-green-950 dark:border-green-800";
                        } else if (isSelected && !isThisCorrect) {
                          className += "bg-red-50 border-red-300 dark:bg-red-950 dark:border-red-800";
                        } else {
                          className += "bg-muted/30";
                        }

                        return (
                          <div key={option.optionId} className={className}>
                            <div className="flex items-center gap-2">
                              {isThisCorrect && <CheckCircle2 className="h-4 w-4 text-green-600" />}
                              {isSelected && !isThisCorrect && <XCircle className="h-4 w-4 text-red-600" />}
                              <span className={isSelected ? "font-medium" : ""}>{option.optionText}</span>
                              {isSelected && <Badge variant="secondary" className="ml-auto">Your answer</Badge>}
                              {isThisCorrect && <Badge variant="default" className="ml-auto bg-green-600">Correct</Badge>}
                            </div>
                          </div>
                        );
                      })}
                    </>
                  )}

                  {/* Fill in the Blank review */}
                  {question.questionType === "fill_blank" && (
                    <div className="space-y-2">
                      <div className={`p-3 rounded-lg border ${correct ? "bg-green-50 border-green-300 dark:bg-green-950 dark:border-green-800" : "bg-red-50 border-red-300 dark:bg-red-950 dark:border-red-800"}`}>
                        <div className="flex items-center gap-2">
                          {correct ? <CheckCircle2 className="h-4 w-4 text-green-600" /> : <XCircle className="h-4 w-4 text-red-600" />}
                          <span className="font-medium">Your answer: {userAnswer || "(no answer)"}</span>
                        </div>
                      </div>
                      {!correct && (
                        <div className="p-3 rounded-lg border bg-green-50 border-green-300 dark:bg-green-950 dark:border-green-800">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4 text-green-600" />
                            <span>Correct answer: {meta.blankAnswer || (meta.acceptableAnswers && meta.acceptableAnswers.join(" / ")) || "N/A"}</span>
                            <Badge variant="default" className="ml-auto bg-green-600">Correct</Badge>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Matching review */}
                  {question.questionType === "matching" && (
                    <div className="space-y-2">
                      {(() => {
                        const correctPairs: { left: string; right: string }[] = meta.matchPairs || [];
                        let submittedPairs: { left: string; right: string }[] = [];
                        try { submittedPairs = userAnswer ? JSON.parse(userAnswer) : []; } catch { submittedPairs = []; }

                        return correctPairs.map((cp, pIdx) => {
                          const submitted = submittedPairs.find(sp =>
                            sp.left?.trim().toLowerCase() === cp.left?.trim().toLowerCase()
                          );
                          const isMatch = submitted &&
                            submitted.right?.trim().toLowerCase() === cp.right?.trim().toLowerCase();

                          return (
                            <div key={pIdx} className={`p-3 rounded-lg border ${isMatch ? "bg-green-50 border-green-300 dark:bg-green-950 dark:border-green-800" : "bg-red-50 border-red-300 dark:bg-red-950 dark:border-red-800"}`}>
                              <div className="flex items-center gap-2">
                                {isMatch ? <CheckCircle2 className="h-4 w-4 text-green-600" /> : <XCircle className="h-4 w-4 text-red-600" />}
                                <span className="font-medium">{cp.left}</span>
                                <span className="text-muted-foreground">→</span>
                                {isMatch ? (
                                  <span className="text-green-700 dark:text-green-400">{cp.right}</span>
                                ) : (
                                  <>
                                    <span className="text-red-600 line-through">{submitted?.right || "(no answer)"}</span>
                                    <span className="text-green-700 dark:text-green-400 ml-2">✓ {cp.right}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  )}

                  {/* Short Answer review */}
                  {question.questionType === "short_answer" && (
                    <div className="space-y-2">
                      <div className={`p-3 rounded-lg border ${
                        correct === null ? "bg-yellow-50 border-yellow-300 dark:bg-yellow-950 dark:border-yellow-800" :
                        correct ? "bg-green-50 border-green-300 dark:bg-green-950 dark:border-green-800" :
                        "bg-red-50 border-red-300 dark:bg-red-950 dark:border-red-800"
                      }`}>
                        <div className="flex items-center gap-2">
                          {correct === null ? <HelpCircle className="h-4 w-4 text-yellow-600" /> :
                           correct ? <CheckCircle2 className="h-4 w-4 text-green-600" /> :
                           <XCircle className="h-4 w-4 text-red-600" />}
                          <span className="font-medium">Your answer: {userAnswer || "(no answer)"}</span>
                          {correct === null && <Badge variant="secondary" className="ml-auto">Pending Review</Badge>}
                        </div>
                      </div>
                      {correct === false && meta.modelAnswer && (
                        <div className="p-3 rounded-lg border bg-green-50 border-green-300 dark:bg-green-950 dark:border-green-800">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4 text-green-600" />
                            <span>Model answer: {meta.modelAnswer}</span>
                            <Badge variant="default" className="ml-auto bg-green-600">Correct</Badge>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Explanation */}
                  {question.explanation && (
                    <div className="mt-3 p-3 rounded-lg bg-blue-50 border border-blue-200 dark:bg-blue-950 dark:border-blue-800">
                      <div className="flex items-start gap-2">
                        <Info className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <span className="font-medium text-blue-800 dark:text-blue-300 text-sm">Explanation</span>
                          <p className="text-sm text-blue-700 dark:text-blue-400 mt-1">{question.explanation}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
      </FadeIn>

      <FadeIn delay={0.4}>
      <div className="flex justify-between">
        <Link href={backUrl}>
          <Button variant="outline" data-testid="button-back-dashboard">
            <ArrowLeft className="h-4 w-4 mr-2" />
            {backLabel}
          </Button>
        </Link>
        
        {!attempt.passed && assessment.maxAttempts && attempt.attemptNumber < assessment.maxAttempts && (
          <Link href={`/learn/assessments/${assessmentId}/take${contextQuery ? `?${contextQuery}` : ''}`}>
            <Button data-testid="button-retry">
              <RotateCcw className="h-4 w-4 mr-2" />
              Try Again
            </Button>
          </Link>
        )}
      </div>
      </FadeIn>
    </div>
    </PageTransition>
    </div>
    </div>
  );
}

/** "Did you know?" tip card shown after assessment results */
function PostAssessmentTip() {
  const { data: tips } = useQuery<CMSTip[]>({
    queryKey: ["/api/learner/daily-tips"],
    staleTime: 60_000,
  });

  if (!tips || tips.length === 0) return null;
  // Pick a random tip (stable per render via index 0)
  const tip = tips[0];

  return (
    <FadeIn delay={0.22}>
      <Card className="border-blue-200/60 dark:border-blue-800/60 bg-gradient-to-r from-blue-50/60 to-background dark:from-blue-950/20">
        <CardContent className="py-4 px-5">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/50 shrink-0 mt-0.5">
              <Lightbulb className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-blue-600 dark:text-blue-400 mb-1">Did you know?</p>
              <p className="text-sm font-semibold">{tip.title}</p>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{tip.content}</p>
              {tip.category && (
                <Badge variant="outline" className="text-[9px] mt-2">{tip.category}</Badge>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </FadeIn>
  );
}
