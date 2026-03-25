# LearnHub AIDLC Workflow Commands

## Overview
These workflow commands implement the AI-Driven Integrated Development Lifecycle for LearnHub.
Each command follows a structured checklist to ensure quality, consistency, and traceability.

**Prefix:** `/lh-` (maps to WealthForce `/wf-` pattern)

---

## `/lh-design` — Design Phase

**Purpose:** Analyze a feature request and produce a technical design document.

### Checklist
1. **Understand the requirement** — Read the user story / ticket description
2. **Identify affected domains** — Map to Architecture, Services, Database, UI, Journeys
3. **Search knowledge base** — Read relevant docs in `idx-lh-product-knowledge/docs/`
4. **Identify affected tables** — Check `databases/README.md` for schema impact
5. **Identify affected services** — Check `services/` for API endpoint impact
6. **Identify affected routes** — Check `ui/routes/` for screen impact
7. **Identify affected journeys** — Check `journeys/` for flow impact
8. **Produce design output:**
   - Data model changes (new columns, new tables)
   - API contract (new/modified endpoints with request/response shapes)
   - UI wireframe description (new screens or modifications)
   - Migration plan (breaking vs. non-breaking)
   - Risk assessment (security, performance, backward compatibility)

### Output Template
```markdown
## Design: [Feature Name]
### Affected Domains
- [ ] Architecture
- [ ] Infrastructure
- [ ] Database
- [ ] Services: [list]
- [ ] UI: [routes]
- [ ] Journeys: [J-ids]

### Data Model Changes
| Table | Change | Migration |
|-------|--------|-----------|

### API Changes
| Method | Path | Description | Breaking? |
|--------|------|-------------|-----------|

### UI Changes
| Route | Description |
|-------|-------------|

### Risks
- ...
```

---

## `/lh-plan` — Planning Phase

**Purpose:** Break a design into implementable tasks with dependency ordering.

### Checklist
1. **Review design document** from `/lh-design`
2. **List all files to modify** — schema, migrations, server modules, client pages
3. **Determine task order** — Schema first → migration → storage → service → routes → UI
4. **Estimate scope** — Number of files, lines changed, new files
5. **Identify test scenarios** — Happy path, error cases, edge cases
6. **Output task list** with dependencies

### Output Template
```markdown
## Plan: [Feature Name]
### Task List
| # | Task | Files | Depends On |
|---|------|-------|------------|
| 1 | Add schema columns | shared/schema.ts | — |
| 2 | Create migration | migrations/NNNN_*.sql | 1 |
| 3 | Update storage layer | server/storage.ts | 1 |
| 4 | Update service module | server/modules/*.ts | 3 |
| 5 | Update client page | client/src/pages/*.tsx | 4 |
| 6 | Add tests | — | 4, 5 |

### Test Scenarios
- [ ] ...
```

---

## `/lh-implement` — Implementation Phase

**Purpose:** Execute the plan, producing code changes.

### Checklist
1. **Follow task order** from `/lh-plan`
2. **For each task:**
   - Read the target file(s) to understand current state
   - Make minimal, focused changes
   - Verify no TypeScript errors (`get_errors`)
   - Keep changes backward-compatible unless design says otherwise
3. **Schema changes** → always create a corresponding migration file
4. **Storage layer** → update both `storage.ts` interface and implementation
5. **Service modules** → update route handlers and add validation
6. **Client pages** → update forms, queries, and display components
7. **Run error check** after all changes

### Rules
- One concern per commit (schema, then server, then client)
- No over-engineering — minimum viable for the requirement
- Validate at system boundaries (user input, API request bodies)
- Use existing patterns from the codebase (Drizzle, TanStack Query, Wouter)

---

## `/lh-test` — Testing Phase

**Purpose:** Verify the implementation against test scenarios.

### Checklist
1. **Compile check** — `get_errors` on all modified files
2. **API smoke test** — curl/fetch key endpoints
3. **UI validation** — verify routes render without errors
4. **Edge cases** — test boundary conditions from the plan
5. **Regression check** — verify existing related features still work
6. **Document results**

### Output Template
```markdown
## Test Results: [Feature Name]
| Scenario | Status | Notes |
|----------|--------|-------|
| ... | ✅/❌ | ... |
```

---

## `/lh-verify` — Verification Phase

**Purpose:** Cross-check implementation against the original design.

### Checklist
1. **Design compliance** — Every item in the design document is implemented
2. **No scope creep** — Nothing extra was added beyond the design
3. **Schema integrity** — Migration matches schema changes
4. **API contract match** — Endpoints match the design spec
5. **UI completeness** — All specified routes/screens are updated
6. **Security review** — No injection, XSS, or access control gaps
7. **Knowledge base update** — Update affected docs in `idx-lh-product-knowledge/`

---

## `/lh-review` — Code Review Phase

**Purpose:** Final quality check before merge.

### Checklist
1. **Code style** — Consistent with existing codebase patterns
2. **No dead code** — Remove debug logs, commented-out code
3. **Error handling** — Appropriate at API boundaries
4. **Performance** — No N+1 queries, proper indexes exist
5. **TypeScript types** — No `any` types, proper inference
6. **Naming conventions** — camelCase for code, snake_case for DB columns

---

## `/lh-deploy-dev` — Development Deployment

**Purpose:** Deploy changes to development environment.

### Checklist
1. **Run migrations** — `npx drizzle-kit push` or apply SQL migration
2. **Build check** — `npm run build` succeeds
3. **Start server** — `npm run dev` starts without errors
4. **Smoke test** — Key endpoints respond correctly
5. **Seed data** — Run any necessary seed scripts (e.g., `_seed_*.cjs`)

---

## `/lh-stats` — Knowledge Base Statistics

**Purpose:** Report on the state of the product knowledge base.

### Output
```markdown
## LearnHub Knowledge Base Stats
| Domain | Files | Coverage |
|--------|-------|----------|
| Architecture | N | ...% |
| Infrastructure | N | ...% |
| Services | N/21 | ...% |
| Databases | 1 | ...% |
| UI Routes | N | ...% |
| Journeys | N/10 | ...% |

Total files: N
Last updated: YYYY-MM-DD
```

---

## `/lh-confidence` — Confidence Score

**Purpose:** Evaluate how well-documented the knowledge base is for AI-assisted development.

### Scoring Rubric (0-100)

| Domain | Weight | Criteria |
|--------|--------|----------|
| Architecture | 15% | System diagram, dependency matrix, data flow, security |
| Infrastructure | 10% | Environments, Docker, build pipeline, storage |
| Services | 25% | README per module, endpoints listed, request/response shapes |
| Databases | 20% | All tables listed, column details, relationships, indexes |
| UI | 15% | Route catalog, screen inventory, component library |
| Journeys | 15% | End-to-end flows, sequence diagrams, coverage matrix |

### Confidence Levels
- **90-100:** Production-ready — AI can implement features autonomously
- **75-89:** High confidence — AI needs minimal human guidance
- **50-74:** Moderate — AI can handle simple changes, complex ones need guidance
- **25-49:** Low — Significant gaps, AI needs heavy human input
- **0-24:** Insufficient — Knowledge base needs major work

---

## `/lh-complete-flow` — Full Lifecycle

**Purpose:** Execute the entire AIDLC lifecycle for a feature request.

### Sequence
```
/lh-design → /lh-plan → /lh-implement → /lh-test → /lh-verify → /lh-review → /lh-deploy-dev
```

Each phase gates the next. If any phase fails, stop and resolve before continuing.
