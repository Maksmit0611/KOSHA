#!/usr/bin/env node
'use strict';
/**
 * KOSHA canonical-ledger -> real XLSX, no paid API, no npm packages.
 * Usage: node scripts/export-xlsx.cjs PATH_TO_PRIVATE_LEDGER.json output.xlsx 2026-27
 * Source: tax-rules.js is the only tax rules engine. The XLSX is a derived export.
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const Tax = require('../tax-rules.js');
const Report = require('../ato-report.js');
const [input, output, year='2026-27'] = process.argv.slice(2);
if (!input || !output || !Tax.RATES[year]) {
  console.error('Usage: node scripts/export-xlsx.cjs ledger.json output.xlsx 2026-27');
  process.exit(2);
}
const ledger = JSON.parse(fs.readFileSync(input,'utf8'));
const records = Array.isArray(ledger) ? ledger : ledger.records;
if (!Array.isArray(records) || records.length>10000) throw Error('Invalid ledger / maximum 10,000 records');
const packet=Report.build(records, year);
const chosen=records.filter(x=>Tax.taxYear(x.date)===year || (!x.date&&x.provisionalTaxYear===year));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const dollars=n=>Math.round((Number(n)||0)*100)/100;
const select=k=>chosen.filter(x=>x.kind===k);
const tabRows=[
  ['Dashboard',[
    ['KOSHA | AUSTRALIAN TAX TRACKER', '', 'FY '+year],
    ['All distance travelled (km)', packet.summary.totalDistanceKm],
    ['Distance x ATO cents/km (reference ONLY)', packet.summary.referenceValue],
    ['Eligible reviewed car deduction candidates', packet.summary.carDeduction],
    ['Fuel paid (budget, not extra claim)', packet.summary.fuelSpend],
    ['Gross income',packet.summary.income],
    ['PAYG withheld (recorded)',packet.summary.withheld],
    ['Other work expense candidates',packet.summary.otherDeduction],
    ['Reviewed WFH fixed-rate candidates',packet.summary.wfhDeduction],
    ['ALL candidate deductions (NOT an ATO approval)',packet.summary.deductions],
    ['Standard deduction cap s 25-130 (blank = not available this FY)',packet.standardDeduction.cap ?? ''],
    ['Assessable labour income for the cap s 25-130(4)',packet.standardDeduction.labourIncome],
    ['Standard deduction remaining above itemised claim',packet.standardDeduction.standard],
    ['Premiums / membership stacking on top s 25-130(3)',packet.standardDeduction.carveOuts],
    ['TOTAL claimable work deduction (better basis)',packet.standardDeduction.claimableTotal],
    ['Claim basis these figures favour',packet.standardDeduction.betterMethod],
    ['Written evidence required for every claim (ss 900-35 to 900-45 repealed)',packet.substantiation.writtenEvidenceRequired?'YES':'Not enforced this FY'],
    ['Claimed expenses with NO evidence reference',packet.substantiation.unevidenced.length],
    ['Value of claims with no evidence reference',packet.substantiation.unevidencedTotal],
    ['Date missing / provisional rows',packet.summary.pendingDateCount],
    ['ATO car rate (AUD/km)',Tax.RATES[year].car],
    ['Maximum cents/km kilometres per car',Tax.RATES[year].capKm],
    ['WFH fixed rate AUD/hour (blank = NOT VERIFIED)',Tax.RATES[year].wfh??''],
    ['Source / caveat','Finance records only; verify tax eligibility and route dates.']
  ]],
  ['Journeys',[
    ['ID','Date','From','To','Total km','ATO rate','Reference value','Eligible reviewed km','Reviewed?','Distance status','From type','To type','Direct?','Vehicle','Purpose','Employer','Evidence','Tax status','Provisional FY'],
    ...select('trip').map(x=>[
      x.id,x.date||'',x.from||'',x.to||'',dollars(x.km),Tax.RATES[year].car,
      dollars(x.km)*Tax.RATES[year].car,
      packet.summary.audit?.find(a=>a.id===x.id)?.claimableKm||0,
      x.reviewed?'Yes':'No',x.distanceStatus||'',x.fromType||'',x.toType||'',x.direct?'Yes':'No',x.vehicle||'',x.purpose||'',x.employer||'',x.evidence||'',Tax.eligibleTrip(x).status,x.provisionalTaxYear||''
    ])
  ]],
  ['Expenses',[
    ['ID','Date','Category','Description','Amount paid','Reimbursed','Work use %','Eligibility reviewed?','Accountant amount','Employer','Evidence','ATO rule status','Provisional FY'],
    ...select('expense').map(x=>[x.id,x.date||'',x.category||'',x.description||'',dollars(x.amount),dollars(x.reimbursed),x.workPct??'',x.reviewed?'Yes':'No',x.approvedAmount??'',x.employer||'',x.evidence||'',Tax.eligibleExpense(x).status,x.provisionalTaxYear||''])
  ]],
  ['Income',[
    ['ID','Date','Employer','Description','Gross income','PAYG withheld','Evidence','Provisional FY'],
    ...select('income').map(x=>[x.id,x.date||'',x.employer||'',x.description||'',dollars(x.amount),dollars(x.withheld),x.evidence||'',x.provisionalTaxYear||''])
  ]],
  ['WorkingFromHome',[
    ['ID','Date','Hours','Method','Rate AUD/hour','Reviewed?','Candidate AUD','Evidence','Employer'],
    ...select('wfh').map(x=>[x.id,x.date||'',dollars(x.hours),x.method||'',Tax.RATES[year].wfh??'',x.reviewed?'Yes':'No',x.reviewed&&Tax.taxYear(x.date)===year&&Tax.RATES[year].wfh!==null?dollars(x.hours*Tax.RATES[year].wfh):0,x.evidence||'',x.employer||''])
  ]],
  ['ReviewQueue',[
    ['ID','Kind','ATO status','Reason / action','ATO source'],
    ...packet.records.map(x=>[x.id,x.kind,x.status,(x.reasons||[]).join(' | '),x.ATO||''])
  ]],
  ['ATO_Rates_Sources',[
    ['Rate/rule','Value','Effective FY','Official ATO URL / notes'],
    ['Cents/km',Tax.RATES['2025-26'].car,'2025-26',Tax.SOURCES.car2526],
    ['Cents/km',Tax.RATES['2026-27'].car,'2026-27',Tax.SOURCES.car2627],
    ['Per-car cap',5000,'Both',Tax.SOURCES.car2627],
    ['WFH fixed rate',0.70,'2025-26',Tax.SOURCES.wfh],
    ['WFH fixed rate','NOT VERIFIED','2026-27',Tax.SOURCES.wfh],
    ['Travel classification','Direct job-to-job / home commuting', 'Both',Tax.SOURCES.travel],
    ['Ordinary meals','Generally private','Both',Tax.SOURCES.meals],
    ['Expense evidence','Work nexus + no reimbursement + record','Both',Tax.SOURCES.general],
    ['Standard work-expense deduction',Tax.RATES['2025-26'].standardWorkDeduction ?? 'NOT AVAILABLE','2025-26',Tax.SOURCES.standardDeduction],
    ['Standard work-expense deduction',Tax.RATES['2026-27'].standardWorkDeduction,'2026-27 onward',Tax.SOURCES.standardDeduction],
    ['Substantiation exceptions $300 / $150 (ss 900-35 to 900-45)','REPEALED from 2026-27','2026-27 onward',Tax.SOURCES.standardDeduction],
    ['Small-expense rule $10 / $200 (s 900-125)','NOT REPEALED by this Act; not applied by KOSHA','2026-27 onward',Tax.SOURCES.standardDeduction],
    ['Written evidence exceptions ss 900-35 to 900-45',Tax.RATES['2025-26'].evidenceExceptions===false?'REPEALED':'IN FORCE, THRESHOLDS UNVERIFIED','2025-26',Tax.SOURCES.standardDeduction],
    ['Written evidence exceptions ss 900-35 to 900-45',Tax.RATES['2026-27'].evidenceExceptions===false?'REPEALED':'IN FORCE, THRESHOLDS UNVERIFIED','2026-27 onward',Tax.SOURCES.standardDeduction]
  ]]
];

function column(n){let out='';while(n>0){out=String.fromCharCode(65+(n-1)%26)+out;n=Math.floor((n-1)/26)}return out}
function cell(x,y,value,style=0){
  if(value===''||value===null||value===undefined)return '';
  const ref=column(x)+y;
  if(typeof value==='number'&&Number.isFinite(value)) return `<c r="${ref}"${style?` s="${style}"`:''}><v>${value}</v></c>`;
  return `<c r="${ref}" t="inlineStr"${style?` s="${style}"`:''}><is><t xml:space="preserve">${esc(value).slice(0,32760)}</t></is></c>`;
}
function sheetXml(name,rows){
  const isHeader=name!=='Dashboard';
  const cols=Math.max(...rows.map(r=>r.length));
  const widths=Array.from({length:cols},(_,i)=>{
    if(i===0)return 26;
    if(name==='Journeys'&&[2,3,14,16].includes(i))return 33;
    if(name==='ReviewQueue'&&i===3)return 85;
    if(name==='ATO_Rates_Sources'&&i===3)return 78;
    return Math.min(44, i>7?24:26);
  });
  const lines=rows.map((row,idx)=>`<row r="${idx+1}"${idx===0?' ht="30" customHeight="1"':''}>${row.map((value,c)=>cell(c+1,idx+1,value,idx===0?1:((typeof value==='number' && !Number.isInteger(value))?2:0))).join('')}</row>`).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>`+
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0">`+
    (isHeader?'<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>':'')+
    `</sheetView></sheetViews><sheetFormatPr defaultRowHeight="17"/><cols>${widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols>`+
    `<sheetData>${lines}</sheetData></worksheet>`;
}
// Small, standards-compliant ZIP writer. CRC32 and DEFLATE only, no external dependency.
const CRC=Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0});
function crc32(buf){let c=0xffffffff;for(const b of buf)c=CRC[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0}
function zip(files){
  const local=[],central=[];let offset=0;const stamp=0;
  for(const [name,xml] of files){
    const data=Buffer.from(xml,'utf8'),compressed=zlib.deflateRawSync(data),n=Buffer.from(name,'utf8'),crc=crc32(data);
    const h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt16LE(8,6);h.writeUInt16LE(8,8);h.writeUInt32LE(stamp,10);h.writeUInt32LE(crc,14);h.writeUInt32LE(compressed.length,18);h.writeUInt32LE(data.length,22);h.writeUInt16LE(n.length,26);
    local.push(h,n,compressed);
    const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(8,8);c.writeUInt16LE(8,10);c.writeUInt32LE(stamp,12);c.writeUInt32LE(crc,16);c.writeUInt32LE(compressed.length,20);c.writeUInt32LE(data.length,24);c.writeUInt16LE(n.length,28);c.writeUInt32LE(offset,42);
    central.push(c,n);offset+=h.length+n.length+compressed.length;
  }
  const body=Buffer.concat(local),directory=Buffer.concat(central),e=Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(files.length,8);e.writeUInt16LE(files.length,10);e.writeUInt32LE(directory.length,12);e.writeUInt32LE(body.length,16);
  return Buffer.concat([body,directory,e]);
}
const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const workbook=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="${ns}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${tabRows.map(([name],i)=>`<sheet name="${esc(name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets><calcPr fullCalcOnLoad="1"/></workbook>`;
const types=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${tabRows.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`;
const rel=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
const xlrels=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${tabRows.map((_,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${tabRows.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
const styles=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="${ns}"><numFmts count="1"><numFmt numFmtId="165" formatCode="&quot;$&quot;#,##0.00"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Aptos"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Aptos"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF123D32"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="1" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="2" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
const files=[['[Content_Types].xml',types],['_rels/.rels',rel],['xl/workbook.xml',workbook],['xl/_rels/workbook.xml.rels',xlrels],['xl/styles.xml',styles],...tabRows.map(([n,rows],i)=>[`xl/worksheets/sheet${i+1}.xml`,sheetXml(n,rows)])];
fs.mkdirSync(path.dirname(path.resolve(output)),{recursive:true});
fs.writeFileSync(output,zip(files));
console.log(`Wrote ${output}: ${tabRows.length} worksheets, ${chosen.length} ledger records, FY ${year}`);
