import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import DOMPurify from "dompurify";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link, useLocation, useSearch } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { UnitFeedbackWidget } from "@/components/unit-feedback";
import {
  ArrowLeft,
  FileText,
  Video,
  Image as ImageIcon,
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
  Copy,
  Check,
  AlertCircle,
  Info,
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  Volume2,
  VolumeX,
  Music,
  ChevronDown,
  RotateCcw,
  XCircle,
  Package,
} from "lucide-react";
import type { Simulation, SimulationUnitLink, CMSProductWithFullContent, CMSProductWithProgress } from "@shared/schema";
import { celebrateCompletion } from "@/lib/confetti";
import { BadgeCelebrationModal } from "@/components/badge-celebration";
import { NotesPanel } from "@/components/notes-panel";
import { EnhancedVideoPlayer } from "@/components/video-player";
import { EnhancedDocumentViewer } from "@/components/document-viewer";
import { DocumentNotes } from "@/components/document-notes";
import { ScormPlayer } from "@/components/scorm-player";
import { common, createLowlight } from "lowlight";
import { toHtml } from "hast-util-to-html";

const lowlight = createLowlight(common);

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

interface LinkedAssessment {
  assessmentId: string;
  title: string;
  assessmentType: string;
  description: string | null;
  passingScore: number | null;
  maxAttempts: number | null;
  timeLimitMinutes: number | null;
  totalMarks: number | null;
  assessmentPosition: string;
  isRequired: boolean;
  status: string;
}

type SimulationWithLink = Simulation & { link: SimulationUnitLink };

function AssessmentCard({ assessment, unitId, pathId }: { assessment: LinkedAssessment; unitId: string; pathId?: string | null }) {
  return (
    <Card className="hover-elevate" data-testid={`assessment-card-${assessment.assessmentId}`}>
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
            <ClipboardCheck className="h-5 w-5 text-orange-600 dark:text-orange-400" />
          </div>
          <div className="flex-1">
            <CardTitle className="text-base">{assessment.title}</CardTitle>
            <CardDescription className="text-sm capitalize">
              {assessment.assessmentType} Assessment
            </CardDescription>
          </div>
          {assessment.isRequired && (
            <Badge variant="default">Required</Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="pb-2">
        {assessment.description && (
          <p className="text-sm text-muted-foreground mb-3">{assessment.description}</p>
        )}
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          {assessment.passingScore && (
            <span className="flex items-center gap-1">
              <Target className="h-4 w-4" />
              {assessment.passingScore}% to pass
            </span>
          )}
          {assessment.timeLimitMinutes && (
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              {assessment.timeLimitMinutes} min
            </span>
          )}
          {assessment.totalMarks && (
            <span className="flex items-center gap-1">
              +{assessment.totalMarks} marks
            </span>
          )}
          {assessment.maxAttempts && (
            <span className="text-xs">Max {assessment.maxAttempts} attempts</span>
          )}
        </div>
      </CardContent>
      <CardFooter>
        <Link href={`/learn/assessments/${assessment.assessmentId}/take?unitId=${unitId}${pathId ? `&pathId=${pathId}` : ''}`} className="w-full">
          <Button className="w-full" data-testid={`button-start-assessment-${assessment.assessmentId}`}>
            <Play className="h-4 w-4 mr-2" />
            Start Assessment
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
}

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
      return <ImageIcon className="h-5 w-5" />;
    case "file":
      return <Paperclip className="h-5 w-5" />;
    case "quiz":
      return <HelpCircle className="h-5 w-5" />;
    case "code":
      return <Code className="h-5 w-5" />;
    case "embed":
      return <Globe className="h-5 w-5" />;    case "callout":
      return <AlertCircle className="h-4 w-4" />;
    case "audio":
      return <Music className="h-4 w-4" />;
    case "accordion":
      return <ChevronDown className="h-4 w-4" />;
    case "tabs":
      return <BookOpen className="h-4 w-4" />;    default:
      return <FileText className="h-5 w-5" />;
  }
}

function TextBlock({ data }: { data: any }) {
  return (
    <div className="prose dark:prose-invert max-w-none">
      <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(data?.content || data?.html || "<p>No content</p>") }} />
    </div>
  );
}

