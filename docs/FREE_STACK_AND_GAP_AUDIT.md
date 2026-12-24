# KOSHA free-stack and gap audit

Status date: 2026-12-07. Audited commit before this work: `38093f3`.

## Cross-check against prior promises

| Feature | Status | Evidence | Free path | Remaining requirement |
| --- | --- | --- | --- | --- |
| Canonical ledger and calculations | Verified locally | Unit tests cover FY selection, caps, exclusions, WFH and import validation | Browser storage + deterministic JavaScript | Production storage security and audit history |
| JSON, CSV, XLSX and review exports | Implemented | Shared rules engine; existing structural XLSX verification | Browser/Node built-ins | Automated browser download test |
| TFN and ABN workspaces | Verified locally | Unit tests plus browser workspace switch | Existing static app | Complete ABN bookkeeping, GST/BAS and entity models |
| Editable roles | Verified locally | Unit tests plus synthetic ABN role browser test | Existing static app | Cloud role synchronisation |
| Separate car methods | Verified locally | Unit tests and browser screen check | Existing rules engine | Per-car method election and complete logbook evidence workflow |
| Voice entry | Partial | Parser tests pass; UI keeps drafts unreviewed | Browser SpeechRecognition with typed fallback | Real microphone/browser permission testing; local Whisper is optional |
| Tax chat | Verified locally for curated retrieval | Unsupported questions return no answer; GST question shows official source | Deterministic local search | Broader reviewed knowledge packs |
| Obsidian brain | Implemented locally | Seven reviewed notes publish to a deterministic index; privacy/source rejection tests | Obsidian Markdown + Node built-ins | Human source-review process and more occupation packs |
| Supabase authentication and sync | Implemented but unverified | Client, merge tests, SQL and RLS policies exist | Supabase free tier if limits remain suitable | Live project, two-account isolation, backups, conflict handling and security review |
| Public synthetic demo | Verified | GitHub Pages run succeeded; public HTML contains synthetic seed and excludes cloud/private markers | Public-repository GitHub Actions and Pages | Keep it synthetic-only; not commercial financial hosting |
| Route distance | Missing | No provider or evidence record | Manual odometer/verified map entry remains free | Choose a lawful free provider or keep manual evidence |
| Receipt upload | Implemented locally, cloud-unverified | Image re-encoding, hash, metadata-first private upload and RLS migration; unit/browser tests | Browser APIs + Supabase Storage free tier if suitable | Live RLS test, preview/delete, malware controls, retention and backup |
| Local AI model | Optional and not installed | Deterministic retrieval works without a model | Ollama if supported by owner hardware | Consent rules, adapter, evaluation and hardware test |
| ATO lodgment or registered advice | Intentionally absent | Product and UI disclaimers | None | Registered human oversight and regulatory/legal work |

## What “free” means here

- The current tracker, tests, Obsidian publisher and deterministic chat run locally without paid APIs.
- Obsidian itself is free for personal and commercial use; its optional Sync and Publish services are paid and are not required by KOSHA.
- Standard GitHub-hosted Actions are currently free for public repositories. GitHub Pages can host this synthetic project demo, but GitHub states that Pages is not a free host for a commercial SaaS product.
- Supabase and other cloud free tiers have quotas and terms that can change. They are optional and must not be described as permanently unlimited.
- A free custom domain is not guaranteed. The stable no-cost address is the hosting provider subdomain.

## Work that cannot be honestly completed from source code alone

Live tenant isolation, microphone permission, DNS, production deployment, backups, legal review, registered-practitioner supervision, route-provider accuracy and receipt-storage security require external resources or human verification. Their source code or configuration must not be reported as a completed integration.
