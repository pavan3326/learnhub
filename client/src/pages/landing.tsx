import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { motion, useInView } from "framer-motion";
import { LearnHubLogo } from "@/components/learnhub-logo";
import {
  GraduationCap,
  BookOpen,
  Award,
  Route,
  Target,
  MessageSquare,
  Video,
  FileText,
  Code,
  ClipboardCheck,
  BadgeCheck,
  Medal,
  Users,
  Shield,
  Layers,
  BarChart3,
  Sparkles,
  ArrowRight,
  ChevronRight,
  Menu,
  X,
  Zap,
  Globe,
  Lock,
  Smartphone,
  Search,
  Play,
  Building2,
  Briefcase,
  Wrench,
  Brain,
  Clock,
  GitBranch,
  Activity,
  Server,
  Cloud,
  Container,
  Network,
  Bell,
  BellRing,
  Mail,
  Send,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";

/* ── Animated Counter ── */
function AnimatedCounter({ end, suffix = "" }: { end: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });

  useEffect(() => {
    if (!inView) return;
    let start = 0;
    const duration = 2000;
    const step = Math.ceil(end / (duration / 16));
    const timer = setInterval(() => {
      start += step;
      if (start >= end) {
        setCount(end);
        clearInterval(timer);
      } else {
        setCount(start);
      }
    }, 16);
    return () => clearInterval(timer);
  }, [inView, end]);

  return <span ref={ref}>{count.toLocaleString()}{suffix}</span>;
}

/* ── Section wrapper with fade-in ── */
function Section({ children, className = "", id }: { children: React.ReactNode; className?: string; id?: string }) {
  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className={className}
    >
      {children}
    </motion.section>
  );
}

/* ── Nav links ── */
const navLinks = [
  { label: "Home", href: "#hero" },
  { label: "Product Academies", href: "#academies" },
  { label: "Learning Paths", href: "#content" },
  { label: "Certifications", href: "#certifications" },
  { label: "Capabilities", href: "#capabilities" },
  { label: "Architecture", href: "#architecture" },
];

/* ── Academy cards ── */
const academies = [
  {
    title: "WealthForce.ai Academy",
    description: "Learning programs covering wealth management workflows, advisory models, platform architecture, and implementation practices.",
    gradient: "from-blue-600 to-indigo-700",
    icon: Building2,
  },
  {
    title: "Insurance AI Academy",
    description: "Programs focused on insurance intelligence platforms and analytics capabilities.",
    gradient: "from-violet-600 to-purple-700",
    icon: Shield,
  },
  {
    title: "& Many More",
    description: "Academies for IDC, Capital Markets, Transaction Banking, and other Intellect product suites — continuously expanding.",
    gradient: "from-cyan-600 to-blue-700",
    icon: Layers,
  },
];

/* ── Content formats ── */
const contentFormats = [
  { icon: FileText, title: "Rich Text & Articles", desc: "Structured reading with callouts, code blocks, and formatted text." },
  { icon: Video, title: "Video Learning", desc: "Resume-from-last-position, bookmarks, transcripts, and speed control." },
  { icon: FileText, title: "Documents & PDFs", desc: "In-app viewer with highlights, annotations, and page-level tracking." },
  { icon: Code, title: "SCORM 1.2 & 2004", desc: "Upload, auto-extract, and play SCORM courseware with full CMI tracking." },
  { icon: Target, title: "SimStudio Simulations", desc: "Branching scenarios with decision points, scoring, and analytics." },
  { icon: Layers, title: "Interactive Elements", desc: "Embedded quizzes, accordions, tabs, audio, images, and embeds." },
];

/* ── Four consoles ── */
const consoles = [
  {
    title: "Learner Portal",
    icon: GraduationCap,
    color: "text-blue-600 bg-blue-50 dark:bg-blue-950/40",
    features: [
      "Dashboard with XP, streaks, leaderboard, and badges",
      "Course catalog with search and filtering",
      "Learning path subscriptions and progress tracking",
      "Discussion forums with threaded replies",
      "Bell notifications with notification center",
      "Certificate showcase and learning history",
    ],
  },
  {
    title: "Instructor Console",
    icon: Users,
    color: "text-green-600 bg-green-50 dark:bg-green-950/40",
    features: [
      "Cohort management for instructor-led learning",
      "Learner progress tracking with analytics",
      "Assessment grading interface",
      "Simulation analytics per cohort",
      "Announcements & learner nudge reminders",
      "Course insights and completion reports",
    ],
  },
  {
    title: "Admin Console",
    icon: Shield,
    color: "text-orange-600 bg-orange-50 dark:bg-orange-950/40",
    features: [
      "User management with bulk CSV import",
      "Organization → Business Unit hierarchy",
      "System roles and content role management",
      "Console access control per user",
      "Enrollment, cohort, and course management",
      "Broadcast notifications & email delivery",
      "Audit trail & access log with entity scoping",
    ],
  },
  {
    title: "CMS Console",
    icon: Layers,
    color: "text-purple-600 bg-purple-50 dark:bg-purple-950/40",
    features: [
      "Product → Module → Unit content hierarchy",
      "Block-based unit editor with 15+ block types",
      "Assessment builder with question banks",
      "SimStudio — interactive simulation builder",
      "Media library with GCS storage",
      "Workflow engine (Draft → Review → Published)",
      "Version history with diff & one-click rollback",
      "Auto-computed durations with cascade roll-up",
    ],
  },
];

