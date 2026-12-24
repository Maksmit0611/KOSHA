const {test,expect}=require('@playwright/test');

const names=['KOSHA_E2E_SUPABASE_URL','KOSHA_E2E_SUPABASE_PUBLISHABLE_KEY','KOSHA_E2E_USER_A_EMAIL','KOSHA_E2E_USER_A_PASSWORD','KOSHA_E2E_USER_B_EMAIL','KOSHA_E2E_USER_B_PASSWORD'];
const env=Object.fromEntries(names.map(name=>[name,process.env[name]||'']));
const supplied=names.filter(name=>env[name]).length;
if(supplied>0&&supplied<names.length)throw Error(`Cloud E2E configuration is incomplete; provide all of: ${names.join(', ')}`);
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2nL0AAAAASUVORK5CYII=','base64');

async function configuredPage(browser,email,password){
  const context=await browser.newContext(),page=await context.newPage();
  await page.route('**/cloud-config.js',route=>route.fulfill({contentType:'application/javascript',body:`window.KOSHA_CLOUD_CONFIG=${JSON.stringify({url:env.KOSHA_E2E_SUPABASE_URL,publishableKey:env.KOSHA_E2E_SUPABASE_PUBLISHABLE_KEY})};`}));
  await page.goto('/index.html');
  await page.locator('#cloud-email').fill(email);await page.locator('#cloud-password').fill(password);await page.locator('#cloud-login').click();
  await expect(page.locator('#cloud-status')).toContainText('Cloud saved',{timeout:20000});
  return {context,page};
}

async function direct(page,email,password,operation){
  return page.evaluate(async({url,key,email,password,operation})=>{
    const client=window.supabase.createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data,error}=await client.auth.signInWithPassword({email,password});if(error)throw Error(error.message);
    return operation==='inspect'?{userId:data.user.id,records:(await client.from('kosha_records').select('record_id,record')).data||[],receipts:(await client.from('kosha_receipts').select('*')).data||[]}:null;
  },{url:env.KOSHA_E2E_SUPABASE_URL,key:env.KOSHA_E2E_SUPABASE_PUBLISHABLE_KEY,email,password,operation});
}

test('two users are isolated and user A can upload one private synthetic receipt',async({browser})=>{
  test.skip(supplied===0,'Dedicated synthetic Supabase test credentials are not configured.');
  const evidence=`kosha-cloud-e2e-${Date.now()}`;
  const a=await configuredPage(browser,env.KOSHA_E2E_USER_A_EMAIL,env.KOSHA_E2E_USER_A_PASSWORD);
  let recordId=null,objectPath=null;
  try{
    await a.page.locator('#addEntry').click();await a.page.locator('[data-kind="expense"]').click();
    await a.page.locator('#entryDate').fill('2026-08-11');await a.page.locator('#expenseCategory').selectOption('ppe');await a.page.locator('#expenseAmount').fill('21.25');
    await a.page.locator('[name="descriptionExpense"]').fill('Synthetic isolation receipt');await a.page.locator('[name="evidence"]').fill(evidence);
    await a.page.locator('#receiptFile').setInputFiles({name:'synthetic.png',mimeType:'image/png',buffer:png});
    await a.page.locator('#entryForm button[type="submit"]').click();
    await expect(a.page.locator('#toast')).toContainText('Receipt uploaded to private storage',{timeout:20000});
    const aRows=await direct(a.page,env.KOSHA_E2E_USER_A_EMAIL,env.KOSHA_E2E_USER_A_PASSWORD,'inspect');
    const record=aRows.records.find(row=>row.record?.evidence===evidence);expect(record).toBeTruthy();recordId=record.record_id;
    const receipt=aRows.receipts.find(row=>row.record_id===recordId);expect(receipt).toBeTruthy();objectPath=receipt.object_path;

    const b=await configuredPage(browser,env.KOSHA_E2E_USER_B_EMAIL,env.KOSHA_E2E_USER_B_PASSWORD);
    try{
      const bRows=await direct(b.page,env.KOSHA_E2E_USER_B_EMAIL,env.KOSHA_E2E_USER_B_PASSWORD,'inspect');
      expect(bRows.records.some(row=>row.record?.evidence===evidence)).toBe(false);
      expect(bRows.receipts.some(row=>row.object_path===objectPath)).toBe(false);
      const spoof=await b.page.evaluate(async({url,key,email,password,userId})=>{
        const client=window.supabase.createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});await client.auth.signInWithPassword({email,password});
        const {error}=await client.from('kosha_records').insert({user_id:userId,record_id:`spoof-${Date.now()}`,record:{},revision:1,is_deleted:false});return error?.code||null;
      },{url:env.KOSHA_E2E_SUPABASE_URL,key:env.KOSHA_E2E_SUPABASE_PUBLISHABLE_KEY,email:env.KOSHA_E2E_USER_B_EMAIL,password:env.KOSHA_E2E_USER_B_PASSWORD,userId:aRows.userId});
      expect(spoof).toBeTruthy();
    }finally{await b.context.close();}
  }finally{
    if(recordId)await a.page.evaluate(async({url,key,email,password,recordId,objectPath})=>{
      const client=window.supabase.createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});await client.auth.signInWithPassword({email,password});
      if(objectPath)await client.storage.from('kosha-receipts').remove([objectPath]);await client.from('kosha_receipts').delete().eq('record_id',recordId);await client.from('kosha_records').delete().eq('record_id',recordId);
    },{url:env.KOSHA_E2E_SUPABASE_URL,key:env.KOSHA_E2E_SUPABASE_PUBLISHABLE_KEY,email:env.KOSHA_E2E_USER_A_EMAIL,password:env.KOSHA_E2E_USER_A_PASSWORD,recordId,objectPath});
    await a.context.close();
  }
});
