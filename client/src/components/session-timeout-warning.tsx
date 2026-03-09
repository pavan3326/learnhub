import { useEffect, useRef, useState, useCallback } from "react";
import { useAuth } from "@/lib/auth-context";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Clock, AlertTriangle } from "lucide-react";

interface SessionInfo {
  loginAt: number;
  lastActivity: number;
  idleTimeoutMs: number;
  absoluteTimeoutMs: number;
  warningBeforeMs: number;
}

export function SessionTimeoutWarning() {
  const { user, logout } = useAuth();
  const [showWarning, setShowWarning] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [reason, setReason] = useState<"idle" | "absolute">("idle");
  const sessionInfoRef = useRef<SessionInfo | null>(null);
  const lastLocalActivity = useRef(Date.now());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Track user activity locally
  useEffect(() => {
    if (!user) return;
    const update = () => { lastLocalActivity.current = Date.now(); };
    const events = ["mousedown", "keydown", "scroll", "touchstart"] as const;
    events.forEach(e => document.addEventListener(e, update, { passive: true }));
    return () => { events.forEach(e => document.removeEventListener(e, update)); };
  }, [user]);

  const fetchSessionInfo = useCallback(async (): Promise<SessionInfo | "expired" | null> => {
    try {
      const res = await fetch("/api/auth/session-info", { credentials: "include" });
      if (res.status === 401) return "expired";
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }, []);

  const extendSession = useCallback(async () => {
    try {
      await fetch("/api/auth/extend-session", { method: "POST", credentials: "include" });
      setShowWarning(false);
      if (countdownRef.current) clearInterval(countdownRef.current);
    } catch {
      // If extend fails, session may already be expired
    }
  }, []);

  const handleLogout = useCallback(() => {
    setShowWarning(false);
    if (countdownRef.current) clearInterval(countdownRef.current);
    logout();
  }, [logout]);

  // Main polling timer  
  useEffect(() => {
    if (!user) return;

    const check = async () => {
      const info = await fetchSessionInfo();
      if (info === "expired") {
        // Server already destroyed the session — log out immediately
        handleLogout();
        return;
      }
      if (!info) return; // network error or non-auth failure
      sessionInfoRef.current = info;

      const now = Date.now();
      const idleExpiresAt = info.lastActivity + info.idleTimeoutMs;
      const absoluteExpiresAt = info.loginAt + info.absoluteTimeoutMs;
      const warningMs = info.warningBeforeMs;

      // Determine which timeout fires first
      const nextExpiry = Math.min(idleExpiresAt, absoluteExpiresAt);
      const expiryReason = idleExpiresAt <= absoluteExpiresAt ? "idle" : "absolute";
      const timeLeft = nextExpiry - now;

      if (timeLeft <= 0) {
        // Already expired — server will reject next request; log out cleanly
        handleLogout();
        return;
      }

      if (timeLeft <= warningMs && !showWarning) {
        setReason(expiryReason);
        setCountdown(Math.ceil(timeLeft / 1000));
        setShowWarning(true);

        // Start countdown
        if (countdownRef.current) clearInterval(countdownRef.current);
        const end = now + timeLeft;
        countdownRef.current = setInterval(() => {
          const remaining = Math.ceil((end - Date.now()) / 1000);
          if (remaining <= 0) {
            if (countdownRef.current) clearInterval(countdownRef.current);
            handleLogout();
          } else {
            setCountdown(remaining);
          }
        }, 1000);
      }
    };

    check();
    timerRef.current = setInterval(check, 30_000); // poll every 30 seconds

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, [user, fetchSessionInfo, handleLogout, showWarning]);

  if (!user || !showWarning) return null;

  const minutes = Math.floor(countdown / 60);
  const seconds = countdown % 60;
  const timeString = minutes > 0
    ? `${minutes}m ${seconds.toString().padStart(2, "0")}s`
    : `${seconds}s`;

  return (
    <Dialog open={showWarning} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md" onPointerDownOutside={e => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-amber-600">
            <AlertTriangle className="h-5 w-5" />
            Session Expiring Soon
          </DialogTitle>
          <DialogDescription>
            {reason === "idle"
              ? "Your session will expire due to inactivity."
              : "Your session will expire as it has reached the maximum duration."}
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center justify-center py-6">
          <div className="flex items-center gap-3 rounded-lg bg-amber-50 px-6 py-4 border border-amber-200">
            <Clock className="h-8 w-8 text-amber-600" />
            <div>
              <p className="text-sm text-amber-700 font-medium">Time remaining</p>
              <p className="text-2xl font-bold text-amber-900 tabular-nums">{timeString}</p>
            </div>
          </div>
        </div>
        <DialogFooter className="flex gap-2 sm:gap-0">
          <Button variant="outline" onClick={handleLogout}>
            Log Out Now
          </Button>
          {reason === "idle" && (
            <Button onClick={extendSession}>
              Continue Working
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
