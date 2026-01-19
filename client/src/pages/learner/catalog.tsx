import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import type { Course, CMSProduct } from "@shared/schema";
import { Search, Clock, BookOpen, GraduationCap, Filter, Check, Sparkles, Tags, X, Heart, Layers, FileText, Zap, TrendingUp, Users, ArrowUpDown, CalendarPlus } from "lucide-react";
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

interface CatalogItem {
  id: string;
  title: string;
  description?: string | null;
  category?: string | null;
  level?: string | null;
  duration?: number | null;
  thumbnailUrl?: string | null;
  source: "course" | "cms";
  moduleCount?: number;
  unitCount?: number;
  tags?: string[];
  enrollmentCount?: number;
  createdAt?: string | null;
}

interface TrendingCourse {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  thumbnailUrl: string | null;
  enrollmentCount: number;
  difficultyLevel: string | null;
  durationMinutes: number | null;
}

export default function Catalog() {
  const [, navigate] = useLocation();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [level, setLevel] = useState<string>("all");
  const [contentType, setContentType] = useState<"all" | "courses" | "cms">("all");
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<"default" | "newest" | "popular">("default");
  const { toast } = useToast();

  const { data: courses, isLoading: coursesLoading } = useQuery<Course[]>({
    queryKey: ["/api/catalog"],
  });

  const { data: cmsProducts, isLoading: cmsLoading } = useQuery<CMSProduct[]>({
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

  const { data: trendingCourses, isLoading: trendingLoading } = useQuery<TrendingCourse[]>({
    queryKey: ["/api/catalog/trending"],
  });

  const isLoading = coursesLoading || cmsLoading;

  const { data: enrolledCourses } = useQuery<{ id: string }[]>({
    queryKey: ["/api/learner/courses"],
    select: (data: any[]) => data.map((c) => ({ id: c.id })),
  });

  const enrollMutation = useMutation({
    mutationFn: async (courseId: string) => {
      return apiRequest("POST", "/api/enrollments", { courseId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/learner/courses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learner/stats"] });
      toast({
        title: "Enrolled successfully",
        description: "You have been enrolled in the course.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Enrollment failed",
        description: error.message.includes("Already enrolled") 
          ? "You are already enrolled in this course." 
          : "Failed to enroll. Please try again.",
        variant: "destructive",
      });
    },
  });

  const allCatalogItems = useMemo<CatalogItem[]>(() => {
    const items: CatalogItem[] = [];
    
    if (courses) {
      items.push(...courses.map(c => ({
        id: c.id,
        title: c.title,
        description: c.description,
        category: c.category,
        level: c.difficultyLevel,
        duration: c.durationMinutes,
        thumbnailUrl: c.thumbnailUrl,
        source: "course" as const,
        moduleCount: (c as any).moduleCount,
        tags: c.tags || [],
        enrollmentCount: (c as any).enrollmentCount || 0,
        createdAt: (c as any).createdAt || null,
      })));
    }
    
    if (cmsProducts) {
      items.push(...cmsProducts.map(p => ({
        id: p.productId,
        title: p.title,
        description: p.shortDescription || p.longDescription,
        category: p.complianceCategory || "CMS Product",
        level: p.difficulty,
        duration: p.estimatedDurationMins,
        thumbnailUrl: null,
        source: "cms" as const,
        unitCount: (p as any).unitCount,
        tags: (p as any).tags || [],
        enrollmentCount: (p as any).enrollmentCount || 0,
        createdAt: p.createdAt ? String(p.createdAt) : null,
      })));
    }
    
    return items;
  }, [courses, cmsProducts]);

  const categories = useMemo(() => {
    const cats = new Set(allCatalogItems.map((c) => c.category).filter(Boolean));
    return Array.from(cats) as string[];
  }, [allCatalogItems]);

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

  const filteredCourses = useMemo(() => {
    return allCatalogItems.filter((item) => {
      const matchesSearch =
        !search ||
        item.title.toLowerCase().includes(search.toLowerCase()) ||
        item.description?.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = category === "all" || item.category === category;
      const matchesLevel = level === "all" || item.level === level;
      const matchesType = contentType === "all" || 
        (contentType === "courses" && item.source === "course") ||
        (contentType === "cms" && item.source === "cms");
      
      let matchesTopic = true;
      if (selectedTopics.length > 0) {
        if (item.source === "cms") {
          const productTopics = productTopicMap.get(item.id);
          matchesTopic = productTopics ? selectedTopics.some((t) => productTopics.has(t)) : false;
        } else {
          matchesTopic = false;
        }
      }
      
      let matchesSkill = true;
      if (selectedSkills.length > 0) {
        if (item.source === "cms") {
          const productSkills = productSkillMap.get(item.id);
          matchesSkill = productSkills ? selectedSkills.some((s) => productSkills.has(s)) : false;
        } else {
          matchesSkill = false;
        }
      }
      
      return matchesSearch && matchesCategory && matchesLevel && matchesType && matchesTopic && matchesSkill;
    });
  }, [allCatalogItems, search, category, level, contentType, selectedTopics, selectedSkills, productTopicMap, productSkillMap]);

  const sortedCourses = useMemo(() => {
    const sorted = [...filteredCourses];
    if (sortBy === "newest") {
      sorted.sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA;
      });
    } else if (sortBy === "popular") {
      sorted.sort((a, b) => (b.enrollmentCount || 0) - (a.enrollmentCount || 0));
    }
    return sorted;
  }, [filteredCourses, sortBy]);

  const isEnrolled = (courseId: string) => {
    return enrolledCourses?.some((c) => c.id === courseId) ?? false;
  };

  const formatDuration = (minutes?: number | null) => {
    if (!minutes) return null;
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  const handleEnroll = (e: React.MouseEvent, courseId: string) => {
    e.stopPropagation();
    enrollMutation.mutate(courseId);
  };

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Course Catalog" />

      <main className="flex-1 overflow-auto p-6 space-y-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search courses..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              data-testid="input-search-catalog"
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-40" data-testid="select-category">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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

        {trendingCourses && trendingCourses.length > 0 && !search && category === "all" && level === "all" && (
          <section className="mb-8" data-testid="most-popular-section">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="h-5 w-5 text-primary" />
              <h2 className="text-xl font-semibold">Most Popular</h2>
              <Badge variant="secondary" className="ml-2">Trending</Badge>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {trendingCourses.slice(0, 4).map((course) => {
                const enrolled = isEnrolled(course.id);
                return (
                  <Card
                    key={course.id}
                    className="overflow-hidden hover-elevate cursor-pointer group"
                    onClick={() => navigate(enrolled ? `/course/${course.id}` : `/course/${course.id}`)}
                    data-testid={`trending-course-${course.id}`}
                  >
                    <div className="relative aspect-video bg-gradient-to-br from-primary/20 to-primary/5">
                      {course.thumbnailUrl ? (
                        <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <BookOpen className="h-10 w-10 text-primary/40" />
                        </div>
                      )}
                      <div className="absolute top-2 right-2">
                        <Badge variant="default" className="gap-1" data-testid={`badge-enrollment-${course.id}`}>
                          <Users className="h-3 w-3" />
                          <span data-testid={`text-enrollment-count-${course.id}`}>{course.enrollmentCount.toLocaleString()}</span>
                        </Badge>
                      </div>
                    </div>
                    <div className="p-3">
                      <h3 className="font-medium text-sm line-clamp-2 group-hover:text-primary transition-colors" data-testid={`text-trending-title-${course.id}`}>
                        {course.title}
                      </h3>
                      <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        <span data-testid={`text-trending-duration-${course.id}`}>{formatDuration(course.durationMinutes)}</span>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </section>
        )}

        <div className="flex items-center justify-between gap-4 mb-4">
          <Tabs value={contentType} onValueChange={(v) => setContentType(v as typeof contentType)}>
            <TabsList>
              <TabsTrigger value="all" data-testid="tab-all-content">All</TabsTrigger>
              <TabsTrigger value="courses" data-testid="tab-courses">Courses</TabsTrigger>
              <TabsTrigger value="cms" data-testid="tab-cms">
                <Sparkles className="h-3.5 w-3.5 mr-1" />
                CMS Content
              </TabsTrigger>
            </TabsList>
          </Tabs>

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
        ) : sortedCourses.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
              <Filter className="h-10 w-10 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-1">No courses found</h3>
            <p className="text-muted-foreground text-center">
              Try adjusting your search or filters
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sortedCourses.map((item) => {
              const isCMSContent = item.source === "cms";
              const enrolled = !isCMSContent && isEnrolled(item.id);
              const handleClick = () => {
                if (isCMSContent) {
                  navigate(`/cms-product/${item.id}`);
                } else if (enrolled) {
                  navigate(`/course/${item.id}`);
                }
              };
              
              return (
                <Card
                  key={`${item.source}-${item.id}`}
                  className="overflow-hidden hover-elevate cursor-pointer group"
                  onClick={handleClick}
                  data-testid={`catalog-${item.source}-${item.id}`}
                >
                  <div className="relative aspect-video bg-gradient-to-br from-primary/20 to-primary/5">
                    {item.thumbnailUrl ? (
                      <img
                        src={item.thumbnailUrl}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        {isCMSContent ? (
                          <Sparkles className="h-12 w-12 text-primary/40" />
                        ) : (
                          <BookOpen className="h-12 w-12 text-primary/40" />
                        )}
                      </div>
                    )}
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      {item.level && (
                        <Badge className="capitalize">
                          {item.level}
                        </Badge>
                      )}
                      <MicrolearningBadge durationMinutes={item.duration} />
                    </div>
                    <div className="absolute top-3 right-3 flex items-center gap-2">
                      {isCMSContent && (
                        <Badge variant="secondary">
                          <Sparkles className="h-3 w-3 mr-1" />
                          CMS
                        </Badge>
                      )}
                      <WishlistButton
                        itemType={isCMSContent ? "cms_product" : "course"}
                        itemId={item.id}
                        size="icon"
                      />
                    </div>
                  </div>

                  <div className="p-4 space-y-3">
                    <div>
                      {item.category && (
                        <p className="text-xs font-medium text-primary uppercase tracking-wide mb-1">
                          {item.category}
                        </p>
                      )}
                      <h3 className="font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors">
                        {item.title}
                      </h3>
                    </div>

                    {item.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {item.description}
                      </p>
                    )}

                    {item.tags && item.tags.length > 0 && (
                      <SkillTags tags={item.tags} maxTags={3} size="sm" />
                    )}

                    <div className="flex items-center justify-between gap-4 pt-2">
                      <div className="flex items-center gap-3 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          <span>{formatDuration(item.duration) || "—"}</span>
                        </div>
                        {item.moduleCount !== undefined && item.moduleCount > 0 && (
                          <div className="flex items-center gap-1">
                            <Layers className="h-4 w-4" />
                            <span>{item.moduleCount} modules</span>
                          </div>
                        )}
                        {item.unitCount !== undefined && item.unitCount > 0 && (
                          <div className="flex items-center gap-1">
                            <FileText className="h-4 w-4" />
                            <span>{item.unitCount} units</span>
                          </div>
                        )}
                      </div>
                      {isCMSContent ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/cms-product/${item.id}`);
                          }}
                          data-testid={`button-view-cms-${item.id}`}
                        >
                          <BookOpen className="h-4 w-4 mr-1" />
                          View
                        </Button>
                      ) : enrolled ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/course/${item.id}`);
                          }}
                          data-testid={`button-view-${item.id}`}
                        >
                          <Check className="h-4 w-4 mr-1" />
                          Enrolled
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          onClick={(e) => handleEnroll(e, item.id)}
                          disabled={enrollMutation.isPending}
                          data-testid={`button-enroll-${item.id}`}
                        >
                          <GraduationCap className="h-4 w-4 mr-1" />
                          Enroll
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
