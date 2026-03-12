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

  // Stats
  const inProgressCount = (paths || []).filter(p => {
    const prog = progressMap.get(p.pathId);
    return prog && prog.completedUnits > 0 && prog.percentComplete < 100;
  }).length;
  const completedCount = (paths || []).filter(p => {
    const prog = progressMap.get(p.pathId);
    return prog && prog.percentComplete === 100;
  }).length;

  const getDifficultyColor = (diff: string | null) => {
    switch (diff?.toLowerCase()) {
      case "beginner": return "bg-green-500/10 text-green-700 dark:text-green-400 border-green-200 dark:border-green-800";
      case "intermediate": return "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-200 dark:border-yellow-800";
      case "advanced": return "bg-red-500/10 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800";
      default: return "";
    }
  };

  const hasFilters = search || difficulty !== "all";

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Learning Paths" />

      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
        <PageTransition>
        <div className="max-w-7xl mx-auto">
          {/* ── KPI Summary Strip ── */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {[
              { label: "Available Paths", value: paths?.length || 0, icon: Route, color: "text-primary" },
              { label: "In Progress", value: inProgressCount, icon: Target, color: "text-blue-600" },
              { label: "Completed", value: completedCount, icon: CheckCircle, color: "text-green-600" },
              { label: "Total Units", value: (paths || []).reduce((sum, p) => sum + (p.unitCount || 0), 0), icon: BookOpen, color: "text-purple-600" },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="flex items-center gap-3 p-4 rounded-xl border bg-card">
                <div className={`p-2.5 rounded-lg bg-muted/50`}>
                  <Icon className={`h-5 w-5 ${color}`} />
                </div>
                <div>
                  <p className="text-2xl font-bold">{value}</p>
                  <p className="text-xs text-muted-foreground">{label}</p>
                </div>
              </div>
            ))}
          </div>

          {/* ── Search + Filters ── */}
          <div className="flex flex-col md:flex-row gap-3 mb-6">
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
            <Select value={difficulty} onValueChange={setDifficulty}>
              <SelectTrigger className="w-44" data-testid="select-difficulty">
                <Filter className="h-3.5 w-3.5 mr-1.5" />
                <SelectValue placeholder="Level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Levels</SelectItem>
                <SelectItem value="beginner">Beginner</SelectItem>
                <SelectItem value="intermediate">Intermediate</SelectItem>
                <SelectItem value="advanced">Advanced</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-44" data-testid="select-sort">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default">Default</SelectItem>
                <SelectItem value="duration">Shortest First</SelectItem>
                <SelectItem value="units">Most Units</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Active filters */}
          {hasFilters && (
            <div className="flex items-center gap-2 mb-4 flex-wrap">
              <span className="text-sm text-muted-foreground">Active filters:</span>
              {search && (
                <Badge variant="secondary" className="gap-1 cursor-pointer" onClick={() => setSearch("")}>
                  Search: "{search}" <X className="h-3 w-3" />
                </Badge>
              )}
              {difficulty !== "all" && (
                <Badge variant="secondary" className="gap-1 cursor-pointer capitalize" onClick={() => setDifficulty("all")}>
                  {difficulty} <X className="h-3 w-3" />
                </Badge>
              )}
              <Button variant="ghost" size="sm" className="text-xs h-6" onClick={() => { setSearch(""); setDifficulty("all"); }}>
                Clear all
              </Button>
            </div>
          )}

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
                    className="overflow-hidden cursor-pointer group transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 border"
                    onClick={() => navigate(`/path/${path.pathId}`)}
                    data-testid={`path-card-${path.pathId}`}
                  >
                    {/* Visual header with gradient */}
                    <div className="relative h-28 bg-gradient-to-br from-primary/15 via-primary/8 to-transparent dark:from-primary/25 dark:via-primary/10 flex items-center justify-center">
                      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(var(--primary-rgb,59,130,246),0.15),transparent_70%)]" />
                      <div className="relative p-4 rounded-2xl bg-background/80 backdrop-blur shadow-sm">
                        <Route className="h-8 w-8 text-primary" />
                      </div>
                      {/* Difficulty pill */}
                      {path.difficulty && (
                        <Badge
                          variant="secondary"
                          className={`absolute top-3 right-3 capitalize text-xs ${getDifficultyColor(path.difficulty)}`}
                        >
                          {path.difficulty}
                        </Badge>
                      )}
                      {/* Status indicator */}
                      {isCompleted && (
                        <div className="absolute top-3 left-3">
                          <StatusChip status="completed" size="sm" />
                        </div>
                      )}
                      {isStarted && !isCompleted && (
                        <div className="absolute top-3 left-3">
                          <StatusChip status="in_progress" size="sm" />
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="p-4 space-y-3">
                      <h3 className="font-semibold line-clamp-2 group-hover:text-primary transition-colors leading-tight">
                        {path.title}
                      </h3>
                      {path.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {path.description}
                        </p>
                      )}

                      {/* Meta row */}
                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        {path.estimatedDurationMins && (
                          <span className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {formatDuration(path.estimatedDurationMins)}
                          </span>
                        )}
                        {path.unitCount !== undefined && path.unitCount > 0 && (
                          <span className="flex items-center gap-1">
                            <Layers className="h-3.5 w-3.5" />
                            {path.unitCount} unit{path.unitCount !== 1 ? "s" : ""}
                          </span>
                        )}
                      </div>

                      {/* Progress bar (if started) */}
                      {progress && progress.completedUnits > 0 && (
                        <div className="space-y-1">
                          <ProgressBar value={progress.percentComplete} showLabel size="sm" />
                          <p className="text-xs text-muted-foreground">
                            {progress.completedUnits}/{progress.totalUnits} units completed
                          </p>
                        </div>
                      )}

                      {/* Footer actions */}
                      <div className="flex items-center justify-between pt-1">
                        <div className="flex items-center gap-1">
                          <WishlistButton
                            itemType="learning_path"
                            itemId={path.pathId}
                            size="sm"
                            className="bg-transparent h-8 w-8"
                          />
                          <PathSubscribeButton pathId={path.pathId} />
                        </div>
                        <Button
                          size="sm"
                          className="gap-1.5"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/path/${path.pathId}`);
                          }}
                          data-testid={`button-view-path-${path.pathId}`}
                        >
                          {isCompleted ? (
                            <><CheckCircle className="h-3.5 w-3.5" /> Review</>
                          ) : isStarted ? (
                            <><Play className="h-3.5 w-3.5" /> Continue</>
                          ) : (
                            <><ArrowRight className="h-3.5 w-3.5" /> Explore</>
                          )}
                        </Button>
                      </div>
                    </div>
                  </Card>
                  </StaggerItem>
                );
              })}
            </StaggerContainer>
          )}
        </div>
        </PageTransition>
      </main>
    </div>
  );
}
