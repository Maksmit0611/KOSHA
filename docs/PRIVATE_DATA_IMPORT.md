# Private backup import procedure

The user's actual seven-record ledger and spreadsheets are intentionally NOT in the clean deployable source archive. Use the separate private Claude handoff archive to access them, if authorised.

1. Do not push the private archive, actual location addresses, receipts or workbooks to GitHub (even private repos should use minimum necessary access).
2. Set up and test a signed-in KOSHA account first, with synthetic data and RLS tests.
3. Import `PRIVATE_DATA/KOSHA_Master_Ledger_2026-10-23.json` using KOSHA's Import/Merge button. Confirm it displays seven records (six trips, one expense).
4. Check: six *estimated* legs sum to 82 km; reference at 91¢ = $74.62; $30 fuel; actual deductible candidate 0; date pending.
5. Export a backup before editing dates or distances. Preserve id and revision for corrections.
6. Re-run `node scripts/export-xlsx.cjs path/to/private-ledger.json private-export.xlsx 2026-27` to generate Excel from canonical data.
7. Privacy: no actual TFN, bank credentials or government ID needed for any of this. ChatGPT-to-cloud direct writes are NOT installed; the user must explicitly set up an authenticated integration.
