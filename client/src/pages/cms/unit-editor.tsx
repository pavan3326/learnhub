import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link, useLocation } from "wouter";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  GripVertical,
  FileText,
  Video,
  Image,
  HelpCircle,
  Code,
  Link as LinkIcon,
  ChevronUp,
  ChevronDown,
  Play,
  Settings,
  ChevronRight,
  Paperclip,
  Download,
  ExternalLink,
  Presentation,
  FileSpreadsheet,
  AlertCircle,
  Info,
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  Music,
  ChevronsUpDown,
  LayoutList,
  Mic,
  Package,
  Loader2,
} from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Label } from "@/components/ui/label";
import { CommentsPanel } from "@/components/cms/comments-panel";
import { SchedulePanel } from "@/components/cms/schedule-panel";
import { RichTextEditor } from "@/components/cms/rich-text-editor";
import { MediaPicker } from "@/components/cms/media-picker";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Upload, Link2, Captions, X } from "lucide-react";

interface CMSUnit {
  unitId: string;
  contentKey: string;
  title: string;
  summary: string | null;
  unitType: string;
  difficulty: string | null;
  estimatedDurationMins: number | null;
  status: string;
  versionNo: number;
  scheduledPublishAt: string | null;
  scheduledUnpublishAt: string | null;
}

interface CMSUnitBlock {
  blockId: string;
  unitId: string;
  blockType: string;
  orderIndex: number;
  contentData: Record<string, any>;
  assetId: string | null;
  createdAt: string;
}

const blockTypes = [
  { value: "text", label: "Text Block", icon: FileText, description: "Rich text content" },
  { value: "video", label: "Video", icon: Video, description: "Embedded video" },
  { value: "image", label: "Image", icon: Image, description: "Image with caption" },
  { value: "document", label: "Document", icon: Presentation, description: "PDF, PPT, Word docs (inline viewer)" },
  { value: "file", label: "File", icon: Paperclip, description: "Downloadable attachment" },
  { value: "quiz", label: "Quiz", icon: HelpCircle, description: "Interactive quiz with feedback" },
  { value: "code", label: "Code", icon: Code, description: "Code snippet with syntax highlighting" },
  { value: "embed", label: "Embed", icon: LinkIcon, description: "External content embed" },
  { value: "callout", label: "Callout", icon: AlertCircle, description: "Info, warning, success, or error box" },
  { value: "audio", label: "Audio", icon: Music, description: "Audio player with controls" },
  { value: "accordion", label: "Accordion", icon: ChevronsUpDown, description: "Collapsible sections" },
  { value: "tabs", label: "Tabs", icon: LayoutList, description: "Tabbed content panels" },
  { value: "scorm", label: "SCORM Package", icon: Package, description: "SCORM 1.2 interactive content" },
];

function BlockTypeIcon({ blockType }: { blockType: string }) {
  const type = blockTypes.find(t => t.value === blockType);
  if (!type) return <FileText className="h-5 w-5" />;
  const Icon = type.icon;
  return <Icon className="h-5 w-5" />;
}

function TextBlockEditor({ block, onUpdate }: { block: CMSUnitBlock; onUpdate: (data: Record<string, any>) => void }) {
  const handleContentChange = (html: string) => {
    onUpdate({ content: html, format: "html" });
  };
  
  return (
    <RichTextEditor
      content={block.contentData.content || ""}
      onChange={handleContentChange}
      placeholder="Start writing your content..."
    />
  );
}

function getVideoEmbedUrl(url: string): { embedUrl: string; platform: string } | null {
  if (!url) return null;
  
  // YouTube patterns
  const youtubeMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (youtubeMatch) {
    return { embedUrl: `https://www.youtube.com/embed/${youtubeMatch[1]}`, platform: "YouTube" };
  }
  
  // Vimeo patterns
  const vimeoMatch = url.match(/(?:vimeo\.com\/(?:video\/)?|player\.vimeo\.com\/video\/)(\d+)/);
  if (vimeoMatch) {
    return { embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}`, platform: "Vimeo" };
  }
  
  // Loom patterns
  const loomMatch = url.match(/loom\.com\/(?:share|embed)\/([a-zA-Z0-9]+)/);
  if (loomMatch) {
    return { embedUrl: `https://www.loom.com/embed/${loomMatch[1]}`, platform: "Loom" };
  }
  
  return null;
}

function VideoBlockEditor({ block, onUpdate }: { block: CMSUnitBlock; onUpdate: (data: Record<string, any>) => void }) {
  const [url, setUrl] = useState(block.contentData.url || "");
  const [title, setTitle] = useState(block.contentData.title || "");
  const [showPreview, setShowPreview] = useState(false);
  const [sourceType, setSourceType] = useState<"embed" | "upload">(block.contentData.sourceType || "embed");
  
  const videoInfo = getVideoEmbedUrl(url);
  
  const handleMediaSelect = (value: { url: string; assetId?: string; type: "url" | "asset" }) => {
    setUrl(value.url);
    onUpdate({ 
      ...block.contentData, 
      url: value.url, 
      assetId: value.assetId,
      sourceType: "upload"
    });
  };
  
  return (
    <div className="space-y-3">
      <Tabs value={sourceType} onValueChange={(v) => setSourceType(v as "embed" | "upload")}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="embed" data-testid="tab-video-embed">
            <Link2 className="h-4 w-4 mr-2" />
            Embed (URL)
          </TabsTrigger>
          <TabsTrigger value="upload" data-testid="tab-video-upload">
            <Upload className="h-4 w-4 mr-2" />
            Upload / Library
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="embed" className="space-y-3">
          <div className="flex gap-2">
            <Input
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                onUpdate({ ...block.contentData, url: e.target.value, sourceType: "embed" });
              }}
              placeholder="Video URL (YouTube, Vimeo, Loom)"
              className="flex-1"
              data-testid="input-video-url"
            />
            {videoInfo && (
              <Button 
                type="button" 
                variant="outline" 
                size="icon"
                onClick={() => setShowPreview(!showPreview)}
                data-testid="button-toggle-preview"
                aria-label={showPreview ? "Hide video preview" : "Show video preview"}
              >
                <Play className="h-4 w-4" />
              </Button>
            )}
          </div>
          
          {videoInfo && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Badge variant="secondary" className="text-xs">{videoInfo.platform}</Badge>
              <span>Video detected and ready to embed</span>
            </div>
          )}
          
          {!videoInfo && url && sourceType === "embed" && (
            <div className="text-sm text-amber-600 dark:text-amber-400">
              Could not detect video platform. Supported: YouTube, Vimeo, Loom
            </div>
          )}
          
          {showPreview && videoInfo && (
            <div className="aspect-video rounded-md overflow-hidden border bg-black">
              <iframe
                src={videoInfo.embedUrl}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                title={title || "Video preview"}
              />
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="upload" className="space-y-3">
          <MediaPicker
            value={url ? { url, type: block.contentData.assetId ? "asset" : "url" } : undefined}
            onChange={handleMediaSelect}
            accept={["video"]}
            title="Select Video"
            placeholder="Select or upload a video file"
          />
          
          {url && sourceType === "upload" && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Video className="h-4 w-4" />
                <span className="truncate flex-1">{url.split("/").pop()}</span>
              </div>
              <div className="aspect-video rounded-md overflow-hidden border bg-black">
                <video
                  src={url}
                  controls
                  className="w-full h-full"
                  title={title || "Video preview"}
                />
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>
      
      <Input
        value={title}
        onChange={(e) => {
          setTitle(e.target.value);
          onUpdate({ ...block.contentData, title: e.target.value });
        }}
        placeholder="Video title (for accessibility)"
        data-testid="input-video-title"
      />

      {/* Caption / Subtitle tracks */}
      <div className="space-y-2">
        <label className="text-sm font-medium">Captions / Subtitles (VTT)</label>
        {(block.contentData.captions || []).map((cap: any, idx: number) => (
          <div key={idx} className="flex items-center gap-2 text-sm bg-muted/50 rounded px-3 py-2">
            <Captions className="h-4 w-4 text-muted-foreground shrink-0" />
            <span className="truncate flex-1">{cap.label || cap.srclang}</span>
            <span className="text-muted-foreground text-xs">{cap.srclang}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-6 w-6 shrink-0"
              onClick={() => {
                const updated = [...(block.contentData.captions || [])];
                updated.splice(idx, 1);
                onUpdate({ ...block.contentData, captions: updated });
              }}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        ))}
        <div className="flex gap-2">
          <Input
            placeholder="VTT file URL"
            id="caption-url-input"
            className="flex-1"
          />
          <Input
            placeholder="Label (e.g. English)"
            id="caption-label-input"
            className="w-32"
          />
          <Input
            placeholder="Lang (en)"
            id="caption-lang-input"
            className="w-20"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const urlEl = document.getElementById("caption-url-input") as HTMLInputElement;
              const labelEl = document.getElementById("caption-label-input") as HTMLInputElement;
              const langEl = document.getElementById("caption-lang-input") as HTMLInputElement;
              if (!urlEl?.value) return;
              const captions = [...(block.contentData.captions || []), {
                src: urlEl.value,
                label: labelEl?.value || "Captions",
                srclang: langEl?.value || "en",
                default: (block.contentData.captions || []).length === 0,
              }];
              onUpdate({ ...block.contentData, captions });
              urlEl.value = "";
              if (labelEl) labelEl.value = "";
              if (langEl) langEl.value = "";
            }}
          >
            Add
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Add .vtt subtitle files for the enhanced video player. Enables transcript panel and captions toggle.
        </p>
      </div>

      {/* Anti-skip option */}
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="allow-skip"
          checked={block.contentData.allowSkip !== false}
          onChange={(e) => onUpdate({ ...block.contentData, allowSkip: e.target.checked })}
          className="rounded border-input"
        />
        <label htmlFor="allow-skip" className="text-sm">
          Allow learners to skip ahead in video
        </label>
      </div>
    </div>
  );
}

