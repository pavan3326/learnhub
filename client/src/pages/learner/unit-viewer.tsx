import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link, useLocation, useSearch } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  ArrowLeft,
  FileText,
  Video,
  Image,
  HelpCircle,
  Code,
  Globe,
  Clock,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Paperclip,
  Download,
  ExternalLink,
  Target,
  Play,
  BookOpen,
  ClipboardCheck,
  Loader2,
  FileSpreadsheet,
  Presentation,
  Maximize2,
  MessageSquare,
  StickyNote,
} from "lucide-react";
import type { Simulation, SimulationUnitLink, CMSProductWithFullContent, CMSProductWithProgress } from "@shared/schema";
import { celebrateCompletion } from "@/lib/confetti";
import { NotesPanel } from "@/components/notes-panel";

interface CMSUnitBlock {
  blockId: string;
  blockKey: string;
  blockType: string;
  contentData: any;
  orderIndex: number;
}

interface CMSUnit {
  unitId: string;
  unitKey: string;
  title: string;
  description: string | null;
  unitType: string;
  estimatedDuration: number | null;
  status: string;
  blocks: CMSUnitBlock[];
}

type SimulationWithLink = Simulation & { link: SimulationUnitLink };

function SimulationCard({ simulation }: { simulation: SimulationWithLink }) {
  const isAssessment = simulation.link.isAssessment;
  
  return (
    <Card className="hover-elevate" data-testid={`simulation-card-${simulation.simulationId}`}>
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          {isAssessment ? (
            <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
              <ClipboardCheck className="h-5 w-5 text-orange-600 dark:text-orange-400" />
            </div>
          ) : (
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <Target className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
          )}
          <div className="flex-1">
            <CardTitle className="text-base">{simulation.title}</CardTitle>
            <CardDescription className="text-sm">
              {isAssessment ? "Graded Assessment" : "Practice Simulation"}
            </CardDescription>
          </div>
          <Badge variant={isAssessment ? "default" : "secondary"}>
            {isAssessment ? "Assessment" : "Practice"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pb-2">
        {simulation.description && (
          <p className="text-sm text-muted-foreground mb-3">{simulation.description}</p>
        )}
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1">
            <Clock className="h-4 w-4" />
            ~{simulation.estimatedMinutes || 10} min
          </span>
          <span className="flex items-center gap-1">
            <Target className="h-4 w-4" />
            {simulation.passingScore || 80}% to pass
          </span>
          {simulation.pointsReward && (
            <span className="flex items-center gap-1">
              +{simulation.pointsReward} pts
            </span>
          )}
        </div>
      </CardContent>
      <CardFooter>
        <Link href={`/learn/simulations/${simulation.simulationId}`} className="w-full">
          <Button className="w-full" data-testid={`button-start-simulation-${simulation.simulationId}`}>
            <Play className="h-4 w-4 mr-2" />
            {isAssessment ? "Start Assessment" : "Start Practice"}
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
}

function BlockTypeIcon({ type }: { type: string }) {
  switch (type) {
    case "text":
      return <FileText className="h-5 w-5" />;
    case "video":
      return <Video className="h-5 w-5" />;
    case "image":
      return <Image className="h-5 w-5" />;
    case "file":
      return <Paperclip className="h-5 w-5" />;
    case "quiz":
      return <HelpCircle className="h-5 w-5" />;
    case "code":
      return <Code className="h-5 w-5" />;
    case "embed":
      return <Globe className="h-5 w-5" />;
    default:
      return <FileText className="h-5 w-5" />;
  }
}

function TextBlock({ data }: { data: any }) {
  return (
    <div className="prose dark:prose-invert max-w-none">
      <div dangerouslySetInnerHTML={{ __html: data?.content || data?.html || "<p>No content</p>" }} />
    </div>
  );
}

function VideoBlock({ data, onProgress }: { data: any; onProgress?: (percent: number) => void }) {
  const videoUrl = data?.url || data?.videoUrl || "";
  const isYouTube = videoUrl.includes("youtube.com") || videoUrl.includes("youtu.be");
  const isVimeo = videoUrl.includes("vimeo.com");
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hasReportedComplete, setHasReportedComplete] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !onProgress) return;

    const handleTimeUpdate = () => {
      if (video.duration > 0) {
        const percent = (video.currentTime / video.duration) * 100;
        if (percent >= 90 && !hasReportedComplete) {
          setHasReportedComplete(true);
          onProgress(100);
        }
      }
    };

    video.addEventListener("timeupdate", handleTimeUpdate);
    return () => video.removeEventListener("timeupdate", handleTimeUpdate);
  }, [onProgress, hasReportedComplete]);

  if (isYouTube) {
    const videoId = videoUrl.includes("youtu.be")
      ? videoUrl.split("/").pop()
      : new URLSearchParams(new URL(videoUrl).search).get("v");
    return (
      <div className="aspect-video rounded-lg overflow-hidden">
        <iframe
          src={`https://www.youtube.com/embed/${videoId}?enablejsapi=1`}
          className="w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          title={data?.title || "Video"}
          data-testid="video-youtube"
        />
      </div>
    );
  }

  if (isVimeo) {
    const videoId = videoUrl.split("/").pop();
    return (
      <div className="aspect-video rounded-lg overflow-hidden">
        <iframe
          src={`https://player.vimeo.com/video/${videoId}`}
          className="w-full h-full"
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
          title={data?.title || "Video"}
          data-testid="video-vimeo"
        />
      </div>
    );
  }

  return (
    <div className="aspect-video rounded-lg overflow-hidden bg-muted flex items-center justify-center">
      <video ref={videoRef} controls className="w-full h-full" data-testid="video-html5">
        <source src={videoUrl} />
        Your browser does not support the video tag.
      </video>
    </div>
  );
}

