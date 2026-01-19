import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { MessageSquare, CheckCircle, AlertCircle, AlertTriangle, Info, Send, X } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface ReviewComment {
  commentId: string;
  entityType: string;
  entityId: string;
  blockId?: string;
  authorId: string;
  authorName?: string;
  parentCommentId?: string;
  body: string;
  severity: "info" | "suggestion" | "warning" | "blocker";
  isResolved: boolean;
  resolvedBy?: string;
  resolvedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

interface CommentsPanelProps {
  entityType: "product" | "module" | "unit" | "block" | "path" | "assessment";
  entityId: string;
  blockId?: string;
  title?: string;
  collapsed?: boolean;
}

const severityConfig = {
  info: { label: "Info", icon: Info, color: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200" },
  suggestion: { label: "Suggestion", icon: MessageSquare, color: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" },
  warning: { label: "Warning", icon: AlertTriangle, color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200" },
  blocker: { label: "Blocker", icon: AlertCircle, color: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200" },
};

export function CommentsPanel({ entityType, entityId, blockId, title = "Review Comments", collapsed = false }: CommentsPanelProps) {
  const [isExpanded, setIsExpanded] = useState(!collapsed);
  const [newComment, setNewComment] = useState("");
  const [severity, setSeverity] = useState<"info" | "suggestion" | "warning" | "blocker">("info");
  const [showResolved, setShowResolved] = useState(false);
  const { toast } = useToast();

  const queryKey = ["/api/cms/comments", entityType, entityId];

  const { data: comments, isLoading } = useQuery<ReviewComment[]>({
    queryKey,
    queryFn: async () => {
      const res = await fetch(`/api/cms/comments/${entityType}/${entityId}`);
      if (!res.ok) throw new Error("Failed to fetch comments");
      return res.json();
    },
  });

  const addCommentMutation = useMutation({
    mutationFn: async (data: { body: string; severity: string }) => {
      return await apiRequest("POST", "/api/cms/comments", {
        entityType,
        entityId,
        blockId,
        body: data.body,
        severity: data.severity,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      setNewComment("");
      setSeverity("info");
      toast({ title: "Comment added" });
    },
    onError: () => {
      toast({ title: "Failed to add comment", variant: "destructive" });
    },
  });

  const resolveCommentMutation = useMutation({
    mutationFn: async ({ commentId, resolve }: { commentId: string; resolve: boolean }) => {
      return await apiRequest("PATCH", `/api/cms/comments/${commentId}/resolve`, { resolve });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      toast({ title: "Comment updated" });
    },
    onError: () => {
      toast({ title: "Failed to update comment", variant: "destructive" });
    },
  });

  const handleSubmit = () => {
    if (!newComment.trim()) return;
    addCommentMutation.mutate({ body: newComment, severity });
  };

  const filteredComments = comments?.filter(c => showResolved || !c.isResolved) || [];
  const unresolvedCount = comments?.filter(c => !c.isResolved).length || 0;

  if (!isExpanded) {
    return (
      <Card className="cursor-pointer" onClick={() => setIsExpanded(true)} data-testid="comments-panel-collapsed">
        <CardHeader className="py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              <CardTitle className="text-sm font-medium">{title}</CardTitle>
            </div>
            {unresolvedCount > 0 && (
              <Badge variant="secondary">{unresolvedCount} unresolved</Badge>
            )}
          </div>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card data-testid="comments-panel">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            {unresolvedCount > 0 && (
              <Badge variant="secondary">{unresolvedCount} unresolved</Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowResolved(!showResolved)}
              data-testid="button-toggle-resolved"
            >
              {showResolved ? "Hide resolved" : "Show resolved"}
            </Button>
            {collapsed && (
              <Button variant="ghost" size="icon" onClick={() => setIsExpanded(false)}>
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : filteredComments.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            {showResolved ? "No comments yet" : "No unresolved comments"}
          </p>
        ) : (
          <div className="space-y-3 max-h-80 overflow-y-auto">
            {filteredComments.map((comment) => {
              const config = severityConfig[comment.severity] || severityConfig.info;
              const SeverityIcon = config.icon;
              return (
                <div
                  key={comment.commentId}
                  className={`p-3 rounded-lg border ${comment.isResolved ? "opacity-60" : ""}`}
                  data-testid={`comment-${comment.commentId}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 flex-1">
                      <Avatar className="h-6 w-6">
                        <AvatarFallback className="text-xs">
                          {comment.authorName?.slice(0, 2).toUpperCase() || "??"}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium">{comment.authorName || "Unknown"}</span>
                          <Badge variant="outline" className={`text-xs ${config.color}`}>
                            <SeverityIcon className="h-3 w-3 mr-1" />
                            {config.label}
                          </Badge>
                          {comment.isResolved && (
                            <Badge variant="outline" className="text-xs bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Resolved
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm mt-1 whitespace-pre-wrap">{comment.body}</p>
                        <span className="text-xs text-muted-foreground">
                          {new Date(comment.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => resolveCommentMutation.mutate({
                        commentId: comment.commentId,
                        resolve: !comment.isResolved
                      })}
                      disabled={resolveCommentMutation.isPending}
                      data-testid={`button-resolve-${comment.commentId}`}
                    >
                      {comment.isResolved ? "Reopen" : "Resolve"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="border-t pt-4 space-y-3">
          <div className="flex items-center gap-2">
            <Select value={severity} onValueChange={(v) => setSeverity(v as typeof severity)}>
              <SelectTrigger className="w-32" data-testid="select-severity">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(severityConfig).map(([key, config]) => (
                  <SelectItem key={key} value={key}>
                    <div className="flex items-center gap-1">
                      <config.icon className="h-3 w-3" />
                      {config.label}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2">
            <Textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Add a review comment..."
              className="min-h-[60px]"
              data-testid="input-comment"
            />
            <Button
              onClick={handleSubmit}
              disabled={!newComment.trim() || addCommentMutation.isPending}
              size="icon"
              data-testid="button-add-comment"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
