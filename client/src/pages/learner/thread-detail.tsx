import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, MessageCircle, ThumbsUp, Clock, Send, ArrowUpDown, Pencil, Trash2, Check, X } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { useState, useMemo } from "react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { TopBar } from "@/components/top-bar";
import { PageTransition } from "@/components/motion";
import { formatDistanceToNow } from "date-fns";

interface DiscussionThread {
  threadId: string;
  forumId: string;
  authorId: string;
  title: string;
  content: string;
  isPinned: boolean;
  isLocked: boolean;
  viewCount: number;
  replyCount: number;
  createdAt: string;
  author: { id: string; name: string; avatarUrl?: string | null };
}

interface DiscussionReply {
  replyId: string;
  threadId: string;
  authorId: string;
  content: string;
  isAcceptedAnswer: boolean;
  upvoteCount: number;
  createdAt: string;
  author: { id: string; name: string; avatarUrl?: string | null };
}

export default function ThreadDetail() {
  const [, params] = useRoute("/threads/:threadId");
  const threadId = params?.threadId;
  const { toast } = useToast();
  const [replyContent, setReplyContent] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "most_upvoted">("oldest");
  const [editingReplyId, setEditingReplyId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const currentUser = JSON.parse(localStorage.getItem("user") || "{}");

  const { data: thread, isLoading: threadLoading } = useQuery<DiscussionThread>({
    queryKey: ["/api/threads", threadId],
    enabled: !!threadId,
  });

  const { data: replies, isLoading: repliesLoading } = useQuery<DiscussionReply[]>({
    queryKey: ["/api/threads", threadId, "replies"],
    enabled: !!threadId,
  });

  const sortedReplies = useMemo(() => {
    if (!replies) return [];
    const sorted = [...replies];
    switch (sortBy) {
      case "newest":
        return sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      case "oldest":
        return sorted.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      case "most_upvoted":
        return sorted.sort((a, b) => b.upvoteCount - a.upvoteCount);
      default:
        return sorted;
    }
  }, [replies, sortBy]);

  const createReplyMutation = useMutation({
    mutationFn: async (content: string) => {
      return apiRequest("POST", `/api/threads/${threadId}/replies`, {
        content,
        authorId: currentUser.id,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/threads", threadId, "replies"] });
      queryClient.invalidateQueries({ queryKey: ["/api/threads", threadId] });
      setReplyContent("");
      toast({ title: "Reply posted successfully", variant: "success" as any });
    },
    onError: () => {
      toast({ title: "Failed to post reply", variant: "destructive" });
    },
  });

  const upvoteMutation = useMutation({
    mutationFn: async (replyId: string) => {
      return apiRequest("POST", `/api/replies/${replyId}/upvote`, {
        userId: currentUser.id,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/threads", threadId, "replies"] });
    },
    onError: () => {
      toast({ title: "Failed to upvote", variant: "destructive" });
    },
  });

  const editReplyMutation = useMutation({
    mutationFn: async ({ replyId, content }: { replyId: string; content: string }) => {
      return apiRequest("PATCH", `/api/replies/${replyId}`, { content });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/threads", threadId, "replies"] });
      setEditingReplyId(null);
      setEditContent("");
      toast({ title: "Reply updated" });
    },
    onError: () => {
      toast({ title: "Failed to update reply", variant: "destructive" });
    },
  });

  const deleteReplyMutation = useMutation({
    mutationFn: async (replyId: string) => {
      return apiRequest("DELETE", `/api/replies/${replyId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/threads", threadId, "replies"] });
      queryClient.invalidateQueries({ queryKey: ["/api/threads", threadId] });
      toast({ title: "Reply deleted" });
    },
    onError: () => {
      toast({ title: "Failed to delete reply", variant: "destructive" });
    },
  });

  if (threadLoading || repliesLoading) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="Discussion" />
        <div className="p-4 md:p-6 space-y-4 overflow-auto">
          <div className="h-8 w-48 skeleton-shimmer rounded-md" />
          <div className="h-40 skeleton-shimmer rounded-xl" />
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="h-24 skeleton-shimmer rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!thread) {
    return (
      <div className="p-6">
        <p>Thread not found</p>
        <Link href="/forums">
          <Button variant="ghost" className="mt-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Forums
          </Button>
        </Link>
      </div>
    );
  }

  const handleSubmitReply = () => {
    if (replyContent.trim()) {
      createReplyMutation.mutate(replyContent);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Discussion" />
      <PageTransition className="p-4 md:p-6 space-y-6 overflow-auto flex-1">
      <div className="flex items-center gap-4">
        <Link href={`/forums/${thread.forumId}`}>
          <Button variant="ghost" size="icon" data-testid="button-back-forum" aria-label="Back to forum">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <h1 className="text-xl md:text-2xl font-bold" data-testid="text-thread-title">{thread.title}</h1>
      </div>

      <Card>
        <CardContent className="p-4 md:p-6">
          <div className="flex items-start gap-4">
            <Avatar className="h-10 w-10 md:h-12 md:w-12 shrink-0">
              <AvatarFallback>{thread.author.name.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold">{thread.author.name}</span>
                <span className="text-sm text-muted-foreground" title={new Date(thread.createdAt).toLocaleString()}>
                  {formatDistanceToNow(new Date(thread.createdAt), { addSuffix: true })}
                </span>
              </div>
              <div className="mt-4 prose prose-sm max-w-none dark:prose-invert">
                <p className="whitespace-pre-wrap">{thread.content}</p>
              </div>
              <div className="flex items-center gap-4 mt-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <MessageCircle className="h-4 w-4" />
                  {thread.replyCount} replies
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Replies ({replies?.length || 0})</h2>
          <Select value={sortBy} onValueChange={(v) => setSortBy(v as any)}>
            <SelectTrigger className="w-[160px]" data-testid="select-sort-replies">
              <ArrowUpDown className="h-3.5 w-3.5 mr-1.5" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="oldest">Oldest first</SelectItem>
              <SelectItem value="newest">Newest first</SelectItem>
              <SelectItem value="most_upvoted">Most upvoted</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        {!thread.isLocked && (
          <Card>
            <CardContent className="p-4">
              <div className="flex gap-4">
                <Textarea
                  placeholder="Write a reply..."
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  className="flex-1"
                  rows={3}
                  data-testid="input-reply-content"
                />
              </div>
              <div className="flex justify-end mt-3">
                <Button 
                  onClick={handleSubmitReply} 
                  disabled={!replyContent.trim() || createReplyMutation.isPending}
                  data-testid="button-submit-reply"
                >
                  <Send className="h-4 w-4 mr-2" />
                  {createReplyMutation.isPending ? "Posting..." : "Post Reply"}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {!replies || replies.length === 0 ? (
          <EmptyState
            title="No replies yet"
            description="Be the first to respond!"
            variant="default"
          />
        ) : (
          <div className="space-y-3">
            {sortedReplies.map((reply) => {
              const isOwn = reply.authorId === currentUser.id;
              const isEditing = editingReplyId === reply.replyId;

              return (
                <Card key={reply.replyId} data-testid={`card-reply-${reply.replyId}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                      <Avatar className="h-8 w-8 shrink-0">
                        <AvatarFallback>{reply.author.name.charAt(0).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-sm" data-testid={`text-reply-author-${reply.replyId}`}>{reply.author.name}</span>
                            {reply.isAcceptedAnswer && (
                              <Badge variant="default" className="gap-1">
                                Accepted Answer
                              </Badge>
                            )}
                            <span className="text-xs text-muted-foreground" title={new Date(reply.createdAt).toLocaleString()}>
                              {formatDistanceToNow(new Date(reply.createdAt), { addSuffix: true })}
                            </span>
                          </div>
                          {isOwn && !isEditing && (
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                onClick={() => {
                                  setEditingReplyId(reply.replyId);
                                  setEditContent(reply.content);
                                }}
                                data-testid={`button-edit-reply-${reply.replyId}`}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-destructive hover:text-destructive"
                                onClick={() => {
                                  if (window.confirm("Delete this reply?")) {
                                    deleteReplyMutation.mutate(reply.replyId);
                                  }
                                }}
                                data-testid={`button-delete-reply-${reply.replyId}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          )}
                        </div>

                        {isEditing ? (
                          <div className="mt-2 space-y-2">
                            <Textarea
                              value={editContent}
                              onChange={(e) => setEditContent(e.target.value)}
                              rows={3}
                              data-testid={`textarea-edit-reply-${reply.replyId}`}
                            />
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                onClick={() => editReplyMutation.mutate({ replyId: reply.replyId, content: editContent })}
                                disabled={!editContent.trim() || editReplyMutation.isPending}
                                data-testid={`button-save-edit-${reply.replyId}`}
                              >
                                <Check className="h-3.5 w-3.5 mr-1" />
                                Save
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setEditingReplyId(null);
                                  setEditContent("");
                                }}
                              >
                                <X className="h-3.5 w-3.5 mr-1" />
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <p className="mt-2 text-sm whitespace-pre-wrap">{reply.content}</p>
                        )}

                        <div className="flex items-center gap-4 mt-3">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 gap-1.5 text-xs"
                            onClick={() => upvoteMutation.mutate(reply.replyId)}
                            disabled={upvoteMutation.isPending}
                            data-testid={`button-upvote-${reply.replyId}`}
                          >
                            <ThumbsUp className="h-3.5 w-3.5" />
                            {reply.upvoteCount}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
      </PageTransition>
    </div>
  );
}
