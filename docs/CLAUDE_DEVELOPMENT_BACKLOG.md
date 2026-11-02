# Claude executable development backlog — do not rewrite from scratch

## M0 (first): test and preserve
1. Read README and original tests. Run `npm test` and syntax checks; verify browser E2E in Playwright.
2. Inspect `app.js`, `tax-rules.js`, `ato-report.js`, `cloud-sync.js`, SQL, Excel exporter. Confirm source/previous private context.
3. Replace minified CSS/compact JS with readable modules **only as part of tested refactoring**.
4. Keep existing personal ledger private; if user grants access, check six trip distances total 82, petrol 30, date unknown, claim 0.

## M1: make canonical ledger production ready
- Move to TypeScript/Next.js or Vite React frontend if beneficial without discarding existing functionality; centralize types via runtime schemas and server validation.
- Replace last-writer-wins browser timestamp synchronisation with server versions/optimistic updates, conflict resolution, user-safe deletions and append-only audit log.
- Add database migrations, RLS integration tests (two users), tenant isolation, rate limiting and authenticated API, backups/export and restore.
- Create import wizard for private previous ledger with strict validation, idempotency and review flags.

## M2: tax compliance and journeys
- Create source versioning per FY for all rates/deduction evidence; accountant review/signoff, evidence references and disputed statuses.
- Add full workplace-site entry and route provider with explicit opt-in and accuracy/evidence record; never guess precise driving km without route results.
- Implement ATO exceptions as specifically supported rules, with regression tests for normal commuting.
- Add logbook method as separate car method and prevent incompatible double counting.
- Add working-from-home category rules, depreciation, self-education, overtime-meal, overnight-travel review workflows.
- Add ABN income/expense/GST/sole-trader records only once verified policy and tax-agent compliance boundary defined.

## M3: operational app
- Secure private receipt storage, image/PDF parsing, encrypted/audited attachments, data deletion policies.
- Chart performance and accessibility audit; 3D with motion preferences, low-resource mobile support.
- Proper in-app XLSX export to browser or secured server using the canonical ledger; never isolated Excel data.
- Offline/PWA status and sync conflict UI.

## M4: intelligence
- Source-backed ATO RAG with effective date, official URL and retrieval provenance; Obsidian may mirror vetted human-readable notes but not store taxpayer secrets.
- Optional Workers AI/Groq provider behind a backend with explicit no-PII send policy.
- Specialist subagents: journey auditor, ATO auditor, receipt reconciler, PAYG reconciler, privacy guardian, tax-rule engineer, database architect, UX designer, test auditor.
- Human-in-loop approval for deductions and any third-party data transfer; model must never determine eligibility alone.

## Acceptance gates
No public launch until live two-account isolation, automated browser smoke tests, secure storage, backups, privacy notices, consent, threat model, security audit and legal/regulatory review. No claim of always-free unlimited hosting.
