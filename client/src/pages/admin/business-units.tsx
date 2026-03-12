import { useQuery, useMutation } from "@tanstack/react-query";
import { TopBar } from "@/components/top-bar";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import type { BusinessUnit, Organization } from "@shared/schema";
import { Plus, MoreHorizontal, Layers, Pencil, Trash2, Building2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const businessUnitSchema = z.object({
  orgId: z.string().min(1, "Organization is required"),
  buKey: z.string().min(1, "Business unit key is required").regex(/^[a-z0-9_-]+$/, "Only lowercase letters, numbers, hyphens and underscores"),
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  isActive: z.boolean().default(true),
});

type BusinessUnitForm = z.infer<typeof businessUnitSchema>;

export default function BusinessUnitsPage() {
  const { toast } = useToast();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedBU, setSelectedBU] = useState<BusinessUnit | null>(null);
  const [filterOrgId, setFilterOrgId] = useState<string>("all");

  const { data: organizations } = useQuery<Organization[]>({
    queryKey: ["/api/admin/organizations"],
  });

  const { data: allBusinessUnits, isLoading } = useQuery<BusinessUnit[]>({
    queryKey: ["/api/admin/business-units"],
  });

  const businessUnits = filterOrgId === "all" 
    ? allBusinessUnits 
    : allBusinessUnits?.filter(bu => bu.orgId === filterOrgId);

  const createMutation = useMutation({
    mutationFn: async (data: BusinessUnitForm) => {
      return apiRequest("POST", "/api/admin/business-units", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/business-units"] });
      setIsCreateDialogOpen(false);
      createForm.reset();
      toast({ title: "Business unit created", description: "The business unit has been created successfully." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const editMutation = useMutation({
    mutationFn: async (data: Partial<BusinessUnitForm>) => {
      return apiRequest("PUT", `/api/admin/business-units/${selectedBU?.buId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/business-units"] });
      setIsEditDialogOpen(false);
      setSelectedBU(null);
      toast({ title: "Business unit updated", description: "The business unit has been updated successfully." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", `/api/admin/business-units/${selectedBU?.buId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/business-units"] });
      setIsDeleteDialogOpen(false);
      setSelectedBU(null);
      toast({ title: "Business unit deleted", description: "The business unit has been deleted." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const createForm = useForm<BusinessUnitForm>({
    resolver: zodResolver(businessUnitSchema),
    defaultValues: { orgId: "", buKey: "", name: "", description: "", isActive: true },
  });

  const editForm = useForm<Partial<BusinessUnitForm>>({
    resolver: zodResolver(businessUnitSchema.partial()),
    values: selectedBU ? {
      orgId: selectedBU.orgId,
      buKey: selectedBU.buKey,
      name: selectedBU.name,
      description: selectedBU.description || "",
      isActive: selectedBU.isActive ?? true,
    } : undefined,
  });

  const getOrgName = (orgId: string) => {
    return organizations?.find(o => o.orgId === orgId)?.name || orgId;
  };

  const columns = [
    {
      header: "Business Unit",
      key: "name" as const,
      sortable: true,
      render: (row: BusinessUnit & { id: string }) => (
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-md bg-blue-500/10 flex items-center justify-center">
            <Layers className="h-5 w-5 text-blue-500" />
          </div>
          <div>
            <div className="font-medium">{row.name}</div>
            <div className="text-sm text-muted-foreground">{row.buKey}</div>
          </div>
        </div>
      ),
    },
    {
      header: "Organization",
      key: "orgId" as const,
      sortable: true,
      render: (row: BusinessUnit & { id: string }) => (
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-muted-foreground" />
          <span>{getOrgName(row.orgId)}</span>
        </div>
      ),
    },
    {
      header: "Description",
      key: "description" as const,
      sortable: false,
      render: (row: BusinessUnit & { id: string }) => (
        <span className="text-muted-foreground line-clamp-1">
          {row.description || "—"}
        </span>
      ),
    },
    {
      header: "Status",
      key: "isActive" as const,
      sortable: true,
      filterable: true,
      filterOptions: [
        { label: "Active", value: "true" },
        { label: "Inactive", value: "false" },
      ],
      render: (row: BusinessUnit & { id: string }) => (
        <Badge variant={row.isActive ? "default" : "secondary"}>
          {row.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      header: "Actions",
      key: "actions" as const,
      sortable: false,
      filterable: false,
      render: (row: BusinessUnit & { id: string }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" data-testid={`button-bu-actions-${row.buId}`}>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onClick={() => {
                setSelectedBU(row);
                setIsEditDialogOpen(true);
              }}
              data-testid={`menu-edit-bu-${row.buId}`}
            >
              <Pencil className="h-4 w-4 mr-2" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                setSelectedBU(row);
                setIsDeleteDialogOpen(true);
              }}
              className="text-destructive"
              data-testid={`menu-delete-bu-${row.buId}`}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Business Units" subtitle="Manage organizational divisions" />

      <div className="flex-1 overflow-auto p-4 md:p-6">
        <div className="flex justify-between items-center mb-6 gap-4 flex-wrap">
          <div>
            <h2 className="text-lg font-semibold">All Business Units</h2>
            <p className="text-sm text-muted-foreground">
              {businessUnits?.length || 0} business unit(s)
            </p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <Select value={filterOrgId} onValueChange={setFilterOrgId}>
              <SelectTrigger className="w-full sm:w-[200px]" data-testid="select-filter-org">
                <SelectValue placeholder="Filter by organization" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Organizations</SelectItem>
                {organizations?.map((org) => (
                  <SelectItem key={org.orgId} value={org.orgId}>
                    <span className="flex items-center gap-2"><Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{org.name}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={() => setIsCreateDialogOpen(true)} data-testid="button-create-bu">
              <Plus className="h-4 w-4 mr-2" />
              Add Business Unit
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">Loading business units...</div>
        ) : businessUnits?.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No business units"
            description="Get started by creating your first business unit."
            action={
              <Button onClick={() => setIsCreateDialogOpen(true)} data-testid="button-create-bu-empty">
                <Plus className="h-4 w-4 mr-2" />
                Add Business Unit
              </Button>
            }
          />
        ) : (
          <DataTable 
            columns={columns} 
            data={(businessUnits || []).map(bu => ({ ...bu, id: bu.buId }))}
            searchPlaceholder="Search business units..."
            maxHeight="500px"
            stickyHeader
            testIdPrefix="bu-table"
            onRefresh={() => queryClient.invalidateQueries({ queryKey: ["/api/admin/business-units"] })}
          />
        )}
      </div>

      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Business Unit</DialogTitle>
            <DialogDescription>Add a new business unit to an organization.</DialogDescription>
          </DialogHeader>
          <Form {...createForm}>
            <form onSubmit={createForm.handleSubmit((data) => createMutation.mutate(data))} className="space-y-4">
              <FormField
                control={createForm.control}
                name="orgId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Organization</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-bu-org">
                          <SelectValue placeholder="Select organization" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {organizations?.map((org) => (
                          <SelectItem key={org.orgId} value={org.orgId}>
                            <span className="flex items-center gap-2"><Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{org.name}</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={createForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Intellect Wealth" {...field} data-testid="input-bu-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={createForm.control}
                name="buKey"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Business Unit Key</FormLabel>
                    <FormControl>
                      <Input placeholder="intellect-wealth" {...field} data-testid="input-bu-key" />
                    </FormControl>
                    <FormDescription>Unique identifier (lowercase, no spaces)</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={createForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (optional)</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Describe this business unit..." {...field} data-testid="input-bu-description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={createForm.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-4">
                    <div>
                      <FormLabel>Active</FormLabel>
                      <FormDescription>Business unit is active and visible</FormDescription>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} data-testid="switch-bu-active" />
                    </FormControl>
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit-create-bu">
                  {createMutation.isPending ? "Creating..." : "Create Business Unit"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Business Unit</DialogTitle>
            <DialogDescription>Update business unit details.</DialogDescription>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit((data) => editMutation.mutate(data))} className="space-y-4">
              <FormField
                control={editForm.control}
                name="orgId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Organization</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-edit-bu-org">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {organizations?.map((org) => (
                          <SelectItem key={org.orgId} value={org.orgId}>
                            <span className="flex items-center gap-2"><Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{org.name}</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-edit-bu-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="buKey"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Business Unit Key</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-edit-bu-key" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea {...field} data-testid="input-edit-bu-description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-4">
                    <div>
                      <FormLabel>Active</FormLabel>
                      <FormDescription>Business unit is active and visible</FormDescription>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} data-testid="switch-edit-bu-active" />
                    </FormControl>
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={editMutation.isPending} data-testid="button-submit-edit-bu">
                  {editMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Business Unit</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{selectedBU?.name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteMutation.mutate()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete-bu"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
