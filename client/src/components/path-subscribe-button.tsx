import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Bell, BellOff } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface PathSubscribeButtonProps {
  pathId: string;
  variant?: "default" | "outline" | "ghost";
  size?: "sm" | "default";
  className?: string;
  showLabel?: boolean;
}

interface PathSubscription {
  subscriptionId: string;
  userId: string;
  pathId: string;
  createdAt: string;
}

export function PathSubscribeButton({
  pathId,
  variant = "outline",
  size = "sm",
  className,
  showLabel = true,
}: PathSubscribeButtonProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: subscriptions } = useQuery<PathSubscription[]>({
    queryKey: ["/api/learner/path-subscriptions"],
  });

  const isSubscribed = subscriptions?.some((s) => s.pathId === pathId) ?? false;

  const subscribeMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/learner/path-subscriptions", { pathId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/learner/path-subscriptions"] });
      toast({
        title: "Subscribed to path",
        description: "You'll be notified about updates to this learning path.",
      });
    },
    onError: () => {
      toast({
        title: "Subscription failed",
        description: "Could not subscribe to the path. Please try again.",
        variant: "destructive",
      });
    },
  });

  const unsubscribeMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", `/api/learner/path-subscriptions/${pathId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/learner/path-subscriptions"] });
      toast({
        title: "Unsubscribed from path",
        description: "You'll no longer receive updates for this learning path.",
      });
    },
    onError: () => {
      toast({
        title: "Failed to unsubscribe",
        description: "Could not unsubscribe from the path. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    
    if (subscribeMutation.isPending || unsubscribeMutation.isPending) return;
    
    if (isSubscribed) {
      unsubscribeMutation.mutate();
    } else {
      subscribeMutation.mutate();
    }
  };

  const isPending = subscribeMutation.isPending || unsubscribeMutation.isPending;

  return (
    <Button
      size={size}
      variant={isSubscribed ? "secondary" : variant}
      className={cn("gap-1", className)}
      onClick={handleClick}
      disabled={isPending}
      data-testid={`button-subscribe-path-${pathId}`}
      aria-label={isSubscribed ? "Unsubscribe from path" : "Subscribe to path"}
    >
      {isSubscribed ? (
        <>
          <BellOff className="h-4 w-4" />
          {showLabel && "Subscribed"}
        </>
      ) : (
        <>
          <Bell className="h-4 w-4" />
          {showLabel && "Subscribe"}
        </>
      )}
    </Button>
  );
}
