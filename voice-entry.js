/* Browser speech becomes an editable draft; it never saves or marks tax eligibility. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.KoshaVoiceEntry = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const categoryRules = [
    ['rideshare-taxi',/\b(uber|taxi|rideshare|ride share|didi)\b/i],
    ['public-transport',/\b(train|tram|bus|public transport|myki)\b/i],
    ['car-servicing',/\b(service|servicing)\b/i],
    ['car-repair',/\b(repair|mechanic)\b/i],
    ['fuel',/\b(fuel|petrol|diesel)\b/i],
    ['parking-tolls',/\b(parking|toll|citylink|eastlink)\b/i],
    ['ppe',/\b(ppe|protective equipment|safety gear)\b/i],
    ['tools',/\b(tool|equipment)\b/i],
    ['phone-internet',/\b(phone|internet|mobile)\b/i]
  ];

  function parse(text) {
    const transcript = String(text || '').trim().slice(0, 1000);
    const lower = transcript.toLowerCase();
    let kind = 'expense';
    if (/\b(income|earned|received|wage|salary|paid me)\b/.test(lower)) kind = 'income';
    if (/\b(trip|journey|drove|travelled|traveled)\b/.test(lower)) kind = 'trip';
    if (/\b(work(?:ed)? from home|wfh)\b/.test(lower)) kind = 'wfh';
    const moneyMatch = transcript.match(/(?:\$|dollars?\s*)\s*(\d+(?:\.\d{1,2})?)|\b(\d+(?:\.\d{1,2})?)\s*dollars?\b/i);
    const kmMatch = transcript.match(/\b(\d+(?:\.\d+)?)\s*(?:km|kilomet(?:re|er)s?)\b/i);
    const hoursMatch = transcript.match(/\b(\d+(?:\.\d+)?)\s*(?:hours?|hrs?)\b/i);
    const category = (categoryRules.find(([,pattern]) => pattern.test(transcript)) || ['other'])[0];
    return {
      transcript,
      kind,
      category,
      amount: moneyMatch ? Number(moneyMatch[1] || moneyMatch[2]) : null,
      km: kmMatch ? Number(kmMatch[1]) : null,
      hours: hoursMatch ? Number(hoursMatch[1]) : null,
      requiresReview:true
    };
  }

  return Object.freeze({parse});
});
