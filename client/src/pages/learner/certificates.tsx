import { useQuery } from "@tanstack/react-query";
import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/empty-state";
import { useAuth } from "@/lib/auth-context";
import type { Enrollment, Course } from "@shared/schema";
import {
  Award,
  Download,
  Share2,
  Calendar,
  BookOpen,
} from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

interface Certificate {
  id: string;
  courseName: string;
  courseId: string;
  completedAt: Date;
}

export default function Certificates() {
  const { user } = useAuth();
  const { toast } = useToast();

  const { data: enrollments, isLoading: enrollmentsLoading } = useQuery<Enrollment[]>({
    queryKey: ["/api/enrollments", user?.id],
    enabled: !!user,
  });

  const { data: courses } = useQuery<Course[]>({
    queryKey: ["/api/courses"],
  });

  const completedEnrollments = enrollments?.filter(
    (e) => e.status === "completed" && e.completedAt
  ) || [];

  const certificates: Certificate[] = completedEnrollments.map((enrollment) => {
    const course = courses?.find((c) => c.id === enrollment.courseId);
    return {
      id: enrollment.id,
      courseName: course?.title || "Unknown Course",
      courseId: enrollment.courseId,
      completedAt: new Date(enrollment.completedAt!),
    };
  });

  const handleDownload = (certificate: Certificate) => {
    const certificateContent = `
CERTIFICATE OF COMPLETION

This is to certify that

${user?.name || "Learner"}

has successfully completed the course

"${certificate.courseName}"

on ${format(certificate.completedAt, "MMMM d, yyyy")}

LearnHub LMS
    `.trim();

    const blob = new Blob([certificateContent], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `certificate-${certificate.courseName.replace(/\s+/g, "-").toLowerCase()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast({
      title: "Certificate downloaded",
      description: "Your certificate has been downloaded.",
    });
  };

  const handleShare = (certificate: Certificate) => {
    const shareText = `I completed "${certificate.courseName}" on LearnHub on ${format(certificate.completedAt, "MMMM d, yyyy")}!`;
    
    if (navigator.share) {
      navigator.share({
        title: `Certificate: ${certificate.courseName}`,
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

  const isLoading = enrollmentsLoading;

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Certificates" />

      <main className="flex-1 overflow-auto p-6 space-y-6">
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
                    <p className="text-2xl font-bold">{certificates.length}</p>
                    <p className="text-sm text-muted-foreground">Total Certificates</p>
                  </div>
                </div>
              </Card>
              <Card className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
                    <BookOpen className="h-5 w-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{completedEnrollments.length}</p>
                    <p className="text-sm text-muted-foreground">Courses Completed</p>
                  </div>
                </div>
              </Card>
              <Card className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
                    <Calendar className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">
                      {certificates.length > 0
                        ? format(
                            Math.max(...certificates.map((c) => c.completedAt.getTime())),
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
        ) : certificates.length === 0 ? (
          <EmptyState
            title="No certificates yet"
            description="Complete courses to earn certificates. Your achievements will appear here."
            actionLabel="Browse Catalog"
            onAction={() => (window.location.href = "/catalog")}
            variant="courses"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {certificates.map((certificate) => (
              <Card
                key={certificate.id}
                className="overflow-hidden"
                data-testid={`certificate-${certificate.id}`}
              >
                <div className="bg-gradient-to-br from-primary/20 to-primary/5 p-6 text-center border-b">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
                    <Award className="h-8 w-8 text-primary" />
                  </div>
                  <Badge className="bg-primary/10 text-primary">
                    Certificate of Completion
                  </Badge>
                </div>
                <div className="p-5">
                  <h3 className="font-semibold text-lg mb-2 line-clamp-2">
                    {certificate.courseName}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Completed on {format(certificate.completedAt, "MMMM d, yyyy")}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 gap-1"
                      onClick={() => handleDownload(certificate)}
                      data-testid={`button-download-${certificate.id}`}
                    >
                      <Download className="h-4 w-4" />
                      Download
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-1"
                      onClick={() => handleShare(certificate)}
                      data-testid={`button-share-${certificate.id}`}
                    >
                      <Share2 className="h-4 w-4" />
                      Share
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
