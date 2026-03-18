import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ProgressBar } from "@/components/progress-bar";
import { ProgressRing } from "@/components/progress-ring";
import { StatusChip } from "@/components/status-chip";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  ArrowLeft, 
  BookOpen, 
  FileText, 
  Video, 
  Sparkles, 
  Layers,
  CheckCircle2,
  Clock,
  Play,
  Award,
  ChevronRight,
  ChevronDown,
  GraduationCap,
  Lock,
  Route,
  HelpCircle,
  Lightbulb,
  Tag,
  Users,
  Brain,
  Target,
  TrendingUp,
  Zap,
  Trophy,
  BarChart3,
  Star,
  MessageSquare
} from "lucide-react";
import { useState, useMemo, useEffect, useRef } from "react";
import type { CMSProductWithFullContent, CMSProductWithProgress } from "@shared/schema";
import { ProductThumbnail } from "@/components/product-thumbnail";
import { formatDuration } from "@/lib/utils";
import { CourseCompletionSurvey } from "@/components/course-completion-survey";

interface UnitProgressItem {
  unitId: string;
  status: string;
  progressPercent: number;
  completedAt?: string;
}

interface EnrichedProduct extends CMSProductWithFullContent {
  faqs?: Array<{ faqId: string; question: string; answer: string }>;
  features?: Array<{ featureId: string; title: string; description: string | null }>;
  topics?: Array<{ topicId: string; topicKey: string; name: string }>;
  personas?: Array<{ personaId: string; personaKey: string; name: string; description: string | null }>;
  linkedPaths?: Array<{ pathId: string; title: string; description: string | null; status: string }>;
}

