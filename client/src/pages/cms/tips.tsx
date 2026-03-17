import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TopBar } from "@/components/top-bar";
import { useToast } from "@/hooks/use-toast";
import { Plus, Lightbulb, Edit, Trash2, Search, Eye, EyeOff, Sparkles, CheckCircle2, Loader2 } from "lucide-react";
import type { CMSTip } from "@shared/schema";

const tipCategories = [
  "General BFSI",
  "Wealth Management",
  "Banking & Lending",
  "Capital Markets",
  "Insurance",
  "Regulatory & Compliance",
  "WealthForce",
  "Intellect Products",
  "Technology",
  "Leadership & Soft Skills",
];

export default function CMSTips() {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState<CMSTip | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [aiOpen, setAiOpen] = useState(false);
  const [aiCategory, setAiCategory] = useState("General BFSI");
  const [aiCount, setAiCount] = useState("10");
  const [aiCustomPrompt, setAiCustomPrompt] = useState("");

  const { data: tips, isLoading } = useQuery<CMSTip[]>({
    queryKey: ["/api/cms/tips"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: { title: string; content: string; category?: string; tags?: string[]; status?: string }) => {
      return await apiRequest("POST", "/api/cms/tips", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/tips"] });
      setIsOpen(false);
      toast({ title: "Tip created" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Record<string, unknown> }) => {
      return await apiRequest("PUT", `/api/cms/tips/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/tips"] });
      setEditing(null);
      toast({ title: "Tip updated" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/cms/tips/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/tips"] });
      toast({ title: "Tip deleted" });
    },
  });

  const aiGenerateMutation = useMutation({
    mutationFn: async (data: { category: string; count: number; customPrompt?: string }) => {
      return await apiRequest("POST", "/api/cms/tips/ai-generate", data) as { generated: number; tips: CMSTip[] };
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/tips"] });
      setAiOpen(false);
      setAiCustomPrompt("");
      toast({ title: `${data.generated} tips generated`, description: "Review and publish the generated tips" });
    },
    onError: (error: any) => {
      toast({ title: "Generation failed", description: error.message || "AI service unavailable", variant: "destructive" });
    },
  });

  const publishAllDrafts = () => {
    const draftTips = (tips || []).filter((t: CMSTip) => t.status !== "published");
    draftTips.forEach((t: CMSTip) => {
      updateMutation.mutate({ id: t.tipId, data: { status: "published" } });
    });
  };

  const togglePublish = (tip: CMSTip) => {
    const newStatus = tip.status === "published" ? "draft" : "published";
    updateMutation.mutate({ id: tip.tipId, data: { status: newStatus } });
  };

  const filtered = (tips || []).filter((tip: CMSTip) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = !q || tip.title.toLowerCase().includes(q) || tip.content.toLowerCase().includes(q);
    const matchesCategory = filterCategory === "all" || tip.category === filterCategory;
    const matchesStatus = filterStatus === "all" || tip.status === filterStatus;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const published = (tips || []).filter((t: CMSTip) => t.status === "published").length;
  const drafts = (tips || []).filter((t: CMSTip) => t.status !== "published").length;

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Tips Management" />
      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Lightbulb className="h-6 w-6 text-amber-500" />
              Tips Management
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              Create bite-sized tips that appear on learner dashboards for quick concept reinforcement
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setAiOpen(true)} className="gap-2">
              <Sparkles className="h-4 w-4" />
              AI Generate
            </Button>
            <Button onClick={() => setIsOpen(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              New Tip
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-3">
          <Card className="p-4 text-center">
            <div className="text-2xl font-bold">{(tips || []).length}</div>
            <div className="text-xs text-muted-foreground">Total Tips</div>
          </Card>
          <Card className="p-4 text-center">
            <div className="text-2xl font-bold text-green-600">{published}</div>
            <div className="text-xs text-muted-foreground">Published</div>
          </Card>
          <Card className="p-4 text-center">
            <div className="text-2xl font-bold text-amber-600">{drafts}</div>
            <div className="text-xs text-muted-foreground">Drafts</div>
          </Card>
          <Card className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">{Math.ceil(published / 3)}</div>
            <div className="text-xs text-muted-foreground">Days of Coverage</div>
          </Card>
          {drafts > 0 && (
            <Card className="p-4 col-span-full">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  <strong>{drafts}</strong> tips are in draft. Publish them to make them available to learners.
                </p>
                <Button variant="outline" size="sm" onClick={publishAllDrafts} className="gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Publish All Drafts
                </Button>
              </div>
            </Card>
          )}
        </div>

        {/* Filters */}
        <Card className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search tips..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={filterCategory} onValueChange={setFilterCategory}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {tipCategories.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="published">Published</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </Card>

        {/* Tips List */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-24 w-full" />)}
          </div>
        ) : filtered.length === 0 ? (
          <Card className="p-12 text-center text-muted-foreground">
            <Lightbulb className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <h3 className="font-medium mb-1">No tips found</h3>
            <p className="text-sm">Create your first tip to start sharing knowledge with learners</p>
          </Card>
        ) : (
          <div className="space-y-3">
            {filtered.map((tip: CMSTip) => (
              <Card key={tip.tipId} className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-sm">{tip.title}</h3>
                      <Badge variant={tip.status === "published" ? "default" : "secondary"} className="text-[10px]">
                        {tip.status}
                      </Badge>
                      {tip.category && (
                        <Badge variant="outline" className="text-[10px]">{tip.category}</Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">{tip.content}</p>
                    {(() => {
                      const tags = (tip.tags || []) as string[];
                      return tags.length > 0 ? (
                        <div className="flex gap-1 mt-2">
                          {tags.map((tag: string, i: number) => (
                            <Badge key={i} variant="outline" className="text-[9px] px-1.5">{tag}</Badge>
                          ))}
                        </div>
                      ) : null;
                    })()}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => togglePublish(tip)} title={tip.status === "published" ? "Unpublish" : "Publish"}>
                      {tip.status === "published" ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditing(tip)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete tip?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently delete "{tip.title}" and all learner interactions.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => deleteMutation.mutate(tip.tipId)}>
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Create/Edit Dialog */}
        <TipDialog
          open={isOpen || !!editing}
          onOpenChange={(open) => { if (!open) { setIsOpen(false); setEditing(null); } }}
          editing={editing}
          onSave={(data) => {
            if (editing) {
              updateMutation.mutate({ id: editing.tipId, data });
            } else {
              createMutation.mutate(data as any);
            }
          }}
          isPending={createMutation.isPending || updateMutation.isPending}
        />

        {/* AI Generation Dialog */}
        <Dialog open={aiOpen} onOpenChange={setAiOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-purple-500" />
                AI Tip Generator
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Generate BFSI, Wealth Management, and Intellect product tips using AI.
                Tips are created as drafts — review and publish them.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Domain / Category</Label>
                  <Select value={aiCategory} onValueChange={setAiCategory}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {tipCategories.map((c) => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Number of Tips</Label>
                  <Select value={aiCount} onValueChange={setAiCount}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5">5 tips</SelectItem>
                      <SelectItem value="10">10 tips</SelectItem>
                      <SelectItem value="20">20 tips</SelectItem>
                      <SelectItem value="30">30 tips</SelectItem>
                      <SelectItem value="50">50 tips</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Custom Focus (optional)</Label>
                <Textarea
                  value={aiCustomPrompt}
                  onChange={(e) => setAiCustomPrompt(e.target.value)}
                  placeholder="e.g., Focus on mutual fund SIP concepts for new investors, or WealthForce rebalancing workflows..."
                  rows={3}
                />
              </div>
              <div className="bg-muted/50 rounded-lg p-3 text-xs text-muted-foreground space-y-1">
                <p><strong>Rotation logic:</strong> Learners see 3 tips/day, never repeated.</p>
                <p><strong>Coverage:</strong> {published} published tips = ~{Math.ceil(published / 3)} days before any learner could see a repeat.</p>
                <p><strong>Recommendation:</strong> Maintain 300+ published tips for 100-day no-repeat coverage.</p>
              </div>
              <Button
                className="w-full gap-2"
                onClick={() => aiGenerateMutation.mutate({
                  category: aiCategory,
                  count: parseInt(aiCount),
                  customPrompt: aiCustomPrompt || undefined,
                })}
                disabled={aiGenerateMutation.isPending}
              >
                {aiGenerateMutation.isPending ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Generating...</>
                ) : (
                  <><Sparkles className="h-4 w-4" /> Generate {aiCount} Tips</>
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}

function TipDialog({
  open,
  onOpenChange,
  editing,
  onSave,
  isPending,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: CMSTip | null;
  onSave: (data: Record<string, unknown>) => void;
  isPending: boolean;
}) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [status, setStatus] = useState("draft");

  // Reset form when dialog opens with editing data
  const prevOpen = useState(false);
  if (open && !prevOpen[0]) {
    if (editing) {
      setTitle(editing.title);
      setContent(editing.content);
      setCategory(editing.category || "");
      setTagsInput(((editing.tags as string[]) || []).join(", "));
      setStatus(editing.status || "draft");
    } else {
      setTitle("");
      setContent("");
      setCategory("");
      setTagsInput("");
      setStatus("draft");
    }
  }
  prevOpen[0] = open;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const tags = tagsInput.split(",").map(t => t.trim()).filter(Boolean);
    onSave({ title, content, category: category || undefined, tags, status });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Tip" : "Create New Tip"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="tip-title">Title</Label>
            <Input
              id="tip-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., The 80/20 Rule in Portfolio Management"
              required
            />
          </div>
          <div>
            <Label htmlFor="tip-content">Content</Label>
            <Textarea
              id="tip-content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="A concise, memorable tip or concept explanation..."
              rows={4}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {tipCategories.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label htmlFor="tip-tags">Tags (comma-separated)</Label>
            <Input
              id="tip-tags"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="e.g., investing, portfolio, fundamentals"
            />
          </div>
          <Button type="submit" className="w-full" disabled={isPending || !title || !content}>
            {isPending ? "Saving..." : editing ? "Update Tip" : "Create Tip"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
