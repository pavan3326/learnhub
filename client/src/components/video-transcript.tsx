import { useEffect, useState, useRef } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageSquare, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface VTTCue {
  id: string;
  startTime: number;
  endTime: number;
  text: string;
}

interface VideoTranscriptProps {
  captionSrc: string;
  currentTime: number;
  onSeek: (time: number) => void;
}

function parseVTT(raw: string): VTTCue[] {
  const cues: VTTCue[] = [];
  // Remove BOM and normalize line endings
  const clean = raw.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const blocks = clean.split(/\n\n+/);

  let idx = 0;
  for (const block of blocks) {
    const lines = block.trim().split("\n");
    if (lines.length < 2) continue;

    // Find the timestamp line
    let tsLine = -1;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].includes("-->")) {
        tsLine = i;
        break;
      }
    }
    if (tsLine === -1) continue;

    const [startStr, endStr] = lines[tsLine].split("-->").map((s) => s.trim());
    const startTime = parseTimestamp(startStr);
    const endTime = parseTimestamp(endStr);
    const text = lines
      .slice(tsLine + 1)
      .join(" ")
      .replace(/<[^>]+>/g, "") // strip HTML tags
      .trim();

    if (text && !isNaN(startTime) && !isNaN(endTime)) {
      cues.push({ id: `cue-${idx++}`, startTime, endTime, text });
    }
  }

  return cues;
}

function parseTimestamp(ts: string): number {
  const parts = ts.split(":");
  if (parts.length === 3) {
    const [h, m, rest] = parts;
    const [s, ms] = rest.split(".");
    return parseInt(h) * 3600 + parseInt(m) * 60 + parseInt(s) + (parseInt(ms || "0") / 1000);
  }
  if (parts.length === 2) {
    const [m, rest] = parts;
    const [s, ms] = rest.split(".");
    return parseInt(m) * 60 + parseInt(s) + (parseInt(ms || "0") / 1000);
  }
  return 0;
}

function formatTimestamp(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function VideoTranscript({ captionSrc, currentTime, onSeek }: VideoTranscriptProps) {
  const [cues, setCues] = useState<VTTCue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLDivElement>(null);
  const userScrolled = useRef(false);
  const scrollTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Fetch and parse VTT
  useEffect(() => {
    setLoading(true);
    setError(null);

    fetch(captionSrc)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load captions");
        return res.text();
      })
      .then((text) => {
        const parsed = parseVTT(text);
        if (parsed.length === 0) {
          setError("No captions found in the file.");
        }
        setCues(parsed);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [captionSrc]);

  // Auto-scroll to active cue
  useEffect(() => {
    if (userScrolled.current || !activeRef.current) return;
    activeRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [currentTime]);

  const handleScroll = () => {
    userScrolled.current = true;
    if (scrollTimeout.current) clearTimeout(scrollTimeout.current);
    scrollTimeout.current = setTimeout(() => {
      userScrolled.current = false;
    }, 5000);
  };

  const activeCueIndex = cues.findIndex(
    (cue) => currentTime >= cue.startTime && currentTime < cue.endTime
  );

  if (loading) {
    return (
      <Card>
        <CardContent className="py-4 text-center text-sm text-muted-foreground">
          Loading transcript...
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="py-4 text-center text-sm text-destructive">
          {error}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="video-transcript">
      <CardHeader className="py-3 px-4 flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <MessageSquare className="h-4 w-4" />
          Transcript
        </CardTitle>
        <span className="text-xs text-muted-foreground">{cues.length} segments</span>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea
          className="max-h-[300px] overflow-y-auto"
          ref={scrollRef}
          onScrollCapture={handleScroll}
        >
          <div className="p-4 space-y-1">
            {cues.map((cue, i) => {
              const isActive = i === activeCueIndex;
              return (
                <div
                  key={cue.id}
                  ref={isActive ? activeRef : undefined}
                  className={cn(
                    "flex gap-3 px-2 py-1.5 rounded cursor-pointer transition-colors group",
                    isActive
                      ? "bg-primary/10 border-l-2 border-primary"
                      : "hover:bg-muted/50 border-l-2 border-transparent"
                  )}
                  onClick={() => onSeek(cue.startTime)}
                  data-testid={`transcript-cue-${i}`}
                >
                  <span
                    className={cn(
                      "text-xs font-mono shrink-0 pt-0.5",
                      isActive ? "text-primary font-semibold" : "text-muted-foreground"
                    )}
                  >
                    {formatTimestamp(cue.startTime)}
                  </span>
                  <span
                    className={cn(
                      "text-sm leading-relaxed",
                      isActive ? "text-foreground font-medium" : "text-muted-foreground"
                    )}
                  >
                    {cue.text}
                  </span>
                </div>
              );
            })}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
