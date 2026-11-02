---
name: kosha-trip-auditor
description: Audit Australian work journeys leg by leg, distinguishing direct employment-to-employment trips from commuting and unverified kilometres using ATO citations and an evidence-first review process.
---
# KOSHA Trip Auditor

On an input such as a chained trip of workplace, private/residential stops and another workplace:
1. Parse **every stop in exact chronological order**; do not merge non-adjacent stops or change the user's wording.
2. Obtain trip date, vehicle, each place's purpose/type, private residential/home flag, actual km or evidence, reimbursement and official income year. If missing, mark `missing` without inventing values.
3. Road km only from a legitimate route provider with route provenance or trusted odometer evidence; do **not** use straight-line distance as driven km. If location cannot be geocoded exactly, request user correction instead of rounding up.
4. Apply an official dated ATO rule. Ordinary home-to-work is generally private; directly between workplaces can qualify when facts align; site travel and potential exceptions need review. Any intervening home stop breaks a direct claim across that stop.
5. Cents/km: 2025–26 0.88 AUD/km, 2026–27 0.91 AUD/km, up to 5000 eligible km per car per year; fuel is not a second deduction using this method.
6. Output JSON-like structured decision for **each leg**: index, from, to, residence_flag, date, kilometre_value_or_null, distance_source, km_status, income_year, rate, classification, review_required, potential_amount_or_null, rule_url, reason and required evidence.
7. Never modify official claim totals or approve uncertain legs autonomously. Save only the user's confirmed evidence through an authorised data service.

Official sources:
https://www.ato.gov.au/law/view/document?DocID=TXR/TR20211/NAT/ATO/00001
https://softwaredevelopers.ato.gov.au/CentsperKilometreDeductionRateforCarExpenses
