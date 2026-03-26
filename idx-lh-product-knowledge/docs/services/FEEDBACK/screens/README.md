# FEEDBACK — Screen Mappings

| Route | Screen | Key Endpoints |
|-------|--------|--------------|
| `/learn/units/:id` | Unit viewer (feedback widget) | `POST /api/feedback/units/:unitId` |
| `/learn/product/:id` | Product view (course survey) | `POST /api/feedback/courses/:productId/survey` |
| `/admin/feedback` | Admin feedback analytics | NPS stats, unit feedback, course surveys |
| (modal) | NPS prompt | `POST /api/feedback/nps`, `GET .../eligibility` |
