import { useQuery } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft,
  Award,
  Edit,
  Calendar,
  Clock,
} from "lucide-react";
import { StatusWorkflow } from "@/components/cms/status-workflow";

interface CMSCertification {
  certId: string;
  certKey: string;
  title: string;
  description: string | null;
  validityDays: number | null;
  status: string;
  versionNo: number;
  createdAt: string;
  updatedAt: string | null;
}

export default function CMSCertificationDetail() {
  const [, params] = useRoute("/cms/certifications/:id");
  const certId = params?.id;

  const { data: cert, isLoading } = useQuery<CMSCertification>({
    queryKey: ["/api/cms/certifications", certId],
    enabled: !!certId,
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!cert) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground">Certification not found</p>
        <Link href="/cms/certifications">
          <Button variant="outline" className="mt-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Certifications
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6" data-testid="cms-certification-detail">
      <div className="flex items-center gap-4">
        <Link href="/cms/certifications">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <Award className="h-6 w-6 text-amber-500" />
            <h1 className="text-2xl font-semibold" data-testid="text-cert-title">{cert.title}</h1>
            <StatusWorkflow 
              entityType="certifications" 
              entityId={certId!} 
              currentStatus={cert.status}
              queryKey={["/api/cms/certifications", certId]}
            />
          </div>
          <p className="text-muted-foreground">{cert.certKey}</p>
        </div>
        <Button variant="outline" data-testid="button-edit">
          <Edit className="h-4 w-4 mr-2" />
          Edit Certification
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Certification Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {cert.description && (
            <div>
              <label className="text-sm font-medium">Description</label>
              <p className="text-muted-foreground">{cert.description}</p>
            </div>
          )}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="text-sm font-medium flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Validity
              </label>
              <p className="text-muted-foreground">
                {cert.validityDays ? `${cert.validityDays} days` : "No expiration"}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium">Version</label>
              <p className="text-muted-foreground">{cert.versionNo || 1}</p>
            </div>
            <div>
              <label className="text-sm font-medium flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Created
              </label>
              <p className="text-muted-foreground">{new Date(cert.createdAt).toLocaleDateString()}</p>
            </div>
            <div>
              <label className="text-sm font-medium">Updated</label>
              <p className="text-muted-foreground">
                {cert.updatedAt ? new Date(cert.updatedAt).toLocaleDateString() : "Never"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Requirements</CardTitle>
          <CardDescription>
            Rules that learners must satisfy to earn this certification.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <Award className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No requirements configured yet</p>
            <p className="text-sm">Add completion rules to define how learners earn this certification</p>
            <Button variant="outline" className="mt-4">
              Add Requirement Rule
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
