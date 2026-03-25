# Service: CMS_ASSESSMENTS

**File:** `server/modules/cms-assessments.ts`
**Identity:** Assessment authoring — quizzes, exams, question banks

## Controllers / Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/cms/assessments` | List assessments |
| GET | `/api/cms/assessments/:id` | Get assessment detail |
| POST | `/api/cms/assessments` | Create assessment |
| PUT | `/api/cms/assessments/:id` | Update assessment |
| DELETE | `/api/cms/assessments/:id` | Delete assessment |
| GET | `/api/cms/assessments/:id/questions` | Get linked questions |
| POST | `/api/cms/assessments/:id/questions` | Add question to assessment |
| DELETE | `/api/cms/assessments/:id/questions/:qId` | Remove question |
| PUT | `/api/cms/assessments/:id/questions/reorder` | Reorder questions |
| GET | `/api/cms/questions` | List all questions |
| POST | `/api/cms/questions` | Create question with options |
| PUT | `/api/cms/questions/:id` | Update question |
| DELETE | `/api/cms/questions/:id` | Delete question |

## Dependencies

- **Tables:** `cms_assessments`, `cms_questions`, `cms_question_options`, `cms_assessment_questions`, `cms_unit_assessments`, `cms_path_assessments`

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
| `fill_blank` | Auto — case-insensitive match against acceptable answers |
| `matching` | Auto — partial credit per correct pair |
| `short_answer` | Manual review (or exact mode) |
