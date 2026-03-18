import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { TopBar } from "@/components/top-bar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  Route,
  Clock,
  BookOpen,
  ArrowRight,
  Layers,
  Target,
  CheckCircle,
  Play,
  TrendingUp,
  Award,
  Filter,
  X,
  ArrowUpDown,
} from "lucide-react";
import { ProgressBar } from "@/components/progress-bar";
import { StatusChip } from "@/components/status-chip";
import { PageTransition, StaggerContainer, StaggerItem } from "@/components/motion";
import { PathSubscribeButton } from "@/components/path-subscribe-button";
import { WishlistButton } from "@/components/wishlist-button";
import { EmptyState } from "@/components/empty-state";
import { useState, useMemo } from "react";
import { formatDuration } from "@/lib/utils";

interface CMSLearningPath {
  pathId: string;
  pathKey: string;
  title: string;
  description: string | null;
  objective: string | null;
  difficulty: string | null;
  estimatedDurationMins: number | null;
  status: string;
  unitCount?: number;
}

interface PathProgress {
  pathId: string;
  completedUnits: number;
  totalUnits: number;
  percentComplete: number;
}

export default function LearnerPaths() {
  const [, navigate] = useLocation();
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("default");

  const { data: paths, isLoading } = useQuery<CMSLearningPath[]>({
    queryKey: ["/api/learner/cms-paths"],
  });

  const { data: pathProgress } = useQuery<PathProgress[]>({
    queryKey: ["/api/learner/path-progress"],
  });

  const progressMap = useMemo(() => {
    const map = new Map<string, PathProgress>();
    (pathProgress || []).forEach((p) => map.set(p.pathId, p));
    return map;
  }, [pathProgress]);

  const filteredPaths = useMemo(() => {
    let result = (paths || []).filter((path) => {
      const matchesSearch =
        !search ||
        path.title.toLowerCase().includes(search.toLowerCase()) ||
        path.description?.toLowerCase().includes(search.toLowerCase());
      const matchesDifficulty =
        difficulty === "all" || path.difficulty === difficulty;
      return matchesSearch && matchesDifficulty;
    });
    if (sortBy === "duration") {
      result = [...result].sort((a, b) => (a.estimatedDurationMins || 0) - (b.estimatedDurationMins || 0));
    } else if (sortBy === "units") {
      result = [...result].sort((a, b) => (b.unitCount || 0) - (a.unitCount || 0));
    }
    return result;
  }, [paths, search, difficulty, sortBy]);

  // Most popular paths (by unit count as proxy, similar to catalog's trending by enrollment)
  const popularPaths = useMemo(() => {
    if (!paths) return [];
    return [...paths]
      .sort((a, b) => (b.unitCount || 0) - (a.unitCount || 0))
      .slice(0, 4);
  }, [paths]);

  const hasFilters = search || difficulty !== "all";

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Learning Paths" />

      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
        <PageTransition>

        {/* ── Search + Filters ── */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search learning paths..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              data-testid="input-search-paths"
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <Select value={difficulty} onValueChange={setDifficulty}>
              <SelectTrigger className="w-36" data-testid="select-difficulty">
                <SelectValue placeholder="Level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Levels</SelectItem>
                <SelectItem value="beginner">Beginner</SelectItem>
                <SelectItem value="intermediate">Intermediate</SelectItem>
                <SelectItem value="advanced">Advanced</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Active filters */}
        {hasFilters && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">Active filters:</span>
            {search && (
              <Badge variant="secondary" className="gap-1">
                Search: "{search}"
                <button onClick={() => setSearch("")} className="ml-1 hover:text-destructive" aria-label="Remove search filter">
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            )}
            {difficulty !== "all" && (
              <Badge variant="secondary" className="gap-1 capitalize">
                {difficulty}
                <button onClick={() => setDifficulty("all")} className="ml-1 hover:text-destructive" aria-label="Remove difficulty filter">
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            )}
            <Button variant="ghost" size="sm" onClick={() => { setSearch(""); setDifficulty("all"); }} data-testid="button-clear-filters">
              Clear all
            </Button>
          </div>
        )}

        {/* ── Most Popular section (shows when no filters active) ── */}
        {popularPaths.length > 0 && !search && difficulty === "all" && (
          <section className="mb-2" data-testid="most-popular-section">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="h-5 w-5 text-primary" />
              <h2 className="text-xl font-semibold">Most Popular</h2>
              <Badge variant="secondary" className="ml-2">Trending</Badge>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {popularPaths.map((path) => {
                const progress = progressMap.get(path.pathId);
                const isStarted = progress && progress.completedUnits > 0;
                const isCompleted = progress && progress.percentComplete === 100;
                return (
                  <Card
                    key={path.pathId}
                    className="overflow-hidden hover-elevate cursor-pointer group"
                    onClick={() => navigate(`/path/${path.pathId}`)}
                    data-testid={`trending-path-${path.pathId}`}
                  >
                    <div className="relative h-28 bg-gradient-to-br from-primary/20 via-primary/10 to-transparent flex items-center justify-center">
                      <Route className="h-8 w-8 text-primary/60" />
                      <div className="absolute top-2 right-2">
                        <Badge variant="default" className="gap-1">
                          <Layers className="h-3 w-3" />
                          {path.unitCount || 0} units
                        </Badge>
                      </div>
                      {(isStarted || isCompleted) && (
                        <div className="absolute top-2 left-2">
                          <Badge variant="secondary">
                            {isCompleted ? "Completed" : "In Progress"}
                          </Badge>
                        </div>
                      )}
                    </div>
                    <div className="p-3">
                      <h3 className="font-medium text-sm line-clamp-2 group-hover:text-primary transition-colors">
                        {path.title}
                      </h3>
                      <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                        {path.estimatedDurationMins && (
                          <>
                            <Clock className="h-3 w-3" />
                            <span>{formatDuration(path.estimatedDurationMins)}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </section>
        )}

        {/* ── All Paths heading + sort ── */}
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold">
            All Learning Paths
            {filteredPaths.length > 0 && (
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                ({filteredPaths.length} {filteredPaths.length === 1 ? 'path' : 'paths'})
              </span>
            )}
          </h2>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground hidden sm:inline">Sort by:</span>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-36" data-testid="select-sort">
                <ArrowUpDown className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default">Default</SelectItem>
                <SelectItem value="duration">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    Shortest First
                  </span>
                </SelectItem>
                <SelectItem value="units">
                  <span className="flex items-center gap-1">
                    <Layers className="h-3.5 w-3.5" />
                    Most Units
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-72 rounded-xl" />
            ))}
          </div>
        ) : filteredPaths.length === 0 ? (
          <EmptyState
            variant="courses"
            title={hasFilters ? "No paths match your filters" : "No learning paths available"}
            description={hasFilters ? "Try adjusting your search or filters." : "Learning paths will appear here once they're published."}
            actionLabel={hasFilters ? "Clear Filters" : undefined}
            onAction={hasFilters ? () => { setSearch(""); setDifficulty("all"); } : undefined}
          />
        ) : (
          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPaths.map((path) => {
              const progress = progressMap.get(path.pathId);
              const isStarted = progress && progress.completedUnits > 0;
              const isCompleted = progress && progress.percentComplete === 100;

              return (
                <StaggerItem key={path.pathId}>
                <Card
                  className="overflow-hidden cursor-pointer group transition-shadow hover:shadow-lg"
                  onClick={() => navigate(`/path/${path.pathId}`)}
                  data-testid={`path-card-${path.pathId}`}
                >
                  {/* Thumbnail area matching catalog card style */}
                  <div className="relative h-36 bg-gradient-to-br from-primary/15 via-primary/8 to-transparent dark:from-primary/25 dark:via-primary/10 flex items-center justify-center overflow-hidden">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(var(--primary-rgb,59,130,246),0.12),transparent_70%)]" />
                    <Route className="h-10 w-10 text-primary/40" />

                    {/* Wishlist top-right (matches catalog) */}
                    <div className="absolute top-2 right-2 flex gap-1">
                      <WishlistButton
                        itemType="learning_path"
                        itemId={path.pathId}
                        size="sm"
                      />
                    </div>

                    {/* Status badge top-left (matches catalog enrolled badge) */}
                    {isCompleted && (
                      <div className="absolute top-2 left-2">
                        <Badge variant="secondary">Completed</Badge>
                      </div>
                    )}
                    {isStarted && !isCompleted && (
                      <div className="absolute top-2 left-2">
                        <Badge variant="secondary">In Progress</Badge>
                      </div>
                    )}
                  </div>

                  {/* Content area matching catalog card */}
                  <div className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-medium line-clamp-2 group-hover:text-primary transition-colors">
                        {path.title}
                      </h3>
                    </div>

                    {path.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {path.description}
                      </p>
                    )}

                    {/* Progress bar (if started) */}
                    {progress && progress.completedUnits > 0 && (
                      <div className="space-y-1">
                        <ProgressBar value={progress.percentComplete} showLabel size="sm" />
                        <p className="text-xs text-muted-foreground">
                          {progress.completedUnits}/{progress.totalUnits} units completed
                        </p>
                      </div>
                    )}

                    {/* Footer: metadata left, action right (matches catalog) */}
                    <div className="flex items-center justify-between gap-2 pt-2">
                      <div className="flex items-center gap-3 text-sm text-muted-foreground">
                        {path.estimatedDurationMins && (
                          <span className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {formatDuration(path.estimatedDurationMins)}
                          </span>
                        )}
                        {path.difficulty && (
                          <Badge variant="outline" className="capitalize">
                            {path.difficulty}
                          </Badge>
                        )}
                        {path.unitCount !== undefined && path.unitCount > 0 && (
                          <span className="flex items-center gap-1 text-xs">
                            <Layers className="h-3.5 w-3.5" />
                            {path.unitCount}
                          </span>
                        )}
                      </div>

                      {!isStarted && !isCompleted && (
                        <Button
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/path/${path.pathId}`);
                          }}
                          data-testid={`button-explore-path-${path.pathId}`}
                        >
                          Explore
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        )}
        </PageTransition>
      </main>
    </div>
  );
}