function ImageBlockEditor({ block, onUpdate }: { block: CMSUnitBlock; onUpdate: (data: Record<string, any>) => void }) {
  const [url, setUrl] = useState(block.contentData.url || "");
  const [alt, setAlt] = useState(block.contentData.alt || "");
  const [caption, setCaption] = useState(block.contentData.caption || "");
  const [sourceType, setSourceType] = useState<"url" | "upload">(block.contentData.sourceType || "url");
  
  const handleMediaSelect = (value: { url: string; assetId?: string; type: "url" | "asset" }) => {
    setUrl(value.url);
    onUpdate({ 
      ...block.contentData, 
      url: value.url, 
      assetId: value.assetId,
      sourceType: "upload"
    });
  };
  
  return (
    <div className="space-y-3">
      <Tabs value={sourceType} onValueChange={(v) => setSourceType(v as "url" | "upload")}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="url" data-testid="tab-image-url">
            <Link2 className="h-4 w-4 mr-2" />
            External URL
          </TabsTrigger>
          <TabsTrigger value="upload" data-testid="tab-image-upload">
            <Upload className="h-4 w-4 mr-2" />
            Upload / Library
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="url" className="space-y-3">
          <Input
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              onUpdate({ ...block.contentData, url: e.target.value, sourceType: "url" });
            }}
            placeholder="Image URL (https://example.com/image.jpg)"
            data-testid="input-image-url"
          />
          {url && sourceType === "url" && (
            <div className="max-h-48 overflow-hidden rounded-md border">
              <img 
                src={url} 
                alt={alt || "Image preview"} 
                className="w-full h-full object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="upload" className="space-y-3">
          <MediaPicker
            value={url ? { url, type: block.contentData.assetId ? "asset" : "url" } : undefined}
            onChange={handleMediaSelect}
            accept={["image"]}
            title="Select Image"
            placeholder="Select or upload an image"
          />
          
          {url && sourceType === "upload" && (
            <div className="max-h-48 overflow-hidden rounded-md border">
              <img 
                src={url} 
                alt={alt || "Image preview"} 
                className="w-full h-full object-contain"
              />
            </div>
          )}
        </TabsContent>
      </Tabs>
      
      <Input
        value={alt}
        onChange={(e) => {
          setAlt(e.target.value);
          onUpdate({ ...block.contentData, alt: e.target.value });
        }}
        placeholder="Alt text (for accessibility)"
        data-testid="input-image-alt"
      />
      <Input
        value={caption}
        onChange={(e) => {
          setCaption(e.target.value);
          onUpdate({ ...block.contentData, caption: e.target.value });
        }}
        placeholder="Caption (optional)"
        data-testid="input-image-caption"
      />
    </div>
  );
}

