import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  Plus,
  Trash2,
  GripVertical,
  Layers,
  Edit,
  Eye,
  ChevronUp,
  ChevronDown,
  Tag,
  Users,
  X,
  Route,
  Image as ImageIcon,
  ListChecks,
  ShieldCheck,
  HelpCircle,
  Sparkles,
  BookOpen,
  FileText,
} from "lucide-react";
import { StatusWorkflow, StatusBadge } from "@/components/cms/status-workflow";
import { CommentsPanel } from "@/components/cms/comments-panel";
import { SchedulePanel } from "@/components/cms/schedule-panel";
import { VersionHistoryPanel } from "@/components/cms/version-history-panel";
import { AutoDurationButton } from "@/components/cms/auto-duration-button";
import { WorkflowActions } from "@/components/workflow-actions";
import { MediaPicker } from "@/components/cms/media-picker";

interface CMSProduct {
  productId: string;
  productKey: string;
  title: string;
  description: string | null;
  category: string | null;
  thumbnailUrl: string | null;
  thumbnailAssetId: string | null;
  learningObjectives: string[];
  tags: string[];
  complianceCategory: string | null;
  validityDays: number | null;
  estimatedDurationMins: number | null;
  status: string;
  version: number;
  createdAt: string;
  updatedAt: string | null;
  scheduledPublishAt: string | null;
  scheduledUnpublishAt: string | null;
}

interface CMSFaq {
  faqId: string;
  question: string;
  answer: string;
}

interface CMSFeature {
  featureId: string;
  featureKey: string;
  title: string;
  description: string | null;
}

interface CMSModule {
  moduleId: string;
  moduleKey: string;
  title: string;
  description: string | null;
  status: string;
}

interface LinkedModule extends CMSModule {
  linkId: string;
  orderIndex: number;
  isRequired: boolean;
}

interface CMSTopic {
  topicId: string;
  topicKey: string;
  name: string;
  description: string | null;
}

interface CMSRolePersona {
  personaId: string;
  personaKey: string;
  name: string;
  description: string | null;
}

interface CMSPath {
  pathId: string;
  pathKey: string;
  title: string;
  description: string | null;
  status: string;
}

interface LinkedPath extends CMSPath {
  linkId: string;
  orderIndex: number;
}

