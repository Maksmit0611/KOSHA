const { test } = require('node:test');
const assert = require('node:assert/strict');
const Brain = require('../knowledge-brain.js');

test('brain loads the reviewed generated index', () => {
  assert.equal(Brain.INDEX.notes.length, 7);
  assert.match(Brain.INDEX.contentHash, /^sha256-[a-f0-9]{64}$/);
});

test('ABN GST question retrieves official-source note', () => {
  const result = Brain.ask('Do I need GST for my ABN business?', 'abn');
  assert.equal(result.matches[0].id, 'gst-registration');
  assert.match(result.matches[0].source, /^https:\/\/(www\.)?ato\.gov\.au\//);
  assert.equal(result.needsProfessionalReview, true);
});

test('chat does not invent an answer when no curated note matches', () => {
  assert.deepEqual(Brain.ask('quantum banana', 'tfn').matches, []);
});
