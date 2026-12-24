# KOSHA — Australian ATO & Finance Tracker (complete executable source v0.7)

**This is the complete source code for the real tracker, NOT merely a project description.** It includes the frontend, calculation engine, review exports, Excel generator, user ledger import/export, authentication/cloud sync prototype, Supabase SQL policies, automated tests, reviewed Obsidian knowledge publishing, 12 specialist agents and four custom skills.

![KOSHA overview dashboard, synthetic demo data](docs/images/overview.png)

**How it works:** architecture, data flow, engine rules, a screenshot tour of every view and the design system are in [`docs/HOW_IT_WORKS.md`](docs/HOW_IT_WORKS.md).

## Immediate quick-start: no paid accounts required

Requirements: **Node.js 20+**, Python 3 for the local file server, and a modern web browser.

```bash
# After cloning this repository:
cd KOSHA
npm install
npm test
npm run test:e2e:local
npm start
```

Open `http://localhost:8000`, then choose **Use local-only demo** if no Supabase credentials have been configured. Use fabricated/sample data only in this prototype. You can add, edit, delete, filter, review and export transactions. It runs locally for testing; **your computer does not need to stay running after you deploy it**.

## Exactly where the actual code lives

| File | Code implemented |
| --- | --- |
| `index.html` | Full browser interface: overview, journeys, expenses, income, home office, car methods, tax brain, standard-deduction panel, record dialog, import/export, login UI container |
| `demo-index.html`, `kosha-seed.js` | Public demo page with a synthetic seed and no cloud scripts; the only page CI deploys |
| `styles.css` | Responsive finance dashboard styling, design tokens and CSS dimensional graphics |
| `motion.js` | Count-up figures; skipped under `prefers-reduced-motion` |
| `app.js` | Forms, actual CRUD, filtering, dashboard, financial summaries, local persistence, JSON/CSV/review exports, imports, cloud sync bridge |
| `workspace-profile.js` | Separate TFN/ABN workspaces and editable roles; no tax identifiers stored |
| `voice-entry.js` | Browser speech to an editable draft; never saves or approves |
| `tax-rules.js` | **Authoritative deterministic ATO rules engine**: tax-year boundaries, rates, per-car caps, work vs home travel, fuel, ordinary meals, general expenses, logbook method, s 25-130 standard deduction, written-evidence flags, 2025–26 WFH fixed rate, no duplicate phone/internet |
| `ledger-xlsx.js` | In-browser seven-sheet Excel export from the same in-memory ledger |
| `ato-report.js` | Accountable source-linked, per-record ATO review packet JSON for accountants |
| `cloud-config.js` | Placeholder **public** URL / Supabase publishable key; no real secrets |
| `cloud-sync.js` | Email/password auth and synchronisation with Supabase via its JavaScript client; local-only fallback |
| `cloud-sync-core.js` | Pure, deterministic last-writer-wins merging + delete tombstones |
| `sql/01_kosha_records.sql` | Schema and Row-Level Security policies for owner-isolated cloud records |
| `receipt-storage.js`, `sql/02_kosha_receipts.sql` | Private image-only receipt upload with metadata stripping, hashing and owner-only Storage policies |
| `scripts/export-xlsx.cjs` | **Real XLSX workbook exporter**, seven tabs, with zero npm dependencies; consumes any KOSHA master-ledger JSON |
| `tests/*.test.cjs` | Pure Node tests covering ATO logic, candidate calculation, caps, FY dates, RLS-independent sync merge, review packet, WFH rules, standard deduction and substantiation |
| `tests/e2e/*.spec.cjs`, `playwright.config.cjs` | Chromium tests: local demo persistence and receipt refusal; live two-user cloud isolation (skips without test secrets) |
| `rules/ATO_RULE_REGISTRY.json` | Date/version-stamped ATO references, rates and known unknowns |
| `brain-vault/`, `scripts/publish-knowledge.cjs` | Reviewed Obsidian notes and a dependency-free, privacy-checking publisher |
| `knowledge-index.js`, `knowledge-brain.js` | Generated source index and deterministic, citation-first retrieval |
| `CLAUDE.md`, `.claude/agents/*`, `.claude/skills/*` | Claude developer handoff + domain specialists |

