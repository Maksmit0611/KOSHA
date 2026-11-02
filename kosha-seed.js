/* KOSHA live demo seed — SYNTHETIC data only (employer codes, no real addresses or private ledger).
   Showcases the deterministic engine: eligible km, cents/km reference, no fuel double-claim, private flags. */
window.KOSHA_SEED = {
  masterVersion: 'DEMO v5',
  records: [
    { id:'demo-trip-1', kind:'trip', taxMode:'tfn', date:'2026-08-11', employer:'AIRPORT', from:'AIRPORT', to:'VU', fromType:'work', toType:'work', km:24.5, distanceStatus:'measured', direct:true, reviewed:true, vehicle:'My car', purpose:'Finished airport shift, drove directly to a VU advising session', source:'kosha-master', revision:1 },
    { id:'demo-trip-2', kind:'trip', taxMode:'tfn', date:'2026-08-13', employer:'VU', from:'VU', to:'ENGINEERING', fromType:'work', toType:'work', km:18, distanceStatus:'estimate', direct:true, reviewed:false, vehicle:'My car', purpose:'VU to precast yard for a QA inspection', source:'kosha-master', revision:1 },
    { id:'demo-trip-3', kind:'trip', taxMode:'tfn', date:'2026-08-14', employer:'AIRPORT', from:'HOME', to:'AIRPORT', fromType:'home', toType:'work', km:15, distanceStatus:'measured', direct:true, reviewed:false, vehicle:'My car', purpose:'Home to airport shift (ordinary commute)', source:'kosha-master', revision:1 },
    { id:'demo-income-1', kind:'income', taxMode:'tfn', date:'2026-08-15', employer:'AIRPORT', amount:1840.5, withheld:286, description:'Fortnightly wages', source:'kosha-master', revision:1 },
    { id:'demo-income-2', kind:'income', taxMode:'tfn', date:'2026-08-29', employer:'VU', amount:720, withheld:92, description:'Casual advising hours', source:'kosha-master', revision:1 },
    { id:'demo-fuel-1', kind:'expense', taxMode:'tfn', date:'2026-08-11', employer:'AIRPORT', category:'fuel', amount:30, reimbursed:0, workPct:100, reviewed:false, description:'Petrol top-up', source:'kosha-master', revision:1 },
    { id:'demo-carservice-1', kind:'expense', taxMode:'tfn', date:'2026-08-18', employer:'OTHER', category:'car-servicing', amount:140, reimbursed:0, workPct:100, reviewed:false, description:'Car service (synthetic demo). Running cost: reference-only under cents/km; claimable under logbook at work-use %.', source:'kosha-master', revision:1 },
    { id:'demo-meal-1', kind:'expense', taxMode:'tfn', date:'2026-08-13', employer:'VU', category:'ordinary-meal', amount:14.5, reimbursed:0, workPct:100, reviewed:false, description:'Lunch between shifts', source:'kosha-master', revision:1 },
    { id:'demo-ppe-1', kind:'expense', taxMode:'tfn', date:'2026-08-13', employer:'ENGINEERING', category:'ppe', amount:65, reimbursed:0, workPct:100, reviewed:true, description:'Steel-cap boots for site', source:'kosha-master', revision:1 },
    { id:'demo-wfh-1', kind:'wfh', taxMode:'tfn', date:'2026-08-20', employer:'VU', hours:5, method:'fixed', reviewed:true, source:'kosha-master', revision:1 }
  ]
};
