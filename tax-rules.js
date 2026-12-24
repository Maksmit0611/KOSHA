/* KOSHA deterministic Australian tax rules: intentionally conservative. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.TaxRules = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const RATES = Object.freeze({
    // standardWorkDeduction: ITAA 1997 s 25-130, inserted by Treasury Laws Amendment
    // (Tax Reform No. 1) Act 2026 Sch 4 item 3. Item 17(1) applies it to assessments
    // for the 2026-27 income year and later, so 2025-26 is null: the section did not
    // exist and the ATO states the standard deduction is not available for 2025-26.
    // evidenceExceptions: ITAA 1997 ss 900-35 to 900-45 (the $300 total work-expense and $150
    // laundry written-evidence exceptions). Sch 4 item 11 of the same Act reads "Sections
    // 900-35 to 900-45 — Repeal the sections", applied by item 17(1) to 2026-27 and later, so
    // that year is `false`: neither threshold excuses a missing record. The $10/$200 small-
    // expense rule is s 900-125, which no item of Sch 4 repeals; KOSHA does not apply it, so a
    // small expense with no evidence note is still flagged (never deducted away).
    // 2025-26 is 'unverified' — the sections were still in force, but KOSHA has not read
    // their text, so it calculates no concession rather than guessing a threshold.
    '2025-26': { car: 0.88, capKm: 5000, wfh: 0.70, standardWorkDeduction: null, evidenceExceptions: 'unverified' },
    '2026-27': { car: 0.91, capKm: 5000, wfh: null, standardWorkDeduction: 1000, evidenceExceptions: false }
  });
  const SOURCES = Object.freeze({
    travel: 'https://www.ato.gov.au/law/view/document?DocID=TXR/TR20211/NAT/ATO/00001',
    meals: 'https://www.ato.gov.au/law/view/document?DocID=TXR/TR9514/NAT/ATO/00001',
    overtime: 'https://www.ato.gov.au/law/view/document?DocID=TXR/TR958/NAT/ATO/00001',
    car2526: 'https://www.ato.gov.au/individuals-and-families/income-deductions-offsets-and-records/deductions-you-can-claim/work-related-deductions/cars-transport-and-travel/motor-vehicle-and-car-expenses/expenses-for-a-car-you-own-or-lease/cents-per-kilometre-method',
    // 2026-27 cents/km (91c) is now published on the ATO's own method page, so both
    // years cite it rather than the softwaredevelopers mirror previously used.
    car2627: 'https://www.ato.gov.au/individuals-and-families/income-deductions-offsets-and-records/deductions-you-can-claim/work-related-deductions/cars-transport-and-travel/motor-vehicle-and-car-expenses/expenses-for-a-car-you-own-or-lease/cents-per-kilometre-method',
    general: 'https://www.ato.gov.au/individuals-and-families/income-deductions-offsets-and-records/deductions-you-can-claim',
    wfh: 'https://www.ato.gov.au/individuals-and-families/income-deductions-offsets-and-records/deductions-you-can-claim/working-from-home-expenses',
    // Verified 2026-12-23 against the Act's own text on the Federal Register.
    standardDeduction: 'https://www.legislation.gov.au/C2026A00049',
    standardDeductionAto: 'https://www.ato.gov.au/individuals-and-families/income-deductions-offsets-and-records/deductions-you-can-claim/work-related-deductions/standard-deduction-for-work-related-expenses'
  });
  // s 25-130(3): these deductions are DISREGARDED when reducing the standard
  // deduction, so they stack on top of it instead of eroding it. They are the only
  // work-related outgoings that still give a dollar-for-dollar benefit below the cap.
  const STANDARD_DEDUCTION_CARVE_OUTS = Object.freeze(new Set([
    'income-protection', 'personal-sickness-insurance', 'accident-insurance', 'professional-membership'
  ]));
  const WORKPLACES = Object.freeze(['AIRPORT', 'VU', 'ENGINEERING']);
  // Car running/repair costs: never a separate deduction under cents/km; the logbook
  // method claims these actual costs at the work-use %. 'fuel' stays in its own branch.
  const CAR_COST_CATEGORIES = Object.freeze(new Set(['fuel', 'car-repair', 'car-servicing', 'car-tyres', 'car-rego', 'car-insurance', 'car-other']));
  function taxYear(date) {
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    const d = new Date(`${date}T12:00:00Z`);
    if (Number.isNaN(d.getTime()) || d.toISOString().slice(0,10) !== date) return null;
    const y = d.getUTCFullYear(), m = d.getUTCMonth() + 1;
    const start = m >= 7 ? y : y - 1;
    return `${start}-${String(start+1).slice(-2)}`;
  }
  function money(value) { const n = Number(value); return Number.isFinite(n) ? Math.max(0,n) : 0; }
  function eligibleTrip(trip) {
    const from = String(trip.from||'').toUpperCase(), to = String(trip.to||'').toUpperCase();
    if (!from || !to || from === to) return { status: 'review', reason:'Check actual journey, endpoints and work connection.', source: SOURCES.travel };
    if (from === 'HOME' || to === 'HOME' || trip.fromType === 'home' || trip.toType === 'home' || trip.stoppedAtHome === true) return { status: 'private', reason:'Ordinary home-to-work commuting or an intervening residential stop is generally private. Special exceptions require a separate review.', source: SOURCES.travel };
    if ((WORKPLACES.includes(from) && WORKPLACES.includes(to)) || (trip.fromType==='work' && trip.toType==='work' && from!==to)) {
      if (trip.direct !== true) return { status:'private', reason:'A trip broken by returning home is not an eligible direct job-to-job journey.', source:SOURCES.travel };
      return { status:'potential', reason:'Direct travel between two separate work locations is generally deductible, subject to the actual facts and evidence.', source:SOURCES.travel };
    }
    return { status:'review', reason:'May be work-related site travel; verify your duties, purpose, route and evidence.', source:SOURCES.travel };
  }
  function eligibleExpense(entry) {
    const category = String(entry.category||'');
    if (entry.reimbursed && money(entry.reimbursed) >= money(entry.amount)) return {status:'private', reason:'Fully reimbursed expenditure cannot be claimed again.',source:SOURCES.general};
    if (category === 'fuel') return {status:'private',reason:'The cents-per-kilometre rate already includes petrol and vehicle running costs. Record the spend in the budget, not a second deduction.',source:SOURCES.car2627};
    if (CAR_COST_CATEGORIES.has(category)) return {status:'private',reason:'Car servicing, repairs and other running costs are already included in the cents-per-kilometre rate, so they are not a separate deduction under that method. Under the logbook (actual-cost) method they are claimable at your work-use %. Recorded here as a running cost.',source:SOURCES.car2627};
    if (category === 'ordinary-meal') return {status:'private', reason:'A meal eaten during an ordinary shift or between shifts is generally a private expense.',source:SOURCES.meals};
    if (category === 'overtime-meal') return {status:'review',reason:'A qualifying award overtime meal allowance and work-related expenditure may support a claim; check the facts.',source:SOURCES.overtime};
    if (category === 'overnight-meal') return {status:'review',reason:'Genuine overnight work travel may support a meal deduction; verify circumstances, allowances and evidence.',source:SOURCES.general};
    if (category === 'tools' && money(entry.amount) > 300) return {status:'review',reason:'Equipment costing over $300 generally needs decline-in-value calculation; do not claim the full amount automatically.',source:SOURCES.general};
    // s 25-130(3) carve-outs. Status stays 'review': being disregarded when reducing the
    // standard deduction says nothing about whether the premium is deductible at all.
    if (category === 'income-protection' || category === 'personal-sickness-insurance' || category === 'accident-insurance') return {status:'review',reason:'From 2026-27 s 25-130(3) disregards income protection, personal sickness and accident insurance premiums when reducing the standard deduction, so a verified premium is claimed on top of the cap instead of eroding it. Deductibility is not automatic: confirm the policy replaces assessable income rather than paying a capital or lump-sum benefit, and apportion any part that does not. KOSHA has not verified current ATO guidance for this category.',source:SOURCES.standardDeduction};
    return {status:'review',reason:'Verify work nexus, reimbursement, private use and evidence before including a deduction.',source:SOURCES.general};
  }
  // Potential car deduction depends on actual qualifying trips and the annual per-car cap.
  // For reviewed site trips, human must explicitly verify before inclusion.
  function calculateYear(records, year) {
    const rate = RATES[year];
    if (!rate) return { year, income:0, withheld:0, personalSpend:0, deductions:0, carDeduction:0, otherDeduction:0, wfhHours:0,wfhDeduction:0, km:0,totalDistanceKm:0,estimatedDistanceKm:0,fuelSpend:0,referenceValue:0,pendingDateCount:0,review:0, flagged:0, remainingByVehicle:{} };
    const items = records.filter(x=>taxYear(x.date)===year || (!x.date && x.provisionalTaxYear===year));
    const income = items.filter(x=>x.kind==='income').reduce((t,x)=>t+money(x.amount),0);
    const withheld = items.filter(x=>x.kind==='income').reduce((t,x)=>t+money(x.withheld),0);
    const expenses = items.filter(x=>x.kind==='expense');
    const personalSpend = expenses.reduce((t,x)=>t+Math.max(0,money(x.amount)-money(x.reimbursed)),0);
    const wfhEntries = items.filter(x=>x.kind==='wfh');
    const wfhReviewed = wfhEntries.filter(x=>x.reviewed===true && taxYear(x.date)===year && money(x.hours)>0 && x.method==='fixed');
    const hasApprovedFixedWFH = rate.wfh!==null && wfhReviewed.length>0;
    const wfhHours = wfhEntries.reduce((t,x)=>t+money(x.hours),0);
    // The 2026-27 fixed rate is left unavailable until an official rate is confirmed.
    const wfhDeduction = rate.wfh===null ? 0 : Math.round(wfhReviewed.reduce((t,x)=>t+money(x.hours),0)*rate.wfh*100)/100;
    const cars = items.filter(x=>x.kind==='trip').sort((a,b)=>String(a.date).localeCompare(String(b.date)) || String(a.id).localeCompare(String(b.id)));
    const used = Object.create(null);
    let carDeduction=0, km=0, otherDeduction=0, review=0, flagged=0;
    const audit=[];
    for(const x of cars) {
      const rule=eligibleTrip(x), vehicle=String(x.vehicle||'Car 1').trim() || 'Car 1';
      const distance=money(x.km);
      const verified=Boolean(taxYear(x.date)) && (rule.status==='potential' || rule.status==='review') && x.reviewed===true && distance>0;
      if((rule.status==='review'||rule.status==='potential') && !x.reviewed) review++;
      if(rule.status==='private') flagged++;
      if(verified && distance>0) {
        const already=used[vehicle]||0;
        const allowed=Math.max(0, Math.min(distance, rate.capKm-already));
        used[vehicle]=already+allowed;
        km+=allowed; carDeduction+=allowed*rate.car;
        audit.push({id:x.id, claimableKm:allowed, amount:allowed*rate.car, status:rule.status});
      } else audit.push({id:x.id, claimableKm:0, amount:0, status:rule.status});
    }
    for (const x of expenses) {
      // The fixed WFH method already includes running expenses (including phone, internet, stationery).
      if (hasApprovedFixedWFH && ['phone-internet','wfh-running','stationery'].includes(x.category)) { flagged++; continue; }
      const rule=eligibleExpense(x);
      if(rule.status==='private') { flagged++; continue; }
      if(x.reviewed!==true || !taxYear(x.date)) { review++; continue; }
      const net=Math.max(0,money(x.amount)-money(x.reimbursed));
      // Robust against bad imports: a non-finite workPct (NaN/undefined/string) must
      // not poison the total. Treat it as 0 so the record stays flagged for review.
      const rawPct=Number(x.workPct ?? 100);
      const pct=(Number.isFinite(rawPct)?Math.max(0,Math.min(100,rawPct)):0)/100;
      // No full deduction for uncalculated depreciating equipment >$300, overtime or travel meals:
      // manual approved amount is mandatory for all such cases.
      const manualRequired=['tools','overtime-meal','overnight-meal'].includes(x.category);
      const approved=manualRequired ? Math.min(net,money(x.approvedAmount)) : Math.min(net, net*pct);
      otherDeduction += approved;
    }
    const totalDistanceKm=cars.reduce((sum,x)=>sum+money(x.km),0);
    const estimatedDistanceKm=cars.filter(x=>x.distanceStatus==='estimate').reduce((sum,x)=>sum+money(x.km),0);
    const fuelSpend=expenses.filter(x=>x.category==='fuel').reduce((sum,x)=>sum+Math.max(0,money(x.amount)-money(x.reimbursed)),0);
    const pendingDateCount=items.filter(x=>!taxYear(x.date)).length;
    review += wfhEntries.filter(x=>!x.reviewed || !taxYear(x.date) || rate.wfh===null || x.method!=='fixed').length;
    const remainingByVehicle={}; Object.keys(used).forEach(vehicle=> remainingByVehicle[vehicle]=rate.capKm-used[vehicle]);
    return {year,income,withheld,personalSpend,wfhHours,wfhDeduction, deductions:Math.round((carDeduction+otherDeduction+wfhDeduction)*100)/100,
      carDeduction:Math.round(carDeduction*100)/100, otherDeduction:Math.round(otherDeduction*100)/100,
      km:Math.round(km*100)/100,totalDistanceKm,estimatedDistanceKm,fuelSpend,pendingDateCount,
      referenceValue:Math.round(totalDistanceKm*rate.car*100)/100,review,flagged,remainingByVehicle,audit};
  }
  const r2 = v => Math.round(v * 100) / 100;
  // Standard deduction for work-related expenses (ITAA 1997 s 25-130), 2026-27 onward.
  // The amount is the lesser of the cap and total assessable labour income, reduced but
  // not below zero by the taxpayer's actual labour-related deductions in s 25-130(2)(c)
  // to (g) (general deductions, Division 28 car, travel between workplaces, repairs and
  // depreciation, COVID-19 tests). The s 25-130(3) carve-outs are disregarded in that
  // reduction, so they stack on top. Net effect:
  //   claimableTotal = max(itemised non-carve-out, min(cap, labour income)) + carve-outs
  // This means a small itemised claim can be worth nothing extra: the standard deduction
  // already covers it. Only the carve-outs add value below the cap.
  function standardDeduction(records, year) {
    const rate = RATES[year];
    const items = (Array.isArray(records) ? records : []).filter(x => x && taxYear(x.date) === year);
    // s 25-130(4): assessable labour income means amounts subject to withholding under
    // TAA Sch 1 s 12-35, 12-40, 12-45, 12-47, 12-50, Subdiv 12-C and para 12-110(1)(ca)
    // (employee, director, office holder, religious practitioner, return to work,
    // termination, parental leave pay). ABN business income is NOT labour income.
    const labourIncome = items
      .filter(x => x.kind === 'income' && x.businessIncome !== true)
      .reduce((t, x) => t + money(x.amount), 0);
    const carveOuts = items
      .filter(x => x.kind === 'expense' && x.reviewed === true && STANDARD_DEDUCTION_CARVE_OUTS.has(String(x.category)))
      .reduce((t, x) => {
        const net = Math.max(0, money(x.amount) - money(x.reimbursed));
        const raw = Number(x.workPct ?? 100);
        const pct = (Number.isFinite(raw) ? Math.max(0, Math.min(100, raw)) : 0) / 100;
        return t + Math.min(net, net * pct);
      }, 0);
    const itemisedTotal = calculateYear(records, year).deductions;
    const cap = rate ? rate.standardWorkDeduction : null;
    if (!rate || cap === null) {
      return { year, available: false, cap: null, labourIncome: r2(labourIncome), entitlement: 0,
        offsetDeductions: 0, carveOuts: r2(carveOuts), standard: 0, itemisedTotal,
        claimableTotal: itemisedTotal, betterMethod: 'itemised',
        reason: 'Section 25-130 does not apply to this income year, so only itemised work-related deductions are available.',
        source: SOURCES.standardDeduction };
    }
    const offsetDeductions = Math.max(0, r2(itemisedTotal - carveOuts));
    const entitlement = Math.min(cap, labourIncome);
    const standard = Math.max(0, r2(entitlement - offsetDeductions));
    return { year, available: true, cap, labourIncome: r2(labourIncome), entitlement: r2(entitlement),
      offsetDeductions, carveOuts: r2(carveOuts), standard, itemisedTotal,
      claimableTotal: r2(itemisedTotal + standard),
      betterMethod: offsetDeductions >= entitlement ? 'itemised' : 'standard',
      reason: entitlement <= 0
        ? 'Section 25-130(2)(b) caps the standard deduction at your assessable labour income, which is nil for this income year, so the section gives you nothing. Business income earned under an ABN is not labour income under s 25-130(4).'
        : offsetDeductions >= entitlement
        ? 'Your itemised labour-related deductions exceed the standard deduction, so the standard deduction reduces to nil and your itemised claim stands. Keep full written evidence.'
        : 'The standard deduction covers your itemised labour-related deductions for this year. Income protection, personal sickness and accident premiums and trade or professional association membership are disregarded under s 25-130(3), so those stack on top of it.',
      source: SOURCES.standardDeduction };
  }
  // Written-evidence enforcement. From 2026-27 the repeal of ss 900-35 to 900-45 removes the
  // $300 and $150 thresholds, so KOSHA flags every claimed expense with no evidence note. The
  // s 900-125 small-expense rule ($10 each, $200 total, own record allowed) is not repealed
  // and not applied here, so a small expense may be flagged that the law would accept.
  // KOSHA flags the shortfall and never silently removes the amount: the taxpayer may hold a
  // receipt they have not recorded here. Note that `evidence` is the user's own reference note,
  // which asserts that a document exists; it is not the document and is not verification of it.
  function substantiation(records, year) {
    const rate = RATES[year];
    if (!rate) {
      return { year, available: false, exceptionsRepealed: false, writtenEvidenceRequired: false,
        claimed: 0, unevidenced: [], unevidencedTotal: 0, atRisk: false,
        reason: 'Unsupported income year; no substantiation rule is applied.',
        source: SOURCES.standardDeduction };
    }
    const repealed = rate.evidenceExceptions === false;
    const items = (Array.isArray(records) ? records : []).filter(x =>
      x && x.kind === 'expense' && taxYear(x.date) === year);
    // Only a record that actually reaches a deduction can be unsubstantiated: a 'private'
    // record claims nothing, and an unreviewed one already sits in the review queue.
    const claimedItems = items.filter(x => x.reviewed === true && eligibleExpense(x).status !== 'private');
    const unevidenced = claimedItems
      .filter(x => String(x.evidence || '').trim() === '')
      .map(x => ({ id: x.id, date: x.date, category: String(x.category || ''),
        amount: r2(Math.max(0, money(x.amount) - money(x.reimbursed))) }));
    const unevidencedTotal = r2(unevidenced.reduce((t, x) => t + x.amount, 0));
    return {
      year, available: true, exceptionsRepealed: repealed, writtenEvidenceRequired: repealed,
      claimed: claimedItems.length, unevidenced, unevidencedTotal,
      atRisk: repealed && unevidenced.length > 0,
      reason: !repealed
        ? 'KOSHA applies no no-receipt threshold for this income year. Sections 900-35 to 900-45 were still in force before 2026-27, but their thresholds are UNVERIFIED here, so no concession is calculated either way. Keep written evidence for every claim.'
        : unevidenced.length
        ? `${unevidenced.length} claimed expense${unevidenced.length === 1 ? '' : 's'} totalling $${unevidencedTotal.toFixed(2)} ${unevidenced.length === 1 ? 'has' : 'have'} no recorded evidence reference. Sections 900-35 to 900-45 are repealed for ${year}, so the $300 total and $150 laundry exceptions no longer excuse a missing written record. The $10/$200 small-expense rule (s 900-125) is not repealed, but KOSHA does not apply it. Record the evidence or drop the claim before lodging.`
        : 'Every claimed expense carries an evidence reference. Sections 900-35 to 900-45 are repealed for this income year, so keep the actual written documents, not only the note.',
      source: SOURCES.standardDeduction };
  }
  // Logbook (actual-cost) method: claim the work-use % of actual car running costs.
  // Sums only the car running/repair costs actually recorded; rego, insurance, interest
  // and depreciation must be entered as records too for a complete logbook claim.
  function logbook(records, year, workPct) {
    const rate = RATES[year];
    const rawPct = Number(workPct);
    const pct = (Number.isFinite(rawPct) ? Math.max(0, Math.min(100, rawPct)) : 0) / 100;
    const items = (Array.isArray(records) ? records : []).filter(x =>
      x && x.kind === 'expense' && taxYear(x.date) === year && CAR_COST_CATEGORIES.has(String(x.category)));
    const runningCosts = items.reduce((t, x) => t + Math.max(0, money(x.amount) - money(x.reimbursed)), 0);
    const claimable = Math.round(runningCosts * pct * 100) / 100;
    return {
      year, available: Boolean(rate), workPct: Math.round(pct * 100),
      runningCosts: Math.round(runningCosts * 100) / 100, claimable, itemCount: items.length,
      items: items.map(x => ({ id: x.id, date: x.date, category: String(x.category), description: String(x.description || ''), net: Math.round(Math.max(0, money(x.amount) - money(x.reimbursed)) * 100) / 100 }))
    };
  }
  return { RATES, SOURCES, WORKPLACES, CAR_COST_CATEGORIES, STANDARD_DEDUCTION_CARVE_OUTS,
    taxYear, eligibleTrip, eligibleExpense, calculateYear, logbook, standardDeduction, substantiation };
});
