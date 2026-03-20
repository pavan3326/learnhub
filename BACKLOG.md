# LearnHub — Backlog

## Security

- [ ] **Set `SESSION_SECRET` environment variable in production**
  The express-session config currently falls back to a hardcoded default secret. Before deploying, set a strong random value on the GCP VM via `.env` or Docker run command:
  ```
  SESSION_SECRET=<random-64-char-string>
  ```

## Content Versioning — Learner Impact

- [ ] **Version-aware completion tracking**
  Currently, when CMS content is updated (unit text, assessment questions, etc.), learners who already completed the old version still show "completed" with no indication that the content changed. For compliance use cases, add:
  - Store `completed_version_no` on `cms_unit_progress` and `assessment_attempts` at the time of completion
  - Compare against the entity's current `versionNo` — flag stale completions
  - Optionally require re-completion when content changes significantly (configurable per-product or per-compliance-category)
  - Surface a "Content updated since your completion" badge on the learner portal

- [ ] **Draft/Live content isolation**
  All CMS edits are currently in-place — editing a published unit changes it immediately for learners without re-publishing. Consider a staging layer where edits are buffered until explicitly published, so learners always see the last-published snapshot rather than work-in-progress edits.

## Completed

- [x] **AI-Powered Learning Path Builder** (commit `f063420`)
  Full Gemini-powered learning path generation with three modes:
  - **Goal-Driven:** Author describes a learning goal, AI selects and sequences units from the published catalog with gap analysis
  - **Auto-Cluster:** One-click analysis groups all published content into 2-5 thematic learning paths with cross-path dependencies
  - **Extend Path:** AI suggests additional units to expand an existing learning path
  - **Auto-Prerequisite Inference:** AI analyzes topic/skill overlaps and difficulty progression to suggest prerequisite relationships across all units, with confidence scoring and selective apply
  - **Badge Generation & Linkage:** Automatic badge creation for learning path completion with `path_complete` rule, integrated into the accept-path workflow
  - CMS paths page: AI Path Builder + Infer Prerequisites buttons
  - CMS path detail page: AI Extend button for existing paths

- [ ] **Notification rule builder for admins**
  Currently, which events trigger notifications is hardcoded in the backend. Build an admin UI to create custom notification rules, templates, and schedules — enabling admins to define triggers, audiences, and delivery channels without code changes.

- [ ] **Mobile app for learners (Android & iOS)**
  Native mobile application for the Learner Portal — course consumption, offline downloads, push notifications, progress tracking, and badge/certificate viewing. Consider React Native or Flutter for cross-platform development.

- [ ] **Integration with Click Analytics tool**
  Connect LearnHub with the Click Analytics platform for unified behavioral tracking — page views, content engagement heatmaps, funnel analysis, drop-off detection, and cross-platform learner journey analytics.

- [ ] **Pre-Quiz & Inline Knowledge Checks**
  Currently only post-content assessments (graded, pass/fail) are supported. Extend the learning unit model with:
  - **Pre-Quiz (before content):** Diagnostic baseline check using `assessmentPosition: "start"`. Optional gating — if score ≥ threshold, learner can skip the unit (adaptive learning). Enables learning-gain analytics (pre vs. post score comparison).
  - **Inline Knowledge Check (during content):** New `knowledge_check` block type in the block-based editor — 1-3 formative questions embedded between content blocks. Instant feedback, not graded toward completion. Optional progression gating (must answer correctly to reveal next block).
  - **AI auto-generation:** During Studio Import, use narration text + slide topics to auto-generate knowledge check questions and interleave them between SCORM chunks.
  - Turns passive video consumption into active learning — especially valuable for BFSI compliance content.

## Learner Dashboard — Phase 2 Insight Widgets

