import { sql } from "drizzle-orm";
import { pgSchema, text, varchar, integer, boolean, timestamp, uuid, date, jsonb, bigint, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Use learnhub schema to match the external database
export const learnhubSchema = pgSchema("learnhub");

export type UserRole = "learner" | "instructor" | "admin";
export type ProgressStatus = "not_started" | "in_progress" | "completed" | "overdue";
export type EnrollmentStatus = "not_started" | "in_progress" | "completed" | "overdue" | "suspended";
export type NotificationType = "enrollment" | "deadline" | "completion" | "announcement" | "reminder" | "achievement" | "new_content";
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

// Platform settings (key-value store for admin-configurable settings)
export const platformSettings = learnhubSchema.table("platform_settings", {
  key: varchar("key", { length: 100 }).primaryKey(),
  value: text("value").notNull(),
  updatedBy: uuid("updated_by"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
export type PlatformSetting = typeof platformSettings.$inferSelect;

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

// ============================================================================
// CMS SCHEMA - Reuse-first content management system
// ============================================================================

// CMS Types
export type CMSStatus = "draft" | "in_review" | "published" | "archived";
export type TenantStatus = "active" | "suspended";
export type UnitType = "reading" | "video" | "interactive" | "lab" | "quiz" | "assignment" | "scorm";
export type DifficultyLevel = "beginner" | "intermediate" | "advanced";
export type BlockType = "rich_text" | "text" | "video" | "file" | "callout" | "code" | "external_link" | "image" | "document" | "quiz" | "embed" | "audio" | "accordion" | "tabs" | "scorm";
export type UnlockRule = "none" | "after_prev_complete" | "date_based" | "prereq_based";
export type CompletionRule = "view_only" | "mark_complete" | "assessment_required" | "pass_required";
export type AssessmentType = "quiz" | "exam" | "survey" | "diagnostic";
export type QuestionType = "single_choice" | "multi_choice" | "true_false" | "short_answer" | "fill_blank" | "matching";
export type QuestionDifficulty = "easy" | "medium" | "hard";
export type ShowResultsMode = "immediate" | "after_submit" | "after_review";
export type AssessmentMode = "practice" | "required";
export type RuleType = "product_complete" | "path_complete" | "assessment_pass" | "unit_complete";
export type AssetKind = "image" | "video" | "file";

// Badge Credentialing Types
export type BadgeCategory = "domain_mastery" | "regulatory" | "advisory" | "wealthtech" | "architecture" | "operations" | "analytics" | "security" | "learning_path" | "legendary";
export type BadgeTier = "bronze" | "silver" | "gold" | "platinum";
export type BadgeShape = "seal" | "shield" | "hexagon" | "column" | "ribbon" | "circle";
export type BadgeSource = "manual" | "ai" | "import";

// 1) CMS Tenants
export const cmsTenants = learnhubSchema.table("cms_tenants", {
  tenantId: uuid("tenant_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantKey: varchar("tenant_key", { length: 100 }).notNull().unique(),
  name: text("name").notNull(),
  status: text("status").$type<TenantStatus>().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertCMSTenantSchema = createInsertSchema(cmsTenants).omit({ tenantId: true });
export type InsertCMSTenant = z.infer<typeof insertCMSTenantSchema>;
export type CMSTenant = typeof cmsTenants.$inferSelect;

// 8) CMS Assets - Media library for uploaded files
export type AssetCategory = "image" | "video" | "document" | "audio" | "scorm" | "other";

export const cmsAssets = learnhubSchema.table("cms_assets", {
  assetId: uuid("asset_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  name: varchar("name", { length: 255 }),
  originalFilename: varchar("original_filename", { length: 500 }),
  fileName: text("file_name"),
  fileType: text("file_type"),
  category: text("category").$type<AssetCategory>().default("other"),
  url: text("storage_url").notNull(),
  sizeBytes: bigint("file_size_bytes", { mode: "number" }),
  objectPath: text("object_path"),
  altText: text("alt_text"),
  caption: text("caption"),
  thumbnailUrl: text("thumbnail_url"),
  metadata: jsonb("metadata").default({}),
  uploadedBy: uuid("uploaded_by").references(() => users.id),
  folderId: uuid("folder_id"),
  tags: text("tags").array(),
  isPublic: boolean("is_public").default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertCMSAssetSchema = createInsertSchema(cmsAssets).omit({ assetId: true });
export type InsertCMSAsset = z.infer<typeof insertCMSAssetSchema>;
export type CMSAsset = typeof cmsAssets.$inferSelect;

// 2) CMS Products - standalone, no FK to modules
// Products are associated with a Business Unit for access control
export const cmsProducts = learnhubSchema.table("cms_products", {
  productId: uuid("product_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  businessUnitId: uuid("business_unit_id"), // FK added after businessUnits table definition
  productKey: varchar("product_key", { length: 255 }).notNull().unique(),
  title: text("title").notNull(),
  shortDescription: text("short_description"),
  longDescription: text("long_description"),
  learningObjectives: jsonb("learning_objectives").default([]),
  difficulty: text("difficulty").$type<DifficultyLevel>(),
  estimatedDurationMins: integer("estimated_duration_mins"),
  complianceCategory: text("compliance_category"),
  validityDays: integer("validity_days"),
  thumbnailAssetId: uuid("thumbnail_asset_id").references(() => cmsAssets.assetId),
  tags: jsonb("tags").default([]),
  status: text("status").$type<CMSStatus>().default("draft"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  versionNo: integer("version_no").default(1),
  createdBy: uuid("created_by").references(() => users.id),
  updatedBy: uuid("updated_by").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertCMSProductSchema = createInsertSchema(cmsProducts).omit({ productId: true });
export type InsertCMSProduct = z.infer<typeof insertCMSProductSchema>;
export type CMSProduct = typeof cmsProducts.$inferSelect;

// 3) CMS Modules - standalone, NO product_id (reuse via link table)
export const cmsModules = learnhubSchema.table("cms_modules", {
  moduleId: uuid("module_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  moduleKey: varchar("module_key", { length: 255 }).notNull().unique(),
  title: text("title").notNull(),
  shortDescription: text("short_description"),
  longDescription: text("long_description"),
  estimatedDurationMins: integer("estimated_duration_mins"),
  status: text("status").$type<CMSStatus>().default("draft"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  versionNo: integer("version_no").default(1),
  createdBy: uuid("created_by").references(() => users.id),
  updatedBy: uuid("updated_by").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertCMSModuleSchema = createInsertSchema(cmsModules).omit({ moduleId: true });
export type InsertCMSModule = z.infer<typeof insertCMSModuleSchema>;
export type CMSModule = typeof cmsModules.$inferSelect;

// 4) CMS Learning Units - standalone, NO module_id (reuse via link table)
export const cmsLearningUnits = learnhubSchema.table("cms_learning_units", {
  unitId: uuid("unit_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  contentKey: varchar("content_key", { length: 255 }).notNull().unique(),
  title: text("title").notNull(),
  summary: text("summary"),
  unitType: text("unit_type").$type<UnitType>().default("reading"),
  difficulty: text("difficulty").$type<DifficultyLevel>(),
  estimatedDurationMins: integer("estimated_duration_mins"),
  prerequisites: jsonb("prerequisites").default([]),
  resources: jsonb("resources").default([]),
  status: text("status").$type<CMSStatus>().default("draft"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  versionNo: integer("version_no").default(1),
  createdBy: uuid("created_by").references(() => users.id),
  updatedBy: uuid("updated_by").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertCMSLearningUnitSchema = createInsertSchema(cmsLearningUnits).omit({ unitId: true });
export type InsertCMSLearningUnit = z.infer<typeof insertCMSLearningUnitSchema>;
export type CMSLearningUnit = typeof cmsLearningUnits.$inferSelect;

// 5) CMS Product Modules - LINK TABLE with composite key for reuse
export const cmsProductModules = learnhubSchema.table("cms_product_modules", {
  productId: uuid("product_id").notNull().references(() => cmsProducts.productId),
  moduleId: uuid("module_id").notNull().references(() => cmsModules.moduleId),
  orderIndex: integer("order_index").notNull(),
  isRequired: boolean("is_required").default(true),
  prerequisites: jsonb("prerequisites"),
});

export const insertCMSProductModuleSchema = createInsertSchema(cmsProductModules);
export type InsertCMSProductModule = z.infer<typeof insertCMSProductModuleSchema>;
export type CMSProductModule = typeof cmsProductModules.$inferSelect;

// 6) CMS Module Units - LINK TABLE with composite key for reuse
export const cmsModuleUnits = learnhubSchema.table("cms_module_units", {
  moduleId: uuid("module_id").notNull().references(() => cmsModules.moduleId),
  unitId: uuid("unit_id").notNull().references(() => cmsLearningUnits.unitId),
  orderIndex: integer("order_index").notNull(),
  isRequired: boolean("is_required").default(true),
  prerequisites: jsonb("prerequisites"),
});

export const insertCMSModuleUnitSchema = createInsertSchema(cmsModuleUnits);
export type InsertCMSModuleUnit = z.infer<typeof insertCMSModuleUnitSchema>;
export type CMSModuleUnit = typeof cmsModuleUnits.$inferSelect;

// 7) CMS Unit Blocks - content blocks within units
export const cmsUnitBlocks = learnhubSchema.table("cms_unit_blocks", {
  blockId: uuid("block_id").primaryKey().default(sql`gen_random_uuid()`),
  unitId: uuid("unit_id").notNull().references(() => cmsLearningUnits.unitId),
  blockType: text("block_type").$type<BlockType>().notNull(),
  orderIndex: integer("order_index").notNull(),
  contentData: jsonb("content_data").notNull().default({}),
  assetId: uuid("asset_id").references(() => cmsAssets.assetId),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertCMSUnitBlockSchema = createInsertSchema(cmsUnitBlocks).omit({ blockId: true });
export type InsertCMSUnitBlock = z.infer<typeof insertCMSUnitBlockSchema>;
export type CMSUnitBlock = typeof cmsUnitBlocks.$inferSelect;

// 9) CMS Learning Paths
export const cmsLearningPaths = learnhubSchema.table("cms_learning_paths", {
  pathId: uuid("path_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  pathKey: varchar("path_key", { length: 255 }).notNull().unique(),
  title: text("title").notNull(),
  description: text("description"),
  objective: text("objective"),
  status: text("status").$type<CMSStatus>().default("draft"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  versionNo: integer("version_no").default(1),
  createdBy: uuid("created_by").references(() => users.id),
  updatedBy: uuid("updated_by").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertCMSLearningPathSchema = createInsertSchema(cmsLearningPaths).omit({ pathId: true });
export type InsertCMSLearningPath = z.infer<typeof insertCMSLearningPathSchema>;
export type CMSLearningPath = typeof cmsLearningPaths.$inferSelect;

// 10) CMS Learning Path Units - LINK TABLE
export const cmsLearningPathUnits = learnhubSchema.table("cms_learning_path_units", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  pathId: uuid("path_id").notNull().references(() => cmsLearningPaths.pathId),
  unitId: uuid("unit_id").notNull().references(() => cmsLearningUnits.unitId),
  orderIndex: integer("order_index").notNull(),
  isRequired: boolean("is_required").default(true),
});

export const insertCMSLearningPathUnitSchema = createInsertSchema(cmsLearningPathUnits).omit({ id: true });
export type InsertCMSLearningPathUnit = z.infer<typeof insertCMSLearningPathUnitSchema>;
export type CMSLearningPathUnit = typeof cmsLearningPathUnits.$inferSelect;

// 11) CMS Product Paths - LINK TABLE
export const cmsProductPaths = learnhubSchema.table("cms_product_paths", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  productId: uuid("product_id").notNull().references(() => cmsProducts.productId),
  pathId: uuid("path_id").notNull().references(() => cmsLearningPaths.pathId),
  orderIndex: integer("order_index").notNull(),
});

export const insertCMSProductPathSchema = createInsertSchema(cmsProductPaths).omit({ id: true });
export type InsertCMSProductPath = z.infer<typeof insertCMSProductPathSchema>;
export type CMSProductPath = typeof cmsProductPaths.$inferSelect;

// 12) CMS Assessments
export const cmsAssessments = learnhubSchema.table("cms_assessments", {
  assessmentId: uuid("assessment_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  assessmentKey: varchar("assessment_key", { length: 255 }).notNull().unique(),
  title: text("title").notNull(),
  description: text("description"),
  assessmentType: text("assessment_type").$type<AssessmentType>().default("quiz"),
  timeLimitMins: integer("time_limit_mins"),
  maxAttempts: integer("max_attempts"),
  passScorePercent: integer("pass_score_percent"),
  shuffleQuestions: boolean("shuffle_questions").default(false),
  shuffleOptions: boolean("shuffle_options").default(false),
  questionPoolSize: integer("question_pool_size"),
  showResultsMode: text("show_results_mode").$type<ShowResultsMode>().default("after_submit"),
  status: text("status").$type<CMSStatus>().default("draft"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  versionNo: integer("version_no").default(1),
  createdBy: uuid("created_by").references(() => users.id),
  updatedBy: uuid("updated_by").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertCMSAssessmentSchema = createInsertSchema(cmsAssessments).omit({ assessmentId: true });
export type InsertCMSAssessment = z.infer<typeof insertCMSAssessmentSchema>;
export type CMSAssessment = typeof cmsAssessments.$inferSelect;

// 13) CMS Questions
export const cmsQuestions = learnhubSchema.table("cms_questions", {
  questionId: uuid("question_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  questionKey: varchar("question_key", { length: 255 }).notNull().unique(),
  questionType: text("question_type").$type<QuestionType>().notNull(),
  questionText: text("question_text").notNull(),
  explanation: text("explanation"),
  difficulty: text("difficulty").$type<QuestionDifficulty>(),
  points: integer("points").default(1),
  metadata: jsonb("metadata").default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertCMSQuestionSchema = createInsertSchema(cmsQuestions).omit({ questionId: true });
export type InsertCMSQuestion = z.infer<typeof insertCMSQuestionSchema>;
export type CMSQuestion = typeof cmsQuestions.$inferSelect;

// 14) CMS Question Options
export const cmsQuestionOptions = learnhubSchema.table("cms_question_options", {
  optionId: uuid("option_id").primaryKey().default(sql`gen_random_uuid()`),
  questionId: uuid("question_id").notNull().references(() => cmsQuestions.questionId),
  optionText: text("option_text").notNull(),
  isCorrect: boolean("is_correct").default(false),
  orderIndex: integer("order_index").notNull(),
});

export const insertCMSQuestionOptionSchema = createInsertSchema(cmsQuestionOptions).omit({ optionId: true });
export type InsertCMSQuestionOption = z.infer<typeof insertCMSQuestionOptionSchema>;
export type CMSQuestionOption = typeof cmsQuestionOptions.$inferSelect;

// 15) CMS Assessment Questions - LINK TABLE
export const cmsAssessmentQuestions = learnhubSchema.table("cms_assessment_questions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  assessmentId: uuid("assessment_id").notNull().references(() => cmsAssessments.assessmentId),
  questionId: uuid("question_id").notNull().references(() => cmsQuestions.questionId),
  orderIndex: integer("order_index").notNull(),
});

export const insertCMSAssessmentQuestionSchema = createInsertSchema(cmsAssessmentQuestions).omit({ id: true });
export type InsertCMSAssessmentQuestion = z.infer<typeof insertCMSAssessmentQuestionSchema>;
export type CMSAssessmentQuestion = typeof cmsAssessmentQuestions.$inferSelect;

// 16) CMS Unit Assessments - LINK TABLE (composite key)
export const cmsUnitAssessments = learnhubSchema.table("cms_unit_assessments", {
  unitId: uuid("unit_id").notNull().references(() => cmsLearningUnits.unitId),
  assessmentId: uuid("assessment_id").notNull().references(() => cmsAssessments.assessmentId),
  assessmentPosition: text("assessment_position").default("end"),
  isRequired: boolean("is_required").default(true),
});

export const insertCMSUnitAssessmentSchema = createInsertSchema(cmsUnitAssessments);
export type InsertCMSUnitAssessment = z.infer<typeof insertCMSUnitAssessmentSchema>;
export type CMSUnitAssessment = typeof cmsUnitAssessments.$inferSelect;

// 17) CMS Path Assessments - LINK TABLE
export const cmsPathAssessments = learnhubSchema.table("cms_path_assessments", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  pathId: uuid("path_id").notNull().references(() => cmsLearningPaths.pathId),
  assessmentId: uuid("assessment_id").notNull().references(() => cmsAssessments.assessmentId),
  mode: text("mode").$type<AssessmentMode>().default("required"),
  requiredPass: boolean("required_pass").default(false),
  orderIndex: integer("order_index").default(1),
});

export const insertCMSPathAssessmentSchema = createInsertSchema(cmsPathAssessments).omit({ id: true });
export type InsertCMSPathAssessment = z.infer<typeof insertCMSPathAssessmentSchema>;
export type CMSPathAssessment = typeof cmsPathAssessments.$inferSelect;

// 18) CMS Certifications
export const cmsCertifications = learnhubSchema.table("cms_certifications", {
  certId: uuid("cert_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  certKey: varchar("cert_key", { length: 255 }).notNull().unique(),
  title: text("title").notNull(),
  description: text("description"),
  validityDays: integer("validity_days"),
  certificateTemplateAssetId: uuid("certificate_template_asset_id").references(() => cmsAssets.assetId),
  templateId: varchar("template_id", { length: 50 }),
  templateConfig: jsonb("template_config"),
  status: text("status").$type<CMSStatus>().default("draft"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  versionNo: integer("version_no").default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertCMSCertificationSchema = createInsertSchema(cmsCertifications).omit({ certId: true });
export type InsertCMSCertification = z.infer<typeof insertCMSCertificationSchema>;
export type CMSCertification = typeof cmsCertifications.$inferSelect;

// 19) CMS Certification Rules
export const cmsCertificationRules = learnhubSchema.table("cms_certification_rules", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  certId: uuid("cert_id").notNull().references(() => cmsCertifications.certId),
  ruleType: text("rule_type").$type<RuleType>().notNull(),
  ruleParams: jsonb("rule_params").notNull().default({}),
});

export const insertCMSCertificationRuleSchema = createInsertSchema(cmsCertificationRules).omit({ id: true });
export type InsertCMSCertificationRule = z.infer<typeof insertCMSCertificationRuleSchema>;
export type CMSCertificationRule = typeof cmsCertificationRules.$inferSelect;

// 20) CMS Badges
export const cmsBadges = learnhubSchema.table("cms_badges", {
  badgeId: uuid("badge_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  badgeKey: varchar("badge_key", { length: 255 }).notNull().unique(),
  title: text("title").notNull(),
  description: text("description"),
  iconAssetId: uuid("icon_asset_id").references(() => cmsAssets.assetId),
  category: text("category").$type<BadgeCategory>(),
  tier: text("tier").$type<BadgeTier>(),
  track: text("track"),
  points: integer("points").default(0),
  shape: text("shape").$type<BadgeShape>(),
  colors: jsonb("colors").$type<string[]>(),
  source: text("source").$type<BadgeSource>().default("manual"),
  isLegendary: boolean("is_legendary").default(false),
  isHidden: boolean("is_hidden").default(false),
  status: text("status").$type<CMSStatus>().default("draft"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertCMSBadgeSchema = createInsertSchema(cmsBadges).omit({ badgeId: true });
export type InsertCMSBadge = z.infer<typeof insertCMSBadgeSchema>;
export type CMSBadge = typeof cmsBadges.$inferSelect;

// 21) CMS Badge Rules
export const cmsBadgeRules = learnhubSchema.table("cms_badge_rules", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  badgeId: uuid("badge_id").notNull().references(() => cmsBadges.badgeId),
  ruleType: text("rule_type").$type<RuleType>().notNull(),
  ruleParams: jsonb("rule_params").notNull().default({}),
});

export const insertCMSBadgeRuleSchema = createInsertSchema(cmsBadgeRules).omit({ id: true });
export type InsertCMSBadgeRule = z.infer<typeof insertCMSBadgeRuleSchema>;
export type CMSBadgeRule = typeof cmsBadgeRules.$inferSelect;

// 22) CMS Role Personas (Taxonomy)
export const cmsRolePersonas = learnhubSchema.table("cms_role_personas", {
  personaId: uuid("persona_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  personaKey: varchar("persona_key", { length: 255 }).notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
});

export const insertCMSRolePersonaSchema = createInsertSchema(cmsRolePersonas).omit({ personaId: true });
export type InsertCMSRolePersona = z.infer<typeof insertCMSRolePersonaSchema>;
export type CMSRolePersona = typeof cmsRolePersonas.$inferSelect;

// 23) CMS Skill Categories
export const cmsSkillCategories = learnhubSchema.table("cms_skill_categories", {
  categoryId: uuid("category_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  categoryKey: varchar("category_key", { length: 255 }).notNull().unique(),
  name: text("name").notNull(),
});

export const insertCMSSkillCategorySchema = createInsertSchema(cmsSkillCategories).omit({ categoryId: true });
export type InsertCMSSkillCategory = z.infer<typeof insertCMSSkillCategorySchema>;
export type CMSSkillCategory = typeof cmsSkillCategories.$inferSelect;

// 24) CMS Skills
export const cmsSkills = learnhubSchema.table("cms_skills", {
  skillId: uuid("skill_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  skillKey: varchar("skill_key", { length: 255 }).notNull().unique(),
  name: text("name").notNull(),
  categoryId: uuid("category_id").references(() => cmsSkillCategories.categoryId),
  description: text("description"),
});

export const insertCMSSkillSchema = createInsertSchema(cmsSkills).omit({ skillId: true });
export type InsertCMSSkill = z.infer<typeof insertCMSSkillSchema>;
export type CMSSkill = typeof cmsSkills.$inferSelect;

// 25) CMS Topics
export const cmsTopics = learnhubSchema.table("cms_topics", {
  topicId: uuid("topic_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  topicKey: varchar("topic_key", { length: 255 }).notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
});

export const insertCMSTopicSchema = createInsertSchema(cmsTopics).omit({ topicId: true });
export type InsertCMSTopic = z.infer<typeof insertCMSTopicSchema>;
export type CMSTopic = typeof cmsTopics.$inferSelect;

// 26) CMS Product Personas - LINK TABLE
export const cmsProductPersonas = learnhubSchema.table("cms_product_personas", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: uuid("product_id").notNull().references(() => cmsProducts.productId),
  personaId: uuid("persona_id").notNull().references(() => cmsRolePersonas.personaId),
});

// 27) CMS Product Topics - LINK TABLE
export const cmsProductTopics = learnhubSchema.table("cms_product_topics", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: uuid("product_id").notNull().references(() => cmsProducts.productId),
  topicId: uuid("topic_id").notNull().references(() => cmsTopics.topicId),
});

// 28) CMS Unit Topics - LINK TABLE
export const cmsUnitTopics = learnhubSchema.table("cms_unit_topics", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  unitId: uuid("unit_id").notNull().references(() => cmsLearningUnits.unitId),
  topicId: uuid("topic_id").notNull().references(() => cmsTopics.topicId),
});

// 29) CMS Unit Skills - LINK TABLE
export const cmsUnitSkills = learnhubSchema.table("cms_unit_skills", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  unitId: uuid("unit_id").notNull().references(() => cmsLearningUnits.unitId),
  skillId: uuid("skill_id").notNull().references(() => cmsSkills.skillId),
  proficiencyLevel: text("proficiency_level"),
});

// 30) CMS FAQs
export const cmsFaqs = learnhubSchema.table("cms_faqs", {
  faqId: uuid("faq_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  status: text("status").$type<CMSStatus>().default("draft"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertCMSFaqSchema = createInsertSchema(cmsFaqs).omit({ faqId: true });
export type InsertCMSFaq = z.infer<typeof insertCMSFaqSchema>;
export type CMSFaq = typeof cmsFaqs.$inferSelect;

// 31) CMS Product FAQs - LINK TABLE
export const cmsProductFaqs = learnhubSchema.table("cms_product_faqs", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: uuid("product_id").notNull().references(() => cmsProducts.productId),
  faqId: uuid("faq_id").notNull().references(() => cmsFaqs.faqId),
  orderIndex: integer("order_index").notNull(),
});

// 32) CMS Unit FAQs - LINK TABLE
export const cmsUnitFaqs = learnhubSchema.table("cms_unit_faqs", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  unitId: uuid("unit_id").notNull().references(() => cmsLearningUnits.unitId),
  faqId: uuid("faq_id").notNull().references(() => cmsFaqs.faqId),
  orderIndex: integer("order_index").notNull(),
});

// Unit Prerequisites - tracks prerequisite relationships between units
export const cmsUnitPrerequisites = learnhubSchema.table("cms_unit_prerequisites", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  unitId: uuid("unit_id").notNull().references(() => cmsLearningUnits.unitId),
  prerequisiteUnitId: uuid("prerequisite_unit_id").notNull().references(() => cmsLearningUnits.unitId),
  isRequired: boolean("is_required").default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertCMSUnitPrerequisiteSchema = createInsertSchema(cmsUnitPrerequisites).omit({ id: true });
export type InsertCMSUnitPrerequisite = z.infer<typeof insertCMSUnitPrerequisiteSchema>;
export type CMSUnitPrerequisite = typeof cmsUnitPrerequisites.$inferSelect;

// 33) CMS Glossary Terms
export const cmsGlossaryTerms = learnhubSchema.table("cms_glossary_terms", {
  termId: uuid("term_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  termKey: varchar("term_key", { length: 255 }).notNull().unique(),
  term: text("term").notNull(),
  definition: text("definition").notNull(),
  examples: jsonb("examples").default([]),
  status: text("status").$type<CMSStatus>().default("draft"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertCMSGlossaryTermSchema = createInsertSchema(cmsGlossaryTerms).omit({ termId: true });
export type InsertCMSGlossaryTerm = z.infer<typeof insertCMSGlossaryTermSchema>;
export type CMSGlossaryTerm = typeof cmsGlossaryTerms.$inferSelect;

// 34) CMS Features
export const cmsFeatures = learnhubSchema.table("cms_features", {
  featureId: uuid("feature_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  featureKey: varchar("feature_key", { length: 255 }).notNull().unique(),
  title: text("title").notNull(),
  description: text("description"),
  status: text("status").$type<CMSStatus>().default("draft"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertCMSFeatureSchema = createInsertSchema(cmsFeatures).omit({ featureId: true });
export type InsertCMSFeature = z.infer<typeof insertCMSFeatureSchema>;
export type CMSFeature = typeof cmsFeatures.$inferSelect;

// 35) CMS Product Features - LINK TABLE
export const cmsProductFeatures = learnhubSchema.table("cms_product_features", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: uuid("product_id").notNull().references(() => cmsProducts.productId),
  featureId: uuid("feature_id").notNull().references(() => cmsFeatures.featureId),
  orderIndex: integer("order_index").notNull(),
});

// 36) CMS Workflow Events
export const cmsWorkflowEvents = learnhubSchema.table("cms_workflow_events", {
  eventId: uuid("event_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  entityType: text("entity_type").notNull(),
  entityId: uuid("entity_id").notNull(),
  action: text("action").notNull(),
  fromStatus: text("from_status"),
  toStatus: text("to_status"),
  actorUserId: uuid("actor_user_id").references(() => users.id),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertCMSWorkflowEventSchema = createInsertSchema(cmsWorkflowEvents).omit({ eventId: true });
export type InsertCMSWorkflowEvent = z.infer<typeof insertCMSWorkflowEventSchema>;
export type CMSWorkflowEvent = typeof cmsWorkflowEvents.$inferSelect;

// 37) CMS Entity Versions
export const cmsEntityVersions = learnhubSchema.table("cms_entity_versions", {
  versionId: uuid("version_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  entityType: text("entity_type").notNull(),
  entityId: uuid("entity_id").notNull(),
  versionNo: integer("version_no").notNull(),
  snapshot: jsonb("snapshot").notNull().default({}),
  createdBy: uuid("created_by").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertCMSEntityVersionSchema = createInsertSchema(cmsEntityVersions).omit({ versionId: true });
export type InsertCMSEntityVersion = z.infer<typeof insertCMSEntityVersionSchema>;
export type CMSEntityVersion = typeof cmsEntityVersions.$inferSelect;

// CMS Extended interfaces for UI
export interface CMSProductWithModules extends CMSProduct {
  modules: (CMSModule & { orderIndex: number })[];
  moduleCount: number;
}

export interface CMSModuleWithUnits extends CMSModule {
  units: (CMSLearningUnit & { orderIndex: number })[];
  unitCount: number;
}

// For learner product view - includes full module and unit hierarchy
export interface CMSProductWithFullContent extends CMSProduct {
  modules: (CMSModule & { 
    orderIndex: number;
    units: (CMSLearningUnit & { orderIndex: number })[];
  })[];
  moduleCount?: number;
}

export interface CMSLearningUnitWithBlocks extends CMSLearningUnit {
  blocks: CMSUnitBlock[];
}

export interface CMSDashboardStats {
  totalProducts: number;
  totalModules: number;
  totalUnits: number;
  totalPaths: number;
  totalAssessments: number;
  draftCount: number;
  publishedCount: number;
  inReviewCount: number;
}

// ==================== CMS ROLES & PERMISSIONS ====================

export type CMSRole = "cms_author" | "cms_reviewer" | "cms_editor" | "cms_publisher" | "cms_admin";
export type CMSPermission = 
  | "create_content" | "edit_own_content" | "edit_any_content" 
  | "delete_own_content" | "delete_any_content"
  | "submit_for_review" | "review_content" | "add_review_comments" | "resolve_comments"
  | "approve_content" | "reject_content" | "publish_content" | "unpublish_content"
  | "manage_assets" | "manage_taxonomy" | "manage_users" | "view_analytics";

// 38) CMS Roles - Define available CMS roles
export const cmsRoles = learnhubSchema.table("cms_roles", {
  roleId: uuid("role_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  roleKey: text("role_key").$type<CMSRole>().notNull(),
  displayName: varchar("display_name", { length: 100 }).notNull(),
  description: text("description"),
  isSystemRole: boolean("is_system_role").default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertCMSRoleSchema = createInsertSchema(cmsRoles).omit({ roleId: true });
export type InsertCMSRole = z.infer<typeof insertCMSRoleSchema>;
export type CMSRoleRecord = typeof cmsRoles.$inferSelect;

// 39) CMS Role Permissions - Permissions assigned to each role
export const cmsRolePermissions = learnhubSchema.table("cms_role_permissions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  roleId: uuid("role_id").notNull().references(() => cmsRoles.roleId),
  permission: text("permission").$type<CMSPermission>().notNull(),
});

export const insertCMSRolePermissionSchema = createInsertSchema(cmsRolePermissions).omit({ id: true });
export type InsertCMSRolePermission = z.infer<typeof insertCMSRolePermissionSchema>;
export type CMSRolePermission = typeof cmsRolePermissions.$inferSelect;

// 40) CMS User Roles - Assign CMS roles to users
export const cmsUserRoles = learnhubSchema.table("cms_user_roles", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  roleId: uuid("role_id").notNull().references(() => cmsRoles.roleId),
  assignedBy: uuid("assigned_by").references(() => users.id),
  assignedAt: timestamp("assigned_at", { withTimezone: true }).defaultNow(),
});

export const insertCMSUserRoleSchema = createInsertSchema(cmsUserRoles).omit({ id: true, assignedAt: true });
export type InsertCMSUserRole = z.infer<typeof insertCMSUserRoleSchema>;
export type CMSUserRole = typeof cmsUserRoles.$inferSelect;

// 41) CMS Content Assignments - Assign content for review/editing
export const cmsContentAssignments = learnhubSchema.table("cms_content_assignments", {
  assignmentId: uuid("assignment_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  entityType: text("entity_type").notNull(), // product, module, unit
  entityId: uuid("entity_id").notNull(),
  assigneeId: uuid("assignee_id").notNull().references(() => users.id),
  assignedBy: uuid("assigned_by").references(() => users.id),
  assignmentType: text("assignment_type").notNull(), // review, edit, approve
  priority: text("priority").default("normal"), // low, normal, high, urgent
  dueAt: timestamp("due_at", { withTimezone: true }),
  status: text("status").default("pending"), // pending, in_progress, completed, cancelled
  notes: text("notes"),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertCMSContentAssignmentSchema = createInsertSchema(cmsContentAssignments).omit({ assignmentId: true });
export type InsertCMSContentAssignment = z.infer<typeof insertCMSContentAssignmentSchema>;
export type CMSContentAssignment = typeof cmsContentAssignments.$inferSelect;

// 42) CMS Review Comments - Comments on content during review
export const cmsReviewComments = learnhubSchema.table("cms_review_comments", {
  commentId: uuid("comment_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  entityType: text("entity_type").notNull(), // product, module, unit, block
  entityId: uuid("entity_id").notNull(),
  blockId: uuid("block_id"), // optional: specific block within unit
  authorId: uuid("author_id").notNull().references(() => users.id),
  parentCommentId: uuid("parent_comment_id"), // for threaded replies
  body: text("body").notNull(),
  severity: text("severity").default("info"), // info, suggestion, warning, blocker
  isResolved: boolean("is_resolved").default(false),
  resolvedBy: uuid("resolved_by").references(() => users.id),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertCMSReviewCommentSchema = createInsertSchema(cmsReviewComments).omit({ commentId: true });
export type InsertCMSReviewComment = z.infer<typeof insertCMSReviewCommentSchema>;
export type CMSReviewComment = typeof cmsReviewComments.$inferSelect;

// 43) CMS Asset Folders - Organize assets into folders
export const cmsAssetFolders = learnhubSchema.table("cms_asset_folders", {
  folderId: uuid("folder_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  name: varchar("name", { length: 255 }).notNull(),
  parentFolderId: uuid("parent_folder_id"),
  path: text("path").notNull(), // hierarchical path like /images/products/
  createdBy: uuid("created_by").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertCMSAssetFolderSchema = createInsertSchema(cmsAssetFolders).omit({ folderId: true });
export type InsertCMSAssetFolder = z.infer<typeof insertCMSAssetFolderSchema>;
export type CMSAssetFolder = typeof cmsAssetFolders.$inferSelect;

// Extended types for CMS roles
export interface CMSRoleWithPermissions extends CMSRoleRecord {
  permissions: CMSPermission[];
}

export interface CMSUserWithRoles {
  userId: string;
  username: string;
  name: string;
  email: string;
  cmsRoles: CMSRoleRecord[];
  permissions: CMSPermission[];
}

export interface CMSReviewCommentWithAuthor extends CMSReviewComment {
  author: { id: string; name: string; avatarUrl?: string | null };
  replies?: CMSReviewCommentWithAuthor[];
}

// Assessment Attempt Status
export type AssessmentAttemptStatus = "in_progress" | "submitted" | "needs_review" | "graded";

// 44) Assessment Attempts - Track learner assessment submissions
export const assessmentAttempts = learnhubSchema.table("assessment_attempts", {
  attemptId: uuid("attempt_id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  assessmentId: uuid("assessment_id").notNull().references(() => cmsAssessments.assessmentId),
  attemptNumber: integer("attempt_number").notNull().default(1),
  status: text("status").$type<AssessmentAttemptStatus>().default("in_progress"),
  answers: jsonb("answers").default({}), // { questionId: selectedOptionId | answer }
  questionSnapshot: jsonb("question_snapshot"), // array of questionIds served for this attempt
  score: integer("score"), // points earned
  maxScore: integer("max_score"), // total possible points
  percentScore: integer("percent_score"), // calculated percentage
  passed: boolean("passed"),
  startedAt: timestamp("started_at", { withTimezone: true }).defaultNow(),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  timeSpentSecs: integer("time_spent_secs"),
});

export const insertAssessmentAttemptSchema = createInsertSchema(assessmentAttempts).omit({ attemptId: true });
export type InsertAssessmentAttempt = z.infer<typeof insertAssessmentAttemptSchema>;
export type AssessmentAttempt = typeof assessmentAttempts.$inferSelect;

// Extended type for attempt with questions
export interface AssessmentAttemptWithDetails extends AssessmentAttempt {
  assessment: CMSAssessment;
  questionsWithOptions: Array<CMSQuestion & { options: CMSQuestionOption[] }>;
}

// 45) CMS Unit Progress - Track learner completion of CMS units
export type UnitProgressStatus = "not_started" | "in_progress" | "completed" | "exempted";

export const cmsUnitProgress = learnhubSchema.table("cms_unit_progress", {
  progressId: uuid("progress_id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  unitId: uuid("unit_id").notNull().references(() => cmsLearningUnits.unitId),
  status: text("status").$type<UnitProgressStatus>().default("not_started"),
  progressPercent: integer("progress_percent").default(0),
  startedAt: timestamp("started_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  lastAccessedAt: timestamp("last_accessed_at", { withTimezone: true }).defaultNow(),
  timeSpentSecs: integer("time_spent_secs").default(0),
});

export const insertCMSUnitProgressSchema = createInsertSchema(cmsUnitProgress).omit({ progressId: true });
export type InsertCMSUnitProgress = z.infer<typeof insertCMSUnitProgressSchema>;
export type CMSUnitProgress = typeof cmsUnitProgress.$inferSelect;

// 46) CMS Path Progress - Track learner progress through learning paths
export type PathProgressStatus = "not_started" | "in_progress" | "completed";

export const cmsPathProgress = learnhubSchema.table("cms_path_progress", {
  progressId: uuid("progress_id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  pathId: uuid("path_id").notNull().references(() => cmsLearningPaths.pathId),
  status: text("status").$type<PathProgressStatus>().default("not_started"),
  unitsCompleted: integer("units_completed").default(0),
  totalUnits: integer("total_units").default(0),
  progressPercent: integer("progress_percent").default(0),
  startedAt: timestamp("started_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  lastAccessedAt: timestamp("last_accessed_at", { withTimezone: true }).defaultNow(),
});

export const insertCMSPathProgressSchema = createInsertSchema(cmsPathProgress).omit({ progressId: true });
export type InsertCMSPathProgress = z.infer<typeof insertCMSPathProgressSchema>;
export type CMSPathProgress = typeof cmsPathProgress.$inferSelect;

// 47) Issued Certifications - Track certifications earned by learners
export const issuedCertifications = learnhubSchema.table("issued_certifications", {
  issuedId: uuid("issued_id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  certId: uuid("cert_id").notNull().references(() => cmsCertifications.certId),
  issuedAt: timestamp("issued_at", { withTimezone: true }).defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  certificateNumber: varchar("certificate_number", { length: 100 }),
  triggerType: text("trigger_type"), // assessment_pass, path_complete, manual
  triggerEntityId: uuid("trigger_entity_id"), // assessmentId or pathId that triggered issuance
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  revokedReason: text("revoked_reason"),
  pdfUrl: text("pdf_url"),
  pngThumbUrl: text("png_thumb_url"),
  pdfHash: varchar("pdf_hash", { length: 64 }),
});

export const insertIssuedCertificationSchema = createInsertSchema(issuedCertifications).omit({ issuedId: true });
export type InsertIssuedCertification = z.infer<typeof insertIssuedCertificationSchema>;
export type IssuedCertification = typeof issuedCertifications.$inferSelect;

// 48) Issued Badges - Track badges earned by learners
export const issuedBadges = learnhubSchema.table("issued_badges", {
  issuedId: uuid("issued_id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  badgeId: uuid("badge_id").notNull().references(() => cmsBadges.badgeId),
  issuedAt: timestamp("issued_at", { withTimezone: true }).defaultNow(),
  triggerType: text("trigger_type"), // assessment_pass, unit_complete, path_complete, manual
  triggerEntityId: uuid("trigger_entity_id"),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  revokedReason: text("revoked_reason"),
});

export const insertIssuedBadgeSchema = createInsertSchema(issuedBadges).omit({ issuedId: true });
export type InsertIssuedBadge = z.infer<typeof insertIssuedBadgeSchema>;
export type IssuedBadge = typeof issuedBadges.$inferSelect;

// Extended types for issued credentials with details
export interface IssuedCertificationWithDetails extends IssuedCertification {
  certification: CMSCertification;
}

export interface IssuedBadgeWithDetails extends IssuedBadge {
  badge: CMSBadge;
}

// 49) Audit Logs - Track all system activities
export const auditLogs = learnhubSchema.table("audit_logs", {
  logId: uuid("log_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  actorId: uuid("actor_id").references(() => users.id),
  actorName: varchar("actor_name", { length: 255 }),
  action: varchar("action", { length: 100 }).notNull(), // create, update, delete, login, logout, export, import, etc.
  entityType: varchar("entity_type", { length: 100 }), // user, product, module, unit, enrollment, etc.
  entityId: uuid("entity_id"),
  entityName: varchar("entity_name", { length: 500 }),
  details: jsonb("details"), // Additional context like old/new values
  ipAddress: varchar("ip_address", { length: 50 }),
  userAgent: text("user_agent"),
  severity: varchar("severity", { length: 20 }).default("info"), // info, warning, error, critical
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({ logId: true });
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type AuditLog = typeof auditLogs.$inferSelect;

// 50) Activity Events - Track learner activity for reports
export const activityEvents = learnhubSchema.table("activity_events", {
  eventId: uuid("event_id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  eventType: varchar("event_type", { length: 100 }).notNull(), // login, view_unit, complete_unit, start_assessment, etc.
  entityType: varchar("entity_type", { length: 100 }), // unit, path, assessment, product
  entityId: uuid("entity_id"),
  entityName: varchar("entity_name", { length: 500 }),
  metadata: jsonb("metadata"), // Additional context like duration, score, etc.
  sessionId: varchar("session_id", { length: 100 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertActivityEventSchema = createInsertSchema(activityEvents).omit({ eventId: true });
export type InsertActivityEvent = z.infer<typeof insertActivityEventSchema>;
export type ActivityEvent = typeof activityEvents.$inferSelect;

// 51) Email Notifications - Queue and track email notifications
export type EmailNotificationStatus = "pending" | "sent" | "failed" | "cancelled";
export type EmailNotificationType = "welcome" | "enrollment" | "completion" | "reminder" | "password_reset" | "announcement" | "credential_issued";

export const emailNotifications = learnhubSchema.table("email_notifications", {
  notificationId: uuid("notification_id").primaryKey().default(sql`gen_random_uuid()`),
  recipientId: uuid("recipient_id").references(() => users.id),
  recipientEmail: varchar("recipient_email", { length: 255 }).notNull(),
  recipientName: varchar("recipient_name", { length: 255 }),
  notificationType: text("notification_type").$type<EmailNotificationType>().notNull(),
  subject: varchar("subject", { length: 500 }).notNull(),
  bodyHtml: text("body_html").notNull(),
  bodyText: text("body_text"),
  status: text("status").$type<EmailNotificationStatus>().default("pending"),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  failedAt: timestamp("failed_at", { withTimezone: true }),
  failureReason: text("failure_reason"),
  retryCount: integer("retry_count").default(0),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertEmailNotificationSchema = createInsertSchema(emailNotifications).omit({ notificationId: true });
export type InsertEmailNotification = z.infer<typeof insertEmailNotificationSchema>;
export type EmailNotification = typeof emailNotifications.$inferSelect;

// 52) Content Versions - Track historical versions of CMS content
export const cmsContentVersions = learnhubSchema.table("cms_content_versions", {
  versionId: uuid("version_id").primaryKey().default(sql`gen_random_uuid()`),
  entityType: varchar("entity_type", { length: 50 }).notNull(), // product, module, unit
  entityId: uuid("entity_id").notNull(),
  versionNumber: integer("version_number").notNull(),
  title: varchar("title", { length: 500 }).notNull(),
  description: text("description"),
  contentSnapshot: jsonb("content_snapshot").notNull(), // Full snapshot of the content at this version
  changesSummary: text("changes_summary"),
  authorId: uuid("author_id").references(() => users.id),
  authorName: varchar("author_name", { length: 255 }),
  workflowState: varchar("workflow_state", { length: 50 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertCMSContentVersionSchema = createInsertSchema(cmsContentVersions).omit({ versionId: true });
export type InsertCMSContentVersion = z.infer<typeof insertCMSContentVersionSchema>;
export type CMSContentVersion = typeof cmsContentVersions.$inferSelect;

// 53) Discussion Forums - Forum categories/threads for learner collaboration
export const discussionForums = learnhubSchema.table("discussion_forums", {
  forumId: uuid("forum_id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  productId: uuid("product_id").references(() => cmsProducts.productId), // Optional link to product
  unitId: uuid("unit_id").references(() => cmsLearningUnits.unitId), // Optional link to unit
  isActive: boolean("is_active").default(true),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertDiscussionForumSchema = createInsertSchema(discussionForums).omit({ forumId: true });
export type InsertDiscussionForum = z.infer<typeof insertDiscussionForumSchema>;
export type DiscussionForum = typeof discussionForums.$inferSelect;

// 54) Discussion Threads - Individual discussion threads within forums
export const discussionThreads = learnhubSchema.table("discussion_threads", {
  threadId: uuid("thread_id").primaryKey().default(sql`gen_random_uuid()`),
  forumId: uuid("forum_id").notNull().references(() => discussionForums.forumId),
  authorId: uuid("author_id").notNull().references(() => users.id),
  title: varchar("title", { length: 500 }).notNull(),
  content: text("content").notNull(),
  isPinned: boolean("is_pinned").default(false),
  isLocked: boolean("is_locked").default(false),
  viewCount: integer("view_count").default(0),
  replyCount: integer("reply_count").default(0),
  lastReplyAt: timestamp("last_reply_at", { withTimezone: true }),
  lastReplyById: uuid("last_reply_by_id").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertDiscussionThreadSchema = createInsertSchema(discussionThreads).omit({ threadId: true });
export type InsertDiscussionThread = z.infer<typeof insertDiscussionThreadSchema>;
export type DiscussionThread = typeof discussionThreads.$inferSelect;

// 55) Discussion Replies - Replies to discussion threads
export const discussionReplies = learnhubSchema.table("discussion_replies", {
  replyId: uuid("reply_id").primaryKey().default(sql`gen_random_uuid()`),
  threadId: uuid("thread_id").notNull().references(() => discussionThreads.threadId),
  authorId: uuid("author_id").notNull().references(() => users.id),
  parentReplyId: uuid("parent_reply_id"), // For nested replies
  content: text("content").notNull(),
  isAcceptedAnswer: boolean("is_accepted_answer").default(false),
  upvoteCount: integer("upvote_count").default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertDiscussionReplySchema = createInsertSchema(discussionReplies).omit({ replyId: true });
export type InsertDiscussionReply = z.infer<typeof insertDiscussionReplySchema>;
export type DiscussionReply = typeof discussionReplies.$inferSelect;

// Extended types for forums
export interface DiscussionThreadWithAuthor extends DiscussionThread {
  author: { id: string; name: string; avatarUrl?: string | null };
  lastReplyBy?: { id: string; name: string } | null;
}

export interface DiscussionReplyWithAuthor extends DiscussionReply {
  author: { id: string; name: string; avatarUrl?: string | null };
}

// 56) User Wishlists - Bookmarked courses and learning paths
export const userWishlists = learnhubSchema.table("user_wishlists", {
  wishlistId: uuid("wishlist_id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  itemType: varchar("item_type", { length: 50 }).notNull(), // course, cms_product, learning_path
  courseId: uuid("course_id").references(() => courses.id),
  productId: uuid("product_id").references(() => cmsProducts.productId),
  pathId: uuid("path_id").references(() => cmsLearningPaths.pathId),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertUserWishlistSchema = createInsertSchema(userWishlists).omit({ wishlistId: true });
export type InsertUserWishlist = z.infer<typeof insertUserWishlistSchema>;
export type UserWishlist = typeof userWishlists.$inferSelect;

// 57) Course Ratings & Reviews - Learner feedback on courses
export const courseReviews = learnhubSchema.table("course_reviews", {
  reviewId: uuid("review_id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  courseId: uuid("course_id").references(() => courses.id),
  productId: uuid("product_id").references(() => cmsProducts.productId),
  rating: integer("rating").notNull(), // 1-5 stars
  title: varchar("title", { length: 255 }),
  reviewText: text("review_text"),
  isVerifiedCompletion: boolean("is_verified_completion").default(false), // Learner completed the course
  helpfulCount: integer("helpful_count").default(0),
  isApproved: boolean("is_approved").default(true), // For moderation
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertCourseReviewSchema = createInsertSchema(courseReviews).omit({ reviewId: true });
export type InsertCourseReview = z.infer<typeof insertCourseReviewSchema>;
export type CourseReview = typeof courseReviews.$inferSelect;

// 58) Learning Path Subscriptions - Learner self-enrollment in learning paths
export const learningPathSubscriptions = learnhubSchema.table("learning_path_subscriptions", {
  subscriptionId: uuid("subscription_id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  pathId: uuid("path_id").notNull().references(() => cmsLearningPaths.pathId),
  status: text("status").$type<"active" | "completed" | "paused" | "dropped">().default("active"),
  progress: integer("progress").default(0), // Percentage complete
  startedAt: timestamp("started_at", { withTimezone: true }).defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  lastAccessedAt: timestamp("last_accessed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertLearningPathSubscriptionSchema = createInsertSchema(learningPathSubscriptions).omit({ subscriptionId: true });
export type InsertLearningPathSubscription = z.infer<typeof insertLearningPathSubscriptionSchema>;
export type LearningPathSubscription = typeof learningPathSubscriptions.$inferSelect;

// Extended types for reviews
export interface CourseReviewWithAuthor extends CourseReview {
  author: { id: string; name: string; avatarUrl?: string | null };
}

// Course stats with aggregated ratings
export interface CourseWithRatings {
  averageRating: number;
  totalReviews: number;
  ratingDistribution: { [key: number]: number }; // { 5: 42, 4: 28, 3: 15, 2: 8, 1: 7 }
}

// 59) Learner Notes - Personal notes and highlights per lesson
export const learnerNotes = learnhubSchema.table("learner_notes", {
  noteId: uuid("note_id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  lessonId: uuid("lesson_id").references(() => lessons.id),
  unitId: uuid("unit_id").references(() => cmsLearningUnits.unitId),
  noteType: text("note_type").$type<"note" | "highlight" | "bookmark">().default("note"),
  content: text("content").notNull(),
  highlightText: text("highlight_text"), // Original text that was highlighted
  highlightColor: varchar("highlight_color", { length: 50 }).default("yellow"),
  position: jsonb("position").default({}), // { startOffset, endOffset, blockId }
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertLearnerNoteSchema = createInsertSchema(learnerNotes).omit({ noteId: true });
export type InsertLearnerNote = z.infer<typeof insertLearnerNoteSchema>;
export type LearnerNote = typeof learnerNotes.$inferSelect;

// 60) User Points - Gamification points for leaderboard
export const userPoints = learnhubSchema.table("user_points", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id).unique(),
  totalPoints: integer("total_points").default(0),
  level: integer("level").default(1),
  currentStreak: integer("current_streak").default(0), // Days learning in a row
  longestStreak: integer("longest_streak").default(0),
  lastActivityDate: timestamp("last_activity_date", { withTimezone: true }),
  coursesCompleted: integer("courses_completed").default(0),
  lessonsCompleted: integer("lessons_completed").default(0),
  badgesEarned: integer("badges_earned").default(0),
  totalTimeSpentMins: integer("total_time_spent_mins").default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertUserPointsSchema = createInsertSchema(userPoints).omit({ id: true });
export type InsertUserPoints = z.infer<typeof insertUserPointsSchema>;
export type UserPoints = typeof userPoints.$inferSelect;

// 61) Certificate Assets - Store generated PDF certificates
// Matches the table as it exists in the database (it had asset_id / file_url / generated_at / expires_at here, which
// the table never had, so every read failed). The table is empty; reads now succeed and return "not found".
export const certificateAssets = learnhubSchema.table("certificate_assets", {
  assetId: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  certificateId: uuid("certificate_id").notNull().references(() => certificates.id),
  fileType: varchar("file_type", { length: 50 }).notNull().default("pdf"),
  fileName: varchar("file_name", { length: 255 }).notNull(),
  filePath: text("file_path").notNull(),
  fileSizeBytes: bigint("file_size_bytes", { mode: "number" }),
  mimeType: varchar("mime_type", { length: 100 }).notNull().default("application/pdf"),
  verificationUrl: text("verification_url"), // URL to verify certificate
  verificationCode: varchar("verification_code", { length: 100 }),
  isPrimary: boolean("is_primary").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCertificateAssetSchema = createInsertSchema(certificateAssets).omit({ assetId: true });
export type InsertCertificateAsset = z.infer<typeof insertCertificateAssetSchema>;
export type CertificateAsset = typeof certificateAssets.$inferSelect;

// 62) Learning Calendar Events - Deadlines and scheduled learning
export const learningCalendarEvents = learnhubSchema.table("learning_calendar_events", {
  eventId: uuid("event_id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  eventType: text("event_type").$type<"deadline" | "scheduled" | "reminder" | "milestone">().default("deadline"),
  courseId: uuid("course_id").references(() => courses.id),
  enrollmentId: uuid("enrollment_id").references(() => enrollments.id),
  eventDate: timestamp("event_date", { withTimezone: true }).notNull(),
  isCompleted: boolean("is_completed").default(false),
  reminderSent: boolean("reminder_sent").default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertLearningCalendarEventSchema = createInsertSchema(learningCalendarEvents).omit({ eventId: true });
export type InsertLearningCalendarEvent = z.infer<typeof insertLearningCalendarEventSchema>;
export type LearningCalendarEvent = typeof learningCalendarEvents.$inferSelect;

// Extended types for dashboard
export interface DashboardStatsExtended extends DashboardStats {
  totalTimeSpentMins?: number;
  totalPoints?: number;
  currentLevel?: number;
  currentStreak?: number;
  badgesCount?: number;
  certificatesCount?: number;
}

// Leaderboard entry type
export interface LeaderboardEntry {
  rank: number;
  userId: string;
  name: string;
  avatarUrl?: string | null;
  totalPoints: number;
  level: number;
  coursesCompleted: number;
}

// =====================================================
// INTERACTIVE SIMULATIONS (SimStudio)
// =====================================================

export type SimulationStatus = "draft" | "published" | "archived";
export type HotspotType = "click" | "type" | "select" | "drag";
export type SimulationAttemptStatus = "in_progress" | "completed" | "abandoned";

// 63) Simulations - Main simulation entity
export const simulations = learnhubSchema.table("simulations", {
  simulationId: uuid("simulation_id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  category: varchar("category", { length: 100 }),
  thumbnailUrl: text("thumbnail_url"),
  status: text("status").$type<SimulationStatus>().default("draft"),
  difficultyLevel: varchar("difficulty_level", { length: 50 }).default("beginner"),
  estimatedMinutes: integer("estimated_minutes").default(10),
  passingScore: integer("passing_score").default(80), // Percentage to pass
  maxAttempts: integer("max_attempts"), // null = unlimited
  allowRetry: boolean("allow_retry").default(true),
  showHints: boolean("show_hints").default(true),
  showFeedback: boolean("show_feedback").default(true),
  shuffleSteps: boolean("shuffle_steps").default(false),
  enableVoiceOver: boolean("enable_voice_over").default(false), // Enable TTS voice-over narration
  voiceOverSpeed: integer("voice_over_speed").default(100), // Speech rate percentage (50-200)
  pointsReward: integer("points_reward").default(50), // Gamification points on completion
  createdBy: uuid("created_by").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertSimulationSchema = createInsertSchema(simulations).omit({ simulationId: true });
export type InsertSimulation = z.infer<typeof insertSimulationSchema>;
export type Simulation = typeof simulations.$inferSelect;

// 64) Simulation Steps - Individual screens/steps in a simulation
export const simulationSteps = learnhubSchema.table("simulation_steps", {
  stepId: uuid("step_id").primaryKey().default(sql`gen_random_uuid()`),
  simulationId: uuid("simulation_id").notNull().references(() => simulations.simulationId, { onDelete: "cascade" }),
  orderIndex: integer("order_index").notNull().default(0),
  title: varchar("title", { length: 255 }).notNull(),
  instructions: text("instructions"), // What the learner should do
  screenshotUrl: text("screenshot_url"), // Image of the screen
  screenshotWidth: integer("screenshot_width"), // Original image dimensions
  screenshotHeight: integer("screenshot_height"),
  hintText: text("hint_text"), // Help text shown after wrong attempts
  successMessage: text("success_message").default("Correct!"),
  failureMessage: text("failure_message").default("Try again"),
  maxAttempts: integer("max_attempts").default(3), // Per-step attempt limit
  timeLimit: integer("time_limit"), // Seconds, null = no limit
  pointsValue: integer("points_value").default(10), // Points for this step
  isBranching: boolean("is_branching").default(false), // Has multiple paths
  nextStepId: uuid("next_step_id"), // Default next step (self-ref, can't use references here)
  voiceOverText: text("voice_over_text"), // TTS narration text for this step
  voiceOverUrl: text("voice_over_url"), // Generated audio file URL
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertSimulationStepSchema = createInsertSchema(simulationSteps).omit({ stepId: true });
export type InsertSimulationStep = z.infer<typeof insertSimulationStepSchema>;
export type SimulationStep = typeof simulationSteps.$inferSelect;

// 65) Simulation Hotspots - Clickable/interactive areas within a step
export const simulationHotspots = learnhubSchema.table("simulation_hotspots", {
  hotspotId: uuid("hotspot_id").primaryKey().default(sql`gen_random_uuid()`),
  stepId: uuid("step_id").notNull().references(() => simulationSteps.stepId, { onDelete: "cascade" }),
  hotspotType: text("hotspot_type").$type<HotspotType>().default("click"),
  label: varchar("label", { length: 255 }), // Internal label for admin
  // Position as percentage of image (0-100) for responsive scaling
  xPercent: real("x_percent").notNull(), // Left position %
  yPercent: real("y_percent").notNull(), // Top position %
  widthPercent: real("width_percent").notNull().default(10), // Width %
  heightPercent: real("height_percent").notNull().default(5), // Height %
  isCorrect: boolean("is_correct").default(true), // Is this the correct action?
  isRequired: boolean("is_required").default(true), // Must interact to proceed
  expectedValue: text("expected_value"), // For type/select hotspots
  feedbackCorrect: text("feedback_correct"), // Shown when correct
  feedbackIncorrect: text("feedback_incorrect"), // Shown when incorrect
  nextStepId: uuid("next_step_id"), // For branching - which step to go to
  dropTargetId: uuid("drop_target_id"), // For drag hotspots: the hotspot ID to drop onto
  orderIndex: integer("order_index").default(0), // For multi-hotspot steps
  voiceOverText: text("voice_over_text"), // TTS narration when interacting with this hotspot
  voiceOverUrl: text("voice_over_url"), // Generated audio file URL
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertSimulationHotspotSchema = createInsertSchema(simulationHotspots).omit({ hotspotId: true });
export type InsertSimulationHotspot = z.infer<typeof insertSimulationHotspotSchema>;
export type SimulationHotspot = typeof simulationHotspots.$inferSelect;

// 66) Simulation Attempts - Learner attempts at simulations
export const simulationAttempts = learnhubSchema.table("simulation_attempts", {
  attemptId: uuid("attempt_id").primaryKey().default(sql`gen_random_uuid()`),
  simulationId: uuid("simulation_id").notNull().references(() => simulations.simulationId),
  userId: uuid("user_id").notNull().references(() => users.id),
  status: text("status").$type<SimulationAttemptStatus>().default("in_progress"),
  currentStepId: uuid("current_step_id"),
  score: integer("score").default(0), // Points earned
  maxScore: integer("max_score").default(0), // Maximum possible
  percentageScore: integer("percentage_score").default(0),
  passed: boolean("passed").default(false),
  totalTimeSeconds: integer("total_time_seconds").default(0),
  stepsCompleted: integer("steps_completed").default(0),
  stepsTotal: integer("steps_total").default(0),
  incorrectClicks: integer("incorrect_clicks").default(0), // For analytics
  hintsUsed: integer("hints_used").default(0),
  startedAt: timestamp("started_at", { withTimezone: true }).defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  lastActivityAt: timestamp("last_activity_at", { withTimezone: true }).defaultNow(),
});

export const insertSimulationAttemptSchema = createInsertSchema(simulationAttempts).omit({ attemptId: true });
export type InsertSimulationAttempt = z.infer<typeof insertSimulationAttemptSchema>;
export type SimulationAttempt = typeof simulationAttempts.$inferSelect;

// 67) Simulation Step Results - Individual step results within an attempt
export const simulationStepResults = learnhubSchema.table("simulation_step_results", {
  resultId: uuid("result_id").primaryKey().default(sql`gen_random_uuid()`),
  attemptId: uuid("attempt_id").notNull().references(() => simulationAttempts.attemptId, { onDelete: "cascade" }),
  stepId: uuid("step_id").notNull().references(() => simulationSteps.stepId),
  hotspotId: uuid("hotspot_id").references(() => simulationHotspots.hotspotId),
  isCorrect: boolean("is_correct").default(false),
  attemptsOnStep: integer("attempts_on_step").default(1),
  timeSpentSeconds: integer("time_spent_seconds").default(0),
  clickX: integer("click_x"), // Actual click position for heatmaps
  clickY: integer("click_y"),
  inputValue: text("input_value"), // For type/select hotspots
  hintUsed: boolean("hint_used").default(false),
  pointsEarned: integer("points_earned").default(0),
  // The table's column is submitted_at (completed_at never existed), so every step save and the instructor heatmap failed.
  completedAt: timestamp("submitted_at", { withTimezone: true }).defaultNow(),
});

export const insertSimulationStepResultSchema = createInsertSchema(simulationStepResults).omit({ resultId: true });
export type InsertSimulationStepResult = z.infer<typeof insertSimulationStepResultSchema>;
export type SimulationStepResult = typeof simulationStepResults.$inferSelect;

// 68) Simulation Unit Links - Link simulations to CMS units
export const simulationUnitLinks = learnhubSchema.table("simulation_unit_links", {
  linkId: uuid("link_id").primaryKey().default(sql`gen_random_uuid()`),
  simulationId: uuid("simulation_id").notNull().references(() => simulations.simulationId, { onDelete: "cascade" }),
  unitId: uuid("unit_id").references(() => cmsLearningUnits.unitId, { onDelete: "cascade" }),
  lessonId: uuid("lesson_id").references(() => lessons.id, { onDelete: "cascade" }),
  orderIndex: integer("order_index").default(0),
  isMandatory: boolean("is_mandatory").default(true),
  isAssessment: boolean("is_assessment").default(false), // true = graded assessment, false = practice content
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertSimulationUnitLinkSchema = createInsertSchema(simulationUnitLinks).omit({ linkId: true });
export type InsertSimulationUnitLink = z.infer<typeof insertSimulationUnitLinkSchema>;
export type SimulationUnitLink = typeof simulationUnitLinks.$inferSelect;

// Extended types for simulations
export interface SimulationWithSteps extends Simulation {
  steps: SimulationStepWithHotspots[];
  totalSteps: number;
}

export interface SimulationStepWithHotspots extends SimulationStep {
  hotspots: SimulationHotspot[];
}

export interface SimulationAttemptWithResults extends SimulationAttempt {
  simulation: Simulation;
  stepResults: SimulationStepResult[];
}

// Analytics types
export interface SimulationAnalytics {
  simulationId: string;
  totalAttempts: number;
  uniqueLearners: number;
  averageScore: number;
  passRate: number;
  averageTimeSeconds: number;
  averageIncorrectClicks: number;
  stepAnalytics: StepAnalytics[];
}

export interface StepAnalytics {
  stepId: string;
  stepTitle: string;
  orderIndex: number;
  averageAttempts: number;
  averageTimeSeconds: number;
  errorRate: number; // Percentage of learners who got it wrong at least once
  clickHeatmap: { x: number; y: number; count: number }[]; // Aggregated click positions
}

// 69) CMS Product Enrollments - Learner enrollment in CMS Products (source of truth for learning)
export type ProductEnrollmentStatus = "not_started" | "in_progress" | "completed" | "overdue";

export const cmsProductEnrollments = learnhubSchema.table("cms_product_enrollments", {
  enrollmentId: uuid("enrollment_id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  productId: uuid("product_id").notNull().references(() => cmsProducts.productId),
  status: text("status").$type<ProductEnrollmentStatus>().default("not_started"),
  progress: integer("progress").default(0),
  enrolledAt: timestamp("enrolled_at", { withTimezone: true }).defaultNow(),
  startedAt: timestamp("started_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  dueDate: date("due_date"),
  lastAccessedAt: timestamp("last_accessed_at", { withTimezone: true }),
  score: integer("score"),
  assignedBy: uuid("assigned_by").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertCMSProductEnrollmentSchema = createInsertSchema(cmsProductEnrollments).omit({ enrollmentId: true });
export type InsertCMSProductEnrollment = z.infer<typeof insertCMSProductEnrollmentSchema>;
export type CMSProductEnrollment = typeof cmsProductEnrollments.$inferSelect;

// Extended type for CMS Product with enrollment and progress
export interface CMSProductWithProgress {
  productId: string;
  productKey: string;
  title: string;
  shortDescription: string | null;
  longDescription: string | null;
  difficulty: DifficultyLevel | null;
  estimatedDurationMins: number | null;
  thumbnailAssetId: string | null;
  thumbnailUrl?: string | null;
  enrollmentId: string;
  enrollmentStatus: ProductEnrollmentStatus;
  progress: number;
  enrolledAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  dueDate: string | null;
  lastAccessedAt: string | null;
  score: number | null;
  moduleCount?: number;
  completedModules?: number;
  unitCount?: number;
  completedUnits?: number;
}

// ========================================
// ORGANIZATIONAL HIERARCHY & ROLE-BASED ACCESS CONTROL
// ========================================

// System roles for console access
// admin: Super admin with full access to all consoles and all data
// bu_admin: Business Unit admin with Admin+CMS access, scoped to their BU data only
// author: CMS author with CMS access only, scoped to their BU products
// instructor: Instructor console access
// learner: Learner portal access only
// client_admin: External client administrator
// client_learner: External client learner
export type SystemRole = "learner" | "author" | "instructor" | "admin" | "bu_admin" | "client_admin" | "client_learner";

// Content roles for CMS access (ordered by permission level)
// owner: Full control including delete and role assignment
// approver: Can approve content for publishing
// publisher: Can publish approved content
// author: Can create and edit content
// editor: Can edit existing content
// reviewer: Can review and comment on content
// viewer: Read-only access
export type ContentRole = "owner" | "approver" | "publisher" | "author" | "editor" | "reviewer" | "viewer";

// Content role permission levels (higher = more permissions)
export const contentRolePermissions: Record<ContentRole, number> = {
  owner: 100,
  approver: 80,
  publisher: 70,
  author: 60,
  editor: 50,
  reviewer: 40,
  viewer: 10,
};

// What each content role can do
export const contentRoleCapabilities: Record<ContentRole, {
  canCreate: boolean;
  canEdit: boolean;
  canReview: boolean;
  canApprove: boolean;
  canPublish: boolean;
  canDelete: boolean;
  canAssignRoles: boolean;
}> = {
  owner: { canCreate: true, canEdit: true, canReview: true, canApprove: true, canPublish: true, canDelete: true, canAssignRoles: true },
  approver: { canCreate: true, canEdit: true, canReview: true, canApprove: true, canPublish: false, canDelete: false, canAssignRoles: false },
  publisher: { canCreate: true, canEdit: true, canReview: true, canApprove: false, canPublish: true, canDelete: false, canAssignRoles: false },
  author: { canCreate: true, canEdit: true, canReview: false, canApprove: false, canPublish: false, canDelete: false, canAssignRoles: false },
  editor: { canCreate: false, canEdit: true, canReview: false, canApprove: false, canPublish: false, canDelete: false, canAssignRoles: false },
  reviewer: { canCreate: false, canEdit: false, canReview: true, canApprove: false, canPublish: false, canDelete: false, canAssignRoles: false },
  viewer: { canCreate: false, canEdit: false, canReview: false, canApprove: false, canPublish: false, canDelete: false, canAssignRoles: false },
};

// Client user roles
export type ClientRole = "learner" | "manager" | "admin";

// 70) Organizations - Top-level organization
export const organizations = learnhubSchema.table("organizations", {
  orgId: uuid("org_id").primaryKey().default(sql`gen_random_uuid()`),
  orgKey: varchar("org_key", { length: 100 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  logoUrl: text("logo_url"),
  settings: jsonb("settings").default({}),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertOrganizationSchema = createInsertSchema(organizations).omit({ orgId: true });
export type InsertOrganization = z.infer<typeof insertOrganizationSchema>;
export type Organization = typeof organizations.$inferSelect;

// 71) Business Units - Divisions within an organization
export const businessUnits = learnhubSchema.table("business_units", {
  buId: uuid("bu_id").primaryKey().default(sql`gen_random_uuid()`),
  orgId: uuid("org_id").notNull().references(() => organizations.orgId),
  buKey: varchar("bu_key", { length: 100 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  parentBuId: uuid("parent_bu_id"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertBusinessUnitSchema = createInsertSchema(businessUnits).omit({ buId: true });
export type InsertBusinessUnit = z.infer<typeof insertBusinessUnitSchema>;
export type BusinessUnit = typeof businessUnits.$inferSelect;

// 72) User Organizational Assignments - Which org/BU/product a user belongs to
export const userOrgAssignments = learnhubSchema.table("user_org_assignments", {
  assignmentId: uuid("assignment_id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  orgId: uuid("org_id").references(() => organizations.orgId),
  businessUnitId: uuid("business_unit_id").references(() => businessUnits.buId),
  productId: uuid("product_id").references(() => cmsProducts.productId),
  jobRole: varchar("job_role", { length: 100 }),
  jobTitle: varchar("job_title", { length: 255 }),
  isPrimary: boolean("is_primary").default(false),
  assignedAt: timestamp("assigned_at", { withTimezone: true }).defaultNow(),
  assignedBy: uuid("assigned_by").references(() => users.id),
});

export const insertUserOrgAssignmentSchema = createInsertSchema(userOrgAssignments).omit({ assignmentId: true });
export type InsertUserOrgAssignment = z.infer<typeof insertUserOrgAssignmentSchema>;
export type UserOrgAssignment = typeof userOrgAssignments.$inferSelect;

// 73) User System Roles - Console access rights
export const userSystemRoles = learnhubSchema.table("user_system_roles", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  systemRole: varchar("system_role", { length: 50 }).notNull().$type<SystemRole>(),
  grantedAt: timestamp("granted_at", { withTimezone: true }).defaultNow(),
  grantedBy: uuid("granted_by").references(() => users.id),
});

export const insertUserSystemRoleSchema = createInsertSchema(userSystemRoles).omit({ id: true });
export type InsertUserSystemRole = z.infer<typeof insertUserSystemRoleSchema>;
export type UserSystemRole = typeof userSystemRoles.$inferSelect;

// 74) Product Content Roles - Per-product content permissions
export const productContentRoles = learnhubSchema.table("product_content_roles", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  productId: uuid("product_id").notNull().references(() => cmsProducts.productId),
  contentRole: varchar("content_role", { length: 50 }).notNull().$type<ContentRole>(),
  assignedAt: timestamp("assigned_at", { withTimezone: true }).defaultNow(),
  assignedBy: uuid("assigned_by").references(() => users.id),
});

export const insertProductContentRoleSchema = createInsertSchema(productContentRoles).omit({ id: true });
export type InsertProductContentRole = z.infer<typeof insertProductContentRoleSchema>;
export type ProductContentRole = typeof productContentRoles.$inferSelect;

// 75) Client Organizations - External clients (banks, wealth managers, etc.)
export const clientOrganizations = learnhubSchema.table("client_organizations", {
  clientId: uuid("client_id").primaryKey().default(sql`gen_random_uuid()`),
  clientKey: varchar("client_key", { length: 100 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  industry: varchar("industry", { length: 100 }),
  logoUrl: text("logo_url"),
  contactEmail: varchar("contact_email", { length: 255 }),
  contactPhone: varchar("contact_phone", { length: 50 }),
  address: text("address"),
  settings: jsonb("settings").default({}),
  isActive: boolean("is_active").default(true),
  contractStartDate: date("contract_start_date"),
  contractEndDate: date("contract_end_date"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertClientOrganizationSchema = createInsertSchema(clientOrganizations).omit({ clientId: true });
export type InsertClientOrganization = z.infer<typeof insertClientOrganizationSchema>;
export type ClientOrganization = typeof clientOrganizations.$inferSelect;

// 76) Client Product Licenses - Which products each client has access to
export const clientProductLicenses = learnhubSchema.table("client_product_licenses", {
  licenseId: uuid("license_id").primaryKey().default(sql`gen_random_uuid()`),
  clientId: uuid("client_id").notNull().references(() => clientOrganizations.clientId),
  productId: uuid("product_id").notNull().references(() => cmsProducts.productId),
  licenseType: varchar("license_type", { length: 50 }).default("standard"),
  maxUsers: integer("max_users"),
  startDate: date("start_date"),
  endDate: date("end_date"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertClientProductLicenseSchema = createInsertSchema(clientProductLicenses).omit({ licenseId: true });
export type InsertClientProductLicense = z.infer<typeof insertClientProductLicenseSchema>;
export type ClientProductLicense = typeof clientProductLicenses.$inferSelect;

// 77) Client Users - External users belonging to client organizations
export const clientUsers = learnhubSchema.table("client_users", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  clientId: uuid("client_id").notNull().references(() => clientOrganizations.clientId),
  clientRole: varchar("client_role", { length: 50 }).default("learner").$type<ClientRole>(),
  department: varchar("department", { length: 100 }),
  employeeId: varchar("employee_id", { length: 100 }),
  isActive: boolean("is_active").default(true),
  joinedAt: timestamp("joined_at", { withTimezone: true }).defaultNow(),
});

export const insertClientUserSchema = createInsertSchema(clientUsers).omit({ id: true });
export type InsertClientUser = z.infer<typeof insertClientUserSchema>;
export type ClientUser = typeof clientUsers.$inferSelect;

// 78) Video Watch Progress - Resume-from-last-position & granular tracking
export const videoWatchProgress = learnhubSchema.table("video_watch_progress", {
  progressId: uuid("progress_id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  unitId: uuid("unit_id").notNull().references(() => cmsLearningUnits.unitId),
  blockIndex: integer("block_index").notNull().default(0),
  currentTime: integer("current_time").notNull().default(0),      // seconds
  duration: integer("duration").notNull().default(0),              // seconds
  percentWatched: integer("percent_watched").notNull().default(0),
  maxReachedTime: integer("max_reached_time").notNull().default(0), // for anti-skip
  playbackSpeed: text("playback_speed").default("1"),
  volume: text("volume").default("1"),
  lastWatchedAt: timestamp("last_watched_at", { withTimezone: true }).defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertVideoWatchProgressSchema = createInsertSchema(videoWatchProgress).omit({ progressId: true, createdAt: true });
export type InsertVideoWatchProgress = z.infer<typeof insertVideoWatchProgressSchema>;
export type VideoWatchProgress = typeof videoWatchProgress.$inferSelect;

// 79) Video Bookmarks - Timestamp notes on videos
export const videoBookmarks = learnhubSchema.table("video_bookmarks", {
  bookmarkId: uuid("bookmark_id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  unitId: uuid("unit_id").notNull().references(() => cmsLearningUnits.unitId),
  blockIndex: integer("block_index").notNull().default(0),
  timestamp: integer("timestamp").notNull(),    // seconds into video
  note: text("note").default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertVideoBookmarkSchema = createInsertSchema(videoBookmarks).omit({ bookmarkId: true, createdAt: true });
export type InsertVideoBookmark = z.infer<typeof insertVideoBookmarkSchema>;
export type VideoBookmark = typeof videoBookmarks.$inferSelect;

// 80) Document View Progress - Track how much of a document a learner has viewed
export const documentViewProgress = learnhubSchema.table("document_view_progress", {
  progressId: uuid("progress_id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  unitId: uuid("unit_id").notNull().references(() => cmsLearningUnits.unitId),
  blockIndex: integer("block_index").notNull().default(0),
  currentPage: integer("current_page").notNull().default(1),
  totalPages: integer("total_pages").notNull().default(0),
  percentViewed: integer("percent_viewed").notNull().default(0),
  maxPageReached: integer("max_page_reached").notNull().default(1),
  pagesViewed: text("pages_viewed").default("[]"),       // JSON array of page numbers
  lastViewedAt: timestamp("last_viewed_at", { withTimezone: true }).defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertDocumentViewProgressSchema = createInsertSchema(documentViewProgress).omit({ progressId: true, createdAt: true });
export type InsertDocumentViewProgress = z.infer<typeof insertDocumentViewProgressSchema>;
export type DocumentViewProgress = typeof documentViewProgress.$inferSelect;

// 81) Document Notes - Notes, highlights, and annotations on documents
export const documentNotes = learnhubSchema.table("document_notes", {
  noteId: uuid("note_id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  unitId: uuid("unit_id").notNull().references(() => cmsLearningUnits.unitId),
  blockIndex: integer("block_index").notNull().default(0),
  pageNumber: integer("page_number"),
  noteType: text("note_type").notNull().default("note"),    // 'note' | 'highlight' | 'annotation'
  content: text("content").notNull().default(""),
  selectedText: text("selected_text"),
  color: text("color"),                                      // hex color for highlights
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertDocumentNoteSchema = createInsertSchema(documentNotes).omit({ noteId: true, createdAt: true, updatedAt: true });
export type InsertDocumentNote = z.infer<typeof insertDocumentNoteSchema>;
export type DocumentNote = typeof documentNotes.$inferSelect;

// ==================== SCORM PACKAGES ====================

export type ScormVersion = "1.2" | "2004";

// 50) SCORM Packages - Processed SCORM zip metadata
export const scormPackages = learnhubSchema.table("scorm_packages", {
  packageId: uuid("package_id").primaryKey().default(sql`gen_random_uuid()`),
  assetId: uuid("asset_id").notNull().references(() => cmsAssets.assetId),
  title: text("title"),
  description: text("description"),
  scormVersion: text("scorm_version").$type<ScormVersion>().default("1.2"),
  launchUrl: text("launch_url").notNull(),
  extractedPath: text("extracted_path").notNull(),
  manifestData: jsonb("manifest_data").default({}),
  totalSlides: integer("total_slides"),
  estimatedDurationMins: integer("estimated_duration_mins"),
  processedBy: uuid("processed_by").references(() => users.id),
  status: text("status").$type<"processing" | "ready" | "error">().default("processing"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertScormPackageSchema = createInsertSchema(scormPackages).omit({ packageId: true, createdAt: true, updatedAt: true });
export type InsertScormPackage = z.infer<typeof insertScormPackageSchema>;
export type ScormPackage = typeof scormPackages.$inferSelect;

// 51) SCORM Runtime Data - Per-learner CMI data for SCORM sessions
export const scormRuntimeData = learnhubSchema.table("scorm_runtime_data", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  unitId: uuid("unit_id").notNull().references(() => cmsLearningUnits.unitId),
  packageId: uuid("package_id").notNull().references(() => scormPackages.packageId),
  lessonStatus: text("lesson_status").default("not attempted"),
  lessonLocation: text("lesson_location"),
  scoreRaw: integer("score_raw"),
  scoreMax: integer("score_max").default(100),
  scoreMin: integer("score_min").default(0),
  totalTime: text("total_time").default("0000:00:00"),
  sessionTime: text("session_time"),
  suspendData: text("suspend_data"),
  cmiData: jsonb("cmi_data").default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertScormRuntimeDataSchema = createInsertSchema(scormRuntimeData).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertScormRuntimeData = z.infer<typeof insertScormRuntimeDataSchema>;
export type ScormRuntimeData = typeof scormRuntimeData.$inferSelect;

// ========================================
// LEARNER PROFILE & DIAGNOSTIC ASSESSMENT
// ========================================

// 82) Learner Profiles - Onboarding context for personalized learning
export const learnerProfiles = learnhubSchema.table("learner_profiles", {
  profileId: uuid("profile_id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id).unique(),
  primaryRole: varchar("primary_role", { length: 100 }),
  experienceLevel: varchar("experience_level", { length: 50 }),
  learningGoals: jsonb("learning_goals").default([]),
  productFamiliarity: jsonb("product_familiarity").default([]),
  stylePreferences: jsonb("style_preferences").default({}),
  weeklyTimeHours: varchar("weekly_time_hours", { length: 20 }),
  skillConfidence: jsonb("skill_confidence").default({}),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertLearnerProfileSchema = createInsertSchema(learnerProfiles).omit({ profileId: true });
export type InsertLearnerProfile = z.infer<typeof insertLearnerProfileSchema>;
export type LearnerProfile = typeof learnerProfiles.$inferSelect;

// 83) Diagnostic Results - Pre-test results per product enrollment
export const diagnosticResults = learnhubSchema.table("diagnostic_results", {
  resultId: uuid("result_id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  productId: uuid("product_id").notNull().references(() => cmsProducts.productId),
  assessmentId: uuid("assessment_id").references(() => cmsAssessments.assessmentId),
  attemptId: uuid("attempt_id").references(() => assessmentAttempts.attemptId),
  overallScore: integer("overall_score"),
  unitProficiencies: jsonb("unit_proficiencies").default({}),
  skillScores: jsonb("skill_scores").default({}),
  recommendedPlan: jsonb("recommended_plan").default([]),
  exemptionThreshold: integer("exemption_threshold").default(80),
  planAccepted: boolean("plan_accepted"),
  completedAt: timestamp("completed_at", { withTimezone: true }).defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertDiagnosticResultSchema = createInsertSchema(diagnosticResults).omit({ resultId: true });
export type InsertDiagnosticResult = z.infer<typeof insertDiagnosticResultSchema>;
export type DiagnosticResult = typeof diagnosticResults.$inferSelect;

// Studio Import Tracking
export type StudioImportStatus = "completed" | "failed" | "outdated";

export const cmsStudioImports = learnhubSchema.table("cms_studio_imports", {
  importId: uuid("import_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  studioProjectId: varchar("studio_project_id", { length: 255 }).notNull(),
  studioProjectTitle: text("studio_project_title"),
  studioVersion: integer("studio_version").default(1),
  productId: uuid("product_id").notNull().references(() => cmsProducts.productId),
  moduleId: uuid("module_id").notNull().references(() => cmsModules.moduleId),
  unitId: uuid("unit_id").references(() => cmsLearningUnits.unitId),
  assessmentId: uuid("assessment_id").references(() => cmsAssessments.assessmentId),
  badgeId: uuid("badge_id").references(() => cmsBadges.badgeId),
  scormPackageId: uuid("scorm_package_id").references(() => scormPackages.packageId),
  importStatus: text("import_status").$type<StudioImportStatus>().default("completed"),
  importMetadata: jsonb("import_metadata").default({}),
  importedBy: uuid("imported_by").references(() => users.id),
  importedAt: timestamp("imported_at", { withTimezone: true }).defaultNow(),
  lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
});

export const insertCmsStudioImportSchema = createInsertSchema(cmsStudioImports).omit({ importId: true });
export type InsertCmsStudioImport = z.infer<typeof insertCmsStudioImportSchema>;
export type CmsStudioImport = typeof cmsStudioImports.$inferSelect;

// 35) Configurable Questionnaires (onboarding + enrollment)
export type QuestionnaireType = "onboarding" | "enrollment";
export type QuestionnaireQuestionType = "single_select" | "multi_select" | "slider" | "slider_group" | "number_slider";

export const cmsQuestionnaires = learnhubSchema.table("cms_questionnaires", {
  questionnaireId: uuid("questionnaire_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  questionnaireType: varchar("questionnaire_type", { length: 50 }).notNull().default("onboarding").$type<QuestionnaireType>(),
  productId: uuid("product_id").references(() => cmsProducts.productId),
  title: text("title").notNull(),
  description: text("description"),
  status: text("status").$type<CMSStatus>().default("draft"),
  versionNo: integer("version_no").default(1),
  createdBy: uuid("created_by").references(() => users.id),
  updatedBy: uuid("updated_by").references(() => users.id),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertCmsQuestionnaireSchema = createInsertSchema(cmsQuestionnaires).omit({ questionnaireId: true });
export type InsertCmsQuestionnaire = z.infer<typeof insertCmsQuestionnaireSchema>;
export type CmsQuestionnaire = typeof cmsQuestionnaires.$inferSelect;

export const cmsQuestionnaireSteps = learnhubSchema.table("cms_questionnaire_steps", {
  stepId: uuid("step_id").primaryKey().default(sql`gen_random_uuid()`),
  questionnaireId: uuid("questionnaire_id").notNull().references(() => cmsQuestionnaires.questionnaireId, { onDelete: "cascade" }),
  title: varchar("title", { length: 100 }).notNull(),
  description: text("description"),
  icon: varchar("icon", { length: 50 }),
  orderIndex: integer("order_index").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertCmsQuestionnaireStepSchema = createInsertSchema(cmsQuestionnaireSteps).omit({ stepId: true });
export type InsertCmsQuestionnaireStep = z.infer<typeof insertCmsQuestionnaireStepSchema>;
export type CmsQuestionnaireStep = typeof cmsQuestionnaireSteps.$inferSelect;

export const cmsQuestionnaireQuestions = learnhubSchema.table("cms_questionnaire_questions", {
  questionId: uuid("question_id").primaryKey().default(sql`gen_random_uuid()`),
  stepId: uuid("step_id").notNull().references(() => cmsQuestionnaireSteps.stepId, { onDelete: "cascade" }),
  questionText: text("question_text").notNull(),
  helpText: text("help_text"),
  questionType: varchar("question_type", { length: 50 }).notNull().$type<QuestionnaireQuestionType>(),
  isRequired: boolean("is_required").default(false),
  orderIndex: integer("order_index").notNull().default(0),
  config: jsonb("config").default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertCmsQuestionnaireQuestionSchema = createInsertSchema(cmsQuestionnaireQuestions).omit({ questionId: true });
export type InsertCmsQuestionnaireQuestion = z.infer<typeof insertCmsQuestionnaireQuestionSchema>;
export type CmsQuestionnaireQuestion = typeof cmsQuestionnaireQuestions.$inferSelect;

export const cmsQuestionnaireOptions = learnhubSchema.table("cms_questionnaire_options", {
  optionId: uuid("option_id").primaryKey().default(sql`gen_random_uuid()`),
  questionId: uuid("question_id").notNull().references(() => cmsQuestionnaireQuestions.questionId, { onDelete: "cascade" }),
  label: text("label").notNull(),
  value: varchar("value", { length: 255 }).notNull(),
  description: text("description"),
  orderIndex: integer("order_index").notNull().default(0),
});

export const insertCmsQuestionnaireOptionSchema = createInsertSchema(cmsQuestionnaireOptions).omit({ optionId: true });
export type InsertCmsQuestionnaireOption = z.infer<typeof insertCmsQuestionnaireOptionSchema>;
export type CmsQuestionnaireOption = typeof cmsQuestionnaireOptions.$inferSelect;

export const questionnaireResponses = learnhubSchema.table("questionnaire_responses", {
  responseId: uuid("response_id").primaryKey().default(sql`gen_random_uuid()`),
  questionnaireId: uuid("questionnaire_id").notNull().references(() => cmsQuestionnaires.questionnaireId),
  userId: uuid("user_id").notNull().references(() => users.id),
  productId: uuid("product_id").references(() => cmsProducts.productId),
  answers: jsonb("answers").notNull().default({}),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertQuestionnaireResponseSchema = createInsertSchema(questionnaireResponses).omit({ responseId: true });
export type InsertQuestionnaireResponse = z.infer<typeof insertQuestionnaireResponseSchema>;
export type QuestionnaireResponse = typeof questionnaireResponses.$inferSelect;

// 36) Unit-Level Feedback — Thumbs up/down + tags after unit completion
export type FeedbackSentiment = "positive" | "negative";

export const unitFeedback = learnhubSchema.table("unit_feedback", {
  feedbackId: uuid("feedback_id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  unitId: uuid("unit_id").notNull().references(() => cmsLearningUnits.unitId),
  sentiment: text("sentiment").$type<FeedbackSentiment>().notNull(),
  tags: jsonb("tags").default([]), // ["too_basic", "too_long", "needs_examples", etc.]
  comment: text("comment"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertUnitFeedbackSchema = createInsertSchema(unitFeedback).omit({ feedbackId: true });
export type InsertUnitFeedback = z.infer<typeof insertUnitFeedbackSchema>;
export type UnitFeedback = typeof unitFeedback.$inferSelect;

// 37) Course Completion Survey — Structured feedback on course/product completion
export const courseCompletionSurveys = learnhubSchema.table("course_completion_surveys", {
  surveyId: uuid("survey_id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  productId: uuid("product_id").notNull().references(() => cmsProducts.productId),
  overallRating: integer("overall_rating").notNull(), // 1-5
  relevanceRating: integer("relevance_rating").notNull(), // 1-5
  difficultyRating: integer("difficulty_rating").notNull(), // 1-5 (1=too easy, 3=just right, 5=too hard)
  npsScore: integer("nps_score"), // 0-10
  canApplyInRole: integer("can_apply_in_role"), // 1-5 Likert
  mostValuable: text("most_valuable"),
  improvements: text("improvements"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertCourseCompletionSurveySchema = createInsertSchema(courseCompletionSurveys).omit({ surveyId: true });
export type InsertCourseCompletionSurvey = z.infer<typeof insertCourseCompletionSurveySchema>;
export type CourseCompletionSurvey = typeof courseCompletionSurveys.$inferSelect;

// 38) Instructor Feedback — Cohort/session-level instructor ratings
export const instructorFeedback = learnhubSchema.table("instructor_feedback", {
  feedbackId: uuid("feedback_id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  instructorId: uuid("instructor_id").notNull().references(() => users.id),
  cohortId: uuid("cohort_id").notNull().references(() => cohorts.id),
  knowledgeRating: integer("knowledge_rating").notNull(), // 1-5
  paceRating: integer("pace_rating").notNull(), // 1-5 (1=too slow, 3=right, 5=too fast)
  engagementRating: integer("engagement_rating").notNull(), // 1-5
  wouldRecommend: boolean("would_recommend"),
  comment: text("comment"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertInstructorFeedbackSchema = createInsertSchema(instructorFeedback).omit({ feedbackId: true });
export type InsertInstructorFeedback = z.infer<typeof insertInstructorFeedbackSchema>;
export type InstructorFeedback = typeof instructorFeedback.$inferSelect;

// 39) Platform NPS — Periodic platform-wide satisfaction survey
export const platformNps = learnhubSchema.table("platform_nps", {
  npsId: uuid("nps_id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  score: integer("score").notNull(), // 0-10
  reason: text("reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertPlatformNpsSchema = createInsertSchema(platformNps).omit({ npsId: true });
export type InsertPlatformNps = z.infer<typeof insertPlatformNpsSchema>;
export type PlatformNps = typeof platformNps.$inferSelect;

// 40) Tips — universal micro-learning tips authored by CMS
export const cmsTips = learnhubSchema.table("cms_tips", {
  tipId: uuid("tip_id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: uuid("tenant_id").references(() => cmsTenants.tenantId),
  title: varchar("title", { length: 300 }).notNull(),
  content: text("content").notNull(),
  category: varchar("category", { length: 100 }),
  tags: jsonb("tags").default([]),
  status: text("status").$type<CMSStatus>().default("draft"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertCmsTipSchema = createInsertSchema(cmsTips).omit({ tipId: true });
export type InsertCmsTip = z.infer<typeof insertCmsTipSchema>;
export type CMSTip = typeof cmsTips.$inferSelect;

// 41) Tip Interactions — track which tips a learner has seen/dismissed
export const tipInteractions = learnhubSchema.table("tip_interactions", {
  interactionId: uuid("interaction_id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  tipId: uuid("tip_id").notNull().references(() => cmsTips.tipId),
  action: varchar("action", { length: 50 }).notNull(), // 'seen', 'dismissed', 'bookmarked'
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export type TipInteraction = typeof tipInteractions.$inferSelect;

// Extended types for user access context
export interface UserAccessContext {
  userId: string;
  username: string;
  name: string;
  systemRoles: SystemRole[];
  orgAssignment: {
    orgId: string | null;
    orgName: string | null;
    businessUnitId: string | null;
    businessUnitName: string | null;
    productId: string | null;
    productName: string | null;
    jobRole: string | null;
    jobTitle: string | null;
  } | null;
  contentRoles: {
    productId: string;
    productName: string;
    roles: ContentRole[];
  }[];
  clientInfo: {
    clientId: string;
    clientName: string;
    clientRole: ClientRole;
    licensedProducts: string[];
  } | null;
  consoleAccess: {
    learnerPortal: boolean;
    cmsConsole: boolean;
    instructorConsole: boolean;
    adminConsole: boolean;
    clientDashboard: boolean;
  };
}
