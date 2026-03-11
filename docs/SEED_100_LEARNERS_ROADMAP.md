# Seed Data Roadmap: 100 Learners — Full Journey Demonstration

> **Purpose**: Create realistic seed data for 100 learners that demonstrates the complete power of the Learner Portal — from onboarding personalization through diverse learning journeys, assessments, badges, and engagement patterns.
>
> **Approach**: Single executable script (`_seed_100_learners.cjs`) that connects to Postgres and inserts all data transactionally. No code changes to the app — pure data seeding.

---

## 1. CURRENT DATABASE INVENTORY

| Entity | Count | Details |
|--------|-------|---------|
| **CMS Products** | 2 | Wealthforce.ai (published), Wealth Management Domain Foundations (in_review) |
| **CMS Modules** | 6 | Equity, Fixed Income, Mutual Fund, Operations Office, Wealth Mgmt Overview, Financial Need Analysis |
| **CMS Learning Units** | 30 | Mix of domain content across all modules (each has video blocks + assessments) |
| **CMS Assessments** | 28 | 8 quizzes (Pillars 1-8) + 20 exams (domain-specific) |
| **CMS Badges** | 28 | Across 5 categories: domain_mastery, operations, regulatory, wealthtech, analytics |
| **CMS Learning Paths** | 0 | **Need to create** |
| **CMS Certifications** | 0 | **Need to create** |
| **Simulations** | 0 | **Need to create** |
| **Existing Users** | 10 | Admin/author accounts |
| **Existing Enrollments** | 1 | Pavan's enrollment |

### Pre-Requisite: Content That Must Exist Before Learner Seeding

Before seeding learners, we need to ensure:
1. **Wealth Management Domain Foundations** is `published` (currently `in_review`)
2. **3-4 Learning Paths** exist (currently 0) — we create these in the seed script
3. **2-3 Certifications** exist (currently 0) — we create these in the seed script
4. **Badge Rules** are linked to the 28 existing badges
5. **Onboarding Questionnaire** remains published (already is: `96409f06-...`)

---

## 2. LEARNER PERSONA DISTRIBUTION (100 Learners)

### 2.1 Role Distribution (mirrors real Wealth Management org)

| Role | Count | Persona Description |
|------|-------|---------------------|
| Financial Advisor | 25 | Client-facing, needs regulatory + product knowledge |
| Wealth Manager | 20 | Portfolio oversight, needs deep domain mastery |
| Operations Staff | 18 | Back-office, needs platform + process knowledge |
| Relationship Manager | 15 | Client acquisition, needs communication + product skills |
| Portfolio Manager | 10 | Investment decision-making, needs analytics + risk skills |
| Team Lead / Manager | 7 | Supervisory, needs broad overview + leadership |
| Compliance Officer | 5 | Regulatory focus, needs compliance + audit knowledge |

### 2.2 Experience Level Distribution

| Level | Count | Behavior Pattern |
|-------|-------|------------------|
| Beginner (0-2 yrs) | 30 | Start from basics, complete onboarding fully, slower progress, more quiz retakes |
| Intermediate (2-5 yrs) | 45 | Skip some basics, faster progress, better assessment scores |
| Advanced (5+ yrs) | 25 | Cherry-pick advanced units, high scores, may skip diagnostics |

### 2.3 Engagement Archetypes (cross-cuts role & experience)

| Archetype | Count | Behavior |
|-----------|-------|----------|
| **Power Learner** | 15 | Completed everything, high scores, daily activity, long streaks, all badges |
| **Steady Performer** | 30 | 60-80% complete, consistent weekly learning, good scores |
| **Deadline-Driven** | 20 | Started late, bursts of activity near due dates, some overdue |
| **Selective Learner** | 15 | Enrolled in specific topics only, skipped irrelevant content |
| **At-Risk / Stalled** | 10 | Started but stalled at 10-30%, no recent activity, needs nudge |
| **New Joiner** | 10 | Just completed onboarding, 1-2 enrollments, barely started |

---

## 3. SCRIPT EXECUTION PHASES

### Phase 0: Prerequisites — Content Setup
> Creates supporting content that must exist before learner data.

