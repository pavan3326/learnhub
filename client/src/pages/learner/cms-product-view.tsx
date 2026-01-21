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
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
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
  Award
} from "lucide-react";
import type { CMSProductWithFullContent, CMSProductWithProgress } from "@shared/schema";

export default function CMSProductView() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: product, isLoading } = useQuery<CMSProductWithFullContent>({
    queryKey: ["/api/learner/cms-products", id],
  });

  const { data: enrollments } = useQuery<CMSProductWithProgress[]>({
    queryKey: ["/api/learner/product-enrollments"],
  });

  const enrollment = enrollments?.find(e => e.productId === id);
  const isEnrolled = !!enrollment;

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

  const formatDuration = (minutes?: number | null) => {
    if (!minutes) return null;
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours} hours`;
  };

  if (isLoading) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="Loading..." />
        <main className="flex-1 overflow-auto p-6">
          <Skeleton className="h-64 w-full mb-6" />
          <Skeleton className="h-40 w-full" />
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
            <div className="h-24 w-24 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <Sparkles className="h-12 w-12 text-primary" />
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
                  </div>
                  <div className="max-w-md">
                    <ProgressBar value={enrollment.progress} showLabel />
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
          <Card className="p-6">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <Layers className="h-5 w-5" />
              Course Content
            </h2>
            
            <Accordion type="multiple" className="space-y-3" defaultValue={[product.modules[0]?.moduleId]}>
              {product.modules.map((module: any, moduleIndex: number) => (
                <AccordionItem
                  key={module.moduleId}
                  value={module.moduleId}
                  className="border rounded-lg px-4"
                >
                  <AccordionTrigger className="hover:no-underline py-4">
                    <div className="flex items-center gap-4 flex-1 text-left">
                      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-medium text-primary">
                        {moduleIndex + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium">{module.title}</h3>
                        {module.shortDescription && (
                          <p className="text-sm text-muted-foreground truncate">
                            {module.shortDescription}
                          </p>
                        )}
                      </div>
                      {module.units && (
                        <Badge variant="secondary" className="ml-2 shrink-0">
                          {module.units.length} unit{module.units.length !== 1 ? 's' : ''}
                        </Badge>
                      )}
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pb-4">
                    {module.units && module.units.length > 0 ? (
                      <ul className="space-y-2 ml-14">
                        {module.units.map((unit: any, unitIndex: number) => {
                          const UnitIcon = getUnitIcon(unit.contentType);
                          return (
                            <li
                              key={unit.unitId}
                              className={`flex items-center gap-3 p-3 rounded-lg ${isEnrolled ? 'hover-elevate cursor-pointer' : ''} bg-muted/30`}
                              onClick={() => isEnrolled && navigate(`/learn/units/${unit.unitId}?productId=${id}`)}
                              data-testid={`unit-item-${unit.unitId}`}
                            >
                              <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                                <UnitIcon className="h-4 w-4 text-muted-foreground" />
                              </div>
                              <span className="flex-1 font-medium">{unit.title}</span>
                              <div className="flex items-center gap-2">
                                {unit.estimatedDurationMins && (
                                  <span className="text-xs text-muted-foreground">
                                    {formatDuration(unit.estimatedDurationMins)}
                                  </span>
                                )}
                                {unit.contentType && (
                                  <Badge variant="outline" className="capitalize text-xs">
                                    {unit.contentType}
                                  </Badge>
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p className="text-sm text-muted-foreground ml-14">
                        No units in this module yet.
                      </p>
                    )}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Card>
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
      </main>
    </div>
  );
}
