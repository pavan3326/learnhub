import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { TopBar } from "@/components/top-bar";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/progress-bar";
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { CohortWithStats } from "@shared/schema";
import { Plus, Users } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { queryClient, apiRequest } from "@/lib/queryClient";

const createCohortSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
});

type CreateCohortForm = z.infer<typeof createCohortSchema>;

export default function AdminCohorts() {
  const [, navigate] = useLocation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const { data: cohorts, isLoading } = useQuery<CohortWithStats[]>({
    queryKey: ["/api/admin/cohorts"],
  });

  const createCohortMutation = useMutation({
    mutationFn: async (data: CreateCohortForm) => {
      return apiRequest("POST", "/api/admin/cohorts", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/cohorts"] });
      setIsDialogOpen(false);
      form.reset();
    },
  });

  const form = useForm<CreateCohortForm>({
    resolver: zodResolver(createCohortSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  const onSubmit = (data: CreateCohortForm) => {
    createCohortMutation.mutate(data);
  };

  const columns = [
    {
      key: "name",
      header: "Cohort",
      sortable: true,
      render: (cohort: CohortWithStats) => (
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
            <Users className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="font-medium text-foreground truncate">{cohort.name}</p>
            {cohort.description && (
              <p className="text-sm text-muted-foreground line-clamp-1">
                {cohort.description}
              </p>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "learnerCount",
      header: "Learners",
      sortable: true,
      render: (cohort: CohortWithStats) => (
        <span className="font-medium">{cohort.learnerCount}</span>
      ),
    },
    {
      key: "courseCount",
      header: "Courses",
      sortable: true,
      render: (cohort: CohortWithStats) => (
        <span>{cohort.courseCount}</span>
      ),
    },
    {
      key: "completionRate",
      header: "Completion",
      sortable: true,
      render: (cohort: CohortWithStats) => (
        <div className="flex items-center gap-2">
          <ProgressBar value={cohort.completionRate} size="sm" className="w-16 sm:w-24" />
          <span className="text-sm font-medium whitespace-nowrap">{cohort.completionRate}%</span>
        </div>
      ),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (cohort: CohortWithStats) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/admin/cohorts/${cohort.id}`);
          }}
          data-testid={`button-view-cohort-${cohort.id}`}
        >
          View
        </Button>
      ),
    },
  ];

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Cohorts Management" />

      <main className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <p className="text-muted-foreground">
            Organize learners into cohorts for easier management and reporting
          </p>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2" data-testid="button-create-cohort">
                <Plus className="h-4 w-4" />
                Create Cohort
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Cohort</DialogTitle>
                <DialogDescription>
                  Create a new cohort to group learners together.
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Cohort Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Sales Team Q1 2024" {...field} data-testid="input-cohort-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description (Optional)</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Brief description of this cohort..."
                            {...field}
                            data-testid="input-cohort-description"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={createCohortMutation.isPending}
                      data-testid="button-submit-cohort"
                    >
                      {createCohortMutation.isPending ? "Creating..." : "Create Cohort"}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        {!isLoading && (!cohorts || cohorts.length === 0) ? (
          <EmptyState
            title="No cohorts yet"
            description="Create your first cohort to start organizing learners."
            actionLabel="Create Cohort"
            onAction={() => setIsDialogOpen(true)}
            variant="users"
          />
        ) : (
          <DataTable
            data={cohorts || []}
            columns={columns}
            isLoading={isLoading}
            onRowClick={(cohort) => navigate(`/admin/cohorts/${cohort.id}`)}
            searchPlaceholder="Search cohorts..."
            testIdPrefix="cohorts-table"
          />
        )}
      </main>
    </div>
  );
}
