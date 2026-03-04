import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ArrowLeft, MessageCircle, ThumbsUp, Clock, Send } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { TopBar } from "@/components/top-bar";
import { PageTransition } from "@/components/motion";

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

  const { data: thread, isLoading: threadLoading } = useQuery<DiscussionThread>({
    queryKey: ["/api/threads", threadId],
    enabled: !!threadId,
  });

  const { data: replies, isLoading: repliesLoading } = useQuery<DiscussionReply[]>({
    queryKey: ["/api/threads", threadId, "replies"],
    enabled: !!threadId,
  });

  const createReplyMutation = useMutation({
    mutationFn: async (content: string) => {
      const currentUser = JSON.parse(localStorage.getItem("user") || "{}");
      return apiRequest("POST", `/api/threads/${threadId}/replies`, {
        content,
        authorId: currentUser.id,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/threads", threadId, "replies"] });
      queryClient.invalidateQueries({ queryKey: ["/api/threads", threadId] });
      setReplyContent("");
      toast({ title: "Reply posted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to post reply", variant: "destructive" });
    },
  });

  if (threadLoading || repliesLoading) {
    return (
      <div className="p-4 md:p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40" />
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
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
                <span className="text-sm text-muted-foreground">
                  {new Date(thread.createdAt).toLocaleDateString()}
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
        <h2 className="text-lg font-semibold">Replies</h2>
        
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
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              No replies yet. Be the first to respond!
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {replies.map((reply) => (
              <Card key={reply.replyId} data-testid={`card-reply-${reply.replyId}`}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <Avatar className="h-8 w-8 shrink-0">
                      <AvatarFallback>{reply.author.name.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-sm" data-testid={`text-reply-author-${reply.replyId}`}>{reply.author.name}</span>
                        {reply.isAcceptedAnswer && (
                          <Badge variant="default" className="gap-1">
                            Accepted Answer
                          </Badge>
                        )}
                        <span className="text-xs text-muted-foreground">
                          {new Date(reply.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="mt-2 text-sm whitespace-pre-wrap">{reply.content}</p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <ThumbsUp className="h-3 w-3" />
                          {reply.upvoteCount}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
      </PageTransition>
    </div>
  );
}
