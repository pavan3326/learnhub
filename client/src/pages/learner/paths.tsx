import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { TopBar } from "@/components/top-bar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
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
  Heart,
} from "lucide-react";
import { PageTransition, StaggerContainer, StaggerItem } from "@/components/motion";
import { PathSubscribeButton } from "@/components/path-subscribe-button";
import { WishlistButton } from "@/components/wishlist-button";
import { useState, useMemo } from "react";

interface CMSLearningPath {
  pathId: string;
  pathKey: string;
  title: string;
  description: string | null;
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
    return (paths || []).filter((path) => {
      const matchesSearch =
        !search ||
        path.title.toLowerCase().includes(search.toLowerCase()) ||
        path.description?.toLowerCase().includes(search.toLowerCase());
      const matchesDifficulty =
        difficulty === "all" || path.difficulty === difficulty;
      return matchesSearch && matchesDifficulty;
    });
  }, [paths, search, difficulty]);

  const formatDuration = (minutes?: number | null) => {
    if (!minutes) return null;
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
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

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Learning Paths" />

      <main className="flex-1 overflow-auto p-6 space-y-6">
        <PageTransition>
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <Route className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-2xl font-bold mb-2">Learning Paths</h1>
            <p className="text-muted-foreground max-w-md mx-auto">
              Curated sequences of learning units designed to build your skills
              step by step
            </p>
          </div>

          <div className="flex flex-col md:flex-row gap-4 mb-6">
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
              <SelectTrigger className="w-40" data-testid="select-difficulty">
                <SelectValue placeholder="Difficulty" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Levels</SelectItem>
                <SelectItem value="beginner">Beginner</SelectItem>
                <SelectItem value="intermediate">Intermediate</SelectItem>
                <SelectItem value="advanced">Advanced</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-64" />
              ))}
            </div>
          ) : filteredPaths.length === 0 ? (
            <Card>
              <CardContent className="py-16 text-center">
                <Route className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-1">No paths found</h3>
                <p className="text-muted-foreground">
                  {search
                    ? "Try adjusting your search terms"
                    : "No learning paths available yet"}
                </p>
              </CardContent>
            </Card>
          ) : (
            <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredPaths.map((path) => {
                const progress = progressMap.get(path.pathId);
                const isStarted = progress && progress.completedUnits > 0;
                const isCompleted =
                  progress && progress.percentComplete === 100;

                return (
                  <StaggerItem key={path.pathId}>
                  <Card
                    className="overflow-hidden hover-elevate cursor-pointer group transition-shadow hover:shadow-lg"
                    onClick={() => navigate(`/path/${path.pathId}`)}
                    data-testid={`path-card-${path.pathId}`}
                  >
                    <div className="h-3 bg-gradient-to-r from-primary/60 to-primary" />
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-lg group-hover:text-primary transition-colors line-clamp-2">
                          {path.title}
                        </CardTitle>
                        {path.difficulty && (
                          <Badge
                            variant="secondary"
                            className={`capitalize shrink-0 ${getDifficultyColor(path.difficulty)}`}
                          >
                            {path.difficulty}
                          </Badge>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {path.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {path.description}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                        {path.estimatedDurationMins && (
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            <span>{formatDuration(path.estimatedDurationMins)}</span>
                          </div>
                        )}
                        {path.unitCount !== undefined && (
                          <div className="flex items-center gap-1">
                            <Layers className="h-4 w-4" />
                            <span>
                              {path.unitCount} unit{path.unitCount !== 1 ? "s" : ""}
                            </span>
                          </div>
                        )}
                      </div>

                      {progress && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Progress</span>
                            <span className="font-medium">
                              {progress.completedUnits}/{progress.totalUnits} completed
                            </span>
                          </div>
                          <Progress value={progress.percentComplete} className="h-2" />
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-2">
                        {isCompleted ? (
                          <Badge variant="secondary" className="gap-1">
                            <CheckCircle className="h-3 w-3" />
                            Completed
                          </Badge>
                        ) : isStarted ? (
                          <Badge variant="outline" className="gap-1">
                            <Target className="h-3 w-3" />
                            In Progress
                          </Badge>
                        ) : (
                          <div />
                        )}
                        <div className="flex items-center gap-2">
                          <WishlistButton
                            itemType="learning_path"
                            itemId={path.pathId}
                            size="sm"
                            className="bg-transparent"
                          />
                          <PathSubscribeButton pathId={path.pathId} />
                          <Button
                            variant="ghost"
                            size="sm"
                            className="gap-1"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/path/${path.pathId}`);
                            }}
                            data-testid={`button-view-path-${path.pathId}`}
                          >
                            {isStarted ? "Continue" : "Start"}
                            <ArrowRight className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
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
