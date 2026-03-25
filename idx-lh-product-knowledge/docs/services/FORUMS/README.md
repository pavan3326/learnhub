# Service: FORUMS

## Module
`server/modules/forums.ts`

## Purpose
Discussion forums — forum boards, threaded discussions, replies, and upvoting. Forums can be linked to products/cohorts for contextual discussion.

## Endpoints (11)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/forums` | List all forums |
| GET | `/api/forums/:forumId` | Get forum detail |
| GET | `/api/forums/:forumId/threads` | List threads in forum |
| POST | `/api/forums/:forumId/threads` | Create new thread |
| GET | `/api/threads/:threadId` | Get thread detail |
| GET | `/api/threads/:threadId/replies` | List replies in thread |
| POST | `/api/threads/:threadId/replies` | Post a reply |
| POST | `/api/replies/:replyId/upvote` | Upvote a reply |
| PATCH | `/api/replies/:replyId` | Edit a reply |
| DELETE | `/api/replies/:replyId` | Delete a reply |
| POST | `/api/admin/forums` | Create a forum (admin) |

## Auth
Authenticated users can read/post. Admin can create forums.

## Dependencies
- Tables: `forums`, `forum_threads`, `forum_replies`, `forum_reply_upvotes`

## Key Concepts
- Forums are top-level containers (e.g., "General Discussion", "Product Help")
- Threads are started by any authenticated user
- Replies support editing, deletion, and upvoting
- Reply authors and admins can delete replies
