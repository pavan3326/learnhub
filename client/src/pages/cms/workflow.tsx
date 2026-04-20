import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Activity, ArrowRight, Clock } from "lucide-react";
import type { CMSWorkflowEvent } from "@shared/schema";
import { format } from "date-fns";

export default function CMSWorkflow() {
  const { data: events, isLoading } = useQuery<CMSWorkflowEvent[]>({
    queryKey: ["/api/cms/workflow-events"],
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="space-y-4">
          {[...Array(10)].map((_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      </div>
    );
  }

  const getActionLabel = (action: string) => {
    if (action.startsWith("status_change_to_")) {
      return action.replace("status_change_to_", "Changed to ");
    }
    return action.replace(/_/g, " ");
  };

  const getStatusColor = (status?: string | null) => {
    switch (status) {
      case "draft":
        return "bg-muted text-muted-foreground";
      case "in_review":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400";
      case "published":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
      case "archived":
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  return (
    <div className="flex flex-col h-full" data-testid="cms-workflow">
      <div className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-page-title">Workflow Log</h1>
        <p className="text-muted-foreground">Track content workflow changes and approvals</p>
      </div>

      {events?.length === 0 ? (
        <Card className="p-12 text-center">
          <Activity className="h-12 w-12 mx-auto text-muted-foreground" />
          <h3 className="mt-4 text-lg font-medium">No workflow events yet</h3>
          <p className="text-muted-foreground mt-1">Workflow events will appear here as content moves through states.</p>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {events?.map((event) => (
                <div
                  key={event.eventId}
                  className="flex items-start gap-4 p-4 rounded-lg border hover-elevate"
                  data-testid={`event-${event.eventId}`}
                >
                  <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Activity className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="capitalize">{event.entityType}</Badge>
                      <span className="text-sm font-medium capitalize">{getActionLabel(event.action)}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      {event.fromStatus && (
                        <>
                          <Badge className={getStatusColor(event.fromStatus)} variant="secondary">
                            {event.fromStatus}
                          </Badge>
                          <ArrowRight className="h-4 w-4 text-muted-foreground" />
                        </>
                      )}
                      {event.toStatus && (
                        <Badge className={getStatusColor(event.toStatus)} variant="secondary">
                          {event.toStatus}
                        </Badge>
                      )}
                    </div>
                    {event.notes && (
                      <p className="text-sm text-muted-foreground mt-2">{event.notes}</p>
                    )}
                    <div className="flex items-center gap-1 text-xs text-muted-foreground mt-2">
                      <Clock className="h-3 w-3" />
                      {event.createdAt ? format(new Date(event.createdAt), "MMM d, yyyy 'at' h:mm a") : "—"}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
      </div>
    </div>
  );
}
