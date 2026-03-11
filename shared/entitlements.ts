import type { SystemRole } from "./schema";

export type ConsoleType = "learnerPortal" | "instructorConsole" | "adminConsole" | "cmsConsole" | "clientDashboard";

export type AdminMenuKey = 
  | "dashboard"
  | "users"
  | "bulkImport"
  | "systemRoles"
  | "contentRoles"
  | "organizations"
  | "businessUnits"
  | "userOrgAssignments"
  | "cohorts"
  | "courses"
  | "enrollments"
  | "certificates"
  | "auditLogs"
  | "learnerActivity"
  | "analytics"
  | "settings";

export type CMSMenuKey =
  | "dashboard"
  | "products"
  | "modules"
  | "units"
  | "paths"
  | "assessments"
  | "certifications"
  | "badges"
  | "media"
  | "simulations"
  | "taxonomy"
  | "analytics"
  | "auditTrail"
  | "studioImport"
  | "questionnaires"
  | "settings"
  | "knowledge";

export type InstructorMenuKey =
  | "dashboard"
  | "cohorts"
  | "progress"
  | "grading"
  | "announcements"
  | "insights"
  | "settings";

export type LearnerMenuKey =
  | "dashboard"
  | "myLearning"
  | "catalog"
  | "paths"
  | "forums"
  | "search"
  | "saved"
  | "history"
  | "certificates"
  | "settings"
  | "help";

export interface MenuEntitlements {
  admin: AdminMenuKey[];
  cms: CMSMenuKey[];
  instructor: InstructorMenuKey[];
  learner: LearnerMenuKey[];
}

export interface DataEntitlements {
  scope: "global" | "bu" | "own" | "none";
  canManageOrganizations: boolean;
  canManageBusinessUnits: boolean;
  canManageSystemRoles: boolean;
  canManageUsers: boolean;
  canViewAuditLogs: boolean;
  canManageAllProducts: boolean;
  canPublishContent: boolean;
}

export interface RoleEntitlements {
  consoles: ConsoleType[];
  menus: MenuEntitlements;
  data: DataEntitlements;
}

const SUPER_ADMIN_ENTITLEMENTS: RoleEntitlements = {
  consoles: ["learnerPortal", "instructorConsole", "adminConsole", "cmsConsole"],
  menus: {
    admin: [
      "dashboard", "users", "bulkImport", "systemRoles", "contentRoles",
      "organizations", "businessUnits", "userOrgAssignments",
      "cohorts", "courses", "enrollments", "certificates",
      "auditLogs", "learnerActivity", "analytics", "settings"
    ],
    cms: [
      "dashboard", "products", "modules", "units", "paths",
      "assessments", "certifications", "badges", "media",
      "simulations", "taxonomy", "analytics", "auditTrail", "studioImport", "questionnaires",
      "settings", "knowledge"
    ],
    instructor: ["dashboard", "cohorts", "progress", "grading", "announcements", "insights", "settings"],
    learner: ["dashboard", "myLearning", "catalog", "paths", "forums", "search", "saved", "history", "certificates", "settings", "help"]
  },
  data: {
    scope: "global",
    canManageOrganizations: true,
    canManageBusinessUnits: true,
    canManageSystemRoles: true,
    canManageUsers: true,
    canViewAuditLogs: true,
    canManageAllProducts: true,
    canPublishContent: true
  }
};

const BU_ADMIN_ENTITLEMENTS: RoleEntitlements = {
  consoles: ["learnerPortal", "adminConsole", "cmsConsole"],
  menus: {
    admin: [
      "dashboard", "users", "contentRoles",
      "cohorts", "courses", "enrollments", "certificates",
      "analytics", "settings"
    ],
    cms: [
      "dashboard", "products", "modules", "units", "paths",
      "assessments", "certifications", "badges", "media",
      "simulations", "analytics", "studioImport", "questionnaires",
      "settings", "knowledge"
    ],
    instructor: [],
    learner: ["dashboard", "myLearning", "catalog", "paths", "forums", "search", "saved", "history", "certificates", "settings", "help"]
  },
  data: {
    scope: "bu",
    canManageOrganizations: false,
    canManageBusinessUnits: false,
    canManageSystemRoles: false,
    canManageUsers: true,
    canViewAuditLogs: false,
    canManageAllProducts: false,
    canPublishContent: true
  }
};

