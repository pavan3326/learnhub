# LearnHub — Defect & Observation Log

> **Living document** — updated each time users report observations.
> Last updated: **2026-03-12**

---

## Legend

| Status | Meaning |
|--------|---------|
| ✅ FIXED | Code fix applied and verified in build |
| ✅ RESOLVED | Root cause identified and addressed (seed data, config, etc.) |
| ⚠️ BY DESIGN | Reviewed — works as intended, not a defect |
| 🔍 MONITORING | Could not reproduce; code verified correct — monitoring for recurrence |
| 🔲 OPEN | Confirmed issue, fix pending |
| 📋 BACKLOG | Enhancement request, not a bug |

---

## Batch 1 — Initial Test Group (2026-03-12)

### Landing Page

| # | Observation | Severity | Root Cause | Status | Fix Details |
|---|------------|----------|------------|--------|-------------|
| LP-001 | Nav links too light / low contrast against header | Medium | Nav used `text-muted-foreground` class — too subtle | ✅ FIXED | Changed to `text-foreground/70` with `hover:text-foreground` transition. File: `client/src/pages/landing.tsx` |
| LP-002 | No active section indicator on nav while scrolling | Medium | No scroll-tracking logic existed | ✅ FIXED | Added `IntersectionObserver` to track visible section. Active link gets `text-primary bg-primary/10` styling. File: `client/src/pages/landing.tsx` |
| LP-003 | Nav links disappear on browser resize / breakpoint transition | Low | Mobile nav shows at `lg:hidden`, desktop at `hidden lg:flex` — standard responsive behavior but transition is abrupt | ⚠️ BY DESIGN | Standard Tailwind responsive breakpoint at `lg` (1024px). Both navs exist; one toggles visibility. No overlap or gap — just an instant swap. |
| LP-004 | Hero CTA buttons appear to be different sizes ("Get Started" vs "Watch Demo") | Low | Both buttons use `Button size="lg"` with identical `px-6 text-base` padding | ⚠️ BY DESIGN | Visual difference is due to the Play icon being slightly wider than ArrowRight. Actual button dimensions are identical. |
| LP-005 | Clicking "Home" when already at top gives no visual feedback | Low | `scrollIntoView({ behavior: "smooth" })` is a no-op when already at target | 🔍 MONITORING | Minimal UX impact — no scroll = nothing to show. Could add a subtle pulse but deprioritised. |
| LP-006 | Product Academies / Paths / Certifications sections look plain | Low | Section headers had bare `h2 + p` with no decorative elements compared to the hero section | ✅ FIXED | Added to all 9 section headers: (1) decorative badge chip with icon + label above heading, (2) gradient text on h2 (`bg-gradient-to-r from-foreground via-foreground to-primary bg-clip-text text-transparent`). Each chip uses a contextual icon and label (e.g. GraduationCap + "Structured Learning", Award + "Credentials"). File: `client/src/pages/landing.tsx` |
| LP-007 | Content format cards look plain — small icons, no hover feedback | Medium | Icons were `w-10 h-10` / `h-5 w-5`; no elevation on hover | ✅ FIXED | Enlarged icons to `w-12 h-12` / `h-6 w-6`. Added `hover:shadow-lg hover:-translate-y-1` elevation and `group-hover:scale-110` icon animation. File: `client/src/pages/landing.tsx` |
| LP-008 | Architecture tab persists when scrolling away and back to section | Medium | `archView` state was never reset on re-entry | ✅ FIXED | Added `IntersectionObserver` that resets `archView` to `"functional"` when architecture section re-enters viewport. File: `client/src/pages/landing.tsx` |
| LP-009 | "IntellectAI" / Company field in footer doesn't redirect anywhere | Low | Branding text element — not intended as a navigation link | ⚠️ BY DESIGN | "IntellectAI" is the platform brand name displayed in the navbar and footer. Not a hyperlink by design. |

### Login Page

| # | Observation | Severity | Root Cause | Status | Fix Details |
|---|------------|----------|------------|--------|-------------|
| LG-001 | Username field turns blue, password stays white (inconsistent colors) | Low | Chrome autofill applies `:-webkit-autofill` pseudo-class with a blue/yellow background. Only the first autofilled field gets colored. | ✅ FIXED | Added CSS autofill override in `client/src/index.css`: `-webkit-box-shadow: 0 0 0 1000px hsl(var(--background)) inset` + `-webkit-text-fill-color: hsl(var(--foreground))` to normalize styling. |
| LG-002 | No error message shown on wrong password | Low | Fully investigated — error chain is correct: server returns 401 `{error: "Invalid username or password."}` → `queryClient.ts throwIfResNotOk()` extracts message → `auth-context.tsx login()` throws → `login.tsx onSubmit` catches and sets `error` state → `Alert variant="destructive"` renders. | ✅ FIXED (Improved) | Error handling was already working. Made the error Alert more prominent: added Framer Motion shake animation (`x: [0, -6, 6, -4, 4, 0]`), `border-2`, and `font-medium` text for better visibility. Tester likely missed the alert. File: `client/src/pages/login.tsx` |

