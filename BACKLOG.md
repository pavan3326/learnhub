# LearnHub — Backlog

## Security

- [ ] **Set `SESSION_SECRET` environment variable in production**
  The express-session config currently falls back to a hardcoded default secret. Before deploying, set a strong random value on the GCP VM via `.env` or Docker run command:
  ```
  SESSION_SECRET=<random-64-char-string>
  ```