const AUTHOR_ENTITLEMENTS: RoleEntitlements = {
  consoles: ["learnerPortal", "cmsConsole"],
  menus: {
    admin: [],
    cms: [
      "dashboard", "products", "modules", "units", "paths",
      "assessments", "media", "simulations", "studioImport", "questionnaires",
      "settings"
    ],
    instructor: [],
    learner: ["dashboard", "myLearning", "catalog", "paths", "forums", "search", "saved", "history", "certificates", "settings", "help"]
  },
  data: {
    scope: "bu",
    canManageOrganizations: false,
    canManageBusinessUnits: false,
    canManageSystemRoles: false,
    canManageUsers: false,
    canViewAuditLogs: false,
    canManageAllProducts: false,
    canPublishContent: false
  }
};

const INSTRUCTOR_ENTITLEMENTS: RoleEntitlements = {
  consoles: ["learnerPortal", "instructorConsole"],
  menus: {
    admin: [],
    cms: [],
    instructor: ["dashboard", "cohorts", "progress", "grading", "announcements", "insights", "settings"],
    learner: ["dashboard", "myLearning", "catalog", "paths", "forums", "search", "saved", "history", "certificates", "settings", "help"]
  },
  data: {
    scope: "own",
    canManageOrganizations: false,
    canManageBusinessUnits: false,
    canManageSystemRoles: false,
    canManageUsers: false,
    canViewAuditLogs: false,
    canManageAllProducts: false,
    canPublishContent: false
  }
};

const LEARNER_ENTITLEMENTS: RoleEntitlements = {
  consoles: ["learnerPortal"],
  menus: {
    admin: [],
    cms: [],
    instructor: [],
    learner: ["dashboard", "myLearning", "catalog", "paths", "forums", "search", "saved", "history", "certificates", "settings", "help"]
  },
  data: {
    scope: "own",
    canManageOrganizations: false,
    canManageBusinessUnits: false,
    canManageSystemRoles: false,
    canManageUsers: false,
    canViewAuditLogs: false,
    canManageAllProducts: false,
    canPublishContent: false
  }
};

const CLIENT_ADMIN_ENTITLEMENTS: RoleEntitlements = {
  consoles: ["learnerPortal", "clientDashboard"],
  menus: {
    admin: [],
    cms: [],
    instructor: [],
    learner: ["dashboard", "myLearning", "catalog", "paths", "forums", "search", "saved", "history", "certificates", "settings", "help"]
  },
  data: {
    scope: "own",
    canManageOrganizations: false,
    canManageBusinessUnits: false,
    canManageSystemRoles: false,
    canManageUsers: true,
    canViewAuditLogs: false,
    canManageAllProducts: false,
    canPublishContent: false
  }
};

const CLIENT_LEARNER_ENTITLEMENTS: RoleEntitlements = {
  consoles: ["learnerPortal"],
  menus: {
    admin: [],
    cms: [],
    instructor: [],
    learner: ["dashboard", "myLearning", "catalog", "paths", "search", "certificates", "settings", "help"]
  },
  data: {
    scope: "own",
    canManageOrganizations: false,
    canManageBusinessUnits: false,
    canManageSystemRoles: false,
    canManageUsers: false,
    canViewAuditLogs: false,
    canManageAllProducts: false,
    canPublishContent: false
  }
};

const ROLE_ENTITLEMENTS: Record<SystemRole, RoleEntitlements> = {
  admin: SUPER_ADMIN_ENTITLEMENTS,
  bu_admin: BU_ADMIN_ENTITLEMENTS,
  author: AUTHOR_ENTITLEMENTS,
  instructor: INSTRUCTOR_ENTITLEMENTS,
  learner: LEARNER_ENTITLEMENTS,
  client_admin: CLIENT_ADMIN_ENTITLEMENTS,
  client_learner: CLIENT_LEARNER_ENTITLEMENTS
};

