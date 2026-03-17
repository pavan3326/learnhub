import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { useAuth } from "@/lib/auth-context";
import {
  Award,
  Download,
  Share2,
  Calendar,
  Shield,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  BookOpen,
  GraduationCap,
  Route,
} from "lucide-react";
import { format, isPast, differenceInDays } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { PageTransition, StaggerContainer, StaggerItem } from "@/components/motion";

interface IssuedCertificationEnriched {
  issuedId: string;
  userId: string;
  certId: string;
  issuedAt: string;
  expiresAt: string | null;
  certificateNumber: string;
  triggerType: string;
  triggerEntityId: string;
  revokedAt: string | null;
  revokedReason: string | null;
  certification: {
    certId: string;
    title: string;
    description: string | null;
    validityDays: number | null;
    status: string;
  } | null;
}

export default function Certificates() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const { data: certifications, isLoading } = useQuery<IssuedCertificationEnriched[]>({
    queryKey: ["/api/learner/certifications"],
    enabled: !!user,
  });

  const activeCerts = certifications?.filter(c => !c.revokedAt) || [];
  const expiredCerts = activeCerts.filter(c => c.expiresAt && isPast(new Date(c.expiresAt)));
  const validCerts = activeCerts.filter(c => !c.expiresAt || !isPast(new Date(c.expiresAt)));

  const handleDownload = async (cert: IssuedCertificationEnriched) => {
    setDownloadingId(cert.issuedId);
    try {
      const res = await fetch(`/api/certifications/${cert.issuedId}/pdf`, {
        headers: { "x-user-id": user?.id || "" },
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || "Failed to generate certificate PDF");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `certificate-${cert.certificateNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      toast({
        title: "Certificate downloaded",
        description: `Certificate ${cert.certificateNumber} has been downloaded as PDF.`,
      });
    } catch (err: any) {
      toast({
        title: "Download failed",
        description: err.message || "Could not download certificate. Please try again.",
        variant: "destructive",
      });
    } finally {
      setDownloadingId(null);
    }
  };

  const handleShare = (cert: IssuedCertificationEnriched) => {
    const certTitle = cert.certification?.title || "a certificate";
    const shareText = `I earned "${certTitle}" on LearnHub! Certificate #${cert.certificateNumber} — Issued ${format(new Date(cert.issuedAt), "MMMM d, yyyy")}`;
    
    if (navigator.share) {
      navigator.share({
        title: `Certificate: ${certTitle}`,
        text: shareText,
      });
    } else {
      navigator.clipboard.writeText(shareText);
      toast({
        title: "Copied to clipboard",
        description: "Your achievement has been copied to share.",
      });
    }
  };

  const getExpiryStatus = (cert: IssuedCertificationEnriched) => {
    if (!cert.expiresAt) return { label: "No Expiry", variant: "secondary" as const, icon: Shield };
    const expiryDate = new Date(cert.expiresAt);
    if (isPast(expiryDate)) return { label: "Expired", variant: "destructive" as const, icon: AlertTriangle };
    const daysLeft = differenceInDays(expiryDate, new Date());
    if (daysLeft <= 30) return { label: `${daysLeft}d left`, variant: "outline" as const, icon: Clock };
    return { label: "Active", variant: "default" as const, icon: CheckCircle2 };
  };

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Certifications" />

      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
        <PageTransition>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-24 skeleton-shimmer rounded-xl" />
            ))
          ) : (
            <>
              <Card className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <Award className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{activeCerts.length}</p>
                    <p className="text-sm text-muted-foreground">Total Certifications</p>
                  </div>
                </div>
              </Card>
              <Card className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
                    <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{validCerts.length}</p>
                    <p className="text-sm text-muted-foreground">Active & Valid</p>
                  </div>
                </div>
              </Card>
              <Card className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/30">
                    <Calendar className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">
                      {activeCerts.length > 0
                        ? format(
                            new Date(Math.max(...activeCerts.map((c) => new Date(c.issuedAt).getTime()))),
                            "MMM yyyy"
                          )
                        : "-"}
                    </p>
                    <p className="text-sm text-muted-foreground">Latest Achievement</p>
                  </div>
                </div>
              </Card>
            </>
          )}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-48 skeleton-shimmer rounded-xl" />
            ))}
          </div>
        ) : activeCerts.length === 0 ? (
          <EmptyState
            title="No certifications yet"
            description="Complete courses, paths, or assessments to earn your first certification."
            variant="courses"
            suggestions={[
              { icon: GraduationCap, label: "Browse Catalog", description: "Find courses with certificates", onClick: () => (window.location.href = "/catalog") },
              { icon: Route, label: "Learning Paths", description: "Structured paths to certification", onClick: () => (window.location.href = "/paths") },
              { icon: BookOpen, label: "My Learning", description: "Continue where you left off", onClick: () => (window.location.href = "/my-learning") },
            ]}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeCerts.map((cert) => {
              const expiry = getExpiryStatus(cert);
              const ExpiryIcon = expiry.icon;
              return (
                <Card
                  key={cert.issuedId}
                  className="overflow-hidden"
                  data-testid={`certificate-${cert.issuedId}`}
                >
                  <div className="bg-gradient-to-br from-primary/20 to-primary/5 p-6 text-center border-b">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
                      <Award className="h-8 w-8 text-primary" />
                    </div>
                    <Badge variant={expiry.variant} className="gap-1">
                      <ExpiryIcon className="h-3 w-3" />
                      {expiry.label}
                    </Badge>
                  </div>
                  <div className="p-5">
                    <h3 className="font-semibold text-lg mb-1 line-clamp-2">
                      {cert.certification?.title || "Certificate"}
                    </h3>
                    {cert.certification?.description && (
                      <p className="text-xs text-muted-foreground mb-2 line-clamp-2">
                        {cert.certification.description}
                      </p>
                    )}
                    <div className="space-y-1 mb-4">
                      <p className="text-sm text-muted-foreground">
                        Issued {format(new Date(cert.issuedAt), "MMM d, yyyy")}
                      </p>
                      <p className="text-xs font-mono text-muted-foreground/60">
                        #{cert.certificateNumber}
                      </p>
                      {cert.triggerType && (
                        <Badge variant="outline" className="text-xs">
                          {cert.triggerType.replace(/_/g, " ")}
                        </Badge>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 gap-1"
                        onClick={() => handleDownload(cert)}
                        disabled={downloadingId === cert.issuedId}
                        data-testid={`button-download-${cert.issuedId}`}
                      >
                        {downloadingId === cert.issuedId ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Download className="h-4 w-4" />
                        )}
                        {downloadingId === cert.issuedId ? "Generating…" : "Download"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1"
                        onClick={() => handleShare(cert)}
                        data-testid={`button-share-${cert.issuedId}`}
                      >
                        <Share2 className="h-4 w-4" />
                        Share
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {expiredCerts.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-muted-foreground">Expired Certifications</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {expiredCerts.map(cert => (
                <Card key={cert.issuedId} className="p-4 opacity-60">
                  <div className="flex items-center gap-3">
                    <Award className="h-5 w-5 text-muted-foreground" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{cert.certification?.title}</p>
                      <p className="text-xs text-muted-foreground">
                        Expired {cert.expiresAt && format(new Date(cert.expiresAt), "MMM d, yyyy")}
                      </p>
                    </div>
                    <Badge variant="destructive" className="text-xs shrink-0">Expired</Badge>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
        </PageTransition>
      </main>
    </div>
  );
}
