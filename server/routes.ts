import type { Express } from "express";
import { createServer, type Server } from "http";
import bcrypt from "bcrypt";
import { storage } from "./storage";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Auth routes
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ error: "Username and password required" });
      }

      const user = await storage.getUserByUsername(username);
      
      if (!user) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const isValidPassword = await bcrypt.compare(password, user.passwordHash);
      if (!isValidPassword) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      await storage.updateUser(user.id, { lastLoginAt: new Date() });

      const { passwordHash: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Learner routes
  app.get("/api/learner/stats", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      if (!userId) {
        const users = await storage.getUsers();
        const learner = users.find(u => u.role === "learner");
        if (learner) {
          const stats = await storage.getLearnerStats(learner.id);
          return res.json(stats);
        }
      }
      const stats = await storage.getLearnerStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Stats error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/learner/courses", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      let targetUserId = userId;
      
      if (!targetUserId) {
        const users = await storage.getUsers();
        const learner = users.find(u => u.role === "learner");
        if (learner) targetUserId = learner.id;
      }
      
      if (!targetUserId) {
        return res.json([]);
      }
      
      const courses = await storage.getCoursesWithProgress(targetUserId);
      res.json(courses);
    } catch (error) {
      console.error("Courses error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/learner/last-accessed", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      let targetUserId = userId;
      
      if (!targetUserId) {
        const users = await storage.getUsers();
        const learner = users.find(u => u.role === "learner");
        if (learner) targetUserId = learner.id;
      }
      
      if (!targetUserId) {
        return res.json(null);
      }
      
      const courses = await storage.getCoursesWithProgress(targetUserId);
      const lastAccessed = courses
        .filter(c => c.lastAccessedAt && c.status !== "completed")
        .sort((a, b) => {
          const aDate = a.lastAccessedAt ? new Date(a.lastAccessedAt).getTime() : 0;
          const bDate = b.lastAccessedAt ? new Date(b.lastAccessedAt).getTime() : 0;
          return bDate - aDate;
        })[0];
      
      res.json(lastAccessed || null);
    } catch (error) {
      console.error("Last accessed error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/learner/history", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      let targetUserId = userId;
      
      if (!targetUserId) {
        const users = await storage.getUsers();
        const learner = users.find(u => u.role === "learner");
        if (learner) targetUserId = learner.id;
      }
      
      if (!targetUserId) {
        return res.json([]);
      }
      
      const courses = await storage.getCoursesWithProgress(targetUserId);
      res.json(courses.filter(c => c.status === "completed" || c.lastAccessedAt));
    } catch (error) {
      console.error("History error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Course routes
  app.get("/api/courses/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const userId = req.headers["x-user-id"] as string;
      let targetUserId = userId;
      
      if (!targetUserId) {
        const users = await storage.getUsers();
        const learner = users.find(u => u.role === "learner");
        if (learner) targetUserId = learner.id;
      }
      
      if (!targetUserId) {
        const course = await storage.getCourse(id);
        return res.json(course);
      }
      
      const course = await storage.getCourseWithProgress(id, targetUserId);
      if (!course) {
        return res.status(404).json({ error: "Course not found" });
      }
      res.json(course);
    } catch (error) {
      console.error("Course error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/catalog", async (req, res) => {
    try {
      const courses = await storage.getPublishedCourses();
      res.json(courses);
    } catch (error) {
      console.error("Catalog error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/enrollments", async (req, res) => {
    try {
      const { courseId } = req.body;
      let userId = req.headers["x-user-id"] as string;
      
      if (!userId) {
        const users = await storage.getUsers();
        const learner = users.find(u => u.role === "learner");
        if (learner) userId = learner.id;
      }
      
      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      if (!courseId) {
        return res.status(400).json({ error: "Course ID is required" });
      }

      const existingEnrollments = await storage.getEnrollmentsByUser(userId);
      if (existingEnrollments.some(e => e.courseId === courseId)) {
        return res.status(400).json({ error: "Already enrolled in this course" });
      }

      const dueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      const enrollment = await storage.createEnrollment({
        userId,
        courseId,
        enrolledAt: new Date(),
        dueDate: dueDate.toISOString().split('T')[0],
      });

      res.status(201).json(enrollment);
    } catch (error) {
      console.error("Enrollment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/enrollments/check/:courseId", async (req, res) => {
    try {
      const { courseId } = req.params;
      let userId = req.headers["x-user-id"] as string;
      
      if (!userId) {
        const users = await storage.getUsers();
        const learner = users.find(u => u.role === "learner");
        if (learner) userId = learner.id;
      }
      
      if (!userId) {
        return res.json({ enrolled: false });
      }

      const enrollments = await storage.getEnrollmentsByUser(userId);
      const isEnrolled = enrollments.some(e => e.courseId === courseId);
      res.json({ enrolled: isEnrolled });
    } catch (error) {
      console.error("Check enrollment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Lesson routes
  app.get("/api/lessons/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const lesson = await storage.getLesson(id);
      
      if (!lesson) {
        return res.status(404).json({ error: "Lesson not found" });
      }

      const modules = Array.from((await storage.getCourses()))
        .map(async (course) => {
          const courseModules = await storage.getModulesByCourse(course.id);
          return courseModules.map(m => ({ ...m, courseId: course.id, courseTitle: course.title }));
        });

      const allModules = (await Promise.all(modules)).flat();
      const module = allModules.find(m => m.id === lesson.moduleId);
      
      if (!module) {
        return res.json({ ...lesson, courseId: "", courseTitle: "", moduleTitle: "" });
      }

      const moduleLessons = await storage.getLessonsByModule(lesson.moduleId);
      const lessonIndex = moduleLessons.findIndex(l => l.id === id);
      
      const prevLessonId = lessonIndex > 0 ? moduleLessons[lessonIndex - 1].id : undefined;
      const nextLessonId = lessonIndex < moduleLessons.length - 1 ? moduleLessons[lessonIndex + 1].id : undefined;

      const userId = req.headers["x-user-id"] as string;
      let status: "not_started" | "in_progress" | "completed" = "not_started";
      
      if (userId) {
        const progress = await storage.getLessonProgress(userId, id);
        status = progress?.status as any || "not_started";
      } else {
        const users = await storage.getUsers();
        const learner = users.find(u => u.role === "learner");
        if (learner) {
          const progress = await storage.getLessonProgress(learner.id, id);
          status = progress?.status as any || "not_started";
        }
      }

      res.json({
        ...lesson,
        courseId: module.courseId,
        courseTitle: module.courseTitle,
        moduleTitle: module.title,
        prevLessonId,
        nextLessonId,
        status,
      });
    } catch (error) {
      console.error("Lesson error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/lessons/:id/complete", async (req, res) => {
    try {
      const { id } = req.params;
      let userId = req.headers["x-user-id"] as string;
      
      if (!userId) {
        const users = await storage.getUsers();
        const learner = users.find(u => u.role === "learner");
        if (learner) userId = learner.id;
      }
      
      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const progress = await storage.updateLessonProgress(userId, id, {
        status: "completed",
        completedAt: new Date(),
      });

      res.json(progress);
    } catch (error) {
      console.error("Complete lesson error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Instructor routes
  app.get("/api/instructor/stats", async (req, res) => {
    try {
      const users = await storage.getUsers();
      const instructor = users.find(u => u.role === "instructor");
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
      const users = await storage.getUsers();
      const instructor = users.find(u => u.role === "instructor");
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

  app.get("/api/instructor/activity", async (req, res) => {
    try {
      const activities = [
        {
          id: "1",
          learnerName: "Alex Johnson",
          action: "completed lesson",
          courseName: "Data Analysis with Pandas",
          timestamp: new Date(Date.now() - 3600000),
        },
        {
          id: "2",
          learnerName: "Jane Doe",
          action: "started course",
          courseName: "Project Management Fundamentals",
          timestamp: new Date(Date.now() - 7200000),
        },
        {
          id: "3",
          learnerName: "John Smith",
          action: "completed module",
          courseName: "Getting Started with Python",
          timestamp: new Date(Date.now() - 86400000),
        },
      ];
      res.json(activities);
    } catch (error) {
      console.error("Activity error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Admin routes
  app.get("/api/admin/stats", async (req, res) => {
    try {
      const stats = await storage.getAdminStats();
      res.json(stats);
    } catch (error) {
      console.error("Admin stats error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/admin/health", async (req, res) => {
    try {
      res.json({
        strapi: "healthy",
        email: "healthy",
        database: "healthy",
      });
    } catch (error) {
      console.error("Health check error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/admin/users", async (req, res) => {
    try {
      const users = await storage.getUsers();
      res.json(users.map(({ passwordHash, ...u }) => u));
    } catch (error) {
      console.error("Users error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/admin/users", async (req, res) => {
    try {
      const { name, email, username, password, role } = req.body;
      
      if (!name || !email || !username || !password) {
        return res.status(400).json({ error: "All fields required" });
      }

      const existing = await storage.getUserByUsername(username);
      if (existing) {
        return res.status(400).json({ error: "Username already exists" });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await storage.createUser({
        name,
        email,
        username,
        passwordHash: hashedPassword,
        role: role || "learner",
      });

      const { passwordHash: _, ...userWithoutPassword } = user;
      res.status(201).json(userWithoutPassword);
    } catch (error) {
      console.error("Create user error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/admin/users/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { name, email, role, isActive } = req.body;
      
      const user = await storage.updateUser(id, { name, email, role, isActive });
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const { passwordHash: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Update user error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/admin/users/:id/reset-password", async (req, res) => {
    try {
      const { id } = req.params;
      const { newPassword } = req.body;
      
      if (!newPassword || newPassword.length < 6) {
        return res.status(400).json({ error: "Password must be at least 6 characters" });
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      const user = await storage.updateUser(id, { passwordHash: hashedPassword });
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json({ message: "Password reset successfully" });
    } catch (error) {
      console.error("Reset password error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/admin/users/:id/deactivate", async (req, res) => {
    try {
      const { id } = req.params;
      
      const user = await storage.updateUser(id, { isActive: false });
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const { passwordHash: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Deactivate user error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/users/:id/profile", async (req, res) => {
    try {
      const { id } = req.params;
      const { name, email, username } = req.body;
      
      const user = await storage.updateUser(id, { name, email, username });
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const { passwordHash: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Update profile error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/users/:id/change-password", async (req, res) => {
    try {
      const { id } = req.params;
      const { currentPassword, newPassword } = req.body;
      
      const user = await storage.getUser(id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const isValidPassword = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!isValidPassword) {
        return res.status(400).json({ error: "Current password is incorrect" });
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await storage.updateUser(id, { passwordHash: hashedPassword });
      res.json({ message: "Password changed successfully" });
    } catch (error) {
      console.error("Change password error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/admin/cohorts", async (req, res) => {
    try {
      const cohorts = await storage.getCohortsWithStats();
      res.json(cohorts);
    } catch (error) {
      console.error("Cohorts error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/admin/cohorts", async (req, res) => {
    try {
      const { name, description } = req.body;
      
      if (!name) {
        return res.status(400).json({ error: "Name is required" });
      }

      const cohort = await storage.createCohort({ name, description });
      res.status(201).json(cohort);
    } catch (error) {
      console.error("Create cohort error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/admin/cohorts/:id", async (req, res) => {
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

  app.post("/api/admin/cohorts/:id/members", async (req, res) => {
    try {
      const { id } = req.params;
      const { userId } = req.body;
      
      if (!userId) {
        return res.status(400).json({ error: "User ID is required" });
      }

      const existingMembers = await storage.getCohortMembers(id);
      if (existingMembers.some(m => m.userId === userId)) {
        return res.status(400).json({ error: "User is already a member of this cohort" });
      }

      const member = await storage.addCohortMember({ cohortId: id, userId });
      res.status(201).json(member);
    } catch (error) {
      console.error("Add cohort member error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/admin/courses/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const course = await storage.getCourse(id);
      if (!course) {
        return res.status(404).json({ error: "Course not found" });
      }
      res.json(course);
    } catch (error) {
      console.error("Admin course detail error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/admin/courses/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      const course = await storage.updateCourse(id, updates);
      if (!course) {
        return res.status(404).json({ error: "Course not found" });
      }
      res.json(course);
    } catch (error) {
      console.error("Update course error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/admin/enrollments", async (req, res) => {
    try {
      const enrollments = await storage.getEnrollments();
      const enrichedEnrollments = [];
      
      for (const enrollment of enrollments) {
        const user = await storage.getUser(enrollment.userId);
        const course = await storage.getCourse(enrollment.courseId);
        enrichedEnrollments.push({
          ...enrollment,
          userName: user?.name,
          userEmail: user?.email,
          userAvatarUrl: user?.avatarUrl,
          courseTitle: course?.title,
          courseCategory: course?.category,
        });
      }
      
      res.json(enrichedEnrollments);
    } catch (error) {
      console.error("Admin enrollments error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/admin/enrollments", async (req, res) => {
    try {
      const { userId, courseId } = req.body;
      
      if (!userId || !courseId) {
        return res.status(400).json({ error: "User ID and Course ID are required" });
      }

      const existingEnrollments = await storage.getEnrollmentsByUser(userId);
      if (existingEnrollments.some(e => e.courseId === courseId)) {
        return res.status(400).json({ error: "User is already enrolled in this course" });
      }

      const dueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      const enrollment = await storage.createEnrollment({
        userId,
        courseId,
        enrolledAt: new Date(),
        dueDate: dueDate.toISOString().split('T')[0],
      });

      res.status(201).json(enrollment);
    } catch (error) {
      console.error("Create enrollment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/admin/courses", async (req, res) => {
    try {
      const courses = await storage.getCourses();
      res.json(courses);
    } catch (error) {
      console.error("Admin courses error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/admin/courses/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const course = await storage.updateCourse(id, req.body);
      if (!course) {
        return res.status(404).json({ error: "Course not found" });
      }
      res.json(course);
    } catch (error) {
      console.error("Update course error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  return httpServer;
}
