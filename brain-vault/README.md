# KOSHA brain vault

Open this folder as an Obsidian vault or copy these folders into an existing vault.

This vault is for shared, reviewed tax knowledge only. Never place customer ledgers, receipts, TFNs, ABNs, addresses, identity documents, bank details or private correspondence here.

Every rule note must include:

- official source URL
- effective date and applicable tax year
- concise rule summary
- facts required before applying it
- exclusions and uncertainty
- reviewer and review date
- superseded status

Only notes explicitly approved for publishing enter the KOSHA app knowledge index.

Build the index from the repository root:

```bash
npm run knowledge:build
```

The publisher accepts only `kosha_publish: true` notes, approved government source domains, required review metadata and supported TFN/ABN audiences. It rejects common patterns for TFNs, ABNs, email addresses, bank details and street addresses. Commit both the reviewed notes and generated `knowledge-index.js`; CI fails if the generated index is stale.

