const { test } = require('node:test');
const assert = require('node:assert/strict');
const Workspace = require('../workspace-profile.js');

test('workspace defaults to TFN roles without storing an identifier', () => {
  const config = Workspace.normalize();
  assert.equal(config.mode, 'tfn');
  assert.equal(config.roles.length, 3);
  assert.equal('tfn' in config, false);
  assert.equal('abn' in config, false);
});

test('role can be added and edited in the ABN workspace', () => {
  let config = Workspace.upsert(Workspace.normalize(), {id:'role-design',name:'Design Studio',title:'Consulting',taxMode:'abn'});
  assert.equal(config.roles.find(x=>x.id==='role-design').taxMode, 'abn');
  config = Workspace.upsert(config, {id:'role-design',name:'Design Practice',title:'Advisory',taxMode:'abn'});
  assert.equal(config.roles.filter(x=>x.id==='role-design').length, 1);
  assert.equal(Workspace.nameFor(config,'role-design'), 'Design Practice');
});

test('a role linked to records cannot be deleted', () => {
  const config = Workspace.normalize();
  assert.throws(() => Workspace.remove(config,'AIRPORT',[{kind:'income',employer:'AIRPORT'}]), /used by financial records/);
});
