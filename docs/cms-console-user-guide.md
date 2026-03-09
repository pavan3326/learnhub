# LearnHub CMS Console — Comprehensive User Guide

> **Version:** 1.0 | **Last Updated:** March 2026  
> **Audience:** Content Authors, Editors, Reviewers, Publishers, Approvers, Product Owners, CMS Administrators

---

## Table of Contents

1. [Introduction & CMS Philosophy](#1-introduction--cms-philosophy)
2. [Persona Overview & Access Matrix](#2-persona-overview--access-matrix)
3. [Getting Started](#3-getting-started)
4. [Dashboard](#4-dashboard)
5. [Products](#5-products)
6. [Modules](#6-modules)
7. [Learning Units & Unit Editor](#7-learning-units--unit-editor)
8. [Learning Paths](#8-learning-paths)
9. [Assessments & Questions](#9-assessments--questions)
10. [SimStudio — Interactive Simulations](#10-simstudio--interactive-simulations)
11. [Certifications](#11-certifications)
12. [Badges & Gamification](#12-badges--gamification)
13. [Media Library](#13-media-library)
14. [Taxonomy Management](#14-taxonomy-management)
15. [Knowledge Base (FAQs, Glossary, Features)](#15-knowledge-base)
16. [Content Workflow & Publishing](#16-content-workflow--publishing)
17. [Comments & Collaboration](#17-comments--collaboration)
18. [Content Scheduling](#18-content-scheduling)
19. [Version History](#19-version-history)
20. [CMS Settings & Configuration](#20-cms-settings--configuration)
21. [Workflow Log & Audit Trail](#21-workflow-log--audit-trail)
22. [Persona-Specific Walkthroughs](#22-persona-specific-walkthroughs)
23. [JSON Import Guides](#23-json-import-guides)
24. [Appendix — Content Architecture Reference](#24-appendix--content-architecture-reference)

---

## 1. Introduction & CMS Philosophy

### What is the CMS Console?

The CMS Console is LearnHub's content authoring and management environment. It allows your team to create, organize, review, approve, and publish learning content — from individual lessons to full product-level certifications.

### Reuse-First Design

Content in LearnHub CMS is built to be **reusable**. Instead of embedding content directly inside a course, you create independent content entities (Units, Modules, Assessments) that can be linked to multiple Products and Learning Paths.

**Benefits:**
- **Consistency** — Update a Unit once, and every Product/Path using it reflects the change.
- **Efficiency** — Eliminate duplicate content creation across teams.
- **Flexibility** — Assemble different combinations of content for different audiences.
- **Scalability** — Enterprise-ready architecture supporting thousands of content items.

### Content Hierarchy

```
Product (Top-level container — e.g., "WealthForce.AI Certification Program")
  ├── Module (Grouped content section — e.g., "Risk Management Fundamentals")
  │     ├── Learning Unit (Atomic content — e.g., "Introduction to Market Risk")
  │     │     ├── Content Blocks (Text, Video, Image, Code, Quiz, Document, Embed)
  │     │     ├── Linked Assessments
  │     │     └── Linked Simulations
  │     └── Learning Unit ...
  ├── Module ...
  └── Learning Path (Guided sequence — e.g., "Risk Analyst Track")
        ├── Unit 1 → Unit 2 → Unit 3 (ordered progression)
        └── Path-level Assessment (pass-required gate)
```

**Key relationships:**
- A **Module** can belong to multiple Products (reusable).
- A **Unit** can belong to multiple Modules AND multiple Paths (reusable).
- An **Assessment** can be linked to Units, Paths, or used standalone.
- A **Simulation** can be linked to Units as practice or graded assessment.

---

## 2. Persona Overview & Access Matrix

### CMS Content Roles

Content roles are assigned **per product**. A user can be an Owner on Product A and a Reviewer on Product B.

| Role | Description | Level |
|------|-------------|-------|
| **Owner** | Full control over the product, including delete and role assignment | 100 |
| **Approver** | Can review and approve content for publishing | 80 |
| **Publisher** | Can push approved content to live/published state | 70 |
| **Author** | Can create and edit content within the product | 60 |
| **Editor** | Can edit existing content but not create new items | 50 |
| **Reviewer** | Can review content and leave comments | 40 |
| **Viewer** | Read-only access to content | 10 |

### Capability Matrix

| Capability | Owner | Approver | Publisher | Author | Editor | Reviewer | Viewer |
|-----------|-------|----------|-----------|--------|--------|----------|--------|
| Create content | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| Edit content | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| Review & comment | ✅ | ✅ | ✅ | ❌ | ❌ | ✅ | ❌ |
| Approve content | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Publish content | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ |
| Delete content | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Assign roles | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| View content | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

### System Role → CMS Menu Access

| System Role | CMS Console Access | Available Menus |
|-------------|-------------------|-----------------|
| **Super Admin** | ✅ Full access | All 12 menus |
| **BU Admin** | ✅ BU-scoped | All except Taxonomy (11 menus) |
| **Author** | ✅ Product-scoped | Dashboard, Products, Modules, Units, Paths, Assessments, Media, SimStudio (8 menus) |
| **Instructor** | ❌ | — |
| **Learner** | ❌ | — |

---

## 3. Getting Started

### Accessing the CMS Console

1. Log in to LearnHub with a user account that has **admin**, **bu_admin**, or **author** system role.
2. Click the console switcher (bottom-left sidebar) and select **CMS Console**.
3. You will land on the **CMS Dashboard**.

### First-Time Setup Checklist

| Step | Action | Who |
|------|--------|-----|
| 1 | Verify your content role assignment under Admin → Content Roles | Admin |
| 2 | Set up Taxonomy (Topics, Skills, Personas) | Admin |
| 3 | Configure Media Library folders | Admin / Author |
| 4 | Create your first Product | Owner / Author |
| 5 | Build Modules and Units | Author |
| 6 | Link content together | Author |
| 7 | Submit for review | Author |
| 8 | Review and approve | Reviewer / Approver |
| 9 | Publish | Publisher / Owner |

---

## 4. Dashboard

**Route:** `/cms` | **Access:** All CMS users

The CMS Dashboard is your landing page. It displays:

### KPI Cards (8 statistics)
| Metric | Description |
|--------|-------------|
| Products | Total number of products |
| Modules | Total number of modules |
| Units | Total learning units |
| Paths | Learning paths created |
| Assessments | Total assessments |
| Published | Content items in published state |
| In Review | Items awaiting review |
| Draft | Items still in draft |

### Quick Actions
- **Create Product** — Jump directly to product creation
- **Create Module** — Start a new module
- **Create Unit** — Build a new learning unit

### Content Architecture Diagram
Visual representation of the CMS content hierarchy showing the relationship between Products, Modules, Units, Paths, and Assessments.

---

## 5. Products

**Route:** `/cms/products` | **Access:** Author+

### What is a Product?

A Product is the top-level container in the CMS hierarchy. Think of it as a **course program** or **certification track**. Examples:
- "WealthForce.AI Certification Program"
- "Compliance Training 2026"
- "New Employee Onboarding"

### Product List View

The product list displays cards showing:
- Product title and status badge (Draft / In Review / Published / Archived)
- Description excerpt
- Quick-action dropdown (Edit, Delete, Change Status)

**Actions available:**
| Action | Button/Control | Roles |
|--------|---------------|-------|
| Create Product | **+ Create Product** button | Author+ |
| View Details | Click on product card | All |
| Delete Product | Dropdown → Delete | Owner only |
| Change Status | Dropdown → Change Status | Based on workflow role |

### Creating a Product

Click **+ Create Product** to open the creation dialog:

| Field | Required | Description |
|-------|----------|-------------|
| Title | ✅ | Display name (e.g., "Risk Management Essentials") |
| Product Key | ✅ | Unique identifier (e.g., `risk-mgmt-essentials`). Auto-generated from title if left blank. |
| Description | Optional | Brief description of the product |
| Difficulty | Optional | Beginner / Intermediate / Advanced / Expert |

### Product Detail Page

The product detail page (`/cms/products/:id`) is the richest page in the CMS (1,440 lines). It provides:

#### Metadata Editing
Click **Edit** to modify: title, product key, description, short/long descriptions, difficulty level, estimated duration, compliance category, validity period, tags, and learning objectives.

#### Thumbnail
Use the **MediaPicker** to upload or select a product thumbnail from the Media Library.

#### Module Management
| Action | How |
|--------|-----|
| Link existing Module | Click **+ Link Module**, select from dropdown, click Add |
| Reorder Modules | Use ↑/↓ arrow buttons on each linked module |
| Unlink Module | Click the ✕ button on the module row |

#### Learning Path Management
| Action | How |
|--------|-----|
| Link existing Path | Click **+ Link Path**, select from dropdown, click Add |
| Reorder Paths | Use ↑/↓ arrow buttons on each linked path |
| Unlink Path | Click the ✕ button on the path row |

#### Taxonomy Linking
- **Topics** — Link relevant topics from the taxonomy
- **Personas** — Tag with target audience personas (e.g., "Business Analyst", "Developer")

#### FAQs & Features
- **FAQs** — Link FAQ entries from the Knowledge Base
- **Features** — Link feature descriptions to highlight product capabilities

#### Workflow Controls
- **StatusWorkflow** — Visual status badge with transition buttons
- **CommentsPanel** — Threaded discussion with reviewers
- **SchedulePanel** — Schedule publish/unpublish dates

---

## 6. Modules

**Route:** `/cms/modules` | **Access:** Author+

### What is a Module?

A Module is a **reusable grouping of related learning units**. A Module can belong to multiple Products, enabling content reuse across programs.

Examples:
- "Introduction to Credit Risk" (used in both "Risk Management" and "Banking Fundamentals" products)
- "Python Basics" (used in "Data Science" and "Developer Bootcamp")

### Module List View

Cards showing: title, status badge, description excerpt, and action dropdown.

### Creating a Module

| Field | Required | Description |
|-------|----------|-------------|
| Title | ✅ | Module display name |
| Module Key | ✅ | Unique identifier (e.g., `intro-credit-risk`) |
| Description | Optional | Module summary |

### Module Detail Page

The module detail page (`/cms/modules/:id`) provides:

#### Unit Management
| Action | How |
|--------|-----|
| Link existing Unit | Click **+ Link Unit**, select unit, click Add |
| Reorder Units | Use ↑/↓ arrow buttons on each linked unit |
| Unlink Unit | Click ✕ on the unit row |

Each linked unit displays its **type badge** (Lesson, Video, Quiz, Assignment, SCORM).

#### Metadata Editing
Edit title, module key, and description via the Edit dialog.

#### Workflow
StatusWorkflow, CommentsPanel for review collaboration.

---

## 7. Learning Units & Unit Editor

### 7.1 Learning Units

**Route:** `/cms/units` | **Access:** Author+

#### What is a Learning Unit?

A Unit is the **atomic piece of learning content**. It's the actual content a learner consumes — a lesson, video tutorial, interactive exercise, or quiz.

#### Unit Types

| Type | Icon | Description |
|------|------|-------------|
| **Lesson** | 📄 | Text-based lesson with rich content blocks |
| **Video** | 🎬 | Video-centric content with supporting materials |
| **Interactive** | ⚡ | Hands-on exercises, simulations |
| **Quiz** | ❓ | Assessment-focused unit |
| **Assignment** | 📋 | Submission-based activities |
| **Audio** | 🔊 | Audio lessons or podcasts |
| **SCORM** | 📦 | External SCORM package |
| **Article** | 📰 | Long-form article content |
| **Infographic** | 📊 | Visual information |

#### Creating a Unit

| Field | Required | Description |
|-------|----------|-------------|
| Title | ✅ | Unit display name |
| Content Key | ✅ | Unique identifier |
| Unit Type | ✅ | Select from the types above |
| Difficulty | Optional | Beginner / Intermediate / Advanced |
| Summary | Optional | Brief description |

#### Unit Detail Page

The unit detail page (`/cms/units/:id`) provides rich linking capabilities:

| Section | Purpose |
|---------|---------|
| **Assessments** | Link assessments for knowledge checks |
| **Skills** | Tag with skills from taxonomy |
| **Topics** | Associate with content topics |
| **FAQs** | Link related FAQ entries |
| **Prerequisites** | Define which units must be completed first |
| **Simulations** | Link SimStudio simulations (practice or graded) |
| **Used In** | Cross-reference — shows which Modules and Paths use this unit |

Click **Edit Content** to open the full Unit Editor.

### 7.2 Unit Editor (Block-Based Content Authoring)

**Route:** `/cms/units/:id/edit` | **Access:** Author+

The Unit Editor is a powerful **block-based content editor** (1,175 lines) that allows you to build rich, multi-format learning content.

#### Content Block Types

| Block Type | Description | Features |
|-----------|-------------|----------|
| **Text** | Rich text content | WYSIWYG editor with formatting (bold, italic, headings, lists, links) |
| **Video** | Embedded video | URL input with auto-detection for YouTube, Vimeo, Loom; or upload from Media Library |
| **Image** | Visual content | URL or Media Library picker; alt text support |
| **Document** | PDF/PPT viewer | Embeds document viewer; supports PDF, PowerPoint |
| **File** | Downloadable attachment | Upload files for learner download |
| **Quiz** | Interactive question | Inline quiz block within the lesson |
| **Code** | Code snippet | Syntax-highlighted code samples |
| **Embed** | External embed | Iframe embed for external tools/content |

#### Working with Blocks

1. **Add a Block** — Click **+ Add Block** at the bottom, select the block type.
2. **Edit a Block** — Click on any block to edit its content inline.
3. **Reorder Blocks** — Blocks appear in order; use the reorder controls to rearrange.
4. **Delete a Block** — Click the trash icon on any block.
5. **Collapse/Expand** — Click the block header to collapse or expand for easier navigation.

#### Video Block Details

When adding a Video block:
- Paste a **YouTube**, **Vimeo**, or **Loom** URL — the system auto-detects the platform and generates the correct embed.
- Alternatively, use the **MediaPicker** to select a video from the Media Library.
- Preview renders inline.

#### Saving & Metadata

- The editor auto-saves metadata changes.
- The right panel includes:
  - **CommentsPanel** — Review comments for this unit
  - **SchedulePanel** — Schedule publish/unpublish dates
  - Unit metadata (title, type, difficulty, summary)

---

## 8. Learning Paths

**Route:** `/cms/paths` | **Access:** Author+

### What is a Learning Path?

A Learning Path is a **guided sequence of learning units** designed to take a learner through a structured curriculum. Unlike modules (which group content), paths define a **progression order** with optional assessment gates.

Examples:
- "Risk Analyst Certification Path" (8 units in sequence + final exam)
- "New Hire Onboarding Trail" (5 units, each building on the previous)

### Creating a Path

| Field | Required | Description |
|-------|----------|-------------|
| Title | ✅ | Path display name |
| Path Key | ✅ | Unique identifier |
| Description | Optional | Path overview |
| Objective | Optional | What learners will achieve |

### Path Detail Page

#### Unit Sequencing
- Link units and arrange them in **numbered progression order**.
- Each unit shows its position number (1, 2, 3...) and type badge.
- Reorder using ↑/↓ arrow buttons.

#### Assessment Gates
- Link assessments to the path.
- Set **Pass Required** flag — learners must pass the assessment to earn path completion.
- Multiple assessments can be linked (e.g., mid-path check + final exam).

#### Workflow
- StatusWorkflow, CommentsPanel, SchedulePanel — same workflow as other content types.

### AI Learning Path Builder

**Access:** Author+ | **Trigger:** "AI Path Builder" button (Sparkles icon) on the Paths page

The AI Learning Path Builder uses **Google Gemini** to intelligently create learning paths from your published content catalog. Three modes are available:

#### Mode 1: Goal-Driven Generation
Describe a learning goal in natural language (e.g., "Build expertise in mutual fund taxation for compliance analysts"). The AI:
- Analyzes all published units, their topics, skills, difficulty levels, and estimated durations
- Selects and sequences the optimal units for the goal
- Detects content gaps and flags them as warnings
- Scores each unit's relevance to the goal
- Suggests a difficulty progression (beginner → intermediate → advanced)

**Optional constraints:** max duration (minutes), max number of units.

#### Mode 2: Auto-Cluster
One-click analysis that groups **all published content** into 2–5 thematic learning paths. Each cluster shows:
- Suggested title and description
- Unit count, total duration, difficulty range
- Cross-path dependencies (if units in path A should precede path B)

Click any cluster card to review and accept it as a new path.

#### Mode 3: Extend Existing Path
From the **Path Detail** page, click **AI Extend**. The AI identifies units that complement the path's existing theme but aren't yet included, and suggests where to insert them in the sequence.

#### Reviewing AI Suggestions
The **Path Review Panel** shows:
- Title, description, and learning objective
- Difficulty progression indicator
- Duration, unit count, skills, and topics summary
- Gap warnings (amber cards when missing content is detected)
- Scrollable unit list with position numbers, relevance scores (color-coded), and rationale text

#### Badge Generation
Toggle **Generate Badge** before accepting a path. The AI creates a professional completion badge with:
- Badge name, description, and criteria derived from the path content
- Automatically linked via a `path_complete` badge rule
- Category, tier, shape, colors, and XP points auto-assigned

### AI Prerequisite Inference

**Access:** Author+ | **Trigger:** "Infer Prerequisites" button (GitBranch icon) on the Paths page

Analyzes topic/skill overlaps and difficulty progression across all published units to suggest prerequisite relationships:
1. Click **Infer Prerequisites** → AI processes the full content catalog
2. Results show each unit's suggested prerequisites with:
   - Prerequisite unit name and arrow visualization
   - Confidence score (green ≥80%, amber ≥60%, red <60%)
   - Reason for the suggestion
3. High-confidence suggestions (≥70%) are pre-selected
4. Check/uncheck individual prerequisites
5. Click **Apply Selected** to save to the database

---

## 9. Assessments & Questions

**Route:** `/cms/assessments` | **Access:** Author+

### What is an Assessment?

An Assessment is a graded evaluation — quiz, exam, practice test, or survey. Assessments can be linked to Units, Paths, or Certifications.

### Assessment Types

| Type | Purpose |
|------|---------|
| **Quiz** | Quick knowledge check |
| **Exam** | Formal graded evaluation |
| **Practice** | Ungraded practice exercise |
| **Survey** | Feedback collection (no scoring) |

### Creating an Assessment

| Field | Required | Description |
|-------|----------|-------------|
| Title | ✅ | Assessment name |
| Assessment Key | ✅ | Unique identifier |
| Type | ✅ | Quiz / Exam / Practice / Survey |
| Time Limit (mins) | Optional | Maximum time allowed |
| Pass Score (%) | Optional | Minimum percentage to pass |
| Description | Optional | Assessment description |

### Assessment Detail Page

#### Assessment Settings
| Setting | Description |
|---------|-------------|
| Shuffle Questions | Randomize question order per attempt |
| Shuffle Options | Randomize answer options per question |
| Time Limit | Maximum minutes allowed |
| Max Attempts | Limit on number of retries (blank = unlimited) |
| Pass Score % | Minimum percentage to pass |
| Show Results Mode | How results are displayed (e.g., immediate, after submit) |

#### Question Management

**Creating a Question:**

1. Click **+ Add Question**
2. Fill in the creation form:

| Field | Description |
|-------|-------------|
| Question Text | The question itself |
| Question Type | `multiple_choice`, `true_false`, or `short_answer` |
| Explanation | Explanation shown after answering |
| Points | Point value for this question |

3. **Add Options** (for multiple choice):
   - Enter option text
   - Check the **Correct** checkbox for the right answer(s)
   - Add as many options as needed

4. The question appears as a **QuestionCard** with all options displayed.

#### Import Assessment from JSON

Click **Import JSON** on the assessment list page to bulk-import an assessment with questions:

```json
{
  "title": "Risk Management Quiz",
  "assessmentKey": "risk-mgmt-quiz",
  "type": "quiz",
  "timeLimitMins": 30,
  "passScorePercent": 80,
  "questions": [
    {
      "questionText": "What is market risk?",
      "questionType": "multiple_choice",
      "points": 10,
      "explanation": "Market risk is...",
      "options": [
        { "optionText": "Risk from market movements", "isCorrect": true },
        { "optionText": "Risk from operations", "isCorrect": false }
      ]
    }
  ]
}
```

The import provides a **preview dialog** before committing — review questions and options, then click Import.

---

## 10. SimStudio — Interactive Simulations

**Route:** `/cms/simstudio` | **Access:** Author+

### What is SimStudio?

SimStudio is LearnHub's built-in interactive simulation builder. It allows you to create **click-through training simulations** where learners interact with screenshots of real application screens — clicking buttons, typing text, and dragging elements.

Think of it as building guided walkthroughs similar to WalkMe or Salesforce Trailhead challenges.

### Creating a Simulation

1. Click **+ New Simulation**
2. Enter a title and description
3. Click **Create**

### Simulation Editor

After creation, click **Edit** to open the full simulation editor with three panels:

#### Left Panel — Step List
- Shows all steps in order with drag handles
- Click a step to select and edit it
- Badge shows the number of hotspots per step
- Click **+** to add a new step

#### Center Panel — Canvas Editor
- Displays the step's screenshot
- **Hotspot Mode**: Toggle **Add Hotspot** to switch to crosshair cursor
- Click anywhere on the screenshot to place a hotspot
- Existing hotspots appear as colored overlays:
  - 🟢 Green = Correct hotspot
  - 🔴 Red = Incorrect hotspot (distractor)
  - 🟣 Purple = Drag source
  - 🟠 Orange = Drop target

#### Right Panel — Hotspot Properties
When a hotspot is selected, configure:

| Property | Description |
|----------|-------------|
| Label | Internal name (e.g., "Submit Button") |
| Hotspot Type | Click, Type, Select, or Drag & Drop |
| Correct Answer | Toggle whether this is the correct interaction |
| Required | Must the learner interact to proceed? |
| Feedback (Correct) | Message shown on correct interaction |
| Feedback (Incorrect) | Message shown on wrong interaction |
| Expected Input | For Type hotspots: the text the learner must type |
| Drop Target | For Drag hotspots: which hotspot is the drop zone |

### Adding Steps

For each step:
1. Click **+ Add Step**
2. Enter a step title (e.g., "Click the Submit Button")
3. Add instructions (e.g., "Navigate to the form and click Submit")
4. Upload a screenshot using the **MediaPicker**
5. Place hotspots on the screenshot

### Hotspot Types

| Type | Learner Action | Author Setup |
|------|---------------|--------------|
| **Click** | Click on the correct area | Place hotspot over the correct UI element |
| **Type** | Type text into a field | Set expected input value |
| **Select** | Choose from options | Define correct selection |
| **Drag & Drop** | Drag an item to a target zone | Create two hotspots: one as drag source, one as drop target, then link them |

### Simulation Settings

Click **Settings** to configure:
| Setting | Description |
|---------|-------------|
| Title | Simulation name |
| Description | Overview of what learners will practice |
| Category | Content category (e.g., "Software Training") |
| Passing Score (%) | Minimum score to pass |
| Points Reward | Gamification points earned on completion |
| Max Attempts | Retry limit (0 = unlimited) |
| Show Hints | Whether hint text is available |
| Show Feedback | Whether correct/incorrect feedback is shown |

### Linking to Units

Click the **Link** icon on a simulation card to link it to a Learning Unit:

| Option | Description |
|--------|-------------|
| Graded Assessment | Counts toward the learner's score and unit completion |
| Practice Content | Available for practice but doesn't affect grades |
| Mandatory | Learner must complete this simulation to mark the unit complete |

### How Learners Experience Simulations

1. Learner opens a unit containing a linked simulation
2. The **Simulation Player** loads with a progress bar
3. Each step shows the screenshot with instructions
4. Learner interacts (click, type, drag) on the hotspot areas
5. Immediate feedback on correct/incorrect actions
6. Hints available after wrong attempts (if enabled)
7. On completion: score summary, pass/fail badge, points earned, retry option

### Instructor Analytics

SimStudio provides analytics for instructors/admins:
- **Total Attempts** / **Unique Learners** / **Average Score** / **Pass Rate** / **Average Time**
- **Click Heatmap** — Visual overlay showing where learners clicked on each step (larger circles = more clicks)
- **Step Breakdown** — Performance metrics per step

---

## 11. Certifications

**Route:** `/cms/certifications` | **Access:** Author+

### What is a Certification?

A Certification is a credential earned by meeting a set of requirements. Learners are automatically awarded certifications when all rules are satisfied.

### Creating a Certification

| Field | Required | Description |
|-------|----------|-------------|
| Title | ✅ | Certification name |
| Cert Key | ✅ | Unique identifier |
| Validity Days | Optional | How long the certification remains valid |
| Description | Optional | What this certification represents |

### Certification Rules (AND Logic)

ALL rules must be satisfied for the certification to be awarded. Click **+ Add Rule** on the detail page:

| Rule Type | Description | Example |
|-----------|-------------|---------|
| `assessment_pass` | Learner must pass a specific assessment | "Pass the Risk Management Final Exam" |
| `unit_complete` | Learner must complete a specific unit | "Complete the Ethics Training unit" |
| `path_complete` | Learner must complete a learning path | "Finish the Analyst Certification Path" |
| `product_complete` | Learner must complete an entire product | "Complete the full Risk Management program" |

For each rule, select the target entity (assessment, unit, path, or product) from a dropdown of existing CMS items.

### Certificate Template

Use the **MediaPicker** to upload a certificate template image that will be shown to learners upon earning the certification.

---

## 12. Badges & Gamification

**Route:** `/cms/badges` | **Access:** Author+

### What is a Badge?

Badges are visual achievement markers awarded to learners based on trigger rules. They appear on learner profiles and leaderboards.

### Creating a Badge

| Field | Required | Description |
|-------|----------|-------------|
| Title | ✅ | Badge display name |
| Badge Key | ✅ | Unique identifier |
| Description | Optional | What this badge represents |

### Badge Trigger Rules

Same rule engine as Certifications. Click **+ Add Rule** on the detail page:

| Rule Type | Trigger |
|-----------|---------|
| `assessment_pass` | Learner passes a specific assessment |
| `unit_complete` | Learner completes a specific unit |
| `path_complete` | Learner completes a learning path |
| `product_complete` | Learner completes an entire product |

### Badge Icon

Use the **MediaPicker** to upload a badge icon from the Media Library.

### Bulk Import via JSON

Click **Import JSON** on the badges list page:

```json
{
  "badges": [
    {
      "title": "Risk Champion",
      "badgeKey": "risk-champion",
      "description": "Awarded for completing all risk modules",
      "rules": [
        { "ruleType": "product_complete", "ruleParams": { "productId": "uuid-here" } }
      ]
    }
  ]
}
```

A preview dialog shows all badges and their rules before import.

---

## 13. Media Library

**Route:** `/cms/media` | **Access:** Author+

### Overview

The Media Library is LearnHub's **Digital Asset Management (DAM)** system. All media files — images, videos, documents, SCORM packages — are stored here and can be referenced from any content entity via the MediaPicker.

### Features

| Feature | Description |
|---------|-------------|
| **Grid/List View** | Toggle between visual grid and compact list |
| **Folder Hierarchy** | Create folders for organized storage; breadcrumb navigation |
| **Category Filter** | Filter by: Images, Videos, Documents, SCORM, Other |
| **Search** | Full-text search across asset names |
| **Multi-file Upload** | Upload up to 10 files at once, max 100MB per file |
| **Asset Details** | View/edit metadata: name, alt text, caption, tags, file size |

### Uploading Files

1. Click **Upload** or drag-and-drop files into the upload area
2. The **ObjectUploader** handles the upload via pre-signed URLs
3. Once uploaded, assets appear in the current folder
4. Click an asset to view details and edit metadata

### Folder Management

1. Click **New Folder** to create a sub-folder
2. Click folder names to navigate into them
3. Use the breadcrumb trail to navigate back up

### Using MediaPicker (Throughout CMS)

The **MediaPicker** component appears throughout the CMS wherever media is needed:
- Product thumbnails
- Unit editor (images, videos, documents)
- Simulation step screenshots
- Badge icons
- Certificate templates

Click the MediaPicker button → browse/search the Media Library → select an asset → it's linked to the content.

---

## 14. Taxonomy Management

**Route:** `/cms/taxonomy` | **Access:** Admin, BU Admin

### Overview

Taxonomy provides the classification framework for organizing and discovering content. It has four categories managed through a **4-tab interface**.

### Topics

Topics categorize content by subject area.

| Field | Description |
|-------|-------------|
| Name | Topic display name (e.g., "Machine Learning") |
| Description | Brief description |

Topics can be linked to **Products** and **Units** for filtering and discovery.

### Skills

Skills represent competencies that learners develop.

| Field | Description |
|-------|-------------|
| Name | Skill name (e.g., "Python Programming") |
| Description | Skill description |
| Category | Link to a Skill Category |

Skills are linked to **Units** — when a learner completes a unit, they develop the associated skills.

### Role Personas

Personas represent target audience roles.

| Field | Description |
|-------|-------------|
| Name | Role name (e.g., "Business Analyst") |
| Description | Role description |

Personas are linked to **Products** to indicate target audience.

### Skill Categories

Skill Categories group related skills.

| Field | Description |
|-------|-------------|
| Name | Category name (e.g., "Programming Languages") |
| Description | Category description |

---

## 15. Knowledge Base

**Route:** `/cms/knowledge` | **Access:** Author+

### Overview

The Knowledge Base manages supplementary content — FAQs, Glossary terms, and Feature descriptions — that can be linked to Products and Units.

### FAQs

- **Create:** Add question and answer pairs
- **Display:** Shown in accordion format
- **Linking:** FAQs can be linked to Products and Units
- **Editing:** Inline edit dialog for question and answer text
- **Deleting:** Delete individual FAQ entries

### Glossary

- **Create:** Add term and definition pairs
- **Editing/Deleting:** Inline edit and delete controls

### Features

- **Create:** Add feature title and description
- **Linking:** Features can be linked to Products via the product detail page
- **Editing/Deleting:** Standard inline controls

---

## 16. Content Workflow & Publishing

### Status Lifecycle

All content entities (Products, Modules, Units, Paths, Assessments, Certifications, Badges) follow this workflow:

```
Draft → In Review → Published → Archived
  ↑                      ↓
  └──────────────────────┘ (Unpublish back to Draft)
```

### StatusWorkflow Component

On every detail page, the **StatusWorkflow** component shows:
- Current status as a colored badge
- Available transition buttons based on your role:

| Transition | Who Can Do It |
|-----------|---------------|
| Draft → In Review | Author, Editor, Approver, Owner |
| In Review → Published | Publisher, Owner |
| Published → Archived | Publisher, Owner |
| Any → Draft | Owner (reset) |
| Quick Publish (Draft → Published) | Owner (skips review) |

### Workflow Events

Every status transition is logged as a **Workflow Event** in the audit trail (see Section 21).

---

## 17. Comments & Collaboration

### Threaded Comments

Every content detail page includes a **CommentsPanel** for team collaboration:

| Feature | Description |
|---------|-------------|
| **Add Comment** | Type a comment and submit |
| **Reply** | Reply to existing comments (threaded) |
| **Resolve** | Mark a comment thread as resolved |
| **Comment Count** | Badge shows unresolved comment count |

### Typical Review Flow

1. **Author** finishes content and changes status to **In Review**
2. **Reviewer** opens the content, reads it, and adds comments
3. **Author** addresses feedback and replies to comments
4. **Reviewer** resolves addressed comments
5. **Approver** reviews and approves (moves to published or sends back)

---

## 18. Content Scheduling

### Schedule Publish/Unpublish

On content detail pages, the **SchedulePanel** allows you to set future dates for automatic status transitions:

| Action | Description |
|--------|-------------|
| **Schedule Publish** | Set a date/time for content to automatically go live |
| **Schedule Unpublish** | Set a date/time for content to be automatically archived |

This is useful for:
- Time-sensitive compliance content
- Seasonal training programs
- Coordinated launch events

---

## 19. Version History

### Content Versioning

LearnHub tracks version snapshots of content entities. Access version history from the content detail page.

| Feature | Description |
|---------|-------------|
| **Version List** | Shows all saved versions with timestamps |
| **Version Snapshot** | View the full state of the content at that point in time |
| **Compare** | See what changed between versions |

Versions are created automatically on status transitions and manual saves.

---

## 20. CMS Settings & Configuration

**Route:** `/cms/settings` | **Access:** Admin

### Profile Tab
- Edit your display name, email, and username
- Change your password (current + new password form)
- Upload avatar

### Notifications Tab
- Toggle email notifications for:
  - Content published
  - Review requests
  - Comment mentions

### System Tab (Admin Only)

Eight configuration panels accessible via clickable cards:

| Setting Category | Key Settings |
|-----------------|--------------|
| **Workflow Settings** | Require approval before publishing, auto-archive after N days |
| **Permissions** | Default content role for new users |
| **Content Schema** | Enable/disable content types |
| **Publishing Settings** | Default publish behavior |
| **Assessment Defaults** | Default shuffle, time limits, attempt limits |
| **Credential Settings** | Certification expiry enabled, default validity period |
| **Media Library Settings** | Max upload size, allowed file types |
| **Review Process Settings** | Number of required reviewers, auto-assign reviewers |

---

## 21. Workflow Log & Audit Trail

**Route:** `/cms/workflow` | **Access:** Admin, BU Admin

### Overview

The Workflow Log provides a chronological audit trail of all content status transitions across the CMS.

### Log Entry Details

| Field | Description |
|-------|-------------|
| Entity | Product/Module/Unit/Path/Assessment name |
| Entity Type | Type badge (Product, Module, etc.) |
| From Status | Previous status |
| To Status | New status |
| Changed By | User who made the transition |
| Timestamp | When the transition occurred |
| Notes | Optional comments on the transition |

### Use Cases
- Compliance auditing ("Who published this content and when?")
- Review tracking ("How long did the review process take?")
- Process improvement ("Which content gets stuck in review longest?")

---

## 22. Persona-Specific Walkthroughs

### 22.1 Content Author Workflow

**Role:** Author | **CMS Menus:** Dashboard, Products, Modules, Units, Paths, Assessments, Media, SimStudio

**Daily tasks:**

1. **Create content structure:**
   - Go to Products → Create a product
   - Go to Modules → Create modules for your product
   - Go to Units → Create individual learning units

2. **Build content:**
   - Open a unit → Click **Edit Content**
   - Add content blocks: Text, Video, Image, Code, Quiz
   - Use the MediaPicker to add images and videos from the Media Library

3. **Link everything together:**
   - Product detail → Link Modules
   - Module detail → Link Units (set order)
   - Unit detail → Link Assessments, Skills, Topics

4. **Submit for review:**
   - Change status from Draft → In Review on each entity

5. **Address feedback:**
   - Check CommentsPanel for reviewer comments
   - Make changes and reply to comments
   - Re-submit if needed

### 22.2 Content Reviewer Workflow

**Role:** Reviewer | **Focus:** Review and comment on content

1. **Check assignments:**
   - Go to CMS Dashboard → Look for "In Review" count
   - Browse Products/Modules/Units filtered by "In Review" status

2. **Review content:**
   - Open the content detail page
   - Read through all blocks, check accuracy and formatting
   - Open the Unit Editor to review individual content blocks

3. **Leave feedback:**
   - Use CommentsPanel to leave specific feedback
   - Note issues, suggestions, and required changes

4. **Resolve comments:**
   - Once the author addresses your feedback, mark comments as resolved

### 22.3 Content Approver Workflow

**Role:** Approver | **Focus:** Approve content for publishing

1. **Review submissions:**
   - Open content items in "In Review" status
   - Check that all reviewer comments are resolved
   - Validate content quality and compliance

2. **Approve or reject:**
   - If approved: Content stays in "In Review" for the Publisher to publish
   - If rejected: Add comments explaining why, and the author revises

### 22.4 Publisher Workflow

**Role:** Publisher | **Focus:** Push approved content to live

1. **Check approved content:**
   - Open content items in "In Review" status that have been approved

2. **Publish:**
   - Click the status transition button: In Review → Published
   - Optionally schedule a publish date via SchedulePanel

3. **Archive when needed:**
   - Change status: Published → Archived for outdated content

### 22.5 Product Owner Workflow

**Role:** Owner | **Focus:** Full lifecycle management

**Unique Owner capabilities:**
- Delete products and content
- Assign content roles to team members
- Quick-publish (bypass review)
- Reset status back to Draft

**Typical month:**

1. **Plan content:**
   - Create Product structure with Modules and Paths
   - Assign Authors to create Units

2. **Assign roles (via Admin Console):**
   - Go to Admin → Content Roles
   - Assign Author role to content creators for this product
   - Assign Reviewer role to subject matter experts
   - Assign Publisher role to the release manager

3. **Oversee review:**
   - Monitor CommentsPanel across content
   - Resolve escalated issues

4. **Manage certifications and badges:**
   - Create Certification with completion rules
   - Create Badges for milestone achievements

5. **Build simulations:**
   - Use SimStudio to create interactive walkthroughs
   - Link simulations to Units as graded or practice content

### 22.6 CMS Administrator Workflow

**Role:** Super Admin | **Focus:** System configuration and oversight

1. **Set up taxonomy:**
   - Go to Taxonomy → Create Topics, Skills, Personas, Skill Categories
   - These become available for Authors to tag content

2. **Configure settings:**
   - CMS Settings → System tab
   - Set workflow, publishing, assessment, and media defaults

3. **Manage roles:**
   - Admin Console → Content Roles → Assign per-product roles
   - Admin Console → System Roles → Assign system-level access

4. **Monitor audit trail:**
   - Workflow Log → Review all status transitions
   - Verify compliance requirements are met

5. **Manage media library:**
   - Create folder structure
   - Set upload policies in CMS Settings

---

## 23. JSON Import Guides

### 23.1 Assessment Import Format

```json
{
  "title": "Compliance Assessment Q1 2026",
  "assessmentKey": "compliance-q1-2026",
  "type": "exam",
  "timeLimitMins": 60,
  "passScorePercent": 75,
  "maxAttempts": 3,
  "shuffleQuestions": true,
  "shuffleOptions": true,
  "description": "Quarterly compliance certification exam",
  "questions": [
    {
      "questionText": "Which regulation governs data privacy in the EU?",
      "questionType": "multiple_choice",
      "points": 10,
      "explanation": "GDPR (General Data Protection Regulation) is the EU's data privacy law.",
      "options": [
        { "optionText": "GDPR", "isCorrect": true },
        { "optionText": "SOX", "isCorrect": false },
        { "optionText": "HIPAA", "isCorrect": false },
        { "optionText": "PCI-DSS", "isCorrect": false }
      ]
    },
    {
      "questionText": "KYC stands for Know Your Customer.",
      "questionType": "true_false",
      "points": 5,
      "options": [
        { "optionText": "True", "isCorrect": true },
        { "optionText": "False", "isCorrect": false }
      ]
    },
    {
      "questionText": "What does AML stand for?",
      "questionType": "short_answer",
      "points": 5,
      "explanation": "Anti-Money Laundering"
    }
  ]
}
```

### 23.2 Badge Import Format

```json
{
  "badges": [
    {
      "title": "Risk Champion",
      "badgeKey": "risk-champion",
      "description": "Awarded for completing all risk management modules",
      "rules": [
        {
          "ruleType": "product_complete",
          "ruleParams": { "productId": "<product-uuid>" }
        }
      ]
    },
    {
      "title": "Quiz Master",
      "badgeKey": "quiz-master",
      "description": "Passed 10 assessments with 90%+ score",
      "rules": [
        {
          "ruleType": "assessment_pass",
          "ruleParams": { "assessmentId": "<assessment-uuid>" }
        }
      ]
    }
  ]
}
```

**Supported formats:** Single badge object, array of badges, or `{ "badges": [...] }` wrapper.

---

## 24. Appendix — Content Architecture Reference

### Entity Relationships

```
Product ──┬── has many Modules (ordered, via cms_product_modules)
           │     └── has many Units (ordered, via cms_module_units)
           │           ├── has many Content Blocks (ordered, text/video/image/code/quiz/doc/embed)
           │           ├── linked to Assessments (via cms_unit_assessments)
           │           ├── linked to Simulations (via simulation_unit_links)
           │           ├── linked to Skills (via cms_unit_skills)
           │           ├── linked to Topics (via cms_unit_topics)
           │           ├── linked to FAQs (via cms_unit_faqs)
           │           └── has Prerequisites (via cms_unit_prerequisites)
           │
           ├── has many Paths (ordered, via cms_product_paths)
           │     ├── has many Units (ordered, via cms_learning_path_units)
           │     └── linked to Assessments (via cms_path_assessments, pass-required)
           │
           ├── linked to Topics (via cms_product_topics)
           ├── linked to Personas (via cms_product_personas)
           ├── linked to FAQs (via cms_product_faqs)
           └── linked to Features (via cms_product_features)

Certifications ── has Rules (assessment_pass, unit_complete, path_complete, product_complete)
Badges ── has Rules (same rule types as certifications)
Simulations ── has Steps ── has Hotspots (click/type/select/drag)
```

### CMS Database Tables (35 tables)

| Table | Purpose |
|-------|---------|
| `cms_tenants` | Multi-tenant support |
| `cms_assets` | Media library assets |
| `cms_products` | Top-level learning products |
| `cms_modules` | Reusable content modules |
| `cms_learning_units` | Atomic content units |
| `cms_product_modules` | Product ↔ Module links (ordered) |
| `cms_module_units` | Module ↔ Unit links (ordered) |
| `cms_unit_blocks` | Content blocks within units |
| `cms_learning_paths` | Guided learning paths |
| `cms_learning_path_units` | Path ↔ Unit links (ordered) |
| `cms_product_paths` | Product ↔ Path links |
| `cms_assessments` | Assessments (quiz/exam/practice/survey) |
| `cms_questions` | Question bank |
| `cms_question_options` | Answer options |
| `cms_assessment_questions` | Assessment ↔ Question links |
| `cms_unit_assessments` | Unit ↔ Assessment links |
| `cms_path_assessments` | Path ↔ Assessment links |
| `cms_certifications` | Certification programs |
| `cms_certification_rules` | Certification requirements |
| `cms_badges` | Achievement badges |
| `cms_badge_rules` | Badge trigger rules |
| `cms_role_personas` | Target audience personas |
| `cms_skill_categories` | Skill category groups |
| `cms_skills` | Learner skills |
| `cms_topics` | Content topics |
| `cms_product_personas` | Product ↔ Persona links |
| `cms_product_topics` | Product ↔ Topic links |
| `cms_unit_topics` | Unit ↔ Topic links |
| `cms_unit_skills` | Unit ↔ Skill links |
| `cms_faqs` | FAQ entries |
| `cms_product_faqs` | Product ↔ FAQ links |
| `cms_unit_faqs` | Unit ↔ FAQ links |
| `cms_unit_prerequisites` | Unit prerequisite links |
| `cms_glossary_terms` | Glossary definitions |
| `cms_features` | Product feature descriptions |
| `cms_product_features` | Product ↔ Feature links |
| `cms_workflow_events` | Workflow audit trail |
| `cms_entity_versions` | Content version snapshots |
| `simulations` | Interactive simulations |
| `simulation_steps` | Simulation step screens |
| `simulation_hotspots` | Interactive hotspot regions |
| `simulation_attempts` | Learner attempt records |
| `simulation_step_results` | Per-step results for analytics |
| `simulation_unit_links` | Simulation ↔ Unit links |

### API Endpoint Summary

| Category | Count | Base Path |
|----------|-------|-----------|
| Product CRUD & linking | 22 | `/api/cms/products` |
| Module CRUD & linking | 10 | `/api/cms/modules` |
| Unit CRUD & linking | 18 | `/api/cms/units` |
| Path CRUD & linking | 12 | `/api/cms/paths` |
| Assessment & Questions | 14 | `/api/cms/assessments`, `/api/cms/questions` |
| Certification & Badges | 12 | `/api/cms/certifications`, `/api/cms/badges` |
| Content Blocks | 4 | `/api/cms/blocks` |
| Taxonomy | 10 | `/api/cms/topics`, `/api/cms/skills`, etc. |
| Knowledge Base | 8 | `/api/cms/faqs`, `/api/cms/glossary`, `/api/cms/features` |
| Media Library | 7 | `/api/cms/assets`, `/api/cms/asset-folders` |
| Workflow & Comments | 8 | `/api/cms/workflow-events`, `/api/cms/comments` |
| SimStudio | 25+ | `/api/simulations` |
| **Total** | **~150** | |

---

*This guide covers all CMS Console functionality as of March 2026. For Admin Console features (user management, organizations, enrollments, reports), see the [Admin Console Guide](admin-console-guide.md). For Learner Portal features, see the [Learner Portal Guide](learner-portal-guide.md).*
