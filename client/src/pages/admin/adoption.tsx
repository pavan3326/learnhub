import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Users,
  TrendingUp,
  TrendingDown,
  BookOpen,
  GraduationCap,
  Award,
  Target,
  Search,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  UserCheck,
  Trophy,
  Medal,
  BarChart3,
  Zap,
  ChevronRight,
  Minus,
} from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

// ─── Types ──────────────────────────────────────────────────────────
interface AdoptionOverview {
  learners: {
    total_learners: number;
    logged_in_once: number;
    active_30d: number;
    active_7d: number;
  };
  enrollments: {
    learners_enrolled: number;
    total_enrollments: number;
    completed: number;
    in_progress: number;
    not_started: number;
    avg_progress: number;
  };
  units: {
    learners_with_units: number;
    total_unit_records: number;
    units_completed: number;
    units_in_progress: number;
  };
  assessments: {
    learners_assessed: number;
    total_attempts: number;
    passed: number;
    failed: number;
    avg_score: number;
  };
  credentials: {
    badges_issued: number;
    learners_with_badges: number;
    certs_issued: number;
    learners_with_certs: number;
  };
  deltas: {
    logins_current: number; logins_prev: number;
    units_current: number; units_prev: number;
    attempts_current: number; attempts_prev: number;
    badges_current: number; badges_prev: number;
    enrollments_current: number; enrollments_prev: number;
  };
  period: string;
  loginTrend: { week: string; logins: number }[];
  activityTrend: { day: string; events: number; users: number }[];
  topContent: { title: string; completions: number }[];
  assessPerf: { title: string; attempts: number; passes: number; avg_score: number }[];
}

interface LearnerRow {
  id: string;
  username: string;
  name: string;
  email: string;
  department: string | null;
  job_title: string | null;
  last_login_at: string | null;
  created_at: string;
  total_points: number;
  level: number;
  current_streak: number;
  courses_enrolled: number;
  units_completed: number;
  units_touched: number;
  assessment_attempts: number;
  assessments_passed: number;
  avg_score: number | null;
  badges_earned: number;
  certs_earned: number;
  paths_subscribed: number;
  paths_completed: number;
}

interface LearnerDetail {
  learner: {
    id: string;
    username: string;
    name: string;
    email: string;
    department: string | null;
    job_title: string | null;
    last_login_at: string | null;
    created_at: string;
    total_points: number;
    level: number;
    current_streak: number;
    longest_streak: number;
  };
  enrollments: { status: string; progress: number; score: number | null; course_title: string; enrolled_at: string; completed_at: string | null }[];
  units: { status: string; progress_percent: number; time_spent_secs: number; unit_title: string; completed_at: string | null }[];
  paths: { progress_percent: number; units_completed: number; total_units: number; path_title: string; completed_at: string | null }[];
  assessments: { attempt_number: number; status: string; score: number; max_score: number; percent_score: number; passed: boolean | null; time_spent_secs: number | null; assessment_title: string; submitted_at: string | null }[];
  badges: { issued_at: string; badge_name: string; points: number; tier: string | null; category: string | null }[];
  certifications: { issued_at: string; certificate_number: string; expires_at: string | null; cert_title: string }[];
  activity: { event_type: string; entity_type: string | null; entity_name: string | null; created_at: string }[];
  activityTrend: { day: string; events: number; event_types: number }[];
  weeklyTrend: { week: string; events: number; event_types: number }[];
}

const COLORS = ["#4D8C62", "#60A563", "#FFA000", "#D32F2F", "#7D57C1", "#99566E"];
const PIE_COLORS = ["#60A563", "#4D8C62", "#A2ABAF", "#D32F2F"];

