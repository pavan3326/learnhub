import { Switch, Route, Redirect, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import { SessionTimeoutWarning } from "@/components/session-timeout-warning";
import { AppSidebar } from "@/components/app-sidebar";
import { MobileBottomNav } from "@/components/mobile-bottom-nav";
import { ErrorBoundary } from "@/components/error-boundary";
import { SystemBanner } from "@/components/system-banner";
import { CommandPalette } from "@/components/command-palette";
import { KeyboardShortcutsDialog } from "@/components/keyboard-shortcuts-dialog";
import { lazy, Suspense, useEffect, useRef } from "react";

// Eagerly loaded (critical path)
import LoginPage from "@/pages/login";
import LandingPage from "@/pages/landing";
import NotFound from "@/pages/not-found";

// Lazy-loaded pages
const Settings = lazy(() => import("@/pages/settings"));
const AdminSettings = lazy(() => import("@/pages/admin/settings"));

// Learner
const LearnerDashboard = lazy(() => import("@/pages/learner/dashboard"));
const MyLearning = lazy(() => import("@/pages/learner/my-learning"));
const CourseOverview = lazy(() => import("@/pages/learner/course-overview"));
const LessonViewer = lazy(() => import("@/pages/learner/lesson-viewer"));
const CourseLearnRedirect = lazy(() => import("@/pages/learner/course-learn-redirect"));
const Catalog = lazy(() => import("@/pages/learner/catalog"));
const LearnerPaths = lazy(() => import("@/pages/learner/paths"));
const LearnerPathDetail = lazy(() => import("@/pages/learner/path-detail"));
const LearnerHelp = lazy(() => import("@/pages/learner/help"));
const LearningHistory = lazy(() => import("@/pages/learner/history"));
const Certificates = lazy(() => import("@/pages/learner/certificates"));
const CMSProductView = lazy(() => import("@/pages/learner/cms-product-view"));
const LearnerUnitViewer = lazy(() => import("@/pages/learner/unit-viewer"));
const AssessmentTake = lazy(() => import("@/pages/learner/assessment-take"));
const AssessmentResults = lazy(() => import("@/pages/learner/assessment-results"));
const LearnerForums = lazy(() => import("@/pages/learner/forums"));
const LearnerForumDetail = lazy(() => import("@/pages/learner/forum-detail"));
const LearnerThreadDetail = lazy(() => import("@/pages/learner/thread-detail"));
const LearnerSearch = lazy(() => import("@/pages/learner/search"));
const SavedItems = lazy(() => import("@/pages/learner/saved"));
const SimulationPlayer = lazy(() => import("@/pages/learner/simulation-player"));
const Achievements = lazy(() => import("@/pages/learner/achievements"));
const DiagnosticPreTest = lazy(() => import("@/pages/learner/diagnostic-pretest"));
const LearnerNotifications = lazy(() => import("@/pages/learner/notifications"));

// Instructor
const InstructorDashboard = lazy(() => import("@/pages/instructor/dashboard"));
const InstructorCohorts = lazy(() => import("@/pages/instructor/cohorts"));
const CohortDetail = lazy(() => import("@/pages/instructor/cohort-detail"));
const InstructorInsights = lazy(() => import("@/pages/instructor/insights"));
const LearnerProgressPage = lazy(() => import("@/pages/instructor/progress"));
const InstructorAnnouncements = lazy(() => import("@/pages/instructor/announcements"));
const InstructorGrading = lazy(() => import("@/pages/instructor/grading"));
const SimulationAnalytics = lazy(() => import("@/pages/instructor/simulation-analytics"));

// Admin
const AdminDashboard = lazy(() => import("@/pages/admin/dashboard"));
const UserManagement = lazy(() => import("@/pages/admin/users"));
const AdminCohorts = lazy(() => import("@/pages/admin/cohorts"));
const AdminCohortDetail = lazy(() => import("@/pages/admin/cohort-detail"));
const AdminCourses = lazy(() => import("@/pages/admin/courses"));
const AdminCourseDetail = lazy(() => import("@/pages/admin/course-detail"));
const AdminEnrollments = lazy(() => import("@/pages/admin/enrollments"));
const RolesPermissions = lazy(() => import("@/pages/admin/roles"));
const AdminReports = lazy(() => import("@/pages/admin/reports"));
const AdminNotifications = lazy(() => import("@/pages/admin/notifications"));
const AdminIntegrations = lazy(() => import("@/pages/admin/integrations"));
const AuditLog = lazy(() => import("@/pages/admin/audit"));
const LearnerActivity = lazy(() => import("@/pages/admin/learner-activity"));
const OrganizationsPage = lazy(() => import("@/pages/admin/organizations"));
const BusinessUnitsPage = lazy(() => import("@/pages/admin/business-units"));
const UserOrgAssignmentsPage = lazy(() => import("@/pages/admin/user-org-assignments"));
const UserRolesPage = lazy(() => import("@/pages/admin/user-roles"));
const ContentRolesPage = lazy(() => import("@/pages/admin/content-roles"));
const ConsoleAccessPage = lazy(() => import("@/pages/admin/console-access"));
const BulkUserImportPage = lazy(() => import("@/pages/admin/bulk-user-import"));
const AdminGuide = lazy(() => import("@/pages/admin/guide"));
const AdminFeedback = lazy(() => import("@/pages/admin/feedback"));
const AdoptionDashboard = lazy(() => import("@/pages/admin/adoption"));

// CMS
const SimStudio = lazy(() => import("@/pages/cms/simstudio"));
const CMSDashboard = lazy(() => import("@/pages/cms/dashboard"));
const CMSProducts = lazy(() => import("@/pages/cms/products"));
const CMSModules = lazy(() => import("@/pages/cms/modules"));
const CMSUnits = lazy(() => import("@/pages/cms/units"));
const CMSPaths = lazy(() => import("@/pages/cms/paths"));
const CMSAssessments = lazy(() => import("@/pages/cms/assessments"));
const CMSCertifications = lazy(() => import("@/pages/cms/certifications"));
const CMSCertificationDetail = lazy(() => import("@/pages/cms/certification-detail"));
const CMSBadgeDetail = lazy(() => import("@/pages/cms/badge-detail"));
const CMSBadges = lazy(() => import("@/pages/cms/badges"));
const CMSBadgeAnalytics = lazy(() => import("@/pages/cms/badge-analytics"));
const CMSAuditTrail = lazy(() => import("@/pages/cms/audit-trail"));
const CMSTaxonomy = lazy(() => import("@/pages/cms/taxonomy"));
const CMSKnowledge = lazy(() => import("@/pages/cms/knowledge"));
const CMSTips = lazy(() => import("@/pages/cms/tips"));
const CMSWorkflow = lazy(() => import("@/pages/cms/workflow"));
const CMSSettings = lazy(() => import("@/pages/cms/settings"));
const CMSMedia = lazy(() => import("@/pages/cms/media"));
const CMSProductDetail = lazy(() => import("@/pages/cms/product-detail"));
const CMSModuleDetail = lazy(() => import("@/pages/cms/module-detail"));
const CMSUnitDetail = lazy(() => import("@/pages/cms/unit-detail"));
const CMSUnitEditor = lazy(() => import("@/pages/cms/unit-editor"));
const CMSAssessmentDetail = lazy(() => import("@/pages/cms/assessment-detail"));
const CMSPathDetail = lazy(() => import("@/pages/cms/path-detail"));
const CMSAbout = lazy(() => import("@/pages/cms/about"));
const CMSQuestionnaires = lazy(() => import("@/pages/cms/questionnaires"));
const CMSQuestionnaireBuilder = lazy(() => import("@/pages/cms/questionnaire-builder"));
const CMSStudioImport = lazy(() => import("@/pages/cms/studio-import"));

function PageLoader() {
  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
    </div>
  );
}

