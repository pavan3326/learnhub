import { useQuery, useMutation } from "@tanstack/react-query";
import { TopBar } from "@/components/top-bar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Shield, Clock, Users, Save, Loader2, Paintbrush, KeyRound, UserPlus, MessageSquare, Megaphone } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";
import { Textarea } from "@/components/ui/textarea";

interface PlatformSetting {
  key: string;
  value: string;
  updatedBy: string | null;
  updatedAt: string | null;
}

export default function AdminSettings() {
  const { toast } = useToast();

  const { data: settings, isLoading } = useQuery<PlatformSetting[]>({
    queryKey: ["/api/admin/platform-settings"],
  });

  // Session settings
  const [idleTimeout, setIdleTimeout] = useState("30");
  const [absoluteTimeout, setAbsoluteTimeout] = useState("12");
  const [concurrentSessions, setConcurrentSessions] = useState(true);
  const [maxConcurrent, setMaxConcurrent] = useState("3");
  const [warningBefore, setWarningBefore] = useState("5");

  // Branding settings
  const [platformName, setPlatformName] = useState("LearnHub");
  const [supportEmail, setSupportEmail] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#6366f1");

  // Password policy settings
  const [minPasswordLength, setMinPasswordLength] = useState("8");
  const [requireUppercase, setRequireUppercase] = useState(true);
  const [requireNumbers, setRequireNumbers] = useState(true);
  const [requireSpecialChars, setRequireSpecialChars] = useState(false);
  const [passwordExpiryDays, setPasswordExpiryDays] = useState("0");

  // Registration settings
  const [selfRegistration, setSelfRegistration] = useState(false);
  const [defaultRole, setDefaultRole] = useState("learner");
  const [emailVerificationRequired, setEmailVerificationRequired] = useState(true);
  const [approvedDomains, setApprovedDomains] = useState("");

  // NPS Survey settings
  const [npsMinDays, setNpsMinDays] = useState("14");
  const [npsCooldownDays, setNpsCooldownDays] = useState("90");

  // Banner settings
  const [bannerEnabled, setBannerEnabled] = useState(false);
  const [bannerMessage, setBannerMessage] = useState("");
  const [bannerType, setBannerType] = useState("maintenance");
  const [bannerDismissible, setBannerDismissible] = useState(true);

  useEffect(() => {
    if (!settings) return;
    const sMap: Record<string, string> = {};
    settings.forEach((s: PlatformSetting) => { sMap[s.key] = s.value; });
    // Session
    setIdleTimeout(sMap["session.idle_timeout_minutes"] || "30");
    setAbsoluteTimeout(sMap["session.absolute_timeout_hours"] || "12");
    setConcurrentSessions(sMap["session.concurrent_sessions"] !== "false");
    setMaxConcurrent(sMap["session.max_concurrent"] || "3");
    setWarningBefore(sMap["session.warning_before_minutes"] || "5");
    // Branding
    if (sMap["platform.name"]) setPlatformName(sMap["platform.name"]);
    if (sMap["platform.support_email"]) setSupportEmail(sMap["platform.support_email"]);
    if (sMap["platform.primary_color"]) setPrimaryColor(sMap["platform.primary_color"]);
    // Password Policy
    if (sMap["password.min_length"]) setMinPasswordLength(sMap["password.min_length"]);
    if (sMap["password.require_uppercase"] !== undefined) setRequireUppercase(sMap["password.require_uppercase"] === "true");
    if (sMap["password.require_numbers"] !== undefined) setRequireNumbers(sMap["password.require_numbers"] === "true");
    if (sMap["password.require_special_chars"] !== undefined) setRequireSpecialChars(sMap["password.require_special_chars"] === "true");
    if (sMap["password.expiry_days"]) setPasswordExpiryDays(sMap["password.expiry_days"]);
    // Registration
    if (sMap["registration.self_registration"] !== undefined) setSelfRegistration(sMap["registration.self_registration"] === "true");
    if (sMap["registration.default_role"]) setDefaultRole(sMap["registration.default_role"]);
    if (sMap["registration.email_verification"] !== undefined) setEmailVerificationRequired(sMap["registration.email_verification"] === "true");
    if (sMap["registration.approved_domains"]) setApprovedDomains(sMap["registration.approved_domains"]);
    // NPS
    if (sMap["platform.nps.min_days_after_signup"]) setNpsMinDays(sMap["platform.nps.min_days_after_signup"]);
    if (sMap["platform.nps.cooldown_days"]) setNpsCooldownDays(sMap["platform.nps.cooldown_days"]);
    // Banner
    if (sMap["banner.enabled"] !== undefined) setBannerEnabled(sMap["banner.enabled"] === "true");
    if (sMap["banner.message"]) setBannerMessage(sMap["banner.message"]);
    if (sMap["banner.type"]) setBannerType(sMap["banner.type"]);
    if (sMap["banner.dismissible"] !== undefined) setBannerDismissible(sMap["banner.dismissible"] !== "false");
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: async (settingsToSave: { key: string; value: string }[]) => {
      await apiRequest("PUT", "/api/admin/platform-settings", {
        settings: settingsToSave,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/platform-settings"] });
      toast({ title: "Settings saved", description: "Platform settings have been updated." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save settings.", variant: "destructive" });
    },
  });

  const saveSessionSettings = () => {
    saveMutation.mutate([
      { key: "session.idle_timeout_minutes", value: idleTimeout },
      { key: "session.absolute_timeout_hours", value: absoluteTimeout },
      { key: "session.concurrent_sessions", value: String(concurrentSessions) },
      { key: "session.max_concurrent", value: maxConcurrent },
      { key: "session.warning_before_minutes", value: warningBefore },
    ]);
  };

  const saveBrandingSettings = () => {
    saveMutation.mutate([
      { key: "platform.name", value: platformName },
      { key: "platform.support_email", value: supportEmail },
      { key: "platform.primary_color", value: primaryColor },
    ]);
  };

  const savePasswordSettings = () => {
    saveMutation.mutate([
      { key: "password.min_length", value: minPasswordLength },
      { key: "password.require_uppercase", value: String(requireUppercase) },
      { key: "password.require_numbers", value: String(requireNumbers) },
      { key: "password.require_special_chars", value: String(requireSpecialChars) },
      { key: "password.expiry_days", value: passwordExpiryDays },
    ]);
  };

  const saveRegistrationSettings = () => {
    saveMutation.mutate([
      { key: "registration.self_registration", value: String(selfRegistration) },
      { key: "registration.default_role", value: defaultRole },
      { key: "registration.email_verification", value: String(emailVerificationRequired) },
      { key: "registration.approved_domains", value: approvedDomains },
    ]);
  };

  const saveNpsSettings = () => {
    saveMutation.mutate([
      { key: "platform.nps.min_days_after_signup", value: npsMinDays },
      { key: "platform.nps.cooldown_days", value: npsCooldownDays },
    ]);
  };

  const saveBannerSettings = () => {
    saveMutation.mutate([
      { key: "banner.enabled", value: String(bannerEnabled) },
      { key: "banner.message", value: bannerMessage },
      { key: "banner.type", value: bannerType },
      { key: "banner.dismissible", value: String(bannerDismissible) },
    ]);
    queryClient.invalidateQueries({ queryKey: ["/api/public/banner"] });
  };

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Platform Settings" />

      <div className="flex-1 overflow-auto p-4 md:p-6 space-y-6 max-w-3xl">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <Tabs defaultValue="sessions" className="space-y-6">
            <TabsList className="flex flex-wrap h-auto">
              <TabsTrigger value="sessions">Sessions</TabsTrigger>
              <TabsTrigger value="branding">Branding</TabsTrigger>
              <TabsTrigger value="password">Password Policy</TabsTrigger>
              <TabsTrigger value="registration">Registration</TabsTrigger>
              <TabsTrigger value="nps">NPS Survey</TabsTrigger>
              <TabsTrigger value="banner">System Banner</TabsTrigger>
            </TabsList>

            {/* ===== Sessions Tab ===== */}
            <TabsContent value="sessions" className="space-y-6">
            {/* Session Timeouts */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Session Timeouts
                </CardTitle>
                <CardDescription>
                  Control how long user sessions remain active. Changes take effect for new sessions.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="idle-timeout">Idle Timeout (minutes)</Label>
                    <Input
                      id="idle-timeout"
                      type="number"
                      min="5"
                      max="480"
                      value={idleTimeout}
                      onChange={e => setIdleTimeout(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Sessions expire after this period of inactivity (5–480 min)
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="absolute-timeout">Absolute Timeout (hours)</Label>
                    <Input
                      id="absolute-timeout"
                      type="number"
                      min="1"
                      max="72"
                      value={absoluteTimeout}
                      onChange={e => setAbsoluteTimeout(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Maximum session duration regardless of activity (1–72 hr)
                    </p>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="warning-before">Warning Before Expiry (minutes)</Label>
                  <Input
                    id="warning-before"
                    type="number"
                    min="1"
                    max="30"
                    value={warningBefore}
                    onChange={e => setWarningBefore(e.target.value)}
                    className="max-w-[200px]"
                  />
                  <p className="text-xs text-muted-foreground">
                    Show a warning dialog this many minutes before the session expires
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Concurrent Sessions */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Concurrent Sessions
                </CardTitle>
                <CardDescription>
                  Control how many simultaneous sessions a user can have across devices.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Allow Concurrent Sessions</Label>
                    <p className="text-xs text-muted-foreground mt-1">
                      When disabled, each new login will terminate all existing sessions
                    </p>
                  </div>
                  <Switch
                    checked={concurrentSessions}
                    onCheckedChange={setConcurrentSessions}
                  />
                </div>
                {concurrentSessions && (
                  <div className="space-y-2">
                    <Label htmlFor="max-concurrent">Maximum Concurrent Sessions</Label>
                    <Input
                      id="max-concurrent"
                      type="number"
                      min="1"
                      max="10"
                      value={maxConcurrent}
                      onChange={e => setMaxConcurrent(e.target.value)}
                      className="max-w-[200px]"
                    />
                    <p className="text-xs text-muted-foreground">
                      Oldest sessions are terminated when this limit is exceeded (1–10)
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Security Info */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Security Information
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                  <li>Sessions are stored server-side in PostgreSQL</li>
                  <li>Cookies are HTTP-only and secure (SameSite=Lax)</li>
                  <li>Passwords are hashed with bcrypt (12 rounds)</li>
                  <li>All authentication events are logged in the audit trail</li>
                  <li>Session timeout changes are audited</li>
                </ul>
              </CardContent>
            </Card>

            <Separator />

            <div className="flex justify-end pb-6">
              <Button
                onClick={saveSessionSettings}
                disabled={saveMutation.isPending}
                size="lg"
              >
                {saveMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                Save Session Settings
              </Button>
            </div>
            </TabsContent>

            {/* ===== Branding Tab ===== */}
            <TabsContent value="branding" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Paintbrush className="h-5 w-5" />
                    Platform Branding
                  </CardTitle>
                  <CardDescription>
                    Customize the platform name and appearance for your organization.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="platform-name">Platform Name</Label>
                    <Input
                      id="platform-name"
                      value={platformName}
                      onChange={e => setPlatformName(e.target.value)}
                      placeholder="LearnHub"
                    />
                    <p className="text-xs text-muted-foreground">
                      Displayed in the browser title bar and emails
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="support-email">Support Email</Label>
                    <Input
                      id="support-email"
                      type="email"
                      value={supportEmail}
                      onChange={e => setSupportEmail(e.target.value)}
                      placeholder="support@example.com"
                    />
                    <p className="text-xs text-muted-foreground">
                      Contact email shown to users for help and support requests
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="primary-color">Primary Color</Label>
                    <div className="flex items-center gap-3">
                      <Input
                        id="primary-color"
                        type="color"
                        value={primaryColor}
                        onChange={e => setPrimaryColor(e.target.value)}
                        className="h-10 w-16 p-1 cursor-pointer"
                      />
                      <Input
                        value={primaryColor}
                        onChange={e => setPrimaryColor(e.target.value)}
                        placeholder="#6366f1"
                        className="max-w-[140px]"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Brand color used for buttons, links, and accents
                    </p>
                  </div>
                </CardContent>
              </Card>

              <div className="flex justify-end pb-6">
                <Button onClick={saveBrandingSettings} disabled={saveMutation.isPending} size="lg">
                  {saveMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  Save Branding
                </Button>
              </div>
            </TabsContent>

            {/* ===== Password Policy Tab ===== */}
            <TabsContent value="password" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <KeyRound className="h-5 w-5" />
                    Password Policy
                  </CardTitle>
                  <CardDescription>
                    Set requirements for user passwords across the platform.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="min-password-length">Minimum Length</Label>
                      <Input
                        id="min-password-length"
                        type="number"
                        min="6"
                        max="32"
                        value={minPasswordLength}
                        onChange={e => setMinPasswordLength(e.target.value)}
                      />
                      <p className="text-xs text-muted-foreground">6–32 characters</p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="password-expiry">Password Expiry (days)</Label>
                      <Input
                        id="password-expiry"
                        type="number"
                        min="0"
                        max="365"
                        value={passwordExpiryDays}
                        onChange={e => setPasswordExpiryDays(e.target.value)}
                      />
                      <p className="text-xs text-muted-foreground">0 = never expires</p>
                    </div>
                  </div>
                  <Separator />
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Require Uppercase Letters</Label>
                        <p className="text-xs text-muted-foreground mt-1">At least one uppercase letter (A–Z)</p>
                      </div>
                      <Switch checked={requireUppercase} onCheckedChange={setRequireUppercase} />
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Require Numbers</Label>
                        <p className="text-xs text-muted-foreground mt-1">At least one numeric digit (0–9)</p>
                      </div>
                      <Switch checked={requireNumbers} onCheckedChange={setRequireNumbers} />
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Require Special Characters</Label>
                        <p className="text-xs text-muted-foreground mt-1">At least one special character (!@#$%...)</p>
                      </div>
                      <Switch checked={requireSpecialChars} onCheckedChange={setRequireSpecialChars} />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="flex justify-end pb-6">
                <Button onClick={savePasswordSettings} disabled={saveMutation.isPending} size="lg">
                  {saveMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  Save Password Policy
                </Button>
              </div>
            </TabsContent>

            {/* ===== Registration Tab ===== */}
            <TabsContent value="registration" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <UserPlus className="h-5 w-5" />
                    User Registration
                  </CardTitle>
                  <CardDescription>
                    Control how new users can register and access the platform.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Self-Registration</Label>
                      <p className="text-xs text-muted-foreground mt-1">
                        Allow users to create their own accounts
                      </p>
                    </div>
                    <Switch checked={selfRegistration} onCheckedChange={setSelfRegistration} />
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Email Verification Required</Label>
                      <p className="text-xs text-muted-foreground mt-1">
                        New users must verify their email before accessing the platform
                      </p>
                    </div>
                    <Switch checked={emailVerificationRequired} onCheckedChange={setEmailVerificationRequired} />
                  </div>
                  <Separator />
                  <div className="space-y-2">
                    <Label>Default Role for New Users</Label>
                    <Select value={defaultRole} onValueChange={setDefaultRole}>
                      <SelectTrigger className="max-w-[200px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="learner">Learner</SelectItem>
                        <SelectItem value="instructor">Instructor</SelectItem>
                        <SelectItem value="cms">CMS Author</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="approved-domains">Approved Email Domains</Label>
                    <Input
                      id="approved-domains"
                      value={approvedDomains}
                      onChange={e => setApprovedDomains(e.target.value)}
                      placeholder="example.com, company.org"
                    />
                    <p className="text-xs text-muted-foreground">
                      Comma-separated list. Leave empty to allow all domains.
                    </p>
                  </div>
                </CardContent>
              </Card>

              <div className="flex justify-end pb-6">
                <Button onClick={saveRegistrationSettings} disabled={saveMutation.isPending} size="lg">
                  {saveMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  Save Registration Settings
                </Button>
              </div>
            </TabsContent>

            {/* ===== NPS Survey Tab ===== */}
            <TabsContent value="nps" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="h-5 w-5" />
                    NPS Survey Timing
                  </CardTitle>
                  <CardDescription>
                    Control when the Net Promoter Score survey banner appears on the learner dashboard.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="nps-min-days">Minimum Days After Signup</Label>
                      <Input
                        id="nps-min-days"
                        type="number"
                        min="0"
                        max="365"
                        value={npsMinDays}
                        onChange={e => setNpsMinDays(e.target.value)}
                      />
                      <p className="text-xs text-muted-foreground">
                        The NPS survey will not appear until this many days after the user's account was created (0–365)
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="nps-cooldown">Cooldown Between Surveys (days)</Label>
                      <Input
                        id="nps-cooldown"
                        type="number"
                        min="7"
                        max="365"
                        value={npsCooldownDays}
                        onChange={e => setNpsCooldownDays(e.target.value)}
                      />
                      <p className="text-xs text-muted-foreground">
                        After a user submits an NPS response, the survey won't reappear for this many days (7–365)
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="flex justify-end pb-6">
                <Button onClick={saveNpsSettings} disabled={saveMutation.isPending} size="lg">
                  {saveMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  Save NPS Settings
                </Button>
              </div>
            </TabsContent>

            {/* ===== System Banner Tab ===== */}
            <TabsContent value="banner" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Megaphone className="h-5 w-5" />
                    System Banner
                  </CardTitle>
                  <CardDescription>
                    Display a persistent banner across the platform to notify users about deployments, maintenance windows, or important announcements.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Enable Banner</Label>
                      <p className="text-xs text-muted-foreground">
                        Toggle the banner on or off for all users instantly
                      </p>
                    </div>
                    <Switch checked={bannerEnabled} onCheckedChange={setBannerEnabled} />
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    <Label htmlFor="banner-type">Banner Type</Label>
                    <Select value={bannerType} onValueChange={setBannerType}>
                      <SelectTrigger className="max-w-[240px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="maintenance">
                          <span className="flex items-center gap-2">🔧 Maintenance</span>
                        </SelectItem>
                        <SelectItem value="warning">
                          <span className="flex items-center gap-2">⚠️ Warning</span>
                        </SelectItem>
                        <SelectItem value="info">
                          <span className="flex items-center gap-2">ℹ️ Informational</span>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Maintenance shows a pulsing orange-red banner, Warning is amber, Info is blue
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="banner-message">Message</Label>
                    <Textarea
                      id="banner-message"
                      placeholder="e.g., We're deploying updates — some features may be briefly unavailable."
                      value={bannerMessage}
                      onChange={e => setBannerMessage(e.target.value)}
                      rows={2}
                      maxLength={200}
                    />
                    <p className="text-xs text-muted-foreground">
                      {bannerMessage.length}/200 characters — keep it short and actionable
                    </p>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Allow Dismiss</Label>
                      <p className="text-xs text-muted-foreground">
                        Let users close the banner. Disable for critical maintenance notices.
                      </p>
                    </div>
                    <Switch checked={bannerDismissible} onCheckedChange={setBannerDismissible} />
                  </div>

                  {bannerEnabled && bannerMessage && (
                    <>
                      <Separator />
                      <div className="space-y-2">
                        <Label className="text-xs uppercase text-muted-foreground tracking-wide">Preview</Label>
                        <div className={`rounded-md text-white px-4 py-2 text-sm flex items-center justify-center gap-2 ${
                          bannerType === "maintenance" ? "bg-gradient-to-r from-orange-500 to-red-500" :
                          bannerType === "warning" ? "bg-amber-500" : "bg-blue-600"
                        }`}>
                          {bannerType === "maintenance" ? "🔧" : bannerType === "warning" ? "⚠️" : "ℹ️"}
                          <span className="font-medium">{bannerMessage}</span>
                          {bannerType === "maintenance" && (
                            <span className="ml-1 inline-flex h-2 w-2 rounded-full bg-white animate-pulse" />
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              <div className="flex justify-end pb-6">
                <Button onClick={saveBannerSettings} disabled={saveMutation.isPending} size="lg">
                  {saveMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  {bannerEnabled ? "Activate Banner" : "Save Banner Settings"}
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  );
}
