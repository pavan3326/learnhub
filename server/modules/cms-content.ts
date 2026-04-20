import type { Express, Request, Response } from "express";
import { storage } from "../storage";
import { db } from "../db";
import { eq, and, like } from "drizzle-orm";
import { users, cmsUnitBlocks } from "@shared/schema";
import type { CMSStatus } from "@shared/schema";
import { requireAuth, requireSystemRole, requireProductAuthorization, createNotificationWithEmail, recomputeUnitAndCascade, cascadeModuleToProducts } from "../helpers";
import { validateStatusChange, getUserCapabilities, getAvailableTransitions, getProductQuickPublishMode } from "../workflow";
import { logAudit } from "../audit";
import { computeUnitDuration, computeModuleDuration, computeProductDuration } from "../duration-engine";

export function registerCmsContentRoutes(app: Express) {

  // ============================================================================
  // CMS ROUTES
  // ============================================================================

  // CMS Dashboard Stats
  app.get("/api/cms/stats", async (req, res) => {
    try {
      const stats = await storage.getCMSDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("CMS stats error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // CMS Products - requires authentication for CMS console, filters by BU based on entitlements
  app.get("/api/cms/products", async (req, res) => {
    try {
      // Require CMS access (admin, bu_admin, or author)
      const authResult = await requireSystemRole(req, res, ['admin', 'bu_admin', 'author']);
      if (!authResult) return;
      
      const { accessContext } = authResult;
      const dataScope = accessContext.entitlements?.data?.scope || "own";
      let products: any[];
      
      // Super admins see all products
      if (dataScope === "global") {
        products = await storage.getCMSProducts();
      } 
      // BU-scoped users (bu_admin, author) only see their BU's products
      else if (dataScope === "bu" && accessContext.orgAssignment?.businessUnitId) {
        products = await storage.getCMSProducts({ 
          businessUnitId: accessContext.orgAssignment.businessUnitId 
        });
      }
      // Others see products based on their content roles only
      else {
        const contentRoles = accessContext.contentRoles || [];
        const productIds = contentRoles.map((cr: any) => cr.productId);
        if (productIds.length === 0) {
          products = [];
        } else {
          const allProducts = await storage.getCMSProducts();
          products = allProducts.filter(p => productIds.includes(p.productId));
        }
      }
      
      res.json(products);
    } catch (error) {
      console.error("CMS products error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/cms/products/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const product = await storage.getCMSProductWithModules(id);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      console.error("CMS product detail error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/products", async (req, res) => {
    try {
      // Only admins can create new products
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;
      
      const { title, productKey, shortDescription, longDescription, difficulty, estimatedDurationMins } = req.body;

      if (!title || !productKey) {
        return res.status(400).json({ error: "Title and product key are required" });
      }

      const existing = await storage.getCMSProductByKey(productKey);
      if (existing) {
        return res.status(400).json({ error: "Product key already exists" });
      }

      const product = await storage.createCMSProduct({
        title,
        productKey,
        shortDescription,
        longDescription,
        difficulty,
        estimatedDurationMins,
        createdBy: authResult.userId,
        updatedBy: authResult.userId,
      });
      logAudit({ req, userId: authResult.userId, action: "create_product", entityType: "product", entityId: product.productId, entityName: title, details: { productKey, difficulty } });
      res.status(201).json(product);
    } catch (error) {
      console.error("Create CMS product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.put("/api/cms/products/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Require product-level authorization (admin or author with access to this product)
      const authResult = await requireProductAuthorization(req, res, id);
      if (!authResult) return;
      
      const product = await storage.updateCMSProduct(id, { ...req.body, updatedBy: authResult.userId });
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "update_product", entityType: "product", entityId: id, entityName: product.title, details: req.body });
      res.json(product);
    } catch (error) {
      console.error("Update CMS product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.delete("/api/cms/products/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Only admins can delete products
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;

      const product = await storage.getCMSProduct(id);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }

      // Check for active enrollments
      const deps = await storage.getProductDependencies(id);
      if (deps.enrollmentCount > 0 && product.status === "published") {
        return res.status(409).json({
          error: `Cannot delete published product: ${deps.enrollmentCount} learner(s) are enrolled. Unpublish the product first or remove enrollments.`,
        });
      }

      const deleted = await storage.deleteCMSProduct(id);
      if (!deleted) {
        return res.status(404).json({ error: "Product not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "delete_product", entityType: "product", entityId: id, entityName: product.title, severity: "warning" });
      res.json({ message: "Product deleted" });
    } catch (error) {
      console.error("Delete CMS product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/products/:id/status", async (req, res) => {
    try {
      const { id } = req.params;
      const { status: newStatus, notes } = req.body;
      
      // Require product-level authorization
      const authResult = await requireProductAuthorization(req, res, id);
      if (!authResult) return;
      
      // Get current product status
      const product = await storage.getCMSProduct(id);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      
      const currentStatus = product.status as CMSStatus;
      const isAdmin = authResult.accessContext.systemRoles.includes('admin');
      
      // Validate workflow transition
      const validation = await validateStatusChange(
        authResult.userId,
        id,
        currentStatus,
        newStatus as CMSStatus,
        isAdmin
      );
      
      if (!validation.allowed) {
        return res.status(403).json({ 
          error: "Workflow violation", 
          message: validation.reason,
          currentStatus,
          requestedStatus: newStatus,
          userCapabilities: validation.capabilities
        });
      }
      
      await storage.updateCMSEntityStatus("product", id, newStatus, authResult.userId, notes);
      const updatedProduct = await storage.getCMSProduct(id);
      logAudit({ req, userId: authResult.userId, action: "change_status", entityType: "product", entityId: id, entityName: product.title, details: { from: currentStatus, to: newStatus, notes } });

      // Notify all learners when a product is newly published
      if (newStatus === "published" && currentStatus !== "published") {
        (async () => {
          try {
            const allUsers = await storage.getUsers();
            const learners = allUsers.filter((u: any) => u.isActive !== false);
            for (const learner of learners) {
              await createNotificationWithEmail({
                userId: learner.id,
                type: "new_content",
                title: `New: "${product.title}" is now available`,
                message: product.shortDescription
                  ? `A new product academy "${product.title}" has been published. ${product.shortDescription}`
                  : `A new product academy "${product.title}" has been published on LearnHub. Check it out in the catalog!`,
                link: `/catalog`,
                metadata: { productId: id, entityType: "product" },
              });
            }
          } catch (err) {
            console.error("New content notification error:", err);
          }
        })();
      }

      res.json(updatedProduct);
    } catch (error) {
      console.error("Update product status error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get user's workflow capabilities for a product
  app.get("/api/cms/products/:productId/workflow-capabilities", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      
      const { productId } = req.params;
      const accessContext = await storage.getUserAccessContext(userId);
      const isAdmin = accessContext.systemRoles.includes('admin');
      
      const capabilities = await getUserCapabilities(userId, productId, isAdmin);
      const quickPublishEnabled = await getProductQuickPublishMode(productId);
      
      res.json({
        capabilities,
        quickPublishEnabled,
        productId
      });
    } catch (error) {
      console.error("Get workflow capabilities error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Get available workflow transitions for current product status
  app.get("/api/cms/products/:productId/workflow-transitions", async (req, res) => {
    try {
      const userId = await requireAuth(req, res);
      if (!userId) return;
      
      const { productId } = req.params;
      
      // Get current product
      const product = await storage.getCMSProduct(productId);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      
      const currentStatus = product.status as CMSStatus;
      const accessContext = await storage.getUserAccessContext(userId);
      const isAdmin = accessContext.systemRoles.includes('admin');
      
      const capabilities = await getUserCapabilities(userId, productId, isAdmin);
      const quickPublishEnabled = await getProductQuickPublishMode(productId);
      const availableTransitions = getAvailableTransitions(currentStatus, capabilities, quickPublishEnabled);
      
      res.json({
        currentStatus,
        availableTransitions,
        capabilities,
        quickPublishEnabled,
        productId
      });
    } catch (error) {
      console.error("Get workflow transitions error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Toggle Quick Publish mode for a product (uses tags)
  app.post("/api/cms/products/:productId/quick-publish", async (req, res) => {
    try {
      const { productId } = req.params;
      const { enabled } = req.body;
      
      // Only admins and owners can change quick publish mode
      const authResult = await requireProductAuthorization(req, res, productId);
      if (!authResult) return;
      
      const capabilities = await getUserCapabilities(
        authResult.userId, 
        productId, 
        authResult.accessContext.systemRoles.includes('admin')
      );
      
      if (!capabilities.canAssignRoles && !authResult.accessContext.systemRoles.includes('admin')) {
        return res.status(403).json({ 
          error: "Only product owners or admins can change Quick Publish mode" 
        });
      }
      
      // Get current product to update tags
      const currentProduct = await storage.getCMSProduct(productId);
      if (!currentProduct) {
        return res.status(404).json({ error: "Product not found" });
      }
      
      const currentTags = (currentProduct.tags as string[]) || [];
      let newTags: string[];
      
      if (enabled) {
        // Add quick_publish tag if not present
        newTags = currentTags.includes("quick_publish") ? currentTags : [...currentTags, "quick_publish"];
      } else {
        // Remove quick_publish tag
        newTags = currentTags.filter(t => t !== "quick_publish");
      }
      
      await storage.updateCMSProduct(productId, { tags: newTags });
      const product = await storage.getCMSProduct(productId);
      
      const quickPublishEnabled = (product?.tags as string[] || []).includes("quick_publish");
      
      res.json({ 
        success: true, 
        quickPublishEnabled,
        product 
      });
    } catch (error) {
      console.error("Toggle quick publish error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // CMS Product-Module Links
  app.get("/api/cms/products/:productId/modules", async (req, res) => {
    try {
      const { productId } = req.params;
      const linkedModules = await storage.getProductModules(productId);
      res.json(linkedModules);
    } catch (error) {
      console.error("Get product modules error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/products/:productId/modules", async (req, res) => {
    try {
      const { productId } = req.params;
      // Require product-level authorization
      const authResult = await requireProductAuthorization(req, res, productId);
      if (!authResult) return;
      
      const { moduleId, orderIndex } = req.body;
      const link = await storage.addModuleToProduct({ productId, moduleId, orderIndex: orderIndex || 0 });
      logAudit({ req, userId: authResult.userId, action: "link_module", entityType: "product", entityId: productId, details: { moduleId } });
      // Cascade: recompute product duration after linking a module
      cascadeModuleToProducts(moduleId).catch(() => {});
      res.status(201).json(link);
    } catch (error) {
      console.error("Add module to product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.delete("/api/cms/products/:productId/modules/:moduleId", async (req, res) => {
    try {
      const { productId, moduleId } = req.params;
      // Require product-level authorization
      const authResult = await requireProductAuthorization(req, res, productId);
      if (!authResult) return;
      
      await storage.removeModuleFromProduct(productId, moduleId);
      logAudit({ req, userId: authResult.userId, action: "unlink_module", entityType: "product", entityId: productId, details: { moduleId } });
      // Cascade: recompute product duration after unlinking a module
      cascadeModuleToProducts(moduleId).catch(() => {});
      res.json({ message: "Module removed from product" });
    } catch (error) {
      console.error("Remove module from product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.put("/api/cms/products/:productId/modules/reorder", async (req, res) => {
    try {
      const { productId } = req.params;
      // Require product-level authorization
      const authResult = await requireProductAuthorization(req, res, productId);
      if (!authResult) return;
      
      const { moduleIds, orders } = req.body;
      const moduleOrders = orders || moduleIds?.map((id: string, idx: number) => ({ moduleId: id, orderIndex: idx }));
      await storage.reorderProductModules(productId, moduleOrders);
      res.json({ message: "Modules reordered" });
    } catch (error) {
      console.error("Reorder product modules error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // CMS Product-Path Links
  app.get("/api/cms/products/:productId/paths", async (req, res) => {
    try {
      const { productId } = req.params;
      const linkedPaths = await storage.getProductPaths(productId);
      res.json(linkedPaths);
    } catch (error) {
      console.error("Get product paths error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/products/:productId/paths", async (req, res) => {
    try {
      const { productId } = req.params;
      const authResult = await requireProductAuthorization(req, res, productId);
      if (!authResult) return;
      
      const { pathId, orderIndex } = req.body;
      const link = await storage.addPathToProduct({ productId, pathId, orderIndex: orderIndex || 0 });
      logAudit({ req, userId: authResult.userId, action: "link_path", entityType: "product", entityId: productId, details: { pathId } });
      res.status(201).json(link);
    } catch (error) {
      console.error("Add path to product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.delete("/api/cms/products/:productId/paths/:pathId", async (req, res) => {
    try {
      const { productId, pathId } = req.params;
      const authResult = await requireProductAuthorization(req, res, productId);
      if (!authResult) return;
      
      await storage.removePathFromProduct(productId, pathId);
      logAudit({ req, userId: authResult.userId, action: "unlink_path", entityType: "product", entityId: productId, details: { pathId } });
      res.json({ message: "Path removed from product" });
    } catch (error) {
      console.error("Remove path from product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.put("/api/cms/products/:productId/paths/reorder", async (req, res) => {
    try {
      const { productId } = req.params;
      const authResult = await requireProductAuthorization(req, res, productId);
      if (!authResult) return;
      
      const { pathIds, orders } = req.body;
      const pathOrders = orders || pathIds?.map((id: string, idx: number) => ({ pathId: id, orderIndex: idx }));
      await storage.reorderProductPaths(productId, pathOrders);
      res.json({ message: "Paths reordered" });
    } catch (error) {
      console.error("Reorder product paths error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // CMS Modules
  app.get("/api/cms/modules", async (req, res) => {
    try {
      const modules = await storage.getCMSModules();
      res.json(modules);
    } catch (error) {
      console.error("CMS modules error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/cms/modules/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const module = await storage.getCMSModuleWithUnits(id);
      if (!module) {
        return res.status(404).json({ error: "Module not found" });
      }
      res.json(module);
    } catch (error) {
      console.error("CMS module detail error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/modules", async (req, res) => {
    try {
      // Require author or admin role to create modules
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { title, moduleKey, shortDescription, longDescription, estimatedDurationMins } = req.body;

      if (!title || !moduleKey) {
        return res.status(400).json({ error: "Title and module key are required" });
      }

      const module = await storage.createCMSModule({
        title,
        moduleKey,
        shortDescription,
        longDescription,
        estimatedDurationMins,
        createdBy: authResult.userId,
        updatedBy: authResult.userId,
      });
      logAudit({ req, userId: authResult.userId, action: "create_module", entityType: "module", entityId: module.moduleId, entityName: title });
      res.status(201).json(module);
    } catch (error) {
      console.error("Create CMS module error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.put("/api/cms/modules/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Require author or admin role to update modules
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const module = await storage.updateCMSModule(id, { ...req.body, updatedBy: authResult.userId });
      if (!module) {
        return res.status(404).json({ error: "Module not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "update_module", entityType: "module", entityId: id, entityName: module.title, details: req.body });
      res.json(module);
    } catch (error) {
      console.error("Update CMS module error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.delete("/api/cms/modules/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Only admins can delete modules
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;

      const module = await storage.getCMSModule(id);
      if (!module) {
        return res.status(404).json({ error: "Module not found" });
      }

      if (module.status === "published") {
        return res.status(409).json({
          error: "Cannot delete a published module. Unpublish it first before deleting.",
        });
      }
      
      const deleted = await storage.deleteCMSModule(id);
      if (!deleted) {
        return res.status(404).json({ error: "Module not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "delete_module", entityType: "module", entityId: id, entityName: module.title, severity: "warning" });
      res.json({ message: "Module deleted" });
    } catch (error) {
      console.error("Delete CMS module error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/modules/:id/status", async (req, res) => {
    try {
      const { id } = req.params;
      const { status, notes } = req.body;
      // Require author or admin role to change status
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      await storage.updateCMSEntityStatus("module", id, status, authResult.userId, notes);
      const module = await storage.getCMSModule(id);
      logAudit({ req, userId: authResult.userId, action: "change_status", entityType: "module", entityId: id, entityName: module?.title, details: { status, notes } });
      res.json(module);
    } catch (error) {
      console.error("Update module status error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // CMS Module-Unit Links
  app.get("/api/cms/modules/:moduleId/units", async (req, res) => {
    try {
      const { moduleId } = req.params;
      const linkedUnits = await storage.getModuleUnits(moduleId);
      res.json(linkedUnits);
    } catch (error) {
      console.error("Get module units error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/modules/:moduleId/units", async (req, res) => {
    try {
      // Require author or admin role to link units
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { moduleId } = req.params;
      const { unitId, orderIndex } = req.body;
      const link = await storage.addUnitToModule({ moduleId, unitId, orderIndex: orderIndex || 0 });
      logAudit({ req, userId: authResult.userId, action: "link_unit", entityType: "module", entityId: moduleId, details: { unitId } });
      // Cascade: recompute module & product durations after linking a unit
      recomputeUnitAndCascade(unitId).catch(() => {});
      res.status(201).json(link);
    } catch (error) {
      console.error("Add unit to module error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.delete("/api/cms/modules/:moduleId/units/:unitId", async (req, res) => {
    try {
      // Require author or admin role to unlink units
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { moduleId, unitId } = req.params;
      await storage.removeUnitFromModule(moduleId, unitId);
      logAudit({ req, userId: authResult.userId, action: "unlink_unit", entityType: "module", entityId: moduleId, details: { unitId } });
      // Cascade: recompute module & product durations after unlinking a unit
      cascadeModuleToProducts(moduleId).catch(() => {});
      res.json({ message: "Unit removed from module" });
    } catch (error) {
      console.error("Remove unit from module error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.put("/api/cms/modules/:moduleId/units/reorder", async (req, res) => {
    try {
      // Require author or admin role to reorder units
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { moduleId } = req.params;
      const { unitIds, orders } = req.body;
      const unitOrders = orders || unitIds?.map((id: string, idx: number) => ({ unitId: id, orderIndex: idx }));
      await storage.reorderModuleUnits(moduleId, unitOrders);
      res.json({ message: "Units reordered" });
    } catch (error) {
      console.error("Reorder module units error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // CMS Learning Units
  app.get("/api/cms/units", async (req, res) => {
    try {
      const units = await storage.getCMSLearningUnits();
      res.json(units);
    } catch (error) {
      console.error("CMS units error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/cms/units/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const unit = await storage.getCMSLearningUnit(id);
      if (!unit) {
        return res.status(404).json({ error: "Unit not found" });
      }
      const blocks = await storage.getCMSUnitBlocks(id);
      res.json({ ...unit, blocks });
    } catch (error) {
      console.error("CMS unit detail error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/units", async (req, res) => {
    try {
      // Require author or admin role to create units
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { title, contentKey, summary, unitType, difficulty, estimatedDurationMins } = req.body;

      if (!title || !contentKey) {
        return res.status(400).json({ error: "Title and content key are required" });
      }

      const unit = await storage.createCMSLearningUnit({
        title,
        contentKey,
        summary,
        unitType,
        difficulty,
        estimatedDurationMins,
        createdBy: authResult.userId,
        updatedBy: authResult.userId,
      });
      logAudit({ req, userId: authResult.userId, action: "create_unit", entityType: "unit", entityId: unit.unitId, entityName: title, details: { unitType, difficulty } });
      res.status(201).json(unit);
    } catch (error) {
      console.error("Create CMS unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.put("/api/cms/units/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Require author or admin role to update units
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const unit = await storage.updateCMSLearningUnit(id, { ...req.body, updatedBy: authResult.userId });
      if (!unit) {
        return res.status(404).json({ error: "Unit not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "update_unit", entityType: "unit", entityId: id, entityName: unit.title, details: req.body });
      res.json(unit);
    } catch (error) {
      console.error("Update CMS unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.patch("/api/cms/units/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Require author or admin role to update units
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const unit = await storage.updateCMSLearningUnit(id, { ...req.body, updatedBy: authResult.userId });
      if (!unit) {
        return res.status(404).json({ error: "Unit not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "update_unit", entityType: "unit", entityId: id, entityName: unit.title, details: req.body });
      res.json(unit);
    } catch (error) {
      console.error("Update CMS unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.delete("/api/cms/units/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Only admins can delete units
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;

      const unit = await storage.getCMSLearningUnit(id);
      if (!unit) {
        return res.status(404).json({ error: "Unit not found" });
      }

      // Check dependencies
      const deps = await storage.getUnitDependencies(id);
      if (deps.progressCount > 0 && unit.status === "published") {
        return res.status(409).json({
          error: `Cannot delete published unit: ${deps.progressCount} learner(s) have progress on this unit. Unpublish it first.`,
        });
      }
      
      const deleted = await storage.deleteCMSLearningUnit(id);
      if (!deleted) {
        return res.status(404).json({ error: "Unit not found" });
      }
      logAudit({ req, userId: authResult.userId, action: "delete_unit", entityType: "unit", entityId: id, entityName: unit.title, severity: "warning" });
      res.json({ message: "Unit deleted" });
    } catch (error) {
      console.error("Delete CMS unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/units/:id/status", async (req, res) => {
    try {
      const { id } = req.params;
      const { status, notes } = req.body;
      // Require author or admin role to change status
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      await storage.updateCMSEntityStatus("unit", id, status, authResult.userId, notes);
      const unit = await storage.getCMSLearningUnit(id);
      logAudit({ req, userId: authResult.userId, action: "change_status", entityType: "unit", entityId: id, entityName: unit?.title, details: { status, notes } });
      res.json(unit);
    } catch (error) {
      console.error("Update unit status error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // CMS Unit-Assessment Links
  app.get("/api/cms/units/:unitId/assessments", async (req, res) => {
    try {
      const { unitId } = req.params;
      const linkedAssessments = await storage.getUnitAssessments(unitId);
      res.json(linkedAssessments);
    } catch (error) {
      console.error("Get unit assessments error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/units/:unitId/assessments", async (req, res) => {
    try {
      const { unitId } = req.params;
      const { assessmentId, assessmentPosition, isRequired } = req.body;
      const link = await storage.addAssessmentToUnit({
        unitId,
        assessmentId,
        assessmentPosition: assessmentPosition || "end",
        isRequired: isRequired !== false,
      });
      logAudit({ req, userId: req.headers["x-user-id"] as string, action: "link_assessment", entityType: "unit", entityId: unitId, details: { assessmentId } });
      res.status(201).json(link);
    } catch (error) {
      console.error("Add assessment to unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.delete("/api/cms/units/:unitId/assessments/:assessmentId", async (req, res) => {
    try {
      const { unitId, assessmentId } = req.params;
      await storage.removeAssessmentFromUnit(unitId, assessmentId);
      logAudit({ req, userId: req.headers["x-user-id"] as string, action: "unlink_assessment", entityType: "unit", entityId: unitId, details: { assessmentId } });
      res.json({ message: "Assessment removed from unit" });
    } catch (error) {
      console.error("Remove assessment from unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // CMS Product Taxonomy Links
  app.get("/api/cms/products/:productId/topics", async (req, res) => {
    try {
      const { productId } = req.params;
      const topics = await storage.getProductTopics(productId);
      res.json(topics);
    } catch (error) {
      console.error("Get product topics error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/products/:productId/topics", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { productId } = req.params;
      const { topicId } = req.body;
      const link = await storage.addTopicToProduct(productId, topicId);
      logAudit({ req, userId: authResult.userId, action: "link_topic", entityType: "product", entityId: productId, details: { topicId } });
      res.status(201).json(link);
    } catch (error) {
      console.error("Add topic to product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.delete("/api/cms/products/:productId/topics/:topicId", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { productId, topicId } = req.params;
      await storage.removeTopicFromProduct(productId, topicId);
      logAudit({ req, userId: authResult.userId, action: "unlink_topic", entityType: "product", entityId: productId, details: { topicId } });
      res.json({ message: "Topic removed from product" });
    } catch (error) {
      console.error("Remove topic from product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/cms/products/:productId/personas", async (req, res) => {
    try {
      const { productId } = req.params;
      const personas = await storage.getProductPersonas(productId);
      res.json(personas);
    } catch (error) {
      console.error("Get product personas error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/products/:productId/personas", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { productId } = req.params;
      const { personaId } = req.body;
      const link = await storage.addPersonaToProduct(productId, personaId);
      logAudit({ req, userId: authResult.userId, action: "link_persona", entityType: "product", entityId: productId, details: { personaId } });
      res.status(201).json(link);
    } catch (error) {
      console.error("Add persona to product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.delete("/api/cms/products/:productId/personas/:personaId", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { productId, personaId } = req.params;
      await storage.removePersonaFromProduct(productId, personaId);
      logAudit({ req, userId: authResult.userId, action: "unlink_persona", entityType: "product", entityId: productId, details: { personaId } });
      res.json({ message: "Persona removed from product" });
    } catch (error) {
      console.error("Remove persona from product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // CMS Unit Taxonomy Links
  app.get("/api/cms/units/:unitId/skills", async (req, res) => {
    try {
      const { unitId } = req.params;
      const skills = await storage.getUnitSkills(unitId);
      res.json(skills);
    } catch (error) {
      console.error("Get unit skills error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/units/:unitId/skills", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { unitId } = req.params;
      const { skillId, proficiencyLevel } = req.body;
      const link = await storage.addSkillToUnit(unitId, skillId, proficiencyLevel);
      logAudit({ req, userId: authResult.userId, action: "link_skill", entityType: "unit", entityId: unitId, details: { skillId, proficiencyLevel } });
      res.status(201).json(link);
    } catch (error) {
      console.error("Add skill to unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.delete("/api/cms/units/:unitId/skills/:skillId", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { unitId, skillId } = req.params;
      await storage.removeSkillFromUnit(unitId, skillId);
      logAudit({ req, userId: authResult.userId, action: "unlink_skill", entityType: "unit", entityId: unitId, details: { skillId } });
      res.json({ message: "Skill removed from unit" });
    } catch (error) {
      console.error("Remove skill from unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/cms/units/:unitId/topics", async (req, res) => {
    try {
      const { unitId } = req.params;
      const topics = await storage.getUnitTopics(unitId);
      res.json(topics);
    } catch (error) {
      console.error("Get unit topics error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/units/:unitId/topics", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { unitId } = req.params;
      const { topicId } = req.body;
      const link = await storage.addTopicToUnit(unitId, topicId);
      logAudit({ req, userId: authResult.userId, action: "link_topic", entityType: "unit", entityId: unitId, details: { topicId } });
      res.status(201).json(link);
    } catch (error) {
      console.error("Add topic to unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.delete("/api/cms/units/:unitId/topics/:topicId", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { unitId, topicId } = req.params;
      await storage.removeTopicFromUnit(unitId, topicId);
      logAudit({ req, userId: authResult.userId, action: "unlink_topic", entityType: "unit", entityId: unitId, details: { topicId } });
      res.json({ message: "Topic removed from unit" });
    } catch (error) {
      console.error("Remove topic from unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // CMS Unit Prerequisites
  app.get("/api/cms/units/:unitId/prerequisites", async (req, res) => {
    try {
      const { unitId } = req.params;
      const prerequisites = await storage.getUnitPrerequisites(unitId);
      res.json(prerequisites);
    } catch (error) {
      console.error("Get unit prerequisites error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/units/:unitId/prerequisites", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { unitId } = req.params;
      const { prerequisiteUnitId, isRequired } = req.body;
      const link = await storage.addPrerequisiteToUnit(unitId, prerequisiteUnitId, isRequired ?? true);
      res.status(201).json(link);
    } catch (error) {
      console.error("Add prerequisite to unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.delete("/api/cms/units/:unitId/prerequisites/:prerequisiteUnitId", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { unitId, prerequisiteUnitId } = req.params;
      await storage.removePrerequisiteFromUnit(unitId, prerequisiteUnitId);
      res.json({ message: "Prerequisite removed from unit" });
    } catch (error) {
      console.error("Remove prerequisite from unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // CMS Unit Blocks
  app.get("/api/cms/units/:unitId/blocks", async (req, res) => {
    try {
      const { unitId } = req.params;
      const blocks = await storage.getCMSUnitBlocks(unitId);
      res.json(blocks);
    } catch (error) {
      console.error("CMS unit blocks error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/units/:unitId/blocks", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { unitId } = req.params;
      const { blockType, orderIndex, contentData, assetId } = req.body;
      const block = await storage.createCMSUnitBlock({ 
        unitId, 
        blockType, 
        orderIndex: orderIndex || 0, 
        contentData: contentData || {},
        assetId: assetId || null
      });
      // Auto-recompute unit duration and cascade
      recomputeUnitAndCascade(unitId);
      res.status(201).json(block);
    } catch (error) {
      console.error("Create CMS unit block error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.put("/api/cms/blocks/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const block = await storage.updateCMSUnitBlock(id, req.body);
      if (!block) {
        return res.status(404).json({ error: "Block not found" });
      }
      // Auto-recompute unit duration and cascade
      if (block.unitId) recomputeUnitAndCascade(block.unitId);
      res.json(block);
    } catch (error) {
      console.error("Update CMS unit block error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.delete("/api/cms/blocks/:id", async (req, res) => {
    try {
      const { id } = req.params;
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      // Fetch block first to get unitId for cascade
      const blockData = await db.select().from(cmsUnitBlocks)
        .where(eq(cmsUnitBlocks.blockId, id)).limit(1);
      const unitIdForCascade = blockData[0]?.unitId;
      
      const deleted = await storage.deleteCMSUnitBlock(id);
      if (!deleted) {
        return res.status(404).json({ error: "Block not found" });
      }
      // Auto-recompute unit duration and cascade
      if (unitIdForCascade) recomputeUnitAndCascade(unitIdForCascade);
      res.json({ message: "Block deleted" });
    } catch (error) {
      console.error("Delete CMS unit block error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // ── Auto-Duration Computation ──────────────────────────────────────────────

  // Compute estimated duration for a unit from its content blocks
  app.get("/api/cms/units/:unitId/compute-duration", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const { unitId } = req.params;
      const blocks = await storage.getCMSUnitBlocks(unitId);

      // Enrich SCORM blocks with package metadata
      const enrichedBlocks = await Promise.all(blocks.map(async (block: any) => {
        if (block.blockType === 'scorm' && block.contentData?.packageId) {
          const pkg = await storage.getScormPackage(block.contentData.packageId);
          if (pkg) {
            return {
              ...block,
              contentData: {
                ...block.contentData,
                estimatedDurationMins: pkg.estimatedDurationMins,
                totalSlides: pkg.totalSlides,
              },
            };
          }
        }
        return block;
      }));

      // Include linked assessment questions as quiz-like blocks
      const assessments = await storage.getUnitAssessments(unitId);
      const assessmentBlocks = [];
      for (const assessment of assessments) {
        const questions = await storage.getAssessmentQuestions(assessment.assessmentId);
        for (const _q of questions) {
          assessmentBlocks.push({ blockType: 'quiz', contentData: {} });
        }
      }

      const allBlocks = [...enrichedBlocks, ...assessmentBlocks];
      const result = computeUnitDuration(allBlocks);

      const unit = await storage.getCMSLearningUnit(unitId);
      res.json({
        ...result,
        currentDuration: unit?.estimatedDurationMins || null,
        entityType: 'unit',
        entityId: unitId,
      });
    } catch (error) {
      console.error("Compute unit duration error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Apply computed duration to a unit
  app.post("/api/cms/units/:unitId/apply-duration", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const { unitId } = req.params;
      const { duration } = req.body;
      if (typeof duration !== 'number' || duration < 0) {
        return res.status(400).json({ error: "Valid duration required" });
      }

      const unit = await storage.updateCMSLearningUnit(unitId, {
        estimatedDurationMins: duration,
        updatedBy: authResult.userId,
      });
      if (!unit) return res.status(404).json({ error: "Unit not found" });

      logAudit({
        req, userId: authResult.userId, action: "auto_duration_applied",
        entityType: "unit", entityId: unitId, entityName: unit.title,
        details: { computedDuration: duration },
      });
      // Cascade to parent modules and products
      recomputeUnitAndCascade(unitId).catch(() => {});
      res.json(unit);
    } catch (error) {
      console.error("Apply unit duration error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Compute estimated duration for a module from its linked units
  app.get("/api/cms/modules/:moduleId/compute-duration", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const { moduleId } = req.params;
      const units = await storage.getModuleUnits(moduleId);
      const unitDurations = units.map((u: any) => u.estimatedDurationMins || 0);
      const totalMinutes = computeModuleDuration(unitDurations);

      const mod = await storage.getCMSModule(moduleId);
      res.json({
        totalMinutes,
        currentDuration: mod?.estimatedDurationMins || null,
        unitCount: units.length,
        unitDurations: units.map((u: any) => ({
          unitId: u.unitId,
          title: u.title,
          duration: u.estimatedDurationMins || 0,
        })),
        entityType: 'module',
        entityId: moduleId,
      });
    } catch (error) {
      console.error("Compute module duration error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Apply computed duration to a module
  app.post("/api/cms/modules/:moduleId/apply-duration", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const { moduleId } = req.params;
      const { duration } = req.body;
      if (typeof duration !== 'number' || duration < 0) {
        return res.status(400).json({ error: "Valid duration required" });
      }

      const mod = await storage.updateCMSModule(moduleId, {
        estimatedDurationMins: duration,
        updatedBy: authResult.userId,
      });
      if (!mod) return res.status(404).json({ error: "Module not found" });

      logAudit({
        req, userId: authResult.userId, action: "auto_duration_applied",
        entityType: "module", entityId: moduleId, entityName: mod.title,
        details: { computedDuration: duration },
      });
      // Cascade to parent products
      cascadeModuleToProducts(moduleId).catch(() => {});
      res.json(mod);
    } catch (error) {
      console.error("Apply module duration error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Compute estimated duration for a product from its linked modules
  app.get("/api/cms/products/:productId/compute-duration", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const { productId } = req.params;
      const modules = await storage.getProductModules(productId);
      const moduleDurations = modules.map((m: any) => m.estimatedDurationMins || 0);
      const totalMinutes = computeProductDuration(moduleDurations);

      const product = await storage.getCMSProduct(productId);
      res.json({
        totalMinutes,
        currentDuration: product?.estimatedDurationMins || null,
        moduleCount: modules.length,
        moduleDurations: modules.map((m: any) => ({
          moduleId: m.moduleId,
          title: m.title,
          duration: m.estimatedDurationMins || 0,
        })),
        entityType: 'product',
        entityId: productId,
      });
    } catch (error) {
      console.error("Compute product duration error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Apply computed duration to a product
  app.post("/api/cms/products/:productId/apply-duration", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;

      const { productId } = req.params;
      const { duration } = req.body;
      if (typeof duration !== 'number' || duration < 0) {
        return res.status(400).json({ error: "Valid duration required" });
      }

      const product = await storage.updateCMSProduct(productId, {
        estimatedDurationMins: duration,
        updatedBy: authResult.userId,
      });
      if (!product) return res.status(404).json({ error: "Product not found" });

      logAudit({
        req, userId: authResult.userId, action: "auto_duration_applied",
        entityType: "product", entityId: productId, entityName: product.title,
        details: { computedDuration: duration },
      });
      res.json(product);
    } catch (error) {
      console.error("Apply product duration error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Unit "Used In" reverse lookups
  app.get("/api/cms/units/:unitId/used-in", async (req, res) => {
    try {
      const { unitId } = req.params;
      const [modules, paths] = await Promise.all([
        storage.getUnitUsedInModules(unitId),
        storage.getUnitUsedInPaths(unitId),
      ]);
      res.json({ modules, paths });
    } catch (error) {
      console.error("Get unit used-in error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });
}
