import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Calculator, Clock, Check, Loader2 } from "lucide-react";

interface DurationBreakdown {
  blockType: string;
  rawMinutes: number;
  description: string;
}

interface ComputedResult {
  rawMinutes: number;
  bufferedMinutes: number;
  roundedMinutes: number;
  bufferMultiplier: number;
  breakdown?: DurationBreakdown[];
  currentDuration: number | null;
  // Module/Product rollup fields
  totalMinutes?: number;
  unitCount?: number;
  moduleCount?: number;
  unitDurations?: { unitId: string; title: string; duration: number }[];
  moduleDurations?: { moduleId: string; title: string; duration: number }[];
}

interface AutoDurationButtonProps {
  entityType: "unit" | "module" | "product";
  entityId: string;
  currentDuration: number | null;
  queryKey: string[];
}

const blockTypeLabels: Record<string, string> = {
  text: "Text",
  rich_text: "Rich Text",
  video: "Video",
  audio: "Audio",
  image: "Image",
  quiz: "Quiz",
  code: "Code",
  callout: "Callout",
  document: "Document",
  file: "File",
  embed: "Embed",
  scorm: "SCORM",
  accordion: "Accordion",
  tabs: "Tabs",
};

export function AutoDurationButton({
  entityType,
  entityId,
  currentDuration,
  queryKey,
}: AutoDurationButtonProps) {
  const [showDialog, setShowDialog] = useState(false);
  const { toast } = useToast();

  const computeUrl =
    entityType === "unit"
      ? `/api/cms/units/${entityId}/compute-duration`
      : entityType === "module"
        ? `/api/cms/modules/${entityId}/compute-duration`
        : `/api/cms/products/${entityId}/compute-duration`;

  const applyUrl =
    entityType === "unit"
      ? `/api/cms/units/${entityId}/apply-duration`
      : entityType === "module"
        ? `/api/cms/modules/${entityId}/apply-duration`
        : `/api/cms/products/${entityId}/apply-duration`;

  const { data: computed, isLoading: computing } = useQuery<ComputedResult>({
    queryKey: ["compute-duration", entityType, entityId],
    queryFn: async () => apiRequest("GET", computeUrl) as Promise<ComputedResult>,
    enabled: showDialog,
    staleTime: 30000,
  });

  const applyMutation = useMutation({
    mutationFn: (duration: number) =>
      apiRequest("POST", applyUrl, { duration }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({
        queryKey: ["compute-duration", entityType, entityId],
      });
      setShowDialog(false);
      toast({
        title: "Duration updated",
        description: `Estimated duration has been set automatically.`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to apply duration.",
        variant: "destructive",
      });
    },
  });

  const computedDuration =
    entityType === "unit" ? computed?.roundedMinutes : computed?.totalMinutes;

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="h-7 px-2 text-xs gap-1"
        onClick={() => setShowDialog(true)}
      >
        <Calculator className="h-3.5 w-3.5" />
        Auto
      </Button>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Auto-Compute Duration
            </DialogTitle>
          </DialogHeader>

          {computing ? (
            <div className="flex items-center justify-center py-8 gap-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Analyzing content...
            </div>
          ) : computed ? (
            <div className="space-y-4">
              {/* Summary */}
              <div className="rounded-lg border p-4 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">
                    Current
                  </span>
                  <span className="font-medium">
                    {currentDuration ? `${currentDuration} min` : "Not set"}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">
                    Computed
                  </span>
                  <span className="font-bold text-lg text-primary">
                    {computedDuration} min
                  </span>
                </div>
                {entityType === "unit" && computed.bufferMultiplier && (
                  <p className="text-xs text-muted-foreground">
                    Raw: {computed.rawMinutes} min ×{" "}
                    {computed.bufferMultiplier} buffer = {computed.bufferedMinutes}{" "}
                    min (rounded to {computed.roundedMinutes} min)
                  </p>
                )}
              </div>

              {/* Unit breakdown (block-level) */}
              {entityType === "unit" && computed.breakdown && computed.breakdown.length > 0 && (
                <div className="space-y-1">
                  <h4 className="text-sm font-medium">Breakdown</h4>
                  <div className="max-h-48 overflow-y-auto space-y-1">
                    {computed.breakdown.map((b: DurationBreakdown, i: number) => (
                      <div
                        key={i}
                        className="flex justify-between items-center text-xs py-1 px-2 rounded bg-muted/50"
                      >
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-[10px] px-1.5">
                            {blockTypeLabels[b.blockType] || b.blockType}
                          </Badge>
                          <span className="text-muted-foreground truncate max-w-[180px]">
                            {b.description}
                          </span>
                        </div>
                        <span className="font-mono whitespace-nowrap">
                          {b.rawMinutes < 0.1
                            ? "<0.1"
                            : b.rawMinutes.toFixed(1)}{" "}
                          min
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Module breakdown (unit-level rollup) */}
              {entityType === "module" && computed.unitDurations && (
                <div className="space-y-1">
                  <h4 className="text-sm font-medium">
                    Unit Durations ({computed.unitCount} units)
                  </h4>
                  <div className="max-h-48 overflow-y-auto space-y-1">
                    {computed.unitDurations.map((u: { unitId: string; title: string; duration: number }) => (
                      <div
                        key={u.unitId}
                        className="flex justify-between items-center text-xs py-1 px-2 rounded bg-muted/50"
                      >
                        <span className="truncate max-w-[220px]">
                          {u.title}
                        </span>
                        <span className="font-mono whitespace-nowrap">
                          {u.duration || 0} min
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Product breakdown (module-level rollup) */}
              {entityType === "product" && computed.moduleDurations && (
                <div className="space-y-1">
                  <h4 className="text-sm font-medium">
                    Module Durations ({computed.moduleCount} modules)
                  </h4>
                  <div className="max-h-48 overflow-y-auto space-y-1">
                    {computed.moduleDurations.map((m: { moduleId: string; title: string; duration: number }) => (
                      <div
                        key={m.moduleId}
                        className="flex justify-between items-center text-xs py-1 px-2 rounded bg-muted/50"
                      >
                        <span className="truncate max-w-[220px]">
                          {m.title}
                        </span>
                        <span className="font-mono whitespace-nowrap">
                          {m.duration || 0} min
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : null}

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowDialog(false)}>
              Cancel
            </Button>
            <Button
              disabled={!computed || applyMutation.isPending || computedDuration === 0}
              onClick={() => computedDuration && applyMutation.mutate(computedDuration)}
            >
              {applyMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Check className="h-4 w-4 mr-2" />
              )}
              Apply {computedDuration ? `${computedDuration} min` : ""}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
