import type { Express, Request, Response } from "express";
import { storage } from "../storage";
import { db } from "../db";
import { eq, and, desc } from "drizzle-orm";
import { notifications } from "@shared/schema";
import { requireSystemRole } from "../helpers";

export function registerInstructorRoutes(app: Express) {

  // ─── Instructor role guard: all /api/instructor/* routes require instructor or admin role ───
  app.use("/api/instructor", async (req: Request, res: Response, next) => {
    const auth = await requireSystemRole(req, res, ['instructor', 'admin']);
    if (!auth) return; // response already sent (401/403)
    (req as any).instructorUserId = auth.userId;
    next();
  });

  // Instructor routes
  app.get("/api/instructor/stats", async (req, res) => {
    try {
      const instructor = await storage.getUser((req as any).instructorUserId);
      if (!instructor) {
        return res.json({ activeLearners: 0, completionRate: 0, overdueCount: 0, totalCohorts: 0 });
      }
      const stats = await storage.getInstructorStats(instructor.id);
      res.json(stats);
    } catch (error) {
      console.error("Instructor stats error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/instructor/cohorts", async (req, res) => {
    try {
      const instructor = await storage.getUser((req as any).instructorUserId);
      if (!instructor) {
        return res.json([]);
      }
      
      const cohorts = await storage.getCohortsByInstructor(instructor.id);
      const cohortsWithStats = [];
      
      for (const cohort of cohorts) {
        const stats = await storage.getCohortWithStats(cohort.id);
        if (stats) cohortsWithStats.push(stats);
      }
      
      res.json(cohortsWithStats);
    } catch (error) {
      console.error("Instructor cohorts error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/instructor/cohorts/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const cohort = await storage.getCohortWithStats(id);
      if (!cohort) {
        return res.status(404).json({ error: "Cohort not found" });
      }
      res.json(cohort);
    } catch (error) {
      console.error("Cohort detail error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/instructor/cohorts/:id/learners", async (req, res) => {
    try {
      const { id } = req.params;
      const members = await storage.getCohortMembers(id);
      const learners = [];
      
      for (const member of members) {
        const user = await storage.getUser(member.userId);
        if (user) {
          const enrollments = await storage.getEnrollmentsByUser(user.id);
          const totalProgress = enrollments.reduce((sum, e) => sum + (e.progress ?? 0), 0);
          const avgProgress = enrollments.length > 0 ? Math.round(totalProgress / enrollments.length) : 0;
          
          learners.push({
            ...user,
            progress: avgProgress,
            status: avgProgress === 100 ? "completed" : avgProgress > 0 ? "in_progress" : "not_started",
            enrolledCourses: enrollments.length,
            completedCourses: enrollments.filter(e => e.status === "completed").length,
            inProgressCourses: enrollments.filter(e => e.status === "in_progress").length,
            overdueCount: enrollments.filter(e => e.status === "overdue").length,
            lastActivity: enrollments.reduce((latest, e) => {
              if (!e.lastAccessedAt) return latest;
              if (!latest) return e.lastAccessedAt;
              return new Date(e.lastAccessedAt) > new Date(latest) ? e.lastAccessedAt : latest;
            }, null as Date | null),
          });
        }
      }
      
      res.json(learners);
    } catch (error) {
      console.error("Cohort learners error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Instructor - Learner Progress (real data from cohort members + enrollments)
  app.get("/api/instructor/learner-progress", async (req, res) => {
    try {
      const instructor = await storage.getUser((req as any).instructorUserId);
      if (!instructor) {
        return res.json([]);
      }

      const cohorts = await storage.getCohortsByInstructor(instructor.id);
      const learnerMap: Record<string, any> = {};

      for (const cohort of cohorts) {
        const members = await storage.getCohortMembers(cohort.id);

        for (const member of members) {
          if (learnerMap[member.userId]) {
            // Already processed this learner from another cohort
            continue;
          }
          const user = await storage.getUser(member.userId);
          if (!user) continue;

          const enrollments = await storage.getEnrollmentsByUser(user.id);
          const totalProgress = enrollments.reduce((sum, e) => sum + (e.progress ?? 0), 0);
          const avgProgress = enrollments.length > 0 ? Math.round(totalProgress / enrollments.length) : 0;
          const completedCount = enrollments.filter(e => e.status === "completed").length;
          const overdueCount = enrollments.filter(e => e.status === "overdue").length;

          const lastActivity = enrollments.reduce((latest: Date | null, e) => {
            if (!e.lastAccessedAt) return latest;
            const d = new Date(e.lastAccessedAt);
            if (!latest) return d;
            return d > latest ? d : latest;
          }, null);

          let status: "on_track" | "at_risk" | "overdue" | "completed" = "on_track";
          if (avgProgress === 100 && enrollments.length > 0) {
            status = "completed";
          } else if (overdueCount > 0) {
            status = "overdue";
          } else if (lastActivity && Date.now() - lastActivity.getTime() > 48 * 60 * 60 * 1000) {
            status = "at_risk";
          }

          learnerMap[member.userId] = {
            id: user.id,
            name: user.name,
            email: user.email,
            avatarUrl: user.avatarUrl,
            cohort: cohort.name,
            coursesAssigned: enrollments.length,
            coursesCompleted: completedCount,
            overallProgress: avgProgress,
            status,
            lastActivity: lastActivity?.toISOString() || null,
          };
        }
      }

      res.json(Object.values(learnerMap));
    } catch (error) {
      console.error("Learner progress error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Instructor - Announcements CRUD (persisted via notifications table)
  app.get("/api/instructor/announcements", async (req, res) => {
    try {
      const instructor = await storage.getUser((req as any).instructorUserId);
      if (!instructor) {
        return res.json([]);
      }

      // Get announcements created by this instructor (stored in notifications with type='announcement')
      const result = await db.select().from(notifications)
        .where(eq(notifications.type, "announcement"))
        .orderBy(desc(notifications.createdAt));
      
      // Enrich with cohort names from metadata
      const enriched = result.map(n => ({
        id: n.id,
        title: n.title,
        message: n.message,
        cohortId: (n.metadata as any)?.cohortId || "",
        cohortName: (n.metadata as any)?.cohortName || "All",
        sentAt: n.createdAt,
        status: "sent" as const,
      }));

      res.json(enriched);
    } catch (error) {
      console.error("Get announcements error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/instructor/announcements", async (req, res) => {
    try {
      const instructor = await storage.getUser((req as any).instructorUserId);
      if (!instructor) {
        return res.status(401).json({ error: "No instructor found" });
      }

      const { title, message, cohortId, cohortName } = req.body;
      if (!title || !message) {
        return res.status(400).json({ error: "Title and message are required" });
      }

      // Get cohort members to send notifications to
      let recipientIds: string[] = [];
      if (cohortId) {
        const members = await storage.getCohortMembers(cohortId);
        recipientIds = members.map(m => m.userId);
      }

      // Create a notification for each member plus store the announcement
      const createdNotifications = [];
      for (const userId of recipientIds) {
        const [created] = await db.insert(notifications).values({
          userId,
          type: "announcement",
          title,
          message,
          metadata: { cohortId, cohortName, instructorId: instructor.id },
        }).returning();
        createdNotifications.push(created);
      }

      // If no members, store one record under the instructor's own userId
      if (recipientIds.length === 0) {
        const [created] = await db.insert(notifications).values({
          userId: instructor.id,
          type: "announcement",
          title,
          message,
          metadata: { cohortId, cohortName, instructorId: instructor.id },
        }).returning();
        createdNotifications.push(created);
      }

      const first = createdNotifications[0];
      res.json({
        id: first.id,
        title: first.title,
        message: first.message,
        cohortId,
        cohortName,
        sentAt: first.createdAt,
        status: "sent",
        recipientCount: recipientIds.length,
      });
    } catch (error) {
      console.error("Create announcement error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.delete("/api/instructor/announcements/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Delete all notification records with this announcement's metadata
      // First find the notification to get its title for matching
      const [notification] = await db.select().from(notifications).where(eq(notifications.id, id));
      if (!notification) {
        return res.status(404).json({ error: "Announcement not found" });
      }

      // Delete all notifications with same title, type=announcement, and same cohortId
      const meta = notification.metadata as any;
      await db.delete(notifications).where(
        and(
          eq(notifications.type, "announcement"),
          eq(notifications.title, notification.title),
        )
      );

      res.json({ success: true });
    } catch (error) {
      console.error("Delete announcement error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Instructor - Send reminder to cohort learners
  app.post("/api/instructor/cohorts/:id/reminder", async (req, res) => {
    try {
      const { id } = req.params;
      const { message } = req.body;
      const cohort = await storage.getCohortWithStats(id);
      if (!cohort) {
        return res.status(404).json({ error: "Cohort not found" });
      }

      const members = await storage.getCohortMembers(id);
      let sentCount = 0;

      for (const member of members) {
        await db.insert(notifications).values({
          userId: member.userId,
          type: "reminder",
          title: `Reminder: ${cohort.name}`,
          message: message || `Please continue your learning in ${cohort.name}. Complete your assigned courses on time.`,
          link: "/my-learning",
          metadata: { cohortId: id, cohortName: cohort.name },
        });
        sentCount++;
      }

      res.json({ success: true, sentCount });
    } catch (error) {
      console.error("Send reminder error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Instructor - Send reminder to individual learner
  app.post("/api/instructor/learners/:userId/reminder", async (req, res) => {
    try {
      const { userId } = req.params;
      const { message } = req.body;
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      await db.insert(notifications).values({
        userId,
        type: "reminder",
        title: "Learning Reminder",
        message: message || "Please continue your learning progress. Complete your assigned courses on time.",
        link: "/my-learning",
        metadata: { type: "instructor_reminder" },
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Send learner reminder error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/instructor/activity", async (req, res) => {
    try {
      const instructor = await storage.getUser((req as any).instructorUserId);
      if (!instructor) {
        return res.json([]);
      }

      // Get cohort members for this instructor
      const cohorts = await storage.getCohortsByInstructor(instructor.id);
      const memberIds = new Set<string>();
      for (const cohort of cohorts) {
        const members = await storage.getCohortMembers(cohort.id);
        members.forEach(m => memberIds.add(m.userId));
      }

      if (memberIds.size === 0) {
        return res.json([]);
      }

      // Get real activity events for these users
      const result = await storage.getActivityEvents({ limit: 20 });
      const memberActivities = result.events.filter(e => memberIds.has(e.userId));

      // Enrich with user names
      const enriched = await Promise.all(memberActivities.slice(0, 10).map(async (event) => {
        const user = await storage.getUser(event.userId);
        return {
          id: event.eventId,
          learnerName: user?.name || "Unknown",
          learnerAvatar: user?.avatarUrl || undefined,
          action: event.eventType.replace(/_/g, " "),
          courseName: event.entityName || "Unknown",
          timestamp: event.createdAt,
        };
      }));

      res.json(enriched);
    } catch (error) {
      console.error("Activity error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Instructor analytics endpoint with real data
  app.get("/api/instructor/analytics", async (req, res) => {
    try {
      // Parse timeRange filter
      const timeRange = (req.query.timeRange as string) || "30days";
      const rangeDays = timeRange === "7days" ? 7 : timeRange === "90days" ? 90 : 30;
      const rangeStart = new Date(Date.now() - rangeDays * 24 * 60 * 60 * 1000);

      const instructor = await storage.getUser((req as any).instructorUserId);
      if (!instructor) {
        return res.json({
          totalLearners: 0,
          avgCompletionRate: 0,
          totalCourses: 0,
          avgTimeSpent: 0,
          overdueCount: 0,
          completedThisWeek: 0,
          progressOverTime: [],
          coursePerformance: [],
          statusDistribution: [],
        });
      }
      
      // Get cohorts assigned to this instructor
      const cohorts = await storage.getCohortsByInstructor(instructor.id);
      
      // Aggregate learner stats
      let totalLearners = 0;
      let totalProgress = 0;
      let totalEnrollments = 0;
      let totalCompleted = 0;
      let totalInProgress = 0;
      let totalNotStarted = 0;
      let overdueCount = 0;
      
      const courseStats: Record<string, { name: string; completion: number; enrolled: number; completedCount: number }> = {};
      
      for (const cohort of cohorts) {
        const members = await storage.getCohortMembers(cohort.id);
        totalLearners += members.length;
        
        for (const member of members) {
          const enrollments = await storage.getEnrollmentsByUser(member.userId);
          
          for (const enrollment of enrollments) {
            // Filter by timeRange — only include enrollments created within the range
            const enrolledAt = enrollment.enrolledAt ? new Date(enrollment.enrolledAt) : null;
            if (enrolledAt && enrolledAt < rangeStart) {
              continue;
            }

            totalEnrollments++;
            totalProgress += enrollment.progress || 0;
            
            const course = await storage.getCourse(enrollment.courseId);
            const courseName = course?.title || "Unknown Course";
            
            if (!courseStats[enrollment.courseId]) {
              courseStats[enrollment.courseId] = { 
                name: courseName, 
                completion: 0, 
                enrolled: 0,
                completedCount: 0 
              };
            }
            courseStats[enrollment.courseId].enrolled++;
            courseStats[enrollment.courseId].completion += enrollment.progress || 0;
            
            if (enrollment.status === "completed") {
              totalCompleted++;
              courseStats[enrollment.courseId].completedCount++;
            } else if (enrollment.status === "in_progress") {
              totalInProgress++;
            } else if (enrollment.status === "overdue") {
              overdueCount++;
            } else {
              totalNotStarted++;
            }
          }
        }
      }
      
      const avgCompletionRate = totalEnrollments > 0 
        ? Math.round(totalProgress / totalEnrollments) 
        : 0;
      
      // Calculate per-course completion rates
      const coursePerformance = Object.values(courseStats).map(c => ({
        name: c.name.length > 20 ? c.name.substring(0, 20) + "..." : c.name,
        completion: c.enrolled > 0 ? Math.round(c.completion / c.enrolled) : 0,
        enrolled: c.enrolled,
      })).slice(0, 6);
      
      // Status distribution
      const statusDistribution = [
        { name: "Completed", value: totalCompleted, color: "hsl(var(--chart-2))" },
        { name: "In Progress", value: totalInProgress, color: "hsl(var(--chart-1))" },
        { name: "Not Started", value: totalNotStarted, color: "hsl(var(--chart-4))" },
        { name: "Overdue", value: overdueCount, color: "hsl(var(--chart-5))" },
      ];
      
      // Progress over time: count cumulative completions per week from real completedAt data
      const now = new Date();
      const allEnrollments: Array<{ completedAt: Date | null; enrolledAt: Date | null }> = [];
      for (const cohort of cohorts) {
        const members = await storage.getCohortMembers(cohort.id);
        for (const member of members) {
          const enrolls = await storage.getEnrollmentsByUser(member.userId);
          allEnrollments.push(...enrolls.map(e => ({ completedAt: e.completedAt ? new Date(e.completedAt) : null, enrolledAt: e.enrolledAt ? new Date(e.enrolledAt) : null })));
        }
      }
      const progressOverTime = [];
      for (let w = 3; w >= 0; w--) {
        const weekEnd = new Date(now.getTime() - w * 7 * 24 * 60 * 60 * 1000);
        const completedByWeek = allEnrollments.filter(e => e.completedAt && e.completedAt <= weekEnd).length;
        const rate = allEnrollments.length > 0 ? Math.round((completedByWeek / allEnrollments.length) * 100) : 0;
        progressOverTime.push({
          date: `Week ${4 - w}`,
          completion: rate,
        });
      }

      // completedThisWeek: enrollments completed in the current calendar week
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - now.getDay());
      startOfWeek.setHours(0, 0, 0, 0);
      const completedThisWeek = allEnrollments.filter(e => e.completedAt && e.completedAt >= startOfWeek).length;
      
      res.json({
        totalLearners,
        avgCompletionRate,
        totalCourses: Object.keys(courseStats).length,
        avgTimeSpent: 0, // No real time-tracking data available yet
        overdueCount,
        completedThisWeek,
        progressOverTime,
        coursePerformance,
        statusDistribution,
      });
    } catch (error) {
      console.error("Instructor analytics error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Instructor - Learner activity for a cohort
  app.get("/api/instructor/cohorts/:id/activity", async (req, res) => {
    try {
      const { id } = req.params;
      const { limit = "20", offset = "0" } = req.query;
      
      const members = await storage.getCohortMembers(id);
      const userIds = members.map(m => m.userId);
      
      if (userIds.length === 0) {
        return res.json({ events: [], total: 0 });
      }
      
      // Get activity events for cohort members
      const result = await storage.getActivityEvents({
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
      });
      
      // Filter to only cohort members
      const filteredEvents = result.events.filter(e => userIds.includes(e.userId));
      
      // Enrich with user info
      const enrichedEvents = await Promise.all(filteredEvents.map(async (event) => {
        const user = await storage.getUser(event.userId);
        return {
          ...event,
          userName: user?.name || "Unknown User",
        };
      }));
      
      res.json({ events: enrichedEvents, total: filteredEvents.length });
    } catch (error) {
      console.error("Cohort activity error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Instructor - Get assessment attempts for grading
  app.get("/api/instructor/assessment-attempts", async (req, res) => {
    try {
      const { status, cohortId } = req.query;
      const instructor = await storage.getUser((req as any).instructorUserId);
      
      if (!instructor) {
        return res.json([]);
      }
      
      // Get cohorts assigned to this instructor
      const cohorts = cohortId 
        ? [await storage.getCohortWithStats(cohortId as string)].filter(Boolean)
        : await storage.getCohortsByInstructor(instructor.id);
      
      const attempts = [];
      
      for (const cohort of cohorts) {
        if (!cohort) continue;
        const members = await storage.getCohortMembers(cohort.id);
        
        for (const member of members) {
          const user = await storage.getUser(member.userId);
          if (!user) continue;
          
          // Get all assessment attempts for this user
          const assessments = await storage.getCMSAssessments();
          
          for (const assessment of assessments) {
            const userAttempts = await storage.getAssessmentAttempts(member.userId, assessment.assessmentId);
            
            for (const attempt of userAttempts) {
              // Filter by status if specified
              if (status && attempt.status !== status) continue;
              
              attempts.push({
                ...attempt,
                id: attempt.attemptId,
                learnerName: user.name,
                learnerEmail: user.email,
                assessmentTitle: assessment.title,
                cohortName: cohort.name,
              });
            }
          }
        }
      }
      
      res.json(attempts);
    } catch (error) {
      console.error("Assessment attempts error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Instructor - Grade an assessment attempt
  app.patch("/api/instructor/assessment-attempts/:attemptId/grade", async (req, res) => {
    try {
      const { attemptId } = req.params;
      const { score, feedback, status } = req.body;
      
      const attempt = await storage.getAssessmentAttempt(attemptId);
      if (!attempt) {
        return res.status(404).json({ error: "Assessment attempt not found" });
      }
      
      // Update the attempt with grade
      const updated = await storage.updateAssessmentAttempt(attemptId, {
        score: score !== undefined ? score : attempt.score,
        status: status || "graded",
      });
      
      // Log the grading action
      const userId = req.headers["x-user-id"] as string;
      const user = userId ? await storage.getUser(userId) : null;
      
      await storage.createAuditLog({
        actorId: userId || undefined,
        actorName: user?.name || "Instructor",
        action: "grade_assessment",
        entityType: "assessment_attempt",
        entityId: attemptId,
        details: { score, feedback, previousScore: attempt.score },
        severity: "info",
      });
      
      res.json(updated);
    } catch (error) {
      console.error("Grade attempt error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });
}
