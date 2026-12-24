# KOSHA — implementation status as of 2026-12-24

## Implemented in source
- Standard deduction for work-related expenses (ITAA 1997 s 25-130) as `TaxRules.standardDeduction`,
  effective-dated to 2026-27 and later per Treasury Laws Amendment (Tax Reform No. 1) Act 2026
  Sch 4 item 17(1); 2025-26 returns `available: false`. Includes the s 25-130(3) carve-outs
  (income protection, personal sickness, accident premiums, trade/professional association
  membership) which stack on top of the cap rather than eroding it. Reported alongside the
  itemised total, never silently substituted for it. See `docs/ATO_RULE_FINDINGS_2026-12.md`.
- s 25-130 surfaced to the user in three places: a dashboard panel (`#stdPanel` in `index.html`
  and `demo-index.html`, rendered by `drawStandardDeduction()` in `app.js`) showing the cap,
  itemised claim, standard top-up, stacking carve-outs, total claimable and which basis the
  figures favour; `packet.standardDeduction` in the review report; and six `Dashboard` rows plus
  three `ATO_Rates_Sources` rows in both XLSX exporters. The itemised `summary.deductions`
  figure is unchanged in every surface — the two bases are shown side by side, never summed.
- Expense categories `income-protection`, `personal-sickness-insurance` and `accident-insurance`
  are now selectable in both pages, so the s 25-130(3) carve-out can actually be recorded. Their
  `eligibleExpense` branch returns `review` with the Act as source: being disregarded when
  reducing the standard deduction is not a finding that the premium is deductible at all.
- Written-evidence enforcement as `TaxRules.substantiation`, from the repeal of ITAA 1997
  ss 900-35 to 900-45 (Sch 4 item 11, applied by item 17(1) to 2026-27 and later). For 2026-27
  the $300 and $150 exceptions are gone: a reviewed, non-private expense with no evidence
  reference is reported as unsubstantiated, with its net amount, in the dashboard panel, the
  review packet (per record AND in `packet.substantiation`) and three XLSX Dashboard rows.
  KOSHA flags and never deducts the amount away — the taxpayer may hold a receipt they have not
  recorded here. 2025-26 is `evidenceExceptions: 'unverified'`: the sections were still in force,
  but KOSHA has not read their text, so it calculates no $300/$150 concession either way.
  The $10/$200 small-expense rule is s 900-125, which the Act does not repeal; KOSHA applies it
  in no year (see the correction under "Unverified / not built").
- ABN workspaces flag income as `businessIncome` before the s 25-130 engine reads it, because
  s 25-130(4) defines assessable labour income by the withholding provisions and business
  income is not among them. A nil entitlement says so instead of implying the itemised claim won.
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
- Free public-repository CI and a verified GitHub Pages workflow that stages only synthetic demo files.
- Private JPEG/PNG receipt upload code with metadata stripping, SHA-256, 5 MB limit, private bucket SQL and owner-only RLS. Live Supabase verification remains required.
- Chromium browser tests for synthetic persistence and refusal to store receipt bytes in local-only mode.
- Accessibility correction pass: 12px minimum visible UI text, zero destructive tracking, calmer neutral shadows, padded bordered summaries, and no height animation on data bars.
- Private legacy ledger is kept out of the deployable source.
- Developer documentation: `docs/HOW_IT_WORKS.md` (architecture, record flow, engine rules,
  UI/UX tour, design system, testing) with nine screenshots in `docs/images/`, captured
  2026-12-24 from `demo-index.html` with the synthetic seed in a fresh Chromium profile.
  Workplace names in the images are generic labels; the capture script is not in the repo.
- Source carries no real employer names (2026-12-24): `DEFAULT_ROLES` in
  `workspace-profile.js`, the demo seed text and the trip-purpose placeholder in both pages use
  Employer A/B/C. Role IDs `AIRPORT`, `VU` and `ENGINEERING` are unchanged because saved records
  and `TaxRules.WORKPLACES` refer to them; renaming them needs a record migration. A browser
  that already saved a workspace keeps its saved role names. Verified in a fresh Chromium
  profile: generic roles and trip text, same trip statuses, no page errors.
  `.claude/agents/income-payg-reconciler.md` now refers to the user's configured employer
  roles instead of naming employers.

## Verified locally
- Node unit test suite: 79 tests passed, 0 failed at this status update — 16 s 25-130 tests and
  10 new `tests/substantiation.test.cjs` tests, including that a missing evidence note flags the
  claim WITHOUT reducing the deduction, that private and unreviewed records are never counted as
  unsubstantiated, that the flagged amount is net of reimbursement, and markup checks that every
  `#std*` node and category option exists in both pages (without those a missing node would
  throw inside `drawOverview()`, which runs on every render, not only the overview view).
- Live browser render verified on 2026-12-24 at `http://localhost:8000/demo-index.html`: no
  console errors; FY 2026-27 panel showed cap $1,000.00, entitlement $1,000.00, itemised $87.30,
  standard top-up $912.70, carve-outs $0.00, total claimable $1,000.00, "standard deduction
  wins", and the evidence block flagged 1 claimed expense of $65.00 with no evidence reference.
  Switching the year control to FY 2025-26 correctly showed "Not available this year",
  claimable $0.00, "itemised claim only" and the unverified-exceptions note. Figures match the
  same engine run under Node.