function QuizBlockEditor({ block, onUpdate }: { block: CMSUnitBlock; onUpdate: (data: Record<string, any>) => void }) {
  const [questionType, setQuestionType] = useState<string>(block.contentData.questionType || "single_choice");
  const [question, setQuestion] = useState(block.contentData.question || "");
  const [options, setOptions] = useState<string[]>(block.contentData.options || ["", "", "", ""]);
  const [correctIndex, setCorrectIndex] = useState<number>(block.contentData.correctIndex ?? 0);
  const [correctIndices, setCorrectIndices] = useState<number[]>(block.contentData.correctIndices || []);
  const [explanation, setExplanation] = useState(block.contentData.explanation || "");
  const [points, setPoints] = useState<number>(block.contentData.points ?? 1);
  const [allowRetry, setAllowRetry] = useState(block.contentData.allowRetry !== false);
  const [acceptableAnswers, setAcceptableAnswers] = useState<string[]>(block.contentData.acceptableAnswers || [""]);
  
  const syncData = (overrides: Record<string, any> = {}) => {
    onUpdate({ 
      questionType, question, options, correctIndex, correctIndices,
      explanation, points, allowRetry, acceptableAnswers,
      ...overrides 
    });
  };
  
  const handleOptionChange = (index: number, value: string) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
    syncData({ options: newOptions });
  };
  
  const addOption = () => {
    const newOptions = [...options, ""];
    setOptions(newOptions);
    syncData({ options: newOptions });
  };
  
  const removeOption = (index: number) => {
    if (options.length <= 2) return;
    const newOptions = options.filter((_, i) => i !== index);
    setOptions(newOptions);
    const newCorrectIndex = correctIndex >= newOptions.length ? 0 : correctIndex;
    const newCorrectIndices = correctIndices.filter(i => i < newOptions.length);
    setCorrectIndex(newCorrectIndex);
    setCorrectIndices(newCorrectIndices);
    syncData({ options: newOptions, correctIndex: newCorrectIndex, correctIndices: newCorrectIndices });
  };
  
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-1">
          <label className="text-sm font-medium">Question Type</label>
          <Select value={questionType} onValueChange={(val) => {
            setQuestionType(val);
            if (val === "true_false") {
              setOptions(["True", "False"]);
              syncData({ questionType: val, options: ["True", "False"] });
            } else {
              syncData({ questionType: val });
            }
          }}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="single_choice">Single Choice</SelectItem>
              <SelectItem value="multi_choice">Multiple Choice</SelectItem>
              <SelectItem value="true_false">True / False</SelectItem>
              <SelectItem value="fill_blank">Fill in the Blank</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium">Points</label>
          <Input type="number" min={1} value={points} onChange={(e) => {
            const v = parseInt(e.target.value) || 1;
            setPoints(v);
            syncData({ points: v });
          }} />
        </div>
        <div className="flex items-end gap-2 pb-1">
          <input type="checkbox" id={`retry-${block.blockId}`} checked={allowRetry} onChange={(e) => {
            setAllowRetry(e.target.checked);
            syncData({ allowRetry: e.target.checked });
          }} className="rounded border-input" />
          <label htmlFor={`retry-${block.blockId}`} className="text-sm">Allow retry</label>
        </div>
      </div>
      
      <Textarea
        value={question}
        onChange={(e) => {
          setQuestion(e.target.value);
          syncData({ question: e.target.value });
        }}
        placeholder="Enter quiz question..."
      />
      
      {(questionType === "single_choice" || questionType === "multi_choice" || questionType === "true_false") && (
        <div className="space-y-2">
          <label className="text-sm font-medium">
            Options {questionType === "multi_choice" ? "(check all correct answers)" : "(select the correct answer)"}
          </label>
          {options.map((opt, idx) => (
            <div key={idx} className="flex items-center gap-2">
              {questionType === "multi_choice" ? (
                <input
                  type="checkbox"
                  checked={correctIndices.includes(idx)}
                  onChange={(e) => {
                    const ni = e.target.checked
                      ? [...correctIndices, idx]
                      : correctIndices.filter(i => i !== idx);
                    setCorrectIndices(ni);
                    syncData({ correctIndices: ni });
                  }}
                  className="h-4 w-4 rounded"
                />
              ) : (
                <input
                  type="radio"
                  name={`quiz-${block.blockId}`}
                  checked={correctIndex === idx}
                  onChange={() => { setCorrectIndex(idx); syncData({ correctIndex: idx }); }}
                  className="h-4 w-4"
                />
              )}
              <Input
                value={opt}
                onChange={(e) => handleOptionChange(idx, e.target.value)}
                placeholder={`Option ${idx + 1}`}
                className="flex-1"
                disabled={questionType === "true_false"}
              />
              {questionType !== "true_false" && options.length > 2 && (
                <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => removeOption(idx)}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              )}
            </div>
          ))}
          {questionType !== "true_false" && (
            <Button variant="outline" size="sm" onClick={addOption}>
              <Plus className="h-3 w-3 mr-1" /> Add Option
            </Button>
          )}
        </div>
      )}
      
      {questionType === "fill_blank" && (
        <div className="space-y-2">
          <label className="text-sm font-medium">Acceptable Answers (case-insensitive)</label>
          {acceptableAnswers.map((ans, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <Input
                value={ans}
                onChange={(e) => {
                  const na = [...acceptableAnswers];
                  na[idx] = e.target.value;
                  setAcceptableAnswers(na);
                  syncData({ acceptableAnswers: na });
                }}
                placeholder={`Acceptable answer ${idx + 1}`}
                className="flex-1"
              />
              {acceptableAnswers.length > 1 && (
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => {
                  const na = acceptableAnswers.filter((_, i) => i !== idx);
                  setAcceptableAnswers(na);
                  syncData({ acceptableAnswers: na });
                }}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              )}
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={() => {
            const na = [...acceptableAnswers, ""];
            setAcceptableAnswers(na);
            syncData({ acceptableAnswers: na });
          }}>
            <Plus className="h-3 w-3 mr-1" /> Add Answer Variant
          </Button>
          <p className="text-xs text-muted-foreground">Add multiple acceptable spellings or variations of the correct answer.</p>
        </div>
      )}
      
      <div className="space-y-1">
        <label className="text-sm font-medium">Explanation (shown after answering)</label>
        <Textarea
          value={explanation}
          onChange={(e) => { setExplanation(e.target.value); syncData({ explanation: e.target.value }); }}
          placeholder="Explain the correct answer..."
          className="min-h-[60px]"
        />
      </div>
    </div>
  );
}

function CodeBlockEditor({ block, onUpdate }: { block: CMSUnitBlock; onUpdate: (data: Record<string, any>) => void }) {
  const [code, setCode] = useState(block.contentData.code || "");
  const [language, setLanguage] = useState(block.contentData.language || "javascript");
  const [filename, setFilename] = useState(block.contentData.filename || "");
  const [showLineNumbers, setShowLineNumbers] = useState(block.contentData.showLineNumbers !== false);
  
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-3">
        <Select value={language} onValueChange={(val) => {
          setLanguage(val);
          onUpdate({ ...block.contentData, language: val });
        }}>
          <SelectTrigger>
            <SelectValue placeholder="Select language" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="javascript">JavaScript</SelectItem>
            <SelectItem value="typescript">TypeScript</SelectItem>
            <SelectItem value="python">Python</SelectItem>
            <SelectItem value="java">Java</SelectItem>
            <SelectItem value="csharp">C#</SelectItem>
            <SelectItem value="cpp">C++</SelectItem>
            <SelectItem value="go">Go</SelectItem>
            <SelectItem value="rust">Rust</SelectItem>
            <SelectItem value="ruby">Ruby</SelectItem>
            <SelectItem value="php">PHP</SelectItem>
            <SelectItem value="swift">Swift</SelectItem>
            <SelectItem value="kotlin">Kotlin</SelectItem>
            <SelectItem value="html">HTML</SelectItem>
            <SelectItem value="css">CSS</SelectItem>
            <SelectItem value="sql">SQL</SelectItem>
            <SelectItem value="json">JSON</SelectItem>
            <SelectItem value="yaml">YAML</SelectItem>
            <SelectItem value="xml">XML</SelectItem>
            <SelectItem value="bash">Bash / Shell</SelectItem>
            <SelectItem value="powershell">PowerShell</SelectItem>
            <SelectItem value="markdown">Markdown</SelectItem>
            <SelectItem value="plaintext">Plain Text</SelectItem>
          </SelectContent>
        </Select>
        <Input
          value={filename}
          onChange={(e) => {
            setFilename(e.target.value);
            onUpdate({ ...block.contentData, filename: e.target.value });
          }}
          placeholder="Filename (e.g., app.tsx)"
        />
        <div className="flex items-center gap-2">
          <input type="checkbox" id={`lines-${block.blockId}`} checked={showLineNumbers}
            onChange={(e) => { setShowLineNumbers(e.target.checked); onUpdate({ ...block.contentData, showLineNumbers: e.target.checked }); }}
            className="rounded border-input" />
          <label htmlFor={`lines-${block.blockId}`} className="text-sm">Line numbers</label>
        </div>
      </div>
      <Textarea
        value={code}
        onChange={(e) => {
          setCode(e.target.value);
          onUpdate({ ...block.contentData, code: e.target.value });
        }}
        placeholder="Enter code..."
        className="min-h-[200px] font-mono text-sm"
      />
    </div>
  );
}

