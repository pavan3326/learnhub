import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  Shield,
  Users,
  BookOpen,
  Settings,
  Eye,
  Pencil,
  Trash2,
  UserPlus,
} from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

interface Permission {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
}

interface Role {
  id: string;
  name: string;
  description: string;
  userCount: number;
  permissions: Permission[];
  isSystemRole: boolean;
}

const initialRoles: Role[] = [
  {
    id: "admin",
    name: "Administrator",
    description: "Full system access with all permissions",
    userCount: 2,
    isSystemRole: true,
    permissions: [
      { id: "users.view", name: "View Users", description: "Can view user list and profiles", enabled: true },
      { id: "users.create", name: "Create Users", description: "Can create new user accounts", enabled: true },
      { id: "users.edit", name: "Edit Users", description: "Can modify user details and roles", enabled: true },
      { id: "users.delete", name: "Delete Users", description: "Can deactivate or remove users", enabled: true },
      { id: "courses.view", name: "View Courses", description: "Can view all courses", enabled: true },
      { id: "courses.manage", name: "Manage Courses", description: "Can create, edit, and delete courses", enabled: true },
      { id: "cohorts.manage", name: "Manage Cohorts", description: "Can create and manage cohorts", enabled: true },
      { id: "enrollments.manage", name: "Manage Enrollments", description: "Can assign and remove enrollments", enabled: true },
      { id: "reports.view", name: "View Reports", description: "Can access all reports and analytics", enabled: true },
      { id: "settings.manage", name: "Manage Settings", description: "Can modify system settings", enabled: true },
    ],
  },
  {
    id: "instructor",
    name: "Instructor",
    description: "Can manage assigned cohorts and view learner progress",
    userCount: 5,
    isSystemRole: true,
    permissions: [
      { id: "users.view", name: "View Users", description: "Can view user list and profiles", enabled: true },
      { id: "users.create", name: "Create Users", description: "Can create new user accounts", enabled: false },
      { id: "users.edit", name: "Edit Users", description: "Can modify user details and roles", enabled: false },
      { id: "users.delete", name: "Delete Users", description: "Can deactivate or remove users", enabled: false },
      { id: "courses.view", name: "View Courses", description: "Can view all courses", enabled: true },
      { id: "courses.manage", name: "Manage Courses", description: "Can create, edit, and delete courses", enabled: false },
      { id: "cohorts.manage", name: "Manage Cohorts", description: "Can create and manage cohorts", enabled: true },
      { id: "enrollments.manage", name: "Manage Enrollments", description: "Can assign and remove enrollments", enabled: false },
      { id: "reports.view", name: "View Reports", description: "Can access all reports and analytics", enabled: true },
      { id: "settings.manage", name: "Manage Settings", description: "Can modify system settings", enabled: false },
    ],
  },
  {
    id: "learner",
    name: "Learner",
    description: "Can access assigned courses and track own progress",
    userCount: 150,
    isSystemRole: true,
    permissions: [
      { id: "users.view", name: "View Users", description: "Can view user list and profiles", enabled: false },
      { id: "users.create", name: "Create Users", description: "Can create new user accounts", enabled: false },
      { id: "users.edit", name: "Edit Users", description: "Can modify user details and roles", enabled: false },
      { id: "users.delete", name: "Delete Users", description: "Can deactivate or remove users", enabled: false },
      { id: "courses.view", name: "View Courses", description: "Can view all courses", enabled: true },
      { id: "courses.manage", name: "Manage Courses", description: "Can create, edit, and delete courses", enabled: false },
      { id: "cohorts.manage", name: "Manage Cohorts", description: "Can create and manage cohorts", enabled: false },
      { id: "enrollments.manage", name: "Manage Enrollments", description: "Can assign and remove enrollments", enabled: false },
      { id: "reports.view", name: "View Reports", description: "Can access all reports and analytics", enabled: false },
      { id: "settings.manage", name: "Manage Settings", description: "Can modify system settings", enabled: false },
    ],
  },
];

const permissionGroups = [
  { id: "users", name: "User Management", icon: Users },
  { id: "courses", name: "Course Management", icon: BookOpen },
  { id: "cohorts", name: "Cohort Management", icon: Users },
  { id: "enrollments", name: "Enrollment Management", icon: UserPlus },
  { id: "reports", name: "Reports & Analytics", icon: Eye },
  { id: "settings", name: "System Settings", icon: Settings },
];

