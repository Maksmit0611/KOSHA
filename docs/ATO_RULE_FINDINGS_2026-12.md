# KOSHA — ATO rule findings, December 2026

**Research date: 23 December 2026.** Produced by four parallel specialist passes (employee/TFN,
sole trader/ABN, substantiation/audit, engine implementation) against live ato.gov.au and
legislation.gov.au pages. Nothing here is from memory.

Status key: **VERIFIED** = read off a live official page or the Act's own text in this pass ·
**UNVERIFIED** = URL exists but treatment not confirmed; must not drive a calculation.

---

## 1. The finding that changes the engine: s 25-130 standard deduction

**VERIFIED from the Act's own text** — *Treasury Laws Amendment (Tax Reform No. 1) Act 2026*
(No. 49, 2026), assented 26 June 2026, Schedule 4 Part 1.
Source: https://www.legislation.gov.au/C2026A00049

New **ITAA 1997 s 25-130 Standard deduction for work-related expenses** (Sch 4 item 3):

- Eligibility (s 25-130(1)): an individual, an Australian resident at any time in the year,
  who derives **assessable labour income**.
- Amount (s 25-130(2)): the **lesser of $1,000 and total assessable labour income**, reduced
  but not below zero by that year's deductions under:
  (c) s 8-1 general deductions, to the extent incurred in gaining assessable labour income;
  (d) **Division 28 car expenses**;
  (e) s 25-100 travel between workplaces;
  (f) s 25-10 repairs, Subdiv 40-B and Subdiv 40-D depreciating assets;
  (g) s 25-125 COVID-19 tests.
- **Carve-outs (s 25-130(3)) — disregarded in that reduction, so they stack on top:**
  (a) income protection insurance premium; (b) personal sickness insurance premium;
  (c) accident insurance premium; (d) **membership of a trade, business or professional
  association**.
- Assessable labour income (s 25-130(4)): amounts subject to withholding under TAA Sch 1
  s 12-35 (employee), 12-40 (company director), 12-45 (office holder), 12-47 (religious
  practitioners), 12-50 (return to work), Subdiv 12-C (termination/retirement), and
  para 12-110(1)(ca) (parental leave pay). **ABN business income is not labour income.**
- Application (Sch 4 item 17(1)): **assessments for the 2026-27 income year and later.**
  The ATO states the standard deduction is **not** available for Tax Time 2025-26.
- Draft guidance: **LCR 2026/D5** (draft, not final).

### What this means in practice

    claimable work total = max(itemised non-carve-out, min($1,000, labour income)) + carve-outs

So from 2026-27, **an itemised work-expense claim below $1,000 is worth nothing extra** — the
standard deduction already covers it. The only work-related outgoings that still give a
dollar-for-dollar benefit under the cap are the four s 25-130(3) carve-outs. Car deductions
under Division 28 **do** erode the cap.

This is a legislated entitlement, not a planning strategy. It is implemented in
`tax-rules.js` as `standardDeduction(records, year)` and covered by
`tests/standard-deduction.test.cjs`.

### Related repeals in the same Schedule (all from 2026-27, item 17(1))

| Item | Effect |
|---|---|
| 4 | s 28-180 repealed (award transport car expenses) |
| 8 | new s 40-425(9): **cannot** allocate an asset to a low-value pool if mainly for assessable labour income. Item 17(2) grandfathers assets already pooled for 2025-26 or earlier |
| 11 | **"Sections 900-35 to 900-45 — Repeal the sections"** — the **$300** total work-expense exception and the **$150** laundry exception cease. The **$10/$200** small-expense rule is **s 900-125**, which no item of Sch 4 touches |
| 12 | Subdivision 900-I repealed (award transport payments) |
| 14 | s 995-1 definitions of *award transport payment* and *laundry expense* repealed |
| — | new s 40-291A: optional **50%** fixed reduction of a balancing adjustment amount for assets used to produce assessable labour income where s 25-130 was deducted |

**Warning — ATO guidance lags the law.** The "Records you need to keep" page still presents
the $300/$150 exceptions with no year caveat. TR 97/24 and PS LA 2005/7 carry
notices that they "will be updated in due course to reflect the changes introduced by the
Treasury Laws Amendment (Tax Reform No. 1) Act 2026". The Act controls.

**Correction, 2026-12-24.** The first draft of this file (local commit `88658be`, amended
before any push) said item 11
also ends the $10/$200 small-expense exception. It does not. That rule is ITAA 1997 s 900-125
("Evidence of small expenses": each expense $10 or less, total $200 or less, and you may make
the record yourself), read from the AustLII consolidated text on 2026-12-24. Item 11 repeals
ss 900-35 to 900-45 and item 12 repeals Subdivision 900-I; neither names s 900-125. No
deduction amount changed. Not checked: whether any other Act amends s 900-125.

