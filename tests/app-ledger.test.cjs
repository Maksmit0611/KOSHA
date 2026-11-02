/* Covers the ledger paths inside the app.js IIFE by extracting load, validateImport
   and mergeSeed by name and running them with a localStorage stub. Line-number
   independent so refactors in app.js don't break the test. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function extract(src, name) {
  const re = new RegExp('function\\s+' + name + '\\s*\\([^)]*\\)\\s*\\{', 'g');
  const m = re.exec(src); if (!m) throw Error('cannot find ' + name);
  let i = m.index + m[0].length, depth = 1;
  while (depth && i < src.length) { const c = src[i++]; if (c === '{') depth++; else if (c === '}') depth--; }
  return src.slice(m.index, i);
}

function buildLedger() {
  const dir = path.join(__dirname, '..');
  const src = fs.readFileSync(path.join(dir, 'app.js'), 'utf8');
  const TAX = require(path.join(dir, 'tax-rules.js'));
  const PROFILE = require(path.join(dir, 'workspace-profile.js'));
  const store = new Map();
  const localStorage = {
    getItem: k => store.has(k) ? store.get(k) : null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k),
  };
  const KEY = 'kosha-mvp-records-v1';
  const REMOTE_DEL_KEY = KEY + '-remote-deletions';
  const validKinds = new Set(['trip', 'expense', 'income', 'wfh']);
  const body = [extract(src, 'validateImport'), extract(src, 'load'), extract(src, 'mergeSeed')].join('\n');
  const api = new Function('TAX', 'PROFILE', 'KEY', 'REMOTE_DEL_KEY', 'validKinds', 'localStorage', 'globalThis',
    body + '\nreturn {load, validateImport, mergeSeed};'
  )(TAX, PROFILE, KEY, REMOTE_DEL_KEY, validKinds, localStorage, globalThis);
  return { api, store, KEY, REMOTE_DEL_KEY };
}

test('load() salvage: one invalid record does not wipe the ledger', () => {
  const { api, store, KEY } = buildLedger();
  const good = { id: 'mine-1', kind: 'expense', date: '2026-08-11', category: 'other', amount: 50, reviewed: false, source: 'user', revision: 5 };
  const bad = { id: 'bad', kind: 'bogus', date: '2026-08-11' };
  store.set(KEY, JSON.stringify([good, bad]));
  const out = api.load();
  assert.equal(out.length, 1);
  assert.equal(out[0].id, 'mine-1');
});

test('load() returns [] for non-array payloads', () => {
  const { api, store, KEY } = buildLedger();
  store.set(KEY, JSON.stringify({ not: 'an array' }));
  assert.deepEqual(api.load(), []);
});

test('mergeSeed respects REMOTE_DEL_KEY and tombstone objects', () => {
  const { api, store, REMOTE_DEL_KEY } = buildLedger();
  // Need the demo seed to be present; stub it up.
  globalThis.KOSHA_SEED = { records: [
    { id: 'seed-1', kind: 'expense', date: '2026-08-11', category: 'other', amount: 10, source: 'kosha-master', revision: 1 },
    { id: 'seed-2', kind: 'expense', date: '2026-08-11', category: 'other', amount: 20, source: 'kosha-master', revision: 1 },
  ] };
  store.set(REMOTE_DEL_KEY, JSON.stringify([{ id: 'seed-1', revision: Date.now() }]));
  const merged = api.mergeSeed([]);
  assert.equal(merged.some(x => x.id === 'seed-1'), false, 'deleted seed record must not return');
  assert.equal(merged.some(x => x.id === 'seed-2'), true, 'non-deleted seed record must still merge');
});

test('validateImport rejects non-finite workPct and out-of-range workPct', () => {
  const { api } = buildLedger();
  assert.throws(() => api.validateImport([{ id: 'a', kind: 'expense', date: '2026-08-11', category: 'ppe', amount: 10, workPct: 'abc' }]), /workPct/);
  assert.throws(() => api.validateImport([{ id: 'b', kind: 'expense', date: '2026-08-11', category: 'ppe', amount: 10, workPct: 150 }]), /workPct/);
  // 0 and 100 are valid.
  const ok = api.validateImport([{ id: 'c', kind: 'expense', date: '2026-08-11', category: 'ppe', amount: 10, workPct: 100 }]);
  assert.equal(ok[0].workPct, 100);
});

test('validateImport accepts TFN/ABN scope and rejects unknown modes', () => {
  const { api } = buildLedger();
  const out = api.validateImport([{ id: 'abn-1', kind: 'income', taxMode: 'abn', date: '2026-08-11', amount: 500 }]);
  assert.equal(out[0].taxMode, 'abn');
  assert.throws(() => api.validateImport([{ id: 'bad-mode', kind: 'income', taxMode: 'company', date: '2026-08-11', amount: 500 }]), /taxMode/);
});
