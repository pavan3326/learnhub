import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import type { Course, CMSProduct, CMSLearningPath } from "@shared/schema";
import { Heart, Clock, BookOpen, GraduationCap, Sparkles, Trash2, Bookmark } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface WishlistItem {
  wishlistId: string;
  userId: string;
  courseId: string | null;
  productId: string | null;
  pathId: string | null;
  createdAt: string;
}

export default function SavedItems() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: wishlistItems, isLoading: wishlistLoading } = useQuery<WishlistItem[]>({
    queryKey: ["/api/learner/wishlist"],
  });

  const { data: allCourses } = useQuery<Course[]>({
    queryKey: ["/api/catalog"],
  });

  const { data: allProducts } = useQuery<CMSProduct[]>({
    queryKey: ["/api/learner/cms-products"],
  });

  const { data: allPaths } = useQuery<CMSLearningPath[]>({
    queryKey: ["/api/learner/cms-paths"],
  });

  const removeMutation = useMutation({
    mutationFn: async (params: { itemType: string; itemId: string }) => {
      return apiRequest("DELETE", `/api/learner/wishlist/item/${params.itemType}/${params.itemId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/learner/wishlist"] });
      toast({
        title: "Removed from saved items",
        description: "The item has been removed from your list.",
      });
    },
    onError: () => {
      toast({
        title: "Failed to remove",
        description: "Could not remove the item. Please try again.",
        variant: "destructive",
      });
    },
  });

  const formatDuration = (minutes?: number | null) => {
    if (!minutes) return null;
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  const getSavedCourses = () => {
    if (!wishlistItems || !allCourses) return [];
    const courseIds = wishlistItems
      .filter((w) => w.courseId)
      .map((w) => w.courseId);
    return allCourses.filter((c) => courseIds.includes(c.id));
  };

  const getSavedProducts = () => {
    if (!wishlistItems || !allProducts) return [];
    const productIds = wishlistItems
      .filter((w) => w.productId)
      .map((w) => w.productId);
    return allProducts.filter((p) => productIds.includes(p.productId));
  };

  const getSavedPaths = () => {
    if (!wishlistItems || !allPaths) return [];
    const pathIds = wishlistItems
      .filter((w) => w.pathId)
      .map((w) => w.pathId);
    return allPaths.filter((p) => pathIds.includes(p.pathId));
  };

  const savedCourses = getSavedCourses();
  const savedProducts = getSavedProducts();
  const savedPaths = getSavedPaths();
  const totalSaved = savedCourses.length + savedProducts.length + savedPaths.length;

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Saved Items" />

      <main className="flex-1 overflow-auto p-6 space-y-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
            <Heart className="h-6 w-6 text-red-500" />
          </div>
          <div>
            <h2 className="text-xl font-semibold" data-testid="text-saved-count">
              {totalSaved} Saved {totalSaved === 1 ? "Item" : "Items"}
            </h2>
            <p className="text-sm text-muted-foreground">
              Content you've saved to review later
            </p>
          </div>
        </div>

        {wishlistLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-72" />
            ))}
          </div>
        ) : totalSaved === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
              <Bookmark className="h-10 w-10 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-1">No saved items yet</h3>
            <p className="text-muted-foreground text-center mb-4">
              Browse the catalog and click the heart icon to save items for later
            </p>
            <Button onClick={() => navigate("/catalog")} data-testid="button-browse-catalog">
              Browse Catalog
            </Button>
          </div>
        ) : (
          <div className="space-y-8">
            {savedCourses.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <BookOpen className="h-5 w-5" />
                  Courses ({savedCourses.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {savedCourses.map((course) => (
                    <Card
                      key={course.id}
                      className="overflow-hidden hover-elevate cursor-pointer group"
                      onClick={() => navigate(`/course/${course.id}`)}
                      data-testid={`saved-course-${course.id}`}
                    >
                      <div className="relative aspect-video bg-gradient-to-br from-primary/20 to-primary/5">
                        {course.thumbnailUrl ? (
                          <img
                            src={course.thumbnailUrl}
                            alt={course.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <BookOpen className="h-12 w-12 text-primary/40" />
                          </div>
                        )}
                        {course.category && (
                          <Badge className="absolute top-3 left-3 capitalize">
                            {course.category}
                          </Badge>
                        )}
                        <Button
                          size="icon"
                          variant="ghost"
                          className="absolute top-3 right-3 bg-black/30 backdrop-blur-sm hover:bg-black/50 text-red-500 hover:text-red-400"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeMutation.mutate({ itemType: "course", itemId: course.id });
                          }}
                          data-testid={`button-remove-course-${course.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="p-4 space-y-2">
                        {course.category && (
                          <p className="text-xs font-medium text-primary uppercase tracking-wide">
                            {course.category}
                          </p>
                        )}
                        <h3 className="font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors">
                          {course.title}
                        </h3>
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Clock className="h-4 w-4" />
                          <span>{formatDuration(course.estimatedCompletionHours ? course.estimatedCompletionHours * 60 : null) || "—"}</span>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {savedProducts.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <Sparkles className="h-5 w-5" />
                  CMS Products ({savedProducts.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {savedProducts.map((product) => (
                    <Card
                      key={product.productId}
                      className="overflow-hidden hover-elevate cursor-pointer group"
                      onClick={() => navigate(`/learn/product/${product.productId}`)}
                      data-testid={`saved-product-${product.productId}`}
                    >
                      <div className="relative aspect-video bg-gradient-to-br from-primary/20 to-primary/5">
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Sparkles className="h-12 w-12 text-primary/40" />
                        </div>
                        <Badge className="absolute top-3 left-3" variant="secondary">
                          <Sparkles className="h-3 w-3 mr-1" />
                          CMS
                        </Badge>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="absolute top-3 right-3 bg-black/30 backdrop-blur-sm hover:bg-black/50 text-red-500 hover:text-red-400"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeMutation.mutate({ itemType: "cms_product", itemId: product.productId });
                          }}
                          data-testid={`button-remove-product-${product.productId}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="p-4 space-y-2">
                        <h3 className="font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors">
                          {product.title}
                        </h3>
                        {product.shortDescription && (
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {product.shortDescription}
                          </p>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {savedPaths.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <GraduationCap className="h-5 w-5" />
                  Learning Paths ({savedPaths.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {savedPaths.map((path) => (
                    <Card
                      key={path.pathId}
                      className="overflow-hidden hover-elevate cursor-pointer group"
                      onClick={() => navigate(`/path/${path.pathId}`)}
                      data-testid={`saved-path-${path.pathId}`}
                    >
                      <div className="relative aspect-video bg-gradient-to-br from-primary/20 to-primary/5">
                        <div className="absolute inset-0 flex items-center justify-center">
                          <GraduationCap className="h-12 w-12 text-primary/40" />
                        </div>
                        <Badge className="absolute top-3 left-3">
                          Learning Path
                        </Badge>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="absolute top-3 right-3 bg-black/30 backdrop-blur-sm hover:bg-black/50 text-red-500 hover:text-red-400"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeMutation.mutate({ itemType: "learning_path", itemId: path.pathId });
                          }}
                          data-testid={`button-remove-path-${path.pathId}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="p-4 space-y-2">
                        <h3 className="font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors">
                          {path.title}
                        </h3>
                        {path.description && (
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {path.description}
                          </p>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
