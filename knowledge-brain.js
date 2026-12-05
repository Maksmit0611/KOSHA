/* Free deterministic retrieval over the reviewed Obsidian-published index. */
(function (root, factory) {
  let index = root.KOSHA_KNOWLEDGE_INDEX;
  if (!index && typeof module === 'object' && module.exports) index = require('./knowledge-index.js');
  const api = factory(index);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.KoshaKnowledgeBrain = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (index) {
  'use strict';

  const NOTES = Object.freeze((Array.isArray(index?.notes) ? index.notes : []).map(note => Object.freeze({...note})));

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

  return Object.freeze({INDEX:index,NOTES,search,ask});
});