function FileBlockEditor({ block, onUpdate }: { block: CMSUnitBlock; onUpdate: (data: Record<string, any>) => void }) {
  const [url, setUrl] = useState(block.contentData.url || "");
  const [title, setTitle] = useState(block.contentData.title || "");
  const [description, setDescription] = useState(block.contentData.description || "");
  const [sourceType, setSourceType] = useState<"url" | "upload">(block.contentData.sourceType || "upload");
  
  const handleMediaSelect = (value: { url: string; assetId?: string; type: "url" | "asset" }) => {
    setUrl(value.url);
    onUpdate({ 
      ...block.contentData, 
      url: value.url, 
      assetId: value.assetId,
      sourceType: "upload"
    });
  };
  
  const getFileIcon = (url: string) => {
    const ext = url.split('.').pop()?.toLowerCase();
    if (['pdf'].includes(ext || '')) return FileText;
    if (['doc', 'docx'].includes(ext || '')) return FileText;
    if (['xls', 'xlsx', 'csv'].includes(ext || '')) return FileText;
    if (['ppt', 'pptx'].includes(ext || '')) return FileText;
    if (['zip', 'rar', '7z'].includes(ext || '')) return Paperclip;
    return Paperclip;
  };
  
  const getFileName = (url: string) => {
    return url.split('/').pop() || 'Untitled file';
  };
  
  const FileIcon = url ? getFileIcon(url) : Paperclip;
  
  return (
    <div className="space-y-3">
      <Tabs value={sourceType} onValueChange={(v) => setSourceType(v as "url" | "upload")}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="upload" data-testid="tab-file-upload">
            <Upload className="h-4 w-4 mr-2" />
            Upload / Library
          </TabsTrigger>
          <TabsTrigger value="url" data-testid="tab-file-url">
            <Link2 className="h-4 w-4 mr-2" />
            External URL
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="upload" className="space-y-3">
          <MediaPicker
            value={url ? { url, type: block.contentData.assetId ? "asset" : "url" } : undefined}
            onChange={handleMediaSelect}
            accept={["document"]}
            title="Select File"
            placeholder="Select or upload a file"
          />
        </TabsContent>
        
        <TabsContent value="url" className="space-y-3">
          <Input
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              onUpdate({ ...block.contentData, url: e.target.value, sourceType: "url" });
            }}
            placeholder="File URL (https://example.com/document.pdf)"
            data-testid="input-file-url"
          />
        </TabsContent>
      </Tabs>
      
      {url && (
        <div className="flex items-center gap-3 p-3 border rounded-md bg-muted/50">
          <FileIcon className="h-8 w-8 text-muted-foreground shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm truncate">{title || getFileName(url)}</p>
            <p className="text-xs text-muted-foreground truncate">{url}</p>
          </div>
          <div className="flex gap-1">
            <Button 
              variant="ghost" 
              size="icon" 
              asChild
              data-testid="button-download-file"
              aria-label="Download file"
            >
              <a href={url} download target="_blank" rel="noopener noreferrer">
                <Download className="h-4 w-4" />
              </a>
            </Button>
            <Button 
              variant="ghost" 
              size="icon" 
              asChild
              data-testid="button-open-file"
              aria-label="Open file in new tab"
            >
              <a href={url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4" />
              </a>
            </Button>
          </div>
        </div>
      )}
      
      <Input
        value={title}
        onChange={(e) => {
          setTitle(e.target.value);
          onUpdate({ ...block.contentData, title: e.target.value });
        }}
        placeholder="Display title (e.g., Course Syllabus)"
        data-testid="input-file-title"
      />
      <Input
        value={description}
        onChange={(e) => {
          setDescription(e.target.value);
          onUpdate({ ...block.contentData, description: e.target.value });
        }}
        placeholder="Description (optional)"
        data-testid="input-file-description"
      />
    </div>
  );
}

function DocumentBlockEditor({ block, onUpdate }: { block: CMSUnitBlock; onUpdate: (data: Record<string, any>) => void }) {
  const [url, setUrl] = useState(block.contentData.url || "");
  const [title, setTitle] = useState(block.contentData.title || "");
  const [description, setDescription] = useState(block.contentData.description || "");
  const [sourceType, setSourceType] = useState<"url" | "upload">(block.contentData.sourceType || "upload");
  
  const handleMediaSelect = (value: { url: string; assetId?: string; type: "url" | "asset"; fileName?: string; fileType?: string }) => {
    setUrl(value.url);
    onUpdate({ 
      ...block.contentData, 
      url: value.url, 
      assetId: value.assetId,
      sourceType: "upload",
      fileName: value.fileName,
      fileType: value.fileType,
    });
  };
  
  const getDocIcon = (url: string) => {
    const ext = url.split('.').pop()?.toLowerCase();
    if (['pdf'].includes(ext || '')) return FileText;
    if (['ppt', 'pptx'].includes(ext || '')) return Presentation;
    if (['xls', 'xlsx'].includes(ext || '')) return FileSpreadsheet;
    return FileText;
  };
  
  const getFileName = (url: string) => {
    return url.split('/').pop() || 'Untitled document';
  };
  
  const getDocType = (url: string): string => {
    const ext = url.split('.').pop()?.toLowerCase();
    if (ext === 'pdf') return "PDF Document";
    if (['ppt', 'pptx'].includes(ext || '')) return "Presentation";
    if (['doc', 'docx'].includes(ext || '')) return "Word Document";
    if (['xls', 'xlsx'].includes(ext || '')) return "Spreadsheet";
    return "Document";
  };
  
  const DocIcon = url ? getDocIcon(url) : Presentation;
  
  return (
    <div className="space-y-3">
      <div className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded-md border border-blue-200 dark:border-blue-800">
        <p className="text-sm text-blue-700 dark:text-blue-300">
          Documents are displayed inline using a viewer. Supports PDF, PowerPoint, Word, and Excel files.
        </p>
      </div>
      
      <Tabs value={sourceType} onValueChange={(v) => setSourceType(v as "url" | "upload")}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="upload" data-testid="tab-document-upload">
            <Upload className="h-4 w-4 mr-2" />
            Upload / Library
          </TabsTrigger>
          <TabsTrigger value="url" data-testid="tab-document-url">
            <Link2 className="h-4 w-4 mr-2" />
            External URL
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="upload" className="space-y-3">
          <MediaPicker
            value={url ? { url, type: block.contentData.assetId ? "asset" : "url" } : undefined}
            onChange={handleMediaSelect}
            accept={["document"]}
            title="Select Document"
            placeholder="Select or upload a document (PDF, PPT, Word, Excel)"
          />
        </TabsContent>
        
        <TabsContent value="url" className="space-y-3">
          <Input
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              onUpdate({ ...block.contentData, url: e.target.value, sourceType: "url" });
            }}
            placeholder="Document URL (https://example.com/presentation.pptx)"
            data-testid="input-document-url"
          />
        </TabsContent>
      </Tabs>
      
      {url && (
        <div className="flex items-center gap-3 p-3 border rounded-md bg-muted/50">
          <div className="p-2 bg-primary/10 rounded-lg">
            <DocIcon className="h-6 w-6 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm truncate">{title || getFileName(url)}</p>
            <p className="text-xs text-muted-foreground">{getDocType(url)}</p>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            asChild
            data-testid="button-preview-document"
            aria-label="Open document in new tab"
          >
            <a href={url} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4" />
            </a>
          </Button>
        </div>
      )}
      
      <Input
        value={title}
        onChange={(e) => {
          setTitle(e.target.value);
          onUpdate({ ...block.contentData, title: e.target.value });
        }}
        placeholder="Display title (e.g., Training Slides)"
        data-testid="input-document-title"
      />
      <Input
        value={description}
        onChange={(e) => {
          setDescription(e.target.value);
          onUpdate({ ...block.contentData, description: e.target.value });
        }}
        placeholder="Description (optional)"
        data-testid="input-document-description"
      />
    </div>
  );
}

