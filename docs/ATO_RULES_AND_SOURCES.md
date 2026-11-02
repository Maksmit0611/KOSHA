# Implemented ATO tax rules and official sources (checked 25 Oct 2026)

## Financial year
Australian individual income year: 1 July through 30 June. `taxYear('2026-06-30')` = 2025–26; `taxYear('2026-07-01')` = 2026–27. Do not infer tax year from import or conversation timestamp for unknown travel dates.

## Cents/km
- FY2025–26: AUD **$0.88** per eligible km. Official ATO determination: https://softwaredevelopers.ato.gov.au/cents-kilometre-deduction-rate-car-expenses-2024-determination
- FY2026–27: AUD **$0.91** per eligible km. Official ATO determination: https://softwaredevelopers.ato.gov.au/CentsperKilometreDeductionRateforCarExpenses
- A maximum of 5,000 deductible work kilometres **per car per year** applies under the cents/km method. Under cents/km, fuel, insurance, registration, maintenance and decline in value are already covered, so no second fuel claim. A different method (logbook) has different evidentiary requirements; not implemented here.
- ATO guide: https://www.ato.gov.au/law/view/document?DocNum=0215000005&FullDocument=true&PiT=99991231235958

## Transport
- Direct workplace-to-workplace journeys including separate employers are usually deductible when incurred in the course of earning income.
- Normal home-to-work and work-to-home travel is usually private, even when someone works multiple jobs. Exceptions (alternative work sites, itinerant work, bulky tools etc.) are fact-specific; current engine marks them for human review rather than auto-approving.
- Ruling TR 2021/1: https://www.ato.gov.au/law/view/document?DocID=TXR/TR20211/NAT/ATO/00001

## Meals
- Ordinary workday meals, including food bought between shifts, are generally private. Some overtime meals and genuine overnight work-travel meals can qualify; current engine requires a manually confirmed allowable amount instead of creating a claim automatically.
- ATO employee guide: https://www.ato.gov.au/law/view/document?DocNum=0215000005&FullDocument=true&PiT=99991231235958

## Other deductions
- Three core conditions: personally incurred and not reimbursed; related to generating taxable income; required evidence, with work/private apportionment.
- Tools > AUD300 frequently require depreciation assessment. No blanket work expense deduction for a category merely because it was purchased during work hours.
- ATO deductions: https://www.ato.gov.au/individuals-and-families/income-deductions-offsets-and-records/deductions-you-can-claim

## Working from home
- FY2025–26 fixed method: 70 cents per hour (if conditions met), covers phone and internet etc. Do not double count.
- FY2026–27 currently has **null** in the code because a verified published rate hasn't been supplied. Claude must verify and update when appropriate, with unit tests and links.
- Official ATO page: https://www.ato.gov.au/individuals-and-families/income-deductions-offsets-and-records/deductions-you-can-claim/working-from-home-expenses

## Not implemented
No full TFN/ABN/GST engine, Medicare levy, MLS, HELP repayments, full tax offsets, investment income treatment, lodgment service, fixed capital depreciation schedule, residency status determination, or official ATO tax-agent service. Do not claim coverage beyond the tests.
