import { useLocation, Link } from "wouter";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth, type ConsoleAccess } from "@/lib/auth-context";
import type { CMSTip } from "@shared/schema";
import type { AdminMenuKey, CMSMenuKey, InstructorMenuKey, LearnerMenuKey } from "@shared/entitlements";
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
import { Badge } from "@/components/ui/badge";
import { LearnHubLogo } from "@/components/learnhub-logo";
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
  Building2,
  Briefcase,
  Trophy,
  CloudDownload,
  ClipboardList,
  Lightbulb,
  ChevronRight,
  TrendingUp,
} from "lucide-react";
import type { UserRole } from "@shared/schema";

interface MenuItem {
  title: string;
  icon: typeof LayoutDashboard;
  url: string;
  entitlementKey?: string;
}

const learnerMenu: MenuItem[] = [
  { title: "Dashboard", icon: LayoutDashboard, url: "/", entitlementKey: "dashboard" },
  { title: "My Learning", icon: BookOpen, url: "/my-learning", entitlementKey: "myLearning" },
  { title: "Catalog", icon: GraduationCap, url: "/catalog", entitlementKey: "catalog" },
  { title: "Learning Paths", icon: Route, url: "/paths", entitlementKey: "paths" },
  { title: "Saved Items", icon: Heart, url: "/saved", entitlementKey: "saved" },
  { title: "Forums", icon: MessageSquare, url: "/forums", entitlementKey: "forums" },
  { title: "Search", icon: Search, url: "/search", entitlementKey: "search" },
  { title: "Learning History", icon: History, url: "/history", entitlementKey: "history" },
  { title: "Achievements", icon: Trophy, url: "/achievements", entitlementKey: "certificates" },
  { title: "Certificates", icon: Award, url: "/certificates", entitlementKey: "certificates" },
  { title: "Help", icon: HelpCircle, url: "/help", entitlementKey: "help" },
  { title: "Settings", icon: Settings, url: "/settings", entitlementKey: "settings" },
];

const instructorMenu: MenuItem[] = [
  { title: "Dashboard", icon: LayoutDashboard, url: "/instructor", entitlementKey: "dashboard" },
  { title: "My Cohorts", icon: Users, url: "/instructor/cohorts", entitlementKey: "cohorts" },
  { title: "Learner Progress", icon: BarChart3, url: "/instructor/progress", entitlementKey: "progress" },
  { title: "Grading", icon: ClipboardCheck, url: "/instructor/grading", entitlementKey: "grading" },
  { title: "Course Insights", icon: BookOpen, url: "/instructor/insights", entitlementKey: "insights" },
  { title: "Announcements", icon: MessageSquare, url: "/instructor/announcements", entitlementKey: "announcements" },
  { title: "Settings", icon: Settings, url: "/instructor/settings", entitlementKey: "settings" },
];

const adminMenu: MenuItem[] = [
  { title: "Dashboard", icon: LayoutDashboard, url: "/admin", entitlementKey: "dashboard" },
  { title: "Organizations", icon: Building2, url: "/admin/organizations", entitlementKey: "organizations" },
  { title: "Business Units", icon: Briefcase, url: "/admin/business-units", entitlementKey: "businessUnits" },
  { title: "Users", icon: UserCog, url: "/admin/users", entitlementKey: "users" },
  { title: "User Org Map", icon: Users, url: "/admin/user-org-assignments", entitlementKey: "userOrgAssignments" },
  { title: "System Roles", icon: Shield, url: "/admin/system-roles", entitlementKey: "systemRoles" },
  { title: "Content Roles", icon: FileCode, url: "/admin/content-roles", entitlementKey: "contentRoles" },
  { title: "Cohorts", icon: Users, url: "/admin/cohorts", entitlementKey: "cohorts" },
  { title: "Courses", icon: FolderOpen, url: "/admin/courses", entitlementKey: "courses" },
  { title: "Enrollments", icon: GraduationCap, url: "/admin/enrollments", entitlementKey: "enrollments" },
  { title: "Adoption", icon: TrendingUp, url: "/admin/adoption", entitlementKey: "analytics" },
  { title: "Reports", icon: BarChart3, url: "/admin/reports", entitlementKey: "analytics" },
  { title: "Audit Logs", icon: FileText, url: "/admin/audit", entitlementKey: "auditLogs" },
  { title: "Learner Activity", icon: Activity, url: "/admin/learner-activity", entitlementKey: "learnerActivity" },
  { title: "Feedback", icon: MessageSquare, url: "/admin/feedback", entitlementKey: "analytics" },
  { title: "Settings", icon: Settings, url: "/admin/settings", entitlementKey: "settings" },
  { title: "Guide", icon: BookMarked, url: "/admin/guide" },
];

