import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductThumbnail } from "@/components/product-thumbnail";
import { Sparkles, ArrowRight, Clock, Route, Package } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { formatDuration } from "@/lib/utils";

interface NewArrival {
  id: string;
  type: "product" | "path";
  title: string;
  description: string | null;
  thumbnailUrl: string | null;
  difficulty: string | null;
  estimatedDurationMins: number | null;
  publishedAt: string;
  link: string;
}

export function NewArrivalsWidget() {
  const [, navigate] = useLocation();

  const { data: arrivals, isLoading } = useQuery<NewArrival[]>({
    queryKey: ["/api/learner/new-arrivals"],
  });

  if (isLoading) {
    return (
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Skeleton className="h-5 w-5" />
          <Skeleton className="h-7 w-40" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-52 rounded-xl" />
          ))}
        </div>
      </section>
    );
  }

  if (!arrivals || arrivals.length === 0) return null;

  return (
    <section>
      <div className="flex items-center justify-between gap-4 mb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-teal-500" />
          <h2 className="text-xl font-semibold text-foreground">New Arrivals</h2>
          <Badge variant="secondary" className="text-xs">
            {arrivals.length} new
          </Badge>
        </div>
        <Button
          variant="ghost"
          className="gap-1"
          onClick={() => navigate("/catalog")}
        >
          View Catalog
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {arrivals.slice(0, 4).map((item: NewArrival) => (
          <Card
            key={`${item.type}-${item.id}`}
            className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer group"
            onClick={() => navigate(item.link)}
          >
            {item.type === "product" ? (
              <div className="relative">
                <ProductThumbnail title={item.title} thumbnailUrl={item.thumbnailUrl} className="h-28" />
                <div className="absolute top-2 left-2">
                  <Badge className="bg-teal-600 text-white text-[10px] gap-1">
                    <Sparkles className="h-3 w-3" /> NEW
                  </Badge>
                </div>
                {item.difficulty && (
                  <div className="absolute top-2 right-2">
                    <Badge variant="secondary" className="capitalize text-[10px]">
                      {item.difficulty}
                    </Badge>
                  </div>
                )}
              </div>
            ) : (
              <div className="relative h-28 bg-gradient-to-br from-indigo-500/20 via-purple-500/10 to-transparent flex items-center justify-center">
                <Route className="h-10 w-10 text-indigo-400/50" />
                <div className="absolute top-2 left-2">
                  <Badge className="bg-teal-600 text-white text-[10px] gap-1">
                    <Sparkles className="h-3 w-3" /> NEW
                  </Badge>
                </div>
                <div className="absolute top-2 right-2">
                  <Badge variant="secondary" className="text-[10px] gap-1">
                    <Route className="h-3 w-3" /> Path
                  </Badge>
                </div>
              </div>
            )}
            <div className="p-3 space-y-1.5">
              <h3 className="font-medium text-sm line-clamp-2 group-hover:text-primary transition-colors">
                {item.title}
              </h3>
              {item.description && (
                <p className="text-xs text-muted-foreground line-clamp-1">
                  {item.description}
                </p>
              )}
              <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
                <span className="flex items-center gap-1">
                  {item.type === "product" ? <Package className="h-3 w-3" /> : <Route className="h-3 w-3" />}
                  {item.type === "product" ? "Product" : "Path"}
                </span>
                {item.estimatedDurationMins && (
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatDuration(item.estimatedDurationMins)}
                  </span>
                )}
                <span>{formatDistanceToNow(new Date(item.publishedAt), { addSuffix: true })}</span>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}
