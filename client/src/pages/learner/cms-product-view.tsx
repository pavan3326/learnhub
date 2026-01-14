import { useQuery } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { 
  ArrowLeft, 
  BookOpen, 
  FileText, 
  Video, 
  Sparkles, 
  Layers,
  CheckCircle2
} from "lucide-react";
import type { CMSProductWithModules } from "@shared/schema";

export default function CMSProductView() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();

  const { data: product, isLoading } = useQuery<CMSProductWithModules>({
    queryKey: ["/api/learner/cms-products", id],
  });

  if (isLoading) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="Loading..." />
        <main className="flex-1 overflow-auto p-6">
          <Skeleton className="h-64 w-full mb-6" />
          <Skeleton className="h-40 w-full" />
        </main>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="Product Not Found" />
        <main className="flex-1 overflow-auto p-6">
          <div className="flex flex-col items-center justify-center py-16">
            <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
              <BookOpen className="h-10 w-10 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-1">Product not found</h3>
            <p className="text-muted-foreground text-center mb-4">
              This content may no longer be available.
            </p>
            <Button onClick={() => navigate("/catalog")} data-testid="button-back-catalog">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Catalog
            </Button>
          </div>
        </main>
      </div>
    );
  }

  const getUnitIcon = (contentType?: string | null) => {
    switch (contentType) {
      case "video":
        return Video;
      case "document":
        return FileText;
      default:
        return BookOpen;
    }
  };

  return (
    <div className="flex flex-col h-full">
      <TopBar title={product.title} />

      <main className="flex-1 overflow-auto p-6 space-y-6">
        <Button 
          variant="ghost" 
          onClick={() => navigate("/catalog")}
          className="mb-4"
          data-testid="button-back"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Catalog
        </Button>

        <Card className="p-6">
          <div className="flex items-start gap-4 mb-6">
            <div className="h-16 w-16 rounded-lg bg-primary/10 flex items-center justify-center">
              <Sparkles className="h-8 w-8 text-primary" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <h1 className="text-2xl font-bold">{product.title}</h1>
                <Badge variant="secondary">
                  <Sparkles className="h-3 w-3 mr-1" />
                  CMS Content
                </Badge>
              </div>
              {product.productType && (
                <Badge variant="outline" className="capitalize">
                  {product.productType}
                </Badge>
              )}
            </div>
          </div>

          {(product.shortDescription || product.longDescription) && (
            <div className="prose prose-sm dark:prose-invert max-w-none mb-6">
              <p className="text-muted-foreground">
                {product.longDescription || product.shortDescription}
              </p>
            </div>
          )}

          {product.modules && product.modules.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Layers className="h-5 w-5" />
                Content Modules ({product.modules.length})
              </h2>
              
              <Accordion type="multiple" className="space-y-3">
                {product.modules.map((module: any, moduleIndex: number) => (
                  <AccordionItem
                    key={module.moduleId}
                    value={module.moduleId}
                    className="border rounded-lg px-4"
                  >
                    <AccordionTrigger className="hover:no-underline py-4">
                      <div className="flex items-center gap-4 flex-1 text-left">
                        <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-sm font-medium">
                          {moduleIndex + 1}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-medium">{module.title}</h3>
                          {module.shortDescription && (
                            <p className="text-sm text-muted-foreground">
                              {module.shortDescription}
                            </p>
                          )}
                        </div>
                        {module.units && (
                          <Badge variant="secondary" className="ml-2">
                            {module.units.length} unit{module.units.length !== 1 ? 's' : ''}
                          </Badge>
                        )}
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="pb-4">
                      {module.units && module.units.length > 0 ? (
                        <ul className="space-y-2 ml-12">
                          {module.units.map((unit: any, unitIndex: number) => {
                            const UnitIcon = getUnitIcon(unit.contentType);
                            return (
                              <li
                                key={unit.unitId}
                                className="flex items-center gap-3 p-3 rounded-lg hover-elevate bg-muted/30"
                                data-testid={`unit-item-${unit.unitId}`}
                              >
                                <div className="h-6 w-6 rounded-full bg-muted flex items-center justify-center">
                                  <UnitIcon className="h-3.5 w-3.5 text-muted-foreground" />
                                </div>
                                <span className="flex-1">{unit.title}</span>
                                {unit.contentType && (
                                  <Badge variant="outline" className="capitalize text-xs">
                                    {unit.contentType}
                                  </Badge>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      ) : (
                        <p className="text-sm text-muted-foreground ml-12">
                          No units in this module yet.
                        </p>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          )}

          {(!product.modules || product.modules.length === 0) && (
            <div className="flex flex-col items-center justify-center py-12 bg-muted/30 rounded-lg">
              <Layers className="h-10 w-10 text-muted-foreground mb-4" />
              <h3 className="font-medium mb-1">No content modules yet</h3>
              <p className="text-sm text-muted-foreground">
                This product is still being developed.
              </p>
            </div>
          )}
        </Card>
      </main>
    </div>
  );
}
