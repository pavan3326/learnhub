# LearnHub Mobile App — Finalized Tech Stack & Complete User Journey

> **Target**: iOS + Android native app for **learners only**  
> **Framework**: React Native (Expo) — single codebase, App Store + Play Store  
> **Backend**: Existing Express.js API — zero backend changes required

---

## Table of Contents

1. [Finalized Tech Stack](#finalized-tech-stack)
2. [Monorepo Structure](#monorepo-structure)
3. [Complete Learner User Journey](#complete-learner-user-journey)
   - [First Launch & Onboarding](#1-first-launch--onboarding)
   - [Dashboard (Home Tab)](#2-dashboard-home-tab)
   - [Catalog & Discovery (Explore Tab)](#3-catalog--discovery-explore-tab)
   - [Learning Player (Core Experience)](#4-learning-player-core-experience)
   - [Assessment Flow](#5-assessment-flow)
   - [Learning Paths (Paths Tab)](#6-learning-paths-paths-tab)
   - [Achievements & Credentials (Profile Tab)](#7-achievements--credentials-profile-tab)
   - [Offline Mode](#8-offline-mode)
   - [Notifications & Engagement](#9-notifications--engagement)
   - [Bottom Navigation](#10-bottom-navigation)
4. [What Stays on Web Only](#what-stays-on-web-only-not-in-mobile)
5. [Premium UX Polish](#premium-ux-polish)
6. [Phased Rollout Plan](#phased-rollout-plan)

---

## Finalized Tech Stack

| Layer | Technology | Why |
|---|---|---|
| **Framework** | **React Native 0.76+ (New Architecture)** | Native performance, shares React/TS skills with web team |
| **Platform Toolkit** | **Expo SDK 52+** | Managed builds (EAS), OTA updates, 60+ native modules out of the box |
| **Routing** | **Expo Router v4** | File-based routing (like Next.js), deep linking, typed routes |
| **Styling Engine** | **NativeWind v4** (Tailwind for RN) | Reuse existing Tailwind design tokens/classes from the web app |
| **Component Library** | **Gluestack UI v2** (built on NativeWind) | 30+ pre-built premium components (Button, Card, Input, Modal, Toast, Accordion, etc.) — accessible, themed, dark mode built in. Same Tailwind classes, zero custom component work |
| **Data Fetching** | **TanStack Query v5** | Same as web app — share query keys, hooks, cache logic |
| **State Management** | **Zustand** | Lightweight, pair with MMKV for persisted state |
| **Local Storage** | **react-native-mmkv** | 30x faster than AsyncStorage, encrypted storage for tokens |
| **Offline DB** | **WatermelonDB** (SQLite) | Lazy-loaded, sync-capable, handles 10K+ records smoothly |
| **Auth** | **expo-secure-store** + **expo-local-authentication** | Keychain/Keystore token storage + Face ID / fingerprint |
| **Video Player** | **react-native-video v6** | Background playback, PiP, HLS/DASH, offline cached videos |
| **PDF Viewer** | **react-native-pdf** | Pinch-zoom, page thumbnails, offline rendering |
| **SCORM Player** | **react-native-webview** | Sandboxed WebView with SCORM API bridge |
| **Push Notifications** | **expo-notifications** + **FCM/APNs** | Rich notifications with images, actions, deep links |
| **File Downloads** | **expo-file-system** | Background downloads for offline content packs |
| **Animations** | **react-native-reanimated v3** | 60fps gesture-driven animations on UI thread |
| **Gestures** | **react-native-gesture-handler** | Swipe navigation, pull-to-refresh, drag interactions |
| **Charts** | **victory-native** + **react-native-skia** | Progress rings, heatmaps, analytics visualizations |
| **Celebrations** | **lottie-react-native** | Badge unlock confetti, path completion animations |
| **Haptics** | **expo-haptics** | Subtle feedback on quiz answers, achievements |
| **Network** | **@react-native-community/netinfo** | Online/offline detection for sync logic |
| **Camera/Scanner** | **expo-camera** | QR code scanning for event check-ins |
| **Build & Deploy** | **EAS Build + EAS Submit** | Cloud builds for iOS & Android, App Store/Play Store auto-submit |
| **OTA Updates** | **EAS Update** | Push JS bundle updates without app store review |
| **Analytics** | **expo-insights** or **PostHog RN** | Usage tracking, funnel analysis |
| **Crash Reporting** | **Sentry React Native** | Error tracking, performance monitoring |
| **API Layer** | Existing Express.js backend | No backend changes — mobile hits the same REST API |

---

## Monorepo Structure

```
learnhub/
├── apps/
│   ├── web/                    ← existing client/ (React + Vite)
│   └── mobile/                 ← new Expo app
│       ├── app/                ← Expo Router file-based routes
│       │   ├── (auth)/         ← login, onboarding
│       │   │   ├── login.tsx
│       │   │   ├── welcome.tsx
│       │   │   └── onboarding.tsx
│       │   ├── (tabs)/         ← bottom tab navigator
│       │   │   ├── index.tsx           ← Dashboard / Home
│       │   │   ├── explore.tsx         ← Catalog & Discovery
│       │   │   ├── paths.tsx           ← My Learning Paths
│       │   │   ├── forums.tsx          ← Discussion Forums
│       │   │   └── profile.tsx         ← Profile & Achievements
│       │   ├── learn/
│       │   │   ├── [unitId].tsx        ← Unit Player
│       │   │   └── scorm/[unitId].tsx  ← SCORM WebView Player
│       │   ├── assess/
│       │   │   ├── [assessmentId].tsx  ← Quiz/Exam Engine
│       │   │   └── results/[id].tsx    ← Results Screen
│       │   ├── path/
│       │   │   └── [pathId].tsx        ← Path Detail
│       │   ├── product/
│       │   │   └── [productId].tsx     ← Product Detail
│       │   ├── achievements/
│       │   │   ├── badges.tsx          ← Badge Gallery
│       │   │   └── certs.tsx           ← Certificate List
│       │   ├── notifications.tsx       ← Notification Center
│       │   ├── settings.tsx            ← App Settings
│       │   └── _layout.tsx             ← Root layout
│       ├── components/         ← mobile-specific UI components
│       │   ├── cards/          ← product card, path card, unit card
│       │   ├── player/         ← video player, PDF viewer, rich text
│       │   ├── quiz/           ← question renderers (MCQ, matching, etc.)
│       │   ├── charts/         ← progress ring, heatmap, stats
│       │   ├── common/         ← header, bottom sheet, skeleton loader
│       │   └── celebrations/   ← Lottie confetti, badge unlock
│       ├── hooks/              ← mobile-specific hooks
│       │   ├── useOfflineSync.ts
│       │   ├── useDownloadManager.ts
│       │   ├── useBiometricAuth.ts
│       │   └── usePushNotifications.ts
│       ├── services/           ← offline sync, push, downloads
│       │   ├── offlineSync.ts
│       │   ├── downloadManager.ts
│       │   ├── pushService.ts
│       │   └── scormBridge.ts
│       ├── stores/             ← Zustand + MMKV
│       │   ├── authStore.ts
│       │   ├── downloadStore.ts
│       │   └── settingsStore.ts
│       ├── assets/             ← icons, Lottie files, splash
│       ├── app.json            ← Expo config
│       ├── eas.json            ← EAS Build config
│       ├── tailwind.config.ts  ← NativeWind config (extends web tokens)
│       └── package.json
├── packages/
│   └── shared/                 ← extracted from shared/ + client/src/lib/
│       ├── types/              ← from shared/schema.ts (interfaces, enums)
│       │   ├── user.ts
│       │   ├── content.ts
│       │   ├── assessment.ts
│       │   ├── credentials.ts
│       │   └── index.ts
│       ├── api/                ← apiRequest(), TanStack Query hooks
│       │   ├── client.ts       ← apiRequest wrapper
│       │   ├── hooks/
│       │   │   ├── useProducts.ts
│       │   │   ├── usePaths.ts
│       │   │   ├── useProgress.ts
│       │   │   ├── useAssessments.ts
│       │   │   └── useAuth.ts
│       │   └── index.ts
│       ├── constants/          ← roles, statuses, config
│       │   ├── roles.ts
│       │   ├── statuses.ts
│       │   └── config.ts
│       └── utils/              ← validation, formatting, date helpers
│           ├── format.ts
│           ├── validation.ts
│           └── dates.ts
├── server/                     ← existing Express backend (unchanged)
└── package.json                ← pnpm workspaces root
```

---

## Complete Learner User Journey

### 1. First Launch & Onboarding

```
App Store Download → Splash Screen (animated logo)
  → Welcome Carousel (3 slides):
    ├── Slide 1: "Learn at your pace" — hero illustration
    ├── Slide 2: "Earn badges & certifications" — badge showcase
    └── Slide 3: "Learn anywhere, even offline" — offline icon
  → Login Screen:
    ├── Email + Password login
    ├── SSO / OAuth options (if configured)
    └── "Forgot Password" link
  → Post-Login:
    ├── Biometric prompt: "Enable Face ID / Fingerprint for quick access?"
    ├── Push notification permission request
    └── Onboarding Profile (reuses existing onboarding-profile logic):
        ├── Role selection (what's your job function?)
        ├── Experience level (beginner / intermediate / advanced)
        ├── Learning goals / interests (multi-select tags)
        └── Preferred learning time & pace
  → Personalized Dashboard
```

### 2. Dashboard (Home Tab)

```
┌─────────────────────────────────────┐
│  👋 Good morning, {userName}        │
│  🔥 5-day streak · 3.2h this week  │
├─────────────────────────────────────┤
│                                     │
│  ▶ CONTINUE LEARNING               │
│  ┌───────────────────────────┐      │
│  │ 🎬 Unit: Portfolio Risk   │ 65%  │
│  │ 🛤️ Path: HNI Advisory    │ ───▶ │
│  │ ⏱️ 12 min remaining       │      │
│  └───────────────────────────┘      │
│                                     │
├─────────────────────────────────────┤
│  📊 ACTIVITY HEATMAP (90 days)      │
│  ┌─────────────────────────────┐    │
│  │ [activity-heatmap reuse]    │    │
│  └─────────────────────────────┘    │
├─────────────────────────────────────┤
│  🎯 RECOMMENDED FOR YOU             │
│  ┌─────┐ ┌─────┐ ┌─────┐           │
│  │Card1│ │Card2│ │Card3│ ← swipe   │
│  └─────┘ └─────┘ └─────┘           │
│  (AI-powered, based on profile)     │
├─────────────────────────────────────┤
│  🏆 RECENT ACHIEVEMENTS             │
│  [Badge1] [Badge2] [Cert1]          │
│  "2 more units to earn Gold Badge"  │
├─────────────────────────────────────┤
│  📢 NUDGES & ANNOUNCEMENTS          │
│  • "Complete 2 more units for..."   │
│  • "New content: Advanced MF..."    │
└─────────────────────────────────────┘
```

**Key interactions:**
- Pull-to-refresh with haptic feedback
- Tap "Continue Learning" → opens unit player
- Swipe recommendation cards horizontally
- Tap achievement → opens badge/cert detail with share option

### 3. Catalog & Discovery (Explore Tab)

```
┌─────────────────────────────────────┐
│  🔍 Search products, skills...      │
│  [Search bar with voice input icon] │
├─────────────────────────────────────┤
│  FILTERS: All | Enrolled | Wishlist │
├─────────────────────────────────────┤
│  📂 BROWSE BY                        │
│  ┌────────┐ ┌────────┐ ┌────────┐  │
│  │Products│ │ Paths  │ │ Skills │  │
│  └────────┘ └────────┘ └────────┘  │
├─────────────────────────────────────┤
│  🔥 TRENDING                         │
│  ┌─────────────────────────────┐    │
│  │ [Product Card Grid]         │    │
│  │  Thumbnail + Title          │    │
│  │  Duration · Difficulty      │    │
│  │  ⭐ Rating · ❤️ Wishlist    │    │
│  └─────────────────────────────┘    │
└─────────────────────────────────────┘

Product Detail Screen (tap a card):
┌─────────────────────────────────────┐
│  ← Back                    ❤️ ⋮    │
│  ┌─────────────────────────────┐    │
│  │     [Hero Image/Video]      │    │
│  └─────────────────────────────┘    │
│  Product Title                      │
│  ⏱️ 4.5h · 📊 Intermediate · ⭐ 4.7│
│                                     │
│  📝 Description text...             │
│                                     │
│  📦 MODULES (expandable accordion)  │
│  ▶ Module 1: Introduction (3 units) │
│  ▶ Module 2: Core Concepts (5 units)│
│  ▶ Module 3: Advanced (4 units)     │
│                                     │
│  🎯 SKILLS YOU'LL GAIN              │
│  [Skill1] [Skill2] [Skill3]        │
│                                     │
│  🧪 Take Diagnostic Pre-Test        │
│                                     │
│  ┌─────────────────────────────┐    │
│  │    [ ENROLL NOW ]           │    │
│  └─────────────────────────────┘    │
└─────────────────────────────────────┘
```

### 4. Learning Player (Core Experience)

```
┌─────────────────────────────────────┐
│  ← Back    Unit 3 of 12    ⋮ Menu  │
├─────────────────────────────────────┤
│                                     │
│  ┌─────────────────────────────┐    │
│  │                             │    │
│  │     [ CONTENT AREA ]        │    │
│  │                             │    │
│  │  Renders based on UnitType: │    │
│  │                             │    │
│  │  📖 reading  → Rich text    │    │
│  │              with images    │    │
│  │                             │    │
│  │  🎬 video    → Native video │    │
│  │              player with    │    │
│  │              PiP, 0.5-2x    │    │
│  │              speed, subs    │    │
│  │                             │    │
│  │  ❓ quiz     → Interactive  │    │
│  │              question cards │    │
│  │                             │    │
│  │  📦 scorm    → WebView w/   │    │
│  │              SCORM bridge   │    │
│  │                             │    │
│  │  📄 pdf      → Pinch-zoom   │    │
│  │              PDF viewer     │    │
│  │                             │    │
│  │  🔬 lab      → Guided step  │    │
│  │              instructions   │    │
│  │                             │    │
│  └─────────────────────────────┘    │
│                                     │
│  ═══════════════════▓▓▓░░░░ 65%     │
│                                     │
│  ┌──────────┐      ┌──────────────┐ │
│  │◀ Previous│      │Mark Complete▶│ │
│  └──────────┘      └──────────────┘ │
└─────────────────────────────────────┘
```

**Player features:**
- **Auto-save progress** — syncs to server when online, queues when offline
- **Bookmarks & notes** — per-unit, saved locally and synced
- **Text-to-speech** — for reading units (expo-speech)
- **Video controls** — adjustable speed (0.5x to 2x), subtitles, PiP mode, background audio
- **Quiz interaction** — instant feedback with haptic response on correct/wrong
- **Offline playback** — all downloaded content plays without network
- **Swipe gestures** — swipe left/right to navigate between units
- **Long-press** — context menu for bookmark, share, report issue

### 5. Assessment Flow

```
Assessment Entry:
┌─────────────────────────────────────┐
│  📝 Final Assessment                │
│  Product: HNI Advisory Mastery      │
│                                     │
│  📊 20 questions · ⏱️ 30 min limit  │
│  🎯 Passing score: 70%              │
│  🔄 Attempts remaining: 3           │
│                                     │
│  Question types:                    │
│  • Single choice  • Multi choice    │
│  • True/False     • Fill in blank   │
│  • Matching       • Short answer    │
│                                     │
│  ┌─────────────────────────────┐    │
│  │      [ BEGIN ASSESSMENT ]   │    │
│  └─────────────────────────────┘    │
└─────────────────────────────────────┘

Question Screen:
┌─────────────────────────────────────┐
│  Q5 of 20          ⏱️ 24:31 left    │
│  ═══════▓▓░░░░░░░░░░░░░░░ 25%      │
├─────────────────────────────────────┤
│                                     │
│  Which of the following best        │
│  describes the risk-return          │
│  tradeoff in equity MFs?            │
│                                     │
│  ┌─────────────────────────────┐    │
│  │ ○ Higher risk, higher return│ ← tap to select
│  ├─────────────────────────────┤    │
│  │ ○ Lower risk, higher return │    │
│  ├─────────────────────────────┤    │
│  │ ○ No correlation            │    │
│  ├─────────────────────────────┤    │
│  │ ○ Guaranteed returns        │    │
│  └─────────────────────────────┘    │
│                                     │
│  [Flag for Review 🚩]              │
│                                     │
│  ┌──────────┐      ┌──────────┐    │
│  │◀ Previous│      │  Next ▶  │    │
│  └──────────┘      └──────────┘    │
└─────────────────────────────────────┘

Results Screen (after submit):
┌─────────────────────────────────────┐
│           🎉 PASSED!                │
│                                     │
│     ┌──────────────────┐            │
│     │   ╭──────────╮   │            │
│     │   │   85%     │   │  ← animated
│     │   │  SCORE    │   │    Skia ring
│     │   ╰──────────╯   │            │
│     └──────────────────┘            │
│                                     │
│  [Lottie confetti animation]        │
│                                     │
│  ✅ 17/20 correct                   │
│  ⏱️ Completed in 22:14              │
│  🏆 Badge: "HNI Expert" earned!    │
│  📜 Certificate generated!          │
│                                     │
│  ▼ Question Breakdown (expandable)  │
│  ✅ Q1: Correct                     │
│  ❌ Q2: Incorrect (see explanation) │
│  ✅ Q3: Correct                     │
│  ...                                │
│                                     │
│  ┌──────────┐  ┌─────────────────┐  │
│  │  Retry   │  │ Share to LinkedIn│ │
│  └──────────┘  └─────────────────┘  │
└─────────────────────────────────────┘
```

### 6. Learning Paths (Paths Tab)

```
My Paths Screen:
┌─────────────────────────────────────┐
│  🛤️ My Learning Paths               │
│  Active (3) · Completed (2)         │
├─────────────────────────────────────┤
│                                     │
│  ┌─────────────────────────────┐    │
│  │ HNI Advisory Mastery        │    │
│  │ ═══════════▓▓▓░░░░ 42%     │    │
│  │ 5 of 12 units · 3.2h left  │    │
│  │ [Continue →]                │    │
│  └─────────────────────────────┘    │
│                                     │
│  ┌─────────────────────────────┐    │
│  │ Regulatory Compliance       │    │
│  │ ═══▓░░░░░░░░░░░░░░ 15%     │    │
│  │ 2 of 8 units · 5.1h left   │    │
│  │ [Continue →]                │    │
│  └─────────────────────────────┘    │
│                                     │
└─────────────────────────────────────┘

Path Detail Screen (tap a path):
┌─────────────────────────────────────┐
│  ← Back           ⬇️ Download       │
├─────────────────────────────────────┤
│  HNI Advisory Mastery               │
│  ═══════════▓▓▓░░░░ 42%             │
│  Objective: Master HNI client...    │
│                                     │
│  UNIT SEQUENCE:                     │
│                                     │
│  ✅ ① Intro to Wealth Management    │
│  │     ⏱️ 30min · 📖 reading        │
│  │                                   │
│  ✅ ② Client Profiling Methods      │
│  │     ⏱️ 45min · 🎬 video          │
│  │                                   │
│  ▶  ③ Risk Assessment ← YOU ARE HERE│
│  │     ⏱️ 40min · 📖 reading        │
│  │                                   │
│  🔒 ④ Portfolio Construction        │
│  │     ⏱️ 60min · 🎬 video          │
│  │                                   │
│  🔒 ⑤ Regulatory Compliance        │
│       ⏱️ 35min · ❓ quiz            │
│  ...                                │
│                                     │
│  ─────────────────────────────      │
│  🏆 REWARDS ON COMPLETION:          │
│  ┌────────┐ ┌────────┐              │
│  │ 🏅     │ │ 📜     │              │
│  │ Badge  │ │ Cert   │              │
│  │(locked)│ │(locked)│              │
│  └────────┘ └────────┘              │
└─────────────────────────────────────┘
```

**Path completion flow:**
1. Complete final unit → animated progress ring fills to 100%
2. Celebration screen with Lottie confetti animation
3. Badge issued → card flip animation revealing badge design
4. Certificate generated → PDF preview with share options
5. Share prompt: LinkedIn, WhatsApp, save to files

### 7. Achievements & Credentials (Profile Tab)

```
Profile Screen:
┌─────────────────────────────────────┐
│  ┌──────┐                           │
│  │Avatar│  Pavan Kumar              │
│  └──────┘  Relationship Manager     │
│            WealthForce AI           │
├─────────────────────────────────────┤
│  📊 LEARNING STATS                   │
│  ┌────────┐ ┌────────┐ ┌────────┐  │
│  │  42h   │ │  28    │ │  12    │  │
│  │ Learned│ │ Units  │ │ Day    │  │
│  │        │ │Complete│ │ Streak │  │
│  └────────┘ └────────┘ └────────┘  │
├─────────────────────────────────────┤
│  🏆 BADGES (8 earned · 4 locked)    │
│  ┌────┐ ┌────┐ ┌────┐ ┌────┐      │
│  │ 🏅 │ │ 🏅 │ │ 🏅 │ │ ░░ │      │
│  │Gold│ │Reg │ │MF  │ │????│      │
│  └────┘ └────┘ └────┘ └────┘      │
│  [View All →]                       │
├─────────────────────────────────────┤
│  📜 CERTIFICATIONS (3)              │
│  ┌─────────────────────────────┐    │
│  │ Advisory Level 1            │    │
│  │ Issued: Jan 15, 2026        │    │
│  │ [View] [Share] [Download]   │    │
│  └─────────────────────────────┘    │
│  [View All →]                       │
├─────────────────────────────────────┤
│  📈 SKILLS RADAR                     │
│  ┌─────────────────────────────┐    │
│  │    [Radar chart showing     │    │
│  │     skill proficiency       │    │
│  │     across domains]         │    │
│  └─────────────────────────────┘    │
├─────────────────────────────────────┤
│  ⚙️ Settings                        │
│  📥 Downloads & Storage             │
│  🔔 Notification Preferences        │
│  🌙 Dark Mode toggle                │
│  🔐 Change Password                 │
│  🚪 Logout                          │
└─────────────────────────────────────┘

Badge Detail (tap a badge):
┌─────────────────────────────────────┐
│        ┌──────────────┐             │
│        │              │             │
│        │   🏅 GOLD    │             │
│        │   ADVISOR    │             │
│        │              │             │
│        └──────────────┘             │
│                                     │
│  "Awarded for completing the HNI    │
│   Advisory Mastery learning path"   │
│                                     │
│  Category: Domain Mastery           │
│  Earned: Feb 20, 2026               │
│  Difficulty: Advanced               │
│                                     │
│  ┌────────────────────────────┐     │
│  │  Share to LinkedIn  🔗    │     │
│  └────────────────────────────┘     │
│  ┌────────────────────────────┐     │
│  │  Share via WhatsApp  📱   │     │
│  └────────────────────────────┘     │
└─────────────────────────────────────┘

Certificate Viewer:
┌─────────────────────────────────────┐
│  ← Back              📤 Share      │
│  ┌─────────────────────────────┐    │
│  │  ╔═══════════════════════╗  │    │
│  │  ║   CERTIFICATE OF     ║  │    │
│  │  ║    COMPLETION         ║  │    │
│  │  ║                       ║  │    │
│  │  ║  Pavan Kumar          ║  │    │
│  │  ║  HNI Advisory Level 1║  │    │
│  │  ║                       ║  │    │
│  │  ║  Date: Jan 15, 2026   ║  │    │
│  │  ║  ID: CERT-2026-00142  ║  │    │
│  │  ╚═══════════════════════╝  │    │
│  └─────────────────────────────┘    │
│  (pinch to zoom, swipe to scroll)   │
│                                     │
│  [Download PDF] [Add to LinkedIn]   │
└─────────────────────────────────────┘
```

### 8. Offline Mode

```
Download Manager (accessed from Profile → Downloads):
┌─────────────────────────────────────┐
│  📥 DOWNLOADS & STORAGE             │
│                                     │
│  Storage used: 1.2 GB / 4.8 GB     │
│  ═══════════▓▓▓▓░░░░░░░░░          │
├─────────────────────────────────────┤
│  DOWNLOADED PATHS:                  │
│  ┌─────────────────────────────┐    │
│  │ ✅ HNI Advisory Mastery     │    │
│  │    12 units · 680 MB        │    │
│  │    [Remove Download 🗑️]     │    │
│  └─────────────────────────────┘    │
│  ┌─────────────────────────────┐    │
│  │ ⬇️ Regulatory Compliance    │    │
│  │    Downloading... 45%       │    │
│  │    ═══════▓▓░░░░░░          │    │
│  │    [Pause] [Cancel]         │    │
│  └─────────────────────────────┘    │
├─────────────────────────────────────┤
│  AVAILABLE TO DOWNLOAD:             │
│  ┌─────────────────────────────┐    │
│  │ Portfolio Construction      │    │
│  │ 8 units · est. 420 MB       │    │
│  │ [Download ⬇️]               │    │
│  └─────────────────────────────┘    │
└─────────────────────────────────────┘
```

**Offline behavior:**

| Scenario | Behavior |
|---|---|
| **Content playback** | All downloaded videos, PDFs, reading content play without network |
| **Quiz/Assessment** | Attempts saved locally, submitted automatically on reconnect |
| **Progress tracking** | Tracked in WatermelonDB, synced when online |
| **Sync conflicts** | Server wins with merge strategy; user notified of conflicts |
| **Visual indicator** | Status bar shows ☁️ (online) or 📱 (offline mode) |
| **Background download** | Downloads continue when app is backgrounded |
| **Auto-cleanup** | Completed/archived paths can be auto-removed after 30 days |

**Download includes:**
- Video files (compressed for mobile)
- PDF documents
- Reading content (HTML/JSON blocks)
- Quiz question data
- Unit metadata and progress state

**Does NOT download:**
- SCORM packages (require WebView + may need live API)
- Forum discussions (require live data)
- Leaderboard data

### 9. Notifications & Engagement

```
Push Notification Types:
┌─────────────────────────────────────────────────────┐
│ Type              │ Example                          │
├───────────────────┼──────────────────────────────────┤
│ Continue learning │ "Pick up where you left off —    │
│                   │  Risk Assessment awaits!"        │
├───────────────────┼──────────────────────────────────┤
│ New content       │ "New unit assigned: Advanced     │
│                   │  Portfolio Strategies"           │
├───────────────────┼──────────────────────────────────┤
│ Deadline          │ "Assessment due in 2 days —      │
│                   │  HNI Advisory Final Exam"        │
├───────────────────┼──────────────────────────────────┤
│ Achievement       │ "🏆 You earned the Gold Advisor  │
│                   │  badge! Tap to view."            │
├───────────────────┼──────────────────────────────────┤
│ Streak at risk    │ "🔥 Your 12-day streak is at    │
│                   │  risk! Complete 1 unit today."   │
├───────────────────┼──────────────────────────────────┤
│ Cohort            │ "📢 New announcement from your   │
│                   │  instructor in Batch 2026-Q1"    │
├───────────────────┼──────────────────────────────────┤
│ Forum reply       │ "💬 Ravi replied to your thread  │
│                   │  in 'MF Portfolio Construction'" │
└─────────────────────────────────────────────────────┘

In-App Notification Center:
┌─────────────────────────────────────┐
│  🔔 Notifications (3 unread)        │
├─────────────────────────────────────┤
│  ● 🏆 Badge earned: MF Expert      │
│    2 hours ago                       │
│    [Tap → badge detail deep link]   │
├─────────────────────────────────────┤
│  ● 📦 New content assigned          │
│    Yesterday                         │
│    [Tap → product detail deep link] │
├─────────────────────────────────────┤
│  ● 📢 Instructor announcement      │
│    2 days ago                        │
│    [Tap → cohort announcement]      │
├─────────────────────────────────────┤
│  ○ ✅ Path completed                │
│    1 week ago                        │
│    [Tap → path with cert]           │
└─────────────────────────────────────┘
```

**Notification features:**
- Rich notifications with images (badge icons, product thumbnails)
- Action buttons ("Continue Learning", "View Badge")
- Deep links to specific screens via Expo Router
- Grouped by type with unread count badge on app icon
- User-configurable preferences (toggle per type)

### 10. Bottom Navigation

```
┌────────┬────────┬────────┬────────┬────────┐
│  Home  │Explore │ Paths  │ Forum  │   Me   │
│   🏠   │   🔍   │   🛤️   │   💬   │   👤   │
└────────┴────────┴────────┴────────┴────────┘

Home    → Dashboard, continue learning, recommendations, activity heatmap
Explore → Catalog, search, browse by skill/topic, product details
Paths   → My active & completed learning paths
Forum   → Discussion threads, replies (existing forum feature)
Me      → Profile, achievements, badges, certs, downloads, settings
```

**Navigation details:**
- Active tab highlighted with primary color + label
- Badge count on Home (nudges) and Forum (unread replies)
- Long-press Home tab → quick actions menu (recent units)
- Haptic feedback on tab switch (light impact)

---

## What Stays on Web Only (Not in Mobile)

| Feature | Reason |
|---|---|
| **CMS Console** (content authoring) | Complex rich-text editor, block builder — not suited for mobile |
| **Admin Console** (user/role management) | Bulk operations, org hierarchy, audit logs need large screens |
| **Instructor Console** | Grading, analytics dashboards, cohort management need desktop |
| **AI Path Builder** | CMS-side tool, not learner-facing |
| **Studio Import** | File upload + mapping workflow, desktop-only |
| **Workflow / Approvals** | Review comments, version diffs — editor workflow |

> **The mobile app is learner-only** — consuming content, taking assessments, tracking progress, earning credentials.

---

## Premium UX Polish

These details elevate the app from "functional" to "Coursera/Duolingo-grade":

### UI Component Strategy (Gluestack UI v2)

Gluestack UI v2 is built **on top of NativeWind** — it uses the same Tailwind classes your web app uses, but provides **30+ pre-built, accessible, production-ready components** so you don't build everything from scratch.

| Web Component (ShadCN) | Mobile Equivalent (Gluestack) | What you get for free |
|---|---|---|
| `<Button>` | `<Button>` + `<ButtonText>` | Press animation, disabled state, loading spinner, variants, accessibility |
| `<Card>` | `<Card>` | Themed container with shadow, dark mode, border radius |
| `<Badge>` | `<Badge>` + `<BadgeText>` | Color variants (success, warning, error), sizes |
| `<Input>` | `<Input>` + `<InputField>` | Focus states, error styling, icons, validation visual |
| `<Dialog>` | `<Actionsheet>` / `<Modal>` | Bottom sheets (mobile-native pattern) with backdrop blur |
| `<Tabs>` | `<Tabs>` | Animated tab bar with gesture swipe support |
| `<Accordion>` | `<Accordion>` | Spring-physics collapsible with Reanimated |
| `<Progress>` | `<Progress>` + Skia `<ProgressRing>` | Linear bar (Gluestack) + circular GPU ring (custom Skia) |
| `<Select>` | `<Select>` + `<Actionsheet>` | Native picker with search, scrollable options |
| `<Switch>` | `<Switch>` | Themed toggle with haptic feedback |
| `<Toast>` | `<Toast>` | Slide-in notifications with variants and auto-dismiss |
| `<Avatar>` | `<Avatar>` + `<AvatarImage>` | Fallback initials, status indicator, size variants |
| `<Checkbox>` | `<Checkbox>` | Animated check with accessibility labels |

```tsx
// Example: Gluestack Button — premium out of the box
import { Button, ButtonText, ButtonSpinner } from '@gluestack-ui/themed';

<Button size="lg" action="primary" onPress={handleEnroll}>
  {isLoading ? <ButtonSpinner /> : <ButtonText>Enroll Now</ButtonText>}
</Button>
// Includes: press scale animation, disabled opacity, loading state,
// dark mode, accessibility role="button", haptic-ready
```

### Visual Polish Layers

| Element | Implementation | Impact |
|---|---|---|
| **Pre-built components** | Gluestack UI v2 (30+ accessible, themed components) | Consistent premium look with zero custom work |
| **Skeleton loaders** | Shimmer placeholders on every list/card | No blank screens, perceived speed |
| **Haptic feedback** | `expo-haptics` on quiz answers, tab switches, pull-to-refresh | Tactile premium feel |
| **Lottie animations** | Confetti on badge earn, checkmark on unit complete, fireworks on path finish | Celebration moments |
| **Animated progress rings** | `react-native-skia` GPU-rendered circles for path/unit progress | Visual delight |
| **Gesture navigation** | Swipe between units, pull-to-refresh, drag-to-reorder bookmarks | Natural interactions |
| **Blur/glassmorphism** | `@react-native-community/blur` for modal backgrounds, bottom sheets | Modern visual depth |
| **Dark mode** | Native `useColorScheme()` + Gluestack theme provider with smooth transitions | Eye comfort |
| **Adaptive icons** | Platform-appropriate icons (SF Symbols on iOS, Material on Android) | Native feel per platform |
| **Loading states** | Gluestack `ButtonSpinner` + per-component loading, not blocking overlays | Non-intrusive UX |
| **Error states** | Friendly illustrations + retry buttons, not raw error messages | Graceful failures |
| **Empty states** | Custom illustrations for "No paths yet", "No badges earned" etc. | Guided discovery |
| **Pull-to-refresh** | With haptic feedback and custom animation | Satisfying interaction |
| **Toast notifications** | Gluestack `Toast` with slide-in animation and variants | Clear feedback |
| **Biometric auth** | Face ID / fingerprint on re-open (configurable) | Security + convenience |
| **Smart caching** | TanStack Query stale-while-revalidate for instant screen loads | Zero perceived latency |

---

## Phased Rollout Plan

### Phase 1 — Foundation (MVP)
- Expo project setup, monorepo extraction, Gluestack UI v2 + NativeWind theming
- Auth flow (login, biometric, session management)
- Dashboard (continue learning, stats)
- Catalog (browse products, search, product detail, enroll)
- Unit player (reading, video types)
- Basic progress tracking

### Phase 2 — Core Learning
- Full unit player (all 7 unit types including SCORM via WebView)
- Assessment engine (all 6 question types, timer, results)
- Learning paths (path detail, unit sequence, progress)
- Achievements (badges, certifications, sharing)
- Push notifications (FCM/APNs setup, deep linking)

### Phase 3 — Offline & Engagement
- Download manager (per-path offline downloads)
- Offline playback (WatermelonDB sync)
- Offline assessment queue
- Streak tracking & gamification nudges
- Discussion forums

### Phase 4 — Polish & Launch
- Lottie celebration animations
- Haptic feedback throughout
- Skeleton loaders & empty states
- Dark mode
- App Store & Play Store submission (EAS Submit)
- OTA update infrastructure (EAS Update)
- Crash reporting (Sentry)
- Analytics (PostHog)

---

*Last updated: March 2026*

Summary
Tech stack: Expo + React Native + Gluestack UI v2 (NativeWind) + TanStack Query + WatermelonDB, hitting your existing Express.js API with zero backend changes.

User journey: Download → Onboard → Dashboard → Explore/Enroll → Learn (video/reading/quiz/SCORM) → Assess → Earn Badges/Certs → Offline capable → Push-notified, all with premium native animations and haptics.