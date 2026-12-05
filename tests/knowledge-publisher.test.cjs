const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Publisher = require('../scripts/publish-knowledge.cjs');

function note(overrides = {}) {
  const source = overrides.source || 'https://www.ato.gov.au/example';
  const summary = overrides.summary || 'A reviewed rule summary.';
  return `---\nkosha_publish: true\nrule_id: test-rule\ntitle: Test rule\nsource_url: ${source}\neffective_from: 2026-07-01\ntax_years: [2026-27]\naudience: [tfn]\ntags: [test]\nreviewed_by: Reviewer\nreviewed_at: 2026-12-05\nsuperseded: false\n---\n\n## Rule summary\n\n${summary}\n\n## Facts required\n`;
}

test('publisher includes approved notes and creates a deterministic hash', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kosha-brain-'));
  fs.writeFileSync(path.join(dir, 'approved.md'), note());
  fs.writeFileSync(path.join(dir, 'draft.md'), note().replace('kosha_publish: true', 'kosha_publish: false'));
  const first = Publisher.buildIndex(dir);
  const second = Publisher.buildIndex(dir);
  assert.equal(first.notes.length, 1);
  assert.equal(first.notes[0].id, 'test-rule');
  assert.equal(first.contentHash, second.contentHash);
  const generated = Publisher.render(first);
  const output = path.join(dir, 'index.cjs');
  fs.writeFileSync(output, generated);
  const published = require(output);
  assert.equal(Object.isFrozen(published.notes[0].tags), true);
});

test('publisher rejects private identifiers and unsupported sources', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kosha-brain-'));
  fs.writeFileSync(path.join(dir, 'private.md'), note({summary:`Customer TFN ${['123','456','789'].join(' ')}.`}));
  assert.throws(() => Publisher.buildIndex(dir), /possible TFN/);
  fs.writeFileSync(path.join(dir, 'private.md'), note({source:'https://example.com/tax'}));
  assert.throws(() => Publisher.buildIndex(dir), /approved government domain/);
});
