import {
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
  type InsertNotification,
  type CourseWithProgress,
  type ModuleWithLessons,
  type LessonWithProgress,
  type CohortWithStats,
  type DashboardStats,
  type InstructorStats,
  type AdminStats,
  type ProgressStatus,
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getUsers(): Promise<User[]>;
  updateUser(id: string, data: Partial<User>): Promise<User | undefined>;

  // Courses
  getCourse(id: string): Promise<Course | undefined>;
  getCourses(): Promise<Course[]>;
  createCourse(course: InsertCourse): Promise<Course>;
  updateCourse(id: string, data: Partial<Course>): Promise<Course | undefined>;

  // Modules
  getModulesByCourse(courseId: string): Promise<Module[]>;
  createModule(module: InsertModule): Promise<Module>;

  // Lessons
  getLesson(id: string): Promise<Lesson | undefined>;
  getLessonsByModule(moduleId: string): Promise<Lesson[]>;
  createLesson(lesson: InsertLesson): Promise<Lesson>;

  // Cohorts
  getCohort(id: string): Promise<Cohort | undefined>;
  getCohorts(): Promise<Cohort[]>;
  getCohortsByInstructor(instructorId: string): Promise<Cohort[]>;
  createCohort(cohort: InsertCohort): Promise<Cohort>;

  // Cohort Members
  getCohortMembers(cohortId: string): Promise<CohortMember[]>;
  addCohortMember(member: InsertCohortMember): Promise<CohortMember>;

  // Enrollments
  getEnrollments(): Promise<Enrollment[]>;
  getEnrollmentsByUser(userId: string): Promise<Enrollment[]>;
  getEnrollmentsByCourse(courseId: string): Promise<Enrollment[]>;
  createEnrollment(enrollment: InsertEnrollment): Promise<Enrollment>;
  updateEnrollment(id: string, data: Partial<Enrollment>): Promise<Enrollment | undefined>;

  // Lesson Progress
  getLessonProgress(userId: string, lessonId: string): Promise<LessonProgress | undefined>;
  getLessonProgressByUser(userId: string): Promise<LessonProgress[]>;
  updateLessonProgress(userId: string, lessonId: string, data: Partial<LessonProgress>): Promise<LessonProgress>;

  // Computed data
  getCourseWithProgress(courseId: string, userId: string): Promise<CourseWithProgress | undefined>;
  getCoursesWithProgress(userId: string): Promise<CourseWithProgress[]>;
  getCohortWithStats(cohortId: string): Promise<CohortWithStats | undefined>;
  getCohortsWithStats(): Promise<CohortWithStats[]>;
  getLearnerStats(userId: string): Promise<DashboardStats>;
  getInstructorStats(instructorId: string): Promise<InstructorStats>;
  getAdminStats(): Promise<AdminStats>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private courses: Map<string, Course>;
  private modules: Map<string, Module>;
  private lessons: Map<string, Lesson>;
  private cohorts: Map<string, Cohort>;
  private cohortMembers: Map<string, CohortMember>;
  private enrollments: Map<string, Enrollment>;
  private lessonProgress: Map<string, LessonProgress>;
  private notifications: Map<string, Notification>;

  constructor() {
    this.users = new Map();
    this.courses = new Map();
    this.modules = new Map();
    this.lessons = new Map();
    this.cohorts = new Map();
    this.cohortMembers = new Map();
    this.enrollments = new Map();
    this.lessonProgress = new Map();
    this.notifications = new Map();

    this.seedData();
  }

  private seedData() {
    // Demo users
    const demoUsers: InsertUser[] = [
      { username: "demo_learner", password: "demo123", email: "learner@demo.com", name: "Alex Johnson", role: "learner" },
      { username: "demo_instructor", password: "demo123", email: "instructor@demo.com", name: "Sarah Chen", role: "instructor" },
      { username: "demo_admin", password: "demo123", email: "admin@demo.com", name: "Michael Brown", role: "admin" },
      { username: "jane_doe", password: "demo123", email: "jane@demo.com", name: "Jane Doe", role: "learner" },
      { username: "john_smith", password: "demo123", email: "john@demo.com", name: "John Smith", role: "learner" },
      { username: "emily_wilson", password: "demo123", email: "emily@demo.com", name: "Emily Wilson", role: "learner" },
    ];

    const userIds: string[] = [];
    demoUsers.forEach((u) => {
      const id = randomUUID();
      userIds.push(id);
      this.users.set(id, { ...u, id, lastLogin: null, isActive: true, avatarUrl: null });
    });

    // Demo courses
    const demoCourses: InsertCourse[] = [
      {
        title: "Introduction to Data Science",
        description: "Learn the fundamentals of data science including Python, statistics, and machine learning basics. This comprehensive course covers data analysis, visualization, and predictive modeling.",
        duration: 480,
        category: "Data Science",
        level: "beginner",
        isEnabled: true,
        enrollmentMode: "mandatory",
      },
      {
        title: "Project Management Fundamentals",
        description: "Master essential project management skills including planning, execution, and stakeholder management. Learn industry-standard methodologies like Agile and Scrum.",
        duration: 360,
        category: "Business",
        level: "intermediate",
        isEnabled: true,
        enrollmentMode: "mandatory",
      },
      {
        title: "Effective Communication Skills",
        description: "Develop powerful communication skills for professional success. Topics include presentation skills, active listening, and written communication.",
        duration: 240,
        category: "Soft Skills",
        level: "beginner",
        isEnabled: true,
        enrollmentMode: "self-enroll",
      },
      {
        title: "Advanced Excel Analytics",
        description: "Take your Excel skills to the next level with advanced formulas, pivot tables, macros, and data visualization techniques.",
        duration: 300,
        category: "Technical Skills",
        level: "advanced",
        isEnabled: true,
        enrollmentMode: "request",
      },
      {
        title: "Leadership and Team Management",
        description: "Develop essential leadership skills to effectively manage teams, drive performance, and create a positive work culture.",
        duration: 420,
        category: "Leadership",
        level: "intermediate",
        isEnabled: true,
        enrollmentMode: "mandatory",
      },
    ];

    const courseIds: string[] = [];
    demoCourses.forEach((c) => {
      const id = randomUUID();
      courseIds.push(id);
      this.courses.set(id, { ...c, id, thumbnailUrl: null, completionRules: null, prerequisites: null });
    });

    // Demo modules and lessons for first course
    const module1Id = randomUUID();
    const module2Id = randomUUID();
    const module3Id = randomUUID();

    this.modules.set(module1Id, {
      id: module1Id,
      courseId: courseIds[0],
      title: "Getting Started with Python",
      description: "Introduction to Python programming for data science",
      sequence: 1,
      duration: 120,
    });

    this.modules.set(module2Id, {
      id: module2Id,
      courseId: courseIds[0],
      title: "Data Analysis with Pandas",
      description: "Learn to manipulate and analyze data using Pandas",
      sequence: 2,
      duration: 180,
    });

    this.modules.set(module3Id, {
      id: module3Id,
      courseId: courseIds[0],
      title: "Data Visualization",
      description: "Create compelling visualizations with Matplotlib and Seaborn",
      sequence: 3,
      duration: 180,
    });

    // Lessons for module 1
    const lessonIds: string[] = [];
    const lessons = [
      { moduleId: module1Id, title: "Python Installation & Setup", sequence: 1, duration: 30, contentType: "video" },
      { moduleId: module1Id, title: "Variables and Data Types", sequence: 2, duration: 45, contentType: "text" },
      { moduleId: module1Id, title: "Control Flow Basics", sequence: 3, duration: 45, contentType: "video" },
      { moduleId: module2Id, title: "Introduction to Pandas", sequence: 1, duration: 60, contentType: "video" },
      { moduleId: module2Id, title: "DataFrames and Series", sequence: 2, duration: 60, contentType: "text" },
      { moduleId: module2Id, title: "Data Cleaning Techniques", sequence: 3, duration: 60, contentType: "document" },
      { moduleId: module3Id, title: "Matplotlib Basics", sequence: 1, duration: 60, contentType: "video" },
      { moduleId: module3Id, title: "Creating Charts and Graphs", sequence: 2, duration: 60, contentType: "video" },
      { moduleId: module3Id, title: "Advanced Visualization", sequence: 3, duration: 60, contentType: "text" },
    ];

    lessons.forEach((l) => {
      const id = randomUUID();
      lessonIds.push(id);
      this.lessons.set(id, {
        id,
        moduleId: l.moduleId,
        title: l.title,
        description: null,
        sequence: l.sequence,
        duration: l.duration,
        contentType: l.contentType,
        content: `<h2>${l.title}</h2><p>This is the content for ${l.title}. In a real implementation, this would contain rich educational content, videos, or interactive elements.</p><p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>`,
      });
    });

    // Demo cohorts
    const cohort1Id = randomUUID();
    const cohort2Id = randomUUID();

    this.cohorts.set(cohort1Id, {
      id: cohort1Id,
      name: "Sales Team Q1 2024",
      description: "Quarterly training for the sales department",
      instructorId: userIds[1],
      memberCount: 3,
    });

    this.cohorts.set(cohort2Id, {
      id: cohort2Id,
      name: "Engineering Onboarding",
      description: "Onboarding program for new engineering hires",
      instructorId: userIds[1],
      memberCount: 2,
    });

    // Add members to cohorts
    [userIds[0], userIds[3], userIds[4]].forEach((userId) => {
      const memberId = randomUUID();
      this.cohortMembers.set(memberId, {
        id: memberId,
        cohortId: cohort1Id,
        userId,
      });
    });

    [userIds[0], userIds[5]].forEach((userId) => {
      const memberId = randomUUID();
      this.cohortMembers.set(memberId, {
        id: memberId,
        cohortId: cohort2Id,
        userId,
      });
    });

    // Demo enrollments for learner
    const enrollmentData = [
      { courseId: courseIds[0], progress: 65, status: "in_progress" as ProgressStatus },
      { courseId: courseIds[1], progress: 30, status: "in_progress" as ProgressStatus },
      { courseId: courseIds[2], progress: 100, status: "completed" as ProgressStatus },
      { courseId: courseIds[3], progress: 0, status: "not_started" as ProgressStatus },
      { courseId: courseIds[4], progress: 15, status: "overdue" as ProgressStatus },
    ];

    enrollmentData.forEach((e) => {
      const id = randomUUID();
      const dueDate = e.status === "overdue" ? new Date(Date.now() - 86400000 * 3) : new Date(Date.now() + 86400000 * 14);
      this.enrollments.set(id, {
        id,
        userId: userIds[0],
        courseId: e.courseId,
        cohortId: cohort1Id,
        status: e.status,
        progress: e.progress,
        dueDate,
        enrolledAt: new Date(Date.now() - 86400000 * 30),
        lastAccessedAt: e.progress > 0 ? new Date(Date.now() - 86400000 * Math.floor(Math.random() * 5)) : null,
        completedAt: e.status === "completed" ? new Date(Date.now() - 86400000 * 5) : null,
      });
    });

    // Lesson progress for the first course
    lessonIds.slice(0, 5).forEach((lessonId, index) => {
      const key = `${userIds[0]}-${lessonId}`;
      const isCompleted = index < 4;
      this.lessonProgress.set(key, {
        id: randomUUID(),
        userId: userIds[0],
        lessonId,
        status: isCompleted ? "completed" : "in_progress",
        timeSpent: isCompleted ? 1800 : 600,
        lastPosition: 0,
        completedAt: isCompleted ? new Date(Date.now() - 86400000 * (5 - index)) : null,
      });
    });
  }

  // Users
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find((user) => user.username === username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id, lastLogin: null, isActive: true, avatarUrl: insertUser.avatarUrl || null };
    this.users.set(id, user);
    return user;
  }

  async getUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  async updateUser(id: string, data: Partial<User>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    const updated = { ...user, ...data };
    this.users.set(id, updated);
    return updated;
  }

  // Courses
  async getCourse(id: string): Promise<Course | undefined> {
    return this.courses.get(id);
  }

  async getCourses(): Promise<Course[]> {
    return Array.from(this.courses.values());
  }

  async createCourse(course: InsertCourse): Promise<Course> {
    const id = randomUUID();
    const newCourse: Course = {
      id,
      title: course.title,
      description: course.description || null,
      thumbnailUrl: course.thumbnailUrl || null,
      duration: course.duration || null,
      category: course.category || null,
      level: course.level || null,
      isEnabled: course.isEnabled ?? true,
      enrollmentMode: course.enrollmentMode || "mandatory",
      completionRules: course.completionRules || null,
      prerequisites: course.prerequisites || null,
    };
    this.courses.set(id, newCourse);
    return newCourse;
  }

  async updateCourse(id: string, data: Partial<Course>): Promise<Course | undefined> {
    const course = this.courses.get(id);
    if (!course) return undefined;
    const updated = { ...course, ...data };
    this.courses.set(id, updated);
    return updated;
  }

  // Modules
  async getModulesByCourse(courseId: string): Promise<Module[]> {
    return Array.from(this.modules.values())
      .filter((m) => m.courseId === courseId)
      .sort((a, b) => a.sequence - b.sequence);
  }

  async createModule(module: InsertModule): Promise<Module> {
    const id = randomUUID();
    const newModule: Module = {
      id,
      courseId: module.courseId,
      title: module.title,
      description: module.description || null,
      sequence: module.sequence,
      duration: module.duration || null,
    };
    this.modules.set(id, newModule);
    return newModule;
  }

  // Lessons
  async getLesson(id: string): Promise<Lesson | undefined> {
    return this.lessons.get(id);
  }

  async getLessonsByModule(moduleId: string): Promise<Lesson[]> {
    return Array.from(this.lessons.values())
      .filter((l) => l.moduleId === moduleId)
      .sort((a, b) => a.sequence - b.sequence);
  }

  async createLesson(lesson: InsertLesson): Promise<Lesson> {
    const id = randomUUID();
    const newLesson: Lesson = {
      id,
      moduleId: lesson.moduleId,
      title: lesson.title,
      description: lesson.description || null,
      sequence: lesson.sequence,
      duration: lesson.duration || null,
      contentType: lesson.contentType,
      content: lesson.content || null,
    };
    this.lessons.set(id, newLesson);
    return newLesson;
  }

  // Cohorts
  async getCohort(id: string): Promise<Cohort | undefined> {
    return this.cohorts.get(id);
  }

  async getCohorts(): Promise<Cohort[]> {
    return Array.from(this.cohorts.values());
  }

  async getCohortsByInstructor(instructorId: string): Promise<Cohort[]> {
    return Array.from(this.cohorts.values()).filter((c) => c.instructorId === instructorId);
  }

  async createCohort(cohort: InsertCohort): Promise<Cohort> {
    const id = randomUUID();
    const newCohort: Cohort = {
      id,
      name: cohort.name,
      description: cohort.description || null,
      instructorId: cohort.instructorId || null,
      memberCount: cohort.memberCount ?? 0,
    };
    this.cohorts.set(id, newCohort);
    return newCohort;
  }

  // Cohort Members
  async getCohortMembers(cohortId: string): Promise<CohortMember[]> {
    return Array.from(this.cohortMembers.values()).filter((m) => m.cohortId === cohortId);
  }

  async addCohortMember(member: InsertCohortMember): Promise<CohortMember> {
    const id = randomUUID();
    const newMember: CohortMember = { id, cohortId: member.cohortId, userId: member.userId };
    this.cohortMembers.set(id, newMember);
    
    const cohort = this.cohorts.get(member.cohortId);
    if (cohort) {
      cohort.memberCount = (cohort.memberCount || 0) + 1;
    }
    
    return newMember;
  }

  // Enrollments
  async getEnrollments(): Promise<Enrollment[]> {
    return Array.from(this.enrollments.values());
  }

  async getEnrollmentsByUser(userId: string): Promise<Enrollment[]> {
    return Array.from(this.enrollments.values()).filter((e) => e.userId === userId);
  }

  async getEnrollmentsByCourse(courseId: string): Promise<Enrollment[]> {
    return Array.from(this.enrollments.values()).filter((e) => e.courseId === courseId);
  }

  async createEnrollment(enrollment: InsertEnrollment): Promise<Enrollment> {
    const id = randomUUID();
    const newEnrollment: Enrollment = {
      id,
      userId: enrollment.userId,
      courseId: enrollment.courseId,
      cohortId: enrollment.cohortId || null,
      status: enrollment.status || "not_started",
      progress: enrollment.progress ?? 0,
      dueDate: enrollment.dueDate || null,
      enrolledAt: enrollment.enrolledAt || new Date(),
      lastAccessedAt: enrollment.lastAccessedAt || null,
      completedAt: enrollment.completedAt || null,
    };
    this.enrollments.set(id, newEnrollment);
    return newEnrollment;
  }

  async updateEnrollment(id: string, data: Partial<Enrollment>): Promise<Enrollment | undefined> {
    const enrollment = this.enrollments.get(id);
    if (!enrollment) return undefined;
    const updated = { ...enrollment, ...data };
    this.enrollments.set(id, updated);
    return updated;
  }

  // Lesson Progress
  async getLessonProgress(userId: string, lessonId: string): Promise<LessonProgress | undefined> {
    const key = `${userId}-${lessonId}`;
    return this.lessonProgress.get(key);
  }

  async getLessonProgressByUser(userId: string): Promise<LessonProgress[]> {
    return Array.from(this.lessonProgress.values()).filter((p) => p.userId === userId);
  }

  async updateLessonProgress(userId: string, lessonId: string, data: Partial<LessonProgress>): Promise<LessonProgress> {
    const key = `${userId}-${lessonId}`;
    const existing = this.lessonProgress.get(key);
    
    if (existing) {
      const updated = { ...existing, ...data };
      this.lessonProgress.set(key, updated);
      return updated;
    }

    const newProgress: LessonProgress = {
      id: randomUUID(),
      userId,
      lessonId,
      status: data.status || "not_started",
      timeSpent: data.timeSpent || 0,
      lastPosition: data.lastPosition || 0,
      completedAt: data.completedAt || null,
    };
    this.lessonProgress.set(key, newProgress);
    return newProgress;
  }

  // Computed data
  async getCourseWithProgress(courseId: string, userId: string): Promise<CourseWithProgress | undefined> {
    const course = this.courses.get(courseId);
    if (!course) return undefined;

    const enrollment = Array.from(this.enrollments.values()).find(
      (e) => e.courseId === courseId && e.userId === userId
    );

    const modules = await this.getModulesByCourse(courseId);
    const modulesWithLessons: ModuleWithLessons[] = [];

    for (const module of modules) {
      const lessons = await this.getLessonsByModule(module.id);
      const lessonsWithProgress: LessonWithProgress[] = [];

      for (const lesson of lessons) {
        const progress = await this.getLessonProgress(userId, lesson.id);
        lessonsWithProgress.push({
          ...lesson,
          status: progress?.status || "not_started",
          timeSpent: progress?.timeSpent || 0,
        });
      }

      const completedLessons = lessonsWithProgress.filter((l) => l.status === "completed").length;
      const moduleProgress = lessons.length > 0 ? Math.round((completedLessons / lessons.length) * 100) : 0;

      modulesWithLessons.push({
        ...module,
        lessons: lessonsWithProgress,
        progress: moduleProgress,
      });
    }

    return {
      ...course,
      progress: enrollment?.progress || 0,
      status: enrollment?.status || "not_started",
      lastAccessedAt: enrollment?.lastAccessedAt,
      dueDate: enrollment?.dueDate,
      modules: modulesWithLessons,
    };
  }

  async getCoursesWithProgress(userId: string): Promise<CourseWithProgress[]> {
    const enrollments = await this.getEnrollmentsByUser(userId);
    const coursesWithProgress: CourseWithProgress[] = [];

    for (const enrollment of enrollments) {
      const course = this.courses.get(enrollment.courseId);
      if (course) {
        coursesWithProgress.push({
          ...course,
          progress: enrollment.progress,
          status: enrollment.status,
          lastAccessedAt: enrollment.lastAccessedAt,
          dueDate: enrollment.dueDate,
        });
      }
    }

    return coursesWithProgress;
  }

  async getCohortWithStats(cohortId: string): Promise<CohortWithStats | undefined> {
    const cohort = this.cohorts.get(cohortId);
    if (!cohort) return undefined;

    const members = await this.getCohortMembers(cohortId);
    const instructor = cohort.instructorId ? await this.getUser(cohort.instructorId) : undefined;

    let totalProgress = 0;
    let courseCount = 0;

    for (const member of members) {
      const enrollments = await this.getEnrollmentsByUser(member.userId);
      const cohortEnrollments = enrollments.filter((e) => e.cohortId === cohortId);
      
      for (const enrollment of cohortEnrollments) {
        totalProgress += enrollment.progress;
        courseCount++;
      }
    }

    return {
      ...cohort,
      learnerCount: members.length,
      courseCount: courseCount > 0 ? Math.ceil(courseCount / members.length) : 0,
      completionRate: courseCount > 0 ? Math.round(totalProgress / courseCount) : 0,
      instructor,
    };
  }

  async getCohortsWithStats(): Promise<CohortWithStats[]> {
    const cohorts = await this.getCohorts();
    const result: CohortWithStats[] = [];

    for (const cohort of cohorts) {
      const stats = await this.getCohortWithStats(cohort.id);
      if (stats) result.push(stats);
    }

    return result;
  }

  async getLearnerStats(userId: string): Promise<DashboardStats> {
    const enrollments = await this.getEnrollmentsByUser(userId);
    
    return {
      totalCourses: enrollments.length,
      inProgress: enrollments.filter((e) => e.status === "in_progress").length,
      completed: enrollments.filter((e) => e.status === "completed").length,
      overdue: enrollments.filter((e) => e.status === "overdue").length,
    };
  }

  async getInstructorStats(instructorId: string): Promise<InstructorStats> {
    const cohorts = await this.getCohortsByInstructor(instructorId);
    let activeLearners = 0;
    let totalProgress = 0;
    let totalEnrollments = 0;
    let overdueCount = 0;

    for (const cohort of cohorts) {
      const members = await this.getCohortMembers(cohort.id);
      activeLearners += members.length;

      for (const member of members) {
        const enrollments = await this.getEnrollmentsByUser(member.userId);
        for (const enrollment of enrollments) {
          totalProgress += enrollment.progress;
          totalEnrollments++;
          if (enrollment.status === "overdue") overdueCount++;
        }
      }
    }

    return {
      activeLearners,
      completionRate: totalEnrollments > 0 ? Math.round(totalProgress / totalEnrollments) : 0,
      overdueCount,
      totalCohorts: cohorts.length,
    };
  }

  async getAdminStats(): Promise<AdminStats> {
    const users = await this.getUsers();
    const enrollments = Array.from(this.enrollments.values());
    
    const activeUsers = users.filter((u) => u.isActive).length;
    const totalProgress = enrollments.reduce((sum, e) => sum + e.progress, 0);
    const overdueCount = enrollments.filter((e) => e.status === "overdue").length;

    return {
      totalUsers: users.length,
      activeUsers,
      totalEnrollments: enrollments.length,
      completionRate: enrollments.length > 0 ? Math.round(totalProgress / enrollments.length) : 0,
      overdueCount,
    };
  }
}

export const storage = new MemStorage();
