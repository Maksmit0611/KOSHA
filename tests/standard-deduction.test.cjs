/* Standard deduction for work-related expenses — ITAA 1997 s 25-130, inserted by
   Treasury Laws Amendment (Tax Reform No. 1) Act 2026 Sch 4 item 3.
   Application: item 17(1) — assessments for the 2026-27 income year and later.
   Act text read from https://www.legislation.gov.au/C2026A00049 on 2026-12-23.

   s 25-130(2): amount = lesser of $1,000 and total assessable labour income, reduced
   (not below zero) by the taxpayer's own labour-related deductions in paras (c)-(g).
   s 25-130(3): income protection, personal sickness and accident premiums, and trade,
   business or professional association membership are DISREGARDED in that reduction. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const TAX = require('../tax-rules.js');
const REPORT = require('../ato-report.js');
const fs = require('node:fs');
const path = require('node:path');

const salary = (year) => ({ kind:'income', date:`${year}-10-23`, amount:50000, withheld:9000 });
const expense = (year, category, amount, extra={}) =>
  ({ kind:'expense', date:`${year}-10-23`, category, amount, reviewed:true, workPct:100, ...extra });

test('s 25-130 does not apply to 2025-26 (the section did not exist)', () => {
  const sd = TAX.standardDeduction([salary(2025), expense(2025,'ppe',200)], '2025-26');
  assert.equal(sd.available, false);
  assert.equal(sd.cap, null);
  assert.equal(sd.standard, 0);
  assert.equal(sd.claimableTotal, sd.itemisedTotal, 'only the itemised claim is available');
  assert.equal(TAX.RATES['2025-26'].standardWorkDeduction, null);
});

test('a small itemised claim is absorbed: the standard deduction tops it up to $1,000', () => {
  const sd = TAX.standardDeduction([salary(2026), expense(2026,'ppe',200)], '2026-27');
  assert.equal(sd.available, true);
  assert.equal(sd.cap, 1000);
  assert.equal(sd.itemisedTotal, 200);
  assert.equal(sd.offsetDeductions, 200);
  assert.equal(sd.standard, 800);
  assert.equal(sd.claimableTotal, 1000, 'the $200 claim adds nothing on top of the cap');
  assert.equal(sd.betterMethod, 'standard');
});

test('an itemised claim above the cap drives the standard deduction to nil', () => {
  const sd = TAX.standardDeduction([salary(2026), expense(2026,'ppe',1500)], '2026-27');
  assert.equal(sd.offsetDeductions, 1500);
  assert.equal(sd.standard, 0);
  assert.equal(sd.claimableTotal, 1500);
  assert.equal(sd.betterMethod, 'itemised');
});

test('s 25-130(3) carve-outs stack on top of the cap instead of eroding it', () => {
  const sd = TAX.standardDeduction([salary(2026), expense(2026,'professional-membership',300)], '2026-27');
  assert.equal(sd.carveOuts, 300);
  assert.equal(sd.offsetDeductions, 0, 'a carve-out must not reduce the standard deduction');
  assert.equal(sd.standard, 1000);
  assert.equal(sd.claimableTotal, 1300, '$1,000 standard plus the $300 carve-out');
});

test('income protection is a carve-out; PPE of the same amount is not', () => {
  const carve = TAX.standardDeduction([salary(2026), expense(2026,'income-protection',400)], '2026-27');
  const plain = TAX.standardDeduction([salary(2026), expense(2026,'ppe',400)], '2026-27');
  assert.equal(carve.claimableTotal, 1400);
  assert.equal(plain.claimableTotal, 1000);
  assert.equal(carve.claimableTotal - plain.claimableTotal, 400,
    'only the carve-out gives a dollar-for-dollar benefit below the cap');
});

test('s 25-130(2)(b) caps the entitlement at total assessable labour income', () => {
  const sd = TAX.standardDeduction([{ kind:'income', date:'2026-10-23', amount:600, withheld:0 }], '2026-27');
  assert.equal(sd.labourIncome, 600);
  assert.equal(sd.entitlement, 600);
  assert.equal(sd.standard, 600);
});

test('ABN business income is not assessable labour income under s 25-130(4)', () => {
  const sd = TAX.standardDeduction(
    [{ kind:'income', date:'2026-10-23', amount:50000, withheld:0, businessIncome:true }], '2026-27');
  assert.equal(sd.labourIncome, 0);
  assert.equal(sd.standard, 0, 'no labour income means no standard deduction');
});

test('Division 28 car deductions reduce the standard deduction (s 25-130(2)(d))', () => {
  const trip = { id:'t1', kind:'trip', date:'2026-10-23', from:'AIRPORT', to:'VU', fromType:'work',
    toType:'work', km:500, direct:true, reviewed:true, vehicle:'Car A' };
  const sd = TAX.standardDeduction([salary(2026), trip], '2026-27');
  assert.equal(sd.itemisedTotal, 455, '500 km x 91c');
  assert.equal(sd.offsetDeductions, 455);
  assert.equal(sd.standard, 545);
  assert.equal(sd.claimableTotal, 1000);
});

test('a bad workPct on a carve-out never produces NaN', () => {
  const sd = TAX.standardDeduction(
    [salary(2026), expense(2026,'income-protection',400,{ workPct:'abc' })], '2026-27');
  assert.equal(Number.isFinite(sd.carveOuts), true);
  assert.equal(Number.isFinite(sd.claimableTotal), true);
  assert.equal(sd.carveOuts, 0);
});

test('every standard-deduction result carries its legislative source', () => {
  for (const year of ['2025-26','2026-27']) {
    const sd = TAX.standardDeduction([salary(2026)], year);
    assert.equal(sd.source, 'https://www.legislation.gov.au/C2026A00049');
  }
});

/* ---- surfaces: review packet, Excel figures and the recording UI ---- */

