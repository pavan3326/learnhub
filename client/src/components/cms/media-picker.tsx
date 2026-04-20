import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { ObjectUploader } from "@/components/ObjectUploader";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  ImageIcon,
  Video,
  FileText,
  Upload,
  Search,
  Check,
  Link as LinkIcon,
  FolderOpen,
  X,
} from "lucide-react";

type AssetCategory = "image" | "video" | "document" | "audio" | "scorm" | "other";

interface CMSAsset {
  assetId: string;
  name: string | null;
  originalFilename: string | null;
  fileName: string | null;
  fileType: string | null;
  url: string;
  sizeBytes: number | null;
  category: AssetCategory;
  altText: string | null;
  caption: string | null;
  thumbnailUrl: string | null;
  createdAt: string;
}

interface MediaPickerProps {
  value?: { url?: string; assetId?: string; type?: "url" | "asset" };
  onChange: (value: { url: string; assetId?: string; type: "url" | "asset"; fileName?: string; fileType?: string }) => void;
  accept?: AssetCategory[];
  placeholder?: string;
  title?: string;
  children?: React.ReactNode;
}

function getCategoryIcon(category: AssetCategory) {
  switch (category) {
    case "image":
      return ImageIcon;
    case "video":
      return Video;
    case "document":
      return FileText;
    default:
      return FileText;
  }
}

