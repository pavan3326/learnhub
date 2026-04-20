import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { ObjectUploader } from "@/components/ObjectUploader";
import { useAuth } from "@/lib/auth-context";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  ImageIcon,
  Video,
  FileText,
  Package,
  Upload,
  Trash2,
  MoreVertical,
  Grid,
  List,
  Search,
  FolderPlus,
  Folder,
  FolderInput,
  ChevronRight,
  Eye,
  Download,
  Edit2,
  Pencil,
  X,
} from "lucide-react";

type AssetCategory = "image" | "video" | "document" | "scorm" | "other";

interface CMSAsset {
  assetId: string;
  tenantId: string | null;
  name: string | null;
  originalFilename: string | null;
  fileName: string | null;
  fileType: string | null;
  url: string;
  sizeBytes: number | null;
  category: AssetCategory;
  objectPath: string | null;
  altText: string | null;
  caption: string | null;
  thumbnailUrl: string | null;
  metadata: Record<string, unknown>;
  uploadedBy: string | null;
  folderId: string | null;
  tags: string[] | null;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string | null;
}

interface CMSAssetFolder {
  folderId: string;
  name: string;
  parentFolderId: string | null;
  path: string;
  createdBy: string | null;
  createdAt: string;
  assetCount?: number;
}

function getCategoryIcon(category: AssetCategory) {
  switch (category) {
    case "image":
      return ImageIcon;
    case "video":
      return Video;
    case "document":
      return FileText;
    case "scorm":
      return Package;
    default:
      return FileText;
  }
}

function getCategoryFromMime(mimeType: string): AssetCategory {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("application/pdf") || mimeType.startsWith("text/")) return "document";
  if (mimeType.includes("scorm") || mimeType.includes("zip")) return "scorm";
  return "other";
}

function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return "—";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const value = bytes / Math.pow(1024, i);
  return `${value < 10 ? value.toFixed(1) : Math.round(value)} ${units[i]}`;
}

