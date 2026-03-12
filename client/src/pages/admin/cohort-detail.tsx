import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { TopBar } from "@/components/top-bar";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { DataTable } from "@/components/data-table";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ProgressBar } from "@/components/progress-bar";
import { StatusChip } from "@/components/status-chip";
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
import type { CohortWithStats, User, ProgressStatus } from "@shared/schema";
import { Users, BookOpen, TrendingUp, Plus, UserPlus, Settings, UserCircle } from "lucide-react";
import { useState } from "react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface CohortLearner {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  progress: number;
  status: ProgressStatus;
  enrolledCourses: number;
  completedCourses: number;
}

export default function AdminCohortDetail() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string>("");

  const { data: cohort, isLoading: cohortLoading } = useQuery<CohortWithStats>({
    queryKey: ["/api/admin/cohorts", id],
  });

  const { data: learners, isLoading: learnersLoading } = useQuery<CohortLearner[]>({
    queryKey: ["/api/instructor/cohorts", id, "learners"],
  });

  const { data: allUsers } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
  });

  const addMemberMutation = useMutation({
    mutationFn: async (userId: string) => {
      return apiRequest("POST", `/api/admin/cohorts/${id}/members`, { userId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/cohorts", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/instructor/cohorts", id, "learners"] });
      setIsAddMemberOpen(false);
      setSelectedUserId("");
      toast({
        title: "Member added",
        description: "User has been added to the cohort.",
      });
    },
    onError: () => {
      toast({
        title: "Failed to add member",
        description: "Could not add user to the cohort. They may already be a member.",
        variant: "destructive",
      });
    },
  });

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const availableUsers = allUsers?.filter(
    (u) => u.role === "learner" && !learners?.some((l) => l.id === u.id)
  ) || [];

  const columns = [
    {
      key: "name",
      header: "Learner",
      sortable: true,
      render: (learner: CohortLearner) => (
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarImage src={learner.avatarUrl || undefined} />
            <AvatarFallback className="text-xs">
              {getInitials(learner.name)}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium text-foreground">{learner.name}</p>
            <p className="text-sm text-muted-foreground">{learner.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (learner: CohortLearner) => (
        <StatusChip status={learner.status} size="sm" />
      ),
    },
    {
      key: "progress",
      header: "Progress",
      sortable: true,
      render: (learner: CohortLearner) => (
        <div className="flex items-center gap-3">
          <ProgressBar value={learner.progress} size="sm" className="w-24" />
          <span className="text-sm font-medium">{learner.progress}%</span>
        </div>
      ),
    },
    {
      key: "courses",
      header: "Courses",
      render: (learner: CohortLearner) => (
        <span className="text-sm">
          {learner.completedCourses} / {learner.enrolledCourses} completed
        </span>
      ),
    },
  ];

  if (cohortLoading) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="" />
        <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
          <Skeleton className="h-8 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
          <Skeleton className="h-96" />
        </main>
      </div>
    );
  }

  if (!cohort) {
    return (
      <div className="flex flex-col h-full">
        <TopBar title="Cohort Not Found" />
        <main className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground">Cohort not found</p>
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <TopBar title="" />

      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
        <Breadcrumbs
          items={[
            { label: "Cohorts", href: "/admin/cohorts" },
            { label: cohort.name },
          ]}
        />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground" data-testid="cohort-name">
              {cohort.name}
            </h1>
            {cohort.description && (
              <p className="text-muted-foreground mt-1">{cohort.description}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Dialog open={isAddMemberOpen} onOpenChange={setIsAddMemberOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2" data-testid="button-add-member">
                  <UserPlus className="h-4 w-4" />
                  Add Member
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Member to Cohort</DialogTitle>
                  <DialogDescription>
                    Select a learner to add to this cohort.
                  </DialogDescription>
                </DialogHeader>
                <div className="py-4">
                  <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                    <SelectTrigger data-testid="select-member">
                      <SelectValue placeholder="Select a learner" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableUsers.length === 0 ? (
                        <div className="p-2 text-sm text-muted-foreground text-center">
                          No available learners
                        </div>
                      ) : (
                        availableUsers.map((user) => (
                          <SelectItem key={user.id} value={user.id}>
                            <span className="flex items-center gap-2"><UserCircle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{user.name} ({user.email})</span>
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsAddMemberOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    onClick={() => addMemberMutation.mutate(selectedUserId)}
                    disabled={!selectedUserId || addMemberMutation.isPending}
                    data-testid="button-confirm-add-member"
                  >
                    {addMemberMutation.isPending ? "Adding..." : "Add Member"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{cohort.learnerCount}</p>
                <p className="text-sm text-muted-foreground">Total Members</p>
              </div>
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <BookOpen className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{cohort.courseCount}</p>
                <p className="text-sm text-muted-foreground">Assigned Courses</p>
              </div>
            </div>
          </Card>
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{cohort.completionRate}%</p>
                <p className="text-sm text-muted-foreground">Completion Rate</p>
              </div>
            </div>
          </Card>
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-4">Members</h2>
          <DataTable
            data={learners || []}
            columns={columns}
            isLoading={learnersLoading}
            searchPlaceholder="Search members..."
            testIdPrefix="members-table"
          />
        </div>
      </main>
    </div>
  );
}
