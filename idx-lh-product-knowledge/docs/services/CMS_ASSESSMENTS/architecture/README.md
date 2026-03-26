# CMS_ASSESSMENTS — Architecture

## Module Identity

- **File:** `server/modules/cms-assessments.ts`
- **Role:** Assessment authoring — quizzes, exams, question banks

## Database Tables

`cms_assessments`, `cms_questions`, `cms_question_options`, `cms_assessment_questions`, `cms_unit_assessments`, `cms_path_assessments`

## Assessment Configuration

| Field | Purpose |
|-------|---------|
| `assessmentType` | quiz, exam, practice, survey |
| `timeLimitMins` | Time limit per attempt |
| `maxAttempts` | Maximum allowed attempts |
| `passScorePercent` | Minimum % to pass |
| `questionPoolSize` | Random subset size per attempt (null = all) |
| `shuffleQuestions` | Randomize question order |
| `shuffleOptions` | Randomize option order |
| `showResultsMode` | after_submit, after_all_attempts, never, immediately |

## Question Types

| Type | Grading |
|------|---------|
| `single_choice` | Auto — match selected option |
| `multi_choice` | Auto — exact set match |
| `true_false` | Auto — match option |
| `fill_blank` | Auto — case-insensitive match |
| `matching` | Auto — partial credit per correct pair |
| `short_answer` | Manual review (or exact mode) |
