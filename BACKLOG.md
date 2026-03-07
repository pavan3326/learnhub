# LearnHub — Backlog

## Security

- [ ] **Set `SESSION_SECRET` environment variable in production**
  The express-session config currently falls back to a hardcoded default secret. Before deploying, set a strong random value on the GCP VM via `.env` or Docker run command:
  ```
  SESSION_SECRET=<random-64-char-string>
  ```

## Content Versioning — Learner Impact

- [ ] **Version-aware completion tracking**
  Currently, when CMS content is updated (unit text, assessment questions, etc.), learners who already completed the old version still show "completed" with no indication that the content changed. For compliance use cases, add:
  - Store `completed_version_no` on `cms_unit_progress` and `assessment_attempts` at the time of completion
  - Compare against the entity's current `versionNo` — flag stale completions
  - Optionally require re-completion when content changes significantly (configurable per-product or per-compliance-category)
  - Surface a "Content updated since your completion" badge on the learner portal

- [ ] **Draft/Live content isolation**
  All CMS edits are currently in-place — editing a published unit changes it immediately for learners without re-publishing. Consider a staging layer where edits are buffered until explicitly published, so learners always see the last-published snapshot rather than work-in-progress edits.
