import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Bookmark, Trash2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { cn } from "@/lib/utils";

export interface VideoBookmark {
  bookmarkId: string;
  userId: string;
  unitId: string;
  blockIndex: number;
  timestamp: number;
  note: string;
  createdAt: string;
}

interface VideoBookmarksProps {
  bookmarks: VideoBookmark[];
  onSeek: (time: number) => void;
  unitId: string;
  blockIndex: number;
}

function formatTimestamp(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function VideoBookmarks({ bookmarks, onSeek, unitId, blockIndex }: VideoBookmarksProps) {
  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationFn: async (bookmarkId: string) => {
      return apiRequest("DELETE", `/api/learner/video-bookmarks/${bookmarkId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [`/api/learner/video-bookmarks/${unitId}/${blockIndex}`],
      });
    },
  });

  const sorted = [...bookmarks].sort((a, b) => a.timestamp - b.timestamp);

  return (
    <Card data-testid="video-bookmarks">
      <CardHeader className="py-3 px-4 flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Bookmark className="h-4 w-4" />
          Bookmarks
        </CardTitle>
        <span className="text-xs text-muted-foreground">{bookmarks.length} bookmarks</span>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="max-h-[250px] overflow-y-auto">
          <div className="divide-y divide-border">
            {sorted.map((bm) => (
              <div
                key={bm.bookmarkId}
                className="flex items-start gap-3 px-4 py-3 hover:bg-muted/50 cursor-pointer transition-colors group"
                onClick={() => onSeek(bm.timestamp)}
                data-testid={`bookmark-${bm.bookmarkId}`}
              >
                <span className="text-xs font-mono text-primary bg-primary/10 px-2 py-1 rounded shrink-0">
                  {formatTimestamp(bm.timestamp)}
                </span>
                <div className="flex-1 min-w-0">
                  {bm.note ? (
                    <p className="text-sm text-foreground">{bm.note}</p>
                  ) : (
                    <p className="text-sm text-muted-foreground italic">No note</p>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteMutation.mutate(bm.bookmarkId);
                  }}
                  disabled={deleteMutation.isPending}
                  aria-label="Delete bookmark"
                >
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