function formatDate(d: string | null) {
  if (!d) return "Never";
  return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

// ─── KPI Card ───────────────────────────────────────────────────────
function DeltaBadge({ current, prev, label }: { current: number; prev: number; label?: string }) {
  if (prev === 0 && current === 0) return null;
  const diff = current - prev;
  const pct = prev > 0 ? Math.round((diff / prev) * 100) : (current > 0 ? 100 : 0);
  if (diff === 0) return (
    <span className="inline-flex items-center gap-0.5 text-xs text-muted-foreground">
      <Minus className="h-3 w-3" /> 0% {label}
    </span>
  );
  const isUp = diff > 0;
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs ${isUp ? "text-green-600" : "text-red-500"}`}>
      {isUp ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
      {isUp ? "+" : ""}{pct}% {label}
    </span>
  );
}

function KPI({ icon: Icon, label, value, sub, color = "text-primary", delta }: { icon: typeof Users; label: string; value: string | number; sub?: string; color?: string; delta?: React.ReactNode }) {
  return (
    <Card className="p-4 flex items-start gap-3">
      <div className={`p-2 rounded-lg bg-muted ${color}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-2xl font-bold">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
        {delta && <div className="mt-1">{delta}</div>}
      </div>
    </Card>
  );
}

// ─── Adoption Funnel ────────────────────────────────────────────────
function Funnel({ data }: { data: { label: string; value: number; color: string }[] }) {
  const max = data[0]?.value || 1;
  return (
    <div className="space-y-2">
      {data.map((d, i) => (
        <div key={i} className="flex items-center gap-3">
          <span className="w-32 text-xs text-muted-foreground text-right">{d.label}</span>
          <div className="flex-1 bg-muted rounded-full h-7 relative overflow-hidden">
            <div
              className="h-full rounded-full flex items-center px-3 text-xs font-medium text-white transition-all"
              style={{ width: `${Math.max((d.value / max) * 100, 8)}%`, backgroundColor: d.color }}
            >
              {d.value}
            </div>
          </div>
          <span className="w-12 text-xs text-right text-muted-foreground">
            {max > 0 ? Math.round((d.value / max) * 100) : 0}%
          </span>
        </div>
      ))}
    </div>
  );
}