/* ── Platform capabilities ── */
const capabilities = [
  { icon: Layers, title: "Structured Content Hierarchy", desc: "Products → Modules → Units → Blocks with ordering, taxonomy, and prerequisites." },
  { icon: Play, title: "Multi-Format Content Engine", desc: "Rich text, video, documents, SCORM, audio, code, quizzes, accordions, and embeds." },
  { icon: Target, title: "Interactive Simulations", desc: "Branching scenario builder with decision points, scoring, and per-learner analytics." },
  { icon: ClipboardCheck, title: "Assessment Engine", desc: "Question banks, timed exams, difficulty levels, randomization, and grading." },
  { icon: GitBranch, title: "Content Version Control", desc: "Full version history with snapshot-on-publish, side-by-side diff, and one-click rollback." },
  { icon: Clock, title: "Smart Duration Engine", desc: "Auto-computes estimated completion time from content blocks with human-paced reading buffers." },
  { icon: Medal, title: "Certifications & Badges", desc: "Rule-based issuance, digital certificates, achievement badges with celebrations." },
  { icon: Sparkles, title: "Gamification & Engagement", desc: "XP points, levels, streaks, leaderboards, confetti celebrations, and achievements." },
  { icon: MessageSquare, title: "Discussion Forums", desc: "Product-linked forums, threaded discussions, and community knowledge sharing." },
  { icon: Lock, title: "Enterprise Security", desc: "Server-side sessions with idle & absolute timeouts, concurrent session control, helmet headers, rate limiting, RBAC, and configurable session policies." },
  { icon: Building2, title: "Org & Access Management", desc: "Multi-level org hierarchy, system roles, content roles, and console access control." },
  { icon: BarChart3, title: "Learner Analytics", desc: "Progress tracking, time-spent analytics, content format breakdown, and reports." },
  { icon: Brain, title: "AI Learning Path Builder", desc: "AI-powered path generation with 3 modes: goal-driven, auto-cluster, and path extension. Includes prerequisite inference and badge linkage." },
  { icon: Search, title: "Search & Discovery", desc: "Global search with autocomplete, catalog filters, wishlist, and path discovery." },
  { icon: Smartphone, title: "Mobile Responsive", desc: "Full responsive design with bottom nav, collapsible sidebar, and touch-optimized UX." },
  { icon: Activity, title: "Enterprise Audit Trail", desc: "Dual-tab audit (Trail + Access Log), entity-scoped per console, link/unlink tracking, IP address, severity levels, and comprehensive learner activity events." },
  { icon: Bell, title: "Notifications & Email", desc: "Auto-triggered in-app notifications, real-time bell icon, email queue with branded templates, admin broadcast, and user preference controls." },
];

/* ── Roles ── */
const roles = [
  { icon: Briefcase, title: "Product Teams", desc: "Create and manage product academies, publish knowledge modules, and design learning journeys." },
  { icon: Code, title: "Engineering Teams", desc: "Deep-dive into platform architecture through simulations, code walkthroughs, and hands-on labs." },
  { icon: Globe, title: "Solution Architects", desc: "Build expertise in enterprise solution design with structured certification paths." },
  { icon: Wrench, title: "Delivery & Consulting", desc: "Develop implementation expertise through scenario-based simulations and domain programs." },
  { icon: Users, title: "Instructors & Trainers", desc: "Manage cohorts, track learner progress, grade assessments, and review analytics." },
  { icon: Shield, title: "Administrators", desc: "Control org structure, manage users and roles, monitor health, and review audit logs." },
];

