import { useQuery } from "@tanstack/react-query";
import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ProgressBar } from "@/components/progress-bar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CohortWithStats } from "@shared/schema";
import { Users, TrendingUp, Clock, BookOpen, AlertTriangle, CheckCircle } from "lucide-react";
import { useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";

interface InsightsData {
  totalLearners: number;
  avgCompletionRate: number;
  totalCourses: number;
  avgTimeSpent: number;
  overdueCount: number;
  completedThisWeek: number;
  progressOverTime: { date: string; completion: number }[];
  coursePerformance: { name: string; completion: number; enrolled: number }[];
  statusDistribution: { name: string; value: number; color: string }[];
}

export default function InstructorInsights() {
  const [timeRange, setTimeRange] = useState("30days");

  const { data: cohorts } = useQuery<CohortWithStats[]>({
    queryKey: ["/api/instructor/cohorts"],
  });

  const insights: InsightsData = {
    totalLearners: cohorts?.reduce((sum, c) => sum + c.learnerCount, 0) || 0,
    avgCompletionRate: cohorts?.length
      ? Math.round(cohorts.reduce((sum, c) => sum + c.completionRate, 0) / cohorts.length)
      : 0,
    totalCourses: cohorts?.reduce((sum, c) => sum + c.courseCount, 0) || 0,
    avgTimeSpent: 45,
    overdueCount: 3,
    completedThisWeek: 12,
    progressOverTime: [
      { date: "Week 1", completion: 15 },
      { date: "Week 2", completion: 28 },
      { date: "Week 3", completion: 42 },
      { date: "Week 4", completion: 55 },
    ],
    coursePerformance: [
      { name: "Data Science", completion: 75, enrolled: 24 },
      { name: "Project Mgmt", completion: 62, enrolled: 18 },
      { name: "Communication", completion: 88, enrolled: 32 },
      { name: "Excel Analytics", completion: 45, enrolled: 15 },
    ],
    statusDistribution: [
      { name: "Completed", value: 35, color: "hsl(var(--chart-2))" },
      { name: "In Progress", value: 45, color: "hsl(var(--chart-1))" },
      { name: "Not Started", value: 15, color: "hsl(var(--chart-4))" },
      { name: "Overdue", value: 5, color: "hsl(var(--chart-5))" },
    ],
  };

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Insights & Analytics" />

      <main className="flex-1 overflow-auto p-6 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <p className="text-muted-foreground">
            Track learner performance and course analytics
          </p>
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-40" data-testid="select-time-range">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7days">Last 7 days</SelectItem>
              <SelectItem value="30days">Last 30 days</SelectItem>
              <SelectItem value="90days">Last 90 days</SelectItem>
              <SelectItem value="year">This year</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{insights.totalLearners}</p>
                <p className="text-sm text-muted-foreground">Total Learners</p>
              </div>
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{insights.avgCompletionRate}%</p>
                <p className="text-sm text-muted-foreground">Avg Completion</p>
              </div>
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{insights.completedThisWeek}</p>
                <p className="text-sm text-muted-foreground">Completed This Week</p>
              </div>
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                <AlertTriangle className="h-6 w-6 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{insights.overdueCount}</p>
                <p className="text-sm text-muted-foreground">Overdue Items</p>
              </div>
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <h3 className="font-semibold mb-4">Completion Progress Over Time</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={insights.progressOverTime}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="date" className="text-xs" tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                  <YAxis className="text-xs" tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="completion"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    dot={{ fill: 'hsl(var(--primary))' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="font-semibold mb-4">Learner Status Distribution</h3>
            <div className="h-64 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={insights.statusDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {insights.statusDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap justify-center gap-4 mt-4">
              {insights.statusDistribution.map((item) => (
                <div key={item.name} className="flex items-center gap-2 text-sm">
                  <div
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-muted-foreground">{item.name}</span>
                  <span className="font-medium">{item.value}%</span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <Card className="p-6">
          <h3 className="font-semibold mb-4">Course Performance</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={insights.coursePerformance} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis type="number" domain={[0, 100]} tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis dataKey="name" type="category" width={100} tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                  }}
                />
                <Bar dataKey="completion" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {cohorts?.slice(0, 4).map((cohort) => (
            <Card key={cohort.id} className="p-6">
              <div className="flex items-center justify-between gap-4 mb-4">
                <h3 className="font-semibold">{cohort.name}</h3>
                <span className="text-sm text-muted-foreground">
                  {cohort.learnerCount} learners
                </span>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-4 text-sm">
                  <span className="text-muted-foreground">Completion Rate</span>
                  <span className="font-medium">{cohort.completionRate}%</span>
                </div>
                <ProgressBar value={cohort.completionRate} />
                <div className="flex items-center justify-between gap-4 text-sm">
                  <span className="text-muted-foreground">Courses Assigned</span>
                  <span>{cohort.courseCount}</span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </main>
    </div>
  );
}