const cmsMenu: MenuItem[] = [
  { title: "Dashboard", icon: LayoutDashboard, url: "/cms", entitlementKey: "dashboard" },
  { title: "Products", icon: Package, url: "/cms/products", entitlementKey: "products" },
  { title: "Modules", icon: Layers, url: "/cms/modules", entitlementKey: "modules" },
  { title: "Learning Units", icon: FileCode, url: "/cms/units", entitlementKey: "units" },
  { title: "Learning Paths", icon: Route, url: "/cms/paths", entitlementKey: "paths" },
  { title: "Assessments", icon: ClipboardCheck, url: "/cms/assessments", entitlementKey: "assessments" },
  { title: "SimStudio", icon: Target, url: "/cms/simstudio", entitlementKey: "simulations" },
  { title: "Certifications", icon: Medal, url: "/cms/certifications", entitlementKey: "certifications" },
  { title: "Badges", icon: BadgeCheck, url: "/cms/badges", entitlementKey: "badges" },
  { title: "Media Library", icon: ImageIcon, url: "/cms/media", entitlementKey: "media" },
  { title: "Taxonomy", icon: Tags, url: "/cms/taxonomy", entitlementKey: "taxonomy" },
  { title: "Audit Trail", icon: FileText, url: "/cms/audit-trail", entitlementKey: "auditTrail" },
  { title: "Studio Import", icon: CloudDownload, url: "/cms/studio-import", entitlementKey: "studioImport" },
  { title: "Questionnaires", icon: ClipboardList, url: "/cms/questionnaires", entitlementKey: "questionnaires" },
  { title: "Knowledge Base", icon: HelpCircle, url: "/cms/knowledge", entitlementKey: "knowledge" },
  { title: "Tips", icon: Sparkles, url: "/cms/tips", entitlementKey: "knowledge" },
  { title: "Settings", icon: Settings, url: "/cms/settings", entitlementKey: "settings" },
  { title: "Guide", icon: BookMarked, url: "/cms/about" },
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
  const { user, logout, switchRole, hasConsoleAccess, hasAdminMenu, hasCMSMenu, hasInstructorMenu, hasLearnerMenu, isSuperAdmin, isBUAdmin, getDataScope } = useAuth();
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
  const isAdminRoute = location.startsWith("/admin");
  const isInstructorRoute = location.startsWith("/instructor");
  const currentRole: ExtendedRole = isCmsRoute ? "cms" : isAdminRoute ? "admin" : isInstructorRoute ? "instructor" : "learner";
  
  const filterMenuByEntitlements = (items: MenuItem[], console: ExtendedRole): MenuItem[] => {
    return items.filter(item => {
      if (!item.entitlementKey) return true;
      switch (console) {
        case "admin":
          return hasAdminMenu(item.entitlementKey as AdminMenuKey);
        case "cms":
          return hasCMSMenu(item.entitlementKey as CMSMenuKey);
        case "instructor":
          return hasInstructorMenu(item.entitlementKey as InstructorMenuKey);
        case "learner":
          return hasLearnerMenu(item.entitlementKey as LearnerMenuKey);
        default:
          return true;
      }
    });
  };

  const baseMenu = roleMenus[currentRole] || learnerMenu;
  const menu = filterMenuByEntitlements(baseMenu, currentRole);
  const roleLabel = roleLabels[currentRole] || "Learner Portal";
  const dataScope = getDataScope();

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
    <Sidebar aria-label="Main navigation">
      <SidebarHeader className="border-b border-sidebar-border px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-primary flex items-center justify-center">
            <LearnHubLogo className="h-5 w-5 text-primary-foreground" />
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
            <SidebarMenu role="menu">
              {menu.map((item) => {
                // Console home links ("/cms", "/admin"...) match only exactly, else Dashboard stays lit on every page of
                // that console. Others match their sub-pages on a path boundary ("/paths" does not light for "/pathsX").
                // Aliases: the learner Dashboard link is "/" but the page lives at /learn/dashboard, and a single
                // path opens at /path/:id under "Learning Paths" (/paths).
                const alsoActive: Record<string, string[]> = { "/": ["/learn/dashboard"], "/paths": ["/path/"] };
                const isActive = location === item.url ||
                  (!["/", "/instructor", "/admin", "/cms"].includes(item.url) && location.startsWith(item.url + "/")) ||
                  (alsoActive[item.url] || []).some(p => p.endsWith("/") ? location.startsWith(p) : location === p);
                
                return (
                  <SidebarMenuItem key={item.title} role="menuitem">
                    <SidebarMenuButton 
                      asChild 
                      isActive={isActive}
                      data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
                    >
                      <Link href={item.url} aria-current={isActive ? "page" : undefined}>
                        <item.icon className="h-4 w-4" aria-hidden="true" />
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
        <SidebarMiniTip />
        {user.orgAssignment && (
          <div className="mb-3 px-2">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Building2 className="h-3 w-3" />
              <span className="truncate">
                {user.orgAssignment.productName || user.orgAssignment.businessUnitName || user.orgAssignment.orgName || "Intellect"}
              </span>
            </div>
            {user.orgAssignment.jobTitle && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                <Briefcase className="h-3 w-3" />
                <span className="truncate">{user.orgAssignment.jobTitle}</span>
              </div>
            )}
          </div>
        )}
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
                <div className="flex items-center gap-1">
                  <span className="text-xs text-muted-foreground capitalize">{user.role}</span>
                  {user.systemRoles && user.systemRoles.length > 1 && (
                    <Badge variant="secondary" className="text-[10px] px-1 py-0 h-4">
                      +{user.systemRoles.length - 1}
                    </Badge>
                  )}
                </div>
              </div>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            {hasConsoleAccess("learnerPortal") && (
              <DropdownMenuItem
                onClick={() => handleSwitchRole("learner")}
                data-testid="switch-role-learner"
              >
                <GraduationCap className="h-4 w-4 mr-2" />
                Learner Portal
              </DropdownMenuItem>
            )}
            {hasConsoleAccess("instructorConsole") && (
              <DropdownMenuItem
                onClick={() => handleSwitchRole("instructor")}
                data-testid="switch-role-instructor"
              >
                <Users className="h-4 w-4 mr-2" />
                Instructor Console
              </DropdownMenuItem>
            )}
            {hasConsoleAccess("cmsConsole") && (
              <DropdownMenuItem
                onClick={() => handleSwitchRole("cms")}
                data-testid="switch-role-cms"
              >
                <Blocks className="h-4 w-4 mr-2" />
                CMS Console
              </DropdownMenuItem>
            )}
            {hasConsoleAccess("adminConsole") && (
              <DropdownMenuItem
                onClick={() => handleSwitchRole("admin")}
                data-testid="switch-role-admin"
              >
                <Shield className="h-4 w-4 mr-2" />
                Admin Console
              </DropdownMenuItem>
            )}
            {hasConsoleAccess("clientDashboard") && (
              <DropdownMenuItem
                onClick={() => handleSwitchRole("learner")}
                data-testid="switch-role-client"
              >
                <Building2 className="h-4 w-4 mr-2" />
                Client Dashboard
              </DropdownMenuItem>
            )}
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

/** Compact rotating tip in the sidebar footer */
function SidebarMiniTip() {
  const { user } = useAuth();
  const isLearner = user?.role === "learner";

  const { data: tips } = useQuery<CMSTip[]>({
    queryKey: ["/api/learner/daily-tips"],
    staleTime: 5 * 60_000,
    enabled: isLearner,
  });

  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (!tips || tips.length <= 1) return;
    const timer = setInterval(() => setIdx((i) => (i + 1) % tips.length), 12000);
    return () => clearInterval(timer);
  }, [tips]);

  const [expanded, setExpanded] = useState(false);

  if (!isLearner || !tips || tips.length === 0) return null;
  const tip = tips[idx % tips.length];

  return (
    <div
      className="mb-3 rounded-lg border border-white/15 bg-white/5 p-2.5 cursor-pointer group hover:border-white/30 hover:bg-white/10 transition-colors"
      onClick={() => setExpanded(!expanded)}
    >
      <div className="flex items-start gap-2">
        <Lightbulb className="h-3.5 w-3.5 text-[var(--color-aurum-300)] mt-0.5 shrink-0" />
        <div className="min-w-0 overflow-hidden flex-1">
          <p className="text-[10px] font-medium text-[var(--color-aurum-300)] uppercase tracking-wide">Quick Tip</p>
          <p className={`text-[11px] font-semibold text-foreground leading-tight mt-0.5 ${expanded ? "" : "truncate"}`}>{tip.title}</p>
          <p className={`text-[10px] text-muted-foreground leading-snug mt-0.5 transition-all duration-200 ${expanded ? "" : "line-clamp-2"}`}>{tip.content}</p>
          {tip.category && expanded && (
            <span className="inline-block text-[9px] mt-1.5 px-1.5 py-0.5 rounded-full bg-white/10 text-[var(--color-aurum-200)]">
              {tip.category}
            </span>
          )}
        </div>
        <ChevronRight className={`h-3 w-3 text-muted-foreground mt-1 shrink-0 transition-transform duration-200 ${expanded ? "rotate-90" : ""}`} />
      </div>
    </div>
  );
}