export function getRoleEntitlements(role: SystemRole): RoleEntitlements {
  return ROLE_ENTITLEMENTS[role] || LEARNER_ENTITLEMENTS;
}

export function aggregateEntitlements(roles: SystemRole[]): RoleEntitlements {
  if (roles.length === 0) {
    return LEARNER_ENTITLEMENTS;
  }

  if (roles.includes("admin")) {
    return SUPER_ADMIN_ENTITLEMENTS;
  }

  const consoles = new Set<ConsoleType>();
  const adminMenus = new Set<AdminMenuKey>();
  const cmsMenus = new Set<CMSMenuKey>();
  const instructorMenus = new Set<InstructorMenuKey>();
  const learnerMenus = new Set<LearnerMenuKey>();

  let bestDataScope: "global" | "bu" | "own" | "none" = "none";
  let canManageOrganizations = false;
  let canManageBusinessUnits = false;
  let canManageSystemRoles = false;
  let canManageUsers = false;
  let canViewAuditLogs = false;
  let canManageAllProducts = false;
  let canPublishContent = false;

  for (const role of roles) {
    const ent = ROLE_ENTITLEMENTS[role];
    if (!ent) continue;

    ent.consoles.forEach(c => consoles.add(c));
    ent.menus.admin.forEach(m => adminMenus.add(m));
    ent.menus.cms.forEach(m => cmsMenus.add(m));
    ent.menus.instructor.forEach(m => instructorMenus.add(m));
    ent.menus.learner.forEach(m => learnerMenus.add(m));

    const scopePriority: Record<string, number> = { global: 3, bu: 2, own: 1, none: 0 };
    if (scopePriority[ent.data.scope] > scopePriority[bestDataScope]) {
      bestDataScope = ent.data.scope;
    }

    canManageOrganizations = canManageOrganizations || ent.data.canManageOrganizations;
    canManageBusinessUnits = canManageBusinessUnits || ent.data.canManageBusinessUnits;
    canManageSystemRoles = canManageSystemRoles || ent.data.canManageSystemRoles;
    canManageUsers = canManageUsers || ent.data.canManageUsers;
    canViewAuditLogs = canViewAuditLogs || ent.data.canViewAuditLogs;
    canManageAllProducts = canManageAllProducts || ent.data.canManageAllProducts;
    canPublishContent = canPublishContent || ent.data.canPublishContent;
  }

  return {
    consoles: Array.from(consoles),
    menus: {
      admin: Array.from(adminMenus),
      cms: Array.from(cmsMenus),
      instructor: Array.from(instructorMenus),
      learner: Array.from(learnerMenus)
    },
    data: {
      scope: bestDataScope,
      canManageOrganizations,
      canManageBusinessUnits,
      canManageSystemRoles,
      canManageUsers,
      canViewAuditLogs,
      canManageAllProducts,
      canPublishContent
    }
  };
}

export function hasConsoleAccess(entitlements: RoleEntitlements, console: ConsoleType): boolean {
  return entitlements.consoles.includes(console);
}

export function hasAdminMenuAccess(entitlements: RoleEntitlements, menu: AdminMenuKey): boolean {
  return entitlements.menus.admin.includes(menu);
}

export function hasCMSMenuAccess(entitlements: RoleEntitlements, menu: CMSMenuKey): boolean {
  return entitlements.menus.cms.includes(menu);
}

export function hasInstructorMenuAccess(entitlements: RoleEntitlements, menu: InstructorMenuKey): boolean {
  return entitlements.menus.instructor.includes(menu);
}

export function hasLearnerMenuAccess(entitlements: RoleEntitlements, menu: LearnerMenuKey): boolean {
  return entitlements.menus.learner.includes(menu);
}