function ScormBlockEditor({ block, onUpdate }: { block: CMSUnitBlock; onUpdate: (data: Record<string, any>) => void }) {
  const { toast } = useToast();
  const [processing, setProcessing] = useState(false);
  const [packageInfo, setPackageInfo] = useState<{
    packageId: string;
    title: string | null;
    scormVersion: string;
    totalSlides: number | null;
    launchUrl: string;
    status: string;
  } | null>(block.contentData.packageId ? {
    packageId: block.contentData.packageId,
    title: block.contentData.scormTitle || null,
    scormVersion: block.contentData.scormVersion || "1.2",
    totalSlides: block.contentData.totalSlides || null,
    launchUrl: block.contentData.launchUrl || "",
    status: "ready",
  } : null);

  const handleMediaSelect = async (value: { url: string; assetId?: string; type: "url" | "asset"; fileName?: string }) => {
    if (!value.assetId) {
      toast({ title: "Error", description: "SCORM packages must be uploaded as assets", variant: "destructive" });
      return;
    }

    setProcessing(true);
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      try {
        const stored = localStorage.getItem("lms_user");
        if (stored) {
          const u = JSON.parse(stored);
          if (u.id) headers["x-user-id"] = u.id;
        }
      } catch {}

      const res = await fetch(`/api/cms/scorm/process/${value.assetId}`, {
        method: "POST",
        headers,
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || "Failed to process SCORM package");
      }

      const pkg = await res.json();

      setPackageInfo({
        packageId: pkg.packageId,
        title: pkg.title,
        scormVersion: pkg.scormVersion,
        totalSlides: pkg.totalSlides,
        launchUrl: pkg.launchUrl,
        status: pkg.status,
      });

      onUpdate({
        ...block.contentData,
        url: value.url,
        assetId: value.assetId,
        packageId: pkg.packageId,
        scormTitle: pkg.title,
        scormVersion: pkg.scormVersion,
        totalSlides: pkg.totalSlides,
        launchUrl: pkg.launchUrl,
      });

      toast({ title: "SCORM Processed", description: `${pkg.title || "Package"} ready (${pkg.scormVersion})` });
    } catch (err: any) {
      toast({ title: "Processing Failed", description: err.message, variant: "destructive" });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="p-3 bg-purple-50 dark:bg-purple-950/30 rounded-md border border-purple-200 dark:border-purple-800">
        <p className="text-sm text-purple-700 dark:text-purple-300">
          Upload a SCORM 1.2 zip package. The package will be extracted and validated automatically.
        </p>
      </div>

      <MediaPicker
        value={block.contentData.url ? { url: block.contentData.url, type: "asset", assetId: block.contentData.assetId } : undefined}
        onChange={handleMediaSelect}
        accept={["scorm"]}
        title="Select SCORM Package"
        placeholder="Upload or select a SCORM zip package"
      />

      {processing && (
        <div className="flex items-center gap-2 p-3 border rounded-md bg-muted/50">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          <span className="text-sm text-muted-foreground">Processing SCORM package...</span>
        </div>
      )}

      {packageInfo && !processing && (
        <div className="p-3 border rounded-md bg-muted/50 space-y-2">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Package className="h-6 w-6 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm truncate">{packageInfo.title || "SCORM Package"}</p>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>SCORM {packageInfo.scormVersion}</span>
                {packageInfo.totalSlides && (
                  <>
                    <span>•</span>
                    <span>{packageInfo.totalSlides} slides</span>
                  </>
                )}
                <span>•</span>
                <span className="text-green-600">Ready</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function EmbedBlockEditor({ block, onUpdate }: { block: CMSUnitBlock; onUpdate: (data: Record<string, any>) => void }) {
  const [url, setUrl] = useState(block.contentData.url || "");
  const [title, setTitle] = useState(block.contentData.title || "");
  
  return (
    <div className="space-y-3">
      <Input
        value={url}
        onChange={(e) => {
          setUrl(e.target.value);
          onUpdate({ ...block.contentData, url: e.target.value });
        }}
        placeholder="Embed URL"
        data-testid="input-embed-url"
      />
      <Input
        value={title}
        onChange={(e) => {
          setTitle(e.target.value);
          onUpdate({ ...block.contentData, title: e.target.value });
        }}
        placeholder="Title"
        data-testid="input-embed-title"
      />
    </div>
  );
}

function CalloutBlockEditor({ block, onUpdate }: { block: CMSUnitBlock; onUpdate: (data: Record<string, any>) => void }) {
  const [calloutType, setCalloutType] = useState(block.contentData.calloutType || "info");
  const [title, setTitle] = useState(block.contentData.title || "");
  const [content, setContent] = useState(block.contentData.content || "");
  const [collapsible, setCollapsible] = useState(block.contentData.collapsible || false);
  
  const typeOptions = [
    { value: "info", label: "Info", icon: Info, color: "text-blue-500" },
    { value: "warning", label: "Warning", icon: AlertTriangle, color: "text-amber-500" },
    { value: "success", label: "Success", icon: CheckCircle2, color: "text-green-500" },
    { value: "error", label: "Error", icon: AlertCircle, color: "text-red-500" },
    { value: "tip", label: "Tip", icon: Lightbulb, color: "text-purple-500" },
  ];
  
  return (
    <div className="space-y-3">
      <div className="flex gap-3 items-end">
        <div className="flex-1 space-y-1">
          <label className="text-sm font-medium">Type</label>
          <div className="flex gap-2">
            {typeOptions.map(opt => {
              const Icon = opt.icon;
              return (
                <Button key={opt.value} variant={calloutType === opt.value ? "default" : "outline"} size="sm"
                  onClick={() => { setCalloutType(opt.value); onUpdate({ ...block.contentData, calloutType: opt.value }); }}
                  className="gap-1">
                  <Icon className={`h-4 w-4 ${calloutType !== opt.value ? opt.color : ""}`} />
                  {opt.label}
                </Button>
              );
            })}
          </div>
        </div>
        <div className="flex items-center gap-2 pb-1">
          <input type="checkbox" id={`collapsible-${block.blockId}`} checked={collapsible}
            onChange={(e) => { setCollapsible(e.target.checked); onUpdate({ ...block.contentData, collapsible: e.target.checked }); }}
            className="rounded border-input" />
          <label htmlFor={`collapsible-${block.blockId}`} className="text-sm whitespace-nowrap">Collapsible</label>
        </div>
      </div>
      <Input
        value={title}
        onChange={(e) => { setTitle(e.target.value); onUpdate({ ...block.contentData, title: e.target.value }); }}
        placeholder="Callout title (optional)"
      />
      <Textarea
        value={content}
        onChange={(e) => { setContent(e.target.value); onUpdate({ ...block.contentData, content: e.target.value }); }}
        placeholder="Callout content..."
        className="min-h-[80px]"
      />
    </div>
  );
}

function AudioBlockEditor({ block, onUpdate }: { block: CMSUnitBlock; onUpdate: (data: Record<string, any>) => void }) {
  const [url, setUrl] = useState(block.contentData.url || "");
  const [title, setTitle] = useState(block.contentData.title || "");
  const [description, setDescription] = useState(block.contentData.description || "");
  const [sourceType, setSourceType] = useState<"url" | "upload">(block.contentData.sourceType || "upload");
  const [transcriptUrl, setTranscriptUrl] = useState(block.contentData.transcriptUrl || "");
  
  const handleMediaSelect = (value: { url: string; assetId?: string; type: "url" | "asset" }) => {
    setUrl(value.url);
    onUpdate({ ...block.contentData, url: value.url, assetId: value.assetId, sourceType: "upload" });
  };
  
  return (
    <div className="space-y-3">
      <Tabs value={sourceType} onValueChange={(v) => setSourceType(v as "url" | "upload")}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="upload"><Upload className="h-4 w-4 mr-2" />Upload / Library</TabsTrigger>
          <TabsTrigger value="url"><Link2 className="h-4 w-4 mr-2" />External URL</TabsTrigger>
        </TabsList>
        <TabsContent value="upload" className="space-y-3">
          <MediaPicker
            value={url ? { url, type: block.contentData.assetId ? "asset" : "url" } : undefined}
            onChange={handleMediaSelect}
            accept={["audio"]}
            title="Select Audio"
            placeholder="Select or upload an audio file (MP3, WAV, OGG)"
          />
        </TabsContent>
        <TabsContent value="url" className="space-y-3">
          <Input
            value={url}
            onChange={(e) => { setUrl(e.target.value); onUpdate({ ...block.contentData, url: e.target.value, sourceType: "url" }); }}
            placeholder="Audio URL (https://example.com/audio.mp3)"
          />
        </TabsContent>
      </Tabs>
      
      {url && (
        <div className="rounded-lg border p-3 bg-muted/50">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-primary/10 rounded-lg"><Mic className="h-5 w-5 text-primary" /></div>
            <span className="text-sm font-medium truncate flex-1">{title || url.split("/").pop()}</span>
          </div>
          <audio src={url} controls className="w-full h-10" />
        </div>
      )}
      
      <Input value={title}
        onChange={(e) => { setTitle(e.target.value); onUpdate({ ...block.contentData, title: e.target.value }); }}
        placeholder="Audio title (for accessibility)" />
      <Input value={description}
        onChange={(e) => { setDescription(e.target.value); onUpdate({ ...block.contentData, description: e.target.value }); }}
        placeholder="Description (optional)" />
      <Input value={transcriptUrl}
        onChange={(e) => { setTranscriptUrl(e.target.value); onUpdate({ ...block.contentData, transcriptUrl: e.target.value }); }}
        placeholder="Transcript file URL (.vtt or .txt, optional)" />
    </div>
  );
}

function AccordionBlockEditor({ block, onUpdate }: { block: CMSUnitBlock; onUpdate: (data: Record<string, any>) => void }) {
  const [items, setItems] = useState<{ title: string; content: string }[]>(
    block.contentData.items || [{ title: "", content: "" }]
  );
  const [allowMultiple, setAllowMultiple] = useState(block.contentData.allowMultiple || false);
  
  const updateItems = (newItems: { title: string; content: string }[]) => {
    setItems(newItems);
    onUpdate({ ...block.contentData, items: newItems, allowMultiple });
  };
  
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium">Accordion Items</label>
        <div className="flex items-center gap-2">
          <input type="checkbox" id={`multi-${block.blockId}`} checked={allowMultiple}
            onChange={(e) => { setAllowMultiple(e.target.checked); onUpdate({ ...block.contentData, items, allowMultiple: e.target.checked }); }}
            className="rounded border-input" />
          <label htmlFor={`multi-${block.blockId}`} className="text-sm">Allow multiple open</label>
        </div>
      </div>
      
      {items.map((item, idx) => (
        <Card key={idx} className="border">
          <CardHeader className="py-2 px-3 flex flex-row items-center justify-between gap-2">
            <span className="text-sm font-medium text-muted-foreground">Item {idx + 1}</span>
            {items.length > 1 && (
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => updateItems(items.filter((_, i) => i !== idx))}>
                <Trash2 className="h-3 w-3" />
              </Button>
            )}
          </CardHeader>
          <CardContent className="py-2 px-3 space-y-2">
            <Input value={item.title}
              onChange={(e) => { const n = [...items]; n[idx] = { ...n[idx], title: e.target.value }; updateItems(n); }}
              placeholder="Section title" />
            <Textarea value={item.content}
              onChange={(e) => { const n = [...items]; n[idx] = { ...n[idx], content: e.target.value }; updateItems(n); }}
              placeholder="Section content (supports basic markdown)" className="min-h-[60px]" />
          </CardContent>
        </Card>
      ))}
      
      <Button variant="outline" size="sm" onClick={() => updateItems([...items, { title: "", content: "" }])}>
        <Plus className="h-3 w-3 mr-1" /> Add Item
      </Button>
    </div>
  );
}

function TabsBlockEditor({ block, onUpdate }: { block: CMSUnitBlock; onUpdate: (data: Record<string, any>) => void }) {
  const [tabs, setTabs] = useState<{ label: string; content: string }[]>(
    block.contentData.tabs || [{ label: "Tab 1", content: "" }, { label: "Tab 2", content: "" }]
  );
  
  const updateTabs = (newTabs: { label: string; content: string }[]) => {
    setTabs(newTabs);
    onUpdate({ ...block.contentData, tabs: newTabs });
  };
  
  return (
    <div className="space-y-3">
      <label className="text-sm font-medium">Tab Panels</label>
      {tabs.map((tab, idx) => (
        <Card key={idx} className="border">
          <CardHeader className="py-2 px-3 flex flex-row items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-1">
              <Badge variant="secondary" className="text-xs">Tab {idx + 1}</Badge>
              <Input value={tab.label}
                onChange={(e) => { const n = [...tabs]; n[idx] = { ...n[idx], label: e.target.value }; updateTabs(n); }}
                placeholder="Tab label" className="h-7 text-sm" />
            </div>
            {tabs.length > 2 && (
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => updateTabs(tabs.filter((_, i) => i !== idx))}>
                <Trash2 className="h-3 w-3" />
              </Button>
            )}
          </CardHeader>
          <CardContent className="py-2 px-3">
            <Textarea value={tab.content}
              onChange={(e) => { const n = [...tabs]; n[idx] = { ...n[idx], content: e.target.value }; updateTabs(n); }}
              placeholder="Tab content (supports basic markdown)" className="min-h-[80px]" />
          </CardContent>
        </Card>
      ))}
      
      <Button variant="outline" size="sm" onClick={() => updateTabs([...tabs, { label: `Tab ${tabs.length + 1}`, content: "" }])}>
        <Plus className="h-3 w-3 mr-1" /> Add Tab
      </Button>
    </div>
  );
}

function BlockEditor({ block, onUpdate }: { block: CMSUnitBlock; onUpdate: (data: Record<string, any>) => void }) {
  switch (block.blockType) {
    case "text":
      return <TextBlockEditor block={block} onUpdate={onUpdate} />;
    case "video":
      return <VideoBlockEditor block={block} onUpdate={onUpdate} />;
    case "image":
      return <ImageBlockEditor block={block} onUpdate={onUpdate} />;
    case "file":
      return <FileBlockEditor block={block} onUpdate={onUpdate} />;
    case "document":
      return <DocumentBlockEditor block={block} onUpdate={onUpdate} />;
    case "quiz":
      return <QuizBlockEditor block={block} onUpdate={onUpdate} />;
    case "code":
      return <CodeBlockEditor block={block} onUpdate={onUpdate} />;
    case "embed":
      return <EmbedBlockEditor block={block} onUpdate={onUpdate} />;
    case "callout":
      return <CalloutBlockEditor block={block} onUpdate={onUpdate} />;
    case "audio":
      return <AudioBlockEditor block={block} onUpdate={onUpdate} />;
    case "accordion":
      return <AccordionBlockEditor block={block} onUpdate={onUpdate} />;
    case "tabs":
      return <TabsBlockEditor block={block} onUpdate={onUpdate} />;
    case "scorm":
      return <ScormBlockEditor block={block} onUpdate={onUpdate} />;
    default:
      return <TextBlockEditor block={block} onUpdate={onUpdate} />;
  }
}

export default function CMSUnitEditor() {
  const [, params] = useRoute("/cms/units/:id/edit");
  const [, navigate] = useLocation();
  const unitId = params?.id;
  const { toast } = useToast();
  const [addBlockDialogOpen, setAddBlockDialogOpen] = useState(false);
  const [pendingChanges, setPendingChanges] = useState<Record<string, Record<string, any>>>({});
  const [settingsOpen, setSettingsOpen] = useState(true);
  const [unitSettings, setUnitSettings] = useState<{
    title: string;
    summary: string;
    unitType: string;
    difficulty: string;
    estimatedDurationMins: string;
  } | null>(null);

  const { data: unit, isLoading: unitLoading } = useQuery<CMSUnit>({
    queryKey: ["/api/cms/units", unitId],
    enabled: !!unitId,
  });

  const { data: blocks = [], isLoading: blocksLoading } = useQuery<CMSUnitBlock[]>({
    queryKey: ["/api/cms/units", unitId, "blocks"],
    enabled: !!unitId,
  });

  // Initialize settings when unit loads or changes
  useEffect(() => {
    if (unit) {
      setUnitSettings({
        title: unit.title || "",
        summary: unit.summary || "",
        unitType: unit.unitType || "article",
        difficulty: unit.difficulty || "beginner",
        estimatedDurationMins: unit.estimatedDurationMins?.toString() || "",
      });
    }
  }, [unitId, unit]);

  const updateUnitMutation = useMutation({
    mutationFn: async (data: { title?: string; summary?: string; unitType?: string; difficulty?: string; estimatedDurationMins?: number }) => {
      return apiRequest("PATCH", `/api/cms/units/${unitId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/units", unitId] });
      toast({ title: "Unit settings saved" });
    },
    onError: (error: Error) => {
      toast({ title: "Error saving settings", description: error.message, variant: "destructive" });
    },
  });

  const addBlockMutation = useMutation({
    mutationFn: async (blockType: string) => {
      const maxOrder = blocks.length > 0 ? Math.max(...blocks.map(b => b.orderIndex)) + 1 : 0;
      return apiRequest("POST", `/api/cms/units/${unitId}/blocks`, {
        blockType,
        orderIndex: maxOrder,
        contentData: {},
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/units", unitId, "blocks"] });
      setAddBlockDialogOpen(false);
      toast({ title: "Block added" });
    },
  });

  const updateBlockMutation = useMutation({
    mutationFn: async ({ blockId, contentData }: { blockId: string; contentData: Record<string, any> }) => {
      return apiRequest("PUT", `/api/cms/blocks/${blockId}`, { contentData });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/units", unitId, "blocks"] });
    },
  });

  const deleteBlockMutation = useMutation({
    mutationFn: async (blockId: string) => {
      return apiRequest("DELETE", `/api/cms/blocks/${blockId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/units", unitId, "blocks"] });
      toast({ title: "Block deleted" });
    },
  });

  const reorderBlockMutation = useMutation({
    mutationFn: async ({ blockId, newOrder }: { blockId: string; newOrder: number }) => {
      return apiRequest("PUT", `/api/cms/blocks/${blockId}`, { orderIndex: newOrder });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/units", unitId, "blocks"] });
    },
  });

  const handleBlockUpdate = (blockId: string, contentData: Record<string, any>) => {
    setPendingChanges(prev => ({ ...prev, [blockId]: contentData }));
  };

  const saveAllChanges = async () => {
    const promises = Object.entries(pendingChanges).map(([blockId, contentData]) =>
      updateBlockMutation.mutateAsync({ blockId, contentData })
    );
    await Promise.all(promises);
    setPendingChanges({});
    toast({ title: "Changes saved" });
  };

  const moveBlock = (blockId: string, direction: "up" | "down") => {
    const currentBlock = blocks.find(b => b.blockId === blockId);
    if (!currentBlock) return;
    
    const sortedBlocks = [...blocks].sort((a, b) => a.orderIndex - b.orderIndex);
    const currentIndex = sortedBlocks.findIndex(b => b.blockId === blockId);
    
    if (direction === "up" && currentIndex > 0) {
      const swapWith = sortedBlocks[currentIndex - 1];
      reorderBlockMutation.mutate({ blockId, newOrder: swapWith.orderIndex });
      reorderBlockMutation.mutate({ blockId: swapWith.blockId, newOrder: currentBlock.orderIndex });
    } else if (direction === "down" && currentIndex < sortedBlocks.length - 1) {
      const swapWith = sortedBlocks[currentIndex + 1];
      reorderBlockMutation.mutate({ blockId, newOrder: swapWith.orderIndex });
      reorderBlockMutation.mutate({ blockId: swapWith.blockId, newOrder: currentBlock.orderIndex });
    }
  };

  if (unitLoading || blocksLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!unit) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground">Unit not found</p>
        <Link href="/cms/units">
          <Button variant="outline" className="mt-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Units
          </Button>
        </Link>
      </div>
    );
  }

  const sortedBlocks = [...blocks].sort((a, b) => a.orderIndex - b.orderIndex);
  const hasChanges = Object.keys(pendingChanges).length > 0;

  return (
    <div className="flex flex-col h-full" data-testid="cms-unit-editor">
      <div className="flex-1 overflow-auto p-6 space-y-6">
      <div className="flex items-center gap-4">
        <Link href={`/cms/units/${unitId}`}>
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-semibold" data-testid="text-unit-title">
            Editing: {unit.title}
          </h1>
          <p className="text-muted-foreground">{unit.contentKey}</p>
        </div>
        <Badge variant="secondary">{unit.status}</Badge>
        <Button 
          onClick={saveAllChanges} 
          disabled={!hasChanges || updateBlockMutation.isPending}
          data-testid="button-save"
        >
          <Save className="h-4 w-4 mr-2" />
          Save Changes
        </Button>
      </div>

      {/* Unit Settings Panel */}
      <Collapsible open={settingsOpen} onOpenChange={setSettingsOpen}>
        <Card>
          <CollapsibleTrigger asChild>
            <CardHeader className="cursor-pointer hover-elevate">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  <CardTitle className="text-base">Unit Settings</CardTitle>
                </div>
                <ChevronRight className={`h-5 w-5 transition-transform ${settingsOpen ? "rotate-90" : ""}`} />
              </div>
            </CardHeader>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <CardContent className="space-y-4 pt-0">
              {unitSettings && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="title">Title</Label>
                      <Input
                        id="title"
                        value={unitSettings.title}
                        onChange={(e) => setUnitSettings({ ...unitSettings, title: e.target.value })}
                        placeholder="Unit title"
                        data-testid="input-settings-title"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="unitType">Unit Type</Label>
                      <Select
                        value={unitSettings.unitType}
                        onValueChange={(value) => setUnitSettings({ ...unitSettings, unitType: value })}
                      >
                        <SelectTrigger data-testid="select-settings-unit-type">
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="video">Video</SelectItem>
                          <SelectItem value="article">Article</SelectItem>
                          <SelectItem value="audio">Audio</SelectItem>
                          <SelectItem value="interactive">Interactive</SelectItem>
                          <SelectItem value="quiz">Quiz</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="difficulty">Difficulty</Label>
                      <Select
                        value={unitSettings.difficulty}
                        onValueChange={(value) => setUnitSettings({ ...unitSettings, difficulty: value })}
                      >
                        <SelectTrigger data-testid="select-settings-difficulty">
                          <SelectValue placeholder="Select difficulty" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="beginner">Beginner</SelectItem>
                          <SelectItem value="intermediate">Intermediate</SelectItem>
                          <SelectItem value="advanced">Advanced</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="duration">Estimated Duration (mins)</Label>
                      <Input
                        id="duration"
                        type="number"
                        value={unitSettings.estimatedDurationMins}
                        onChange={(e) => setUnitSettings({ ...unitSettings, estimatedDurationMins: e.target.value })}
                        placeholder="e.g., 15"
                        data-testid="input-settings-duration"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="summary">Summary</Label>
                    <Textarea
                      id="summary"
                      value={unitSettings.summary}
                      onChange={(e) => setUnitSettings({ ...unitSettings, summary: e.target.value })}
                      placeholder="Brief description of this unit..."
                      data-testid="input-settings-summary"
                    />
                  </div>
                  <div className="flex justify-end">
                    <Button
                      onClick={() => {
                        updateUnitMutation.mutate({
                          title: unitSettings.title,
                          summary: unitSettings.summary || undefined,
                          unitType: unitSettings.unitType,
                          difficulty: unitSettings.difficulty,
                          estimatedDurationMins: unitSettings.estimatedDurationMins ? parseInt(unitSettings.estimatedDurationMins) : undefined,
                        });
                      }}
                      disabled={updateUnitMutation.isPending}
                      data-testid="button-save-settings"
                    >
                      {updateUnitMutation.isPending ? "Saving..." : "Save Settings"}
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>

      <div className="space-y-4">
        {sortedBlocks.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground mb-4">No content blocks yet</p>
              <Dialog open={addBlockDialogOpen} onOpenChange={setAddBlockDialogOpen}>
                <DialogTrigger asChild>
                  <Button data-testid="button-add-first-block">
                    <Plus className="h-4 w-4 mr-2" />
                    Add First Block
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Content Block</DialogTitle>
                  </DialogHeader>
                  <div className="grid grid-cols-2 gap-3 py-4">
                    {blockTypes.map((type) => (
                      <Button
                        key={type.value}
                        variant="outline"
                        className="h-auto py-4 flex-col items-start gap-2"
                        onClick={() => addBlockMutation.mutate(type.value)}
                        disabled={addBlockMutation.isPending}
                        data-testid={`button-add-${type.value}-block`}
                      >
                        <div className="flex items-center gap-2">
                          <type.icon className="h-5 w-5" />
                          <span className="font-medium">{type.label}</span>
                        </div>
                        <span className="text-xs text-muted-foreground">{type.description}</span>
                      </Button>
                    ))}
                  </div>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>
        ) : (
          <>
            {sortedBlocks.map((block, index) => (
              <Card key={block.blockId} data-testid={`block-${block.blockId}`}>
                <CardHeader className="flex flex-row items-center justify-between gap-2 py-3">
                  <div className="flex items-center gap-3">
                    <GripVertical className="h-5 w-5 text-muted-foreground cursor-grab" />
                    <BlockTypeIcon blockType={block.blockType} />
                    <span className="font-medium capitalize">{block.blockType} Block</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => moveBlock(block.blockId, "up")}
                      disabled={index === 0}
                      data-testid={`button-move-up-${block.blockId}`}
                    >
                      <ChevronUp className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => moveBlock(block.blockId, "down")}
                      disabled={index === sortedBlocks.length - 1}
                      data-testid={`button-move-down-${block.blockId}`}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteBlockMutation.mutate(block.blockId)}
                      disabled={deleteBlockMutation.isPending}
                      data-testid={`button-delete-${block.blockId}`}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <BlockEditor 
                    block={{ ...block, contentData: pendingChanges[block.blockId] || block.contentData }}
                    onUpdate={(data) => handleBlockUpdate(block.blockId, data)} 
                  />
                </CardContent>
              </Card>
            ))}
            
            <Dialog open={addBlockDialogOpen} onOpenChange={setAddBlockDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="w-full" data-testid="button-add-block">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Block
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Content Block</DialogTitle>
                </DialogHeader>
                <div className="grid grid-cols-2 gap-3 py-4">
                  {blockTypes.map((type) => (
                    <Button
                      key={type.value}
                      variant="outline"
                      className="h-auto py-4 flex-col items-start gap-2"
                      onClick={() => addBlockMutation.mutate(type.value)}
                      disabled={addBlockMutation.isPending}
                      data-testid={`button-add-${type.value}-block`}
                    >
                      <div className="flex items-center gap-2">
                        <type.icon className="h-5 w-5" />
                        <span className="font-medium">{type.label}</span>
                      </div>
                      <span className="text-xs text-muted-foreground">{type.description}</span>
                    </Button>
                  ))}
                </div>
              </DialogContent>
            </Dialog>
          </>
        )}

        <div className="grid gap-6 md:grid-cols-2 mt-6">
          <SchedulePanel
            entityType="unit"
            entityId={unitId!}
            currentStatus={unit?.status || "draft"}
            scheduledPublishAt={unit?.scheduledPublishAt}
            scheduledUnpublishAt={unit?.scheduledUnpublishAt}
            onUpdate={() => queryClient.invalidateQueries({ queryKey: ["/api/cms/units", unitId] })}
          />
          <CommentsPanel
            entityType="unit"
            entityId={unitId!}
            title="Review Comments"
          />
        </div>
      </div>
      </div>
    </div>
  );
}
