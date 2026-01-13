import { sql } from "drizzle-orm";
import { pgTable, pgSchema, text, varchar, integer, boolean, timestamp, uuid, date, jsonb, bigint, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Use learnhub schema to match the external database
export const learnhubSchema = pgSchema("learnhub");

export type UserRole = "learner" | "instructor" | "admin";
export type ProgressStatus = "not_started" | "in_progress" | "completed" | "overdue";
export type EnrollmentStatus = "not_started" | "in_progress" | "completed" | "overdue" | "suspended";
export type NotificationType = "enrollment" | "deadline" | "completion" | "announcement" | "reminder" | "achievement";
export type CertificateStatus = "pending" | "issued" | "revoked";
export type EnrollmentMode = "self_paced" | "instructor_led" | "cohort_based";

export const users = learnhubSchema.table("users", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  username: varchar("username", { length: 100 }).notNull().unique(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  role: text("role").notNull().$type<UserRole>().default("learner"),
  avatarUrl: text("avatar_url"),
  department: varchar("department", { length: 100 }),
  jobTitle: varchar("job_title", { length: 100 }),
  isActive: boolean("is_active").default(true),
  emailVerified: boolean("email_verified").default(false),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  email: true,
  passwordHash: true,
  name: true,
  role: true,
  avatarUrl: true,
  department: true,
  jobTitle: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const userSessions = learnhubSchema.table("user_sessions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  sessionToken: varchar("session_token", { length: 255 }).notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const courses = learnhubSchema.table("courses", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  strapiId: bigint("strapi_id", { mode: "number" }).notNull().unique(),
  title: varchar("title", { length: 500 }).notNull(),
  description: text("description"),
  category: varchar("category", { length: 100 }),
  thumbnailUrl: text("thumbnail_url"),
  durationMinutes: integer("duration_minutes").default(0),
  difficultyLevel: varchar("difficulty_level", { length: 50 }),
  enrollmentMode: text("enrollment_mode").$type<EnrollmentMode>().default("self_paced"),
  isPublished: boolean("is_published").default(false),
  isFeatured: boolean("is_featured").default(false),
  instructorId: uuid("instructor_id"),
  tags: text("tags").array(),
  learningObjectives: text("learning_objectives").array(),
  targetAudience: text("target_audience"),
  estimatedCompletionHours: integer("estimated_completion_hours"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertCourseSchema = createInsertSchema(courses).omit({ id: true });
export type InsertCourse = z.infer<typeof insertCourseSchema>;
export type Course = typeof courses.$inferSelect;

export const modules = learnhubSchema.table("modules", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  strapiId: bigint("strapi_id", { mode: "number" }).notNull().unique(),
  courseId: uuid("course_id").notNull().references(() => courses.id),
  title: varchar("title", { length: 500 }).notNull(),
  description: text("description"),
  orderIndex: integer("order_index").default(0),
  durationMinutes: integer("duration_minutes").default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertModuleSchema = createInsertSchema(modules).omit({ id: true });
export type InsertModule = z.infer<typeof insertModuleSchema>;
export type Module = typeof modules.$inferSelect;

export const lessons = learnhubSchema.table("lessons", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  strapiId: bigint("strapi_id", { mode: "number" }).notNull().unique(),
  moduleId: uuid("module_id").notNull().references(() => modules.id),
  title: varchar("title", { length: 500 }).notNull(),
  description: text("description"),
  contentType: varchar("content_type", { length: 50 }).default("video"),
  durationMinutes: integer("duration_minutes").default(0),
  orderIndex: integer("order_index").default(0),
  isMandatory: boolean("is_mandatory").default(true),
  videoUrl: text("video_url"),
  thumbnailUrl: text("thumbnail_url"),
  transcript: text("transcript"),
  resources: jsonb("resources").default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertLessonSchema = createInsertSchema(lessons).omit({ id: true });
export type InsertLesson = z.infer<typeof insertLessonSchema>;
export type Lesson = typeof lessons.$inferSelect;

export const coursePrerequisites = learnhubSchema.table("course_prerequisites", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  courseId: uuid("course_id").notNull().references(() => courses.id),
  prerequisiteCourseId: uuid("prerequisite_course_id").notNull().references(() => courses.id),
  isMandatory: boolean("is_mandatory").default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const cohorts = learnhubSchema.table("cohorts", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  startDate: date("start_date"),
  endDate: date("end_date"),
  maxCapacity: integer("max_capacity"),
  isActive: boolean("is_active").default(true),
  timezone: varchar("timezone", { length: 50 }).default("UTC"),
  meetingLink: text("meeting_link"),
  welcomeMessage: text("welcome_message"),
  createdBy: uuid("created_by").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertCohortSchema = createInsertSchema(cohorts).omit({ id: true });
export type InsertCohort = z.infer<typeof insertCohortSchema>;
export type Cohort = typeof cohorts.$inferSelect;

export const cohortMembers = learnhubSchema.table("cohort_members", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  cohortId: uuid("cohort_id").notNull().references(() => cohorts.id),
  userId: uuid("user_id").notNull().references(() => users.id),
  joinedAt: timestamp("joined_at", { withTimezone: true }).defaultNow(),
});

export const insertCohortMemberSchema = createInsertSchema(cohortMembers).omit({ id: true });
export type InsertCohortMember = z.infer<typeof insertCohortMemberSchema>;
export type CohortMember = typeof cohortMembers.$inferSelect;

export const cohortInstructors = learnhubSchema.table("cohort_instructors", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  cohortId: uuid("cohort_id").notNull().references(() => cohorts.id),
  instructorId: uuid("instructor_id").notNull().references(() => users.id),
  isPrimary: boolean("is_primary").default(false),
  assignedAt: timestamp("assigned_at", { withTimezone: true }).defaultNow(),
});

export const cohortCourses = learnhubSchema.table("cohort_courses", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  cohortId: uuid("cohort_id").notNull().references(() => cohorts.id),
  courseId: uuid("course_id").notNull().references(() => courses.id),
  dueDate: date("due_date"),
  isMandatory: boolean("is_mandatory").default(true),
  assignedAt: timestamp("assigned_at", { withTimezone: true }).defaultNow(),
});

export const enrollments = learnhubSchema.table("enrollments", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  courseId: uuid("course_id").notNull().references(() => courses.id),
  cohortId: uuid("cohort_id").references(() => cohorts.id),
  status: text("status").notNull().$type<EnrollmentStatus>().default("not_started"),
  progress: integer("progress").default(0),
  enrolledAt: timestamp("enrolled_at", { withTimezone: true }).defaultNow(),
  startedAt: timestamp("started_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  dueDate: date("due_date"),
  lastAccessedAt: timestamp("last_accessed_at", { withTimezone: true }),
  score: integer("score"),
  grade: varchar("grade", { length: 10 }),
  feedback: text("feedback"),
  instructorNotes: text("instructor_notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertEnrollmentSchema = createInsertSchema(enrollments).omit({ id: true });
export type InsertEnrollment = z.infer<typeof insertEnrollmentSchema>;
export type Enrollment = typeof enrollments.$inferSelect;

export const moduleProgress = learnhubSchema.table("module_progress", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  moduleId: uuid("module_id").notNull().references(() => modules.id),
  enrollmentId: uuid("enrollment_id").notNull().references(() => enrollments.id),
  status: text("status").$type<ProgressStatus>().default("not_started"),
  progress: integer("progress").default(0),
  startedAt: timestamp("started_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const lessonProgress = learnhubSchema.table("lesson_progress", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  lessonId: uuid("lesson_id").notNull().references(() => lessons.id),
  moduleProgressId: uuid("module_progress_id").references(() => moduleProgress.id),
  status: text("status").$type<ProgressStatus>().default("not_started"),
  progress: integer("progress").default(0),
  timeSpentSeconds: integer("time_spent_seconds").default(0),
  startedAt: timestamp("started_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  lastPositionSeconds: integer("last_position_seconds").default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertLessonProgressSchema = createInsertSchema(lessonProgress).omit({ id: true });
export type InsertLessonProgress = z.infer<typeof insertLessonProgressSchema>;
export type LessonProgress = typeof lessonProgress.$inferSelect;

export const certificates = learnhubSchema.table("certificates", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  courseId: uuid("course_id").notNull().references(() => courses.id),
  enrollmentId: uuid("enrollment_id").notNull().references(() => enrollments.id),
  certificateNumber: varchar("certificate_number", { length: 100 }).notNull().unique(),
  status: text("status").$type<CertificateStatus>().default("issued"),
  issuedAt: timestamp("issued_at", { withTimezone: true }).defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  revocationReason: text("revocation_reason"),
  metadata: jsonb("metadata").default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const achievements = learnhubSchema.table("achievements", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  iconUrl: text("icon_url"),
  criteria: jsonb("criteria").default({}),
  points: integer("points").default(0),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const userAchievements = learnhubSchema.table("user_achievements", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  achievementId: uuid("achievement_id").notNull().references(() => achievements.id),
  earnedAt: timestamp("earned_at", { withTimezone: true }).defaultNow(),
  metadata: jsonb("metadata").default({}),
});

export const notifications = learnhubSchema.table("notifications", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  type: text("type").notNull().$type<NotificationType>(),
  title: varchar("title", { length: 255 }).notNull(),
  message: text("message").notNull(),
  link: text("link"),
  isRead: boolean("is_read").default(false),
  readAt: timestamp("read_at", { withTimezone: true }),
  metadata: jsonb("metadata").default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({ id: true });
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notifications.$inferSelect;

export const auditLog = learnhubSchema.table("audit_log", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => users.id),
  action: varchar("action", { length: 100 }).notNull(),
  entityType: varchar("entity_type", { length: 100 }).notNull(),
  entityId: uuid("entity_id"),
  oldValues: jsonb("old_values"),
  newValues: jsonb("new_values"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const strapiSyncLog = learnhubSchema.table("strapi_sync_log", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  entityType: varchar("entity_type", { length: 100 }).notNull(),
  strapiId: bigint("strapi_id", { mode: "number" }).notNull(),
  localId: uuid("local_id").notNull(),
  syncAction: varchar("sync_action", { length: 50 }).notNull(),
  syncStatus: varchar("sync_status", { length: 50 }).default("success"),
  errorMessage: text("error_message"),
  syncedAt: timestamp("synced_at", { withTimezone: true }).defaultNow(),
});

export interface CourseWithProgress extends Course {
  progress: number;
  status: ProgressStatus;
  lastAccessedAt?: Date | null;
  dueDate?: string | null;
  modules?: ModuleWithLessons[];
  level?: string | null;
  isEnabled?: boolean;
  duration?: number | null;
}

export interface ModuleWithLessons extends Module {
  lessons: LessonWithProgress[];
  progress: number;
  sequence?: number;
}

export interface LessonWithProgress extends Lesson {
  status: ProgressStatus;
  timeSpent: number;
  sequence?: number;
  content?: string | null;
  duration?: number | null;
}

export interface UserWithStats extends User {
  enrolledCourses: number;
  completedCourses: number;
  inProgressCourses: number;
  password?: string;
  lastLogin?: Date | null;
}

export interface CohortWithStats extends Cohort {
  learnerCount: number;
  courseCount: number;
  completionRate: number;
  instructor?: User;
  instructorId?: string | null;
  memberCount?: number;
}

export interface DashboardStats {
  totalCourses: number;
  inProgress: number;
  completed: number;
  overdue: number;
}

export interface InstructorStats {
  activeLearners: number;
  completionRate: number;
  overdueCount: number;
  totalCohorts: number;
}

export interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  totalEnrollments: number;
  completionRate: number;
  overdueCount: number;
}
