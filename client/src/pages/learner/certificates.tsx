import { useQuery } from "@tanstack/react-query";
import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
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

  const { data: certifications, isLoading } = useQuery<IssuedCertificationEnriched[]>({
    queryKey: ["/api/learner/certifications"],
    enabled: !!user,
  });

  const activeCerts = certifications?.filter(c => !c.revokedAt) || [];
  const expiredCerts = activeCerts.filter(c => c.expiresAt && isPast(new Date(c.expiresAt)));
  const validCerts = activeCerts.filter(c => !c.expiresAt || !isPast(new Date(c.expiresAt)));

  const handleDownload = (cert: IssuedCertificationEnriched) => {
    const { jsPDF } = require("jspdf") as typeof import("jspdf");
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const w = doc.internal.pageSize.getWidth();
    const h = doc.internal.pageSize.getHeight();
    const certTitle = cert.certification?.title || "Certificate";
    const userName = user?.name || "Learner";
    const issuedDate = format(new Date(cert.issuedAt), "MMMM d, yyyy");
    const expiryText = cert.expiresAt
      ? `Valid until: ${format(new Date(cert.expiresAt), "MMMM d, yyyy")}`
      : "No Expiration";

    // Background
    doc.setFillColor(248, 250, 252);
    doc.rect(0, 0, w, h, "F");

    // Border decorations
    doc.setDrawColor(59, 130, 246);
    doc.setLineWidth(2);
    doc.rect(10, 10, w - 20, h - 20);
    doc.setLineWidth(0.5);
    doc.rect(14, 14, w - 28, h - 28);

    // Corner accents
    const accentSize = 20;
    doc.setFillColor(59, 130, 246);
    [[14, 14], [w - 14 - accentSize, 14], [14, h - 14 - accentSize], [w - 14 - accentSize, h - 14 - accentSize]].forEach(([x, y]) => {
      doc.triangle(x, y, x + accentSize, y, x, y + accentSize, "F");
    });

    // Header
    doc.setFontSize(14);
    doc.setTextColor(100, 116, 139);
    doc.text("WEALTHFORCE LEARNHUB", w / 2, 35, { align: "center" });

    // Award icon placeholder
    doc.setFontSize(28);
    doc.setTextColor(59, 130, 246);
    doc.text("\u2605", w / 2, 50, { align: "center" });

    // Title
    doc.setFontSize(32);
    doc.setTextColor(30, 41, 59);
    doc.text("CERTIFICATE OF COMPLETION", w / 2, 65, { align: "center" });

    // Decorative line
    doc.setDrawColor(59, 130, 246);
    doc.setLineWidth(1);
    doc.line(w / 2 - 50, 70, w / 2 + 50, 70);

    // "This is to certify that"
    doc.setFontSize(12);
    doc.setTextColor(100, 116, 139);
    doc.text("This is to certify that", w / 2, 82, { align: "center" });

    // Name
    doc.setFontSize(26);
    doc.setTextColor(30, 41, 59);
    doc.text(userName, w / 2, 96, { align: "center" });

    // Underline name
    const nameWidth = doc.getTextWidth(userName);
    doc.setDrawColor(59, 130, 246);
    doc.setLineWidth(0.5);
    doc.line(w / 2 - nameWidth / 2, 99, w / 2 + nameWidth / 2, 99);

    // "has successfully completed"  
    doc.setFontSize(12);
    doc.setTextColor(100, 116, 139);
    doc.text("has successfully earned the certification", w / 2, 112, { align: "center" });

    // Certification title
    doc.setFontSize(20);
    doc.setTextColor(59, 130, 246);
    doc.text(`"${certTitle}"`, w / 2, 126, { align: "center" });

    // Details row
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    const detailsY = 145;
    doc.text(`Certificate #: ${cert.certificateNumber}`, w / 2 - 60, detailsY, { align: "center" });
    doc.text(`Issued: ${issuedDate}`, w / 2, detailsY, { align: "center" });
    doc.text(expiryText, w / 2 + 60, detailsY, { align: "center" });

    // Signature line
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.3);
    doc.line(w / 2 - 35, 165, w / 2 + 35, 165);
    doc.setFontSize(9);
    doc.text("Authorized Signature", w / 2, 170, { align: "center" });

    // Footer
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text("Verify at learnhub.wealthforce.ai | Powered by WealthForce LearnHub LMS", w / 2, h - 20, { align: "center" });

    doc.save(`certificate-${cert.certificateNumber}.pdf`);

    toast({
      title: "Certificate downloaded",
      description: `Certificate ${cert.certificateNumber} has been downloaded as PDF.`,
    });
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

      <main className="flex-1 overflow-auto p-6 space-y-6">
        <PageTransition>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-24" />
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
              <Skeleton key={i} className="h-48" />
            ))}
          </div>
        ) : activeCerts.length === 0 ? (
          <EmptyState
            title="No certifications yet"
            description="Complete products, paths, or assessments to earn certifications. Your achievements will appear here."
            actionLabel="Browse Catalog"
            onAction={() => (window.location.href = "/catalog")}
            variant="courses"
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
                        data-testid={`button-download-${cert.issuedId}`}
                      >
                        <Download className="h-4 w-4" />
                        Download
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
