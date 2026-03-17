import { useState, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Lightbulb, ChevronLeft, ChevronRight, Bookmark, X, RotateCcw } from "lucide-react";
import type { CMSTip } from "@shared/schema";

export function TipOfTheDayWidget() {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const { data: tips, isLoading } = useQuery<CMSTip[]>({
    queryKey: ["/api/learner/daily-tips"],
  });

  const interactionMutation = useMutation({
    mutationFn: async ({ tipId, action }: { tipId: string; action: string }) => {
      return await apiRequest("POST", "/api/learner/tip-interactions", { tipId, action });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/learner/daily-tips"] });
    },
  });

  const handleDismiss = useCallback((tipId: string) => {
    interactionMutation.mutate({ tipId, action: "dismissed" });
    // Move to next tip or wrap
    if (tips && index >= tips.length - 1) {
      setIndex(Math.max(0, index - 1));
    }
    setFlipped(false);
  }, [interactionMutation, tips, index]);

  const handleBookmark = useCallback((tipId: string) => {
    interactionMutation.mutate({ tipId, action: "bookmarked" });
  }, [interactionMutation]);

  const goNext = () => {
    if (tips && index < tips.length - 1) {
      setIndex(index + 1);
      setFlipped(false);
    }
  };

  const goPrev = () => {
    if (index > 0) {
      setIndex(index - 1);
      setFlipped(false);
    }
  };

  if (isLoading) {
    return (
      <Card className="p-6">
        <Skeleton className="h-5 w-40 mb-4" />
        <Skeleton className="h-32 w-full" />
      </Card>
    );
  }

  if (!tips || tips.length === 0) return null;

  const tip = tips[index];
  if (!tip) return null;

  return (
    <Card className="p-6 border-amber-200/50 dark:border-amber-800/50 bg-gradient-to-br from-amber-50/50 to-background dark:from-amber-950/20 dark:to-background">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-amber-100 dark:bg-amber-900/50">
            <Lightbulb className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <h3 className="font-semibold text-sm">Tip of the Day</h3>
          {tip.category && (
            <Badge variant="outline" className="text-[10px] ml-1">{tip.category}</Badge>
          )}
        </div>
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <span>{index + 1} / {tips.length}</span>
        </div>
      </div>

      {/* Flip Card */}
      <div
        className="relative cursor-pointer select-none"
        onClick={() => setFlipped(!flipped)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setFlipped(!flipped); }}
      >
        <div className={`rounded-xl border bg-card p-5 min-h-[120px] flex flex-col justify-center transition-all duration-300 ${flipped ? "bg-amber-50/80 dark:bg-amber-950/30" : ""}`}>
          {!flipped ? (
            <>
              <h4 className="text-base font-semibold text-center mb-2">{tip.title}</h4>
              <p className="text-xs text-muted-foreground text-center flex items-center justify-center gap-1">
                <RotateCcw className="h-3 w-3" /> Tap to reveal
              </p>
            </>
          ) : (
            <>
              <p className="text-sm text-center leading-relaxed">{tip.content}</p>
              {tip.tags && (tip.tags as string[]).length > 0 && (
                <div className="flex justify-center gap-1 mt-3">
                  {(tip.tags as string[]).slice(0, 3).map((tag, i) => (
                    <Badge key={i} variant="outline" className="text-[9px]">{tag}</Badge>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between mt-4">
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1 text-xs"
            onClick={() => handleBookmark(tip.tipId)}
            disabled={interactionMutation.isPending}
          >
            <Bookmark className="h-3.5 w-3.5" />
            Save
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1 text-xs text-muted-foreground"
            onClick={() => handleDismiss(tip.tipId)}
            disabled={interactionMutation.isPending}
          >
            <X className="h-3.5 w-3.5" />
            Got it
          </Button>
        </div>
        <div className="flex gap-1">
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={goPrev} disabled={index === 0}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={goNext} disabled={index >= tips.length - 1}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