test('review packet reports the standard deduction beside, not inside, the itemised summary', () => {
  const rows = [salary(2026), expense(2026,'ppe',200)];
  const packet = REPORT.build(rows, '2026-27');
  assert.equal(packet.summary.deductions, 200);          // itemised total stays untouched
  assert.equal(packet.standardDeduction.standard, 800);
  assert.equal(packet.standardDeduction.claimableTotal, 1000);
  assert.equal(packet.standardDeduction.betterMethod, 'standard');
  assert.match(packet.warnings.join(' '), /s 25-130/);
});

test('packet standard deduction is nil for a year the section does not apply to', () => {
  const packet = REPORT.build([salary(2025), expense(2025,'ppe',200)], '2025-26');
  assert.equal(packet.standardDeduction.available, false);
  assert.equal(packet.standardDeduction.cap, null);
  assert.equal(packet.standardDeduction.claimableTotal, packet.summary.deductions);
});

test('the three carve-out premium categories are recordable and not treated as private', () => {
  for (const category of ['income-protection','personal-sickness-insurance','accident-insurance']) {
    const rule = TAX.eligibleExpense({ category, amount: 400 });
    assert.equal(rule.status, 'review', category + ' must stay reviewable, never private');
    assert.equal(rule.source, 'https://www.legislation.gov.au/C2026A00049');
    assert.match(rule.reason, /25-130\(3\)/);
    assert.equal(TAX.STANDARD_DEDUCTION_CARVE_OUTS.has(category), true);
  }
});

test('a reviewed premium reaches the itemised total AND stacks above the cap', () => {
  const rows = [salary(2026), expense(2026,'income-protection',400)];
  const sd = TAX.standardDeduction(rows, '2026-27');
  assert.equal(TAX.calculateYear(rows,'2026-27').deductions, 400); // counted once, as itemised
  assert.equal(sd.carveOuts, 400);
  assert.equal(sd.offsetDeductions, 0);                            // so it never erodes the cap
  assert.equal(sd.standard, 1000);
  assert.equal(sd.claimableTotal, 1400);
});

test('nil labour income explains itself instead of claiming the itemised figure won', () => {
  const sd = TAX.standardDeduction(
    [{ kind:'income', date:'2026-10-23', amount:90000, businessIncome:true }], '2026-27');
  assert.equal(sd.entitlement, 0);
  assert.equal(sd.standard, 0);
  assert.match(sd.reason, /nil for this income year/);
  assert.match(sd.reason, /not labour income/);
});

test('both pages can record the carve-outs and show the standard deduction', () => {
  const app = fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8');
  for (const page of ['index.html','demo-index.html']) {
    const html = fs.readFileSync(path.join(__dirname,'..',page),'utf8');
    for (const category of ['income-protection','personal-sickness-insurance','accident-insurance']) {
      assert.match(html, new RegExp(`value="${category}"`), page + ' must offer ' + category);
      assert.match(app, new RegExp(`'${category}'`), 'app.js LABELS must name ' + category);
    }
    // Every node drawStandardDeduction() writes to must exist, or the renderer throws.
    for (const id of ['stdCap','stdClaimable','stdItemised','stdTopUp','stdCarveOuts','stdBasis','stdVerdict']) {
      assert.match(html, new RegExp(`id="${id}"`), page + ' is missing #' + id);
    }
    assert.match(html, /legislation\.gov\.au\/C2026A00049/, page + ' must cite the Act');
  }
});