### Other schedules of the same Act (noted, not implemented)

- Sch 1 — CGT: deemed sale 30 June 2027 / reacquisition 1 July 2027; indexation returns for
  resident individuals and trusts for CGT events on or after 1 July 2027; new Division 119
  minimum rate of tax on capital gains, from 1 July 2027.
- Sch 2 — negative gearing on residential property limited to new builds (new s 26-155),
  **2027-28 onward**; excludes interests acquired before 7.30 pm ACT, 12 May 2026, and new
  residential dwellings.
- Sch 3 — Working Australians tax offset (s 61-155/61-160): lesser of **$250** and the tax on
  net labour income; non-refundable, non-transferable, no carry-forward; **2027-28 onward**.
- Sch 4 Pt 2 — FBT s 58X eligible work related items narrowed to portable electronic device,
  computer software, protective clothing, briefcase, tool of trade, **and not under a salary
  packaging arrangement**; FBT years from 1 April 2027.
- Sch 5 — SMSF limited recourse borrowing restricted to business real property.

---

## 2. Verified rates and thresholds, FY2025-26

| Item | Value | Status |
|---|---|---|
| Cents per km, 2025-26 | **88c/km** | VERIFIED |
| Cents per km, 2026-27 | **91c/km — published** on the ATO method page | VERIFIED |
| Cents/km cap | **5,000 work km, per car, per year.** Joint owners using the car for separate income-producing purposes may each claim up to 5,000 km | VERIFIED |
| WFH fixed rate, 2025-26 | **70c per work hour** (also 2024-25; 67c was 2022-23/2023-24) | VERIFIED |
| WFH fixed rate, 2026-27 | **UNPUBLISHED** — keep `null` | VERIFIED as unpublished |
| Car depreciation limit, 2025-26 | **$69,674**; excess permanently lost; effective life generally 8 years | VERIFIED |
| EV/PHEV home charging | **4.2c/km**, 2022-23 to 2025-26, PCG 2024/2 | VERIFIED |
| Overtime meal reasonable amount | **$38.65 per meal**, TD 2025/4 | VERIFIED |
| DGR donations | **No minimum — the $2 threshold was removed, backdated to gifts from 1 July 2024** | VERIFIED |
| GIC and SIC | **Not deductible if incurred on or after 1 July 2025** | VERIFIED |
| Professional association subscription | Full cost if related to earning employment income; **capped at $42 per subscription per year** where it does not directly relate | VERIFIED |
| Concessional super cap | **$30,000** for 2025-26; **$32,500** from 1 July 2026 | VERIFIED (single source; a second pass could not confirm) |
| Carry-forward unused cap | Total super balance **< $500,000** at 30 June of the previous year; up to **5** prior years from 2018-19; oldest used first | VERIFIED |
| Instant asset write-off | **$20,000 per asset**, aggregated turnover **< $10m**, simplified depreciation applied. Made **permanent from 1 July 2026** by *Treasury Laws Amendment (Tax Reform No. 2) Act 2026* (**Act No. 71 of 2026**, assent 26 August 2026). Over threshold → small business pool 15% first year, 30% thereafter | VERIFIED via bill status page; the ATO new-legislation page and APH Bills Digest 26bd070 both **predate assent** and still describe a $1,000 reversion risk — do not cite them |
| GST registration | **$75,000** turnover ($150,000 non-profit); **immediately regardless of turnover** for taxi, limousine and ride-sourcing; register **within 21 days** | VERIFIED |
| PAYG instalments (individual) | Enters when **all three**: instalment income ≥ **$4,000**, tax payable ≥ **$1,000**, notional tax ≥ **$500** | VERIFIED |
| Non-commercial losses | Income requirement **< $250,000** (taxable income + reportable fringe benefits + reportable super + net investment losses) **and** one of four tests: assessable income ≥ $20,000 · tax profit in 3 of 5 years · real property ≥ $500,000 · other assets ≥ $100,000 (**excludes cars and motorcycles**) | VERIFIED |
| Sole trader super guarantee | **None payable for yourself.** Personal contributions deductible generally until age 75, but only after a valid **notice of intent (s 290-170)** and the fund's **acknowledgment** | VERIFIED |

### FY2025-26 substantiation ($300 and $150 valid this year, repealed next year)

- **$300** total work-related expenses without full written evidence. **Excludes car expenses,
  meal allowances, award transport payments allowance and travel allowance expenses.** Over
  $300 → full written evidence for **all** claims, not just the excess. It is **not** an
  automatic $300 deduction.
- **$150** laundry (wash/dry/iron, **excluding dry-cleaning**) at **$1 per load** work-only or
  **50c per load** mixed. The $150 sits **inside** the $300 — they do not stack to $450.
