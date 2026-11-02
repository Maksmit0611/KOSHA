const { test } = require('node:test');
const assert = require('node:assert/strict');
const Voice = require('../voice-entry.js');

test('voice parser creates an unapproved Uber expense draft', () => {
  const draft = Voice.parse('I paid $42.50 for an Uber between work sites');
  assert.equal(draft.kind, 'expense');
  assert.equal(draft.category, 'rideshare-taxi');
  assert.equal(draft.amount, 42.5);
  assert.equal(draft.requiresReview, true);
});

test('voice parser extracts trip distance and WFH hours', () => {
  assert.equal(Voice.parse('I drove 18.5 km for a work trip').km, 18.5);
  const wfh = Voice.parse('Worked from home for 6.5 hours');
  assert.equal(wfh.kind, 'wfh');
  assert.equal(wfh.hours, 6.5);
});
