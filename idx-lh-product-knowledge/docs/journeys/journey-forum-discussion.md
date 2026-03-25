# Journey J7: Forum Discussion

## Overview
A learner starts a discussion thread in a product forum, other learners reply, upvote helpful answers, and the thread builds community knowledge.

## Steps

### Step 1: Admin Creates Forum
- **Actor:** Admin
- **Screen:** `/admin/forums`
- **API:** `POST /api/admin/forums`
- **Service:** `forums.ts`
- **Tables:** `forums`
- **Result:** Forum created (e.g., "Product X Discussion", "General Help")

### Step 2: Learner Browses Forums
- **Actor:** Learner
- **Screen:** `/learn/forums`
- **API:** `GET /api/forums`
- **Service:** `forums.ts`
- **Tables:** `forums`
- **Result:** List of available forums

### Step 3: Learner Views Forum Threads
- **Actor:** Learner
- **Screen:** `/learn/forums/:forumId`
- **API:** `GET /api/forums/:forumId/threads`
- **Service:** `forums.ts`
- **Tables:** `forum_threads`
- **Result:** Threads listed with title, author, reply count, last activity

### Step 4: Learner Creates Thread
- **Actor:** Learner
- **Screen:** "New Thread" dialog
- **API:** `POST /api/forums/:forumId/threads`
- **Service:** `forums.ts`
- **Tables:** `forum_threads`
- **Result:** New thread with title and body

### Step 5: Other Learners Reply
- **Actor:** Learner(s)
- **Screen:** `/learn/forums/thread/:threadId`
- **API:** `POST /api/threads/:threadId/replies`
- **Service:** `forums.ts`
- **Tables:** `forum_replies`
- **Result:** Reply added to thread

### Step 6: Upvote Helpful Reply
- **Actor:** Learner
- **API:** `POST /api/replies/:replyId/upvote`
- **Service:** `forums.ts`
- **Tables:** `forum_reply_upvotes`
- **Result:** Upvote count incremented

### Step 7: Edit/Delete Reply
- **Actor:** Reply author
- **API:** `PATCH /api/replies/:replyId` or `DELETE /api/replies/:replyId`
- **Service:** `forums.ts`
- **Tables:** `forum_replies`
- **Result:** Reply edited or soft-deleted

## Sequence Diagram

```
Admin       Learner A      Server         Database      Learner B
  │            │              │               │             │
  │ POST forum │              │               │             │
  │ ──────────►│              │               │             │
  │            │              │               │             │
  │            │ POST thread  │               │             │
  │            │ ────────────►│ INSERT thread │             │
  │            │              │ ─────────────►│             │
  │            │              │               │             │
  │            │              │               │  GET threads │
  │            │              │◄─────────────────────────── │
  │            │              │ ─────────────►│             │
  │            │              │ ────────────────────────────►│
  │            │              │               │             │
  │            │              │               │ POST reply   │
  │            │              │◄───────────────────────────│
  │            │              │ ─────────────►│             │
  │            │              │               │             │
  │            │ POST upvote  │               │             │
  │            │ ────────────►│ INSERT upvote │             │
  │            │              │ ─────────────►│             │
```
