import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MessageSquare, Users, Clock, ChevronRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { TopBar } from "@/components/top-bar";
import { PageTransition, StaggerContainer, StaggerItem } from "@/components/motion";

interface DiscussionForum {
  forumId: string;
  title: string;
  description: string | null;
  productId: string | null;
  unitId: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
}

export default function Forums() {
  const { data: forums, isLoading } = useQuery<DiscussionForum[]>({
    queryKey: ["/api/forums"],
  });

  if (isLoading) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="Forums" />
        <div className="p-4 md:p-6 space-y-4 overflow-auto">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-40" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Forums" />
      <PageTransition className="p-4 md:p-6 space-y-6 overflow-auto flex-1">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-forums-title">Discussion Forums</h1>
          <p className="text-muted-foreground">Connect with fellow learners and share knowledge</p>
        </div>
      </div>

      {!forums || forums.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <MessageSquare className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No Forums Available</h3>
            <p className="text-muted-foreground text-center mt-2">
              Discussion forums will appear here once they are created.
            </p>
          </CardContent>
        </Card>
      ) : (
        <StaggerContainer className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {forums.map((forum) => (
            <StaggerItem key={forum.forumId}>
            <Link href={`/forums/${forum.forumId}`} data-testid={`link-forum-${forum.forumId}`}>
              <Card className="hover-elevate cursor-pointer h-full" data-testid={`card-forum-${forum.forumId}`}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2" data-testid={`text-forum-title-${forum.forumId}`}>
                    <MessageSquare className="h-5 w-5 text-primary" />
                    {forum.title}
                  </CardTitle>
                  {forum.description && (
                    <CardDescription className="line-clamp-2">
                      {forum.description}
                    </CardDescription>
                  )}
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Users className="h-4 w-4" />
                      <span>Community</span>
                    </div>
                    <ChevronRight className="h-4 w-4" />
                  </div>
                </CardContent>
              </Card>
            </Link>
            </StaggerItem>
          ))}
        </StaggerContainer>
      )}
      </PageTransition>
    </div>
  );
}
