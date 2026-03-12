import { useQuery } from "@tanstack/react-query";
import { TopBar } from "@/components/top-bar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { SystemRole } from "@shared/schema";
import { Check, X, Search, Shield, Users, BookOpen, Pencil, GraduationCap, ShieldCheck } from "lucide-react";
import { useState } from "react";

interface ConsoleAccessEntry {
  userId: string;
  username: string;
  email: string;
  systemRoles: SystemRole[];
  learnerPortal: boolean;
  cmsConsole: boolean;
  instructorConsole: boolean;
  adminConsole: boolean;
}

export default function ConsoleAccessPage() {
  const [searchTerm, setSearchTerm] = useState("");

  const { data: accessMatrix, isLoading } = useQuery<ConsoleAccessEntry[]>({
    queryKey: ["/api/admin/console-access-matrix"],
  });

  const filteredData = accessMatrix?.filter(entry => 
    entry.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    entry.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const stats = {
    totalUsers: accessMatrix?.length || 0,
    adminUsers: accessMatrix?.filter(u => u.adminConsole).length || 0,
    instructorUsers: accessMatrix?.filter(u => u.instructorConsole).length || 0,
    cmsUsers: accessMatrix?.filter(u => u.cmsConsole).length || 0,
    learnerUsers: accessMatrix?.filter(u => u.learnerPortal).length || 0,
  };

  const AccessIcon = ({ hasAccess }: { hasAccess: boolean }) => (
    hasAccess ? (
      <Check className="h-5 w-5 text-green-500" />
    ) : (
      <X className="h-5 w-5 text-muted-foreground/30" />
    )
  );

  const getRoleBadgeVariant = (role: SystemRole): "default" | "secondary" | "destructive" | "outline" => {
    switch (role) {
      case "admin": return "destructive";
      case "author": return "default";
      case "instructor": return "secondary";
      default: return "outline";
    }
  };

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Console Access Matrix" subtitle="View which users have access to which consoles" />

      <div className="flex-1 overflow-auto p-4 md:p-6">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <Card data-testid="card-stat-total-users">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                Total Users
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-stat-total-users">{stats.totalUsers}</div>
            </CardContent>
          </Card>
          <Card data-testid="card-stat-admin-access">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-red-500" />
                Admin Access
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-stat-admin-users">{stats.adminUsers}</div>
            </CardContent>
          </Card>
          <Card data-testid="card-stat-instructor-access">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-blue-500" />
                Instructor Access
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-stat-instructor-users">{stats.instructorUsers}</div>
            </CardContent>
          </Card>
          <Card data-testid="card-stat-cms-access">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Pencil className="h-4 w-4 text-purple-500" />
                CMS Access
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-stat-cms-users">{stats.cmsUsers}</div>
            </CardContent>
          </Card>
          <Card data-testid="card-stat-learner-access">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-green-500" />
                Learner Access
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-stat-learner-users">{stats.learnerUsers}</div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex justify-between items-center gap-4 flex-wrap">
              <div>
                <CardTitle>User Console Access</CardTitle>
                <CardDescription>Matrix showing which consoles each user can access based on their system roles</CardDescription>
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search users..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 w-full sm:w-[250px]"
                  data-testid="input-search-users"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading access matrix...</div>
            ) : (
              <div className="border rounded-lg overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[200px]">User</TableHead>
                      <TableHead>System Roles</TableHead>
                      <TableHead className="text-center w-[120px]">
                        <div className="flex items-center justify-center gap-1">
                          <ShieldCheck className="h-4 w-4 text-red-500" />
                          Admin
                        </div>
                      </TableHead>
                      <TableHead className="text-center w-[120px]">
                        <div className="flex items-center justify-center gap-1">
                          <Pencil className="h-4 w-4 text-purple-500" />
                          CMS
                        </div>
                      </TableHead>
                      <TableHead className="text-center w-[120px]">
                        <div className="flex items-center justify-center gap-1">
                          <GraduationCap className="h-4 w-4 text-blue-500" />
                          Instructor
                        </div>
                      </TableHead>
                      <TableHead className="text-center w-[120px]">
                        <div className="flex items-center justify-center gap-1">
                          <BookOpen className="h-4 w-4 text-green-500" />
                          Learner
                        </div>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredData?.map((entry) => (
                      <TableRow key={entry.userId} data-testid={`row-user-${entry.userId}`}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{entry.username}</div>
                            <div className="text-sm text-muted-foreground">{entry.email}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1 flex-wrap">
                            {entry.systemRoles.length > 0 ? (
                              entry.systemRoles.map((role) => (
                                <Badge key={role} variant={getRoleBadgeVariant(role)} className="text-xs">
                                  {role}
                                </Badge>
                              ))
                            ) : (
                              <span className="text-muted-foreground text-sm">No roles</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex justify-center">
                            <AccessIcon hasAccess={entry.adminConsole} />
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex justify-center">
                            <AccessIcon hasAccess={entry.cmsConsole} />
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex justify-center">
                            <AccessIcon hasAccess={entry.instructorConsole} />
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex justify-center">
                            <AccessIcon hasAccess={entry.learnerPortal} />
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
