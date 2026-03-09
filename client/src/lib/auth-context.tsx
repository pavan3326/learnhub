import { createContext, useContext, useState, useCallback, useEffect, useMemo } from "react";
import type { User, UserRole, SystemRole } from "@shared/schema";
import type { RoleEntitlements, AdminMenuKey, CMSMenuKey, InstructorMenuKey, LearnerMenuKey } from "@shared/entitlements";
import { apiRequest } from "./queryClient";

export interface ConsoleAccess {
  learnerPortal: boolean;
  cmsConsole: boolean;
  instructorConsole: boolean;
  adminConsole: boolean;
  clientDashboard: boolean;
}

export interface OrgAssignment {
  orgId: string | null;
  orgName: string | null;
  businessUnitId: string | null;
  businessUnitName: string | null;
  productId: string | null;
  productName: string | null;
  jobRole: string | null;
  jobTitle: string | null;
}

export interface ContentRoleInfo {
  productId: string;
  productName: string;
  roles: string[];
}

export interface ClientInfo {
  clientId: string;
  clientName: string;
  clientRole: string;
  licensedProducts: string[];
}

export interface UserWithAccess extends User {
  systemRoles?: SystemRole[];
  orgAssignment?: OrgAssignment | null;
  contentRoles?: ContentRoleInfo[];
  clientInfo?: ClientInfo | null;
  consoleAccess?: ConsoleAccess;
  entitlements?: RoleEntitlements;
}

interface AuthContextType {
  user: UserWithAccess | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  switchRole: (role: UserRole) => void;
  hasConsoleAccess: (console: keyof ConsoleAccess) => boolean;
  hasSystemRole: (role: SystemRole) => boolean;
  canAuthorProduct: (productId: string) => boolean;
  hasAdminMenu: (menu: AdminMenuKey) => boolean;
  hasCMSMenu: (menu: CMSMenuKey) => boolean;
  hasInstructorMenu: (menu: InstructorMenuKey) => boolean;
  hasLearnerMenu: (menu: LearnerMenuKey) => boolean;
  isSuperAdmin: () => boolean;
  isBUAdmin: () => boolean;
  getDataScope: () => "global" | "bu" | "own" | "none";
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserWithAccess | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // On mount: validate session with the server, fall back to localStorage for quick render
  useEffect(() => {
    let cancelled = false;

    async function validateSession() {
      // Show cached user immediately for fast render
      const storedUser = localStorage.getItem("lms_user");
      if (storedUser) {
        try {
          setUser(JSON.parse(storedUser));
        } catch {
          localStorage.removeItem("lms_user");
        }
      }

      // Validate against server session
      try {
        const res = await fetch("/api/auth/me", { credentials: "include" });
        if (res.ok) {
          const serverUser = await res.json() as UserWithAccess;
          if (!cancelled) {
            setUser(serverUser);
            localStorage.setItem("lms_user", JSON.stringify(serverUser));
          }
        } else {
          // Session expired or invalid — clear client state
          if (!cancelled) {
            setUser(null);
            localStorage.removeItem("lms_user");
          }
        }
      } catch {
        // Network error — keep cached user for offline graceful degradation
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    validateSession();
    return () => { cancelled = true; };
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    setIsLoading(true);
    try {
      const response = await apiRequest("POST", "/api/auth/login", { username, password });
      const loggedInUser = response as UserWithAccess;
      setUser(loggedInUser);
      localStorage.setItem("lms_user", JSON.stringify(loggedInUser));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } catch {
      // Best-effort server logout
    }
    setUser(null);
    localStorage.removeItem("lms_user");
  }, []);

  const switchRole = useCallback((role: UserRole) => {
    if (user) {
      const updatedUser = { ...user, role };
      setUser(updatedUser);
      localStorage.setItem("lms_user", JSON.stringify(updatedUser));
    }
  }, [user]);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { credentials: "include" });
      if (res.ok) {
        const serverUser = await res.json() as UserWithAccess;
        setUser(serverUser);
        localStorage.setItem("lms_user", JSON.stringify(serverUser));
      }
    } catch {
      // Network error — ignore
    }
  }, []);

  const hasConsoleAccess = useCallback((console: keyof ConsoleAccess): boolean => {
    if (!user?.consoleAccess) return false;
    return user.consoleAccess[console] ?? false;
  }, [user]);

  const hasSystemRole = useCallback((role: SystemRole): boolean => {
    if (!user?.systemRoles) return false;
    return user.systemRoles.includes(role);
  }, [user]);

  const canAuthorProduct = useCallback((productId: string): boolean => {
    if (!user) return false;
    if (user.systemRoles?.includes("admin")) return true;
    return user.contentRoles?.some(cr => cr.productId === productId) ?? false;
  }, [user]);

  const hasAdminMenu = useCallback((menu: AdminMenuKey): boolean => {
    if (!user?.entitlements) return false;
    return user.entitlements.menus.admin.includes(menu);
  }, [user]);

  const hasCMSMenu = useCallback((menu: CMSMenuKey): boolean => {
    if (!user?.entitlements) return false;
    return user.entitlements.menus.cms.includes(menu);
  }, [user]);

  const hasInstructorMenu = useCallback((menu: InstructorMenuKey): boolean => {
    if (!user?.entitlements) return false;
    return user.entitlements.menus.instructor.includes(menu);
  }, [user]);

  const hasLearnerMenu = useCallback((menu: LearnerMenuKey): boolean => {
    if (!user?.entitlements) return false;
    return user.entitlements.menus.learner.includes(menu);
  }, [user]);

  const isSuperAdmin = useCallback((): boolean => {
    return user?.systemRoles?.includes("admin") ?? false;
  }, [user]);

  const isBUAdmin = useCallback((): boolean => {
    return user?.systemRoles?.includes("bu_admin") ?? false;
  }, [user]);

  const getDataScope = useCallback((): "global" | "bu" | "own" | "none" => {
    return user?.entitlements?.data.scope ?? "none";
  }, [user]);

  const contextValue = useMemo(() => ({
    user, 
    isLoading, 
    login, 
    logout, 
    refreshUser,
    switchRole,
    hasConsoleAccess,
    hasSystemRole,
    canAuthorProduct,
    hasAdminMenu,
    hasCMSMenu,
    hasInstructorMenu,
    hasLearnerMenu,
    isSuperAdmin,
    isBUAdmin,
    getDataScope
  }), [user, isLoading, login, logout, refreshUser, switchRole, hasConsoleAccess, hasSystemRole, canAuthorProduct, hasAdminMenu, hasCMSMenu, hasInstructorMenu, hasLearnerMenu, isSuperAdmin, isBUAdmin, getDataScope]);

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
