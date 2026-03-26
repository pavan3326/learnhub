# LearnHub — Quality Gates & Toolchain

> AIDLC Domain: Infrastructure | Layer: Inner-loop + CI gates

## Philosophy

Copilot writes the first draft. The toolchain below catches issues **before they reach review**:

| Layer         | Tool                     | Catches                        | When              |
| ------------- | ------------------------ | ------------------------------ | ----------------- |
| **Editor**    | ESLint + `jsx-a11y`      | WCAG violations in JSX         | On save           |
| **Editor**    | axe Accessibility Linter | Runtime a11y issues            | On save           |
| **Editor**    | Semgrep                  | Insecure patterns, code smells | On save           |
| **CI**        | Semgrep CI               | OWASP Top 10, injection, XSS   | PR gate           |
| **CI**        | Snyk                     | Vulnerable deps, IaC misconfig | PR gate           |
| **CI**        | ESLint                   | Lint regressions               | PR gate           |
| **CI**        | TypeScript               | Type errors                    | PR gate           |
| **Pre-merge** | Lighthouse CI            | Performance ≥ 80, A11y ≥ 90    | PR gate           |
| **Pre-merge** | Edge DevTools            | Runtime a11y audit             | Manual spot-check |

## Tool-by-Tool Configuration

### 1. ESLint + jsx-a11y (Editor + CI)

**Purpose:** Catch accessibility violations and code quality issues in React JSX.

**Config:** `eslint.config.js` (flat config, ESLint 9+)

**Key rules enabled:**

- `jsx-a11y/alt-text` — images must have alt text
- `jsx-a11y/anchor-is-valid` — anchors need valid href
- `jsx-a11y/click-events-have-key-events` — click handlers need keyboard equivalent
- `jsx-a11y/no-autofocus` — prevent focus-stealing
- `jsx-a11y/label-has-associated-control` — form fields need labels
- `react-hooks/rules-of-hooks` — hook call-order correctness
- `react-hooks/exhaustive-deps` — dependency array completeness

**npm scripts:**

```bash
npm run lint          # full lint check
npm run lint:fix      # auto-fix what's possible
```

### 2. axe Accessibility Linter (Editor)

**Purpose:** Real-time WCAG 2.1 AA validation in the editor via the Deque axe VS Code extension.

**Setup:** Install VS Code extension `deque-systems.vscode-axe-linter`

**What it catches:**

- Color contrast failures (WCAG 1.4.3)
- Missing ARIA roles and labels
- Invalid ARIA attribute values
- Keyboard navigation gaps

### 3. Semgrep (Editor + CI)

**Purpose:** Static analysis for security (OWASP Top 10) and code smells.

**Config:** `.semgrep.yml` at project root

**Rulesets:**
| Ruleset | What it catches |
|---------|----------------|
| `p/javascript` | JS/TS anti-patterns |
| `p/typescript` | Type-unsafe patterns |
| `p/react` | React-specific issues |
| `p/owasp-top-ten` | Injection, XSS, SSRF, broken auth |
| `p/nodejs` | Node.js security pitfalls |
| `p/express` | Express middleware misconfig |
| `p/sql-injection` | SQL injection via string concat |

**npm scripts:**

```bash
npm run security:scan    # full Semgrep scan
```

### 4. Snyk (CI)

**Purpose:** Dependency vulnerability scanning and infrastructure-as-code checks.

**Config:** `.snyk` policy file at project root

**What it scans:**

- `package.json` / `package-lock.json` — known CVEs in dependencies
- `Dockerfile` — base image vulnerabilities, misconfig
- `nginx.conf.example` — proxy misconfig

**npm scripts:**

```bash
npm run security:deps    # Snyk dependency test
```

**Severity thresholds:**

- **Block merge:** Critical or High severity with known exploit
- **Warn:** Medium severity
- **Info:** Low severity (logged, not blocking)

### 5. Lighthouse CI (Pre-merge)

**Purpose:** Automated performance and accessibility audits against running app.

**Config:** `lighthouserc.json` at project root

**Score thresholds (merge gates):**
| Category | Minimum | Target |
|----------|---------|--------|
| Performance | 80 | 90+ |
| Accessibility | 90 | 100 |
| Best Practices | 85 | 95+ |
| SEO | 80 | 90+ |

**Audited pages:**

- `/` (landing)
- `/dashboard` (learner portal)
- `/admin` (admin console)
- `/cms` (CMS console)

### 6. Edge DevTools (Manual)

**Purpose:** Runtime accessibility and performance validation in Chromium.

**Usage:** Open Edge DevTools → Issues tab → filter by Accessibility

**When to use:**

- Before merging UI-heavy PRs
- After a11y fixes to verify resolution
- Sprint-end quality audit

## CI Pipeline Integration

See [ci-cd-pipeline.md](ci-cd-pipeline.md) for the full GitHub Actions workflow.

```
  push/PR → checkout → install
                          │
              ┌───────────┼───────────┐
              ▼           ▼           ▼
          tsc check   eslint      semgrep
              │           │           │
              └───────────┼───────────┘
                          ▼
                      snyk test
                          │
                          ▼
                    lighthouse CI
                          │
                          ▼
                   ✅ merge-ready
```

## VS Code Integration

Recommended extensions configured in `.vscode/extensions.json`:

| Extension                                  | Purpose           |
| ------------------------------------------ | ----------------- |
| `dbaeumer.vscode-eslint`                   | ESLint in-editor  |
| `deque-systems.vscode-axe-linter`          | axe a11y linter   |
| `Semgrep.semgrep`                          | Semgrep in-editor |
| `snyk-security.snyk-vulnerability-scanner` | Snyk in-editor    |
| `ms-edgedevtools.vscode-edge-devtools`     | Edge DevTools     |

Settings configured for lint-on-save in `.vscode/settings.json`.

## WCAG 2.1 AA Compliance Checklist

| Principle      | Guideline               | Tool Coverage                           |
| -------------- | ----------------------- | --------------------------------------- |
| Perceivable    | 1.1 Text Alternatives   | jsx-a11y `alt-text`, axe                |
| Perceivable    | 1.3 Adaptable           | axe, Lighthouse                         |
| Perceivable    | 1.4 Distinguishable     | axe (contrast), Lighthouse              |
| Operable       | 2.1 Keyboard Accessible | jsx-a11y `click-events-have-key-events` |
| Operable       | 2.4 Navigable           | axe, Lighthouse                         |
| Understandable | 3.1 Readable            | Lighthouse (lang attr)                  |
| Understandable | 3.2 Predictable         | jsx-a11y `no-autofocus`                 |
| Understandable | 3.3 Input Assistance    | jsx-a11y `label-has-associated-control` |
| Robust         | 4.1 Compatible          | axe (ARIA validation)                   |