```
Tables touched:
  cms_learning_paths          → 4 paths
  cms_learning_path_units     → path-unit mappings
  cms_product_paths           → link paths to products
  cms_certifications          → 3 certifications
  cms_certification_rules     → 3 rules
  cms_badge_rules             → ~28 rules (one per badge)
  cms_products                → update status to 'published' for WMDF
  simulations                 → 2 simulations
  simulation_steps            → ~10 steps
  simulation_hotspots         → ~20 hotspots
  simulation_unit_links       → link to units
```

**Learning Paths to Create:**
1. **Wealth Management Foundations Path** — 8 units (Overview → Fixed Income → Equity → MF basics)
2. **Operations Certification Track** — 9 units (Pillars 1-8 + Batch Processing)
3. **Capital Markets Deep Dive** — 8 units (Equity + Fixed Income advanced)
4. **Regulatory & Compliance Path** — 6 units (Cross-cutting regulatory units)

**Certifications to Create:**
1. **Certified WealthForce Operations Professional** — triggered by completing Operations path
2. **Capital Markets Domain Specialist** — triggered by completing Capital Markets path
3. **Wealth Management Foundations Certificate** — triggered by completing WM Foundations path

**Simulations to Create:**
1. **Client Onboarding Workflow** — 5 steps with hotspots (account opening flow)
2. **Risk Assessment Scenario** — 5 steps (client risk profiling exercise)

---

### Phase 1: User Creation
> Creates 100 learner user accounts with realistic names, emails, and org assignments.

```
Tables touched:
  users                  → 100 rows
  user_system_roles      → 100 rows (role='learner')
  user_org_assignments   → 100 rows (assigned to org/BU/product)
```

**Naming Pattern**: `learner001` through `learner100`
- Emails: `learner001@wealthforce-demo.com` through `learner100@wealthforce-demo.com`
- Names: Realistic full names from a diverse name pool
- Passwords: All `Welcome123!` (bcrypt hashed)
- Department: Mapped from role (Advisory, Operations, Portfolio Mgmt, etc.)
- Job Title: Specific per role + experience level

**Org Assignment**: All assigned to the existing Intellect Design Arena org, distributed across BUs:
- IntelliDesign AI (30 users)
- Global Functions (25 users)
- Capital Markets (25 users)
- WealthForce Product (20 users)

---

### Phase 2: Onboarding Questionnaire Responses
> Every learner completes the "Personalize Your Learning" CMS questionnaire.

```
Tables touched:
  questionnaire_responses    → 100 rows
  learner_profiles           → 100 rows
```

**Per learner, generate answers for the 7 questions:**

| Question | Answer Logic |
|----------|-------------|
| Primary Role | From persona's assigned role (maps to one of 14 options) |
| Experience Level | beginner / intermediate / advanced per distribution |
| Familiarity Sliders | 3 sliders (Capital Markets, Wealth Mgmt, Financial Planning) — scored 1-5 based on experience |
| Learning Goals | 2-4 selected from 6 options, weighted by role |
| Learning Style | Weighted random: beginners → visual, advanced → interactive, ops → reading |
| Weekly Hours | 2-8 hours based on engagement archetype |
| Skill Confidence | 5 sliders (Banking, Tech Tools, Financial Analysis, Client Comm, Regulatory) — scored 10-90 based on experience |

**Learner Profile Fields:**
- `primaryRole` → from questionnaire
- `experienceLevel` → from questionnaire  
- `completedAt` → timestamp within first week of "joining"

---

### Phase 3: Product Enrollments
> Enroll learners in the 2 CMS products with varied statuses.

```
Tables touched:
  cms_product_enrollments    → ~170 rows (most learners in both products)
```

**Enrollment Distribution:**

| Product | Enrolled | Status Breakdown |
|---------|----------|------------------|
| Wealthforce.ai | 90 | 15 completed, 30 in_progress, 20 not_started, 15 overdue, 10 new |
| WM Domain Foundations | 80 | 10 completed, 25 in_progress, 15 not_started, 20 overdue, 10 new |

**Per enrollment, set:**
- `enrolled_at` → 1-90 days ago (staggered)
- `started_at` → 0-7 days after enrollment (null if not_started)
- `due_date` → 30-90 days after enrollment
- `progress` → 0-100 based on status (completed=100, in_progress=20-90, overdue=5-60)
- `score` → null until completed, then 60-98
- `last_accessed_at` → Power Learners: today, Stalled: 30+ days ago
- `assigned_by` → admin user ID (org-mandated) or null (self-enrolled)
- `completed_at` → only for completed enrollments

