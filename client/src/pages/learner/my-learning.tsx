import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { TopBar } from "@/components/top-bar";
import { DataTable } from "@/components/data-table";
import { StatusChip } from "@/components/status-chip";
import { ProgressBar } from "@/components/progress-bar";
import { ProgressRing } from "@/components/progress-ring";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { CMSProductWithProgress, ProductEnrollmentStatus } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";
import { LayoutGrid, List, ArrowRight, Clock, Sparkles, Route, BookOpen, CheckCircle2, GraduationCap } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { ProductThumbnail } from "@/components/product-thumbnail";
import { PageTransition, StaggerContainer, StaggerItem } from "@/components/motion";
import { formatDuration } from "@/lib/utils";
import { useMemo, useState } from "react";

type FilterTab = "all" | ProductEnrollmentStatus;
type ContentSection = "courses" | "paths";

interface PathProgressItem {
  progressId: string;
  pathId: string;
  status: string;
  unitsCompleted: number;
  totalUnits: number;
  progressPercent: number;
  startedAt: string | null;
  completedAt: string | null;
  lastAccessedAt: string | null;
}

interface CMSPathListing {
  pathId: string;
  pathKey: string;
  title: string;
  description: string | null;
  difficulty: string | null;
  estimatedDurationMins: number | null;
  unitCount?: number;
}

