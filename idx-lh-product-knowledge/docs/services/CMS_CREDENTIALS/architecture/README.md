# CMS_CREDENTIALS — Architecture

## Module Identity

- **File:** `server/modules/cms-credentials.ts`
- **Role:** Badge & certification management, rules engine, credential issuance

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

| Dependency | Purpose |
|-----------|---------|
| `certificate-pdf.ts` | PDF generation with templates |
| `ai-badge-service.ts` | AI badge icon generation |

## Database Tables

`cms_badges`, `cms_badge_rules`, `cms_certifications`, `cms_certification_rules`, `issued_badges`, `issued_certifications`, `certificate_assets`
