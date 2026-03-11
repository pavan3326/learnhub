import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import {
  Package,
  Layers,
  FileCode,
  Route,
  ClipboardCheck,
  Target,
  Medal,
  BadgeCheck,
  ImageIcon,
  Tags,
  HelpCircle,
  BookOpen,
  ArrowRight,
  ArrowDown,
  CheckCircle2,
  Eye,
  Edit3,
  MessageSquare,
  Shield,
  Upload,
  Clock,
  FileCheck,
  AlertCircle,
  Archive,
  Sparkles,
  Blocks,
  Workflow,
  Users,
  ChevronRight,
  Play,
  MousePointer,
  Type,
  GripVertical,
  BarChart3,
  Lightbulb,
  Zap,
  Globe,
  Lock,
  Repeat,
  Puzzle,
  CloudDownload,
  ClipboardList,
  FileText,
} from "lucide-react";

// ─── Content Hierarchy Node ─────────────────────────────────────────────────
function HierarchyNode({
  icon: Icon,
  title,
  subtitle,
  color,
  children,
  isLast,
}: {
  icon: typeof Package;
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
  icon: typeof Package;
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
  icon: typeof FileCode;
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

// ─── Block Type Pill ────────────────────────────────────────────────────────
function BlockPill({
  icon: Icon,
  label,
  color,
}: {
  icon: typeof FileCode;
  label: string;
  color: string;
}) {
  return (
    <div
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border ${color}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </div>
  );
}

// ─── Main Page ──────────────────────────────────────────────────────────────
export default function CMSAbout() {
  const [activeTab, setActiveTab] = useState("overview");

  const capabilities = [
    { label: "Create", allowed: true },
    { label: "Edit", allowed: true },
    { label: "Review", allowed: true },
    { label: "Approve", allowed: true },
    { label: "Publish", allowed: true },
    { label: "Delete", allowed: true },
    { label: "Assign Roles", allowed: true },
    { label: "View", allowed: true },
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
                <Blocks className="h-5 w-5 text-primary-foreground" />
              </div>
              <Badge variant="secondary" className="text-xs">
                Content Management System
              </Badge>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-2">
              CMS Console Guide
            </h1>
            <p className="text-muted-foreground text-base md:text-lg max-w-2xl leading-relaxed">
              Everything you need to create, manage, review, and publish
              enterprise learning content — from individual lessons to full
              certification programs.
            </p>
            <div className="flex flex-wrap gap-6 mt-6">
              {[
                { label: "Content Entities", value: "13 Types" },
                { label: "Content Roles", value: "7 Levels" },
                { label: "Block Editors", value: "8 Formats" },
                { label: "Workflow States", value: "4 Stages" },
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
                <Blocks className="h-3.5 w-3.5 mr-1.5" />
                Content Structure
              </TabsTrigger>
              <TabsTrigger value="features" className="text-xs">
                <Puzzle className="h-3.5 w-3.5 mr-1.5" />
                Features
              </TabsTrigger>
              <TabsTrigger value="roles" className="text-xs">
                <Users className="h-3.5 w-3.5 mr-1.5" />
                Roles & Permissions
              </TabsTrigger>
              <TabsTrigger value="workflow" className="text-xs">
                <Workflow className="h-3.5 w-3.5 mr-1.5" />
                Workflow
              </TabsTrigger>
              <TabsTrigger value="editor" className="text-xs">
                <Edit3 className="h-3.5 w-3.5 mr-1.5" />
                Unit Editor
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
                  The CMS is built on three core principles that make it scalable
                  for enterprise learning.
                </p>
                <div className="grid gap-4 md:grid-cols-3">
                  <Card className="border-0 shadow-sm bg-gradient-to-b from-blue-50/50 to-background dark:from-blue-950/20">
                    <CardContent className="pt-5 pb-4">
                      <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center mb-3">
                        <Repeat className="h-5 w-5 text-blue-600" />
                      </div>
                      <h3 className="font-semibold text-sm mb-1">Reuse-First</h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Create a Module or Unit once and link it to multiple Products
                        or Paths. Update once, reflect everywhere. No duplicate
                        content.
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
                        Seven content roles from Viewer to Owner, each with
                        precise permissions. Assign per-product for granular access
                        control.
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="border-0 shadow-sm bg-gradient-to-b from-emerald-50/50 to-background dark:from-emerald-950/20">
                    <CardContent className="pt-5 pb-4">
                      <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center mb-3">
                        <Globe className="h-5 w-5 text-emerald-600" />
                      </div>
                      <h3 className="font-semibold text-sm mb-1">Workflow-Driven</h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Every content item follows Draft → In Review → Published →
                        Archived. Full audit trail, comments, and scheduled
                        publishing.
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </div>

              {/* Quick Navigation */}
              <div>
                <h2 className="text-lg font-semibold mb-1">Quick Navigation</h2>
                <p className="text-sm text-muted-foreground mb-4">
                  Jump directly to any CMS area.
                </p>
                <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
                  {[
                    { icon: Package, label: "Products", desc: "Top-level learning programs", href: "/cms/products", color: "bg-blue-500" },
                    { icon: Layers, label: "Modules", desc: "Reusable content groupings", href: "/cms/modules", color: "bg-indigo-500" },
                    { icon: FileCode, label: "Learning Units", desc: "Atomic content blocks", href: "/cms/units", color: "bg-violet-500" },
                    { icon: Route, label: "Learning Paths", desc: "Guided learning sequences", href: "/cms/paths", color: "bg-purple-500" },
                    { icon: ClipboardCheck, label: "Assessments", desc: "Quizzes, exams & surveys", href: "/cms/assessments", color: "bg-pink-500" },
                    { icon: Target, label: "SimStudio", desc: "Interactive simulations", href: "/cms/simstudio", color: "bg-rose-500" },
                    { icon: Medal, label: "Certifications", desc: "Credential programs", href: "/cms/certifications", color: "bg-amber-500" },
                    { icon: BadgeCheck, label: "Badges", desc: "Achievement markers", href: "/cms/badges", color: "bg-yellow-500" },
                    { icon: ImageIcon, label: "Media Library", desc: "Digital asset management", href: "/cms/media", color: "bg-emerald-500" },
                    { icon: Tags, label: "Taxonomy", desc: "Topics, skills & personas", href: "/cms/taxonomy", color: "bg-teal-500" },
                    { icon: HelpCircle, label: "Knowledge Base", desc: "FAQs, glossary & features", href: "/cms/knowledge", color: "bg-cyan-500" },
                    { icon: CloudDownload, label: "Studio Import", desc: "Import content from Video Studio", href: "/cms/studio-import", color: "bg-orange-500" },
                    { icon: ClipboardList, label: "Questionnaires", desc: "Build onboarding & enrollment forms", href: "/cms/questionnaires", color: "bg-lime-600" },
                    { icon: FileText, label: "Audit Trail", desc: "CMS content change history", href: "/cms/audit-trail", color: "bg-slate-500" },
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
            {/* CONTENT HIERARCHY TAB                                       */}
            {/* ──────────────────────────────────────────────────────────── */}
            <TabsContent value="hierarchy" className="mt-6 space-y-8">
              <div>
                <h2 className="text-lg font-semibold mb-1">Content Architecture</h2>
                <p className="text-sm text-muted-foreground mb-6 max-w-2xl">
                  Content is organized in a hierarchical structure with reuse built
                  in. Each level can be independently authored and linked to
                  multiple parents.
                </p>

                <div className="grid gap-6 lg:grid-cols-2">
                  {/* Interactive Tree */}
                  <Card className="border-0 shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Hierarchy Tree</CardTitle>
                      <CardDescription className="text-xs">
                        Visual representation of the content nesting relationship
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <HierarchyNode
                        icon={Package}
                        title="Product"
                        subtitle="Top-level container (e.g., certification program)"
                        color="bg-blue-500"
                      >
                        <HierarchyNode
                          icon={Layers}
                          title="Module"
                          subtitle="Grouped content section (reusable across products)"
                          color="bg-indigo-500"
                        >
                          <HierarchyNode
                            icon={FileCode}
                            title="Learning Unit"
                            subtitle="Atomic content with blocks (text, video, code…)"
                            color="bg-violet-500"
                          >
                            <HierarchyNode
                              icon={Blocks}
                              title="Content Blocks"
                              subtitle="Text, Video, Image, Code, Quiz, Document, Embed"
                              color="bg-purple-400"
                              isLast
                            />
                          </HierarchyNode>
                        </HierarchyNode>
                        <HierarchyNode
                          icon={Route}
                          title="Learning Path"
                          subtitle="Guided unit sequence with assessment gates"
                          color="bg-pink-500"
                          isLast
                        />
                      </HierarchyNode>
                    </CardContent>
                  </Card>

                  {/* Reuse Diagram */}
                  <Card className="border-0 shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Reuse Model</CardTitle>
                      <CardDescription className="text-xs">
                        How content entities can be shared across multiple parents
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-3">
                        {[
                          {
                            from: "Module",
                            to: "multiple Products",
                            icon: Layers,
                            color: "text-indigo-500",
                            desc: "Create once, link to many products",
                          },
                          {
                            from: "Unit",
                            to: "multiple Modules & Paths",
                            icon: FileCode,
                            color: "text-violet-500",
                            desc: "Atomic piece reused across the platform",
                          },
                          {
                            from: "Assessment",
                            to: "Units, Paths, or standalone",
                            icon: ClipboardCheck,
                            color: "text-pink-500",
                            desc: "Flexible linking for knowledge checks",
                          },
                          {
                            from: "Simulation",
                            to: "Units (graded or practice)",
                            icon: Target,
                            color: "text-rose-500",
                            desc: "Interactive training linked to lessons",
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
                            <p className="text-xs font-medium">Key Benefit</p>
                            <p className="text-[11px] text-muted-foreground">
                              Update a Unit once, and every Product and Path using
                              it automatically reflects the change. Zero duplicate
                              maintenance.
                            </p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Supporting entities */}
                <div className="mt-6">
                  <h3 className="text-sm font-semibold mb-3">Supporting Entities</h3>
                  <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
                    {[
                      {
                        icon: Medal,
                        label: "Certifications",
                        desc: "Rule-based credentials (pass assessment, complete path, etc.)",
                        color: "bg-amber-500",
                      },
                      {
                        icon: BadgeCheck,
                        label: "Badges",
                        desc: "Achievement markers with trigger rules for gamification",
                        color: "bg-yellow-500",
                      },
                      {
                        icon: Tags,
                        label: "Taxonomy",
                        desc: "Topics, Skills, Personas, Skill Categories for content classification",
                        color: "bg-teal-500",
                      },
                      {
                        icon: HelpCircle,
                        label: "Knowledge Base",
                        desc: "FAQs, Glossary terms, Feature descriptions linked to content",
                        color: "bg-cyan-500",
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
                <h2 className="text-lg font-semibold mb-1">CMS Features</h2>
                <p className="text-sm text-muted-foreground mb-4 max-w-2xl">
                  A complete set of content management capabilities designed for
                  enterprise learning at scale.
                </p>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  <FeatureCard
                    icon={Package}
                    title="Product Management"
                    description="Create and manage top-level learning programs. Link modules, paths, taxonomy, FAQs. Full metadata editing with thumbnails, difficulty levels, and learning objectives."
                    tags={["CRUD", "Linking", "Thumbnails", "Metadata"]}
                    gradient="bg-gradient-to-r from-blue-500 to-blue-600"
                  />
                  <FeatureCard
                    icon={FileCode}
                    title="Block-Based Unit Editor"
                    description="Rich content authoring with 8 block types: Text (WYSIWYG), Video (YouTube/Vimeo/Loom), Image, Document, Code, Quiz, File, and Embed. Drag to reorder."
                    tags={["WYSIWYG", "Video", "Code", "Embed"]}
                    gradient="bg-gradient-to-r from-violet-500 to-violet-600"
                  />
                  <FeatureCard
                    icon={Target}
                    title="SimStudio"
                    description="Build click-through interactive simulations with screenshot-based steps. 4 hotspot types: Click, Type, Select, Drag & Drop. Heatmap analytics for instructors."
                    tags={["Hotspots", "Drag & Drop", "Analytics", "Grading"]}
                    gradient="bg-gradient-to-r from-rose-500 to-rose-600"
                  />
                  <FeatureCard
                    icon={ClipboardCheck}
                    title="Assessment Engine"
                    description="Create quizzes, exams, practice tests, and surveys. Multiple choice, true/false, short answer. JSON import for bulk creation. Configurable time limits and attempts."
                    tags={["Quiz", "Exam", "JSON Import", "Auto-grade"]}
                    gradient="bg-gradient-to-r from-pink-500 to-pink-600"
                  />
                  <FeatureCard
                    icon={Medal}
                    title="Certifications & Badges"
                    description="Rule-based credential engine. Certifications require passing assessments, completing paths, or products. Badges provide gamification through achievement triggers."
                    tags={["Rules", "Auto-award", "Templates", "Gamification"]}
                    gradient="bg-gradient-to-r from-amber-500 to-amber-600"
                  />
                  <FeatureCard
                    icon={ImageIcon}
                    title="Media Library (DAM)"
                    description="Digital Asset Management with folder hierarchy, multi-file upload (up to 100MB), grid/list views, category filters, and a MediaPicker used across the CMS."
                    tags={["Upload", "Folders", "10-file batch", "100MB"]}
                    gradient="bg-gradient-to-r from-emerald-500 to-emerald-600"
                  />
                  <FeatureCard
                    icon={Route}
                    title="Learning Paths"
                    description="Guided learning sequences with ordered units and assessment gates. Learners progress step-by-step, with pass-required checkpoints before advancing."
                    tags={["Sequencing", "Assessment Gates", "Progression"]}
                    gradient="bg-gradient-to-r from-purple-500 to-purple-600"
                  />
                  <FeatureCard
                    icon={Sparkles}
                    title="AI Learning Path Builder"
                    description="Gemini-powered path creation with 3 modes: goal-driven generation, auto-clustering, and path extension. Includes prerequisite inference and auto-badge generation."
                    tags={["AI Generation", "Auto-Cluster", "Prerequisites", "Badges"]}
                    gradient="bg-gradient-to-r from-indigo-500 to-indigo-600"
                  />
                  <FeatureCard
                    icon={Tags}
                    title="Taxonomy & Classification"
                    description="Four-tab taxonomy manager: Topics, Skills, Personas, and Skill Categories. Tag content for discoverability and learner skill tracking."
                    tags={["Topics", "Skills", "Personas", "Categories"]}
                    gradient="bg-gradient-to-r from-teal-500 to-teal-600"
                  />
                  <FeatureCard
                    icon={Workflow}
                    title="Workflow & Scheduling"
                    description="Full content lifecycle management with 4 status stages, threaded comments for review collaboration, scheduled publish/unpublish, and audit trail logging."
                    tags={["Review", "Comments", "Scheduling", "Audit"]}
                    gradient="bg-gradient-to-r from-sky-500 to-sky-600"
                  />
                  <FeatureCard
                    icon={CloudDownload}
                    title="Studio Import"
                    description="Pull SCORM packages, assessments, and learning context from LMS Video Studio. AI generates taxonomy and badges automatically. 3-step wizard: select target, choose projects, preview & confirm."
                    tags={["SCORM", "AI Taxonomy", "Auto-Badge", "Bulk Import"]}
                    gradient="bg-gradient-to-r from-orange-500 to-orange-600"
                  />
                  <FeatureCard
                    icon={ClipboardList}
                    title="Questionnaire Builder"
                    description="Design multi-step onboarding and enrollment questionnaires with configurable question types: single select, multi select, sliders, number inputs. Preview and publish directly from the builder."
                    tags={["Multi-step", "Onboarding", "Enrollment", "Builder"]}
                    gradient="bg-gradient-to-r from-lime-500 to-lime-600"
                  />
                  <FeatureCard
                    icon={HelpCircle}
                    title="Knowledge Base"
                    description="Manage FAQs, glossary terms, and feature descriptions that can be linked to products and learning units. Provides contextual help and reference material for learners."
                    tags={["FAQs", "Glossary", "Features", "Linking"]}
                    gradient="bg-gradient-to-r from-cyan-600 to-cyan-700"
                  />
                </div>
              </div>
            </TabsContent>

            {/* ──────────────────────────────────────────────────────────── */}
            {/* ROLES & PERMISSIONS TAB                                     */}
            {/* ──────────────────────────────────────────────────────────── */}
            <TabsContent value="roles" className="mt-6 space-y-8">
              <div>
                <h2 className="text-lg font-semibold mb-1">Content Roles</h2>
                <p className="text-sm text-muted-foreground mb-4 max-w-2xl">
                  Seven granular content roles assigned <strong>per product</strong>.
                  A user can be an Owner on one product and a Reviewer on another.
                </p>
                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  <RoleCard
                    title="Owner"
                    level={100}
                    description="Full control — delete, assign roles, quick-publish"
                    accent="bg-red-500"
                    capabilities={capabilities.map((c) => ({ ...c, allowed: true }))}
                  />
                  <RoleCard
                    title="Approver"
                    level={80}
                    description="Reviews and approves content for publishing"
                    accent="bg-orange-500"
                    capabilities={capabilities.map((c) => ({
                      ...c,
                      allowed: ["Create", "Edit", "Review", "Approve", "View"].includes(c.label),
                    }))}
                  />
                  <RoleCard
                    title="Publisher"
                    level={70}
                    description="Pushes approved content to live state"
                    accent="bg-amber-500"
                    capabilities={capabilities.map((c) => ({
                      ...c,
                      allowed: ["Create", "Edit", "Publish", "View"].includes(c.label),
                    }))}
                  />
                  <RoleCard
                    title="Author"
                    level={60}
                    description="Creates and edits content within products"
                    accent="bg-blue-500"
                    capabilities={capabilities.map((c) => ({
                      ...c,
                      allowed: ["Create", "Edit", "View"].includes(c.label),
                    }))}
                  />
                  <RoleCard
                    title="Editor"
                    level={50}
                    description="Edits existing content but cannot create new"
                    accent="bg-indigo-500"
                    capabilities={capabilities.map((c) => ({
                      ...c,
                      allowed: ["Edit", "View"].includes(c.label),
                    }))}
                  />
                  <RoleCard
                    title="Reviewer"
                    level={40}
                    description="Reviews content and leaves feedback comments"
                    accent="bg-violet-500"
                    capabilities={capabilities.map((c) => ({
                      ...c,
                      allowed: ["Review", "View"].includes(c.label),
                    }))}
                  />
                  <RoleCard
                    title="Viewer"
                    level={10}
                    description="Read-only access to view content"
                    accent="bg-gray-400"
                    capabilities={capabilities.map((c) => ({
                      ...c,
                      allowed: ["View"].includes(c.label),
                    }))}
                  />
                </div>
              </div>

              <Separator />

              {/* System Roles */}
              <div>
                <h2 className="text-lg font-semibold mb-1">System Role Access</h2>
                <p className="text-sm text-muted-foreground mb-4 max-w-2xl">
                  System roles determine which CMS menus are visible in the sidebar.
                </p>
                <div className="grid gap-4 md:grid-cols-3">
                  {[
                    {
                      role: "Super Admin",
                      icon: Shield,
                      color: "bg-red-500",
                      menus: 12,
                      access: "All CMS menus — full configuration control",
                      items: [
                        "Dashboard", "Products", "Modules", "Units", "Paths",
                        "Assessments", "SimStudio", "Certifications", "Badges",
                        "Media Library", "Taxonomy", "Analytics", "Studio Import",
                      ],
                    },
                    {
                      role: "BU Admin",
                      icon: Users,
                      color: "bg-blue-500",
                      menus: 11,
                      access: "All menus except Taxonomy (scoped to BU)",
                      items: [
                        "Dashboard", "Products", "Modules", "Units", "Paths",
                        "Assessments", "SimStudio", "Certifications", "Badges",
                        "Media Library", "Analytics",
                      ],
                    },
                    {
                      role: "Author",
                      icon: Edit3,
                      color: "bg-violet-500",
                      menus: 8,
                      access: "Content creation menus (scoped to assigned products)",
                      items: [
                        "Dashboard", "Products", "Modules", "Units", "Paths",
                        "Assessments", "SimStudio", "Media Library", "Studio Import",
                      ],
                    },
                  ].map((item) => (
                    <Card key={item.role} className="overflow-hidden">
                      <div className={`h-1 ${item.color}`} />
                      <CardContent className="pt-4 pb-3">
                        <div className="flex items-center gap-2 mb-2">
                          <div
                            className={`h-7 w-7 rounded-lg flex items-center justify-center ${item.color}`}
                          >
                            <item.icon className="h-3.5 w-3.5 text-white" />
                          </div>
                          <div>
                            <h4 className="text-sm font-semibold">{item.role}</h4>
                            <p className="text-[10px] text-muted-foreground">
                              {item.menus} menus
                            </p>
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground mb-3">
                          {item.access}
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {item.items.map((menu) => (
                            <Badge
                              key={menu}
                              variant="secondary"
                              className="text-[10px] px-1.5 py-0 font-normal"
                            >
                              {menu}
                            </Badge>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </TabsContent>

            {/* ──────────────────────────────────────────────────────────── */}
            {/* WORKFLOW TAB                                                */}
            {/* ──────────────────────────────────────────────────────────── */}
            <TabsContent value="workflow" className="mt-6 space-y-8">
              <div>
                <h2 className="text-lg font-semibold mb-1">Content Lifecycle</h2>
                <p className="text-sm text-muted-foreground mb-6 max-w-2xl">
                  Every content entity follows a four-stage publishing workflow
                  with role-based gates at each transition.
                </p>

                {/* Pipeline Visualization */}
                <Card className="border-0 shadow-sm mb-6">
                  <CardContent className="pt-6 pb-4">
                    <div className="flex items-center justify-center flex-wrap gap-y-4">
                      <WorkflowStep
                        icon={AlertCircle}
                        title="Draft"
                        description="Work in progress"
                        color="bg-gray-400"
                      />
                      <WorkflowStep
                        icon={Clock}
                        title="In Review"
                        description="Pending approval"
                        color="bg-amber-500"
                      />
                      <WorkflowStep
                        icon={FileCheck}
                        title="Published"
                        description="Live to learners"
                        color="bg-emerald-500"
                      />
                      <WorkflowStep
                        icon={Archive}
                        title="Archived"
                        description="Removed from catalog"
                        color="bg-slate-500"
                        isLast
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Transition details */}
                <div className="grid gap-4 md:grid-cols-2">
                  <Card className="border-0 shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Status Transitions</CardTitle>
                      <CardDescription className="text-xs">
                        Who can move content between states
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {[
                        {
                          from: "Draft",
                          to: "In Review",
                          who: "Author, Editor, Approver, Owner",
                          fromColor: "bg-gray-200 text-gray-700",
                          toColor: "bg-amber-100 text-amber-700",
                        },
                        {
                          from: "In Review",
                          to: "Published",
                          who: "Publisher, Owner",
                          fromColor: "bg-amber-100 text-amber-700",
                          toColor: "bg-emerald-100 text-emerald-700",
                        },
                        {
                          from: "Published",
                          to: "Archived",
                          who: "Publisher, Owner",
                          fromColor: "bg-emerald-100 text-emerald-700",
                          toColor: "bg-slate-200 text-slate-700",
                        },
                        {
                          from: "Any",
                          to: "Draft",
                          who: "Owner (reset)",
                          fromColor: "bg-primary/10 text-primary",
                          toColor: "bg-gray-200 text-gray-700",
                        },
                      ].map((t) => (
                        <div
                          key={`${t.from}-${t.to}`}
                          className="flex items-center gap-2 p-2.5 rounded-lg bg-muted/30"
                        >
                          <Badge className={`text-[10px] ${t.fromColor} border-0 shadow-none`}>
                            {t.from}
                          </Badge>
                          <ArrowRight className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                          <Badge className={`text-[10px] ${t.toColor} border-0 shadow-none`}>
                            {t.to}
                          </Badge>
                          <span className="text-[11px] text-muted-foreground ml-auto">
                            {t.who}
                          </span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  <Card className="border-0 shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Collaboration Tools</CardTitle>
                      <CardDescription className="text-xs">
                        Built-in tools for review and coordination
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {[
                        {
                          icon: MessageSquare,
                          title: "Threaded Comments",
                          desc: "Add, reply, and resolve comments on any content item. Review threads keep feedback organized.",
                        },
                        {
                          icon: Clock,
                          title: "Content Scheduling",
                          desc: "Schedule future publish and unpublish dates. Perfect for time-sensitive compliance or seasonal content.",
                        },
                        {
                          icon: Workflow,
                          title: "Audit Trail",
                          desc: "Every status transition is logged with user, timestamp, and notes. Full compliance-ready history.",
                        },
                        {
                          icon: BookOpen,
                          title: "Version History",
                          desc: "Content snapshots are captured on transitions and saves. Compare and restore previous versions.",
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
            </TabsContent>

            {/* ──────────────────────────────────────────────────────────── */}
            {/* UNIT EDITOR TAB                                             */}
            {/* ──────────────────────────────────────────────────────────── */}
            <TabsContent value="editor" className="mt-6 space-y-8">
              <div>
                <h2 className="text-lg font-semibold mb-1">Unit Editor — Block-Based Authoring</h2>
                <p className="text-sm text-muted-foreground mb-6 max-w-2xl">
                  The Unit Editor is where content creation happens. Build rich,
                  multi-format learning experiences using composable content blocks.
                </p>

                {/* Block types grid */}
                <Card className="border-0 shadow-sm mb-6">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Content Block Types</CardTitle>
                    <CardDescription className="text-xs">
                      8 block types available. Add, reorder, and edit blocks to
                      compose your lesson.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
                      {[
                        {
                          icon: Type,
                          label: "Text",
                          desc: "Rich text with WYSIWYG formatting — headings, bold, italic, lists, links",
                          color: "bg-blue-500/10 text-blue-600 border-blue-200",
                        },
                        {
                          icon: Play,
                          label: "Video",
                          desc: "Auto-detect YouTube, Vimeo, Loom or upload from Media Library",
                          color: "bg-red-500/10 text-red-600 border-red-200",
                        },
                        {
                          icon: ImageIcon,
                          label: "Image",
                          desc: "Upload images with alt text, captions, and responsive display",
                          color: "bg-emerald-500/10 text-emerald-600 border-emerald-200",
                        },
                        {
                          icon: FileCode,
                          label: "Code",
                          desc: "Syntax-highlighted code snippets for technical content",
                          color: "bg-violet-500/10 text-violet-600 border-violet-200",
                        },
                        {
                          icon: ClipboardCheck,
                          label: "Quiz",
                          desc: "Inline interactive quiz block within the lesson",
                          color: "bg-pink-500/10 text-pink-600 border-pink-200",
                        },
                        {
                          icon: BookOpen,
                          label: "Document",
                          desc: "Embed PDF, PowerPoint, and other document viewers",
                          color: "bg-amber-500/10 text-amber-600 border-amber-200",
                        },
                        {
                          icon: Upload,
                          label: "File",
                          desc: "Downloadable attachments for learners",
                          color: "bg-teal-500/10 text-teal-600 border-teal-200",
                        },
                        {
                          icon: Globe,
                          label: "Embed",
                          desc: "Iframe embed for external tools and interactive content",
                          color: "bg-cyan-500/10 text-cyan-600 border-cyan-200",
                        },
                      ].map((block) => (
                        <div
                          key={block.label}
                          className={`p-3 rounded-lg border ${block.color}`}
                        >
                          <div className="flex items-center gap-2 mb-1.5">
                            <block.icon className="h-4 w-4" />
                            <span className="text-sm font-semibold">{block.label}</span>
                          </div>
                          <p className="text-[11px] opacity-80 leading-relaxed">
                            {block.desc}
                          </p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* How to use */}
                <div className="grid gap-4 md:grid-cols-2">
                  <Card className="border-0 shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">How to Use the Editor</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {[
                        {
                          step: "1",
                          title: "Navigate to a Unit",
                          desc: 'Go to Learning Units → click a unit → click "Edit Content"',
                        },
                        {
                          step: "2",
                          title: "Add Blocks",
                          desc: "Click + Add Block at the bottom. Select the block type.",
                        },
                        {
                          step: "3",
                          title: "Edit Content",
                          desc: "Click any block to edit inline. Use the WYSIWYG toolbar for text.",
                        },
                        {
                          step: "4",
                          title: "Reorder Blocks",
                          desc: "Use the reorder controls to rearrange content blocks.",
                        },
                        {
                          step: "5",
                          title: "Save & Review",
                          desc: "Changes auto-save. Use the right panel for comments and scheduling.",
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

                  <Card className="border-0 shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">SimStudio — Interactive Simulations</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <p className="text-xs text-muted-foreground leading-relaxed mb-3">
                        Build click-through training simulations where learners interact
                        with real application screenshots.
                      </p>
                      <div className="space-y-2">
                        {[
                          {
                            icon: MousePointer,
                            label: "Click",
                            desc: "Learner clicks on the correct UI element",
                          },
                          {
                            icon: Type,
                            label: "Type",
                            desc: "Learner types expected text into a field",
                          },
                          {
                            icon: ClipboardCheck,
                            label: "Select",
                            desc: "Learner chooses the correct option",
                          },
                          {
                            icon: GripVertical,
                            label: "Drag & Drop",
                            desc: "Learner drags an item to its target zone",
                          },
                        ].map((ht) => (
                          <div
                            key={ht.label}
                            className="flex items-center gap-2.5 p-2 rounded-md bg-muted/30"
                          >
                            <div className="h-7 w-7 rounded-md bg-rose-500/10 flex items-center justify-center flex-shrink-0">
                              <ht.icon className="h-3.5 w-3.5 text-rose-600" />
                            </div>
                            <div>
                              <span className="text-xs font-medium">{ht.label}</span>
                              <span className="text-[11px] text-muted-foreground ml-1.5">
                                — {ht.desc}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/30 mt-2">
                        <div className="flex items-start gap-2">
                          <BarChart3 className="h-3.5 w-3.5 text-rose-600 mt-0.5 flex-shrink-0" />
                          <p className="text-[11px] text-rose-700 dark:text-rose-400">
                            <strong>Analytics:</strong> Instructors see click heatmaps,
                            per-step performance, and pass rates for every simulation.
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
