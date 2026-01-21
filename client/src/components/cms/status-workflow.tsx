import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  FileCheck,
  Clock,
  AlertCircle,
  Archive,
  ChevronDown,
  Send,
  CheckCircle,
  RotateCcw,
  Zap,
  Shield,
  User,
} from "lucide-react";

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

interface StatusWorkflowProps {
  entityType: "products" | "modules" | "units" | "assessments" | "paths" | "certifications" | "badges";
  entityId: string;
  currentStatus: string;
  queryKey: (string | undefined)[];
}

const STATUS_CONFIG = {
  draft: {
    label: "Draft",
    icon: AlertCircle,
    color: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300",
  },
  in_review: {
    label: "In Review",
    icon: Clock,
    color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  },
  published: {
    label: "Published",
    icon: FileCheck,
    color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  },
  archived: {
    label: "Archived",
    icon: Archive,
    color: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  },
};

const getTransitionIcon = (to: string) => {
  switch (to) {
    case "in_review":
      return Send;
    case "published":
      return CheckCircle;
    case "archived":
      return Archive;
    case "draft":
      return RotateCcw;
    default:
      return AlertCircle;
  }
};

export function StatusBadge({ status }: { status: string }) {
  const config = STATUS_CONFIG[status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.draft;
  const Icon = config.icon;
  
  return (
    <Badge className={config.color} data-testid={`badge-status-${status}`}>
      <Icon className="h-3 w-3 mr-1" />
      {config.label}
    </Badge>
  );
}

export function StatusWorkflow({ entityType, entityId, currentStatus, queryKey }: StatusWorkflowProps) {
  const { toast } = useToast();
  const config = STATUS_CONFIG[currentStatus as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.draft;
  const Icon = config.icon;

  const { data: workflowData, isLoading: loadingWorkflow } = useQuery<WorkflowTransitionsResponse>({
    queryKey: ["/api/cms/products", entityId, "workflow-transitions"],
    enabled: entityType === "products" && !!entityId,
  });

  const updateStatusMutation = useMutation({
    mutationFn: async (newStatus: string) => {
      return apiRequest("POST", `/api/cms/${entityType}/${entityId}/status`, { status: newStatus });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products", entityId, "workflow-transitions"] });
      toast({ title: "Status updated successfully" });
    },
    onError: (error: any) => {
      const message = error?.message || "Failed to update status";
      toast({ title: "Workflow Error", description: message, variant: "destructive" });
    },
  });

  if (entityType === "products" && loadingWorkflow) {
    return <Skeleton className="h-9 w-32" />;
  }

  const availableTransitions = workflowData?.availableTransitions || [];
  const capabilities = workflowData?.capabilities;
  const quickPublishEnabled = workflowData?.quickPublishEnabled || false;

  if (availableTransitions.length === 0 && entityType === "products") {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge className={config.color}>
            <Icon className="h-3 w-3 mr-1" />
            {config.label}
          </Badge>
        </TooltipTrigger>
        <TooltipContent>
          <div className="text-xs">
            <p className="font-medium">No actions available</p>
            {capabilities && (
              <p className="text-muted-foreground">
                Your roles: {capabilities.roles.length > 0 ? capabilities.roles.join(", ") : "None"}
              </p>
            )}
          </div>
        </TooltipContent>
      </Tooltip>
    );
  }

  const transitionsToShow = entityType === "products" 
    ? availableTransitions 
    : getDefaultTransitions(currentStatus);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="outline" 
          className="gap-2"
          disabled={updateStatusMutation.isPending}
          data-testid="button-status-workflow"
        >
          <Badge className={config.color}>
            <Icon className="h-3 w-3 mr-1" />
            {config.label}
          </Badge>
          <ChevronDown className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {entityType === "products" && capabilities && (
          <>
            <DropdownMenuLabel className="flex items-center gap-2 text-xs font-normal text-muted-foreground">
              <User className="h-3 w-3" />
              {capabilities.isAdmin ? "Admin" : capabilities.roles.join(", ") || "No roles"}
            </DropdownMenuLabel>
            {quickPublishEnabled && (
              <DropdownMenuLabel className="flex items-center gap-1 text-xs font-normal text-green-600 dark:text-green-400">
                <Zap className="h-3 w-3" />
                Quick Publish enabled
              </DropdownMenuLabel>
            )}
            <DropdownMenuSeparator />
          </>
        )}
        
        {transitionsToShow.map((transition) => {
          const ActionIcon = getTransitionIcon(transition.to);
          return (
            <DropdownMenuItem
              key={`${transition.from}-${transition.to}`}
              onClick={() => updateStatusMutation.mutate(transition.to)}
              data-testid={`button-status-${transition.to}`}
            >
              <ActionIcon className="h-4 w-4 mr-2" />
              <div className="flex flex-col">
                <span>{transition.label}</span>
                {transition.description && (
                  <span className="text-xs text-muted-foreground">{transition.description}</span>
                )}
              </div>
            </DropdownMenuItem>
          );
        })}

        {transitionsToShow.length === 0 && (
          <DropdownMenuItem disabled>
            <Shield className="h-4 w-4 mr-2 text-muted-foreground" />
            <span className="text-muted-foreground">No actions available</span>
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function getDefaultTransitions(currentStatus: string): WorkflowTransition[] {
  switch (currentStatus) {
    case "draft":
      return [
        { from: "draft", to: "in_review", requiredCapability: "canEdit", label: "Submit for Review", description: "Send for approval" },
      ];
    case "in_review":
      return [
        { from: "in_review", to: "published", requiredCapability: "canApprove", label: "Publish", description: "Make live" },
        { from: "in_review", to: "draft", requiredCapability: "canReview", label: "Return to Draft", description: "Request changes" },
      ];
    case "published":
      return [
        { from: "published", to: "archived", requiredCapability: "canEdit", label: "Archive", description: "Hide from learners" },
        { from: "published", to: "draft", requiredCapability: "canEdit", label: "Unpublish", description: "Return to draft" },
      ];
    case "archived":
      return [
        { from: "archived", to: "draft", requiredCapability: "canEdit", label: "Restore", description: "Return to draft" },
      ];
    default:
      return [];
  }
}
