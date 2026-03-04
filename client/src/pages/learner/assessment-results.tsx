import { useRoute, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/lib/auth-context";
import { celebrateCompletion } from "@/lib/confetti";
import { PageTransition } from "@/components/motion";
import { 
  ArrowLeft, 
  CheckCircle2, 
  XCircle, 
  Trophy,
  Clock,
  Target,
  RotateCcw
} from "lucide-react";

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

  const { data, isLoading, error } = useQuery<ResultsData>({
    queryKey: ["/api/learner/attempts", attemptId, "results"],
    queryFn: async () => {
      const res = await fetch(`/api/learner/attempts/${attemptId}/results`, {
        headers: { "x-user-id": user?.id || "" },
      });
      if (!res.ok) throw new Error("Failed to fetch results");
      return res.json();
    },
    enabled: !!attemptId && !!user,
  });

  // Celebrate when passed
  useEffect(() => {
    if (data?.attempt?.passed) {
      celebrateCompletion();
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
    return (
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-[200px] w-full" />
        <Skeleton className="h-[300px] w-full" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 text-center">
        <XCircle className="h-12 w-12 mx-auto mb-4 text-destructive" />
        <h2 className="text-xl font-semibold mb-2">Results Not Available</h2>
        <p className="text-muted-foreground mb-4">Could not load assessment results.</p>
        <Link href="/dashboard">
          <Button data-testid="button-back-dashboard">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
        </Link>
      </div>
    );
  }

  const { attempt, assessment, questions } = data;

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-assessment-title">{assessment.title}</h1>
          <p className="text-muted-foreground">Assessment Results - Attempt #{attempt.attemptNumber}</p>
        </div>
      </div>

      <Card className={attempt.passed ? "border-green-500" : "border-red-500"} data-testid="card-score-summary">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="flex items-center justify-center w-32 h-32 rounded-full border-4 border-current" style={{ borderColor: attempt.passed ? "#22c55e" : "#ef4444" }}>
              <div className="text-center">
                <div className="text-3xl font-bold" data-testid="text-percent-score">{attempt.percentScore}%</div>
                <div className="text-sm text-muted-foreground">Score</div>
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
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-3 bg-muted rounded-lg">
                  <Target className="h-5 w-5 mx-auto mb-1 text-muted-foreground" />
                  <div className="font-semibold" data-testid="text-score">{attempt.score}/{attempt.maxScore}</div>
                  <div className="text-xs text-muted-foreground">Points</div>
                </div>
                <div className="text-center p-3 bg-muted rounded-lg">
                  <Clock className="h-5 w-5 mx-auto mb-1 text-muted-foreground" />
                  <div className="font-semibold" data-testid="text-time-spent">{formatTime(attempt.timeSpentSecs)}</div>
                  <div className="text-xs text-muted-foreground">Time</div>
                </div>
                <div className="text-center p-3 bg-muted rounded-lg">
                  <CheckCircle2 className="h-5 w-5 mx-auto mb-1 text-muted-foreground" />
                  <div className="font-semibold">{questions.filter(q => {
                    const selectedId = attempt.answers[q.questionId];
                    const correct = q.options.find(o => o.isCorrect);
                    return correct && correct.optionId === selectedId;
                  }).length}/{questions.length}</div>
                  <div className="text-xs text-muted-foreground">Correct</div>
                </div>
                <div className="text-center p-3 bg-muted rounded-lg">
                  <RotateCcw className="h-5 w-5 mx-auto mb-1 text-muted-foreground" />
                  <div className="font-semibold">#{attempt.attemptNumber}</div>
                  <div className="text-xs text-muted-foreground">Attempt</div>
                </div>
              </div>

              {assessment.passScorePercent && (
                <div className="text-sm text-muted-foreground">
                  Passing score: {assessment.passScorePercent}%
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Answer Review</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {questions.map((question, idx) => {
            const selectedOptionId = attempt.answers[question.questionId];
            const correctOption = question.options.find(o => o.isCorrect);
            const isCorrect = correctOption && correctOption.optionId === selectedOptionId;

            return (
              <div key={question.questionId} className="border rounded-lg p-4" data-testid={`card-question-review-${idx}`}>
                <div className="flex items-start gap-3 mb-3">
                  <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${isCorrect ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600"}`}>
                    {isCorrect ? <CheckCircle2 className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium">Question {idx + 1}</span>
                      <Badge variant="outline">{question.points} pt{question.points !== 1 ? "s" : ""}</Badge>
                    </div>
                    <p className="text-foreground">{question.questionText}</p>
                  </div>
                </div>

                <div className="space-y-2 ml-11">
                  {question.options.map((option) => {
                    const isSelected = option.optionId === selectedOptionId;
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
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <div className="flex justify-between">
        <Link href="/dashboard">
          <Button variant="outline" data-testid="button-back-dashboard">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
        </Link>
        
        {!attempt.passed && assessment.maxAttempts && attempt.attemptNumber < assessment.maxAttempts && (
          <Link href={`/learn/assessments/${assessmentId}/take`}>
            <Button data-testid="button-retry">
              <RotateCcw className="h-4 w-4 mr-2" />
              Try Again
            </Button>
          </Link>
        )}
      </div>
    </div>
  );
}