- **$10 or less** small expenses where no receipt is obtainable, **capped at $200 per year**.
  This is **s 900-125**, which Act No. 49 of 2026 does **not** repeal, so it is not limited to
  2025-26. KOSHA does not apply it in any year.
- Retention **5 years** from lodgment; longer for decline in value (5 years from the last
  claim), CGT assets, disputes, and logbooks (5 years after the last year relied on).
- A valid record shows cost, supplier, nature, date of expense **and** date of the document —
  **plus** a record of how the expense relates to earning income. **A bank or credit card
  statement alone is not written evidence.**

### Logbook

Valid **5 years**; must cover **at least 12 continuous weeks** *and* be broadly representative
(two separate tests). Each journey records reason/purpose, destination, start and end odometer,
total km, entered at the end of the journey or as soon as possible after. Odometer readings
required for both the logbook period and the start/end of each income year's ownership.
Becomes invalid on a **change of circumstances** that destroys representativeness — the ATO's
named examples are **changing jobs** and **moving house**. Multi-car logbooks must cover the
same period.

### Working from home — the rule that changed

The fixed-rate method now requires **a record of all hours actually worked from home for the
entire income year**. **"An estimate of your hours won't be acceptable."** The ATO's own
example disallows an estimated eight-month block while allowing the contemporaneously recorded
four-month block — so the engine must disallow **per period**, not void the whole claim. The
70c rate covers phone, internet, data, electricity, gas, stationery and consumables: **no
separate phone or data claim at all**, even for work calls on non-WFH days. Depreciating
assets, their repairs, and items ≤ $300 remain claimable **on top**.

---

## 3. Sole trader (ABN) — what differs from an employee

Available to a sole trader and never to an employee: **home office occupancy** (rent, mortgage
interest, rates, land tax) where an area is used **exclusively** as a place of business and has
the **character of a place of business**; business insurance including loss of profits;
accounting and activity-statement fees; **bad debts** (accruals basis, written off in writing
**before** year end); business travel with a **compulsory travel diary at 6+ consecutive
nights**; trading stock; business loan interest; website running costs; subcontractor payments;
items **$100 or less** immediately deductible; the floor-area method for running costs.

**Two interacting traps, both flagged for a registered tax agent before they drive advice:**

1. **Occupancy expenses cost the main residence exemption.** The gain not exempt is the same
   percentage for which mortgage interest could have been deducted — **entitlement, not actual
   claiming, is the trigger**. A modest annual deduction can surrender tens of thousands of
   dollars of future CGT exemption.
2. **PSI denies occupancy outright.** Where the PSI rules apply, no deduction for rent,
   mortgage interest, rates or land tax for a residence; no payments to **associates for
   non-principal work** (bookkeeping, invoicing, admin, running the home office); no super for
   associates doing non-principal work. Running costs such as heating and lighting survive.
   PSI = income mainly (>50%) from your own skills or efforts. Escape routes: the **results
   test** (all three conditions for ≥75% of PSI) or one of the unrelated clients / employment /
   business premises tests **and** **less than 80%** of PSI from one entity and its associates
   — associates include related companies, so two invoicing entities under common ownership are
   **one client**.

The PSI determination must run **before** the deduction engine, not after.

---

## 4. UNVERIFIED — must not drive a calculation

Treatment not confirmed this pass (URL exists, page not read): taxi/rideshare/public transport,
award transport payments, removal and relocation, home phone and internet, computers and
software, tools and equipment, stationery, books and periodicals, bags and cases, interest to
buy work items, professional memberships and accreditations, working with children check,
agency fees and commissions, election expenses, investment income deductions, entertainment and
functions.

Not located at all: a live ATO page stating fines and penalties are non-deductible (s 26-5
ITAA 1997 is the basis — verify before encoding). The per-destination and per-meal dollar
tables in **TD 2025/4**. Whether a **TD 2026/x** exists for 2026-27 travel and overtime meals.
Small business boosts (skills and training, technology investment, energy incentive —
eligibility windows may have closed before 1 July 2025). Small business income tax offset rate.
TPAR obligations. Simplified trading stock rules. Website build vs run capital treatment.

**The ATO restructured its URL tree.** Several previously valid deduction paths now 404. Any
citation URL stored in KOSHA needs a 404 sweep.

---

## 5. Human tax reviewer required before user-facing advice

Per the `kosha-ato-source-auditor` skill's rule on contested or high-impact interpretations:
the s 25-130 standard deduction and the 2026-27 substantiation repeals; the GIC/SIC change; the
$2 donation removal; the PSI ↔ occupancy ↔ CGT main-residence chain; and the permanent $20,000
instant asset write-off (where the ATO's own guidance pages are out of date).
