import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { MessageSquare, ArrowLeft, Plus, Eye, MessageCircle, Clock, Pin, Search } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { TopBar } from "@/components/top-bar";
import { PageTransition } from "@/components/motion";
import { formatDistanceToNow } from "date-fns";

interface DiscussionForum {
  forumId: string;
  title: string;
  description: string | null;
}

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
  lastReplyAt: string | null;
  createdAt: string;
  author: { id: string; name: string; avatarUrl?: string | null };
  lastReplyBy: { id: string; name: string } | null;
}

export default function ForumDetail() {
  const [, params] = useRoute("/forums/:forumId");
  const forumId = params?.forumId;
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [threadSearch, setThreadSearch] = useState("");

  const form = useForm({
    defaultValues: {
      title: "",
      content: "",
    },
  });

  const { data: forum, isLoading: forumLoading } = useQuery<DiscussionForum>({
    queryKey: ["/api/forums", forumId],
    enabled: !!forumId,
  });

  const { data: threads, isLoading: threadsLoading } = useQuery<DiscussionThread[]>({
    queryKey: ["/api/forums", forumId, "threads"],
    enabled: !!forumId,
  });

  const createThreadMutation = useMutation({
    mutationFn: async (data: { title: string; content: string }) => {
      const currentUser = JSON.parse(localStorage.getItem("user") || "{}");
      return apiRequest("POST", `/api/forums/${forumId}/threads`, {
        ...data,
        authorId: currentUser.id,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/forums", forumId, "threads"] });
      setIsDialogOpen(false);
      form.reset();
      toast({ title: "Thread created successfully", variant: "success" as any });
    },
    onError: () => {
      toast({ title: "Failed to create thread", variant: "destructive" });
    },
  });

  if (forumLoading || threadsLoading) {
    return (
      <div className="p-4 md:p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      </div>
    );
  }

  if (!forum) {
    return (
      <div className="p-6">
        <p>Forum not found</p>
        <Link href="/forums">
          <Button variant="ghost" className="mt-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Forums
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Forum" />
      <PageTransition className="p-4 md:p-6 space-y-6 overflow-auto flex-1">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/forums">
            <Button variant="ghost" size="icon" data-testid="button-back-forums" aria-label="Back to forums">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-forum-title">{forum.title}</h1>
            {forum.description && (
              <p className="text-muted-foreground">{forum.description}</p>
            )}
          </div>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-new-thread">
              <Plus className="h-4 w-4 mr-2" />
              New Thread
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Thread</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit((data) => createThreadMutation.mutate(data))} className="space-y-4">
                <FormField
                  control={form.control}
                  name="title"
                  rules={{ required: "Title is required" }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Thread title" data-testid="input-thread-title" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="content"
                  rules={{ required: "Content is required" }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Content</FormLabel>
                      <FormControl>
                        <Textarea {...field} placeholder="What would you like to discuss?" rows={5} data-testid="input-thread-content" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={createThreadMutation.isPending} data-testid="button-submit-thread">
                  {createThreadMutation.isPending ? "Creating..." : "Create Thread"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {!threads || threads.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <MessageSquare className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No Threads Yet</h3>
            <p className="text-muted-foreground text-center mt-2">
              Be the first to start a discussion!
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search threads..."
            value={threadSearch}
            onChange={(e) => setThreadSearch(e.target.value)}
            className="pl-10"
            data-testid="input-search-threads"
          />
        </div>
        <div className="space-y-3">
          {threads
            .filter((t) => !threadSearch || t.title.toLowerCase().includes(threadSearch.toLowerCase()) || t.content.toLowerCase().includes(threadSearch.toLowerCase()))
            .map((thread) => (
            <Link key={thread.threadId} href={`/threads/${thread.threadId}`} data-testid={`link-thread-${thread.threadId}`}>
              <Card className="hover-elevate cursor-pointer" data-testid={`card-thread-${thread.threadId}`}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback>{thread.author.name.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        {thread.isPinned && (
                          <Badge variant="secondary" className="gap-1">
                            <Pin className="h-3 w-3" />
                            Pinned
                          </Badge>
                        )}
                        <h3 className="font-semibold truncate" data-testid={`text-thread-title-${thread.threadId}`}>{thread.title}</h3>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                        {thread.content}
                      </p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground flex-wrap">
                        <span>by {thread.author.name}</span>
                        <span className="flex items-center gap-1">
                          <Eye className="h-3 w-3" />
                          {thread.viewCount}
                        </span>
                        <span className="flex items-center gap-1">
                          <MessageCircle className="h-3 w-3" />
                          {thread.replyCount}
                        </span>
                        <span className="flex items-center gap-1" title={new Date(thread.createdAt).toLocaleString()}>
                          <Clock className="h-3 w-3" />
                          {formatDistanceToNow(new Date(thread.createdAt), { addSuffix: true })}
                        </span>
                        {thread.lastReplyAt && (
                          <span className="text-primary" title={new Date(thread.lastReplyAt).toLocaleString()}>
                            Last reply {formatDistanceToNow(new Date(thread.lastReplyAt), { addSuffix: true })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
        </>
      )}
      </PageTransition>
    </div>
  );
}
