import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Course, CMSProduct, CMSLearningPath } from "@shared/schema";
import { Heart, Clock, BookOpen, GraduationCap, Sparkles, Trash2, Bookmark, Route } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { ProductThumbnail } from "@/components/product-thumbnail";
import { EmptyState } from "@/components/empty-state";
import { PageTransition, StaggerContainer, StaggerItem } from "@/components/motion";
import { useToast } from "@/hooks/use-toast";
import { formatDuration } from "@/lib/utils";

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

      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
        <PageTransition>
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
              <div key={i} className="h-72 skeleton-shimmer rounded-xl" />
            ))}
          </div>
        ) : totalSaved === 0 ? (
          <EmptyState
            title="No saved items yet"
            description="Found something interesting? Tap the heart icon on any course or path to save it for later."
            variant="default"
            suggestions={[
              { icon: GraduationCap, label: "Browse Catalog", description: "Discover courses to save", onClick: () => navigate("/catalog") },
              { icon: Route, label: "Learning Paths", description: "Explore structured paths", onClick: () => navigate("/paths") },
            ]}
          />
        ) : (
          <div className="space-y-8">
            {savedCourses.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <BookOpen className="h-5 w-5" />
                  Courses ({savedCourses.length})
                </h3>
                <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {savedCourses.map((course) => (
                    <StaggerItem key={course.id}><Card
                      key={course.id}
                      className="overflow-hidden hover-elevate cursor-pointer group"
                      onClick={() => navigate(`/course/${course.id}`)}
                      data-testid={`saved-course-${course.id}`}
                    >
                      <div className="relative">
                        <ProductThumbnail title={course.title} thumbnailUrl={course.thumbnailUrl} />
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
                    </Card></StaggerItem>
                  ))}
                </StaggerContainer>
              </div>
            )}

            {savedProducts.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <Sparkles className="h-5 w-5" />
                  CMS Products ({savedProducts.length})
                </h3>
                <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {savedProducts.map((product) => (
                    <StaggerItem key={product.productId}><Card
                      key={product.productId}
                      className="overflow-hidden hover-elevate cursor-pointer group"
                      onClick={() => navigate(`/learn/product/${product.productId}`)}
                      data-testid={`saved-product-${product.productId}`}
                    >
                      <div className="relative">
                        <ProductThumbnail title={product.title} />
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
                    </Card></StaggerItem>
                  ))}
                </StaggerContainer>
              </div>
            )}

            {savedPaths.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <GraduationCap className="h-5 w-5" />
                  Learning Paths ({savedPaths.length})
                </h3>
                <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {savedPaths.map((lPath) => (
                    <StaggerItem key={lPath.pathId}><Card
                      className="overflow-hidden hover-elevate cursor-pointer group"
                      onClick={() => navigate(`/path/${lPath.pathId}`)}
                      data-testid={`saved-path-${lPath.pathId}`}
                    >
                      <div className="relative h-36 bg-gradient-to-br from-primary/20 via-primary/10 to-accent/20 flex items-center justify-center">
                        <Route className="h-10 w-10 text-primary/40" />
                        <Badge className="absolute top-3 left-3">
                          Learning Path
                        </Badge>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="absolute top-3 right-3 bg-black/30 backdrop-blur-sm hover:bg-black/50 text-red-500 hover:text-red-400"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeMutation.mutate({ itemType: "learning_path", itemId: lPath.pathId });
                          }}
                          data-testid={`button-remove-path-${lPath.pathId}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="p-4 space-y-2">
                        <h3 className="font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors">
                          {lPath.title}
                        </h3>
                        {lPath.description && (
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {lPath.description}
                          </p>
                        )}
                      </div>
                    </Card></StaggerItem>
                  ))}
                </StaggerContainer>
              </div>
            )}
          </div>
        )}
        </PageTransition>
      </main>
    </div>
  );
}
