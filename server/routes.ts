import type { Express } from "express";
import { createServer, type Server } from "http";
import express from "express";
import path from "path";
import { registerObjectStorageRoutes } from "./replit_integrations/object_storage";

import { registerAuthRoutes } from "./modules/auth";
import { registerLearnerCoreRoutes } from "./modules/learner-core";
import { registerLearnerProgressRoutes } from "./modules/learner-progress";
import { registerLearnerEngagementRoutes } from "./modules/learner-engagement";
import { registerInstructorRoutes } from "./modules/instructor";
import { registerAdminRoutes } from "./modules/admin";
import { registerNotificationsRoutes } from "./modules/notifications";
import { registerCmsContentRoutes } from "./modules/cms-content";
import { registerCmsTaxonomyRoutes } from "./modules/cms-taxonomy";
import { registerCmsPathsRoutes } from "./modules/cms-paths";
import { registerCmsAssessmentsRoutes } from "./modules/cms-assessments";
import { registerCmsCredentialsRoutes } from "./modules/cms-credentials";
import { registerCmsAiRoutes } from "./modules/cms-ai";
import { registerCmsWorkflowRoutes } from "./modules/cms-workflow";
import { registerCmsMediaRoutes } from "./modules/cms-media";
import { registerForumsRoutes } from "./modules/forums";
import { registerSimulationsRoutes } from "./modules/simulations";
import { registerFeedbackRoutes } from "./modules/feedback";
import { registerScormRoutes } from "./modules/scorm";
import { registerQuestionnairesRoutes } from "./modules/questionnaires";
import { registerStudioRoutes } from "./modules/studio";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Register object storage routes for file uploads
  registerObjectStorageRoutes(app);
  
  // Local storage static file serving (for STORAGE_PROVIDER=local)
  const storageProvider = process.env.STORAGE_PROVIDER || "replit";
  if (storageProvider === "local") {
    const localStoragePath = process.env.LOCAL_STORAGE_PATH || "./storage";
    app.use("/storage", express.static(path.resolve(localStoragePath)));
    console.log(`Local storage serving files from: ${path.resolve(localStoragePath)}`);
  }

  // Register all route modules
  registerAuthRoutes(app);
  registerLearnerCoreRoutes(app);
  registerLearnerProgressRoutes(app);
  registerLearnerEngagementRoutes(app);
  registerInstructorRoutes(app);
  registerAdminRoutes(app);
  registerNotificationsRoutes(app);
  registerCmsContentRoutes(app);
  registerCmsTaxonomyRoutes(app);
  registerCmsPathsRoutes(app);
  registerCmsAssessmentsRoutes(app);
  registerCmsCredentialsRoutes(app);
  registerCmsAiRoutes(app);
  registerCmsWorkflowRoutes(app);
  registerCmsMediaRoutes(app);
  registerForumsRoutes(app);
  registerSimulationsRoutes(app);
  registerFeedbackRoutes(app);
  registerScormRoutes(app);
  registerQuestionnairesRoutes(app);
  registerStudioRoutes(app);

  return httpServer;
}
