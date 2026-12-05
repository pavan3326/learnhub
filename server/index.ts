import "dotenv/config";
import express, { type Request, Response, NextFunction } from "express";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { registerRoutes } from "./routes";
import { serveStatic } from "./static";
import { createServer } from "http";
import { storage } from "./storage";
import { pool } from "./db";
import { emailService } from "./email-service";

// Extend express-session with our custom fields
declare module "express-session" {
  interface SessionData {
    userId: string;
    loginAt: number;   // absolute login timestamp (ms)
    lastActivity: number; // last request timestamp (ms)
  }
}

const app = express();
const httpServer = createServer(app);

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

// ─── Security Headers (helmet) ───
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        // Dev only: Vite injects an inline React-refresh preamble, which a strict
        // 'self' policy blocks (blank page locally). Production stays strict.
        scriptSrc: process.env.NODE_ENV === "development" ? ["'self'", "'unsafe-inline'"] : ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "blob:", "https:"],
        // Dev only: allow Vite's hot-reload websocket.
        connectSrc: process.env.NODE_ENV === "development" ? ["'self'", "ws:"] : ["'self'"],
        workerSrc: ["'self'", "blob:"], // confetti library uses blob workers
        frameSrc: ["'self'", "blob:"], // SCORM iframes
        mediaSrc: ["'self'", "blob:", "https:"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false, // SCORM iframes need cross-origin
  })
);

// ─── CORS ───
const ALLOWED_ORIGINS = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(",")
  : []; // empty = same-origin only (no cross-origin requests allowed in production)

app.use(
  cors({
    origin: ALLOWED_ORIGINS.length > 0
      ? ALLOWED_ORIGINS
      : false, // false = disallow cross-origin; same-origin requests always work
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// ─── Rate Limiting ───
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 attempts per window
  message: { error: "Too many login attempts. Please try again in 15 minutes." },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use("/api/auth/login", loginLimiter);

// General API rate limiter (generous for normal use)
const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 200, // 200 requests per minute
  standardHeaders: true,
  legacyHeaders: false,
});
app.use("/api/", apiLimiter);

// ─── Body Parsers ───
app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.use(express.urlencoded({ extended: false }));

// ─── Server-Side Sessions (connect-pg-simple) ───
const PgStore = connectPgSimple(session);
const SESSION_SECRET = process.env.SESSION_SECRET || "learnhub-session-secret-change-in-production";
const IS_PRODUCTION = process.env.NODE_ENV === "production";

app.set("trust proxy", 1); // trust first proxy (Nginx / GCP LB)

app.use(
  session({
    store: new PgStore({
      pool,
      tableName: "session",
      createTableIfMissing: true,
      pruneSessionInterval: 60 * 15, // prune expired sessions every 15 minutes
    }),
    secret: SESSION_SECRET,
    name: "learnhub.sid",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: IS_PRODUCTION, // HTTPS only in production
      httpOnly: true, // not accessible via JS
      sameSite: "lax", // CSRF protection
      maxAge: 12 * 60 * 60 * 1000, // 12 hours max (absolute limit, server enforces stricter idle)
    },
    rolling: true, // reset cookie expiry on every request
  })
);

// ─── Global Auth Guard ───
// Protects ALL /api/ routes except explicitly public ones.
// This is a whitelist-based approach — new routes are secure by default.
const PUBLIC_ROUTES = new Set([
  "/api/auth/login",
  "/api/auth/sso/launch",
  "/api/auth/logout",
  "/api/auth/me",
  "/api/admin/health",
  "/api/public/stats",
  "/health",
]);

// Routes that start with these prefixes are public
const PUBLIC_PREFIXES: string[] = [
  // All API routes require auth — no public prefixes needed
];

// In-memory cache for x-user-id header validation (SCORM iframes, API clients)
// Avoids a DB query on every request for non-session auth
const userValidationCache = new Map<string, number>(); // userId → expiry timestamp
const USER_CACHE_TTL = 60_000; // 60 seconds

function isUserCacheValid(userId: string): boolean {
  const expiry = userValidationCache.get(userId);
  if (!expiry) return false;
  if (Date.now() > expiry) {
    userValidationCache.delete(userId);
    return false;
  }
  return true;
}

// ─── Session timeout settings cache ───
let sessionSettings = {
  idleTimeoutMs: 30 * 60 * 1000,        // 30 minutes default
  absoluteTimeoutMs: 12 * 60 * 60 * 1000, // 12 hours default
  warningBeforeMs: 5 * 60 * 1000,        // 5 minutes before expiry
  concurrentSessions: true,
  maxConcurrent: 3,
  lastRefresh: 0,
};

