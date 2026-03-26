# CMS_AI — Architecture

## Module Identity

- **File:** `server/modules/cms-ai.ts`
- **Role:** AI-powered content authoring assistants — learning path generation, badge generation, certificate template refinement, assessment generation, prerequisite inference

## Dependencies

| Dependency | Purpose |
|-----------|---------|
| `ai-path-service.ts` | OpenAI integration for path/badge/assessment generation |
| `ai-badge-service.ts` | Badge design AI |
| OpenAI GPT-4o-mini | LLM provider |

## Database Tables

| Table | Usage |
|-------|-------|
| `cms_learning_paths` | AI-generated paths |
| `cms_learning_path_units` | Path-unit linkage |
| `cms_badges` | AI-generated badges |
| `cms_badge_rules` | Auto-created badge rules |
| `cms_certifications` | AI-created certifications |
| `cms_certification_rules` | Auto-created cert rules |
| `cms_assessments` | AI-generated assessments |
| `cms_questions` | AI-generated questions |
| `cms_question_options` | AI-generated options |
| `cms_assessment_questions` | Assessment-question links |
| `cms_path_assessments` | Path-assessment links |

## Key Flows

1. **Generate Path** → User provides a goal → AI returns title, units, skills, difficulty
2. **Accept Path** → Creates path + links units + optionally generates badge, cert, assessment in one atomic operation
3. **Refine Certificate** → User gives natural language instruction → AI returns updated config knobs
