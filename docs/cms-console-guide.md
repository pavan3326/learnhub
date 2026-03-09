# LearnHub - CMS Console Guide

## Overview
The Content Management System (CMS) Console is the heart of content creation in LearnHub. It enables administrators and content creators to build, manage, and publish reusable learning content following enterprise patterns. This guide covers all CMS functionalities in detail.

---

## CMS Philosophy: Reuse-First Design

### Core Principle
Content in LearnHub CMS is designed to be **reusable**. Instead of creating content directly inside courses, you create independent content pieces that can be linked to multiple products, courses, and learning paths.

### Benefits
- **Consistency** - Update once, reflect everywhere
- **Efficiency** - No duplicate content creation
- **Flexibility** - Mix and match content for different audiences
- **Scalability** - Enterprise-ready content architecture

---

## CMS Hierarchy

Understanding the content hierarchy is essential:

```
Products (Top-level containers)
  └── Modules (Grouped content sections)
        └── Units (Individual learning pieces)
              └── Unit Blocks (Content building blocks)
```

### Products
- Similar to courses but more flexible
- Can be sold, licensed, or freely accessed
- Linked to learning paths
- Support compliance tracking

### Modules
- Reusable groupings of related content
- Can belong to multiple products
- Independent versioning
- Support prerequisites

### Units
- Individual pieces of learning content
- Various content types supported
- Assessment integration
- Taxonomy tagging (skills, topics)

### Unit Blocks
- Smallest content elements
- Text, video, image, interactive
- Drag-and-drop ordering
- Media library integration

---

## Accessing the CMS

### Navigation
From the Admin Console sidebar:
1. Click "CMS" to expand the menu
2. Choose a section:
   - Products
   - Modules
   - Units
   - Credentials
   - Taxonomy
   - Knowledge Base

---

## Managing Products

### Product List
View all CMS products with:
- Title and description
- Workflow status (Draft, In Review, Published, Archived)
- Linked modules count
- Last modified date
- Actions (Edit, Preview, Publish)

### Creating a Product

1. Click "Create Product"
2. Enter product details:
   - **Title** - Product name
   - **Description** - Full description (supports rich text)
   - **Category** - Subject classification
   - **Difficulty Level** - Beginner, Intermediate, Advanced
   - **Duration** - Estimated completion time
   - **Thumbnail** - Product image
   - **Compliance Category** - For regulated content (optional)
3. Save as draft

### Product Settings
- **Access Control** - Who can view this product
- **Pricing** - If applicable (free, paid, licensed)
- **Certificate** - Link to credential on completion
- **Prerequisites** - Required products/paths before access

### Linking Modules to Products
1. Open product editor
2. Go to "Modules" tab
3. Click "Add Module"
4. Search existing modules or create new
5. Set module order
6. Save changes

---

## Managing Modules

### Module List
All CMS modules with:
- Title
- Unit count
- Products using this module
- Status
- Last updated

### Creating a Module

1. Click "Create Module"
2. Enter details:
   - **Title** - Module name
   - **Description** - What learners will learn
   - **Order Index** - Position in parent product
   - **Duration** - Estimated time
3. Save module

### Module Features
- **Reusability** - Link to multiple products
- **Prerequisites** - Require other modules first
- **Version Control** - Track changes over time
- **Review Comments** - Collaborate on content

### Linking Units to Modules
1. Open module editor
2. Go to "Units" tab
3. Click "Add Unit"
4. Select existing units or create new
5. Arrange order via drag-and-drop
6. Save

---

## Managing Units

### Unit List
All content units with:
- Title and type
- Parent module(s)
- Status
- Taxonomy tags
- Last modified

### Creating a Unit

1. Click "Create Unit"
2. Configure:
   - **Title** - Unit name
   - **Type** - Content type (see below)
   - **Description** - Unit summary
   - **Duration** - Time to complete
   - **Skills** - Related skills (taxonomy)
   - **Topics** - Subject tags (taxonomy)
3. Add content blocks
4. Save

