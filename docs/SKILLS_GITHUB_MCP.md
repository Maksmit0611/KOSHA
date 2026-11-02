# Free-first skills, repositories and MCP integration candidates

## Claude skills
- `https://skills.sh/anthropics/skills/frontend-design`: premium UX
- `https://skills.sh/nextlevelbuilder/ui-ux-pro-max-skill/ui-ux-pro-max`: design and aesthetic discipline
- `https://skills.sh/vercel-labs/agent-skills/vercel-react-best-practices`: React code quality if migrating to React
- `https://skills.sh/obra/superpowers/test-driven-development`: business-logic test-first
- `https://skills.sh/obra/superpowers/systematic-debugging`: reproducible defect isolation
- `https://skills.sh/obra/superpowers/verification-before-completion`: claims backed by tests
- `https://skills.sh/anthropics/skills/skill-creator`: author safe custom skills

## Open source codebases (read licenses before copying)
- `https://github.com/actualbudget/actual`: personal budgeting reference, MIT license
- `https://github.com/firefly-iii/firefly-iii`: financial transaction features; AGPL obligations
- `https://github.com/supabase/supabase`: Postgres auth, storage, RLS inspiration
- `https://github.com/pgvector/pgvector`: database retrieval/RAG vector extension
- `https://github.com/docling-project/docling`: receipts and document parsing
- `https://github.com/motiondivision/motion`: motion and interaction library
- `https://github.com/pmndrs/react-three-fiber`: optional GPU-heavy dimensional UI
- `https://github.com/coddingtonbear/obsidian-local-rest-api`: vault access and local MCP bridge

## MCP/provider access plans
- **GitHub MCP**: repo commits, CI, PR audits; explicitly obtain permission before writing to user's repo.
- **Supabase**: user supplies Project URL + publishable key for browser, secrets only in trusted backend environment; Cloud DB must enforce tenant RLS.
- **Cloudflare Pages**: free hosting with limits, no need for personal always-running server.
- **Figma**: UI spec / editable design layers. No automatic live data access.
- **Obsidian**: locally authenticated knowledge notes, not the financial system of record.
- **Playwright**: regression tests in normal development environment.
- **Context7**: library documentation when integration versions change.
- **Google Calendar**: optional shift logs -> suggest trips (never infer travelled km or claim without user confirmation).
- **Gmail/Drive**: explicit opt-in receipt capture, respect confidentiality and storage consent.

Never assume plugins are installed merely because a configuration document names them. No paid service mandatory for the initial preview; third-party quotas/reliability vary and are not guaranteed.
