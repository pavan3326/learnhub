import React from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link, useLocation } from "wouter";
import { TopBar } from "@/components/top-bar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import {
  ArrowLeft,
  Route,
  Clock,
  Layers,
  CheckCircle,
  Circle,
  Play,
  Lock,
  BookOpen,
  ClipboardCheck,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";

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
  assessmentResults?: Record<string, boolean>;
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
  const pathId = params?.id;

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

  const formatDuration = (minutes?: number | null) => {
    if (!minutes) return null;
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  const sortedUnitsForStatus = [...(path?.units || [])].sort((a, b) => a.orderIndex - b.orderIndex);
  
  // Check if any required assessment gates are blocking
  const requiredGates = path?.pathAssessments?.filter(a => a.requiredPass) || [];
  const hasUnpassedRequiredGate = requiredGates.some(
    gate => !path?.assessmentResults?.[gate.assessmentId]
  );

  const getUnitStatus = (unitId: string, index: number): "completed" | "current" | "locked" => {
    const progress = unitProgressMap.get(unitId);
    if (progress?.status === "completed") return "completed";
    
    if (index === 0) return "current";
    
    const prevUnit = sortedUnitsForStatus[index - 1];
    if (prevUnit) {
      const prevProgress = unitProgressMap.get(prevUnit.unitId);
      if (prevProgress?.status === "completed") {
        // If there are required assessment gates that aren't passed, lock subsequent units
        if (hasUnpassedRequiredGate) {
          // Check if any gate applies before this unit based on orderIndex
          const gateBeforeThisUnit = requiredGates.find(
            gate => gate.orderIndex <= index && !path?.assessmentResults?.[gate.assessmentId]
          );
          if (gateBeforeThisUnit) return "locked";
        }
        return "current";
      }
    }
    
    return "locked";
  };

  const getDifficultyColor = (diff: string | null) => {
    switch (diff?.toLowerCase()) {
      case "beginner":
        return "bg-green-500/10 text-green-700 dark:text-green-400";
      case "intermediate":
        return "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400";
      case "advanced":
        return "bg-red-500/10 text-red-700 dark:text-red-400";
      default:
        return "";
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="Loading..." />
        <main className="flex-1 overflow-auto p-6">
          <div className="max-w-4xl mx-auto space-y-6">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-32" />
            <Skeleton className="h-64" />
          </div>
        </main>
      </div>
    );
  }

  if (!path) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="Path Not Found" />
        <main className="flex-1 overflow-auto p-6">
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

  const sortedUnits = [...(path.units || [])].sort((a, b) => a.orderIndex - b.orderIndex);

  return (
    <div className="flex flex-col h-full">
      <TopBar title={path.title} />

      <main className="flex-1 overflow-auto p-6">
        <div className="max-w-4xl mx-auto space-y-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/paths")}
            data-testid="button-back-to-paths"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Learning Paths
          </Button>

          <Card>
            <div className="h-3 bg-gradient-to-r from-primary/60 to-primary" />
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <CardTitle className="text-2xl mb-2">{path.title}</CardTitle>
                  <div className="flex flex-wrap gap-2">
                    {path.difficulty && (
                      <Badge
                        variant="secondary"
                        className={`capitalize ${getDifficultyColor(path.difficulty)}`}
                      >
                        {path.difficulty}
                      </Badge>
                    )}
                    {path.estimatedDurationMins && (
                      <Badge variant="outline" className="gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDuration(path.estimatedDurationMins)}
                      </Badge>
                    )}
                    <Badge variant="outline" className="gap-1">
                      <Layers className="h-3 w-3" />
                      {sortedUnits.length} unit{sortedUnits.length !== 1 ? "s" : ""}
                    </Badge>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {path.description && (
                <p className="text-muted-foreground">{path.description}</p>
              )}

              {pathProgress && (
                <div className="space-y-2 p-4 bg-muted/50 rounded-lg">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">Your Progress</span>
                    <span className="text-muted-foreground">
                      {pathProgress.completedUnits} of {pathProgress.totalUnits} completed
                    </span>
                  </div>
                  <Progress value={pathProgress.percentComplete} className="h-3" />
                  <p className="text-sm text-muted-foreground text-right">
                    {pathProgress.percentComplete}% complete
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5" />
                Learning Units
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {sortedUnits.map((unit, index) => {
                  const status = getUnitStatus(unit.unitId, index);
                  const progress = unitProgressMap.get(unit.unitId);

                  const unitElement = (
                    <div
                      className={`flex items-center gap-4 p-4 rounded-lg border transition-colors ${
                        status === "locked"
                          ? "opacity-60 bg-muted/30"
                          : "hover-elevate cursor-pointer"
                      }`}
                      onClick={() => {
                        if (status !== "locked") {
                          navigate(`/learn/units/${unit.unitId}`);
                        }
                      }}
                      data-testid={`unit-item-${unit.unitId}`}
                    >
                      <div className="flex items-center justify-center w-10 h-10 rounded-full shrink-0">
                        {status === "completed" ? (
                          <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
                            <CheckCircle className="h-5 w-5 text-green-600" />
                          </div>
                        ) : status === "locked" ? (
                          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                            <Lock className="h-5 w-5 text-muted-foreground" />
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                            <Play className="h-5 w-5 text-primary" />
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-muted-foreground">
                            {index + 1}.
                          </span>
                          <h4 className="font-medium truncate">{unit.title}</h4>
                        </div>
                        {unit.description && (
                          <p className="text-sm text-muted-foreground line-clamp-1">
                            {unit.description}
                          </p>
                        )}
                        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                          <Badge variant="outline" className="capitalize text-xs">
                            {unit.unitType}
                          </Badge>
                          {unit.estimatedDuration && (
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatDuration(unit.estimatedDuration)}
                            </span>
                          )}
                        </div>
                      </div>

                      {status !== "locked" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/learn/units/${unit.unitId}`);
                          }}
                          data-testid={`button-start-unit-${unit.unitId}`}
                        >
                          {status === "completed" ? "Review" : progress ? "Continue" : "Start"}
                        </Button>
                      )}
                    </div>
                  );

                  // Insert assessment gate markers after this unit if any gate has matching orderIndex
                  const gatesAfterUnit = (path?.pathAssessments || []).filter(
                    gate => gate.orderIndex === index + 1
                  );
                  
                  return (
                    <React.Fragment key={unit.unitId}>
                      {unitElement}
                      {gatesAfterUnit.map(gate => {
                        const passed = path?.assessmentResults?.[gate.assessmentId];
                        return (
                          <div
                            key={`gate-${gate.assessmentId}`}
                            className={`flex items-center gap-4 p-4 rounded-lg border-2 border-dashed transition-colors ${
                              passed
                                ? "border-green-500/50 bg-green-50 dark:bg-green-950/20"
                                : gate.requiredPass
                                  ? "border-amber-500/50 bg-amber-50 dark:bg-amber-950/20"
                                  : "border-blue-500/50 bg-blue-50 dark:bg-blue-950/20"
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
                              <div className="flex items-center gap-2">
                                <h4 className="font-medium">
                                  {gate.title || "Assessment Gate"}
                                </h4>
                                <Badge variant={gate.requiredPass ? "destructive" : "secondary"} className="text-xs">
                                  {gate.requiredPass ? "Required to Pass" : "Optional"}
                                </Badge>
                                {passed && (
                                  <Badge variant="outline" className="text-xs text-green-600 border-green-500">
                                    Passed
                                  </Badge>
                                )}
                              </div>
                              <p className="text-sm text-muted-foreground mt-1">
                                {gate.requiredPass && !passed
                                  ? "You must pass this assessment to continue to the next units."
                                  : passed
                                    ? "Assessment completed successfully."
                                    : "Complete this assessment to test your knowledge."}
                              </p>
                            </div>
                            <Button
                              variant={passed ? "outline" : "default"}
                              size="sm"
                              onClick={() => navigate(`/learn/assessments/${gate.assessmentId}`)}
                            >
                              {passed ? "Review" : "Take Assessment"}
                            </Button>
                          </div>
                        );
                      })}
                    </React.Fragment>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
