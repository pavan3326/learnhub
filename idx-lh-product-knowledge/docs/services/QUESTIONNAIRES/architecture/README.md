# QUESTIONNAIRES — Architecture

## Module Identity
- **File:** `server/modules/questionnaires.ts`
- **Role:** Dynamic questionnaires — onboarding surveys, enrollment pre-assessments, form builder

## Database Tables
`cms_questionnaires`, `questionnaire_responses`

## Key Concepts
- Questionnaire types: `onboarding`, `enrollment`, `general`
- Structure stored as JSON: array of questions with type, options, validation rules
- Onboarding questionnaire shown post-first-login
- Enrollment questionnaire shown before product access (gating)
- Responses stored per-user per-questionnaire
