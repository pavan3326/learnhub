import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CheckCircle2, GraduationCap } from "lucide-react";

interface InstructorFeedbackDialogProps {
  instructorId: string;
  instructorName: string;
  cohortId: string;
  cohortName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function InstructorFeedbackDialog({
  instructorId,
  instructorName,
  cohortId,
  cohortName,
  open,
  onOpenChange,
}: InstructorFeedbackDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [knowledgeRating, setKnowledgeRating] = useState(4);
  const [paceRating, setPaceRating] = useState(3);
  const [engagementRating, setEngagementRating] = useState(4);
  const [wouldRecommend, setWouldRecommend] = useState(true);
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const submitMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/feedback/instructors/${instructorId}/cohorts/${cohortId}`, {
        knowledgeRating,
        paceRating,
        engagementRating,
        wouldRecommend,
        comment: comment || undefined,
      });
    },
    onSuccess: () => {
      setSubmitted(true);
      queryClient.invalidateQueries({ queryKey: ["/api/feedback/instructors"] });
      toast({ title: "Feedback submitted!", description: "Thank you for rating your instructor." });
    },
    onError: (err: Error) => {
      if (err.message.includes("409")) {
        toast({ title: "Already submitted", description: "You've already submitted feedback for this session." });
      } else {
        toast({ title: "Error", description: "Unable to submit feedback.", variant: "destructive" });
      }
    },
  });

  const knowledgeLabels = ["Poor", "Below Average", "Average", "Good", "Excellent"];
  const paceLabels = ["Too Slow", "Slightly Slow", "Just Right", "Slightly Fast", "Too Fast"];
  const engagementLabels = ["Very Passive", "Somewhat Passive", "Moderate", "Engaging", "Highly Engaging"];

  if (submitted) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <div className="flex flex-col items-center gap-4 py-8">
            <CheckCircle2 className="h-12 w-12 text-green-500" />
            <p className="text-lg font-semibold">Thank you for your feedback!</p>
            <p className="text-sm text-muted-foreground text-center">
              Your anonymous feedback helps instructors improve their teaching.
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
            <GraduationCap className="h-5 w-5 text-primary" />
            Instructor Feedback
          </DialogTitle>
          <DialogDescription>
            Rate <strong>{instructorName}</strong> for <strong>{cohortName}</strong>. Your feedback is anonymous.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 pt-2">
          {/* Knowledge Rating */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Subject Knowledge</Label>
            <div className="px-2">
              <Slider
                value={[knowledgeRating]}
                min={1}
                max={5}
                step={1}
                onValueChange={([v]) => setKnowledgeRating(v)}
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>Poor</span>
                <span>Excellent</span>
              </div>
            </div>
            <p className="text-xs text-center font-medium text-primary">{knowledgeLabels[knowledgeRating - 1]}</p>
          </div>

          {/* Pace Rating */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Pace of Delivery</Label>
            <div className="px-2">
              <Slider
                value={[paceRating]}
                min={1}
                max={5}
                step={1}
                onValueChange={([v]) => setPaceRating(v)}
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>Too Slow</span>
                <span>Just Right</span>
                <span>Too Fast</span>
              </div>
            </div>
            <p className="text-xs text-center font-medium text-primary">{paceLabels[paceRating - 1]}</p>
          </div>

          {/* Engagement Rating */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Engagement & Interaction</Label>
            <div className="px-2">
              <Slider
                value={[engagementRating]}
                min={1}
                max={5}
                step={1}
                onValueChange={([v]) => setEngagementRating(v)}
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>Very Passive</span>
                <span>Highly Engaging</span>
              </div>
            </div>
            <p className="text-xs text-center font-medium text-primary">{engagementLabels[engagementRating - 1]}</p>
          </div>

          {/* Would Recommend */}
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-sm font-medium">Would you take another course with this instructor?</Label>
            </div>
            <Switch checked={wouldRecommend} onCheckedChange={setWouldRecommend} />
          </div>

          {/* Comment */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Additional Comments</Label>
            <Textarea
              placeholder="Share any additional thoughts about the teaching experience..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              className="text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Skip
            </Button>
            <Button
              onClick={() => submitMutation.mutate()}
              disabled={submitMutation.isPending}
            >
              {submitMutation.isPending ? "Submitting..." : "Submit Feedback"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
