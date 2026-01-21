import { db } from "./db";
import { productContentRoles, cmsProducts } from "@shared/schema";
import { eq, and } from "drizzle-orm";
import type { CMSStatus, ContentRole } from "@shared/schema";
import { contentRoleCapabilities } from "@shared/schema";

export interface UserCapabilities {
  canCreate: boolean;
  canEdit: boolean;
  canReview: boolean;
  canApprove: boolean;
  canPublish: boolean;
  canDelete: boolean;
  canAssignRoles: boolean;
  roles: ContentRole[];
  isAdmin: boolean;
}

export interface WorkflowTransition {
  from: CMSStatus;
  to: CMSStatus;
  requiredCapability: keyof Omit<UserCapabilities, 'roles' | 'isAdmin'>;
  label: string;
  description: string;
}

export const workflowTransitions: WorkflowTransition[] = [
  { from: "draft", to: "in_review", requiredCapability: "canEdit", label: "Submit for Review", description: "Send content for approval" },
  { from: "in_review", to: "draft", requiredCapability: "canReview", label: "Request Changes", description: "Return to author for revisions" },
  { from: "in_review", to: "published", requiredCapability: "canApprove", label: "Approve & Publish", description: "Approve and publish directly" },
  { from: "draft", to: "published", requiredCapability: "canPublish", label: "Quick Publish", description: "Publish directly (bypasses review)" },
  { from: "published", to: "draft", requiredCapability: "canEdit", label: "Unpublish", description: "Return to draft state" },
  { from: "published", to: "archived", requiredCapability: "canEdit", label: "Archive", description: "Archive this content" },
  { from: "draft", to: "archived", requiredCapability: "canEdit", label: "Archive", description: "Archive this draft" },
  { from: "in_review", to: "archived", requiredCapability: "canApprove", label: "Archive", description: "Archive without publishing" },
  { from: "archived", to: "draft", requiredCapability: "canEdit", label: "Restore", description: "Restore to draft state" },
];

export async function getUserProductRoles(userId: string, productId: string): Promise<ContentRole[]> {
  const roles = await db
    .select({ contentRole: productContentRoles.contentRole })
    .from(productContentRoles)
    .where(
      and(
        eq(productContentRoles.userId, userId),
        eq(productContentRoles.productId, productId)
      )
    );
  
  return roles.map(r => r.contentRole as ContentRole);
}

export async function getUserCapabilities(userId: string, productId: string, isSystemAdmin: boolean = false): Promise<UserCapabilities> {
  if (isSystemAdmin) {
    return {
      canCreate: true,
      canEdit: true,
      canReview: true,
      canApprove: true,
      canPublish: true,
      canDelete: true,
      canAssignRoles: true,
      roles: ["owner"],
      isAdmin: true,
    };
  }

  const roles = await getUserProductRoles(userId, productId);
  
  if (roles.length === 0) {
    return {
      canCreate: false,
      canEdit: false,
      canReview: false,
      canApprove: false,
      canPublish: false,
      canDelete: false,
      canAssignRoles: false,
      roles: [],
      isAdmin: false,
    };
  }

  const combined: UserCapabilities = {
    canCreate: false,
    canEdit: false,
    canReview: false,
    canApprove: false,
    canPublish: false,
    canDelete: false,
    canAssignRoles: false,
    roles,
    isAdmin: false,
  };

  for (const role of roles) {
    const caps = contentRoleCapabilities[role];
    if (caps.canCreate) combined.canCreate = true;
    if (caps.canEdit) combined.canEdit = true;
    if (caps.canReview) combined.canReview = true;
    if (caps.canApprove) combined.canApprove = true;
    if (caps.canPublish) combined.canPublish = true;
    if (caps.canDelete) combined.canDelete = true;
    if (caps.canAssignRoles) combined.canAssignRoles = true;
  }

  return combined;
}

export async function getProductQuickPublishMode(productId: string): Promise<boolean> {
  try {
    const [product] = await db
      .select({ tags: cmsProducts.tags })
      .from(cmsProducts)
      .where(eq(cmsProducts.productId, productId));
    
    if (!product) return false;
    
    const tags = product.tags as string[] | null;
    return tags?.includes("quick_publish") ?? false;
  } catch (error) {
    console.log("Quick publish mode check failed, defaulting to false:", error);
    return false;
  }
}

export function getAvailableTransitions(
  currentStatus: CMSStatus,
  capabilities: UserCapabilities,
  quickPublishEnabled: boolean = false
): WorkflowTransition[] {
  return workflowTransitions.filter(t => {
    if (t.from !== currentStatus) return false;
    
    if (t.from === "draft" && t.to === "published" && !quickPublishEnabled) {
      return capabilities.canApprove && capabilities.canPublish;
    }
    
    const capability = t.requiredCapability;
    return capabilities[capability];
  });
}

export function canTransition(
  fromStatus: CMSStatus,
  toStatus: CMSStatus,
  capabilities: UserCapabilities,
  quickPublishEnabled: boolean = false
): { allowed: boolean; reason?: string } {
  const transition = workflowTransitions.find(
    t => t.from === fromStatus && t.to === toStatus
  );

  if (!transition) {
    return { allowed: false, reason: `Invalid transition from ${fromStatus} to ${toStatus}` };
  }

  if (fromStatus === "draft" && toStatus === "published") {
    if (quickPublishEnabled) {
      if (capabilities.canPublish) {
        return { allowed: true };
      }
      return { allowed: false, reason: "You need publish permission to use Quick Publish" };
    }
    
    if (capabilities.canApprove && capabilities.canPublish) {
      return { allowed: true };
    }
    return { allowed: false, reason: "Direct publish requires both approve and publish permissions" };
  }

  const required = transition.requiredCapability;
  if (capabilities[required]) {
    return { allowed: true };
  }

  const capabilityLabels: Record<string, string> = {
    canCreate: "create",
    canEdit: "edit",
    canReview: "review",
    canApprove: "approve",
    canPublish: "publish",
    canDelete: "delete",
    canAssignRoles: "assign roles",
  };

  return {
    allowed: false,
    reason: `You need ${capabilityLabels[required] || required} permission for this action`,
  };
}

export async function validateStatusChange(
  userId: string,
  productId: string,
  currentStatus: CMSStatus,
  newStatus: CMSStatus,
  isSystemAdmin: boolean = false
): Promise<{ allowed: boolean; reason?: string; capabilities?: UserCapabilities }> {
  const capabilities = await getUserCapabilities(userId, productId, isSystemAdmin);
  const quickPublish = await getProductQuickPublishMode(productId);
  
  const result = canTransition(currentStatus, newStatus, capabilities, quickPublish);
  
  return {
    ...result,
    capabilities,
  };
}
