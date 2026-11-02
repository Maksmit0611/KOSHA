// Pure deterministic per-record merge. Newest revision wins; remote wins ties.
(function(g,f){const api=f();if(typeof module==='object'&&module.exports)module.exports=api;g.KoshaSyncCore=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  function normalized(row){
    if(!row||typeof row!=='object'||typeof row.record_id!=='string'||!row.record_id||row.record_id.length>100)throw Error('Invalid record id');
    const revision=Number(row.revision||0);
    if(!Number.isSafeInteger(revision)||revision<0)throw Error('Invalid revision');
    return {record_id:row.record_id,record:row.record&&typeof row.record==='object'?row.record:{},revision,is_deleted:!!row.is_deleted};
  }
  function merge(local,remote){
    if(!Array.isArray(local)||!Array.isArray(remote)||local.length>10000||remote.length>10000)throw Error('Too many records');
    const combined=new Map(remote.map(raw=>{const row=normalized(raw);return [row.record_id,row]}));
    const upload=[];
    for(const raw of local){const row=normalized(raw);const prior=combined.get(row.record_id);
      if(!prior||row.revision>prior.revision){combined.set(row.record_id,row);upload.push(row);}
    }
    return {merged:[...combined.values()],upload};
  }
  return Object.freeze({merge});
});
