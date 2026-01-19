import { useAuth } from "@/lib/auth-context";
import { useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { User, Bell, Shield, Settings, Database, Workflow, Globe, Camera, ChevronRight, FileCheck, Award, Image, MessageSquare } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const profileSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email"),
  username: z.string().min(3, "Username must be at least 3 characters"),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type ProfileForm = z.infer<typeof profileSchema>;
type PasswordForm = z.infer<typeof passwordSchema>;

export default function CMSSettings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [publishNotifications, setPublishNotifications] = useState(true);
  const [reviewNotifications, setReviewNotifications] = useState(true);

  // Dialog states
  const [workflowDialogOpen, setWorkflowDialogOpen] = useState(false);
  const [permissionsDialogOpen, setPermissionsDialogOpen] = useState(false);
  const [schemaDialogOpen, setSchemaDialogOpen] = useState(false);
  const [publishingDialogOpen, setPublishingDialogOpen] = useState(false);
  const [assessmentDialogOpen, setAssessmentDialogOpen] = useState(false);
  const [credentialDialogOpen, setCredentialDialogOpen] = useState(false);
  const [mediaDialogOpen, setMediaDialogOpen] = useState(false);
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);

  // Workflow settings state
  const [requireApproval, setRequireApproval] = useState(true);
  const [autoArchiveDays, setAutoArchiveDays] = useState("90");
  const [draftAutoSave, setDraftAutoSave] = useState(true);

  // Permissions settings state
  const [authorCanPublish, setAuthorCanPublish] = useState(false);
  const [reviewerCanEdit, setReviewerCanEdit] = useState(true);
  const [adminOnlyDelete, setAdminOnlyDelete] = useState(true);

  // Schema settings state
  const [allowCustomFields, setAllowCustomFields] = useState(true);
  const [enforceTemplates, setEnforceTemplates] = useState(false);
  const [defaultContentType, setDefaultContentType] = useState("article");

  // Publishing settings state
  const [scheduleEnabled, setScheduleEnabled] = useState(true);
  const [requirePreview, setRequirePreview] = useState(true);
  const [publishChannel, setPublishChannel] = useState("all");

  // System config toggles
  const [contentVersioning, setContentVersioning] = useState(true);
  const [workflowLogging, setWorkflowLogging] = useState(true);
  const [contentReuse, setContentReuse] = useState(true);

  // Assessment settings state
  const [defaultTimeLimit, setDefaultTimeLimit] = useState("30");
  const [defaultMaxAttempts, setDefaultMaxAttempts] = useState("3");
  const [defaultPassScore, setDefaultPassScore] = useState("70");
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [shuffleOptions, setShuffleOptions] = useState(true);
  const [showResultsMode, setShowResultsMode] = useState("after_submit");

  // Credential settings state
  const [autoIssueCertificates, setAutoIssueCertificates] = useState(true);
  const [autoIssueBadges, setAutoIssueBadges] = useState(true);
  const [certExpiryEnabled, setCertExpiryEnabled] = useState(false);
  const [defaultValidityDays, setDefaultValidityDays] = useState("365");

  // Media library settings state
  const [maxFileSizeMB, setMaxFileSizeMB] = useState("50");
  const [allowedImageTypes, setAllowedImageTypes] = useState(true);
  const [allowedVideoTypes, setAllowedVideoTypes] = useState(true);
  const [allowedDocumentTypes, setAllowedDocumentTypes] = useState(true);
  const [requireAltText, setRequireAltText] = useState(true);

  // Review settings state
  const [requireResolvedComments, setRequireResolvedComments] = useState(true);
  const [autoAssignReviewers, setAutoAssignReviewers] = useState(false);
  const [defaultReviewPriority, setDefaultReviewPriority] = useState("normal");
  const [blockersPreventsPublish, setBlockersPreventsPublish] = useState(true);

  const profileForm = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || "",
      email: user?.email || "",
      username: user?.username || "",
    },
  });

  const passwordForm = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: ProfileForm) => {
      return apiRequest("PUT", `/api/users/${user?.id}/profile`, data);
    },
    onSuccess: () => {
      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update profile. Please try again.",
        variant: "destructive",
      });
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async (data: PasswordForm) => {
      return apiRequest("POST", `/api/users/${user?.id}/change-password`, {
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
    },
    onSuccess: () => {
      passwordForm.reset();
      toast({
        title: "Password changed",
        description: "Your password has been changed successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to change password. Check your current password.",
        variant: "destructive",
      });
    },
  });

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const handleSaveSettings = (settingName: string) => {
    toast({
      title: "Settings saved",
      description: `${settingName} settings have been updated.`,
    });
  };

  return (
    <div className="flex flex-col h-full" data-testid="cms-settings">
      <div className="flex-1 overflow-auto p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold" data-testid="text-page-title">CMS Settings</h1>
          <p className="text-muted-foreground">Manage your profile and CMS preferences</p>
        </div>

        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList data-testid="settings-tabs">
            <TabsTrigger value="profile" data-testid="tab-profile">Profile</TabsTrigger>
            <TabsTrigger value="notifications" data-testid="tab-notifications">Notifications</TabsTrigger>
            <TabsTrigger value="system" data-testid="tab-system">System</TabsTrigger>
          </TabsList>

          <TabsContent value="profile" className="space-y-6">
            <Card className="p-6">
              <div className="flex items-center gap-2 mb-6">
                <User className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-semibold">Profile Information</h2>
              </div>

              <div className="flex items-center gap-6 mb-6">
                <div className="relative">
                  <Avatar className="h-20 w-20">
                    <AvatarImage src={user?.avatarUrl || undefined} />
                    <AvatarFallback className="text-xl">
                      {user?.name ? getInitials(user.name) : "U"}
                    </AvatarFallback>
                  </Avatar>
                  <Button
                    size="icon"
                    variant="secondary"
                    className="absolute -bottom-1 -right-1 h-8 w-8 rounded-full"
                    data-testid="button-change-avatar"
                  >
                    <Camera className="h-4 w-4" />
                  </Button>
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">{user?.name}</h3>
                  <p className="text-sm text-muted-foreground">{user?.email}</p>
                  <p className="text-sm text-muted-foreground capitalize">{user?.role}</p>
                </div>
              </div>

              <Form {...profileForm}>
                <form onSubmit={profileForm.handleSubmit((d) => updateProfileMutation.mutate(d))} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={profileForm.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full Name</FormLabel>
                          <FormControl>
                            <Input {...field} data-testid="input-cms-settings-name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={profileForm.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input type="email" {...field} data-testid="input-cms-settings-email" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={profileForm.control}
                    name="username"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Username</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-cms-settings-username" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      disabled={updateProfileMutation.isPending}
                      data-testid="button-save-profile"
                    >
                      {updateProfileMutation.isPending ? "Saving..." : "Save Changes"}
                    </Button>
                  </div>
                </form>
              </Form>
            </Card>

            <Card className="p-6">
              <div className="flex items-center gap-2 mb-6">
                <Shield className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-semibold">Security</h2>
              </div>

              <Form {...passwordForm}>
                <form onSubmit={passwordForm.handleSubmit((d) => changePasswordMutation.mutate(d))} className="space-y-4">
                  <FormField
                    control={passwordForm.control}
                    name="currentPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Current Password</FormLabel>
                        <FormControl>
                          <Input type="password" placeholder="Enter current password" {...field} data-testid="input-current-password" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={passwordForm.control}
                      name="newPassword"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>New Password</FormLabel>
                          <FormControl>
                            <Input type="password" placeholder="Enter new password" {...field} data-testid="input-new-password" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={passwordForm.control}
                      name="confirmPassword"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Confirm Password</FormLabel>
                          <FormControl>
                            <Input type="password" placeholder="Confirm new password" {...field} data-testid="input-confirm-password" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      variant="outline"
                      disabled={changePasswordMutation.isPending}
                      data-testid="button-change-password"
                    >
                      {changePasswordMutation.isPending ? "Changing..." : "Change Password"}
                    </Button>
                  </div>
                </form>
              </Form>
            </Card>
          </TabsContent>

          <TabsContent value="notifications" className="space-y-6">
            <Card className="p-6">
              <div className="flex items-center gap-2 mb-6">
                <Bell className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-semibold">Notification Preferences</h2>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium">Email Notifications</p>
                    <p className="text-sm text-muted-foreground">
                      Receive email updates about content changes
                    </p>
                  </div>
                  <Switch
                    checked={emailNotifications}
                    onCheckedChange={setEmailNotifications}
                    data-testid="switch-email-notifications"
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium">Publish Notifications</p>
                    <p className="text-sm text-muted-foreground">
                      Get notified when content is published or scheduled
                    </p>
                  </div>
                  <Switch
                    checked={publishNotifications}
                    onCheckedChange={setPublishNotifications}
                    data-testid="switch-publish-notifications"
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium">Review Notifications</p>
                    <p className="text-sm text-muted-foreground">
                      Be notified when content requires your review
                    </p>
                  </div>
                  <Switch
                    checked={reviewNotifications}
                    onCheckedChange={setReviewNotifications}
                    data-testid="switch-review-notifications"
                  />
                </div>
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="system" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <Card 
                className="hover-elevate cursor-pointer" 
                onClick={() => setWorkflowDialogOpen(true)}
                data-testid="card-workflow-settings"
              >
                <div className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Workflow className="h-5 w-5 text-primary" />
                      <h3 className="font-semibold">Workflow Settings</h3>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">
                    Configure content approval workflows
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Define custom workflow states and approval processes for your content.
                  </p>
                </div>
              </Card>

              <Card 
                className="hover-elevate cursor-pointer" 
                onClick={() => setPermissionsDialogOpen(true)}
                data-testid="card-permissions-settings"
              >
                <div className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Shield className="h-5 w-5 text-primary" />
                      <h3 className="font-semibold">Permissions</h3>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">
                    Manage content access permissions
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Control who can create, edit, review, and publish content.
                  </p>
                </div>
              </Card>

              <Card 
                className="hover-elevate cursor-pointer" 
                onClick={() => setSchemaDialogOpen(true)}
                data-testid="card-schema-settings"
              >
                <div className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Database className="h-5 w-5 text-primary" />
                      <h3 className="font-semibold">Content Schema</h3>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">
                    Manage content types and structures
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Define custom fields and content types for your learning materials.
                  </p>
                </div>
              </Card>

              <Card 
                className="hover-elevate cursor-pointer" 
                onClick={() => setPublishingDialogOpen(true)}
                data-testid="card-publishing-settings"
              >
                <div className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Globe className="h-5 w-5 text-primary" />
                      <h3 className="font-semibold">Publishing</h3>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">
                    Configure publishing settings
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Set up publishing channels, schedules, and distribution rules.
                  </p>
                </div>
              </Card>

              <Card 
                className="hover-elevate cursor-pointer" 
                onClick={() => setAssessmentDialogOpen(true)}
                data-testid="card-assessment-settings"
              >
                <div className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <FileCheck className="h-5 w-5 text-primary" />
                      <h3 className="font-semibold">Assessments</h3>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">
                    Configure assessment defaults
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Set time limits, passing scores, and question behavior.
                  </p>
                </div>
              </Card>

              <Card 
                className="hover-elevate cursor-pointer" 
                onClick={() => setCredentialDialogOpen(true)}
                data-testid="card-credential-settings"
              >
                <div className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Award className="h-5 w-5 text-primary" />
                      <h3 className="font-semibold">Credentials</h3>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">
                    Manage certificates and badges
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Configure automatic issuance and expiration rules.
                  </p>
                </div>
              </Card>

              <Card 
                className="hover-elevate cursor-pointer" 
                onClick={() => setMediaDialogOpen(true)}
                data-testid="card-media-settings"
              >
                <div className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Image className="h-5 w-5 text-primary" />
                      <h3 className="font-semibold">Media Library</h3>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">
                    Configure asset uploads
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Set file size limits and allowed media types.
                  </p>
                </div>
              </Card>

              <Card 
                className="hover-elevate cursor-pointer" 
                onClick={() => setReviewDialogOpen(true)}
                data-testid="card-review-settings"
              >
                <div className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="h-5 w-5 text-primary" />
                      <h3 className="font-semibold">Review Process</h3>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">
                    Configure review comments
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Set comment resolution rules and reviewer assignment.
                  </p>
                </div>
              </Card>
            </div>

            <Card>
              <div className="p-6">
                <div className="flex items-center gap-2 mb-6">
                  <Settings className="h-5 w-5 text-primary" />
                  <h2 className="text-lg font-semibold">System Configuration</h2>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="font-medium">Content Versioning</p>
                      <p className="text-sm text-muted-foreground">Automatically version content on publish</p>
                    </div>
                    <Switch
                      checked={contentVersioning}
                      onCheckedChange={(checked) => {
                        setContentVersioning(checked);
                        toast({ title: "Setting updated", description: `Content versioning ${checked ? 'enabled' : 'disabled'}` });
                      }}
                      data-testid="switch-content-versioning"
                    />
                  </div>
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="font-medium">Workflow Logging</p>
                      <p className="text-sm text-muted-foreground">Track all content state changes</p>
                    </div>
                    <Switch
                      checked={workflowLogging}
                      onCheckedChange={(checked) => {
                        setWorkflowLogging(checked);
                        toast({ title: "Setting updated", description: `Workflow logging ${checked ? 'enabled' : 'disabled'}` });
                      }}
                      data-testid="switch-workflow-logging"
                    />
                  </div>
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="font-medium">Content Reuse</p>
                      <p className="text-sm text-muted-foreground">Allow modules and units to be reused across products</p>
                    </div>
                    <Switch
                      checked={contentReuse}
                      onCheckedChange={(checked) => {
                        setContentReuse(checked);
                        toast({ title: "Setting updated", description: `Content reuse ${checked ? 'enabled' : 'disabled'}` });
                      }}
                      data-testid="switch-content-reuse"
                    />
                  </div>
                </div>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Workflow Settings Dialog */}
      <Dialog open={workflowDialogOpen} onOpenChange={setWorkflowDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Workflow className="h-5 w-5" />
              Workflow Settings
            </DialogTitle>
            <DialogDescription>
              Configure content approval workflows and automation
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Require Approval</Label>
                <p className="text-sm text-muted-foreground">Content must be approved before publishing</p>
              </div>
              <Switch checked={requireApproval} onCheckedChange={setRequireApproval} data-testid="switch-require-approval" />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <Label>Auto-save Drafts</Label>
                <p className="text-sm text-muted-foreground">Automatically save drafts while editing</p>
              </div>
              <Switch checked={draftAutoSave} onCheckedChange={setDraftAutoSave} data-testid="switch-draft-autosave" />
            </div>
            <Separator />
            <div className="space-y-2">
              <Label>Auto-archive After (days)</Label>
              <Select value={autoArchiveDays} onValueChange={setAutoArchiveDays}>
                <SelectTrigger data-testid="select-auto-archive">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">30 days</SelectItem>
                  <SelectItem value="60">60 days</SelectItem>
                  <SelectItem value="90">90 days</SelectItem>
                  <SelectItem value="180">180 days</SelectItem>
                  <SelectItem value="never">Never</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setWorkflowDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => { handleSaveSettings("Workflow"); setWorkflowDialogOpen(false); }} data-testid="button-save-workflow">
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Permissions Dialog */}
      <Dialog open={permissionsDialogOpen} onOpenChange={setPermissionsDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Permissions
            </DialogTitle>
            <DialogDescription>
              Control who can create, edit, review, and publish content
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Authors Can Publish</Label>
                <p className="text-sm text-muted-foreground">Allow authors to publish their own content</p>
              </div>
              <Switch checked={authorCanPublish} onCheckedChange={setAuthorCanPublish} data-testid="switch-author-publish" />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <Label>Reviewers Can Edit</Label>
                <p className="text-sm text-muted-foreground">Allow reviewers to make edits during review</p>
              </div>
              <Switch checked={reviewerCanEdit} onCheckedChange={setReviewerCanEdit} data-testid="switch-reviewer-edit" />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <Label>Admin-only Delete</Label>
                <p className="text-sm text-muted-foreground">Only admins can delete published content</p>
              </div>
              <Switch checked={adminOnlyDelete} onCheckedChange={setAdminOnlyDelete} data-testid="switch-admin-delete" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPermissionsDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => { handleSaveSettings("Permissions"); setPermissionsDialogOpen(false); }} data-testid="button-save-permissions">
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Content Schema Dialog */}
      <Dialog open={schemaDialogOpen} onOpenChange={setSchemaDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Content Schema
            </DialogTitle>
            <DialogDescription>
              Define custom fields and content types for learning materials
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Allow Custom Fields</Label>
                <p className="text-sm text-muted-foreground">Enable custom metadata fields on content</p>
              </div>
              <Switch checked={allowCustomFields} onCheckedChange={setAllowCustomFields} data-testid="switch-custom-fields" />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <Label>Enforce Templates</Label>
                <p className="text-sm text-muted-foreground">Require content to follow templates</p>
              </div>
              <Switch checked={enforceTemplates} onCheckedChange={setEnforceTemplates} data-testid="switch-enforce-templates" />
            </div>
            <Separator />
            <div className="space-y-2">
              <Label>Default Content Type</Label>
              <Select value={defaultContentType} onValueChange={setDefaultContentType}>
                <SelectTrigger data-testid="select-default-content-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="article">Article</SelectItem>
                  <SelectItem value="video">Video Lesson</SelectItem>
                  <SelectItem value="interactive">Interactive</SelectItem>
                  <SelectItem value="assessment">Assessment</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSchemaDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => { handleSaveSettings("Content Schema"); setSchemaDialogOpen(false); }} data-testid="button-save-schema">
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Publishing Settings Dialog */}
      <Dialog open={publishingDialogOpen} onOpenChange={setPublishingDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5" />
              Publishing Settings
            </DialogTitle>
            <DialogDescription>
              Configure publishing channels, schedules, and distribution
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Scheduled Publishing</Label>
                <p className="text-sm text-muted-foreground">Allow content to be scheduled for future publication</p>
              </div>
              <Switch checked={scheduleEnabled} onCheckedChange={setScheduleEnabled} data-testid="switch-scheduled-publishing" />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <Label>Require Preview</Label>
                <p className="text-sm text-muted-foreground">Preview content before publishing</p>
              </div>
              <Switch checked={requirePreview} onCheckedChange={setRequirePreview} data-testid="switch-require-preview" />
            </div>
            <Separator />
            <div className="space-y-2">
              <Label>Default Publish Channel</Label>
              <Select value={publishChannel} onValueChange={setPublishChannel}>
                <SelectTrigger data-testid="select-publish-channel">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Channels</SelectItem>
                  <SelectItem value="web">Web Only</SelectItem>
                  <SelectItem value="mobile">Mobile Only</SelectItem>
                  <SelectItem value="api">API Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPublishingDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => { handleSaveSettings("Publishing"); setPublishingDialogOpen(false); }} data-testid="button-save-publishing">
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assessment Settings Dialog */}
      <Dialog open={assessmentDialogOpen} onOpenChange={setAssessmentDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileCheck className="h-5 w-5" />
              Assessment Settings
            </DialogTitle>
            <DialogDescription>
              Configure default settings for quizzes and exams
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Default Time Limit (mins)</Label>
                <Select value={defaultTimeLimit} onValueChange={setDefaultTimeLimit}>
                  <SelectTrigger data-testid="select-time-limit">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="15">15 minutes</SelectItem>
                    <SelectItem value="30">30 minutes</SelectItem>
                    <SelectItem value="45">45 minutes</SelectItem>
                    <SelectItem value="60">60 minutes</SelectItem>
                    <SelectItem value="unlimited">Unlimited</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Max Attempts</Label>
                <Select value={defaultMaxAttempts} onValueChange={setDefaultMaxAttempts}>
                  <SelectTrigger data-testid="select-max-attempts">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 attempt</SelectItem>
                    <SelectItem value="2">2 attempts</SelectItem>
                    <SelectItem value="3">3 attempts</SelectItem>
                    <SelectItem value="5">5 attempts</SelectItem>
                    <SelectItem value="unlimited">Unlimited</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Default Passing Score (%)</Label>
              <Select value={defaultPassScore} onValueChange={setDefaultPassScore}>
                <SelectTrigger data-testid="select-pass-score">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="50">50%</SelectItem>
                  <SelectItem value="60">60%</SelectItem>
                  <SelectItem value="70">70%</SelectItem>
                  <SelectItem value="80">80%</SelectItem>
                  <SelectItem value="90">90%</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <Label>Shuffle Questions</Label>
                <p className="text-sm text-muted-foreground">Randomize question order</p>
              </div>
              <Switch checked={shuffleQuestions} onCheckedChange={setShuffleQuestions} data-testid="switch-shuffle-questions" />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Shuffle Options</Label>
                <p className="text-sm text-muted-foreground">Randomize answer options</p>
              </div>
              <Switch checked={shuffleOptions} onCheckedChange={setShuffleOptions} data-testid="switch-shuffle-options" />
            </div>
            <Separator />
            <div className="space-y-2">
              <Label>Show Results</Label>
              <Select value={showResultsMode} onValueChange={setShowResultsMode}>
                <SelectTrigger data-testid="select-show-results">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="immediate">Immediately after each question</SelectItem>
                  <SelectItem value="after_submit">After submission</SelectItem>
                  <SelectItem value="after_review">After instructor review</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssessmentDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => { handleSaveSettings("Assessment"); setAssessmentDialogOpen(false); }} data-testid="button-save-assessment">
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Credential Settings Dialog */}
      <Dialog open={credentialDialogOpen} onOpenChange={setCredentialDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Award className="h-5 w-5" />
              Credential Settings
            </DialogTitle>
            <DialogDescription>
              Configure certificate and badge issuance rules
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Auto-issue Certificates</Label>
                <p className="text-sm text-muted-foreground">Automatically issue when requirements are met</p>
              </div>
              <Switch checked={autoIssueCertificates} onCheckedChange={setAutoIssueCertificates} data-testid="switch-auto-issue-certs" />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Auto-issue Badges</Label>
                <p className="text-sm text-muted-foreground">Automatically issue badges on achievement</p>
              </div>
              <Switch checked={autoIssueBadges} onCheckedChange={setAutoIssueBadges} data-testid="switch-auto-issue-badges" />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <Label>Certificate Expiry</Label>
                <p className="text-sm text-muted-foreground">Enable expiration dates on certificates</p>
              </div>
              <Switch checked={certExpiryEnabled} onCheckedChange={setCertExpiryEnabled} data-testid="switch-cert-expiry" />
            </div>
            {certExpiryEnabled && (
              <div className="space-y-2">
                <Label>Default Validity Period</Label>
                <Select value={defaultValidityDays} onValueChange={setDefaultValidityDays}>
                  <SelectTrigger data-testid="select-validity-days">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="90">90 days</SelectItem>
                    <SelectItem value="180">180 days</SelectItem>
                    <SelectItem value="365">1 year</SelectItem>
                    <SelectItem value="730">2 years</SelectItem>
                    <SelectItem value="1095">3 years</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCredentialDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => { handleSaveSettings("Credential"); setCredentialDialogOpen(false); }} data-testid="button-save-credential">
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Media Library Settings Dialog */}
      <Dialog open={mediaDialogOpen} onOpenChange={setMediaDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Image className="h-5 w-5" />
              Media Library Settings
            </DialogTitle>
            <DialogDescription>
              Configure file upload limits and allowed types
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Maximum File Size</Label>
              <Select value={maxFileSizeMB} onValueChange={setMaxFileSizeMB}>
                <SelectTrigger data-testid="select-max-file-size">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10 MB</SelectItem>
                  <SelectItem value="25">25 MB</SelectItem>
                  <SelectItem value="50">50 MB</SelectItem>
                  <SelectItem value="100">100 MB</SelectItem>
                  <SelectItem value="250">250 MB</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Separator />
            <p className="text-sm font-medium">Allowed File Types</p>
            <div className="flex items-center justify-between">
              <div>
                <Label>Images</Label>
                <p className="text-sm text-muted-foreground">JPG, PNG, GIF, WebP</p>
              </div>
              <Switch checked={allowedImageTypes} onCheckedChange={setAllowedImageTypes} data-testid="switch-allow-images" />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Videos</Label>
                <p className="text-sm text-muted-foreground">MP4, WebM, MOV</p>
              </div>
              <Switch checked={allowedVideoTypes} onCheckedChange={setAllowedVideoTypes} data-testid="switch-allow-videos" />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Documents</Label>
                <p className="text-sm text-muted-foreground">PDF, DOCX, PPTX, XLSX</p>
              </div>
              <Switch checked={allowedDocumentTypes} onCheckedChange={setAllowedDocumentTypes} data-testid="switch-allow-documents" />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <Label>Require Alt Text</Label>
                <p className="text-sm text-muted-foreground">Require alt text for accessibility</p>
              </div>
              <Switch checked={requireAltText} onCheckedChange={setRequireAltText} data-testid="switch-require-alt-text" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMediaDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => { handleSaveSettings("Media Library"); setMediaDialogOpen(false); }} data-testid="button-save-media">
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Review Process Settings Dialog */}
      <Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Review Process Settings
            </DialogTitle>
            <DialogDescription>
              Configure review comments and approval process
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Require Resolved Comments</Label>
                <p className="text-sm text-muted-foreground">All comments must be resolved before publishing</p>
              </div>
              <Switch checked={requireResolvedComments} onCheckedChange={setRequireResolvedComments} data-testid="switch-require-resolved" />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Blockers Prevent Publish</Label>
                <p className="text-sm text-muted-foreground">Blocker-level comments prevent publishing</p>
              </div>
              <Switch checked={blockersPreventsPublish} onCheckedChange={setBlockersPreventsPublish} data-testid="switch-blockers-prevent" />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <Label>Auto-assign Reviewers</Label>
                <p className="text-sm text-muted-foreground">Automatically assign reviewers based on content type</p>
              </div>
              <Switch checked={autoAssignReviewers} onCheckedChange={setAutoAssignReviewers} data-testid="switch-auto-assign" />
            </div>
            <div className="space-y-2">
              <Label>Default Review Priority</Label>
              <Select value={defaultReviewPriority} onValueChange={setDefaultReviewPriority}>
                <SelectTrigger data-testid="select-review-priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReviewDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => { handleSaveSettings("Review Process"); setReviewDialogOpen(false); }} data-testid="button-save-review">
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
