import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Heart } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface WishlistButtonProps {
  itemType: "course" | "cms_product" | "learning_path";
  itemId: string;
  size?: "sm" | "icon";
  className?: string;
}

interface WishlistItem {
  wishlistId: string;
  userId: string;
  courseId: string | null;
  productId: string | null;
  pathId: string | null;
  createdAt: string;
}

export function WishlistButton({ itemType, itemId, size = "icon", className }: WishlistButtonProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [optimisticWishlisted, setOptimisticWishlisted] = useState<boolean | null>(null);

  const { data: wishlistItems } = useQuery<WishlistItem[]>({
    queryKey: ["/api/learner/wishlist"],
  });

  const isInWishlist = () => {
    if (optimisticWishlisted !== null) return optimisticWishlisted;
    if (!wishlistItems) return false;
    
    return wishlistItems.some((item) => {
      if (itemType === "course") return item.courseId === itemId;
      if (itemType === "cms_product") return item.productId === itemId;
      if (itemType === "learning_path") return item.pathId === itemId;
      return false;
    });
  };

  const addMutation = useMutation({
    mutationFn: async () => {
      const body: any = { itemType };
      if (itemType === "course") body.courseId = itemId;
      if (itemType === "cms_product") body.productId = itemId;
      if (itemType === "learning_path") body.pathId = itemId;
      return apiRequest("POST", "/api/learner/wishlist", body);
    },
    onMutate: () => {
      setOptimisticWishlisted(true);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/learner/wishlist"] });
      setOptimisticWishlisted(null);
      toast({
        title: "Added to saved items",
        description: "This item has been added to your saved list.",
      });
    },
    onError: () => {
      setOptimisticWishlisted(null);
      toast({
        title: "Failed to save",
        description: "Could not add to saved items. Please try again.",
        variant: "destructive",
      });
    },
  });

  const removeMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", `/api/learner/wishlist/item/${itemType}/${itemId}`);
    },
    onMutate: () => {
      setOptimisticWishlisted(false);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/learner/wishlist"] });
      setOptimisticWishlisted(null);
      toast({
        title: "Removed from saved items",
        description: "This item has been removed from your saved list.",
      });
    },
    onError: () => {
      setOptimisticWishlisted(null);
      toast({
        title: "Failed to remove",
        description: "Could not remove from saved items. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    
    if (addMutation.isPending || removeMutation.isPending) return;
    
    if (isInWishlist()) {
      removeMutation.mutate();
    } else {
      addMutation.mutate();
    }
  };

  const wishlisted = isInWishlist();
  const isPending = addMutation.isPending || removeMutation.isPending;

  return (
    <Button
      size={size}
      variant="ghost"
      className={cn(
        "bg-black/30 backdrop-blur-sm",
        wishlisted && "text-red-500",
        !wishlisted && "text-white",
        className
      )}
      onClick={handleClick}
      disabled={isPending}
      data-testid={`button-wishlist-${itemType}-${itemId}`}
      aria-label={wishlisted ? "Remove from saved items" : "Add to saved items"}
    >
      <Heart className={cn("h-4 w-4", wishlisted && "fill-current")} />
    </Button>
  );
}
