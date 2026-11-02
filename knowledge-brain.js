/* Free deterministic retrieval over curated official-source notes. No generated tax advice. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.KoshaKnowledgeBrain = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const NOTES = Object.freeze([
    {id:'employee-expenses',modes:['tfn'],title:'Employee work expenses',tags:['expense','deduction','receipt','work','employee'],summary:'A work expense needs a close connection to earning employment income, must not be reimbursed, and needs supporting records. Private and capital costs have separate treatment.',source:'https://www.ato.gov.au/individuals-and-families/income-deductions-offsets-and-records/deductions-you-can-claim'},
    {id:'business-expenses',modes:['abn'],title:'Business expenses',tags:['business','expense','deduction','sole','trader','abn'],summary:'A business expense must be directly related to earning business income. Mixed private use must be apportioned and records must support the business portion.',source:'https://www.ato.gov.au/businesses-and-organisations/income-deductions-and-concessions/business-deductions'},
    {id:'gst-registration',modes:['abn'],title:'GST registration',tags:['gst','bas','turnover','75000','business','abn','rideshare'],summary:'GST registration depends on GST turnover and activity. The general threshold is $75,000; taxi and ride-sourcing activities have special compulsory registration rules. Confirm current facts before acting.',source:'https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/registering-for-gst'},
    {id:'employee-contractor',modes:['tfn','abn'],title:'Employee or contractor',tags:['employee','contractor','abn','tfn','super','classification'],summary:'Having an ABN does not by itself make someone a contractor. Classification depends on the legal rights and obligations in the working relationship.',source:'https://www.ato.gov.au/businesses-and-organisations/hiring-and-paying-your-workers/employee-or-contractor'},
    {id:'work-travel',modes:['tfn','abn'],title:'Work travel and ordinary commuting',tags:['travel','car','uber','taxi','trip','commute','transport'],summary:'Ordinary travel between home and a regular workplace is generally private. Work travel, including taxi or rideshare, needs a direct income-earning connection, records, and no employer reimbursement.',source:'https://www.ato.gov.au/law/view/document?DocID=TXR/TR20211/NAT/ATO/00001'},
    {id:'car-methods',modes:['tfn','abn'],title:'Car expense methods',tags:['car','logbook','cents','kilometre','fuel','service','repair'],summary:'Cents per kilometre and logbook are separate methods. Running costs are included in the cents-per-kilometre rate; the logbook method applies supported business or work-use percentages to actual costs.',source:'https://www.ato.gov.au/individuals-and-families/income-deductions-offsets-and-records/deductions-you-can-claim/work-related-deductions/cars-transport-and-travel/motor-vehicle-and-car-expenses'},
    {id:'ai-boundary',modes:['tfn','abn'],title:'AI and professional tax advice',tags:['ai','accountant','ca','tax agent','advice','privacy'],summary:'AI output should be treated as a starting point and reviewed. Client information needs confidentiality controls and consent before disclosure to a third-party AI provider.',source:'https://www.tpb.gov.au/ai-and-code-what-every-tax-practitioner-needs-know'}
  ]);

  const words = value => String(value || '').toLowerCase().match(/[a-z0-9]+/g) || [];
  function search(query, mode, limit) {
    const tokens = [...new Set(words(query))];
    if (!tokens.length) return [];
    const taxMode = mode === 'abn' ? 'abn' : 'tfn';
    return NOTES.filter(note => note.modes.includes(taxMode)).map(note => {
      const haystack = `${note.title} ${note.tags.join(' ')} ${note.summary}`.toLowerCase();
      const score = tokens.reduce((total,token) => total + (note.tags.includes(token) ? 3 : haystack.includes(token) ? 1 : 0), 0);
      return {note,score};
    }).filter(x => x.score > 0).sort((a,b) => b.score-a.score || a.note.title.localeCompare(b.note.title)).slice(0,Math.max(1,Math.min(5,Number(limit)||3))).map(x => x.note);
  }

  function ask(query, mode) {
    const matches = search(query,mode,3);
    return {query:String(query || '').trim(),matches,needsProfessionalReview:true};
  }

  return Object.freeze({NOTES,search,ask});
});
