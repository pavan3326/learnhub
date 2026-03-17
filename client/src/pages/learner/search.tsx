import { useState, useEffect, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search as SearchIcon, BookOpen, Package, FileText, Loader2, Route, ClipboardCheck, Clock, X, Sparkles, Tag, TrendingUp, Lightbulb } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { TopBar } from "@/components/top-bar";

interface SearchResults {
  courses: Array<{
    id: string;
    title: string;
    description: string | null;
    category: string | null;
    tags?: string[] | null;
  }>;
  products: Array<{
    productId: string;
    title: string;
    shortDescription: string | null;
    tags?: string[] | null;
  }>;
  units: Array<{
    unitId: string;
    title: string;
    summary: string | null;
    unitType?: string;
    tags?: any;
  }>;
  paths: Array<{
    pathId: string;
    title: string;
    description: string | null;
  }>;
  assessments: Array<{
    assessmentId: string;
    title: string;
    description: string | null;
  }>;
}

interface SearchSuggestions {
  categories: string[];
  tags: string[];
  popularTopics: string[];
}

export default function Search() {
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("recentSearches") || "[]");
    } catch { return []; }
  });

  // Auto-debounce: search triggers automatically after 400ms of typing
  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setDebouncedQuery("");
      return;
    }
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Save to recent searches when debounced query changes
  useEffect(() => {
    if (debouncedQuery.length >= 2) {
      setRecentSearches((prev) => {
        const updated = [debouncedQuery, ...prev.filter((s) => s !== debouncedQuery)].slice(0, 8);
        localStorage.setItem("recentSearches", JSON.stringify(updated));
        return updated;
      });
    }
  }, [debouncedQuery]);

  const clearRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem("recentSearches");
  };

  const { data: results, isLoading, isFetching } = useQuery<SearchResults>({
    queryKey: [`/api/search?q=${encodeURIComponent(debouncedQuery)}`],
    enabled: debouncedQuery.length >= 2,
  });

  // Fetch suggestions for empty-state topics
  const { data: suggestions } = useQuery<SearchSuggestions>({
    queryKey: ["/api/search/suggestions"],
    staleTime: 5 * 60 * 1000,
  });

  const totalResults = results 
    ? results.courses.length + results.products.length + results.units.length + (results.paths?.length || 0) + (results.assessments?.length || 0)
    : 0;

  // Highlight matching terms in text
  const highlightMatch = (text: string) => {
    if (!debouncedQuery || debouncedQuery.length < 2) return text;
    try {
      const escapedQuery = debouncedQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(`(${escapedQuery})`, "gi");
      const parts = text.split(regex);
      return parts.map((part, i) =>
        regex.test(part) ? <mark key={i} className="bg-yellow-200 dark:bg-yellow-800 rounded px-0.5">{part}</mark> : part
      );
    } catch {
      return text;
    }
  };

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Search" />
      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">

      <div className="relative">
        <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Start typing to search courses, products, and content..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 pr-10"
          data-testid="input-search"
          autoFocus
          aria-label="Search courses, products, and content"
          role="searchbox"
        />
        {searchQuery && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
            onClick={() => { setSearchQuery(""); setDebouncedQuery(""); }}
            data-testid="button-clear-search"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        )}
        {isFetching && (
          <Loader2 className="absolute right-10 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
        )}
      </div>

      {searchQuery.length === 1 && (
        <p className="text-xs text-muted-foreground">Type at least 2 characters to search</p>
      )}

      {debouncedQuery && (
        <div className="text-sm text-muted-foreground" role="status" aria-live="polite">
          {isLoading ? (
            "Searching..."
          ) : (
            `Found ${totalResults} result${totalResults !== 1 ? "s" : ""} for "${debouncedQuery}"`
          )}
        </div>
      )}

      {results && (
        <Tabs defaultValue="all" className="w-full">
          <TabsList className="w-full justify-start flex-wrap h-auto gap-1">
            <TabsTrigger value="all" data-testid="tab-all">
              All ({totalResults})
            </TabsTrigger>
            <TabsTrigger value="courses" data-testid="tab-courses">
              Courses ({results.courses.length})
            </TabsTrigger>
            <TabsTrigger value="products" data-testid="tab-products">
              Products ({results.products.length})
            </TabsTrigger>
            <TabsTrigger value="units" data-testid="tab-units">
              Units ({results.units.length})
            </TabsTrigger>
            <TabsTrigger value="paths" data-testid="tab-paths">
              Paths ({results.paths?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="assessments" data-testid="tab-assessments">
              Assessments ({results.assessments?.length || 0})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-4 mt-4">
            {totalResults === 0 ? (
              <Card>
                <CardContent className="py-10 text-center space-y-4">
                  <SearchIcon className="h-10 w-10 text-muted-foreground/40 mx-auto" />
                  <div>
                    <p className="font-medium">No results for &ldquo;{debouncedQuery}&rdquo;</p>
                    <p className="text-sm text-muted-foreground mt-1">Try different keywords, check spelling, or browse by topic below.</p>
                  </div>
                  {suggestions?.popularTopics && suggestions.popularTopics.length > 0 && (
                    <div className="flex flex-wrap justify-center gap-2 pt-2">
                      {suggestions.popularTopics.map((topic) => (
                        <Badge
                          key={topic}
                          variant="outline"
                          className="cursor-pointer hover:bg-accent transition-colors"
                          onClick={() => setSearchQuery(topic)}
                        >
                          <Lightbulb className="h-3 w-3 mr-1" />
                          {topic}
                        </Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : (
              <>
                {results.courses.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="font-semibold flex items-center gap-2">
                      <BookOpen className="h-4 w-4" />
                      Courses
                    </h3>
                    {results.courses.map((course) => (
                      <Link key={course.id} href={`/course/${course.id}`} data-testid={`link-course-${course.id}`}>
                        <Card className="hover-elevate cursor-pointer" data-testid={`card-course-${course.id}`}>
                          <CardHeader className="py-3">
                            <div className="flex items-center gap-2 flex-wrap">
                              <CardTitle className="text-base" data-testid={`text-course-title-${course.id}`}>{highlightMatch(course.title)}</CardTitle>
                              {course.category && (
                                <Badge variant="secondary">{course.category}</Badge>
                              )}
                            </div>
                            {course.description && (
                              <CardDescription className="line-clamp-2">{highlightMatch(course.description)}</CardDescription>
                            )}
                            {course.tags && course.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {course.tags.slice(0, 4).map((tag) => (
                                  <Badge key={tag} variant="outline" className="text-[10px] py-0 h-5">
                                    <Tag className="h-2.5 w-2.5 mr-0.5" />{tag}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </CardHeader>
                        </Card>
                      </Link>
                    ))}
                  </div>
                )}

                {results.products.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="font-semibold flex items-center gap-2">
                      <Package className="h-4 w-4" />
                      Products
                    </h3>
                    {results.products.map((product) => (
                      <Link key={product.productId} href={`/learn/product/${product.productId}`} data-testid={`link-product-${product.productId}`}>
                        <Card className="hover-elevate cursor-pointer" data-testid={`card-product-${product.productId}`}>
                          <CardHeader className="py-3">
                            <CardTitle className="text-base" data-testid={`text-product-title-${product.productId}`}>{highlightMatch(product.title)}</CardTitle>
                            {product.shortDescription && (
                              <CardDescription className="line-clamp-2">{highlightMatch(product.shortDescription)}</CardDescription>
                            )}
                            {product.tags && product.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {product.tags.slice(0, 4).map((tag: string) => (
                                  <Badge key={tag} variant="outline" className="text-[10px] py-0 h-5">
                                    <Tag className="h-2.5 w-2.5 mr-0.5" />{tag}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </CardHeader>
                        </Card>
                      </Link>
                    ))}
                  </div>
                )}

                {results.units.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="font-semibold flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      Units
                    </h3>
                    {results.units.map((unit) => (
                      <Link key={unit.unitId} href={`/learn/units/${unit.unitId}`} data-testid={`link-unit-${unit.unitId}`}>
                        <Card className="hover-elevate cursor-pointer" data-testid={`card-unit-${unit.unitId}`}>
                          <CardHeader className="py-3">
                            <div className="flex items-center gap-2 flex-wrap">
                              <CardTitle className="text-base" data-testid={`text-unit-title-${unit.unitId}`}>{highlightMatch(unit.title)}</CardTitle>
                              {unit.unitType && (
                                <Badge variant="secondary" className="capitalize text-[10px]">{unit.unitType}</Badge>
                              )}
                            </div>
                            {unit.summary && (
                              <CardDescription className="line-clamp-2">{highlightMatch(unit.summary)}</CardDescription>
                            )}
                          </CardHeader>
                        </Card>
                      </Link>
                    ))}
                  </div>
                )}

                {results.paths && results.paths.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="font-semibold flex items-center gap-2">
                      <Route className="h-4 w-4" />
                      Learning Paths
                    </h3>
                    {results.paths.map((path) => (
                      <Link key={path.pathId} href={`/path/${path.pathId}`} data-testid={`link-path-${path.pathId}`}>
                        <Card className="hover-elevate cursor-pointer" data-testid={`card-path-${path.pathId}`}>
                          <CardHeader className="py-3">
                            <CardTitle className="text-base">{highlightMatch(path.title)}</CardTitle>
                            {path.description && (
                              <CardDescription className="line-clamp-2">{highlightMatch(path.description)}</CardDescription>
                            )}
                          </CardHeader>
                        </Card>
                      </Link>
                    ))}
                  </div>
                )}

                {results.assessments && results.assessments.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="font-semibold flex items-center gap-2">
                      <ClipboardCheck className="h-4 w-4" />
                      Assessments
                    </h3>
                    {results.assessments.map((assessment) => (
                      <Link key={assessment.assessmentId} href={`/learn/assessments/${assessment.assessmentId}/take`} data-testid={`link-assessment-${assessment.assessmentId}`}>
                        <Card className="hover-elevate cursor-pointer" data-testid={`card-assessment-${assessment.assessmentId}`}>
                          <CardHeader className="py-3">
                            <CardTitle className="text-base">{highlightMatch(assessment.title)}</CardTitle>
                            {assessment.description && (
                              <CardDescription className="line-clamp-2">{highlightMatch(assessment.description)}</CardDescription>
                            )}
                          </CardHeader>
                        </Card>
                      </Link>
                    ))}
                  </div>
                )}
              </>
            )}
          </TabsContent>

          <TabsContent value="courses" className="space-y-3 mt-4" data-testid="tab-content-courses">
            {results.courses.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No courses found</p>
            ) : (
              results.courses.map((course) => (
                <Link key={course.id} href={`/course/${course.id}`} data-testid={`tab-link-course-${course.id}`}>
                  <Card className="hover-elevate cursor-pointer" data-testid={`tab-card-course-${course.id}`}>
                    <CardHeader className="py-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <CardTitle className="text-base">{course.title}</CardTitle>
                        {course.category && (
                          <Badge variant="secondary">{course.category}</Badge>
                        )}
                      </div>
                      {course.description && (
                        <CardDescription className="line-clamp-2">{course.description}</CardDescription>
                      )}
                    </CardHeader>
                  </Card>
                </Link>
              ))
            )}
          </TabsContent>

          <TabsContent value="products" className="space-y-3 mt-4" data-testid="tab-content-products">
            {results.products.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No products found</p>
            ) : (
              results.products.map((product) => (
                <Link key={product.productId} href={`/learn/product/${product.productId}`} data-testid={`tab-link-product-${product.productId}`}>
                  <Card className="hover-elevate cursor-pointer" data-testid={`tab-card-product-${product.productId}`}>
                    <CardHeader className="py-3">
                      <CardTitle className="text-base">{product.title}</CardTitle>
                      {product.shortDescription && (
                        <CardDescription className="line-clamp-2">{product.shortDescription}</CardDescription>
                      )}
                    </CardHeader>
                  </Card>
                </Link>
              ))
            )}
          </TabsContent>

          <TabsContent value="units" className="space-y-3 mt-4" data-testid="tab-content-units">
            {results.units.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No units found</p>
            ) : (
              results.units.map((unit) => (
                <Link key={unit.unitId} href={`/learn/units/${unit.unitId}`}>
                  <Card className="hover-elevate cursor-pointer" data-testid={`tab-card-unit-${unit.unitId}`}>
                    <CardHeader className="py-3">
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-base">{unit.title}</CardTitle>
                        {unit.unitType && <Badge variant="secondary" className="capitalize text-[10px]">{unit.unitType}</Badge>}
                      </div>
                      {unit.summary && (
                        <CardDescription className="line-clamp-2">{unit.summary}</CardDescription>
                      )}
                    </CardHeader>
                  </Card>
                </Link>
              ))
            )}
          </TabsContent>

          <TabsContent value="paths" className="space-y-3 mt-4" data-testid="tab-content-paths">
            {(!results.paths || results.paths.length === 0) ? (
              <p className="text-muted-foreground text-center py-8">No learning paths found</p>
            ) : (
              results.paths.map((path) => (
                <Link key={path.pathId} href={`/path/${path.pathId}`} data-testid={`tab-link-path-${path.pathId}`}>
                  <Card className="hover-elevate cursor-pointer" data-testid={`tab-card-path-${path.pathId}`}>
                    <CardHeader className="py-3">
                      <CardTitle className="text-base">{path.title}</CardTitle>
                      {path.description && (
                        <CardDescription className="line-clamp-2">{path.description}</CardDescription>
                      )}
                    </CardHeader>
                  </Card>
                </Link>
              ))
            )}
          </TabsContent>

          <TabsContent value="assessments" className="space-y-3 mt-4" data-testid="tab-content-assessments">
            {(!results.assessments || results.assessments.length === 0) ? (
              <p className="text-muted-foreground text-center py-8">No assessments found</p>
            ) : (
              results.assessments.map((assessment) => (
                <Link key={assessment.assessmentId} href={`/learn/assessments/${assessment.assessmentId}/take`} data-testid={`tab-link-assessment-${assessment.assessmentId}`}>
                  <Card className="hover-elevate cursor-pointer" data-testid={`tab-card-assessment-${assessment.assessmentId}`}>
                    <CardHeader className="py-3">
                      <CardTitle className="text-base">{assessment.title}</CardTitle>
                      {assessment.description && (
                        <CardDescription className="line-clamp-2">{assessment.description}</CardDescription>
                      )}
                    </CardHeader>
                  </Card>
                </Link>
              ))
            )}
          </TabsContent>
        </Tabs>
      )}

      {!debouncedQuery && (
        <div className="space-y-6">
          {recentSearches.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Recent Searches
                  </CardTitle>
                  <Button variant="ghost" size="sm" onClick={clearRecentSearches} data-testid="button-clear-recent">
                    Clear
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex flex-wrap gap-2">
                  {recentSearches.map((term, i) => (
                    <Badge
                      key={i}
                      variant="secondary"
                      className="cursor-pointer hover:bg-accent transition-colors"
                      onClick={() => setSearchQuery(term)}
                      data-testid={`recent-search-${i}`}
                    >
                      <SearchIcon className="h-3 w-3 mr-1" />
                      {term}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Popular Topics */}
          {suggestions?.popularTopics && suggestions.popularTopics.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  Popular Topics
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex flex-wrap gap-2">
                  {suggestions.popularTopics.map((topic) => (
                    <Badge
                      key={topic}
                      variant="outline"
                      className="cursor-pointer hover:bg-accent transition-colors py-1 px-3"
                      onClick={() => setSearchQuery(topic)}
                    >
                      {topic}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Browse by Tag */}
          {suggestions?.tags && suggestions.tags.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Tag className="h-4 w-4" />
                  Browse by Tag
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex flex-wrap gap-2">
                  {suggestions.tags.slice(0, 15).map((tag) => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="cursor-pointer hover:bg-primary/10 transition-colors"
                      onClick={() => setSearchQuery(tag)}
                    >
                      <Tag className="h-3 w-3 mr-1" />
                      {tag}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Browse by Category */}
          {suggestions?.categories && suggestions.categories.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <BookOpen className="h-4 w-4" />
                  Browse by Category
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex flex-wrap gap-2">
                  {suggestions.categories.map((cat) => (
                    <Badge
                      key={cat}
                      variant="secondary"
                      className="cursor-pointer hover:bg-primary/10 transition-colors"
                      onClick={() => setSearchQuery(cat)}
                    >
                      {cat}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Sparkles className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium">Search Everything</h3>
              <p className="text-muted-foreground text-center mt-2 max-w-md">
                Search across courses, products, learning units, paths, and assessments.
                Results appear automatically as you type.
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </main>
    </div>
  );
}
