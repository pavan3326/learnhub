import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { StarRating } from "@/components/star-rating";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CheckCircle2, ClipboardCheck } from "lucide-react";

interface CourseCompletionSurveyProps {
  productId: string;
  productTitle: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CourseCompletionSurvey({ productId, productTitle, open, onOpenChange }: CourseCompletionSurveyProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [overallRating, setOverallRating] = useState(0);
  const [relevanceRating, setRelevanceRating] = useState(0);
  const [difficultyRating, setDifficultyRating] = useState(3);
  const [npsScore, setNpsScore] = useState(8);
  const [canApplyInRole, setCanApplyInRole] = useState(4);
  const [mostValuable, setMostValuable] = useState("");
  const [improvements, setImprovements] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const { data: existingSurvey } = useQuery({
    queryKey: ["/api/feedback/courses", productId, "survey"],
    queryFn: async () => {
      const res = await fetch(`/api/feedback/courses/${productId}/survey`, { credentials: "include" });
      if (!res.ok) return null;
      return res.json();
    },
    enabled: open,
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/feedback/courses/${productId}/survey`, {
        overallRating,
        relevanceRating,
        difficultyRating,
        npsScore,
        canApplyInRole,
        mostValuable: mostValuable || undefined,
        improvements: improvements || undefined,
      });
    },
    onSuccess: () => {
      setSubmitted(true);
      queryClient.invalidateQueries({ queryKey: ["/api/feedback/courses", productId, "survey"] });
      toast({ title: "Survey submitted!", description: "Thank you for helping us improve." });
    },
    onError: () => {
      toast({ title: "Error", description: "Unable to submit survey.", variant: "destructive" });
    },
  });

  const difficultyLabels = ["Too Easy", "Easy", "Just Right", "Challenging", "Too Hard"];
  const likertLabels = ["Strongly Disagree", "Disagree", "Neutral", "Agree", "Strongly Agree"];
  const npsLabel = npsScore <= 6 ? "Detractor" : npsScore <= 8 ? "Passive" : "Promoter";

  if (existingSurvey || submitted) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <div className="flex flex-col items-center gap-4 py-8">
            <CheckCircle2 className="h-12 w-12 text-green-500" />
            <p className="text-lg font-semibold">Thank you for your feedback!</p>
            <p className="text-sm text-muted-foreground text-center">
              Your input helps us continuously improve the learning experience.
            </p>
            <Button onClick={() => onOpenChange(false)}>Close</Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-primary" />
            Course Completion Survey
          </DialogTitle>
          <DialogDescription>
            You completed <strong>{productTitle}</strong>! Help us improve by sharing your experience.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 pt-2">
          {/* Overall Rating */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Overall Rating</Label>
            <StarRating rating={overallRating} interactive onRatingChange={setOverallRating} size="lg" />
          </div>

          {/* Content Relevance */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Content Relevance</Label>
            <p className="text-xs text-muted-foreground">How relevant was this content to your role?</p>
            <StarRating rating={relevanceRating} interactive onRatingChange={setRelevanceRating} size="lg" />
          </div>

          {/* Difficulty Level */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Difficulty Level</Label>
            <div className="px-2">
              <Slider
                value={[difficultyRating]}
                min={1}
                max={5}
                step={1}
                onValueChange={([v]) => setDifficultyRating(v)}
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>Too Easy</span>
                <span>Just Right</span>
                <span>Too Hard</span>
              </div>
            </div>
            <p className="text-xs text-center font-medium text-primary">{difficultyLabels[difficultyRating - 1]}</p>
          </div>

          {/* NPS Score */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Would you recommend this course?</Label>
            <p className="text-xs text-muted-foreground">On a scale of 0-10</p>
            <div className="px-2">
              <Slider
                value={[npsScore]}
                min={0}
                max={10}
                step={1}
                onValueChange={([v]) => setNpsScore(v)}
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>Not at all</span>
                <span>Definitely</span>
              </div>
            </div>
            <p className="text-xs text-center font-medium text-primary">{npsScore}/10 — {npsLabel}</p>
          </div>

          {/* Can Apply In Role — Likert */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">"I can apply this knowledge in my role"</Label>
            <div className="px-2">
              <Slider
                value={[canApplyInRole]}
                min={1}
                max={5}
                step={1}
                onValueChange={([v]) => setCanApplyInRole(v)}
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>Strongly Disagree</span>
                <span>Strongly Agree</span>
              </div>
            </div>
            <p className="text-xs text-center font-medium text-primary">{likertLabels[canApplyInRole - 1]}</p>
          </div>

          {/* Open Text Fields */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">What was most valuable?</Label>
            <Textarea
              placeholder="What did you find most useful or impactful?"
              value={mostValuable}
              onChange={(e) => setMostValuable(e.target.value)}
              rows={2}
              className="text-sm"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-medium">What would you improve?</Label>
            <Textarea
              placeholder="Any suggestions to make this course better?"
              value={improvements}
              onChange={(e) => setImprovements(e.target.value)}
              rows={2}
              className="text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Skip
            </Button>
            <Button
              onClick={() => submitMutation.mutate()}
              disabled={overallRating === 0 || relevanceRating === 0 || submitMutation.isPending}
            >
              {submitMutation.isPending ? "Submitting..." : "Submit Survey"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
