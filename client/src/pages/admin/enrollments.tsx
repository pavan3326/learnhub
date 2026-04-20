import { useQuery, useMutation } from "@tanstack/react-query";
import { TopBar } from "@/components/top-bar";
import { DataTable } from "@/components/data-table";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ProgressBar } from "@/components/progress-bar";
import { StatusChip } from "@/components/status-chip";
import { EmptyState } from "@/components/empty-state";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Enrollment, User, Course } from "@shared/schema";
import type { ProgressStatus } from "@shared/schema";
import { Plus, Users, BookOpen, TrendingUp, AlertTriangle, GraduationCap, UserCircle } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { useState } from "react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface EnrollmentWithDetails extends Enrollment {
  userName?: string;
  userEmail?: string;
  userAvatarUrl?: string | null;
  courseTitle?: string;
  courseCategory?: string | null;
}

export default function AdminEnrollments() {
  const { toast } = useToast();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [selectedCourseId, setSelectedCourseId] = useState<string>("");

  const { data: enrollments, isLoading } = useQuery<EnrollmentWithDetails[]>({
    queryKey: ["/api/admin/enrollments"],
  });

  const { data: users } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
  });

  const { data: courses } = useQuery<Course[]>({
    queryKey: ["/api/admin/courses"],
  });

  const createEnrollmentMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/admin/enrollments", {
        userId: selectedUserId,
        courseId: selectedCourseId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/enrollments"] });
      setIsCreateDialogOpen(false);
      setSelectedUserId("");
      setSelectedCourseId("");
      toast({
        title: "Enrollment created",
        description: "User has been enrolled in the course.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create enrollment.",
        variant: "destructive",
      });
    },
  });

  const getInitials = (name?: string) => {
    if (!name) return "U";
    return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
  };

  const stats = {
    total: enrollments?.length || 0,
    inProgress: enrollments?.filter((e) => e.status === "in_progress").length || 0,
    completed: enrollments?.filter((e) => e.status === "completed").length || 0,
    overdue: enrollments?.filter((e) => e.status === "overdue").length || 0,
  };

  const columns = [
    {
      key: "userName",
      header: "Learner",
      sortable: true,
      render: (enrollment: EnrollmentWithDetails) => (
        <div className="flex items-center gap-3 min-w-0">
          <Avatar className="h-8 w-8 flex-shrink-0">
            <AvatarImage src={enrollment.userAvatarUrl || undefined} />
            <AvatarFallback className="text-xs">
              {getInitials(enrollment.userName)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="font-medium text-foreground truncate">{enrollment.userName || "Unknown"}</p>
            <p className="text-sm text-muted-foreground truncate">{enrollment.userEmail || ""}</p>
          </div>
        </div>
      ),
    },
    {
      key: "courseTitle",
      header: "Course",
      sortable: true,
      render: (enrollment: EnrollmentWithDetails) => (
        <div className="min-w-0">
          <p className="font-medium truncate">{enrollment.courseTitle || "Unknown"}</p>
          {enrollment.courseCategory && (
            <p className="text-sm text-muted-foreground truncate">{enrollment.courseCategory}</p>
          )}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (enrollment: EnrollmentWithDetails) => (
        <StatusChip status={enrollment.status as ProgressStatus} size="sm" />
      ),
    },
    {
      key: "progress",
      header: "Progress",
      sortable: true,
      render: (enrollment: EnrollmentWithDetails) => (
        <div className="flex items-center gap-2">
          <ProgressBar value={enrollment.progress || 0} size="sm" className="w-16 sm:w-20" />
          <span className="text-sm font-medium whitespace-nowrap">{enrollment.progress || 0}%</span>
        </div>
      ),
    },
    {
      key: "enrolledAt",
      header: "Enrolled",
      sortable: true,
      render: (enrollment: EnrollmentWithDetails) =>
        enrollment.enrolledAt ? (
          <span className="text-sm text-muted-foreground whitespace-nowrap">
            {format(new Date(enrollment.enrolledAt), "MMM d, yyyy")}
          </span>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      key: "dueDate",
      header: "Due Date",
      sortable: true,
      render: (enrollment: EnrollmentWithDetails) =>
        enrollment.dueDate ? (
          <span className="text-sm text-muted-foreground whitespace-nowrap">
            {format(new Date(enrollment.dueDate), "MMM d, yyyy")}
          </span>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
  ];

  const learners = users?.filter((u) => u.role === "learner") || [];

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Enrollment Management" />

      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-sm text-muted-foreground">Total Enrollments</p>
              </div>
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <BookOpen className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.inProgress}</p>
                <p className="text-sm text-muted-foreground">In Progress</p>
              </div>
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.completed}</p>
                <p className="text-sm text-muted-foreground">Completed</p>
              </div>
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.overdue}</p>
                <p className="text-sm text-muted-foreground">Overdue</p>
              </div>
            </div>
          </Card>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-muted-foreground">Manage course enrollments for all users</p>
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2" data-testid="button-add-enrollment">
                <Plus className="h-4 w-4" />
                Add Enrollment
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Enrollment</DialogTitle>
                <DialogDescription>Enroll a user in a course.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Learner</label>
                  <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                    <SelectTrigger data-testid="select-enrollment-user">
                      <SelectValue placeholder="Select a learner" />
                    </SelectTrigger>
                    <SelectContent>
                      {learners.map((user) => (
                        <SelectItem key={user.id} value={user.id}>
                          <span className="flex items-center gap-2"><UserCircle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{user.name} ({user.email})</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Course</label>
                  <Select value={selectedCourseId} onValueChange={setSelectedCourseId}>
                    <SelectTrigger data-testid="select-enrollment-course">
                      <SelectValue placeholder="Select a course" />
                    </SelectTrigger>
                    <SelectContent>
                      {courses?.map((course) => (
                        <SelectItem key={course.id} value={course.id}>
                          <span className="flex items-center gap-2"><GraduationCap className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{course.title}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={() => createEnrollmentMutation.mutate()}
                  disabled={!selectedUserId || !selectedCourseId || createEnrollmentMutation.isPending}
                  data-testid="button-submit-enrollment"
                >
                  {createEnrollmentMutation.isPending ? "Creating..." : "Create Enrollment"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {!isLoading && (!enrollments || enrollments.length === 0) ? (
          <EmptyState
            title="No enrollments"
            description="Get started by enrolling users in courses."
            actionLabel="Add Enrollment"
            onAction={() => setIsCreateDialogOpen(true)}
            variant="courses"
          />
        ) : (
          <DataTable
            data={enrollments || []}
            columns={columns}
            isLoading={isLoading}
            searchPlaceholder="Search enrollments..."
            testIdPrefix="enrollments-table"
          />
        )}
      </main>
    </div>
  );
}
