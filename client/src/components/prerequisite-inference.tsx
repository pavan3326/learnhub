import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Sparkles,
  Loader2,
  GitBranch,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

interface PrerequisiteSuggestion {
  unitId: string;
  unitTitle: string;
  suggestedPrerequisites: Array<{
    unitId: string;
    unitTitle: string;
    reason: string;
    confidence: number;
  }>;
}

interface InferResult { suggestions: PrerequisiteSuggestion[]; count: number }

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PrerequisiteInference({ open, onOpenChange }: Props) {
  const { toast } = useToast();
  const [suggestions, setSuggestions] = useState<PrerequisiteSuggestion[]>([]);
  const [selected, setSelected] = useState<Map<string, Set<string>>>(new Map());

  const inferMutation = useMutation({
    mutationFn: async () => {
      const result = await apiRequest("POST", "/api/cms/ai/infer-prerequisites", {});
      return result as InferResult;
    },
    onSuccess: (data: InferResult) => {
      setSuggestions(data.suggestions);
      // Pre-select high-confidence suggestions (>= 70)
      const initial = new Map<string, Set<string>>();
      for (const s of data.suggestions) {
        const prereqs = new Set<string>(
          s.suggestedPrerequisites.filter((p) => p.confidence >= 70).map((p) => p.unitId)
        );
        if (prereqs.size > 0) initial.set(s.unitId, prereqs);
      }
      setSelected(initial);
      toast({ title: "Prerequisites inferred", description: `${data.count} units analyzed` });
    },
    onError: (error: Error) => {
      toast({ title: "Inference failed", description: error.message, variant: "destructive" });
    },
  });

  const applyMutation = useMutation({
    mutationFn: async () => {
      const updates = Array.from(selected.entries()).map(([unitId, prereqIds]) => ({
        unitId,
        prerequisiteUnitIds: Array.from(prereqIds),
      }));
      const result = await apiRequest("POST", "/api/cms/ai/apply-prerequisites", { updates });
      return result as { applied: number };
    },
    onSuccess: (data: { applied: number }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/units"] });
      toast({ title: "Prerequisites applied", description: `${data.applied} units updated` });
      onOpenChange(false);
      setSuggestions([]);
      setSelected(new Map());
    },
    onError: (error: Error) => {
      toast({ title: "Failed to apply", description: error.message, variant: "destructive" });
    },
  });

  const togglePrereq = (unitId: string, prereqId: string) => {
    const next = new Map(selected);
    const set = new Set(next.get(unitId) || []);
    if (set.has(prereqId)) set.delete(prereqId); else set.add(prereqId);
    if (set.size > 0) next.set(unitId, set); else next.delete(unitId);
    setSelected(next);
  };

  const confidenceColor = (c: number) => {
    if (c >= 80) return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400";
    if (c >= 60) return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400";
    return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400";
  };

  const totalSelected = Array.from(selected.values()).reduce((sum, s) => sum + s.size, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <GitBranch className="h-5 w-5 text-primary" />
            AI Prerequisite Inference
          </DialogTitle>
          <DialogDescription>
            AI analyzes topic/skill overlaps and difficulty progression to infer which units should be completed before others.
          </DialogDescription>
        </DialogHeader>

        {suggestions.length === 0 ? (
          <div className="space-y-4 py-4">
            <Card className="p-4">
              <p className="text-sm text-muted-foreground">
                This will analyze all published learning units and suggest prerequisite relationships based on topic dependencies, skill progression, and difficulty levels. You can review and selectively apply the suggestions.
              </p>
            </Card>
            <Button
              className="w-full"
              onClick={() => inferMutation.mutate()}
              disabled={inferMutation.isPending}
            >
              {inferMutation.isPending ? (
                <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Analyzing content...</>
              ) : (
                <><Sparkles className="h-4 w-4 mr-2" /> Infer Prerequisites</>
              )}
            </Button>
          </div>
        ) : (
          <>
            <ScrollArea className="flex-1 -mx-1 px-1">
              <div className="space-y-4">
                {suggestions.map((s) => (
                  <Card key={s.unitId} className="p-4">
                    <h4 className="text-sm font-medium mb-2">{s.unitTitle}</h4>
                    <div className="space-y-2 pl-2 border-l-2 border-muted">
                      {s.suggestedPrerequisites.map((p) => {
                        const isChecked = selected.get(s.unitId)?.has(p.unitId) || false;
                        return (
                          <div key={p.unitId} className="flex items-start gap-2">
                            <Checkbox
                              checked={isChecked}
                              onCheckedChange={() => togglePrereq(s.unitId, p.unitId)}
                              className="mt-0.5"
                            />
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-sm">{p.unitTitle}</span>
                                <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0" />
                                <span className="text-sm text-muted-foreground">{s.unitTitle}</span>
                                <Badge variant="outline" className={`text-xs ml-auto ${confidenceColor(p.confidence)}`}>
                                  {p.confidence}%
                                </Badge>
                              </div>
                              <p className="text-xs text-muted-foreground mt-0.5">{p.reason}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                ))}
              </div>
            </ScrollArea>

            <div className="flex items-center justify-between pt-3 border-t">
              <p className="text-sm text-muted-foreground">
                {totalSelected} prerequisite{totalSelected !== 1 ? "s" : ""} selected across {selected.size} unit{selected.size !== 1 ? "s" : ""}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => { setSuggestions([]); setSelected(new Map()); }}>
                  Reset
                </Button>
                <Button
                  onClick={() => applyMutation.mutate()}
                  disabled={totalSelected === 0 || applyMutation.isPending}
                >
                  {applyMutation.isPending ? (
                    <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Applying...</>
                  ) : (
                    <><CheckCircle2 className="h-4 w-4 mr-2" /> Apply Selected ({totalSelected})</>
                  )}
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
