import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Calendar, Clock, X } from "lucide-react";

interface SchedulePanelProps {
  entityType: "product" | "unit" | "path";
  entityId: string;
  currentStatus?: string;
  scheduledPublishAt?: string | null;
  scheduledUnpublishAt?: string | null;
  onUpdate?: () => void;
}

export function SchedulePanel({
  entityType,
  entityId,
  currentStatus = "draft",
  scheduledPublishAt,
  scheduledUnpublishAt,
  onUpdate,
}: SchedulePanelProps) {
  const [publishDate, setPublishDate] = useState(
    scheduledPublishAt ? new Date(scheduledPublishAt).toISOString().slice(0, 16) : ""
  );
  const [unpublishDate, setUnpublishDate] = useState(
    scheduledUnpublishAt ? new Date(scheduledUnpublishAt).toISOString().slice(0, 16) : ""
  );
  const { toast } = useToast();

  const scheduleMutation = useMutation({
    mutationFn: async (data: { scheduledPublishAt?: string | null; scheduledUnpublishAt?: string | null }) => {
      return await apiRequest("PATCH", `/api/cms/${entityType}/${entityId}/schedule`, data);
    },
    onSuccess: () => {
      toast({ title: "Schedule updated" });
      onUpdate?.();
      queryClient.invalidateQueries({ queryKey: [`/api/cms/${entityType}s`, entityId] });
    },
    onError: () => {
      toast({ title: "Failed to update schedule", variant: "destructive" });
    },
  });

  const handleSave = () => {
    scheduleMutation.mutate({
      scheduledPublishAt: publishDate ? new Date(publishDate).toISOString() : null,
      scheduledUnpublishAt: unpublishDate ? new Date(unpublishDate).toISOString() : null,
    });
  };

  const handleClearPublish = () => {
    setPublishDate("");
    scheduleMutation.mutate({ scheduledPublishAt: null, scheduledUnpublishAt: unpublishDate ? new Date(unpublishDate).toISOString() : null });
  };

  const handleClearUnpublish = () => {
    setUnpublishDate("");
    scheduleMutation.mutate({ scheduledPublishAt: publishDate ? new Date(publishDate).toISOString() : null, scheduledUnpublishAt: null });
  };

  const statusColors: Record<string, string> = {
    draft: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
    in_review: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
    published: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
    archived: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  };

  const isScheduled = scheduledPublishAt || scheduledUnpublishAt;

  return (
    <Card data-testid="schedule-panel">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            <CardTitle className="text-sm font-medium">Publishing Schedule</CardTitle>
          </div>
          <Badge variant="outline" className={statusColors[currentStatus] || statusColors.draft}>
            {currentStatus.replace("_", " ")}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Clock className="h-3 w-3" />
              Scheduled Publish
            </Label>
            <div className="flex gap-2">
              <Input
                type="datetime-local"
                value={publishDate}
                onChange={(e) => setPublishDate(e.target.value)}
                className="flex-1"
                data-testid="input-publish-date"
              />
              {publishDate && (
                <Button variant="ghost" size="icon" onClick={handleClearPublish} data-testid="button-clear-publish">
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
            {scheduledPublishAt && (
              <p className="text-xs text-muted-foreground">
                Will publish on {new Date(scheduledPublishAt).toLocaleString()}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Clock className="h-3 w-3" />
              Scheduled Unpublish
            </Label>
            <div className="flex gap-2">
              <Input
                type="datetime-local"
                value={unpublishDate}
                onChange={(e) => setUnpublishDate(e.target.value)}
                className="flex-1"
                data-testid="input-unpublish-date"
              />
              {unpublishDate && (
                <Button variant="ghost" size="icon" onClick={handleClearUnpublish} data-testid="button-clear-unpublish">
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
            {scheduledUnpublishAt && (
              <p className="text-xs text-muted-foreground">
                Will unpublish on {new Date(scheduledUnpublishAt).toLocaleString()}
              </p>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t">
          <Button
            onClick={handleSave}
            disabled={scheduleMutation.isPending}
            size="sm"
            data-testid="button-save-schedule"
          >
            {scheduleMutation.isPending ? "Saving..." : "Save Schedule"}
          </Button>
        </div>

        {isScheduled && (
          <div className="text-xs text-muted-foreground bg-muted p-2 rounded">
            Content scheduling is active. The system will automatically update the status at the scheduled times.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
