/* Private Supabase receipt upload. Files never enter localStorage or the public ledger. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.KoshaReceiptStorage=api;})(typeof globalThis!=='undefined'?globalThis:this,function(root){
  'use strict';
  const BUCKET='kosha-receipts',TABLE='kosha_receipts',MAX_BYTES=5*1024*1024,MAX_EDGE=4096;
  const EXTENSIONS=Object.freeze({'image/jpeg':'jpg','image/png':'png'});
  function validate(file){
    if(!file||typeof file.arrayBuffer!=='function')throw Error('Choose a receipt file.');
    if(!EXTENSIONS[file.type])throw Error('Receipt must be a JPEG or PNG image.');
    if(!Number.isSafeInteger(file.size)||file.size<1||file.size>MAX_BYTES)throw Error('Receipt must be between 1 byte and 5 MB.');
    return {contentType:file.type,sizeBytes:file.size,extension:EXTENSIONS[file.type]};
  }
  async function sha256(file){
    const digest=await root.crypto.subtle.digest('SHA-256',await file.arrayBuffer());
    return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('');
  }
  async function prepareImage(file){
    const info=validate(file);
    if(!root.createImageBitmap||!root.document?.createElement)throw Error('This browser cannot safely process receipt images.');
    const bitmap=await root.createImageBitmap(file);
    try{
      const scale=Math.min(1,MAX_EDGE/bitmap.width,MAX_EDGE/bitmap.height);
      const canvas=root.document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      const context=canvas.getContext('2d');if(!context)throw Error('Receipt image processing failed.');
      context.drawImage(bitmap,0,0,canvas.width,canvas.height);
      const clean=await new Promise(resolve=>canvas.toBlob(resolve,info.contentType,0.9));
      if(!clean)throw Error('Receipt image processing failed.');
      return Object.freeze({blob:clean,extension:info.extension});
    }finally{bitmap.close?.();}
  }
  async function upload(client,recordId,file){
    validate(file);
    if(!client?.storage?.from||!client?.from)throw Error('Secure receipt storage is unavailable.');
    if(typeof recordId!=='string'||recordId.length<1||recordId.length>100)throw Error('Receipt record is invalid.');
    const prepared=await prepareImage(file),info=validate(prepared.blob);
    const receiptId=root.crypto.randomUUID();
    const hash=await sha256(prepared.blob);
    const metadata={receipt_id:receiptId,record_id:recordId,file_extension:prepared.extension,mime_type:info.contentType,byte_size:info.sizeBytes,sha256:hash};
    const query=client.from(TABLE).insert(metadata).select('receipt_id,user_id,record_id,object_path,mime_type,byte_size,sha256').single();
    const {data:row,error:rowError}=await query;
    if(rowError||!row)throw Error(rowError?.message||'Receipt metadata could not be saved.');
    const bucket=client.storage.from(BUCKET);
    const {error:storageError}=await bucket.upload(row.object_path,prepared.blob,{contentType:info.contentType,upsert:false,cacheControl:'300'});
    if(storageError){await client.from(TABLE).delete().eq('receipt_id',row.receipt_id);throw Error(storageError.message||'Receipt upload failed.');}
    return Object.freeze({...row});
  }
  return Object.freeze({BUCKET,TABLE,MAX_BYTES,MAX_EDGE,validate,prepareImage,upload});
});
