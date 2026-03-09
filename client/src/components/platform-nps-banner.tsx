import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { X, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";

export function PlatformNpsBanner() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [dismissed, setDismissed] = useState(false);
  const [score, setScore] = useState<number | null>(null);
  const [reason, setReason] = useState("");
  const [showReason, setShowReason] = useState(false);

  const { data: lastNps } = useQuery({
    queryKey: ["/api/feedback/nps/me"],
    queryFn: async () => {
      const res = await fetch("/api/feedback/nps/me", { credentials: "include" });
      if (!res.ok) return null;
      return res.json();
    },
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/feedback/nps", {
        score,
        reason: reason || undefined,
      });
    },
    onSuccess: () => {
      setDismissed(true);
      queryClient.invalidateQueries({ queryKey: ["/api/feedback/nps/me"] });
      toast({ title: "Thanks!", description: "Your feedback helps us improve the platform." });
    },
    onError: () => {
      toast({ title: "Error", description: "Unable to submit.", variant: "destructive" });
    },
  });

  // Don't show if already submitted recently (within 90 days)
  if (lastNps?.createdAt) {
    const daysSince = (Date.now() - new Date(lastNps.createdAt).getTime()) / (1000 * 60 * 60 * 24);
    if (daysSince < 90) return null;
  }

  if (dismissed) return null;

  return (
    <div className="relative border rounded-lg bg-gradient-to-r from-primary/5 to-primary/10 p-4 mb-4">
      <button
        onClick={() => setDismissed(true)}
        className="absolute top-2 right-2 text-muted-foreground hover:text-foreground"
        aria-label="Dismiss"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-primary" />
          <p className="text-sm font-medium">How likely are you to recommend LearnHub to a colleague?</p>
        </div>

        <div className="flex items-center gap-1 flex-wrap">
          {Array.from({ length: 11 }, (_, i) => (
            <button
              key={i}
              onClick={() => { setScore(i); setShowReason(true); }}
              className={cn(
                "w-8 h-8 rounded text-xs font-medium transition-colors border",
                score === i
                  ? i <= 6
                    ? "bg-red-500 text-white border-red-500"
                    : i <= 8
                      ? "bg-amber-500 text-white border-amber-500"
                      : "bg-green-500 text-white border-green-500"
                  : "bg-background hover:bg-muted border-border"
              )}
            >
              {i}
            </button>
          ))}
        </div>

        <div className="flex justify-between text-xs text-muted-foreground px-1">
          <span>Not at all likely</span>
          <span>Extremely likely</span>
        </div>

        {showReason && (
          <div className="space-y-2 pt-1">
            <Textarea
              placeholder="What's the main reason for your score? (optional)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={2}
              className="text-sm"
            />
            <div className="flex justify-end">
              <Button
                size="sm"
                onClick={() => submitMutation.mutate()}
                disabled={score === null || submitMutation.isPending}
              >
                {submitMutation.isPending ? "Submitting..." : "Submit"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