### Unit Types
| Type | Description | Use Case |
|------|-------------|----------|
| **Lesson** | Standard learning content | Teaching concepts |
| **Video** | Video-centric content | Demonstrations, lectures |
| **Reading** | Text-based content | Articles, documentation |
| **Quiz** | Assessment unit | Knowledge checks |
| **Interactive** | Hands-on activities | Simulations, exercises |
| **Discussion** | Forum-linked unit | Peer learning |

### Unit Prerequisites
Set requirements before a unit can be accessed:
1. Open unit settings
2. Go to "Prerequisites" tab
3. Add required units
4. Configure:
   - Must complete specific unit
   - Must achieve minimum score
   - Must spend minimum time

---

## Unit Blocks

### What are Unit Blocks?
Unit blocks are the building blocks of content. A unit can contain multiple blocks arranged in sequence.

### Block Types

#### Text Block
- Rich text editor
- Formatting options (bold, italic, headers)
- Lists, tables, code blocks
- Link embedding

#### Video Block
- Upload video file
- Embed from URL (YouTube, Vimeo)
- Transcript support
- Chapter markers
- Playback settings

#### Image Block
- Upload from computer
- Select from Media Library
- Alt text for accessibility
- Caption support
- Size/alignment options

#### Audio Block
- Upload audio file
- Player controls
- Transcript option

#### Document Block
- Embed PDF
- Download option
- Inline viewer

#### Interactive Block
- Embed external content (H5P, SCORM)
- iFrame support
- Custom HTML

#### Assessment Block
- Inline quiz questions
- Immediate feedback
- Progress gate (must answer to continue)

### Working with Blocks

#### Adding Blocks
1. Open unit editor
2. Click "Add Block"
3. Select block type
4. Configure content
5. Save

#### Reordering Blocks
- Drag and drop blocks
- Use up/down arrows
- Changes save automatically

#### Editing Blocks
- Click on any block to edit
- Make changes
- Click outside to save

#### Deleting Blocks
- Hover over block
- Click delete icon
- Confirm deletion

---

## Auto-Duration Computation

LearnHub includes a **Smart Duration Engine** that automatically computes estimated completion times for units, modules, and products based on their content blocks.

### How It Works
The engine analyses each block in a unit and calculates reading/viewing time using human-paced constants:

| Block Type | Calculation Method |
|------------|--------------------|
| **Text / Rich Text** | Word count ÷ 200 WPM reading speed |
| **Code** | Word count ÷ 80 WPM (slower technical reading) |
| **Callout / Accordion / Tabs** | Word count ÷ 150 WPM + interaction overhead |
| **Video** | Actual video duration from metadata |
| **Audio** | Actual audio duration from metadata |
| **Quiz / Assessment** | 1.5 minutes per question |
| **SCORM** | 2 minutes per slide |
| **Image / Document / File / Embed** | Fixed 1-minute viewing time |

A **1.5× buffer multiplier** is applied to account for re-reading, pausing, and note-taking. The final result is rounded up to the nearest 5 minutes (minimum 5 minutes).

### Cascade Roll-Up
Durations cascade automatically through the content hierarchy:

1. **Unit duration** = sum of block-level durations (with buffer)
2. **Module duration** = sum of all child unit durations
3. **Product duration** = sum of all child module durations

When a unit's duration changes, the engine automatically recalculates all parent modules that include that unit, and then all products that include those modules.

### Auto-Trigger on Block Changes
The duration engine runs automatically whenever content blocks are modified:
- **Block created** — unit duration recalculated and cascaded
- **Block updated** — unit duration recalculated and cascaded
- **Block deleted** — unit duration recalculated and cascaded

This ensures estimated durations are always up-to-date without manual intervention.

### Using the Auto Button
You can also manually trigger duration computation:
1. Open a **unit**, **module**, or **product** detail page
2. Find the **"Auto"** button (calculator icon) next to the "Est. Duration" field
3. Click it to open the duration computation dialog
4. Review the breakdown:
   - **Units**: shows per-block analysis (block title, type, raw minutes)
   - **Modules**: shows per-unit rollup
   - **Products**: shows per-module rollup
5. Compare current duration vs. computed duration
6. Click **"Apply"** to save the computed value
7. The cascade automatically updates parent entities

