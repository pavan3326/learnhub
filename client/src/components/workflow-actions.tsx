import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Send, 
  CheckCircle, 
  Archive, 
  RotateCcw, 
  Zap,
  FileEdit,
  Eye,
  AlertCircle
} from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface WorkflowTransition {
  from: string;
  to: string;
  requiredCapability: string;
  label: string;
  description: string;
}

interface UserCapabilities {
  canCreate: boolean;
  canEdit: boolean;
  canReview: boolean;
  canApprove: boolean;
  canPublish: boolean;
  canDelete: boolean;
  canAssignRoles: boolean;
  roles: string[];
  isAdmin: boolean;
}

interface WorkflowTransitionsResponse {
  currentStatus: string;
  availableTransitions: WorkflowTransition[];
  capabilities: UserCapabilities;
  quickPublishEnabled: boolean;
  productId: string;
}

interface WorkflowActionsProps {
  productId: string;
  onStatusChange?: () => void;
}

const statusColors: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  in_review: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  published: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  archived: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
};

const getTransitionIcon = (to: string) => {
  switch (to) {
    case "in_review":
      return <Send className="h-4 w-4" />;
    case "published":
      return <CheckCircle className="h-4 w-4" />;
    case "archived":
      return <Archive className="h-4 w-4" />;
    case "draft":
      return <RotateCcw className="h-4 w-4" />;
    default:
      return <FileEdit className="h-4 w-4" />;
  }
};

const getTransitionVariant = (to: string): "default" | "secondary" | "outline" | "destructive" => {
  switch (to) {
    case "published":
      return "default";
    case "in_review":
      return "secondary";
    case "archived":
      return "destructive";
    default:
      return "outline";
  }
};

export function WorkflowActions({ productId, onStatusChange }: WorkflowActionsProps) {
  const { toast } = useToast();

  const { data, isLoading, refetch } = useQuery<WorkflowTransitionsResponse>({
    queryKey: ["/api/cms/products", productId, "workflow-transitions"],
    enabled: !!productId,
  });

  const statusMutation = useMutation({
    mutationFn: async ({ status, notes }: { status: string; notes?: string }) => {
      const response = await apiRequest("POST", `/api/cms/products/${productId}/status`, {
        status,
        notes,
      }) as Response;
      return response.json();
    },
    onSuccess: (_, variables) => {
      toast({
        title: "Status updated",
        description: `Content moved to ${variables.status.replace("_", " ")}`,
      });
      refetch();
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products"] });
      onStatusChange?.();
    },
    onError: (error: any) => {
      toast({
        title: "Action failed",
        description: error.message || "Could not update status",
        variant: "destructive",
      });
    },
  });

  const quickPublishMutation = useMutation({
    mutationFn: async (enabled: boolean) => {
      const response = await apiRequest("POST", `/api/cms/products/${productId}/quick-publish`, {
        enabled,
      }) as Response;
      return response.json();
    },
    onSuccess: (_, enabled) => {
      toast({
        title: enabled ? "Quick Publish enabled" : "Quick Publish disabled",
        description: enabled 
          ? "Authors can now publish directly without approval" 
          : "Content will require approval before publishing",
      });
      refetch();
    },
    onError: (error: any) => {
      toast({
        title: "Failed to update Quick Publish",
        description: error.message || "Could not change Quick Publish mode",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <Skeleton className="h-5 w-32" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-9 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!data) {
    return null;
  }

  const { currentStatus, availableTransitions, capabilities, quickPublishEnabled } = data;
  const canManageQuickPublish = capabilities.canAssignRoles || capabilities.isAdmin;

  return (
    <Card data-testid="workflow-actions-card">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Zap className="h-4 w-4" />
          Workflow
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Status:</span>
          <Badge 
            className={statusColors[currentStatus] || statusColors.draft}
            data-testid="badge-current-status"
          >
            {currentStatus?.replace("_", " ").toUpperCase()}
          </Badge>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Eye className="h-3 w-3" />
          <span>Your roles: {capabilities.roles.length > 0 ? capabilities.roles.join(", ") : "None"}</span>
          {capabilities.isAdmin && <Badge variant="outline" className="text-xs">Admin</Badge>}
        </div>

        {availableTransitions.length > 0 ? (
          <div className="space-y-2">
            <span className="text-xs text-muted-foreground">Available actions:</span>
            <div className="flex flex-wrap gap-2">
              {availableTransitions.map((transition) => (
                <Button
                  key={`${transition.from}-${transition.to}`}
                  variant={getTransitionVariant(transition.to)}
                  size="sm"
                  onClick={() => statusMutation.mutate({ status: transition.to })}
                  disabled={statusMutation.isPending}
                  data-testid={`button-workflow-${transition.to}`}
                >
                  {getTransitionIcon(transition.to)}
                  <span className="ml-1">{transition.label}</span>
                </Button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
            <AlertCircle className="h-3 w-3" />
            <span>No workflow actions available for your role</span>
          </div>
        )}

        {canManageQuickPublish && (
          <div className="pt-2 border-t">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="quick-publish" className="text-sm">Quick Publish</Label>
                <p className="text-xs text-muted-foreground">
                  Allow direct publishing without approval
                </p>
              </div>
              <Switch
                id="quick-publish"
                checked={quickPublishEnabled}
                onCheckedChange={(checked) => quickPublishMutation.mutate(checked)}
                disabled={quickPublishMutation.isPending}
                data-testid="switch-quick-publish"
              />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function WorkflowStatusBadge({ status }: { status: string }) {
  return (
    <Badge 
      className={statusColors[status] || statusColors.draft}
      data-testid={`badge-status-${status}`}
    >
      {status?.replace("_", " ").toUpperCase()}
    </Badge>
  );
}
