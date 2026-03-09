import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ThumbsUp, ThumbsDown, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

const FEEDBACK_TAGS = [
  { value: "too_basic", label: "Too basic" },
  { value: "too_advanced", label: "Too advanced" },
  { value: "too_long", label: "Too long" },
  { value: "too_short", label: "Too short" },
  { value: "needs_examples", label: "Needs examples" },
  { value: "outdated", label: "Outdated" },
  { value: "great_content", label: "Great content" },
  { value: "well_structured", label: "Well structured" },
  { value: "practical", label: "Practical & useful" },
];

interface UnitFeedbackWidgetProps {
  unitId: string;
}

export function UnitFeedbackWidget({ unitId }: UnitFeedbackWidgetProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [sentiment, setSentiment] = useState<"positive" | "negative" | null>(null);
  const [selectedTags, setSelectedTags] = useState<Set<string>>(new Set());
  const [comment, setComment] = useState("");
  const [showTags, setShowTags] = useState(false);

  const { data: existingFeedback } = useQuery({
    queryKey: ["/api/feedback/units", unitId],
    queryFn: async () => {
      const res = await fetch(`/api/feedback/units/${unitId}`, { credentials: "include" });
      if (!res.ok) return null;
      return res.json();
    },
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/feedback/units/${unitId}`, {
        sentiment,
        tags: Array.from(selectedTags),
        comment: comment || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/feedback/units", unitId] });
      toast({ title: "Thanks for your feedback!", description: "Your input helps us improve content quality." });
    },
    onError: () => {
      toast({ title: "Error", description: "Unable to submit feedback.", variant: "destructive" });
    },
  });

  if (existingFeedback) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
        <CheckCircle2 className="h-4 w-4 text-green-500" />
        <span>Thanks for your feedback!</span>
      </div>
    );
  }

  const toggleTag = (tag: string) => {
    const next = new Set(selectedTags);
    if (next.has(tag)) next.delete(tag); else next.add(tag);
    setSelectedTags(next);
  };

  return (
    <div className="border rounded-lg p-4 bg-card space-y-3">
      <p className="text-sm font-medium">Was this content helpful?</p>

      <div className="flex items-center gap-3">
        <Button
          variant={sentiment === "positive" ? "default" : "outline"}
          size="sm"
          onClick={() => { setSentiment("positive"); setShowTags(true); }}
          className={cn(sentiment === "positive" && "bg-green-600 hover:bg-green-700")}
        >
          <ThumbsUp className="h-4 w-4 mr-1" /> Yes
        </Button>
        <Button
          variant={sentiment === "negative" ? "default" : "outline"}
          size="sm"
          onClick={() => { setSentiment("negative"); setShowTags(true); }}
          className={cn(sentiment === "negative" && "bg-red-600 hover:bg-red-700")}
        >
          <ThumbsDown className="h-4 w-4 mr-1" /> No
        </Button>
      </div>

      {showTags && (
        <>
          <div className="flex flex-wrap gap-2">
            {FEEDBACK_TAGS
              .filter(t => sentiment === "positive"
                ? ["great_content", "well_structured", "practical"].includes(t.value)
                : !["great_content", "well_structured", "practical"].includes(t.value))
              .map(tag => (
                <Badge
                  key={tag.value}
                  variant={selectedTags.has(tag.value) ? "default" : "outline"}
                  className="cursor-pointer select-none"
                  onClick={() => toggleTag(tag.value)}
                >
                  {tag.label}
                </Badge>
              ))}
          </div>

          <Textarea
            placeholder="Any additional thoughts? (optional)"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={2}
            className="text-sm"
          />

          <Button
            size="sm"
            onClick={() => submitMutation.mutate()}
            disabled={!sentiment || submitMutation.isPending}
          >
            {submitMutation.isPending ? "Submitting..." : "Submit Feedback"}
          </Button>
        </>
      )}
    </div>
  );
}
