# CMS Assessments Schema — 6 Tables

## Tables

| Table | Purpose | Owner Module |
|-------|---------|-------------|
| `cms_assessments` | Quiz/exam/survey definitions | cms-assessments |
| `cms_questions` | Question bank | cms-assessments |
| `cms_question_options` | Answer options per question | cms-assessments |
| `cms_assessment_questions` | Assessment ↔ Question link | cms-assessments |
| `cms_unit_assessments` | Unit ↔ Assessment link | cms-assessments |
| `cms_path_assessments` | Path ↔ Assessment link | cms-assessments |

## Key Columns — `cms_assessments`

| Column | Type | Notes |
|--------|------|-------|
| `id` | serial PK | |
| `tenant_id` | uuid FK | → `cms_tenants.tenant_id` |
| `title` | text | |
| `type` | text | `quiz`, `exam`, `survey` |
| `time_limit_minutes` | integer | nullable |
| `max_attempts` | integer | default 3 |
| `pass_score` | integer | percentage threshold |
| `question_pool_size` | integer | nullable — randomized subset |
| `shuffle_questions` | boolean | default true |
| `status` | text | workflow status |

## Key Columns — `cms_questions`

| Column | Type | Notes |
|--------|------|-------|
| `id` | serial PK | |
| `tenant_id` | uuid FK | |
| `question_text` | text | |
| `question_type` | text | `mcq`, `true_false`, `fill_blank`, `matching` |
| `difficulty` | text | `easy`, `medium`, `hard` |
| `explanation` | text | shown after answer |

## Relationships

```
cms_assessments
  ├── cms_assessment_questions → cms_questions → cms_question_options
  ├── cms_unit_assessments → cms_learning_units
  └── cms_path_assessments → cms_learning_paths
```

## Assessment Flow

1. Author creates assessment, adds questions from bank
2. Question pool size determines random subset per attempt
3. Fisher-Yates shuffle applied when `shuffle_questions = true`
4. Learner attempt stored in `assessment_attempts` (learner-engagement domain)
