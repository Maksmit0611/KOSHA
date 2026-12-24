# How KOSHA works

KOSHA is a static browser app: plain HTML, CSS and JavaScript with no build step and no
framework. One deterministic rules engine (`tax-rules.js`) produces every number on screen and
in every export. No AI model calculates or approves a deduction.

All screenshots below come from `demo-index.html` running the synthetic seed
(`kosha-seed.js`). They were captured on 2026-12-24 in a fresh Chromium profile (1440 × 900 and
390 × 844, reduced motion). The seed and the default roles use generic workplace labels
(Employer A, B, C). Real employer names belong only in the roles a user saves in their own
browser, never in source.

![Overview dashboard](images/overview.png)

## Architecture

```mermaid
flowchart LR
  UI["Add transaction dialog<br/>or voice draft"] --> APP["app.js<br/>validate, revision, persist"]
  APP --> LS[("localStorage<br/>kosha-mvp-records-v1")]
  LS --> APP
  APP --> ENGINE["tax-rules.js<br/>deterministic engine"]
  ENGINE --> DASH["Dashboard views"]
  ENGINE --> REPORT["ato-report.js<br/>review packet JSON"]
  ENGINE --> XLSX["ledger-xlsx.js and<br/>scripts/export-xlsx.cjs"]
  APP -- "kosha:changed" --> SYNC["cloud-sync.js<br/>optional Supabase"]
  SYNC --> CORE["cloud-sync-core.js<br/>newest revision wins"]
```

The ledger record array is the only source of transaction facts. The dashboard, the review
packet, CSV, JSON and both Excel exporters all read that array and call the same engine, so
they cannot disagree.

### Scripts and load order

Both pages load plain `<script defer>` files in this order. Each module attaches one global and,
where it is pure, also exports itself for Node tests.

| Order | File | Global | What it does |
| --- | --- | --- | --- |
| 1 | `tax-rules.js` | `TaxRules` | Rates, tax-year boundaries, trip and expense classification, `calculateYear`, `logbook`, `standardDeduction`, `substantiation` |
| 2 | `ato-report.js` | `KoshaAtoReport` | Per-record review packet with reasons and ATO source links |
| 3 | `workspace-profile.js` | `KoshaWorkspace` | TFN/ABN mode and editable roles; stores no tax identifiers |
| 4 | `voice-entry.js` | `KoshaVoiceEntry` | Turns browser speech into an editable draft; never saves or approves |
| 5 | `knowledge-index.js` | `KOSHA_KNOWLEDGE_INDEX` | Generated index of reviewed notes (do not edit by hand) |
| 6 | `knowledge-brain.js` | `KoshaKnowledgeBrain` | `search` and `ask` over that index, citation first |
| 7 | `receipt-storage.js` | `KoshaReceiptStorage` | Private JPEG/PNG upload to Supabase Storage (cloud mode only) |
| 8 | `app.js` | `KoshaSyncBridge` | UI state, forms, CRUD, rendering, imports and exports |
| 9 | `ledger-xlsx.js` | `KoshaXlsx` | In-browser seven-sheet `.xlsx` builder, no npm packages |
| 10 | `motion.js` | — | Count-up animation on figures; skipped under reduced motion |
| 11–14 | `cloud-config.js`, Supabase JS, `cloud-sync-core.js`, `cloud-sync.js` | `KoshaSyncCore` | Sign-in and sync; **`index.html` only** |

`demo-index.html` differs from `index.html` in two ways: it also loads `kosha-seed.js`, and it
loads none of the cloud scripts. CI publishes only the demo page to GitHub Pages.

## How a record moves through the app

1. **Entry.** The *Add transaction* dialog has four tabs: journey, expense, income and work
   from home. *Speak* fills the same form as a draft; the user still reviews and saves it.
2. **Save.** `onSave()` validates the fields, bumps the record's `revision`, writes the array to
   `localStorage` with `persist()` and fires a `kosha:changed` event.
3. **Classify.** `TaxRules.eligibleTrip()` and `TaxRules.eligibleExpense()` return
   `{status, reason, source}`, where status is `potential`, `review` or `private`, and source
   is an official ATO or legislation URL.
4. **Calculate.** `TaxRules.calculateYear(records, year)` returns income, PAYG withheld,
   driving totals, the cents/km reference value, deductions and review counts.
   `standardDeduction()` and `substantiation()` run beside it.
5. **Render.** `render()` shows the current view and redraws its panels. `motion.js` listens
   for `kosha:changed` and animates figures unless the user prefers reduced motion.
6. **Export.** JSON backup, CSV for the selected year, the ATO review packet and the Excel
   workbook all reuse steps 3 and 4.
7. **Sync (optional).** In `index.html`, `cloud-sync.js` listens for `kosha:changed` and pushes
   records to the `kosha_records` table under row-level security. `cloud-sync-core.js` merges
   per record: the newest `revision` wins, remote wins ties, and deletions travel as tombstones.

### Engine rules in brief

