#!/usr/bin/env node
// Validate a private user's KOSHA legacy JSON. Never print addresses or receipts.
const fs=require('node:fs');
const Tax=require('../tax-rules.js');
const p=process.argv[2];if(!p){console.error('Usage: node scripts/verify-ledger.cjs /private/ledger.json');process.exit(2)}
const content=JSON.parse(fs.readFileSync(p,'utf8'));
const records=Array.isArray(content)?content:content.records;
if(!Array.isArray(records))throw Error('Invalid ledger');
const ids=new Set();for(const r of records){if(!r.id||ids.has(r.id)||!['trip','expense','income','wfh'].includes(r.kind))throw Error('Invalid/duplicate record');ids.add(r.id)}
for(const fy of Object.keys(Tax.RATES)){
 const s=Tax.calculateYear(records,fy);
 console.log(JSON.stringify({taxYear:fy,recordCount:records.filter(x=>Tax.taxYear(x.date)===fy||(!x.date&&x.provisionalTaxYear===fy)).length,totalDistanceKm:s.totalDistanceKm,fuelSpend:s.fuelSpend,referenceValue:s.referenceValue,carDeduction:s.carDeduction,pendingDateCount:s.pendingDateCount}));
}
