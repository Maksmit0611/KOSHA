# CLAUDE.md — KOSHA tracker instructions for Claude Code

You are resuming an existing **executable Australian financial tracker**, not writing a concept note. Read README.md, docs/IMPLEMENTATION_STATUS.md, docs/DATA_MODEL.md and tests before editing. Inspect source files. Run `npm test` and verify current branch/head. Preserve existing functionality and add tests before changing a tax rule.

## Source of truth
- The ledger record array is the sole source of transaction facts. App, dashboard, tax review JSON and XLSX exports must use the same `tax-rules.js` engine.
- Do not silently insert missing dates. The user's six distance legs total 82 km **estimated**, $30 fuel paid, with date not supplied. The date and kilometre origins are pending, and tax-year assignment is provisional.
- Count *all* driving separately from *verified deductible* kilometres. Keep home-work ordinary commute private unless a specifically supported ATO exception is manually reviewed. No fuel double counting under cents/km.
- FY 2025–26 car rate 0.88, FY 2026–27 0.91, 5000 km cap per car/year for cents/km. The 2026–27 WFH fixed rate is intentionally unset pending official evidence.
- Never invent ATO regulations, rates, calculations, external route distances, or live deployment results.

## Development order
1. Run tests, inspect code and only then choose one concrete improvement.
2. Implement a production-safe canonical ledger API with revision conflict handling, audit log and two-user RLS tests.
3. Build robust migration/import pipeline from 7-record private backup, without leaking sensitive addresses to static assets or GitHub.
4. Add date confirmations, accurate route provider integration with opt-in data use, evidence and receipt storage.
5. Improve high-quality UI, accessibility, 3D animations with reduced-motion fallback.
6. Integrate reviewed ATO retrieval/Obsidian, only then LLM and subagents; tax decisions remain deterministic.
7. Complete public financial privacy and legal/compliance checks before collecting real taxpayer financial information.

## Honesty + safety gates
- This is not a production security audit, registered tax-agent service, or ATO lodgment implementation.
- Never request or store actual TFN, bank account credentials, Supabase service keys or passport data in code, chats or logs.
- Before committing changes, run Node tests, browser E2E where available, source-data privacy scan, and document exact results.
- Ask before pushing or creating GitHub repositories; do not upload personal ledger/workbook or entire PRIVATE handoff.
- Maintain `docs/IMPLEMENTATION_STATUS.md` with IMPLEMENTED, TESTED, UNVERIFIED and TODO; never conflating these.