| Area | Behaviour |
| --- | --- |
| Cents per km | 88c (2025-26), 91c (2026-27); 5,000 km cap per car per year |
| Trips | Direct job-to-job travel is `potential`; home-to-work commuting, a stop at home or a non-direct leg is `private`; anything unclear is `review`. All kilometres count in the driving total; only reviewed eligible kilometres count toward the deduction |
| Fuel and car running costs | Never added on top of cents/km. Listed under the separate logbook method at the work-use % the user enters |
| Work from home | 70c per hour fixed rate for 2025-26; the 2026-27 rate stays unset until published |
| Standard deduction | ITAA 1997 s 25-130 from 2026-27: $1,000 cap, shown beside the itemised total, never substituted for it |
| Written evidence | From 2026-27 a reviewed claim with no evidence note is flagged, never removed from the total |
| ABN income | Marked `businessIncome` so it never counts as labour income for s 25-130 |

Sources and verification status for each rule are in
[`ATO_RULE_FINDINGS_2026-12.md`](ATO_RULE_FINDINGS_2026-12.md) and
[`ATO_RULES_AND_SOURCES.md`](ATO_RULES_AND_SOURCES.md).

## UI and UX tour

The layout is a sidebar (seven views plus tools) and a main column. Each view opens with a
two-part heading whose second half is an italic accent word, then a workspace banner, then
its panels.

### Overview

Shows tracked deduction candidates, the rules-engine summary (eligible km, items awaiting
review, private or excluded items) and the canonical ledger strip: all recorded driving, the
cents/km reference, fuel spending and calculated candidates. The reference value is labelled
"not an approved claim".

### TFN and ABN workspaces

The TFN / ABN switch in the top bar filters every view to one workspace. Business income and
costs never mix with employee records, and neither workspace stores a TFN or ABN.

![ABN workspace](images/abn-workspace.png)

### Journeys

Every trip shows its status as a pill: verified work journey, awaiting confirmation, or
private. Distances stay marked as estimates until measured.

![Journeys view](images/journeys.png)

### Expenses

Each expense shows its category, its classification and whether an evidence reference has
been entered. Fuel and car running costs read "logbook method only".

![Expenses view](images/expenses.png)

### Standard deduction and evidence panel

Shows the s 25-130 cap, the itemised claim, the standard top-up, carve-outs that stack on top,
and which basis is higher. The orange block lists claims with no evidence reference.

![Standard deduction panel](images/standard-deduction.png)

### Car methods

Cents per km and logbook sit side by side as separate methods. KOSHA never switches between
them; the user chooses one per car per year.

![Car methods view](images/car-methods.png)

### Tax brain

A source-backed chat over curated ATO and TPB notes. Each answer card links its official
source. Questions outside the reviewed notes are escalated, not guessed.

![Tax brain view](images/tax-brain.png)

The notes start as Markdown in `brain-vault/Published/`. `npm run knowledge:build` runs
`scripts/publish-knowledge.cjs`. It publishes only notes marked `kosha_publish: true`, and it
rejects superseded notes, notes without a reviewer and review date, sources outside approved
government domains, and text that matches its private-data patterns. It writes
`knowledge-index.js` with a SHA-256 stamp, and CI fails if the committed index is stale.

### Add transaction dialog

One dialog with four tabs. A live preview line shows the potential value before the yearly
cap. Two checkboxes record whether the trip was direct and whether its facts were checked;
nothing counts as a deduction until the second one is ticked.

![Add transaction dialog](images/add-record.png)

### Mobile

Below 990 px the sidebar narrows to an icon rail. Below 650 px it becomes a bottom navigation
bar and cards stack in one column.

<img src="images/mobile-overview.png" alt="Mobile overview" width="300">

## Design system

- **Colour tokens** (`:root` in `styles.css`): `--ink #132a2c`, `--forest #0e3535`,
  `--teal #006c62`, `--mint #c8ffab`, `--paper #f6f8f5`, `--muted #758584`,
  `--stroke #e8edeb`.
- **Type:** DM Sans and Manrope from Google Fonts; Georgia italic for the accent word in each
  heading.
- **Breakpoints:** 1220 px, 990 px and 650 px.
- **Motion:** count-up figures and CSS depth effects only. `prefers-reduced-motion: reduce`
  turns them off, and data bars never animate their height.
- **Accessibility:** 12 px minimum visible text; `aria-current` on the active view;
  `aria-pressed` on the TFN/ABN switch; `aria-live="polite"` on previews, answers and toasts;
  `role="alert"` on form errors.

## Privacy boundaries in the code

- No TFN, ABN or bank-detail field exists in the record forms or the schema. The only
  credential field is the Supabase email/password sign-in that `cloud-sync.js` adds to
  `index.html`.
- Receipt images never enter the ledger, `localStorage` or any export. They go to a private
  Supabase bucket keyed by record ID.
- The public demo loads only synthetic data and no cloud configuration.
- `localStorage` is a convenience cache, not hardened storage for sensitive data.

## Testing

| Command | What it runs |
| --- | --- |
| `npm test` | Node unit tests (`tests/*.test.cjs`): engine, report, sync merge, workspace, knowledge, markup checks |
| `npm run test:e2e:local` | Two Chromium tests against the demo: persistence after reload, refusal to store receipt bytes |
| `npm run test:e2e:cloud` | Two-user isolation against a live Supabase project; skips without test secrets |
| `npm run knowledge:build` | Rebuilds the knowledge index |

CI (`.github/workflows/kosha.yml`) runs the unit tests, the local browser tests, the
knowledge-index check and `node --check` on every browser script before it publishes the demo.