export default function CMSProductDetail() {
  const [, params] = useRoute("/cms/products/:id");
  const productId = params?.id;
  const { toast } = useToast();
  const [showLinkDialog, setShowLinkDialog] = useState(false);
  const [selectedModuleId, setSelectedModuleId] = useState<string>("");
  const [showTopicDialog, setShowTopicDialog] = useState(false);
  const [selectedTopicId, setSelectedTopicId] = useState<string>("");
  const [showPersonaDialog, setShowPersonaDialog] = useState(false);
  const [selectedPersonaId, setSelectedPersonaId] = useState<string>("");
  const [showPathDialog, setShowPathDialog] = useState(false);
  const [selectedPathId, setSelectedPathId] = useState<string>("");
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showFaqDialog, setShowFaqDialog] = useState(false);
  const [selectedFaqId, setSelectedFaqId] = useState<string>("");
  const [showFeatureDialog, setShowFeatureDialog] = useState(false);
  const [selectedFeatureId, setSelectedFeatureId] = useState<string>("");
  const [newObjective, setNewObjective] = useState("");
  const [newTag, setNewTag] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    title: "",
    productKey: "",
    shortDescription: "",
    longDescription: "",
    difficulty: "beginner",
    estimatedDurationMins: "",
    complianceCategory: "",
    validityDays: "",
  });

  const { data: product, isLoading: loadingProduct } = useQuery<CMSProduct>({
    queryKey: ["/api/cms/products", productId],
    enabled: !!productId,
  });

  const { data: linkedModules, isLoading: loadingModules } = useQuery<LinkedModule[]>({
    queryKey: ["/api/cms/products", productId, "modules"],
    queryFn: async () => {
      const res = await fetch(`/api/cms/products/${productId}/modules`);
      return res.json();
    },
    enabled: !!productId,
  });

  const { data: allModules } = useQuery<CMSModule[]>({
    queryKey: ["/api/cms/modules"],
  });

  const { data: linkedTopics = [] } = useQuery<CMSTopic[]>({
    queryKey: ["/api/cms/products", productId, "topics"],
    enabled: !!productId,
  });

  const { data: allTopics = [] } = useQuery<CMSTopic[]>({
    queryKey: ["/api/cms/topics"],
  });

  const { data: linkedPersonas = [] } = useQuery<CMSRolePersona[]>({
    queryKey: ["/api/cms/products", productId, "personas"],
    enabled: !!productId,
  });

  const { data: allPersonas = [] } = useQuery<CMSRolePersona[]>({
    queryKey: ["/api/cms/personas"],
  });

  const { data: linkedPaths, isLoading: loadingPaths } = useQuery<LinkedPath[]>({
    queryKey: ["/api/cms/products", productId, "paths"],
    queryFn: async () => {
      const res = await fetch(`/api/cms/products/${productId}/paths`);
      return res.json();
    },
    enabled: !!productId,
  });

  const { data: allPaths } = useQuery<CMSPath[]>({
    queryKey: ["/api/cms/paths"],
  });

  // FAQs & Features queries for product link sections
  const { data: linkedFaqs = [] } = useQuery<CMSFaq[]>({
    queryKey: ["/api/cms/products", productId, "faqs"],
    queryFn: async () => {
      const res = await fetch(`/api/cms/products/${productId}/faqs`);
      return res.json();
    },
    enabled: !!productId,
  });

  const { data: allFaqs = [] } = useQuery<CMSFaq[]>({
    queryKey: ["/api/cms/faqs"],
  });

  const { data: linkedFeatures = [] } = useQuery<CMSFeature[]>({
    queryKey: ["/api/cms/products", productId, "features"],
    queryFn: async () => {
      const res = await fetch(`/api/cms/products/${productId}/features`);
      return res.json();
    },
    enabled: !!productId,
  });

  const { data: allFeatures = [] } = useQuery<CMSFeature[]>({
    queryKey: ["/api/cms/features"],
  });

  const linkModuleMutation = useMutation({
    mutationFn: async (moduleId: string) => {
      const orderIndex = (linkedModules?.length || 0);
      return apiRequest("POST", `/api/cms/products/${productId}/modules`, {
        moduleId,
        orderIndex,
        isRequired: true,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products", productId, "modules"] });
      setShowLinkDialog(false);
      setSelectedModuleId("");
      toast({ title: "Module linked successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to link module", description: error.message, variant: "destructive" });
    },
  });

  const unlinkModuleMutation = useMutation({
    mutationFn: async (moduleId: string) => {
      return apiRequest("DELETE", `/api/cms/products/${productId}/modules/${moduleId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products", productId, "modules"] });
      toast({ title: "Module unlinked successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to unlink module", description: error.message, variant: "destructive" });
    },
  });

  const linkTopicMutation = useMutation({
    mutationFn: async (topicId: string) => {
      return apiRequest("POST", `/api/cms/products/${productId}/topics`, { topicId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products", productId, "topics"] });
      setShowTopicDialog(false);
      setSelectedTopicId("");
      toast({ title: "Topic added" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to add topic", description: error.message, variant: "destructive" });
    },
  });

  const unlinkTopicMutation = useMutation({
    mutationFn: async (topicId: string) => {
      return apiRequest("DELETE", `/api/cms/products/${productId}/topics/${topicId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products", productId, "topics"] });
      toast({ title: "Topic removed" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to remove topic", description: error.message, variant: "destructive" });
    },
  });

  const linkPersonaMutation = useMutation({
    mutationFn: async (personaId: string) => {
      return apiRequest("POST", `/api/cms/products/${productId}/personas`, { personaId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products", productId, "personas"] });
      setShowPersonaDialog(false);
      setSelectedPersonaId("");
      toast({ title: "Target audience added" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to add target audience", description: error.message, variant: "destructive" });
    },
  });

  const unlinkPersonaMutation = useMutation({
    mutationFn: async (personaId: string) => {
      return apiRequest("DELETE", `/api/cms/products/${productId}/personas/${personaId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products", productId, "personas"] });
      toast({ title: "Target audience removed" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to remove target audience", description: error.message, variant: "destructive" });
    },
  });

  const linkPathMutation = useMutation({
    mutationFn: async (pathId: string) => {
      const orderIndex = (linkedPaths?.length || 0);
      return apiRequest("POST", `/api/cms/products/${productId}/paths`, {
        pathId,
        orderIndex,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products", productId, "paths"] });
      setShowPathDialog(false);
      setSelectedPathId("");
      toast({ title: "Path linked successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to link path", description: error.message, variant: "destructive" });
    },
  });

  const unlinkPathMutation = useMutation({
    mutationFn: async (pathId: string) => {
      return apiRequest("DELETE", `/api/cms/products/${productId}/paths/${pathId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products", productId, "paths"] });
      toast({ title: "Path unlinked successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to unlink path", description: error.message, variant: "destructive" });
    },
  });

  const reorderPathsMutation = useMutation({
    mutationFn: async (pathIds: string[]) => {
      return apiRequest("PUT", `/api/cms/products/${productId}/paths/reorder`, { pathIds });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products", productId, "paths"] });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to reorder", description: error.message, variant: "destructive" });
    },
  });

  const reorderModulesMutation = useMutation({
    mutationFn: async (moduleIds: string[]) => {
      return apiRequest("PUT", `/api/cms/products/${productId}/modules/reorder`, { moduleIds });
    },
    onMutate: async (moduleIds: string[]) => {
      await queryClient.cancelQueries({ queryKey: ["/api/cms/products", productId, "modules"] });
      const previous = queryClient.getQueryData<LinkedModule[]>(["/api/cms/products", productId, "modules"]);
      if (previous) {
        const updated = moduleIds.map((id, idx) => {
          const mod = previous.find(m => m.moduleId === id)!;
          return { ...mod, orderIndex: idx };
        });
        queryClient.setQueryData(["/api/cms/products", productId, "modules"], updated);
      }
      return { previous };
    },
    onError: (error: Error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["/api/cms/products", productId, "modules"], context.previous);
      }
      toast({ title: "Failed to reorder", description: error.message, variant: "destructive" });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products", productId, "modules"] });
    },
  });

  const linkFaqMutation = useMutation({
    mutationFn: async (faqId: string) => {
      return apiRequest("POST", `/api/cms/products/${productId}/faqs`, { faqId, orderIndex: linkedFaqs.length });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products", productId, "faqs"] });
      setShowFaqDialog(false);
      setSelectedFaqId("");
      toast({ title: "FAQ linked" });
    },
  });

  const unlinkFaqMutation = useMutation({
    mutationFn: async (faqId: string) => {
      return apiRequest("DELETE", `/api/cms/products/${productId}/faqs/${faqId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products", productId, "faqs"] });
      toast({ title: "FAQ removed" });
    },
  });

  const linkFeatureMutation = useMutation({
    mutationFn: async (featureId: string) => {
      return apiRequest("POST", `/api/cms/products/${productId}/features`, { featureId, orderIndex: linkedFeatures.length });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products", productId, "features"] });
      setShowFeatureDialog(false);
      setSelectedFeatureId("");
      toast({ title: "Feature linked" });
    },
  });

  const unlinkFeatureMutation = useMutation({
    mutationFn: async (featureId: string) => {
      return apiRequest("DELETE", `/api/cms/products/${productId}/features/${featureId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products", productId, "features"] });
      toast({ title: "Feature removed" });
    },
  });

  const updateProductMutation = useMutation({
    mutationFn: async (data: typeof editForm) => {
      return apiRequest("PUT", `/api/cms/products/${productId}`, {
        title: data.title,
        productKey: data.productKey,
        shortDescription: data.shortDescription || null,
        longDescription: data.longDescription || null,
        difficulty: data.difficulty,
        estimatedDurationMins: data.estimatedDurationMins ? parseInt(data.estimatedDurationMins) : null,
        complianceCategory: data.complianceCategory || null,
        validityDays: data.validityDays ? parseInt(data.validityDays) : null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products", productId] });
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products"] });
      setShowEditDialog(false);
      toast({ title: "Product updated successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to update product", description: error.message, variant: "destructive" });
    },
  });

  const openEditDialog = () => {
    if (product) {
      setEditForm({
        title: product.title || "",
        productKey: product.productKey || "",
        shortDescription: (product as any).shortDescription || "",
        longDescription: (product as any).longDescription || "",
        difficulty: (product as any).difficulty || "beginner",
        estimatedDurationMins: (product as any).estimatedDurationMins?.toString() || "",
        complianceCategory: (product as any).complianceCategory || "",
        validityDays: (product as any).validityDays?.toString() || "",
      });
      setShowEditDialog(true);
    }
  };

  const addObjective = () => {
    if (!newObjective.trim() || !product) return;
    const objectives = [...(product.learningObjectives || []), newObjective.trim()];
    apiRequest("PUT", `/api/cms/products/${productId}`, { learningObjectives: objectives }).then(() => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products", productId] });
      setNewObjective("");
      toast({ title: "Objective added" });
    });
  };

  const removeObjective = (index: number) => {
    if (!product) return;
    const objectives = [...(product.learningObjectives || [])];
    objectives.splice(index, 1);
    apiRequest("PUT", `/api/cms/products/${productId}`, { learningObjectives: objectives }).then(() => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products", productId] });
      toast({ title: "Objective removed" });
    });
  };

  const addTag = () => {
    if (!newTag.trim() || !product) return;
    const tags = [...(product.tags || []), newTag.trim()];
    apiRequest("PUT", `/api/cms/products/${productId}`, { tags }).then(() => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products", productId] });
      setNewTag("");
      toast({ title: "Tag added" });
    });
  };

  const removeTag = (index: number) => {
    if (!product) return;
    const tags = [...(product.tags || [])];
    tags.splice(index, 1);
    apiRequest("PUT", `/api/cms/products/${productId}`, { tags }).then(() => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products", productId] });
      toast({ title: "Tag removed" });
    });
  };

  const handleThumbnailChange = (value: { url: string; assetId?: string }) => {
    apiRequest("PUT", `/api/cms/products/${productId}`, { thumbnailAssetId: value.assetId || null }).then(() => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products", productId] });
      toast({ title: "Thumbnail updated" });
    });
  };

  const moveModule = (index: number, direction: "up" | "down") => {
    if (!linkedModules) return;
    const sorted = [...linkedModules].sort((a, b) => a.orderIndex - b.orderIndex);
    const newIndex = direction === "up" ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= sorted.length) return;
    
    const newOrder = [...sorted];
    [newOrder[index], newOrder[newIndex]] = [newOrder[newIndex], newOrder[index]];
    reorderModulesMutation.mutate(newOrder.map(m => m.moduleId));
  };

  const movePath = (index: number, direction: "up" | "down") => {
    if (!linkedPaths) return;
    const newIndex = direction === "up" ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= linkedPaths.length) return;
    
    const newOrder = [...linkedPaths];
    [newOrder[index], newOrder[newIndex]] = [newOrder[newIndex], newOrder[index]];
    reorderPathsMutation.mutate(newOrder.map(p => p.pathId));
  };

  const availableModules = allModules?.filter(
    m => !linkedModules?.some(lm => lm.moduleId === m.moduleId)
  );

  const availablePaths = allPaths?.filter(
    p => !linkedPaths?.some(lp => lp.pathId === p.pathId)
  );

  const availableTopics = allTopics.filter(
    t => !linkedTopics.some(lt => lt.topicId === t.topicId)
  );

  const availablePersonas = allPersonas.filter(
    p => !linkedPersonas.some(lp => lp.personaId === p.personaId)
  );

  const availableFaqs = allFaqs.filter(
    f => !linkedFaqs.some(lf => lf.faqId === f.faqId)
  );

  const availableFeatures = allFeatures.filter(
    f => !linkedFeatures.some(lf => lf.featureId === f.featureId)
  );

  if (loadingProduct) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground">Product not found</p>
        <Link href="/cms/products">
          <Button variant="outline" className="mt-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Products
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full" data-testid="cms-product-detail">
      <div className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
      <div className="flex items-center flex-wrap gap-4">
        <Link href="/cms/products">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold" data-testid="text-product-title">{product.title}</h1>
            <StatusWorkflow 
              entityType="products" 
              entityId={productId!} 
              currentStatus={product.status}
              queryKey={["/api/cms/products", productId]}
            />
          </div>
          <p className="text-muted-foreground">{product.productKey}</p>
        </div>
        <Button
          variant={isEditing ? "default" : "outline"}
          data-testid="button-toggle-edit"
          onClick={() => setIsEditing(!isEditing)}
        >
          {isEditing ? (
            <><Eye className="h-4 w-4 mr-2" />Done Editing</>
          ) : (
            <><Edit className="h-4 w-4 mr-2" />Edit Product</>
          )}
        </Button>
        {isEditing && (
          <Button variant="outline" data-testid="button-edit-details" onClick={openEditDialog}>
            <Edit className="h-4 w-4 mr-2" />
            Edit Details
          </Button>
        )}
        <Button variant="outline" data-testid="button-preview" onClick={() => window.open(`/learn/product/${productId}`, '_blank')}>
          <Eye className="h-4 w-4 mr-2" />
          Preview
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Product Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {product.description && (
            <div>
              <label className="text-sm font-medium">Description</label>
              <p className="text-muted-foreground">{product.description}</p>
            </div>
          )}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="text-sm font-medium">Category</label>
              <p className="text-muted-foreground">{product.category || "Not set"}</p>
            </div>
            <div>
              <div className="flex items-center gap-1">
                <label className="text-sm font-medium">Est. Duration</label>
                <AutoDurationButton
                  entityType="product"
                  entityId={product.productId}
                  currentDuration={product.estimatedDurationMins}
                  queryKey={["/api/cms/products", productId!]}
                />
              </div>
              <p className="text-muted-foreground">
                {product.estimatedDurationMins ? `${product.estimatedDurationMins} min` : "Not set"}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium">Version</label>
              <p className="text-muted-foreground">{product.version}</p>
            </div>
            <div>
              <label className="text-sm font-medium">Created</label>
              <p className="text-muted-foreground">{new Date(product.createdAt).toLocaleDateString()}</p>
            </div>
            <div>
              <label className="text-sm font-medium">Updated</label>
              <p className="text-muted-foreground">
                {product.updatedAt ? new Date(product.updatedAt).toLocaleDateString() : "Never"}
              </p>
            </div>
            {product.complianceCategory && (
              <div>
                <label className="text-sm font-medium flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3" /> Compliance
                </label>
                <p className="text-muted-foreground">{product.complianceCategory}</p>
              </div>
            )}
            {product.validityDays && (
              <div>
                <label className="text-sm font-medium">Validity</label>
                <p className="text-muted-foreground">{product.validityDays} days</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Thumbnail */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ImageIcon className="h-4 w-4" />
            Thumbnail
          </CardTitle>
        </CardHeader>
        <CardContent>
          {product.thumbnailUrl ? (
            <div className="flex items-center gap-4">
              <img src={product.thumbnailUrl} alt="Thumbnail" loading="lazy" className="h-24 w-40 object-cover rounded-lg border" />
              {isEditing && (
                <MediaPicker
                  value={product.thumbnailAssetId ? { assetId: product.thumbnailAssetId, type: "asset" } : undefined}
                  onChange={handleThumbnailChange}
                  accept={["image"]}
                  placeholder="Change thumbnail"
                />
              )}
            </div>
          ) : isEditing ? (
            <MediaPicker
              value={undefined}
              onChange={handleThumbnailChange}
              accept={["image"]}
              placeholder="Upload product thumbnail"
            />
          ) : (
            <p className="text-sm text-muted-foreground">No thumbnail set</p>
          )}
        </CardContent>
      </Card>

      {/* Learning Objectives */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ListChecks className="h-4 w-4" />
            Learning Objectives ({(product.learningObjectives || []).length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {(product.learningObjectives || []).length > 0 && (
            <ul className="space-y-2">
              {product.learningObjectives.map((obj, i) => (
                <li key={i} className="flex items-center gap-2 text-sm">
                  <span className="flex-1">{obj}</span>
                  {isEditing && (
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeObjective(i)}>
                      <X className="h-3 w-3" />
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {isEditing && (
            <div className="flex gap-2">
              <Input
                value={newObjective}
                onChange={(e) => setNewObjective(e.target.value)}
                placeholder="Add a learning objective..."
                onKeyDown={(e) => e.key === "Enter" && addObjective()}
              />
              <Button size="sm" onClick={addObjective} disabled={!newObjective.trim()}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tags */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Tag className="h-4 w-4" />
            Tags ({(product.tags || []).length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {(product.tags || []).length > 0 && (
            <div className="flex flex-wrap gap-2">
              {product.tags.map((tag, i) => (
                <div key={i} className="flex items-center gap-1">
                  <Badge variant="outline">{tag}</Badge>
                  {isEditing && (
                    <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => removeTag(i)}>
                      <X className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
          {isEditing && (
            <div className="flex gap-2">
              <Input
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                placeholder="Add a tag..."
                onKeyDown={(e) => e.key === "Enter" && addTag()}
              />
              <Button size="sm" onClick={addTag} disabled={!newTag.trim()}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Layers className="h-5 w-5" />
              Linked Modules
            </CardTitle>
            <CardDescription>
              Modules included in this product. Drag to reorder.
            </CardDescription>
          </div>
          {isEditing && (
            <Button onClick={() => setShowLinkDialog(true)} data-testid="button-link-module">
              <Plus className="h-4 w-4 mr-2" />
              Link Module
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {loadingModules ? (
            <div className="space-y-2">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-16" />
              ))}
            </div>
          ) : linkedModules && linkedModules.length > 0 ? (
            <div className="space-y-2">
              {[...linkedModules].sort((a, b) => a.orderIndex - b.orderIndex).map((module, index) => (
                <div
                  key={module.linkId}
                  className="flex items-center gap-3 p-3 border rounded-lg hover-elevate"
                  data-testid={`linked-module-${module.moduleId}`}
                >
                  <div className="flex flex-col gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      disabled={index === 0 || reorderModulesMutation.isPending}
                      onClick={() => moveModule(index, "up")}
                      data-testid={`button-move-up-${module.moduleId}`}
                    >
                      <ChevronUp className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      disabled={index === linkedModules.length - 1 || reorderModulesMutation.isPending}
                      onClick={() => moveModule(index, "down")}
                      data-testid={`button-move-down-${module.moduleId}`}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="flex items-center justify-center h-6 w-6 rounded-full bg-muted text-xs font-bold text-muted-foreground shrink-0">
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <div className="font-medium">{module.title}</div>
                    <div className="text-sm text-muted-foreground">{module.moduleKey}</div>
                  </div>
                  <StatusBadge status={module.status} />
                  {module.isRequired && (
                    <Badge variant="outline">Required</Badge>
                  )}
                  <Link href={`/cms/modules/${module.moduleId}`}>
                    <Button variant="ghost" size="icon" data-testid={`button-view-${module.moduleId}`}>
                      <Eye className="h-4 w-4" />
                    </Button>
                  </Link>
                  {isEditing && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => unlinkModuleMutation.mutate(module.moduleId)}
                      data-testid={`button-unlink-${module.moduleId}`}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Layers className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No modules linked yet</p>
              <p className="text-sm">Link modules to build your product structure</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Route className="h-5 w-5" />
              Linked Paths
            </CardTitle>
            <CardDescription>
              Learning paths included in this product. Drag to reorder.
            </CardDescription>
          </div>
          {isEditing && (
            <Button onClick={() => setShowPathDialog(true)} data-testid="button-link-path">
              <Plus className="h-4 w-4 mr-2" />
              Link Path
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {loadingPaths ? (
            <div className="space-y-2">
              {[...Array(2)].map((_, i) => (
                <Skeleton key={i} className="h-16" />
              ))}
            </div>
          ) : linkedPaths && linkedPaths.length > 0 ? (
            <div className="space-y-2">
              {linkedPaths.sort((a, b) => a.orderIndex - b.orderIndex).map((path, index) => (
                <div
                  key={path.linkId}
                  className="flex items-center gap-3 p-3 border rounded-lg hover-elevate"
                  data-testid={`linked-path-${path.pathId}`}
                >
                  {isEditing && (
                    <div className="flex flex-col gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        disabled={index === 0}
                        onClick={() => movePath(index, "up")}
                      >
                        <ChevronUp className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        disabled={index === linkedPaths.length - 1}
                        onClick={() => movePath(index, "down")}
                      >
                        <ChevronDown className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                  {isEditing && <GripVertical className="h-4 w-4 text-muted-foreground" />}
                  <div className="flex-1">
                    <div className="font-medium">{path.title}</div>
                    <div className="text-sm text-muted-foreground">{path.pathKey}</div>
                  </div>
                  <StatusBadge status={path.status} />
                  <Link href={`/cms/paths/${path.pathId}`}>
                    <Button variant="ghost" size="icon">
                      <Eye className="h-4 w-4" />
                    </Button>
                  </Link>
                  {isEditing && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => unlinkPathMutation.mutate(path.pathId)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Route className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No learning paths linked yet</p>
              <p className="text-sm">Link learning paths to provide structured journeys</p>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Tag className="h-4 w-4" />
              Topics ({linkedTopics.length})
            </CardTitle>
            {isEditing && (
              <Button size="sm" variant="outline" onClick={() => setShowTopicDialog(true)} data-testid="button-add-topic">
                <Plus className="h-3 w-3 mr-1" />
                Add
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {linkedTopics.length === 0 ? (
              <p className="text-sm text-muted-foreground">No topics assigned</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {linkedTopics.map((topic) => (
                  <div key={topic.topicId} className="flex items-center gap-1">
                    <Badge variant="secondary">{topic.name}</Badge>
                    {isEditing && (
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => unlinkTopicMutation.mutate(topic.topicId)}
                        disabled={unlinkTopicMutation.isPending}
                        data-testid={`button-remove-topic-${topic.topicId}`}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="h-4 w-4" />
              Target Audience ({linkedPersonas.length})
            </CardTitle>
            {isEditing && (
              <Button size="sm" variant="outline" onClick={() => setShowPersonaDialog(true)} data-testid="button-add-persona">
                <Plus className="h-3 w-3 mr-1" />
                Add
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {linkedPersonas.length === 0 ? (
              <p className="text-sm text-muted-foreground">No target audience defined</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {linkedPersonas.map((persona) => (
                  <div key={persona.personaId} className="flex items-center gap-1">
                    <Badge variant="secondary">{persona.name}</Badge>
                    {isEditing && (
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => unlinkPersonaMutation.mutate(persona.personaId)}
                        disabled={unlinkPersonaMutation.isPending}
                        data-testid={`button-remove-persona-${persona.personaId}`}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* FAQs & Features */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <HelpCircle className="h-4 w-4" />
              FAQs ({linkedFaqs.length})
            </CardTitle>
            {isEditing && (
              <Button size="sm" variant="outline" onClick={() => setShowFaqDialog(true)}>
                <Plus className="h-3 w-3 mr-1" />
                Add
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {linkedFaqs.length === 0 ? (
              <p className="text-sm text-muted-foreground">No FAQs linked</p>
            ) : (
              <div className="space-y-2">
                  {linkedFaqs.map((faq) => (
                  <div key={faq.faqId} className="flex items-start gap-2 p-2 border rounded text-sm">
                    <div className="flex-1">
                      <p className="font-medium">{faq.question}</p>
                      <p className="text-muted-foreground line-clamp-1">{faq.answer}</p>
                    </div>
                    {isEditing && (
                      <Button size="icon" variant="ghost" className="h-6 w-6 shrink-0" onClick={() => unlinkFaqMutation.mutate(faq.faqId)}>
                        <X className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4" />
              Features ({linkedFeatures.length})
            </CardTitle>
            {isEditing && (
              <Button size="sm" variant="outline" onClick={() => setShowFeatureDialog(true)}>
                <Plus className="h-3 w-3 mr-1" />
                Add
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {linkedFeatures.length === 0 ? (
              <p className="text-sm text-muted-foreground">No features linked</p>
            ) : (
              <div className="space-y-2">
                {linkedFeatures.map((feat) => (
                  <div key={feat.featureId} className="flex items-start gap-2 p-2 border rounded text-sm">
                    <div className="flex-1">
                      <p className="font-medium">{feat.title}</p>
                      {feat.description && <p className="text-muted-foreground line-clamp-1">{feat.description}</p>}
                    </div>
                    {isEditing && (
                      <Button size="icon" variant="ghost" className="h-6 w-6 shrink-0" onClick={() => unlinkFeatureMutation.mutate(feat.featureId)}>
                        <X className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <WorkflowActions
          productId={productId!}
          onStatusChange={() => queryClient.invalidateQueries({ queryKey: ["/api/cms/products", productId] })}
        />
        <SchedulePanel
          entityType="product"
          entityId={productId!}
          currentStatus={product.status}
          scheduledPublishAt={product.scheduledPublishAt}
          scheduledUnpublishAt={product.scheduledUnpublishAt}
          onUpdate={() => queryClient.invalidateQueries({ queryKey: ["/api/cms/products", productId] })}
        />
        <CommentsPanel
          entityType="product"
          entityId={productId!}
          title="Review Comments"
        />
      </div>

      <VersionHistoryPanel
        entityType="product"
        entityId={productId!}
        currentData={product}
        onRestore={() => queryClient.invalidateQueries({ queryKey: ["/api/cms/products", productId] })}
      />

      <Dialog open={showLinkDialog} onOpenChange={setShowLinkDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Link Module to Product</DialogTitle>
            <DialogDescription>
              Select a module to add to this product.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Select value={selectedModuleId} onValueChange={setSelectedModuleId}>
              <SelectTrigger data-testid="select-module">
                <SelectValue placeholder="Select a module" />
              </SelectTrigger>
              <SelectContent>
                {availableModules?.map((module) => (
                  <SelectItem key={module.moduleId} value={module.moduleId}>
                    <span className="flex items-center gap-2"><BookOpen className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{module.title} ({module.moduleKey})</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {availableModules?.length === 0 && (
              <p className="text-sm text-muted-foreground">
                All modules are already linked or no modules exist.
                <Link href="/cms/modules" className="text-primary ml-1">Create a module first.</Link>
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowLinkDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => linkModuleMutation.mutate(selectedModuleId)}
                disabled={!selectedModuleId || linkModuleMutation.isPending}
                data-testid="button-confirm-link"
              >
                Link Module
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showTopicDialog} onOpenChange={setShowTopicDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Topic</DialogTitle>
            <DialogDescription>
              Select a topic to associate with this product.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Select value={selectedTopicId} onValueChange={setSelectedTopicId}>
              <SelectTrigger data-testid="select-topic">
                <SelectValue placeholder="Select a topic" />
              </SelectTrigger>
              <SelectContent>
                {availableTopics.map((topic) => (
                  <SelectItem key={topic.topicId} value={topic.topicId}>
                    <span className="flex items-center gap-2"><Tag className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{topic.name}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {availableTopics.length === 0 && (
              <p className="text-sm text-muted-foreground">
                All topics are already linked or no topics exist.
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowTopicDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => linkTopicMutation.mutate(selectedTopicId)}
                disabled={!selectedTopicId || linkTopicMutation.isPending}
                data-testid="button-confirm-add-topic"
              >
                Add Topic
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showPersonaDialog} onOpenChange={setShowPersonaDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Target Audience</DialogTitle>
            <DialogDescription>
              Select a role persona to target with this product.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Select value={selectedPersonaId} onValueChange={setSelectedPersonaId}>
              <SelectTrigger data-testid="select-persona">
                <SelectValue placeholder="Select a role persona" />
              </SelectTrigger>
              <SelectContent>
                {availablePersonas.map((persona) => (
                  <SelectItem key={persona.personaId} value={persona.personaId}>
                    <span className="flex items-center gap-2"><Users className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{persona.name}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {availablePersonas.length === 0 && (
              <p className="text-sm text-muted-foreground">
                All personas are already linked or no personas exist.
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowPersonaDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => linkPersonaMutation.mutate(selectedPersonaId)}
                disabled={!selectedPersonaId || linkPersonaMutation.isPending}
                data-testid="button-confirm-add-persona"
              >
                Add Audience
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showPathDialog} onOpenChange={setShowPathDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Link Learning Path to Product</DialogTitle>
            <DialogDescription>
              Select a learning path to add to this product.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Select value={selectedPathId} onValueChange={setSelectedPathId}>
              <SelectTrigger data-testid="select-path">
                <SelectValue placeholder="Select a learning path" />
              </SelectTrigger>
              <SelectContent>
                {availablePaths?.map((path) => (
                  <SelectItem key={path.pathId} value={path.pathId}>
                    <span className="flex items-center gap-2"><Route className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{path.title} ({path.pathKey})</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {availablePaths?.length === 0 && (
              <p className="text-sm text-muted-foreground">
                All learning paths are already linked or no paths exist.
                <Link href="/cms/paths" className="text-primary ml-1">Create a path first.</Link>
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowPathDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => linkPathMutation.mutate(selectedPathId)}
                disabled={!selectedPathId || linkPathMutation.isPending}
                data-testid="button-confirm-link-path"
              >
                Link Path
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Product</DialogTitle>
            <DialogDescription>
              Update product details.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-title">Title</Label>
              <Input
                id="edit-title"
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                placeholder="Product title"
                data-testid="input-edit-title"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-productKey">Product Key</Label>
              <Input
                id="edit-productKey"
                value={editForm.productKey}
                onChange={(e) => setEditForm({ ...editForm, productKey: e.target.value })}
                placeholder="product-key"
                data-testid="input-edit-product-key"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-shortDescription">Short Description</Label>
              <Textarea
                id="edit-shortDescription"
                value={editForm.shortDescription}
                onChange={(e) => setEditForm({ ...editForm, shortDescription: e.target.value })}
                placeholder="Brief description..."
                data-testid="input-edit-short-description"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-longDescription">Long Description</Label>
              <Textarea
                id="edit-longDescription"
                value={editForm.longDescription}
                onChange={(e) => setEditForm({ ...editForm, longDescription: e.target.value })}
                placeholder="Detailed description..."
                rows={4}
                data-testid="input-edit-long-description"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-difficulty">Difficulty</Label>
                <Select
                  value={editForm.difficulty}
                  onValueChange={(value) => setEditForm({ ...editForm, difficulty: value })}
                >
                  <SelectTrigger data-testid="select-edit-difficulty">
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
                <Label htmlFor="edit-duration">Duration (mins)</Label>
                <Input
                  id="edit-duration"
                  type="number"
                  value={editForm.estimatedDurationMins}
                  onChange={(e) => setEditForm({ ...editForm, estimatedDurationMins: e.target.value })}
                  placeholder="e.g., 60"
                  data-testid="input-edit-duration"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-compliance">Compliance Category</Label>
                <Input
                  id="edit-compliance"
                  value={editForm.complianceCategory}
                  onChange={(e) => setEditForm({ ...editForm, complianceCategory: e.target.value })}
                  placeholder="e.g., SOC2, HIPAA"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-validity">Validity (days)</Label>
                <Input
                  id="edit-validity"
                  type="number"
                  value={editForm.validityDays}
                  onChange={(e) => setEditForm({ ...editForm, validityDays: e.target.value })}
                  placeholder="e.g., 365"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)} data-testid="button-cancel-edit">
              Cancel
            </Button>
            <Button
              onClick={() => updateProductMutation.mutate(editForm)}
              disabled={!editForm.title.trim() || updateProductMutation.isPending}
              data-testid="button-save-product"
            >
              {updateProductMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showFaqDialog} onOpenChange={setShowFaqDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Link FAQ</DialogTitle>
            <DialogDescription>Select an FAQ to link to this product.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Select value={selectedFaqId} onValueChange={setSelectedFaqId}>
              <SelectTrigger>
                <SelectValue placeholder="Select an FAQ" />
              </SelectTrigger>
              <SelectContent>
                {availableFaqs.map((faq) => (
                  <SelectItem key={faq.faqId} value={faq.faqId}>
                    {faq.question}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {availableFaqs.length === 0 && (
              <p className="text-sm text-muted-foreground">No available FAQs. Create some in the Knowledge page first.</p>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowFaqDialog(false)}>Cancel</Button>
              <Button onClick={() => linkFaqMutation.mutate(selectedFaqId)} disabled={!selectedFaqId || linkFaqMutation.isPending}>
                Link FAQ
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showFeatureDialog} onOpenChange={setShowFeatureDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Link Feature</DialogTitle>
            <DialogDescription>Select a feature to link to this product.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Select value={selectedFeatureId} onValueChange={setSelectedFeatureId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a feature" />
              </SelectTrigger>
              <SelectContent>
                {availableFeatures.map((feat) => (
                  <SelectItem key={feat.featureId} value={feat.featureId}>
                    {feat.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {availableFeatures.length === 0 && (
              <p className="text-sm text-muted-foreground">No available features. Create some in the Knowledge page first.</p>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowFeatureDialog(false)}>Cancel</Button>
              <Button onClick={() => linkFeatureMutation.mutate(selectedFeatureId)} disabled={!selectedFeatureId || linkFeatureMutation.isPending}>
                Link Feature
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}
