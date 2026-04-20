import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { History as HistoryIcon, RotateCcw, Eye, ChevronDown, ChevronUp } from "lucide-react";

interface ContentVersion {
  versionId: string;
  entityType: string;
  entityId: string;
  versionNumber: number;
  title: string;
  description: string | null;
  contentSnapshot: Record<string, any>;
  changesSummary: string | null;
  authorId: string | null;
  authorName: string | null;
  workflowState: string | null;
  createdAt: string;
}

interface VersionHistoryPanelProps {
  entityType: "product" | "module" | "unit" | "path" | "assessment" | "certification";
  entityId: string;
  currentData?: Record<string, any>;
  onRestore?: () => void;
}

const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
  in_review: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  approved: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  published: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  archived: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

// Fields to exclude from snapshot comparison
const IGNORED_FIELDS = new Set([
  "createdAt", "updatedAt", "publishedAt", "versionNo",
  "createdBy", "updatedBy", "tenantId",
]);

function getChangedFields(
  snapshotA: Record<string, any>,
  snapshotB: Record<string, any>
): { field: string; from: any; to: any }[] {
  const changes: { field: string; from: any; to: any }[] = [];
  const allKeysObj: Record<string, true> = {};
  Object.keys(snapshotA).forEach(k => allKeysObj[k] = true);
  Object.keys(snapshotB).forEach(k => allKeysObj[k] = true);
  for (const key of Object.keys(allKeysObj)) {
    if (IGNORED_FIELDS.has(key)) continue;
    const a = JSON.stringify(snapshotA[key] ?? null);
    const b = JSON.stringify(snapshotB[key] ?? null);
    if (a !== b) {
      changes.push({ field: key, from: snapshotA[key], to: snapshotB[key] });
    }
  }
  return changes;
}

function formatFieldName(field: string): string {
  return field
    .replace(/([A-Z])/g, " $1")
    .replace(/_/g, " ")
    .replace(/^./, (s) => s.toUpperCase())
    .trim();
}

function formatValue(value: any): string {
  if (value === null || value === undefined) return "—";
  if (Array.isArray(value)) return value.length === 0 ? "(empty)" : value.join(", ");
  if (typeof value === "object") return JSON.stringify(value, null, 2);
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
}

