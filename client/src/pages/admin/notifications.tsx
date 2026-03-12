import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
  Bell,
  Mail,
  MessageSquare,
  Plus,
  Send,
  Users,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { formatDistanceToNow } from "date-fns";

interface NotificationTemplate {
  id: string;
  name: string;
  subject: string;
  type: "email" | "in-app" | "both";
  trigger: string;
  enabled: boolean;
}

const DEFAULT_TEMPLATES: NotificationTemplate[] = [
  {
    id: "welcome",
    name: "Welcome Email",
    subject: "Welcome to LearnHub!",
    type: "email",
    trigger: "User registration",
    enabled: true,
  },
  {
    id: "course-assigned",
    name: "Course Assignment",
    subject: "New course assigned to you",
    type: "both",
    trigger: "Course enrollment",
    enabled: true,
  },
  {
    id: "due-reminder",
    name: "Due Date Reminder",
    subject: "Course due date approaching",
    type: "both",
    trigger: "7 days before due date",
    enabled: true,
  },
  {
    id: "overdue",
    name: "Overdue Alert",
    subject: "Your course is overdue",
    type: "both",
    trigger: "Past due date",
    enabled: true,
  },
  {
    id: "completion",
    name: "Course Completion",
    subject: "Congratulations on completing your course!",
    type: "email",
    trigger: "Course completion",
    enabled: true,
  },
  {
    id: "weekly-digest",
    name: "Weekly Progress Digest",
    subject: "Your weekly learning summary",
    type: "email",
    trigger: "Weekly (Monday)",
    enabled: false,
  },
];

