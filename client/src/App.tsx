import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import { AppSidebar } from "@/components/app-sidebar";
import { MobileBottomNav } from "@/components/mobile-bottom-nav";
import { ErrorBoundary } from "@/components/error-boundary";

import LoginPage from "@/pages/login";
import LandingPage from "@/pages/landing";
import NotFound from "@/pages/not-found";
import Settings from "@/pages/settings";

import LearnerDashboard from "@/pages/learner/dashboard";
import MyLearning from "@/pages/learner/my-learning";
import CourseOverview from "@/pages/learner/course-overview";
import LessonViewer from "@/pages/learner/lesson-viewer";
import CourseLearnRedirect from "@/pages/learner/course-learn-redirect";
import Catalog from "@/pages/learner/catalog";
import LearnerPaths from "@/pages/learner/paths";
import LearnerPathDetail from "@/pages/learner/path-detail";
import LearnerHelp from "@/pages/learner/help";
import LearningHistory from "@/pages/learner/history";
import Certificates from "@/pages/learner/certificates";
import CMSProductView from "@/pages/learner/cms-product-view";
import LearnerUnitViewer from "@/pages/learner/unit-viewer";
import AssessmentTake from "@/pages/learner/assessment-take";
import AssessmentResults from "@/pages/learner/assessment-results";
import LearnerForums from "@/pages/learner/forums";
import LearnerForumDetail from "@/pages/learner/forum-detail";
import LearnerThreadDetail from "@/pages/learner/thread-detail";
import LearnerSearch from "@/pages/learner/search";
import SavedItems from "@/pages/learner/saved";
import SimulationPlayer from "@/pages/learner/simulation-player";
import Achievements from "@/pages/learner/achievements";

import InstructorDashboard from "@/pages/instructor/dashboard";
import InstructorCohorts from "@/pages/instructor/cohorts";
import CohortDetail from "@/pages/instructor/cohort-detail";
import InstructorInsights from "@/pages/instructor/insights";
import LearnerProgressPage from "@/pages/instructor/progress";
import InstructorAnnouncements from "@/pages/instructor/announcements";
import InstructorGrading from "@/pages/instructor/grading";
import SimulationAnalytics from "@/pages/instructor/simulation-analytics";

import AdminDashboard from "@/pages/admin/dashboard";
import UserManagement from "@/pages/admin/users";
import AdminCohorts from "@/pages/admin/cohorts";
import AdminCohortDetail from "@/pages/admin/cohort-detail";
import AdminCourses from "@/pages/admin/courses";
import AdminCourseDetail from "@/pages/admin/course-detail";
import AdminEnrollments from "@/pages/admin/enrollments";
import RolesPermissions from "@/pages/admin/roles";
import AdminReports from "@/pages/admin/reports";
import AdminNotifications from "@/pages/admin/notifications";
import AdminIntegrations from "@/pages/admin/integrations";
import AuditLog from "@/pages/admin/audit";
import LearnerActivity from "@/pages/admin/learner-activity";
import OrganizationsPage from "@/pages/admin/organizations";
import BusinessUnitsPage from "@/pages/admin/business-units";
import UserOrgAssignmentsPage from "@/pages/admin/user-org-assignments";
import UserRolesPage from "@/pages/admin/user-roles";
import ContentRolesPage from "@/pages/admin/content-roles";
import ConsoleAccessPage from "@/pages/admin/console-access";
import BulkUserImportPage from "@/pages/admin/bulk-user-import";
import SimStudio from "@/pages/cms/simstudio";

import CMSDashboard from "@/pages/cms/dashboard";
import CMSProducts from "@/pages/cms/products";
import CMSModules from "@/pages/cms/modules";
import CMSUnits from "@/pages/cms/units";
import CMSPaths from "@/pages/cms/paths";
import CMSAssessments from "@/pages/cms/assessments";
import CMSCertifications from "@/pages/cms/certifications";
import CMSCertificationDetail from "@/pages/cms/certification-detail";
import CMSBadgeDetail from "@/pages/cms/badge-detail";
import CMSBadges from "@/pages/cms/badges";
import CMSBadgeAnalytics from "@/pages/cms/badge-analytics";
import CMSAuditTrail from "@/pages/cms/audit-trail";
import CMSTaxonomy from "@/pages/cms/taxonomy";
import CMSKnowledge from "@/pages/cms/knowledge";
import CMSWorkflow from "@/pages/cms/workflow";
import CMSSettings from "@/pages/cms/settings";
import CMSMedia from "@/pages/cms/media";
import CMSProductDetail from "@/pages/cms/product-detail";
import CMSModuleDetail from "@/pages/cms/module-detail";
import CMSUnitDetail from "@/pages/cms/unit-detail";
import CMSUnitEditor from "@/pages/cms/unit-editor";
import CMSAssessmentDetail from "@/pages/cms/assessment-detail";
import CMSPathDetail from "@/pages/cms/path-detail";
import CMSAbout from "@/pages/cms/about";
import AdminGuide from "@/pages/admin/guide";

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
        <div id="main-content" className="flex-1 flex flex-col min-h-0 min-w-0" role="main">
          <ErrorBoundary>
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
            <Route path="/history" component={LearningHistory} />
            <Route path="/achievements" component={Achievements} />
            <Route path="/certificates" component={Certificates} />
            <Route path="/settings" component={Settings} />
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
            <Route path="/admin/guide" component={AdminGuide} />
            <Route path="/admin/settings" component={Settings} />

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
            <Route path="/cms/knowledge" component={CMSKnowledge} />
            <Route path="/cms/workflow" component={CMSWorkflow} />
            <Route path="/cms/settings" component={CMSSettings} />
            <Route path="/cms/about" component={CMSAbout} />

            {/* Root route - must be after all specific routes */}
            <Route path="/" component={LearnerDashboard} />
            <Route component={NotFound} />
          </Switch>
          </ErrorBoundary>
        </div>
        <MobileBottomNav />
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
          <Toaster />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