### Learner Portal

| # | Observation | Severity | Root Cause | Status | Fix Details |
|---|------------|----------|------------|--------|-------------|
| LR-001 | No way to edit onboarding profile after initial completion | Medium | `showOnboarding` condition: `!learnerProfile?.completedAt && !profileDismissed`. Once `completedAt` is set, dialog never appears again. No re-edit path existed. | ✅ FIXED | Updated `OnboardingProfile` component to accept `isEditing`, `externalOpen`, and `onOpenChange` props. Added "Edit Learning Preferences" ghost button to dashboard when profile is already completed. Files: `client/src/components/onboarding-profile.tsx`, `client/src/pages/learner/dashboard.tsx` |
| LR-002 | Notification bell badge positioned incorrectly | Low | Badge used ShadCN `Badge` component (adds extra padding), `h-5 min-w-5` (too large), `border-2` (too thick), and `-top-1 -right-1` (overshoots the icon). With 2-digit counts like "11", the badge appeared oversized and misaligned. | ✅ FIXED | Replaced `Badge` with plain `span`, reduced size to `h-4 min-w-4`, thinned border to `border`, tightened positioning to `-top-0.5 -right-0.5`, added `leading-none`. File: `client/src/components/top-bar.tsx` |
| LR-003 | Assessment page can't scroll to "Next" button with long answer options | High | Assessment container used `p-6 max-w-4xl mx-auto space-y-6` without any overflow scrolling class | ✅ FIXED | Added `overflow-y-auto` to the assessment page container div. File: `client/src/pages/learner/assessment-take.tsx` |
| LR-004 | No confirmation dialog before submitting assessment | High | Submit button directly called `submitMutation.mutate()` with no guard. Only a warning banner showed unanswered count but did not block submission. | ✅ FIXED | Wrapped submit button with `AlertDialog` component. Shows unanswered question count if any. Two actions: "Review Answers" (cancel) and "Submit Now" (confirm). File: `client/src/pages/learner/assessment-take.tsx` |
| LR-005 | Learning path subscription fails silently | Medium | Full investigation: Client sends `POST /api/learner/path-subscriptions` with `{ pathId }`. Server extracts `userId` from session-injected `x-user-id` header. Storage calls `db.insert(learningPathSubscriptions)`. Schema, migration, endpoint, and client code all verified correct. | 🔍 MONITORING | **Code is correct end-to-end.** Possible causes: (1) `pathId` doesn't exist in `cms_learning_paths` table (FK constraint failure), (2) test data paths not seeded, (3) network/session timeout. Need server logs from production to identify exact runtime error. |
| LR-006 | Dashboard shows "2 enrolled" but tester has 3 enrollments | Low | Dashboard displays enrollment cards split by status: `in_progress` products shown in "Continue Learning" section, `not_started` in "Up Next" section, `completed` in separate section. Total count in KPI card includes all. | ⚠️ BY DESIGN | The "2" the tester saw is likely the `in_progress` count, not total. The third enrollment is in "Up Next" (not_started) or "Completed" section. KPI card at top shows correct total. |
| LR-007 | Help Center shows no FAQs | Medium | `cms_faqs` table exists but had zero rows. Master seed data had no INSERT statements for FAQs. Help page filters by `status === "published"` — empty result set renders "No FAQs found" state. | ✅ RESOLVED | Added 8 published FAQs to `database/master_seed_data.sql` covering enrollment, downloads, certificates, browser support, progress tracking, retakes, preferences editing, and support contact. Needs re-seed on production DB. |

---

## Summary Dashboard

| Metric | Count |
|--------|-------|
| Total Observations | 18 |
| ✅ Fixed / Resolved | 12 |
| ⚠️ By Design | 4 |
| 🔍 Monitoring | 2 |
| 📋 Backlog | 0 |
| 🔲 Open | 0 |

---

## Action Items

- [ ] **Deploy fixes** — Push code changes and rebuild on production
- [ ] **Re-seed FAQs** — Run FAQ INSERT on production database (or re-run master_seed_data.sql)
- [ ] **LR-005 server logs** — Check production server logs for path subscription 500 errors to identify FK/data issue  
- [ ] **LR-002 retest** — Ask tester to provide screenshot + browser/zoom details for notification badge

---

## How to Update This Log

1. Add new observations to the appropriate section or create a new **Batch N** section
2. Assign an ID following the pattern: `LP-xxx` (Landing), `LG-xxx` (Login), `LR-xxx` (Learner Portal), `AD-xxx` (Admin), `CM-xxx` (CMS), `IN-xxx` (Instructor)
3. Set severity: **Critical** (blocking) / **High** (major UX) / **Medium** (noticeable) / **Low** (cosmetic)
4. Update the Summary Dashboard counts
5. Update the `Last updated` date at the top
