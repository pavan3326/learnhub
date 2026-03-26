# FORUMS — Architecture

## Module Identity
- **File:** `server/modules/forums.ts`
- **Role:** Discussion forums — forum boards, threaded discussions, replies, upvoting

## Database Tables
`forums`, `forum_threads`, `forum_replies`, `forum_reply_upvotes`

## Key Concepts
- Forums are top-level containers (e.g., "General Discussion", "Product Help")
- Threads are started by any authenticated user
- Replies support editing, deletion, and upvoting
- Reply authors and admins can delete replies
- Forums can be linked to products/cohorts for contextual discussion
