import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import type { CMSProduct, CMSProductEnrollment } from "@shared/schema";
import { Search, Clock, BookOpen, Filter, Tags, X, Sparkles, TrendingUp, Users, ArrowUpDown, CalendarPlus } from "lucide-react";
import { PageTransition, StaggerContainer, StaggerItem } from "@/components/motion";
import { WishlistButton } from "@/components/wishlist-button";
import { SkillTags } from "@/components/skill-tags";
import { MicrolearningBadge } from "@/components/microlearning-badge";
import { useState, useMemo } from "react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface Topic {
  topicId: string;
  name: string;
  description: string | null;
}

interface Skill {
  skillId: string;
  name: string;
  description: string | null;
}

interface CatalogProduct {
  productId: string;
  productKey: string;
  title: string;
  shortDescription: string | null;
  longDescription: string | null;
  difficulty: string | null;
  estimatedDurationMins: number | null;
  thumbnailAssetId: string | null;
  thumbnailUrl: string | null;
  createdAt: Date | string | null;
  tags?: string[] | null;
  enrollmentCount?: number;
}

export default function Catalog() {
  const [, navigate] = useLocation();
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState<string>("all");
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<"default" | "newest" | "popular">("default");
  const { toast } = useToast();

  const { data: cmsProducts, isLoading } = useQuery<CatalogProduct[]>({
    queryKey: ["/api/learner/cms-products"],
  });

  const { data: topics } = useQuery<Topic[]>({
    queryKey: ["/api/cms/topics"],
  });

  const { data: skills } = useQuery<Skill[]>({
    queryKey: ["/api/cms/skills"],
  });

  const { data: productTopicLinks } = useQuery<{ productId: string; topicId: string }[]>({
    queryKey: ["/api/cms/product-topic-links"],
    enabled: selectedTopics.length > 0,
  });

  const { data: productSkillLinks } = useQuery<{ productId: string; skillId: string }[]>({
    queryKey: ["/api/cms/product-skill-links"],
    enabled: selectedSkills.length > 0,
  });

  const { data: enrolledProducts } = useQuery<CMSProductEnrollment[]>({
    queryKey: ["/api/learner/product-enrollments"],
  });

  const enrollMutation = useMutation({
    mutationFn: async (productId: string) => {
      return apiRequest("POST", "/api/learner/product-enrollments", { productId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/learner/product-enrollments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learner/stats"] });
      toast({
        title: "Enrolled successfully",
        description: "You have been enrolled in this product.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Enrollment failed",
        description: error.message.includes("Already enrolled") 
          ? "You are already enrolled in this product." 
          : "Failed to enroll. Please try again.",
        variant: "destructive",
      });
    },
  });

  const productTopicMap = useMemo(() => {
    const map = new Map<string, Set<string>>();
    (productTopicLinks || []).forEach((link) => {
      if (!map.has(link.productId)) map.set(link.productId, new Set());
      map.get(link.productId)!.add(link.topicId);
    });
    return map;
  }, [productTopicLinks]);

  const productSkillMap = useMemo(() => {
    const map = new Map<string, Set<string>>();
    (productSkillLinks || []).forEach((link) => {
      if (!map.has(link.productId)) map.set(link.productId, new Set());
      map.get(link.productId)!.add(link.skillId);
    });
    return map;
  }, [productSkillLinks]);

  const filteredProducts = useMemo(() => {
    if (!cmsProducts) return [];
    
    return cmsProducts.filter((product) => {
      const matchesSearch =
        !search ||
        product.title.toLowerCase().includes(search.toLowerCase()) ||
        product.shortDescription?.toLowerCase().includes(search.toLowerCase()) ||
        product.longDescription?.toLowerCase().includes(search.toLowerCase());
      const matchesLevel = level === "all" || product.difficulty === level;
      
      let matchesTopic = true;
      if (selectedTopics.length > 0) {
        const productTopics = productTopicMap.get(product.productId);
        matchesTopic = productTopics ? selectedTopics.some((t) => productTopics.has(t)) : false;
      }
      
      let matchesSkill = true;
      if (selectedSkills.length > 0) {
        const productSkills = productSkillMap.get(product.productId);
        matchesSkill = productSkills ? selectedSkills.some((s) => productSkills.has(s)) : false;
      }
      
      return matchesSearch && matchesLevel && matchesTopic && matchesSkill;
    });
  }, [cmsProducts, search, level, selectedTopics, selectedSkills, productTopicMap, productSkillMap]);

  const sortedProducts = useMemo(() => {
    const sorted = [...filteredProducts];
    if (sortBy === "newest") {
      sorted.sort((a, b) => {
        const dateA = a.createdAt ? new Date(String(a.createdAt)).getTime() : 0;
        const dateB = b.createdAt ? new Date(String(b.createdAt)).getTime() : 0;
        return dateB - dateA;
      });
    } else if (sortBy === "popular") {
      sorted.sort((a, b) => ((b as any).enrollmentCount || 0) - ((a as any).enrollmentCount || 0));
    }
    return sorted;
  }, [filteredProducts, sortBy]);

  const trendingProducts = useMemo(() => {
    if (!cmsProducts) return [];
    return [...cmsProducts]
      .sort((a, b) => ((b as any).enrollmentCount || 0) - ((a as any).enrollmentCount || 0))
      .slice(0, 4);
  }, [cmsProducts]);

  const isEnrolled = (productId: string) => {
    return enrolledProducts?.some((e) => e.productId === productId) ?? false;
  };

  const formatDuration = (minutes?: number | null) => {
    if (!minutes) return null;
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  const handleEnroll = (e: React.MouseEvent, productId: string) => {
    e.stopPropagation();
    enrollMutation.mutate(productId);
  };

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Product Catalog" />

      <main className="flex-1 overflow-auto p-6 space-y-6">
        <PageTransition>
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              data-testid="input-search-catalog"
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <Select value={level} onValueChange={setLevel}>
              <SelectTrigger className="w-36" data-testid="select-level">
                <SelectValue placeholder="Level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Levels</SelectItem>
                <SelectItem value="beginner">Beginner</SelectItem>
                <SelectItem value="intermediate">Intermediate</SelectItem>
                <SelectItem value="advanced">Advanced</SelectItem>
              </SelectContent>
            </Select>
            
            {topics && topics.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="gap-2" data-testid="button-filter-topics">
                    <Tags className="h-4 w-4" />
                    Topics
                    {selectedTopics.length > 0 && (
                      <Badge variant="secondary" className="ml-1">
                        {selectedTopics.length}
                      </Badge>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>Filter by Topics</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {topics.map((topic) => (
                    <DropdownMenuCheckboxItem
                      key={topic.topicId}
                      checked={selectedTopics.includes(topic.topicId)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setSelectedTopics([...selectedTopics, topic.topicId]);
                        } else {
                          setSelectedTopics(selectedTopics.filter((t) => t !== topic.topicId));
                        }
                      }}
                    >
                      {topic.name}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            
            {skills && skills.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="gap-2" data-testid="button-filter-skills">
                    <Filter className="h-4 w-4" />
                    Skills
                    {selectedSkills.length > 0 && (
                      <Badge variant="secondary" className="ml-1">
                        {selectedSkills.length}
                      </Badge>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>Filter by Skills</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {skills.map((skill) => (
                    <DropdownMenuCheckboxItem
                      key={skill.skillId}
                      checked={selectedSkills.includes(skill.skillId)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setSelectedSkills([...selectedSkills, skill.skillId]);
                        } else {
                          setSelectedSkills(selectedSkills.filter((s) => s !== skill.skillId));
                        }
                      }}
                    >
                      {skill.name}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
        
        {(selectedTopics.length > 0 || selectedSkills.length > 0) && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">Active filters:</span>
            {selectedTopics.map((topicId) => {
              const topic = topics?.find((t) => t.topicId === topicId);
              return (
                <Badge key={topicId} variant="secondary" className="gap-1">
                  {topic?.name || topicId}
                  <button
                    onClick={() => setSelectedTopics(selectedTopics.filter((t) => t !== topicId))}
                    className="ml-1 hover:text-destructive"
                    aria-label={`Remove ${topic?.name} filter`}
                    data-testid={`button-remove-topic-${topicId}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              );
            })}
            {selectedSkills.map((skillId) => {
              const skill = skills?.find((s) => s.skillId === skillId);
              return (
                <Badge key={skillId} variant="outline" className="gap-1">
                  {skill?.name || skillId}
                  <button
                    onClick={() => setSelectedSkills(selectedSkills.filter((s) => s !== skillId))}
                    className="ml-1 hover:text-destructive"
                    aria-label={`Remove ${skill?.name} filter`}
                    data-testid={`button-remove-skill-${skillId}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              );
            })}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSelectedTopics([]);
                setSelectedSkills([]);
              }}
              data-testid="button-clear-filters"
            >
              Clear all
            </Button>
          </div>
        )}

        {trendingProducts.length > 0 && !search && level === "all" && selectedTopics.length === 0 && selectedSkills.length === 0 && (
          <section className="mb-8" data-testid="most-popular-section">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="h-5 w-5 text-primary" />
              <h2 className="text-xl font-semibold">Most Popular</h2>
              <Badge variant="secondary" className="ml-2">Trending</Badge>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {trendingProducts.map((product) => {
                const enrolled = isEnrolled(product.productId);
                return (
                  <Card
                    key={product.productId}
                    className="overflow-hidden hover-elevate cursor-pointer group"
                    onClick={() => navigate(`/learn/product/${product.productId}`)}
                    data-testid={`trending-product-${product.productId}`}
                  >
                    <div className="relative aspect-video bg-gradient-to-br from-primary/20 to-primary/5">
                      <div className="absolute inset-0 flex items-center justify-center">
                        {product.thumbnailUrl ? (
                          <img src={product.thumbnailUrl} alt={product.title} className="w-full h-full object-cover" />
                        ) : (
                          <Sparkles className="h-10 w-10 text-primary/40" />
                        )}
                      </div>
                      <div className="absolute top-2 right-2">
                        <Badge variant="default" className="gap-1" data-testid={`badge-enrollment-${product.productId}`}>
                          <Users className="h-3 w-3" />
                          <span data-testid={`text-enrollment-count-${product.productId}`}>
                            {((product as any).enrollmentCount || 0).toLocaleString()}
                          </span>
                        </Badge>
                      </div>
                      {enrolled && (
                        <div className="absolute top-2 left-2">
                          <Badge variant="secondary" data-testid={`badge-enrolled-${product.productId}`}>
                            Enrolled
                          </Badge>
                        </div>
                      )}
                    </div>
                    <div className="p-3">
                      <h3 className="font-medium text-sm line-clamp-2 group-hover:text-primary transition-colors" data-testid={`text-trending-title-${product.productId}`}>
                        {product.title}
                      </h3>
                      <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                        {product.estimatedDurationMins && (
                          <>
                            <Clock className="h-3 w-3" />
                            <span data-testid={`text-trending-duration-${product.productId}`}>
                              {formatDuration(product.estimatedDurationMins)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </section>
        )}

        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="text-lg font-semibold">
            All Products
            {sortedProducts.length > 0 && (
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                ({sortedProducts.length} {sortedProducts.length === 1 ? 'product' : 'products'})
              </span>
            )}
          </h2>

          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground hidden sm:inline">Sort by:</span>
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
              <SelectTrigger className="w-36" data-testid="select-sort">
                <ArrowUpDown className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default" data-testid="sort-default">Default</SelectItem>
                <SelectItem value="newest" data-testid="sort-newest">
                  <span className="flex items-center gap-1">
                    <CalendarPlus className="h-3.5 w-3.5" />
                    Recently Added
                  </span>
                </SelectItem>
                <SelectItem value="popular" data-testid="sort-popular">
                  <span className="flex items-center gap-1">
                    <TrendingUp className="h-3.5 w-3.5" />
                    Most Popular
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-72" />
            ))}
          </div>
        ) : sortedProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
              <Filter className="h-10 w-10 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-1">No products found</h3>
            <p className="text-muted-foreground text-center">
              Try adjusting your search or filters
            </p>
          </div>
        ) : (
          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sortedProducts.map((product) => {
              const enrolled = isEnrolled(product.productId);
              
              return (
                <StaggerItem key={product.productId}>
                <Card
                  className="overflow-hidden hover-elevate cursor-pointer group transition-shadow hover:shadow-lg"
                  onClick={() => navigate(`/learn/product/${product.productId}`)}
                  data-testid={`catalog-product-${product.productId}`}
                >
                  <div className="relative aspect-video bg-gradient-to-br from-primary/20 to-primary/5">
                    <div className="absolute inset-0 flex items-center justify-center">
                      {product.thumbnailUrl ? (
                        <img src={product.thumbnailUrl} alt={product.title} className="w-full h-full object-cover" />
                      ) : (
                        <Sparkles className="h-12 w-12 text-primary/40" />
                      )}
                    </div>

                    {(product as any).tags && (product as any).tags.length > 0 && (
                      <SkillTags tags={(product as any).tags} maxTags={3} size="sm" />
                    )}

                    <MicrolearningBadge durationMinutes={product.estimatedDurationMins} />

                    <div className="absolute top-2 right-2 flex gap-1">
                      <WishlistButton
                        itemType="cms_product"
                        itemId={product.productId}
                        size="sm"
                      />
                    </div>
                  </div>
                  <div className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-medium line-clamp-2 group-hover:text-primary transition-colors" data-testid={`text-product-title-${product.productId}`}>
                        {product.title}
                      </h3>
                      {enrolled && (
                        <Badge variant="secondary" className="shrink-0" data-testid={`badge-enrolled-${product.productId}`}>
                          Enrolled
                        </Badge>
                      )}
                    </div>

                    <p className="text-sm text-muted-foreground line-clamp-2" data-testid={`text-product-description-${product.productId}`}>
                      {product.shortDescription || product.longDescription || "No description available"}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-2">
                      <div className="flex items-center gap-3 text-sm text-muted-foreground">
                        {product.estimatedDurationMins && (
                          <span className="flex items-center gap-1" data-testid={`text-product-duration-${product.productId}`}>
                            <Clock className="h-4 w-4" />
                            {formatDuration(product.estimatedDurationMins)}
                          </span>
                        )}
                        {product.difficulty && (
                          <Badge variant="outline" className="capitalize" data-testid={`badge-difficulty-${product.productId}`}>
                            {product.difficulty}
                          </Badge>
                        )}
                      </div>

                      {!enrolled && (
                        <Button
                          size="sm"
                          onClick={(e) => handleEnroll(e, product.productId)}
                          disabled={enrollMutation.isPending}
                          data-testid={`button-enroll-${product.productId}`}
                        >
                          {enrollMutation.isPending ? "Enrolling..." : "Enroll"}
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        )}
        </PageTransition>
      </main>
    </div>
  );
}
