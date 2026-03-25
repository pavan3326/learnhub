# Service: QUESTIONNAIRES

## Module
`server/modules/questionnaires.ts`

## Purpose
Dynamic questionnaires — onboarding surveys, enrollment pre-assessments, and general purpose form builder. Supports multiple question types and conditional logic.

## Endpoints (9)

### CMS Management
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/cms/questionnaires` | List all questionnaires |
| GET | `/api/cms/questionnaires/:id` | Get questionnaire with questions |
| POST | `/api/cms/questionnaires` | Create questionnaire |
| PATCH | `/api/cms/questionnaires/:id` | Update questionnaire metadata |
| DELETE | `/api/cms/questionnaires/:id` | Delete questionnaire |
| PUT | `/api/cms/questionnaires/:id/structure` | Update full question structure (bulk replace) |

### Learner-Facing
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/questionnaire/onboarding` | Get active onboarding questionnaire for current user |
| GET | `/api/questionnaire/enrollment/:productId` | Get enrollment questionnaire for product |
| POST | `/api/questionnaire/:id/respond` | Submit questionnaire response |

## Auth
CMS endpoints require author/admin role. Learner endpoints require authenticated session.

## Dependencies
- Tables: `cms_questionnaires`, `questionnaire_responses`

## Key Concepts
- Questionnaire types: `onboarding`, `enrollment`, `general`
- Structure stored as JSON: array of questions with type, options, validation rules
- Onboarding questionnaire shown post-first-login
- Enrollment questionnaire shown before product access (gating)
- Responses stored per-user per-questionnaire