export function VersionHistoryPanel({
  entityType,
  entityId,
  currentData,
  onRestore,
}: VersionHistoryPanelProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState<ContentVersion | null>(null);
  const [compareVersion, setCompareVersion] = useState<ContentVersion | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<ContentVersion | null>(null);
  const { toast } = useToast();

  const { data: versions, isLoading } = useQuery<ContentVersion[]>({
    queryKey: ["/api/cms/versions", entityType, entityId],
    queryFn: async () => {
      const res = await fetch(`/api/cms/${entityType}/${entityId}/versions`);
      if (!res.ok) throw new Error("Failed to fetch versions");
      return res.json();
    },
    enabled: isExpanded,
  });

  const restoreMutation = useMutation({
    mutationFn: async (versionId: string) => {
      return await apiRequest("POST", `/api/cms/versions/${versionId}/restore`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/versions", entityType, entityId] });
      queryClient.invalidateQueries({ queryKey: [`/api/cms/${entityType}s`] });
      queryClient.invalidateQueries({ queryKey: [`/api/cms/${entityType}s`, entityId] });
      // Invalidate detail query patterns
      queryClient.invalidateQueries({ queryKey: [`/api/cms/products`, entityId] });
      queryClient.invalidateQueries({ queryKey: [`/api/cms/modules`, entityId] });
      queryClient.invalidateQueries({ queryKey: [`/api/cms/units`, entityId] });
      queryClient.invalidateQueries({ queryKey: [`/api/cms/paths`, entityId] });
      queryClient.invalidateQueries({ queryKey: [`/api/cms/assessments`, entityId] });
      setRestoreTarget(null);
      toast({ title: "Version restored", description: "Content has been restored to the selected version." });
      onRestore?.();
    },
    onError: () => {
      toast({ title: "Restore failed", description: "Could not restore this version.", variant: "destructive" });
    },
  });

  return (
    <>
      <Card>
        <CardHeader
          className="cursor-pointer select-none"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <HistoryIcon className="h-4 w-4" />
              Version History
              {versions && versions.length > 0 && (
                <Badge variant="secondary" className="ml-1">{versions.length}</Badge>
              )}
            </CardTitle>
            {isExpanded ? (
              <ChevronUp className="h-4 w-4 text-muted-foreground" />
            ) : (
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            )}
          </div>
        </CardHeader>

        {isExpanded && (
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : !versions || versions.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                <HistoryIcon className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No version history yet</p>
                <p className="text-xs mt-1">Versions are created on workflow transitions</p>
              </div>
            ) : (
              <ScrollArea className="max-h-[400px]">
                <div className="space-y-2">
                  {(versions ?? []).map((version: ContentVersion, index: number) => (
                    <div
                      key={version.versionId}
                      className="flex items-start justify-between gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-sm">v{version.versionNumber}</span>
                          {version.workflowState && (
                            <Badge
                              variant="outline"
                              className={`text-xs ${statusColors[version.workflowState] || ""}`}
                            >
                              {version.workflowState.replace(/_/g, " ")}
                            </Badge>
                          )}
                          {index === 0 && (
                            <Badge variant="secondary" className="text-xs">Latest</Badge>
                          )}
                        </div>
                        {version.changesSummary && (
                          <p className="text-xs text-muted-foreground truncate">
                            {version.changesSummary}
                          </p>
                        )}
                        <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                          {version.authorName && <span>{version.authorName}</span>}
                          <span>
                            {new Date(version.createdAt).toLocaleDateString()}{" "}
                            {new Date(version.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2"
                          onClick={() => {
                            // Compare with next older version or current state
                            setCompareVersion(index < versions.length - 1 ? versions[index + 1] : null);
                            setSelectedVersion(version);
                          }}
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        {index > 0 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                            onClick={() => setRestoreTarget(version)}
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        )}
      </Card>

      {/* Version Detail / Compare Dialog */}
      <Dialog open={!!selectedVersion} onOpenChange={() => setSelectedVersion(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              Version {selectedVersion?.versionNumber} Details
              {selectedVersion?.workflowState && (
                <Badge
                  variant="outline"
                  className={`text-xs ${statusColors[selectedVersion.workflowState] || ""}`}
                >
                  {selectedVersion.workflowState.replace(/_/g, " ")}
                </Badge>
              )}
            </DialogTitle>
            <DialogDescription>
              {selectedVersion?.changesSummary || "Snapshot taken during workflow transition"}
              {selectedVersion?.authorName && (
                <span className="block mt-1">
                  By {selectedVersion.authorName} on{" "}
                  {selectedVersion?.createdAt && new Date(selectedVersion.createdAt).toLocaleString()}
                </span>
              )}
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="max-h-[50vh]">
            {selectedVersion && (
              <div className="space-y-3">
                {compareVersion ? (
                  <>
                    <p className="text-sm font-medium text-muted-foreground">
                      Changes from v{compareVersion.versionNumber} → v{selectedVersion.versionNumber}
                    </p>
                    {(() => {
                      const changes = getChangedFields(
                        compareVersion.contentSnapshot,
                        selectedVersion.contentSnapshot
                      );
                      if (changes.length === 0) {
                        return (
                          <p className="text-sm text-muted-foreground italic py-4">
                            No content changes between these versions (status transition only)
                          </p>
                        );
                      }
                      return changes.map((change) => (
                        <div key={change.field} className="border rounded-lg p-3 space-y-1">
                          <p className="text-sm font-medium">{formatFieldName(change.field)}</p>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <span className="text-red-500 font-medium">Before:</span>
                              <pre className="mt-0.5 whitespace-pre-wrap text-muted-foreground bg-red-50 dark:bg-red-950/30 rounded p-1.5 max-h-32 overflow-auto">
                                {formatValue(change.from)}
                              </pre>
                            </div>
                            <div>
                              <span className="text-green-500 font-medium">After:</span>
                              <pre className="mt-0.5 whitespace-pre-wrap text-muted-foreground bg-green-50 dark:bg-green-950/30 rounded p-1.5 max-h-32 overflow-auto">
                                {formatValue(change.to)}
                              </pre>
                            </div>
                          </div>
                        </div>
                      ));
                    })()}
                  </>
                ) : (
                  <>
                    <p className="text-sm font-medium text-muted-foreground">
                      Snapshot at v{selectedVersion.versionNumber}
                    </p>
                    {Object.entries(selectedVersion.contentSnapshot)
                      .filter(([key]) => !IGNORED_FIELDS.has(key))
                      .filter(([, value]) => value !== null && value !== undefined && value !== "")
                      .map(([key, value]) => (
                        <div key={key} className="flex items-start gap-2 text-sm">
                          <span className="font-medium min-w-[140px] text-muted-foreground">
                            {formatFieldName(key)}:
                          </span>
                          <span className="flex-1 break-all">
                            {formatValue(value)}
                          </span>
                        </div>
                      ))}
                  </>
                )}
              </div>
            )}
          </ScrollArea>

          <DialogFooter>
            {selectedVersion && (
              <Button
                variant="outline"
                className="text-orange-600 hover:text-orange-700"
                onClick={() => {
                  setSelectedVersion(null);
                  setRestoreTarget(selectedVersion);
                }}
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                Restore This Version
              </Button>
            )}
            <Button variant="ghost" onClick={() => setSelectedVersion(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Restore Confirmation */}
      <AlertDialog open={!!restoreTarget} onOpenChange={() => setRestoreTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restore Version {restoreTarget?.versionNumber}?</AlertDialogTitle>
            <AlertDialogDescription>
              This will restore the content to how it was in version {restoreTarget?.versionNumber}.
              The current state will be saved as a new version before restoring, so you can undo this action later.
              <br /><br />
              <strong>Note:</strong> This restores content fields only — status and workflow state are not changed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-orange-600 hover:bg-orange-700"
              onClick={() => restoreTarget && restoreMutation.mutate(restoreTarget.versionId)}
              disabled={restoreMutation.isPending}
            >
              {restoreMutation.isPending ? "Restoring..." : "Restore"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