function ImageBlock({ data }: { data: any }) {
  return (
    <div className="rounded-lg overflow-hidden">
      <img
        src={data?.url || data?.imageUrl || "/placeholder.png"}
        alt={data?.alt || data?.caption || "Image"}
        className="w-full h-auto object-cover"
      />
      {data?.caption && (
        <p className="text-sm text-muted-foreground text-center mt-2">{data.caption}</p>
      )}
    </div>
  );
}

function QuizBlock({ data }: { data: any }) {
  return (
    <Card className="border-2 border-primary/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <HelpCircle className="h-5 w-5 text-primary" />
          Knowledge Check
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="font-medium mb-4">{data?.question || "Quiz question"}</p>
        <div className="space-y-2">
          {(data?.options || []).map((option: string, idx: number) => (
            <div
              key={idx}
              className="p-3 rounded-lg border cursor-pointer hover-elevate"
            >
              <span className="font-medium mr-2">{String.fromCharCode(65 + idx)}.</span>
              {option}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function CodeBlock({ data }: { data: any }) {
  return (
    <div className="rounded-lg overflow-hidden">
      <div className="bg-muted px-4 py-2 flex items-center justify-between border-b">
        <span className="text-sm font-medium">{data?.language || "Code"}</span>
        <Button variant="ghost" size="sm">Copy</Button>
      </div>
      <pre className="p-4 bg-muted/50 overflow-x-auto">
        <code className="text-sm font-mono">{data?.code || data?.content || "// Code here"}</code>
      </pre>
    </div>
  );
}

function EmbedBlock({ data }: { data: any }) {
  return (
    <div className="rounded-lg overflow-hidden border">
      <iframe
        src={data?.url || data?.embedUrl || ""}
        className="w-full aspect-video"
        title={data?.title || "Embedded content"}
      />
    </div>
  );
}

function FileBlock({ data }: { data: any }) {
  const url = data?.url || "";
  const title = data?.title || url.split("/").pop() || "Attachment";
  const description = data?.description || "";
  
  return (
    <Card className="border">
      <CardContent className="p-4">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-muted rounded-lg">
            <Paperclip className="h-6 w-6 text-muted-foreground" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium truncate">{title}</p>
            {description && (
              <p className="text-sm text-muted-foreground">{description}</p>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              asChild
              data-testid="button-download-attachment"
            >
              <a href={url} download target="_blank" rel="noopener noreferrer">
                <Download className="h-4 w-4 mr-2" />
                Download
              </a>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              asChild
              aria-label="Open file in new tab"
              data-testid="button-open-attachment"
            >
              <a href={url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4" />
              </a>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function DocumentBlock({ data }: { data: any }) {
  const url = data?.url || "";
  const title = data?.title || "Document";
  const description = data?.description || "";
  const assetId = data?.assetId;
  const [assetMetadata, setAssetMetadata] = useState<{ fileName?: string; fileType?: string } | null>(null);
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [isLoadingSignedUrl, setIsLoadingSignedUrl] = useState(false);
  const [signedUrlError, setSignedUrlError] = useState(false);
  
  // Fetch asset metadata if not provided in contentData
  useEffect(() => {
    if (assetId && !data?.fileType && !data?.fileName) {
      fetch(`/api/cms/assets`)
        .then(res => res.json())
        .then((assets: any[]) => {
          const asset = assets.find((a: any) => a.assetId === assetId);
          if (asset) {
            setAssetMetadata({
              fileName: asset.originalFilename || asset.fileName || asset.name,
              fileType: asset.fileType,
            });
          }
        })
        .catch(() => {});
    }
  }, [assetId, data?.fileType, data?.fileName]);
  
  const fileName = data?.fileName || data?.originalFilename || data?.name || assetMetadata?.fileName || title || "";
  const fileType = data?.fileType || data?.mimeType || assetMetadata?.fileType || "";
  
  const getFileExtension = (fileUrl: string): string => {
    const parts = fileUrl.split(".");
    return parts.length > 1 ? parts.pop()?.toLowerCase() || "" : "";
  };
  
  const extensionFromUrl = getFileExtension(url);
  const extensionFromName = getFileExtension(fileName);
  const extension = extensionFromUrl || extensionFromName;
  
  const pdfMimeTypes = ["application/pdf"];
  const pptMimeTypes = ["application/vnd.ms-powerpoint", "application/vnd.openxmlformats-officedocument.presentationml.presentation"];
  const wordMimeTypes = ["application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
  const excelMimeTypes = ["application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"];
  
  const isPDF = extension === "pdf" || pdfMimeTypes.includes(fileType);
  const isPPT = ["ppt", "pptx"].includes(extension) || pptMimeTypes.includes(fileType);
  const isWord = ["doc", "docx"].includes(extension) || wordMimeTypes.includes(fileType);
  const isExcel = ["xls", "xlsx"].includes(extension) || excelMimeTypes.includes(fileType);
  const isOfficeDoc = isPPT || isWord || isExcel;
  
  const isInternalUrl = url.startsWith("/objects/");
  
  useEffect(() => {
    if (isOfficeDoc && isInternalUrl && !signedUrl && !isLoadingSignedUrl) {
      setIsLoadingSignedUrl(true);
      apiRequest("POST", "/api/objects/signed-url", { objectPath: url })
        .then((data: any) => {
          if (data.signedUrl) {
            setSignedUrl(data.signedUrl);
          } else {
            setSignedUrlError(true);
          }
        })
        .catch(() => setSignedUrlError(true))
        .finally(() => setIsLoadingSignedUrl(false));
    }
  }, [url, isOfficeDoc, isInternalUrl, signedUrl, isLoadingSignedUrl]);
  
  const canViewInline = isPDF || (isOfficeDoc && (!isInternalUrl || signedUrl));
  
  const getDocumentIcon = () => {
    if (isPDF) return FileText;
    if (isPPT) return Presentation;
    if (isExcel) return FileSpreadsheet;
    return FileText;
  };
  
  const DocumentIcon = getDocumentIcon();
  
  const getViewerUrl = (): string => {
    if (isPDF) {
      return url;
    }
    if (isOfficeDoc) {
      const docUrl = signedUrl || url;
      return `https://docs.google.com/viewer?url=${encodeURIComponent(docUrl)}&embedded=true`;
    }
    return "";
  };
  
  const getDocumentType = (): string => {
    if (isPDF) return "PDF Document";
    if (isPPT) return "Presentation";
    if (isWord) return "Word Document";
    if (isExcel) return "Spreadsheet";
    return "Document";
  };

  return (
    <Card className="border">
      <div className="flex items-center justify-between p-4 border-b bg-muted/30">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <DocumentIcon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="font-medium">{title}</p>
            <p className="text-xs text-muted-foreground">{getDocumentType()}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            asChild
            data-testid="button-download-document"
          >
            <a href={url} download target="_blank" rel="noopener noreferrer">
              <Download className="h-4 w-4 mr-2" />
              Download
            </a>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            asChild
            aria-label="Open in new tab"
            data-testid="button-fullscreen-document"
          >
            <a href={url} target="_blank" rel="noopener noreferrer">
              <Maximize2 className="h-4 w-4" />
            </a>
          </Button>
        </div>
      </div>
      {description && (
        <p className="px-4 py-2 text-sm text-muted-foreground border-b">
          {description}
        </p>
      )}
      {isLoadingSignedUrl ? (
        <div className="flex items-center justify-center py-16 px-6 bg-muted/20">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <span className="ml-3 text-muted-foreground">Loading document viewer...</span>
        </div>
      ) : canViewInline && !signedUrlError ? (
        <div className="relative w-full" style={{ height: "70vh", minHeight: "500px" }}>
          <iframe
            src={getViewerUrl()}
            className="absolute inset-0 w-full h-full border-0"
            title={title}
            data-testid={isPDF ? "document-viewer-pdf" : "document-viewer-office"}
          />
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 px-6 bg-muted/20">
          <div className="p-4 bg-muted rounded-full mb-4">
            <DocumentIcon className="h-12 w-12 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-medium mb-2">View {getDocumentType()}</h3>
          <p className="text-sm text-muted-foreground text-center max-w-md mb-6">
            This document can be viewed by downloading it or opening in a new tab. 
            Click the button below to open the {getDocumentType().toLowerCase()}.
          </p>
          <div className="flex gap-3">
            <Button asChild data-testid="button-open-document-large">
              <a href={url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4 mr-2" />
                Open Document
              </a>
            </Button>
            <Button variant="outline" asChild data-testid="button-download-document-large">
              <a href={url} download target="_blank" rel="noopener noreferrer">
                <Download className="h-4 w-4 mr-2" />
                Download
              </a>
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}

function ContentBlock({ block, onBlockComplete }: { block: CMSUnitBlock; onBlockComplete?: () => void }) {
  const data = block.contentData;

  switch (block.blockType) {
    case "text":
      return <TextBlock data={data} />;
    case "video":
      return <VideoBlock data={data} onProgress={(percent) => percent >= 100 && onBlockComplete?.()} />;
    case "image":
      return <ImageBlock data={data} />;
    case "file":
      return <FileBlock data={data} />;
    case "document":
      return <DocumentBlock data={data} />;
    case "quiz":
      return <QuizBlock data={data} />;
    case "code":
      return <CodeBlock data={data} />;
    case "embed":
      return <EmbedBlock data={data} />;
    default:
      return (
        <div className="p-4 bg-muted rounded-lg">
          <p className="text-muted-foreground">Unknown block type: {block.blockType}</p>
        </div>
      );
  }
}

export default function LearnerUnitViewer() {
  const [, params] = useRoute("/learn/units/:id");
  const unitId = params?.id;
  const [, navigate] = useLocation();
  const searchString = useSearch();
  const { toast } = useToast();
  
  const searchParams = new URLSearchParams(searchString);
  const productId = searchParams.get("productId");

  const { data: unit, isLoading, error } = useQuery<CMSUnit>({
    queryKey: [`/api/learner/cms-units/${unitId}`],
    enabled: !!unitId,
  });

  const { data: product } = useQuery<CMSProductWithFullContent>({
    queryKey: ["/api/learner/cms-products", productId],
    enabled: !!productId,
  });

  const { data: enrollments } = useQuery<CMSProductWithProgress[]>({
    queryKey: ["/api/learner/product-enrollments"],
  });

  const { data: unitProgress } = useQuery<{ unitId: string; status: string; completedAt?: string }[]>({
    queryKey: ["/api/learner/unit-progress"],
  });

  const { data: linkedSimulations = [] } = useQuery<SimulationWithLink[]>({
    queryKey: [`/api/units/${unitId}/simulations`],
    enabled: !!unitId,
  });

  const enrollment = enrollments?.find(e => e.productId === productId);
  const currentUnitProgress = unitProgress?.find(p => p.unitId === unitId);
  const isUnitCompleted = currentUnitProgress?.status === "completed";

  const allUnits = useMemo(() => {
    if (!product?.modules) return [];
    const units: { unitId: string; title: string; moduleTitle: string }[] = [];
    for (const mod of product.modules) {
      if (mod.units) {
        for (const unit of mod.units) {
          units.push({ 
            unitId: unit.unitId, 
            title: unit.title, 
            moduleTitle: mod.title 
          });
        }
      }
    }
    return units;
  }, [product]);

  const currentIndex = allUnits.findIndex(u => u.unitId === unitId);
  const prevUnit = currentIndex > 0 ? allUnits[currentIndex - 1] : null;
  const nextUnit = currentIndex < allUnits.length - 1 ? allUnits[currentIndex + 1] : null;

  const updateEnrollmentMutation = useMutation({
    mutationFn: async ({ enrollmentId, status }: { enrollmentId: string; status: string }) => {
      return apiRequest("PATCH", `/api/learner/product-enrollments/${enrollmentId}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/learner/product-enrollments"] });
    },
  });

  const markCompleteMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/learner/unit-progress/${unitId}`, { status: "completed", autoCompleted: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/learner/unit-progress"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learner/product-enrollments"] });
      celebrateCompletion();
      toast({
        title: "Unit completed!",
        description: "Your progress has been saved.",
      });
    },
    onError: () => {
      toast({
        title: "Failed to mark complete",
        description: "Please try again.",
        variant: "destructive",
      });
    },
  });

  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const [hasReachedBottom, setHasReachedBottom] = useState(false);
  const [timeSpent, setTimeSpent] = useState(0);
  const [contentIsShort, setContentIsShort] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showNotes, setShowNotes] = useState(false);
  const autoCompleteTriggered = useRef(false);
  const MIN_TIME_FOR_COMPLETION = 10;
  const MIN_TIME_FOR_SHORT_CONTENT = 30;

  useEffect(() => {
    if (isUnitCompleted) return;
    const timer = setInterval(() => {
      setTimeSpent(prev => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isUnitCompleted]);

  useEffect(() => {
    setHasReachedBottom(false);
    setTimeSpent(0);
    setContentIsShort(false);
    setScrollProgress(0);
    autoCompleteTriggered.current = false;
  }, [unitId]);

  useEffect(() => {
    const checkContentHeight = () => {
      const container = scrollAreaRef.current;
      if (container) {
        const isShort = container.scrollHeight <= container.clientHeight + 50;
        setContentIsShort(isShort);
        if (isShort) {
          setHasReachedBottom(true);
        }
      }
    };
    const timer = setTimeout(checkContentHeight, 500);
    return () => clearTimeout(timer);
  }, [unit]);

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    const scrollable = target.scrollHeight - target.clientHeight;
    if (scrollable > 0) {
      setScrollProgress(Math.min(100, (target.scrollTop / scrollable) * 100));
    }
    if (hasReachedBottom || isUnitCompleted) return;
    const scrolledToBottom = target.scrollHeight - target.scrollTop <= target.clientHeight + 100;
    if (scrolledToBottom) {
      setHasReachedBottom(true);
    }
  }, [hasReachedBottom, isUnitCompleted]);

  useEffect(() => {
    const timeThreshold = contentIsShort ? MIN_TIME_FOR_SHORT_CONTENT : MIN_TIME_FOR_COMPLETION;
    if (
      hasReachedBottom && 
      timeSpent >= timeThreshold && 
      !isUnitCompleted && 
      !autoCompleteTriggered.current &&
      !markCompleteMutation.isPending
    ) {
      autoCompleteTriggered.current = true;
      markCompleteMutation.mutate();
    }
  }, [hasReachedBottom, timeSpent, isUnitCompleted, markCompleteMutation.isPending, contentIsShort]);

  const handleBlockComplete = useCallback(() => {
    if (!isUnitCompleted && !autoCompleteTriggered.current && !markCompleteMutation.isPending) {
      autoCompleteTriggered.current = true;
      markCompleteMutation.mutate();
    }
  }, [isUnitCompleted, markCompleteMutation.isPending]);

  useEffect(() => {
    if (enrollment && enrollment.enrollmentStatus === "not_started") {
      updateEnrollmentMutation.mutate({ 
        enrollmentId: enrollment.enrollmentId, 
        status: "in_progress" 
      });
    }
  }, [enrollment?.enrollmentId, enrollment?.enrollmentStatus]);

  const handleNavigate = (targetUnitId: string) => {
    const params = productId ? `?productId=${productId}` : "";
    navigate(`/learn/units/${targetUnitId}${params}`);
  };

  const handleMarkComplete = () => {
    if (!autoCompleteTriggered.current) {
      autoCompleteTriggered.current = true;
      markCompleteMutation.mutate();
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-6 max-w-4xl mx-auto">
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  if (error || !unit) {
    return (
      <div className="p-6 text-center">
        <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
        <h2 className="text-xl font-semibold mb-2">Content Not Available</h2>
        <p className="text-muted-foreground mb-4">This content is not published or doesn't exist.</p>
        <Link href="/catalog">
          <Button>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Catalog
          </Button>
        </Link>
      </div>
    );
  }

  const sortedBlocks = [...(unit.blocks || [])].sort((a, b) => a.orderIndex - b.orderIndex);

  return (
    <div className="flex h-screen overflow-hidden" data-testid="learner-unit-viewer">
    <div className="flex-1 min-h-0 bg-background flex flex-col">
      {/* Scroll progress bar */}
      <div className="sticky top-0 left-0 right-0 z-50 h-1 bg-muted">
        <div
          className="h-full bg-primary transition-all duration-150 ease-out"
          style={{ width: `${scrollProgress}%` }}
          role="progressbar"
          aria-valuenow={Math.round(scrollProgress)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Reading progress"
        />
      </div>
      <div className="sticky top-0 bg-background/95 backdrop-blur border-b z-10">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" data-testid="button-back" onClick={() => navigate(productId ? `/learn/product/${productId}` : "/my-learning")}>
                  <ArrowLeft className="h-4 w-4" />
              </Button>
              <div>
                <h1 className="text-lg font-semibold" data-testid="text-unit-title">{unit.title}</h1>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Badge variant="outline">{unit.unitType}</Badge>
                  {unit.difficulty && (
                    <Badge variant="outline" className="capitalize">{unit.difficulty}</Badge>
                  )}
                  {unit.estimatedDuration && (
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {unit.estimatedDuration} min
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant={showNotes ? "secondary" : "outline"}
                onClick={() => setShowNotes(!showNotes)}
                data-testid="button-notes"
                aria-label="Toggle notes panel"
              >
                <StickyNote className="h-4 w-4 mr-2" />
                Notes
              </Button>
              <Link href={`/forums?unitId=${unit.unitId}`}>
                <Button variant="outline" data-testid="button-discuss">
                  <MessageSquare className="h-4 w-4 mr-2" />
                  Discuss
                </Button>
              </Link>
              <Button 
                variant={isUnitCompleted ? "secondary" : "outline"} 
                onClick={handleMarkComplete}
                disabled={markCompleteMutation.isPending || isUnitCompleted}
                data-testid="button-mark-complete"
              >
                {markCompleteMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <CheckCircle className={`h-4 w-4 mr-2 ${isUnitCompleted ? "text-green-500" : ""}`} />
                )}
                {isUnitCompleted ? "Completed" : "Mark Complete"}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div 
        ref={scrollAreaRef}
        className="h-[calc(100vh-80px)] md:h-[calc(100vh-80px)] pb-16 md:pb-0 overflow-y-auto"
        onScroll={handleScroll}
      >
        <div className="max-w-4xl mx-auto px-6 py-8 space-y-8">
          {unit.description && (
            <div className="bg-muted/50 rounded-lg p-4">
              <p className="text-muted-foreground">{unit.description}</p>
            </div>
          )}

          {sortedBlocks.length === 0 && linkedSimulations.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">No content blocks in this unit yet.</p>
              </CardContent>
            </Card>
          ) : (
            <>
              {sortedBlocks.map((block) => (
                <div key={block.blockId} data-testid={`block-${block.blockId}`}>
                  <ContentBlock block={block} onBlockComplete={handleBlockComplete} />
                </div>
              ))}

              {linkedSimulations.length > 0 && (
                <div className="space-y-4" data-testid="simulations-section">
                  <div className="flex items-center gap-2">
                    <Target className="h-5 w-5 text-primary" />
                    <h2 className="text-lg font-semibold">Interactive Simulations</h2>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    {linkedSimulations.map((sim) => (
                      <SimulationCard key={sim.simulationId} simulation={sim} />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          <div className="flex items-center justify-between pt-8 border-t">
            <Button 
              variant="outline" 
              disabled={!prevUnit}
              onClick={() => prevUnit && handleNavigate(prevUnit.unitId)}
              data-testid="button-previous-unit"
            >
              <ChevronLeft className="h-4 w-4 mr-2" />
              {prevUnit ? prevUnit.title : "Previous"}
            </Button>
            {nextUnit ? (
              <Button 
                onClick={() => handleNavigate(nextUnit.unitId)}
                data-testid="button-next-unit"
              >
                {nextUnit.title}
                <ChevronRight className="h-4 w-4 ml-2" />
              </Button>
            ) : (
              <Button 
                onClick={() => navigate(productId ? `/learn/product/${productId}` : "/my-learning")}
                data-testid="button-finish-course"
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Finish Course
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
    {unitId && <NotesPanel unitId={unitId} isOpen={showNotes} onClose={() => setShowNotes(false)} />}
    </div>
  );
}