function ProtectedRoute({ 
  path, 
  component: Component, 
  requiredAccess 
}: { 
  path: string; 
  component: React.ComponentType<any>; 
  requiredAccess?: 'adminConsole' | 'instructorConsole' | 'cmsConsole' | 'learnerPortal';
}) {
  const { user, hasConsoleAccess } = useAuth();
  
  if (!user) {
    return <Redirect to="/landing" />;
  }
  
  if (requiredAccess && !hasConsoleAccess(requiredAccess)) {
    return <Redirect to="/" />;
  }
  
  return <Route path={path} component={Component} />;
}

function AuthenticatedRouter() {
  const { user, hasConsoleAccess } = useAuth();

  // Scroll to top on route change
  const [location] = useLocation();
  const prevLocation = useRef(location);
  useEffect(() => {
    if (location !== prevLocation.current) {
      prevLocation.current = location;
      const main = document.getElementById("main-content");
      if (main) main.scrollTo(0, 0);
    }
  }, [location]);

  if (!user) {
    return <Redirect to="/landing" />;
  }

  const getDefaultRoute = () => {
    if (hasConsoleAccess('adminConsole')) {
      return "/admin";
    }
    if (hasConsoleAccess('instructorConsole')) {
      return "/instructor";
    }
    return "/";
  };

  return (
    <SidebarProvider>
      <div className="flex h-screen w-full overflow-hidden">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:z-[100] focus:top-2 focus:left-2 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-md focus:shadow-lg"
        >
          Skip to main content
        </a>
        <AppSidebar />
        <div id="main-content" className="flex-1 flex flex-col min-h-0 min-w-0 overflow-y-auto" role="main">
          <SystemBanner />
          <ErrorBoundary>
          <Suspense fallback={<PageLoader />}>
          <Switch>
            {/* Learner Routes - accessible to all authenticated users */}
            <Route path="/learn/dashboard" component={LearnerDashboard} />
            <Route path="/my-learning" component={MyLearning} />
            <Route path="/catalog" component={Catalog} />
            <Route path="/paths" component={LearnerPaths} />
            <Route path="/path/:id" component={LearnerPathDetail} />
            <Route path="/help" component={LearnerHelp} />
            <Route path="/forums" component={LearnerForums} />
            <Route path="/forums/:forumId" component={LearnerForumDetail} />
            <Route path="/threads/:threadId" component={LearnerThreadDetail} />
            <Route path="/search" component={LearnerSearch} />
            <Route path="/saved" component={SavedItems} />
            <Route path="/learn/product/:id" component={CMSProductView} />
            <Route path="/learn/units/:id" component={LearnerUnitViewer} />
            <Route path="/learn/assessments/:id/take" component={AssessmentTake} />
            <Route path="/learn/assessments/:assessmentId/results/:attemptId" component={AssessmentResults} />
            <Route path="/learn/simulations/:id" component={SimulationPlayer} />
            <Route path="/learn/diagnostic/:productId" component={DiagnosticPreTest} />
            <Route path="/history" component={LearningHistory} />
            <Route path="/achievements" component={Achievements} />
            <Route path="/certificates" component={Certificates} />
            <Route path="/settings" component={Settings} />
            <Route path="/notifications" component={LearnerNotifications} />
            <Route path="/course/:id" component={CourseOverview} />
            <Route path="/course/:id/learn" component={CourseLearnRedirect} />
            <Route path="/lesson/:id" component={LessonViewer} />

            {/* Instructor Routes */}
            <Route path="/instructor" component={InstructorDashboard} />
            <Route path="/instructor/dashboard" component={InstructorDashboard} />
            <Route path="/instructor/cohorts" component={InstructorCohorts} />
            <Route path="/instructor/cohorts/:id" component={CohortDetail} />
            <Route path="/instructor/progress" component={LearnerProgressPage} />
            <Route path="/instructor/insights" component={InstructorInsights} />
            <Route path="/instructor/grading" component={InstructorGrading} />
            <Route path="/instructor/announcements" component={InstructorAnnouncements} />
            <Route path="/instructor/simulations/:id" component={SimulationAnalytics} />
            <Route path="/instructor/settings" component={Settings} />
            <Route path="/instructor/learners/:id" component={CohortDetail} />

            {/* Admin Routes */}
            <Route path="/admin" component={AdminDashboard} />
            <Route path="/admin/dashboard" component={AdminDashboard} />
            <Route path="/admin/users" component={UserManagement} />
            <Route path="/admin/users/bulk-import" component={BulkUserImportPage} />
            <Route path="/admin/roles" component={RolesPermissions} />
            <Route path="/admin/organizations" component={OrganizationsPage} />
            <Route path="/admin/business-units" component={BusinessUnitsPage} />
            <Route path="/admin/user-org-assignments" component={UserOrgAssignmentsPage} />
            <Route path="/admin/system-roles" component={UserRolesPage} />
            <Route path="/admin/content-roles" component={ContentRolesPage} />
            <Route path="/admin/console-access" component={ConsoleAccessPage} />
            <Route path="/admin/cohorts" component={AdminCohorts} />
            <Route path="/admin/cohorts/:id" component={AdminCohortDetail} />
            <Route path="/admin/courses" component={AdminCourses} />
            <Route path="/admin/courses/:id" component={AdminCourseDetail} />
            <Route path="/admin/enrollments" component={AdminEnrollments} />
            <Route path="/admin/reports" component={AdminReports} />
            <Route path="/admin/notifications" component={AdminNotifications} />
            <Route path="/admin/integrations" component={AdminIntegrations} />
            <Route path="/admin/audit" component={AuditLog} />
            <Route path="/admin/learner-activity" component={LearnerActivity} />
            <Route path="/admin/adoption" component={AdoptionDashboard} />
            <Route path="/admin/feedback" component={AdminFeedback} />
            <Route path="/admin/guide" component={AdminGuide} />
            <Route path="/admin/settings" component={AdminSettings} />

            {/* CMS Routes */}
            <Route path="/cms" component={CMSDashboard} />
            <Route path="/cms/products" component={CMSProducts} />
            <Route path="/cms/products/:id" component={CMSProductDetail} />
            <Route path="/cms/modules" component={CMSModules} />
            <Route path="/cms/modules/:id" component={CMSModuleDetail} />
            <Route path="/cms/units" component={CMSUnits} />
            <Route path="/cms/units/:id/edit" component={CMSUnitEditor} />
            <Route path="/cms/units/:id" component={CMSUnitDetail} />
            <Route path="/cms/paths" component={CMSPaths} />
            <Route path="/cms/paths/:id" component={CMSPathDetail} />
            <Route path="/cms/assessments" component={CMSAssessments} />
            <Route path="/cms/assessments/:id" component={CMSAssessmentDetail} />
            <Route path="/cms/simstudio" component={SimStudio} />
            <Route path="/cms/certifications" component={CMSCertifications} />
            <Route path="/cms/certifications/:id" component={CMSCertificationDetail} />
            <Route path="/cms/badges" component={CMSBadges} />
            <Route path="/cms/badges/analytics" component={CMSBadgeAnalytics} />
            <Route path="/cms/badges/:id" component={CMSBadgeDetail} />
            <Route path="/cms/media" component={CMSMedia} />
            <Route path="/cms/taxonomy" component={CMSTaxonomy} />
            <Route path="/cms/audit-trail" component={CMSAuditTrail} />
            <Route path="/cms/studio-import" component={CMSStudioImport} />
            <Route path="/cms/questionnaires/:id" component={CMSQuestionnaireBuilder} />
            <Route path="/cms/questionnaires" component={CMSQuestionnaires} />
            <Route path="/cms/knowledge" component={CMSKnowledge} />
            <Route path="/cms/tips" component={CMSTips} />
            <Route path="/cms/workflow" component={CMSWorkflow} />
            <Route path="/cms/settings" component={CMSSettings} />
            <Route path="/cms/about" component={CMSAbout} />

            {/* Root route - must be after all specific routes */}
            <Route path="/" component={LearnerDashboard} />
            <Route component={NotFound} />
          </Switch>
          </Suspense>
          </ErrorBoundary>
        </div>
        <MobileBottomNav />
        <CommandPalette />
        <KeyboardShortcutsDialog />
      </div>
    </SidebarProvider>
  );
}

function Router() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <Switch>
      <Route path="/login">
        {user ? <Redirect to="/learn/dashboard" /> : <LoginPage />}
      </Route>
      <Route path="/landing">
        {user ? <Redirect to="/learn/dashboard" /> : <LandingPage />}
      </Route>
      <Route>
        {user ? <AuthenticatedRouter /> : <LandingPage />}
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <Router />
          <SessionTimeoutWarning />
          <Toaster />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