---

### Phase 4: Unit Progress
> Granular progress per learning unit per learner.

```
Tables touched:
  cms_unit_progress          → ~2,500 rows (avg 15 units × 170 enrollments, weighted)
```

**Logic per engagement archetype:**

| Archetype | Units Started | Units Completed | Time Spent per Unit |
|-----------|---------------|-----------------|---------------------|
| Power Learner | 30/30 | 28-30/30 | 20-45 min |
| Steady Performer | 15-22/30 | 10-18/30 | 15-35 min |
| Deadline-Driven | 8-15/30 | 5-12/30 | 10-25 min |
| Selective Learner | 5-10/30 | 4-8/30 | 20-40 min |
| At-Risk | 2-5/30 | 0-2/30 | 5-15 min |
| New Joiner | 0-3/30 | 0-1/30 | 5-10 min |

**Per unit progress row:**
- `status` → not_started / in_progress / completed
- `progress_percent` → 0-100
- `time_spent_secs` → realistic per content type
- `started_at` / `completed_at` → timestamped realistically
- `last_accessed_at` → recent for active learners

---

### Phase 5: Assessment Attempts
> Quiz and exam attempts with realistic score distributions.

```
Tables touched:
  assessment_attempts        → ~800 rows (varying attempts per learner per assessment)
```

**Score Distribution by Experience:**

| Experience | First Attempt Score | Retake Score | Pass Rate |
|------------|--------------------|--------------| ----------|
| Beginner | 40-65% | 60-85% | 70% on 2nd try |
| Intermediate | 55-80% | 75-95% | 85% on 1st try |
| Advanced | 70-95% | 85-98% | 95% on 1st try |

**Per attempt:**
- `attempt_number` → 1-3 (beginners often need 2 tries)
- `status` → completed / in_progress (1-2 left in_progress for demo)
- `score` / `max_score` / `percent_score` → calculated per formula
- `passed` → true if >= pass threshold (typically 70%)
- `time_spent_secs` → 300-1800 (5-30 min) based on question count
- `started_at` / `submitted_at` → realistic timestamps
- `answers` → JSON with question_id → selected_option_id mappings

---

### Phase 6: Path Progress & Subscriptions
> Learning path enrollment and progress tracking.

```
Tables touched:
  learning_path_subscriptions → ~120 rows
  cms_path_progress           → ~120 rows
```

**Path Enrollment Distribution:**

| Path | Subscribers | Completed | In Progress |
|------|-------------|-----------|-------------|
| Wealth Management Foundations | 40 | 12 | 28 |
| Operations Certification Track | 30 | 8 | 22 |
| Capital Markets Deep Dive | 25 | 5 | 20 |
| Regulatory & Compliance | 25 | 6 | 19 |

---

### Phase 7: Video & Document Progress
> Content-level progress for video and document blocks.

```
Tables touched:
  video_watch_progress       → ~1,500 rows
  video_bookmarks            → ~200 rows
  document_view_progress     → ~800 rows
  document_notes             → ~150 rows
  learner_notes              → ~300 rows
```

**Video Watch Progress:**
- Power Learners: 90-100% watched, playback speed 1.5-2x
- Steady: 70-95% watched, speed 1-1.5x
- At-Risk: 10-40% watched, abandoned
- Bookmarks: 2-5 per Power Learner on key timestamps with notes like "Important formula", "Key regulation mentioned"

**Document Progress:**
- Pages viewed / total pages tracked
- Highlights: 1-3 per document for engaged learners
- Note types: `note`, `highlight`, `bookmark`

---

### Phase 8: Badges Issued
> Award badges based on completed units and assessment results.

```
Tables touched:
  issued_badges              → ~350 rows
```

**Badge Distribution:**
- Power Learners: 15-25 badges each (nearly all 28)
- Steady Performers: 5-12 badges each
- Deadline-Driven: 2-6 badges each
- Selective: 1-4 badges (specific domain)
- At-Risk: 0-1 badges
- New Joiners: 0 badges

**Per badge:**
- `issued_at` → correlates with the unit/assessment completion date
- `trigger_type` → `unit_complete` / `assessment_pass` / `product_complete`
- `trigger_entity_id` → the unit_id or assessment_id that triggered it

---

### Phase 9: Certifications Issued
> Award certifications for path completions.

```
Tables touched:
  issued_certifications      → ~31 rows
```

