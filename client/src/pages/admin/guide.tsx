import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import {
  LayoutDashboard,
  Users,
  UserCog,
  Shield,
  FileCode,
  Building2,
  Briefcase,
  GraduationCap,
  FolderOpen,
  BarChart3,
  FileText,
  Settings,
  ChevronRight,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Blocks,
  Puzzle,
  Lock,
  Globe,
  Lightbulb,
  Repeat,
  Upload,
  ShieldCheck,
  BookOpen,
  Pencil,
  Eye,
  Crown,
  Send,
  Edit3,
  MessageSquare,
  Bell,
  Link2,
  AlertTriangle,
  TrendingUp,
  Package,
  Zap,
  Target,
  Layers,
  UserPlus,
  ClipboardCheck,
  Star,
  Search,
} from "lucide-react";

// ─── Hierarchy Node ─────────────────────────────────────────────────────────
function HierarchyNode({
  icon: Icon,
  title,
  subtitle,
  color,
  children,
  isLast,
}: {
  icon: typeof Building2;
  title: string;
  subtitle: string;
  color: string;
  children?: React.ReactNode;
  isLast?: boolean;
}) {
  return (
    <div className="relative">
      <div className="flex items-start gap-3">
        <div
          className={`flex-shrink-0 h-10 w-10 rounded-xl flex items-center justify-center ${color}`}
        >
          <Icon className="h-5 w-5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm">{title}</p>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
      </div>
      {children && (
        <div className="ml-5 mt-2 pl-5 border-l-2 border-dashed border-muted-foreground/20 space-y-3">
          {children}
        </div>
      )}
    </div>
  );
}

