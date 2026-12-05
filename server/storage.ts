import { eq, and, desc, sql, asc, inArray, count, gte, lte, isNull, ne } from "drizzle-orm";
import { db } from "./db";
import { aggregateEntitlements, type RoleEntitlements } from "@shared/entitlements";
import type { SystemRole } from "@shared/schema";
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
  cmsTenants,
  cmsProducts,
  organizations,
  businessUnits,
  userOrgAssignments,
  userSystemRoles,
  productContentRoles,
  cmsModules,
  cmsLearningUnits,
  cmsProductModules,
  cmsModuleUnits,
  cmsUnitBlocks,
  cmsAssets,
  cmsAssetFolders,
  cmsLearningPaths,
  cmsLearningPathUnits,
  cmsProductPaths,
  cmsAssessments,
  cmsQuestions,
  cmsQuestionOptions,
  cmsAssessmentQuestions,
  cmsUnitAssessments,
  cmsCertifications,
  cmsCertificationRules,
  cmsBadges,
  cmsBadgeRules,
  cmsRolePersonas,
  cmsSkillCategories,
  cmsSkills,
  cmsTopics,
  cmsFaqs,
  cmsUnitFaqs,
  cmsUnitPrerequisites,
  cmsGlossaryTerms,
  cmsFeatures,
  cmsPathAssessments,
  cmsProductTopics,
  cmsProductPersonas,
  cmsProductFaqs,
  cmsProductFeatures,
  cmsUnitSkills,
  cmsUnitTopics,
  cmsWorkflowEvents,
  cmsRoles,
  cmsRolePermissions,
  cmsUserRoles,
  cmsContentAssignments,
  cmsReviewComments,
  assessmentAttempts,
  cmsUnitProgress,
  cmsPathProgress,
  issuedCertifications,
  issuedBadges,
  auditLogs,
  activityEvents,
  platformSettings,
  simulations,
  simulationSteps,
  simulationHotspots,
  simulationAttempts,
  simulationStepResults,
  simulationUnitLinks,
  cmsProductEnrollments,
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
  type CMSTenant,
  type InsertCMSTenant,
  type CMSProduct,
  type InsertCMSProduct,
  type CMSModule,
  type InsertCMSModule,
  type CMSLearningUnit,
  type InsertCMSLearningUnit,
  type CMSProductModule,
  type InsertCMSProductModule,
  type CMSModuleUnit,
  type InsertCMSModuleUnit,
  type CMSUnitBlock,
  type InsertCMSUnitBlock,
  type CMSAsset,
  type InsertCMSAsset,
  type CMSLearningPath,
  type InsertCMSLearningPath,
  type CMSLearningPathUnit,
  type InsertCMSLearningPathUnit,
  type CMSProductPath,
  type InsertCMSProductPath,
  type CMSAssessment,
  type InsertCMSAssessment,
  type CMSQuestion,
  type InsertCMSQuestion,
  type CMSQuestionOption,
  type InsertCMSQuestionOption,
  type CMSUnitAssessment,
  type InsertCMSUnitAssessment,
  type CMSCertification,
  type InsertCMSCertification,
  type CMSCertificationRule,
  type InsertCMSCertificationRule,
  type CMSBadge,
  type InsertCMSBadge,
  type CMSBadgeRule,
  type InsertCMSBadgeRule,
  type CMSRolePersona,
  type InsertCMSRolePersona,
  type CMSSkillCategory,
  type InsertCMSSkillCategory,
  type CMSSkill,
  type InsertCMSSkill,
  type CMSTopic,
  type InsertCMSTopic,
  type CMSFaq,
  type InsertCMSFaq,
  type CMSGlossaryTerm,
  type InsertCMSGlossaryTerm,
  type CMSPathAssessment,
  type InsertCMSPathAssessment,
  type CMSFeature,
  type InsertCMSFeature,
  type CMSWorkflowEvent,
  type InsertCMSWorkflowEvent,
  type CMSProductWithModules,
  type CMSProductWithFullContent,
  type CMSModuleWithUnits,
  type CMSDashboardStats,
  type CMSStatus,
  type CMSRoleRecord,
  type InsertCMSRole,
  type CMSRolePermission,
  type InsertCMSRolePermission,
  type CMSUserRole,
  type InsertCMSUserRole,
  type CMSContentAssignment,
  type InsertCMSContentAssignment,
  type CMSReviewComment,
  type InsertCMSReviewComment,
  type CMSAssetFolder,
  type InsertCMSAssetFolder,
  type CMSPermission,
  type CMSRoleWithPermissions,
  type CMSUserWithRoles,
  type AssessmentAttempt,
  type InsertAssessmentAttempt,
  type CMSUnitProgress,
  type InsertCMSUnitProgress,
  type CMSPathProgress,
  type InsertCMSPathProgress,
  type IssuedCertification,
  type InsertIssuedCertification,
  type IssuedBadge,
  type InsertIssuedBadge,
  type AuditLog,
  type InsertAuditLog,
  type ActivityEvent,
  type InsertActivityEvent,
  type PlatformSetting,
  emailNotifications,
  cmsContentVersions,
  discussionForums,
  discussionThreads,
  discussionReplies,
  type EmailNotification,
  type InsertEmailNotification,
  type CMSContentVersion,
  type InsertCMSContentVersion,
  type DiscussionForum,
  type InsertDiscussionForum,
  type DiscussionThread,
  type InsertDiscussionThread,
  type DiscussionReply,
  type InsertDiscussionReply,
  type DiscussionThreadWithAuthor,
  type DiscussionReplyWithAuthor,
  userWishlists,
  courseReviews,
  learningPathSubscriptions,
  coursePrerequisites,
  learnerNotes,
  userPoints,
  certificateAssets,
  learningCalendarEvents,
  achievements,
  userAchievements,
  type UserWishlist,
  type InsertUserWishlist,
  type CourseReview,
  type InsertCourseReview,
  type LearningPathSubscription,
  type InsertLearningPathSubscription,
  type CourseReviewWithAuthor,
  type LearnerNote,
  type InsertLearnerNote,
  type UserPoints,
  type InsertUserPoints,
  type CertificateAsset,
  type InsertCertificateAsset,
  type LearningCalendarEvent,
  type InsertLearningCalendarEvent,
  type LeaderboardEntry,
  type Simulation,
  type InsertSimulation,
  type SimulationStep,
  type InsertSimulationStep,
  type SimulationHotspot,
  type InsertSimulationHotspot,
  type SimulationAttempt,
  type InsertSimulationAttempt,
  type SimulationStepResult,
  type InsertSimulationStepResult,
  type SimulationUnitLink,
  type InsertSimulationUnitLink,
  type SimulationWithSteps,
  type SimulationStepWithHotspots,
  type CMSProductEnrollment,
  type InsertCMSProductEnrollment,
  type CMSProductWithProgress,
  type ProductEnrollmentStatus,
  type Organization,
  type InsertOrganization,
  type BusinessUnit,
  type InsertBusinessUnit,
  type UserOrgAssignment,
  type InsertUserOrgAssignment,
  type UserSystemRole,
  type InsertUserSystemRole,
  type ProductContentRole,
  type InsertProductContentRole,
  type ContentRole,
  videoWatchProgress,
  videoBookmarks,
  type VideoWatchProgress,
  type InsertVideoWatchProgress,
  type VideoBookmark,
  type InsertVideoBookmark,
  documentViewProgress,
  documentNotes,
  type DocumentViewProgress,
  type InsertDocumentViewProgress,
  type DocumentNote,
  type InsertDocumentNote,
  scormPackages,
  scormRuntimeData,
  type ScormPackage,
  type InsertScormPackage,
  type ScormRuntimeData,
  type InsertScormRuntimeData,
  learnerProfiles,
  type LearnerProfile,
  type InsertLearnerProfile,
  diagnosticResults,
  type DiagnosticResult,
  type InsertDiagnosticResult,
  cmsStudioImports,
  type CmsStudioImport,
  type InsertCmsStudioImport,
  unitFeedback,
  type UnitFeedback,
  type InsertUnitFeedback,
  courseCompletionSurveys,
  type CourseCompletionSurvey,
  type InsertCourseCompletionSurvey,
  instructorFeedback,
  type InstructorFeedback,
  type InsertInstructorFeedback,
  platformNps,
  type PlatformNps,
  type InsertPlatformNps,
  cmsTips,
  type CMSTip,
  type InsertCmsTip,
  tipInteractions,
  type TipInteraction,
} from "@shared/schema";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getUsers(): Promise<User[]>;
  updateUser(id: string, data: Partial<User>): Promise<User | undefined>;

  getCourse(id: string): Promise<Course | undefined>;
  getCourses(): Promise<Course[]>;
  getPublishedCourses(): Promise<Course[]>;
  getTrendingCourses(limit?: number): Promise<any[]>;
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

  // CMS Unit Progress
  getCMSUnitProgress(userId: string, unitId: string): Promise<CMSUnitProgress | undefined>;
  getUserUnitProgress(userId: string): Promise<CMSUnitProgress[]>;
  upsertCMSUnitProgress(data: InsertCMSUnitProgress): Promise<CMSUnitProgress>;
  markUnitComplete(userId: string, unitId: string): Promise<CMSUnitProgress>;

  // CMS Path Progress
  getCMSPathProgress(userId: string, pathId: string): Promise<CMSPathProgress | undefined>;
  getUserPathProgress(userId: string): Promise<CMSPathProgress[]>;
  upsertCMSPathProgress(data: InsertCMSPathProgress): Promise<CMSPathProgress>;
  updatePathProgressFromUnitCompletion(userId: string, unitId: string): Promise<string[]>;

  // Issued Certifications
  getIssuedCertifications(userId: string): Promise<IssuedCertification[]>;
  getIssuedCertification(issuedId: string): Promise<IssuedCertification | undefined>;
  hasUserCertification(userId: string, certId: string): Promise<boolean>;
  issueCertification(data: InsertIssuedCertification): Promise<IssuedCertification>;

  // Issued Badges
  getIssuedBadges(userId: string): Promise<IssuedBadge[]>;
  getIssuedBadge(issuedId: string): Promise<IssuedBadge | undefined>;
  hasUserBadge(userId: string, badgeId: string): Promise<boolean>;
  issueBadge(data: InsertIssuedBadge): Promise<IssuedBadge>;

  // Video Watch Progress
  getVideoProgress(userId: string, unitId: string, blockIndex: number): Promise<VideoWatchProgress | undefined>;
  upsertVideoProgress(data: InsertVideoWatchProgress): Promise<VideoWatchProgress>;

  // Video Bookmarks
  getVideoBookmarks(userId: string, unitId: string, blockIndex: number): Promise<VideoBookmark[]>;
  createVideoBookmark(data: InsertVideoBookmark): Promise<VideoBookmark>;
  deleteVideoBookmark(bookmarkId: string, userId: string): Promise<boolean>;

  // Document View Progress
  getDocumentProgress(userId: string, unitId: string, blockIndex: number): Promise<DocumentViewProgress | undefined>;
  upsertDocumentProgress(data: InsertDocumentViewProgress): Promise<DocumentViewProgress>;

  // Document Notes
  getDocumentNotes(userId: string, unitId: string, blockIndex: number): Promise<DocumentNote[]>;
  createDocumentNote(data: InsertDocumentNote): Promise<DocumentNote>;
  deleteDocumentNote(noteId: string, userId: string): Promise<boolean>;

  // SCORM Packages
  createScormPackage(data: InsertScormPackage): Promise<ScormPackage>;
  getScormPackage(packageId: string): Promise<ScormPackage | undefined>;
  getScormPackageByAssetId(assetId: string): Promise<ScormPackage | undefined>;
  updateScormPackage(packageId: string, data: Partial<ScormPackage>): Promise<ScormPackage | undefined>;

  // SCORM Runtime Data
  getScormRuntimeData(userId: string, unitId: string, packageId: string): Promise<ScormRuntimeData | undefined>;
  upsertScormRuntimeData(data: InsertScormRuntimeData): Promise<ScormRuntimeData>;

  // Credential checking
  checkAndIssueCredentials(userId: string, triggerType: string, triggerEntityId: string): Promise<{ certifications: IssuedCertification[]; badges: IssuedBadge[] }>;

  // Taxonomy link bulk queries for filtering
  getAllProductTopicLinks(): Promise<{ productId: string; topicId: string }[]>;
  getAllProductSkillLinks(): Promise<{ productId: string; skillId: string }[]>;

  // Wishlist
  getUserWishlist(userId: string): Promise<UserWishlist[]>;
  addToWishlist(data: InsertUserWishlist): Promise<UserWishlist>;
  removeFromWishlist(wishlistId: string, userId: string): Promise<void>;
  removeWishlistByItem(userId: string, itemType: string, itemId: string): Promise<void>;
  checkWishlistItem(userId: string, itemType: string, courseId?: string, productId?: string, pathId?: string): Promise<UserWishlist | undefined>;

  // Course Reviews
  getCourseReviews(courseId: string): Promise<CourseReviewWithAuthor[]>;
  getCourseRating(courseId: string): Promise<{ averageRating: number; totalReviews: number; distribution: { [key: number]: number } }>;
  getUserCourseReview(userId: string, courseId: string): Promise<CourseReview | undefined>;
  createCourseReview(data: InsertCourseReview): Promise<CourseReview>;
  markReviewHelpful(reviewId: string): Promise<void>;

  // Learning Path Subscriptions
  getUserPathSubscriptions(userId: string): Promise<LearningPathSubscription[]>;
  getPathSubscription(userId: string, pathId: string): Promise<LearningPathSubscription | undefined>;
  createPathSubscription(data: InsertLearningPathSubscription): Promise<LearningPathSubscription>;
  deletePathSubscription(userId: string, pathId: string): Promise<void>;

  // Course Prerequisites
  getCoursePrerequisites(courseId: string): Promise<{ prerequisiteCourseId: string; isMandatory: boolean }[]>;

  // Course Stats (module/lesson counts)
  getCourseStats(courseId: string): Promise<{ moduleCount: number; lessonCount: number; totalDuration: number }>;

  // Helper
  getEnrollmentByUserAndCourse(userId: string, courseId: string): Promise<Enrollment | undefined>;

  // CMS Product Enrollments
  getCMSProductEnrollments(userId: string): Promise<CMSProductEnrollment[]>;
  getCMSProductEnrollment(userId: string, productId: string): Promise<CMSProductEnrollment | undefined>;
  createCMSProductEnrollment(data: InsertCMSProductEnrollment): Promise<CMSProductEnrollment>;
  updateCMSProductEnrollment(enrollmentId: string, data: Partial<CMSProductEnrollment>): Promise<CMSProductEnrollment | undefined>;
  getUserProductsWithProgress(userId: string): Promise<CMSProductWithProgress[]>;
  enrollUserInProduct(userId: string, productId: string, assignedBy?: string): Promise<CMSProductEnrollment>;
  getProductEnrollmentStats(): Promise<{ productId: string; enrollmentCount: number }[]>;

  // Organization Management
  getOrganizations(): Promise<Organization[]>;
  getOrganization(orgId: string): Promise<Organization | undefined>;
  createOrganization(org: InsertOrganization): Promise<Organization>;
  updateOrganization(orgId: string, data: Partial<Organization>): Promise<Organization | undefined>;
  deleteOrganization(orgId: string): Promise<void>;

  // Business Unit Management
  getBusinessUnits(orgId?: string): Promise<BusinessUnit[]>;
  getBusinessUnit(buId: string): Promise<BusinessUnit | undefined>;
  createBusinessUnit(bu: InsertBusinessUnit): Promise<BusinessUnit>;
  updateBusinessUnit(buId: string, data: Partial<BusinessUnit>): Promise<BusinessUnit | undefined>;
  deleteBusinessUnit(buId: string): Promise<void>;

  // User Org Assignment Management
  getUserOrgAssignments(userId?: string): Promise<UserOrgAssignment[]>;
  createUserOrgAssignment(assignment: InsertUserOrgAssignment): Promise<UserOrgAssignment>;
  updateUserOrgAssignment(assignmentId: string, data: Partial<UserOrgAssignment>): Promise<UserOrgAssignment | undefined>;
  deleteUserOrgAssignment(assignmentId: string): Promise<void>;

  // User System Role Management
  getAllUserSystemRoles(): Promise<(UserSystemRole & { username: string; email: string })[]>;
  getUserSystemRolesById(userId: string): Promise<UserSystemRole[]>;
  addUserSystemRole(data: InsertUserSystemRole): Promise<UserSystemRole>;
  removeUserSystemRole(userId: string, role: SystemRole): Promise<void>;

  // Product Content Role Management
  getAllProductContentRoles(): Promise<(ProductContentRole & { username: string; productTitle: string })[]>;
  getProductContentRolesForUser(userId: string): Promise<ProductContentRole[]>;
  getProductContentRolesForProduct(productId: string): Promise<(ProductContentRole & { username: string })[]>;
  addProductContentRole(data: InsertProductContentRole): Promise<ProductContentRole>;
  updateProductContentRole(id: string, data: Partial<ProductContentRole>): Promise<ProductContentRole | undefined>;
  removeProductContentRole(id: string): Promise<void>;

  // Console Access Matrix
  getConsoleAccessMatrix(): Promise<Array<{
    userId: string;
    username: string;
    email: string;
    systemRoles: SystemRole[];
    learnerPortal: boolean;
    cmsConsole: boolean;
    instructorConsole: boolean;
    adminConsole: boolean;
  }>>;

  // Learner Profiles
  getLearnerProfile(userId: string): Promise<LearnerProfile | undefined>;
  upsertLearnerProfile(userId: string, data: Partial<InsertLearnerProfile>): Promise<LearnerProfile>;

  // Diagnostic Results
  getDiagnosticResult(userId: string, productId: string): Promise<DiagnosticResult | undefined>;
  createDiagnosticResult(data: InsertDiagnosticResult): Promise<DiagnosticResult>;

  // Activity Heatmap
  getActivityHeatmap(userId: string, days: number): Promise<Array<{ date: string; count: number }>>;

  // Activity Events
  createActivityEvent(event: InsertActivityEvent): Promise<ActivityEvent>;
  getActivityEvents(filters?: {
    userId?: string;
    eventType?: string;
    entityType?: string;
    fromDate?: Date;
    toDate?: Date;
    limit?: number;
    offset?: number;
  }): Promise<{ events: ActivityEvent[]; total: number; categoryCounts: { learning: number; assessment: number; content: number; auth: number } }>;
  getUserActivitySummary(userId: string, fromDate?: Date, toDate?: Date): Promise<{
    totalEvents: number;
    eventsByType: Record<string, number>;
    recentEvents: ActivityEvent[];
  }>;

  // Tips
  getTips(filters?: { status?: string }): Promise<CMSTip[]>;
  getTipById(tipId: string): Promise<CMSTip | undefined>;
  createTip(tip: InsertCmsTip): Promise<CMSTip>;
  updateTip(tipId: string, data: Partial<InsertCmsTip>): Promise<CMSTip | undefined>;
  deleteTip(tipId: string): Promise<void>;
  getDailyTipsForUser(userId: string, limit?: number): Promise<CMSTip[]>;
  recordTipInteraction(userId: string, tipId: string, action: string): Promise<TipInteraction>;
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

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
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

  async getTrendingCourses(limit: number = 8): Promise<any[]> {
    try {
      const result = await db
        .select({
          id: courses.id,
          title: courses.title,
          description: courses.description,
          category: courses.category,
          thumbnailUrl: courses.thumbnailUrl,
          difficultyLevel: courses.difficultyLevel,
          durationMinutes: courses.durationMinutes,
          enrollmentCount: sql<number>`COALESCE((SELECT COUNT(*) FROM ${enrollments} WHERE ${enrollments.courseId} = ${courses.id}), 0)::int`,
        })
        .from(courses)
        .where(eq(courses.isPublished, true))
        .orderBy(sql`(SELECT COUNT(*) FROM ${enrollments} WHERE ${enrollments.courseId} = ${courses.id}) DESC`)
        .limit(limit);
      return result;
    } catch (error) {
      console.error("getTrendingCourses error:", error);
      return [];
    }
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
    const modProgress = await db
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
    // Use SQL aggregation instead of loading all rows into memory
    const [userStats] = await db.select({
      total: count(),
    }).from(users);

    // Count distinct users who have activity events in the last 30 days
    const [activeResult] = await db.select({
      active: sql<number>`count(distinct ${activityEvents.userId})`,
    }).from(activityEvents)
      .where(sql`${activityEvents.createdAt} >= now() - interval '30 days'`);

    // Use CMS product enrollments (the active enrollment system) instead of legacy enrollments table
    const [enrollmentStats] = await db.select({
      total: count(),
      completed: sql<number>`count(*) filter (where ${cmsProductEnrollments.status} = 'completed')`,
      overdue: sql<number>`count(*) filter (where ${cmsProductEnrollments.status} = 'overdue')`,
    }).from(cmsProductEnrollments);

    const totalEnrollments = Number(enrollmentStats.total);
    const completedEnrollments = Number(enrollmentStats.completed);

    return {
      totalUsers: Number(userStats.total),
      activeUsers: Number(activeResult.active),
      totalEnrollments,
      completionRate: totalEnrollments > 0 ? Math.round((completedEnrollments / totalEnrollments) * 100) : 0,
      overdueCount: Number(enrollmentStats.overdue),
    };
  }

  // ============================================================================
  // CMS STORAGE METHODS
  // ============================================================================

  // CMS Products
  async getCMSProducts(options?: { businessUnitId?: string }): Promise<CMSProduct[]> {
    if (options?.businessUnitId) {
      return await db.select().from(cmsProducts)
        .where(eq(cmsProducts.businessUnitId, options.businessUnitId))
        .orderBy(desc(cmsProducts.createdAt));
    }
    return await db.select().from(cmsProducts).orderBy(desc(cmsProducts.createdAt));
  }

  async getCMSProduct(productId: string): Promise<CMSProduct | undefined> {
    const result = await db.select().from(cmsProducts).where(eq(cmsProducts.productId, productId)).limit(1);
    return result[0];
  }

  async getCMSProductByKey(productKey: string): Promise<CMSProduct | undefined> {
    const result = await db.select().from(cmsProducts).where(eq(cmsProducts.productKey, productKey)).limit(1);
    return result[0];
  }

  async createCMSProduct(product: InsertCMSProduct): Promise<CMSProduct> {
    const result = await db.insert(cmsProducts).values(product as any).returning();
    return result[0];
  }

  async updateCMSProduct(productId: string, data: Partial<CMSProduct>): Promise<CMSProduct | undefined> {
    const result = await db.update(cmsProducts).set({ ...data, updatedAt: new Date() }).where(eq(cmsProducts.productId, productId)).returning();
    return result[0];
  }

  async deleteCMSProduct(productId: string): Promise<boolean> {
    // Clean up all join tables referencing this product
    await db.delete(cmsProductModules).where(eq(cmsProductModules.productId, productId));
    await db.delete(cmsProductPaths).where(eq(cmsProductPaths.productId, productId));
    await db.delete(cmsProductTopics).where(eq(cmsProductTopics.productId, productId));
    await db.delete(cmsProductPersonas).where(eq(cmsProductPersonas.productId, productId));
    await db.delete(cmsProductFaqs).where(eq(cmsProductFaqs.productId, productId));
    await db.delete(cmsProductFeatures).where(eq(cmsProductFeatures.productId, productId));
    await db.delete(cmsProductEnrollments).where(eq(cmsProductEnrollments.productId, productId));
    const result = await db.delete(cmsProducts).where(eq(cmsProducts.productId, productId)).returning();
    return result.length > 0;
  }

  async getProductDependencies(productId: string): Promise<{ enrollmentCount: number }> {
    const enrolled = await db.select({ count: count() }).from(cmsProductEnrollments).where(eq(cmsProductEnrollments.productId, productId));
    return { enrollmentCount: enrolled[0]?.count ?? 0 };
  }

  async getCMSProductWithModules(productId: string): Promise<CMSProductWithModules | undefined> {
    const product = await this.getCMSProduct(productId);
    if (!product) return undefined;

    const productModuleLinks = await db.select().from(cmsProductModules).where(eq(cmsProductModules.productId, productId)).orderBy(asc(cmsProductModules.orderIndex));
    
    if (productModuleLinks.length === 0) {
      return { ...product, modules: [], moduleCount: 0 };
    }

    const moduleIds = productModuleLinks.map(l => l.moduleId);
    const allModules = await db.select().from(cmsModules).where(inArray(cmsModules.moduleId, moduleIds));
    const moduleMap = new Map(allModules.map(m => [m.moduleId, m]));

    const modulesWithOrder: (CMSModule & { orderIndex: number })[] = [];
    for (const link of productModuleLinks) {
      const mod = moduleMap.get(link.moduleId);
      if (mod) {
        modulesWithOrder.push({ ...mod, orderIndex: link.orderIndex });
      }
    }

    return {
      ...product,
      modules: modulesWithOrder,
      moduleCount: modulesWithOrder.length,
    };
  }

  async getPublishedCMSProducts(): Promise<CMSProduct[]> {
    return await db.select().from(cmsProducts).where(eq(cmsProducts.status, "published")).orderBy(desc(cmsProducts.publishedAt));
  }

  async getPublishedCMSProductWithModules(productId: string): Promise<CMSProductWithFullContent | undefined> {
    const product = await this.getCMSProduct(productId);
    if (!product || product.status !== "published") return undefined;

    // Single query: fetch all module links for this product
    const productModuleLinks = await db.select().from(cmsProductModules).where(eq(cmsProductModules.productId, productId)).orderBy(asc(cmsProductModules.orderIndex));
    
    if (productModuleLinks.length === 0) {
      return { ...product, modules: [], moduleCount: 0 };
    }

    const moduleIds = productModuleLinks.map(l => l.moduleId);

    // Batch: fetch all modules and all unit links in parallel
    const [allModules, allUnitLinks] = await Promise.all([
      db.select().from(cmsModules).where(and(inArray(cmsModules.moduleId, moduleIds), eq(cmsModules.status, "published"))),
      db.select().from(cmsModuleUnits).where(inArray(cmsModuleUnits.moduleId, moduleIds)).orderBy(asc(cmsModuleUnits.orderIndex)),
    ]);

    const moduleMap = new Map(allModules.map(m => [m.moduleId, m]));

    // Collect all unit IDs and batch-fetch them
    const allUnitIds = [...new Set(allUnitLinks.map(l => l.unitId))];
    const allUnits = allUnitIds.length > 0
      ? await db.select().from(cmsLearningUnits).where(and(inArray(cmsLearningUnits.unitId, allUnitIds), eq(cmsLearningUnits.status, "published")))
      : [];
    const unitMap = new Map(allUnits.map(u => [u.unitId, u]));

    // Group unit links by module
    const unitLinksByModule = new Map<string, typeof allUnitLinks>();
    for (const link of allUnitLinks) {
      const arr = unitLinksByModule.get(link.moduleId) || [];
      arr.push(link);
      unitLinksByModule.set(link.moduleId, arr);
    }

    // Assemble in order
    const modulesWithOrder: any[] = [];
    for (const link of productModuleLinks) {
      const mod = moduleMap.get(link.moduleId);
      if (!mod) continue;
      const unitLinks = unitLinksByModule.get(mod.moduleId) || [];
      const publishedUnits = unitLinks
        .map(ul => {
          const unit = unitMap.get(ul.unitId);
          return unit ? { ...unit, orderIndex: ul.orderIndex } : null;
        })
        .filter(Boolean);
      modulesWithOrder.push({ ...mod, orderIndex: link.orderIndex, units: publishedUnits });
    }

    return {
      ...product,
      modules: modulesWithOrder,
      moduleCount: modulesWithOrder.length,
    };
  }

  // CMS Modules
  async getCMSModules(): Promise<CMSModule[]> {
    return await db.select().from(cmsModules).orderBy(desc(cmsModules.createdAt));
  }

  async getCMSModule(moduleId: string): Promise<CMSModule | undefined> {
    const result = await db.select().from(cmsModules).where(eq(cmsModules.moduleId, moduleId)).limit(1);
    return result[0];
  }

  async createCMSModule(module: InsertCMSModule): Promise<CMSModule> {
    const result = await db.insert(cmsModules).values(module as any).returning();
    return result[0];
  }

  async updateCMSModule(moduleId: string, data: Partial<CMSModule>): Promise<CMSModule | undefined> {
    const result = await db.update(cmsModules).set({ ...data, updatedAt: new Date() }).where(eq(cmsModules.moduleId, moduleId)).returning();
    return result[0];
  }

  async deleteCMSModule(moduleId: string): Promise<boolean> {
    await db.delete(cmsProductModules).where(eq(cmsProductModules.moduleId, moduleId));
    await db.delete(cmsModuleUnits).where(eq(cmsModuleUnits.moduleId, moduleId));
    const result = await db.delete(cmsModules).where(eq(cmsModules.moduleId, moduleId)).returning();
    return result.length > 0;
  }

  async getCMSModuleWithUnits(moduleId: string): Promise<CMSModuleWithUnits | undefined> {
    const module = await this.getCMSModule(moduleId);
    if (!module) return undefined;

    const moduleUnitLinks = await db.select().from(cmsModuleUnits).where(eq(cmsModuleUnits.moduleId, moduleId)).orderBy(asc(cmsModuleUnits.orderIndex));
    
    if (moduleUnitLinks.length === 0) {
      return { ...module, units: [], unitCount: 0 };
    }

    const unitIds = moduleUnitLinks.map(l => l.unitId);
    const units = await db.select().from(cmsLearningUnits).where(inArray(cmsLearningUnits.unitId, unitIds));
    const unitMap = new Map(units.map(u => [u.unitId, u]));

    const unitsWithOrder = moduleUnitLinks
      .map(link => {
        const unit = unitMap.get(link.unitId);
        return unit ? { ...unit, orderIndex: link.orderIndex } : null;
      })
      .filter(Boolean) as (CMSLearningUnit & { orderIndex: number })[];

    return {
      ...module,
      units: unitsWithOrder,
      unitCount: unitsWithOrder.length,
    };
  }

  // CMS Learning Units
  async getCMSLearningUnits(): Promise<CMSLearningUnit[]> {
    return await db.select().from(cmsLearningUnits).orderBy(desc(cmsLearningUnits.createdAt));
  }

  async getCMSLearningUnit(unitId: string): Promise<CMSLearningUnit | undefined> {
    const result = await db.select().from(cmsLearningUnits).where(eq(cmsLearningUnits.unitId, unitId)).limit(1);
    return result[0];
  }

  async createCMSLearningUnit(unit: InsertCMSLearningUnit): Promise<CMSLearningUnit> {
    const result = await db.insert(cmsLearningUnits).values(unit as any).returning();
    return result[0];
  }

  async updateCMSLearningUnit(unitId: string, data: Partial<CMSLearningUnit>): Promise<CMSLearningUnit | undefined> {
    const result = await db.update(cmsLearningUnits).set({ ...data, updatedAt: new Date() }).where(eq(cmsLearningUnits.unitId, unitId)).returning();
    return result[0];
  }

  async deleteCMSLearningUnit(unitId: string): Promise<boolean> {
    // Clean up all join tables referencing this unit
    await db.delete(cmsModuleUnits).where(eq(cmsModuleUnits.unitId, unitId));
    await db.delete(cmsUnitBlocks).where(eq(cmsUnitBlocks.unitId, unitId));
    await db.delete(cmsLearningPathUnits).where(eq(cmsLearningPathUnits.unitId, unitId));
    await db.delete(cmsUnitAssessments).where(eq(cmsUnitAssessments.unitId, unitId));
    await db.delete(cmsUnitSkills).where(eq(cmsUnitSkills.unitId, unitId));
    await db.delete(cmsUnitTopics).where(eq(cmsUnitTopics.unitId, unitId));
    await db.delete(cmsUnitFaqs).where(eq(cmsUnitFaqs.unitId, unitId));
    await db.delete(cmsUnitPrerequisites).where(eq(cmsUnitPrerequisites.unitId, unitId));
    await db.delete(cmsUnitPrerequisites).where(eq(cmsUnitPrerequisites.prerequisiteUnitId, unitId));
    await db.delete(cmsUnitProgress).where(eq(cmsUnitProgress.unitId, unitId));
    const result = await db.delete(cmsLearningUnits).where(eq(cmsLearningUnits.unitId, unitId)).returning();
    return result.length > 0;
  }

  async getUnitDependencies(unitId: string): Promise<{ progressCount: number; moduleCount: number; pathCount: number }> {
    const progress = await db.select({ count: count() }).from(cmsUnitProgress).where(eq(cmsUnitProgress.unitId, unitId));
    const modules = await db.select({ count: count() }).from(cmsModuleUnits).where(eq(cmsModuleUnits.unitId, unitId));
    const paths = await db.select({ count: count() }).from(cmsLearningPathUnits).where(eq(cmsLearningPathUnits.unitId, unitId));
    return {
      progressCount: progress[0]?.count ?? 0,
      moduleCount: modules[0]?.count ?? 0,
      pathCount: paths[0]?.count ?? 0,
    };
  }

  // CMS Product-Module Links
  async addModuleToProduct(data: InsertCMSProductModule): Promise<CMSProductModule> {
    const result = await db.insert(cmsProductModules).values(data as any).returning();
    return result[0];
  }

  async removeModuleFromProduct(productId: string, moduleId: string): Promise<boolean> {
    const result = await db.delete(cmsProductModules).where(and(eq(cmsProductModules.productId, productId), eq(cmsProductModules.moduleId, moduleId))).returning();
    return result.length > 0;
  }

  async reorderProductModules(productId: string, moduleOrders: { moduleId: string; orderIndex: number }[]): Promise<void> {
    for (const order of moduleOrders) {
      await db.update(cmsProductModules).set({ orderIndex: order.orderIndex }).where(and(eq(cmsProductModules.productId, productId), eq(cmsProductModules.moduleId, order.moduleId)));
    }
  }

  async getProductModules(productId: string): Promise<any[]> {
    const links = await db.select().from(cmsProductModules)
      .where(eq(cmsProductModules.productId, productId))
      .orderBy(asc(cmsProductModules.orderIndex));
    
    if (links.length === 0) return [];
    const moduleIds = links.map(l => l.moduleId);
    const modules = await db.select().from(cmsModules).where(inArray(cmsModules.moduleId, moduleIds));
    const moduleMap = new Map(modules.map(m => [m.moduleId, m]));
    return links
      .map(link => {
        const mod = moduleMap.get(link.moduleId);
        return mod ? { ...mod, linkId: `${link.productId}-${link.moduleId}`, orderIndex: link.orderIndex, isRequired: link.isRequired } : null;
      })
      .filter(Boolean);
  }

  // CMS Product-Path Links
  async addPathToProduct(data: InsertCMSProductPath): Promise<CMSProductPath> {
    const result = await db.insert(cmsProductPaths).values(data as any).returning();
    return result[0];
  }

  async removePathFromProduct(productId: string, pathId: string): Promise<boolean> {
    const result = await db.delete(cmsProductPaths).where(and(eq(cmsProductPaths.productId, productId), eq(cmsProductPaths.pathId, pathId))).returning();
    return result.length > 0;
  }

  async reorderProductPaths(productId: string, pathOrders: { pathId: string; orderIndex: number }[]): Promise<void> {
    for (const order of pathOrders) {
      await db.update(cmsProductPaths).set({ orderIndex: order.orderIndex }).where(and(eq(cmsProductPaths.productId, productId), eq(cmsProductPaths.pathId, order.pathId)));
    }
  }

  async getProductPaths(productId: string): Promise<any[]> {
    const links = await db.select().from(cmsProductPaths)
      .where(eq(cmsProductPaths.productId, productId))
      .orderBy(asc(cmsProductPaths.orderIndex));
    
    if (links.length === 0) return [];

    const pathIds = links.map(l => l.pathId);
    const paths = await db.select().from(cmsLearningPaths).where(inArray(cmsLearningPaths.pathId, pathIds));
    const pathMap = new Map(paths.map(p => [p.pathId, p]));

    return links
      .map(link => {
        const path = pathMap.get(link.pathId);
        return path ? { ...path, linkId: `${link.productId}-${link.pathId}`, orderIndex: link.orderIndex } : null;
      })
      .filter(Boolean);
  }

  // CMS Module-Unit Links
  async addUnitToModule(data: InsertCMSModuleUnit): Promise<CMSModuleUnit> {
    const result = await db.insert(cmsModuleUnits).values(data as any).returning();
    return result[0];
  }

  async removeUnitFromModule(moduleId: string, unitId: string): Promise<boolean> {
    const result = await db.delete(cmsModuleUnits).where(and(eq(cmsModuleUnits.moduleId, moduleId), eq(cmsModuleUnits.unitId, unitId))).returning();
    return result.length > 0;
  }

  async reorderModuleUnits(moduleId: string, unitOrders: { unitId: string; orderIndex: number }[]): Promise<void> {
    for (const order of unitOrders) {
      await db.update(cmsModuleUnits).set({ orderIndex: order.orderIndex }).where(and(eq(cmsModuleUnits.moduleId, moduleId), eq(cmsModuleUnits.unitId, order.unitId)));
    }
  }

  async getModuleUnits(moduleId: string): Promise<any[]> {
    const links = await db.select().from(cmsModuleUnits)
      .where(eq(cmsModuleUnits.moduleId, moduleId))
      .orderBy(asc(cmsModuleUnits.orderIndex));
    
    if (links.length === 0) return [];
    const unitIds = links.map(l => l.unitId);
    const units = await db.select().from(cmsLearningUnits).where(inArray(cmsLearningUnits.unitId, unitIds));
    const unitMap = new Map(units.map(u => [u.unitId, u]));
    return links
      .map(link => {
        const unit = unitMap.get(link.unitId);
        return unit ? { ...unit, linkId: `${link.moduleId}-${link.unitId}`, orderIndex: link.orderIndex, isRequired: link.isRequired } : null;
      })
      .filter(Boolean);
  }

  // CMS Unit Blocks
  async getCMSUnitBlocks(unitId: string): Promise<CMSUnitBlock[]> {
    return await db.select().from(cmsUnitBlocks).where(eq(cmsUnitBlocks.unitId, unitId)).orderBy(asc(cmsUnitBlocks.orderIndex));
  }

  async createCMSUnitBlock(block: InsertCMSUnitBlock): Promise<CMSUnitBlock> {
    const result = await db.insert(cmsUnitBlocks).values(block as any).returning();
    return result[0];
  }

  async updateCMSUnitBlock(blockId: string, data: Partial<CMSUnitBlock>): Promise<CMSUnitBlock | undefined> {
    const result = await db.update(cmsUnitBlocks).set(data).where(eq(cmsUnitBlocks.blockId, blockId)).returning();
    return result[0];
  }

  async deleteCMSUnitBlock(blockId: string): Promise<boolean> {
    const result = await db.delete(cmsUnitBlocks).where(eq(cmsUnitBlocks.blockId, blockId)).returning();
    return result.length > 0;
  }

  // CMS Learning Paths
  async getCMSLearningPaths(): Promise<CMSLearningPath[]> {
    return await db.select().from(cmsLearningPaths).orderBy(desc(cmsLearningPaths.createdAt));
  }

  async getCMSLearningPath(pathId: string): Promise<CMSLearningPath | undefined> {
    const result = await db.select().from(cmsLearningPaths).where(eq(cmsLearningPaths.pathId, pathId)).limit(1);
    return result[0];
  }

  async createCMSLearningPath(path: InsertCMSLearningPath): Promise<CMSLearningPath> {
    const result = await db.insert(cmsLearningPaths).values(path as any).returning();
    return result[0];
  }

  async updateCMSLearningPath(pathId: string, data: Partial<CMSLearningPath>): Promise<CMSLearningPath | undefined> {
    const result = await db.update(cmsLearningPaths).set({ ...data, updatedAt: new Date() }).where(eq(cmsLearningPaths.pathId, pathId)).returning();
    return result[0];
  }

  async deleteCMSLearningPath(pathId: string): Promise<boolean> {
    // Clean up all join tables referencing this path
    await db.delete(cmsLearningPathUnits).where(eq(cmsLearningPathUnits.pathId, pathId));
    await db.delete(cmsPathAssessments).where(eq(cmsPathAssessments.pathId, pathId));
    await db.delete(cmsProductPaths).where(eq(cmsProductPaths.pathId, pathId));
    await db.delete(cmsPathProgress).where(eq(cmsPathProgress.pathId, pathId));
    const result = await db.delete(cmsLearningPaths).where(eq(cmsLearningPaths.pathId, pathId)).returning();
    return result.length > 0;
  }

  async getPathDependencies(pathId: string): Promise<{ progressCount: number; productCount: number }> {
    const progress = await db.select({ count: count() }).from(cmsPathProgress).where(eq(cmsPathProgress.pathId, pathId));
    const products = await db.select({ count: count() }).from(cmsProductPaths).where(eq(cmsProductPaths.pathId, pathId));
    return {
      progressCount: progress[0]?.count ?? 0,
      productCount: products[0]?.count ?? 0,
    };
  }

  async getPathUnits(pathId: string): Promise<any[]> {
    const links = await db.select().from(cmsLearningPathUnits)
      .where(eq(cmsLearningPathUnits.pathId, pathId))
      .orderBy(asc(cmsLearningPathUnits.orderIndex));
    
    const result = [];
    for (const link of links) {
      const unit = await this.getCMSLearningUnit(link.unitId);
      if (unit) {
        result.push({
          ...unit,
          linkId: link.id,
          orderIndex: link.orderIndex,
          isRequired: link.isRequired,
        });
      }
    }
    return result;
  }

  async addUnitToPath(data: { pathId: string; unitId: string; orderIndex: number; isRequired?: boolean }): Promise<any> {
    const result = await db.insert(cmsLearningPathUnits).values(data as any).returning();
    return result[0];
  }

  async removeUnitFromPath(pathId: string, unitId: string): Promise<boolean> {
    const result = await db.delete(cmsLearningPathUnits).where(
      and(eq(cmsLearningPathUnits.pathId, pathId), eq(cmsLearningPathUnits.unitId, unitId))
    ).returning();
    return result.length > 0;
  }

  async reorderPathUnits(pathId: string, unitOrders: { unitId: string; orderIndex: number }[]): Promise<void> {
    for (const order of unitOrders) {
      await db.update(cmsLearningPathUnits).set({ orderIndex: order.orderIndex }).where(and(eq(cmsLearningPathUnits.pathId, pathId), eq(cmsLearningPathUnits.unitId, order.unitId)));
    }
  }

  async getPublishedCMSPaths(): Promise<CMSLearningPath[]> {
    return await db.select().from(cmsLearningPaths).where(eq(cmsLearningPaths.status, "published")).orderBy(desc(cmsLearningPaths.publishedAt));
  }

  async getCMSPathWithProducts(pathId: string): Promise<any> {
    const path = await this.getCMSLearningPath(pathId);
    if (!path || path.status !== "published") return undefined;

    // Get units linked to this path (only published)
    const pathUnits = await db.select().from(cmsLearningPathUnits)
      .where(eq(cmsLearningPathUnits.pathId, pathId))
      .orderBy(asc(cmsLearningPathUnits.orderIndex));
    
    const units = [];
    for (const pu of pathUnits) {
      const unit = await db.select().from(cmsLearningUnits).where(and(eq(cmsLearningUnits.unitId, pu.unitId), eq(cmsLearningUnits.status, "published"))).limit(1);
      if (unit[0]) {
        // Blocks inherit visibility from published unit - no separate status on blocks
        const blocks = await db.select().from(cmsUnitBlocks).where(eq(cmsUnitBlocks.unitId, unit[0].unitId)).orderBy(asc(cmsUnitBlocks.orderIndex));
        units.push({ ...unit[0], blocks, orderIndex: pu.orderIndex, isRequired: pu.isRequired });
      }
    }

    return { ...path, units };
  }

  async getCMSUnitWithBlocks(unitId: string): Promise<any> {
    const unit = await this.getCMSLearningUnit(unitId);
    if (!unit) return undefined;

    const blocks = await this.getCMSUnitBlocks(unitId);
    return { ...unit, blocks };
  }

  // Unit "Used In" reverse lookups
  async getUnitUsedInModules(unitId: string): Promise<any[]> {
    const links = await db.select().from(cmsModuleUnits)
      .where(eq(cmsModuleUnits.unitId, unitId));
    const result = [];
    for (const link of links) {
      const mod = await db.select().from(cmsModules).where(eq(cmsModules.moduleId, link.moduleId)).limit(1);
      if (mod[0]) result.push(mod[0]);
    }
    return result;
  }

  async getUnitUsedInPaths(unitId: string): Promise<any[]> {
    const links = await db.select().from(cmsLearningPathUnits)
      .where(eq(cmsLearningPathUnits.unitId, unitId));
    const result = [];
    for (const link of links) {
      const path = await db.select().from(cmsLearningPaths).where(eq(cmsLearningPaths.pathId, link.pathId)).limit(1);
      if (path[0]) result.push(path[0]);
    }
    return result;
  }

  // CMS Assessments
  async getCMSAssessments(): Promise<CMSAssessment[]> {
    return await db.select().from(cmsAssessments).orderBy(desc(cmsAssessments.createdAt));
  }

  async getCMSAssessment(assessmentId: string): Promise<CMSAssessment | undefined> {
    const result = await db.select().from(cmsAssessments).where(eq(cmsAssessments.assessmentId, assessmentId)).limit(1);
    return result[0];
  }

  async createCMSAssessment(assessment: InsertCMSAssessment): Promise<CMSAssessment> {
    const result = await db.insert(cmsAssessments).values(assessment as any).returning();
    return result[0];
  }

  async updateCMSAssessment(assessmentId: string, data: Partial<CMSAssessment>): Promise<CMSAssessment | undefined> {
    const result = await db.update(cmsAssessments).set({ ...data, updatedAt: new Date() }).where(eq(cmsAssessments.assessmentId, assessmentId)).returning();
    return result[0];
  }

  async deleteCMSAssessment(assessmentId: string): Promise<boolean> {
    // Clean up question options for all questions in this assessment
    const questions = await db.select({ questionId: cmsAssessmentQuestions.questionId })
      .from(cmsAssessmentQuestions)
      .where(eq(cmsAssessmentQuestions.assessmentId, assessmentId));
    for (const q of questions) {
      await db.delete(cmsQuestionOptions).where(eq(cmsQuestionOptions.questionId, q.questionId));
    }
    // Clean up all join tables
    await db.delete(cmsAssessmentQuestions).where(eq(cmsAssessmentQuestions.assessmentId, assessmentId));
    await db.delete(cmsUnitAssessments).where(eq(cmsUnitAssessments.assessmentId, assessmentId));
    await db.delete(cmsPathAssessments).where(eq(cmsPathAssessments.assessmentId, assessmentId));
    await db.delete(assessmentAttempts).where(eq(assessmentAttempts.assessmentId, assessmentId));
    const result = await db.delete(cmsAssessments).where(eq(cmsAssessments.assessmentId, assessmentId)).returning();
    return result.length > 0;
  }

  async getAssessmentDependencies(assessmentId: string): Promise<{ attemptCount: number; unitCount: number; pathCount: number }> {
    const attempts = await db.select({ count: count() }).from(assessmentAttempts).where(eq(assessmentAttempts.assessmentId, assessmentId));
    const units = await db.select({ count: count() }).from(cmsUnitAssessments).where(eq(cmsUnitAssessments.assessmentId, assessmentId));
    const paths = await db.select({ count: count() }).from(cmsPathAssessments).where(eq(cmsPathAssessments.assessmentId, assessmentId));
    return {
      attemptCount: attempts[0]?.count ?? 0,
      unitCount: units[0]?.count ?? 0,
      pathCount: paths[0]?.count ?? 0,
    };
  }

  // CMS Unit-Assessment Links
  async getUnitAssessments(unitId: string): Promise<any[]> {
    const links = await db.select().from(cmsUnitAssessments)
      .where(eq(cmsUnitAssessments.unitId, unitId));
    
    const result = [];
    for (const link of links) {
      const assessment = await db.select().from(cmsAssessments).where(eq(cmsAssessments.assessmentId, link.assessmentId)).limit(1);
      if (assessment[0]) {
        result.push({
          ...assessment[0],
          linkId: `${link.unitId}-${link.assessmentId}`,
          assessmentPosition: link.assessmentPosition,
          isRequired: link.isRequired,
        });
      }
    }
    return result;
  }

  async addAssessmentToUnit(data: InsertCMSUnitAssessment): Promise<CMSUnitAssessment> {
    const result = await db.insert(cmsUnitAssessments).values(data as any).returning();
    return result[0];
  }

  async removeAssessmentFromUnit(unitId: string, assessmentId: string): Promise<boolean> {
    const result = await db.delete(cmsUnitAssessments).where(and(eq(cmsUnitAssessments.unitId, unitId), eq(cmsUnitAssessments.assessmentId, assessmentId))).returning();
    return result.length > 0;
  }

  // CMS Path-Assessment Links
  async getPathAssessments(pathId: string): Promise<any[]> {
    const links = await db.select().from(cmsPathAssessments)
      .where(eq(cmsPathAssessments.pathId, pathId))
      .orderBy(asc(cmsPathAssessments.orderIndex));
    
    const result = [];
    for (const link of links) {
      const assessment = await db.select().from(cmsAssessments).where(eq(cmsAssessments.assessmentId, link.assessmentId)).limit(1);
      if (assessment[0]) {
        result.push({
          ...assessment[0],
          linkId: link.id,
          mode: link.mode,
          requiredPass: link.requiredPass,
          orderIndex: link.orderIndex,
        });
      }
    }
    return result;
  }

  async addAssessmentToPath(data: InsertCMSPathAssessment): Promise<CMSPathAssessment> {
    const result = await db.insert(cmsPathAssessments).values(data as any).returning();
    return result[0];
  }

  async removeAssessmentFromPath(pathId: string, assessmentId: string): Promise<boolean> {
    const result = await db.delete(cmsPathAssessments).where(and(eq(cmsPathAssessments.pathId, pathId), eq(cmsPathAssessments.assessmentId, assessmentId))).returning();
    return result.length > 0;
  }

  // CMS Product Taxonomy Links
  async getProductTopics(productId: string): Promise<CMSTopic[]> {
    const links = await db.select().from(cmsProductTopics).where(eq(cmsProductTopics.productId, productId));
    if (links.length === 0) return [];
    const topicIds = links.map(l => l.topicId);
    return db.select().from(cmsTopics).where(inArray(cmsTopics.topicId, topicIds));
  }

  async getAllProductTopicLinks(): Promise<{ productId: string; topicId: string }[]> {
    const links = await db.select({
      productId: cmsProductTopics.productId,
      topicId: cmsProductTopics.topicId,
    }).from(cmsProductTopics);
    return links;
  }

  async getAllProductSkillLinks(): Promise<{ productId: string; skillId: string }[]> {
    const result = await db.selectDistinct({
      productId: cmsProductModules.productId,
      skillId: cmsUnitSkills.skillId,
    })
    .from(cmsProductModules)
    .innerJoin(cmsModuleUnits, eq(cmsProductModules.moduleId, cmsModuleUnits.moduleId))
    .innerJoin(cmsUnitSkills, eq(cmsModuleUnits.unitId, cmsUnitSkills.unitId));
    
    return result;
  }

  async addTopicToProduct(productId: string, topicId: string): Promise<any> {
    const result = await db.insert(cmsProductTopics).values({ productId, topicId } as any).returning();
    return result[0];
  }

  async removeTopicFromProduct(productId: string, topicId: string): Promise<boolean> {
    const result = await db.delete(cmsProductTopics).where(and(eq(cmsProductTopics.productId, productId), eq(cmsProductTopics.topicId, topicId))).returning();
    return result.length > 0;
  }

  async getProductPersonas(productId: string): Promise<CMSRolePersona[]> {
    const links = await db.select().from(cmsProductPersonas).where(eq(cmsProductPersonas.productId, productId));
    if (links.length === 0) return [];
    const personaIds = links.map(l => l.personaId);
    return db.select().from(cmsRolePersonas).where(inArray(cmsRolePersonas.personaId, personaIds));
  }

  async addPersonaToProduct(productId: string, personaId: string): Promise<any> {
    const result = await db.insert(cmsProductPersonas).values({ productId, personaId } as any).returning();
    return result[0];
  }

  async removePersonaFromProduct(productId: string, personaId: string): Promise<boolean> {
    const result = await db.delete(cmsProductPersonas).where(and(eq(cmsProductPersonas.productId, productId), eq(cmsProductPersonas.personaId, personaId))).returning();
    return result.length > 0;
  }

  // CMS Product FAQs
  async getProductFaqs(productId: string): Promise<CMSFaq[]> {
    const links = await db.select().from(cmsProductFaqs).where(eq(cmsProductFaqs.productId, productId)).orderBy(cmsProductFaqs.orderIndex);
    if (links.length === 0) return [];
    const faqIds = links.map(l => l.faqId);
    const faqs = await db.select().from(cmsFaqs).where(inArray(cmsFaqs.faqId, faqIds));
    const faqMap = new Map(faqs.map(f => [f.faqId, f]));
    return links.map(l => faqMap.get(l.faqId)).filter(Boolean) as CMSFaq[];
  }

  async addFaqToProduct(productId: string, faqId: string, orderIndex: number): Promise<any> {
    const result = await db.insert(cmsProductFaqs).values({ productId, faqId, orderIndex } as any).returning();
    return result[0];
  }

  async removeFaqFromProduct(productId: string, faqId: string): Promise<boolean> {
    const result = await db.delete(cmsProductFaqs).where(and(eq(cmsProductFaqs.productId, productId), eq(cmsProductFaqs.faqId, faqId))).returning();
    return result.length > 0;
  }

  // CMS Product Features
  async getProductFeatures(productId: string): Promise<CMSFeature[]> {
    const links = await db.select().from(cmsProductFeatures).where(eq(cmsProductFeatures.productId, productId)).orderBy(cmsProductFeatures.orderIndex);
    if (links.length === 0) return [];
    const featureIds = links.map(l => l.featureId);
    const features = await db.select().from(cmsFeatures).where(inArray(cmsFeatures.featureId, featureIds));
    const featureMap = new Map(features.map(f => [f.featureId, f]));
    return links.map(l => featureMap.get(l.featureId)).filter(Boolean) as CMSFeature[];
  }

  async addFeatureToProduct(productId: string, featureId: string, orderIndex: number): Promise<any> {
    const result = await db.insert(cmsProductFeatures).values({ productId, featureId, orderIndex } as any).returning();
    return result[0];
  }

  async removeFeatureFromProduct(productId: string, featureId: string): Promise<boolean> {
    const result = await db.delete(cmsProductFeatures).where(and(eq(cmsProductFeatures.productId, productId), eq(cmsProductFeatures.featureId, featureId))).returning();
    return result.length > 0;
  }

  // CMS Knowledge - Delete Glossary & Feature
  async deleteCMSGlossaryTerm(termId: string): Promise<boolean> {
    const result = await db.delete(cmsGlossaryTerms).where(eq(cmsGlossaryTerms.termId, termId)).returning();
    return result.length > 0;
  }

  async deleteCMSFeature(featureId: string): Promise<boolean> {
    const result = await db.delete(cmsFeatures).where(eq(cmsFeatures.featureId, featureId)).returning();
    return result.length > 0;
  }

  // CMS Unit Taxonomy Links
  async getUnitSkills(unitId: string): Promise<any[]> {
    const links = await db.select().from(cmsUnitSkills).where(eq(cmsUnitSkills.unitId, unitId));
    const result = [];
    for (const link of links) {
      const skill = await db.select().from(cmsSkills).where(eq(cmsSkills.skillId, link.skillId)).limit(1);
      if (skill[0]) result.push({ ...skill[0], proficiencyLevel: link.proficiencyLevel });
    }
    return result;
  }

  async addSkillToUnit(unitId: string, skillId: string, proficiencyLevel?: string): Promise<any> {
    const result = await db.insert(cmsUnitSkills).values({ unitId, skillId, proficiencyLevel } as any).returning();
    return result[0];
  }

  async removeSkillFromUnit(unitId: string, skillId: string): Promise<boolean> {
    const result = await db.delete(cmsUnitSkills).where(and(eq(cmsUnitSkills.unitId, unitId), eq(cmsUnitSkills.skillId, skillId))).returning();
    return result.length > 0;
  }

  async getUnitTopics(unitId: string): Promise<CMSTopic[]> {
    const links = await db.select().from(cmsUnitTopics).where(eq(cmsUnitTopics.unitId, unitId));
    const result = [];
    for (const link of links) {
      const topic = await db.select().from(cmsTopics).where(eq(cmsTopics.topicId, link.topicId)).limit(1);
      if (topic[0]) result.push(topic[0]);
    }
    return result;
  }

  async addTopicToUnit(unitId: string, topicId: string): Promise<any> {
    const result = await db.insert(cmsUnitTopics).values({ unitId, topicId } as any).returning();
    return result[0];
  }

  async removeTopicFromUnit(unitId: string, topicId: string): Promise<boolean> {
    const result = await db.delete(cmsUnitTopics).where(and(eq(cmsUnitTopics.unitId, unitId), eq(cmsUnitTopics.topicId, topicId))).returning();
    return result.length > 0;
  }

  // CMS Knowledge Base - Unit FAQs Links
  async getUnitFaqs(unitId: string): Promise<any[]> {
    const links = await db.select().from(cmsUnitFaqs).where(eq(cmsUnitFaqs.unitId, unitId)).orderBy(asc(cmsUnitFaqs.orderIndex));
    const result = [];
    for (const link of links) {
      const faq = await db.select().from(cmsFaqs).where(eq(cmsFaqs.faqId, link.faqId)).limit(1);
      if (faq[0]) result.push({ ...faq[0], orderIndex: link.orderIndex });
    }
    return result;
  }

  async addFaqToUnit(unitId: string, faqId: string, orderIndex: number): Promise<any> {
    const result = await db.insert(cmsUnitFaqs).values({ unitId, faqId, orderIndex } as any).returning();
    return result[0];
  }

  async removeFaqFromUnit(unitId: string, faqId: string): Promise<boolean> {
    const result = await db.delete(cmsUnitFaqs).where(and(eq(cmsUnitFaqs.unitId, unitId), eq(cmsUnitFaqs.faqId, faqId))).returning();
    return result.length > 0;
  }

  // CMS Unit Prerequisites
  async getUnitPrerequisites(unitId: string): Promise<any[]> {
    const links = await db.select().from(cmsUnitPrerequisites).where(eq(cmsUnitPrerequisites.unitId, unitId));
    const result = [];
    for (const link of links) {
      const unit = await db.select().from(cmsLearningUnits).where(eq(cmsLearningUnits.unitId, link.prerequisiteUnitId)).limit(1);
      if (unit[0]) result.push({ ...unit[0], isRequired: link.isRequired, linkId: link.id });
    }
    return result;
  }

  async addPrerequisiteToUnit(unitId: string, prerequisiteUnitId: string, isRequired: boolean = true): Promise<any> {
    const result = await db.insert(cmsUnitPrerequisites).values({ unitId, prerequisiteUnitId, isRequired } as any).returning();
    return result[0];
  }

  async removePrerequisiteFromUnit(unitId: string, prerequisiteUnitId: string): Promise<boolean> {
    const result = await db.delete(cmsUnitPrerequisites).where(
      and(eq(cmsUnitPrerequisites.unitId, unitId), eq(cmsUnitPrerequisites.prerequisiteUnitId, prerequisiteUnitId))
    ).returning();
    return result.length > 0;
  }

  // CMS Questions
  async getCMSQuestions(): Promise<CMSQuestion[]> {
    return await db.select().from(cmsQuestions).orderBy(desc(cmsQuestions.createdAt));
  }

  async getCMSQuestion(questionId: string): Promise<CMSQuestion | undefined> {
    const result = await db.select().from(cmsQuestions).where(eq(cmsQuestions.questionId, questionId)).limit(1);
    return result[0];
  }

  async createCMSQuestion(question: InsertCMSQuestion): Promise<CMSQuestion> {
    const result = await db.insert(cmsQuestions).values(question as any).returning();
    return result[0];
  }

  async updateCMSQuestion(questionId: string, data: Partial<CMSQuestion>): Promise<CMSQuestion | undefined> {
    const result = await db.update(cmsQuestions).set(data).where(eq(cmsQuestions.questionId, questionId)).returning();
    return result[0];
  }

  async deleteCMSQuestion(questionId: string): Promise<boolean> {
    await db.delete(cmsQuestionOptions).where(eq(cmsQuestionOptions.questionId, questionId));
    await db.delete(cmsAssessmentQuestions).where(eq(cmsAssessmentQuestions.questionId, questionId));
    const result = await db.delete(cmsQuestions).where(eq(cmsQuestions.questionId, questionId)).returning();
    return result.length > 0;
  }

  // CMS Question Options
  async getCMSQuestionOptions(questionId: string): Promise<CMSQuestionOption[]> {
    return await db.select().from(cmsQuestionOptions).where(eq(cmsQuestionOptions.questionId, questionId)).orderBy(asc(cmsQuestionOptions.orderIndex));
  }

  async createCMSQuestionOption(option: InsertCMSQuestionOption): Promise<CMSQuestionOption> {
    const result = await db.insert(cmsQuestionOptions).values(option as any).returning();
    return result[0];
  }

  async updateCMSQuestionOption(optionId: string, data: Partial<CMSQuestionOption>): Promise<CMSQuestionOption | undefined> {
    const result = await db.update(cmsQuestionOptions).set(data).where(eq(cmsQuestionOptions.optionId, optionId)).returning();
    return result[0];
  }

  async deleteCMSQuestionOption(optionId: string): Promise<boolean> {
    const result = await db.delete(cmsQuestionOptions).where(eq(cmsQuestionOptions.optionId, optionId)).returning();
    return result.length > 0;
  }

  // CMS Assessment-Question Links
  async getAssessmentQuestions(assessmentId: string): Promise<any[]> {
    const links = await db.select().from(cmsAssessmentQuestions)
      .where(eq(cmsAssessmentQuestions.assessmentId, assessmentId))
      .orderBy(asc(cmsAssessmentQuestions.orderIndex));
    
    const result = [];
    for (const link of links) {
      const question = await db.select().from(cmsQuestions).where(eq(cmsQuestions.questionId, link.questionId)).limit(1);
      if (question[0]) {
        const options = await this.getCMSQuestionOptions(link.questionId);
        result.push({
          ...question[0],
          options,
          linkId: `${link.assessmentId}-${link.questionId}`,
          orderIndex: link.orderIndex,
        });
      }
    }
    return result;
  }

  async addQuestionToAssessment(data: { assessmentId: string; questionId: string; orderIndex: number }): Promise<any> {
    const result = await db.insert(cmsAssessmentQuestions).values(data as any).returning();
    return result[0];
  }

  async removeQuestionFromAssessment(assessmentId: string, questionId: string): Promise<boolean> {
    const result = await db.delete(cmsAssessmentQuestions).where(
      and(eq(cmsAssessmentQuestions.assessmentId, assessmentId), eq(cmsAssessmentQuestions.questionId, questionId))
    ).returning();
    return result.length > 0;
  }

  // Assessment Attempts (Learner)
  async getAssessmentAttempts(userId: string, assessmentId: string): Promise<AssessmentAttempt[]> {
    return await db.select().from(assessmentAttempts)
      .where(and(eq(assessmentAttempts.userId, userId), eq(assessmentAttempts.assessmentId, assessmentId)))
      .orderBy(desc(assessmentAttempts.startedAt));
  }

  async getAssessmentAttempt(attemptId: string): Promise<AssessmentAttempt | undefined> {
    const result = await db.select().from(assessmentAttempts).where(eq(assessmentAttempts.attemptId, attemptId)).limit(1);
    return result[0];
  }

  async createAssessmentAttempt(attempt: InsertAssessmentAttempt): Promise<AssessmentAttempt> {
    // Get attempt count for this user/assessment
    const existing = await this.getAssessmentAttempts(attempt.userId, attempt.assessmentId);
    const attemptNumber = existing.length + 1;
    
    const result = await db.insert(assessmentAttempts).values({
      ...attempt,
      attemptNumber,
    } as any).returning();
    return result[0];
  }

  async updateAssessmentAttempt(attemptId: string, data: Partial<AssessmentAttempt>): Promise<AssessmentAttempt | undefined> {
    const result = await db.update(assessmentAttempts).set(data).where(eq(assessmentAttempts.attemptId, attemptId)).returning();
    return result[0];
  }

  async submitAssessmentAttempt(attemptId: string, answers: Record<string, string>): Promise<AssessmentAttempt | undefined> {
    const attempt = await this.getAssessmentAttempt(attemptId);
    if (!attempt) return undefined;

    const assessment = await this.getCMSAssessment(attempt.assessmentId);
    if (!assessment) return undefined;

    // Get questions with options to calculate score
    const questions = await this.getAssessmentQuestions(attempt.assessmentId);
    
    let score = 0;
    let maxScore = 0;
    let needsManualReview = false;
    
    for (const question of questions) {
      const points = question.points || 1;
      maxScore += points;
      
      const answer = answers[question.questionId];
      if (!answer) continue;

      const qType = question.questionType as string;
      const meta = (question.metadata || {}) as Record<string, any>;

      if (qType === "fill_blank") {
        // Exact match (case-insensitive) against blankAnswer or acceptableAnswers
        const acceptable: string[] = meta.acceptableAnswers
          ? meta.acceptableAnswers.map((a: string) => a.trim().toLowerCase())
          : meta.blankAnswer
            ? [meta.blankAnswer.trim().toLowerCase()]
            : [];
        if (acceptable.includes(answer.trim().toLowerCase())) {
          score += points;
        }
      } else if (qType === "matching") {
        // answer should be JSON-encoded array of { left, right } pairs
        try {
          const submittedPairs: { left: string; right: string }[] =
            typeof answer === "string" ? JSON.parse(answer) : answer;
          const correctPairs: { left: string; right: string }[] = meta.matchPairs || [];
          // Count correct pair matches
          let correctCount = 0;
          for (const cp of correctPairs) {
            const found = submittedPairs.find(
              (sp) =>
                sp.left?.trim().toLowerCase() === cp.left?.trim().toLowerCase() &&
                sp.right?.trim().toLowerCase() === cp.right?.trim().toLowerCase()
            );
            if (found) correctCount++;
          }
          if (correctPairs.length > 0) {
            score += Math.round((correctCount / correctPairs.length) * points);
          }
        } catch {
          // malformed answer — 0 points
        }
      } else if (qType === "short_answer") {
        // Short-answer requires manual grading by default
        const gradingMode = meta.gradingMode || "manual";
        if (gradingMode === "exact" && meta.modelAnswer) {
          if (answer.trim().toLowerCase() === meta.modelAnswer.trim().toLowerCase()) {
            score += points;
          }
        } else {
          // Manual grading — flag the attempt for review
          needsManualReview = true;
        }
      } else if (qType === "multi_choice") {
        // Multi-choice: compare set of selected IDs against set of correct IDs
        const selectedIds = answer.split(",").map((s: string) => s.trim()).filter(Boolean);
        const correctIds = question.options
          .filter((opt: any) => opt.isCorrect)
          .map((opt: any) => opt.optionId);
        // Full credit only if sets match exactly
        const allCorrectSelected = correctIds.every((id: string) => selectedIds.includes(id));
        const noExtraSelected = selectedIds.every((id: string) => correctIds.includes(id));
        if (allCorrectSelected && noExtraSelected && correctIds.length > 0) {
          score += points;
        }
      } else if (qType === "true_false") {
        // True/False: answer could be optionId OR text ("true"/"false")
        const correctOption = question.options.find((opt: any) => opt.isCorrect);
        if (correctOption) {
          if (correctOption.optionId === answer) {
            score += points;
          } else {
            // Fallback: match by option text for legacy answers stored as "true"/"false"
            const matchedOption = question.options.find(
              (opt: any) => opt.optionText?.toLowerCase() === answer?.toLowerCase()
            );
            if (matchedOption && matchedOption.isCorrect) {
              score += points;
            }
          }
        }
      } else {
        // Option-based: single_choice
        const selectedOptionId = answer;
        if (selectedOptionId) {
          const correctOption = question.options.find((opt: any) => opt.isCorrect);
          if (correctOption && correctOption.optionId === selectedOptionId) {
            score += points;
          }
        }
      }
    }

    const percentScore = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
    const passed = assessment.passScorePercent ? percentScore >= assessment.passScorePercent : true;
    const startedAt = attempt.startedAt ? new Date(attempt.startedAt) : new Date();
    const timeSpentSecs = Math.round((new Date().getTime() - startedAt.getTime()) / 1000);

    return await this.updateAssessmentAttempt(attemptId, {
      status: needsManualReview ? "needs_review" : "submitted",
      answers,
      score,
      maxScore,
      percentScore,
      passed,
      submittedAt: new Date(),
      timeSpentSecs,
    });
  }

  // Fisher-Yates shuffle for unbiased randomization
  private fisherYatesShuffle<T>(arr: T[]): T[] {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  async getAssessmentWithQuestionsForLearner(assessmentId: string, questionSnapshot?: string[]): Promise<any> {
    const assessment = await this.getCMSAssessment(assessmentId);
    if (!assessment || assessment.status !== "published") return undefined;

    let questions = await this.getAssessmentQuestions(assessmentId);

    // If a snapshot of question IDs is provided (from an existing attempt), filter to only those questions
    if (questionSnapshot && questionSnapshot.length > 0) {
      const snapshotSet = new Set(questionSnapshot);
      questions = questions.filter((q: any) => snapshotSet.has(q.questionId));
    } else if (assessment.questionPoolSize && assessment.questionPoolSize > 0 && assessment.questionPoolSize < questions.length) {
      // Select a random subset from the full pool
      questions = this.fisherYatesShuffle(questions).slice(0, assessment.questionPoolSize);
    }
    
    // Remove correct answers for learner view, but include metadata needed for matching/fill_blank UI
    const questionsForLearner = questions.map((q: any) => {
      const meta = (q.metadata || {}) as Record<string, any>;
      let learnerMetadata: Record<string, any> = {};

      if (q.questionType === "matching" && meta.matchPairs) {
        // Send left items and shuffled right items (don't reveal pairings)
        const leftItems = meta.matchPairs.map((p: any) => p.left);
        const rightItems = this.fisherYatesShuffle(meta.matchPairs.map((p: any) => p.right));
        learnerMetadata = { leftItems, rightItems };
      }
      // For fill_blank: don't send answer data, the input field is enough
      // For short_answer: don't send model answer

      return {
        questionId: q.questionId,
        questionType: q.questionType,
        questionText: q.questionText,
        points: q.points,
        orderIndex: q.orderIndex,
        metadata: learnerMetadata,
        options: q.options.map((opt: any) => ({
          optionId: opt.optionId,
          optionText: opt.optionText,
          orderIndex: opt.orderIndex,
          // Don't include isCorrect for learner
        })),
      };
    });

    // Shuffle if configured
    if (assessment.shuffleQuestions) {
      const shuffled = this.fisherYatesShuffle(questionsForLearner);
      questionsForLearner.length = 0;
      questionsForLearner.push(...shuffled);
    }
    if (assessment.shuffleOptions) {
      questionsForLearner.forEach((q: any) => {
        q.options = this.fisherYatesShuffle(q.options);
      });
    }

    return {
      ...assessment,
      questions: questionsForLearner,
    };
  }

  // CMS Certifications
  async getCMSCertifications(): Promise<CMSCertification[]> {
    return await db.select().from(cmsCertifications).orderBy(desc(cmsCertifications.createdAt));
  }

  async getCMSCertification(certId: string): Promise<CMSCertification | undefined> {
    const result = await db.select().from(cmsCertifications).where(eq(cmsCertifications.certId, certId)).limit(1);
    return result[0];
  }

  async createCMSCertification(cert: InsertCMSCertification): Promise<CMSCertification> {
    const result = await db.insert(cmsCertifications).values(cert as any).returning();
    return result[0];
  }

  async updateCMSCertification(certId: string, data: Partial<CMSCertification>): Promise<CMSCertification | undefined> {
    const result = await db.update(cmsCertifications).set({ ...data, updatedAt: new Date() }).where(eq(cmsCertifications.certId, certId)).returning();
    return result[0];
  }

  async deleteCMSCertification(certId: string): Promise<boolean> {
    await db.delete(cmsCertificationRules).where(eq(cmsCertificationRules.certId, certId));
    const result = await db.delete(cmsCertifications).where(eq(cmsCertifications.certId, certId)).returning();
    return result.length > 0;
  }

  async getCertificationDependencies(certId: string): Promise<{ issuedCount: number }> {
    const issued = await db.select({ count: count() }).from(issuedCertifications).where(eq(issuedCertifications.certId, certId));
    return { issuedCount: issued[0]?.count ?? 0 };
  }

  // CMS Badges
  async getCMSBadges(): Promise<(CMSBadge & { rules: { ruleType: string; ruleParams: any }[] })[]> {
    const badges = await db.select().from(cmsBadges).orderBy(desc(cmsBadges.createdAt));
    if (badges.length === 0) return [];
    const badgeIds = badges.map(b => b.badgeId);
    const allRules = await db.select().from(cmsBadgeRules).where(inArray(cmsBadgeRules.badgeId, badgeIds));
    const rulesMap = new Map<string, { ruleType: string; ruleParams: any }[]>();
    for (const rule of allRules) {
      if (!rulesMap.has(rule.badgeId)) rulesMap.set(rule.badgeId, []);
      rulesMap.get(rule.badgeId)!.push({ ruleType: rule.ruleType, ruleParams: rule.ruleParams });
    }
    return badges.map(b => ({ ...b, rules: rulesMap.get(b.badgeId) || [] }));
  }

  async getCMSBadge(badgeId: string): Promise<CMSBadge | undefined> {
    const result = await db.select().from(cmsBadges).where(eq(cmsBadges.badgeId, badgeId)).limit(1);
    return result[0];
  }

  async createCMSBadge(badge: InsertCMSBadge): Promise<CMSBadge> {
    const result = await db.insert(cmsBadges).values(badge as any).returning();
    return result[0];
  }

  async updateCMSBadge(badgeId: string, data: Partial<CMSBadge>): Promise<CMSBadge | undefined> {
    const result = await db.update(cmsBadges).set({ ...data, updatedAt: new Date() }).where(eq(cmsBadges.badgeId, badgeId)).returning();
    return result[0];
  }

  async deleteCMSBadge(badgeId: string): Promise<boolean> {
    await db.delete(cmsBadgeRules).where(eq(cmsBadgeRules.badgeId, badgeId));
    const result = await db.delete(cmsBadges).where(eq(cmsBadges.badgeId, badgeId)).returning();
    return result.length > 0;
  }

  async getBadgeDependencies(badgeId: string): Promise<{ issuedCount: number }> {
    const issued = await db.select({ count: count() }).from(issuedBadges).where(eq(issuedBadges.badgeId, badgeId));
    return { issuedCount: issued[0]?.count ?? 0 };
  }

  // CMS Taxonomy - Topics
  async getCMSTopics(): Promise<CMSTopic[]> {
    return await db.select().from(cmsTopics).orderBy(cmsTopics.name);
  }

  async createCMSTopic(topic: InsertCMSTopic): Promise<CMSTopic> {
    const result = await db.insert(cmsTopics).values(topic as any).returning();
    return result[0];
  }

  async updateCMSTopic(topicId: string, data: Partial<CMSTopic>): Promise<CMSTopic | undefined> {
    const result = await db.update(cmsTopics).set(data).where(eq(cmsTopics.topicId, topicId)).returning();
    return result[0];
  }

  async deleteCMSTopic(topicId: string): Promise<boolean> {
    // Clean up join tables first
    await db.delete(cmsProductTopics).where(eq(cmsProductTopics.topicId, topicId));
    await db.delete(cmsUnitTopics).where(eq(cmsUnitTopics.topicId, topicId));
    const result = await db.delete(cmsTopics).where(eq(cmsTopics.topicId, topicId)).returning();
    return result.length > 0;
  }

  // CMS Taxonomy - Skills
  async getCMSSkills(): Promise<CMSSkill[]> {
    return await db.select().from(cmsSkills).orderBy(cmsSkills.name);
  }

  async createCMSSkill(skill: InsertCMSSkill): Promise<CMSSkill> {
    const result = await db.insert(cmsSkills).values(skill as any).returning();
    return result[0];
  }

  async updateCMSSkill(skillId: string, data: Partial<CMSSkill>): Promise<CMSSkill | undefined> {
    const result = await db.update(cmsSkills).set(data).where(eq(cmsSkills.skillId, skillId)).returning();
    return result[0];
  }

  async deleteCMSSkill(skillId: string): Promise<boolean> {
    // Clean up join tables first
    await db.delete(cmsUnitSkills).where(eq(cmsUnitSkills.skillId, skillId));
    const result = await db.delete(cmsSkills).where(eq(cmsSkills.skillId, skillId)).returning();
    return result.length > 0;
  }

  // CMS Taxonomy - Skill Categories
  async getCMSSkillCategories(): Promise<CMSSkillCategory[]> {
    return await db.select().from(cmsSkillCategories).orderBy(cmsSkillCategories.name);
  }

  async createCMSSkillCategory(category: InsertCMSSkillCategory): Promise<CMSSkillCategory> {
    const result = await db.insert(cmsSkillCategories).values(category as any).returning();
    return result[0];
  }

  async deleteCMSSkillCategory(categoryId: string): Promise<boolean> {
    // Unlink skills from this category but don't delete them
    await db.update(cmsSkills).set({ categoryId: null }).where(eq(cmsSkills.categoryId, categoryId));
    const result = await db.delete(cmsSkillCategories).where(eq(cmsSkillCategories.categoryId, categoryId)).returning();
    return result.length > 0;
  }

  // CMS Taxonomy - Role Personas
  async getCMSRolePersonas(): Promise<CMSRolePersona[]> {
    return await db.select().from(cmsRolePersonas).orderBy(cmsRolePersonas.name);
  }

  async createCMSRolePersona(persona: InsertCMSRolePersona): Promise<CMSRolePersona> {
    const result = await db.insert(cmsRolePersonas).values(persona as any).returning();
    return result[0];
  }

  async deleteCMSRolePersona(personaId: string): Promise<boolean> {
    // Clean up join tables first
    await db.delete(cmsProductPersonas).where(eq(cmsProductPersonas.personaId, personaId));
    const result = await db.delete(cmsRolePersonas).where(eq(cmsRolePersonas.personaId, personaId)).returning();
    return result.length > 0;
  }

  // CMS Knowledge - FAQs
  async getCMSFaqs(): Promise<CMSFaq[]> {
    return await db.select().from(cmsFaqs).orderBy(desc(cmsFaqs.createdAt));
  }

  async createCMSFaq(faq: InsertCMSFaq): Promise<CMSFaq> {
    const result = await db.insert(cmsFaqs).values(faq as any).returning();
    return result[0];
  }

  async updateCMSFaq(faqId: string, data: Partial<CMSFaq>): Promise<CMSFaq | undefined> {
    const result = await db.update(cmsFaqs).set({ ...data, updatedAt: new Date() }).where(eq(cmsFaqs.faqId, faqId)).returning();
    return result[0];
  }

  async deleteCMSFaq(faqId: string): Promise<boolean> {
    const result = await db.delete(cmsFaqs).where(eq(cmsFaqs.faqId, faqId)).returning();
    return result.length > 0;
  }

  // CMS Knowledge - Glossary Terms
  async getCMSGlossaryTerms(): Promise<CMSGlossaryTerm[]> {
    return await db.select().from(cmsGlossaryTerms).orderBy(cmsGlossaryTerms.term);
  }

  async createCMSGlossaryTerm(term: InsertCMSGlossaryTerm): Promise<CMSGlossaryTerm> {
    const result = await db.insert(cmsGlossaryTerms).values(term as any).returning();
    return result[0];
  }

  async updateCMSGlossaryTerm(termId: string, data: Partial<CMSGlossaryTerm>): Promise<CMSGlossaryTerm | undefined> {
    const result = await db.update(cmsGlossaryTerms).set({ ...data, updatedAt: new Date() }).where(eq(cmsGlossaryTerms.termId, termId)).returning();
    return result[0];
  }

  // CMS Knowledge - Features  
  async getCMSFeatures(): Promise<CMSFeature[]> {
    return await db.select().from(cmsFeatures).orderBy(desc(cmsFeatures.createdAt));
  }

  async createCMSFeature(feature: InsertCMSFeature): Promise<CMSFeature> {
    const result = await db.insert(cmsFeatures).values(feature as any).returning();
    return result[0];
  }

  async updateCMSFeature(featureId: string, data: Partial<CMSFeature>): Promise<CMSFeature | undefined> {
    const result = await db.update(cmsFeatures).set({ ...data, updatedAt: new Date() }).where(eq(cmsFeatures.featureId, featureId)).returning();
    return result[0];
  }

  // CMS Workflow Events
  async logCMSWorkflowEvent(event: InsertCMSWorkflowEvent): Promise<CMSWorkflowEvent> {
    const result = await db.insert(cmsWorkflowEvents).values(event as any).returning();
    return result[0];
  }

  async getCMSWorkflowEvents(entityType?: string, entityId?: string): Promise<CMSWorkflowEvent[]> {
    if (entityType && entityId) {
      return await db.select().from(cmsWorkflowEvents).where(and(eq(cmsWorkflowEvents.entityType, entityType), eq(cmsWorkflowEvents.entityId, entityId))).orderBy(desc(cmsWorkflowEvents.createdAt));
    }
    return await db.select().from(cmsWorkflowEvents).orderBy(desc(cmsWorkflowEvents.createdAt)).limit(100);
  }

  // CMS Dashboard Stats
  async getCMSDashboardStats(): Promise<CMSDashboardStats> {
    const allProducts = await this.getCMSProducts();
    const allModules = await this.getCMSModules();
    const allUnits = await this.getCMSLearningUnits();
    const allPaths = await this.getCMSLearningPaths();
    const allAssessments = await this.getCMSAssessments();

    const allContent = [...allProducts, ...allModules, ...allUnits, ...allPaths, ...allAssessments];

    return {
      totalProducts: allProducts.length,
      totalModules: allModules.length,
      totalUnits: allUnits.length,
      totalPaths: allPaths.length,
      totalAssessments: allAssessments.length,
      draftCount: allContent.filter(c => c.status === "draft").length,
      publishedCount: allContent.filter(c => c.status === "published").length,
      inReviewCount: allContent.filter(c => c.status === "in_review").length,
    };
  }

  // CMS Status Update (with workflow logging)
  async updateCMSEntityStatus(entityType: string, entityId: string, newStatus: CMSStatus, userId?: string, notes?: string): Promise<void> {
    let currentStatus: CMSStatus | undefined;
    let entitySnapshot: Record<string, any> | undefined;
    let entityTitle = "";

    if (entityType === "product") {
      const product = await this.getCMSProduct(entityId);
      currentStatus = product?.status as CMSStatus;
      entityTitle = product?.title || "";
      entitySnapshot = product ? { ...product } : undefined;
      const newVersionNo = newStatus === "published" ? (product?.versionNo || 0) + 1 : product?.versionNo;
      await this.updateCMSProduct(entityId, { 
        status: newStatus, 
        publishedAt: newStatus === "published" ? new Date() : undefined,
        versionNo: newVersionNo
      });
    } else if (entityType === "module") {
      const mod = await this.getCMSModule(entityId);
      currentStatus = mod?.status as CMSStatus;
      entityTitle = mod?.title || "";
      entitySnapshot = mod ? { ...mod } : undefined;
      const newVersionNo = newStatus === "published" ? (mod?.versionNo || 0) + 1 : mod?.versionNo;
      await this.updateCMSModule(entityId, { 
        status: newStatus, 
        publishedAt: newStatus === "published" ? new Date() : undefined,
        versionNo: newVersionNo
      });
    } else if (entityType === "unit") {
      const unit = await this.getCMSLearningUnit(entityId);
      currentStatus = unit?.status as CMSStatus;
      entityTitle = unit?.title || "";
      entitySnapshot = unit ? { ...unit } : undefined;
      const newVersionNo = newStatus === "published" ? (unit?.versionNo || 0) + 1 : unit?.versionNo;
      await this.updateCMSLearningUnit(entityId, { 
        status: newStatus, 
        publishedAt: newStatus === "published" ? new Date() : undefined,
        versionNo: newVersionNo
      });
    } else if (entityType === "path") {
      const path = await this.getCMSLearningPath(entityId);
      currentStatus = path?.status as CMSStatus;
      entityTitle = path?.title || "";
      entitySnapshot = path ? { ...path } : undefined;
      const newVersionNo = newStatus === "published" ? (path?.versionNo || 0) + 1 : path?.versionNo;
      await this.updateCMSLearningPath(entityId, { 
        status: newStatus, 
        publishedAt: newStatus === "published" ? new Date() : undefined,
        versionNo: newVersionNo
      });
    } else if (entityType === "assessment") {
      const assessment = await this.getCMSAssessment(entityId);
      currentStatus = assessment?.status as CMSStatus;
      entityTitle = assessment?.title || "";
      entitySnapshot = assessment ? { ...assessment } : undefined;
      const newVersionNo = newStatus === "published" ? (assessment?.versionNo || 0) + 1 : assessment?.versionNo;
      await this.updateCMSAssessment(entityId, { 
        status: newStatus, 
        publishedAt: newStatus === "published" ? new Date() : undefined,
        versionNo: newVersionNo
      });
    }

    // Create content version snapshot on every status transition
    if (entitySnapshot) {
      const nextVersionNumber = await this.getLatestVersionNumber(entityType, entityId) + 1;
      let authorName: string | undefined;
      if (userId) {
        const author = await this.getUser(userId);
        authorName = author?.name || undefined;
      }
      await this.createContentVersion({
        entityType,
        entityId,
        versionNumber: nextVersionNumber,
        title: entityTitle,
        description: entitySnapshot.description || entitySnapshot.shortDescription || null,
        contentSnapshot: entitySnapshot,
        changesSummary: `Status changed from ${currentStatus || "unknown"} to ${newStatus}${notes ? `: ${notes}` : ""}`,
        authorId: userId || null,
        authorName: authorName || null,
        workflowState: newStatus,
      });
    }

    await this.logCMSWorkflowEvent({
      entityType,
      entityId,
      action: `status_change_to_${newStatus}`,
      fromStatus: currentStatus,
      toStatus: newStatus,
      actorUserId: userId,
      notes,
    });
  }

  // ==================== CMS ROLES & PERMISSIONS ====================
  
  async getCMSRoles(): Promise<CMSRoleRecord[]> {
    return await db.select().from(cmsRoles).orderBy(cmsRoles.displayName);
  }

  async getCMSRole(roleId: string): Promise<CMSRoleRecord | undefined> {
    const [role] = await db.select().from(cmsRoles).where(eq(cmsRoles.roleId, roleId));
    return role;
  }

  async getCMSRoleByKey(roleKey: string): Promise<CMSRoleRecord | undefined> {
    const [role] = await db.select().from(cmsRoles).where(eq(cmsRoles.roleKey, roleKey as any));
    return role;
  }

  async createCMSRole(role: InsertCMSRole): Promise<CMSRoleRecord> {
    const [created] = await db.insert(cmsRoles).values(role as any).returning();
    return created;
  }

  async getCMSRolePermissions(roleId: string): Promise<CMSPermission[]> {
    const perms = await db.select().from(cmsRolePermissions).where(eq(cmsRolePermissions.roleId, roleId));
    return perms.map(p => p.permission as CMSPermission);
  }

  async setCMSRolePermissions(roleId: string, permissions: CMSPermission[]): Promise<void> {
    await db.delete(cmsRolePermissions).where(eq(cmsRolePermissions.roleId, roleId));
    if (permissions.length > 0) {
      await db.insert(cmsRolePermissions).values(
        permissions.map(permission => ({ roleId, permission }))
      );
    }
  }

  async getCMSRoleWithPermissions(roleId: string): Promise<CMSRoleWithPermissions | undefined> {
    const role = await this.getCMSRole(roleId);
    if (!role) return undefined;
    const permissions = await this.getCMSRolePermissions(roleId);
    return { ...role, permissions };
  }

  async getCMSRolesWithPermissions(): Promise<CMSRoleWithPermissions[]> {
    const roles = await this.getCMSRoles();
    const rolesWithPerms: CMSRoleWithPermissions[] = [];
    for (const role of roles) {
      const permissions = await this.getCMSRolePermissions(role.roleId);
      rolesWithPerms.push({ ...role, permissions });
    }
    return rolesWithPerms;
  }

  // CMS User Roles
  async getCMSUserRoles(userId: string): Promise<CMSRoleRecord[]> {
    const userRoles = await db.select().from(cmsUserRoles).where(eq(cmsUserRoles.userId, userId));
    if (userRoles.length === 0) return [];
    
    const roleIds = userRoles.map(ur => ur.roleId);
    return await db.select().from(cmsRoles).where(inArray(cmsRoles.roleId, roleIds));
  }

  async getUserCMSPermissions(userId: string): Promise<CMSPermission[]> {
    const roles = await this.getCMSUserRoles(userId);
    const allPerms = new Set<CMSPermission>();
    for (const role of roles) {
      const perms = await this.getCMSRolePermissions(role.roleId);
      perms.forEach(p => allPerms.add(p));
    }
    return Array.from(allPerms);
  }

  async assignCMSRole(userId: string, roleId: string, assignedBy?: string): Promise<CMSUserRole> {
    const [assignment] = await db.insert(cmsUserRoles).values({ userId, roleId, assignedBy }).returning();
    return assignment;
  }

  async revokeCMSRole(userId: string, roleId: string): Promise<void> {
    await db.delete(cmsUserRoles).where(
      and(eq(cmsUserRoles.userId, userId), eq(cmsUserRoles.roleId, roleId))
    );
  }

  async getCMSUsersWithRoles(): Promise<CMSUserWithRoles[]> {
    const allUserRoles = await db.select().from(cmsUserRoles);
    const userIds = Array.from(new Set(allUserRoles.map(ur => ur.userId)));
    
    if (userIds.length === 0) return [];
    
    const usersData = await db.select().from(users).where(inArray(users.id, userIds));
    const result: CMSUserWithRoles[] = [];
    
    for (const user of usersData) {
      const roles = await this.getCMSUserRoles(user.id);
      const permissions = await this.getUserCMSPermissions(user.id);
      result.push({
        userId: user.id,
        username: user.username,
        name: user.name,
        email: user.email,
        cmsRoles: roles,
        permissions,
      });
    }
    return result;
  }

  // CMS Content Assignments
  async createCMSContentAssignment(assignment: InsertCMSContentAssignment): Promise<CMSContentAssignment> {
    const [created] = await db.insert(cmsContentAssignments).values(assignment).returning();
    return created;
  }

  async getCMSContentAssignments(entityType?: string, entityId?: string): Promise<CMSContentAssignment[]> {
    const query = db.select().from(cmsContentAssignments);
    if (entityType && entityId) {
      return await query.where(
        and(eq(cmsContentAssignments.entityType, entityType), eq(cmsContentAssignments.entityId, entityId))
      );
    }
    return await query.orderBy(desc(cmsContentAssignments.createdAt));
  }

  async getMyAssignments(userId: string): Promise<CMSContentAssignment[]> {
    return await db.select().from(cmsContentAssignments)
      .where(eq(cmsContentAssignments.assigneeId, userId))
      .orderBy(desc(cmsContentAssignments.createdAt));
  }

  async updateCMSContentAssignment(assignmentId: string, data: Partial<CMSContentAssignment>): Promise<CMSContentAssignment | undefined> {
    const [updated] = await db.update(cmsContentAssignments)
      .set(data)
      .where(eq(cmsContentAssignments.assignmentId, assignmentId))
      .returning();
    return updated;
  }

  // CMS Review Comments
  async createCMSReviewComment(comment: InsertCMSReviewComment): Promise<CMSReviewComment> {
    const [created] = await db.insert(cmsReviewComments).values(comment).returning();
    return created;
  }

  async getCMSReviewComments(entityType: string, entityId: string): Promise<CMSReviewComment[]> {
    return await db.select().from(cmsReviewComments)
      .where(and(eq(cmsReviewComments.entityType, entityType), eq(cmsReviewComments.entityId, entityId)))
      .orderBy(cmsReviewComments.createdAt);
  }

  async resolveCMSReviewComment(commentId: string, resolvedBy: string): Promise<CMSReviewComment | undefined> {
    const [updated] = await db.update(cmsReviewComments)
      .set({ isResolved: true, resolvedBy, resolvedAt: new Date() })
      .where(eq(cmsReviewComments.commentId, commentId))
      .returning();
    return updated;
  }

  // CMS Assets & Folders
  async getCMSAssets(category?: string, folderId?: string, showRootOnly?: boolean): Promise<CMSAsset[]> {
    const query = db.select().from(cmsAssets);
    const conditions = [];
    if (category) conditions.push(eq(cmsAssets.category, category as any));
    if (folderId) {
      conditions.push(eq(cmsAssets.folderId, folderId));
    } else if (showRootOnly) {
      conditions.push(isNull(cmsAssets.folderId));
    }
    
    if (conditions.length > 0) {
      return await query.where(and(...conditions)).orderBy(desc(cmsAssets.createdAt));
    }
    return await query.orderBy(desc(cmsAssets.createdAt));
  }

  async getCMSAsset(assetId: string): Promise<CMSAsset | undefined> {
    const [asset] = await db.select().from(cmsAssets).where(eq(cmsAssets.assetId, assetId));
    return asset;
  }

  async getCMSAssetsByIds(assetIds: string[]): Promise<Map<string, CMSAsset>> {
    if (assetIds.length === 0) return new Map();
    const assets = await db.select().from(cmsAssets).where(inArray(cmsAssets.assetId, assetIds));
    return new Map(assets.map(a => [a.assetId, a]));
  }

  async createCMSAsset(asset: InsertCMSAsset): Promise<CMSAsset> {
    const [created] = await db.insert(cmsAssets).values(asset as any).returning();
    return created;
  }

  async updateCMSAsset(assetId: string, data: Partial<CMSAsset>): Promise<CMSAsset | undefined> {
    const [updated] = await db.update(cmsAssets).set({ ...data, updatedAt: new Date() })
      .where(eq(cmsAssets.assetId, assetId)).returning();
    return updated;
  }

  async deleteCMSAsset(assetId: string): Promise<void> {
    await db.delete(cmsAssets).where(eq(cmsAssets.assetId, assetId));
  }

  async getAssetUsage(assetId: string): Promise<{ unitBlocks: any[]; products: any[]; badges: any[]; certifications: any[]; scormPackages: any[] }> {
    const [unitBlocks, products, badges, certifications, scormPkgs] = await Promise.all([
      db.select({ blockId: cmsUnitBlocks.blockId, unitId: cmsUnitBlocks.unitId, blockType: cmsUnitBlocks.blockType })
        .from(cmsUnitBlocks).where(eq(cmsUnitBlocks.assetId, assetId)),
      db.select({ productId: cmsProducts.productId, title: cmsProducts.title })
        .from(cmsProducts).where(eq(cmsProducts.thumbnailAssetId, assetId)),
      db.select({ badgeId: cmsBadges.badgeId, title: cmsBadges.title })
        .from(cmsBadges).where(eq(cmsBadges.iconAssetId, assetId)),
      db.select({ certificationId: cmsCertifications.certId, title: cmsCertifications.title })
        .from(cmsCertifications).where(eq(cmsCertifications.certificateTemplateAssetId, assetId)),
      db.select({ packageId: scormPackages.packageId, title: scormPackages.title })
        .from(scormPackages).where(eq(scormPackages.assetId, assetId)),
    ]);
    return { unitBlocks, products, badges, certifications, scormPackages: scormPkgs };
  }

  async getCMSAssetFolders(parentFolderId?: string): Promise<CMSAssetFolder[]> {
    if (parentFolderId) {
      return await db.select().from(cmsAssetFolders)
        .where(eq(cmsAssetFolders.parentFolderId, parentFolderId))
        .orderBy(cmsAssetFolders.name);
    }
    // Root level: only folders with no parent
    return await db.select().from(cmsAssetFolders)
      .where(isNull(cmsAssetFolders.parentFolderId))
      .orderBy(cmsAssetFolders.name);
  }

  async getCMSAssetFolderCounts(folderIds: string[]): Promise<Record<string, number>> {
    if (folderIds.length === 0) return {};
    const rows = await db.select({ folderId: cmsAssets.folderId, cnt: count() })
      .from(cmsAssets)
      .where(inArray(cmsAssets.folderId, folderIds))
      .groupBy(cmsAssets.folderId);
    const result: Record<string, number> = {};
    for (const row of rows) {
      if (row.folderId) result[row.folderId] = row.cnt;
    }
    return result;
  }

  async getCMSAssetFolder(folderId: string): Promise<CMSAssetFolder | undefined> {
    const [folder] = await db.select().from(cmsAssetFolders)
      .where(eq(cmsAssetFolders.folderId, folderId));
    return folder;
  }

  async getAllCMSAssetFolders(): Promise<CMSAssetFolder[]> {
    return await db.select().from(cmsAssetFolders).orderBy(cmsAssetFolders.name);
  }

  async updateCMSAssetFolder(folderId: string, data: Partial<CMSAssetFolder>): Promise<CMSAssetFolder | undefined> {
    const [updated] = await db.update(cmsAssetFolders)
      .set(data)
      .where(eq(cmsAssetFolders.folderId, folderId))
      .returning();
    return updated;
  }

  async deleteCMSAssetFolder(folderId: string): Promise<void> {
    // Move any assets in this folder to root (null folderId)
    await db.update(cmsAssets)
      .set({ folderId: null, updatedAt: new Date() })
      .where(eq(cmsAssets.folderId, folderId));
    // Move any child folders to root (null parentFolderId)
    await db.update(cmsAssetFolders)
      .set({ parentFolderId: null })
      .where(eq(cmsAssetFolders.parentFolderId, folderId));
    // Delete the folder
    await db.delete(cmsAssetFolders).where(eq(cmsAssetFolders.folderId, folderId));
  }

  async createCMSAssetFolder(folder: InsertCMSAssetFolder): Promise<CMSAssetFolder> {
    const [created] = await db.insert(cmsAssetFolders).values(folder).returning();
    return created;
  }

  // Seed default CMS roles
  async seedCMSRoles(): Promise<void> {
    const existingRoles = await this.getCMSRoles();
    if (existingRoles.length > 0) return; // Already seeded

    const defaultRoles = [
      { roleKey: "cms_author" as const, displayName: "Author", description: "Create and edit content drafts" },
      { roleKey: "cms_reviewer" as const, displayName: "Reviewer", description: "Review content and add comments" },
      { roleKey: "cms_editor" as const, displayName: "Editor", description: "Edit any content and resolve comments" },
      { roleKey: "cms_publisher" as const, displayName: "Publisher", description: "Approve and publish content" },
      { roleKey: "cms_admin" as const, displayName: "CMS Admin", description: "Full CMS access and user management" },
    ];

    const permissionMatrix: Record<string, CMSPermission[]> = {
      cms_author: ["create_content", "edit_own_content", "delete_own_content", "submit_for_review", "manage_assets"],
      cms_reviewer: ["review_content", "add_review_comments"],
      cms_editor: ["edit_any_content", "resolve_comments", "manage_assets", "manage_taxonomy"],
      cms_publisher: ["approve_content", "reject_content", "publish_content", "unpublish_content"],
      cms_admin: [
        "create_content", "edit_own_content", "edit_any_content", "delete_own_content", "delete_any_content",
        "submit_for_review", "review_content", "add_review_comments", "resolve_comments",
        "approve_content", "reject_content", "publish_content", "unpublish_content",
        "manage_assets", "manage_taxonomy", "manage_users", "view_analytics"
      ],
    };

    for (const roleData of defaultRoles) {
      const role = await this.createCMSRole(roleData);
      const perms = permissionMatrix[roleData.roleKey] || [];
      await this.setCMSRolePermissions(role.roleId, perms);
    }
  }

  // CMS Unit Progress
  async getCMSUnitProgress(userId: string, unitId: string): Promise<CMSUnitProgress | undefined> {
    const result = await db.select().from(cmsUnitProgress)
      .where(and(eq(cmsUnitProgress.userId, userId), eq(cmsUnitProgress.unitId, unitId)))
      .limit(1);
    return result[0];
  }

  async getUserUnitProgress(userId: string): Promise<CMSUnitProgress[]> {
    return await db.select().from(cmsUnitProgress)
      .where(eq(cmsUnitProgress.userId, userId))
      .orderBy(desc(cmsUnitProgress.lastAccessedAt));
  }

  async upsertCMSUnitProgress(data: InsertCMSUnitProgress): Promise<CMSUnitProgress> {
    const existing = await this.getCMSUnitProgress(data.userId, data.unitId);
    if (existing) {
      const [updated] = await db.update(cmsUnitProgress)
        .set({ ...data, lastAccessedAt: new Date() } as any)
        .where(eq(cmsUnitProgress.progressId, existing.progressId))
        .returning();
      return updated;
    }
    const [created] = await db.insert(cmsUnitProgress)
      .values({ ...data, startedAt: new Date(), lastAccessedAt: new Date() } as any)
      .returning();
    return created;
  }

  async markUnitComplete(userId: string, unitId: string): Promise<CMSUnitProgress> {
    return await this.upsertCMSUnitProgress({
      userId,
      unitId,
      status: "completed",
      progressPercent: 100,
      completedAt: new Date(),
    } as any);
  }

  async hasCompletedMandatorySimulations(userId: string, unitId: string): Promise<boolean> {
    // Get all mandatory simulations linked to this unit
    const links = await db.select().from(simulationUnitLinks)
      .where(and(
        eq(simulationUnitLinks.unitId, unitId),
        eq(simulationUnitLinks.isMandatory, true)
      ));
    
    if (links.length === 0) return true; // No mandatory simulations
    
    // Check if user has passed each mandatory simulation
    for (const link of links) {
      const sim = await db.select().from(simulations)
        .where(eq(simulations.simulationId, link.simulationId))
        .then(r => r[0]);
      
      if (!sim) continue;
      
      const passingScore = sim.passingScore || 80;
      
      // Check if user has any passing attempt
      const passingAttempts = await db.select().from(simulationAttempts)
        .where(and(
          eq(simulationAttempts.userId, userId),
          eq(simulationAttempts.simulationId, link.simulationId),
          eq(simulationAttempts.status, "completed")
        ));
      
      const hasPassed = passingAttempts.some(a => (a.score ?? 0) >= passingScore);
      if (!hasPassed) return false;
    }
    
    return true;
  }

  async getUnitSimulationProgress(userId: string, unitId: string): Promise<{
    total: number;
    completed: number;
    passed: number;
    simulations: { simulationId: string; title: string; isMandatory: boolean; passed: boolean; bestScore: number | null }[];
  }> {
    const links = await db.select().from(simulationUnitLinks)
      .where(eq(simulationUnitLinks.unitId, unitId))
      .orderBy(asc(simulationUnitLinks.orderIndex));
    
    const simulations: { simulationId: string; title: string; isMandatory: boolean; passed: boolean; bestScore: number | null }[] = [];
    let completed = 0;
    let passed = 0;
    
    for (const link of links) {
      const sim = await db.select().from(simulations as any)
        .where(eq((simulations as any).simulationId, link.simulationId))
        .then(r => r[0]);
      
      if (!sim) continue;
      
      const passingScore = sim.passingScore || 80;
      
      const attempts = await db.select().from(simulationAttempts)
        .where(and(
          eq(simulationAttempts.userId, userId),
          eq(simulationAttempts.simulationId, link.simulationId),
          eq(simulationAttempts.status, "completed")
        ))
        .orderBy(desc(simulationAttempts.score));
      
      const bestScore = attempts.length > 0 ? (attempts[0].score ?? null) : null;
      const hasPassed = bestScore !== null && bestScore >= passingScore;
      
      if (attempts.length > 0) completed++;
      if (hasPassed) passed++;
      
      simulations.push({
        simulationId: link.simulationId,
        title: sim.title,
        isMandatory: link.isMandatory ?? true,
        passed: hasPassed,
        bestScore,
      });
    }
    
    return { total: links.length, completed, passed, simulations };
  }

  // CMS Path Progress
  async getCMSPathProgress(userId: string, pathId: string): Promise<CMSPathProgress | undefined> {
    const result = await db.select().from(cmsPathProgress)
      .where(and(eq(cmsPathProgress.userId, userId), eq(cmsPathProgress.pathId, pathId)))
      .limit(1);
    return result[0];
  }

  async getUserPathProgress(userId: string): Promise<CMSPathProgress[]> {
    return await db.select().from(cmsPathProgress)
      .where(eq(cmsPathProgress.userId, userId))
      .orderBy(desc(cmsPathProgress.lastAccessedAt));
  }

  async upsertCMSPathProgress(data: InsertCMSPathProgress): Promise<CMSPathProgress> {
    const existing = await this.getCMSPathProgress(data.userId, data.pathId);
    if (existing) {
      const [updated] = await db.update(cmsPathProgress)
        .set({ ...data, lastAccessedAt: new Date() } as any)
        .where(eq(cmsPathProgress.progressId, existing.progressId))
        .returning();
      return updated;
    }
    const [created] = await db.insert(cmsPathProgress)
      .values({ ...data, startedAt: new Date(), lastAccessedAt: new Date() } as any)
      .returning();
    return created;
  }

  async updatePathProgressFromUnitCompletion(userId: string, unitId: string): Promise<string[]> {
    const completedPathIds: string[] = [];
    // Find all paths containing this unit
    const pathLinks = await db.select().from(cmsLearningPathUnits)
      .where(eq(cmsLearningPathUnits.unitId, unitId));

    for (const link of pathLinks) {
      // Get all units in this path
      const pathUnits = await db.select().from(cmsLearningPathUnits)
        .where(eq(cmsLearningPathUnits.pathId, link.pathId));
      
      const totalUnits = pathUnits.length;
      
      // Count completed units
      let completedCount = 0;
      for (const pu of pathUnits) {
        const progress = await this.getCMSUnitProgress(userId, pu.unitId);
        if (progress?.status === "completed") {
          completedCount++;
        }
      }

      const progressPercent = totalUnits > 0 ? Math.round((completedCount / totalUnits) * 100) : 0;
      const status = completedCount === 0 ? "not_started" : completedCount === totalUnits ? "completed" : "in_progress";

      await this.upsertCMSPathProgress({
        userId,
        pathId: link.pathId,
        status,
        unitsCompleted: completedCount,
        totalUnits,
        progressPercent,
        completedAt: status === "completed" ? new Date() : undefined,
      } as any);

      if (status === "completed") {
        completedPathIds.push(link.pathId);
      }
    }
    return completedPathIds;
  }

  // Issued Certifications
  async getIssuedCertifications(userId: string): Promise<IssuedCertification[]> {
    return await db.select().from(issuedCertifications)
      .where(eq(issuedCertifications.userId, userId))
      .orderBy(desc(issuedCertifications.issuedAt));
  }

  async getIssuedCertification(issuedId: string): Promise<IssuedCertification | undefined> {
    const result = await db.select().from(issuedCertifications)
      .where(eq(issuedCertifications.issuedId, issuedId))
      .limit(1);
    return result[0];
  }

  async hasUserCertification(userId: string, certId: string): Promise<boolean> {
    const result = await db.select().from(issuedCertifications)
      .where(and(
        eq(issuedCertifications.userId, userId),
        eq(issuedCertifications.certId, certId),
        sql`${issuedCertifications.revokedAt} IS NULL`
      ))
      .limit(1);
    return result.length > 0;
  }

  async issueCertification(data: InsertIssuedCertification): Promise<IssuedCertification> {
    // Generate certificate number
    const certNumber = `CERT-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    
    // Get certification for expiry calculation
    const cert = await this.getCMSCertification(data.certId);
    let expiresAt: Date | undefined;
    if (cert?.validityDays) {
      expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + cert.validityDays);
    }

    const [created] = await db.insert(issuedCertifications)
      .values({
        ...data,
        certificateNumber: certNumber,
        expiresAt,
      } as any)
      .returning();
    return created;
  }

  // Issued Badges
  async getIssuedBadges(userId: string): Promise<IssuedBadge[]> {
    return await db.select().from(issuedBadges)
      .where(eq(issuedBadges.userId, userId))
      .orderBy(desc(issuedBadges.issuedAt));
  }

  async getIssuedBadge(issuedId: string): Promise<IssuedBadge | undefined> {
    const result = await db.select().from(issuedBadges)
      .where(eq(issuedBadges.issuedId, issuedId))
      .limit(1);
    return result[0];
  }

  async hasUserBadge(userId: string, badgeId: string): Promise<boolean> {
    const result = await db.select().from(issuedBadges)
      .where(and(
        eq(issuedBadges.userId, userId),
        eq(issuedBadges.badgeId, badgeId),
        sql`${issuedBadges.revokedAt} IS NULL`
      ))
      .limit(1);
    return result.length > 0;
  }

  async issueBadge(data: InsertIssuedBadge): Promise<IssuedBadge> {
    const [created] = await db.insert(issuedBadges)
      .values(data as any)
      .returning();
    return created;
  }

  // Certification Rules CRUD
  async getCertificationRules(certId: string): Promise<CMSCertificationRule[]> {
    return await db.select().from(cmsCertificationRules)
      .where(eq(cmsCertificationRules.certId, certId));
  }

  async createCertificationRule(rule: InsertCMSCertificationRule): Promise<CMSCertificationRule> {
    const [created] = await db.insert(cmsCertificationRules).values(rule as any).returning();
    return created;
  }

  async deleteCertificationRule(ruleId: string): Promise<void> {
    await db.delete(cmsCertificationRules).where(eq(cmsCertificationRules.id, ruleId));
  }

  // Badge Rules CRUD
  async getBadgeRules(badgeId: string): Promise<CMSBadgeRule[]> {
    return await db.select().from(cmsBadgeRules)
      .where(eq(cmsBadgeRules.badgeId, badgeId));
  }

  async createBadgeRule(rule: InsertCMSBadgeRule): Promise<CMSBadgeRule> {
    const [created] = await db.insert(cmsBadgeRules).values(rule as any).returning();
    return created;
  }

  async deleteBadgeRule(ruleId: string): Promise<void> {
    await db.delete(cmsBadgeRules).where(eq(cmsBadgeRules.id, ruleId));
  }

  // Evaluate a single rule against user progress
  private async evaluateRule(userId: string, ruleType: string, ruleParams: Record<string, any>, triggerType: string, triggerEntityId: string): Promise<boolean> {
    switch (ruleType) {
      case "assessment_pass": {
        // Check if user passed the specified assessment
        const requiredAssessmentId = ruleParams.assessmentId;
        if (!requiredAssessmentId) return triggerType === "assessment_pass";
        
        if (triggerType === "assessment_pass" && triggerEntityId === requiredAssessmentId) {
          return true;
        }
        // Also check if they have a passing attempt on record
        const attempts = await db.select().from(assessmentAttempts)
          .where(and(
            eq(assessmentAttempts.userId, userId),
            eq(assessmentAttempts.assessmentId, requiredAssessmentId),
            eq(assessmentAttempts.passed, true)
          ))
          .limit(1);
        return attempts.length > 0;
      }
      
      case "unit_complete": {
        // Check if user completed the specified unit
        const requiredUnitId = ruleParams.unitId;
        if (!requiredUnitId) return triggerType === "unit_complete";
        
        if (triggerType === "unit_complete" && triggerEntityId === requiredUnitId) {
          return true;
        }
        const progress = await this.getCMSUnitProgress(userId, requiredUnitId);
        return progress?.status === "completed";
      }
      
      case "path_complete": {
        // Check if user completed the specified learning path
        const requiredPathId = ruleParams.pathId;
        if (!requiredPathId) return false;
        
        const pathProgress = await this.getCMSPathProgress(userId, requiredPathId);
        return pathProgress?.status === "completed";
      }
      
      case "product_complete": {
        // Check if user completed all modules in the product
        const requiredProductId = ruleParams.productId;
        if (!requiredProductId) return false;
        
        // Get all modules linked to this product
        const productModules = await db.select().from(cmsProductModules)
          .where(eq(cmsProductModules.productId, requiredProductId));
        
        if (productModules.length === 0) return false;
        
        // For each module, check if all linked units are completed
        for (const pm of productModules) {
          const moduleUnits = await db.select().from(cmsModuleUnits)
            .where(eq(cmsModuleUnits.moduleId, pm.moduleId));
          
          for (const mu of moduleUnits) {
            const unitProgress = await this.getCMSUnitProgress(userId, mu.unitId);
            if (unitProgress?.status !== "completed") {
              return false;
            }
          }
        }
        return true;
      }
      
      default:
        return false;
    }
  }

  // Check and issue credentials based on certification/badge rules
  async checkAndIssueCredentials(userId: string, triggerType: string, triggerEntityId: string): Promise<{
    certifications: IssuedCertification[];
    badges: IssuedBadge[];
  }> {
    const issuedCerts: IssuedCertification[] = [];
    const issuedBadgesResult: IssuedBadge[] = [];

    try {
      // Get all published certifications and check rules
      const allCerts = await db.select().from(cmsCertifications)
        .where(eq(cmsCertifications.status, "published"));
      
      for (const cert of allCerts) {
        const hasIt = await this.hasUserCertification(userId, cert.certId);
        if (hasIt) continue;

        const rules = await this.getCertificationRules(cert.certId);
        
        if (rules.length === 0) {
          if (triggerType === "assessment_pass") {
            const issued = await this.issueCertification({
              userId,
              certId: cert.certId,
              triggerType,
              triggerEntityId,
            });
            issuedCerts.push(issued);
          }
          continue;
        }
        
        let allRulesPassed = true;
        for (const rule of rules) {
          const passed = await this.evaluateRule(userId, rule.ruleType, rule.ruleParams as Record<string, any>, triggerType, triggerEntityId);
          if (!passed) {
            allRulesPassed = false;
            break;
          }
        }
        
        if (allRulesPassed) {
          const issued = await this.issueCertification({
            userId,
            certId: cert.certId,
            triggerType,
            triggerEntityId,
          });
          issuedCerts.push(issued);
          console.log(`[Credentials] Issued cert "${cert.title}" to user ${userId}`);
        }
      }

      // Get all published badges and check rules
      const allBadges = await db.select().from(cmsBadges)
        .where(eq(cmsBadges.status, "published"));

      for (const badge of allBadges) {
        const hasIt = await this.hasUserBadge(userId, badge.badgeId);
        if (hasIt) continue;

        const rules = await this.getBadgeRules(badge.badgeId);
        
        if (rules.length === 0) {
          if (triggerType === "assessment_pass" || triggerType === "unit_complete") {
            const issued = await this.issueBadge({
              userId,
              badgeId: badge.badgeId,
              triggerType,
              triggerEntityId,
            });
            issuedBadgesResult.push(issued);
          }
          continue;
        }
        
        let allRulesPassed = true;
        for (const rule of rules) {
          const passed = await this.evaluateRule(userId, rule.ruleType, rule.ruleParams as Record<string, any>, triggerType, triggerEntityId);
          if (!passed) {
            allRulesPassed = false;
            break;
          }
        }
        
        if (allRulesPassed) {
          const issued = await this.issueBadge({
            userId,
            badgeId: badge.badgeId,
            triggerType,
            triggerEntityId,
          });
          issuedBadgesResult.push(issued);
          console.log(`[Credentials] Issued badge "${badge.title}" to user ${userId}`);
        }
      }
    } catch (credError) {
      console.error(`[Credentials] Error checking credentials for user ${userId} trigger=${triggerType}:`, credError instanceof Error ? credError.message : credError);
      throw credError; // Re-throw so callers can handle
    }

    return { certifications: issuedCerts, badges: issuedBadgesResult };
  }

  // Platform Settings methods
  async getPlatformSetting(key: string): Promise<string | null> {
    const [row] = await db.select().from(platformSettings).where(eq(platformSettings.key, key));
    return row?.value ?? null;
  }

  async getPlatformSettings(prefix?: string): Promise<PlatformSetting[]> {
    if (prefix) {
      return db.select().from(platformSettings).where(sql`${platformSettings.key} LIKE ${prefix + '%'}`);
    }
    return db.select().from(platformSettings);
  }

  async setPlatformSetting(key: string, value: string, updatedBy?: string): Promise<PlatformSetting> {
    const [result] = await db.insert(platformSettings).values({ key, value, updatedBy, updatedAt: new Date() })
      .onConflictDoUpdate({ target: platformSettings.key, set: { value, updatedBy, updatedAt: new Date() } })
      .returning();
    return result;
  }

  // Audit Log methods
  async createAuditLog(log: InsertAuditLog): Promise<AuditLog> {
    const [created] = await db.insert(auditLogs).values(log).returning();
    return created;
  }

  async getAuditLogs(filters: {
    actorId?: string;
    entityType?: string;
    entityTypes?: string[];
    excludeEntityType?: string;
    action?: string;
    severity?: string;
    fromDate?: Date;
    toDate?: Date;
    limit?: number;
    offset?: number;
  } = {}): Promise<{ logs: AuditLog[]; total: number }> {
    const conditions = [];
    
    if (filters.actorId) {
      conditions.push(eq(auditLogs.actorId, filters.actorId));
    }
    if (filters.entityType) {
      conditions.push(eq(auditLogs.entityType, filters.entityType));
    }
    if (filters.entityTypes && filters.entityTypes.length > 0) {
      conditions.push(inArray(auditLogs.entityType, filters.entityTypes));
    }
    if (filters.excludeEntityType) {
      conditions.push(ne(auditLogs.entityType, filters.excludeEntityType));
    }
    if (filters.action) {
      conditions.push(eq(auditLogs.action, filters.action));
    }
    if (filters.severity) {
      conditions.push(eq(auditLogs.severity, filters.severity));
    }
    if (filters.fromDate) {
      conditions.push(sql`${auditLogs.createdAt} >= ${filters.fromDate}`);
    }
    if (filters.toDate) {
      conditions.push(sql`${auditLogs.createdAt} <= ${filters.toDate}`);
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    
    const [countResult] = await db.select({ count: sql<number>`count(*)` })
      .from(auditLogs)
      .where(whereClause);
    
    const logs = await db.select().from(auditLogs)
      .where(whereClause)
      .orderBy(desc(auditLogs.createdAt))
      .limit(filters.limit || 50)
      .offset(filters.offset || 0);

    return { logs, total: Number(countResult.count) };
  }

  async getAuditLogById(logId: string): Promise<AuditLog | undefined> {
    const [log] = await db.select().from(auditLogs).where(eq(auditLogs.logId, logId));
    return log;
  }

  // Activity Event methods
  async createActivityEvent(event: InsertActivityEvent): Promise<ActivityEvent> {
    const [created] = await db.insert(activityEvents).values(event).returning();
    return created;
  }

  async getActivityEvents(filters: {
    userId?: string;
    eventType?: string;
    entityType?: string;
    fromDate?: Date;
    toDate?: Date;
    limit?: number;
    offset?: number;
  } = {}): Promise<{ events: ActivityEvent[]; total: number; categoryCounts: { learning: number; assessment: number; content: number; auth: number } }> {
    const conditions = [];
    
    if (filters.userId) {
      conditions.push(eq(activityEvents.userId, filters.userId));
    }
    if (filters.eventType) {
      conditions.push(eq(activityEvents.eventType, filters.eventType));
    }
    if (filters.entityType) {
      conditions.push(eq(activityEvents.entityType, filters.entityType));
    }
    if (filters.fromDate) {
      conditions.push(sql`${activityEvents.createdAt} >= ${filters.fromDate}`);
    }
    if (filters.toDate) {
      conditions.push(sql`${activityEvents.createdAt} <= ${filters.toDate}`);
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    
    const [countResult] = await db.select({ count: sql<number>`count(*)` })
      .from(activityEvents)
      .where(whereClause);
    
    const rows = await db.select({
      eventId: activityEvents.eventId,
      userId: activityEvents.userId,
      eventType: activityEvents.eventType,
      entityType: activityEvents.entityType,
      entityId: activityEvents.entityId,
      entityName: activityEvents.entityName,
      metadata: activityEvents.metadata,
      sessionId: activityEvents.sessionId,
      createdAt: activityEvents.createdAt,
      userName: users.name,
    })
      .from(activityEvents)
      .leftJoin(users, eq(activityEvents.userId, users.id))
      .where(whereClause)
      .orderBy(desc(activityEvents.createdAt))
      .limit(filters.limit || 50)
      .offset(filters.offset || 0);

    // Aggregate category counts across the full filtered dataset
    const [catCounts] = await db.select({
      learning: sql<number>`count(*) filter (where ${activityEvents.eventType} in ('enroll_course','enroll_product','complete_product','update_enrollment','complete_unit','update_unit_progress','subscribe_path','unsubscribe_path'))`,
      assessment: sql<number>`count(*) filter (where ${activityEvents.eventType} in ('start_assessment','save_assessment','submit_assessment'))`,
      content: sql<number>`count(*) filter (where ${activityEvents.eventType} in ('video_progress','create_bookmark','delete_bookmark','document_progress','create_document_note','delete_document_note','scorm_initialize','scorm_commit','scorm_finish'))`,
      auth: sql<number>`count(*) filter (where ${activityEvents.eventType} in ('login','logout'))`,
    }).from(activityEvents).where(whereClause);

    return {
      events: rows,
      total: Number(countResult.count),
      categoryCounts: {
        learning: Number(catCounts.learning),
        assessment: Number(catCounts.assessment),
        content: Number(catCounts.content),
        auth: Number(catCounts.auth),
      },
    };
  }

  async getUserActivitySummary(userId: string, fromDate?: Date, toDate?: Date): Promise<{
    totalEvents: number;
    eventsByType: Record<string, number>;
    recentEvents: ActivityEvent[];
  }> {
    const conditions = [eq(activityEvents.userId, userId)];
    if (fromDate) {
      conditions.push(sql`${activityEvents.createdAt} >= ${fromDate}`);
    }
    if (toDate) {
      conditions.push(sql`${activityEvents.createdAt} <= ${toDate}`);
    }

    const whereClause = and(...conditions);

    const [countResult] = await db.select({ count: sql<number>`count(*)` })
      .from(activityEvents)
      .where(whereClause);

    const eventTypeCounts = await db.select({
      eventType: activityEvents.eventType,
      count: sql<number>`count(*)`
    })
      .from(activityEvents)
      .where(whereClause)
      .groupBy(activityEvents.eventType);

    const recentEvents = await db.select().from(activityEvents)
      .where(whereClause)
      .orderBy(desc(activityEvents.createdAt))
      .limit(10);

    const eventsByType: Record<string, number> = {};
    eventTypeCounts.forEach(row => {
      eventsByType[row.eventType] = Number(row.count);
    });

    return {
      totalEvents: Number(countResult.count),
      eventsByType,
      recentEvents
    };
  }

  // Email Notification methods
  async createEmailNotification(data: InsertEmailNotification): Promise<EmailNotification> {
    const result = await db.insert(emailNotifications).values(data as any).returning();
    return result[0];
  }

  async getPendingEmailNotifications(limit: number = 10): Promise<EmailNotification[]> {
    return await db.select().from(emailNotifications)
      .where(eq(emailNotifications.status, "pending"))
      .orderBy(asc(emailNotifications.createdAt))
      .limit(limit);
  }

  async markEmailSent(notificationId: string): Promise<void> {
    await db.update(emailNotifications)
      .set({ status: "sent", sentAt: new Date() })
      .where(eq(emailNotifications.notificationId, notificationId));
  }

  async markEmailFailed(notificationId: string, reason: string): Promise<void> {
    await db.update(emailNotifications)
      .set({ 
        status: "failed", 
        failedAt: new Date(), 
        failureReason: reason,
        retryCount: sql`${emailNotifications.retryCount} + 1`
      })
      .where(eq(emailNotifications.notificationId, notificationId));
  }

  // Content Versioning methods
  async createContentVersion(data: InsertCMSContentVersion): Promise<CMSContentVersion> {
    const result = await db.insert(cmsContentVersions).values(data as any).returning();
    return result[0];
  }

  async getContentVersions(entityType: string, entityId: string): Promise<CMSContentVersion[]> {
    return await db.select().from(cmsContentVersions)
      .where(and(
        eq(cmsContentVersions.entityType, entityType),
        eq(cmsContentVersions.entityId, entityId)
      ))
      .orderBy(desc(cmsContentVersions.versionNumber));
  }

  async getLatestVersionNumber(entityType: string, entityId: string): Promise<number> {
    const result = await db.select({ maxVersion: sql<number>`coalesce(max(${cmsContentVersions.versionNumber}), 0)` })
      .from(cmsContentVersions)
      .where(and(
        eq(cmsContentVersions.entityType, entityType),
        eq(cmsContentVersions.entityId, entityId)
      ));
    return result[0]?.maxVersion || 0;
  }

  async getContentVersion(versionId: string): Promise<CMSContentVersion | undefined> {
    const result = await db.select().from(cmsContentVersions)
      .where(eq(cmsContentVersions.versionId, versionId))
      .limit(1);
    return result[0];
  }

  async restoreContentVersion(versionId: string, userId?: string): Promise<void> {
    const version = await this.getContentVersion(versionId);
    if (!version) throw new Error("Version not found");

    const snapshot = version.contentSnapshot as Record<string, any>;
    const { entityType, entityId } = version;

    // Snapshot current state before restoring (so user can undo)
    let currentEntity: Record<string, any> | undefined;
    let currentTitle = "";

    if (entityType === "product") {
      const product = await this.getCMSProduct(entityId);
      currentEntity = product ? { ...product } : undefined;
      currentTitle = product?.title || "";
      await this.updateCMSProduct(entityId, {
        title: snapshot.title,
        shortDescription: snapshot.shortDescription,
        longDescription: snapshot.longDescription,
        learningObjectives: snapshot.learningObjectives,
        tags: snapshot.tags,
        complianceCategory: snapshot.complianceCategory,
        validityDays: snapshot.validityDays,
        difficulty: snapshot.difficulty,
        estimatedDurationMins: snapshot.estimatedDurationMins,
        thumbnailAssetId: snapshot.thumbnailAssetId,
      });
    } else if (entityType === "module") {
      const mod = await this.getCMSModule(entityId);
      currentEntity = mod ? { ...mod } : undefined;
      currentTitle = mod?.title || "";
      await this.updateCMSModule(entityId, {
        title: snapshot.title,
        shortDescription: snapshot.shortDescription,
        longDescription: snapshot.longDescription,
        estimatedDurationMins: snapshot.estimatedDurationMins,
      });
    } else if (entityType === "unit") {
      const unit = await this.getCMSLearningUnit(entityId);
      currentEntity = unit ? { ...unit } : undefined;
      currentTitle = unit?.title || "";
      await this.updateCMSLearningUnit(entityId, {
        title: snapshot.title,
        summary: snapshot.summary,
        unitType: snapshot.unitType,
        difficulty: snapshot.difficulty,
        estimatedDurationMins: snapshot.estimatedDurationMins,
        prerequisites: snapshot.prerequisites,
        resources: snapshot.resources,
      });
    } else if (entityType === "path") {
      const path = await this.getCMSLearningPath(entityId);
      currentEntity = path ? { ...path } : undefined;
      currentTitle = path?.title || "";
      await this.updateCMSLearningPath(entityId, {
        title: snapshot.title,
        description: snapshot.description,
        objective: snapshot.objective,
      });
    } else if (entityType === "assessment") {
      const assessment = await this.getCMSAssessment(entityId);
      currentEntity = assessment ? { ...assessment } : undefined;
      currentTitle = assessment?.title || "";
      await this.updateCMSAssessment(entityId, {
        title: snapshot.title,
        description: snapshot.description,
        assessmentType: snapshot.assessmentType,
        timeLimitMins: snapshot.timeLimitMins,
        maxAttempts: snapshot.maxAttempts,
        passScorePercent: snapshot.passScorePercent,
        shuffleQuestions: snapshot.shuffleQuestions,
        shuffleOptions: snapshot.shuffleOptions,
        showResultsMode: snapshot.showResultsMode,
      });
    } else if (entityType === "certification") {
      const cert = await this.getCMSCertification(entityId);
      currentEntity = cert ? { ...cert } : undefined;
      currentTitle = cert?.title || "";
      await this.updateCMSCertification(entityId, {
        title: snapshot.title,
        description: snapshot.description,
        validityDays: snapshot.validityDays,
        certificateTemplateAssetId: snapshot.certificateTemplateAssetId,
      });
    } else {
      throw new Error(`Unknown entity type: ${entityType}`);
    }

    // Save current state as a new version before overwriting
    if (currentEntity) {
      const nextVersionNumber = await this.getLatestVersionNumber(entityType, entityId) + 1;
      let authorName: string | undefined;
      if (userId) {
        const author = await this.getUser(userId);
        authorName = author?.name || undefined;
      }
      await this.createContentVersion({
        entityType,
        entityId,
        versionNumber: nextVersionNumber,
        title: currentTitle,
        description: currentEntity.description || currentEntity.shortDescription || null,
        contentSnapshot: currentEntity,
        changesSummary: `Restored to version ${version.versionNumber}`,
        authorId: userId || null,
        authorName: authorName || null,
        workflowState: currentEntity.status || null,
      });
    }
  }

  // Discussion Forum methods
  async getDiscussionForums(): Promise<DiscussionForum[]> {
    return await db.select().from(discussionForums)
      .where(eq(discussionForums.isActive, true))
      .orderBy(asc(discussionForums.sortOrder));
  }

  async getDiscussionForum(forumId: string): Promise<DiscussionForum | undefined> {
    const result = await db.select().from(discussionForums)
      .where(eq(discussionForums.forumId, forumId))
      .limit(1);
    return result[0];
  }

  async createDiscussionForum(data: InsertDiscussionForum): Promise<DiscussionForum> {
    const result = await db.insert(discussionForums).values(data as any).returning();
    return result[0];
  }

  async getThreadsByForum(forumId: string): Promise<DiscussionThreadWithAuthor[]> {
    const threads = await db.select().from(discussionThreads)
      .where(eq(discussionThreads.forumId, forumId))
      .orderBy(desc(discussionThreads.isPinned), desc(discussionThreads.lastReplyAt));
    
    const threadsWithAuthors: DiscussionThreadWithAuthor[] = [];
    for (const thread of threads) {
      const author = await this.getUser(thread.authorId);
      const lastReplyBy = thread.lastReplyById ? await this.getUser(thread.lastReplyById) : null;
      threadsWithAuthors.push({
        ...thread,
        author: { id: author?.id || "", name: author?.name || "Unknown", avatarUrl: author?.avatarUrl },
        lastReplyBy: lastReplyBy ? { id: lastReplyBy.id, name: lastReplyBy.name } : null,
      });
    }
    return threadsWithAuthors;
  }

  async getThread(threadId: string): Promise<DiscussionThreadWithAuthor | undefined> {
    const result = await db.select().from(discussionThreads)
      .where(eq(discussionThreads.threadId, threadId))
      .limit(1);
    const thread = result[0];
    if (!thread) return undefined;

    const author = await this.getUser(thread.authorId);
    const lastReplyBy = thread.lastReplyById ? await this.getUser(thread.lastReplyById) : null;
    
    await db.update(discussionThreads)
      .set({ viewCount: sql`${discussionThreads.viewCount} + 1` })
      .where(eq(discussionThreads.threadId, threadId));

    return {
      ...thread,
      author: { id: author?.id || "", name: author?.name || "Unknown", avatarUrl: author?.avatarUrl },
      lastReplyBy: lastReplyBy ? { id: lastReplyBy.id, name: lastReplyBy.name } : null,
    };
  }

  async createThread(data: InsertDiscussionThread): Promise<DiscussionThread> {
    const result = await db.insert(discussionThreads).values(data as any).returning();
    return result[0];
  }

  async getRepliesByThread(threadId: string): Promise<DiscussionReplyWithAuthor[]> {
    const replies = await db.select().from(discussionReplies)
      .where(eq(discussionReplies.threadId, threadId))
      .orderBy(asc(discussionReplies.createdAt));
    
    const repliesWithAuthors: DiscussionReplyWithAuthor[] = [];
    for (const reply of replies) {
      const author = await this.getUser(reply.authorId);
      repliesWithAuthors.push({
        ...reply,
        author: { id: author?.id || "", name: author?.name || "Unknown", avatarUrl: author?.avatarUrl },
      });
    }
    return repliesWithAuthors;
  }

  async createReply(data: InsertDiscussionReply): Promise<DiscussionReply> {
    const result = await db.insert(discussionReplies).values(data as any).returning();
    const reply = result[0];

    await db.update(discussionThreads)
      .set({ 
        replyCount: sql`${discussionThreads.replyCount} + 1`,
        lastReplyAt: new Date(),
        lastReplyById: reply.authorId,
      })
      .where(eq(discussionThreads.threadId, reply.threadId));

    return reply;
  }

  // Search methods
  async searchContent(query: string): Promise<{
    courses: Course[];
    products: CMSProduct[];
    units: CMSLearningUnit[];
    paths: CMSLearningPath[];
    assessments: CMSAssessment[];
  }> {
    const searchPattern = `%${query.toLowerCase()}%`;

    // Search courses — title + tags
    const matchedCourses = await db.select().from(courses)
      .where(sql`lower(${courses.title}) like ${searchPattern} OR EXISTS (SELECT 1 FROM unnest(${courses.tags}) AS t WHERE lower(t) LIKE ${searchPattern})`)
      .limit(10);

    // Search products — title + description + tags
    // cms_products.tags is jsonb (not text[]), so expand it with jsonb_array_elements_text; unnest() failed with
    // "function unnest(jsonb) does not exist" and every search returned 500 (shown to learners as "No results").
    const matchedProducts = await db.select().from(cmsProducts)
      .where(and(
        eq(cmsProducts.status, "published"),
        sql`lower(${cmsProducts.title}) like ${searchPattern} or lower(coalesce(${cmsProducts.shortDescription}, '')) like ${searchPattern} OR EXISTS (SELECT 1 FROM jsonb_array_elements_text(CASE WHEN jsonb_typeof(${cmsProducts.tags}) = 'array' THEN ${cmsProducts.tags} ELSE '[]'::jsonb END) AS t WHERE lower(t) LIKE ${searchPattern})`
      ))
      .limit(10);

    // Search units — title + summary + tags (jsonb)
    const matchedUnits = await db.select().from(cmsLearningUnits)
      .where(sql`lower(${cmsLearningUnits.title}) like ${searchPattern} or lower(coalesce(${cmsLearningUnits.summary}, '')) like ${searchPattern}`)
      .limit(10);

    const matchedPaths = await db.select().from(cmsLearningPaths)
      .where(and(
        eq(cmsLearningPaths.status, "published"),
        sql`lower(${cmsLearningPaths.title}) like ${searchPattern} or lower(coalesce(${cmsLearningPaths.description}, '')) like ${searchPattern}`
      ))
      .limit(10);

    const matchedAssessments = await db.select().from(cmsAssessments)
      .where(and(
        eq(cmsAssessments.status, "published"),
        sql`lower(${cmsAssessments.title}) like ${searchPattern} or lower(coalesce(${cmsAssessments.description}, '')) like ${searchPattern}`
      ))
      .limit(10);

    return {
      courses: matchedCourses,
      products: matchedProducts,
      units: matchedUnits,
      paths: matchedPaths,
      assessments: matchedAssessments,
    };
  }

  async getSearchSuggestions(): Promise<{
    categories: string[];
    tags: string[];
    popularTopics: string[];
  }> {
    // Get distinct categories from courses
    const catRows = await db.selectDistinct({ category: courses.category })
      .from(courses)
      .where(sql`${courses.category} IS NOT NULL AND ${courses.category} != ''`)
      .limit(20);
    const categories = catRows.map((r) => r.category).filter(Boolean) as string[];

    // Get popular tags from published products
    const tagRows = await db.execute(
      sql`SELECT DISTINCT t AS tag FROM ${cmsProducts}, jsonb_array_elements_text(CASE WHEN jsonb_typeof(${cmsProducts.tags}) = 'array' THEN ${cmsProducts.tags} ELSE '[]'::jsonb END) AS t WHERE ${cmsProducts.status} = 'published' LIMIT 30`
    );
    const tags = (tagRows.rows || []).map((r: any) => r.tag).filter(Boolean) as string[];

    // Static popular topics relevant to BFSI / LMS domain
    const popularTopics = [
      "Mutual Funds",
      "Insurance Regulations",
      "Compliance Training",
      "Wealth Management",
      "Investment Basics",
      "API Development",
      "Leadership",
      "Risk Management",
    ];

    return { categories, tags, popularTopics };
  }

  // =============================================
  // Wishlist Methods
  // =============================================

  async getUserWishlist(userId: string): Promise<UserWishlist[]> {
    return await db.select().from(userWishlists)
      .where(eq(userWishlists.userId, userId))
      .orderBy(desc(userWishlists.createdAt));
  }

  async addToWishlist(data: InsertUserWishlist): Promise<UserWishlist> {
    const result = await db.insert(userWishlists).values(data as any).returning();
    return result[0];
  }

  async removeFromWishlist(wishlistId: string, userId: string): Promise<void> {
    await db.delete(userWishlists)
      .where(and(eq(userWishlists.wishlistId, wishlistId), eq(userWishlists.userId, userId)));
  }

  async removeWishlistByItem(userId: string, itemType: string, itemId: string): Promise<void> {
    if (itemType === "course") {
      await db.delete(userWishlists)
        .where(and(eq(userWishlists.userId, userId), eq(userWishlists.courseId, itemId)));
    } else if (itemType === "cms_product") {
      await db.delete(userWishlists)
        .where(and(eq(userWishlists.userId, userId), eq(userWishlists.productId, itemId)));
    } else if (itemType === "learning_path") {
      await db.delete(userWishlists)
        .where(and(eq(userWishlists.userId, userId), eq(userWishlists.pathId, itemId)));
    }
  }

  async checkWishlistItem(userId: string, itemType: string, courseId?: string, productId?: string, pathId?: string): Promise<UserWishlist | undefined> {
    let condition;
    if (itemType === "course" && courseId) {
      condition = and(eq(userWishlists.userId, userId), eq(userWishlists.courseId, courseId));
    } else if (itemType === "cms_product" && productId) {
      condition = and(eq(userWishlists.userId, userId), eq(userWishlists.productId, productId));
    } else if (itemType === "learning_path" && pathId) {
      condition = and(eq(userWishlists.userId, userId), eq(userWishlists.pathId, pathId));
    } else {
      return undefined;
    }
    const result = await db.select().from(userWishlists).where(condition).limit(1);
    return result[0];
  }

  // =============================================
  // Course Reviews Methods
  // =============================================

  async getCourseReviews(courseId: string): Promise<CourseReviewWithAuthor[]> {
    const reviews = await db.select().from(courseReviews)
      .where(and(eq(courseReviews.courseId, courseId), eq(courseReviews.isApproved, true)))
      .orderBy(desc(courseReviews.createdAt));
    
    const reviewsWithAuthors: CourseReviewWithAuthor[] = [];
    for (const review of reviews) {
      const author = await this.getUser(review.userId);
      reviewsWithAuthors.push({
        ...review,
        author: { id: author?.id || "", name: author?.name || "Anonymous", avatarUrl: author?.avatarUrl },
      });
    }
    return reviewsWithAuthors;
  }

  async getCourseRating(courseId: string): Promise<{ averageRating: number; totalReviews: number; distribution: { [key: number]: number } }> {
    const reviews = await db.select().from(courseReviews)
      .where(and(eq(courseReviews.courseId, courseId), eq(courseReviews.isApproved, true)));
    
    if (reviews.length === 0) {
      return { averageRating: 0, totalReviews: 0, distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } };
    }

    const distribution: { [key: number]: number } = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let sum = 0;
    for (const review of reviews) {
      sum += review.rating;
      distribution[review.rating] = (distribution[review.rating] || 0) + 1;
    }
    
    return {
      averageRating: Math.round((sum / reviews.length) * 10) / 10,
      totalReviews: reviews.length,
      distribution,
    };
  }

  async getUserCourseReview(userId: string, courseId: string): Promise<CourseReview | undefined> {
    const result = await db.select().from(courseReviews)
      .where(and(eq(courseReviews.userId, userId), eq(courseReviews.courseId, courseId)))
      .limit(1);
    return result[0];
  }

  async createCourseReview(data: InsertCourseReview): Promise<CourseReview> {
    const result = await db.insert(courseReviews).values(data as any).returning();
    return result[0];
  }

  async markReviewHelpful(reviewId: string): Promise<void> {
    await db.update(courseReviews)
      .set({ helpfulCount: sql`${courseReviews.helpfulCount} + 1` })
      .where(eq(courseReviews.reviewId, reviewId));
  }

  // =============================================
  // Learning Path Subscriptions Methods
  // =============================================

  async getUserPathSubscriptions(userId: string): Promise<LearningPathSubscription[]> {
    return await db.select().from(learningPathSubscriptions)
      .where(eq(learningPathSubscriptions.userId, userId))
      .orderBy(desc(learningPathSubscriptions.createdAt));
  }

  async getPathSubscription(userId: string, pathId: string): Promise<LearningPathSubscription | undefined> {
    const result = await db.select().from(learningPathSubscriptions)
      .where(and(eq(learningPathSubscriptions.userId, userId), eq(learningPathSubscriptions.pathId, pathId)))
      .limit(1);
    return result[0];
  }

  async createPathSubscription(data: InsertLearningPathSubscription): Promise<LearningPathSubscription> {
    const result = await db.insert(learningPathSubscriptions).values(data as any).returning();
    return result[0];
  }

  async deletePathSubscription(userId: string, pathId: string): Promise<void> {
    await db.delete(learningPathSubscriptions)
      .where(and(eq(learningPathSubscriptions.userId, userId), eq(learningPathSubscriptions.pathId, pathId)));
  }

  // =============================================
  // Course Prerequisites Methods
  // =============================================

  async getCoursePrerequisites(courseId: string): Promise<{ prerequisiteCourseId: string; isMandatory: boolean }[]> {
    const result = await db.select({
      prerequisiteCourseId: coursePrerequisites.prerequisiteCourseId,
      isMandatory: coursePrerequisites.isMandatory,
    }).from(coursePrerequisites)
      .where(eq(coursePrerequisites.courseId, courseId));
    return result.map(r => ({ prerequisiteCourseId: r.prerequisiteCourseId, isMandatory: r.isMandatory ?? true }));
  }

  // =============================================
  // Course Stats Methods
  // =============================================

  async getCourseStats(courseId: string): Promise<{ moduleCount: number; lessonCount: number; totalDuration: number }> {
    const courseModules = await db.select().from(modules).where(eq(modules.courseId, courseId));
    let lessonCount = 0;
    let totalDuration = 0;
    
    for (const mod of courseModules) {
      const moduleLessons = await db.select().from(lessons).where(eq(lessons.moduleId, mod.id));
      lessonCount += moduleLessons.length;
      totalDuration += moduleLessons.reduce((sum, l) => sum + (l.durationMinutes || 0), 0);
    }
    
    return {
      moduleCount: courseModules.length,
      lessonCount,
      totalDuration,
    };
  }

  // =============================================
  // Helper Methods
  // =============================================

  async getEnrollmentByUserAndCourse(userId: string, courseId: string): Promise<Enrollment | undefined> {
    const result = await db.select().from(enrollments)
      .where(and(eq(enrollments.userId, userId), eq(enrollments.courseId, courseId)))
      .limit(1);
    return result[0];
  }

  // =============================================
  // Learner Notes Methods
  // =============================================

  async getLearnerNotes(userId: string, lessonId?: string, unitId?: string): Promise<LearnerNote[]> {
    const conditions = [eq(learnerNotes.userId, userId)];
    if (lessonId) conditions.push(eq(learnerNotes.lessonId, lessonId));
    if (unitId) conditions.push(eq(learnerNotes.unitId, unitId));
    return await db.select().from(learnerNotes)
      .where(and(...conditions))
      .orderBy(desc(learnerNotes.createdAt));
  }

  async createLearnerNote(data: InsertLearnerNote): Promise<LearnerNote> {
    const result = await db.insert(learnerNotes).values(data as any).returning();
    return result[0];
  }

  async updateLearnerNote(noteId: string, userId: string, data: Partial<InsertLearnerNote>): Promise<LearnerNote> {
    const result = await db.update(learnerNotes)
      .set({ ...data, updatedAt: new Date() } as any)
      .where(and(eq(learnerNotes.noteId, noteId), eq(learnerNotes.userId, userId)))
      .returning();
    return result[0];
  }

  async deleteLearnerNote(noteId: string, userId: string): Promise<void> {
    await db.delete(learnerNotes)
      .where(and(eq(learnerNotes.noteId, noteId), eq(learnerNotes.userId, userId)));
  }

  // =============================================
  // User Points & Gamification Methods
  // =============================================

  async getUserPoints(userId: string): Promise<UserPoints | undefined> {
    const result = await db.select().from(userPoints)
      .where(eq(userPoints.userId, userId))
      .limit(1);
    return result[0];
  }

  async updateUserPoints(userId: string, data: Partial<UserPoints>): Promise<UserPoints | undefined> {
    const result = await db.update(userPoints)
      .set({ ...data, updatedAt: new Date() } as any)
      .where(eq(userPoints.userId, userId))
      .returning();
    return result[0];
  }

  async getLeaderboard(limit: number = 10, period: string = "all"): Promise<LeaderboardEntry[]> {
    const usersWithPoints = await db.select({
      id: userPoints.id,
      userId: userPoints.userId,
      totalPoints: userPoints.totalPoints,
      level: userPoints.level,
      coursesCompleted: userPoints.coursesCompleted,
    }).from(userPoints)
      .orderBy(desc(userPoints.totalPoints))
      .limit(limit);
    
    const leaderboard: LeaderboardEntry[] = [];
    for (let i = 0; i < usersWithPoints.length; i++) {
      const up = usersWithPoints[i];
      const user = await this.getUser(up.userId);
      leaderboard.push({
        rank: i + 1,
        userId: up.userId,
        name: user?.name || "Unknown",
        avatarUrl: user?.avatarUrl,
        totalPoints: up.totalPoints || 0,
        level: up.level || 1,
        coursesCompleted: up.coursesCompleted || 0,
      });
    }
    return leaderboard;
  }

  // =============================================
  // User Badges & Achievements Methods
  // =============================================

  async getUserBadges(userId: string): Promise<any[]> {
    const issued = await db.select().from(issuedBadges)
      .where(eq(issuedBadges.userId, userId))
      .orderBy(desc(issuedBadges.issuedAt));
    
    const badgesWithDetails = await Promise.all(issued.map(async (ib) => {
      const badge = await db.select().from(cmsBadges)
        .where(eq(cmsBadges.badgeId, ib.badgeId))
        .limit(1);
      return {
        ...ib,
        badge: badge[0] || null,
      };
    }));
    return badgesWithDetails;
  }

  async getUserAchievementsWithDetails(userId: string): Promise<any[]> {
    const userAchievs = await db.select().from(userAchievements)
      .where(eq(userAchievements.userId, userId))
      .orderBy(desc(userAchievements.earnedAt));
    
    const achievsWithDetails = await Promise.all(userAchievs.map(async (ua) => {
      const achiev = await db.select().from(achievements)
        .where(eq(achievements.id, ua.achievementId))
        .limit(1);
      return {
        ...ua,
        achievement: achiev[0] || null,
      };
    }));
    return achievsWithDetails;
  }

  // =============================================
  // Learning Calendar Methods
  // =============================================

  async getLearningCalendarEvents(userId: string, startDate?: string, endDate?: string): Promise<LearningCalendarEvent[]> {
    const conditions = [eq(learningCalendarEvents.userId, userId)];
    
    if (startDate) {
      conditions.push(gte(learningCalendarEvents.eventDate, new Date(startDate)));
    }
    if (endDate) {
      conditions.push(lte(learningCalendarEvents.eventDate, new Date(endDate)));
    }
    
    return await db.select().from(learningCalendarEvents)
      .where(and(...conditions))
      .orderBy(asc(learningCalendarEvents.eventDate));
  }

  async createCalendarEvent(data: InsertLearningCalendarEvent): Promise<LearningCalendarEvent> {
    const result = await db.insert(learningCalendarEvents).values(data as any).returning();
    return result[0];
  }

  async updateCalendarEvent(eventId: string, userId: string, data: Partial<InsertLearningCalendarEvent>): Promise<LearningCalendarEvent> {
    const result = await db.update(learningCalendarEvents)
      .set(data as any)
      .where(and(eq(learningCalendarEvents.eventId, eventId), eq(learningCalendarEvents.userId, userId)))
      .returning();
    return result[0];
  }

  // =============================================
  // Certificate Assets Methods
  // =============================================

  async getUserCertificatesWithAssets(userId: string): Promise<any[]> {
    const certs = await db.select().from(certificates)
      .where(eq(certificates.userId, userId))
      .orderBy(desc(certificates.issuedAt));
    
    const certsWithAssets = await Promise.all(certs.map(async (cert) => {
      const asset = await db.select().from(certificateAssets)
        .where(eq(certificateAssets.certificateId, cert.id))
        .limit(1);
      const course = await this.getCourse(cert.courseId);
      return {
        ...cert,
        asset: asset[0] || null,
        course,
      };
    }));
    return certsWithAssets;
  }

  async getCertificateAsset(certificateId: string): Promise<CertificateAsset | undefined> {
    const result = await db.select().from(certificateAssets)
      .where(eq(certificateAssets.certificateId, certificateId))
      .limit(1);
    return result[0];
  }

  // =============================================
  // Extended Dashboard Stats Methods
  // =============================================

  async getExtendedDashboardStats(userId: string): Promise<any> {
    const baseStats = await this.getLearnerStats(userId);
    const points = await this.getUserPoints(userId);
    
    // Get badges count - handle missing table gracefully
    let badgesCount = 0;
    try {
      const badges = await this.getUserBadges(userId);
      badgesCount = badges.length;
    } catch (e) {
      // Table may not exist, default to 0
    }
    
    // Get certificates count - handle missing table gracefully
    let certificatesCount = 0;
    try {
      const certs = await this.getUserCertificatesWithAssets(userId);
      certificatesCount = certs.length;
    } catch (e) {
      // Table may not exist, default to 0
    }
    
    // Calculate total time spent from lesson progress
    const lessonProgressData = await db.select().from(lessonProgress)
      .where(eq(lessonProgress.userId, userId));
    const totalTimeSpentMins = Math.floor(
      lessonProgressData.reduce((sum, lp) => sum + (lp.timeSpentSeconds || 0), 0) / 60
    );
    
    return {
      ...baseStats,
      totalTimeSpentMins,
      totalPoints: points?.totalPoints || 0,
      currentLevel: points?.level || 1,
      currentStreak: points?.currentStreak || 0,
      badgesCount,
      certificatesCount,
    };
  }

  // =============================================
  // Course Content Breakdown Methods
  // =============================================

  async getCourseContentBreakdown(courseId: string): Promise<{ video: number; reading: number; quiz: number; interactive: number }> {
    const courseModules = await db.select().from(modules).where(eq(modules.courseId, courseId));
    let videoMins = 0, readingMins = 0, quizMins = 0, interactiveMins = 0;
    
    for (const mod of courseModules) {
      const moduleLessons = await db.select().from(lessons).where(eq(lessons.moduleId, mod.id));
      for (const lesson of moduleLessons) {
        const duration = lesson.durationMinutes || 5;
        const type = lesson.contentType?.toLowerCase() || "reading";
        if (type.includes("video")) videoMins += duration;
        else if (type.includes("quiz") || type.includes("assessment")) quizMins += duration;
        else if (type.includes("interactive")) interactiveMins += duration;
        else readingMins += duration;
      }
    }
    
    const total = videoMins + readingMins + quizMins + interactiveMins || 1;
    return {
      video: Math.round((videoMins / total) * 100),
      reading: Math.round((readingMins / total) * 100),
      quiz: Math.round((quizMins / total) * 100),
      interactive: Math.round((interactiveMins / total) * 100),
    };
  }

  // =============================================
  // Module Time Estimates Methods
  // =============================================

  async getCourseModuleTimes(courseId: string): Promise<{ moduleId: string; title: string; durationMinutes: number; lessonCount: number }[]> {
    const courseModules = await db.select().from(modules)
      .where(eq(modules.courseId, courseId))
      .orderBy(asc(modules.orderIndex));
    
    const moduleTimes = await Promise.all(courseModules.map(async (mod) => {
      const moduleLessons = await db.select().from(lessons).where(eq(lessons.moduleId, mod.id));
      const totalDuration = moduleLessons.reduce((sum, l) => sum + (l.durationMinutes || 0), 0);
      return {
        moduleId: mod.id,
        title: mod.title,
        durationMinutes: totalDuration,
        lessonCount: moduleLessons.length,
      };
    }));
    return moduleTimes;
  }

  // =============================================
  // INTERACTIVE SIMULATIONS (SimStudio)
  // =============================================

  // Simulation CRUD
  async getSimulations(): Promise<Simulation[]> {
    return await db.select().from(simulations).orderBy(desc(simulations.createdAt));
  }

  async getPublishedSimulations(): Promise<Simulation[]> {
    return await db.select().from(simulations)
      .where(eq(simulations.status, "published"))
      .orderBy(desc(simulations.createdAt));
  }

  async getSimulation(simulationId: string): Promise<Simulation | undefined> {
    const result = await db.select().from(simulations)
      .where(eq(simulations.simulationId, simulationId))
      .limit(1);
    return result[0];
  }

  async getSimulationWithSteps(simulationId: string): Promise<SimulationWithSteps | undefined> {
    const simulation = await this.getSimulation(simulationId);
    if (!simulation) return undefined;

    const steps = await this.getSimulationSteps(simulationId);
    const stepsWithHotspots: SimulationStepWithHotspots[] = await Promise.all(
      steps.map(async (step) => {
        const hotspots = await this.getStepHotspots(step.stepId);
        return { ...step, hotspots };
      })
    );

    return {
      ...simulation,
      steps: stepsWithHotspots,
      totalSteps: steps.length,
    };
  }

  async createSimulation(data: InsertSimulation): Promise<Simulation> {
    const result = await db.insert(simulations).values(data as any).returning();
    return result[0];
  }

  async updateSimulation(simulationId: string, data: Partial<Simulation>): Promise<Simulation | undefined> {
    const result = await db.update(simulations)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(simulations.simulationId, simulationId))
      .returning();
    return result[0];
  }

  async deleteSimulation(simulationId: string): Promise<boolean> {
    const result = await db.delete(simulations)
      .where(eq(simulations.simulationId, simulationId));
    return true;
  }

  // Simulation Steps CRUD
  async getSimulationSteps(simulationId: string): Promise<SimulationStep[]> {
    return await db.select().from(simulationSteps)
      .where(eq(simulationSteps.simulationId, simulationId))
      .orderBy(asc(simulationSteps.orderIndex));
  }

  async getSimulationStep(stepId: string): Promise<SimulationStep | undefined> {
    const result = await db.select().from(simulationSteps)
      .where(eq(simulationSteps.stepId, stepId))
      .limit(1);
    return result[0];
  }

  async createSimulationStep(data: InsertSimulationStep): Promise<SimulationStep> {
    const result = await db.insert(simulationSteps).values(data as any).returning();
    return result[0];
  }

  async updateSimulationStep(stepId: string, data: Partial<SimulationStep>): Promise<SimulationStep | undefined> {
    const result = await db.update(simulationSteps)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(simulationSteps.stepId, stepId))
      .returning();
    return result[0];
  }

  async deleteSimulationStep(stepId: string): Promise<boolean> {
    await db.delete(simulationSteps).where(eq(simulationSteps.stepId, stepId));
    return true;
  }

  async reorderSimulationSteps(simulationId: string, stepIds: string[]): Promise<void> {
    for (let i = 0; i < stepIds.length; i++) {
      await db.update(simulationSteps)
        .set({ orderIndex: i })
        .where(eq(simulationSteps.stepId, stepIds[i]));
    }
  }

  // Hotspots CRUD
  async getStepHotspots(stepId: string): Promise<SimulationHotspot[]> {
    return await db.select().from(simulationHotspots)
      .where(eq(simulationHotspots.stepId, stepId))
      .orderBy(asc(simulationHotspots.orderIndex));
  }

  async getHotspot(hotspotId: string): Promise<SimulationHotspot | undefined> {
    const result = await db.select().from(simulationHotspots)
      .where(eq(simulationHotspots.hotspotId, hotspotId))
      .limit(1);
    return result[0];
  }

  async createHotspot(data: InsertSimulationHotspot): Promise<SimulationHotspot> {
    const result = await db.insert(simulationHotspots).values(data as any).returning();
    return result[0];
  }

  async updateHotspot(hotspotId: string, data: Partial<SimulationHotspot>): Promise<SimulationHotspot | undefined> {
    const result = await db.update(simulationHotspots)
      .set(data)
      .where(eq(simulationHotspots.hotspotId, hotspotId))
      .returning();
    return result[0];
  }

  async deleteHotspot(hotspotId: string): Promise<boolean> {
    await db.delete(simulationHotspots).where(eq(simulationHotspots.hotspotId, hotspotId));
    return true;
  }

  // Simulation Attempts
  async getUserSimulationAttempts(userId: string, simulationId?: string): Promise<SimulationAttempt[]> {
    if (simulationId) {
      return await db.select().from(simulationAttempts)
        .where(and(
          eq(simulationAttempts.userId, userId),
          eq(simulationAttempts.simulationId, simulationId)
        ))
        .orderBy(desc(simulationAttempts.startedAt));
    }
    return await db.select().from(simulationAttempts)
      .where(eq(simulationAttempts.userId, userId))
      .orderBy(desc(simulationAttempts.startedAt));
  }

  async getSimulationAttempt(attemptId: string): Promise<SimulationAttempt | undefined> {
    const result = await db.select().from(simulationAttempts)
      .where(eq(simulationAttempts.attemptId, attemptId))
      .limit(1);
    return result[0];
  }

  async createSimulationAttempt(data: InsertSimulationAttempt): Promise<SimulationAttempt> {
    const result = await db.insert(simulationAttempts).values(data as any).returning();
    return result[0];
  }

  async updateSimulationAttempt(attemptId: string, data: Partial<SimulationAttempt>): Promise<SimulationAttempt | undefined> {
    const result = await db.update(simulationAttempts)
      .set({ ...data, lastActivityAt: new Date() })
      .where(eq(simulationAttempts.attemptId, attemptId))
      .returning();
    return result[0];
  }

  // Step Results
  async getAttemptStepResults(attemptId: string): Promise<SimulationStepResult[]> {
    return await db.select().from(simulationStepResults)
      .where(eq(simulationStepResults.attemptId, attemptId))
      .orderBy(asc(simulationStepResults.completedAt));
  }

  async createStepResult(data: InsertSimulationStepResult): Promise<SimulationStepResult> {
    const result = await db.insert(simulationStepResults).values(data as any).returning();
    return result[0];
  }

  // Simulation Analytics
  async getSimulationAnalytics(simulationId: string): Promise<{
    totalAttempts: number;
    uniqueLearners: number;
    averageScore: number;
    passRate: number;
    averageTimeSeconds: number;
  }> {
    const attempts = await db.select().from(simulationAttempts)
      .where(eq(simulationAttempts.simulationId, simulationId));
    
    const completedAttempts = attempts.filter(a => a.status === "completed");
    const uniqueUsers = new Set(attempts.map(a => a.userId)).size;
    const avgScore = completedAttempts.length > 0
      ? completedAttempts.reduce((sum, a) => sum + (a.percentageScore || 0), 0) / completedAttempts.length
      : 0;
    const passRate = completedAttempts.length > 0
      ? (completedAttempts.filter(a => a.passed).length / completedAttempts.length) * 100
      : 0;
    const avgTime = completedAttempts.length > 0
      ? completedAttempts.reduce((sum, a) => sum + (a.totalTimeSeconds || 0), 0) / completedAttempts.length
      : 0;

    return {
      totalAttempts: attempts.length,
      uniqueLearners: uniqueUsers,
      averageScore: Math.round(avgScore),
      passRate: Math.round(passRate),
      averageTimeSeconds: Math.round(avgTime),
    };
  }

  async getStepClickHeatmap(stepId: string): Promise<{ x: number; y: number; count: number }[]> {
    // Only the click position is needed (the whole-row select used to fail on a mis-named column; see schema.ts).
    const results = await db.select({ clickX: simulationStepResults.clickX, clickY: simulationStepResults.clickY })
      .from(simulationStepResults)
      .where(eq(simulationStepResults.stepId, stepId));

    // Aggregate click positions
    const heatmapData: { [key: string]: { x: number; y: number; count: number } } = {};
    for (const result of results) {
      if (result.clickX !== null && result.clickY !== null) {
        // Round to nearest 5% for grouping
        const roundedX = Math.round((result.clickX || 0) / 5) * 5;
        const roundedY = Math.round((result.clickY || 0) / 5) * 5;
        const key = `${roundedX}-${roundedY}`;
        if (!heatmapData[key]) {
          heatmapData[key] = { x: roundedX, y: roundedY, count: 0 };
        }
        heatmapData[key].count++;
      }
    }
    return Object.values(heatmapData);
  }

  // Simulation Unit Links
  async linkSimulationToUnit(data: InsertSimulationUnitLink): Promise<SimulationUnitLink> {
    const result = await db.insert(simulationUnitLinks).values(data as any).returning();
    return result[0];
  }

  async getUnitSimulations(unitId: string): Promise<Simulation[]> {
    const links = await db.select().from(simulationUnitLinks)
      .where(eq(simulationUnitLinks.unitId, unitId));
    
    if (links.length === 0) return [];
    
    const simulationIds = links.map(l => l.simulationId);
    return await db.select().from(simulations)
      .where(inArray(simulations.simulationId, simulationIds));
  }

  async getLessonSimulations(lessonId: string): Promise<Simulation[]> {
    const links = await db.select().from(simulationUnitLinks)
      .where(eq(simulationUnitLinks.lessonId, lessonId));
    
    if (links.length === 0) return [];
    
    const simulationIds = links.map(l => l.simulationId);
    return await db.select().from(simulations)
      .where(inArray(simulations.simulationId, simulationIds));
  }

  async getUnitSimulationsWithLinks(unitId: string): Promise<(Simulation & { link: SimulationUnitLink })[]> {
    const links = await db.select().from(simulationUnitLinks)
      .where(eq(simulationUnitLinks.unitId, unitId))
      .orderBy(asc(simulationUnitLinks.orderIndex));
    
    if (links.length === 0) return [];
    
    const result: (Simulation & { link: SimulationUnitLink })[] = [];
    for (const link of links) {
      const sim = await db.select().from(simulations)
        .where(eq(simulations.simulationId, link.simulationId))
        .then(rows => rows[0]);
      if (sim) {
        result.push({ ...sim, link });
      }
    }
    return result;
  }

  async unlinkSimulation(linkId: string): Promise<void> {
    await db.delete(simulationUnitLinks)
      .where(eq(simulationUnitLinks.linkId, linkId));
  }

  async updateSimulationLink(linkId: string, updates: Partial<InsertSimulationUnitLink>): Promise<SimulationUnitLink> {
    const result = await db.update(simulationUnitLinks)
      .set(updates as any)
      .where(eq(simulationUnitLinks.linkId, linkId))
      .returning();
    return result[0];
  }

  async getSimulationLinks(simulationId: string): Promise<SimulationUnitLink[]> {
    return await db.select().from(simulationUnitLinks)
      .where(eq(simulationUnitLinks.simulationId, simulationId));
  }

  // CMS Product Enrollments
  async getCMSProductEnrollments(userId: string): Promise<CMSProductEnrollment[]> {
    return await db.select().from(cmsProductEnrollments)
      .where(eq(cmsProductEnrollments.userId, userId))
      .orderBy(desc(cmsProductEnrollments.enrolledAt));
  }

  async getCMSProductEnrollment(userId: string, productId: string): Promise<CMSProductEnrollment | undefined> {
    const result = await db.select().from(cmsProductEnrollments)
      .where(and(
        eq(cmsProductEnrollments.userId, userId),
        eq(cmsProductEnrollments.productId, productId)
      ))
      .limit(1);
    return result[0];
  }

  async createCMSProductEnrollment(data: InsertCMSProductEnrollment): Promise<CMSProductEnrollment> {
    const result = await db.insert(cmsProductEnrollments).values(data as any).returning();
    return result[0];
  }

  async updateCMSProductEnrollment(enrollmentId: string, data: Partial<CMSProductEnrollment>): Promise<CMSProductEnrollment | undefined> {
    const result = await db.update(cmsProductEnrollments)
      .set({ ...data, updatedAt: new Date() } as any)
      .where(eq(cmsProductEnrollments.enrollmentId, enrollmentId))
      .returning();
    return result[0];
  }

  async getUserProductsWithProgress(userId: string): Promise<CMSProductWithProgress[]> {
    const enrolledProducts = await db.select({
      enrollment: cmsProductEnrollments,
      product: cmsProducts,
    })
      .from(cmsProductEnrollments)
      .innerJoin(cmsProducts, eq(cmsProductEnrollments.productId, cmsProducts.productId))
      .where(eq(cmsProductEnrollments.userId, userId))
      .orderBy(desc(cmsProductEnrollments.enrolledAt));

    if (enrolledProducts.length === 0) return [];

    // Fetch all unit progress for this user once
    const allUnitProgress = await this.getUserUnitProgress(userId);
    const completedUnitIds = new Set(
      allUnitProgress.filter((p: any) => p.status === "completed").map((p: any) => p.unitId)
    );

    // Batch: fetch all product-module links for all enrolled products in one query
    const productIds = enrolledProducts.map(ep => ep.product.productId);
    const allProdModLinks = await db.select().from(cmsProductModules)
      .where(inArray(cmsProductModules.productId, productIds))
      .orderBy(asc(cmsProductModules.orderIndex));

    // Batch: fetch all module-unit links for all modules in one query
    const allModuleIds = [...new Set(allProdModLinks.map(l => l.moduleId))];
    const allModUnitLinks = allModuleIds.length > 0
      ? await db.select().from(cmsModuleUnits).where(inArray(cmsModuleUnits.moduleId, allModuleIds))
      : [];

    // Index: module-unit links by moduleId
    const unitsByModule = new Map<string, typeof allModUnitLinks>();
    for (const link of allModUnitLinks) {
      const arr = unitsByModule.get(link.moduleId) || [];
      arr.push(link);
      unitsByModule.set(link.moduleId, arr);
    }

    // Index: product-module links by productId
    const modulesByProduct = new Map<string, typeof allProdModLinks>();
    for (const link of allProdModLinks) {
      const arr = modulesByProduct.get(link.productId) || [];
      arr.push(link);
      modulesByProduct.set(link.productId, arr);
    }

    const results: CMSProductWithProgress[] = [];

    for (const ep of enrolledProducts) {
      const toISOStr = (val: Date | string | null | undefined): string | null => {
        if (!val) return null;
        if (val instanceof Date) return val.toISOString();
        return String(val);
      };

      const prodModLinks = modulesByProduct.get(ep.product.productId) || [];

      let totalUnitCount = 0;
      let completedUnitCount = 0;
      let completedModuleCount = 0;
      for (const pmLink of prodModLinks) {
        const muLinks = unitsByModule.get(pmLink.moduleId) || [];
        totalUnitCount += muLinks.length;
        const doneInModule = muLinks.filter(mu => completedUnitIds.has(mu.unitId)).length;
        completedUnitCount += doneInModule;
        if (muLinks.length > 0 && doneInModule === muLinks.length) {
          completedModuleCount++;
        }
      }

      // Compute live progress percentage from unit completions
      const liveProgress = totalUnitCount > 0 ? Math.round((completedUnitCount / totalUnitCount) * 100) : (ep.enrollment.progress || 0);

      results.push({
        productId: ep.product.productId,
        productKey: ep.product.productKey,
        title: ep.product.title,
        shortDescription: ep.product.shortDescription,
        longDescription: ep.product.longDescription,
        difficulty: ep.product.difficulty,
        estimatedDurationMins: ep.product.estimatedDurationMins,
        thumbnailAssetId: ep.product.thumbnailAssetId,
        enrollmentId: ep.enrollment.enrollmentId,
        enrollmentStatus: ep.enrollment.status as ProductEnrollmentStatus,
        progress: liveProgress,
        enrolledAt: toISOStr(ep.enrollment.enrolledAt),
        startedAt: toISOStr(ep.enrollment.startedAt),
        completedAt: toISOStr(ep.enrollment.completedAt),
        dueDate: toISOStr(ep.enrollment.dueDate),
        lastAccessedAt: toISOStr(ep.enrollment.lastAccessedAt),
        score: ep.enrollment.score,
        moduleCount: prodModLinks.length,
        completedModules: completedModuleCount,
        unitCount: totalUnitCount,
        completedUnits: completedUnitCount,
      });
    }

    return results;
  }

  async enrollUserInProduct(userId: string, productId: string, assignedBy?: string): Promise<CMSProductEnrollment> {
    // Check if already enrolled
    const existing = await this.getCMSProductEnrollment(userId, productId);
    if (existing) {
      return existing;
    }

    // Create new enrollment
    const enrollment = await this.createCMSProductEnrollment({
      userId,
      productId,
      status: "not_started",
      progress: 0,
      enrolledAt: new Date(),
      assignedBy: assignedBy || null,
    });

    return enrollment;
  }

  async getProductEnrollmentStats(): Promise<{ productId: string; enrollmentCount: number }[]> {
    const result = await db.execute(sql`
      SELECT product_id, COUNT(*)::int as enrollment_count
      FROM learnhub.cms_product_enrollments
      GROUP BY product_id
    `);
    return (result.rows as any[]).map(r => ({
      productId: r.product_id,
      enrollmentCount: r.enrollment_count,
    }));
  }

  // ========================================
  // USER ACCESS CONTEXT METHODS
  // ========================================

  async getUserSystemRoles(userId: string): Promise<string[]> {
    const result = await db.execute(sql`
      SELECT system_role FROM learnhub.user_system_roles WHERE user_id = ${userId}::uuid
    `);
    return (result.rows as any[]).map(r => r.system_role);
  }

  async getUserOrgAssignment(userId: string): Promise<any | null> {
    const result = await db.execute(sql`
      SELECT 
        uoa.org_id,
        o.name as org_name,
        uoa.business_unit_id,
        bu.name as bu_name,
        uoa.product_id,
        p.title as product_name,
        uoa.job_role,
        uoa.job_title
      FROM learnhub.user_org_assignments uoa
      LEFT JOIN learnhub.organizations o ON uoa.org_id = o.org_id
      LEFT JOIN learnhub.business_units bu ON uoa.business_unit_id = bu.bu_id
      LEFT JOIN learnhub.cms_products p ON uoa.product_id = p.product_id
      WHERE uoa.user_id = ${userId} AND uoa.is_primary = true
      LIMIT 1
    `);
    if (result.rows.length === 0) return null;
    const row = result.rows[0] as any;
    return {
      orgId: row.org_id,
      orgName: row.org_name,
      businessUnitId: row.business_unit_id,
      businessUnitName: row.bu_name,
      productId: row.product_id,
      productName: row.product_name,
      jobRole: row.job_role,
      jobTitle: row.job_title,
    };
  }

  async getUsersByBusinessUnit(businessUnitId: string): Promise<{ userId: string; name: string; email: string }[]> {
    const result = await db.execute(sql`
      SELECT DISTINCT 
        u.id as user_id,
        u.name,
        u.email
      FROM learnhub.users u
      JOIN learnhub.user_org_assignments uoa ON u.id = uoa.user_id
      WHERE uoa.business_unit_id = ${businessUnitId}
    `);
    return (result.rows as any[]).map(r => ({
      userId: r.user_id,
      name: r.name,
      email: r.email,
    }));
  }

  async getUserContentRoles(userId: string): Promise<any[]> {
    const result = await db.execute(sql`
      SELECT 
        pcr.product_id,
        p.title as product_name,
        array_agg(pcr.content_role) as roles
      FROM learnhub.product_content_roles pcr
      JOIN learnhub.cms_products p ON pcr.product_id = p.product_id
      WHERE pcr.user_id = ${userId}
      GROUP BY pcr.product_id, p.title
    `);
    return (result.rows as any[]).map(r => ({
      productId: r.product_id,
      productName: r.product_name,
      roles: r.roles,
    }));
  }

  async getUserClientInfo(userId: string): Promise<any | null> {
    const result = await db.execute(sql`
      SELECT 
        cu.client_id,
        co.name as client_name,
        cu.client_role,
        array_agg(cpl.product_id) as licensed_products
      FROM learnhub.client_users cu
      JOIN learnhub.client_organizations co ON cu.client_id = co.client_id
      LEFT JOIN learnhub.client_product_licenses cpl ON cu.client_id = cpl.client_id AND cpl.is_active = true
      WHERE cu.user_id = ${userId} AND cu.is_active = true
      GROUP BY cu.client_id, co.name, cu.client_role
      LIMIT 1
    `);
    if (result.rows.length === 0) return null;
    const row = result.rows[0] as any;
    return {
      clientId: row.client_id,
      clientName: row.client_name,
      clientRole: row.client_role,
      licensedProducts: row.licensed_products?.filter((p: any) => p !== null) || [],
    };
  }

  async getUserAccessContext(userId: string): Promise<any> {
    const user = await this.getUser(userId);
    if (!user) {
      throw new Error("User not found");
    }

    const [systemRoles, orgAssignment, contentRoles, clientInfo] = await Promise.all([
      this.getUserSystemRoles(userId),
      this.getUserOrgAssignment(userId),
      this.getUserContentRoles(userId),
      this.getUserClientInfo(userId),
    ]);

    // Get aggregated entitlements based on all system roles
    const entitlements = aggregateEntitlements(systemRoles as SystemRole[]);

    // Determine console access from entitlements
    const consoleAccess = {
      learnerPortal: entitlements.consoles.includes("learnerPortal"),
      cmsConsole: entitlements.consoles.includes("cmsConsole"),
      instructorConsole: entitlements.consoles.includes("instructorConsole"),
      adminConsole: entitlements.consoles.includes("adminConsole"),
      clientDashboard: entitlements.consoles.includes("clientDashboard"),
    };

    return {
      userId: user.id,
      username: user.username,
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl,
      systemRoles,
      orgAssignment,
      contentRoles,
      clientInfo,
      consoleAccess,
      entitlements, // New: full entitlements object with menus and data access
    };
  }

  async getProductsUserCanAuthor(userId: string): Promise<any[]> {
    // Get user's system roles
    const systemRoles = await this.getUserSystemRoles(userId);
    
    // If admin, return all products
    if (systemRoles.includes("admin")) {
      const allProducts = await db.select().from(cmsProducts);
      return allProducts;
    }

    // Get products where user has content roles
    const contentRoles = await this.getUserContentRoles(userId);
    const productIds = contentRoles.map(cr => cr.productId);
    
    if (productIds.length === 0) {
      // Check if user is at BU level - can author all BU products
      const orgAssignment = await this.getUserOrgAssignment(userId);
      if (orgAssignment?.businessUnitId) {
        const buProducts = await db.select().from(cmsProducts)
          .where(eq(cmsProducts.businessUnitId, orgAssignment.businessUnitId));
        return buProducts;
      }
      
      // Check if user is at Org level - can author all org products
      if (orgAssignment?.orgId) {
        const orgBUs = await db.select().from(businessUnits)
          .where(eq(businessUnits.orgId, orgAssignment.orgId));
        const buIds = orgBUs.map(bu => bu.buId);
        if (buIds.length === 0) return [];
        const orgProducts = await db.select().from(cmsProducts)
          .where(inArray(cmsProducts.businessUnitId, buIds));
        return orgProducts;
      }
      
      return [];
    }

    // Return products where user has explicit content roles
    const products = await db.select().from(cmsProducts)
      .where(inArray(cmsProducts.productId, productIds));
    return products;
  }

  // ========================================
  // ORGANIZATION MANAGEMENT
  // ========================================

  async getOrganizations(): Promise<Organization[]> {
    return await db.select().from(organizations).orderBy(organizations.name);
  }

  async getOrganization(orgId: string): Promise<Organization | undefined> {
    const result = await db.select().from(organizations).where(eq(organizations.orgId, orgId)).limit(1);
    return result[0];
  }

  async createOrganization(org: InsertOrganization): Promise<Organization> {
    const result = await db.insert(organizations).values(org as any).returning();
    return result[0];
  }

  async updateOrganization(orgId: string, data: Partial<Organization>): Promise<Organization | undefined> {
    const result = await db.update(organizations).set({ ...data, updatedAt: new Date() }).where(eq(organizations.orgId, orgId)).returning();
    return result[0];
  }

  async deleteOrganization(orgId: string): Promise<void> {
    await db.delete(organizations).where(eq(organizations.orgId, orgId));
  }

  // ========================================
  // BUSINESS UNIT MANAGEMENT
  // ========================================

  async getBusinessUnits(orgId?: string): Promise<BusinessUnit[]> {
    if (orgId) {
      return await db.select().from(businessUnits).where(eq(businessUnits.orgId, orgId)).orderBy(businessUnits.name);
    }
    return await db.select().from(businessUnits).orderBy(businessUnits.name);
  }

  async getBusinessUnit(buId: string): Promise<BusinessUnit | undefined> {
    const result = await db.select().from(businessUnits).where(eq(businessUnits.buId, buId)).limit(1);
    return result[0];
  }

  async createBusinessUnit(bu: InsertBusinessUnit): Promise<BusinessUnit> {
    const result = await db.insert(businessUnits).values(bu as any).returning();
    return result[0];
  }

  async updateBusinessUnit(buId: string, data: Partial<BusinessUnit>): Promise<BusinessUnit | undefined> {
    const result = await db.update(businessUnits).set({ ...data, updatedAt: new Date() }).where(eq(businessUnits.buId, buId)).returning();
    return result[0];
  }

  async deleteBusinessUnit(buId: string): Promise<void> {
    await db.delete(businessUnits).where(eq(businessUnits.buId, buId));
  }

  // ========================================
  // USER ORG ASSIGNMENT MANAGEMENT
  // ========================================

  async getUserOrgAssignments(userId?: string): Promise<UserOrgAssignment[]> {
    if (userId) {
      return await db.select().from(userOrgAssignments).where(eq(userOrgAssignments.userId, userId));
    }
    return await db.select().from(userOrgAssignments);
  }

  async createUserOrgAssignment(assignment: InsertUserOrgAssignment): Promise<UserOrgAssignment> {
    const result = await db.insert(userOrgAssignments).values(assignment as any).returning();
    return result[0];
  }

  async updateUserOrgAssignment(assignmentId: string, data: Partial<UserOrgAssignment>): Promise<UserOrgAssignment | undefined> {
    const result = await db.update(userOrgAssignments).set(data).where(eq(userOrgAssignments.assignmentId, assignmentId)).returning();
    return result[0];
  }

  async deleteUserOrgAssignment(assignmentId: string): Promise<void> {
    await db.delete(userOrgAssignments).where(eq(userOrgAssignments.assignmentId, assignmentId));
  }

  // ========================================
  // USER SYSTEM ROLE MANAGEMENT
  // ========================================

  async getAllUserSystemRoles(): Promise<(UserSystemRole & { username: string; email: string })[]> {
    const result = await db.execute(sql`
      SELECT usr.*, u.username, u.email
      FROM learnhub.user_system_roles usr
      JOIN learnhub.users u ON usr.user_id = u.id
      ORDER BY u.username, usr.system_role
    `);
    return (result.rows as any[]).map(r => ({
      id: r.id,
      userId: r.user_id,
      systemRole: r.system_role,
      grantedAt: r.granted_at,
      grantedBy: r.granted_by,
      username: r.username,
      email: r.email,
    }));
  }

  async getUserSystemRolesById(userId: string): Promise<UserSystemRole[]> {
    return await db.select().from(userSystemRoles).where(eq(userSystemRoles.userId, userId));
  }

  async addUserSystemRole(data: InsertUserSystemRole): Promise<UserSystemRole> {
    // Check if role already exists using Drizzle ORM for consistent camelCase
    const existing = await db.select().from(userSystemRoles)
      .where(and(
        eq(userSystemRoles.userId, data.userId),
        eq(userSystemRoles.systemRole, data.systemRole as SystemRole)
      ))
      .limit(1);
    if (existing.length > 0) {
      return existing[0];
    }
    const result = await db.insert(userSystemRoles).values(data as any).returning();
    return result[0];
  }

  async removeUserSystemRole(userId: string, role: SystemRole): Promise<void> {
    await db.execute(sql`
      DELETE FROM learnhub.user_system_roles 
      WHERE user_id = ${userId}::uuid AND system_role = ${role}
    `);
  }

  // ========================================
  // PRODUCT CONTENT ROLE MANAGEMENT
  // ========================================

  async getAllProductContentRoles(): Promise<(ProductContentRole & { username: string; productTitle: string })[]> {
    const result = await db.execute(sql`
      SELECT pcr.*, u.username, p.title as product_title
      FROM learnhub.product_content_roles pcr
      JOIN learnhub.users u ON pcr.user_id = u.id
      JOIN learnhub.cms_products p ON pcr.product_id = p.product_id
      ORDER BY p.title, u.username, pcr.content_role
    `);
    return (result.rows as any[]).map(r => ({
      id: r.id,
      userId: r.user_id,
      productId: r.product_id,
      contentRole: r.content_role,
      assignedAt: r.assigned_at,
      assignedBy: r.assigned_by,
      username: r.username,
      productTitle: r.product_title,
    }));
  }

  async getProductContentRolesForUser(userId: string): Promise<ProductContentRole[]> {
    return await db.select().from(productContentRoles).where(eq(productContentRoles.userId, userId));
  }

  async getProductContentRolesForProduct(productId: string): Promise<(ProductContentRole & { username: string })[]> {
    const result = await db.execute(sql`
      SELECT pcr.*, u.username
      FROM learnhub.product_content_roles pcr
      JOIN learnhub.users u ON pcr.user_id = u.id
      WHERE pcr.product_id = ${productId}::uuid
      ORDER BY u.username
    `);
    return (result.rows as any[]).map(r => ({
      id: r.id,
      userId: r.user_id,
      productId: r.product_id,
      contentRole: r.content_role,
      assignedAt: r.assigned_at,
      assignedBy: r.assigned_by,
      username: r.username,
    }));
  }

  async addProductContentRole(data: InsertProductContentRole): Promise<ProductContentRole> {
    // Check if role already exists using Drizzle ORM for consistent camelCase
    const existing = await db.select().from(productContentRoles)
      .where(and(
        eq(productContentRoles.userId, data.userId),
        eq(productContentRoles.productId, data.productId),
        eq(productContentRoles.contentRole, data.contentRole as ContentRole)
      ))
      .limit(1);
    if (existing.length > 0) {
      return existing[0];
    }
    const result = await db.insert(productContentRoles).values(data as any).returning();
    return result[0];
  }

  async updateProductContentRole(id: string, data: Partial<ProductContentRole>): Promise<ProductContentRole | undefined> {
    const result = await db.update(productContentRoles).set(data).where(eq(productContentRoles.id, id)).returning();
    return result[0];
  }

  async removeProductContentRole(id: string): Promise<void> {
    await db.delete(productContentRoles).where(eq(productContentRoles.id, id));
  }

  // ========================================
  // CONSOLE ACCESS MATRIX
  // ========================================

  async getConsoleAccessMatrix(): Promise<Array<{
    userId: string;
    username: string;
    email: string;
    systemRoles: SystemRole[];
    learnerPortal: boolean;
    cmsConsole: boolean;
    instructorConsole: boolean;
    adminConsole: boolean;
  }>> {
    const result = await db.execute(sql`
      SELECT 
        u.id as user_id,
        u.username,
        u.email,
        COALESCE(array_agg(DISTINCT usr.system_role) FILTER (WHERE usr.system_role IS NOT NULL), ARRAY[]::varchar[]) as system_roles
      FROM learnhub.users u
      LEFT JOIN learnhub.user_system_roles usr ON u.id = usr.user_id
      WHERE u.is_active = true
      GROUP BY u.id, u.username, u.email
      ORDER BY u.username
    `);
    
    return (result.rows as any[]).map(r => {
      const roles = r.system_roles as SystemRole[];
      return {
        userId: r.user_id,
        username: r.username,
        email: r.email,
        systemRoles: roles,
        learnerPortal: roles.includes('learner') || roles.length === 0,
        cmsConsole: roles.includes('admin') || roles.includes('author'),
        instructorConsole: roles.includes('admin') || roles.includes('instructor'),
        adminConsole: roles.includes('admin'),
      };
    });
  }

  // ─── Video Watch Progress ─────────────────────────────────────────────
  async getVideoProgress(userId: string, unitId: string, blockIndex: number): Promise<VideoWatchProgress | undefined> {
    const result = await db.select().from(videoWatchProgress)
      .where(and(
        eq(videoWatchProgress.userId, userId),
        eq(videoWatchProgress.unitId, unitId),
        eq(videoWatchProgress.blockIndex, blockIndex)
      ))
      .limit(1);
    return result[0];
  }

  async upsertVideoProgress(data: InsertVideoWatchProgress): Promise<VideoWatchProgress> {
    const existing = await this.getVideoProgress(data.userId, data.unitId, data.blockIndex ?? 0);
    if (existing) {
      const [updated] = await db.update(videoWatchProgress)
        .set({
          currentTime: data.currentTime,
          duration: data.duration,
          percentWatched: data.percentWatched,
          maxReachedTime: Math.max(existing.maxReachedTime, data.maxReachedTime ?? 0),
          playbackSpeed: data.playbackSpeed,
          volume: data.volume,
          lastWatchedAt: new Date(),
        } as any)
        .where(eq(videoWatchProgress.progressId, existing.progressId))
        .returning();
      return updated;
    }
    const [created] = await db.insert(videoWatchProgress)
      .values({ ...data, lastWatchedAt: new Date() } as any)
      .returning();
    return created;
  }

  // ─── Video Bookmarks ─────────────────────────────────────────────────
  async getVideoBookmarks(userId: string, unitId: string, blockIndex: number): Promise<VideoBookmark[]> {
    return await db.select().from(videoBookmarks)
      .where(and(
        eq(videoBookmarks.userId, userId),
        eq(videoBookmarks.unitId, unitId),
        eq(videoBookmarks.blockIndex, blockIndex)
      ))
      .orderBy(asc(videoBookmarks.timestamp));
  }

  async createVideoBookmark(data: InsertVideoBookmark): Promise<VideoBookmark> {
    const [created] = await db.insert(videoBookmarks)
      .values(data as any)
      .returning();
    return created;
  }

  async deleteVideoBookmark(bookmarkId: string, userId: string): Promise<boolean> {
    const result = await db.delete(videoBookmarks)
      .where(and(
        eq(videoBookmarks.bookmarkId, bookmarkId),
        eq(videoBookmarks.userId, userId)
      ))
      .returning();
    return result.length > 0;
  }

  // ─── Document View Progress ───────────────────────────────────────────
  async getDocumentProgress(userId: string, unitId: string, blockIndex: number): Promise<DocumentViewProgress | undefined> {
    const result = await db.select().from(documentViewProgress)
      .where(and(
        eq(documentViewProgress.userId, userId),
        eq(documentViewProgress.unitId, unitId),
        eq(documentViewProgress.blockIndex, blockIndex)
      ))
      .limit(1);
    return result[0];
  }

  async upsertDocumentProgress(data: InsertDocumentViewProgress): Promise<DocumentViewProgress> {
    const existing = await this.getDocumentProgress(data.userId, data.unitId, data.blockIndex ?? 0);
    if (existing) {
      const [updated] = await db.update(documentViewProgress)
        .set({
          currentPage: data.currentPage,
          totalPages: data.totalPages,
          percentViewed: data.percentViewed,
          maxPageReached: Math.max(existing.maxPageReached, data.maxPageReached ?? 1),
          pagesViewed: data.pagesViewed,
          lastViewedAt: new Date(),
        } as any)
        .where(eq(documentViewProgress.progressId, existing.progressId))
        .returning();
      return updated;
    }
    const [created] = await db.insert(documentViewProgress)
      .values({ ...data, lastViewedAt: new Date() } as any)
      .returning();
    return created;
  }

  // ─── Document Notes ───────────────────────────────────────────────────
  async getDocumentNotes(userId: string, unitId: string, blockIndex: number): Promise<DocumentNote[]> {
    return await db.select().from(documentNotes)
      .where(and(
        eq(documentNotes.userId, userId),
        eq(documentNotes.unitId, unitId),
        eq(documentNotes.blockIndex, blockIndex)
      ))
      .orderBy(asc(documentNotes.createdAt));
  }

  async createDocumentNote(data: InsertDocumentNote): Promise<DocumentNote> {
    const [created] = await db.insert(documentNotes)
      .values(data as any)
      .returning();
    return created;
  }

  async deleteDocumentNote(noteId: string, userId: string): Promise<boolean> {
    const result = await db.delete(documentNotes)
      .where(and(
        eq(documentNotes.noteId, noteId),
        eq(documentNotes.userId, userId)
      ))
      .returning();
    return result.length > 0;
  }

  // ==================== SCORM ====================

  async createScormPackage(data: InsertScormPackage): Promise<ScormPackage> {
    const [created] = await db.insert(scormPackages).values(data as any).returning();
    return created;
  }

  async getScormPackage(packageId: string): Promise<ScormPackage | undefined> {
    const [pkg] = await db.select().from(scormPackages).where(eq(scormPackages.packageId, packageId));
    return pkg;
  }

  async getScormPackageByAssetId(assetId: string): Promise<ScormPackage | undefined> {
    const [pkg] = await db.select().from(scormPackages).where(eq(scormPackages.assetId, assetId));
    return pkg;
  }

  async updateScormPackage(packageId: string, data: Partial<ScormPackage>): Promise<ScormPackage | undefined> {
    const [updated] = await db.update(scormPackages)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(scormPackages.packageId, packageId))
      .returning();
    return updated;
  }

  async getScormRuntimeData(userId: string, unitId: string, packageId: string): Promise<ScormRuntimeData | undefined> {
    const [data] = await db.select().from(scormRuntimeData)
      .where(and(
        eq(scormRuntimeData.userId, userId),
        eq(scormRuntimeData.unitId, unitId),
        eq(scormRuntimeData.packageId, packageId)
      ));
    return data;
  }

  async upsertScormRuntimeData(data: InsertScormRuntimeData): Promise<ScormRuntimeData> {
    // Try to find existing
    const existing = await this.getScormRuntimeData(data.userId, data.unitId, data.packageId);
    if (existing) {
      const [updated] = await db.update(scormRuntimeData)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(scormRuntimeData.id, existing.id))
        .returning();
      return updated;
    }
    const [created] = await db.insert(scormRuntimeData).values(data as any).returning();
    return created;
  }

  // Learner Profiles
  async getLearnerProfile(userId: string): Promise<LearnerProfile | undefined> {
    const result = await db.select().from(learnerProfiles)
      .where(eq(learnerProfiles.userId, userId)).limit(1);
    return result[0];
  }

  async upsertLearnerProfile(userId: string, data: Partial<InsertLearnerProfile>): Promise<LearnerProfile> {
    const existing = await this.getLearnerProfile(userId);
    if (existing) {
      const [updated] = await db.update(learnerProfiles)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(learnerProfiles.userId, userId))
        .returning();
      return updated;
    }
    const [created] = await db.insert(learnerProfiles)
      .values({ ...data, userId } as any)
      .returning();
    return created;
  }

  // Diagnostic Results
  async getDiagnosticResult(userId: string, productId: string): Promise<DiagnosticResult | undefined> {
    const result = await db.select().from(diagnosticResults)
      .where(and(
        eq(diagnosticResults.userId, userId),
        eq(diagnosticResults.productId, productId)
      ))
      .orderBy(desc(diagnosticResults.createdAt))
      .limit(1);
    return result[0];
  }

  async createDiagnosticResult(data: InsertDiagnosticResult): Promise<DiagnosticResult> {
    const [created] = await db.insert(diagnosticResults).values(data as any).returning();
    return created;
  }

  // Activity Heatmap
  async getActivityHeatmap(userId: string, days: number): Promise<Array<{ date: string; count: number }>> {
    const since = new Date();
    since.setDate(since.getDate() - days);
    const result = await db.execute(sql`
      SELECT DATE(created_at AT TIME ZONE 'UTC') as date, COUNT(*)::int as count
      FROM learnhub.activity_events
      WHERE user_id = ${userId} AND created_at >= ${since}
      GROUP BY DATE(created_at AT TIME ZONE 'UTC')
      ORDER BY date ASC
    `);
    return (result.rows || result) as Array<{ date: string; count: number }>;
  }

  // Studio Imports
  async createStudioImport(data: InsertCmsStudioImport): Promise<CmsStudioImport> {
    const [created] = await db.insert(cmsStudioImports).values(data as any).returning();
    return created;
  }

  async getStudioImportByProjectId(studioProjectId: string): Promise<CmsStudioImport | undefined> {
    const [existing] = await db.select().from(cmsStudioImports)
      .where(eq(cmsStudioImports.studioProjectId, studioProjectId));
    return existing;
  }

  async getStudioImports(): Promise<CmsStudioImport[]> {
    return await db.select().from(cmsStudioImports)
      .orderBy(desc(cmsStudioImports.importedAt));
  }

  async updateStudioImport(importId: string, data: Partial<CmsStudioImport>): Promise<CmsStudioImport | undefined> {
    const [updated] = await db.update(cmsStudioImports)
      .set(data)
      .where(eq(cmsStudioImports.importId, importId))
      .returning();
    return updated;
  }

  // ── Feedback System ──

  async createUnitFeedback(data: InsertUnitFeedback): Promise<UnitFeedback> {
    const [created] = await db.insert(unitFeedback).values(data as any).returning();
    return created;
  }

  async getUserUnitFeedback(userId: string, unitId: string): Promise<UnitFeedback | undefined> {
    const [existing] = await db.select().from(unitFeedback)
      .where(and(eq(unitFeedback.userId, userId), eq(unitFeedback.unitId, unitId)));
    return existing;
  }

  async getUnitFeedbackStats(unitId: string): Promise<{ positive: number; negative: number; tags: Record<string, number>; total: number }> {
    const rows = await db.select().from(unitFeedback).where(eq(unitFeedback.unitId, unitId));
    const positive = rows.filter(r => r.sentiment === "positive").length;
    const negative = rows.filter(r => r.sentiment === "negative").length;
    const tags: Record<string, number> = {};
    for (const row of rows) {
      const t = (row.tags as string[]) || [];
      for (const tag of t) { tags[tag] = (tags[tag] || 0) + 1; }
    }
    return { positive, negative, tags, total: rows.length };
  }

  async createCourseCompletionSurvey(data: InsertCourseCompletionSurvey): Promise<CourseCompletionSurvey> {
    const [created] = await db.insert(courseCompletionSurveys).values(data as any).returning();
    return created;
  }

  async getUserCourseSurvey(userId: string, productId: string): Promise<CourseCompletionSurvey | undefined> {
    const [existing] = await db.select().from(courseCompletionSurveys)
      .where(and(eq(courseCompletionSurveys.userId, userId), eq(courseCompletionSurveys.productId, productId)));
    return existing;
  }

  async getProductSurveyStats(productId: string): Promise<{ avgOverall: number; avgRelevance: number; avgDifficulty: number; avgNps: number; total: number }> {
    const rows = await db.select().from(courseCompletionSurveys)
      .where(eq(courseCompletionSurveys.productId, productId));
    if (rows.length === 0) return { avgOverall: 0, avgRelevance: 0, avgDifficulty: 0, avgNps: 0, total: 0 };
    const avg = (vals: number[]) => vals.reduce((a, b) => a + b, 0) / vals.length;
    return {
      avgOverall: +avg(rows.map(r => r.overallRating)).toFixed(1),
      avgRelevance: +avg(rows.map(r => r.relevanceRating)).toFixed(1),
      avgDifficulty: +avg(rows.map(r => r.difficultyRating)).toFixed(1),
      avgNps: +avg(rows.filter(r => r.npsScore != null).map(r => r.npsScore!)).toFixed(1),
      total: rows.length,
    };
  }

  async createInstructorFeedback(data: InsertInstructorFeedback): Promise<InstructorFeedback> {
    const [created] = await db.insert(instructorFeedback).values(data as any).returning();
    return created;
  }

  async getUserInstructorFeedback(userId: string, instructorId: string, cohortId: string): Promise<InstructorFeedback | undefined> {
    const [existing] = await db.select().from(instructorFeedback)
      .where(and(
        eq(instructorFeedback.userId, userId),
        eq(instructorFeedback.instructorId, instructorId),
        eq(instructorFeedback.cohortId, cohortId)
      ));
    return existing;
  }

  async getInstructorFeedbackStats(instructorId: string): Promise<{ avgKnowledge: number; avgPace: number; avgEngagement: number; recommendRate: number; total: number }> {
    const rows = await db.select().from(instructorFeedback)
      .where(eq(instructorFeedback.instructorId, instructorId));
    if (rows.length === 0) return { avgKnowledge: 0, avgPace: 0, avgEngagement: 0, recommendRate: 0, total: 0 };
    const avg = (vals: number[]) => vals.reduce((a, b) => a + b, 0) / vals.length;
    const recs = rows.filter(r => r.wouldRecommend != null);
    return {
      avgKnowledge: +avg(rows.map(r => r.knowledgeRating)).toFixed(1),
      avgPace: +avg(rows.map(r => r.paceRating)).toFixed(1),
      avgEngagement: +avg(rows.map(r => r.engagementRating)).toFixed(1),
      recommendRate: recs.length > 0 ? +(recs.filter(r => r.wouldRecommend).length / recs.length * 100).toFixed(0) : 0,
      total: rows.length,
    };
  }

  async getCohortFeedback(cohortId: string): Promise<InstructorFeedback[]> {
    return await db.select().from(instructorFeedback)
      .where(eq(instructorFeedback.cohortId, cohortId))
      .orderBy(desc(instructorFeedback.createdAt));
  }

  async createPlatformNps(data: InsertPlatformNps): Promise<PlatformNps> {
    const [created] = await db.insert(platformNps).values(data as any).returning();
    return created;
  }

  async getLatestUserNps(userId: string): Promise<PlatformNps | undefined> {
    const [latest] = await db.select().from(platformNps)
      .where(eq(platformNps.userId, userId))
      .orderBy(desc(platformNps.createdAt))
      .limit(1);
    return latest;
  }

  async getPlatformNpsStats(): Promise<{ avgScore: number; promoters: number; passives: number; detractors: number; npsScore: number; total: number }> {
    const rows = await db.select().from(platformNps).orderBy(desc(platformNps.createdAt));
    if (rows.length === 0) return { avgScore: 0, promoters: 0, passives: 0, detractors: 0, npsScore: 0, total: 0 };
    const promoters = rows.filter(r => r.score >= 9).length;
    const passives = rows.filter(r => r.score >= 7 && r.score <= 8).length;
    const detractors = rows.filter(r => r.score <= 6).length;
    return {
      avgScore: +(rows.reduce((a, b) => a + b.score, 0) / rows.length).toFixed(1),
      promoters,
      passives,
      detractors,
      npsScore: +((promoters - detractors) / rows.length * 100).toFixed(0),
      total: rows.length,
    };
  }

  // The outer columns are written out with their table name. Drizzle renders ${col} without a table prefix in a
  // single-table select, so "WHERE unit_id = ${unitFeedback.unitId}" compared cms_learning_units with itself, the
  // sub-select returned every row, and the admin Feedback page failed with 500.
  async getAllUnitFeedback(): Promise<(UnitFeedback & { unitTitle?: string; userName?: string })[]> {
    const rows = await db.select({
      feedbackId: unitFeedback.feedbackId,
      userId: unitFeedback.userId,
      unitId: unitFeedback.unitId,
      sentiment: unitFeedback.sentiment,
      tags: unitFeedback.tags,
      comment: unitFeedback.comment,
      createdAt: unitFeedback.createdAt,
      unitTitle: sql<string>`(SELECT lu.title FROM learnhub.cms_learning_units lu WHERE lu.unit_id = "unit_feedback"."unit_id")`,
      userName: sql<string>`(SELECT u.name FROM learnhub.users u WHERE u.id = "unit_feedback"."user_id")`,
    }).from(unitFeedback).orderBy(desc(unitFeedback.createdAt));
    return rows as any;
  }

  async getAllCourseSurveys(): Promise<(CourseCompletionSurvey & { productTitle?: string; userName?: string })[]> {
    const rows = await db.select({
      surveyId: courseCompletionSurveys.surveyId,
      userId: courseCompletionSurveys.userId,
      productId: courseCompletionSurveys.productId,
      overallRating: courseCompletionSurveys.overallRating,
      relevanceRating: courseCompletionSurveys.relevanceRating,
      difficultyRating: courseCompletionSurveys.difficultyRating,
      npsScore: courseCompletionSurveys.npsScore,
      canApplyInRole: courseCompletionSurveys.canApplyInRole,
      mostValuable: courseCompletionSurveys.mostValuable,
      improvements: courseCompletionSurveys.improvements,
      createdAt: courseCompletionSurveys.createdAt,
      productTitle: sql<string>`(SELECT p.title FROM learnhub.cms_products p WHERE p.product_id = "course_completion_surveys"."product_id")`,
      userName: sql<string>`(SELECT u.name FROM learnhub.users u WHERE u.id = "course_completion_surveys"."user_id")`,
    }).from(courseCompletionSurveys).orderBy(desc(courseCompletionSurveys.createdAt));
    return rows as any;
  }

  // ─── Tips ───────────────────────────────────────────────────

  async getTips(filters: { status?: string } = {}): Promise<CMSTip[]> {
    const conditions = [];
    if (filters.status) conditions.push(eq(cmsTips.status, filters.status as any));
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    return db.select().from(cmsTips).where(whereClause).orderBy(desc(cmsTips.createdAt));
  }

  async getTipById(tipId: string): Promise<CMSTip | undefined> {
    const [tip] = await db.select().from(cmsTips).where(eq(cmsTips.tipId, tipId));
    return tip;
  }

  async createTip(tip: InsertCmsTip): Promise<CMSTip> {
    const [created] = await db.insert(cmsTips).values(tip as any).returning();
    return created;
  }

  async updateTip(tipId: string, data: Partial<InsertCmsTip>): Promise<CMSTip | undefined> {
    const [updated] = await db.update(cmsTips).set({ ...data, updatedAt: new Date() } as any).where(eq(cmsTips.tipId, tipId)).returning();
    return updated;
  }

  async deleteTip(tipId: string): Promise<void> {
    await db.delete(tipInteractions).where(eq(tipInteractions.tipId, tipId));
    await db.delete(cmsTips).where(eq(cmsTips.tipId, tipId));
  }

  async getDailyTipsForUser(userId: string, limit: number = 3): Promise<CMSTip[]> {
    // Smart rotation: prioritize tips the user has NEVER seen, then least-recently seen.
    // Exclude tips dismissed today. Category diversity is achieved via the ordering.
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tips = await db.select({ tip: cmsTips })
      .from(cmsTips)
      .where(
        and(
          eq(cmsTips.status, 'published' as any),
          // Not dismissed today
          sql`${cmsTips.tipId} NOT IN (
            SELECT tip_id FROM learnhub.tip_interactions
            WHERE user_id = ${userId}
            AND action = 'dismissed'
            AND created_at >= ${today}
          )`
        )
      )
      .orderBy(
        // 1. Never-seen tips first (no interaction at all)
        sql`CASE WHEN ${cmsTips.tipId} NOT IN (
          SELECT DISTINCT tip_id FROM learnhub.tip_interactions
          WHERE user_id = ${userId}
        ) THEN 0 ELSE 1 END`,
        // 2. Among seen tips, oldest last-seen first (least recently seen)
        sql`COALESCE((
          SELECT MAX(created_at) FROM learnhub.tip_interactions
          WHERE user_id = ${userId} AND tip_id = ${cmsTips.tipId}
        ), '1970-01-01'::timestamptz)`,
        // 3. Spread across categories
        sql`${cmsTips.category} NULLS LAST`,
        // 4. Small random jitter within same bucket
        sql`RANDOM()`
      )
      .limit(limit);
    return tips.map(r => r.tip);
  }

  async recordTipInteraction(userId: string, tipId: string, action: string): Promise<TipInteraction> {
    const [interaction] = await db.insert(tipInteractions).values({ userId, tipId, action }).returning();
    return interaction;
  }
}

export const storage = new DatabaseStorage();
