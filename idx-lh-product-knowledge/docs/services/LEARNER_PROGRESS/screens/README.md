# LEARNER_PROGRESS — Screen Mappings

| Route | Screen | Key Endpoints |
|-------|--------|--------------|
| `/learn/assessments/:id/take` | Assessment take | `POST .../start`, `POST .../save`, `POST .../submit` |
| `/learn/assessments/:assessmentId/results/:attemptId` | Results | `GET .../results` |
| `/learn/units/:id` | Unit viewer (progress) | `POST .../start`, `POST .../complete` |
| `/learn/product/:id` | Product view (progress bars) | `GET /api/learner/unit-progress` |