---

## Content Workflow

### Workflow States

| State | Description | Visibility |
|-------|-------------|------------|
| **Draft** | Work in progress | Creators only |
| **In Review** | Awaiting approval | Reviewers |
| **Published** | Live content | All learners |
| **Archived** | Retired content | Admins only |

### Moving Through Workflow

#### Draft → In Review
1. Complete all content
2. Click "Submit for Review"
3. Add review notes (optional)
4. Assign reviewer (optional)

#### In Review → Published
1. Reviewer examines content
2. Adds review comments
3. Approves or requests changes
4. If approved, click "Publish"

#### Published → Archived
1. Content is no longer needed
2. Click "Archive"
3. Content removed from learner view
4. Data preserved for records

### Review Comments
Collaborate during review:
- Add comments to specific blocks
- Tag reviewers
- Request changes
- Resolve comments
- Track comment history

---

## Content Versioning

### How Versioning Works
LearnHub automatically snapshots every CMS entity **on each workflow transition** (e.g., Draft → In Review, In Review → Published, Published → Archived). Each snapshot captures:

- **Title, description, and metadata** (category, difficulty, compliance, etc.)
- **Status before and after** the transition
- **Full JSONB payload** of the entity at that moment
- **Version number** (auto-incremented per entity)
- **Author and timestamp**

Versioning applies to all CMS entity types:
- Products
- Modules
- Units
- Learning Paths
- Assessments
- Certifications

### Viewing Version History
1. Open any CMS entity detail page (product, module, unit, etc.)
2. Scroll to the **Version History** panel at the bottom of the page
3. Expand the panel to see all snapshots listed chronologically
4. Each entry shows:
   - Version number (e.g., v1, v2, v3)
   - Workflow transition that triggered the snapshot (e.g., "draft → in_review")
   - Timestamp of the snapshot
   - Author who made the change

### Comparing Versions
1. In the Version History panel, expand any version entry
2. A **side-by-side diff** displays automatically, comparing that version with the current state
3. Changed fields are highlighted:
   - **Green** — added or new values
   - **Red** — removed or replaced values
4. Only fields that differ are shown, making it easy to spot changes

### Restoring a Previous Version
1. In the Version History panel, find the desired version
2. Click the **"Restore this version"** button
3. A confirmation dialog appears warning that this will overwrite the current entity data
4. Confirm to restore — the entity is updated to match the snapshot
5. A **new version snapshot** is automatically created to record the restore action, ensuring full reversibility

> **Tip:** Restoring a version is non-destructive. The restore itself is versioned, so you can always undo a restore by restoring an even earlier snapshot.

---

## Content Scheduling

### Schedule Publishing
Automatically publish content at a future date:
1. Complete content in draft
2. Click "Schedule Publish"
3. Set date and time
4. Content publishes automatically

### Schedule Expiration
Remove content after a date:
1. Open published content
2. Click "Schedule Archive"
3. Set expiration date
4. Content archives automatically

### Viewing Scheduled Content
- Dashboard shows upcoming publications
- Calendar view of content schedule
- Notifications before events

---

## Credentials in CMS

### Certifications

#### Creating a Certification
1. Go to CMS > Credentials > Certifications
2. Click "Create Certification"
3. Configure:
   - **Name** - Certificate title
   - **Description** - What it represents
   - **Template** - Visual design
   - **Validity Period** - If expires
   - **Signature** - Authorized signer

#### Certificate Templates
- Default templates available
- Custom branding options
- Dynamic fields:
  - {{learner.name}}
  - {{course.title}}
  - {{date.issued}}
  - {{certificate.number}}

#### Issuance Rules
Define automatic issuance:
1. Go to "Rules" tab
2. Add rule:
   - **Trigger**: Product/path completion
   - **Condition**: Score threshold (optional)
   - **Action**: Issue certificate
3. Save rule

### Badges

#### Creating a Badge
1. Go to CMS > Credentials > Badges
2. Click "Create Badge"
3. Configure:
   - **Name** - Badge title
   - **Key** - Unique identifier (used in automation rules)
   - **Description** - Achievement description
   - **Icon** - Badge image
   - **Color** - Badge color theme
   - **Priority** - Tier level (see below)
   - **Criteria** - Earning requirements

