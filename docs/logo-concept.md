# LearnHub Logo — Brand Concept & Technical Specification

## Concept

The LearnHub logo is a **molecular network hub** — a central knowledge node connected to satellite nodes via spokes and an outer ring of cross-connections.

### Visual Metaphor

| Element | Represents |
|---------|-----------|
| **Central hub** (large solid circle) | The LearnHub platform — the single source of truth |
| **8 satellite nodes** (varying sizes) | Diverse content types, learners, knowledge domains |
| **Spokes** (center → each node) | Direct access from the hub to every learning path |
| **Outer ring** (node-to-node connections) | Interconnected, collaborative learning — knowledge doesn't exist in isolation |
| **Varying node sizes** | Hierarchy: courses → modules → lessons; diversity of learners |
| **Asymmetric placement** | Organic, human feel — not rigid or overly corporate |

### Why It Works for an LMS

- **"Hub"** is literally in the name — the logo visualises it
- Network graph = knowledge graph / learning paths
- Molecular feel positions LearnHub as intelligent and modern
- Single-colour design scales cleanly from 16px favicon to large hero usage

### Brand Message

> *"LearnHub is the centre of your learning universe, connecting all knowledge in an intelligent network."*

---

## Color Palette

| Usage | Value | Description |
|-------|-------|-------------|
| Primary gradient start | `#22d3ee` | Cyan — trust, clarity, tech-forward |
| Primary gradient end | `#3b82f6` | Blue — depth, professionalism |
| Gradient direction | top-left → bottom-right | 45° diagonal |

The gradient is applied via a `linearGradient` in SVG (`url(#lh-g)`).

---

## Technical Specification

### Viewbox & Grid

- SVG viewBox: `0 0 64 64`
- Center point: `(32, 32)`

### Node Positions & Sizes

| # | Clock Position | Coordinates (x, y) | Radius | Size Class |
|---|---------------|---------------------|--------|------------|
| 0 | 12:00 | (31, 9) | 5 | Large |
| 1 | 1:30 | (49, 14) | 3.5 | Medium |
| 2 | 3:00 | (53, 33) | 4.5 | Medium-large |
| 3 | 5:00 | (47, 50) | 3 | Small |
| 4 | 6:30 | (30, 55) | 5 | Large |
| 5 | 8:00 | (13, 48) | 3.5 | Medium |
| 6 | 9:30 | (10, 29) | 4.5 | Medium-large |
| 7 | 11:00 | (16, 12) | 3 | Small |

### Central Hub

- Position: `(32, 32)`
- Radius: `9`
- Style: Solid filled circle (no donut cutout)

### Connections

- **Spokes**: 8 lines from center `(32, 32)` to each satellite node
- **Outer ring**: 8 edges connecting each adjacent pair: `0→1, 1→2, 2→3, 3→4, 4→5, 5→6, 6→7, 7→0`
- **Stroke width**: `2`
- **Stroke line cap**: `round`

### Render Variants

| Variant | Fill/Stroke | Cutout | Usage |
|---------|------------|--------|-------|
| `color` | Cyan→Blue gradient | — | Marketing, hero sections |
| `white` | `#fff` | — | Dark backgrounds (navbar, footer, login hero) |
| `currentColor` | Inherits text colour | — | Sidebar, inline UI elements |

---

## File Locations

| File | Purpose |
|------|---------|
| `client/src/components/learnhub-logo.tsx` | React component (3 variants) |
| `client/public/learnhub-logo.svg` | Static SVG favicon (gradient variant) |
| `client/index.html` | References favicon as `image/svg+xml` |

### Usage Locations

| Location | Variant | Component |
|----------|---------|-----------|
| App sidebar header | `currentColor` | `app-sidebar.tsx` |
| Landing page navbar | `white` | `landing.tsx` |
| Landing page footer | `white` | `landing.tsx` |
| Login hero (desktop) | `white` | `login.tsx` |
| Login hero (mobile) | `white` | `login.tsx` |
| Browser tab favicon | gradient | `learnhub-logo.svg` |

---

## Design Evolution

| Version | Commit | Description | Outcome |
|---------|--------|-------------|---------|
| v1 | `02b605d` | Neural hub — 8 spokes + 16 secondary branches + donut nodes | Too busy, cluttered at small sizes |
| v2 | `0df5b9c` | Hexagonal — 6 nodes in rigid hex ring + hex edges | Too geometric, not organic enough |
| v3 | `23d7123` | Hexagonal bold — thicker lines, larger nodes | Still rigid, didn't match brand feel |
| **v4** | `3f68057` | **Organic molecular hub** — 8 asymmetric nodes, varying sizes, thin lines | Clean, professional, matches concept |
| v4.1 | `712fedd` | Complete outer ring — all 8 adjacent pairs connected | Final version |
