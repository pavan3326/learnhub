# LearnHub — Journey Registry

## Journey Index

| # | Journey | Consoles | Key Services | Documented |
|---|---------|----------|-------------|-----------|
| J1 | Learner Enrollment & First Login | Admin, Learner | auth, admin, learner-core, questionnaires | [journey-learner-enrollment.md](journey-learner-enrollment.md) |
| J2 | Content Authoring & Publishing | CMS | cms-content, cms-assessments, cms-credentials, cms-workflow | [journey-content-authoring.md](journey-content-authoring.md) |
| J3 | Assessment Lifecycle | Learner, Instructor | cms-assessments, learner-progress, instructor | [journey-assessment-lifecycle.md](journey-assessment-lifecycle.md) |
| J4 | Credential Issuance | CMS, Learner | cms-credentials, learner-progress, notifications | [journey-credential-issuance.md](journey-credential-issuance.md) |
| J5 | SCORM Playback | CMS, Learner | scorm, cms-media, cms-content, learner-core | [journey-scorm-playback.md](journey-scorm-playback.md) |
| J6 | Simulation Creation | CMS, Learner | simulations, cms-content, tts-service | [journey-simulation-creation.md](journey-simulation-creation.md) |
| J7 | Forum Discussion | Admin, Learner | forums | [journey-forum-discussion.md](journey-forum-discussion.md) |
| J8 | Instructor Review & Grading | Instructor | instructor, learner-progress, notifications | [journey-instructor-review.md](journey-instructor-review.md) |
| J9 | Admin Reporting & Analytics | Admin | admin, feedback, cms-workflow, notifications | [journey-admin-reporting.md](journey-admin-reporting.md) |
| J10 | Learning Path Enrollment | CMS, Learner | cms-paths, learner-engagement, learner-progress | [journey-learning-path.md](journey-learning-path.md) |

## Console Coverage Matrix

| Console | Journeys |
|---------|----------|
| **Learner Portal** | J1, J3, J4, J5, J6, J7, J10 |
| **CMS Console** | J2, J4, J5, J6, J10 |
| **Admin Console** | J1, J7, J9 |
| **Instructor Console** | J3, J8 |

## Service Coverage Matrix

| Service Module | J1 | J2 | J3 | J4 | J5 | J6 | J7 | J8 | J9 | J10 |
|---------------|----|----|----|----|----|----|----|----|----|----|
| auth | ✅ | | | | | | | | | |
| admin | ✅ | | | | | | | | ✅ | |
| cms-content | | ✅ | | | ✅ | ✅ | | | | |
| cms-assessments | | ✅ | ✅ | | | | | | | |
| cms-credentials | | ✅ | | ✅ | | | | | | |
| cms-media | | | | | ✅ | | | | | |
| cms-paths | | | | | | | | | | ✅ |
| cms-workflow | | ✅ | | | | | | | ✅ | |
| cms-ai | | | | | | | | | | |
| learner-core | ✅ | | | | ✅ | | | | | |
| learner-progress | | | ✅ | ✅ | | | | ✅ | | ✅ |
| learner-engagement | | | | | | | | | | ✅ |
| instructor | | | ✅ | | | | | ✅ | | |
| scorm | | | | | ✅ | | | | | |
| simulations | | | | | | ✅ | | | | |
| notifications | ✅ | | | ✅ | | | | ✅ | ✅ | |
| questionnaires | ✅ | | | | | | | | | |
| feedback | | | | | | | | | ✅ | |
| forums | | | | | | | ✅ | | | |
| studio | | | | | | | | | | |
