import { useQuery, useMutation } from "@tanstack/react-query";
import { TopBar } from "@/components/top-bar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Shield, Clock, Users, Save, Loader2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";

interface PlatformSetting {
  key: string;
  value: string;
  updatedBy: string | null;
  updatedAt: string | null;
}

export default function AdminSettings() {
  const { toast } = useToast();

  const { data: settings, isLoading } = useQuery<PlatformSetting[]>({
    queryKey: ["/api/admin/platform-settings?prefix=session."],
  });

  const [idleTimeout, setIdleTimeout] = useState("30");
  const [absoluteTimeout, setAbsoluteTimeout] = useState("12");
  const [concurrentSessions, setConcurrentSessions] = useState(true);
  const [maxConcurrent, setMaxConcurrent] = useState("3");
  const [warningBefore, setWarningBefore] = useState("5");

  useEffect(() => {
    if (!settings) return;
    const sMap: Record<string, string> = {};
    settings.forEach((s: PlatformSetting) => { sMap[s.key] = s.value; });
    setIdleTimeout(sMap["session.idle_timeout_minutes"] || "30");
    setAbsoluteTimeout(sMap["session.absolute_timeout_hours"] || "12");
    setConcurrentSessions(sMap["session.concurrent_sessions"] !== "false");
    setMaxConcurrent(sMap["session.max_concurrent"] || "3");
    setWarningBefore(sMap["session.warning_before_minutes"] || "5");
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("PUT", "/api/admin/platform-settings", {
        settings: [
          { key: "session.idle_timeout_minutes", value: idleTimeout },
          { key: "session.absolute_timeout_hours", value: absoluteTimeout },
          { key: "session.concurrent_sessions", value: String(concurrentSessions) },
          { key: "session.max_concurrent", value: maxConcurrent },
          { key: "session.warning_before_minutes", value: warningBefore },
        ],
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/platform-settings"] });
      toast({ title: "Settings saved", description: "Session management settings have been updated." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save settings.", variant: "destructive" });
    },
  });

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Platform Settings" />

      <div className="flex-1 overflow-auto p-6 space-y-6 max-w-3xl">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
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
                onClick={() => saveMutation.mutate()}
                disabled={saveMutation.isPending}
                size="lg"
              >
                {saveMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                Save Settings
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
