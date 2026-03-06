import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Package, MoreHorizontal, Edit, Trash2, Eye, Send, AlertCircle, Building2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { CMSProduct, CMSStatus } from "@shared/schema";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const statusColors: Record<CMSStatus, string> = {
  draft: "bg-muted text-muted-foreground",
  in_review: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  published: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  archived: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
};

interface AuthorableProduct {
  cmsProductId: string;
  businessUnitId: number | null;
  productTitle: string;
  contentRole: string;
  accessLevel: string;
}

export default function CMSProducts() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const { user } = useAuth();

  const { data: allProducts, isLoading: isLoadingProducts } = useQuery<CMSProduct[]>({
    queryKey: ["/api/cms/products"],
  });

  const { data: authorableProducts, isLoading: isLoadingAuthorable } = useQuery<AuthorableProduct[]>({
    queryKey: ["/api/auth/authorable-products"],
    enabled: !!user,
  });

  const isLoading = isLoadingProducts || isLoadingAuthorable;

  const products = useMemo(() => {
    if (!allProducts || !authorableProducts) return [];
    
    const isAdmin = user?.consoleAccess?.adminConsole === true;
    if (isAdmin) return allProducts;
    
    const authorableIds = new Set(authorableProducts.map(p => p.cmsProductId));
    return allProducts.filter(p => authorableIds.has(p.productId));
  }, [allProducts, authorableProducts, user?.consoleAccess?.adminConsole]);

  const canCreateProducts = user?.consoleAccess?.adminConsole === true;

  const createMutation = useMutation({
    mutationFn: async (data: { title: string; productKey: string; shortDescription?: string; difficulty?: string }) => {
      return await apiRequest("POST", "/api/cms/products", data) as CMSProduct;
    },
    onSuccess: (data: CMSProduct) => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products"] });
      setIsCreateOpen(false);
      toast({ title: "Product created - opening details..." });
      navigate(`/cms/products/${data.productId}`);
    },
    onError: (error: Error) => {
      toast({ title: "Error creating product", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/cms/products/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products"] });
      toast({ title: "Product deleted" });
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: CMSStatus }) => {
      return await apiRequest("POST", `/api/cms/products/${id}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cms/products"] });
      toast({ title: "Status updated" });
    },
  });

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    createMutation.mutate({
      title: formData.get("title") as string,
      productKey: formData.get("productKey") as string,
      shortDescription: formData.get("shortDescription") as string,
      difficulty: formData.get("difficulty") as string,
    });
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full" data-testid="cms-products">
      <div className="flex-1 overflow-auto p-6 space-y-6">
      {authorableProducts && authorableProducts.length > 0 && !user?.consoleAccess?.adminConsole && (
        <Alert className="border-blue-200 dark:border-blue-800">
          <Building2 className="h-4 w-4" />
          <AlertTitle>Your Products</AlertTitle>
          <AlertDescription>
            You have content authoring access to {authorableProducts.length} product{authorableProducts.length !== 1 ? 's' : ''}.
          </AlertDescription>
        </Alert>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-page-title">Products</h1>
          <p className="text-muted-foreground">
            {canCreateProducts ? "Manage learning products" : "View and edit your assigned products"}
          </p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          {canCreateProducts && (
            <DialogTrigger asChild>
              <Button data-testid="button-create-product">
                <Plus className="h-4 w-4 mr-2" />
                Create Product
              </Button>
            </DialogTrigger>
          )}
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Product</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input id="title" name="title" required placeholder="e.g., Introduction to Python" data-testid="input-title" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="productKey">Product Key</Label>
                <Input id="productKey" name="productKey" required placeholder="e.g., intro-python" data-testid="input-product-key" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="shortDescription">Short Description</Label>
                <Textarea id="shortDescription" name="shortDescription" placeholder="Brief description..." data-testid="input-description" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="difficulty">Difficulty</Label>
                <Select name="difficulty" defaultValue="beginner">
                  <SelectTrigger data-testid="select-difficulty">
                    <SelectValue placeholder="Select difficulty" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="beginner">Beginner</SelectItem>
                    <SelectItem value="intermediate">Intermediate</SelectItem>
                    <SelectItem value="advanced">Advanced</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)} data-testid="button-cancel">
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit">
                  {createMutation.isPending ? "Creating..." : "Create Product"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {products?.length === 0 ? (
        <Card className="p-12 text-center">
          <Package className="h-12 w-12 mx-auto text-muted-foreground" />
          <h3 className="mt-4 text-lg font-medium">
            {canCreateProducts ? "No products yet" : "No products assigned"}
          </h3>
          <p className="text-muted-foreground mt-1">
            {canCreateProducts 
              ? "Create your first learning product to get started."
              : "You don't have authoring access to any products. Contact your administrator for access."}
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {products?.map((product) => (
            <Card key={product.productId} className="hover-elevate" data-testid={`card-product-${product.productId}`}>
              <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
                <div className="flex-1 min-w-0">
                  <CardTitle className="text-lg truncate">{product.title}</CardTitle>
                  <CardDescription className="text-sm">{product.productKey}</CardDescription>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" data-testid={`button-menu-${product.productId}`}>
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild>
                      <Link href={`/cms/products/${product.productId}`}>
                        <Eye className="h-4 w-4 mr-2" />
                        View Details
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href={`/cms/products/${product.productId}`}>
                        <Edit className="h-4 w-4 mr-2" />
                        Edit
                      </Link>
                    </DropdownMenuItem>
                    {product.status === "draft" && (
                      <DropdownMenuItem onClick={() => statusMutation.mutate({ id: product.productId, status: "in_review" })}>
                        <Send className="h-4 w-4 mr-2" />
                        Submit for Review
                      </DropdownMenuItem>
                    )}
                    {product.status === "in_review" && (
                      <DropdownMenuItem onClick={() => statusMutation.mutate({ id: product.productId, status: "published" })}>
                        <Send className="h-4 w-4 mr-2" />
                        Publish
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                      className="text-destructive"
                      onSelect={(e) => {
                        e.preventDefault();
                        setTimeout(() => {
                          if (confirm("Are you sure you want to delete this product?")) {
                            deleteMutation.mutate(product.productId);
                          }
                        }, 0);
                      }}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <Badge className={statusColors[product.status as CMSStatus]}>{product.status}</Badge>
                  {product.shortDescription && (
                    <p className="text-sm text-muted-foreground line-clamp-2">{product.shortDescription}</p>
                  )}
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    {product.difficulty && <span className="capitalize">{product.difficulty}</span>}
                    {product.estimatedDurationMins && <span>{product.estimatedDurationMins} mins</span>}
                    {product.versionNo && <span>v{product.versionNo}</span>}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      </div>
    </div>
  );
}
