import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ProgressBar } from "@/components/progress-bar";
import { StatusChip } from "@/components/status-chip";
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
  Brain
} from "lucide-react";
import { useState, useMemo } from "react";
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

  const { data: product, isLoading } = useQuery<EnrichedProduct>({
    queryKey: ["/api/learner/cms-products", id],
  });

  const { data: enrollments } = useQuery<CMSProductWithProgress[]>({
    queryKey: ["/api/learner/product-enrollments"],
  });

  const { data: unitProgressData } = useQuery<UnitProgressItem[]>({
    queryKey: ["/api/learner/unit-progress"],
  });

  const enrollment = enrollments?.find(e => e.productId === id);
  const isEnrolled = !!enrollment;

  // Build a set of completed unit IDs for quick lookup
  const completedUnitIds = useMemo(() => {
    const s = new Set<string>();
    unitProgressData?.forEach(p => {
      if (p.status === "completed") s.add(p.unitId);
    });
    return s;
  }, [unitProgressData]);

  // Build a map of unit progress for richer display
  const unitProgressMap = useMemo(() => {
    const m = new Map<string, UnitProgressItem>();
    unitProgressData?.forEach(p => m.set(p.unitId, p));
    return m;
  }, [unitProgressData]);

  const enrollMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/learner/product-enrollments", { productId: id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/learner/product-enrollments"] });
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

  if (isLoading) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="Loading..." />
        <main className="flex-1 overflow-auto p-6 stagger-in">
          <div className="h-64 w-full mb-6 skeleton-shimmer rounded-lg" />
          <div className="h-40 w-full skeleton-shimmer rounded-lg" />
        </main>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="Product Not Found" />
        <main className="flex-1 overflow-auto p-6">
          <div className="flex flex-col items-center justify-center py-16">
            <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
              <BookOpen className="h-10 w-10 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-1">Product not found</h3>
            <p className="text-muted-foreground text-center mb-4">
              This content may no longer be available.
            </p>
            <Button onClick={() => navigate("/catalog")} data-testid="button-back-catalog">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Catalog
            </Button>
          </div>
        </main>
      </div>
    );
  }

  const getUnitIcon = (contentType?: string | null) => {
    switch (contentType) {
      case "video":
        return Video;
      case "document":
        return FileText;
      default:
        return BookOpen;
    }
  };

  const totalUnits = product.modules?.reduce((acc, m: any) => acc + (m.units?.length || 0), 0) || 0;

  return (
    <div className="flex flex-col h-full">
      <TopBar title={product.title} />

      <main className="flex-1 overflow-auto p-6 space-y-6">
        <Button 
          variant="ghost" 
          onClick={() => navigate(isEnrolled ? "/my-learning" : "/catalog")}
          className="mb-4"
          data-testid="button-back"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          {isEnrolled ? "Back to My Learning" : "Back to Catalog"}
        </Button>

        <Card className="p-6 bg-gradient-to-br from-primary/5 to-transparent">
          <div className="flex flex-col md:flex-row md:items-start gap-6">
            <div className="h-24 w-24 rounded-xl overflow-hidden shrink-0">
              <ProductThumbnail title={product.title} className="h-24 w-24" iconSize="md" />
            </div>
            
            <div className="flex-1 space-y-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-2">
                  <h1 className="text-2xl font-bold">{product.title}</h1>
                  {product.difficulty && (
                    <Badge variant="secondary" className="capitalize">
                      {product.difficulty}
                    </Badge>
                  )}
                </div>
                
                {(product.shortDescription || product.longDescription) && (
                  <p className="text-muted-foreground max-w-3xl">
                    {product.shortDescription || product.longDescription}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-sm">
                {product.estimatedDurationMins && (
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    {formatDuration(product.estimatedDurationMins)}
                  </span>
                )}
                <span className="flex items-center gap-1 text-muted-foreground">
                  <Layers className="h-4 w-4" />
                  {product.modules?.length || 0} modules
                </span>
                <span className="flex items-center gap-1 text-muted-foreground">
                  <BookOpen className="h-4 w-4" />
                  {totalUnits} units
                </span>
              </div>

              {isEnrolled ? (
                <div className="space-y-3 pt-2">
                  <div className="flex items-center gap-3">
                    <StatusChip 
                      status={enrollment.enrollmentStatus === "completed" ? "completed" : enrollment.enrollmentStatus === "in_progress" ? "in_progress" : "not_started"} 
                    />
                    {enrollment.enrollmentStatus === "completed" && (
                      <Badge variant="outline" className="gap-1 text-green-600 border-green-300">
                        <Award className="h-3 w-3" />
                        Completed
                      </Badge>
                    )}
                    {enrollment.enrollmentStatus === "completed" && (
                      <Button variant="outline" size="sm" onClick={() => setShowSurvey(true)} className="text-xs">
                        Share Feedback
                      </Button>
                    )}
                  </div>
                  <div className="max-w-md">
                    <ProgressBar value={enrollment.progress} showLabel />
                    {enrollment.moduleCount !== undefined && enrollment.moduleCount > 0 && (
                      <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Layers className="h-3 w-3" />
                          {enrollment.completedModules ?? 0}/{enrollment.moduleCount} modules
                        </span>
                        <span>·</span>
                        <span className="flex items-center gap-1">
                          <BookOpen className="h-3 w-3" />
                          {enrollment.completedUnits ?? 0}/{enrollment.unitCount ?? 0} units
                        </span>
                      </div>
                    )}
                  </div>
                  <Button 
                    size="lg" 
                    className="gap-2"
                    onClick={() => {
                      const firstModule = product.modules?.[0];
                      const firstUnit = firstModule?.units?.[0];
                      if (firstUnit) {
                        navigate(`/learn/units/${firstUnit.unitId}?productId=${id}`);
                      }
                    }}
                    data-testid="button-continue-learning"
                  >
                    <Play className="h-5 w-5" />
                    {enrollment.enrollmentStatus === "not_started" ? "Start Learning" : "Continue Learning"}
                  </Button>
                  {enrollment.enrollmentStatus === "not_started" && (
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
                  className="gap-2"
                  onClick={() => enrollMutation.mutate()}
                  disabled={enrollMutation.isPending}
                  data-testid="button-enroll"
                >
                  {enrollMutation.isPending ? "Enrolling..." : "Enroll Now"}
                </Button>
              )}
            </div>
          </div>
        </Card>

        {product.longDescription && product.shortDescription && (
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">About This Product</h2>
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <p className="text-muted-foreground whitespace-pre-wrap">
                {product.longDescription}
              </p>
            </div>
          </Card>
        )}

        {product.modules && product.modules.length > 0 && (
          <div className="space-y-8">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <Layers className="h-5 w-5" />
              Course Content
            </h2>
            
            {product.modules.map((module: any, moduleIndex: number) => (
              <div key={module.moduleId} className="space-y-4">
                <Card className="p-5 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent">
                  <div className="flex items-center gap-4">
                    {(() => {
                      const moduleUnits: string[] = (module.units || []).map((u: any) => u.unitId);
                      const completedInModule = moduleUnits.filter(uid => completedUnitIds.has(uid)).length;
                      const moduleComplete = moduleUnits.length > 0 && completedInModule === moduleUnits.length;
                      return moduleComplete ? (
                        <div className="h-12 w-12 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                          <CheckCircle2 className="h-6 w-6 text-green-500" />
                        </div>
                      ) : (
                        <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-lg font-bold text-primary">
                          {moduleIndex + 1}
                        </div>
                      );
                    })()}
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-semibold">{module.title}</h3>
                      {module.shortDescription && (
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {module.shortDescription}
                        </p>
                      )}
                      {/* Module-level progress bar */}
                      {isEnrolled && module.units && module.units.length > 0 && (() => {
                        const moduleUnits: string[] = module.units.map((u: any) => u.unitId);
                        const completedInModule = moduleUnits.filter(uid => completedUnitIds.has(uid)).length;
                        const modulePercent = moduleUnits.length > 0 ? Math.round((completedInModule / moduleUnits.length) * 100) : 0;
                        return (
                          <div className="flex items-center gap-3 mt-2">
                            <ProgressBar value={modulePercent} className="max-w-xs" size="sm" />
                            <span className="text-xs text-muted-foreground whitespace-nowrap">
                              {completedInModule}/{moduleUnits.length} units
                            </span>
                          </div>
                        );
                      })()}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {module.difficulty && (
                        <Badge variant="outline" className="capitalize">
                          {module.difficulty}
                        </Badge>
                      )}
                      <Badge variant="secondary">
                        {module.units?.length || 0} unit{(module.units?.length || 0) !== 1 ? 's' : ''}
                      </Badge>
                    </div>
                  </div>
                </Card>

                {module.units && module.units.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pl-4">
                    {module.units.map((unit: any, unitIndex: number) => {
                      const UnitIcon = getUnitIcon(unit.contentType);
                      const canAccess = isEnrolled;
                      const unitDone = completedUnitIds.has(unit.unitId);
                      const unitProg = unitProgressMap.get(unit.unitId);
                      const unitInProgress = unitProg && unitProg.status === "in_progress";
                      
                      return (
                        <Card
                          key={unit.unitId}
                          className={`group ${canAccess ? 'hover-elevate cursor-pointer' : 'opacity-75'} ${unitDone ? 'border-green-300 dark:border-green-800' : ''}`}
                          onClick={() => canAccess && navigate(`/learn/units/${unit.unitId}?productId=${id}`)}
                          data-testid={`unit-card-${unit.unitId}`}
                        >
                          <div className="relative h-24 bg-gradient-to-br from-muted/80 to-muted/30 flex items-center justify-center">
                            <div className="h-14 w-14 rounded-xl bg-background/80 flex items-center justify-center shadow-sm">
                              <UnitIcon className="h-7 w-7 text-primary" />
                            </div>
                            {!canAccess && (
                              <div className="absolute top-2 right-2">
                                <Lock className="h-4 w-4 text-muted-foreground" />
                              </div>
                            )}
                            {unitDone && (
                              <div className="absolute top-2 right-2">
                                <CheckCircle2 className="h-5 w-5 text-green-500" />
                              </div>
                            )}
                            <div className="absolute bottom-2 left-2 flex items-center gap-1">
                              <Badge variant="secondary" className="text-xs capitalize">
                                {unit.contentType || 'lesson'}
                              </Badge>
                              {unit.difficulty && (
                                <Badge variant="outline" className="text-xs capitalize">
                                  {unit.difficulty}
                                </Badge>
                              )}
                            </div>
                          </div>
                          <div className="p-4 space-y-2">
                            <h4 className="font-medium line-clamp-2 group-hover:text-primary transition-colors">
                              {unit.title}
                            </h4>
                            {unit.description && (
                              <p className="text-xs text-muted-foreground line-clamp-2">
                                {unit.description}
                              </p>
                            )}
                            {/* Unit-level block progress bar for in-progress units */}
                            {unitInProgress && !unitDone && unitProg.progressPercent > 0 && (
                              <div className="pt-1">
                                <ProgressBar value={unitProg.progressPercent} size="sm" />
                                <p className="text-[10px] text-muted-foreground mt-0.5">
                                  {unitProg.progressPercent}% of content blocks completed
                                </p>
                              </div>
                            )}
                            <div className="flex items-center justify-between pt-1">
                              <div className="flex items-center gap-2">
                                {unit.estimatedDurationMins ? (
                                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    {formatDuration(unit.estimatedDurationMins)}
                                  </span>
                                ) : (
                                  <span />
                                )}
                                {unitDone && (
                                  <Badge variant="outline" className="text-xs text-green-600 border-green-300">
                                    Done
                                  </Badge>
                                )}
                                {unitInProgress && !unitDone && (
                                  <Badge variant="outline" className="text-xs text-blue-600 border-blue-300">
                                    {unitProg.progressPercent}%
                                  </Badge>
                                )}
                              </div>
                              {canAccess && (
                                <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                              )}
                            </div>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground pl-4">
                    No units in this module yet.
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {(!product.modules || product.modules.length === 0) && (
          <Card className="p-6">
            <div className="flex flex-col items-center justify-center py-12 bg-muted/30 rounded-lg">
              <Layers className="h-10 w-10 text-muted-foreground mb-4" />
              <h3 className="font-medium mb-1">No content modules yet</h3>
              <p className="text-sm text-muted-foreground">
                This product is still being developed.
              </p>
            </div>
          </Card>
        )}

        {/* Linked Learning Paths */}
        {product.linkedPaths && product.linkedPaths.length > 0 && (
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Route className="h-5 w-5 text-primary" />
              Learning Paths
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {product.linkedPaths.map((path) => (
                <Card
                  key={path.pathId}
                  className="p-4 cursor-pointer hover:border-primary/50 transition-colors"
                  onClick={() => navigate(`/path/${path.pathId}`)}
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center shrink-0">
                      <Route className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{path.title}</p>
                      {path.description && (
                        <p className="text-xs text-muted-foreground line-clamp-1">{path.description}</p>
                      )}
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                  </div>
                </Card>
              ))}
            </div>
          </Card>
        )}

        {/* Topics & Personas */}
        {((product.topics && product.topics.length > 0) || (product.personas && product.personas.length > 0)) && (
          <Card className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {product.topics && product.topics.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
                    <Tag className="h-4 w-4" />
                    Topics
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {product.topics.map((topic) => (
                      <Badge key={topic.topicId} variant="secondary" className="capitalize">
                        {topic.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              {product.personas && product.personas.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Designed For
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {product.personas.map((persona) => (
                      <Badge key={persona.personaId} variant="outline" className="capitalize" title={persona.description || undefined}>
                        {persona.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Card>
        )}

        {/* Features */}
        {product.features && product.features.length > 0 && (
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-amber-500" />
              Key Features
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {product.features.map((feature) => (
                <div key={feature.featureId} className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium">{feature.title}</p>
                    {feature.description && (
                      <p className="text-sm text-muted-foreground">{feature.description}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* FAQs */}
        {product.faqs && product.faqs.length > 0 && (
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-blue-500" />
              Frequently Asked Questions
            </h2>
            <FAQAccordion faqs={product.faqs} />
          </Card>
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
            <span className="font-medium pr-4">{faq.question}</span>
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
