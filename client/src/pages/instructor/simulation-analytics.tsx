import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  ArrowLeft,
  Target,
  Users,
  Trophy,
  Clock,
  TrendingUp,
  MousePointer,
  Eye,
  Layers,
} from "lucide-react";
import type { Simulation, SimulationStep, SimulationHotspot } from "@shared/schema";

type SimulationWithSteps = Simulation & {
  steps: (SimulationStep & { hotspots: SimulationHotspot[] })[];
  totalSteps: number;
};

type AnalyticsData = {
  totalAttempts: number;
  uniqueLearners: number;
  averageScore: number;
  passRate: number;
  averageTimeSeconds: number;
};

type HeatmapPoint = {
  x: number;
  y: number;
  count: number;
};

export default function SimulationAnalyticsPage() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const [selectedStepIndex, setSelectedStepIndex] = useState(0);

  const { data: simulation, isLoading: simLoading } = useQuery<SimulationWithSteps>({
    queryKey: ["/api/simulations", id, "full"],
    queryFn: async () => {
      const res = await fetch(`/api/simulations/${id}/full`);
      if (!res.ok) throw new Error("Failed to fetch simulation");
      return res.json();
    },
    enabled: !!id,
  });

  const { data: analytics, isLoading: analyticsLoading } = useQuery<AnalyticsData>({
    queryKey: ["/api/simulations", id, "analytics"],
    queryFn: async () => {
      const res = await fetch(`/api/simulations/${id}/analytics`);
      if (!res.ok) throw new Error("Failed to fetch analytics");
      return res.json();
    },
    enabled: !!id,
  });

  const currentStep = simulation?.steps[selectedStepIndex];

  const { data: heatmapData } = useQuery<HeatmapPoint[]>({
    queryKey: ["/api/simulation-steps", currentStep?.stepId, "heatmap"],
    queryFn: async () => {
      const res = await fetch(`/api/simulation-steps/${currentStep?.stepId}/heatmap`);
      if (!res.ok) throw new Error("Failed to fetch heatmap");
      return res.json();
    },
    enabled: !!currentStep?.stepId,
  });

  if (simLoading || analyticsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!simulation || !analytics) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="py-8 text-center">
            <Target className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Simulation not found</p>
            <Button variant="outline" className="mt-4" onClick={() => navigate("/instructor/insights")}>
              Back to Insights
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => navigate("/instructor/insights")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{simulation.title}</h1>
            <p className="text-sm text-muted-foreground">Simulation Analytics</p>
          </div>
        </div>
        <Badge variant={simulation.status === "published" ? "default" : "outline"}>
          {simulation.status || "draft"}
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1">
              <Users className="h-4 w-4" />
              Total Attempts
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{analytics.totalAttempts}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1">
              <Users className="h-4 w-4" />
              Unique Learners
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{analytics.uniqueLearners}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1">
              <TrendingUp className="h-4 w-4" />
              Average Score
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{analytics.averageScore}%</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1">
              <Trophy className="h-4 w-4" />
              Pass Rate
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">{analytics.passRate}%</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              Avg. Time
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{formatTime(analytics.averageTimeSeconds)}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="heatmap" className="space-y-4">
        <TabsList>
          <TabsTrigger value="heatmap" className="flex items-center gap-2">
            <MousePointer className="h-4 w-4" />
            Click Heatmap
          </TabsTrigger>
          <TabsTrigger value="steps" className="flex items-center gap-2">
            <Layers className="h-4 w-4" />
            Step Breakdown
          </TabsTrigger>
        </TabsList>

        <TabsContent value="heatmap" className="space-y-4">
          <div className="flex flex-col lg:flex-row gap-4">
            <Card className="w-full lg:w-64">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Steps</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <ScrollArea className="h-[400px]">
                  <div className="p-2 space-y-1">
                    {simulation.steps.map((step, index) => (
                      <div
                        key={step.stepId}
                        className={`p-3 rounded-md cursor-pointer transition-colors ${
                          index === selectedStepIndex
                            ? "bg-primary text-primary-foreground"
                            : "hover-elevate"
                        }`}
                        onClick={() => setSelectedStepIndex(index)}
                        data-testid={`step-select-${index}`}
                      >
                        <div className="font-medium text-sm">Step {index + 1}</div>
                        <div className="text-xs opacity-80 truncate">{step.title}</div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            <Card className="flex-1">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Eye className="h-4 w-4" />
                  Click Distribution - Step {selectedStepIndex + 1}
                </CardTitle>
                <CardDescription>
                  Shows where learners clicked on this step. Larger circles indicate more clicks.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="relative w-full aspect-video bg-muted rounded-lg overflow-hidden">
                  {currentStep?.screenshotUrl ? (
                    <>
                      <img
                        src={currentStep.screenshotUrl}
                        alt="Step screenshot"
                        className="w-full h-full object-contain opacity-60"
                      />
                      {currentStep.hotspots.map((hotspot) => (
                        <div
                          key={hotspot.hotspotId}
                          className="absolute border-2 border-green-500 bg-green-500/20"
                          style={{
                            left: `${hotspot.xPercent}%`,
                            top: `${hotspot.yPercent}%`,
                            width: `${hotspot.widthPercent || 10}%`,
                            height: `${hotspot.heightPercent || 8}%`,
                            transform: "translate(-50%, -50%)",
                          }}
                        />
                      ))}
                      {heatmapData?.map((point, index) => {
                        const maxCount = Math.max(1, ...(heatmapData?.map(p => p.count) || [1]));
                        const intensity = point.count / maxCount;
                        const size = 10 + intensity * 30;
                        return (
                          <div
                            key={index}
                            className="absolute rounded-full"
                            style={{
                              left: `${point.x}%`,
                              top: `${point.y}%`,
                              width: `${size}px`,
                              height: `${size}px`,
                              transform: "translate(-50%, -50%)",
                              backgroundColor: `rgba(239, 68, 68, ${0.3 + intensity * 0.5})`,
                              border: "2px solid rgba(239, 68, 68, 0.8)",
                            }}
                            title={`${point.count} clicks`}
                          />
                        );
                      })}
                    </>
                  ) : (
                    <div className="flex items-center justify-center h-full text-muted-foreground">
                      No screenshot available
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center gap-6 text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full border-2 border-green-500 bg-green-500/20" />
                    <span>Correct hotspot areas</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full bg-red-500/50 border-2 border-red-500" />
                    <span>Click locations (size = frequency)</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="steps" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Step Performance Breakdown</CardTitle>
              <CardDescription>
                See how learners perform on each step of the simulation
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {simulation.steps.map((step, index) => (
                  <div key={step.stepId} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="w-8 h-8 rounded-full flex items-center justify-center p-0">
                          {index + 1}
                        </Badge>
                        <span className="font-medium">{step.title}</span>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span>{step.hotspots?.length || 0} hotspots</span>
                        <span>{step.pointsValue || 10} pts</span>
                      </div>
                    </div>
                    <Progress value={analytics.totalAttempts > 0 ? Math.round((analytics.passRate / 100) * ((index + 1) / simulation.steps.length) * 100) : 0} className="h-2" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