async function refreshSessionSettings() {
  const now = Date.now();
  if (now - sessionSettings.lastRefresh < 60_000) return; // refresh every 60s
  try {
    const settings = await storage.getPlatformSettings("session.");
    const map = new Map(settings.map(s => [s.key, s.value]));
    sessionSettings = {
      idleTimeoutMs: (parseInt(map.get("session.idle_timeout_minutes") || "30") || 30) * 60 * 1000,
      absoluteTimeoutMs: (parseInt(map.get("session.absolute_timeout_hours") || "12") || 12) * 60 * 60 * 1000,
      warningBeforeMs: (parseInt(map.get("session.warning_before_minutes") || "5") || 5) * 60 * 1000,
      concurrentSessions: map.get("session.concurrent_sessions") !== "false",
      maxConcurrent: parseInt(map.get("session.max_concurrent") || "3") || 3,
      lastRefresh: now,
    };
  } catch {
    // keep existing settings on error
  }
}

app.use(async (req: Request, res: Response, next: NextFunction) => {
  // Skip non-API routes (static files, client HTML, health)
  if (!req.path.startsWith("/api/")) return next();

  // Allow explicitly public routes
  if (PUBLIC_ROUTES.has(req.path)) return next();

  // Allow public prefixes
  if (PUBLIC_PREFIXES.some(p => req.path.startsWith(p))) return next();

  // Refresh session settings periodically
  await refreshSessionSettings();

  // Check server-side session first (primary auth)
  const sessionUserId = (req.session as any)?.userId as string | undefined;
  if (sessionUserId) {
    const now = Date.now();
    const loginAt = (req.session as any).loginAt as number | undefined;
    const lastActivity = (req.session as any).lastActivity as number | undefined;

    // Enforce absolute session timeout (force re-auth regardless of activity)
    if (loginAt && (now - loginAt) > sessionSettings.absoluteTimeoutMs) {
      req.session.destroy(() => {});
      return res.status(401).json({ error: "Session expired", reason: "absolute_timeout" });
    }

    // Enforce idle timeout (no activity for N minutes)
    if (lastActivity && (now - lastActivity) > sessionSettings.idleTimeoutMs) {
      req.session.destroy(() => {});
      return res.status(401).json({ error: "Session expired", reason: "idle_timeout" });
    }

    // Update last activity timestamp — but NOT for passive session-check endpoints,
    // otherwise the polling itself prevents the idle timer from ever firing
    const PASSIVE_ROUTES = ["/api/auth/session-info"];
    if (!PASSIVE_ROUTES.includes(req.path)) {
      (req.session as any).lastActivity = now;
    }

    // Inject userId into header so all downstream code works seamlessly
    (req as any).authenticatedUserId = sessionUserId;
    req.headers["x-user-id"] = sessionUserId;
    return next();
  }

  // Fallback: validate x-user-id header against DB — restricted to SCORM paths only
  const SCORM_PATH_PREFIXES = ["/api/scorm/", "/api/learner/scorm-progress"];
  const headerUserId = req.headers["x-user-id"] as string;
  if (headerUserId && SCORM_PATH_PREFIXES.some(p => req.path.startsWith(p))) {
    // Check cache first to avoid DB round-trip
    if (isUserCacheValid(headerUserId)) {
      (req as any).authenticatedUserId = headerUserId;
      return next();
    }
    try {
      const user = await storage.getUser(headerUserId);
      if (user) {
        userValidationCache.set(headerUserId, Date.now() + USER_CACHE_TTL);
        (req as any).authenticatedUserId = headerUserId;
        return next();
      }
    } catch { /* ignore auth parse error */ }
  }

  // No valid auth — reject
  return res.status(401).json({ error: "Authentication required" });
});

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse && process.env.NODE_ENV !== 'production') {
        const body = JSON.stringify(capturedJsonResponse);
        logLine += ` :: ${body.length > 200 ? body.slice(0, 200) + '...' : body}`;
      }

      log(logLine);
    }
  });

  next();
});

// Health check — registered BEFORE DB init so server always responds
app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "learnhub", timestamp: new Date().toISOString() });
});

(async () => {
  // Seed default CMS roles if they don't exist
  try {
    await storage.seedCMSRoles();
    console.log("CMS roles initialized");
  } catch (error) {
    console.error("Failed to seed CMS roles:", error);
  }

  await registerRoutes(httpServer, app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (process.env.NODE_ENV === "production") {
    serveStatic(app);
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || "5000", 10);
  httpServer.listen(
    {
      port,
      host: "0.0.0.0",
      reusePort: process.platform !== "win32",
    },
    () => {
      log(`serving on port ${port}`);

      // Start email queue processor — processes pending emails every 60 seconds
      setInterval(async () => {
        try {
          const result = await emailService.processQueue();
          if (result.sent > 0 || result.failed > 0) {
            log(`Email queue: ${result.sent} sent, ${result.failed} failed`);
          }
        } catch (err) {
          console.error("Email queue processor error:", err);
        }
      }, 60_000);
    },
  );
})();
