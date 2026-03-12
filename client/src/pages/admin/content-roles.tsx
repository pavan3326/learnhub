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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { User, ContentRole, CMSProduct } from "@shared/schema";
import { Plus, FileEdit, X, Crown, CheckCircle, Send, Pencil, Eye, MessageSquare, Edit, Package, UserCircle } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const CONTENT_ROLES: { value: ContentRole; label: string; description: string; icon: typeof FileEdit; color: string }[] = [
  { value: "owner", label: "Owner", description: "Full control including delete", icon: Crown, color: "text-yellow-500" },
  { value: "approver", label: "Approver", description: "Can approve for publishing", icon: CheckCircle, color: "text-green-500" },
  { value: "publisher", label: "Publisher", description: "Can publish content", icon: Send, color: "text-blue-500" },
  { value: "author", label: "Author", description: "Can create and edit", icon: Pencil, color: "text-purple-500" },
  { value: "editor", label: "Editor", description: "Can edit existing content", icon: Edit, color: "text-orange-500" },
  { value: "reviewer", label: "Reviewer", description: "Can review and comment", icon: MessageSquare, color: "text-pink-500" },
  { value: "viewer", label: "Viewer", description: "Read-only access", icon: Eye, color: "text-gray-500" },
];

const addContentRoleSchema = z.object({
  userId: z.string().min(1, "User is required"),
  productId: z.string().min(1, "Product is required"),
  contentRole: z.enum(["owner", "approver", "publisher", "author", "editor", "reviewer", "viewer"]),
});

type AddContentRoleForm = z.infer<typeof addContentRoleSchema>;

interface ContentRoleWithDetails {
  id: string;
  userId: string;
  productId: string;
  contentRole: ContentRole;
  assignedAt: string;
  assignedBy: string | null;
  username: string;
  productTitle: string;
}