export default function LandingPage() {
  const [, navigate] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [stats, setStats] = useState({ productAcademies: 0, learningPaths: 0, certifications: 0, badgesEarned: 0, activeLearners: 0, activeNow: 0, activeLastMonth: 0, unitsCompleted: 0 });
  const [archView, setArchView] = useState<"functional" | "technical" | "deployment">("functional");
  const [activeSection, setActiveSection] = useState("hero");

  useEffect(() => {
    fetch("/api/public/stats")
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (data) setStats(data); })
      .catch(() => {});
  }, []);

  // Track active section for nav highlighting
  useEffect(() => {
    const sectionIds = navLinks.map(l => l.href.replace("#", ""));
    const observers: IntersectionObserver[] = [];
    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const obs = new IntersectionObserver(
        ([entry]) => { if (entry.isIntersecting) setActiveSection(id); },
        { rootMargin: "-40% 0px -50% 0px", threshold: 0 }
      );
      obs.observe(el);
      observers.push(obs);
    });
    return () => observers.forEach(obs => obs.disconnect());
  }, []);

  // Reset architecture tab when scrolling back to that section
  useEffect(() => {
    if (activeSection === "architecture") setArchView("functional");
  }, [activeSection]);

  const scrollTo = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* ═══════════ TOP NAVIGATION ═══════════ */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border/50">
        <div className="max-w-7xl mx-auto flex items-center justify-between px-4 sm:px-6 h-16">
          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center">
              <LearnHubLogo className="h-5 w-5" variant="white" />
            </div>
            <div className="leading-tight">
              <span className="font-bold text-lg tracking-tight">LearnHub</span>
              <span className="hidden sm:block text-[10px] text-muted-foreground -mt-0.5 leading-none">
                IntellectAI Learning Platform
              </span>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => {
              const sectionId = link.href.replace("#", "");
              const isActive = activeSection === sectionId;
              return (
                <button
                  key={link.label}
                  onClick={() => scrollTo(sectionId)}
                  className={`px-3 py-2 text-sm font-medium transition-colors rounded-md ${
                    isActive
                      ? "text-primary bg-primary/10"
                      : "text-foreground/70 hover:text-foreground hover:bg-accent/50"
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            {/* Live active users pulse */}
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted/60 text-xs text-muted-foreground">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
              </span>
              <span><strong className="text-foreground">{stats.activeNow}</strong> online</span>
              <span className="text-border">|</span>
              <span><strong className="text-foreground">{stats.activeLastMonth.toLocaleString()}</strong> this month</span>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate("/login")} className="hidden sm:inline-flex">
              Sign In
            </Button>
            <Button size="sm" onClick={() => navigate("/login")} className="gap-1.5">
              My Learning <ArrowRight className="h-3.5 w-3.5" />
            </Button>
            <button
              className="lg:hidden p-2 text-muted-foreground hover:text-foreground"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden border-t border-border/50 bg-background/95 backdrop-blur-xl"
          >
            <div className="px-4 py-3 space-y-1">
              {navLinks.map((link) => {
                const sectionId = link.href.replace("#", "");
                const isActive = activeSection === sectionId;
                return (
                  <button
                    key={link.label}
                    onClick={() => scrollTo(sectionId)}
                    className={`block w-full text-left px-3 py-2.5 text-sm rounded-md ${
                      isActive
                        ? "text-primary bg-primary/10 font-medium"
                        : "text-foreground/70 hover:text-foreground hover:bg-accent/50"
                    }`}
                  >
                    {link.label}
                  </button>
                );
              })}
              <Button variant="outline" className="w-full mt-2" onClick={() => navigate("/login")}>
                Sign In
              </Button>
            </div>
          </motion.div>
        )}
      </header>

      {/* ═══════════ HERO SECTION ═══════════ */}
      <section id="hero" className="relative pt-16">
        {/* Background gradient mesh */}
        <div className="absolute inset-0 landing-mesh-bg" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(59,130,246,0.08),transparent_50%)]" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-20 pb-16 sm:pt-28 sm:pb-24">
          <div className="max-w-4xl mx-auto text-center">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
            >
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/20 bg-primary/5 text-primary text-sm font-medium mb-6">
                <Zap className="h-3.5 w-3.5" />
                Powered by IntellectAI
              </div>

              <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight">
                Learn
                <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent">Hub</span>
              </h1>

              <p className="mt-3 text-lg sm:text-xl text-muted-foreground font-medium max-w-2xl mx-auto">
                Capability Development Platform for IntellectAI Products and Teams
              </p>

              <p className="mt-5 text-base text-muted-foreground/80 max-w-3xl mx-auto leading-relaxed">
                An enterprise-grade learning platform that brings together structured product
                academies, interactive simulations, SCORM courseware, video learning, assessments,
                certifications, and gamified progress tracking — all in one place.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3"
            >
              <Button size="lg" onClick={() => scrollTo("academies")} className="gap-2 px-6 text-base">
                Explore Product Academies <ChevronRight className="h-4 w-4" />
              </Button>
              <Button size="lg" variant="outline" onClick={() => navigate("/login")} className="gap-2 px-6 text-base">
                Start Learning <ArrowRight className="h-4 w-4" />
              </Button>
            </motion.div>

            {/* Stats strip */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.4 }}
              className="mt-8 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4 sm:gap-6 max-w-5xl mx-auto"
            >
              {[
                { label: "Product Academies", value: stats.productAcademies },
                { label: "Learning Paths", value: stats.learningPaths },
                { label: "Units Completed", value: stats.unitsCompleted },
                { label: "Certifications", value: stats.certifications },
                { label: "Badges Earned", value: stats.badgesEarned },
                { label: "Registered Learners", value: stats.activeLearners },
              ].map((stat) => (
                <div key={stat.label} className="text-center">
                  <div className="text-2xl sm:text-3xl font-bold text-foreground">
                    <AnimatedCounter end={stat.value} />
                  </div>
                  <div className="text-xs sm:text-sm text-muted-foreground mt-0.5">{stat.label}</div>
                </div>
              ))}
            </motion.div>
          </div>
        </div>

        {/* Bottom fade */}
        <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-background to-transparent" />
      </section>

      {/* ═══════════ WHY LEARNHUB ═══════════ */}
      <Section id="why" className="py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wide uppercase mb-4">
              <Sparkles className="h-3.5 w-3.5" />
              The Platform
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight bg-gradient-to-r from-foreground via-foreground to-primary bg-clip-text text-transparent">Why LearnHub</h2>
            <p className="mt-4 text-muted-foreground text-lg leading-relaxed">
              As IntellectAI platforms evolve, teams require deep domain knowledge across products,
              architecture, and industry solutions. LearnHub provides a unified platform to build
              that capability — with built-in content management, progress tracking, gamification,
              and enterprise security.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: BookOpen,
                title: "Product Academies",
                desc: "Dedicated academies for each IntellectAI product — structured as Products → Modules → Learning Units with rich content blocks.",
                gradient: "from-blue-500 to-blue-600",
              },
              {
                icon: Route,
                title: "Structured Learning Paths",
                desc: "Multi-product learning journeys guiding learners through a curated sequence of modules, units, and assessments toward mastery.",
                gradient: "from-indigo-500 to-indigo-600",
              },
              {
                icon: ClipboardCheck,
                title: "Skill Development & Assessments",
                desc: "Timed quizzes, multi-attempt assessments with configurable pass marks, question banks with difficulty levels, and detailed analytics.",
                gradient: "from-violet-500 to-violet-600",
              },
              {
                icon: MessageSquare,
                title: "Knowledge Sharing",
                desc: "Discussion forums, threaded conversations, learner notes, video bookmarks, document annotations, and community-driven Q&A.",
                gradient: "from-purple-500 to-purple-600",
              },
            ].map((pillar) => (
              <div
                key={pillar.title}
                className="relative group p-6 rounded-2xl border border-border/60 bg-card hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
              >
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${pillar.gradient} flex items-center justify-center mb-4`}>
                  <pillar.icon className="h-6 w-6 text-white" />
                </div>
                <h3 className="font-semibold text-lg mb-2">{pillar.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{pillar.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </Section>

      {/* ═══════════ PRODUCT ACADEMIES ═══════════ */}
      <Section id="academies" className="py-20 sm:py-28 bg-accent/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wide uppercase mb-4">
              <GraduationCap className="h-3.5 w-3.5" />
              Structured Learning
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight bg-gradient-to-r from-foreground via-foreground to-primary bg-clip-text text-transparent">Product Academies</h2>
            <p className="mt-4 text-muted-foreground text-lg leading-relaxed">
              Each IntellectAI product has its own dedicated academy — a full learning ecosystem
              with modules, units, FAQs, glossary, features, and role-based personas so content
              is tailored to each team's needs.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {academies.map((academy) => (
              <motion.div
                key={academy.title}
                whileHover={{ y: -6 }}
                className="relative overflow-hidden rounded-2xl border border-border/40 bg-card shadow-sm hover:shadow-xl transition-shadow duration-300"
              >
                <div className={`h-2 bg-gradient-to-r ${academy.gradient}`} />
                <div className="p-6">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${academy.gradient} flex items-center justify-center mb-4`}>
                    <academy.icon className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="font-semibold text-lg mb-2">{academy.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{academy.description}</p>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Academy feature bullets */}
          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 max-w-5xl mx-auto">
            {[
              "Product → Module → Unit hierarchy",
              "Role Personas per product",
              "Skills & Topics taxonomy",
              "Glossary terms & FAQs",
              "Feature catalog per product",
              "Prerequisite chains",
              "Content workflow engine",
              "Full version history & rollback",
              "Review comments & collaboration",
              "Auto-computed estimated durations",
              "Cascade duration roll-up",
              "Badge & certification issuance",
            ].map((feature) => (
              <div key={feature} className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0" />
                {feature}
              </div>
            ))}
          </div>
        </div>
      </Section>

      {/* ═══════════ CONTENT FORMATS ═══════════ */}
      <Section id="content" className="py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wide uppercase mb-4">
              <Layers className="h-3.5 w-3.5" />
              Content Variety
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight bg-gradient-to-r from-foreground via-foreground to-primary bg-clip-text text-transparent">Multi-Format Learning Content</h2>
            <p className="mt-4 text-muted-foreground text-lg leading-relaxed">
              LearnHub supports a wide range of content formats within each Learning Unit,
              enabling rich, engaging learning experiences.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {contentFormats.map((format, i) => (
              <motion.div
                key={format.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="p-6 rounded-2xl border border-border/60 bg-card hover:shadow-lg hover:-translate-y-1 transition-all duration-200 group hover:border-primary/30"
              >
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/15 group-hover:scale-110 transition-all">
                  <format.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-1.5">{format.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{format.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </Section>

      {/* ═══════════ ASSESSMENTS, CERTIFICATIONS & BADGES ═══════════ */}
      <Section id="certifications" className="py-20 sm:py-28 bg-accent/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wide uppercase mb-4">
              <Award className="h-3.5 w-3.5" />
              Credentials
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight bg-gradient-to-r from-foreground via-foreground to-primary bg-clip-text text-transparent">Assessments, Certifications & Badges</h2>
            <p className="mt-4 text-muted-foreground text-lg leading-relaxed">
              A complete assessment and credentialing system — from question banks to timed exams
              to digital certifications and achievement badges.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Assessments */}
            <div className="p-6 rounded-2xl border border-border/60 bg-card">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center mb-4">
                <ClipboardCheck className="h-6 w-6 text-white" />
              </div>
              <h3 className="font-semibold text-lg mb-3">Assessments</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2"><span className="text-primary mt-1">•</span>Question banks with difficulty levels</li>
                <li className="flex items-start gap-2"><span className="text-primary mt-1">•</span>Timed exams with attempt limits</li>
                <li className="flex items-start gap-2"><span className="text-primary mt-1">•</span>Randomized ordering & shuffling</li>
                <li className="flex items-start gap-2"><span className="text-primary mt-1">•</span>Configurable pass marks</li>
                <li className="flex items-start gap-2"><span className="text-primary mt-1">•</span>Detailed score breakdowns</li>
              </ul>
            </div>

            {/* Certifications */}
            <div className="p-6 rounded-2xl border border-border/60 bg-card">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center mb-4">
                <Medal className="h-6 w-6 text-white" />
              </div>
              <h3 className="font-semibold text-lg mb-3">Certifications</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2"><span className="text-primary mt-1">•</span>Rule-based certification issuance</li>
                <li className="flex items-start gap-2"><span className="text-primary mt-1">•</span>Digital certificate generation</li>
                <li className="flex items-start gap-2"><span className="text-primary mt-1">•</span>Certificate verification & showcase</li>
                <li className="flex items-start gap-2"><span className="text-primary mt-1">•</span>Linked to paths or assessments</li>
                <li className="flex items-start gap-2"><span className="text-primary mt-1">•</span>Expiry tracking & renewal</li>
              </ul>
            </div>

            {/* Badges */}
            <div className="p-6 rounded-2xl border border-border/60 bg-card">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-violet-600 flex items-center justify-center mb-4">
                <BadgeCheck className="h-6 w-6 text-white" />
              </div>
              <h3 className="font-semibold text-lg mb-3">Badges</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2"><span className="text-primary mt-1">•</span>Achievement badges with trigger rules</li>
                <li className="flex items-start gap-2"><span className="text-primary mt-1">•</span>Customizable icon & color design</li>
                <li className="flex items-start gap-2"><span className="text-primary mt-1">•</span>Auto-issuance on milestones</li>
                <li className="flex items-start gap-2"><span className="text-primary mt-1">•</span>Celebration animations with confetti</li>
                <li className="flex items-start gap-2"><span className="text-primary mt-1">•</span>Badge showcase on dashboard</li>
              </ul>
            </div>
          </div>
        </div>
      </Section>

      {/* ═══════════ FOUR CONSOLES ═══════════ */}
      <Section id="consoles" className="py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wide uppercase mb-4">
              <Shield className="h-3.5 w-3.5" />
              Role-Based Access
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight bg-gradient-to-r from-foreground via-foreground to-primary bg-clip-text text-transparent">Four Purpose-Built Consoles</h2>
            <p className="mt-4 text-muted-foreground text-lg leading-relaxed">
              LearnHub is organized into four dedicated consoles, each designed for a specific role
              with granular entitlement-based access control.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {consoles.map((console, i) => (
              <motion.div
                key={console.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="p-6 rounded-2xl border border-border/60 bg-card hover:shadow-md transition-all"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${console.color}`}>
                    <console.icon className="h-5.5 w-5.5" />
                  </div>
                  <h3 className="font-semibold text-lg">{console.title}</h3>
                </div>
                <ul className="space-y-1.5">
                  {console.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <ChevronRight className="h-3.5 w-3.5 mt-0.5 text-primary/60 flex-shrink-0" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </div>
      </Section>

      {/* ═══════════ PLATFORM CAPABILITIES ═══════════ */}
      <Section id="capabilities" className="py-20 sm:py-28 bg-accent/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wide uppercase mb-4">
              <Zap className="h-3.5 w-3.5" />
              Built & Operational
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight bg-gradient-to-r from-foreground via-foreground to-primary bg-clip-text text-transparent">Enterprise Platform Capabilities</h2>
            <p className="mt-4 text-muted-foreground text-lg leading-relaxed">
              Every capability listed here is built, deployed, and operational.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {capabilities.map((cap, i) => (
              <motion.div
                key={cap.title}
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.04 }}
                className="p-5 rounded-xl border border-border/50 bg-card/80 hover:bg-card hover:shadow-sm transition-all group"
              >
                <cap.icon className="h-5 w-5 text-primary mb-2.5 group-hover:scale-110 transition-transform" />
                <h3 className="font-medium text-sm mb-1">{cap.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{cap.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </Section>

      {/* ═══════════ NOTIFICATIONS & NUDGES ═══════════ */}
      <Section id="notifications" className="py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wide uppercase mb-4">
              <BellRing className="h-3.5 w-3.5" />
              Smart Engagement
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight bg-gradient-to-r from-foreground via-foreground to-primary bg-clip-text text-transparent">Notifications & Nudges</h2>
            <p className="mt-4 text-muted-foreground text-lg leading-relaxed">
              An end-to-end notification engine that keeps every user informed across all four consoles —
              from automated learning nudges to admin broadcasts and email delivery.
            </p>
          </div>

          {/* How it works flow */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-14">
            {[
              { icon: Zap, title: "Auto-Triggered", desc: "Notifications fire automatically on enrollment, course completion, badge/certification earned, and new account creation.", color: "text-amber-600 bg-amber-50 dark:bg-amber-950/40" },
              { icon: Bell, title: "Real-Time Bell", desc: "Live bell icon with unread badge across all consoles. Dropdown shows recent notifications with type-specific icons and timestamps.", color: "text-blue-600 bg-blue-50 dark:bg-blue-950/40" },
              { icon: Mail, title: "Email Delivery", desc: "Queued email notifications with branded templates — Welcome, Enrollment, Completion, and Credential emails sent via configurable providers.", color: "text-green-600 bg-green-50 dark:bg-green-950/40" },
            ].map((item, i) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="p-6 rounded-2xl border border-border/60 bg-card text-center"
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4 ${item.color}`}>
                  <item.icon className="h-6 w-6" />
                </div>
                <h3 className="font-semibold text-lg mb-2">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
              </motion.div>
            ))}
          </div>

          {/* Notification types */}
          <div className="mb-14">
            <h3 className="text-xl font-semibold text-center mb-8">Six Notification Types</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {[
                { emoji: "📚", type: "Enrollment", desc: "Course enrollment confirmations", bg: "bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800" },
                { emoji: "🎉", type: "Completion", desc: "Course & path completions", bg: "bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800" },
                { emoji: "🏆", type: "Achievement", desc: "Badges & certifications earned", bg: "bg-purple-50 dark:bg-purple-950/30 border-purple-200 dark:border-purple-800" },
                { emoji: "📢", type: "Announcement", desc: "Admin & instructor broadcasts", bg: "bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800" },
                { emoji: "⏰", type: "Reminder", desc: "Learning nudges & grading alerts", bg: "bg-orange-50 dark:bg-orange-950/30 border-orange-200 dark:border-orange-800" },
                { emoji: "⚠️", type: "Deadline", desc: "Approaching deadlines & expiry", bg: "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800" },
              ].map((n, i) => (
                <motion.div
                  key={n.type}
                  initial={{ opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.06 }}
                  className={`p-4 rounded-xl border text-center ${n.bg}`}
                >
                  <span className="text-2xl block mb-2">{n.emoji}</span>
                  <h4 className="font-medium text-sm mb-1">{n.type}</h4>
                  <p className="text-xs text-muted-foreground">{n.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Console-wise breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              {
                title: "Learner Portal",
                icon: GraduationCap,
                color: "text-blue-600 bg-blue-50 dark:bg-blue-950/40",
                items: [
                  "Enrollment & completion alerts with deep links",
                  "Badge & certification earned celebrations",
                  "Deadline approaching & streak reminders",
                  "Admin broadcasts & instructor announcements",
                  "Notification center with All/Unread filters",
                ],
              },
              {
                title: "Instructor Console",
                icon: Users,
                color: "text-green-600 bg-green-50 dark:bg-green-950/40",
                items: [
                  "Learner completion milestones & cohort progress",
                  "Assessments awaiting grading reminders",
                  "Send announcements to entire cohort",
                  "Individual learner nudge reminders",
                  "Teaching achievement milestones",
                ],
              },
              {
                title: "Admin Console",
                icon: Shield,
                color: "text-orange-600 bg-orange-50 dark:bg-orange-950/40",
                items: [
                  "Compose & broadcast to All / Learners / Instructors / Admins",
                  "Toggle notification templates on/off",
                  "Email delivery history with send status tracking",
                  "Platform milestone & compliance reminders",
                  "License renewal & audit review deadlines",
                ],
              },
              {
                title: "CMS Console",
                icon: Layers,
                color: "text-purple-600 bg-purple-50 dark:bg-purple-950/40",
                items: [
                  "Content published & version update alerts",
                  "Drafts pending review in workflow queue",
                  "Studio import — new videos available",
                  "Media re-upload & broken reference alerts",
                  "System-wide announcement visibility",
                ],
              },
            ].map((console, i) => (
              <motion.div
                key={console.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="p-6 rounded-2xl border border-border/60 bg-card"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${console.color}`}>
                    <console.icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold text-lg">{console.title}</h3>
                </div>
                <ul className="space-y-2">
                  {console.items.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <CheckCircle2 className="h-4 w-4 mt-0.5 text-primary/60 flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>

          {/* Email templates summary */}
          <div className="mt-14">
            <h3 className="text-xl font-semibold text-center mb-8">Branded Email Templates</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { icon: Sparkles, title: "Welcome", desc: "Account creation with Browse Courses CTA" },
                { icon: BookOpen, title: "Enrollment", desc: "Course enrollment with Start Learning CTA" },
                { icon: Award, title: "Completion", desc: "Course completion with View Achievements CTA" },
                { icon: Medal, title: "Credential", desc: "Badge & cert earned with View Credentials CTA" },
              ].map((tpl, i) => (
                <motion.div
                  key={tpl.title}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                  className="p-4 rounded-xl border border-border/50 bg-card/80 text-center"
                >
                  <tpl.icon className="h-5 w-5 text-primary mx-auto mb-2" />
                  <h4 className="font-medium text-sm mb-1">{tpl.title}</h4>
                  <p className="text-xs text-muted-foreground">{tpl.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>

          {/* User controls callout */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mt-10 p-6 rounded-2xl border border-primary/20 bg-primary/5 text-center"
          >
            <div className="flex items-center justify-center gap-2 mb-3">
              <BellRing className="h-5 w-5 text-primary" />
              <h3 className="font-semibold text-lg">User-Controlled Preferences</h3>
            </div>
            <p className="text-sm text-muted-foreground max-w-2xl mx-auto">
              Every user can manage their notification preferences from Settings — toggle email notifications
              per category, while in-app notifications always remain active. Admins can enable or disable
              notification templates platform-wide from the Admin Console.
            </p>
          </motion.div>
        </div>
      </Section>

      {/* ═══════════ ARCHITECTURE ═══════════ */}
      <Section id="architecture" className="py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wide uppercase mb-4">
              <Server className="h-3.5 w-3.5" />
              Technical Deep Dive
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight bg-gradient-to-r from-foreground via-foreground to-primary bg-clip-text text-transparent">Platform Architecture</h2>
            <p className="mt-4 text-muted-foreground text-lg leading-relaxed">
              Enterprise-grade layered architecture with full audit compliance, role-based security, and horizontal scalability.
            </p>
          </div>

          {/* Tab Switcher */}
          <div className="flex justify-center gap-2 mb-10">
            <button
              onClick={() => setArchView("functional")}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                archView === "functional"
                  ? "bg-primary text-primary-foreground shadow-md"
                  : "bg-accent/60 text-muted-foreground hover:text-foreground hover:bg-accent"
              }`}
            >
              <Layers className="h-4 w-4" />
              Functional Architecture
            </button>
            <button
              onClick={() => setArchView("technical")}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                archView === "technical"
                  ? "bg-primary text-primary-foreground shadow-md"
                  : "bg-accent/60 text-muted-foreground hover:text-foreground hover:bg-accent"
              }`}
            >
              <Code className="h-4 w-4" />
              Technical Architecture
            </button>
            <button
              onClick={() => setArchView("deployment")}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                archView === "deployment"
                  ? "bg-primary text-primary-foreground shadow-md"
                  : "bg-accent/60 text-muted-foreground hover:text-foreground hover:bg-accent"
              }`}
            >
              <Cloud className="h-4 w-4" />
              Deployment Architecture
            </button>
          </div>

          {archView === "functional" ? (
            <motion.div
              key="functional"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <div className="rounded-2xl border border-border/60 bg-card overflow-hidden shadow-sm">
                {/* Experience Layer */}
                <div className="border-b border-border/40">
                  <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-5 py-2.5 flex items-center justify-between">
                    <span className="text-white font-semibold text-sm tracking-wide uppercase">Experience Layer</span>
                    <span className="text-blue-200 text-xs hidden sm:block">4 Role-Based Consoles</span>
                  </div>
                  <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {[
                      { n: "Learner Portal", d: "Dashboard · Catalog · Progress · Forums · Certificates · Notifications" },
                      { n: "Instructor Console", d: "Cohorts · Grading · Analytics · Announcements · Nudges" },
                      { n: "Admin Console", d: "Users · Orgs · Roles · Audit · Notifications · Broadcast" },
                      { n: "CMS Console", d: "Content Authoring · Workflow · Media · Taxonomy" },
                    ].map((item) => (
                      <div key={item.n} className="p-3 rounded-lg bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/40 dark:border-blue-800/20">
                        <div className="font-medium text-sm mb-0.5">{item.n}</div>
                        <div className="text-[11px] text-muted-foreground leading-relaxed">{item.d}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Core Capabilities */}
                <div className="border-b border-border/40">
                  <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 px-5 py-2.5 flex items-center justify-between">
                    <span className="text-white font-semibold text-sm tracking-wide uppercase">Core Capabilities</span>
                    <span className="text-indigo-200 text-xs hidden sm:block">Business Logic &amp; Content Engine</span>
                  </div>
                  <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {[
                      { n: "Content Management", d: "Products · Modules · Units · Blocks · Versioning" },
                      { n: "Learning Delivery", d: "Paths · Enrollments · SCORM · Video · Progress" },
                      { n: "Assessment Engine", d: "Question Banks · Exams · Scoring · Attempts" },
                      { n: "Engagement & Gamification", d: "XP · Levels · Streaks · Leaderboards · Badges" },
                    ].map((item) => (
                      <div key={item.n} className="p-3 rounded-lg bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/40 dark:border-indigo-800/20">
                        <div className="font-medium text-sm mb-0.5">{item.n}</div>
                        <div className="text-[11px] text-muted-foreground leading-relaxed">{item.d}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Platform Services */}
                <div className="border-b border-border/40">
                  <div className="bg-gradient-to-r from-violet-600 to-violet-700 px-5 py-2.5 flex items-center justify-between">
                    <span className="text-white font-semibold text-sm tracking-wide uppercase">Platform Services</span>
                    <span className="text-violet-200 text-xs hidden sm:block">Cross-Cutting Middleware</span>
                  </div>
                  <div className="p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    {[
                      { n: "Security & RBAC", d: "Auth · Session Timeouts · Concurrent Limits · Roles · Entitlements" },
                      { n: "Workflow Engine", d: "Draft → Review → Publish → Archive" },
                      { n: "Audit Trail", d: "Scoped Audit · Link Tracking · Access Log · Compliance" },
                      { n: "Notification Engine", d: "In-App Bell · Email Queue · Broadcast · Auto-Triggers" },
                      { n: "Duration Engine", d: "Block Analysis · Buffer · Cascade" },
                      { n: "Analytics", d: "Progress · Time-Spent · Scores · Reports" },
                      { n: "Version Control", d: "Snapshots · Diff · Restore · History" },
                    ].map((item) => (
                      <div key={item.n} className="p-2.5 rounded-lg bg-violet-50/50 dark:bg-violet-950/20 border border-violet-200/40 dark:border-violet-800/20">
                        <div className="font-medium text-xs mb-0.5">{item.n}</div>
                        <div className="text-[10px] text-muted-foreground leading-relaxed">{item.d}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Data & Infrastructure */}
                <div>
                  <div className="bg-gradient-to-r from-slate-600 to-slate-700 px-5 py-2.5 flex items-center justify-between">
                    <span className="text-white font-semibold text-sm tracking-wide uppercase">Data &amp; Infrastructure</span>
                    <span className="text-slate-300 text-xs hidden sm:block">Storage, Compute &amp; CI/CD</span>
                  </div>
                  <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {[
                      { n: "PostgreSQL", d: "Drizzle ORM · 50+ Tables · Migrations · JSONB" },
                      { n: "Cloud Storage", d: "Google Cloud Storage · Media · SCORM Packages" },
                      { n: "Containerization", d: "Docker · Nginx Reverse Proxy · Health Checks" },
                      { n: "CI/CD Pipeline", d: "GitHub Actions · Auto Build · Deploy to GCP" },
                    ].map((item) => (
                      <div key={item.n} className="p-3 rounded-lg bg-slate-50/50 dark:bg-slate-950/20 border border-slate-200/40 dark:border-slate-800/20">
                        <div className="font-medium text-sm mb-0.5">{item.n}</div>
                        <div className="text-[11px] text-muted-foreground leading-relaxed">{item.d}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Legend */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded bg-gradient-to-r from-blue-600 to-blue-700" />
                  <span>Experience</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded bg-gradient-to-r from-indigo-600 to-indigo-700" />
                  <span>Capabilities</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded bg-gradient-to-r from-violet-600 to-violet-700" />
                  <span>Platform Services</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded bg-gradient-to-r from-slate-600 to-slate-700" />
                  <span>Infrastructure</span>
                </div>
              </div>
            </motion.div>
          ) : archView === "technical" ? (
            <motion.div
              key="technical"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <div className="rounded-2xl border border-border/60 bg-card overflow-hidden shadow-sm">
                {[
                  {
                    label: "Client",
                    sub: "Presentation & UI",
                    gradient: "from-blue-600 to-blue-700",
                    labelColor: "text-blue-200",
                    techs: ["React 18", "TypeScript", "TanStack Query", "Wouter", "Tailwind CSS", "Framer Motion", "Lucide Icons", "Vite"],
                  },
                  {
                    label: "API Gateway",
                    sub: "Request Handling & Auth",
                    gradient: "from-cyan-600 to-cyan-700",
                    labelColor: "text-cyan-200",
                    techs: ["Express.js", "REST API", "Session Auth", "Rate Limiting", "Helmet", "CORS", "Compression"],
                  },
                  {
                    label: "Domain Services",
                    sub: "Business Logic",
                    gradient: "from-indigo-600 to-indigo-700",
                    labelColor: "text-indigo-200",
                    techs: ["Workflow Engine", "Duration Engine", "SCORM Processor", "Audit Service", "Badge Engine", "Notification Engine", "Email Service", "Version Manager", "SimStudio"],
                  },
                  {
                    label: "Data Access",
                    sub: "Persistence & Storage",
                    gradient: "from-violet-600 to-violet-700",
                    labelColor: "text-violet-200",
                    techs: ["PostgreSQL 15", "Drizzle ORM", "Connection Pool (50)", "JSONB Columns", "Server Sessions", "Google Cloud Storage", "DB Migrations"],
                  },
                  {
                    label: "Infrastructure",
                    sub: "Compute & Deployment",
                    gradient: "from-slate-600 to-slate-700",
                    labelColor: "text-slate-300",
                    techs: ["Docker", "Nginx", "GCP Compute Engine", "GitHub Actions", "esbuild", "Node.js 20", "SSL/TLS"],
                  },
                ].map((tier, i, arr) => (
                  <div key={tier.label} className={i < arr.length - 1 ? "border-b border-border/40" : ""}>
                    <div className={`bg-gradient-to-r ${tier.gradient} px-5 py-2.5 flex items-center justify-between`}>
                      <span className="text-white font-semibold text-sm tracking-wide uppercase">{tier.label}</span>
                      <span className={`${tier.labelColor} text-xs hidden sm:block`}>{tier.sub}</span>
                    </div>
                    <div className="px-5 py-4">
                      <div className="flex flex-wrap gap-2">
                        {tier.techs.map((tech) => (
                          <span
                            key={tech}
                            className="px-3 py-1.5 text-xs font-medium rounded-full border border-border/50 bg-accent/40 text-foreground/80"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Architecture Decision Notes */}
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { title: "Monolith-First", desc: "Single deployable unit for operational simplicity — ready for service extraction when scale demands." },
                  { title: "Audit Everything", desc: "Every mutation is logged with actor, entity, IP, timestamp, and severity for full enterprise compliance." },
                  { title: "Zero-Downtime Deploy", desc: "Docker + Nginx + GitHub Actions pipeline enables rolling deployments on every push to main." },
                ].map((note) => (
                  <div key={note.title} className="p-4 rounded-xl border border-border/50 bg-accent/20">
                    <div className="font-medium text-sm mb-1">{note.title}</div>
                    <div className="text-xs text-muted-foreground leading-relaxed">{note.desc}</div>
                  </div>
                ))}
              </div>
            </motion.div>
          ) : archView === "deployment" ? (
            <motion.div
              key="deployment"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              {/* Live Environment Diagram */}
              <div className="rounded-2xl border border-border/60 bg-card overflow-hidden shadow-sm">
                {/* Internet / Users */}
                <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 px-5 py-2.5 flex items-center justify-between">
                  <span className="text-white font-semibold text-sm tracking-wide uppercase">Internet / Users</span>
                  <span className="text-emerald-200 text-xs hidden sm:block">HTTPS Traffic</span>
                </div>
                <div className="p-4">
                  <div className="flex flex-wrap gap-3 justify-center">
                    {[
                      { n: "LearnHub", d: "learnhub.35.200.228.50.sslip.io", icon: "🎓" },
                      { n: "Video Studio", d: "35.200.228.50.sslip.io", icon: "🎬" },
                    ].map((item) => (
                      <div key={item.n} className="px-4 py-3 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/40 dark:border-emerald-800/20 text-center min-w-[200px]">
                        <div className="text-lg mb-1">{item.icon}</div>
                        <div className="font-medium text-sm">{item.n}</div>
                        <div className="text-[10px] text-muted-foreground font-mono mt-0.5">{item.d}</div>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-center my-3">
                    <div className="flex flex-col items-center text-muted-foreground">
                      <div className="w-px h-4 bg-border" />
                      <span className="text-[10px] px-2 py-0.5 rounded bg-accent/60">HTTPS :443</span>
                      <div className="w-px h-4 bg-border" />
                    </div>
                  </div>
                </div>

                {/* Caddy Reverse Proxy */}
                <div className="border-t border-border/40">
                  <div className="bg-gradient-to-r from-amber-600 to-amber-700 px-5 py-2.5 flex items-center justify-between">
                    <span className="text-white font-semibold text-sm tracking-wide uppercase">Caddy — Reverse Proxy & SSL</span>
                    <span className="text-amber-200 text-xs hidden sm:block">Auto Let's Encrypt Certificates</span>
                  </div>
                  <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      { n: "Auto SSL", d: "Let's Encrypt ACME HTTP-01 challenge" },
                      { n: "HTTP → HTTPS", d: "Port 80 redirects to 443 automatically" },
                      { n: "Reverse Proxy", d: "Routes subdomains to app containers" },
                    ].map((item) => (
                      <div key={item.n} className="p-2.5 rounded-lg bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/40 dark:border-amber-800/20">
                        <div className="font-medium text-xs">{item.n}</div>
                        <div className="text-[10px] text-muted-foreground leading-relaxed">{item.d}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Docker Containers */}
                <div className="border-t border-border/40">
                  <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-5 py-2.5 flex items-center justify-between">
                    <span className="text-white font-semibold text-sm tracking-wide uppercase">Docker Containers</span>
                    <span className="text-blue-200 text-xs hidden sm:block">GCP Compute Engine — asia-south1-a</span>
                  </div>
                  <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-lg bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/40 dark:border-blue-800/20">
                      <div className="flex items-center gap-2 mb-2">
                        <Server className="h-4 w-4 text-blue-600" />
                        <span className="font-semibold text-sm">learnhub</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">:5000</span>
                      </div>
                      <div className="space-y-1 text-[11px] text-muted-foreground">
                        <div>Node.js 20 · Express.js · React 18</div>
                        <div>4 GB RAM · 1.5 CPU cores</div>
                        <div>Session auth · Helmet · CORS</div>
                        <div>Drizzle ORM · 50+ tables</div>
                      </div>
                    </div>
                    <div className="p-4 rounded-lg bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/40 dark:border-blue-800/20">
                      <div className="flex items-center gap-2 mb-2">
                        <Server className="h-4 w-4 text-blue-600" />
                        <span className="font-semibold text-sm">lms-studio</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">:3000</span>
                      </div>
                      <div className="space-y-1 text-[11px] text-muted-foreground">
                        <div>Node.js 20 · Express.js · Vite</div>
                        <div>Video content authoring</div>
                        <div>SCORM package creation</div>
                        <div>API integration with LearnHub</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Data Layer */}
                <div className="border-t border-border/40">
                  <div className="bg-gradient-to-r from-violet-600 to-violet-700 px-5 py-2.5 flex items-center justify-between">
                    <span className="text-white font-semibold text-sm tracking-wide uppercase">Data & Storage</span>
                    <span className="text-violet-200 text-xs hidden sm:block">Managed Cloud Services</span>
                  </div>
                  <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg bg-violet-50/50 dark:bg-violet-950/20 border border-violet-200/40 dark:border-violet-800/20">
                      <div className="font-medium text-sm mb-0.5">PostgreSQL</div>
                      <div className="text-[11px] text-muted-foreground">Cloud SQL · 50+ tables · JSONB · Drizzle migrations · Connection pool (50)</div>
                    </div>
                    <div className="p-3 rounded-lg bg-violet-50/50 dark:bg-violet-950/20 border border-violet-200/40 dark:border-violet-800/20">
                      <div className="font-medium text-sm mb-0.5">Google Cloud Storage</div>
                      <div className="text-[11px] text-muted-foreground">Media files · SCORM packages · User uploads · Service account auth</div>
                    </div>
                  </div>
                </div>

                {/* CI/CD Pipeline */}
                <div className="border-t border-border/40">
                  <div className="bg-gradient-to-r from-slate-600 to-slate-700 px-5 py-2.5 flex items-center justify-between">
                    <span className="text-white font-semibold text-sm tracking-wide uppercase">CI/CD Pipeline</span>
                    <span className="text-slate-300 text-xs hidden sm:block">GitHub Actions → GCP</span>
                  </div>
                  <div className="p-4">
                    <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
                      {[
                        { step: "Push to main", color: "bg-slate-100 dark:bg-slate-800" },
                        { step: "→" },
                        { step: "GitHub Actions", color: "bg-slate-100 dark:bg-slate-800" },
                        { step: "→" },
                        { step: "npm ci + build", color: "bg-slate-100 dark:bg-slate-800" },
                        { step: "→" },
                        { step: "SCP to VM", color: "bg-slate-100 dark:bg-slate-800" },
                        { step: "→" },
                        { step: "Docker build", color: "bg-slate-100 dark:bg-slate-800" },
                        { step: "→" },
                        { step: "Health check ✓", color: "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300" },
                      ].map((item, i) => (
                        item.color ? (
                          <span key={i} className={`px-3 py-1.5 rounded-full font-medium ${item.color}`}>{item.step}</span>
                        ) : (
                          <span key={i} className="text-muted-foreground">{item.step}</span>
                        )
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Deployment Notes */}
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { title: "Zero-Downtime Deploy", desc: "Docker container swap with health check validation — 6 retries at 5s intervals before rollback." },
                  { title: "Auto SSL Renewal", desc: "Caddy handles certificate lifecycle automatically — no manual intervention or cron jobs needed." },
                  { title: "Secrets in GitHub", desc: "All credentials stored as GitHub Secrets, injected at deploy time — never committed to code." },
                ].map((note) => (
                  <div key={note.title} className="p-4 rounded-xl border border-border/50 bg-accent/20">
                    <div className="font-medium text-sm mb-1">{note.title}</div>
                    <div className="text-xs text-muted-foreground leading-relaxed">{note.desc}</div>
                  </div>
                ))}
              </div>
            </motion.div>
          ) : null}
        </div>
      </Section>

      {/* ═══════════ WHO IT'S FOR ═══════════ */}
      <Section id="roles" className="py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wide uppercase mb-4">
              <Users className="h-3.5 w-3.5" />
              Target Audience
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight bg-gradient-to-r from-foreground via-foreground to-primary bg-clip-text text-transparent">Designed for IntellectAI Teams</h2>
            <p className="mt-4 text-muted-foreground text-lg leading-relaxed">
              LearnHub supports capability development across multiple roles within the IntellectAI ecosystem.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {roles.map((role, i) => (
              <motion.div
                key={role.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="flex gap-4 p-5 rounded-2xl border border-border/60 bg-card hover:shadow-md transition-all hover:-translate-y-0.5"
              >
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <role.icon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold mb-1">{role.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{role.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </Section>

      {/* ═══════════ PLATFORM VISION / CTA ═══════════ */}
      <Section className="py-20 sm:py-28 bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Building Capability Across IntellectAI
          </h2>
          <p className="mt-5 text-lg text-blue-100 leading-relaxed max-w-3xl mx-auto">
            LearnHub is a fully built, enterprise-grade learning platform. It integrates content
            authoring, structured learning paths, interactive simulations, SCORM support, gamified
            engagement, and enterprise-level security — all deployed and operational.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              size="lg"
              variant="secondary"
              onClick={() => navigate("/login")}
              className="gap-2 px-6 text-base bg-white text-blue-700 hover:bg-blue-50"
            >
              Get Started <ArrowRight className="h-4 w-4" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => scrollTo("academies")}
              className="gap-2 px-6 text-base border-white/30 text-white hover:bg-white/10"
            >
              Explore Academies
            </Button>
          </div>
        </div>
      </Section>

      {/* ═══════════ FOOTER ═══════════ */}
      <footer className="border-t border-border/50 bg-card/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Brand */}
            <div className="md:col-span-2">
              <div className="flex items-center gap-2.5 mb-3">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center">
                  <LearnHubLogo className="h-4 w-4" variant="white" />
                </div>
                <span className="font-bold text-lg">LearnHub</span>
              </div>
              <p className="text-sm text-muted-foreground max-w-md leading-relaxed">
                Capability Development Platform for IntellectAI Products and Teams.
              </p>
              <div className="mt-4 text-xs text-muted-foreground/70">
                Powered by IntellectAI — Part of Intellect Design Arena Ltd
              </div>
            </div>

            {/* Platform links */}
            <div>
              <h4 className="font-semibold text-sm mb-3">Platform</h4>
              <div className="space-y-2">
                {[
                  { label: "Product Academies", target: "academies" },
                  { label: "Learning Paths", target: "content" },
                  { label: "Certifications", target: "certifications" },
                  { label: "Capabilities", target: "capabilities" },
                  { label: "Architecture", target: "architecture" },
                ].map((link) => (
                  <button
                    key={link.label}
                    onClick={() => scrollTo(link.target)}
                    className="block text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {link.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Company links */}
            <div>
              <h4 className="font-semibold text-sm mb-3">Company</h4>
              <div className="space-y-2">
                {["About IntellectAI", "About Intellect Design Arena", "Support"].map((label) => (
                  <span key={label} className="block text-sm text-muted-foreground">
                    {label}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-border/40 text-center text-xs text-muted-foreground/60">
            © {new Date().getFullYear()} IntellectAI. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
