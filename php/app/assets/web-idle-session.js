/* Browser inactivity: trusted human input or confirmed, bounded Excel imports; no heartbeat. */
(function(win){
'use strict';
if(win.KhatyarWebIdle)return;
const storage=win.localStorage, timeout=300000, importTimeout=3600000, spacing=15000;
const token=()=>storage.getItem('token')||storage.getItem('access')||storage.getItem('access_token')||'';
function claims(t){try{const b=t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(win.atob(b));}catch(_){return null;}}
let lease='',last=0,lastSent=0,pending=false,dirty=false,flushTimer=null,expiryTimer=null,expired=false;
function cancel(){win.clearTimeout(flushTimer);win.clearTimeout(expiryTimer);flushTimer=expiryTimer=null;}
function readLast(){return Number(storage.getItem('kh_idle_at_'+lease)||0);}
const importKey=id=>'kh_idle_import_'+id;
function readImport(id=lease){try{const job=JSON.parse(storage.getItem(importKey(id))||'null');return job&&typeof job.id==='string'&&Number.isFinite(job.until)&&job.until>Date.now()&&job.until<=Date.now()+importTimeout?job:null;}catch(_){return null;}}
function remaining(){return Math.max(timeout-(Date.now()-Math.max(last,readLast())),(readImport()?.until||0)-Date.now());}
function expire(){
  if(expired||!lease)return;
  if(remaining()>0){schedule();return;}
  const t=token(),p=claims(t);if(p?.web_idle!==lease)return;
  expired=true;cancel();
  storage.setItem('kh_web_idle_expired','1');
  storage.removeItem('kh_idle_at_'+lease);storage.removeItem(importKey(lease));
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
    if(lease){storage.removeItem('kh_idle_at_'+lease);storage.removeItem(importKey(lease));}
    cancel();lease=next;expired=false;pending=false;dirty=false;lastSent=0;
    if(lease){last=readLast()||Math.min(Date.now(),Number(p.iat||0)*1000);storage.setItem('kh_idle_at_'+lease,String(last));storage.removeItem('kh_web_idle_expired');schedule();}
  }else if(lease&&!expired){last=Math.max(last,readLast());if(remaining()<=0)expire();}
}
function flush(){
  flushTimer=null;
  if(!dirty||pending||!lease||expired||Date.now()-last>=timeout)return;
  const id=lease,t=token();if(claims(t)?.web_idle!==id)return;
  dirty=false;pending=true;lastSent=Date.now();
  const fetcher=win.__KHATYAR_NATIVE_FETCH__||win.fetch;
  Promise.resolve(fetcher.call(win,'/api/session/web-activity',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify({age_seconds:Math.min(30,Math.max(0,Math.floor((Date.now()-last)/1000)))})})).then(r=>{
    // A 401 can also mean access JWT expiry; the existing auth flow will
    // renew only while the server lease is still valid. Never auto-renew here.
    if(!r.ok&&lease===id)lastSent=Date.now();
  }).catch(()=>{}).finally(()=>{if(lease!==id)return;pending=false;if(dirty)queue();});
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
// Keep local expiry aligned with an actual pending import HTTP request.
 // A marker is shared across tabs so a passive tab cannot sign out the importer.
 // It is not a server credential and cannot extend the server lease on its own.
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
win.KhatyarWebIdle={sync,active:()=>{sync();return !!lease&&!expired;},beginImport};
for(const type of ['pointerdown','pointermove','keydown','wheel','touchstart','input'])win.document.addEventListener(type,input,{capture:true,passive:true});
win.addEventListener('storage',e=>{if(e.key==='token'||e.key==='access'||e.key==='access_token'||e.key==='kh_idle_at_'+lease||e.key===importKey(lease)){sync();schedule();}});
win.addEventListener('pageshow',()=>{sync();schedule();});
win.document.addEventListener('visibilitychange',()=>{sync();schedule();});
win.addEventListener('khatyar-session-changed',sync);
win.setInterval(sync,1000); // local clock only; never sends network requests.
sync();
})(window);
