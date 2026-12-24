/* Public web app connector: Supabase publishable key + authenticated RLS. No service keys. */
(() => {
  'use strict';
  const el=document.getElementById('kosha-cloud-panel');
  const cfg=window.KOSHA_CLOUD_CONFIG||{};
  const enabled=typeof cfg.url==='string'&&/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(cfg.url)
    && /^sb_publishable_/.test(cfg.publishableKey||'');
  const sdk=window.supabase;
  const bridge=window.KoshaSyncBridge;
  const core=window.KoshaSyncCore;
  const receipts=window.KoshaReceiptStorage;
  let client=null,user=null,busy=false,dirty=false,lastUserId=null,syncTimer=null;
  const esc=s=>String(s||'').replace(/[&<>'"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  function alertMessage(m){const x=document.getElementById('cloud-status');if(x)x.textContent=String(m||'').slice(0,280);}
  function loginUI(message='Sign up or log in to access private records.'){
    document.documentElement.classList.add('kosha-cloud-locked');
    const configured=enabled&&!!sdk?.createClient&&!!bridge&&!!core;
    el.innerHTML=`<section class="kosha-login-card"><h2>KOSHA Cloud</h2><p>Private finances, stored in your own free Supabase project. This is a prototype, not a verified tax lodgment service.</p>
      <label>Email<input id="cloud-email" autocomplete="email" type="email" required/></label>
      <label>Password<input id="cloud-password" autocomplete="current-password" type="password" minlength="10" required /></label>
      <div class="kosha-login-actions"><button id="cloud-login" ${!configured?'disabled':''}>Log in</button><button class="secondary" id="cloud-signup" ${!configured?'disabled':''}>Create account</button>${!configured?'<button class="secondary" id="cloud-local">Use local-only demo</button>':''}</div>
      <p id="cloud-status" class="kosha-message" role="status">${esc(configured?message:'Cloud connection not configured. Follow SETUP.md; no data has been uploaded.')}</p>
      <p>Do not enter TFNs, bank passwords, identity documents or highly sensitive financial records in this test build.</p></section>`;
    const local=document.getElementById('cloud-local');if(local)local.onclick=()=>{
      document.documentElement.classList.remove('kosha-cloud-locked');
      el.innerHTML='<aside class="kosha-cloud-toolbar"><strong>LOCAL DEMO · no sync · avoid sensitive data</strong></aside>';
    };
    const email=()=>document.getElementById('cloud-email').value.trim();
    const pass=()=>document.getElementById('cloud-password').value;
    document.getElementById('cloud-login').onclick=async()=>{try{
      alertMessage('Signing in…');const {error}=await client.auth.signInWithPassword({email:email(),password:pass()});
      if(error)throw error;
    }catch(e){alertMessage(e.message||'Sign-in failed');}};
    document.getElementById('cloud-signup').onclick=async()=>{try{
      if(pass().length<10)throw Error('Use at least 10 characters for your password.');
      alertMessage('Creating account…');const {data,error}=await client.auth.signUp({email:email(),password:pass(),options:{emailRedirectTo:location.origin+location.pathname}});
      if(error)throw error;
      alertMessage(data.session?'Account created. Loading…':'Check your email to confirm the account, then log in.');
    }catch(e){alertMessage(e.message||'Signup failed');}};
  }
  function toolbar(){
    el.innerHTML='<aside class="kosha-cloud-toolbar"><span id="cloud-status">Connected · synchronising…</span><button id="cloud-sync-now">Sync now</button><button class="secondary" id="cloud-logout">Sign out</button></aside>';
    document.documentElement.classList.remove('kosha-cloud-locked');
    document.getElementById('cloud-sync-now').onclick=()=>doSync();
    document.getElementById('cloud-logout').onclick=async()=>{if(confirm('Sign out and clear this browser’s financial cache?')){
      if(!await doSync()){alertMessage('Sign-out stopped because sync failed. Export a backup, then try again.');return;}
      bridge.clearAccount();const {error}=await client.auth.signOut();if(error)alertMessage(error.message);
    }};
  }
  function localRows(){
    return [...bridge.getRecords().map(x=>({record_id:String(x.id),record:x,revision:Number(x.revision||0),is_deleted:false})),
      ...bridge.getDeletions().map(x=>({record_id:x.id,record:{},revision:Number(x.revision||0),is_deleted:true}))];
  }
  function acceptMerged(rows){
    const records=rows.filter(x=>!x.is_deleted).map(x=>({...x.record,id:x.record_id,revision:x.revision}));
    const deletions=rows.filter(x=>x.is_deleted).map(x=>({id:x.record_id,revision:x.revision}));
    bridge.setSnapshot(records,deletions);
  }
  async function doSync(){
    if(!user)return false;
    if(busy){dirty=true;return false;}
    busy=true;
    let succeeded=true;
    try{
      do{
        dirty=false;alertMessage('Synchronising securely…');
        const {data,error}=await client.from('kosha_records').select('record_id,record,revision,is_deleted').eq('user_id',user.id).limit(10000);
        if(error)throw error;
        if(data.length===10000)throw Error('Cloud record limit reached: use paginated sync before adding more records.');
        const {merged,upload}=core.merge(localRows(),data);
        if(upload.length){
          for(let i=0;i<upload.length;i+=200){
            const rows=upload.slice(i,i+200).map(x=>({...x,user_id:user.id}));
            // Backend refuses records that belong to any other user (RLS).
            const {error:uploadError}=await client.from('kosha_records').upsert(rows,{onConflict:'user_id,record_id'});
            if(uploadError)throw uploadError;
          }
        }
        acceptMerged(merged);
        alertMessage(`Cloud saved · ${merged.filter(x=>!x.is_deleted).length} records`);
      }while(dirty);
    }catch(e){succeeded=false;alertMessage(`Sync failed: ${String(e.message||e).slice(0,180)} · export backup; keep device data.`)}
    finally{busy=false;}
    return succeeded;
  }
  async function uploadReceipt(recordId,file){
    if(!user||!client)throw Error('Sign in to KOSHA Cloud before uploading a receipt.');
    if(!receipts)throw Error('Receipt storage module is unavailable.');
    receipts.validate(file);
    if(!await doSync())throw Error('Ledger sync failed; receipt was not uploaded.');
    const {data,error}=await client.from('kosha_records').select('record_id').eq('user_id',user.id).eq('record_id',recordId).maybeSingle();
    if(error)throw error;
    if(!data)throw Error('The ledger record has not synced yet. Retry the receipt from Edit.');
    return receipts.upload(client,recordId,file);
  }
  async function sessionChanged(session,event){
    const next=session?.user?.id||null;
    if(!next){
      if(lastUserId)bridge.clearAccount();
      user=null;lastUserId=null;loginUI();return;
    }
    if(lastUserId===next)return;
    lastUserId=next;user=session.user;
    if(bridge.setAccount(next)===false){user=null;lastUserId=null;await client.auth.signOut();loginUI('Cloud sign-in cancelled. Local records were kept on this device.');return;}
    toolbar();await doSync();
  }
  function init(){
    loginUI();
    if(!enabled||!sdk?.createClient||!bridge||!core)return;
    client=sdk.createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
    client.auth.onAuthStateChange((_event,session)=>{Promise.resolve().then(()=>sessionChanged(session,_event));});
    client.auth.getSession().then(({data,error})=>{if(error)alertMessage(error.message);else sessionChanged(data.session,'BOOT');}).catch(e=>alertMessage(e.message));
    window.addEventListener('kosha:changed',()=>{
      if(!user)return;
      clearTimeout(syncTimer);syncTimer=setTimeout(doSync,700);
    });
    window.addEventListener('online',()=>{if(user)doSync();});
    window.addEventListener('pagehide',()=>{clearTimeout(syncTimer);});
  }
  window.KoshaReceiptCloud=Object.freeze({isReady:()=>!!(user&&client&&receipts),upload:uploadReceipt});
  init();
})();