## The single-ledger contract

All records use `{id, kind, date, revision, employer, evidence, ...}`. `kind` is `trip`, `expense`, `income`, or `wfh`. See `docs/DATA_MODEL.md`. The ledger is the **source of financial data**; workbook, CSV and ATO reports are **derived exports**. Excel must never become an independent competing database.

Records with no supplied date keep `date: ""` and get a `provisionalTaxYear` only; KOSHA never invents a date or a distance. A cents/km figure on unverified trips is a **reference, not an approved deduction**. This repository intentionally includes **no user addresses or ledger**. Import a private ledger only into your signed-in account or local private environment.

## Export a real Excel workbook (code included)

```bash
node scripts/export-xlsx.cjs /path/to/PRIVATE/kosha-master-ledger.json ./KOSHA_FY_2026-27.xlsx 2026-27
```

This outputs Dashboard, Journeys, Expenses, Income, WorkingFromHome, ReviewQueue, and ATO_Rates_Sources sheets. It reads exactly the same JavaScript tax engine used by the app. Do not save personal Excel files under the public website's deploy folder.

## Configure a private Supabase test project

1. Create a dedicated Supabase test project; run `sql/01_kosha_records.sql`, then `sql/02_kosha_receipts.sql`. The policies are owner-scoped, but source code is not proof of live isolation.
2. Replace placeholders in `cloud-config.js` using only the Supabase Project URL + **publishable** key. Never paste `service_role` / `sb_secret` keys in browser files.
3. Enable Email auth, confirmations and set the Pages URL in allowed auth redirects.
4. This public repository contains clean source only. Never upload `PRIVATE_DATA`, prior ledgers, receipts, personal workbooks, real addresses, TFNs, ABNs or credentials to GitHub.
5. The public synthetic-only demo is deployed at `https://maksmit0611.github.io/KOSHA/`. It contains no cloud configuration or private records.
6. Sign in, test two-user isolation with **synthetic records**, then import your private ledger via the app's **Import / merge records** control.
7. Verify sign-out, reconnect, delete propagation and sync on a second browser. Do not invite the public until browser E2E, security, audit, backups, privacy and compliance checks pass.

## What is real vs not yet built

**Implemented and locally tested:** browser UI + data entry and editing, separate TFN/ABN workspaces, account-scoped local roles, review-first voice drafts, source-backed tax chat, reviewed Obsidian-to-app knowledge publishing, JSON/CSV/XLSX exports, deterministic tax calculations, private image receipt upload code, Supabase ledger/receipt RLS migrations and automated Chromium tests.

**NOT verified / NOT implemented:** a live KOSHA Supabase project, live two-user RLS denial, cloud-synchronised roles, live microphone recognition, route lookup, receipt OCR/malware scanning/view/delete lifecycle, complete occupation rules, bank integration, complete ABN bookkeeping, tax payable/refund calculation, ATO lodgment, licensed advice, robust conflict resolution, production audit logs or a local LLM. The current tax brain is deterministic source retrieval.

## Security rules

- Keep private records, receipts, home/work addresses, bank details and actual government identifiers out of public GitHub and the web root.
- No actual TFNs, identity documents or payment credentials in this prototype.
- The browser caches records in localStorage; this is **not hardened sensitive-data storage**. Avoid using real sensitive data until production security review.
- Free tiers have limits, can change, and should not be represented as unlimited or guaranteed permanent.
- An AI model cannot approve a deduction. It may classify and explain candidate records, supported by official ATO citations and human review.
- Do not treat a trip that includes a return home as automatically deductible; keep all kilometres in the driving log separately from verified work kilometres.

## Verify

```bash
node --check app.js
node --check tax-rules.js
node --check ato-report.js
node --check cloud-sync.js
npm test
npm run knowledge:build
npm run test:e2e:local
```

See `docs/IMPLEMENTATION_STATUS.md` and `docs/CLAUDE_DEVELOPMENT_BACKLOG.md` for honest next steps.
