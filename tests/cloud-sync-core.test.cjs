const test=require('node:test');const assert=require('node:assert/strict');
const {merge}=require('../cloud-sync-core.js');
const row=(id,revision,deleted=false)=>({record_id:id,revision,is_deleted:deleted,record:{id,kind:'expense'}});
test('Uploads local new record',()=>{const r=merge([row('a',2)],[]);assert.equal(r.upload.length,1);assert.equal(r.merged.length,1)});
test('Cloud wins older local record',()=>{const r=merge([row('a',1)],[row('a',5)]);assert.equal(r.upload.length,0);assert.equal(r.merged[0].revision,5)});
test('Newer local changes are synced',()=>{const r=merge([row('a',6)],[row('a',5)]);assert.equal(r.upload.length,1);assert.equal(r.merged[0].revision,6)});
test('Remote wins same revision ties',()=>{const r=merge([row('a',5,false)],[row('a',5,true)]);assert.equal(r.merged[0].is_deleted,true)});
test('Deletion tombstone survives sync',()=>{const r=merge([row('a',9,true)],[row('a',5)]);assert.equal(r.upload.length,1);assert.equal(r.merged[0].is_deleted,true)});
test('Reject bad revision or IDs',()=>{assert.throws(()=>merge([{...row('a',1),revision:-1}],[]));assert.throws(()=>merge([{...row('a',1),record_id:''}],[]))});
