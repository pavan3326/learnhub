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
import type { Course } from "@shared/schema";
import { Search, Clock, BookOpen, GraduationCap, Filter, Check } from "lucide-react";
import { useState, useMemo } from "react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function Catalog() {
  const [, navigate] = useLocation();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [level, setLevel] = useState<string>("all");
  const { toast } = useToast();

  const { data: courses, isLoading } = useQuery<Course[]>({
    queryKey: ["/api/catalog"],
  });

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

  const categories = useMemo(() => {
    if (!courses) return [];
    const cats = new Set(courses.map((c) => c.category).filter(Boolean));
    return Array.from(cats) as string[];
  }, [courses]);

  const filteredCourses = useMemo(() => {
    if (!courses) return [];
    return courses.filter((course) => {
      const matchesSearch =
        !search ||
        course.title.toLowerCase().includes(search.toLowerCase()) ||
        course.description?.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = category === "all" || course.category === category;
      const matchesLevel = level === "all" || course.level === level;
      return matchesSearch && matchesCategory && matchesLevel;
    });
  }, [courses, search, category, level]);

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
          <div className="flex gap-3">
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
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-72" />
            ))}
          </div>
        ) : filteredCourses.length === 0 ? (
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
            {filteredCourses.map((course) => {
              const enrolled = isEnrolled(course.id);
              return (
                <Card
                  key={course.id}
                  className="overflow-hidden hover-elevate cursor-pointer group"
                  onClick={() => navigate(enrolled ? `/course/${course.id}` : "#")}
                  data-testid={`catalog-course-${course.id}`}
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
                    {course.level && (
                      <Badge className="absolute top-3 left-3 capitalize">
                        {course.level}
                      </Badge>
                    )}
                  </div>

                  <div className="p-4 space-y-3">
                    <div>
                      {course.category && (
                        <p className="text-xs font-medium text-primary uppercase tracking-wide mb-1">
                          {course.category}
                        </p>
                      )}
                      <h3 className="font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors">
                        {course.title}
                      </h3>
                    </div>

                    {course.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {course.description}
                      </p>
                    )}

                    <div className="flex items-center justify-between gap-4 pt-2">
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        <span>{formatDuration(course.duration) || "—"}</span>
                      </div>
                      {enrolled ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/course/${course.id}`);
                          }}
                          data-testid={`button-view-${course.id}`}
                        >
                          <Check className="h-4 w-4 mr-1" />
                          Enrolled
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          onClick={(e) => handleEnroll(e, course.id)}
                          disabled={enrollMutation.isPending}
                          data-testid={`button-enroll-${course.id}`}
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
