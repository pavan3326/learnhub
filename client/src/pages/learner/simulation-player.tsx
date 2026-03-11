import { useState, useEffect, useCallback, useRef } from "react";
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
import { celebrateCompletion } from "@/lib/confetti";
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
  GripHorizontal,
  Volume2,
  VolumeX,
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
  
  const [draggingHotspot, setDraggingHotspot] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number } | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  // Voice-over state
  const [voiceOverMuted, setVoiceOverMuted] = useState(false);
  const synthRef = useRef(window.speechSynthesis);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const speak = useCallback((text: string | null | undefined, audioUrl?: string | null) => {
    if (voiceOverMuted) return;
    // Cancel any ongoing speech/audio
    synthRef.current.cancel();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    // Prefer pre-generated audio file over browser TTS
    if (audioUrl) {
      const audio = new Audio(audioUrl);
      audio.playbackRate = (simulation?.voiceOverSpeed || 100) / 100;
      audioRef.current = audio;
      audio.play().catch(() => {
        // Fallback to browser TTS if audio fails
        if (text) speakBrowserTTS(text);
      });
      return;
    }

    if (text) speakBrowserTTS(text);
  }, [voiceOverMuted, simulation?.voiceOverSpeed]);

  const speakBrowserTTS = useCallback((text: string) => {
    synthRef.current.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = (simulation?.voiceOverSpeed || 100) / 100;
    utterance.pitch = 1;
    utterance.volume = 1;
    synthRef.current.speak(utterance);
  }, [simulation?.voiceOverSpeed]);

  // Cancel speech on unmount or mute
  useEffect(() => {
    return () => {
      synthRef.current.cancel();
      if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
    };
  }, []);

  useEffect(() => {
    if (voiceOverMuted) {
      synthRef.current.cancel();
      if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
    }
  }, [voiceOverMuted]);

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
        // Get hotspot-specific feedback if available
        const step = simulation?.steps[currentStepIndex];
        const hotspot = variables.hotspotId ? step?.hotspots.find(h => h.hotspotId === variables.hotspotId) : null;
        const correctMsg = hotspot?.feedbackCorrect || step?.successMessage || "Correct! Moving to the next step.";

        // Voice-over: narrate hotspot-specific text on correct action
        if (simulation?.enableVoiceOver && hotspot?.voiceOverText) {
          speak(hotspot.voiceOverText, (hotspot as any).voiceOverUrl);
        }
        setFeedback({ type: "correct", message: correctMsg });
        setTimeout(() => {
          moveToNextStep();
        }, 1500);
      } else {
        setAttemptsOnStep(prev => prev + 1);
        const step = simulation?.steps[currentStepIndex];
        const hotspot = variables.hotspotId ? step?.hotspots.find(h => h.hotspotId === variables.hotspotId) : null;
        const incorrectMsg = hotspot?.feedbackIncorrect || step?.failureMessage || "Not quite right. Try again!";

        // Voice-over: speak hint on wrong attempt
        if (simulation?.enableVoiceOver && step?.hintText && attemptsOnStep >= 1) {
          speak(step.hintText);
        }
        setFeedback({ type: "incorrect", message: incorrectMsg });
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
      if (data.passed) celebrateCompletion();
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

  // Auto-narrate step when entering a new step
  useEffect(() => {
    if (!simulation?.enableVoiceOver || voiceOverMuted) return;
    const step = simulation.steps[currentStepIndex];
    if (!step) return;
    const text = step.voiceOverText || step.instructions || step.title;
    speak(text, (step as any).voiceOverUrl);
  }, [currentStepIndex, simulation?.enableVoiceOver, voiceOverMuted, speak]);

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
    if (draggingHotspot) return;
    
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

  const handleDragStart = (e: React.MouseEvent | React.TouchEvent, hotspotId: string) => {
    e.stopPropagation();
    e.preventDefault();
    
    if (!canvasRef.current) return;
    
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
    setDraggingHotspot(hotspotId);
    setDragOffset({
      x: ((clientX - rect.left) / rect.width) * 100,
      y: ((clientY - rect.top) / rect.height) * 100,
    });
  };

  const handleDragMove = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!draggingHotspot || !canvasRef.current) return;
    
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
    setDragOffset({
      x: ((clientX - rect.left) / rect.width) * 100,
      y: ((clientY - rect.top) / rect.height) * 100,
    });
  }, [draggingHotspot]);

  const handleDragEnd = (e: React.MouseEvent | React.TouchEvent) => {
    if (!draggingHotspot || !simulation || !canvasRef.current) {
      setDraggingHotspot(null);
      setDragOffset(null);
      return;
    }
    
    const rect = canvasRef.current.getBoundingClientRect();
    let finalX: number;
    let finalY: number;
    
    if ('changedTouches' in e && e.changedTouches.length > 0) {
      finalX = ((e.changedTouches[0].clientX - rect.left) / rect.width) * 100;
      finalY = ((e.changedTouches[0].clientY - rect.top) / rect.height) * 100;
    } else if ('clientX' in e) {
      finalX = ((e.clientX - rect.left) / rect.width) * 100;
      finalY = ((e.clientY - rect.top) / rect.height) * 100;
    } else if (dragOffset) {
      finalX = dragOffset.x;
      finalY = dragOffset.y;
    } else {
      setDraggingHotspot(null);
      setDragOffset(null);
      return;
    }
    
    const currentStep = simulation.steps[currentStepIndex];
    const dragHotspot = currentStep?.hotspots.find(h => h.hotspotId === draggingHotspot);
    
    if (!dragHotspot || !dragHotspot.dropTargetId) {
      setDraggingHotspot(null);
      setDragOffset(null);
      return;
    }
    
    const dropTarget = currentStep?.hotspots.find(h => h.hotspotId === dragHotspot.dropTargetId);
    
    if (dropTarget) {
      const halfWidth = (dropTarget.widthPercent || 10) / 2;
      const halfHeight = (dropTarget.heightPercent || 8) / 2;
      
      const isOnTarget = (
        finalX >= dropTarget.xPercent - halfWidth &&
        finalX <= dropTarget.xPercent + halfWidth &&
        finalY >= dropTarget.yPercent - halfHeight &&
        finalY <= dropTarget.yPercent + halfHeight
      );
      
      submitStepMutation.mutate({
        stepId: currentStep.stepId,
        hotspotId: dragHotspot.hotspotId,
        isCorrect: isOnTarget,
        clickX: Math.round(finalX),
        clickY: Math.round(finalY),
      });
    }
    
    setDraggingHotspot(null);
    setDragOffset(null);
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
  if (!currentStep) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <p className="text-muted-foreground">No steps available in this simulation.</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate("/catalog")}>
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Catalog
          </Button>
        </div>
      </div>
    );
  }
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
            {simulation.enableVoiceOver && (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    const step = simulation.steps[currentStepIndex];
                    if (step) {
                      const text = step.voiceOverText || step.instructions || step.title;
                      speak(text, (step as any).voiceOverUrl);
                    }
                  }}
                  title="Replay audio"
                >
                  <Volume2 className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setVoiceOverMuted(prev => !prev)}
                  title={voiceOverMuted ? "Unmute voice-over" : "Mute voice-over"}
                >
                  {voiceOverMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-green-600" />}
                </Button>
              </>
            )}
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
              ref={canvasRef}
              className="relative w-full h-full cursor-pointer"
              onClick={handleCanvasClick}
              onMouseMove={handleDragMove}
              onMouseUp={handleDragEnd}
              onMouseLeave={handleDragEnd}
              onTouchMove={handleDragMove}
              onTouchEnd={handleDragEnd}
              data-testid="simulation-canvas"
            >
              <img
                src={currentStep.screenshotUrl}
                alt="Simulation step"
                className="w-full h-full object-contain"
                draggable={false}
              />
              
              {currentStep.hotspots
                .filter(h => h.hotspotType === "drag")
                .map(hotspot => {
                  const dropTarget = hotspot.dropTargetId 
                    ? currentStep.hotspots.find(t => t.hotspotId === hotspot.dropTargetId)
                    : null;
                  const isDragging = draggingHotspot === hotspot.hotspotId;
                  const hasValidTarget = !!dropTarget;
                  
                  return (
                    <div key={hotspot.hotspotId}>
                      {dropTarget && (
                        <div
                          className={`absolute border-2 rounded transition-colors pointer-events-none ${
                            isDragging ? "border-orange-500 bg-orange-500/20 border-dashed" : "border-orange-300 bg-orange-300/10"
                          }`}
                          style={{
                            left: `${dropTarget.xPercent}%`,
                            top: `${dropTarget.yPercent}%`,
                            width: `${dropTarget.widthPercent || 10}%`,
                            height: `${dropTarget.heightPercent || 8}%`,
                            transform: "translate(-50%, -50%)",
                          }}
                          data-testid={`drop-target-${dropTarget.hotspotId}`}
                        >
                          <div className="absolute -top-5 left-1/2 -translate-x-1/2 text-xs text-orange-600 whitespace-nowrap">
                            {dropTarget.label || "Drop here"}
                          </div>
                        </div>
                      )}
                      
                      <div
                        className={`absolute border-2 rounded flex items-center justify-center ${
                          !hasValidTarget
                            ? "border-gray-400 bg-gray-400/20 cursor-not-allowed"
                            : isDragging 
                              ? "border-purple-600 bg-purple-600/30 shadow-lg z-50 cursor-grabbing" 
                              : "border-purple-500 bg-purple-500/20 hover:bg-purple-500/30 cursor-grab"
                        }`}
                        style={{
                          left: isDragging && dragOffset ? `${dragOffset.x}%` : `${hotspot.xPercent}%`,
                          top: isDragging && dragOffset ? `${dragOffset.y}%` : `${hotspot.yPercent}%`,
                          width: `${hotspot.widthPercent || 10}%`,
                          height: `${hotspot.heightPercent || 8}%`,
                          transform: "translate(-50%, -50%)",
                          transition: isDragging ? "none" : "all 0.2s",
                        }}
                        onMouseDown={hasValidTarget ? (e) => handleDragStart(e, hotspot.hotspotId) : undefined}
                        onTouchStart={hasValidTarget ? (e) => handleDragStart(e, hotspot.hotspotId) : undefined}
                        data-testid={`drag-hotspot-${hotspot.hotspotId}`}
                      >
                        <GripHorizontal className={`h-4 w-4 ${hasValidTarget ? "text-purple-700" : "text-gray-500"}`} />
                        <div className={`absolute -top-5 left-1/2 -translate-x-1/2 text-xs font-medium whitespace-nowrap ${hasValidTarget ? "text-purple-700" : "text-gray-500"}`}>
                          {hasValidTarget ? (hotspot.label || "Drag me") : "Not configured"}
                        </div>
                      </div>
                    </div>
                  );
                })}
              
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
