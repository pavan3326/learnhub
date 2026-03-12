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
import { Switch } from "@/components/ui/switch";
import type { Organization, BusinessUnit, User } from "@shared/schema";
import { Plus, MoreHorizontal, Users, Pencil, Trash2, Building2, Layers, Star, Briefcase, Package, UserCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface UserOrgAssignment {
  id: string;
  assignmentId: string;
  userId: string;
  orgId: string | null;
  businessUnitId: string | null;
  productId: string | null;
  jobRole: string | null;
  jobTitle: string | null;
  isPrimary: boolean;
  assignedAt: string;
  assignedBy: string | null;
  username: string;
  email: string;
  userName: string | null;
  orgName: string | null;
  orgKey: string | null;
  buName: string | null;
  buKey: string | null;
  productName: string | null;
}

interface JobRole {
  value: string;
  label: string;
  category: string;
}

const assignmentSchema = z.object({
  userId: z.string().min(1, "User is required"),
  orgId: z.string().optional().nullable(),
  businessUnitId: z.string().optional().nullable(),
  productId: z.string().optional().nullable(),
  jobRole: z.string().optional().nullable(),
  jobTitle: z.string().optional().nullable(),
  isPrimary: z.boolean().default(false),
});

type AssignmentForm = z.infer<typeof assignmentSchema>;

export default function UserOrgAssignmentsPage() {
  const { toast } = useToast();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState<UserOrgAssignment | null>(null);
  const [filterOrgId, setFilterOrgId] = useState<string>("all");
  const [filterUserId, setFilterUserId] = useState<string>("all");

  const { data: organizations } = useQuery<Organization[]>({
    queryKey: ["/api/admin/organizations"],
  });

  const { data: businessUnits } = useQuery<BusinessUnit[]>({
    queryKey: ["/api/admin/business-units"],
  });

  const { data: users } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
  });

  const { data: jobRoles } = useQuery<JobRole[]>({
    queryKey: ["/api/admin/job-roles"],
  });

  const { data: cmsProducts } = useQuery<any[]>({
    queryKey: ["/api/cms/products"],
  });

  const { data: allAssignments, isLoading } = useQuery<UserOrgAssignment[]>({
    queryKey: ["/api/admin/user-org-assignments"],
  });

  const filteredAssignments = allAssignments?.filter(a => {
    if (filterOrgId !== "all" && a.orgId !== filterOrgId) return false;
    if (filterUserId !== "all" && a.userId !== filterUserId) return false;
    return true;
  }).map(a => ({ ...a, id: a.assignmentId }));

  const createMutation = useMutation({
    mutationFn: async (data: AssignmentForm) => {
      return apiRequest("POST", "/api/admin/user-org-assignments", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/user-org-assignments"] });
      setIsCreateDialogOpen(false);
      createForm.reset();
      toast({ title: "Assignment created", description: "The user organization assignment has been created successfully." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const editMutation = useMutation({
    mutationFn: async (data: Partial<AssignmentForm>) => {
      return apiRequest("PUT", `/api/admin/user-org-assignments/${selectedAssignment?.assignmentId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/user-org-assignments"] });
      setIsEditDialogOpen(false);
      setSelectedAssignment(null);
      toast({ title: "Assignment updated", description: "The assignment has been updated successfully." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", `/api/admin/user-org-assignments/${selectedAssignment?.assignmentId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/user-org-assignments"] });
      setIsDeleteDialogOpen(false);
      setSelectedAssignment(null);
      toast({ title: "Assignment deleted", description: "The assignment has been deleted." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const createForm = useForm<AssignmentForm>({
    resolver: zodResolver(assignmentSchema),
    defaultValues: { userId: "", orgId: null, businessUnitId: null, productId: null, jobRole: null, jobTitle: null, isPrimary: false },
  });

  const editForm = useForm<Partial<AssignmentForm>>({
    resolver: zodResolver(assignmentSchema.partial()),
    values: selectedAssignment ? {
      userId: selectedAssignment.userId,
      orgId: selectedAssignment.orgId,
      businessUnitId: selectedAssignment.businessUnitId,
      productId: selectedAssignment.productId,
      jobRole: selectedAssignment.jobRole,
      jobTitle: selectedAssignment.jobTitle,
      isPrimary: selectedAssignment.isPrimary ?? false,
    } : undefined,
  });

  const selectedCreateOrgId = createForm.watch("orgId");
  const selectedEditOrgId = editForm.watch("orgId");

  const filteredCreateBUs = businessUnits?.filter(bu => !selectedCreateOrgId || bu.orgId === selectedCreateOrgId);
  const filteredEditBUs = businessUnits?.filter(bu => !selectedEditOrgId || bu.orgId === selectedEditOrgId);

  const getJobRoleLabel = (value: string | null) => {
    if (!value) return "-";
    return jobRoles?.find(r => r.value === value)?.label || value;
  };

  const groupedJobRoles = jobRoles?.reduce<Record<string, JobRole[]>>((acc, role) => {
    if (!acc[role.category]) acc[role.category] = [];
    acc[role.category].push(role);
    return acc;
  }, {}) || {};

  const columns = [
    {
      header: "User",
      key: "username" as const,
      sortable: true,
      render: (row: UserOrgAssignment) => (
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
            <Users className="h-5 w-5 text-primary" />
          </div>
          <div>
            <div className="font-medium flex items-center gap-2">
              {row.userName || row.username}
              {row.isPrimary && <Star className="h-3 w-3 text-yellow-500 fill-yellow-500" />}
            </div>
            <div className="text-sm text-muted-foreground">{row.email}</div>
          </div>
        </div>
      ),
    },
    {
      header: "Organization",
      key: "orgName" as const,
      sortable: true,
      render: (row: UserOrgAssignment) => (
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-muted-foreground" />
          <span>{row.orgName || "-"}</span>
        </div>
      ),
    },
    {
      header: "Business Unit",
      key: "buName" as const,
      sortable: true,
      render: (row: UserOrgAssignment) => (
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-muted-foreground" />
          <span>{row.buName || "-"}</span>
        </div>
      ),
    },
    {
      header: "Product",
      key: "productName" as const,
      sortable: true,
      render: (row: UserOrgAssignment) => row.productName || "-",
    },
    {
      header: "Job Role",
      key: "jobRole" as const,
      sortable: true,
      render: (row: UserOrgAssignment) => (
        <div className="flex items-center gap-2">
          <Briefcase className="h-4 w-4 text-muted-foreground" />
          <span>{getJobRoleLabel(row.jobRole)}</span>
        </div>
      ),
    },
    {
      header: "Job Title",
      key: "jobTitle" as const,
      sortable: true,
      render: (row: UserOrgAssignment) => row.jobTitle || "-",
    },
    {
      header: "Assigned",
      key: "assignedAt" as const,
      sortable: true,
      render: (row: UserOrgAssignment) => (
        <span className="text-muted-foreground text-sm">
          {row.assignedAt ? formatDistanceToNow(new Date(row.assignedAt), { addSuffix: true }) : "-"}
        </span>
      ),
    },
    {
      header: "",
      key: "actions" as const,
      sortable: false,
      filterable: false,
      render: (row: UserOrgAssignment) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" data-testid={`button-actions-${row.assignmentId}`}>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              data-testid={`menu-edit-${row.assignmentId}`}
              onClick={() => {
                setSelectedAssignment(row);
                setIsEditDialogOpen(true);
              }}
            >
              <Pencil className="h-4 w-4 mr-2" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem
              data-testid={`menu-delete-${row.assignmentId}`}
              className="text-destructive"
              onClick={() => {
                setSelectedAssignment(row);
                setIsDeleteDialogOpen(true);
              }}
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
      <TopBar title="User Organization Assignments" />
      
      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <Select value={filterOrgId} onValueChange={setFilterOrgId}>
              <SelectTrigger className="w-[200px]" data-testid="select-filter-org">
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
            <Select value={filterUserId} onValueChange={setFilterUserId}>
              <SelectTrigger className="w-[200px]" data-testid="select-filter-user">
                <SelectValue placeholder="Filter by user" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Users</SelectItem>
                {users?.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    <span className="flex items-center gap-2"><UserCircle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{user.name || user.username}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={() => setIsCreateDialogOpen(true)} data-testid="button-create-assignment">
            <Plus className="h-4 w-4 mr-2" />
            Add Assignment
          </Button>
        </div>

        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">Loading assignments...</div>
        ) : !filteredAssignments?.length ? (
          <EmptyState
            icon={Users}
            title="No assignments found"
            description="Create user organization assignments to map users to your organizational hierarchy."
            actionLabel="Add Assignment"
            onAction={() => setIsCreateDialogOpen(true)}
          />
        ) : (
          <DataTable 
            columns={columns} 
            data={filteredAssignments} 
            searchable 
            searchPlaceholder="Search by user, organization, or role..." 
            maxHeight="500px"
            stickyHeader
            testIdPrefix="assignment-table"
            onRefresh={() => queryClient.invalidateQueries({ queryKey: ["/api/admin/user-org-assignments"] })}
          />
        )}
      </main>

      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add User Organization Assignment</DialogTitle>
            <DialogDescription>
              Assign a user to an organization, business unit, and/or product with a job role.
            </DialogDescription>
          </DialogHeader>
          <Form {...createForm}>
            <form onSubmit={createForm.handleSubmit((data) => createMutation.mutate(data))} className="space-y-4">
              <FormField
                control={createForm.control}
                name="userId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>User *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-create-user">
                          <SelectValue placeholder="Select a user" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {users?.map((user) => (
                          <SelectItem key={user.id} value={user.id}>
                            <span className="flex items-center gap-2"><UserCircle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{user.name ? `${user.name} (${user.email})` : `${user.username} (${user.email})`}</span>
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
                name="orgId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Organization</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ""}>
                      <FormControl>
                        <SelectTrigger data-testid="select-create-org">
                          <SelectValue placeholder="Select an organization" />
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
                name="businessUnitId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Business Unit</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ""}>
                      <FormControl>
                        <SelectTrigger data-testid="select-create-bu">
                          <SelectValue placeholder="Select a business unit" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {filteredCreateBUs?.map((bu) => (
                          <SelectItem key={bu.buId} value={bu.buId}>
                            <span className="flex items-center gap-2"><Layers className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{bu.name}</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      {selectedCreateOrgId ? "Showing BUs for selected organization" : "Select an organization first to filter BUs"}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={createForm.control}
                name="productId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Product (Optional)</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ""}>
                      <FormControl>
                        <SelectTrigger data-testid="select-create-product">
                          <SelectValue placeholder="Select a product" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {cmsProducts?.map((product) => (
                          <SelectItem key={product.productId} value={product.productId}>
                            <span className="flex items-center gap-2"><Package className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{product.title}</span>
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
                name="jobRole"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Job Role</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ""}>
                      <FormControl>
                        <SelectTrigger data-testid="select-create-job-role">
                          <SelectValue placeholder="Select a job role" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.entries(groupedJobRoles).map(([category, roles]) => (
                          <div key={category}>
                            <div className="px-2 py-1 text-xs font-semibold text-muted-foreground bg-muted/50">
                              {category}
                            </div>
                            {roles.map((role) => (
                              <SelectItem key={role.value} value={role.value}>
                                {role.label}
                              </SelectItem>
                            ))}
                          </div>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={createForm.control}
                name="jobTitle"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Job Title</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="e.g., Senior Developer, L&D Manager" 
                        {...field} 
                        value={field.value || ""}
                        data-testid="input-create-job-title"
                      />
                    </FormControl>
                    <FormDescription>
                      Custom job title for this user in the organization
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={createForm.control}
                name="isPrimary"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                      <FormLabel>Primary Assignment</FormLabel>
                      <FormDescription>
                        Mark this as the user's primary organization assignment
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-create-primary"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit-create">
                  {createMutation.isPending ? "Creating..." : "Create Assignment"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Assignment</DialogTitle>
            <DialogDescription>
              Update the user's organization assignment.
            </DialogDescription>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit((data) => editMutation.mutate(data))} className="space-y-4">
              <FormField
                control={editForm.control}
                name="orgId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Organization</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ""}>
                      <FormControl>
                        <SelectTrigger data-testid="select-edit-org">
                          <SelectValue placeholder="Select an organization" />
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
                name="businessUnitId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Business Unit</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ""}>
                      <FormControl>
                        <SelectTrigger data-testid="select-edit-bu">
                          <SelectValue placeholder="Select a business unit" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {filteredEditBUs?.map((bu) => (
                          <SelectItem key={bu.buId} value={bu.buId}>
                            <span className="flex items-center gap-2"><Layers className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{bu.name}</span>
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
                name="productId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Product</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ""}>
                      <FormControl>
                        <SelectTrigger data-testid="select-edit-product">
                          <SelectValue placeholder="Select a product" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {cmsProducts?.map((product) => (
                          <SelectItem key={product.productId} value={product.productId}>
                            <span className="flex items-center gap-2"><Package className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{product.title}</span>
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
                name="jobRole"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Job Role</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ""}>
                      <FormControl>
                        <SelectTrigger data-testid="select-edit-job-role">
                          <SelectValue placeholder="Select a job role" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.entries(groupedJobRoles).map(([category, roles]) => (
                          <div key={category}>
                            <div className="px-2 py-1 text-xs font-semibold text-muted-foreground bg-muted/50">
                              {category}
                            </div>
                            {roles.map((role) => (
                              <SelectItem key={role.value} value={role.value}>
                                {role.label}
                              </SelectItem>
                            ))}
                          </div>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="jobTitle"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Job Title</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="e.g., Senior Developer, L&D Manager" 
                        {...field} 
                        value={field.value || ""}
                        data-testid="input-edit-job-title"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="isPrimary"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                      <FormLabel>Primary Assignment</FormLabel>
                      <FormDescription>
                        Mark this as the user's primary organization assignment
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-edit-primary"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={editMutation.isPending} data-testid="button-submit-edit">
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
            <AlertDialogTitle>Delete Assignment</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove the assignment for{" "}
              <strong>{selectedAssignment?.username}</strong> from{" "}
              <strong>{selectedAssignment?.orgName || "unspecified organization"}</strong>?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteMutation.mutate()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
