import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Settings,
  ExternalLink,
  RefreshCw,
  Database,
  Mail,
  Cloud,
  Lock,
  Webhook,
} from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

interface Integration {
  id: string;
  name: string;
  description: string;
  icon: typeof Database;
  category: string;
  status: "connected" | "disconnected" | "error";
  enabled: boolean;
  lastSync?: string;
  configRequired?: boolean;
}

const integrations: Integration[] = [
  {
    id: "postgres",
    name: "PostgreSQL Database",
    description: "Primary data storage for users, courses, and progress",
    icon: Database,
    category: "Data",
    status: "connected",
    enabled: true,
    lastSync: "Active",
  },
  {
    id: "strapi",
    name: "Strapi CMS",
    description: "Content management system for course content",
    icon: Cloud,
    category: "Content",
    status: "connected",
    enabled: true,
    lastSync: "2 minutes ago",
  },
  {
    id: "email",
    name: "Email Service (SMTP)",
    description: "Send notifications and reminders to users",
    icon: Mail,
    category: "Communication",
    status: "connected",
    enabled: true,
    lastSync: "Active",
  },
  {
    id: "sso",
    name: "Single Sign-On (SAML)",
    description: "Enterprise authentication with your identity provider",
    icon: Lock,
    category: "Authentication",
    status: "disconnected",
    enabled: false,
    configRequired: true,
  },
  {
    id: "webhook",
    name: "Webhooks",
    description: "Send events to external systems",
    icon: Webhook,
    category: "Automation",
    status: "disconnected",
    enabled: false,
    configRequired: true,
  },
];

export default function Integrations() {
  const { toast } = useToast();
  const [integrationList, setIntegrationList] = useState(integrations);
  const [selectedIntegration, setSelectedIntegration] = useState<Integration | null>(null);
  const [isConfigOpen, setIsConfigOpen] = useState(false);

  const handleToggleIntegration = (integrationId: string) => {
    const integration = integrationList.find((i) => i.id === integrationId);
    if (integration?.configRequired && !integration.enabled) {
      setSelectedIntegration(integration);
      setIsConfigOpen(true);
      return;
    }

    setIntegrationList(
      integrationList.map((i) =>
        i.id === integrationId
          ? {
              ...i,
              enabled: !i.enabled,
              status: !i.enabled ? "connected" : "disconnected",
            }
          : i
      )
    );

    toast({
      title: integration?.enabled ? "Integration disabled" : "Integration enabled",
      description: `${integration?.name} has been ${
        integration?.enabled ? "disabled" : "enabled"
      }.`,
    });
  };

  const handleSync = (integrationId: string) => {
    toast({
      title: "Syncing...",
      description: "Synchronization in progress.",
    });

    setTimeout(() => {
      setIntegrationList(
        integrationList.map((i) =>
          i.id === integrationId ? { ...i, lastSync: "Just now" } : i
        )
      );
      toast({
        title: "Sync complete",
        description: "Integration has been synchronized.",
      });
    }, 2000);
  };

  const handleConfigure = () => {
    if (selectedIntegration) {
      setIntegrationList(
        integrationList.map((i) =>
          i.id === selectedIntegration.id
            ? { ...i, enabled: true, status: "connected", lastSync: "Just now" }
            : i
        )
      );
      toast({
        title: "Integration configured",
        description: `${selectedIntegration.name} has been configured and enabled.`,
      });
    }
    setIsConfigOpen(false);
    setSelectedIntegration(null);
  };

  const statusConfig = {
    connected: {
      color: "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300",
      icon: CheckCircle2,
      label: "Connected",
    },
    disconnected: {
      color: "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400",
      icon: XCircle,
      label: "Disconnected",
    },
    error: {
      color: "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300",
      icon: AlertTriangle,
      label: "Error",
    },
  };

  const categories = Array.from(new Set(integrationList.map((i) => i.category)));

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Integrations" />

      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-muted-foreground">
            Connect external services and manage integrations
          </p>
          <Button variant="outline" className="gap-2">
            <Settings className="h-4 w-4" />
            API Settings
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
                <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {integrationList.filter((i) => i.status === "connected").length}
                </p>
                <p className="text-sm text-muted-foreground">Active Integrations</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-gray-100 dark:bg-gray-800">
                <XCircle className="h-5 w-5 text-gray-600 dark:text-gray-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {integrationList.filter((i) => i.status === "disconnected").length}
                </p>
                <p className="text-sm text-muted-foreground">Available to Connect</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-red-100 dark:bg-red-900/30">
                <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {integrationList.filter((i) => i.status === "error").length}
                </p>
                <p className="text-sm text-muted-foreground">Needs Attention</p>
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
              {integrationList
                .filter((i) => i.category === category)
                .map((integration) => {
                  const Icon = integration.icon;
                  const StatusIcon = statusConfig[integration.status].icon;
                  return (
                    <Card
                      key={integration.id}
                      className="p-5"
                      data-testid={`integration-${integration.id}`}
                    >
                      <div className="flex items-start gap-4">
                        <div className="p-2 rounded-lg bg-primary/10 shrink-0">
                          <Icon className="h-6 w-6 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <h4 className="font-semibold">{integration.name}</h4>
                            <Switch
                              checked={integration.enabled}
                              onCheckedChange={() =>
                                handleToggleIntegration(integration.id)
                              }
                              data-testid={`switch-${integration.id}`}
                            />
                          </div>
                          <p className="text-sm text-muted-foreground mb-3">
                            {integration.description}
                          </p>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <Badge className={statusConfig[integration.status].color}>
                              <StatusIcon className="h-3 w-3 mr-1" />
                              {statusConfig[integration.status].label}
                            </Badge>
                            {integration.enabled && integration.lastSync && (
                              <span className="text-xs text-muted-foreground">
                                Last sync: {integration.lastSync}
                              </span>
                            )}
                          </div>
                          {integration.enabled && (
                            <div className="flex gap-2 mt-4">
                              <Button
                                variant="outline"
                                size="sm"
                                className="gap-1"
                                onClick={() => handleSync(integration.id)}
                                data-testid={`button-sync-${integration.id}`}
                              >
                                <RefreshCw className="h-3 w-3" />
                                Sync
                              </Button>
                              <Button variant="ghost" size="sm" className="gap-1">
                                <ExternalLink className="h-3 w-3" />
                                Configure
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                })}
            </div>
          </div>
        ))}

        <Dialog open={isConfigOpen} onOpenChange={setIsConfigOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Configure {selectedIntegration?.name}</DialogTitle>
              <DialogDescription>
                Enter the required configuration to enable this integration.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              {selectedIntegration?.id === "sso" && (
                <>
                  <div>
                    <label className="text-sm font-medium mb-2 block">
                      Identity Provider URL
                    </label>
                    <Input placeholder="https://your-idp.com/saml" />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-2 block">
                      Entity ID
                    </label>
                    <Input placeholder="urn:learnhub:sp" />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-2 block">
                      Certificate
                    </label>
                    <Input placeholder="Paste your X.509 certificate" />
                  </div>
                </>
              )}
              {selectedIntegration?.id === "webhook" && (
                <>
                  <div>
                    <label className="text-sm font-medium mb-2 block">
                      Webhook URL
                    </label>
                    <Input placeholder="https://your-app.com/webhook" />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-2 block">
                      Secret Key
                    </label>
                    <Input type="password" placeholder="Enter secret key" />
                  </div>
                </>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsConfigOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleConfigure} data-testid="button-save-config">
                Save & Enable
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
