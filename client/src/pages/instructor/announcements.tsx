import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import { useQuery, useMutation } from "@tanstack/react-query";
import type { Cohort } from "@shared/schema";
import {
  Megaphone,
  Plus,
  Send,
  Clock,
  Users,
  Trash2,
  AlertCircle,
  UsersRound,
} from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface Announcement {
  id: string;
  title: string;
  message: string;
  cohortId: string;
  cohortName: string;
  sentAt: string;
  status: "sent" | "draft" | "scheduled";
}

export default function Announcements() {
  const { toast } = useToast();
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [selectedCohort, setSelectedCohort] = useState("");

  const { data: cohorts } = useQuery<Cohort[]>({
    queryKey: ["/api/instructor/cohorts"],
  });

  const { data: announcements, isLoading, isError } = useQuery<Announcement[]>({
    queryKey: ["/api/instructor/announcements"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: { title: string; message: string; cohortId: string; cohortName: string }) => {
      return apiRequest("POST", "/api/instructor/announcements", data);
    },
    onSuccess: () => {
      toast({
        title: "Announcement sent",
        description: "Your announcement has been sent to the cohort.",
      });
      setIsComposeOpen(false);
      setTitle("");
      setMessage("");
      setSelectedCohort("");
      queryClient.invalidateQueries({ queryKey: ["/api/instructor/announcements"] });
    },
    onError: () => {
      toast({
        title: "Failed to send",
        description: "Could not send the announcement. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/instructor/announcements/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Announcement deleted",
        description: "The announcement has been removed.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/instructor/announcements"] });
    },
    onError: () => {
      toast({
        title: "Failed to delete",
        description: "Could not delete the announcement. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSend = () => {
    if (!title.trim() || !message.trim() || !selectedCohort) {
      toast({
        title: "Missing fields",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    const cohort = cohorts?.find((c) => c.id === selectedCohort);
    createMutation.mutate({
      title,
      message,
      cohortId: selectedCohort,
      cohortName: cohort?.name || "Unknown Cohort",
    });
  };

  const handleDelete = () => {
    if (selectedAnnouncement) {
      deleteMutation.mutate(selectedAnnouncement.id);
    }
    setIsDeleteOpen(false);
    setSelectedAnnouncement(null);
  };

  const statusColors = {
    sent: "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300",
    draft: "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300",
    scheduled: "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300",
  };

  const allAnnouncements = announcements || [];

  if (isError) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="Announcements" />
        <main className="flex-1 flex items-center justify-center p-6">
          <Card className="p-8 text-center max-w-md">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Failed to load announcements</h3>
            <p className="text-muted-foreground">Please try refreshing the page or contact support.</p>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Announcements" />

      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-muted-foreground">
            Send announcements to your cohorts
          </p>
          <Dialog open={isComposeOpen} onOpenChange={setIsComposeOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2" data-testid="button-compose">
                <Plus className="h-4 w-4" />
                New Announcement
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>New Announcement</DialogTitle>
                <DialogDescription>
                  Send an announcement to learners in a cohort
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Cohort</label>
                  <Select value={selectedCohort} onValueChange={setSelectedCohort}>
                    <SelectTrigger data-testid="select-cohort">
                      <SelectValue placeholder="Select a cohort" />
                    </SelectTrigger>
                    <SelectContent>
                      {cohorts?.map((cohort) => (
                        <SelectItem key={cohort.id} value={cohort.id}>
                          <span className="flex items-center gap-2"><UsersRound className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{cohort.name}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">Title</label>
                  <Input
                    placeholder="Announcement title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    data-testid="input-title"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">Message</label>
                  <Textarea
                    placeholder="Write your announcement here..."
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    data-testid="textarea-message"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsComposeOpen(false)}>
                  Cancel
                </Button>
                <Button className="gap-2" onClick={handleSend} disabled={createMutation.isPending} data-testid="button-send">
                  <Send className="h-4 w-4" />
                  {createMutation.isPending ? "Sending..." : "Send Now"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-20" />
              ))}
            </div>
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-28" />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <Megaphone className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{allAnnouncements.length}</p>
                    <p className="text-sm text-muted-foreground">Total Announcements</p>
                  </div>
                </div>
              </Card>
              <Card className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
                    <Send className="h-5 w-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">
                      {allAnnouncements.filter((a) => a.status === "sent").length}
                    </p>
                    <p className="text-sm text-muted-foreground">Sent</p>
                  </div>
                </div>
              </Card>
              <Card className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
                    <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">
                      {new Set(allAnnouncements.map(a => a.cohortName)).size}
                    </p>
                    <p className="text-sm text-muted-foreground">Cohorts Reached</p>
                  </div>
                </div>
              </Card>
            </div>

            <div className="space-y-4">
              {allAnnouncements.length === 0 ? (
                <Card className="p-8 text-center">
                  <Megaphone className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No announcements yet</h3>
                  <p className="text-muted-foreground mb-4">
                    Create your first announcement to communicate with your learners.
                  </p>
                  <Button onClick={() => setIsComposeOpen(true)}>
                    Create Announcement
                  </Button>
                </Card>
              ) : (
                allAnnouncements.map((announcement) => (
                  <Card key={announcement.id} className="p-5" data-testid={`announcement-${announcement.id}`}>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <h3 className="font-semibold">{announcement.title}</h3>
                          <Badge className={statusColors[announcement.status]}>
                            {announcement.status}
                          </Badge>
                        </div>
                        <p className="text-muted-foreground mb-4 line-clamp-2">
                          {announcement.message}
                        </p>
                        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Users className="h-4 w-4" />
                            {announcement.cohortName}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {formatDistanceToNow(new Date(announcement.sentAt), { addSuffix: true })}
                          </span>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setSelectedAnnouncement(announcement);
                          setIsDeleteOpen(true);
                        }}
                        data-testid={`button-delete-${announcement.id}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </Card>
                ))
              )}
            </div>
          </>
        )}

        <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Announcement</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this announcement? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDelete}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                data-testid="button-confirm-delete"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </main>
    </div>
  );
}