export default function MyLearning() {
  const [, navigate] = useLocation();
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [section, setSection] = useState<ContentSection>("courses");

  const { data: products, isLoading } = useQuery<CMSProductWithProgress[]>({
    queryKey: ["/api/learner/product-enrollments"],
  });

  const { data: pathProgressList } = useQuery<PathProgressItem[]>({
    queryKey: ["/api/learner/path-progress"],
  });

  const { data: allPaths } = useQuery<CMSPathListing[]>({
    queryKey: ["/api/learner/cms-paths"],
  });

  // Merge path progress with path metadata
  const pathsWithProgress = useMemo(() => {
    if (!pathProgressList || !allPaths) return [];
    const pathMap = new Map(allPaths.map(p => [p.pathId, p]));
    return pathProgressList
      .filter(pp => pathMap.has(pp.pathId))
      .map(pp => ({
        ...pp,
        path: pathMap.get(pp.pathId)!,
      }));
  }, [pathProgressList, allPaths]);

  const filteredProducts = products?.filter((p) => {
    if (activeTab === "all") return true;
    return p.enrollmentStatus === activeTab;
  }) || [];

  const filteredPaths = pathsWithProgress.filter((pp) => {
    if (activeTab === "all") return true;
    if (activeTab === "completed") return pp.status === "completed";
    if (activeTab === "in_progress") return pp.status === "in_progress";
    if (activeTab === "not_started") return pp.status === "not_started";
    return true;
  });

  const formatDuration = (minutes?: number | null) => {
    if (!minutes) return null;
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  const columns = [
    {
      key: "title",
      header: "Product",
      sortable: true,
      render: (product: CMSProductWithProgress) => (
        <div className="flex flex-col gap-1 min-w-0 max-w-[200px]">
          <span className="font-medium text-foreground truncate">{product.title}</span>
          {product.difficulty && (
            <span className="text-xs text-muted-foreground truncate capitalize">{product.difficulty}</span>
          )}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (product: CMSProductWithProgress) => (
        <StatusChip 
          status={product.enrollmentStatus === "completed" ? "completed" : product.enrollmentStatus === "in_progress" ? "in_progress" : "not_started"} 
          size="sm" 
        />
      ),
    },
    {
      key: "progress",
      header: "Progress",
      sortable: true,
      render: (product: CMSProductWithProgress) => (
        <div className="w-24 sm:w-32">
          <ProgressBar value={product.progress} showLabel size="sm" />
        </div>
      ),
    },
    {
      key: "duration",
      header: "Duration",
      render: (product: CMSProductWithProgress) =>
        product.estimatedDurationMins ? (
          <span className="text-sm text-muted-foreground whitespace-nowrap flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {formatDuration(product.estimatedDurationMins)}
          </span>
        ) : (
          <span className="text-sm text-muted-foreground whitespace-nowrap">-</span>
        ),
    },
    {
      key: "lastAccessedAt",
      header: "Last Accessed",
      sortable: true,
      render: (product: CMSProductWithProgress) =>
        product.lastAccessedAt ? (
          <span className="text-sm text-muted-foreground whitespace-nowrap">
            {formatDistanceToNow(new Date(product.lastAccessedAt), { addSuffix: true })}
          </span>
        ) : (
          <span className="text-sm text-muted-foreground whitespace-nowrap">Never</span>
        ),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (product: CMSProductWithProgress) => (
        <Button
          size="sm"
          variant="ghost"
          className="gap-1"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/learn/product/${product.productId}`);
          }}
          data-testid={`button-continue-${product.productId}`}
        >
          {product.enrollmentStatus === "not_started" ? "Start" : "Continue"}
          <ArrowRight className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  const statusCounts = {
    all: products?.length ?? 0,
    in_progress: products?.filter((p) => p.enrollmentStatus === "in_progress").length ?? 0,
    not_started: products?.filter((p) => p.enrollmentStatus === "not_started").length ?? 0,
    completed: products?.filter((p) => p.enrollmentStatus === "completed").length ?? 0,
    overdue: products?.filter((p) => p.enrollmentStatus === "overdue").length ?? 0,
  };

  const pathStatusCounts = {
    all: pathsWithProgress.length,
    in_progress: pathsWithProgress.filter(p => p.status === "in_progress").length,
    not_started: pathsWithProgress.filter(p => p.status === "not_started").length,
    completed: pathsWithProgress.filter(p => p.status === "completed").length,
  };

  const activeCounts = section === "courses" ? statusCounts : pathStatusCounts;

  return (
    <div className="flex flex-col h-full">
      <TopBar title="My Learning" />

      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
        <PageTransition>
        {/* Section toggle: Courses vs Paths */}
        <div className="flex items-center gap-2 mb-2">
          <Button
            variant={section === "courses" ? "default" : "outline"}
            size="sm"
            className="gap-1.5"
            onClick={() => { setSection("courses"); setActiveTab("all"); }}
          >
            <BookOpen className="h-4 w-4" /> Courses
            {(products?.length ?? 0) > 0 && (
              <Badge variant="secondary" className="ml-1 h-5 text-xs">{products?.length}</Badge>
            )}
          </Button>
          <Button
            variant={section === "paths" ? "default" : "outline"}
            size="sm"
            className="gap-1.5"
            onClick={() => { setSection("paths"); setActiveTab("all"); }}
          >
            <Route className="h-4 w-4" /> Learning Paths
            {pathsWithProgress.length > 0 && (
              <Badge variant="secondary" className="ml-1 h-5 text-xs">{pathsWithProgress.length}</Badge>
            )}
          </Button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as FilterTab)}>
            <TabsList>
              <TabsTrigger value="all" data-testid="tab-all">
                All ({activeCounts.all})
              </TabsTrigger>
              <TabsTrigger value="in_progress" data-testid="tab-in-progress">
                In Progress ({activeCounts.in_progress})
              </TabsTrigger>
              <TabsTrigger value="not_started" data-testid="tab-not-started">
                Not Started ({activeCounts.not_started})
              </TabsTrigger>
              <TabsTrigger value="completed" data-testid="tab-completed">
                Completed ({activeCounts.completed})
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex items-center gap-2">
            <Button
              variant={viewMode === "grid" ? "secondary" : "ghost"}
              size="icon"
              onClick={() => setViewMode("grid")}
              data-testid="button-view-grid"
              aria-label="Grid view"
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
            <Button
              variant={viewMode === "list" ? "secondary" : "ghost"}
              size="icon"
              onClick={() => setViewMode("list")}
              data-testid="button-view-list"
              aria-label="List view"
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {section === "courses" ? (
        /* ── COURSES SECTION ── */
        viewMode === "grid" ? (
          filteredProducts.length === 0 ? (
            <EmptyState
              variant="courses"
              title={activeTab === "all" ? "No enrolled products" : `No ${activeTab.replace('_', ' ')} products`}
              description={activeTab === "all" ? "Your enrolled courses will show up here. Start by exploring the catalog!" : "No products match this filter. Try a different tab."}
              suggestions={activeTab === "all" ? [
                { icon: GraduationCap, label: "Browse Catalog", description: "Find courses to enroll in", onClick: () => navigate("/catalog") },
                { icon: Route, label: "Learning Paths", description: "Follow a structured path", onClick: () => navigate("/paths") },
              ] : undefined}
            />
          ) : (
          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => (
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
                    <StatusChip 
                      status={product.enrollmentStatus === "completed" ? "completed" : product.enrollmentStatus === "in_progress" ? "in_progress" : "not_started"} 
                      size="sm" 
                    />
                  </div>
                </div>
              </Card>
              </StaggerItem>
            ))}
          </StaggerContainer>
          )
        ) : (
          <DataTable
            data={filteredProducts.map(p => ({ ...p, id: p.productId }))}
            columns={columns as any}
            isLoading={isLoading}
            onRowClick={(product: any) => navigate(`/learn/product/${product.productId}`)}
            emptyMessage="No products found"
            testIdPrefix="products-table"
          />
        )
        ) : (
        /* ── PATHS SECTION ── */
        filteredPaths.length === 0 ? (
          <EmptyState
            variant="courses"
            title={activeTab === "all" ? "No learning paths started" : `No ${activeTab.replace('_', ' ')} paths`}
            description={activeTab === "all" ? "Learning paths guide you through a structured series of courses." : "No paths match this filter. Try a different tab."}
            suggestions={activeTab === "all" ? [
              { icon: Route, label: "Browse Paths", description: "Explore all learning paths", onClick: () => navigate("/paths") },
              { icon: GraduationCap, label: "Browse Catalog", description: "Or start with individual courses", onClick: () => navigate("/catalog") },
            ] : undefined}
          />
        ) : (
          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPaths.map((pp) => (
              <StaggerItem key={pp.pathId}>
                <Card
                  className="overflow-hidden hover-elevate cursor-pointer group transition-shadow hover:shadow-lg"
                  onClick={() => navigate(`/path/${pp.pathId}`)}
                  data-testid={`path-card-${pp.pathId}`}
                >
                  {/* Gradient visual header */}
                  <div className="relative h-32 bg-gradient-to-br from-primary/20 via-primary/10 to-accent/20 flex items-center justify-center">
                    <Route className="h-12 w-12 text-primary/40" />
                    <div className="absolute top-2 right-2">
                      {pp.path.difficulty && (
                        <Badge variant="secondary" className="capitalize">
                          {pp.path.difficulty}
                        </Badge>
                      )}
                    </div>
                    {pp.status === "completed" && (
                      <div className="absolute top-2 left-2">
                        <Badge className="bg-green-500 text-white gap-1">
                          <CheckCircle2 className="h-3 w-3" /> Complete
                        </Badge>
                      </div>
                    )}
                  </div>
                  <div className="p-4 space-y-3">
                    <h3 className="font-medium line-clamp-2 group-hover:text-primary transition-colors">
                      {pp.path.title}
                    </h3>
                    {pp.path.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2">{pp.path.description}</p>
                    )}
                    <ProgressBar value={pp.progressPercent} showLabel />
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{pp.unitsCompleted}/{pp.totalUnits} units</span>
                      {pp.path.estimatedDurationMins && (
                        <>
                          <span>·</span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDuration(pp.path.estimatedDurationMins)}
                          </span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      {pp.lastAccessedAt && (
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(pp.lastAccessedAt), { addSuffix: true })}
                        </span>
                      )}
                      <StatusChip
                        status={pp.status === "completed" ? "completed" : pp.status === "in_progress" ? "in_progress" : "not_started"}
                        size="sm"
                      />
                    </div>
                  </div>
                </Card>
              </StaggerItem>
            ))}
          </StaggerContainer>
        )
        )}
        </PageTransition>
      </main>
    </div>
  );
}