export default function CMSMedia() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAsset, setSelectedAsset] = useState<CMSAsset | null>(null);
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [folderPath, setFolderPath] = useState<CMSAssetFolder[]>([]);
  const [showNewFolderDialog, setShowNewFolderDialog] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [renamingFolder, setRenamingFolder] = useState<CMSAssetFolder | null>(null);
  const [renameFolderName, setRenameFolderName] = useState("");
  const [deletingFolder, setDeletingFolder] = useState<CMSAssetFolder | null>(null);
  const [movingAsset, setMovingAsset] = useState<CMSAsset | null>(null);
  const [moveTargetFolderId, setMoveTargetFolderId] = useState<string>("__root__");
  const [renamingAsset, setRenamingAsset] = useState(false);
  const [renameAssetName, setRenameAssetName] = useState("");
  const [deletingAsset, setDeletingAsset] = useState<CMSAsset | null>(null);
  const [assetUsage, setAssetUsage] = useState<{ unitBlocks: any[]; products: any[]; badges: any[]; certifications: any[]; scormPackages: any[]; totalReferences: number } | null>(null);
  const [selectedAssetIds, setSelectedAssetIds] = useState<Set<string>>(new Set());
  const [bulkMoveOpen, setBulkMoveOpen] = useState(false);
  const [bulkMoveTargetFolderId, setBulkMoveTargetFolderId] = useState<string>("__root__");
  const [movingFolder, setMovingFolder] = useState<CMSAssetFolder | null>(null);
  const [moveFolderTargetId, setMoveFolderTargetId] = useState<string>("__root__");

  const { data: assets, isLoading: loadingAssets } = useQuery<CMSAsset[]>({
    queryKey: ["/api/cms/assets", categoryFilter, currentFolderId],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (categoryFilter !== "all") params.set("category", categoryFilter);
      if (currentFolderId) params.set("folderId", currentFolderId);
      const res = await fetch(`/api/cms/assets?${params.toString()}`);
      return res.json();
    },
  });

  const { data: folders } = useQuery<CMSAssetFolder[]>({
    queryKey: ["/api/cms/asset-folders", currentFolderId],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (currentFolderId) params.set("parentId", currentFolderId);
      const res = await fetch(`/api/cms/asset-folders?${params.toString()}`);
      return res.json();
    },
  });

  const createAssetMutation = useMutation({
    mutationFn: async (assetData: Partial<CMSAsset>) => {
      return apiRequest("POST", "/api/cms/assets", assetData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/assets"] });
      toast({ title: "Asset uploaded successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Upload failed", description: error.message, variant: "destructive" });
    },
  });

  const deleteAssetMutation = useMutation({
    mutationFn: async ({ assetId, force }: { assetId: string; force?: boolean }) => {
      const url = force ? `/api/cms/assets/${assetId}?force=true` : `/api/cms/assets/${assetId}`;
      const res = await fetch(url, { method: "DELETE", credentials: "include" });
      const data = await res.json();
      if (res.status === 409) {
        return { conflict: true, ...data };
      }
      if (!res.ok) throw new Error(data.error || "Delete failed");
      return { conflict: false };
    },
    onSuccess: (result, variables) => {
      if (result.conflict) {
        // Show usage warning — find asset in current data
        const asset = assets?.find(a => a.assetId === variables.assetId) || selectedAsset;
        if (asset) {
          setDeletingAsset(asset);
          setAssetUsage(result as any);
        }
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["/api/cms/assets"] });
      setSelectedAsset(null);
      setDeletingAsset(null);
      setAssetUsage(null);
      toast({ title: "Asset deleted successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Delete failed", description: error.message, variant: "destructive" });
    },
  });

  const createFolderMutation = useMutation({
    mutationFn: async (data: { name: string; path: string; parentFolderId?: string }) => {
      return apiRequest("POST", "/api/cms/asset-folders", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/asset-folders"] });
      setShowNewFolderDialog(false);
      setNewFolderName("");
      toast({ title: "Folder created successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to create folder", description: error.message, variant: "destructive" });
    },
  });

  const renameFolderMutation = useMutation({
    mutationFn: async ({ folderId, name }: { folderId: string; name: string }) => {
      return apiRequest("PATCH", `/api/cms/asset-folders/${folderId}`, { name });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/asset-folders"] });
      setRenamingFolder(null);
      setRenameFolderName("");
      toast({ title: "Folder renamed successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to rename folder", description: error.message, variant: "destructive" });
    },
  });

  const deleteFolderMutation = useMutation({
    mutationFn: async (folderId: string) => {
      return apiRequest("DELETE", `/api/cms/asset-folders/${folderId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/asset-folders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/cms/assets"] });
      setDeletingFolder(null);
      toast({ title: "Folder deleted", description: "Assets and subfolders moved to root." });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to delete folder", description: error.message, variant: "destructive" });
    },
  });

  const moveAssetMutation = useMutation({
    mutationFn: async ({ assetId, folderId }: { assetId: string; folderId: string | null }) => {
      return apiRequest("PATCH", `/api/cms/assets/${assetId}`, { folderId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/assets"] });
      setMovingAsset(null);
      setMoveTargetFolderId("__root__");
      toast({ title: "Asset moved successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to move asset", description: error.message, variant: "destructive" });
    },
  });

  const renameAssetMutation = useMutation({
    mutationFn: async ({ assetId, name }: { assetId: string; name: string }) => {
      return apiRequest("PATCH", `/api/cms/assets/${assetId}`, { name });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/assets"] });
      setRenamingAsset(false);
      if (selectedAsset) {
        setSelectedAsset({ ...selectedAsset, name: variables.name });
      }
      toast({ title: "Asset renamed successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to rename asset", description: error.message, variant: "destructive" });
    },
  });

  const moveFolderMutation = useMutation({
    mutationFn: async ({ folderId, parentFolderId }: { folderId: string; parentFolderId: string | null }) => {
      return apiRequest("PATCH", `/api/cms/asset-folders/${folderId}`, { parentFolderId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/asset-folders"] });
      setMovingFolder(null);
      setMoveFolderTargetId("__root__");
      toast({ title: "Folder moved successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to move folder", description: error.message, variant: "destructive" });
    },
  });

  // Fetch all folders for the move-to-folder picker
  const { data: allFolders } = useQuery<CMSAssetFolder[]>({
    queryKey: ["/api/cms/asset-folders/all"],
    queryFn: async () => {
      const res = await fetch("/api/cms/asset-folders/all");
      return res.json();
    },
    enabled: !!movingAsset || bulkMoveOpen || !!movingFolder,
  });

  const handleUploadComplete = async (result: { successful?: Array<{ uploadURL?: string; size?: number; name?: string; type?: string; meta?: Record<string, unknown> }> }) => {
    const files = result.successful || [];
    for (const file of files) {
      if (file.uploadURL) {
        let storageUrl = file.uploadURL.split("?")[0];
        // Normalize proxy upload URLs to object paths (handles both absolute and relative)
        const proxyIdx = storageUrl.indexOf("/api/local-upload/");
        if (proxyIdx !== -1) {
          const objectId = storageUrl.slice(proxyIdx + "/api/local-upload/".length);
          storageUrl = `/objects/uploads/${objectId}`;
        }
        const fileType = (file.type as string) || (file.meta?.type as string) || "application/octet-stream";
        const fileName = (file.name as string) || (file.meta?.name as string) || "Untitled";
        const fileSize = (file.size as number) || (file.meta?.size as number) || 0;
        await createAssetMutation.mutateAsync({
          url: storageUrl,
          fileType,
          fileName,
          sizeBytes: fileSize,
          name: fileName,
          originalFilename: fileName,
          category: getCategoryFromMime(fileType),
          folderId: currentFolderId,
          isPublic: false,
        });
      }
    }
  };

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
    return {
      method: "PUT" as const,
      url: uploadURL,
      headers: { "Content-Type": file.type },
    };
  };

  const navigateToFolder = (folder: CMSAssetFolder) => {
    setFolderPath([...folderPath, folder]);
    setCurrentFolderId(folder.folderId);
  };

  const navigateToRoot = () => {
    setFolderPath([]);
    setCurrentFolderId(null);
  };

  const navigateToBreadcrumb = (index: number) => {
    const newPath = folderPath.slice(0, index + 1);
    setFolderPath(newPath);
    setCurrentFolderId(newPath[newPath.length - 1]?.folderId || null);
  };

  const handleCreateFolder = () => {
    if (!newFolderName.trim()) return;
    const parentPath = folderPath.length > 0 ? folderPath[folderPath.length - 1].path : "/";
    const newPath = parentPath === "/" ? `/${newFolderName}` : `${parentPath}/${newFolderName}`;
    createFolderMutation.mutate({
      name: newFolderName.trim(),
      path: newPath,
      parentFolderId: currentFolderId || undefined,
    });
  };

  const filteredAssets = assets?.filter((asset) => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        asset.name?.toLowerCase().includes(query) ||
        asset.originalFilename?.toLowerCase().includes(query) ||
        asset.tags?.some((tag) => tag.toLowerCase().includes(query))
      );
    }
    return true;
  });

  const categories = [
    { value: "all", label: "All Assets" },
    { value: "image", label: "Images" },
    { value: "video", label: "Videos" },
    { value: "document", label: "Documents" },
    { value: "scorm", label: "SCORM Packages" },
  ];

  return (
    <div className="flex flex-col h-full" data-testid="cms-media-library">
      <div className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-page-title">Media Library</h1>
          <p className="text-muted-foreground">Manage your content assets and files</p>
        </div>
        <div className="flex items-center gap-2">
          <ObjectUploader
            maxNumberOfFiles={10}
            maxFileSize={104857600}
            onGetUploadParameters={getUploadParameters}
            onComplete={handleUploadComplete as any}
            buttonClassName="gap-2"
          >
            <Upload className="h-4 w-4" />
            Upload Files
          </ObjectUploader>
          <Button
            variant="outline"
            onClick={() => setShowNewFolderDialog(true)}
            data-testid="button-new-folder"
          >
            <FolderPlus className="h-4 w-4 mr-2" />
            New Folder
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <button
            onClick={navigateToRoot}
            className="hover:text-foreground transition-colors"
            data-testid="breadcrumb-root"
          >
            Media
          </button>
          {folderPath.map((folder, index) => (
            <span key={folder.folderId} className="flex items-center">
              <ChevronRight className="h-4 w-4" />
              <button
                onClick={() => navigateToBreadcrumb(index)}
                className="hover:text-foreground transition-colors"
                data-testid={`breadcrumb-${folder.folderId}`}
              >
                {folder.name}
              </button>
            </span>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search assets..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
            data-testid="input-search"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-full sm:w-[180px]" data-testid="select-category">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            {categories.map((cat) => (
              <SelectItem key={cat.value} value={cat.value}>
                {cat.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex items-center border rounded-md">
          <Button
            variant={viewMode === "grid" ? "secondary" : "ghost"}
            size="icon"
            onClick={() => setViewMode("grid")}
            data-testid="button-view-grid"
          >
            <Grid className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === "list" ? "secondary" : "ghost"}
            size="icon"
            onClick={() => setViewMode("list")}
            data-testid="button-view-list"
          >
            <List className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {selectedAssetIds.size > 0 && (
        <div className="flex items-center gap-3 px-4 py-2 bg-primary/10 border border-primary/20 rounded-lg">
          <span className="text-sm font-medium">{selectedAssetIds.size} selected</span>
          <Button size="sm" variant="outline" onClick={() => setBulkMoveOpen(true)}>
            <FolderInput className="h-4 w-4 mr-1" />
            Move Selected
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSelectedAssetIds(new Set())}>
            Clear Selection
          </Button>
        </div>
      )}

      {loadingAssets ? (
        <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {[...Array(12)].map((_, i) => (
            <Skeleton key={i} className="aspect-square rounded-lg" />
          ))}
        </div>
      ) : (
        <>
          {folders && folders.length > 0 && (
            <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {folders.map((folder) => (
                <Card
                  key={folder.folderId}
                  className="hover-elevate cursor-pointer group relative"
                  onClick={() => navigateToFolder(folder)}
                  data-testid={`folder-${folder.folderId}`}
                >
                  <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" size="icon" className="h-7 w-7">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation();
                          setRenamingFolder(folder);
                          setRenameFolderName(folder.name);
                        }}>
                          <Pencil className="h-4 w-4 mr-2" />
                          Rename
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation();
                          setMovingFolder(folder);
                          setMoveFolderTargetId(folder.parentFolderId || "__root__");
                        }}>
                          <FolderInput className="h-4 w-4 mr-2" />
                          Move to Folder
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeletingFolder(folder);
                          }}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <CardContent className="p-4 flex flex-col items-center justify-center aspect-square">
                    <Folder className="h-12 w-12 text-muted-foreground mb-2" />
                    <span className="text-sm font-medium text-center truncate w-full">
                      {folder.name}
                    </span>
                    {typeof folder.assetCount === "number" && (
                      <span className="text-xs text-muted-foreground mt-1">
                        {folder.assetCount} {folder.assetCount === 1 ? "item" : "items"}
                      </span>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {viewMode === "grid" ? (
            <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {filteredAssets?.map((asset) => {
                const IconComponent = getCategoryIcon(asset.category);
                return (
                  <Card
                    key={asset.assetId}
                    className={`hover-elevate cursor-pointer overflow-hidden group relative ${selectedAssetIds.has(asset.assetId) ? "ring-2 ring-primary" : ""}`}
                    onClick={() => setSelectedAsset(asset)}
                    data-testid={`asset-${asset.assetId}`}
                  >
                    <div className="absolute top-2 right-2 z-10" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-gray-300 accent-primary cursor-pointer"
                        checked={selectedAssetIds.has(asset.assetId)}
                        onChange={() => {
                          setSelectedAssetIds(prev => {
                            const next = new Set(prev);
                            if (next.has(asset.assetId)) next.delete(asset.assetId);
                            else next.add(asset.assetId);
                            return next;
                          });
                        }}
                      />
                    </div>
                    <div className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                          <Button variant="secondary" size="icon" className="h-7 w-7 shadow-sm">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start">
                          <DropdownMenuItem onClick={(e) => {
                            e.stopPropagation();
                            setSelectedAsset(asset);
                          }}>
                            <Eye className="h-4 w-4 mr-2" />
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => {
                            e.stopPropagation();
                            setMovingAsset(asset);
                            setMoveTargetFolderId(asset.folderId || "__root__");
                          }}>
                            <FolderInput className="h-4 w-4 mr-2" />
                            Move to Folder
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-destructive"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteAssetMutation.mutate({ assetId: asset.assetId });
                            }}
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <div className="aspect-square relative bg-muted flex items-center justify-center">
                      {asset.category === "image" ? (
                        <img
                          src={asset.thumbnailUrl || asset.url}
                          alt={asset.altText || asset.name || "Asset"}
                          className="object-cover w-full h-full"
                        />
                      ) : (
                        <IconComponent className="h-12 w-12 text-muted-foreground" />
                      )}
                      <Badge className="absolute bottom-2 right-2" variant="secondary">
                        {asset.category}
                      </Badge>
                    </div>
                    <CardContent className="p-3">
                      <p className="text-sm font-medium truncate">
                        {asset.name || asset.originalFilename || "Untitled"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatFileSize(asset.sizeBytes || 0)}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="border rounded-lg overflow-x-auto">
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="p-3 w-[40px]">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-gray-300 accent-primary cursor-pointer"
                        checked={filteredAssets?.length ? filteredAssets.every(a => selectedAssetIds.has(a.assetId)) : false}
                        onChange={() => {
                          if (filteredAssets?.every(a => selectedAssetIds.has(a.assetId))) {
                            setSelectedAssetIds(new Set());
                          } else {
                            setSelectedAssetIds(new Set(filteredAssets?.map(a => a.assetId) || []));
                          }
                        }}
                      />
                    </th>
                    <th className="text-left p-3 text-sm font-medium">Name</th>
                    <th className="text-left p-3 text-sm font-medium">Type</th>
                    <th className="text-left p-3 text-sm font-medium">Size</th>
                    <th className="text-left p-3 text-sm font-medium">Uploaded</th>
                    <th className="text-left p-3 text-sm font-medium w-[50px]"></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAssets?.map((asset) => {
                    const IconComponent = getCategoryIcon(asset.category);
                    return (
                      <tr
                        key={asset.assetId}
                        className={`border-t hover-elevate cursor-pointer ${selectedAssetIds.has(asset.assetId) ? "bg-primary/5" : ""}`}
                        onClick={() => setSelectedAsset(asset)}
                        data-testid={`asset-row-${asset.assetId}`}
                      >
                        <td className="p-3" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            className="h-4 w-4 rounded border-gray-300 accent-primary cursor-pointer"
                            checked={selectedAssetIds.has(asset.assetId)}
                            onChange={() => {
                              setSelectedAssetIds(prev => {
                                const next = new Set(prev);
                                if (next.has(asset.assetId)) next.delete(asset.assetId);
                                else next.add(asset.assetId);
                                return next;
                              });
                            }}
                          />
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded bg-muted flex items-center justify-center">
                              {asset.category === "image" ? (
                                <img
                                  src={asset.thumbnailUrl || asset.url}
                                  alt=""
                                  className="object-cover w-full h-full rounded"
                                />
                              ) : (
                                <IconComponent className="h-5 w-5 text-muted-foreground" />
                              )}
                            </div>
                            <span className="font-medium">
                              {asset.name || asset.originalFilename || "Untitled"}
                            </span>
                          </div>
                        </td>
                        <td className="p-3">
                          <Badge variant="outline">{asset.category}</Badge>
                        </td>
                        <td className="p-3 text-muted-foreground">
                          {formatFileSize(asset.sizeBytes || 0)}
                        </td>
                        <td className="p-3 text-muted-foreground">
                          {new Date(asset.createdAt).toLocaleDateString()}
                        </td>
                        <td className="p-3">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                              <Button variant="ghost" size="icon">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={(e) => {
                                e.stopPropagation();
                                setSelectedAsset(asset);
                              }}>
                                <Eye className="h-4 w-4 mr-2" />
                                View Details
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={(e) => {
                                e.stopPropagation();
                                setMovingAsset(asset);
                                setMoveTargetFolderId(asset.folderId || "__root__");
                              }}>
                                <FolderInput className="h-4 w-4 mr-2" />
                                Move to Folder
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteAssetMutation.mutate({ assetId: asset.assetId });
                                }}
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {filteredAssets?.length === 0 && (
            <div className="text-center py-12">
              <ImageIcon className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium">No assets found</h3>
              <p className="text-muted-foreground">
                {searchQuery ? "Try adjusting your search" : "Upload your first asset to get started"}
              </p>
            </div>
          )}
        </>
      )}

      <Dialog open={!!selectedAsset} onOpenChange={() => setSelectedAsset(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Asset Details</DialogTitle>
          </DialogHeader>
          {selectedAsset && (
            <div className="space-y-4">
              <div className="aspect-video bg-muted rounded-lg overflow-hidden flex items-center justify-center">
                {selectedAsset.category === "image" ? (
                  <img
                    src={selectedAsset.url}
                    alt={selectedAsset.altText || selectedAsset.name || "Asset"}
                    className="object-contain max-w-full max-h-full"
                  />
                ) : selectedAsset.category === "video" ? (
                  <video
                    src={selectedAsset.url}
                    controls
                    className="max-w-full max-h-full"
                  />
                ) : (
                  <div className="text-center">
                    {(() => {
                      const IconComponent = getCategoryIcon(selectedAsset.category);
                      return <IconComponent className="h-16 w-16 text-muted-foreground mb-2" />;
                    })()}
                    <p className="text-muted-foreground">{selectedAsset.fileType}</p>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Name</label>
                  {renamingAsset ? (
                    <div className="flex items-center gap-2 mt-1">
                      <Input
                        value={renameAssetName}
                        onChange={(e) => setRenameAssetName(e.target.value)}
                        className="h-8 text-sm"
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && renameAssetName.trim()) {
                            renameAssetMutation.mutate({ assetId: selectedAsset.assetId, name: renameAssetName.trim() });
                          } else if (e.key === "Escape") {
                            setRenamingAsset(false);
                          }
                        }}
                      />
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 px-2"
                        onClick={() => {
                          if (renameAssetName.trim()) {
                            renameAssetMutation.mutate({ assetId: selectedAsset.assetId, name: renameAssetName.trim() });
                          }
                        }}
                        disabled={renameAssetMutation.isPending}
                      >
                        Save
                      </Button>
                      <Button size="sm" variant="ghost" className="h-8 px-2" onClick={() => setRenamingAsset(false)}>
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <p className="text-muted-foreground">
                        {selectedAsset.name || selectedAsset.originalFilename || "Untitled"}
                      </p>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => {
                          setRenamingAsset(true);
                          setRenameAssetName(selectedAsset.name || selectedAsset.originalFilename || "");
                        }}
                      >
                        <Pencil className="h-3 w-3" />
                      </Button>
                    </div>
                  )}
                </div>
                <div>
                  <label className="text-sm font-medium">Category</label>
                  <p>
                    <Badge variant="outline">{selectedAsset.category}</Badge>
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium">Size</label>
                  <p className="text-muted-foreground">{formatFileSize(selectedAsset.sizeBytes || 0)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium">File Type</label>
                  <p className="text-muted-foreground">{selectedAsset.fileType}</p>
                </div>
                <div className="col-span-2">
                  <label className="text-sm font-medium">URL</label>
                  <div className="flex items-center gap-2">
                    <Input value={selectedAsset.url} readOnly className="font-mono text-xs" />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => {
                        navigator.clipboard.writeText(selectedAsset.url);
                        toast({ title: "URL copied to clipboard" });
                      }}
                      data-testid="button-copy-url"
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                {selectedAsset.altText && (
                  <div className="col-span-2">
                    <label className="text-sm font-medium">Alt Text</label>
                    <p className="text-muted-foreground">{selectedAsset.altText}</p>
                  </div>
                )}
                {selectedAsset.tags && selectedAsset.tags.length > 0 && (
                  <div className="col-span-2">
                    <label className="text-sm font-medium">Tags</label>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {selectedAsset.tags.map((tag) => (
                        <Badge key={tag} variant="secondary">{tag}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="flex justify-between pt-4">
                <div className="flex gap-2">
                  <Button
                    variant="destructive"
                    onClick={() => deleteAssetMutation.mutate({ assetId: selectedAsset.assetId })}
                    data-testid="button-delete-asset"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setMovingAsset(selectedAsset);
                      setMoveTargetFolderId(selectedAsset.folderId || "__root__");
                    }}
                    data-testid="button-move-asset"
                  >
                    <FolderInput className="h-4 w-4 mr-2" />
                    Move
                  </Button>
                </div>
                <a href={selectedAsset.url} download target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" data-testid="button-download">
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                </a>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={showNewFolderDialog} onOpenChange={setShowNewFolderDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Folder</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Folder Name</label>
              <Input
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Enter folder name..."
                data-testid="input-folder-name"
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleCreateFolder();
                }}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowNewFolderDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleCreateFolder}
                disabled={!newFolderName.trim() || createFolderMutation.isPending}
                data-testid="button-create-folder"
              >
                Create Folder
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Rename Folder Dialog */}
      <Dialog open={!!renamingFolder} onOpenChange={(v) => { if (!v) setRenamingFolder(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename Folder</DialogTitle>
            <DialogDescription>Enter a new name for "{renamingFolder?.name}"</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              value={renameFolderName}
              onChange={(e) => setRenameFolderName(e.target.value)}
              placeholder="Folder name..."
              autoFocus
              data-testid="input-rename-folder"
              onKeyDown={(e) => {
                if (e.key === "Enter" && renameFolderName.trim() && renamingFolder) {
                  renameFolderMutation.mutate({ folderId: renamingFolder.folderId, name: renameFolderName.trim() });
                }
              }}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRenamingFolder(null)}>Cancel</Button>
              <Button
                onClick={() => {
                  if (renamingFolder && renameFolderName.trim()) {
                    renameFolderMutation.mutate({ folderId: renamingFolder.folderId, name: renameFolderName.trim() });
                  }
                }}
                disabled={!renameFolderName.trim() || renameFolderMutation.isPending}
                data-testid="button-rename-folder-confirm"
              >
                Rename
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Folder Confirmation */}
      <AlertDialog open={!!deletingFolder} onOpenChange={(v) => { if (!v) setDeletingFolder(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete folder "{deletingFolder?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              This will delete the folder. Any assets and subfolders inside will be moved to the root level.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (deletingFolder) {
                  deleteFolderMutation.mutate(deletingFolder.folderId);
                }
              }}
              data-testid="button-delete-folder-confirm"
            >
              Delete Folder
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Move Asset to Folder Dialog */}
      <Dialog open={!!movingAsset} onOpenChange={(v) => { if (!v) { setMovingAsset(null); setMoveTargetFolderId("__root__"); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Move Asset</DialogTitle>
            <DialogDescription>
              Select a destination folder for "{movingAsset?.name || movingAsset?.originalFilename || "Untitled"}"
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Select value={moveTargetFolderId} onValueChange={setMoveTargetFolderId}>
              <SelectTrigger data-testid="select-move-folder">
                <SelectValue placeholder="Select folder..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__root__">
                  <span className="flex items-center gap-2">
                    <Folder className="h-4 w-4" />
                    Root (no folder)
                  </span>
                </SelectItem>
                {allFolders?.map((f) => (
                  <SelectItem key={f.folderId} value={f.folderId}>
                    <span className="flex items-center gap-2">
                      <Folder className="h-4 w-4" />
                      {f.path === "/" ? f.name : `${f.path.replace(/^\//, "")}/${f.name}`}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => { setMovingAsset(null); setMoveTargetFolderId("__root__"); }}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (movingAsset) {
                    moveAssetMutation.mutate({
                      assetId: movingAsset.assetId,
                      folderId: moveTargetFolderId === "__root__" ? null : moveTargetFolderId,
                    });
                  }
                }}
                disabled={moveAssetMutation.isPending}
                data-testid="button-move-asset-confirm"
              >
                <FolderInput className="h-4 w-4 mr-2" />
                Move Here
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Asset Usage Warning */}
      <AlertDialog open={!!deletingAsset && !!assetUsage} onOpenChange={(v) => { if (!v) { setDeletingAsset(null); setAssetUsage(null); } }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Asset is in use</AlertDialogTitle>
            <AlertDialogDescription>
              "{deletingAsset?.name || deletingAsset?.originalFilename}" is referenced by {assetUsage?.totalReferences} item(s). Deleting it will break these references:
            </AlertDialogDescription>
          </AlertDialogHeader>
          {assetUsage && (
            <div className="space-y-2 text-sm max-h-48 overflow-auto">
              {assetUsage.unitBlocks.length > 0 && (
                <div><span className="font-medium">Learning Unit Blocks:</span> {assetUsage.unitBlocks.length} block(s)</div>
              )}
              {assetUsage.products.length > 0 && (
                <div><span className="font-medium">Products:</span> {assetUsage.products.map((p: any) => p.title).join(", ")}</div>
              )}
              {assetUsage.badges.length > 0 && (
                <div><span className="font-medium">Badges:</span> {assetUsage.badges.map((b: any) => b.title).join(", ")}</div>
              )}
              {assetUsage.certifications.length > 0 && (
                <div><span className="font-medium">Certifications:</span> {assetUsage.certifications.map((c: any) => c.title).join(", ")}</div>
              )}
              {assetUsage.scormPackages.length > 0 && (
                <div><span className="font-medium">SCORM Packages:</span> {assetUsage.scormPackages.map((s: any) => s.title).join(", ")}</div>
              )}
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (deletingAsset) {
                  deleteAssetMutation.mutate({ assetId: deletingAsset.assetId, force: true });
                }
              }}
            >
              Delete Anyway
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Move Assets Dialog */}
      <Dialog open={bulkMoveOpen} onOpenChange={(v) => { if (!v) { setBulkMoveOpen(false); setBulkMoveTargetFolderId("__root__"); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Move {selectedAssetIds.size} Asset(s)</DialogTitle>
            <DialogDescription>Select a destination folder for the selected assets.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Select value={bulkMoveTargetFolderId} onValueChange={setBulkMoveTargetFolderId}>
              <SelectTrigger>
                <SelectValue placeholder="Select folder..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__root__">
                  <span className="flex items-center gap-2">
                    <Folder className="h-4 w-4" />
                    Root (no folder)
                  </span>
                </SelectItem>
                {allFolders?.map((f) => (
                  <SelectItem key={f.folderId} value={f.folderId}>
                    <span className="flex items-center gap-2">
                      <Folder className="h-4 w-4" />
                      {f.path === "/" ? f.name : `${f.path.replace(/^\//, "")}/${f.name}`}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => { setBulkMoveOpen(false); setBulkMoveTargetFolderId("__root__"); }}>
                Cancel
              </Button>
              <Button
                onClick={async () => {
                  const folderId = bulkMoveTargetFolderId === "__root__" ? null : bulkMoveTargetFolderId;
                  for (const assetId of selectedAssetIds) {
                    await moveAssetMutation.mutateAsync({ assetId, folderId });
                  }
                  setSelectedAssetIds(new Set());
                  setBulkMoveOpen(false);
                  setBulkMoveTargetFolderId("__root__");
                  queryClient.invalidateQueries({ queryKey: ["/api/cms/assets"] });
                  toast({ title: `${selectedAssetIds.size} asset(s) moved successfully` });
                }}
                disabled={moveAssetMutation.isPending}
              >
                <FolderInput className="h-4 w-4 mr-2" />
                Move All Here
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Move Folder Dialog */}
      <Dialog open={!!movingFolder} onOpenChange={(v) => { if (!v) { setMovingFolder(null); setMoveFolderTargetId("__root__"); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Move Folder</DialogTitle>
            <DialogDescription>
              Select a destination for "{movingFolder?.name}"
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Select value={moveFolderTargetId} onValueChange={setMoveFolderTargetId}>
              <SelectTrigger>
                <SelectValue placeholder="Select folder..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__root__">
                  <span className="flex items-center gap-2">
                    <Folder className="h-4 w-4" />
                    Root (no folder)
                  </span>
                </SelectItem>
                {allFolders?.filter(f => f.folderId !== movingFolder?.folderId).map((f) => (
                  <SelectItem key={f.folderId} value={f.folderId}>
                    <span className="flex items-center gap-2">
                      <Folder className="h-4 w-4" />
                      {f.path === "/" ? f.name : `${f.path.replace(/^\//, "")}/${f.name}`}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => { setMovingFolder(null); setMoveFolderTargetId("__root__"); }}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (movingFolder) {
                    moveFolderMutation.mutate({
                      folderId: movingFolder.folderId,
                      parentFolderId: moveFolderTargetId === "__root__" ? null : moveFolderTargetId,
                    });
                  }
                }}
                disabled={moveFolderMutation.isPending}
              >
                <FolderInput className="h-4 w-4 mr-2" />
                Move Here
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}
