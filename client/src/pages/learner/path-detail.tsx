import React, { useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link, useLocation } from "wouter";
import { TopBar } from "@/components/top-bar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProgressRing } from "@/components/progress-ring";
import { ProgressBar } from "@/components/progress-bar";
import { StatusChip } from "@/components/status-chip";
import { WishlistButton } from "@/components/wishlist-button";
import { PathSubscribeButton } from "@/components/path-subscribe-button";
import { BadgeCelebrationModal } from "@/components/badge-celebration";
import { PageTransition } from "@/components/motion";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { celebrateCompletion } from "@/lib/confetti";
import { formatDuration } from "@/lib/utils";
import { useState } from "react";
import {
  ArrowLeft,
  Route,
  Clock,
  Layers,
  CheckCircle,
  CheckCircle2,
  Play,
  Lock,
  BookOpen,
  ClipboardCheck,
  ShieldCheck,
  AlertTriangle,
  Target,
  Award,
  FileText,
  Video,
  ChevronRight,
  Loader2,
  Info,
  Map as MapIcon,
  Flag,
  Trophy,
  Zap,
  BarChart3,
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface CMSUnit {
  unitId: string;
  unitKey: string;
  title: string;
  description: string | null;
  unitType: string;
  estimatedDuration: number | null;
  orderIndex: number;
}

interface CMSLearningPath {
  pathId: string;
  pathKey: string;
  title: string;
  description: string | null;
  objective: string | null;
  difficulty: string | null;
  estimatedDurationMins: number | null;
  status: string;
  units: CMSUnit[];
  pathAssessments?: Array<{
    assessmentId: string;
    title: string;
    description: string | null;
    mode: string;
    requiredPass: boolean;
    orderIndex: number;
  }>;
  assessmentResults?: Record<string, boolean | { passed: boolean; attemptId?: string }>;
}

interface UnitProgress {
  unitId: string;
  status: string;
  percentComplete: number;
}

interface PathProgress {
  pathId: string;
  completedUnits: number;
  totalUnits: number;
  percentComplete: number;
}

export default function LearnerPathDetail() {
  const [, params] = useRoute("/path/:id");
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const pathId = params?.id;
  const [earnedCredentials, setEarnedCredentials] = useState<{ badges: any[]; certifications: any[] } | null>(null);

  const { data: path, isLoading } = useQuery<CMSLearningPath>({
    queryKey: ["/api/learner/cms-paths", pathId],
    queryFn: async () => {
      const res = await fetch(`/api/learner/cms-paths/${pathId}`);
      if (!res.ok) throw new Error("Failed to fetch path");
      return res.json();
    },
    enabled: !!pathId,
  });

  const { data: pathProgress } = useQuery<PathProgress>({
    queryKey: ["/api/learner/path-progress", pathId],
    queryFn: async () => {
      const res = await fetch(`/api/learner/path-progress/${pathId}`);
      if (!res.ok) return null;
      return res.json();
    },
    enabled: !!pathId,
  });

  const { data: unitProgressList } = useQuery<UnitProgress[]>({
    queryKey: ["/api/learner/unit-progress"],
  });

  const unitProgressMap = new Map<string, UnitProgress>();
  (unitProgressList || []).forEach((p) => unitProgressMap.set(p.unitId, p));

  const sortedUnits = useMemo(() => 
    [...(path?.units || [])].sort((a, b) => a.orderIndex - b.orderIndex),
    [path?.units]
  );

  // Check if any required assessment gates are blocking
  const requiredGates = path?.pathAssessments?.filter(a => a.requiredPass) || [];
  const getGatePassed = (assessmentId: string): boolean => {
    const result = path?.assessmentResults?.[assessmentId];
    if (!result) return false;
    if (typeof result === 'boolean') return result;
    return result.passed;
  };
  const getGateAttemptId = (assessmentId: string): string | undefined => {
    const result = path?.assessmentResults?.[assessmentId];
    if (!result || typeof result === 'boolean') return undefined;
    return result.attemptId;
  };
  const hasUnpassedRequiredGate = requiredGates.some(
    gate => !getGatePassed(gate.assessmentId)
  );

  const getUnitStatus = (unitId: string, index: number): "completed" | "current" | "locked" => {
    const progress = unitProgressMap.get(unitId);
    if (progress?.status === "completed") return "completed";
    if (index === 0) return "current";
    const prevUnit = sortedUnits[index - 1];
    if (prevUnit) {
      const prevProgress = unitProgressMap.get(prevUnit.unitId);
      if (prevProgress?.status === "completed") {
        if (hasUnpassedRequiredGate) {
          const gateBeforeThisUnit = requiredGates.find(
            gate => gate.orderIndex <= index && !getGatePassed(gate.assessmentId)
          );
          if (gateBeforeThisUnit) return "locked";
        }
        return "current";
      }
    }
    return "locked";
  };

  // Find smart next unit (first incomplete unit)
  const smartNextUnit = useMemo(() => {
    for (let i = 0; i < sortedUnits.length; i++) {
      const status = getUnitStatus(sortedUnits[i].unitId, i);
      if (status === "current") {
        const unitProg = unitProgressMap.get(sortedUnits[i].unitId);
        return {
          unit: sortedUnits[i],
          index: i,
          isResuming: unitProg && unitProg.percentComplete > 0,
        };
      }
    }
    return null;
  }, [sortedUnits, unitProgressMap]);

  // Progress stats
  const completedCount = sortedUnits.filter(u => unitProgressMap.get(u.unitId)?.status === "completed").length;
  const totalUnits = sortedUnits.length;
  const progressPercent = pathProgress?.percentComplete || (totalUnits > 0 ? Math.round((completedCount / totalUnits) * 100) : 0);
  const isPathCompleted = progressPercent === 100 && totalUnits > 0;
  const totalDuration = sortedUnits.reduce((sum, u) => sum + (u.estimatedDuration || 0), 0);
  const completedDuration = sortedUnits
    .filter(u => unitProgressMap.get(u.unitId)?.status === "completed")
    .reduce((sum, u) => sum + (u.estimatedDuration || 0), 0);
  const remainingDuration = totalDuration - completedDuration;

  const getDifficultyColor = (diff: string | null) => {
    switch (diff?.toLowerCase()) {
      case "beginner": return "bg-green-500/10 text-green-700 dark:text-green-400";
      case "intermediate": return "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400";
      case "advanced": return "bg-red-500/10 text-red-700 dark:text-red-400";
      default: return "";
    }
  };

  const getUnitTypeIcon = (type: string) => {
    switch (type) {
      case "video": return <Video className="h-4 w-4" />;
      case "assessment": return <ClipboardCheck className="h-4 w-4" />;
      default: return <FileText className="h-4 w-4" />;
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="Loading..." />
        <main className="flex-1 overflow-auto">
          <div className="px-6 py-8">
            <div className="h-48 skeleton-shimmer rounded-lg mb-6" />
            <div className="max-w-5xl mx-auto space-y-4 stagger-in">
              <div className="h-10 w-3/4 skeleton-shimmer rounded-md" />
              <div className="h-64 skeleton-shimmer rounded-lg" />
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!path) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="Path Not Found" />
        <main className="flex-1 overflow-auto p-4 md:p-6">
          <div className="text-center py-16">
            <Route className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-xl font-semibold mb-2">Path Not Found</h2>
            <p className="text-muted-foreground mb-4">
              This learning path doesn't exist or isn't published.
            </p>
            <Link href="/paths">
              <Button>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Paths
              </Button>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <TopBar title={path.title} />

      <main className="flex-1 overflow-auto">
        <PageTransition>
        {/* ═══════════════════════════════════════════════════════════════
            HERO STRIP — matches product detail adaptive hero
        ═══════════════════════════════════════════════════════════════ */}
        <div className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/8 via-primary/4 to-transparent dark:from-primary/15 dark:via-primary/5" />
          <div className="relative px-6 py-8">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(completedCount > 0 ? "/my-learning" : "/paths")}
              className="mb-4 -ml-2"
              data-testid="button-back"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              {completedCount > 0 ? "My Learning" : "Learning Paths"}
            </Button>

            <div className="flex flex-col lg:flex-row gap-6">
              {/* Left: Path info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start gap-5">
                  <div className="h-20 w-20 rounded-xl overflow-hidden shrink-0 shadow-lg ring-2 ring-background bg-primary/10 flex items-center justify-center">
                    <Route className="h-10 w-10 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h1 className="text-2xl font-bold tracking-tight">{path.title}</h1>
                      {path.difficulty && (
                        <Badge variant="secondary" className={`capitalize ${getDifficultyColor(path.difficulty)}`}>
                          {path.difficulty}
                        </Badge>
                      )}
                    </div>
                    {path.description && (
                      <p className="text-muted-foreground line-clamp-2 max-w-2xl">
                        {path.description}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-4 text-sm mt-3">
                      {totalDuration > 0 && (
                        <span className="flex items-center gap-1.5 text-muted-foreground">
                          <Clock className="h-4 w-4" />
                          {formatDuration(totalDuration)}
                        </span>
                      )}
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <BookOpen className="h-4 w-4" />
                        {totalUnits} units
                      </span>
                      {(path?.pathAssessments?.length || 0) > 0 && (
                        <span className="flex items-center gap-1.5 text-muted-foreground">
                          <ClipboardCheck className="h-4 w-4" />
                          {path.pathAssessments!.length} assessment{path.pathAssessments!.length > 1 ? "s" : ""}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Adaptive CTA */}
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  {isPathCompleted ? (
                    <>
                      <Button size="lg" variant="outline" className="gap-2" disabled>
                        <CheckCircle2 className="h-5 w-5 text-green-500" />
                        Path Completed
                      </Button>
                    </>
                  ) : smartNextUnit ? (
                    <Button
                      size="lg"
                      className="gap-2 shadow-md"
                      onClick={() => navigate(`/learn/units/${smartNextUnit.unit.unitId}?pathId=${pathId}`)}
                      data-testid="button-continue-learning"
                    >
                      <Play className="h-5 w-5" />
                      {smartNextUnit.isResuming ? "Resume" : completedCount === 0 ? "Start Learning" : "Continue"}: {smartNextUnit.unit.title}
                    </Button>
                  ) : null}
                  <div className="flex items-center gap-2">
                    <WishlistButton itemType="learning_path" itemId={path.pathId} size="sm" />
                    <PathSubscribeButton pathId={path.pathId} />
                  </div>
                </div>
              </div>

              {/* Right: Quick stats card (desktop) — matches product-view hero */}
              {totalUnits > 0 && (
                <div className="hidden lg:block lg:w-64 shrink-0">
                  <Card className="p-4 bg-background/80 backdrop-blur-sm border shadow-sm">
                    <div className="flex items-center gap-4">
                      <ProgressRing progress={progressPercent} size={72} strokeWidth={6} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold">
                          {isPathCompleted ? "Completed!" :
                           completedCount === 0 ? "Ready to begin" : "In Progress"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {completedCount}/{totalUnits} units done
                        </p>
                        {remainingDuration > 0 && !isPathCompleted && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                            <Clock className="h-3 w-3" />
                            ~{formatDuration(remainingDuration)} remaining
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="mt-3">
                      <ProgressBar value={progressPercent} size="sm" />
                    </div>
                  </Card>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════
            MAIN CONTENT — Tabbed Layout
        ═══════════════════════════════════════════════════════════════ */}
        <div className="px-6 pb-8">
          <div className="max-w-5xl mx-auto">
            <Tabs defaultValue="curriculum" className="mt-6">
              <TabsList>
                <TabsTrigger value="curriculum" className="gap-1.5">
                  <BookOpen className="h-3.5 w-3.5" /> Curriculum
                </TabsTrigger>
                <TabsTrigger value="roadmap" className="gap-1.5">
                  <MapIcon className="h-3.5 w-3.5" /> Roadmap
                </TabsTrigger>
                <TabsTrigger value="overview" className="gap-1.5">
                  <Info className="h-3.5 w-3.5" /> Overview
                </TabsTrigger>
              </TabsList>

              {/* ── Curriculum Tab ── */}
              <TabsContent value="curriculum" className="mt-4">
                <div className="flex flex-col lg:flex-row gap-6">
                  {/* Main: Unit timeline */}
                  <div className="flex-1 min-w-0 space-y-1">
                    {/* Mobile progress bar */}
                    {totalUnits > 0 && (
                      <div className="lg:hidden mb-4 p-4 rounded-xl border bg-card">
                        <div className="flex items-center gap-4">
                          <ProgressRing progress={progressPercent} size={56} strokeWidth={5} showLabel />
                          <div className="flex-1">
                            <p className="font-medium text-sm">{completedCount} of {totalUnits} units completed</p>
                            {remainingDuration > 0 && (
                              <p className="text-xs text-muted-foreground">{formatDuration(remainingDuration)} remaining</p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {sortedUnits.map((unit, index) => {
                      const status = getUnitStatus(unit.unitId, index);
                      const unitProg = unitProgressMap.get(unit.unitId);
                      const isUpNext = smartNextUnit?.unit.unitId === unit.unitId;

                      const unitElement = (
                        <div
                          className={`group relative flex items-start gap-4 p-4 rounded-xl border transition-all ${
                            isUpNext
                              ? "border-primary/50 bg-primary/5 shadow-sm"
                              : status === "locked"
                                ? "opacity-50 bg-muted/20"
                                : status === "completed"
                                  ? "bg-green-50/50 dark:bg-green-950/10 border-green-200 dark:border-green-900"
                                  : "hover:shadow-md hover:border-primary/30 cursor-pointer"
                          }`}
                          onClick={() => {
                            if (status !== "locked") {
                              navigate(`/learn/units/${unit.unitId}?pathId=${pathId}`);
                            }
                          }}
                          data-testid={`unit-item-${unit.unitId}`}
                        >
                          {/* Timeline dot + connector */}
                          <div className="flex flex-col items-center">
                            <div className={`flex items-center justify-center w-10 h-10 rounded-full shrink-0 transition-colors ${
                              status === "completed"
                                ? "bg-green-500 text-white"
                                : isUpNext
                                  ? "bg-primary text-primary-foreground ring-4 ring-primary/20"
                                  : status === "locked"
                                    ? "bg-muted text-muted-foreground"
                                    : "bg-primary/20 text-primary"
                            }`}>
                              {status === "completed" ? (
                                <CheckCircle className="h-5 w-5" />
                              ) : status === "locked" ? (
                                <Lock className="h-4 w-4" />
                              ) : (
                                <span className="text-sm font-bold">{index + 1}</span>
                              )}
                            </div>
                            {/* Connector line */}
                            {index < sortedUnits.length - 1 && (
                              <div className={`w-0.5 flex-1 mt-2 min-h-[20px] ${
                                status === "completed" ? "bg-green-400" : "bg-border"
                              }`} />
                            )}
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0 pb-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              {isUpNext && (
                                <Badge className="bg-primary text-primary-foreground text-[10px] py-0 h-5">
                                  Up Next
                                </Badge>
                              )}
                              <h4 className={`font-medium ${status === "completed" ? "text-green-700 dark:text-green-400" : ""}`}>
                                {unit.title}
                              </h4>
                            </div>
                            {unit.description && (
                              <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                                {unit.description}
                              </p>
                            )}
                            <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                              <Badge variant="outline" className="text-[10px] capitalize h-5">
                                {getUnitTypeIcon(unit.unitType)}
                                <span className="ml-1">{unit.unitType}</span>
                              </Badge>
                              {unit.estimatedDuration && (
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {formatDuration(unit.estimatedDuration)}
                                </span>
                              )}
                            </div>
                            {unitProg && unitProg.status !== "completed" && unitProg.percentComplete > 0 && (
                              <div className="mt-2 max-w-[200px]">
                                <ProgressBar value={unitProg.percentComplete} size="sm" showLabel />
                              </div>
                            )}
                          </div>

                          {/* Action */}
                          {status !== "locked" && (
                            <Button
                              variant={isUpNext ? "default" : "ghost"}
                              size="sm"
                              className="shrink-0 mt-1"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/learn/units/${unit.unitId}?pathId=${pathId}`);
                              }}
                              data-testid={`button-start-unit-${unit.unitId}`}
                            >
                              {status === "completed" ? "Review" : unitProg ? "Continue" : "Start"}
                              <ChevronRight className="h-3.5 w-3.5 ml-1" />
                            </Button>
                          )}
                        </div>
                      );

                      // Assessment gate markers
                      const gatesAfterUnit = (path?.pathAssessments || []).filter(
                        gate => gate.orderIndex === index + 1
                      );

                      return (
                        <React.Fragment key={unit.unitId}>
                          {unitElement}
                          {gatesAfterUnit.map(gate => {
                            const passed = getGatePassed(gate.assessmentId);
                            const gateAttemptId = getGateAttemptId(gate.assessmentId);
                            return (
                              <div
                                key={`gate-${gate.assessmentId}`}
                                className={`flex items-center gap-4 p-4 rounded-xl border-2 border-dashed transition-colors ml-14 ${
                                  passed
                                    ? "border-green-400/50 bg-green-50/50 dark:bg-green-950/20"
                                    : gate.requiredPass
                                      ? "border-amber-400/50 bg-amber-50/50 dark:bg-amber-950/20"
                                      : "border-blue-400/50 bg-blue-50/50 dark:bg-blue-950/20"
                                }`}
                              >
                                <div className="flex items-center justify-center w-10 h-10 rounded-full shrink-0">
                                  {passed ? (
                                    <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
                                      <ShieldCheck className="h-5 w-5 text-green-600" />
                                    </div>
                                  ) : gate.requiredPass ? (
                                    <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center">
                                      <AlertTriangle className="h-5 w-5 text-amber-600" />
                                    </div>
                                  ) : (
                                    <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
                                      <ClipboardCheck className="h-5 w-5 text-blue-600" />
                                    </div>
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h4 className="font-medium text-sm">{gate.title || "Assessment Gate"}</h4>
                                    <Badge variant={gate.requiredPass ? "destructive" : "secondary"} className="text-xs">
                                      {gate.requiredPass ? "Required" : "Optional"}
                                    </Badge>
                                    {passed && (
                                      <Badge variant="outline" className="text-xs text-green-600 border-green-400">Passed</Badge>
                                    )}
                                  </div>
                                  <p className="text-xs text-muted-foreground mt-0.5">
                                    {gate.requiredPass && !passed
                                      ? "Pass this assessment to unlock the next units."
                                      : passed
                                        ? "Assessment completed."
                                        : "Test your knowledge so far."}
                                  </p>
                                </div>
                                <Button
                                  variant={passed ? "outline" : "default"}
                                  size="sm"
                                  onClick={() => {
                                    if (passed && gateAttemptId) {
                                      navigate(`/learn/assessments/${gate.assessmentId}/results/${gateAttemptId}`);
                                    } else {
                                      navigate(`/learn/assessments/${gate.assessmentId}/take`);
                                    }
                                  }}
                                >
                                  {passed ? "Review Results" : "Take Assessment"}
                                </Button>
                              </div>
                            );
                          })}
                        </React.Fragment>
                      );
                    })}

                    {/* Path completion celebration area */}
                    {isPathCompleted && (
                      <div className="mt-6 p-6 rounded-xl bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 border border-green-200 dark:border-green-800 text-center">
                        <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-3">
                          <Award className="h-8 w-8 text-green-600" />
                        </div>
                        <h3 className="text-lg font-bold text-green-800 dark:text-green-300">
                          Congratulations! Path Complete! 🎉
                        </h3>
                        <p className="text-sm text-green-700 dark:text-green-400 mt-1">
                          You've completed all {totalUnits} units in this learning path.
                        </p>
                        <div className="flex items-center justify-center gap-3 mt-4">
                          <Link href="/achievements">
                            <Button variant="outline" size="sm" className="gap-1">
                              <Award className="h-3.5 w-3.5" /> View Achievements
                            </Button>
                          </Link>
                          <Link href="/certificates">
                            <Button variant="outline" size="sm" className="gap-1">
                              <ShieldCheck className="h-3.5 w-3.5" /> View Certificates
                            </Button>
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Sticky sidebar (desktop) — matches product-view */}
                  <div className="hidden lg:block w-72 shrink-0">
                    <div className="sticky top-20 space-y-4">
                      {/* Progress card */}
                      <Card className="p-5">
                        <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                          <BarChart3 className="h-4 w-4 text-primary" />
                          Your Progress
                        </h3>
                        <div className="flex justify-center mb-4">
                          <ProgressRing progress={progressPercent} size={100} strokeWidth={8} />
                        </div>
                        <div className="space-y-2.5 text-sm">
                          <div className="flex items-center justify-between">
                            <span className="text-muted-foreground flex items-center gap-1.5">
                              <BookOpen className="h-3.5 w-3.5" />
                              Units completed
                            </span>
                            <span className="font-medium">{completedCount}/{totalUnits}</span>
                          </div>
                          {completedDuration > 0 && (
                            <div className="flex items-center justify-between">
                              <span className="text-muted-foreground flex items-center gap-1.5">
                                <Clock className="h-3.5 w-3.5" />
                                Time invested
                              </span>
                              <span className="font-medium">{formatDuration(completedDuration)}</span>
                            </div>
                          )}
                          {remainingDuration > 0 && !isPathCompleted && (
                            <div className="flex items-center justify-between">
                              <span className="text-muted-foreground flex items-center gap-1.5">
                                <Target className="h-3.5 w-3.5" />
                                Remaining
                              </span>
                              <span className="font-medium">{formatDuration(remainingDuration)}</span>
                            </div>
                          )}
                        </div>
                      </Card>

                      {/* Up Next card — matches product-view */}
                      {smartNextUnit && (
                        <Card className="p-4 border-primary/30 bg-primary/5">
                          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                            <Zap className="h-3.5 w-3.5 text-primary" />
                            Up Next
                          </h3>
                          <p className="font-medium text-sm mb-1">{smartNextUnit.unit.title}</p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
                            <Badge variant="outline" className="text-[10px] capitalize h-5">
                              {smartNextUnit.unit.unitType || "lesson"}
                            </Badge>
                            {smartNextUnit.unit.estimatedDuration && (
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {formatDuration(smartNextUnit.unit.estimatedDuration)}
                              </span>
                            )}
                          </div>
                          {smartNextUnit.isResuming && (() => {
                            const prog = unitProgressMap.get(smartNextUnit.unit.unitId);
                            return prog && prog.percentComplete > 0 ? (
                              <div className="mb-3">
                                <ProgressBar value={prog.percentComplete} size="sm" showLabel />
                              </div>
                            ) : null;
                          })()}
                          <Button
                            size="sm"
                            className="w-full gap-1.5"
                            onClick={() => navigate(`/learn/units/${smartNextUnit.unit.unitId}?pathId=${pathId}`)}
                          >
                            <Play className="h-3.5 w-3.5" />
                            {smartNextUnit.isResuming ? "Resume" : "Start"}
                          </Button>
                        </Card>
                      )}

                      {/* Milestones — show assessment gate progress */}
                      {(path?.pathAssessments?.length || 0) > 1 && (
                        <Card className="p-4">
                          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
                            <Trophy className="h-3.5 w-3.5 text-amber-500" />
                            Milestones
                          </h3>
                          <div className="space-y-2">
                            {path!.pathAssessments!.map((gate) => {
                              const passed = getGatePassed(gate.assessmentId);
                              return (
                                <div key={gate.assessmentId} className="flex items-center gap-2.5 text-sm">
                                  {passed ? (
                                    <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                                  ) : (
                                    <div className="h-4 w-4 rounded-full border border-muted-foreground/30 shrink-0" />
                                  )}
                                  <span className={`truncate text-xs ${passed ? "text-muted-foreground line-through" : ""}`}>
                                    {gate.title || "Assessment"}
                                  </span>
                                </div>
                              );
                            })}
                            {/* Final milestone: all units */}
                            <div className="flex items-center gap-2.5 text-sm">
                              {isPathCompleted ? (
                                <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                              ) : (
                                <div className="h-4 w-4 rounded-full border border-muted-foreground/30 shrink-0" />
                              )}
                              <span className={`truncate text-xs ${isPathCompleted ? "text-muted-foreground line-through" : ""}`}>
                                Complete all units
                              </span>
                            </div>
                          </div>
                        </Card>
                      )}
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* ── Roadmap Tab — Visual Node Map ── */}
              <TabsContent value="roadmap" className="mt-4">
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3 mb-6">
                      <h3 className="font-semibold text-lg">Visual Roadmap</h3>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground ml-auto">
                        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" /> Completed</span>
                        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-primary inline-block" /> Current</span>
                        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-muted-foreground/20 border border-muted-foreground/30 inline-block" /> Locked</span>
                        <span className="flex items-center gap-1"><span className="w-3 h-3 rotate-45 bg-amber-400/30 border border-amber-400 inline-block" /> Gate</span>
                      </div>
                    </div>

                    {/* Flowing node graph — top-down zigzag strips */}
                    <div className="space-y-2">
                      {(() => {
                        const NODES_PER_ROW = 4;
                        const allItems: Array<{
                          type: "unit" | "gate";
                          id: string;
                          title: string;
                          unitType?: string;
                          duration?: number | null;
                          status: string;
                          progress?: number;
                          requiredPass?: boolean;
                          gatePassed?: boolean;
                        }> = [];

                        // Build flat list of units + gates interleaved
                        sortedUnits.forEach((unit, idx) => {
                          const st = getUnitStatus(unit.unitId, idx);
                          const prog = unitProgressMap.get(unit.unitId);
                          allItems.push({
                            type: "unit",
                            id: unit.unitId,
                            title: unit.title,
                            unitType: unit.unitType,
                            duration: unit.estimatedDuration,
                            status: st,
                            progress: prog?.percentComplete,
                          });
                          // Insert any gates after this unit
                          (path?.pathAssessments || [])
                            .filter((g) => g.orderIndex === idx + 1)
                            .forEach((gate) => {
                              allItems.push({
                                type: "gate",
                                id: gate.assessmentId,
                                title: gate.title || "Assessment Gate",
                                status: getGatePassed(gate.assessmentId) ? "completed" : "locked",
                                requiredPass: gate.requiredPass,
                                gatePassed: getGatePassed(gate.assessmentId),
                              });
                            });
                        });

                        // Chunk into rows, alternating direction for zigzag
                        const rows: typeof allItems[] = [];
                        for (let i = 0; i < allItems.length; i += NODES_PER_ROW) {
                          rows.push(allItems.slice(i, i + NODES_PER_ROW));
                        }

                        return rows.map((row, rowIdx) => {
                          const reversed = rowIdx % 2 === 1;
                          const displayRow = reversed ? [...row].reverse() : row;

                          return (
                            <div key={rowIdx}>
                              {/* Row of nodes */}
                              <div className={`flex items-start gap-2 ${reversed ? "flex-row-reverse" : ""}`}>
                                {displayRow.map((item, colIdx) => {
                                  const actualIdx = rowIdx * NODES_PER_ROW + (reversed ? row.length - 1 - colIdx : colIdx);
                                  const isUpNext = item.type === "unit" && smartNextUnit?.unit.unitId === item.id;

                                  return (
                                    <React.Fragment key={`${item.type}-${item.id}`}>
                                      {/* Connector */}
                                      {colIdx > 0 && (
                                        <div className="flex items-center self-start mt-[30px]">
                                          <div
                                            className={`w-6 h-[2.5px] rounded-full ${
                                              displayRow[colIdx - 1]?.status === "completed"
                                                ? "bg-emerald-400"
                                                : "bg-muted-foreground/10"
                                            }`}
                                          />
                                        </div>
                                      )}

                                      {item.type === "gate" ? (
                                        /* Assessment gate diamond */
                                        <TooltipProvider delayDuration={200}>
                                          <Tooltip>
                                            <TooltipTrigger asChild>
                                              <button
                                                type="button"
                                                className="flex flex-col items-center gap-1.5 min-w-[80px] outline-none focus-visible:ring-2 focus-visible:ring-primary rounded cursor-pointer"
                                                onClick={() => navigate(`/learn/assessments/${item.id}/take`)}
                                                aria-label={`Assessment: ${item.title} – ${item.gatePassed ? "Passed" : "Not passed"}`}
                                              >
                                                <div
                                                  className={`w-10 h-10 rotate-45 rounded-sm flex items-center justify-center border-2 transition-all ${
                                                    item.gatePassed
                                                      ? "bg-emerald-500/20 border-emerald-400 text-emerald-600"
                                                      : item.requiredPass
                                                        ? "bg-amber-500/10 border-amber-400 text-amber-600"
                                                        : "bg-blue-500/10 border-blue-400 text-blue-600"
                                                  }`}
                                                >
                                                  <ShieldCheck className="h-4 w-4 -rotate-45" />
                                                </div>
                                                <span className="text-[10px] text-muted-foreground text-center max-w-[76px] line-clamp-2 leading-tight">
                                                  {item.title}
                                                </span>
                                                <Badge
                                                  variant={item.gatePassed ? "outline" : item.requiredPass ? "destructive" : "secondary"}
                                                  className="text-[8px] px-1 py-0 h-4"
                                                >
                                                  {item.gatePassed ? "Passed" : item.requiredPass ? "Required" : "Optional"}
                                                </Badge>
                                              </button>
                                            </TooltipTrigger>
                                            <TooltipContent side="top" className="text-xs">
                                              <p className="font-medium">{item.title}</p>
                                              <p className="text-muted-foreground">
                                                {item.gatePassed ? "✓ Passed" : item.requiredPass ? "Must pass to continue" : "Optional assessment"}
                                              </p>
                                            </TooltipContent>
                                          </Tooltip>
                                        </TooltipProvider>
                                      ) : (
                                        /* Unit node */
                                        <TooltipProvider delayDuration={200}>
                                          <Tooltip>
                                            <TooltipTrigger asChild>
                                              <button
                                                type="button"
                                                className={`relative flex flex-col items-center gap-1.5 min-w-[80px] px-1 outline-none focus-visible:ring-2 focus-visible:ring-primary rounded ${
                                                  item.status !== "locked" ? "cursor-pointer" : "cursor-default"
                                                }`}
                                                onClick={() =>
                                                  item.status !== "locked" &&
                                                  navigate(`/learn/units/${item.id}?pathId=${pathId}`)
                                                }
                                                aria-label={`${item.title} – ${
                                                  item.status === "completed"
                                                    ? "Completed"
                                                    : item.status === "current"
                                                      ? `${Math.round(item.progress || 0)}% complete`
                                                      : "Locked"
                                                }`}
                                              >
                                                {/* First node flag */}
                                                {actualIdx === 0 && item.status !== "completed" && (
                                                  <Flag className="absolute -top-5 h-3.5 w-3.5 text-primary" />
                                                )}
                                                {/* Last node trophy */}
                                                {actualIdx === allItems.length - 1 && item.status === "completed" && (
                                                  <Trophy className="absolute -top-5 h-3.5 w-3.5 text-amber-500" />
                                                )}

                                                {/* Node circle */}
                                                <div
                                                  className={`w-14 h-14 rounded-full flex items-center justify-center shrink-0 border-[3px] transition-all ${
                                                    item.status === "completed"
                                                      ? "bg-emerald-500 border-emerald-400 text-white shadow-lg shadow-emerald-500/25"
                                                      : isUpNext
                                                        ? "bg-primary/15 border-primary text-primary ring-4 ring-primary/20 shadow-md"
                                                        : item.status === "current"
                                                          ? "bg-primary/10 border-primary/60 text-primary"
                                                          : "bg-muted/50 border-muted-foreground/15 text-muted-foreground/30"
                                                  }`}
                                                >
                                                  {item.status === "completed" ? (
                                                    <CheckCircle className="h-6 w-6" />
                                                  ) : item.status === "locked" ? (
                                                    <Lock className="h-4 w-4" />
                                                  ) : (
                                                    getUnitTypeIcon(item.unitType || "lesson")
                                                  )}
                                                </div>

                                                {/* Up Next badge */}
                                                {isUpNext && (
                                                  <Badge className="bg-primary text-primary-foreground text-[8px] py-0 h-4 absolute top-8 -right-1">
                                                    Next
                                                  </Badge>
                                                )}

                                                {/* Title */}
                                                <span
                                                  className={`text-[10px] leading-tight text-center max-w-[80px] line-clamp-2 ${
                                                    item.status === "completed"
                                                      ? "text-emerald-600 dark:text-emerald-400 font-medium"
                                                      : isUpNext
                                                        ? "text-primary font-semibold"
                                                        : item.status === "current"
                                                          ? "text-foreground font-medium"
                                                          : "text-muted-foreground"
                                                  }`}
                                                >
                                                  {item.title}
                                                </span>

                                                {/* Progress */}
                                                {item.status === "current" && (item.progress || 0) > 0 && (
                                                  <span className="text-[9px] text-primary font-bold">
                                                    {Math.round(item.progress || 0)}%
                                                  </span>
                                                )}
                                              </button>
                                            </TooltipTrigger>
                                            <TooltipContent side="top" className="text-xs max-w-[220px]">
                                              <p className="font-medium">{item.title}</p>
                                              <p className="text-muted-foreground capitalize">{item.unitType}</p>
                                              {item.duration && (
                                                <p className="text-muted-foreground">{formatDuration(item.duration)}</p>
                                              )}
                                            </TooltipContent>
                                          </Tooltip>
                                        </TooltipProvider>
                                      )}
                                    </React.Fragment>
                                  );
                                })}
                              </div>

                              {/* Vertical bend connector to next row */}
                              {rowIdx < rows.length - 1 && (
                                <div className={`flex ${reversed ? "justify-start pl-[38px]" : "justify-end pr-[38px]"}`}>
                                  <div
                                    className={`w-[2.5px] h-6 rounded-full ${
                                      row[row.length - 1]?.status === "completed" ? "bg-emerald-400" : "bg-muted-foreground/10"
                                    }`}
                                  />
                                </div>
                              )}
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* ── Overview Tab ── */}
              <TabsContent value="overview" className="mt-4 space-y-6">
                {path.description && (
                  <Card>
                    <CardContent className="p-6">
                      <h3 className="font-semibold mb-2">About this Path</h3>
                      <p className="text-muted-foreground leading-relaxed">{path.description}</p>
                    </CardContent>
                  </Card>
                )}
                {path.objective && (
                  <Card>
                    <CardContent className="p-6">
                      <h3 className="font-semibold mb-2 flex items-center gap-2">
                        <Target className="h-4 w-4 text-primary" /> Learning Objective
                      </h3>
                      <p className="text-muted-foreground leading-relaxed">{path.objective}</p>
                    </CardContent>
                  </Card>
                )}
                <Card>
                  <CardContent className="p-6">
                    <h3 className="font-semibold mb-3">What's Included</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="p-3 rounded-lg bg-muted/50 text-center">
                        <p className="text-2xl font-bold text-primary">{totalUnits}</p>
                        <p className="text-xs text-muted-foreground">Learning Units</p>
                      </div>
                      <div className="p-3 rounded-lg bg-muted/50 text-center">
                        <p className="text-2xl font-bold text-primary">{totalDuration > 0 ? formatDuration(totalDuration) : "—"}</p>
                        <p className="text-xs text-muted-foreground">Total Duration</p>
                      </div>
                      <div className="p-3 rounded-lg bg-muted/50 text-center">
                        <p className="text-2xl font-bold text-primary">{path?.pathAssessments?.length || 0}</p>
                        <p className="text-xs text-muted-foreground">Assessments</p>
                      </div>
                      <div className="p-3 rounded-lg bg-muted/50 text-center">
                        <p className="text-2xl font-bold text-primary">
                          {path.difficulty ? path.difficulty.charAt(0).toUpperCase() + path.difficulty.slice(1) : "All"}
                        </p>
                        <p className="text-xs text-muted-foreground">Difficulty Level</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                {/* Unit type breakdown */}
                <Card>
                  <CardContent className="p-6">
                    <h3 className="font-semibold mb-3">Content Breakdown</h3>
                    <div className="space-y-2">
                      {Object.entries(
                        sortedUnits.reduce((acc, u) => {
                          acc[u.unitType] = (acc[u.unitType] || 0) + 1;
                          return acc;
                        }, {} as Record<string, number>)
                      ).map(([type, count]) => (
                        <div key={type} className="flex items-center justify-between py-1.5">
                          <span className="flex items-center gap-2 text-sm capitalize">
                            {getUnitTypeIcon(type)} {type}
                          </span>
                          <Badge variant="secondary">{count}</Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
        </PageTransition>
      </main>

      {/* Mobile sticky bottom bar (matches product-view) */}
      {smartNextUnit && completedCount > 0 && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 px-4 py-3">
          <div className="flex items-center gap-3">
            <ProgressRing progress={progressPercent} size={32} strokeWidth={3} showLabel />
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted-foreground">{progressPercent}% complete</p>
              <p className="text-sm font-medium truncate">{smartNextUnit.unit.title}</p>
            </div>
            <Button
              size="sm"
              className="gap-1 shrink-0"
              onClick={() => navigate(`/learn/units/${smartNextUnit.unit.unitId}?pathId=${pathId}`)}
            >
              <Play className="h-3.5 w-3.5" />
              {smartNextUnit.isResuming ? "Resume" : "Continue"}
            </Button>
          </div>
        </div>
      )}

      {/* Badge/Cert celebration */}
      <BadgeCelebrationModal
        credentials={earnedCredentials}
        onClose={() => setEarnedCredentials(null)}
      />
    </div>
  );
}