export default function Notifications() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [composeSubject, setComposeSubject] = useState("");
  const [composeMessage, setComposeMessage] = useState("");
  const [composeRecipients, setComposeRecipients] = useState("all");

  // Load template toggle states from backend
  const { data: templateSettings } = useQuery<Record<string, boolean>>({
    queryKey: ["/api/admin/notification-templates"],
  });

  // Load recent sent email notifications from backend
  const { data: recentHistory, isLoading: historyLoading } = useQuery<any[]>({
    queryKey: ["/api/admin/notification-history"],
  });

  // Merge default templates with server-persisted toggle states
  const templates = DEFAULT_TEMPLATES.map((t) => ({
    ...t,
    enabled: templateSettings?.[t.id] !== undefined ? templateSettings[t.id] : t.enabled,
  }));

  // Toggle template enabled/disabled
  const toggleTemplate = useMutation({
    mutationFn: ({ templateId, enabled }: { templateId: string; enabled: boolean }) =>
      apiRequest("PUT", `/api/admin/notification-templates/${templateId}`, { enabled }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/notification-templates"] });
      toast({ title: "Template updated", description: "Notification settings have been saved." });
    },
  });

  // Broadcast notification
  const broadcastMutation = useMutation({
    mutationFn: (data: { subject: string; message: string; recipients: string }) =>
      apiRequest("POST", "/api/admin/notifications/broadcast", data),
    onSuccess: (result: any) => {
      toast({
        title: "Notification sent",
        description: `Sent to ${result.sentCount} users.`,
      });
      setIsComposeOpen(false);
      setComposeSubject("");
      setComposeMessage("");
      setComposeRecipients("all");
      queryClient.invalidateQueries({ queryKey: ["/api/admin/notification-history"] });
    },
    onError: () => {
      toast({ title: "Failed to send", description: "An error occurred.", variant: "destructive" });
    },
  });

  const handleSendNotification = () => {
    if (!composeSubject.trim() || !composeMessage.trim()) {
      toast({
        title: "Missing fields",
        description: "Please fill in both subject and message.",
        variant: "destructive",
      });
      return;
    }
    broadcastMutation.mutate({
      subject: composeSubject,
      message: composeMessage,
      recipients: composeRecipients,
    });
  };

  const typeColors = {
    email: "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300",
    "in-app": "bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300",
    both: "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300",
  };

  const statusColors: Record<string, string> = {
    sent: "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300",
    delivered: "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300",
    pending: "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300",
    failed: "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300",
  };

  const statusIcons: Record<string, any> = {
    sent: CheckCircle2,
    delivered: CheckCircle2,
    pending: Clock,
    failed: AlertTriangle,
  };

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Notifications" />

      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-muted-foreground">
            Manage notification templates and send announcements
          </p>
          <Dialog open={isComposeOpen} onOpenChange={setIsComposeOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2" data-testid="button-compose">
                <Plus className="h-4 w-4" />
                Compose Notification
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Compose Notification</DialogTitle>
                <DialogDescription>
                  Send a notification to users in your organization
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Recipients</label>
                  <Select value={composeRecipients} onValueChange={setComposeRecipients}>
                    <SelectTrigger data-testid="select-recipients">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Users</SelectItem>
                      <SelectItem value="learners">All Learners</SelectItem>
                      <SelectItem value="instructors">All Instructors</SelectItem>
                      <SelectItem value="admins">All Administrators</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">Subject</label>
                  <Input
                    placeholder="Notification subject"
                    value={composeSubject}
                    onChange={(e) => setComposeSubject(e.target.value)}
                    data-testid="input-subject"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">Message</label>
                  <Textarea
                    placeholder="Write your message here..."
                    rows={5}
                    value={composeMessage}
                    onChange={(e) => setComposeMessage(e.target.value)}
                    data-testid="textarea-message"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsComposeOpen(false)}>
                  Cancel
                </Button>
                <Button
                  className="gap-2"
                  onClick={handleSendNotification}
                  disabled={broadcastMutation.isPending}
                  data-testid="button-send"
                >
                  {broadcastMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Send Notification
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-6">
              <div className="flex items-center gap-2 mb-6">
                <Bell className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-semibold">Notification Templates</h2>
              </div>
              <div className="space-y-4">
                {templates.map((template) => (
                  <div
                    key={template.id}
                    className="flex items-center justify-between p-4 rounded-lg bg-muted/50"
                    data-testid={`template-${template.id}`}
                  >
                    <div className="flex-1 min-w-0 pr-4">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="font-medium">{template.name}</span>
                        <Badge className={typeColors[template.type]}>
                          {template.type === "both" ? (
                            <>
                              <Mail className="h-3 w-3 mr-1" />
                              <MessageSquare className="h-3 w-3" />
                            </>
                          ) : template.type === "email" ? (
                            <Mail className="h-3 w-3 mr-1" />
                          ) : (
                            <MessageSquare className="h-3 w-3 mr-1" />
                          )}
                          {template.type}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Trigger: {template.trigger}
                      </p>
                    </div>
                    <Switch
                      checked={template.enabled}
                      onCheckedChange={() =>
                        toggleTemplate.mutate({
                          templateId: template.id,
                          enabled: !template.enabled,
                        })
                      }
                      data-testid={`switch-${template.id}`}
                    />
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="p-6">
              <div className="flex items-center gap-2 mb-6">
                <Clock className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-semibold">Recent Notifications</h2>
              </div>
              {historyLoading ? (
                <div className="flex items-center justify-center py-6">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : (recentHistory || []).length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No notifications sent yet.
                </p>
              ) : (
                <div className="space-y-4">
                  {(recentHistory || []).slice(0, 10).map((notification: any) => {
                    const status = notification.status || "pending";
                    const StatusIcon = statusIcons[status] || Clock;
                    return (
                      <div key={notification.notificationId} className="space-y-2">
                        <p className="text-sm font-medium line-clamp-2">
                          {notification.subject}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            {notification.recipientEmail}
                          </span>
                          {notification.createdAt && (
                            <span>
                              {formatDistanceToNow(new Date(notification.createdAt), {
                                addSuffix: true,
                              })}
                            </span>
                          )}
                        </div>
                        <Badge className={statusColors[status] || statusColors.pending}>
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {status}
                        </Badge>
                        <Separator className="mt-3" />
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
