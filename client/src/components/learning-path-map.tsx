import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Route, CheckCircle2, Circle, Loader2 } from "lucide-react";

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

function MilestoneNode({ product, isLast }: { product: PathProduct; isLast: boolean }) {
  const [, navigate] = useLocation();
  const isCompleted = product.status === "completed";
  const isInProgress = product.status === "in_progress";

  return (
    <div className="flex items-start gap-3">
      {/* Connector Line + Node */}
      <div className="flex flex-col items-center">
        <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 border-2 transition-colors ${
          isCompleted
            ? "bg-emerald-500 border-emerald-500 text-white"
            : isInProgress
              ? "bg-primary/10 border-primary text-primary"
              : "bg-muted border-muted-foreground/30 text-muted-foreground/50"
        }`}>
          {isCompleted ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : isInProgress ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Circle className="h-3 w-3" />
          )}
        </div>
        {/* Vertical connector */}
        {!isLast && (
          <div className={`w-0.5 h-8 ${isCompleted ? "bg-emerald-500" : "bg-muted-foreground/20"}`} />
        )}
      </div>

      {/* Content */}
      <div
        className={`flex-1 min-w-0 pb-2 ${product.status !== "not_enrolled" ? "cursor-pointer" : ""}`}
        onClick={() => product.status !== "not_enrolled" && navigate(`/learn/product/${product.productId}`)}
      >
        <p className={`text-sm font-medium leading-tight truncate ${
          isCompleted ? "text-emerald-600 dark:text-emerald-400" : isInProgress ? "text-foreground" : "text-muted-foreground"
        }`}>
          {product.title}
        </p>
        <div className="flex items-center gap-2 mt-0.5">
          {isInProgress && (
            <>
              <div className="flex-1 max-w-[100px] h-1.5 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${product.progress}%` }}
                />
              </div>
              <span className="text-[10px] text-muted-foreground">{product.progress}%</span>
            </>
          )}
          {isCompleted && <span className="text-[10px] text-emerald-600 dark:text-emerald-400">Complete</span>}
          {product.status === "not_started" && <span className="text-[10px] text-muted-foreground">Not started</span>}
          {product.status === "not_enrolled" && <span className="text-[10px] text-muted-foreground/60">Locked</span>}
        </div>
      </div>
    </div>
  );
}

export function LearningPathMap() {
  const { data: paths, isLoading } = useQuery<LearningPath[]>({
    queryKey: ["/api/learner/path-progress"],
  });

  if (isLoading) {
    return (
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Skeleton className="h-5 w-5" />
          <Skeleton className="h-6 w-48" />
        </div>
        <div className="space-y-4">
          {[1, 2].map((i) => <Skeleton key={i} className="h-40" />)}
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
        <p className="text-sm text-muted-foreground">No learning paths in progress yet. Enroll in a path to see your roadmap here.</p>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-5">
        <Route className="h-5 w-5 text-primary" />
        <h3 className="font-semibold text-lg">Learning Paths</h3>
      </div>

      <div className="space-y-6">
        {paths.map((path: LearningPath) => (
          <div key={path.pathId}>
            {/* Path header */}
            <div className="flex items-center justify-between mb-3">
              <div>
                <h4 className="text-sm font-semibold">{path.title}</h4>
                {path.description && (
                  <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{path.description}</p>
                )}
              </div>
              <div className="text-right shrink-0">
                <span className={`text-sm font-bold ${
                  path.status === "completed" ? "text-emerald-600 dark:text-emerald-400" : "text-foreground"
                }`}>
                  {path.progressPercent}%
                </span>
                <p className="text-[10px] text-muted-foreground">
                  {path.completedUnits}/{path.totalUnits} units
                </p>
              </div>
            </div>

            {/* Overall path progress bar */}
            <div className="h-1.5 rounded-full bg-muted overflow-hidden mb-4">
              <div
                className={`h-full rounded-full transition-all ${path.status === "completed" ? "bg-emerald-500" : "bg-primary"}`}
                style={{ width: `${path.progressPercent}%` }}
              />
            </div>

            {/* Product milestones */}
            {path.products.length > 0 && (
              <div className="pl-1">
                {path.products
                  .sort((a: PathProduct, b: PathProduct) => a.orderIndex - b.orderIndex)
                  .map((product: PathProduct, idx: number) => (
                    <MilestoneNode
                      key={product.productId}
                      product={product}
                      isLast={idx === path.products.length - 1}
                    />
                  ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}