#### Badge Priority Tiers
Badges are organized into priority tiers for display ordering and importance:

| Tier | Priority | Use Case | Examples |
|------|----------|----------|----------|
| **P0** | Critical | Regulatory / compliance milestones | Licensing exam passed, compliance certification |
| **P1** | High | Major learning achievements | Product mastery, path completion |
| **P2** | Medium | Engagement & progress milestones | 7-day streak, first module completed |
| **P3** | Low | Fun / social achievements | First comment, profile completed |

#### Badge Criteria Types
- **Completion** - Finish specific content (product, module, unit, or path)
- **Score** - Achieve minimum score on an assessment
- **Streak** - Consecutive days of learning activity
- **Engagement** - Forum participation, comments, reviews
- **Speed** - Complete content within time targets
- **Custom** - Rule-based criteria with arbitrary conditions

#### Viewing Issued Badges
- List of all issued badges
- Filter by badge type, user, date, priority tier
- Revoke if necessary

#### Badge Audit Trail
Every badge action is recorded in the system audit trail:
- **Issuance** — when, to whom, which criteria triggered it, by which rule
- **Revocation** — reason, who revoked, timestamp
- **Display** — badge visibility changes

Admins can review the full badge audit from the Admin Console > Activity Logs section.

---

## Taxonomy System

### Skills
Define learnable skills:
1. Go to CMS > Taxonomy > Skills
2. Create skill categories
3. Add individual skills
4. Link to units and products

### Topics
Organize by subject matter:
1. Go to CMS > Taxonomy > Topics
2. Create topic hierarchy
3. Tag content with topics
4. Enable catalog filtering

### Role Personas
Target audience definitions:
1. Go to CMS > Taxonomy > Personas
2. Create personas (e.g., "Sales Manager")
3. Link relevant content
4. Enable personalized recommendations

### Using Taxonomy
When creating content:
1. Open unit or product
2. Go to "Taxonomy" tab
3. Select relevant skills, topics, personas
4. Save

Benefits:
- Better search results
- Improved recommendations
- Catalog filtering
- Skill tracking

---

## Knowledge Base

### FAQs

#### Creating FAQs
1. Go to CMS > Knowledge Base > FAQs
2. Click "Add FAQ"
3. Enter:
   - Question
   - Answer (rich text)
   - Category
   - Related content links
4. Save

#### FAQ Categories
Organize FAQs by topic:
- Getting Started
- Technical Support
- Account Management
- Content Questions

### Glossary

#### Creating Glossary Terms
1. Go to CMS > Knowledge Base > Glossary
2. Click "Add Term"
3. Enter:
   - Term
   - Definition
   - Related terms
4. Save

#### Contextual Display
Glossary terms appear automatically:
- Hover tooltips in content
- Highlighted terminology
- Click to expand definition

---

## Media Library Integration

### Uploading Media
1. Go to CMS > Media Library
2. Click "Upload"
3. Select files
4. Add metadata (title, tags)
5. Upload completes to cloud storage

### Using Media in Content
When adding blocks:
1. Click "Insert Media"
2. Browse Media Library
3. Search by name or tag
4. Select and insert

### Media Organization
- Create folders
- Tag for easy search
- Filter by type (image, video, document)
- View usage (where media is used)

---

## Learning Paths

### Concept
A Learning Path is a **guided sequence of learning units** designed to take a learner through a structured curriculum. Unlike modules (which group content), paths define a **progression order** with optional assessment gates.

Examples:
- "Risk Analyst Certification" — 8 units in sequence with a final assessment gate
- "New Hire Onboarding Trail" — 5 units, each building on the previous

### Creating a Path
1. Navigate to **CMS > Learning Paths**
2. Click **Create Path**
3. Enter Title, Path Key, Description, and Learning Objective
4. Add units to the path and arrange in progression order (↑/↓ buttons)
5. Optionally link assessments with pass-required gates
6. Submit for review → Publish

### AI Learning Path Builder

