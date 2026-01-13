import { useQuery } from "@tanstack/react-query";
import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AdminStats } from "@shared/schema";
import {
  BarChart3,
  Users,
  BookOpen,
  GraduationCap,
  TrendingUp,
  Download,
  Calendar,
  FileText,
  Clock,
} from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

interface ReportCard {
  id: string;
  title: string;
  description: string;
  icon: typeof BarChart3;
  category: string;
  lastGenerated?: string;
}

const reportTemplates: ReportCard[] = [
  {
    id: "enrollment-summary",
    title: "Enrollment Summary",
    description: "Overview of all enrollments by course, cohort, and status",
    icon: GraduationCap,
    category: "Enrollments",
    lastGenerated: "2 hours ago",
  },
  {
    id: "completion-rates",
    title: "Completion Rates",
    description: "Course completion rates across all learners and cohorts",
    icon: TrendingUp,
    category: "Progress",
    lastGenerated: "1 day ago",
  },
  {
    id: "user-activity",
    title: "User Activity Report",
    description: "Login frequency, time spent, and engagement metrics",
    icon: Users,
    category: "Users",
    lastGenerated: "3 hours ago",
  },
  {
    id: "course-performance",
    title: "Course Performance",
    description: "Metrics on course effectiveness and learner outcomes",
    icon: BookOpen,
    category: "Courses",
  },
  {
    id: "cohort-progress",
    title: "Cohort Progress",
    description: "Detailed progress tracking for each cohort",
    icon: Users,
    category: "Cohorts",
    lastGenerated: "1 hour ago",
  },
  {
    id: "overdue-assignments",
    title: "Overdue Assignments",
    description: "List of learners with overdue course assignments",
    icon: Clock,
    category: "Compliance",
    lastGenerated: "30 minutes ago",
  },
];

export default function Reports() {
  const { toast } = useToast();
  const [dateRange, setDateRange] = useState("30days");
  const [category, setCategory] = useState("all");

  const { data: stats, isLoading } = useQuery<AdminStats>({
    queryKey: ["/api/admin/stats"],
  });

  const handleGenerateReport = (reportId: string) => {
    toast({
      title: "Generating report",
      description: "Your report is being generated. This may take a moment.",
    });
    
    setTimeout(() => {
      const csvContent = `Report ID,Generated At,Status\n${reportId},${new Date().toISOString()},Complete`;
      const blob = new Blob([csvContent], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${reportId}-${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      toast({
        title: "Report ready",
        description: "Your report has been downloaded.",
      });
    }, 1500);
  };

  const filteredReports = reportTemplates.filter(
    (r) => category === "all" || r.category.toLowerCase() === category
  );

  const categories = Array.from(new Set(reportTemplates.map((r) => r.category)));

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Reports" />

      <main className="flex-1 overflow-auto p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24" />
            ))
          ) : (
            <>
              <Card className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
                    <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stats?.totalUsers ?? 0}</p>
                    <p className="text-sm text-muted-foreground">Total Users</p>
                  </div>
                </div>
              </Card>
              <Card className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
                    <GraduationCap className="h-5 w-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stats?.totalEnrollments ?? 0}</p>
                    <p className="text-sm text-muted-foreground">Enrollments</p>
                  </div>
                </div>
              </Card>
              <Card className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/30">
                    <TrendingUp className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stats?.completionRate ?? 0}%</p>
                    <p className="text-sm text-muted-foreground">Completion Rate</p>
                  </div>
                </div>
              </Card>
              <Card className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/30">
                    <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stats?.overdueCount ?? 0}</p>
                    <p className="text-sm text-muted-foreground">Overdue</p>
                  </div>
                </div>
              </Card>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger className="w-[180px]" data-testid="select-date-range">
                <Calendar className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Date range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7days">Last 7 days</SelectItem>
                <SelectItem value="30days">Last 30 days</SelectItem>
                <SelectItem value="90days">Last 90 days</SelectItem>
                <SelectItem value="year">This year</SelectItem>
                <SelectItem value="all">All time</SelectItem>
              </SelectContent>
            </Select>

            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-[180px]" data-testid="select-category">
                <FileText className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat.toLowerCase()}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button variant="outline" className="gap-2" data-testid="button-schedule-report">
            <Calendar className="h-4 w-4" />
            Schedule Report
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredReports.map((report) => {
            const Icon = report.icon;
            return (
              <Card key={report.id} className="p-5" data-testid={`report-card-${report.id}`}>
                <div className="flex items-start justify-between mb-4">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  <Badge variant="secondary">{report.category}</Badge>
                </div>
                <h3 className="font-semibold mb-2">{report.title}</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  {report.description}
                </p>
                {report.lastGenerated && (
                  <p className="text-xs text-muted-foreground mb-4">
                    Last generated: {report.lastGenerated}
                  </p>
                )}
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 gap-2"
                    onClick={() => handleGenerateReport(report.id)}
                    data-testid={`button-generate-${report.id}`}
                  >
                    <Download className="h-4 w-4" />
                    Generate
                  </Button>
                  <Button variant="ghost" size="sm" data-testid={`button-view-${report.id}`}>
                    Preview
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      </main>
    </div>
  );
}
