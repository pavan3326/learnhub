import { useState, useEffect, useCallback } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  ArrowRight,
  Target,
  CheckCircle,
  XCircle,
  HelpCircle,
  RotateCcw,
  Trophy,
  Star,
  Clock,
  Lightbulb,
} from "lucide-react";
import type { Simulation, SimulationStep, SimulationHotspot, SimulationAttempt } from "@shared/schema";

type SimulationWithSteps = Simulation & {
  steps: (SimulationStep & { hotspots: SimulationHotspot[] })[];
  totalSteps: number;
};

type AttemptData = {
  attempt: SimulationAttempt;
  simulation: SimulationWithSteps;
};

export default function SimulationPlayer() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [stepStartTime, setStepStartTime] = useState<number>(Date.now());
  const [attemptsOnStep, setAttemptsOnStep] = useState(0);
  const [hintUsed, setHintUsed] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "correct" | "incorrect" | null; message: string }>({ type: null, message: "" });
  const [isCompleted, setIsCompleted] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [simulation, setSimulation] = useState<SimulationWithSteps | null>(null);
  const [finalScore, setFinalScore] = useState<{ score: number; maxScore: number; percentage: number; passed: boolean } | null>(null);

  const startMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", `/api/simulations/${id}/start`) as AttemptData;
    },
    onSuccess: (data) => {
      setAttemptId(data.attempt.attemptId);
      setSimulation(data.simulation);
      setCurrentStepIndex(0);
      setStepStartTime(Date.now());
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to start simulation", variant: "destructive" });
    },
  });

  const submitStepMutation = useMutation({
    mutationFn: async (data: { stepId: string; hotspotId?: string; isCorrect: boolean; clickX?: number; clickY?: number; inputValue?: string }) => {
      const timeSpent = Math.round((Date.now() - stepStartTime) / 1000);
      return await apiRequest("POST", `/api/simulation-attempts/${attemptId}/submit-step`, {
        ...data,
        hintUsed,
        timeSpentSeconds: timeSpent,
        attemptsOnStep: attemptsOnStep + 1,
      });
    },
    onSuccess: (_, variables) => {
      if (variables.isCorrect) {
        setFeedback({ type: "correct", message: "Correct! Moving to the next step." });
        setTimeout(() => {
          moveToNextStep();
        }, 1500);
      } else {
        setAttemptsOnStep(prev => prev + 1);
        setFeedback({ type: "incorrect", message: "Not quite right. Try again!" });
      }
    },
  });

  const completeMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", `/api/simulation-attempts/${attemptId}/complete`) as SimulationAttempt;
    },
    onSuccess: (data) => {
      setIsCompleted(true);
      setFinalScore({
        score: data.score || 0,
        maxScore: data.maxScore || 100,
        percentage: data.percentageScore || 0,
        passed: data.passed || false,
      });
      toast({
        title: data.passed ? "Congratulations!" : "Simulation Complete",
        description: data.passed 
          ? `You passed with ${data.percentageScore}%!` 
          : `You scored ${data.percentageScore}%. Try again to improve!`,
      });
    },
  });

  useEffect(() => {
    if (id && !attemptId && !startMutation.isPending) {
      startMutation.mutate();
    }
  }, [id]);

  const moveToNextStep = useCallback(() => {
    if (!simulation) return;
    
    setFeedback({ type: null, message: "" });
    setShowHint(false);
    setHintUsed(false);
    setAttemptsOnStep(0);
    setInputValue("");
    setStepStartTime(Date.now());

    if (currentStepIndex < simulation.steps.length - 1) {
      setCurrentStepIndex(prev => prev + 1);
    } else {
      completeMutation.mutate();
    }
  }, [simulation, currentStepIndex]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!simulation || isCompleted || feedback.type === "correct") return;
    
    const currentStep = simulation.steps[currentStepIndex];
    if (!currentStep) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * 100;
    const clickY = ((e.clientY - rect.top) / rect.height) * 100;

    const clickHotspots = currentStep.hotspots.filter(h => h.hotspotType === "click" || !h.hotspotType);
    
    const clickedHotspot = clickHotspots.find(hotspot => {
      const halfWidth = (hotspot.widthPercent || 10) / 2;
      const halfHeight = (hotspot.heightPercent || 8) / 2;
      
      return (
        clickX >= hotspot.xPercent - halfWidth &&
        clickX <= hotspot.xPercent + halfWidth &&
        clickY >= hotspot.yPercent - halfHeight &&
        clickY <= hotspot.yPercent + halfHeight
      );
    });

    if (clickedHotspot) {
      submitStepMutation.mutate({
        stepId: currentStep.stepId,
        hotspotId: clickedHotspot.hotspotId,
        isCorrect: clickedHotspot.isCorrect || false,
        clickX: Math.round(clickX),
        clickY: Math.round(clickY),
      });
    } else {
      submitStepMutation.mutate({
        stepId: currentStep.stepId,
        isCorrect: false,
        clickX: Math.round(clickX),
        clickY: Math.round(clickY),
      });
    }
  };

  const handleTypeSubmit = () => {
    if (!simulation || isCompleted) return;
    
    const currentStep = simulation.steps[currentStepIndex];
    const typeHotspot = currentStep?.hotspots.find(h => h.hotspotType === "type");
    
    if (typeHotspot) {
      const isCorrect = inputValue.toLowerCase().trim() === (typeHotspot.expectedValue || "").toLowerCase().trim();
      submitStepMutation.mutate({
        stepId: currentStep.stepId,
        hotspotId: typeHotspot.hotspotId,
        isCorrect,
        inputValue,
      });
    }
  };

  const handleShowHint = () => {
    setHintUsed(true);
    setShowHint(true);
  };

  if (startMutation.isPending || !simulation) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-muted-foreground">Loading simulation...</p>
        </div>
      </div>
    );
  }

  if (isCompleted && finalScore) {
    return (
      <div className="flex items-center justify-center h-full p-4">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <div className={`mx-auto w-20 h-20 rounded-full flex items-center justify-center mb-4 ${
              finalScore.passed ? "bg-green-100 text-green-600" : "bg-amber-100 text-amber-600"
            }`}>
              {finalScore.passed ? <Trophy className="h-10 w-10" /> : <Target className="h-10 w-10" />}
            </div>
            <CardTitle className="text-2xl">
              {finalScore.passed ? "Congratulations!" : "Simulation Complete"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-center">
              <div className="text-5xl font-bold mb-2">{finalScore.percentage}%</div>
              <p className="text-muted-foreground">
                {finalScore.score} / {finalScore.maxScore} points
              </p>
            </div>

            <div className="flex items-center justify-center gap-4">
              {finalScore.passed ? (
                <Badge className="bg-green-500 text-white">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Passed
                </Badge>
              ) : (
                <Badge variant="outline" className="border-amber-500 text-amber-600">
                  <XCircle className="h-3 w-3 mr-1" />
                  Needs Improvement
                </Badge>
              )}
            </div>

            {simulation.pointsReward && finalScore.passed && (
              <Alert>
                <Star className="h-4 w-4" />
                <AlertDescription>
                  You earned {simulation.pointsReward} points!
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
          <CardFooter className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => navigate("/catalog")}>
              Back to Catalog
            </Button>
            <Button className="flex-1" onClick={() => {
              setIsCompleted(false);
              setFinalScore(null);
              setAttemptId(null);
              startMutation.mutate();
            }}>
              <RotateCcw className="h-4 w-4 mr-2" />
              Try Again
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  const currentStep = simulation.steps[currentStepIndex];
  const progress = ((currentStepIndex + 1) / simulation.steps.length) * 100;
  const hasTypeInput = currentStep?.hotspots.some(h => h.hotspotType === "type");

  return (
    <div className="h-full flex flex-col p-4 overflow-auto">
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <Button variant="ghost" size="sm" onClick={() => navigate("/catalog")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Exit
          </Button>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              Step {currentStepIndex + 1} of {simulation.steps.length}
            </span>
          </div>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      <Card className="flex-1 flex flex-col overflow-hidden">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">{simulation.title}</CardTitle>
          {currentStep && (
            <p className="text-sm text-muted-foreground mt-1">
              {currentStep.instructions || currentStep.title}
            </p>
          )}
        </CardHeader>

        <CardContent className="flex-1 p-0 relative overflow-hidden">
          {currentStep?.screenshotUrl ? (
            <div 
              className="relative w-full h-full cursor-pointer"
              onClick={handleCanvasClick}
              data-testid="simulation-canvas"
            >
              <img
                src={currentStep.screenshotUrl}
                alt="Simulation step"
                className="w-full h-full object-contain"
              />
              {currentStep.hotspots
                .filter(h => h.hotspotType === "type")
                .map(hotspot => (
                  <div
                    key={hotspot.hotspotId}
                    className="absolute"
                    style={{
                      left: `${hotspot.xPercent}%`,
                      top: `${hotspot.yPercent}%`,
                      width: `${hotspot.widthPercent || 20}%`,
                      transform: "translate(-50%, -50%)",
                    }}
                  >
                    <Input
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleTypeSubmit()}
                      placeholder={hotspot.label || "Type here..."}
                      className="bg-white/90 border-2 border-primary"
                      autoFocus
                      data-testid="simulation-input"
                    />
                  </div>
                ))}

              {showHint && currentStep.hintText && (
                <div className="absolute bottom-4 left-4 right-4 bg-amber-100 border border-amber-300 rounded-lg p-3 text-amber-800 text-sm">
                  <div className="flex items-start gap-2">
                    <Lightbulb className="h-4 w-4 mt-0.5 flex-shrink-0" />
                    <span>{currentStep.hintText}</span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              No image available for this step
            </div>
          )}

          {feedback.type && (
            <div className={`absolute top-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg flex items-center gap-2 ${
              feedback.type === "correct" 
                ? "bg-green-100 text-green-700 border border-green-300" 
                : "bg-red-100 text-red-700 border border-red-300"
            }`}>
              {feedback.type === "correct" ? (
                <CheckCircle className="h-4 w-4" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              {feedback.message}
            </div>
          )}
        </CardContent>

        <CardFooter className="border-t pt-4 flex justify-between">
          <div className="flex items-center gap-2">
            {simulation.showHints && currentStep?.hintText && !showHint && attemptsOnStep > 0 && (
              <Button variant="outline" size="sm" onClick={handleShowHint}>
                <HelpCircle className="h-4 w-4 mr-2" />
                Show Hint
              </Button>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            {hasTypeInput && (
              <Button onClick={handleTypeSubmit} disabled={!inputValue.trim()}>
                Submit
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            )}
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