export default function CMSProductView() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showSurvey, setShowSurvey] = useState(false);
  const activeModuleRef = useRef<HTMLDivElement>(null);

  const { data: product, isLoading } = useQuery<EnrichedProduct>({
    queryKey: ["/api/learner/cms-products", id],
  });

  const { data: enrollments } = useQuery<CMSProductWithProgress[]>({
    queryKey: ["/api/learner/product-enrollments"],
  });

  const { data: unitProgressData } = useQuery<UnitProgressItem[]>({
    queryKey: ["/api/learner/unit-progress"],
  });

  const enrollment = enrollments?.find((e: CMSProductWithProgress) => e.productId === id);
  const isEnrolled = !!enrollment;

  const completedUnitIds = useMemo(() => {
    const s = new Set<string>();
    unitProgressData?.forEach((p: UnitProgressItem) => {
      if (p.status === "completed") s.add(p.unitId);
    });
    return s;
  }, [unitProgressData]);

  const unitProgressMap = useMemo(() => {
    const m = new Map<string, UnitProgressItem>();
    unitProgressData?.forEach((p: UnitProgressItem) => m.set(p.unitId, p));
    return m;
  }, [unitProgressData]);

  // Smart "Up Next" — find the first incomplete unit
  const smartNextUnit = useMemo(() => {
    if (!product?.modules) return null;
    for (const module of product.modules) {
      for (const unit of (module as any).units || []) {
        const prog = unitProgressMap.get(unit.unitId);
        if (!prog || prog.status !== "completed") {
          return {
            module,
            unit,
            isResuming: prog?.status === "in_progress",
            progressPercent: prog?.progressPercent || 0,
          };
        }
      }
    }
    return null; // all completed
  }, [product?.modules, unitProgressMap]);

  // Compute stats
  const stats = useMemo(() => {
    const totalUnits = product?.modules?.reduce((acc: number, m: any) => acc + ((m.units as any[])?.length || 0), 0) || 0;
    const completedCount = product?.modules?.reduce((acc: number, m: any) => {
      return acc + ((m.units as any[]) || []).filter((u: any) => completedUnitIds.has(u.unitId)).length;
    }, 0) || 0;
    const totalDurationMins = product?.modules?.reduce((acc: number, m: any) => {
      return acc + ((m.units as any[]) || []).reduce((uAcc: number, u: any) => uAcc + (u.estimatedDurationMins || 0), 0);
    }, 0) || 0;
    const completedDurationMins = product?.modules?.reduce((acc: number, m: any) => {
      return acc + ((m.units as any[]) || []).filter((u: any) => completedUnitIds.has(u.unitId))
        .reduce((uAcc: number, u: any) => uAcc + (u.estimatedDurationMins || 0), 0);
    }, 0) || 0;
    const remainingMins = totalDurationMins - completedDurationMins;
    return { totalUnits, completedCount, totalDurationMins, completedDurationMins, remainingMins };
  }, [product?.modules, completedUnitIds]);

  // Determine which modules should be open by default
  const defaultOpenModules = useMemo(() => {
    if (!product?.modules) return [];
    const opens: string[] = [];
    for (const module of product.modules) {
      const units = (module as any).units || [];
      const allDone = units.length > 0 && units.every((u: any) => completedUnitIds.has(u.unitId));
      if (!allDone) {
        opens.push((module as any).moduleId);
        break; // only open the first non-complete module
      }
    }
    return opens;
  }, [product?.modules, completedUnitIds]);

  // Auto-scroll to active module
  useEffect(() => {
    if (activeModuleRef.current && isEnrolled) {
      setTimeout(() => {
        activeModuleRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 300);
    }
  }, [defaultOpenModules, isEnrolled]);

  const enrollMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/learner/product-enrollments", { productId: id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/learner/product-enrollments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learner/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learner/dashboard"] });
      toast({
        title: "Enrolled successfully!",
        description: "You can now access all the content in this product.",
      });
    },
    onError: () => {
      toast({
        title: "Enrollment failed",
        description: "Unable to enroll in this product. Please try again.",
        variant: "destructive",
      });
    },
  });

  const getUnitIcon = (contentType?: string | null) => {
    switch (contentType) {
      case "video": return Video;
      case "document": return FileText;
      default: return BookOpen;
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="Loading..." />
        <main className="flex-1 overflow-auto p-4 md:p-6 stagger-in">
          <div className="h-48 w-full mb-6 skeleton-shimmer rounded-xl" />
          <div className="flex gap-6">
            <div className="flex-1 space-y-4">
              <Skeleton className="h-10 w-64" />
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
            <div className="hidden lg:block w-80">
              <Skeleton className="h-64 w-full" />
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="Product Not Found" />
        <main className="flex-1 overflow-auto p-4 md:p-6">
          <div className="flex flex-col items-center justify-center py-16">
            <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
              <BookOpen className="h-10 w-10 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-1">Product not found</h3>
            <p className="text-muted-foreground text-center mb-4">This content may no longer be available.</p>
            <Button onClick={() => navigate("/catalog")} data-testid="button-back-catalog">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Catalog
            </Button>
          </div>
        </main>
      </div>
    );
  }

  const totalUnits = stats.totalUnits;
  const progress = enrollment?.progress || 0;
  const enrollmentStatus = enrollment?.enrollmentStatus;

  return (
    <div className="flex flex-col h-full">
      <TopBar title={product.title} />

      <main className="flex-1 overflow-auto">
        {/* ═══════════════════════════════════════════════════════════════
            PILLAR 1: ADAPTIVE HERO STRIP
        ═══════════════════════════════════════════════════════════════ */}
        <div className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/8 via-primary/4 to-transparent dark:from-primary/15 dark:via-primary/5" />
          <div className="relative px-6 py-8">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => navigate(isEnrolled ? "/my-learning" : "/catalog")}
              className="mb-4 -ml-2"
              data-testid="button-back"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              {isEnrolled ? "My Learning" : "Catalog"}
            </Button>

            <div className="flex flex-col lg:flex-row gap-6">
              {/* Left: Product info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start gap-5">
                  <div className="h-20 w-20 rounded-xl overflow-hidden shrink-0 shadow-lg ring-2 ring-background">
                    <ProductThumbnail title={product.title} className="h-20 w-20" iconSize="md" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h1 className="text-2xl font-bold tracking-tight">{product.title}</h1>
                      {product.difficulty && (
                        <Badge variant="secondary" className="capitalize">{product.difficulty}</Badge>
                      )}
                    </div>
                    {(product.shortDescription || product.longDescription) && (
                      <p className="text-muted-foreground line-clamp-2 max-w-2xl">
                        {product.shortDescription || product.longDescription}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-4 text-sm mt-3">
                      {stats.totalDurationMins > 0 && (
                        <span className="flex items-center gap-1.5 text-muted-foreground">
                          <Clock className="h-4 w-4" />
                          {formatDuration(stats.totalDurationMins)}
                        </span>
                      )}
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <Layers className="h-4 w-4" />
                        {product.modules?.length || 0} modules
                      </span>
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <BookOpen className="h-4 w-4" />
                        {totalUnits} units
                      </span>
                    </div>
                  </div>
                </div>

                {/* Adaptive CTA area */}
                <div className="mt-5">
                  {isEnrolled ? (
                    <div className="flex flex-wrap items-center gap-3">
                      {smartNextUnit ? (
                        <Button 
                          size="lg" 
                          className="gap-2 shadow-md"
                          onClick={() => navigate(`/learn/units/${smartNextUnit.unit.unitId}?productId=${id}`)}
                          data-testid="button-continue-learning"
                        >
                          <Play className="h-5 w-5" />
                          {smartNextUnit.isResuming ? "Resume" : enrollmentStatus === "not_started" ? "Start Learning" : "Continue"}: {smartNextUnit.unit.title}
                        </Button>
                      ) : (
                        <Button size="lg" variant="outline" className="gap-2" disabled>
                          <CheckCircle2 className="h-5 w-5 text-green-500" />
                          All Units Completed
                        </Button>
                      )}
                      {enrollmentStatus === "completed" && (
                        <Button variant="outline" size="sm" onClick={() => setShowSurvey(true)}>
                          <MessageSquare className="h-4 w-4 mr-1.5" />
                          Share Feedback
                        </Button>
                      )}
                      {enrollmentStatus === "not_started" && (
                        <Button 
                          variant="outline"
                          size="lg"
                          className="gap-2"
                          onClick={() => navigate(`/learn/diagnostic/${id}`)}
                          data-testid="button-take-diagnostic"
                        >
                          <Brain className="h-5 w-5" />
                          Take Diagnostic
                        </Button>
                      )}
                    </div>
                  ) : (
                    <Button 
                      size="lg" 
                      className="gap-2 shadow-md"
                      onClick={() => enrollMutation.mutate()}
                      disabled={enrollMutation.isPending}
                      data-testid="button-enroll"
                    >
                      <Zap className="h-5 w-5" />
                      {enrollMutation.isPending ? "Enrolling..." : "Enroll Now — Start Learning"}
                    </Button>
                  )}
                </div>
              </div>

              {/* Right: Quick stats card (hero-embedded on desktop) */}
              {isEnrolled && (
                <div className="lg:w-64 shrink-0">
                  <Card className="p-4 bg-background/80 backdrop-blur-sm border shadow-sm">
                    <div className="flex items-center gap-4">
                      <ProgressRing progress={progress} size={72} strokeWidth={6} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold">
                          {enrollmentStatus === "completed" ? "Completed!" :
                           enrollmentStatus === "not_started" ? "Ready to begin" : "In Progress"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {stats.completedCount}/{stats.totalUnits} units done
                        </p>
                        {stats.remainingMins > 0 && enrollmentStatus !== "completed" && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                            <Clock className="h-3 w-3" />
                            ~{formatDuration(stats.remainingMins)} remaining
                          </p>
                        )}
                      </div>
                    </div>
                    {isEnrolled && (
                      <div className="mt-3">
                        <ProgressBar value={progress} size="sm" />
                      </div>
                    )}
                  </Card>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════
            MAIN CONTENT: 2-COLUMN LAYOUT
        ═══════════════════════════════════════════════════════════════ */}
        <div className="flex gap-6 px-6 py-6">
          {/* LEFT COLUMN: Tabbed content */}
          <div className="flex-1 min-w-0">
            <Tabs defaultValue="curriculum" className="w-full">
              <TabsList className="w-full justify-start flex-wrap h-auto gap-1 bg-muted/50">
                <TabsTrigger value="curriculum" data-testid="tab-curriculum">
                  <Layers className="h-4 w-4 mr-1.5" />
                  Curriculum
                </TabsTrigger>
                <TabsTrigger value="overview" data-testid="tab-overview">
                  <BookOpen className="h-4 w-4 mr-1.5" />
                  Overview
                </TabsTrigger>
                {product.faqs && product.faqs.length > 0 && (
                  <TabsTrigger value="faq" data-testid="tab-faq">
                    <HelpCircle className="h-4 w-4 mr-1.5" />
                    FAQ ({product.faqs.length})
                  </TabsTrigger>
                )}
                {product.linkedPaths && product.linkedPaths.length > 0 && (
                  <TabsTrigger value="paths" data-testid="tab-paths">
                    <Route className="h-4 w-4 mr-1.5" />
                    Paths ({product.linkedPaths.length})
                  </TabsTrigger>
                )}
              </TabsList>

              {/* ─── TAB: CURRICULUM (Interactive Timeline) ─── */}
              <TabsContent value="curriculum" className="mt-4">
                {product.modules && product.modules.length > 0 ? (
                  <Accordion
                    type="multiple"
                    defaultValue={defaultOpenModules}
                    className="space-y-3"
                  >
                    {product.modules.map((module: any, moduleIndex: number) => {
                      const moduleUnits: any[] = module.units || [];
                      const completedInModule = moduleUnits.filter(u => completedUnitIds.has(u.unitId)).length;
                      const moduleComplete = moduleUnits.length > 0 && completedInModule === moduleUnits.length;
                      const isActiveModule = defaultOpenModules.includes(module.moduleId);
                      const modulePercent = moduleUnits.length > 0 ? Math.round((completedInModule / moduleUnits.length) * 100) : 0;

                      return (
                        <AccordionItem
                          key={module.moduleId}
                          value={module.moduleId}
                          className="border rounded-lg overflow-hidden"
                          ref={isActiveModule ? activeModuleRef : undefined}
                        >
                          <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-muted/30 [&[data-state=open]]:bg-muted/20">
                            <div className="flex items-center gap-3 flex-1 min-w-0 text-left">
                              {/* Timeline dot */}
                              <div className="relative flex flex-col items-center">
                                {moduleComplete ? (
                                  <div className="h-10 w-10 rounded-full bg-green-100 dark:bg-green-900/40 flex items-center justify-center ring-2 ring-green-500/30">
                                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                                  </div>
                                ) : isActiveModule ? (
                                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center ring-2 ring-primary/50 animate-pulse">
                                    <span className="text-sm font-bold text-primary">{moduleIndex + 1}</span>
                                  </div>
                                ) : (
                                  <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                                    <span className="text-sm font-medium text-muted-foreground">{moduleIndex + 1}</span>
                                  </div>
                                )}
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 className="font-semibold text-sm sm:text-base">{module.title}</h3>
                                  {isActiveModule && !moduleComplete && (
                                    <Badge variant="default" className="text-[10px] px-1.5 py-0 h-5">
                                      Current
                                    </Badge>
                                  )}
                                  {moduleComplete && (
                                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5 text-green-600 border-green-300">
                                      Complete
                                    </Badge>
                                  )}
                                </div>
                                {module.shortDescription && (
                                  <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{module.shortDescription}</p>
                                )}
                                {isEnrolled && moduleUnits.length > 0 && (
                                  <div className="flex items-center gap-2 mt-1.5">
                                    <ProgressBar value={modulePercent} className="max-w-[160px]" size="sm" />
                                    <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                                      {completedInModule}/{moduleUnits.length}
                                    </span>
                                  </div>
                                )}
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                {module.difficulty && (
                                  <Badge variant="outline" className="capitalize text-xs hidden sm:inline-flex">
                                    {module.difficulty}
                                  </Badge>
                                )}
                                <span className="text-xs text-muted-foreground whitespace-nowrap">
                                  {moduleUnits.length} unit{moduleUnits.length !== 1 ? "s" : ""}
                                </span>
                              </div>
                            </div>
                          </AccordionTrigger>

                          <AccordionContent className="px-4 pb-3 pt-0">
                            {moduleUnits.length > 0 ? (
                              <div className="space-y-1 ml-[22px] border-l-2 border-muted pl-5">
                                {moduleUnits.map((unit: any, unitIndex: number) => {
                                  const UnitIcon = getUnitIcon(unit.contentType);
                                  const canAccess = isEnrolled;
                                  const unitDone = completedUnitIds.has(unit.unitId);
                                  const unitProg = unitProgressMap.get(unit.unitId);
                                  const unitInProgress = unitProg && unitProg.status === "in_progress";
                                  const isUpNext = smartNextUnit?.unit.unitId === unit.unitId;

                                  return (
                                    <div
                                      key={unit.unitId}
                                      className={`group flex items-center gap-3 p-2.5 rounded-lg transition-all
                                        ${canAccess ? "cursor-pointer hover:bg-muted/60" : "opacity-60"}
                                        ${isUpNext ? "bg-primary/5 ring-1 ring-primary/20" : ""}
                                        ${unitDone ? "opacity-80" : ""}
                                      `}
                                      onClick={() => canAccess && navigate(`/learn/units/${unit.unitId}?productId=${id}`)}
                                      data-testid={`unit-row-${unit.unitId}`}
                                    >
                                      {/* Status indicator */}
                                      <div className="shrink-0">
                                        {unitDone ? (
                                          <CheckCircle2 className="h-5 w-5 text-green-500" />
                                        ) : unitInProgress ? (
                                          <div className="h-5 w-5 rounded-full border-2 border-primary flex items-center justify-center">
                                            <div className="h-2 w-2 rounded-full bg-primary" />
                                          </div>
                                        ) : !canAccess ? (
                                          <Lock className="h-4 w-4 text-muted-foreground" />
                                        ) : (
                                          <div className="h-5 w-5 rounded-full border-2 border-muted-foreground/30" />
                                        )}
                                      </div>

                                      {/* Icon */}
                                      <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0
                                        ${unitDone ? "bg-green-100 dark:bg-green-900/30" : "bg-muted/60"}
                                      `}>
                                        <UnitIcon className={`h-4 w-4 ${unitDone ? "text-green-600 dark:text-green-400" : "text-primary"}`} />
                                      </div>

                                      {/* Content */}
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                          <span className={`text-sm font-medium truncate ${unitDone ? "line-through text-muted-foreground" : "group-hover:text-primary"}`}>
                                            {unit.title}
                                          </span>
                                          {isUpNext && (
                                            <Badge variant="default" className="text-[10px] px-1.5 py-0 h-4 shrink-0">
                                              Up Next
                                            </Badge>
                                          )}
                                        </div>
                                        {unitInProgress && !unitDone && unitProg && unitProg.progressPercent > 0 && (
                                          <div className="mt-1 max-w-[200px]">
                                            <ProgressBar value={unitProg.progressPercent} size="sm" />
                                          </div>
                                        )}
                                      </div>

                                      {/* Meta */}
                                      <div className="flex items-center gap-2 shrink-0">
                                        <Badge variant="outline" className="text-[10px] capitalize h-5">
                                          {unit.contentType || "lesson"}
                                        </Badge>
                                        {unit.estimatedDurationMins && (
                                          <span className="text-[11px] text-muted-foreground flex items-center gap-1 hidden sm:flex">
                                            <Clock className="h-3 w-3" />
                                            {formatDuration(unit.estimatedDurationMins)}
                                          </span>
                                        )}
                                        {canAccess && (
                                          <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <p className="text-sm text-muted-foreground ml-[22px] pl-5">
                                No units in this module yet.
                              </p>
                            )}
                          </AccordionContent>
                        </AccordionItem>
                      );
                    })}
                  </Accordion>
                ) : (
                  <Card className="p-6">
                    <div className="flex flex-col items-center justify-center py-12 bg-muted/30 rounded-lg">
                      <Layers className="h-10 w-10 text-muted-foreground mb-4" />
                      <h3 className="font-medium mb-1">No content modules yet</h3>
                      <p className="text-sm text-muted-foreground">This product is still being developed.</p>
                    </div>
                  </Card>
                )}
              </TabsContent>

              {/* ─── TAB: OVERVIEW ─── */}
              <TabsContent value="overview" className="mt-4 space-y-6">
                {/* About */}
                {product.longDescription && (
                  <Card className="p-5">
                    <h3 className="font-semibold mb-3 flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-primary" />
                      About This Product
                    </h3>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
                      {product.longDescription}
                    </p>
                  </Card>
                )}

                {/* Key Features */}
                {product.features && product.features.length > 0 && (
                  <Card className="p-5">
                    <h3 className="font-semibold mb-3 flex items-center gap-2">
                      <Lightbulb className="h-4 w-4 text-amber-500" />
                      Key Features
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {product.features.map((feature: { featureId: string; title: string; description: string | null }) => (
                        <div key={feature.featureId} className="flex items-start gap-2.5">
                          <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
                          <div>
                            <p className="text-sm font-medium">{feature.title}</p>
                            {feature.description && (
                              <p className="text-xs text-muted-foreground">{feature.description}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                )}

                {/* Topics & Personas */}
                {((product.topics && product.topics.length > 0) || (product.personas && product.personas.length > 0)) && (
                  <Card className="p-5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {product.topics && product.topics.length > 0 && (
                        <div>
                          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                            <Tag className="h-3.5 w-3.5" />
                            Topics
                          </h4>
                          <div className="flex flex-wrap gap-1.5">
                            {product.topics.map((topic: { topicId: string; topicKey: string; name: string }) => (
                              <Badge key={topic.topicId} variant="secondary" className="capitalize text-xs">
                                {topic.name}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      {product.personas && product.personas.length > 0 && (
                        <div>
                          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                            <Users className="h-3.5 w-3.5" />
                            Designed For
                          </h4>
                          <div className="flex flex-wrap gap-1.5">
                            {product.personas.map((persona: { personaId: string; personaKey: string; name: string; description: string | null }) => (
                              <Badge key={persona.personaId} variant="outline" className="capitalize text-xs" title={persona.description || undefined}>
                                {persona.name}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </Card>
                )}
              </TabsContent>

              {/* ─── TAB: FAQ ─── */}
              {product.faqs && product.faqs.length > 0 && (
                <TabsContent value="faq" className="mt-4">
                  <Card className="p-5">
                    <FAQAccordion faqs={product.faqs} />
                  </Card>
                </TabsContent>
              )}

              {/* ─── TAB: LEARNING PATHS ─── */}
              {product.linkedPaths && product.linkedPaths.length > 0 && (
                <TabsContent value="paths" className="mt-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {product.linkedPaths.map((path: { pathId: string; title: string; description: string | null; status: string }) => (
                      <Card
                        key={path.pathId}
                        className="p-4 cursor-pointer hover:border-primary/50 transition-colors hover:shadow-sm"
                        onClick={() => navigate(`/path/${path.pathId}`)}
                      >
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-lg bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center shrink-0">
                            <Route className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate text-sm">{path.title}</p>
                            {path.description && (
                              <p className="text-xs text-muted-foreground line-clamp-1">{path.description}</p>
                            )}
                          </div>
                          <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                        </div>
                      </Card>
                    ))}
                  </div>
                </TabsContent>
              )}
            </Tabs>
          </div>

          {/* ═══════════════════════════════════════════════════════════════
              PILLAR 3: STICKY PROGRESS SIDEBAR (Desktop)
          ═══════════════════════════════════════════════════════════════ */}
          <aside className="hidden lg:block w-72 shrink-0">
            <div className="sticky top-20 space-y-4">
              {/* Progress Card */}
              {isEnrolled && (
                <Card className="p-5">
                  <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-primary" />
                    Your Progress
                  </h3>
                  <div className="flex justify-center mb-4">
                    <ProgressRing progress={progress} size={100} strokeWidth={8} />
                  </div>
                  <div className="space-y-2.5 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground flex items-center gap-1.5">
                        <BookOpen className="h-3.5 w-3.5" />
                        Units completed
                      </span>
                      <span className="font-medium">{stats.completedCount}/{stats.totalUnits}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground flex items-center gap-1.5">
                        <Layers className="h-3.5 w-3.5" />
                        Modules
                      </span>
                      <span className="font-medium">
                        {product.modules?.filter((m: any) => {
                          const units = (m.units || []) as any[];
                          return units.length > 0 && units.every(u => completedUnitIds.has(u.unitId));
                        }).length || 0}/{product.modules?.length || 0}
                      </span>
                    </div>
                    {stats.completedDurationMins > 0 && (
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5" />
                          Time invested
                        </span>
                        <span className="font-medium">{formatDuration(stats.completedDurationMins)}</span>
                      </div>
                    )}
                    {stats.remainingMins > 0 && enrollmentStatus !== "completed" && (
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground flex items-center gap-1.5">
                          <Target className="h-3.5 w-3.5" />
                          Remaining
                        </span>
                        <span className="font-medium">{formatDuration(stats.remainingMins)}</span>
                      </div>
                    )}
                  </div>
                </Card>
              )}

              {/* Up Next Card */}
              {isEnrolled && smartNextUnit && (
                <Card className="p-4 border-primary/30 bg-primary/5">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Zap className="h-3.5 w-3.5 text-primary" />
                    Up Next
                  </h3>
                  <p className="font-medium text-sm mb-1">{smartNextUnit.unit.title}</p>
                  <p className="text-xs text-muted-foreground mb-2">
                    {smartNextUnit.module.title}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
                    <Badge variant="outline" className="text-[10px] capitalize h-5">
                      {smartNextUnit.unit.contentType || "lesson"}
                    </Badge>
                    {smartNextUnit.unit.estimatedDurationMins && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDuration(smartNextUnit.unit.estimatedDurationMins)}
                      </span>
                    )}
                  </div>
                  {smartNextUnit.isResuming && smartNextUnit.progressPercent > 0 && (
                    <div className="mb-3">
                      <ProgressBar value={smartNextUnit.progressPercent} size="sm" showLabel />
                    </div>
                  )}
                  <Button
                    size="sm"
                    className="w-full gap-1.5"
                    onClick={() => navigate(`/learn/units/${smartNextUnit.unit.unitId}?productId=${id}`)}
                  >
                    <Play className="h-3.5 w-3.5" />
                    {smartNextUnit.isResuming ? "Resume" : "Start"}
                  </Button>
                </Card>
              )}

              {/* Milestones Peek */}
              {isEnrolled && product.modules && product.modules.length > 1 && (
                <Card className="p-4">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <Trophy className="h-3.5 w-3.5 text-amber-500" />
                    Milestones
                  </h3>
                  <div className="space-y-2">
                    {product.modules.map((m: any, i: number) => {
                      const units = (m.units || []) as any[];
                      const allDone = units.length > 0 && units.every((u: any) => completedUnitIds.has(u.unitId));
                      return (
                        <div key={m.moduleId} className="flex items-center gap-2.5 text-sm">
                          {allDone ? (
                            <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                          ) : (
                            <div className="h-4 w-4 rounded-full border border-muted-foreground/30 shrink-0" />
                          )}
                          <span className={`truncate text-xs ${allDone ? "text-muted-foreground line-through" : ""}`}>
                            {m.title}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              )}

              {/* Not enrolled: CTA sidebar */}
              {!isEnrolled && (
                <Card className="p-5">
                  <h3 className="font-semibold mb-2">Ready to learn?</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Enroll now and get immediate access to all {totalUnits} units across {product.modules?.length || 0} modules.
                  </p>
                  <div className="space-y-2 text-sm mb-4">
                    {product.estimatedDurationMins && (
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span>{formatDuration(product.estimatedDurationMins)} of content</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <Layers className="h-4 w-4 text-muted-foreground" />
                      <span>{product.modules?.length || 0} structured modules</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Award className="h-4 w-4 text-muted-foreground" />
                      <span>Completion certificate</span>
                    </div>
                  </div>
                  <Button 
                    className="w-full gap-2"
                    onClick={() => enrollMutation.mutate()}
                    disabled={enrollMutation.isPending}
                  >
                    <Zap className="h-4 w-4" />
                    {enrollMutation.isPending ? "Enrolling..." : "Enroll Now"}
                  </Button>
                </Card>
              )}
            </div>
          </aside>
        </div>

        {/* ═══════════════════════════════════════════════════════════════
            PILLAR 4: MOBILE STICKY BOTTOM BAR
        ═══════════════════════════════════════════════════════════════ */}
        {isEnrolled && smartNextUnit && (
          <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 px-4 py-3 shadow-[0_-2px_10px_rgba(0,0,0,0.1)]">
            <div className="flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <ProgressRing progress={progress} size={32} strokeWidth={3} showLabel={false} />
                  <span className="text-xs font-semibold">{Math.round(progress)}%</span>
                  <span className="text-[10px] text-muted-foreground truncate">
                    {smartNextUnit.unit.title}
                  </span>
                </div>
              </div>
              <Button
                size="sm"
                className="gap-1.5 shrink-0"
                onClick={() => navigate(`/learn/units/${smartNextUnit.unit.unitId}?productId=${id}`)}
              >
                <Play className="h-3.5 w-3.5" />
                {smartNextUnit.isResuming ? "Resume" : "Continue"}
              </Button>
            </div>
          </div>
        )}
      </main>

      {/* Course Completion Survey Dialog */}
      {product && id && (
        <CourseCompletionSurvey
          productId={id}
          productTitle={product.title}
          open={showSurvey}
          onOpenChange={setShowSurvey}
        />
      )}
    </div>
  );
}

/* ─── FAQ Accordion sub-component ─── */
function FAQAccordion({ faqs }: { faqs: Array<{ faqId: string; question: string; answer: string }> }) {
  const [openId, setOpenId] = useState<string | null>(null);
  
  return (
    <div className="space-y-2">
      {faqs.map((faq) => (
        <div key={faq.faqId} className="border rounded-lg">
          <button
            className="w-full flex items-center justify-between p-4 text-left hover:bg-muted/50 transition-colors"
            onClick={() => setOpenId(openId === faq.faqId ? null : faq.faqId)}
          >
            <span className="font-medium pr-4 text-sm">{faq.question}</span>
            <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${openId === faq.faqId ? "rotate-180" : ""}`} />
          </button>
          {openId === faq.faqId && (
            <div className="px-4 pb-4 text-sm text-muted-foreground whitespace-pre-wrap">
              {faq.answer}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
