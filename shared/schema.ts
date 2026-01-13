import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// User roles
export type UserRole = "learner" | "instructor" | "admin";

// Progress statuses
export type ProgressStatus = "not_started" | "in_progress" | "completed" | "overdue";

// Users table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  email: text("email").notNull(),
  name: text("name").notNull(),
  role: text("role").notNull().$type<UserRole>().default("learner"),
  avatarUrl: text("avatar_url"),
  lastLogin: timestamp("last_login"),
  isActive: boolean("is_active").default(true),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  email: true,
  name: true,
  role: true,
  avatarUrl: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Courses (Units in LMS terminology)
export const courses = pgTable("courses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  thumbnailUrl: text("thumbnail_url"),
  duration: integer("duration"), // in minutes
  category: text("category"),
  level: text("level"), // beginner, intermediate, advanced
  isEnabled: boolean("is_enabled").default(true),
  enrollmentMode: text("enrollment_mode").default("mandatory"), // mandatory, self-enroll, request
  completionRules: text("completion_rules"), // JSON string
  prerequisites: text("prerequisites").array(),
});

export const insertCourseSchema = createInsertSchema(courses).omit({ id: true });
export type InsertCourse = z.infer<typeof insertCourseSchema>;
export type Course = typeof courses.$inferSelect;

// Modules within courses
export const modules = pgTable("modules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  courseId: varchar("course_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  sequence: integer("sequence").notNull(),
  duration: integer("duration"), // in minutes
});

export const insertModuleSchema = createInsertSchema(modules).omit({ id: true });
export type InsertModule = z.infer<typeof insertModuleSchema>;
export type Module = typeof modules.$inferSelect;

// Lessons within modules
export const lessons = pgTable("lessons", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  moduleId: varchar("module_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  sequence: integer("sequence").notNull(),
  duration: integer("duration"), // in minutes
  contentType: text("content_type").notNull(), // video, text, document, quiz
  content: text("content"), // Rich content or JSON for blocks
});

export const insertLessonSchema = createInsertSchema(lessons).omit({ id: true });
export type InsertLesson = z.infer<typeof insertLessonSchema>;
export type Lesson = typeof lessons.$inferSelect;

// Cohorts / Groups
export const cohorts = pgTable("cohorts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  instructorId: varchar("instructor_id"),
  memberCount: integer("member_count").default(0),
});

export const insertCohortSchema = createInsertSchema(cohorts).omit({ id: true });
export type InsertCohort = z.infer<typeof insertCohortSchema>;
export type Cohort = typeof cohorts.$inferSelect;

// Cohort Members
export const cohortMembers = pgTable("cohort_members", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  cohortId: varchar("cohort_id").notNull(),
  userId: varchar("user_id").notNull(),
});

export const insertCohortMemberSchema = createInsertSchema(cohortMembers).omit({ id: true });
export type InsertCohortMember = z.infer<typeof insertCohortMemberSchema>;
export type CohortMember = typeof cohortMembers.$inferSelect;

// Enrollments
export const enrollments = pgTable("enrollments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  courseId: varchar("course_id").notNull(),
  cohortId: varchar("cohort_id"),
  status: text("status").notNull().$type<ProgressStatus>().default("not_started"),
  progress: integer("progress").default(0), // percentage 0-100
  dueDate: timestamp("due_date"),
  enrolledAt: timestamp("enrolled_at").defaultNow(),
  lastAccessedAt: timestamp("last_accessed_at"),
  completedAt: timestamp("completed_at"),
});

export const insertEnrollmentSchema = createInsertSchema(enrollments).omit({ id: true });
export type InsertEnrollment = z.infer<typeof insertEnrollmentSchema>;
export type Enrollment = typeof enrollments.$inferSelect;

// Lesson Progress
export const lessonProgress = pgTable("lesson_progress", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  lessonId: varchar("lesson_id").notNull(),
  status: text("status").notNull().$type<ProgressStatus>().default("not_started"),
  timeSpent: integer("time_spent").default(0), // in seconds
  lastPosition: integer("last_position").default(0), // for video/document
  completedAt: timestamp("completed_at"),
});

export const insertLessonProgressSchema = createInsertSchema(lessonProgress).omit({ id: true });
export type InsertLessonProgress = z.infer<typeof insertLessonProgressSchema>;
export type LessonProgress = typeof lessonProgress.$inferSelect;

// Notifications
export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  type: text("type").notNull(), // info, warning, success, error
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({ id: true });
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notifications.$inferSelect;

// Announcements
export const announcements = pgTable("announcements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  authorId: varchar("author_id").notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  targetType: text("target_type").notNull(), // cohort, course, all
  targetId: varchar("target_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertAnnouncementSchema = createInsertSchema(announcements).omit({ id: true });
export type InsertAnnouncement = z.infer<typeof insertAnnouncementSchema>;
export type Announcement = typeof announcements.$inferSelect;

// Extended types for frontend use
export interface CourseWithProgress extends Course {
  progress: number;
  status: ProgressStatus;
  lastAccessedAt?: Date | null;
  dueDate?: Date | null;
  modules?: ModuleWithLessons[];
}

export interface ModuleWithLessons extends Module {
  lessons: LessonWithProgress[];
  progress: number;
}

export interface LessonWithProgress extends Lesson {
  status: ProgressStatus;
  timeSpent: number;
}

export interface UserWithStats extends User {
  enrolledCourses: number;
  completedCourses: number;
  inProgressCourses: number;
}

export interface CohortWithStats extends Cohort {
  learnerCount: number;
  courseCount: number;
  completionRate: number;
  instructor?: User;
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