// ─── Overview Tab ───────────────────────────────────────────────────
function OverviewTab({ data, onDrillDown, period, onPeriodChange }: { data: AdoptionOverview; onDrillDown: () => void; period: string; onPeriodChange: (p: "7d" | "30d" | "90d") => void }) {
  const l = data.learners;
  const e = data.enrollments;
  const u = data.units;
  const a = data.assessments;
  const cr = data.credentials;
  const d = data.deltas;
  const periodLabel = period === "7d" ? "vs prev 7 days" : period === "90d" ? "vs prev 90 days" : "vs prev 30 days";

  const funnelData = [
    // Symphony 600-level shades: each carries the white count label at AA (4.5:1 or better).
    { label: "Registered", value: Number(l.total_learners), color: "#516269" },
    { label: "Logged In", value: Number(l.logged_in_once), color: "#2A6E3F" },
    { label: "Enrolled", value: Number(e.learners_enrolled), color: "#7D57C1" },
    { label: "Started Units", value: Number(u.learners_with_units), color: "#945D00" },
    { label: "Took Assessment", value: Number(a.learners_assessed), color: "#99566E" },
    { label: "Earned Badge", value: Number(cr.learners_with_badges), color: "#2D7230" },
  ];

  const enrollPie = [
    { name: "Completed", value: Number(e.completed) },
    { name: "In Progress", value: Number(e.in_progress) },
    { name: "Not Started", value: Number(e.not_started) },
  ].filter(d => d.value > 0);

  return (
    <div className="space-y-6">
      {/* Period Selector + KPI Row */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-muted-foreground">Comparison period</h3>
        <div className="flex items-center gap-1">
          {(["7d", "30d", "90d"] as const).map(p => (
            <Button key={p} variant={period === p ? "default" : "outline"} size="sm" className="text-xs h-7 px-3" onClick={() => onPeriodChange(p)}>
              {p === "7d" ? "7 Days" : p === "30d" ? "30 Days" : "90 Days"}
            </Button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <KPI icon={Users} label="Total Learners" value={l.total_learners} sub={`${l.active_7d} active this week`}
          delta={<DeltaBadge current={Number(d.logins_current)} prev={Number(d.logins_prev)} label={periodLabel} />} />
        <KPI icon={UserCheck} label="Logged In (ever)" value={l.logged_in_once} sub={`${l.active_30d} in 30 days`} color="text-blue-600" />
        <KPI icon={BookOpen} label="Enrollments" value={e.total_enrollments} sub={`${e.learners_enrolled} learners enrolled`} color="text-purple-600"
          delta={<DeltaBadge current={Number(d.enrollments_current)} prev={Number(d.enrollments_prev)} label={periodLabel} />} />
        <KPI icon={CheckCircle2} label="Units Completed" value={u.units_completed} sub={`of ${u.total_unit_records} started`} color="text-green-600"
          delta={<DeltaBadge current={Number(d.units_current)} prev={Number(d.units_prev)} label={periodLabel} />} />
        <KPI icon={Target} label="Avg Assessment Score" value={a.avg_score ? `${a.avg_score}%` : "N/A"} sub={`${a.passed} passed / ${a.failed} failed`} color="text-pink-600"
          delta={<DeltaBadge current={Number(d.attempts_current)} prev={Number(d.attempts_prev)} label={periodLabel} />} />
        <KPI icon={Trophy} label="Badges Issued" value={cr.badges_issued} sub={`${cr.certs_issued} certifications`} color="text-amber-600"
          delta={<DeltaBadge current={Number(d.badges_current)} prev={Number(d.badges_prev)} label={periodLabel} />} />
      </div>

      {/* Adoption Funnel + Enrollment Pie */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm">Adoption Funnel</h3>
            <Button variant="ghost" size="sm" onClick={onDrillDown}>
              View Learners <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
          <Funnel data={funnelData} />
        </Card>
        <Card className="p-5">
          <h3 className="font-semibold text-sm mb-4">Enrollment Status</h3>
          {enrollPie.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={enrollPie} cx="50%" cy="45%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="value" label={({ name, value }) => `${value}`}>
                  {enrollPie.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(value: number, name: string) => [`${value}`, name]} />
                <Legend verticalAlign="bottom" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">No enrollment data</p>
          )}
        </Card>
      </div>

      {/* Activity Trend + Login Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5">
          <h3 className="font-semibold text-sm mb-4">Daily Activity ({periodLabel})</h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={data.activityTrend}>
              <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Area type="monotone" dataKey="events" stroke="#4D8C62" fill="#4D8C62" fillOpacity={0.15} name="Events" />
              <Area type="monotone" dataKey="users" stroke="#60A563" fill="#60A563" fillOpacity={0.15} name="Active Users" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>
        <Card className="p-5">
          <h3 className="font-semibold text-sm mb-4">Weekly Logins ({periodLabel})</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.loginTrend}>
              <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
              <XAxis dataKey="week" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="logins" fill="#7D57C1" radius={[4, 4, 0, 0]} name="Unique Logins" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Top Content + Assessment Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5">
          <h3 className="font-semibold text-sm mb-4">Top Content by Completions</h3>
          <div className="space-y-2">
            {data.topContent.map((c, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="w-5 text-xs text-muted-foreground font-medium">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm truncate">{c.title}</p>
                </div>
                <Badge variant="secondary">{c.completions}</Badge>
              </div>
            ))}
            {data.topContent.length === 0 && <p className="text-sm text-muted-foreground py-4 text-center">No completions yet</p>}
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="font-semibold text-sm mb-4">Assessment Performance</h3>
          <div className="space-y-3">
            {data.assessPerf.map((a, i) => {
              const passRate = Number(a.attempts) > 0 ? Math.round((Number(a.passes) / Number(a.attempts)) * 100) : 0;
              return (
                <div key={i}>
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-sm truncate flex-1 mr-2">{a.title}</p>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">{a.passes}/{a.attempts} pass ({passRate}%) avg {a.avg_score}%</span>
                  </div>
                  <Progress value={passRate} className="h-2" />
                </div>
              );
            })}
            {data.assessPerf.length === 0 && <p className="text-sm text-muted-foreground py-4 text-center">No assessments taken yet</p>}
          </div>
        </Card>
      </div>
    </div>
  );
}

// ─── Learner Table ──────────────────────────────────────────────────
function LearnersTab({ learners, onSelect }: { learners: LearnerRow[]; onSelect: (id: string) => void }) {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<string>("name");

  const filtered = learners
    .filter(l => 
      (l.name?.toLowerCase() || "").includes(search.toLowerCase()) ||
      (l.email?.toLowerCase() || "").includes(search.toLowerCase()) ||
      (l.username?.toLowerCase() || "").includes(search.toLowerCase())
    )
    .sort((a, b) => {
      switch (sortBy) {
        case "units": return Number(b.units_completed) - Number(a.units_completed);
        case "paths": return Number(b.paths_completed) - Number(a.paths_completed);
        case "score": return (Number(b.avg_score) || 0) - (Number(a.avg_score) || 0);
        case "badges": return Number(b.badges_earned) - Number(a.badges_earned);
        case "login": return (b.last_login_at || "").localeCompare(a.last_login_at || "");
        default: return (a.name || "").localeCompare(b.name || "");
      }
    });

  const getEngagementLevel = (l: LearnerRow) => {
    if (Number(l.units_completed) >= 10) return { label: "Power User", color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300" };
    if (Number(l.units_completed) >= 3) return { label: "Active", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300" };
    if (Number(l.units_touched) > 0 || Number(l.courses_enrolled) > 0) return { label: "Exploring", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300" };
    if (l.last_login_at) return { label: "Logged In Only", color: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300" };
    return { label: "Never Active", color: "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-300" };
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search by name, email..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Sort by..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="name">Name</SelectItem>
            <SelectItem value="units">Units Completed</SelectItem>
            <SelectItem value="paths">Paths Completed</SelectItem>
            <SelectItem value="score">Avg Score</SelectItem>
            <SelectItem value="badges">Badges</SelectItem>
            <SelectItem value="login">Last Login</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/50 border-b text-left">
                <th className="px-4 py-3 font-medium">Learner</th>
                <th className="px-3 py-3 font-medium text-center">Engagement</th>
                <th className="px-3 py-3 font-medium text-center">Courses</th>
                <th className="px-3 py-3 font-medium text-center">Paths</th>
                <th className="px-3 py-3 font-medium text-center">Units</th>
                <th className="px-3 py-3 font-medium text-center">Assessments</th>
                <th className="px-3 py-3 font-medium text-center">Avg Score</th>
                <th className="px-3 py-3 font-medium text-center">Badges</th>
                <th className="px-3 py-3 font-medium text-center">Last Login</th>
                <th className="px-3 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(l => {
                const engagement = getEngagementLevel(l);
                return (
                  <tr key={l.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => onSelect(l.id)}>
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-medium">{l.name || l.username}</p>
                        <p className="text-xs text-muted-foreground">{l.email}</p>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${engagement.color}`}>{engagement.label}</span>
                    </td>
                    <td className="px-3 py-3 text-center">{l.courses_enrolled}</td>
                    <td className="px-3 py-3 text-center">
                      <span className="font-medium">{l.paths_completed}</span>
                      <span className="text-muted-foreground">/{l.paths_subscribed}</span>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span className="font-medium">{l.units_completed}</span>
                      <span className="text-muted-foreground">/{l.units_touched}</span>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span className="text-green-600">{l.assessments_passed}</span>
                      <span className="text-muted-foreground">/{l.assessment_attempts}</span>
                    </td>
                    <td className="px-3 py-3 text-center">{l.avg_score ? `${l.avg_score}%` : "—"}</td>
                    <td className="px-3 py-3 text-center">{Number(l.badges_earned) > 0 ? l.badges_earned : "—"}</td>
                    <td className="px-3 py-3 text-center text-xs text-muted-foreground">{formatDate(l.last_login_at)}</td>
                    <td className="px-3 py-3">
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{filtered.length} of {learners.length} learners</p>
    </div>
  );
}

// ─── Learner Detail Panel ───────────────────────────────────────────
function LearnerDetailView({ userId, onBack }: { userId: string; onBack: () => void }) {
  const { data, isLoading, error } = useQuery<LearnerDetail>({
    queryKey: ["/api/admin/adoption/learners", userId],
    queryFn: async () => {
      const res = await fetch(`/api/admin/adoption/learners/${userId}`);
      if (!res.ok) throw new Error(`Failed: ${res.status}`);
      return res.json();
    },
    retry: 2,
    staleTime: 60_000,
  });

  if (isLoading) return (
    <div className="flex items-center justify-center py-20">
      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
    </div>
  );

  if (error || !data) return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" onClick={onBack}>
        <ArrowLeft className="h-4 w-4 mr-1" /> Back to Learners
      </Button>
      <Card className="p-10 text-center">
        <XCircle className="h-10 w-10 mx-auto text-red-400 mb-3" />
        <p className="text-lg font-medium">{error ? "Failed to load learner" : "Learner not found"}</p>
        {error && <p className="text-sm text-muted-foreground mt-1">{String(error)}</p>}
      </Card>
    </div>
  );

  const l = data.learner;
  const unitsDone = data.units.filter((u: LearnerDetail["units"][0]) => u.status === "completed").length;
  const unitsIP = data.units.filter((u: LearnerDetail["units"][0]) => u.status === "in_progress").length;

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" onClick={onBack} className="mb-2">
        <ArrowLeft className="h-4 w-4 mr-1" /> Back to Learners
      </Button>

      {/* Header */}
      <Card className="p-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xl">
            {(l.name || l.username || "?").charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold">{l.name || l.username}</h2>
            <p className="text-sm text-muted-foreground">{l.email}</p>
            <div className="flex flex-wrap gap-3 mt-1 text-xs text-muted-foreground">
              {l.department && <span>{l.department}</span>}
              {l.job_title && <span>• {l.job_title}</span>}
              <span>• Joined {formatDate(l.created_at)}</span>
              <span>• Last login {formatDate(l.last_login_at)}</span>
            </div>
          </div>
          <div className="flex gap-4 text-center">
            <div><p className="text-lg font-bold">{l.total_points}</p><p className="text-xs text-muted-foreground">Points</p></div>
            <div><p className="text-lg font-bold">L{l.level}</p><p className="text-xs text-muted-foreground">Level</p></div>
            <div><p className="text-lg font-bold">{l.current_streak}d</p><p className="text-xs text-muted-foreground">Streak</p></div>
          </div>
        </div>
      </Card>

      {/* Activity Trend */}
      {data.activityTrend && data.activityTrend.length > 0 && (
        <Card className="p-5">
          <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><TrendingUp className="h-4 w-4" /> Activity Trend (Last 30 Days)</h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.activityTrend} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="day" tickFormatter={(v: string) => new Date(v).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip labelFormatter={(v: string) => new Date(v).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })} />
                <Area type="monotone" dataKey="events" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.15} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* Enrollments */}
      {data.enrollments.length > 0 && (
        <Card className="p-5">
          <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><BookOpen className="h-4 w-4" /> Course Enrollments ({data.enrollments.length})</h3>
          <div className="space-y-3">
            {data.enrollments.map((e: LearnerDetail["enrollments"][0], i: number) => (
              <div key={i} className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{e.course_title}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Progress value={e.progress || 0} className="h-2 flex-1" />
                    <span className="text-xs text-muted-foreground w-10">{e.progress || 0}%</span>
                  </div>
                </div>
                <Badge variant={e.status === "completed" ? "default" : e.status === "in_progress" ? "secondary" : "outline"}>
                  {e.status?.replace("_", " ")}
                </Badge>
                {e.completed_at && <span className="text-xs text-muted-foreground">{formatDate(e.completed_at)}</span>}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Units */}
      {data.units.length > 0 && (
        <Card className="p-5">
          <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
            <GraduationCap className="h-4 w-4" /> Units ({data.units.length})
            <Badge variant="secondary" className="ml-auto">{unitsDone} done</Badge>
            {unitsIP > 0 && <Badge variant="outline">{unitsIP} in progress</Badge>}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {data.units.map((u: LearnerDetail["units"][0], i: number) => (
              <div key={i} className="flex items-center gap-2 px-3 py-2 rounded-md bg-muted/30">
                {u.status === "completed" ? (
                  <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                ) : (
                  <Clock className="h-4 w-4 text-amber-500 shrink-0" />
                )}
                <span className="text-sm truncate flex-1">{u.unit_title || "Unknown"}</span>
                {u.time_spent_secs > 0 && <span className="text-xs text-muted-foreground">{Math.round(u.time_spent_secs / 60)}min</span>}
                {u.status !== "completed" && <span className="text-xs text-muted-foreground">{u.progress_percent || 0}%</span>}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Learning Paths */}
      {data.paths.length > 0 && (
        <Card className="p-5">
          <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><TrendingUp className="h-4 w-4" /> Learning Paths ({data.paths.length})</h3>
          <div className="space-y-3">
            {data.paths.map((p: LearnerDetail["paths"][0], i: number) => (
              <div key={i}>
                <div className="flex items-center justify-between mb-1">
                  <p className="text-sm font-medium">{p.path_title || "Unknown"}</p>
                  <span className="text-xs text-muted-foreground">{p.units_completed}/{p.total_units} units ({p.progress_percent || 0}%)</span>
                </div>
                <Progress value={p.progress_percent || 0} className="h-2" />
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Assessments */}
      {data.assessments.length > 0 && (
        <Card className="p-5">
          <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><Target className="h-4 w-4" /> Assessment Attempts ({data.assessments.length})</h3>
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50 border-b text-left">
                  <th className="px-3 py-2 font-medium">Assessment</th>
                  <th className="px-3 py-2 font-medium text-center">#</th>
                  <th className="px-3 py-2 font-medium text-center">Score</th>
                  <th className="px-3 py-2 font-medium text-center">Result</th>
                  <th className="px-3 py-2 font-medium text-center">Time</th>
                </tr>
              </thead>
              <tbody>
                {data.assessments.map((a: LearnerDetail["assessments"][0], i: number) => (
                  <tr key={i} className="border-b last:border-0">
                    <td className="px-3 py-2">{a.assessment_title || "Unknown"}</td>
                    <td className="px-3 py-2 text-center">{a.attempt_number}</td>
                    <td className="px-3 py-2 text-center">{a.score}/{a.max_score} ({a.percent_score}%)</td>
                    <td className="px-3 py-2 text-center">
                      {a.passed === true && <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300">PASS</Badge>}
                      {a.passed === false && <Badge variant="destructive">FAIL</Badge>}
                      {a.passed === null && <Badge variant="outline">{a.status}</Badge>}
                    </td>
                    <td className="px-3 py-2 text-center text-muted-foreground">{a.time_spent_secs ? `${Math.round(a.time_spent_secs / 60)}min` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Badges & Certs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.badges.length > 0 && (
          <Card className="p-5">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><Trophy className="h-4 w-4" /> Badges ({data.badges.length})</h3>
            <div className="space-y-2">
              {data.badges.map((b: LearnerDetail["badges"][0], i: number) => (
                <div key={i} className="flex items-center gap-2">
                  <Medal className="h-4 w-4 text-amber-500" />
                  <span className="text-sm flex-1">{b.badge_name || "Unknown"}</span>
                  <span className="text-xs text-muted-foreground">{b.points}pts</span>
                  {b.tier && <Badge variant="outline" className="text-xs">{b.tier}</Badge>}
                </div>
              ))}
            </div>
          </Card>
        )}
        {data.certifications.length > 0 && (
          <Card className="p-5">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><Award className="h-4 w-4" /> Certifications ({data.certifications.length})</h3>
            <div className="space-y-2">
              {data.certifications.map((c: LearnerDetail["certifications"][0], i: number) => (
                <div key={i} className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-blue-500" />
                  <div className="flex-1">
                    <p className="text-sm">{c.cert_title}</p>
                    <p className="text-xs text-muted-foreground">{c.certificate_number} • {formatDate(c.issued_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>

      {/* Recent Activity */}
      {data.activity.length > 0 && (
        <Card className="p-5">
          <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><Zap className="h-4 w-4" /> Recent Activity</h3>
          <div className="space-y-1.5 max-h-64 overflow-y-auto">
            {data.activity.map((a: LearnerDetail["activity"][0], i: number) => (
              <div key={i} className="flex items-center gap-3 text-sm py-1.5 border-b last:border-0">
                <span className="text-xs text-muted-foreground w-28 shrink-0">{new Date(a.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                <Badge variant="outline" className="text-xs shrink-0">{a.event_type}</Badge>
                <span className="text-muted-foreground truncate">{a.entity_name || a.entity_type || ""}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Empty state */}
      {data.enrollments.length === 0 && data.units.length === 0 && data.assessments.length === 0 && data.activity.length === 0 && (
        <Card className="p-10 text-center">
          <Users className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
          <p className="text-lg font-medium">No Learning Activity</p>
          <p className="text-sm text-muted-foreground mt-1">This learner hasn't started any courses or units yet.</p>
        </Card>
      )}
    </div>
  );
}

// ─── Main Page ──────────────────────────────────────────────────────
export default function AdoptionDashboard() {
  const [view, setView] = useState<"overview" | "learners">("overview");
  const [selectedLearner, setSelectedLearner] = useState<string | null>(null);
  const [period, setPeriod] = useState<"7d" | "30d" | "90d">("30d");

  const { data: overview, isLoading: overviewLoading, error: overviewError } = useQuery<AdoptionOverview>({
    queryKey: ["/api/admin/adoption/overview", period],
    queryFn: () => fetch(`/api/admin/adoption/overview?period=${period}`, { credentials: "include" }).then(r => { if (!r.ok) throw new Error("Failed"); return r.json(); }),
    retry: 2,
    staleTime: 60_000,
  });

  const { data: learners, isLoading: learnersLoading, error: learnersError } = useQuery<LearnerRow[]>({
    queryKey: ["/api/admin/adoption/learners"],
    enabled: view === "learners" && !selectedLearner,
    retry: 2,
    staleTime: 60_000,
  });

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Adoption Dashboard" />
      <main className="flex-1 overflow-auto p-4 sm:p-6 space-y-4">
        {/* Tab toggle */}
        {!selectedLearner && (
          <div className="flex items-center gap-2">
            <Button variant={view === "overview" ? "default" : "outline"} size="sm" onClick={() => setView("overview")}>
              <BarChart3 className="h-4 w-4 mr-1" /> Platform Overview
            </Button>
            <Button variant={view === "learners" ? "default" : "outline"} size="sm" onClick={() => setView("learners")}>
              <Users className="h-4 w-4 mr-1" /> Individual Learners
            </Button>
          </div>
        )}

        {/* Content */}
        {selectedLearner ? (
          <LearnerDetailView userId={selectedLearner} onBack={() => setSelectedLearner(null)} />
        ) : view === "overview" ? (
          overviewLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : overview ? (
            <OverviewTab data={overview} onDrillDown={() => setView("learners")} period={period} onPeriodChange={setPeriod} />
          ) : overviewError ? (
            <Card className="p-10 text-center">
              <XCircle className="h-10 w-10 mx-auto text-red-400 mb-3" />
              <p className="text-lg font-medium">Failed to load overview</p>
              <p className="text-sm text-muted-foreground mt-1">{String(overviewError)}</p>
            </Card>
          ) : null
        ) : (
          learnersLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : learners ? (
            <LearnersTab learners={learners} onSelect={(id) => setSelectedLearner(id)} />
          ) : learnersError ? (
            <Card className="p-10 text-center">
              <XCircle className="h-10 w-10 mx-auto text-red-400 mb-3" />
              <p className="text-lg font-medium">Failed to load learners</p>
              <p className="text-sm text-muted-foreground mt-1">{String(learnersError)}</p>
            </Card>
          ) : null
        )}
      </main>
    </div>
  );
}
