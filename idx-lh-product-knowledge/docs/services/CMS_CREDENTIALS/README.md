# Service: CMS_CREDENTIALS

**File:** `server/modules/cms-credentials.ts`
**Identity:** Badge & certification management, rules engine, credential issuance

## Controllers / Endpoints (~25)

### Badges
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/cms/badges` | List badges with rules |
| GET | `/api/cms/badges/:id` | Get badge detail |
| POST | `/api/cms/badges` | Create badge |
| PUT | `/api/cms/badges/:id` | Update badge |
| DELETE | `/api/cms/badges/:id` | Delete badge |
| GET | `/api/cms/badges/:id/analytics` | Badge issuance analytics |
| POST | `/api/cms/badges/generate-ai` | AI-generate badge design |

### Certifications
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/cms/certifications` | List certifications |
| GET | `/api/cms/certifications/:id` | Get cert detail |
| POST | `/api/cms/certifications` | Create certification |
| PUT | `/api/cms/certifications/:id` | Update certification |
| DELETE | `/api/cms/certifications/:id` | Delete certification |
| POST | `/api/cms/certifications/:id/pdf` | Generate PDF certificate |

### Rules
| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/cms/badges/:id/rules` | Add badge rule |
| DELETE | `/api/cms/badge-rules/:id` | Remove badge rule |
| POST | `/api/cms/certifications/:id/rules` | Add cert rule |
| DELETE | `/api/cms/certification-rules/:id` | Remove cert rule |

## Credential Issuance Flow

```
Assessment Submitted (pass)
    │
    ├── Check Badge Rules
    │   ├── Rule: assessment_pass (specific assessment)
    │   ├── Rule: module_complete (all units in module)
    │   └── Rule: path_complete (all units in path)
    │   → If matched → INSERT issued_badges
    │
    └── Check Certification Rules
        ├── Rule: all_assessments_pass (product-level)
        ├── Rule: badges_collected (N required badges)
        └── Rule: path_complete
        → If matched → INSERT issued_certifications
                      → Generate PDF certificate
                      → Send email notification
```

## Dependencies

- **certificate-pdf.ts** — PDF generation with templates
- **ai-badge-service.ts** — AI badge icon generation
- **Tables:** `cms_badges`, `cms_badge_rules`, `cms_certifications`, `cms_certification_rules`, `issued_badges`, `issued_certifications`, `certificate_assets`
