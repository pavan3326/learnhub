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
} from "lucide-react";
import { StatusWorkflow, StatusBadge } from "@/components/cms/status-workflow";
import { CommentsPanel } from "@/components/cms/comments-panel";
import { SchedulePanel } from "@/components/cms/schedule-panel";
import { WorkflowActions } from "@/components/workflow-actions";

interface CMSProduct {
  productId: string;
  productKey: string;
  title: string;
  description: string | null;
  category: string | null;
  thumbnailUrl: string | null;
  status: string;
  version: number;
  createdAt: string;
  updatedAt: string | null;
  scheduledPublishAt: string | null;
  scheduledUnpublishAt: string | null;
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
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editForm, setEditForm] = useState({
    title: "",
    productKey: "",
    shortDescription: "",
    longDescription: "",
    difficulty: "beginner",
    estimatedDurationMins: "",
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

  const reorderModulesMutation = useMutation({
    mutationFn: async (moduleIds: string[]) => {
      return apiRequest("PUT", `/api/cms/products/${productId}/modules/reorder`, { moduleIds });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products", productId, "modules"] });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to reorder", description: error.message, variant: "destructive" });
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
      });
      setShowEditDialog(true);
    }
  };

  const moveModule = (index: number, direction: "up" | "down") => {
    if (!linkedModules) return;
    const newIndex = direction === "up" ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= linkedModules.length) return;
    
    const newOrder = [...linkedModules];
    [newOrder[index], newOrder[newIndex]] = [newOrder[newIndex], newOrder[index]];
    reorderModulesMutation.mutate(newOrder.map(m => m.moduleId));
  };

  const availableModules = allModules?.filter(
    m => !linkedModules?.some(lm => lm.moduleId === m.moduleId)
  );

  const availableTopics = allTopics.filter(
    t => !linkedTopics.some(lt => lt.topicId === t.topicId)
  );

  const availablePersonas = allPersonas.filter(
    p => !linkedPersonas.some(lp => lp.personaId === p.personaId)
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
      <div className="flex-1 overflow-auto p-6 space-y-6">
      <div className="flex items-center gap-4">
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
        <Button variant="outline" data-testid="button-edit" onClick={openEditDialog}>
          <Edit className="h-4 w-4 mr-2" />
          Edit Product
        </Button>
        <Button variant="outline" data-testid="button-preview">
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
          </div>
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
          <Button onClick={() => setShowLinkDialog(true)} data-testid="button-link-module">
            <Plus className="h-4 w-4 mr-2" />
            Link Module
          </Button>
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
              {linkedModules.sort((a, b) => a.orderIndex - b.orderIndex).map((module, index) => (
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
                      disabled={index === 0}
                      onClick={() => moveModule(index, "up")}
                      data-testid={`button-move-up-${module.moduleId}`}
                    >
                      <ChevronUp className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      disabled={index === linkedModules.length - 1}
                      onClick={() => moveModule(index, "down")}
                      data-testid={`button-move-down-${module.moduleId}`}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                  </div>
                  <GripVertical className="h-4 w-4 text-muted-foreground" />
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
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => unlinkModuleMutation.mutate(module.moduleId)}
                    data-testid={`button-unlink-${module.moduleId}`}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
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

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Tag className="h-4 w-4" />
              Topics ({linkedTopics.length})
            </CardTitle>
            <Button size="sm" variant="outline" onClick={() => setShowTopicDialog(true)} data-testid="button-add-topic">
              <Plus className="h-3 w-3 mr-1" />
              Add
            </Button>
          </CardHeader>
          <CardContent>
            {linkedTopics.length === 0 ? (
              <p className="text-sm text-muted-foreground">No topics assigned</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {linkedTopics.map((topic) => (
                  <div key={topic.topicId} className="flex items-center gap-1">
                    <Badge variant="secondary">{topic.name}</Badge>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => unlinkTopicMutation.mutate(topic.topicId)}
                      disabled={unlinkTopicMutation.isPending}
                      data-testid={`button-remove-topic-${topic.topicId}`}
                    >
                      <X className="h-4 w-4" />
                    </Button>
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
            <Button size="sm" variant="outline" onClick={() => setShowPersonaDialog(true)} data-testid="button-add-persona">
              <Plus className="h-3 w-3 mr-1" />
              Add
            </Button>
          </CardHeader>
          <CardContent>
            {linkedPersonas.length === 0 ? (
              <p className="text-sm text-muted-foreground">No target audience defined</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {linkedPersonas.map((persona) => (
                  <div key={persona.personaId} className="flex items-center gap-1">
                    <Badge variant="secondary">{persona.name}</Badge>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => unlinkPersonaMutation.mutate(persona.personaId)}
                      disabled={unlinkPersonaMutation.isPending}
                      data-testid={`button-remove-persona-${persona.personaId}`}
                    >
                      <X className="h-4 w-4" />
                    </Button>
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
                    {module.title} ({module.moduleKey})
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
                    {topic.name}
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
                    {persona.name}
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

      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-lg">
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
      </div>
    </div>
  );
}
