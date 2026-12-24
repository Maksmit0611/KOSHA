(() => {
  'use strict';
  const TAX = globalThis.TaxRules;
  if (!TAX) throw new Error('Tax rules module was not loaded.');
  const PROFILE = globalThis.KoshaWorkspace;
  const VOICE = globalThis.KoshaVoiceEntry;
  const BRAIN = globalThis.KoshaKnowledgeBrain;
  if (!PROFILE) throw new Error('Workspace profile module was not loaded.');
  const KEY='kosha-mvp-records-v1';
  const WORKSPACE_KEY='kosha-workspace-v1';
  const REMOTE_DEL_KEY=KEY+'-remote-deletions';
  const LABELS={
    'fuel':'Fuel / petrol (budget, not extra cents/km deduction)','ordinary-meal':'Ordinary meal / lunch','overtime-meal':'Overtime meal','overnight-meal':'Overnight work-travel meal',
    'ppe':'Protective equipment / PPE','uniform':'Qualifying uniform / laundry','tools':'Tools and equipment',
    'professional-membership':'Professional membership','self-education':'Self-education',
    'income-protection':'Income protection premium','personal-sickness-insurance':'Personal sickness insurance premium','accident-insurance':'Accident insurance premium',
    'parking-tolls':'Work-related parking / tolls','phone-internet':'Phone / internet','other':'Other work expense',
    'car-servicing':'Car servicing','car-repair':'Car repair','car-tyres':'Car tyres','car-rego':'Car registration','car-insurance':'Car insurance','car-other':'Other car running cost',
    'rideshare-taxi':'Taxi / rideshare','public-transport':'Public transport'
  };
  const $=(id)=>document.getElementById(id);
  const validKinds=new Set(['trip','expense','income','wfh']);
  let workspaceKey=WORKSPACE_KEY;
  let workspace=loadWorkspace(), taxMode=workspace.mode;
  let entries=mergeSeed(load()), year='2026-27', view='overview', entryKind='trip';
  const cur = new Intl.NumberFormat('en-AU',{style:'currency',currency:'AUD'});
  const dollars=x=>cur.format(Math.max(0,Number(x)||0));
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmtDate=iso=>typeof iso==='string' && /^\d{4}-\d{2}-\d{2}$/.test(iso)?new Date(`${iso}T00:00:00`).toLocaleDateString('en-AU',{day:'2-digit',month:'short',year:'numeric'}):'Date TBC';
  let editingId=null;
  function loadWorkspace(){try{return PROFILE.normalize(JSON.parse(localStorage.getItem(workspaceKey)||'null'))}catch{return PROFILE.normalize()}}
  function saveWorkspace(){workspace=PROFILE.normalize({...workspace,mode:taxMode});localStorage.setItem(workspaceKey,JSON.stringify(workspace))}
  function roleName(id){return PROFILE.nameFor(workspace,id)||String(id||'Other')}
  function modeOf(record){return record&&record.taxMode==='abn'?'abn':'tfn'}
  function modeEntries(){return entries.filter(x=>modeOf(x)===taxMode)}
  // Salvage mode: on validation failure, keep every record that parses on its own and
  // drop only the invalid ones. Prevents a single bad row from wiping the user's ledger
  // after the next startup persist() runs.
  function load(){
    let raw; try{raw=JSON.parse(localStorage.getItem(KEY)||'[]')}catch{return []}
    if(!Array.isArray(raw))return [];
    try{return validateImport(raw)}catch{}
    const out=[]; let dropped=0;
    for(const item of raw){try{out.push(...validateImport([item]))}catch{dropped++}}
    if(dropped)try{console.warn(`KOSHA: salvaged ${out.length} records, dropped ${dropped} invalid.`)}catch{}
    return out;
  }
  function persist(notify=true){try{localStorage.setItem(KEY,JSON.stringify(entries));if(notify)window.dispatchEvent(new Event('kosha:changed'));return true}catch{toast('Unable to save in this browser. Please export your data.');return false}}
  function validateImport(x){
    if(!Array.isArray(x)||x.length>10000)throw new Error('Backup is not an array or exceeds 10,000 entries.');
    const unique=new Set();
    return x.map((item,index)=>{
      if(!item||typeof item!=='object'||Array.isArray(item)||!validKinds.has(item.kind)||(!TAX.taxYear(item.date) && !(item.date==='' && TAX.RATES[item.provisionalTaxYear])))throw new Error(`Invalid record ${index+1}`);
      const copy={};
      for(const k of ['id','kind','taxMode','date','employer','from','to','fromType','toType','stoppedAtHome','direct','km','vehicle','purpose','category','amount','reimbursed','workPct','reviewed','approvedAmount','withheld','description','evidence','provisionalTaxYear','datePending','distanceStatus','source','revision','hours','method']) {
        if(Object.hasOwn(item,k) && ['string','number','boolean'].includes(typeof item[k])) copy[k]=typeof item[k]==='string'?item[k].slice(0,500):item[k];
      }
      copy.id=String(copy.id||`import-${index}`).slice(0,100);
      if(unique.has(copy.id))throw new Error('Duplicate record ID in backup');unique.add(copy.id);
      for(const n of ['km','amount','reimbursed','withheld','approvedAmount','hours','workPct'])if(copy[n]!==undefined && (!Number.isFinite(Number(copy[n]))||Number(copy[n])<0))throw new Error(`Invalid ${n} in record ${index+1}`);
      if(copy.workPct!==undefined && Number(copy.workPct)>100)throw new Error(`Invalid workPct in record ${index+1}`);
      if(copy.taxMode!==undefined && !PROFILE.MODES.includes(copy.taxMode))throw new Error(`Invalid taxMode in record ${index+1}`);
      return copy;
    });
  }
  function mergeSeed(stored) {
    const bundled=globalThis.KOSHA_SEED?.records;
    if(!Array.isArray(bundled)) return stored;
    let seed=[];try {seed=validateImport(bundled)} catch(e) {return stored}
    // Deletion log is stored under REMOTE_DEL_KEY as [{id,revision}]; mergeSeed previously
    // read the wrong key and treated the objects as bare ids, so deleted seed records
    // kept returning on reload.
    let deleted=[];try {deleted=JSON.parse(localStorage.getItem(REMOTE_DEL_KEY)||'[]')}catch{}
    const blocked=new Set((Array.isArray(deleted)?deleted:[]).map(x=>typeof x==='string'?x:(x&&x.id)).filter(Boolean));
    const merged=new Map(stored.map(x=>[x.id,x]));
    for(const item of seed) {
      if(blocked.has(item.id))continue;
      const current=merged.get(item.id);
      if(!current || (current.source==='kosha-master' && Number(item.revision||0)>Number(current.revision||0)))merged.set(item.id,item);
    }
    return [...merged.values()];
  }
  function currentTaxYear(x){return TAX.taxYear(x.date)||x.provisionalTaxYear||null}
  function toast(message){const el=$('toast');el.textContent=message;el.classList.add('visible');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('visible'),3500)}
  function triggerDownload(name, mime, content){const url=URL.createObjectURL(new Blob([content],{type:mime}));const link=document.createElement('a');link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
  function fiscalEntries(){return entries.filter(x=>modeOf(x)===taxMode && currentTaxYear(x)===year)}
  function recordStatus(x){if(x.kind==='income')return {status:'income',label:'Income recorded',reason:'Reconcile against your payment summary / ATO pre-fill'};
    if(x.kind==='wfh')return {status:x.reviewed?'potential':'review',label:x.reviewed?'Hours reviewed':'WFH needs review',reason:'Check ATO fixed rate and actual hours'};
    if(x.kind==='trip'){const r=TAX.eligibleTrip(x);return {...r,label:r.status==='potential'?(x.reviewed?'Work journey verified':'Awaiting trip confirmation'):r.status==='private'?'Private / not deductible':x.reviewed?'Reviewed site travel':'Needs ATO review'}};
    const r=TAX.eligibleExpense(x);
    const isCarCost=TAX.CAR_COST_CATEGORIES&&TAX.CAR_COST_CATEGORIES.has(String(x.category));
    const privateLabel=isCarCost?'Running cost · logbook method only':'Private / not deductible';
    return {...r,label:r.status==='private'?privateLabel:x.reviewed?'Eligibility marked reviewed':'Needs ATO review'};}
  function recordTitle(x){if(x.kind==='wfh')return `Working from home · ${x.hours||0} hours`;if(x.kind==='trip')return `${roleName(x.from)||'Unknown'} → ${roleName(x.to)||'Unknown'}`;if(x.kind==='income')return `${roleName(x.employer)||'Income'} · ${x.description||'Income'}`;return `${LABELS[x.category]||x.category||'Expense'} · ${x.description||'Purchase'}`;}
  function recordValue(x){return x.kind==='trip'?`${Number(x.km||0).toFixed(1)} km`:x.kind==='wfh'?`${Number(x.hours||0).toFixed(2)} hours`:dollars(x.amount||0)}
  function monthlyGraph(){const monthly=Array.from({length:12},(_,i)=>({label:['Jul','Aug','Sep','Oct','Nov','Dec','Jan','Feb','Mar','Apr','May','Jun'][i],income:0,expense:0}));
    for(const x of fiscalEntries()){
      if(!TAX.taxYear(x.date))continue; const month=Number(x.date.slice(5,7)), idx=month>=7?month-7:month+5;
      if(x.kind==='income') monthly[idx].income+=Number(x.amount)||0;
      if(x.kind==='expense')monthly[idx].expense+=Math.max(0,(Number(x.amount)||0)-(Number(x.reimbursed)||0));
    }
    const max=Math.max(1,...monthly.flatMap(x=>[x.income,x.expense]));
    $('cashflowChart').innerHTML=monthly.map(m=>`<div class="chart-month" title="${m.label}: income ${dollars(m.income)}, personal expenses ${dollars(m.expense)}"><div class="bar-pair"><div class="bar income" style="height:${Math.max(1,m.income/max*100)}%"></div><div class="bar expense" style="height:${Math.max(1,m.expense/max*100)}%"></div></div><span class="month-label">${m.label}</span></div>`).join('');
  }
  function emptyRow(message='No entries yet. Add your first record to get started.') {return `<tr><td class="empty-cell" colspan="5">${esc(message)}</td></tr>`;}
  function rowHTML(x){const st=recordStatus(x);const statusClass=st.status==='income'?'potential':st.status;
    return `<tr><td>${esc(fmtDate(x.date))}</td><td><strong>${esc(recordTitle(x))}</strong><span class="cell-muted">${esc(x.kind==='trip'?x.purpose||'Work purpose not added':x.evidence||'Evidence reference not entered')}</span></td><td><span class="status-pill ${esc(statusClass)}">${esc(st.label)}</span></td><td><strong>${esc(recordValue(x))}</strong></td><td class="td-actions"><button type="button" data-edit="${esc(x.id)}" title="Edit record">Edit</button> <button type="button" data-delete="${esc(x.id)}" title="Delete record" aria-label="Delete record">Delete</button></td></tr>`;
  }
  function drawRoles(){
    const roles=workspace.roles.filter(x=>x.taxMode===taxMode);
    $('roleHeading').textContent=`${roles.length} ${roles.length===1?'role':'roles'}, one view`;
    $('jobList').innerHTML=roles.length?roles.map((role,index)=>`<div class="job-item"><div class="job-symbol ${index%3===0?'airport':index%3===1?'uni':'engineering'}">${taxMode==='abn'?'B':'T'}</div><div><strong>${esc(role.name)}</strong><span>${esc(role.title||'Role description not added')}</span></div><span class="job-dot"></span><button type="button" class="role-edit" data-role-edit="${esc(role.id)}" title="Edit role">Edit</button><button type="button" class="role-delete" data-role-delete="${esc(role.id)}" title="Delete unused role" aria-label="Delete unused role">×</button></div>`).join(''):`<div class="job-note">No ${taxMode.toUpperCase()} roles yet. Add the first role for this workspace.</div>`;
  }
  function populateRoleChoices(){
    const roles=workspace.roles.filter(x=>x.taxMode===taxMode);
    const select=$('employerSelect');
    const current=select.value;
    select.innerHTML=roles.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')+'<option value="OTHER">Other / not assigned</option>';
    select.value=roles.some(x=>x.id===current)?current:(roles[0]?.id||'OTHER');
    $('knownPlaces').innerHTML=roles.map(x=>`<option value="${esc(x.id)}"></option>`).join('')+'<option value="HOME"></option>';
  }
  function drawOverview(){const stats=TAX.calculateYear(modeEntries(),year);
    $('heroDeductions').innerHTML=`${esc(dollars(stats.deductions).split('.')[0])}<span>.${esc(dollars(stats.deductions).split('.')[1]||'00')}</span>`;
    $('brainMiniStats').innerHTML=`<div class="brain-status"><span>↗ &nbsp; Eligible km recorded</span><strong>${stats.km.toLocaleString('en-AU')} km</strong></div><div class="brain-status"><span>◌ &nbsp; Awaiting review</span><strong class="warning">${stats.review} records</strong></div><div class="brain-status"><span>⊘ &nbsp; Private / excluded</span><strong>${stats.flagged} records</strong></div>`;
    $('allKm').innerHTML=`${stats.totalDistanceKm.toLocaleString('en-AU',{maximumFractionDigits:1})} <small>km</small>`;
    $('allKmValue').textContent=dollars(stats.referenceValue);
    $('fuelSpend').textContent=dollars(stats.fuelSpend);
    $('approvedTravel').textContent=dollars(stats.carDeduction);
    $('estimatedTag').textContent=`${stats.estimatedDistanceKm} km estimated · ${stats.pendingDateCount} entries need dates`;
    $('snapshotVersion').textContent=globalThis.KOSHA_SEED?.masterVersion?`LEDGER ${globalThis.KOSHA_SEED.masterVersion} · DEVICE MODE`:'CLOUD MODE · SYNC STATUS ABOVE';
    const data=taxMode==='abn'
      ?[['Business income',dollars(stats.income),'Recorded ABN activity','▥'],['Tax withheld',dollars(stats.withheld),'Only where entered','◈'],['Candidate travel',dollars(stats.carDeduction),`${stats.km.toLocaleString('en-AU')} reviewed kilometres`,'↗'],['Business spending',dollars(stats.personalSpend),'Cash outflow, not automatic deduction','◫']]
      :[['Gross income',dollars(stats.income),'Across recorded employers','▥'],['Tax withheld',dollars(stats.withheld),'From entered payslips','◈'],['Claimable travel',dollars(stats.carDeduction),`${stats.km.toLocaleString('en-AU')} capped kilometres`,'↗'],['Personal expenses',dollars(stats.personalSpend),'Budget only, not automatically tax','◫']];
    $('kpiCards').innerHTML=data.map(([name,value,desc,icon])=>`<article class="kpi"><span class="kpi-label">${name}</span><span class="kpi-icon">${icon}</span><div class="kpi-value">${esc(value)}</div><div class="kpi-description">${esc(desc)}</div></article>`).join('');
    drawStandardDeduction();
    $('chartYear').textContent=`FY ${year}`;monthlyGraph();
    const recent=fiscalEntries().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);
    $('recentRows').innerHTML=recent.length?recent.map(rowHTML).join(''):emptyRow();drawRoles();
  }
  // ITAA 1997 s 25-130 shown BESIDE the itemised total, never folded into it: the user has to
  // see which basis wins and that the s 25-130(3) carve-outs are the only amounts that stack.
  function drawStandardDeduction(){
    // s 25-130(4) labour income excludes ABN business income, and the ABN workspace holds
    // business records only, so flag them before the engine counts them as labour income.
    const source=taxMode==='abn'?modeEntries().map(x=>x.kind==='income'?{...x,businessIncome:true}:x):modeEntries();
    const std=TAX.standardDeduction(source,year);
    $('stdCap').textContent=std.available?`Cap ${dollars(std.cap)} · entitlement ${dollars(std.entitlement)}`:'Not available this year';
    $('stdClaimable').textContent=dollars(std.claimableTotal);
    $('stdItemised').textContent=dollars(std.itemisedTotal);
    $('stdTopUp').textContent=dollars(std.standard);
    $('stdCarveOuts').textContent=dollars(std.carveOuts);
    $('stdBasis').textContent=!std.available?'itemised claim only':std.betterMethod==='standard'?'standard deduction wins':'itemised claim wins';
    const verdict=$('stdVerdict');
    verdict.className=std.available?(std.betterMethod==='standard'?'tax-preview':'tax-preview review'):'tax-preview private';
    verdict.textContent=std.reason;
    // Written-evidence check: ss 900-35 to 900-45 repealed from 2026-27, so a claimed expense
    // with no recorded evidence is called out here rather than quietly deducted.
    const sub=TAX.substantiation(source,year);
    const ev=$('stdEvidence');
    ev.className=sub.atRisk?'tax-preview private':(sub.exceptionsRepealed?'tax-preview':'tax-preview review');
    ev.textContent=sub.reason;
  }
  function drawRecords(){const title={trips:'Work journeys',expenses:'Spending & deductions',income:'Income from your roles'};
    $('recordHeading').textContent=title[view]||'Records';
    $('recordOverline').textContent=year==='2025-26'?'FY 2025–26 · VERIFIED RATE 88¢/KM':'FY 2026–27 · VERIFIED RATE 91¢/KM';
    $('recordExplainer').textContent=view==='wfh'?'Record actual working-from-home hours and verify running-cost evidence. Do not claim the same running cost twice. The 2026–27 WFH rate is intentionally pending official verification.':view==='trips'?'Record actual point-to-point kilometres. Direct income-earning travel may qualify; ordinary commuting normally does not.':view==='expenses'?(taxMode==='abn'?'Record business spending, reimbursement and private-use percentage. A business label or ABN does not make an expense deductible automatically.':'Ordinary lunch costs are personal spending. Any exceptional meal claim or work expense requires evidence and review.'):(taxMode==='abn'?'Record gross business income. GST, BAS and PSI treatment require separate facts and are not calculated in this stage.':'Report gross earnings and PAYG withheld for each employer. These records do not replace ATO pre-fill or income statements.');
    const kind={trips:'trip',expenses:'expense',income:'income',wfh:'wfh'}[view];
    const q=$('searchRecords').value.trim().toLowerCase();
    const rows=fiscalEntries().filter(x=>x.kind===kind).filter(x=>!q||JSON.stringify(x).toLowerCase().includes(q)).sort((a,b)=>b.date.localeCompare(a.date));
    $('recordRows').innerHTML=rows.length?rows.map(rowHTML).join(''):emptyRow('No matching records for this tax year.');
  }
  const RULE_ROWS=[
    ['Direct job-to-job journeys','Generally deductible if travelling directly between separate workplaces; record actual km and work purpose. Confirm each trip before including in the claim.',TAX.SOURCES.travel,'Car travel'],
    ['Fuel and cents/km method','Petrol belongs in spending records but cannot be deducted again on top of cents/km.',TAX.SOURCES.car2627,'No double claim'],
    ['Home ↔ ordinary workplace','Normal commuting is a private expense even when you work for several employers.',TAX.SOURCES.travel,'Not deductible'],
    ['Meals on a normal shift','Lunch or a meal between shifts is usually private, including when paid for while earning TFN income.',TAX.SOURCES.meals,'Not deductible'],
    ['Overtime or overnight meals','Special exceptions may apply; verify allowance, circumstances and records before claiming.',TAX.SOURCES.overtime,'Needs review'],
    ['2025–26 cents per kilometre','88¢ per eligible km, maximum 5,000 km per car for the cents/km method.',TAX.SOURCES.car2526,'ATO verified'],
    ['2026–27 cents per kilometre','91¢ per eligible km, maximum 5,000 km per car for the cents/km method. Confirm the final ATO determination before lodging — the figure is not yet pulled from an ATO page in-app.',TAX.SOURCES.car2627,'Confirm before lodging'],
    ['Unreimbursed work expenses','Ordinary private costs are not deductible; work nexus, evidence and any private-use split matter.',TAX.SOURCES.general,'Needs review'],
  ];
  function drawBrain(){$('rulesList').innerHTML=RULE_ROWS.map(([t,d,source,tag])=>`<div class="rule-item"><span class="rule-tag">${esc(tag)}</span><strong>${esc(t)}</strong><p>${esc(d)}</p><a href="${esc(source)}" target="_blank" rel="noopener noreferrer">Read ATO source ↗</a></div>`).join('')}
  function answerBrain(evt){
    evt.preventDefault();const query=$('brainQuestion').value.trim();if(!query)return;
    const result=BRAIN?.ask(query,taxMode);const matches=result?.matches||[];
    $('brainAnswer').innerHTML=matches.length?`<p><strong>Source-backed starting points</strong></p>${matches.map(note=>`<article class="brain-answer-item"><strong>${esc(note.title)}</strong><p>${esc(note.summary)}</p><a href="${esc(note.source)}" target="_blank" rel="noopener noreferrer">Open official source ↗</a></article>`).join('')}<p class="brain-caution">General information only. KOSHA has not applied these rules to your full circumstances. Review evidence or consult a registered tax agent.</p>`:`<p class="brain-caution">I could not find a reliable match in the curated knowledge set. Try keywords such as GST, ABN, Uber, car, logbook, work expense or contractor. No answer was invented.</p>`;
  }
  function drawCar(){const stats=TAX.calculateYear(modeEntries(),year);const rate=TAX.RATES[year];
    $('ckRate').textContent=`${Math.round((rate?.car||0)*100)}¢/km`;
    $('ckValue').textContent=dollars(stats.carDeduction);
    $('ckKm').textContent=`${stats.km.toLocaleString('en-AU',{maximumFractionDigits:1})} km`;
    // Cap is per vehicle; previously showed one number across every car together.
    const perCar=stats.remainingByVehicle||{};const names=Object.keys(perCar);
    $('ckCap').textContent=names.length
      ?`Remaining of the 5,000 km cap: ${names.map(c=>`${c} ${Math.max(0,perCar[c]).toLocaleString('en-AU',{maximumFractionDigits:1})} km`).join(' · ')}.`
      :'5,000 km cap per car, per year.';
    const pct=Number($('logbookPct').value);const lb=TAX.logbook(modeEntries(),year,Number.isFinite(pct)?pct:0);
    $('lbPctEcho').textContent=`${lb.workPct}% work use`;
    $('lbCosts').textContent=dollars(lb.runningCosts);
    $('lbClaim').textContent=dollars(lb.claimable);
    $('lbItems').innerHTML=lb.items.length?lb.items.map(it=>`<tr><td>${esc(fmtDate(it.date))}</td><td><strong>${esc(LABELS[it.category]||it.category)}</strong><span class="cell-muted">${esc(it.description||'No note')}</span></td><td><span class="status-pill private">Flagged · running cost</span></td><td><strong>${esc(dollars(it.net))}</strong></td></tr>`).join(''):`<tr><td class="empty-cell" colspan="4">No car running costs recorded for this tax year.</td></tr>`;
  }
  function render(){ $('overviewPanel').classList.toggle('hidden',view!=='overview');$('recordPanel').classList.toggle('hidden',!['trips','expenses','income','wfh'].includes(view));$('carPanel').classList.toggle('hidden',view!=='car');$('brainPanel').classList.toggle('hidden',view!=='brain');
    document.body.dataset.taxMode=taxMode;
    document.querySelectorAll('[data-tax-mode]').forEach(b=>{const active=b.dataset.taxMode===taxMode;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});
    $('workspaceLabel').textContent=taxMode==='abn'?'ABN BUSINESS WORKSPACE':'TFN EMPLOYEE WORKSPACE';
    $('workspaceCopy').textContent=taxMode==='abn'?'Business income and costs are kept separate. GST, BAS and PSI remain review items until their facts are configured.':'Salary, PAYG and employee work records. KOSHA never stores your actual TFN.';
    const titles={overview:[taxMode==='abn'?'Your business,':'Your money,',taxMode==='abn'?'A separate view of business income, costs, travel and evidence.':'A clearer view of income, work journeys, tax records and every dollar in between.'],trips:['Every kilometre,','Keep income-earning journeys separate from everyday commuting.'],expenses:['Make spending make sense,','Track receipts and costs without confusing spending with deductions.'],income:['Income from every role,',taxMode==='abn'?'Keep business income separate from salary and wages.':'Keep salary and PAYG records together.'],wfh:['Home-office hours,','Track actual hours and review the applicable method.'],car:['Two car methods,','Compare cents per kilometre and the logbook method, and choose the one that suits you.'],brain:['Know the rules,','Ask the curated ATO knowledge set and see the source behind every answer.']};
    const [first,subtitle]=titles[view];const second={overview:'illuminated.',trips:'accounted for.',expenses:'beautifully.',income:'clearly.',wfh:'recorded.',car:'your choice.',brain:'not the guesses.'}[view];
    $('viewHeading').innerHTML=`${esc(first)} <em>${esc(second)}</em>`;$('viewSubtitle').textContent=subtitle;
    $('sectionTitle').textContent=view.toUpperCase();$('yearSelect').value=year;
    document.querySelectorAll('.nav-item').forEach(b=>{b.classList.toggle('active',b.dataset.view===view);b.setAttribute('aria-current',b.dataset.view===view?'page':'false')});
    drawOverview();if(['trips','expenses','income','wfh'].includes(view))drawRecords();if(view==='car')drawCar();if(view==='brain')drawBrain();
  }
  function setTaxMode(mode){if(!PROFILE.MODES.includes(mode)||mode===taxMode)return;taxMode=mode;workspace.mode=mode;saveWorkspace();populateRoleChoices();render();window.dispatchEvent(new Event('kosha:changed'))}
  function switchView(next){if(!['overview','trips','expenses','income','wfh','car','brain'].includes(next))return;view=next;$('searchRecords').value='';render();window.scrollTo({top:0,behavior:'smooth'})}
  function setKind(kind){if(!validKinds.has(kind))return;entryKind=kind;$('entryKind').value=kind;
    document.querySelectorAll('.type-option').forEach(b=>b.classList.toggle('active',b.dataset.kind===kind));
    ['trip','expense','income','wfh'].forEach(k=>$(k+'Fields').classList.toggle('hidden',k!==kind));updatePreview();}
  function openModal(kind='trip'){$('entryForm').reset();editingId=null;$('dialogTitle').textContent='New transaction';$('formError').hidden=true;setKind(kind);
    const roles=workspace.roles.filter(x=>x.taxMode===taxMode);$('entryDate').value='';populateRoleChoices();
    $('tripFrom').value=roles[0]?.id||'';$('tripTo').value=roles[1]?.id||'';$('tripFromType').value='work';$('tripToType').value='work';$('tripDistanceStatus').value='measured';$('tripDirect').checked=true;
    $('voiceStatus').textContent='';
    $('entryDate').required=true;$('entryDialog').showModal();$('entryDate').focus();updatePreview();}
  function closeModal(){editingId=null;$('entryDate').required=true;$('entryDialog').close()}
  function editRecord(id){
    const item=entries.find(x=>x.id===id);if(!item)return;
    openModal(item.kind);editingId=id;$('dialogTitle').textContent='Edit existing record';
    const f=$('entryForm');
    for(const [key,field] of [['date',item.date],['employer',item.employer],['evidence',item.evidence],['from',item.from],['to',item.to],['fromType',item.fromType],['toType',item.toType],['distanceStatus',item.distanceStatus],['km',item.km],['vehicle',item.vehicle],['purpose',item.purpose],['category',item.category],['amountExpense',item.amount],['reimbursed',item.reimbursed],['workPct',item.workPct],['approvedAmount',item.approvedAmount],['descriptionExpense',item.description],['amountIncome',item.amount],['withheld',item.withheld],['descriptionIncome',item.description],['hours',item.hours],['method',item.method]]){
      const e=f.elements.namedItem(key);if(e&&field!==undefined&&field!==null)e.value=String(field);
    }
    if(!item.date){$('entryDate').required=false;$('entryDate').value='';}else $('entryDate').required=true;
    $('tripDirect').checked=!!item.direct;$('tripReviewed').checked=!!item.reviewed;
    $('expenseReviewed').checked=!!item.reviewed;$('wfhReviewed').checked=!!item.reviewed;
    updatePreview();
  }
  function updatePreview(){if(entryKind==='trip'){
      const trip={from:$('tripFrom').value,to:$('tripTo').value,fromType:$('tripFromType').value,toType:$('tripToType').value,direct:$('tripDirect').checked};const r=TAX.eligibleTrip(trip);const km=Number($('tripKm').value)||0;
      const rate=TAX.RATES[year]?.car||0;const potential=Math.min(km,5000)*rate;
      $('tripPreview').className=`tax-preview ${r.status==='private'?'private':r.status==='review'?'review':''}`;
      $('tripPreview').textContent=`${r.status==='potential'?`Potential gross trip value: ${dollars(potential)} before yearly vehicle cap. `:''}${r.reason}`;
    }else if(entryKind==='expense'){
      const r=TAX.eligibleExpense({category:$('expenseCategory').value,amount:$('expenseAmount').value});
      $('expensePreview').className=`tax-preview ${r.status==='private'?'private':'review'}`;
      $('expensePreview').textContent=r.reason;
    }}
  function openRoleDialog(id){
    const role=id?workspace.roles.find(x=>x.id===id):null;
    $('roleForm').reset();$('roleDialogTitle').textContent=role?'Edit role':'Add role';$('roleId').value=role?.id||'';$('roleName').value=role?.name||'';$('roleTitle').value=role?.title||'';$('roleTaxMode').value=role?.taxMode||taxMode;$('roleError').hidden=true;$('roleDialog').showModal();$('roleName').focus();
  }
  function saveRole(evt){
    evt.preventDefault();const existing=$('roleId').value;const name=$('roleName').value.trim();
    const id=existing||`role-${Date.now().toString(36)}`;
    try{workspace=PROFILE.upsert(workspace,{id,name,title:$('roleTitle').value,taxMode:$('roleTaxMode').value});saveWorkspace();populateRoleChoices();$('roleDialog').close();render();toast(existing?'Role updated.':'Role added.')}catch(e){$('roleError').textContent=e.message;$('roleError').hidden=false}
  }
  function deleteRole(id){try{workspace=PROFILE.remove(workspace,id,entries);saveWorkspace();populateRoleChoices();render();toast('Unused role deleted.')}catch(e){toast(e.message)}}
  function applyVoiceDraft(draft){
    if(!draft?.transcript)return;setKind(draft.kind);
    if(draft.kind==='expense'){$('expenseCategory').value=draft.category;$('expenseAmount').value=draft.amount||'';$('entryForm').elements.namedItem('descriptionExpense').value=draft.transcript;$('expenseReviewed').checked=false;}
    if(draft.kind==='income'){$('incomeAmount').value=draft.amount||'';$('entryForm').elements.namedItem('descriptionIncome').value=draft.transcript;}
    if(draft.kind==='trip'){$('tripKm').value=draft.km||'';$('entryForm').elements.namedItem('purpose').value=draft.transcript;$('tripReviewed').checked=false;}
    if(draft.kind==='wfh'){$('wfhHours').value=draft.hours||'';$('wfhReviewed').checked=false;}
    $('voiceStatus').textContent='Voice draft added. Check every field, add the date and evidence, then save manually.';updatePreview();
  }
  function startVoice(){
    const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!Recognition)return toast('Voice entry is not supported by this browser. Type the record instead.');
    const recognition=new Recognition();recognition.lang='en-AU';recognition.interimResults=false;recognition.maxAlternatives=1;
    $('voiceStatus').textContent='Listening… Your browser may use its speech service.';
    recognition.onresult=e=>applyVoiceDraft(VOICE?.parse(e.results[0][0].transcript));
    recognition.onerror=e=>{$('voiceStatus').textContent=`Voice entry stopped: ${String(e.error||'recognition error')}.`};
    recognition.start();
  }
  // Monotonic revision across the whole ledger: beats a fast device clock and
  // prevents a newly-saved record losing to older ones already stamped from the future.
  function nextRevision(previous){
    const ledgerMax=entries.reduce((m,x)=>Math.max(m,Number(x.revision)||0),0);
    return Math.max(Date.now(),ledgerMax+1,Number(previous||0)+1);
  }
  async function onSave(evt){evt.preventDefault();$('formError').hidden=true;const form=$('entryForm');const fd=new FormData(form);
    const original=editingId?entries.find(x=>x.id===editingId):null;
    const kind=entryKind,date=String(fd.get('date')||''), actualYear=TAX.taxYear(date);
    if((!actualYear||!TAX.RATES[actualYear]) && !(original && !date && original.provisionalTaxYear===year))return fail('Enter a valid date in the chosen financial year. Imported undated records can stay provisional while editing.');
    if(actualYear&&actualYear!==year)return fail(`Selected date is in FY ${actualYear}. Change the tax-year selector or date before saving.`);
    const record={...(original||{}),id:original?.id||(globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random()}`),kind,taxMode,date,revision:nextRevision(original?.revision),
      employer:String(fd.get('employer')||''),evidence:String(fd.get('evidence')||'').trim()};
    if(kind==='trip'){
      const km=Number(fd.get('km'));if(!Number.isFinite(km)||km<=0||km>20000)return fail('Enter an actual positive trip distance (up to 20,000 km).');
      record.from=String(fd.get('from')||'').trim();record.to=String(fd.get('to')||'').trim();record.km=km;
      record.fromType=record.from.toUpperCase()==='HOME'?'home':String(fd.get('fromType')||'unknown');
      record.toType=record.to.toUpperCase()==='HOME'?'home':String(fd.get('toType')||'unknown');
      record.distanceStatus=String(fd.get('distanceStatus')||'estimate');
      record.direct=fd.get('direct')==='on';record.reviewed=fd.get('tripReviewed')==='on';record.vehicle=String(fd.get('vehicle')||'').trim()||'My car';record.purpose=String(fd.get('purpose')||'').trim();
      if(!record.purpose)return fail('Add a specific work purpose for your trip.');
      if(record.from===record.to)return fail('Choose different origin and destination locations.');
    }else if(kind==='wfh'){
      record.hours=Number(fd.get('hours'));record.method='fixed';record.reviewed=fd.get('wfhReviewed')==='on';
      if(!Number.isFinite(record.hours)||record.hours<=0||record.hours>24)return fail('Provide actual hours worked from home that day (more than zero, at most 24).');
      if(!TAX.RATES[year].wfh)record.reviewed=false;
    }else if(kind==='expense'){
      record.category=String(fd.get('category')||'other');record.amount=Number(fd.get('amountExpense'));
      record.reimbursed=Number(fd.get('reimbursed'))||0;record.workPct=Number(fd.get('workPct'));
      record.reviewed=fd.get('reviewed')==='on';record.approvedAmount=Number(fd.get('approvedAmount'))||0;record.description=String(fd.get('descriptionExpense')||'').trim();
      if(!(record.amount>0)||!Number.isFinite(record.amount))return fail('Enter a positive expense amount.');
      if(record.reimbursed>record.amount)return fail('Reimbursed amount cannot exceed amount paid.');
      if(!Number.isFinite(record.workPct)||record.workPct<0||record.workPct>100)return fail('Work use must be 0–100%.');
      if(['overtime-meal','overnight-meal','tools'].includes(record.category)&&record.reviewed&&!record.approvedAmount) return fail('For this category, a confirmed current-year allowable amount is required; uncheck eligibility if still uncertain.');
    }else{
      record.amount=Number(fd.get('amountIncome'));record.withheld=Number(fd.get('withheld'))||0;record.description=String(fd.get('descriptionIncome')||'').trim();
      if(!(record.amount>0)||!Number.isFinite(record.amount))return fail('Enter a positive gross income amount.');
      if(record.withheld>record.amount)return fail('Tax withheld cannot exceed gross income.');
    }
    const receiptFile=kind==='expense'?$('receiptFile')?.files?.[0]:null;
    if(receiptFile){
      if(!globalThis.KoshaReceiptCloud?.isReady?.())return fail('Private receipt upload requires a configured KOSHA Cloud account. The file has not been saved.');
      try{globalThis.KoshaReceiptStorage.validate(receiptFile)}catch(e){return fail(String(e.message||e));}
    }
    if(original)entries=entries.map(x=>x.id===original.id?record:x);else entries.push(record);
    $('entryDate').required=true;persist();render();closeModal();
    if(receiptFile){
      toast('Entry saved. Uploading the receipt privately…');
      try{await globalThis.KoshaReceiptCloud.upload(record.id,receiptFile);toast('Entry saved. Receipt uploaded to private storage.');}
      catch(e){toast(`Entry saved; receipt NOT uploaded: ${String(e.message||e).slice(0,120)}`);}
    }else toast(original?'Entry updated. Cloud sync will follow if configured.':'Entry added. Export a backup regularly.');
  }
  function fail(message){$('formError').textContent=message;$('formError').hidden=false;}
  function exportReview(){
    const report=globalThis.KoshaAtoReport.build(modeEntries(),year);
    triggerDownload(`kosha-${taxMode}-ato-review-${year}.json`,'application/json',JSON.stringify(report,null,2));
    toast('ATO review report exported. Not a lodged tax return.');
  }
  function exportJson(){triggerDownload(`kosha-backup-${year}.json`,'application/json',JSON.stringify({schemaVersion:3,exportedAt:new Date().toISOString(),workspace,records:entries},null,2));toast('JSON backup exported with roles. Store securely.');}
  async function exportXlsx(){
    if(!globalThis.KoshaXlsx)return toast('Excel export module not loaded.');
    try{
      // Builds from the SAME in-memory ledger the dashboard uses, so numbers can't drift.
      const blob=await globalThis.KoshaXlsx.build(modeEntries(),year);
      const url=URL.createObjectURL(blob);const link=document.createElement('a');
      link.href=url;link.download=`kosha-${taxMode}-ledger-${year}.xlsx`;document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
      toast('Excel workbook exported from the canonical ledger.');
    }catch(e){toast(`Excel export failed: ${String(e.message||e).slice(0,120)}`);}
  }
  function csvEscape(value){let s=String(value??'');if(/^[\s]*[=+@\-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
  function exportCsv(){const cols=['id','taxMode','date','provisionalTaxYear','datePending','kind','employer','from','to','fromType','toType','stoppedAtHome','direct','km','distanceStatus','vehicle','purpose','hours','method','category','description','amount','reimbursed','workPct','reviewed','approvedAmount','withheld','evidence'];
    const rows=[cols.map(csvEscape).join(','),...fiscalEntries().map(x=>cols.map(k=>csvEscape(x[k])).join(','))];triggerDownload(`kosha-${taxMode}-records-${year}.csv`,'text/csv;charset=utf-8','\uFEFF'+rows.join('\r\n'));toast('CSV exported for the current workspace.');}
  function importJson(file){if(!file)return;if(file.size>8*1024*1024)return toast('Backup exceeds 8 MB; not imported.');const reader=new FileReader();reader.onload=()=>{
    try {
      const parsed=JSON.parse(String(reader.result||''));
      const imported=validateImport(Array.isArray(parsed)?parsed:parsed.records);
      if(!confirm(`Merge ${imported.length} records into this device? Existing entries are kept. Matching record IDs update only when the imported revision is newer.`))return;
      const merged=new Map(entries.map(x=>[x.id,x]));let added=0,updated=0;
      for(const x of imported){const existing=merged.get(x.id);if(!existing){merged.set(x.id,x);added++;}
        else if(Number(x.revision||0)>Number(existing.revision||0)){merged.set(x.id,x);updated++;}}
      entries=[...merged.values()];if(parsed?.workspace){workspace=PROFILE.normalize(parsed.workspace);taxMode=workspace.mode;saveWorkspace();populateRoleChoices()}persist();render();toast(`${added} new, ${updated} revised; ${entries.length} total records.`);
    }catch(e){toast(`Backup rejected: ${String(e.message||e).slice(0,120)}`)}
  };reader.readAsText(file);}

  function readDeletions(){
    try {const rows=JSON.parse(localStorage.getItem(REMOTE_DEL_KEY)||'[]');
      return Array.isArray(rows)?rows.filter(x=>x&&typeof x.id==='string'&&Number.isSafeInteger(x.revision)).slice(0,10000):[];
    } catch {return []}
  }
  function markDeleted(id){
    const rows=new Map(readDeletions().map(x=>[x.id,x]));
    const previous=Math.max(Number(rows.get(id)?.revision)||0,Number(entries.find(x=>x.id===id)?.revision)||0);
    rows.set(id,{id,revision:nextRevision(previous)});
    localStorage.setItem(REMOTE_DEL_KEY,JSON.stringify([...rows.values()]));
  }
  function setAccount(accountId){
    if(typeof accountId!=='string'||accountId.length>100)throw Error('Invalid cloud account.');
    const marker=KEY+'-cloud-owner',prev=localStorage.getItem(marker);
    if(prev===null&&entries.length&&!confirm(`Import ${entries.length} local record${entries.length===1?'':'s'} into this cloud account? Cancel stops cloud sign-in and keeps the local records on this device.`))return false;
    if(prev!==null&&prev!==accountId){
      entries=[];localStorage.removeItem(KEY);localStorage.removeItem(REMOTE_DEL_KEY);
    }
    workspaceKey=`${WORKSPACE_KEY}:${accountId}`;workspace=loadWorkspace();taxMode=workspace.mode;
    localStorage.setItem(marker,accountId);populateRoleChoices();render();return true;
  }
  function clearAccount(){
    entries=[];localStorage.removeItem(KEY);localStorage.removeItem(REMOTE_DEL_KEY);localStorage.removeItem(KEY+'-cloud-owner');
    workspaceKey=WORKSPACE_KEY;workspace=PROFILE.normalize();taxMode=workspace.mode;populateRoleChoices();render();
  }
  // Minimal API for the authenticated cloud sync connector. No private data bundled in code.
  window.KoshaSyncBridge = Object.freeze({
    getRecords:()=>entries.map(x=>({...x})),
    getDeletions:()=>readDeletions(),
    setSnapshot(records,deletions){
      const clean=validateImport(records);
      if(!Array.isArray(deletions)||deletions.length>10000)throw Error('Invalid deletion state');
      entries=clean;
      localStorage.setItem(REMOTE_DEL_KEY,JSON.stringify(deletions));
      persist(false);render();
    },
    setAccount,clearAccount
  });

  document.addEventListener('click',evt=>{
    const nav=evt.target.closest('[data-view]');if(nav){switchView(nav.dataset.view);return;}
    const mode=evt.target.closest('[data-tax-mode]');if(mode){setTaxMode(mode.dataset.taxMode);return;}
    const roleEdit=evt.target.closest('[data-role-edit]');if(roleEdit){openRoleDialog(roleEdit.dataset.roleEdit);return;}
    const roleDelete=evt.target.closest('[data-role-delete]');if(roleDelete){deleteRole(roleDelete.dataset.roleDelete);return;}
    const edit=evt.target.closest('[data-edit]');if(edit){editRecord(edit.dataset.edit);return;}
    const del=evt.target.closest('[data-delete]');if(del){const item=entries.find(x=>x.id===del.dataset.delete);if(item&&confirm(`Delete ${recordTitle(item)}?`)){markDeleted(item.id);entries=entries.filter(x=>x.id!==item.id);persist();render();toast('Record deleted on this device. If cloud sync is enabled, it will replicate.')}return;}
  });
  $('yearSelect').addEventListener('change',evt=>{year=evt.target.value;render();window.dispatchEvent(new Event('kosha:changed'))});
  $('addEntry').addEventListener('click',()=>openModal('trip'));
  $('heroAddTrip').addEventListener('click',()=>openModal('trip'));
  $('addFromRecords').addEventListener('click',()=>openModal({trips:'trip',expenses:'expense',income:'income',wfh:'wfh'}[view]||'trip'));
  $('entryForm').addEventListener('submit',onSave);
  document.querySelectorAll('#entryDialog [data-kind]').forEach(button=>button.addEventListener('click',()=>setKind(button.dataset.kind)));
  $('closeDialog').addEventListener('click',closeModal);$('cancelDialog').addEventListener('click',closeModal);
  $('voiceEntry').addEventListener('click',startVoice);
  $('entryDialog').addEventListener('click',e=>{if(e.target===$('entryDialog'))closeModal()});
  $('manageRoles').addEventListener('click',()=>openRoleDialog());$('roleForm').addEventListener('submit',saveRole);$('closeRoleDialog').addEventListener('click',()=>$('roleDialog').close());$('cancelRoleDialog').addEventListener('click',()=>$('roleDialog').close());
  $('brainChat').addEventListener('submit',answerBrain);
  for(const id of ['tripFrom','tripTo','tripFromType','tripToType','tripKm','tripDirect','expenseCategory','expenseAmount'])$(id).addEventListener('input',updatePreview);
  $('searchRecords').addEventListener('input',drawRecords);
  $('logbookPct').addEventListener('input',()=>{if(view==='car')drawCar()});
  $('exportJson').addEventListener('click',exportJson);$('exportCsv').addEventListener('click',exportCsv);$('exportReview').addEventListener('click',exportReview);
  const xlsxBtn=$('exportXlsx');if(xlsxBtn)xlsxBtn.addEventListener('click',exportXlsx);
  $('importTrigger').addEventListener('click',()=>$('importFile').click());
  $('importFile').addEventListener('change',e=>{importJson(e.target.files?.[0]);e.target.value=''});
  $('deleteAll').addEventListener('click',()=>{if(confirm('Erase ALL tax and finance entries on this device? Export a backup first.')&&confirm('Confirm: delete every record. If cloud sync is enabled, deletions will replicate.')){for(const x of entries)markDeleted(x.id);entries=[];persist();render();toast('All records erased on this device. If cloud sync is enabled, it will replicate.')}});
  populateRoleChoices();persist();drawBrain();render();
})();