function getCategoryFromMime(mimeType: string): AssetCategory {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("application/pdf") || mimeType.startsWith("text/")) return "document";
  if (mimeType.startsWith("audio/")) return "audio";
  return "other";
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function MediaPicker({
  value,
  onChange,
  accept = ["image", "video", "document"],
  placeholder = "Select or upload media",
  title = "Select Media",
  children,
}: MediaPickerProps) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [urlInput, setUrlInput] = useState(value?.type === "url" ? value.url || "" : "");
  const [selectedAsset, setSelectedAsset] = useState<CMSAsset | null>(null);

  const { data: assets = [], isLoading } = useQuery<CMSAsset[]>({
    queryKey: ["/api/cms/assets"],
    enabled: open,
  });

  const filteredAssets = assets.filter((asset) => {
    if (!accept.includes(asset.category)) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        asset.name?.toLowerCase().includes(query) ||
        asset.originalFilename?.toLowerCase().includes(query)
      );
    }
    return true;
  });

  const handleSelectAsset = (asset: CMSAsset) => {
    setSelectedAsset(asset);
  };

  const handleConfirmAsset = () => {
    if (selectedAsset) {
      onChange({ 
        url: selectedAsset.url, 
        assetId: selectedAsset.assetId, 
        type: "asset",
        fileName: selectedAsset.originalFilename || selectedAsset.name || undefined,
        fileType: selectedAsset.fileType || undefined,
      });
      setOpen(false);
      setSelectedAsset(null);
    }
  };

  const handleConfirmUrl = () => {
    if (urlInput.trim()) {
      onChange({ url: urlInput.trim(), type: "url" });
      setOpen(false);
    }
  };

  // Store object paths by upload URL for later retrieval
  const objectPathMap = new Map<string, string>();

  const getUploadParameters = async (file: { name: string; type: string; size?: number | null }) => {
    const res = await fetch("/api/uploads/request-url", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: file.name,
        contentType: file.type,
        size: file.size || 0,
      }),
    });
    const data = await res.json();
    // Uppy AwsS3 plugin requires absolute URLs (uses new URL())
    let uploadURL = data.uploadURL as string;
    if (uploadURL.startsWith("/")) {
      uploadURL = `${window.location.origin}${uploadURL}`;
    }
    // Store the object path for later use (keyed by the upload URL without query params)
    const uploadUrlBase = uploadURL.split("?")[0];
    objectPathMap.set(uploadUrlBase, data.objectPath as string);
    return {
      method: "PUT" as const,
      url: uploadURL,
      headers: { "Content-Type": file.type },
    };
  };

  const handleUploadComplete = async (result: { successful?: Array<{ uploadURL?: string; size?: number; name?: string; type?: string; meta?: Record<string, unknown> }> }) => {
    const files = result.successful || [];
    for (const file of files) {
      if (file.uploadURL) {
        const storageUrlBase = file.uploadURL.split("?")[0];
        // Get the local object path that proxies through our server
        const objectPath = objectPathMap.get(storageUrlBase) || storageUrlBase;
        const fileType = (file.type as string) || (file.meta?.type as string) || "application/octet-stream";
        const fileSize = (file.size as number) || (file.meta?.size as number) || 0;
        const originalFileName = (file.name as string) || (file.meta?.name as string) || "Untitled";
        try {
          const newAsset = await apiRequest("POST", "/api/cms/assets", {
            url: objectPath,
            objectPath: objectPath,
            fileType,
            fileName: originalFileName,
            sizeBytes: fileSize,
            name: originalFileName,
            originalFilename: originalFileName,
            category: getCategoryFromMime(fileType),
            isPublic: false,
          }) as CMSAsset;
          queryClient.invalidateQueries({ queryKey: ["/api/cms/assets"] });
          onChange({ 
            url: objectPath, 
            assetId: newAsset.assetId, 
            type: "asset",
            fileName: originalFileName,
            fileType: fileType,
          });
          setOpen(false);
          toast({ title: "File uploaded successfully" });
        } catch (error) {
          toast({ title: "Failed to save asset", variant: "destructive" });
        }
      }
    }
  };

  const getAcceptMimeTypes = () => {
    const mimeMap: Record<AssetCategory, string[]> = {
      image: ["image/*"],
      video: ["video/*"],
      document: ["application/pdf", "text/*", "application/msword", "application/vnd.openxmlformats-officedocument.*"],
      audio: ["audio/*"],
      scorm: ["application/zip"],
      other: ["*/*"],
    };
    return accept.flatMap(cat => mimeMap[cat] || []);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children || (
          <Button variant="outline" className="w-full justify-start" data-testid="button-open-media-picker">
            <FolderOpen className="h-4 w-4 mr-2" />
            {value?.url ? (
              <span className="truncate">{value.url.split("/").pop() || placeholder}</span>
            ) : (
              placeholder
            )}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-3xl" aria-describedby="media-picker-description">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <p id="media-picker-description" className="text-sm text-muted-foreground">
            Choose from the media library, upload a new file, or enter an external URL.
          </p>
        </DialogHeader>
        
        <Tabs defaultValue="library" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="library" data-testid="tab-library">
              <FolderOpen className="h-4 w-4 mr-2" />
              Media Library
            </TabsTrigger>
            <TabsTrigger value="upload" data-testid="tab-upload">
              <Upload className="h-4 w-4 mr-2" />
              Upload New
            </TabsTrigger>
            <TabsTrigger value="url" data-testid="tab-url">
              <LinkIcon className="h-4 w-4 mr-2" />
              External URL
            </TabsTrigger>
          </TabsList>

          <TabsContent value="library" className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search media..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-search-media"
              />
            </div>

            <ScrollArea className="h-[300px] border rounded-md p-2">
              {isLoading ? (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  Loading media...
                </div>
              ) : filteredAssets.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                  <FolderOpen className="h-12 w-12 mb-2 opacity-50" />
                  <p>No media found</p>
                  <p className="text-sm">Upload files or use an external URL</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
                  {filteredAssets.map((asset) => {
                    const Icon = getCategoryIcon(asset.category);
                    const isSelected = selectedAsset?.assetId === asset.assetId;
                    return (
                      <Button
                        key={asset.assetId}
                        variant="ghost"
                        onClick={() => handleSelectAsset(asset)}
                        className={`relative h-auto flex-col items-stretch p-2 ${
                          isSelected ? "ring-2 ring-primary border-primary" : ""
                        }`}
                        data-testid={`button-asset-${asset.assetId}`}
                        aria-label={`Select ${asset.name || asset.originalFilename || 'asset'}`}
                      >
                        {asset.category === "image" && asset.url ? (
                          <div className="aspect-square rounded overflow-hidden bg-muted mb-2">
                            <img
                              src={asset.url}
                              alt={asset.altText || asset.name || ""}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : asset.category === "video" && asset.thumbnailUrl ? (
                          <div className="aspect-square rounded overflow-hidden bg-muted mb-2 relative">
                            <img
                              src={asset.thumbnailUrl}
                              alt={asset.name || ""}
                              className="w-full h-full object-cover"
                            />
                            <Video className="absolute inset-0 m-auto h-8 w-8 text-white drop-shadow-lg" />
                          </div>
                        ) : (
                          <div className="aspect-square rounded overflow-hidden bg-muted mb-2 flex items-center justify-center">
                            <Icon className="h-8 w-8 text-muted-foreground" />
                          </div>
                        )}
                        <p className="text-xs font-medium truncate text-left">{asset.name || asset.originalFilename}</p>
                        <p className="text-xs text-muted-foreground text-left">
                          {asset.sizeBytes ? formatFileSize(asset.sizeBytes) : ""}
                        </p>
                        {isSelected && (
                          <div className="absolute top-1 right-1 bg-primary text-primary-foreground rounded-full p-0.5">
                            <Check className="h-3 w-3" />
                          </div>
                        )}
                      </Button>
                    );
                  })}
                </div>
              )}
            </ScrollArea>

            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline" data-testid="button-cancel-library">Cancel</Button>
              </DialogClose>
              <Button
                onClick={handleConfirmAsset}
                disabled={!selectedAsset}
                data-testid="button-confirm-asset"
              >
                Select
              </Button>
            </DialogFooter>
          </TabsContent>

          <TabsContent value="upload" className="space-y-4">
            <div className="flex flex-col items-center justify-center border-2 border-dashed rounded-lg p-8">
              <Upload className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">Upload files from your computer</p>
              <ObjectUploader
                maxNumberOfFiles={1}
                maxFileSize={104857600}
                onGetUploadParameters={getUploadParameters}
                onComplete={handleUploadComplete as any}
              >
                <Upload className="h-4 w-4 mr-2" />
                Choose File
              </ObjectUploader>
              <p className="text-xs text-muted-foreground mt-4">
                Supported: {accept.map(a => a.charAt(0).toUpperCase() + a.slice(1)).join(", ")} files up to 100MB
              </p>
            </div>
          </TabsContent>

          <TabsContent value="url" className="space-y-4">
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">External URL</label>
                <Input
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://example.com/media/file.mp4"
                  data-testid="input-external-url"
                />
                <p className="text-xs text-muted-foreground mt-2">
                  Enter a direct URL to an image, video, or document file
                </p>
              </div>

              {accept.includes("video") && (
                <div className="p-4 bg-muted rounded-md">
                  <p className="text-sm font-medium mb-2">Supported Video Platforms</p>
                  <div className="flex gap-2">
                    <Badge variant="secondary">YouTube</Badge>
                    <Badge variant="secondary">Vimeo</Badge>
                    <Badge variant="secondary">Loom</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Paste a video URL and it will be automatically embedded
                  </p>
                </div>
              )}
            </div>

            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline" data-testid="button-cancel-url">Cancel</Button>
              </DialogClose>
              <Button
                onClick={handleConfirmUrl}
                disabled={!urlInput.trim()}
                data-testid="button-confirm-url"
              >
                Use URL
              </Button>
            </DialogFooter>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
