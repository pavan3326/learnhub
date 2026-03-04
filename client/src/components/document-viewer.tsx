import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  Download,
  Printer,
  Search,
  X,
  ChevronUp,
  ChevronDown,
  RotateCw,
  FileText,
  Presentation,
  FileSpreadsheet,
  Loader2,
  AlertTriangle,
  ExternalLink,
  StickyNote,
  BookOpen,
  ArrowUpDown,
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

// Set up PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;

// ─── Types ──────────────────────────────────────────────────────────────
interface DocumentViewerProps {
  url: string;
  title: string;
  description?: string;
  fileType?: string;
  fileName?: string;
  assetId?: string;
  unitId?: string;
  blockIndex?: number;
  userId?: string;
  onProgressUpdate?: (percent: number) => void;
  onNotesToggle?: () => void;
  showNotes?: boolean;
  watermarkText?: string;
}

type ViewMode = "single" | "continuous";

// ─── PDF Viewer Component ───────────────────────────────────────────────
function PDFViewer({
  url,
  title,
  description,
  unitId,
  blockIndex,
  userId,
  onProgressUpdate,
  onNotesToggle,
  showNotes,
  watermarkText,
}: DocumentViewerProps) {
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [scale, setScale] = useState<number>(1.0);
  const [viewMode, setViewMode] = useState<ViewMode>("continuous");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pagesViewed, setPagesViewed] = useState<Set<number>>(new Set([1]));
  const [pageInputValue, setPageInputValue] = useState("1");
  const [containerWidth, setContainerWidth] = useState<number>(800);

  const containerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fullscreenRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const observerRef = useRef<IntersectionObserver | null>(null);

  // ─── Responsive container width ──────────────────────────────────────
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width);
      }
    });
    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, []);

  // ─── Intersection observer for page tracking ─────────────────────────
  useEffect(() => {
    if (viewMode !== "continuous" || numPages === 0) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        let mostVisiblePage = currentPage;
        let maxRatio = 0;
        entries.forEach((entry) => {
          const pageNum = parseInt(entry.target.getAttribute("data-page-number") || "1");
          if (entry.isIntersecting) {
            setPagesViewed((prev) => { const next = new Set(Array.from(prev)); next.add(pageNum); return next; });
          }
          if (entry.intersectionRatio > maxRatio) {
            maxRatio = entry.intersectionRatio;
            mostVisiblePage = pageNum;
          }
        });
        if (maxRatio > 0.3) {
          setCurrentPage(mostVisiblePage);
          setPageInputValue(String(mostVisiblePage));
        }
      },
      { threshold: [0.1, 0.3, 0.5, 0.7], root: scrollRef.current }
    );

    pageRefs.current.forEach((el) => {
      observerRef.current?.observe(el);
    });

    return () => observerRef.current?.disconnect();
  }, [viewMode, numPages]);

  // ─── Report progress ─────────────────────────────────────────────────
  useEffect(() => {
    if (numPages > 0 && onProgressUpdate) {
      const percent = Math.round((pagesViewed.size / numPages) * 100);
      onProgressUpdate(percent);
    }
  }, [pagesViewed, numPages, onProgressUpdate]);

  // ─── Save progress to server ──────────────────────────────────────────
  useEffect(() => {
    if (!unitId || blockIndex === undefined || !userId || numPages === 0) return;
    const percent = Math.round((pagesViewed.size / numPages) * 100);
    const saveTimeout = setTimeout(() => {
      apiRequest("PUT", `/api/learner/document-progress/${unitId}/${blockIndex}`, {
        currentPage,
        totalPages: numPages,
        percentViewed: percent,
        maxPageReached: Math.max.apply(null, Array.from(pagesViewed)),
        pagesViewed: Array.from(pagesViewed),
      }).catch(() => {});
    }, 2000);
    return () => clearTimeout(saveTimeout);
  }, [pagesViewed, currentPage, numPages, unitId, blockIndex, userId]);

  // ─── Load saved progress ──────────────────────────────────────────────
  useEffect(() => {
    if (!unitId || blockIndex === undefined || !userId) return;
    apiRequest("GET", `/api/learner/document-progress/${unitId}/${blockIndex}`)
      .then((data: any) => {
        if (data?.currentPage) {
          setCurrentPage(data.currentPage);
          setPageInputValue(String(data.currentPage));
        }
        if (data?.pagesViewed) {
          setPagesViewed(new Set(data.pagesViewed));
        }
      })
      .catch(() => {});
  }, [unitId, blockIndex, userId]);

  // ─── Document load handlers ───────────────────────────────────────────
  const onDocumentLoadSuccess = useCallback(({ numPages: total }: { numPages: number }) => {
    setNumPages(total);
    setIsLoading(false);
    setLoadError(null);
  }, []);

  const onDocumentLoadError = useCallback((error: Error) => {
    setIsLoading(false);
    setLoadError(error.message || "Failed to load PDF document");
  }, []);

  // ─── Navigation ──────────────────────────────────────────────────────
  const goToPage = useCallback(
    (page: number) => {
      const targetPage = Math.max(1, Math.min(page, numPages));
      setCurrentPage(targetPage);
      setPageInputValue(String(targetPage));
      setPagesViewed((prev) => { const next = new Set(Array.from(prev)); next.add(targetPage); return next; });

      if (viewMode === "continuous") {
        const el = pageRefs.current.get(targetPage);
        el?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    [numPages, viewMode]
  );

  const prevPage = useCallback(() => goToPage(currentPage - 1), [currentPage, goToPage]);
  const nextPage = useCallback(() => goToPage(currentPage + 1), [currentPage, goToPage]);

  // ─── Zoom ─────────────────────────────────────────────────────────────
  const zoomIn = useCallback(() => setScale((s) => Math.min(s + 0.25, 3.0)), []);
  const zoomOut = useCallback(() => setScale((s) => Math.max(s - 0.25, 0.5)), []);
  const fitWidth = useCallback(() => {
    const width = containerRef.current?.clientWidth || 800;
    setScale(width / 650); // approx page width
  }, []);

  // ─── Fullscreen ───────────────────────────────────────────────────────
  const toggleFullscreen = useCallback(() => {
    if (!fullscreenRef.current) return;
    if (!document.fullscreenElement) {
      fullscreenRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  }, []);

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  // ─── Print ────────────────────────────────────────────────────────────
  const handlePrint = useCallback(() => {
    const printWindow = window.open(url, "_blank");
    if (printWindow) {
      printWindow.addEventListener("load", () => {
        printWindow.print();
      });
    }
  }, [url]);

  // ─── Download ─────────────────────────────────────────────────────────
  const handleDownload = useCallback(() => {
    const a = document.createElement("a");
    a.href = url;
    a.download = title || "document.pdf";
    a.target = "_blank";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [url, title]);

  // ─── Keyboard shortcuts ───────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Don't handle if typing in input
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;

      switch (e.key) {
        case "ArrowLeft":
        case "ArrowUp":
          if (viewMode === "single") { e.preventDefault(); prevPage(); }
          break;
        case "ArrowRight":
        case "ArrowDown":
          if (viewMode === "single") { e.preventDefault(); nextPage(); }
          break;
        case "+":
        case "=":
          if (e.ctrlKey || e.metaKey) { e.preventDefault(); zoomIn(); }
          break;
        case "-":
          if (e.ctrlKey || e.metaKey) { e.preventDefault(); zoomOut(); }
          break;
        case "f":
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            setShowSearch((s) => !s);
          }
          break;
        case "Escape":
          setShowSearch(false);
          break;
      }
    };

    const container = fullscreenRef.current;
    if (container) {
      container.addEventListener("keydown", handler);
      return () => container.removeEventListener("keydown", handler);
    }
  }, [viewMode, prevPage, nextPage, zoomIn, zoomOut]);

  // ─── Search highlight ────────────────────────────────────────────────
  useEffect(() => {
    if (!searchText || !scrollRef.current) return;
    const textLayers = scrollRef.current.querySelectorAll(".react-pdf__Page__textContent");
    textLayers.forEach((layer) => {
      const spans = layer.querySelectorAll("span");
      spans.forEach((span) => {
        const text = span.textContent || "";
        if (searchText && text.toLowerCase().includes(searchText.toLowerCase())) {
          span.style.backgroundColor = "rgba(255, 235, 59, 0.4)";
          span.style.borderRadius = "2px";
        } else {
          span.style.backgroundColor = "";
          span.style.borderRadius = "";
        }
      });
    });
    return () => {
      if (!scrollRef.current) return;
      const textLayers = scrollRef.current.querySelectorAll(".react-pdf__Page__textContent");
      textLayers.forEach((layer) => {
        const spans = layer.querySelectorAll("span");
        spans.forEach((span) => {
          span.style.backgroundColor = "";
          span.style.borderRadius = "";
        });
      });
    };
  }, [searchText, currentPage]);

  // ─── Page input handler ───────────────────────────────────────────────
  const handlePageInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      const page = parseInt(pageInputValue);
      if (!isNaN(page)) goToPage(page);
    }
  };

  // ─── Progress percentage ──────────────────────────────────────────────
  const progressPercent = numPages > 0 ? Math.round((pagesViewed.size / numPages) * 100) : 0;

  // ─── Calculated page width ────────────────────────────────────────────
  const pageWidth = Math.min(containerWidth - 48, 900) * scale;

  return (
    <div
      ref={fullscreenRef}
      className={`document-viewer-container flex flex-col ${
        isFullscreen ? "fixed inset-0 z-50 bg-background" : "relative"
      }`}
      tabIndex={0}
    >
      {/* Toolbar */}
      <div className="document-viewer-toolbar flex items-center gap-1 px-3 py-2 bg-muted/60 border-b flex-wrap">
        {/* Page Navigation */}
        <div className="flex items-center gap-1">
          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={prevPage}
                  disabled={currentPage <= 1}
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Previous page (←)</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <div className="flex items-center gap-1 text-sm">
            <Input
              value={pageInputValue}
              onChange={(e) => setPageInputValue(e.target.value)}
              onKeyDown={handlePageInput}
              onBlur={() => {
                const page = parseInt(pageInputValue);
                if (!isNaN(page)) goToPage(page);
              }}
              className="w-12 h-7 text-center text-xs px-1"
              aria-label="Current page"
            />
            <span className="text-muted-foreground text-xs">/ {numPages}</span>
          </div>

          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={nextPage}
                  disabled={currentPage >= numPages}
                  aria-label="Next page"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Next page (→)</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        <div className="w-px h-6 bg-border mx-1 hidden sm:block" />

        {/* Zoom Controls */}
        <div className="flex items-center gap-1">
          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={zoomOut} disabled={scale <= 0.5} aria-label="Zoom out">
                  <ZoomOut className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Zoom out (Ctrl+-)</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <Badge variant="secondary" className="text-xs px-2 h-6 min-w-[3rem] justify-center cursor-pointer" onClick={fitWidth}>
            {Math.round(scale * 100)}%
          </Badge>

          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={zoomIn} disabled={scale >= 3.0} aria-label="Zoom in">
                  <ZoomIn className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Zoom in (Ctrl++)</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        <div className="w-px h-6 bg-border mx-1 hidden sm:block" />

        {/* View Mode Toggle */}
        <TooltipProvider delayDuration={300}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setViewMode(viewMode === "single" ? "continuous" : "single")}
                aria-label="Toggle view mode"
              >
                <ArrowUpDown className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{viewMode === "single" ? "Switch to continuous scroll" : "Switch to single page"}</TooltipContent>
          </Tooltip>
        </TooltipProvider>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Progress indicator */}
        {numPages > 0 && (
          <div className="flex items-center gap-2 mr-2 hidden sm:flex">
            <div className="w-20 h-1.5 bg-muted-foreground/20 rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <span className="text-xs text-muted-foreground">{progressPercent}%</span>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex items-center gap-1">
          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setShowSearch((s) => !s)}
                  aria-label="Search"
                >
                  <Search className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Search (Ctrl+F)</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {onNotesToggle && (
            <TooltipProvider delayDuration={300}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant={showNotes ? "secondary" : "ghost"}
                    size="icon"
                    className="h-8 w-8"
                    onClick={onNotesToggle}
                    aria-label="Toggle notes"
                  >
                    <StickyNote className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Notes & Annotations</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}

          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handlePrint} aria-label="Print">
                  <Printer className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Print</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleDownload} aria-label="Download">
                  <Download className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Download</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={toggleFullscreen} aria-label="Fullscreen">
                  {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>{isFullscreen ? "Exit fullscreen" : "Fullscreen"}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      {/* Search Bar */}
      {showSearch && (
        <div className="flex items-center gap-2 px-3 py-2 bg-muted/40 border-b">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search in document..."
            className="h-7 text-sm flex-1 max-w-sm"
            autoFocus
          />
          {searchText && (
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setSearchText("")}>
              <X className="h-3 w-3" />
            </Button>
          )}
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setShowSearch(false)}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* Document Content */}
      <div
        ref={containerRef}
        className={`document-viewer-content flex-1 overflow-auto bg-muted/30 ${
          isFullscreen ? "h-[calc(100vh-48px)]" : ""
        }`}
        style={!isFullscreen ? { height: "70vh", minHeight: "500px" } : undefined}
      >
        <div ref={scrollRef} className="document-viewer-scroll h-full overflow-auto relative">
          {/* Watermark overlay */}
          {watermarkText && (
            <div className="document-viewer-watermark pointer-events-none absolute inset-0 z-10 overflow-hidden">
              <div className="flex flex-wrap gap-32 transform rotate-[-30deg] scale-150 opacity-[0.06] p-16">
                {Array.from({ length: 20 }).map((_, i) => (
                  <span key={i} className="text-2xl font-bold text-foreground whitespace-nowrap select-none">
                    {watermarkText}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Loading State */}
          {isLoading && (
            <div className="flex flex-col items-center justify-center py-20">
              <Loader2 className="h-10 w-10 animate-spin text-primary mb-3" />
              <p className="text-sm text-muted-foreground">Loading document...</p>
            </div>
          )}

          {/* Error State */}
          {loadError && (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="p-3 bg-destructive/10 rounded-full mb-4">
                <AlertTriangle className="h-8 w-8 text-destructive" />
              </div>
              <h3 className="font-medium mb-2">Failed to load document</h3>
              <p className="text-sm text-muted-foreground mb-4 max-w-md text-center">{loadError}</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => { setLoadError(null); setIsLoading(true); }}>
                  <RotateCw className="h-4 w-4 mr-2" />
                  Retry
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <a href={url} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Open in new tab
                  </a>
                </Button>
              </div>
            </div>
          )}

          {/* PDF Pages */}
          <Document
            file={url}
            onLoadSuccess={onDocumentLoadSuccess}
            onLoadError={onDocumentLoadError}
            loading={null}
            error={null}
            className="document-viewer-pdf"
          >
            {viewMode === "continuous" ? (
              <div className="flex flex-col items-center gap-4 py-4">
                {Array.from({ length: numPages }, (_, i) => i + 1).map((pageNum) => (
                  <div
                    key={pageNum}
                    ref={(el) => {
                      if (el) pageRefs.current.set(pageNum, el);
                    }}
                    data-page-number={pageNum}
                    className="document-page-wrapper shadow-md bg-white relative"
                  >
                    <Page
                      pageNumber={pageNum}
                      width={pageWidth}
                      renderTextLayer={true}
                      renderAnnotationLayer={true}
                      loading={
                        <div className="flex items-center justify-center" style={{ width: pageWidth, height: pageWidth * 1.414 }}>
                          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                        </div>
                      }
                    />
                    <div className="absolute bottom-2 right-3 text-xs text-muted-foreground bg-background/80 px-2 py-0.5 rounded">
                      {pageNum}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center py-4 min-h-full">
                <div className="document-page-wrapper shadow-md bg-white relative">
                  <Page
                    pageNumber={currentPage}
                    width={pageWidth}
                    renderTextLayer={true}
                    renderAnnotationLayer={true}
                    loading={
                      <div className="flex items-center justify-center" style={{ width: pageWidth, height: pageWidth * 1.414 }}>
                        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                      </div>
                    }
                  />
                  <div className="absolute bottom-2 right-3 text-xs text-muted-foreground bg-background/80 px-2 py-0.5 rounded">
                    {currentPage} / {numPages}
                  </div>
                </div>
              </div>
            )}
          </Document>
        </div>
      </div>

      {/* Mobile bottom toolbar - page navigation on small screens */}
      <div className="document-viewer-mobile-nav flex items-center justify-between px-4 py-2 bg-muted/60 border-t sm:hidden">
        <Button variant="ghost" size="sm" onClick={prevPage} disabled={currentPage <= 1}>
          <ChevronLeft className="h-4 w-4 mr-1" />
          Prev
        </Button>
        <span className="text-sm text-muted-foreground">
          {currentPage} / {numPages}
        </span>
        <Button variant="ghost" size="sm" onClick={nextPage} disabled={currentPage >= numPages}>
          Next
          <ChevronRight className="h-4 w-4 ml-1" />
        </Button>
      </div>
    </div>
  );
}

// ─── Office Document Viewer ─────────────────────────────────────────────
function OfficeDocViewer({
  url,
  title,
  description,
  fileType,
  unitId,
  blockIndex,
  userId,
  onProgressUpdate,
  onNotesToggle,
  showNotes,
  watermarkText,
}: DocumentViewerProps) {
  const [viewerType, setViewerType] = useState<"microsoft" | "google">("microsoft");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [attemptedFallback, setAttemptedFallback] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [signedUrlError, setSignedUrlError] = useState(false);
  const [isLoadingUrl, setIsLoadingUrl] = useState(false);
  const [signedUrlExpiry, setSignedUrlExpiry] = useState<number>(0);

  const fullscreenRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isInternalUrl = url.startsWith("/objects/");

  // ─── Signed URL fetch with auto-refresh ───────────────────────────────
  const fetchSignedUrl = useCallback(async () => {
    if (!isInternalUrl) return;
    setIsLoadingUrl(true);
    try {
      const data: any = await apiRequest("POST", "/api/objects/signed-url", { objectPath: url });
      if (data.signedUrl) {
        setSignedUrl(data.signedUrl);
        setSignedUrlError(false);
        setIsLoading(true);

        // Auto-refresh 2 minutes before expiry (assume 15-min URLs)
        const refreshIn = 13 * 60 * 1000; // 13 minutes
        setSignedUrlExpiry(Date.now() + 15 * 60 * 1000);
        refreshTimerRef.current = setTimeout(fetchSignedUrl, refreshIn);
      } else {
        setSignedUrlError(true);
      }
    } catch {
      setSignedUrlError(true);
    } finally {
      setIsLoadingUrl(false);
    }
  }, [url, isInternalUrl]);

  useEffect(() => {
    if (isInternalUrl) {
      fetchSignedUrl();
    }
    return () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    };
  }, [isInternalUrl, fetchSignedUrl]);

  // ─── Build viewer URL ─────────────────────────────────────────────────
  const getViewerUrl = useCallback((): string => {
    const docUrl = isInternalUrl ? signedUrl : url;
    if (!docUrl) return "";

    if (viewerType === "microsoft") {
      return `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(docUrl)}`;
    }
    return `https://docs.google.com/viewer?url=${encodeURIComponent(docUrl)}&embedded=true`;
  }, [url, signedUrl, isInternalUrl, viewerType]);

  // ─── Handle iframe load/error ─────────────────────────────────────────
  const handleIframeLoad = useCallback(() => {
    setIsLoading(false);
    setLoadError(false);
  }, []);

  const handleIframeError = useCallback(() => {
    if (!attemptedFallback) {
      setAttemptedFallback(true);
      setViewerType(viewerType === "microsoft" ? "google" : "microsoft");
      setIsLoading(true);
    } else {
      setLoadError(true);
      setIsLoading(false);
    }
  }, [attemptedFallback, viewerType]);

  // ─── Iframe load timeout ──────────────────────────────────────────────
  useEffect(() => {
    if (!isLoading) return;
    const timer = setTimeout(() => {
      if (isLoading && !attemptedFallback) {
        setAttemptedFallback(true);
        setViewerType(viewerType === "microsoft" ? "google" : "microsoft");
      } else if (isLoading) {
        setLoadError(true);
        setIsLoading(false);
      }
    }, 15000);
    return () => clearTimeout(timer);
  }, [isLoading, attemptedFallback, viewerType]);

  // ─── Fullscreen ───────────────────────────────────────────────────────
  const toggleFullscreen = useCallback(() => {
    if (!fullscreenRef.current) return;
    if (!document.fullscreenElement) {
      fullscreenRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  }, []);

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  // ─── Download with signed URL ─────────────────────────────────────────
  const effectiveUrl = isInternalUrl ? (signedUrl || url) : url;

  // ─── File type helpers ────────────────────────────────────────────────
  const getExtension = (u: string) => u.split(".").pop()?.toLowerCase() || "";
  const ext = getExtension(url);
  const isPPT = ["ppt", "pptx"].includes(ext);
  const isWord = ["doc", "docx"].includes(ext);
  const isExcel = ["xls", "xlsx"].includes(ext);
  const docTypeName = isPPT ? "Presentation" : isWord ? "Word Document" : isExcel ? "Spreadsheet" : "Office Document";
  const DocIcon = isPPT ? Presentation : isExcel ? FileSpreadsheet : FileText;

  const viewerUrl = getViewerUrl();
  const canView = !!viewerUrl && !signedUrlError && (!isInternalUrl || !!signedUrl);

  // ─── Report progress (simple: loaded = 100%) ─────────────────────────
  useEffect(() => {
    if (!isLoading && !loadError && onProgressUpdate) {
      onProgressUpdate(100);
    }
  }, [isLoading, loadError, onProgressUpdate]);

  return (
    <div
      ref={fullscreenRef}
      className={`document-viewer-container flex flex-col ${
        isFullscreen ? "fixed inset-0 z-50 bg-background" : "relative"
      }`}
    >
      {/* Toolbar */}
      <div className="document-viewer-toolbar flex items-center gap-2 px-3 py-2 bg-muted/60 border-b flex-wrap">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-primary/10 rounded">
            <DocIcon className="h-4 w-4 text-primary" />
          </div>
          <span className="text-sm font-medium truncate max-w-[200px]">{title}</span>
          <Badge variant="outline" className="text-xs">{docTypeName}</Badge>
        </div>

        <div className="flex-1" />

        {/* Viewer switcher */}
        <div className="flex items-center gap-1 mr-2">
          <Badge
            variant={viewerType === "microsoft" ? "default" : "outline"}
            className="text-xs cursor-pointer"
            onClick={() => { setViewerType("microsoft"); setIsLoading(true); setAttemptedFallback(false); }}
          >
            Microsoft
          </Badge>
          <Badge
            variant={viewerType === "google" ? "default" : "outline"}
            className="text-xs cursor-pointer"
            onClick={() => { setViewerType("google"); setIsLoading(true); setAttemptedFallback(false); }}
          >
            Google
          </Badge>
        </div>

        <div className="flex items-center gap-1">
          {onNotesToggle && (
            <TooltipProvider delayDuration={300}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant={showNotes ? "secondary" : "ghost"} size="icon" className="h-8 w-8" onClick={onNotesToggle}>
                    <StickyNote className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Notes & Annotations</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}

          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                  <a href={effectiveUrl} download target="_blank" rel="noopener noreferrer" aria-label="Download">
                    <Download className="h-4 w-4" />
                  </a>
                </Button>
              </TooltipTrigger>
              <TooltipContent>Download</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                  <a href={effectiveUrl} target="_blank" rel="noopener noreferrer" aria-label="Open in new tab">
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </Button>
              </TooltipTrigger>
              <TooltipContent>Open in new tab</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={toggleFullscreen}>
                  {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>{isFullscreen ? "Exit fullscreen" : "Fullscreen"}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      {/* Content */}
      <div
        className={`relative flex-1 ${isFullscreen ? "h-[calc(100vh-48px)]" : ""}`}
        style={!isFullscreen ? { height: "70vh", minHeight: "400px" } : undefined}
      >
        {/* Watermark overlay */}
        {watermarkText && (
          <div className="document-viewer-watermark pointer-events-none absolute inset-0 z-10 overflow-hidden">
            <div className="flex flex-wrap gap-32 transform rotate-[-30deg] scale-150 opacity-[0.06] p-16">
              {Array.from({ length: 20 }).map((_, i) => (
                <span key={i} className="text-2xl font-bold text-foreground whitespace-nowrap select-none">
                  {watermarkText}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Loading overlay */}
        {(isLoading || isLoadingUrl) && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-muted/60">
            <Loader2 className="h-10 w-10 animate-spin text-primary mb-3" />
            <p className="text-sm text-muted-foreground">
              {isLoadingUrl ? "Preparing document..." : `Loading via ${viewerType === "microsoft" ? "Microsoft Office" : "Google Docs"}...`}
            </p>
          </div>
        )}

        {/* Error state */}
        {loadError && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-background">
            <div className="p-3 bg-destructive/10 rounded-full mb-4">
              <AlertTriangle className="h-8 w-8 text-destructive" />
            </div>
            <h3 className="font-medium mb-2">Unable to preview {docTypeName.toLowerCase()}</h3>
            <p className="text-sm text-muted-foreground text-center max-w-md mb-4">
              Both Microsoft and Google viewers couldn't load this document.
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => { setLoadError(false); setIsLoading(true); setAttemptedFallback(false); setViewerType("microsoft"); }}
              >
                <RotateCw className="h-4 w-4 mr-2" />
                Retry
              </Button>
              <Button size="sm" asChild>
                <a href={effectiveUrl} download target="_blank" rel="noopener noreferrer">
                  <Download className="h-4 w-4 mr-2" />
                  Download Instead
                </a>
              </Button>
            </div>
          </div>
        )}

        {/* Signed URL error */}
        {signedUrlError && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-background">
            <div className="p-3 bg-destructive/10 rounded-full mb-4">
              <AlertTriangle className="h-8 w-8 text-destructive" />
            </div>
            <h3 className="font-medium mb-2">Document access error</h3>
            <p className="text-sm text-muted-foreground text-center max-w-md mb-4">
              Unable to generate a secure link for this document.
            </p>
            <Button variant="outline" size="sm" onClick={fetchSignedUrl}>
              <RotateCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          </div>
        )}

        {/* Iframe */}
        {canView && (
          <iframe
            ref={iframeRef}
            src={viewerUrl}
            className="absolute inset-0 w-full h-full border-0"
            title={title}
            onLoad={handleIframeLoad}
            onError={handleIframeError}
            sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
          />
        )}
      </div>
    </div>
  );
}

// ─── Main DocumentViewer Export ──────────────────────────────────────────
export function EnhancedDocumentViewer(props: DocumentViewerProps) {
  const ext = (props.url || "").split(".").pop()?.toLowerCase() || "";
  const pdfMimes = ["application/pdf"];
  const isPDF =
    ext === "pdf" ||
    pdfMimes.includes(props.fileType || "");

  if (isPDF) {
    return <PDFViewer {...props} />;
  }
  return <OfficeDocViewer {...props} />;
}
