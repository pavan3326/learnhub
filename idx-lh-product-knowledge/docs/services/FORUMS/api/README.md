# FORUMS — API Reference

> **Module:** `server/modules/forums.ts` | **Endpoints:** 11

## Endpoints

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| GET | `/api/forums` | List forums | No |
| GET | `/api/forums/:forumId` | Forum detail | No |
| GET | `/api/forums/:forumId/threads` | Forum threads | No |
| POST | `/api/forums/:forumId/threads` | Create thread | No |
| GET | `/api/threads/:threadId` | Thread detail | No |
| GET | `/api/threads/:threadId/replies` | Thread replies | No |
| POST | `/api/threads/:threadId/replies` | Add reply | No |
| POST | `/api/replies/:replyId/upvote` | Upvote reply | Yes |
| PATCH | `/api/replies/:replyId` | Edit reply | Yes |
| DELETE | `/api/replies/:replyId` | Delete reply | Yes |
| POST | `/api/admin/forums` | Create forum (admin) | No |
