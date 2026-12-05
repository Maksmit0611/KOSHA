# KOSHA brain, ABN and agent roadmap

## Product boundary

KOSHA is a financial record and tax-education assistant. It must not call itself a Chartered Accountant, registered tax agent or BAS agent unless a properly qualified and registered human or entity actually provides and supervises that service.

The useful goal is lawful tax efficiency: identify records, ask for missing evidence, explain official rules, prevent double claims, show uncertainty and refer personal advice to a registered practitioner. It must not hide income, fabricate expenses or search for ways around the law.

## Free architecture

- Knowledge authoring: Obsidian Markdown vault on the owner's computer.
- Authoritative sources: ATO, Australian legislation, TPB and other official government material.
- Retrieval: deterministic keyword search first; local embeddings later through Ollama if the computer can run it.
- Local model option: Ollama, with no paid API. A model is optional and never becomes the tax-rule authority.
- Voice: browser SpeechRecognition for the first prototype; local Whisper can replace it later for stronger privacy and browser coverage.
- App: current static KOSHA client, Supabase free tier only after security and two-user isolation tests.
- Hosting: Cloudflare Pages free tier for synthetic/public assets only.

Obsidian stores notes as local Markdown files. A public browser cannot safely read an arbitrary private vault. The production seam is an explicit publish step that exports only approved, non-private knowledge notes into a read-only app index. Customer records must never be published with the knowledge base.

## Stage 1 - foundations (implemented in this source)

- Separate TFN employment and ABN business workspaces.
- Existing records default to TFN; new records are tagged with the active workspace.
- Add, edit and safely delete unused roles. A role referenced by records cannot be deleted.
- Uber/taxi/rideshare and public-transport expense categories remain review items.
- Voice creates a draft and never marks a record reviewed or saves it automatically.
- Source-backed chat retrieves only from a small curated ATO/TPB knowledge set.
- JSON backup includes role configuration; current-workspace CSV/XLSX/review exports stay separated.

## Stage 2 - Obsidian knowledge publishing (implemented locally)

1. Open `brain-vault/` as an Obsidian vault or copy it into an existing vault.
2. Add one note per rule with source URL, effective date, tax years, audience, reviewer, review date and superseded status.
3. Run `npm run knowledge:build`; the dependency-free publisher accepts only notes marked `kosha_publish: true`.
4. The publisher rejects common sensitive-data patterns and unsupported source domains. Human review is still required because no automatic scanner can reliably identify every customer name or private fact.
5. The generated read-only index includes a schema version and deterministic SHA-256 content hash.
6. Regression tests require the correct official source and unsupported-question uncertainty.

## Stage 3 - ABN tools

- Business income and expense categories, invoice metadata and cash/accrual setting.
- GST registration status, GST-inclusive/exclusive amounts, BAS period and GST review queue.
- PSI/PSB questionnaire as a review workflow, not an automatic determination.
- Assets and decline-in-value schedules.
- Home-based business records and private-use apportionment.
- Contractor versus employee warning; an ABN alone never determines status.
- Tax set-aside scenario planning clearly labelled as an estimate.
- Sole-trader, partnership, company and trust support only as separate tested models; do not treat every ABN as a sole trader.

## Stage 4 - private local intelligence

- Optional Ollama adapter for local generation and embeddings.
- Retrieval always supplies source passages, effective dates and rule IDs.
- The deterministic rules engine remains authoritative for calculations.
- The model may propose a draft classification, missing questions and explanation.
- A human confirms every change to deduction status.
- No customer data leaves the device without explicit, recorded consent.

## Stage 5 - voice and evidence

- Replace browser speech with local Whisper where practical.
- Voice pipeline: transcribe -> parse -> show draft -> validate -> user confirms -> save.
- Never silently create or review a financial record from speech.
- Encrypted receipt storage, malware checks, file-size limits, retention/deletion controls and an audit trail.
- Receipt extraction remains a draft until the user confirms vendor, date, amount, GST and purpose.

## Stage 6 - supervised agent team

Use narrow specialist agents with one orchestrator. Agents share only approved knowledge and return structured evidence; they do not independently modify financial records.

| Agent | Responsibility | Required output |
| --- | --- | --- |
| Intake agent | Identify the question and missing facts | Structured facts, unknowns and consent state |
| TFN work-expense agent | Employee deductions and occupation guidance | Candidate rule IDs, evidence checklist and exclusions |
| ABN business agent | Business income, costs, GST/BAS/PSI review | Classification questions and source-backed flags |
| Journey agent | Travel purpose, route evidence and car method | Eligible/private/review status with source |
| Evidence agent | Receipt and record completeness | Missing fields and retention requirement |
| Tax research agent | Maintain official-source notes | Source, effective date, change summary and reviewer |
| Privacy agent | Block PII leakage and third-party disclosure | Consent and data-flow decision |
| Reconciliation agent | Compare ledger, exports and totals | Differences and deterministic calculation trace |
| Human reviewer | Registered practitioner where advice is provided | Approval, correction or escalation |

The orchestrator must be able to say “insufficient information” and must preserve competing interpretations for human review.

## Knowledge curriculum

Build breadth in controlled packs rather than claiming knowledge of every job in the world:

1. Ethics, confidentiality and professional judgement.
2. Financial accounting and reporting.
3. Australian taxation fundamentals and current-year changes.
4. Business structures, GST, BAS, PAYG, super and payroll.
5. Audit, evidence and internal controls.
6. Strategy, cash flow, budgeting and business performance.
7. Technology, data, AI risk and cyber security.
8. Occupation packs based on ATO occupation and industry guides.
9. Student-specific topics: scholarships, allowances, self-education, side income and residency, each with current official sources.

CA ANZ currently describes its CA Program as seven core subjects, two electives and mentored practical experience. KOSHA may use that public curriculum as a coverage map, but it must not copy paid textbooks, journals or videos without permission.

## Primary source register

- ATO deductions: https://www.ato.gov.au/individuals-and-families/income-deductions-offsets-and-records/deductions-you-can-claim
- ATO business deductions: https://www.ato.gov.au/businesses-and-organisations/income-deductions-and-concessions/business-deductions
- ATO GST registration: https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/registering-for-gst
- ATO employee or contractor: https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/employee-or-contractor
- TPB tax-agent services: https://www.tpb.gov.au/tax-agent-services
- TPB AI guidance: https://www.tpb.gov.au/ai-and-code-what-every-tax-practitioner-needs-know
- CA ANZ course descriptions: https://www.charteredaccountantsanz.com/become-a-member/course-descriptions
- Obsidian local data model: https://obsidian.md/help/data-storage
- Ollama API: https://github.com/ollama/ollama/blob/main/docs/api.md
- Web Speech API specification: https://webaudio.github.io/web-speech-api/

