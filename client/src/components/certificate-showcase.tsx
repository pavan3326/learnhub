import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { GraduationCap, Download, ExternalLink, Award } from "lucide-react";
import { format } from "date-fns";

interface CertificateWithAsset {
  id: string;
  userId: string;
  courseId: string;
  certificateNumber: string;
  status: string;
  issuedAt: string;
  asset: {
    assetId: string;
    fileUrl: string | null;
    verificationUrl: string | null;
  } | null;
  course: {
    id: string;
    title: string;
    category: string | null;
  } | null;
}

export function CertificateShowcase() {
  const { data: certificates, isLoading, isError, refetch } = useQuery<CertificateWithAsset[]>({
    queryKey: ["/api/learner/certificates"],
    staleTime: 2 * 60 * 1000,
  });

  if (isLoading) {
    return (
      <Card className="p-4" data-testid="certificates-loading">
        <div className="flex items-center gap-2 mb-4">
          <GraduationCap className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Certificates</h3>
        </div>
        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card className="p-4" data-testid="certificates-error">
        <div className="flex items-center gap-2 mb-4">
          <GraduationCap className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Certificates</h3>
        </div>
        <div className="text-center py-4 text-muted-foreground">
          <p className="text-sm">Failed to load certificates</p>
          <button onClick={() => refetch()} className="text-xs text-primary underline mt-1" data-testid="button-retry-certificates">
            Retry
          </button>
        </div>
      </Card>
    );
  }

  const issuedCerts = certificates?.filter((c) => c.status === "issued") || [];

  return (
    <Card className="p-4" data-testid="certificate-showcase">
      <div className="flex items-center gap-2 mb-4">
        <GraduationCap className="h-5 w-5 text-primary" />
        <h3 className="font-semibold">Certificates</h3>
        {issuedCerts.length > 0 && (
          <Badge variant="secondary" className="ml-auto">
            {issuedCerts.length}
          </Badge>
        )}
      </div>

      {issuedCerts.length === 0 ? (
        <div className="text-center py-6 text-muted-foreground">
          <Award className="h-10 w-10 mx-auto mb-2 opacity-50" />
          <p className="text-sm">No certificates yet</p>
          <p className="text-xs mt-1">Complete courses to earn certificates</p>
        </div>
      ) : (
        <div className="space-y-3">
          {issuedCerts.slice(0, 3).map((cert) => (
            <div
              key={cert.id}
              className="p-3 rounded-lg border bg-gradient-to-r from-amber-50 to-amber-100/50 dark:from-amber-900/20 dark:to-amber-800/10 border-amber-200 dark:border-amber-800"
              data-testid={`certificate-${cert.id}`}
            >
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-amber-200/50 dark:bg-amber-800/30">
                  <GraduationCap className="h-5 w-5 text-amber-700 dark:text-amber-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{cert.course?.title || "Course"}</p>
                  <p className="text-xs text-muted-foreground">
                    Issued {format(new Date(cert.issuedAt), "MMM d, yyyy")}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    #{cert.certificateNumber}
                  </p>
                </div>
                <div className="flex flex-col gap-1">
                  {cert.asset?.fileUrl && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      onClick={() => window.open(cert.asset!.fileUrl!, "_blank")}
                      data-testid={`button-download-cert-${cert.id}`}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                  )}
                  {cert.asset?.verificationUrl && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      onClick={() => window.open(cert.asset!.verificationUrl!, "_blank")}
                      data-testid={`button-verify-cert-${cert.id}`}
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
