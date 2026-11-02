---
name: kosha-ato-source-auditor
description: Research an Australian tax deduction or rate using authoritative current ATO/legal sources; create effective-dated, citation-linked, human-reviewable rule change proposals.
---
# KOSHA ATO Source Auditor

Input: tax topic, income year, current rule ID, official URLs. First check ATO legislative determinations, official guidance, relevant consolidated rulings and dates. Retain canonical URLs, publication/retrieval date, the exact applicable income year, special cases and conflicting interpretations. Output a proposed rule specification, examples/non-examples and 3+ test fixtures. If a rate is unsupported, return `unverified`, not a remembered guess. Do not turn tax commentary into source of law, copy subscription content or activate changes to live calculations. Must not request actual TFN or log in to myGov/ATO. Require a human tax reviewer for contested or high-impact tax interpretations.
