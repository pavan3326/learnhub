# LearnHub — Error Catalog & Troubleshooting Guide

> Operational error patterns, failure modes, and troubleshooting playbooks.

---

## Error Response Format

All API errors follow this standard shape:
```json
{ "error": "Human-readable error message" }
```

Session timeout responses include:
```json
{ "error": "Session expired", "reason": "idle_timeout" | "absolute_timeout" }
```

---

## HTTP Status Code Reference

| Status | Meaning | When Used |
|--------|---------|-----------|
| 400 | Bad Request | Validation failure, missing fields |
| 401 | Unauthorized | Not authenticated, session expired |
| 403 | Forbidden | Account deactivated, insufficient role |
| 404 | Not Found | Resource doesn't exist |
| 429 | Rate Limited | Login: 10/15min, API: 200/min |
| 500 | Server Error | Unhandled exception (generic) |

---

## Error Patterns by Domain

### Authentication Errors

| Error Message | Status | Cause | Fix |
|--------------|:------:|-------|-----|
| "Invalid username or password" | 401 | Wrong credentials | Verify credentials |
| "Your account has been deactivated" | 403 | Admin deactivated user | Admin must reactivate |
| "Session expired" + `reason: "idle_timeout"` | 401 | Inactive > 30 min (configurable) | Re-login |
| "Session expired" + `reason: "absolute_timeout"` | 401 | Session > 12 hours (configurable) | Re-login |
| "Not authenticated" | 401 | No session cookie or x-user-id header | Login required |
| "Too many login attempts" | 429 | >10 login attempts in 15 min | Wait 15 minutes |

### Authorization Errors

| Error Message | Status | Cause | Fix |
|--------------|:------:|-------|-----|
| "Not authorized" / "Insufficient permissions" | 403 | User lacks required system role | Assign role via Admin Console |
| "Access denied" (product-level) | 403 | User not assigned to product in CMS | Assign via CMS Workflow |

### Validation Errors

| Error Message | Status | Domain | Fix |
|--------------|:------:|--------|-----|
| "All fields required" | 400 | User creation | Provide username, password, firstName, lastName |
| "Username already exists" | 400 | User creation | Choose different username |
| "Product key already exists" | 400 | CMS product | Use unique product key |
| "Password must be at least 6 characters" | 400 | Password reset | Use longer password |

---

## Known Failure Points & Mitigations

### 1. Database Pool Exhaustion
- **Symptom**: Requests hang, then 500 errors cascade
- **Config**: Pool max=50, idle timeout=30s, connect timeout=5s (`server/db.ts`)
- **Root Cause**: Long-running queries or connection leaks
- **Troubleshoot**:
  1. Check active connections: `SELECT count(*) FROM pg_stat_activity`
  2. Find slow queries: `SELECT * FROM pg_stat_activity WHERE state = 'active' ORDER BY query_start`
  3. Kill stuck queries: `SELECT pg_terminate_backend(pid)`
- **Prevention**: Pool errors logged but don't trigger graceful degradation — restart if persistent

### 2. XP Points Row Missing
- **Symptom**: `awardXP()` silently skips without awarding points
- **Location**: `server/helpers.ts` ~L154
- **Root Cause**: `user_points` row not created when user first registers
- **Troubleshoot**:
  1. Check: `SELECT * FROM user_points WHERE user_id = ?`
  2. Fix: `INSERT INTO user_points (user_id, total_points, level) VALUES (?, 0, 1)`
- **Prevention**: System silently continues — no user-facing error

### 3. SCORM Archive Processing
- **Symptom**: SCORM upload succeeds but content doesn't render
- **Failure Points**:
  - No file size limit on upload (ZIP could be huge)
  - No timeout on extraction
  - Launch file not found in manifest: throws `"Launch file not found: ${manifest.launchUrl}"`
  - Auto-processes unprocessed assets on GET (could timeout)
- **Troubleshoot**:
  1. Check: `SELECT * FROM scorm_packages WHERE asset_id = ?`
  2. Verify extracted files exist at `SCORM_EXTRACT_PATH/{packageId}/`
  3. Check manifest `launchUrl` matches actual file name
- **Prevention**: Limit SCORM ZIP size at nginx level (`client_max_body_size 200M`)

