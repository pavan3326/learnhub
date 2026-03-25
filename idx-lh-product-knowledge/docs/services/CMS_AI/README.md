# Service: CMS_AI

## Module
`server/modules/cms-ai.ts`

## Purpose
AI-powered content authoring assistants — learning path generation, badge generation, certificate template refinement, assessment generation, and prerequisite inference. Uses OpenAI GPT-4o-mini via `ai-path-service.ts`.

## Endpoints (11)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/cms/ai/generate-path` | Goal-driven learning path generation |
| POST | `/api/cms/ai/cluster-paths` | Content-first clustering into paths |
| POST | `/api/cms/ai/extend-path` | Smart extension of existing path |
| POST | `/api/cms/ai/infer-prerequisites` | Auto-infer unit prerequisites |
| POST | `/api/cms/ai/apply-prerequisites` | Apply inferred prerequisites to units |
| POST | `/api/cms/ai/generate-path-badge` | Generate badge for a learning path |
| POST | `/api/cms/ai/save-path-badge` | Save AI-generated badge to DB |
| POST | `/api/cms/ai/accept-path` | Accept AI suggestion: create path + units + badge + cert + assessment |
| POST | `/api/cms/ai/refine-certificate-template` | AI-driven certificate template styling |

## Auth
All endpoints require `admin` or `author` role via `requireSystemRole`.

## Dependencies
- `ai-path-service.ts` — OpenAI integration for path/badge/assessment generation
- `ai-badge-service.ts` — Badge design AI
- Tables: `cms_learning_paths`, `cms_learning_path_units`, `cms_badges`, `cms_badge_rules`, `cms_certifications`, `cms_certification_rules`, `cms_assessments`, `cms_questions`, `cms_question_options`, `cms_assessment_questions`, `cms_path_assessments`

## Key Flows
1. **Generate Path** → User provides a goal → AI returns title, units, skills, difficulty
2. **Accept Path** → Creates path + links units + optionally generates badge, cert, assessment in one atomic operation
3. **Refine Certificate** → User gives natural language instruction ("make it more formal") → AI returns updated config knobs
