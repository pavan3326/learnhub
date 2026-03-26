# Instructor Console — Screen Documentation

> 8 routes | Role: `instructor` | Prefix: `/instructor/*`

## Routes

| Route | Component | Purpose |
|-------|-----------|---------|
| `/instructor` | `pages/instructor/dashboard.tsx` | Instructor dashboard: upcoming sessions, stats |
| `/instructor/sessions` | `pages/instructor/sessions.tsx` | My sessions list (ILT/VILT) |
| `/instructor/sessions/:id` | `pages/instructor/session-detail.tsx` | Session details: attendance, materials |
| `/instructor/attendance/:id` | `pages/instructor/attendance.tsx` | Attendance marking for a session |
| `/instructor/gradebook` | `pages/instructor/gradebook.tsx` | Learner submissions & grading |
| `/instructor/materials` | `pages/instructor/materials.tsx` | Upload/manage training materials |
| `/instructor/feedback` | `pages/instructor/feedback.tsx` | View feedback received from learners |
| `/instructor/profile` | `pages/instructor/profile.tsx` | Instructor profile & certifications |

## Key Screens

### Dashboard (`/instructor`)
- **Upcoming sessions**: next 7-day view with session cards
- **Quick stats**: total sessions, avg attendance, avg feedback score
- **Action items**: pending attendance, ungraded submissions

### Session Detail (`/instructor/sessions/:id`)
- **Session info**: date, time, location/link, product, module
- **Attendee list**: enrolled learners with status
- **Materials**: linked documents, presentation uploads
- **Quick actions**: mark attendance, download roster

### Gradebook (`/instructor/gradebook`)
- **Submission queue**: pending review, graded, all
- **Inline grading**: score entry with comments
- **Filters**: by product, module, date range

## Navigation Menu

```
📊 Dashboard           → /instructor
📅 My Sessions         → /instructor/sessions
📋 Gradebook           → /instructor/gradebook
📁 Materials           → /instructor/materials
💬 Feedback            → /instructor/feedback
👤 Profile             → /instructor/profile
```
