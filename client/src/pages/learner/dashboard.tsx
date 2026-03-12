import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { KPICard } from "@/components/kpi-card";
import { StatusChip } from "@/components/status-chip";
import { ProgressBar } from "@/components/progress-bar";
import { EmptyState } from "@/components/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { TopBar } from "@/components/top-bar";
import { BadgesSection } from "@/components/badges-section";
import { LeaderboardWidget } from "@/components/leaderboard-widget";
import { LearningCalendar } from "@/components/learning-calendar";
import { TimeSpentAnalytics } from "@/components/time-spent-analytics";
import { CertificateShowcase } from "@/components/certificate-showcase";
import { StreakWidget } from "@/components/streak-widget";
import { ActivityHeatmap } from "@/components/activity-heatmap";
import { OnboardingProfile } from "@/components/onboarding-profile";
import { PlatformNpsBanner } from "@/components/platform-nps-banner";
import { WhatsNextWidget } from "@/components/whats-next-widget";
import { WeeklyGoalsWidget } from "@/components/weekly-goals-widget";
import { LearningPathMap } from "@/components/learning-path-map";
import { AssessmentTrendWidget } from "@/components/assessment-trend-widget";
import { NewArrivalsWidget } from "@/components/new-arrivals-widget";
import { Badge } from "@/components/ui/badge";
import type { CMSProductWithProgress } from "@shared/schema";
import { BookOpen, CheckCircle2, Clock, AlertTriangle, ArrowRight, Play, Sparkles, Star, Pencil } from "lucide-react";
import { PageTransition, StaggerContainer, StaggerItem, FadeIn } from "@/components/motion";
import { ProductThumbnail } from "@/components/product-thumbnail";
import { formatDuration } from "@/lib/utils";
import { useState } from "react";

interface DashboardStats {
  totalProducts: number;
  inProgress: number;
  completed: number;
  overdue: number;
}

