# CMS_CREDENTIALS — API Reference

> **Module:** `server/modules/cms-credentials.ts`
> **Total Endpoints:** ~25
> **Auth:** Mixed (public read + author write)

## Badges

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| GET | `/api/cms/badges` | List badges | No |
| POST | `/api/cms/badges` | Create badge | Yes |
| POST | `/api/cms/badges/import` | Import badges | Yes |
| GET | `/api/cms/badges/analytics` | Badge analytics | Yes |
| GET | `/api/cms/badges/:id` | Badge detail | No |
| POST | `/api/cms/badges/:id/status` | Change status | Yes |
| PUT | `/api/cms/badges/:id` | Update badge | Yes |
| DELETE | `/api/cms/badges/:id` | Delete badge | Yes |
| POST | `/api/cms/badges/ai-generate` | AI generate badges | Yes |
| POST | `/api/cms/badges/ai-enhance` | AI enhance badge | Yes |

## Certifications

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| GET | `/api/cms/certifications` | List certifications | No |
| POST | `/api/cms/certifications` | Create certification | Yes |
| GET | `/api/cms/certifications/:id` | Certification detail | No |
| POST | `/api/cms/certifications/:id/status` | Change status | Yes |
| PUT | `/api/cms/certifications/:id` | Update certification | Yes |
| DELETE | `/api/cms/certifications/:id` | Delete certification | Yes |
| POST | `/api/cms/certifications/:id/preview-pdf` | Preview PDF | Yes |

## Rules

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| GET | `/api/cms/certifications/:certId/rules` | Cert rules | Yes |
| POST | `/api/cms/certifications/:certId/rules` | Add cert rule | Yes |
| DELETE | `/api/cms/certifications/:certId/rules/:ruleId` | Delete rule | Yes |
| GET | `/api/cms/badges/:badgeId/rules` | Badge rules | Yes |
| POST | `/api/cms/badges/:badgeId/rules` | Add badge rule | Yes |
| DELETE | `/api/cms/badges/:badgeId/rules/:ruleId` | Delete rule | Yes |

## Downloads

| Method | Path | Purpose | Auth |
|--------|------|---------|:----:|
| GET | `/api/certificates/:certificateId/download` | Download cert | Yes |
| GET | `/api/certifications/:issuedId/pdf` | Cert PDF | Yes |
