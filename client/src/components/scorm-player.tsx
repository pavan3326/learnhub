import { useEffect, useRef, useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Maximize2,
  Minimize2,
  RotateCcw,
  Play,
  CheckCircle,
  AlertCircle,
  Loader2,
  Package,
} from "lucide-react";
import { ScormRuntime } from "@/lib/scorm-runtime";

interface ScormPackageInfo {
  packageId: string;
  assetId: string;
  title: string | null;
  description: string | null;
  scormVersion: string;
  launchUrl: string;
  totalSlides: number | null;
  status: string;
  errorMessage: string | null;
}

interface ScormPlayerProps {
  packageId: string;
  unitId: string;
  onComplete?: () => void;
}

export function ScormPlayer({ packageId, unitId, onComplete }: ScormPlayerProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const runtimeRef = useRef<ScormRuntime | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lessonStatus, setLessonStatus] = useState("not attempted");
  const [score, setScore] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Fetch package info
  const { data: scormPackage, isLoading: packageLoading } = useQuery<ScormPackageInfo>({
    queryKey: ["/api/cms/scorm/package", packageId],
    queryFn: async () => {
      const headers: Record<string, string> = {};
      try {
        const stored = localStorage.getItem("lms_user");
        if (stored) {
          const u = JSON.parse(stored);
          if (u.id) headers["x-user-id"] = u.id;
        }
      } catch {}
      const res = await fetch(`/api/cms/scorm/package/${packageId}`, { headers });
      if (!res.ok) throw new Error("Failed to load SCORM package");
      return res.json();
    },
    enabled: !!packageId,
  });

  // Initialize SCORM runtime once we have package info
  useEffect(() => {
    if (!scormPackage || scormPackage.status !== "ready") return;

    const runtime = new ScormRuntime({
      unitId,
      packageId: scormPackage.packageId,
      onStatusChange: (status) => {
        setLessonStatus(status);
      },
      onComplete: () => {
        onComplete?.();
      },
      onScoreChange: (newScore) => {
        setScore(newScore);
      },
    });

    runtimeRef.current = runtime;

    // Load saved data from server
    runtime.loadFromServer().then(() => {
      setLessonStatus(runtime.getLessonStatus());
      setScore(runtime.getScore());
    });

    return () => {
      runtime.destroy();
      runtimeRef.current = null;
    };
  }, [scormPackage, unitId, packageId, onComplete]);

  // Install API on iframe window when it loads
  const handleIframeLoad = useCallback(() => {
    setIsLoading(false);
    if (!runtimeRef.current || !iframeRef.current) return;

    try {
      const iframeWindow = iframeRef.current.contentWindow;
      if (iframeWindow) {
        runtimeRef.current.installOnWindow(iframeWindow);
      }
    } catch (err) {
      console.warn("Could not install SCORM API on iframe:", err);
    }
  }, []);

  // Handle iframe errors  
  const handleIframeError = useCallback(() => {
    setIsLoading(false);
    setError("Failed to load SCORM content");
  }, []);

  // Toggle fullscreen
  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;

    if (!isFullscreen) {
      if (containerRef.current.requestFullscreen) {
        containerRef.current.requestFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  }, [isFullscreen]);

  // Listen for fullscreen changes
  useEffect(() => {
    const handler = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  // Restart SCORM content
  const handleRestart = useCallback(() => {
    if (iframeRef.current && scormPackage) {
      setIsLoading(true);
      // Destroy existing runtime
      runtimeRef.current?.destroy();

      // Create fresh runtime
      const runtime = new ScormRuntime({
        unitId,
        packageId: scormPackage.packageId,
        onStatusChange: (status) => setLessonStatus(status),
        onComplete: () => onComplete?.(),
        onScoreChange: (newScore) => setScore(newScore),
      });
      runtimeRef.current = runtime;

      // Reload the iframe
      const src = iframeRef.current.src;
      iframeRef.current.src = "";
      setTimeout(() => {
        if (iframeRef.current) iframeRef.current.src = src;
      }, 100);
    }
  }, [scormPackage, unitId, onComplete]);

  // Loading state
  if (packageLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            <span className="text-muted-foreground">Loading SCORM package...</span>
          </div>
          <Skeleton className="h-[400px] w-full mt-4 rounded-lg" />
        </CardContent>
      </Card>
    );
  }

  // Error states
  if (!scormPackage) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-3 text-destructive">
            <AlertCircle className="h-5 w-5" />
            <span>SCORM package not found</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (scormPackage.status === "error") {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-3 text-destructive">
            <AlertCircle className="h-5 w-5" />
            <div>
              <p className="font-medium">SCORM Package Error</p>
              <p className="text-sm text-muted-foreground">{scormPackage.errorMessage || "Failed to process package"}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (scormPackage.status === "processing") {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            <span className="text-muted-foreground">Processing SCORM package...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  const contentUrl = `/api/scorm-content/${scormPackage.packageId}/${scormPackage.launchUrl}`;

  const statusBadge: Record<string, { variant: "default" | "secondary" | "outline" | "destructive"; label: string }> = {
    "not attempted": { variant: "secondary", label: "Not Started" },
    "incomplete": { variant: "outline", label: "In Progress" },
    "completed": { variant: "default", label: "Completed" },
    "passed": { variant: "default", label: "Passed" },
    "failed": { variant: "destructive", label: "Failed" },
    "browsed": { variant: "secondary", label: "Browsed" },
  };

  const status = statusBadge[lessonStatus] || statusBadge["not attempted"];

  return (
    <div ref={containerRef} className={`rounded-lg border bg-background ${isFullscreen ? "fixed inset-0 z-50" : ""}`}>
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b bg-muted/30">
        <div className="flex items-center gap-3">
          <Package className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium truncate max-w-[300px]">
            {scormPackage.title || "SCORM Content"}
          </span>
          <Badge variant={status.variant} className="text-xs">
            {status.label}
          </Badge>
          {score !== null && (
            <Badge variant="outline" className="text-xs">
              Score: {score}%
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={handleRestart}
            title="Restart"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {/* Content area */}
      <div className="relative">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/80 z-10">
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="text-sm text-muted-foreground">Loading content...</span>
            </div>
          </div>
        )}

        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/80 z-10">
            <div className="flex flex-col items-center gap-2 text-destructive">
              <AlertCircle className="h-8 w-8" />
              <span className="text-sm">{error}</span>
              <Button variant="outline" size="sm" onClick={handleRestart}>
                <RotateCcw className="h-3 w-3 mr-1" /> Retry
              </Button>
            </div>
          </div>
        )}

        <iframe
          ref={iframeRef}
          src={contentUrl}
          className={`w-full border-0 ${isFullscreen ? "h-[calc(100vh-48px)]" : "h-[600px]"}`}
          title={scormPackage.title || "SCORM Content"}
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          onLoad={handleIframeLoad}
          onError={handleIframeError}
        />
      </div>

      {/* Footer with completion info */}
      {(lessonStatus === "completed" || lessonStatus === "passed") && (
        <div className="flex items-center gap-2 px-4 py-2 border-t bg-green-50 dark:bg-green-950/20">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <span className="text-sm text-green-700 dark:text-green-400">
            Content {lessonStatus === "passed" ? "passed" : "completed"} successfully
            {score !== null && ` — Score: ${score}%`}
          </span>
        </div>
      )}
    </div>
  );
}
