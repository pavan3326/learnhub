import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { TopBar } from "@/components/top-bar";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { Package, Users, BookOpen, Clock, ExternalLink, CheckCircle, FileEdit } from "lucide-react";

interface CMSProduct {
  productId: string;
  id: string;
  productKey: string;
  title: string;
  shortDescription: string | null;
  difficulty: string | null;
  estimatedDurationMins: number | null;
  status: "draft" | "in_review" | "published" | "archived";
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ProductEnrollmentStats {
  productId: string;
  enrollmentCount: number;
}

export default function AdminCourses() {
  const [, navigate] = useLocation();

  const { data: products, isLoading } = useQuery<CMSProduct[]>({
    queryKey: ["/api/cms/products"],
    select: (data) => data.map(p => ({ ...p, id: p.productId })),
  });

  const { data: enrollmentStats } = useQuery<ProductEnrollmentStats[]>({
    queryKey: ["/api/admin/product-enrollment-stats"],
  });

  const getEnrollmentCount = (productId: string) => {
    return enrollmentStats?.find(s => s.productId === productId)?.enrollmentCount || 0;
  };

  const formatDuration = (minutes?: number | null) => {
    if (!minutes) return "—";
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "published":
        return <Badge className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300">Published</Badge>;
      case "draft":
        return <Badge variant="secondary">Draft</Badge>;
      case "in_review":
        return <Badge className="bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300">In Review</Badge>;
      case "archived":
        return <Badge variant="outline" className="text-muted-foreground">Archived</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const publishedCount = products?.filter(p => p.status === "published").length || 0;
  const draftCount = products?.filter(p => p.status === "draft").length || 0;
  const totalEnrollments = enrollmentStats?.reduce((sum, s) => sum + s.enrollmentCount, 0) || 0;

  const columns = [
    {
      key: "title" as const,
      header: "Product",
      sortable: true,
      render: (product: CMSProduct) => (
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
            <Package className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="font-medium text-foreground">{product.title}</p>
            <p className="text-sm text-muted-foreground">{product.productKey}</p>
          </div>
        </div>
      ),
    },
    {
      key: "status" as const,
      header: "Status",
      render: (product: CMSProduct) => getStatusBadge(product.status),
    },
    {
      key: "difficulty" as const,
      header: "Difficulty",
      render: (product: CMSProduct) =>
        product.difficulty ? (
          <Badge variant="outline" className="capitalize">
            {product.difficulty}
          </Badge>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      key: "estimatedDurationMins" as const,
      header: "Duration",
      render: (product: CMSProduct) => (
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <Clock className="h-4 w-4" />
          <span>{formatDuration(product.estimatedDurationMins)}</span>
        </div>
      ),
    },
    {
      key: "productId" as const,
      header: "Enrollments",
      render: (product: CMSProduct) => (
        <div className="flex items-center gap-1 text-sm">
          <Users className="h-4 w-4 text-muted-foreground" />
          <span>{getEnrollmentCount(product.productId)}</span>
        </div>
      ),
    },
    {
      key: "createdAt" as const,
      header: "Created",
      render: (product: CMSProduct) => (
        <span className="text-sm text-muted-foreground">
          {new Date(product.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: "id" as const,
      header: "",
      className: "text-right",
      render: (product: CMSProduct) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/cms/products/${product.productId}`);
          }}
          data-testid={`button-edit-${product.productId}`}
        >
          <ExternalLink className="h-4 w-4 mr-1" />
          Edit in CMS
        </Button>
      ),
    },
  ];

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Learning Products" />

      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Package className="h-4 w-4 text-primary" />
                Total Products
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-total-products">
                {products?.length || 0}
              </div>
              <p className="text-xs text-muted-foreground">Learning products in CMS</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-500" />
                Published
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-published-count">
                {publishedCount}
              </div>
              <p className="text-xs text-muted-foreground">Available to learners</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <FileEdit className="h-4 w-4 text-amber-500" />
                Draft
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-draft-count">
                {draftCount}
              </div>
              <p className="text-xs text-muted-foreground">In development</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Users className="h-4 w-4 text-blue-500" />
                Total Enrollments
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-total-enrollments">
                {totalEnrollments}
              </div>
              <p className="text-xs text-muted-foreground">Across all products</p>
            </CardContent>
          </Card>
        </div>

        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-lg font-semibold">All Products</h2>
            <p className="text-sm text-muted-foreground">
              Manage learning products created in CMS Console
            </p>
          </div>
          <Button onClick={() => navigate("/cms/products")} data-testid="button-open-cms">
            <BookOpen className="h-4 w-4 mr-2" />
            Open CMS Console
          </Button>
        </div>

        {!isLoading && (!products || products.length === 0) ? (
          <EmptyState
            title="No products available"
            description="Create learning products in the CMS Console to get started."
            actionLabel="Open CMS Console"
            onAction={() => navigate("/cms/products")}
            variant="courses"
          />
        ) : (
          <DataTable
            data={products || []}
            columns={columns}
            isLoading={isLoading}
            onRowClick={(product) => navigate(`/cms/products/${product.productId}`)}
            searchPlaceholder="Search products..."
            testIdPrefix="products-table"
          />
        )}
      </main>
    </div>
  );
}