Only learners who completed an entire path get certified:
- WM Foundations Certificate: 12 learners
- Operations Professional: 8 learners
- Capital Markets Specialist: 5 learners
- Some learners hold multiple certifications (6 overlap)

**Per certification:**
- `certificate_number` → `WF-CERT-2026-XXXX` format
- `issued_at` → when path was completed
- `expires_at` → 2 years from issue
- `trigger_entity_id` → path_id

---

### Phase 10: Gamification — XP, Levels, Streaks
> Populate the points system for leaderboard demonstration.

```
Tables touched:
  user_points                → 100 rows
```

**Points Formula:**
- +10 XP per unit completed
- +25 XP per assessment passed
- +50 XP per product completed
- +75 XP per path completed
- +5 XP per video fully watched
- +3 XP per document completed

**Level** = floor(totalPoints / 100) + 1

**Streak Patterns:**

| Archetype | Current Streak | Longest Streak | Learning Days |
|-----------|---------------|----------------|---------------|
| Power Learner | 15-45 days | 30-60 days | 60+ |
| Steady | 3-15 days | 15-30 days | 30-50 |
| Deadline-Driven | 0-3 days | 5-10 days | 15-25 |
| At-Risk | 0 days | 3-7 days | 5-15 |
| New Joiner | 1-5 days | 1-5 days | 2-5 |

**Target Leaderboard Top 5:**
1. ~2,800 XP (Level 29) — Power Learner, Advanced WM
2. ~2,400 XP (Level 25) — Power Learner, Intermediate PM
3. ~2,100 XP (Level 22) — Power Learner, Advanced Ops
4. ~1,900 XP (Level 20) — Power Learner, Intermediate FA
5. ~1,700 XP (Level 18) — Steady Performer, Advanced RM

---

### Phase 11: Activity Events (Heatmap Data)
> Populate the activity heatmap with 90 days of learning events.

```
Tables touched:
  activity_events            → ~8,000 rows
```

**Event Types to Seed:**
- `login` — 1 per learning day per learner
- `view_unit` — per unit accessed
- `complete_unit` — per unit completed
- `start_assessment` / `complete_assessment` — per attempt
- `earn_badge` — per badge issuance
- `enroll_product` — per enrollment
- `view_catalog` — occasional browsing events

**Heatmap Density:**
- Power Learners: activity on 90%+ of days (dark green)
- Steady: 50-70% of days (medium green)
- Deadline-Driven: clustered bursts (sparse then dense)
- At-Risk: only first 10-15 days, then nothing
- New Joiners: last 3-7 days only

---

### Phase 12: Notifications
> Realistic notifications across all types.

```
Tables touched:
  notifications              → ~1,200 rows (avg 12 per learner)
```

**Notification Mix per Learner:**

| Type | Template | Count |
|------|----------|-------|
| `enrollment` | "You've been enrolled in {product}" | 1-2 |
| `completion` | "Congratulations! You completed {unit}" | 2-10 |
| `achievement` | "You earned the {badge} badge!" | 0-15 |
| `deadline` | "Your {product} course is due in {n} days" | 1-3 |
| `reminder` | "Continue your learning streak!" | 1-2 |
| `announcement` | "New certification track available" | 1 (all learners) |

**Read status:**
- Power Learners: 90% read
- Steady: 60% read
- At-Risk: 20% read
- New Joiners: 50% read

---

### Phase 13: Feedback & Reviews
> Post-unit feedback, course reviews, NPS scores.

```
Tables touched:
  unit_feedback              → ~400 rows
  course_completion_surveys  → ~25 rows
  course_reviews             → ~40 rows
  platform_nps               → ~60 rows
  instructor_feedback        → ~20 rows
```

**Unit Feedback (sentiment distribution):**
- Power Learners: 80% positive, 15% neutral, 5% negative
- Steady: 60% positive, 30% neutral, 10% negative 
- At-Risk: 30% positive, 30% neutral, 40% negative

**NPS Scores:**
- Promoters (9-10): 40%
- Passives (7-8): 35%
- Detractors (0-6): 25%

**Course Reviews:**
- Only from learners who completed ≥50% of a product
- Ratings: 3.5-5.0 stars (weighted by experience)
- Review text: Short realistic comments like "Excellent coverage of fixed income markets", "Could use more interactive exercises"

---

### Phase 14: Wishlist & Calendar
> Personal organization features.