export default function LearnerDashboard() {
  const [, navigate] = useLocation();
  const [profileDismissed, setProfileDismissed] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);

  const { data: enrolledProducts, isLoading: productsLoading } = useQuery<CMSProductWithProgress[]>({
    queryKey: ["/api/learner/product-enrollments"],
  });

  const { data: learnerProfile } = useQuery<any>({
    queryKey: ["/api/learner/profile"],
  });

  const showOnboarding = !learnerProfile?.completedAt && !profileDismissed;

  interface RecommendedProduct {
    productId: string;
    title: string;
    shortDescription: string | null;
    difficulty: string | null;
    estimatedDurationMins: number | null;
    thumbnailUrl: string | null;
  }

  const { data: recommendedProducts } = useQuery<RecommendedProduct[]>({
    queryKey: ["/api/learner/recommended-products"],
  });

  const stats: DashboardStats = {
    totalProducts: enrolledProducts?.length ?? 0,
    inProgress: enrolledProducts?.filter((p) => p.enrollmentStatus === "in_progress").length ?? 0,
    completed: enrolledProducts?.filter((p) => p.enrollmentStatus === "completed").length ?? 0,
    overdue: enrolledProducts?.filter((p) => p.enrollmentStatus === "overdue").length ?? 0,
  };

  const inProgressProducts = enrolledProducts?.filter((p) => p.enrollmentStatus === "in_progress") || [];
  const notStartedProducts = enrolledProducts?.filter((p) => p.enrollmentStatus === "not_started").slice(0, 3) || [];
  
  const lastAccessedProduct = enrolledProducts
    ?.filter((p) => p.lastAccessedAt)
    .sort((a, b) => new Date(b.lastAccessedAt!).getTime() - new Date(a.lastAccessedAt!).getTime())[0];

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Dashboard" />
      
      <main className="flex-1 overflow-auto p-4 md:p-6">
        <PageTransition className="space-y-8">

        <PlatformNpsBanner />

        {showOnboarding && (
          <OnboardingProfile onComplete={() => setProfileDismissed(true)} />
        )}
        {!showOnboarding && learnerProfile?.completedAt && (
          <>
            {editingProfile && (
              <OnboardingProfile
                isEditing
                externalOpen={editingProfile}
                onOpenChange={setEditingProfile}
                onComplete={() => setEditingProfile(false)}
              />
            )}
            <div className="flex justify-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setEditingProfile(true)}
                className="text-muted-foreground hover:text-foreground"
              >
                <Pencil className="h-3.5 w-3.5 mr-1.5" />
                Edit Learning Preferences
              </Button>
            </div>
          </>
        )}
        {lastAccessedProduct && (
          <FadeIn>
          <Card className="p-6 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border-primary/20" data-testid="continue-learning-card">
            <div className="flex flex-col md:flex-row md:items-center gap-6">
              <div className="flex-1 space-y-3">
                <p className="text-sm font-medium text-primary uppercase tracking-wide">Continue Learning</p>
                <h2 className="text-2xl font-bold text-foreground">{lastAccessedProduct.title}</h2>
                <div className="flex items-center gap-4">
                  <ProgressBar value={lastAccessedProduct.progress} showLabel className="max-w-xs" />
                  <StatusChip status={lastAccessedProduct.enrollmentStatus === "completed" ? "completed" : lastAccessedProduct.enrollmentStatus === "in_progress" ? "in_progress" : "not_started"} size="sm" />
                </div>
                {lastAccessedProduct.moduleCount !== undefined && lastAccessedProduct.moduleCount > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {lastAccessedProduct.completedModules ?? 0}/{lastAccessedProduct.moduleCount} modules · {lastAccessedProduct.completedUnits ?? 0}/{lastAccessedProduct.unitCount ?? 0} units
                  </p>
                )}
              </div>
              <Button 
                size="lg" 
                className="gap-2 shrink-0"
                onClick={() => navigate(`/learn/product/${lastAccessedProduct.productId}`)}
                data-testid="button-resume-learning"
              >
                <Play className="h-5 w-5" />
                Resume
              </Button>
            </div>
          </Card>
          </FadeIn>
        )}

        <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {productsLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <StaggerItem key={i}><Skeleton className="h-32" /></StaggerItem>
            ))
          ) : (
            <>
              <StaggerItem><KPICard
                title="Total Products"
                value={stats.totalProducts}
                icon={BookOpen}
                subtitle="Enrolled products"
              /></StaggerItem>
              <StaggerItem><KPICard
                title="In Progress"
                value={stats.inProgress}
                icon={Clock}
                subtitle={stats.inProgress ? `${stats.inProgress} active` : "None yet"}
              /></StaggerItem>
              <StaggerItem><KPICard
                title="Completed"
                value={stats.completed}
                icon={CheckCircle2}
                subtitle={stats.completed ? `${Math.round((stats.completed / Math.max(stats.totalProducts, 1)) * 100)}% completion rate` : "Get started!"}
              /></StaggerItem>
              <StaggerItem><KPICard
                title="Overdue"
                value={stats.overdue}
                icon={AlertTriangle}
                subtitle={stats.overdue ? "Needs attention" : "All caught up!"}
              /></StaggerItem>
            </>
          )}
        </StaggerContainer>

        {/* Smart What's Next — context-aware nudges */}
        <FadeIn>
          <WhatsNextWidget />
        </FadeIn>

        {/* New Arrivals — recently published content */}
        <FadeIn>
          <NewArrivalsWidget />
        </FadeIn>

        <section>
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="text-xl font-semibold text-foreground">In Progress</h2>
            <Button 
              variant="ghost" 
              className="gap-1"
              onClick={() => navigate("/my-learning")}
              data-testid="button-view-all-products"
            >
              View All
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>

          {productsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-80" />
              ))}
            </div>
          ) : inProgressProducts.length === 0 ? (
            <EmptyState
              variant="courses"
              title="No products in progress"
              description="Start a new product from your enrolled products or browse the catalog."
              actionLabel="Browse Catalog"
              onAction={() => navigate("/catalog")}
            />
          ) : (
            <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {inProgressProducts.slice(0, 3).map((product) => (
                <StaggerItem key={product.productId}>
                <Card
                  className="overflow-hidden hover-elevate cursor-pointer group transition-shadow hover:shadow-lg"
                  onClick={() => navigate(`/learn/product/${product.productId}`)}
                  data-testid={`product-card-${product.productId}`}
                >
                  <div className="relative">
                    <ProductThumbnail title={product.title} thumbnailUrl={product.thumbnailUrl} />
                    <div className="absolute top-2 right-2">
                      <Badge variant="secondary" className="capitalize">
                        {product.difficulty || "All Levels"}
                      </Badge>
                    </div>
                  </div>
                  <div className="p-4 space-y-3">
                    <h3 className="font-medium line-clamp-2 group-hover:text-primary transition-colors">
                      {product.title}
                    </h3>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {product.shortDescription || "No description available"}
                    </p>
                    <ProgressBar value={product.progress} showLabel />
                    {product.moduleCount !== undefined && product.moduleCount > 0 && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{product.moduleCount} module{product.moduleCount !== 1 ? 's' : ''}</span>
                        <span>·</span>
                        <span>{product.completedUnits ?? 0}/{product.unitCount ?? 0} units completed</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                      {product.estimatedDurationMins && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {formatDuration(product.estimatedDurationMins)}
                        </span>
                      )}
                      <StatusChip status="in_progress" size="sm" />
                    </div>
                  </div>
                </Card>
                </StaggerItem>
              ))}
            </StaggerContainer>
          )}
        </section>

        {notStartedProducts.length > 0 && (
          <section>
            <h2 className="text-xl font-semibold text-foreground mb-4">Not Started</h2>
            <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {notStartedProducts.map((product) => (
                <StaggerItem key={product.productId}>
                <Card
                  className="overflow-hidden hover-elevate cursor-pointer group transition-shadow hover:shadow-lg"
                  onClick={() => navigate(`/learn/product/${product.productId}`)}
                  data-testid={`product-card-${product.productId}`}
                >
                  <div className="relative">
                    <ProductThumbnail title={product.title} thumbnailUrl={product.thumbnailUrl} />
                    <div className="absolute top-2 right-2">
                      <Badge variant="secondary" className="capitalize">
                        {product.difficulty || "All Levels"}
                      </Badge>
                    </div>
                  </div>
                  <div className="p-4 space-y-3">
                    <h3 className="font-medium line-clamp-2 group-hover:text-primary transition-colors">
                      {product.title}
                    </h3>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {product.shortDescription || "No description available"}
                    </p>
                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                      {product.estimatedDurationMins && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {formatDuration(product.estimatedDurationMins)}
                        </span>
                      )}
                      <StatusChip status="not_started" size="sm" />
                    </div>
                  </div>
                </Card>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </section>
        )}

        {recommendedProducts && recommendedProducts.length > 0 && (
          <section>
            <div className="flex items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-2">
                <Star className="h-5 w-5 text-amber-500" />
                <h2 className="text-xl font-semibold text-foreground">Recommended for You</h2>
              </div>
              <Button
                variant="ghost"
                className="gap-1"
                onClick={() => navigate("/catalog")}
              >
                View All
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
            <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {recommendedProducts.map((product) => (
                <StaggerItem key={product.productId}>
                <Card
                  className="overflow-hidden hover-elevate cursor-pointer group transition-shadow hover:shadow-lg"
                  onClick={() => navigate(`/learn/product/${product.productId}`)}
                  data-testid={`recommended-product-${product.productId}`}
                >
                  <div className="relative">
                    <ProductThumbnail title={product.title} thumbnailUrl={product.thumbnailUrl} />
                    <div className="absolute top-2 right-2">
                      <Badge variant="secondary" className="capitalize">
                        {product.difficulty || "All Levels"}
                      </Badge>
                    </div>
                  </div>
                  <div className="p-4 space-y-2">
                    <h3 className="font-medium line-clamp-2 group-hover:text-primary transition-colors">
                      {product.title}
                    </h3>
                    {product.shortDescription && (
                      <p className="text-sm text-muted-foreground line-clamp-2">{product.shortDescription}</p>
                    )}
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      {product.estimatedDurationMins && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDuration(product.estimatedDurationMins)}
                        </span>
                      )}
                    </div>
                  </div>
                </Card>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </section>
        )}

        {/* Journey Insights Row: Weekly Goals + Assessment Trend + Learning Path Map */}
        <section>
          <h2 className="text-xl font-semibold text-foreground mb-4">Your Journey</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <WeeklyGoalsWidget />
            <AssessmentTrendWidget />
            <LearningPathMap />
          </div>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground mb-4">Your Learning Stats</h2>
          <ActivityHeatmap />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
            <StreakWidget />
            <TimeSpentAnalytics />
            <BadgesSection />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
            <CertificateShowcase />
          </div>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground mb-4">Stay on Track</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <LearningCalendar />
            <LeaderboardWidget />
          </div>
        </section>
        </PageTransition>
      </main>
    </div>
  );
}
