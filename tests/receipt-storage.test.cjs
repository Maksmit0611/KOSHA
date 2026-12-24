const {test}=require('node:test');
const assert=require('node:assert/strict');
const Receipts=require('../receipt-storage.js');

function file(type='image/png',size=4){return new Blob([new Uint8Array(size)],{type});}
function installImageStub(){
  globalThis.createImageBitmap=async()=>({width:2,height:2,close(){}});
  globalThis.document={createElement:()=>({getContext:()=>({drawImage(){}}),toBlob:callback=>callback(file())})};
}
function client(storageError=null){
  const calls={uploads:[],inserts:[],deletes:[]};
  const api={
    storage:{from:()=>({upload:async(path,_file,options)=>{calls.uploads.push({path,options});return {error:storageError};}})},
    from:()=>({
      insert:row=>{calls.inserts.push(row);return {select:()=>({single:async()=>({data:{...row,user_id:'11111111-1111-4111-8111-111111111111',object_path:`11111111-1111-4111-8111-111111111111/${row.receipt_id}.${row.file_extension}`},error:null})})};},
      delete:()=>({eq:async(_field,id)=>{calls.deletes.push(id);return {error:null};}})
    })
  };
  return {api,calls};
}

test('receipt validation accepts only JPEG or PNG up to 5 MB',()=>{
  assert.equal(Receipts.validate(file()).extension,'png');
  assert.throws(()=>Receipts.validate(file('application/pdf')),/JPEG or PNG/);
  assert.throws(()=>Receipts.validate(file('image/png',Receipts.MAX_BYTES+1)),/5 MB/);
});

test('receipt upload strips image metadata and stores metadata before an owner-path object',async()=>{
  installImageStub();const {api,calls}=client();
  const row=await Receipts.upload(api,'expense-1',file());
  assert.match(row.object_path,/^11111111-1111-4111-8111-111111111111\/[0-9a-f-]+\.png$/);
  assert.match(row.sha256,/^[0-9a-f]{64}$/);
  assert.equal(calls.inserts[0].record_id,'expense-1');
  assert.equal(calls.uploads[0].path,row.object_path);
  assert.equal(calls.uploads[0].options.upsert,false);
});

test('failed object upload removes its metadata row',async()=>{
  installImageStub();const {api,calls}=client({message:'object rejected'});
  await assert.rejects(()=>Receipts.upload(api,'expense-1',file()),/object rejected/);
  assert.equal(calls.deletes.length,1);
});
