import { eq, and, desc, sql } from "drizzle-orm";
import { db } from "./db";
import {
  users,
  courses,
  modules,
  lessons,
  cohorts,
  cohortMembers,
  cohortInstructors,
  cohortCourses,
  enrollments,
  lessonProgress,
  moduleProgress,
  notifications,
  certificates,
  type User,
  type InsertUser,
  type Course,
  type InsertCourse,
  type Module,
  type InsertModule,
  type Lesson,
  type InsertLesson,
  type Cohort,
  type InsertCohort,
  type CohortMember,
  type InsertCohortMember,
  type Enrollment,
  type InsertEnrollment,
  type LessonProgress,
  type InsertLessonProgress,
  type Notification,
  type CourseWithProgress,
  type ModuleWithLessons,
  type LessonWithProgress,
  type CohortWithStats,
  type DashboardStats,
  type InstructorStats,
  type AdminStats,
  type ProgressStatus,
} from "@shared/schema";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getUsers(): Promise<User[]>;
  updateUser(id: string, data: Partial<User>): Promise<User | undefined>;

  getCourse(id: string): Promise<Course | undefined>;
  getCourses(): Promise<Course[]>;
  getPublishedCourses(): Promise<Course[]>;
  createCourse(course: InsertCourse): Promise<Course>;
  updateCourse(id: string, data: Partial<Course>): Promise<Course | undefined>;

  getModulesByCourse(courseId: string): Promise<Module[]>;
  createModule(module: InsertModule): Promise<Module>;

  getLesson(id: string): Promise<Lesson | undefined>;
  getLessonsByModule(moduleId: string): Promise<Lesson[]>;
  createLesson(lesson: InsertLesson): Promise<Lesson>;

  getCohort(id: string): Promise<Cohort | undefined>;
  getCohorts(): Promise<Cohort[]>;
  getCohortsByInstructor(instructorId: string): Promise<Cohort[]>;
  createCohort(cohort: InsertCohort): Promise<Cohort>;

  getCohortMembers(cohortId: string): Promise<CohortMember[]>;
  addCohortMember(member: InsertCohortMember): Promise<CohortMember>;

  getEnrollments(): Promise<Enrollment[]>;
  getEnrollmentsByUser(userId: string): Promise<Enrollment[]>;
  getEnrollmentsByCourse(courseId: string): Promise<Enrollment[]>;
  createEnrollment(enrollment: InsertEnrollment): Promise<Enrollment>;
  updateEnrollment(id: string, data: Partial<Enrollment>): Promise<Enrollment | undefined>;

  getLessonProgress(userId: string, lessonId: string): Promise<LessonProgress | undefined>;
  getLessonProgressByUser(userId: string): Promise<LessonProgress[]>;
  updateLessonProgress(userId: string, lessonId: string, data: Partial<LessonProgress>): Promise<LessonProgress>;

  getCourseWithProgress(courseId: string, userId: string): Promise<CourseWithProgress | undefined>;
  getCoursesWithProgress(userId: string): Promise<CourseWithProgress[]>;
  getCohortWithStats(cohortId: string): Promise<CohortWithStats | undefined>;
  getCohortsWithStats(): Promise<CohortWithStats[]>;
  getLearnerStats(userId: string): Promise<DashboardStats>;
  getInstructorStats(instructorId: string): Promise<InstructorStats>;
  getAdminStats(): Promise<AdminStats>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
    return result[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await db.insert(users).values(insertUser as any).returning();
    return result[0];
  }

  async getUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  async updateUser(id: string, data: Partial<User>): Promise<User | undefined> {
    const result = await db.update(users).set(data).where(eq(users.id, id)).returning();
    return result[0];
  }

  async getCourse(id: string): Promise<Course | undefined> {
    const result = await db.select().from(courses).where(eq(courses.id, id)).limit(1);
    return result[0];
  }

  async getCourses(): Promise<Course[]> {
    return await db.select().from(courses).orderBy(desc(courses.createdAt));
  }

  async getPublishedCourses(): Promise<Course[]> {
    return await db.select().from(courses).where(eq(courses.isPublished, true)).orderBy(desc(courses.createdAt));
  }

  async createCourse(course: InsertCourse): Promise<Course> {
    const result = await db.insert(courses).values(course as any).returning();
    return result[0];
  }

  async updateCourse(id: string, data: Partial<Course>): Promise<Course | undefined> {
    const result = await db.update(courses).set(data).where(eq(courses.id, id)).returning();
    return result[0];
  }

  async getModulesByCourse(courseId: string): Promise<Module[]> {
    return await db.select().from(modules).where(eq(modules.courseId, courseId)).orderBy(modules.orderIndex);
  }

  async createModule(module: InsertModule): Promise<Module> {
    const result = await db.insert(modules).values(module as any).returning();
    return result[0];
  }

  async getLesson(id: string): Promise<Lesson | undefined> {
    const result = await db.select().from(lessons).where(eq(lessons.id, id)).limit(1);
    return result[0];
  }

  async getLessonsByModule(moduleId: string): Promise<Lesson[]> {
    return await db.select().from(lessons).where(eq(lessons.moduleId, moduleId)).orderBy(lessons.orderIndex);
  }

  async createLesson(lesson: InsertLesson): Promise<Lesson> {
    const result = await db.insert(lessons).values(lesson as any).returning();
    return result[0];
  }

  async getCohort(id: string): Promise<Cohort | undefined> {
    const result = await db.select().from(cohorts).where(eq(cohorts.id, id)).limit(1);
    return result[0];
  }

  async getCohorts(): Promise<Cohort[]> {
    return await db.select().from(cohorts).orderBy(desc(cohorts.createdAt));
  }

  async getCohortsByInstructor(instructorId: string): Promise<Cohort[]> {
    const result = await db
      .select({ cohort: cohorts })
      .from(cohorts)
      .innerJoin(cohortInstructors, eq(cohorts.id, cohortInstructors.cohortId))
      .where(eq(cohortInstructors.instructorId, instructorId))
      .orderBy(desc(cohorts.createdAt));
    return result.map((r) => r.cohort);
  }

  async createCohort(cohort: InsertCohort): Promise<Cohort> {
    const result = await db.insert(cohorts).values(cohort as any).returning();
    return result[0];
  }

  async getCohortMembers(cohortId: string): Promise<CohortMember[]> {
    return await db.select().from(cohortMembers).where(eq(cohortMembers.cohortId, cohortId));
  }

  async addCohortMember(member: InsertCohortMember): Promise<CohortMember> {
    const result = await db.insert(cohortMembers).values(member as any).returning();
    return result[0];
  }

  async getEnrollments(): Promise<Enrollment[]> {
    return await db.select().from(enrollments).orderBy(desc(enrollments.enrolledAt));
  }

  async getEnrollmentsByUser(userId: string): Promise<Enrollment[]> {
    return await db.select().from(enrollments).where(eq(enrollments.userId, userId)).orderBy(desc(enrollments.enrolledAt));
  }

  async getEnrollmentsByCourse(courseId: string): Promise<Enrollment[]> {
    return await db.select().from(enrollments).where(eq(enrollments.courseId, courseId));
  }

  async createEnrollment(enrollment: InsertEnrollment): Promise<Enrollment> {
    const result = await db.insert(enrollments).values(enrollment as any).returning();
    return result[0];
  }

  async updateEnrollment(id: string, data: Partial<Enrollment>): Promise<Enrollment | undefined> {
    const result = await db.update(enrollments).set(data).where(eq(enrollments.id, id)).returning();
    return result[0];
  }

  async getLessonProgress(userId: string, lessonId: string): Promise<LessonProgress | undefined> {
    const result = await db
      .select()
      .from(lessonProgress)
      .where(and(eq(lessonProgress.userId, userId), eq(lessonProgress.lessonId, lessonId)))
      .limit(1);
    return result[0];
  }

  async getLessonProgressByUser(userId: string): Promise<LessonProgress[]> {
    return await db.select().from(lessonProgress).where(eq(lessonProgress.userId, userId));
  }

  async updateLessonProgress(userId: string, lessonId: string, data: Partial<LessonProgress>): Promise<LessonProgress> {
    const existing = await this.getLessonProgress(userId, lessonId);

    if (existing) {
      const result = await db
        .update(lessonProgress)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(lessonProgress.id, existing.id))
        .returning();
      return result[0];
    }

    // Get the lesson to find its module
    const lesson = await this.getLesson(lessonId);
    if (!lesson) {
      throw new Error("Lesson not found");
    }

    // Get or create module progress
    let modProgress = await db
      .select()
      .from(moduleProgress)
      .where(and(eq(moduleProgress.userId, userId), eq(moduleProgress.moduleId, lesson.moduleId)))
      .limit(1);

    let moduleProgressId: string;
    if (modProgress.length === 0) {
      // Get enrollment for this course
      const mod = await db.select().from(modules).where(eq(modules.id, lesson.moduleId)).limit(1);
      if (mod.length === 0) throw new Error("Module not found");
      
      const userEnrollments = await this.getEnrollmentsByUser(userId);
      const enrollment = userEnrollments.find(e => e.courseId === mod[0].courseId);
      if (!enrollment) throw new Error("User not enrolled in this course");

      const newModProgress = await db.insert(moduleProgress).values({
        userId,
        moduleId: lesson.moduleId,
        enrollmentId: enrollment.id,
        status: "in_progress",
        progress: 0,
        startedAt: new Date(),
      }).returning();
      moduleProgressId = newModProgress[0].id;
    } else {
      moduleProgressId = modProgress[0].id;
    }

    const newProgress: Partial<LessonProgress> = {
      userId,
      lessonId,
      moduleProgressId,
      status: data.status || "not_started",
      progress: data.progress || 0,
      timeSpentSeconds: data.timeSpentSeconds || 0,
      lastPositionSeconds: data.lastPositionSeconds || 0,
      startedAt: data.startedAt || null,
      completedAt: data.completedAt || null,
    };

    const result = await db.insert(lessonProgress).values(newProgress as any).returning();
    return result[0];
  }

  async getCourseWithProgress(courseId: string, userId: string): Promise<CourseWithProgress | undefined> {
    const course = await this.getCourse(courseId);
    if (!course) return undefined;

    const userEnrollments = await this.getEnrollmentsByUser(userId);
    const enrollment = userEnrollments.find((e) => e.courseId === courseId);

    const courseModules = await this.getModulesByCourse(courseId);
    const modulesWithLessons: ModuleWithLessons[] = [];

    for (const module of courseModules) {
      const moduleLessons = await this.getLessonsByModule(module.id);
      const lessonsWithProgress: LessonWithProgress[] = [];

      for (const lesson of moduleLessons) {
        const progress = await this.getLessonProgress(userId, lesson.id);
        lessonsWithProgress.push({
          ...lesson,
          status: (progress?.status as ProgressStatus) || "not_started",
          timeSpent: progress?.timeSpentSeconds ?? 0,
          sequence: lesson.orderIndex ?? undefined,
          duration: lesson.durationMinutes ?? undefined,
        });
      }

      const completedLessons = lessonsWithProgress.filter((l) => l.status === "completed").length;
      const moduleProgressValue = moduleLessons.length > 0 ? Math.round((completedLessons / moduleLessons.length) * 100) : 0;

      modulesWithLessons.push({
        ...module,
        lessons: lessonsWithProgress,
        progress: moduleProgressValue,
        sequence: module.orderIndex ?? undefined,
      });
    }

    return {
      ...course,
      progress: enrollment?.progress ?? 0,
      status: (enrollment?.status as ProgressStatus) || "not_started",
      lastAccessedAt: enrollment?.lastAccessedAt,
      dueDate: enrollment?.dueDate,
      modules: modulesWithLessons,
      level: course.difficultyLevel,
      isEnabled: course.isPublished ?? undefined,
      duration: course.durationMinutes ?? undefined,
    };
  }

  async getCoursesWithProgress(userId: string): Promise<CourseWithProgress[]> {
    const userEnrollments = await this.getEnrollmentsByUser(userId);
    const coursesWithProgress: CourseWithProgress[] = [];

    for (const enrollment of userEnrollments) {
      const course = await this.getCourse(enrollment.courseId);
      if (course) {
        coursesWithProgress.push({
          ...course,
          progress: enrollment.progress ?? 0,
          status: (enrollment.status as ProgressStatus) || "not_started",
          lastAccessedAt: enrollment.lastAccessedAt,
          dueDate: enrollment.dueDate,
          level: course.difficultyLevel,
          isEnabled: course.isPublished ?? undefined,
          duration: course.durationMinutes ?? undefined,
        });
      }
    }

    return coursesWithProgress;
  }

  async getCohortWithStats(cohortId: string): Promise<CohortWithStats | undefined> {
    const cohort = await this.getCohort(cohortId);
    if (!cohort) return undefined;

    const members = await this.getCohortMembers(cohortId);

    const instructorResult = await db
      .select({ instructor: users })
      .from(cohortInstructors)
      .innerJoin(users, eq(cohortInstructors.instructorId, users.id))
      .where(and(eq(cohortInstructors.cohortId, cohortId), eq(cohortInstructors.isPrimary, true)))
      .limit(1);

    const cohortCoursesResult = await db.select().from(cohortCourses).where(eq(cohortCourses.cohortId, cohortId));

    const cohortEnrollments = await db.select().from(enrollments).where(eq(enrollments.cohortId, cohortId));

    const completedEnrollments = cohortEnrollments.filter((e) => e.status === "completed").length;
    const completionRate = cohortEnrollments.length > 0 ? Math.round((completedEnrollments / cohortEnrollments.length) * 100) : 0;

    return {
      ...cohort,
      learnerCount: members.length,
      courseCount: cohortCoursesResult.length,
      completionRate,
      instructor: instructorResult[0]?.instructor,
      instructorId: instructorResult[0]?.instructor?.id || null,
      memberCount: members.length,
    };
  }

  async getCohortsWithStats(): Promise<CohortWithStats[]> {
    const allCohorts = await this.getCohorts();
    const cohortsWithStats: CohortWithStats[] = [];

    for (const cohort of allCohorts) {
      const stats = await this.getCohortWithStats(cohort.id);
      if (stats) {
        cohortsWithStats.push(stats);
      }
    }

    return cohortsWithStats;
  }

  async getLearnerStats(userId: string): Promise<DashboardStats> {
    const userEnrollments = await this.getEnrollmentsByUser(userId);

    return {
      totalCourses: userEnrollments.length,
      inProgress: userEnrollments.filter((e) => e.status === "in_progress").length,
      completed: userEnrollments.filter((e) => e.status === "completed").length,
      overdue: userEnrollments.filter((e) => e.status === "overdue").length,
    };
  }

  async getInstructorStats(instructorId: string): Promise<InstructorStats> {
    const instructorCohorts = await this.getCohortsByInstructor(instructorId);
    const cohortIds = instructorCohorts.map((c) => c.id);

    let totalLearners = 0;
    let totalEnrollments = 0;
    let completedEnrollments = 0;
    let overdueEnrollments = 0;

    for (const cohortId of cohortIds) {
      const members = await this.getCohortMembers(cohortId);
      totalLearners += members.length;

      const cohortEnrollments = await db.select().from(enrollments).where(eq(enrollments.cohortId, cohortId));
      totalEnrollments += cohortEnrollments.length;
      completedEnrollments += cohortEnrollments.filter((e) => e.status === "completed").length;
      overdueEnrollments += cohortEnrollments.filter((e) => e.status === "overdue").length;
    }

    return {
      activeLearners: totalLearners,
      completionRate: totalEnrollments > 0 ? Math.round((completedEnrollments / totalEnrollments) * 100) : 0,
      overdueCount: overdueEnrollments,
      totalCohorts: instructorCohorts.length,
    };
  }

  async getAdminStats(): Promise<AdminStats> {
    const allUsers = await this.getUsers();
    const allEnrollments = await this.getEnrollments();

    const activeUsers = allUsers.filter((u) => u.isActive).length;
    const completedEnrollments = allEnrollments.filter((e) => e.status === "completed").length;
    const overdueEnrollments = allEnrollments.filter((e) => e.status === "overdue").length;

    return {
      totalUsers: allUsers.length,
      activeUsers,
      totalEnrollments: allEnrollments.length,
      completionRate: allEnrollments.length > 0 ? Math.round((completedEnrollments / allEnrollments.length) * 100) : 0,
      overdueCount: overdueEnrollments,
    };
  }
}

export const storage = new DatabaseStorage();
