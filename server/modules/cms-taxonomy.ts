import type { Express, Request, Response } from "express";
import { storage } from "../storage";
import { and } from "drizzle-orm";
import { requireSystemRole } from "../helpers";
import { logAudit } from "../audit";

export function registerCmsTaxonomyRoutes(app: Express) {

  // CMS Taxonomy - Skill Categories
  app.get("/api/cms/skill-categories", async (req, res) => {
    try {
      const categories = await storage.getCMSSkillCategories();
      res.json(categories);
    } catch (error) {
      console.error("Get skill categories error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/skill-categories", async (req, res) => {
    try {
      const { categoryKey, name } = req.body;
      const category = await storage.createCMSSkillCategory({ categoryKey, name });
      res.status(201).json(category);
    } catch (error) {
      console.error("Create skill category error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // CMS Taxonomy - Skills
  app.get("/api/cms/skills", async (req, res) => {
    try {
      const skills = await storage.getCMSSkills();
      res.json(skills);
    } catch (error) {
      console.error("Get skills error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/skills", async (req, res) => {
    try {
      const { skillKey, name, categoryId, description } = req.body;
      const skill = await storage.createCMSSkill({ skillKey, name, categoryId, description });
      res.status(201).json(skill);
    } catch (error) {
      console.error("Create skill error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // CMS Taxonomy - Topics
  app.get("/api/cms/topics", async (req, res) => {
    try {
      const topics = await storage.getCMSTopics();
      res.json(topics);
    } catch (error) {
      console.error("Get topics error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/topics", async (req, res) => {
    try {
      const { topicKey, name, description } = req.body;
      const topic = await storage.createCMSTopic({ topicKey, name, description });
      res.status(201).json(topic);
    } catch (error) {
      console.error("Create topic error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // CMS Taxonomy - Role Personas
  app.get("/api/cms/personas", async (req, res) => {
    try {
      const personas = await storage.getCMSRolePersonas();
      res.json(personas);
    } catch (error) {
      console.error("Get personas error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/personas", async (req, res) => {
    try {
      const { personaKey, name, description } = req.body;
      const persona = await storage.createCMSRolePersona({ personaKey, name, description });
      res.status(201).json(persona);
    } catch (error) {
      console.error("Create persona error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // CMS Product Taxonomy Links - Bulk fetch for filtering
  app.get("/api/cms/product-topic-links", async (req, res) => {
    try {
      const links = await storage.getAllProductTopicLinks();
      res.json(links);
    } catch (error) {
      console.error("Get all product topic links error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/cms/product-skill-links", async (req, res) => {
    try {
      const links = await storage.getAllProductSkillLinks();
      res.json(links);
    } catch (error) {
      console.error("Get all product skill links error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // CMS Product FAQ Links
  app.get("/api/cms/products/:productId/faqs", async (req, res) => {
    try {
      const { productId } = req.params;
      const faqs = await storage.getProductFaqs(productId);
      res.json(faqs);
    } catch (error) {
      console.error("Get product faqs error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/products/:productId/faqs", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { productId } = req.params;
      const { faqId, orderIndex } = req.body;
      const link = await storage.addFaqToProduct(productId, faqId, orderIndex || 0);
      logAudit({ req, userId: authResult.userId, action: "link_faq", entityType: "product", entityId: productId, details: { faqId } });
      res.json(link);
    } catch (error) {
      console.error("Add faq to product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.delete("/api/cms/products/:productId/faqs/:faqId", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { productId, faqId } = req.params;
      await storage.removeFaqFromProduct(productId, faqId);
      logAudit({ req, userId: authResult.userId, action: "unlink_faq", entityType: "product", entityId: productId, details: { faqId } });
      res.json({ message: "FAQ removed from product" });
    } catch (error) {
      console.error("Remove faq from product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // CMS Product Feature Links
  app.get("/api/cms/products/:productId/features", async (req, res) => {
    try {
      const { productId } = req.params;
      const features = await storage.getProductFeatures(productId);
      res.json(features);
    } catch (error) {
      console.error("Get product features error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/products/:productId/features", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { productId } = req.params;
      const { featureId, orderIndex } = req.body;
      const link = await storage.addFeatureToProduct(productId, featureId, orderIndex || 0);
      logAudit({ req, userId: authResult.userId, action: "link_feature", entityType: "product", entityId: productId, details: { featureId } });
      res.json(link);
    } catch (error) {
      console.error("Add feature to product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.delete("/api/cms/products/:productId/features/:featureId", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { productId, featureId } = req.params;
      await storage.removeFeatureFromProduct(productId, featureId);
      logAudit({ req, userId: authResult.userId, action: "unlink_feature", entityType: "product", entityId: productId, details: { featureId } });
      res.json({ message: "Feature removed from product" });
    } catch (error) {
      console.error("Remove feature from product error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // CMS Knowledge Base - FAQs
  app.get("/api/cms/faqs", async (req, res) => {
    try {
      const faqs = await storage.getCMSFaqs();
      res.json(faqs);
    } catch (error) {
      console.error("Get FAQs error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/faqs", async (req, res) => {
    try {
      const { question, answer } = req.body;
      const faq = await storage.createCMSFaq({ question, answer });
      res.status(201).json(faq);
    } catch (error) {
      console.error("Create FAQ error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.put("/api/cms/faqs/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      const faq = await storage.updateCMSFaq(req.params.id, req.body);
      if (!faq) return res.status(404).json({ error: "FAQ not found" });
      res.json(faq);
    } catch (error) {
      console.error("Update FAQ error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.delete("/api/cms/faqs/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      await storage.deleteCMSFaq(req.params.id);
      res.json({ message: "FAQ deleted" });
    } catch (error) {
      console.error("Delete FAQ error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // CMS Unit FAQs Links
  app.get("/api/cms/units/:unitId/faqs", async (req, res) => {
    try {
      const { unitId } = req.params;
      const faqs = await storage.getUnitFaqs(unitId);
      res.json(faqs);
    } catch (error) {
      console.error("Get unit FAQs error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/units/:unitId/faqs", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { unitId } = req.params;
      const { faqId, orderIndex } = req.body;
      const link = await storage.addFaqToUnit(unitId, faqId, orderIndex || 0);
      res.status(201).json(link);
    } catch (error) {
      console.error("Add FAQ to unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.delete("/api/cms/units/:unitId/faqs/:faqId", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { unitId, faqId } = req.params;
      await storage.removeFaqFromUnit(unitId, faqId);
      res.json({ message: "FAQ removed from unit" });
    } catch (error) {
      console.error("Remove FAQ from unit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // CMS Knowledge Base - Glossary Terms
  app.get("/api/cms/glossary", async (req, res) => {
    try {
      const terms = await storage.getCMSGlossaryTerms();
      res.json(terms);
    } catch (error) {
      console.error("Get glossary error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/glossary", async (req, res) => {
    try {
      const { termKey, term, definition, examples } = req.body;
      const glossaryTerm = await storage.createCMSGlossaryTerm({ termKey, term, definition, examples });
      res.status(201).json(glossaryTerm);
    } catch (error) {
      console.error("Create glossary term error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.put("/api/cms/glossary/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      const term = await storage.updateCMSGlossaryTerm(req.params.id, req.body);
      if (!term) return res.status(404).json({ error: "Glossary term not found" });
      res.json(term);
    } catch (error) {
      console.error("Update glossary term error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.delete("/api/cms/glossary/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      await storage.deleteCMSGlossaryTerm(req.params.id);
      res.json({ message: "Glossary term deleted" });
    } catch (error) {
      console.error("Delete glossary term error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // CMS Taxonomy
  app.get("/api/cms/topics", async (req, res) => {
    try {
      const topics = await storage.getCMSTopics();
      res.json(topics);
    } catch (error) {
      console.error("CMS topics error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/topics", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { name, topicKey, description } = req.body;

      if (!name || !topicKey) {
        return res.status(400).json({ error: "Name and topic key are required" });
      }

      const topic = await storage.createCMSTopic({ name, topicKey, description });
      res.status(201).json(topic);
    } catch (error) {
      console.error("Create CMS topic error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/cms/skills", async (req, res) => {
    try {
      const skills = await storage.getCMSSkills();
      res.json(skills);
    } catch (error) {
      console.error("CMS skills error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/skills", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { name, skillKey, description, categoryId } = req.body;

      if (!name || !skillKey) {
        return res.status(400).json({ error: "Name and skill key are required" });
      }

      const skill = await storage.createCMSSkill({ name, skillKey, description, categoryId });
      res.status(201).json(skill);
    } catch (error) {
      console.error("Create CMS skill error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/cms/personas", async (req, res) => {
    try {
      const personas = await storage.getCMSRolePersonas();
      res.json(personas);
    } catch (error) {
      console.error("CMS personas error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/personas", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { name, personaKey, description } = req.body;

      if (!name || !personaKey) {
        return res.status(400).json({ error: "Name and persona key are required" });
      }

      const persona = await storage.createCMSRolePersona({ name, personaKey, description });
      res.status(201).json(persona);
    } catch (error) {
      console.error("Create CMS persona error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // CMS Knowledge Content
  app.get("/api/cms/faqs", async (req, res) => {
    try {
      const faqs = await storage.getCMSFaqs();
      res.json(faqs);
    } catch (error) {
      console.error("CMS faqs error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/faqs", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { question, answer } = req.body;

      if (!question || !answer) {
        return res.status(400).json({ error: "Question and answer are required" });
      }

      const faq = await storage.createCMSFaq({ question, answer });
      res.status(201).json(faq);
    } catch (error) {
      console.error("Create CMS faq error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/cms/glossary", async (req, res) => {
    try {
      const terms = await storage.getCMSGlossaryTerms();
      res.json(terms);
    } catch (error) {
      console.error("CMS glossary error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/glossary", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { term, termKey, definition, examples } = req.body;

      if (!term || !termKey || !definition) {
        return res.status(400).json({ error: "Term, term key, and definition are required" });
      }

      const glossaryTerm = await storage.createCMSGlossaryTerm({ term, termKey, definition, examples });
      res.status(201).json(glossaryTerm);
    } catch (error) {
      console.error("Create CMS glossary term error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/cms/features", async (req, res) => {
    try {
      const features = await storage.getCMSFeatures();
      res.json(features);
    } catch (error) {
      console.error("CMS features error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/cms/features", async (req, res) => {
    try {
      // Require author or admin role
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      
      const { title, featureKey, description } = req.body;

      if (!title || !featureKey) {
        return res.status(400).json({ error: "Title and feature key are required" });
      }

      const feature = await storage.createCMSFeature({ title, featureKey, description });
      res.status(201).json(feature);
    } catch (error) {
      console.error("Create CMS feature error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.put("/api/cms/features/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      const feature = await storage.updateCMSFeature(req.params.id, req.body);
      if (!feature) return res.status(404).json({ error: "Feature not found" });
      res.json(feature);
    } catch (error) {
      console.error("Update feature error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.delete("/api/cms/features/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin', 'author']);
      if (!authResult) return;
      await storage.deleteCMSFeature(req.params.id);
      res.json({ message: "Feature deleted" });
    } catch (error) {
      console.error("Delete feature error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Delete topic
  app.delete("/api/cms/topics/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;

      const deleted = await storage.deleteCMSTopic(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Topic not found" });
      }
      res.json({ message: "Topic deleted" });
    } catch (error) {
      console.error("Delete CMS topic error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Delete skill
  app.delete("/api/cms/skills/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;

      const deleted = await storage.deleteCMSSkill(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Skill not found" });
      }
      res.json({ message: "Skill deleted" });
    } catch (error) {
      console.error("Delete CMS skill error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Delete persona
  app.delete("/api/cms/personas/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;

      const deleted = await storage.deleteCMSRolePersona(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Persona not found" });
      }
      res.json({ message: "Persona deleted" });
    } catch (error) {
      console.error("Delete CMS persona error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Delete skill category
  app.delete("/api/cms/skill-categories/:id", async (req, res) => {
    try {
      const authResult = await requireSystemRole(req, res, ['admin']);
      if (!authResult) return;

      const deleted = await storage.deleteCMSSkillCategory(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Skill category not found" });
      }
      res.json({ message: "Skill category deleted" });
    } catch (error) {
      console.error("Delete CMS skill category error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });
}
