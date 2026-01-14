import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
} from "lucide-react";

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
    nextActions: [
      { status: "in_review", label: "Submit for Review", icon: Send },
    ],
  },
  in_review: {
    label: "In Review",
    icon: Clock,
    color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
    nextActions: [
      { status: "published", label: "Publish", icon: CheckCircle },
      { status: "draft", label: "Return to Draft", icon: RotateCcw },
    ],
  },
  published: {
    label: "Published",
    icon: FileCheck,
    color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
    nextActions: [
      { status: "archived", label: "Archive", icon: Archive },
      { status: "draft", label: "Unpublish to Draft", icon: RotateCcw },
    ],
  },
  archived: {
    label: "Archived",
    icon: Archive,
    color: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
    nextActions: [
      { status: "draft", label: "Restore to Draft", icon: RotateCcw },
    ],
  },
};

export function StatusBadge({ status }: { status: string }) {
  const config = STATUS_CONFIG[status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.draft;
  const Icon = config.icon;
  
  return (
    <Badge className={config.color}>
      <Icon className="h-3 w-3 mr-1" />
      {config.label}
    </Badge>
  );
}

export function StatusWorkflow({ entityType, entityId, currentStatus, queryKey }: StatusWorkflowProps) {
  const { toast } = useToast();
  const config = STATUS_CONFIG[currentStatus as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.draft;
  const Icon = config.icon;

  const updateStatusMutation = useMutation({
    mutationFn: async (newStatus: string) => {
      return apiRequest("POST", `/api/cms/${entityType}/${entityId}/status`, { status: newStatus });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      toast({ title: "Status updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update status", variant: "destructive" });
    },
  });

  if (config.nextActions.length === 0) {
    return (
      <Badge className={config.color}>
        <Icon className="h-3 w-3 mr-1" />
        {config.label}
      </Badge>
    );
  }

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
      <DropdownMenuContent align="end">
        {config.nextActions.map((action) => {
          const ActionIcon = action.icon;
          return (
            <DropdownMenuItem
              key={action.status}
              onClick={() => updateStatusMutation.mutate(action.status)}
              data-testid={`button-status-${action.status}`}
            >
              <ActionIcon className="h-4 w-4 mr-2" />
              {action.label}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