The **AI Learning Path Builder** (powered by Google Gemini) provides three intelligent modes for creating and managing learning paths:

#### Mode 1: Goal-Driven Generation
1. Click **AI Path Builder** (Sparkles icon) on the Paths page
2. Select the **Goal-Driven** tab
3. Describe the learning outcome (e.g., "Prepare analysts for hedge fund operations")
4. Optionally set max duration and max units
5. AI analyzes all published units — their topics, skills, difficulty, and content — and selects the optimal sequence
6. Review the suggestion: unit list with relevance scores, difficulty progression, gap warnings, skills/topics coverage
7. Toggle **Generate Badge** to auto-create a completion badge
8. Click **Accept & Create** to save the path (and badge if enabled)

#### Mode 2: Auto-Cluster
1. Select the **Auto-Cluster** tab
2. Click **Analyze Content** — AI groups all published units into 2–5 thematic learning paths
3. Each cluster shows title, description, unit count, estimated duration, and difficulty range
4. Click a cluster card to drill into the full review panel
5. Accept individual clusters as new learning paths

#### Mode 3: Extend Existing Path
1. Open an existing path's detail page
2. Click the **AI Extend** button
3. AI identifies candidate units that complement the path's theme but aren't yet included
4. Review the expanded unit list and accept

### AI Prerequisite Inference

Click **Infer Prerequisites** (GitBranch icon) on the Paths page to let AI analyze topic/skill overlaps and difficulty progression across all published units. The system:
- Suggests which units should be completed before others
- Shows confidence scores (green ≥80%, amber ≥60%, red <60%)
- Pre-selects high-confidence suggestions (≥70%)
- Lets you selectively apply prerequisites to units

---

## Studio Import

### Overview
Studio Import enables CMS authors to pull content directly from **LMS Video Studio** — the companion content creation platform — and automatically generate the full LearnHub learning hierarchy (unit, assessment, badge, SCORM package) within an existing product and module. This eliminates the need to manually recreate learning content that was already authored in Studio.

### What Gets Imported
Each Studio project export contains:

| Content | How It's Used in LearnHub |
|---------|--------------------------|
| **SCORM Package** | Downloaded and registered as a SCORM learning unit |
| **Learning Objectives** | Mapped to the unit's learning objectives field |
| **Key Terms** | Stored as unit glossary terms (term + definition pairs) |
| **Narration Text** | Stored as unit intro content (with `[Slide N]` markers) |
| **Assessment Questions** | Created as a linked CMS assessment with question options |
| **Project Metadata** | Used for unit title, description, and duration |

### AI-Powered Enrichment
During import, LearnHub's AI (Google Gemini) automatically generates:
- **Taxonomy** — Suggested skills, topics, and role personas based on the content
- **Badge** — A recommended badge definition with name, description, criteria, tier, and icon

Authors can review and override all AI suggestions before confirming the import.

### How to Use Studio Import

#### Step 1: Select Product & Module
1. Navigate to **CMS > Studio Import** in the sidebar
2. Select an existing **Product** as the import target
3. Select an existing **Module** within that product (or create one first)
4. Click **Next**

#### Step 2: Choose Studio Projects
1. The system fetches all available projects from Studio via the API
2. Each project shows its title, description, slide count, and last updated date
3. Select one or more projects to import
4. Click **Next**

> **Note:** Projects that have already been imported are marked and cannot be re-imported to prevent duplicates.

#### Step 3: Preview & Confirm
For each selected project, a preview panel shows what will be created:

1. **Unit Preview**
   - Title, description, duration
   - Learning objectives extracted from Studio
   - Key terms with definitions

2. **Assessment Preview** (toggleable)
   - Question count and types
   - Individual questions with answer options
   - Pass threshold and time limit settings
   - Toggle off to skip assessment creation

3. **Taxonomy Preview** (toggleable)
   - AI-suggested skills and topics
   - Role persona recommendations
   - Override or adjust before confirming

4. **Badge Preview** (toggleable)
   - AI-generated badge name and description
   - Suggested tier (P0–P3) and criteria
   - Toggle off to skip badge creation

