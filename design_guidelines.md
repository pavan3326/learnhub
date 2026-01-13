# LMS Design Guidelines

## Design Approach
**Selected System**: Material Design 3 adapted for enterprise learning
**Rationale**: Information-dense application requiring strong visual hierarchy, data visualization, and consistent patterns across learner, instructor, and admin consoles.

**Key Principles**:
- Clarity over decoration: Content and progress visibility paramount
- Purposeful elevation: Cards and surfaces guide attention
- Progressive disclosure: Complexity revealed as needed
- Role-based consistency: Shared patterns across all consoles

---

## Typography

**Font Family**: 
- Primary: Inter (via Google Fonts)
- Monospace: JetBrains Mono (for data/stats)

**Scale**:
- Page Headers: text-3xl font-bold (learner portal), text-4xl font-bold (admin/instructor dashboards)
- Section Headers: text-2xl font-semibold
- Card Titles: text-lg font-semibold
- Body: text-base (16px)
- Secondary/Meta: text-sm text-gray-600
- Data Labels: text-xs uppercase tracking-wide font-medium

---

## Layout System

**Spacing Primitives**: Use Tailwind units of **2, 4, 6, 8, 12, 16**
- Component internal padding: p-4 or p-6
- Section spacing: mb-8 or mb-12
- Card gaps: gap-6
- Page padding: p-6 (mobile), p-8 (desktop)

**Grid Structure**:
- Sidebar: 256px fixed width (w-64)
- Content area: flex-1 with max-w-7xl container
- Dashboard cards: grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6
- Tables: Full width with horizontal scroll on mobile

---

## Core Components

### Navigation
**Left Sidebar** (all consoles):
- Logo/org name at top (h-16)
- Role-based menu items with icons (Heroicons)
- Active state: bg-blue-50 with left border-l-4 border-blue-600
- Collapsed state on mobile (hamburger menu)

**Top Bar**:
- Search input (max-w-md)
- Notification bell with badge
- Profile dropdown (avatar + name)
- Breadcrumbs below top bar (text-sm with chevron separators)

### Cards & Surfaces
**Course/Unit Cards**:
- Elevated shadow (shadow-md hover:shadow-lg)
- Header image/thumbnail (aspect-ratio-16/9) with overlay gradient
- Progress indicator (circular or linear progress bar)
- Status chip (top-right corner: "In Progress", "Completed", "Overdue")
- Footer: CTA button + metadata (duration, due date)

**Dashboard KPI Tiles**:
- Clean white cards with subtle border
- Large number (text-3xl font-bold)
- Label below (text-sm text-gray-600)
- Small trend indicator (arrow icon + percentage)
- Grid layout: 2x2 on mobile, 4x1 on desktop

**Data Tables**:
- Sticky header (bg-gray-50)
- Zebra striping (even rows bg-gray-50)
- Row hover: bg-blue-50
- Action buttons in rightmost column
- Sort indicators in headers
- Pagination at bottom

### Progress Indicators
**Types Needed**:
- Circular progress (course overview): stroke-width-8, size w-24 h-24
- Linear bars (tables/cards): h-2 rounded-full
- Status chips: Pill-shaped badges with dot indicator
  - In Progress: bg-blue-100 text-blue-800
  - Completed: bg-green-100 text-green-800
  - Not Started: bg-gray-100 text-gray-800
  - Overdue: bg-red-100 text-red-800

### Forms & Inputs
- Input fields: border rounded-lg p-3 focus:ring-2 focus:ring-blue-500
- Labels: text-sm font-medium mb-2
- Field groups: space-y-4
- Required indicator: Red asterisk
- Filters: Horizontal toolbar with dropdowns and search

### Lesson Viewer Layout
**Three-Column**:
- Left sidebar (w-64): Lesson tree navigation, collapsible modules
- Center (flex-1): Content renderer with max-w-4xl
- Right sidebar (w-80): Progress panel, resources, notes

**Content Block Styling**:
- Rich text: max-w-prose with generous line-height (1.7)
- Videos: aspect-ratio-16/9 with custom controls
- Callouts: Bordered cards with icon (info/warning/tip)
- Code blocks: bg-gray-900 with syntax highlighting

### Buttons
- Primary: bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-lg font-semibold
- Secondary: border-2 border-gray-300 hover:border-gray-400
- Ghost: hover:bg-gray-100
- Icon buttons: w-10 h-10 rounded-full

---

## Images

**Hero Images**:
- Learner Dashboard: Inspiring learning-focused hero (students collaborating, modern workspace) - h-64 with gradient overlay
- Course Overview pages: Subject-specific imagery (aspect-ratio-21/9)

**Thumbnails**:
- Course cards: 16:9 placeholder images with course category color overlay
- User avatars: Circular, 40px standard size
- Empty states: Friendly illustrations (undraw.co style)

**Image Placement**:
- Dashboard hero: Top of page below top bar
- Course thumbnails: Top of each card
- Instructor/learner profiles: Avatar in top bar and detail pages

---

## Special Patterns

**Empty States**: 
- Centered illustration (w-64)
- Heading (text-xl font-semibold)
- Description (text-gray-600)
- Primary action button

**Notifications Panel**:
- Slide-over from right (w-96)
- List with icons, timestamps
- Unread badge indicator

**Module Accordions**:
- Chevron icon rotation on expand
- Nested lesson list with indentation (pl-8)
- Completion checkmarks for finished items

**Cohort Tables**:
- Learner rows with expandable detail
- Inline progress bars
- Quick action menus (three-dot)

---

## Icons
**Library**: Heroicons (outline for nav, solid for status indicators)