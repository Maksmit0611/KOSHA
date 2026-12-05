# KOSHA — implementation status as of 2026-12-05

## Implemented in source
- Static responsive dashboard, CSS dimensional graphics and motion-reduction media query.
- Trip/expense/income/WFH entry; records CRUD (create/edit/delete); filter and search; JSON import/export; CSV export; review report export.
- Cents/km rates 0.88 and 0.91; per-car/year cap; work vs home travel separation; meal and fuel non-double-claim; source-linked review decisions; 2025–26 WFH 70c fixed method.
- Authenticated Supabase browser login and RLS policies **as code**, including a local-only demo fallback when unconfigured.
- Per-record prototype bidirectional sync; file export to seven-sheet `.xlsx` using Node standard library.
- Separate TFN employment and ABN business workspaces with workspace-scoped dashboards and exports.
- Editable TFN/ABN roles, including deletion protection for roles referenced by ledger records.
- Free source-backed tax chat over curated ATO/TPB notes; unsupported questions are escalated instead of guessed.
- Browser voice entry for unreviewed transaction drafts; speech never auto-saves or auto-approves a claim.
- Obsidian-compatible reviewed knowledge vault, privacy-checking publisher and deterministic generated index used by the live chat.
- Free public-repository CI and a GitHub Pages workflow that stages only the synthetic demo files. Pages remains unverified until repository settings and the workflow run succeed.
- Accessibility correction pass: 12px minimum visible UI text, zero destructive tracking, calmer neutral shadows, padded bordered summaries, and no height animation on data bars.
- Private legacy ledger is kept out of the deployable source.

## Verified locally
- Node unit test suite: 48 tests passed, 0 failed at this status update.
- Syntax checks of core JS modules.
- The generated `.xlsx` was structurally inspected and contains 7 worksheets, private ledger 7 records, Dashboard all-distance 82 km, reference $74.62, fuel $30, and candidate car deductions $0.

## Unverified / not built
- A local browser smoke test verified TFN/ABN switching, adding an ABN role, separate car-method content, opening the entry form and receiving a source-backed GST answer. Full automated browser E2E remains unbuilt.
- No real connected Supabase instance tested, no second-user live RLS test, no production audit/revision conflict handling, no validated payment or banking integrations.
- No automatic route distance lookup, evidence vault, local model, actual ATO tax lodgment or regulatory review.
- Browser microphone permission and live speech recognition were not exercised in the automated suite.
- Roles are local workspace settings and are not yet synchronised through Supabase.
- Native WFH 2026–27 rate unknown pending current official confirmation.
- Cloud data will NOT auto-update from conversations without a separately granted, authenticated ChatGPT–KOSHA connector.

## Design consideration for public release
The current browser stores plaintext ledger data in localStorage and backend JSON field, insufficient for the sensitivity of a public multi-user tax platform. Need proper backend validation, audit log, encryption/key management, consent, retention/deletion, backups, rate limiting, security/privacy/compliance review.
