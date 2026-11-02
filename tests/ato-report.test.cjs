const test = require('node:test');
const assert = require('node:assert/strict');
const Report = require('../ato-report.js');
const Tax = require('../tax-rules.js');
test('review packet includes FY sources, never claims to be lodged', () => {
  const packet = Report.build([{id:'x',kind:'trip',date:'',provisionalTaxYear:'2026-27',from:'HOME',to:'AIRPORT',km:11,reviewed:false,distanceStatus:'estimate'}], '2026-27');
  assert.equal(packet.records.length,1);
  assert.equal(packet.summary.totalDistanceKm,11);
  assert.equal(packet.summary.carDeduction,0);
  assert.equal(packet.summary.referenceValue,10.01);
  assert.match(packet.warnings.join(' '),/NOT A LODGED TAX RETURN/);
  assert.match(packet.records[0].reasons.join(' '),/provisional/);
});
test('review packet scopes tax year and blocks unsupported ones', () => {
  const rows=[{id:'a',kind:'income',date:'2026-06-30',amount:1200,withheld:180},{id:'b',kind:'income',date:'2026-07-01',amount:900,withheld:90}];
  assert.equal(Report.build(rows,'2025-26').summary.income,1200);
  assert.equal(Report.build(rows,'2026-27').summary.income,900);
  assert.throws(()=>Report.build(rows,'2027-28'));
});
test('2025-26 fixed WFH rate requires confirmed hours and date', () => {
  const hours=[{id:'w',kind:'wfh',date:'2025-08-10',hours:8,method:'fixed',reviewed:true}];
  assert.equal(Tax.calculateYear(hours,'2025-26').wfhDeduction,5.6);
  hours[0].reviewed=false;
  assert.equal(Tax.calculateYear(hours,'2025-26').wfhDeduction,0);
});
test('2026-27 fixed WFH rate is not assumed without published rate', () => {
  const x={kind:'wfh',date:'2026-08-10',hours:8,method:'fixed',reviewed:true};
  assert.equal(Tax.calculateYear([x],'2026-27').wfhDeduction,0);
});
test('WFH running costs are not double counted under fixed rate',()=>{
  const rows=[{kind:'wfh',date:'2026-03-15',hours:10,method:'fixed',reviewed:true},{kind:'expense',date:'2026-03-15',category:'phone-internet',amount:80,workPct:100,reviewed:true}];
  const sum=Tax.calculateYear(rows,'2025-26');assert.equal(sum.wfhDeduction,7);assert.equal(sum.otherDeduction,0);assert.equal(sum.deductions,7);
});
test('custom workplace address types support potential work journey',()=>{
  const r=Tax.eligibleTrip({from:'A, Melbourne',to:'B, Melbourne',fromType:'work',toType:'work',direct:true});
  assert.equal(r.status,'potential');
});
