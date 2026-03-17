import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Database,
  Mail,
  HardDrive,
  Brain,
  KeyRound,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";

type HealthStatus = "healthy" | "degraded" | "down";

interface SystemHealth {
  database: HealthStatus;
  fileStorage: HealthStatus;
  email: HealthStatus;
  ai: HealthStatus;
  sessionStore: HealthStatus;
  storageProvider: string;
}

interface ServiceInfo {
  id: string;
  name: string;
  description: string;
  icon: typeof Database;
  category: string;
  healthKey: keyof Omit<SystemHealth, "storageProvider">;
  details: (health: SystemHealth | undefined) => string;
}

const services: ServiceInfo[] = [
  {
    id: "postgres",
    name: "PostgreSQL Database",
    description: "Primary data store — users, courses, enrollments, content, and analytics",
    icon: Database,
    category: "Core Infrastructure",
    healthKey: "database",
    details: () => "Drizzle ORM · Connection pool (max 50) · Schema: learnhub",
  },
  {
    id: "session-store",
    name: "Session Store",
    description: "Server-side session management backed by PostgreSQL (connect-pg-simple)",
    icon: KeyRound,
    category: "Core Infrastructure",
    healthKey: "sessionStore",
    details: () => "12h max session · 30min idle timeout · Concurrent session control",
  },
  {
    id: "file-storage",
    name: "File Storage",
    description: "Media library, SCORM packages, avatars, and TTS audio files",
    icon: HardDrive,
    category: "Storage",
    healthKey: "fileStorage",
    details: (h) => {
      const provider = h?.storageProvider || "local";
      const labels: Record<string, string> = {
        local: "Local filesystem (./storage)",
        gcs: "Google Cloud Storage",
        s3: "Amazon S3",
        replit: "Replit Object Storage",
      };
      return `Provider: ${labels[provider] || provider}`;
    },
  },
  {
    id: "email",
    name: "Email Service",
    description: "Transactional email for notifications, reminders, and enrollment confirmations",
    icon: Mail,
    category: "Communication",
    healthKey: "email",
    details: () => "Providers: SendGrid · Resend (fallback)",
  },
  {
    id: "ai",
    name: "AI Services (OpenAI)",
    description: "Content generation, taxonomy tagging, badge creation, tips, TTS voice-over",
    icon: Brain,
    category: "AI & Intelligence",
    healthKey: "ai",
    details: () => "GPT-4o-mini · TTS (Nova voice) · JSON structured output",
  },
];

const statusConfig = {
  healthy: {
    color: "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300",
    icon: CheckCircle2,
    label: "Healthy",
  },
  degraded: {
    color: "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300",
    icon: AlertTriangle,
    label: "Degraded",
  },
  down: {
    color: "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300",
    icon: XCircle,
    label: "Down",
  },
};

export default function Integrations() {
  const { data: health, isLoading, refetch, dataUpdatedAt } = useQuery<SystemHealth>({
    queryKey: ["/api/admin/health"],
    refetchInterval: 30_000,
  });

  const healthyCt = health
    ? Object.entries(health).filter(([k, v]) => k !== "storageProvider" && v === "healthy").length
    : 0;
  const degradedCt = health
    ? Object.entries(health).filter(([k, v]) => k !== "storageProvider" && v === "degraded").length
    : 0;
  const downCt = health
    ? Object.entries(health).filter(([k, v]) => k !== "storageProvider" && v === "down").length
    : 0;

  const categories = Array.from(new Set(services.map((s) => s.category)));

  return (
    <div className="flex flex-col h-full">
      <TopBar title="System Services" />

      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-muted-foreground">
            Real-time health status of all LearnHub infrastructure services
          </p>
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => refetch()}
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
                <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{healthyCt}</p>
                <p className="text-sm text-muted-foreground">Healthy</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/30">
                <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{degradedCt}</p>
                <p className="text-sm text-muted-foreground">Degraded</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-red-100 dark:bg-red-900/30">
                <XCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{downCt}</p>
                <p className="text-sm text-muted-foreground">Down</p>
              </div>
            </div>
          </Card>
        </div>

        {categories.map((category) => (
          <div key={category} className="space-y-4">
            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">
              {category}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {services
                .filter((s) => s.category === category)
                .map((service) => {
                  const status = health?.[service.healthKey] || "healthy";
                  const StatusIcon = statusConfig[status].icon;
                  const ServiceIcon = service.icon;
                  return (
                    <Card
                      key={service.id}
                      className="p-5"
                      data-testid={`service-${service.id}`}
                    >
                      <div className="flex items-start gap-4">
                        <div className="p-2 rounded-lg bg-primary/10 shrink-0">
                          <ServiceIcon className="h-6 w-6 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <h4 className="font-semibold">{service.name}</h4>
                            <Badge className={statusConfig[status].color}>
                              <StatusIcon className="h-3 w-3 mr-1" />
                              {statusConfig[status].label}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">
                            {service.description}
                          </p>
                          <p className="text-xs text-muted-foreground/70">
                            {service.details(health)}
                          </p>
                        </div>
                      </div>
                    </Card>
                  );
                })}
            </div>
          </div>
        ))}

        {dataUpdatedAt > 0 && (
          <p className="text-xs text-muted-foreground text-center">
            Last checked: {new Date(dataUpdatedAt).toLocaleTimeString()} · Auto-refreshes every 30s
          </p>
        )}
      </main>
    </div>
  );
}