```
Tables touched:
  user_wishlists             → ~80 rows
  learning_calendar_events   → ~150 rows
```

**Wishlist:**
- Non-enrolled learners wishlist the other product (30 users)
- Some wishlist specific paths (50 entries)

**Calendar Events:**
- Auto-generated: due date reminders (from enrollments)
- Custom: "Study Equity chapter", "Review assessment", "Complete path by Friday"
- 1-3 events per active learner

---

### Phase 15: Diagnostic Pre-test Results
> Pre-assessment data for learners who took the diagnostic.

```
Tables touched:
  diagnostic_results         → ~40 rows
```

- 40 learners took a diagnostic before starting a product
- Results map to unit proficiency levels
- Some accepted the recommended plan, some didn't
- Beginners: lower scores → more units recommended
- Advanced: higher scores → fewer units, some exemptions

---

### Phase 16: Simulation Attempts
> Interactive scenario completion data.

```
Tables touched:
  simulation_attempts        → ~50 rows
  simulation_step_results    → ~250 rows
```

- 50 learners attempted at least one simulation
- Power Learners completed both with high scores
- Some attempts are in_progress (mid-simulation)
- Step-level results show correct/incorrect per hotspot

---

## 4. SCRIPT ARCHITECTURE

```
_seed_100_learners.cjs
│
├── config/
│   ├── PERSONAS[]          — 100 persona definitions (role, experience, archetype, name)
│   ├── PRODUCTS[]          — product IDs from DB
│   ├── UNITS[]             — unit IDs from DB
│   ├── ASSESSMENTS[]       — assessment IDs from DB
│   ├── BADGES[]            — badge IDs from DB
│   └── REVIEW_TEMPLATES[]  — realistic review text templates
│
├── Phase 0: setupPrerequisites()
│   ├── createLearningPaths()
│   ├── createCertifications()
│   ├── createBadgeRules()
│   ├── createSimulations()
│   └── publishProducts()
│
├── Phase 1: createUsers(personas)                    → users, user_system_roles, user_org_assignments
├── Phase 2: seedOnboarding(personas)                 → questionnaire_responses, learner_profiles
├── Phase 3: seedEnrollments(personas)                → cms_product_enrollments
├── Phase 4: seedUnitProgress(personas)               → cms_unit_progress
├── Phase 5: seedAssessmentAttempts(personas)          → assessment_attempts
├── Phase 6: seedPathProgress(personas)               → learning_path_subscriptions, cms_path_progress
├── Phase 7: seedContentProgress(personas)            → video_watch_progress, video_bookmarks, document_*, learner_notes
├── Phase 8: seedBadges(personas)                      → issued_badges
├── Phase 9: seedCertifications(personas)              → issued_certifications
├── Phase 10: seedGamePoints(personas)                 → user_points
├── Phase 11: seedActivityEvents(personas)             → activity_events
├── Phase 12: seedNotifications(personas)              → notifications
├── Phase 13: seedFeedback(personas)                   → unit_feedback, course_reviews, platform_nps, ...
├── Phase 14: seedWishlistCalendar(personas)           → user_wishlists, learning_calendar_events
├── Phase 15: seedDiagnostics(personas)                → diagnostic_results
├── Phase 16: seedSimulationAttempts(personas)         → simulation_attempts, simulation_step_results
│
└── main()
    ├── connect to DB
    ├── BEGIN TRANSACTION
    ├── run all phases sequentially
    ├── COMMIT
    └── print summary stats
```

---

## 5. DATA VOLUME SUMMARY

