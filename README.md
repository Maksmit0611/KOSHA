# KOSHA — Australian ATO & Finance Tracker (complete executable source v0.6)

**This is the complete source code for the real tracker, NOT merely a project description.** It includes the frontend, calculation engine, review exports, Excel generator, user ledger import/export, authentication/cloud sync prototype, Supabase SQL policies, automated tests, reviewed Obsidian knowledge publishing, 12 specialist agents and four custom skills.

## Immediate quick-start: no paid accounts required

Requirements: **Node.js 20+** for tests and Excel export, Python 3 for local file server, a modern web browser. The browser tracker has no `npm install` step.

```bash
# After cloning this repository:
cd KOSHA
npm test
python3 -m http.server 8000
```

Open `http://localhost:8000`, then choose **Use local-only demo** if no Supabase credentials have been configured. Use fabricated/sample data only in this prototype. You can add, edit, delete, filter, review and export transactions. It runs locally for testing; **your computer does not need to stay running after you deploy it**.

## Exactly where the actual code lives

| File | Code implemented |
| --- | --- |
| `index.html` | Full browser interface: overview, trips, expenses, income, working-from-home, ATO brain, record dialog, import/export, login UI container |
| `styles.css` | Responsive finance dashboard styling and CSS dimensional/motion graphics |
| `app.js` | Forms, actual CRUD, filtering, dashboard, financial summaries, local persistence, JSON/CSV/review exports, imports, cloud sync bridge |
| `tax-rules.js` | **Authoritative deterministic ATO rules engine**: tax-year boundaries, rates, per-car caps, work vs home travel, fuel, ordinary meals, general expenses, 2025–26 WFH fixed rate, no duplicate phone/internet |
| `ato-report.js` | Accountable source-linked, per-record ATO review packet JSON for accountants |
| `cloud-config.js` | Placeholder **public** URL / Supabase publishable key; no real secrets |
| `cloud-sync.js` | Email/password auth and synchronisation with Supabase via its JavaScript client; local-only fallback |
| `cloud-sync-core.js` | Pure, deterministic last-writer-wins merging + delete tombstones |
| `sql/01_kosha_records.sql` | Schema and Row-Level Security policies for owner-isolated cloud records |
| `scripts/export-xlsx.cjs` | **Real XLSX workbook exporter**, seven tabs, with zero npm dependencies; consumes any KOSHA master-ledger JSON |
| `tests/*.test.cjs` | Pure Node tests covering ATO logic, candidate calculation, caps, FY dates, RLS-independent sync merge, review packet and WFH rules |
| `rules/ATO_RULE_REGISTRY.json` | Date/version-stamped ATO references, rates and known unknowns |
| `brain-vault/`, `scripts/publish-knowledge.cjs` | Reviewed Obsidian notes and a dependency-free, privacy-checking publisher |
| `knowledge-index.js`, `knowledge-brain.js` | Generated source index and deterministic, citation-first retrieval |
| `CLAUDE.md`, `.claude/agents/*`, `.claude/skills/*` | Claude developer handoff + domain specialists |

## The single-ledger contract

All records use `{id, kind, date, revision, employer, evidence, ...}`. `kind` is `trip`, `expense`, `income`, or `wfh`. See `docs/DATA_MODEL.md`. The ledger is the **source of financial data**; workbook, CSV and ATO reports are **derived exports**. Excel must never become an independent competing database.

For the previous seven records: the private user backup has **six estimated journeys totalling 82 km**, no supplied journey date, and **$30 fuel spending**. They belong to FY 2026–27 **provisionally only**. The nominal 82 × $0.91 = $74.62 is a reference, **not an approved deduction**. In the official code archive we intentionally include **no user addresses or ledger**. Import the private ledger only into your signed-in account or local private environment.

## Export a real Excel workbook (code included)

```bash
node scripts/export-xlsx.cjs /path/to/PRIVATE/kosha-master-ledger.json ./KOSHA_FY_2026-27.xlsx 2026-27
```

This outputs Dashboard, Journeys, Expenses, Income, WorkingFromHome, ReviewQueue, and ATO_Rates_Sources sheets. It reads exactly the same JavaScript tax engine used by the app. Do not save personal Excel files under the public website's deploy folder.

## Configure private Supabase account and free Cloudflare Pages site

1. Create a Supabase project on the free tier; use `sql/01_kosha_records.sql` in SQL editor. The table enforces per-owner Row-Level Security. Do not assume RLS equals a security audit.
2. Replace placeholders in `cloud-config.js` using only the Supabase Project URL + **publishable** key. Never paste `service_role` / `sb_secret` keys in browser files.
3. Enable Email auth, confirmations and set the Pages URL in allowed auth redirects.
4. This public repository contains clean source only. Never upload `PRIVATE_DATA`, prior ledgers, receipts, personal workbooks, real addresses, TFNs, ABNs or credentials to GitHub.
5. Deploy the static repo from Cloudflare Pages Free; framework preset None, build command blank, output directory `.`.
6. Sign in, test two-user isolation with **synthetic records**, then import your private ledger via the app's **Import / merge records** control.
7. Verify sign-out, reconnect, delete propagation and sync on a second browser. Do not invite the public until browser E2E, security, audit, backups, privacy and compliance checks pass.

## What is real vs not yet built

**Implemented and locally unit-tested:** browser UI + data entry and editing, separate TFN/ABN workspaces, editable roles, review-first voice drafts, source-backed tax chat, reviewed Obsidian-to-app knowledge publishing, JSON/CSV exports/import, pure ATO candidate calculations, reviewed/unreviewed separation, FY separation, per-car km cap, $30 fuel no double count, WFH fixed-rate 2025–26, downloadable ATO review packet, standard `.xlsx` export, Supabase integration code, basic owner RLS schema.

**NOT verified / NOT implemented:** real user Supabase account, cloud project setup, cloud-synchronised roles, live microphone recognition, live route API or verified driving distances, complete Australian tax rules across every occupation and year, receipt OCR, secure receipt storage, bank integration, complete ABN bookkeeping compliance, actual income-tax payable/refund calculation, ATO lodgment, licensed tax agent services, robust conflict resolution, proper production audit logs, permissioned ChatGPT write-back, Obsidian auto-publishing or a local LLM. The current tax brain is deterministic source retrieval; do not claim that an LLM or registered tax agent is connected.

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
```

See `docs/IMPLEMENTATION_STATUS.md` and `docs/CLAUDE_DEVELOPMENT_BACKLOG.md` for honest next steps.
