/* Written-evidence substantiation — ITAA 1997 ss 900-35 to 900-45, repealed by
   Treasury Laws Amendment (Tax Reform No. 1) Act 2026 Sch 4 item 11 ("Sections 900-35 to
   900-45 — Repeal the sections"). Application: item 17(1) — assessments for the 2026-27
   income year and later. Act text read from https://www.legislation.gov.au/C2026A00049
   on 2026-12-23. The repealed thresholds ($300 total work expenses, $150 laundry) are NOT
   encoded as live concessions for earlier years: KOSHA has not read ss 900-35 to 900-45
   themselves, so 2025-26 stays 'unverified'. The $10/$200 small-expense rule is s 900-125,
   which Sch 4 does not repeal; KOSHA does not encode it for any year. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const TAX = require('../tax-rules.js');
const REPORT = require('../ato-report.js');

const claimed = (year, extra = {}) => ({ id: 'e1', kind: 'expense', date: `${year}-10-23`,
  category: 'ppe', amount: 200, reviewed: true, workPct: 100, ...extra });

test('2026-27 flags a claimed expense that records no written evidence', () => {
  const s = TAX.substantiation([claimed(2026)], '2026-27');
  assert.equal(s.exceptionsRepealed, true);
  assert.equal(s.writtenEvidenceRequired, true);
  assert.equal(s.atRisk, true);
  assert.equal(s.claimed, 1);
  assert.deepEqual(s.unevidenced.map(x => x.id), ['e1']);
  assert.equal(s.unevidencedTotal, 200);
  assert.match(s.reason, /900-35 to 900-45 are repealed for 2026-27/);
  assert.match(s.reason, /\$200\.00/);
  // Sch 4 item 11 does not repeal the s 900-125 small-expense rule; the text must not say it does.
  assert.match(s.reason, /small-expense rule \(s 900-125\) is not repealed/);
});

test('2026-27 accepts a recorded evidence reference but still demands the document', () => {
  const s = TAX.substantiation([claimed(2026, { evidence: 'receipt 60917221, secure folder' })], '2026-27');
  assert.equal(s.atRisk, false);
  assert.equal(s.unevidenced.length, 0);
  assert.equal(s.unevidencedTotal, 0);
  assert.match(s.reason, /keep the actual written documents, not only the note/);
});

test('2025-26 applies no threshold and says the repealed sections are unverified', () => {
  const s = TAX.substantiation([claimed(2025)], '2025-26');
  assert.equal(s.exceptionsRepealed, false);
  assert.equal(s.writtenEvidenceRequired, false);
  assert.equal(s.atRisk, false);
  assert.match(s.reason, /UNVERIFIED/);
  assert.match(s.reason, /no no-receipt threshold/);
});

test('private and unreviewed records are never counted as unsubstantiated', () => {
  const rows = [
    { id: 'fuel', kind: 'expense', date: '2026-10-23', category: 'fuel', amount: 30, reviewed: true },
    { id: 'meal', kind: 'expense', date: '2026-10-23', category: 'ordinary-meal', amount: 23, reviewed: true },
    { id: 'todo', kind: 'expense', date: '2026-10-23', category: 'ppe', amount: 99, reviewed: false }
  ];
  const s = TAX.substantiation(rows, '2026-27');
  assert.equal(s.claimed, 0);          // fuel and the meal claim nothing; 'todo' is unreviewed
  assert.equal(s.unevidenced.length, 0);
  assert.equal(s.atRisk, false);
});

test('a missing evidence note flags the claim but never reduces the deduction', () => {
  const rows = [claimed(2026)];
  assert.equal(TAX.calculateYear(rows, '2026-27').deductions, 200);
  assert.equal(TAX.substantiation(rows, '2026-27').atRisk, true);
  assert.equal(TAX.standardDeduction(rows, '2026-27').itemisedTotal, 200);
});

test('the unevidenced amount is net of reimbursement', () => {
  const s = TAX.substantiation([claimed(2026, { amount: 200, reimbursed: 50 })], '2026-27');
  assert.equal(s.unevidencedTotal, 150);
});

test('an unsupported income year returns a safe result instead of throwing', () => {
  const s = TAX.substantiation([claimed(2026)], '2030-31');
  assert.equal(s.available, false);
  assert.equal(s.atRisk, false);
  assert.equal(s.unevidenced.length, 0);
});

test('review packet carries the substantiation result and flags the record itself', () => {
  const packet = REPORT.build([claimed(2026)], '2026-27');
  assert.equal(packet.substantiation.atRisk, true);
  assert.equal(packet.substantiation.unevidencedTotal, 200);
  assert.match(packet.records[0].reasons.join(' '), /NO WRITTEN EVIDENCE RECORDED/);
  assert.match(packet.warnings.join(' '), /ss 900-35 to 900-45 are repealed/);
  // The amount is reported in full: flagging is not a silent deduction.
  assert.equal(packet.summary.deductions, 200);
});

test('2025-26 packet does not flag the same record', () => {
  const packet = REPORT.build([claimed(2025)], '2025-26');
  assert.equal(packet.substantiation.atRisk, false);
  assert.doesNotMatch(packet.records[0].reasons.join(' '), /NO WRITTEN EVIDENCE RECORDED/);
});

test('both pages show the written-evidence verdict', () => {
  for (const page of ['index.html', 'demo-index.html']) {
    const html = fs.readFileSync(path.join(__dirname, '..', page), 'utf8');
    assert.match(html, /id="stdEvidence"/, page + ' is missing #stdEvidence');
  }
});
