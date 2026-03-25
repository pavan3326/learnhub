import { Fragment } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Route,
  CheckCircle2,
  Circle,
  Loader2,
  Lock,
  Trophy,
  Flag,
  ChevronRight,
} from "lucide-react";

interface PathProduct {
  productId: string;
  title: string;
  orderIndex: number;
  status: string;
  progress: number;
}

interface LearningPath {
  pathId: string;
  title: string;
  description: string | null;
  totalUnits: number;
  completedUnits: number;
  progressPercent: number;
  status: string;
  products: PathProduct[];
}

/* ── Single roadmap node (horizontal) ───────────────────── */
function RoadmapNode({
  product,
  index,
  isFirst,
  isLast,
}: {
  product: PathProduct;
  index: number;
  isFirst: boolean;
  isLast: boolean;
}) {
  const [, navigate] = useLocation();
  const done = product.status === "completed";
  const active = product.status === "in_progress";
  const locked = product.status === "not_enrolled";

  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            className={`relative flex flex-col items-center gap-1.5 min-w-[76px] px-1 outline-none focus-visible:ring-2 focus-visible:ring-primary rounded ${
              !locked ? "cursor-pointer" : "cursor-default"
            }`}
            onClick={() => !locked && navigate(`/learn/product/${product.productId}`)}
            aria-label={`${product.title} – ${
              done ? "Completed" : active ? `${product.progress}% complete` : locked ? "Locked" : "Not started"
            }`}
          >
            {/* Landmark flag / trophy */}
            {isFirst && !done && !active && (
              <Flag className="absolute -top-5 h-3.5 w-3.5 text-primary animate-bounce" />
            )}
            {isLast && done && (
              <Trophy className="absolute -top-5 h-3.5 w-3.5 text-amber-500" />
            )}

            {/* Node circle */}
            <div
              className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 border-[2.5px] transition-all ${
                done
                  ? "bg-emerald-500 border-emerald-400 text-white shadow-md shadow-emerald-500/25"
                  : active
                    ? "bg-primary/10 border-primary text-primary ring-[3px] ring-primary/15"
                    : locked
                      ? "bg-muted/50 border-muted-foreground/15 text-muted-foreground/30"
                      : "bg-background border-muted-foreground/25 text-muted-foreground/50 hover:border-primary/40"
              }`}
            >
              {done ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : active ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : locked ? (
                <Lock className="h-3.5 w-3.5" />
              ) : (
                <Circle className="h-3.5 w-3.5" />
              )}
            </div>

            {/* Title */}
            <span
              className={`text-[10px] leading-tight text-center max-w-[76px] line-clamp-2 ${
                done
                  ? "text-emerald-600 dark:text-emerald-400 font-medium"
                  : active
                    ? "text-foreground font-medium"
                    : "text-muted-foreground"
              }`}
            >
              {product.title}
            </span>

            {/* In-progress % badge */}
            {active && product.progress > 0 && (
              <span className="text-[9px] text-primary font-bold">{product.progress}%</span>
            )}
          </button>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs max-w-[200px]">
          <p className="font-medium">{product.title}</p>
          <p className="text-muted-foreground">
            {done ? "✓ Completed" : active ? `${product.progress}% complete` : locked ? "Locked" : "Not started"}
          </p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/* ── Connector line between nodes ───────────────────────── */
function Connector({ completed }: { completed: boolean }) {
  return (
    <div className="flex items-center self-start mt-[22px]">
      <div
        className={`w-6 h-[2.5px] rounded-full transition-colors duration-500 ${
          completed ? "bg-emerald-400" : "bg-muted-foreground/12"
        }`}
      />
    </div>
  );
}

/* ── Single path roadmap card ───────────────────────────── */
function PathRoadmap({ path }: { path: LearningPath }) {
  const [, navigate] = useLocation();
  const sorted = [...(path.products || [])].sort((a, b) => a.orderIndex - b.orderIndex);

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          className="flex-1 min-w-0 text-left group"
          onClick={() => navigate(`/path/${path.pathId}`)}
        >
          <h4 className="text-sm font-semibold truncate group-hover:text-primary transition-colors flex items-center gap-1">
            {path.title}
            <ChevronRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-primary" />
          </h4>
        </button>
        <Badge
          variant={path.status === "completed" ? "default" : "secondary"}
          className={`text-[10px] shrink-0 ${
            path.status === "completed" ? "bg-emerald-500 hover:bg-emerald-600" : ""
          }`}
        >
          {path.progressPercent}% · {path.completedUnits}/{path.totalUnits}
        </Badge>
      </div>

      {/* Progress bar */}
      <div className="h-1 rounded-full bg-muted overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${
            path.status === "completed" ? "bg-emerald-500" : "bg-primary"
          }`}
          style={{ width: `${path.progressPercent}%` }}
        />
      </div>

      {/* Horizontal scrollable roadmap */}
      {sorted.length > 0 && (
        <div className="overflow-x-auto pb-2 -mx-1 px-1 scrollbar-thin">
          <div className="flex items-start pt-6 pb-1 min-w-min" role="list" aria-label={`${path.title} roadmap`}>
            {sorted.map((product, idx) => (
              <Fragment key={product.productId}>
                <RoadmapNode
                  product={product}
                  index={idx}
                  isFirst={idx === 0}
                  isLast={idx === sorted.length - 1}
                />
                {idx < sorted.length - 1 && <Connector completed={product.status === "completed"} />}
              </Fragment>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Main export ────────────────────────────────────────── */
export function LearningPathMap() {
  const { data: paths, isLoading } = useQuery<LearningPath[]>({
    queryKey: ["/api/learner/path-progress"],
    staleTime: 60 * 1000,
  });

  if (isLoading) {
    return (
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Skeleton className="h-5 w-5 rounded" />
          <Skeleton className="h-6 w-48" />
        </div>
        <div className="space-y-4">
          {[1, 2].map((i) => <Skeleton key={i} className="h-32" />)}
        </div>
      </Card>
    );
  }

  if (!paths || paths.length === 0) {
    return (
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-3">
          <Route className="h-5 w-5 text-primary" />
          <h3 className="font-semibold text-lg">Learning Paths</h3>
        </div>
        <p className="text-sm text-muted-foreground">
          No learning paths in progress yet. Enroll in a path to see your roadmap here.
        </p>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-5">
        <Route className="h-5 w-5 text-primary" />
        <h3 className="font-semibold text-lg">Learning Paths</h3>
      </div>

      <div className="space-y-6 divide-y">
        {paths.map((path: LearningPath, idx: number) => (
          <div key={path.pathId} className={idx > 0 ? "pt-6" : ""}>
            <PathRoadmap path={path} />
          </div>
        ))}
      </div>
    </Card>
  );
}
