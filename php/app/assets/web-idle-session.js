/* Browser inactivity: trusted human input or bounded active work; no heartbeat. */
(function(win){
'use strict';
if(win.KhatyarWebIdle)return;
const storage=win.localStorage, timeout=300000, importTimeout=3600000, operationTimeout=3600000, spacing=15000;
const token=()=>storage.getItem('token')||storage.getItem('access')||storage.getItem('access_token')||'';
function claims(t){try{const b=t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(win.atob(b));}catch(_){return null;}}
let lease='',last=0,lastSent=0,pending=false,dirty=false,flushTimer=null,expiryTimer=null,expired=false,activityTail=Promise.resolve();
function cancel(){win.clearTimeout(flushTimer);win.clearTimeout(expiryTimer);flushTimer=expiryTimer=null;}
function readLast(){return Number(storage.getItem('kh_idle_at_'+lease)||0);}
const importKey=id=>'kh_idle_import_'+id;
const operationPrefix=id=>'kh_idle_operation_'+id+'_';
const operationKey=(owner,id)=>operationPrefix(owner)+id;
function readImport(id=lease){try{const job=JSON.parse(storage.getItem(importKey(id))||'null');return job&&typeof job.id==='string'&&Number.isFinite(job.until)&&job.until>Date.now()&&job.until<=Date.now()+importTimeout?job:null;}catch(_){return null;}}
function operationKeys(id){const prefix=operationPrefix(id),keys=[];if(typeof storage.key!=='function')return keys;for(let i=0;i<Number(storage.length||0);i++){const key=storage.key(i);if(typeof key==='string'&&key.startsWith(prefix))keys.push(key);}return keys;}
function clearOperations(id){for(const key of operationKeys(id))storage.removeItem(key);}
function readOperations(id=lease){const now=Date.now(),prefix=operationPrefix(id),operations=[];for(const key of operationKeys(id)){const jobId=key.slice(prefix.length);try{const job=JSON.parse(storage.getItem(key)||'null');if(/^o[a-f0-9]{32}$/.test(jobId)&&Number.isFinite(job?.until)&&job.until>now&&job.until<=now+operationTimeout)operations.push({id:jobId,until:job.until});else storage.removeItem(key);}catch(_){storage.removeItem(key);}}return operations.slice(0,16);}
function remaining(){const operations=readOperations();return Math.max(timeout-(Date.now()-Math.max(last,readLast())),(readImport()?.until||0)-Date.now(),...operations.map(job=>job.until-Date.now()));}
function expire(){
  if(expired||!lease)return;
  if(remaining()>0){schedule();return;}
  const t=token(),p=claims(t);if(p?.web_idle!==lease)return;
  expired=true;cancel();
  storage.setItem('kh_web_idle_expired','1');
  storage.removeItem('kh_idle_at_'+lease);storage.removeItem(importKey(lease));clearOperations(lease);
  for(const key of ['token','access','access_token','refresh','refresh_token','user'])storage.removeItem(key);
  try{win.fetch('/api/session/web-signout',{method:'POST',credentials:'same-origin',cache:'no-store',keepalive:true,headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:'{}'}).catch(()=>{});}catch(_){}
  win.sessionStorage.setItem('kh_idle_message','نشست به علت پنج دقیقه عدم فعالیت منقضی شد؛ دوباره وارد شوید.');
  win.location.replace(win.location.pathname==='/app.html'||win.location.pathname==='/app'?'/app.html':'/panel.html');
}
function schedule(){
  win.clearTimeout(expiryTimer);
  if(lease&&!expired)expiryTimer=win.setTimeout(expire,Math.max(0,remaining()));
}
function sync(){
  const p=claims(token());const next=p?.dt==='web'&&/^[a-f0-9]{32}$/.test(p?.web_idle||'')?p.web_idle:'';
  if(next!==lease){
    if(lease&&!next&&storage.getItem('kh_web_idle_expired')==='1'){
      cancel();expired=true;lease='';
      win.sessionStorage.setItem('kh_idle_message','نشست به علت پنج دقیقه عدم فعالیت منقضی شد؛ دوباره وارد شوید.');
      win.location.replace(win.location.pathname==='/app.html'||win.location.pathname==='/app'?'/app.html':'/panel.html');return;
    }
    if(lease){storage.removeItem('kh_idle_at_'+lease);storage.removeItem(importKey(lease));clearOperations(lease);}
    cancel();lease=next;expired=false;pending=false;dirty=false;lastSent=0;
    if(lease){last=readLast()||Math.min(Date.now(),Number(p.iat||0)*1000);storage.setItem('kh_idle_at_'+lease,String(last));storage.removeItem('kh_web_idle_expired');schedule();}
  }else if(lease&&!expired){last=Math.max(last,readLast());if(remaining()<=0)expire();}
}
function sendActivity(id,t){
  const request=activityTail.then(()=>{
    if(lease!==id||expired||claims(token())?.web_idle!==id)throw new Error('نشست مرورگر معتبر نیست.');
    const fetcher=win.__KHATYAR_NATIVE_FETCH__||win.fetch;
    return fetcher.call(win,'/api/session/web-activity',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify({age_seconds:Math.min(30,Math.max(0,Math.floor((Date.now()-last)/1000)))})});
  }).then(response=>{
    if(!response?.ok){const error=new Error('نشست مرورگر منقضی شده است؛ دوباره وارد شوید.');error.status=Number(response?.status)||0;throw error;}
    return response;
  });
  activityTail=request.catch(()=>{});
  return request;
}
function flush(){
  flushTimer=null;
  if(!dirty||pending||!lease||expired||Date.now()-last>=timeout)return;
  const id=lease,t=token();if(claims(t)?.web_idle!==id)return;
  dirty=false;pending=true;lastSent=Date.now();
  sendActivity(id,t).catch(()=>{if(lease===id)lastSent=Date.now();}).finally(()=>{if(lease!==id)return;pending=false;if(dirty)queue();});
}
function queue(){
  if(pending||flushTimer!==null||!dirty)return;
  const delay=Math.max(0,spacing-(Date.now()-lastSent));
  if(delay===0)flush();else flushTimer=win.setTimeout(flush,delay);
}
function input(e){
  if(!e.isTrusted||win.document.hidden)return;
  sync();if(!lease||expired)return;
  const now=Date.now();
  if(now-Math.max(last,readLast())>=timeout){expire();return;}
  // Bound storage writes during continuous pointer movement or scrolling.
  if(now-last<1000)return;
  last=now;storage.setItem('kh_idle_at_'+lease,String(last));schedule();dirty=true;queue();
}
// Keep local expiry aligned with an actual bounded import HTTP request.
// Its shared marker stops another tab from signing out an active importer.
function beginImport(ms){
  sync();if(!lease||expired||Date.now()-Math.max(last,readLast())>=timeout)throw new Error('نشست منقضی شده است؛ دوباره وارد شوید.');
  if(readImport())throw new Error('ورود اطلاعات دیگری در حال اجرا است.');
  const job={id:String(Date.now())+'-'+Math.random().toString(36).slice(2),until:Date.now()+Math.min(importTimeout,Math.max(1000,Number(ms)||importTimeout))};
  const owner=lease;storage.setItem(importKey(owner),JSON.stringify(job));schedule();
  let ended=false;
  return confirmed=>{
    if(ended)return;ended=true;
    if(claims(token())?.web_idle!==owner||lease!==owner||expired)return;
    const current=readImport(owner);
    if(current?.id!==job.id)return;
    if(confirmed===true){last=Date.now();storage.setItem('kh_idle_at_'+owner,String(last));}
    storage.removeItem(importKey(owner));schedule();sync();
  };
}
function newOperationId(){
  const bytes=new Uint8Array(16);
  try{win.crypto.getRandomValues(bytes);}catch(_){for(let i=0;i<bytes.length;i++)bytes[i]=Math.floor(Math.random()*256);}
  return 'o'+Array.from(bytes,value=>value.toString(16).padStart(2,'0')).join('');
}
function finishOperation(owner,id,success,authToken){
  const current=claims(token())?.web_idle===owner&&lease===owner&&!expired;
  const releaseToken=current?token():authToken;
  storage.removeItem(operationKey(owner,id));
  if(current&&success===true){last=Date.now();storage.setItem('kh_idle_at_'+owner,String(last));}
  if(current)schedule();
  const fetcher=win.__KHATYAR_NATIVE_FETCH__||win.fetch;
  try{Promise.resolve(fetcher.call(win,'/api/session/web-operation-end',{method:'POST',credentials:'same-origin',cache:'no-store',keepalive:true,headers:{Authorization:'Bearer '+releaseToken,'Content-Type':'application/json'},body:JSON.stringify({operation_id:id,success:success===true})})).catch(()=>{});}catch(_){}
}
function beginOperation(){
  sync();if(!lease||expired||Date.now()-Math.max(last,readLast())>=timeout)throw new Error('نشست منقضی شده است؛ دوباره وارد شوید.');
  const owner=lease,authToken=token(),operations=readOperations(owner);
  if(operations.length>=16)throw new Error('تعداد عملیات هم‌زمان به سقف مجاز رسیده است.');
  const id=newOperationId(),until=Date.now()+operationTimeout;
  operations.push({id,until});storage.setItem(operationKey(owner,id),JSON.stringify({until}));schedule();
  let beginSent=false;
  const request=sendActivity(owner,authToken).then(()=>{
    beginSent=true;
    const fetcher=win.__KHATYAR_NATIVE_FETCH__||win.fetch;
    return fetcher.call(win,'/api/session/web-operation-begin',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{Authorization:'Bearer '+authToken,'Content-Type':'application/json'},body:JSON.stringify({operation_id:id})});
  });
  return request.then(response=>{
    if(!response?.ok){const error=new Error('امکان نگه‌داری نشست برای عملیات وجود ندارد.');error.status=Number(response?.status)||0;throw error;}
    return typeof response.json==='function'?response.json():{};
  }).then(result=>{
    if(result?.operation_id!==id)throw new Error('پاسخ نگه‌داری نشست معتبر نیست.');
    if(lease!==owner||claims(token())?.web_idle!==owner||expired){finishOperation(owner,id,false,authToken);return null;}
    let ended=false;
    return success=>{if(ended)return;ended=true;finishOperation(owner,id,success===true,authToken);};
  }).catch(error=>{
    const current=lease===owner&&claims(token())?.web_idle===owner&&!expired;
    if(beginSent)finishOperation(owner,id,false,authToken);
    else storage.removeItem(operationKey(owner,id));
    if(current)schedule();
    try{win.console?.warn('Khatyar long-operation session lease failed',{status:Number(error?.status)||0});}catch(_){}
    throw error;
  });
}
win.KhatyarWebIdle={sync,active:()=>{sync();return !!lease&&!expired;},beginImport,beginOperation};
for(const type of ['pointerdown','pointermove','keydown','wheel','touchstart','input'])win.document.addEventListener(type,input,{capture:true,passive:true});
win.addEventListener('storage',e=>{if(e.key==='token'||e.key==='access'||e.key==='access_token'||e.key==='kh_idle_at_'+lease||e.key===importKey(lease)||(typeof e.key==='string'&&e.key.startsWith(operationPrefix(lease)))){sync();schedule();}});
win.addEventListener('pageshow',()=>{sync();schedule();});
win.document.addEventListener('visibilitychange',()=>{sync();schedule();});
win.addEventListener('khatyar-session-changed',sync);
win.setInterval(sync,1000); // local clock only; never sends network requests.
sync();
})(window);
