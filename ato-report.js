/**
 * KOSHA ATO review packet. This deliberately produces an internal, auditable
 * candidate report, NOT an Australian tax return, approved deduction or assessment.
 * The canonical ledger is input; AI is never invoked to calculate these values.
 * Usage: KoshaAtoReport.build(records, '2026-27').
 */
(function (global, factory) {
  const api = factory(typeof require === 'function' && typeof module === 'object'
    ? require('./tax-rules.js') : global.TaxRules);
  if (typeof module === 'object' && module.exports) module.exports = api;
  global.KoshaAtoReport = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function(Tax) {
  'use strict';
  const round2 = n => Math.round((Number(n) || 0) * 100) / 100;
  function review(record, year) {
    if (record.kind === 'trip') {
      const policy = Tax.eligibleTrip(record);
      const reasons = [policy.reason];
      if (!Tax.taxYear(record.date)) reasons.push('Travel date unverified; financial-year assignment provisional.');
      if (record.distanceStatus === 'estimate') reasons.push('Kilometres are an estimate; retain calculation/evidence.');
      if (!record.reviewed) reasons.push('Claim eligibility not manually confirmed.');
      return { id: record.id, kind: 'trip', amount: 0, status: policy.status,
        km: round2(record.km), employer: record.employer || 'OTHER', reasons,
        ATO: policy.source };
    }
    if (record.kind === 'expense') {
      const policy = Tax.eligibleExpense(record);
      const reasons = [policy.reason];
      if (!Tax.taxYear(record.date)) reasons.push('Date pending.');
      if (!record.reviewed && policy.status !== 'private') reasons.push('Review work nexus, apportionment and evidence.');
      // ITAA 1997 ss 900-35 to 900-45 are repealed from 2026-27, so a claimed expense with no
      // recorded evidence has nothing left to excuse it. Flagged per record, never deducted away.
      const rule = Tax.RATES[year || Tax.taxYear(record.date)];
      if (rule && rule.evidenceExceptions === false && record.reviewed === true &&
          policy.status !== 'private' && !String(record.evidence || '').trim()) {
        reasons.push('NO WRITTEN EVIDENCE RECORDED. Sections 900-35 to 900-45 are repealed for this income year, so the $300 total and $150 laundry exceptions no longer excuse a missing record. The $10/$200 small-expense rule (s 900-125) is not repealed by that Act, but KOSHA does not apply it: if this is a small expense, keep the record you made yourself.');
      }
      return { id: record.id, kind: 'expense', amount: round2(record.amount),
        category: record.category, status: policy.status, reasons, ATO: policy.source };
    }
    if (record.kind === 'wfh') {
      return { id: record.id, kind: 'wfh', hours: round2(record.hours),
        status: record.reviewed ? 'reviewed' : 'review',
        reasons: ['Check actual hours, applicable rate, record keeping and no duplicated running costs.'],
        ATO: Tax.SOURCES.wfh };
    }
    return { id: record.id, kind: 'income', amount: round2(record.amount),
      withheld: round2(record.withheld), employer: record.employer || 'OTHER',
      status: 'reconciliation-required', reasons: ['Match income and PAYG withholding to ATO income statements.'] };
  }
  function build(records, taxYear) {
    if (!Array.isArray(records) || !Tax.RATES[taxYear]) throw Error('Unsupported tax year or invalid records');
    const selected = records.filter(r => Tax.taxYear(r.date) === taxYear ||
      (!r.date && r.provisionalTaxYear === taxYear));
    const summary = Tax.calculateYear(selected, taxYear);
    // Reported beside `summary`, never merged into it: s 25-130 is a separate claim basis,
    // so the packet shows both and states which one the figures favour.
    const standardDeduction = Tax.standardDeduction(selected, taxYear);
    const substantiation = Tax.substantiation(selected, taxYear);
    return {
      schema: 'kosha.ato-review.v1', generatedAt: new Date().toISOString(),
      taxYear, currency: 'AUD', sources: Tax.SOURCES, rates: Tax.RATES[taxYear],
      summary, standardDeduction, substantiation, records: selected.map(r => review(r, taxYear)),
      warnings: [
        'NOT A LODGED TAX RETURN or a personalised tax assessment.',
        'Candidate deductions require professional or informed user review and contemporaneous evidence.',
        'All recorded kilometres (including private commuting) are separate from eligible work kilometres.',
        'Fuel is included in cents/km and must not be deducted again under the same car/method.',
        'Unverified dates and estimated road distances are retained as provisional.',
        'The standard deduction (ITAA 1997 s 25-130, 2026-27 onward) is reported separately from the itemised summary. Only one basis is claimed; the two are never added together except for the s 25-130(3) carve-outs.',
        'From 2026-27 the written-evidence exceptions in ss 900-35 to 900-45 are repealed. An evidence reference recorded in KOSHA asserts a document exists; it is not the document and has not been verified.',
        'No TFNs, ABNs, government IDs, passwords or bank credentials belong in this report.'
      ]
    };
  }
  return Object.freeze({ build, review });
});
