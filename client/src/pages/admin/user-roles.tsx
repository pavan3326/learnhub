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
import type { User, SystemRole } from "@shared/schema";
import { Plus, Shield, X, Users, ShieldCheck, GraduationCap, Pencil, BookOpen, UserCircle } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const SYSTEM_ROLES: { value: SystemRole; label: string; description: string; icon: typeof Shield; color: string }[] = [
  { value: "admin", label: "Administrator", description: "Full system access, L&D management", icon: ShieldCheck, color: "text-red-500" },
  { value: "author", label: "Author", description: "CMS content authoring", icon: Pencil, color: "text-purple-500" },
  { value: "instructor", label: "Instructor", description: "Teaching and grading", icon: GraduationCap, color: "text-blue-500" },
  { value: "learner", label: "Learner", description: "Learner portal access", icon: BookOpen, color: "text-green-500" },
];

const addRoleSchema = z.object({
  userId: z.string().min(1, "User is required"),
  systemRole: z.enum(["admin", "author", "instructor", "learner", "client_admin", "client_learner"]),
});

type AddRoleForm = z.infer<typeof addRoleSchema>;

interface UserSystemRoleWithDetails {
  id: string;
  userId: string;
  systemRole: SystemRole;
  grantedAt: string;
  grantedBy: string | null;
  username: string;
  email: string;
}

export default function UserRolesPage() {
  const { toast } = useToast();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isRemoveDialogOpen, setIsRemoveDialogOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<{ userId: string; username: string; role: SystemRole } | null>(null);
  const [filterRole, setFilterRole] = useState<string>("all");

  const { data: users } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
  });

  const { data: systemRoles, isLoading } = useQuery<UserSystemRoleWithDetails[]>({
    queryKey: ["/api/admin/system-roles"],
  });

  const addRoleMutation = useMutation({
    mutationFn: async (data: AddRoleForm) => {
      return apiRequest("POST", `/api/admin/users/${data.userId}/system-roles`, {
        systemRole: data.systemRole,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/system-roles"] });
      setIsAddDialogOpen(false);
      addForm.reset();
      toast({ title: "Role added", description: "The system role has been assigned successfully." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const removeRoleMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", `/api/admin/users/${selectedRole?.userId}/system-roles/${selectedRole?.role}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/system-roles"] });
      setIsRemoveDialogOpen(false);
      setSelectedRole(null);
      toast({ title: "Role removed", description: "The system role has been removed." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const addForm = useForm<AddRoleForm>({
    resolver: zodResolver(addRoleSchema),
    defaultValues: { userId: "", systemRole: "learner" },
  });

  const filteredRoles = filterRole === "all" 
    ? systemRoles 
    : systemRoles?.filter(r => r.systemRole === filterRole);

  const getRoleBadgeVariant = (role: SystemRole): "default" | "secondary" | "destructive" | "outline" => {
    switch (role) {
      case "admin": return "destructive";
      case "author": return "default";
      case "instructor": return "secondary";
      default: return "outline";
    }
  };

  const getRoleIcon = (role: SystemRole) => {
    const roleConfig = SYSTEM_ROLES.find(r => r.value === role);
    if (!roleConfig) return Shield;
    return roleConfig.icon;
  };

  const columns = [
    {
      header: "User",
      key: "username" as const,
      render: (row: UserSystemRoleWithDetails) => (
        <div>
          <div className="font-medium">{row.username}</div>
          <div className="text-sm text-muted-foreground">{row.email}</div>
        </div>
      ),
    },
    {
      header: "System Role",
      key: "systemRole" as const,
      render: (row: UserSystemRoleWithDetails) => {
        const RoleIcon = getRoleIcon(row.systemRole);
        return (
          <Badge variant={getRoleBadgeVariant(row.systemRole)} className="gap-1">
            <RoleIcon className="h-3 w-3" />
            {row.systemRole}
          </Badge>
        );
      },
    },
    {
      header: "Granted",
      key: "grantedAt" as const,
      render: (row: UserSystemRoleWithDetails) => (
        <span className="text-muted-foreground text-sm">
          {row.grantedAt ? new Date(row.grantedAt).toLocaleDateString() : "N/A"}
        </span>
      ),
    },
    {
      header: "Actions",
      key: "id" as const,
      render: (row: UserSystemRoleWithDetails) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setSelectedRole({ userId: row.userId, username: row.username, role: row.systemRole });
            setIsRemoveDialogOpen(true);
          }}
          className="text-destructive hover:text-destructive"
          data-testid={`button-remove-role-${row.id}`}
        >
          <X className="h-4 w-4 mr-1" />
          Remove
        </Button>
      ),
    },
  ];

  const roleCounts = SYSTEM_ROLES.map(role => ({
    ...role,
    count: systemRoles?.filter(r => r.systemRole === role.value).length || 0,
  }));

  return (
    <div className="flex flex-col h-full">
      <TopBar title="System Roles" subtitle="Manage user console access permissions" />

      <div className="flex-1 overflow-auto p-4 md:p-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {roleCounts.map((role) => {
            const Icon = role.icon;
            return (
              <Card key={role.value} className="hover-elevate cursor-pointer" onClick={() => setFilterRole(role.value)} data-testid={`card-role-${role.value}`}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Icon className={`h-4 w-4 ${role.color}`} />
                    {role.label}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid={`text-role-count-${role.value}`}>{role.count}</div>
                  <p className="text-xs text-muted-foreground">{role.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="flex justify-between items-center mb-6 gap-4 flex-wrap">
          <div>
            <h2 className="text-lg font-semibold">Role Assignments</h2>
            <p className="text-sm text-muted-foreground">
              {filteredRoles?.length || 0} assignment(s)
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Select value={filterRole} onValueChange={setFilterRole}>
              <SelectTrigger className="w-[180px]" data-testid="select-filter-role">
                <SelectValue placeholder="Filter by role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                {SYSTEM_ROLES.map((role) => (
                  <SelectItem key={role.value} value={role.value}>
                    {role.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={() => setIsAddDialogOpen(true)} data-testid="button-add-role">
              <Plus className="h-4 w-4 mr-2" />
              Assign Role
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">Loading roles...</div>
        ) : filteredRoles?.length === 0 ? (
          <EmptyState
            icon={Shield}
            title="No role assignments"
            description="Assign system roles to users to grant console access."
            action={
              <Button onClick={() => setIsAddDialogOpen(true)} data-testid="button-add-role-empty">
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
            <DialogTitle>Assign System Role</DialogTitle>
            <DialogDescription>Grant a user access to a specific console.</DialogDescription>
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
                        <SelectTrigger data-testid="select-user">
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
                name="systemRole"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>System Role</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-system-role">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {SYSTEM_ROLES.map((role) => (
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
                      {SYSTEM_ROLES.find(r => r.value === field.value)?.description}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={addRoleMutation.isPending} data-testid="button-submit-add-role">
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
            <AlertDialogTitle>Remove System Role</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove the "{selectedRole?.role}" role from user "{selectedRole?.username}"? 
              They will lose access to the associated console.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => removeRoleMutation.mutate()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-remove-role"
            >
              {removeRoleMutation.isPending ? "Removing..." : "Remove Role"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
