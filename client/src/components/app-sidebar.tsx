import { useLocation, Link } from "wouter";
import { useAuth } from "@/lib/auth-context";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard,
  BookOpen,
  GraduationCap,
  History,
  Award,
  Settings,
  Users,
  BarChart3,
  MessageSquare,
  Shield,
  FolderOpen,
  UserCog,
  Bell,
  Link2,
  FileText,
  ChevronDown,
  LogOut,
  Blocks,
  Package,
  Layers,
  FileCode,
  Route,
  ClipboardCheck,
  Medal,
  BadgeCheck,
  Tags,
  HelpCircle,
  BookMarked,
  Sparkles,
  Activity,
  ImageIcon,
  Search,
  Heart,
  Target,
} from "lucide-react";
import type { UserRole } from "@shared/schema";

interface MenuItem {
  title: string;
  icon: typeof LayoutDashboard;
  url: string;
}

const learnerMenu: MenuItem[] = [
  { title: "Dashboard", icon: LayoutDashboard, url: "/" },
  { title: "My Learning", icon: BookOpen, url: "/my-learning" },
  { title: "Catalog", icon: GraduationCap, url: "/catalog" },
  { title: "Learning Paths", icon: Route, url: "/paths" },
  { title: "Saved Items", icon: Heart, url: "/saved" },
  { title: "Forums", icon: MessageSquare, url: "/forums" },
  { title: "Search", icon: Search, url: "/search" },
  { title: "Learning History", icon: History, url: "/history" },
  { title: "Certificates", icon: Award, url: "/certificates" },
  { title: "Help", icon: HelpCircle, url: "/help" },
  { title: "Settings", icon: Settings, url: "/settings" },
];

const instructorMenu: MenuItem[] = [
  { title: "Dashboard", icon: LayoutDashboard, url: "/instructor" },
  { title: "My Cohorts", icon: Users, url: "/instructor/cohorts" },
  { title: "Learner Progress", icon: BarChart3, url: "/instructor/progress" },
  { title: "Grading", icon: ClipboardCheck, url: "/instructor/grading" },
  { title: "Course Insights", icon: BookOpen, url: "/instructor/insights" },
  { title: "Announcements", icon: MessageSquare, url: "/instructor/announcements" },
  { title: "Settings", icon: Settings, url: "/instructor/settings" },
];

const adminMenu: MenuItem[] = [
  { title: "Dashboard", icon: LayoutDashboard, url: "/admin" },
  { title: "Users", icon: UserCog, url: "/admin/users" },
  { title: "Roles & Permissions", icon: Shield, url: "/admin/roles" },
  { title: "Cohorts", icon: Users, url: "/admin/cohorts" },
  { title: "Courses", icon: FolderOpen, url: "/admin/courses" },
  { title: "Enrollments", icon: GraduationCap, url: "/admin/enrollments" },
  { title: "Reports", icon: BarChart3, url: "/admin/reports" },
  { title: "Notifications", icon: Bell, url: "/admin/notifications" },
  { title: "Integrations", icon: Link2, url: "/admin/integrations" },
  { title: "Audit Logs", icon: FileText, url: "/admin/audit" },
  { title: "SimStudio", icon: Target, url: "/admin/simstudio" },
  { title: "Settings", icon: Settings, url: "/admin/settings" },
];

const cmsMenu: MenuItem[] = [
  { title: "Dashboard", icon: LayoutDashboard, url: "/cms" },
  { title: "Products", icon: Package, url: "/cms/products" },
  { title: "Modules", icon: Layers, url: "/cms/modules" },
  { title: "Learning Units", icon: FileCode, url: "/cms/units" },
  { title: "Learning Paths", icon: Route, url: "/cms/paths" },
  { title: "Assessments", icon: ClipboardCheck, url: "/cms/assessments" },
  { title: "Certifications", icon: Medal, url: "/cms/certifications" },
  { title: "Badges", icon: BadgeCheck, url: "/cms/badges" },
  { title: "Media Library", icon: ImageIcon, url: "/cms/media" },
  { title: "Taxonomy", icon: Tags, url: "/cms/taxonomy" },
  { title: "Knowledge Base", icon: BookMarked, url: "/cms/knowledge" },
  { title: "Workflow Log", icon: Activity, url: "/cms/workflow" },
  { title: "Settings", icon: Settings, url: "/cms/settings" },
];

type ExtendedRole = UserRole | "cms";

const roleMenus: Record<ExtendedRole, MenuItem[]> = {
  learner: learnerMenu,
  instructor: instructorMenu,
  admin: adminMenu,
  cms: cmsMenu,
};

const roleLabels: Record<ExtendedRole, string> = {
  learner: "Learner Portal",
  instructor: "Instructor Console",
  admin: "Admin Console",
  cms: "CMS Console",
};

const dashboardPaths: Record<ExtendedRole, string> = {
  admin: "/admin",
  instructor: "/instructor",
  learner: "/",
  cms: "/cms",
};

export function AppSidebar() {
  const { user, logout, switchRole } = useAuth();
  const [location, setLocation] = useLocation();

  const handleSwitchRole = (role: ExtendedRole) => {
    if (role === "cms") {
      setLocation("/cms");
    } else {
      switchRole(role);
      setLocation(dashboardPaths[role]);
    }
  };

  if (!user) return null;

  const isCmsRoute = location.startsWith("/cms");
  const currentRole: ExtendedRole = isCmsRoute ? "cms" : user.role;
  const menu = roleMenus[currentRole] || learnerMenu;
  const roleLabel = roleLabels[currentRole] || "Learner Portal";

  const getInitials = (name?: string | null) => {
    if (!name) return "U";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <Sidebar>
      <SidebarHeader className="border-b border-sidebar-border px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-primary flex items-center justify-center">
            <GraduationCap className="h-5 w-5 text-primary-foreground" />
          </div>
          <div className="flex flex-col">
            <span className="font-semibold text-sidebar-foreground">LearnHub</span>
            <span className="text-xs text-muted-foreground">{roleLabel}</span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menu.map((item) => {
                const isActive = location === item.url || 
                  (item.url !== "/" && item.url !== "/instructor" && item.url !== "/admin" && location.startsWith(item.url));
                
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton 
                      asChild 
                      isActive={isActive}
                      data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
                    >
                      <Link href={item.url}>
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button 
              variant="ghost" 
              className="w-full justify-start gap-3 h-auto py-2 px-2"
              data-testid="button-user-menu"
            >
              <Avatar className="h-8 w-8">
                <AvatarImage src={user.avatarUrl || undefined} alt={user.name} />
                <AvatarFallback className="bg-primary/10 text-primary text-xs">
                  {getInitials(user.name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col items-start flex-1 min-w-0">
                <span className="text-sm font-medium truncate w-full text-left">{user.name}</span>
                <span className="text-xs text-muted-foreground capitalize">{user.role}</span>
              </div>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem
              onClick={() => handleSwitchRole("learner")}
              data-testid="switch-role-learner"
            >
              Switch to Learner Portal
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => handleSwitchRole("instructor")}
              data-testid="switch-role-instructor"
            >
              Switch to Instructor Console
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => handleSwitchRole("admin")}
              data-testid="switch-role-admin"
            >
              Switch to Admin Console
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => handleSwitchRole("cms")}
              data-testid="switch-role-cms"
            >
              Switch to CMS Console
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={logout}
              className="text-destructive focus:text-destructive"
              data-testid="button-logout"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
