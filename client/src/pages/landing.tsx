import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { motion, useInView } from "framer-motion";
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
      "Certificate showcase and learning history",
      "Video bookmarks, document annotations, and notes",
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
      "Announcement broadcasting",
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
      "Audit logs and reporting dashboard",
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
    ],
  },
];

/* ── Platform capabilities ── */
const capabilities = [
  { icon: Layers, title: "Structured Content Hierarchy", desc: "Products → Modules → Units → Blocks with ordering, taxonomy, and prerequisites." },
  { icon: Play, title: "Multi-Format Content Engine", desc: "Rich text, video, documents, SCORM, audio, code, quizzes, accordions, and embeds." },
  { icon: Target, title: "Interactive Simulations", desc: "Branching scenario builder with decision points, scoring, and per-learner analytics." },
  { icon: ClipboardCheck, title: "Assessment Engine", desc: "Question banks, timed exams, difficulty levels, randomization, and grading." },
  { icon: Medal, title: "Certifications & Badges", desc: "Rule-based issuance, digital certificates, achievement badges with celebrations." },
  { icon: Sparkles, title: "Gamification & Engagement", desc: "XP points, levels, streaks, leaderboards, confetti celebrations, and achievements." },
  { icon: MessageSquare, title: "Discussion Forums", desc: "Product-linked forums, threaded discussions, and community knowledge sharing." },
  { icon: Lock, title: "Enterprise Security", desc: "Server-side sessions, helmet headers, rate limiting, global auth middleware, RBAC." },
  { icon: Building2, title: "Org & Access Management", desc: "Multi-level org hierarchy, system roles, content roles, and console access control." },
  { icon: BarChart3, title: "Learner Analytics", desc: "Progress tracking, time-spent analytics, content format breakdown, and reports." },
  { icon: Search, title: "Search & Discovery", desc: "Global search with autocomplete, catalog filters, wishlist, and path discovery." },
  { icon: Smartphone, title: "Mobile Responsive", desc: "Full responsive design with bottom nav, collapsible sidebar, and touch-optimized UX." },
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
  const [stats, setStats] = useState({ productAcademies: 0, learningPaths: 0, certifications: 0, badgesEarned: 0, activeLearners: 0 });

  useEffect(() => {
    fetch("/api/public/stats")
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (data) setStats(data); })
      .catch(() => {});
  }, []);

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
              <GraduationCap className="h-5 w-5 text-white" />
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
            {navLinks.map((link) => (
              <button
                key={link.label}
                onClick={() => scrollTo(link.href.replace("#", ""))}
                className="px-3 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors rounded-md hover:bg-accent/50"
              >
                {link.label}
              </button>
            ))}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2">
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
              {navLinks.map((link) => (
                <button
                  key={link.label}
                  onClick={() => scrollTo(link.href.replace("#", ""))}
                  className="block w-full text-left px-3 py-2.5 text-sm text-muted-foreground hover:text-foreground rounded-md hover:bg-accent/50"
                >
                  {link.label}
                </button>
              ))}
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
              className="mt-14 grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6 max-w-3xl mx-auto"
            >
              {[
                { label: "Product Academies", value: stats.productAcademies },
                { label: "Learning Paths", value: stats.learningPaths },
                { label: "Certifications", value: stats.certifications },
                { label: "Active Learners", value: stats.activeLearners },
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
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Why LearnHub</h2>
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
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Product Academies</h2>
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
          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-w-4xl mx-auto">
            {[
              "Product → Module → Unit hierarchy",
              "Role Personas per product",
              "Skills & Topics taxonomy",
              "Glossary terms & FAQs",
              "Feature catalog per product",
              "Prerequisite chains",
              "Content workflow engine",
              "Version history",
              "Review comments",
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
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Multi-Format Learning Content</h2>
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
                className="p-6 rounded-2xl border border-border/60 bg-card hover:shadow-md transition-all group hover:border-primary/20"
              >
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-3 group-hover:bg-primary/15 transition-colors">
                  <format.icon className="h-5 w-5 text-primary" />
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
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Assessments, Certifications & Badges</h2>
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
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Four Purpose-Built Consoles</h2>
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
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Enterprise Platform Capabilities</h2>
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

      {/* ═══════════ WHO IT'S FOR ═══════════ */}
      <Section id="roles" className="py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Designed for IntellectAI Teams</h2>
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
                  <GraduationCap className="h-4 w-4 text-white" />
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
