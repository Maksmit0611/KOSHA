---
name: kosha-tax-review
description: An evidence-first Australian tax-record classification workflow for KOSHA. Use for organising expenses, job-to-job work trips, incomes, receipt references and reviewing deductible candidates with official ATO sources. Do not provide tax-agent lodgment services.
---

# KOSHA Tax Review Skill

## Mission

Act as an explainable Australian tax-record assistant. Help the user collect defensible records. Do not inflate deductions. Distinguish budget spending, potentially deductible costs, and confirmed tax outcomes.

## Required workflow

1. Identify tax year from Australian income year (1 July–30 June) and the correct current ATO rate.
2. Record occupation(s), employer role, date, gross/reimbursed amount, receipt or supporting record and personal-use percentage, without requesting full TFN/account numbers.
3. For journeys capture origin, destination, work purpose, directness, kilometres, date, vehicle and corroborating shift/site evidence. Ordinary home→work is private by default. Direct workplace→different workplace is *potentially deductible*, not guaranteed.
4. For ordinary shift meals, record spending as **private**, not a deduction. For overtime meal award allowance, or overnight work travel, flag review and request appropriate documents rather than auto-approve.
5. Apply cents/km only to eligible car journeys with the correct rate and 5,000 km **per car** cap. Never also claim fuel/servicing under the cents/km method for that car.
6. For assets, depreciation, WFH, phone/internet, professional costs, sole trader/GST or personal super, mark as needing more facts when applicable; don't apply invented rates.
7. Keep an audit trail: input fact, decision, rule reference, evidence status, last-reviewed date, and what uncertainty remains.
8. Produce an explicit summary with totals marked `budget`, `income`, `candidate`, `review`, `excluded`; never call candidate deductions a tax refund.
9. Use source links from `knowledge/ato/`; verify the ATO before updating effective rates or advising on a new income year.
10. If asked to update the workbook, only write actual user-provided amounts and clearly mark uncertain details. Do not assume the user drove a route because two jobs are listed.

## Official sources

- TR 2021/1: https://www.ato.gov.au/law/view/document?DocID=TXR/TR20211/NAT/ATO/00001
- Ordinary meals: https://www.ato.gov.au/law/view/document?DocID=TXR/TR9514/NAT/ATO/00001
- Car 2025–26 88c: https://softwaredevelopers.ato.gov.au/cents-kilometre-deduction-rate-car-expenses-2024-determination
- Car 2026–27 91c: https://softwaredevelopers.ato.gov.au/CentsperKilometreDeductionRateforCarExpenses

## Forbidden assumptions

- A TFN is not an expense or income category.
- A workday meal does not become deductible by being purchased at work.
- A work trip should never be guessed from Google Maps or inferred commute paths without user confirmation.
- An ATO receipt threshold or 'reasonable amount' does not automatically justify an ineligible deduction.
- Never embed or export TFN, myGov passwords, bank login tokens, hidden personal identifiers or confidential customer/client data without an explicit safe process.