// ─── Feature Card ───────────────────────────────────────────────────────────
function FeatureCard({
  icon: Icon,
  title,
  description,
  tags,
  gradient,
}: {
  icon: typeof Building2;
  title: string;
  description: string;
  tags: string[];
  gradient: string;
}) {
  return (
    <Card className="group hover:shadow-lg transition-all duration-300 border-0 shadow-sm overflow-hidden">
      <div className={`h-1.5 ${gradient}`} />
      <CardContent className="pt-5 pb-4 px-5">
        <div className="flex items-start gap-3 mb-3">
          <div
            className={`h-9 w-9 rounded-lg flex items-center justify-center ${gradient} opacity-90`}
          >
            <Icon className="h-4.5 w-4.5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm leading-tight">{title}</h3>
          </div>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed mb-3">
          {description}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <Badge key={tag} variant="secondary" className="text-[10px] px-2 py-0.5 font-normal">
              {tag}
            </Badge>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Role Card ──────────────────────────────────────────────────────────────
function RoleCard({
  title,
  level,
  description,
  capabilities,
  accent,
}: {
  title: string;
  level: number;
  description: string;
  capabilities: { label: string; allowed: boolean }[];
  accent: string;
}) {
  return (
    <Card className="overflow-hidden hover:shadow-md transition-shadow">
      <div className={`h-1 ${accent}`} />
      <CardContent className="pt-4 pb-3 px-4">
        <div className="flex items-center justify-between mb-1.5">
          <h4 className="font-semibold text-sm">{title}</h4>
          <Badge variant="outline" className="text-[10px] font-mono">
            LVL {level}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground mb-3">{description}</p>
        <div className="grid grid-cols-2 gap-1">
          {capabilities.map((cap) => (
            <div key={cap.label} className="flex items-center gap-1.5">
              {cap.allowed ? (
                <CheckCircle2 className="h-3 w-3 text-emerald-500 flex-shrink-0" />
              ) : (
                <div className="h-3 w-3 rounded-full border border-muted-foreground/30 flex-shrink-0" />
              )}
              <span
                className={`text-[11px] ${
                  cap.allowed ? "text-foreground" : "text-muted-foreground/50"
                }`}
              >
                {cap.label}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Workflow Step ──────────────────────────────────────────────────────────
function WorkflowStep({
  icon: Icon,
  title,
  description,
  color,
  isLast,
}: {
  icon: typeof Building2;
  title: string;
  description: string;
  color: string;
  isLast?: boolean;
}) {
  return (
    <div className="flex items-center gap-0">
      <div className="flex flex-col items-center text-center min-w-[100px]">
        <div
          className={`h-12 w-12 rounded-full flex items-center justify-center ${color} shadow-sm`}
        >
          <Icon className="h-5 w-5 text-white" />
        </div>
        <p className="text-xs font-semibold mt-2">{title}</p>
        <p className="text-[10px] text-muted-foreground mt-0.5 max-w-[100px]">
          {description}
        </p>
      </div>
      {!isLast && (
        <div className="flex-shrink-0 mx-1">
          <ChevronRight className="h-4 w-4 text-muted-foreground/40" />
        </div>
      )}
    </div>
  );
}

// ─── Main Page ──────────────────────────────────────────────────────────────
export default function AdminGuide() {
  const [activeTab, setActiveTab] = useState("overview");

  const systemRoleCapabilities = [
    { label: "Users" },
    { label: "Org Hierarchy" },
    { label: "Roles" },
    { label: "Cohorts" },
    { label: "Enrollments" },
    { label: "Reports" },
    { label: "Audit Logs" },
    { label: "Settings" },
  ];

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-auto">
        {/* ── Hero Section ─────────────────────────────────────────────── */}
        <div className="relative overflow-hidden bg-gradient-to-br from-primary/5 via-primary/3 to-background border-b">
          <div className="absolute inset-0 bg-grid-pattern opacity-[0.02]" />
          <div className="relative px-6 py-8 md:px-10 md:py-12">
            <div className="flex items-center gap-2 mb-3">
              <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center">
                <ShieldCheck className="h-5 w-5 text-primary-foreground" />
              </div>
              <Badge variant="secondary" className="text-xs">
                Administration Console
              </Badge>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-2">
              Admin Console Guide
            </h1>
            <p className="text-muted-foreground text-base md:text-lg max-w-2xl leading-relaxed">
              Everything you need to manage users, organizations, roles,
              enrollments, and platform settings — your complete administration
              reference.
            </p>
            <div className="flex flex-wrap gap-6 mt-6">
              {[
                { label: "Admin Pages", value: "16 Sections" },
                { label: "System Roles", value: "4 Types" },
                { label: "Content Roles", value: "7 Levels" },
                { label: "Data Exports", value: "3 Reports" },
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="text-xl font-bold text-primary">{stat.value}</p>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Tabs Navigation ──────────────────────────────────────────── */}
        <div className="px-6 md:px-10 py-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="w-full md:w-auto flex flex-wrap h-auto gap-1 bg-muted/50 p-1">
              <TabsTrigger value="overview" className="text-xs">
                <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                Overview
              </TabsTrigger>
              <TabsTrigger value="hierarchy" className="text-xs">
                <Building2 className="h-3.5 w-3.5 mr-1.5" />
                Org Structure
              </TabsTrigger>
              <TabsTrigger value="features" className="text-xs">
                <Puzzle className="h-3.5 w-3.5 mr-1.5" />
                Features
              </TabsTrigger>
              <TabsTrigger value="roles" className="text-xs">
                <Shield className="h-3.5 w-3.5 mr-1.5" />
                Roles & Access
              </TabsTrigger>
              <TabsTrigger value="workflow" className="text-xs">
                <Target className="h-3.5 w-3.5 mr-1.5" />
                Admin Workflows
              </TabsTrigger>
              <TabsTrigger value="tips" className="text-xs">
                <Lightbulb className="h-3.5 w-3.5 mr-1.5" />
                Tips & Shortcuts
              </TabsTrigger>
            </TabsList>

            {/* ──────────────────────────────────────────────────────────── */}
            {/* OVERVIEW TAB                                                */}
            {/* ──────────────────────────────────────────────────────────── */}
            <TabsContent value="overview" className="mt-6 space-y-8">
              {/* Design Principles */}
              <div>
                <h2 className="text-lg font-semibold mb-1">Design Philosophy</h2>
                <p className="text-sm text-muted-foreground mb-4 max-w-3xl">
                  The Admin Console is built on three core principles that make it
                  effective for enterprise platform management.
                </p>
                <div className="grid gap-4 md:grid-cols-3">
                  <Card className="border-0 shadow-sm bg-gradient-to-b from-blue-50/50 to-background dark:from-blue-950/20">
                    <CardContent className="pt-5 pb-4">
                      <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center mb-3">
                        <Building2 className="h-5 w-5 text-blue-600" />
                      </div>
                      <h3 className="font-semibold text-sm mb-1">Hierarchy-First</h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Build your organizational structure with Organizations,
                        Business Units, and User Mappings. Data access is scoped
                        to the hierarchy — BU admins see only their team.
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="border-0 shadow-sm bg-gradient-to-b from-violet-50/50 to-background dark:from-violet-950/20">
                    <CardContent className="pt-5 pb-4">
                      <div className="h-10 w-10 rounded-lg bg-violet-500/10 flex items-center justify-center mb-3">
                        <Lock className="h-5 w-5 text-violet-600" />
                      </div>
                      <h3 className="font-semibold text-sm mb-1">Role-Based Control</h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Four system roles control console access. Seven content
                        roles manage CMS permissions per product. The Console
                        Access Matrix gives you a single audit view.
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="border-0 shadow-sm bg-gradient-to-b from-emerald-50/50 to-background dark:from-emerald-950/20">
                    <CardContent className="pt-5 pb-4">
                      <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center mb-3">
                        <Globe className="h-5 w-5 text-emerald-600" />
                      </div>
                      <h3 className="font-semibold text-sm mb-1">Full Observability</h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Every action is logged in Audit Logs. Reports & Analytics
                        provide real-time charts and CSV exports. Dashboard KPIs
                        give you a pulse on the platform at a glance.
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </div>

              {/* Quick Navigation */}
              <div>
                <h2 className="text-lg font-semibold mb-1">Quick Navigation</h2>
                <p className="text-sm text-muted-foreground mb-4">
                  Jump directly to any Admin Console section.
                </p>
                <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
                  {[
                    { icon: LayoutDashboard, label: "Dashboard", desc: "Platform metrics & quick actions", href: "/admin", color: "bg-slate-600" },
                    { icon: Building2, label: "Organizations", desc: "Manage organizational entities", href: "/admin/organizations", color: "bg-blue-500" },
                    { icon: Briefcase, label: "Business Units", desc: "Divisions within organizations", href: "/admin/business-units", color: "bg-indigo-500" },
                    { icon: UserCog, label: "Users", desc: "Create, edit & manage accounts", href: "/admin/users", color: "bg-violet-500" },
                    { icon: Users, label: "User Org Map", desc: "Map users to orgs, BUs & roles", href: "/admin/user-org-assignments", color: "bg-purple-500" },
                    { icon: Shield, label: "System Roles", desc: "Console access permissions", href: "/admin/system-roles", color: "bg-red-500" },
                    { icon: FileCode, label: "Content Roles", desc: "CMS authoring permissions", href: "/admin/content-roles", color: "bg-pink-500" },
                    { icon: Users, label: "Cohorts", desc: "Learner group management", href: "/admin/cohorts", color: "bg-amber-500" },
                    { icon: FolderOpen, label: "Courses", desc: "Learning product overview", href: "/admin/courses", color: "bg-emerald-500" },
                    { icon: GraduationCap, label: "Enrollments", desc: "User-to-course assignments", href: "/admin/enrollments", color: "bg-teal-500" },
                    { icon: BarChart3, label: "Reports", desc: "Analytics, charts & exports", href: "/admin/reports", color: "bg-cyan-500" },
                    { icon: FileText, label: "Audit Logs", desc: "Activity tracking & compliance", href: "/admin/audit", color: "bg-sky-500" },
                    { icon: TrendingUp, label: "Learner Activity", desc: "Track learner engagement events", href: "/admin/learner-activity", color: "bg-lime-600" },
                    { icon: MessageSquare, label: "Feedback", desc: "NPS, unit feedback & surveys", href: "/admin/feedback", color: "bg-orange-500" },
                    { icon: Bell, label: "Notifications", desc: "Templates, broadcast & history", href: "/admin/notifications", color: "bg-purple-600" },
                    { icon: Settings, label: "Settings", desc: "Session & security policies", href: "/admin/settings", color: "bg-gray-600" },
                  ].map((item) => (
                    <a
                      key={item.label}
                      href={item.href}
                      className="flex items-center gap-3 p-3 rounded-lg border hover:bg-accent/50 transition-colors group"
                    >
                      <div
                        className={`h-8 w-8 rounded-lg flex items-center justify-center ${item.color} flex-shrink-0`}
                      >
                        <item.icon className="h-4 w-4 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium group-hover:text-primary transition-colors">
                          {item.label}
                        </p>
                        <p className="text-[11px] text-muted-foreground">{item.desc}</p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-primary transition-colors" />
                    </a>
                  ))}
                </div>
              </div>
            </TabsContent>

            {/* ──────────────────────────────────────────────────────────── */}
            {/* ORG STRUCTURE TAB                                           */}
            {/* ──────────────────────────────────────────────────────────── */}
            <TabsContent value="hierarchy" className="mt-6 space-y-8">
              <div>
                <h2 className="text-lg font-semibold mb-1">Organizational Architecture</h2>
                <p className="text-sm text-muted-foreground mb-6 max-w-2xl">
                  The platform uses a hierarchical structure that controls data
                  scoping, access control, and reporting boundaries.
                </p>

                <div className="grid gap-6 lg:grid-cols-2">
                  {/* Interactive Tree */}
                  <Card className="border-0 shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Organization Hierarchy</CardTitle>
                      <CardDescription className="text-xs">
                        How organizational entities relate to each other
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <HierarchyNode
                        icon={Building2}
                        title="Organization"
                        subtitle="Top-level entity (e.g., Intellect Design Arena)"
                        color="bg-blue-500"
                      >
                        <HierarchyNode
                          icon={Briefcase}
                          title="Business Unit"
                          subtitle="Division within org (e.g., Wealth, Lending, Core)"
                          color="bg-indigo-500"
                        >
                          <HierarchyNode
                            icon={Users}
                            title="User Assignment"
                            subtitle="Maps users with job role, title & primary flag"
                            color="bg-violet-500"
                          >
                            <HierarchyNode
                              icon={Package}
                              title="Product Link"
                              subtitle="Optional product association per assignment"
                              color="bg-purple-400"
                              isLast
                            />
                          </HierarchyNode>
                        </HierarchyNode>
                      </HierarchyNode>
                    </CardContent>
                  </Card>

                  {/* How Scoping Works */}
                  <Card className="border-0 shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Data Scoping Model</CardTitle>
                      <CardDescription className="text-xs">
                        How the hierarchy controls what each admin can see
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-3">
                        {[
                          {
                            from: "Super Admin",
                            to: "Global scope — sees all data",
                            icon: ShieldCheck,
                            color: "text-red-500",
                            desc: "Full platform access across all orgs and BUs",
                          },
                          {
                            from: "BU Admin",
                            to: "BU scope — sees own BU only",
                            icon: Briefcase,
                            color: "text-blue-500",
                            desc: "Manages users and data within their business unit",
                          },
                          {
                            from: "Primary Flag",
                            to: "Default org context",
                            icon: Star,
                            color: "text-amber-500",
                            desc: "Users with multiple assignments get scoped by primary",
                          },
                          {
                            from: "Product Link",
                            to: "Content access boundary",
                            icon: Package,
                            color: "text-violet-500",
                            desc: "Product assignment in org map controls CMS access",
                          },
                        ].map((item) => (
                          <div
                            key={item.from}
                            className="flex items-start gap-3 p-3 rounded-lg bg-muted/30"
                          >
                            <item.icon className={`h-5 w-5 ${item.color} mt-0.5 flex-shrink-0`} />
                            <div>
                              <p className="text-sm font-medium">
                                <span className={item.color}>{item.from}</span>
                                <ArrowRight className="h-3 w-3 inline mx-1.5 text-muted-foreground" />
                                {item.to}
                              </p>
                              <p className="text-[11px] text-muted-foreground">{item.desc}</p>
                            </div>
                          </div>
                        ))}
                      </div>

                      <Separator />

                      <div className="p-3 rounded-lg bg-primary/5 border border-primary/10">
                        <div className="flex items-start gap-2">
                          <Lightbulb className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-xs font-medium">Setup Order</p>
                            <p className="text-[11px] text-muted-foreground">
                              Always create in this order: Organization → Business
                              Units → Users → User Org Map assignments. This ensures
                              proper hierarchy and scoping from the start.
                            </p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* User Assignment Details */}
                <div className="mt-6">
                  <h3 className="text-sm font-semibold mb-3">User Org Map Fields</h3>
                  <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
                    {[
                      {
                        icon: Building2,
                        label: "Organization",
                        desc: "Parent org the user belongs to",
                        color: "bg-blue-500",
                      },
                      {
                        icon: Briefcase,
                        label: "Business Unit",
                        desc: "Division within the org (filtered by selected org)",
                        color: "bg-indigo-500",
                      },
                      {
                        icon: Briefcase,
                        label: "Job Role",
                        desc: "Categorized dropdown of standard job roles",
                        color: "bg-violet-500",
                      },
                      {
                        icon: Star,
                        label: "Primary Flag",
                        desc: "Marks the user's default org context for data scoping",
                        color: "bg-amber-500",
                      },
                    ].map((item) => (
                      <div key={item.label} className="flex items-start gap-3 p-3 rounded-lg border">
                        <div
                          className={`h-8 w-8 rounded-lg flex items-center justify-center ${item.color} flex-shrink-0`}
                        >
                          <item.icon className="h-4 w-4 text-white" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{item.label}</p>
                          <p className="text-[11px] text-muted-foreground">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* ──────────────────────────────────────────────────────────── */}
            {/* FEATURES TAB                                                */}
            {/* ──────────────────────────────────────────────────────────── */}
            <TabsContent value="features" className="mt-6 space-y-8">
              <div>
                <h2 className="text-lg font-semibold mb-1">Admin Console Features</h2>
                <p className="text-sm text-muted-foreground mb-4 max-w-2xl">
                  A complete set of platform management capabilities designed for
                  enterprise learning administration.
                </p>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  <FeatureCard
                    icon={UserCog}
                    title="User Management"
                    description="Create, edit, deactivate users. Reset passwords. Bulk import via CSV with validation, error reporting, and preview. Supports org_key, bu_key, and job_role columns."
                    tags={["CRUD", "Bulk CSV", "Password Reset", "Deactivate"]}
                    gradient="bg-gradient-to-r from-blue-500 to-blue-600"
                  />
                  <FeatureCard
                    icon={Building2}
                    title="Org Hierarchy Management"
                    description="Create Organizations and Business Units with unique keys. Edit, activate/deactivate, and delete with cascade warnings. Filter BUs by parent organization."
                    tags={["Orgs", "Business Units", "Unique Keys", "Cascade"]}
                    gradient="bg-gradient-to-r from-indigo-500 to-indigo-600"
                  />
                  <FeatureCard
                    icon={Users}
                    title="User Org Map"
                    description="Assign users to organizations, BUs, products, and job roles. Mark primary assignments. Filter by org or user. Job roles grouped by category."
                    tags={["Mapping", "Job Roles", "Primary Flag", "Filters"]}
                    gradient="bg-gradient-to-r from-violet-500 to-violet-600"
                  />
                  <FeatureCard
                    icon={Shield}
                    title="System Roles"
                    description="Assign Admin, Author, Instructor, and Learner roles controlling console access. Visual KPI cards show role distribution. Clickable cards filter the table."
                    tags={["4 Roles", "Console Access", "KPIs", "Assign/Remove"]}
                    gradient="bg-gradient-to-r from-red-500 to-red-600"
                  />
                  <FeatureCard
                    icon={FileCode}
                    title="Content Roles"
                    description="Assign 7 CMS content roles (Owner to Viewer) per product. Filter by product or role. Controls who can author, review, approve, and publish CMS content."
                    tags={["7 Roles", "Per-Product", "Granular", "CMS Access"]}
                    gradient="bg-gradient-to-r from-pink-500 to-pink-600"
                  />
                  <FeatureCard
                    icon={Eye}
                    title="Console Access Matrix"
                    description="Read-only audit view with a check/cross matrix showing which users have access to Admin, CMS, Instructor, and Learner consoles. Searchable by user."
                    tags={["Audit View", "4 Consoles", "Search", "Read-Only"]}
                    gradient="bg-gradient-to-r from-emerald-500 to-emerald-600"
                  />
                  <FeatureCard
                    icon={GraduationCap}
                    title="Enrollment Management"
                    description="Assign learners to courses. Track status (In Progress, Completed, Overdue), progress percentage, and due dates. KPI cards show enrollment statistics."
                    tags={["Enroll", "Progress", "Due Dates", "KPIs"]}
                    gradient="bg-gradient-to-r from-teal-500 to-teal-600"
                  />
                  <FeatureCard
                    icon={BarChart3}
                    title="Reports & Analytics"
                    description="Interactive charts — donut (enrollment distribution), line (user growth), bar (course performance). Date range filters. Export Users and Enrollments as CSV."
                    tags={["Charts", "Exports", "Date Filters", "Insights"]}
                    gradient="bg-gradient-to-r from-cyan-500 to-cyan-600"
                  />
                  <FeatureCard
                    icon={FileText}
                    title="Audit Trail & Access Log"
                    description="Dual-tab audit system: Audit Trail tracks all entity mutations (create, update, delete, link, unlink) scoped to admin entities; Access Log shows login/logout events. Filter by date, entity type, severity. CSV export up to 1000 entries."
                    tags={["Dual Tabs", "Entity Scoped", "Link Tracking", "CSV Export"]}
                    gradient="bg-gradient-to-r from-sky-500 to-sky-600"
                  />
                  <FeatureCard
                    icon={TrendingUp}
                    title="Learner Activity"
                    description="Track real-time learner engagement events across the platform. View page visits, content interactions, assessment attempts, and session activity. Filter by user, event type, and date range."
                    tags={["Events", "Engagement", "Filters", "Real-time"]}
                    gradient="bg-gradient-to-r from-lime-500 to-lime-600"
                  />
                  <FeatureCard
                    icon={MessageSquare}
                    title="Feedback & Surveys"
                    description="View aggregated NPS scores, unit-level learner feedback, and course survey responses. Track satisfaction trends and identify content that needs improvement."
                    tags={["NPS", "Unit Feedback", "Surveys", "Trends"]}
                    gradient="bg-gradient-to-r from-orange-500 to-orange-600"
                  />
                </div>

                {/* Additional Features */}
                <div className="mt-6">
                  <h3 className="text-sm font-semibold mb-3">Additional Capabilities</h3>
                  <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {[
                      {
                        icon: Users,
                        label: "Cohort Management",
                        desc: "Group learners into cohorts. Track membership, courses, and completion rates. Add members with duplicate detection.",
                        color: "bg-amber-500",
                      },
                      {
                        icon: Bell,
                        label: "Notifications",
                        desc: "6 notification templates (Welcome, Assignment, Reminder, Overdue, Completion, Weekly Digest). Toggle on/off. Compose custom announcements.",
                        color: "bg-purple-500",
                      },
                      {
                        icon: Link2,
                        label: "Integrations",
                        desc: "Manage PostgreSQL, Strapi CMS, Email, SSO (SAML), and Webhooks. Status monitoring, manual sync, and configuration dialogs.",
                        color: "bg-rose-500",
                      },
                      {
                        icon: Settings,
                        label: "Platform Settings",
                        desc: "Configure enterprise session policies: idle timeout, absolute timeout, concurrent session limits, and warning timers. All changes are audit-logged.",
                        color: "bg-slate-500",
                      },
                      {
                        icon: Shield,
                        label: "Session Management",
                        desc: "Server-enforced idle and absolute timeouts, concurrent session control per user, client-side expiry warning with countdown, and extend-session capability.",
                        color: "bg-cyan-500",
                      },
                    ].map((item) => (
                      <div key={item.label} className="flex items-start gap-3 p-4 rounded-lg border">
                        <div
                          className={`h-9 w-9 rounded-lg flex items-center justify-center ${item.color} flex-shrink-0`}
                        >
                          <item.icon className="h-4 w-4 text-white" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold">{item.label}</p>
                          <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* ──────────────────────────────────────────────────────────── */}
            {/* ROLES & ACCESS TAB                                          */}
            {/* ──────────────────────────────────────────────────────────── */}
            <TabsContent value="roles" className="mt-6 space-y-8">
              {/* System Roles */}
              <div>
                <h2 className="text-lg font-semibold mb-1">System Roles</h2>
                <p className="text-sm text-muted-foreground mb-4 max-w-2xl">
                  Four system roles control which consoles a user can access.
                  Assigned on the <strong>System Roles</strong> page.
                </p>
                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
                  <RoleCard
                    title="Administrator"
                    level={100}
                    description="Full platform access — user management, settings, audit"
                    accent="bg-red-500"
                    capabilities={systemRoleCapabilities.map((c) => ({ ...c, allowed: true }))}
                  />
                  <RoleCard
                    title="Author"
                    level={70}
                    description="CMS Console access — create and manage learning content"
                    accent="bg-purple-500"
                    capabilities={systemRoleCapabilities.map((c) => ({
                      ...c,
                      allowed: ["Cohorts"].includes(c.label) ? false :
                               ["Users", "Org Hierarchy", "Roles", "Enrollments", "Reports", "Audit Logs", "Settings"].includes(c.label) ? false : false,
                    }))}
                  />
                  <RoleCard
                    title="Instructor"
                    level={50}
                    description="Teaching console — grade assessments, track learner progress"
                    accent="bg-blue-500"
                    capabilities={systemRoleCapabilities.map((c) => ({
                      ...c,
                      allowed: ["Cohorts", "Enrollments", "Reports"].includes(c.label),
                    }))}
                  />
                  <RoleCard
                    title="Learner"
                    level={20}
                    description="Learner portal — take courses, view progress, earn badges"
                    accent="bg-green-500"
                    capabilities={systemRoleCapabilities.map((c) => ({
                      ...c,
                      allowed: false,
                    }))}
                  />
                </div>
              </div>

              <Separator />

              {/* Content Roles */}
              <div>
                <h2 className="text-lg font-semibold mb-1">Content Roles</h2>
                <p className="text-sm text-muted-foreground mb-4 max-w-2xl">
                  Seven granular content roles assigned <strong>per product</strong> on the
                  <strong> Content Roles</strong> page. Control who can create, review, approve,
                  and publish CMS content.
                </p>
                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {[
                    { title: "Owner", level: 100, desc: "Full control — delete, assign roles, quick-publish", accent: "bg-red-500", caps: ["Create", "Edit", "Review", "Approve", "Publish", "Delete", "Assign Roles", "View"] },
                    { title: "Approver", level: 80, desc: "Reviews and approves content for publishing", accent: "bg-orange-500", caps: ["Create", "Edit", "Review", "Approve", "View"] },
                    { title: "Publisher", level: 70, desc: "Pushes approved content to live state", accent: "bg-amber-500", caps: ["Create", "Edit", "Publish", "View"] },
                    { title: "Author", level: 60, desc: "Creates and edits content within products", accent: "bg-blue-500", caps: ["Create", "Edit", "View"] },
                    { title: "Editor", level: 50, desc: "Edits existing content but cannot create new", accent: "bg-indigo-500", caps: ["Edit", "View"] },
                    { title: "Reviewer", level: 40, desc: "Reviews content and leaves feedback comments", accent: "bg-violet-500", caps: ["Review", "View"] },
                    { title: "Viewer", level: 10, desc: "Read-only access to view content", accent: "bg-gray-400", caps: ["View"] },
                  ].map((role) => (
                    <RoleCard
                      key={role.title}
                      title={role.title}
                      level={role.level}
                      description={role.desc}
                      accent={role.accent}
                      capabilities={["Create", "Edit", "Review", "Approve", "Publish", "Delete", "Assign Roles", "View"].map(c => ({
                        label: c,
                        allowed: role.caps.includes(c),
                      }))}
                    />
                  ))}
                </div>
              </div>

              <Separator />

              {/* Console Access Matrix */}
              <div>
                <h2 className="text-lg font-semibold mb-1">Console Access Matrix</h2>
                <p className="text-sm text-muted-foreground mb-4 max-w-2xl">
                  The <strong>Console Access Matrix</strong> page provides a single read-only
                  view of who has access to which consoles.
                </p>
                <Card className="border-0 shadow-sm">
                  <CardContent className="pt-5 pb-4">
                    <div className="grid gap-4 md:grid-cols-4">
                      {[
                        { console: "Admin Console", icon: ShieldCheck, color: "bg-red-500", desc: "Full platform management — users, orgs, roles, settings" },
                        { console: "CMS Console", icon: Pencil, color: "bg-purple-500", desc: "Content creation and management — products, units, media" },
                        { console: "Instructor Console", icon: GraduationCap, color: "bg-blue-500", desc: "Teaching tools — cohorts, grading, progress tracking" },
                        { console: "Learner Portal", icon: BookOpen, color: "bg-green-500", desc: "Learning experience — courses, assessments, certificates" },
                      ].map((c) => (
                        <div key={c.console} className="text-center p-4 rounded-lg bg-muted/30">
                          <div className={`h-10 w-10 rounded-lg ${c.color} flex items-center justify-center mx-auto mb-2`}>
                            <c.icon className="h-5 w-5 text-white" />
                          </div>
                          <p className="text-sm font-semibold">{c.console}</p>
                          <p className="text-[11px] text-muted-foreground mt-1">{c.desc}</p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 p-3 rounded-lg bg-primary/5 border border-primary/10">
                      <div className="flex items-start gap-2">
                        <Lightbulb className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                        <p className="text-[11px] text-muted-foreground">
                          Navigate to <strong>Console Access Matrix</strong> from the sidebar
                          or visit <code className="text-[10px] bg-muted px-1 py-0.5 rounded">/admin/console-access</code> to
                          see the full user × console check/cross matrix.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* ──────────────────────────────────────────────────────────── */}
            {/* ADMIN WORKFLOWS TAB                                         */}
            {/* ──────────────────────────────────────────────────────────── */}
            <TabsContent value="workflow" className="mt-6 space-y-8">
              {/* Onboarding Workflow */}
              <div>
                <h2 className="text-lg font-semibold mb-1">User Onboarding Workflow</h2>
                <p className="text-sm text-muted-foreground mb-6 max-w-2xl">
                  The recommended steps when onboarding new users onto the platform.
                </p>

                <Card className="border-0 shadow-sm mb-6">
                  <CardContent className="pt-6 pb-4">
                    <div className="flex items-center justify-center flex-wrap gap-y-4">
                      <WorkflowStep
                        icon={UserPlus}
                        title="Create User"
                        description="Single or CSV bulk"
                        color="bg-blue-500"
                      />
                      <WorkflowStep
                        icon={Users}
                        title="Map to Org"
                        description="Assign org, BU, role"
                        color="bg-indigo-500"
                      />
                      <WorkflowStep
                        icon={Shield}
                        title="Assign System Role"
                        description="Grant console access"
                        color="bg-violet-500"
                      />
                      <WorkflowStep
                        icon={GraduationCap}
                        title="Enroll in Courses"
                        description="Assign learning paths"
                        color="bg-emerald-500"
                      />
                      <WorkflowStep
                        icon={Bell}
                        title="Notify"
                        description="Welcome email"
                        color="bg-amber-500"
                        isLast
                      />
                    </div>
                  </CardContent>
                </Card>

                <div className="grid gap-4 md:grid-cols-2">
                  {/* Common Administrative Tasks */}
                  <Card className="border-0 shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Common Admin Tasks</CardTitle>
                      <CardDescription className="text-xs">
                        Step-by-step instructions for frequent operations
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {[
                        {
                          step: "1",
                          title: "Add a new user",
                          desc: "Users → Add User → fill name, email, username, password, role → Create User",
                        },
                        {
                          step: "2",
                          title: "Bulk import users",
                          desc: "Users → Bulk Import → download template → fill CSV → upload → review → Import",
                        },
                        {
                          step: "3",
                          title: "Map user to organization",
                          desc: "User Org Map → Add Assignment → select user, org, BU, job role → Create",
                        },
                        {
                          step: "4",
                          title: "Grant CMS access",
                          desc: "System Roles → Assign Role → select user → Author role. Then Content Roles → assign product role",
                        },
                        {
                          step: "5",
                          title: "Create a cohort & enroll",
                          desc: "Cohorts → Create Cohort → name it. Open cohort → Add Members → select learners",
                        },
                      ].map((item) => (
                        <div key={item.step} className="flex items-start gap-3">
                          <div className="h-6 w-6 rounded-full bg-primary flex items-center justify-center flex-shrink-0 text-[11px] font-bold text-primary-foreground">
                            {item.step}
                          </div>
                          <div>
                            <p className="text-xs font-semibold">{item.title}</p>
                            <p className="text-[11px] text-muted-foreground">{item.desc}</p>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  {/* Dashboard Quick Actions */}
                  <Card className="border-0 shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Dashboard at a Glance</CardTitle>
                      <CardDescription className="text-xs">
                        What each Dashboard section tells you
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {[
                        {
                          icon: BarChart3,
                          title: "6 Platform KPIs",
                          desc: "Total Users, Active Users (30d), Products (published count), Enrollments, Completion Rate, Overdue count.",
                        },
                        {
                          icon: Zap,
                          title: "8 Quick Actions",
                          desc: "One-click buttons: Add User, Create Cohort, Manage Products, View Reports, Notifications, Feedback, Learner Activity, Settings.",
                        },
                        {
                          icon: CheckCircle2,
                          title: "System Health",
                          desc: "Live status of CMS Console, Email Service, and Database. Green/amber/red badges with icons.",
                        },
                        {
                          icon: AlertTriangle,
                          title: "Recent Alerts",
                          desc: "Overdue enrollment warnings, CMS product summary, and system status confirmation.",
                        },
                      ].map((item) => (
                        <div key={item.title} className="flex items-start gap-3">
                          <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                            <item.icon className="h-4 w-4 text-primary" />
                          </div>
                          <div>
                            <p className="text-xs font-semibold">{item.title}</p>
                            <p className="text-[11px] text-muted-foreground leading-relaxed">
                              {item.desc}
                            </p>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </div>
              </div>

              <Separator />

              {/* Data Export Workflow */}
              <div>
                <h2 className="text-lg font-semibold mb-1">Data Export Options</h2>
                <p className="text-sm text-muted-foreground mb-4 max-w-2xl">
                  Multiple ways to export data from the Admin Console for reporting and compliance.
                </p>
                <div className="grid gap-3 md:grid-cols-3">
                  {[
                    {
                      title: "Users Export",
                      desc: "Full user list with usernames, emails, roles, and status. CSV format.",
                      where: "Reports → Users Report → Export CSV",
                      icon: UserCog,
                      color: "bg-blue-500",
                    },
                    {
                      title: "Enrollments Export",
                      desc: "All enrollments with learner, course, status, progress, and dates. CSV format.",
                      where: "Reports → Enrollments Report → Export CSV",
                      icon: GraduationCap,
                      color: "bg-emerald-500",
                    },
                    {
                      title: "Audit Log Export",
                      desc: "Up to 1,000 audit entries matching your current filters. CSV format.",
                      where: "Audit Logs → Export CSV (after applying filters)",
                      icon: FileText,
                      color: "bg-sky-500",
                    },
                  ].map((item) => (
                    <Card key={item.title} className="overflow-hidden border-0 shadow-sm">
                      <div className={`h-1 ${item.color}`} />
                      <CardContent className="pt-4 pb-3">
                        <div className="flex items-center gap-2 mb-2">
                          <div className={`h-7 w-7 rounded-lg flex items-center justify-center ${item.color}`}>
                            <item.icon className="h-3.5 w-3.5 text-white" />
                          </div>
                          <h4 className="text-sm font-semibold">{item.title}</h4>
                        </div>
                        <p className="text-xs text-muted-foreground mb-2">{item.desc}</p>
                        <div className="text-[11px] text-primary font-medium bg-primary/5 rounded px-2 py-1">
                          📍 {item.where}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </TabsContent>

            {/* ──────────────────────────────────────────────────────────── */}
            {/* TIPS & SHORTCUTS TAB                                        */}
            {/* ──────────────────────────────────────────────────────────── */}
            <TabsContent value="tips" className="mt-6 space-y-8">
              {/* Best Practices */}
              <div>
                <h2 className="text-lg font-semibold mb-1">Best Practices</h2>
                <p className="text-sm text-muted-foreground mb-4 max-w-2xl">
                  Recommendations for effective platform administration.
                </p>
                <div className="grid gap-4 md:grid-cols-2">
                  <Card className="border-0 shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Setup & Onboarding</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2.5">
                      {[
                        { tip: "Set up hierarchy first", detail: "Create Organizations → Business Units → then map users" },
                        { tip: "Use bulk import for scale", detail: "CSV import with org_key, bu_key saves hours vs. one-by-one" },
                        { tip: "Assign System Roles early", detail: "Users need roles to access any console" },
                        { tip: "Mark primary assignments", detail: "The primary flag controls default scoping for multi-org users" },
                        { tip: "Test with a pilot cohort", detail: "Create a small cohort, enroll them, and verify the full workflow" },
                      ].map((item, i) => (
                        <div key={i} className="flex items-start gap-2.5 p-2.5 rounded-lg bg-muted/30">
                          <div className="h-5 w-5 rounded-full bg-emerald-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                            <span className="text-[10px] font-bold text-white">{i + 1}</span>
                          </div>
                          <div>
                            <p className="text-xs font-semibold">{item.tip}</p>
                            <p className="text-[11px] text-muted-foreground">{item.detail}</p>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  <Card className="border-0 shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Ongoing Management</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2.5">
                      {[
                        { tip: "Monitor audit logs weekly", detail: "Check for unusual activity, failed logins, and unauthorized actions" },
                        { tip: "Use Console Access Matrix", detail: "Quick visual check of who has access to what — great for audits" },
                        { tip: "Export reports monthly", detail: "Keep records of enrollment progress and user activity for stakeholders" },
                        { tip: "Review overdue enrollments", detail: "Dashboard's Overdue KPI and Reports help identify at-risk learners" },
                        { tip: "Keep notifications tuned", detail: "Disable Weekly Digest if too noisy; enable Overdue Alerts for compliance" },
                      ].map((item, i) => (
                        <div key={i} className="flex items-start gap-2.5 p-2.5 rounded-lg bg-muted/30">
                          <div className="h-5 w-5 rounded-full bg-blue-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                            <span className="text-[10px] font-bold text-white">{i + 1}</span>
                          </div>
                          <div>
                            <p className="text-xs font-semibold">{item.tip}</p>
                            <p className="text-[11px] text-muted-foreground">{item.detail}</p>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </div>
              </div>

              <Separator />

              {/* Table Features Reference */}
              <div>
                <h2 className="text-lg font-semibold mb-1">Data Table Features</h2>
                <p className="text-sm text-muted-foreground mb-4 max-w-2xl">
                  All tables across the Admin Console share these capabilities.
                </p>
                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
                  {[
                    { icon: Search, label: "Search", desc: "Type to filter rows by any keyword in real-time" },
                    { icon: ArrowRight, label: "Sort", desc: "Click column headers with sort arrows to order data" },
                    { icon: Eye, label: "Filter", desc: "Some columns support value-based filtering (e.g., Status)" },
                    { icon: Repeat, label: "Refresh", desc: "Click the refresh icon to reload data without page reload" },
                  ].map((item) => (
                    <div key={item.label} className="p-3 rounded-lg border text-center">
                      <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center mx-auto mb-2">
                        <item.icon className="h-4 w-4 text-primary" />
                      </div>
                      <p className="text-sm font-semibold">{item.label}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Troubleshooting */}
              <div>
                <h2 className="text-lg font-semibold mb-1">Troubleshooting</h2>
                <p className="text-sm text-muted-foreground mb-4 max-w-2xl">
                  Quick fixes for common issues.
                </p>
                <div className="grid gap-3 md:grid-cols-2">
                  {[
                    {
                      problem: "User can't access a console",
                      solution: "Check Console Access Matrix → verify they have the correct System Role assigned → ensure account is Active",
                    },
                    {
                      problem: "Dropdown shows no options",
                      solution: "Ensure dependent data exists — e.g., Business Units need Organizations created first. Refresh the page.",
                    },
                    {
                      problem: "Bulk import failing",
                      solution: "Check CSV has required columns (username, email, name, password). Verify org_key and bu_key values exist in the system.",
                    },
                    {
                      problem: "Reports showing no data",
                      solution: "Adjust the date range filter. Ensure enrollments and users exist. Try a wider range like 'This year'.",
                    },
                    {
                      problem: "Audit log export empty",
                      solution: "Adjust filters — try 'All' for entity type and severity, wider date range. Export captures up to 1,000 entries.",
                    },
                    {
                      problem: "Content roles not working",
                      solution: "User needs both a System Role (Author) AND a Content Role per product. Check both pages.",
                    },
                  ].map((item, i) => (
                    <div key={i} className="p-3 rounded-lg border">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 text-amber-500 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">{item.problem}</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">{item.solution}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
