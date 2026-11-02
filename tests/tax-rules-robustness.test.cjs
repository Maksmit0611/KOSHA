/* Engine robustness tests covering the high/medium fixes (NaN workPct, car costs,
   logbook, invalid category fallthrough). These are engine-level only. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const TAX = require('../tax-rules.js');

test('workPct NaN never poisons deduction total', () => {
  const bad = { kind:'expense', date:'2026-10-23', category:'ppe', amount:100, workPct:'abc', reviewed:true };
  const stats = TAX.calculateYear([bad], '2026-27');
  assert.equal(Number.isFinite(stats.otherDeduction), true);
  assert.equal(stats.otherDeduction, 0, 'non-finite workPct must clamp to 0, not NaN');
  assert.equal(Number.isFinite(stats.deductions), true);
});

test('workPct outside 0-100 is clamped (string number still accepted by engine)', () => {
  const over = { kind:'expense', date:'2026-10-23', category:'ppe', amount:100, workPct:'250', reviewed:true };
  const neg  = { kind:'expense', date:'2026-10-23', category:'ppe', amount:100, workPct:-50, reviewed:true };
  assert.equal(TAX.calculateYear([over], '2026-27').otherDeduction, 100);
  assert.equal(TAX.calculateYear([neg],  '2026-27').otherDeduction, 0);
});

test('car running costs are reference-only under cents/km (not a second claim)', () => {
  const rec = (cat) => ({ kind:'expense', date:'2026-10-23', category:cat, amount:200, reviewed:true, workPct:100 });
  for (const cat of ['car-servicing','car-repair','car-tyres','car-rego','car-insurance','car-other']) {
    assert.equal(TAX.eligibleExpense({category:cat}).status, 'private', cat + ' must be private');
    assert.equal(TAX.calculateYear([rec(cat)], '2026-27').otherDeduction, 0, cat + ' must not add to deduction total');
  }
});

test('logbook sums only car running costs, times work-use %', () => {
  const records = [
    { id:'f', kind:'expense', date:'2026-10-23', category:'fuel',          amount:30,  reviewed:false },
    { id:'s', kind:'expense', date:'2026-10-23', category:'car-servicing', amount:140, reviewed:false },
    { id:'p', kind:'expense', date:'2026-10-23', category:'ppe',           amount:65,  reviewed:true }, // not a car cost
  ];
  const lb = TAX.logbook(records, '2026-27', 70);
  assert.equal(lb.runningCosts, 170);
  assert.equal(lb.claimable, 119);
  assert.equal(lb.itemCount, 2);
  assert.equal(lb.workPct, 70);
});

test('logbook clamps a bad work-use % to 0 (no NaN leak)', () => {
  const lb = TAX.logbook([{ kind:'expense', date:'2026-10-23', category:'fuel', amount:50 }], '2026-27', 'abc');
  assert.equal(lb.claimable, 0);
  assert.equal(lb.workPct, 0);
});
