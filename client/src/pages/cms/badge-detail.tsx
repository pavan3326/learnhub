import { useQuery } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft,
  Medal,
  Edit,
  Calendar,
} from "lucide-react";
import { StatusWorkflow } from "@/components/cms/status-workflow";

interface CMSBadge {
  badgeId: string;
  badgeKey: string;
  title: string;
  description: string | null;
  status: string;
  createdAt: string;
  updatedAt: string | null;
}

export default function CMSBadgeDetail() {
  const [, params] = useRoute("/cms/badges/:id");
  const badgeId = params?.id;

  const { data: badge, isLoading } = useQuery<CMSBadge>({
    queryKey: ["/api/cms/badges", badgeId],
    enabled: !!badgeId,
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!badge) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground">Badge not found</p>
        <Link href="/cms/badges">
          <Button variant="outline" className="mt-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Badges
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6" data-testid="cms-badge-detail">
      <div className="flex items-center gap-4">
        <Link href="/cms/badges">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <Medal className="h-6 w-6 text-purple-500" />
            <h1 className="text-2xl font-semibold" data-testid="text-badge-title">{badge.title}</h1>
            <StatusWorkflow 
              entityType="badges" 
              entityId={badgeId!} 
              currentStatus={badge.status}
              queryKey={["/api/cms/badges", badgeId]}
            />
          </div>
          <p className="text-muted-foreground">{badge.badgeKey}</p>
        </div>
        <Button variant="outline" data-testid="button-edit">
          <Edit className="h-4 w-4 mr-2" />
          Edit Badge
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Badge Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {badge.description && (
            <div>
              <label className="text-sm font-medium">Description</label>
              <p className="text-muted-foreground">{badge.description}</p>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Created
              </label>
              <p className="text-muted-foreground">{new Date(badge.createdAt).toLocaleDateString()}</p>
            </div>
            <div>
              <label className="text-sm font-medium">Updated</label>
              <p className="text-muted-foreground">
                {badge.updatedAt ? new Date(badge.updatedAt).toLocaleDateString() : "Never"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Trigger Rules</CardTitle>
          <CardDescription>
            Rules that determine when this badge is awarded to learners.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <Medal className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No trigger rules configured yet</p>
            <p className="text-sm">Add rules to define how learners earn this badge</p>
            <Button variant="outline" className="mt-4">
              Add Trigger Rule
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
