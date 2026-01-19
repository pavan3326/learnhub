import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { StarRating } from "./star-rating";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ThumbsUp, MessageSquare, Star } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface CourseReviewWithAuthor {
  reviewId: string;
  courseId: string;
  userId: string;
  rating: number;
  title: string | null;
  comment: string | null;
  helpfulCount: number;
  isApproved: boolean;
  createdAt: string;
  author: {
    id: string;
    name: string;
    avatarUrl: string | null;
  };
}

interface CourseRating {
  averageRating: number;
  totalReviews: number;
  distribution: { [key: number]: number };
}

interface CourseReviewsProps {
  courseId: string;
  isEnrolled?: boolean;
}

export function CourseReviews({ courseId, isEnrolled = false }: CourseReviewsProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [newRating, setNewRating] = useState(0);
  const [newTitle, setNewTitle] = useState("");
  const [newComment, setNewComment] = useState("");

  const { data: reviews, isLoading: reviewsLoading } = useQuery<CourseReviewWithAuthor[]>({
    queryKey: ["/api/courses", courseId, "reviews"],
  });

  const { data: rating } = useQuery<CourseRating>({
    queryKey: ["/api/courses", courseId, "rating"],
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/courses/${courseId}/reviews`, {
        rating: newRating,
        title: newTitle || null,
        comment: newComment || null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/courses", courseId, "reviews"] });
      queryClient.invalidateQueries({ queryKey: ["/api/courses", courseId, "rating"] });
      setShowReviewForm(false);
      setNewRating(0);
      setNewTitle("");
      setNewComment("");
      toast({
        title: "Review submitted",
        description: "Thank you for your feedback!",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to submit review",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const helpfulMutation = useMutation({
    mutationFn: async (reviewId: string) => {
      return apiRequest("POST", `/api/reviews/${reviewId}/helpful`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/courses", courseId, "reviews"] });
    },
  });

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (newRating === 0) {
      toast({
        title: "Rating required",
        description: "Please select a star rating.",
        variant: "destructive",
      });
      return;
    }
    submitMutation.mutate();
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <Card className="p-6" data-testid="course-reviews-section">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <MessageSquare className="h-5 w-5" />
          Ratings & Reviews
        </h2>
        {isEnrolled && !showReviewForm && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowReviewForm(true)}
            data-testid="button-write-review"
          >
            <Star className="h-4 w-4 mr-1" />
            Write a Review
          </Button>
        )}
      </div>

      {rating && rating.totalReviews > 0 && (
        <div className="flex items-start gap-6 mb-6 p-4 bg-muted/50 rounded-lg">
          <div className="text-center">
            <div className="text-4xl font-bold" data-testid="average-rating">
              {rating.averageRating.toFixed(1)}
            </div>
            <StarRating rating={rating.averageRating} size="sm" className="mt-1" />
            <div className="text-sm text-muted-foreground mt-1">
              {rating.totalReviews} {rating.totalReviews === 1 ? "review" : "reviews"}
            </div>
          </div>
          <div className="flex-1 space-y-1">
            {[5, 4, 3, 2, 1].map((stars) => {
              const count = rating.distribution[stars] || 0;
              const percentage = rating.totalReviews > 0 ? (count / rating.totalReviews) * 100 : 0;
              return (
                <div key={stars} className="flex items-center gap-2 text-sm">
                  <span className="w-3">{stars}</span>
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-400 rounded-full transition-all"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <span className="w-8 text-muted-foreground text-right">{count}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {showReviewForm && (
        <form onSubmit={handleSubmitReview} className="mb-6 p-4 border rounded-lg space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Your Rating</label>
            <StarRating
              rating={newRating}
              size="lg"
              interactive
              onRatingChange={setNewRating}
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-2 block">Title (optional)</label>
            <Input
              placeholder="Summarize your experience"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              data-testid="input-review-title"
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-2 block">Your Review (optional)</label>
            <Textarea
              placeholder="Share your thoughts about this course..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              rows={4}
              data-testid="input-review-comment"
            />
          </div>
          <div className="flex gap-2">
            <Button
              type="submit"
              disabled={submitMutation.isPending}
              data-testid="button-submit-review"
            >
              {submitMutation.isPending ? "Submitting..." : "Submit Review"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowReviewForm(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}

      {reviewsLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      ) : reviews && reviews.length > 0 ? (
        <div className="space-y-4">
          {reviews.map((review) => (
            <div
              key={review.reviewId}
              className="p-4 border rounded-lg"
              data-testid={`review-${review.reviewId}`}
            >
              <div className="flex items-start gap-3">
                <Avatar className="h-10 w-10">
                  {review.author.avatarUrl && (
                    <AvatarImage src={review.author.avatarUrl} alt={review.author.name} />
                  )}
                  <AvatarFallback>{getInitials(review.author.name)}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium">{review.author.name}</span>
                    <span className="text-sm text-muted-foreground">
                      {formatDistanceToNow(new Date(review.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                  <StarRating rating={review.rating} size="sm" className="mb-2" />
                  {review.title && (
                    <h4 className="font-medium mb-1">{review.title}</h4>
                  )}
                  {review.comment && (
                    <p className="text-sm text-muted-foreground mb-2">{review.comment}</p>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground"
                    onClick={() => helpfulMutation.mutate(review.reviewId)}
                    disabled={helpfulMutation.isPending}
                    data-testid={`button-helpful-${review.reviewId}`}
                  >
                    <ThumbsUp className="h-3 w-3 mr-1" />
                    Helpful ({review.helpfulCount})
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-muted-foreground">
          <MessageSquare className="h-10 w-10 mx-auto mb-2 opacity-50" />
          <p>No reviews yet</p>
          {isEnrolled && !showReviewForm && (
            <p className="text-sm mt-1">Be the first to share your experience!</p>
          )}
        </div>
      )}
    </Card>
  );
}
