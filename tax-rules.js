/* KOSHA deterministic Australian tax rules: intentionally conservative. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.TaxRules = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const RATES = Object.freeze({
    '2025-26': { car: 0.88, capKm: 5000, wfh: 0.70 },
    '2026-27': { car: 0.91, capKm: 5000, wfh: null }
  });
  const SOURCES = Object.freeze({
    travel: 'https://www.ato.gov.au/law/view/document?DocID=TXR/TR20211/NAT/ATO/00001',
    meals: 'https://www.ato.gov.au/law/view/document?DocID=TXR/TR9514/NAT/ATO/00001',
    overtime: 'https://www.ato.gov.au/law/view/document?DocID=TXR/TR958/NAT/ATO/00001',
    car2526: 'https://www.ato.gov.au/individuals-and-families/income-deductions-offsets-and-records/deductions-you-can-claim/work-related-deductions/cars-transport-and-travel/motor-vehicle-and-car-expenses/expenses-for-a-car-you-own-or-lease/cents-per-kilometre-method',
    car2627: 'https://softwaredevelopers.ato.gov.au/CentsperKilometreDeductionRateforCarExpenses',
    general: 'https://www.ato.gov.au/individuals-and-families/income-deductions-offsets-and-records/deductions-you-can-claim',
    wfh: 'https://www.ato.gov.au/individuals-and-families/income-deductions-offsets-and-records/deductions-you-can-claim/working-from-home-expenses'
  });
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
  return { RATES, SOURCES, WORKPLACES, CAR_COST_CATEGORIES, taxYear, eligibleTrip, eligibleExpense, calculateYear, logbook };
});