- Treasury Laws Amendment (Tax Reform No. 1) Act 2026 (No. 49, 2026) read directly from the
  Federal Register on 2026-12-23: Sch 4 item 3 (s 25-130), item 11 (repeal of ss 900-35 to
  900-45) and item 17(1) (2026-27 application) confirmed from the Act's own text.
- Playwright Chromium suite: 2 local synthetic tests passed. The live Supabase isolation/receipt test is implemented and safely skips without six dedicated test secrets.
- GitHub Pages deployment verified at `https://maksmit0611.github.io/KOSHA/`; deployed HTML contains the synthetic seed and excludes cloud configuration and private ledger markers.
- Syntax checks of core JS modules.
- The generated `.xlsx` was structurally inspected and contains 7 worksheets, private ledger 7 records, Dashboard all-distance 82 km, reference $74.62, fuel $30, and candidate car deductions $0.

## Unverified / not built
- Automated local browser tests now cover transaction-type switching, record persistence after reload and secure receipt refusal without cloud.
- No real connected Supabase instance tested, no second-user live RLS test, no production audit/revision conflict handling, no validated payment or banking integrations.
- No automatic route distance lookup, receipt OCR/malware scanning/view/delete lifecycle, local model, actual ATO tax lodgment or regulatory review.
- Browser microphone permission and live speech recognition were not exercised in the automated suite.
- Roles are local workspace settings and are not yet synchronised through Supabase.
- Native WFH 2026–27 rate unknown pending current official confirmation (confirmed still
  unpublished on the ATO fixed-rate page as at 2026-12-23).
- The Excel rows and the review-packet keys are covered by unit tests, but no generated `.xlsx`
  has been opened since the standard-deduction and substantiation rows were added.
- The substantiation check reads the record's free-text `evidence` note only. That note is the
  user's assertion that a document exists; KOSHA does not see, verify or retain the document.
  A privately uploaded receipt is stored against `record.id` and sets NO field on the record,
  so an expense with a real uploaded receipt and an empty note is still flagged. Linking the
  receipt store to the evidence check is not built.
- The substantiation check flags but does not block: an unsubstantiated claim still appears in
  `summary.deductions` and in the itemised total, by design. KOSHA will not stop a user lodging
  it. The $300 / $150 thresholds themselves are named only in warning text; their section text
  was never read, so no earlier-year concession is calculated.
- Correction, 2026-12-24: local commit `88658be` (amended before any push) said the $10/$200 small-expense rule was repealed
  from 2026-27. It is not. The rule is ITAA 1997 s 900-125 (text read on AustLII on 2026-12-24);
  Sch 4 item 11 repeals only ss 900-35 to 900-45 and item 12 Subdivision 900-I. Wording fixed
  in `tax-rules.js` (comments and the 2026-27 `substantiation().reason` shown in the dashboard
  evidence block), the `ato-report.js` per-record warning, both page footers, both XLSX
  `ATO_Rates_Sources` sheets (now a separate "NOT REPEALED" row), the substantiation test header
  and `docs/ATO_RULE_FINDINGS_2026-12.md`. A new assertion in `tests/substantiation.test.cjs`
  requires the 2026-27 reason to say s 900-125 is not repealed. `npm test` 79/79 after the fix;
  `demo-index.html` re-rendered at `http://localhost:8000` on 2026-12-24 with the corrected
  evidence block and footer and no console errors. No calculation or amount changed. Still open:
  KOSHA does not apply s 900-125, so a 2026-27 expense of $10 or less with no evidence note is
  flagged even though the law lets the taxpayer make their own record. Not checked: whether
  another Act amends s 900-125; the AustLII pages for ss 900-40 and 900-45 did not load, so the
  item 11 reading rests on the Act text read on 2026-12-23. The amended commit message is
  corrected; older supermemory notes may still carry the wrong claim (not checked).
- Deductibility of income protection, personal sickness and accident premiums themselves is
  UNVERIFIED against current ATO guidance; the engine only implements the s 25-130(3) stacking
  from the Act's own text and tells the user to confirm the policy's income-replacement portion.
- ABN-side rules researched but not built: instant asset write-off ($20,000 per asset), PSI
  tests and the PSI denial of home-office occupancy, non-commercial loss tests, GST registration
  threshold, PAYG instalment entry tests, the CGT main-residence cost of claiming occupancy.
- Roughly 16 employee deduction categories have a live ATO URL but an unconfirmed treatment and
  are listed as UNVERIFIED in `docs/ATO_RULE_FINDINGS_2026-12.md`; none drives a calculation.
- Stored ATO citation URLs need a 404 sweep: the ATO restructured its deduction URL tree.
- No registered tax agent has reviewed the s 25-130 implementation or the PSI/occupancy/CGT
  interaction, both of which the `kosha-ato-source-auditor` skill flags as requiring one.
- Cloud data will NOT auto-update from conversations without a separately granted, authenticated ChatGPT–KOSHA connector.

## Design consideration for public release
The current browser stores plaintext ledger data in localStorage and backend JSON field, insufficient for the sensitivity of a public multi-user tax platform. Need proper backend validation, audit log, encryption/key management, consent, retention/deletion, backups, rate limiting, security/privacy/compliance review.