| Table | Rows | Notes |
|-------|------|-------|
| users | +100 | learner001-learner100 |
| user_system_roles | +100 | All role='learner' |
| user_org_assignments | +100 | Distributed across 4 BUs |
| questionnaire_responses | +100 | Full onboarding data |
| learner_profiles | +100 | With completedAt |
| cms_product_enrollments | ~170 | Across 2 products |
| cms_unit_progress | ~2,500 | Granular unit tracking |
| assessment_attempts | ~800 | With answers JSON |
| learning_path_subscriptions | ~120 | 4 paths |
| cms_path_progress | ~120 | Path-level progress |
| video_watch_progress | ~1,500 | Per video block |
| video_bookmarks | ~200 | Timestamped notes |
| document_view_progress | ~800 | Per doc block |
| document_notes | ~150 | Highlights + notes |
| learner_notes | ~300 | General notes |
| issued_badges | ~350 | 28 badge types |
| issued_certifications | ~31 | 3 cert types |
| user_points | +100 | XP, levels, streaks |
| activity_events | ~8,000 | 90-day heatmap |
| notifications | ~1,200 | All notification types |
| unit_feedback | ~400 | Sentiment data |
| course_completion_surveys | ~25 | Detailed surveys |
| course_reviews | ~40 | Ratings + text |
| platform_nps | ~60 | NPS scores |
| user_wishlists | ~80 | Saved items |
| learning_calendar_events | ~150 | Due dates + custom |
| diagnostic_results | ~40 | Pre-test results |
| simulation_attempts | ~50 | Scenario completions |
| simulation_step_results | ~250 | Step-level detail |
| **TOTAL** | **~16,900 rows** | Across 29 tables |

---

## 6. DEMONSTRATION SCENARIOS ENABLED

Once seeded, the following demo flows become possible:

### Dashboard Showcase
- **Leaderboard** with top 5 learners ranked by XP
- **Activity Heatmap** showing 90 days of diverse learning patterns
- **Streak counters** — active streaks from 1 to 45 days
- **"What's Next"** recommendations based on progress gaps
- **Weekly Goals** visualization (hours committed vs actual)

### Learner Journey Demos
1. **New Joiner Flow**: Login → See onboarding questionnaire → Enroll → Start first unit
2. **Active Learner Flow**: Continue learning → Watch video → Take quiz → Earn badge
3. **Path Completion**: Learner with path at 95% → Complete final unit → Earn certification
4. **Overdue Recovery**: Learner behind on deadline → Notification nudge → Resume
5. **Assessment Retry**: Learner who failed → Review results → Retake with better score

### Admin Analytics Demos
- **Enrollment funnel**: 170 enrollments showing status distribution
- **Completion rates**: by product, by department, by experience level
- **Assessment performance**: score distributions, pass rates, retry patterns
- **Badge leaderboard**: who's earning what, category distribution
- **At-risk learners**: 10 stalled learners needing intervention
- **NPS dashboard**: promoter/passive/detractor split

### Content Effectiveness Demos
- **Unit feedback sentiment**: which units get positive vs negative feedback
- **Video engagement**: completion rates, average watch %, speed preferences
- **Assessment difficulty**: which exams have lowest first-attempt pass rates
- **Path completion rates**: which paths see highest drop-off

---

## 7. EXECUTION CHECKLIST

- [ ] Review and finalize persona definitions (names, roles, archetypes)
- [ ] Verify all 30 unit IDs and 28 assessment IDs from production DB
- [ ] Verify all 28 badge IDs and their trigger conditions
- [ ] Finalize learning path compositions (which units go in which path)
- [ ] Finalize certification definitions and rules
- [ ] Write `_seed_100_learners.cjs` implementing all 17 phases
- [ ] Test in a staging environment first (or local DB copy)
- [ ] Run against production with transaction safety
- [ ] Verify via Admin Console dashboards
- [ ] Verify via CMS Console analytics
- [ ] Smoke-test 3-4 learner accounts in the Learner Portal

---

## 8. ROLLBACK STRATEGY

The script should tag all seeded data for easy cleanup:

```sql
-- All seeded users have emails matching @wealthforce-demo.com
-- To rollback:
DELETE FROM learnhub.users WHERE email LIKE '%@wealthforce-demo.com';
-- CASCADE deletes will clean up all related data automatically
-- (foreign keys with ON DELETE CASCADE)
```

For tables without CASCADE, the cleanup script reverses in reverse phase order.

---

## 9. TIME ESTIMATES

| Phase | Complexity | Rows |
|-------|-----------|------|
| Phase 0: Prerequisites | Medium | ~50 |
| Phase 1-2: Users + Onboarding | Low | 400 |
| Phase 3-4: Enrollments + Unit Progress | High | 2,700 |
| Phase 5: Assessment Attempts | High | 800 |
| Phase 6-7: Paths + Content Progress | Medium | 2,770 |
| Phase 8-9: Badges + Certs | Low | 380 |
| Phase 10-11: Points + Activity | Medium | 8,100 |
| Phase 12-16: Notifications + Feedback + Rest | Medium | 2,200 |

Script development: structured as 17 modular functions, each independently testable.
