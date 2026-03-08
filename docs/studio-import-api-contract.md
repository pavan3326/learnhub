# LMS Video Studio → LearnHub: Integration API Contract

> This document defines exactly what the LMS Video Studio needs to expose so LearnHub's CMS Console can pull content and auto-create the full learning hierarchy.

---

## Overview

LearnHub's CMS Console provides a "Studio Import" screen where authors:
1. Select a target **Product** and **Module** (already created in LearnHub)
2. Browse available **Studio Projects** (fetched from Video Studio's API)
3. Select one or more projects → LearnHub generates a preview of everything that will be created
4. Author reviews, adjusts, and confirms → full Learning Unit hierarchy is created automatically

**LearnHub calls Video Studio. Video Studio does NOT need to call LearnHub.**

---

## Required API Endpoints from Video Studio

### Authentication

All endpoints require an API key in the `Authorization` header:
```
Authorization: Bearer <STUDIO_API_KEY>
```

This is a shared secret configured in both systems.

---

### 1. `GET /api/v1/projects`

**Purpose:** List all published projects available for import into LearnHub.

**Query Parameters:**
| Param | Type | Required | Description |
|-------|------|----------|-------------|
| `status` | string | No | Filter by status: `published`, `draft`, `all`. Default: `published` |
| `search` | string | No | Search by title |
| `page` | number | No | Pagination page (default: 1) |
| `limit` | number | No | Items per page (default: 50) |

**Response: `200 OK`**
```json
{
  "projects": [
    {
      "vvid": "VVID-MF-PART1",
      "title": "MF Part 1: Foundations and Ecosystem",
      "description": "Understanding the mutual fund ecosystem, regulatory bodies, and key participants.",
      "status": "published",
      "thumbnail": "https://storage.googleapis.com/bucket/thumbnails/mf-part1.jpg",
      "estimatedDurationMins": 14,
      "totalSlides": 14,
      "scormVersion": "1.2",
      "difficulty": "beginner",
      "version": 3,
      "createdAt": "2025-07-15T10:30:00Z",
      "updatedAt": "2025-08-20T14:15:00Z",
      "publishedAt": "2025-08-20T14:15:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 12,
    "totalPages": 1
  }
}
```

**Field Requirements:**

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `vvid` | string | **Yes** | Unique stable identifier for the project (VVID in Studio). Used as idempotency key in LearnHub. |
| `title` | string | **Yes** | Display name |
| `description` | string | No | Brief description |
| `status` | string | No | `draft` \| `published`. Informational; LearnHub does not enforce. |
| `thumbnail` | string | No | URL to thumbnail image (HTTPS, publicly accessible or signed URL) |
| `estimatedDurationMins` | number | **Yes** | Total duration of the SCORM content |
| `totalSlides` | number | No | Slide count (computed by Studio) |
| `scormVersion` | string | **Yes** | `"1.2"` or `"2004"` |
| `difficulty` | string | No | `"beginner"` \| `"intermediate"` \| `"advanced"`. If not set, LearnHub derives it. |
| `version` | number | No | Incrementing version number. LearnHub uses this to detect updates if provided. |
| `createdAt` | string | No | ISO 8601 timestamp |
| `updatedAt` | string | No | ISO 8601 timestamp |
| `publishedAt` | string | No | When published, null if draft |

---

### 2. `GET /api/v1/projects/:vvid/export`

**Purpose:** Return the full content package for a single project — SCORM, assessment, context, and intro content. This is the main payload LearnHub consumes during import.

**Response: `200 OK`**
```json
{
  "vvid": "VVID-MF-PART1",
  "version": 3,
  "title": "MF Part 1: Foundations and Ecosystem",
  "description": "Understanding the mutual fund ecosystem, regulatory bodies, and key participants.",
  "difficulty": "beginner",
  "estimatedDurationMins": 14,
  "totalSlides": 14,

  "scorm": {
    "zipUrl": "https://storage.googleapis.com/bucket/scorm/mf-part1-v3.zip",
    "version": "1.2",
    "launchUrl": "player.html",
    "fileSizeBytes": 2340000
  },

  "context": {
    "learningObjectives": [
      "Understand the mutual fund regulatory framework in India",
      "Identify key players in the MF ecosystem: AMC, Registrar, Custodian, Distributor",
      "Explain the role of SEBI in mutual fund regulation"
    ],
    "slideTopics": [
      "What is a Mutual Fund?",
      "SEBI and Regulatory Framework",
      "Asset Management Company (AMC)",
      "Registrar and Transfer Agent",
      "Custodian",
      "Distributor Channel",
      "Investor Types",
      "NAV Calculation Basics"
    ],
    "narrationText": "[Slide 1] Welcome to MF Foundations. In this lesson, we cover the mutual fund ecosystem in India. [Slide 2] SEBI, the Securities and Exchange Board of India, regulates all mutual fund operations. [Slide 3] An AMC, or Asset Management Company, is responsible for managing the fund's portfolio. The Registrar handles unit allotment and redemption processing. [Slide 4] The Custodian holds the securities on behalf of the fund. Distributors are the channel through which investors purchase mutual fund units...",
    "keyTerms": [
      { "term": "SEBI", "definition": "Securities and Exchange Board of India — the regulatory authority for mutual funds" },
      { "term": "AMC", "definition": "Asset Management Company — manages the fund's investment portfolio" },
      { "term": "NAV", "definition": "Net Asset Value — per-unit price of a mutual fund scheme" },
      { "term": "Custodian", "definition": "Entity that holds the fund's securities in safekeeping" }
    ]
  },

  "assessment": {
    "title": "MF Foundations Assessment",
    "description": "Test your understanding of the mutual fund ecosystem",
    "passingScore": 80,
    "timeLimit": 15,
    "shuffleQuestions": true,
    "shuffleOptions": true,
    "questions": [
      {
        "question": "Which regulatory body oversees mutual funds in India?",
        "type": "mcq",
        "difficulty": "easy",
        "points": 1,
        "options": [
          { "text": "SEBI", "isCorrect": true },
          { "text": "RBI", "isCorrect": false },
          { "text": "IRDAI", "isCorrect": false },
          { "text": "PFRDA", "isCorrect": false }
        ],
        "explanation": "SEBI (Securities and Exchange Board of India) is the sole regulator of mutual funds in India under SEBI (Mutual Funds) Regulations, 1996."
      },
      {
        "question": "An AMC is responsible for managing the fund's investment portfolio.",
        "type": "true-false",
        "difficulty": "easy",
        "points": 1,
        "options": [
          { "text": "True", "isCorrect": true },
          { "text": "False", "isCorrect": false }
        ],
        "explanation": "The AMC (Asset Management Company) is appointed by the fund's sponsor and is responsible for all investment decisions."
      },
      {
        "question": "What does NAV stand for?",
        "type": "short-answer",
        "difficulty": "easy",
        "points": 1,
        "acceptableAnswers": ["Net Asset Value", "net asset value"],
        "explanation": "NAV = (Total Assets - Total Liabilities) / Number of Outstanding Units"
      },
      {
        "question": "Match the entity with its role in the mutual fund ecosystem:",
        "type": "match",
        "difficulty": "medium",
        "points": 2,
        "matchPairs": [
          { "left": "AMC", "right": "Manages fund portfolio" },
          { "left": "Custodian", "right": "Holds securities" },
          { "left": "Registrar", "right": "Processes unit allotment" },
          { "left": "Distributor", "right": "Sells to investors" }
        ],
        "explanation": "Each entity in the MF ecosystem has a distinct regulatory role."
      }
    ]
  },

  "introContent": "<h2>What You'll Learn</h2><p>This module covers the foundational concepts of the mutual fund industry in India, including the regulatory framework, key ecosystem participants, and basic operational terminology.</p><h3>Prerequisites</h3><p>No prior knowledge required. This is a beginner-level introduction.</p>"
}
```

**Field Requirements:**

| Section | Field | Required | Notes |
|---------|-------|----------|-------|
| **Root** | `vvid` | **Yes** | Must match the listing |
| | `version` | No | LearnHub stores this to detect updates if provided |
| | `title` | **Yes** | |
| | `difficulty` | Recommended | If absent, LearnHub AI infers from assessment difficulty |
| | `estimatedDurationMins` | **Yes** | Used as unit duration |
| **scorm** | `zipUrl` | **Yes** | Must be a downloadable URL (HTTPS). LearnHub will download and re-host. Use signed URLs if private bucket. |
| | `version` | **Yes** | SCORM version |
| | `launchUrl` | **Yes** | Entry point HTML file inside the zip |
| | `fileSizeBytes` | Recommended | For preview display |
| **context** | `learningObjectives` | Recommended | Powers AI taxonomy generation. More context = better suggestions. |
| | `slideTopics` | Recommended | Used by AI to derive topics |
| | `narrationText` | Recommended | The richest context signal — full narration script across all slides, delimited by `[Slide N]` markers (e.g. `[Slide 1] text... [Slide 2] text...`). LearnHub AI uses this to extract skills, topics, and tags. |
| | `keyTerms` | No | Used to generate glossary entries in LearnHub |
| **assessment** | entire section | No | If absent, no assessment is created. If present, `title`, `questions[]` are required. |
| | `passingScore` | Recommended | Default: 80 |
| | `timeLimit` | No | In minutes |
| | `questions[].question` | **Yes** | Question text |
| | `questions[].type` | **Yes** | `"mcq"`, `"multi-select"`, `"true-false"`, `"fill-blank"`, `"match"`, `"short-answer"` |
| | `questions[].options` | **Yes** (for mcq/true-false) | Array of `{ text, isCorrect }` |
| | `questions[].explanation` | Recommended | Shown after answer |
| | `questions[].difficulty` | Recommended | `"easy"`, `"medium"`, `"hard"` |
| **introContent** | | No | HTML string used as the first `rich_text` block in the learning unit. If not provided by Studio, LearnHub auto-generates an intro from `context.learningObjectives` and the project description. |

> **Note:** Taxonomy (topics, skills, skill categories, tags) and Badges are **generated entirely by LearnHub's AI** from the `context` fields above. Video Studio does NOT need to provide taxonomy or badge data.

---

### 3. `GET /api/v1/projects/:vvid/status`

**Purpose:** Quick check if a project has been updated since last import (used for re-sync detection).

**Response: `200 OK`**
```json
{
  "vvid": "VVID-MF-PART1",
  "version": 3,
  "status": "published",
  "updatedAt": "2025-08-20T14:15:00Z"
}
```

---

## SCORM Zip URL Requirements

The `scorm.zipUrl` must be:
- **Downloadable** via HTTP GET (LearnHub server fetches it server-side)
- **HTTPS** (no plain HTTP)
- Returns the zip file as `application/zip` or `application/octet-stream`
- If the GCS bucket is private, use **signed URLs** with at least 1 hour expiry
- The zip must contain a valid `imsmanifest.xml` at the root level

Since both systems share the same GCS project (`lms-video-studio`), you can use either:
- **Public URL**: `https://storage.googleapis.com/BUCKET/scorm/mf-part1-v3.zip`
- **Signed URL**: Generated with the service account, valid for 1 hour

---

## Implementation Checklist for Video Studio

### Minimum Viable (Phase 1)
- [ ] `GET /api/v1/projects` — List published projects with metadata
- [ ] `GET /api/v1/projects/:projectId/export` — Full export with:
  - [x] `projectId`, `title`, `description`, `difficulty`, `estimatedDurationMins`
  - [x] `scorm.zipUrl`, `scorm.version`, `scorm.launchUrl`
  - [ ] `context.learningObjectives` (extract from project settings)
  - [ ] `context.slideTopics` (extract from slide titles/headings)
  - [ ] `context.narrationText` (concatenate all slide narration scripts)
  - [ ] `assessment` section (if Studio generates assessments)
- [ ] API key authentication on all endpoints
- [ ] CORS: Allow requests from LearnHub domain

### Enhanced (Phase 2)
- [ ] `context.keyTerms` — Extract defined terms from narration
- [ ] `GET /api/v1/projects/:projectId/status` — Version check endpoint
- [ ] `introContent` — Auto-generate intro HTML from learning objectives
- [ ] Webhook: `POST` to LearnHub when a project is published (optional push notification)

### What LearnHub Handles (NOT Studio's Responsibility)
- **Taxonomy** — Topics, skills, skill categories, and tags are auto-generated by LearnHub's Gemini AI from the `context.narrationText`, `context.learningObjectives`, and `context.slideTopics` fields
- **Badges** — Badge title, tier, category, shape, colors, and rules are auto-generated by LearnHub's AI badge service based on the content context and difficulty level
- **Assessments mapping** — LearnHub maps Studio's question types to its own schema and creates all assessment linkages

### Configuration Needed
- [ ] `LEARNHUB_API_KEY` — Shared secret for authentication
- [ ] `STUDIO_BASE_URL` — Where Studio's API is hosted (LearnHub needs this in its `.env`)

---

## Data Flow Diagram

```
┌──────────────────┐                    ┌──────────────────┐
│                  │  1. GET /projects   │                  │
│    LearnHub      │ ──────────────────► │   LMS Video      │
│    CMS Console   │                    │   Studio API     │
│                  │ ◄────────────────── │                  │
│                  │  project list       │                  │
│                  │                    │                  │
│  Author selects  │  2. GET /projects/ │                  │
│  projects        │     :id/export     │                  │
│                  │ ──────────────────► │                  │
│                  │                    │                  │
│                  │ ◄────────────────── │                  │
│                  │  full payload:     │                  │
│                  │  SCORM + assessment│                  │
│  Preview &       │  + context + hints │                  │
│  Confirm         │                    │                  │
│                  │  3. Download       │   GCS Bucket     │
│  Import runs:    │     scorm.zipUrl   │   (shared)       │
│  • Create LU     │ ──────────────────►├──────────────────┤
│  • Create blocks │                    │ scorm/mf-p1.zip  │
│  • Process SCORM │ ◄────────────────── │                  │
│  • Create assess │  zip file          │                  │
│  • Create badge  │                    │                  │
│  • Create topics │                    │                  │
│  • Create skills │                    │                  │
│  • Link all      │                    │                  │
└──────────────────┘                    └──────────────────┘
```

---

## Notes for Video Studio Team

1. **vvid must be stable** — once assigned, never change it. LearnHub uses it as the de-duplication key.
2. **version must increment** on every publish — LearnHub compares versions to detect if content has changed.
3. **narrationText is the most valuable field** — it powers LearnHub's AI-generated taxonomy. Even a rough transcript is better than nothing.
4. **Assessment questions follow the same JSON format** as LearnHub's existing assessment import API, so the format is already battle-tested.
5. **No callback required** — LearnHub pulls from Studio; Studio doesn't need to know about LearnHub's internals.
6. **The `scorm.zipUrl` must be downloadable by LearnHub's server** (not browser-only). If using signed URLs, ensure they work for server-to-server requests.
