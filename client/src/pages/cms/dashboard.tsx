import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Package, Layers, FileCode, Route, ClipboardCheck, FileCheck, Clock, AlertCircle, BadgeCheck, CloudDownload, ClipboardList, Target, ImageIcon, Tags, HelpCircle } from "lucide-react";
import type { CMSDashboardStats } from "@shared/schema";

export default function CMSDashboard() {
  const { data: stats, isLoading } = useQuery<CMSDashboardStats>({
    queryKey: ["/api/cms/stats"],
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64 mt-2" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: "Total Products",
      value: stats?.totalProducts ?? 0,
      icon: Package,
      description: "Learning products",
    },
    {
      title: "Total Modules",
      value: stats?.totalModules ?? 0,
      icon: Layers,
      description: "Reusable modules",
    },
    {
      title: "Learning Units",
      value: stats?.totalUnits ?? 0,
      icon: FileCode,
      description: "Content units",
    },
    {
      title: "Learning Paths",
      value: stats?.totalPaths ?? 0,
      icon: Route,
      description: "Guided paths",
    },
    {
      title: "Assessments",
      value: stats?.totalAssessments ?? 0,
      icon: ClipboardCheck,
      description: "Tests & quizzes",
    },
    {
      title: "Published",
      value: stats?.publishedCount ?? 0,
      icon: FileCheck,
      description: "Live content",
      variant: "success" as const,
    },
    {
      title: "In Review",
      value: stats?.inReviewCount ?? 0,
      icon: Clock,
      description: "Pending approval",
      variant: "warning" as const,
    },
    {
      title: "Draft",
      value: stats?.draftCount ?? 0,
      icon: AlertCircle,
      description: "Work in progress",
      variant: "muted" as const,
    },
  ];

  return (
    <div className="flex flex-col h-full" data-testid="cms-dashboard">
      <div className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-page-title">CMS Dashboard</h1>
        <p className="text-muted-foreground">Manage your learning content and products</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Card key={stat.title} data-testid={`card-stat-${stat.title.toLowerCase().replace(/\s+/g, "-")}`}>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">{stat.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <a href="/cms/products" className="block p-3 rounded-md hover-elevate border" data-testid="link-create-product">
              <div className="flex items-center gap-3">
                <Package className="h-5 w-5" />
                <div>
                  <div className="font-medium">Create Product</div>
                  <div className="text-sm text-muted-foreground">Build a new learning product</div>
                </div>
              </div>
            </a>
            <a href="/cms/modules" className="block p-3 rounded-md hover-elevate border" data-testid="link-create-module">
              <div className="flex items-center gap-3">
                <Layers className="h-5 w-5" />
                <div>
                  <div className="font-medium">Create Module</div>
                  <div className="text-sm text-muted-foreground">Build a reusable module</div>
                </div>
              </div>
            </a>
            <a href="/cms/units" className="block p-3 rounded-md hover-elevate border" data-testid="link-create-unit">
              <div className="flex items-center gap-3">
                <FileCode className="h-5 w-5" />
                <div>
                  <div className="font-medium">Create Learning Unit</div>
                  <div className="text-sm text-muted-foreground">Build content blocks</div>
                </div>
              </div>
            </a>
            <a href="/cms/paths" className="block p-3 rounded-md hover-elevate border" data-testid="link-create-path">
              <div className="flex items-center gap-3">
                <Route className="h-5 w-5" />
                <div>
                  <div className="font-medium">Learning Paths</div>
                  <div className="text-sm text-muted-foreground">Create guided learning sequences</div>
                </div>
              </div>
            </a>
            <a href="/cms/assessments" className="block p-3 rounded-md hover-elevate border" data-testid="link-assessments">
              <div className="flex items-center gap-3">
                <ClipboardCheck className="h-5 w-5" />
                <div>
                  <div className="font-medium">Assessments</div>
                  <div className="text-sm text-muted-foreground">Create quizzes and exams</div>
                </div>
              </div>
            </a>
            <a href="/cms/studio-import" className="block p-3 rounded-md hover-elevate border" data-testid="link-studio-import">
              <div className="flex items-center gap-3">
                <CloudDownload className="h-5 w-5" />
                <div>
                  <div className="font-medium">Studio Import</div>
                  <div className="text-sm text-muted-foreground">Import from LMS Video Studio</div>
                </div>
              </div>
            </a>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Content Architecture</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="text-sm text-muted-foreground">
                <p className="mb-3">Content is organized hierarchically with reuse-first design:</p>
                <ul className="space-y-2">
                  <li className="flex items-start gap-2">
                    <Package className="h-4 w-4 mt-0.5 text-primary" />
                    <span><strong>Products</strong> contain multiple Modules</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Layers className="h-4 w-4 mt-0.5 text-primary" />
                    <span><strong>Modules</strong> contain multiple Learning Units</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <FileCode className="h-4 w-4 mt-0.5 text-primary" />
                    <span><strong>Units</strong> contain content blocks</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Route className="h-4 w-4 mt-0.5 text-primary" />
                    <span><strong>Paths</strong> guide learners through units</span>
                  </li>
                </ul>
                <p className="mt-3 text-xs text-muted-foreground">
                  Supported by Badges, Certifications, Taxonomy, SimStudio, Questionnaires, and Knowledge Base.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      </div>
    </div>
  );
}
