import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link, useLocation } from "wouter";
import { useState } from "react";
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
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Heading1,
  Heading2,
  Heading3,
  Quote,
  Play,
} from "lucide-react";
import { CommentsPanel } from "@/components/cms/comments-panel";
import { SchedulePanel } from "@/components/cms/schedule-panel";

interface CMSUnit {
  unitId: string;
  contentKey: string;
  title: string;
  summary: string | null;
  unitType: string;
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
  { value: "quiz", label: "Quiz", icon: HelpCircle, description: "Interactive quiz question" },
  { value: "code", label: "Code", icon: Code, description: "Code snippet with syntax highlighting" },
  { value: "embed", label: "Embed", icon: LinkIcon, description: "External content embed" },
];

function BlockTypeIcon({ blockType }: { blockType: string }) {
  const type = blockTypes.find(t => t.value === blockType);
  if (!type) return <FileText className="h-5 w-5" />;
  const Icon = type.icon;
  return <Icon className="h-5 w-5" />;
}

function RichTextToolbar({ onFormat }: { onFormat: (format: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1 p-2 border-b bg-muted/30 rounded-t-md">
      <Button 
        type="button" 
        variant="ghost" 
        size="icon" 
        className="h-8 w-8"
        onClick={() => onFormat("bold")}
        title="Bold"
        data-testid="button-format-bold"
      >
        <Bold className="h-4 w-4" />
      </Button>
      <Button 
        type="button" 
        variant="ghost" 
        size="icon" 
        className="h-8 w-8"
        onClick={() => onFormat("italic")}
        title="Italic"
        data-testid="button-format-italic"
      >
        <Italic className="h-4 w-4" />
      </Button>
      <Button 
        type="button" 
        variant="ghost" 
        size="icon" 
        className="h-8 w-8"
        onClick={() => onFormat("underline")}
        title="Underline"
        data-testid="button-format-underline"
      >
        <Underline className="h-4 w-4" />
      </Button>
      <div className="w-px h-6 bg-border mx-1 self-center" />
      <Button 
        type="button" 
        variant="ghost" 
        size="icon" 
        className="h-8 w-8"
        onClick={() => onFormat("h1")}
        title="Heading 1"
        data-testid="button-format-h1"
      >
        <Heading1 className="h-4 w-4" />
      </Button>
      <Button 
        type="button" 
        variant="ghost" 
        size="icon" 
        className="h-8 w-8"
        onClick={() => onFormat("h2")}
        title="Heading 2"
        data-testid="button-format-h2"
      >
        <Heading2 className="h-4 w-4" />
      </Button>
      <Button 
        type="button" 
        variant="ghost" 
        size="icon" 
        className="h-8 w-8"
        onClick={() => onFormat("h3")}
        title="Heading 3"
        data-testid="button-format-h3"
      >
        <Heading3 className="h-4 w-4" />
      </Button>
      <div className="w-px h-6 bg-border mx-1 self-center" />
      <Button 
        type="button" 
        variant="ghost" 
        size="icon" 
        className="h-8 w-8"
        onClick={() => onFormat("ul")}
        title="Bullet List"
        data-testid="button-format-ul"
      >
        <List className="h-4 w-4" />
      </Button>
      <Button 
        type="button" 
        variant="ghost" 
        size="icon" 
        className="h-8 w-8"
        onClick={() => onFormat("ol")}
        title="Numbered List"
        data-testid="button-format-ol"
      >
        <ListOrdered className="h-4 w-4" />
      </Button>
      <Button 
        type="button" 
        variant="ghost" 
        size="icon" 
        className="h-8 w-8"
        onClick={() => onFormat("quote")}
        title="Blockquote"
        data-testid="button-format-quote"
      >
        <Quote className="h-4 w-4" />
      </Button>
    </div>
  );
}

function TextBlockEditor({ block, onUpdate }: { block: CMSUnitBlock; onUpdate: (data: Record<string, any>) => void }) {
  const [content, setContent] = useState(block.contentData.content || "");
  const [format, setFormat] = useState(block.contentData.format || "markdown");
  
  const handleFormat = (formatType: string) => {
    const textarea = document.querySelector(`[data-block-id="${block.blockId}"]`) as HTMLTextAreaElement;
    if (!textarea) return;
    
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = content.substring(start, end);
    
    let before = content.substring(0, start);
    let after = content.substring(end);
    let formatted = selected;
    
    switch (formatType) {
      case "bold":
        formatted = `**${selected || "bold text"}**`;
        break;
      case "italic":
        formatted = `*${selected || "italic text"}*`;
        break;
      case "underline":
        formatted = `__${selected || "underlined text"}__`;
        break;
      case "h1":
        formatted = `\n# ${selected || "Heading 1"}\n`;
        break;
      case "h2":
        formatted = `\n## ${selected || "Heading 2"}\n`;
        break;
      case "h3":
        formatted = `\n### ${selected || "Heading 3"}\n`;
        break;
      case "ul":
        formatted = selected ? selected.split("\n").map((line: string) => `- ${line}`).join("\n") : "- List item";
        break;
      case "ol":
        formatted = selected ? selected.split("\n").map((line: string, i: number) => `${i+1}. ${line}`).join("\n") : "1. List item";
        break;
      case "quote":
        formatted = selected ? selected.split("\n").map((line: string) => `> ${line}`).join("\n") : "> Blockquote";
        break;
    }
    
    const newContent = before + formatted + after;
    setContent(newContent);
    onUpdate({ content: newContent, format });
  };
  
  return (
    <div className="space-y-0 border rounded-md">
      <RichTextToolbar onFormat={handleFormat} />
      <Textarea
        value={content}
        onChange={(e) => {
          setContent(e.target.value);
          onUpdate({ content: e.target.value, format });
        }}
        placeholder="Enter text content using Markdown formatting..."
        className="min-h-[200px] border-0 rounded-t-none focus-visible:ring-0 focus-visible:ring-offset-0"
        data-testid="input-text-content"
        data-block-id={block.blockId}
      />
      <div className="flex items-center gap-2 p-2 border-t bg-muted/30 text-xs text-muted-foreground">
        <span>Format:</span>
        <Select value={format} onValueChange={(v) => { setFormat(v); onUpdate({ content, format: v }); }}>
          <SelectTrigger className="h-6 w-28 text-xs" data-testid="select-format">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="markdown">Markdown</SelectItem>
            <SelectItem value="html">HTML</SelectItem>
            <SelectItem value="plain">Plain Text</SelectItem>
          </SelectContent>
        </Select>
        <span className="ml-auto">Supports **bold**, *italic*, # headings, - lists</span>
      </div>
    </div>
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
  
  const videoInfo = getVideoEmbedUrl(url);
  
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Input
          value={url}
          onChange={(e) => {
            setUrl(e.target.value);
            onUpdate({ ...block.contentData, url: e.target.value });
          }}
          placeholder="Video URL (YouTube, Vimeo, Loom)"
          className="flex-1"
          data-testid="input-video-url"
        />
        {videoInfo && (
          <Button 
            type="button" 
            variant="outline" 
            size="sm"
            onClick={() => setShowPreview(!showPreview)}
            data-testid="button-toggle-preview"
          >
            <Play className="h-4 w-4 mr-1" />
            {showPreview ? "Hide" : "Preview"}
          </Button>
        )}
      </div>
      
      {videoInfo && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Badge variant="secondary" className="text-xs">{videoInfo.platform}</Badge>
          <span>Video detected and ready to embed</span>
        </div>
      )}
      
      {!videoInfo && url && (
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
      
      <Input
        value={title}
        onChange={(e) => {
          setTitle(e.target.value);
          onUpdate({ ...block.contentData, title: e.target.value });
        }}
        placeholder="Video title (for accessibility)"
        data-testid="input-video-title"
      />
    </div>
  );
}

function ImageBlockEditor({ block, onUpdate }: { block: CMSUnitBlock; onUpdate: (data: Record<string, any>) => void }) {
  const [url, setUrl] = useState(block.contentData.url || "");
  const [alt, setAlt] = useState(block.contentData.alt || "");
  const [caption, setCaption] = useState(block.contentData.caption || "");
  
  return (
    <div className="space-y-3">
      <Input
        value={url}
        onChange={(e) => {
          setUrl(e.target.value);
          onUpdate({ ...block.contentData, url: e.target.value });
        }}
        placeholder="Image URL"
        data-testid="input-image-url"
      />
      <Input
        value={alt}
        onChange={(e) => {
          setAlt(e.target.value);
          onUpdate({ ...block.contentData, alt: e.target.value });
        }}
        placeholder="Alt text"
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
  const [question, setQuestion] = useState(block.contentData.question || "");
  const [options, setOptions] = useState<string[]>(block.contentData.options || ["", "", "", ""]);
  const [correctIndex, setCorrectIndex] = useState<number>(block.contentData.correctIndex ?? 0);
  
  const handleOptionChange = (index: number, value: string) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
    onUpdate({ question, options: newOptions, correctIndex });
  };
  
  return (
    <div className="space-y-3">
      <Textarea
        value={question}
        onChange={(e) => {
          setQuestion(e.target.value);
          onUpdate({ ...block.contentData, question: e.target.value });
        }}
        placeholder="Enter quiz question..."
        data-testid="input-quiz-question"
      />
      <div className="space-y-2">
        <label className="text-sm font-medium">Options</label>
        {options.map((opt, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <input
              type="radio"
              name={`quiz-${block.blockId}`}
              checked={correctIndex === idx}
              onChange={() => {
                setCorrectIndex(idx);
                onUpdate({ question, options, correctIndex: idx });
              }}
              className="h-4 w-4"
            />
            <Input
              value={opt}
              onChange={(e) => handleOptionChange(idx, e.target.value)}
              placeholder={`Option ${idx + 1}`}
              className="flex-1"
              data-testid={`input-quiz-option-${idx}`}
            />
          </div>
        ))}
        <p className="text-xs text-muted-foreground">Select the radio button for the correct answer</p>
      </div>
    </div>
  );
}

function CodeBlockEditor({ block, onUpdate }: { block: CMSUnitBlock; onUpdate: (data: Record<string, any>) => void }) {
  const [code, setCode] = useState(block.contentData.code || "");
  const [language, setLanguage] = useState(block.contentData.language || "javascript");
  
  return (
    <div className="space-y-3">
      <Select value={language} onValueChange={(val) => {
        setLanguage(val);
        onUpdate({ ...block.contentData, language: val });
      }}>
        <SelectTrigger data-testid="select-code-language">
          <SelectValue placeholder="Select language" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="javascript">JavaScript</SelectItem>
          <SelectItem value="typescript">TypeScript</SelectItem>
          <SelectItem value="python">Python</SelectItem>
          <SelectItem value="html">HTML</SelectItem>
          <SelectItem value="css">CSS</SelectItem>
          <SelectItem value="sql">SQL</SelectItem>
          <SelectItem value="json">JSON</SelectItem>
        </SelectContent>
      </Select>
      <Textarea
        value={code}
        onChange={(e) => {
          setCode(e.target.value);
          onUpdate({ ...block.contentData, code: e.target.value });
        }}
        placeholder="Enter code..."
        className="min-h-[200px] font-mono text-sm"
        data-testid="input-code-content"
      />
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

function BlockEditor({ block, onUpdate }: { block: CMSUnitBlock; onUpdate: (data: Record<string, any>) => void }) {
  switch (block.blockType) {
    case "text":
      return <TextBlockEditor block={block} onUpdate={onUpdate} />;
    case "video":
      return <VideoBlockEditor block={block} onUpdate={onUpdate} />;
    case "image":
      return <ImageBlockEditor block={block} onUpdate={onUpdate} />;
    case "quiz":
      return <QuizBlockEditor block={block} onUpdate={onUpdate} />;
    case "code":
      return <CodeBlockEditor block={block} onUpdate={onUpdate} />;
    case "embed":
      return <EmbedBlockEditor block={block} onUpdate={onUpdate} />;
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

  const { data: unit, isLoading: unitLoading } = useQuery<CMSUnit>({
    queryKey: ["/api/cms/units", unitId],
    enabled: !!unitId,
  });

  const { data: blocks = [], isLoading: blocksLoading } = useQuery<CMSUnitBlock[]>({
    queryKey: ["/api/cms/units", unitId, "blocks"],
    enabled: !!unitId,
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
