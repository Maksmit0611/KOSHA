/* KOSHA TFN/ABN workspace and editable role model. No tax identifiers are stored. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.KoshaWorkspace = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const MODES = Object.freeze(['tfn', 'abn']);
  // Generic placeholders: real employer names belong in the user's saved roles, never in source.
  // IDs stay fixed because existing records and TaxRules.WORKPLACES refer to them.
  const DEFAULT_ROLES = Object.freeze([
    Object.freeze({id:'AIRPORT',name:'Employer A',title:'Casual role',taxMode:'tfn'}),
    Object.freeze({id:'VU',name:'Employer B',title:'Part-time role',taxMode:'tfn'}),
    Object.freeze({id:'ENGINEERING',name:'Employer C',title:'Site role',taxMode:'tfn'})
  ]);

  const clean = (value, max) => String(value || '').trim().slice(0, max);
  const validMode = mode => MODES.includes(mode) ? mode : 'tfn';

  function normalize(input) {
    const raw = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
    const source = Array.isArray(raw.roles) ? raw.roles : DEFAULT_ROLES;
    const seen = new Set();
    const roles = [];
    for (const item of source.slice(0, 100)) {
      if (!item || typeof item !== 'object') continue;
      const id = clean(item.id, 70);
      const name = clean(item.name, 120);
      if (!id || !name || seen.has(id) || !/^[A-Za-z0-9_-]+$/.test(id)) continue;
      seen.add(id);
      roles.push({id,name,title:clean(item.title,120),taxMode:validMode(item.taxMode)});
    }
    return {version:1,mode:validMode(raw.mode),roles};
  }

  function upsert(config, draft) {
    const next = normalize(config);
    const id = clean(draft && draft.id, 70);
    const name = clean(draft && draft.name, 120);
    if (!id || !/^[A-Za-z0-9_-]+$/.test(id)) throw new Error('Role ID must use letters, numbers, hyphens or underscores.');
    if (!name) throw new Error('Role name is required.');
    const role = {id,name,title:clean(draft.title,120),taxMode:validMode(draft.taxMode)};
    const index = next.roles.findIndex(x => x.id === id);
    if (index === -1) next.roles.push(role); else next.roles[index] = role;
    return next;
  }

  function remove(config, id, records) {
    const next = normalize(config);
    const roleId = clean(id, 70);
    if ((Array.isArray(records) ? records : []).some(x => x && [x.employer,x.from,x.to].includes(roleId))) {
      throw new Error('This role is used by financial records. Edit it instead of deleting it.');
    }
    next.roles = next.roles.filter(x => x.id !== roleId);
    return next;
  }

  function nameFor(config, id) {
    const role = normalize(config).roles.find(x => x.id === id);
    return role ? role.name : clean(id, 120);
  }

  return Object.freeze({MODES,DEFAULT_ROLES,normalize,upsert,remove,nameFor});
});
