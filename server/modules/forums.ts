import type { Express, Request, Response } from "express";
import { storage } from "../storage";
import { db } from "../db";
import { sql, and } from "drizzle-orm";

export function registerForumsRoutes(app: Express) {

  // Discussion Forum routes
  app.get("/api/forums", async (req, res) => {
    try {
      const forums = await storage.getDiscussionForums();
      res.json(forums);
    } catch (error) {
      console.error("Forums error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/forums/:forumId", async (req, res) => {
    try {
      const forum = await storage.getDiscussionForum(req.params.forumId);
      if (!forum) {
        return res.status(404).json({ error: "Forum not found" });
      }
      res.json(forum);
    } catch (error) {
      console.error("Forum error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/forums/:forumId/threads", async (req, res) => {
    try {
      const threads = await storage.getThreadsByForum(req.params.forumId);
      res.json(threads);
    } catch (error) {
      console.error("Threads error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/forums/:forumId/threads", async (req, res) => {
    try {
      const { title, content, authorId } = req.body;
      if (!title || !content || !authorId) {
        return res.status(400).json({ error: "Title, content, and authorId required" });
      }
      const thread = await storage.createThread({
        forumId: req.params.forumId,
        authorId,
        title,
        content,
      });
      res.status(201).json(thread);
    } catch (error) {
      console.error("Create thread error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/threads/:threadId", async (req, res) => {
    try {
      const thread = await storage.getThread(req.params.threadId);
      if (!thread) {
        return res.status(404).json({ error: "Thread not found" });
      }
      res.json(thread);
    } catch (error) {
      console.error("Thread error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.get("/api/threads/:threadId/replies", async (req, res) => {
    try {
      const replies = await storage.getRepliesByThread(req.params.threadId);
      res.json(replies);
    } catch (error) {
      console.error("Replies error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  app.post("/api/threads/:threadId/replies", async (req, res) => {
    try {
      const { content, authorId, parentReplyId } = req.body;
      if (!content || !authorId) {
        return res.status(400).json({ error: "Content and authorId required" });
      }
      const reply = await storage.createReply({
        threadId: req.params.threadId,
        authorId,
        content,
        parentReplyId: parentReplyId || null,
      });
      res.status(201).json(reply);
    } catch (error) {
      console.error("Create reply error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Upvote a reply
  app.post("/api/replies/:replyId/upvote", async (req, res) => {
    try {
      const { replyId } = req.params;
      await db.execute(sql`UPDATE learnhub.discussion_replies SET upvote_count = upvote_count + 1 WHERE reply_id = ${replyId}`);
      res.json({ success: true });
    } catch (error) {
      console.error("Upvote error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Edit a reply
  app.patch("/api/replies/:replyId", async (req, res) => {
    try {
      const { replyId } = req.params;
      const { content } = req.body;
      if (!content) {
        return res.status(400).json({ error: "Content required" });
      }
      await db.execute(sql`UPDATE learnhub.discussion_replies SET content = ${content}, updated_at = NOW() WHERE reply_id = ${replyId}`);
      res.json({ success: true });
    } catch (error) {
      console.error("Edit reply error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Delete a reply
  app.delete("/api/replies/:replyId", async (req, res) => {
    try {
      const { replyId } = req.params;
      await db.execute(sql`DELETE FROM learnhub.discussion_replies WHERE reply_id = ${replyId}`);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete reply error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


  // Admin Forum Management
  app.post("/api/admin/forums", async (req, res) => {
    try {
      const { title, description, productId, unitId } = req.body;
      if (!title) {
        return res.status(400).json({ error: "Title required" });
      }
      const forum = await storage.createDiscussionForum({
        title,
        description,
        productId: productId || null,
        unitId: unitId || null,
      });
      res.status(201).json(forum);
    } catch (error) {
      console.error("Create forum error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });
}