5. Click **Confirm Import** to execute

#### What Happens on Confirm
The system performs these operations in sequence:
1. Downloads the SCORM zip from Studio and registers it as a SCORM asset
2. Creates a new CMS learning unit (type: `scorm`) with the extracted metadata
3. Links the unit to the selected module
4. Creates a CMS assessment with mapped questions (if enabled)
5. Links the assessment to the unit
6. Creates a badge definition (if enabled)
7. Applies taxonomy tags (skills, topics, personas) to the unit (if enabled)
8. Records the import in the `cms_studio_imports` tracking table

### Import History
After imports are completed, view the history at the bottom of the Studio Import page:
- Project title and Studio project ID
- Target product and module
- Created unit, assessment, and badge references
- Import timestamp and status
- Who performed the import

### Question Type Mapping
Studio assessment questions are automatically mapped to LearnHub question types:

| Studio Type | LearnHub Type |
|-------------|---------------|
| `multiple-choice` | `single_choice` |
| `multi-select` | `multi_choice` |
| `true-false` | `true_false` |
| `short-answer` | `short_answer` |
| `fill-in-the-blank` | `fill_blank` |
| `matching` | `matching` |

### Requirements
- **CMS Role**: Requires `cms_author` or `cms_admin` role with `studioImport` entitlement
- **Studio Connection**: The LearnHub server must have `STUDIO_API_URL` and `STUDIO_API_KEY` environment variables configured
- **Target Content**: A product and module must already exist before importing — Studio Import creates units within existing containers

### Tips
- **Review AI suggestions carefully** — The taxonomy and badge generation is AI-powered and may need adjustments for accuracy
- **Use consistent naming** — Studio project titles become unit titles; rename in Studio before importing if needed
- **Check question mapping** — Review the assessment preview to ensure questions imported correctly, especially for matching and fill-in-the-blank types
- **One import per project** — Each Studio project can only be imported once to a given product/module to prevent duplicates

---

## Best Practices

### Content Creation
1. **Plan first** - Outline before building
2. **Keep it modular** - Small, reusable pieces
3. **Consistent formatting** - Use templates
4. **Accessibility** - Alt text, captions, transcripts
5. **Mobile-friendly** - Test on different devices

### Workflow Management
1. **Use drafts liberally** - Save often
2. **Meaningful review comments** - Be specific
3. **Test before publishing** - Preview as learner
4. **Version notes** - Document major changes

### Taxonomy Usage
1. **Be consistent** - Use existing tags before creating new
2. **Don't over-tag** - 3-5 relevant tags per item
3. **Review periodically** - Clean up unused tags

### Media Management
1. **Optimize files** - Compress images and videos
2. **Descriptive names** - Use clear file names
3. **Tag everything** - Improve searchability
4. **Clean up unused** - Remove orphaned files

---

## Troubleshooting

### Content Not Appearing
- Check workflow status (must be Published)
- Verify learner permissions
- Clear browser cache

### Media Upload Failing
- Check file size limits
- Verify supported formats
- Check storage quota

### Version History Missing
- Versions saved on major actions
- Check if auto-save is enabled

### Review Comments Not Sending
- Verify reviewer has access
- Check notification settings

---

## Keyboard Shortcuts

| Action | Shortcut |
|--------|----------|
| Save | Ctrl/Cmd + S |
| Bold text | Ctrl/Cmd + B |
| Italic text | Ctrl/Cmd + I |
| Add link | Ctrl/Cmd + K |
| Undo | Ctrl/Cmd + Z |
| Redo | Ctrl/Cmd + Shift + Z |

---

## Glossary of CMS Terms

| Term | Definition |
|------|------------|
| **Product** | Top-level content container, like a course |
| **Module** | Grouping of related units |
| **Unit** | Individual learning content piece |
| **Unit Block** | Single content element within a unit |
| **Workflow** | Content state (draft, review, published, archived) |
| **Taxonomy** | Classification system (skills, topics, personas) |
| **Credential** | Certificate or badge earned on completion |
| **Knowledge Base** | FAQs and glossary terms |

---

*Last Updated: January 2026*