export default function ContentRolesPage() {
  const { toast } = useToast();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isRemoveDialogOpen, setIsRemoveDialogOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<ContentRoleWithDetails | null>(null);
  const [filterRole, setFilterRole] = useState<string>("all");
  const [filterProduct, setFilterProduct] = useState<string>("all");

  const { data: users } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
  });

  const { data: products } = useQuery<CMSProduct[]>({
    queryKey: ["/api/cms/products"],
  });

  const { data: contentRoles, isLoading } = useQuery<ContentRoleWithDetails[]>({
    queryKey: ["/api/admin/content-roles"],
  });

  const addRoleMutation = useMutation({
    mutationFn: async (data: AddContentRoleForm) => {
      return apiRequest("POST", "/api/admin/content-roles", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/content-roles"] });
      setIsAddDialogOpen(false);
      addForm.reset();
      toast({ title: "Role assigned", description: "The content role has been assigned successfully." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const removeRoleMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", `/api/admin/content-roles/${selectedRole?.id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/content-roles"] });
      setIsRemoveDialogOpen(false);
      setSelectedRole(null);
      toast({ title: "Role removed", description: "The content role has been removed." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const addForm = useForm<AddContentRoleForm>({
    resolver: zodResolver(addContentRoleSchema),
    defaultValues: { userId: "", productId: "", contentRole: "viewer" },
  });

  const filteredRoles = contentRoles?.filter(r => {
    if (filterRole !== "all" && r.contentRole !== filterRole) return false;
    if (filterProduct !== "all" && r.productId !== filterProduct) return false;
    return true;
  });

  const getRoleBadgeColor = (role: ContentRole): string => {
    const config = CONTENT_ROLES.find(r => r.value === role);
    return config?.color || "text-gray-500";
  };

  const getRoleIcon = (role: ContentRole) => {
    const roleConfig = CONTENT_ROLES.find(r => r.value === role);
    if (!roleConfig) return FileEdit;
    return roleConfig.icon;
  };

  const columns = [
    {
      header: "User",
      key: "username" as const,
      render: (row: ContentRoleWithDetails) => (
        <div className="font-medium">{row.username}</div>
      ),
    },
    {
      header: "Product",
      key: "productTitle" as const,
      render: (row: ContentRoleWithDetails) => (
        <div className="text-muted-foreground">{row.productTitle}</div>
      ),
    },
    {
      header: "Content Role",
      key: "contentRole" as const,
      render: (row: ContentRoleWithDetails) => {
        const RoleIcon = getRoleIcon(row.contentRole);
        const color = getRoleBadgeColor(row.contentRole);
        return (
          <Badge variant="outline" className="gap-1">
            <RoleIcon className={`h-3 w-3 ${color}`} />
            {row.contentRole}
          </Badge>
        );
      },
    },
    {
      header: "Assigned",
      key: "assignedAt" as const,
      render: (row: ContentRoleWithDetails) => (
        <span className="text-muted-foreground text-sm">
          {row.assignedAt ? new Date(row.assignedAt).toLocaleDateString() : "N/A"}
        </span>
      ),
    },
    {
      header: "Actions",
      key: "id" as const,
      render: (row: ContentRoleWithDetails) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setSelectedRole(row);
            setIsRemoveDialogOpen(true);
          }}
          className="text-destructive hover:text-destructive"
          data-testid={`button-remove-content-role-${row.id}`}
        >
          <X className="h-4 w-4 mr-1" />
          Remove
        </Button>
      ),
    },
  ];

  const roleCounts = CONTENT_ROLES.map(role => ({
    ...role,
    count: contentRoles?.filter(r => r.contentRole === role.value).length || 0,
  }));

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Content Roles" subtitle="Manage product content authoring permissions" />

      <div className="flex-1 overflow-auto p-4 md:p-6">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-6">
          {roleCounts.map((role) => {
            const Icon = role.icon;
            return (
              <Card 
                key={role.value} 
                className={`hover-elevate cursor-pointer ${filterRole === role.value ? 'ring-2 ring-primary' : ''}`}
                onClick={() => setFilterRole(filterRole === role.value ? "all" : role.value)}
                data-testid={`card-content-role-${role.value}`}
              >
                <CardHeader className="p-3 pb-1">
                  <CardTitle className="text-xs font-medium flex items-center gap-1">
                    <Icon className={`h-3 w-3 ${role.color}`} />
                    {role.label}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-3 pt-0">
                  <div className="text-xl font-bold" data-testid={`text-content-role-count-${role.value}`}>{role.count}</div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="flex justify-between items-center mb-6 gap-4 flex-wrap">
          <div>
            <h2 className="text-lg font-semibold">Content Role Assignments</h2>
            <p className="text-sm text-muted-foreground">
              {filteredRoles?.length || 0} assignment(s)
            </p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <Select value={filterProduct} onValueChange={setFilterProduct}>
              <SelectTrigger className="w-full sm:w-[200px]" data-testid="select-filter-product">
                <SelectValue placeholder="Filter by product" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Products</SelectItem>
                {products?.map((product) => (
                  <SelectItem key={product.productId} value={product.productId}>
                    <span className="flex items-center gap-2"><Package className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{product.title}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterRole} onValueChange={setFilterRole}>
              <SelectTrigger className="w-full sm:w-[150px]" data-testid="select-filter-content-role">
                <SelectValue placeholder="Filter by role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                {CONTENT_ROLES.map((role) => (
                  <SelectItem key={role.value} value={role.value}>
                    {role.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={() => setIsAddDialogOpen(true)} data-testid="button-add-content-role">
              <Plus className="h-4 w-4 mr-2" />
              Assign Role
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">Loading roles...</div>
        ) : filteredRoles?.length === 0 ? (
          <EmptyState
            icon={FileEdit}
            title="No content role assignments"
            description="Assign content roles to users to grant product authoring access."
            action={
              <Button onClick={() => setIsAddDialogOpen(true)} data-testid="button-add-content-role-empty">
                <Plus className="h-4 w-4 mr-2" />
                Assign Role
              </Button>
            }
          />
        ) : (
          <DataTable columns={columns} data={filteredRoles || []} />
        )}
      </div>

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Content Role</DialogTitle>
            <DialogDescription>Grant a user content authoring access to a product.</DialogDescription>
          </DialogHeader>
          <Form {...addForm}>
            <form onSubmit={addForm.handleSubmit((data) => addRoleMutation.mutate(data))} className="space-y-4">
              <FormField
                control={addForm.control}
                name="userId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>User</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-content-role-user">
                          <SelectValue placeholder="Select user" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {users?.map((user) => (
                          <SelectItem key={user.id} value={user.id}>
                            <span className="flex items-center gap-2"><UserCircle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{user.name || user.username} ({user.email})</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={addForm.control}
                name="productId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Product</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-content-role-product">
                          <SelectValue placeholder="Select product" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {products?.map((product) => (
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
                control={addForm.control}
                name="contentRole"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Content Role</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-content-role-type">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {CONTENT_ROLES.map((role) => (
                          <SelectItem key={role.value} value={role.value}>
                            <div className="flex items-center gap-2">
                              <role.icon className={`h-4 w-4 ${role.color}`} />
                              <span>{role.label}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      {CONTENT_ROLES.find(r => r.value === field.value)?.description}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={addRoleMutation.isPending} data-testid="button-submit-add-content-role">
                  {addRoleMutation.isPending ? "Assigning..." : "Assign Role"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isRemoveDialogOpen} onOpenChange={setIsRemoveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Content Role</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove the "{selectedRole?.contentRole}" role for product "{selectedRole?.productTitle}" from user "{selectedRole?.username}"?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => removeRoleMutation.mutate()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-remove-content-role"
            >
              {removeRoleMutation.isPending ? "Removing..." : "Remove Role"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