function VideoBlock({ data, onProgress, unitId, blockIndex }: { data: any; onProgress?: (percent: number) => void; unitId?: string; blockIndex?: number }) {
  const videoUrl = data?.url || data?.videoUrl || "";
  const captions = (data?.captions || []).map((c: any) => ({
    src: c.src || c.url,
    label: c.label || "Captions",
    srclang: c.srclang || c.language || "en",
    default: c.default ?? false,
  }));

  return (
    <EnhancedVideoPlayer
      videoUrl={videoUrl}
      title={data?.title}
      captions={captions}
      unitId={unitId}
      blockIndex={blockIndex}
      allowSkip={data?.allowSkip !== false}
      onProgress={onProgress}
      completionThreshold={data?.completionThreshold || 90}
    />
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
  const questionType = data?.questionType || "single_choice";
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [fillAnswer, setFillAnswer] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  const allowRetry = data?.allowRetry !== false;
  
  const checkAnswer = () => {
    let correct = false;
    if (questionType === "single_choice" || questionType === "true_false") {
      correct = selectedIndex === (data?.correctIndex ?? 0);
    } else if (questionType === "multi_choice") {
      const expected = (data?.correctIndices || []).sort();
      const actual = [...selectedIndices].sort();
      correct = expected.length === actual.length && expected.every((v: number, i: number) => v === actual[i]);
    } else if (questionType === "fill_blank") {
      const acceptable = (data?.acceptableAnswers || []).map((a: string) => a.trim().toLowerCase());
      correct = acceptable.includes(fillAnswer.trim().toLowerCase());
    }
    setIsCorrect(correct);
    setSubmitted(true);
  };
  
  const retry = () => {
    setSelectedIndex(null);
    setSelectedIndices([]);
    setFillAnswer("");
    setSubmitted(false);
    setIsCorrect(false);
    setShowExplanation(false);
  };
  
  const canSubmit = questionType === "fill_blank" 
    ? fillAnswer.trim().length > 0
    : questionType === "multi_choice" 
      ? selectedIndices.length > 0 
      : selectedIndex !== null;
  
  return (
    <Card className={`border-2 transition-colors ${submitted ? (isCorrect ? "border-green-500/50 bg-green-50/30 dark:bg-green-950/20" : "border-red-500/50 bg-red-50/30 dark:bg-red-950/20") : "border-primary/20"}`}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <HelpCircle className="h-5 w-5 text-primary" />
          Knowledge Check
          {data?.points > 1 && <Badge variant="secondary" className="ml-auto">{data.points} pts</Badge>}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="font-medium text-base">{data?.question || "Quiz question"}</p>
        
        {(questionType === "single_choice" || questionType === "true_false") && (
          <div className="space-y-2">
            {(data?.options || []).map((option: string, idx: number) => {
              const isSelected = selectedIndex === idx;
              const isCorrectOption = idx === (data?.correctIndex ?? 0);
              let optionStyle = "border cursor-pointer hover:bg-accent/50";
              if (submitted) {
                if (isCorrectOption) optionStyle = "border-2 border-green-500 bg-green-50 dark:bg-green-950/30";
                else if (isSelected && !isCorrectOption) optionStyle = "border-2 border-red-500 bg-red-50 dark:bg-red-950/30";
                else optionStyle = "border opacity-60";
              } else if (isSelected) {
                optionStyle = "border-2 border-primary bg-primary/5";
              }
              return (
                <div key={idx}
                  className={`p-3 rounded-lg transition-all ${optionStyle} ${submitted ? 'pointer-events-none' : ''}`}
                  onClick={() => !submitted && setSelectedIndex(idx)}>
                  <div className="flex items-center gap-3">
                    <span className={`flex items-center justify-center h-7 w-7 rounded-full border-2 text-sm font-bold ${isSelected ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/30"}`}>
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="flex-1">{option}</span>
                    {submitted && isCorrectOption && <CheckCircle2 className="h-5 w-5 text-green-500" />}
                    {submitted && isSelected && !isCorrectOption && <XCircle className="h-5 w-5 text-red-500" />}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        
        {questionType === "multi_choice" && (
          <div className="space-y-2">
            {(data?.options || []).map((option: string, idx: number) => {
              const isSelected = selectedIndices.includes(idx);
              const isCorrectOption = (data?.correctIndices || []).includes(idx);
              let optionStyle = "border cursor-pointer hover:bg-accent/50";
              if (submitted) {
                if (isCorrectOption && isSelected) optionStyle = "border-2 border-green-500 bg-green-50 dark:bg-green-950/30";
                else if (isCorrectOption && !isSelected) optionStyle = "border-2 border-amber-500 bg-amber-50 dark:bg-amber-950/30";
                else if (!isCorrectOption && isSelected) optionStyle = "border-2 border-red-500 bg-red-50 dark:bg-red-950/30";
                else optionStyle = "border opacity-60";
              } else if (isSelected) {
                optionStyle = "border-2 border-primary bg-primary/5";
              }
              return (
                <div key={idx}
                  className={`p-3 rounded-lg transition-all ${optionStyle} ${submitted ? 'pointer-events-none' : ''}`}
                  onClick={() => {
                    if (submitted) return;
                    setSelectedIndices(prev => prev.includes(idx) ? prev.filter(i => i !== idx) : [...prev, idx]);
                  }}>
                  <div className="flex items-center gap-3">
                    <div className={`flex items-center justify-center h-5 w-5 rounded border-2 text-xs ${isSelected ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/30"}`}>
                      {isSelected && <Check className="h-3 w-3" />}
                    </div>
                    <span className="flex-1">{option}</span>
                    {submitted && isCorrectOption && <CheckCircle2 className="h-5 w-5 text-green-500" />}
                    {submitted && !isCorrectOption && isSelected && <XCircle className="h-5 w-5 text-red-500" />}
                  </div>
                </div>
              );
            })}
            {!submitted && <p className="text-xs text-muted-foreground">Select all correct answers</p>}
          </div>
        )}
        
        {questionType === "fill_blank" && (
          <div className="space-y-2">
            <Input
              value={fillAnswer}
              onChange={(e) => !submitted && setFillAnswer(e.target.value)}
              placeholder="Type your answer..."
              disabled={submitted}
              className={submitted ? (isCorrect ? "border-green-500" : "border-red-500") : ""}
              onKeyDown={(e) => e.key === "Enter" && canSubmit && !submitted && checkAnswer()}
            />
            {submitted && !isCorrect && (
              <p className="text-sm text-muted-foreground">
                Correct answer: <strong>{(data?.acceptableAnswers || [])[0]}</strong>
              </p>
            )}
          </div>
        )}
        
        {/* Result & Actions */}
        <div className="flex items-center gap-3 pt-2">
          {!submitted ? (
            <Button onClick={checkAnswer} disabled={!canSubmit}>
              Check Answer
            </Button>
          ) : (
            <>
              <div className={`flex items-center gap-2 text-sm font-medium ${isCorrect ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
                {isCorrect ? <CheckCircle2 className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
                {isCorrect ? "Correct!" : "Incorrect"}
              </div>
              {allowRetry && !isCorrect && (
                <Button variant="outline" size="sm" onClick={retry}>
                  <RotateCcw className="h-3 w-3 mr-1" /> Try Again
                </Button>
              )}
              {data?.explanation && (
                <Button variant="ghost" size="sm" onClick={() => setShowExplanation(!showExplanation)}>
                  {showExplanation ? "Hide" : "Show"} Explanation
                </Button>
              )}
            </>
          )}
        </div>
        
        {showExplanation && data?.explanation && (
          <div className="p-3 rounded-lg bg-muted/50 border-l-4 border-primary">
            <p className="text-sm font-medium mb-1">Explanation</p>
            <p className="text-sm text-muted-foreground">{data.explanation}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function CodeBlock({ data }: { data: any }) {
  const [copied, setCopied] = useState(false);
  const code = data?.code || data?.content || "// Code here";
  const language = data?.language || "plaintext";
  const filename = data?.filename || "";
  const showLineNumbers = data?.showLineNumbers !== false;
  
  const highlightedHtml = useMemo(() => {
    try {
      const tree = lowlight.highlight(language, code);
      return toHtml(tree);
    } catch {
      try {
        const tree = lowlight.highlightAuto(code);
        return toHtml(tree);
      } catch {
        return code.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      }
    }
  }, [code, language]);
  
  const lines = code.split("\n");
  const lineNumberWidth = String(lines.length).length;
  
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
      const ta = document.createElement("textarea");
      ta.value = code;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };
  
  return (
    <div className="rounded-lg overflow-hidden border code-block-container">
      <div className="bg-zinc-800 dark:bg-zinc-900 px-4 py-2 flex items-center justify-between border-b border-zinc-700">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500/80" />
            <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
            <div className="w-3 h-3 rounded-full bg-green-500/80" />
          </div>
          {filename && <span className="text-sm text-zinc-400 ml-2 font-mono">{filename}</span>}
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-xs bg-zinc-700 text-zinc-300 hover:bg-zinc-600">
            {language}
          </Badge>
          <Button variant="ghost" size="sm" onClick={handleCopy}
            className="h-7 px-2 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-700">
            {copied ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span className="ml-1 text-xs">{copied ? "Copied!" : "Copy"}</span>
          </Button>
        </div>
      </div>
      <div className="overflow-x-auto bg-zinc-900 dark:bg-zinc-950">
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((line: any, idx: number) => (
              <tr key={idx} className="hover:bg-white/5">
                {showLineNumbers && (
                  <td className="text-right px-3 py-0 select-none text-zinc-600 text-xs font-mono border-r border-zinc-800"
                    style={{ minWidth: `${lineNumberWidth + 2}ch` }}>
                    {idx + 1}
                  </td>
                )}
                <td className="px-4 py-0">
                  <pre className="text-sm font-mono leading-6 text-zinc-200 whitespace-pre m-0">
                    <code dangerouslySetInnerHTML={{ 
                      __html: (() => {
                        try {
                          const t = lowlight.highlight(language, line);
                          return toHtml(t);
                        } catch {
                          return line.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
                        }
                      })()
                    }} />
                  </pre>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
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

function DocumentBlock({ data, unitId, blockIndex, userId }: { data: any; unitId?: string; blockIndex?: number; userId?: string }) {
  const url = data?.url || "";
  const title = data?.title || "Document";
  const description = data?.description || "";
  const fileType = data?.fileType || data?.mimeType || "";
  const fileName = data?.fileName || data?.originalFilename || data?.name || title || "";
  const assetId = data?.assetId;
  const [showNotes, setShowNotes] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [assetMetadata, setAssetMetadata] = useState<{ fileName?: string; fileType?: string } | null>(null);

  // Fetch specific asset metadata if not provided
  useEffect(() => {
    if (assetId && !data?.fileType && !data?.fileName) {
      apiRequest("GET", `/api/cms/assets/${assetId}`)
        .then((asset: any) => {
          if (asset) {
            setAssetMetadata({
              fileName: asset.originalFilename || asset.fileName || asset.name,
              fileType: asset.fileType,
            });
          }
        })
        .catch(() => {
          // Fallback: try the full assets list (legacy support)
          fetch(`/api/cms/assets`)
            .then((res) => res.json())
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
        });
    }
  }, [assetId, data?.fileType, data?.fileName]);

  const effectiveFileType = fileType || assetMetadata?.fileType || "";
  const effectiveFileName = fileName || assetMetadata?.fileName || "";

  // Get user display name for watermark
  const watermarkText = userId ? `LearnHub • ${userId.substring(0, 8)}` : undefined;

  if (!url) {
    return (
      <Card className="border">
        <div className="flex flex-col items-center justify-center py-16 px-6 bg-muted/20">
          <FileText className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-sm text-muted-foreground">No document URL provided</p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="border overflow-hidden" data-testid="document-block">
      {/* Description bar */}
      {description && (
        <p className="px-4 py-2 text-sm text-muted-foreground border-b bg-muted/20">
          {description}
        </p>
      )}

      {/* Main viewer + notes layout */}
      <div className="flex">
        {/* Document viewer */}
        <div className={`flex-1 min-w-0 ${showNotes ? "border-r" : ""}`}>
          <EnhancedDocumentViewer
            url={url}
            title={title}
            description={description}
            fileType={effectiveFileType}
            fileName={effectiveFileName}
            assetId={assetId}
            unitId={unitId}
            blockIndex={blockIndex}
            userId={userId}
            watermarkText={watermarkText}
            showNotes={showNotes}
            onNotesToggle={() => setShowNotes(!showNotes)}
            onProgressUpdate={(percent) => {
              // Progress is tracked internally by EnhancedDocumentViewer
            }}
          />
        </div>

        {/* Notes sidebar */}
        {showNotes && unitId && blockIndex !== undefined && (
          <div className="w-80 flex-shrink-0 bg-background">
            <DocumentNotes
              unitId={unitId}
              blockIndex={blockIndex}
              currentPage={currentPage}
              onClose={() => setShowNotes(false)}
            />
          </div>
        )}
      </div>
    </Card>
  );
}

function CalloutBlock({ data }: { data: any }) {
  const calloutType = data?.calloutType || "info";
  const title = data?.title || "";
  const content = data?.content || "";
  const collapsible = data?.collapsible || false;
  const [isOpen, setIsOpen] = useState(!collapsible);
  
  const config: Record<string, { icon: any; bg: string; border: string; iconColor: string; titleColor: string }> = {
    info: { icon: Info, bg: "bg-blue-50 dark:bg-blue-950/30", border: "border-blue-400 dark:border-blue-600", iconColor: "text-blue-500", titleColor: "text-blue-800 dark:text-blue-200" },
    warning: { icon: AlertTriangle, bg: "bg-amber-50 dark:bg-amber-950/30", border: "border-amber-400 dark:border-amber-600", iconColor: "text-amber-500", titleColor: "text-amber-800 dark:text-amber-200" },
    success: { icon: CheckCircle2, bg: "bg-green-50 dark:bg-green-950/30", border: "border-green-400 dark:border-green-600", iconColor: "text-green-500", titleColor: "text-green-800 dark:text-green-200" },
    error: { icon: AlertCircle, bg: "bg-red-50 dark:bg-red-950/30", border: "border-red-400 dark:border-red-600", iconColor: "text-red-500", titleColor: "text-red-800 dark:text-red-200" },
    tip: { icon: Lightbulb, bg: "bg-purple-50 dark:bg-purple-950/30", border: "border-purple-400 dark:border-purple-600", iconColor: "text-purple-500", titleColor: "text-purple-800 dark:text-purple-200" },
  };
  
  const c = config[calloutType] || config.info;
  const Icon = c.icon;
  
  return (
    <div className={`rounded-lg border-l-4 ${c.border} ${c.bg} overflow-hidden`}>
      <div className={`flex items-center gap-3 px-4 py-3 ${collapsible ? "cursor-pointer select-none" : ""}`}
        onClick={() => collapsible && setIsOpen(!isOpen)}>
        <Icon className={`h-5 w-5 shrink-0 ${c.iconColor}`} />
        <span className={`font-semibold text-sm flex-1 ${c.titleColor}`}>
          {title || calloutType.charAt(0).toUpperCase() + calloutType.slice(1)}
        </span>
        {collapsible && (
          <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""} ${c.iconColor}`} />
        )}
      </div>
      {isOpen && content && (
        <div className="px-4 pb-3 pl-12">
          <p className="text-sm leading-relaxed text-foreground/80 whitespace-pre-wrap">{content}</p>
        </div>
      )}
    </div>
  );
}

function AudioBlock({ data }: { data: any }) {
  const url = data?.url || "";
  const title = data?.title || "Audio";
  const description = data?.description || "";
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [speed, setSpeed] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  
  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) { audioRef.current.pause(); }
    else { audioRef.current.play(); }
    setIsPlaying(!isPlaying);
  };
  
  const formatTime = (t: number) => {
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };
  
  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    if (audioRef.current) { audioRef.current.currentTime = val; setCurrentTime(val); }
  };
  
  const cycleSpeed = () => {
    const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2];
    const next = speeds[(speeds.indexOf(speed) + 1) % speeds.length];
    setSpeed(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  };
  
  if (!url) return <div className="p-4 text-muted-foreground text-sm">No audio source provided.</div>;
  
  return (
    <Card className="border overflow-hidden">
      <audio ref={audioRef} src={url} preload="metadata"
        onTimeUpdate={() => audioRef.current && setCurrentTime(audioRef.current.currentTime)}
        onLoadedMetadata={() => audioRef.current && setDuration(audioRef.current.duration)}
        onEnded={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)} />
      
      <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-4">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" className="h-12 w-12 rounded-full shrink-0" onClick={togglePlay}>
            {isPlaying ? (
              <div className="flex gap-0.5">
                <div className="w-1 h-4 bg-current rounded-sm" />
                <div className="w-1 h-4 bg-current rounded-sm" />
              </div>
            ) : (
              <Play className="h-5 w-5 ml-0.5" />
            )}
          </Button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Music className="h-4 w-4 text-primary shrink-0" />
              <p className="font-medium text-sm truncate">{title}</p>
            </div>
            {description && <p className="text-xs text-muted-foreground truncate">{description}</p>}
          </div>
        </div>
      </div>
      
      <div className="px-4 py-3 space-y-2">
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground w-10 text-right font-mono">{formatTime(currentTime)}</span>
          <input type="range" min={0} max={duration || 0} step={0.1} value={currentTime}
            onChange={handleSeek}
            className="flex-1 h-1.5 rounded-full appearance-none bg-muted cursor-pointer audio-seek-bar" />
          <span className="text-xs text-muted-foreground w-10 font-mono">{formatTime(duration)}</span>
        </div>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setIsMuted(!isMuted); if (audioRef.current) audioRef.current.muted = !isMuted; }}>
              {isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </Button>
            <input type="range" min={0} max={1} step={0.05} value={isMuted ? 0 : volume}
              onChange={(e) => { const v = parseFloat(e.target.value); setVolume(v); setIsMuted(v === 0); if (audioRef.current) { audioRef.current.volume = v; audioRef.current.muted = v === 0; } }}
              className="w-20 h-1 rounded-full appearance-none bg-muted cursor-pointer audio-seek-bar" />
          </div>
          <Button variant="ghost" size="sm" className="h-7 text-xs font-mono" onClick={cycleSpeed}>
            {speed}x
          </Button>
        </div>
      </div>
    </Card>
  );
}

function AccordionBlock({ data }: { data: any }) {
  const items: { title: string; content: string }[] = data?.items || [];
  const allowMultiple = data?.allowMultiple || false;
  const [openIndices, setOpenIndices] = useState<number[]>([]);
  
  const toggle = (idx: number) => {
    if (openIndices.includes(idx)) {
      setOpenIndices(openIndices.filter(i => i !== idx));
    } else {
      setOpenIndices(allowMultiple ? [...openIndices, idx] : [idx]);
    }
  };
  
  if (items.length === 0) return null;
  
  return (
    <div className="rounded-lg border divide-y">
      {items.map((item, idx) => {
        const isOpen = openIndices.includes(idx);
        return (
          <div key={idx}>
            <button className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-accent/50 transition-colors"
              onClick={() => toggle(idx)}>
              <span className="font-medium text-sm">{item.title || `Section ${idx + 1}`}</span>
              <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
            </button>
            <div className={`overflow-hidden transition-all duration-200 ${isOpen ? "max-h-[2000px] opacity-100" : "max-h-0 opacity-0"}`}>
              <div className="px-4 pb-4 pt-1">
                <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{item.content}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function TabsBlock({ data }: { data: any }) {
  const tabs: { label: string; content: string }[] = data?.tabs || [];
  const [activeTab, setActiveTab] = useState(0);
  
  if (tabs.length === 0) return null;
  
  return (
    <div className="rounded-lg border overflow-hidden">
      <div className="flex overflow-x-auto border-b bg-muted/30">
        {tabs.map((tab, idx) => (
          <button key={idx}
            className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors border-b-2 ${
              activeTab === idx
                ? "border-primary text-primary bg-background"
                : "border-transparent text-muted-foreground hover:text-foreground hover:bg-accent/50"
            }`}
            onClick={() => setActiveTab(idx)}>
            {tab.label}
          </button>
        ))}
      </div>
      <div className="p-4">
        <p className="text-sm leading-relaxed whitespace-pre-wrap">{tabs[activeTab]?.content || ""}</p>
      </div>
    </div>
  );
}

function ContentBlock({ block, onBlockComplete, unitId, blockIndex }: { block: CMSUnitBlock; onBlockComplete?: () => void; unitId?: string; blockIndex?: number }) {
  const data = block.contentData;

  switch (block.blockType) {
    case "rich_text":
    case "text":
      return <TextBlock data={data} />;
    case "video":
      return <VideoBlock data={data} onProgress={(percent) => percent >= 100 && onBlockComplete?.()} unitId={unitId} blockIndex={blockIndex} />;
    case "image":
      return <ImageBlock data={data} />;
    case "file":
      return <FileBlock data={data} />;
    case "document":
      return <DocumentBlock data={data} unitId={unitId} blockIndex={blockIndex} />;
    case "quiz":
      return <QuizBlock data={data} />;
    case "code":
      return <CodeBlock data={data} />;
    case "embed":
      return <EmbedBlock data={data} />;
    case "callout":
      return <CalloutBlock data={data} />;
    case "audio":
      return <AudioBlock data={data} />;
    case "accordion":
      return <AccordionBlock data={data} />;
    case "tabs":
      return <TabsBlock data={data} />;
    case "scorm":
      return (data?.packageId || data?.scormPackageId) && unitId ? (
        <ScormPlayer packageId={data.packageId || data.scormPackageId} unitId={unitId} onComplete={onBlockComplete} />
      ) : (
        <div className="p-4 bg-muted rounded-lg">
          <p className="text-muted-foreground">SCORM package not configured</p>
        </div>
      );
    default:
      return (
        <div className="p-4 bg-muted rounded-lg">
          <p className="text-muted-foreground">Unknown block type: {block.blockType}</p>
        </div>
      );
  }
}

// Helper: derive a human-readable step label from a content block
function getStepLabel(block: CMSUnitBlock, index: number): string {
  const data = block.contentData;
  if (data?.title) return data.title;
  const typeLabels: Record<string, string> = {
    text: "Reading",
    rich_text: "Reading",
    video: "Video",
    image: "Visual",
    file: "Resource",
    document: "Document",
    quiz: "Knowledge Check",
    code: "Code Example",
    embed: "Interactive",
    callout: "Key Point",
    audio: "Audio",
    accordion: "Explore",
    tabs: "Reference",
    scorm: "Interactive Content",
  };
  return typeLabels[block.blockType] || `Step ${index + 1}`;
}

// Persistence helper: store completed steps per unit in localStorage
function getPersistedSteps(unitId: string): number[] {
  try {
    const raw = localStorage.getItem(`unit-steps-${unitId}`);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}
function persistSteps(unitId: string, steps: number[]) {
  try { localStorage.setItem(`unit-steps-${unitId}`, JSON.stringify(steps)); } catch { /* ignore storage error */ }
}

export default function LearnerUnitViewer() {
  const [, params] = useRoute("/learn/units/:id");
  const unitId = params?.id;
  const [, navigate] = useLocation();
  const searchString = useSearch();
  const { toast } = useToast();
  const [earnedCredentials, setEarnedCredentials] = useState<{ badges: any[]; certifications: any[] } | null>(null);

  const searchParams = new URLSearchParams(searchString);
  const productId = searchParams.get("productId");
  const pathId = searchParams.get("pathId");

  const { data: unit, isLoading, error } = useQuery<CMSUnit>({
    queryKey: [`/api/learner/cms-units/${unitId}`],
    enabled: !!unitId,
  });

  const { data: product } = useQuery<CMSProductWithFullContent>({
    queryKey: ["/api/learner/cms-products", productId],
    enabled: !!productId,
  });

  // Fetch path data when navigating from a learning path
  const { data: pathData } = useQuery<{ pathId: string; title: string; units: Array<{ unitId: string; title: string; orderIndex: number }> }>({
    queryKey: ["/api/learner/cms-paths", pathId],
    queryFn: async () => {
      const res = await fetch(`/api/learner/cms-paths/${pathId}`);
      if (!res.ok) return null;
      return res.json();
    },
    enabled: !!pathId && !productId,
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

  const { data: linkedAssessments = [] } = useQuery<LinkedAssessment[]>({
    queryKey: [`/api/learner/units/${unitId}/assessments`],
    enabled: !!unitId,
  });

  const enrollment = enrollments?.find(e => e.productId === productId);
  const currentUnitProgress = unitProgress?.find(p => p.unitId === unitId);
  const isUnitCompleted = currentUnitProgress?.status === "completed";

  const allUnits = useMemo(() => {
    // If we have path data, use path units for navigation
    if (pathData?.units && !productId) {
      return [...pathData.units]
        .sort((a, b) => a.orderIndex - b.orderIndex)
        .map(u => ({ unitId: u.unitId, title: u.title, moduleTitle: pathData.title }));
    }
    if (!product?.modules) return [];
    const units: { unitId: string; title: string; moduleTitle: string }[] = [];
    for (const mod of product.modules) {
      if (mod.units) {
        for (const u of mod.units) {
          units.push({ unitId: u.unitId, title: u.title, moduleTitle: mod.title });
        }
      }
    }
    return units;
  }, [product, pathData, productId]);

  const currentUnitIndex = allUnits.findIndex(u => u.unitId === unitId);
  const prevUnit = currentUnitIndex > 0 ? allUnits[currentUnitIndex - 1] : null;
  const nextUnit = currentUnitIndex < allUnits.length - 1 ? allUnits[currentUnitIndex + 1] : null;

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
      return apiRequest("POST", `/api/learner/unit-progress/${unitId}`, { status: "completed", progressPercent: 100 });
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/learner/unit-progress"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learner/product-enrollments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learner/badges"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learner/credentials"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learner/cms-paths"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learner/path-progress"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learner/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learner/dashboard"] });

      // Show badge/cert celebration modal if credentials were earned
      const creds = data?.credentials;
      if (creds && (creds.badges?.length > 0 || creds.certifications?.length > 0)) {
        setEarnedCredentials(creds);
      } else {
        celebrateCompletion();
      }
      toast({ title: "Unit completed!", description: "All steps finished. Your progress has been saved.", variant: "success" as any });
    },
    onError: (error) => {
      console.error("Mark complete error:", error);
      toast({ title: "Failed to mark complete", description: "Please try again.", variant: "destructive" });
    },
  });

  // Track partial progress on the server whenever steps are marked done
  const updateProgressMutation = useMutation({
    mutationFn: async (progressPercent: number) => {
      return apiRequest("POST", `/api/learner/unit-progress/${unitId}`, { 
        status: "in_progress", 
        progressPercent: Math.round(progressPercent) 
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/learner/unit-progress"] });
      queryClient.invalidateQueries({ queryKey: ["/api/learner/path-progress"] });
    },
  });

  // --- Step-by-step state ---
  const sortedBlocks = useMemo(() => {
    return [...(unit?.blocks || [])].sort((a, b) => a.orderIndex - b.orderIndex);
  }, [unit]);

  // Build step list: each block is a step; simulations and assessments become final steps if present
  const hasSimulations = linkedSimulations.length > 0;
  const hasAssessments = linkedAssessments.length > 0;
  const totalSteps = sortedBlocks.length + (hasSimulations ? 1 : 0) + (hasAssessments ? 1 : 0);

  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showNotes, setShowNotes] = useState(false);
  const autoCompleteTriggered = useRef(false);
  const contentRef = useRef<HTMLDivElement>(null);

  // Load persisted step completion when unit changes
  useEffect(() => {
    if (unitId) {
      setCurrentStep(0);
      autoCompleteTriggered.current = false;
      if (isUnitCompleted) {
        // If unit is already complete, mark all steps done
        setCompletedSteps(new Set(Array.from({ length: totalSteps }, (_, i) => i)));
      } else {
        const persisted = getPersistedSteps(unitId);
        setCompletedSteps(new Set(persisted));
      }
    }
  }, [unitId, isUnitCompleted, totalSteps]);

  // Persist completed steps
  useEffect(() => {
    if (unitId && completedSteps.size > 0) {
      persistSteps(unitId, Array.from(completedSteps));
    }
  }, [completedSteps, unitId]);

  // Auto-complete unit when all steps are done
  useEffect(() => {
    if (
      totalSteps > 0 &&
      completedSteps.size >= totalSteps &&
      !isUnitCompleted &&
      !autoCompleteTriggered.current &&
      !markCompleteMutation.isPending
    ) {
      autoCompleteTriggered.current = true;
      markCompleteMutation.mutate();
    }
  }, [completedSteps.size, totalSteps, isUnitCompleted, markCompleteMutation.isPending]);

  // Enroll user on first visit
  useEffect(() => {
    if (enrollment && enrollment.enrollmentStatus === "not_started") {
      updateEnrollmentMutation.mutate({ enrollmentId: enrollment.enrollmentId, status: "in_progress" });
    }
  }, [enrollment?.enrollmentId, enrollment?.enrollmentStatus]);

  const markStepComplete = useCallback((stepIndex: number) => {
    setCompletedSteps(prev => {
      const next = new Set(prev);
      next.add(stepIndex);
      // Send partial progress to server (non-blocking)
      if (totalSteps > 0 && next.size < totalSteps && !isUnitCompleted) {
        const percent = (next.size / totalSteps) * 100;
        updateProgressMutation.mutate(percent);
      }
      return next;
    });
  }, [totalSteps, isUnitCompleted]);

  const handleCompleteAndNext = useCallback(() => {
    markStepComplete(currentStep);
    if (currentStep < totalSteps - 1) {
      setCurrentStep(currentStep + 1);
      contentRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [currentStep, totalSteps, markStepComplete]);

  const goToStep = useCallback((step: number) => {
    setCurrentStep(step);
    contentRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleNavigateUnit = (targetUnitId: string) => {
    const p = productId ? `?productId=${productId}` : pathId ? `?pathId=${pathId}` : "";
    navigate(`/learn/units/${targetUnitId}${p}`);
  };

  // Back destination: path detail, product detail, or my-learning
  const backUrl = pathId ? `/path/${pathId}` : productId ? `/learn/product/${productId}` : "/my-learning";
  const backLabel = pathId && pathData ? pathData.title : productId ? "Back" : "My Learning";

  const handleManualComplete = () => {
    // Mark all steps complete
    const allDone = new Set(Array.from({ length: totalSteps }, (_, i) => i));
    setCompletedSteps(allDone);
    if (!autoCompleteTriggered.current && !markCompleteMutation.isPending) {
      autoCompleteTriggered.current = true;
      markCompleteMutation.mutate();
    }
  };

  // Handle video/quiz block-level completion callbacks
  const handleBlockComplete = useCallback(() => {
    markStepComplete(currentStep);
  }, [currentStep, markStepComplete]);

  if (isLoading) {
    return (
      <div className="flex h-screen">
        <div className="w-72 border-r p-4 space-y-3 stagger-in">
          <div className="h-8 w-full skeleton-shimmer rounded-md" />
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-10 w-full skeleton-shimmer rounded-md" />
          ))}
        </div>
        <div className="flex-1 p-8 stagger-in">
          <div className="h-10 w-3/4 mb-4 skeleton-shimmer rounded-md" />
          <div className="h-[400px] w-full skeleton-shimmer rounded-lg" />
        </div>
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
          <Button><ArrowLeft className="h-4 w-4 mr-2" />Back to Catalog</Button>
        </Link>
      </div>
    );
  }

  // Single block or no blocks: fall through to simple view
  const isSingleStep = totalSteps <= 1;
  const completionPercent = totalSteps > 0 ? Math.round((completedSteps.size / totalSteps) * 100) : 0;
  const isCurrentStepDone = completedSteps.has(currentStep);
  const isLastStep = currentStep === totalSteps - 1;
  const isSimulationStep = hasSimulations && currentStep === sortedBlocks.length;
  const isAssessmentStep = hasAssessments && currentStep === sortedBlocks.length + (hasSimulations ? 1 : 0);
  const currentBlock = !isSimulationStep && !isAssessmentStep ? sortedBlocks[currentStep] : null;

  return (
    <div className="flex h-screen overflow-hidden" data-testid="learner-unit-viewer">
      {/* ── Step Sidebar ── */}
      {!isSingleStep && (
        <div className={`${sidebarOpen ? "w-72" : "w-0"} transition-all duration-200 flex-shrink-0 border-r bg-muted/30 overflow-hidden`}>
          <div className="w-72 h-full flex flex-col">
            {/* Sidebar header */}
            <div className="p-4 border-b">
              <div className="flex items-center gap-2 mb-3">
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => navigate(backUrl)}>
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div className="flex-1 min-w-0">
                  <h2 className="text-sm font-semibold truncate">{unit.title}</h2>
                  <p className="text-xs text-muted-foreground">{completedSteps.size}/{totalSteps} steps</p>
                </div>
              </div>
              <Progress value={completionPercent} className="h-2" />
              <p className="text-xs text-muted-foreground mt-1 text-right">{completionPercent}% complete</p>
            </div>

            {/* Step list */}
            <ScrollArea className="flex-1">
              <div className="p-2 space-y-1">
                {sortedBlocks.map((block, idx) => {
                  const isDone = completedSteps.has(idx);
                  const isActive = currentStep === idx;
                  return (
                    <button
                      key={block.blockId}
                      onClick={() => goToStep(idx)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all text-sm
                        ${isActive 
                          ? "bg-primary/10 border border-primary/30 text-primary font-medium" 
                          : isDone 
                            ? "hover:bg-accent/50 text-muted-foreground" 
                            : "hover:bg-accent/50"
                        }`}
                    >
                      <div className={`flex items-center justify-center h-7 w-7 rounded-full shrink-0 text-xs font-bold transition-colors
                        ${isDone 
                          ? "bg-green-500 text-white" 
                          : isActive 
                            ? "bg-primary text-primary-foreground" 
                            : "bg-muted border-2 border-muted-foreground/20 text-muted-foreground"
                        }`}>
                        {isDone ? <CheckCircle className="h-4 w-4" /> : idx + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`truncate ${isDone ? "line-through text-muted-foreground" : ""}`}>
                          {getStepLabel(block, idx)}
                        </p>
                        <p className="text-xs text-muted-foreground capitalize">{block.blockType}</p>
                      </div>
                      <BlockTypeIcon type={block.blockType} />
                    </button>
                  );
                })}
                {hasSimulations && (
                  <button
                    onClick={() => goToStep(sortedBlocks.length)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all text-sm
                      ${currentStep === sortedBlocks.length 
                        ? "bg-primary/10 border border-primary/30 text-primary font-medium" 
                        : completedSteps.has(sortedBlocks.length) 
                          ? "hover:bg-accent/50 text-muted-foreground" 
                          : "hover:bg-accent/50"
                      }`}
                  >
                    <div className={`flex items-center justify-center h-7 w-7 rounded-full shrink-0 text-xs font-bold transition-colors
                      ${completedSteps.has(sortedBlocks.length)
                        ? "bg-green-500 text-white"
                        : currentStep === sortedBlocks.length
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted border-2 border-muted-foreground/20 text-muted-foreground"
                      }`}>
                      {completedSteps.has(sortedBlocks.length) ? <CheckCircle className="h-4 w-4" /> : sortedBlocks.length + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="truncate">Simulations</p>
                      <p className="text-xs text-muted-foreground">{linkedSimulations.length} interactive</p>
                    </div>
                    <Target className="h-5 w-5" />
                  </button>
                )}
                {hasAssessments && (() => {
                  const assessmentStepIdx = sortedBlocks.length + (hasSimulations ? 1 : 0);
                  return (
                    <button
                      onClick={() => goToStep(assessmentStepIdx)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all text-sm
                        ${currentStep === assessmentStepIdx 
                          ? "bg-primary/10 border border-primary/30 text-primary font-medium" 
                          : completedSteps.has(assessmentStepIdx) 
                            ? "hover:bg-accent/50 text-muted-foreground" 
                            : "hover:bg-accent/50"
                        }`}
                    >
                      <div className={`flex items-center justify-center h-7 w-7 rounded-full shrink-0 text-xs font-bold transition-colors
                        ${completedSteps.has(assessmentStepIdx)
                          ? "bg-green-500 text-white"
                          : currentStep === assessmentStepIdx
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted border-2 border-muted-foreground/20 text-muted-foreground"
                        }`}>
                        {completedSteps.has(assessmentStepIdx) ? <CheckCircle className="h-4 w-4" /> : assessmentStepIdx + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="truncate">Assessment</p>
                        <p className="text-xs text-muted-foreground">{linkedAssessments.length} {linkedAssessments.length === 1 ? 'quiz' : 'quizzes'}</p>
                      </div>
                      <ClipboardCheck className="h-5 w-5" />
                    </button>
                  );
                })()}
              </div>
            </ScrollArea>

            {/* Unit navigation at bottom */}
            <div className="p-3 border-t space-y-2">
              {isUnitCompleted && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400 text-sm">
                  <CheckCircle className="h-4 w-4 shrink-0" />
                  <span className="font-medium">Unit Complete</span>
                </div>
              )}
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="flex-1 text-xs" disabled={!prevUnit}
                  onClick={() => prevUnit && handleNavigateUnit(prevUnit.unitId)}>
                  <ChevronLeft className="h-3 w-3 mr-1" />Prev Unit
                </Button>
                <Button variant="outline" size="sm" className="flex-1 text-xs" disabled={!nextUnit}
                  onClick={() => nextUnit && handleNavigateUnit(nextUnit.unitId)}>
                  Next Unit<ChevronRight className="h-3 w-3 ml-1" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Main Content ── */}
      <div className="flex-1 min-h-0 bg-background flex flex-col">
        {/* Top bar */}
        <div className="sticky top-0 bg-background/95 backdrop-blur border-b z-10">
          <div className="max-w-4xl mx-auto px-6 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {!isSingleStep && (
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setSidebarOpen(!sidebarOpen)}
                    aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}>
                    {sidebarOpen ? <ChevronLeft className="h-4 w-4" /> : <BookOpen className="h-4 w-4" />}
                  </Button>
                )}
                {isSingleStep && (
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => navigate(backUrl)}>
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                )}
                <div>
                  <h1 className="text-lg font-semibold" data-testid="text-unit-title">{unit.title}</h1>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    {!isSingleStep && (
                      <span className="font-medium text-foreground">
                        Step {currentStep + 1} of {totalSteps}
                      </span>
                    )}
                    <Badge variant="outline" className="text-xs">{unit.unitType}</Badge>
                    {unit.estimatedDuration && (
                      <span className="flex items-center gap-1 text-xs">
                        <Clock className="h-3 w-3" />
                        {unit.estimatedDuration} min
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant={showNotes ? "secondary" : "outline"} size="sm"
                  onClick={() => setShowNotes(!showNotes)} data-testid="button-notes">
                  <StickyNote className="h-4 w-4 mr-1" />Notes
                </Button>
                <Link href={`/forums?unitId=${unit.unitId}`}>
                  <Button variant="outline" size="sm" data-testid="button-discuss">
                    <MessageSquare className="h-4 w-4 mr-1" />Discuss
                  </Button>
                </Link>
                <Button variant={isUnitCompleted ? "secondary" : "outline"} size="sm"
                  onClick={handleManualComplete}
                  disabled={markCompleteMutation.isPending || isUnitCompleted}
                  data-testid="button-mark-complete">
                  {markCompleteMutation.isPending ? (
                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                  ) : (
                    <CheckCircle className={`h-4 w-4 mr-1 ${isUnitCompleted ? "text-green-500" : ""}`} />
                  )}
                  {isUnitCompleted ? "Completed" : "Complete Unit"}
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Step progress dots (for multi-step) */}
        {!isSingleStep && (
          <div className="border-b bg-muted/20">
            <div className="max-w-4xl mx-auto px-6 py-2">
              <div className="flex items-center gap-1 overflow-x-auto">
                {Array.from({ length: totalSteps }).map((_, idx) => (
                  <button key={idx} onClick={() => goToStep(idx)}
                    className={`h-2 rounded-full transition-all flex-shrink-0 ${
                      idx === currentStep
                        ? "w-8 bg-primary"
                        : completedSteps.has(idx)
                          ? "w-2 bg-green-500"
                          : "w-2 bg-muted-foreground/20"
                    }`}
                    aria-label={`Go to step ${idx + 1}`}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step content */}
        <div ref={contentRef} className="flex-1 overflow-y-auto">
          <div className="max-w-4xl mx-auto px-6 py-8">
            {/* Step title card */}
            {!isSingleStep && currentBlock && (
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 rounded-xl bg-primary/10">
                  <BlockTypeIcon type={currentBlock.blockType} />
                </div>
                <div>
                  <h2 className="text-xl font-semibold">{getStepLabel(currentBlock, currentStep)}</h2>
                  <p className="text-sm text-muted-foreground capitalize">{currentBlock.blockType} content</p>
                </div>
                {isCurrentStepDone && (
                  <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 ml-auto">
                    <CheckCircle className="h-3 w-3 mr-1" />Completed
                  </Badge>
                )}
              </div>
            )}

            {/* Render current block, simulation step, or assessment step */}
            {isAssessmentStep ? (
              <div className="space-y-4" data-testid="assessments-section">
                <div className="flex items-center gap-2 mb-4">
                  <ClipboardCheck className="h-5 w-5 text-orange-500" />
                  <h2 className="text-lg font-semibold">Unit Assessment</h2>
                </div>
                <p className="text-sm text-muted-foreground mb-4">
                  Complete the following assessment{linkedAssessments.length > 1 ? 's' : ''} to demonstrate your understanding.
                </p>
                <div className="grid gap-4 md:grid-cols-2">
                  {linkedAssessments.map((assessment) => (
                    <AssessmentCard key={assessment.assessmentId} assessment={assessment} unitId={unitId!} pathId={pathId} />
                  ))}
                </div>
              </div>
            ) : isSimulationStep ? (
              <div className="space-y-4" data-testid="simulations-section">
                <div className="flex items-center gap-2 mb-4">
                  <Target className="h-5 w-5 text-primary" />
                  <h2 className="text-lg font-semibold">Interactive Simulations</h2>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  {linkedSimulations.map((sim) => (
                    <SimulationCard key={sim.simulationId} simulation={sim} />
                  ))}
                </div>
              </div>
            ) : currentBlock ? (
              <div data-testid={`block-${currentBlock.blockId}`}>
                <ContentBlock
                  block={currentBlock}
                  onBlockComplete={handleBlockComplete}
                  unitId={unitId}
                  blockIndex={currentStep}
                />
              </div>
            ) : (
              <Card>
                <CardContent className="py-12 text-center">
                  <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground">No content blocks in this unit yet.</p>
                </CardContent>
              </Card>
            )}

            {/* Unit feedback — shown after completion */}
            {isUnitCompleted && unitId && (
              <div className="mt-8">
                <UnitFeedbackWidget unitId={unitId} />
              </div>
            )}

            {/* Bottom navigation */}
            <div className="mt-10 pt-6 border-t">
              {!isSingleStep ? (
                <div className="flex items-center justify-between">
                  <Button variant="outline" disabled={currentStep === 0}
                    onClick={() => goToStep(currentStep - 1)} data-testid="button-prev-step">
                    <ChevronLeft className="h-4 w-4 mr-2" />Previous
                  </Button>

                  <div className="flex items-center gap-3">
                    {!isCurrentStepDone && (
                      <Button variant="secondary" onClick={() => markStepComplete(currentStep)}
                        data-testid="button-mark-step-done">
                        <CheckCircle className="h-4 w-4 mr-2" />Mark Done
                      </Button>
                    )}
                    {isLastStep ? (
                      completedSteps.size >= totalSteps ? (
                        nextUnit ? (
                          <Button onClick={() => handleNavigateUnit(nextUnit.unitId)} data-testid="button-next-unit">
                            Next Unit<ChevronRight className="h-4 w-4 ml-2" />
                          </Button>
                        ) : (
                          <Button onClick={() => navigate(backUrl)}
                            data-testid="button-finish-course">
                            <CheckCircle className="h-4 w-4 mr-2" />{pathId ? "Finish Path" : "Finish Course"}
                          </Button>
                        )
                      ) : (
                        <Button onClick={handleCompleteAndNext} data-testid="button-complete-step">
                          Complete Step<CheckCircle className="h-4 w-4 ml-2" />
                        </Button>
                      )
                    ) : (
                      <Button onClick={handleCompleteAndNext} data-testid="button-next-step">
                        {isCurrentStepDone ? "Next" : "Complete & Next"}
                        <ChevronRight className="h-4 w-4 ml-2" />
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                // Single step: show unit navigation
                <div className="flex items-center justify-between">
                  <Button variant="outline" disabled={!prevUnit}
                    onClick={() => prevUnit && handleNavigateUnit(prevUnit.unitId)} data-testid="button-previous-unit">
                    <ChevronLeft className="h-4 w-4 mr-2" />{prevUnit ? prevUnit.title : "Previous"}
                  </Button>
                  {nextUnit ? (
                    <Button onClick={() => handleNavigateUnit(nextUnit.unitId)} data-testid="button-next-unit">
                      {nextUnit.title}<ChevronRight className="h-4 w-4 ml-2" />
                    </Button>
                  ) : (
                    <Button onClick={() => navigate(backUrl)}
                      data-testid="button-finish-course">
                      <CheckCircle className="h-4 w-4 mr-2" />{pathId ? "Finish Path" : "Finish Course"}
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Notes panel */}
      {unitId && <NotesPanel unitId={unitId} isOpen={showNotes} onClose={() => setShowNotes(false)} />}

      {/* Badge/Certification celebration modal */}
      <BadgeCelebrationModal
        credentials={earnedCredentials}
        onClose={() => setEarnedCredentials(null)}
      />
    </div>
  );
}
