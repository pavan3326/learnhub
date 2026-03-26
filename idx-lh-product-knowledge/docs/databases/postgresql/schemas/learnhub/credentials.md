# Credentials Schema — 6 Tables

## Tables

| Table | Purpose | Owner Module |
|-------|---------|-------------|
| `cms_badges` | Badge definitions | cms-credentials |
| `cms_badge_rules` | Badge issuance rules | cms-credentials |
| `cms_certifications` | Certification definitions | cms-credentials |
| `cms_certification_rules` | Cert issuance rules | cms-credentials |
| `issued_badges` | Learner → Badge records | learner-progress |
| `issued_certifications` | Learner → Cert records | learner-progress |

## Key Columns — `cms_badges`

| Column | Type | Notes |
|--------|------|-------|
| `id` | serial PK | |
| `tenant_id` | uuid FK | |
| `name` | text | |
| `description` | text | |
| `icon_url` | text | badge image |
| `criteria_type` | text | `product_completion`, `assessment_score`, `manual` |
| `product_id` | integer FK | nullable — linked product |
| `status` | text | `active`, `inactive` |

## Issuance Flow

```
cms_badges + cms_badge_rules
  → rule evaluation on learner event
    → issued_badges (user_id, badge_id, issued_at)

cms_certifications + cms_certification_rules
  → rule evaluation on product completion
    → issued_certifications (user_id, certification_id, issued_at)
      → certificate_assets (PDF generation)
```

## Badge Rules

- `cms_badge_rules.rule_type`: `all_units_complete`, `assessment_pass`, `min_score`
- Rules evaluated automatically when learner completes qualifying activity
- `issued_badges` is immutable — once issued, badge cannot be revoked

## Certification Rules

- `cms_certification_rules.rule_type`: `all_modules_complete`, `all_assessments_pass`, `min_avg_score`
- Linked to product via `cms_certifications.product_id`
- `issued_certifications` stores `certificate_url` pointing to generated PDF