export default function RolesPermissions() {
  const { toast } = useToast();
  const [roles, setRoles] = useState<Role[]>(initialRoles);
  const [selectedRole, setSelectedRole] = useState<Role>(roles[0]);

  const handlePermissionToggle = (permissionId: string) => {
    if (selectedRole.isSystemRole && selectedRole.id === "admin") {
      toast({
        title: "Cannot modify",
        description: "Administrator permissions cannot be changed.",
        variant: "destructive",
      });
      return;
    }

    const updatedPermissions = selectedRole.permissions.map((p) =>
      p.id === permissionId ? { ...p, enabled: !p.enabled } : p
    );

    const updatedRole = { ...selectedRole, permissions: updatedPermissions };
    setSelectedRole(updatedRole);
    setRoles(roles.map((r) => (r.id === selectedRole.id ? updatedRole : r)));

    toast({
      title: "Permission updated",
      description: "The permission has been updated successfully.",
    });
  };

  const roleIcons: Record<string, typeof Shield> = {
    admin: Shield,
    instructor: BookOpen,
    learner: Users,
  };

  const roleColors: Record<string, string> = {
    admin: "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300",
    instructor: "bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300",
    learner: "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300",
  };

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Roles & Permissions" />

      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <p className="text-muted-foreground">
            Manage user roles and their associated permissions
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">
              System Roles
            </h3>
            {roles.map((role) => {
              const Icon = roleIcons[role.id] || Shield;
              return (
                <Card
                  key={role.id}
                  className={`p-4 cursor-pointer transition-colors hover-elevate ${
                    selectedRole.id === role.id
                      ? "ring-2 ring-primary bg-primary/5"
                      : ""
                  }`}
                  onClick={() => setSelectedRole(role)}
                  data-testid={`role-card-${role.id}`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg ${roleColors[role.id]}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium">{role.name}</h4>
                        {role.isSystemRole && (
                          <Badge variant="secondary" className="text-xs">
                            System
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        {role.description}
                      </p>
                      <p className="text-xs text-muted-foreground mt-2">
                        {role.userCount} users
                      </p>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          <div className="lg:col-span-2">
            <Card className="p-6">
              <div className="flex items-center justify-between gap-4 mb-6">
                <div>
                  <h3 className="text-lg font-semibold">{selectedRole.name} Permissions</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    {selectedRole.permissions.filter((p) => p.enabled).length} of{" "}
                    {selectedRole.permissions.length} permissions enabled
                  </p>
                </div>
                {selectedRole.id === "admin" && (
                  <Badge className={roleColors.admin}>Full Access</Badge>
                )}
              </div>

              <div className="space-y-6">
                {permissionGroups.map((group) => {
                  const groupPermissions = selectedRole.permissions.filter((p) =>
                    p.id.startsWith(group.id)
                  );
                  if (groupPermissions.length === 0) return null;

                  const GroupIcon = group.icon;
                  return (
                    <div key={group.id}>
                      <div className="flex items-center gap-2 mb-4">
                        <GroupIcon className="h-4 w-4 text-muted-foreground" />
                        <h4 className="font-medium text-sm">{group.name}</h4>
                      </div>
                      <div className="space-y-3 pl-6">
                        {groupPermissions.map((permission) => (
                          <div
                            key={permission.id}
                            className="flex items-center justify-between py-2"
                          >
                            <div className="flex-1 min-w-0 pr-4">
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-sm">
                                  {permission.name}
                                </span>
                                {permission.enabled ? (
                                  <Eye className="h-3 w-3 text-green-500" />
                                ) : null}
                              </div>
                              <p className="text-xs text-muted-foreground">
                                {permission.description}
                              </p>
                            </div>
                            <Switch
                              checked={permission.enabled}
                              onCheckedChange={() =>
                                handlePermissionToggle(permission.id)
                              }
                              disabled={
                                selectedRole.id === "admin" &&
                                selectedRole.isSystemRole
                              }
                              data-testid={`switch-${permission.id}`}
                            />
                          </div>
                        ))}
                      </div>
                      <Separator className="mt-4" />
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
                <Button variant="outline" disabled>
                  Reset to Default
                </Button>
                <Button
                  disabled={
                    selectedRole.id === "admin" && selectedRole.isSystemRole
                  }
                  data-testid="button-save-permissions"
                >
                  Save Changes
                </Button>
              </div>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