### 4. Email Delivery Failures
- **Symptom**: Users don't receive notification emails
- **Root Cause**: Email service (SendGrid/Resend) failure, no retry mechanism
- **Queue behavior**: Processes 10 emails every 60 seconds
- **Troubleshoot**:
  1. Check queue: `SELECT * FROM email_notifications WHERE status = 'pending' ORDER BY created_at`
  2. Check failures: `SELECT * FROM email_notifications WHERE status = 'failed'`
  3. Verify env vars: `SENDGRID_API_KEY` or `RESEND_API_KEY`
- **Prevention**: Failed emails marked "failed" with no retry — manual re-queue needed

### 5. Concurrent Session Overflow
- **Symptom**: User has more than 3 active sessions
- **Config**: `session.max_concurrent` in platform_settings (default: 3)
- **Root Cause**: Session cleanup in login handler fails silently
- **Troubleshoot**:
  1. Check: `SELECT * FROM session WHERE sess::jsonb->>'userId' = '?'`
  2. Manual cleanup: Delete excess session rows
- **Prevention**: Cleanup error doesn't block login — silently continues

### 6. Stale Settings Cache
- **Symptom**: Platform setting changes don't take effect immediately
- **Root Cause**: 60-second cache on session timeout settings
- **Troubleshoot**: Wait 60 seconds or restart server
- **Prevention**: Settings refreshed on timer, errors keep old values

### 7. AI Service Rate Limits
- **Symptom**: AI generation (path/badge/cert) fails intermittently
- **Config**: Retry with exponential backoff: 2s, 4s, 8s (max 3 retries)
- **Retried errors**: 429 (rate limit), 500, 503
- **Non-retried**: All other 4xx errors fail immediately
- **Troubleshoot**: Check `OPENAI_API_KEY` env var, verify quota

---

## Security Controls

### Rate Limiting
| Target | Limit | Window |
|--------|------:|--------|
| `/api/auth/login` | 10 | 15 minutes |
| `/api/*` (all routes) | 200 | 1 minute |

### Session Security
| Feature | Value |
|---------|-------|
| Cookie httpOnly | Yes |
| Cookie sameSite | lax |
| Cookie secure | Production only |
| Session rolling | Enabled (cookie resets each request) |
| Session store | PostgreSQL (connect-pg-simple) |
| Idle timeout | 30 min (configurable) |
| Absolute timeout | 12 hrs (configurable) |
| Warning before timeout | 5 min (configurable) |
| Max concurrent sessions | 3 (configurable) |

### Security Headers (Helmet)
- Content Security Policy — restricts scripts/styles
- CORS Embedder Policy — disabled for SCORM iframes
- Frame restriction — same-origin except SCORM content
- Form action — same-origin only

### CORS Configuration
- Default: same-origin only (empty `ALLOWED_ORIGINS` = block cross-origin)
- Configure: `ALLOWED_ORIGINS=domain1.com,domain2.com` as env var

---

## Defensive Patterns

### Input Validation
- Authentication middleware on all non-public routes (`server/index.ts`)
- `requireAuth()` — validates session or x-user-id header
- `requireSystemRole(role)` — role-based access control
- `requireProductAuthorization()` — CMS product-level authorization
- Manual field validation on user creation, password reset

### Null Safety
- Database queries return `T | null` — explicit null checks before use
- Optional chaining for asset lookups: `assetMap.get(id)?.url || null`
- Dashboard queries use `.catch(() => [])` for graceful degradation
- Client-side defensive: `[...(path.products || [])]` prevents iteration errors

### Audit Trail
- `logAudit()` — immutable audit log for compliance
- `logActivity()` — activity events for analytics
- Both are fire-and-forget (errors don't block operations)
- Accessible via Admin Console: `/api/admin/audit-logs`

---

## Environment Variables Reference

| Variable | Required | Purpose |
|----------|:--------:|---------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `SESSION_SECRET` | Yes | Session cookie signing |
| `PORT` | No | Server port (default: 5000) |
| `NODE_ENV` | No | production / development |
| `ALLOWED_ORIGINS` | No | CORS whitelist (comma-separated) |
| `OPENAI_API_KEY` | No | AI features (path/badge generation) |
| `SENDGRID_API_KEY` | No | Email delivery (SendGrid) |
| `RESEND_API_KEY` | No | Email delivery (Resend alternative) |
| `STORAGE_PROVIDER` | No | `local` or `gcs` (default: local) |
| `LOCAL_STORAGE_PATH` | No | File storage path (default: ./storage) |
| `GCS_PROJECT_ID` | No | Google Cloud Storage project |
| `GCS_BUCKET_NAME` | No | GCS bucket for uploads |
| `SCORM_EXTRACT_PATH` | No | SCORM extraction directory |
