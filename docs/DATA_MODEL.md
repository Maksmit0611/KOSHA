# KOSHA canonical ledger schema

A minimal KOSHA ledger document is `{"schemaVersion":3,"records":[...]}`. The canonical source is the record collection (cloud table in production), **not** Excel, Markdown, an LLM's memory or Obsidian.

## Universal fields
- `id`: durable UUID or imported identifier. Never change an ID when editing.
- `kind`: `trip | expense | income | wfh`.
- `date`: real date as `YYYY-MM-DD`, `""` when unknown. Unknown dates must remain unknown.
- `provisionalTaxYear`: `2026-27`, **only** when actual date missing, not a fabricated event date.
- `revision`: integer used by prototype last-writer-wins synchronisation.
- `employer`: `AIRPORT`, `VU`, `ENGINEERING`, `OTHER` or future workplace ID.
- `evidence`: safe reference to external, securely stored source; do not put identity credentials or full receipts in this text field.
- `reviewed`: user/accountant eligibility review state, NOT ATO acceptance.

## Trip
`from`, `to`, `fromType|toType`: `home|work|other|unknown`, `km`, `distanceStatus` (`estimate|measured`), `direct` Boolean, `stoppedAtHome` Boolean, `vehicle`, `purpose`, `reviewed`. All km count in *driving total*, regardless of tax eligibility. Cap at 5000 deductible km per car per year under cents/km. Reference ATO calculation = all km × rate, always label 'reference only' (private trips included).

## Expense
`category`, `description`, `amount` (AUD), `reimbursed`, `workPct` 0–100, `approvedAmount` if special cases, `reviewed`. `fuel` and `ordinary-meal` counted as budget spending only under our default method. Employee reimbursements reduce or eliminate entitlement. Equipment costing over $300 generally needs depreciation review.

## Income
`amount` gross AUD, `withheld` PAYG amount, `description`. Reconcile against ATO income statements and payslips. Do not mistake tax withheld for a refund estimate.

## WFH
`hours`, `method=fixed`, `reviewed`. 2025–26 fixed rate 0.70 AUD/hour, 2026–27 fixed rate unknown / disabled. Require date, evidence and review; block duplicate phone and internet under fixed method.

## Deletions and revisions
The current browser sync uses tombstones (`record_id, revision, is_deleted`). This is a **prototype last-writer-wins** approach; data collisions and time skew need secure server-revision handling before public use. The current `kosha_records` stores plaintext JSON under RLS; migrate to a structured schema and audited history for launch.

## Private receipt images
Receipt bytes never enter the ledger, localStorage, JSON/CSV/XLSX exports or public site. `kosha_receipts` stores owner ID, ledger record ID, generated object path, MIME type, byte size and SHA-256. The browser accepts JPEG/PNG up to 5 MB, re-encodes it to remove embedded metadata, inserts metadata for an active owner record, then uploads to the private `kosha-receipts` bucket with `upsert:false`. PDFs, SVG, permanent public URLs and OCR are deliberately excluded. Production still needs malware scanning, retention, authenticated preview/delete and orphan cleanup.

## Import/export contract
- Browser import accepts a list `[]` or `{"records":[]}`; merges by `id`, imported newer `revision` wins.
- Browser JSON download preserves all client records (contains private financial data).
- Browser CSV is scoped to selected financial year; Excel can open it.
- `node scripts/export-xlsx.cjs private-master.json output.xlsx 2026-27` generates a **real .xlsx** with seven tabs (no external npm deps).
- Source of rate and eligibility classification is `tax-rules.js`; never recreate contradictory Excel-only rate definitions.
