import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search as SearchIcon, BookOpen, Package, FileText, Loader2, Route, ClipboardCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface SearchResults {
  courses: Array<{
    id: string;
    title: string;
    description: string | null;
    category: string | null;
  }>;
  products: Array<{
    productId: string;
    title: string;
    shortDescription: string | null;
  }>;
  units: Array<{
    unitId: string;
    title: string;
    summary: string | null;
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

export default function Search() {
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const { data: results, isLoading, isFetching } = useQuery<SearchResults>({
    queryKey: [`/api/search?q=${encodeURIComponent(debouncedQuery)}`],
    enabled: debouncedQuery.length >= 2,
  });

  const handleSearch = () => {
    if (searchQuery.trim().length >= 2) {
      setDebouncedQuery(searchQuery.trim());
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  const totalResults = results 
    ? results.courses.length + results.products.length + results.units.length + (results.paths?.length || 0) + (results.assessments?.length || 0)
    : 0;

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-search-title">Search</h1>
        <p className="text-muted-foreground">Find courses, products, and learning content</p>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search for courses, products, or content..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            className="pl-10"
            data-testid="input-search"
          />
        </div>
        <Button onClick={handleSearch} disabled={searchQuery.length < 2} data-testid="button-search">
          {isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : "Search"}
        </Button>
      </div>

      {searchQuery.length === 1 && (
        <p className="text-xs text-muted-foreground">Type at least 2 characters to search</p>
      )}

      {debouncedQuery && (
        <div className="text-sm text-muted-foreground">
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
                <CardContent className="py-8 text-center text-muted-foreground">
                  No results found. Try a different search term.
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
                              <CardTitle className="text-base" data-testid={`text-course-title-${course.id}`}>{course.title}</CardTitle>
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
                            <CardTitle className="text-base" data-testid={`text-product-title-${product.productId}`}>{product.title}</CardTitle>
                            {product.shortDescription && (
                              <CardDescription className="line-clamp-2">{product.shortDescription}</CardDescription>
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
                            <CardTitle className="text-base" data-testid={`text-unit-title-${unit.unitId}`}>{unit.title}</CardTitle>
                            {unit.summary && (
                              <CardDescription className="line-clamp-2">{unit.summary}</CardDescription>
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
                      <Link key={path.pathId} href={`/learn/paths/${path.pathId}`} data-testid={`link-path-${path.pathId}`}>
                        <Card className="hover-elevate cursor-pointer" data-testid={`card-path-${path.pathId}`}>
                          <CardHeader className="py-3">
                            <CardTitle className="text-base">{path.title}</CardTitle>
                            {path.description && (
                              <CardDescription className="line-clamp-2">{path.description}</CardDescription>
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
                      <Link key={assessment.assessmentId} href={`/learn/assessments/${assessment.assessmentId}`} data-testid={`link-assessment-${assessment.assessmentId}`}>
                        <Card className="hover-elevate cursor-pointer" data-testid={`card-assessment-${assessment.assessmentId}`}>
                          <CardHeader className="py-3">
                            <CardTitle className="text-base">{assessment.title}</CardTitle>
                            {assessment.description && (
                              <CardDescription className="line-clamp-2">{assessment.description}</CardDescription>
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
                <Card key={unit.unitId} className="hover-elevate" data-testid={`tab-card-unit-${unit.unitId}`}>
                  <CardHeader className="py-3">
                    <CardTitle className="text-base">{unit.title}</CardTitle>
                    {unit.summary && (
                      <CardDescription className="line-clamp-2">{unit.summary}</CardDescription>
                    )}
                  </CardHeader>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="paths" className="space-y-3 mt-4" data-testid="tab-content-paths">
            {(!results.paths || results.paths.length === 0) ? (
              <p className="text-muted-foreground text-center py-8">No learning paths found</p>
            ) : (
              results.paths.map((path) => (
                <Link key={path.pathId} href={`/learn/paths/${path.pathId}`} data-testid={`tab-link-path-${path.pathId}`}>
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
                <Link key={assessment.assessmentId} href={`/learn/assessments/${assessment.assessmentId}`} data-testid={`tab-link-assessment-${assessment.assessmentId}`}>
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
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <SearchIcon className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">Start Searching</h3>
            <p className="text-muted-foreground text-center mt-2">
              Enter at least 2 characters to search across all content
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
