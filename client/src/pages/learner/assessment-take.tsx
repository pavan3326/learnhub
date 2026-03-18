import { useState, useEffect, useCallback } from "react";
import { useRoute, Link, useLocation, useSearch } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth-context";
import { BadgeCelebrationModal } from "@/components/badge-celebration";
import { LoadingWithTips, SteppedLoader } from "@/components/ui/animated-components";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { 
  ArrowLeft, 
  ArrowRight, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  FileQuestion,
  Send,
  Loader2
} from "lucide-react";

interface Question {
  questionId: string;
  questionType: string;
  questionText: string;
  points: number;
  orderIndex: number;
  metadata?: {
    leftItems?: string[];
    rightItems?: string[];
    [key: string]: any;
  };
  options: Array<{
    optionId: string;
    optionText: string;
    orderIndex: number;
  }>;
}

interface Assessment {
  assessmentId: string;
  title: string;
  description?: string;
  timeLimitMins?: number;
  maxAttempts?: number;
  passScorePercent?: number;
  questions: Question[];
}

interface Attempt {
  attemptId: string;
  assessmentId: string;
  status: string;
  answers: Record<string, string>;
  startedAt: string;
}

export default function AssessmentTake() {
  const [, params] = useRoute("/learn/assessments/:id/take");
  const [, setLocation] = useLocation();
  const searchString = useSearch();
  const assessmentId = params?.id;
  const { toast } = useToast();
  const { user } = useAuth();

  // Preserve navigation context so we can pass it to results page
  const searchParams = new URLSearchParams(searchString);
  const pathId = searchParams.get("pathId");
  const productId = searchParams.get("productId");
  const unitId = searchParams.get("unitId");
  const contextQuery = [
    pathId && `pathId=${pathId}`,
    productId && `productId=${productId}`,
    unitId && `unitId=${unitId}`,
  ].filter(Boolean).join("&");

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [earnedCredentials, setEarnedCredentials] = useState<{ badges: any[]; certifications: any[] } | null>(null);

  const { data: assessment, isLoading: loadingAssessment } = useQuery<Assessment>({
    queryKey: ["/api/learner/assessments", assessmentId],
    queryFn: async () => {
      const res = await fetch(`/api/learner/assessments/${assessmentId}`);
      if (!res.ok) throw new Error("Failed to fetch assessment");
      return res.json();
    },
    enabled: !!assessmentId,
  });

  const startAttemptMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", `/api/learner/assessments/${assessmentId}/start`) as Attempt;
    },
    onSuccess: (data: Attempt) => {
      setAttemptId(data.attemptId);
      if (data.answers && typeof data.answers === "object") {
        setAnswers(data.answers);
      }
      if (data.startedAt && assessment?.timeLimitMins) {
        const startTime = new Date(data.startedAt).getTime();
        const elapsed = Math.floor((Date.now() - startTime) / 1000);
        const remaining = (assessment.timeLimitMins * 60) - elapsed;
        setTimeLeft(Math.max(0, remaining));
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to start assessment",
        variant: "destructive",
      });
    },
  });

  const saveAnswersMutation = useMutation({
    mutationFn: async (currentAnswers: Record<string, string>) => {
      return await apiRequest("POST", `/api/learner/attempts/${attemptId}/save`, { answers: currentAnswers });
    },
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", `/api/learner/attempts/${attemptId}/submit`, { answers });
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/learner/badges"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learner/credentials"] });
      // Invalidate path data so assessment gates refresh when user navigates back
      queryClient.invalidateQueries({ queryKey: ["/api/learner/cms-paths"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learner/path-progress"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learner/unit-progress"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learner/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learner/dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learner/product-enrollments"] });

      // Check for earned credentials
      const creds = data?.credentials;
      if (creds && (creds.badges?.length > 0 || creds.certifications?.length > 0)) {
        setEarnedCredentials(creds);
      }

      toast({
        title: "Assessment Submitted",
        description: "Your answers have been submitted successfully.",
        variant: "success" as any,
      });
      setLocation(`/learn/assessments/${assessmentId}/results/${attemptId}${contextQuery ? `?${contextQuery}` : ''}`);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to submit assessment",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    if (assessment && !attemptId) {
      startAttemptMutation.mutate();
    }
  }, [assessment]);

  useEffect(() => {
    if (timeLeft === null || timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev === null || prev <= 1) {
          clearInterval(timer);
          if (prev === 1) {
            submitMutation.mutate();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft]);

  const handleAnswerChange = useCallback((questionId: string, value: string) => {
    const newAnswers = { ...answers, [questionId]: value };
    setAnswers(newAnswers);
    
    if (attemptId) {
      saveAnswersMutation.mutate(newAnswers);
    }
  }, [answers, attemptId]);

  const handleMultiSelectToggle = useCallback((questionId: string, optionId: string) => {
    const current = answers[questionId] ? answers[questionId].split(",") : [];
    const newSelection = current.includes(optionId)
      ? current.filter(id => id !== optionId)
      : [...current, optionId];
    const value = newSelection.join(",");
    const newAnswers = { ...answers, [questionId]: value };
    setAnswers(newAnswers);
    
    if (attemptId) {
      saveAnswersMutation.mutate(newAnswers);
    }
  }, [answers, attemptId]);

  const handleMatchChange = useCallback((questionId: string, leftItem: string, rightItem: string, allLeftItems: string[]) => {
    // Parse current matching answer as JSON array of {left, right}
    let currentPairs: { left: string; right: string }[] = [];
    try {
      currentPairs = answers[questionId] ? JSON.parse(answers[questionId]) : [];
    } catch { currentPairs = []; }

    // Update or add the pair for this left item
    const existingIdx = currentPairs.findIndex(p => p.left === leftItem);
    if (existingIdx >= 0) {
      if (rightItem) {
        currentPairs[existingIdx].right = rightItem;
      } else {
        currentPairs.splice(existingIdx, 1);
      }
    } else if (rightItem) {
      currentPairs.push({ left: leftItem, right: rightItem });
    }

    const value = JSON.stringify(currentPairs);
    const newAnswers = { ...answers, [questionId]: value };
    setAnswers(newAnswers);

    if (attemptId) {
      saveAnswersMutation.mutate(newAnswers);
    }
  }, [answers, attemptId]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  if (loadingAssessment || startAttemptMutation.isPending || (!attemptId && assessment)) {
    const step = loadingAssessment ? 0 : !attemptId ? 1 : 2;
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <SteppedLoader
          steps={["Loading assessment...", "Preparing your questions...", "Almost ready!"]}
          currentStep={step}
        />
      </div>
    );
  }

  if (!assessment) {
    return (
      <div className="p-6 text-center">
        <FileQuestion className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
        <h2 className="text-xl font-semibold mb-2">Assessment Not Available</h2>
        <p className="text-muted-foreground mb-4">This assessment is not published or doesn't exist.</p>
        <Link href="/catalog">
          <Button data-testid="button-back-catalog">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Catalog
          </Button>
        </Link>
      </div>
    );
  }

  if (startAttemptMutation.isError) {
    return (
      <div className="p-6 max-w-4xl mx-auto flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <AlertCircle className="h-12 w-12 text-destructive" />
        <div className="text-center space-y-2">
          <h2 className="text-xl font-semibold">Failed to Start Assessment</h2>
          <p className="text-muted-foreground text-sm">
            {(startAttemptMutation.error as any)?.message || "Something went wrong. Please try again."}
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => setLocation(pathId ? `/path/${pathId}` : "/catalog")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Catalog
          </Button>
          <Button onClick={() => startAttemptMutation.mutate()}>
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const questions = assessment.questions || [];
  const currentQuestion = questions[currentQuestionIndex];
  const answeredCount = Object.keys(answers).length;
  const progress = questions.length > 0 ? (answeredCount / questions.length) * 100 : 0;
  const isTimeWarning = timeLeft !== null && timeLeft < 60;
  const isSubmitted = submitMutation.isPending || submitMutation.isSuccess;

  const unansweredCount = questions.length - answeredCount;

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6 overflow-y-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-assessment-title">{assessment.title}</h1>
          <p className="text-muted-foreground">
            Question {currentQuestionIndex + 1} of {questions.length}
          </p>
        </div>
        
        {timeLeft !== null && (
          <Badge 
            variant={isTimeWarning ? "destructive" : "secondary"}
            className="text-lg px-4 py-2"
            data-testid="badge-timer"
          >
            <Clock className="h-4 w-4 mr-2" />
            {formatTime(timeLeft)}
          </Badge>
        )}
      </div>

      <div className="flex items-center gap-4">
        <Progress value={progress} className="flex-1" data-testid="progress-bar" />
        <span className="text-sm text-muted-foreground">
          {answeredCount}/{questions.length} answered
        </span>
      </div>

      <div className="flex gap-2 flex-wrap">
        {questions.map((q, idx) => (
          <Button
            key={q.questionId}
            size="sm"
            variant={idx === currentQuestionIndex ? "default" : answers[q.questionId] ? "secondary" : "outline"}
            onClick={() => setCurrentQuestionIndex(idx)}
            disabled={isSubmitted}
            className="w-10 h-10"
            data-testid={`button-question-nav-${idx}`}
          >
            {idx + 1}
          </Button>
        ))}
      </div>

      {currentQuestion && (
        <Card data-testid="card-question">
          <CardHeader>
            <div className="flex items-center justify-between">
              <Badge variant="outline">{currentQuestion.points} point{currentQuestion.points !== 1 ? "s" : ""}</Badge>
              {answers[currentQuestion.questionId] && (
                <CheckCircle2 className="h-5 w-5 text-green-500" />
              )}
            </div>
            <CardTitle className="text-lg mt-2" data-testid="text-question">
              {currentQuestion.questionText}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {/* Single Choice / Default */}
            {(currentQuestion.questionType === "single_choice" || currentQuestion.questionType === "mcq") && 
              currentQuestion.options.length > 0 && (
              <RadioGroup
                value={answers[currentQuestion.questionId] || ""}
                onValueChange={(value) => handleAnswerChange(currentQuestion.questionId, value)}
                disabled={isSubmitted}
              >
                {currentQuestion.options.map((option, optIdx) => (
                  <div 
                    key={option.optionId} 
                    className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors"
                  >
                    <RadioGroupItem 
                      value={option.optionId} 
                      id={option.optionId}
                      data-testid={`radio-option-${optIdx}`}
                    />
                    <Label 
                      htmlFor={option.optionId} 
                      className="flex-1 cursor-pointer"
                      data-testid={`label-option-${optIdx}`}
                    >
                      {option.optionText}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            )}

            {/* Multiple Choice / Multi-Select */}
            {(currentQuestion.questionType === "multiple_choice" || currentQuestion.questionType === "multi_choice" || currentQuestion.questionType === "multi_select") && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground mb-3">Select all that apply</p>
                {currentQuestion.options.map((option, optIdx) => {
                  const selectedOptions = answers[currentQuestion.questionId]?.split(",") || [];
                  const isChecked = selectedOptions.includes(option.optionId);
                  return (
                    <div
                      key={option.optionId}
                      className={`flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors ${isChecked ? "border-primary bg-primary/5" : ""}`}
                    >
                      <Checkbox
                        id={option.optionId}
                        checked={isChecked}
                        onCheckedChange={() => handleMultiSelectToggle(currentQuestion.questionId, option.optionId)}
                        disabled={isSubmitted}
                        data-testid={`checkbox-option-${optIdx}`}
                      />
                      <Label
                        htmlFor={option.optionId}
                        className="flex-1 cursor-pointer"
                        data-testid={`label-option-${optIdx}`}
                      >
                        {option.optionText}
                      </Label>
                    </div>
                  );
                })}
              </div>
            )}

            {/* True/False */}
            {currentQuestion.questionType === "true_false" && (
              <div className="flex gap-4 mt-2">
                {currentQuestion.options
                  .sort((a, b) => a.orderIndex - b.orderIndex)
                  .map((option) => (
                  <Button
                    key={option.optionId}
                    variant={answers[currentQuestion.questionId] === option.optionId ? "default" : "outline"}
                    className="flex-1 h-14 text-lg"
                    onClick={() => handleAnswerChange(currentQuestion.questionId, option.optionId)}
                    disabled={isSubmitted}
                    data-testid={`button-tf-${option.optionText.toLowerCase()}`}
                  >
                    {option.optionText}
                  </Button>
                ))}
              </div>
            )}

            {/* Short Answer / Free Text */}
            {(currentQuestion.questionType === "short_answer" || currentQuestion.questionType === "free_text") && (
              <div className="space-y-2">
                {currentQuestion.questionType === "short_answer" ? (
                  <Input
                    placeholder="Type your answer..."
                    value={answers[currentQuestion.questionId] || ""}
                    onChange={(e) => handleAnswerChange(currentQuestion.questionId, e.target.value)}
                    disabled={isSubmitted}
                    data-testid="input-short-answer"
                  />
                ) : (
                  <Textarea
                    placeholder="Type your response..."
                    rows={5}
                    value={answers[currentQuestion.questionId] || ""}
                    onChange={(e) => handleAnswerChange(currentQuestion.questionId, e.target.value)}
                    disabled={isSubmitted}
                    data-testid="textarea-free-text"
                  />
                )}
              </div>
            )}

            {/* Fill in the Blank */}
            {currentQuestion.questionType === "fill_blank" && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground mb-3">Fill in the blank</p>
                <Input
                  placeholder="Type your answer..."
                  value={answers[currentQuestion.questionId] || ""}
                  onChange={(e) => handleAnswerChange(currentQuestion.questionId, e.target.value)}
                  disabled={isSubmitted}
                  data-testid="input-fill-blank"
                />
              </div>
            )}

            {/* Matching */}
            {currentQuestion.questionType === "matching" && currentQuestion.metadata?.leftItems && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground mb-3">Match each item on the left with the correct item on the right</p>
                {(() => {
                  let currentPairs: { left: string; right: string }[] = [];
                  try {
                    currentPairs = answers[currentQuestion.questionId] ? JSON.parse(answers[currentQuestion.questionId]) : [];
                  } catch { currentPairs = []; }

                  const leftItems = currentQuestion.metadata!.leftItems!;
                  const rightItems = currentQuestion.metadata!.rightItems || [];

                  // Track which right items are already used
                  const usedRightItems = new Set(currentPairs.map(p => p.right).filter(Boolean));

                  return leftItems.map((leftItem, idx) => {
                    const selectedRight = currentPairs.find(p => p.left === leftItem)?.right || "";
                    // Available right items: not yet used by other left items (but keep the one selected for THIS item)
                    const availableRightItems = rightItems.filter(
                      (ri) => !usedRightItems.has(ri) || ri === selectedRight
                    );
                    return (
                      <div key={idx} className="flex items-center gap-4 p-3 rounded-lg border" data-testid={`match-pair-${idx}`}>
                        <div className="flex-1 font-medium">{leftItem}</div>
                        <div className="text-muted-foreground">→</div>
                        <div className="flex-1">
                          <Select
                            value={selectedRight}
                            onValueChange={(val) => handleMatchChange(currentQuestion.questionId, leftItem, val, leftItems)}
                            disabled={isSubmitted}
                          >
                            <SelectTrigger data-testid={`select-match-${idx}`}>
                              <SelectValue placeholder="Select a match..." />
                            </SelectTrigger>
                            <SelectContent>
                              {availableRightItems.map((rightItem, rIdx) => (
                                <SelectItem key={rIdx} value={rightItem}>
                                  {rightItem}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <div className="flex items-center justify-between pt-4">
        <Button
          variant="outline"
          onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
          disabled={currentQuestionIndex === 0 || isSubmitted}
          data-testid="button-prev-question"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Previous
        </Button>

        <div className="flex gap-2">
          {currentQuestionIndex < questions.length - 1 ? (
            <Button
              onClick={() => setCurrentQuestionIndex(prev => prev + 1)}
              disabled={isSubmitted}
              data-testid="button-next-question"
            >
              Next
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          ) : (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  disabled={submitMutation.isPending}
                  data-testid="button-submit-assessment"
                >
                  <Send className="h-4 w-4 mr-2" />
                  {submitMutation.isPending ? "Submitting..." : "Submit Assessment"}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Submit Assessment?</AlertDialogTitle>
                  <AlertDialogDescription>
                    {unansweredCount > 0
                      ? `You have ${unansweredCount} unanswered question${unansweredCount !== 1 ? "s" : ""}. Once submitted, you cannot change your answers.`
                      : "Once submitted, you cannot change your answers. Are you sure you want to submit?"}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Review Answers</AlertDialogCancel>
                  <AlertDialogAction 
                    onClick={() => submitMutation.mutate()}
                    disabled={submitMutation.isPending}
                  >
                    {submitMutation.isPending ? "Submitting..." : "Submit Now"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      {answeredCount < questions.length && currentQuestionIndex === questions.length - 1 && (
        <div className="flex items-center gap-2 p-4 bg-amber-50 dark:bg-amber-950 rounded-lg border border-amber-200 dark:border-amber-800">
          <AlertCircle className="h-5 w-5 text-amber-600" />
          <span className="text-amber-800 dark:text-amber-200">
            You have {questions.length - answeredCount} unanswered question{questions.length - answeredCount !== 1 ? "s" : ""}.
          </span>
        </div>
      )}

      {/* Badge/Certification celebration modal */}
      <BadgeCelebrationModal
        credentials={earnedCredentials}
        onClose={() => setEarnedCredentials(null)}
      />
    </div>
  );
}