- [ ] **Learning Journey Timeline (Milestone Rail)**
  A chronological timeline plotting the learner's key milestones — enrollments, first unit completions, badges earned, assessments passed, certificates issued. Shows a narrative of "where they've been" with insight callouts like "You earned 3 badges in the last 30 days — your fastest month yet!" Data sources: `activityEvents`, `issuedBadges`, `issuedCertifications`, `assessmentAttempts`, `cmsUnitProgress`.

- [ ] **Skill Competency Radar (Spider Chart)**
  A radar/spider chart showing proficiency levels across skill areas derived from completed content topics and assessment scores. Surfaces strengths and gaps, e.g. "Your strongest area is Compliance. Consider focusing on Communication next." Data sources: `cmsProductTopics`, `assessmentAttempts.percentScore`, `diagnosticResults.skillScores`, `cmsUnitSkills`.

- [ ] **Productivity Insights Card**
  Surface behavioral patterns to help learners optimize — peak learning times (day-of-week + time-of-day analysis), average session duration, percentile ranking vs. peers, total time invested. Example: "Your peak learning time: Tue & Thu, 9-11 AM. Average session: 42 mins (top 20% of learners)." Data sources: `activityEvents.createdAt`, `cmsUnitProgress.timeSpentSecs`, `userPoints`.

- [ ] **Peer Comparison Insights (Anonymized)**
  Contextual comparison without being demotivating — "You're in the top 25% of learners in your team", "You completed Module 2 faster than 70% of peers", "Your assessment average (84%) is above the company average (76%)". Data sources: `userPoints` (ranking), `cmsProductEnrollments` (completion times), `assessmentAttempts` (scores), `userOrgAssignments` (team/BU context).

- [ ] **Configurable logo upload (SVG/PNG)**
  Add logo URL field + MediaPicker upload to Admin Settings → Branding tab. Store as `site_logo_url` platform setting (schema already has the column). Replace hardcoded `GraduationCap` icon in sidebar and landing page with conditional `<img>` tag that falls back to the icon when no logo is uploaded. Support SVG and PNG.

## Assessment — Display Fixes

- [ ] **Matching questions: partial-credit display inconsistency**
  The server grading logic awards partial credit for matching questions (e.g. 3/4 pairs correct → 75% of points), but the results page uses all-or-nothing logic for the correct/incorrect indicator and the "X/N Correct" counter. A matching question with 3/4 correct pairs shows a red X (wrong) even though the learner earned most of the points. The actual score and pass/fail from the server are correct — this is a display-only issue.
  - **Fix `correctCount`** in `assessment-results.tsx` (~line 188): for `matching` type, use partial-match threshold (e.g. count as correct if all pairs match, or show a partial indicator)
  - **Fix `isQuestionCorrect`** in `assessment-results.tsx` (~line 236): return a partial state for matching questions with some correct pairs
  - Consider adding a "Partially Correct" yellow indicator alongside the existing green (correct) and red (wrong) states

## Certificate Template System — Phase D/E/F (Deferred)

Phases A–C are implemented (template registry, gallery picker, config editor, AI refine, server PDF engine, learner download). The following social/verification features are deferred:

- [ ] **Phase D: Public Verification Page + QR Code**
  Build `/verify/:certNumber` public route (no auth required). Displays certificate status (valid/expired/revoked), holder name, title, issue date, and SHA-256 hash match. Generate a QR code on each certificate PDF that links to this verification URL. Use `qrcode` npm package or inline SVG.

- [ ] **Phase E: Revocation UI + Manual Issuance**
  Admin console page to revoke issued certificates with a reason (stored in `revokedAt` + `revokedReason`). Revoked certificates show a "Revoked" badge on the learner portal and fail public verification. Add manual issuance UI for admins to grant certifications to specific learners without rule triggers.

- [ ] **Phase F: LinkedIn Sharing + Email PDF Attachment**
  Add "Share to LinkedIn" button on learner certificate cards — opens LinkedIn's certification share URL with pre-filled fields. Add "Email Certificate" button that sends the PDF as an email attachment via the existing notification/email system. Requires integration with platform email SMTP settings.
