const KH_COMPLAINTS_BUILD="2026-10-06-v257";
// PANEL BUILD TARGET: 2026-10-14-v1
// Build sync: keep generated panel bundle aligned with panel_source changes.
const {useState,useEffect,useRef,useMemo} = React;

let khChartLoadPromise=null;
function khLoadChart(){
  if(typeof window.Chart==='function')return Promise.resolve(window.Chart);
  if(!khChartLoadPromise){
    khChartLoadPromise=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='vendor/chartjs/chart.umd.min.js';
      script.onload=()=>{if(typeof window.Chart==='function')resolve(window.Chart);else{script.remove();reject(new Error('Chart.js unavailable'));}};
      script.onerror=()=>{script.remove();reject(new Error('Chart.js load failed'));};
      document.head.appendChild(script);
    }).catch(error=>{khChartLoadPromise=null;throw error;});
  }
  return khChartLoadPromise;
}
function khMountChart(args){
  let active=true,chart=null;
  khLoadChart().then(ChartClass=>{
    if(!active)return;
    const [canvas,options]=args();
    if(!canvas||!canvas.isConnected)return;
    canvas.removeAttribute('data-chart-error');
    chart=new ChartClass(canvas,options);
  }).catch(error=>{
    if(!active)return;
    const [canvas]=args();
    if(canvas){canvas.setAttribute('data-chart-error','true');canvas.setAttribute('aria-label','Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒ Ù†Ù…ÙˆØ¯Ø§Ø± Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯Ø› ØµÙØ­Ù‡ Ø±Ø§ Ø¯ÙˆØ¨Ø§Ø±Ù‡ Ø¨Ø§Ø² Ú©Ù†ÛŒØ¯.');}
    console.warn('Chart rendering failed',error);
  });
  return()=>{active=false;if(chart)chart.destroy();};
}

// Navigation icons share the Android dashboard's clean outlined-vector language.
// Unlike the former 3D PNGs, these are themeable, crisp at every zoom and never fail to load.
const I8=(name)=>{
  const n=String(name||'');
  const common={fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round',strokeLinejoin:'round'};
  const icon=(/dashboard|layout|grid|app-menu/.test(n))?<><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>:
    (/map|route|zone|line/.test(n))?<><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15m6-12v15"/></>:
    (/user|people|present|official|driver|staff|organization|group/.test(n))?<><circle cx="9" cy="8" r="3"/><path d="M3.5 20v-2a5.5 5.5 0 0 1 11 0v2M17 5a3 3 0 0 1 0 6m1 4a5 5 0 0 1 3 5"/></>:
    (/attendance|shift|calendar|clock|seniority|temporary/.test(n))?<><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-12 5 2 2 4-4"/></>:
    (/chart|gauge|performance|activity|score|health|wave/.test(n))?<><path d="M3 19V5m0 14h18M7 15l4-5 3 3 6-7"/><path d="M17 6h3v3"/></>:
    (/report|document|folder|form|contract|commitment|audit|logs/.test(n))?<><path d="M6 3h9l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M15 3v5h4M8 12h8M8 16h6"/></>:
    (/checklist|request|approval|checked/.test(n))?<><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M8 11l2 2 5-5M8 17h8"/></>:
    (/message|sms|bot|radio|envelope/.test(n))?<><path d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 3v-5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><path d="M7 10h10M7 14h7"/></>:
    (/security|lock|session/.test(n))?<><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></>:
    (/config|settings|gears|policy|custom/.test(n))?<><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3" fill="var(--icon-surface, #075b4d)"/><circle cx="16" cy="17" r="3" fill="var(--icon-surface, #075b4d)"/></>:
    (/car|vehicle|tools|taxi|school/.test(n))?<><path d="M5 16 3 14l2-7a2 2 0 0 1 2-1h10a2 2 0 0 1 2 1l2 7-2 2H5z"/><path d="M3 13h18M7 16v3m10-3v3M7 10h.01M17 10h.01"/></>:
    (/bill|receipt|salary|excel|upload/.test(n))?<><path d="M5 3h14v18l-3-2-4 2-4-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/></>:
    (/camera|covert/.test(n))?<><path d="M3 7h5l2-3h4l2 3h5v13H3z"/><circle cx="12" cy="13" r="4"/></>:
    (/welfare|gift|inventory|box|cultural/.test(n))?<><path d="M3 9h18v12H3zM2 6h20v4H2zM12 6v15"/><path d="M12 6C5-1 3 7 12 6Zm0 0c7-7 9 1 0 0Z"/></>:
    (/logout/.test(n))?<><path d="M11 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h6M15 7l5 5-5 5m5-5H9"/></>:
    <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>;
  return <svg className="kh-nav-svg" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false" {...common}>{icon}</svg>;
};

// Ú†Ø§Ù¾ Ø­Ø±ÙÙ‡â€ŒØ§ÛŒ Ø¨Ø§ Ø³Ø±Ø¨Ø±Ú¯ (Ù„ÙˆÚ¯Ùˆ + Ø¹Ù†ÙˆØ§Ù† Ø³Ø§Ø²Ù…Ø§Ù† + ØªØ§Ø±ÛŒØ® ØªÙˆÙ„ÛŒØ¯) â€” Ø¨Ø±Ø§ÛŒ Ø§Ø³ØªÙØ§Ø¯Ù‡Ù” Ù…Ø´ØªØ±Ú© Ø¯Ø± Ù‡Ù…Ù‡Ù” Ú¯Ø²Ø§Ø±Ø´â€ŒÙ‡Ø§
function printLetterhead(reportTitle, bodyHtml, opts){
  const a=document.getElementById("print-area"); if(!a) return;
  const orgTitle=document.title||"Ø³Ø§Ù…Ø§Ù†Ù‡ Ù…Ø¯ÛŒØ±ÛŒØª Ùˆ Ù†Ø¸Ø§Ø±Øª Ø¨Ø± Ø®Ø·ÙˆØ· Ùˆ Ù†ÛŒØ±ÙˆÙ‡Ø§ÛŒ Ø§Ø¬Ø±Ø§ÛŒÛŒ ØªØ§Ú©Ø³ÛŒØ±Ø§Ù†ÛŒ";
  const logo=(window.__brandLogo)||"";
  const now=new Date();
  const dateStr=now.toLocaleDateString("fa-IR")+" â€” "+now.toLocaleTimeString("fa-IR",{hour:"2-digit",minute:"2-digit"});
  a.innerHTML=`<div style="padding:26px;font-family:Vazirmatn,sans-serif;color:#1c2530">
    <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid #0e8a6a;padding-bottom:14px;margin-bottom:18px">
      <div style="display:flex;align-items:center;gap:12px">
        ${logo?`<img src="${logo}" style="width:52px;height:52px;object-fit:contain;border-radius:10px"/>`:""}
        <div><div style="font-weight:800;font-size:16px">${orgTitle}</div>
          <div style="font-size:11px;color:#667085;margin-top:2px">Ú¯Ø²Ø§Ø±Ø´ Ø±Ø³Ù…ÛŒ Ø³Ø§Ù…Ø§Ù†Ù‡ â€” Ù‚Ø§Ø¨Ù„ Ø§Ø³ØªÙ†Ø§Ø¯ Ø§Ø¯Ø§Ø±ÛŒ</div></div>
      </div>
      <div style="text-align:left;font-size:11px;color:#667085">ØªØ§Ø±ÛŒØ® ØªÙˆÙ„ÛŒØ¯ Ú¯Ø²Ø§Ø±Ø´<br/><b style="color:#1c2530;font-size:12px">${dateStr}</b></div>
    </div>
    <h2 style="text-align:center;font-size:17px;margin:0 0 4px">${reportTitle}</h2>
    ${opts&&opts.subtitle?`<p style="text-align:center;color:#667085;font-size:12px;margin:0 0 16px">${opts.subtitle}</p>`:'<div style="margin-bottom:16px"></div>'}
    ${bodyHtml}
    <div style="margin-top:28px;padding-top:10px;border-top:1px solid #e4e7ec;font-size:10px;color:#98a2b3;text-align:center">Ø§ÛŒÙ† Ú¯Ø²Ø§Ø±Ø´ Ø¨Ù‡â€ŒØµÙˆØ±Øª Ø®ÙˆØ¯Ú©Ø§Ø± Ø§Ø² Ø³Ø§Ù…Ø§Ù†Ù‡Ù” Ù…Ø¯ÛŒØ±ÛŒØª Ø®Ø·ÙˆØ· Ùˆ Ù†ÛŒØ±ÙˆÙ‡Ø§ÛŒ Ø§Ø¬Ø±Ø§ÛŒÛŒ ØªØ§Ú©Ø³ÛŒØ±Ø§Ù†ÛŒ ØªÙˆÙ„ÛŒØ¯ Ø´Ø¯Ù‡ Ø§Ø³Øª.</div>
  </div>`;
  window.print();
}

/* ============================================================
   Ù„Ø§ÛŒÙ‡Ù” API â€” Ø­Ø§Ù„Øª ÙˆØ§Ù‚Ø¹ÛŒ Ø¨Ù‡â€ŒØµÙˆØ±Øª Ø®ÙˆØ¯Ú©Ø§Ø± ØªØ´Ø®ÛŒØµ Ø¯Ø§Ø¯Ù‡ Ù…ÛŒâ€ŒØ´ÙˆØ¯:
   Ø§Ú¯Ø± Ù¾Ù†Ù„ Ù¾Ø´Øª Ø³Ø±ÙˆØ± Ø³Ø±Ùˆ Ø´ÙˆØ¯ (/api/health Ù¾Ø§Ø³Ø® Ø¯Ù‡Ø¯) Ù‡Ù…Ù‡â€ŒÚ†ÛŒØ² ÙˆØ§Ù‚Ø¹ÛŒ Ø§Ø³ØªØŒ
   Ùˆ Ø§Ú¯Ø± ÙØ§ÛŒÙ„ Ø¨Ù‡â€ŒØªÙ†Ù‡Ø§ÛŒÛŒ Ø¨Ø§Ø² Ø´ÙˆØ¯ØŒ Ø¨Ù‡ Ø­Ø§Ù„Øª Ø¯Ù…ÙˆÛŒ Ù†Ù…ÙˆÙ†Ù‡ Ø¨Ø±Ù…ÛŒâ€ŒÚ¯Ø±Ø¯Ø¯.
   ============================================================ */
const API_BASE = '/api';
const tok = () => { const token=localStorage.token||''; return { Authorization: 'Bearer '+token, 'X-Access-Token': token }; };
// Ú©Ø´ Ú©ÙˆØªØ§Ù‡â€ŒÙ…Ø¯Øª Ø¨Ø±Ø§ÛŒ Ú©Ø§Ù‡Ø´ Ø¯Ø±Ø®ÙˆØ§Ø³Øªâ€ŒÙ‡Ø§ÛŒ ØªÚ©Ø±Ø§Ø±ÛŒ (Ù„ÛŒØ³Øª Ú©Ø§Ø±Ø¨Ø±Ø§Ù†/Ø®Ø·ÙˆØ· Ùˆ â€¦) â†’ Ø³Ø±Ø¹Øª Ø¨ÛŒØ´ØªØ±
const _cache = {};
const _cacheTTL = {
  '/admin/users': 60000, '/admin/roles': 300000, '/admin/lines': 180000,
  '/lines': 180000, '/geofences': 300000, '/admin/zones': 300000, '/zones': 300000,
  '/notice-reasons': 300000, '/checklist/template': 300000, '/admin/settings': 60000,
  '/settings/public': 300000, '/admin/shifts': 120000, '/admin/user-shifts': 120000,
  '/admin/holidays': 300000, '/admin/app-config': 60000,
  // Short-lived in-memory reuse avoids repeated heavy queries when navigating
  // between tabs or pressing report twice. SEND invalidates this cache.
  '/admin/stats': 12000, '/admin/top-workers': 30000,
  '/admin/attendance-report': 10000
};
function _cacheTtlFor(p){
  for(const [prefix,ttl] of Object.entries(_cacheTTL)) if(p===prefix || p.startsWith(prefix+'?')) return ttl;
  return 0;
}
function _invalidateCache(){_readEpoch++;_pendingReads.clear();for(const k in _cache)delete _cache[k];}
async function _readJsonResponse(r){
  const text = await r.text();
  try { return text ? JSON.parse(text) : {}; }
  catch(e){
    if([429,502,503,504].includes(r.status))throw Object.assign(new Error('Ø³Ø±ÙˆØ± Ù…ÙˆÙ‚ØªØ§Ù‹ Ø¯Ø± Ø¯Ø³ØªØ±Ø³ Ù†ÛŒØ³ØªØ› Ú©Ù…ÛŒ Ø¨Ø¹Ø¯ Ø¯ÙˆØ¨Ø§Ø±Ù‡ ØªÙ„Ø§Ø´ Ú©Ù†ÛŒØ¯.'),{status:r.status});
    throw Object.assign(new Error('Ù¾Ø§Ø³Ø® JSON Ù…Ø¹ØªØ¨Ø± Ø§Ø² Ø³Ø±ÙˆØ± Ø¯Ø±ÛŒØ§ÙØª Ù†Ø´Ø¯.'),{status:r.status});
  }
}
let _browserRenewalInFlight=null;
async function _renewBrowserSession(){
  if(_browserRenewalInFlight)return _browserRenewalInFlight;
  _browserRenewalInFlight=(async()=>{
  const legacyRefresh=localStorage.getItem('refresh_token')||'';
  const beforeToken=localStorage.token||'';
  if(localStorage.getItem('kh_web_idle_expired')==='1'&&!beforeToken)throw Object.assign(new Error('Ù†Ø´Ø³Øª Ù…Ù†Ù‚Ø¶ÛŒ Ø´Ø¯Ù‡ Ø§Ø³Øª'),{status:401});
  const rawFetch=window.__KHATYAR_NATIVE_FETCH__||fetch;
  const controller=new AbortController();const renewalTimer=setTimeout(()=>controller.abort(),8000);
  try{
  const rr=await rawFetch(API_BASE+'/session/renew',{signal:controller.signal,
    method:'POST',credentials:'same-origin',cache:'no-store',
    headers:{'content-type':'application/json','accept':'application/json','cache-control':'no-store','X-Khatyar-Cookie-Session':'1'},
    body:JSON.stringify(legacyRefresh?{refresh:legacyRefresh}:{}),
  });
  const d=await _readJsonResponse(rr);
  if(!rr.ok||!d.access) throw Object.assign(new Error(d.error||'ØªÙ…Ø¯ÛŒØ¯ Ù†Ø´Ø³Øª Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯'),{status:rr.status});
  if((localStorage.token||'')!==beforeToken||localStorage.getItem('kh_web_idle_expired')==='1')throw Object.assign(new Error('Ù†Ø´Ø³Øª ØªØºÛŒÛŒØ± Ú©Ø±Ø¯Ù‡ Ø§Ø³Øª'),{status:401});
  localStorage.token=d.access;
  localStorage.removeItem('refresh_token');window.KhatyarWebIdle?.sync();
  return d;
  }finally{clearTimeout(renewalTimer);}
  })();
  try{return await _browserRenewalInFlight;}finally{_browserRenewalInFlight=null;}
}
async function _clearWebSession(){
  const result=await (window.__KHATYAR_NATIVE_FETCH__||fetch)(API_BASE+'/session/web-signout',{
    method:'POST',credentials:'same-origin',cache:'no-store',headers:{'content-type':'application/json',...tok()},body:'{}',
  });
  if(!result.ok) throw new Error('Ø®Ø±ÙˆØ¬ Ø§Ù…Ù† Ø§Ù†Ø¬Ø§Ù… Ù†Ø´Ø¯Ø› Ø§ØªØµØ§Ù„ Ø¨Ù‡ Ø³Ø±ÙˆØ± Ø±Ø§ Ø¨Ø±Ø±Ø³ÛŒ Ú©Ù†ÛŒØ¯.');
  localStorage.removeItem('token');localStorage.removeItem('refresh_token');
  _invalidateCache();
}
async function _fetchWithAuth(url, options){
  const rawFetch=window.__KHATYAR_NATIVE_FETCH__||fetch;
  const initialToken=localStorage.token||'';
  const init={...options,credentials:'same-origin',headers:{...(options&&options.headers||{}),...tok()}};
  let r=await rawFetch(url,init);
  if(r.status!==401||String(url).includes('/session/')) return r;
  try{
    if(options?.signal?.aborted)return r;
    if((localStorage.token||'')===initialToken)await _renewBrowserSession();
    if(options?.signal?.aborted)return r;
    return await rawFetch(url,{...options,credentials:'same-origin',headers:{...(options&&options.headers||{}),...tok()}});
  }catch(_){return r}
}
const _pendingReads=new Map();
let _readEpoch=0;
async function GET(p, opts){
  const ttl=opts&&Object.prototype.hasOwnProperty.call(opts,'ttl')?opts.ttl:_cacheTtlFor(p);
  const key=p,token=localStorage.token||'',epoch=_readEpoch;
  const shared=true;
  const timeoutMs=opts?.timeoutMs||(/(?:report|export|download|backup)/i.test(p)?120000:20000);
  if(ttl&&_cache[key]&&_cache[key].token===token&&Date.now()-_cache[key].t<ttl)return _cache[key].v;
  const flightKey=epoch+'|'+token+'|'+key+'|'+timeoutMs+'|'+ttl;
  if(shared&&_pendingReads.has(flightKey))return _pendingReads.get(flightKey);
  const load=async()=>{
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),timeoutMs);
    try{
      const r=await _fetchWithAuth(API_BASE+p,{cache:'no-store',...(controller?{signal:controller.signal}:{})});
      const v=await _readJsonResponse(r);
      if(!r.ok)throw Object.assign(new Error(v.error||v.message||(r.status===503?'Ø³Ø±ÙˆØ± Ù…ÙˆÙ‚ØªØ§Ù‹ Ø´Ù„ÙˆØº Ø§Ø³ØªØ› Ø¯ÙˆØ¨Ø§Ø±Ù‡ ØªÙ„Ø§Ø´ Ú©Ù†ÛŒØ¯.':'Ø®Ø·Ø§ÛŒ Ø³Ø±ÙˆØ± (HTTP '+r.status+')')),{status:r.status});
      if(ttl&&epoch===_readEpoch&&token===(localStorage.token||''))_cache[key]={t:Date.now(),v,token};
      return v;
    }catch(error){if(controller&&controller.signal.aborted)throw new Error('Ø²Ù…Ø§Ù† Ø¯Ø±ÛŒØ§ÙØª Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ù¾Ø§ÛŒØ§Ù† ÛŒØ§ÙØªØ› Ø¯ÙˆØ¨Ø§Ø±Ù‡ ØªÙ„Ø§Ø´ Ú©Ù†ÛŒØ¯.');if(error?.name==='TypeError')throw new Error('Ø§Ø±ØªØ¨Ø§Ø· Ø¨Ø§ Ø³Ø±ÙˆØ± Ø¨Ø±Ù‚Ø±Ø§Ø± Ù†Ø´Ø¯. Ø§ØªØµØ§Ù„ Ø´Ø¨Ú©Ù‡ Ø±Ø§ Ø¨Ø±Ø±Ø³ÛŒ Ú©Ù†ÛŒØ¯ Ùˆ Ø¯ÙˆØ¨Ø§Ø±Ù‡ ØªÙ„Ø§Ø´ Ú©Ù†ÛŒØ¯.');throw error;}
    finally{if(timer)clearTimeout(timer);}
  };
  if(!shared)return load();
  const pending=load();
  _pendingReads.set(flightKey,pending);
  try{return await pending;}finally{if(_pendingReads.get(flightKey)===pending)_pendingReads.delete(flightKey);}
}

async function downloadProtectedFile(path, filename){
  // The generic network indicator ends when headers arrive; keep this job
  // active until the actual report body has been received and handed to the browser.
  const progress=window.KhatyarLongOperation;
  const job=progress?.begin('Ø¯Ø± Ø­Ø§Ù„ Ø¯Ø±ÛŒØ§ÙØª ÙØ§ÛŒÙ„ Ú¯Ø²Ø§Ø±Ø´',{stage:'Ø¯Ø± Ø­Ø§Ù„ Ø¯Ø±ÛŒØ§ÙØª Ùˆ Ø¢Ù…Ø§Ø¯Ù‡â€ŒØ³Ø§Ø²ÛŒ ÙØ§ÛŒÙ„â€¦',delay:400});
  try{
    const r=await fetch(API_BASE+path,{headers:tok(),cache:'no-store'});
    if(!r.ok){let m='Ø®Ø·Ø§ Ø¯Ø± Ø¯Ø±ÛŒØ§ÙØª Ø®Ø±ÙˆØ¬ÛŒ';try{const j=await r.json();m=j.error||j.message||m}catch(_){}throw new Error(m)}
    const blob=await r.blob(); const url=URL.createObjectURL(blob); const a=document.createElement('a');
    a.href=url; a.download=filename||'report.xlsx'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }finally{if(job!=null)progress.end(job);}
}
function exportXlsx(rows, sheetName, filename){
  if(typeof XLSX==='undefined') throw new Error('Ú©ØªØ§Ø¨Ø®Ø§Ù†Ù‡ Ø®Ø±ÙˆØ¬ÛŒ Excel Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª');
  const ws=XLSX.utils.json_to_sheet(rows); const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,ws,String(sheetName||'Ú¯Ø²Ø§Ø±Ø´').slice(0,31)); XLSX.writeFile(wb,filename);
}
async function SEND(method,p,body){
  const mutation=/^(PUT|PATCH|DELETE|POST)$/i.test(method)&&!/(?:\/session\/|\/check-leave-window|\/preview(?:\/|$)|\/validate(?:\/|$)|\/search(?:\/|$)|\/test(?:\/|$)|\/export(?:\/|$))/i.test(p);
  try{
    const r = await _fetchWithAuth(API_BASE+p,{method,headers:{'content-type':'application/json'},body:body?JSON.stringify(body):undefined});
    const v = await _readJsonResponse(r);
    if(!r.ok||v?.ok===false||v?.success===false) throw new Error(v?.error||v?.message||'Ø®Ø·Ø§ÛŒ Ø³Ø±ÙˆØ±');
    _invalidateCache();
    if(mutation&&v&&(v.ok===true||v.success===true||v.id!=null))window.KhatyarToast?.success(method==='DELETE'?'Ø­Ø°Ù Ø¨Ø§ Ù…ÙˆÙÙ‚ÛŒØª Ø§Ù†Ø¬Ø§Ù… Ø´Ø¯.':'Ø¹Ù…Ù„ÛŒØ§Øª Ø¨Ø§ Ù…ÙˆÙÙ‚ÛŒØª Ø§Ù†Ø¬Ø§Ù… Ø´Ø¯.');
    return v;
  }catch(error){if(mutation)window.KhatyarToast?.error(error.message||'Ø°Ø®ÛŒØ±Ù‡â€ŒØ³Ø§Ø²ÛŒ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.');throw error;}
}
// Ø¨Ø§Ø² Ú©Ø±Ø¯Ù† ØªØµÙˆÛŒØ±Ø› Ø§Ú¯Ø± Ù…Ø³ÛŒØ± ÙØ§ÛŒÙ„ ÙÛŒØ²ÛŒÚ©ÛŒ (/api/media) Ø¨Ø§Ø´Ø¯ Ø¨Ø§ ØªÙˆÚ©Ù† Ø¯Ø±ÛŒØ§ÙØª Ùˆ Ø¯Ø± ØªØ¨ Ø¬Ø¯ÛŒØ¯ Ø¨Ø§Ø² Ù…ÛŒâ€ŒØ´ÙˆØ¯Ø›
// Ø§Ú¯Ø± data URI (base64 Ù‚Ø¯ÛŒÙ…ÛŒ) Ø¨Ø§Ø´Ø¯ Ù…Ø³ØªÙ‚ÛŒÙ…Ø§Ù‹ Ø¨Ø§Ø² Ù…ÛŒâ€ŒØ´ÙˆØ¯.
async function openMediaUrl(url){
  if(!url) return;
  if(url.indexOf('data:')===0){ const w=window.open(); if(w) w.document.write('<img src="'+url+'" style="max-width:100%"/>'); return; }
  try{
    const full = url.indexOf('/api/')===0 ? (API_BASE.replace(/\/api$/,'')+url) : url;
    const r = await fetch(full,{headers:tok()});
    if(!r.ok) throw new Error('Ø®Ø·Ø§ Ø¯Ø± Ø¯Ø±ÛŒØ§ÙØª ØªØµÙˆÛŒØ±');
    const blob = await r.blob(); const obj = URL.createObjectURL(blob);
    window.open(obj,'_blank');
    setTimeout(()=>URL.revokeObjectURL(obj), 60000);
  }catch(e){ alert(e.message||'Ø®Ø·Ø§ Ø¯Ø± Ù†Ù…Ø§ÛŒØ´ ØªØµÙˆÛŒØ±'); }
}
// Ø¨Ø±Ø±Ø³ÛŒ Ø§ØªØµØ§Ù„ Ø¨Ù‡ Ø³Ø±ÙˆØ± (Ø¨Ø¯ÙˆÙ† Ø­Ø§Ù„Øª Ø¯Ù…ÙˆØ› Ø¯Ø± ØµÙˆØ±Øª Ù‚Ø·Ø¹ Ø§ØªØµØ§Ù„ Ø®Ø·Ø§ Ù†Ù…Ø§ÛŒØ´ Ø¯Ø§Ø¯Ù‡ Ù…ÛŒâ€ŒØ´ÙˆØ¯)
async function checkConnection(){
  for (const url of [API_BASE+'/health','/health']) {
    const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),8000);
    try { const r=await fetch(url,{cache:'no-store',signal:controller.signal}); if(r.ok){ window.__health=await r.json().catch(()=>({})); return true; } } catch(e){}finally{clearTimeout(timer);}
  }
  return false;
}

const db = {
  // Ù†Ú©ØªÙ‡: Ø¨Ø¯Ù†Ù‡Ù” ÙˆØ±ÙˆØ¯ Ø¨Ù‡â€ŒØ¬Ø§ÛŒ JSON Ø¨Ø§ ÙØ±Ù… urlencoded Ø§Ø±Ø³Ø§Ù„ Ù…ÛŒâ€ŒØ´ÙˆØ¯ØŒ Ú†ÙˆÙ† WAF Ù‡Ø§Ø³Øª Ø¯Ø±Ø®ÙˆØ§Ø³Øªâ€ŒÙ‡Ø§ÛŒ
  // POST Ø¨Ø§ Content-Type: application/json Ø±Ø§ (Ø¨Ù‡â€ŒØ®ØµÙˆØµ Ø¨Ø±Ø§ÛŒ ÙÛŒÙ„Ø¯Ù‡Ø§ÛŒ Ø´Ø¨ÛŒÙ‡ Ø¨Ù‡ ÙØ±Ù… ÙˆØ±ÙˆØ¯) Ù…Ø³Ø¯ÙˆØ¯
  // Ù…ÛŒâ€ŒÚ©Ù†Ø¯Ø› Ø¨Ø§ ØªØ³Øª Ù…Ø³ØªÙ‚ÛŒÙ… Ø±ÙˆÛŒ Ø³Ø±ÙˆØ± ÙˆØ§Ù‚Ø¹ÛŒ ØªØ£ÛŒÛŒØ¯ Ø´Ø¯ Ú©Ù‡ ÙØ±Ù… urlencoded Ø¨Ø¯ÙˆÙ† Ù…Ø´Ú©Ù„ Ø¹Ø¨ÙˆØ± Ù…ÛŒâ€ŒÚ©Ù†Ø¯.
  webLoginConfig: ()=> GET('/session/web-login-config'),
  loginPassword: async(username,password)=>{
    const u=String(username||'').trim(), p=String(password||'');
    if(!u) throw new Error('Ù†Ø§Ù… Ú©Ø§Ø±Ø¨Ø±ÛŒ Ø±Ø§ ÙˆØ§Ø±Ø¯ Ú©Ù†ÛŒØ¯');
    if(!p) throw new Error('Ú©Ù„Ù…Ù‡ Ø¹Ø¨ÙˆØ± Ø±Ø§ ÙˆØ§Ø±Ø¯ Ú©Ù†ÛŒØ¯');
    let deviceId=localStorage.getItem('kh_web_device_id');
    if(!deviceId){ deviceId=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():('web-'+Date.now()+'-'+Math.random().toString(36).slice(2)); localStorage.setItem('kh_web_device_id',deviceId); }
    const r=await (window.__KHATYAR_NATIVE_FETCH__||fetch)(API_BASE+'/session/start',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json','accept':'application/json','cache-control':'no-store','X-Khatyar-Cookie-Session':'1'},body:JSON.stringify({username:u,password:p,device_id:deviceId,device_type:'web'}),cache:'no-store'});
    const d=await _readJsonResponse(r); if(!r.ok) throw new Error(d.error||d.message||('ÙˆØ±ÙˆØ¯ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯ (HTTP '+r.status+')'));
    if(!d.access) throw new Error('Ù¾Ø§Ø³Ø® ÙˆØ±ÙˆØ¯ Ù†Ø§Ù‚Øµ Ø§Ø³Øª: ØªÙˆÚ©Ù† Ø¯Ø±ÛŒØ§ÙØª Ù†Ø´Ø¯.');
    localStorage.token=d.access; localStorage.removeItem('refresh_token'); localStorage.removeItem('kh_web_idle_expired'); window.KhatyarWebIdle?.sync(); _invalidateCache(); return d;
  },
  webLoginOtpRequest: async(username)=>{
    const u=String(username||'').trim(); if(!u) throw new Error('Ù†Ø§Ù… Ú©Ø§Ø±Ø¨Ø±ÛŒ Ø±Ø§ ÙˆØ§Ø±Ø¯ Ú©Ù†ÛŒØ¯');
    const r=await (window.__KHATYAR_NATIVE_FETCH__||fetch)(API_BASE+'/session/otp-request',{method:'POST',headers:{'content-type':'application/json','accept':'application/json','cache-control':'no-store'},body:JSON.stringify({username:u}),cache:'no-store'});
    const d=await _readJsonResponse(r); if(!r.ok) throw new Error(d.error||d.message||('Ø§Ø±Ø³Ø§Ù„ Ú©Ø¯ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯ (HTTP '+r.status+')')); return d;
  },
  webLoginOtpVerify: async(username,code)=>{
    const u=String(username||'').trim(), c=String(code||'').trim();
    const latin=c.replace(/[Û°-Û¹]/g,d=>'0123456789'['Û°Û±Û²Û³Û´ÛµÛ¶Û·Û¸Û¹'.indexOf(d)]);
    if(!u) throw new Error('Ù†Ø§Ù… Ú©Ø§Ø±Ø¨Ø±ÛŒ Ø±Ø§ ÙˆØ§Ø±Ø¯ Ú©Ù†ÛŒØ¯');
    if(!/^\d{6}$/.test(latin)) throw new Error('Ú©Ø¯ Ø´Ø´â€ŒØ±Ù‚Ù…ÛŒ Ø±Ø§ ÙˆØ§Ø±Ø¯ Ú©Ù†ÛŒØ¯');
    let deviceId=localStorage.getItem('kh_web_device_id');
    if(!deviceId){ deviceId=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():('web-'+Date.now()+'-'+Math.random().toString(36).slice(2)); localStorage.setItem('kh_web_device_id',deviceId); }
    const r=await (window.__KHATYAR_NATIVE_FETCH__||fetch)(API_BASE+'/session/otp-verify',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json','accept':'application/json','cache-control':'no-store','X-Khatyar-Cookie-Session':'1'},body:JSON.stringify({username:u,code:latin,device_id:deviceId}),cache:'no-store'});
    const d=await _readJsonResponse(r); if(!r.ok) throw new Error(d.error||d.message||('ØªØ£ÛŒÛŒØ¯ Ú©Ø¯ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯ (HTTP '+r.status+')'));
    if(!d.access) throw new Error('Ù¾Ø§Ø³Ø® ÙˆØ±ÙˆØ¯ Ù†Ø§Ù‚Øµ Ø§Ø³Øª: ØªÙˆÚ©Ù† Ø¯Ø±ÛŒØ§ÙØª Ù†Ø´Ø¯.');
    localStorage.token=d.access; localStorage.removeItem('refresh_token'); localStorage.removeItem('kh_web_idle_expired'); window.KhatyarWebIdle?.sync(); _invalidateCache(); return d;
  },
  restoreSession: async()=>{
    const access=localStorage.token||'';
    if(!access&&localStorage.getItem('kh_web_idle_expired')==='1')return null;
    const me=async()=>{
      const r=await (window.__KHATYAR_NATIVE_FETCH__||fetch)(API_BASE+'/auth/me',{headers:tok(),cache:'no-store',credentials:'same-origin'});
      const d=await _readJsonResponse(r);
      if(!r.ok)throw Object.assign(new Error(d.error||d.message||'Ù†Ø´Ø³Øª Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª'),{status:r.status});
      return d.user||null;
    };
    if(access){
      try{return await me();}catch(e){if(e.status!==401)throw e;}
    }
    try{await _renewBrowserSession();return await me();}
    catch(e){
      if(e.status===401){localStorage.removeItem('token');localStorage.removeItem('refresh_token');return null;}
      throw e; // Preserve credentials on 403, 5xx and network errors.
    }
  },
  stats: ()=> GET('/admin/stats'),
  systemHealthDashboard: ()=> GET('/admin/system-health-dashboard'),
  systemHealthRunChecks: ()=> SEND('POST','/admin/system-health-dashboard/run',{}),
  systemHealthIncidents: ()=> GET('/admin/system-health-incidents'),
  deviceHealth: (q='')=> GET('/admin/device-health?q='+encodeURIComponent(q)),
  users: (params)=> GET('/admin/users?'+new URLSearchParams(params||{}).toString()),
  userCommitments: (id)=> GET('/admin/user-commitments?user_id='+encodeURIComponent(id)),
  orgChart: ()=> GET('/admin/org-chart'),
  salarySlipUsers: (q='')=> GET('/admin/salary-slips/users?q='+encodeURIComponent(q)),
  salarySlipsForUser: (id)=> GET('/admin/users/'+id+'/salary-slips'),
  salarySlipDelete: (id)=> SEND('DELETE','/admin/salary-slips/'+id,{}),
  salarySlipUpload: async (id, fields, file)=>{
    const fd=new FormData();
    Object.entries(fields||{}).forEach(([k,v])=>fd.append(k,String(v??'')));
    fd.append('file',file,file.name||'salary-slip');
    const r=await fetch(API_BASE+'/admin/users/'+id+'/salary-slips',{method:'POST',headers:tok(),body:fd});
    const v=await _readJsonResponse(r); if(!r.ok) throw new Error(v.error||v.message||'Ø®Ø·Ø§ Ø¯Ø± Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒ ÙÛŒØ´');
    _invalidateCache(); return v;
  },
  roles: ()=> GET('/admin/roles'),
  smsCredit: ()=> GET('/admin/sms/credit'),
  smsTest: (mobile,message)=> SEND('POST','/admin/sms/test',{mobile,message}),
  smsTemplates: ()=> GET('/sms/templates'),
  smsDrivers: ()=> GET('/my/sms-drivers'),
  smsSend: (driver_ids,message)=> SEND('POST','/sms/send',{driver_ids,message}),
  smsLog: (from,to,kind,sentBy)=> GET(`/admin/sms-log?from=${from}&to=${to}${kind?`&kind=${kind}`:""}${sentBy?`&sent_by=${sentBy}`:""}`),
  smsRefreshStatus: (from,to)=> SEND('POST',`/admin/sms-log/refresh-status?from=${from}&to=${to}`,{}),
  smsDriversByLine: (lineId)=> GET('/sms/drivers-by-line?line_id='+lineId),
  smsWebLines: ()=> GET('/sms/web/lines'),
  smsWebCapacity: ()=> GET('/sms/web/capacity',{ttl:0,timeoutMs:60000}),
  smsWebStatus: id=>GET('/sms/web/operations/'+encodeURIComponent(id),{ttl:0}),
  smsWebQueue: ()=>GET('/sms/web/operations',{ttl:0}),
  smsWebDetail: id=>GET('/sms/web/operations/'+encodeURIComponent(id)+'/detail',{ttl:0}),
  smsWebEdit: (id,body)=>SEND('PUT','/sms/web/operations/'+encodeURIComponent(id),body),
  smsWebCancel: id=>SEND('POST','/sms/web/operations/'+encodeURIComponent(id)+'/cancel',{}),
  smsWebRetryFailed: (id,body)=>SEND('POST','/sms/web/operations/'+encodeURIComponent(id)+'/retry-failed',body),
  smsWebProcess: async id=>{
    const r=await _fetchWithAuth(API_BASE+'/sms/web/operations/'+encodeURIComponent(id)+'/process',{method:'POST',headers:{'content-type':'application/json'},body:'{}'});
    const v=await _readJsonResponse(r);
    if(!r.ok||!v?.ok)throw new Error(v?.error||v?.message||'Ù¾Ø±Ø¯Ø§Ø²Ø´ ØµÙ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯');
    return v;
  },
  smsWebDrivers: (lineIds=[])=> GET('/sms/web/drivers?line_ids='+encodeURIComponent(lineIds.join(','))),
  smsSendMixed: (driver_ids,mobiles,message,idempotency_key)=> SEND('POST','/sms/web/send',{driver_ids,mobiles,message,idempotency_key}),
  lines: ()=> GET('/admin/lines'),
  expiryPreview: (type,mode,days,lines)=> GET(`/admin/sms-expiry/preview?type=${type}&mode=${mode}&days=${days}${lines?`&lines=${lines}`:""}`),
  expirySample: (type,mode,mobile)=> SEND('POST','/admin/sms-expiry/sample',{type,mode,mobile}),
  expirySend: (type,mode,days,lines)=> SEND('POST','/admin/sms-expiry/send',{type,mode,days,lines}),
  presenceChecks: (from,to,uid)=> GET(`/admin/presence-checks?from=${from}&to=${to}${uid?`&user_id=${uid}`:""}`),
  presenceCheck: (id)=> GET('/admin/presence-checks/'+id),
  presenceExportUrl: (from,to,uid)=> `${API_BASE}/admin/presence-checks/export?from=${from}&to=${to}${uid?`&user_id=${uid}`:""}`,
  presenceViolations: (from,to)=> GET(`/admin/presence-violations?from=${from}&to=${to}`),
  addRole: (obj)=> SEND('POST','/admin/roles',obj),
  updateRole: (id,obj)=> SEND('PUT','/admin/roles/'+id,obj),
  deleteRole: (id)=> SEND('DELETE','/admin/roles/'+id),
  zones: ()=> GET('/admin/zones'),
  lines: ()=> GET('/admin/lines'),
  drivers: (params)=> GET('/admin/drivers?'+new URLSearchParams(params).toString()),
  driverFull: (id)=> GET('/admin/drivers/'+id+'/full'),
  driverPerformance: (nid,year)=> GET('/admin/driver-performance?national_id='+encodeURIComponent(nid)+'&year='+year),
  driverNotices: (nid)=> GET('/admin/driver-notices?national_id='+encodeURIComponent(nid)),
  deleteDriverNotice: (id)=> SEND('DELETE','/admin/driver-notices/'+id,{}),
  driverNoticesExportUrl: (nid)=> API_BASE+'/admin/driver-notices/export?national_id='+encodeURIComponent(nid),
  driverSms: (id)=> GET('/drivers/'+id+'/sms'),
  customFields: ()=> GET('/admin/custom-fields'),
  addCustomField: (b)=> SEND('POST','/admin/custom-fields',b),
  updCustomField: (id,b)=> SEND('PUT','/admin/custom-fields/'+id,b),
  delCustomField: (id)=> SEND('DELETE','/admin/custom-fields/'+id),
  userCustomValues: (id)=> GET('/admin/users/'+id+'/custom-values'),
  saveUserCustomValues: (id,values)=> SEND('POST','/admin/users/'+id+'/custom-values',{values}),
  roleAppItems: ()=> GET('/admin/role-app-items'),
  saveRoleAppItems: (config)=> SEND('POST','/admin/role-app-items',{config}),
  maintenanceStatus: ()=> GET('/admin/maintenance'),
  saveMaintenance: (cfg)=> SEND('POST','/admin/maintenance',cfg),
  adminOutages: (qs)=> GET('/admin/outages'+(qs||"")),
  usersExportUrl: ()=> `${API_BASE}/admin/users/export`,
  outagesExportUrl: (qs)=> `${API_BASE}/admin/outages/export`+(qs||""),
  formsAll: ()=> GET('/admin/forms?all=1'),
  updForm: (id,b)=> SEND('PUT','/admin/forms/'+id,b),
  delForm: (id)=> SEND('DELETE','/admin/forms/'+id,{}),
  formSubs: (id)=> GET('/admin/forms/'+id+'/submissions'),
  formExportUrl: (id)=> `${API_BASE}/admin/forms/${id}/export`,
  updateDriver: (id,b)=> SEND('PUT','/admin/drivers/'+id,b),
  deleteDriver: (id)=> SEND('DELETE','/admin/drivers/'+id),
  adminSetPhoto: (id,photo)=> SEND('POST','/admin/users/'+id+'/photo',{photo}),
  adminSetSignature: (id,signature_data)=> SEND('POST','/admin/users/'+id+'/signature',{signature_data}),
  invItemTypes: ()=> GET('/admin/inventory/item-types'),
  invAddItemType: (b)=> SEND('POST','/admin/inventory/item-types',b),
  invUpdItemType: (id,b)=> SEND('PUT','/admin/inventory/item-types/'+id,b),
  invAssign: (b)=> SEND('POST','/admin/inventory/assign',b),
  invLedger: (qs)=> GET('/admin/inventory/ledger'+(qs||"")),
  invExportUrl: (qs)=> `${API_BASE}/admin/inventory/export`+(qs||""),
  userSessions: (id)=> GET('/admin/users/'+id+'/sessions'),
  bills: ()=> GET('/admin/bills'),
  reports: ()=> GET('/reports?per=20').then(d=>Array.isArray(d)?d:(d.items||[])),
  logs: ()=> GET('/admin/logs'),
  live: (shiftOnly)=> GET('/locations/live'+(shiftOnly?'?shift_only=1':''),{timeoutMs:20000}),
  track: (uid,from,to)=> GET(`/locations/track?user_id=${uid}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`),
  appVersion: ()=> GET('/app/version'),
  presentStats: ()=> GET('/admin/present-stats'),
  stationExits: (since)=> GET('/admin/station-exits'+(since?('?since='+encodeURIComponent(since)):'')),
  noticeReasons: ()=> GET('/notice-reasons'),
  checklist: ()=> GET('/checklist/template'),
  settings: (opts)=> GET('/admin/settings',opts),
  publicSettings: ()=> GET('/settings/public'),
  report: (type,from,to,q,cursor,lineId)=> GET('/admin/report?'+new URLSearchParams({type,from:from||'',to:to||'',q:q||'',batch:'1',...(lineId?{line_id:String(lineId)}:{}),...(cursor?{before_id:String(cursor.id),...(cursor.date?{before_date:cursor.date}:{})}:{})}),{ttl:0}),
  userLines: (id)=> GET('/admin/users/'+id+'/lines'),
  createUser: (u)=> SEND('POST','/admin/users',u),
  updateUser: (id,b)=> SEND('PUT','/admin/users/'+id,b),
  lineIdents: (lineId)=> GET('/admin/lines/'+lineId+'/idents'),
  setLineMethods: (lineId,methods)=> SEND('PUT','/admin/lines/'+lineId+'/checkin-methods',{methods}),
  addLineIdent: (lineId,b)=> SEND('POST','/admin/lines/'+lineId+'/idents',b),
  delLineIdent: (id)=> SEND('DELETE','/admin/line-idents/'+id,{}),
  userManagers: (id)=> GET('/admin/users/'+id+'/managers'),
  setUserManagers: (id,manager_ids)=> SEND('PUT','/admin/users/'+id+'/managers',{manager_ids}),
  shifts: ()=> GET('/admin/shifts'),
  shift: (id)=> GET('/admin/shifts/'+id),
  saveShift: (b)=> SEND('POST','/admin/shifts',b),
  updateShift: (id,b)=> SEND('PUT','/admin/shifts/'+id,b),
  delShift: (id)=> SEND('DELETE','/admin/shifts/'+id,{}),
  saveShiftDays: (id,days,deleted_dates=[])=> SEND('POST','/admin/shifts/'+id+'/days',{days,deleted_dates}),
  userShifts: ()=> GET('/admin/user-shifts'),
  setUserShift: (b)=> SEND('POST','/admin/user-shifts',b),
  delUserShift: (uid)=> SEND('DELETE','/admin/user-shifts/'+uid,{}),
  holidays: ()=> GET('/admin/holidays'),
  addHolidays: (items)=> SEND('POST','/admin/holidays',{items}),
  delHoliday: (jdate)=> SEND('DELETE','/admin/holidays/'+jdate,{}),
  fetchHolidays: (year,month)=> SEND('POST','/admin/holidays/fetch',{year,month}),
  shiftReport: (year,month)=> GET('/admin/shift-report?year='+year+'&month='+month),
  attendanceReport: (userId,from,to)=> {
    const rawId = userId && typeof userId === 'object' ? userId.id : userId;
    const numericId = Number(rawId);
    if(!Number.isSafeInteger(numericId) || numericId <= 0) return Promise.reject(new Error('Ø´Ù†Ø§Ø³Ù‡ Ù¾Ø±Ø³Ù†Ù„ Ù…Ø¹ØªØ¨Ø± Ù†ÛŒØ³ØªØ› Ù„Ø·ÙØ§Ù‹ Ø´Ø®Øµ Ø±Ø§ Ø¯ÙˆØ¨Ø§Ø±Ù‡ Ø§Ù†ØªØ®Ø§Ø¨ Ú©Ù†ÛŒØ¯.'));
    return GET('/admin/attendance-report?user_id='+encodeURIComponent(String(numericId))+'&from='+encodeURIComponent(from)+'&to='+encodeURIComponent(to));
  },
  attendanceSurplusConvert: (body)=> SEND('POST','/admin/attendance-surplus/convert',body),
  attendanceSurplusReset: (body)=> SEND('POST','/admin/attendance-surplus/reset',body),
  ruleEngineRoles: ()=> GET('/admin/rule-engine/roles'),
  saveRuleEngineRole: (roleKey,body)=> SEND('PUT','/admin/rule-engine/roles/'+encodeURIComponent(roleKey),body),
  attendanceRejectLogs: (qs)=> GET('/admin/attendance-reject-logs'+(qs||'')),
  shiftPlanningDiagnostics: ()=> GET('/admin/shift-planning/diagnostics'),
  attendanceRecalculate: (body)=> SEND('POST','/admin/attendance/recalculate',body),
  autoCloseOpenSessions: (body)=> SEND('POST','/admin/attendance/auto-close-open-sessions',body),
  userRuleOverrides: (userId)=> GET('/admin/rule-engine/user-overrides'+(userId?('?user_id='+encodeURIComponent(userId)):'')),
  saveUserRuleOverride: (userId,body)=> SEND('PUT','/admin/rule-engine/user-overrides/'+encodeURIComponent(userId),body),
  deleteUserRuleOverride: (userId)=> SEND('DELETE','/admin/rule-engine/user-overrides/'+encodeURIComponent(userId),{}),
  shiftAssignmentAudit: (userId)=> GET('/admin/shift-assignment-audit'+(userId?('?user_id='+encodeURIComponent(userId)):'')),
  attendancePunchEdit: (id,body)=> SEND('PUT','/admin/attendance-punch/'+id,body),
  attendancePunchDelete: (id)=> SEND('DELETE','/admin/attendance-punch/'+id),
  attendancePunchAdd: (body)=> SEND('POST','/admin/attendance-punch',body),
  adminRequestCreate: (body)=> SEND('POST','/admin/requests',body),
  adminRequests: (qs)=> GET('/admin/requests'+(qs||'')),
  plateTrainingStatus: ()=> GET('/admin/plate-training/status'),
  plateTrainingSamples: (qs)=> GET('/admin/plate-training/samples'+(qs||'')),
  plateTrainingReview: (id,body)=> SEND('POST','/admin/plate-training/samples/'+id+'/review',body),
  adminRequests: (qs)=> GET('/admin/requests'+(qs||"")),
  adminRequestDecision: (id,body)=> SEND('POST','/admin/requests/'+id+'/decision',body),
  adminRequestEdit: (id,body)=> SEND('PUT','/admin/requests/'+id,body),
  adminRequestDelete: (id)=> SEND('DELETE','/admin/requests/'+id,{}),
  userLeaveBalance: (id)=> GET('/admin/users/'+id+'/leave-balance'),
  leaveBalanceInitList: ()=> GET('/admin/leave-balance-init'),
  leaveBalanceInitSave: (items)=> SEND('POST','/admin/leave-balance-init',{items}),
  workDashboard: (year,month)=> GET('/admin/work-dashboard'+(year?('?year='+year+'&month='+month):"")),
  liveStaffDashboard: ()=> GET('/admin/live-staff-dashboard',{timeoutMs:20000}),
  userPayroll: (id)=> GET('/admin/users/'+id+'/payroll'),
  saveUserPayroll: (id,b)=> SEND('POST','/admin/users/'+id+'/payroll',b),
  userPayslip: (id,year,month)=> GET('/admin/users/'+id+'/payslip?year='+year+'&month='+month),
  payrollExportUrl: (year,month)=> `${API_BASE}/admin/payroll/export?year=${year}&month=${month}`,
  seedHolidays1404: ()=> SEND('POST','/admin/holidays/seed-1404',{}),
  seedHolidays1405: ()=> SEND('POST','/admin/holidays/seed-1405',{}),
  birthdayTest: (user_id)=> SEND('POST','/admin/birthday/test',{user_id}),
  baleSubscribers: ()=> GET('/admin/bale/subscribers'),
  baleLog: ()=> GET('/admin/bale/log'),
  baleTest: (mobile,message)=> SEND('POST','/admin/bale/test',{mobile,message}),
  baleMenuItems: ()=> GET('/admin/bale/menu-items'),
  baleMenuSave: (item)=> item.id ? SEND('PUT','/admin/bale/menu-items/'+item.id,item) : SEND('POST','/admin/bale/menu-items',item),
  baleMenuDelete: (id)=> SEND('DELETE','/admin/bale/menu-items/'+id,{}),
  baleReplies: ()=> GET('/admin/bale/custom-replies'),
  baleReplySave: (item)=> item.id ? SEND('PUT','/admin/bale/custom-replies/'+item.id,item) : SEND('POST','/admin/bale/custom-replies',item),
  baleReplyDelete: (id)=> SEND('DELETE','/admin/bale/custom-replies/'+id,{}),
  baleForms: ()=> GET('/admin/bale/forms'),
  baleFormSave: (item)=> item.id ? SEND('PUT','/admin/bale/forms/'+item.id,item) : SEND('POST','/admin/bale/forms',item),
  baleFormDelete: (id)=> SEND('DELETE','/admin/bale/forms/'+id,{}),
  baleSubmissions: (status)=> GET('/admin/bale/form-submissions'+(status?('?status='+encodeURIComponent(status)):'')),
  baleSubmissionReview: (id,body)=> SEND('POST','/admin/bale/form-submissions/'+id+'/review',body),
  baleEvents: ()=> GET('/admin/bale/events'),
  messengerSubscribers: (platform)=> GET('/admin/messengers/'+platform+'/subscribers'),
  messengerLog: (platform)=> GET('/admin/messengers/'+platform+'/log'),
  messengerTest: (platform,mobile,text)=> SEND('POST','/admin/messengers/'+platform+'/test',{mobile,text}),
  messengerMenuItems: (platform)=> GET('/admin/messengers/'+platform+'/menu-items'),
  messengerMenuSave: (platform,item)=> item.id ? SEND('PUT','/admin/messengers/'+platform+'/menu-items/'+item.id,item) : SEND('POST','/admin/messengers/'+platform+'/menu-items',item),
  messengerMenuDelete: (platform,id)=> SEND('DELETE','/admin/messengers/'+platform+'/menu-items/'+id,{}),
  messengerReplies: (platform)=> GET('/admin/messengers/'+platform+'/custom-replies'),
  messengerReplySave: (platform,item)=> item.id ? SEND('PUT','/admin/messengers/'+platform+'/custom-replies/'+item.id,item) : SEND('POST','/admin/messengers/'+platform+'/custom-replies',item),
  messengerReplyDelete: (platform,id)=> SEND('DELETE','/admin/messengers/'+platform+'/custom-replies/'+id,{}),
  messengerForms: (platform)=> GET('/admin/messengers/'+platform+'/forms'),
  messengerFormSave: (platform,item)=> item.id ? SEND('PUT','/admin/messengers/'+platform+'/forms/'+item.id,item) : SEND('POST','/admin/messengers/'+platform+'/forms',item),
  messengerFormDelete: (platform,id)=> SEND('DELETE','/admin/messengers/'+platform+'/forms/'+id,{}),
  messengerSubmissions: (platform,status)=> GET('/admin/messengers/'+platform+'/form-submissions'+(status?('?status='+encodeURIComponent(status)):'')),
  messengerSubmissionReview: (platform,id,body)=> SEND('POST','/admin/messengers/'+platform+'/form-submissions/'+id+'/review',body),
  messengerEvents: (platform)=> GET('/admin/messengers/'+platform+'/events'),
  messengerRegisterWebhook: (platform)=> SEND('POST','/admin/messengers/'+platform+'/register-webhook',{}),
  messengerSendBulk: (platform,target,text)=> SEND('POST','/admin/messengers/'+platform+'/send',{target,text}),
  messengerSendManual: (mobiles,message)=> SEND('POST','/messengers/send-group',{mobiles,message}),
  messengerInvite: (mobiles,text)=> SEND('POST','/admin/messengers/invite',{mobiles,text}),
  staffAttendance: (from,to)=> GET('/admin/staff-attendance?from='+from+'&to='+to),
  setOrg: (id,b)=> SEND('PUT','/admin/users/'+id+'/org',b),
  assignLines: (id,ids)=> SEND('PUT','/admin/users/'+id+'/lines',{line_ids:ids}),
  assignCheckinLines: (id,ids)=> SEND('PUT','/admin/users/'+id+'/checkin-lines',{line_ids:ids}),
  revokeDevice: (id,type)=> SEND('POST','/admin/users/'+id+'/revoke-device',type?{device_type:type}:{}),
  deleteUser: (id)=> SEND('DELETE','/admin/users/'+id),
  resetPassword: (id,password)=> SEND('POST','/admin/users/'+id+'/reset-password',{password}),
  createZone: (name,parentId=null,requiresSubstitute=false,workflow={})=> SEND('POST','/admin/zones',{name,parent_id:parentId,leave_requires_substitute:requiresSubstitute,...workflow}),
  updateZone: (id,name,parentId,requiresSubstitute)=> SEND('PUT','/admin/zones/'+id,{name,...(parentId===undefined?{}:{parent_id:parentId}),...(requiresSubstitute===undefined?{}:{leave_requires_substitute:requiresSubstitute})}),
  zoneLeaders: (id,fields)=>SEND('PUT','/admin/zones/'+id+'/leaders',fields),
  zoneWorkflow: (id,fields)=>SEND('PUT','/admin/zones/'+id+'/workflow',fields),
  zoneWorkflowAudit: ()=>GET('/admin/zones/workflow-audit',{ttl:0}),
  deleteZone: (id)=> SEND('DELETE','/admin/zones/'+id,{}),
  addReason: (title)=> SEND('POST','/admin/notice-reasons',{title}),
  delReason: (id)=> SEND('DELETE','/admin/notice-reasons/'+id),
  saveChecklist: (title,items)=> SEND('POST','/admin/checklist-templates',{title,items}),
  reportSubjects: ()=> GET('/admin/report-subjects'),
  addReportSubject: (title)=> SEND('POST','/admin/report-subjects',{title}),
  delReportSubject: (id)=> SEND('DELETE','/admin/report-subjects/'+id,{}),
  saveSettings: (obj)=> SEND('PUT','/admin/settings',obj),
  reportAction: (id,b)=> SEND('POST','/reports/'+id+'/action',b),
  reportDetail: (id)=> GET('/reports/'+id),
  officialVisits: (official,from,to)=> GET(`/admin/official-visits?official=${official||''}&from=${from||''}&to=${to||''}`),
  officialChart: ()=> GET('/admin/official-visits/chart'),
  geofences: ()=> GET('/geofences'),
  createGeofence: (g)=> SEND('POST','/admin/geofences',g),
  createLine: (l)=> SEND('POST','/admin/lines',l),
  userLeaderboard: ()=> GET('/admin/user-leaderboard'),
  topWorkers: ()=> GET('/admin/top-workers'),
  usersLite: (attendanceSearch=false)=> GET('/admin/users-lite'+(attendanceSearch?'?attendance_search=1':'')),
  userActivity: (uid,date)=> GET('/admin/user-activity?user_id='+uid+'&date='+date),
  presence: ()=> GET('/admin/presence'),
  driversSearch: (q)=> GET('/admin/drivers-search?q='+encodeURIComponent(q)),
  deleteGeofence: (id)=> SEND('DELETE','/admin/geofences/'+id),
  messages: ()=> GET('/admin/messages'),
  sendMessage: (m)=> SEND('POST','/admin/messages',m),
  rolePerms: ()=> GET('/admin/settings').then(s=>s.role_perms||{}),
  cleanupAttachments: ()=> SEND('POST','/admin/cleanup-attachments',{}),
  receipts: (id)=> GET('/admin/messages/'+id+'/receipts'),
  importExcel: async (kind,file)=>{ const fd=new FormData(); fd.append('file',file);
    return withExcelImportRequest(3600000,async()=>{
      const r=await _fetchWithAuth(API_BASE+'/admin/import/'+kind,{method:'POST',body:fd});
      const v=await _readJsonResponse(r);if(!r.ok||v?.ok!==true)throw new Error(v?.error||v?.message||'Ø®Ø·Ø§ Ø¯Ø± Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒ ÙØ§ÛŒÙ„');
      _invalidateCache();return v;
    }); },
};

// ØªØ¨Ø¯ÛŒÙ„ ØªØ§Ø±ÛŒØ® Ù…ÛŒÙ„Ø§Ø¯ÛŒ Ø°Ø®ÛŒØ±Ù‡â€ŒØ´Ø¯Ù‡ Ø¨Ù‡ Ù†Ù…Ø§ÛŒØ´ Ø´Ù…Ø³ÛŒ
// ÙØ´Ø±Ø¯Ù‡â€ŒØ³Ø§Ø²ÛŒ Ø®ÙˆØ¯Ú©Ø§Ø± Ø¹Ú©Ø³ Ù‚Ø¨Ù„ Ø§Ø² Ø¢Ù¾Ù„ÙˆØ¯ (Ú©Ø§Ù‡Ø´ Ø§Ø¨Ø¹Ø§Ø¯ Ùˆ Ú©ÛŒÙÛŒØª)
async function compressImage(file, maxDim=1280, quality=0.6){
  if(!file || !file.type || file.type.indexOf('image/')!==0) return await fileToDataUrl(file);
  const dataUrl=await fileToDataUrl(file);
  return await new Promise(res=>{ const img=new Image(); img.onload=()=>{ let {width:w,height:h}=img;
    if(w>h && w>maxDim){ h=Math.round(h*maxDim/w); w=maxDim; } else if(h>maxDim){ w=Math.round(w*maxDim/h); h=maxDim; }
    const cv=document.createElement('canvas'); cv.width=w; cv.height=h; cv.getContext('2d').drawImage(img,0,0,w,h);
    res(cv.toDataURL('image/jpeg',quality)); }; img.onerror=()=>res(dataUrl); img.src=dataUrl; });
}
function fileToDataUrl(file){ return new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(file); }); }
// ---- Ø§Ø¨Ø²Ø§Ø± ØªØ§Ø±ÛŒØ® Ø´Ù…Ø³ÛŒ (ØªØ¨Ø¯ÛŒÙ„ + Ø§Ù†ØªØ®Ø§Ø¨Ú¯Ø±) ----
function gregToJalali(gy,gm,gd){ const g_d_m=[0,31,59,90,120,151,181,212,243,273,304,334];
  let jy=(gy<=1600)?0:979; gy-=(gy<=1600)?621:1600;
  let gy2=(gm>2)?(gy+1):gy;
  let days=(365*gy)+Math.floor((gy2+3)/4)-Math.floor((gy2+99)/100)+Math.floor((gy2+399)/400)-80+gd+g_d_m[gm-1];
  jy+=33*Math.floor(days/12053); days%=12053; jy+=4*Math.floor(days/1461); days%=1461;
  if(days>365){ jy+=Math.floor((days-1)/365); days=(days-1)%365; }
  const jm=(days<186)?1+Math.floor(days/31):7+Math.floor((days-186)/30);
  const jd=1+((days<186)?(days%31):((days-186)%30)); return [jy,jm,jd]; }
function jalaliToGreg(jy,jm,jd){ jy=+jy; jm=+jm; jd=+jd;
  let gy=(jy<=979)?621:1600; jy-=(jy<=979)?0:979;
  let days=(365*jy)+(Math.floor(jy/33)*8)+Math.floor(((jy%33)+3)/4)+78+jd+((jm<7)?(jm-1)*31:((jm-7)*30)+186);
  gy+=400*Math.floor(days/146097); days%=146097;
  if(days>36524){ gy+=100*Math.floor(--days/36524); days%=36524; if(days>=365)days++; }
  gy+=4*Math.floor(days/1461); days%=1461;
  if(days>365){ gy+=Math.floor((days-1)/365); days=(days-1)%365; }
  let gd=days+1; const sal_a=[0,31,((gy%4===0&&gy%100!==0)||gy%400===0)?29:28,31,30,31,30,31,31,30,31,30,31];
  let gm=0; for(gm=1;gm<=12;gm++){ if(gd<=sal_a[gm])break; gd-=sal_a[gm]; }
  return [gy,gm,gd]; }
const J_MONTHS=["ÙØ±ÙˆØ±Ø¯ÛŒÙ†","Ø§Ø±Ø¯ÛŒØ¨Ù‡Ø´Øª","Ø®Ø±Ø¯Ø§Ø¯","ØªÛŒØ±","Ù…Ø±Ø¯Ø§Ø¯","Ø´Ù‡Ø±ÛŒÙˆØ±","Ù…Ù‡Ø±","Ø¢Ø¨Ø§Ù†","Ø¢Ø°Ø±","Ø¯ÛŒ","Ø¨Ù‡Ù…Ù†","Ø§Ø³ÙÙ†Ø¯"];
function todayJ(){ const n=new Date(); return gregToJalali(n.getFullYear(),n.getMonth()+1,n.getDate()); }
function previousJalaliDay(parts){ const [gy,gm,gd]=jalaliToGreg(...parts); const date=new Date(gy,gm-1,gd,12); date.setDate(date.getDate()-1); return gregToJalali(date.getFullYear(),date.getMonth()+1,date.getDate()); }
function todayJStr(){ const [y,m,d]=todayJ(); return `${y}/${String(m).padStart(2,"0")}/${String(d).padStart(2,"0")}`; }
function isoFromJ(jy,jm,jd){ const [gy,gm,gd]=jalaliToGreg(jy,jm,jd); return `${gy}-${String(gm).padStart(2,"0")}-${String(gd).padStart(2,"0")}`; }
function jLabel(iso){ if(!iso)return""; const [y,m,d]=iso.split("-").map(Number); const [jy,jm,jd]=gregToJalali(y,m,d); return `${jy}/${String(jm).padStart(2,"0")}/${String(jd).padStart(2,"0")}`; }
function seniorityLabel(iso){ if(!iso)return""; const d=new Date(String(iso).replace(' ','T')); if(isNaN(d))return""; const now=new Date(); let mo=(now.getFullYear()-d.getFullYear())*12+(now.getMonth()-d.getMonth()); if(now.getDate()<d.getDate())mo--; if(mo<0)return"ØªØ§Ø±ÛŒØ® Ù†Ø§Ù…Ø¹ØªØ¨Ø±"; const y=Math.floor(mo/12),m=mo%12; return `Ø³Ù†ÙˆØ§Øª: ${fa(y)} Ø³Ø§Ù„ Ùˆ ${fa(m)} Ù…Ø§Ù‡`; }
/* KHATYAR_REACT_JDATE_V2 */
function JDate({value,onChange,placeholder,jalali,yearFrom,yearTo,portal=false}){
  const [open,setOpen]=useState(false);
  const triggerRef=useRef(null);
  const [popupStyle,setPopupStyle]=useState(null);
  useEffect(()=>{
    if(!open||!portal)return;
    const position=()=>{
      const rect=triggerRef.current?.getBoundingClientRect();
      if(!rect)return;
      const width=Math.min(330,window.innerWidth-24);
      const left=Math.max(12,Math.min(rect.right-width,window.innerWidth-width-12));
      const below=window.innerHeight-rect.bottom-12;
      const above=rect.top-12;
      const placeAbove=below<380&&above>below;
      // The inline calendar defaults to right:0. Clear that anchor when portaled;
      // otherwise RTL layout ignores `left` and pins the popup to the viewport edge.
      setPopupStyle({position:'fixed',right:'auto',left,top:placeAbove?'auto':rect.bottom+7,bottom:placeAbove?window.innerHeight-rect.top+7:'auto',width,maxHeight:Math.max(180,(placeAbove?above:below)-9),overflowY:'auto',zIndex:2147483000});
    };
    position();
    window.addEventListener('resize',position);
    window.addEventListener('scroll',position,true);
    return ()=>{window.removeEventListener('resize',position);window.removeEventListener('scroll',position,true);};
  },[open,portal]);
  const parse=()=>{
    const raw=String(value||'').trim();
    if(!raw)return null;
    const sep=raw.includes('/')?'/':'-';
    const p=raw.split(sep).map(Number);
    if(p.length<3||p.some(v=>!Number.isFinite(v)||v<=0))return null;
    return jalali?p:gregToJalali(p[0],p[1],p[2]);
  };
  const selected=parse();
  const initial=selected?{y:selected[0],m:selected[1]}:(()=>{const t=todayJ();return{y:t[0],m:t[1]};})();
  const [view,setView]=useState(initial);
  useEffect(()=>{const p=parse();if(p)setView({y:p[0],m:p[1]});},[value,jalali]);
  const daysIn=(y,m)=>{
    const a=jalaliToGreg(y,m,1), b=jalaliToGreg(m===12?y+1:y,m===12?1:m+1,1);
    return a&&b?Math.round((Date.UTC(b[0],b[1]-1,b[2])-Date.UTC(a[0],a[1]-1,a[2]))/86400000):(m<=6?31:(m<=11?30:29));
  };
  const firstWeekday=(y,m)=>{
    const g=jalaliToGreg(y,m,1);
    return g?((new Date(Date.UTC(g[0],g[1]-1,g[2],12)).getUTCDay()+1)%7):0;
  };
  const [ty,tm,td]=todayJ();
  const yf=yearFrom||Math.max(1200,ty-80), yt=yearTo||ty+20;
  const years=[];for(let y=yt;y>=yf;y--)years.push(y);
  const monthLen=daysIn(view.y,view.m), first=firstWeekday(view.y,view.m), cells=[];
  for(let i=0;i<first;i++)cells.push(<span key={'e'+i} style={{height:36}}/>);
  const emit=(y,m,d)=>onChange(jalali?`${y}/${String(m).padStart(2,'0')}/${String(d).padStart(2,'0')}`:isoFromJ(y,m,d));
  for(let d=1;d<=monthLen;d++){
    const sel=!!selected&&selected[0]===view.y&&selected[1]===view.m&&selected[2]===d;
    const tod=ty===view.y&&tm===view.m&&td===d;
    cells.push(<button key={d} type="button" className={sel?"btn p":"btn g"} style={{height:36,padding:0,fontSize:11,fontWeight:sel||tod?800:500,boxShadow:tod?'inset 0 0 0 1.5px var(--brand)':'none'}} onClick={()=>{emit(view.y,view.m,d);setOpen(false);}}>{fa(d)}</button>);
  }
  const shift=(delta)=>{let y=view.y,m=view.m+delta;if(m<1){m=12;y--}if(m>12){m=1;y++}if(y>=yf&&y<=yt)setView({y,m});};
  const label=()=>selected?faPlain(`${selected[0]}/${String(selected[1]).padStart(2,'0')}/${String(selected[2]).padStart(2,'0')}`):'';
  const calendar=open&&<div style={{position:'absolute',zIndex:2147483000,background:'#fff',border:'1px solid var(--line)',borderRadius:16,padding:12,boxShadow:'0 18px 50px rgba(0,0,0,.18)',top:'calc(100% + 7px)',right:0,width:330,direction:'rtl',...(portal?popupStyle||{visibility:'hidden'}:{})}}>
      <div style={{display:'grid',gridTemplateColumns:'36px 1fr 36px',gap:6,alignItems:'center',marginBottom:8}}><button type="button" className="btn g" onClick={()=>shift(-1)}>â€¹</button><div style={{display:'flex',gap:6,justifyContent:'center'}}><select className="input" value={view.m} onChange={e=>setView(v=>({...v,m:+e.target.value}))} style={{padding:'6px 8px',fontSize:11,maxWidth:120}}>{J_MONTHS.map((m,i)=><option key={i+1} value={i+1}>{m}</option>)}</select><select className="input" value={view.y} onChange={e=>setView(v=>({...v,y:+e.target.value}))} style={{padding:'6px 8px',fontSize:11,maxWidth:90}}>{years.map(y=><option key={y} value={y}>{fa(y)}</option>)}</select></div><button type="button" className="btn g" onClick={()=>shift(1)}>â€º</button></div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:3,marginBottom:5}}>{['Ø´','ÛŒ','Ø¯','Ø³','Ú†','Ù¾','Ø¬'].map(x=><span key={x} style={{textAlign:'center',fontSize:10,fontWeight:800,color:'var(--muted)'}}>{x}</span>)}</div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:3}}>{cells}</div>
      <div style={{display:'flex',justifyContent:'space-between',marginTop:9,paddingTop:9,borderTop:'1px solid var(--line)'}}><button type="button" className="btn g" onClick={()=>{emit(ty,tm,td);setView({y:ty,m:tm});setOpen(false);}}>Ø§Ù…Ø±ÙˆØ²</button><button type="button" className="btn t" onClick={()=>setOpen(false)}>Ø¨Ø³ØªÙ†</button></div>
    </div>;
  return <span ref={triggerRef} style={{position:'relative',display:'inline-block',width:'100%',minWidth:0}}>
    <input className="input" readOnly value={label()} placeholder={placeholder||'ØªØ§Ø±ÛŒØ®'} onClick={()=>setOpen(v=>!v)} style={{cursor:'pointer',maxWidth:150,width:'100%'}}/>
    {value&&<button type="button" onClick={()=>onChange('')} style={{position:'absolute',left:6,top:8,background:'none',border:0,cursor:'pointer',color:'var(--muted)',zIndex:2}}>âœ•</button>}
    {portal&&typeof document!=='undefined'&&ReactDOM?.createPortal?ReactDOM.createPortal(calendar,document.body):calendar}
  </span>;
}
function _g2j(gy,gm,gd){
  const gdm=[0,31,59,90,120,151,181,212,243,273,304,334], gy2=gm>2?gy+1:gy;
  let days=355666+365*gy+Math.floor((gy2+3)/4)-Math.floor((gy2+99)/100)+Math.floor((gy2+399)/400)+gd+gdm[gm-1];
  let jy=-1595+33*Math.floor(days/12053); days%=12053; jy+=4*Math.floor(days/1461); days%=1461;
  if(days>365){jy+=Math.floor((days-1)/365);days=(days-1)%365;}
  let jm,jd; if(days<186){jm=1+Math.floor(days/31);jd=1+days%31;}else{jm=7+Math.floor((days-186)/30);jd=1+(days-186)%30;}
  return [jy,jm,jd];
}
function _p2(n){return String(n).padStart(2,'0');}
function fj(s){
  if(!s)return '';
  try{
    const raw=String(s).trim(), m=raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{1,2}))?/);
    let Y,M,D,h=0,mi=0;
    const hasZone=/(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw);
    if(m&&!hasZone){Y=+m[1];M=+m[2];D=+m[3];h=+(m[4]||0);mi=+(m[5]||0);}
    else{const d=new Date(raw.replace(' ','T'));if(isNaN(d))return raw;const t=new Date(d.getTime()+210*60000);Y=t.getUTCFullYear();M=t.getUTCMonth()+1;D=t.getUTCDate();h=t.getUTCHours();mi=t.getUTCMinutes();}
    const j=_g2j(Y,M,D); return faPlain(`${j[0]}/${_p2(j[1])}/${_p2(j[2])} ${_p2(h)}:${_p2(mi)}`);
  }catch(e){return String(s);}
}

function faDate(value){
  if(value===null||value===undefined||value==='') return 'â€”';
  try { return fj(value) || 'â€”'; } catch(e) { return String(value||'â€”'); }
}
function faTime(value){
  if(value===null||value===undefined||value==='') return "â€”";
  try{
    const raw=String(value).trim();
    const timeOnly=raw.match(/(?:^|\s|T)(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if(timeOnly) return faPlain(String(timeOnly[1]).padStart(2,'0')+':'+timeOnly[2]);
    const d=new Date(raw.replace(' ','T'));
    if(!isNaN(d.getTime())) return faPlain(d.toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit',hour12:false}));
    return faPlain(raw);
  }catch(e){ return "â€”"; }
}

const STATUS_FA={sent:"Ø§Ø±Ø³Ø§Ù„â€ŒØ´Ø¯Ù‡",seen:"Ø¯ÛŒØ¯Ù‡â€ŒØ´Ø¯Ù‡",answered:"Ù¾Ø§Ø³Ø®â€ŒØ¯Ø§Ø¯Ù‡â€ŒØ´Ø¯Ù‡",forwarded:"Ø§Ø±Ø¬Ø§Ø¹â€ŒØ´Ø¯Ù‡",closed:"Ø¨Ø³ØªÙ‡â€ŒØ´Ø¯Ù‡"};
const badgeCls=s=>s==="answered"?"b-ok":s==="forwarded"?"b-no":"b-w";
const fa=n=>{ const x=Number(n); return Number.isFinite(x)?x.toLocaleString("fa"):"â€”"; };
const faPlain=n=>(n===null||n===undefined)?"":String(n).replace(/[0-9]/g,d=>"Û°Û±Û²Û³Û´ÛµÛ¶Û·Û¸Û¹"[+d]);
const onlyDigits=v=>String(v||"").replace(/[Û°-Û¹]/g,d=>String("Û°Û±Û²Û³Û´ÛµÛ¶Û·Û¸Û¹".indexOf(d))).replace(/[Ù -Ù©]/g,d=>String("Ù Ù¡Ù¢Ù£Ù¤Ù¥Ù¦Ù§Ù¨Ù©".indexOf(d))).replace(/\D/g,"");

// Ù‡ÙˆÚ© ØµÙØ­Ù‡â€ŒØ¨Ù†Ø¯ÛŒ Ø³Ù…Øªâ€ŒÚ©Ù„Ø§ÛŒÙ†Øª: Ù¾ÛŒØ´â€ŒÙØ±Ø¶ Û±Û° Ø¢ÛŒØªÙ…ØŒ Ù‚Ø§Ø¨Ù„ ØªÙ†Ø¸ÛŒÙ…ØŒ Ø¨Ø§ Ù‚Ø¨Ù„ÛŒ/Ø¨Ø¹Ø¯ÛŒ
function usePager(items, initial){
  const [page,setPage]=useState(1); const [per,setPer]=useState(initial||10);
  const arr=Array.isArray(items)?items:[];
  const total=arr.length; const pages=Math.max(1,Math.ceil(total/per));
  const cur=Math.min(page,pages);
  const slice=arr.slice((cur-1)*per, cur*per);
  const Pager=()=> total===0 ? null : (
    <div className="row" style={{gap:8,justifyContent:"center",alignItems:"center",marginTop:12,flexWrap:"wrap"}}>
      <button className="btn g" disabled={cur<=1} onClick={()=>setPage(cur-1)}>Ù‚Ø¨Ù„ÛŒ</button>
      <span style={{alignSelf:"center"}}>ØµÙØ­Ù‡Ù” {fa(cur)} Ø§Ø² {fa(pages)} Â· Ù…Ø¬Ù…ÙˆØ¹ {fa(total)}</span>
      <button className="btn g" disabled={cur>=pages} onClick={()=>setPage(cur+1)}>Ø¨Ø¹Ø¯ÛŒ</button>
      <span style={{color:"var(--muted)",fontSize:12}}>ØªØ¹Ø¯Ø§Ø¯ Ø¯Ø± ØµÙØ­Ù‡:</span>
      <select className="input" style={{maxWidth:80}} value={per} onChange={e=>{setPer(+e.target.value);setPage(1);}}>
        <option value={10}>Û±Û°</option><option value={25}>Û²Ûµ</option><option value={50}>ÛµÛ°</option><option value={100}>Û±Û°Û°</option></select>
    </div>);
  return {slice,Pager,setPage};
}

function LiveStaffDashboard(){
  const [live,setLive]=useState(null); const [tab,setTab]=useState("present");
  const [loadError,setLoadError]=useState("");
  const [refreshing,setRefreshing]=useState(false);
  const [selectedStatus,setSelectedStatus]=useState(null);
  const [modalSearch,setModalSearch]=useState("");
  const [lastUpdated,setLastUpdated]=useState(null);
  const requestRef=useRef(false);
  const load=()=>{
    if(requestRef.current)return;
    requestRef.current=true;setRefreshing(true);
    return db.liveStaffDashboard().then(x=>{
      if(!x||!x.live)throw new Error("Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø­Ø¶ÙˆØ± Ø¯Ø± Ù¾Ø§Ø³Ø® Ø³Ø±ÙˆØ± Ù…ÙˆØ¬ÙˆØ¯ Ù†ÛŒØ³Øª.");
      setLive(x.live);setLoadError("");setLastUpdated(new Date());
    }).catch(e=>setLoadError(e?.message||"Ø¯Ø±ÛŒØ§ÙØª ÙˆØ¶Ø¹ÛŒØª Ø­Ø¶ÙˆØ± Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯")).finally(()=>{requestRef.current=false;setRefreshing(false);});
  };
  const refreshNow=()=>load();
  useEffect(()=>{load();},[]);
  const methodFa={gps:"GPS",wifi:"Wiâ€‘Fi",manual:"Ø¯Ø³ØªÛŒ",gsm:"GSM"};
  const [sortConfig,setSortConfig]=useState({key:"check_in",direction:"asc"});
  if(!live)return <div className="panel dashboard-live dashboard-live-placeholder" role="status"><h3>ÙˆØ¶Ø¹ÛŒØª Ù„Ø­Ø¸Ù‡â€ŒØ§ÛŒ Ø­Ø¶ÙˆØ± Ù¾Ø±Ø³Ù†Ù„</h3><p className="muted">{loadError||"Ø¯Ø± Ø­Ø§Ù„ Ø¯Ø±ÛŒØ§ÙØª ÙˆØ¶Ø¹ÛŒØª Ø­Ø¶ÙˆØ± Ù¾Ø±Ø³Ù†Ù„â€¦"}</p>{loadError&&<button type="button" className="btn p" onClick={refreshNow}>ØªÙ„Ø§Ø´ Ù…Ø¬Ø¯Ø¯</button>}</div>;
  const isOpenSession=(r)=>r.is_open===true||r.is_open===1||["1","true","open"].includes(String(r.is_open??"").trim().toLowerCase());
  const baseRows=tab==="present"?[...(live.present_list||[])].filter(isOpenSession):tab==="leave"?(live.leave_list||[]):(live.absent_list||[]);
  const absenceReason=(r)=>String(r.absence_reason||r.reason||r.absent_reason||r.status_reason||r.reason_text||r.leave_reason||r.request_reason||r.note||"Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡").trim();
  const statusLists={present:live.present_list||[],absent:live.absent_list||[],leave:live.leave_list||[]};
  const allStaff=[...statusLists.present,...statusLists.absent,...statusLists.leave];
  const statusCards=[["total","Ú©Ù„ Ù¾Ø±Ø³Ù†Ù„",live.total],["present","Ø­Ø§Ø¶Ø± Ø¯Ø± Ø´ÛŒÙØª",live.present],["absent","ØºØ§ÛŒØ¨",live.absent],["leave","Ù…Ø±Ø®ØµÛŒ/Ù…Ø§Ù…ÙˆØ±ÛŒØª",live.leave]];
  const selectedRows=selectedStatus==="total"?allStaff:(statusLists[selectedStatus]||[]);
  const searchText=modalSearch.trim().toLocaleLowerCase("fa");
  const modalRows=selectedRows.filter(r=>!searchText||[r.name,r.role_title,r.line_code,absenceReason(r)].some(x=>String(x??"").toLocaleLowerCase("fa").includes(searchText)));
  const statusLabel=key=>statusCards.find(([k])=>k===key)?.[1]||"";
  const statusForRow=r=>statusLists.present.includes(r)?"Ø­Ø§Ø¶Ø±":statusLists.leave.includes(r)?"Ù…Ø±Ø®ØµÛŒ/Ù…Ø£Ù…ÙˆØ±ÛŒØª":"ØºØ§ÛŒØ¨";
  const sortValue=(r,key)=>{
    if(key==="check_in"){
      const raw=String(r.check_in||"").trim();
      const m=raw.match(/(?:^|T|\s)(\d{1,2}):(\d{2})(?::(\d{2}))?/);
      if(m)return Number(m[1])*3600+Number(m[2])*60+Number(m[3]||0);
      const stamp=Date.parse(raw);return Number.isFinite(stamp)?stamp:Number.MAX_SAFE_INTEGER;
    }
    if(key==="line_code"){
      const raw=String(r.line_code??"").trim(),n=Number(raw);
      return raw!==""&&Number.isFinite(n)?n:raw;
    }
    if(key==="is_open")return isOpenSession(r)?1:0;
    if(key==="method")return String(methodFa[r.method]||r.method||"");
    return String(r[key]??"");
  };
  const rows=tab==="present"?[...baseRows].sort((a,b)=>{
    const av=sortValue(a,sortConfig.key),bv=sortValue(b,sortConfig.key);
    let cmp=typeof av==="number"&&typeof bv==="number"?av-bv:String(av).localeCompare(String(bv),"fa",{numeric:true,sensitivity:"base"});
    if(sortConfig.key==="check_in"&&av===Number.MAX_SAFE_INTEGER&&bv!==Number.MAX_SAFE_INTEGER)cmp=1;
    else if(sortConfig.key==="check_in"&&bv===Number.MAX_SAFE_INTEGER&&av!==Number.MAX_SAFE_INTEGER)cmp=-1;
    return sortConfig.direction==="asc"?cmp:-cmp;
  }):baseRows;
  const sortButton=(key,label)=><button type="button" className="btn g" onClick={()=>setSortConfig(prev=>({key,direction:prev.key===key&&prev.direction==="asc"?"desc":"asc"}))} aria-label={"Ù…Ø±ØªØ¨â€ŒØ³Ø§Ø²ÛŒ "+label} title={"Ù…Ø±ØªØ¨â€ŒØ³Ø§Ø²ÛŒ "+label} style={{padding:"2px 6px",marginInlineStart:5,fontSize:11,lineHeight:1.4,whiteSpace:"nowrap"}}>{sortConfig.key===key?(sortConfig.direction==="asc"?"â†‘":"â†“"):"â†•"}</button>;
  return <section className="panel dashboard-live" aria-label="ÙˆØ¶Ø¹ÛŒØª Ù„Ø­Ø¸Ù‡â€ŒØ§ÛŒ Ø­Ø¶ÙˆØ± Ù¾Ø±Ø³Ù†Ù„">
    <div className="dashboard-live-head">
      <div><span className="dashboard-section-kicker">Ù¾Ø§ÛŒØ´ Ø¨Ø±Ø®Ø· Ù†ÛŒØ±ÙˆÙ‡Ø§</span><h3>ÙˆØ¶Ø¹ÛŒØª Ù„Ø­Ø¸Ù‡â€ŒØ§ÛŒ Ø­Ø¶ÙˆØ± Ù¾Ø±Ø³Ù†Ù„</h3><div className="dashboard-live-meta"><span>Ø§Ù…Ø±ÙˆØ² {faPlain(live.jdate||"")}</span><span aria-hidden="true">Â·</span><span>Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ Ø¯Ø³ØªÛŒ{lastUpdated?' Â· Ø¢Ø®Ø±ÛŒÙ† Ø¯Ø±ÛŒØ§ÙØª: '+lastUpdated.toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit',second:'2-digit'}):''}</span></div></div>
      <button type="button" className="btn g dashboard-live-refresh" disabled={refreshing} onClick={refreshNow}>{refreshing?"Ø¯Ø± Ø­Ø§Ù„ Ø¯Ø±ÛŒØ§ÙØªâ€¦":"â†» Ø¨Ø±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ"}</button>
    </div>
    {loadError&&<div className="dashboard-live-warning" role="status">Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ù‚Ø¨Ù„ÛŒ Ù†Ù…Ø§ÛŒØ´ Ø¯Ø§Ø¯Ù‡ Ù…ÛŒâ€ŒØ´ÙˆØ¯Ø› Ø¨Ø±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯: {loadError}</div>}
    <div className="kpis dashboard-live-stats">
      {statusCards.map(([key,label,count])=><button type="button" key={key}
        onClick={()=>{setModalSearch("");setSelectedStatus(key);}}
        title={"Ù…Ø´Ø§Ù‡Ø¯Ù‡ ÙÙ‡Ø±Ø³Øª "+label} aria-label={"Ù…Ø´Ø§Ù‡Ø¯Ù‡ "+fa(count||0)+" Ù†ÙØ±: "+label}
        className={"kpi dashboard-live-stat dashboard-live-stat-"+key}>
        <div className="n">{fa(count||0)}</div><div className="l">{label}</div>
        <span className="dashboard-live-stat-action">Ù…Ø´Ø§Ù‡Ø¯Ù‡ ÙÙ‡Ø±Ø³Øª <span aria-hidden="true">â€¹</span></span>
      </button>)}
    </div>
    <div className="dashboard-live-list-head"><h4>ÙÙ‡Ø±Ø³Øª ÙˆØ¶Ø¹ÛŒØª Ù†ÛŒØ±ÙˆÙ‡Ø§</h4><span className="muted">{fa(rows.length)} Ù…ÙˆØ±Ø¯</span></div>
    <div className="tabbar dashboard-live-tabs" role="tablist" aria-label="ÙÛŒÙ„ØªØ± ÙˆØ¶Ø¹ÛŒØª Ø­Ø¶ÙˆØ±">
      {[["present","Ø­Ø§Ø¶Ø±ÛŒÙ†"],["absent","ØºØ§ÛŒØ¨ÛŒÙ†"],["leave","Ù…Ø±Ø®ØµÛŒ Ùˆ Ù…Ø£Ù…ÙˆØ±ÛŒØª"]].map(([k,l])=><button type="button" role="tab" aria-selected={tab===k} key={k} onClick={()=>setTab(k)} className={tab===k?"dashboard-live-tab-active":""}>{l}</button>)}
    </div>
    {rows.length===0?<p className="dashboard-live-empty">Ù…ÙˆØ±Ø¯ÛŒ Ø¨Ø±Ø§ÛŒ Ù†Ù…Ø§ÛŒØ´ Ø¯Ø± Ø§ÛŒÙ† ÙˆØ¶Ø¹ÛŒØª ÙˆØ¬ÙˆØ¯ Ù†Ø¯Ø§Ø±Ø¯.</p>:<div className="table-wrap dashboard-live-table" tabIndex={0} role="region" aria-label="Ø¬Ø¯ÙˆÙ„ Ø­Ø¶ÙˆØ± Ù¾Ø±Ø³Ù†Ù„Ø› Ù‚Ø§Ø¨Ù„ Ù¾ÛŒÙ…Ø§ÛŒØ´ Ø§ÙÙ‚ÛŒ"><table><thead><tr><th>Ù†Ø§Ù… {tab==="present"&&sortButton("name","Ù†Ø§Ù…")}</th><th>Ø³Ù…Øª {tab==="present"&&sortButton("role_title","Ø³Ù…Øª")}</th>{tab==="absent"&&<th>Ø¹Ù„Øª ØºÛŒØ¨Øª</th>}{tab==="present"&&<><th>Ø³Ø§Ø¹Øª ÙˆØ±ÙˆØ¯ {sortButton("check_in","Ø³Ø§Ø¹Øª ÙˆØ±ÙˆØ¯")}</th><th>Ø®Ø· {sortButton("line_code","Ø®Ø·")}</th><th>Ø±ÙˆØ´ {sortButton("method","Ø±ÙˆØ´")}</th><th>ÙˆØ¶Ø¹ÛŒØª {sortButton("is_open","ÙˆØ¶Ø¹ÛŒØª")}</th></>}</tr></thead><tbody>
      {rows.map((r,i)=><tr key={r.user_id||i}><td>{r.name||"â€”"}</td><td>{r.role_title||"â€”"}</td>{tab==="absent"&&<td>{absenceReason(r)}</td>}{tab==="present"&&<><td>{r.check_in?faTime(r.check_in):"â€”"}</td><td>{r.line_code?("Ø®Ø· "+fa(r.line_code)+(r.line_description?" â€” "+r.line_description:"")):"â€”"}</td><td>{methodFa[r.method]||r.method||"â€”"}</td><td><span className={"badge "+(isOpenSession(r)?"ok":"muted")}>{isOpenSession(r)?"Ø¯Ø§Ø®Ù„ Ø´ÛŒÙØª":"Ø®Ø±ÙˆØ¬ Ø«Ø¨Øª Ø´Ø¯Ù‡"}</span></td></>}</tr>)}
    </tbody></table></div>}
    {selectedStatus&&<Modal title={"ÙÙ‡Ø±Ø³Øª "+statusLabel(selectedStatus)+" â€” "+fa(selectedRows.length)+" Ù†ÙØ±"} onClose={()=>setSelectedStatus(null)}
      style={{width:"min(850px,95vw)",maxWidth:"95vw",maxHeight:"85vh",overflowY:"auto",direction:"rtl"}}>
      <div style={{display:"flex",gap:12,alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",marginBottom:12}}>
        <span className="muted">ØªØ§Ø±ÛŒØ®: {faPlain(live.jdate||"")} Â· ØªØ¹Ø¯Ø§Ø¯: {fa(selectedRows.length)}</span>
        <input className="input" aria-label="Ø¬Ø³Øªâ€ŒÙˆØ¬ÙˆÛŒ Ù†ÛŒØ±ÙˆÙ‡Ø§ÛŒ Ø­Ø§Ø¶Ø±ØŒ ØºØ§ÛŒØ¨ ÛŒØ§ Ù…Ø±Ø®ØµÛŒ" placeholder="Ø¬Ø³Øªâ€ŒÙˆØ¬ÙˆÛŒ Ù†Ø§Ù…ØŒ Ø³Ù…Øª ÛŒØ§ Ø®Ø·â€¦" value={modalSearch}
          onChange={e=>setModalSearch(e.target.value)} style={{width:"100%",maxWidth:320}}/>
      </div>
      <div style={{maxHeight:"55vh",overflow:"auto"}}>
        <table style={{width:"100%"}}>
          <thead><tr><th>Ø±Ø¯ÛŒÙ</th><th>Ù†Ø§Ù… Ùˆ Ù†Ø§Ù… Ø®Ø§Ù†ÙˆØ§Ø¯Ú¯ÛŒ</th><th>Ø³Ù…Øª</th><th>ÙˆØ¶Ø¹ÛŒØª</th><th>ÙˆØ±ÙˆØ¯</th><th>Ø®Ø·</th><th>ØªÙˆØ¶ÛŒØ­Ø§Øª</th></tr></thead>
          <tbody>{modalRows.map((r,i)=><tr key={(r.user_id??"row")+"-"+i}>
            <td>{fa(i+1)}</td><td>{r.name||"â€”"}</td><td>{r.role_title||"â€”"}</td>
            <td>{statusForRow(r)}</td><td>{r.check_in?faTime(r.check_in):"â€”"}</td>
            <td>{r.line_code?("Ø®Ø· "+fa(r.line_code)):"â€”"}</td>
            <td>{statusLists.absent.includes(r)?absenceReason(r):statusLists.present.includes(r)?(isOpenSession(r)?"Ø¯Ø§Ø®Ù„ Ø´ÛŒÙØª":"Ø®Ø±ÙˆØ¬ Ø«Ø¨Øª Ø´Ø¯Ù‡"):(r.reason||r.leave_reason||"â€”")}</td>
          </tr>)}</tbody>
        </table>
        {modalRows.length===0&&<p className="muted" style={{padding:14,textAlign:"center"}}>Ø´Ø®ØµÛŒ Ø¨Ø§ Ù…Ø´Ø®ØµØ§Øª ÙˆØ§Ø±Ø¯Ø´Ø¯Ù‡ ÛŒØ§ÙØª Ù†Ø´Ø¯.</p>}
      </div>
      <div style={{marginTop:14,textAlign:"left"}}><button type="button" className="btn g" onClick={()=>setSelectedStatus(null)}>Ø¨Ø³ØªÙ†</button></div>
    </Modal>}
  </section>;
}

function PersonnelDistributionDashboard(){
  const [data,setData]=useState(null);
  const [error,setError]=useState("");
  const [selected,setSelected]=useState(null);
  const [search,setSearch]=useState("");
  useEffect(()=>{
    let active=true;
    Promise.all([db.users(),db.roles(),db.zones()]).then(([users,roles,zones])=>{
      if(active)setData({users:Array.isArray(users)?users.filter(user=>Number(user.is_active)===1):[],roles:Array.isArray(roles)?roles:[],zones:Array.isArray(zones)?zones:[]});
    }).catch(e=>{if(active)setError(e?.message||"Ø¯Ø±ÛŒØ§ÙØª Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ù¾Ø±Ø³Ù†Ù„ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯");});
    return()=>{active=false};
  },[]);
  if(error)return <div className="panel personnel-stats"><span className="muted">Ø¢Ù…Ø§Ø± Ù†ÛŒØ±ÙˆÙ‡Ø§ Ø¯Ø± Ø¯Ø³ØªØ±Ø³ Ù†ÛŒØ³Øª: {error}</span></div>;
  if(!data)return <div className="panel personnel-stats"><span className="muted">Ø¯Ø± Ø­Ø§Ù„ Ø¯Ø±ÛŒØ§ÙØª Ø¢Ù…Ø§Ø± Ù†ÛŒØ±ÙˆÙ‡Ø§â€¦</span></div>;
  const {users,roles,zones}=data;
  const roleName=new Map(roles.map(r=>[String(r.id),r.title||r.name]));
  const zoneName=new Map(zones.map(z=>[String(z.id),z.name||z.title]));
  // The modal and its counter must use exactly the same grouping expression.
  const getRole=u=>String(roleName.get(String(u.role_id))||u.role_title||u.role_name||"").trim();
  const getZone=u=>String(zoneName.get(String(u.zone_id??u.region_id))||u.zone_name||u.region_name||"").trim();
  const groupBy=getName=>{
    const grouped=new Map();
    for(const u of users){
      const name=getName(u);
      if(name&&name!=="â€”"){
        if(!grouped.has(name))grouped.set(name,[]);
        grouped.get(name).push(u);
      }
    }
    return [...grouped.entries()].sort((a,b)=>b[1].length-a[1].length||a[0].localeCompare(b[0],"fa"));
  };
  const roleGroups=groupBy(getRole);
  const zoneGroups=groupBy(getZone);
  const cards=(items,kind)=><div className="kpis personnel-stat-grid">{items.map(([name,people])=>
    <button type="button" className="kpi personnel-stat-card" key={name}
      title={"Ù…Ø´Ø§Ù‡Ø¯Ù‡ ÙÙ‡Ø±Ø³Øª "+name} aria-label={"Ù…Ø´Ø§Ù‡Ø¯Ù‡ "+fa(people.length)+" Ù†ÙØ± Ø¯Ø± "+name}
      onClick={()=>{setSearch("");setSelected({kind,name});}}
      style={{fontFamily:"inherit",color:"inherit",cursor:"pointer",textAlign:"inherit",width:"100%",border:"1px solid var(--line,#d9e3e0)",transition:"border-color .15s"}}>
      <div className="personnel-stat-number">{fa(people.length)} <span>Ù†ÙØ±</span></div><div className="l">{name}</div><span className="personnel-stat-view">Ù…Ø´Ø§Ù‡Ø¯Ù‡ Ø§ÙØ±Ø§Ø¯ â€¹</span>
    </button>)}</div>;
  const activeGroups=selected?.kind==="role"?roleGroups:zoneGroups;
  const matching=selected?(activeGroups.find(([name])=>name===selected.name)?.[1]||[]):[];
  const q=search.trim().toLocaleLowerCase("fa");
  const shown=matching.filter(u=>!q||[
    u.first_name,u.last_name,u.username,u.personnel_code,getRole(u),getZone(u)
  ].some(v=>String(v??"").toLocaleLowerCase("fa").includes(q)));
  const fullName=u=>[u.first_name,u.last_name].filter(Boolean).join(" ").trim()||u.name||u.full_name||u.username||"â€”";
  return <section className="panel personnel-stats dashboard-personnel" aria-label="Ø¢Ù…Ø§Ø± Ù†ÛŒØ±ÙˆÙ‡Ø§">
    <div className="dashboard-section-head"><div><span className="dashboard-section-kicker">ØªØ±Ú©ÛŒØ¨ Ø³Ø§Ø²Ù…Ø§Ù†ÛŒ</span><h2>Ø¢Ù…Ø§Ø± Ùˆ ØªÙˆØ²ÛŒØ¹ Ù†ÛŒØ±ÙˆÙ‡Ø§</h2></div><span className="dashboard-section-caption">Ø¨Ø± Ø§Ø³Ø§Ø³ ÙÙ‡Ø±Ø³Øª Ù¾Ø±Ø³Ù†Ù„ØŒ Ù…Ø³ØªÙ‚Ù„ Ø§Ø² Ø­Ø¶ÙˆØ± Ùˆ ØºÛŒØ§Ø¨</span></div>
    <div className="personnel-stat-section-head"><h4>ØªØ¹Ø¯Ø§Ø¯ Ù†ÛŒØ±ÙˆÙ‡Ø§ Ø¨Ù‡ ØªÙÚ©ÛŒÚ© Ø³Ù…Øª</h4><span>{fa(roleGroups.length)} Ø³Ù…Øª</span></div>{cards(roleGroups,"role")}
    <div className="personnel-stat-section-head"><h4>ØªØ¹Ø¯Ø§Ø¯ Ù†ÛŒØ±ÙˆÙ‡Ø§ Ø¨Ù‡ ØªÙÚ©ÛŒÚ© Ù…Ù†Ø·Ù‚Ù‡</h4><span>{fa(zoneGroups.length)} Ù…Ù†Ø·Ù‚Ù‡</span></div>{cards(zoneGroups,"zone")}
    {selected&&<Modal title={(selected.kind==="role"?"Ù†ÛŒØ±ÙˆÙ‡Ø§ÛŒ Ø³Ù…Øª: ":"Ù†ÛŒØ±ÙˆÙ‡Ø§ÛŒ Ù…Ù†Ø·Ù‚Ù‡: ")+selected.name} onClose={()=>setSelected(null)}
      style={{width:"min(760px,94vw)",maxWidth:"94vw",maxHeight:"85vh",overflowY:"auto",direction:"rtl"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,marginBottom:12,flexWrap:"wrap"}}>
        <span className="muted">ØªØ¹Ø¯Ø§Ø¯: <b>{fa(matching.length)}</b> Ù†ÙØ±</span>
        <input className="input" aria-label="Ø¬Ø³Øªâ€ŒÙˆØ¬ÙˆÛŒ Ø§ÙØ±Ø§Ø¯" placeholder="Ø¬Ø³Øªâ€ŒÙˆØ¬ÙˆÛŒ Ù†Ø§Ù… ÛŒØ§ Ú©Ø¯ Ù¾Ø±Ø³Ù†Ù„ÛŒâ€¦" value={search}
          onChange={e=>setSearch(e.target.value)} style={{maxWidth:320,width:"100%"}}/>
      </div>
      <div style={{overflowX:"auto",maxHeight:"54vh",overflowY:"auto"}}>
        <table style={{width:"100%"}}>
          <thead><tr><th>Ø±Ø¯ÛŒÙ</th><th>Ù†Ø§Ù… Ùˆ Ù†Ø§Ù… Ø®Ø§Ù†ÙˆØ§Ø¯Ú¯ÛŒ</th><th>Ú©Ø¯ Ù¾Ø±Ø³Ù†Ù„ÛŒ</th><th>Ø³Ù…Øª</th><th>Ù…Ù†Ø·Ù‚Ù‡</th><th>ÙˆØ¶Ø¹ÛŒØª</th></tr></thead>
          <tbody>{shown.map((u,i)=><tr key={u.id||u.username||i}>
            <td>{fa(i+1)}</td><td>{fullName(u)}</td><td>{u.personnel_code?fa(u.personnel_code):"â€”"}</td>
            <td>{getRole(u)||"â€”"}</td><td>{getZone(u)||"â€”"}</td>
            <td>{u.is_active==1||u.is_active===true?"ÙØ¹Ø§Ù„":"ØºÛŒØ±ÙØ¹Ø§Ù„"}</td>
          </tr>)}</tbody>
        </table>
        {shown.length===0&&<div className="muted" style={{padding:16,textAlign:"center"}}>Ø´Ø®ØµÛŒ Ø¨Ø§ Ø§ÛŒÙ† Ù…Ø´Ø®ØµØ§Øª ÛŒØ§ÙØª Ù†Ø´Ø¯.</div>}
      </div>
      <div style={{marginTop:14,textAlign:"left"}}><button type="button" className="btn g" onClick={()=>setSelected(null)}>Ø¨Ø³ØªÙ†</button></div>
    </Modal>}
  </section>;
}

function ResponsiveTable({children,...props}){
  return <div className="table-wrap" tabIndex={0} role="region" aria-label="Ø¬Ø¯ÙˆÙ„ Ø§Ø·Ù„Ø§Ø¹Ø§ØªØ› Ø¨Ø±Ø§ÛŒ Ù…Ø´Ø§Ù‡Ø¯Ù‡ Ø³ØªÙˆÙ†â€ŒÙ‡Ø§ÛŒ Ø¨ÛŒØ´ØªØ± Ù¾ÛŒÙ…Ø§ÛŒØ´ Ú©Ù†ÛŒØ¯"><table {...props}>{children}</table></div>;
}

function BirthdayCelebration({bdays}){
  if(!bdays||!Array.isArray(bdays.people))return null;
  const people=bdays.people.filter(p=>p.is_today||Number(p.days_left)>0);
  if(!people.length)return null;
  const ordered=[...people].sort((a,b)=>(a.is_today?0:1)-(b.is_today?0:1)||Number(a.days_left)-Number(b.days_left));
  return <section className="birthday-celebration" aria-label="Ø³Ø§Ù„Ú¯Ø±Ø¯ ØªÙˆÙ„Ø¯ Ù‡Ù…Ú©Ø§Ø±Ø§Ù†">
    <div className="birthday-celebration-head"><div className="birthday-celebration-icon" aria-hidden="true">ğŸ‚</div><div className="birthday-celebration-heading"><span className="birthday-celebration-eyebrow">Ù…Ù†Ø§Ø³Ø¨Øªâ€ŒÙ‡Ø§ÛŒ Ø§ÛŒÙ† Ù…Ø§Ù‡</span><h2>Ø³Ø§Ù„Ú¯Ø±Ø¯ ØªÙˆÙ„Ø¯ Ù‡Ù…Ú©Ø§Ø±Ø§Ù† <span>Ø¯Ø± Ù…Ø§Ù‡ {bdays.month_name}</span></h2><p>Ø¨Ù‡ Ù‡Ù…Ú©Ø§Ø±Ø§Ù† Ø¹Ø²ÛŒØ²Ù…Ø§Ù† ØªØ¨Ø±ÛŒÚ© Ù…ÛŒâ€ŒÚ¯ÙˆÛŒÛŒÙ… Ùˆ Ø¨Ø±Ø§ÛŒØ´Ø§Ù† Ø±ÙˆØ²Ù‡Ø§ÛŒÛŒ Ù¾Ø± Ø§Ø² Ø´Ø§Ø¯ÛŒ Ø¢Ø±Ø²Ùˆ Ø¯Ø§Ø±ÛŒÙ….</p></div><span className="birthday-celebration-count">{fa(people.length)} Ù†ÙØ±</span></div>
    <div className="birthday-celebration-grid">{ordered.map((p,i)=>{
      const status=p.is_today?"today":"upcoming";
      const statusText=p.is_today?"Ø§Ù…Ø±ÙˆØ²ØŒ ØªÙˆÙ„Ø¯Øª Ù…Ø¨Ø§Ø±Ú©!":fa(p.days_left)+" Ø±ÙˆØ² Ù…Ø§Ù†Ø¯Ù‡";
      return <article className={"birthday-person birthday-person-"+status} key={p.id||p.birth_date+"-"+i}>
        <div className="birthday-person-avatar" aria-hidden="true">{p.is_today?"ğŸ‰":p.days_left>0?"ğŸ":"ğŸˆ"}</div>
        <div className="birthday-person-details"><h3>{p.name}</h3><div className="birthday-person-role">{p.role_title||"Ù‡Ù…Ú©Ø§Ø± Ø®Ø·ÛŒØ§Ø±"}</div><div className="birthday-person-date"><span>Ø³Ø§Ù„Ú¯Ø±Ø¯ ØªÙˆÙ„Ø¯</span><b>{fa(p.day)} {bdays.month_name}</b><span className="birthday-person-year">{faPlain(p.birth_date||"")}</span></div></div>
        <span className="birthday-person-status">{statusText}</span>
      </article>;
    })}</div>
  </section>;
}

function Dashboard(){
  const [s,setS]=useState(null); const [tw,setTw]=useState({top:[],bottom:[]}); const [workersState,setWorkersState]=useState("idle");
  const [activeTab,setActiveTab]=useState('overview');
  const tabOperation=useRef(null);
  const mounted=useRef(false),statsPending=useRef(false),workersPending=useRef(false);
  const tabFrames=useRef([]),tabTimer=useRef(null);
  const cancelTabTransition=()=>{
    if(typeof window==='undefined')return;
    tabFrames.current.forEach(id=>window.cancelAnimationFrame(id));tabFrames.current=[];
    if(tabTimer.current!==null){window.clearTimeout(tabTimer.current);tabTimer.current=null;}
    if(tabOperation.current){window.KhatyarLongOperation?.end(tabOperation.current);tabOperation.current=null;}
  };
  // Allow the browser to paint a real loader before mounting data-heavy tab
  // contents; keyboard and mouse use the same route. Keep zero-delay fallback
  // for non-browser render tests and older browsers.
  const switchDashboardTab=key=>{
    cancelTabTransition();
    if(key===activeTab)return;
    const progress=typeof window!=='undefined'?window.KhatyarLongOperation:null;
    if(!progress||typeof window.requestAnimationFrame!=='function'){setActiveTab(key);return;}
    const op=progress.begin('Ø¯Ø± Ø­Ø§Ù„ Ø¢Ù…Ø§Ø¯Ù‡â€ŒØ³Ø§Ø²ÛŒ ØªØ¨ Ø¯Ø§Ø´Ø¨ÙˆØ±Ø¯',{stage:'Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒ Ùˆ Ø¢Ù…Ø§Ø¯Ù‡â€ŒØ³Ø§Ø²ÛŒ Ø§Ø·Ù„Ø§Ø¹Ø§Øª ØªØ¨ Ø§Ù†ØªØ®Ø§Ø¨â€ŒØ´Ø¯Ù‡â€¦',delay:0});
    tabOperation.current=op;
    const frame=fn=>tabFrames.current.push(window.requestAnimationFrame(()=>{if(mounted.current&&tabOperation.current===op)fn();}));
    frame(()=>frame(()=>{
      setActiveTab(key);
      // API-bound loaders continue independently through the fetch tracker.
      frame(()=>{tabTimer.current=window.setTimeout(()=>{
        if(tabOperation.current===op){progress.end(op);tabOperation.current=null;}
        tabTimer.current=null;
      },260);});
    }));
  };
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;cancelTabTransition();};},[]);
  const [bdays,setBdays]=useState(null);
  const [loadErr,setLoadErr]=useState("");
  const [loading,setLoading]=useState(true);
  const loadStats=()=>{
    if(statsPending.current)return;
    statsPending.current=true;
    setLoading(true); setLoadErr("");
    db.stats().then(data=>{if(mounted.current)setS(data);}).catch(e=>{if(mounted.current)setLoadErr(e&&e.message?e.message:"Ø®Ø·Ø§ Ø¯Ø± Ø¯Ø±ÛŒØ§ÙØª Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø¯Ø§Ø´Ø¨ÙˆØ±Ø¯");}).finally(()=>{statsPending.current=false;if(mounted.current)setLoading(false);});
  };
  useEffect(()=>{loadStats(); GET("/admin/birthdays-month").then(data=>{if(mounted.current)setBdays(data);}).catch(()=>{});},[]);
  useEffect(()=>{if(!['performance','insights'].includes(activeTab)||workersState!=='idle'||workersPending.current)return;workersPending.current=true;setWorkersState('loading');db.topWorkers().then(data=>{if(mounted.current){setTw(data);setWorkersState('ready');}}).catch(()=>{if(mounted.current)setWorkersState('error');}).finally(()=>{workersPending.current=false;});},[activeTab,workersState]);
  if(loading&&!s)return <div className="panel" style={{margin:"14px 0"}}><div className="row" style={{justifyContent:"space-between",alignItems:"center",gap:10}}><span>Ø¯Ø± Ø­Ø§Ù„ Ø¯Ø±ÛŒØ§ÙØª Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø¯Ø§Ø´Ø¨ÙˆØ±Ø¯â€¦</span><span className="muted" style={{fontSize:12}}>Ù„Ø·ÙØ§Ù‹ Ú†Ù†Ø¯ Ù„Ø­Ø¸Ù‡ ØµØ¨Ø± Ú©Ù†ÛŒØ¯</span></div></div>;
  if(loadErr&&!s)return <div className="panel" style={{margin:"14px 0",border:"1px solid #f0caca"}}><h3 style={{marginTop:0}}>Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø¯Ø§Ø´Ø¨ÙˆØ±Ø¯ Ø¯Ø±ÛŒØ§ÙØª Ù†Ø´Ø¯</h3><p style={{color:"var(--danger)",fontSize:13,lineHeight:1.9}}>{loadErr}</p><button className="btn p" onClick={loadStats}>ØªÙ„Ø§Ø´ Ù…Ø¬Ø¯Ø¯</button></div>;
  if(!s)return <div className="panel" style={{margin:"14px 0"}}>Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø¯Ø§Ø´Ø¨ÙˆØ±Ø¯ Ø¯Ø± Ø¯Ø³ØªØ±Ø³ Ù†ÛŒØ³Øª.</div>;
  const K=[["Ø±Ø§Ù†Ù†Ø¯Ù‡ ÙØ¹Ø§Ù„",s.drivers,"Ú©Ø§Ø±Ø¨Ø±Ø§Ù† ÙØ¹Ø§Ù„ Ù†Ø§ÙˆÚ¯Ø§Ù†"],["Ø®Ø· ÙØ¹Ø§Ù„",s.lines,"Ø®Ø·ÙˆØ· Ø¯Ø± Ø­Ø§Ù„ Ø¨Ù‡Ø±Ù‡â€ŒØ¨Ø±Ø¯Ø§Ø±ÛŒ"],["Ø­Ø¶ÙˆØ± Ø§Ù…Ø±ÙˆØ²",s.today_attendance,"ØªØ±Ø¯Ø¯ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡ Ø§Ù…Ø±ÙˆØ²"],["ÙÛŒØ´ Ù¾Ø±Ø¯Ø§Ø®Øªâ€ŒÙ†Ø´Ø¯Ù‡",s.unpaid_bills,"Ù†ÛŒØ§Ø²Ù…Ù†Ø¯ Ù¾ÛŒÚ¯ÛŒØ±ÛŒ"],["ØªØ°Ú©Ø± Ø§ÛŒÙ† Ù…Ø§Ù‡",s.notices_month,"Ù…ÙˆØ§Ø±Ø¯ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡ Ù…Ø§Ù‡ Ø¬Ø§Ø±ÛŒ"]];
  return(<div className="dashboard-page">
    <BirthdayCelebration bdays={bdays}/>
    <div className="dashboard-primary-tabs" role="tablist" aria-label="Ø¯Ø³ØªÙ‡â€ŒØ¨Ù†Ø¯ÛŒ Ø¯Ø§Ø´Ø¨ÙˆØ±Ø¯ Ù…Ø¯ÛŒØ±ÛŒØª">
      {[["overview","Ù†Ù…Ø§ÛŒ Ú©Ù„ÛŒ"],["personnel","ØªØ±Ú©ÛŒØ¨ Ù†ÛŒØ±ÙˆÙ‡Ø§"],["attendance","Ø­Ø¶ÙˆØ± Ù¾Ø±Ø³Ù†Ù„"],["performance","Ú©Ø§Ø±Ø§ÛŒÛŒ Ù†ÛŒØ±ÙˆÙ‡Ø§"],["insights","ØªØ­Ù„ÛŒÙ„ Ù…Ø¯ÛŒØ±ÛŒØªÛŒ"]].map(([key,label])=><button type="button" role="tab" key={key} id={'dashboard-tab-'+key} aria-controls={'dashboard-content-'+key} aria-selected={activeTab===key} tabIndex={activeTab===key?0:-1} className={activeTab===key?'active':''} onClick={()=>switchDashboardTab(key)} onKeyDown={e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const tabs=[...e.currentTarget.parentElement.querySelectorAll('[role="tab"]')];const i=tabs.indexOf(e.currentTarget);const j=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowLeft'?1:-1)+tabs.length)%tabs.length;tabs[j]?.focus();switchDashboardTab(['overview','personnel','attendance','performance','insights'][j]);}}>{label}</button>)}
    </div>
    {activeTab==='overview'&&<section className="dashboard-overview" id="dashboard-content-overview" role="tabpanel" aria-labelledby="dashboard-tab-overview" aria-label="Ø¢Ù…Ø§Ø± Ú©Ù„ÛŒ Ø³Ø§Ù…Ø§Ù†Ù‡">
      <div className="dashboard-section-head"><div><span className="dashboard-section-kicker">Ù†Ù…Ø§ÛŒ Ú©Ù„ÛŒ Ø³Ø§Ù…Ø§Ù†Ù‡</span><h2>Ø¢Ù…Ø§Ø± Ùˆ Ø´Ø§Ø®Øµâ€ŒÙ‡Ø§ÛŒ Ø§ØµÙ„ÛŒ</h2></div><span className="dashboard-section-caption">Ø®Ù„Ø§ØµÙ‡ ÙˆØ¶Ø¹ÛŒØª Ø¬Ø§Ø±ÛŒ Ø®Ø·ÛŒØ§Ø±</span></div>
      <div className="kpis dashboard-overview-grid">{K.map(([l,n,desc],i)=><div className="kpi" key={l}><span className="dashboard-kpi-index" aria-hidden="true">{fa(i+1).padStart(2,"Û°")}</span><div className="n">{n==null?"â€”":fa(n)}</div><div className="l">{l}</div><div className="dashboard-kpi-desc">{desc}</div></div>)}</div>
      <DashboardDiscipline/>
    </section>}
    {activeTab==='personnel'&&<div id="dashboard-content-personnel" role="tabpanel" aria-labelledby="dashboard-tab-personnel"><PersonnelDistributionDashboard/></div>}
    {activeTab==='attendance'&&<div id="dashboard-content-attendance" role="tabpanel" aria-labelledby="dashboard-tab-attendance"><LiveStaffDashboard/></div>}
    {['performance','insights'].includes(activeTab)&&workersState==='loading'&&<p role="status" className="panel muted">Ø¯Ø± Ø­Ø§Ù„ Ø¯Ø±ÛŒØ§ÙØª Ú©Ø§Ø±Ø§ÛŒÛŒ Ù†ÛŒØ±ÙˆÙ‡Ø§â€¦</p>}
    {['performance','insights'].includes(activeTab)&&workersState==='error'&&<div role="alert" className="panel">Ø¯Ø±ÛŒØ§ÙØª Ú©Ø§Ø±Ø§ÛŒÛŒ Ù†ÛŒØ±ÙˆÙ‡Ø§ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯. <button className="btn g" onClick={()=>setWorkersState('idle')}>ØªÙ„Ø§Ø´ Ù…Ø¬Ø¯Ø¯</button></div>}
    {activeTab==='performance'&&workersState==='ready'&&(tw && tw.groups && tw.groups.length>0 ? <section className="dashboard-workers" id="dashboard-content-performance" role="tabpanel" aria-labelledby="dashboard-tab-performance" aria-label="Ú©Ø§Ø±Ø§ÛŒÛŒ Ù†ÛŒØ±ÙˆÙ‡Ø§">
      <div className="dashboard-section-head"><div><span className="dashboard-section-kicker">Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ Ø¹Ù…Ù„Ú©Ø±Ø¯</span><h2>Ú©Ø§Ø±Ø§ÛŒÛŒ Ù†ÛŒØ±ÙˆÙ‡Ø§ Ø¨Ù‡ ØªÙÚ©ÛŒÚ© Ø³Ù…Øª</h2></div><span className="dashboard-section-caption">{tw.zone_scope==="own"?"Ù…Ø­Ø¯ÙˆØ¯Ù‡ Ù…Ù†Ø·Ù‚Ù‡ Ø´Ù…Ø§":"Ù¾Ø±Ú©Ø§Ø±ØªØ±ÛŒÙ† Ùˆ Ú©Ù…â€ŒÚ©Ø§Ø±ØªØ±ÛŒÙ† Ù‡Ù…Ú©Ø§Ø±Ø§Ù†"}</span></div>
      <div className="grid2 dashboard-worker-grid">
        {tw.groups.map((g,i)=><WorkerGroup key={g.key} title={g.title} data={g} color={GROUP_COLORS[g.key]||"#0d7a5f"}/>)}
        {tw.groups.length%2===1?<div></div>:null}
      </div>
    </section> : <p className="panel muted" id="dashboard-content-performance" role="tabpanel">Ø¯Ø§Ø¯Ù‡â€ŒØ§ÛŒ Ø¨Ø±Ø§ÛŒ Ù†Ù…Ø§ÛŒØ´ Ú©Ø§Ø±Ø§ÛŒÛŒ Ù†ÛŒØ±ÙˆÙ‡Ø§ Ù†ÛŒØ³Øª.</p>)}
    {activeTab==='insights'&&<div id="dashboard-content-insights" role="tabpanel" aria-labelledby="dashboard-tab-insights"><DashboardManagementInsights stats={s} workers={tw}/></div>}
  </div>);
}


function DashboardDiscipline(){
  const [days,setDays]=useState(-1),[data,setData]=useState(null),[err,setErr]=useState(''),[retry,setRetry]=useState(0);
  const [from,setFrom]=useState(''),[to,setTo]=useState(''),[custom,setCustom]=useState(''),[selected,setSelected]=useState(null);
  const [busy,setBusy]=useState(false),[clock,setClock]=useState(Date.now());
  const mounted=useRef(false),refreshing=useRef(false),offset=useRef(0);
  const query=days===-1?'period=month':days===0?custom:'days='+days;
  const syncClock=v=>{if(Number.isFinite(v?.server_now))offset.current=v.server_now*1000-Date.now();setClock(Date.now());};
  useEffect(()=>{mounted.current=true;const timer=setInterval(()=>setClock(Date.now()),1000);return()=>{mounted.current=false;clearInterval(timer);};},[]);
  useEffect(()=>{
    let alive=true;setSelected(null);setData(null);setErr('');
    if(!query)return;
    GET('/admin/dashboard-discipline?'+query).then(v=>{if(alive){syncClock(v);setData(v);}}).catch(e=>{if(alive)setErr(e?.message||'Ø®Ø·Ø§ Ø¯Ø± Ø¯Ø±ÛŒØ§ÙØª Ù†ØªØ§ÛŒØ¬ Ø°Ø®ÛŒØ±Ù‡â€ŒØ´Ø¯Ù‡')});
    return()=>{alive=false;};
  },[query,retry]);
  const remaining=data?Math.max(0,Math.ceil((Number(data.next_refresh_at)*1000-clock-offset.current)/1000)):0;
  const running=Boolean(data?.job);
  const refresh=async()=>{
    if(!query||refreshing.current||(!running&&remaining>0))return;
    refreshing.current=true;setBusy(true);setErr('');
    try{
      let state=await SEND('POST','/admin/dashboard-discipline?'+query,{action:'start'});
      while(mounted.current&&state?.job){
        syncClock(state);setData(v=>({...v,...state,has_cache:v?.has_cache,generated_at:v?.generated_at}));
        state=await SEND('POST','/admin/dashboard-discipline?'+query,{action:'step',job_id:state.job.id});
      }
      if(mounted.current){const result=await GET('/admin/dashboard-discipline?'+query);if(mounted.current){syncClock(result);setData(result);}}
    }catch(e){
      if(mounted.current){setErr(e?.message||'Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ Ú©Ø§Ù…Ù„ Ù†Ø´Ø¯Ø› Ù†ØªÛŒØ¬Ù‡ Ù‚Ø¨Ù„ÛŒ Ù…Ø­ÙÙˆØ¸ Ø§Ø³Øª.');try{const v=await GET('/admin/dashboard-discipline?'+query);if(mounted.current){syncClock(v);setData(v);}}catch(_){}}
    }finally{refreshing.current=false;if(mounted.current)setBusy(false);}
  };
  const faText=v=>String(v??'').replace(/[0-9]/g,d=>'Û°Û±Û²Û³Û´ÛµÛ¶Û·Û¸Û¹'[Number(d)]);
  const timeLabel=n=>n?new Intl.DateTimeFormat('fa-IR',{timeZone:'Asia/Tehran',dateStyle:'medium',timeStyle:'short'}).format(new Date(n*1000)):'Ù‡Ù†ÙˆØ² Ø§Ù†Ø¬Ø§Ù… Ù†Ø´Ø¯Ù‡';
  const leftLabel=n=>faText(String(Math.floor(n/3600)).padStart(2,'0')+':'+String(Math.floor(n%3600/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0'));
  const hm=n=>fa(Math.floor(n/60))+':'+String(n%60).padStart(2,'0').replace(/[0-9]/g,d=>'Û°Û±Û²Û³Û´ÛµÛ¶Û·Û¸Û¹'[Number(d)]);
  const tables=[{title:'Û±Û° Ù†ÛŒØ±ÙˆÛŒ Ø¯Ø§Ø±Ø§ÛŒ Ø¨ÛŒØ´ØªØ±ÛŒÙ† Ø§ØµÙ„Ø§Ø­Ø§Øª ØªØ±Ø¯Ø¯',rows:data?.corrections,cols:[['ØªØ±Ø¯Ø¯ Ø¯Ø³ØªÛŒ','manual'],['Ø§ØµÙ„Ø§Ø­ Ø³Ø§Ø¹Øª','edits'],['Ù…Ø¬Ù…ÙˆØ¹','total']]},{title:'Û±Û° Ù†ÛŒØ±ÙˆÛŒ Ø¯Ø§Ø±Ø§ÛŒ Ø¨ÛŒØ´ØªØ±ÛŒÙ† Ø¨ÛŒâ€ŒÙ†Ø¸Ù…ÛŒ Ú©Ø§Ø±ÛŒ',rows:data?.irregular,cols:[['Ú©Ø³Ø± Ú©Ø§Ø±','shortage'],['Ø¯ÛŒØ±Ú©Ø±Ø¯','late'],['ØªØ¹Ø¬ÛŒÙ„','early'],['Ø®Ø±ÙˆØ¬ Ø®ÙˆØ¯Ú©Ø§Ø±','auto_close']]}];
  return <section className="panel" dir="rtl" style={{marginTop:16}}>
    <div className="dashboard-section-head" style={{flexWrap:'wrap'}}><div><h2>Ù†Ø¸Ù… Ú©Ø§Ø±ÛŒ Ù†ÛŒØ±ÙˆÙ‡Ø§</h2><span className="muted">Ù†ÛŒØ±ÙˆÙ‡Ø§ÛŒ ÙØ¹Ø§Ù„ Ù…ÙˆØ¸Ù Ø¨Ù‡ Ø­Ø¶ÙˆØ±</span></div><label>Ø¨Ø§Ø²Ù‡ <select disabled={busy} value={days} onChange={e=>setDays(Number(e.target.value))}><option value={-1}>Ù…Ø§Ù‡ Ø¬Ø§Ø±ÛŒ Ø´Ù…Ø³ÛŒ (Ø±ÙˆØ²Ù‡Ø§ÛŒ Ú©Ø§Ù…Ù„)</option>{[7,14,30].map(n=><option key={n} value={n}>{fa(n)} Ø±ÙˆØ² Ø§Ø®ÛŒØ±</option>)}<option value={0}>Ø¨Ø§Ø²Ù‡ Ø¯Ù„Ø®ÙˆØ§Ù‡</option></select></label></div>
    {days===0&&<div className="row" style={{flexWrap:'wrap',gap:10,margin:'12px 0'}}><div><label>Ø§Ø² ØªØ§Ø±ÛŒØ®</label><JDate value={from} onChange={setFrom} portal/></div><div><label>ØªØ§ ØªØ§Ø±ÛŒØ®</label><JDate value={to} onChange={setTo} portal/></div><button className="btn p" disabled={busy||!from||!to||from>to} onClick={()=>{setCustom('from='+encodeURIComponent(from)+'&to='+encodeURIComponent(to));setRetry(n=>n+1)}}>Ø§Ø¹Ù…Ø§Ù„ Ø¨Ø§Ø²Ù‡</button><small className="muted">Ø­Ø¯Ø§Ú©Ø«Ø± Û³Û± Ø±ÙˆØ² Ú©Ø§Ù…Ù„</small></div>}
    {query&&<div className="panel" style={{margin:'12px 0',display:'flex',flexWrap:'wrap',gap:12,alignItems:'center',justifyContent:'space-between'}}>
      <div><b>Ù†ØªØ§ÛŒØ¬ Ø°Ø®ÛŒØ±Ù‡â€ŒØ´Ø¯Ù‡ Ø¯Ø± Ø¯ÛŒØªØ§Ø¨ÛŒØ³</b><div className="muted" style={{fontSize:12}}>Ø¢Ø®Ø±ÛŒÙ† Ù…Ø­Ø§Ø³Ø¨Ù‡ Ø§ÛŒÙ† Ø¨Ø§Ø²Ù‡: {timeLabel(data?.generated_at)}</div>{running&&<div role="status" className="muted">{fa(data.job.processed)} Ù†ÛŒØ±Ùˆ Ø¨Ø±Ø±Ø³ÛŒ Ø´Ø¯Ù‡ Ø§Ø³Øª Â· {faText(data.job.from)} ØªØ§ {faText(data.job.to)}</div>}</div>
      <div style={{display:'grid',gap:5}}><button type="button" className="btn p" disabled={!data||busy||(!running&&remaining>0)} onClick={refresh}>{busy?'Ø¯Ø± Ø­Ø§Ù„ Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒâ€¦':running&&remaining>0?'Ø§Ø¯Ø§Ù…Ù‡ Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ Ø¬Ø¯ÙˆÙ„':'Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ Ø¬Ø¯ÙˆÙ„'}</button>{remaining>0&&<small className="muted">ØªØ§ Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ Ø¬Ø¯ÛŒØ¯: {leftLabel(remaining)}</small>}</div>
    </div>}
    {err&&<div role="alert">{err} {!busy&&<button className="btn" onClick={()=>setRetry(n=>n+1)}>Ø¨Ø§Ø²Ø®ÙˆØ§Ù†ÛŒ Ù†ØªØ§ÛŒØ¬ Ø°Ø®ÛŒØ±Ù‡â€ŒØ´Ø¯Ù‡</button>}</div>}
    {!data?<p className="muted" role="status">{!query?'Ø¨Ø§Ø²Ù‡ ØªØ§Ø±ÛŒØ® Ø±Ø§ Ø§Ù†ØªØ®Ø§Ø¨ Ú©Ù†ÛŒØ¯.':'Ø¯Ø± Ø­Ø§Ù„ Ø¯Ø±ÛŒØ§ÙØª Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø°Ø®ÛŒØ±Ù‡â€ŒØ´Ø¯Ù‡â€¦'}</p>:!data.has_cache?<p className="muted">Ø¨Ø±Ø§ÛŒ Ø§ÛŒÙ† Ø¨Ø§Ø²Ù‡ Ù‡Ù†ÙˆØ² Ù†ØªÛŒØ¬Ù‡ Ø°Ø®ÛŒØ±Ù‡â€ŒØ´Ø¯Ù‡â€ŒØ§ÛŒ ÙˆØ¬ÙˆØ¯ Ù†Ø¯Ø§Ø±Ø¯. {remaining>0&&!running?'Ù¾Ø³ Ø§Ø² Ù¾Ø§ÛŒØ§Ù† Ù…Ø­Ø¯ÙˆØ¯ÛŒØª Û²Û´ Ø³Ø§Ø¹ØªÙ‡ Ù…ÛŒâ€ŒØªÙˆØ§Ù†ÛŒØ¯ Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ Ú©Ù†ÛŒØ¯.':'Ø¨Ø§ Ø¯Ú©Ù…Ù‡ Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ Ø¬Ø¯ÙˆÙ„ Ù…Ø­Ø§Ø³Ø¨Ù‡ Ø±Ø§ Ø¢ØºØ§Ø² Ú©Ù†ÛŒØ¯.'}</p>:<>
    <p className="muted">{String(data.from).replace(/[0-9]/g,d=>'Û°Û±Û²Û³Û´ÛµÛ¶Û·Û¸Û¹'[Number(d)])} ØªØ§ {String(data.to).replace(/[0-9]/g,d=>'Û°Û±Û²Û³Û´ÛµÛ¶Û·Û¸Û¹'[Number(d)])}</p>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,360px),1fr))',gap:12}}>{tables.map(t=><article className="panel" key={t.title} style={{minWidth:0,margin:0}}><h3>{t.title}</h3>{!t.rows?.length?<p className="muted">Ù…ÙˆØ±Ø¯ÛŒ Ø¯Ø± Ø§ÛŒÙ† Ø¨Ø§Ø²Ù‡ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</p>:<div style={{overflowX:'auto'}}><table style={{width:'100%',whiteSpace:'nowrap',fontVariantNumeric:'tabular-nums'}}><thead><tr><th>Ø±ØªØ¨Ù‡</th><th>Ù†Ø§Ù… Ùˆ Ø³Ù…Øª</th>{t.cols.map(([label,key])=><th key={key}>{label}</th>)}</tr></thead><tbody>{t.rows.map((p,i)=><tr key={p.id}><td>{fa(i+1)}</td><td><button type="button" onClick={()=>setSelected({person:p,title:t.title,correction:t.cols[0][1]==='manual'})} className="btn g" style={{display:'flex',alignItems:'center',gap:8,textAlign:'right'}}><span className="avatar" style={{width:38,height:38,borderRadius:'50%',overflow:'hidden',display:'grid',placeItems:'center'}}><AuthenticatedAvatar url={p.photo} name={p.name}/></span><span><b>{p.name}</b><small className="muted" style={{display:'block'}}>{p.role}</small></span></button></td>{t.cols.map(([,key])=><td key={key}>{key==='shortage'?hm(p[key]):fa(p[key])}</td>)}</tr>)}</tbody></table></div>}</article>)}</div>
    <p className="muted" style={{fontSize:12}}>Ù†Ù…Ø§ÛŒØ´ Ø§Ø² Ø¢Ø®Ø±ÛŒÙ† Ù…Ø­Ø§Ø³Ø¨Ù‡ Ø°Ø®ÛŒØ±Ù‡â€ŒØ´Ø¯Ù‡ Ø§Ø³ØªØ› Ø¨Ø§Ø² Ú©Ø±Ø¯Ù† ØµÙØ­Ù‡ ÛŒØ§ ØªØºÛŒÛŒØ± ÙÛŒÙ„ØªØ± Ù…Ø­Ø§Ø³Ø¨Ù‡ ØªØ±Ø¯Ø¯ Ø±Ø§ Ø¯ÙˆØ¨Ø§Ø±Ù‡ Ø§Ø¬Ø±Ø§ Ù†Ù…ÛŒâ€ŒÚ©Ù†Ø¯. Ø±ØªØ¨Ù‡ Ø§ØµÙ„Ø§Ø­Ø§Øª Ø¨Ø± Ø§Ø³Ø§Ø³ Ù…Ø¬Ù…ÙˆØ¹ Ø±Ú©ÙˆØ±Ø¯Ù‡Ø§ÛŒ Ø¯Ø³ØªÛŒ Ùˆ ÙÛŒÙ„Ø¯Ù‡Ø§ÛŒ Ø§ØµÙ„Ø§Ø­â€ŒØ´Ø¯Ù‡ ÛŒÚ©ØªØ§Ø› Ø±ØªØ¨Ù‡ Ø¨ÛŒâ€ŒÙ†Ø¸Ù…ÛŒ Ø§Ø¨ØªØ¯Ø§ Ø¨Ø± Ø§Ø³Ø§Ø³ Ø¯Ù‚Ø§ÛŒÙ‚ Ú©Ø³Ø±ÛŒ Ø§Ø³Øª.</p></>}
    {selected&&<Modal title={'Ø¬Ø²Ø¦ÛŒØ§Øª '+selected.person.name} onClose={()=>setSelected(null)} style={{width:'min(800px,95vw)'}}><p className="muted">{selected.title}</p><div style={{maxHeight:'60vh',overflow:'auto'}}>{(selected.person.details||[]).map((d,i)=><article className="panel" key={i}><b>{String(d.date).replace(/[0-9]/g,x=>'Û°Û±Û²Û³Û´ÛµÛ¶Û·Û¸Û¹'[Number(x)])}</b>{selected.correction?<div>{d.manual.map((m,k)=><p key={k}>ÙˆØ±ÙˆØ¯: {String(m.in||'â€”').replace(/[0-9]/g,x=>'Û°Û±Û²Û³Û´ÛµÛ¶Û·Û¸Û¹'[Number(x)])} | Ø®Ø±ÙˆØ¬: {String(m.out||'â€”').replace(/[0-9]/g,x=>'Û°Û±Û²Û³Û´ÛµÛ¶Û·Û¸Û¹'[Number(x)])}</p>)}</div>:<p>Ú©Ø³Ø± Ú©Ø§Ø±: {hm(d.shortage)} | Ø¯ÛŒØ±Ú©Ø±Ø¯: {hm(d.late)} | ØªØ¹Ø¬ÛŒÙ„: {hm(d.early)} | Ø®Ø±ÙˆØ¬ Ø®ÙˆØ¯Ú©Ø§Ø±: {fa(d.auto_close)}</p>}</article>)}{selected.correction&&(selected.person.edits_detail||[]).map((e,i)=><article className="panel" key={'e'+i}><b>{String(e.date).replace(/[0-9]/g,x=>'Û°Û±Û²Û³Û´ÛµÛ¶Û·Û¸Û¹'[Number(x)])} â€” Ø§ØµÙ„Ø§Ø­ {e.side==='check_in'?'ÙˆØ±ÙˆØ¯':'Ø®Ø±ÙˆØ¬'}</b><p>Ù‚Ø¨Ù„: {String(e.before||'â€”').slice(11,16).replace(/[0-9]/g,x=>'Û°Û±Û²Û³Û´ÛµÛ¶Û·Û¸Û¹'[Number(x)])||'â€”'} | Ø¨Ø¹Ø¯: {String(e.after||'â€”').slice(11,16).replace(/[0-9]/g,x=>'Û°Û±Û²Û³Û´ÛµÛ¶Û·Û¸Û¹'[Number(x)])||'â€”'}</p></article>)}</div></Modal>}
  </section>;
}

function DashboardManagementInsights({stats,workers}){
  const people=(workers?.groups||[]).flatMap(g=>g.top||[]);
  const fields=[['Ø«Ø¨Øª Ø­Ø¶ÙˆØ±', 'attendances'],['Ú†Ú©â€ŒÙ„ÛŒØ³Øª', 'checklists'],['ØªØ°Ú©Ø±', 'notices'],['ÙØ±Ù…', 'forms'],['Ø­Ø¶ÙˆØ± Ù…Ø³Ø¦ÙˆÙ„ÛŒÙ†', 'visits'],['Ú¯Ø²Ø§Ø±Ø´', 'reports']];
  const activities=fields.map(([label,key])=>({label,value:people.reduce((sum,p)=>sum+Math.max(0,Number(p[key])||0),0)}));
  const roleValues=(workers?.groups||[]).map(g=>({label:g.title||'Ø¨Ø¯ÙˆÙ† Ø¹Ù†ÙˆØ§Ù†',value:(g.top||[]).reduce((sum,p)=>sum+Math.max(0,Number(p.total)||0),0)}));
  const topActivity=activities.reduce((best,item)=>item.value>best.value?item:best,{label:'â€”',value:0});
  const Chart=({title,description,rows})=>{
    const max=Math.max(1,...rows.map(x=>x.value));
    return <section className="panel dashboard-analysis-chart" aria-label={title}><h3>{title}</h3><p>{description}</p>
      {rows.length?rows.map((row,i)=><div className="dashboard-analysis-row" key={row.label}>
        <div className="dashboard-analysis-row-head"><span>{row.label}</span><b>{fa(row.value)}</b></div>
        <div className="dashboard-analysis-track" role="meter" aria-label={row.label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={row.value}><span style={{width:(row.value/max*100)+'%',background:i%2?'#0c8a70':'#d8a94c'}}/></div>
      </div>):<div className="muted">Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ú©Ø§ÙÛŒ Ø¨Ø±Ø§ÛŒ Ø±Ø³Ù… Ù†Ù…ÙˆØ¯Ø§Ø± Ù…ÙˆØ¬ÙˆØ¯ Ù†ÛŒØ³Øª.</div>}
    </section>;
  };
  return <section className="dashboard-management-insights" aria-label="ØªØ­Ù„ÛŒÙ„ Ù…Ø¯ÛŒØ±ÛŒØªÛŒ"><div className="dashboard-section-head"><div><span className="dashboard-section-kicker">Ù…Ø±Ú©Ø² ØªØ­Ù„ÛŒÙ„</span><h2>ØªØ­Ù„ÛŒÙ„ Ù…Ø¯ÛŒØ±ÛŒØªÛŒ Ø¹Ù…Ù„ÛŒØ§Øª</h2></div><span className="dashboard-section-caption">ØªØ­Ù„ÛŒÙ„ Ø¯Ø§Ø¯Ù‡â€ŒÙ‡Ø§ÛŒ Ù…ÙˆØ¬ÙˆØ¯ Ø¨Ø¯ÙˆÙ† Ø¨Ø±Ø¢ÙˆØ±Ø¯ ÛŒØ§ Ø¢Ù…Ø§Ø± Ø³Ø§Ø®ØªÚ¯ÛŒ</span></div>
    <div className="dashboard-analysis-summary"><div><span>Ù¾Ø±Ú©Ø§Ø±Ø¨Ø±Ø¯ØªØ±ÛŒÙ† Ù†ÙˆØ¹ ÙØ¹Ø§Ù„ÛŒØª Ø¯Ø± Ù†Ù…ÙˆÙ†Ù‡ Ù†ÛŒØ±ÙˆÙ‡Ø§ÛŒ Ø¨Ø±ØªØ±</span><strong>{topActivity.value?topActivity.label:'Ø¯Ø§Ø¯Ù‡ Ù…ÙˆØ¬ÙˆØ¯ Ù†ÛŒØ³Øª'}</strong></div><div><span>ØªØ¹Ø¯Ø§Ø¯ Ú¯Ø±ÙˆÙ‡â€ŒÙ‡Ø§ÛŒ Ø¯Ø§Ø±Ø§ÛŒ Ø¯Ø§Ø¯Ù‡ Ø¹Ù…Ù„Ú©Ø±Ø¯</span><strong>{fa(roleValues.filter(x=>x.value>0).length)}</strong></div><div><span>ÙÛŒØ´â€ŒÙ‡Ø§ÛŒ Ù¾Ø±Ø¯Ø§Ø®Øªâ€ŒÙ†Ø´Ø¯Ù‡</span><strong>{fa(stats?.unpaid_bills||0)}</strong><small>Ù†ÛŒØ§Ø²Ù…Ù†Ø¯ Ø¨Ø±Ø±Ø³ÛŒ ÙˆØ§Ø­Ø¯ Ù…Ø§Ù„ÛŒ</small></div></div>
    <div className="dashboard-analysis-grid"><Chart title="ØªØ±Ú©ÛŒØ¨ ÙØ¹Ø§Ù„ÛŒØªâ€ŒÙ‡Ø§ÛŒ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡" description="Ù…Ø¬Ù…ÙˆØ¹ ÙØ¹Ø§Ù„ÛŒØªâ€ŒÙ‡Ø§ÛŒ Ù†Ù…ÙˆÙ†Ù‡ Ù†ÛŒØ±ÙˆÙ‡Ø§ÛŒ Ø¨Ø±ØªØ± Ù‡Ø± Ø³Ù…ØªØ› Ù†Ù‡ Ú©Ù„ Ø³Ø§Ø²Ù…Ø§Ù†" rows={activities}/><Chart title="Ù…Ù‚Ø§ÛŒØ³Ù‡ Ø¹Ù…Ù„Ú©Ø±Ø¯ Ú¯Ø±ÙˆÙ‡â€ŒÙ‡Ø§ÛŒ Ø´ØºÙ„ÛŒ" description="Ù…Ø¬Ù…ÙˆØ¹ Ø§Ù…ØªÛŒØ§Ø² Ù†Ù…ÙˆÙ†Ù‡ Ù†ÛŒØ±ÙˆÙ‡Ø§ÛŒ Ø¨Ø±ØªØ± Ù‡Ø± Ú¯Ø±ÙˆÙ‡Ø› Ø¨Ø±Ø§ÛŒ Ù…Ù‚Ø§ÛŒØ³Ù‡ Ø§ÙˆÙ„ÛŒÙ‡" rows={roleValues}/></div>
    <p className="dashboard-analysis-note">Ø§ÛŒÙ† Ù†Ù…ÙˆØ¯Ø§Ø±Ù‡Ø§ Ø¨Ø± Ø§Ø³Ø§Ø³ Ø®Ø±ÙˆØ¬ÛŒ Ù…ÙˆØ¬ÙˆØ¯ Â«Ú©Ø§Ø±Ø§ÛŒÛŒ Ù†ÛŒØ±ÙˆÙ‡Ø§Â» Ù…Ø­Ø§Ø³Ø¨Ù‡ Ù…ÛŒâ€ŒØ´ÙˆÙ†Ø¯. Ú†ÙˆÙ† Ø¯Ø§Ø¯Ù‡â€ŒÙ‡Ø§ÛŒ Ù†Ù…ÙˆÙ†Ù‡ Ø¨Ø±ØªØ±ÛŒÙ†â€ŒÙ‡Ø§ Ú©Ø§Ù…Ù„Ù Ú©Ù„ Ù¾Ø±Ø³Ù†Ù„ Ù†ÛŒØ³ØªØŒ Ø§Ø² Ø¢Ù†â€ŒÙ‡Ø§ Ø¨Ø±Ø§ÛŒ Ø±ØªØ¨Ù‡â€ŒØ¨Ù†Ø¯ÛŒ Ù‚Ø·Ø¹ÛŒ Ù…Ù†Ø§Ø·Ù‚ ÛŒØ§ Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ Ù‡Ù…Ù‡ Ú©Ø§Ø±Ú©Ù†Ø§Ù† Ø§Ø³ØªÙØ§Ø¯Ù‡ Ù†Ú©Ù†ÛŒØ¯.</p>
  </section>;
}

const GROUP_COLORS={supervisor:"#0d7a5f",operator:"#0891b2",admin_staff:"#2563eb",chief_inspector:"#7c3aed",inspector:"#d97706"};
// Ù†Ù…Ø§ÛŒØ´ Ù¾Ø±Ú©Ø§Ø±ØªØ±ÛŒÙ†/Ú©Ù…â€ŒÚ©Ø§Ø±ØªØ±ÛŒÙ† ÛŒÚ© Ú¯Ø±ÙˆÙ‡ Ù†Ù‚Ø´ + Ù¾Ù†Ø¬Ø±Ù‡Ù” Ø¨Ø§Ù„Ù†ÛŒ Ø¬Ø²Ø¦ÛŒØ§Øª Ø¨Ø§ Ú©Ù„ÛŒÚ© Ø±ÙˆÛŒ Ù†Ø§Ù…
function WorkerGroup({title,data,color}){
  const [pop,setPop]=useState(null);
  const d=data||{top:[],bottom:[]};
  const Row=(x,i,rank)=><li key={(rank?'t':'b')+(x.id||i)}><button type="button" className="dashboard-worker-person" onClick={()=>setPop({x})} aria-label={"Ù…Ø´Ø§Ù‡Ø¯Ù‡ Ø¬Ø²Ø¦ÛŒØ§Øª Ø¹Ù…Ù„Ú©Ø±Ø¯ "+x.name}><span className="dashboard-worker-rank">{fa(i+1)}</span><span className="dashboard-worker-name">{x.name}</span><strong>{fa(x.total||0)}</strong><span className="dashboard-worker-arrow" aria-hidden="true">â€¹</span></button></li>;
  return(<div className="panel dashboard-worker-card" style={{"--worker-accent":color}}><div className="dashboard-worker-card-head"><span className="dashboard-worker-indicator" aria-hidden="true"/><h3>{title}</h3></div>
    {(!d.top||d.top.length===0)&&(!d.bottom||d.bottom.length===0)?<p className="muted">Ø¯Ø§Ø¯Ù‡â€ŒØ§ÛŒ Ø¨Ø±Ø§ÛŒ Ø§ÛŒÙ† Ø³Ù…Øª Ù…ÙˆØ¬ÙˆØ¯ Ù†ÛŒØ³Øª.</p>:<>
      <div className="dashboard-worker-subhead"><span>Ù¾Ø±Ú©Ø§Ø±ØªØ±ÛŒÙ†</span><span>Ù…Ø¬Ù…ÙˆØ¹ ÙØ¹Ø§Ù„ÛŒØª</span></div>
      <ol className="dashboard-worker-list">{(d.top||[]).map((x,i)=>Row(x,i,true))}</ol>
      <div className="dashboard-worker-subhead dashboard-worker-subhead-bottom"><span>Ú©Ù…â€ŒÚ©Ø§Ø±ØªØ±ÛŒÙ†</span><span>Ù…Ø¬Ù…ÙˆØ¹ ÙØ¹Ø§Ù„ÛŒØª</span></div>
      <ol className="dashboard-worker-list">{(d.bottom||[]).map((x,i)=>Row(x,i,false))}</ol></>}
    <p className="dashboard-worker-hint">Ø¨Ø±Ø§ÛŒ Ù…Ø´Ø§Ù‡Ø¯Ù‡ Ø±ÛŒØ² ÙØ¹Ø§Ù„ÛŒØªâ€ŒÙ‡Ø§ØŒ Ù†Ø§Ù… Ù‡Ø± Ù‡Ù…Ú©Ø§Ø± Ø±Ø§ Ø§Ù†ØªØ®Ø§Ø¨ Ú©Ù†ÛŒØ¯.</p>
    {pop&&<WorkerPop x={pop.x} onClose={()=>setPop(null)}/>}
  </div>);
}
function WorkerPop({x,onClose}){
  const items=[["Ø«Ø¨Øª Ø­Ø¶ÙˆØ± Ø±Ø§Ù†Ù†Ø¯Ú¯Ø§Ù†",x.attendances],["Ú†Ú©â€ŒÙ„ÛŒØ³Øª Ø§Ù†Ø¬Ø§Ù…â€ŒØ´Ø¯Ù‡",x.checklists],["ØªØ°Ú©Ø± Ø¯Ø§Ø¯Ù‡â€ŒØ´Ø¯Ù‡",x.notices],["ØªÚ©Ù…ÛŒÙ„ ÙØ±Ù…",x.forms],["Ø­Ø¶ÙˆØ± Ù…Ø³Ø¦ÙˆÙ„ÛŒÙ†",x.visits],["Ú¯Ø²Ø§Ø±Ø´ Ø§Ø±Ø³Ø§Ù„ÛŒ",x.reports]];
  return(<div className="modal-bg" onClick={onClose}><div className="modal" style={{maxWidth:360}} onClick={e=>e.stopPropagation()}>
    <h3 style={{display:"flex",justifyContent:"space-between"}}><span>{x.name}</span><b style={{color:"var(--brand)"}}>Ù…Ø¬Ù…ÙˆØ¹: {fa(x.total)}</b></h3>
    <div style={{fontSize:12,color:"var(--muted)",marginBottom:10}}>{x.role}</div>
    <table><tbody>{items.map(([l,n],i)=><tr key={i}><td>{l}</td><td style={{textAlign:"left"}}><b>{fa(n||0)}</b></td></tr>)}</tbody></table>
    <button className="btn g" style={{marginTop:14,width:"100%"}} onClick={onClose}>Ø¨Ø³ØªÙ†</button>
  </div></div>);
}

// Only one outstanding poll per mounted view. Hidden tabs do not consume DB slots.
function startVisiblePolling(load,intervalMs=15000){
  let stopped=false,running=false,timer=null;
  const schedule=()=>{if(!stopped&&!document.hidden&&timer===null)timer=setTimeout(()=>{timer=null;run();},intervalMs);};
  const run=async()=>{if(stopped||document.hidden||running)return;running=true;try{await load();}catch(_){}finally{running=false;schedule();}};
  const visibility=()=>{if(timer!==null){clearTimeout(timer);timer=null;}if(!document.hidden)run();};
  document.addEventListener('visibilitychange',visibility);run();
  return()=>{stopped=true;if(timer!==null)clearTimeout(timer);document.removeEventListener('visibilitychange',visibility);};
}
// Manual snapshots: one initial read, no background network traffic, no overlapping refresh.
function useManualSnapshot(load){
  const busyRef=useRef(false),mounted=useRef(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const refresh=async()=>{
    if(busyRef.current||!mounted.current)return;
    busyRef.current=true;setBusy(true);setError('');
    try{await load();}catch(e){if(mounted.current)setError(e.message||'Ø¯Ø±ÛŒØ§ÙØª Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯');}
    finally{busyRef.current=false;if(mounted.current)setBusy(false);}
  };
  useEffect(()=>{mounted.current=true;refresh();return()=>{mounted.current=false;};},[]);
  return {refresh,busy,error};
}
function StationExits(){
  const [rows,setRows]=useState([]);
  const {refresh,busy,error}=useManualSnapshot(()=>db.stationExits().then(r=>setRows(r||[])));
  return(<div className="panel" style={{marginTop:14}}>
    <h3 style={{display:"flex",justifyContent:"space-between"}}><span>ğŸš¶ Ø®Ø±ÙˆØ¬ Ù†ÛŒØ±Ùˆ Ø§Ø² Ù…Ø­Ø¯ÙˆØ¯Ù‡Ù” Ø§ÛŒØ³ØªÚ¯Ø§Ù‡ (Ø§Ù…Ø±ÙˆØ²)</span><span className="badge b-no">{fa(rows.length)}</span></h3>
    <button className="btn g" disabled={busy} onClick={refresh}>{busy?"Ø¯Ø± Ø­Ø§Ù„ Ø¯Ø±ÛŒØ§ÙØªâ€¦":"Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ Ø¯Ø³ØªÛŒ"}</button>{error&&<p role="alert">{error}</p>}
    <div style={{maxHeight:240,overflow:"auto"}}>
      <table><thead><tr><th>Ù†ÛŒØ±Ùˆ</th><th>Ø³Ù…Øª</th><th>Ø§ÛŒØ³ØªÚ¯Ø§Ù‡/Ø®Ø·</th><th>Ø²Ù…Ø§Ù† Ø®Ø±ÙˆØ¬</th><th>Ù†Ø´Ø§Ù†</th></tr></thead>
      <tbody>{rows.length?rows.map(x=><tr key={x.id}>
        <td><b>{x.name}</b></td><td>{x.role||"â€”"}</td>
        <td>{x.station_name||"â€”"}{x.line_code?` (Ø®Ø· ${x.line_code})`:""}</td>
        <td>{fj(x.exited_at)}</td>
        <td>{x.lat?<a className="btn g" style={{textDecoration:"none"}} target="_blank" rel="noopener" href={`https://maps.google.com/?q=${x.lat},${x.lng}`}>Ù†Ø´Ø§Ù†</a>:"â€”"}</td></tr>)
        :<tr><td colSpan={5} className="muted" style={{textAlign:"center"}}>Ø§Ù…Ø±ÙˆØ² Ø®Ø±ÙˆØ¬ÛŒ Ø§Ø² Ù…Ø­Ø¯ÙˆØ¯Ù‡Ù” Ø§ÛŒØ³ØªÚ¯Ø§Ù‡ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</td></tr>}</tbody></table>
    </div>
  </div>);
}

function PresenceLists(){
  const [d,setD]=useState({online:[],offline:[],inactive:[]});
  const {refresh,busy,error}=useManualSnapshot(()=>db.presence().then(setD));
  const Col=({title,items,color})=>(<div className="panel" style={{margin:0}}>
    <h3 style={{display:"flex",justifyContent:"space-between"}}><span><span style={{color}}>â—</span> {title}</span><span className="badge b-ok">{fa(items.length)}</span></h3>
    <div style={{maxHeight:220,overflow:"auto"}}>{items.length?items.map(x=><div key={x.id} className="card-p" style={{display:"block",padding:"7px 9px"}}>
      <b style={{fontSize:13}}>{x.name}</b><div className="muted" style={{fontSize:11}}>{x.role}{x.captured_at?(" Â· "+fj(x.captured_at)):""}</div></div>):<p className="muted" style={{fontSize:12}}>â€”</p>}</div>
  </div>);
  return(<div>
    <button className="btn g" disabled={busy} onClick={refresh}>{busy?"Ø¯Ø± Ø­Ø§Ù„ Ø¯Ø±ÛŒØ§ÙØªâ€¦":"Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ Ø¯Ø³ØªÛŒ ÙˆØ¶Ø¹ÛŒØª Ù†ÛŒØ±ÙˆÙ‡Ø§"}</button>{error&&<p role="alert">{error}</p>}
    <div className="grid3" style={{marginTop:14,gap:12,display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))"}}>
      <Col title="Ø¢Ù†Ù„Ø§ÛŒÙ†" items={d.online} color="#16a06a"/>
      <Col title="ØºÛŒØ±ÙØ¹Ø§Ù„ (Ø¨Ø¯ÙˆÙ† Ù…ÙˆÙ‚Ø¹ÛŒØª)" items={d.inactive} color="#f6c324"/>
      <Col title="Ø¢ÙÙ„Ø§ÛŒÙ†" items={d.offline} color="#8a93a6"/>
    </div>
  </div>);
}

// Ø§Ù†ØªØ®Ø§Ø¨Ú¯Ø± Ú©Ø§Ø±Ø¨Ø± Ø¨Ø§ Ø¬Ø³ØªØ¬Ùˆ (ØªØ§ÛŒÙ¾ Ø¨Ø®Ø´ÛŒ Ø§Ø² Ù†Ø§Ù…/Ù†Ø§Ù…â€ŒØ®Ø§Ù†ÙˆØ§Ø¯Ú¯ÛŒ)
function UserPicker({users,value,onChange,placeholder}){
  const [q,setQ]=useState(""); const [open,setOpen]=useState(false);
  const list=users||[];
  const sel=list.find(u=>String(u.id)===String(value));
  const selName=sel?((sel.first_name||"")+" "+(sel.last_name||"")):"";
  const f=q.trim();
  const filtered=f?list.filter(u=>((u.first_name||"")+" "+(u.last_name||"")).includes(f)).slice(0,30):list.slice(0,30);
  return(<div style={{position:"relative",minWidth:240}}>
    <input className="input" placeholder={placeholder||"Ø¬Ø³ØªØ¬ÙˆÛŒ Ú©Ø§Ø±Ø¨Ø±â€¦"} value={open?q:(selName||q)}
      onFocus={()=>{setOpen(true);setQ("");}} onChange={e=>{setQ(e.target.value);setOpen(true);}}/>
    {open&&<div style={{position:"absolute",top:"100%",right:0,left:0,background:"#fff",border:"1px solid var(--line)",borderRadius:10,boxShadow:"var(--shadow)",zIndex:50,maxHeight:240,overflow:"auto",marginTop:4}}>
      {filtered.length?filtered.map(u=><div key={u.id} className="card-p" style={{margin:6,cursor:"pointer"}}
        onClick={()=>{onChange(String(u.id));setOpen(false);setQ("");}}>
        <b style={{fontSize:13}}>{u.first_name} {u.last_name}</b> <small className="muted">{u.role_title||""}</small></div>)
        :<p className="muted" style={{padding:10,fontSize:12}}>Ù…ÙˆØ±Ø¯ÛŒ ÛŒØ§ÙØª Ù†Ø´Ø¯.</p>}
    </div>}
  </div>);
}

const mapEscapeHtml=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
// ÙÛŒÙ„ØªØ± Ù†Ù…Ø§ÛŒØ´ Ù†Ù‚Ø´Ù‡Ù” Ø²Ù†Ø¯Ù‡: Ø¨Ø± Ø§Ø³Ø§Ø³ Ø³Ù…Øª ÛŒØ§ Ø§Ø´Ø®Ø§Øµ Ø®Ø§Øµ (Ø¨Ø±Ø§ÛŒ Ø§ÙØ²Ø§ÛŒØ´ Ø³Ø±Ø¹Øª Ù†Ù…Ø§ÛŒØ´)
function MapFilters({allUsers,roleFilter,setRoleFilter,personFilter,setPersonFilter,onApply}){
  const [roles,setRoles]=React.useState([]);
  const [q,setQ]=React.useState("");
  React.useEffect(()=>{ db.roles().then(rs=>setRoles(rs||[])).catch(()=>{}); },[]);
  const toggleRole=(id)=>{ const cur=roleFilter?[...roleFilter]:[]; const i=cur.indexOf(String(id)); i>=0?cur.splice(i,1):cur.push(String(id)); setRoleFilter(cur.length?cur:null); };
  const togglePerson=(id)=>{ const cur=personFilter?[...personFilter]:[]; const i=cur.indexOf(String(id)); i>=0?cur.splice(i,1):cur.push(String(id)); setPersonFilter(cur.length?cur:null); };
  const filtered=q.trim()?allUsers.filter(u=>((u.first_name||"")+" "+(u.last_name||"")).includes(q.trim())):allUsers;
  return(<section className="live-map-filters" aria-label="ÙÛŒÙ„ØªØ± Ù†ÛŒØ±ÙˆÙ‡Ø§ÛŒ Ø±ÙˆÛŒ Ù†Ù‚Ø´Ù‡">
    <p>Ø¨Ø±Ø§ÛŒ Ù†Ù…Ø§ÛŒØ´ Ø³Ø±ÛŒØ¹â€ŒØªØ± Ù†Ù‚Ø´Ù‡ØŒ Ø³Ù…Øªâ€ŒÙ‡Ø§ ÛŒØ§ Ø§Ø´Ø®Ø§Øµ Ù…ÙˆØ±Ø¯Ù†Ø¸Ø± Ø±Ø§ Ø§Ù†ØªØ®Ø§Ø¨ Ú©Ù†ÛŒØ¯. Ø¨Ø¯ÙˆÙ† Ø§Ù†ØªØ®Ø§Ø¨ØŒ Ù‡Ù…Ù‡ Ù†Ù…Ø§ÛŒØ´ Ø¯Ø§Ø¯Ù‡ Ù…ÛŒâ€ŒØ´ÙˆÙ†Ø¯.</p>
    <div style={{marginBottom:10}}>
      <b style={{fontSize:13}}>Ù†Ù…Ø§ÛŒØ´ Ø¨Ø± Ø§Ø³Ø§Ø³ Ø³Ù…Øª:</b>
      <div style={{display:"flex",flexWrap:"wrap",gap:6,marginTop:6}}>
        {roles.map(r=>{ const on=roleFilter&&roleFilter.includes(String(r.id)); return(
          <label key={r.id} style={{display:"inline-flex",alignItems:"center",gap:4,fontSize:12,background:on?"var(--brand)":"#fff",color:on?"#fff":"var(--ink)",borderRadius:8,padding:"4px 10px",cursor:"pointer",border:"1px solid var(--line)"}}>
            <input type="checkbox" checked={!!on} onChange={()=>toggleRole(r.id)} style={{margin:0}}/>{r.title}</label>); })}
      </div>
    </div>
    <div>
      <b style={{fontSize:13}}>ÛŒØ§ Ù†Ù…Ø§ÛŒØ´ Ø§Ø´Ø®Ø§Øµ Ù…Ø´Ø®Øµ:</b>
      <input className="input" aria-label="Ø¬Ø³Øªâ€ŒÙˆØ¬ÙˆÛŒ Ù†Ø§Ù… Ø´Ø®Øµ Ø¨Ø±Ø§ÛŒ ÙÛŒÙ„ØªØ± Ù†Ù‚Ø´Ù‡" style={{marginTop:6,marginBottom:6}} placeholder="Ø¬Ø³ØªØ¬ÙˆÛŒ Ù†Ø§Ù… Ø´Ø®Øµâ€¦" value={q} onChange={e=>setQ(e.target.value)}/>
      <div style={{display:"flex",flexWrap:"wrap",gap:6,maxHeight:160,overflowY:"auto"}}>
        {filtered.slice(0,100).map(u=>{ const on=personFilter&&personFilter.includes(String(u.id)); return(
          <label key={u.id} style={{display:"inline-flex",alignItems:"center",gap:4,fontSize:12,background:on?"var(--brand)":"#fff",color:on?"#fff":"var(--ink)",borderRadius:8,padding:"4px 10px",cursor:"pointer",border:"1px solid var(--line)"}}>
            <input type="checkbox" checked={!!on} onChange={()=>togglePerson(u.id)} style={{margin:0}}/>{u.first_name} {u.last_name}</label>); })}
      </div>
    </div>
    <div className="row" style={{gap:8,marginTop:10}}>
      <button className="btn p" onClick={onApply}>Ø§Ø¹Ù…Ø§Ù„ ÙÛŒÙ„ØªØ±</button>
      <button className="btn g" onClick={()=>{setRoleFilter(null);setPersonFilter(null);onApply({roles:null,people:null});}}>Ù†Ù…Ø§ÛŒØ´ Ù‡Ù…Ù‡</button>
    </div>
  </section>);
}

// Ú©Ù†ØªØ±Ù„ Ù¾Ø®Ø´ Ù…Ø³ÛŒØ± Ø·ÛŒâ€ŒØ´Ø¯Ù‡ Ø±ÙˆÛŒ Ù†Ù‚Ø´Ù‡ Ø¨Ø§ Ù†Ø´Ø§Ù†Ú¯Ø± Ù…ØªØ­Ø±Ú©ØŒ ØªÙ†Ø¸ÛŒÙ… Ø³Ø±Ø¹Øª Ùˆ Ù…ÛŒØ§Ù†Ú¯ÛŒÙ† Ø³Ø±Ø¹Øª Ø¨ÛŒÙ† Ù†Ù‚Ø§Ø·
function PlaybackControls({trkPts,pbIdx,setPbIdx,pbPlaying,setPbPlaying,pbSpeed,setPbSpeed,mapRef,pbMarkerRef,pbIvRef}){
  const pts=(trkPts||[]).filter(p=>p.lat&&p.lng);
  // ÙØ§ØµÙ„Ù‡Ù” Ù‡Ø§ÙˆØ±Ø³Ø§ÛŒÙ† Ø¨ÛŒÙ† Ø¯Ùˆ Ù†Ù‚Ø·Ù‡ (Ù…ØªØ±)
  const dist=(a,b)=>{ const R=6371000, toR=x=>x*Math.PI/180;
    const dLat=toR(b.lat-a.lat), dLng=toR(b.lng-a.lng);
    const s=Math.sin(dLat/2)**2+Math.cos(toR(a.lat))*Math.cos(toR(b.lat))*Math.sin(dLng/2)**2;
    return 2*R*Math.asin(Math.sqrt(s)); };
  // Ù…ÛŒØ§Ù†Ú¯ÛŒÙ† Ø³Ø±Ø¹Øª Ø¨ÛŒÙ† Ù†Ù‚Ø·Ù‡Ù” ÙØ¹Ù„ÛŒ Ùˆ Ù‚Ø¨Ù„ÛŒ (km/h)
  const speedAt=(i)=>{ if(i<=0||i>=pts.length)return 0;
    const a=pts[i-1], b=pts[i];
    const d=dist({lat:+a.lat,lng:+a.lng},{lat:+b.lat,lng:+b.lng}); // Ù…ØªØ±
    const dt=(new Date(b.captured_at)-new Date(a.captured_at))/1000; // Ø«Ø§Ù†ÛŒÙ‡
    if(dt<=0)return 0; return (d/dt)*3.6; };
  // Ù‚Ø±Ø§Ø±Ø¯Ø§Ø¯Ù† Ù†Ø´Ø§Ù†Ú¯Ø± Ø±ÙˆÛŒ Ù†Ù‚Ø·Ù‡Ù” ÙØ¹Ù„ÛŒ
  const placeMarker=(i)=>{ const map=mapRef.current; if(!map||!pts[i])return;
    const ll=[+pts[i].lat,+pts[i].lng];
    if(!pbMarkerRef.current){ pbMarkerRef.current=L.circleMarker(ll,{radius:9,color:"#fff",weight:3,fillColor:"#e3342f",fillOpacity:1}).addTo(map); }
    else pbMarkerRef.current.setLatLng(ll);
    map.panTo(ll,{animate:true,duration:0.3}); };
  React.useEffect(()=>{ if(pts.length)placeMarker(pbIdx); },[pbIdx]);
  React.useEffect(()=>{
    if(pbPlaying){
      pbIvRef.current=setInterval(()=>{
        setPbIdx(prev=>{ if(prev>=pts.length-1){ setPbPlaying(false); return prev; } return prev+1; });
      }, Math.max(120, 1000/pbSpeed));
    } else if(pbIvRef.current){ clearInterval(pbIvRef.current); pbIvRef.current=null; }
    return()=>{ if(pbIvRef.current){clearInterval(pbIvRef.current);pbIvRef.current=null;} };
  },[pbPlaying,pbSpeed]);
  React.useEffect(()=>()=>{ const map=mapRef.current; if(pbMarkerRef.current&&map){map.removeLayer(pbMarkerRef.current);pbMarkerRef.current=null;} },[]);
  if(!pts.length)return null;
  const cur=pts[pbIdx]||{}; const spd=speedAt(pbIdx);
  return(<div style={{background:"var(--brand-soft,#eef7f3)",borderRadius:10,padding:12,marginBottom:12,border:"1px solid var(--line)"}}>
    <div className="row" style={{gap:10,alignItems:"center",flexWrap:"wrap"}}>
      <button className="btn p" onClick={()=>setPbPlaying(!pbPlaying)} style={{minWidth:90}}>{pbPlaying?"â¸ ØªÙˆÙ‚Ù":"â–¶ Ù¾Ø®Ø´ Ù…Ø³ÛŒØ±"}</button>
      <button className="btn g" onClick={()=>{setPbPlaying(false);setPbIdx(0);}}>â® Ø§Ø¨ØªØ¯Ø§</button>
      <span className="label">Ø³Ø±Ø¹Øª Ù¾Ø®Ø´:</span>
      <select className="input" style={{maxWidth:90,padding:"5px 8px"}} value={pbSpeed} onChange={e=>setPbSpeed(+e.target.value)}>
        <option value="0.5">Û°Ù«ÛµÃ—</option><option value="1">Û±Ã—</option><option value="2">Û²Ã—</option><option value="4">Û´Ã—</option><option value="8">Û¸Ã—</option>
      </select>
    </div>
    <input type="range" min="0" max={pts.length-1} value={pbIdx} onChange={e=>{setPbPlaying(false);setPbIdx(+e.target.value);}} style={{width:"100%",marginTop:12,accentColor:"#0d7a5f"}}/>
    <div className="row" style={{justifyContent:"space-between",fontSize:12.5,marginTop:6,flexWrap:"wrap",gap:6}}>
      <span>Ù†Ù‚Ø·Ù‡ {fa(pbIdx+1)} Ø§Ø² {fa(pts.length)}</span>
      <span>{cur.captured_at?fj(cur.captured_at):""}</span>
      <span style={{fontWeight:700,color:spd>0?"#0d7a5f":"var(--muted)"}}>Ù…ÛŒØ§Ù†Ú¯ÛŒÙ† Ø³Ø±Ø¹Øª: {fa(Math.round(spd))} km/h</span>
    </div>
  </div>);
}

function LiveMap(){
  const ref=useRef(); const mapRef=useRef(); const lineRef=useRef(); const layerRef=useRef(); const [mode,setMode]=useState("live");
  const [people,setPeople]=useState([]); const [trkUser,setTrkUser]=useState(""); const trkIv=useRef(null);
  const [fromD,setFromD]=useState(""); const [toD,setToD]=useState(""); const [trkInfo,setTrkInfo]=useState(null);
  const [trkPts,setTrkPts]=useState(null); const [fences,setFences]=useState([]); const [trkExits,setTrkExits]=useState([]);
  const [fromT,setFromT]=useState("00:00"); const [toT,setToT]=useState("23:59");
  const [onlineUsers,setOnlineUsers]=useState([]); const [allUsers,setAllUsers]=useState([]);
  useEffect(()=>{ db.usersLite().then(l=>setAllUsers((l||[]).slice().sort((a,b)=>((a.first_name||'')+' '+(a.last_name||'')).localeCompare((b.first_name||'')+' '+(b.last_name||''),'fa')))).catch(()=>{}); },[]);
  const [mapProvider,setMapProvider]=useState(localStorage.mapProvider||"osm");
  const [shiftFilter,setShiftFilter]=useState(()=>localStorage.liveShiftFilter==="1");
  const [onlyOnline,setOnlyOnline]=useState(()=>localStorage.liveOnlyOnline==="1");
  const onlyOnlineRef=useRef(onlyOnline);
  const shiftFilterRef=useRef(shiftFilter);
  const liveRequestRef=useRef(false); const liveMountedRef=useRef(false); const refreshPendingRef=useRef(false);
  const [liveLoading,setLiveLoading]=useState(true); const [liveError,setLiveError]=useState('');
  const [liveUpdated,setLiveUpdated]=useState(null);
  const [mapDiagnostic,setMapDiagnostic]=useState(null); const [diagnosticBusy,setDiagnosticBusy]=useState(false);
  const diagnoseMap=async()=>{if(diagnosticBusy)return;setDiagnosticBusy(true);try{setMapDiagnostic(await GET('/locations/live-diagnostics'+(shiftFilterRef.current?'?shift_only=1':''),{timeoutMs:20000}));}catch(error){setMapDiagnostic({error:error.message});}finally{setDiagnosticBusy(false);}};
  useEffect(()=>{ onlyOnlineRef.current=onlyOnline; localStorage.liveOnlyOnline=onlyOnline?"1":""; },[onlyOnline]);
  const [roleFilter,setRoleFilter]=useState(()=>{ try{return JSON.parse(localStorage.liveRoleFilter||"null");}catch(e){return null;} }); // null = Ù‡Ù…Ù‡
  const [personFilter,setPersonFilter]=useState(()=>{ try{return JSON.parse(localStorage.livePersonFilter||"null");}catch(e){return null;} }); // null = Ù‡Ù…Ù‡
  const [showFilters,setShowFilters]=useState(false);
  // ÙˆØ¶Ø¹ÛŒØª Ù¾Ø®Ø´ Ù…Ø³ÛŒØ± (playback)
  const [pbIdx,setPbIdx]=useState(0); const [pbPlaying,setPbPlaying]=useState(false); const [pbSpeed,setPbSpeed]=useState(1);
  const pbMarkerRef=useRef(null); const pbIvRef=useRef(null);
  const [viewTab,setViewTab]=useState("main"); // main | live | report | exits
  const roleFilterRef=useRef(roleFilter); const personFilterRef=useRef(personFilter);
  useEffect(()=>{ roleFilterRef.current=roleFilter; localStorage.liveRoleFilter=JSON.stringify(roleFilter); },[roleFilter]);
  useEffect(()=>{ personFilterRef.current=personFilter; localStorage.livePersonFilter=JSON.stringify(personFilter); },[personFilter]);
  const [mapKeys,setMapKeys]=useState({});
  useEffect(()=>{ db.settings().then(s=>setMapKeys({neshan:s.neshan_api_key||"",balad:s.balad_api_key||""})).catch(()=>{}); },[]);
  const baseRef=useRef(null);
  const tileFor=(prov)=>{ const k=mapKeys||{};
    switch(prov){
      case "google": return {url:"https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}",opts:{attribution:"Â© Google",maxZoom:20}};
      case "google_sat": return {url:"https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}",opts:{attribution:"Â© Google",maxZoom:20}};
      case "balad": return {url:"https://tile-{s}.balad.ir/v1/main/{z}/{x}/{y}.png",opts:{attribution:"Â© Ø¨Ù„Ø¯",subdomains:["a","b","c"],maxZoom:18}};
      case "neshan":
        // ØªØ§ÛŒÙ„ Ù†Ø´Ø§Ù† Ø§Ø² Ø·Ø±ÛŒÙ‚ Ø³Ø±ÙˆØ± SDK Ù†Ø´Ø§Ù† (Ø¨Ø§ Ú©Ù„ÛŒØ¯ ÙˆØ¨). Ø§Ù„Ú¯ÙˆÛŒ Ø±Ø³Ù…ÛŒ SDK Ù†Ø´Ø§Ù†.
        if(k.neshan) return {url:"https://static.neshan.org/sdk/leaflet/1.4.0/standard-day/{z}/{x}/{y}.png",opts:{attribution:"Â© Ù†Ø´Ø§Ù†",maxZoom:19},note:false};
        return {url:"https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",opts:{attribution:"Â© OSM (Ú©Ù„ÛŒØ¯ Ù†Ø´Ø§Ù† ØªÙ†Ø¸ÛŒÙ… Ù†Ø´Ø¯Ù‡)",maxZoom:19},note:true};
      default: return {url:"https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",opts:{attribution:"Â© OpenStreetMap",maxZoom:19}};
    }
  };
  const applyBase=(prov)=>{ const map=mapRef.current; if(!map)return;
    if(baseRef.current){ map.removeLayer(baseRef.current); baseRef.current=null; }
    const t=tileFor(prov);
    const opts={...t.opts, crossOrigin:true};
    const layer=L.tileLayer(t.url,opts);
    // Ø§Ú¯Ø± ØªØ§ÛŒÙ„ Ù†Ø´Ø§Ù† Ù„ÙˆØ¯ Ù†Ø´Ø¯ (Ù…Ø«Ù„Ø§Ù‹ Ø¯Ø§Ù…Ù†Ù‡ whitelist Ù†Ø´Ø¯Ù‡)ØŒ Ø®ÙˆØ¯Ú©Ø§Ø± Ø¨Ù‡ OpenStreetMap Ø¨Ø±Ú¯Ø±Ø¯
    if(prov==="neshan"){
      let errCount=0;
      layer.on("tileerror",()=>{ errCount++; if(errCount>=3 && baseRef.current===layer){
        map.removeLayer(layer);
        baseRef.current=L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:"Â© OSM (Ù†Ø´Ø§Ù† Ø¯Ø± Ø¯Ø³ØªØ±Ø³ Ù†Ø¨ÙˆØ¯)",maxZoom:19,crossOrigin:true}).addTo(map);
        if(baseRef.current.bringToBack)baseRef.current.bringToBack();
      }});
    }
    baseRef.current=layer.addTo(map); if(baseRef.current.bringToBack)baseRef.current.bringToBack();
  };
  useEffect(()=>{if(mapRef.current&&mapProvider==="neshan")applyBase(mapProvider);},[mapKeys.neshan]);
  const changeProvider=(prov)=>{ setMapProvider(prov); localStorage.mapProvider=prov; applyBase(prov); };
  // Ø±Ù†Ú¯ Ø®Ø· Ø¯ÙˆØ± ØªØµÙˆÛŒØ± Ø¨Ø± Ø§Ø³Ø§Ø³ Ø³Ø·Ø­/Ù†Ù‚Ø´ Ú©Ø§Ø±Ø¨Ø±
  const roleColor=(u)=>{ const r=(u.role_title||""); const lv=+u.level||0;
    if(r.includes("Ù…Ø¯ÛŒØ± Ú©Ù„"))return "#7c3aed";
    if(r.includes("Ø¨Ø§Ø²Ø±Ø³ÛŒ")||r.includes("Ø³Ø±Ø¨Ø§Ø²Ø±Ø³"))return "#d97706";
    if(r.includes("Ø¨Ø§Ø²Ø±Ø³"))return "#dc2626";
    if(r.includes("Ø§Ù¾Ø±Ø§ØªÙˆØ±"))return "#0891b2";
    if(r.includes("Ù†Ø§Ø¸Ø±"))return "#0d7a5f";
    if(lv>=8)return "#7c3aed"; if(lv>=6)return "#d97706"; return "#0d7a5f"; };
  const markersRef=useRef({});
  const liveDataRef=useRef([]);
  const focusRef=useRef(""); // Ú©Ø§Ø±Ø¨Ø± Ù…Ù†ØªØ®Ø¨ Ø¨Ø±Ø§ÛŒ Ù†Ù…Ø§ÛŒØ´ Ø§Ù†Ø­ØµØ§Ø±ÛŒ Ø±ÙˆÛŒ Ù†Ù‚Ø´Ù‡
  const centerRef=useRef(false);
  const markerHtml=(u)=>{ const online=!!(+u.online); const ring=roleColor(u);
    const initials=((u.first_name||"ØŸ")[0]||"")+((u.last_name||"")[0]||"");
    const safePhoto=typeof u.photo==="string"&&(/^(https?:\/\/|\/)/i).test(u.photo)?u.photo:"";
    const dim=online?1:0.5;
    return `<div style="position:relative;width:42px;height:52px;opacity:${dim}">
      <div style="width:40px;height:40px;border-radius:50%;border:3px solid ${ring};box-shadow:0 2px 6px rgba(0,0,0,.4);background:${ring};display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:13px;overflow:hidden">${safePhoto?`<img src="${mapEscapeHtml(safePhoto)}" alt="" style="width:100%;height:100%;object-fit:cover"/>`:mapEscapeHtml(initials)}</div>
      <div style="position:absolute;bottom:0;left:50%;transform:translateX(-50%);width:0;height:0;border-left:7px solid transparent;border-right:7px solid transparent;border-top:10px solid ${ring}"></div>
      <div style="position:absolute;top:-2px;right:-2px;width:11px;height:11px;border-radius:50%;border:2px solid #fff;background:${online?"#16a06a":"#9aa6b6"}"></div>
      ${(+u.vpn_on)?'<div style="position:absolute;top:-4px;left:-4px;background:#dc2626;color:#fff;font-size:8px;font-weight:700;border-radius:4px;padding:0 3px">VPN</div>':''}
      ${(+u.via_gsm)?'<div style="position:absolute;bottom:8px;left:-6px;background:#d97706;color:#fff;font-size:9px;font-weight:700;border-radius:8px;padding:1px 4px;box-shadow:0 1px 3px rgba(0,0,0,.4)">ğŸ“¶</div>':''}
    </div>`; };
  const popupHtml=(u)=>{ const online=!!(+u.online); const mins=Math.max(0,Math.floor((+u.secs_ago||0)/60));
    const name=mapEscapeHtml((u.first_name||"")+" "+(u.last_name||"")),role=mapEscapeHtml(u.role_title||""),country=mapEscapeHtml(u.ip_country||"");
    return `<b>${name}</b><br>${role}<br>${online?'<span style="color:#16a06a">â— Ø¢Ù†Ù„Ø§ÛŒÙ† (Ø¯Ø± Ø­Ø§Ù„ Ø§Ø±Ø³Ø§Ù„ Ù…ÙˆÙ‚Ø¹ÛŒØª)</span>':'<span style="color:#8a93a6">â— Ø¢ÙÙ„Ø§ÛŒÙ† â€” '+(mins>0?('Ø¢Ø®Ø±ÛŒÙ† Ø§Ø±Ø³Ø§Ù„ '+fa(mins)+' Ø¯Ù‚ÛŒÙ‚Ù‡ Ù¾ÛŒØ´'):'Ù„Ø­Ø¸Ø§ØªÛŒ Ù¾ÛŒØ´')+'</span>'}${(+u.vpn_on)?'<br><span style="color:#dc2626">âš  ÙÛŒÙ„ØªØ±Ø´Ú©Ù† Ø±ÙˆØ´Ù†'+(country&&country!=='IR'?(' (Ú©Ø´ÙˆØ± IP: '+country+')'):'')+'</span>':''}${(country&&country!=='IR'&&!(+u.vpn_on))?'<br><span style="color:#d97706">ğŸŒ Ú©Ø´ÙˆØ± IP: '+country+'</span>':''}${(+u.via_gsm)?'<br><span style="color:#d97706">ğŸ“¶ Ù…ÙˆÙ‚Ø¹ÛŒØª Ø­Ø¯ÙˆØ¯ÛŒ (Ø¢Ù†ØªÙ† GSM â€” GPS Ø®Ø§Ù…ÙˆØ´)</span>':''}${(u.battery_level!=null&&u.battery_level!=='')?'<br><span style="color:'+(u.battery_level<20?'#dc2626':'#16a06a')+'">ğŸ”‹ Ø¨Ø§ØªØ±ÛŒ: '+fa(u.battery_level)+'Ùª'+(+u.battery_charging?' (Ø¯Ø± Ø­Ø§Ù„ Ø´Ø§Ø±Ú˜)':'')+'</span>':''}<br>${mapEscapeHtml(fj(u.captured_at))}`; };
  const drawUsers=()=>{ const map=mapRef.current; if(!map)return;
    if(!layerRef.current){ layerRef.current=L.layerGroup().addTo(map); }
    const grp=layerRef.current; const mk=markersRef.current; const seen={};
    if(liveRequestRef.current){refreshPendingRef.current=true;return;}
    liveRequestRef.current=true; setLiveLoading(true);
    const requestedShift=shiftFilterRef.current;
    return db.live(requestedShift).then(list=>{ if(!liveMountedRef.current||requestedShift!==shiftFilterRef.current)return; setLiveError(''); setLiveUpdated(new Date()); (list||[]).forEach(u=>{ if(!u.lat||!u.lng)return; const id=u.user_id;
      if(focusRef.current && String(id)!==String(focusRef.current)) return; // ÙÙ‚Ø· Ú©Ø§Ø±Ø¨Ø± Ù…Ù†ØªØ®Ø¨
      // ÙÛŒÙ„ØªØ± Ø³Ù…Øª: Ø§Ú¯Ø± ÙÙ‡Ø±Ø³Øª Ø³Ù…Øªâ€ŒÙ‡Ø§ ØªØ¹ÛŒÛŒÙ† Ø´Ø¯Ù‡ Ø¨Ø§Ø´Ø¯ØŒ ÙÙ‚Ø· Ù‡Ù…Ø§Ù† Ø³Ù…Øªâ€ŒÙ‡Ø§ Ù†Ù…Ø§ÛŒØ´ Ø¯Ø§Ø¯Ù‡ Ø´ÙˆÙ†Ø¯
      const rf=roleFilterRef.current;
      if(rf && rf.length && !rf.includes(String(u.role_id||u.role_title||""))) return;
      // ÙÛŒÙ„ØªØ± Ø§Ø´Ø®Ø§Øµ: Ø§Ú¯Ø± ÙÙ‡Ø±Ø³Øª Ø§Ø´Ø®Ø§Øµ ØªØ¹ÛŒÛŒÙ† Ø´Ø¯Ù‡ Ø¨Ø§Ø´Ø¯ØŒ ÙÙ‚Ø· Ù‡Ù…Ø§Ù† Ø§ÙØ±Ø§Ø¯ Ù†Ù…Ø§ÛŒØ´ Ø¯Ø§Ø¯Ù‡ Ø´ÙˆÙ†Ø¯
      const pf=personFilterRef.current;
      if(pf && pf.length && !pf.includes(String(id))) return;
      // ÙÛŒÙ„ØªØ± ÙÙ‚Ø· Ø¢Ù†Ù„Ø§ÛŒÙ†: Ø§Ú¯Ø± ÙØ¹Ø§Ù„ Ø¨Ø§Ø´Ø¯ØŒ Ø§ÙØ±Ø§Ø¯ Ø¢ÙÙ„Ø§ÛŒÙ† Ù†Ù…Ø§ÛŒØ´ Ø¯Ø§Ø¯Ù‡ Ù†Ø´ÙˆÙ†Ø¯
      if(onlyOnlineRef.current && !Number(u.online)) return;
      seen[id]=1;
      const pos=[+u.lat,+u.lng]; const icon=L.divIcon({html:markerHtml(u),className:"",iconSize:[42,52],iconAnchor:[21,52],popupAnchor:[0,-50]});
      if(mk[id]){ // ÙÙ‚Ø· Ù…ÙˆÙ‚Ø¹ÛŒØª/Ø¢ÛŒÚ©Ù†/Ù¾Ø§Ù¾â€ŒØ¢Ù¾ Ø±Ø§ Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ Ú©Ù† (Ø¨Ø¯ÙˆÙ† Ø­Ø°Ù Ùˆ Ø±Ø³Ù… Ù…Ø¬Ø¯Ø¯ â†’ Ø¨Ø¯ÙˆÙ† Ú†Ø´Ù…Ú©â€ŒØ²Ø¯Ù†)
        mk[id].setLatLng(pos); mk[id].setIcon(icon); mk[id].getPopup()?mk[id].setPopupContent(popupHtml(u)):mk[id].bindPopup(popupHtml(u));
      } else {
        mk[id]=L.marker(pos,{icon}).addTo(grp).bindPopup(popupHtml(u));
      }
      if(focusRef.current && String(id)===String(focusRef.current) && centerRef.current){ map.setView(pos, Math.max(map.getZoom()||12,15)); centerRef.current=false; mk[id].openPopup(); }
    });
    // Ø­Ø°Ù Ù…Ø§Ø±Ú©Ø± Ú©Ø³Ø§Ù†ÛŒ Ú©Ù‡ Ø¯ÛŒÚ¯Ø± Ø¯Ø± ÙÙ‡Ø±Ø³Øª Ù†ÛŒØ³ØªÙ†Ø¯
    Object.keys(mk).forEach(id=>{ if(!seen[id]){ grp.removeLayer(mk[id]); delete mk[id]; } });
    // Ø°Ø®ÛŒØ±Ù‡Ù” Ø¯Ø§Ø¯Ù‡â€ŒÙ‡Ø§ÛŒ ÙØ¹Ù„ÛŒ Ø¨Ø±Ø§ÛŒ Ø§Ø³ØªÙØ§Ø¯Ù‡ Ø¯Ø± Ø°Ø®ÛŒØ±Ù‡Ù” ØªØµÙˆÛŒØ± Ù†Ù‚Ø´Ù‡
    liveDataRef.current=(list||[]).filter(u=>{ if(!u.lat||!u.lng)return false;
      const rf=roleFilterRef.current; if(rf&&rf.length&&!rf.includes(String(u.role_id||u.role_title||"")))return false;
      const pf=personFilterRef.current; if(pf&&pf.length&&!pf.includes(String(u.user_id)))return false;
      return true; });
    setOnlineUsers((list||[]).filter(u=>+u.online).map(u=>({id:u.user_id,name:(u.first_name||'')+' '+(u.last_name||'')})).sort((a,b)=>a.name.localeCompare(b.name,'fa')));
    }).catch(error=>{if(liveMountedRef.current)setLiveError(error.message||'Ø¯Ø±ÛŒØ§ÙØª Ù…ÙˆÙ‚Ø¹ÛŒØªâ€ŒÙ‡Ø§ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.');}).finally(()=>{liveRequestRef.current=false;if(liveMountedRef.current){setLiveLoading(false);if(requestedShift!==shiftFilterRef.current||refreshPendingRef.current){refreshPendingRef.current=false;drawUsers();}}});
  };
  useEffect(()=>{
    liveMountedRef.current=true;
    const map=L.map(ref.current).setView([36.297,59.606],12); mapRef.current=map;
    applyBase(mapProvider);
    db.geofences().then(gs=>{setFences(gs||[]);return (gs||[]).forEach(g=>{
      if(g.type==="circle"&&g.center_lat)L.circle([g.center_lat,g.center_lng],{radius:g.radius_m||200,color:g.color,fillColor:g.color,fillOpacity:.18}).addTo(map).bindPopup(`Ø§ÛŒØ³ØªÚ¯Ø§Ù‡: ${g.name}${g.line_code?" â€” Ø®Ø· "+g.line_code:""}`);
      else if(g.type==="polygon"&&g.polygon)L.polygon(g.polygon,{color:g.color,fillColor:g.color,fillOpacity:.18}).addTo(map).bindPopup(`Ù…Ø­Ø¯ÙˆØ¯Ù‡: ${g.name}${g.line_code?" â€” Ø®Ø· "+g.line_code:""}`);
    });}).catch(()=>{});
    setTimeout(()=>map.invalidateSize(),200);
    return()=>{liveMountedRef.current=false;if(trkIv.current){trkIv.current();trkIv.current=null;}if(pbIvRef.current){clearInterval(pbIvRef.current);pbIvRef.current=null;}map.remove();mapRef.current=null;};
  },[]);

  // Ø¨Ø§ Ø§Ù†ØªØ®Ø§Ø¨ ÛŒÚ© Ù†ÙØ± Ø§Ø² Ú©Ø´ÙˆÛŒ Ø±Ù‡Ú¯ÛŒØ±ÛŒØŒ Ø¯Ø± Ø­Ø§Ù„Øª Ø²Ù†Ø¯Ù‡ ÙÙ‚Ø· Ù‡Ù…Ø§Ù† Ù†ÙØ± Ø±ÙˆÛŒ Ù†Ù‚Ø´Ù‡ Ù†Ù…Ø§ÛŒØ´ Ø¯Ø§Ø¯Ù‡ Ø´ÙˆØ¯
  useEffect(()=>{
    focusRef.current=trkUser; centerRef.current=!!trkUser;
    if(mode==="live" && mapRef.current){
      const mk=markersRef.current, grp=layerRef.current;
      // Ø­Ø°Ù ÙÙˆØ±ÛŒ Ù…Ø§Ø±Ú©Ø±Ù‡Ø§ÛŒ ØºÛŒØ±Ù…Ù†ØªØ®Ø¨ ØªØ§ Ù…Ø­Ùˆ Ø´Ø¯Ù† Ø¢Ù†ÛŒ Ø¯ÛŒØ¯Ù‡ Ø´ÙˆØ¯
      if(trkUser && grp){ Object.keys(mk).forEach(id=>{ if(String(id)!==String(trkUser)){ grp.removeLayer(mk[id]); delete mk[id]; } }); }
      drawUsers();
    }
  },[trkUser]);
  const drawTrack=(pts)=>{ const map=mapRef.current; if(!map)return; if(lineRef.current)map.removeLayer(lineRef.current);
    const all=(pts||[]).filter(p=>p.lat&&p.lng);
    const latlng=all.map(p=>[+p.lat,+p.lng]);
    if(!latlng.length){ setTrkInfo({count:0}); return; }
    const grp=L.layerGroup().addTo(map); lineRef.current=grp;
    L.polyline(latlng,{color:"#0d7a5f",weight:4}).addTo(grp);
    const dist=(a,b,c,d)=>{ const R=6371000,t=Math.PI/180,dLa=(c-a)*t,dLo=(d-b)*t;
      const x=Math.sin(dLa/2)**2+Math.cos(a*t)*Math.cos(c*t)*Math.sin(dLo/2)**2; return 2*R*Math.asin(Math.sqrt(x)); };
    // Ù†Ù‚Ø§Ø· Ù…ÛŒØ§Ù†ÛŒ: Ù‡Ø± Ø¬Ø§ Ù…ÙˆÙ‚Ø¹ÛŒØª Ø¨ÛŒØ´ Ø§Ø² Û²Û° Ù…ØªØ± ØªØºÛŒÛŒØ± Ú©Ø±Ø¯Ù‡ØŒ ÛŒÚ© Ù†Ù‚Ø·Ù‡Ù” Ù‚Ø§Ø¨Ù„â€ŒÚ©Ù„ÛŒÚ© Ø¨Ø§ Ù…Ø´Ø®ØµØ§Øª
    let last=null;
    all.forEach((p,i)=>{ const la=+p.lat,lo=+p.lng; const isEnd=(i===0||i===all.length-1);
      if(!isEnd){ if(last && dist(last[0],last[1],la,lo)<20) return; last=[la,lo];
        const isGsm=(+p.via_gsm); const ptColor=isGsm?"#d97706":"#0d7a5f";
        L.circleMarker([la,lo],{radius:4,color:ptColor,weight:1.5,fillColor:isGsm?"#fde68a":"#fff",fillOpacity:1}).addTo(grp)
          .bindPopup(`<b>Ù†Ù‚Ø·Ù‡Ù” ØªØ±Ø¯Ø¯</b><br>${fj(p.captured_at)}<br>${isGsm?'<span style="color:#d97706">ğŸ“¶ Ù…ÙˆÙ‚Ø¹ÛŒØª Ø­Ø¯ÙˆØ¯ÛŒ (Ø¢Ù†ØªÙ† GSM â€” GPS Ø®Ø§Ù…ÙˆØ´)</span><br>':''}${p.mocked?'<span style="color:#e3403e">Ù…ÙˆÙ‚Ø¹ÛŒØª Ø¬Ø¹Ù„ÛŒ</span><br>':''}<a href="https://maps.google.com/?q=${la},${lo}" target="_blank">Ù†Ù…Ø§ÛŒØ´ Ø±ÙˆÛŒ Ù†Ù‚Ø´Ù‡Ù” Ú¯ÙˆÚ¯Ù„</a>`);
      } else { last=[la,lo]; }
    });
    // Ù†Ù‚Ø·Ù‡Ù” Ø´Ø±ÙˆØ¹ Ùˆ Ù¾Ø§ÛŒØ§Ù† (Ø¨Ø§ Ù…Ø´Ø®ØµØ§Øª)
    L.circleMarker(latlng[0],{radius:7,color:"#fff",weight:2,fillColor:"#16a06a",fillOpacity:1}).addTo(grp)
      .bindPopup(`<b>Ø´Ø±ÙˆØ¹ Ù…Ø³ÛŒØ±</b><br>${fj(all[0].captured_at)}`);
    L.circleMarker(latlng[latlng.length-1],{radius:7,color:"#fff",weight:2,fillColor:"#e3403e",fillOpacity:1}).addTo(grp)
      .bindPopup(`<b>Ù¾Ø§ÛŒØ§Ù† Ù…Ø³ÛŒØ±</b><br>${fj(all[all.length-1].captured_at)}`);
    map.fitBounds(L.polyline(latlng).getBounds(),{padding:[30,30]});
  };
  // Ø±Ù‡Ú¯ÛŒØ±ÛŒ Ø²Ù†Ø¯Ù‡: Ù…Ø³ÛŒØ± Ø§Ù…Ø±ÙˆØ²Ù Ú©Ø§Ø±Ø¨Ø± Ø§Ù†ØªØ®Ø§Ø¨ÛŒ Ù‡Ø± Û±Ûµ Ø«Ø§Ù†ÛŒÙ‡ Ø¨Ù‡â€ŒØ±ÙˆØ² Ù…ÛŒâ€ŒØ´ÙˆØ¯
  const startLive=()=>{ if(!trkUser){alert("ÛŒÚ© Ú©Ø§Ø±Ø¨Ø± Ø±Ø§ Ø§Ù†ØªØ®Ø§Ø¨ Ú©Ù†ÛŒØ¯");return;} setMode("track");
    if(trkIv.current)trkIv.current();
    const today=localIsoDate(new Date());
    const run=()=>db.track(trkUser,today+" 00:00:00",today+" 23:59:59").then(r=>{drawTrack(r.points);setTrkInfo({name:r.name,count:r.count});}).catch(()=>{});
    trkIv.current=startVisiblePolling(run,15000);
  };
  // Ú¯Ø²Ø§Ø±Ø´ Ø±Ù‡Ú¯ÛŒØ±ÛŒ: Ù…Ø³ÛŒØ± Ú©Ø§Ø±Ø¨Ø± Ø¯Ø± Ø¨Ø§Ø²Ù‡Ù” ØªØ§Ø±ÛŒØ®ÛŒ Ø§Ù†ØªØ®Ø§Ø¨â€ŒØ´Ø¯Ù‡
  const showReport=()=>{ if(!trkUser){alert("ÛŒÚ© Ú©Ø§Ø±Ø¨Ø± Ø±Ø§ Ø§Ù†ØªØ®Ø§Ø¨ Ú©Ù†ÛŒØ¯");return;}
    if(!fromD||!toD){alert("Ø¨Ø§Ø²Ù‡Ù” ØªØ§Ø±ÛŒØ® Ø±Ø§ Ø§Ù†ØªØ®Ø§Ø¨ Ú©Ù†ÛŒØ¯");return;}
    if(trkIv.current){trkIv.current();trkIv.current=null;} setMode("report");
    const from=fromD+" "+(fromT||"00:00")+":00", to=toD+" "+(toT||"23:59")+":59";
    db.track(trkUser,from,to).then(r=>{drawTrack(r.points);setTrkInfo({name:r.name,count:r.count});setTrkPts(r.points||[]);}).catch(e=>alert(e.message||"Ø®Ø·Ø§"));
    db.stationExits(from).then(ex=>setTrkExits((ex||[]).filter(e=>String(e.user_id)===String(trkUser)))).catch(()=>setTrkExits([]));
  };
  const exitNearTime=(cap)=>{ const t=new Date(String(cap).replace(' ','T')).getTime(); for(const e of trkExits){ const et=new Date(String(e.exited_at).replace(' ','T')).getTime(); if(Math.abs(et-t)<=90000) return fj(e.exited_at); } return ""; };
  // Ù…Ø­Ø§Ø³Ø¨Ù‡Ù” Ù†Ø§Ù… Ø§ÛŒØ³ØªÚ¯Ø§Ù‡ ÛŒØ§ ÙØ§ØµÙ„Ù‡ ØªØ§ Ù†Ø²Ø¯ÛŒÚ©â€ŒØªØ±ÛŒÙ† Ø§ÛŒØ³ØªÚ¯Ø§Ù‡/Ø®Ø· (Ù…ØªØ±)
  const stationOf=(la,lo)=>{ const st=(fences||[]).filter(g=>g.center_lat&&g.center_lng&&g.radius_m); if(!st.length)return "â€”";
    const D=(a,b,c,d)=>{const R=6371000,t=Math.PI/180,dLa=(c-a)*t,dLo=(d-b)*t;const x=Math.sin(dLa/2)**2+Math.cos(a*t)*Math.cos(c*t)*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.sqrt(x));};
    let best=null,bd=Infinity; st.forEach(s=>{const dd=D(la,lo,+s.center_lat,+s.center_lng); if(dd<bd){bd=dd;best=s;}});
    if(best&&bd<=(+best.radius_m)) return "Ø¯Ø§Ø®Ù„: "+best.name+(best.line_code?` (Ø®Ø· ${best.line_code})`:"");
    return `${Math.round(bd)} Ù…ØªØ± ØªØ§ Â«${best?best.name:'?'}Â»`+(best&&best.line_code?` (Ø®Ø· ${best.line_code})`:""); };
  // preset Ø¨Ø§Ø²Ù‡â€ŒÙ‡Ø§ÛŒ Ø²Ù…Ø§Ù†ÛŒ Ø¢Ù…Ø§Ø¯Ù‡
  const localIsoDate=x=>[x.getFullYear(),String(x.getMonth()+1).padStart(2,"0"),String(x.getDate()).padStart(2,"0")].join("-");
  const setPreset=(p)=>{ const d=new Date(); const iso=localIsoDate;
    if(p==="today"){ setFromD(iso(d)); setToD(iso(d)); setFromT("00:00"); setToT("23:59"); }
    else if(p==="yesterday"){ const y=new Date(d.getTime()-86400000); setFromD(iso(y)); setToD(iso(y)); setFromT("00:00"); setToT("23:59"); }
    else if(p==="7d"){ const a=new Date(d.getTime()-6*86400000); setFromD(iso(a)); setToD(iso(d)); setFromT("00:00"); setToT("23:59"); }
    else if(p==="30d"){ const a=new Date(d.getTime()-29*86400000); setFromD(iso(a)); setToD(iso(d)); setFromT("00:00"); setToT("23:59"); }
  };
  // Ø®Ø±ÙˆØ¬ÛŒ Ø§Ú©Ø³Ù„ Ø±ÛŒØ² ØªØ±Ø¯Ø¯ Ù¾Ø±Ø³Ù†Ù„ (Ù†Ù‚Ø§Ø· Ù…Ø³ÛŒØ± Ø¨Ø§ Ø²Ù…Ø§Ù† Ø´Ù…Ø³ÛŒ + Ù„ÛŒÙ†Ú© Ù†Ù‚Ø´Ù‡ + Ø§ÛŒØ³ØªÚ¯Ø§Ù‡/ÙØ§ØµÙ„Ù‡)
  const exportTrack=async()=>{ if(!trkUser){alert("ÛŒÚ© Ú©Ø§Ø±Ø¨Ø± Ø±Ø§ Ø§Ù†ØªØ®Ø§Ø¨ Ú©Ù†ÛŒØ¯");return;} if(!fromD||!toD){alert("Ø¨Ø§Ø²Ù‡Ù” ØªØ§Ø±ÛŒØ® Ø±Ø§ Ø§Ù†ØªØ®Ø§Ø¨ Ú©Ù†ÛŒØ¯");return;}
    const from=fromD+" "+(fromT||"00:00")+":00", to=toD+" "+(toT||"23:59")+":59";
    try{
      const [r, fences, exits] = await Promise.all([db.track(trkUser,from,to), db.geofences().catch(()=>[]), db.stationExits(from).catch(()=>[])]);
      const pts=r.points||[]; if(!pts.length){alert("Ù†Ù‚Ø·Ù‡â€ŒØ§ÛŒ Ø¯Ø± Ø§ÛŒÙ† Ø¨Ø§Ø²Ù‡ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª");return;}
      const stations=(fences||[]).filter(g=>g.center_lat&&g.center_lng&&g.radius_m);
      const dist=(la1,lo1,la2,lo2)=>{ const R=6371000,t=Math.PI/180,dLa=(la2-la1)*t,dLo=(lo2-lo1)*t;
        const a=Math.sin(dLa/2)**2+Math.cos(la1*t)*Math.cos(la2*t)*Math.sin(dLo/2)**2; return 2*R*Math.asin(Math.sqrt(a)); };
      const stationCol=(la,lo)=>{ if(!stations.length) return "â€”"; let best=null,bestD=Infinity;
        stations.forEach(s=>{ const d=dist(la,lo,+s.center_lat,+s.center_lng); if(d<bestD){bestD=d;best=s;} });
        if(best && bestD<=(+best.radius_m)) return "Ø¯Ø§Ø®Ù„ Ø§ÛŒØ³ØªÚ¯Ø§Ù‡: "+best.name;
        return `${Math.round(bestD)} Ù…ØªØ± ØªØ§ Â«${best?best.name:'?'}Â»`; };
      // Ø²Ù…Ø§Ù†â€ŒÙ‡Ø§ÛŒ Ø®Ø±ÙˆØ¬ Ø§Ø² Ø§ÛŒØ³ØªÚ¯Ø§Ù‡ Ø¨Ø±Ø§ÛŒ Ø§ÛŒÙ† Ú©Ø§Ø±Ø¨Ø± (Ø¨Ø±Ø§ÛŒ Ø³ØªÙˆÙ† Â«Ø®Ø±ÙˆØ¬ Ø§Ø² Ø§ÛŒØ³ØªÚ¯Ø§Ù‡Â»)
      const exitTimes=(exits||[]).filter(e=>String(e.user_id)===String(trkUser)).map(e=>new Date(String(e.exited_at).replace(' ','T')).getTime());
      const exitNear=(cap)=>{ const t=new Date(String(cap).replace(' ','T')).getTime(); for(const et of exitTimes){ if(Math.abs(et-t)<=90000) return fj(cap); } return ""; };
      // Ø³Ø§Ø®Øª Ú©Ø§Ø±Ø¨Ø±Ú¯ Ø¨Ø§ Ù‡Ø§ÛŒÙ¾Ø±Ù„ÛŒÙ†Ú© ÙˆØ§Ù‚Ø¹ÛŒ
      const head=["Ø±Ø¯ÛŒÙ","Ù†Ø§Ù… Ú©Ø§Ø±Ø¨Ø±","ØªØ§Ø±ÛŒØ®/Ø³Ø§Ø¹Øª (Ø´Ù…Ø³ÛŒ)","Ø¹Ø±Ø¶ Ø¬ØºØ±Ø§ÙÛŒØ§ÛŒÛŒ","Ø·ÙˆÙ„ Ø¬ØºØ±Ø§ÙÛŒØ§ÛŒÛŒ","Ù…ÙˆÙ‚Ø¹ÛŒØª Ø¬Ø¹Ù„ÛŒ","Ø§ÛŒØ³ØªÚ¯Ø§Ù‡/ÙØ§ØµÙ„Ù‡","Ø®Ø±ÙˆØ¬ Ø§Ø² Ø§ÛŒØ³ØªÚ¯Ø§Ù‡","Ù†Ø´Ø§Ù† Ø±ÙˆÛŒ Ù†Ù‚Ø´Ù‡"];
      const aoa=[head]; pts.forEach((p,i)=>{ const la=+p.lat,lo=+p.lng;
        aoa.push([i+1,r.name||"",fj(p.captured_at),la,lo,p.mocked?"Ø¨Ù„Ù‡":"Ø®ÛŒØ±",stationCol(la,lo),exitNear(p.captured_at),"Ù†Ù…Ø§ÛŒØ´ Ø±ÙˆÛŒ Ù†Ù‚Ø´Ù‡"]); });
      const ws=XLSX.utils.aoa_to_sheet(aoa);
      // Ø§ÙØ²ÙˆØ¯Ù† Ù‡Ø§ÛŒÙ¾Ø±Ù„ÛŒÙ†Ú© Ø¨Ù‡ Ø³ØªÙˆÙ† Ø¢Ø®Ø± (Ù†Ø´Ø§Ù† Ø±ÙˆÛŒ Ù†Ù‚Ø´Ù‡)
      pts.forEach((p,i)=>{ const cell=XLSX.utils.encode_cell({r:i+1,c:8}); if(ws[cell]) ws[cell].l={Target:`https://maps.google.com/?q=${p.lat},${p.lng}`,Tooltip:"Ù†Ù…Ø§ÛŒØ´ Ø±ÙˆÛŒ Ù†Ù‚Ø´Ù‡"}; });
      ws['!cols']=[{wch:6},{wch:18},{wch:20},{wch:12},{wch:12},{wch:10},{wch:28},{wch:18},{wch:16}];
      const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,"Ø±ÛŒØ² ØªØ±Ø¯Ø¯");
      XLSX.writeFile(wb,`tracking_${trkUser}_${fromD}_${toD}.xlsx`);
    }catch(e){ alert(e.message||"Ø®Ø·Ø§"); }
  };
  // Ø°Ø®ÛŒØ±Ù‡Ù” ØªØµÙˆÛŒØ± Ø¨Ø§Ú©ÛŒÙÛŒØª Ù†Ù‚Ø´Ù‡ Ø¨Ø§ Ù…ÙˆÙ‚Ø¹ÛŒØª Ù†ÛŒØ±ÙˆÙ‡Ø§
  const [savingImg,setSavingImg]=useState(false);
  const saveMapImage=async()=>{
    const map=mapRef.current; if(!map){alert("Ù†Ù‚Ø´Ù‡ Ø¢Ù…Ø§Ø¯Ù‡ Ù†ÛŒØ³Øª");return;}
    setSavingImg(true);
    try{
      const mapEl=map.getContainer();
      const W=mapEl.clientWidth, H=mapEl.clientHeight;
      const scale=2;
      const cv=document.createElement("canvas");
      cv.width=W*scale; cv.height=H*scale;
      const ctx=cv.getContext("2d");
      ctx.scale(scale,scale);
      // Ù¾Ø³â€ŒØ²Ù…ÛŒÙ†Ù‡
      ctx.fillStyle="#e8eef2"; ctx.fillRect(0,0,W,H);
      const mapRect=mapEl.getBoundingClientRect();
      // Ú©Ø´ÛŒØ¯Ù† Ú©Ø§Ø´ÛŒâ€ŒÙ‡Ø§ÛŒ Ù†Ù‚Ø´Ù‡ (ØªØµØ§ÙˆÛŒØ±ÛŒ Ú©Ù‡ leaflet Ø¯Ø± DOM Ø¯Ø§Ø±Ø¯)
      const imgs=mapEl.querySelectorAll("img.leaflet-tile, .leaflet-tile-loaded");
      let drawn=0, failed=0;
      for(const img of imgs){
        try{
          if(!img.src||!img.complete||img.naturalWidth===0) continue;
          const r=img.getBoundingClientRect();
          const x=r.left-mapRect.left, y=r.top-mapRect.top;
          // ÙÙ‚Ø· Ø§Ú¯Ø± CORS Ø§Ø¬Ø§Ø²Ù‡ Ø¯Ù‡Ø¯ØŒ Ø¯Ø± ØºÛŒØ± Ø§ÛŒÙ† ØµÙˆØ±Øª Ø¯Ø± catch Ù…ÛŒâ€ŒØ§ÙØªØ¯
          ctx.drawImage(img, x, y, r.width, r.height);
          drawn++;
        }catch(e){ failed++; }
      }
      // Ú©Ø´ÛŒØ¯Ù† Ù…Ø§Ø±Ú©Ø±Ù‡Ø§ Ø¨Ø§ Ø¹Ú©Ø³ Ù¾Ø±ÙˆÙØ§ÛŒÙ„ + Ù†Ø§Ù… + Ø³Ù…Øª Ù‡Ø± Ù†ÛŒØ±Ùˆ
      const users=liveDataRef.current||[];
      // Ø§Ø¨ØªØ¯Ø§ Ø¹Ú©Ø³â€ŒÙ‡Ø§ Ø±Ø§ Ø¨Ù‡â€ŒØµÙˆØ±Øª Ù…ÙˆØ§Ø²ÛŒ Ù„ÙˆØ¯ Ú©Ù† (Ø¨Ø§ ØªÙˆÚ©Ù†)
      const loadImg=(url)=>new Promise((res)=>{
        if(!url){res(null);return;}
        const full=url.indexOf("/api/")===0?(API_BASE.replace(/\/api$/,"")+url):url;
        fetch(full,{headers:tok()}).then(r=>r.ok?r.blob():null).then(bl=>{
          if(!bl){res(null);return;} const im=new Image(); im.onload=()=>res(im); im.onerror=()=>res(null); im.src=URL.createObjectURL(bl);
        }).catch(()=>res(null));
      });
      const mapRect2=mapEl.getBoundingClientRect();
      const mkEls=mapEl.querySelectorAll(".leaflet-marker-icon");
      // ØªØ·Ø¨ÛŒÙ‚ Ù…Ø§Ø±Ú©Ø±Ù‡Ø§ Ø¨Ø§ Ú©Ø§Ø±Ø¨Ø±Ø§Ù† Ø¨Ø± Ø§Ø³Ø§Ø³ Ù…ÙˆÙ‚Ø¹ÛŒØª Ù¾ÛŒÚ©Ø³Ù„ÛŒ
      for(let mi=0; mi<mkEls.length; mi++){
        const mkEl=mkEls[mi];
        const r=mkEl.getBoundingClientRect();
        const x=r.left-mapRect2.left+r.width/2, y=r.top-mapRect2.top+r.height/2;
        // Ù¾ÛŒØ¯Ø§ Ú©Ø±Ø¯Ù† Ú©Ø§Ø±Ø¨Ø± Ù…ØªÙ†Ø§Ø¸Ø± (Ù†Ø²Ø¯ÛŒÚ©â€ŒØªØ±ÛŒÙ† Ø¨Ù‡ Ø§ÛŒÙ† Ù¾ÛŒÚ©Ø³Ù„ Ø¨Ø§ ØªØ¨Ø¯ÛŒÙ„ latLngâ†’pixel)
        let u=null;
        try{ const map=mapRef.current;
          let best=1e9;
          for(const cand of users){ const pt=map.latLngToContainerPoint([+cand.lat,+cand.lng]); const d=Math.hypot(pt.x-x,pt.y-y); if(d<best){best=d;u=cand;} }
          if(best>40) u=null;
        }catch(e){}
        const photo = u? (u.photo||null) : null;
        const img = await loadImg(photo);
        // Ø¯Ø§ÛŒØ±Ù‡Ù” Ø¹Ú©Ø³
        const R=16;
        ctx.save(); ctx.beginPath(); ctx.arc(x,y,R,0,Math.PI*2); ctx.closePath();
        ctx.lineWidth=3; ctx.strokeStyle=u&&+u.online?"#16a06a":"#8a93a6";
        if(img){ ctx.clip(); ctx.drawImage(img,x-R,y-R,R*2,R*2); ctx.restore(); ctx.beginPath(); ctx.arc(x,y,R,0,Math.PI*2); ctx.lineWidth=3; ctx.strokeStyle=u&&+u.online?"#16a06a":"#8a93a6"; ctx.stroke(); }
        else { ctx.fillStyle="#0d7a5f"; ctx.fill(); ctx.stroke(); ctx.restore();
          if(u){ ctx.fillStyle="#fff"; ctx.font="bold 12px Tahoma"; ctx.textAlign="center"; ctx.fillText(((u.first_name||"ØŸ")[0]||"ØŸ"),x,y+4); } }
        // Ù†Ø§Ù… Ùˆ Ø³Ù…Øª Ø²ÛŒØ± Ø¹Ú©Ø³
        if(u){ const nm=((u.first_name||"")+" "+(u.last_name||"")).trim();
          ctx.font="bold 11px Tahoma"; ctx.textAlign="center"; ctx.direction="rtl";
          // Ù¾Ø³â€ŒØ²Ù…ÛŒÙ†Ù‡Ù” Ù†ÛŒÙ…â€ŒØ´ÙØ§Ù Ø¨Ø±Ø§ÛŒ Ø®ÙˆØ§Ù†Ø§ÛŒÛŒ
          const tw=Math.max(ctx.measureText(nm).width, ctx.measureText(u.role_title||"").width)+10;
          ctx.fillStyle="rgba(255,255,255,0.85)"; ctx.fillRect(x-tw/2,y+R+2,tw,(u.role_title?28:16));
          ctx.fillStyle="#0f1b2d"; ctx.fillText(nm,x,y+R+13);
          if(u.role_title){ ctx.font="10px Tahoma"; ctx.fillStyle="#5a6678"; ctx.fillText(u.role_title,x,y+R+25); }
        }
      }
      // Ø³Ø±Ø¨Ø±Ú¯
      ctx.fillStyle="rgba(13,122,95,0.92)"; ctx.fillRect(0,0,W,32);
      ctx.fillStyle="#fff"; ctx.font="bold 14px Tahoma,sans-serif"; ctx.textAlign="right"; ctx.direction="rtl";
      ctx.fillText("Ù…ÙˆÙ‚Ø¹ÛŒØª Ù„Ø­Ø¸Ù‡â€ŒØ§ÛŒ Ù†ÛŒØ±ÙˆÙ‡Ø§ â€” "+new Date().toLocaleString("fa-IR"), W-12, 21);

      if(failed>0 && drawn===0){
        // Ù‡Ù…Ù‡Ù” Ú©Ø§Ø´ÛŒâ€ŒÙ‡Ø§ CORS Ø¯Ø§Ø´ØªÙ†Ø¯ â†’ Ù†Ù‚Ø´Ù‡ Ù‚Ø§Ø¨Ù„â€ŒØ±Ø³Ù… Ù†ÛŒØ³ØªØŒ ÙÙ‚Ø· Ù…Ø§Ø±Ú©Ø±Ù‡Ø§
        alert("Ú©Ø§Ø´ÛŒâ€ŒÙ‡Ø§ÛŒ Ù†Ù‚Ø´Ù‡Ù” Ø¢Ù†Ù„Ø§ÛŒÙ† Ø¨Ù‡â€ŒØ¯Ù„ÛŒÙ„ Ù…Ø­Ø¯ÙˆØ¯ÛŒØª Ø§Ù…Ù†ÛŒØªÛŒ (CORS) Ù‚Ø§Ø¨Ù„ Ø°Ø®ÛŒØ±Ù‡ Ù†ÛŒØ³ØªÙ†Ø¯. ØªØµÙˆÛŒØ± ÙÙ‚Ø· Ø´Ø§Ù…Ù„ Ù…ÙˆÙ‚Ø¹ÛŒØª Ù†ÛŒØ±ÙˆÙ‡Ø§Ø³Øª. Ø¨Ø±Ø§ÛŒ ØªØµÙˆÛŒØ± Ú©Ø§Ù…Ù„â€ŒØªØ±ØŒ Ù†ÙˆØ¹ Ù†Ù‚Ø´Ù‡ Ø±Ø§ Ø¨Ù‡ OpenStreetMap ØªØºÛŒÛŒØ± Ø¯Ù‡ÛŒØ¯.");
      }
      const url=cv.toDataURL("image/png");
      const a=document.createElement("a");
      a.href=url; a.download="map_positions_"+Date.now()+".png"; a.click();
    }catch(e){
      alert("Ø°Ø®ÛŒØ±Ù‡Ù” ØªØµÙˆÛŒØ± Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯: "+(e.message||e)+"\nÙ…ÛŒâ€ŒØªÙˆØ§Ù†ÛŒØ¯ Ø§Ø² Ú©Ù„ÛŒØ¯ Print Screen ÙˆÛŒÙ†Ø¯ÙˆØ² Ø§Ø³ØªÙØ§Ø¯Ù‡ Ú©Ù†ÛŒØ¯.");
    }finally{ setSavingImg(false); }
  };
  const stopTrack=()=>{ if(trkIv.current){trkIv.current();trkIv.current=null;} const map=mapRef.current; if(lineRef.current&&map)map.removeLayer(lineRef.current); setTrkInfo(null); setTrkPts(null); setMode("live"); drawUsers(); };
  return(<div className="panel admin-workspace-page live-map-page"><div className="live-map-heading"><div><span className="dashboard-section-kicker">Ù¾Ø§ÛŒØ´ Ù…ÛŒØ¯Ø§Ù†ÛŒ</span><h3>Ù†Ù‚Ø´Ù‡Ù” Ø²Ù†Ø¯Ù‡Ù” Ù†ÛŒØ±ÙˆÙ‡Ø§ Ùˆ Ø±Ù‡Ú¯ÛŒØ±ÛŒ</h3><p>Ù…ÙˆÙ‚Ø¹ÛŒØª Ù†ÛŒØ±ÙˆÙ‡Ø§ØŒ Ø±Ù‡Ú¯ÛŒØ±ÛŒ Ù…Ø³ÛŒØ± Ùˆ Ú¯Ø²Ø§Ø±Ø´â€ŒÙ‡Ø§ÛŒ ØªØ±Ø¯Ø¯</p></div>
    <div className="live-map-toolbar">
      <select className="input" aria-label="Ø§Ù†ØªØ®Ø§Ø¨ Ø³Ø±ÙˆÛŒØ³ Ù†Ù‚Ø´Ù‡" value={mapProvider} onChange={e=>changeProvider(e.target.value)}>
        <option value="osm">Ù†Ù‚Ø´Ù‡Ù” OpenStreetMap</option>
        <option value="google">Ù†Ù‚Ø´Ù‡Ù” Ú¯ÙˆÚ¯Ù„</option>
        <option value="google_sat">Ù…Ø§Ù‡ÙˆØ§Ø±Ù‡â€ŒØ§ÛŒ Ú¯ÙˆÚ¯Ù„</option>
        <option value="neshan">Ù†Ø´Ø§Ù† (Neshan)</option>
        <option value="balad">Ø¨Ù„Ø¯ (Balad)</option>
      </select>
      <button className="btn g" onClick={()=>{stopTrack();}}>{mode==="live"?"â— Ø²Ù†Ø¯Ù‡":"Ø²Ù†Ø¯Ù‡"}</button>
      <button className="btn g" onClick={()=>setShowFilters(s=>!s)}>{(roleFilter&&roleFilter.length)||(personFilter&&personFilter.length)?"âš™ ÙÛŒÙ„ØªØ± ÙØ¹Ø§Ù„":"âš™ ÙÛŒÙ„ØªØ± Ù†Ù…Ø§ÛŒØ´"}</button>
      <button className={shiftFilter?"btn p":"btn g"} onClick={()=>{ const n=!shiftFilter; shiftFilterRef.current=n; setShiftFilter(n); localStorage.liveShiftFilter=n?"1":""; const mk=markersRef.current,grp=layerRef.current; if(grp){Object.keys(mk).forEach(id=>{grp.removeLayer(mk[id]);delete mk[id];}); } drawUsers(); }} title={shiftFilter?"Ù†Ù…Ø§ÛŒØ´ Ù‡Ù…Ù‡":"ÙÙ‚Ø· Ø¯Ø± Ø´ÛŒÙØª"}>{shiftFilter?"ğŸ‘¥ ÙÙ‚Ø· Ø¯Ø± Ø´ÛŒÙØª":"ğŸ‘¥ Ù‡Ù…Ù‡"}</button>
      <button className={onlyOnline?"btn p":"btn g"} onClick={()=>{ const n=!onlyOnline; onlyOnlineRef.current=n; setOnlyOnline(n); const mk=markersRef.current,grp=layerRef.current; if(grp){Object.keys(mk).forEach(id=>{grp.removeLayer(mk[id]);delete mk[id];}); } drawUsers(); }} title={onlyOnline?"Ù†Ù…Ø§ÛŒØ´ Ù‡Ù…Ù‡":"ÙÙ‚Ø· Ø¢Ù†Ù„Ø§ÛŒÙ†â€ŒÙ‡Ø§"}>{onlyOnline?"ğŸŸ¢ ÙÙ‚Ø· Ø¢Ù†Ù„Ø§ÛŒÙ†":"ğŸŸ¢ Ø¢Ù†Ù„Ø§ÛŒÙ†/Ø¢ÙÙ„Ø§ÛŒÙ†"}</button>
      <button className="btn g" disabled={savingImg} onClick={saveMapImage}>{savingImg?"Ø¯Ø± Ø­Ø§Ù„ Ø°Ø®ÛŒØ±Ù‡â€¦":"ğŸ“· Ø°Ø®ÛŒØ±Ù‡Ù” ØªØµÙˆÛŒØ± Ù†Ù‚Ø´Ù‡"}</button></div></div>
    <div className="live-map-status" role="status" aria-live="polite">{liveLoading?'Ø¯Ø± Ø­Ø§Ù„ Ø¯Ø±ÛŒØ§ÙØª Ù…ÙˆÙ‚Ø¹ÛŒØªâ€ŒÙ‡Ø§â€¦':liveUpdated?'Ø¢Ø®Ø±ÛŒÙ† Ø¯Ø±ÛŒØ§ÙØª: '+liveUpdated.toLocaleTimeString('fa-IR'):'Ù…ÙˆÙ‚Ø¹ÛŒØªÛŒ Ø¯Ø±ÛŒØ§ÙØª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª'}<button className="btn g" disabled={liveLoading} onClick={drawUsers}>ØªØ§Ø²Ù‡â€ŒØ³Ø§Ø²ÛŒ Ù…ÙˆÙ‚Ø¹ÛŒØªâ€ŒÙ‡Ø§</button></div>
    {liveError&&<p role="alert">{liveError} â€” Ù…ÙˆÙ‚Ø¹ÛŒØªâ€ŒÙ‡Ø§ÛŒ Ù‚Ø¨Ù„ÛŒ Ø­ÙØ¸ Ø´Ø¯Ù‡â€ŒØ§Ù†Ø¯.</p>}
    <button className="btn g" disabled={diagnosticBusy} onClick={diagnoseMap}>{diagnosticBusy?'Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø±Ø±Ø³ÛŒâ€¦':'Ø¨Ø±Ø±Ø³ÛŒ Ø§ØªØµØ§Ù„ Ùˆ Ø³Ø±Ø¹Øª Ù†Ù‚Ø´Ù‡'}</button>
    {mapDiagnostic&&<Modal title="Ø¨Ø±Ø±Ø³ÛŒ Ø³Ø±Ø¹Øª Ù†Ù‚Ø´Ù‡" onClose={()=>setMapDiagnostic(null)}>{mapDiagnostic.error?<p role="alert">{mapDiagnostic.error}</p>:<><p>Ø²Ù…Ø§Ù† Ø¨Ø±Ø±Ø³ÛŒ Ù¾Ø§ÛŒÚ¯Ø§Ù‡ Ø¯Ø§Ø¯Ù‡: {fa(mapDiagnostic.elapsed_ms)} Ù…ÛŒÙ„ÛŒâ€ŒØ«Ø§Ù†ÛŒÙ‡</p><p>ØªØ¹Ø¯Ø§Ø¯ Ø³ØªÙˆÙ†â€ŒÙ‡Ø§ÛŒ Ø§ÛŒÙ†Ø¯Ú©Ø³: {fa(mapDiagnostic.indexes.length)}</p><p>Ø­Ø¬Ù… ØªØµØ§ÙˆÛŒØ± Ù‚Ø¯ÛŒÙ…ÛŒÙ Ø¯Ø±ÙˆÙ† Ù¾Ø§Ø³Ø®: {fa(Math.round((mapDiagnostic.inline_photo_bytes||0)/1024))} Ú©ÛŒÙ„ÙˆØ¨Ø§ÛŒØª</p><div className="table-wrap"><table><thead><tr><th>Ø¨Ø®Ø´</th><th>Ù†ÙˆØ¹ Ø¯Ø³ØªØ±Ø³ÛŒ</th><th>Ø§ÛŒÙ†Ø¯Ú©Ø³</th><th>Ø¨Ø±Ø¢ÙˆØ±Ø¯ Ø±Ø¯ÛŒÙ</th><th>Ø±ÙˆØ´ Ø§Ø¬Ø±Ø§</th></tr></thead><tbody>{mapDiagnostic.plan.map((row,index)=><tr key={index}><td>{row.table}</td><td>{row.type}</td><td>{row.key||'â€”'}</td><td>{fa(row.rows||0)}</td><td>{row.Extra||"â€”"}</td></tr>)}</tbody></table></div><h4>Ø§ÛŒÙ†Ø¯Ú©Ø³â€ŒÙ‡Ø§ÛŒ Ù…ÙˆÙ‚Ø¹ÛŒØª</h4><ul>{mapDiagnostic.indexes.map((item,index)=><li key={index}>{item.Key_name}: {item.Seq_in_index} â€” {item.Column_name}</li>)}</ul></>}</Modal>}
    {/* ØªØ¨â€ŒØ¨Ù†Ø¯ÛŒ Ù†Ù‚Ø´Ù‡ */}
    <div className="tabbar live-map-tabs" role="tablist" aria-label="Ø¨Ø®Ø´â€ŒÙ‡Ø§ÛŒ Ù†Ù‚Ø´Ù‡ Ø²Ù†Ø¯Ù‡">
      {[["main","ğŸ—º Ù†Ù‚Ø´Ù‡Ù” Ø§ØµÙ„ÛŒ Ù†ÛŒØ±ÙˆÙ‡Ø§"],["live","ğŸ›° Ø±Ù‡Ú¯ÛŒØ±ÛŒ Ø²Ù†Ø¯Ù‡"],["report","ğŸ“Š Ú¯Ø²Ø§Ø±Ø´ Ù…Ø³ÛŒØ± Ùˆ Ù¾Ø®Ø´"],["exits","â›” Ø®Ø±ÙˆØ¬ Ø§Ø² Ù…Ø­Ø¯ÙˆØ¯Ù‡ Ø§Ù…Ø±ÙˆØ²"]].map(([k,lbl])=>
        <button type="button" role="tab" aria-selected={viewTab===k} className={viewTab===k?"live-map-tab-active":""} key={k} onClick={()=>{ setViewTab(k); if(k==="main")stopTrack(); else if(k!=="live"&&trkIv.current){trkIv.current();trkIv.current=null;setMode("live");} }}>{lbl}</button>)}
    </div>
    {showFilters&&<MapFilters allUsers={allUsers} roleFilter={roleFilter} setRoleFilter={setRoleFilter} personFilter={personFilter} setPersonFilter={setPersonFilter} onApply={overrides=>{if(overrides){roleFilterRef.current=overrides.roles;personFilterRef.current=overrides.people;}const mk=markersRef.current,grp=layerRef.current; if(grp){Object.keys(mk).forEach(id=>{grp.removeLayer(mk[id]);delete mk[id];});} drawUsers();}}/>}
    {viewTab==="live"&&<div className="row" style={{gap:8,flexWrap:"wrap",marginBottom:8,alignItems:"center"}}>
      <span style={{fontSize:12,color:"var(--muted)",fontWeight:700}}>Ø±Ù‡Ú¯ÛŒØ±ÛŒ Ø²Ù†Ø¯Ù‡:</span>
      <select className="input" style={{maxWidth:220}} value={trkUser} onChange={e=>setTrkUser(e.target.value)}>
        <option value="">â€” Ø§Ù†ØªØ®Ø§Ø¨ Ø§Ø² Ú©Ø§Ø±Ø¨Ø±Ø§Ù† Ø¢Ù†Ù„Ø§ÛŒÙ† â€”</option>
        {onlineUsers.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      <button className="btn g" onClick={startLive}>Ø´Ø±ÙˆØ¹ Ø±Ù‡Ú¯ÛŒØ±ÛŒ Ø²Ù†Ø¯Ù‡</button>
      {mode!=="live"&&<button className="btn" onClick={stopTrack}>ØªÙˆÙ‚Ù/Ø¨Ø§Ø²Ú¯Ø´Øª</button>}
    </div>}
    {viewTab==="report"&&<>
    <div className="row" style={{gap:8,flexWrap:"wrap",marginBottom:8,alignItems:"center"}}>
      <span style={{fontSize:12,color:"var(--muted)",fontWeight:700}}>Ú¯Ø²Ø§Ø±Ø´ Ù…Ø³ÛŒØ± Ø¨Ø±Ø§ÛŒ:</span>
      <UserPicker users={allUsers} value={trkUser} onChange={setTrkUser} placeholder="Ø¬Ø³ØªØ¬ÙˆÛŒ Ù†Ø§Ù…/Ù†Ø§Ù…â€ŒØ®Ø§Ù†ÙˆØ§Ø¯Ú¯ÛŒâ€¦"/>
    </div>
    <div className="row" style={{gap:6,flexWrap:"wrap",marginBottom:8,alignItems:"center"}}>
      <span style={{fontSize:12,color:"var(--muted)"}}>Ø¨Ø§Ø²Ù‡Ù” Ø¢Ù…Ø§Ø¯Ù‡:</span>
      <button className="btn g" onClick={()=>setPreset("today")}>Ø§Ù…Ø±ÙˆØ²</button>
      <button className="btn g" onClick={()=>setPreset("yesterday")}>Ø¯ÛŒØ±ÙˆØ²</button>
      <button className="btn g" onClick={()=>setPreset("7d")}>Û· Ø±ÙˆØ² Ø§Ø®ÛŒØ±</button>
      <button className="btn g" onClick={()=>setPreset("30d")}>Û³Û° Ø±ÙˆØ² Ø§Ø®ÛŒØ±</button>
    </div></>}
    {viewTab==="report"&&<div className="row" style={{gap:6,flexWrap:"wrap",marginBottom:10,alignItems:"center"}}>
      <span style={{fontSize:12,color:"var(--muted)"}}>Ø§Ø²</span>
      <JDate value={fromD} onChange={setFromD} placeholder="Ø§Ø² ØªØ§Ø±ÛŒØ®"/>
      <input className="input" type="time" value={fromT} onChange={e=>setFromT(e.target.value)} style={{maxWidth:110}}/>
      <span style={{fontSize:12,color:"var(--muted)"}}>ØªØ§</span>
      <JDate value={toD} onChange={setToD} placeholder="ØªØ§ ØªØ§Ø±ÛŒØ®"/>
      <input className="input" type="time" value={toT} onChange={e=>setToT(e.target.value)} style={{maxWidth:110}}/>
      <button className="btn t" onClick={showReport}>Ù†Ù…Ø§ÛŒØ´ Ù…Ø³ÛŒØ±</button>
      <button className="btn p" onClick={exportTrack}>Ø®Ø±ÙˆØ¬ÛŒ Ø§Ú©Ø³Ù„ Ø±ÛŒØ² ØªØ±Ø¯Ø¯</button>
    </div>}
    {trkInfo&&<p style={{fontSize:13,color:"var(--ink)",margin:"4px 0"}}>{trkInfo.name?`Ú©Ø§Ø±Ø¨Ø±: ${trkInfo.name} â€” `:""}ØªØ¹Ø¯Ø§Ø¯ Ù†Ù‚Ø§Ø· Ù…Ø³ÛŒØ±: {fa(trkInfo.count||0)}{mode==="track"?" (Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ Ø²Ù†Ø¯Ù‡)":""}</p>}
    <div id="map" className="live-map-canvas" ref={ref} role="region" aria-label="Ù†Ù‚Ø´Ù‡ ØªØ¹Ø§Ù…Ù„ÛŒ Ù…ÙˆÙ‚Ø¹ÛŒØª Ù†ÛŒØ±ÙˆÙ‡Ø§"></div>
    {(viewTab==="main"||viewTab==="live")&&<div style={{display:"flex",gap:14,flexWrap:"wrap",fontSize:11.5,color:"var(--muted)",padding:"8px 4px 0"}}>
      <span style={{display:"inline-flex",alignItems:"center",gap:4}}><span style={{width:10,height:10,borderRadius:"50%",background:"#16a06a",display:"inline-block"}}></span> Ø¢Ù†Ù„Ø§ÛŒÙ† (GPS)</span>
      <span style={{display:"inline-flex",alignItems:"center",gap:4}}><span style={{background:"#d97706",color:"#fff",borderRadius:6,padding:"0 4px",fontWeight:700}}>ğŸ“¶</span> Ù…ÙˆÙ‚Ø¹ÛŒØª Ø­Ø¯ÙˆØ¯ÛŒ Ø§Ø² Ø¢Ù†ØªÙ† GSM (GPS Ø®Ø§Ù…ÙˆØ´)</span>
      <span style={{display:"inline-flex",alignItems:"center",gap:4}}><span style={{background:"#dc2626",color:"#fff",borderRadius:4,padding:"0 4px",fontWeight:700,fontSize:9}}>VPN</span> ÙÛŒÙ„ØªØ±Ø´Ú©Ù† Ø±ÙˆØ´Ù†</span>
    </div>}
    {mode==="report"&&trkPts&&<div style={{marginTop:12}}>
      <PlaybackControls trkPts={trkPts} pbIdx={pbIdx} setPbIdx={setPbIdx} pbPlaying={pbPlaying} setPbPlaying={setPbPlaying} pbSpeed={pbSpeed} setPbSpeed={setPbSpeed} mapRef={mapRef} pbMarkerRef={pbMarkerRef} pbIvRef={pbIvRef}/>
      <h4 style={{margin:"6px 0"}}>Ø±ÛŒØ² Ù†Ù‚Ø§Ø· ØªØ±Ø¯Ø¯ ({fa((trkPts||[]).length)} Ù†Ù‚Ø·Ù‡)</h4>
      {trkPts.length? <div style={{maxHeight:"40vh",overflow:"auto"}}>
        <table><thead><tr><th>Ø±Ø¯ÛŒÙ</th><th>ØªØ§Ø±ÛŒØ®/Ø³Ø§Ø¹Øª</th><th>Ø§ÛŒØ³ØªÚ¯Ø§Ù‡ / ÙØ§ØµÙ„Ù‡ ØªØ§ Ù†Ø²Ø¯ÛŒÚ©â€ŒØªØ±ÛŒÙ† Ø®Ø·</th><th>Ø®Ø±ÙˆØ¬ Ø§Ø² Ø§ÛŒØ³ØªÚ¯Ø§Ù‡</th><th>Ù…ÙˆÙ‚Ø¹ÛŒØª Ø¬Ø¹Ù„ÛŒ</th><th>Ù†Ø´Ø§Ù†</th></tr></thead>
        <tbody>{trkPts.map((p,i)=>{ const ex=exitNearTime(p.captured_at); return(<tr key={i} style={ex?{background:"#fff5f5"}:null}>
          <td>{fa(i+1)}</td><td>{fj(p.captured_at)}</td><td>{stationOf(+p.lat,+p.lng)}</td>
          <td>{ex?<span className="badge b-no">{ex}</span>:"â€”"}</td>
          <td>{p.mocked?<span className="badge b-no">Ø¨Ù„Ù‡</span>:<span className="badge b-ok">Ø®ÛŒØ±</span>}</td>
          <td><a href={`https://maps.google.com/?q=${p.lat},${p.lng}`} target="_blank" rel="noopener" className="btn g" style={{textDecoration:"none"}}>Ù†Ø´Ø§Ù† Ø±ÙˆÛŒ Ù†Ù‚Ø´Ù‡</a></td>
        </tr>); })}</tbody></table></div>
        :<p className="muted">Ø¯Ø± Ø§ÛŒÙ† Ø¨Ø§Ø²Ù‡ Ù†Ù‚Ø·Ù‡â€ŒØ§ÛŒ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</p>}
    </div>}
    <p style={{fontSize:12,color:"var(--muted)",marginTop:10}}>
      <span style={{color:"#16a06a"}}>â—</span> Ø¢Ù†Ù„Ø§ÛŒÙ† Â·
      <span style={{color:"#8a93a6"}}> â—</span> Ø¢ÙÙ„Ø§ÛŒÙ† (Ø¢Ø®Ø±ÛŒÙ† Ù…ÙˆÙ‚Ø¹ÛŒØª) Â· Ø®Ø· Ø³Ø¨Ø² = Ù…Ø³ÛŒØ± Ø·ÛŒâ€ŒØ´Ø¯Ù‡. ÙÙ‡Ø±Ø³Øª Ø¨Ø§ Ø¯Ú©Ù…Ù‡Ù” Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ Ø¯Ø³ØªÛŒ ØªØ§Ø²Ù‡ Ù…ÛŒâ€ŒØ´ÙˆØ¯.</p>
    {viewTab==="main"&&<PresenceLists/>}
    {viewTab==="exits"&&<StationExits/>}
  </div>);
}

function Modal({title,onClose,children,style,className=''}){
  const dialogRef=useRef(null);
  const titleId=useRef("modal-title-"+Math.random().toString(36).slice(2));
  const closeRef=useRef(onClose);
  closeRef.current=onClose;
  useEffect(()=>{
    const previous=document.activeElement;
    const dialog=dialogRef.current;
    dialog?.focus();
    const onKeyDown=e=>{
      // Only the frontmost dialog handles keyboard events when multiple modals are stacked.
      const dialogs=typeof document.querySelectorAll==='function'?[...document.querySelectorAll('.modal-bg [role="dialog"]')]:[];
      if(dialogs.length&&dialogs[dialogs.length-1]!==dialog)return;
      if(e.key==="Escape"){e.preventDefault();closeRef.current();return;}
      if(e.key!=="Tab"||!dialog)return;
      const focusable=[...dialog.querySelectorAll('button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(el=>el.getClientRects().length);
      if(!focusable.length){e.preventDefault();dialog.focus();return;}
      const first=focusable[0],last=focusable[focusable.length-1];
      if(!dialog.contains(document.activeElement)){e.preventDefault();(e.shiftKey?last:first).focus();return;}
      if(e.shiftKey&&(document.activeElement===first||document.activeElement===dialog)){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&(document.activeElement===last||document.activeElement===dialog)){e.preventDefault();first.focus();}
    };
    document.addEventListener("keydown",onKeyDown);
    return()=>{document.removeEventListener("keydown",onKeyDown);if(previous?.isConnected)previous.focus();};
  },[]);
  return <div className="modal-bg" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}>
    <div className={"modal dashboard-dialog"+(className?" "+className:"")} style={style} ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId.current} tabIndex={-1}>
      <div className="dashboard-dialog-head"><h3 id={titleId.current}>{title}</h3><button className="dashboard-dialog-close" type="button" aria-label="Ø¨Ø³ØªÙ† Ù¾Ù†Ø¬Ø±Ù‡" onClick={onClose}>Ã—</button></div>
      {children}
    </div>
  </div>;
}

function seniorityEn(value){return String(value??'').replace(/[Û°-Û¹]/g,digit=>'Û°Û±Û²Û³Û´ÛµÛ¶Û·Û¸Û¹'.indexOf(digit)).replace(/[Ù -Ù©]/g,digit=>'Ù Ù¡Ù¢Ù£Ù¤Ù¥Ù¦Ù§Ù¨Ù©'.indexOf(digit));}
function seniorityEscapeHtml(value){return String(value??'').replace(/[&<>"']/g,character=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));}
function seniorityPrintBody(rows){
  const escape=seniorityEscapeHtml;
  const headers=['Ù†Ø§Ù… Ùˆ Ù†Ø§Ù… Ø®Ø§Ù†ÙˆØ§Ø¯Ú¯ÛŒ','Ø´Ù…Ø§Ø±Ù‡ Ù¾Ø±Ø³Ù†Ù„ÛŒ','Ø³Ù…Øª','Ù…Ù†Ø·Ù‚Ù‡','Ù…Ø¨Ù†Ø§ÛŒ Ø³Ù†ÙˆØ§Øª','Ø§ØµÙ„Ø§Ø­ Ø¯Ø³ØªÛŒ','Ø¬Ù…Ø¹ Ù…Ø§Ù‡â€ŒÙ‡Ø§','Ø³Ù†ÙˆØ§Øª Ú©Ù„ (Ø±ÙˆØ²)'];
  const total=rows.reduce((sum,row)=>sum+Number(row.seniority_days||0),0);
  return '<style>@media print{@page{size:A4 landscape;margin:12mm}#root{display:none!important}#print-area{display:block!important;direction:rtl}.seniority-print thead{display:table-header-group}.seniority-print tr{break-inside:avoid}.seniority-print th{position:static!important;background:#e8f3ef!important;color:#163a2d!important}.seniority-print td,.seniority-print th{border:1px solid #cdded5;padding:8px;font-size:11px;white-space:normal!important}.seniority-print tbody tr:nth-child(even){background:#f3f8f5!important}}</style><div dir="rtl"><p>ØªØ¹Ø¯Ø§Ø¯ Ù†ÛŒØ±ÙˆÙ‡Ø§: '+escape(fa(rows.length))+' Â· Ø¬Ù…Ø¹ Ø³Ù†ÙˆØ§Øª: '+escape(fa(total))+' Ø±ÙˆØ²</p><table class="seniority-print" style="width:100%;border-collapse:collapse;text-align:right"><thead><tr>'+headers.map(title=>'<th>'+escape(title)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+[[row.first_name,row.last_name].join(' '),row.personnel_code,row.role_title,row.zone_name,row.base_days??'â€”',row.adjustment_days??'â€”',row.monthly_days,row.seniority_days??'Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡'].map(value=>'<td>'+escape(value)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
async function downloadSeniorityReport(rows,period){
  const response=await _fetchWithAuth(API_BASE+'/admin/seniority/export',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({user_ids:rows.map(row=>row.id),period})});
  if(!response.ok){let message='Ø³Ø§Ø®Øª ÙØ§ÛŒÙ„ Ø§Ú©Ø³Ù„ Ø§Ù†Ø¬Ø§Ù… Ù†Ø´Ø¯.';try{const detail=await response.json();message=detail.error||detail.message||message;}catch(_){}throw new Error(message);}
  const blob=await response.blob();
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download='seniority-'+period+'.xlsx';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function downloadSeniorityHistory(period=''){
  const response=await _fetchWithAuth(API_BASE+'/admin/seniority/period-history-export',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({period})});
  if(!response.ok){let message='Ø³Ø§Ø®Øª ÙØ§ÛŒÙ„ ØªØ§Ø±ÛŒØ®Ú†Ù‡ Ø³Ù†ÙˆØ§Øª Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.';try{const detail=await response.json();message=detail.error||detail.message||message;}catch(_){}throw new Error(message);}
  const url=URL.createObjectURL(await response.blob()),link=document.createElement('a');
  link.href=url;link.download='seniority-period-history.xlsx';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function seniorityFilter(rows,filters){
  const normalize=value=>seniorityEn(value).replace(/[ÙŠÙ‰]/g,'ÛŒ').replace(/Ùƒ/g,'Ú©').replace(/\s+/g,' ').trim().toLowerCase();
  const query=normalize(filters.q);
  return rows.filter(row=>(!query||normalize([row.first_name,row.last_name,row.username,row.national_code,row.personnel_code].join(' ')).includes(query))&&(!filters.role||String(row.role_id)===filters.role)&&(!filters.zone||String(row.zone_id)===filters.zone)&&(filters.active===''||Number(row.is_active)===Number(filters.active))&&(!filters.initialized||String(Number(row.initialized))===filters.initialized));
}
function seniorityExportRows(rows,period){
  const safe=value=>/^[=+\-@\t\r]/.test(String(value??''))?"'"+String(value):value??'';
  return rows.map(row=>({"Ù†Ø§Ù…":safe(row.first_name),"Ù†Ø§Ù… Ø®Ø§Ù†ÙˆØ§Ø¯Ú¯ÛŒ":safe(row.last_name),"Ø´Ù…Ø§Ø±Ù‡ Ù¾Ø±Ø³Ù†Ù„ÛŒ":safe(row.personnel_code),"Ú©Ø¯ Ù…Ù„ÛŒ":safe(row.national_code||row.username),"Ø³Ù…Øª":safe(row.role_title),"Ù…Ù†Ø·Ù‚Ù‡":safe(row.zone_name),"ÙØ¹Ø§Ù„":Number(row.is_active)?'Ø¨Ù„Ù‡':'Ø®ÛŒØ±',"Ù…Ø¨Ù†Ø§ÛŒ Ø³Ù†ÙˆØ§Øª (Ø±ÙˆØ²)":row.base_days??'',"ØªØ§Ø±ÛŒØ® Ù…Ø¨Ù†Ø§":row.base_through_jdate||'',"Ø§ØµÙ„Ø§Ø­ Ø¯Ø³ØªÛŒ":row.adjustment_days??'',"Ø¬Ù…Ø¹ Ù…Ø§Ù‡â€ŒÙ‡Ø§":row.monthly_days,"Ù…Ø§Ù‡ Ú¯Ø²Ø§Ø±Ø´":period,"Ø³Ù‡Ù… Ù…Ø§Ù‡ Ø¬Ø§Ø±ÛŒ":row.current_month_days,"ØºÛŒØ¨Øª Ù…Ø§Ù‡ Ø¬Ø§Ø±ÛŒ":row.current_month_absent??'',"Ù…ÛŒØ²Ø§Ù† Ø³Ù†ÙˆØ§Øª Ø´Ø®Øµ (Ø±ÙˆØ²)":row.seniority_days??'',"ÙˆØ¶Ø¹ÛŒØª":row.initialized?'Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡':'Ù†ÛŒØ§Ø²Ù…Ù†Ø¯ Ø«Ø¨Øª Ù…Ø¨Ù†Ø§'}));
}
async function seniorityBatchUpdate(rows,period,update,onProgress){
  const results=[];
  for(const row of rows){
    try{results.push({id:row.id,name:[row.first_name,row.last_name].join(' '),ok:true,...await update(row.id,period)});}
    catch(error){results.push({id:row.id,name:[row.first_name,row.last_name].join(' '),ok:false,error:error.message||'Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ Ø§Ù†Ø¬Ø§Ù… Ù†Ø´Ø¯'});}
    onProgress(results.length,rows.length);
  }
  return results;
}
function PersonnelSeniority(){
  const [data,setData]=useState(null),[error,setError]=useState(''),[loading,setLoading]=useState(false);
  const [filters,setFilters]=useState({q:'',role:'',zone:'',active:'1',initialized:''});
  const [editing,setEditing]=useState(null),[days,setDays]=useState(''),[reason,setReason]=useState(''),[baseline,setBaseline]=useState('1405-06-31');
  const [busy,setBusy]=useState(false),[progress,setProgress]=useState(''),[results,setResults]=useState(null),[history,setHistory]=useState(null);
  const [selectedPeriod,setSelectedPeriod]=useState('');
  const [periodStatus,setPeriodStatus]=useState(null);
  const [periodHistory,setPeriodHistory]=useState(null);
  const [periodHistoryQuery,setPeriodHistoryQuery]=useState('');
  const [periodHistoryType,setPeriodHistoryType]=useState('');
  const [periodConfirm,setPeriodConfirm]=useState(false);
  const [periodResult,setPeriodResult]=useState(null);
  const [batchProgress,setBatchProgress]=useState(null);
  const mutation=useRef(false),generation=useRef(0);
  const load=async()=>{
    const current=++generation.current;setLoading(true);setError('');
    try{const next=await GET('/admin/seniority');if(!Array.isArray(next?.rows))throw new Error('ÙÙ‡Ø±Ø³Øª Ø³Ù†ÙˆØ§Øª Ù…Ø¹ØªØ¨Ø± Ù†ÛŒØ³Øª.');if(generation.current===current){setData(next);setSelectedPeriod(previous=>previous||next.period);}}
    catch(failure){if(generation.current===current)setError(failure.message||'Ø¯Ø±ÛŒØ§ÙØª Ø³Ù†ÙˆØ§Øª Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.');}
    finally{if(generation.current===current)setLoading(false);}
  };
  useEffect(()=>{load();return()=>{generation.current++;};},[]);
  const rows=useMemo(()=>seniorityFilter(data?.rows||[],filters),[data,filters]);
  const pager=usePager(rows,25);
  useEffect(()=>{
    if(!selectedPeriod)return;
    let live=true;setPeriodStatus(null);
    GET('/admin/seniority/period-status?period='+encodeURIComponent(selectedPeriod))
      .then(value=>{if(live)setPeriodStatus(value);})
      .catch(failure=>{if(live)setError(failure.message||'ÙˆØ¶Ø¹ÛŒØª Ø¯ÙˆØ±Ù‡ Ø¯Ø±ÛŒØ§ÙØª Ù†Ø´Ø¯.');});
    return()=>{live=false;};
  },[selectedPeriod,data]);
  const filteredPeriodHistory=(periodHistory||[]).filter(run=>(!periodHistoryQuery||seniorityEn([run.period,run.actor_name,run.status].join(' ')).includes(seniorityEn(periodHistoryQuery)))&&(!periodHistoryType||run.run_type===periodHistoryType));
  const periodHistoryPager=usePager(filteredPeriodHistory,20);
  const currentYear=Number((data?.period||'1405-01').slice(0,4));
  const years=Array.from({length:9},(_,i)=>currentYear-4+i);
  const monthNames=['ÙØ±ÙˆØ±Ø¯ÛŒÙ†','Ø§Ø±Ø¯ÛŒØ¨Ù‡Ø´Øª','Ø®Ø±Ø¯Ø§Ø¯','ØªÛŒØ±','Ù…Ø±Ø¯Ø§Ø¯','Ø´Ù‡Ø±ÛŒÙˆØ±','Ù…Ù‡Ø±','Ø¢Ø¨Ø§Ù†','Ø¢Ø°Ø±','Ø¯ÛŒ','Ø¨Ù‡Ù…Ù†','Ø§Ø³ÙÙ†Ø¯'];
  const chosenType=selectedPeriod>(data?.period||'')?'Ù¾ÛŒØ´â€ŒØ¨ÛŒÙ†ÛŒ':'Ù‚Ø·Ø¹ÛŒ';
  const chosenState=periodStatus?.status==='calculated'?'Ù…Ø­Ø§Ø³Ø¨Ù‡â€ŒØ´Ø¯Ù‡':periodStatus?.status==='forecast'?'Ù¾ÛŒØ´â€ŒØ¨ÛŒÙ†ÛŒâ€ŒØ´Ø¯Ù‡':periodStatus?.status==='partial'?'Ù…Ø­Ø§Ø³Ø¨Ù‡ Ù†Ø§Ù‚Øµ':periodStatus?.status==='failed'?'Ù†Ø§Ù…ÙˆÙÙ‚':periodStatus?.status==='running'?'Ø¯Ø± Ø­Ø§Ù„ Ù¾Ø±Ø¯Ø§Ø²Ø´':'Ù…Ø­Ø§Ø³Ø¨Ù‡â€ŒÙ†Ø´Ø¯Ù‡';
  const roles=Array.from(new Map((data?.rows||[]).filter(row=>row.role_id).map(row=>[String(row.role_id),row.role_title])).entries());
  const zones=Array.from(new Map((data?.rows||[]).filter(row=>row.zone_id).map(row=>[String(row.zone_id),row.zone_name])).entries());
  const totals=rows.reduce((sum,row)=>({days:sum.days+(Number(row.seniority_days)||0),initialized:sum.initialized+(row.initialized?1:0)}),{days:0,initialized:0});
  const openEdit=row=>{setEditing(row);setDays(row.seniority_days==null?'':String(row.seniority_days));setReason('');setBaseline(row.base_through_jdate||data?.baseline||'1405-06-31');};
  const save=async()=>{
    if(mutation.current)return;
    const value=seniorityEn(days).trim();
    if(!/^\d+$/.test(value)||Number(value)>1000000||!reason.trim())return alert('ØªØ¹Ø¯Ø§Ø¯ Ø±ÙˆØ² ØµØ­ÛŒØ­ Ùˆ ØºÛŒØ±Ù…Ù†ÙÛŒ Ùˆ Ø¯Ù„ÛŒÙ„ ØªØºÛŒÛŒØ± Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª.');
    mutation.current=true;setBusy(true);
    try{await SEND('PUT','/admin/seniority/'+editing.id,{seniority_days:Number(value),revision:editing.revision,reason:reason.trim(),base_through_jdate:seniorityEn(baseline).replace(/\//g,'-')});setEditing(null);await load();}
    catch(failure){alert(failure.message||'Ø°Ø®ÛŒØ±Ù‡ Ø³Ù†ÙˆØ§Øª Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.');}
    finally{mutation.current=false;setBusy(false);}
  };
  const recalculate=async()=>{
    if(mutation.current||!data||!selectedPeriod||!periodStatus)return;
    const targets=rows.filter(row=>row.initialized&&Number(row.is_active)===1);
    if(!targets.length)return alert('Ù†ÛŒØ±ÙˆÛŒ ÙØ¹Ø§Ù„ Ø¯Ø§Ø±Ø§ÛŒ Ù…Ø¨Ù†Ø§ Ø¯Ø± ÙÙ‡Ø±Ø³Øª Ø§Ù†ØªØ®Ø§Ø¨ÛŒ ÙˆØ¬ÙˆØ¯ Ù†Ø¯Ø§Ø±Ø¯.');
    setPeriodConfirm(true);
  };
  const performPeriodRun=async()=>{
    if(mutation.current||!selectedPeriod)return;
    const targets=rows.filter(row=>row.initialized&&Number(row.is_active)===1);
    const total=targets.length, chunkSize=8;
    setPeriodConfirm(false);mutation.current=true;setBusy(true);setPeriodResult(null);
    setProgress('Ø¢Ù…Ø§Ø¯Ù‡â€ŒØ³Ø§Ø²ÛŒ Ù¾Ø±Ø¯Ø§Ø²Ø´ '+fa(total)+' Ù¾Ø±ÙˆÙ†Ø¯Ù‡â€¦');
    setBatchProgress({completed:0,total,percent:0});
    let completed=0,processed=0,skipped=0,failed=0;
    const allErrors=[],runIds=[];
    try {
      // Each confirmed server response accounts for exactly one finished batch.
      // A network failure never advances the displayed percentage.
      for(let offset=0;offset<total;offset+=chunkSize){
        const chunk=targets.slice(offset,offset+chunkSize);
        const result=await SEND('POST','/admin/seniority/period-run',{period:selectedPeriod,user_ids:chunk.map(row=>row.id)});
        processed+=Number(result.processed||0);
        skipped+=Number(result.skipped||0);
        failed+=Number(result.failed||0);
        if(result.run_id)runIds.push(result.run_id);
        if(Array.isArray(result.errors))allErrors.push(...result.errors);
        completed+=chunk.length;
        const percent=Math.floor(completed*100/total);
        setBatchProgress({completed,total,percent});
        setProgress('Ø¨Ø±Ø±Ø³ÛŒ '+fa(completed)+' Ø§Ø² '+fa(total)+' Ù†ÙØ± Â· '+fa(percent)+'Ùª');
      }
      setPeriodResult({period:selectedPeriod,type:chosenType==='Ù¾ÛŒØ´â€ŒØ¨ÛŒÙ†ÛŒ'?'forecast':'final',processed,skipped,failed,errors:allErrors,run_ids:runIds});
      await load();
    } catch(failure){
      setError('Ø¹Ù…Ù„ÛŒØ§Øª Ù¾Ø³ Ø§Ø² Ù¾Ø±Ø¯Ø§Ø²Ø´ '+fa(completed)+' Ù¾Ø±ÙˆÙ†Ø¯Ù‡ Ù…ØªÙˆÙ‚Ù Ø´Ø¯: '+(failure.message||'Ø®Ø·Ø§ÛŒ Ø§Ø±ØªØ¨Ø§Ø· Ø¨Ø§ Ø³Ø±ÙˆØ±')+'Ø› Ø±Ú©ÙˆØ±Ø¯Ù‡Ø§ÛŒ Ù‚Ø·Ø¹ÛŒ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡ Ø­ÙØ¸ Ø´Ø¯Ù‡â€ŒØ§Ù†Ø¯. Ø¨Ø±Ø§ÛŒ Ø§Ø¯Ø§Ù…Ù‡ Ù¾Ø³ Ø§Ø² Ø¨Ø±Ø±Ø³ÛŒ ÙˆØ¶Ø¹ÛŒØªØŒ Ø¯ÙˆØ¨Ø§Ø±Ù‡ Ø§Ø¬Ø±Ø§ Ú©Ù†ÛŒØ¯.');
    } finally {setProgress('');mutation.current=false;setBusy(false);}
  };
  const loadPeriodHistory=async()=>{
    try {const result=await GET('/admin/seniority/period-history?limit=100');setPeriodHistory(result.rows||[]);}
    catch(failure){alert(failure.message||'ØªØ§Ø±ÛŒØ®Ú†Ù‡ Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ Ø¯Ø±ÛŒØ§ÙØª Ù†Ø´Ø¯.');}
  };
  const showHistory=async row=>{
    if(mutation.current)return;
    mutation.current=true;setBusy(true);
    try{const response=await GET('/admin/seniority/'+row.id+'/history');setHistory({person:row,rows:response.rows||[]});}
    catch(failure){alert(failure.message||'Ø¯Ø±ÛŒØ§ÙØª ØªØ§Ø±ÛŒØ®Ú†Ù‡ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.');}
    finally{mutation.current=false;setBusy(false);}
  };
  const exportReport=async()=>{if(mutation.current||!data)return;mutation.current=true;setBusy(true);try{await downloadSeniorityReport(rows,data.period);}catch(failure){alert(failure.message);}finally{mutation.current=false;setBusy(false);}};
  const printReport=()=>{
    const body=seniorityPrintBody(rows);
    printLetterhead('Ø³Ù†ÙˆØ§Øª Ù†ÛŒØ±ÙˆÙ‡Ø§ â€” '+faPlain(data.period),body,{subtitle:'ÙˆØ§Ø­Ø¯: Ø±ÙˆØ²Ø› Ø³Ù‡Ù… Ù…Ø§Ù‡ Ø¬Ø§Ø±ÛŒ ØªØ§ Ù¾Ø§ÛŒØ§Ù† Ù…Ø§Ù‡ Ùˆ Ø¨Ù‡â€ŒØµÙˆØ±Øª Ø¹Ù„ÛŒâ€ŒØ§Ù„Ø­Ø³Ø§Ø¨ Ø§Ø³Øª.'});
  };
  return <div className="panel admin-workspace-page" data-testid="personnel-seniority">
    <div className="row" style={{justifyContent:'space-between',gap:12,flexWrap:'wrap'}}><div><h3>Ø³Ù†ÙˆØ§Øª Ù†ÛŒØ±ÙˆÙ‡Ø§</h3><p style={{color:'var(--muted)',lineHeight:2}}>Ù…ÛŒØ²Ø§Ù† Ø³Ù†ÙˆØ§Øª Ø´Ø®Øµ Ø¨Ø± Ø§Ø³Ø§Ø³ ØªØ¹Ø¯Ø§Ø¯ Ø±ÙˆØ²Ø› Ù…Ø¨Ù†Ø§ÛŒ Ø§Ú©Ø³Ù„ ØªØ§ Ù¾Ø§ÛŒØ§Ù† Ø´Ù‡Ø±ÛŒÙˆØ± Û±Û´Û°Ûµ.</p></div><div className="row" style={{gap:8,flexWrap:'wrap'}}><button className="btn g" disabled={loading||busy} onClick={load}>Ø¨Ø§Ø²Ø®ÙˆØ§Ù†ÛŒ</button><button className="btn g" disabled={!rows.length||busy} onClick={exportReport}>Ø®Ø±ÙˆØ¬ÛŒ Ø§Ú©Ø³Ù„</button><button className="btn g" disabled={!rows.length||busy} onClick={printReport}>Ú†Ø§Ù¾ Ú¯Ø²Ø§Ø±Ø´</button><button className="btn g" disabled={busy} onClick={loadPeriodHistory}>ØªØ§Ø±ÛŒØ®Ú†Ù‡ Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ Ø³Ù†ÙˆØ§Øª</button><button className="btn p" disabled={!data||busy||loading||!periodStatus} onClick={recalculate}>Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ Ø³Ù†ÙˆØ§Øª ØªØ§ Ù¾Ø§ÛŒØ§Ù† Ù…Ø§Ù‡ Ø§Ù†ØªØ®Ø§Ø¨ÛŒ</button></div></div>
    <div className="row" style={{gap:12,flexWrap:'wrap',alignItems:'end',margin:'14px 0'}}>
      <label className="label">Ø³Ø§Ù„ Ù…Ø­Ø§Ø³Ø¨Ù‡ Ø³Ù†ÙˆØ§Øª<input className="input" type="number" min="1300" max="1600" step="1" dir="ltr" style={{width:125}} value={selectedPeriod.slice(0,4)} onChange={event=>{const y=seniorityEn(event.target.value);if(/^1[3-6][0-9]{2}$/.test(y)&&Number(y)<=1600)setSelectedPeriod(y+'-'+(selectedPeriod.slice(5)||'01'));}}/></label>
      <label className="label">Ø§Ù†ØªØ®Ø§Ø¨ Ù…Ø§Ù‡ Ù…Ø­Ø§Ø³Ø¨Ù‡ Ø³Ù†ÙˆØ§Øª<select className="input" value={selectedPeriod.slice(5)} onChange={event=>setSelectedPeriod(selectedPeriod.slice(0,4)+'-'+event.target.value)}>{monthNames.map((name,index)=><option key={name} value={String(index+1).padStart(2,'0')}>{name}</option>)}</select></label>
      <div role="status" style={{lineHeight:2}}>Ù†ÙˆØ¹: <b>{chosenType}</b> Â· ÙˆØ¶Ø¹ÛŒØª: <b>{periodStatus?chosenState:'Ø¯Ø± Ø­Ø§Ù„ Ø¯Ø±ÛŒØ§ÙØªâ€¦'}</b><div>Ù¾Ø§ÛŒØ§Ù† Ø¯ÙˆØ±Ù‡: {faPlain(selectedPeriod)} / {fa(Number(selectedPeriod.slice(5))<=6?31:Number(selectedPeriod.slice(5))<=11?30:'Ù¾Ø§ÛŒØ§Ù† Ø§Ø³ÙÙ†Ø¯')}</div></div>
    </div>
    {busy&&progress&&<div role="status" aria-live="polite" style={{padding:12,border:'1px solid var(--line)',borderRadius:12}}>{progress}{batchProgress&&<div style={{height:9,background:'var(--line)',borderRadius:8,overflow:'hidden',marginTop:8}}><div style={{height:'100%',background:'var(--brand)',width:batchProgress.percent+'%',transition:'width .2s'}}/></div>}</div>}
    {periodStatus?.final_count>0&&<div role="note" style={{margin:'10px 0',lineHeight:2}}>Ø¨Ø±Ø§ÛŒ Ø¯ÙˆØ±Ù‡ Ø§Ù†ØªØ®Ø§Ø¨ÛŒ {fa(periodStatus.final_count)} Ù¾Ø±ÙˆÙ†Ø¯Ù‡ Ù‚Ø·Ø¹ÛŒ Ø«Ø¨Øª Ø´Ø¯Ù‡ Ø§Ø³Øª. Ù¾Ø±Ø¯Ø§Ø²Ø´ Ø¯ÙˆØ¨Ø§Ø±Ù‡ Ø§ÛŒÙ† Ù¾Ø±ÙˆÙ†Ø¯Ù‡â€ŒÙ‡Ø§ Ù…Ø³Ø¯ÙˆØ¯ Ø§Ø³Øª Ùˆ ÙÙ‚Ø· Ù¾Ø±ÙˆÙ†Ø¯Ù‡â€ŒÙ‡Ø§ÛŒ ÙØ§Ù‚Ø¯ Ù…Ø­Ø§Ø³Ø¨Ù‡ Ø¨Ø±Ø±Ø³ÛŒ Ù…ÛŒâ€ŒØ´ÙˆÙ†Ø¯.{periodStatus.latest_run&&<div>Ø¢Ø®Ø±ÛŒÙ† Ø§Ø¬Ø±Ø§: {periodStatus.latest_run.actor_name||'Ù…Ø¯ÛŒØ± Ø³Ø§Ù…Ø§Ù†Ù‡'} Â· {periodStatus.latest_run.started_at} Â· Ù¾Ø±Ø¯Ø§Ø²Ø´ {fa(periodStatus.latest_run.processed_count)} Ù†ÙØ±</div>}</div>}
    {periodResult&&periodResult.processed===0&&periodResult.skipped>0&&<div role="alert" style={{padding:12,border:'1px solid var(--line)',borderRadius:10}}>Ø³Ù†ÙˆØ§Øª Ù…Ø±Ø¨ÙˆØ· Ø¨Ù‡ Ù…Ø§Ù‡ Ø§Ù†ØªØ®Ø§Ø¨â€ŒØ´Ø¯Ù‡ Ù‚Ø¨Ù„Ø§Ù‹ Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ Ø´Ø¯Ù‡ Ø§Ø³Øª. Ø¨Ø±Ø§ÛŒ Ø¬Ù„ÙˆÚ¯ÛŒØ±ÛŒ Ø§Ø² Ø«Ø¨Øª Ù…Ø­Ø§Ø³Ø¨Ø§Øª ØªÚ©Ø±Ø§Ø±ÛŒØŒ Ø§Ø¬Ø±Ø§ÛŒ Ù…Ø¬Ø¯Ø¯ Ø¨Ø±Ø§ÛŒ Ù¾Ø±ÙˆÙ†Ø¯Ù‡â€ŒÙ‡Ø§ÛŒ Ù…Ø­Ø§Ø³Ø¨Ù‡â€ŒØ´Ø¯Ù‡ Ø§Ù…Ú©Ø§Ù†â€ŒÙ¾Ø°ÛŒØ± Ù†ÛŒØ³Øª.</div>}
    {periodResult&&<div role="status" style={{padding:12,lineHeight:2}}>Ù†ØªÛŒØ¬Ù‡ Ø¹Ù…Ù„ÛŒØ§Øª {faPlain(periodResult.period)}: {fa(periodResult.processed)} Ù¾Ø±Ø¯Ø§Ø²Ø´ØŒ {fa(periodResult.skipped)} Ø¨Ø¯ÙˆÙ† ØªØºÛŒÛŒØ±ØŒ {fa(periodResult.failed)} Ø®Ø·Ø§ Â· {periodResult.type==='forecast'?'Ù¾ÛŒØ´â€ŒØ¨ÛŒÙ†ÛŒ':'Ù‚Ø·Ø¹ÛŒ'}</div>}
    <div role="note" style={{background:'#edf8f4',border:'1px solid var(--line)',borderRadius:14,padding:14,lineHeight:2,margin:'16px 0'}}>Ù…Ø§Ù‡ Ø¬Ø§Ø±ÛŒ: <b>{faPlain(data?.period||'â€”')}</b> Â· ØªØ¹Ø¯Ø§Ø¯ Ø±ÙˆØ²Ù‡Ø§ÛŒ Ù…Ø§Ù‡: {fa(data?.month_days||'â€”')}<br/>Ù…Ø­Ø§Ø³Ø¨Ù‡: ØªÙ…Ø§Ù… Ø±ÙˆØ²Ù‡Ø§ÛŒ Ù…Ø§Ù‡ Ù…Ù†Ù‡Ø§ÛŒ ØºÛŒØ¨ØªÙ Ø±ÙˆØ²Ù‡Ø§ÛŒ Ù¾Ø§ÛŒØ§Ù†â€ŒÛŒØ§ÙØªÙ‡ØŒ Ù…Ø·Ø§Ø¨Ù‚ Ú¯Ø²Ø§Ø±Ø´ ØªØ±Ø¯Ø¯. Ø¬Ù…Ø¹Ù‡ØŒ ØªØ¹Ø·ÛŒÙ„ÛŒ Ùˆ Ù…Ø±Ø®ØµÛŒÙ ØªØ£ÛŒÛŒØ¯Ø´Ø¯Ù‡ ØºÛŒØ¨Øª Ù…Ø­Ø³ÙˆØ¨ Ù†Ù…ÛŒâ€ŒØ´ÙˆÙ†Ø¯. Ø±ÙˆØ²Ù‡Ø§ÛŒ Ø¢ÛŒÙ†Ø¯Ù‡ Ø¹Ù„ÛŒâ€ŒØ§Ù„Ø­Ø³Ø§Ø¨ Ù…Ù†Ø¸ÙˆØ± Ù…ÛŒâ€ŒØ´ÙˆÙ†Ø¯ Ùˆ Ø¨Ø§ Ø§ØµÙ„Ø§Ø­ ØªØ±Ø¯Ø¯ØŒ Ø³Ù‡Ù… Ù‡Ù…ÛŒÙ† Ù…Ø§Ù‡ Ø§ØµÙ„Ø§Ø­ Ø®ÙˆØ§Ù‡Ø¯ Ø´Ø¯Ø› Ù…Ø§Ù‡â€ŒÙ‡Ø§ÛŒ Ù‚Ø¨Ù„ Ø¯ÙˆØ¨Ø§Ø±Ù‡ Ø§ÙØ²ÙˆØ¯Ù‡ Ù†Ù…ÛŒâ€ŒØ´ÙˆÙ†Ø¯. Ù†ÛŒØ±ÙˆÙ‡Ø§ÛŒ Ø¨Ø¯ÙˆÙ† Ù…Ø¨Ù†Ø§ Ùˆ ØºÛŒØ±ÙØ¹Ø§Ù„ Ø®ÙˆØ¯Ú©Ø§Ø± Ù…Ø­Ø§Ø³Ø¨Ù‡ Ù†Ù…ÛŒâ€ŒØ´ÙˆÙ†Ø¯.</div>
    {error&&<div role="alert" style={{color:'var(--danger)',padding:12}}>{error} <button className="btn g" disabled={loading||busy} onClick={load}>ØªÙ„Ø§Ø´ Ù…Ø¬Ø¯Ø¯</button></div>}
    <div className="row" style={{gap:10,flexWrap:'wrap',marginBottom:16}}><input className="input" style={{maxWidth:320}} aria-label="Ø¬Ø³ØªØ¬ÙˆÛŒ Ù¾Ø±Ø³Ù†Ù„" placeholder="Ù†Ø§Ù…ØŒ Ú©Ø¯ Ù…Ù„ÛŒ ÛŒØ§ Ø´Ù…Ø§Ø±Ù‡ Ù¾Ø±Ø³Ù†Ù„ÛŒ" value={filters.q} onChange={event=>setFilters({...filters,q:event.target.value})}/><select className="input" style={{maxWidth:180}} aria-label="ÙÛŒÙ„ØªØ± Ø³Ù…Øª" value={filters.role} onChange={event=>setFilters({...filters,role:event.target.value})}><option value="">Ù‡Ù…Ù‡ Ø³Ù…Øªâ€ŒÙ‡Ø§</option>{roles.map(([id,title])=><option key={id} value={id}>{title}</option>)}</select><select className="input" style={{maxWidth:180}} aria-label="ÙÛŒÙ„ØªØ± Ù…Ù†Ø·Ù‚Ù‡" value={filters.zone} onChange={event=>setFilters({...filters,zone:event.target.value})}><option value="">Ù‡Ù…Ù‡ Ù…Ù†Ø§Ø·Ù‚</option>{zones.map(([id,title])=><option key={id} value={id}>{title}</option>)}</select><select className="input" style={{maxWidth:180}} aria-label="ÙˆØ¶Ø¹ÛŒØª Ù†ÛŒØ±Ùˆ" value={filters.active} onChange={event=>setFilters({...filters,active:event.target.value})}><option value="">ÙØ¹Ø§Ù„ Ùˆ ØºÛŒØ±ÙØ¹Ø§Ù„</option><option value="1">ÙØ¹Ø§Ù„</option><option value="0">ØºÛŒØ±ÙØ¹Ø§Ù„</option></select><select className="input" style={{maxWidth:180}} aria-label="ÙˆØ¶Ø¹ÛŒØª Ø³Ù†ÙˆØ§Øª" value={filters.initialized} onChange={event=>setFilters({...filters,initialized:event.target.value})}><option value="">Ù‡Ù…Ù‡ ÙˆØ¶Ø¹ÛŒØªâ€ŒÙ‡Ø§</option><option value="1">Ù…Ø¨Ù†Ø§ÛŒ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡</option><option value="0">Ù†ÛŒØ§Ø²Ù…Ù†Ø¯ Ø«Ø¨Øª Ù…Ø¨Ù†Ø§</option></select></div>
    <div className="row" style={{gap:16,flexWrap:'wrap',marginBottom:14}}><b>{fa(rows.length)} Ù†ÙØ±</b><span>{fa(totals.initialized)} Ù†ÙØ± Ø¯Ø§Ø±Ø§ÛŒ Ù…Ø¨Ù†Ø§</span><span>Ø¬Ù…Ø¹ Ø³Ù†ÙˆØ§Øª ÙÙ‡Ø±Ø³Øª: <b>{fa(totals.days)} Ø±ÙˆØ²</b></span><span style={{color:'var(--danger)'}}>{fa(rows.length-totals.initialized)} Ù†ÙØ± Ù†ÛŒØ§Ø²Ù…Ù†Ø¯ ØªØ·Ø¨ÛŒÙ‚ ÛŒØ§ Ø«Ø¨Øª Ù…Ø¨Ù†Ø§</span></div>
    {loading&&<p role="status">Ø¯Ø± Ø­Ø§Ù„ Ø¯Ø±ÛŒØ§ÙØª Ø§Ø·Ù„Ø§Ø¹Ø§Øªâ€¦</p>}
    <div style={{overflowX:'auto',border:'1px solid var(--line)',borderRadius:14}}><table className="tbl" style={{minWidth:1100,width:'100%'}}><thead><tr>{['Ù†Ø§Ù… Ùˆ Ù†Ø§Ù… Ø®Ø§Ù†ÙˆØ§Ø¯Ú¯ÛŒ','Ø´Ù…Ø§Ø±Ù‡ Ù¾Ø±Ø³Ù†Ù„ÛŒ','Ø³Ù…Øª / Ù…Ù†Ø·Ù‚Ù‡','Ù…Ø¨Ù†Ø§ (Ø±ÙˆØ²)','ØªØ§ ØªØ§Ø±ÛŒØ®','Ø§ØµÙ„Ø§Ø­ Ø¯Ø³ØªÛŒ','Ø¬Ù…Ø¹ Ù…Ø§Ù‡â€ŒÙ‡Ø§','Ø³Ù‡Ù… Ù…Ø§Ù‡ Ø¬Ø§Ø±ÛŒ','ØºÛŒØ¨Øª Ù…Ø§Ù‡ Ø¬Ø§Ø±ÛŒ','Ù…ÛŒØ²Ø§Ù† Ø³Ù†ÙˆØ§Øª Ø´Ø®Øµ (Ø±ÙˆØ²)','Ø¹Ù…Ù„ÛŒØ§Øª'].map(title=><th key={title}>{title}</th>)}</tr></thead><tbody>{pager.slice.map(row=><tr key={row.id}><td>{row.first_name} {row.last_name}<small style={{display:'block',color:'var(--muted)'}}>{row.national_code||row.username}</small></td><td>{faPlain(row.personnel_code||'â€”')}</td><td>{row.role_title||'â€”'}<small style={{display:'block'}}>{row.zone_name||'â€”'}</small></td><td>{fa(row.base_days??'â€”')}</td><td>{faPlain(row.base_through_jdate||'â€”')}</td><td>{fa(row.adjustment_days??'â€”')}</td><td>{fa(row.monthly_days)}</td><td title={'Ø¨Ø±Ø±Ø³ÛŒ ØªØ§ '+(row.checked_through_jdate||'â€”')}>{row.current_month_updated_at?fa(row.current_month_days):'Ù…Ø­Ø§Ø³Ø¨Ù‡ Ù†Ø´Ø¯Ù‡'}</td><td title={(row.absence_dates||[]).join('ØŒ ')}>{fa(row.current_month_absent??'â€”')}</td><td><b style={{color:row.initialized?'var(--brand)':'var(--danger)'}}>{row.initialized?fa(row.seniority_days):'Ù†ÛŒØ§Ø²Ù…Ù†Ø¯ Ù…Ø¨Ù†Ø§'}</b></td><td><div className="row" style={{gap:6,flexWrap:'wrap'}}><button className="btn g" disabled={busy} onClick={()=>openEdit(row)}>{row.initialized?'ÙˆÛŒØ±Ø§ÛŒØ´':'Ø«Ø¨Øª Ù…Ø¨Ù†Ø§'}</button><button className="btn g" disabled={busy||!row.initialized} onClick={()=>showHistory(row)}>ØªØ§Ø±ÛŒØ®Ú†Ù‡</button></div></td></tr>)}{!loading&&!rows.length&&<tr><td colSpan={11} style={{padding:28,textAlign:'center'}}>Ù¾Ø±Ø³Ù†Ù„ÛŒ Ø¨Ø§ Ø§ÛŒÙ† ÙÛŒÙ„ØªØ± ÛŒØ§ÙØª Ù†Ø´Ø¯.</td></tr>}</tbody></table></div>{pager.Pager()}
    {results&&<div role="status" style={{padding:14,lineHeight:2}}><b>Ù†ØªÛŒØ¬Ù‡ Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ: {fa(results.filter(result=>result.ok).length)} Ù…ÙˆÙÙ‚ØŒ {fa(results.filter(result=>!result.ok).length)} Ù†Ø§Ù…ÙˆÙÙ‚Ø› ØªØºÛŒÛŒØ± Ø®Ø§Ù„Øµ {fa(results.filter(result=>result.ok).reduce((sum,result)=>sum+Number(result.delta_days||0),0))} Ø±ÙˆØ².</b>{results.filter(result=>!result.ok).map(result=><div key={result.id} style={{color:'var(--danger)'}}>{result.name}: {result.error}</div>)}</div>}
    {periodConfirm&&<Modal title="ØªØ£ÛŒÛŒØ¯ Ù…Ø­Ø§Ø³Ø¨Ù‡ Ø³Ù†ÙˆØ§Øª" onClose={()=>setPeriodConfirm(false)}><div style={{lineHeight:2}}><p>Ù…Ø§Ù‡ Ø§Ù†ØªØ®Ø§Ø¨ÛŒ: <b>{faPlain(selectedPeriod)}</b> Â· Ù†ÙˆØ¹ Ù…Ø­Ø§Ø³Ø¨Ù‡: <b>{chosenType}</b></p><p>Ù†ÛŒØ±ÙˆÙ‡Ø§ÛŒ ÙˆØ§Ø¬Ø¯ Ø´Ø±Ø§ÛŒØ· Ø¯Ø± ÙÙ‡Ø±Ø³Øª: <b>{fa(rows.filter(row=>row.initialized&&Number(row.is_active)===1).length)} Ù†ÙØ±</b></p><p>Ø±Ú©ÙˆØ±Ø¯Ù‡Ø§ÛŒ Ù‚Ø·Ø¹ÛŒ Ù…ÙˆØ¬ÙˆØ¯ Ù‡Ø± Ø´Ø®Øµ Ùˆ Ø¯ÙˆØ±Ù‡ Ø¯ÙˆØ¨Ø§Ø±Ù‡ Ø«Ø¨Øª ÛŒØ§ Ø¨Ø§Ø²Ù†ÙˆÛŒØ³ÛŒ Ù†Ù…ÛŒâ€ŒØ´ÙˆÙ†Ø¯. Ù¾ÛŒØ´â€ŒØ¨ÛŒÙ†ÛŒâ€ŒÙ‡Ø§ Ù†ÛŒØ² ÙˆØ§Ø±Ø¯ Ø³Ù†ÙˆØ§Øª Ù‚Ø·Ø¹ÛŒ Ù†Ø®ÙˆØ§Ù‡Ù†Ø¯ Ø´Ø¯.</p>{periodStatus?.final_count>0&&<p style={{color:'var(--danger)'}}>Ø¨Ø±Ø§ÛŒ Ø§ÛŒÙ† Ù…Ø§Ù‡ {fa(periodStatus.final_count)} Ø±Ú©ÙˆØ±Ø¯ Ù‚Ø·Ø¹ÛŒ Ù…ÙˆØ¬ÙˆØ¯ Ø§Ø³Øª Ùˆ Ù¾Ø±Ø¯Ø§Ø²Ø´ Ù…Ø¬Ø¯Ø¯ Ø¢Ù†â€ŒÙ‡Ø§ Ø§Ù†Ø¬Ø§Ù… Ù†Ù…ÛŒâ€ŒØ´ÙˆØ¯.</p>}<div className="row" style={{gap:8}}><button className="btn p" onClick={performPeriodRun}>ØªØ£ÛŒÛŒØ¯ Ùˆ Ø§Ø¬Ø±Ø§</button><button className="btn g" onClick={()=>setPeriodConfirm(false)}>Ø§Ù†ØµØ±Ø§Ù</button></div></div></Modal>}
    {periodHistory&&<Modal title="ØªØ§Ø±ÛŒØ®Ú†Ù‡ Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ Ø³Ù†ÙˆØ§Øª" onClose={()=>setPeriodHistory(null)}><div className="row" style={{gap:8,flexWrap:'wrap',marginBottom:12}}><input className="input" aria-label="Ø¬Ø³ØªØ¬ÙˆÛŒ ØªØ§Ø±ÛŒØ®Ú†Ù‡ Ø³Ù†ÙˆØ§Øª" placeholder="Ù…Ø§Ù‡ØŒ Ù†Ø§Ù… Ù…Ø¯ÛŒØ± ÛŒØ§ ÙˆØ¶Ø¹ÛŒØª" value={periodHistoryQuery} onChange={event=>setPeriodHistoryQuery(event.target.value)}/><select className="input" aria-label="ÙÛŒÙ„ØªØ± Ù†ÙˆØ¹ Ù…Ø­Ø§Ø³Ø¨Ù‡ Ø³Ù†ÙˆØ§Øª" value={periodHistoryType} onChange={event=>setPeriodHistoryType(event.target.value)}><option value="">Ù‡Ù…Ù‡ Ø§Ù†ÙˆØ§Ø¹</option><option value="final">Ù‚Ø·Ø¹ÛŒ</option><option value="forecast">Ù¾ÛŒØ´â€ŒØ¨ÛŒÙ†ÛŒ</option></select><button className="btn g" onClick={()=>downloadSeniorityHistory().catch(failure=>alert(failure.message))}>Ø®Ø±ÙˆØ¬ÛŒ Ø§Ú©Ø³Ù„ ØªØ§Ø±ÛŒØ®Ú†Ù‡</button></div><div style={{maxHeight:'65vh',overflow:'auto'}}><table className="tbl"><thead><tr>{['Ù…Ø§Ù‡','Ù†ÙˆØ¹','ØªØ§Ø±ÛŒØ® Ø§Ø¬Ø±Ø§','Ø§Ø¬Ø±Ø§Ú©Ù†Ù†Ø¯Ù‡','Ù¾Ø±Ø¯Ø§Ø²Ø´â€ŒØ´Ø¯Ù‡','Ø¨Ø¯ÙˆÙ† ØªØºÛŒÛŒØ±','Ø®Ø·Ø§','ÙˆØ¶Ø¹ÛŒØª'].map(title=><th key={title}>{title}</th>)}</tr></thead><tbody>{periodHistoryPager.slice.map(run=><tr key={run.id}><td>{faPlain(run.period)}</td><td>{run.run_type==='forecast'?'Ù¾ÛŒØ´â€ŒØ¨ÛŒÙ†ÛŒ':'Ù‚Ø·Ø¹ÛŒ'}</td><td>{run.started_at}</td><td>{run.actor_name||'â€”'}</td><td>{fa(run.processed_count)}</td><td>{fa(run.skipped_count)}</td><td>{fa(run.failed_count)}</td><td>{run.status}</td></tr>)}{!filteredPeriodHistory.length&&<tr><td colSpan={8}>Ù‡Ù†ÙˆØ² Ø¹Ù…Ù„ÛŒØ§ØªÛŒ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</td></tr>}</tbody></table></div>{periodHistoryPager.Pager()}</Modal>}
    {editing&&<Modal title={'Ø³Ù†ÙˆØ§Øª '+editing.first_name+' '+editing.last_name} onClose={()=>!busy&&setEditing(null)}><form onSubmit={event=>{event.preventDefault();save();}}><label className="label" style={{display:'block',marginTop:14}}>Ù…ÛŒØ²Ø§Ù† Ø³Ù†ÙˆØ§Øª Ø´Ø®Øµ (Ø±ÙˆØ²)<input className="input" style={{display:'block',marginTop:6}} aria-label="Ù…ÛŒØ²Ø§Ù† Ø³Ù†ÙˆØ§Øª Ø´Ø®Øµ Ø¨Ø± Ø§Ø³Ø§Ø³ ØªØ¹Ø¯Ø§Ø¯ Ø±ÙˆØ²" inputMode="numeric" value={days} onChange={event=>setDays(event.target.value)} required disabled={busy}/></label>{!editing.initialized?<label className="label" style={{display:'block',marginTop:14}}>Ø³Ù†ÙˆØ§Øª ØªØ§ Ù¾Ø§ÛŒØ§Ù† Ø§ÛŒÙ† ØªØ§Ø±ÛŒØ® (Ø´Ù…Ø³ÛŒ)<input className="input" style={{display:'block',marginTop:6}} aria-label="ØªØ§Ø±ÛŒØ® Ù…Ø¨Ù†Ø§ÛŒ Ø³Ù†ÙˆØ§Øª" dir="ltr" placeholder="1405-06-31" value={baseline} onChange={event=>setBaseline(event.target.value)} required disabled={busy}/></label>:<p style={{lineHeight:2}}>Ù…Ø¨Ù†Ø§ÛŒ Ø§Ú©Ø³Ù„ Ùˆ Ø³Ù‡Ù… Ù…Ø§Ù‡â€ŒÙ‡Ø§ Ø­ÙØ¸ Ù…ÛŒâ€ŒØ´ÙˆØ¯Ø› Ø§Ø®ØªÙ„Ø§Ù Ø¹Ø¯Ø¯ ÙˆØ§Ø±Ø¯Ø´Ø¯Ù‡ Ø¨Ù‡â€ŒØ¹Ù†ÙˆØ§Ù† Ø§ØµÙ„Ø§Ø­ Ø¯Ø³ØªÛŒ Ø«Ø¨Øª Ø®ÙˆØ§Ù‡Ø¯ Ø´Ø¯.</p>}<label className="label" style={{display:'block',marginTop:14}}>Ø¯Ù„ÛŒÙ„ Ø«Ø¨Øª ÛŒØ§ Ø§ØµÙ„Ø§Ø­<textarea className="input" rows={3} style={{display:'block',marginTop:6,resize:'vertical'}} aria-label="Ø¯Ù„ÛŒÙ„ Ø§ØµÙ„Ø§Ø­ Ø³Ù†ÙˆØ§Øª" value={reason} onChange={event=>setReason(event.target.value)} maxLength={500} required disabled={busy}/></label><div className="row" style={{gap:8,marginTop:14}}><button type="submit" className="btn p" disabled={busy}>{busy?'Ø¯Ø± Ø­Ø§Ù„ Ø°Ø®ÛŒØ±Ù‡â€¦':'Ø°Ø®ÛŒØ±Ù‡ Ø³Ù†ÙˆØ§Øª'}</button><button type="button" className="btn g" disabled={busy} onClick={()=>setEditing(null)}>Ø§Ù†ØµØ±Ø§Ù</button></div></form></Modal>}
    {history&&<Modal title={'ØªØ§Ø±ÛŒØ®Ú†Ù‡ Ø³Ù†ÙˆØ§Øª '+history.person.first_name+' '+history.person.last_name} onClose={()=>setHistory(null)}><div style={{maxHeight:'65vh',overflow:'auto'}}>{history.rows.length?history.rows.map(event=><div key={event.id} style={{padding:12,borderBottom:'1px solid var(--line)',lineHeight:2}}><b>{event.kind==='recalculate'?'Ù…Ø­Ø§Ø³Ø¨Ù‡ Ù…Ø§Ù‡Ø§Ù†Ù‡':event.kind==='import'?'ÙˆØ±ÙˆØ¯ Ø§Ú©Ø³Ù„':event.kind==='initialize'?'Ø«Ø¨Øª Ù…Ø¨Ù†Ø§':'Ø§ØµÙ„Ø§Ø­ Ø¯Ø³ØªÛŒ'} {faPlain(event.period||'')}</b><div>{fa(event.total_before)} â† {fa(event.total_after)} Ø±ÙˆØ² Â· Ø§Ø®ØªÙ„Ø§Ù {fa(event.delta_days)}</div><div>{event.reason}</div><small>{event.actor_name||'ÙˆØ±ÙˆØ¯ Ø§Ø² SQL'} Â· {event.created_at}</small></div>):<p>ØªØ§Ø±ÛŒØ®Ú†Ù‡â€ŒØ§ÛŒ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</p>}</div></Modal>}
  </div>;
}

function offlineNationalIdWeb(raw){
  const value=String(raw??"").trim().replace(/[Û°-Û¹Ù -Ù©]/g,d=>String(d.charCodeAt(0)>1700?d.charCodeAt(0)-1776:d.charCodeAt(0)-1632));
  if(!value)return {valid:false,empty:true,message:"Ú©Ø¯ Ù…Ù„ÛŒ ÙˆØ§Ø±Ø¯ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª."};
  if(!/^[0-9]{10}$/.test(value))return {valid:false,message:"Ú©Ø¯ Ù…Ù„ÛŒ Ø¨Ø§ÛŒØ¯ Û±Û° Ø±Ù‚Ù… Ø¨Ø§Ø´Ø¯."};
  if(/^(\\d)\\1{9}$/.test(value))return {valid:false,message:"Ú©Ø¯ Ù…Ù„ÛŒ ÙˆØ§Ø±Ø¯Ø´Ø¯Ù‡ Ø§Ø² Ù†Ø¸Ø± Ø±Ù‚Ù… Ú©Ù†ØªØ±Ù„ Ù…Ø¹ØªØ¨Ø± Ù†ÛŒØ³Øª."};
  let sum=0;for(let i=0;i<9;i++)sum+=Number(value[i])*(10-i);
  const mod=sum%11,check=mod<2?mod:11-mod;
  return check===Number(value[9])?{valid:true,value,message:"Ø³Ø§Ø®ØªØ§Ø± Ú©Ø¯ Ù…Ù„ÛŒ Ù…Ø¹ØªØ¨Ø± Ø§Ø³ØªØ› Ù‡ÙˆÛŒØª ØµØ§Ø­Ø¨ Ø¢Ù† ØªØ£ÛŒÛŒØ¯ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª."}:{valid:false,message:"Ú©Ø¯ Ù…Ù„ÛŒ ÙˆØ§Ø±Ø¯Ø´Ø¯Ù‡ Ø§Ø² Ù†Ø¸Ø± Ø±Ù‚Ù… Ú©Ù†ØªØ±Ù„ Ù…Ø¹ØªØ¨Ø± Ù†ÛŒØ³Øª."};
}
function Users(){
  const [usersTab,setUsersTab]=useState("users");
  const [users,setUsers]=useState([]); const [roles,setRoles]=useState([]); const [zones,setZones]=useState([]);
  const [edit,setEdit]=useState(null); const [editTab,setEditTab]=useState("profile"); const [lineModal,setLineModal]=useState(null); const [adding,setAdding]=useState(false);
  const [commitmentsModal,setCommitmentsModal]=useState(null);
  const [f,setF]=useState({q:"",role_id:"",zone_id:"",active:""}); const [pw,setPw]=useState("");
  const [usersLoading,setUsersLoading]=useState(false); const [usersError,setUsersError]=useState("");
  const [savingUser,setSavingUser]=useState(false); const [exportingUsers,setExportingUsers]=useState(false);
  const customSaveRef=useRef(null);
  const editBaselineRef=useRef(null);
  const [customDirty,setCustomDirty]=useState(false);
  const [saveMessage,setSaveMessage]=useState("");
  const editableUserKeys=['first_name','last_name','email','role_id','zone_id','is_active','allow_android','allow_web','security_exempt','phone','national_code','marital_status','address','children_count','presence_required','seniority_start','can_send_sms','can_be_substitute','can_welfare','can_cultural','can_manage_temp_drivers','personnel_code','birth_date','rank_stars','employment_start_date','employment_end_date'];
  const draftSignature=user=>JSON.stringify(editableUserKeys.map(key=>user?.[key]??null));
  const editDirty=!!edit&&(draftSignature(edit)!==draftSignature(editBaselineRef.current)||!!pw||customDirty);
  const closeUserEditor=()=>{
    if(savingUser)return;
    if(editDirty&&!confirm('ØªØºÛŒÛŒØ±Ø§Øª Ø°Ø®ÛŒØ±Ù‡â€ŒÙ†Ø´Ø¯Ù‡ ÙˆØ¬ÙˆØ¯ Ø¯Ø§Ø±Ø¯. Ø§Ø² ÙˆÛŒØ±Ø§ÛŒØ´ Ú©Ø§Ø±Ø¨Ø± Ø®Ø§Ø±Ø¬ Ø´ÙˆÛŒØ¯ØŸ'))return;
    editBaselineRef.current=null;setCustomDirty(false);setSaveMessage("");setEdit(null);setPw("");
  };
  const [identityAudit,setIdentityAudit]=useState(null),[identityAuditQ,setIdentityAuditQ]=useState(""),[identityAuditBusy,setIdentityAuditBusy]=useState(false);
  const requestSeq=useRef(0);
  const clean=o=>{const x={...o};Object.keys(x).forEach(k=>(x[k]===""||x[k]==null)&&delete x[k]);return x;};
  const reload=async(filters=f)=>{const request=++requestSeq.current;setUsersLoading(true);setUsersError("");try{const us=await db.users(clean(filters));if(request!==requestSeq.current)return;setUsers((Array.isArray(us)?us:[]).map(u=>({...u,is_active:(u.is_active==1||u.is_active===true)})));pg.setPage(1);}catch(error){if(request===requestSeq.current)setUsersError(error.message||"Ø¯Ø±ÛŒØ§ÙØª ÙÙ‡Ø±Ø³Øª Ú©Ø§Ø±Ø¨Ø±Ø§Ù† Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.");}finally{if(request===requestSeq.current)setUsersLoading(false);}};
  const pg=usePager(users,10);
  useEffect(()=>{reload(); db.roles().then(setRoles).catch(()=>{}); db.zones().then(setZones).catch(()=>{})},[]);
  const rt=id=>roles.find(r=>r.id===id)?.title||""; const zn=id=>zones.find(z=>z.id===id)?.name||"â€”";
  const defaultStars=(role)=>{ const r=String(role||""); if(r.includes("Ø³Ø±Ø¨Ø§Ø²Ø±Ø³"))return 4; if(r.includes("Ø¨Ø§Ø²Ø±Ø³"))return 2; if(r.includes("Ù†Ø§Ø¸Ø± Ø®Ø·")||r.includes("Ø§Ù¾Ø±Ø§ØªÙˆØ±"))return 1; return 0; };
  const starsForUser=(u)=>{ const n=(u.rank_stars!==null&&u.rank_stars!==undefined&&u.rank_stars!=="")?Math.max(0,Math.min(5,+u.rank_stars||0)):defaultStars(u.role_title||rt(u.role_id)); return n?"â˜…".repeat(n):"â€”"; };
  const save=async (u,closeAfter=true)=>{if(savingUser)return;
    if(String(u.national_code||"").trim()){
      const nationalCheck=offlineNationalIdWeb(u.national_code);
      if(!nationalCheck.valid){alert(nationalCheck.message);return;}
      u={...u,national_code:nationalCheck.value};
    }if(u.employment_start_date&&u.employment_end_date&&String(u.employment_end_date).replaceAll('/','-')<String(u.employment_start_date).replaceAll('/','-')){alert('ØªØ§Ø±ÛŒØ® Ù¾Ø§ÛŒØ§Ù† Ù‡Ù…Ú©Ø§Ø±ÛŒ Ù†Ù…ÛŒâ€ŒØªÙˆØ§Ù†Ø¯ Ù‚Ø¨Ù„ Ø§Ø² ØªØ§Ø±ÛŒØ® Ø´Ø±ÙˆØ¹ Ø¨Ù‡ Ú©Ø§Ø± Ø¨Ø§Ø´Ø¯.');return;}setSavingUser(true);try{const customChanges=customSaveRef.current?await customSaveRef.current('payload'):{};if(customChanges===false)throw new Error('ÙÛŒÙ„Ø¯Ù‡Ø§ÛŒ ØªÚ©Ù…ÛŒÙ„ÛŒ Ù‡Ù†ÙˆØ² Ø¢Ù…Ø§Ø¯Ù‡ Ù†ÛŒØ³ØªÙ†Ø¯');await db.updateUser(u.id,{custom_values:customChanges,new_password:pw||'',employment_start_date:u.employment_start_date||null,employment_end_date:u.employment_end_date||null,first_name:u.first_name,last_name:u.last_name,email:u.email,role_id:u.role_id,zone_id:u.zone_id,is_active:u.is_active,allow_android:u.allow_android?1:0,allow_web:u.allow_web?1:0,security_exempt:u.security_exempt?1:0,phone:u.phone,national_code:u.national_code,marital_status:u.marital_status,address:u.address,children_count:u.children_count,presence_required:u.presence_required?1:0,seniority_start:u.seniority_start||null,can_send_sms:u.can_send_sms?1:0,can_be_substitute:u.can_be_substitute?1:0,can_welfare:u.can_welfare?1:0,can_cultural:u.can_cultural?1:0,can_manage_temp_drivers:u.can_manage_temp_drivers?1:0,personnel_code:u.personnel_code||null,birth_date:u.birth_date||null,rank_stars:(u.rank_stars===''||u.rank_stars==null)?null:Math.max(0,Math.min(5,+u.rank_stars||0))});
    // POST has committed atomically. A subsequent verification/read failure
    // must not be mistaken for a failed save or cause the user to resubmit.
    if(customSaveRef.current)await customSaveRef.current('committed');
    editBaselineRef.current={...u};
    setCustomDirty(false);setPw("");
    let persisted=null;
    try{persisted=await GET('/admin/users/'+u.id+'/employment-period');}
    catch(readError){
      setSaveMessage('Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø°Ø®ÛŒØ±Ù‡ Ø´Ø¯Ø› ØªØ£ÛŒÛŒØ¯ Ù…Ø¬Ø¯Ø¯ ØªØ§Ø±ÛŒØ® Ù‡Ù…Ú©Ø§Ø±ÛŒ Ø¨Ù‡ Ø¯Ù„ÛŒÙ„ Ø®Ø·Ø§ÛŒ Ø§Ø±ØªØ¨Ø§Ø· Ù…Ù…Ú©Ù† Ù†Ø¨ÙˆØ¯.');
      alert('Ø°Ø®ÛŒØ±Ù‡ Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯ØŒ Ø§Ù…Ø§ Ø¨Ø§Ø²Ø®ÙˆØ§Ù†ÛŒ Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø§Ø² Ø³Ø±ÙˆØ± Ø§Ù†Ø¬Ø§Ù… Ù†Ø´Ø¯. Ø¨Ø±Ø§ÛŒ Ø¨Ø±Ø±Ø³ÛŒ ØµØ­Øª ØªØ§Ø±ÛŒØ® Ù‡Ù…Ú©Ø§Ø±ÛŒ Ø¯ÙˆØ¨Ø§Ø±Ù‡ ØªÙ„Ø§Ø´ Ú©Ù†ÛŒØ¯.');
      return;
    }
    const normalizeDate=v=>String(v||'').trim().replaceAll('/','-');
    if(normalizeDate(persisted.seniority_start)!==normalizeDate(u.seniority_start)||normalizeDate(persisted.employment_start_date)!==normalizeDate(u.employment_start_date)||normalizeDate(persisted.employment_end_date)!==normalizeDate(u.employment_end_date)){
      const actualStart=persisted.employment_start_date||'',actualEnd=persisted.employment_end_date||'';
      editBaselineRef.current={...u,employment_start_date:actualStart,employment_end_date:actualEnd};
      setEdit(current=>current&&Number(current.id)===Number(u.id)?{...current,employment_start_date:actualStart,employment_end_date:actualEnd}:current);
      setSaveMessage('Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø°Ø®ÛŒØ±Ù‡ Ø´Ø¯ØŒ Ø§Ù…Ø§ ØªØ§Ø±ÛŒØ® Ù‡Ù…Ú©Ø§Ø±ÛŒ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡ Ø¨Ø§ Ù…Ù‚Ø¯Ø§Ø± Ø¯Ø±Ø®ÙˆØ§Ø³ØªÛŒ Ù…ØºØ§ÛŒØ±Øª Ø¯Ø§Ø±Ø¯.');
      alert('ØªØ§Ø±ÛŒØ® Ù‡Ù…Ú©Ø§Ø±ÛŒ Ø°Ø®ÛŒØ±Ù‡â€ŒØ´Ø¯Ù‡ Ø¯Ø± Ø³Ø±ÙˆØ± Ù…ØªÙØ§ÙˆØª Ø§Ø³ØªØ› Ù…Ù‚Ø¯Ø§Ø± ÙˆØ§Ù‚Ø¹ÛŒ Ù†Ù…Ø§ÛŒØ´ Ø¯Ø§Ø¯Ù‡ Ø´Ø¯.');
      return;
    }
    setCustomDirty(false);
    setSaveMessage("Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ú©Ø§Ø±Ø¨Ø± Ø¨Ø§ Ù…ÙˆÙÙ‚ÛŒØª Ø°Ø®ÛŒØ±Ù‡ Ø´Ø¯.");
    setPw("");
    if(closeAfter){editBaselineRef.current=null;setEdit(null);}
    else setEdit(current=>current&&Number(current.id)===Number(u.id)?{...current,...u}:current);
    await reload();
  }catch(error){setSaveMessage("");alert('Ø°Ø®ÛŒØ±Ù‡Ù” Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ú©Ø§Ø±Ø¨Ø± Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯: '+(error.message||error));}
  finally{setSavingUser(false);} };
  const add=async u=>{ const r=await db.createUser(u); setAdding(false); reload(); if(r&&r.sms_sent) alert("Ú©Ø§Ø±Ø¨Ø± Ø³Ø§Ø®ØªÙ‡ Ø´Ø¯ Ùˆ Ù†Ø§Ù… Ú©Ø§Ø±Ø¨Ø±ÛŒ/Ø±Ù…Ø² Ø¹Ø¨ÙˆØ± Ø¨Ø±Ø§ÛŒ Ø§Ùˆ Ù¾ÛŒØ§Ù…Ú© Ø´Ø¯."); };
  const auditAllUsers=async()=>{
    if(identityAuditBusy)return;
    setIdentityAuditBusy(true);setIdentityAuditQ("");
    let offset=0,steps=0,total=0,issues=[],counts={};
    setIdentityAudit({issues:[],counts:{},total:0,scanned:0,done:false});
    try{
      for(;;){
        const page=await GET('/admin/company-work/identity-audit?offset='+offset+'&limit=150');
        const scanned=Number(page.scanned)||0;
        total=Number(page.total)||0;
        issues=issues.concat(Array.isArray(page.issues)?page.issues:[]);
        for(const [key,value] of Object.entries(page.counts||{}))counts[key]=(counts[key]||0)+Number(value||0);
        offset+=scanned;
        setIdentityAudit({issues,counts,total,scanned:offset,done:!!page.done});
        if(page.done||page.next_offset===null)break;
        if(scanned===0||++steps>10000)throw Error('Ø§Ø¯Ø§Ù…Ù‡ Ù…Ù…ÛŒØ²ÛŒ Ø§Ù…Ú©Ø§Ù†â€ŒÙ¾Ø°ÛŒØ± Ù†ÛŒØ³ØªØ› Ø¹Ù…Ù„ÛŒØ§Øª Ù…ØªÙˆÙ‚Ù Ø´Ø¯.');
        offset=Number(page.next_offset);
      }
    }catch(error){alert('Ù…Ù…ÛŒØ²ÛŒ Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ú©Ø§Ø±Ø¨Ø±Ø§Ù† Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯: '+(error.message||error));}
    finally{setIdentityAuditBusy(false);}
  };
  const exportIdentityAudit=async()=>{
    try{
      const response=await fetch(API_BASE+'/admin/company-work/identity-audit/export',{headers:tok()});
      if(!response.ok)throw Error('Ø¯Ø³ØªØ±Ø³ÛŒ Ø¨Ù‡ Ú¯Ø²Ø§Ø±Ø´ Ù…Ù…ÛŒØ²ÛŒ Ø§Ù…Ú©Ø§Ù†â€ŒÙ¾Ø°ÛŒØ± Ù†ÛŒØ³Øª');
      const blob=await response.blob(),url=URL.createObjectURL(blob);
      const a=document.createElement('a');a.href=url;a.download='Ù…Ù…ÛŒØ²ÛŒ-Ø§Ø·Ù„Ø§Ø¹Ø§Øª-Ù‡ÙˆÛŒØªÛŒ-Ø¨Ø§Ù†Ú©ÛŒ.xlsx';a.click();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
    }catch(e){alert(e.message||'Ø¯Ø§Ù†Ù„ÙˆØ¯ Ú¯Ø²Ø§Ø±Ø´ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯');}
  };

  const revoke=async(id,type)=>{ if(confirm("Ø´Ù†Ø§Ø³Ù‡Ù” Ø¯Ø³ØªÚ¯Ø§Ù‡ ("+(type==='android'?'Ø§Ù†Ø¯Ø±ÙˆÛŒØ¯':'ÙˆØ¨')+") Ø­Ø°Ù Ø´ÙˆØ¯ØŸ")){ await db.revokeDevice(id,type); reload(); } };
  const delUser=async u=>{ if(confirm('Ø­Ø°Ù Ú©Ø§Ù…Ù„ Ú©Ø§Ø±Ø¨Ø± Â«'+u.first_name+' '+u.last_name+'Â»ØŸ Ø¨Ø±Ú¯Ø´Øªâ€ŒÙ†Ø§Ù¾Ø°ÛŒØ± Ø§Ø³Øª.')){try{await db.deleteUser(u.id);await reload();}catch(error){alert('Ø­Ø°Ù Ú©Ø§Ø±Ø¨Ø± Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯: '+(error.message||error));}} };
  const pickPhoto=async(u,file)=>{ if(!file)return; const data=await compressImage(file,512,0.6); await db.adminSetPhoto(u.id,data); setEdit(e=>e?{...e,photo:data}:e); reload(); };
  const pickSignature=async(u,file)=>{ if(!file)return; const data=await compressImage(file,500,0.7); await db.adminSetSignature(u.id,data); setEdit(e=>e?{...e,signature_data:data}:e); reload(); };
  const clearSignature=async(u)=>{ if(!confirm("Ø§Ù…Ø¶Ø§ÛŒ Ø§ÛŒÙ† Ú©Ø§Ø±Ø¨Ø± Ø­Ø°Ù Ø´ÙˆØ¯ØŸ"))return; await db.adminSetSignature(u.id,""); setEdit(e=>e?{...e,signature_data:null}:e); reload(); };
  if(usersTab!=="users") return(<div className="panel">
    <h3>Ù…Ø¯ÛŒØ±ÛŒØª Ú©Ø§Ø±Ø¨Ø±Ø§Ù†</h3>
    <div className="row" style={{gap:8,marginBottom:14,flexWrap:"wrap"}}>
      <button className={"btn "+(usersTab==="users"?"p":"g")} onClick={()=>setUsersTab("users")}>Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ú©Ø§Ø±Ø¨Ø±Ø§Ù†</button>
      <button className={"btn "+(usersTab==="vehicles"?"p":"g")} onClick={()=>setUsersTab("vehicles")}>Ø®ÙˆØ¯Ø±Ùˆ Ùˆ Ù…ÙˆØªÙˆØ±Ø³ÛŒÚ©Ù„Øª</button>
      <button className={"btn "+(usersTab==="checklist"?"p":"g")} onClick={()=>setUsersTab("checklist")}>Ú†Ú©â€ŒÙ„ÛŒØ³Øª Ø®ÙˆØ¯Ø±Ùˆ Ùˆ Ù…ÙˆØªÙˆØ±Ø³ÛŒÚ©Ù„Øª</button>
    </div>
    {usersTab==="vehicles"?<PersonnelVehicleAssets/>:<PersonnelVehicleChecklistV2/>}
  </div>);
  return(<div className="panel admin-workspace-page admin-list-page users-management-page"><div className="users-hero"><div className="users-hero-copy"><span className="users-eyebrow">Ù…Ø¯ÛŒØ±ÛŒØª Ù…Ù†Ø§Ø¨Ø¹ Ø§Ù†Ø³Ø§Ù†ÛŒ / Ø¯Ø³ØªØ±Ø³ÛŒâ€ŒÙ‡Ø§</span><h3>Ù…Ø¯ÛŒØ±ÛŒØª Ú©Ø§Ø±Ø¨Ø±Ø§Ù†</h3><p>Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ù¾Ø±Ø³Ù†Ù„ØŒ Ø³Ø·Ø­ Ø¯Ø³ØªØ±Ø³ÛŒ Ùˆ Ø¯Ø³ØªÚ¯Ø§Ù‡â€ŒÙ‡Ø§ÛŒ Ù…ØªØµÙ„ Ø±Ø§ Ø§Ø² ÛŒÚ© Ù†Ù…Ø§ÛŒ ÛŒÚ©Ù¾Ø§Ø±Ú†Ù‡ Ù…Ø¯ÛŒØ±ÛŒØª Ú©Ù†ÛŒØ¯.</p></div><div className="users-hero-actions"><button className="btn p" onClick={()=>setAdding(true)}>+ Ø§ÙØ²ÙˆØ¯Ù† Ú©Ø§Ø±Ø¨Ø±</button><button className="btn g" disabled={exportingUsers} onClick={async()=>{setExportingUsers(true);try{const res=await fetch(db.usersExportUrl(),{headers:tok()});if(!res.ok)throw new Error("Ø¯Ø±ÛŒØ§ÙØª ÙØ§ÛŒÙ„ Ø§Ø² Ø³Ø±ÙˆØ± Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯");const blob=await res.blob();const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="Ø§Ø·Ù„Ø§Ø¹Ø§Øª_Ú©Ø§Ù…Ù„_Ú©Ø§Ø±Ø¨Ø±Ø§Ù†.xlsx";a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);}catch(e){alert(e.message||"Ø®Ø·Ø§ Ø¯Ø± Ø¯Ø±ÛŒØ§ÙØª Ø®Ø±ÙˆØ¬ÛŒ Ú©Ø§Ø±Ø¨Ø±Ø§Ù†");}finally{setExportingUsers(false);}}}>{exportingUsers?"Ø¯Ø± Ø­Ø§Ù„ Ø¢Ù…Ø§Ø¯Ù‡â€ŒØ³Ø§Ø²ÛŒ Ø®Ø±ÙˆØ¬ÛŒâ€¦":"â¤“ Ø®Ø±ÙˆØ¬ÛŒ Ú©Ø§Ù…Ù„ Ú©Ø§Ø±Ø¨Ø±Ø§Ù† (Excel)"}</button></div></div>
    <div className="users-overview" aria-label="Ø®Ù„Ø§ØµÙ‡ Ù†ØªØ§ÛŒØ¬ ÙØ¹Ù„ÛŒ"><div className="users-overview-card"><span>Ú©Ø§Ø±Ø¨Ø±Ø§Ù† Ø¯Ø± Ù†ØªØ§ÛŒØ¬ ÙØ¹Ù„ÛŒ</span><strong>{fa(users.length)}</strong><small>Ù…Ø·Ø§Ø¨Ù‚ Ø¢Ø®Ø±ÛŒÙ† ÙÛŒÙ„ØªØ± Ø§Ø¹Ù…Ø§Ù„â€ŒØ´Ø¯Ù‡</small></div><div className="users-overview-card"><span>Ú©Ø§Ø±Ø¨Ø±Ø§Ù† ÙØ¹Ø§Ù„</span><strong>{fa(users.filter(u=>u.is_active).length)}</strong><small>Ø¯Ø± Ù†ØªØ§ÛŒØ¬ ÙØ¹Ù„ÛŒ</small></div><div className="users-overview-card"><span>Ú©Ø§Ø±Ø¨Ø±Ø§Ù† ØºÛŒØ±ÙØ¹Ø§Ù„</span><strong>{fa(users.filter(u=>!u.is_active).length)}</strong><small>Ø¯Ø± Ù†ØªØ§ÛŒØ¬ ÙØ¹Ù„ÛŒ</small></div></div>
    <div className="row page-switcher" style={{gap:8,marginBottom:14,flexWrap:"wrap"}}>
      <button className="btn p">Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ú©Ø§Ø±Ø¨Ø±Ø§Ù†</button>
      <button className="btn g" onClick={()=>setUsersTab("vehicles")}>Ø®ÙˆØ¯Ø±Ùˆ Ùˆ Ù…ÙˆØªÙˆØ±Ø³ÛŒÚ©Ù„Øª</button>
      <button className="btn g" onClick={()=>setUsersTab("checklist")}>Ú†Ú©â€ŒÙ„ÛŒØ³Øª Ø®ÙˆØ¯Ø±Ùˆ Ùˆ Ù…ÙˆØªÙˆØ±Ø³ÛŒÚ©Ù„Øª</button>
    </div>
    <form className="users-filter-panel" onSubmit={e=>{e.preventDefault();reload();}}><div className="users-filter-heading"><div><strong>Ø¬Ø³Øªâ€ŒÙˆØ¬Ùˆ Ùˆ Ù¾Ø§Ù„Ø§ÛŒØ´</strong><span>Ø¨Ø±Ø§ÛŒ ÛŒØ§ÙØªÙ† Ø³Ø±ÛŒØ¹â€ŒØªØ± Ù†ÛŒØ±ÙˆÙ‡Ø§ØŒ ÙÛŒÙ„ØªØ±Ù‡Ø§ÛŒ Ù…ÙˆØ±Ø¯Ù†Ø¸Ø± Ø±Ø§ ØªÙ†Ø¸ÛŒÙ… Ú©Ù†ÛŒØ¯.</span></div><span className="users-filter-count" aria-live="polite">{usersLoading?"Ø¯Ø± Ø­Ø§Ù„ Ø¯Ø±ÛŒØ§ÙØªâ€¦":fa(users.length)+" Ù†ØªÛŒØ¬Ù‡"}</span></div><div className="users-filter-grid">
      <label className="users-filter-field">Ù†Ø§Ù… ÛŒØ§ Ú©Ø¯ Ù…Ù„ÛŒ<input className="input" type="search" placeholder="Ø¬Ø³Øªâ€ŒÙˆØ¬ÙˆÛŒ Ù†Ø§Ù… ÛŒØ§ Ú©Ø¯ Ù…Ù„ÛŒâ€¦" value={f.q} onChange={e=>setF({...f,q:e.target.value})}/></label>
      <label className="users-filter-field">Ø³Ù…Øª<select className="input" value={f.role_id} onChange={e=>setF({...f,role_id:e.target.value})}><option value="">Ù‡Ù…Ù‡Ù” Ø³Ù…Øªâ€ŒÙ‡Ø§</option>{roles.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select></label>
      <label className="users-filter-field">Ù…Ù†Ø·Ù‚Ù‡<select className="input" value={f.zone_id} onChange={e=>setF({...f,zone_id:e.target.value})}><option value="">Ù‡Ù…Ù‡Ù” Ù…Ù†Ø§Ø·Ù‚</option>{zones.map(z=><option key={z.id} value={z.id}>{z.name}</option>)}</select></label>
      <label className="users-filter-field">ÙˆØ¶Ø¹ÛŒØª<select className="input" value={f.active} onChange={e=>setF({...f,active:e.target.value})}><option value="">Ù‡Ù…Ù‡Ù” ÙˆØ¶Ø¹ÛŒØªâ€ŒÙ‡Ø§</option><option value="1">ÙØ¹Ø§Ù„</option><option value="0">ØºÛŒØ±ÙØ¹Ø§Ù„</option></select></label>
      <button className="btn p users-filter-submit" type="submit" disabled={usersLoading}>{usersLoading?"Ø¯Ø± Ø­Ø§Ù„ Ø¬Ø³Øªâ€ŒÙˆØ¬Ùˆâ€¦":"Ø§Ø¹Ù…Ø§Ù„ ÙÛŒÙ„ØªØ±"}</button></div></form>
    {usersError&&<div className="workspace-inline-error users-load-error" role="alert"><span>Ø¯Ø±ÛŒØ§ÙØª ÙÙ‡Ø±Ø³Øª Ú©Ø§Ø±Ø¨Ø±Ø§Ù† Ø§Ù†Ø¬Ø§Ù… Ù†Ø´Ø¯: {usersError}</span><button type="button" className="btn g" onClick={()=>reload()}>ØªÙ„Ø§Ø´ Ø¯ÙˆØ¨Ø§Ø±Ù‡</button></div>}
    <div className="users-table-heading"><div><h4>ÙÙ‡Ø±Ø³Øª Ú©Ø§Ø±Ø¨Ø±Ø§Ù†</h4><span>Ù…Ø´Ø§Ù‡Ø¯Ù‡ Ùˆ Ù…Ø¯ÛŒØ±ÛŒØª Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ú©Ø§Ø±Ø¨Ø±Ø§Ù† Ø¯Ø± Ù†ØªØ§ÛŒØ¬ ÙØ¹Ù„ÛŒ</span></div><span className="users-table-count">{fa(users.length)} Ú©Ø§Ø±Ø¨Ø±</span></div>
    <ResponsiveTable><thead><tr><th></th><th>Ù†Ø§Ù…</th><th>Ú©Ø¯ Ù…Ù„ÛŒ</th><th>Ø³Ù…Øª</th><th>Ø¯Ø±Ø¬Ù‡</th><th>Ø§ÛŒÙ…ÛŒÙ„</th><th>ØªØ¹Ù‡Ø¯Ø§Øª</th><th>Ø¯Ø³ØªÚ¯Ø§Ù‡â€ŒÙ‡Ø§</th><th>ÙˆØ¶Ø¹ÛŒØª</th><th>Ø§Ù‚Ø¯Ø§Ù…Ø§Øª</th></tr></thead>
    <tbody>{pg.slice.map(u=><tr key={u.id}>
      <td>{u.photo?<img loading="lazy" decoding="async" className="users-avatar" src={u.photo} alt={"ØªØµÙˆÛŒØ± "+(u.first_name||"")+" "+(u.last_name||"")}/>:<span className="pf2 users-avatar-fallback">{(u.first_name||"ØŸ")[0]}</span>}</td>
      <td><strong className="users-person-name">{u.first_name} {u.last_name}</strong></td><td style={{direction:"ltr",textAlign:"right"}}>{u.username||"â€”"}</td>
      <td>{u.role_title||rt(u.role_id)}</td><td style={{whiteSpace:"nowrap",color:"#b7791f",fontWeight:800}}>{starsForUser(u)}</td><td style={{direction:"ltr",textAlign:"right",fontSize:12}}>{u.email||"â€”"}</td>
      <td style={{textAlign:"center"}}>{(u.commitments_count>0)?<button type="button" className="badge" style={{background:"#fde7c9",color:"#b45309",border:"1px solid #f3d39f",cursor:"pointer",fontFamily:"inherit",fontWeight:800}} onClick={async()=>{try{const rows=await db.userCommitments(u.id);setCommitmentsModal({user:u,rows:Array.isArray(rows)?rows:[]});}catch(e){alert(e.message||"Ø®Ø·Ø§ Ø¯Ø± Ø¯Ø±ÛŒØ§ÙØª ØªØ¹Ù‡Ø¯Ø§Øª");}}}>{fa(u.commitments_count)}</button>:<span style={{color:"var(--muted)"}}>Û°</span>}</td>
      <td><div className="users-device-tags">{u.android_bound&&<span title="Ø¯Ø³ØªÚ¯Ø§Ù‡ Ø§Ù†Ø¯Ø±ÙˆÛŒØ¯ Ù…ØªØµÙ„">ğŸ“± Ø§Ù†Ø¯Ø±ÙˆÛŒØ¯</span>}{u.web_bound&&<span title="Ù…Ø±ÙˆØ±Ú¯Ø± ÙˆØ¨ Ù…ØªØµÙ„">ğŸ–¥ ÙˆØ¨</span>}{!u.android_bound&&!u.web_bound&&<span className="users-device-empty">â€”</span>}</div></td>
      <td><span className={"badge "+(u.is_active?"b-ok":"b-no")}>{u.is_active?"ÙØ¹Ø§Ù„":"ØºÛŒØ±ÙØ¹Ø§Ù„"}</span></td>
      <td><div className="row users-row-actions" style={{gap:6,flexWrap:"wrap"}}>
        <button className="btn g" onClick={()=>{setEditTab("profile");const newDraft={...u,seniority_loading:true,allow_android:u.allow_android==1,allow_web:u.allow_web==1,security_exempt:u.security_exempt==1,presence_required:u.presence_required==1,can_send_sms:u.can_send_sms==1,can_be_substitute:u.can_be_substitute==1,can_welfare:u.can_welfare==1,can_cultural:u.can_cultural==1,can_manage_temp_drivers:u.can_manage_temp_drivers==1,birth_iso:u.birth_date?isoFromJ(...String(u.birth_date).replace(/[\/.]/g,"-").split("-").map(Number)):""};editBaselineRef.current=newDraft;setCustomDirty(false);setSaveMessage("");setEdit(newDraft);setPw("");GET('/admin/users/'+u.id+'/employment-period').then(period=>{if(editBaselineRef.current&&Number(editBaselineRef.current.id)===Number(u.id))editBaselineRef.current={...editBaselineRef.current,employment_start_date:period.employment_start_date||'',employment_end_date:period.employment_end_date||''};setEdit(current=>current&&Number(current.id)===Number(u.id)?{...current,employment_start_date:period.employment_start_date||'',employment_end_date:period.employment_end_date||''}:current)}).catch(error=>{alert('Ø¯Ø±ÛŒØ§ÙØª ØªØ§Ø±ÛŒØ® Ù‡Ù…Ú©Ø§Ø±ÛŒ Ø§Ø² Ø³Ø±ÙˆØ± Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯: '+(error.message||error));});GET('/admin/seniority').then(result=>{const record=(result.rows||[]).find(row=>Number(row.id)===Number(u.id));setEdit(current=>current&&Number(current.id)===Number(u.id)?{...current,seniority_loading:false,seniority_days:record?.initialized?record.seniority_days:null}:current)}).catch(()=>setEdit(current=>current&&Number(current.id)===Number(u.id)?{...current,seniority_loading:false,seniority_days:null}:current));}}>ÙˆÛŒØ±Ø§ÛŒØ´</button>
        <button className="btn g" onClick={()=>setLineModal(u)}>Ø®Ø·ÙˆØ·</button>
        <button className="btn g users-danger-action" onClick={()=>delUser(u)}>Ø­Ø°Ù</button></div></td></tr>)}</tbody></ResponsiveTable>
    {!users.length&&!usersLoading&&!usersError&&<div className="users-empty-state" role="status"><strong>Ú©Ø§Ø±Ø¨Ø±ÛŒ Ø¨Ø§ Ø§ÛŒÙ† ÙÛŒÙ„ØªØ±Ù‡Ø§ Ù¾ÛŒØ¯Ø§ Ù†Ø´Ø¯</strong><span>Ø¹Ø¨Ø§Ø±Øª Ø¬Ø³Øªâ€ŒÙˆØ¬Ùˆ ÛŒØ§ ÙˆØ¶Ø¹ÛŒØª Ùˆ Ø³Ù…Øª Ø§Ù†ØªØ®Ø§Ø¨ÛŒ Ø±Ø§ ØªØºÛŒÛŒØ± Ø¯Ù‡ÛŒØ¯ Ùˆ Ø¯ÙˆØ¨Ø§Ø±Ù‡ ÙÛŒÙ„ØªØ± Ú©Ù†ÛŒØ¯.</span><button className="btn g" onClick={()=>{const cleared={q:"",role_id:"",zone_id:"",active:""};setF(cleared);reload(cleared);}}>Ù¾Ø§Ú©â€ŒÚ©Ø±Ø¯Ù† ÙÛŒÙ„ØªØ±Ù‡Ø§</button></div>}
    {pg.Pager()}
    {commitmentsModal&&<Modal title={"ØªØ¹Ù‡Ø¯Ø§Øª "+(commitmentsModal.user.first_name||"")+" "+(commitmentsModal.user.last_name||"")} onClose={()=>setCommitmentsModal(null)}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,marginBottom:12}}>
        <div style={{fontSize:12,color:"var(--muted)"}}>ØªØ¹Ø¯Ø§Ø¯ ØªØ¹Ù‡Ø¯Ø§Øª: <b style={{color:"#b45309"}}>{fa(commitmentsModal.rows.length)}</b></div>
        <span className="badge" style={{background:"#fde7c9",color:"#b45309"}}>ØªØ¹Ù‡Ø¯Ø§Øª Ø§Ù†Ø¶Ø¨Ø§Ø·ÛŒ</span>
      </div>
      {commitmentsModal.rows.length?<div style={{display:"grid",gap:10,maxHeight:"65vh",overflowY:"auto"}}>
        {commitmentsModal.rows.map((c,i)=><div key={c.id||i} style={{border:"1px solid var(--line)",borderRadius:12,padding:12,background:"var(--card,#fff)"}}>
          <div style={{display:"flex",justifyContent:"space-between",gap:10,alignItems:"flex-start"}}>
            <b>{c.title||"ØªØ¹Ù‡Ø¯ Ø¨Ø¯ÙˆÙ† Ø¹Ù†ÙˆØ§Ù†"}</b>
            <span style={{fontSize:11,color:"var(--muted)",whiteSpace:"nowrap"}}>{c.commit_jdate||"â€”"}</span>
          </div>
          {c.reason_title&&<div style={{fontSize:11,color:"var(--muted)",marginTop:5}}>Ø¯Ù„ÛŒÙ„: {c.reason_title}</div>}
          {c.description&&<div style={{fontSize:12,lineHeight:1.8,marginTop:8,whiteSpace:"pre-wrap"}}>{c.description}</div>}
          <div className="row" style={{gap:8,marginTop:9,flexWrap:"wrap"}}>
            {c.created_by_name&&<span style={{fontSize:10,color:"var(--muted)"}}>Ø«Ø¨Øªâ€ŒÚ©Ù†Ù†Ø¯Ù‡: {c.created_by_name}</span>}
            {c.has_attachment?<button type="button" className="btn g" onClick={async()=>{try{const a=await GET('/admin/user-commitments/'+c.id+'/attachment');if(a&&a.attachment_data){const w=window.open();if(w)w.document.write('<iframe src="'+a.attachment_data.replace(/"/g,'&quot;')+'" style="border:0;width:100vw;height:100vh"></iframe>');}}catch(e){alert(e.message||"Ø®Ø·Ø§ Ø¯Ø± Ø¯Ø±ÛŒØ§ÙØª Ù¾ÛŒÙˆØ³Øª");}}}>Ù…Ø´Ø§Ù‡Ø¯Ù‡ Ù¾ÛŒÙˆØ³Øª</button>:null}
          </div>
        </div>)}
      </div>:<p className="muted" style={{textAlign:"center",padding:12}}>Ø¨Ø±Ø§ÛŒ Ø§ÛŒÙ† Ù†ÛŒØ±Ùˆ ØªØ¹Ù‡Ø¯ÛŒ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</p>}
      <button className="btn g" style={{marginTop:14,width:"100%"}} onClick={()=>setCommitmentsModal(null)}>Ø¨Ø³ØªÙ†</button>
    </Modal>}
    {edit&&<Modal title="ÙˆÛŒØ±Ø§ÛŒØ´ Ú©Ø§Ø±Ø¨Ø±" className="users-edit-dialog" style={{width:"min(1100px,calc(100vw - 24px))"}} onClose={closeUserEditor}>
      <div className="users-edit-summary">
        {edit.photo?<img src={edit.photo} alt="ØªØµÙˆÛŒØ± Ù¾Ø±Ø³Ù†Ù„ÛŒ" className="users-edit-avatar"/>:<span className="users-edit-avatar users-edit-avatar-fallback">{(edit.first_name||"ØŸ")[0]}</span>}
        <div className="users-edit-summary-name">
          <strong>{edit.first_name||""} {edit.last_name||""}</strong>
          <small>{edit.username||"â€”"} Â· {edit.personnel_code||"Ú©Ø¯ Ù¾Ø±Ø³Ù†Ù„ÛŒ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡"} Â· {edit.role_title||rt(edit.role_id)||"Ø³Ù…Øª Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡"}</small>
        </div>
        <span className={"badge "+(edit.is_active?"b-ok":"b-no")}>{edit.is_active?"Ø­Ø³Ø§Ø¨ ÙØ¹Ø§Ù„":"Ø­Ø³Ø§Ø¨ ØºÛŒØ±ÙØ¹Ø§Ù„"}</span>
      </div>
      <div className="users-edit-navigation" aria-label="Ø¯Ø³ØªÙ‡â€ŒØ¨Ù†Ø¯ÛŒ Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ú©Ø§Ø±Ø¨Ø±">
        <div className="users-edit-groups" role="group" aria-label="Ú¯Ø±ÙˆÙ‡â€ŒÙ‡Ø§ÛŒ Ø§Ø·Ù„Ø§Ø¹Ø§Øª">
          {[
            {key:"personal",label:"Ù…Ø´Ø®ØµØ§Øª ÙØ±Ø¯ÛŒ",first:"identity",tabs:["profile","identity","contact","family"]},
            {key:"work",label:"Ø³Ø§Ø²Ù…Ø§Ù†ÛŒ Ùˆ Ù‡Ù…Ú©Ø§Ø±ÛŒ",first:"organization",tabs:["organization","employment"]},
            {key:"finance",label:"Ù…Ø§Ù„ÛŒ Ùˆ Ø­Ù‚ÙˆÙ‚",first:"financial",tabs:["financial"]},
            {key:"extra",label:"Ø§Ø·Ù„Ø§Ø¹Ø§Øª ØªÚ©Ù…ÛŒÙ„ÛŒ",first:"custom",tabs:["custom"]},
            {key:"security",label:"Ø­Ø³Ø§Ø¨ Ùˆ Ø¯Ø³ØªØ±Ø³ÛŒ",first:"access",tabs:["access"]}
          ].map(group=><button key={group.key} type="button" className={"btn "+(group.tabs.includes(editTab)?"p":"g")}
            aria-pressed={group.tabs.includes(editTab)} onClick={()=>setEditTab(group.first)}>{group.label}</button>)}
        </div>
        <label className="users-edit-subnav">Ø²ÛŒØ±â€ŒØ¨Ø®Ø´
          <select className="input" aria-label="Ø§Ù†ØªØ®Ø§Ø¨ Ø²ÛŒØ±â€ŒØ¨Ø®Ø´ Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ú©Ø§Ø±Ø¨Ø±" value={editTab} onChange={e=>setEditTab(e.target.value)}>
            {( ["profile","identity","contact","family"].includes(editTab)
              ?[["profile","Ù…Ø´Ø®ØµØ§Øª Ø§ØµÙ„ÛŒ Ùˆ ØªØµÙˆÛŒØ±"],["identity","Ù‡ÙˆÛŒØªÛŒ"],["contact","ØªÙ…Ø§Ø³ Ùˆ Ù†Ø´Ø§Ù†ÛŒ"],["family","Ø®Ø§Ù†ÙˆØ§Ø¯Ú¯ÛŒ"]]
              :["organization","employment"].includes(editTab)
              ?[["organization","Ø³Ù…Øª Ùˆ Ù…Ø­Ù„ Ø®Ø¯Ù…Øª"],["employment","Ù‡Ù…Ú©Ø§Ø±ÛŒ Ùˆ Ø³Ù†ÙˆØ§Øª"]]
              :editTab==="financial"?[["financial","Ø­Ù‚ÙˆÙ‚ Ùˆ Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ù…Ø§Ù„ÛŒ"]]
              :editTab==="custom"?[["custom","Ø§Ø·Ù„Ø§Ø¹Ø§Øª ØªÚ©Ù…ÛŒÙ„ÛŒ Ùˆ Ø³ÙØ§Ø±Ø´ÛŒ"]]
              :[["access","ØªÙ†Ø¸ÛŒÙ…Ø§Øª Ø­Ø³Ø§Ø¨ Ùˆ Ø¯Ø³ØªØ±Ø³ÛŒ"]]
            ).map(([key,title])=><option key={key} value={key}>{title}</option>)}
          </select>
        </label>
      </div>
      <div className="users-edit-body">
      {<div>

      <div style={{display:editTab==="profile"?"block":"none"}}>
        <div className="row" style={{marginBottom:14}}><label className="btn g" style={{cursor:"pointer"}}>ØªØºÛŒÛŒØ± ØªØµÙˆÛŒØ± Ú©Ø§Ø±Ø¨Ø±<input type="file" accept="image/*" hidden onChange={e=>pickPhoto(edit,e.target.files[0])}/></label></div>
        <div className="row" style={{gap:10,flexWrap:"wrap"}}>
          <div style={{flex:1,minWidth:180}}><label>Ù†Ø§Ù…</label><input className="input" value={edit.first_name||""} onChange={e=>setEdit({...edit,first_name:e.target.value})}/></div>
          <div style={{flex:1,minWidth:180}}><label>Ù†Ø§Ù… Ø®Ø§Ù†ÙˆØ§Ø¯Ú¯ÛŒ</label><input className="input" value={edit.last_name||""} onChange={e=>setEdit({...edit,last_name:e.target.value})}/></div>
        </div>
        <div style={{marginTop:14,paddingTop:12,borderTop:"1px solid var(--line)"}}>
          <label className="label">Ø§Ù…Ø¶Ø§ÛŒ Ù¾Ø±Ø³Ù†Ù„ÛŒ</label>
          <div className="row" style={{gap:10,alignItems:"center",flexWrap:"wrap",marginTop:6}}>
            {edit.signature_data?<img src={edit.signature_data} alt="Ø§Ù…Ø¶Ø§ÛŒ Ù¾Ø±Ø³Ù†Ù„ÛŒ" style={{width:120,height:60,borderRadius:8,objectFit:"contain",background:"#fff",border:"1px solid var(--line)"}}/>:<span className="muted">Ø§Ù…Ø¶Ø§ÛŒÛŒ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</span>}
            <label className="btn g" style={{cursor:"pointer"}}>{edit.signature_data?"ØªØºÛŒÛŒØ± Ø§Ù…Ø¶Ø§":"Ø§ÙØ²ÙˆØ¯Ù† Ø§Ù…Ø¶Ø§"}<input type="file" accept="image/*" hidden onChange={e=>pickSignature(edit,e.target.files[0])}/></label>
            {edit.signature_data&&<button type="button" className="btn g" style={{color:"var(--danger)"}} onClick={()=>clearSignature(edit)}>Ø­Ø°Ù Ø§Ù…Ø¶Ø§</button>}
          </div>
          <p className="muted" style={{fontSize:11.5}}>Ø§Ù…Ø¶Ø§ÛŒ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡ Ø¯Ø± Ú¯Ø²Ø§Ø±Ø´â€ŒÙ‡Ø§ Ùˆ Ú†Ø§Ù¾â€ŒÙ‡Ø§ÛŒ Ù…Ø±ØªØ¨Ø· Ø¨Ø§ Ú©Ø§Ø±Ø¨Ø± Ø§Ø³ØªÙØ§Ø¯Ù‡ Ù…ÛŒâ€ŒØ´ÙˆØ¯.</p>
        </div>
      </div>
      <div style={{display:editTab==="identity"?"block":"none"}}>
        <div className="row" style={{gap:12,flexWrap:"wrap"}}>
          <div style={{flex:1,minWidth:180}}><label>Ú©Ø¯ Ù…Ù„ÛŒ</label><input className="input" dir="ltr" maxLength="32" value={faPlain(edit.national_code||"")} onChange={e=>setEdit({...edit,national_code:onlyDigits(e.target.value)})}/>{edit.national_code&&<small role="status" style={{color:offlineNationalIdWeb(edit.national_code).valid?"var(--ok,#087f5b)":"var(--danger,#bd2929)"}}>{offlineNationalIdWeb(edit.national_code).message}</small>}</div>
          <div style={{flex:1,minWidth:180}}><label>Ú©Ø¯ Ù¾Ø±Ø³Ù†Ù„ÛŒ</label><input className="input" dir="ltr" value={faPlain(edit.personnel_code||"")} onChange={e=>setEdit({...edit,personnel_code:onlyDigits(e.target.value)})}/></div>
          <div style={{flex:1,minWidth:180}}><label>ØªØ§Ø±ÛŒØ® ØªÙˆÙ„Ø¯</label><JDate yearFrom={1320} yearTo={todayJ()[0]} value={edit.birth_iso||(edit.birth_date?isoFromJ(...String(edit.birth_date).replace(/[\/.]/g,"-").split("-").map(Number)):"")} onChange={v=>{let bd="";if(v){const [y,m,d]=v.split("-").map(Number);const [jy,jm,jd]=gregToJalali(y,m,d);bd=jy+"-"+String(jm).padStart(2,"0")+"-"+String(jd).padStart(2,"0");}setEdit({...edit,birth_iso:v,birth_date:bd});}}/>{edit.birth_date&&<span className="muted" style={{fontSize:11}}>{faPlain(String(edit.birth_date).replace(/-/g,"/"))}</span>}</div>
        </div>
      </div>
      <div style={{display:editTab==="contact"?"block":"none"}}>
        <div className="row" style={{gap:12,flexWrap:"wrap"}}>
          <div style={{flex:1,minWidth:190}}><label>ØªÙ„ÙÙ† Ù‡Ù…Ø±Ø§Ù‡</label><input className="input" dir="ltr" inputMode="tel" value={faPlain(edit.phone||"")} onChange={e=>setEdit({...edit,phone:e.target.value.replace(/[Û°-Û¹]/g,d=>String("Û°Û±Û²Û³Û´ÛµÛ¶Û·Û¸Û¹".indexOf(d))).replace(/[Ù -Ù©]/g,d=>String("Ù Ù¡Ù¢Ù£Ù¤Ù¥Ù¦Ù§Ù¨Ù©".indexOf(d)))})}/></div>
          <div style={{flex:1,minWidth:190}}><label>Ø§ÛŒÙ…ÛŒÙ„</label><input className="input" dir="ltr" value={edit.email||""} onChange={e=>setEdit({...edit,email:e.target.value})}/></div>
        </div>
        <label>Ø¢Ø¯Ø±Ø³ Ù…Ø­Ù„ Ø³Ú©ÙˆÙ†Øª</label><textarea className="input" rows="3" value={edit.address||""} onChange={e=>setEdit({...edit,address:e.target.value})}/>
      </div>
      <div style={{display:editTab==="organization"?"block":"none"}}>
        <div className="row" style={{gap:12,flexWrap:"wrap"}}>
          <div style={{flex:1,minWidth:180}}><label>Ø³Ù…Øª</label><select className="input" value={edit.role_id||""} onChange={e=>setEdit({...edit,role_id:+e.target.value})}>{roles.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select></div>
          <div style={{flex:1,minWidth:180}}><label>Ù…Ù†Ø·Ù‚Ù‡</label><select className="input" value={edit.zone_id||""} onChange={e=>setEdit({...edit,zone_id:e.target.value?+e.target.value:null})}><option value="">Ø¨Ø¯ÙˆÙ† Ù…Ù†Ø·Ù‚Ù‡</option>{zones.map(z=><option key={z.id} value={z.id}>{z.name}</option>)}</select></div>
          <div style={{flex:1,minWidth:160}}><label>ØªØ¹Ø¯Ø§Ø¯ Ø³ØªØ§Ø±Ù‡ Ø¯Ø±Ø¬Ù‡</label><input className="input" type="text" inputMode="numeric" value={faPlain(edit.rank_stars??"")} placeholder="Ø®Ø§Ù„ÛŒ = Ù¾ÛŒØ´â€ŒÙØ±Ø¶ Ø³Ù…Øª" onChange={e=>{const digits=onlyDigits(e.target.value);setEdit({...edit,rank_stars:digits===""?null:Math.max(0,Math.min(5,Number(digits)))})}}/><small className="muted">Ù¾ÛŒØ´â€ŒÙØ±Ø¶: Ù†Ø§Ø¸Ø±/Ø§Ù¾Ø±Ø§ØªÙˆØ± Û±ØŒ Ø¨Ø§Ø²Ø±Ø³ Û²ØŒ Ø³Ø±Ø¨Ø§Ø²Ø±Ø³ Û´</small></div>
        </div>
        {(edit.device_model||edit.android_version)&&<p className="muted" style={{fontSize:12}}>Ø¯Ø³ØªÚ¯Ø§Ù‡: {edit.device_model||"â€”"} Â· {edit.android_version||""} Â· Ù†Ø³Ø®Ù‡ Ø¨Ø±Ù†Ø§Ù…Ù‡: {edit.app_version||"â€”"}</p>}
      </div>
      <div style={{display:editTab==="employment"?"block":"none"}}>
        <div className="row" style={{gap:12,flexWrap:"wrap"}}>
          <div style={{flex:1,minWidth:190}}><label>ØªØ§Ø±ÛŒØ® Ø´Ø±ÙˆØ¹ Ø¨Ù‡ Ú©Ø§Ø±</label><JDate jalali yearFrom={1350} yearTo={todayJ()[0]+2} value={edit.employment_start_date||""} onChange={v=>setEdit({...edit,employment_start_date:v})}/></div>
          <div style={{flex:1,minWidth:190}}><label>ØªØ§Ø±ÛŒØ® Ø´Ø±ÙˆØ¹ Ø³Ù†ÙˆØ§Øª</label><JDate jalali yearFrom={1350} yearTo={todayJ()[0]+2} value={edit.seniority_start||""} onChange={v=>setEdit({...edit,seniority_start:v})}/></div>
          <div style={{flex:1,minWidth:190}}><label>ØªØ§Ø±ÛŒØ® Ø§ØªÙ…Ø§Ù… Ù‡Ù…Ú©Ø§Ø±ÛŒ (Ø§Ø®ØªÛŒØ§Ø±ÛŒ)</label><JDate jalali yearFrom={1350} yearTo={todayJ()[0]+5} value={edit.employment_end_date||""} onChange={v=>setEdit({...edit,employment_end_date:v})}/><button type="button" className="btn g" onClick={()=>setEdit({...edit,employment_end_date:""})}>Ø­Ø°Ù ØªØ§Ø±ÛŒØ® Ø§ØªÙ…Ø§Ù…</button></div>
          <div style={{flex:1,minWidth:170}}><label>ØªØ¹Ø¯Ø§Ø¯ Ø±ÙˆØ² Ø³Ù†ÙˆØ§Øª</label><input className="input" type="text" readOnly aria-label="ØªØ¹Ø¯Ø§Ø¯ Ø±ÙˆØ² Ø³Ù†ÙˆØ§Øª (ÙÙ‚Ø· Ù†Ù…Ø§ÛŒØ´)" value={edit.seniority_loading?"Ø¯Ø± Ø­Ø§Ù„ Ø¯Ø±ÛŒØ§ÙØªâ€¦":edit.seniority_days==null?"Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡":fa(edit.seniority_days)} style={{background:"var(--surface,#f2f5f7)",cursor:"default",fontWeight:700}}/><small className="muted">Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø§Ø² Ù…Ø¯ÛŒØ±ÛŒØª Ø³Ù†ÙˆØ§Øª Ø¯Ø±ÛŒØ§ÙØª Ù…ÛŒâ€ŒØ´ÙˆØ¯.</small></div>
        </div>
        <LeaveBalance userId={edit.id}/>
      </div>
      <div style={{display:editTab==="family"?"block":"none"}}>
        <div className="row" style={{gap:12,flexWrap:"wrap"}}>
          <div style={{flex:1,minWidth:180}}><label>ÙˆØ¶Ø¹ÛŒØª ØªØ£Ù‡Ù„</label><select className="input" value={edit.marital_status||""} onChange={e=>setEdit({...edit,marital_status:e.target.value})}><option value="">â€”</option><option value="Ù…Ø¬Ø±Ø¯">Ù…Ø¬Ø±Ø¯</option><option value="Ù…ØªØ§Ù‡Ù„">Ù…ØªØ§Ù‡Ù„</option></select></div>
          <div style={{flex:1,minWidth:180}}><label>ØªØ¹Ø¯Ø§Ø¯ ÙØ±Ø²Ù†Ø¯</label><input className="input" type="text" inputMode="numeric" value={faPlain(edit.children_count??"")} onChange={e=>{const digits=onlyDigits(e.target.value);setEdit({...edit,children_count:digits===""?null:Number(digits)})}}/></div>
        </div>
      </div>
      <div style={{display:editTab==="financial"?"block":"none"}}>
        <PayrollEditor userId={edit.id} userName={`${edit.first_name||""} ${edit.last_name||""}`.trim()}/>
      </div>
      <div style={{display:editTab==="custom"?"block":"none"}}>
        <CustomFieldsFiller key={edit.id} userId={edit.id} profile={edit} saveRef={customSaveRef} onDirtyChange={setCustomDirty}/>
      </div>
      </div>}
      {editTab==="access"&&<>
      <label>ØªØºÛŒÛŒØ± Ø±Ù…Ø² Ø¹Ø¨ÙˆØ± (Ø®Ø§Ù„ÛŒ = Ø¨Ø¯ÙˆÙ† ØªØºÛŒÛŒØ±)</label><input className="input" type="password" autoComplete="new-password" value={pw} placeholder="Ø±Ù…Ø² Ø¬Ø¯ÛŒØ¯" onChange={e=>setPw(e.target.value)}/>
      <div className="row" style={{gap:16,marginTop:12,flexWrap:"wrap"}}>
        <label className="row" style={{gap:6}}><input type="checkbox" checked={edit.is_active} onChange={e=>setEdit({...edit,is_active:e.target.checked})}/>ÙØ¹Ø§Ù„</label>
        <label className="row" style={{gap:6}}><input type="checkbox" checked={edit.allow_android} onChange={e=>setEdit({...edit,allow_android:e.target.checked})}/>ÙˆØ±ÙˆØ¯ Ø¨Ø§ Ø§Ù†Ø¯Ø±ÙˆÛŒØ¯</label>
        <label className="row" style={{gap:6}}><input type="checkbox" checked={edit.allow_web} onChange={e=>setEdit({...edit,allow_web:e.target.checked})}/>ÙˆØ±ÙˆØ¯ Ø¨Ø§ ÙˆØ¨</label>
        <label className="row" style={{gap:6}}><input type="checkbox" checked={!!edit.can_send_sms} onChange={e=>setEdit({...edit,can_send_sms:e.target.checked})}/>Ø§Ø¬Ø§Ø²Ù‡Ù” Ø§Ø±Ø³Ø§Ù„ Ù¾ÛŒØ§Ù…Ú©</label>
        <label className="row" style={{gap:6}}><input type="checkbox" checked={!!edit.presence_required} onChange={e=>setEdit({...edit,presence_required:e.target.checked})}/>Ù…Ø´Ù…ÙˆÙ„ ØµØ­Øªâ€ŒØ³Ù†Ø¬ÛŒ Ø­Ø¶ÙˆØ±</label>
        <label className="row" style={{gap:6}}><input type="checkbox" checked={!!edit.can_be_substitute} onChange={e=>setEdit({...edit,can_be_substitute:e.target.checked})}/>Ù…ÛŒâ€ŒØªÙˆØ§Ù†Ø¯ Ù†ÛŒØ±ÙˆÛŒ Ø¬Ø§ÛŒÚ¯Ø²ÛŒÙ† Ù…Ø±Ø®ØµÛŒ Ø¨Ø§Ø´Ø¯</label>
        <label className="row" style={{gap:6}}><input type="checkbox" checked={!!edit.can_welfare} onChange={e=>setEdit({...edit,can_welfare:e.target.checked})}/>Ø¯Ø³ØªØ±Ø³ÛŒ Ø«Ø¨Øª Ø±ÙØ§Ù‡ÛŒØ§Øª</label>
        <label className="row" style={{gap:6}}><input type="checkbox" checked={!!edit.can_cultural} onChange={e=>setEdit({...edit,can_cultural:e.target.checked})}/>Ø¯Ø³ØªØ±Ø³ÛŒ Ø«Ø¨Øª ÙØ¹Ø§Ù„ÛŒØª ÙØ±Ù‡Ù†Ú¯ÛŒ</label>
        <label className="row" style={{gap:6}}><input type="checkbox" checked={!!edit.can_manage_temp_drivers} onChange={e=>setEdit({...edit,can_manage_temp_drivers:e.target.checked})}/>Ø§Ø¬Ø§Ø²Ù‡Ù” Ù…Ø¯ÛŒØ±ÛŒØª Ø±Ø§Ù†Ù†Ø¯Ú¯Ø§Ù† Ù…ÙˆÙ‚Øª Ø®Ø·ÙˆØ· ÙˆÛŒÚ˜Ù‡</label></div>
      <div style={{marginTop:12,padding:"10px 12px",background:"var(--warn-soft)",borderRadius:10,border:"1px solid #f0e2b8"}}>
        <label className="row" style={{gap:8,alignItems:"flex-start"}}><input type="checkbox" checked={!!edit.security_exempt} onChange={e=>setEdit({...edit,security_exempt:e.target.checked})}/>
          <span><b>Ù…Ø¹Ø§ÙÛŒØª Ø§Ù…Ù†ÛŒØªÛŒ Ø§ÛŒÙ† Ú©Ø§Ø±Ø¨Ø±</b><br/><small style={{color:"var(--muted)"}}>Ø¯Ø± ØµÙˆØ±Øª ÙØ¹Ø§Ù„â€ŒØ¨ÙˆØ¯Ù†ØŒ Ø§ÛŒÙ† Ú©Ø§Ø±Ø¨Ø± Ù…ÛŒâ€ŒØªÙˆØ§Ù†Ø¯ Ø¨Ø§ ÙˆØ¬ÙˆØ¯ Ø±ÙˆØ´Ù†â€ŒØ¨ÙˆØ¯Ù† Â«Ø­Ø§Ù„Øª ØªÙˆØ³Ø¹Ù‡â€ŒØ¯Ù‡Ù†Ø¯Ù‡Â»ØŒ Â«Ù…ÙˆÙ‚Ø¹ÛŒØª Ø¬Ø¹Ù„ÛŒÂ» Ùˆ Â«VPNÂ» ÙˆØ§Ø±Ø¯ Ùˆ Ø§Ø² Ø¨Ø±Ù†Ø§Ù…Ù‡ Ø§Ø³ØªÙØ§Ø¯Ù‡ Ú©Ù†Ø¯ (Ù…Ø­Ø¯ÙˆØ¯ÛŒØªâ€ŒÙ‡Ø§ÛŒ Ø§Ù…Ù†ÛŒØªÛŒ Ø¨Ø±Ø§ÛŒ Ø§Ùˆ Ø§Ø¹Ù…Ø§Ù„ Ù†Ù…ÛŒâ€ŒØ´ÙˆØ¯).</small></span></label></div>
      <div className="row" style={{gap:8,marginTop:12}}>
        <button className="btn g" onClick={()=>revoke(edit.id,'android')}>Ø­Ø°Ù Ø¯Ø³ØªÚ¯Ø§Ù‡ Ø§Ù†Ø¯Ø±ÙˆÛŒØ¯</button>
        <button className="btn g" onClick={()=>revoke(edit.id,'web')}>Ø­Ø°Ù Ù†Ø´Ø³Øª ÙˆØ¨</button></div>
      </>}
      </div>
      <div className="users-edit-footer">
        <span className="muted" role="status">{savingUser?"Ø¯Ø± Ø­Ø§Ù„ Ø°Ø®ÛŒØ±Ù‡ Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ú©Ø§Ø±Ø¨Ø±â€¦":editDirty?"ØªØºÛŒÛŒØ±Ø§Øª Ø°Ø®ÛŒØ±Ù‡â€ŒÙ†Ø´Ø¯Ù‡ ÙˆØ¬ÙˆØ¯ Ø¯Ø§Ø±Ø¯.":saveMessage||"Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø§ØµÙ„ÛŒ Ùˆ ØªÚ©Ù…ÛŒÙ„ÛŒ Ø¨Ù‡â€ŒØµÙˆØ±Øª ÛŒÚ©Ù¾Ø§Ø±Ú†Ù‡ Ø°Ø®ÛŒØ±Ù‡ Ù…ÛŒâ€ŒØ´ÙˆÙ†Ø¯."}</span>
        <button className="btn g" type="button" disabled={savingUser} onClick={closeUserEditor}>Ø§Ù†ØµØ±Ø§Ù</button>
        <button className="btn g" type="button" disabled={savingUser||!editDirty} onClick={()=>save(edit,false)}>Ø°Ø®ÛŒØ±Ù‡ ØªØºÛŒÛŒØ±Ø§Øª</button>
        <button className="btn p" type="button" disabled={savingUser} onClick={()=>save(edit)}>{savingUser?"Ø¯Ø± Ø­Ø§Ù„ Ø°Ø®ÛŒØ±Ù‡â€¦":"Ø°Ø®ÛŒØ±Ù‡ Ùˆ Ø¨Ø³ØªÙ†"}</button>
      </div></Modal>}
    {identityAudit&&<Modal title="Ù…Ù…ÛŒØ²ÛŒ Ø³Ø§Ø®ØªØ§Ø±ÛŒ Ú©Ø§Ø±Ø¨Ø±Ø§Ù† ÙØ¹Ø§Ù„ Ùˆ ØºÛŒØ±ÙØ¹Ø§Ù„" onClose={()=>setIdentityAudit(null)} style={{width:"min(96vw,1100px)"}}>
      <p role="status">Ù¾ÛŒØ´Ø±ÙØª: {fa(identityAudit.scanned)} Ø§Ø² {fa(identityAudit.total)} Ú©Ø§Ø±Ø¨Ø± {identityAudit.done?"â€” ØªÚ©Ù…ÛŒÙ„ Ø´Ø¯":"â€” Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø±Ø±Ø³ÛŒ"}</p>
      <progress style={{width:"100%"}} max={Math.max(identityAudit.total,1)} value={identityAudit.scanned} aria-label="Ù…ÛŒØ²Ø§Ù† ÙˆØ§Ù‚Ø¹ÛŒ Ù¾ÛŒØ´Ø±ÙØª Ù…Ù…ÛŒØ²ÛŒ"/>
      <div className="row" style={{gap:8,flexWrap:"wrap",marginBlock:12}}>
        {Object.entries(identityAudit.counts||{}).filter(([key])=>key!=="valid").map(([key,value])=><span className="badge" key={key}>{({invalid_national:"Ú©Ø¯ Ù…Ù„ÛŒ Ù†Ø§Ù…Ø¹ØªØ¨Ø±",missing_national:"Ú©Ø¯ Ù…Ù„ÛŒ Ù†Ø§Ù…ÙˆØ¬ÙˆØ¯",duplicate_national:"Ú©Ø¯ Ù…Ù„ÛŒ ØªÚ©Ø±Ø§Ø±ÛŒ",invalid_iban:"Ø´Ø¨Ø§ÛŒ Ù†Ø§Ù…Ø¹ØªØ¨Ø±",bank_mismatch:"Ù…ØºØ§ÛŒØ±Øª Ø¨Ø§Ù†Ú©",unverified_account:"Ø­Ø³Ø§Ø¨ Ø§Ø³ØªØ¹Ù„Ø§Ù…â€ŒÙ†Ø´Ø¯Ù‡",missing_banking:"Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø¨Ø§Ù†Ú©ÛŒ Ù†Ø§Ù…ÙˆØ¬ÙˆØ¯"})[key]||key}: {fa(value)}</span>)}
      </div>
      <label>Ø¬Ø³ØªØ¬Ùˆ Ø¯Ø± Ù…ØºØ§ÛŒØ±Øªâ€ŒÙ‡Ø§<input className="input" type="search" value={identityAuditQ} onChange={e=>setIdentityAuditQ(e.target.value)}/></label>
      <div style={{overflowX:"auto",maxHeight:"50vh"}}><table style={{minWidth:650}}><thead><tr><th>Ù†Ø§Ù…</th><th>Ø´Ù…Ø§Ø±Ù‡ Ù¾Ø±Ø³Ù†Ù„ÛŒ</th><th>ÙˆØ¶Ø¹ÛŒØª</th><th>Ù…ØºØ§ÛŒØ±Øª</th></tr></thead>
      <tbody>{identityAudit.issues.filter(r=>[r.name,r.personnel_code,...(r.errors||[])].join(" ").includes(identityAuditQ)).map(r=><tr key={r.user_id}><td>{r.name}</td><td>{faPlain(r.personnel_code||"â€”")}</td><td>{r.is_active?"ÙØ¹Ø§Ù„":"ØºÛŒØ±ÙØ¹Ø§Ù„"}</td><td>{(r.errors||[]).join("Ø› ")}</td></tr>)}</tbody></table></div>
      <p className="muted">Ø¨Ø¯ÙˆÙ† ØªØºÛŒÛŒØ± Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ú©Ø§Ø±Ø¨Ø±Ø§Ù†Ø› Ø³Ø§Ø®ØªØ§Ø± Ø´Ù…Ø§Ø±Ù‡â€ŒÙ‡Ø§ Ø¨Ø±Ø±Ø³ÛŒ Ù…ÛŒâ€ŒØ´ÙˆØ¯ Ùˆ Ù…Ø§Ù„Ú©ÛŒØª Ø­Ø³Ø§Ø¨ ØªØ£ÛŒÛŒØ¯ Ù†Ù…ÛŒâ€ŒØ´ÙˆØ¯.</p>
      <div className="row" style={{gap:8,flexWrap:"wrap"}}><button className="btn" disabled={identityAuditBusy} onClick={exportIdentityAudit}>Ø®Ø±ÙˆØ¬ÛŒ Excel Ù…ØºØ§ÛŒØ±Øªâ€ŒÙ‡Ø§</button><button className="btn" onClick={()=>setIdentityAudit(null)}>Ø¨Ø³ØªÙ†</button></div>
    </Modal>}
    {adding&&<AddUser roles={roles} zones={zones} onClose={()=>setAdding(false)} onSave={add}/>}
    {lineModal&&<LineAssign user={lineModal} onClose={()=>setLineModal(null)}/>}
  </div>);
}

function AddUser({roles,zones,onClose,onSave}){
  const [f,setF]=useState(()=>({first_name:"",last_name:"",username:"",email:"",role_id:roles[0]?.id||9,zone_id:null,password:crypto.randomUUID().replace(/-/g,"").slice(0,16),allow_android:1,allow_web:1,birth_date:"",birth_iso:"",employment_start_date:"",seniority_start:""}));
  const [saving,setSaving]=useState(false);
  const submit=async()=>{
    const national=offlineNationalIdWeb(f.username);
    if(!national.valid){alert(national.message);return;}
    if(saving)return;
    setSaving(true);
    try{await onSave({...f,username:national.value,national_code:national.value});}
    catch(error){alert(error.message||"Ø«Ø¨Øª Ú©Ø§Ø±Ø¨Ø± Ø§Ù†Ø¬Ø§Ù… Ù†Ø´Ø¯.");}
    finally{setSaving(false);}
  };
  return(<Modal title="Ø§ÙØ²ÙˆØ¯Ù† Ú©Ø§Ø±Ø¨Ø± Ø¬Ø¯ÛŒØ¯" onClose={onClose}>
    <div className="row"><div><label>Ù†Ø§Ù…</label><input className="input" onChange={e=>setF({...f,first_name:e.target.value})}/></div>
      <div><label>Ù†Ø§Ù… Ø®Ø§Ù†ÙˆØ§Ø¯Ú¯ÛŒ</label><input className="input" onChange={e=>setF({...f,last_name:e.target.value})}/></div></div>
    <label>Ù†Ø§Ù… Ú©Ø§Ø±Ø¨Ø±ÛŒ (Ú©Ø¯ Ù…Ù„ÛŒ)</label><input className="input" dir="ltr" maxLength="32" value={f.username} onChange={e=>setF({...f,username:e.target.value})}/>{f.username&&<small role="status" style={{color:offlineNationalIdWeb(f.username).valid?"var(--ok,#087f5b)":"var(--danger,#bd2929)"}}>{offlineNationalIdWeb(f.username).message}</small>}
    <label>Ø§ÛŒÙ…ÛŒÙ„ (Ø§Ø®ØªÛŒØ§Ø±ÛŒ)</label><input className="input" dir="ltr" onChange={e=>setF({...f,email:e.target.value})}/>
    <div className="row" style={{gap:10,flexWrap:"wrap"}}><div style={{flex:1,minWidth:170}}><label>ØªØ§Ø±ÛŒØ® ØªÙˆÙ„Ø¯</label><JDate yearFrom={1320} yearTo={todayJ()[0]} value={f.birth_iso||""} onChange={v=>{ let bd=""; if(v){ const [y,m,d]=v.split("-").map(Number); const [jy,jm,jd]=gregToJalali(y,m,d); bd=`${jy}-${String(jm).padStart(2,"0")}-${String(jd).padStart(2,"0")}`; } setF({...f,birth_iso:v,birth_date:bd}); }}/>{f.birth_date&&<span className="muted" style={{fontSize:11}}>{String(f.birth_date).replace(/-/g,"/")}</span>}</div></div>
    <label>ØªØ§Ø±ÛŒØ® Ø´Ø±ÙˆØ¹ Ø¨Ù‡ Ú©Ø§Ø± (Ø§Ø®ØªÛŒØ§Ø±ÛŒ)</label><JDate jalali yearFrom={1350} yearTo={todayJ()[0]+2} value={f.employment_start_date||""} onChange={value=>setF({...f,employment_start_date:value})}/>
    <label>ØªØ§Ø±ÛŒØ® Ø´Ø±ÙˆØ¹ Ø³Ù†ÙˆØ§Øª (Ø§Ø®ØªÛŒØ§Ø±ÛŒ)</label><JDate jalali yearFrom={1350} yearTo={todayJ()[0]+2} value={f.seniority_start||""} onChange={value=>setF({...f,seniority_start:value})}/>
    <label>Ø³Ù…Øª</label><select className="input" value={f.role_id} onChange={e=>setF({...f,role_id:+e.target.value})}>{roles.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select>
    <label>Ù…Ù†Ø·Ù‚Ù‡</label><select className="input" onChange={e=>setF({...f,zone_id:e.target.value?+e.target.value:null})}><option value="">Ø¨Ø¯ÙˆÙ† Ù…Ù†Ø·Ù‚Ù‡</option>{zones.map(z=><option key={z.id} value={z.id}>{z.name}</option>)}</select>
    <label>Ø±Ù…Ø² Ø§ÙˆÙ„ÛŒÙ‡Ù” ØªØµØ§Ø¯ÙÛŒ (Ø­Ø¯Ø§Ù‚Ù„ Û±Û² Ú©Ø§Ø±Ø§Ú©ØªØ±)</label><div className="row" style={{gap:8}}><input className="input" dir="ltr" value={f.password} onChange={e=>setF({...f,password:e.target.value})}/><button type="button" className="btn g" onClick={()=>setF({...f,password:crypto.randomUUID().replace(/-/g,"").slice(0,16)})}>Ø±Ù…Ø² Ø¬Ø¯ÛŒØ¯</button></div>
    <div className="row" style={{gap:16,marginTop:10}}>
      <label className="row" style={{gap:6}}><input type="checkbox" checked={f.allow_android} onChange={e=>setF({...f,allow_android:e.target.checked?1:0})}/>Ø§Ù†Ø¯Ø±ÙˆÛŒØ¯</label>
      <label className="row" style={{gap:6}}><input type="checkbox" checked={f.allow_web} onChange={e=>setF({...f,allow_web:e.target.checked?1:0})}/>ÙˆØ¨</label></div>
    <button className="btn p" style={{marginTop:12}} disabled={saving} onClick={submit}>{saving?"Ø¯Ø± Ø­Ø§Ù„ Ø«Ø¨Øªâ€¦":"Ø³Ø§Ø®Øª Ú©Ø§Ø±Ø¨Ø±"}</button></Modal>);
}

function LineAssign({user,onClose}){
  const [lines,setLines]=useState([]); const [sel,setSel]=useState([]); const [checkinSel,setCheckinSel]=useState([]); const [q,setQ]=useState("");
  useEffect(()=>{
    let alive=true;
    Promise.all([db.lines(),db.userLines(user.id)]).then(([all,assigned])=>{
      if(!alive)return;
      setLines(all);
      setSel(assigned.map(l=>Number(l.id)));
      setCheckinSel(assigned.filter(l=>Number(l.checkin_allowed)===1).map(l=>Number(l.id)));
    }).catch(()=>{});
    return()=>{alive=false};
  },[user.id]);
  const toggle=id=>{
    id=Number(id);
    const wasSelected=sel.includes(id);
    setSel(s=>s.includes(id)?s.filter(x=>x!==id):[...s,id]);
    if(wasSelected)setCheckinSel(s=>s.filter(x=>x!==id));
  };
  const toggleCheckin=id=>{id=Number(id);setCheckinSel(s=>s.includes(id)?s.filter(x=>x!==id):[...s,id]);};
  const save=async()=>{
    const visibleIds=sel.map(Number);
    await db.assignLines(user.id,visibleIds);
    await db.assignCheckinLines(user.id,checkinSel.filter(id=>visibleIds.includes(Number(id))));
    onClose();
  };
  const flt=lines.filter(l=>{const s=(l.code+" "+(l.origin||"")+" "+(l.destination||""));return !q||s.indexOf(q)>=0;})
    .sort((a,b)=>Number(sel.includes(Number(b.id)))-Number(sel.includes(Number(a.id)))||lines.indexOf(a)-lines.indexOf(b));
  return(<Modal title={`Ø®Ø·ÙˆØ· Ù…Ø¬Ø§Ø² â€” ${user.first_name} ${user.last_name}`} onClose={onClose}>
    <p style={{fontSize:12,color:"var(--muted)",marginBottom:10}}>Ø®Ø·ÙˆØ·ÛŒ Ú©Ù‡ Ø§ÛŒÙ† Ù†ÛŒØ±Ùˆ Ù…Ø¬Ø§Ø² Ø¨Ù‡ Ù…Ø´Ø§Ù‡Ø¯Ù‡Ù” Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø¢Ù†Ù‡Ø§Ø³Øª Ø±Ø§ Ø§Ù†ØªØ®Ø§Ø¨ Ú©Ù†ÛŒØ¯. Ù…Ø¬ÙˆØ² Ø«Ø¨Øª Ø­Ø¶ÙˆØ± Ø¯Ø± Ø³ØªÙˆÙ† Ø¬Ø¯Ø§Ú¯Ø§Ù†Ù‡ ØªØ¹ÛŒÛŒÙ† Ù…ÛŒâ€ŒØ´ÙˆØ¯.</p>
    <input className="input" placeholder="Ø¬Ø³ØªØ¬ÙˆÛŒ Ø®Ø· (Ú©Ø¯ ÛŒØ§ Ù…Ø¨Ø¯Ø£/Ù…Ù‚ØµØ¯)â€¦" value={q} onChange={e=>setQ(e.target.value)} style={{marginBottom:8}}/>
    <div className="row" style={{justifyContent:"space-between",marginBottom:6,flexWrap:"wrap"}}>
      <button className="btn g" onClick={()=>setSel(s=>Array.from(new Set([...s,...flt.map(l=>Number(l.id))])))}>Ø§Ù†ØªØ®Ø§Ø¨ Ù‡Ù…Ù‡Ù” Ù†ØªØ§ÛŒØ¬</button>
      <button className="btn g" onClick={()=>{setSel([]);setCheckinSel([]);}}>Ù¾Ø§Ú©â€ŒÚ©Ø±Ø¯Ù† Ø§Ù†ØªØ®Ø§Ø¨â€ŒÙ‡Ø§</button>
      <span className="muted" style={{fontSize:12}}>{fa(sel.length)} Ø®Ø· Ø¯Ø§Ø±Ø§ÛŒ Ø¯Ø³ØªØ±Ø³ÛŒ Ø§Ø·Ù„Ø§Ø¹Ø§Øª Â· {fa(checkinSel.filter(id=>sel.includes(Number(id))).length)} Ø®Ø· Ù…Ø¬Ø§Ø² Ø«Ø¨Øª Ø­Ø¶ÙˆØ±</span>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) 94px 94px",gap:8,padding:"8px 10px",fontSize:11,fontWeight:800,color:"var(--muted)",borderBottom:"1px solid var(--line)"}}>
      <span>Ø®Ø·</span><span style={{textAlign:"center"}}>Ø¯Ø³ØªØ±Ø³ÛŒ Ø§Ø·Ù„Ø§Ø¹Ø§Øª</span><span style={{textAlign:"center"}}>Ø«Ø¨Øª Ø­Ø¶ÙˆØ± Ù…Ù†</span>
    </div>
    <div style={{maxHeight:340,overflow:"auto"}}>{flt.map(l=>{
      const id=Number(l.id),selected=sel.includes(id),checkin=checkinSel.includes(id);
      return <div key={l.id} style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) 94px 94px",gap:8,alignItems:"center",padding:"9px 10px",border:"1px solid var(--line)",borderRadius:10,marginBottom:6}}>
        <span style={{fontSize:13}}>Ø®Ø· {l.code} â€” {l.origin} Ø¨Ù‡ {l.destination}</span>
        <label style={{display:"flex",justifyContent:"center",alignItems:"center",gap:5,fontSize:11,cursor:"pointer"}}><input type="checkbox" checked={selected} onChange={()=>toggle(id)}/><span>Ù…Ø¬Ø§Ø²</span></label>
        <label style={{display:"flex",justifyContent:"center",alignItems:"center",gap:5,fontSize:11,cursor:selected?"pointer":"not-allowed",opacity:selected?1:.45}}><input type="checkbox" checked={selected&&checkin} disabled={!selected} onChange={()=>toggleCheckin(id)}/><span>Ù…Ø¬Ø§Ø²</span></label>
      </div>;
    })}</div>
    <button className="btn p" style={{marginTop:12,width:"100%"}} onClick={save}>Ø°Ø®ÛŒØ±Ù‡Ù” Ù…Ø¬ÙˆØ²Ù‡Ø§ ({fa(sel.length)} Ø®Ø· Ø§Ø·Ù„Ø§Ø¹Ø§Øª Â· {fa(checkinSel.filter(id=>sel.includes(Number(id))).length)} Ø®Ø· Ø«Ø¨Øª Ø­Ø¶ÙˆØ±)</button>
  </Modal>);
}
function Zones(){
  const [users,setUsers]=useState([]); const [zones,setZones]=useState([]); const [over,setOver]=useState(null); const [nz,setNz]=useState("");
  const [busy,setBusy]=useState(false); const [error,setError]=useState(""); const [editing,setEditing]=useState(null); const [editName,setEditName]=useState("");
  const mutation=useRef(false);
  const [newParent,setNewParent]=useState(''),[editParent,setEditParent]=useState(''),[child,setChild]=useState(null),[childName,setChildName]=useState('');
  const [leadership,setLeadership]=useState(null),[senior,setSenior]=useState(''),[inspectors,setInspectors]=useState([]);
  const [workflowMode,setWorkflowMode]=useState(''),[adminReviewer,setAdminReviewer]=useState('');
  const [toChief,setToChief]=useState(true),[toHead,setToHead]=useState(true);
  const [memberQuery,setMemberQuery]=useState(''),[workflowQuery,setWorkflowQuery]=useState('');
  const [selectedMember,setSelectedMember]=useState(''),[targetZone,setTargetZone]=useState('');
  const [workflowAudit,setWorkflowAudit]=useState({unconfigured:[],total_unconfigured:0,pending_requests:0});
  const [auditError,setAuditError]=useState('');
  const roleOf=user=>String(user.role_title||'').replace(/[ÙŠÙƒØ¦]/g,character=>character==='Ùƒ'?'Ú©':'ÛŒ').replace(/[\s\u200c\u200dÙ€]/g,'');
  // Match OrgChart::roleKey / eligibleZoneLeader on the server exactly:
  // supervisors, office staff and senior chiefs are never area inspectors.
  const leaderKind=(user,kind)=>{
    const role=roleOf(user);
    if(Number(user.is_active)!==1)return false;
    if(role.includes('ØµØ¯ÙˆØ±Ù¾Ø±ÙˆØ§Ù†Ù‡')||role.includes('Ù…Ø¯ÛŒØ±Ø§Ø¬Ø±Ø§ÛŒÛŒ')||
       (role.includes('Ù…Ø¹Ø§ÙˆÙ†')&&role.includes('Ø¨Ø§Ø²Ø±Ø³ÛŒ'))||
       (role.includes('Ø±ÛŒÛŒØ³Ø§Ø¯Ø§Ø±Ù‡')&&role.includes('Ø¨Ø§Ø²Ø±Ø³ÛŒ'))||
       role.includes('Ø³Ø±Ø¨Ø§Ø²Ø±Ø³Ø§Ø±Ø´Ø¯'))return false;
    if(kind==='senior')return role.includes('Ø³Ø±Ø¨Ø§Ø²Ø±Ø³');
    if(role.includes('Ø³Ø±Ø¨Ø§Ø²Ø±Ø³')||role.includes('Ø§Ø¯Ø§Ø±ÛŒ'))return false;
    if(role.includes('Ú¯Ø´Øª')&&role.includes('Ù…ÙˆØªÙˆØ±'))return role.includes('Ø¨Ø§Ø²Ø±Ø³');
    return role.includes('Ø¨Ø§Ø²Ø±Ø³');
  };
  const seniorUsers=users.filter(user=>leaderKind(user,'senior'));
  const inspectorUsers=users.filter(user=>leaderKind(user,'inspector'));
  const userName=id=>{const user=users.find(item=>+item.id===+id);return user?`${user.first_name||''} ${user.last_name||''}`.trim()||user.username:'#'+id;};
  const openLeaders=zone=>{
    setLeadership(zone);setSenior(zone.senior_user_id?String(zone.senior_user_id):'');
    const prior=(zone.inspector_ids||[]).map(Number);
    const valid=prior.filter(id=>inspectorUsers.some(user=>Number(user.id)===id));
    setInspectors(valid);setWorkflowMode(zone.workflow_mode||'');
    setAdminReviewer(zone.admin_reviewer_id?String(zone.admin_reviewer_id):'');
    setToChief(zone.to_chief!==false);setToHead(zone.to_head!==false);
    setWorkflowQuery('');
    setError(prior.length!==valid.length?'Ø¨Ø§Ø²Ø±Ø³Ø§Ù† ØºÛŒØ±ÙØ¹Ø§Ù„ ÛŒØ§ Ø¯Ø§Ø±Ø§ÛŒ Ø³Ù…Øª Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø² Ø§Ù†ØªØ®Ø§Ø¨â€ŒÙ‡Ø§ÛŒ Ù‚Ø¨Ù„ÛŒ Ú©Ù†Ø§Ø± Ú¯Ø°Ø§Ø´ØªÙ‡ Ø´Ø¯Ù†Ø¯. Ù„Ø·ÙØ§Ù‹ Ù…Ø³Ø¦ÙˆÙ„Ø§Ù† ÙØ¹Ù„ÛŒ Ø±Ø§ Ø¨Ø±Ø±Ø³ÛŒ Ú©Ù†ÛŒØ¯.':'');
  };
  const openCreate=(parentId=null)=>{
    setLeadership({id:null,name:'Ù…Ù†Ø·Ù‚Ù‡ Ø¬Ø¯ÛŒØ¯',parent_id:parentId,workflow_mode:''});
    setWorkflowMode('');setSenior('');setInspectors([]);setAdminReviewer('');
    setToChief(true);setToHead(true);setWorkflowQuery('');if(parentId!==null)setNz('');setError('');
  };
  const workflowPayload=()=>({
    workflow_mode:workflowMode,senior_user_id:senior?Number(senior):null,
    inspector_ids:inspectors,admin_reviewer_id:adminReviewer?Number(adminReviewer):null,
    to_chief:toChief,to_head:toHead
  });
  const workflowValid=workflowMode==='inspection'?
    (!!senior&&seniorUsers.some(user=>Number(user.id)===Number(senior))&&
      inspectors.length>0&&inspectors.every(id=>inspectorUsers.some(user=>Number(user.id)===Number(id)))) :
    workflowMode==='administrative'?(!!adminReviewer||toChief||toHead):false;
  const saveLeaders=()=>mutate(async()=>{
    if(!workflowValid)throw Error('Ù†ÙˆØ¹ Ø³Ù„Ø³Ù„Ù‡â€ŒÙ…Ø±Ø§ØªØ¨ Ùˆ Ù…Ø³Ø¦ÙˆÙ„Ø§Ù† Ø§Ù„Ø²Ø§Ù…ÛŒ Ø±Ø§ ØªÚ©Ù…ÛŒÙ„ Ú©Ù†ÛŒØ¯.');
    const payload=workflowPayload();
    const previous=leadership;
    let created=null;
    if(!previous.id){
      if(!nz.trim())throw Error('Ù†Ø§Ù… Ù…Ù†Ø·Ù‚Ù‡ Ø±Ø§ ÙˆØ§Ø±Ø¯ Ú©Ù†ÛŒØ¯.');
      created=await db.createZone(nz.trim(),previous.parent_id??null,false,payload);
    }else await db.zoneWorkflow(previous.id,payload);
    // A successful write must not be reported as failed merely because a
    // separate refresh endpoint still has an unrelated unconfigured region.
    const configured={...payload,workflow_configured:true};
    if(created?.id)setZones(current=>[...current,{...created,...configured}]);
    else setZones(current=>current.map(zone=>+zone.id===+previous.id?{...zone,...configured}:zone));
    setLeadership(null);setNz('');
    try {await reload();}
    catch(refreshError) {
      setError('Ø³Ù„Ø³Ù„Ù‡â€ŒÙ…Ø±Ø§ØªØ¨ Ø°Ø®ÛŒØ±Ù‡ Ø´Ø¯Ø› Ø§Ù…Ø§ ØªØ§Ø²Ù‡â€ŒØ³Ø§Ø²ÛŒ ÙÙ‡Ø±Ø³Øª Ø¨Ø§ Ø®Ø·Ø§ Ø±ÙˆØ¨Ù‡â€ŒØ±Ùˆ Ø´Ø¯. ØµÙØ­Ù‡ Ø±Ø§ Ø¨Ø§Ø²Ø®ÙˆØ§Ù†ÛŒ Ú©Ù†ÛŒØ¯: '+(refreshError?.message||'Ø®Ø·Ø§ÛŒ Ø§Ø±ØªØ¨Ø§Ø· Ø¨Ø§ Ø³Ø±ÙˆØ±'));
    }
  });
  const pathFor=zone=>{const parts=[],seen=new Set();let current=zone;while(current&&!seen.has(+current.id)){seen.add(+current.id);parts.unshift(current.name);current=zones.find(item=>+item.id===+current.parent_id);}return parts.join(' / ');};
  const isDescendant=(candidate,ancestor)=>{const seen=new Set();let current=candidate;while(current&&!seen.has(+current.id)){if(+current.id===+ancestor)return true;seen.add(+current.id);current=zones.find(item=>+item.id===+current.parent_id);}return false;};
  const ordered=zones.slice().sort((left,right)=>pathFor(left).localeCompare(pathFor(right),'fa'));
  // Â«Ø§Ø¯Ù…ÛŒÙ†Â» Ø­Ø³Ø§Ø¨ Ø³ÛŒØ³ØªÙ…ÛŒ Ø§Ø³ØªØ› Ù¾Ø±Ú†Ù… Ù…Ø¯ÛŒØ±ÛŒØª Ø³Ù…Øª ÛŒØ§ Ø³Ø·Ø­ Û± Ø¨Ù‡â€ŒØªÙ†Ù‡Ø§ÛŒÛŒ Ø¯Ù„ÛŒÙ„ Ø­Ø°Ù Ù¾Ø±Ø³Ù†Ù„ Ù†ÛŒØ³Øª.
  const isRegionMember=u=>Number(u.is_active)===1&&!['admin','superadmin'].includes(String(u.username||'').trim().toLowerCase());
  const reload=async()=>{
    const [nextUsers,nextZones,audit]=await Promise.all([db.users(),db.zones(),
      db.zoneWorkflowAudit().catch(e=>{setAuditError(e.message||'Ø®Ø·Ø§ÛŒ Ú¯Ø²Ø§Ø±Ø´ ØªÙ†Ø¸ÛŒÙ…Ø§Øª Ù…Ù†Ø§Ø·Ù‚');return null;})]);
    setUsers(nextUsers.filter(isRegionMember));setZones(nextZones);
    if(audit){setWorkflowAudit(audit);setAuditError('');}
  };
  useEffect(()=>{reload().catch(failure=>setError(failure.message||'Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒ Ù…Ù†Ø§Ø·Ù‚ Ø§Ù†Ø¬Ø§Ù… Ù†Ø´Ø¯.'))},[]);
  const mutate=async action=>{if(mutation.current)return;mutation.current=true;setBusy(true);setError("");try{await action();}catch(failure){setError(failure.message||'Ø°Ø®ÛŒØ±Ù‡ ØªØºÛŒÛŒØ±Ø§Øª Ø§Ù†Ø¬Ø§Ù… Ù†Ø´Ø¯.');}finally{mutation.current=false;setBusy(false);}};
  const setLeaveRequirement=(zone,required)=>mutate(async()=>{await db.updateZone(zone.id,zone.name,undefined,required);setZones(current=>current.map(item=>+item.id===+zone.id?{...item,leave_requires_substitute:required?1:0}:item));});
  const assign=(uid,zid)=>{if(!users.some(user=>+user.id===+uid))return;return mutate(async()=>{await db.setOrg(uid,{zone_id:zid});setUsers(current=>current.map(user=>+user.id===+uid?{...user,zone_id:zid}:user));});};
  const addZone=()=>openCreate(newParent?Number(newParent):null);
  const addChild=()=>openCreate(child?Number(child.id):null);
  const saveZone=()=>{const name=editName.trim();if(!name||!editing)return;return mutate(async()=>{const parent_id=editParent?+editParent:null;await db.updateZone(editing.id,name,parent_id);setZones(current=>current.map(zone=>+zone.id===+editing.id?{...zone,name,parent_id}:zone));setEditing(null);});};
  const removeZone=zone=>{if(busy||!confirm(`Ù…Ù†Ø·Ù‚Ù‡Ù” Â«${zone.name}Â» Ø­Ø°Ù Ø´ÙˆØ¯ØŸ Ù†ÛŒØ±ÙˆÙ‡Ø§ÛŒ Ø¢Ù† Ø­Ø°Ù Ù†Ù…ÛŒâ€ŒØ´ÙˆÙ†Ø¯ Ùˆ Ø¨Ù‡ Â«Ø¨Ø¯ÙˆÙ† Ù…Ù†Ø·Ù‚Ù‡Â» Ù…Ù†ØªÙ‚Ù„ Ù…ÛŒâ€ŒØ´ÙˆÙ†Ø¯.`))return;return mutate(async()=>{await db.deleteZone(zone.id);setZones(current=>current.filter(item=>+item.id!==+zone.id).map(item=>+item.parent_id===+zone.id?{...item,parent_id:null}:item));setUsers(current=>current.map(user=>+user.zone_id===+zone.id?{...user,zone_id:null}:user));});};
  const Card=u=><div className="card-p kh-region-person" key={u.id} draggable={!busy} onDragStart={e=>e.dataTransfer.setData("uid",u.id)}>
    <span>{u.first_name} {u.last_name}</span><small>{u.role_title}</small></div>;
  const Col=(title,zid)=><div className={"col"+(over===zid?" over":"")} key={zid||"none"}
    onDragOver={e=>{e.preventDefault();setOver(zid)}} onDragLeave={()=>setOver(null)}
    onDrop={e=>{assign(+e.dataTransfer.getData("uid"),zid);setOver(null)}}>
    {zid!=null&&(()=>{const zone=zones.find(item=>+item.id===+zid);return <label className="row" style={{gap:6,marginBottom:8,fontSize:13}}><input type="checkbox" disabled={busy} checked={!!Number(zone.leave_requires_substitute)} onChange={event=>setLeaveRequirement(zone,event.target.checked)}/> Ù†ÛŒØ§Ø² Ø¨Ù‡ Ù†ÛŒØ±ÙˆÛŒ Ø¬Ø§ÛŒÚ¯Ø²ÛŒÙ† Ù…Ø±Ø®ØµÛŒ</label>;})()}
    <h4 className="row" style={{justifyContent:"space-between",gap:8,flexWrap:'wrap'}}><span>{title}</span>{zid!=null&&<span className="row" style={{gap:5,flexWrap:'wrap'}}><button className="btn g" disabled={busy} onClick={()=>openLeaders(zones.find(item=>+item.id===+zid))}>ØªØ¹ÛŒÛŒÙ† Ù…Ø³Ø¦ÙˆÙ„Ø§Ù†</button><button className="btn g" disabled={busy} onClick={()=>{const zone=zones.find(item=>+item.id===+zid);openCreate(Number(zone.id));}}>+ Ø²ÛŒØ±Ù…Ù†Ø·Ù‚Ù‡</button><button className="btn g" disabled={busy} onClick={()=>{const zone=zones.find(item=>+item.id===+zid);setEditing(zone);setEditName(zone.name);setEditParent(zone.parent_id?String(zone.parent_id):'');}}>ÙˆÛŒØ±Ø§ÛŒØ´</button><button className="btn d" disabled={busy} onClick={()=>removeZone(zones.find(item=>+item.id===+zid))}>Ø­Ø°Ù</button></span>}</h4>{zid!=null&&(()=>{const zone=zones.find(item=>+item.id===+zid);return <div style={{fontSize:12,lineHeight:2,marginBottom:10}}><div className="muted">{pathFor(zone)}</div><div className={'kh-region-status '+(zone.workflow_configured?'ready':'missing')}>{zone.workflow_configured?(zone.workflow_mode==='inspection'?'Ø³Ù„Ø³Ù„Ù‡â€ŒÙ…Ø±Ø§ØªØ¨ Ø¨Ø§Ø²Ø±Ø³ÛŒ':'Ø³Ù„Ø³Ù„Ù‡â€ŒÙ…Ø±Ø§ØªØ¨ Ø§Ø¯Ø§Ø±ÛŒ'):'Ù†ÛŒØ§Ø²Ù…Ù†Ø¯ ØªØ¹ÛŒÛŒÙ† Ø³Ù„Ø³Ù„Ù‡â€ŒÙ…Ø±Ø§ØªØ¨ Ùˆ Ù…Ø³Ø¦ÙˆÙ„'}</div>{zone.workflow_mode==='inspection'?<><div>Ø³Ø±Ø¨Ø§Ø²Ø±Ø³: {zone.senior_user_id?userName(zone.senior_user_id):'ØªØ¹ÛŒÛŒÙ† Ù†Ø´Ø¯Ù‡'}</div><div>Ø¨Ø§Ø²Ø±Ø³Ø§Ù†: {(zone.inspector_ids||[]).length?zone.inspector_ids.map(userName).join('ØŒ '):'ØªØ¹ÛŒÛŒÙ† Ù†Ø´Ø¯Ù‡'}</div></>:zone.workflow_mode==='administrative'?<div>Ù…Ø³Ø¦ÙˆÙ„ Ø§ÙˆÙ„ÛŒÙ‡: {zone.admin_reviewer_id?userName(zone.admin_reviewer_id):'Ø¨Ø¯ÙˆÙ† Ù…Ø±Ø­Ù„Ù‡ Ø§ÙˆÙ„ÛŒÙ‡'} | Ø³Ø±Ø¨Ø§Ø²Ø±Ø³ Ø§Ø±Ø´Ø¯: {zone.to_chief?'Ø¨Ù„Ù‡':'Ø®ÛŒØ±'} | Ø±Ø¦ÛŒØ³ Ø§Ø¯Ø§Ø±Ù‡: {zone.to_head?'Ø¨Ù„Ù‡':'Ø®ÛŒØ±'}</div>:<div>Ø¨Ø±Ø§ÛŒ Ø«Ø¨Øª Ø¯Ø±Ø®ÙˆØ§Ø³Øª Ø¨Ø§ÛŒØ¯ ØªÙ†Ø¸ÛŒÙ…Ø§Øª Ø§ÛŒÙ† Ù…Ù†Ø·Ù‚Ù‡ Ú©Ø§Ù…Ù„ Ø´ÙˆØ¯.</div>}</div>;})()}{users.filter(u=>Number(u.is_active)===1&&(zid==null?!u.zone_id:+u.zone_id===+zid)&&(!memberQuery||[u.first_name,u.last_name,u.username,u.role_title].join(' ').toLocaleLowerCase().includes(memberQuery.toLocaleLowerCase()))).map(Card)}</div>;
  const zoneTree=(()=>{
    const seen=new Set();
    const renderBranch=(parentId,depth=0)=>zones.filter(z=>String(z.parent_id||'')===String(parentId||'')&&!seen.has(+z.id)).sort((a,b)=>a.name.localeCompare(b.name,'fa')).map(z=>{
      seen.add(+z.id);
      return <div key={z.id} style={{marginRight:depth?20:0,borderRight:depth?'2px solid var(--line)':'none',paddingRight:depth?10:0,marginTop:10}}>
        {Col(z.name,z.id)}
        {renderBranch(z.id,depth+1)}
      </div>;
    });
    const roots=renderBranch(null);
    return <>{roots}{zones.filter(z=>!seen.has(+z.id)).map(z=><div key={z.id}>{Col(z.name,z.id)}</div>)}</>;
  })();
  return(<div className="panel admin-workspace-page"><h3>Ù…Ø¯ÛŒØ±ÛŒØª Ù…Ù†Ø§Ø·Ù‚ Ùˆ Ø³Ù„Ø³Ù„Ù‡â€ŒÙ…Ø±Ø§ØªØ¨ ØªØ£ÛŒÛŒØ¯
    <span className="row" style={{gap:8}}><input className="input" maxLength={150} style={{padding:"6px 10px",width:160}} placeholder="Ù†Ø§Ù… Ù…Ù†Ø·Ù‚Ù‡Ù” Ø¬Ø¯ÛŒØ¯" value={nz} onChange={e=>setNz(e.target.value)}/>
      <select aria-label="Ù…Ù†Ø·Ù‚Ù‡ ÙˆØ§Ù„Ø¯ Ø¨Ø±Ø§ÛŒ Ù…Ù†Ø·Ù‚Ù‡ Ø¬Ø¯ÛŒØ¯" className="input" style={{maxWidth:230}} value={newParent} onChange={event=>setNewParent(event.target.value)}><option value="">Ù…Ù†Ø·Ù‚Ù‡ Ù…Ø³ØªÙ‚Ù„ (Ø¨Ø¯ÙˆÙ† ÙˆØ§Ù„Ø¯)</option>{ordered.map(zone=><option key={zone.id} value={zone.id}>{pathFor(zone)}</option>)}</select><button className="btn p" disabled={busy} onClick={addZone}>+ ØªØ¹Ø±ÛŒÙ Ù…Ù†Ø·Ù‚Ù‡ Ø¨Ø§ Ù…Ø³Ø¦ÙˆÙ„Ø§Ù†</button></span></h3>
    {error&&<p role="alert" style={{color:"var(--danger)"}}>{error}</p>}
    {auditError&&<p role="alert" style={{color:"var(--danger)"}}>Ø¨Ø±Ø±Ø³ÛŒ Ú©Ø§Ù…Ù„ Ù…Ù†Ø§Ø·Ù‚ Ø§Ù†Ø¬Ø§Ù… Ù†Ø´Ø¯: {auditError}</p>}
    {workflowAudit.total_unconfigured>0&&<section className="kh-workflow-audit" role="status" style={{padding:14,marginBottom:14,border:'1px solid var(--danger)',borderRadius:14}}>
      <strong>Ù‡Ø´Ø¯Ø§Ø±: {fa(workflowAudit.total_unconfigured)} Ù…Ù†Ø·Ù‚Ù‡ ÙØ§Ù‚Ø¯ Ø³Ù„Ø³Ù„Ù‡â€ŒÙ…Ø±Ø§ØªØ¨ ØªØ£ÛŒÛŒØ¯</strong>
      <p>Ø¯Ø± Ø§ÛŒÙ† Ù…Ù†Ø§Ø·Ù‚ {fa(workflowAudit.pending_requests)} Ø¯Ø±Ø®ÙˆØ§Ø³Øª Ù…Ø¹Ù„Ù‚ ÙˆØ¬ÙˆØ¯ Ø¯Ø§Ø±Ø¯. Ø¯Ø±Ø®ÙˆØ§Ø³Øªâ€ŒÙ‡Ø§ Ø¨Ø§ Ø²Ù†Ø¬ÛŒØ±Ù‡ Ù…Ù†Ø·Ù‚Ù‡ ØµØ§Ø­Ø¨ Ø¯Ø±Ø®ÙˆØ§Ø³Øª Ø¨Ø±Ø±Ø³ÛŒ Ù…ÛŒâ€ŒØ´ÙˆÙ†Ø¯ØŒ Ù†Ù‡ Ù…Ù†Ø·Ù‚Ù‡ Ø¨Ø§Ø²Ø±Ø³Ø› ØªØ§ ØªØ¹ÛŒÛŒÙ† Ù…Ø³Ø¦ÙˆÙ„Ø§Ù†ØŒ ØªØ£ÛŒÛŒØ¯ Ø¢Ù†â€ŒÙ‡Ø§ Ù…ØªÙˆÙ‚Ù Ø§Ø³Øª.</p>
      <div className="row" style={{gap:8,flexWrap:'wrap'}}>
      {workflowAudit.unconfigured.map(item=><button type="button" className="btn g" key={item.id} disabled={busy}
        onClick={()=>{const zone=zones.find(z=>+z.id===+item.id);if(zone)openLeaders(zone);}}>
        {item.name} (Ø´Ù†Ø§Ø³Ù‡ {fa(item.id)}ØŒ Ø¯Ø±Ø®ÙˆØ§Ø³Øª Ù…Ø¹Ù„Ù‚: {fa(item.pending_requests)})
      </button>)}</div>
    </section>}
    <section className="kh-region-toolbar"><div><strong>Ù†ÙˆØ§Ø­ÛŒ Ø³Ø§Ø²Ù…Ø§Ù†ÛŒ Ùˆ Ù…Ø³Ø¦ÙˆÙ„Ø§Ù†</strong><p>Ø¨Ø±Ø§ÛŒ Ø¬Ø§Ø¨Ù‡â€ŒØ¬Ø§ÛŒÛŒ Ù†ÛŒØ±Ùˆ Ú©Ø§Ø±Øª Ø§Ùˆ Ø±Ø§ Ø¨Ú©Ø´ÛŒØ¯ ÛŒØ§ Ø§Ø² Ø§Ù†ØªÙ‚Ø§Ù„ Ø³Ø±ÛŒØ¹ Ø§Ø³ØªÙØ§Ø¯Ù‡ Ú©Ù†ÛŒØ¯. Ù…Ù†Ø§Ø·Ù‚ Ù†Ø§Ù‚Øµ Ù…Ø´Ø®Øµ Ø´Ø¯Ù‡â€ŒØ§Ù†Ø¯.</p></div>
      <input className="input" aria-label="Ø¬Ø³ØªØ¬ÙˆÛŒ Ù†ÛŒØ±ÙˆÛŒ Ù…Ù†Ø·Ù‚Ù‡" placeholder="Ø¬Ø³ØªØ¬ÙˆÛŒ Ø²Ù†Ø¯Ù‡ Ù†Ø§Ù…ØŒ Ù†Ø§Ù… Ú©Ø§Ø±Ø¨Ø±ÛŒ ÛŒØ§ Ø³Ù…Øª..." value={memberQuery} onChange={e=>setMemberQuery(e.target.value)}/>
      <select className="input" aria-label="Ø§Ù†ØªØ®Ø§Ø¨ Ù†ÛŒØ±Ùˆ Ø¨Ø±Ø§ÛŒ Ø§Ù†ØªÙ‚Ø§Ù„" value={selectedMember} onChange={e=>setSelectedMember(e.target.value)}><option value="">Ø§Ù†ØªØ®Ø§Ø¨ Ù†ÛŒØ±Ùˆ Ø¨Ø±Ø§ÛŒ Ø¬Ø§Ø¨Ù‡â€ŒØ¬Ø§ÛŒÛŒ</option>{users.map(u=><option key={u.id} value={u.id}>{userName(u.id)} â€” {u.role_title}</option>)}</select>
      <select className="input" aria-label="Ù…Ù†Ø·Ù‚Ù‡ Ù…Ù‚ØµØ¯" value={targetZone} onChange={e=>setTargetZone(e.target.value)}><option value="">Ø§Ù†ØªØ®Ø§Ø¨ Ù…Ù†Ø·Ù‚Ù‡ Ù…Ù‚ØµØ¯</option>{ordered.filter(z=>z.workflow_configured).map(z=><option key={z.id} value={z.id}>{pathFor(z)}</option>)}</select>
      <button className="btn p" disabled={busy||!selectedMember||!targetZone} onClick={()=>mutate(async()=>{await db.setOrg(Number(selectedMember),{zone_id:Number(targetZone)});await reload();setSelectedMember('');setTargetZone('');})}>Ø§Ù†ØªÙ‚Ø§Ù„ Ù†ÛŒØ±Ùˆ</button>
    </section>
    <div className="org kh-region-board">{Col("Ø¨Ø¯ÙˆÙ† Ù…Ù†Ø·Ù‚Ù‡",null)}{zoneTree}</div>
    {leadership&&<Modal title={leadership.id?'Ø³Ù„Ø³Ù„Ù‡â€ŒÙ…Ø±Ø§ØªØ¨ ØªØ£ÛŒÛŒØ¯ â€” '+pathFor(leadership):'ØªØ¹Ø±ÛŒÙ Ù…Ù†Ø·Ù‚Ù‡ Ùˆ Ø³Ù„Ø³Ù„Ù‡â€ŒÙ…Ø±Ø§ØªØ¨'} onClose={()=>{if(!busy)setLeadership(null);}}>
      <div className="kh-workflow-editor" dir="rtl">
        {!leadership.id&&<><label>Ù†Ø§Ù… Ù…Ù†Ø·Ù‚Ù‡ Ø¬Ø¯ÛŒØ¯</label><input className="input" maxLength={150} placeholder="Ù†Ø§Ù… Ù…Ù†Ø·Ù‚Ù‡" value={nz} onChange={e=>setNz(e.target.value)}/>
          <p className="muted">Ù…Ù†Ø·Ù‚Ù‡ ÙˆØ§Ù„Ø¯: {zones.find(z=>+z.id===+leadership.parent_id)?.name||'Ù…Ù†Ø·Ù‚Ù‡ Ù…Ø³ØªÙ‚Ù„'}</p></>}
        <p className="muted">Ù‡Ø± Ù…Ù†Ø·Ù‚Ù‡ Ø¨Ø§ÛŒØ¯ Ù†ÙˆØ¹ Ú¯Ø±Ø¯Ø´ ØªØ£ÛŒÛŒØ¯ Ùˆ Ù…Ø³Ø¦ÙˆÙ„Ø§Ù† Ù…Ø¹ØªØ¨Ø± Ø®ÙˆØ¯Ø´ Ø±Ø§ Ø¯Ø§Ø´ØªÙ‡ Ø¨Ø§Ø´Ø¯. Ø§Ø±Ø¬Ø§Ø¹ Ø®ÙˆØ¯Ú©Ø§Ø± Ø¨Ù‡ Ø³Ø±Ø¨Ø§Ø²Ø±Ø³ Ø§Ø±Ø´Ø¯ Ø¯Ø± Ù†Ø¨ÙˆØ¯ ØªÙ†Ø¸ÛŒÙ…Ø§Øª Ø­Ø°Ù Ø´Ø¯Ù‡ Ø§Ø³Øª.</p>
        <div className="kh-workflow-modes" role="group" aria-label="Ù†ÙˆØ¹ Ø³Ù„Ø³Ù„Ù‡â€ŒÙ…Ø±Ø§ØªØ¨">
          <button type="button" className={'kh-mode '+(workflowMode==='inspection'?'chosen':'')} onClick={()=>setWorkflowMode('inspection')}><strong>Ø³Ù„Ø³Ù„Ù‡â€ŒÙ…Ø±Ø§ØªØ¨ Ø¨Ø§Ø²Ø±Ø³ÛŒ</strong><span>Ø¨Ø§Ø²Ø±Ø³ â† Ø³Ø±Ø¨Ø§Ø²Ø±Ø³ â† Ø³Ø±Ø¨Ø§Ø²Ø±Ø³ Ø§Ø±Ø´Ø¯ â† Ø±Ø¦ÛŒØ³ Ø§Ø¯Ø§Ø±Ù‡</span></button>
          <button type="button" className={'kh-mode '+(workflowMode==='administrative'?'chosen':'')} onClick={()=>setWorkflowMode('administrative')}><strong>Ø³Ù„Ø³Ù„Ù‡â€ŒÙ…Ø±Ø§ØªØ¨ Ø§Ø¯Ø§Ø±ÛŒ</strong><span>Ù…Ø³Ø¦ÙˆÙ„ Ø§Ø®ØªÛŒØ§Ø±ÛŒ Ùˆ Ù…Ø±Ø§Ø­Ù„ Ù‚Ø§Ø¨Ù„ Ø§Ù†ØªØ®Ø§Ø¨</span></button>
        </div>
        {workflowMode==='inspection'&&<div className="kh-workflow-fields"><label>Ø³Ø±Ø¨Ø§Ø²Ø±Ø³ Ù…Ø³Ø¦ÙˆÙ„ Ù…Ù†Ø·Ù‚Ù‡ (Ø§Ù„Ø²Ø§Ù…ÛŒ)</label>
          <select className="input" value={senior} onChange={e=>setSenior(e.target.value)}><option value="">Ø§Ù†ØªØ®Ø§Ø¨ Ø³Ø±Ø¨Ø§Ø²Ø±Ø³ ÙØ¹Ø§Ù„</option>{seniorUsers.map(u=><option key={u.id} value={u.id}>{userName(u.id)} â€” {u.role_title}</option>)}</select>
          <label>Ø¨Ø§Ø²Ø±Ø³ ÛŒØ§ Ø¨Ø§Ø²Ø±Ø³Ø§Ù† Ù…Ø³Ø¦ÙˆÙ„ (Ø­Ø¯Ø§Ù‚Ù„ ÛŒÚ© Ù†ÙØ±)</label>
          <input className="input" aria-label="Ø¬Ø³ØªØ¬ÙˆÛŒ Ø¨Ø§Ø²Ø±Ø³" placeholder="Ø¬Ø³ØªØ¬ÙˆÛŒ Ù†Ø§Ù… Ø¨Ø§Ø²Ø±Ø³..." value={workflowQuery} onChange={e=>setWorkflowQuery(e.target.value)}/>
          <div className="kh-workflow-people">{inspectorUsers.filter(u=>!workflowQuery||[u.first_name,u.last_name,u.username].join(' ').toLocaleLowerCase().includes(workflowQuery.toLocaleLowerCase())).map(u=><label key={u.id}><input type="checkbox" checked={inspectors.includes(+u.id)} onChange={e=>setInspectors(current=>e.target.checked?[...current,+u.id]:current.filter(id=>id!==+u.id))}/>{userName(u.id)} <small>{u.role_title}</small></label>)}</div>
          <p className="muted">Ù¾Ø³ Ø§Ø² ØªØ£ÛŒÛŒØ¯ Ø¨Ø§Ø²Ø±Ø³ Ø§ØµÙ„ÛŒØŒ Ø¯Ø±Ø®ÙˆØ§Ø³Øª Ø¨Ù‡ Ø³Ø±Ø¨Ø§Ø²Ø±Ø³ Ù…Ù†Ø·Ù‚Ù‡ØŒ Ø³Ø±Ø¨Ø§Ø²Ø±Ø³ Ø§Ø±Ø´Ø¯ Ùˆ Ø±Ø¦ÛŒØ³ Ø§Ø¯Ø§Ø±Ù‡ Ù…ÛŒâ€ŒØ±ÙˆØ¯. Ø³Ø§ÛŒØ± Ø¨Ø§Ø²Ø±Ø³Ø§Ù† Ù‡Ù…â€ŒØ²Ù…Ø§Ù† Ù…Ø¬Ø¨ÙˆØ± Ø¨Ù‡ ØªØ£ÛŒÛŒØ¯ Ù†ÛŒØ³ØªÙ†Ø¯.</p>
        </div>}
        {workflowMode==='administrative'&&<div className="kh-workflow-fields"><label>Ù…Ø³Ø¦ÙˆÙ„ Ø§ÙˆÙ„ÛŒÙ‡ Ø¯Ø±Ø®ÙˆØ§Ø³Øª (Ø§Ø®ØªÛŒØ§Ø±ÛŒ)</label>
          <input className="input" aria-label="Ø¬Ø³ØªØ¬ÙˆÛŒ Ù…Ø³Ø¦ÙˆÙ„ Ø§Ø¯Ø§Ø±ÛŒ" placeholder="Ø¬Ø³ØªØ¬ÙˆÛŒ Ù†Ø§Ù… ÛŒØ§ Ù†Ø§Ù… Ú©Ø§Ø±Ø¨Ø±ÛŒ..." value={workflowQuery} onChange={e=>setWorkflowQuery(e.target.value)}/>
          <select className="input" value={adminReviewer} onChange={e=>setAdminReviewer(e.target.value)}><option value="">Ø¨Ø¯ÙˆÙ† Ù…Ø³Ø¦ÙˆÙ„ Ø§ÙˆÙ„ÛŒÙ‡</option>{users.filter(u=>!workflowQuery||[u.first_name,u.last_name,u.username,u.role_title].join(' ').toLocaleLowerCase().includes(workflowQuery.toLocaleLowerCase())||String(u.id)===adminReviewer).map(u=><option value={u.id} key={u.id}>{userName(u.id)} â€” {u.role_title}</option>)}</select>
          <label className="kh-check"><input type="checkbox" checked={toChief} onChange={e=>setToChief(e.target.checked)}/> Ø§Ø±Ø¬Ø§Ø¹ Ø¨Ù‡ Ø³Ø±Ø¨Ø§Ø²Ø±Ø³ Ø§Ø±Ø´Ø¯</label>
          <label className="kh-check"><input type="checkbox" checked={toHead} onChange={e=>setToHead(e.target.checked)}/> Ø§Ø±Ø¬Ø§Ø¹ Ø¨Ù‡ Ø±Ø¦ÛŒØ³ Ø§Ø¯Ø§Ø±Ù‡ Ø¨Ø§Ø²Ø±Ø³ÛŒ</label>
          <p className="muted">Ø§Ú¯Ø± Ù…Ø³Ø¦ÙˆÙ„ Ø§ÙˆÙ„ÛŒÙ‡ Ù…Ø´Ø®Øµ Ø´ÙˆØ¯ØŒ Ø¯Ø±Ø®ÙˆØ§Ø³Øª Ø§Ø¨ØªØ¯Ø§ Ø¨Ù‡ Ø§Ùˆ Ù…ÛŒâ€ŒØ±Ø³Ø¯Ø› Ø³Ù¾Ø³ ÙÙ‚Ø· Ù…Ø±Ø§Ø­Ù„ Ø§Ù†ØªØ®Ø§Ø¨â€ŒØ´Ø¯Ù‡ Ø§Ø¬Ø±Ø§ Ù…ÛŒâ€ŒØ´ÙˆÙ†Ø¯. Ø­Ø¯Ø§Ù‚Ù„ ÛŒÚ© Ù…Ø±Ø­Ù„Ù‡ Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª.</p>
        </div>}
        <div className="kh-workflow-footer"><span className={workflowValid?'kh-valid':'kh-invalid'}>{workflowValid?'Ù¾ÛŒÚ©Ø±Ø¨Ù†Ø¯ÛŒ Ø§ÙˆÙ„ÛŒÙ‡ ØªÚ©Ù…ÛŒÙ„ Ø§Ø³Øª':'ØªØ¹ÛŒÛŒÙ† Ù†ÙˆØ¹ Ùˆ Ù…Ø³Ø¦ÙˆÙ„Ø§Ù† Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª'}</span><button className="btn p" disabled={busy||!workflowValid||(!leadership.id&&!nz.trim())} onClick={saveLeaders}>Ø°Ø®ÛŒØ±Ù‡ Ùˆ ÙØ¹Ø§Ù„â€ŒØ³Ø§Ø²ÛŒ Ø³Ù„Ø³Ù„Ù‡â€ŒÙ…Ø±Ø§ØªØ¨</button></div>
        {error&&<p role="alert" style={{color:'var(--danger)'}}>{error}</p>}
      </div>
    </Modal>}
    {editing&&<Modal title="ÙˆÛŒØ±Ø§ÛŒØ´ Ù…Ù†Ø·Ù‚Ù‡" onClose={()=>{if(!busy)setEditing(null);}}><label>Ù†Ø§Ù… Ù…Ù†Ø·Ù‚Ù‡</label><input className="input" maxLength={150} value={editName} onChange={event=>setEditName(event.target.value)}/><label>Ù…Ù†Ø·Ù‚Ù‡ ÙˆØ§Ù„Ø¯</label><select aria-label="Ù…Ù†Ø·Ù‚Ù‡ ÙˆØ§Ù„Ø¯" className="input" value={editParent} onChange={event=>setEditParent(event.target.value)}><option value="">Ù…Ù†Ø·Ù‚Ù‡ Ù…Ø³ØªÙ‚Ù„ (Ø¨Ø¯ÙˆÙ† ÙˆØ§Ù„Ø¯)</option>{ordered.filter(zone=>!isDescendant(zone,editing.id)).map(zone=><option key={zone.id} value={zone.id}>{pathFor(zone)}</option>)}</select>{error&&<p role="alert" style={{color:"var(--danger)"}}>{error}</p>}<button className="btn p" disabled={busy||!editName.trim()} onClick={saveZone}>Ø°Ø®ÛŒØ±Ù‡Ù” Ù…Ù†Ø·Ù‚Ù‡</button></Modal>}
    </div>);
}

function OrgChart(){
  const [data,setData]=useState({users:[],edges:[],default_edges:[],zones:[]});
  const [mode,setMode]=useState("regional"); const [zoneFilter,setZoneFilter]=useState(()=>{try{const storage=window.sessionStorage;if(!storage)return "";const selected=storage.getItem("kh-org-chart-focus-zone")||"";storage.removeItem("kh-org-chart-focus-zone");return selected;}catch(_){return "";}}); const [error,setError]=useState("");
  const [expanded,setExpanded]=useState(()=>new Set());
  const [zoom,setZoom]=useState(1); const [pan,setPan]=useState({x:30,y:25});
  const [dragPan,setDragPan]=useState(null); const [dragUser,setDragUser]=useState(null); const [over,setOver]=useState(null);
  const [multiUser,setMultiUser]=useState(null); const [query,setQuery]=useState(""); const [fitKey,setFitKey]=useState(0);
  const viewport=useRef(null);
  const lastCanvas=useRef({w:0,h:0});
  const reload=()=>db.orgChart().then(next=>{setError("");setData({users:(next.users||[]).filter(u=>Number(u.is_active)===1),edges:next.edges||[],default_edges:next.default_edges||[],zones:next.zones||[]});}).catch(failure=>setError(failure.message||'Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒ Ú†Ø§Ø±Øª Ø§Ù†Ø¬Ø§Ù… Ù†Ø´Ø¯.'));
  useEffect(()=>{reload()},[]);
  useEffect(()=>{
    const synchronized=e=>{if(e?.detail?.zone_id){setZoneFilter(String(e.detail.zone_id));setMode("regional");setExpanded(new Set());}reload();};
    window.addEventListener("khatyar:regional-chart-synchronized",synchronized);
    return()=>window.removeEventListener("khatyar:regional-chart-synchronized",synchronized);
  },[]);
  const users=data.users, edges=mode==="regional"?data.default_edges:data.edges;
  const byId=Object.fromEntries(users.map(u=>[+u.id,u]));
  const parentMap={},childMap={};
  edges.forEach(edge=>{const user=+edge.user_id,manager=+edge.manager_id;if(user===manager||!byId[user]||!byId[manager])return;(parentMap[user]||(parentMap[user]=new Set())).add(manager);(childMap[manager]||(childMap[manager]=new Set())).add(user);});
  const parents=id=>[...(parentMap[+id]||[])];
  const children=id=>[...(childMap[+id]||[])];
  const naturalRoots=users.filter(u=>parents(u.id).length===0).map(u=>+u.id);
  // Ú¯Ø±Ø§Ù Ø³Ø§Ø²Ù…Ø§Ù†ÛŒ Ù…Ù…Ú©Ù† Ø§Ø³Øª Ú†Ù†Ø¯ÙˆØ§Ù„Ø¯ÛŒØŒ Ø¯Ø§Ø±Ø§ÛŒ Ú†Ø±Ø®Ù‡Ù” Ø¯Ø§Ø¯Ù‡â€ŒØ§ÛŒ ÛŒØ§ Ø¨Ø®Ø´â€ŒÙ‡Ø§ÛŒ Ø¬Ø¯Ø§Ø§ÙØªØ§Ø¯Ù‡ Ø¨Ø§Ø´Ø¯.
  // Ø¨Ø±Ø§ÛŒ Ø¬Ù„ÙˆÚ¯ÛŒØ±ÛŒ Ø§Ø² Ø®Ø§Ù„ÛŒâ€ŒØ´Ø¯Ù† Ú†Ø§Ø±ØªØŒ Ù‡Ù…Ù‡Ù” Ù…Ø¤Ù„ÙÙ‡â€ŒÙ‡Ø§ ÛŒÚ© Ø±ÛŒØ´Ù‡Ù” Ù†Ù…Ø§ÛŒØ´ÛŒ Ø§Ù…Ù† Ø¯Ø±ÛŒØ§ÙØª Ù…ÛŒâ€ŒÚ©Ù†Ù†Ø¯.
  const roots=(()=>{
    const out=[...naturalRoots], seen=new Set(), q=[...naturalRoots];
    while(q.length){const id=q.shift();if(seen.has(id))continue;seen.add(id);children(id).forEach(c=>{if(!seen.has(c))q.push(c)});}
    users.forEach(u=>{const id=+u.id;if(!seen.has(id)){out.push(id);q.push(id);while(q.length){const x=q.shift();if(seen.has(x))continue;seen.add(x);children(x).forEach(c=>{if(!seen.has(c))q.push(c)});}}});
    return [...new Set(out)];
  })();
  const visible=(()=>{ const out=new Set(roots), q=[...roots]; while(q.length){const id=q.shift(); if(!expanded.has(id))continue; children(id).forEach(c=>{if(!out.has(c)){out.add(c);q.push(c)}})} return out; })();
  // A zone filter must include all descendants and explicitly assigned zone
  // inspectors/seniors, even if their home zone is different.
  const scopedZones=new Set();
  if(zoneFilter&&zoneFilter!=="none"){
    scopedZones.add(+zoneFilter);
    let added=true;
    while(added){added=false;data.zones.forEach(z=>{if(scopedZones.has(+z.parent_id)&&!scopedZones.has(+z.id)){scopedZones.add(+z.id);added=true;}});}
  }
  const scopedLeaders=new Set();
  if(scopedZones.size)data.zones.forEach(z=>{if(!scopedZones.has(+z.id))return;
    if(+z.senior_user_id)scopedLeaders.add(+z.senior_user_id);
    (z.inspector_ids||[]).forEach(id=>scopedLeaders.add(+id));
  });
  const filtered=query.trim()||zoneFilter!==""?new Set(users.filter(user=>(!query.trim()||((user.first_name||'')+' '+(user.last_name||'')+' '+(user.role_title||'')+' '+(user.zone_name||'')).includes(query.trim()))&&(zoneFilter===""||(zoneFilter==="none"?!user.zone_id:scopedZones.has(+user.zone_id)||scopedLeaders.has(+user.id)))).map(user=>+user.id)):null;
  if(filtered){ [...filtered].forEach(id=>{ let q=[id],seen=new Set(); while(q.length){let x=q.shift(); parents(x).forEach(p=>{if(!seen.has(p)){seen.add(p);filtered.add(p);q.push(p)}})} }); }
  const shown=filtered?[...filtered].filter(id=>byId[id]):[...visible];
  const shownSet=new Set(shown);
  const level={};
  if(mode==="regional"){
    const incoming=Object.fromEntries(shown.map(id=>[id,parents(id).filter(parent=>shownSet.has(parent)).length]));
    const pending=shown.filter(id=>incoming[id]===0);
    shown.forEach(id=>level[id]=0);
    while(pending.length){const manager=pending.shift();children(manager).filter(child=>shownSet.has(child)).forEach(child=>{level[child]=Math.max(level[child],level[manager]+1);incoming[child]-=1;if(incoming[child]===0)pending.push(child);});}
  }else{
    const pending=roots.filter(id=>shownSet.has(id));pending.forEach(id=>level[id]=0);
    while(pending.length){const manager=pending.shift();children(manager).filter(child=>shownSet.has(child)).forEach(child=>{if(level[child]===undefined){level[child]=level[manager]+1;pending.push(child);}});}
    shown.forEach(id=>{if(level[id]===undefined)level[id]=0;});
  }
  const groups={}; shown.forEach(id=>(groups[level[id]]||(groups[level[id]]=[])).push(id));
  Object.values(groups).forEach(a=>a.sort((a,b)=>((byId[a].zone_name||'')+(byId[a].role_title||'')+(byId[a].last_name||'')).localeCompare((byId[b].zone_name||'')+(byId[b].role_title||'')+(byId[b].last_name||''),'fa')));
  const cardW=205,cardH=124,gapX=30,gapY=62,pad=45,maxPerRow=8; const pos={};
  const levels=Object.keys(groups).map(Number).sort((a,b)=>a-b);
  const canvasW=Math.max(900,pad*2+maxPerRow*cardW+(maxPerRow-1)*gapX);
  let cursorY=pad;
  levels.forEach(l=>{
    const items=groups[l], rows=[]; for(let i=0;i<items.length;i+=maxPerRow)rows.push(items.slice(i,i+maxPerRow));
    rows.forEach(row=>{const w=row.length*cardW+(row.length-1)*gapX;row.forEach((id,i)=>pos[id]={x:(canvasW-w)/2+i*(cardW+gapX),y:cursorY});cursorY+=cardH+gapY;});
    cursorY+=18;
  });
  const canvasH=Math.max(420,cursorY+pad);
  const setMgr=async(uid,mid)=>{try{await db.setOrg(uid,{manager_id:mid||null});reload();}catch(failure){setError(failure.message||'Ø°Ø®ÛŒØ±Ù‡ Ø§Ø±ØªØ¨Ø§Ø· Ø§Ù†Ø¬Ø§Ù… Ù†Ø´Ø¯.');}};
  const onUserDrop=async(target)=>{if(mode!=="saved")return;const d=dragUser;setDragUser(null);setOver(null);if(!d||d.id===target.id)return; if(parents(target.id).includes(+d.id)){alert('Ø§ÛŒÙ† Ø§Ø±ØªØ¨Ø§Ø· Ø¨Ø§Ø¹Ø« Ø§ÛŒØ¬Ø§Ø¯ Ú†Ø±Ø®Ù‡ Ù…ÛŒâ€ŒØ´ÙˆØ¯.');return;} await setMgr(d.id,target.id)};
  const centerAt=(z=zoom)=>{const el=viewport.current;if(!el)return;setPan({x:(el.clientWidth-canvasW*z)/2,y:Math.max(18,(el.clientHeight-canvasH*z)/2)});};
  const fit=()=>{const el=viewport.current;if(!el)return;const z=Math.min((el.clientWidth-36)/canvasW,(el.clientHeight-36)/canvasH,1.25);const nz=Math.max(.06,z);setZoom(nz);setPan({x:(el.clientWidth-canvasW*nz)/2,y:Math.max(18,(el.clientHeight-canvasH*nz)/2)});};
  const reset=()=>{setZoom(1);requestAnimationFrame(()=>centerAt(1))};
  const toggle=id=>setExpanded(s=>{const n=new Set(s);n.has(id)?n.delete(id):n.add(id);return n});
  useEffect(()=>{const el=viewport.current;if(!el)return;const prev=lastCanvas.current;if(prev.w&&prev.h&&(prev.w!==canvasW||prev.h!==canvasH)){setPan(p=>({x:p.x-(canvasW-prev.w)*zoom/2,y:p.y-(canvasH-prev.h)*zoom/2}));}lastCanvas.current={w:canvasW,h:canvasH};},[canvasW,canvasH]);
  const printChart=()=>{const node=document.querySelector('.org-canvas');if(!node)return;const w=window.open('','_org_print','width=1200,height=900');if(!w){alert('Ø§Ø¬Ø§Ø²Ù‡Ù” Ø¨Ø§Ø² Ø´Ø¯Ù† Ù¾Ù†Ø¬Ø±Ù‡ Ú†Ø§Ù¾ Ø±Ø§ ÙØ¹Ø§Ù„ Ú©Ù†ÛŒØ¯.');return;}const styles=[...document.querySelectorAll('link[rel="stylesheet"],style')].map(x=>x.outerHTML).join('');const html=node.outerHTML;w.document.write(`<html dir="rtl"><head><meta charset="utf-8"><title>Ú†Ø§Ù¾ Ú†Ø§Ø±Øª Ø³Ø§Ø²Ù…Ø§Ù†ÛŒ</title>${styles}<style>@page{size:A4 landscape;margin:5mm}html,body{width:287mm;height:200mm;margin:0;padding:0;overflow:hidden;background:#fff!important}.print-page{width:277mm;height:190mm;display:flex;flex-direction:column;align-items:center;justify-content:flex-start}.title{text-align:center;font-size:15px;font-weight:bold;height:10mm;line-height:10mm}.chart-fit{width:277mm;height:180mm;position:relative;overflow:hidden;display:flex;align-items:flex-start;justify-content:center}.org-canvas{position:relative!important;margin:0!important;transform-origin:top center!important}.org-canvas button{display:none!important}</style></head><body><div class="print-page"><div class="title">Ú†Ø§Ø±Øª Ø³Ø§Ø²Ù…Ø§Ù†ÛŒ Ù†ÛŒØ±ÙˆÙ‡Ø§</div><div class="chart-fit">${html}</div></div><script>window.onload=()=>setTimeout(()=>{const n=document.querySelector('.org-canvas'),box=document.querySelector('.chart-fit');if(n&&box){n.style.transform='none';const sw=Math.max(n.scrollWidth,n.offsetWidth,1),sh=Math.max(n.scrollHeight,n.offsetHeight,1);const sc=Math.min(box.clientWidth/sw,box.clientHeight/sh,1);n.style.transform='scale('+sc+')';n.style.transformOrigin='top center';n.style.flex='0 0 '+sw+'px';}setTimeout(()=>window.print(),250)},350)<\/script></body></html>`);w.document.close();};
  const expandAll=()=>{setExpanded(new Set(users.map(u=>+u.id)));setFitKey(k=>k+1)}; const collapseAll=()=>{setExpanded(new Set());setFitKey(k=>k+1)};
  useEffect(()=>{if(fitKey){const t=setTimeout(fit,40);return()=>clearTimeout(t)}},[fitKey,canvasW,canvasH]);
  useEffect(()=>{
    const el=viewport.current;if(!el)return;
    const wheel=e=>{
      e.preventDefault();
      const rect=el.getBoundingClientRect(),mx=e.clientX-rect.left,my=e.clientY-rect.top;
      setZoom(current=>{
        const nz=Math.max(.06,Math.min(2.2,current*(e.deltaY<0?1.1:.9)));
        setPan(p=>({x:mx-(mx-p.x)*(nz/current),y:my-(my-p.y)*(nz/current)}));
        return nz;
      });
    };
    el.addEventListener('wheel',wheel,{passive:false});
    return()=>el.removeEventListener('wheel',wheel);
  },[]);
  return(<div className="panel admin-workspace-page" style={{padding:0,overflow:"hidden"}}>
    <div style={{padding:"16px 18px 12px",borderBottom:"1px solid var(--line)",background:"linear-gradient(180deg,var(--card),rgba(13,122,95,.035))"}}>
      <div className="row" style={{justifyContent:"space-between",gap:10,flexWrap:"wrap"}}><div><h3 style={{margin:0}}>Ú†Ø§Ø±Øª Ø³Ø§Ø²Ù…Ø§Ù†ÛŒ Ù†ÛŒØ±ÙˆÙ‡Ø§</h3><p className="muted" style={{margin:"5px 0 0",fontSize:12}}>Ú†Ø§Ø±Øª Ù¾ÛŒØ´â€ŒÙØ±Ø¶ Ø§Ø² Ù…Ù†Ø·Ù‚Ù‡ Ùˆ Ø³Ù…Øª Ù†ÛŒØ±ÙˆÙ‡Ø§ Ø³Ø§Ø®ØªÙ‡ Ù…ÛŒâ€ŒØ´ÙˆØ¯. Ú¯Ø´Øªâ€ŒÙ‡Ø§ÛŒ Ù…ÙˆØªÙˆØ±ÛŒ Ù…Ø³ØªÙ‚ÛŒÙ…Ø§Ù‹ Ø²ÛŒØ± Ù†Ø¸Ø± Ø³Ø±Ø¨Ø§Ø²Ø±Ø³ Ø§Ø±Ø´Ø¯ Ù‡Ø³ØªÙ†Ø¯. Ø¨Ø±Ø§ÛŒ ÙˆÛŒØ±Ø§ÛŒØ´ Ø§Ø±ØªØ¨Ø§Ø·â€ŒÙ‡Ø§ÛŒ Ø¯Ø³ØªÛŒØŒ Ù†Ù…Ø§ÛŒ Â«Ø±ÙˆØ§Ø¨Ø· Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡Â» Ø±Ø§ Ø§Ù†ØªØ®Ø§Ø¨ Ú©Ù†ÛŒØ¯. Ø¨Ø§ + Ù‡Ø± Ø´Ø§Ø®Ù‡ Ø±Ø§ Ø¨Ø§Ø² Ú©Ù†ÛŒØ¯.</p></div>
      <div className="row" style={{gap:6,flexWrap:"wrap"}}><button className="btn g" disabled={!!filtered} onClick={collapseAll}>Ø¨Ø³ØªÙ† Ù‡Ù…Ù‡</button><button className="btn g" disabled={!!filtered} onClick={expandAll}>Ø¨Ø§Ø²Ú©Ø±Ø¯Ù† Ù‡Ù…Ù‡</button><button className="btn g" onClick={fit}>Ø¬Ø§ Ø¯Ø§Ø¯Ù† Ø¯Ø± ØµÙØ­Ù‡</button><button className="btn g" onClick={()=>centerAt()}>Ù…Ø±Ú©Ø² Ú©Ø±Ø¯Ù†</button><button className="btn p" onClick={printChart}>ğŸ–¨ Ú†Ø§Ù¾ Ú†Ø§Ø±Øª</button></div></div>
      <div className="row" style={{gap:8,marginTop:12,flexWrap:"wrap"}}>
        <select className="input" style={{maxWidth:220}} aria-label="Ù†ÙˆØ¹ Ú†Ø§Ø±Øª" value={mode} onChange={event=>{setMode(event.target.value);setExpanded(new Set());}}><option value="regional">Ù¾ÛŒØ´â€ŒÙØ±Ø¶ Ù…Ù†Ø·Ù‚Ù‡â€ŒØ¨Ù†Ø¯ÛŒ</option><option value="saved">Ø±ÙˆØ§Ø¨Ø· Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡</option></select>
        <select className="input" style={{maxWidth:220}} aria-label="Ù…Ù†Ø·Ù‚Ù‡ Ú†Ø§Ø±Øª" value={zoneFilter} onChange={event=>setZoneFilter(event.target.value)}><option value="">Ù‡Ù…Ù‡Ù” Ù…Ù†Ø§Ø·Ù‚</option><option value="none">Ø¨Ø¯ÙˆÙ† Ù…Ù†Ø·Ù‚Ù‡</option>{data.zones.map(zone=><option key={zone.id} value={zone.id}>{zone.name}</option>)}</select>
        <input className="input" style={{maxWidth:280}} placeholder="Ø¬Ø³ØªØ¬ÙˆÛŒ Ù†Ø§Ù… ÛŒØ§ Ø³Ù…Øªâ€¦" value={query} onChange={e=>setQuery(e.target.value)}/>
        <button className="btn g" onClick={reload}>ØªØ§Ø²Ù‡â€ŒØ³Ø§Ø²ÛŒ</button>
        <button className="btn g" title="Ø¨Ø²Ø±Ú¯â€ŒÙ†Ù…Ø§ÛŒÛŒ" onClick={()=>setZoom(z=>Math.min(2.2,z+.15))}>ï¼‹</button><button className="btn g" title="Ú©ÙˆÚ†Ú©â€ŒÙ†Ù…Ø§ÛŒÛŒ" onClick={()=>setZoom(z=>Math.max(.06,z-.15))}>âˆ’</button><button className="btn g" onClick={reset}>Û±Û°Û°Ùª</button>
        <span className="muted" style={{fontSize:12}}>Ø¨Ø²Ø±Ú¯â€ŒÙ†Ù…Ø§ÛŒÛŒ: {fa(Math.round(zoom*100))}Ùª Â· {fa(shown.length)} Ù†ÙØ±</span>
        {filtered&&<span className="muted" style={{fontSize:11}}>Ø¯Ø± Ø­Ø§Ù„Øª ÙÛŒÙ„ØªØ±ØŒ Ù†ØªØ§ÛŒØ¬ Ùˆ Ø¨Ø§Ù„Ø§Ø¯Ø³Øªâ€ŒÙ‡Ø§ Ø¨Ù‡â€ŒØµÙˆØ±Øª Ú©Ø§Ù…Ù„ Ù†Ù…Ø§ÛŒØ´ Ø¯Ø§Ø¯Ù‡ Ù…ÛŒâ€ŒØ´ÙˆÙ†Ø¯.</span>}
      </div>
      {error&&<p role="alert" style={{color:"var(--danger)"}}>{error}</p>}
    </div>
    <div ref={viewport} onMouseDown={e=>{if(e.target===e.currentTarget||e.target.closest('.org-canvas'))setDragPan({x:e.clientX-pan.x,y:e.clientY-pan.y})}} onMouseMove={e=>{if(dragPan)setPan({x:e.clientX-dragPan.x,y:e.clientY-dragPan.y})}} onMouseUp={()=>setDragPan(null)} onMouseLeave={()=>setDragPan(null)}
      style={{height:"calc(100vh - 245px)",minHeight:520,overflow:"hidden",position:"relative",cursor:dragPan?"grabbing":"grab",backgroundImage:"radial-gradient(var(--line) 1px, transparent 1px)",backgroundSize:"22px 22px",userSelect:"none"}}>
      <div className="org-canvas" style={{position:"absolute",width:canvasW,height:canvasH,transform:`translate(${pan.x}px,${pan.y}px) scale(${zoom})`,transformOrigin:"0 0"}}>
        <svg width={canvasW} height={canvasH} style={{position:"absolute",inset:0,overflow:"visible",pointerEvents:"none"}}>
          <defs><marker id="orgArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="var(--brand)"/></marker></defs>
          {edges.filter(e=>pos[+e.manager_id]&&pos[+e.user_id]).map((e,i)=>{const a=pos[+e.manager_id],b=pos[+e.user_id],x1=a.x+cardW/2,y1=a.y+cardH,x2=b.x+cardW/2,y2=b.y,mid=(y1+y2)/2;return <path key={i} d={`M${x1},${y1} C${x1},${mid} ${x2},${mid} ${x2},${y2}`} fill="none" stroke={e.primary?"var(--brand)":"var(--muted)"} strokeWidth={e.primary?2.4:1.7} strokeDasharray={e.primary?"":"6 5"} opacity={.8} markerEnd="url(#orgArrow)"/>})}
        </svg>
        {shown.map(id=>{const u=byId[id],p=pos[id],kids=children(id),isOpen=expanded.has(id),parentCount=parents(id).length;return <div key={id} draggable={mode==="saved"} onDragStart={e=>{e.stopPropagation();setDragUser(u)}} onDragOver={e=>{if(mode!=="saved")return;e.preventDefault();e.stopPropagation();setOver(id)}} onDragLeave={()=>setOver(null)} onDrop={e=>{e.preventDefault();e.stopPropagation();onUserDrop(u)}}
          style={{position:"absolute",left:p.x,top:p.y,width:cardW,height:cardH,border:`${over===id?2:1}px solid ${over===id?'var(--brand)':'var(--line)'}`,borderRadius:16,background:"var(--card)",boxShadow:"0 6px 18px rgba(15,27,45,.10)",padding:"11px 12px",cursor:"grab",display:"flex",flexDirection:"column",justifyContent:"space-between"}}>
          <div className="row" style={{gap:8,alignItems:"flex-start"}}><div style={{width:38,height:38,borderRadius:12,background:"var(--brand-soft)",display:"grid",placeItems:"center",fontWeight:800,color:"var(--brand)"}}>{(u.first_name||'?').charAt(0)}</div><div style={{minWidth:0,flex:1}}><b style={{display:"block",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{u.first_name} {u.last_name}</b><small className="muted" style={{display:"block",marginTop:3,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{u.role_title||'Ø¨Ø¯ÙˆÙ† Ø³Ù…Øª'}</small></div>
          {kids.length>0&&!filtered&&<button className="btn g" onClick={e=>{e.stopPropagation();toggle(id)}} style={{padding:0,width:28,height:28,borderRadius:9,fontSize:18,lineHeight:1}} title={isOpen?'Ø¨Ø³ØªÙ† Ø²ÛŒØ±Ù…Ø¬Ù…ÙˆØ¹Ù‡â€ŒÙ‡Ø§':'Ù†Ù…Ø§ÛŒØ´ Ø²ÛŒØ±Ù…Ø¬Ù…ÙˆØ¹Ù‡â€ŒÙ‡Ø§'}>{isOpen?'âˆ’':'+'}</button>}</div>
          <small className="muted" style={{fontSize:11}}>{u.zone_name||'Ø¨Ø¯ÙˆÙ† Ù…Ù†Ø·Ù‚Ù‡'}</small>
          <div className="row" style={{justifyContent:"space-between",gap:5}}><span className="muted" style={{fontSize:10.5}}>{kids.length?fa(kids.length)+' Ø²ÛŒØ±Ù…Ø¬Ù…ÙˆØ¹Ù‡':'Ø¨Ø¯ÙˆÙ† Ø²ÛŒØ±Ù…Ø¬Ù…ÙˆØ¹Ù‡'}{parentCount>1?' Â· '+fa(parentCount)+' Ù…Ø³Ø¦ÙˆÙ„':''}</span>{mode==="saved"&&<button className="btn g" style={{padding:"3px 7px",fontSize:10.5}} onClick={e=>{e.stopPropagation();setMultiUser(u)}}>ØªÙ†Ø¸ÛŒÙ… Ø§Ø±ØªØ¨Ø§Ø·â€ŒÙ‡Ø§</button>}</div>
        </div>})}
      </div>
      {!shown.length&&<div style={{position:"absolute",inset:0,display:"grid",placeItems:"center"}}><div className="muted">Ù†ØªÛŒØ¬Ù‡â€ŒØ§ÛŒ Ø¨Ø±Ø§ÛŒ Ù†Ù…Ø§ÛŒØ´ ÙˆØ¬ÙˆØ¯ Ù†Ø¯Ø§Ø±Ø¯.</div></div>}
    </div>
    {multiUser&&<ManagersEditor user={multiUser} users={users} onClose={()=>{setMultiUser(null);reload();}}/>}
  </div>);
}

// ÙˆÛŒØ±Ø§ÛŒØ´ Ú†Ù†Ø¯ Ù…Ù‚Ø§Ù… Ø¨Ø§Ù„Ø§Ø³Ø±ÛŒ Ø¨Ø±Ø§ÛŒ ÛŒÚ© Ù†ÛŒØ±Ùˆ
function ManagersEditor({user,users,onClose}){
  const [sel,setSel]=useState([]); const [q,setQ]=useState("");
  useEffect(()=>{ db.userManagers(user.id).then(ids=>setSel(ids||[])).catch(()=>{}); },[]);
  const toggle=(id)=>setSel(s=>s.includes(id)?s.filter(x=>x!==id):[...s,id]);
  const save=async()=>{ await db.setUserManagers(user.id, sel); alert("Ù…Ù‚Ø§Ù…â€ŒÙ‡Ø§ÛŒ Ø¨Ø§Ù„Ø§Ø³Ø±ÛŒ Ø°Ø®ÛŒØ±Ù‡ Ø´Ø¯."); onClose(); };
  const cand=users.filter(m=>m.id!==user.id && (!q.trim() || (m.first_name+" "+m.last_name).includes(q.trim()) || (m.role_title||"").includes(q.trim())));
  return(<Modal title={`Ù…Ù‚Ø§Ù…â€ŒÙ‡Ø§ÛŒ Ø¨Ø§Ù„Ø§Ø³Ø±ÛŒ â€” ${user.first_name} ${user.last_name}`} onClose={onClose}>
    <p style={{fontSize:12,color:"var(--muted)",marginBottom:8}}>ÛŒÚ© Ù†ÛŒØ±Ùˆ Ù…ÛŒâ€ŒØªÙˆØ§Ù†Ø¯ Ú†Ù†Ø¯ Ù…Ù‚Ø§Ù… Ø¨Ø§Ù„Ø§Ø³Ø±ÛŒ Ø¯Ø§Ø´ØªÙ‡ Ø¨Ø§Ø´Ø¯ (Ù…Ø«Ù„Ø§Ù‹ ÛŒÚ© Ù†Ø§Ø¸Ø± Ø®Ø· Ø²ÛŒØ± Ù†Ø¸Ø± Ø¯Ùˆ ÛŒØ§ Ø³Ù‡ Ø¨Ø§Ø²Ø±Ø³). Ú¯Ø²Ø§Ø±Ø´â€ŒÙ‡Ø§ÛŒ Ø§ÛŒÙ† ÙØ±Ø¯ Ø¨Ø±Ø§ÛŒ Ù‡Ù…Ù‡Ù” Ù…Ù‚Ø§Ù…â€ŒÙ‡Ø§ÛŒ Ø§Ù†ØªØ®Ø§Ø¨â€ŒØ´Ø¯Ù‡ Ø§Ø±Ø³Ø§Ù„/Ø§Ø±Ø¬Ø§Ø¹ Ù…ÛŒâ€ŒØ´ÙˆØ¯.</p>
    <input className="input" placeholder="Ø¬Ø³ØªØ¬ÙˆÛŒ Ù†Ø§Ù… ÛŒØ§ Ø³Ù…Øªâ€¦" value={q} onChange={e=>setQ(e.target.value)} style={{marginBottom:8}}/>
    <div style={{maxHeight:300,overflow:"auto",border:"1px solid var(--line)",borderRadius:10}}>
      {cand.map(m=><label key={m.id} className="row" style={{gap:8,padding:"8px 12px",borderBottom:"1px solid var(--line)",cursor:"pointer"}}>
        <input type="checkbox" checked={sel.includes(m.id)} onChange={()=>toggle(m.id)}/>
        <span style={{flex:1}}>{m.first_name} {m.last_name}</span><span className="muted" style={{fontSize:11}}>{m.role_title}</span>
      </label>)}
    </div>
    <button className="btn p" style={{marginTop:12,width:"100%"}} onClick={save}>Ø°Ø®ÛŒØ±Ù‡Ù” Ù…Ù‚Ø§Ù…â€ŒÙ‡Ø§ÛŒ Ø¨Ø§Ù„Ø§Ø³Ø±ÛŒ ({fa(sel.length)})</button>
  </Modal>);
}

// ØªØ§Ø±ÛŒØ®Ú†Ù‡Ù” Ù¾ÛŒØ§Ù…Ú©â€ŒÙ‡Ø§ÛŒ ÛŒÚ© Ø±Ø§Ù†Ù†Ø¯Ù‡ (Ø¯Ø± Ø¬Ø²Ø¦ÛŒØ§Øª Ø±Ø§Ù†Ù†Ø¯Ù‡)
function DriverCultural({nid}){
  const [list,setList]=useState(null);
  useEffect(()=>{ if(nid) GET("/admin/driver-cultural?national_id="+nid).then(setList).catch(()=>setList([])); },[nid]);
  if(list===null)return <p className="muted">Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒâ€¦</p>;
  if(!list.length)return <p className="muted">ÙØ¹Ø§Ù„ÛŒØª ÙØ±Ù‡Ù†Ú¯ÛŒ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</p>;
  return <div>{list.map((c,i)=><div key={i} className="card-p" style={{display:"flex",justifyContent:"space-between",gap:8}}>
    <span><b>{c.type_title}</b>{c.place_title?(" â€” "+c.place_title):(c.location?(" â€” "+c.location):"")}{c.hours?(" Â· "+fa(c.hours)+" Ø³Ø§Ø¹Øª"):""}{c.note?(" â€” "+c.note):""}</span>
    <span style={{fontSize:11.5,color:"var(--muted)",whiteSpace:"nowrap"}}>{fa(c.activity_jdate)}{c.recorded_by_name?(" Â· "+c.recorded_by_name):""}</span>
  </div>)}</div>;
}

function DriverWelfare({nid}){
  const [list,setList]=useState(null);
  useEffect(()=>{ if(nid) GET("/admin/driver-welfare?national_id="+nid).then(setList).catch(()=>setList([])); },[nid]);
  if(list===null)return <p className="muted">Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒâ€¦</p>;
  if(!list.length)return <p className="muted">Ø±ÙØ§Ù‡ÛŒØªÛŒ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</p>;
  return <div>{list.map((w,i)=><div key={i} className="card-p" style={{display:"flex",justifyContent:"space-between",gap:8}}>
    <span><b>{w.item_title}</b>{w.count>1?(" Ã— "+fa(w.count)):""}{w.place_title?(" â€” "+w.place_title):""}{w.note?(" â€” "+w.note):""}</span>
    <span style={{fontSize:11.5,color:"var(--muted)",whiteSpace:"nowrap"}}>{fa(w.granted_jdate)}{w.granted_by_name?(" Â· "+w.granted_by_name):""}</span>
  </div>)}</div>;
}

function DriverSmsHistory({driverId}){
  const [rows,setRows]=useState(null);
  useEffect(()=>{ if(driverId) db.driverSms(driverId).then(setRows).catch(()=>setRows([])); },[driverId]);
  if(rows===null) return <p className="muted">Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒâ€¦</p>;
  if(!rows.length) return <p className="muted">Ù¾ÛŒØ§Ù…Ú©ÛŒ Ø¨Ø±Ø§ÛŒ Ø§ÛŒÙ† Ø±Ø§Ù†Ù†Ø¯Ù‡ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</p>;
  const dlv=(c)=>c==1?["ØªØ­ÙˆÛŒÙ„ Ø´Ø¯","b-ok"]:c==2?["ØªØ­ÙˆÛŒÙ„ Ù†Ø´Ø¯","b-no"]:c==null?["â€”","b-pending"]:["Ø¯Ø± ØµÙ","b-pending"];
  return <div>{rows.map(s=>{ const d=dlv(s.delivery_code); return(
    <div key={s.id} className="card-p" style={{marginBottom:6}}>
      <div className="row" style={{justifyContent:"space-between",flexWrap:"wrap",gap:6}}>
        <span style={{fontSize:11,color:"var(--muted)"}}>{fj(s.created_at)} {s.sender?("Â· "+s.sender):""}</span>
        <span className={"badge "+d[1]} style={{fontSize:10}}>{d[0]}</span>
      </div>
      <div style={{fontSize:12.5,marginTop:4}}>{s.body}</div>
    </div>); })}</div>;
}

function DriverPortraitThumbnail({url,name}){
  const holder=useRef(null);
  const [visible,setVisible]=useState(false);
  const [src,setSrc]=useState('');
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    const node=holder.current;
    if(!node)return;
    if(!('IntersectionObserver' in window)){setVisible(true);return;}
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){setVisible(true);observer.disconnect();}
    },{rootMargin:'160px'});
    observer.observe(node);
    return()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    if(!visible||!url)return;
    let active=true,objectUrl='';
    const controller=new AbortController();
    setSrc('');setFailed(false);
    fetch(url,{headers:tok(),cache:'no-store',signal:controller.signal})
      .then(response=>{if(!response.ok)throw Error('photo');return response.blob();})
      .then(blob=>{objectUrl=URL.createObjectURL(blob);if(active)setSrc(objectUrl);else URL.revokeObjectURL(objectUrl);})
      .catch(()=>{if(active)setFailed(true);});
    return()=>{active=false;controller.abort();if(objectUrl)URL.revokeObjectURL(objectUrl);};
  },[url,visible]);
  return <div ref={holder} style={{width:64,height:82,border:'1px solid var(--line)',borderRadius:10,overflow:'hidden',background:'var(--surface,#f3f6f5)',display:'flex',alignItems:'center',justifyContent:'center',margin:'auto'}}>
    {src?<img loading="lazy" decoding="async" src={src} alt={'ØªØµÙˆÛŒØ± Ù¾Ø±Ø³Ù†Ù„ÛŒ '+name} style={{width:'100%',height:'100%',objectFit:'cover'}}/>:<span className="muted" style={{fontSize:10,textAlign:'center',padding:4}}>{failed?'ØªØµÙˆÛŒØ± Ø¯Ø± Ø¯Ø³ØªØ±Ø³ Ù†ÛŒØ³Øª':'Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒâ€¦'}</span>}
  </div>;
}

function Drivers(){
  const [data,setData]=useState({rows:[],total:0,page:1,pages:1});
  const [f,setF]=useState({q:"",line:"",model:"",gender:"",driver_type:"",with_photo:""}); const [page,setPage]=useState(1); const [per,setPer]=useState(10);
  const [driverLines,setDriverLines]=useState([]); const [driverLinesError,setDriverLinesError]=useState(false);
  const [full,setFull]=useState(null); const [edit,setEdit]=useState(null);
  const [photoPreview,setPhotoPreview]=useState(null); const [photoBusy,setPhotoBusy]=useState(false);
  useEffect(()=>{
    if(!full?.photo){setPhotoPreview(null);return;}
    let alive=true;let url=null;
    fetch(full.photo,{headers:tok(),cache:'no-store'}).then(r=>{if(!r.ok)throw Error('photo');return r.blob();}).then(blob=>{url=URL.createObjectURL(blob);if(alive)setPhotoPreview(url);else URL.revokeObjectURL(url);}).catch(()=>{if(alive)setPhotoPreview(null);});
    return()=>{alive=false;if(url)URL.revokeObjectURL(url);};
  },[full?.photo]);
  const uploadPortrait=async(id,file)=>{
    if(!file)return;
    setPhotoBusy(true);
    try{
      const image=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(Error('Ø®ÙˆØ§Ù†Ø¯Ù† ØªØµÙˆÛŒØ± Ù…Ù…Ú©Ù† Ù†Ø´Ø¯.'));reader.onload=()=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('ØªØµÙˆÛŒØ± Ù…Ø¹ØªØ¨Ø± Ù†ÛŒØ³Øª.'));img.src=reader.result;};reader.readAsDataURL(file);});
      const ratio=Math.min(1,480/image.width,640/image.height);
      const canvas=document.createElement('canvas');canvas.width=Math.round(image.width*ratio);canvas.height=Math.round(image.height*ratio);
      const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,canvas.width,canvas.height);
      let data='';for(const q of [.35,.26,.18]){data=canvas.toDataURL('image/jpeg',q);if((data.length-data.indexOf(',')-1)*.75<=120*1024)break;}
      if((data.length-data.indexOf(',')-1)*.75>120*1024)throw Error('Ø­Ø¬Ù… Ø¹Ú©Ø³ Ù‡Ù†ÙˆØ² Ø¨ÛŒØ´ Ø§Ø² Û±Û²Û° Ú©ÛŒÙ„ÙˆØ¨Ø§ÛŒØª Ø§Ø³Øª.');
      await SEND('PUT','/admin/drivers/'+id+'/photo',{photo_data:data,confirmed:true});
      await showFull(id);load(page);
      alert('ØªØµÙˆÛŒØ± Ù¾Ø±Ø³Ù†Ù„ÛŒ Ø±Ø§Ù†Ù†Ø¯Ù‡ Ø¨Ø§ Ù…ÙˆÙÙ‚ÛŒØª Ø«Ø¨Øª Ø´Ø¯.');
    }catch(error){alert(error.message||'Ø«Ø¨Øª ØªØµÙˆÛŒØ± Ø§Ù†Ø¬Ø§Ù… Ù†Ø´Ø¯.');}finally{setPhotoBusy(false);}
  };
  const clean=o=>{const x={...o};Object.keys(x).forEach(k=>!x[k]&&delete x[k]);return x;};
  const norm=d=>Array.isArray(d)?{rows:d,total:d.length,page:1,pages:1}:(d&&Array.isArray(d.rows)?d:{rows:[],total:0,page:1,pages:1});
  const load=(pg=1,filters=f)=>{ db.drivers({...clean(filters),page:pg,per}).then(d=>{const n=norm(d);setData(n);setPage(n.page);}).catch(()=>setData({rows:[],total:0,page:1,pages:1})); };
  useEffect(()=>{load(1)},[]);
  useEffect(()=>{let active=true;db.lines().then(lines=>{if(active){setDriverLines(Array.isArray(lines)?lines:[]);setDriverLinesError(false);}}).catch(()=>{if(active)setDriverLinesError(true);});return()=>{active=false;};},[]);
  const exportXlsx=async()=>{ const d=await db.drivers({...clean(f),per:10000,page:1}); const rows=norm(d).rows;
    const ws=XLSX.utils.json_to_sheet(rows.map(r=>({'Ú©Ø¯ Ù…Ù„ÛŒ':r.national_id,'Ù†Ø§Ù…':r.first_name,'Ù†Ø§Ù… Ø®Ø§Ù†ÙˆØ§Ø¯Ú¯ÛŒ':r.last_name,'Ù…ÙˆØ¨Ø§ÛŒÙ„':r.mobile,'Ø¬Ù†Ø³ÛŒØª':r.gender,'Ù†ÙˆØ¹ Ø±Ø§Ù†Ù†Ø¯Ù‡':r.driver_type,'Ù¾Ø±ÙˆØ§Ù†Ù‡ ØªØ§Ú©Ø³ÛŒØ±Ø§Ù†ÛŒ':r.taxi_lic_status,'Ù¾Ø±ÙˆØ§Ù†Ù‡ Ø¨Ù‡Ø±Ù‡â€ŒØ¨Ø±Ø¯Ø§Ø±ÛŒ':r.op_lic_status})));
    const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,'Ø±Ø§Ù†Ù†Ø¯Ú¯Ø§Ù†'); XLSX.writeFile(wb,'drivers.xlsx'); };
  const showFull=async id=>{ setFull({loading:true}); try{ setFull(await db.driverFull(id)); }catch(e){ setFull(null); alert(e.message);} };
  const del=async x=>{ if(confirm('Ø­Ø°Ù Ø±Ø§Ù†Ù†Ø¯Ù‡ Â«'+x.first_name+' '+x.last_name+'Â»ØŸ')){ await db.deleteDriver(x.id); load(page); } };
  const saveEdit=async()=>{ await db.updateDriver(edit.id,edit); setEdit(null); load(page); };
  return(<div className="panel admin-workspace-page admin-list-page"><h3>Ø±Ø§Ù†Ù†Ø¯Ú¯Ø§Ù† Ùˆ Ø®ÙˆØ¯Ø±ÙˆÙ‡Ø§ <button className="btn p" onClick={exportXlsx}>â¬‡ Ø®Ø±ÙˆØ¬ÛŒ Ø§Ú©Ø³Ù„</button></h3>
    <div className="row page-toolbar" style={{gap:8,flexWrap:"wrap",marginBottom:12}}>
      <input className="input" style={{maxWidth:170}} placeholder="Ú©Ø¯ Ù…Ù„ÛŒ ÛŒØ§ Ù†Ø§Ù…" value={f.q} onChange={e=>setF({...f,q:e.target.value})}/>
      <label style={{display:'grid',gap:4,minWidth:190,flex:'1 1 210px'}}><span className="label">ÙÛŒÙ„ØªØ± Ø¨Ø± Ø§Ø³Ø§Ø³ Ø®Ø·</span><select className="input" aria-label="ÙÛŒÙ„ØªØ± Ø±Ø§Ù†Ù†Ø¯Ú¯Ø§Ù† Ø¨Ø± Ø§Ø³Ø§Ø³ Ø®Ø·" value={f.line} onChange={e=>setF({...f,line:e.target.value})}><option value="">ØªÙ…Ø§Ù… Ø®Ø·ÙˆØ·</option>{driverLines.map(line=><option key={line.id} value={line.code}>{line.code} â€” {line.origin||'Ù…Ø¨Ø¯Ø£ Ù†Ø§Ù…Ø´Ø®Øµ'}{line.destination?' â† '+line.destination:''}</option>)}{f.line&&!driverLines.some(line=>String(line.code)===String(f.line))&&<option value={f.line}>{f.line}</option>}</select></label>
      {driverLinesError&&<span role="alert" className="muted" style={{fontSize:12}}>ÙÙ‡Ø±Ø³Øª Ø®Ø·ÙˆØ· Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒ Ù†Ø´Ø¯Ø› ØµÙØ­Ù‡ Ø±Ø§ ØªØ§Ø²Ù‡â€ŒØ³Ø§Ø²ÛŒ Ú©Ù†ÛŒØ¯.</span>}
      <input className="input" style={{maxWidth:140}} placeholder="Ù…Ø¯Ù„ Ø®ÙˆØ¯Ø±Ùˆ" value={f.model} onChange={e=>setF({...f,model:e.target.value})}/>
      <select className="input" style={{maxWidth:110}} value={f.gender} onChange={e=>setF({...f,gender:e.target.value})}><option value="">Ø¬Ù†Ø³ÛŒØª</option><option>Ù…Ø±Ø¯</option><option>Ø²Ù†</option></select>
      <input className="input" style={{maxWidth:130}} placeholder="Ù†ÙˆØ¹ Ø±Ø§Ù†Ù†Ø¯Ù‡" value={f.driver_type} onChange={e=>setF({...f,driver_type:e.target.value})}/>
      <label style={{display:'inline-flex',alignItems:'center',gap:8,minHeight:44,padding:'7px 12px',border:'1px solid var(--line)',borderRadius:12,background:f.with_photo?'#e7f4ee':'#fff',color:'var(--ink)',cursor:'pointer',fontSize:13,fontWeight:600}}>
        <input type="checkbox" checked={f.with_photo==='1'} onChange={e=>{const next={...f,with_photo:e.target.checked?'1':''};setF(next);load(1,next);}} style={{width:18,height:18,accentColor:'var(--brand)',cursor:'pointer'}}/>
        ÙÙ‚Ø· Ø¯Ø§Ø±Ø§ÛŒ Ø¹Ú©Ø³ Ù¾Ø±Ø³Ù†Ù„ÛŒ
      </label>
      <button className="btn p" onClick={()=>load(1)}>Ø§Ø¹Ù…Ø§Ù„ ÙÛŒÙ„ØªØ±</button></div>
    <p className="muted" style={{marginBottom:8}}>Ù…Ø¬Ù…ÙˆØ¹: {fa(data.total)} Ø±Ø§Ù†Ù†Ø¯Ù‡</p>
    <ResponsiveTable><thead><tr><th>ØªØµÙˆÛŒØ±</th><th>Ø«Ø¨Øªâ€ŒÚ©Ù†Ù†Ø¯Ù‡ Ùˆ Ø²Ù…Ø§Ù† ØªØµÙˆÛŒØ±</th><th>Ú©Ø¯ Ù…Ù„ÛŒ</th><th>Ù†Ø§Ù…</th><th>Ù…ÙˆØ¨Ø§ÛŒÙ„</th><th>Ø¬Ù†Ø³ÛŒØª</th><th>Ù¾Ø±ÙˆØ§Ù†Ù‡ Ø¨Ù‡Ø±Ù‡â€ŒØ¨Ø±Ø¯Ø§Ø±ÛŒ</th><th>Ø§Ù‚Ø¯Ø§Ù…Ø§Øª</th></tr></thead>
    <tbody>{data.rows.map(x=><tr key={x.id}>
      <td>{x.photo?<DriverPortraitThumbnail url={x.photo} name={x.first_name+' '+x.last_name}/>:<span className="badge b-pending">Ø¨Ø¯ÙˆÙ† Ø¹Ú©Ø³</span>}</td>
      <td>{x.photo?<div style={{display:'grid',gap:4,minWidth:130}}><strong style={{fontSize:12}}>{x.photo_uploaded_by|| (x.photo_uploaded_by_id?'Ú©Ø§Ø±Ø¨Ø± #'+fa(x.photo_uploaded_by_id):'Ù†Ø§Ù…Ø´Ø®Øµ')}</strong><time style={{fontSize:11,color:'var(--muted)',whiteSpace:'nowrap'}}>{x.photo_uploaded_at?fj(x.photo_uploaded_at):'Ø²Ù…Ø§Ù† Ø«Ø¨Øª Ù†Ø§Ù…Ø´Ø®Øµ'}</time></div>:<span className="muted">â€”</span>}</td>
      <td style={{direction:"ltr",textAlign:"right"}}>{x.national_id}</td><td>{x.first_name} {x.last_name}</td>
      <td style={{direction:"ltr",textAlign:"right"}}>{x.mobile}</td><td>{x.gender}</td>
      <td><span className={"badge "+(x.op_lic_status==="ÙØ¹Ø§Ù„"?"b-ok":"b-no")}>{x.op_lic_status||"â€”"}</span></td>
      <td><div className="row" style={{gap:6,flexWrap:"wrap"}}>
        <button className="btn g" onClick={()=>showFull(x.id)}>Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ú©Ø§Ù…Ù„</button>
        <button className="btn g" onClick={()=>setEdit({...x})}>ÙˆÛŒØ±Ø§ÛŒØ´</button>
        <button className="btn g" style={{color:'var(--danger)'}} onClick={()=>del(x)}>Ø­Ø°Ù</button></div></td></tr>)}</tbody></ResponsiveTable>
    <div className="row page-toolbar" style={{gap:8,justifyContent:"center",alignItems:"center",marginTop:12}}>
      <button className="btn g" disabled={page<=1} onClick={()=>load(page-1)}>Ù‚Ø¨Ù„ÛŒ</button>
      <span style={{alignSelf:"center"}}>ØµÙØ­Ù‡Ù” {fa(data.page)} Ø§Ø² {fa(data.pages||1)}</span>
      <button className="btn g" disabled={page>=data.pages} onClick={()=>load(page+1)}>Ø¨Ø¹Ø¯ÛŒ</button>
      <span style={{color:"var(--muted)",fontSize:12}}>ØªØ¹Ø¯Ø§Ø¯ Ø¯Ø± ØµÙØ­Ù‡:</span>
      <select className="input" style={{maxWidth:80}} value={per} onChange={e=>{setPer(+e.target.value);setTimeout(()=>load(1),0);}}>
        <option value={10}>Û±Û°</option><option value={25}>Û²Ûµ</option><option value={50}>ÛµÛ°</option><option value={100}>Û±Û°Û°</option></select></div>
    {full&&<Modal title="Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ú©Ø§Ù…Ù„ Ø±Ø§Ù†Ù†Ø¯Ù‡" onClose={()=>setFull(null)}>
      {full.loading?<p className="muted">Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒâ€¦</p>:<div>
        <p><b>{full.first_name} {full.last_name}</b> â€” Ú©Ø¯ Ù…Ù„ÛŒ {full.national_id}</p>
        <div className="card-p" style={{display:'flex',flexDirection:'column',alignItems:'center',gap:10,marginBottom:12}}><b>ØªØµÙˆÛŒØ± Ù¾Ø±Ø³Ù†Ù„ÛŒ ØªØ§Ú©Ø³ÛŒØ±Ø§Ù†</b>{photoPreview?<img src={photoPreview} alt="Ø¹Ú©Ø³ Ù¾Ø±Ø³Ù†Ù„ÛŒ ØªØ§Ú©Ø³ÛŒØ±Ø§Ù†" style={{width:120,height:156,objectFit:'cover',borderRadius:12}}/>:<span className="muted">{full.photo?'Ø¯Ø± Ø­Ø§Ù„ Ø¯Ø±ÛŒØ§ÙØª ØªØµÙˆÛŒØ±â€¦':'ØªØµÙˆÛŒØ±ÛŒ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª'}</span>}{full.photo&&<div style={{width:'100%',display:'grid',gap:5,padding:10,background:'#f3f8f6',borderRadius:11,fontSize:12,textAlign:'right'}}><span>Ø«Ø¨Øª Ø§ÙˆÙ„ÛŒÙ‡: <b>{full.photo_captured_by||'Ù†Ø§Ù…Ø´Ø®Øµ'}</b> Â· {full.photo_confirmed_at?fj(full.photo_confirmed_at):'Ø²Ù…Ø§Ù† Ù†Ø§Ù…Ø´Ø®Øµ'}</span>{full.photo_updated_at&&<span>Ø¢Ø®Ø±ÛŒÙ† ØªØºÛŒÛŒØ±: <b>{full.photo_uploaded_by||'Ù†Ø§Ù…Ø´Ø®Øµ'}</b> Â· {fj(full.photo_updated_at)}</span>}</div>}<label className="btn g" style={{cursor:photoBusy?'wait':'pointer'}}> {full.photo?'ÙˆÛŒØ±Ø§ÛŒØ´ ØªØµÙˆÛŒØ± ØªÙˆØ³Ø· Ù…Ø¯ÛŒØ±':'Ø¯Ø±Ø¬ ØªØµÙˆÛŒØ± ØªÙˆØ³Ø· Ù…Ø¯ÛŒØ±'} <input type="file" accept="image/jpeg,image/png,image/webp" disabled={photoBusy} style={{display:'none'}} onChange={e=>uploadPortrait(full.id,e.target.files?.[0])}/></label><small className="muted">ØªØµÙˆÛŒØ± Ø¨Ù‡â€ŒØµÙˆØ±Øª Ú©Ù…â€ŒØ­Ø¬Ù… Ø°Ø®ÛŒØ±Ù‡ Ù…ÛŒâ€ŒØ´ÙˆØ¯Ø› ØªØ¹ÙˆÛŒØ¶ Ø¹Ú©Ø³ ÙÙ‚Ø· Ø¨Ø±Ø§ÛŒ Ù…Ø¯ÛŒØ± Ù…Ø¬Ø§Ø² Ø§Ø³Øª.</small></div>
        <p className="muted">Ù…ÙˆØ¨Ø§ÛŒÙ„: {full.mobile||"â€”"} Â· Ø¬Ù†Ø³ÛŒØª: {full.gender||"â€”"} Â· Ù†ÙˆØ¹: {full.driver_type||"â€”"}</p>
        <h4 style={{marginTop:12}}>Ø®ÙˆØ¯Ø±ÙˆÙ‡Ø§</h4>{(full.vehicles||[]).map((v,i)=><div key={i} className="card-p">{v.plate} â€” {v.model_name||""} {v.model_year||""} {v.line_code?("/ Ø®Ø· "+v.line_code):""}</div>)}
        <h4 style={{marginTop:12}}>ØªØ°Ú©Ø±Ø§Øª</h4>{(full.notices||[]).length?full.notices.map((n,i)=><div key={i} className="card-p">{fj(n.created_at)} â€” {n.reason||""} ({n.priority})</div>):<p className="muted">â€”</p>}
        <h4 style={{marginTop:12}}>Ø¨Ø¯Ù‡ÛŒâ€ŒÙ‡Ø§</h4>{(full.bills||[]).length?full.bills.map((bb,i)=><div key={i} className="card-p">{fa(Number(bb.amount||0).toLocaleString('en-US'))} Ø±ÛŒØ§Ù„ â€” {bb.status}</div>):<p className="muted">â€”</p>}
        <h4 style={{marginTop:12}}>Ú†Ú©â€ŒÙ„ÛŒØ³Øªâ€ŒÙ‡Ø§</h4>{(full.checklists||[]).length?full.checklists.map((c,i)=><div key={i} className="card-p">{fj(c.created_at)}{c.photo?<a href="#" onClick={(e)=>{e.preventDefault();openMediaUrl(c.photo);}} style={{marginInlineStart:8}}>Ù…Ø´Ø§Ù‡Ø¯Ù‡Ù” Ø¹Ú©Ø³</a>:""}</div>):<p className="muted">â€”</p>}
        <h4 style={{marginTop:12}}>ØªØ§Ø±ÛŒØ®Ú†Ù‡Ù” Ù¾ÛŒØ§Ù…Ú©â€ŒÙ‡Ø§</h4><DriverSmsHistory driverId={full.id}/>
        <h4 style={{marginTop:12}}>ğŸ Ø±ÙØ§Ù‡ÛŒØ§Øª Ø¯Ø±ÛŒØ§ÙØªâ€ŒØ´Ø¯Ù‡</h4><DriverWelfare nid={full.national_id}/>
        <h4 style={{marginTop:12}}>ğŸ­ ÙØ¹Ø§Ù„ÛŒØªâ€ŒÙ‡Ø§ÛŒ ÙØ±Ù‡Ù†Ú¯ÛŒ</h4><DriverCultural nid={full.national_id}/>
      </div>}</Modal>}
    {edit&&<Modal title="ÙˆÛŒØ±Ø§ÛŒØ´ Ø±Ø§Ù†Ù†Ø¯Ù‡" onClose={()=>setEdit(null)}>
      <div className="row"><div><label>Ù†Ø§Ù…</label><input className="input" value={edit.first_name||""} onChange={e=>setEdit({...edit,first_name:e.target.value})}/></div>
        <div><label>Ù†Ø§Ù… Ø®Ø§Ù†ÙˆØ§Ø¯Ú¯ÛŒ</label><input className="input" value={edit.last_name||""} onChange={e=>setEdit({...edit,last_name:e.target.value})}/></div></div>
      <label>Ù…ÙˆØ¨Ø§ÛŒÙ„</label><input className="input" value={edit.mobile||""} onChange={e=>setEdit({...edit,mobile:e.target.value})}/>
      <label>Ø¬Ù†Ø³ÛŒØª</label><select className="input" value={edit.gender||""} onChange={e=>setEdit({...edit,gender:e.target.value})}><option value="">â€”</option><option>Ù…Ø±Ø¯</option><option>Ø²Ù†</option></select>
      <button className="btn p" style={{marginTop:12}} onClick={saveEdit}>Ø°Ø®ÛŒØ±Ù‡</button></Modal>}
  </div>);
}

function Bills(){
  const [data,setData]=useState({rows:[],total:0,page:1,per:25,pages:1});
  const [q,setQ]=useState(""); const [loading,setLoading]=useState(true);
  const load=(search,page)=>{ setLoading(true);
    const params=new URLSearchParams();
    if(search) params.set('q',search);
    params.set('page',page||1); params.set('per',25);
    GET('/admin/bills?'+params.toString())
      .then(r=>{ setData(r&&r.rows?r:{rows:[],total:0,page:1,per:25,pages:1}); setLoading(false); })
      .catch(()=>{ setData({rows:[],total:0,page:1,per:25,pages:1}); setLoading(false); });
  };
  useEffect(()=>{ load("",1); },[]);
  const b=data.rows||[];
  return(<div className="panel admin-workspace-page"><h3>Ø¢Ø¨ÙˆÙ†Ù…Ø§Ù† Ùˆ ÙÛŒØ´â€ŒÙ‡Ø§</h3>
    <div className="row" style={{gap:8,marginBottom:10,flexWrap:"wrap"}}>
      <input className="input" style={{maxWidth:260}} placeholder="Ø¬Ø³ØªØ¬Ùˆ: Ù†Ø§Ù…ØŒ Ú©Ø¯ Ù…Ù„ÛŒØŒ Ù¾Ù„Ø§Ú© ÛŒØ§ Ø´Ù†Ø§Ø³Ù‡ Ù‚Ø¨Ø¶" value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>e.key==='Enter'&&load(q,1)}/>
      <button className="btn p" onClick={()=>load(q,1)}>Ø¬Ø³ØªØ¬Ùˆ</button>
      <button className="btn g" onClick={()=>{ setQ(""); load("",1); }}>Ù‡Ù…Ù‡</button>
      <button className="btn g" style={{background:"#fff0e6",color:"#c2410c"}} onClick={async()=>{ if(!confirm("Ø±Ø¯ÛŒÙâ€ŒÙ‡Ø§ÛŒ Ø®Ø§Ù„ÛŒ Ùˆ Ø®Ø±Ø§Ø¨ ÙÛŒØ´â€ŒÙ‡Ø§ Ø­Ø°Ù Ø´ÙˆÙ†Ø¯ØŸ"))return; try{ const r=await SEND("POST","/admin/bills-cleanup",{}); alert("\u2713 "+fa(r.deleted)+" \u0631\u062f\u06cc\u0641 \u062e\u0627\u0644\u06cc \u062d\u0630\u0641 \u0634\u062f."); load(q,1); }catch(e){ alert(e.message||"\u062e\u0637\u0627"); } }}>ğŸ§¹ Ù¾Ø§Ú©Ø³Ø§Ø²ÛŒ Ø±Ø¯ÛŒÙâ€ŒÙ‡Ø§ÛŒ Ø®Ø§Ù„ÛŒ</button>
    </div>
    {loading?<p className="muted">Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒâ€¦</p>:b.length===0?<p className="muted">Ù†ØªÛŒØ¬Ù‡â€ŒØ§ÛŒ ÛŒØ§ÙØª Ù†Ø´Ø¯.</p>:<>
    <p className="muted" style={{marginBottom:8}}>Ù…Ø¬Ù…ÙˆØ¹ <b>{fa(data.total)}</b> ÙÛŒØ´ Â· ØµÙØ­Ù‡Ù” {fa(data.page)} Ø§Ø² {fa(data.pages)}</p>
    <ResponsiveTable><thead><tr><th>Ø´Ø®Øµ / Ø±Ø§Ù†Ù†Ø¯Ù‡</th><th>Ú©Ø¯ Ù…Ù„ÛŒ</th><th>Ù¾Ù„Ø§Ú©</th><th>Ø®Ø·</th><th>Ù…Ø¨Ù„Øº (Ø±ÛŒØ§Ù„)</th><th>ÙˆØ¶Ø¹ÛŒØª</th><th>ØªØ§Ø±ÛŒØ®</th><th>Ø¯Ù„ÛŒÙ„</th></tr></thead>
    <tbody>{b.map(x=><tr key={x.id}>
      <td><div>{x.person_title}</div>{x.driver_name&&x.driver_name.trim()&&<div className="muted" style={{fontSize:11}}>{x.driver_name}</div>}</td>
      <td style={{direction:"ltr",textAlign:"right"}}>{x.national_id}</td>
      <td>{x.plate}</td>
      <td style={{fontSize:11}}>{x.line_text||"\u2014"}</td>
      <td>{fa(x.amount)}</td>
      <td><span className={"badge "+(x.status==="Ù¾Ø±Ø¯Ø§Ø®Øª Ø´Ø¯Ù‡"?"b-ok":"b-no")}>{x.status}</span></td>
      <td style={{fontSize:11}}>{x.pay_date||"\u2014"}</td>
      <td style={{fontSize:11}}>{x.reason||"\u2014"}</td>
    </tr>)}</tbody></ResponsiveTable>
    <div className="row" style={{gap:8,justifyContent:"center",alignItems:"center",marginTop:12,flexWrap:"wrap"}}>
      <button className="btn g" disabled={data.page<=1} onClick={()=>load(q,data.page-1)}>Ù‚Ø¨Ù„ÛŒ</button>
      <span>ØµÙØ­Ù‡Ù” {fa(data.page)} Ø§Ø² {fa(data.pages)} Â· Ù…Ø¬Ù…ÙˆØ¹ {fa(data.total)}</span>
      <button className="btn g" disabled={data.page>=data.pages} onClick={()=>load(q,data.page+1)}>Ø¨Ø¹Ø¯ÛŒ</button>
    </div></>}
  </div>);
}

function Config(){
  const [tab,setTab]=useState("define");
  const TABS=[["define","ØªØ¹Ø±ÛŒÙ Ù…ÙˆØ¶ÙˆØ¹Ø§Øª Ùˆ Ú†Ú©â€ŒÙ„ÛŒØ³Øª"],["reportsubjects","Ù…ÙˆØ¶ÙˆØ¹Ø§Øª Ú¯Ø²Ø§Ø±Ø´â€ŒÙ‡Ø§"],["notices","ØªØ°Ú©Ø±Ø§Øª Ø¯Ø§Ø¯Ù‡â€ŒØ´Ø¯Ù‡"],["checklists","Ú†Ú©â€ŒÙ„ÛŒØ³Øªâ€ŒÙ‡Ø§ÛŒ Ø¯Ø§Ø¯Ù‡â€ŒØ´Ø¯Ù‡"]];
  return(<div className="admin-workspace-page">
    <div className="tabbar" role="tablist" aria-label="Ø¨Ø®Ø´â€ŒÙ‡Ø§ÛŒ ØªØ°Ú©Ø± Ùˆ Ú†Ú©â€ŒÙ„ÛŒØ³Øª" style={{display:"flex",gap:8,marginBottom:14,borderBottom:"2px solid var(--line)",flexWrap:"wrap"}}>
      {TABS.map(([k,lbl])=>
        <button key={k} type="button" role="tab" aria-selected={tab===k} onClick={()=>setTab(k)} style={{background:"none",border:"none",borderBottom:tab===k?"3px solid var(--brand)":"3px solid transparent",padding:"8px 14px",cursor:"pointer",fontWeight:tab===k?800:500,color:tab===k?"var(--brand)":"var(--muted)",fontFamily:"inherit",fontSize:14}}>{lbl}</button>)}
    </div>
    {tab==="define"&&<ConfigDefine/>}
    {tab==="reportsubjects"&&<ReportSubjectsAdmin/>}
    {tab==="notices"&&<GivenNotices/>}
    {tab==="checklists"&&<GivenChecklists/>}
  </div>);
}

function ReportSubjectsAdmin(){
  const [rows,setRows]=useState([]); const [title,setTitle]=useState(""); const [busy,setBusy]=useState(false);
  const [error,setError]=useState(""); const [loading,setLoading]=useState(true);
  const load=()=>{setLoading(true);return db.reportSubjects().then(r=>{setRows(r);setError("");}).catch(e=>setError(e.message||"Ø¯Ø±ÛŒØ§ÙØª Ù…ÙˆØ¶ÙˆØ¹Ø§Øª Ú¯Ø²Ø§Ø±Ø´ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.")).finally(()=>setLoading(false));};
  useEffect(load,[]);
  const add=async()=>{const t=title.trim();if(!t){setError("Ø¹Ù†ÙˆØ§Ù† Ù…ÙˆØ¶ÙˆØ¹ Ø¬Ø¯ÛŒØ¯ Ø±Ø§ ÙˆØ§Ø±Ø¯ Ú©Ù†ÛŒØ¯.");return;}setBusy(true);setError("");try{await db.addReportSubject(t);setTitle("");await load();}catch(e){setError(e.message||"Ø«Ø¨Øª Ù…ÙˆØ¶ÙˆØ¹ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.");}finally{setBusy(false)}};
  const del=async(id)=>{if(!confirm("Ø§ÛŒÙ† Ù…ÙˆØ¶ÙˆØ¹ ØºÛŒØ±ÙØ¹Ø§Ù„ Ø´ÙˆØ¯ØŸ"))return;setBusy(true);setError("");try{await db.delReportSubject(id);await load();}catch(e){setError(e.message||"ØºÛŒØ±ÙØ¹Ø§Ù„â€ŒÚ©Ø±Ø¯Ù† Ù…ÙˆØ¶ÙˆØ¹ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.");}finally{setBusy(false)}};
  return <div className="panel report-subjects-page"><h3>ØªØ¹Ø±ÛŒÙ Ù…ÙˆØ¶ÙˆØ¹Ø§Øª Ú¯Ø²Ø§Ø±Ø´â€ŒÙ‡Ø§</h3><p className="muted">Ø§ÛŒÙ† Ù…ÙˆØ¶ÙˆØ¹Ø§Øª Ø¯Ø± ÙØ±Ù… Ø§Ø±Ø³Ø§Ù„ Ú¯Ø²Ø§Ø±Ø´ Ù†Ø±Ù…â€ŒØ§ÙØ²Ø§Ø± Ù†Ù…Ø§ÛŒØ´ Ø¯Ø§Ø¯Ù‡ Ù…ÛŒâ€ŒØ´ÙˆÙ†Ø¯. Ú¯Ø²ÛŒÙ†Ù‡ Â«Ø³Ø§ÛŒØ±Â» Ù‡Ù…ÛŒØ´Ù‡ Ø¨Ø±Ø§ÛŒ Ø¯Ø±Ø¬ Ù…ÙˆØ¶ÙˆØ¹ Ø¯Ù„Ø®ÙˆØ§Ù‡ Ø¯Ø± Ø¯Ø³ØªØ±Ø³ Ø§Ø³Øª.</p>
    {error&&<p role="alert" className="workspace-inline-error">{error}</p>}
    <form className="row report-subjects-form" style={{gap:8}} onSubmit={e=>{e.preventDefault();add();}}><label className="report-subjects-field">Ø¹Ù†ÙˆØ§Ù† Ù…ÙˆØ¶ÙˆØ¹ Ø¬Ø¯ÛŒØ¯<input className="input" value={title} onChange={e=>setTitle(e.target.value)} placeholder="Ù…Ø«Ù„Ø§Ù‹ ØªØ®Ù„Ù Ø±Ø§Ù†Ù†Ø¯Ù‡" maxLength={190}/></label><button type="submit" className="btn p" disabled={busy}>{busy?"Ø¯Ø± Ø­Ø§Ù„ Ø«Ø¨Øªâ€¦":"Ø§ÙØ²ÙˆØ¯Ù† Ù…ÙˆØ¶ÙˆØ¹"}</button></form>
    <div className="chiprow report-subjects-list" style={{marginTop:12}}>{rows.filter(x=>Number(x.is_active)!==0).map(r=><span className="chip" key={r.id}>{r.title}<button type="button" className="report-subject-remove" aria-label={`ØºÛŒØ±ÙØ¹Ø§Ù„ Ú©Ø±Ø¯Ù† Ù…ÙˆØ¶ÙˆØ¹ ${r.title}`} disabled={busy} onClick={()=>del(r.id)}>Ã—</button></span>)}</div>
    {!loading&&!rows.filter(x=>Number(x.is_active)!==0).length&&<p className="muted">Ù…ÙˆØ¶ÙˆØ¹ÛŒ ØªØ¹Ø±ÛŒÙ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</p>}{loading&&<p role="status" className="muted">Ø¯Ø± Ø­Ø§Ù„ Ø¯Ø±ÛŒØ§ÙØª Ù…ÙˆØ¶ÙˆØ¹Ø§Øªâ€¦</p>}</div>;
}

function GivenFilters({f,setF,recorders,onApply,onClear}){
  const roles=[...new Set(recorders.map(r=>r.role_title).filter(Boolean))];
  const people=f.recorder_role?recorders.filter(r=>r.role_title===f.recorder_role):recorders;
  return(<div className="filters" style={{display:"flex",flexWrap:"wrap",gap:8,marginBottom:12,alignItems:"center"}}>
    <select className="input" style={{maxWidth:150,padding:"6px 10px"}} value={f.recorder_role||""} onChange={e=>setF({...f,recorder_role:e.target.value,recorder_id:""})}>
      <option value="">Ù‡Ù…Ù‡Ù” Ø³Ù…Øªâ€ŒÙ‡Ø§</option>{roles.map(r=><option key={r} value={r}>{r}</option>)}
    </select>
    <select className="input" style={{maxWidth:160,padding:"6px 10px"}} value={f.recorder_id||""} onChange={e=>setF({...f,recorder_id:e.target.value})}>
      <option value="">Ù‡Ù…Ù‡Ù” Ø§ÙØ±Ø§Ø¯</option>{people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
    </select>
    <input className="input" style={{maxWidth:130,padding:"6px 10px"}} placeholder="Ú©Ø¯ Ù…Ù„ÛŒ Ø±Ø§Ù†Ù†Ø¯Ù‡" value={f.national_id||""} onChange={e=>setF({...f,national_id:e.target.value})}/>
    <input className="input" style={{maxWidth:110,padding:"6px 10px"}} placeholder="Ø®Ø·" value={f.line||""} onChange={e=>setF({...f,line:e.target.value})}/>
    <span className="label">Ø§Ø²</span><JDate value={f.from||""} onChange={v=>setF({...f,from:v})}/>
    <span className="label">ØªØ§</span><JDate value={f.to||""} onChange={v=>setF({...f,to:v})}/>
    <button className="btn p" onClick={onApply}>ÙÛŒÙ„ØªØ±</button>
    <button className="btn g" onClick={onClear}>Ù¾Ø§Ú© Ú©Ø±Ø¯Ù†</button>
  </div>);
}

function GivenNotices(){
  const [rows,setRows]=useState([]); const [recorders,setRecorders]=useState([]); const [f,setF]=useState({}); const [loading,setLoading]=useState(false);
  const [error,setError]=useState(""); const requestSeq=useRef(0);
  const qs=filters=>{ const p=[]; ["recorder_role","recorder_id","national_id","line","from","to"].forEach(k=>{ if(filters[k]) p.push(k+"="+encodeURIComponent(filters[k])); }); return p.length?("?"+p.join("&")):""; };
  const load=(filters=f)=>{ const seq=++requestSeq.current;setLoading(true);setError("");GET("/admin/given-notices"+qs(filters)).then(data=>{if(seq===requestSeq.current)setRows(data);}).catch(e=>{if(seq===requestSeq.current)setError(e.message||"Ø¯Ø±ÛŒØ§ÙØª ØªØ°Ú©Ø±Ø§Øª Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.");}).finally(()=>{if(seq===requestSeq.current)setLoading(false);}); };
  useEffect(()=>{ load(); GET("/admin/recorders").then(setRecorders).catch(()=>{}); },[]);
  const PR={low:"Ú©Ù…",medium:"Ù…ØªÙˆØ³Ø·",high:"Ø²ÛŒØ§Ø¯"};
  const exportExcel=()=>{ const aoa=[["ØªØ§Ø±ÛŒØ®","Ø±Ø§Ù†Ù†Ø¯Ù‡","Ú©Ø¯ Ù…Ù„ÛŒ","Ø®Ø·","Ù…ÙˆØ¶ÙˆØ¹","Ø§ÙˆÙ„ÙˆÛŒØª","Ù…ØªÙ†","Ø«Ø¨Øªâ€ŒÚ©Ù†Ù†Ø¯Ù‡","Ø³Ù…Øª Ø«Ø¨Øªâ€ŒÚ©Ù†Ù†Ø¯Ù‡"],
    ...rows.map(r=>[fj(r.created_at),r.driver_name||"",r.national_id||"",r.line||"",r.reason||"",PR[r.priority]||r.priority,r.body||"",r.recorder_name||"",r.recorder_role||""])];
    const ws=XLSX.utils.aoa_to_sheet(aoa); const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,"ØªØ°Ú©Ø±Ø§Øª"); XLSX.writeFile(wb,"ØªØ°Ú©Ø±Ø§Øª_Ø¯Ø§Ø¯Ù‡_Ø´Ø¯Ù‡.xlsx"); };
  return(<div className="panel"><h3>ØªØ°Ú©Ø±Ø§Øª Ø¯Ø§Ø¯Ù‡â€ŒØ´Ø¯Ù‡</h3>
    <GivenFilters f={f} setF={setF} recorders={recorders} onApply={()=>load(f)} onClear={()=>{setF({});load({});}}/>
    {error&&<p role="alert" className="workspace-inline-error">{error} <button type="button" className="btn g" onClick={()=>load(f)}>ØªÙ„Ø§Ø´ Ù…Ø¬Ø¯Ø¯</button></p>}
    <div className="row" style={{justifyContent:"space-between",marginBottom:8}}>
      <span className="muted" style={{fontSize:12}}>{loading?"Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒâ€¦":fa(rows.length)+" ØªØ°Ú©Ø±"}</span>
      <button className="btn g" onClick={exportExcel} disabled={!rows.length}>â¤“ Ø®Ø±ÙˆØ¬ÛŒ Ø§Ú©Ø³Ù„</button>
    </div>
    <div style={{overflowX:"auto"}}><table style={{fontSize:12,minWidth:820}}><thead><tr><th>ØªØ§Ø±ÛŒØ®</th><th>Ø±Ø§Ù†Ù†Ø¯Ù‡</th><th>Ú©Ø¯ Ù…Ù„ÛŒ</th><th>Ø®Ø·</th><th>Ù…ÙˆØ¶ÙˆØ¹</th><th>Ø§ÙˆÙ„ÙˆÛŒØª</th><th>Ù…ØªÙ†</th><th>Ø«Ø¨Øªâ€ŒÚ©Ù†Ù†Ø¯Ù‡</th><th>Ø³Ù…Øª</th></tr></thead>
      <tbody>{rows.map(r=><tr key={r.id}><td>{fj(r.created_at)}</td><td>{r.driver_name||"â€”"}</td><td>{r.national_id||"â€”"}</td><td>{r.line||"â€”"}</td><td>{r.reason||"â€”"}</td><td>{PR[r.priority]||r.priority}</td><td style={{maxWidth:200,fontSize:11}}>{r.body||"â€”"}{r.has_attachment?" ğŸ“":""}</td><td>{r.recorder_name||"â€”"}</td><td style={{fontSize:11}}>{r.recorder_role||"â€”"}</td></tr>)}
      {!rows.length&&!loading&&<tr><td colSpan="9" className="muted" style={{textAlign:"center"}}>ØªØ°Ú©Ø±ÛŒ ÛŒØ§ÙØª Ù†Ø´Ø¯</td></tr>}</tbody></table></div>
  </div>);
}

function GivenChecklists(){
  const [rows,setRows]=useState([]); const [recorders,setRecorders]=useState([]); const [f,setF]=useState({}); const [loading,setLoading]=useState(false);
  const [error,setError]=useState(""); const requestSeq=useRef(0);
  const qs=filters=>{ const p=[]; ["recorder_role","recorder_id","national_id","line","from","to"].forEach(k=>{ if(filters[k]) p.push(k+"="+encodeURIComponent(filters[k])); }); return p.length?("?"+p.join("&")):""; };
  const load=(filters=f)=>{const seq=++requestSeq.current;setLoading(true);setError("");GET("/admin/given-checklists"+qs(filters)).then(data=>{if(seq===requestSeq.current)setRows(data);}).catch(e=>{if(seq===requestSeq.current)setError(e.message||"Ø¯Ø±ÛŒØ§ÙØª Ú†Ú©â€ŒÙ„ÛŒØ³Øªâ€ŒÙ‡Ø§ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.");}).finally(()=>{if(seq===requestSeq.current)setLoading(false);});};
  useEffect(()=>{ load(); GET("/admin/recorders").then(setRecorders).catch(()=>{}); },[]);
  const exportExcel=()=>{ const aoa=[["ØªØ§Ø±ÛŒØ®","Ø±Ø§Ù†Ù†Ø¯Ù‡","Ú©Ø¯ Ù…Ù„ÛŒ","Ø®Ø·","Ú†Ú©â€ŒÙ„ÛŒØ³Øª","Ù¾Ø§Ø³Ø®â€ŒÙ‡Ø§","Ø«Ø¨Øªâ€ŒÚ©Ù†Ù†Ø¯Ù‡","Ø³Ù…Øª Ø«Ø¨Øªâ€ŒÚ©Ù†Ù†Ø¯Ù‡"],
    ...rows.map(r=>[fj(r.created_at),r.driver_name||"",r.national_id||"",r.line||"",r.template_title||"",(r.answers_pretty||[]).map(a=>a.label+": "+a.value).join(" | "),r.recorder_name||"",r.recorder_role||""])];
    const ws=XLSX.utils.aoa_to_sheet(aoa); const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,"Ú†Ú©â€ŒÙ„ÛŒØ³Øªâ€ŒÙ‡Ø§"); XLSX.writeFile(wb,"Ú†Ú©_Ù„ÛŒØ³Øª_Ù‡Ø§ÛŒ_Ø¯Ø§Ø¯Ù‡_Ø´Ø¯Ù‡.xlsx"); };
  return(<div className="panel"><h3>Ú†Ú©â€ŒÙ„ÛŒØ³Øªâ€ŒÙ‡Ø§ÛŒ Ø¯Ø§Ø¯Ù‡â€ŒØ´Ø¯Ù‡</h3>
    <GivenFilters f={f} setF={setF} recorders={recorders} onApply={()=>load(f)} onClear={()=>{setF({});load({});}}/>
    {error&&<p role="alert" className="workspace-inline-error">{error} <button type="button" className="btn g" onClick={()=>load(f)}>ØªÙ„Ø§Ø´ Ù…Ø¬Ø¯Ø¯</button></p>}
    <div className="row" style={{justifyContent:"space-between",marginBottom:8}}>
      <span className="muted" style={{fontSize:12}}>{loading?"Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒâ€¦":fa(rows.length)+" Ú†Ú©â€ŒÙ„ÛŒØ³Øª"}</span>
      <button className="btn g" onClick={exportExcel} disabled={!rows.length}>â¤“ Ø®Ø±ÙˆØ¬ÛŒ Ø§Ú©Ø³Ù„</button>
    </div>
    <div style={{overflowX:"auto"}}><table style={{fontSize:12,minWidth:820}}><thead><tr><th>ØªØ§Ø±ÛŒØ®</th><th>Ø±Ø§Ù†Ù†Ø¯Ù‡</th><th>Ú©Ø¯ Ù…Ù„ÛŒ</th><th>Ø®Ø·</th><th>Ú†Ú©â€ŒÙ„ÛŒØ³Øª</th><th>Ù¾Ø§Ø³Ø®â€ŒÙ‡Ø§</th><th>Ø«Ø¨Øªâ€ŒÚ©Ù†Ù†Ø¯Ù‡</th><th>Ø³Ù…Øª</th></tr></thead>
      <tbody>{rows.map(r=><tr key={r.id}><td>{fj(r.created_at)}</td><td>{r.driver_name||"â€”"}</td><td>{r.national_id||"â€”"}</td><td>{r.line||"â€”"}</td><td>{r.template_title||"â€”"}</td>
        <td style={{maxWidth:260,fontSize:11}}>{(r.answers_pretty||[]).map((a,i)=><div key={i}><b>{a.label}:</b> {a.value}</div>)}</td>
        <td>{r.recorder_name||"â€”"}</td><td style={{fontSize:11}}>{r.recorder_role||"â€”"}</td></tr>)}
      {!rows.length&&!loading&&<tr><td colSpan="9" className="muted" style={{textAlign:"center"}}>Ú†Ú©â€ŒÙ„ÛŒØ³ØªÛŒ ÛŒØ§ÙØª Ù†Ø´Ø¯</td></tr>}</tbody></table></div>
  </div>);
}

function ConfigDefine(){
  const [reasons,setReasons]=useState([]); const [items,setItems]=useState([]); const [nr,setNr]=useState(""); const [ni,setNi]=useState("");
  useEffect(()=>{db.noticeReasons().then(setReasons).catch(()=>{}); db.checklist().then(c=>setItems((c?.items||[]).map(i=>({...i,optStr:(i.options||[]).join("ØŒ "),answer_type:i.answer_type||"single"})))).catch(()=>{})},[]);
  const addR=async()=>{ if(!nr)return; const r=await db.addReason(nr); setReasons([...reasons,r]); setNr(""); };
  const delR=async id=>{ await db.delReason(id); setReasons(reasons.filter(r=>r.id!==id)); };
  const saveCl=async()=>{
    const payload=items.map(i=>({label:String(i.label||"").trim(), answer_type:i.answer_type||"single", options:(i.optStr||"").split(/[ØŒ,]/).map(s=>s.trim()).filter(Boolean)})).filter(i=>i.label);
    if(!payload.length){alert("Ø­Ø¯Ø§Ù‚Ù„ ÛŒÚ© Ø¢ÛŒØªÙ… Ú†Ú©â€ŒÙ„ÛŒØ³Øª ØªØ¹Ø±ÛŒÙ Ú©Ù†ÛŒØ¯.");return;}
    try{await db.saveChecklist("Ú†Ú©â€ŒÙ„ÛŒØ³Øª Ø¨Ø§Ø²Ø¯ÛŒØ¯ Ø®ÙˆØ¯Ø±Ùˆ", payload); alert("Ú†Ú©â€ŒÙ„ÛŒØ³Øª Ø°Ø®ÛŒØ±Ù‡ Ø´Ø¯.");}
    catch(e){alert(e.message||"Ø°Ø®ÛŒØ±Ù‡ Ú†Ú©â€ŒÙ„ÛŒØ³Øª Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.");}
  };
  return(<div className="grid2">
    <div className="panel"><h3>Ù…ÙˆØ¶ÙˆØ¹Ø§Øª ØªØ°Ú©Ø±</h3>
      <div className="row"><input className="input" value={nr} onChange={e=>setNr(e.target.value)} placeholder="Ù…ÙˆØ¶ÙˆØ¹ Ø¬Ø¯ÛŒØ¯â€¦"/>
        <button className="btn p" onClick={addR}>Ø§ÙØ²ÙˆØ¯Ù†</button></div>
      <div className="chiprow">{reasons.map(r=><span className="chip" key={r.id}>{r.title}<b onClick={()=>delR(r.id)}>âœ•</b></span>)}</div></div>
    <div className="panel"><h3>Ø¢ÛŒØªÙ…â€ŒÙ‡Ø§ÛŒ Ú†Ú©â€ŒÙ„ÛŒØ³Øª Ø®ÙˆØ¯Ø±Ùˆ</h3>
      <p className="muted" style={{marginBottom:8}}>Ø¨Ø±Ø§ÛŒ Ù‡Ø± Ø¢ÛŒØªÙ… Ù…ÛŒâ€ŒØªÙˆØ§Ù†ÛŒØ¯ Ù¾Ø§Ø³Ø®â€ŒÙ‡Ø§ÛŒ Ø¯Ù„Ø®ÙˆØ§Ù‡ ØªØ¹Ø±ÛŒÙ Ú©Ù†ÛŒØ¯ (Ø¨Ø§ Ú©Ø§Ù…Ø§ Ø¬Ø¯Ø§ Ú©Ù†ÛŒØ¯). Ø§Ú¯Ø± Ø®Ø§Ù„ÛŒ Ø¨Ù…Ø§Ù†Ø¯ØŒ Ù¾ÛŒØ´â€ŒÙØ±Ø¶ Â«Ø³Ø§Ù„Ù…/Ø§ÛŒØ±Ø§Ø¯/Ù†Ø¯Ø§Ø±Ø¯Â» Ø§Ø³Øª.</p>
      <div className="row"><input className="input" value={ni} onChange={e=>setNi(e.target.value)} placeholder="Ø¹Ù†ÙˆØ§Ù† Ø¢ÛŒØªÙ… Ø¬Ø¯ÛŒØ¯â€¦"/>
        <button className="btn p" onClick={()=>{if(ni){setItems([...items,{id:Date.now(),label:ni,optStr:""}]);setNi("")}}}>Ø§ÙØ²ÙˆØ¯Ù†</button></div>
      <div style={{marginTop:10}}>{items.map((it,i)=><div key={i} className="card-p" style={{display:"block"}}>
        <div className="between"><b>{it.label}</b><b style={{cursor:"pointer",color:"var(--danger)"}} onClick={()=>setItems(items.filter((_,j)=>j!==i))}>âœ•</b></div>
        <div className="row" style={{gap:8,marginTop:6,flexWrap:"wrap"}}>
          <select className="input" style={{maxWidth:170,fontSize:12}} value={it.answer_type||"single"} onChange={e=>setItems(items.map((x,j)=>j===i?{...x,answer_type:e.target.value}:x))}>
            <option value="single">ØªÚ©â€ŒÚ¯Ø²ÛŒÙ†Ù‡â€ŒØ§ÛŒ</option><option value="multi">Ú†Ù†Ø¯Ú¯Ø²ÛŒÙ†Ù‡â€ŒØ§ÛŒ</option><option value="text">Ù¾Ø§Ø³Ø® Ù…ØªÙ†ÛŒ</option></select>
          {it.answer_type!=="text"&&<input className="input" style={{flex:1,minWidth:160,fontSize:12}} placeholder="Ú¯Ø²ÛŒÙ†Ù‡â€ŒÙ‡Ø§ Ø¨Ø§ Ú©Ø§Ù…Ø§: Ø¹Ø§Ù„ÛŒØŒ Ø®ÙˆØ¨ØŒ Ø¶Ø¹ÛŒÙ" value={it.optStr} onChange={e=>setItems(items.map((x,j)=>j===i?{...x,optStr:e.target.value}:x))}/>}
        </div>
      </div>)}</div>
      <button className="btn p" style={{marginTop:12}} onClick={saveCl}>Ø°Ø®ÛŒØ±Ù‡Ù” Ú†Ú©â€ŒÙ„ÛŒØ³Øª</button></div></div>);
}

function FormBuilder(){
  const DRIVER_ATTRS=[["","â€”"],["first_name","Ù†Ø§Ù…"],["last_name","Ù†Ø§Ù… Ø®Ø§Ù†ÙˆØ§Ø¯Ú¯ÛŒ"],["father_name","Ù†Ø§Ù… Ù¾Ø¯Ø±"],["national_id","Ú©Ø¯ Ù…Ù„ÛŒ"],["mobile","Ù…ÙˆØ¨Ø§ÛŒÙ„"],["gender","Ø¬Ù†Ø³ÛŒØª"],["birth_date","ØªØ§Ø±ÛŒØ® ØªÙˆÙ„Ø¯"],["address","Ø¢Ø¯Ø±Ø³"],["smart_no","Ø´Ù…Ø§Ø±Ù‡ Ù‡ÙˆØ´Ù…Ù†Ø¯"],["operating_code","Ú©Ø¯ Ø¨Ù‡Ø±Ù‡â€ŒØ¨Ø±Ø¯Ø§Ø±ÛŒ"],["op_lic_status","ÙˆØ¶Ø¹ÛŒØª Ù¾Ø±ÙˆØ§Ù†Ù‡ Ø¨Ù‡Ø±Ù‡â€ŒØ¨Ø±Ø¯Ø§Ø±ÛŒ"],["op_lic_issue","ØµØ¯ÙˆØ± Ø¨Ù‡Ø±Ù‡â€ŒØ¨Ø±Ø¯Ø§Ø±ÛŒ"],["op_lic_expire","Ø§Ù†Ù‚Ø¶Ø§ÛŒ Ø¨Ù‡Ø±Ù‡â€ŒØ¨Ø±Ø¯Ø§Ø±ÛŒ"],["taxi_lic_status","ÙˆØ¶Ø¹ÛŒØª Ù¾Ø±ÙˆØ§Ù†Ù‡ ØªØ§Ú©Ø³ÛŒØ±Ø§Ù†ÛŒ"],["taxi_lic_issue","ØµØ¯ÙˆØ± ØªØ§Ú©Ø³ÛŒØ±Ø§Ù†ÛŒ"],["taxi_lic_expire","Ø§Ù†Ù‚Ø¶Ø§ÛŒ ØªØ§Ú©Ø³ÛŒØ±Ø§Ù†ÛŒ"],["driver_type","Ù†ÙˆØ¹ Ø±Ø§Ù†Ù†Ø¯Ù‡"],["plate","Ù¾Ù„Ø§Ú© Ø®ÙˆØ¯Ø±Ùˆ"],["model_name","Ù…Ø¯Ù„ Ø®ÙˆØ¯Ø±Ùˆ"],["model_year","Ø³Ø§Ù„ Ø®ÙˆØ¯Ø±Ùˆ"],["line_code","Ú©Ø¯ Ø®Ø·"],["insurance_expire","Ø§Ù†Ù‚Ø¶Ø§ÛŒ Ø¨ÛŒÙ…Ù‡"],["tech_inspection_expire","Ø§Ù†Ù‚Ø¶Ø§ÛŒ Ù…Ø¹Ø§ÛŒÙ†Ù‡ ÙÙ†ÛŒ"]];
  const TYPES=[["text","Ù…ØªÙ†"],["number","Ø¹Ø¯Ø¯"],["textarea","Ù…ØªÙ† Ø¨Ù„Ù†Ø¯"],["select","Ù„ÛŒØ³Øª Ú©Ø´ÙˆÛŒÛŒ"],["combobox","Ú©Ù…Ø¨ÙˆØ¨Ø§Ú©Ø³"],["checkbox","Ø¨Ù„Ù‡/Ø®ÛŒØ±"],["signature","Ø§Ù…Ø¶Ø§"],["national_id","Ú©Ø¯ Ù…Ù„ÛŒ (ÙØ±Ø§Ø®ÙˆØ§Ù† Ø±Ø§Ù†Ù†Ø¯Ù‡)"],["date","ØªØ§Ø±ÛŒØ® (ØªÙ‚ÙˆÛŒÙ… Ø´Ù…Ø³ÛŒ)"],["file","Ù¾ÛŒÙˆØ³Øª ÙØ§ÛŒÙ„"],["sheba","Ø´Ù…Ø§Ø±Ù‡Ù” Ø´Ø¨Ø§"]];
  const [fields,setFields]=useState([{key:"nid",label:"Ú©Ø¯ Ù…Ù„ÛŒ Ø±Ø§Ù†Ù†Ø¯Ù‡",type:"national_id",options:[],required:true,prefill:"",showIfKey:"",showIfVal:""}]);
  const [title,setTitle]=useState("ÙØ±Ù… Ø¨Ø§Ø²Ø¯ÛŒØ¯ Ù…ÛŒØ¯Ø§Ù†ÛŒ");
  const [editId,setEditId]=useState(null);
  const [isPublic,setIsPublic]=useState(false);
  const [publicSlug,setPublicSlug]=useState(null);
  const [list,setList]=useState([]); const [subsFor,setSubsFor]=useState(null);
  const loadList=()=>db.formsAll().then(r=>setList(r||[])).catch(()=>{});
  useEffect(()=>{loadList();},[]);
  const add=()=>setFields([...fields,{key:"f"+Date.now(),label:"ÙÛŒÙ„Ø¯ Ø¬Ø¯ÛŒØ¯",type:"text",options:[],required:false,prefill:"",showIfKey:"",showIfVal:"",allowedTypes:"",maxSizeKB:2048}]);
  const upd=(i,k,val)=>setFields(fields.map((f,j)=>j===i?{...f,[k]:val}:f));
  const resetForm=()=>{ setEditId(null); setTitle("ÙØ±Ù… Ø¬Ø¯ÛŒØ¯"); setIsPublic(false); setPublicSlug(null); setFields([{key:"nid",label:"Ú©Ø¯ Ù…Ù„ÛŒ Ø±Ø§Ù†Ù†Ø¯Ù‡",type:"national_id",options:[],required:true,prefill:"",showIfKey:"",showIfVal:""}]); };
  const editForm=(f)=>{ setEditId(f.id); setTitle(f.title); setIsPublic(!!f.public_enabled); setPublicSlug(f.public_slug||null); setFields(Array.isArray(f.schema)&&f.schema.length?f.schema:[]); window.scrollTo(0,0); };
  const delForm=async(f)=>{ if(!confirm("Ø­Ø°Ù ÙØ±Ù… Â«"+f.title+"Â» Ùˆ Ù‡Ù…Ù‡Ù” Ù¾Ø§Ø³Ø®â€ŒÙ‡Ø§ÛŒ Ø¢Ù†ØŸ"))return; try{ await db.delForm(f.id); loadList(); if(editId===f.id)resetForm(); }catch(e){alert(e.message);} };
  const exportForm=async(f)=>{ try{ const res=await fetch(db.formExportUrl(f.id),{headers:tok()}); if(!res.ok)throw new Error("Ø®Ø·Ø§"); const blob=await res.blob(); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="ÙØ±Ù…_"+f.title+".csv"; a.click(); }catch(e){alert(e.message);} };
  const viewSubs=async(f)=>{ try{ const d=await db.formSubs(f.id); setSubsFor(d); }catch(e){alert(e.message);} };
  const publicUrl=(slug)=>slug?(location.origin+"/f/"+slug):"";
  const copyLink=(slug)=>{ navigator.clipboard?.writeText(publicUrl(slug)); alert("Ù„ÛŒÙ†Ú© ÙØ±Ù… Ú©Ù¾ÛŒ Ø´Ø¯:\n"+publicUrl(slug)); };
  const save=async()=>{ try{ if(editId){ const r=await db.updForm(editId,{title,schema:fields,public_enabled:isPublic}); if(r?.public_slug)setPublicSlug(r.public_slug); alert("ÙØ±Ù… ÙˆÛŒØ±Ø§ÛŒØ´ Ø´Ø¯."); } else { const r=await SEND('POST','/admin/forms',{title,schema:fields,public_enabled:isPublic}); if(r?.public_slug)setPublicSlug(r.public_slug); alert("ÙØ±Ù… Ø°Ø®ÛŒØ±Ù‡ Ø´Ø¯."); } loadList(); }catch(e){ alert(e.message); } };
  return(<div className="panel admin-workspace-page"><h3>ÙØ±Ù…â€ŒØ³Ø§Ø² Ø­Ø±ÙÙ‡â€ŒØ§ÛŒ {editId?<span style={{fontSize:13,color:"var(--brand)"}}>(ÙˆÛŒØ±Ø§ÛŒØ´ ÙØ±Ù… #{fa(editId)})</span>:""} <button className="btn p" onClick={add}>+ Ø§ÙØ²ÙˆØ¯Ù† ÙÛŒÙ„Ø¯</button> {editId&&<button className="btn g" onClick={resetForm}>ÙØ±Ù… Ø¬Ø¯ÛŒØ¯</button>}</h3>
    <label className="label">Ø¹Ù†ÙˆØ§Ù† ÙØ±Ù…</label><input className="input" value={title} onChange={e=>setTitle(e.target.value)} style={{marginBottom:14}}/>
    {fields.map((f,i)=><div key={i} className="card-p" style={{display:"block"}}>
      <div className="row" style={{gap:8,flexWrap:"wrap"}}>
        <input className="input" style={{maxWidth:200}} value={f.label} onChange={e=>upd(i,"label",e.target.value)} placeholder="Ø¹Ù†ÙˆØ§Ù† ÙÛŒÙ„Ø¯"/>
        <select className="input" style={{maxWidth:190}} value={f.type} onChange={e=>upd(i,"type",e.target.value)}>{TYPES.map(([v,tt])=><option key={v} value={v}>{tt}</option>)}</select>
        <label className="row" style={{gap:4,fontSize:12}}><input type="checkbox" checked={f.required} onChange={e=>upd(i,"required",e.target.checked)}/>Ø§Ø¬Ø¨Ø§Ø±ÛŒ</label>
        <button className="btn g" onClick={()=>setFields(fields.filter((_,j)=>j!==i))}>Ø­Ø°Ù</button>
      </div>
      {(f.type==="select"||f.type==="combobox")&&<input className="input" style={{marginTop:6,fontSize:12}} placeholder="Ú¯Ø²ÛŒÙ†Ù‡â€ŒÙ‡Ø§ Ø¨Ø§ Ú©Ø§Ù…Ø§: ØªØ§ÛŒÛŒØ¯ØŒ Ø±Ø¯" value={(f.options||[]).join("ØŒ ")} onChange={e=>upd(i,"options",e.target.value.split(/[ØŒ,]/).map(s=>s.trim()).filter(Boolean))}/>}
      {f.type==="file"&&<div className="row" style={{gap:8,marginTop:6,flexWrap:"wrap"}}>
        <span style={{fontSize:12,color:"var(--muted)"}}>Ù†ÙˆØ¹â€ŒÙ‡Ø§ÛŒ Ù…Ø¬Ø§Ø² (Ù…Ø«Ø§Ù„: image/jpeg,image/png,application/pdf):</span>
        <input className="input" style={{maxWidth:280,fontSize:12}} placeholder="Ø®Ø§Ù„ÛŒ = Ù‡Ø± Ù†ÙˆØ¹ÛŒ Ù…Ø¬Ø§Ø²" value={f.allowedTypes||""} onChange={e=>upd(i,"allowedTypes",e.target.value)}/>
        <span style={{fontSize:12,color:"var(--muted)"}}>Ø­Ø¯Ø§Ú©Ø«Ø± Ø­Ø¬Ù… (Ú©ÛŒÙ„ÙˆØ¨Ø§ÛŒØª):</span>
        <input className="input" type="number" style={{maxWidth:100,fontSize:12}} value={f.maxSizeKB??2048} onChange={e=>upd(i,"maxSizeKB",Number(e.target.value)||2048)}/>
      </div>}
      {f.type!=="national_id"&&f.type!=="signature"&&<div className="row" style={{gap:8,marginTop:6,flexWrap:"wrap"}}>
        <span style={{fontSize:12,color:"var(--muted)"}}>ÙØ±Ø§Ø®ÙˆØ§Ù† Ø®ÙˆØ¯Ú©Ø§Ø± Ø§Ø² Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø±Ø§Ù†Ù†Ø¯Ù‡:</span>
        <select className="input" style={{maxWidth:200,fontSize:12}} value={f.prefill||""} onChange={e=>upd(i,"prefill",e.target.value)}>{DRIVER_ATTRS.map(([v,tt])=><option key={v} value={v}>{tt}</option>)}</select></div>}
      <div className="row" style={{gap:8,marginTop:6,flexWrap:"wrap"}}>
        <span style={{fontSize:12,color:"var(--muted)"}}>Ù†Ù…Ø§ÛŒØ´ Ù…Ø´Ø±ÙˆØ·: Ø§Ú¯Ø± ÙÛŒÙ„Ø¯</span>
        <select className="input" style={{maxWidth:150,fontSize:12}} value={f.showIfKey||""} onChange={e=>upd(i,"showIfKey",e.target.value)}><option value="">(Ù‡Ù…ÛŒØ´Ù‡ Ù†Ù…Ø§ÛŒØ´)</option>{fields.filter(x=>x.key!==f.key).map(x=><option key={x.key} value={x.key}>{x.label}</option>)}</select>
        <span style={{fontSize:12}}>=</span>
        <input className="input" style={{maxWidth:110,fontSize:12}} value={f.showIfVal||""} onChange={e=>upd(i,"showIfVal",e.target.value)} placeholder="Ù…Ù‚Ø¯Ø§Ø±"/>
      </div>
    </div>)}
    <button className="btn p" style={{marginTop:10}} onClick={save}>{editId?"Ø°Ø®ÛŒØ±Ù‡Ù” ÙˆÛŒØ±Ø§ÛŒØ´":"Ø°Ø®ÛŒØ±Ù‡ ÙØ±Ù…"}</button>
    <div className="card-p" style={{marginTop:14}}>
      <label className="row" style={{gap:8,alignItems:"center",cursor:"pointer"}}>
        <input type="checkbox" checked={isPublic} onChange={e=>setIsPublic(e.target.checked)}/>
        <b>Ø§ÛŒÙ† ÙØ±Ù… Ø¹Ù…ÙˆÙ…ÛŒ Ùˆ Ù‚Ø§Ø¨Ù„ Ø§Ø´ØªØ±Ø§Ú©â€ŒÚ¯Ø°Ø§Ø±ÛŒ Ø¨Ø§Ø´Ø¯</b>
      </label>
      <p style={{fontSize:12,color:"var(--muted)",marginTop:6}}>Ø¨Ø§ ÙØ¹Ø§Ù„â€ŒØ¨ÙˆØ¯Ù† Ø§ÛŒÙ† Ú¯Ø²ÛŒÙ†Ù‡ØŒ Ù‡Ø± ÙØ±Ø¯ÛŒ (Ø­ØªÛŒ Ø¨Ø¯ÙˆÙ† ÙˆØ±ÙˆØ¯ Ø¨Ù‡ Ø³Ø§Ù…Ø§Ù†Ù‡) Ø¨Ø§ Ø¨Ø§Ø² Ú©Ø±Ø¯Ù† Ù„ÛŒÙ†Ú© Ø§Ø®ØªØµØ§ØµÛŒ Ø²ÛŒØ± Ù…ÛŒâ€ŒØªÙˆØ§Ù†Ø¯ Ø§ÛŒÙ† ÙØ±Ù… Ø±Ø§ Ù…Ø´Ø§Ù‡Ø¯Ù‡ Ùˆ ØªÚ©Ù…ÛŒÙ„ Ú©Ù†Ø¯.</p>
      {isPublic&&publicSlug&&<div className="row" style={{gap:8,marginTop:8,alignItems:"center",flexWrap:"wrap"}}>
        <input className="input" readOnly value={publicUrl(publicSlug)} style={{flex:1,minWidth:220,fontSize:12}} onClick={e=>e.target.select()}/>
        <button className="btn g" type="button" onClick={()=>copyLink(publicSlug)}>Ú©Ù¾ÛŒ Ù„ÛŒÙ†Ú©</button>
      </div>}
      {isPublic&&!publicSlug&&<p style={{fontSize:12,color:"var(--brand)",marginTop:6}}>Ù„ÛŒÙ†Ú© Ù¾Ø³ Ø§Ø² Ø°Ø®ÛŒØ±Ù‡Ù” ÙØ±Ù… Ø³Ø§Ø®ØªÙ‡ Ù…ÛŒâ€ŒØ´ÙˆØ¯.</p>}
    </div>
    <p style={{fontSize:12,color:"var(--muted)",marginTop:10}}>ÙÛŒÙ„Ø¯ Â«Ú©Ø¯ Ù…Ù„ÛŒÂ» Ø¯Ø± Ø§Ù¾ ÛŒÚ© Ø¯Ú©Ù…Ù‡Ù” Â«ÙØ±Ø§Ø®ÙˆØ§Ù†Â» Ù…ÛŒâ€ŒØ³Ø§Ø²Ø¯ Ú©Ù‡ Ø¨Ø§ Ú©Ø¯ Ù…Ù„ÛŒØŒ ÙÛŒÙ„Ø¯Ù‡Ø§ÛŒ Ø¯Ø§Ø±Ø§ÛŒ Â«ÙØ±Ø§Ø®ÙˆØ§Ù† Ø®ÙˆØ¯Ú©Ø§Ø±Â» Ø±Ø§ Ø§Ø² Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø±Ø§Ù†Ù†Ø¯Ù‡ Ù¾Ø± Ù…ÛŒâ€ŒÚ©Ù†Ø¯.</p>
    <div style={{marginTop:20,paddingTop:16,borderTop:"2px solid var(--line)"}}>
      <h3 style={{marginTop:0}}>ÙØ±Ù…â€ŒÙ‡Ø§ÛŒ Ø³Ø§Ø®ØªÙ‡â€ŒØ´Ø¯Ù‡</h3>
      {list.length===0?<p className="muted">ÙØ±Ù…ÛŒ Ø³Ø§Ø®ØªÙ‡ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</p>:
      <div style={{overflowX:"auto"}}><table style={{fontSize:12.5,minWidth:560}}><thead><tr><th>Ø¹Ù†ÙˆØ§Ù†</th><th>ÙÛŒÙ„Ø¯Ù‡Ø§</th><th>ÙˆØ¶Ø¹ÛŒØª</th><th>Ø¹Ù…ÙˆÙ…ÛŒ</th><th>Ø¹Ù…Ù„ÛŒØ§Øª</th></tr></thead><tbody>
        {list.map(f=><tr key={f.id}>
          <td><b>{f.title}</b></td><td>{fa((f.schema||[]).length)}</td>
          <td>{f.is_active?<span className="badge b-ok">ÙØ¹Ø§Ù„</span>:<span className="badge b-no">ØºÛŒØ±ÙØ¹Ø§Ù„</span>}</td>
          <td>{f.public_enabled&&f.public_slug?<button className="btn g" onClick={()=>copyLink(f.public_slug)}>Ú©Ù¾ÛŒ Ù„ÛŒÙ†Ú©</button>:<span className="muted">â€”</span>}</td>
          <td style={{whiteSpace:"nowrap"}}>
            <button className="btn g" onClick={()=>editForm(f)}>ÙˆÛŒØ±Ø§ÛŒØ´</button>{" "}
            <button className="btn g" onClick={()=>viewSubs(f)}>Ù¾Ø§Ø³Ø®â€ŒÙ‡Ø§</button>{" "}
            <button className="btn g" onClick={()=>exportForm(f)}>â¤“ Ø§Ú©Ø³Ù„</button>{" "}
            <button className="btn g" onClick={()=>db.updForm(f.id,{is_active:f.is_active?0:1}).then(loadList)}>{f.is_active?"ØºÛŒØ±ÙØ¹Ø§Ù„":"ÙØ¹Ø§Ù„"}</button>{" "}
            <button className="btn d" onClick={()=>delForm(f)}>Ø­Ø°Ù</button>
          </td>
        </tr>)}
      </tbody></table></div>}
    </div>
    {subsFor&&<Modal title={"Ù¾Ø§Ø³Ø®â€ŒÙ‡Ø§ÛŒ ÙØ±Ù…: "+subsFor.form.title} onClose={()=>setSubsFor(null)}>
      {subsFor.submissions.length===0?<p className="muted">Ù¾Ø§Ø³Ø®ÛŒ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</p>:
      <div style={{overflowX:"auto"}}><table style={{fontSize:11.5,minWidth:600}}><thead><tr><th>ØªØ§Ø±ÛŒØ®</th><th>Ø«Ø¨Øªâ€ŒÚ©Ù†Ù†Ø¯Ù‡</th><th>Ø±Ø§Ù†Ù†Ø¯Ù‡</th>{(subsFor.form.schema||[]).map((c,i)=><th key={i}>{c.label}</th>)}</tr></thead><tbody>
        {subsFor.submissions.map(sb=><tr key={sb.id}><td style={{whiteSpace:"nowrap"}}>{fj(sb.created_at)}</td><td>{sb.by_name}</td><td>{(sb.driver_name||"").trim()||"â€”"}</td>
          {(subsFor.form.schema||[]).map((c,i)=>{ let val=sb.answers?(sb.answers[c.key]??sb.answers[c.label]??""):""; if(!val&&c.prefill){ const mp={first_name:"driver_first_name",last_name:"driver_last_name",mobile:"driver_mobile",gender:"driver_gender",line_code_in_line:"driver_line_code"}; val=sb[mp[c.prefill]||""]||""; } if(Array.isArray(val))val=val.join("ØŒ "); if(typeof val==="string"&&val.startsWith("data:image"))val="[ØªØµÙˆÛŒØ±]"; return <td key={i}>{val||"â€”"}</td>; })}
        </tr>)}
      </tbody></table></div>}
      <button className="btn p" style={{marginTop:10}} onClick={()=>exportForm(subsFor.form)}>â¤“ Ø®Ø±ÙˆØ¬ÛŒ Ø§Ú©Ø³Ù„</button>
    </Modal>}
    </div>);
}

function Cultural(){
  const [tab,setTab]=useState("add");
  const [types,setTypes]=useState([]);
  const [places,setPlaces]=useState([]);
  const [newType,setNewType]=useState({title:"",description:""});
  const [newPlace,setNewPlace]=useState({title:"",address:"",phone:""});
  // ÙØ±Ù… Ø«Ø¨Øª
  const [nid,setNid]=useState("");
  const [driver,setDriver]=useState(null);
  const [typeId,setTypeId]=useState("");
  const [placeId,setPlaceId]=useState("");
  const [adate,setAdate]=useState(todayJStr());
  const [hours,setHours]=useState("");
  const [note,setNote]=useState("");
  const [msg,setMsg]=useState("");
  // Ú¯Ø²Ø§Ø±Ø´
  const [rep,setRep]=useState(null);
  const [repType,setRepType]=useState("");
  const [from,setFrom]=useState("");
  const [to,setTo]=useState("");

  const loadTypes=()=>GET("/admin/cultural-types").then(setTypes).catch(()=>{});
  const loadPlaces=()=>GET("/admin/cultural-places").then(setPlaces).catch(()=>{});
  useEffect(()=>{loadTypes();loadPlaces();},[]);

  const saveType=async()=>{ if(!newType.title.trim())return; await SEND("POST","/admin/cultural-types",newType); setNewType({title:"",description:""}); loadTypes(); };
  const toggleType=async(it)=>{ await SEND("POST","/admin/cultural-types",{...it,is_active:it.is_active?0:1}); loadTypes(); };
  const delType=async(id)=>{ if(!confirm("Ø­Ø°Ù Ø§ÛŒÙ† Ù†ÙˆØ¹ ÙØ¹Ø§Ù„ÛŒØªØŸ"))return; await SEND("DELETE","/admin/cultural-types/"+id); loadTypes(); };
  const savePlace=async()=>{ if(!newPlace.title.trim())return; await SEND("POST","/admin/cultural-places",newPlace); setNewPlace({title:"",address:"",phone:""}); loadPlaces(); };
  const togglePlace=async(pl)=>{ await SEND("POST","/admin/cultural-places",{...pl,is_active:pl.is_active?0:1}); loadPlaces(); };
  const delPlace=async(id)=>{ if(!confirm("Ø­Ø°Ù Ø§ÛŒÙ† Ù…Ú©Ø§Ù†ØŸ"))return; await SEND("DELETE","/admin/cultural-places/"+id); loadPlaces(); };

  const lookup=async()=>{
    const n=nid.replace(/\D/g,""); if(n.length<8){setMsg("Ú©Ø¯ Ù…Ù„ÛŒ Ù…Ø¹ØªØ¨Ø± ÙˆØ§Ø±Ø¯ Ú©Ù†ÛŒØ¯");return;}
    try{ const r=await GET("/search?national_id="+n); if(r.type==="driver"){setDriver(r.driver);setMsg("");} else setMsg("Ø±Ø§Ù†Ù†Ø¯Ù‡ ÛŒØ§ÙØª Ù†Ø´Ø¯"); }
    catch(e){ setDriver(null); setMsg("Ø±Ø§Ù†Ù†Ø¯Ù‡â€ŒØ§ÛŒ Ø¨Ø§ Ø§ÛŒÙ† Ú©Ø¯ Ù…Ù„ÛŒ ÛŒØ§ÙØª Ù†Ø´Ø¯"); }
  };
  const addActivity=async()=>{
    const n=nid.replace(/\D/g,""); if(n.length<8){setMsg("Ú©Ø¯ Ù…Ù„ÛŒ Ù…Ø¹ØªØ¨Ø± ÙˆØ§Ø±Ø¯ Ú©Ù†ÛŒØ¯");return;}
    if(!typeId){setMsg("Ù†ÙˆØ¹ ÙØ¹Ø§Ù„ÛŒØª Ø±Ø§ Ø§Ù†ØªØ®Ø§Ø¨ Ú©Ù†ÛŒØ¯");return;}
    if(!adate){setMsg("ØªØ§Ø±ÛŒØ® ÙØ¹Ø§Ù„ÛŒØª Ø±Ø§ Ø§Ù†ØªØ®Ø§Ø¨ Ú©Ù†ÛŒØ¯");return;}
    try{ const r=await SEND("POST","/admin/cultural-activities",{type_id:+typeId,place_id:placeId?+placeId:null,driver_national_id:n,activity_jdate:adate,hours:hours||null,note});
      setMsg("âœ“ ÙØ¹Ø§Ù„ÛŒØª ÙØ±Ù‡Ù†Ú¯ÛŒ Ø¨Ø±Ø§ÛŒ "+(r.driver_name||"Ø±Ø§Ù†Ù†Ø¯Ù‡")+" Ø«Ø¨Øª Ø´Ø¯"); setNid("");setDriver(null);setTypeId("");setPlaceId("");setHours("");setNote(""); }
    catch(e){ setMsg(e.message||"Ø®Ø·Ø§ Ø¯Ø± Ø«Ø¨Øª"); }
  };

  const loadReport=()=>{ const p=[]; if(repType)p.push("type_id="+repType); if(from)p.push("from="+from); if(to)p.push("to="+to);
    GET("/admin/cultural-activities"+(p.length?"?"+p.join("&"):"")).then(setRep).catch(()=>{}); };
  useEffect(()=>{ if(tab==="report")loadReport(); },[tab]);
  const delActivity=async(id)=>{ if(!confirm("Ø­Ø°Ù Ø§ÛŒÙ† ÙØ¹Ø§Ù„ÛŒØªØŸ"))return; await SEND("DELETE","/admin/cultural-activities/"+id); loadReport(); };
  const exportRep=()=>{ if(!rep||!rep.rows.length)return;
    const ws=XLSX.utils.json_to_sheet(rep.rows.map(r=>({"ÙØ¹Ø§Ù„ÛŒØª":r.type_title,"Ù…Ú©Ø§Ù†":r.place_title,"Ú©Ø¯ Ù…Ù„ÛŒ":r.driver_national_id,"Ù†Ø§Ù… Ø±Ø§Ù†Ù†Ø¯Ù‡":r.driver_name,"ØªØ§Ø±ÛŒØ®":r.activity_jdate,"Ø³Ø§Ø¹Øª":r.hours,"Ø«Ø¨Øªâ€ŒÚ©Ù†Ù†Ø¯Ù‡":r.recorded_by_name,"ØªÙˆØ¶ÛŒØ­":r.note})));
    const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,"ÙØ¹Ø§Ù„ÛŒØª ÙØ±Ù‡Ù†Ú¯ÛŒ"); XLSX.writeFile(wb,"Ú¯Ø²Ø§Ø±Ø´_ÙØ¹Ø§Ù„ÛŒØª_ÙØ±Ù‡Ù†Ú¯ÛŒ.xlsx"); };

  return(<div className="admin-workspace-page">
    <div className="row" style={{gap:8,marginBottom:14,flexWrap:"wrap"}}>
      {[["add","â• Ø«Ø¨Øª ÙØ¹Ø§Ù„ÛŒØª"],["types","ğŸ­ Ø§Ù†ÙˆØ§Ø¹ ÙØ¹Ø§Ù„ÛŒØª"],["places","ğŸ“ Ù…Ú©Ø§Ù†â€ŒÙ‡Ø§"],["report","ğŸ“Š Ú¯Ø²Ø§Ø±Ø´â€ŒÚ¯ÛŒØ±ÛŒ"]].map(([k,l])=>
        <button key={k} className={"btn "+(tab===k?"p":"g")} onClick={()=>setTab(k)}>{l}</button>)}
    </div>

    {tab==="types"&&<div className="panel">
      <h3>ØªØ¹Ø±ÛŒÙ Ø§Ù†ÙˆØ§Ø¹ ÙØ¹Ø§Ù„ÛŒØª ÙØ±Ù‡Ù†Ú¯ÛŒ</h3>
      <p style={{fontSize:13,color:"var(--muted)",marginBottom:10}}>Ù…Ø«Ù„: Ø³Ø±ÙˆÛŒØ³â€ŒØ¯Ù‡ÛŒ ØµÙ„ÙˆØ§ØªÛŒØŒ Ø®Ø¯Ù…Øªâ€ŒØ±Ø³Ø§Ù†ÛŒ Ø¯Ø± Ú†Ø±Ø§Øºâ€ŒØ¨Ø±Ø§ØªØŒ Ø­Ù…Ù„â€ŒÙˆÙ†Ù‚Ù„ Ø±Ø§ÛŒÚ¯Ø§Ù† Ø²Ø§Ø¦Ø± Ùˆ â€¦</p>
      <div className="row" style={{gap:8,flexWrap:"wrap",marginBottom:12}}>
        <input className="input" style={{maxWidth:220}} placeholder="Ø¹Ù†ÙˆØ§Ù† ÙØ¹Ø§Ù„ÛŒØª" value={newType.title} onChange={e=>setNewType({...newType,title:e.target.value})}/>
        <input className="input" style={{maxWidth:300,flex:1}} placeholder="ØªÙˆØ¶ÛŒØ­ (Ø§Ø®ØªÛŒØ§Ø±ÛŒ)" value={newType.description} onChange={e=>setNewType({...newType,description:e.target.value})}/>
        <button className="btn p" onClick={saveType}>Ø§ÙØ²ÙˆØ¯Ù†</button>
      </div>
      <div style={{overflowX:"auto"}}><table style={{fontSize:13,minWidth:480}}>
        <thead><tr><th>Ø¹Ù†ÙˆØ§Ù†</th><th>ØªÙˆØ¶ÛŒØ­</th><th>ÙˆØ¶Ø¹ÛŒØª</th><th>Ø¹Ù…Ù„ÛŒØ§Øª</th></tr></thead>
        <tbody>{types.map(it=><tr key={it.id}>
          <td style={{fontWeight:700}}>{it.title}</td><td style={{fontSize:12,color:"var(--muted)"}}>{it.description||"â€”"}</td>
          <td><span style={{color:it.is_active?"var(--ok)":"var(--muted)"}}>{it.is_active?"ÙØ¹Ø§Ù„":"ØºÛŒØ±ÙØ¹Ø§Ù„"}</span></td>
          <td><button className="btn g" style={{fontSize:11,padding:"3px 8px"}} onClick={()=>toggleType(it)}>{it.is_active?"ØºÛŒØ±ÙØ¹Ø§Ù„":"ÙØ¹Ø§Ù„"}</button> <button className="btn g" style={{fontSize:11,padding:"3px 8px",color:"var(--danger)"}} onClick={()=>delType(it.id)}>Ø­Ø°Ù</button></td>
        </tr>)}</tbody></table>
        {types.length===0&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>Ù‡Ù†ÙˆØ² ÙØ¹Ø§Ù„ÛŒØªÛŒ ØªØ¹Ø±ÛŒÙ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</p>}
      </div>
    </div>}

    {tab==="places"&&<div className="panel">
      <h3>Ù…Ø¯ÛŒØ±ÛŒØª Ù…Ú©Ø§Ù†â€ŒÙ‡Ø§ÛŒ Ø®Ø¯Ù…Ø§Øª ÙØ±Ù‡Ù†Ú¯ÛŒ</h3>
      <p style={{fontSize:13,color:"var(--muted)",marginBottom:10}}>Ù…Ú©Ø§Ù†â€ŒÙ‡Ø§ÛŒÛŒ Ú©Ù‡ Ø®Ø¯Ù…Ø§Øª ÙØ±Ù‡Ù†Ú¯ÛŒ Ø¯Ø± Ø¢Ù†â€ŒÙ‡Ø§ Ø§Ø±Ø§Ø¦Ù‡ Ù…ÛŒâ€ŒØ´ÙˆØ¯ (Ø­Ø±Ù…ØŒ Ù…ÛŒØ§Ø¯ÛŒÙ†ØŒ Ù…Ø³ÛŒØ±Ù‡Ø§ÛŒ Ø²ÛŒØ§Ø±ØªÛŒ Ùˆ â€¦).</p>
      <div className="row" style={{gap:8,flexWrap:"wrap",marginBottom:12}}>
        <input className="input" style={{maxWidth:200}} placeholder="Ù†Ø§Ù… Ù…Ú©Ø§Ù†" value={newPlace.title} onChange={e=>setNewPlace({...newPlace,title:e.target.value})}/>
        <input className="input" style={{maxWidth:280,flex:1}} placeholder="Ø¢Ø¯Ø±Ø³" value={newPlace.address} onChange={e=>setNewPlace({...newPlace,address:e.target.value})}/>
        <input className="input" style={{maxWidth:140}} placeholder="ØªÙ„ÙÙ†" value={newPlace.phone} onChange={e=>setNewPlace({...newPlace,phone:e.target.value})}/>
        <button className="btn p" onClick={savePlace}>Ø§ÙØ²ÙˆØ¯Ù†</button>
      </div>
      <div style={{overflowX:"auto"}}><table style={{fontSize:13,minWidth:520}}>
        <thead><tr><th>Ù†Ø§Ù… Ù…Ú©Ø§Ù†</th><th>Ø¢Ø¯Ø±Ø³</th><th>ØªÙ„ÙÙ†</th><th>ÙˆØ¶Ø¹ÛŒØª</th><th>Ø¹Ù…Ù„ÛŒØ§Øª</th></tr></thead>
        <tbody>{places.map(pl=><tr key={pl.id}>
          <td style={{fontWeight:700}}>{pl.title}</td><td style={{fontSize:12,color:"var(--muted)"}}>{pl.address||"â€”"}</td><td dir="ltr">{fa(pl.phone||"â€”")}</td>
          <td><span style={{color:pl.is_active?"var(--ok)":"var(--muted)"}}>{pl.is_active?"ÙØ¹Ø§Ù„":"ØºÛŒØ±ÙØ¹Ø§Ù„"}</span></td>
          <td><button className="btn g" style={{fontSize:11,padding:"3px 8px"}} onClick={()=>togglePlace(pl)}>{pl.is_active?"ØºÛŒØ±ÙØ¹Ø§Ù„":"ÙØ¹Ø§Ù„"}</button> <button className="btn g" style={{fontSize:11,padding:"3px 8px",color:"var(--danger)"}} onClick={()=>delPlace(pl.id)}>Ø­Ø°Ù</button></td>
        </tr>)}</tbody></table>
        {places.length===0&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>Ù‡Ù†ÙˆØ² Ù…Ú©Ø§Ù†ÛŒ ØªØ¹Ø±ÛŒÙ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</p>}
      </div>
    </div>}

    {tab==="add"&&<div className="panel">
      <h3>Ø«Ø¨Øª ÙØ¹Ø§Ù„ÛŒØª ÙØ±Ù‡Ù†Ú¯ÛŒ Ø±Ø§Ù†Ù†Ø¯Ù‡</h3>
      <label className="label">Ú©Ø¯ Ù…Ù„ÛŒ Ø±Ø§Ù†Ù†Ø¯Ù‡</label>
      <div className="row" style={{gap:8}}>
        <input className="input" dir="ltr" maxLength="10" style={{maxWidth:200}} placeholder="Ú©Ø¯ Ù…Ù„ÛŒ" value={nid} onChange={e=>setNid(e.target.value)}/>
        <button className="btn g" onClick={lookup}>ğŸ” ÙØ±Ø§Ø®ÙˆØ§Ù† Ø±Ø§Ù†Ù†Ø¯Ù‡</button>
      </div>
      {driver&&<div style={{background:"#eef7f3",borderRadius:10,padding:12,margin:"10px 0",border:"1px solid #cfe8df"}}>
        <b>{driver.first_name} {driver.last_name}</b>
        <div style={{fontSize:12.5,color:"var(--muted)",marginTop:4}}>Ù…ÙˆØ¨Ø§ÛŒÙ„: {fa(driver.mobile||"â€”")} Â· Ù†ÙˆØ¹: {driver.driver_type||"â€”"} Â· Ú©Ø¯ Ø¨Ù‡Ø±Ù‡â€ŒØ¨Ø±Ø¯Ø§Ø±ÛŒ: {fa(driver.operating_code||"â€”")}</div>
      </div>}
      <label className="label" style={{marginTop:10}}>Ù†ÙˆØ¹ ÙØ¹Ø§Ù„ÛŒØª ÙØ±Ù‡Ù†Ú¯ÛŒ</label>
      <select className="input" value={typeId} onChange={e=>setTypeId(e.target.value)}>
        <option value="">â€” Ø§Ù†ØªØ®Ø§Ø¨ Ú©Ù†ÛŒØ¯ â€”</option>
        {types.filter(it=>it.is_active).map(it=><option key={it.id} value={it.id}>{it.title}</option>)}
      </select>
      <label className="label" style={{marginTop:10}}>Ù…Ú©Ø§Ù† Ø®Ø¯Ù…Ø§Øª</label>
      <select className="input" value={placeId} onChange={e=>setPlaceId(e.target.value)}>
        <option value="">â€” Ø¨Ø¯ÙˆÙ† Ù…Ú©Ø§Ù† â€”</option>
        {places.filter(pl=>pl.is_active).map(pl=><option key={pl.id} value={pl.id}>{pl.title}{pl.address?(" â€” "+pl.address):""}</option>)}
      </select>
      <div className="row" style={{gap:10,marginTop:10,flexWrap:"wrap"}}>
        <div style={{flex:1,minWidth:150}}><label className="label">ØªØ§Ø±ÛŒØ® ÙØ¹Ø§Ù„ÛŒØª</label><JDate value={adate} onChange={setAdate} jalali/></div>
        <div style={{flex:1,minWidth:120}}><label className="label">Ù…Ø¯Øª (Ø³Ø§Ø¹Øª)</label><input className="input" type="number" min="0" step="0.5" placeholder="Ø§Ø®ØªÛŒØ§Ø±ÛŒ" value={hours} onChange={e=>setHours(e.target.value)}/></div>
      </div>
      <label className="label" style={{marginTop:10}}>ØªÙˆØ¶ÛŒØ­Ø§Øª (Ø§Ø®ØªÛŒØ§Ø±ÛŒ)</label>
      <input className="input" value={note} onChange={e=>setNote(e.target.value)}/>
      <button className="btn p" style={{marginTop:14}} onClick={addActivity}>Ø«Ø¨Øª ÙØ¹Ø§Ù„ÛŒØª ÙØ±Ù‡Ù†Ú¯ÛŒ</button>
      {msg&&<p style={{marginTop:10,color:msg.startsWith("âœ“")?"var(--ok)":"var(--danger)",fontSize:13,fontWeight:700}}>{msg}</p>}
    </div>}

    {tab==="report"&&<div className="panel">
      <h3>Ú¯Ø²Ø§Ø±Ø´ ÙØ¹Ø§Ù„ÛŒØªâ€ŒÙ‡Ø§ÛŒ ÙØ±Ù‡Ù†Ú¯ÛŒ</h3>
      <div className="filters" style={{flexWrap:"wrap",gap:8}}>
        <select className="input" style={{maxWidth:180}} value={repType} onChange={e=>setRepType(e.target.value)}>
          <option value="">Ù‡Ù…Ù‡Ù” ÙØ¹Ø§Ù„ÛŒØªâ€ŒÙ‡Ø§</option>
          {types.map(it=><option key={it.id} value={it.id}>{it.title}</option>)}
        </select>
        <span className="label">Ø§Ø²</span><JDate value={from} onChange={setFrom} jalali/>
        <span className="label">ØªØ§</span><JDate value={to} onChange={setTo} jalali/>
        <button className="btn p" onClick={loadReport}>Ø§Ø¹Ù…Ø§Ù„</button>
        <button className="btn g" onClick={()=>{setFrom("");setTo("");setRepType("");setTimeout(loadReport,0);}}>Ù¾Ø§Ú©</button>
        <button className="btn g" onClick={exportRep} disabled={!rep||!rep.rows.length}>â¤“ Ø§Ú©Ø³Ù„</button>
      </div>
      {rep&&<>
        {rep.summary&&rep.summary.length>0&&<div className="kpis" style={{marginTop:12}}>
          {rep.summary.map((s,i)=><div className="kpi" key={i}><div className="n">{fa(s.activity_count)}</div><div className="l">{s.title}{s.total_hours>0?(" Â· "+fa(s.total_hours)+" Ø³Ø§Ø¹Øª"):""}</div></div>)}
        </div>}
        <div style={{overflowX:"auto",marginTop:14}}><table style={{fontSize:12.5,minWidth:720}}>
          <thead><tr><th>ÙØ¹Ø§Ù„ÛŒØª</th><th>Ù…Ú©Ø§Ù†</th><th>Ø±Ø§Ù†Ù†Ø¯Ù‡</th><th>Ú©Ø¯ Ù…Ù„ÛŒ</th><th>ØªØ§Ø±ÛŒØ®</th><th>Ø³Ø§Ø¹Øª</th><th>Ø«Ø¨Øªâ€ŒÚ©Ù†Ù†Ø¯Ù‡</th><th></th></tr></thead>
          <tbody>{rep.rows.map(r=><tr key={r.id}>
            <td style={{fontWeight:700}}>{r.type_title}</td><td style={{fontSize:11.5}}>{r.place_title||r.location||"â€”"}</td><td>{r.driver_name||"â€”"}</td><td dir="ltr">{faPlain(r.driver_national_id)}</td>
            <td>{fa(r.activity_jdate)}</td><td>{r.hours?fa(r.hours):"â€”"}</td><td style={{fontSize:11}}>{r.recorded_by_name||"â€”"}</td>
            <td><button className="btn g" style={{fontSize:11,padding:"2px 7px",color:"var(--danger)"}} onClick={()=>delActivity(r.id)}>Ø­Ø°Ù</button></td>
          </tr>)}</tbody>
        </table>
        {rep.rows.length===0&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>Ù…ÙˆØ±Ø¯ÛŒ ÛŒØ§ÙØª Ù†Ø´Ø¯.</p>}</div>
      </>}
    </div>}
  </div>);
}

function Welfare(){
  const [tab,setTab]=useState("grant");
  const [items,setItems]=useState([]);
  const [places,setPlaces]=useState([]);
  const [newItem,setNewItem]=useState({title:"",description:""});
  const [newPlace,setNewPlace]=useState({title:"",address:"",phone:""});
  // ÙØ±Ù… ØªØ­ÙˆÛŒÙ„
  const [nid,setNid]=useState("");
  const [driver,setDriver]=useState(null);
  const [grantItem,setGrantItem]=useState("");
  const [grantPlace,setGrantPlace]=useState("");
  const [gdate,setGdate]=useState(todayJStr());
  const [count,setCount]=useState(1);
  const [note,setNote]=useState("");
  const [msg,setMsg]=useState("");
  // Ú¯Ø²Ø§Ø±Ø´
  const [rep,setRep]=useState(null);
  const [repItem,setRepItem]=useState("");
  const [from,setFrom]=useState("");
  const [to,setTo]=useState("");

  const loadItems=()=>GET("/admin/welfare-items").then(setItems).catch(()=>{});
  const loadPlaces=()=>GET("/admin/welfare-places").then(setPlaces).catch(()=>{});
  useEffect(()=>{loadItems();loadPlaces();},[]);

  const saveItem=async()=>{ if(!newItem.title.trim())return; await SEND("POST","/admin/welfare-items",newItem); setNewItem({title:"",description:""}); loadItems(); };
  const toggleItem=async(it)=>{ await SEND("POST","/admin/welfare-items",{...it,is_active:it.is_active?0:1}); loadItems(); };
  const delItem=async(id)=>{ if(!confirm("Ø­Ø°Ù Ø§ÛŒÙ† Ù†ÙˆØ¹ Ø±ÙØ§Ù‡ÛŒØªØŸ"))return; await SEND("DELETE","/admin/welfare-items/"+id); loadItems(); };
  const savePlace=async()=>{ if(!newPlace.title.trim())return; await SEND("POST","/admin/welfare-places",newPlace); setNewPlace({title:"",address:"",phone:""}); loadPlaces(); };
  const togglePlace=async(pl)=>{ await SEND("POST","/admin/welfare-places",{...pl,is_active:pl.is_active?0:1}); loadPlaces(); };
  const delPlace=async(id)=>{ if(!confirm("Ø­Ø°Ù Ø§ÛŒÙ† Ù…Ú©Ø§Ù†ØŸ"))return; await SEND("DELETE","/admin/welfare-places/"+id); loadPlaces(); };

  const lookup=async()=>{
    const n=nid.replace(/\D/g,""); if(n.length<8){setMsg("Ú©Ø¯ Ù…Ù„ÛŒ Ù…Ø¹ØªØ¨Ø± ÙˆØ§Ø±Ø¯ Ú©Ù†ÛŒØ¯");return;}
    try{ const r=await GET("/search?national_id="+n); if(r.type==="driver"){setDriver(r.driver);setMsg("");} else setMsg("Ø±Ø§Ù†Ù†Ø¯Ù‡ ÛŒØ§ÙØª Ù†Ø´Ø¯"); }
    catch(e){ setDriver(null); setMsg("Ø±Ø§Ù†Ù†Ø¯Ù‡â€ŒØ§ÛŒ Ø¨Ø§ Ø§ÛŒÙ† Ú©Ø¯ Ù…Ù„ÛŒ ÛŒØ§ÙØª Ù†Ø´Ø¯"); }
  };
  const grant=async()=>{
    const n=nid.replace(/\D/g,""); if(n.length<8){setMsg("Ú©Ø¯ Ù…Ù„ÛŒ Ù…Ø¹ØªØ¨Ø± ÙˆØ§Ø±Ø¯ Ú©Ù†ÛŒØ¯");return;}
    if(!grantItem){setMsg("Ù†ÙˆØ¹ Ø±ÙØ§Ù‡ÛŒØª Ø±Ø§ Ø§Ù†ØªØ®Ø§Ø¨ Ú©Ù†ÛŒØ¯");return;}
    try{ const r=await SEND("POST","/admin/welfare-grants",{item_id:+grantItem,place_id:grantPlace?+grantPlace:null,driver_national_id:n,count:+count,note,granted_jdate:gdate});
      setMsg("âœ“ Ø±ÙØ§Ù‡ÛŒØª Ø¨Ø±Ø§ÛŒ "+(r.driver_name||"Ø±Ø§Ù†Ù†Ø¯Ù‡")+" Ø«Ø¨Øª Ø´Ø¯"); setNid("");setDriver(null);setCount(1);setNote("");setGrantItem("");setGrantPlace(""); }
    catch(e){ setMsg(e.message||"Ø®Ø·Ø§ Ø¯Ø± Ø«Ø¨Øª"); }
  };

  const loadReport=()=>{ const p=[]; if(repItem)p.push("item_id="+repItem); if(from)p.push("from="+from); if(to)p.push("to="+to);
    GET("/admin/welfare-grants"+(p.length?"?"+p.join("&"):"")).then(setRep).catch(()=>{}); };
  useEffect(()=>{ if(tab==="report")loadReport(); },[tab]);
  const delGrant=async(id)=>{ if(!confirm("Ø­Ø°Ù Ø§ÛŒÙ† ØªØ­ÙˆÛŒÙ„ØŸ"))return; await SEND("DELETE","/admin/welfare-grants/"+id); loadReport(); };
  const exportRep=()=>{ if(!rep||!rep.rows.length)return;
    const ws=XLSX.utils.json_to_sheet(rep.rows.map(r=>({"Ø±ÙØ§Ù‡ÛŒØª":r.item_title,"Ù…Ú©Ø§Ù†":r.place_title,"Ø¢Ø¯Ø±Ø³":r.place_address,"Ú©Ø¯ Ù…Ù„ÛŒ":r.driver_national_id,"Ù†Ø§Ù… Ø±Ø§Ù†Ù†Ø¯Ù‡":r.driver_name,"Ù…ÙˆØ¨Ø§ÛŒÙ„":r.driver_mobile,"ØªØ¹Ø¯Ø§Ø¯":r.count,"ØªØ§Ø±ÛŒØ® ØªØ­ÙˆÛŒÙ„":r.granted_jdate,"Ø«Ø¨Øªâ€ŒÚ©Ù†Ù†Ø¯Ù‡":r.granted_by_name,"ØªÙˆØ¶ÛŒØ­":r.note})));
    const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,"Ø±ÙØ§Ù‡ÛŒØ§Øª"); XLSX.writeFile(wb,"Ú¯Ø²Ø§Ø±Ø´_Ø±ÙØ§Ù‡ÛŒØ§Øª.xlsx"); };

  return(<div className="admin-workspace-page">
    <div className="row" style={{gap:8,marginBottom:14,flexWrap:"wrap"}}>
      {[["grant","â• ØªØ­ÙˆÛŒÙ„ Ø±ÙØ§Ù‡ÛŒØª"],["items","ğŸ Ø§Ù†ÙˆØ§Ø¹ Ø±ÙØ§Ù‡ÛŒØ§Øª"],["places","ğŸ“ Ù…Ú©Ø§Ù†â€ŒÙ‡Ø§"],["report","ğŸ“Š Ú¯Ø²Ø§Ø±Ø´â€ŒÚ¯ÛŒØ±ÛŒ"]].map(([k,l])=>
        <button key={k} className={"btn "+(tab===k?"p":"g")} onClick={()=>setTab(k)}>{l}</button>)}
    </div>

    {tab==="items"&&<div className="panel">
      <h3>ØªØ¹Ø±ÛŒÙ Ø§Ù†ÙˆØ§Ø¹ Ø±ÙØ§Ù‡ÛŒØ§Øª</h3>
      <p style={{fontSize:13,color:"var(--muted)",marginBottom:10}}>Ù…Ø«Ù„: Ø¨Ù† Ø§Ø³ØªØ®Ø± Ø±Ø§ÛŒÚ¯Ø§Ù†ØŒ Ø¨Ø³ØªÙ‡ Ù…Ø¹ÛŒØ´ØªÛŒØŒ Ø¨Ù† Ø®Ø±ÛŒØ¯ØŒ Ù‡Ø¯ÛŒÙ‡Ù” Ù…Ù†Ø§Ø³Ø¨ØªÛŒ Ùˆ â€¦</p>
      <div className="row" style={{gap:8,flexWrap:"wrap",marginBottom:12}}>
        <input className="input" style={{maxWidth:220}} placeholder="Ø¹Ù†ÙˆØ§Ù† Ø±ÙØ§Ù‡ÛŒØª" value={newItem.title} onChange={e=>setNewItem({...newItem,title:e.target.value})}/>
        <input className="input" style={{maxWidth:300,flex:1}} placeholder="ØªÙˆØ¶ÛŒØ­ (Ø§Ø®ØªÛŒØ§Ø±ÛŒ)" value={newItem.description} onChange={e=>setNewItem({...newItem,description:e.target.value})}/>
        <button className="btn p" onClick={saveItem}>Ø§ÙØ²ÙˆØ¯Ù†</button>
      </div>
      <div style={{overflowX:"auto"}}><table style={{fontSize:13,minWidth:480}}>
        <thead><tr><th>Ø¹Ù†ÙˆØ§Ù†</th><th>ØªÙˆØ¶ÛŒØ­</th><th>ÙˆØ¶Ø¹ÛŒØª</th><th>Ø¹Ù…Ù„ÛŒØ§Øª</th></tr></thead>
        <tbody>{items.map(it=><tr key={it.id}>
          <td style={{fontWeight:700}}>{it.title}</td><td style={{fontSize:12,color:"var(--muted)"}}>{it.description||"â€”"}</td>
          <td><span style={{color:it.is_active?"var(--ok)":"var(--muted)"}}>{it.is_active?"ÙØ¹Ø§Ù„":"ØºÛŒØ±ÙØ¹Ø§Ù„"}</span></td>
          <td><button className="btn g" style={{fontSize:11,padding:"3px 8px"}} onClick={()=>toggleItem(it)}>{it.is_active?"ØºÛŒØ±ÙØ¹Ø§Ù„":"ÙØ¹Ø§Ù„"}</button> <button className="btn g" style={{fontSize:11,padding:"3px 8px",color:"var(--danger)"}} onClick={()=>delItem(it.id)}>Ø­Ø°Ù</button></td>
        </tr>)}</tbody></table>
        {items.length===0&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>Ù‡Ù†ÙˆØ² Ø±ÙØ§Ù‡ÛŒØªÛŒ ØªØ¹Ø±ÛŒÙ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</p>}
      </div>
    </div>}

    {tab==="places"&&<div className="panel">
      <h3>Ù…Ø¯ÛŒØ±ÛŒØª Ù…Ú©Ø§Ù†â€ŒÙ‡Ø§ÛŒ Ø§Ø±Ø§Ø¦Ù‡Ù” Ø±ÙØ§Ù‡ÛŒØª</h3>
      <p style={{fontSize:13,color:"var(--muted)",marginBottom:10}}>Ù…Ø«Ù„: Ø§Ø³ØªØ®Ø± ÙÙ„Ø§Ù†ØŒ Ø¨Ø§Ø´Ú¯Ø§Ù‡ ÙÙ„Ø§Ù† â€” Ø¨Ø§ Ù†Ø§Ù…ØŒ Ø¢Ø¯Ø±Ø³ Ùˆ ØªÙ„ÙÙ†.</p>
      <div className="row" style={{gap:8,flexWrap:"wrap",marginBottom:12}}>
        <input className="input" style={{maxWidth:200}} placeholder="Ù†Ø§Ù… Ù…Ú©Ø§Ù†" value={newPlace.title} onChange={e=>setNewPlace({...newPlace,title:e.target.value})}/>
        <input className="input" style={{maxWidth:280,flex:1}} placeholder="Ø¢Ø¯Ø±Ø³" value={newPlace.address} onChange={e=>setNewPlace({...newPlace,address:e.target.value})}/>
        <input className="input" style={{maxWidth:140}} placeholder="ØªÙ„ÙÙ†" value={newPlace.phone} onChange={e=>setNewPlace({...newPlace,phone:e.target.value})}/>
        <button className="btn p" onClick={savePlace}>Ø§ÙØ²ÙˆØ¯Ù†</button>
      </div>
      <div style={{overflowX:"auto"}}><table style={{fontSize:13,minWidth:520}}>
        <thead><tr><th>Ù†Ø§Ù… Ù…Ú©Ø§Ù†</th><th>Ø¢Ø¯Ø±Ø³</th><th>ØªÙ„ÙÙ†</th><th>ÙˆØ¶Ø¹ÛŒØª</th><th>Ø¹Ù…Ù„ÛŒØ§Øª</th></tr></thead>
        <tbody>{places.map(pl=><tr key={pl.id}>
          <td style={{fontWeight:700}}>{pl.title}</td><td style={{fontSize:12,color:"var(--muted)"}}>{pl.address||"â€”"}</td><td dir="ltr">{fa(pl.phone||"â€”")}</td>
          <td><span style={{color:pl.is_active?"var(--ok)":"var(--muted)"}}>{pl.is_active?"ÙØ¹Ø§Ù„":"ØºÛŒØ±ÙØ¹Ø§Ù„"}</span></td>
          <td><button className="btn g" style={{fontSize:11,padding:"3px 8px"}} onClick={()=>togglePlace(pl)}>{pl.is_active?"ØºÛŒØ±ÙØ¹Ø§Ù„":"ÙØ¹Ø§Ù„"}</button> <button className="btn g" style={{fontSize:11,padding:"3px 8px",color:"var(--danger)"}} onClick={()=>delPlace(pl.id)}>Ø­Ø°Ù</button></td>
        </tr>)}</tbody></table>
        {places.length===0&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>Ù‡Ù†ÙˆØ² Ù…Ú©Ø§Ù†ÛŒ ØªØ¹Ø±ÛŒÙ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</p>}
      </div>
    </div>}

    {tab==="grant"&&<div className="panel">
      <h3>Ø«Ø¨Øª ØªØ­ÙˆÛŒÙ„ Ø±ÙØ§Ù‡ÛŒØª Ø¨Ù‡ Ø±Ø§Ù†Ù†Ø¯Ù‡</h3>
      <label className="label">Ú©Ø¯ Ù…Ù„ÛŒ Ø±Ø§Ù†Ù†Ø¯Ù‡</label>
      <div className="row" style={{gap:8}}>
        <input className="input" dir="ltr" maxLength="10" style={{maxWidth:200}} placeholder="Ú©Ø¯ Ù…Ù„ÛŒ" value={nid} onChange={e=>setNid(e.target.value)}/>
        <button className="btn g" onClick={lookup}>ğŸ” ÙØ±Ø§Ø®ÙˆØ§Ù† Ø±Ø§Ù†Ù†Ø¯Ù‡</button>
      </div>
      {driver&&<div style={{background:"#eef7f3",borderRadius:10,padding:12,margin:"10px 0",border:"1px solid #cfe8df"}}>
        <b>{driver.first_name} {driver.last_name}</b>
        <div style={{fontSize:12.5,color:"var(--muted)",marginTop:4}}>Ù…ÙˆØ¨Ø§ÛŒÙ„: {fa(driver.mobile||"â€”")} Â· Ù†ÙˆØ¹: {driver.driver_type||"â€”"} Â· Ú©Ø¯ Ø¨Ù‡Ø±Ù‡â€ŒØ¨Ø±Ø¯Ø§Ø±ÛŒ: {fa(driver.operating_code||"â€”")}</div>
      </div>}
      <label className="label" style={{marginTop:10}}>Ù†ÙˆØ¹ Ø±ÙØ§Ù‡ÛŒØª</label>
      <select className="input" value={grantItem} onChange={e=>setGrantItem(e.target.value)}>
        <option value="">â€” Ø§Ù†ØªØ®Ø§Ø¨ Ú©Ù†ÛŒØ¯ â€”</option>
        {items.filter(it=>it.is_active).map(it=><option key={it.id} value={it.id}>{it.title}</option>)}
      </select>
      <label className="label" style={{marginTop:10}}>Ù…Ú©Ø§Ù† Ø§Ø±Ø§Ø¦Ù‡ (Ø§Ø³ØªØ®Ø±/Ù…Ø±Ú©Ø²)</label>
      <select className="input" value={grantPlace} onChange={e=>setGrantPlace(e.target.value)}>
        <option value="">â€” Ø¨Ø¯ÙˆÙ† Ù…Ú©Ø§Ù† â€”</option>
        {places.filter(pl=>pl.is_active).map(pl=><option key={pl.id} value={pl.id}>{pl.title}{pl.address?(" â€” "+pl.address):""}</option>)}
      </select>
      <div className="row" style={{gap:10,marginTop:10,flexWrap:"wrap"}}>
        <div style={{flex:1,minWidth:140}}><label className="label">ØªØ§Ø±ÛŒØ® ØªØ­ÙˆÛŒÙ„</label><JDate value={gdate} onChange={setGdate} jalali/></div>
        <div style={{flex:1,minWidth:90}}><label className="label">ØªØ¹Ø¯Ø§Ø¯</label><input className="input" type="number" min="1" value={count} onChange={e=>setCount(e.target.value)}/></div>
      </div>
      <label className="label" style={{marginTop:10}}>ØªÙˆØ¶ÛŒØ­ (Ø§Ø®ØªÛŒØ§Ø±ÛŒ)</label>
      <input className="input" value={note} onChange={e=>setNote(e.target.value)}/>
      <button className="btn p" style={{marginTop:14}} onClick={grant}>Ø«Ø¨Øª ØªØ­ÙˆÛŒÙ„ Ø±ÙØ§Ù‡ÛŒØª</button>
      {msg&&<p style={{marginTop:10,color:msg.startsWith("âœ“")?"var(--ok)":"var(--danger)",fontSize:13,fontWeight:700}}>{msg}</p>}
    </div>}

    {tab==="report"&&<div className="panel">
      <h3>Ú¯Ø²Ø§Ø±Ø´ ØªØ­ÙˆÛŒÙ„ Ø±ÙØ§Ù‡ÛŒØ§Øª</h3>
      <div className="filters" style={{flexWrap:"wrap",gap:8}}>
        <select className="input" style={{maxWidth:180}} value={repItem} onChange={e=>setRepItem(e.target.value)}>
          <option value="">Ù‡Ù…Ù‡Ù” Ø±ÙØ§Ù‡ÛŒØ§Øª</option>
          {items.map(it=><option key={it.id} value={it.id}>{it.title}</option>)}
        </select>
        <span className="label">Ø§Ø²</span><JDate value={from} onChange={setFrom} jalali/>
        <span className="label">ØªØ§</span><JDate value={to} onChange={setTo} jalali/>
        <button className="btn p" onClick={loadReport}>Ø§Ø¹Ù…Ø§Ù„</button>
        <button className="btn g" onClick={()=>{setFrom("");setTo("");setRepItem("");setTimeout(loadReport,0);}}>Ù¾Ø§Ú©</button>
        <button className="btn g" onClick={exportRep} disabled={!rep||!rep.rows.length}>â¤“ Ø§Ú©Ø³Ù„</button>
      </div>
      {rep&&<>
        {rep.summary&&rep.summary.length>0&&<div className="kpis" style={{marginTop:12}}>
          {rep.summary.map((s,i)=><div className="kpi" key={i}><div className="n">{fa(s.total_count)}</div><div className="l">{s.title} ({fa(s.grant_count)} ØªØ­ÙˆÛŒÙ„)</div></div>)}
        </div>}
        <div style={{overflowX:"auto",marginTop:14}}><table style={{fontSize:12.5,minWidth:760}}>
          <thead><tr><th>Ø±ÙØ§Ù‡ÛŒØª</th><th>Ù…Ú©Ø§Ù†</th><th>Ø±Ø§Ù†Ù†Ø¯Ù‡</th><th>Ú©Ø¯ Ù…Ù„ÛŒ</th><th>ØªØ¹Ø¯Ø§Ø¯</th><th>ØªØ§Ø±ÛŒØ® ØªØ­ÙˆÛŒÙ„</th><th>Ø«Ø¨Øªâ€ŒÚ©Ù†Ù†Ø¯Ù‡</th><th></th></tr></thead>
          <tbody>{rep.rows.map(r=><tr key={r.id}>
            <td style={{fontWeight:700}}>{r.item_title}</td><td style={{fontSize:11.5}}>{r.place_title||"â€”"}</td><td>{r.driver_name||"â€”"}</td><td dir="ltr">{faPlain(r.driver_national_id)}</td>
            <td>{fa(r.count)}</td><td>{fa(r.granted_jdate)}</td><td style={{fontSize:11}}>{r.granted_by_name||"â€”"}</td>
            <td><button className="btn g" style={{fontSize:11,padding:"2px 7px",color:"var(--danger)"}} onClick={()=>delGrant(r.id)}>Ø­Ø°Ù</button></td>
          </tr>)}</tbody>
        </table>
        {rep.rows.length===0&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>Ù…ÙˆØ±Ø¯ÛŒ ÛŒØ§ÙØª Ù†Ø´Ø¯.</p>}</div>
      </>}
    </div>}
  </div>);
}

function GsmReport(){
  const [from,setFrom]=useState(""); const [to,setTo]=useState("");
  const [data,setData]=useState(null); const [loading,setLoading]=useState(false);
  const qs=()=>{ const p=[]; if(from)p.push("from="+from); if(to)p.push("to="+to); return p.length?("?"+p.join("&")):""; };
  const load=()=>{ setLoading(true); GET("/admin/gsm-locations"+qs()).then(setData).catch(()=>{}).finally(()=>setLoading(false)); };
  useEffect(()=>{load();},[]);
  return(<div className="panel"><h3>ğŸ“¶ Ú¯Ø²Ø§Ø±Ø´ Ù…ÙˆÙ‚Ø¹ÛŒØªâ€ŒÙ‡Ø§ÛŒ Ø¢Ù†ØªÙ† GSM</h3>
    <p style={{fontSize:13,color:"var(--muted)",marginBottom:10}}>Ù…ÙˆÙ‚Ø¹ÛŒØªâ€ŒÙ‡Ø§ÛŒÛŒ Ú©Ù‡ Ù‡Ù†Ú¯Ø§Ù… Ø®Ø§Ù…ÙˆØ´ Ø¨ÙˆØ¯Ù† GPS Ú©Ø§Ø±Ø¨Ø±ØŒ Ø§Ø² Ø·Ø±ÛŒÙ‚ Ø¢Ù†ØªÙ† Ù…Ø®Ø§Ø¨Ø±Ø§ØªÛŒ (GSM) Ø¨Ù‡â€ŒØµÙˆØ±Øª Ø­Ø¯ÙˆØ¯ÛŒ Ø«Ø¨Øª Ùˆ Ø§Ø±Ø³Ø§Ù„ Ø´Ø¯Ù‡â€ŒØ§Ù†Ø¯.</p>
    <div className="filters" style={{flexWrap:"wrap",gap:8}}>
      <span className="label">Ø§Ø²</span><JDate value={from} onChange={setFrom}/>
      <span className="label">ØªØ§</span><JDate value={to} onChange={setTo}/>
      <button className="btn p" onClick={load}>Ø§Ø¹Ù…Ø§Ù„</button>
      <button className="btn g" onClick={()=>{setFrom("");setTo("");setTimeout(load,0);}}>Ú©Ù„ Ø¯ÙˆØ±Ù‡</button>
    </div>
    {loading&&<p style={{color:"var(--muted)"}}>Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒâ€¦</p>}
    {data&&<>
      <div className="kpis" style={{marginTop:12}}>
        <div className="kpi"><div className="n">{fa(data.summary.total)}</div><div className="l">Ú©Ù„ Ù…ÙˆÙ‚Ø¹ÛŒØªâ€ŒÙ‡Ø§ÛŒ GSM</div></div>
        <div className="kpi"><div className="n">{fa(data.summary.users)}</div><div className="l">Ú©Ø§Ø±Ø¨Ø± Ø¨Ø§ Ù…ÙˆÙ‚Ø¹ÛŒØª GSM</div></div>
      </div>
      {data.by_user&&data.by_user.length>0&&<div style={{marginTop:14}}>
        <h4 style={{marginBottom:8}}>ØªÙÚ©ÛŒÚ© Ø¨Ø± Ø§Ø³Ø§Ø³ Ú©Ø§Ø±Ø¨Ø±</h4>
        <div style={{overflowX:"auto"}}>
          <table style={{fontSize:12.5,minWidth:420}}><thead><tr><th>Ù†Ø§Ù…</th><th>Ø³Ù…Øª</th><th>ØªØ¹Ø¯Ø§Ø¯</th><th>Ø¢Ø®Ø±ÛŒÙ†</th></tr></thead>
          <tbody>{data.by_user.map((u,i)=><tr key={i}><td style={{fontWeight:700}}>{u.name||"â€”"}</td><td style={{fontSize:11,color:"var(--muted)"}}>{u.role_title||"â€”"}</td><td>{fa(u.count)}</td><td style={{fontSize:11}}>{fj(u.last)}</td></tr>)}</tbody></table>
        </div>
      </div>}
      {data.rows&&data.rows.length>0&&<div style={{marginTop:16}}>
        <h4 style={{marginBottom:8}}>Ø¬Ø²Ø¦ÛŒØ§Øª Ù…ÙˆÙ‚Ø¹ÛŒØªâ€ŒÙ‡Ø§</h4>
        <div style={{overflowX:"auto",maxHeight:400,overflowY:"auto"}}>
          <table style={{fontSize:12,minWidth:480}}><thead><tr><th>Ù†Ø§Ù…</th><th>Ø²Ù…Ø§Ù†</th><th>Ù…ÙˆÙ‚Ø¹ÛŒØª</th></tr></thead>
          <tbody>{data.rows.slice(0,1000).map((r,i)=><tr key={i}><td>{r.name||"â€”"}</td><td style={{fontSize:11}}>{fj(r.captured_at)}</td>
            <td><a href={`https://www.google.com/maps?q=${r.lat},${r.lng}`} target="_blank" rel="noreferrer" style={{color:"var(--brand)"}}>Ù†Ù…Ø§ÛŒØ´ Ø±ÙˆÛŒ Ù†Ù‚Ø´Ù‡</a></td></tr>)}</tbody></table>
        </div>
      </div>}
      {data.summary.total===0&&<p style={{color:"var(--muted)",textAlign:"center",padding:20}}>Ù…ÙˆÙ‚Ø¹ÛŒØªÛŒ Ø§Ø² Ø·Ø±ÛŒÙ‚ GSM Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</p>}
    </>}
  </div>);
}


const MISSION_ROLE_LABELS={line_supervisor:"Ù†Ø§Ø¸Ø± Ø®Ø·",motor_patrol:"Ú¯Ø´Øª Ù…ÙˆØªÙˆØ±ÛŒ",vehicle_patrol:"Ø¨Ø§Ø²Ø±Ø³ Ú¯Ø´Øª Ø®ÙˆØ¯Ø±ÙˆÛŒÛŒ",resident_inspector:"Ø¨Ø§Ø²Ø±Ø³ Ù…Ù‚ÛŒÙ…",chief_inspector:"Ø³Ø±Ø¨Ø§Ø²Ø±Ø³",administrative_visit:"Ù†ÛŒØ±ÙˆÛŒ Ø§Ø¯Ø§Ø±ÛŒ",other:"Ø³Ø§ÛŒØ±"};

function MissionOperationsDashboard(){
  const [date,setDate]=useState(todayJStr());
  const [rows,setRows]=useState(null); const [loading,setLoading]=useState(false); const [err,setErr]=useState("");
  const [roleSummary,setRoleSummary]=useState(null);
  const [trendUser,setTrendUser]=useState(null);
  const load=()=>{ setLoading(true); setErr("");
    GET("/admin/mission-daily-performance"+(date?`?date=${date}`:"")).then(r=>setRows(r.items||[])).catch(e=>setErr(e.message)).finally(()=>setLoading(false));
    GET("/admin/role-dashboard-summary"+(date?`?date=${date}`:"")).then(r=>setRoleSummary(r.items||[])).catch(()=>setRoleSummary([])); };
  useEffect(()=>{load();},[]);
  const summary=(()=>{ if(!rows||!rows.length) return null;
    const withMission=rows.filter(r=>r.mission_source&&r.mission_source!=='none');
    const avg=withMission.length?Math.round(withMission.reduce((s,r)=>s+Number(r.weighted_achievement||0),0)/withMission.length*10)/10:0;
    const full=withMission.filter(r=>Number(r.weighted_achievement||0)>=90).length;
    const weak=withMission.filter(r=>Number(r.weighted_achievement||0)<50).length;
    return {total:rows.length,withMission:withMission.length,avg,full,weak}; })();
  return(<div className="panel admin-workspace-page"><h3>ğŸ§­ Ø¯Ø§Ø´Ø¨ÙˆØ±Ø¯ Ø¹Ù…Ù„ÛŒØ§Øª Ù…ÛŒØ¯Ø§Ù†ÛŒ</h3>
    <p style={{fontSize:13,color:"var(--muted)",marginBottom:10}}>Ø¹Ù…Ù„Ú©Ø±Ø¯ ÙˆØ²Ù†â€ŒØ¯Ø§Ø± Ø±ÙˆØ²Ø§Ù†Ù‡Ù” Ù†ÛŒØ±ÙˆÙ‡Ø§ÛŒ Ù…ÛŒØ¯Ø§Ù†ÛŒ (Ù†Ø§Ø¸Ø± Ø®Ø·ØŒ Ú¯Ø´Øª Ù…ÙˆØªÙˆØ±ÛŒØŒ Ø¨Ø§Ø²Ø±Ø³ Ù…Ù‚ÛŒÙ…ØŒ Ø¨Ø§Ø²Ø±Ø³ Ú¯Ø´Øª Ø®ÙˆØ¯Ø±ÙˆÛŒÛŒØŒ Ø³Ø±Ø¨Ø§Ø²Ø±Ø³) Ù†Ø³Ø¨Øª Ø¨Ù‡ Ù…Ø£Ù…ÙˆØ±ÛŒØª Ù…Ø¤Ø«Ø± Ø¢Ù†â€ŒÙ‡Ø§ (Ø§Ù„Ú¯ÙˆÛŒ Ø³Ù…Øª ÛŒØ§ Ù…Ø£Ù…ÙˆØ±ÛŒØª Ø§Ø®ØªØµØ§ØµÛŒ).</p>
    <div className="filters" style={{flexWrap:"wrap",gap:8,marginBottom:10}}>
      <span className="label">ØªØ§Ø±ÛŒØ®</span><JDate value={date} onChange={setDate} jalali/>
      <button className="btn p" onClick={load}>Ø§Ø¹Ù…Ø§Ù„</button>
    </div>
    {err&&<p style={{color:"var(--danger)"}}>{err}</p>}
    {loading&&<p style={{color:"var(--muted)"}}>Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒâ€¦</p>}
    {summary&&<div className="kpis" style={{marginBottom:14}}>
      <div className="kpi"><div className="n">{fa(summary.total)}</div><div className="l">Ú©Ù„ Ù†ÛŒØ±ÙˆÙ‡Ø§ÛŒ Ù…ÛŒØ¯Ø§Ù†ÛŒ</div></div>
      <div className="kpi"><div className="n">{fa(summary.withMission)}</div><div className="l">Ø¯Ø§Ø±Ø§ÛŒ Ù…Ø£Ù…ÙˆØ±ÛŒØª Ù…Ø¤Ø«Ø±</div></div>
      <div className="kpi"><div className="n">Ùª{fa(summary.avg)}</div><div className="l">Ù…ÛŒØ§Ù†Ú¯ÛŒÙ† ØªØ­Ù‚Ù‚ ÙˆØ²Ù†â€ŒØ¯Ø§Ø±</div></div>
      <div className="kpi"><div className="n">{fa(summary.full)}</div><div className="l">ØªØ­Ù‚Ù‚ â‰¥ Û¹Û°Ùª</div></div>
      <div className="kpi"><div className="n">{fa(summary.weak)}</div><div className="l">ØªØ­Ù‚Ù‚ &lt; ÛµÛ°Ùª (Ù†ÛŒØ§Ø²Ù…Ù†Ø¯ Ù¾ÛŒÚ¯ÛŒØ±ÛŒ)</div></div>
    </div>}
    {roleSummary&&roleSummary.length>0&&<div style={{marginBottom:16}}>
      <h4 style={{marginBottom:8,fontSize:14}}>ğŸ“‹ Ø®Ù„Ø§ØµÙ‡ Ø¨Ø± Ø§Ø³Ø§Ø³ Ø³Ù…Øª</h4>
      <div style={{overflowX:"auto"}}>
        <table style={{fontSize:12.5,minWidth:420}}><thead><tr><th>Ø³Ù…Øª</th><th>ØªØ¹Ø¯Ø§Ø¯ Ù†ÙØ±Ø§Øª</th><th>Ù…ÛŒØ§Ù†Ú¯ÛŒÙ† ØªØ­Ù‚Ù‚</th><th>Ù…Ø¬Ù…ÙˆØ¹ Ø§Ù…ØªÛŒØ§Ø²</th></tr></thead>
        <tbody>{roleSummary.map(g=>(<tr key={g.role_key}><td style={{fontWeight:700}}>{MISSION_ROLE_LABELS[g.role_key]||g.role_key}</td>
          <td>{fa(g.count)}</td><td>Ùª{fa(g.avg_achievement)}</td><td>{fa(Math.round(g.total_score*10)/10)}</td></tr>))}</tbody></table>
      </div>
    </div>}
    {rows&&<div style={{overflowX:"auto"}}>
      {rows.length>0&&<button className="btn g" style={{marginBottom:8}} onClick={()=>exportXlsx(rows.map(r=>({'Ù†Ø§Ù…':r.user_name,'Ø³Ù…Øª':r.role_title||MISSION_ROLE_LABELS[r.role_key]||r.role_key,
        'Ù…Ù†Ø¨Ø¹ Ù…Ø£Ù…ÙˆØ±ÛŒØª':r.mission_source==='user_override'?'Ø§Ø®ØªØµØ§ØµÛŒ':r.mission_source==='role_template'?'Ø§Ù„Ú¯ÙˆÛŒ Ø³Ù…Øª':'â€”',
        'Ø®Ø·ÙˆØ· ØªØ®ØµÛŒØµâ€ŒÛŒØ§ÙØªÙ‡':r.assigned_lines_count,'Ø®Ø·ÙˆØ· Ø¨Ø§Ø²Ø¯ÛŒØ¯Ø´Ø¯Ù‡':r.visited_lines_count,'Ø®Ø·ÙˆØ· ØªØ£ÛŒÛŒØ¯Ø´Ø¯Ù‡':r.validated_lines_count,
        'ØªØ­Ù‚Ù‚ ÙˆØ²Ù†â€ŒØ¯Ø§Ø± (Ùª)':r.weighted_achievement})),"Ø¹Ù…Ù„Ú©Ø±Ø¯ Ù…ÛŒØ¯Ø§Ù†ÛŒ",`Ø¹Ù…Ù„Ú©Ø±Ø¯_Ù…ÛŒØ¯Ø§Ù†ÛŒ_${date}.xlsx`)}>â¤“ Ø®Ø±ÙˆØ¬ÛŒ Ø§Ú©Ø³Ù„</button>}
      <table style={{fontSize:12.5,minWidth:640}}><thead><tr><th>Ù†Ø§Ù…</th><th>Ø³Ù…Øª</th><th>Ù…Ù†Ø¨Ø¹ Ù…Ø£Ù…ÙˆØ±ÛŒØª</th><th>Ø®Ø·ÙˆØ· ØªØ®ØµÛŒØµâ€ŒÛŒØ§ÙØªÙ‡</th><th>Ø®Ø·ÙˆØ· Ø¨Ø§Ø²Ø¯ÛŒØ¯Ø´Ø¯Ù‡</th><th>Ø®Ø·ÙˆØ· ØªØ£ÛŒÛŒØ¯Ø´Ø¯Ù‡</th><th>ØªØ­Ù‚Ù‚ ÙˆØ²Ù†â€ŒØ¯Ø§Ø±</th><th></th></tr></thead>
      <tbody>{rows.sort((a,b)=>Number(b.weighted_achievement||0)-Number(a.weighted_achievement||0)).map((r,i)=>{
        const wa=Number(r.weighted_achievement||0);
        const color=wa>=90?"var(--ok)":wa>=50?"var(--warning,#c99b23)":"var(--danger)";
        return(<React.Fragment key={i}><tr><td style={{fontWeight:700}}>{r.user_name}</td><td style={{fontSize:11,color:"var(--muted)"}}>{r.role_title||MISSION_ROLE_LABELS[r.role_key]||r.role_key}</td>
          <td style={{fontSize:11}}>{r.mission_source==='user_override'?'Ø§Ø®ØªØµØ§ØµÛŒ':r.mission_source==='role_template'?'Ø§Ù„Ú¯ÙˆÛŒ Ø³Ù…Øª':'â€”'}</td>
          <td>{fa(r.assigned_lines_count)}</td><td>{fa(r.visited_lines_count)}</td><td>{fa(r.validated_lines_count)}</td>
          <td style={{fontWeight:800,color}}>Ùª{fa(wa)}</td>
          <td><button className="btn g" style={{fontSize:11,padding:"3px 8px"}} onClick={()=>setTrendUser(trendUser===r.user_id?null:r.user_id)}>ğŸ“ˆ Ø±ÙˆÙ†Ø¯</button></td></tr>
        {trendUser===r.user_id&&<tr><td colSpan={8} style={{background:"#fafbfc",padding:14}}><MissionTrendChart userId={r.user_id} title={`Ø±ÙˆÙ†Ø¯ Û³Û° Ø±ÙˆØ² â€” ${r.user_name}`}/></td></tr>}
        </React.Fragment>);})}</tbody></table>
      {!rows.length&&<p style={{color:"var(--muted)",textAlign:"center",padding:20}}>Ø¨Ø±Ø§ÛŒ Ø§ÛŒÙ† ØªØ§Ø±ÛŒØ® Ø¹Ù…Ù„Ú©Ø±Ø¯ÛŒ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</p>}
    </div>}
  </div>);
}

const MISSION_METRIC_LABELS_FALLBACK={driver_attendance_percent:"Ø«Ø¨Øª Ø­Ø¶ÙˆØ± Ø±Ø§Ù†Ù†Ø¯Ú¯Ø§Ù†",vehicle_checklist_percent:"ØªÚ©Ù…ÛŒÙ„ Ú†Ú©â€ŒÙ„ÛŒØ³Øª Ø®ÙˆØ¯Ø±ÙˆÙ‡Ø§",expired_notice_percent:"ØªØ°Ú©Ø± Ø§Ø¹ØªØ¨Ø§Ø±Ø§Øª Ù…Ù†Ù‚Ø¶ÛŒ",subscription_debt_notice_percent:"ØªØ°Ú©Ø± Ø¨Ø¯Ù‡ÛŒ Ø¢Ø¨ÙˆÙ†Ù…Ø§Ù†",assigned_lines_visit_percent:"Ø¨Ø§Ø²Ø¯ÛŒØ¯ Ø®Ø·ÙˆØ· ØªØ®ØµÛŒØµâ€ŒÛŒØ§ÙØªÙ‡",subordinate_review_percent:"Ø¨Ø±Ø±Ø³ÛŒ Ø²ÛŒØ±Ù…Ø¬Ù…ÙˆØ¹Ù‡",station_visit_percent:"Ø¨Ø§Ø²Ø¯ÛŒØ¯ Ø§ÛŒØ³ØªÚ¯Ø§Ù‡â€ŒÙ‡Ø§",end_shift_report:"Ú¯Ø²Ø§Ø±Ø´ Ù¾Ø§ÛŒØ§Ù† Ø´ÛŒÙØª"};

function MissionTargetsEditor({metrics,targets,setTargets}){
  const add=()=>setTargets([...targets,{metric_key:metrics[0]?.metric_key||"",target_percent:70,weight:1,is_required:true}]);
  const upd=(i,k,v)=>{ const t=[...targets]; t[i]={...t[i],[k]:v}; setTargets(t); };
  const rm=(i)=>setTargets(targets.filter((_,x)=>x!==i));
  return(<div>
    {targets.map((t,i)=>(<div key={i} className="row" style={{gap:8,alignItems:"center",marginBottom:6,flexWrap:"wrap"}}>
      <select className="input" style={{maxWidth:220}} value={t.metric_key} onChange={e=>upd(i,'metric_key',e.target.value)}>
        {metrics.map(m=><option key={m.metric_key} value={m.metric_key}>{m.title||MISSION_METRIC_LABELS_FALLBACK[m.metric_key]||m.metric_key}</option>)}
      </select>
      <span className="label">Ù‡Ø¯ÙÙª</span><input className="input" type="number" min={0} max={100} style={{maxWidth:80}} value={t.target_percent} onChange={e=>upd(i,'target_percent',+e.target.value)}/>
      <span className="label">ÙˆØ²Ù†</span><input className="input" type="number" min={0} step={0.5} style={{maxWidth:70}} value={t.weight} onChange={e=>upd(i,'weight',+e.target.value)}/>
      <label style={{display:"flex",alignItems:"center",gap:4,fontSize:12}}><input type="checkbox" checked={!!t.is_required} onChange={e=>upd(i,'is_required',e.target.checked)}/>Ø§Ù„Ø²Ø§Ù…ÛŒ</label>
      <button className="btn g" onClick={()=>rm(i)}>Ø­Ø°Ù</button>
    </div>))}
    <button className="btn g" onClick={add}>â• Ø§ÙØ²ÙˆØ¯Ù† Ù‡Ø¯Ù</button>
  </div>);
}

function MissionTemplatesAdmin(){
  const [tab,setTab]=useState("templates");
  const [metrics,setMetrics]=useState([]);
  const [templates,setTemplates]=useState([]);
  const [title,setTitle]=useState(""); const [roleKey,setRoleKey]=useState("line_supervisor"); const [period,setPeriod]=useState("daily");
  const [isDefault,setIsDefault]=useState(true); const [targets,setTargets]=useState([]);
  const [editing,setEditing]=useState(null),[saving,setSaving]=useState(false);
  const recommended={
    line_supervisor:[['driver_attendance_percent',80,1],['vehicle_checklist_percent',30,1.5],['expired_notice_percent',100,2],['subscription_debt_notice_percent',100,2],['end_shift_report',100,1]],
    motor_patrol:[['assigned_lines_visit_percent',70,2],['driver_attendance_percent',40,1],['vehicle_checklist_percent',25,1.5],['expired_notice_percent',100,2],['subscription_debt_notice_percent',100,2],['station_visit_percent',70,1],['end_shift_report',100,1]],
    vehicle_patrol:[['assigned_lines_visit_percent',70,2],['driver_attendance_percent',35,1],['vehicle_checklist_percent',25,1.5],['expired_notice_percent',100,2],['subscription_debt_notice_percent',100,2],['subordinate_review_percent',50,2],['end_shift_report',100,1]],
    resident_inspector:[['driver_attendance_percent',80,1],['vehicle_checklist_percent',30,1.5],['expired_notice_percent',100,2],['subscription_debt_notice_percent',100,2],['subordinate_review_percent',100,2],['end_shift_report',100,1]],
    chief_inspector:[['assigned_lines_visit_percent',30,1],['subordinate_review_percent',60,3],['end_shift_report',100,1]]
  };
  const prepareRecommended=()=>{
    const existing=templates.find(t=>t.role_key===roleKey&&t.period==='daily'&&Number(t.is_default)&&!t.zone_id);
    setEditing(existing?.id||null);setPeriod('daily');setIsDefault(true);
    setTitle('Ù…Ø£Ù…ÙˆØ±ÛŒØª Ø±ÙˆØ²Ø§Ù†Ù‡ '+(MISSION_ROLE_LABELS[roleKey]||roleKey));
    setTargets((recommended[roleKey]||[]).map(([metric_key,target_percent,weight])=>({metric_key,target_percent,weight,is_required:true,minimum_count:null})));
    setMsg('Ù¾ÛŒØ´Ù†Ù‡Ø§Ø¯ Ø¨Ø± Ø§Ø³Ø§Ø³ Ø§Ù„Ú¯ÙˆÛŒ Ù…Ø±Ø¬Ø¹ Ø³Ø§Ù…Ø§Ù†Ù‡ Ø¢Ù…Ø§Ø¯Ù‡ Ø´Ø¯Ø› Ø§Ù‡Ø¯Ø§Ù Ø±Ø§ Ø¨Ø±Ø±Ø³ÛŒ Ùˆ Ø°Ø®ÛŒØ±Ù‡ Ú©Ù†ÛŒØ¯.');
  };
  const [msg,setMsg]=useState("");
  const [users,setUsers]=useState([]); const [ovUser,setOvUser]=useState(""); const [ovTargets,setOvTargets]=useState([]); const [overrides,setOverrides]=useState([]);
  const [settings,setSettings]=useState(null);
  const [from,setFrom]=useState(""); const [to,setTo]=useState(""); const [visitRows,setVisitRows]=useState(null);

  const loadMetrics=()=>GET("/admin/mission-metrics").then(setMetrics).catch(()=>{});
  const loadTemplates=()=>GET("/admin/mission-templates").then(setTemplates).catch(()=>{});
  const loadOverrides=()=>GET("/admin/user-mission-overrides"+(ovUser?`?user_id=${ovUser}`:"")).then(setOverrides).catch(()=>{});
  const loadSettings=()=>GET("/admin/mission-execution-settings").then(r=>{ const m={}; (r.items||[]).forEach(x=>m[x.setting_key]=x.setting_value); setSettings(m); }).catch(()=>{});
  const loadVisits=()=>{ const p=[]; if(from)p.push("from="+from); if(to)p.push("to="+to);
    GET("/admin/mission-visit-report"+(p.length?"?"+p.join("&"):"")).then(r=>setVisitRows(r.items||[])).catch(()=>setVisitRows([])); };

  useEffect(()=>{ loadMetrics(); loadTemplates(); db.users().then(setUsers).catch(()=>{}); },[]);
  useEffect(()=>{ if(tab==="overrides")loadOverrides(); if(tab==="settings")loadSettings(); if(tab==="visits")loadVisits(); },[tab]);

  const saveTemplate=async()=>{ if(saving)return; setMsg("");
    if(!title.trim()){setMsg("Ø¹Ù†ÙˆØ§Ù† Ø§Ù„Ú¯Ùˆ Ø±Ø§ ÙˆØ§Ø±Ø¯ Ú©Ù†ÛŒØ¯");return;}
    if(!targets.length){setMsg("Ø­Ø¯Ø§Ù‚Ù„ ÛŒÚ© Ù‡Ø¯Ù ØªØ¹Ø±ÛŒÙ Ú©Ù†ÛŒØ¯");return;}
    setSaving(true);
    try{ await SEND(editing?"PUT":"POST","/admin/mission-templates"+(editing?"/"+editing:""),{title:title.trim(),role_key:roleKey,period,is_default:isDefault,is_active:true,targets});
      (setMsg("âœ“ Ø§Ù„Ú¯Ùˆ Ø°Ø®ÛŒØ±Ù‡ Ø´Ø¯"),window.KhatyarToast?.success("âœ“ Ø§Ù„Ú¯Ùˆ Ø°Ø®ÛŒØ±Ù‡ Ø´Ø¯")); setTitle(""); setTargets([]); setEditing(null); await loadTemplates(); }
    catch(e){ setMsg(e.message||"Ø®Ø·Ø§ Ø¯Ø± Ø°Ø®ÛŒØ±Ù‡"); } finally{setSaving(false);} };
  const delTemplate=async(id)=>{ if(!confirm("Ø§ÛŒÙ† Ø§Ù„Ú¯ÙˆÛŒ Ù…Ø£Ù…ÙˆØ±ÛŒØª Ø­Ø°Ù Ø´ÙˆØ¯ØŸ"))return; await SEND("DELETE","/admin/mission-templates/"+id); loadTemplates(); };

  const saveOverride=async()=>{ setMsg("");
    if(!ovUser){setMsg("Ú©Ø§Ø±Ø¨Ø± Ø±Ø§ Ø§Ù†ØªØ®Ø§Ø¨ Ú©Ù†ÛŒØ¯");return;}
    if(!ovTargets.length){setMsg("Ø­Ø¯Ø§Ù‚Ù„ ÛŒÚ© Ù‡Ø¯Ù ØªØ¹Ø±ÛŒÙ Ú©Ù†ÛŒØ¯");return;}
    try{ await SEND("PUT","/admin/user-mission-overrides/"+ovUser,{period:"daily",is_active:true,targets:ovTargets});
      (setMsg("âœ“ Ù…Ø£Ù…ÙˆØ±ÛŒØª Ø§Ø®ØªØµØ§ØµÛŒ Ø°Ø®ÛŒØ±Ù‡ Ø´Ø¯"),window.KhatyarToast?.success("âœ“ Ù…Ø£Ù…ÙˆØ±ÛŒØª Ø§Ø®ØªØµØ§ØµÛŒ Ø°Ø®ÛŒØ±Ù‡ Ø´Ø¯")); setOvTargets([]); loadOverrides(); }
    catch(e){ setMsg(e.message||"Ø®Ø·Ø§ Ø¯Ø± Ø°Ø®ÛŒØ±Ù‡"); } };
  const delOverride=async(uid)=>{ if(!confirm("Ù…Ø£Ù…ÙˆØ±ÛŒØª Ø§Ø®ØªØµØ§ØµÛŒ Ø§ÛŒÙ† Ú©Ø§Ø±Ø¨Ø± Ø­Ø°Ù Ø´ÙˆØ¯ØŸ"))return; await SEND("DELETE","/admin/user-mission-overrides/"+uid+"?period=daily"); loadOverrides(); };

  const saveSettings=async()=>{ setMsg("");
    try{ const items=Object.entries(settings).map(([setting_key,setting_value])=>({setting_key,setting_value:String(setting_value)}));
      await SEND("PUT","/admin/mission-execution-settings",{items}); (setMsg("âœ“ ØªÙ†Ø¸ÛŒÙ…Ø§Øª Ø°Ø®ÛŒØ±Ù‡ Ø´Ø¯"),window.KhatyarToast?.success("âœ“ ØªÙ†Ø¸ÛŒÙ…Ø§Øª Ø°Ø®ÛŒØ±Ù‡ Ø´Ø¯")); }
    catch(e){ setMsg(e.message||"Ø®Ø·Ø§ Ø¯Ø± Ø°Ø®ÛŒØ±Ù‡"); } };

  const SETTINGS_LABELS={visit_min_duration_minutes:"Ø­Ø¯Ø§Ù‚Ù„ Ù…Ø¯Øª Ø¨Ø§Ø²Ø¯ÛŒØ¯ (Ø¯Ù‚ÛŒÙ‚Ù‡)",visit_min_checked_percent:"Ø­Ø¯Ø§Ù‚Ù„ Ø¯Ø±ØµØ¯ Ú†Ú©â€ŒÙ„ÛŒØ³Øªâ€ŒØ´Ø¯Ù‡ Ø¨Ø±Ø§ÛŒ ØªØ£ÛŒÛŒØ¯ Ø¨Ø§Ø²Ø¯ÛŒØ¯",
    visit_require_start_photo:"Ø§Ù„Ø²Ø§Ù… ØªØµÙˆÛŒØ± Ø´Ø±ÙˆØ¹ Ø¨Ø§Ø²Ø¯ÛŒØ¯ (true/false)",visit_require_finish_photo:"Ø§Ù„Ø²Ø§Ù… ØªØµÙˆÛŒØ± Ù¾Ø§ÛŒØ§Ù† Ø¨Ø§Ø²Ø¯ÛŒØ¯ (true/false)",
    visit_require_end_report:"Ø§Ù„Ø²Ø§Ù… Ú¯Ø²Ø§Ø±Ø´ Ù¾Ø§ÛŒØ§Ù† Ø¨Ø§Ø²Ø¯ÛŒØ¯ (true/false)",visit_geo_extra_radius_m:"Ø´Ø¹Ø§Ø¹ Ù…Ø¬Ø§Ø² Ø§Ø¶Ø§ÙÙ‡ Ø§Ø² Ù…Ø­Ø¯ÙˆØ¯Ù‡Ù” Ø®Ø· (Ù…ØªØ±)",
    visit_photo_width:"Ø¹Ø±Ø¶ ØªØµÙˆÛŒØ± Ø°Ø®ÛŒØ±Ù‡â€ŒØ´Ø¯Ù‡ (Ù¾ÛŒÚ©Ø³Ù„)",visit_photo_quality:"Ú©ÛŒÙÛŒØª ÙØ´Ø±Ø¯Ù‡â€ŒØ³Ø§Ø²ÛŒ ØªØµÙˆÛŒØ± (Ùª)"};

  return(<div className="panel admin-workspace-page admin-form-page"><h3>ğŸ¯ Ù…ÙˆØªÙˆØ± Ù…Ø£Ù…ÙˆØ±ÛŒØª â€” Ø§Ù„Ú¯ÙˆÙ‡Ø§ Ùˆ ØªÙ†Ø¸ÛŒÙ…Ø§Øª</h3>
    <div className="row page-switcher" style={{gap:8,marginBottom:14,flexWrap:"wrap"}}>
      {[["templates","ğŸ“ Ø§Ù„Ú¯ÙˆÙ‡Ø§ÛŒ Ù‡Ø± Ø³Ù…Øª"],["overrides","ğŸ‘¤ Ù…Ø£Ù…ÙˆØ±ÛŒØª Ø§Ø®ØªØµØ§ØµÛŒ Ú©Ø§Ø±Ø¨Ø±"],["settings","âš™ ØªÙ†Ø¸ÛŒÙ…Ø§Øª Ø§Ø¬Ø±Ø§ÛŒ Ø¨Ø§Ø²Ø¯ÛŒØ¯"],["visits","ğŸ“‘ Ú¯Ø²Ø§Ø±Ø´ Ø¨Ø§Ø²Ø¯ÛŒØ¯Ù‡Ø§ÛŒ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡"]].map(([k,l])=>
        <button key={k} className={"btn "+(tab===k?"p":"g")} onClick={()=>{setTab(k);setMsg("");}}>{l}</button>)}
    </div>
    {msg&&<p style={{color:msg.startsWith("âœ“")?"var(--ok)":"var(--danger)",marginBottom:10}}>{msg}</p>}

    {tab==="templates"&&<div>
      <div style={{border:"1px solid var(--line)",borderRadius:10,padding:12,marginBottom:16}}>
        <h4 style={{marginBottom:8}}>{editing?"ÙˆÛŒØ±Ø§ÛŒØ´ Ø§Ù„Ú¯ÙˆÛŒ Ù…Ø£Ù…ÙˆØ±ÛŒØª":"Ø§ÙØ²ÙˆØ¯Ù† Ø§Ù„Ú¯ÙˆÛŒ Ø¬Ø¯ÛŒØ¯"}</h4>
        <div className="row" style={{gap:8,flexWrap:"wrap",marginBottom:8}}>
          <div><label className="label">Ø¹Ù†ÙˆØ§Ù† Ø§Ù„Ú¯Ùˆ</label><input className="input" value={title} onChange={e=>setTitle(e.target.value)} placeholder="Ù…Ø«Ù„Ø§Ù‹ Ø§Ù„Ú¯ÙˆÛŒ Ø±ÙˆØ²Ø§Ù†Ù‡Ù” Ù†Ø§Ø¸Ø± Ø®Ø·"/></div>
          <div><label className="label">Ø³Ù…Øª</label><select className="input" value={roleKey} disabled={!!editing} onChange={e=>setRoleKey(e.target.value)}>
            {Object.entries(MISSION_ROLE_LABELS).filter(([k])=>k!=='administrative_visit'&&k!=='other').map(([k,l])=><option key={k} value={k}>{l}</option>)}
          </select></div>
          <div><label className="label">Ø¯ÙˆØ±Ù‡</label><select className="input" value={period} disabled={!!editing} onChange={e=>setPeriod(e.target.value)}>
            <option value="daily">Ø±ÙˆØ²Ø§Ù†Ù‡</option><option value="weekly">Ù‡ÙØªÚ¯ÛŒ</option><option value="monthly">Ù…Ø§Ù‡Ø§Ù†Ù‡</option></select></div>
          <label style={{display:"flex",alignItems:"center",gap:4,fontSize:12,marginTop:18}}><input type="checkbox" checked={isDefault} onChange={e=>setIsDefault(e.target.checked)}/>Ø§Ù„Ú¯ÙˆÛŒ Ù¾ÛŒØ´â€ŒÙØ±Ø¶ Ø§ÛŒÙ† Ø³Ù…Øª</label>
        </div>
        <MissionTargetsEditor metrics={metrics} targets={targets} setTargets={setTargets}/>
        <button className="btn g" disabled={saving} onClick={prepareRecommended}>Ø¢Ù…Ø§Ø¯Ù‡â€ŒØ³Ø§Ø²ÛŒ Ù¾ÛŒØ´Ù†Ù‡Ø§Ø¯ Ø±ÙˆØ²Ø§Ù†Ù‡ Ø§ÛŒÙ† Ø³Ù…Øª</button>
        <button className="btn p" style={{marginTop:10}} onClick={saveTemplate} disabled={saving}>{saving?"Ø¯Ø± Ø­Ø§Ù„ Ø°Ø®ÛŒØ±Ù‡â€¦":"Ø°Ø®ÛŒØ±Ù‡Ù” Ø§Ù„Ú¯Ùˆ"}</button>{editing&&<button className="btn g" disabled={saving} onClick={()=>{setEditing(null);setTitle("");setTargets([]);}}>Ø§Ù†ØµØ±Ø§Ù Ø§Ø² ÙˆÛŒØ±Ø§ÛŒØ´</button>}
      </div>
      <div style={{overflowX:"auto"}}>
        <table style={{fontSize:12.5,minWidth:560}}><thead><tr><th>Ø¹Ù†ÙˆØ§Ù†</th><th>Ø³Ù…Øª</th><th>Ø¯ÙˆØ±Ù‡</th><th>Ù¾ÛŒØ´â€ŒÙØ±Ø¶</th><th>ØªØ¹Ø¯Ø§Ø¯ Ø§Ù‡Ø¯Ø§Ù</th><th></th></tr></thead>
        <tbody>{templates.map(t=>(<tr key={t.id}><td style={{fontWeight:700}}>{t.title}</td><td>{MISSION_ROLE_LABELS[t.role_key]||t.role_key}</td>
          <td style={{fontSize:11}}>{t.period==='daily'?'Ø±ÙˆØ²Ø§Ù†Ù‡':t.period==='weekly'?'Ù‡ÙØªÚ¯ÛŒ':'Ù…Ø§Ù‡Ø§Ù†Ù‡'}</td>
          <td>{Number(t.is_default)?'âœ“':'â€”'}</td><td>{fa((t.targets||[]).length)}</td>
          <td><button className="btn g" disabled={saving} onClick={()=>{setEditing(t.id);setTitle(t.title);setRoleKey(t.role_key);setPeriod(t.period);setIsDefault(!!Number(t.is_default));setTargets((t.targets||[]).map(x=>({...x,is_required:!!Number(x.is_required)})));}}>ÙˆÛŒØ±Ø§ÛŒØ´ Ùˆ Ù…Ø´Ø§Ù‡Ø¯Ù‡ Ø§Ù‡Ø¯Ø§Ù</button></td></tr>))}</tbody></table>
        {!templates.length&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>Ù‡Ù†ÙˆØ² Ø§Ù„Ú¯ÙˆÛŒÛŒ ØªØ¹Ø±ÛŒÙ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</p>}
      </div>
    </div>}

    {tab==="overrides"&&<div>
      <div style={{border:"1px solid var(--line)",borderRadius:10,padding:12,marginBottom:16}}>
        <h4 style={{marginBottom:8}}>ØªØ¹Ø±ÛŒÙ Ù…Ø£Ù…ÙˆØ±ÛŒØª Ø§Ø®ØªØµØ§ØµÛŒ Ø¨Ø±Ø§ÛŒ ÛŒÚ© Ú©Ø§Ø±Ø¨Ø±</h4>
        <div className="row" style={{gap:8,marginBottom:8}}>
          <select className="input" style={{maxWidth:260}} value={ovUser} onChange={e=>setOvUser(e.target.value)}>
            <option value="">â€” Ø§Ù†ØªØ®Ø§Ø¨ Ú©Ø§Ø±Ø¨Ø± â€”</option>
            {users.map(u=><option key={u.id} value={u.id}>{u.first_name} {u.last_name} â€” {u.role_title||''}</option>)}
          </select>
        </div>
        <MissionTargetsEditor metrics={metrics} targets={ovTargets} setTargets={setOvTargets}/>
        <button className="btn p" style={{marginTop:10}} onClick={saveOverride}>Ø°Ø®ÛŒØ±Ù‡Ù” Ù…Ø£Ù…ÙˆØ±ÛŒØª Ø§Ø®ØªØµØ§ØµÛŒ (Ø±ÙˆØ²Ø§Ù†Ù‡)</button>
      </div>
      <div style={{overflowX:"auto"}}>
        <table style={{fontSize:12.5,minWidth:420}}><thead><tr><th>Ú©Ø§Ø±Ø¨Ø±</th><th>Ø¯ÙˆØ±Ù‡</th><th>ØªØ¹Ø¯Ø§Ø¯ Ø§Ù‡Ø¯Ø§Ù</th><th></th></tr></thead>
        <tbody>{overrides.map(o=>(<tr key={o.id}><td style={{fontWeight:700}}>{o.user_name}</td><td style={{fontSize:11}}>{o.period}</td>
          <td>{fa((o.targets||[]).length)}</td><td><button className="btn g" onClick={()=>delOverride(o.user_id)}>Ø­Ø°Ù</button></td></tr>))}</tbody></table>
        {!overrides.length&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>Ù…Ø£Ù…ÙˆØ±ÛŒØª Ø§Ø®ØªØµØ§ØµÛŒ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</p>}
      </div>
    </div>}

    {tab==="settings"&&settings&&<div style={{maxWidth:480}}>
      {Object.keys(SETTINGS_LABELS).map(k=>(<div key={k} style={{marginBottom:10}}>
        <label className="label">{SETTINGS_LABELS[k]}</label>
        <input className="input" value={settings[k]??''} onChange={e=>setSettings({...settings,[k]:e.target.value})}/>
      </div>))}
      <button className="btn p" onClick={saveSettings}>Ø°Ø®ÛŒØ±Ù‡Ù” ØªÙ†Ø¸ÛŒÙ…Ø§Øª</button>
    </div>}

    {tab==="visits"&&<div>
      <div className="filters" style={{flexWrap:"wrap",gap:8,marginBottom:10}}>
        <span className="label">Ø§Ø²</span><JDate value={from} onChange={setFrom} jalali/>
        <span className="label">ØªØ§</span><JDate value={to} onChange={setTo} jalali/>
        <button className="btn p" onClick={loadVisits}>Ø§Ø¹Ù…Ø§Ù„</button>
      </div>
      <div style={{overflowX:"auto"}}>
        <table style={{fontSize:12,minWidth:640}}><thead><tr><th>Ù†ÛŒØ±Ùˆ</th><th>Ø³Ù…Øª</th><th>Ø®Ø·</th><th>Ø´Ø±ÙˆØ¹</th><th>Ù…Ø¯Øª (Ø¯Ù‚ÛŒÙ‚Ù‡)</th><th>ØªØ£ÛŒÛŒØ¯Ø´Ø¯Ù‡</th><th>Ø¯Ø±ØµØ¯ Ø§Ø¹ØªØ¨Ø§Ø±Ø³Ù†Ø¬ÛŒ</th></tr></thead>
        <tbody>{(visitRows||[]).map((v,i)=>(<tr key={i}><td style={{fontWeight:700}}>{v.user_name}</td><td style={{fontSize:11,color:"var(--muted)"}}>{v.role_title||''}</td>
          <td style={{fontSize:11}}>{v.line_code} ({v.origin}â€“{v.destination})</td><td style={{fontSize:11}}>{fj(v.started_at)}</td>
          <td>{v.duration_minutes!=null?fa(Math.round(v.duration_minutes)):'â€”'}</td>
          <td>{Number(v.validated)?<span style={{color:"var(--ok)"}}>âœ“</span>:<span style={{color:"var(--danger)"}}>âœ—</span>}</td>
          <td>Ùª{fa(v.validation_percent)}</td></tr>))}</tbody></table>
        {visitRows&&!visitRows.length&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>Ø¨Ø§Ø²Ø¯ÛŒØ¯ÛŒ Ø¯Ø± Ø§ÛŒÙ† Ø¨Ø§Ø²Ù‡ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</p>}
      </div>
    </div>}
  </div>);
}

function MissionTrendChart({userId,title,days}){
  const [data,setData]=useState(null);
  const ref=useRef();
  useEffect(()=>{ GET(`/admin/mission-trend?days=${days||30}`+(userId?`&user_id=${userId}`:"")).then(setData).catch(()=>setData(null)); },[userId,days]);
  useEffect(()=>{
    if(!data||!ref.current) return;
    return khMountChart(()=>[ref.current,{type:"line",
      data:{labels:data.items.map(x=>x.jdate),
        datasets:[
          {label:"Ø¯Ø±ØµØ¯ ØªØ­Ù‚Ù‚",data:data.items.map(x=>x.achievement),borderColor:"#0d7a5f",backgroundColor:"rgba(13,122,95,.12)",fill:true,tension:.3,yAxisID:"y"},
          {label:"Ø§Ù…ØªÛŒØ§Ø² Ø±ÙˆØ²",data:data.items.map(x=>x.score),borderColor:"#f6a623",backgroundColor:"rgba(246,166,35,.1)",fill:true,tension:.3,yAxisID:"y1"},
        ]},
      options:{plugins:{legend:{labels:{font:{family:"Vazirmatn"}}}},
        scales:{
          x:{ticks:{font:{family:"Vazirmatn"},maxRotation:0}},
          y:{position:"left",title:{display:true,text:"Ùª ØªØ­Ù‚Ù‚",font:{family:"Vazirmatn"}},min:0,max:100,ticks:{font:{family:"Vazirmatn"}}},
          y1:{position:"right",title:{display:true,text:"Ø§Ù…ØªÛŒØ§Ø²",font:{family:"Vazirmatn"}},grid:{drawOnChartArea:false},ticks:{font:{family:"Vazirmatn"}}},
        }}}]);
  },[data]);
  return(<div><h4 style={{marginBottom:8,fontSize:14}}>ğŸ“ˆ {title||"Ø±ÙˆÙ†Ø¯ Û³Û° Ø±ÙˆØ² Ú¯Ø°Ø´ØªÙ‡"}</h4>
    {!data?<p style={{color:"var(--muted)"}}>Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒâ€¦</p>:<canvas ref={ref} height="90"></canvas>}
  </div>);
}

function CityOperationsDashboard(){
  const [date,setDate]=useState(todayJStr());
  const [data,setData]=useState(null); const [loading,setLoading]=useState(false); const [err,setErr]=useState("");
  const load=()=>{ setLoading(true); setErr("");
    GET("/admin/city-dashboard"+(date?`?date=${date}`:"")).then(setData).catch(e=>setErr(e.message)).finally(()=>setLoading(false)); };
  useEffect(()=>{load();},[]);
  const doPrint=()=>{
    if(!data) return;
    const tbl=(head,rows)=>`<table style="width:100%;border-collapse:collapse;margin:10px 0 22px;font-size:12px"><thead><tr>${head.map(h=>`<th style="border:1px solid #d0d5dd;padding:7px;background:#f2f4f7">${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td style="border:1px solid #d0d5dd;padding:7px;text-align:center">${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    const body=`
      <h3 style="font-size:13px;margin:14px 0 6px">Ù¾ÙˆØ´Ø´ Ú©Ù„ Ø´Ù‡Ø±</h3>
      ${tbl(["Ù¾ÙˆØ´Ø´","Ø®ÙˆØ¯Ø±Ùˆ Ø¨Ø±Ø±Ø³ÛŒâ€ŒØ´Ø¯Ù‡","Ú©Ù„ Ø®ÙˆØ¯Ø±Ùˆ","ØªØ¹Ø¯Ø§Ø¯ Ø®Ø·ÙˆØ·"],[[`Ùª${data.city_coverage.coverage_percent}`,data.city_coverage.checked_count,data.city_coverage.total_vehicles,data.city_coverage.lines_count]])}
      <h3 style="font-size:13px;margin:14px 0 6px">Ø®Ø·ÙˆØ· Ú©Ù…â€ŒÙ¾ÙˆØ´Ø´</h3>
      ${tbl(["Ø®Ø·","Ø¨Ø±Ø±Ø³ÛŒâ€ŒØ´Ø¯Ù‡/Ú©Ù„","Ù¾ÙˆØ´Ø´"],data.weak_lines.map(l=>[`${l.code} (${l.origin}â€“${l.destination})`,`${l.checked_count}/${l.total_vehicles}`,`Ùª${l.coverage_percent}`]))}
      <h3 style="font-size:13px;margin:14px 0 6px">Ø¹Ù…Ù„Ú©Ø±Ø¯ Ø³Ù…Øªâ€ŒÙ‡Ø§</h3>
      ${tbl(["Ø³Ù…Øª","ØªØ¹Ø¯Ø§Ø¯","Ù…ÛŒØ§Ù†Ú¯ÛŒÙ† ØªØ­Ù‚Ù‚","Ù…Ø¬Ù…ÙˆØ¹ Ø§Ù…ØªÛŒØ§Ø²"],data.role_summary.map(g=>[MISSION_ROLE_LABELS[g.role_key]||g.role_key,g.count,`Ùª${g.avg_achievement}`,g.total_score]))}
      <h3 style="font-size:13px;margin:14px 0 6px">Ù…Ø£Ù…ÙˆØ±ÛŒØªâ€ŒÙ‡Ø§ÛŒ Ù†Ø§Ù‚Øµ</h3>
      ${tbl(["Ù†Ø§Ù…","Ø³Ù…Øª","ØªØ­Ù‚Ù‚"],data.incomplete_missions.items.map(r=>[r.name,r.role_title||"",`Ùª${Math.round(r.weighted_achievement)}`]))}
      <h3 style="font-size:13px;margin:14px 0 6px">Ú©Ø§Ø±Ø¨Ø±Ø§Ù† Ø¨Ø±ØªØ±</h3>
      ${tbl(["Ø±ØªØ¨Ù‡","Ù†Ø§Ù…","Ø§Ù…ØªÛŒØ§Ø²"],data.top_users.map(u=>[u.rank,u.user_name,Math.round(u.total_points*10)/10]))}
    `;
    printLetterhead("Ø¯Ø§Ø´Ø¨ÙˆØ±Ø¯ Ù…Ø¯ÛŒØ±ÛŒØªÛŒ Ø¹Ù…Ù„ÛŒØ§Øª Ù…ÛŒØ¯Ø§Ù†ÛŒ â€” Ú©Ù„ Ø´Ù‡Ø±",body,{subtitle:"ØªØ§Ø±ÛŒØ® Ú¯Ø²Ø§Ø±Ø´: "+date});
  };
  return(<div className="panel admin-workspace-page"><h3>ğŸ™ Ø¯Ø§Ø´Ø¨ÙˆØ±Ø¯ Ù…Ø¯ÛŒØ±ÛŒØªÛŒ Ø¹Ù…Ù„ÛŒØ§Øª Ù…ÛŒØ¯Ø§Ù†ÛŒ â€” Ú©Ù„ Ø´Ù‡Ø±</h3>
    <div className="filters" style={{flexWrap:"wrap",gap:8,marginBottom:14}}>
      <span className="label">ØªØ§Ø±ÛŒØ®</span><JDate value={date} onChange={setDate} jalali/>
      <button className="btn p" onClick={load}>Ø§Ø¹Ù…Ø§Ù„</button>
      <button className="btn g" onClick={doPrint} disabled={!data}>ğŸ–¨ Ú†Ø§Ù¾ Ú¯Ø²Ø§Ø±Ø´</button>
    </div>
    {err&&<p style={{color:"var(--danger)"}}>{err}</p>}
    {loading&&<p style={{color:"var(--muted)"}}>Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒâ€¦</p>}
    {data&&<>
      <div className="kpis" style={{marginBottom:18}}>
        <div className="kpi"><div className="n">Ùª{fa(data.city_coverage.coverage_percent)}</div><div className="l">Ù¾ÙˆØ´Ø´ Ú©Ù„ Ø´Ù‡Ø± (Ú†Ú©â€ŒÙ„ÛŒØ³Øª)</div></div>
        <div className="kpi"><div className="n">{fa(data.city_coverage.checked_count)}/{fa(data.city_coverage.total_vehicles)}</div><div className="l">Ø®ÙˆØ¯Ø±Ùˆ Ø¨Ø±Ø±Ø³ÛŒâ€ŒØ´Ø¯Ù‡ Ø§Ø² Ú©Ù„</div></div>
        <div className="kpi"><div className="n">{fa(data.city_coverage.lines_count)}</div><div className="l">ØªØ¹Ø¯Ø§Ø¯ Ø®Ø·ÙˆØ· ÙØ¹Ø§Ù„</div></div>
        <div className="kpi"><div className="n">{fa(data.incomplete_missions.count)}</div><div className="l">Ù…Ø£Ù…ÙˆØ±ÛŒØª Ù†Ø§Ù‚Øµ Ø§Ù…Ø±ÙˆØ²</div></div>
      </div>

      <button className="btn g" style={{marginBottom:14}} onClick={()=>{
        if(typeof XLSX==='undefined'){alert('Ú©ØªØ§Ø¨Ø®Ø§Ù†Ù‡ Ø®Ø±ÙˆØ¬ÛŒ Excel Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª');return;}
        const wb=XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(data.weak_lines.map(l=>({'Ø®Ø·':l.code,'Ù…Ø¨Ø¯Ø£':l.origin,'Ù…Ù‚ØµØ¯':l.destination,'Ø¨Ø±Ø±Ø³ÛŒâ€ŒØ´Ø¯Ù‡':l.checked_count,'Ú©Ù„ Ø®ÙˆØ¯Ø±Ùˆ':l.total_vehicles,'Ù¾ÙˆØ´Ø´ (Ùª)':l.coverage_percent}))),"Ø®Ø·ÙˆØ· Ú©Ù…â€ŒÙ¾ÙˆØ´Ø´".slice(0,31));
        XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(data.role_summary.map(g=>({'Ø³Ù…Øª':MISSION_ROLE_LABELS[g.role_key]||g.role_key,'ØªØ¹Ø¯Ø§Ø¯ Ù†ÙØ±Ø§Øª':g.count,'Ù…ÛŒØ§Ù†Ú¯ÛŒÙ† ØªØ­Ù‚Ù‚ (Ùª)':g.avg_achievement,'Ù…Ø¬Ù…ÙˆØ¹ Ø§Ù…ØªÛŒØ§Ø²':g.total_score}))),"Ø¹Ù…Ù„Ú©Ø±Ø¯ Ø³Ù…Øªâ€ŒÙ‡Ø§".slice(0,31));
        XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(data.incomplete_missions.items.map(r=>({'Ù†Ø§Ù…':r.name,'Ø³Ù…Øª':r.role_title||MISSION_ROLE_LABELS[r.role_key]||r.role_key,'Ø®Ø·ÙˆØ· Ø¨Ø§Ø²Ø¯ÛŒØ¯Ø´Ø¯Ù‡':r.visited_lines,'Ø®Ø·ÙˆØ· ØªØ®ØµÛŒØµâ€ŒÛŒØ§ÙØªÙ‡':r.assigned_lines,'ØªØ­Ù‚Ù‚ (Ùª)':Math.round(r.weighted_achievement)}))),"Ù…Ø£Ù…ÙˆØ±ÛŒØª Ù†Ø§Ù‚Øµ".slice(0,31));
        XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(data.top_users.map(r=>({'Ø±ØªØ¨Ù‡':r.rank,'Ù†Ø§Ù…':r.user_name,'Ø§Ù…ØªÛŒØ§Ø²':Math.round(r.total_points*10)/10}))),"Ú©Ø§Ø±Ø¨Ø±Ø§Ù† Ø¨Ø±ØªØ±".slice(0,31));
        XLSX.writeFile(wb,`Ø¯Ø§Ø´Ø¨ÙˆØ±Ø¯_Ú©Ù„_Ø´Ù‡Ø±_${date}.xlsx`);
      }}>â¤“ Ø®Ø±ÙˆØ¬ÛŒ Ø§Ú©Ø³Ù„ Ú©Ø§Ù…Ù„ Ú¯Ø²Ø§Ø±Ø´</button>

      <div style={{marginBottom:18,background:"#fff",border:"1px solid var(--line)",borderRadius:10,padding:14}}>
        <MissionTrendChart title="Ø±ÙˆÙ†Ø¯ Ù…ÛŒØ§Ù†Ú¯ÛŒÙ† ØªØ­Ù‚Ù‚ Ù…Ø£Ù…ÙˆØ±ÛŒØª Ùˆ Ù…Ø¬Ù…ÙˆØ¹ Ø§Ù…ØªÛŒØ§Ø² Ú©Ù„ Ø´Ù‡Ø± (Û³Û° Ø±ÙˆØ²)"/>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:18}}>
        <div>
          <h4 style={{marginBottom:8,fontSize:14}}>âš  Ø®Ø·ÙˆØ· Ú©Ù…â€ŒÙ¾ÙˆØ´Ø´ (Û±Û° Ø®Ø· Ø¶Ø¹ÛŒÙâ€ŒØªØ±)</h4>
          <div style={{overflowX:"auto"}}>
            <table style={{fontSize:12,minWidth:280}}><thead><tr><th>Ø®Ø·</th><th>Ø®ÙˆØ¯Ø±Ùˆ</th><th>Ù¾ÙˆØ´Ø´</th></tr></thead>
            <tbody>{data.weak_lines.map(l=>(<tr key={l.id}><td style={{fontWeight:700}}>{l.code} ({l.origin}â€“{l.destination})</td>
              <td>{fa(l.checked_count)}/{fa(l.total_vehicles)}</td>
              <td style={{fontWeight:800,color:l.coverage_percent>=70?"var(--ok)":l.coverage_percent>=40?"#c99b23":"var(--danger)"}}>Ùª{fa(l.coverage_percent)}</td></tr>))}</tbody></table>
            {!data.weak_lines.length&&<p style={{color:"var(--muted)",padding:10}}>Ø®Ø·ÛŒ Ø¨Ø§ Ø®ÙˆØ¯Ø±ÙˆÛŒ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡ ÛŒØ§ÙØª Ù†Ø´Ø¯.</p>}
          </div>
        </div>
        <div>
          <h4 style={{marginBottom:8,fontSize:14}}>ğŸ† Ú©Ø§Ø±Ø¨Ø±Ø§Ù† Ø¨Ø±ØªØ± Ø§Ù…Ø±ÙˆØ²</h4>
          <div style={{overflowX:"auto"}}>
            <table style={{fontSize:12,minWidth:260}}><thead><tr><th>Ø±ØªØ¨Ù‡</th><th>Ù†Ø§Ù…</th><th>Ø§Ù…ØªÛŒØ§Ø²</th></tr></thead>
            <tbody>{data.top_users.map(r=>(<tr key={r.user_id}><td>{r.rank<=3?["ğŸ¥‡","ğŸ¥ˆ","ğŸ¥‰"][r.rank-1]:fa(r.rank)}</td>
              <td style={{fontWeight:700}}>{r.user_name}</td><td style={{fontWeight:800,color:"var(--ok)"}}>{fa(Math.round(r.total_points*10)/10)}</td></tr>))}</tbody></table>
            {!data.top_users.length&&<p style={{color:"var(--muted)",padding:10}}>Ø§Ù…ØªÛŒØ§Ø²ÛŒ Ø¨Ø±Ø§ÛŒ Ø§ÛŒÙ† ØªØ§Ø±ÛŒØ® Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</p>}
          </div>
        </div>
      </div>

      <h4 style={{marginBottom:8,fontSize:14}}>ğŸ‘® Ø¹Ù…Ù„Ú©Ø±Ø¯ Ú¯Ø´Øªâ€ŒÙ‡Ø§ Ùˆ Ù†Ø§Ø¸Ø±Ø§Ù† Ø¨Ø± Ø§Ø³Ø§Ø³ Ø³Ù…Øª</h4>
      <div style={{overflowX:"auto",marginBottom:18}}>
        <table style={{fontSize:12.5,minWidth:420}}><thead><tr><th>Ø³Ù…Øª</th><th>ØªØ¹Ø¯Ø§Ø¯ Ù†ÙØ±Ø§Øª</th><th>Ù…ÛŒØ§Ù†Ú¯ÛŒÙ† ØªØ­Ù‚Ù‚</th><th>Ù…Ø¬Ù…ÙˆØ¹ Ø§Ù…ØªÛŒØ§Ø²</th></tr></thead>
        <tbody>{data.role_summary.map(g=>(<tr key={g.role_key}><td style={{fontWeight:700}}>{MISSION_ROLE_LABELS[g.role_key]||g.role_key}</td>
          <td>{fa(g.count)}</td><td>Ùª{fa(g.avg_achievement)}</td><td>{fa(Math.round(g.total_score*10)/10)}</td></tr>))}</tbody></table>
      </div>

      <h4 style={{marginBottom:8,fontSize:14}}>ğŸš« Ù…Ø£Ù…ÙˆØ±ÛŒØªâ€ŒÙ‡Ø§ÛŒ Ù†Ø§Ù‚Øµ (ØªØ­Ù‚Ù‚ Ø²ÛŒØ± ÛµÛ°Ùª)</h4>
      <div style={{overflowX:"auto"}}>
        <table style={{fontSize:12.5,minWidth:420}}><thead><tr><th>Ù†Ø§Ù…</th><th>Ø³Ù…Øª</th><th>Ø®Ø·ÙˆØ· Ø¨Ø§Ø²Ø¯ÛŒØ¯Ø´Ø¯Ù‡</th><th>ØªØ­Ù‚Ù‚</th></tr></thead>
        <tbody>{data.incomplete_missions.items.map(r=>(<tr key={r.user_id}><td style={{fontWeight:700}}>{r.name}</td>
          <td style={{fontSize:11,color:"var(--muted)"}}>{r.role_title||MISSION_ROLE_LABELS[r.role_key]||r.role_key}</td>
          <td>{fa(r.visited_lines||0)}/{fa(r.assigned_lines||0)}</td>
          <td style={{fontWeight:800,color:"var(--danger)"}}>Ùª{fa(Math.round(r.weighted_achievement))}</td></tr>))}</tbody></table>
        {!data.incomplete_missions.items.length&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>Ù…Ø£Ù…ÙˆØ±ÛŒØª Ù†Ø§Ù‚ØµÛŒ Ø¨Ø±Ø§ÛŒ Ø§ÛŒÙ† ØªØ§Ø±ÛŒØ® Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ â€” Ø¹Ø§Ù„ÛŒâ€ŒØ³Øª ğŸ‰</p>}
      </div>
    </>}
  </div>);
}

function ScoreEngineAdmin(){
  const [tab,setTab]=useState("rules");
  const [rules,setRules]=useState(null);
  const [roleCo,setRoleCo]=useState(null);
  const [lineCo,setLineCo]=useState(null);
  const [date,setDate]=useState(todayJStr());
  const [daily,setDaily]=useState(null);
  const [adjUser,setAdjUser]=useState(null);
  const [adjForm,setAdjForm]=useState(null);
  const [lbPeriod,setLbPeriod]=useState("daily");
  const [leaderboard,setLeaderboard]=useState(null);
  const [badgeList,setBadgeList]=useState(null);
  const [msg,setMsg]=useState("");

  const loadRules=()=>GET("/admin/score-rules").then(r=>setRules(r.items||[])).catch(()=>{});
  const loadRoleCo=()=>GET("/admin/role-score-coefficients").then(r=>setRoleCo(r.items||[])).catch(()=>{});
  const loadLineCo=()=>GET("/admin/line-score-coefficients").then(r=>setLineCo(r.items||[])).catch(()=>{});
  const loadDaily=()=>GET("/admin/score-daily"+(date?`?date=${date}`:"")).then(setDaily).catch(()=>setDaily({items:[]}));
  const loadLeaderboard=()=>{ GET("/leaderboard?period="+lbPeriod).then(setLeaderboard).catch(()=>setLeaderboard({items:[]}));
    GET("/admin/badges?period_type="+lbPeriod).then(r=>setBadgeList(r.items||[])).catch(()=>setBadgeList([])); };

  useEffect(()=>{ loadRules(); },[]);
  useEffect(()=>{ if(tab==="roles"&&!roleCo)loadRoleCo(); if(tab==="lines"&&!lineCo)loadLineCo(); if(tab==="daily")loadDaily(); if(tab==="leaderboard")loadLeaderboard(); },[tab]);
  useEffect(()=>{ if(tab==="leaderboard") loadLeaderboard(); },[lbPeriod]);

  const saveRules=async()=>{ setMsg("");
    try{ await SEND("PUT","/admin/score-rules",{items:rules.map(r=>({rule_key:r.rule_key,base_points:r.base_points,is_active:r.is_active}))}); (setMsg("âœ“ Ø°Ø®ÛŒØ±Ù‡ Ø´Ø¯"),window.KhatyarToast?.success("âœ“ Ø°Ø®ÛŒØ±Ù‡ Ø´Ø¯")); }
    catch(e){ setMsg(e.message||"Ø®Ø·Ø§"); } };
  const saveRoleCo=async()=>{ setMsg("");
    try{ await SEND("PUT","/admin/role-score-coefficients",{items:roleCo}); (setMsg("âœ“ Ø°Ø®ÛŒØ±Ù‡ Ø´Ø¯"),window.KhatyarToast?.success("âœ“ Ø°Ø®ÛŒØ±Ù‡ Ø´Ø¯")); }
    catch(e){ setMsg(e.message||"Ø®Ø·Ø§"); } };
  const saveLineCo=async()=>{ setMsg("");
    try{ await SEND("PUT","/admin/line-score-coefficients",{items:lineCo}); (setMsg("âœ“ Ø°Ø®ÛŒØ±Ù‡ Ø´Ø¯"),window.KhatyarToast?.success("âœ“ Ø°Ø®ÛŒØ±Ù‡ Ø´Ø¯")); }
    catch(e){ setMsg(e.message||"Ø®Ø·Ø§"); } };

  return(<div className="panel admin-workspace-page"><h3>ğŸ† Ù…ÙˆØªÙˆØ± Ø§Ù…ØªÛŒØ§Ø²Ø¯Ù‡ÛŒ Ù†ÛŒØ±ÙˆÙ‡Ø§ÛŒ Ù…ÛŒØ¯Ø§Ù†ÛŒ</h3>
    <p style={{fontSize:13,color:"var(--muted)",marginBottom:10}}>Ø§Ù…ØªÛŒØ§Ø² Ù†Ù‡Ø§ÛŒÛŒ Ù‡Ø± Ø±Ø¯ÛŒÙ = Ø§Ù…ØªÛŒØ§Ø² Ù¾Ø§ÛŒÙ‡ Ã— Ø¶Ø±ÛŒØ¨ Ø³Ù…Øª Ã— Ù…ÛŒØ§Ù†Ú¯ÛŒÙ† Ø¶Ø±ÛŒØ¨ Ø³Ø®ØªÛŒ Ø®Ø·ÙˆØ· ØªØ®ØµÛŒØµâ€ŒÛŒØ§ÙØªÙ‡. Ù…Ø­Ø§Ø³Ø¨Ù‡ Ø¨Ù‡â€ŒØµÙˆØ±Øª Ø®ÙˆØ¯Ú©Ø§Ø± Ùˆ Ø±ÙˆØ²Ø§Ù†Ù‡ØŒ Ù‡Ù…â€ŒØ²Ù…Ø§Ù† Ø¨Ø§ Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒ Â«Ù…Ø£Ù…ÙˆØ±ÛŒØª Ø±ÙˆØ²Ø§Ù†Ù‡Â» ÛŒØ§ Â«Ø¨Ø±Ù†Ø§Ù…Ù‡ Ø¨Ø§Ø²Ø¯ÛŒØ¯Â» Ù‡Ø± Ú©Ø§Ø±Ø¨Ø± Ø§Ù†Ø¬Ø§Ù… Ù…ÛŒâ€ŒØ´ÙˆØ¯.</p>
    <div className="row" style={{gap:8,marginBottom:14,flexWrap:"wrap"}}>
      {[["rules","ğŸ“ Ù‚ÙˆØ§Ù†ÛŒÙ† Ø§Ù…ØªÛŒØ§Ø²"],["roles","ğŸ‘¤ Ø¶Ø±ÛŒØ¨ Ø³Ù…Øªâ€ŒÙ‡Ø§"],["lines","ğŸ›£ Ø¶Ø±ÛŒØ¨ Ø³Ø®ØªÛŒ Ø®Ø·ÙˆØ·"],["daily","ğŸ“Š Ø¬Ø¯ÙˆÙ„ Ø§Ù…ØªÛŒØ§Ø²Ø§Øª Ø±ÙˆØ²Ø§Ù†Ù‡"],["leaderboard","ğŸ† Ø±ØªØ¨Ù‡â€ŒØ¨Ù†Ø¯ÛŒ Ùˆ Ù†Ø´Ø§Ù†â€ŒÙ‡Ø§"]].map(([k,l])=>
        <button key={k} className={"btn "+(tab===k?"p":"g")} onClick={()=>{setTab(k);setMsg("");}}>{l}</button>)}
    </div>
    {msg&&<p style={{color:msg.startsWith("âœ“")?"var(--ok)":"var(--danger)",marginBottom:10}}>{msg}</p>}

    {tab==="rules"&&rules&&<div style={{overflowX:"auto"}}>
      <table style={{fontSize:12.5,minWidth:560}}><thead><tr><th>Ø¹Ù†ÙˆØ§Ù†</th><th>Ù†ÙˆØ¹</th><th>Ø§Ù…ØªÛŒØ§Ø² Ù¾Ø§ÛŒÙ‡</th><th>ÙØ¹Ø§Ù„</th></tr></thead>
      <tbody>{rules.map((r,i)=>(<tr key={r.rule_key}><td style={{fontWeight:700}}>{r.title}</td>
        <td style={{color:Number(r.is_negative)?"var(--danger)":"var(--ok)",fontSize:11}}>{Number(r.is_negative)?"Ù…Ù†ÙÛŒ":"Ù…Ø«Ø¨Øª"}</td>
        <td><input className="input" type="number" step={0.5} style={{maxWidth:90}} value={r.base_points}
          onChange={e=>{ const a=[...rules]; a[i]={...a[i],base_points:e.target.value}; setRules(a); }}/></td>
        <td><input type="checkbox" checked={!!Number(r.is_active)} onChange={e=>{ const a=[...rules]; a[i]={...a[i],is_active:e.target.checked?1:0}; setRules(a); }}/></td>
      </tr>))}</tbody></table>
      <button className="btn p" style={{marginTop:10}} onClick={saveRules}>Ø°Ø®ÛŒØ±Ù‡Ù” Ù‚ÙˆØ§Ù†ÛŒÙ†</button>
    </div>}

    {tab==="roles"&&roleCo&&<div style={{maxWidth:420}}>
      {roleCo.map((r,i)=>(<div key={r.role_key} className="row" style={{gap:8,alignItems:"center",marginBottom:8}}>
        <span style={{minWidth:140}}>{MISSION_ROLE_LABELS[r.role_key]||r.role_key}</span>
        <input className="input" type="number" step={0.1} style={{maxWidth:100}} value={r.coefficient}
          onChange={e=>{ const a=[...roleCo]; a[i]={...a[i],coefficient:e.target.value}; setRoleCo(a); }}/>
      </div>))}
      <button className="btn p" onClick={saveRoleCo}>Ø°Ø®ÛŒØ±Ù‡Ù” Ø¶Ø±Ø§ÛŒØ¨ Ø³Ù…Øªâ€ŒÙ‡Ø§</button>
    </div>}

    {tab==="lines"&&lineCo&&<div style={{overflowX:"auto"}}>
      <table style={{fontSize:12.5,minWidth:420}}><thead><tr><th>Ø®Ø·</th><th>Ø¶Ø±ÛŒØ¨ Ø³Ø®ØªÛŒ</th><th>ÛŒØ§Ø¯Ø¯Ø§Ø´Øª</th></tr></thead>
      <tbody>{lineCo.map((l,i)=>(<tr key={l.line_id}><td style={{fontWeight:700}}>{l.code} ({l.origin}â€“{l.destination})</td>
        <td><input className="input" type="number" step={0.1} style={{maxWidth:90}} value={l.coefficient}
          onChange={e=>{ const a=[...lineCo]; a[i]={...a[i],coefficient:e.target.value}; setLineCo(a); }}/></td>
        <td><input className="input" value={l.note||''} onChange={e=>{ const a=[...lineCo]; a[i]={...a[i],note:e.target.value}; setLineCo(a); }}/></td>
      </tr>))}</tbody></table>
      <button className="btn p" style={{marginTop:10}} onClick={saveLineCo}>Ø°Ø®ÛŒØ±Ù‡Ù” Ø¶Ø±Ø§ÛŒØ¨ Ø®Ø·ÙˆØ·</button>
    </div>}

    {tab==="daily"&&<div>
      <div className="filters" style={{flexWrap:"wrap",gap:8,marginBottom:10}}>
        <span className="label">ØªØ§Ø±ÛŒØ®</span><JDate value={date} onChange={setDate} jalali/>
        <button className="btn p" onClick={loadDaily}>Ø§Ø¹Ù…Ø§Ù„</button>
      </div>
      {daily&&<div style={{overflowX:"auto"}}>
        <table style={{fontSize:12.5,minWidth:480}}><thead><tr><th>Ù†ÛŒØ±Ùˆ</th><th>Ø³Ù…Øª</th><th>Ù…Ø¬Ù…ÙˆØ¹ Ø§Ù…ØªÛŒØ§Ø² Ø±ÙˆØ²</th><th></th></tr></thead>
        <tbody>{(daily.items||[]).sort((a,b)=>b.total_points-a.total_points).map(u=>(<React.Fragment key={u.user_id}><tr>
          <td style={{fontWeight:700}}>{u.user_name}</td><td style={{fontSize:11,color:"var(--muted)"}}>{u.role_title||''}</td>
          <td style={{fontWeight:800,color:u.total_points>=0?"var(--ok)":"var(--danger)"}}>{fa(Math.round(u.total_points*10)/10)}</td>
          <td><button className="btn g" style={{fontSize:11,padding:"3px 8px"}} onClick={()=>setAdjUser(adjUser===u.user_id?null:u.user_id)}>Ø¬Ø²Ø¦ÛŒØ§Øª</button></td>
        </tr>
        {adjUser===u.user_id&&<tr><td colSpan={4} style={{background:"#fafbfc",padding:12}}>
          <table style={{fontSize:12,width:"100%"}}><thead><tr><th>Ù…ÙˆØ±Ø¯</th><th>ØªØ¹Ø¯Ø§Ø¯</th><th>Ø§Ù…ØªÛŒØ§Ø²</th><th></th></tr></thead>
          <tbody>{u.items.map((it,ix)=>{
            const rule=rules?.find(rr=>rr.rule_key===it.rule_key);
            const isAdjEditing=adjForm&&adjForm.user_id===u.user_id&&adjForm.rule_key===it.rule_key;
            return(<tr key={ix}>
              <td>{rule?.title||it.rule_key}{Number(it.is_adjusted)===1&&<span title={it.adjustment_reason||''} style={{color:"var(--brand)",fontSize:10,marginRight:4}}> âœ ØªØ¹Ø¯ÛŒÙ„â€ŒØ´Ø¯Ù‡</span>}</td>
              <td>{fa(Math.round(it.count*10)/10)}</td>
              <td style={{fontWeight:700,color:it.points>=0?"var(--ok)":"var(--danger)"}}>{fa(Math.round(it.points*10)/10)}</td>
              <td>{Number(it.points)<0&&!isAdjEditing&&<button className="btn g" style={{fontSize:10,padding:"2px 6px"}} onClick={()=>setAdjForm({user_id:u.user_id,rule_key:it.rule_key,points:it.points,reason:""})}>Ø¨Ø§Ø²Ø¨ÛŒÙ†ÛŒ</button>}
                {isAdjEditing&&<div className="row" style={{gap:6,alignItems:"center",flexWrap:"wrap"}}>
                  <input className="input" type="number" step={0.5} style={{maxWidth:80}} value={adjForm.points} onChange={e=>setAdjForm({...adjForm,points:e.target.value})}/>
                  <input className="input" placeholder="Ø¯Ù„ÛŒÙ„ Ø¨Ø§Ø²Ø¨ÛŒÙ†ÛŒ (Ø§Ù„Ø²Ø§Ù…ÛŒ)" style={{maxWidth:220}} value={adjForm.reason} onChange={e=>setAdjForm({...adjForm,reason:e.target.value})}/>
                  <button className="btn p" style={{fontSize:11}} onClick={async()=>{
                    if(!adjForm.reason.trim()){alert('Ø¯Ù„ÛŒÙ„ Ø¨Ø§Ø²Ø¨ÛŒÙ†ÛŒ Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª');return;}
                    try{ await SEND('POST','/admin/score-daily/adjust',{user_id:adjForm.user_id,score_date:date,rule_key:adjForm.rule_key,adjusted_points:adjForm.points,reason:adjForm.reason});
                      setAdjForm(null); loadDaily(); }catch(e){alert(e.message||'Ø®Ø·Ø§ Ø¯Ø± Ø«Ø¨Øª Ø¨Ø§Ø²Ø¨ÛŒÙ†ÛŒ');}
                  }}>Ø«Ø¨Øª</button>
                  <button className="btn g" style={{fontSize:11}} onClick={()=>setAdjForm(null)}>Ø§Ù†ØµØ±Ø§Ù</button>
                </div>}
              </td>
            </tr>);})}</tbody></table>
        </td></tr>}
        </React.Fragment>))}</tbody></table>
        {!daily.items?.length&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>Ø¨Ø±Ø§ÛŒ Ø§ÛŒÙ† ØªØ§Ø±ÛŒØ® Ø§Ù…ØªÛŒØ§Ø²ÛŒ Ù…Ø­Ø§Ø³Ø¨Ù‡ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</p>}
      </div>}
    </div>}

    {tab==="leaderboard"&&<div>
      <div className="row" style={{gap:8,marginBottom:14}}>
        {[["daily","Ø±ÙˆØ²Ø§Ù†Ù‡"],["weekly","Ù‡ÙØªÚ¯ÛŒ (Ø´Ù…Ø³ÛŒ)"],["monthly","Ù…Ø§Ù‡Ø§Ù†Ù‡ (Ø´Ù…Ø³ÛŒ)"]].map(([k,l])=>
          <button key={k} className={"btn "+(lbPeriod===k?"p":"g")} onClick={()=>setLbPeriod(k)}>{l}</button>)}
      </div>
      {leaderboard&&<div style={{overflowX:"auto",marginBottom:16}}>
        <p style={{fontSize:12,color:"var(--muted)",marginBottom:6}}>Ø¨Ø§Ø²Ù‡Ù”: {leaderboard.from} ØªØ§ {leaderboard.to}</p>
        <table style={{fontSize:12.5,minWidth:480}}><thead><tr><th>Ø±ØªØ¨Ù‡</th><th>Ù†ÛŒØ±Ùˆ</th><th>Ø³Ù…Øª</th><th>Ù…Ø¬Ù…ÙˆØ¹ Ø§Ù…ØªÛŒØ§Ø²</th></tr></thead>
        <tbody>{(leaderboard.items||[]).map(r=>(<tr key={r.user_id} style={r.rank<=3?{background:"#fff8e6"}:{}}>
          <td style={{fontWeight:800}}>{r.rank<=3?["ğŸ¥‡","ğŸ¥ˆ","ğŸ¥‰"][r.rank-1]:fa(r.rank)}</td>
          <td style={{fontWeight:700}}>{r.user_name}</td><td style={{fontSize:11,color:"var(--muted)"}}>{r.role_title||''}</td>
          <td style={{fontWeight:800,color:r.total_points>=0?"var(--ok)":"var(--danger)"}}>{fa(Math.round(r.total_points*10)/10)}</td>
        </tr>))}</tbody></table>
        {!leaderboard.items?.length&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>Ø¯Ø± Ø§ÛŒÙ† Ø¨Ø§Ø²Ù‡ Ø§Ù…ØªÛŒØ§Ø²ÛŒ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</p>}
      </div>}
      <h4 style={{marginBottom:8,fontSize:14}}>ğŸ… Ù†Ø´Ø§Ù†â€ŒÙ‡Ø§ÛŒ Ø§Ø¹Ø·Ø§Ø´Ø¯Ù‡ Ø¯Ø± Ø§ÛŒÙ† Ø¨Ø§Ø²Ù‡</h4>
      <div style={{overflowX:"auto"}}>
        <table style={{fontSize:12.5,minWidth:420}}><thead><tr><th>Ù†ÛŒØ±Ùˆ</th><th>Ù†Ø´Ø§Ù†</th><th>Ø¯ÙˆØ±Ù‡Ù” Ø§Ø¹Ø·Ø§</th><th>ØªØ§Ø±ÛŒØ® Ø§Ø¹Ø·Ø§</th></tr></thead>
        <tbody>{(badgeList||[]).map((b,i)=>(<tr key={i}><td style={{fontWeight:700}}>{b.user_name}</td>
          <td>{({gold:"ğŸ¥‡ Ù†ÙØ± Ø§ÙˆÙ„",silver:"ğŸ¥ˆ Ù†ÙØ± Ø¯ÙˆÙ…",bronze:"ğŸ¥‰ Ù†ÙØ± Ø³ÙˆÙ…",discipline:"ğŸ›¡ Ø§Ù†Ø¶Ø¨Ø§Ø·",best_report:"ğŸ“· Ø¨Ù‡ØªØ±ÛŒÙ† Ú¯Ø²Ø§Ø±Ø´"})[b.badge_key]||b.badge_key}</td>
          <td style={{fontSize:11}}>{b.period_key}</td><td style={{fontSize:11,color:"var(--muted)"}}>{fj(b.awarded_at)}</td></tr>))}</tbody></table>
        {!badgeList?.length&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>Ù‡Ù†ÙˆØ² Ù†Ø´Ø§Ù†ÛŒ Ø¯Ø± Ø§ÛŒÙ† Ø¨Ø§Ø²Ù‡ Ø§Ø¹Ø·Ø§ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª (Ù†Ø´Ø§Ù†â€ŒÙ‡Ø§ Ù¾Ø§ÛŒØ§Ù† Ø±ÙˆØ²/Ù‡ÙØªÙ‡/Ù…Ø§Ù‡ Ø¨Ù‡â€ŒØµÙˆØ±Øª Ø®ÙˆØ¯Ú©Ø§Ø± Ù…Ø­Ø§Ø³Ø¨Ù‡ Ù…ÛŒâ€ŒØ´ÙˆÙ†Ø¯).</p>}
      </div>
    </div>}
  </div>);
}

function PersonnelPerformance(){
  const tj=todayJ();
  const [from,setFrom]=useState(""); const [to,setTo]=useState("");
  const [data,setData]=useState(null); const [loading,setLoading]=useState(false);const [error,setError]=useState('');
  const qs=(fromDate=from,toDate=to)=>{const p=new URLSearchParams();if(fromDate)p.set('from',fromDate);if(toDate)p.set('to',toDate);return p.toString()?'?'+p.toString():'';};
  const load=(fromDate=from,toDate=to)=>{setLoading(true);setError('');GET("/admin/personnel-performance"+qs(fromDate,toDate)).then(setData).catch(e=>setError(e.message||'Ø¯Ø±ÛŒØ§ÙØª Ø¹Ù…Ù„Ú©Ø±Ø¯ Ù¾Ø±Ø³Ù†Ù„ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.')).finally(()=>setLoading(false));};
  useEffect(()=>{load();},[]);
  const exportExcel=()=>{ if(!data)return;
    const cols=["Ù†Ø§Ù…","Ø³Ù…Øª","Ú†Ú©â€ŒÙ„ÛŒØ³Øª","Ø­Ø¶ÙˆØ± Ø±Ø§Ù†Ù†Ø¯Ù‡","ØªØ°Ú©Ø±","Ø­Ø¶ÙˆØ± Ù…Ø³Ø¦ÙˆÙ„","Ú¯Ø²Ø§Ø±Ø´","Ù¾ÛŒØ§Ù…Ú© Ø§Ø±Ø³Ø§Ù„ÛŒ","Ù¾ÛŒØ§Ù…Ú© Ø¢Ø¨ÙˆÙ†Ù…Ø§Ù†","Ù…Ø¬Ù…ÙˆØ¹ ÙØ¹Ø§Ù„ÛŒØª"];
    const rows=data.people.map(p=>[p.name,p.role_title||"",p.checklists,p.driver_attendances,p.notices,p.official_visits,p.reports,p.sms_total||0,p.sms_abonman||0,p.total]);
    const ws=XLSX.utils.aoa_to_sheet([cols,...rows]); const wb=XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb,ws,"Ø¹Ù…Ù„Ú©Ø±Ø¯ Ù¾Ø±Ø³Ù†Ù„"); XLSX.writeFile(wb,"Ø¹Ù…Ù„Ú©Ø±Ø¯_Ù¾Ø±Ø³Ù†Ù„.xlsx"); };
  return(<div className="panel admin-workspace-page personnel-performance-page"><div className="workspace-section-heading"><div><span>ØªØ­Ù„ÛŒÙ„ Ø¹Ù…Ù„Ú©Ø±Ø¯</span><h3>Ú¯Ø²Ø§Ø±Ø´ Ø¹Ù…Ù„Ú©Ø±Ø¯ Ù¾Ø±Ø³Ù†Ù„</h3><p>Ù…Ù‚Ø§ÛŒØ³Ù‡ ÙØ¹Ø§Ù„ÛŒØªâ€ŒÙ‡Ø§ÛŒ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡ Ù†ÛŒØ±ÙˆÙ‡Ø§ Ø¯Ø± Ø¨Ø§Ø²Ù‡ Ø§Ù†ØªØ®Ø§Ø¨ÛŒ</p></div><span className="workspace-heading-count">{fa(data?.people?.length||0)} Ù†ÛŒØ±Ùˆ</span></div>
    <p style={{fontSize:13,color:"var(--muted)",marginBottom:10}}>ØªØ¹Ø¯Ø§Ø¯ ÙØ¹Ø§Ù„ÛŒØªâ€ŒÙ‡Ø§ÛŒ Ù‡Ø± Ù†ÛŒØ±Ùˆ Ø¯Ø± Ø¨Ø§Ø²Ù‡Ù” Ø§Ù†ØªØ®Ø§Ø¨ÛŒ Ø´Ø§Ù…Ù„ Ú†Ú©â€ŒÙ„ÛŒØ³ØªØŒ Ø­Ø¶ÙˆØ±ØŒ ØªØ°Ú©Ø±ØŒ Ú¯Ø²Ø§Ø±Ø´ØŒ Ù¾ÛŒØ§Ù…Ú©â€ŒÙ‡Ø§ÛŒ Ø§Ø±Ø³Ø§Ù„ÛŒ. Ø®Ø§Ù„ÛŒ Ú¯Ø°Ø§Ø´ØªÙ† ØªØ§Ø±ÛŒØ® = Ú©Ù„ Ø¯ÙˆØ±Ù‡.</p>
    <div className="filters workspace-filterbar">
      <span className="label">Ø§Ø²</span><JDate value={from} onChange={setFrom} jalali/>
      <span className="label">ØªØ§</span><JDate value={to} onChange={setTo} jalali/>
      <button className="btn p" disabled={loading} onClick={()=>load()}>Ø§Ø¹Ù…Ø§Ù„</button>
      <button className="btn g" disabled={loading} onClick={()=>{setFrom("");setTo("");load("","");}}>Ú©Ù„ Ø¯ÙˆØ±Ù‡</button>
      <button className="btn g" onClick={exportExcel} disabled={!data}>â¤“ Ø®Ø±ÙˆØ¬ÛŒ Ø§Ú©Ø³Ù„</button>
    </div>
    {error&&<p className="workspace-inline-error" role="alert">{error}</p>}
    {loading&&<p className="workspace-empty-state" role="status">Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒâ€¦</p>}
    {data&&!loading&&<div className="table-wrap workspace-wide-table">
      <table style={{fontSize:12.5,minWidth:980}}>
        <thead><tr><th>Ù†Ø§Ù…</th><th>Ø³Ù…Øª</th><th>Ú†Ú©â€ŒÙ„ÛŒØ³Øª</th><th>Ø­Ø¶ÙˆØ± Ø±Ø§Ù†Ù†Ø¯Ù‡</th><th>ØªØ°Ú©Ø±</th><th>Ø­Ø¶ÙˆØ± Ù…Ø³Ø¦ÙˆÙ„</th><th>Ú¯Ø²Ø§Ø±Ø´</th><th>Ù¾ÛŒØ§Ù…Ú©</th><th>Ø¢Ø¨ÙˆÙ†Ù…Ø§Ù†</th><th>Ú©Ù„ÛŒÚ© Ù¾Ø±Ø¯Ø§Ø®Øª</th><th>Ù¾Ø±Ø¯Ø§Ø®Øª Ù…ÙˆÙÙ‚</th><th>Ù…Ø¬Ù…ÙˆØ¹</th></tr></thead>
        <tbody>{data.people.map((p,i)=><tr key={i} style={i<3?{background:"#f0faf6"}:{}}>
          <td style={{fontWeight:700}}>{p.name}</td><td style={{fontSize:11,color:"var(--muted)"}}>{p.role_title||"â€”"}</td>
          <td>{fa(p.checklists)}</td><td>{fa(p.driver_attendances)}</td><td>{fa(p.notices)}</td>
          <td>{fa(p.official_visits)}</td><td>{fa(p.reports)}</td>
          <td>{fa(p.sms_total||0)}</td><td>{fa(p.sms_abonman||0)}</td>
          <td style={{fontWeight:800,color:"var(--brand)"}}>{fa(p.total)}</td></tr>)}</tbody>
      </table>
      {data.people.length===0&&<p style={{color:"var(--muted)",textAlign:"center",padding:20}}>Ø¯Ø§Ø¯Ù‡â€ŒØ§ÛŒ ÛŒØ§ÙØª Ù†Ø´Ø¯.</p>}
    </div>}
  </div>);
}

// Collect all matching batches before enabling export; never label a partial result as complete.
async function collectAdvancedReport(fetchPage,onProgress=()=>{},isCurrent=()=>true){
  let cursor=null,cols=[],rows=[];
  const seen=new Set();
  do{
    if(!isCurrent())return null;
    const data=await fetchPage(cursor);
    if(!isCurrent())return null;
    if(!Array.isArray(data?.cols)||!Array.isArray(data?.rows)||!Object.prototype.hasOwnProperty.call(data,'next_cursor'))throw new Error('Ù¾Ø§Ø³Ø® Ú©Ø§Ù…Ù„ Ú¯Ø²Ø§Ø±Ø´ Ø¯Ø±ÛŒØ§ÙØª Ù†Ø´Ø¯Ø› Ø¯ÙˆØ¨Ø§Ø±Ù‡ ØªÙ„Ø§Ø´ Ú©Ù†ÛŒØ¯.');
    if(cursor&&JSON.stringify(data.cols)!==JSON.stringify(cols))throw new Error('Ø³Ø§Ø®ØªØ§Ø± Ú¯Ø²Ø§Ø±Ø´ Ø¯Ø± Ù‡Ù†Ú¯Ø§Ù… Ø¯Ø±ÛŒØ§ÙØª ØªØºÛŒÛŒØ± Ú©Ø±Ø¯Ø› Ø¯ÙˆØ¨Ø§Ø±Ù‡ ØªÙ„Ø§Ø´ Ú©Ù†ÛŒØ¯.');
    cols=data.cols;
    for(const row of data.rows)rows.push(row);
    onProgress(rows.length);
    cursor=data.next_cursor??null;
    if(cursor){
      const key=JSON.stringify(cursor);
      if(!Number.isSafeInteger(cursor.id)||cursor.id<=0||!data.rows.length||seen.has(key))throw new Error('Ø¯Ø±ÛŒØ§ÙØª Ú©Ø§Ù…Ù„ Ú¯Ø²Ø§Ø±Ø´ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯Ø› Ø¯ÙˆØ¨Ø§Ø±Ù‡ ØªÙ„×~{ßMÊ×¬¢h­µç^OJ
OOŠÈœ›ÛWÙ]N™œ›ÛQ]K×Ù]NÑ]K^WÙ]N›Û™Q]K[™\ÎœÙ[[™\ÏË›[™İÜÙ[[™\Î[™Yš[™YJNÂˆÛÛœİš[\’Ù^OR”ÓÓ‹œİš[™ÚYJÙš[\›ÙJ
KÙ[[™\×JNØÛÛœİÜ™]šY]ÒÙ^KÙ]™]šY]ÒÙ^WO]\ÙTİ]JˆŠNØÛÛœİ™]šY]Õ˜[Y\™]šY]ÒÙ^OOOYš[\’Ù^NÂˆÛÛœİÔ™]šY]ÏX\Ş[˜Ê
OOÈYŠÙ[[™\ÏOO[[[™SØY[™ß[™Q\œ›ÜŸØY[™ßÙ[™[™Ê\™]\›ÜÙ]ØY[™ÊYJNÈÙ]™\İ[
[
NÈÙ]ÚİÔ™]Š˜[ÙJNÂˆ^ÈÛÛœİX]ØZ]ÑS‘
”ÔÕ‹‹ØYZ[‹Øš[\Û\ËÜ™]šY]È‹š[\›ÙJ
JNÈÙ]™]šY]ÊŠNÜÙ]™]šY]ÒÙ^Jš[\’Ù^JNÈBˆØ]Ú
J^È[\
K›Y\ÜØYÙ_¶+¶-ö)ÈŠNÈÙ]™]šY]Ê[
NÈHÙ]ØY[™Ê˜[ÙJNÈNÂˆÛÛœİÔÙ[™X\Ş[˜Ê
OOÈYŠÙ[[™\ÏOO[[[™SØY[™ß[™Q\œ›ÜŸ\™]šY]ß\™]šY]Ë˜Ûİ[\™]šY]Õ˜[YØY[™ßÙ[™[™ÊH™]\›ÂˆYŠXÛÛ™š\›J6)ö,v,ö)öa6o¶ã6)öavªH6*6aÈ	Ù˜J™]šY]Ë˜Ûİ[
_H6,v)öa¶a¶+öaÉÙ^˜K›[™İØ6b	Ù˜J^˜K›[™İ
_H6«öã6,va¶+öaöe6+¶)ö,v+6)ö,ˆ6a6ã6,ö*˜ˆˆŸv'×¶+¶-öb6-È6«öã6,va¶+ö«ö)öaˆ	ÜÛ\Ó[™TØÛÜU^
[™PÚÚXÙ\ËÙ[[™\Ê_X
JH™]\›ÂˆÙ]Ù[™[™ÊYJNÂˆ^ÈÛÛœİX]ØZ]ÑS‘
”ÔÕ‹‹ØYZ[‹Øš[\Û\ËÜÙ[™‹Ë‹‹™š[\›ÙJ
K^˜WÛ[X™\œÎ™^˜K›X\
OO™KœÛ™J_JNÈÙ]™\İ[
ŠNÈÙ]™]šY]Ê[
NÈÙ]ÚİÔ™]Š˜[ÙJNÈBˆØ]Ú
J^È[\
K›Y\ÜØYÙ_¶+¶-ö)ÈŠNÈHš[˜[^ÜÙ]Ù[™[™Ê˜[ÙJNÛÛÜ™Y]Ú[™ÙYËŠ
NßHNÂˆÛÛœİY^˜OJ
OOÈÛÛœİY^Û™Kš[J
NÈYŠ\
^Ø[\
¶-6av)ö,vaÈ6,v)È6b6)ö,v+È6ªva¶ã6+ÈŠNÜ™]\›ßHYŠ^˜K™š[™
OO™KœÛ™OOO\
J^Ø[\
¶)öã6aˆ6-6av)ö,vaÈ6`¶*6a6)öbÈ6)ö-¶)ö`vaÈ6-6+öaÈŠNÜ™]\›ßHÙ]^˜JË‹‹™^˜KÛ˜[YN™^˜[YKš[J
KÛ™NœWJNÈÙ]^˜[YJˆŠNÈÙ]^Û™JˆŠNÈNÂˆÛÛœİØ]™PÛÛXİX\Ş[˜ÊÊOOÈ^È]ØZ]ÑS‘
”ÔÕ‹‹ØYZ[‹ÜÛ\ËXÛÛXİÈ‹Û˜[YN˜Ë›˜[YKÛ™N˜ËœÛ™_JNÈØYÜÊ
NÈ[\
¶+ö,H6+ö`v*¶,v¡¶aöe6av+¶)ö-ö*6ã6aˆ6,6+¶ã6,vaÈ6-6+ËˆŠNÈXØ]Ú
J^Ø[\
K›Y\ÜØYÙ_¶+¶-ö)ÈŠNßHNÂˆÛÛœİYœ›ÛPÛÛXİJÊOOÈYŠ^˜K™š[™
OO™KœÛ™OOOXËœÛ™JJ^Ü™]\›ßHÙ]^˜JË‹‹™^˜KÛ˜[YN˜Ë›˜[YKÛ™N˜ËœÛ™_WJNÈNÂˆ™]\›Š]‚ˆİ[O^ŞÙ›ÛÚ^™NŒLËÛÛÜˆ˜\ŠK[]]Y
H‹X\™Ú[›İÛNŒL_O¶*6,v)öã6,v)öa¶a¶+ö«ö)öa¶ã6ªvaÈ6`vã6-6(¶*6b6a¶av)öaˆ6o¶,v+ö)ö+¶*¸ #6a¶-6+öaÈ6+ö)ö,va¶+ö#6aö,H6`vã6-6*6aø #6-vb6,v*ˆ6ã6ªH6o¶ã6)öavªH6+6+ö)È6*6)È6-6a¶)ö,öaöe6`¶*6-¶#6av*6a6.ˆ6b6a6ã6a¶ªH6+ö,v«ö)öaÈ6o¶,v+ö)ö+¶*ˆ6)ö,v,ö)öa6avã8 #6-6b6+Ëˆ6`¶)öa6*6o¶ã6)öavªH6+ö,H0ªö*¶a¶.6ã6av)ö*ˆ8¡¤ˆ6o¶ã6)öavªp®È6`¶)ö*6a6b6ã6,v)öã6-6)ö,ö*ˆ
6av*¶.¶ã6,vaö)ÎˆÈÛ˜[Y_HŸv#ÈØš[ÚYHŸv#ÈÜ^WÚYHŸv#ÈØ[[İ[HŸv#ÈÜ^Wİ\›HŸv#ÈÜ]_HŸv#ÈÛ[™_HŸJKÜ‚‚ˆËÊˆ6)öa¶*¶+¶)ö*6*¶)ö,vã6+ˆ6)ö,ˆ6+ö,v)öo¸ #6+ö)öb6aˆ6`vã6-8 #6aö)öã6avb6+6b6+È
‹ßBˆ]ˆİ[O^ŞØ˜XÚÙÜ›İ[™ˆ˜\ŠKXœ˜[™\ÛÙ
H‹›Ü™\”˜Y]\ÎŒLY[™ÎŒL‹X\™Ú[›İÛNŒL_O‚ˆˆİ[O^ŞÙ›ÛÚ^™NŒLß_O¶ìJH6)öa¶*¶+¶)ö*6*¶)ö,vã6+ˆ6`vã6-Ø‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\›^Ü˜\ˆÜ˜\‹X\™Ú[•Ü[YÛ’][\Îˆ˜Ù[\ˆŸ_O‚ˆÜ[ˆÛ\ÜÓ˜[YOH›X™[¶ã6ªH6*¶)ö,vã6+ˆ6av-6+¶-NÜÜ[‚ˆÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆİ[O^ŞÛX^ÚYŒN_H˜[YO^ÛÛ™Q]_HÛÚ[™ÙO^ÙOOÜÙ]Û™Q]JK\™Ù]˜[YJNÜÙ]œ›ÛQ]JˆŠNÜÙ]Ñ]JˆŠNß_O‚ˆÜ[Ûˆ˜[YOHˆ¸ %6)öa¶*¶+¶)ö*6)ö,ˆ6`vã6-8 #6aö)öã6avb6+6b6+È8 %ÛÜ[Û‚ˆÛÜË™]\Ë›X\
OÜ[ÛˆÙ^O^ÙH˜[YO^ÙOÙOÛÜ[ÛŠ_BˆÜÙ[Xİ‚ˆÜ[ˆÛ\ÜÓ˜[YOH›X™[¶ã6)È6*6)ö,¶aÎÜÜ[‚ˆÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆİ[O^ŞÛX^ÚYŒML_H˜[YO^Ùœ›ÛQ]_HÛÚ[™ÙO^ÙOOÜÙ]œ›ÛQ]JK\™Ù]˜[YJNÜÙ]Û™Q]JˆŠNß_O‚ˆÜ[Ûˆ˜[YOHˆ¶)ö,ˆ6*¶)ö,vã6+¸ )ÛÜ[ÛÛÜË™]\Ë›X\
OÜ[ÛˆÙ^O^ÙH˜[YO^ÙOÙOÛÜ[ÛŠ_BˆÜÙ[Xİ‚ˆÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆİ[O^ŞÛX^ÚYŒML_H˜[YO^İÑ]_HÛÚ[™ÙO^ÙOOÜÙ]Ñ]JK\™Ù]˜[YJNÜÙ]Û™Q]JˆŠNß_O‚ˆÜ[Ûˆ˜[YOHˆ¶*¶)È6*¶)ö,vã6+¸ )ÛÜ[ÛÛÜË™]\Ë›X\
OÜ[ÛˆÙ^O^ÙH˜[YO^ÙOÙOÛÜ[ÛŠ_BˆÜÙ[Xİ‚ˆÙ]‚ˆÙ]‚‚ˆÛ\Ó[™TXÚÙ\ˆÚÚXÙ\Ï^Û[™PÚÚXÙ\ßHÙ[Xİ[Û^ÜÙ[[™\ßHÛÚ[™ÙO^İÙÙÛS[™_HXÚÙ\’YHœÛ\ËXš[[[™\ÈˆØY[™Ï^Û[™SØY[™ßH\œ›Ü^Û[™Q\œ›ÜŸHÛ”™]O^ÛØYÜßH\ØX›Y^ÜÙ[™[™ßKÏ‚ˆÜÙ[[™\ÏOO[[	‰Û\ÜÓ˜[YOH›]]Y¶*6,v)öã6o¶ã6-8 #6a¶av)öã6-6#6+ö,ö*¸ #6ªvaH6ã6ªH6+¶-È6ã6)È6aöavaöe6+¶-öb6-È6av+6)ö,ˆ6,v)È6)öa¶*¶+¶)ö*6ªva¶ã6+ËÜŸB‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\›^Ü˜\ˆÜ˜\‹X\™Ú[›İÛNŒL_O‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^ÙÔ™]šY]ßH\ØX›Y^ÛØY[™ßÙ[™[™ßÙ[[™\ÏOO[[[™SØY[™ßH[[™Q\œ›ÜŸOÛØY[™ÏÈ¶+ö,H6+v)öa6*6)ö,v«ö,6)ö,vã8 )ˆˆ¼'å!6*6)ö,v«ö,6)ö,vã6a6ã6,ö*ˆ6`vã6-8 #6aö)ÈŸOØ]Û‚ˆÜ™]šY]É‰œ™]šY]Ë˜Ûİ[Œ	‰œ™]šY]Õ˜[Y	‰]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ê
OOœÙ]ÚİÔ™]ŠÏOˆ\Ê_O¼'ä`H6o¶ã6-8 #6a¶av)öã6-6o¶ã6)öavªH6*6)È6)ö-öa6)ö.v)ö*ˆ6b6)ö`¶.vãØ]ÛŸBˆÙ]‚‚ˆÜ™\İ[	‰]ˆ›ÛO^Ü™\İ[˜Ü™Y]ÜİÜYÈ˜[\ˆœİ]\ÈŸHÛ\ÜÓ˜[YO^Ü™\İ[˜Ü™Y]ÜİÜYÈÛÜšÜÜXÙKZ[›[™KY\œ›ÜˆˆˆŸHİ[O^ŞØ›Ü™\ˆŒ\ÛÛY˜\ŠK[[™JH‹›Ü™\”˜Y]\ÎŒLY[™ÎŒL‹X\™Ú[›İÛNŒLŸ_O‚ˆÜ™\İ[˜Ü™Y]ÜİÜYÜ™\İ[™\œ›Üˆ¶a¶*¶ã6+6aÈ6)ö,v,ö)öaˆŸHÙ˜J™\İ[œÙ[
_H6avb6`v`Ü™\İ[™˜Z[YŒØ6#	Ù˜J™\İ[™˜Z[Y
_H6a¶)öavb6`v`˜ˆˆŸH6)ö,ˆ6av+6avb6.HÙ˜J™\İ[İ[
_H6,v)öa¶a¶+öaŞÜ™\İ[™^˜WÜÙ[ŒØ
È	Ù˜J™\İ[™^˜WÜÙ[
_H6«öã6,va¶+öaöe6+¶)ö,v+6)ö,ˆ6a6ã6,ö*˜ˆˆŸ^Ü™\İ[™^˜WÙ˜Z[YŒØ6#	Ù˜J™\İ[™^˜WÙ˜Z[Y
_H6«öã6,va¶+öaöe6)ö-¶)ö`vã6a¶)öavb6`v`˜ˆˆŸK‚ˆÙ]ŸB‚ˆËÊˆ6o¶ã6-8 #6a¶av)öã6-6o¶ã6)öavªH6b6)ö`¶.vã6íH6a¶`v,H6)öb6a6b6(¶+¶,H
‹ßBˆÜÚİÔ™]‰‰œ™]šY]É‰œ™]šY]Õ˜[Y	‰]ˆİ[O^ŞØ˜XÚÙÜ›İ[™ˆˆÙ™™™ŒÈ‹›Ü™\ˆŒ\ÛÛYÙŒNH‹›Ü™\”˜Y]\ÎŒLY[™ÎŒL‹X\™Ú[›İÛNŒLŸ_O‚ˆˆİ[O^ŞÙ›ÛÚ^™NŒLß_O¶a¶avb6a¶aöe6o¶ã6)öavªx #6aö)öã6b6)ö`¶.vãØ‚ˆ]ˆİ[O^ŞÛX\™Ú[•Ü_Oˆİ[O^ŞÙ›ÛÚ^™NŒL‹ÛÛÜˆ˜\ŠKXœ˜[™
HŸ_O¶íH6a¶`v,H6)öb6a6a6ã6,ö*Ø‚ˆÊ™]šY]Ëœ™]šY]×Ùš\œİ×JK›X\

KJOO]ˆÙ^O^Ú_Hİ[O^ŞØ˜XÚÙÜ›İ[™ˆˆÙ™™ˆ‹›Ü™\”˜Y]\ÎY[™ÎX\™Ú[•Ü‹›ÛÚ^™NŒLŸ_OÛK›˜[Y_¸ %ŸOØˆ
ÛKœÛ™_JO]ˆİ[O^ŞİÚ]TÜXÙNˆœ™K]Ü˜\‹X\™Ú[•ÜÛÛÜˆ˜\ŠKZ[šÊHŸ_OÛK›\ÙßOÙ]Ù]Š_BˆÙ]‚ˆ]ˆİ[O^ŞÛX\™Ú[•ÜŒL_Oˆİ[O^ŞÙ›ÛÚ^™NŒL‹ÛÛÜˆ˜\ŠKXœ˜[™
HŸ_O¶íH6a¶`v,H6(¶+¶,H6a6ã6,ö*Ø‚ˆÊ™]šY]Ëœ™]šY]×Û\İ×JK›X\

KJOO]ˆÙ^O^Ú_Hİ[O^ŞØ˜XÚÙÜ›İ[™ˆˆÙ™™ˆ‹›Ü™\”˜Y]\ÎY[™ÎX\™Ú[•Ü‹›ÛÚ^™NŒLŸ_OÛK›˜[Y_¸ %ŸOØˆ
ÛKœÛ™_JO]ˆİ[O^ŞİÚ]TÜXÙNˆœ™K]Ü˜\‹X\™Ú[•ÜÛÛÜˆ˜\ŠKZ[šÊHŸ_OÛK›\ÙßOÙ]Ù]Š_BˆÙ]‚ˆÙ]ŸB‚ˆÜ™]šY]É‰ˆ\™]šY]Õ˜[Y	‰›ÛOH˜[\¶`vã6a6*¶,H6*¶.¶ã6ã6,H6ªv,v+öaÈ6)ö,ö*¶&È6o¶ã6-8 #6a¶av)öã6-6,v)È6+öb6*6)ö,vaÈ6+ö,vã6)ö`v*ˆ6ªva¶ã6+ËÜŸBˆÜ™]šY]É‰œ™]šY]Õ˜[Y	‰]‚ˆ]ˆİ[O^ŞØ˜XÚÙÜ›İ[™ˆ˜\ŠKXœ˜[™\ÛÙ
H‹›Ü™\”˜Y]\ÎŒLY[™ÎŒL‹X\™Ú[›İÛNŒL_O‚ˆÙ˜J™]šY]Ë˜Ûİ[
_H6,v)öa¶a¶+öaÏØˆ6*6)È6av+6avb6.HÙ˜J™]šY]Ëİ[Ø[[İ[ÓØØ[Tİš[™Ê
J_H6,vã6)öaØˆ6*6+öaöã6(¶*6b6a¶av)öaˆ6o¶,v+ö)ö+¶*¸ #6a¶-6+öaË‚ˆÜ™]šY]Ëİ[ÛX]ÚOO][™Yš[™Y	‰œ™]šY]Ë˜Ûİ[OOL	‰œ™]šY]Ëİ[ÛX]ÚŒ	‰]ˆİ[O^ŞØÛÛÜˆˆØLÌH‹›ÛÚ^™NŒL‹KX\™Ú[•ÜŸ_O¸¦¨Ù˜J™]šY]Ëİ[ÛX]Ú
_H6`vã6-6*6)È6)öã6aˆ6`vã6a6*¶,H6ã6)ö`v*ˆ6-6+È6)öav)ÈÙ˜J™]šY]Ë››×ÜÛ™J_H6avb6,v+È6-6av)ö,vaöe6avb6*6)öã6a6a¶+ö)ö,va¶+ö#6ã6)È6aöav«öã6o¶,v+ö)ö+¶*¸ #6-6+öaø #6)öa¶+Ëˆ6a6-ö`v)öbÈ6`vã6a6*¶,H6*¶)ö,vã6+‹ö+¶-È6,v)È6*6,v,v,öã6ªva¶ã6+ËÙ]ŸBˆÜ™]šY]Ë››×ÜÛ™OŒ	‰œ™]šY]Ë˜Ûİ[Œ	‰]ˆİ[O^ŞØÛÛÜˆˆØLÌH‹›ÛÚ^™NŒL‹X\™Ú[•Ü_OŠÙ˜J™]šY]Ë››×ÜÛ™J_H6`vã6-6*6+öb6aˆ6avb6*6)öã6a6)ö,ˆ6`vaö,v,ö*ˆ6ªva¶)ö,H6«ö,6)ö-6*¶aÈ6-6+ËŠOÙ]ŸBˆÙ]‚‚ˆËÊˆ6«öã6,va¶+ö«ö)öaˆ6+¶)ö,v+6)ö,ˆ6a6ã6,ö*ˆ
‹ßBˆ]ˆİ[O^ŞØ˜XÚÙÜ›İ[™ˆˆÙÙY˜È‹›Ü™\ˆŒ\ÛÛY˜\ŠK[[™JH‹›Ü™\”˜Y]\ÎŒLY[™ÎŒL‹X\™Ú[›İÛNŒL_O‚ˆˆİ[O^ŞÙ›ÛÚ^™NŒLß_O¸§¥H6)ö`v,¶b6+öaˆ6«öã6,va¶+ö«ö)öaˆ6+¶)ö,v+6)ö,ˆ6a6ã6,ö*Ø‚ˆİ[O^ŞÙ›ÛÚ^™NŒL‹ÛÛÜˆ˜\ŠK[]]Y
H‹X\™Ú[ˆœŸ_O¶)öã6aˆ6-6av)ö,vaø #6aö)È6av*¶aˆ6o¶ã6)öavªH0ªöa¶`v,H6(¶+¶,H6a6ã6,ö*°®È6,v)È6*6)È6.v*6)ö,v*ˆ0ªö+6aö*ˆ6)ö,ö*¶+v-¶)ö,p®È6+ö,vã6)ö`v*ˆ6avã8 #6ªva¶a¶+ËÜ‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\›^Ü˜\ˆÜ˜\‹X\™Ú[›İÛN_O‚ˆ[œ]Û\ÜÓ˜[YOHš[œ]ˆİ[O^ŞÛX^ÚYŒM_HXÙZÛ\H¶a¶)öaH
6)ö+¶*¶ã6)ö,vã
Hˆ˜[YO^Ù^˜[Y_HÛÚ[™ÙO^ÙOOœÙ]^˜[YJK\™Ù]˜[YJ_KÏ‚ˆ[œ]Û\ÜÓ˜[YOHš[œ]ˆİ[O^ŞÛX^ÚYŒML_HXÙZÛ\H¶-6av)ö,vaöe6avb6*6)öã6aˆ˜[YO^Ù^Û™_HÛÚ[™ÙO^ÙOOœÙ]^Û™JK\™Ù]˜[YJ_KÏ‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^ØY^˜_O¶)ö`v,¶b6+öaØ]Û‚ˆÙ]‚ˆÙ^˜K›[™İŒ	‰]ˆÛ\ÜÓ˜[YOH˜Ú\›İÈˆİ[O^ŞÛX\™Ú[›İÛN_O‚ˆÙ^˜K›X\

KJOOÜ[ˆÙ^O^Ú_HÛ\ÜÓ˜[YOH˜Ú\ÙK›˜[YOÙK›˜[YJÈˆˆˆŸ^ÙKœÛ™_Bˆˆİ[O^ŞØİ\œÛÜˆœÚ[\ˆ‹X\™Ú[”šYÚŸ_HÛÛXÚÏ^Ê
OOœØ]™PÛÛXİ
J_H]OH¶,6+¶ã6,vaÈ6+ö,H6+ö`v*¶,v¡¶aÈ¼'ä¯Ø‚ˆˆİ[O^ŞØİ\œÛÜˆœÚ[\ˆŸ_HÛÛXÚÏ^Ê
OOœÙ]^˜J^˜K™š[\Š
ËŠOOšˆOOZJJ_O¸§%OØÜÜ[Š_BˆÙ]ŸBˆÛÜË˜ÛÛXİË›[™İŒ	‰]‚ˆ]Ûˆ\OH˜]Ûˆˆ™Y^ØÛÛXİšYÙÙ\ŸHÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ê
OOØÛÛXİX[ÙË˜İ\œ™[ËœÚİÓ[Ù[

Nß_O¶)öa¶*¶+¶)ö*6)ö,ˆ6+ö`v*¶,v¡¶aÈ6av+¶)ö-ö*6ã6aØ]Û‚ˆX[ÙÈ™Y^ØÛÛXİX[ÙßHÛ\ÜÓ˜[YOHœÛ\ËXÛÛXİYX[ÙÈˆ\šXK[X™[H¶+ö`v*¶,v¡¶aÈ6av+¶)ö-ö*6ã6aˆˆÛÛÜÙO^Ê
OOØÛÛXİšYÙÙ\‹˜İ\œ™[Ë™›Øİ\Ê
Nß_O‚ˆ]ˆÛ\ÜÓ˜[YOHœÛ\ËXÛÛXİZXY[™ÈÏ¶)öa¶*¶+¶)ö*6av+¶)ö-ö*6)öaˆ6,6+¶ã6,vaø #6-6+öaÏÚÏ]Ûˆ\OH˜]ÛˆˆÛ\ÜÓ˜[YOH˜ˆÈˆ\šXK[X™[H¶*6,ö*¶aˆ6+ö`v*¶,v¡¶aÈˆÛÛXÚÏ^Ê
OO˜ÛÛXİX[ÙË˜İ\œ™[Ë˜ÛÜÙJ
_O°åÏØ]ÛÙ]‚ˆ[œ]]]Ñ›Øİ\ÈÛ\ÜÓ˜[YOHš[œ]ˆ\OHœÙX\˜Úˆ\šXK[X™[H¶+6,ö*¶+6b6ã6+ö`v*¶,v¡¶aÈ6av+¶)ö-ö*6ã6aˆˆXÙZÛ\H¶+6,ö*¶+6b6ã6a¶)öaH6ã6)È6-6av)ö,vaø )ˆˆ˜[YO^ØÛÛXİ]Y\_HÛÚ[™ÙO^ÙOOœÙ]ÛÛXİ]Y\JK\™Ù]˜[YJ_KÏ‚ˆ]ˆÛ\ÜÓ˜[YOHœÛ\ËXÛÛXİ[\İÛÜË˜ÛÛXİË™š[\ŠÏO–ØË›˜[YKËœÛ™WKœÛÛYJO”İš[™ÊŸˆŠKš[˜ÛY\ÊÛÛXİ]Y\Kš[J
JJJK›X\
ÏOX™[Ù^O^ØËšYHÛ\ÜÓ˜[YOHœÛ\ËXÛÛXİ\›İÈ[œ]\OH˜ÚXÚØ›ŞˆÚXÚÙY^Ù^˜KœÛÛYJOO™KœÛ™OOOXËœÛ™J_HÛÚ[™ÙO^ÙOO™K\™Ù]˜ÚXÚÙYÜÙ]^˜J™]Oœ™]‹œÛÛYJO‹œÛ™OOOXËœÛ™JOÜ™]–Ë‹‹œ™]‹Û˜[YN˜Ë›˜[YKÛ™N˜ËœÛ™_WJNœÙ]^˜J™]Oœ™]‹™š[\ŠO‹œÛ™HOOXËœÛ™JJ_KÏÜ[ØË›˜[Y_¶*6+öb6aˆ6a¶)öaHŸOÜÜ[Ü[ˆ\H›ˆØËœÛ™_OÜÜ[ÛX™[Š_OÙ]‚ˆ]ˆÛ\ÜÓ˜[YOHœÛ\ËXÛÛXİZXY[™È]Ûˆ\OH˜]ÛˆˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ê
OOœÙ]^˜J™]OØÛÛœİ™^VË‹‹œ™]—NÙ›ÜŠÛÛœİÈÙˆÜË˜ÛÛXİË™š[\ŠÏO–ØË›˜[YKËœÛ™WKœÛÛYJO”İš[™ÊŸˆŠKš[˜ÛY\ÊÛÛXİ]Y\Kš[J
JJJJ^ÚYŠ[™^œÛÛYJO‹œÛ™OOOXËœÛ™JJ[™^œ\Ú
Û˜[YN˜Ë›˜[YKÛ™N˜ËœÛ™_JNß\™]\›ˆ™^ßJ_O¶)öa¶*¶+¶)ö*6aöavaÈ6a¶*¶)öã6+Ø]Û]Ûˆ\OH˜]ÛˆˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^Ê
OO˜ÛÛXİX[ÙË˜İ\œ™[Ë˜ÛÜÙJ
_O¶*¶(öã6ã6+È
Ù˜J^˜K›[™İ
_JOØ]ÛÙ]‚ˆÙX[ÙÏ‚ˆÙ]ŸBˆÙ]‚‚ˆÜ™]šY]Ë˜Ûİ[Œ	‰]ˆİ[O^ŞÛİ™\™›İÖˆ˜]]È‹X^ZYÚŒÍŒİ™\™›İÖNˆ˜]]ÈŸ_O‚ˆX›Hİ[O^ŞÙ›ÛÚ^™NŒL‹Z[•ÚYMŒ_OXY¶,v)öa¶a¶+öaÏİ¶ªv+È6ava6ãİ¶o¶a6)öªOİ¶+¶-Ïİ¶*¶.v+ö)ö+È6`vã6-İ¶av*6a6.ˆ6ªvaİ¶avb6*6)öã6aİİİXY‚ˆ›ÙOÜ™]šY]Ëœ™XÚ\Y[Ë›X\

‹JOOˆÙ^O^Ú_OÜ‹œ\œÛÛ—İ]_¸ %ŸOİÜ‹›˜][Û˜[ÚY¸ %ŸOİÜ‹œ]_¸ %ŸOİİ[O^ŞÙ›ÛÚ^™NŒL__OÜ‹›[™Wİ^¸ %ŸOİÙ˜J‹˜š[ØÛİ[
_OİÙ˜J[X™\Š‹İ[Ø[[İ[
KÓØØ[Tİš[™Ê
J_OİÜ‹œÛ™_OİİŠ_Oİ›ÙOİX›O‚ˆÙ]ŸBˆÙ]ŸBˆÜ™]šY]É‰œ™]šY]Ë˜Ûİ[Œ	‰Û\Ô™]šY]ÈÛİ[^Ü™]šY]Õ˜[YÜ™]šY]Ë˜Ûİ[
Ù^˜K›[™İŒH[™TØÛÜO^ÏÛ\Ó[™TØÛÜHÚÚXÙ\Ï^Û[™PÚÚXÙ\ßHÙ[Xİ[Û^ÜÙ[[™\ßKÏŸHX™[H¶o¶ã6)öaH6)ö+¶*¶-v)ö-vãÈ6«öã6,va¶+öaÈ6)ö-¶)ö`vãˆY\ÜØYÙO^Ü™]šY]Õ˜[YÜ™]šY]Ë›\İÛ\ÙßˆˆˆŸH›İOH¶av*¶aˆ6a¶av)öã6-8 #6+ö)ö+öaø #6-6+öaÈ6a¶avb6a¶aÈ6)ö,ö*‹ˆ6aö,H6`vã6-6+6+ö)ö«ö)öa¶aÈ6)ö,v,ö)öa6avã8 #6-6b6+Ëˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^ÙÔÙ[™H\ØX›Y^ÜÙ[™[™ßØY[™ß\™]šY]Õ˜[YÙ[[™\ÏOO[[[™SØY[™ßH[[™Q\œ›ÜŸOÜÙ[™[™ÏÈ¶+ö,H6+v)öa6)ö,v,ö)öa8 )ˆ˜6)ö,v,ö)öa	Ù˜J™]šY]Õ˜[YÜ™]šY]Ë˜Ûİ[
Ù^˜K›[™İŒ
_H6o¶ã6)öaXOØ]ÛÔÛ\Ô™]šY]ÏŸBˆš[[Ô™\ÜÏ‚ˆÙ]ŠNÂŸB‚™[˜İ[Ûˆš[[Ô™\Ü

^ÂˆÛÛœİÜ›İÜËÙ]›İÜ×O]\ÙTİ]J×JNÂˆÛÛœİØYJ
OO‘ÑU
‹ØYZ[‹Øš[\Û\ËÜ™\ÜŠK[ŠÙ]›İÜÊK˜Ø]Ú


OOßJNÂˆ\ÙQY™™Xİ


OOÛØY

NßK×JNÂˆYŠ\›İÜË›[™İ
H™]\›ˆ[Âˆ™]\›Š]ˆİ[O^ŞÛX\™Ú[•ÜŒŒ_O‚ˆİ[O^ŞÛX\™Ú[›İÛN_O¼'äâˆ6«ö,¶)ö,v-6o¶ã6)öavªx #6aö)öã6«ö,vb6aöã6(¶*6b6a¶av)öaÚ‚ˆ]ˆİ[O^ŞÛİ™\™›İÖˆ˜]]ÈŸ_OX›Hİ[O^ŞÙ›ÛÚ^™NŒL‹Z[•ÚY_OXY¶*¶)ö,vã6+ˆ6)ö,v,ö)öaİ¶)ö,v,ö)öa8 #6ªva¶a¶+öaÏİ¶*¶.v+ö)ö+È6o¶ã6)öavªOİİİXY‚ˆ›ÙOÜ›İÜË›X\

‹JOOˆÙ^O^Ú_OÙšŠ‹œÙ[Ø]
_OİÜ‹œÙ[™\Ÿ¸ %ŸOİÙ˜J‹İ[
_OİİŠ_Oİ›ÙOİX›OÙ]‚ˆÙ]ŠNÂŸB‚‹ËÈ6*¶*6,v)öa¶a¶+ö«ö)öaˆ6)öa¶*¶+¶)ö*6*6,H6)ö,ö)ö,È6+¶-ö#6¡¶ªx #6*6)öªv,ö#6b6b6,vb6+È6+ö,ö*¶ã6-6av)ö,vaÂ™[˜İ[ÛˆÛ\Ñš]™\œÊÛÛÜ™Y]Ú[™ÙYO^ßJ^ÂˆÛÛœİİËÙ]×O]\ÙTİ]J×JNÈÛÛœİÛ[™\ËÙ][™\×O]\ÙTİ]J×JNÈÛÛœİÛ[™RYËÙ][™RY×O]\ÙTİ]J[
NØÛÛœİÛ[™Q\œ›Ü‹Ù][™Q\œ›Ü—O]\ÙTİ]JˆŠNØÛÛœİÛØY[™Ó[™\ËÙ]ØY[™Ó[™\×O]\ÙTİ]J˜[ÙJNÂˆÛÛœİÙš]™\œËÙ]š]™\œ×O]\ÙTİ]J×JNÈÛÛœİÜÙ[Ù]Ù[O]\ÙTİ]JßJNÈÛÛœİÛX[X[Ù]X[X[O]\ÙTİ]J×JNÈÛÛœİÛR[œ]Ù]R[œ]O]\ÙTİ]JˆŠNÂˆÛÛœİÛ\ÙËÙ]\Ù×O]\ÙTİ]JˆŠNÈÛÛœİÜ™\İ[Ù]™\İ[O]\ÙTİ]J[
NÈÛÛœİØ\ŞKÙ]\ŞWO]\ÙTİ]J˜[ÙJNÈÛÛœİÜKÙ]WO]\ÙTİ]JˆŠNÈÛÛœİÜ™XÚ\Y[\œ›Ü‹Ù]™XÚ\Y[\œ›Ü—O]\ÙTİ]JˆŠNÈÛÛœİÛØY[™Ñš]™\œËÙ]ØY[™Ñš]™\œ×O]\ÙTİ]J˜[ÙJNÈÛÛœİ[™T™\]Y\İ]\ÙT™YŠ
K[™TÙ[Xİ[Û”™Y]\ÙT™YŠ[
KÙ[™[™Ï]\ÙT™YŠ˜[ÙJK™\]Y\İÙ^O]\ÙT™YŠ[
NÂˆÛÛœİØY[™\ÏJ
OOÜÙ]ØY[™Ó[™\ÊYJNÜÙ][™Q\œ›ÜŠˆŠNÙ‹œÛ\ÕÙX“[™\Ê
K[ŠOœÙ][™\Ê\œ˜^Kš\Ğ\œ˜^J
OÛ–×JJK˜Ø]Ú
OOœÙ][™Q\œ›ÜŠK›Y\ÜØYÙ_¶+ö,vã6)ö`v*ˆ6+¶-öb6-È6a¶)öavb6`v`ˆ6*6b6+ÈŠJK™š[˜[J

OOœÙ]ØY[™Ó[™\Ê˜[ÙJJNßNÂˆ\ÙQY™™Xİ


OOÙ‹œÛ\Õ[\]\Ê
K[ŠOœÙ]Ê×JJK˜Ø]Ú


OOßJNÛØY[™\Ê
NÜ™]\›Š
OOÛ[™T™\]Y\İ˜İ\œ™[
ÊÎßNßK×JNÂˆËÈ™]ÚÛ›HY\ˆ^XÚ]Ù[Xİ[Û‹ˆÚ[™Ù\È™[XZ[ˆ™\ÜÛœÚ]™HÚ[HH™]š[İ\È™\]Y\İ\È[ˆ›YÚ‚ˆ\ÙQY™™Xİ


OOÚYŠ[™RYÏOO[[
^ÜÙ]ØY[™Ñš]™\œÊ˜[ÙJNÜÙ]Ù[
ßJNÜ™]\›ßXÛÛœİ[Y\\Ù][Y[İ]


OO›ØY[™J[™RYÊKML
NÜ™]\›Š
OO˜ÛX\•[Y[İ]
[Y\ŠNßKÛ[™RY×JNÂˆÛÛœİØY[™OJYÊOOÈÛÛœİÙ\šX[JÊÛ[™T™\]Y\İ˜İ\œ™[ÜÙ]š]™\œÊ×JNÜÙ]™XÚ\Y[\œ›ÜŠˆŠNÜÙ]ØY[™Ñš]™\œÊYJNÈ‹œÛ\ÕÙX‘š]™\œÊYÊK[ŠOÚYŠÙ\šX[OO[[™T™\]Y\İ˜İ\œ™[
^ÜÙ]š]™\œÊ×JNÜÙ]Ù[
™]O“Øš™Xİ™œ›ÛQ[šY\Ê
×JK™š[\Š›İÏOœ™]–Ü›İËšYJK›X\
›İÏO–Ü›İËšYYWJJJNß_JK˜Ø]Ú
OOÚYŠÙ\šX[OO[[™T™\]Y\İ˜İ\œ™[
\Ù]™XÚ\Y[\œ›ÜŠK›Y\ÜØYÙ_¶+ö,vã6)ö`v*ˆ6,v)öa¶a¶+ö«ö)öaˆ6a¶)öavb6`v`ˆ6*6b6+ÈŠNßJK™š[˜[J

OOÚYŠÙ\šX[OO[[™T™\]Y\İ˜İ\œ™[
\Ù]ØY[™Ñš]™\œÊ˜[ÙJNßJNÈNÂˆÛÛœİ[™PÚÚXÙ\Ï\Û\Ó[™PÚÚXÙ\Ê[™\ÊNÂˆÛÛœİÚÛÜÙS[™OZYOÂˆËÈ[˜[Y]HÛ\ˆ™\ÜÛœÙ\È[[YYX][NÈÈ›İØÚÈHXÚÙ\ˆ\š[™ÈHÛİÈ™\]Y\İ‚ˆÛÛœİ™][[™TÙ[Xİ[Û”™Y‹˜İ\œ™[ÂˆYŠ
YOOHˆ‰‰œ™]ˆOO[[	‰ˆ\™]‹›[™İ
_
YOO[[	‰œ™]OO[[
J\™]\›ÂˆÛÛœİ™^\Û\Ó™^[™TÙ[Xİ[ÛŠ™]‹Y
NÂˆ[™TÙ[Xİ[Û”™Y‹˜İ\œ™[[™^Âˆ[™T™\]Y\İ˜İ\œ™[
ÊÎÜÙ]ØY[™Ñš]™\œÊ™^OO[[
NÜÙ]š]™\œÊ×JNÜÙ]™XÚ\Y[\œ›ÜŠˆŠNÂˆYŠ™^OO[[
\Ù]Ù[
ßJNÂˆÙ][™RYÊ™^
NÂˆNÂˆÛÛœİÙÙÛOJY
OOœÙ]Ù[
ÏOŠË‹‹œËÚYNˆ\ÖÚY_JJNÂˆÛÛœİÚÜÙ[Yš]™\œË™š[\ŠOœÙ[ÙšYJNÂˆÛÛœİš[\™Y\Kš[J
OÙš]™\œË™š[\ŠOŠ›˜[Y_ˆŠKš[˜ÛY\ÊKš[J
J_
›[Øš[_ˆŠKš[˜ÛY\ÊKš[J
JJN™š]™\œÎÂˆÛÛœİÙ[Xİ[J
OOÈÛÛœİœÏ^Ë‹‹œÙ[NÈš[\™Y™›Ü‘XXÚ
O›œÖÙšYO]YJNÈÙ]Ù[
œÊNÈNÂˆÛÛœİYX[X[J
OOØÛÛœİ˜[Y\Ï\Û\Ó[Øš[UÚÙ[œÊR[œ]
K›X\
›Ü›X[^™TÛ\Ó[Øš[JNÚYŠ]˜[Y\Ë›[™İ
\™]\›ØÛÛœİ˜[Y]˜[Y\Ë™š[\Š›ÛÛX[ŠNÜÙ]X[X[
™]O\œ˜^K™œ›ÛJ™]ÈÙ]
Ë‹‹œ™]‹‹‹˜[YJJJNÜÙ]R[œ]
ˆŠNÚYŠ˜[Y›[™İ˜[Y\Ë›[™İ
X[\
˜J˜[Y\Ë›[™İ]˜[Y›[™İ
JÈˆ6-6av)ö,vaÈ6a¶)öav.v*¶*6,H6)ö-¶)ö`vaÈ6a¶-6+ËˆŠNßNÂˆÛÛœİİ[Ûİ[[™]ÈÙ]
Ë‹‹˜ÚÜÙ[‹›X\
O››Ü›X[^™TÛ\Ó[Øš[J›[Øš[JJK‹‹›X[X[K™š[\Š›ÛÛX[ŠJKœÚ^™NÂˆÛÛœİÙ[™X\Ş[˜Ê
OOÂˆYŠÙ[™[™Ë˜İ\œ™[
\™]\›ÂˆYŠ[\ÙËš[J
J\™]\›ˆ[\
¶av*¶aˆ6o¶ã6)öavªH6,v)È6b6)ö,v+È6ã6)È6`¶)öa6*6ã6)öa¶*¶+¶)ö*6ªva¶ã6+ÈŠNÂˆYŠ]İ[Ûİ[
\™]\›ˆ[\
¶+v+ö)ö`¶a6ã6ªH6«öã6,va¶+öaÈ6)öa¶*¶+¶)ö*6ã6)È6b6)ö,v+È6ªva¶ã6+ÈŠNÂˆYŠØY[™Ñš]™\œß™XÚ\Y[\œ›ÜŠ\™]\›ˆ[\
¶)ö*6*¶+ö)È6`vaö,v,ö*ˆ6«öã6,va¶+ö«ö)öaˆ6,v)È6ªv)öava6+ö,vã6)ö`v*ˆ6ªva¶ã6+ÈŠNÂˆYŠXÛÛ™š\›J6)ö,v,ö)öa6o¶ã6)öavªH6*6aÈ	Ù˜Jİ[Ûİ[
_H6«öã6,va¶+öaö'×¶+¶-öb6-È6«öã6,va¶+ö«ö)öaˆ	ÜÛ\Ó[™TØÛÜU^
[™PÚÚXÙ\Ë[™RYÊ_IÛX[X[›[™İÈ—¶-6av)ö,vaø #6aö)öã6+ö,ö*¶ãˆŠÙ˜JX[X[›[™İ
NˆˆŸX
J\™]\›ÂˆÙ[™[™Ë˜İ\œ™[]YNÜÙ]\ŞJYJNÜÙ]™\İ[
[
NÂˆ^ÈÛÛœİYÏXÚÜÙ[‹›X\
O™šY
K›ÙO[\ÙËš[J
NØÛÛœİX]ØZ]‹œÛ\ÔÙ[™Z^Y
YËX[X[›ÙKÛ\ÕÙX’Ù^J™\]Y\İÙ^KYËX[X[›ÙJJNÈYŠ\Ë›ÚÊ]›İÈ™]È\œ›ÜŠË™\œ›ÜŸ¶*ö*6*ˆ6)ö,v,ö)öa6*¶(öã6ã6+È6a¶-6+ÈŠNÜ™\]Y\İÙ^K˜İ\œ™[[[ÜÙ]™\İ[
ŠNÈBˆØ]Ú
J^È[\
K›Y\ÜØYÙ_¶+¶-ö)È6+ö,H6*ö*6*ˆ6)ö,v,ö)öa6&È6+ö,H6*¶a6)ö-6+öb6*6)ö,vaÈ6aöavã6aˆ6+ö,v+¶b6)ö,ö*ˆ6*6,v,v,öã6avã8 #6-6b6+ÈŠNÛÛÜ™Y]Ú[™ÙYËŠ
NÈBˆš[˜[^ÜÙ[™[™Ë˜İ\œ™[Y˜[ÙNÜÙ]\ŞJ˜[ÙJNßBˆNÂˆ™]\›Š]‚ˆ]ˆÛ\ÜÓ˜[YOHœÛ\Ë\ÙXİ[Û‹]]H¶ìKˆ6av*¶aˆ6o¶ã6)öavªOÙ]]ˆÛ\ÜÓ˜[YOH›X™[¶`¶)öa6*6o¶ã6)öavªNÙ]‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\›^Ü˜\ˆÜ˜\‹X\™Ú[ˆœLœŸ_O‚ˆİË›[™İİË›X\

JOO]ÛˆÙ^O^Ú_HÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ê
OOœÙ]\ÙÊ˜›Ù_ˆŠ_Oİ]_
¶`¶)öa6*ŠÊJÌJJ_OØ]ÛŠNÜ[ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒLŸ_O¶`¶)öa6*6ã6*¶.v,vã6`H6a¶-6+öaÈ8 %6avã8 #6*¶b6)öa¶ã6+È6av*¶aˆ6+öa6+¶b6)öaÈ6*6a¶b6ã6,öã6+ËÜÜ[ŸBˆÙ]‚ˆ^\™XHÛ\ÜÓ˜[YOHš[œ]ˆ›İÜÏHŒÈˆXÙZÛ\H¶av*¶aˆ6o¶ã6)öavªx )ˆˆ˜[YO^Û\ÙßHÛÚ[™ÙO^ÙOOœÙ]\ÙÊK\™Ù]˜[YJ_KÏ‚ˆ]ˆÛ\ÜÓ˜[YOHœÛ\Ë\ÙXİ[Û‹]]H¶ì‹ˆ6)öa¶*¶+¶)ö*6«öã6,va¶+ö«ö)öaˆ6)ö,ˆ6+¶-öb6-ÏÙ]‚ˆÛ\Ó[™TXÚÙ\ˆÚÚXÙ\Ï^Û[™PÚÚXÙ\ßHÙ[Xİ[Û^Û[™RYßHÛÚ[™ÙO^ØÚÛÜÙS[™_HXÚÙ\’YHœÛ\ËYš]™\œË[[™\ÈˆØY[™Ï^ÛØY[™Ó[™\ßH\œ›Ü^Û[™Q\œ›ÜŸHÛ”™]O^ÛØY[™\ßH\ØX›Y^Ø\Ş_KÏ‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈÛ\ËYš]™\‹Yš[\œÈˆİ[O^ŞÙØ\X\™Ú[ˆŒL‹›^Ü˜\ˆÜ˜\‹[YÛ’][\Îˆ™›^Y[™Ÿ_O‚ˆ[œ]Û\ÜÓ˜[YOHš[œ]ˆİ[O^ŞÛX^ÚYŒMŒ_HXÙZÛ\H¶+6,ö*¶+6b6ã6,v)öa¶a¶+öaø )ˆˆ˜[YO^Ü_HÛÚ[™ÙO^ÙOOœÙ]JK\™Ù]˜[YJ_KÏ‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆ\ØX›Y^ÛØY[™Ñš]™\œßYš[\™Y›[™İHÛÛXÚÏ^ÜÙ[Xİ[O¶)öa¶*¶+¶)ö*6aöavaÈ6a¶*¶)öã6+Ø]Û‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ê
OOœÙ]Ù[
ßJ_O¶o¶)öªH6ªv,v+öaˆ6)öa¶*¶+¶)ö*6,v)öa¶a¶+ö«ö)öaØ]Û‚ˆÙ]‚ˆÜ™XÚ\Y[\œ›ÜÏ›ÛOH˜[\ˆÛ\ÜÓ˜[YOHÛÜšÜÜXÙKZ[›[™KY\œ›ÜˆÜ™XÚ\Y[\œ›ÜŸH]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ê
OO›ØY[™J[™RYÊ_O¶*¶a6)ö-6+öb6*6)ö,vaÏØ]ÛÜ›ØY[™Ñš]™\œÏÏ›ÛOHœİ]\È¶+ö,H6+v)öa6+ö,vã6)ö`v*ˆ6,v)öa¶a¶+ö«ö)öa¸ )Ü›[™RYÏOO[[ÏÛ\ÜÓ˜[YOH›]]Y¶*6,v)öã6+ö,vã6)ö`v*ˆ6,v)öa¶a¶+ö«ö)öa¶#6ã6ªH6ã6)È6¡¶a¶+È6+¶-È6ã6)È6«ö,¶ã6a¶aÈ6aöavaöe6+¶-öb6-È6av+6)ö,ˆ6,v)È6)öa¶*¶+¶)ö*6ªva¶ã6+ËÜ™š[\™Y›[™İOOLÏÛ\ÜÓ˜[YOH›]]Y¶,v)öa¶a¶+öaø #6)öã6*6)È6avb6*6)öã6a6av-ö)ö*6`ˆ6`vã6a6*¶,H6ã6)ö`v*ˆ6a¶-6+ËÜ‚ˆ]ˆİ[O^ŞÛX^ZYÚŒİ™\™›İÎˆ˜]]È‹›Ü™\ˆŒ\ÛÛY˜\ŠK[[™JH‹›Ü™\”˜Y]\ÎŒL_O‚ˆÙš[\™Y›X\
OX™[Ù^O^ÙšYHÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\Y[™ÎˆLœ‹›Ü™\›İÛNˆŒ\ÛÛY˜\ŠK[[™JH‹İ\œÛÜˆœÚ[\ˆŸ_O‚ˆ[œ]\OH˜ÚXÚØ›ŞˆÚXÚÙY^ÈH\Ù[ÙšY_HÛÚ[™ÙO^Ê
OOÙÙÛJšY
_KÏ‚ˆÜ[ˆİ[O^ŞÙ›^Œ__OÙ›˜[Y_OÜÜ[Ü[ˆÛ\ÜÓ˜[YOH›]]Yˆ\H›ˆÙ›[Øš[_OÜÜ[‚ˆÛX™[Š_BˆÙ]ŸBˆ]ˆİ[O^ŞÛX\™Ú[•ÜŒM_O‚ˆ]ˆÛ\ÜÓ˜[YOHœÛ\Ë\ÙXİ[Û‹]]H¶ìËˆ6-6av)ö,vaø #6aö)öã6+ö,ö*¶ãÙ]]ˆÛ\ÜÓ˜[YOH›X™[¶ã6ªH6ã6)È6¡¶a¶+È6-6av)ö,vaÈ6avb6*6)öã6aÙ]‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\X\™Ú[•ÜŸ_O‚ˆ[œ]Û\ÜÓ˜[YOHš[œ]ˆ\H›ˆˆİ[O^ŞÛX^ÚYŒN_H\šXK[X™[H¶-6av)ö,vaø #6aö)öã6+ö,ö*¶ãˆXÙZÛ\HŒ^ˆ˜[YO^ÛR[œ]HÛÚ[™ÙO^ÙOOœÙ]R[œ]
K\™Ù]˜[YJ_HÛ’Ù^QİÛ^ÙOO™KšÙ^OOOIÑ[\‰É‰˜YX[X[

_KÏ‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^ØYX[X[OŠÈ6)ö`v,¶b6+öaˆ6-6av)ö,vaÏØ]Û‚ˆÙ]‚ˆÛX[X[›[™İŒ	‰]ˆÛ\ÜÓ˜[YOH˜Ú\›İÈˆİ[O^ŞÛX\™Ú[•Ü_OÛX[X[›X\
OOÜ[ˆÙ^O^Û_HÛ\ÜÓ˜[YOH˜Ú\ˆ\H›ˆÛ_H]Ûˆ\OH˜]ÛˆˆÛ\ÜÓ˜[YOHœÛ\ËXÚ\\™[[İ™Hˆ\šXK[X™[^È¶+v,6`HŠÛ_HÛÛXÚÏ^Ê
OOœÙ]X[X[
™]Oœ™]‹™š[\ŠOOO[JJ_O°åÏØ]ÛÜÜ[Š_OÙ]ŸBˆÙ]‚ˆÛ\Ô™]šY]ÈÛİ[^İİ[Ûİ[HY\ÜØYÙO^Û\ÙßH[™TØÛÜO^ÏÛ\Ó[™TØÛÜHÚÚXÙ\Ï^Û[™PÚÚXÙ\ßHÙ[Xİ[Û^Û[™RYßKÏŸH›İOH¶aö,¶ã6a¶aÈ6a¶aö)öã6ã6*¶b6,ö-È6,ö,vb6ã6,È6o¶ã6)öavªH6*¶.vã6ã6aˆ6avã8 #6-6b6+ö&È6a¶*¶ã6+6aÈ6)ö,v,ö)öa6+ö,H6*¶)ö,vã6+¶¡¶aÈ6*ö*6*ˆ6+¶b6)öaö+È6-6+Ëˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆ\ØX›Y^Ø\Ş_ØY[™Ñš]™\œßH\™XÚ\Y[\œ›ÜŸ[\ÙËš[J
_]İ[Ûİ[HÛÛXÚÏ^ÜÙ[™OØ\ŞOÈ¶+ö,H6+v)öa6*6,v,v,öã6)ö.v*¶*6)ö,H6b6*ö*6*¸ )ˆ˜6)ö,v,ö)öa6*6aÈ	Ù˜Jİ[Ûİ[
_H6«öã6,va¶+öaØOØ]ÛÔÛ\Ô™]šY]Ï‚ˆÜ™\İ[	‰Û\ÕÙX”›ÙÜ™\ÜÈÙ^O^Ü™\İ[›Ü\˜][Û—ÚYH[š]X[^Ü™\İ[HÛÜ™Y]Ú[™ÙY^ÛÛÜ™Y]Ú[™ÙYKÏŸBˆÙ]ŠNÂŸB‚‹ËÈ6*¶*6)öa¶`¶-¶)Îˆ6o¶,vb6)öa¶aËöav.v)öã6a¶aËö*6ã6avaÂ™[˜İ[ÛˆÛ\Ñ^\Jİ\K]KÛÜ™Y]Ú[™ÙYJ^ÂˆÛÛœİÛ[ÙKÙ][ÙWO]\ÙTİ]J™^\š[™ÈŠNÈÛÛœİÙ^\ËÙ]^\×O]\ÙTİ]JÌ
NÂˆÛÛœİÛ[™\ËÙ][™\×O]\ÙTİ]J×JNÈÛÛœİÜÙ[[™\ËÙ]Ù[[™\×O]\ÙTİ]J×JNØÛÛœİÛ[™SØY[™ËÙ][™SØY[™×O]\ÙTİ]JYJNØÛÛœİÛ[™Q\œ›Ü‹Ù][™Q\œ›Ü—O]\ÙTİ]JˆŠNÂˆÛÛœİÙ]KÙ]]WO]\ÙTİ]J[
NÈÛÛœİØ\ŞKÙ]\ŞWO]\ÙTİ]J˜[ÙJNÈÛÛœİÜØ[\S›ËÙ]Ø[\S›×O]\ÙTİ]JˆŠNØÛÛœİÜ™]šY]ÒÙ^KÙ]™]šY]ÒÙ^WO]\ÙTİ]JˆŠNØÛÛœİš[\’Ù^OR”ÓÓ‹œİš[™ÚYJİ\K[ÙK^\ËÙ[[™\×JNØÛÛœİ™]šY]Õ˜[Y\™]šY]ÒÙ^OOOYš[\’Ù^NÂˆÛÛœİØY[™\ÏJ
OOÜÙ][™SØY[™ÊYJNÜÙ][™Q\œ›ÜŠˆŠNÜ™]\›ˆ‹›[™\Ê
K[ŠOœÙ][™\Ê×JJK˜Ø]Ú
OOœÙ][™Q\œ›ÜŠK›Y\ÜØYÙ_¶+ö,vã6)ö`v*ˆ6+¶-öb6-È6a¶)öavb6`v`ˆ6*6b6+ÈŠJK™š[˜[J

OOœÙ][™SØY[™Ê˜[ÙJJNßNÂˆ\ÙQY™™Xİ


OOÛØY[™\Ê
NßK×JNÂˆÛÛœİ[™PÚÚXÙ\Ï\Û\Ó[™PÚÚXÙ\Ê[™\ÊNÂˆÛÛœİ™]šY]ÏX\Ş[˜Ê
OOÈYŠÙ[[™\ÏOO[[[™SØY[™ß[™Q\œ›ÜŸ\ŞJ\™]\›ÜÙ]\ŞJYJNÈ^ÈÛÛœİX]ØZ]‹™^\T™]šY]Ê\K[ÙK^\ËÙ[[™\Ëš›Ú[Š‹ŠJNÈÙ]]JŠNÜÙ]™]šY]ÒÙ^Jš[\’Ù^JNÈXØ]Ú
J^È[\
K›Y\ÜØYÙ_¶+¶-ö)ÈŠNÜÙ]]J[
NÈHÙ]\ŞJ˜[ÙJNÈNÂˆÛÛœİÙ[™[X\Ş[˜Ê
OOÈYŠ\Ş_Ù[[™\ÏOO[[[™SØY[™ß[™Q\œ›ÜŸY]_Y]K˜Ûİ[\™]šY]Õ˜[Y
\™]\›ˆ[\
¶)ö*6*¶+ö)È6o¶ã6-8 #6a¶av)öã6-6`vã6a6*¶,H6`v.va6ã6,v)È6+ö,vã6)ö`v*ˆ6ªva¶ã6+ÈŠNÈYŠXÛÛ™š\›J6)ö,v,ö)öa6o¶ã6)öavªH6*6aÈ	Ù˜J]K˜Ûİ[
_H6a¶`v,v'×¶+¶-öb6-È6«öã6,va¶+ö«ö)öaˆ	ÜÛ\Ó[™TØÛÜU^
[™PÚÚXÙ\ËÙ[[™\Ê_X
J\™]\›ÈÙ]\ŞJYJNÂˆ^ÈÛÛœİX]ØZ]‹™^\TÙ[™
\K[ÙK^\ËÙ[[™\ÊNÈ[\
‹›ÚÏØ	Ü‹˜Ü™Y]ÜİÜYÜ‹™\œ›ÜŠÈˆˆ¶a¶*¶ã6+6aÈ6)ö,v,ö)öaˆŸIÙ˜J‹œÙ[
_H6avb6`v`‰Ü‹™˜Z[YØ6#	Ù˜J‹™˜Z[Y
_H6a¶)öavb6`v`˜ˆˆŸXŠ¶+¶-ö)ÎˆŠÊ‹™\œ›ÜŸˆŠJJNÈXØ]Ú
J^È[\
K›Y\ÜØYÙ_¶+¶-ö)ÈŠNÈHš[˜[^ÜÙ]\ŞJ˜[ÙJNÛÛÜ™Y]Ú[™ÙYËŠ
NßHNÂˆÛÛœİÙ[™Ø[\OX\Ş[˜Ê
OOÈYŠ\ŞJ\™]\›ÚYŠK×ŒÌLIË\İ
Ø[\S›Ëœ™\XÙJ×ËÙËˆŠJJ\™]\›ˆ[\
¶-6av)ö,vaöe6a¶avb6a¶aÈ6,v)È6+ö,v,ö*ˆ6b6)ö,v+È6ªva¶ã6+ÈŠNÜÙ]\ŞJYJNÈ^ÈÛÛœİX]ØZ]‹™^\TØ[\J\K[ÙKØ[\S›Ëœ™\XÙJ×ËÙËˆŠJNÈ[\
‹›ÚÏÈ¶o¶ã6)öavªH6a¶avb6a¶aÈ6)ö,v,ö)öa6-6+ËˆŠ¶+¶-ö)ÎˆŠÊ‹™\œ›ÜŸˆŠJJNÈXØ]Ú
J^È[\
K›Y\ÜØYÙ_¶+¶-ö)ÈŠNÈHš[˜[^ÜÙ]\ŞJ˜[ÙJNÛÛÜ™Y]Ú[™ÙYËŠ
NßHNÂˆÛÛœİÙÙÛS[™OZYOœÙ]Ù[[™\ÊÏOœÛ\Ó™^[™TÙ[Xİ[ÛŠËY
JNÂˆ™]\›Š]‚ˆİ[O^ŞÙ›ÛÚ^™NŒLËÛÛÜˆ˜\ŠK[]]Y
H‹X\™Ú[›İÛNŒL_O¶)ö,v,ö)öa6o¶ã6)öavªH6ã6)ö+ö(¶b6,vã6*6aÈ6)ö`v,v)ö+öã6ªvaÈİ]_H6(¶a¸ #6aö)È6ava¶`¶-¶ã6-6+öaÈ6ã6)È6+ö,H6,vb6,¶aö)öã6(¶ã6a¶+öaÈ6ava¶`¶-¶ã6avã8 #6-6b6+Ëˆ6av*¶aˆ6o¶ã6)öavªH6b6)ö-öa6)ö.v)ö*ˆ6-6,vªv*ˆ6+ö,H0ªö*¶a¶.6ã6av)ö*ˆ8¡¤ˆ6o¶ã6)öavªp®È6`¶)ö*6a6b6ã6,v)öã6-6)ö,ö*‹İ\OOOH›ÜÛXÈÈˆ
6`v`¶-È6*6,v)öã6*6aö,vaø #6*6,v+ö)ö,v)öaˆ6)ö,v,ö)öa6avã8 #6-6b6+ö#6a¶aÈ6ªvavªvã8 #6aö)ËŠHˆˆŸOÜ‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\ŒM›^Ü˜\ˆÜ˜\‹[YÛ’][\Îˆ™›^Y[™‹X\™Ú[›İÛNŒLŸ_O‚ˆ]X™[Û\ÜÓ˜[YOH›X™[¶b6-¶.vã6*ÛX™[‚ˆÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆİ[O^ŞÛX^ÚYŒN_H˜[YO^Û[Ù_HÛÚ[™ÙO^ÙOOœÙ][ÙJK\™Ù]˜[YJ_O‚ˆÜ[Ûˆ˜[YOH™^\š[™È¶,vb6*6aÈ6)öa¶`¶-¶)È
6+ö,H6,vb6,¶aö)öã6(¶ã6a¶+öaÊOÛÜ[Û‚ˆÜ[Ûˆ˜[YOH™^\™Y¶ava¶`¶-¶ã8 #6-6+öaÏÛÜ[Û‚ˆÜÙ[Xİ‚ˆÙ]‚ˆÛ[ÙOOOH™^\š[™È‰‰]X™[Û\ÜÓ˜[YOH›X™[¶*¶)È6¡¶a¶+È6,vb6,ˆ6(¶ã6a¶+öaÏÛX™[[œ]Û\ÜÓ˜[YOHš[œ]ˆ\OH›[X™\ˆˆZ[HŒHˆİ[O^ŞÛX^ÚYŒL_H˜[YO^Ù^\ßHÛÚ[™ÙO^ÙOOœÙ]^\ÊX]›X^
K
ÙK\™Ù]˜[Y_JJ_KÏÙ]ŸBˆÙ]‚ˆÛ\Ó[™TXÚÙ\ˆÚÚXÙ\Ï^Û[™PÚÚXÙ\ßHÙ[Xİ[Û^ÜÙ[[™\ßHÛÚ[™ÙO^İÙÙÛS[™_HXÚÙ\’Y^ÈœÛ\ËY^\KHŠİ\_HØY[™Ï^Û[™SØY[™ßH\œ›Ü^Û[™Q\œ›ÜŸHÛ”™]O^ÛØY[™\ßH\ØX›Y^Ø\Ş_KÏ‚ˆÜÙ[[™\ÏOO[[	‰Û\ÜÓ˜[YOH›]]Y¶*6,v)öã6o¶ã6-8 #6a¶av)öã6-6#6+ö,ö*¸ #6ªvaH6ã6ªH6+¶-È6ã6)È6aöavaöe6+¶-öb6-È6av+6)ö,ˆ6,v)È6)öa¶*¶+¶)ö*6ªva¶ã6+ËÜŸBˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆİ[O^ŞÛX\™Ú[ˆŒLŸ_H\ØX›Y^Ø\Ş_Ù[[™\ÏOO[[[™SØY[™ßH[[™Q\œ›ÜŸHÛÛXÚÏ^Ü™]šY]ßO¶o¶ã6-8 #6a¶av)öã6-6«öã6,va¶+ö«ö)öaØ]Û‚ˆÙ]I‰œ™]šY]Õ˜[Y	‰]ˆÛ\ÜÓ˜[YOH˜Ø\™\ˆİ[O^ŞÛX\™Ú[›İÛNŒLŸ_O‚ˆÙ˜J]K˜Ûİ[
_H6«öã6,va¶+öaÈ6ã6)ö`v*ˆ6-6+ËØ‚ˆÙ]K˜Ûİ[Œ	‰]ˆİ[O^ŞÛX^ZYÚŒİ™\™›İÎˆ˜]]È‹X\™Ú[•Ü›Ü™\ˆŒ\ÛÛY˜\ŠK[[™JH‹›Ü™\”˜Y]\Î_O‚ˆX›Hİ[O^ŞÙ›ÛÚ^™NŒLŸ_OXY¶a¶)öaOİ¶avb6*6)öã6aİ¶)öa¶`¶-¶)ÏİİİXY‚ˆ›ÙOÙ]Kœ™XÚ\Y[ËœÛXÙJŒ
K›X\

‹JOOˆÙ^O^Ú_OÜ‹›˜[Y_Oİ\H›ˆÜ‹›[Øš[_OİÜ‹™^\™_OİİŠ_Oİ›ÙOİX›O‚ˆÙ]ŸBˆÙ]K˜Ûİ[Œ	‰]ˆİ[O^ŞÛX\™Ú[•ÜŒLY[™ÎŒL˜XÚÙÜ›İ[™ˆ˜\ŠK\\\ŠH‹›Ü™\”˜Y]\Î›ÛÚ^™NŒL‹Ú]TÜXÙNˆœ™K]Ü˜\Ÿ_O¶a¶avb6a¶aöe6av*¶aØœ‹ÏÙ]Kœ™XÚ\Y[ÖÌK›Y\ÜØYÙ_OÙ]ŸBˆÙ]ŸBˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\›^Ü˜\ˆÜ˜\‹[YÛ’][\Îˆ™›^Y[™Ÿ_O‚ˆ[œ]Û\ÜÓ˜[YOHš[œ]ˆ\H›ˆˆİ[O^ŞÛX^ÚYŒMÌ_HXÙZÛ\H¶-6av)ö,vaöe6a¶avb6a¶aÈK‹‹ˆˆ˜[YO^ÜØ[\S›ßHÛÚ[™ÙO^ÙOOœÙ]Ø[\S›ÊK\™Ù]˜[YJ_KÏ‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆ\ØX›Y^Ø\Ş_HÛÛXÚÏ^ÜÙ[™Ø[\_O¶)ö,v,ö)öa6o¶ã6)öavªH6a¶avb6a¶aÏØ]Û‚ˆÙ]‚ˆÙ]I‰ˆ\™]šY]Õ˜[Y	‰›ÛOH˜[\¶`vã6a6*¶,H6*¶.¶ã6ã6,H6ªv,v+öaÈ6)ö,ö*¶&È6o¶ã6-8 #6a¶av)öã6-6,v)È6+öb6*6)ö,vaÈ6+ö,vã6)ö`v*ˆ6ªva¶ã6+ËÜŸBˆÛ\Ô™]šY]ÈÛİ[^Ü™]šY]Õ˜[YÙ]OË˜Ûİ[ŒH[™TØÛÜO^ÏÛ\Ó[™TØÛÜHÚÚXÙ\Ï^Û[™PÚÚXÙ\ßHÙ[Xİ[Û^ÜÙ[[™\ßKÏŸHY\ÜØYÙO^Ü™]šY]Õ˜[YÙ]OËœ™XÚ\Y[ÏË–ÌOË›Y\ÜØYÙNˆˆŸH›İOH¶av*¶aˆ6a¶av)öã6-8 #6+ö)ö+öaø #6-6+öaÈ6a¶avb6a¶aÈ6)ö,ö*¶&È6av*¶aˆ6b6)ö`¶.vã6*6,v)öã6aö,H6«öã6,va¶+öaÈ6+6+ö)ö«ö)öa¶aÈ6*¶b6a6ã6+È6avã8 #6-6b6+Ëˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆ\ØX›Y^Ø\Ş_Y]_Y]K˜Ûİ[\™]šY]Õ˜[YÙ[[™\ÏOO[[[™SØY[™ßH[[™Q\œ›ÜŸHÛÛXÚÏ^ÜÙ[™[OØ\ŞOÈ¶+ö,H6+v)öa6)ö,v,ö)öa8 )ˆ˜6)ö,v,ö)öa6*6aÈ6aöavaÈ
	Ü™]šY]Õ˜[Y	‰™]OÙ˜J]K˜Ûİ[
Nˆ¶ìŸJXOØ]ÛÔÛ\Ô™]šY]Ï‚ˆÙ]ŠNÂŸB‚‹ËÈ6-v+v*¸ #6,öa¶+6ã6+v-¶b6,Nˆ6av-6)öaö+öaöe6)ö,v,ö)öa8 #6aö)È
6,öa6`vã
È6.vªv,È6+¶b6+ö,vb6aö)ÊH6b6*¶+¶a6`v)ö*ˆ6.v+öaH6)ö,v,ö)öa™[˜İ[Ûˆ™\Ù[˜ÙPÚXÚÜÊ
^ÂˆÛÛœİÚ[[YYX]SÜ[‹Ù][[YYX]SÜ[—O]\ÙTİ]J˜[ÙJNÂˆ\ÙQY™™Xİ


OOØÛÛœİÛ•XY]™[OœÙ][[YYX]SÜ[Š]™[™]Z[OOIÚ[[YYX]IÊNİÚ[™İË˜Y]™[\İ[™\Š	ÚÚ]X\œ™\Ù[˜ÙK]X‰ËÛ•XŠNÜ™]\›Š
OOÚ[™İËœ™[[İ™Q]™[\İ[™\Š	ÚÚ]X\œ™\Ù[˜ÙK]X‰ËÛ•XŠNßK×JNÂˆÛÛœİÙ^O[™]È]J
KÒTÓÔİš[™Ê
KœÛXÙJL
NÂˆÛÛœİÙœ›ÛKÙ]œ›ÛWO]\ÙTİ]JÙ^JNÈÛÛœİİËÙ]×O]\ÙTİ]JÙ^JNÂˆÛÛœİÜ›İÜËÙ]›İÜ×O]\ÙTİ]J×JNÈÛÛœİİš[ÛÙ]š[ÛO]\ÙTİ]J×JNÈÛÛœİÛØY[™ËÙ]ØY[™×O]\ÙTİ]J˜[ÙJNÂˆÛÛœİÜXÚËÙ]XÚ×O]\ÙTİ]J[
NÈÛÛœİİX‹Ù]X—O]\ÙTİ]JœÙ[ŠNÂˆÛÛœİÜ\œÛÛ‹Ù]\œÛÛ—O]\ÙTİ]JˆŠNÈÛÛœİÜ\œÛÛ’YÙ]\œÛÛ’YO]\ÙTİ]JˆŠNÂˆÛÛœİÜ\œÛÛ“Ü[‹Ù]\œÛÛ“Ü[—O]\ÙTİ]J˜[ÙJNÈÛÛœİÜ\œÛÛXİ]™KÙ]\œÛÛXİ]™WO]\ÙTİ]JLJNÂˆÛÛœİÜ\œÛÛ›™[Ù]\œÛÛ›™[O]\ÙTİ]J×JNÈÛÛœİÜ\œÛÛ›™[ØY[™ËÙ]\œÛÛ›™[ØY[™×O]\ÙTİ]JYJNÂˆÛÛœİİ[YQœ›ÛKÙ][YQœ›ÛWO]\ÙTİ]JˆŠNÈÛÛœİİ[YUËÙ][YU×O]\ÙTİ]JˆŠNÂˆÛÛœİÜYÙTÚ^™KÙ]YÙTÚ^™WO]\ÙTİ]JJNÈÛÛœİÜYÙKÙ]YÙWO]\ÙTİ]JJNÂˆÛÛœİ›Ü›O\ÏO”İš[™ÊßˆŠKœ™\XÙJÖöìvîWKÙËÏO”İš[™Ê¶ì6ìvì¶ìöí6íví¶íöî6îH‹š[™^ÙŠÊJJKœ™\XÙJÖöhvjWKÙËÏO”İš[™Ê¶h6hvh¶höi6ivi¶iöj6jH‹š[™^ÙŠÊJJKœ™\XÙJ×ÊËÙËˆŠKš[J
NÂˆÛÛœİ›Ü›X[^™T\œÛÛ\ÏO››Ü›JÊK››Ü›X[^™J“‘’ĞÈŠKœ™\XÙJÖöb¶bWKÙË¶ãŠKœ™\XÙJö`ËÙË¶ªHŠKœ™\XÙJÖ×LŒ×LŒWLŒ—KÙËˆŠKÓİÙ\Ø\ÙJ
NÂˆ\ÙQY™™Xİ


OOÛ]Xİ]™O]YNÙ‹\Ù\œÓ]JYJK[Š\İOÚYŠXİ]™J\Ù]\œÛÛ›™[
\œ˜^Kš\Ğ\œ˜^J\İ
OÛ\İ–×JNßJK˜Ø]Ú


OOÚYŠXİ]™J\Ù]\œÛÛ›™[
×JNßJK™š[˜[J

OOÚYŠXİ]™J\Ù]\œÛÛ›™[ØY[™Ê˜[ÙJNßJNÜ™]\›Š
OOØXİ]™OY˜[ÙNßNßK×JNÂˆÛÛœİX]Ú[™Ô\œÛÛ›™[]\ÙSY[[Ê

OOÂˆÛÛœİ]Y\O[›Ü›X[^™T\œÛÛŠ\œÛÛŠNÂˆ™]\›ˆ\œÛÛ›™[™š[\ŠOOˆ\]Y\_›Ü›X[^™T\œÛÛŠ	İK™š\œİÛ˜[Y_ˆŸH	İK›\İÛ˜[Y_ˆŸX
Kš[˜ÛY\Ê]Y\J_›Ü›X[^™T\œÛÛŠKœÛÙ_ˆŠKš[˜ÛY\Ê]Y\JJBˆœÛÜ

KŠOO›™]È[ÛÛ]ÜŠ™˜H‹ÜÙ[œÚ]]š]Nˆ˜˜\ÙHŸJK˜ÛÛ\\™J	ØK›\İÛ˜[Y_ˆŸH	ØK™š\œİÛ˜[Y_ˆŸX	Ø‹›\İÛ˜[Y_ˆŸH	Ø‹™š\œİÛ˜[Y_ˆŸX
JNÂˆKÜ\œÛÛ›™[\œÛÛ—JNÂˆÛÛœİÚÛÜÙT\œÛÛ]OOÜÙ]\œÛÛ’Y
İš[™ÊKšY
JNÜÙ]\œÛÛŠ	İK™š\œİÛ˜[Y_ˆŸH	İK›\İÛ˜[Y_ˆŸXš[J
JNÜÙ]\œÛÛ“Ü[Š˜[ÙJNÜÙ]\œÛÛXİ]™JLJNßNÂˆÛÛœİX]Ú\Ó˜[YO\Oœ\œÛÛ’YÔİš[™Ê‹\Ù\—ÚY
OOO\\œÛÛ’Yˆ\\œÛÛ‹š[J
_›Ü›X[^™T\œÛÛŠ‹›˜[YJKš[˜ÛY\Ê›Ü›X[^™T\œÛÛŠ\œÛÛŠJNÂˆÛÛœİİ\“Ù\OØÛÛœİ[›Ü›J‹˜Ø\\™YÙ˜_‹˜Ø\\™YØ]ˆŠNØÛÛœİO]‹›X]Ú
ÊÎ—ŸÊJÌKŸJNŠÌŸJJÎ—ÌŸJOËÊNÜ™]\›ˆOÛVÌWKœYİ\
‹ŒŠJÈˆŠÛVÌ—NˆˆßNÂˆÛÛœİ[’İ\œÏZOŠ][YQœ›Û_][YQœ›ÛJI‰Š][YUß][YUÊNÂˆÛÛœİš\ÚX›T›İÜÏ\›İÜË™š[\ŠO›X]Ú\Ó˜[YJŠI‰Š
][YQœ›ÛI‰ˆ][YUÊ_HZİ\“ÙŠŠI‰š[’İ\œÊİ\“ÙŠŠJJJNÂˆÛÛœİš\ÚX›Uš[Û]š[Û™š[\ŠO›X]Ú\Ó˜[YJŠI‰Š
][YQœ›ÛI‰ˆ][YUÊ_[’İ\œÊ›Ü›J‹œÛİˆŠK›X]Ú
×ÌKŸN—ÌŸKÊOË–ÌOËœYİ\
KŒŠ_ˆŠJJNÂˆÛÛœİİ\œ™[™\İ[Ï]XOOHœÙ[İš\ÚX›T›İÜÎš\ÚX›Uš[ÛÂˆÛÛœİİ[YÙ\ÏSX]›X^
KX]˜ÙZ[
İ\œ™[™\İ[Ë›[™İÜYÙTÚ^™JJNÂˆÛÛœİİ\œ™[YÙOSX]›Z[ŠYÙKİ[YÙ\ÊNÂˆÛÛœİÚİÛ”™\İ[ÏXİ\œ™[™\İ[ËœÛXÙJ
İ\œ™[YÙKLJJœYÙTÚ^™Kİ\œ™[YÙJœYÙTÚ^™JNÂˆ\ÙQY™™Xİ


OOœÙ]YÙJJKÙœ›ÛKË\œÛÛ‹\œÛÛ’Y[YQœ›ÛK[YUËX‹YÙTÚ^™WJNÂ‚ˆÛÛœİØYJ
OOÈÙ]ØY[™ÊYJNÈ›ÛZ\ÙK˜[
Ù‹œ™\Ù[˜ÙPÚXÚÜÊœ›ÛKËˆŠK‹œ™\Ù[˜ÙUš[Û][ÛœÊœ›ÛKÊWJBˆ[Š
Ü‹—JOOÜÙ]›İÜÊŸ×JNÜÙ]š[Û
Ÿ×JNßJK˜Ø]Ú


OOßJK™š[˜[J

OOœÙ]ØY[™Ê˜[ÙJJNÈNÂˆ\ÙQY™™Xİ


OOÛØY

NßK×JNÂˆÛÛœİÙÙ[ËÙ]Ù[×O]\ÙTİ]J[
NÈÛÛœİÙ[Ù][O]\ÙTİ]J[
NÂˆÛÛœİÚ[XYÙQ\œ›Ü‹Ù][XYÙQ\œ›Ü—O]\ÙTİ]JßJNÂˆÛÛœİÜ™[™]Ú[™Ò[XYÙ\ËÙ]™[™]Ú[™Ò[XYÙ\×O]\ÙTİ]J˜[ÙJNÂˆÛÛœİ[XYÙT™[™]Ø[™Y]\ÙT™YŠ˜[ÙJNÂˆ\ÙQY™™Xİ


OOÂˆYŠ\XÚÉ‰ˆY[
\™]\›ÂˆÛÛœİÛ’Ù^OYOOÚYŠKšÙ^OOOIÑ\ØØ\IÊ^ÚYŠ[
\Ù][
[
NÙ[ÙHÙ]XÚÊ[
Nß_NÂˆØİ[Y[˜Y]™[\İ[™\Š	ÚÙ^YİÛ‰ËÛ’Ù^JNÂˆ™]\›Š
OO™Øİ[Y[œ™[[İ™Q]™[\İ[™\Š	ÚÙ^YİÛ‰ËÛ’Ù^JNÂˆKÜXÚË[JNÂˆÛÛœİ™XÛÜ™Y]\OœË˜Ø\\™YÙ˜_
Ë˜Ø\\™YØ]ÙšŠ‹˜Ø\\™YØ]
Nˆ¸ %ŠNÂˆÛÛœİ™\Ù[˜ÙTÛİ\OÂˆÛÛœİ˜[YO[›Ü›JËœÛİˆŠNÂˆ™]\›ˆ]˜[Y_×ŒÌKŸNŒ
ÎŒ
OÉË\İ
˜[YJOÈ¶*6)ö,¶aÈ6*ö*6*ˆ6a¶-6+öaÈ˜[YNÂˆNÂˆÛÛœİ™Yœ™\Ú[XYÙ\ÏX\Ş[˜Ê
OOÂˆYŠ\XÚÏËšY[XYÙT™[™]Ø[™Y‹˜İ\œ™[
\™]\›Âˆ[XYÙT™[™]Ø[™Y‹˜İ\œ™[]YNÜÙ]™[™]Ú[™Ò[XYÙ\ÊYJNÂˆ^ØÛÛœİ\]YX]ØZ]‹œ™\Ù[˜ÙPÚXÚÊXÚËšY
NÜÙ]XÚÊ\]Y
NÜÙ][
[
NÜÙ][XYÙQ\œ›ÜŠßJNßBˆØ]Ú
J^ÜÙ][XYÙQ\œ›ÜŠÜÙ[šYNˆ¶+ö,vã6)ö`v*ˆ6*¶-vb6ã6,H6avavªvaˆ6a¶-6+ö&È6a¶-6,ö*ˆ6ã6)È6+ö,ö*¶,v,öã6+¶b6+È6,v)È6*6,v,v,öã6ªva¶ã6+Ëˆ‹™ZXÛ\×ÜİÎˆ¶+ö,vã6)ö`v*ˆ6*¶-vb6ã6,H6avavªvaˆ6a¶-6+ö&È6a¶-6,ö*ˆ6ã6)È6+ö,ö*¶,v,öã6+¶b6+È6,v)È6*6,v,v,öã6ªva¶ã6+ËˆŸJNßBˆš[˜[^ÜÙ]™[™]Ú[™Ò[XYÙ\Ê˜[ÙJNÚ[XYÙT™[™]Ø[™Y‹˜İ\œ™[Y˜[ÙNßBˆNÂˆÛÛœİÜ[’[YÏX\Ş[˜ÊY
OOÈ^ÈÛÛœİX]ØZ]‹œ™\Ù[˜ÙPÚXÚÊY
NÈÙ]XÚÊ
NÈÙ]Ù[Ê[
NÜÙ][
[
NÜÙ][XYÙQ\œ›ÜŠßJNÂˆYŠ›]	‰™›™Ê^ÈÑU
ÙÙ[ËÜ™]™\œÙOÛ]IÙ›]I›™ÏIÙ›™ßX
K[ŠÏOœÙ]Ù[ÊÊJK˜Ø]Ú


OOœÙ]Ù[Ê[
JNÈBˆXØ]Ú
J^È[\
K›Y\ÜØYÙ_¶+¶-ö)ÈŠNÈHNÂˆÛÛœİ[YÏJ\›˜[YJOOÈÛÛœİOYØİ[Y[˜Ü™X]Q[[Y[
˜HŠNÈKš™Y]\›ÈK™İÛ›ØY[˜[Y_œ™\Ù[˜ÙKšœÈÈK\™Ù]H—Ø›[šÈÈK˜ÛXÚÊ
NÈNÂˆÛÛœİ^Ü^Ù[J
OOİ^ÂˆYŠ\[ÙˆÖOOH[™Yš[™YŠ]›İÈ™]È\œ›ÜŠ¶ªv*¶)ö*6+¶)öa¶aÈ6)öªv,öa6*6)ö,v«ö,6)ö,vã6a¶-6+öaÈ6)ö,ö*ˆŠNÂˆÛÛœİ[šY\Ï]š\ÚX›T›İÜË›X\

‹JOOŠÂˆ¶,v+öã6`HšJÌK¶a¶)öaH6b6a¶)öaH6+¶)öa¶b6)ö+ö«öãœ‹›˜[Y_ˆ‹¶,öav*ˆœ‹œ›Û_ˆ‹ˆ¶*6)ö,¶aÈœ‹œÛİˆ‹¶,¶av)öaˆ6*ö*6*ˆ
6*¶aö,v)öaŠHœ‹˜Ø\\™YÙ˜_šŠ‹˜Ø\\™YØ]
Kˆ¶avb6`¶.vã6*ˆ6+ö,H6a¶`¶-6aÈœ‹›]	‰œ‹›™ÏÈ¶a¶av)öã6-6+ö,HÛÛÙÛHX\Èˆ¸ %‹ˆ¶-6a¶)ö,öaÈ6*ö*6*ˆœ‹šYˆJJNÂˆÛÛœİXY[™ÏVÈ¶,v+öã6`H‹¶a¶)öaH6b6a¶)öaH6+¶)öa¶b6)ö+ö«öã‹¶,öav*ˆ‹¶*6)ö,¶aÈ‹¶,¶av)öaˆ6*ö*6*ˆ
6*¶aö,v)öaŠH‹¶avb6`¶.vã6*ˆ6+ö,H6a¶`¶-6aÈ‹¶-6a¶)ö,öaÈ6*ö*6*ˆ—NÂˆÛÛœİÜÏVÖ][Ë˜[ØWİ×ÜÚY]
ÂˆÈ¶,ö)öav)öa¶aÈ6+¶-öã6)ö,H6«ö,¶)ö,v-6-v+v*¸ #6,öa¶+6ã6+v-¶b6,H—KˆÈ¶*6)ö,¶aÈ6«ö,¶)ö,v-ˆŠÙœ›ÛJÈˆ6*¶)ÈŠİ×KˆÈ¶*¶.v+ö)ö+È6a¶*¶)öã6+ˆŠİš\ÚX›T›İÜË›[™İÓØØ[Tİš[™Ê™˜KRTˆŠWKˆ×KXY[™ÂˆJNÂˆÖ][ËœÚY]ØYÚœÛÛŠÜË[šY\ËÛÜšYÚ[ˆMˆ‹ÚÚ\XY\YKXY\šXY[™ßJNÂˆÜÖÈˆ[Y\™Ù\È—OVŞÜÎÜŒÎŒKNÜŒÎŸ_KÜÎÜŒKÎŒKNÜŒKÎŸ_KÜÎÜŒ‹ÎŒKNÜŒ‹ÎŸ_WNÂˆÜÖÈˆXÛÛÈ—OVŞİØÚ_KİØÚŒÍKİØÚŒKİØÚŒŒKİØÚŒÌŸKİØÚŒ_KİØÚŒNWNÂˆÜÖÈˆ\›İÜÈ—OVŞÚŒÍ_KÚŒßKÚŒ_KÚŒLŸKÚŒÌ_WNÂˆÜÖÈˆX]]Ùš[\ˆ—O^Ü™YˆMN‘ÈŠÓX]›X^
K[šY\Ë›[™İ
ÍJ_NÂˆÜÖÈˆ]šY]ÜÈ—OVŞÜšYÚÓYY_WNÂˆÛÛœİİ[\Ï^Âˆ]NÙ›ÛÛ˜[YNˆ•˜^š\›X]ˆ‹ŞŒN›ÛYKÛÛÜÜ™Øˆ‘‘‘‘‘‘ˆŸ_Kš[Ù™ĞÛÛÜÜ™ØˆŒĞNHŸ_K[YÛ›Y[ÚÜš^›Û[ˆ˜Ù[\ˆ‹™\XØ[ˆ˜Ù[\ˆŸ_KˆİXÙ›ÛÛ˜[YNˆ•˜^š\›X]ˆ‹ŞŒL‹›ÛYKÛÛÜÜ™ØˆŒÍNÑHŸ_Kš[Ù™ĞÛÛÜÜ™Øˆ‘MÑQŸ_K[YÛ›Y[ÚÜš^›Û[ˆœšYÚ‹™\XØ[ˆ˜Ù[\ˆŸ_KˆXY\Ù›ÛÛ˜[YNˆ•˜^š\›X]ˆ‹ŞŒLK›ÛYKÛÛÜÜ™Øˆ‘‘‘‘‘‘ˆŸ_Kš[Ù™ĞÛÛÜÜ™ØˆŒĞNHŸ_K[YÛ›Y[ÚÜš^›Û[ˆ˜Ù[\ˆ‹™\XØ[ˆ˜Ù[\ˆŸ_Kˆ]™[Ù›ÛÛ˜[YNˆ•˜^š\›X]ˆ‹ŞŒL_Kš[Ù™ĞÛÛÜÜ™Øˆ‘‘‘‘‘‘ˆŸ_K[YÛ›Y[ÚÜš^›Û[ˆœšYÚ‹™\XØ[ˆ˜Ù[\ˆŸ_KˆÙÙ›ÛÛ˜[YNˆ•˜^š\›X]ˆ‹ŞŒL_Kš[Ù™ĞÛÛÜÜ™Øˆ‘ŒŒÈŸ_K[YÛ›Y[ÚÜš^›Û[ˆœšYÚ‹™\XØ[ˆ˜Ù[\ˆŸ_BˆNÂˆ›ÜŠ]›İÏLÜ›İÏ[šY\Ë›[™İ
ÍNÜ›İÊÊÊ^Âˆ›ÜŠ]ÛÛLØÛÛÎØÛÛ
ÊÊ^ÂˆÛÛœİY™\ÜÏVÖ][Ë™[˜ÛÙWØÙ[
Üœ›İËÎ˜ÛÛJKÙ[]ÜÖØY™\Ü×NÂˆYŠXÙ[
XÛÛ[YNÂˆÙ[œÏ\›İÏOOLÜİ[\Ë]Nœ›İÏLÜİ[\ËœİXœ›İÏOOMÜİ[\ËšXY\Š›İÉLÜİ[\Ë›Ùœİ[\Ë™]™[ŠNÂˆBˆBˆš\ÚX›T›İÜË™›Ü‘XXÚ

‹JOOÂˆYŠ\‹›]\‹›™Ê\™]\›ÂˆÛÛœİY™\ÜÏH‘ˆŠÊJÍŠNÂˆYŠÜÖØY™\Ü×J]ÜÖØY™\Ü×K›^Õ\™Ù]ˆšÎ‹ËİİİË™ÛÛÙÛK˜ÛÛKÛX\ÏÜOHŠÙ[˜ÛÙUT’PÛÛ\Û™[
‹›]
È‹ŠÜ‹›™ÊKÛÛ\ˆ¶a¶av)öã6-6avb6`¶.vã6*ˆ6-v+v*¸ #6,öa¶+6ã6+ö,H6a¶`¶-6aÈŸNÂˆJNÂˆÛÛœİØVÖ][Ë˜›ÛÚ×Û™]Ê
NÖÖ][Ë˜›ÛÚ×Ø\[™ÜÚY]
Ø‹ÜË¶-v+v*¸ #6,öa¶+6ã6+v-¶b6,HŠNİØ‹•ÛÜšØ›ÛÚÏ^ÕšY]ÜÎ–ŞÔ•Y_W_NÂˆÖÜš]Qš[JØ‹¶+¶-öã6)ö,Wö-v+v*¸ #6,öa¶+6ãÈŠÙœ›ÛJÈ—ÈŠİÊÈ‹ŞŠNÂˆXØ]Ú
J^Ø[\
¶+¶-ö)È6+ö,H6)öã6+6)ö+È6`v)öã6a6)öªv,öaˆŠÊK›Y\ÜØYÙ_JJNß_NÂˆ™]\›Š]ˆÛ\ÜÓ˜[YOHœ[™[YZ[‹]ÛÜšÜÜXÙK\YÙH™\Ù[˜ÙK]ÛÜšÜÜXÙHİ[OØˆœ™\Ù[˜ÙK]ÛÜšÜÜXÙHœ™\Ù[˜ÙKYš[\œŞØ˜XÚÙÜ›İ[™˜\ŠKXØ\™Ù™™ŠNØ›Ü™\Œ\ÛÛY˜\ŠK[[™JNØ›Ü™\‹\˜Y]\ÎŒNÜY[™ÎŒNØ›Ş\ÚYİÎŒ™Ø˜JLËÍKŒŠNÛX\™Ú[ŒMBˆœ™\Ù[˜ÙK]ÛÜšÜÜXÙHœ™\Ù[˜ÙKYš[\‹YÜšYÙ\Ü^N™ÜšYÙÜšY][\]KXÛÛ[[œÎœ™\X]
‹Z[›X^
MM\YœŠJHZ[›X^
LK™œŠH™\X]
‹Z[›X^
LÍ\YœŠJNÙØ\ŒLœØ[YÛ‹Z][\Îœİ\Bˆœ™\Ù[˜ÙK]ÛÜšÜÜXÙHœ™\Ù[˜ÙKYšY[Ù\Ü^N™›^Ù›^Y\™Xİ[Û˜ÛÛ[[ÙØ\ÜÛZ[‹]ÚYŒÜÜÚ][Ûœ™[]]™_Bˆœ™\Ù[˜ÙK]ÛÜšÜÜXÙHœ™\Ù[˜ÙKYšY[›X™[Ù›Û]ÙZYÚÍLÙ›Û\Ú^™NŒLœØÛÛÜ˜\ŠK[]]Y
_Bˆœ™\Ù[˜ÙK]ÛÜšÜÜXÙHœ™\Ù[˜ÙKYšY[š[œ]İÚYŒL	NÛZ[‹ZZYÚÜBˆœ™\Ù[˜ÙK]ÛÜšÜÜXÙHœ™\Ù[˜ÙKYšY[™]››İ
Ü›ÛWJ^ÛX^]ÚYŒL	_Bˆœ™\Ù[˜ÙK]ÛÜšÜÜXÙHœ™\Ù[˜ÙKXXİ[ÛœŞÙ\Ü^N™›^ÙØ\\Ù›^]Ü˜\Ü˜\ÛX\™Ú[‹]ÜŒMØ[YÛ‹Z][\Î˜Ù[\ŸBˆœ™\Ù[˜ÙK]ÛÜšÜÜXÙHœ™\Ù[˜ÙKXXİ[ÛœÈ˜ÛZ[‹ZZYÚœØ›Ü™\‹\˜Y]\ÎŒL\Bˆœ™\Ù[˜ÙK]ÛÜšÜÜXÙHœ™\Ù[˜ÙK\™\İ[ŞÛİ™\™›İË^˜]]ÎØ›Ü™\Œ\ÛÛY˜\ŠK[[™JNØ›Ü™\‹\˜Y]\ÎŒM\ÛX\™Ú[‹]ÜŒMBˆœ™\Ù[˜ÙK]ÛÜšÜÜXÙHœ™\Ù[˜ÙK\™\İ[ÈX›^İÚYŒL	NÛZ[‹]ÚYÛX\™Ú[ŒBˆœ™\Ù[˜ÙK]ÛÜšÜÜXÙHœ™\Ù[˜ÙK\™\İ[ÈØ˜XÚÙÜ›İ[™˜\ŠKXœ˜[™\ÛÙÙNYYŠNİÚ]K\ÜXÙN››İÜ˜\Bˆœ™\Ù[˜ÙK]ÛÜšÜÜXÙHœ™\Ù[˜ÙK\™\İ[Èİ™\XØ[X[YÛ›ZY_Bˆœ™\Ù[˜ÙK\İËYœ˜[Y^İÚYŒL	NØ\ÜXİ\˜][ÎÌÎØ˜XÚÙÜ›İ[™ˆÌMŒLØ›Ü™\‹\˜Y]\ÎŒLœÛİ™\™›İÎšY[Ù\Ü^N™›^Ø[YÛ‹Z][\Î˜Ù[\Ú\İYKXÛÛ[˜Ù[\ŸBˆœ™\Ù[˜ÙK\İËYœ˜[YH[YŞİÚYŒL	NÚZYÚŒL	NÛØš™XİYš]˜ÛÛZ[Øİ\œÛÜ›ÛÛKZ[ŸBˆœ™\Ù[˜ÙK]ÛÜšÜÜXÙHœ™\Ù[˜ÙK\YÚ[˜][ÛÙ\Ü^N™›^Ú\İYKXÛÛ[œÜXÙKX™]ÙY[Ø[YÛ‹Z][\Î˜Ù[\ÙØ\ŒLÙ›^]Ü˜\Ü˜\ÜY[™ÎŒLœBˆœ™\Ù[˜ÙK]ÛÜšÜÜXÙHœ™\Ù[˜ÙK\YÚ[˜][ÛˆÙ[XİİÚY˜]]ÎÛZ[‹]ÚY\ÛZ[‹ZZYÚBˆœ™\Ù[˜ÙK]ÛÜšÜÜXÙHœ™\Ù[˜ÙK\YÚ[˜][Ûˆ˜ÛZ[‹ZZYÚBˆœ™\Ù[˜ÙK]ÛÜšÜÜXÙHœ™\Ù[˜ÙK\™\İ[È›ÙHšİ™\Ø˜XÚÙÜ›İ[™˜\ŠKXœ˜[™\ÛÙÙŒY
_BˆYYXJX^]ÚYŒLL
^Ëœ™\Ù[˜ÙK]ÛÜšÜÜXÙHœ™\Ù[˜ÙKYš[\‹YÜšYÙÜšY][\]KXÛÛ[[œÎœ™\X]
‹Z[›X^
YœŠJ_Kœ™\Ù[˜ÙK]ÛÜšÜÜXÙHœ™\Ù[˜ÙK\\œÛÛ‹YšY[ÙÜšYXÛÛ[[œÜ[ˆŸ_BˆYYXJX^]ÚYM
^Ëœ™\Ù[˜ÙK]ÛÜšÜÜXÙHœ™\Ù[˜ÙKYš[\œŞÜY[™ÎŒLœKœ™\Ù[˜ÙK]ÛÜšÜÜXÙHœ™\Ù[˜ÙKYš[\‹YÜšYÙÜšY][\]KXÛÛ[[œÎœ™\X]
‹Z[›X^
YœŠJNÙØ\ŒLKœ™\Ù[˜ÙK]ÛÜšÜÜXÙHœ™\Ù[˜ÙK\\œÛÛ‹YšY[ÙÜšYXÛÛ[[œÜ[ˆŸKœ™\Ù[˜ÙK]ÛÜšÜÜXÙHœ™\Ù[˜ÙKXXİ[ÛœÈ˜Ù›^ŒHH]]ß_BˆOÜİ[O]ˆYHšÚ]X\‹\™\Ù[˜ÙKY^[œÚ[Ûˆ‹Ï]ˆY[^Ú[[YYX]SÜ[ŸO‚ˆ]ˆİ[O^ŞÙ\Ü^Nˆ™›^‹\İYPÛÛ[ˆœÜXÙKX™]ÙY[ˆ‹[YÛ’][\Îˆ˜Ù[\ˆ‹›^Ü˜\ˆÜ˜\‹Ø\ŒL‹X\™Ú[›İÛNŸ_O]Èİ[O^ŞÛX\™Ú[Œ_O¶-v+v*¸ #6,öa¶+6ã6+v-¶b6,H6a¶ã6,vb6aö)ÏÚÏÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÛX\™Ú[ˆœ‹›ÛÚ^™NŒLŸ_O¶av-6)öaö+öaÈ6*¶-v)öb6ã6,v#6,¶av)öaˆ6*ö*6*ˆ6b6,öb6)ö*6`ˆ6-v+v*¸ #6,öa¶+6ã6o¶,v,öa¶aÜÙ]Ü[ˆÛ\ÜÓ˜[YOH˜˜YÙHˆİ[O^ŞØ˜XÚÙÜ›İ[™ˆ˜\ŠKXœ˜[™\ÛÙÙNYYŠH‹ÛÛÜˆ˜\ŠKXœ˜[™ÌØNJHŸ_O¶a¶*¶)öã6+ˆÙ˜Jš\ÚX›T›İÜË›[™İ
_OÜÜ[Ù]‚ˆ]ˆÛ\ÜÓ˜[YOHœ™\Ù[˜ÙKYš[\œÈ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÚ\İYPÛÛ[ˆœÜXÙKX™]ÙY[ˆ‹[YÛ’][\Îˆ˜Ù[\ˆ‹X\™Ú[›İÛNŒL‹›^Ü˜\ˆÜ˜\‹Ø\_O¶`vã6a6*¶,H6b6+6,ö*¶+6b6ã6o¶ã6-6,v`v*¶aÏØÛX[Û\ÜÓ˜[YOH›]]Y¶*6,v)öã6av+v+öb6+öªv,v+öaˆ6a¶*¶)öã6+6#6a¶)öav#6*¶)ö,vã6+ˆ6ã6)È6,ö)ö.v*ˆ6,v)È6av-6+¶-H6ªva¶ã6+ËÜÛX[Ù]]ˆÛ\ÜÓ˜[YOHœ™\Ù[˜ÙKYš[\‹YÜšY‚ˆ]ˆÛ\ÜÓ˜[YOHœ™\Ù[˜ÙKYšY[X™[Û\ÜÓ˜[YOH›X™[¶)ö,ˆ6*¶)ö,vã6+ÛX™[‘]HÜ[˜[YO^Ùœ›Û_HÛÚ[™ÙO^ÜÙ]œ›Û_KÏÙ]‚ˆ]ˆÛ\ÜÓ˜[YOHœ™\Ù[˜ÙKYšY[X™[Û\ÜÓ˜[YOH›X™[¶*¶)È6*¶)ö,vã6+ÛX™[‘]HÜ[˜[YO^İßHÛÚ[™ÙO^ÜÙ]ßKÏÙ]‚ˆ]ˆÛ\ÜÓ˜[YOHœ™\Ù[˜ÙKYšY[™\Ù[˜ÙK\\œÛÛ‹YšY[‚ˆX™[Û\ÜÓ˜[YOH›X™[ˆ[›ÜHœ™\Ù[˜ÙK\\œÛÛ‹\ÙX\˜Ú¶)öa¶*¶+¶)ö*6o¶,v,öa¶aÛX™[‚ˆ[œ]YHœ™\Ù[˜ÙK\\œÛÛ‹\ÙX\˜ÚˆÛ\ÜÓ˜[YOHš[œ]ˆ›ÛOH˜ÛÛX›Ø›Şˆ\šXKX]]ØÛÛ\]OH›\İˆ\šXKY^[™Y^Ü\œÛÛ“Ü[ŸH\šXKXÛÛ›ÛÏHœ™\Ù[˜ÙK\\œÛÛ‹[Ü[ÛœÈˆ\šXKXXİ]™Y\ØÙ[™[^Ü\œÛÛ“Ü[‰‰›X]Ú[™Ô\œÛÛ›™[Ü\œÛÛXİ]™WOØ™\Ù[˜ÙK\\œÛÛ‹IÛX]Ú[™Ô\œÛÛ›™[Ü\œÛÛXİ]™WKšYX[™Yš[™YH]]ĞÛÛ\]OH›Ù™ˆˆXÙZÛ\H¶a¶)öav#6a¶)öaH6+¶)öa¶b6)ö+ö«öã6ã6)È6ªv+È6o¶,v,öa¶a6ãˆ˜[YO^Ü\œÛÛŸHÛ‘›Øİ\Ï^Ê
OOÜÙ]\œÛÛ“Ü[ŠYJNÜÙ]\œÛÛXİ]™JLJNß_HÛ›\^ÙOOÚYŠYK˜İ\œ™[\™Ù]œ\™[[[Y[˜ÛÛZ[œÊKœ™[]Y\™Ù]
J\Ù]\œÛÛ“Ü[Š˜[ÙJNß_HÛÚ[™ÙO^ÙOOÜÙ]\œÛÛŠK\™Ù]˜[YJNÜÙ]\œÛÛ’Y
ˆŠNÜÙ]\œÛÛXİ]™JLJNÜÙ]\œÛÛ“Ü[ŠYJNß_HÛ’Ù^QİÛ^ÙOOÚYŠKšÙ^OOOH‘\ØØ\HŠ^ÜÙ]\œÛÛ“Ü[Š˜[ÙJNÜ™]\›ßZYŠKšÙ^OOOH\œ›İÑİÛˆŠ^ÙKœ™]™[Y˜][

NÜÙ]\œÛÛ“Ü[ŠYJNÜÙ]\œÛÛXİ]™JOO“X]›Z[ŠX]Ú[™Ô\œÛÛ›™[›[™İLKJÌJJNßZYŠKšÙ^OOOH\œ›İÕ\Š^ÙKœ™]™[Y˜][

NÜÙ]\œÛÛXİ]™JOO“X]›X^
KLJJNßZYŠKšÙ^OOOH‘[\ˆ‰‰œ\œÛÛ“Ü[‰‰›X]Ú[™Ô\œÛÛ›™[›[™İ
^ÙKœ™]™[Y˜][

NØÚÛÜÙT\œÛÛŠX]Ú[™Ô\œÛÛ›™[ÓX]›X^
\œÛÛXİ]™JWJNß__KÏ‚ˆÜ\œÛÛ“Ü[‰‰]ˆYHœ™\Ù[˜ÙK\\œÛÛ‹[Ü[ÛœÈˆ›ÛOH›\İ›Şˆ\šXK[X™[H¶`vaö,v,ö*ˆ6o¶,v,öa¶aˆİ[O^ŞÜÜÚ][Ûˆ˜XœÛÛ]H‹ÜˆŒL	H‹[œÙ][›[™NŒ’[™^ŒLLLX^ZYÚŒLİ™\™›İÖNˆ˜]]È‹˜XÚÙÜ›İ[™ˆ˜\ŠKXØ\™Ù™™ŠH‹›Ü™\ˆŒ\ÛÛY˜\ŠK[[™JH‹›Ü™\”˜Y]\ÎŒL›ŞÚYİÎˆŒL™Ø˜JŒMŠH‹Y[™Î_O‚ˆÜ\œÛÛ›™[ØY[™ÏÏ]ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÜY[™ÎŒL_O¶+ö,H6+v)öa6+ö,vã6)ö`v*ˆ6`vaö,v,ö*ˆ6o¶,v,öa¶a8 )Ù]›X]Ú[™Ô\œÛÛ›™[›[™İÛX]Ú[™Ô\œÛÛ›™[›X\

KJOO]ÛˆÙ^O^İKšYHY^Ø™\Ù[˜ÙK\\œÛÛ‹IİKšYXH›ÛOH›Ü[Ûˆˆ\šXK\Ù[XİY^ÚOOO\\œÛÛXİ]™_H\OH˜]ÛˆˆÛ”Ú[\‘İÛ^ÙOO™Kœ™]™[Y˜][

_HÛ“[İ\ÙQ[\^Ê
OOœÙ]\œÛÛXİ]™JJ_HÛÛXÚÏ^Ê
OO˜ÚÛÜÙT\œÛÛŠJ_Hİ[O^ŞÙ\Ü^Nˆ™›^‹\İYPÛÛ[ˆœÜXÙKX™]ÙY[ˆ‹ÚYˆŒL	H‹Ø\ŒL^[YÛˆœšYÚ‹Y[™Îˆ\L‹›Ü™\Œ›Ü™\”˜Y]\ÎË˜XÚÙÜ›İ[™šOOO\\œÛÛXİ]™OÈ˜\ŠK\ÛÙÙYY™ŒÊHˆ˜[œÜ\™[‹ÛÛÜˆš[š\š]‹İ\œÛÜˆœÚ[\ˆŸ_OÜ[İK™š\œİÛ˜[Y_HİK›\İÛ˜[Y_OÜÜ[ÛX[Û\ÜÓ˜[YOH›]]YİKœÛÙOØ6ªv+È	İKœÛÙ_X˜6-6a¶)ö,öaÈ	İKšYXOÜÛX[Ø]ÛŠN]ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÜY[™ÎŒL_O¶o¶,v,öa¶a6ã6ã6)ö`v*ˆ6a¶-6+ËÙ]ŸBˆÙ]ŸBˆÛX[Û\ÜÓ˜[YOH›]]YÜ\œÛÛ›™[ØY[™ÏÈ¶+ö,H6+v)öa6*6)ö,v«ö,6)ö,vã8 )ˆ˜	ÛX]Ú[™Ô\œÛÛ›™[›[™İÓØØ[Tİš[™Ê™˜KRTˆŠ_H6a¶`v,H6)ö,ˆ	Ü\œÛÛ›™[›[™İÓØØ[Tİš[™Ê™˜KRTˆŠ_H6o¶,v,öa¶aOÜÛX[‚ˆÙ]‚ˆX™[Û\ÜÓ˜[YOHœ™\Ù[˜ÙKYšY[Ü[ˆÛ\ÜÓ˜[YOH›X™[¶)ö,ˆ6,ö)ö.v*ÜÜ[[œ]Û\ÜÓ˜[YOHš[œ]ˆ\OH[YHˆ˜[YO^İ[YQœ›Û_HÛÚ[™ÙO^ÙOOœÙ][YQœ›ÛJK\™Ù]˜[YJ_KÏÛX™[‚ˆX™[Û\ÜÓ˜[YOHœ™\Ù[˜ÙKYšY[Ü[ˆÛ\ÜÓ˜[YOH›X™[¶*¶)È6,ö)ö.v*ÜÜ[[œ]Û\ÜÓ˜[YOHš[œ]ˆ\OH[YHˆ˜[YO^İ[YUßHÛÚ[™ÙO^ÙOOœÙ][YUÊK\™Ù]˜[YJ_KÏÛX™[‚ˆÙ]]ˆÛ\ÜÓ˜[YOHœ™\Ù[˜ÙKXXİ[ÛœÈ‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆ\ØX›Y^ÛØY[™ßHÛÛXÚÏ^ÛØYOÛØY[™ÏÈ¶+ö,H6+v)öa6+ö,vã6)ö`v*¸ )ˆˆ¶)ö.vav)öa6*6)ö,¶aÈ6*¶)ö,vã6+¶ãŸOØ]Û‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ê
OOÜÙ]\œÛÛŠˆŠNÜÙ]\œÛÛ’Y
ˆŠNÜÙ]\œÛÛ“Ü[Š˜[ÙJNÜÙ][YQœ›ÛJˆŠNÜÙ][YUÊˆŠNß_O¶o¶)öªx #6ªv,v+öaˆ6+6,ö*¶+6b6b6,ö)ö.v*Ø]Û‚ˆİXOOHœÙ[‰‰š\ÚX›T›İÜË›[™İŒ	‰]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ù^Ü^Ù[O¶+ö,vã6)ö`v*ˆ6«ö,¶)ö,v-6)öªv,öaØ]ÛŸBˆÙ]Ù]‚ˆ]ˆÛ\ÜÓ˜[YOHX˜˜\ˆˆİ[O^ŞÛX\™Ú[•ÜŸ_O‚ˆ]ÛˆÛ\ÜÓ˜[YO^ÈX˜ˆŠÊXOOHœÙ[ÈˆÛˆˆˆŠ_HÛÛXÚÏ^Ê
OOœÙ]XŠœÙ[Š_O¶)ö,v,ö)öa8 #6-6+öaÈ
Ù˜Jš\ÚX›T›İÜË›[™İ
_JOØ]Û‚ˆ]ÛˆÛ\ÜÓ˜[YO^ÈX˜ˆŠÊXOOH›Z\ÜÈÈˆÛˆˆˆŠ_HÛÛXÚÏ^Ê
OOœÙ]XŠ›Z\ÜÈŠ_O¶*¶+¶a6`H6.v+öaH6)ö,v,ö)öa
Ù˜Jš\ÚX›Uš[Û›[™İ
_JOØ]Û‚ˆÙ]‚ˆ]ˆÛ\ÜÓ˜[YOHœ™\Ù[˜ÙK\YÚ[˜][Ûˆ‚ˆX™[Û\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\[YÛ’][\Îˆ˜Ù[\ˆŸ_OÜ[ˆÛ\ÜÓ˜[YOH›]]Y¶*¶.v+ö)ö+È6+ö,H6aö,H6-v`v+vaÏÜÜ[Ù[XİÛ\ÜÓ˜[YOHš[œ]ˆ˜[YO^ÜYÙTÚ^™_HÛÚ[™ÙO^ÙOOœÙ]YÙTÚ^™J[X™\ŠK\™Ù]˜[YJJ_OÖÌLKLLK›X\
OÜ[ÛˆÙ^O^ÛŸH˜[YO^ÛŸOÙ˜JŠ_OÛÜ[ÛŠ_OÜÙ[XİÛX™[‚ˆÜ[ˆÛ\ÜÓ˜[YOH›]]Y¶a¶av)öã6-Øİ\œ™[™\İ[Ë›[™İÙ˜J
İ\œ™[YÙKLJJœYÙTÚ^™JÌJNˆ¶ìŸH6*¶)ÈÙ˜JX]›Z[Šİ\œ™[YÙJœYÙTÚ^™Kİ\œ™[™\İ[Ë›[™İ
J_H6)ö,ˆÙ˜Jİ\œ™[™\İ[Ë›[™İ
_H6avb6,v+ÏÜÜ[‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\[YÛ’][\Îˆ˜Ù[\ˆŸ_O]Ûˆ\OH˜]ÛˆˆÛ\ÜÓ˜[YOH˜ˆÈˆ\ØX›Y^Øİ\œ™[YÙOL_HÛÛXÚÏ^Ê
OOœÙ]YÙJO“X]›X^
KLJJ_O¶`¶*6a6ãØ]ÛÜ[Ù˜Jİ\œ™[YÙJ_HÈÙ˜Jİ[YÙ\Ê_OÜÜ[]Ûˆ\OH˜]ÛˆˆÛ\ÜÓ˜[YOH˜ˆÈˆ\ØX›Y^Øİ\œ™[YÙO]İ[YÙ\ßHÛÛXÚÏ^Ê
OOœÙ]YÙJO“X]›Z[Šİ[YÙ\Ë
ÌJJ_O¶*6.v+öãØ]ÛÙ]‚ˆÙ]‚ˆÛØY[™ÏÏÛ\ÜÓ˜[YOH›]]Y¶+ö,H6+v)öa6*6)ö,v«ö,6)ö,vã8 )ÜˆXOOHœÙ[Êˆš\ÚX›T›İÜË›[™İÏ]ˆÛ\ÜÓ˜[YOHœ™\Ù[˜ÙK\™\İ[ÈX›OXY¶a¶ã6,vbİ¶,öav*İ¶*6)ö,¶aÏİ¶avb6`¶.vã6*İ¶,¶av)öaˆ6*ö*6*ˆ
6*¶aö,v)öaŠOİ¶*¶-v)öb6ã6,OİİİXY‚ˆ›ÙOÜÚİÛ”™\İ[Ë›X\
OˆÙ^O^Ü‹šYO‚ˆÜ‹›˜[Y_OØİÜ‹œ›Û_¸ %ŸOİÜ‹œÛİOİ‚ˆÜ‹›]ÏH™Y^ØÎ‹ËÛX\Ë™ÛÛÙÛK˜ÛÛKÏÜOIÜ‹›]K	Ü‹›™ßXH\™Ù]H—Ø›[šÈˆ™[H››ÛÜ[™\ˆ›Ü™Y™\œ™\ˆ¶a¶`¶-6aÏØOˆ¸ %ŸOİ‚ˆÜ™XÛÜ™Y]
Š_Oİ‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ê
OO›Ü[’[YÊ‹šY
_O¶av-6)öaö+öaÈ6.vªv,ø #6aö)ÏØ]Ûİ‚ˆİŠ_Oİ›ÙOİX›OÙ]Û\ÜÓ˜[YOH›]]Yˆİ[O^ŞÜY[™ÎŒŒ‹^[YÛˆ˜Ù[\ˆŸ_O¶)ö,v,ö)öa6ã6av-ö)ö*6`ˆ6)öã6aˆ6`vã6a6*¶,vaö)È6ã6)ö`v*ˆ6a¶-6+ËÜ‚ˆ
NŠˆš\ÚX›Uš[Û›[™İÏ]ˆÛ\ÜÓ˜[YOHœ™\Ù[˜ÙK\™\İ[ÈX›OXY¶a¶ã6,vbİ¶,öav*İ¶*¶)ö,vã6+İ¶*6)ö,¶aÏİ¶a¶b6.H6*¶+¶a6`OİİİXY‚ˆ›ÙOÜÚİÛ”™\İ[Ë›X\

‹JOOˆÙ^O^İ‹šY_Oİ‹›˜[Y_OØİİ‹œ›Û_¸ %ŸOİÙšŠ‹œÛİÙ]J_OİÜ™\Ù[˜ÙTÛİ
Š_OİÜ[ˆÛ\ÜÓ˜[YOH˜˜YÙH‹[›Èİ‹\_OÜÜ[İİŠ_Oİ›ÙOİX›OÙ]‚ˆÛ\ÜÓ˜[YOH›]]Y¶*¶+¶a6`vã6+ö,H6)öã6aˆ6*6)ö,¶aÈ6a¶ã6,ö*‹Ü‚ˆ
_BˆÜXÚÉ‰”™XXİÓK˜Ü™X]TÜ[
]ˆÛ\ÜÓ˜[YOH›[Ù[X™Èˆ›ÛOHœ™\Ù[][Ûˆˆİ[O^ŞŞ’[™^ŒLL_HÛÛXÚÏ^Ê
OOÜÙ]XÚÊ[
NÜÙ][
[
Nß_O]ˆÛ\ÜÓ˜[YOH›[Ù[ˆ›ÛOH™X[ÙÈˆ\šXK[[Ù[HYHˆ\šXK[X™[H¶+6,¶)¶ã6)ö*ˆ6-v+v*¸ #6,öa¶+6ã6+v-¶b6,Hˆİ[O^ŞİÚYˆ›Z[ŠMÊH‹X^ÚYX^ZYÚˆ›Z[ŠLšL
HŸ_HÛÛXÚÏ^ÙOO™KœİÜ›ÜYØ][ÛŠ
_O‚ˆÏÜXÚË›˜[Y_H8 %ÙšŠXÚËœÛİÙ]J_OÚÏ‚ˆ]ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÛX\™Ú[›İÛNŒL_O¶*6)ö,¶aÎˆÜ™\Ù[˜ÙTÛİ
XÚÊ_H0­È6,¶av)öaˆ6*ö*6*ˆÜ™XÛÜ™Y]
XÚÊ_OÙ]‚ˆÙÙ[É‰]ˆİ[O^ŞØ˜XÚÙÜ›İ[™ˆ˜\ŠKXœ˜[™\ÛÙÙYYÙŒÊH‹›Ü™\”˜Y]\ÎŒLY[™ÎˆŒLLœ‹X\™Ú[ˆŒL‹›ÛÚ^™NŒLË[™RZYÚŒŸ_O‚ˆÙÙ[Ë˜Y™\ÜÉ‰]¼'äãH¶(¶+ö,v,ÎØˆÙÙ[Ë˜Y™\ÜßOÙ]ŸBˆÙÙ[Ëœİ™Y]	‰]¼'æèÈ¶+¶ã6)ö*6)öaØˆÙÙ[Ëœİ™Y]OÙ]ŸBˆÙÙ[Ë›™X\™\İÛ[™I‰]¼'æ¥ˆ¶a¶,¶+öã6ªx #6*¶,vã6aˆ6+¶-ÎØˆÙÙ[Ë›™X\™\İÛ[™_^ÙÙ[Ë›™X\™\İÜİ][ÛØ
	ÙÙ[Ë›™X\™\İÜİ][ÛŸJXˆˆŸ^ÙÙ[Ë™\İ[˜ÙWÛHO[[Ø8 %6`v)ö-va6aÎˆ	Ù˜JÙ[Ë™\İ[˜ÙWÛJ_H6av*¶,XˆˆŸOÙ]ŸBˆÙ]ŸBˆ]ˆÛ\ÜÓ˜[YOH™ÜšYˆˆİ[O^ŞÛX\™Ú[•ÜŒL_O‚ˆÖÈœÙ[šYH‹™ZXÛ\×ÜİÈ—K›X\
Ù^OOÈÛÛœİÜ˜Ï\XÚÖÚÙ^WOÊXÚÖÚÙ^WKš[™^ÙŠ‹Ø\KÈŠOOOLĞTWĞTÑKœ™\XÙJ×Ø\IËˆŠJÜXÚÖÚÙ^WNœXÚÖÚÙ^WJN›[Âˆ™]\›Š]ˆÙ^O^ÚÙ^_O]ˆÛ\ÜÓ˜[YOH›X™[ˆİ[O^ŞÛX\™Ú[›İÛNŸ_OÚÙ^OOOHœÙ[šYHÈ¶,öa6`vãˆ¶+¶b6+ö,vb6aö)öã6+¶-ÈŸOÙ]‚ˆÜÜ˜ÏÏ]ˆİ[O^ŞÜÜÚ][Ûˆœ™[]]™HŸ_O‚ˆ]ˆÛ\ÜÓ˜[YOHœ™\Ù[˜ÙK\İËYœ˜[YH[YÈÜ˜Ï^ÜÜ˜ßH[^ÚÙ^OOOHœÙ[šYHÈ¶*¶-vb6ã6,H6,öa6`vã6-v+v*¸ #6,öa¶+6ãˆ¶*¶-vb6ã6,H6+¶b6+ö,vb6aö)öã6+¶-ÈŸHÛÛXÚÏ^Ê
OOœÙ][
Ü˜Ê_HÛ‘\œ›Ü^Ê
OOœÙ][XYÙQ\œ›ÜŠ™]OŠË‹‹œ™]‹ÚÙ^WNˆ¶*6)ö,v«ö,6)ö,vã6*¶-vb6ã6,H6a¶)öavb6`v`ˆ6*6b6+ö&È6a6ã6a¶ªH6,v)È6*¶)ö,¶aø #6,ö)ö,¶ã6ªva¶ã6+ËˆŸJJ_KÏÙ]‚ˆÚ[XYÙQ\œ›Ü–ÚÙ^WI‰]ˆ›ÛOH˜[\ˆİ[O^ŞØÛÛÜˆ˜\ŠKY[™Ù\ŠH‹›ÛÚ^™NŒL‹X\™Ú[•ÜŸ_OÚ[XYÙQ\œ›Ü–ÚÙ^W_H]Ûˆ\OH˜]ÛˆˆÛ\ÜÓ˜[YOH˜ˆÈˆ\ØX›Y^Ü™[™]Ú[™Ò[XYÙ\ßHÛÛXÚÏ^Ü™Yœ™\Ú[XYÙ\ßOÜ™[™]Ú[™Ò[XYÙ\ÏÈ¶+ö,H6+v)öa6+ö,vã6)ö`v*¸ )ˆˆ¶*¶a6)ö-6+öb6*6)ö,vaÈŸOØ]ÛÙ]ŸBˆËÊˆ6+ö,v+6)ö-öa6)ö.v)ö*ˆ6,vb6ã6.vªv,È
‹ßBˆÙÙ[É‰ŠÙ[Ëœİ™Y]Ù[Ë›™X\™\İÛ[™JI‰]ˆİ[O^ŞÜÜÚ][Ûˆ˜XœÛÛ]H‹›İÛNŒYŒšYÚŒ˜XÚÙÜ›İ[™ˆœ™Ø˜JŠH‹ÛÛÜˆˆÙ™™ˆ‹›ÛÚ^™NŒLKY[™Îˆ\‹›Ü™\”˜Y]\ÎˆŒLL‹[™RZYÚŒKß_O‚ˆÙÙ[Ëœİ™Y]Ø<'æèÈ	ÙÙ[Ëœİ™Y]XˆˆŸ^ÙÙ[Ë›™X\™\İÛ[™OØ0­È<'æ¥ˆ	ÙÙ[Ë›™X\™\İÛ[™_IÙÙ[Ë™\İ[˜ÙWÛHO[[Ø
	Ù˜JÙ[Ë™\İ[˜ÙWÛJ_vaJXˆˆŸXˆˆŸBˆÙ]ŸBˆ]ˆİ[O^ŞÙ\Ü^Nˆ™›^‹Ø\‹X\™Ú[•ÜŸ_O‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆİ[O^ŞÙ›^Œ__HÛÛXÚÏ^Ê
OOœÙ][
Ü˜Ê_O¼'å#H6*¶av)öax #6-v`v+vaÏØ]Û‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆİ[O^ŞÙ›^Œ__HÛÛXÚÏ^Ê
OO™[YÊÜ˜Ë	ÜXÚË›˜[Y_WÉÚÙ^_KšœØ
_O¸©$È6,6+¶ã6,vaÏØ]Û‚ˆÙ]‚ˆÙ]Û\ÜÓ˜[YOH›]]Y¸ %ÜŸOÙ]ŠNÂˆJ_BˆÙ]‚ˆÜXÚË›]Ïİ[O^ŞÛX\™Ú[•ÜŒL›ÛÚ^™NŒLß_O¶avb6`¶.vã6*ˆH™Y^ØÎ‹ËÛX\Ë™ÛÛÙÛK˜ÛÛKÏÜOIÜXÚË›]K	ÜXÚË›™ßXH\™Ù]H—Ø›[šÈÜXÚË›]KÜXÚË›™ßOØOÜ›[Bˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆİ[O^ŞÛX\™Ú[•ÜŒL‹ÚYˆŒL	HŸ_HÛÛXÚÏ^Ê
OOœÙ]XÚÊ[
_O¶*6,ö*¶aØ]Û‚ˆÙ]Ù]‹Øİ[Y[˜›ÙJ_BˆÙ[	‰”™XXİÓK˜Ü™X]TÜ[
]ˆ›ÛOH™X[ÙÈˆ\šXK[[Ù[HYHˆ\šXK[X™[H¶a¶av)öã6-6*¶av)öax #6-v`v+vaÈ6*¶-vb6ã6,H6-v+v*¸ #6,öa¶+6ãˆÛÛXÚÏ^Ê
OOœÙ][
[
_Hİ[O^ŞÜÜÚ][Ûˆ™š^Y‹[œÙ]Œ˜XÚÙÜ›İ[™ˆœ™Ø˜JM
H‹\Ü^Nˆ™›^‹[YÛ’][\Îˆ˜Ù[\ˆ‹\İYPÛÛ[ˆ˜Ù[\ˆ‹’[™^ŒLLLY[™ÎŒM‹›^\™Xİ[Ûˆ˜ÛÛ[[ˆ‹Ø\ŒLŸ_O‚ˆ[YÈÜ˜Ï^Ù[H[H¶*¶-vb6ã6,H6-v+v*¸ #6,öa¶+6ã6+ö,H6)öa¶+ö)ö,¶aÈ6*6,¶,v«Èˆİ[O^ŞÛX^ÚYˆ›Z[ŠMËM
H‹X^ZYÚˆ›Z[Š™šLL
H‹Øš™Xİš]ˆ˜ÛÛZ[ˆ‹›Ü™\”˜Y]\Î_HÛÛXÚÏ^ÙOO™KœİÜ›ÜYØ][ÛŠ
_KÏ‚ˆ]ˆİ[O^ŞÙ\Ü^Nˆ™›^‹Ø\ŒL_O‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^ÊJOOÙKœİÜ›ÜYØ][ÛŠ
NÙ[YÊ[œ™\Ù[˜ÙWÙ[šœÈŠNß_O¸©$È6,6+¶ã6,vaöe6*¶-vb6ã6,OØ]Û‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ê
OOœÙ][
[
_O¶*6,ö*¶aØ]Û‚ˆÙ]‚ˆÙ]‹Øİ[Y[˜›ÙJ_BˆÙ]Ù]ŠNÂŸB‚‹ËÈ6-v+v*¸ #6,öa¶+6ã6+v-¶b6,Nˆ6av-6)öaö+öaöe6)ö,v,ö)öa8 #6aö)È
6,öa6`vã
È6.vªv,È6+¶b6+ö,vb6aö)ÊH6b6*¶+¶a6`v)ö*ˆ6.v+öaH6)ö,v,ö)öa™[˜İ[Ûˆ[\š]™\œÔ[™[

^ÂˆÛÛœİÛ\İÙ]\İO]\ÙTİ]J[
NÂˆÛÛœİÛ[™\ËÙ][™\×O]\ÙTİ]J×JNÂˆÛÛœİÙ“[™KÙ]“[™WO]\ÙTİ]JˆŠNÂˆËÈ6)ö`v,¶b6+öa‚ˆÛÛœİÛšYÙ]šYO]\ÙTİ]JˆŠNÂˆÛÛœİİ™ZXÛTKÙ]™ZXÛTWO]\ÙTİ]JˆŠNÂˆÛÛœİİ™ZXÛQ›İ[™Ù]™ZXÛQ›İ[™O]\ÙTİ]J[
NÂˆÛÛœİÜÙ[XİYš]™\œËÙ]Ù[XİYš]™\œ×O]\ÙTİ]JßJNÂˆÛÛœİÙ›İ[™Ù]›İ[™O]\ÙTİ]J[
NÂˆÛÛœİÛ[™RYÙ][™RYO]\ÙTİ]JˆŠNÂˆÛÛœİØÛÙR[“[™KÙ]ÛÙR[“[™WO]\ÙTİ]JˆŠNÂˆÛÛœİÛ›İKÙ]›İWO]\ÙTİ]JˆŠNÂˆÛÛœİÛ\ÙËÙ]\Ù×O]\ÙTİ]JˆŠNÂ‚ˆÛÛœİØY[™\ÏJ
OO‘ÑU
‹İ[\Yš]™\œËÜÜXÚX[[[™\ÈŠK[ŠOœÙ][™\ÊŸ×JJK˜Ø]Ú


OOßJNÂˆÛÛœİØYJ
OOÈÛÛœİOY“[™OÊÛ[™WÚYHŠÙ“[™JNˆˆÈÑU
‹İ[\Yš]™\œÈŠÜJK[ŠOœÙ]\İ
Ÿ×JJK˜Ø]Ú


OOœÙ]\İ
×JJNÈNÂˆ\ÙQY™™Xİ


OOÛØY[™\Ê
NÛØY

NßK×JNÂ‚ˆÛÛœİÛÚİ\X\Ş[˜Ê
OOÈÛÛœİ[Û›QYÚ]ÊšY
NÈYŠ‹›[™İ
^ÜÙ]\ÙÊ¶ªv+È6ava6ã6av.v*¶*6,H6b6)ö,v+È6ªva¶ã6+ÈŠNÜ™]\›ßBˆÙ]\ÙÊˆŠNÈÙ]›İ[™
[
NÈÙ]™ZXÛQ›İ[™
[
NÈÙ]Ù[XİYš]™\œÊßJNÂˆ^ÈÛÛœİX]ØZ]ÑU
‹İ[\Yš]™\œËÜÙX\˜ÚÛ˜][Û˜[ÚYHŠÙ[˜ÛÙUT’PÛÛ\Û™[
ŠJNÈÙ]›İ[™
ŠNÈBˆØ]Ú
J^ÈÙ]\ÙÊK›Y\ÜØYÙ_¶,v)öa¶a¶+öaÈ6ã6)ö`v*ˆ6a¶-6+ÈŠNÈHNÂˆÛÛœİÛÚİ\™ZXÛOX\Ş[˜Ê
OOÈÛÛœİOTİš[™Ê™ZXÛT_ˆŠKš[J
NÈYŠK›[™İŠ^ÜÙ]\ÙÊ¶o¶a6)öªv#6ªv+È6+¶b6+ö,vb6ã6)È6*6+¶-6ã6)ö,ˆ6av-6+¶-v)ö*ˆ6+¶b6+ö,vb6,v)È6b6)ö,v+È6ªva¶ã6+ÈŠNÜ™]\›ßBˆÙ]\ÙÊˆŠNÈÙ]›İ[™
[
NÈÙ]™ZXÛQ›İ[™
[
NÈÙ]Ù[XİYš]™\œÊßJNÂˆ^ÈÛÛœİX]ØZ]ÑU
‹İ[\Yš]™\œËİ™ZXÛK\ÙX\˜ÚÜOHŠÙ[˜ÛÙUT’PÛÛ\Û™[
JJNÈÙ]™ZXÛQ›İ[™
ŠNÈÛÛœİÙ[^ßNÈ
‹™š]™\œß×JK™›Ü‘XXÚ
OÈYŠœ›ÛOOOIØ™[™YšXÚX\Ißœ›ÛOOOIÚ[\‰ÊHÙ[ÙšYO]YNÈJNÈÙ]Ù[XİYš]™\œÊÙ[
NÈBˆØ]Ú
J^ÈÙ]\ÙÊK›Y\ÜØYÙ_¶+¶b6+ö,vb6ã6)ö`v*ˆ6a¶-6+ÈŠNÈHNÂˆÛÛœİÚÜÙ[‘š]™\’YÏJ
OOˆ™ZXÛQ›İ[™Ë™š]™\œÈÈØš™XİšÙ^\ÊÙ[XİYš]™\œÊK™š[\ŠÏOœÙ[XİYš]™\œÖÚ×JK›X\
ÏOŠÚÊHˆ
›İ[™Ë™š]™\ÖÊÙ›İ[™™š]™\‹šYN–×JNÂˆÛÛœİYX\Ş[˜Ê
OOÈÛÛœİYÏXÚÜÙ[‘š]™\’YÊ
NÈYŠZYË›[™İ
^ÜÙ]\ÙÊ¶)ö*6*¶+ö)È6,v)öa¶a¶+öaÈ6ã6)È6+¶b6+ö,vb6,v)È6+6,ö*¶+6b6b6,v)öa¶a¶+öaø #6aö)öã6avb6,v+öa¶.6,H6,v)È6)öa¶*¶+¶)ö*6ªva¶ã6+ÈŠNÜ™]\›ßHYŠ[[™RY
^ÜÙ]\ÙÊ¶+¶-È6b6ã6¦6aÈ6,v)È6)öa¶*¶+¶)ö*6ªva¶ã6+ÈŠNÜ™]\›ßBˆ^È]ØZ]ÑS‘
”ÔÕ‹‹İ[\Yš]™\œÈ‹Ùš]™\—ÚYÎšYË˜][Û˜[ÚY™›İ[™Ë™š]™\Ë›˜][Û˜[ÚY[[™WÚYŠÛ[™RY[™WØÛÙWÚ[—Û[™N˜ÛÙR[“[™_[›İN››İ_[JNÂˆ
Ù]\ÙÊ¸§$È6*¶+¶-vã6-H6avb6`¶*ˆ6*ö*6*ˆ6-6+ÈŠKÚ[™İË’Ú]X\•Ø\İËœİXØÙ\ÜÊ¸§$È6*¶+¶-vã6-H6avb6`¶*ˆ6*ö*6*ˆ6-6+ÈŠJNÈÙ][™RY
ˆŠNÜÙ]ÛÙR[“[™JˆŠNÜÙ]›İJˆŠNÈYŠ›İ[™
[ÛÚİ\

NÈYŠ™ZXÛQ›İ[™
[ÛÚİ\™ZXÛJ
NÈØY

NÈBˆØ]Ú
J^ÈÙ]\ÙÊK›Y\ÜØYÙ_¶+¶-ö)È6+ö,H6)ö`v,¶b6+öaˆŠNÈHNÂˆÛÛœİ[™[\X\Ş[˜ÊY
OOÈYŠXÛÛ™š\›J¶o¶)öã6)öaˆ6)öã6aˆ6*¶+¶-vã6-H6avb6`¶*¶'ÈŠJ\™]\›È]ØZ]ÑS‘
‘SUH‹‹İ[\Yš]™\œËÈŠÚY
NÈØY

NÈYŠ›İ[™
[ÛÚİ\

NÈNÂˆÛÛœİ^Ü^Ù[J
OOÈYŠ[\İ[\İ›[™İ
\™]\›ÂˆÛÛœİÜÏVÖ][ËšœÛÛ—İ×ÜÚY]
\İ›X\
OŠÈ¶a¶)öaH™š\œİÛ˜[YJÈˆŠİ›\İÛ˜[YK¶ªv+È6ava6ã›˜][Û˜[ÚY¶+¶-È6b6ã6¦6aÈ›[™WØÛÙK¶ªv+È6+ö,H6+¶-È›[™WØÛÙWÚ[—Û[™_ˆ‹¶avb6*6)öã6a›[Øš[_ˆ‹¶*¶b6-¶ã6+H››İ_ˆ‹¶)ö`v,¶b6+öaø #6-6+öaÈ6*¶b6,ö-È˜YYØWÛ˜[Y_ˆŸJJJNÂˆÛÛœİØVÖ][Ë˜›ÛÚ×Û™]Ê
NÈÖ][Ë˜›ÛÚ×Ø\[™ÜÚY]
Ø‹ÜË¶,v)öa¶a¶+ö«ö)öaˆ6avb6`¶*ˆŠNÈÖÜš]Qš[JØ‹¶,v)öa¶a¶+ö«ö)öa—öavb6`¶*‹ŞŠNÈNÂ‚ˆ™]\›Š]ˆÛ\ÜÓ˜[YOHœ[™[YZ[‹]ÛÜšÜÜXÙK\YÙHÏ¼'æ¥H6,v)öa¶a¶+ö«ö)öaˆ6avb6`¶*ˆ6+¶-öb6-È6b6ã6¦6aÏÚÏ‚ˆİ[O^ŞÙ›ÛÚ^™NŒLËÛÛÜˆ˜\ŠK[]]Y
H‹X\™Ú[›İÛNŒLŸ_O¶,v)öa¶a¶+ö«ö)öa¶ã6ªvaÈ6+¶-È6)ö-va6ã6(¶a¸ #6aö)È6+v`v.6-6+öaÈ6b6a6ã6*6aø #6-vb6,v*ˆ6avb6`¶*ˆ6*6aÈ6+¶-öb6-È6b6ã6¦6aÈ
6ìöì6ì6#6ívì6ì6#6ívì6ìv#6ívì6ì¶#6ívì6ìö#6ívì6ív#6íöì6ì
H6)ö-¶)ö`vaÈ6-6+öaø #6)öa¶+Ëˆ6)öã6aˆ6,v)öa¶a¶+ö«ö)öaˆ6*6,v)öã6a¶)ö.6,Kö)öo¶,v)ö*¶b6,Kö*6)ö,¶,v,öd6(¶aˆ6+¶-È6`¶)ö*6a6av-6)öaö+öaÈ6b6*6,v,v,öã
6¡¶ªx #6a6ã6,ö*¶#6*¶,6ªv,JH6aö,ö*¶a¶+ËÜ‚‚ˆ]ˆÛ\ÜÓ˜[YOH˜Ø\™\ˆİ[O^ŞÛX\™Ú[›İÛNŒMŸ_O‚ˆİ[O^ŞÛX\™Ú[›İÛNŒL_O¶)ö`v,¶b6+öaˆ6,v)öa¶a¶+öaÈ6*6aÈ6+¶-È6b6ã6¦6aÏÚ‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\›^Ü˜\ˆÜ˜\‹[YÛ’][\Îˆ™›^Y[™Ÿ_O‚ˆ]X™[Û\ÜÓ˜[YOH›X™[¶ªv+È6ava6ã6,v)öa¶a¶+öaÏÛX™[[œ]Û\ÜÓ˜[YOHš[œ]ˆİ[O^ŞÛX^ÚYŒMÌ_H˜[YO^ÛšYHÛÚ[™ÙO^ÙOOœÙ]šY
Û›QYÚ]ÊK\™Ù]˜[YJKœÛXÙJL
J_HXÙZÛ\H¶ªv+È6ava6ãˆ[œ][ÙOH›[Y\šXÈˆX^[™İHŒL‹ÏÙ]‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^ÛÛÚİ\O¼'å#H6+6,ö*¶+6b6ã6,v)öa¶a¶+öaÏØ]Û‚ˆ]X™[Û\ÜÓ˜[YOH›X™[¶+6,ö*¶+6b6ã6+¶b6+ö,vbÈ6o¶a6)öªHÈ6ªv+È6*6aö,vaø #6*6,v+ö)ö,vãÛX™[[œ]Û\ÜÓ˜[YOHš[œ]ˆİ[O^ŞÛX^ÚYŒŒ_H˜[YO^İ™ZXÛT_HÛÚ[™ÙO^ÙOOœÙ]™ZXÛTJK\™Ù]˜[YJ_HXÙZÛ\H¶av*öa6)öbÈ6ìvì¶ìÈ6ã6)È6)öã6,v)öaˆ6ìvìˆ‹ÏÙ]‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^ÛÛÚİ\™ZXÛ_O¼'æ¥H6+6,ö*¶+6b6ã6+¶b6+ö,vbØ]Û‚ˆÙ]‚ˆİ™ZXÛQ›İ[™	‰ˆ™ZXÛQ›İ[™™ZXÛHÈ
ˆ]ˆİ[O^ŞÛX\™Ú[•ÜŒL‹Y[™ÎŒL‹˜XÚÙÜ›İ[™ˆˆÙ™Y˜È‹›Ü™\”˜Y]\ÎŒL_O‚ˆˆİ[O^ŞÙ›ÛÚ^™NŒM__O¶+¶b6+ö,vbˆİ™ZXÛQ›İ[™™ZXÛKœ]H¸ %ŸOØ‚ˆÜ[ˆİ[O^ŞØÛÛÜˆ˜\ŠK[]]Y
H‹X\™Ú[”šYÚŒL›ÛÚ^™NŒLŸ_O¶av+öaˆİ™ZXÛQ›İ[™™ZXÛK›[Ù[Û˜[YH¸ %ŸOÜÜ[‚ˆ]ˆİ[O^ŞÙ›ÛÚ^™NŒL‹KÛÛÜˆ˜\ŠK[]]Y
H‹X\™Ú[•Ü_O‚ˆ6+¶-È6`v.va6ã6+¶b6+ö,vbˆİ™ZXÛQ›İ[™›XZ[—Û[™H	‰ˆ™ZXÛQ›İ[™›XZ[—Û[™K›[™WØÛÙHÈ˜TZ[Š™ZXÛQ›İ[™›XZ[—Û[™K›[™WØÛÙJHˆ
™ZXÛQ›İ[™™ZXÛK›[™Wİ^¶a¶)öav-6+¶-HŠ_BˆÙ]‚ˆ]ˆİ[O^ŞÛX\™Ú[•ÜŒL_O‚ˆˆİ[O^ŞÙ›ÛÚ^™NŒL‹__O¶)öa¶*¶+¶)ö*6,v)öa¶a¶+ö«ö)öaˆ6*6,v)öã6*ö*6*ˆ6aöav,¶av)öaØ‚ˆÊ
™ZXÛQ›İ[™™š]™\œÈ×JK›[™İOOH
HÈ
ˆÛ\ÜÓ˜[YOH›]]Y¶*6,v)öã6)öã6aˆ6+¶b6+ö,vb6*6aö,vaø #6*6,v+ö)ö,H6ã6)È6ªvavªvã6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‹Ü‚ˆ
Hˆ
ˆ
™ZXÛQ›İ[™™š]™\œÈ×JK›X\
Oˆ
ˆX™[Ù^O^ÙšYHÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÚ\İYPÛÛ[ˆœÜXÙKX™]ÙY[ˆ‹˜XÚÙÜ›İ[™ˆˆÙ™™ˆ‹›Ü™\”˜Y]\Î‹Y[™ÎˆÜL‹X\™Ú[•ÜKİ\œÛÜˆœÚ[\ˆŸ_O‚ˆÜ[ˆİ[O^ŞÙ›ÛÚ^™NŒL‹__O‚ˆÙ™š\œİÛ˜[YHˆŸHÙ›\İÛ˜[YHˆŸH8 %Ùœ›ÛHOOH	Ø™[™YšXÚX\IÈÈ	ö*6aö,vaø #6*6,v+ö)ö,IÈˆœ›ÛHOOH	Ú[\‰ÈÈ	öªvavªvã	Èˆ	ö,v)öa¶a¶+öaÉßH8 %6ªv+È6ava6ãˆÙ˜TZ[Š›˜][Û˜[ÚYˆŠ_BˆÜÜ[‚ˆ[œ]ˆ\OH˜ÚXÚØ›Ş‚ˆÚXÚÙY^ÈH\Ù[XİYš]™\œÖÙšY_BˆÛÚ[™ÙO^ÙHOˆÙ]Ù[XİYš]™\œÊË‹‹œÙ[XİYš]™\œËÙšYNˆK\™Ù]˜ÚXÚÙYJ_BˆÏ‚ˆÛX™[‚ˆ
JBˆ
_BˆÙ]‚ˆÙ]‚ˆ
Hˆ[BˆÙ›İ[™Ë™š]™\‰‰]ˆİ[O^ŞÛX\™Ú[•ÜŒL‹Y[™ÎŒL‹˜XÚÙÜ›İ[™ˆˆÙ™Y˜È‹›Ü™\”˜Y]\ÎŒL_O‚ˆˆİ[O^ŞÙ›ÛÚ^™NŒM__OÙ›İ[™™š]™\‹™š\œİÛ˜[Y_HÙ›İ[™™š]™\‹›\İÛ˜[Y_OØ‚ˆÜ[ˆİ[O^ŞØÛÛÜˆ˜\ŠK[]]Y
H‹X\™Ú[”šYÚŒL›ÛÚ^™NŒLŸ_O¶ªv+È6ava6ãˆÙ˜TZ[Š›İ[™™š]™\‹›˜][Û˜[ÚY
_OÜÜ[‚ˆ]ˆİ[O^ŞÙ›ÛÚ^™NŒL‹KÛÛÜˆ˜\ŠK[]]Y
H‹X\™Ú[•Ü_O¶+¶-È6)ö-va6ãˆÙ›İ[™›XZ[—Û[™OË›[™WØÛÙOÙ˜J›İ[™›XZ[—Û[™K›[™WØÛÙJNˆ¶a¶)öav-6+¶-HŸ^Ù›İ[™›XZ[—Û[™OË›[™WØÛÙWÚ[—Û[™OÊˆ8 %6ªv+È6+ö,H6+¶-ÎˆŠÙ˜J›İ[™›XZ[—Û[™K›[™WØÛÙWÚ[—Û[™JJNˆˆŸOÙ]‚ˆÙ›İ[™[\Û[™\ÏË›[™İŒ	‰]ˆİ[O^ŞÛX\™Ú[•Ü_O‚ˆˆİ[O^ŞÙ›ÛÚ^™NŒL‹__O¶+¶-öb6-È6avb6`¶*ˆ6`v.va6ãØ‚ˆÙ›İ[™[\Û[™\Ë›X\
O]ˆÙ^O^İšYHÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÚ\İYPÛÛ[ˆœÜXÙKX™]ÙY[ˆ‹˜XÚÙÜ›İ[™ˆˆÙ™™ˆ‹›Ü™\”˜Y]\Î‹Y[™Îˆ\L‹X\™Ú[•Ü_O‚ˆÜ[ˆİ[O^ŞÙ›ÛÚ^™NŒL‹__O¶+¶-ÈÙ˜J›[™WØÛÙJ_^İ›[™WØÛÙWÚ[—Û[™OÊˆ8 %6ªv+ÈŠÙ˜J›[™WØÛÙWÚ[—Û[™JJNˆˆŸOÜÜ[‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆİ[O^ŞØÛÛÜˆ˜\ŠKY[™Ù\ŠH‹›ÛÚ^™NŒLKY[™ÎˆŒœŸ_HÛÛXÚÏ^Ê
OO™[™[\
šY
_O¶o¶)öã6)öaØ]Û‚ˆÙ]Š_BˆÙ]ŸBˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\›^Ü˜\ˆÜ˜\‹[YÛ’][\Îˆ™›^Y[™‹X\™Ú[•ÜŒLŸ_O‚ˆ]X™[Û\ÜÓ˜[YOH›X™[¶+¶-È6b6ã6¦6aÏÛX™[Ù[XİÛ\ÜÓ˜[YOHš[œ]ˆİ[O^ŞÛX^ÚYŒŒ_H˜[YO^Û[™RYHÛÚ[™ÙO^ÙOOœÙ][™RY
K\™Ù]˜[YJ_OÜ[Ûˆ˜[YOHˆ¶)öa¶*¶+¶)ö*8 )ÛÜ[ÛÛ[™\Ë›X\
OÜ[ÛˆÙ^O^ÛšYH˜[YO^ÛšYO¶+¶-ÈÛ˜ÛÙ_^Û›ÜšYÚ[Êˆ
ŠÛ›ÜšYÚ[ŠÈŠHŠNˆˆŸOÛÜ[ÛŠ_OÜÙ[XİÙ]‚ˆ]X™[Û\ÜÓ˜[YOH›X™[¶ªv+È6+ö,H6+¶-È
6)ö+¶*¶ã6)ö,vã
OÛX™[[œ]Û\ÜÓ˜[YOHš[œ]ˆİ[O^ŞÛX^ÚYŒLŒ_H˜[YO^ØÛÙR[“[™_HÛÚ[™ÙO^ÙOOœÙ]ÛÙR[“[™JK\™Ù]˜[YJ_HXÙZÛ\H¶ªv+È‹ÏÙ]‚ˆ]ˆİ[O^ŞÙ›^ŒKZ[•ÚYŒMŒ_OX™[Û\ÜÓ˜[YOH›X™[¶*¶b6-¶ã6+H
6)ö+¶*¶ã6)ö,vã
OÛX™[[œ]Û\ÜÓ˜[YOHš[œ]ˆ˜[YO^Û›İ_HÛÚ[™ÙO^ÙOOœÙ]›İJK\™Ù]˜[YJ_HXÙZÛ\H¶.va6*ˆ6*¶+¶-vã6-H‹ÏÙ]‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^ØYO¸§¥H6)ö`v,¶b6+öaˆ6avb6`¶*Ø]Û‚ˆÙ]‚ˆÙ]ŸBˆÛ\ÙÉ‰İ[O^ŞÛX\™Ú[•ÜÛÛÜ›\ÙËœİ\ÕÚ]
¸§$ÈŠOÈ˜\ŠK[ÚÊHˆ˜\ŠKY[™Ù\ŠH‹›ÛÚ^™NŒLË›ÛÙZYÚÌ_OÛ\ÙßOÜŸBˆÙ]‚‚ˆ]ˆÛ\ÜÓ˜[YOH™š[\œÈˆİ[O^ŞÙ›^Ü˜\ˆÜ˜\‹Ø\X\™Ú[›İÛNŒL_O‚ˆÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆİ[O^ŞÛX^ÚYŒŒ_H˜[YO^Ù“[™_HÛÚ[™ÙO^ÙOOœÙ]“[™JK\™Ù]˜[YJ_OÜ[Ûˆ˜[YOHˆ¶aöavaöe6+¶-öb6-È6b6ã6¦6aÏÛÜ[ÛÛ[™\Ë›X\
OÜ[ÛˆÙ^O^ÛšYH˜[YO^ÛšYO¶+¶-ÈÛ˜ÛÙ_OÛÜ[ÛŠ_OÜÙ[Xİ‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^ÛØYO¶)ö.vav)öaØ]Û‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ê
OOÜÙ]“[™JˆŠNÜÙ][Y[İ]
ØY
Nß_O¶aöavaÏØ]Û‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ù^Ü^Ù[H\ØX›Y^È[\İ[\İ›[™İO¸©$È6+¶,vb6+6ã6)öªv,öaØ]Û‚ˆÙ]‚ˆÛ\İOO[[ÏÛ\ÜÓ˜[YOH›]]Y¶+ö,H6+v)öa6*6)ö,v«ö,6)ö,vã8 )Ü›\İ›[™İOOLÏÛ\ÜÓ˜[YOH›]]Y¶,v)öa¶a¶+öaÈ6avb6`¶*¶ã6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‹Ü‚ˆ]ˆİ[O^ŞÛİ™\™›İÖˆ˜]]ÈŸ_OX›Hİ[O^ŞÙ›ÛÚ^™NŒL‹KZ[•ÚYÌŒ_OXY¶a¶)öaOİ¶ªv+È6ava6ãİ¶+¶-È6b6ã6¦6aÏİ¶ªv+È6+ö,H6+¶-Ïİ¶avb6*6)öã6aİ¶*¶b6-¶ã6+Oİ¶)ö`v,¶b6+öaÈ6*¶b6,ö-ÏİİİİXY›ÙO‚ˆÛ\İ›X\
OˆÙ^O^İšYO‚ˆİ[O^ŞÙ›ÛÙZYÚÌ_Oİ™š\œİÛ˜[Y_Hİ›\İÛ˜[Y_Oİİ[O^ŞÙ\™Xİ[Ûˆ›ˆ‹^[YÛˆœšYÚŸ_OÙ˜TZ[Š›˜][Û˜[ÚY
_Oİ‚ˆÜ[ˆÛ\ÜÓ˜[YOH˜˜YÙHˆİ[O^ŞØ˜XÚÙÜ›İ[™ˆˆÙ™XY™H‹ÛÛÜˆˆÌYYŸ_OÙ˜J›[™WØÛÙJ_OÜÜ[İ‚ˆİ›[™WØÛÙWÚ[—Û[™OÙ˜J›[™WØÛÙWÚ[—Û[™JNˆ¸ %ŸOİİ[O^ŞÙ\™Xİ[Ûˆ›ˆ‹^[YÛˆœšYÚ‹›ÛÚ^™NŒL__Oİ›[Øš[_¸ %ŸOİ‚ˆİ[O^ŞÙ›ÛÚ^™NŒLKKÛÛÜˆ˜\ŠK[]]Y
HŸ_Oİ››İ_¸ %ŸOİİ[O^ŞÙ›ÛÚ^™NŒL__Oİ˜YYØWÛ˜[Y_¸ %ŸOİ‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆİ[O^ŞØÛÛÜˆ˜\ŠKY[™Ù\ŠH‹›ÛÚ^™NŒLKY[™ÎˆŒœŸ_HÛÛXÚÏ^Ê
OO™[™[\
šY
_O¶o¶)öã6)öaØ]Ûİ‚ˆİŠ_Bˆİ›ÙOİX›OÙ]ŸBˆÙ]ŠNÂŸB‚™[˜İ[ÛˆÛÛ[Z]Y[Ê
^ÂˆÛÛœİİX‹Ù]X—O]\ÙTİ]J˜YŠNÂˆÛÛœİİ\Ù\œËÙ]\Ù\œ×O]\ÙTİ]J×JNÂˆÛÛœİÜ™X\ÛÛœËÙ]™X\ÛÛœ×O]\ÙTİ]J×JNÂˆËÈ6`v,vaH6*ö*6*‚ˆÛÛœİİZYÙ]ZYO]\ÙTİ]JˆŠNÂˆÛÛœİİ\KÙ]\WO]\ÙTİ]JˆŠNÂˆÛÛœİÜ™X\ÛÛ’YÙ]™X\ÛÛ’YO]\ÙTİ]JˆŠNÂˆÛÛœİİ]KÙ]]WO]\ÙTİ]JˆŠNÂˆÛÛœİÙ\ØËÙ]\Ø×O]\ÙTİ]JˆŠNÂˆÛÛœİØÙ]KÙ]Ù]WO]\ÙTİ]JÙ^R”İŠ
JNÂˆÛÛœİØ]Ù]]O]\ÙTİ]J[
NÂˆÛÛœİÛ\ÙËÙ]\Ù×O]\ÙTİ]JˆŠNÂˆËÈ6`vaö,v,ö*ˆ6aöavaÂˆÛÛœİØ[Ù][O]\ÙTİ]J[
NÂˆÛÛœİÙ•\Ù\‹Ù]•\Ù\—O]\ÙTİ]JˆŠNÂˆÛÛœİÙ”™X\ÛÛ‹Ù]”™X\ÛÛ—O]\ÙTİ]JˆŠNÂˆËÈ6av+öã6,vã6*ˆ6+öa6)öã6aˆÛÛœİÛ™]Ô™X\ÛÛ‹Ù]™]Ô™X\ÛÛ—O]\ÙTİ]JˆŠNÂ‚ˆÛÛœİØY\Ù\œÏJ
OO™‹\Ù\œÊ
K[ŠÙ]\Ù\œÊK˜Ø]Ú


OOßJNÂˆÛÛœİØY™X\ÛÛœÏJ
OO‘ÑU
‹ØYZ[‹ØÛÛ[Z]Y[\™X\ÛÛœÈŠK[ŠOœÙ]™X\ÛÛœÊŸ×JJK˜Ø]Ú


OOßJNÂˆ\ÙQY™™Xİ


OOÛØY\Ù\œÊ
NÛØY™X\ÛÛœÊ
NßK×JNÂ‚ˆÛÛœİXÚÑš[OJJOOÈÛÛœİYK\™Ù]™š[\ÖÌNÈYŠYŠ\™]\›ÈYŠ‹œÚ^™OJŒL
ŒL
^ÜÙ]\ÙÊ¶+v+6aH6`v)öã6a6*6)öã6+È6ªvav*¶,H6)ö,ˆ6íH6av«ö)ö*6)öã6*ˆ6*6)ö-6+ÈŠNÜ™]\›ßBˆÛÛœİ™[™]Èš[T™XY\Š
NÈ™›Û›ØYJ
OOœÙ]]
Û˜[YN™‹›˜[YK]Nœ™œ™\İ[JNÈ™œ™XY\Ñ]UT“
ŠNÈNÂ‚ˆÛÛœİØ]™OX\Ş[˜Ê
OOÂˆYŠ]ZY
^ÜÙ]\ÙÊ¶ªv)ö,v*6,H6,v)È6)öa¶*¶+¶)ö*6ªva¶ã6+ÈŠNÜ™]\›ßBˆÛÛœİ•]O\™X\ÛÛ’YÊ™X\ÛÛœË™š[™
Oœ‹šYO\™X\ÛÛ’Y
_ßJK]NˆˆÂˆÛÛœİš[˜[]OJ]Kš[J
_•]JKš[J
NÂˆYŠYš[˜[]J^ÜÙ]\ÙÊ¶.va¶b6)öaˆ6*¶.vaö+È6,v)È6b6)ö,v+È6ªva¶ã6+È6ã6)È6ã6ªH6+öa6ã6a6)öa¶*¶+¶)ö*6ªva¶ã6+ÈŠNÜ™]\›ßBˆ^È]ØZ]ÑS‘
”ÔÕ‹‹ØYZ[‹İ\Ù\‹XÛÛ[Z]Y[È‹İ\Ù\—ÚYŠİZY]N™š[˜[]K™X\ÛÛ—ÚYœ™X\ÛÛ’YÊÜ™X\ÛÛ’Y›[\ØÜš\[Û™\ØËÛÛ[Z]Ú™]N˜Ù]K]XÚY[Û˜[YN˜]Ø]›˜[YN›[]XÚY[Ù]N˜]Ø]™]N›[JNÂˆ
Ù]\ÙÊ¸§$È6*¶.vaö+È6*ö*6*ˆ6-6+ÈŠKÚ[™İË’Ú]X\•Ø\İËœİXØÙ\ÜÊ¸§$È6*¶.vaö+È6*ö*6*ˆ6-6+ÈŠJNÈÙ]]JˆŠNÜÙ]\ØÊˆŠNÜÙ]]
[
NÜÙ]™X\ÛÛ’Y
ˆŠNÂˆYŠXOOH›\İŠ[ØY[

NÈBˆØ]Ú
J^ÈÙ]\ÙÊK›Y\ÜØYÙ_¶+¶-ö)È6+ö,H6*ö*6*ˆŠNÈBˆNÂ‚ˆÛÛœİØY[J
OOÈÛÛœİV×NÈYŠ•\Ù\Š\œ\Ú
\Ù\—ÚYHŠÙ•\Ù\ŠNÈYŠ”™X\ÛÛŠ\œ\Ú
œ™X\ÛÛ—ÚYHŠÙ”™X\ÛÛŠNÂˆÑU
‹ØYZ[‹ØÛÛ[Z]Y[ËX[ŠÊ›[™İÈÈŠÜš›Ú[Š‰ˆŠNˆˆŠJK[ŠOœÙ][
Ÿ×JJK˜Ø]Ú


OOœÙ][
×JJNÈNÂˆ\ÙQY™™Xİ


OOÈYŠXOOH›\İŠ[ØY[

NÈKİX—JNÂˆÛÛœİ[X\Ş[˜ÊY
OOÈYŠXÛÛ™š\›J¶+v,6`H6)öã6aˆ6*¶.vaö+ö'ÈŠJ\™]\›È]ØZ]ÑS‘
‘SUH‹‹ØYZ[‹İ\Ù\‹XÛÛ[Z]Y[ËÈŠÚY
NÈØY[

NÈNÂˆÛÛœİšY]Ğ]X\Ş[˜ÊY
OOÈ^ÈÛÛœİX]ØZ]ÑU
‹ØYZ[‹İ\Ù\‹XÛÛ[Z]Y[ËÈŠÚY
È‹Ø]XÚY[ŠNÈYŠ‹˜]XÚY[Ù]J^ÈÛÛœİÏ]Ú[™İË›Ü[Š
NÈYŠÊHË™Øİ[Y[Üš]J	ÏYœ˜[YHÜ˜ÏH‰ÊÜ‹˜]XÚY[Ù]JÉÈˆİ[OHÚYŒL	NÚZYÚŒL	NØ›Ü™\ŒÚYœ˜[YO‰ÊNÈHXØ]Ú
J^È[\
¶o¶ã6b6,ö*ˆ6+ö,H6+ö,ö*¶,v,È6a¶ã6,ö*ˆŠNÈHNÂˆÛÛœİ^Ü[J
OOÈYŠX[X[›[™İ
\™]\›ÂˆÛÛœİÜÏVÖ][ËšœÛÛ—İ×ÜÚY]
[›X\
ÏOŠÈ¶ªv)ö,v*6,H˜Ë\Ù\—Û˜[YK¶,öav*ˆ˜Ë\Ù\—Ü›Û_ˆ‹¶.va¶b6)öaˆ6*¶.vaö+È˜Ë]K¶+öa6ã6a˜Ëœ™X\ÛÛ—İ]_ˆ‹¶*¶)ö,vã6+ˆ˜Ë˜ÛÛ[Z]Ú™]K¶*¶b6-¶ã6+H˜Ë™\ØÜš\[ÛŸˆ‹¶*ö*6*¸ #6ªva¶a¶+öaÈ˜Ë˜Ü™X]YØWÛ˜[Y_ˆ‹¶o¶ã6b6,ö*ˆ˜Ëš\×Ø]XÚY[È¶+ö)ö,v+Èˆ¶a¶+ö)ö,v+ÈŸJJJNÂˆÛÛœİØVÖ][Ë˜›ÛÚ×Û™]Ê
NÈÖ][Ë˜›ÛÚ×Ø\[™ÜÚY]
Ø‹ÜË¶*¶.vaö+ö)ö*ˆŠNÈÖÜš]Qš[JØ‹¶*¶.vaö+ö)ö*—ö)öa¶-¶*6)ö-öãŞŠNÈNÂ‚ˆËÈ6av+öã6,vã6*ˆ6+öa6)öã6aˆÛÛœİY™X\ÛÛX\Ş[˜Ê
OOÈYŠ[™]Ô™X\ÛÛ‹š[J
J\™]\›È]ØZ]ÑS‘
”ÔÕ‹‹ØYZ[‹ØÛÛ[Z]Y[\™X\ÛÛœÈ‹İ]N›™]Ô™X\ÛÛ‹š[J
_JNÈÙ]™]Ô™X\ÛÛŠˆŠNÈØY™X\ÛÛœÊ
NÈNÂˆÛÛœİÙÙÛT™X\ÛÛX\Ş[˜ÊŠOOÈ]ØZ]ÑS‘
”ÔÕ‹‹ØYZ[‹ØÛÛ[Z]Y[\™X\ÛÛœÈ‹Ë‹‹œ‹\×ØXİ]™Nœ‹š\×ØXİ]™OÌŒ_JNÈØY™X\ÛÛœÊ
NÈNÂˆÛÛœİ[™X\ÛÛX\Ş[˜ÊY
OOÈYŠXÛÛ™š\›J¶+v,6`H6)öã6aˆ6+öa6ã6a6'ÈŠJ\™]\›È]ØZ]ÑS‘
‘SUH‹‹ØYZ[‹ØÛÛ[Z]Y[\™X\ÛÛœËÈŠÚY
NÈØY™X\ÛÛœÊ
NÈNÂ‚ˆÛÛœİ•\Ù\œÏ]\Ù\œË™š[\ŠOOÈÛÛœİÏJK™š\œİÛ˜[YJÈˆŠİK›\İÛ˜[YJÈˆŠÊKœ›ÛWİ]_ˆŠJNÈ™]\›ˆ]\_Ëš[™^ÙŠ\JOLÈJNÂ‚ˆ™]\›Š]ˆÛ\ÜÓ˜[YOHœ[™[YZ[‹]ÛÜšÜÜXÙK\YÙHÏ¼'äâÈ6*¶.vaö+ö)ö*ˆ6)öa¶-¶*6)ö-öãÚÏ‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\X\™Ú[›İÛNŒM›^Ü˜\ˆÜ˜\Ÿ_O‚ˆÖÖÈ˜Y‹¸§¥H6*ö*6*ˆ6*¶.vaö+È—KÈ›\İ‹¼'ääH6`vaö,v,ö*ˆ6*¶.vaö+ö)ö*ˆ—KÈœ™X\ÛÛœÈ‹¸¦¦H6av+öã6,vã6*ˆ6+öa6)öã6a—WK›X\

ÚËJOO‚ˆ]ÛˆÙ^O^ÚßHÛ\ÜÓ˜[YO^È˜ˆŠÊXOOZÏÈœˆ™ÈŠ_HÛÛXÚÏ^Ê
OOœÙ]XŠÊ_OÛOØ]ÛŠ_BˆÙ]‚‚ˆİXOOH˜Y‰‰]‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\ŒL›^Ü˜\ˆÜ˜\‹[YÛ’][\Îˆ™›^Y[™‹X\™Ú[›İÛNŒL_O‚ˆ]X™[Û\ÜÓ˜[YOH›X™[¶+6,ö*¶+6b6ã6ªv)ö,v*6,OÛX™[[œ]Û\ÜÓ˜[YOHš[œ]ˆXÙZÛ\H¶a¶)öaKö,öav*¸ )ˆˆ˜[YO^İ\_HÛÚ[™ÙO^ÙOOœÙ]\JK\™Ù]˜[YJ_Hİ[O^ŞÛX^ÚYŒMŒ_KÏÙ]‚ˆ]ˆİ[O^ŞÙ›^ŒKZ[•ÚYŒŒŒ_OX™[Û\ÜÓ˜[YOH›X™[¶ªv)ö,v*6,H
ÛX™[Ù[XİÛ\ÜÓ˜[YOHš[œ]ˆ˜[YO^İZYHÛÚ[™ÙO^ÙOOœÙ]ZY
K\™Ù]˜[YJ_OÜ[Ûˆ˜[YOHˆ¶)öa¶*¶+¶)ö*6ªv)ö,v*6,x )ÛÜ[ÛÙ•\Ù\œË›X\
OOÜ[ÛˆÙ^O^İKšYH˜[YO^İKšYOİK™š\œİÛ˜[Y_HİK›\İÛ˜[Y_H8 %İKœ›ÛWİ]_OÛÜ[ÛŠ_OÜÙ[XİÙ]‚ˆ]X™[Û\ÜÓ˜[YOH›X™[¶*¶)ö,vã6+ˆ6)ö+¶,ÛX™[‘]H˜[YO^ØÙ]_HÛÚ[™ÙO^ÜÙ]Ù]_H˜[[KÏÙ]‚ˆÙ]‚ˆX™[Û\ÜÓ˜[YOH›X™[¶+öa6ã6a6*¶.vaö+È
6)ö,ˆ6a6ã6,ö*ŠOÛX™[‚ˆÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆ˜[YO^Ü™X\ÛÛ’YHÛÚ[™ÙO^ÙOOÜÙ]™X\ÛÛ’Y
K\™Ù]˜[YJNÈÛÛœİJ™X\ÛÛœË™š[™
Oœ‹šYOYK\™Ù]˜[YJ_ßJK]NÈYŠ	‰ˆ]]J\Ù]]J
Nß_O‚ˆÜ[Ûˆ˜[YOHˆ¸ %6)öa¶*¶+¶)ö*6+öa6ã6a
6)ö+¶*¶ã6)ö,vã
H8 %ÛÜ[Û‚ˆÜ™X\ÛÛœË™š[\ŠOœ‹š\×ØXİ]™JK›X\
OÜ[ÛˆÙ^O^Ü‹šYH˜[YO^Ü‹šYOÜ‹]_OÛÜ[ÛŠ_BˆÜÙ[Xİ‚ˆX™[Û\ÜÓ˜[YOH›X™[ˆİ[O^ŞÛX\™Ú[•ÜŒL_O¶.va¶b6)öaˆ6*¶.vaö+ÈÜ™X\ÛÛ’YÈŠ6+ö,H6-vb6,v*ˆ6+¶)öa6ã6*6b6+öa¶#6)ö,ˆ6+öa6ã6a6)ö,ö*¶`v)ö+öaÈ6avã8 #6-6b6+ÊHˆŠˆŸOÛX™[‚ˆ[œ]Û\ÜÓ˜[YOHš[œ]ˆXÙZÛ\H¶av*öa6)öbÈ6*¶.vaö+È6.v+öaH6*¶ªv,v)ö,H6*¶(ö+¶ã6,Hˆ˜[YO^İ]_HÛÚ[™ÙO^ÙOOœÙ]]JK\™Ù]˜[YJ_KÏ‚ˆX™[Û\ÜÓ˜[YOH›X™[ˆİ[O^ŞÛX\™Ú[•ÜŒL_O¶*¶b6-¶ã6+v)ö*ˆ
6)ö+¶*¶ã6)ö,vã
OÛX™[‚ˆ^\™XHÛ\ÜÓ˜[YOHš[œ]ˆ›İÜÏHŒˆˆ˜[YO^Ù\ØßHÛÚ[™ÙO^ÙOOœÙ]\ØÊK\™Ù]˜[YJ_KÏ‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\ŒLX\™Ú[•ÜŒL[YÛ’][\Îˆ˜Ù[\ˆ‹›^Ü˜\ˆÜ˜\Ÿ_O‚ˆX™[Û\ÜÓ˜[YOH˜ˆÈˆİ[O^ŞØİ\œÛÜˆœÚ[\ˆŸ_O¼'äãˆ6o¶ã6b6,ö*ˆ
6*¶-vb6ã6,KÔŠO[œ]\OH™š[HˆXØÙ\Hš[XYÙKÊ‹\XØ][Û‹Üˆˆİ[O^ŞÙ\Ü^Nˆ››Û™HŸ_HÛÚ[™ÙO^ÜXÚÑš[_KÏÛX™[‚ˆØ]	‰Ü[ˆİ[O^ŞÙ›ÛÚ^™NŒL‹ÛÛÜˆ˜\ŠK[ÚÊHŸ_O¸§$ÈØ]›˜[Y_OÜÜ[ŸBˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^ÜØ]™_O¶*ö*6*ˆ6*¶.vaö+ÏØ]Û‚ˆÙ]‚ˆÛ\ÙÉ‰İ[O^ŞÛX\™Ú[•ÜÛÛÜ›\ÙËœİ\ÕÚ]
¸§$ÈŠOÈ˜\ŠK[ÚÊHˆ˜\ŠKY[™Ù\ŠH‹›ÛÚ^™NŒLË›ÛÙZYÚÌ_OÛ\ÙßOÜŸBˆÙ]ŸB‚ˆİXOOH›\İ‰‰]‚ˆ]ˆÛ\ÜÓ˜[YOH™š[\œÈˆİ[O^ŞÙ›^Ü˜\ˆÜ˜\‹Ø\X\™Ú[›İÛNŒL_O‚ˆÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆİ[O^ŞÛX^ÚYŒŒ_H˜[YO^Ù•\Ù\ŸHÛÚ[™ÙO^ÙOOœÙ]•\Ù\ŠK\™Ù]˜[YJ_OÜ[Ûˆ˜[YOHˆ¶aöavaöe6ªv)ö,v*6,v)öaÛÜ[Ûİ\Ù\œË›X\
OOÜ[ÛˆÙ^O^İKšYH˜[YO^İKšYOİK™š\œİÛ˜[Y_HİK›\İÛ˜[Y_OÛÜ[ÛŠ_OÜÙ[Xİ‚ˆÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆİ[O^ŞÛX^ÚYŒN_H˜[YO^Ù”™X\ÛÛŸHÛÚ[™ÙO^ÙOOœÙ]”™X\ÛÛŠK\™Ù]˜[YJ_OÜ[Ûˆ˜[YOHˆ¶aöavaöe6+öa6)öã6aÛÜ[ÛÜ™X\ÛÛœË›X\
OÜ[ÛˆÙ^O^Ü‹šYH˜[YO^Ü‹šYOÜ‹]_OÛÜ[ÛŠ_OÜÙ[Xİ‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^ÛØY[O¶)ö.vav)öaØ]Û‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ê
OOÜÙ]•\Ù\ŠˆŠNÜÙ]”™X\ÛÛŠˆŠNÜÙ][Y[İ]
ØY[
Nß_O¶o¶)öªOØ]Û‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ù^Ü[H\ØX›Y^ÈX[X[›[™İO¸©$È6+¶,vb6+6ã6)öªv,öaØ]Û‚ˆÙ]‚ˆØ[OO[[ÏÛ\ÜÓ˜[YOH›]]Y¶+ö,H6+v)öa6*6)ö,v«ö,6)ö,vã8 )Ü˜[›[™İOOLÏÛ\ÜÓ˜[YOH›]]Y¶*¶.vaö+öã6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‹Ü‚ˆ]ˆİ[O^ŞÛİ™\™›İÖˆ˜]]ÈŸ_OX›Hİ[O^ŞÙ›ÛÚ^™NŒL‹KZ[•ÚYÍŒ_OXY¶ªv)ö,v*6,Oİ¶,öav*İ¶.va¶b6)öaİ¶+öa6ã6aİ¶*¶)ö,vã6+İ¶o¶ã6b6,ö*İ¶*ö*6*¸ #6ªva¶a¶+öaÏİİİİXY›ÙO‚ˆØ[›X\
ÏOˆÙ^O^ØËšYO‚ˆİ[O^ŞÙ›ÛÙZYÚÌ_OØË\Ù\—Û˜[Y_Oİİ[O^ŞÙ›ÛÚ^™NŒLKÛÛÜˆ˜\ŠK[]]Y
HŸ_OØË\Ù\—Ü›Û_¸ %ŸOİ‚ˆØË]_Oİİ[O^ŞÙ›ÛÚ^™NŒLK__OØËœ™X\ÛÛ—İ]_¸ %ŸOİÙ˜JË˜ÛÛ[Z]Ú™]J_Oİ‚ˆØËš\×Ø]XÚY[Ï]ÛˆÛ\ÜÓ˜[YOH˜ˆˆİ[O^ŞÙ›ÛÚ^™NŒLKY[™ÎˆŒœŸ_HÛÛXÚÏ^Ê
OOšY]Ğ]
ËšY
_O¶av-6)öaö+öaÏØ]Ûˆ¸ %ŸOİ‚ˆİ[O^ŞÙ›ÛÚ^™NŒL__OØË˜Ü™X]YØWÛ˜[Y_¸ %ŸOİ‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆİ[O^ŞØÛÛÜˆ˜\ŠKY[™Ù\ŠH‹›ÛÚ^™NŒLKY[™ÎˆŒœŸ_HÛÛXÚÏ^Ê
OO™[
ËšY
_O¶+v,6`OØ]Ûİ‚ˆİŠ_Bˆİ›ÙOİX›OÙ]ŸBˆÙ]ŸB‚ˆİXOOHœ™X\ÛÛœÈ‰‰]‚ˆİ[O^ŞÙ›ÛÚ^™NŒLËÛÛÜˆ˜\ŠK[]]Y
H‹X\™Ú[›İÛNŒL_O¶+öa6)öã6a6)ö,ˆ6o¶ã6-8 #6*¶.v,vã6`x #6-6+öaÈ6*6,v)öã6*¶.vaö+ö)ö*‹ˆ6aöa¶«ö)öaH6*ö*6*ˆ6*¶.vaö+È6avã8 #6*¶b6)öaˆ6)ö,ˆ6)öã6aˆ6a6ã6,ö*ˆ6)öa¶*¶+¶)ö*6ªv,v+ËÜ‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\X\™Ú[›İÛNŒL‹›^Ü˜\ˆÜ˜\Ÿ_O‚ˆ[œ]Û\ÜÓ˜[YOHš[œ]ˆİ[O^ŞÙ›^ŒKZ[•ÚYŒŒŒ_HXÙZÛ\H¶.va¶b6)öaˆ6+öa6ã6a6+6+öã6+È
6av*öa6)öbÈ6*¶(ö+¶ã6,H6avªv,v,H6+ö,H6+v-¶b6,JHˆ˜[YO^Û™]Ô™X\ÛÛŸHÛÚ[™ÙO^ÙOOœÙ]™]Ô™X\ÛÛŠK\™Ù]˜[YJ_KÏ‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^ØY™X\ÛÛŸOŠÈ6)ö`v,¶b6+öaØ]Û‚ˆÙ]‚ˆÜ™X\ÛÛœË›[™İOOLÏÛ\ÜÓ˜[YOH›]]Y¶aöa¶b6,ˆ6+öa6ã6a6ã6*¶.v,vã6`H6a¶-6+öaÈ6)ö,ö*‹Ü‚ˆX›OXY¶.va¶b6)öaİ¶b6-¶.vã6*İ¶.vava6ã6)ö*İİİXY›ÙO‚ˆÜ™X\ÛÛœË›X\
OˆÙ^O^Ü‹šYO‚ˆİ[O^ŞÙ›ÛÙZYÚÌ_OÜ‹]_Oİ‚ˆÜ[ˆİ[O^ŞØÛÛÜœ‹š\×ØXİ]™OÈ˜\ŠK[ÚÊHˆ˜\ŠK[]]Y
HŸ_OÜ‹š\×ØXİ]™OÈ¶`v.v)öaˆ¶.¶ã6,v`v.v)öaŸOÜÜ[İ‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆİ[O^ŞÙ›ÛÚ^™NŒLKY[™ÎˆŒÜŸ_HÛÛXÚÏ^Ê
OOÙÙÛT™X\ÛÛŠŠ_OÜ‹š\×ØXİ]™OÈ¶.¶ã6,v`v.v)öaˆ¶`v.v)öaŸOØ]Ûˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆİ[O^ŞÙ›ÛÚ^™NŒLKY[™ÎˆŒÜ‹ÛÛÜˆ˜\ŠKY[™Ù\ŠHŸ_HÛÛXÚÏ^Ê
OO™[™X\ÛÛŠ‹šY
_O¶+v,6`OØ]Ûİ‚ˆİŠ_Bˆİ›ÙOİX›OŸBˆÙ]ŸBˆÙ]ŠNÂŸB‚™[˜İ[Ûˆ\Ù\Xİ]š]J
^ÂˆÛÛœİİ\Ù\œËÙ]\Ù\œ×O]\ÙTİ]J×JNÈÛÛœİİZYÙ]ZYO]\ÙTİ]JˆŠNÈÛÛœİÜKÙ]WO]\ÙTİ]JˆŠNÂˆÛÛœİÙœ›ÛKÙ]œ›ÛWO]\ÙTİ]JˆŠNÈÛÛœİİËÙ]×O]\ÙTİ]JˆŠNÈÛÛœİÙ]KÙ]]WO]\ÙTİ]J[
NÂˆÛÛœİÛØY[™ËÙ]ØY[™×O]\ÙTİ]J˜[ÙJNÈÛÛœİÙ\œ›Ü‹Ù]\œ›Ü—O]\ÙTİ]J	ÉÊNÈÛÛœİİ\Ù\œÑ\œ›Ü‹Ù]\Ù\œÑ\œ›Ü—O]\ÙTİ]J	ÉÊNÈÛÛœİÙ]Z[\ŞKÙ]]Z[\ŞWO]\ÙTİ]J˜[ÙJNÂˆÛÛœİ™\]Y\İY]\ÙT™YŠ
NÂˆ\ÙQY™™Xİ


OOÙ‹\Ù\œÊ
K[ŠÙ]\Ù\œÊK˜Ø]Ú
OOœÙ]\Ù\œÑ\œ›ÜŠK›Y\ÜØYÙ_	ö+ö,vã6)ö`v*ˆ6`vaö,v,ö*ˆ6ªv)ö,v*6,v)öaˆ6a¶)öavb6`v`ˆ6*6b6+ÉÊJNßK×JNÂˆÛÛœİØYX\Ş[˜Ê
OOÚYŠ]ZY
^ÜÙ]\œ›ÜŠ	öa6-ö`v)öbÈ6ã6ªH6ªv)ö,v*6,H6)öa¶*¶+¶)ö*6ªva¶ã6+Ë‰ÊNÜ™]\›ßXÛÛœİYœ›Û_™]È]J
KÒTÓÔİš[™Ê
KœÛXÙJL
NØÛÛœİ]ßÂˆYŠ
^ÜÙ]\œ›ÜŠ	ö*¶)ö,vã6+ˆ6-6,vb6.H6a¶*6)öã6+È6*6.v+È6)ö,ˆ6*¶)ö,vã6+ˆ6o¶)öã6)öaˆ6*6)ö-6+Ë‰ÊNÜ™]\›ßBˆÛÛœİ™\OJÊÜ™\]Y\İY˜İ\œ™[ÜÙ]ØY[™ÊYJNÜÙ]\œ›ÜŠ	ÉÊNÜÙ]]J[
NÂˆ^ØÛÛœİ™\İ[X]ØZ]ÑU
ØYZ[‹İ\Ù\‹XXİ]š]K\˜[™ÙOİ\Ù\—ÚYIÙ[˜ÛÙUT’PÛÛ\Û™[
ZY
_I™œ›ÛOIÙ[˜ÛÙUT’PÛÛ\Û™[
Š_IÏIÙ[˜ÛÙUT’PÛÛ\Û™[

_X
NÚYŠ™\OOO\™\]Y\İY˜İ\œ™[
\Ù]]J™\İ[
NßXØ]Ú
J^ÚYŠ™\OOO\™\]Y\İY˜İ\œ™[
\Ù]\œ›ÜŠK›Y\ÜØYÙ_	ö+ö,vã6)ö`v*ˆ6«ö,¶)ö,v-6`v.v)öa6ã6*ˆ6a¶)öavb6`v`ˆ6*6b6+ÉÊNßYš[˜[^ÚYŠ™\OOO\™\]Y\İY˜İ\œ™[
\Ù]ØY[™Ê˜[ÙJNßHNÂˆÛÛœİ›]JÙXÊOOÈÙXÏJÜÙXßÈÛÛœİSX]™›ÛÜŠÙXËÌÍŒ
KOSX]™›ÛÜŠ
ÙXÉLÍŒ
KÍŒ
NÈ™]\›ˆ
Ù˜J
JÈˆ6,ö)ö.v*ˆˆˆŠJÙ˜JJJÈˆ6+ö`¶ã6`¶aÈÈNÂˆÛÛœİš[\™Y]\Ù\œË™š[\ŠOOÈÛÛœİÏJK™š\œİÛ˜[YJÈˆŠİK›\İÛ˜[YJÈˆŠÊKœ›ÛWİ]_ˆŠJNÈ™]\›ˆ\_Ëš[™^ÙŠJOLÈJNÂˆÛÛœİÙ[˜[YOJ
OOÈÛÛœİO]\Ù\œË™š[™
OšYO]ZY
NÈ™]\›ˆOÊK™š\œİÛ˜[YJÈˆŠİK›\İÛ˜[YJNˆˆÈNÂˆÛÛœİ^Ü^Ù[J
OOÈYŠY]J\™]\›ÈÛÛœİ›İÜÏVÂˆÈ¶ªv)ö,v*6,H‹Ù[˜[YJ
WKÈ¶)ö,ˆ6*¶)ö,vã6+ˆ‹“X™[
]K™œ›ÛJWKÈ¶*¶)È6*¶)ö,vã6+ˆ‹“X™[
]KÊWKˆÈ¶av+ö*ˆ6)ö,ö*¶`v)ö+öaÈ6)ö,ˆ6*6,va¶)öavaÈ‹›]
]K\ØYÙWÜÙXÛÛ™ÊWKÈ¶av+ö*ˆ6,vb6-6a¸ #6*6b6+öaˆ6)öã6a¶*¶,va¶*ˆ‹›]
]K›Û›[™WÜÙXÛÛ™ÊWKˆÈ¶av+ö*ˆ6,vb6-6a¸ #6*6b6+öaˆÔÈ‹›]
]K™Ü×ÛÛ—ÜÙXÛÛ™ÊWKÈ¶)öb6a6ã6aˆ6b6,vb6+È‹]K™š\œİÛÙÚ[ÙšŠ]K™š\œİÛÙÚ[ŠNˆ¸ %—KÈ¶(¶+¶,vã6aˆ6+¶,vb6+‹]K›\İÛÙÛİ]ÙšŠ]K›\İÛÙÛİ]
Nˆ¸ %—WNÂˆÛÛœİÜÏVÖ][Ë˜[ØWİ×ÜÚY]
›İÜÊNÈÛÛœİØVÖ][Ë˜›ÛÚ×Û™]Ê
NÈÖ][Ë˜›ÛÚ×Ø\[™ÜÚY]
Ø‹ÜË¶`v.v)öa6ã6*ˆŠNÈÖÜš]Qš[JØ‹6`v.v)öa6ã6*—ÉÜÙ[˜[YJ
_KŞ
NÈNÂˆËÈ6+¶,vb6+6ã6)öªv,öa6,vã6,ˆ6.vava6ªv,v+Îˆ6,ö)ö.v)ö*ˆ6)ö,ö*¶`v)ö+öaö#6+¶)öavb6-6ãÔÈ6b6`¶-ö.vã6)öã6a¶*¶,va¶*ˆ
6)ö,ˆ6,ö,vb6,H6*6)È6,¶av)öaˆ6-6av,öã
BˆÛÛœİ^Ü]Z[X\Ş[˜Ê
OOÈYŠ]ZY
\™]\›ˆ[\
¶ã6ªH6ªv)ö,v*6,H6,v)È6)öa¶*¶+¶)ö*6ªva¶ã6+ÈŠNÂˆÛÛœİYœ›Û_™]È]J
KÒTÓÔİš[™Ê
KœÛXÙJL
NÈÛÛœİ]ßÂˆYŠ
\™]\›ˆÙ]\œ›ÜŠ	ö*¶)ö,vã6+ˆ6-6,vb6.H6a¶*6)öã6+È6*6.v+È6)ö,ˆ6*¶)ö,vã6+ˆ6o¶)öã6)öaˆ6*6)ö-6+Ë‰ÊNÂˆÙ]]Z[\ŞJYJNÂˆ^ÂˆÛÛœİ™\ÏX]ØZ]™]Ú
	ĞTWĞTÑ_KØYZ[‹İ\Ù\‹XXİ]š]KÙ^Üİ\Ù\—ÚYIİZYI™œ›ÛOIÙŸIÏIİXÚXY\œÎÚÊ
_JNÂˆYŠ\™\Ë›ÚÊH›İÈ™]È\œ›ÜŠ¶+¶-ö)È6+ö,H6+ö,vã6)ö`v*ˆ6`v)öã6aŠNÂˆÛÛœİ›ØX]ØZ]™\Ë˜›ØŠ
NÈÛÛœİOYØİ[Y[˜Ü™X]Q[[Y[
˜HŠNÂˆÛÛœİ\›UT“˜Ü™X]SØš™XİT“
›ØŠNØKš™Y]\›ÈK™İÛ›ØYX6,vã6,—ö.vava6ªv,v+×ÉÜÙ[˜[YJ
_WÉÙŸWÉİK˜Üİ˜ÈK˜ÛXÚÊ
NÜÙ][Y[İ]


OO•T“œ™]›ÚÙSØš™XİT“
\›
KŒ
NÂˆXØ]Ú
J^ÈÙ]\œ›ÜŠK›Y\ÜØYÙ_¶+¶-ö)È6+ö,H6+ö,vã6)ö`v*ˆ6,vã6,ˆ6.vava6ªv,v+ÈŠNÈYš[˜[^ÜÙ]]Z[\ŞJ˜[ÙJNßBˆNÂˆËÈ6+¶,vb6+6ã6)öªv,öa6`v.v)öa6ã6*ˆ6aöavaöe6ªv)ö,v*6,v)öaˆ
6«ö,¶)ö,v-6ªva6ã
BˆÛÛœİØ[\ŞKÙ][\ŞWO]\ÙTİ]J˜[ÙJNÂˆÛÛœİ^Ü[X\Ş[˜Ê
OOÂˆÛÛœİYœ›Û_™]È]J
KÒTÓÔİš[™Ê
KœÛXÙJL
NÈÛÛœİ]ßÂˆYŠ
\™]\›ˆÙ]\œ›ÜŠ	ö*¶)ö,vã6+ˆ6-6,vb6.H6a¶*6)öã6+È6*6.v+È6)ö,ˆ6*¶)ö,vã6+ˆ6o¶)öã6)öaˆ6*6)ö-6+Ë‰ÊNÂˆÙ][\ŞJYJNÂˆ^ÂˆÛÛœİX]ØZ]ÑU
ØYZ[‹İ\Ù\‹XXİ]š]KX[Ùœ›ÛOIÙŸIÏIİX
NÂˆYŠ\Ÿ\‹œ[Ü_\‹œ[ÜK›[™İ
^È[\
¶+ö)ö+öaø #6)öã6*6,v)öã6)öã6aˆ6*6)ö,¶aÈ6ã6)ö`v*ˆ6a¶-6+ÈŠNÈÙ][\ŞJ˜[ÙJNÈ™]\›ÈBˆÛÛœİÛÛÏVÈ¶a¶)öaH‹¶,öav*ˆ‹¶av+ö*ˆ6)ö,ö*¶`v)ö+öaÈ
6+ö`¶ã6`¶aÊH‹¶av+ö*ˆ6(¶a¶a6)öã6aˆ
6+ö`¶ã6`¶aÊH‹¶av+ö*ˆÔÈ6,vb6-6aˆ
6+ö`¶ã6`¶aÊH‹¶)ö,ö*¶`v)ö+öaÈ6)ö,ˆ”ˆ‹¶o¶ã6)öavªH6)ö,v,ö)öa6ã‹¶o¶ã6)öavªH6(¶*6b6a¶av)öaˆ‹¶*¶.v+ö)ö+È6*¶.vaö+ö)ö*ˆ—NÂˆÛÛœİ›İÜÏ\‹œ[ÜK›X\
O–Ü›˜[YKœ›ÛWİ]_ˆ‹X]œ›İ[™

\ØYÙWÜÙXÛÛ™ß
KÍŒ
KX]œ›İ[™

›Û›[™WÜÙXÛÛ™ß
KÍŒ
KX]œ›İ[™

™Ü×ÛÛ—ÜÙXÛÛ™ß
KÍŒ
Kœ—İ\ÙYÈ¶*6a6aÈˆ¶+¶ã6,H‹œÛ\×İİ[œÛ\×ØX›Û›X[Ÿ˜ÛÛ[Z]Y[×ØÛİ[JNÂˆÛÛœİÜÏVÖ][Ë˜[ØWİ×ÜÚY]
ØÛÛË‹‹œ›İÜ×JNÈÛÛœİØVÖ][Ë˜›ÛÚ×Û™]Ê
NÂˆÖ][Ë˜›ÛÚ×Ø\[™ÜÚY]
Ø‹ÜË¶`v.v)öa6ã6*ˆ6aöavaÈ6ªv)ö,v*6,v)öaˆŠNÈÖÜš]Qš[JØ‹6`v.v)öa6ã6*—öaöava×öªv)ö,v*6,v)öa—ÉÙŸWÉİKŞ
NÂˆXØ]Ú
J^È[\
K›Y\ÜØYÙ_¶+¶-ö)ÈŠNÈBˆÙ][\ŞJ˜[ÙJNÂˆNÂˆ™]\›Š]ˆÛ\ÜÓ˜[YOHœ[™[YZ[‹]ÛÜšÜÜXÙK\YÙH\Ù\‹XXİ]š]K\YÙH]ˆÛ\ÜÓ˜[YOH\Ù\‹XXİ]š]KZ[›ÈÏ¶«ö,¶)ö,v-6`v.v)öa6ã6*ˆ6ªv)ö,v*6,v)öaÚÏ¶av+ö*ˆ6)ö,ö*¶`v)ö+öaÈ6)ö,ˆ6*6,va¶)öavaö#6)ö*¶-v)öa6)öã6a¶*¶,va¶*¶#ÔÈ6b6,vb6ã6+ö)ö+öaö)öã6-6*6ªvaÈ6,v)È6+ö,H6*6)ö,¶aöe6+öa6+¶b6)öaÈ6*6,v,v,öã6ªva¶ã6+ËÜÙ]‚ˆİ\Ù\œÑ\œ›Ü‰‰Û\ÜÓ˜[YOHÛÜšÜÜXÙKZ[›[™KY\œ›Üˆˆ›ÛOH˜[\İ\Ù\œÑ\œ›ÜŸOÜŸBˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\›^Ü˜\ˆÜ˜\‹[YÛ’][\Îˆ™›^Y[™Ÿ_O‚ˆ]X™[Û\ÜÓ˜[YOH›X™[¶+6,ö*¶+6b6ã6ªv)ö,v*6,OÛX™[[œ]Û\ÜÓ˜[YOHš[œ]ˆXÙZÛ\H¶a¶)öaKö,öav*¸ )ˆˆ˜[YO^Ü_HÛÚ[™ÙO^ÙOOœÙ]JK\™Ù]˜[YJ_Hİ[O^ŞÛX^ÚYŒMÌ_KÏÙ]‚ˆ]X™[Û\ÜÓ˜[YOH›X™[¶ªv)ö,v*6,OÛX™[Ù[XİÛ\ÜÓ˜[YOHš[œ]ˆİ[O^ŞÛX^ÚYŒ_H˜[YO^İZYHÛÚ[™ÙO^ÙOOÜÙ]ZY
K\™Ù]˜[YJNÜÙ]]J[
NÜÙ]\œ›ÜŠ	ÉÊNÜ™\]Y\İY˜İ\œ™[
ÊÎÜÙ]ØY[™Ê˜[ÙJNß_OÜ[Ûˆ˜[YOHˆ¶)öa¶*¶+¶)ö*8 )ÛÜ[ÛÙš[\™Y›X\
OOÜ[ÛˆÙ^O^İKšYH˜[YO^İKšYOİK™š\œİÛ˜[Y_HİK›\İÛ˜[Y_H8 %İKœ›ÛWİ]_OÛÜ[ÛŠ_OÜÙ[XİÙ]‚ˆ]X™[Û\ÜÓ˜[YOH›X™[¶)ö,ˆ6*¶)ö,vã6+ÛX™[œ‹Ï‘]H˜[YO^Ùœ›Û_HÛÚ[™ÙO^ÜÙ]œ›Û_HXÙZÛ\H¶)ö,ˆ6*¶)ö,vã6+ˆ‹ÏÙ]‚ˆ]X™[Û\ÜÓ˜[YOH›X™[¶*¶)È6*¶)ö,vã6+ÛX™[œ‹Ï‘]H˜[YO^İßHÛÚ[™ÙO^ÜÙ]ßHXÙZÛ\H¶*¶)È6*¶)ö,vã6+ˆ‹ÏÙ]‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^ÛØYH\ØX›Y^ÛØY[™ßOÛØY[™ÏÉö+ö,H6+v)öa6+ö,vã6)ö`v*¸ )‰Î‰öa¶av)öã6-6«ö,¶)ö,v-	ßOØ]Û‚ˆÙ]I‰]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ù^Ü^Ù[O¸«!È6+¶,vb6+6ã^Ù[
6+¶a6)ö-vaÊOØ]ÛŸBˆİZY	‰]ÛˆÛ\ÜÓ˜[YOH˜ˆˆ\ØX›Y^Ù]Z[\Ş_HÛÛXÚÏ^Ù^Ü]Z[OÙ]Z[\ŞOÉö+ö,H6+v)öa6+ö,vã6)ö`v*¸ )‰Î‰ø«!È6+¶,vb6+6ã6)öªv,öa6,vã6,ˆ6.vava6ªv,v+ÉßOØ]ÛŸBˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ù^Ü[H\ØX›Y^Ø[\Ş_Hİ[O^ŞØ˜XÚÙÜ›İ[™ˆˆÌÍ™H‹ÛÛÜˆˆÙ™™ˆŸ_OØ[\ŞOÈ¶+ö,H6+v)öa6(¶av)ö+öaø #6,ö)ö,¶ã8 )ˆˆ¸«!È6+¶,vb6+6ã6)öªv,öa6aöavaöe6ªv)ö,v*6,v)öaˆŸOØ]ÛÙ]‚ˆÙ\œ›Ü‰‰]ˆÛ\ÜÓ˜[YOHÛÜšÜÜXÙKZ[›[™KY\œ›Üˆˆ›ÛOH˜[\Ù\œ›ÜŸOÙ]ŸBˆÈY]I‰ˆ[ØY[™É‰ˆY\œ›Ü‰‰]ˆÛ\ÜÓ˜[YOH\Ù\‹XXİ]š]KY[\Hˆ›ÛOHœİ]\È¶ã6ªH6ªv)ö,v*6,H6b6*6)ö,¶aöe6*¶)ö,vã6+¶ã6,v)È6)öa¶*¶+¶)ö*6ªva¶ã6+ö#6,öo¶,È0ªöa¶av)öã6-6«ö,¶)ö,v-0®È6,v)È6*6,¶a¶ã6+ËÙ]ŸBˆÙ]I‰]ˆÛ\ÜÓ˜[YOHšÜ\Èˆİ[O^ŞÛX\™Ú[•ÜŒM_O‚ˆ]ˆÛ\ÜÓ˜[YOHšÜH]ˆÛ\ÜÓ˜[YOH›ˆÙ›]
]K\ØYÙWÜÙXÛÛ™Ê_OÙ]]ˆÛ\ÜÓ˜[YOH›¶av+ö*ˆ6)ö,ö*¶`v)ö+öaÈ6)ö,ˆ6*6,va¶)öavaÏÙ]Ù]‚ˆ]ˆÛ\ÜÓ˜[YOHšÜH]ˆÛ\ÜÓ˜[YOH›ˆÙ›]
]K›Û›[™WÜÙXÛÛ™Ê_OÙ]]ˆÛ\ÜÓ˜[YOH›¶av+ö*ˆ6,vb6-6a¸ #6*6b6+öaˆ6)öã6a¶*¶,va¶*Ù]Ù]‚ˆ]ˆÛ\ÜÓ˜[YOHšÜH]ˆÛ\ÜÓ˜[YOH›ˆÙ›]
]K™Ü×ÛÛ—ÜÙXÛÛ™Ê_OÙ]]ˆÛ\ÜÓ˜[YOH›¶av+ö*ˆ6,vb6-6a¸ #6*6b6+öaˆÔÏÙ]Ù]‚ˆ]ˆÛ\ÜÓ˜[YOHšÜH]ˆÛ\ÜÓ˜[YOH›ˆÙ]K™š\œİÛÙÚ[ÙšŠ]K™š\œİÛÙÚ[ŠNˆ¸ %ŸOÙ]]ˆÛ\ÜÓ˜[YOH›¶)öb6a6ã6aˆ6b6,vb6+ÏÙ]Ù]‚ˆ]ˆÛ\ÜÓ˜[YOHšÜH]ˆÛ\ÜÓ˜[YOH›ˆÙ]K›\İÛÙÛİ]ÙšŠ]K›\İÛÙÛİ]
Nˆ¸ %ŸOÙ]]ˆÛ\ÜÓ˜[YOH›¶(¶+¶,vã6aˆ6+¶,vb6+Ù]Ù]‚ˆ]ˆÛ\ÜÓ˜[YOHšÜHˆİ[O^ŞØ›Ü™\ÛÛÜ™]Kœ—İ\ÙYÈˆÙLŒØM[™Yš[™Y_O]ˆÛ\ÜÓ˜[YOH›ˆˆİ[O^ŞØÛÛÜ™]Kœ—İ\ÙYÈˆÙLŒØMˆˆÌM˜L˜H‹›ÛÚ^™NŒN_OÙ]Kœ—İ\ÙYÈ¶*6a6aÈˆ¶+¶ã6,HŸOÙ]]ˆÛ\ÜÓ˜[YOH›¶)ö,ö*¶`v)ö+öaÈ6)ö,ˆ”ˆ
6`vã6a6*¶,v-6ªvaŠOÙ]Ù]‚ˆÙ]ŸBˆÙ]I‰™]Kœ—ÜÜ[œÉ‰™]Kœ—ÜÜ[œË›[™İŒ	‰]ˆÛ\ÜÓ˜[YOHœ[™[ˆİ[O^ŞÛX\™Ú[•ÜŒM›Ü™\ÛÛÜˆˆÙŒØÌØHŸ_O‚ˆÈİ[O^ŞØÛÛÜˆˆÙLŒØMŸ_O¶,¶av)öa¸ #6aö)öã6,vb6-6a¸ #6*6b6+öaˆ6`vã6a6*¶,v-6ªvaˆ
Ù˜J]Kœ—ÜÜ[œË›[™İ
_JOÚÏ‚ˆ™\ÜÛœÚ]™UX›OXYˆÏİ¶,vb6-6aˆ6-6+Ïİ¶+¶)öavb6-6-6+ÏİİİXY‚ˆ›ÙOÙ]Kœ—ÜÜ[œË›X\

ËJOOˆÙ^O^Ú_OÙ˜JJÌJ_OİÙšŠÖÌJ_OİÙšŠÖÌWJ_OİİŠ_Oİ›ÙOÔ™\ÜÛœÚ]™UX›O‚ˆÙ]ŸBˆÙ]I‰™]Kœ—Ù]™[É‰™]Kœ—Ù]™[Ë›[™İŒ	‰]ˆİ[O^ŞÛX\™Ú[•ÜŒLŸ_O‚ˆÈİ[O^ŞØÛÛÜˆˆÙLŒØMŸ_O¶,vb6ã6+ö)ö+öaö)öã6-6*6ªvaÈ6b6ªv-6b6,HTÚÏ‚ˆ™\ÜÛœÚ]™UX›OXY¶,¶av)öaİ¶b6-¶.vã6*İ¶ªv-6b6,HTİ’TİİİXY‚ˆ›ÙOÙ]Kœ—Ù]™[Ë›X\

KJOOˆÙ^O^Ú_O‚ˆÙšŠK˜]
_Oİ‚ˆÜ[ˆİ[O^ŞØÛÛÜ™Kœİ]OÈˆÙLŒØMˆˆÌM˜L˜HŸ_OÙKœİ]OÈ¶`vã6a6*¶,v-6ªvaˆ6,vb6-6aˆˆ¶+¶)öavb6-ŸOÜÜ[İ‚ˆİ[O^ŞÙ›ÛÙZYÚÌÛÛÜŠK˜Ûİ[I‰™K˜Ûİ[HOOH’TˆŠOÈˆÙMÍÌˆˆš[š\š]Ÿ_H\H›ˆÙK˜Ûİ[_¸ %ŸOİ‚ˆ\H›ˆˆİ[O^ŞÙ›ÛÚ^™NŒL__OÙKš\¸ %ŸOİ‚ˆİŠ_Oİ›ÙOÔ™\ÜÛœÚ]™UX›O‚ˆÙ]ŸBˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÛX\™Ú[•ÜŒL›ÛÚ^™NŒLŸ_O¶av+ö*ˆ6,vb6-6a‹ö+¶)öavb6-6*6b6+öaˆ6)öã6a¶*¶,va¶*ˆ6bÔÈ6)ö,ˆ6)öoˆ6avb6*6)öã6a6)ö,v,ö)öa6avã8 #6-6b6+È6b6*6,v)öã6ªv)ö,v*6,v)öa¶ã6ªvaÈ6)öoˆ6a¶-v*6+ö)ö,va¶+È6+ö,H6+ö,ö*¶,v,È6)ö,ö*‹Ü‚ˆÙ]ŠNÂŸB‚™[˜İ[Ûˆ™\Ù[Ú\

^ÂˆÛÛœİÙ]KÙ]]WO]\ÙTİ]J[
NÂˆÛÛœİÜ™Yœ™\Ú›ØY\ŞK\œ›ÜŸO]\ÙSX[X[Û˜\Úİ


OO™‹œ™\Ù[İ]Ê
K[ŠÙ]]JJNÂˆYŠY]JH™]\›ˆ]ˆÛ\ÜÓ˜[YOHœ[™[Ï¶a¶avb6+ö)ö,H6,¶a¶+öaöe6,v)öa¶a¶+ö«ö)öaˆ6+v)ö-¶,OÚÏÙ\œ›ÜÏ›ÛOH˜[\Ù\œ›ÜŸOÜÛ\ÜÓ˜[YOH›]]Y¶+ö,H6+v)öa6*6)ö,v«ö,6)ö,vã8 )ÜŸO]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆ\ØX›Y^Ø\Ş_HÛÛXÚÏ^ÛØYO¶*6aø #6,vb6,¶,v,ö)öa¶ãØ]ÛÙ]ÂˆÛÛœİ[Y]K›[™\ß×NÂˆÛÛœİÚ]š]™\œÏX[™š[\ŠO›œ™\Ù[Œ
KœÛÜ

KŠOO˜‹œ™\Ù[XKœ™\Ù[
NÂˆÛÛœİ™\›ÏX[™š[\ŠOˆ[œ™\Ù[œ™\Ù[OOL
NÂˆÛÛœİX^]Ú]š]™\œË›[™İİÚ]š]™\œÖÌKœ™\Ù[ŒNÂˆ™]\›Š]ˆÛ\ÜÓ˜[YOHœ[™[YZ[‹]ÛÜšÜÜXÙK\YÙHÏ¶a¶avb6+ö)ö,H6,¶a¶+öaöe6,v)öa¶a¶+ö«ö)öaˆ6+v)ö-¶,H6+ö,H6+¶-öb6-ÂˆÜ[ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\_OÜ[ˆÛ\ÜÓ˜[YOH˜ˆÈ¶+6av.H6ªvaˆÙ˜J]Kİ[Ü™\Ù[
_OÜÜ[‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆ\ØX›Y^Ø\Ş_HÛÛXÚÏ^ÛØYO¶*6aø #6,vb6,¶,v,ö)öa¶ãØ]ÛÜÜ[ÚÏ‚ˆİÚ]š]™\œË›[™İÏ]ˆİ[O^ŞÙ\Ü^Nˆ™›^‹›^\™Xİ[Ûˆ˜ÛÛ[[ˆ‹Ø\X\™Ú[•ÜŸ_O‚ˆİÚ]š]™\œË›X\
OÈÛÛœİİSX]œ›İ[™

œ™\Ù[ÛX^
JŒL
NÂˆ™]\›Š]ˆÙ^O^Û›[™WÚYHİ[O^ŞÙ\Ü^Nˆ™›^‹[YÛ’][\Îˆ˜Ù[\ˆ‹Ø\ŒL_O‚ˆ]ˆİ[O^ŞÛZ[•ÚYŒLÌ›ÛÚ^™NŒLË^[YÛˆ›YŸ_O‚ˆ¶+¶-ÈÛ˜ÛÙ_¸ %ŸOØˆÜ[ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒL__OˆŞÙ˜J›[™WÚY
_OÜÜ[‚ˆÛ›ÜšYÚ[Ï]ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒL__OÛ›ÜšYÚ[Ÿ^Û™\İ[˜][ÛØ8¡¤	Û™\İ[˜][ÛŸXˆˆŸOÙ]›[BˆÙ]‚ˆ]ˆİ[O^ŞÙ›^ŒK˜XÚÙÜ›İ[™ˆˆÙYYŒYÈ‹›Ü™\”˜Y]\ÎZYÚŒ‹ÜÚ][Ûˆœ™[]]™H‹İ™\™›İÎˆšY[ˆŸ_O‚ˆ]ˆİ[O^ŞİÚYœİ
È‰H‹ZYÚˆŒL	H‹˜XÚÙÜ›İ[™ˆ›[™X\‹YÜ˜YY[
LYËÌØMY‹ÌM˜L˜JH‹›Ü™\”˜Y]\Î˜[œÚ][ÛˆÚY\ÈŸ_OÙ]‚ˆÜ[ˆİ[O^ŞÜÜÚ][Ûˆ˜XœÛÛ]H‹šYÚÜŒ[™RZYÚˆŒœ‹›ÛÚ^™NŒL‹›ÛÙZYÚÌÛÛÜœİÈˆÙ™™ˆˆˆÌØMYˆŸ_OÙ˜Jœ™\Ù[
_H6a¶`v,OÜÜ[‚ˆÙ]‚ˆÙ]ŠNÈJ_BˆÙ]Û\ÜÓ˜[YOH›]]Yˆİ[O^Şİ^[YÛˆ˜Ù[\ˆ‹Y[™ÎˆŒŒŸ_O¶+ö,H6+v)öa6+v)ö-¶,H6aöã6¡ˆ6,v)öa¶a¶+öaø #6)öã6+ö,H6aöã6¡ˆ6+¶-öã6+v)ö-¶,H6a¶ã6,ö*‹ÜŸB‚ˆŞ™\›Ë›[™İŒ	‰]ˆİ[O^ŞÛX\™Ú[•ÜŒN_O‚ˆİ[O^ŞÛX\™Ú[ˆœŸ_O¶+¶-öb6-È6*6+öb6aˆ6,v)öa¶a¶+öaöe6+v)ö-¶,H
Ù˜J™\›Ë›[™İ
_JOÚ‚ˆ]ˆİ[O^ŞÙ\Ü^Nˆ™›^‹›^Ü˜\ˆÜ˜\‹Ø\Ÿ_O‚ˆŞ™\›Ë›X\
OÜ[ˆÙ^O^Û›[™WÚYHÛ\ÜÓ˜[YOH˜˜YÙH‹[›Èˆİ[O^ŞÙ›ÛÚ^™NŒLŸ_O¶+¶-ÈÛ˜ÛÙ_¸ %ŸHÜ[ˆİ[O^ŞÛÜXÚ]N‹ß_OˆŞÙ˜J›[™WÚY
_OÜÜ[ÜÜ[Š_BˆÙ]‚ˆÙ]ŸBˆİ[O^ŞÙ›ÛÚ^™NŒL‹ÛÛÜˆ˜\ŠK[]]Y
H‹X\™Ú[•ÜŒM_O¶a¶avb6+ö)ö,H6*6aø #6-vb6,v*ˆ6+ö,ö*¶ã6*6aø #6,vb6,ˆ6avã8 #6-6b6+ö&È6+¶-öb6-È6+ö)ö,v)öã6,v)öa¶a¶+öaÈ6*6aø #6*¶,v*¶ã6*6*6ã6-6*¶,vã6aˆ6*6aÈ6ªvav*¶,vã6aˆ6a¶av)öã6-6+ö)ö+öaÈ6avã8 #6-6b6a¶+È6b6+¶-öb6-È6*6+öb6aˆ6,v)öa¶a¶+öaÈ6+6+ö)ö«ö)öa¶aÈ6`vaö,v,ö*ˆ6-6+öaø #6)öa¶+ËÜ‚ˆÙ\œ›Ü‰‰›ÛOH˜[\Ù\œ›ÜŸOÜŸBˆÙ]ŠNÂŸB‚™[˜İ[Ûˆ™\Ù[İ]Ê
^ÂˆÛÛœİÙ]KÙ]]WO]\ÙTİ]J[
NÈÛÛœİÜKÙ]WO]\ÙTİ]JˆŠNÂˆÛÛœİÜ™Yœ™\Ú›ØY\ŞK\œ›ÜŸO]\ÙSX[X[Û˜\Úİ


OO™‹œ™\Ù[İ]Ê
K[ŠÙ]]JJNÂˆÛÛœİÚ\™Y]\ÙT™YŠ
NÂˆËÈ6`v`¶-È6+¶-öb6-öã6ªvaÈ6+v+ö)ö`¶a6ìH6a¶`v,H6+v)ö-¶,H6+ö)ö,va¶+È
6*6,v)öã6,ö,v.v*ˆ6b6b6-¶b6+JBˆÛÛœİ™\Ù[OT™XXİ\ÙSY[[Ê

OOŠ]OË›[™\ß×JK™š[\ŠOŠœ™\Ù[
OLJKœÛÜ

KŠOO˜‹œ™\Ù[XKœ™\Ù[
KÙ]WJNÂˆ\ÙQY™™Xİ


OOÂˆYŠXÚ\™Y‹˜İ\œ™[\™\Ù[K›[™İ
H™]\›ÂˆÛÛœİÜ\™\Ù[KœÛXÙJMJNÂˆ™]\›ˆÚ[İ[Ú\


OO–ØÚ\™Y‹˜İ\œ™[İ\Nˆ˜˜\ˆ‹]NÛX™[ÎÜ›X\
Oˆ¶+¶-ÈŠÊ˜ÛÙ_›[™WÚY
JKˆ]\Ù]Î–ŞÛX™[ˆ¶*¶.v+ö)ö+È6+v)ö-¶,H‹]NÜ›X\
O›œ™\Ù[
K˜XÚÙÜ›İ[™ÛÛÜˆˆÌØMYˆ‹›Ü™\”˜Y]\ÎŸW_KˆÜ[ÛœÎÚ[™^^\ÎˆH‹YÚ[œÎÛYÙ[™Ù\Ü^N™˜[Ù__KØØ[\ÎŞİXÚÜÎÙ›ÛÙ˜[Z[Nˆ•˜^š\›X]ˆŸK™XÚ\Ú[ÛŒ_KNİXÚÜÎÙ›ÛÙ˜[Z[Nˆ•˜^š\›X]ˆŸ_____WJNÂˆKÜ™\Ù[WJNÂˆYŠY]JH™]\›ˆ]ˆÛ\ÜÓ˜[YOHœ[™[Ï¶(¶av)ö,H6a6+v.6aø #6)öã6+v)ö-¶,vã6aˆ6+ö,H6+¶-öb6-ÏÚÏÙ\œ›ÜÏ›ÛOH˜[\Ù\œ›ÜŸOÜÛ\ÜÓ˜[YOH›]]Y¶+ö,H6+v)öa6*6)ö,v«ö,6)ö,vã8 )ÜŸO]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆ\ØX›Y^Ø\Ş_HÛÛXÚÏ^ÛØYO¶*6aø #6,vb6,¶,v,ö)öa¶ãØ]ÛÙ]ÂˆÛÛœİ\›O\Kš[J
NÂˆÛÛœİ›İÜÏ\™\Ù[K™š[\ŠOˆ]\›Hˆ
˜ÛÙI‰”İš[™Ê˜ÛÙJKš[˜ÛY\Ê\›JJHˆ
›ÜšYÚ[‰‰››ÜšYÚ[‹š[˜ÛY\Ê\›JJHˆ
™\İ[˜][Û‰‰›™\İ[˜][Û‹š[˜ÛY\Ê\›JJJNÂˆ™]\›Š]ˆÛ\ÜÓ˜[YOHœ[™[YZ[‹]ÛÜšÜÜXÙK\YÙHÏ¶(¶av)ö,H6a6+v.6aø #6)öã6+v)ö-¶,vã6aˆ6+ö,H6+¶-öb6-ÂˆÜ[ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\_OÜ[ˆÛ\ÜÓ˜[YOH˜ˆÈ¶+6av.H6ªvaˆÙ˜J]Kİ[Ü™\Ù[
_OÜÜ[ÜÜ[ÚÏ‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\X\™Ú[›İÛNŒL_O‚ˆ[œ]Û\ÜÓ˜[YOHš[œ]ˆİ[O^ŞÛX^ÚYŒŒ_HXÙZÛ\H¶`vã6a6*¶,H6*6,H6)ö,ö)ö,È6a¶)öaKöªv+È6+¶-È6ã6)È6av*6+ö)Ëöav`¶-v+Èˆ˜[YO^Ü_HÛÚ[™ÙO^ÙOOœÙ]JK\™Ù]˜[YJ_KÏ‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆ\ØX›Y^Ø\Ş_HÛÛXÚÏ^ÛØYO¶*6aø #6,vb6,¶,v,ö)öa¶ãØ]Û‚ˆÙ]‚ˆÜ™\Ù[K›[™İŒ	‰]ˆİ[O^ŞÛX\™Ú[›İÛNŒM_Oˆİ[O^ŞÙ›ÛÚ^™NŒLß_O¶a¶avb6+ö)ö,H6a6+v.6aø #6)öã6+v)ö-¶,vã6aˆ
6+¶-öb6-È6`v.v)öa
NØØ[˜\È™Y^ØÚ\™YŸHZYÚHŒLŒØØ[˜\ÏÙ]ŸBˆX›OXY¶,v+öã6`Oİ¶ªv+È6+¶-Ïİ¶av*6+ö)Ïİ¶av`¶-v+Ïİ¶*¶.v+ö)ö+È6+v)ö-¶,OİİİXY‚ˆ›ÙOÜ›İÜË›[™İÜ›İÜË›X\

JOOˆÙ^O^Û›[™WÚYO‚ˆÙ˜JJÌJ_OİÛ˜ÛÙ_¸ %ŸOİÛ›ÜšYÚ[Ÿ¸ %ŸOİÛ™\İ[˜][ÛŸ¸ %ŸOİ‚ˆˆİ[O^ŞØÛÛÜ›œ™\Ù[ŒÈˆÌØMYˆˆ˜\ŠK[]]Y
HŸ_OÙ˜Jœ™\Ù[
_OØİİŠBˆÛÛÜ[^Í_HÛ\ÜÓ˜[YOH›]]Yˆİ[O^Şİ^[YÛˆ˜Ù[\ˆŸ_O¶+ö,H6+v)öa6+v)ö-¶,H6aöã6¡ˆ6+¶-öã6a¶ã6,vb6ã6+v)ö-¶,H6a¶+ö)ö,v+ÏİİŸOİ›ÙOİX›O‚ˆİ[O^ŞÙ›ÛÚ^™NŒL‹ÛÛÜˆ˜\ŠK[]]Y
H‹X\™Ú[•Ü_O¶`v`¶-È6+¶-öb6-È6+ö)ö,v)öã6+v+ö)ö`¶a6ã6ªH6a¶ã6,vb6ã6+v)ö-¶,H6a¶av)öã6-6+ö)ö+öaÈ6avã8 #6-6b6a¶+Ëˆ6*6)È6+öªvavaöe6*6aø #6,vb6,¶,v,ö)öa¶ã6*¶)ö,¶aÈ6avã8 #6-6b6+ËÜ‚ˆÙ\œ›Ü‰‰›ÛOH˜[\Ù\œ›ÜŸOÜŸBˆÙ]ŠNÂŸB‚™[˜İ[ÛˆÛİ™\Ù[šYR[YÊÚYJ^ÂˆÛÛœİÜÜ˜ËÙ]Ü˜×OT™XXİ\ÙTİ]J[
NÂˆ™XXİ\ÙQY™™Xİ


OOÈ][]™O]YNÂˆ™]Ú
TWĞTÑJÈ‹ØYZ[‹ØÛİ™\\Ù[šY\ËÈŠÚY
È‹Ú[XYÙH‹ÚXY\œÎÚÊ
_JBˆ[ŠOœ‹˜›ØŠ
JK[ŠOÈYŠ[]™JHÙ]Ü˜ÊT“˜Ü™X]SØš™XİT“
ŠJNÈJK˜Ø]Ú


OOßJNÂˆ™]\›ˆ

OOÈ[]™OY˜[ÙNÈNÂˆKÚYJNÂˆYŠ\Ü˜Ê\™]\›ˆ]ˆİ[O^ŞİÚYˆŒL	H‹ZYÚŒML˜XÚÙÜ›İ[™ˆˆÙYYŒYÈ‹›Ü™\”˜Y]\Î_KÏÂˆ™]\›ˆ[YÈÜ˜Ï^ÜÜ˜ßH[Hˆˆİ[O^ŞİÚYˆŒL	H‹ZYÚŒMLØš™Xİš]ˆ˜Ûİ™\ˆ‹›Ü™\”˜Y]\Î_HÏÂŸB™[˜İ[ÛˆÛİ™\Ù[šYT™\]Y\İ›Ü›J
^ÂˆÛÛœİİ\Ù\œËÙ]\Ù\œ×O]\ÙTİ]J×JNÈÛÛœİÜ›Û\ËÙ]›Û\×O]\ÙTİ]J×JNÈÛÛœİŞ›Û™\ËÙ]›Û™\×O]\ÙTİ]J×JNÂˆÛÛœİÛ[ÙKÙ][ÙWO]\ÙTİ]J\Ù\ˆŠNÈËÈ\Ù\ˆ›ÛH›Û™BˆÛÛœİÜÙ[Ù]Ù[O]\ÙTİ]JˆŠNÈÛÛœİÛ›İKÙ]›İWO]\ÙTİ]JˆŠNÈÛÛœİØ\ŞKÙ]\ŞWO]\ÙTİ]J˜[ÙJNÈÛÛœİÜ™\İ[Ù]™\İ[O]\ÙTİ]J[
NÂˆ\ÙQY™™Xİ


OOÂˆ‹\Ù\œÓ]I‰™‹\Ù\œÓ]J
K[ŠOOœÙ]\Ù\œÊ_×JJK˜Ø]Ú


OOßJNÂˆ‹œ›Û\É‰™‹œ›Û\Ê
K[ŠOœÙ]›Û\ÊŸ×JJK˜Ø]Ú


OOßJNÂˆ‹›Û™\É‰™‹›Û™\Ê
K[ŠOœÙ]›Û™\ÊŸ×JJK˜Ø]Ú


OOßJNÂˆK×JNÂˆÛÛœİÙ[™X\Ş[˜Ê
OOÈYŠ\Ù[
^Ø[\
¶ã6ªH6«ö,¶ã6a¶aÈ6)öa¶*¶+¶)ö*6ªva¶ã6+ÈŠNÜ™]\›ßHÙ]\ŞJYJNÈÙ]™\İ[
[
NÂˆ^ÈÛÛœİ›ÙO^Û›İ_NÈ›ÙVÛ[ÙOOOH\Ù\ˆÈ\Ù\—ÚY›[ÙOOOHœ›ÛHÈœ›ÛWÚYˆ›Û™WÚY—OJÜÙ[ÂˆÛÛœİX]ØZ]ÑS‘
”ÔÕ‹‹ØYZ[‹ØÛİ™\\Ù[šYK\™\]Y\İ‹›ÙJNÂˆÙ]™\İ[
ÛÚÎYK\ÙÎ˜6+ö,v+¶b6)ö,ö*ˆ6a¶.6)ö,v*ˆ6*ö*6*ˆ6-6+ö&È6ªv)ö,v*6,H6*¶)È6ìöì6+ö`¶ã6`¶aÈ6`v,v-v*ˆ6+ö)ö,v+È6+ö,H6)öoˆ6`v.v)öa6#6+öb6,v*6ã6aˆ6,v)È6*6)ö,ˆ6ªva¶+È6b6*¶-vb6ã6,H6,v)È6)ö,v,ö)öa6ªva¶+Ë˜JNÈÙ]Ù[
ˆŠNÈÙ]›İJˆŠNÂˆXØ]Ú
J^ÈÙ]™\İ[
ÛÚÎ™˜[ÙK\ÙÎ™K›Y\ÜØYÙ_JNÈHÙ]\ŞJ˜[ÙJNÈNÂˆ™]\›Š]ˆİ[O^ŞØ˜XÚÙÜ›İ[™ˆ˜\ŠKXœ˜[™\ÛÙ
H‹›Ü™\”˜Y]\ÎŒL‹Y[™ÎŒMX\™Ú[›İÛNŒMŸ_O‚ˆİ[O^ŞÛX\™Ú[ˆŒLŸ_O¼'äé6)ö,v,ö)öa6+ö,v+¶b6)ö,ö*ˆ6a¶.6)ö,v*Ú‚ˆİ[O^ŞÙ›ÛÚ^™NŒL‹KÛÛÜˆ˜\ŠK[]]Y
H‹X\™Ú[›İÛNŒL_O¶+ö,v+¶b6)ö,ö*ˆ6+ö,H6)öo¶d6`v.v)öa6a¶av)öã6-6+ö)ö+öaÈ6avã8 #6-6b6+Ëˆ6*¶-vb6ã6,H6o¶,È6)ö,ˆ6*6)ö,¶ªv,v+öaˆ6+öb6,v*6ã6aˆ6b6)ö,v,ö)öa6*¶b6,ö-È6ªv)ö,v*6,H6+ö,H6*6+¶-6*¶-v)öb6ã6,H6a¶.6)ö,v*ˆ6*ö*6*ˆ6avã8 #6-6b6+ö&È6*ö*6*ˆ6+ö,v+¶b6)ö,ö*ˆ6*6aÈ6av.va¶ã6+ö,vã6)ö`v*ˆ6*¶-vb6ã6,H6a¶ã6,ö*‹Ü‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\X\™Ú[›İÛN›^Ü˜\ˆÜ˜\Ÿ_O‚ˆÖÖÈ\Ù\ˆ‹¶`v,v+È6+¶)ö-H—KÈœ›ÛH‹¶,öav*ˆ—KÈ›Û™H‹¶ava¶-ö`¶aÈ—WK›X\

ÛKJOO‚ˆX™[Ù^O^Û_Hİ[O^ŞÙ\Ü^Nˆš[›[™KY›^‹Ø\[YÛ’][\Îˆ˜Ù[\ˆ‹İ\œÛÜˆœÚ[\ˆ‹›ÛÚ^™NŒLß_O‚ˆ[œ]\OHœ˜Y[Èˆ˜[YOH˜Ûİ™\Û[ÙHˆ˜[YO^Û_HÚXÚÙY^Û[ÙOOO[_HÛÚ[™ÙO^Ê
OOÜÙ][ÙJJNÜÙ]Ù[
ˆŠNß_KÏİOÛX™[Š_BˆÙ]‚ˆÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆİ[O^ŞÛX\™Ú[›İÛN_H˜[YO^ÜÙ[HÛÚ[™ÙO^ÙOOœÙ]Ù[
K\™Ù]˜[YJ_O‚ˆÜ[Ûˆ˜[YOHˆ¶)öa¶*¶+¶)ö*6ªva¶ã6+ø )ÛÜ[Û‚ˆÛ[ÙOOOH\Ù\ˆ‰‰\Ù\œË›X\
OOÜ[ÛˆÙ^O^İKšYH˜[YO^İKšYOİK™š\œİÛ˜[Y_HİK›\İÛ˜[Y_OÛÜ[ÛŠ_BˆÛ[ÙOOOHœ›ÛH‰‰œ›Û\Ë›X\
OÜ[ÛˆÙ^O^Ü‹šYH˜[YO^Ü‹šYOÜ‹]_OÛÜ[ÛŠ_BˆÛ[ÙOOOH›Û™H‰‰›Û™\Ë›X\
OÜ[ÛˆÙ^O^Ş‹šYH˜[YO^Ş‹šYOŞ‹›˜[Y_OÛÜ[ÛŠ_BˆÜÙ[Xİ‚ˆ[œ]Û\ÜÓ˜[YOHš[œ]ˆXÙZÛ\H¶ã6)ö+ö+ö)ö-6*ˆ
6)ö+¶*¶ã6)ö,vã
Hˆ˜[YO^Û›İ_HÛÚ[™ÙO^ÙOOœÙ]›İJK\™Ù]˜[YJ_Hİ[O^ŞÛX\™Ú[›İÛN_KÏ‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆ\ØX›Y^Ø\Ş_\Ù[HÛÛXÚÏ^ÜÙ[™OØ\ŞOÈ¶+ö,H6+v)öa6)ö,v,ö)öa8 )ˆˆ¶+ö,v+¶b6)ö,ö*ˆ6a¶.6)ö,v*ˆ6aö+ö`vava¶+ÈŸOØ]Û‚ˆÜ™\İ[	‰İ[O^ŞÛX\™Ú[•Ü›ÛÚ^™NŒLËÛÛÜœ™\İ[›ÚÏÈ˜\ŠK[ÚÊHˆ˜\ŠKY[™Ù\ŠHŸ_OÜ™\İ[›\ÙßOÜŸBˆÙ]ŠNÂŸB‚™[˜İ[ÛˆÛİ™\Ù[šY\Ê
^ÂˆÛÛœİİX‹Ù]X—OT™XXİ\ÙTİ]J˜ÛÛ[X[™ŠNÂˆÛÛœİP”ÏVÖÈ˜ÛÛ[X[™‹¶+ö,v+¶b6)ö,ö*ˆ6a¶.6)ö,v*ˆ6`vb6,vã—KÈœ™\]Y\İ‹¶+ö,v+¶b6)ö,ö*ˆ6a¶.6)ö,v*ˆ6aö+ö`vava¶+È—KÈ™Ø[\H‹¶*¶-v)öb6ã6,H6a¶.6)ö,v*ˆ—WNÂˆ™]\›Š]ˆÛ\ÜÓ˜[YOH˜YZ[‹]ÛÜšÜÜXÙK\YÙH‚ˆ]ˆÛ\ÜÓ˜[YOHX˜˜\ˆˆİ[O^ŞÙ\Ü^Nˆ™›^‹Ø\X\™Ú[›İÛNŒM›Ü™\›İÛNˆŒœÛÛY˜\ŠK[[™JH‹›^Ü˜\ˆÜ˜\Ÿ_O‚ˆÕP”Ë›X\

ÚË›JOO‚ˆ]ÛˆÙ^O^ÚßHÛÛXÚÏ^Ê
OOœÙ]XŠÊ_Hİ[O^ŞØ˜XÚÙÜ›İ[™ˆ››Û™H‹›Ü™\ˆ››Û™H‹›Ü™\›İÛNXOOZÏÈŒÜÛÛY˜\ŠKXœ˜[™
HˆŒÜÛÛY˜[œÜ\™[‹Y[™ÎˆM‹İ\œÛÜˆœÚ[\ˆ‹›ÛÙZYÚXOOZÏÎLÛÛÜXOOZÏÈ˜\ŠKXœ˜[™
Hˆ˜\ŠK[]]Y
H‹›Û˜[Z[Nˆš[š\š]‹›ÛÚ^™NŒM_OÛ›OØ]ÛŠ_BˆÙ]‚ˆİXOOH˜ÛÛ[X[™‰‰Ûİ™\ÛÛ[X[™ÏŸBˆİXOOHœ™\]Y\İ‰‰]ˆÛ\ÜÓ˜[YOHœ[™[Ûİ™\Ù[šYT™\]Y\İ›Ü›KÏÙ]ŸBˆİXOOH™Ø[\H‰‰Ûİ™\Ø[\KÏŸBˆÙ]ŠNÂŸB‚™[˜İ[ÛˆÛİ™\ÛÛ[X[™

^ÂˆÛÛœİØÛY\KÙ]ÛY\WOT™XXİ\ÙTİ]J˜[ŠNÂˆÛÛœİØÛY\Ù\œËÙ]ÛY\Ù\œ×OT™XXİ\ÙTİ]J×JNÈÛÛœİØÛY›Û\ËÙ]ÛY›Û\×OT™XXİ\ÙTİ]J×JNÈÛÛœİØÛY›Û™\ËÙ]ÛY›Û™\×OT™XXİ\ÙTİ]J×JNÂˆÛÛœİİ\Ù\œËÙ]\Ù\œ×OT™XXİ\ÙTİ]J×JNÈÛÛœİÜ›Û\ËÙ]›Û\×OT™XXİ\ÙTİ]J×JNÈÛÛœİŞ›Û™\ËÙ]›Û™\×OT™XXİ\ÙTİ]J×JNÂˆÛÛœİØÛY\ŞKÙ]ÛY\ŞWOT™XXİ\ÙTİ]J˜[ÙJNÈÛÛœİØÛY™\İ[Ù]ÛY™\İ[OT™XXİ\ÙTİ]J[
NÂˆ™XXİ\ÙQY™™Xİ


OOÈ‹\Ù\œÓ]J
K[ŠOOœÙ]\Ù\œÊ_×JJK˜Ø]Ú


OOßJNÈ‹œ›Û\Ê
K[ŠOœÙ]›Û\ÊŸ×JJK˜Ø]Ú


OOßJNÈ‹›Û™\É‰™‹›Û™\Ê
K[ŠOœÙ]›Û™\ÊŸ×JJK˜Ø]Ú


OOßJNÈK×JNÂˆÛÛœİÙ[™ÛYX\Ş[˜Ê
OOÂˆYŠXÛÛ™š\›J¶+ö,v+¶b6)ö,ö*ˆ6,öa6`vã6*6)È6o¶ã6-8 #6a¶av)öã6-6+öb6,v*6ã6aˆ6b6*¶(öã6ã6+È6ªv)ö,v*6,H6)ö,v,ö)öa6-6b6+ö'ÈŠJ\™]\›ÂˆÙ]ÛY\ŞJYJNÈÙ]ÛY™\İ[
[
NÂˆ^ÈÛÛœİYÏXÛY\OOOH\Ù\ˆØÛY\Ù\œÎ˜ÛY\OOOHœ›ÛHØÛY›Û\Î˜ÛY›Û™\ÎÂˆÛÛœİX]ØZ]ÑS‘
”ÔÕ‹‹ØYZ[‹ØÛİ™\\Ù[šYKØÛÛ[X[™‹İ\™Ù]İ\N˜ÛY\KYßJNÂˆÙ]ÛY™\İ[
6+ö,v+¶b6)ö,ö*ˆ6*6,v)öã	Ù˜J‹œÙ[
_H6ªv)ö,v*6,H6*ö*6*ˆ6-6+Ëˆ6+ö,vã6)ö`v*ˆ6.vªv,È6o¶,È6)ö,ˆ6*¶(öã6ã6+È6ªv)ö,v*6,H6b6,6+¶ã6,vaÈ6avb6`v`ˆ6+ö,H6,ö,vb6,H6)ö,ö*‹˜
NÂˆXØ]Ú
J^ÜÙ]ÛY™\İ[
¶+¶-ö)ÎˆŠÙK›Y\ÜØYÙJNßYš[˜[^ÜÙ]ÛY\ŞJ˜[ÙJNßBˆNÂˆ™]\›Š]ˆÛ\ÜÓ˜[YOHœ[™[ˆİ[O^ŞØ˜XÚÙÜ›İ[™ˆ˜\ŠKXœ˜[™\ÛÙ
H‹›Ü™\”˜Y]\ÎŒLŸ_O‚ˆÈİ[O^ŞÛX\™Ú[›İÛN_O¶+ö,v+¶b6)ö,ö*ˆ6a¶.6)ö,v*ˆ6`vb6,vãÚÏ‚ˆİ[O^ŞÙ›ÛÚ^™NŒLËÛÛÜˆ˜\ŠK[]]Y
H‹X\™Ú[›İÛNŒL_O¶+ö,H6a¶,ö+¶aöe6)ö-va6)ö+x #6-6+öaö#6*6,va¶)öavaÈ6+ö,H6+v)öa6*ˆ6*6)ö,ˆ6+ö,v+¶b6)ö,ö*ˆ6,v)È6*6,v,v,öã6b6+öb6,v*6ã6aˆ6,v)È6*6)È6)ö-öa6)ö.H6b6*¶(öã6ã6+È6ªv)ö,v*6,H6a¶av)öã6-6avã8 #6+öaö+Ëˆ6*ö*6*ˆ6+ö,v+¶b6)ö,ö*ˆ6*6aÈ6av.va¶ã6+ö,vã6)ö`v*ˆ6.vªv,È6a¶ã6,ö*‹Ü‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\›^Ü˜\ˆÜ˜\‹X\™Ú[›İÛNŒL_O‚ˆÖÖÈ˜[‹¶aöavaöe6a¶ã6,vb6aö)È—KÈ\Ù\ˆ‹¶ªv)ö,v*6,H6av-6+¶-H—KÈœ›ÛH‹¶,öav*ˆ6av-6+¶-H—KÈ›Û™H‹¶ava¶-ö`¶aöe6av-6+¶-H—WK›X\

İ‹JOO‚ˆ]ÛˆÙ^O^İŸHÛ\ÜÓ˜[YO^È˜ˆŠÊÛY\OOO]Èœˆ™ÈŠ_HÛÛXÚÏ^Ê
OOœÙ]ÛY\JŠ_OİOØ]ÛŠ_BˆÙ]‚ˆØÛY\OOOH\Ù\ˆ‰‰]X™[Û\ÜÓ˜[YOH›X™[¶)öa¶*¶+¶)ö*6ªv)ö,v*6,NÛX™[‚ˆÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆ][\Hİ[O^ŞÚZYÚŒL_HÛÚ[™ÙO^ÙOOœÙ]ÛY\Ù\œÊË‹‹™K\™Ù]œÙ[XİYÜ[Ûœ×K›X\
ÏOŠÛË˜[YJJ_O‚ˆİ\Ù\œË›X\
OOÜ[ÛˆÙ^O^İKšYH˜[YO^İKšYOİK™š\œİÛ˜[Y_HİK›\İÛ˜[Y_OÛÜ[ÛŠ_OÜÙ[XİÙ]ŸBˆØÛY\OOOHœ›ÛH‰‰]X™[Û\ÜÓ˜[YOH›X™[¶)öa¶*¶+¶)ö*6,öav*ÛX™[‚ˆÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆ][\Hİ[O^ŞÚZYÚ_HÛÚ[™ÙO^ÙOOœÙ]ÛY›Û\ÊË‹‹™K\™Ù]œÙ[XİYÜ[Ûœ×K›X\
ÏOŠÛË˜[YJJ_O‚ˆÜ›Û\Ë›X\
OÜ[ÛˆÙ^O^Ü‹šYH˜[YO^Ü‹šYOÜ‹]_OÛÜ[ÛŠ_OÜÙ[XİÙ]ŸBˆØÛY\OOOH›Û™H‰‰]X™[Û\ÜÓ˜[YOH›X™[¶)öa¶*¶+¶)ö*6ava¶-ö`¶aÎÛX™[‚ˆÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆ][\Hİ[O^ŞÚZYÚ_HÛÚ[™ÙO^ÙOOœÙ]ÛY›Û™\ÊË‹‹™K\™Ù]œÙ[XİYÜ[Ûœ×K›X\
ÏOŠÛË˜[YJJ_O‚ˆŞ›Û™\Ë›X\
OÜ[ÛˆÙ^O^Ş‹šYH˜[YO^Ş‹šYOŞ‹›˜[Y_OÛÜ[ÛŠ_OÜÙ[XİÙ]ŸBˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆİ[O^ŞÛX\™Ú[•ÜŒL_H\ØX›Y^ØÛY\Ş_HÛÛXÚÏ^ÜÙ[™ÛYOØÛY\ŞOÈ¶+ö,H6+v)öa6)ö,v,ö)öa8 )ˆˆ¶)ö,v,ö)öa6+ö,v+¶b6)ö,ö*ˆ6a¶.6)ö,v*ˆ6`vb6,vãŸOØ]Û‚ˆØÛY™\İ[	‰İ[O^ŞÛX\™Ú[•Ü›ÛÚ^™NŒLËÛÛÜˆ˜\ŠKXœ˜[™
HŸ_OØÛY™\İ[OÜŸBˆÙ]ŠNÂŸB‚™[˜İ[ÛˆÛİ™\Ø[\J
^ÂˆÛÛœİÜ›İÜËÙ]›İÜ×OT™XXİ\ÙTİ]J[
NÈÛÛœİİšY]ËÙ]šY]×OT™XXİ\ÙTİ]J[
NÂˆÛÛœİÙ\œ›Ü‹Ù]\œ›Ü—OT™XXİ\ÙTİ]JˆŠNÂˆÛÛœİÙ“˜[YKÙ]“˜[YWOT™XXİ\ÙTİ]JˆŠNÈÛÛœİÙ”›ÛKÙ]”›ÛWOT™XXİ\ÙTİ]JˆŠNÈÛÛœİÙœ›ÛKÙ]œ›ÛWOT™XXİ\ÙTİ]JˆŠNÈÛÛœİİËÙ]×OT™XXİ\ÙTİ]JˆŠNÂˆÛÛœİ™[ØYJ
OOÜÙ]\œ›ÜŠˆŠNÜ™]\›ˆÑU
‹ØYZ[‹ØÛİ™\\Ù[šY\ÈŠK[ŠÙ]›İÜÊK˜Ø]Ú
˜Z[\™OOÜÙ]›İÜÊ×JNÜÙ]\œ›ÜŠ˜Z[\™K›Y\ÜØYÙ_¶+ö,vã6)ö`v*ˆ6`vaö,v,ö*ˆ6*¶-v)öb6ã6,H6a¶)öavb6`v`ˆ6*6b6+ËˆŠNßJNßNÂˆ™XXİ\ÙQY™™Xİ


OOÜ™[ØY

NßK×JNÂˆÛÛœİ[X\Ş[˜ÊYJOOÈKœİÜ›ÜYØ][ÛŠ
NÈYŠXÛÛ™š\›J¶)öã6aˆ6,öa6`vã6+v,6`H6-6b6+ö'ÈŠJ\™]\›Âˆ^È]ØZ]ÑS‘
‘SUH‹‹ØYZ[‹ØÛİ™\\Ù[šY\ËÈŠÚYßJNÈÙ]›İÜÊOœ‹™š[\ŠOšYOOZY
JNÈXØ]Ú
^
^È[\
^›Y\ÜØYÙ_¶+¶-ö)ÈŠNÈHNÂˆYŠ›İÜÏOO[[
\™]\›ˆ]ˆÛ\ÜÓ˜[YOH˜Ø\™¶+ö,H6+v)öa6*6)ö,v«ö,6)ö,vã8 )Ù]ÂˆÛÛœİ›Û\ÏVË‹‹›™]ÈÙ]
›İÜË›X\
Oœ‹œ›ÛWİ]JK™š[\Š›ÛÛX[ŠJWNÂˆÛÛœİš[\™Y\›İÜË™š[\ŠOÂˆYŠ“˜[YI‰ˆJ
‹›˜[Y_ˆŠKš[˜ÛY\Ê“˜[YJJJ\™]\›ˆ˜[ÙNÂˆYŠ”›ÛI‰œ‹œ›ÛWİ]HOOY”›ÛJ\™]\›ˆ˜[ÙNÂˆ™]\›ˆYNÂˆJK™š[\ŠOÂˆYŠYœ›ÛI‰ˆ]Ê\™]\›ˆYNÂˆÛÛœİZ‘œ›ÛR\ÛÊ‹˜Ü™X]YØ]
NÈËÈ6*6aÈ6-6av,öãˆYŠœ›ÛI‰šœ›ÛJ\™]\›ˆ˜[ÙNÈYŠÉ‰šÊ\™]\›ˆ˜[ÙNÈ™]\›ˆYNÂˆJNÂˆ™]\›Š]ˆÛ\ÜÓ˜[YOHœ[™[‚ˆÈİ[O^ŞÛX\™Ú[›İÛNŒL_O¶*¶-v)öb6ã6,H6+ö,vã6)ö`v*¶ã6,ö)öav)öa¶aÏÚÏ‚ˆİ[O^ŞØÛÛÜˆ˜\ŠK[]]Y
H‹›ÛÚ^™NŒLËX\™Ú[›İÛNŒLŸ_O¶`v`¶-È6*¶-v)öb6ã6,H6*ö*6*¸ #6-6+öaÈ6+ö,H6,ö,vb6,H6a¶av)öã6-6+ö)ö+öaÈ6avã8 #6-6b6a¶+Ëˆ6,öa6`vã8 #6aö)öã6+ö,v+¶b6)ö,ö*¸ #6-6+öaÈ6+ö,H6a¶,ö+¶aöe6)ö-va6)ö+x #6-6+öaÈ6o¶,È6)ö,ˆ6*¶(öã6ã6+È6ªv)ö,v*6,H6)ö,v,ö)öa6avã8 #6-6b6a¶+ËÜ‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ü™[ØYO¶*¶)ö,¶aø #6,ö)ö,¶ã6*¶-v)öb6ã6,OØ]Û‚ˆÙ\œ›Ü‰‰›ÛOH˜[\ˆİ[O^ŞØÛÛÜˆ˜\ŠKY[™Ù\ŠHŸ_OÙ\œ›ÜŸOÜŸBˆ]ˆÛ\ÜÓ˜[YOH™š[\œÈˆİ[O^ŞÙ\Ü^Nˆ™›^‹›^Ü˜\ˆÜ˜\‹Ø\X\™Ú[›İÛNŒL‹[YÛ’][\Îˆ˜Ù[\ˆŸ_O‚ˆ[œ]Û\ÜÓ˜[YOHš[œ]ˆİ[O^ŞÛX^ÚYŒMLY[™ÎˆœLŸ_HXÙZÛ\H¶a¶)öaH6-6+¶-Hˆ˜[YO^Ù“˜[Y_HÛÚ[™ÙO^ÙOOœÙ]“˜[YJK\™Ù]˜[YJ_KÏ‚ˆÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆİ[O^ŞÛX^ÚYŒMLY[™ÎˆœLŸ_H˜[YO^Ù”›Û_HÛÚ[™ÙO^ÙOOœÙ]”›ÛJK\™Ù]˜[YJ_O‚ˆÜ[Ûˆ˜[YOHˆ¶aöavaöe6,öav*¸ #6aö)ÏÛÜ[ÛÜ›Û\Ë›X\
OÜ[ÛˆÙ^O^ÜŸH˜[YO^ÜŸOÜŸOÛÜ[ÛŠ_BˆÜÙ[Xİ‚ˆÜ[ˆÛ\ÜÓ˜[YOH›X™[¶)ö,ÜÜ[‘]H˜[YO^Ùœ›Û_HÛÚ[™ÙO^ÜÙ]œ›Û_KÏ‚ˆÜ[ˆÛ\ÜÓ˜[YOH›X™[¶*¶)ÏÜÜ[‘]H˜[YO^İßHÛÚ[™ÙO^ÜÙ]ßKÏ‚ˆÊ“˜[Y_”›Û_œ›Û_ÊI‰]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ê
OOÜÙ]“˜[YJˆŠNÜÙ]”›ÛJˆŠNÜÙ]œ›ÛJˆŠNÜÙ]ÊˆŠNß_O¶o¶)öªH6ªv,v+öaØ]ÛŸBˆÙ]‚ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒL‹X\™Ú[›İÛNŒL_OÙ˜Jš[\™Y›[™İ
_H6,öa6`vãÜ‚ˆÙš[\™Y›[™İOOLÏ]ˆÛ\ÜÓ˜[YOH˜Ø\™¶avb6,v+öã6ã6)ö`v*ˆ6a¶-6+ËÙ]‚ˆ]ˆİ[O^ŞÙ\Ü^Nˆ™ÜšY‹ÜšY[\]PÛÛ[[œÎˆœ™\X]
]]ËYš[Z[›X^
MLYœŠJH‹Ø\ŒLŸ_O‚ˆÙš[\™Y›X\
O]ˆÙ^O^Ü‹šYHÛ\ÜÓ˜[YOH˜Ø\™ˆİ[O^ŞÜY[™Îİ\œÛÜˆœÚ[\ˆ‹ÜÚ][Ûˆœ™[]]™HŸ_HÛÛXÚÏ^Ê
OOœÙ]šY]ÊŠ_O‚ˆÛİ™\Ù[šYR[YÈY^Ü‹šYKÏ‚ˆ]ˆİ[O^ŞÙ›ÛÚ^™NŒL‹X\™Ú[•Ü‹›ÛÙZYÚÌ_OÜ‹›˜[Y_
¶ªv)ö,v*6,HŠÜ‹\Ù\—ÚY
_OÙ]‚ˆÜ‹œ›ÛWİ]I‰]ˆİ[O^ŞÙ›ÛÚ^™NŒLKÛÛÜˆ˜\ŠK[]]Y
HŸ_OÜ‹œ›ÛWİ]_OÙ]ŸBˆ]ˆİ[O^ŞÙ›ÛÚ^™NŒLKÛÛÜˆ˜\ŠK[]]Y
HŸ_OÙšŠ‹˜Ü™X]YØ]
_OÙ]‚ˆÜ‹œ™X\ÛÛ‰‰]ˆİ[O^ŞÙ›ÛÚ^™NŒLKÛÛÜˆ˜\ŠK[]]Y
HŸ_OÜ‹œ™X\ÛÛ‹œİ\ÕÚ]
	ÜÜ‰Ê_‹œ™X\ÛÛ‹œİ\ÕÚ]
	ÜØÎ‰Ê_‹œ™X\ÛÛOOIÜÙ\™\—ØÛÛ[X[™	ÏÉö+ö,v+¶b6)ö,ö*ˆ6av+öã6,IÎœ‹œ™X\ÛÛOOIÜØÜ™Y[œÚİ	ÏÉö*¶-vb6ã6,H6-v`v+vaÉÎœ‹œ™X\ÛÛOOIÛÙÚ[‰ÏÉöaöa¶«ö)öaH6b6,vb6+ÉÎœ‹œ™X\ÛÛOOIØÚXÚÚ[‰ÏÉö*ö*6*ˆ6+v-¶b6,IÎœ‹œ™X\ÛÛOOIÛX[X[	ÏÉö+ö,ö*¶ã	Î‰ö+öb6,vaø #6)öã	ßOÙ]ŸBˆ]ÛˆÛÛXÚÏ^ÊJOO™[
‹šYJ_Hİ[O^ŞÜÜÚ][Ûˆ˜XœÛÛ]H‹ÜY˜XÚÙÜ›İ[™ˆ˜\ŠKY[™Ù\ŠH‹ÛÛÜˆˆÙ™™ˆ‹›Ü™\ˆ››Û™H‹›Ü™\”˜Y]\Î‹Y[™ÎˆŒœÜ‹›ÛÚ^™NŒLKİ\œÛÜˆœÚ[\ˆŸ_O¸§%H6+v,6`OØ]Û‚ˆÙ]Š_BˆÙ]ŸBˆİšY]É‰]ˆÛÛXÚÏ^Ê
OOœÙ]šY]Ê[
_Hİ[O^ŞÜÜÚ][Ûˆ™š^Y‹[œÙ]Œ˜XÚÙÜ›İ[™ˆœ™Ø˜JJH‹\Ü^Nˆ™›^‹[YÛ’][\Îˆ˜Ù[\ˆ‹\İYPÛÛ[ˆ˜Ù[\ˆ‹’[™^ŒŒY[™ÎŒŒ_O‚ˆ]ˆİ[O^ŞÛX^ÚYˆL‰H‹X^ZYÚˆ	HŸ_OÛİ™\Ù[šYR[YÈY^İšY]ËšYKÏÙ]‚ˆÙ]ŸBˆÙ]ŠNÂŸB‚‚™[˜İ[Ûˆ]U˜Z[š[™Ô[™[

^ÂˆÛÛœİÜ›İÜËÙ]›İÜ×O]\ÙTİ]J×JNÂˆÛÛœİÜİÙ]İO]\ÙTİ]J[
NÂˆÛÛœİÜİ]\ËÙ]İ]\×O]\ÙTİ]J	Ü[™[™ÉÊNÂˆÛÛœİÜKÙ]WO]\ÙTİ]J	ÉÊNÂˆÛÛœİÛ\ÙËÙ]\Ù×O]\ÙTİ]J	ÉÊNÂˆÛÛœİØ\ŞKÙ]\ŞWO]\ÙTİ]J˜[ÙJNÂˆÛÛœİØYX\Ş[˜Ê
OOÈÙ]\ŞJYJNÈÙ]\ÙÊ	ÉÊNÈ^ÈÛÛœİ\ÏIÏÜİ]\ÏIÊÙ[˜ÛÙUT’PÛÛ\Û™[
İ]\ß	ÉÊJÉÉœOIÊÙ[˜ÛÙUT’PÛÛ\Û™[
_	ÉÊJÉÉ›[Z]ML	ÎÈÛÛœİX]ØZ]‹œ]U˜Z[š[™ÔØ[\\Ê\ÊNÈÙ]›İÜÊš][\ß×JNÈÙ]İ
œİ]\ß[
NÈXØ]Ú
J^ÈÙ]\ÙÊK›Y\ÜØYÙ_	ö+¶-ö)È6+ö,H6+ö,vã6)ö`v*ˆ6a¶avb6a¶aø #6aö)ÉÊNÈHš[˜[^ÈÙ]\ŞJ˜[ÙJNÈHNÂˆ\ÙQY™™Xİ


OOÈØY

NÈKÜİ]\×JNÂˆÛÛœİ™]šY]ÏX\Ş[˜Ê‹™]Ôİ]\ÊOOÈÛÛœİ\›Û\
	ö+öb6,v`¶aH6)öb6a6o¶a6)öªN‰Ë‹˜ÛÜœ™XİYÙYÚ]×ÌŸ	ÉÊ_	ÉÎÈÛÛœİÏ\›Û\
	ö,öaÈ6,v`¶aH6(¶+¶,H6o¶a6)öªN‰Ë‹˜ÛÜœ™XİYÙYÚ]×Ìß	ÉÊ_	ÉÎÈYŠ
ŠÙÊKœ™\XÙJ×ÙË	ÉÊK›[™İJH™]\›ÈÛÛœİ›İO\›Û\
	öã6)ö+ö+ö)ö-6*ˆ6*6,v,v,öã‰Ë‹œ™]šY]×Û›İ_	ÉÊ_	ÉÎÈ^È]ØZ]‹œ]U˜Z[š[™Ô™]šY]Ê‹šYÜİ]\Î›™]Ôİ]\ËÛÜœ™XİYÙYÚ]×Ì™‹ÛÜœ™XİYÙYÚ]×ÌÎ™Ë™]šY]×Û›İN››İ_JNÈ
Ù]\ÙÊ	ø§$È6a¶avb6a¶aÈ6*ö*6*ˆ6-6+ÉÊKÚ[™İË’Ú]X\•Ø\İËœİXØÙ\ÜÊ	ø§$È6a¶avb6a¶aÈ6*ö*6*ˆ6-6+ÉÊJNÈYŠİ]\ÏOOIÜ[™[™ÉÊHÙ]›İÜÊÏOË™š[\ŠOšYOO\‹šY
JNÈ[ÙHØY

NÈXØ]Ú
J^ÈÙ]\ÙÊK›Y\ÜØYÙ_	ö+¶-ö)È6+ö,H6*ö*6*ˆ6*6,v,v,öã	ÊNÈHNÂˆÛÛœİ]ZXÚÏX\Ş[˜Ê‹™]Ôİ]\ÊOOÈ^ÈÛÛœİ›ÙO^Üİ]\Î›™]Ôİ]\Ë™]šY]×Û›İNœ‹œ™]šY]×Û›İ_	ÉßNÈYŠ‹˜ÛÜœ™XİYÜ]JH›ÙK˜ÛÜœ™XİYÜ]O\‹˜ÛÜœ™XİYÜ]NÈ]ØZ]‹œ]U˜Z[š[™Ô™]šY]Ê‹šY›ÙJNÈÙ]\ÙÊ	ø§$È6b6-¶.vã6*ˆ6a¶avb6a¶aÈ6*¶.¶ã6ã6,H6ªv,v+ÉÊNÈYŠİ]\ÏOOIÜ[™[™ÉÈ	‰ˆ™]Ôİ]\ÈOOIÜ[™[™ÉÊHÙ]›İÜÊÏOË™š[\ŠOšYOO\‹šY
JNÈ[ÙHØY

NÈXØ]Ú
J^ÈÙ]\ÙÊK›Y\ÜØYÙ_	ö+¶-ö)È6+ö,H6*¶.¶ã6ã6,H6b6-¶.vã6*‰ÊNÈHNÂˆÛÛœİİ]\İËœØ[\\ßßNÂˆ™]\›Š]ˆÛ\ÜÓ˜[YOHœ[™[YZ[‹]ÛÜšÜÜXÙK\YÙH‚ˆÏ¶av+öã6,vã6*ˆ6a¶avb6a¶aø #6aö)öã6o¶a6)öªx #6+¶b6)öaÚÏ‚ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒLËX\™Ú[›İÛNŒLŸ_O¶*¶-6+¶ã6-H6o¶a6)öªH6*6aø #6-öb6,H6ªv)öava6,vb6ã6«öb6-6ã
SÚ]
H6)öa¶+6)öaH6avã8 #6-6b6+Ëˆ6)öã6aˆ6*6+¶-6-v,v`v)öbÈ6*6,v)öã6*6)ö,¶*6ã6a¶ã6b6(¶,v-6ã6b6a¶avb6a¶aø #6aö)öã6*ö*6*¸ #6-6+öaÈ6*¶b6,ö-È6ªv)ö,v*6,v)öaˆ6)ö,ö*‹Ü‚ˆ]ˆÛ\ÜÓ˜[YOH™ÜšYˆˆİ[O^ŞÛX\™Ú[•ÜŒ_O‚ˆ]ˆÛ\ÜÓ˜[YOH˜Ø\™\¶b6-¶.vã6*ˆ6+öã6*¶)ö,ö*Ú¶ªva6a¶avb6a¶aø #6aö)ÎˆÙ˜Jİ]İ[
_OØÜ¶*¶(öã6ã6+ö-6+öaÎˆÙ˜Jİ]™\šYšYY
_OØˆ0­È6+ö,H6)öa¶*¶.6)ö,NˆÙ˜Jİ]œ[™[™ß
_OØˆ0­È6,v+ö-6+öaÎˆÙ˜Jİ]œ™Z™XİY
_OØÜ¶+ö)ö,v)öã6.vªv,È6*6,v-8 #6+¶b6,v+öaÎˆÙ˜Jİ]Ú]ØÜ›Ü
_OØÜÙ]‚ˆÙ]‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\›^Ü˜\‰İÜ˜\	Ë[YÛ’][\Î‰ØÙ[\‰ËX\™Ú[‰ÌLœ	ß_O‚ˆÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆİ[O^ŞÛX^ÚYŒMÌ_H˜[YO^Üİ]\ßHÛÚ[™ÙO^ÙOOœÙ]İ]\ÊK\™Ù]˜[YJ_OÜ[Ûˆ˜[YOHˆ¶aöavaÈ6b6-¶.vã6*¸ #6aö)ÏÛÜ[ÛÜ[Ûˆ˜[YOH™\šYšYY¶*¶(öã6ã6+ö-6+öaÏÛÜ[ÛÜ[Ûˆ˜[YOHœ[™[™È¶+ö,H6)öa¶*¶.6)ö,OÛÜ[ÛÜ[Ûˆ˜[YOHœ™Z™XİY¶,v+ö-6+öaÏÛÜ[ÛÜÙ[Xİ‚ˆ[œ]Û\ÜÓ˜[YOHš[œ]ˆXÙZÛ\H¶+6,ö*¶+6b6ã6o¶a6)öªKöªv)ö,v*6,Köav*¶aˆĞÔˆˆ˜[YO^Ü_HÛÚ[™ÙO^ÙOOœÙ]JK\™Ù]˜[YJ_Hİ[O^ŞÛX^ÚYŒŒ_HÛ’Ù^QİÛ^ÙOOÚYŠKšÙ^OOOIÑ[\‰Ê[ØY

Nß_KÏ‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^ÛØYH\ØX›Y^Ø\Ş_OØ\ŞOÉö+ö,H6+v)öa6+ö,vã6)ö`v*‰Î‰öa¶av)öã6-	ßOØ]Û‚ˆÙ]‚ˆÛ\ÙÉ‰İ[O^ŞÙ›ÛÙZYÚÌÛÛÜ›\ÙËœİ\ÕÚ]
	ø§$ÉÊOÉİ˜\ŠK[ÚÊIÎ‰İ˜\ŠKY[™Ù\ŠIËX\™Ú[›İÛN_OÛ\ÙßOÜŸBˆ]ˆİ[O^ŞÛİ™\™›İÖ‰Ø]]Éß_OX›Hİ[O^ŞÛZ[•ÚYŒLLŒ›ÛÚ^™NŒLŸ_OXYˆÏİ¶*¶-vb6ã6,Oİ¶o¶a6)öªH6)ö-va6)ö+x #6-6+öaÏİ“ĞÔİ¶ªv)ö,v*6,Kö+¶b6+ö,vbİ¶b6-¶.vã6*İ¶,¶av)öaİ¶.vava6ã6)ö*İİİXY›ÙOÜ›İÜË›X\
OˆÙ^O^Ü‹šYO‚ˆÙ˜J‹šY
_Oİ‚ˆÜ‹˜Ü›ÜÚ[XYÙOÏ[YÈØY[™ÏH›^HˆXÛÙ[™ÏH˜\Ş[˜ÈˆÜ˜Ï^Ü‹˜Ü›ÜÚ[XYÙ_HÛÛXÚÏ^Ê
OO›Ü[“YYXU\›
‹˜Ü›ÜÚ[XYÙJ_Hİ[O^ŞİÚYŒMKZYÚMØš™Xİš]‰ØÛİ™\‰Ë›Ü™\”˜Y]\Î›Ü™\‰Ì\ÛÛY˜\ŠK[[™JIËİ\œÛÜ‰ÜÚ[\‰ß_KÏÜ[ˆÛ\ÜÓ˜[YOH›]]Y¶*6+öb6aˆ6*6,v-ÜÜ[Ÿ^Ü‹›ÜšYÚ[˜[Ú[XYÙI‰]]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆİ[O^ŞÙ›ÛÚ^™NŒLY[™Î‰ÌÜÜ	ËX\™Ú[•Ü_HÛÛXÚÏ^Ê
OO›Ü[“YYXU\›
‹›ÜšYÚ[˜[Ú[XYÙJ_O¶*¶-vb6ã6,H6)ö-va6ãØ]ÛÙ]ŸOİ‚ˆÜ‹˜ÛÜœ™XİYÜ]_	ø %	ßOØ]ˆÛ\ÜÓ˜[YOH›]]Yˆ\H›ˆˆİ[O^ŞÙ›ÛÚ^™NŒL_OÜ‹˜ÛÜœ™XİYÙYÚ]×ÌŸ	ËKIßH
ÈÜ‹˜ÛÜœ™XİYÙYÚ]×Ìß	ËKKIßHÈ6*ˆÈLÙ]İ‚ˆÜ‹™]XİYÜ]_	ø %	ßO]ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒL_O¶)ö-öavã6a¶)öaˆÜ‹˜ÛÛ™šY[˜ÙHO[[Ù˜JX]œ›İ[™
[X™\Š‹˜ÛÛ™šY[˜ÙJJŒL
JJÉöj‰Î‰ø %	ßH0­ÈÜ‹›ØÜ—ÜÛİ\˜Ù_	ø %	ßOÙ]Ü‹œ˜]×İ^	‰]Z[Ïİ[[X\Hİ[O^ŞØİ\œÛÜ‰ÜÚ[\‰ËÛÛÜ‰İ˜\ŠKXœ˜[™
Iß_O¶av*¶aˆ6+¶)öaOÜİ[[X\O™Hİ[O^ŞİÚ]TÜXÙN‰Ü™K]Ü˜\	ËX^ÚYŒŒ\™Xİ[Û‰Û‰Ë^[YÛ‰ÛY	ß_OÜ‹œ˜]×İ^OÜ™OÙ]Z[ÏŸOİ‚ˆÜ‹\Ù\—Û˜[Y_	ø %	ßOØ]ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒL_OÜ‹™ZXÛWÜ]_	ø %	ßHÜ‹›[™WØÛÙOÊ	ÈÈ6+¶-È	ÊÜ‹›[™WØÛÙJN‰ÉßOÙ]İ‚ˆÜ[ˆÛ\ÜÓ˜[YOH˜˜YÙHŞİ™\šYšYY‰ö*¶(öã6ã6+ö-6+öaÉË[™[™Î‰ö+ö,H6)öa¶*¶.6)ö,IË™Z™XİY‰ö,v+ö-6+öaÉßVÜ‹œİ]\×_‹œİ]\ßOÜÜ[Ü‹œ™]šY]Ù\—Û˜[YI‰]ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒL_O¶*6,v,v,öãˆÜ‹œ™]šY]Ù\—Û˜[Y_OÙ]ŸOİ‚ˆÙšŠ‹˜Ü™X]YØ]
_^Ü‹˜ÛY[İ[YI‰]ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒL_O¶*ö*6*ˆ6b6)ö`¶.vãˆÙšŠ‹˜ÛY[İ[YJ_OÙ]ŸOİ‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\›^Ü˜\‰İÜ˜\	ß_O]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ê
OOœ™]šY]Ê‹	İ™\šYšYY	Ê_O¶)ö-va6)ö+Kö*¶(öã6ã6+ÏØ]Û]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ê
OOœ]ZXÚÊ‹	Ü[™[™ÉÊ_O¶+ö,H6)öa¶*¶.6)ö,OØ]Û]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆİ[O^ŞØÛÛÜ‰İ˜\ŠKY[™Ù\ŠIß_HÛÛXÚÏ^Ê
OOœ]ZXÚÊ‹	Ü™Z™XİY	Ê_O¶,v+ÏØ]ÛÙ]İ‚ˆİŠ_Oİ›ÙOİX›OÈ\›İÜË›[™İ	‰Û\ÜÓ˜[YOH›]]Yˆİ[O^Şİ^[YÛ‰ØÙ[\‰ËY[™ÎŒN_O¶a¶avb6a¶aø #6)öã6*6,v)öã6a¶av)öã6-6b6+6b6+È6a¶+ö)ö,v+ËÜŸOÙ]‚ˆÙ]ŠNÂŸB‚‚‚™[˜İ[ÛˆY\ÜÙ[™Ù\Ù[\”[™[

^ÂˆÛÛœİ]›Ü›\ÏVÂˆÚY‰Ø˜[IË]N‰ö*6a6aÉËXÛÛ‰ü'çè‰ßKˆÚY‰İ[YÜ˜[IË]N‰ö*¶a6«ö,v)öaIËXÛÛ‰ü'å-IßKˆÚY‰ÙZ]XIË]N‰ö)öã6*¶)ÉËXÛÛ‰ü'çè	ßBˆNÂˆÛÛœİØXİ]™KÙ]Xİ]™WO]\ÙTİ]J	Ø˜[IÊNÂˆÛÛœİÜİXœËÙ]İXœ×O]\ÙTİ]JØ˜[N–×K[YÜ˜[N–×KZ]XN–×_JNÂˆÛÛœİÛØY[™ËÙ]ØY[™×O]\ÙTİ]J˜[ÙJNÂˆÛÛœİÜÙ[™[™ËÙ]Ù[™[™×O]\ÙTİ]J˜[ÙJNÂˆÛÛœİÛ\ÙËÙ]\Ù×O]\ÙTİ]J	ÉÊNÂˆÛÛœİÜKÙ]WO]\ÙTİ]J	ÉÊNÂˆÛÛœİİ\™Ù]Ù]\™Ù]O]\ÙTİ]J	Ø[Ùš]™\œÉÊNÂˆÛÛœİİ^Ù]^O]\ÙTİ]J	ÉÊNÂˆÛÛœİÛX[X[Ù]X[X[O]\ÙTİ]J	ÉÊNÂˆÛÛœİÚ[š]S[Øš[\ËÙ][š]S[Øš[\×O]\ÙTİ]J	ÉÊNÂˆÛÛœİÚ[š]U^Ù][š]U^O]\ÙTİ]J	ÉÊNÂˆÛÛœİ›Ü›X[^™S\İJ˜[YJOO”İš[™Ê˜[Y_	ÉÊKœÜ]
Öö#×——JËÊK›X\
Oš[J
JK™š[\Š›ÛÛX[ŠNÂˆÛÛœİØY]›Ü›OX\Ş[˜Ê]›Ü›JOOÂˆÙ]ØY[™ÊYJNÈÙ]\ÙÊ	ÉÊNÂˆ^ÂˆÛÛœİ›İÜÏX]ØZ]‹›Y\ÜÙ[™Ù\”İXœØÜšX™\œÊ]›Ü›JNÂˆÙ]İXœÊ™]OŠË‹‹œ™]‹Ü]›Ü›WN\œ˜^Kš\Ğ\œ˜^J›İÜÊOÜ›İÜÎ–×_JJNÂˆXØ]Ú
J^ÜÙ]\ÙÊK›Y\ÜØYÙ_	ö+¶-ö)È6+ö,H6+ö,vã6)ö`v*ˆ6av-6*¶,vªvã6a‰ÊNßBˆš[˜[^ÜÙ]ØY[™Ê˜[ÙJNßBˆNÂˆÛÛœİØY[X\Ş[˜Ê
OOÂˆÙ]ØY[™ÊYJNÈÙ]\ÙÊ	ÉÊNÂˆ^ÂˆÛÛœİİ]X]ØZ]›ÛZ\ÙK˜[
]›Ü›\Ë›X\
O™‹›Y\ÜÙ[™Ù\”İXœØÜšX™\œÊšY
JJNÂˆÙ]İXœÊØ˜[N›İ]Ì_×K[YÜ˜[N›İ]ÌW_×KZ]XN›İ]Ì—_×_JNÂˆXØ]Ú
J^ÜÙ]\ÙÊK›Y\ÜØYÙ_	ö+¶-ö)È6+ö,H6+ö,vã6)ö`v*ˆ6av-6*¶,vªvã6a‰ÊNßBˆš[˜[^ÜÙ]ØY[™Ê˜[ÙJNßBˆNÂˆ\ÙQY™™Xİ


OOÛØY[

NßK×JNÂˆÛÛœİÙ[™X\Ş[˜Ê
OOÂˆYŠ]^š[J
J\™]\›ˆÙ]\ÙÊ	öav*¶aˆ6o¶ã6)öaH6,v)È6b6)ö,v+È6ªva¶ã6+Ë‰ÊNÂˆÙ]Ù[™[™ÊYJNÈÙ]\ÙÊ	ÉÊNÂˆ^ÂˆÛÛœİÙ[XİY\]›Ü›\Ë›X\
OœšY
NÂˆÛÛœİ™\İ[ÏV×NÂˆ›ÜŠÛÛœİ]›Ü›HÙˆÙ[XİY
^ÂˆÛÛœİX]ØZ]‹›Y\ÜÙ[™Ù\”Ù[™[Ê]›Ü›K\™Ù]^š[J
JNÂˆ™\İ[Ëœ\Ú
Ü]›Ü›K‹‹œŸJNÂˆBˆÛÛœİ[Øš[\Ï[›Ü›X[^™S\İ
X[X[
NÂˆ]X[X[™\İ[[[ÂˆYŠ[Øš[\Ë›[™İ
[X[X[™\İ[X]ØZ]‹›Y\ÜÙ[™Ù\”Ù[™X[X[
[Øš[\Ë^š[J
JNÂˆÛÛœİİ[[X\O\™\İ[Ë›X\
O˜	Ü]›Ü›\Ë™š[™
OœšYOO\‹œ]›Ü›JOË]_‹œ]›Ü›_Nˆ	Ù˜J‹œÙ[
_H6avb6`v`¶#	Ù˜J‹››İØÛÛ›™XİY
_H6.v-¶b6a¶-6+öaö#	Ù˜J‹™˜Z[Y
_H6a¶)öavb6`v`˜
Kš›Ú[Š	È	ÊNÂˆÙ]\ÙÊ	ø§$È	ÊÜİ[[X\JÊX[X[™\İ[Ø6-6av)ö,vaø #6aö)öã6+ö,ö*¶ãˆ	Ù˜JX[X[™\İ[œÙ[
_H6avb6`v`˜ˆ	ÉÊJNÂˆXØ]Ú
J^ÜÙ]\ÙÊK›Y\ÜØYÙ_	ö)ö,v,ö)öa6o¶ã6)öaH6a¶)öavb6`v`ˆ6*6b6+ÉÊNßBˆš[˜[^ÜÙ]Ù[™[™Ê˜[ÙJNßBˆNÂˆÛÛœİ[š]OX\Ş[˜Ê
OOÂˆÛÛœİ[Øš[\Ï[›Ü›X[^™S\İ
[š]S[Øš[\ÊNÂˆYŠ[[Øš[\Ë›[™İ
\™]\›ˆÙ]\ÙÊ	ö+v+ö)ö`¶a6ã6ªH6-6av)ö,vaÈ6*6,v)öã6+ö.vb6*ˆ6b6)ö,v+È6ªva¶ã6+Ë‰ÊNÂˆÙ]Ù[™[™ÊYJNÈÙ]\ÙÊ	ÉÊNÂˆ^ØÛÛœİX]ØZ]‹›Y\ÜÙ[™Ù\’[š]J[Øš[\Ë[š]U^š[J
JNÜÙ]\ÙÊ8§$È6+ö.vb6*ˆ6*6,v)öã	Ù˜J‹œÙ[‹˜Ûİ[[Øš[\Ë›[™İ
_H6-6av)ö,vaÈ6)ö,v,ö)öa6-6+Ë˜
NßBˆØ]Ú
J^ÜÙ]\ÙÊK›Y\ÜØYÙ_	ö)ö,v,ö)öa6+ö.vb6*ˆ6a¶)öavb6`v`ˆ6*6b6+ÉÊNßBˆš[˜[^ÜÙ]Ù[™[™Ê˜[ÙJNßBˆNÂˆÛÛœİ›İÜÏJİXœÖØXİ]™W_×JK™š[\ŠOÂˆÛÛœİJİš[™Ê‹›[Øš[_	ÉÊJÉÈ	ÊÔİš[™Ê‹™\Ü^WÛ˜[Y_	ÉÊJÉÈ	ÊÔİš[™Ê‹\Ù\—Û˜[Y_	ÉÊJÉÈ	ÊÔİš[™Ê‹™š]™\—Û˜[Y_	ÉÊJÉÈ	ÊÔİš[™Ê‹˜Ú]ÚY	ÉÊJKÓİÙ\Ø\ÙJ
NÂˆ™]\›ˆ\Kš[J
_‹š[˜ÛY\ÊKš[J
KÓİÙ\Ø\ÙJ
JNÂˆJNÂˆÛÛœİÛİ[Ï^ßNÈ]›Ü›\Ë™›Ü‘XXÚ
OØÛÛœİO\İXœÖÜšY_×NØÛİ[ÖÜšYO^Ø[˜K›[™İXİ]™N˜K™š[\ŠO“[X™\Šš\×ØXİ]™OÏÊœİ]\ÏOOIØXİ]™IÏÌNŒ
JOOOLJK›[™İNßJNÂˆ™]\›ˆ]ˆÛ\ÜÓ˜[YOHœ[™[Y\ÜÙ[™Ù\‹XÙ[\‹[˜]]™HYZ[‹]ÛÜšÜÜXÙK\YÙH‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÚ\İYPÛÛ[‰ÜÜXÙKX™]ÙY[‰Ë[YÛ’][\Î‰ØÙ[\‰ËØ\ŒL‹›^Ü˜\‰İÜ˜\	ß_O‚ˆ]Ï¶av,vªv,ˆ6)ö,v,ö)öa6,v*6)ö*¸ #6aö)ÏÚÏÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÛX\™Ú[•Ü__O¶)ö,v,ö)öa6«ö,vb6aöã6#6+ö.vb6*ˆ6av-6*¶,vªvã6aˆ6b6av+öã6,vã6*ˆ6)ö*¶-v)öa6ªv)ö,v*6,v)öaˆ6*6aÈ6,v*6)ö*¸ #6aö)öã6,v,öavã6,ö)öav)öa¶aÏÜÙ]‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^ÛØY[H\ØX›Y^ÛØY[™ßOÛØY[™ÏÉö+ö,H6+v)öa6*6,vb6,¶,v,ö)öa¶ã	Î‰ö*6,vb6,¶,v,ö)öa¶ã6aöavaÉßOØ]Û‚ˆÙ]‚ˆÛ\ÙÉ‰]ˆİ[O^ŞÛX\™Ú[•ÜŒL‹Y[™Î‰ÌL\LÜ	Ë›Ü™\”˜Y]\ÎŒL‹˜XÚÙÜ›İ[™›\ÙËœİ\ÕÚ]
	ø§$ÉÊOÉÈÙXYŒIÎ‰ÈÙ™™ŒYŒ‰ËÛÛÜ›\ÙËœİ\ÕÚ]
	ø§$ÉÊOÉİ˜\ŠK[ÚÊIÎ‰İ˜\ŠKY[™Ù\ŠIË›ÛÙZYÚÌ[™RZYÚŒK__OÛ\ÙßOÙ]ŸBˆ]ˆÛ\ÜÓ˜[YOH™ÜšYˆˆİ[O^ŞÛX\™Ú[•ÜŒM‹[YÛ’][\Î‰Üİ\	ß_O‚ˆ]ˆÛ\ÜÓ˜[YOH˜Ø\™\‚ˆ¶)ö,v,ö)öa6«ö,vb6aöã6+ö,H6aöavaÈ6,v*6)ö*¸ #6aö)ÏÚ‚ˆX™[Û\ÜÓ˜[YOH›]]Y¶«ö,vb6aÈ6«öã6,va¶+ö«ö)öaÛX™[‚ˆÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆ˜[YO^İ\™Ù]HÛÚ[™ÙO^ÙOOœÙ]\™Ù]
K\™Ù]˜[YJ_Hİ[O^ŞİÚY‰ÌL	IËX\™Ú[•Ü__OÜ[Ûˆ˜[YOH˜[Ùš]™\œÈ¶aöavaÈ6,v)öa¶a¶+ö«ö)öaˆ6+ö)ö,v)öã6-6av)ö,vaÏÛÜ[ÛÜ[Ûˆ˜[YOH˜[İ\Ù\œÈ¶aöavaÈ6ªv)ö,v*6,v)öaˆ6`v.v)öaÛÜ[ÛÜÙ[Xİ‚ˆX™[Û\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ\Ü^N‰Ø›ØÚÉËX\™Ú[•ÜŒLŸ_O¶av*¶aˆ6o¶ã6)öaOÛX™[‚ˆ^\™XHÛ\ÜÓ˜[YOHš[œ]ˆ˜[YO^İ^HÛÚ[™ÙO^ÙOOœÙ]^
K\™Ù]˜[YJ_HXÙZÛ\H¶av*¶aˆ6o¶ã6)öaH6«ö,vb6aöã8 )ˆˆİ[O^ŞİÚY‰ÌL	IËZ[’ZYÚŒLÌX\™Ú[•Ü__KÏ‚ˆX™[Û\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ\Ü^N‰Ø›ØÚÉËX\™Ú[•ÜŒLŸ_O¶-6av)ö,vaø #6aö)öã6+ö,ö*¶ã6)ö+¶*¶ã6)ö,vãÛX™[‚ˆ^\™XHÛ\ÜÓ˜[YOHš[œ]ˆ˜[YO^ÛX[X[HÛÚ[™ÙO^ÙOOœÙ]X[X[
K\™Ù]˜[YJ_HXÙZÛ\H¶-6av)ö,vaø #6aö)È6,v)È6*6)È6b6ã6,v«öb6a6ã6)È6+¶-È6+6+öã6+È6+6+ö)È6ªva¶ã6+Èˆİ[O^ŞİÚY‰ÌL	IËZ[’ZYÚÎX\™Ú[•Ü__KÏ‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^ÜÙ[™H\ØX›Y^ÜÙ[™[™ßHİ[O^ŞİÚY‰ÌL	IËX\™Ú[•ÜŒLŸ_OÜÙ[™[™ÏÉö+ö,H6+v)öa6)ö,v,ö)öa	Î‰ö)ö,v,ö)öa6+ö,H6*6a6aö#6*¶a6«ö,v)öaH6b6)öã6*¶)ÉßOØ]Û‚ˆÙ]‚ˆ]ˆÛ\ÜÓ˜[YOH˜Ø\™\‚ˆ¶+ö.vb6*ˆ6*6aÈ6,v*6)ö*¸ #6aö)ÏÚ‚ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÛ[™RZYÚŒK__O¶ªv)ö,v*6,v)öa¶ã6ªvaÈ6aöa¶b6,ˆ6,v*6)ö*ˆ6,v)È6`v.v)öa6a¶ªv,v+öaø #6)öa¶+È6)ö,ˆ6-ö,vã6`ˆ6o¶ã6)öavªv#6a6ã6a¶ªH6b6,vb6+È6*6aÈ6,v*6)ö*¸ #6aö)öã6,v,öavã6,v)È6+ö,vã6)ö`v*ˆ6avã8 #6ªva¶a¶+ËÜ‚ˆ^\™XHÛ\ÜÓ˜[YOHš[œ]ˆ˜[YO^Ú[š]S[Øš[\ßHÛÚ[™ÙO^ÙOOœÙ][š]S[Øš[\ÊK\™Ù]˜[YJ_HXÙZÛ\H¶-6av)ö,vaø #6aö)È6,v)È6*6)È6b6ã6,v«öb6a6ã6)È6+¶-È6+6+öã6+È6+6+ö)È6ªva¶ã6+Èˆİ[O^ŞİÚY‰ÌL	IËZ[’ZYÚŒLLX\™Ú[•Ü_KÏ‚ˆ^\™XHÛ\ÜÓ˜[YOHš[œ]ˆ˜[YO^Ú[š]U^HÛÚ[™ÙO^ÙOOœÙ][š]U^
K\™Ù]˜[YJ_HXÙZÛ\H¶av*¶aˆ6+ö.vb6*ˆ6)ö+¶*¶ã6)ö,vãˆİ[O^ŞİÚY‰ÌL	IËZ[’ZYÚLX\™Ú[•Ü_KÏ‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^Ú[š]_H\ØX›Y^ÜÙ[™[™ßHİ[O^ŞİÚY‰ÌL	IËX\™Ú[•ÜŒLŸ_O¶)ö,v,ö)öa6+ö.vb6*ˆ6o¶ã6)öavªvãØ]Û‚ˆÙ]‚ˆÙ]‚ˆ]ˆÛ\ÜÓ˜[YOH˜Ø\™\ˆİ[O^ŞÛX\™Ú[•ÜŒMŸ_O‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÚ\İYPÛÛ[‰ÜÜXÙKX™]ÙY[‰Ë[YÛ’][\Î‰ØÙ[\‰ËØ\ŒL›^Ü˜\‰İÜ˜\	ß_O]İ[O^ŞÛX\™Ú[›İÛN_O¶av-6*¶,vªvã6aˆ6,v*6)ö*¸ #6aö)ÏÚÜ[ˆÛ\ÜÓ˜[YOH›]]Y¶aö,H6o¶ã6)öax #6,v,ö)öaˆ6`vaö,v,ö*ˆ6av,ö*¶`¶a6+¶b6+È6,v)È6+ö)ö,v+ËÜÜ[Ù][œ]Û\ÜÓ˜[YOHš[œ]ˆ˜[YO^Ü_HÛÚ[™ÙO^ÙOOœÙ]JK\™Ù]˜[YJ_HXÙZÛ\H¶+6,ö*¶+6b6+ö,H6av-6*¶,vªvã6aˆˆİ[O^ŞÛX^ÚYŒ_KÏÙ]‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\X\™Ú[•ÜŒM›^Ü˜\‰İÜ˜\	ß_OÜ]›Ü›\Ë›X\
O]ÛˆÙ^O^ÜšYHÛ\ÜÓ˜[YO^ØXİ]™OOO\šYÉØˆ	Î‰ØˆÉßHÛÛXÚÏ^Ê
OOÜÙ]Xİ]™JšY
NÚYŠJİXœÖÜšY_×JK›[™İ
[ØY]›Ü›JšY
Nß_OÜšXÛÛŸHÜ]_H0­ÈÙ˜JÛİ[ÖÜšYK˜Xİ]™J_H6`v.v)öa6)ö,ˆÙ˜JÛİ[ÖÜšYK˜[
_OØ]ÛŠ_OÙ]‚ˆ]ˆİ[O^ŞÛİ™\™›İÖ‰Ø]]ÉËX\™Ú[•ÜŒM_OX›Hİ[O^ŞÛZ[•ÚYL_OXYˆÏİ¶a¶)öaH6av-6*¶,vªOİ¶-6av)ö,vaÈ6aöav,v)öaÏİ¶)ö,v*¶*6)ö-È6*6)È6,ö)öav)öa¶aÏİ¶-6a¶)ö,öaÈ6«ö`v*¶«öbİ¶b6-¶.vã6*İ¶(¶+¶,vã6aˆ6av-6)öaö+öaÏİ¶*¶)ö,vã6+ˆ6)ö*¶-v)öaİİİXY›ÙOÜ›İÜË›X\

‹JOOˆÙ^O^Ü‹šY_OÙ˜JJÌJ_OİÜ‹™\Ü^WÛ˜[Y_‹\Ù\—Û˜[Y_‹™š]™\—Û˜[Y_	ø %	ßOØİ\H›ˆÜ‹›[Øš[_	ø %	ßOİÜ‹™š]™\—Û˜[YOØ6,v)öa¶a¶+öaÎˆ	Ü‹™š]™\—Û˜[Y_XŠ‹\Ù\—Û˜[YOØ6ªv)ö,v*6,Nˆ	Ü‹\Ù\—Û˜[Y_X‰ø %	Ê_Oİ\H›ˆÜ‹˜Ú]ÚY	ø %	ßOİÜ[ˆÛ\ÜÓ˜[YOH˜˜YÙHˆİ[O^ŞØÛÛÜ“[X™\Š‹š\×ØXİ]™OÏÊ‹œİ]\ÏOOIØXİ]™IÏÌNŒ
JOOOLOÉİ˜\ŠK[ÚÊIÎ‰İ˜\ŠKY[™Ù\ŠIß_OÓ[X™\Š‹š\×ØXİ]™OÏÊ‹œİ]\ÏOOIØXİ]™IÏÌNŒ
JOOOLOÉö`v.v)öa	Î‰ö.¶ã6,v`v.v)öa	ßOÜÜ[İÙšŠ‹›\İÜÙY[—Ø]
_	ø %	ßOİÙšŠ‹˜Ü™X]YØ]
_	ø %	ßOİİŠ_Oİ›ÙOİX›OÈ\›İÜË›[™İ	‰Û\ÜÓ˜[YOH›]]Yˆİ[O^ŞÜY[™ÎŒ^[YÛ‰ØÙ[\‰ß_O¶*6,v)öã6,v*6)ö*ˆÜ]›Ü›\Ë™š[™
OœšYOOXXİ]™JOË]_H6av-6*¶,vªvã6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‹ÜŸOÙ]‚ˆÙ]‚ˆÙ]ÂŸB‚™[˜İ[Ûˆ^\›Û\ØØ\J˜[YJ^Ü™]\›ˆİš[™Ê˜[YOÏÉÉÊKœ™\XÙJÖÉˆ‰×KÙËÚ\˜Xİ\OŠÉÉ‰Î‰É˜[\ÉË	Ï	Î‰É›ÉË	Ï‰Î‰É™İÉË	È‰Î‰Éœ][İÉË‰È‰ÉˆÌÎNÉßVØÚ\˜Xİ\—JJNßB™[˜İ[Ûˆ^\›Û[X™\Š˜[YKXÚ[X[ÏL
^Ü™]\›ˆ˜[YOOO[[˜[YOOO][™Yš[™Y˜[YOOOIÉÏÉø %	Î“[X™\Š˜[YJKÓØØ[Tİš[™Ê	Ù˜KRT‰ËÛX^[][Qœ˜Xİ[Û‘YÚ]Î™XÚ[X[ßJNßB™[˜İ[Ûˆ^\›ÛÛ\[
›İË^[İ]
^ÂˆÛÛœİ[ÛÏVÉö`v,vb6,v+öã6a‰Ë	ö)ö,v+öã6*6aö-6*‰Ë	ö+¶,v+ö)ö+ÉË	ö*¶ã6,IË	öav,v+ö)ö+ÉË	ö-6aö,vã6b6,IË	öavaö,IË	ö(¶*6)öa‰Ë	ö(¶,6,IË	ö+öã	Ë	ö*6aöava‰Ë	ö)ö,ö`va¶+É×NÂˆÛÛœİš[™[™ÜÏ^Éöa¶)öaIÎ‰Ùš\œİÛ˜[YIË	öa¶)öaH6+¶)öa¶b6)ö+ö«öã	Î‰Û\İÛ˜[YIË	öªv+È6ava6ã	Î‰Û˜][Û˜[ØÛÙIË	ö,öav*‰Î‰Ü›ÛIË	ö-v`v,H6av+6,v+ÈH6ã6ªH6av*¶)öaöa	Î‰ÛX\œšYY	Ë	ö*¶.v+ö)ö+È6`v,v,¶a¶+ÉÎ‰ØÚ[™[‰Ë	ö,vb6,ˆ6ªv)ö,vªv,v+È6ªva	Î‰Ù^\ÉË	öav,v+¶-vã	Î‰ÛX]™WÙ^\ÉË	ö.¶ã6*6*‰Î‰ØXœÙ[˜ÙWÙ^\ÉË	ö)ö,ö*¶.va6)ö+6ã	Î‰ÜÚXÚ×Ù^\ÉË	ö,vb6,ˆ6ªv)ö,vªv,v+È6avb6*ö,IÎ‰ÙY™™Xİ]™WÙ^\ÉË	ö+ö,ö*¶av,¶+È6,vb6,¶)öa¶aÉÎ‰ÙZ[WİØYÙIË	öav,¶+È6,öa¶b6)ö*‰Î‰ÜÙ[š[Üš]WİØYÙIË	öav,¶+È6-6.¶a	Î‰Ú›Ø—İØYÙIË	ö+v`¶b6`ˆ6av)öaöã6)öa¶aÉÎ‰Û[ÛWİØYÙIË	ö+v`ˆ6*¶)öaöa	Î‰ÛX\œšXYÙIË	ö+v`ˆ6)öb6a6)ö+ÉÎ‰ØÚ[Ø[İØ[˜ÙIË	ö,ö)ö.v*ˆ6+6av.vaÈ6ªv)ö,vã	Î‰ÙœšY^WÚİ\œÉË	ö+6av.vaÈ6ªv)ö,vã	Î‰ÙœšY^WØ[[İ[	Ë	ö,ö)ö.v*ˆ6*¶.v-öã6a6ªv)ö,vã	Î‰ÚÛY^WÚİ\œÉË	ö*¶.v-öã6a6ªv)ö,vã	Î‰ÚÛY^WØ[[İ[	Ë	ö,ö)ö.v*ˆ6-6*6ªv)ö,vã	Î‰ÛšYÚÚİ\œÉË	ö-6*6ªv)ö,vã	Î‰ÛšYÚØ[[İ[	Ë	ö+ö,v-v+È6a¶b6*6*ˆ6ªv)ö,vã	Î‰ÜÚYÜ\˜Ù[	Ë	öav*6a6.ˆ6a¶b6*6*ˆ6ªv)ö,vã	Î‰ÜÚYØ[[İ[	Ë	ö,ö)ö.v*ˆ6)ö-¶)ö`vaÈ6ªv)ö,IÎ‰Ûİ™\[YWÚİ\œÉË	ö)ö-¶)ö`vaÈ6ªv)ö,IÎ‰Ûİ™\[YWØ[[İ[	Ë	ö+v`ˆ6av,öªva‰Î‰Úİ\Ú[™ÉË	ö+v`ˆ6*6a‰Î‰Ù›ÛÙ	Ë	öav*¶`v,v`¶aÉÎ‰Ûİ\‰Ë	ö+6av.H6+v`¶b6`ˆ6b6av,¶)öã6)ÉÎ‰ÙÜ›ÜÜÉË	öav,ö)ö.v+öaËö,ö)öã6,H6ªv,öb6,v)ö*‰Î‰ØY˜[˜ÙIË	ö*6ã6avaÈ6*¶)öavã6aˆ6)ö+6*¶av)ö.vã	Î‰Ú[œİ\˜[˜ÙIË	öav)öa6ã6)ö*‰Î‰İ^	Ë	ö+¶)öa6-H6o¶,v+ö)ö+¶*¶ã	Î‰Û™]	ßNÂˆÛÛœİÙ[Ï[^[İ]˜ÛÛ›ÛË›X\
ÛÛ›ÛOÂˆÛÛœİÜÚ][ÛXY‰Ó[X™\ŠÛÛ›Û“Y
KÛ^[İ]ÚY
ŒLINİÜ‰Ó[X™\ŠÛÛ›Û•Ü
KÛ^[İ]šZYÚ
ŒLINİÚY‰Ó[X™\ŠÛÛ›Û•ÚY
KÛ^[İ]ÚY
ŒLINÚZYÚ‰Ó[X™\ŠÛÛ›Û’ZYÚ
KÛ^[İ]šZYÚ
ŒLINØÂˆYŠÛÛ›ÛšÚ[™OOIÔ™Xİ[™ÛIÈÛÛ›ÛšÚ[™OOIÓ[™IÊ\™]\›ˆ]ˆÛ\ÜÏH‰ØÛÛ›ÛšÚ[™OOIÓ[™IÏÉÙ]šY\‰Î‰Ùœ˜[YIßHˆİ[OH‰ÜÜÚ][ÛŸHÙ]˜ÂˆYŠÛÛ›ÛšÚ[™OOIÒ[XYÙIÊ\™]\›ˆ[YÈ[H¶a¶-6)öaˆ6-6,vªv*ˆˆÜ˜ÏH‰Ü^\›Û\ØØ\J^[İ]›ÙÛÊ_Hˆİ[OH‰ÜÜÚ][ÛŸ[Øš™XİYš]˜ÛÛZ[ˆ˜ÂˆÛÛœİšY[Xš[™[™ÜÖØÛÛ›ÛÛÛ›ÛÛİ\˜ÙWNÂˆÛÛœİ˜[YOXÛÛ›ÛšÚ[™OOIÕ^›Ş	ÏÊšY[Ü›İË™]VÙšY[N›[
NŠÛÛ›Û“˜[YOOOIÓX™[‰ÏØ	Û[ÛÖÓ[X™\Š›İËœ\š[ÙÚ›JKLW_vav)öaÈ	Ó[X™\Š›İËœ\š[ÙÚJKÓØØ[Tİš[™Ê	Ù˜KRT‰Ëİ\ÙQÜ›İ\[™Î™˜[Ù_J_X˜ÛÛ›ÛØ\[ÛŠNÂˆÛÛœİ^XÛÛ›ÛšÚ[™OOIÕ^›Ş	È	‰ˆVÉÙš\œİÛ˜[YIË	Û\İÛ˜[YIË	Û˜][Û˜[ØÛÙIË	Ü›ÛI×Kš[˜ÛY\ÊšY[
OÊ˜[YOOO[[˜[YOOO][™Yš[™YÉÉÎœ^\›Û[X™\Š˜[YKÛÛ›Û‘›Ü›X]OOIÑÙ[™\˜[[X™\‰ÏÍŒ
JN˜[YNÂˆÛÛœİ›ŞYXÛÛ›ÛšÚ[™OOIÕ^›Ş	ßÉÓX™[ÉË	ÓX™[	Ë	ÓX™[I×Kš[˜ÛY\ÊÛÛ›Û“˜[YJNÂˆ™]\›ˆ]ˆÛ\ÜÏH˜Ù[	Ø›ŞYÉØ›ŞY	Î‰ÉßHˆİ[OH‰ÜÜÚ][ÛŸY›Û\Ú^™N‰Ó[X™\ŠÛÛ›Û‘›ÛÚ^™_L
_\Ù›Û]ÙZYÚ‰Ó[X™\ŠÛÛ›Û‘›ÛÙZYÚ
_H‰Ü^\›Û\ØØ\J^
_OÙ]˜ÂˆJKš›Ú[Š	ÉÊNÂˆ™]\›ˆYØİ\H[[[™ÏH™˜Hˆ\HœXYY]HÚ\œÙ]H]‹N]O¶`vã6-6+v`¶b6`¶ã	Ü^\›Û\ØØ\J›İËœ\š[ÙÚJÉËÉÊÜ›İËœ\š[ÙÚ›J_Oİ]O[šÈ™[Hœİ[\ÚY]ˆ™YH‹İ™[™Ü‹İ˜^š\›X]‹Õ˜^š\›X]‹Y›ÛY˜XÙK˜ÜÜÈİ[OYÙ^ÜÚ^™NMH[™ØØ\NÛX\™Ú[[[_JØ›Ş\Ú^š[™Î˜›Ü™\‹X›ŞX›Ù^ÛX\™Ú[ŒØ˜XÚÙÜ›İ[™Ú]NØÛÛÜ˜›XÚÎÙ›ÛY˜[Z[N‰ĞˆÛXIË˜^š\›X]‹ZÛXKØ[œË\Ù\šYŸKœÛ\ÜÜÚ][Ûœ™[]]™NÙ\™Xİ[Û›İÚYŒŒ[NÚZYÚ‰ÌŒ
›^[İ]šZYÚÛ^[İ]ÚY[[_KœÛ\ŠÜÜÚ][Û˜XœÛÛ]_K˜Ù[Ù\™Xİ[ÛœÙ\Ü^N™›^Ø[YÛ‹Z][\Î˜Ù[\Ú\İYKXÛÛ[˜Ù[\İÚ]K\ÜXÙN››İÜ˜\Û[™KZZYÚŒKŒ_K˜›ŞYØ›Ü™\‹Œ›[HÛÛY›XÚÎØ˜XÚÙÜ›İ[™Ú]_K™œ˜[Y^Ø›Ü™\‹Œ›[HÛÛYÎNNNÜÚ[\‹Y]™[Î››Û™_K™]šY\Ø›Ü™\‹[Y‹Œ›[HÛÛYØXXNÜÚ[\‹Y]™[Î››Û™_K˜Xİ[ÛœŞÜY[™ÎŒLœİ^X[YÛ˜Ù[\ŸPYYXHš[Ë˜Xİ[ÛœŞÙ\Ü^N››Û™_X›Ù^İÚYŒŒ[__OÜİ[OÚXY›ÙO]ˆÛ\ÜÏH˜Xİ[ÛœÈ]ÛˆÛ˜ÛXÚÏHÚ[™İËœš[

H¶¡¶)öoˆ6`vã6-MOØ]Ûˆ8 %6av`¶ã6)ö,È6ìvì6ì6j¶#6*6+öb6aˆ6,ö,v*6,v«È6av,vb6,v«ö,OÙ]XZ[ˆÛ\ÜÏHœÛ\‰ØÙ[ßOÛXZ[Ø›ÙOÚ[˜ÂŸB˜\Ş[˜È[˜İ[Ûˆ^\›Ûš[
Y
^ÂˆÛÛœİÜ\]Ú[™İË›Ü[Š	ÉË	×Ø›[šÉÊNÂˆYŠ\Ü\
^Ø[\
	ö*6,v)öã6¡¶)öo¶#6)ö+6)ö,¶aöe6*6)ö,ˆ6-6+öaˆ6o¶a¶+6,vaÈ6,v)È6*6+öaöã6+Ë‰ÊNÜ™]\›ßBˆÜ\™Øİ[Y[Üš]J	Ï\Hœ¶+ö,H6+v)öa6(¶av)ö+öaø #6,ö)ö,¶ã6`vã6-8 )Ü‰ÊNÂˆ^ÂˆÛÛœİÙ]Z[™\ÜÛœÙWOX]ØZ]›ÛZ\ÙK˜[
ÑÑU
	ËØYZ[‹Ü^\›ÛÉÊÚY
K™]Ú
	ËØ\ÜÙ]ËÜ^\›ÛXXØÙ\ÜË[^[İ]šœÛÛ‰ÊWJNÂˆYŠ\™\ÜÛœÙK›ÚÊ]›İÈ™]È\œ›ÜŠ	ö`¶)öa6*6¡¶)öoˆ6*6)ö,v«ö,6)ö,vã6a¶-6+ÉÊNÂˆÛÛœİ^[İ]X]ØZ]™\ÜÛœÙKšœÛÛŠ
NÜÜ\™Øİ[Y[›Ü[Š
NÜÜ\™Øİ[Y[Üš]J^\›ÛÛ\[
]Z[œ›İË^[İ]
JNÜÜ\™Øİ[Y[˜ÛÜÙJ
NÂˆ]ØZ]Ü\™Øİ[Y[™›ÛËœ™XYNÂˆÜ\™Øİ[Y[œ]Y\TÙ[XİÜ[
	Ë˜Ù[	ÊK™›Ü‘XXÚ
Ù[OÚYŠÙ[œØÜ›ÛÚY˜Ù[˜ÛY[ÚY
^ØÛÛœİÚ^™O\\œÙQ›Ø]
Ü\™Ù]ÛÛ\]Yİ[JÙ[
K™›ÛÚ^™JNØÙ[œİ[K™›ÛÚ^™OSX]›X^
Ú^™J˜Ù[˜ÛY[ÚYØÙ[œØÜ›ÛÚY
JÉÜ	Îß_JNÂˆ]ØZ]›ÛZ\ÙK˜[
\œ˜^K™œ›ÛJÜ\™Øİ[Y[š[XYÙ\ÊK›X\
[XYÙOOš[XYÙK˜ÛÛ\]OÔ›ÛZ\ÙKœ™\ÛÛ™J
N›™]È›ÛZ\ÙJ™\ÛÛ™OOÚ[XYÙK›Û›ØY\™\ÛÛ™NÚ[XYÙK›Û™\œ›Ü\™\ÛÛ™NßJJJNÂˆYŠ\Ü\˜ÛÜÙY
^ÜÜ\™›Øİ\Ê
NÜÜ\œš[

NßBˆXØ]Ú
\œ›ÜŠ^ÚYŠ\Ü\˜ÛÜÙY
\Ü\˜ÛÜÙJ
NØ[\
\œ›Ü‹›Y\ÜØYÙ_	ö(¶av)ö+öaø #6,ö)ö,¶ã6¡¶)öoˆ6a¶)öavb6`v`ˆ6*6b6+ÉÊNßBŸB™[˜İ[ÛˆÛÛ\[T^\›Û\ØY

^ÂˆÛÛœİÚK›WO]Ù^RŠ
NØÛÛœİÙ›Ü›KÙ]›Ü›WO]\ÙTİ]JÜ\š[ÙÚNšK\š[ÙÚ›Nš›_JNØÛÛœİÙš[KÙ]š[WO]\ÙTİ]J[
NØÛÛœİÜ™]šY]ËÙ]™]šY]×O]\ÙTİ]J[
NØÛÛœİÜ™\XÙKÙ]™\XÙWO]\ÙTİ]J˜[ÙJNØÛÛœİØ\ŞKÙ]\ŞWO]\ÙTİ]J˜[ÙJNØÛÛœİÛY\ÜØYÙKÙ]Y\ÜØYÙWO]\ÙTİ]J	ÉÊNØÛÛœİØÚÏ]\ÙT™YŠ˜[ÙJNÂˆÛÛœİ™\Ù]J
OOÜÙ]™]šY]Ê[
NÜÙ]™\XÙJ˜[ÙJNÜÙ]Y\ÜØYÙJ	ÉÊNßNÂˆÛÛœİİX›Z]X\Ş[˜ÊÛÛ[Z]
OOÂˆYŠØÚË˜İ\œ™[
\™]\›ÚYŠYš[J^ÜÙ]Y\ÜØYÙJ	ö`v)öã6aÖ6-6,vªv*ˆ6,v)È6)öa¶*¶+¶)ö*6ªva¶ã6+Ë‰ÊNÜ™]\›ßBˆYŠÛÛ[Z]	‰ˆ
\™]šY]È
™]šY]Ëœ™]š\Ú[Ûˆ	‰ˆ\™\XÙJJJ^ÜÙ]Y\ÜØYÙJ	öo¶ã6-8 #6a¶av)öã6-6b6*¶(öã6ã6+È6+6)öã6«ö,¶ã6a¶ã6a6)ö,¶aH6)ö,ö*‹‰ÊNÜ™]\›ßBˆØÚË˜İ\œ™[]YNÜÙ]\ŞJYJNÜÙ]Y\ÜØYÙJ	ÉÊNÂˆ^ØÛÛœİ›ÙO[™]È›Ü›Q]J
NØ›ÙK˜\[™
	Ùš[IËš[JNÓØš™Xİ™[šY\Ê›Ü›JK™›Ü‘XXÚ

ÚÙ^K˜[YWJOO˜›ÙK˜\[™
Ù^Kİš[™Ê˜[YJJJNØ›ÙK˜\[™
	Û[ÙIËÛÛ[Z]ÉØÛÛ[Z]	Î‰Ü™]šY]ÉÊNÚYŠÛÛ[Z]
^Ø›ÙK˜\[™
	İÚÙ[‰Ë™]šY]ËÚÙ[ŠNØ›ÙK˜\[™
	Ü™\XÙIË™\XÙOÉÌIÎ‰Ì	ÊNßBˆÛÛœİ™\ÜÛœÙOX]ØZ]Ù™]ÚÚ]]]
TWĞTÑJÉËØYZ[‹Ü^\›ÛÚ[\Ü	ËÛY]Ù‰ÔÔÕ	Ë›Ù_JNØÛÛœİ™\İ[X]ØZ]Ü™XYœÛÛ”™\ÜÛœÙJ™\ÜÛœÙJNÚYŠ\™\ÜÛœÙK›ÚÊ]›İÈ™]È\œ›ÜŠ™\İ[™\œ›ÜŸ	ö*6)ö,v«ö,6)ö,vã6a¶)öavb6`v`ˆ6*6b6+ÉÊNÂˆYŠÛÛ[Z]
^×Ú[˜[Y]PØXÚJ
NÜÙ]™]šY]Ê[
NÜÙ]™\XÙJ˜[ÙJNÜÙ]Y\ÜØYÙJ	ø§$È	ÊÜ™\İ[˜Ûİ[
ÉÈ6,v+öã6`H6*ö*6*ˆ6-6+ö&È6`vã6-8 #6aö)öã6*¶-ö*6ã6`¸ #6ã6)ö`v*¶aÈ6+ö,H6)öa¶+ö,vb6ã6+È6`¶)ö*6a6av-6)öaö+öaø #6)öa¶+Ë‰ÊNßY[ÙHÙ]™]šY]Ê™\İ[
NÂˆXØ]Ú
\œ›ÜŠ^ÜÙ]Y\ÜØYÙJ\œ›Ü‹›Y\ÜØYÙJNÚYŠÛÛ[Z]
^ÜÙ]™]šY]Ê[
NÜÙ]™\XÙJ˜[ÙJNß_Yš[˜[^ÛØÚË˜İ\œ™[Y˜[ÙNÜÙ]\ŞJ˜[ÙJNßBˆNÂˆ™]\›ˆ]ˆÛ\ÜÓ˜[YOH˜Ø\™\Ï¶*6)ö,v«ö,6)ö,vã6`v)öã6a6+v`¶b6`ˆ6-6,vªv*ÚÏÛ\ÜÓ˜[YOH›]]Y¶`v`¶-ÈÖ6av-ö)ö*6`ˆ6a¶avb6a¶aöe6-6,vªv*¶&È6b6)ö+v+È6av*6)öa6.ˆ6,vã6)öa6)ö,ö*‹ˆ6)ö*6*¶+ö)È6o¶ã6-8 #6a¶av)öã6-6,v)È6*6,v,v,öã6b6,öo¶,È6*ö*6*ˆ6a¶aö)öã6ã6ªva¶ã6+Ëˆ6)ö-öa6)ö.v)ö*ˆ6)öã6aˆ6`v)öã6a6#6*¶(öã6ã6+È6*6)öa¶ªvã6b6)ö,vã6,ˆ6a¶ã6,ö*‹Ü]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\ŒL›^Ü˜\‰İÜ˜\	ËX\™Ú[•ÜŒM_OX™[¶,ö)öa[œ]\šXK[X™[H¶,ö)öa6+v`¶b6`ˆˆÛ\ÜÓ˜[YOHš[œ]ˆ\OH›[X™\ˆˆZ[HŒLÌˆX^HŒMLˆ\ØX›Y^Ø\Ş_H˜[YO^Ù›Ü›Kœ\š[ÙÚ_HÛÚ[™ÙO^Ù]™[OÜ™\Ù]

NÜÙ]›Ü›JË‹‹™›Ü›K\š[ÙÚN™]™[\™Ù]˜[Y_JNß_KÏÛX™[X™[¶av)öaÈÙ[Xİ\šXK[X™[H¶av)öaÈ6+v`¶b6`ˆˆÛ\ÜÓ˜[YOHš[œ]ˆ\ØX›Y^Ø\Ş_H˜[YO^Ù›Ü›Kœ\š[ÙÚ›_HÛÚ[™ÙO^Ù]™[OÜ™\Ù]

NÜÙ]›Ü›JË‹‹™›Ü›K\š[ÙÚ›N™]™[\™Ù]˜[Y_JNß_OĞ\œ˜^K™œ›ÛJÛ[™İŒLŸK
Ë[™^
OOÜ[ÛˆÙ^O^Ú[™^
Ì_H˜[YO^Ú[™^
Ì_OÚ[™^
Ì_OÛÜ[ÛŠ_OÜÙ[XİÛX™[[œ]\šXK[X™[H¶`v)öã6a6+v`¶b6`ˆ6-6,vªv*ˆˆ\OH™š[HˆXØÙ\H‹Şˆ\ØX›Y^Ø\Ş_HÛÚ[™ÙO^Ù]™[OÜ™\Ù]

NÜÙ]š[J]™[\™Ù]™š[\ÏË–Ì_[
Nß_KÏ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆ\ØX›Y^Ø\Ş_Yš[_HÛÛXÚÏ^Ê
OOœİX›Z]
˜[ÙJ_OØ\ŞOÉö+ö,H6+v)öa6o¶,v+ö)ö,¶-8 )‰Î‰ö*6,v,v,öã6b6o¶ã6-8 #6a¶av)öã6-	ßOØ]ÛÙ]ÛY\ÜØYÙI‰›ÛOHœİ]\ÈÛY\ÜØYÙ_OÜŸ^Ü™]šY]É‰]ˆİ[O^ŞÛX\™Ú[•ÜŒMŸ_OÜ™]šY]Ë˜Ûİ[H6,v+öã6`v&ÈÜ™]šY]Ë›X]ÚYH6*¶-ö*6ã6`ˆ6ã6ªv*¶)ö&ÈÜ™]šY]Ë˜Ûİ[\™]šY]Ë›X]ÚYH6a¶ã6)ö,¶ava¶+È6*¶-ö*6ã6`ˆ6+ö,ö*¶ãØÜÛ\ÜÓ˜[YOH›]]Y¶,v+öã6`x #6aö)öã6a¶)öava¶-ö*6`ˆ6*6,v)öã6av+öã6,H6+v`v.6avã8 #6-6b6a¶+È6b6*6aÈ6aöã6¡ˆ6ªv)ö,v*6,vã6a¶av)öã6-6+ö)ö+öaÈ6a¶avã8 #6-6b6a¶+Ëˆ6a¶)öaH6b6a¶)öaH6+¶)öa¶b6)ö+ö«öã6*6,v)öã6*¶-ö*6ã6`ˆ6+¶b6+öªv)ö,H6)ö,ö*¶`v)ö+öaÈ6a¶avã8 #6-6b6+ËÜÜ™]šY]Ëœ™]š\Ú[ÛŒ	‰X™[[œ]\OH˜ÚXÚØ›ŞˆÚXÚÙY^Ü™\XÙ_HÛÚ[™ÙO^Ù]™[OœÙ]™\XÙJ]™[\™Ù]˜ÚXÚÙY
_H\ØX›Y^Ø\Ş_KÏˆ6*¶(öã6ã6+È6+6)öã6«ö,¶ã6a¶ã6a¶,ö+¶aöe6`v.v)öa6)öã6aˆ6av)öaö&È6a¶,ö+¶aöe6`¶*6a6ã6+ö,H6,ö)ö*6`¶aöe6,ö,vb6,H6+v`v.6avã8 #6-6b6+ËÛX™[ŸO]ˆİ[O^ŞÛİ™\™›İÎ‰Ø]]ÉËX^ZYÚŒ_OX›HÛ\ÜÓ˜[YOH›XY¶,v+öã6`H6)öªv,öaİ¶o¶,v,öa¶aİ¶ªv+È6ava6ãİ¶+¶)öa6-H6o¶,v+ö)ö+¶*¶ã
6,vã6)öa
Oİ¶*¶-ö*6ã6`İ¶aö-6+ö)ö,OİİİXY›ÙOÜ™]šY]Ëœ›İÜË›X\
›İÏOˆÙ^O^Ü›İËœÛİ\˜ÙWÜ›İßOÜ›İËœÛİ\˜ÙWÜ›İßOİÜ›İË™]K™š\œİÛ˜[Y_HÜ›İË™]K›\İÛ˜[Y_OİÜ›İË™]K›˜][Û˜[ØÛÙ_OİÜ^\›Û[X™\Š›İË™]K›™]
_OİÜ›İË\Ù\—ÚYÉöªv)ö,v*6,HÉÊÜ›İË\Ù\—ÚYœ›İË›X]ÚÜİ]\ÏOOIØÛÛ™›Xİ	ÏÉö*¶.v)ö,v-ˆ6-6a¶)ö,öaÉÎ‰öa¶ã6)ö,¶ava¶+È6*¶-ö*6ã6`‰ßOİÜ›İËØ\›š[™ÜËš›Ú[Š	È	Ê_OİİŠ_Oİ›ÙOİX›OÙ]]ÛˆÛ\ÜÓ˜[YOH˜ˆˆİ[O^ŞÛX\™Ú[•ÜŒM_H\ØX›Y^Ø\Ş_
™]šY]Ëœ™]š\Ú[ÛŒ	‰ˆ\™\XÙJ_HÛÛXÚÏ^Ê
OOœİX›Z]
YJ_O¶*ö*6*ˆ6a¶aö)öã6ã6)ö-öa6)ö.v)ö*ˆ6+v`¶b6`Ø]ÛÙ]ŸOÙ]ÂŸB™[˜İ[ÛˆÛÛ\[T^\›Û\İ

^ÂˆÛÛœİÙš[\œËÙ]š[\œ×O]\ÙTİ]JŞYX\‰ÉË[Û‰ÉËN‰ÉËİ]\Î‰ÉËYÙNŒ_JNØÛÛœİÜ™\İ[Ù]™\İ[O]\ÙTİ]J[
NØÛÛœİÙ\œ›Ü‹Ù]\œ›Ü—O]\ÙTİ]J	ÉÊNØÛÛœİØ\ŞKÙ]\ŞWO]\ÙTİ]J˜[ÙJNØÛÛœİÜ™Yœ™\ÚÙ]™Yœ™\ÚO]\ÙTİ]J
NØÛÛœİÙ]Z[Ù]]Z[O]\ÙTİ]J[
NØÛÛœİÛX\[™ËÙ]X\[™×O]\ÙTİ]J[
NØÛÛœİÜ]Y\KÙ]]Y\WO]\ÙTİ]J	ÉÊNØÛÛœİİ\Ù\œËÙ]\Ù\œ×O]\ÙTİ]J×JNØÛÛœİİ\Ù\’YÙ]\Ù\’YO]\ÙTİ]J	ÉÊNØÛÛœİÙ[™\˜][Û]\ÙT™YŠ
NØÛÛœİXİ[Û]\ÙT™YŠ˜[ÙJNÂˆ\ÙQY™™Xİ


OOØÛÛœİ™\œÚ[ÛJÊÙÙ[™\˜][Û‹˜İ\œ™[ÜÙ]\ŞJYJNÜÙ]\œ›ÜŠ	ÉÊNØÛÛœİ[Y\\Ù][Y[İ]


OOÑÑU
	ËØYZ[‹Ü^\›ÛÉÊÛ™]ÈT“ÙX\˜Ú\˜[\Êš[\œÊJK[Š˜[YOOÚYŠ™\œÚ[ÛOOYÙ[™\˜][Û‹˜İ\œ™[
\Ù]™\İ[
˜[YJNßJK˜Ø]Ú
˜Z[\™OOÚYŠ™\œÚ[ÛOOYÙ[™\˜][Û‹˜İ\œ™[
^ÜÙ]™\İ[
[
NÜÙ]\œ›ÜŠ˜Z[\™K›Y\ÜØYÙJNß_JK™š[˜[J

OOÚYŠ™\œÚ[ÛOOYÙ[™\˜][Û‹˜İ\œ™[
\Ù]\ŞJ˜[ÙJNßJNßKL
NÜ™]\›Š
OOØÛX\•[Y[İ]
[Y\ŠNÙÙ[™\˜][Û‹˜İ\œ™[
ÊÎßNßKÙš[\œË™Yœ™\ÚJNÂˆÛÛœİš[\JÙ^K˜[YJOOœÙ]š[\œÊ™]š[İ\ÏOŠË‹‹œ™]š[İ\ËÚÙ^WN˜[YKYÙNŒ_JJNÂˆÛÛœİÚİÑ]Z[X\Ş[˜ÊY
OOÚYŠXİ[Û‹˜İ\œ™[
\™]\›ØXİ[Û‹˜İ\œ™[]YNİ^ÜÙ]]Z[
]ØZ]ÑU
	ËØYZ[‹Ü^\›ÛÉÊÚY
JNßXØ]Ú
˜Z[\™J^ÜÙ]\œ›ÜŠ˜Z[\™K›Y\ÜØYÙJNßYš[˜[^ØXİ[Û‹˜İ\œ™[Y˜[ÙNß_NÂˆÛÛœİÙX\˜Ú\Ù\œÏX\Ş[˜Ê
OOÚYŠXİ[Û‹˜İ\œ™[
\™]\›ØXİ[Û‹˜İ\œ™[]YNİ^ØÛÛœİ˜[YOX]ØZ]‹œØ[\TÛ\\Ù\œÊ]Y\JNÜÙ]\Ù\œÊ˜[YKœ›İÜß×JNßXØ]Ú
˜Z[\™J^ÜÙ]\œ›ÜŠ˜Z[\™K›Y\ÜØYÙJNßYš[˜[^ØXİ[Û‹˜İ\œ™[Y˜[ÙNß_NÂˆÛÛœİX]ÚX\Ş[˜Ê
OOØÛÛœİÙ[XİY]\Ù\œË™š[™
\Ù\O”İš[™Ê\Ù\‹šY
OOOTİš[™Ê\Ù\’Y
JNÚYŠ\Ù[XİY[X\[™ßXİ[Û‹˜İ\œ™[
\™]\›ÚYŠXÛÛ™š\›J6*¶-ö*6ã6`ˆ6+ö,ö*¶ã0ªÉÛX\[™Ë™[\ŞYYWÛ˜[Y_p®È6*6)È0ªÉÜÙ[XİY›˜[Y_Ù[XİY\Ù\›˜[Y_p®ö'È6)öã6aˆ6`vã6-6*6aÈ6)öã6aˆ6+v,ö)ö*6a¶av)öã6-6+ö)ö+öaÈ6+¶b6)öaö+È6-6+Ë˜
J\™]\›ØXİ[Û‹˜İ\œ™[]YNİ^Ø]ØZ]ÑS‘
	ÔU	Ë	ËØYZ[‹Ü^\›ÛÉÊÛX\[™ËšY
ÉËÛX]Ú	Ëİ\Ù\—ÚY“[X™\Š\Ù\’Y
_JNÜÙ]X\[™Ê[
NÜÙ]™Yœ™\Ú
˜[YOO˜[YJÌJNßXØ]Ú
˜Z[\™J^ÜÙ]\œ›ÜŠ˜Z[\™K›Y\ÜØYÙJNßYš[˜[^ØXİ[Û‹˜İ\œ™[Y˜[ÙNß_NÂˆ™]\›ˆ]ˆÛ\ÜÓ˜[YOH˜Ø\™\Ï¶`vã6-8 #6aö)öã6+v`¶b6`¶ã6o¶,v,öa¶aÚÏÛ\ÜÓ˜[YOH›]]Y¶av*6)öa6.ˆ6-ö*6`ˆ6`v)öã6a6-6,vªv*ˆ
6,vã6)öa
v&È6)öã6aˆ6)ö-öa6)ö.v)ö*ˆ6*6aø #6*¶a¶aö)öã6ã6,v,öã6+È6*6)öa¶ªvã6b6)ö,vã6,ˆ6av+v,öb6*6a¶avã8 #6-6b6+ËÜ]ˆÛ\ÜÓ˜[YOH˜Ø\™\ˆİ[O^ŞØ˜XÚÙÜ›İ[™ˆ˜\ŠK\İ\™˜XÙKÙ˜Y˜ÊH‹›Ü™\”˜Y]\ÎŒMY[™ÎŒMX\™Ú[›İÛNŒM_Oİ[O^ŞÛX\™Ú[ˆŒLœŸ_O¶+6,ö*¶+6b6b6`vã6a6*¶,H6`vã6-8 #6aö)öã6o¶,v,öa¶aÚ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\›^Ü˜\‰İÜ˜\	Ë[YÛ’][\Îˆ™[™Ÿ_O[œ]Û\ÜÓ˜[YOHš[œ]ˆ\šXK[X™[H¶`vã6a6*¶,H6,ö)öaˆ\OH›[X™\ˆˆXÙZÛ\H¶aöavaöe6,ö)öa8 #6aö)Èˆ˜[YO^Ùš[\œËYX\ŸHÛÚ[™ÙO^Ù]™[O™š[\Š	ŞYX\‰Ë]™[\™Ù]˜[YJ_KÏÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆ\šXK[X™[H¶`vã6a6*¶,H6av)öaÈˆ˜[YO^Ùš[\œË›[ÛHÛÚ[™ÙO^Ù]™[O™š[\Š	Û[Û	Ë]™[\™Ù]˜[YJ_OÜ[Ûˆ˜[YOHˆ¶aöavaöe6av)öaø #6aö)ÏÛÜ[ÛĞ\œ˜^K™œ›ÛJÛ[™İŒLŸK
Ë[™^
OOÜ[ÛˆÙ^O^Ú[™^H˜[YO^Ú[™^
Ì_OÚ[™^
Ì_OÛÜ[ÛŠ_OÜÙ[Xİ[œ]Û\ÜÓ˜[YOHš[œ]ˆXÙZÛ\H¶a¶)öav#6ªv+È6ava6ã6#6-6av)ö,vaÈ6o¶,v,öa¶a6ã6ã6)È6,öav*ˆˆ˜[YO^Ùš[\œËœ_HÛÚ[™ÙO^Ù]™[O™š[\Š	ÜIË]™[\™Ù]˜[YJ_KÏÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆ\šXK[X™[H¶b6-¶.vã6*ˆ6*¶-ö*6ã6`ˆˆ˜[YO^Ùš[\œËœİ]\ßHÛÚ[™ÙO^Ù]™[O™š[\Š	Üİ]\ÉË]™[\™Ù]˜[YJ_OÜ[Ûˆ˜[YOHˆ¶aöavaöe6,v+öã6`x #6aö)ÏÛÜ[ÛÜ[Ûˆ˜[YOHœ[™[™È¶a¶ã6)ö,¶ava¶+È6*¶-ö*6ã6`ˆ6+ö,ö*¶ãÛÜ[ÛÜÙ[Xİ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^Ê
OOœÙ]™Yœ™\Ú
˜[YOO˜[YJÌJ_O¶*¶)ö,¶aø #6,ö)ö,¶ãØ]Û]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^Ê
OOœÙ]š[\œÊŞYX\ˆˆ‹[Ûˆˆ‹Nˆˆ‹İ]\Îˆˆ‹YÙNŒ_J_O¶o¶)öªx #6ªv,v+öaˆ6`vã6a6*¶,vaö)ÏØ]ÛÙ]Ù]Ù\œ›Ü‰‰›ÛOH˜[\Ù\œ›ÜŸOÜŸ^Ø\ŞOÏ›ÛOHœİ]\È¶+ö,H6+v)öa6+ö,vã6)ö`v*¸ )Üœ™\İ[	‰Ü™\İ[œİ[[X\K˜Ûİ[H6`vã6-0­È6+6av.H6+¶)öa6-NˆÜ^\›Û[X™\Š™\İ[œİ[[X\Kİ[Û™]
_H6,vã6)öa0­È6a¶)öava¶-ö*6`ˆÜ™\İ[œİ[[X\Kœ[™[™ßOÜ]ˆİ[O^ŞÛİ™\™›İÎ‰Ø]]Éß_OX›HÛ\ÜÓ˜[YOH›XY¶av)öaÏİ¶o¶,v,öa¶aİ¶-6av)ö,vaÈ6o¶,v,öa¶a6ãİ¶,öav*İ¶+¶)öa6-H
6,vã6)öa
Oİ¶.vava6ã6)ö*İİİXY›ÙOÜ™\İ[œ›İÜË›X\
›İÏOˆÙ^O^Ü›İËšYOÜ›İËœ\š[ÙÚ_KŞÔİš[™Ê›İËœ\š[ÙÚ›JKœYİ\
‹	Ì	Ê_OİÜ›İË™[\ŞYYWÛ˜[Y_OİÜ›İËœ\œÛÛ›™[ØÛÙ_	ø %	ßOİÜ›İËœ›ÛWİ]_OİÜ^\›Û[X™\Š›İË›™]
_Oİ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^Ê
OOœÚİÑ]Z[
›İËšY
_O¶+6,¶)¶ã6)ö*Ø]Ûˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^Ê
OOœ^\›Ûš[
›İËšY
_O¶¡¶)öoˆ6`vã6-6+v`¶b6`Ø]ÛÈ\›İË\Ù\—ÚY	‰]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^Ê
OOÜÙ]X\[™Ê›İÊNÜÙ]\Ù\œÊ×JNÜÙ]]Y\J	ÉÊNÜÙ]\Ù\’Y
	ÉÊNß_O¶*¶-ö*6ã6`ˆ6+ö,ö*¶ãØ]ÛŸOİİŠ_Oİ›ÙOİX›OÈ\™\İ[œ›İÜË›[™İ	‰¶`vã6-6ã6*6,v)öã6)öã6aˆ6`vã6a6*¶,H6ã6)ö`v*ˆ6a¶-6+ËÜŸOÙ]]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\ŒL‹X\™Ú[•ÜŒLŸ_O]ÛˆÛ\ÜÓ˜[YOH˜ˆˆ\ØX›Y^Ùš[\œËœYÙOL_HÛÛXÚÏ^Ê
OOœÙ]š[\œÊ™]š[İ\ÏOŠË‹‹œ™]š[İ\ËYÙNœ™]š[İ\ËœYÙKL_JJ_O¶`¶*6a6ãØ]ÛÜ[¶-v`v+vaöeÙš[\œËœYÙ_OÜÜ[]ÛˆÛ\ÜÓ˜[YOH˜ˆˆ\ØX›Y^Ùš[\œËœYÙJœ™\İ[œYÙWÜÚ^™OS[X™\Š™\İ[œİ[[X\K˜Ûİ[
_HÛÛXÚÏ^Ê
OOœÙ]š[\œÊ™]š[İ\ÏOŠË‹‹œ™]š[İ\ËYÙNœ™]š[İ\ËœYÙJÌ_JJ_O¶*6.v+öãØ]ÛÙ]ÏŸ^Ù]Z[	‰[Ù[]OH¶+6,¶)¶ã6)ö*ˆ6+v`¶b6`ˆ6)ö.va6)öavã6-6,vªv*ˆ8 %6,vã6)öaˆÛÛÜÙO^Ê
OOœÙ]]Z[
[
_OÙ]Z[œ›İË™[\ŞYYWÛ˜[Y_H8 %Ù]Z[œ›İËœ\š[ÙÚ_KŞÙ]Z[œ›İËœ\š[ÙÚ›_OÜÛ\ÜÓ˜[YOH›]]Y¶a¶,ö+¶aöeÙ]Z[œ›İËœ™]š\Ú[ÛŸH0­È6*6)ö,v«ö,6)ö,vãˆÙ]Z[œ›İË˜Ü™X]YØ]OÜÙ]Z[œ›İËØ\›š[™ÜË›X\

Ø\›š[™Ë[™^
OOÙ^O^Ú[™^OİØ\›š[™ßOÜŠ_O]ˆİ[O^ŞÛX^ZYÚ‰ÍŒš	Ëİ™\™›İÎ‰Ø]]Éß_OÙ]Z[™šY[Ë›X\

šY[[™^
OO]ˆÛ\ÜÓ˜[YOHœ›İÈˆÙ^O^ÙšY[Hİ[O^ŞÚ\İYPÛÛ[‰ÜÜXÙKX™]ÙY[‰Ë›Ü™\›İÛN‰Ì\ÛÛYÙYYIËY[™Î_OÙ]Z[›X™[ÖÚ[™^_OØÜ[Ú[™^ÏÙ]Z[œ›İË™]VÙšY[_	ø %	Î™]Z[œ›İË™]VÙšY[OOO[[Éø %	Îœ^\›Û[X™\Š]Z[œ›İË™]VÙšY[KŠ_OÜÜ[Ù]Š_OÙ]]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^Ê
OOœ^\›Ûš[
]Z[œ›İËšY
_O¶¡¶)öoˆ6`vã6-6+v`¶b6`ˆMOØ]ÛÓ[Ù[Ÿ^ÛX\[™É‰[Ù[]O^Éö*¶-ö*6ã6`ˆ6+ö,ö*¶ã	ÊÛX\[™Ë™[\ŞYYWÛ˜[Y_HÛÛÜÙO^Ê
OOœÙ]X\[™Ê[
_O¶ªv+È6ava6ã6`v)öã6aˆÛX\[™Ë›˜][Û˜[ØÛÙ_H0­È6-6av)ö,vaÈ6o¶,v,öa¶a6ãˆÛX\[™Ëœ\œÛÛ›™[ØÛÙ_OÜ[œ]Û\ÜÓ˜[YOHš[œ]ˆ˜[YO^Ü]Y\_HÛÚ[™ÙO^Ù]™[OœÙ]]Y\J]™[\™Ù]˜[YJ_HXÙZÛ\H¶+6,ö*¶+6b6ã6a¶)öaH6ã6)È6ªv+È6ava6ã6ªv)ö,v*6,H‹Ï]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^ÜÙX\˜Ú\Ù\œßO¶+6,ö*¶+6b6ã6ªv)ö,v*6,OØ]ÛÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆ˜[YO^İ\Ù\’YHÛÚ[™ÙO^Ù]™[OœÙ]\Ù\’Y
]™[\™Ù]˜[YJ_OÜ[Ûˆ˜[YOHˆ¶)öa¶*¶+¶)ö*6ªv)ö,v*6,OÛÜ[Ûİ\Ù\œË›X\
\Ù\OÜ[ÛˆÙ^O^İ\Ù\‹šYH˜[YO^İ\Ù\‹šYOİ\Ù\‹›˜[Y_\Ù\‹\Ù\›˜[Y_H8 %İ\Ù\‹›˜][Û˜[ØÛÙ_H8 %Şİ\Ù\‹šYOÛÜ[ÛŠ_OÜÙ[Xİ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆ\ØX›Y^È]\Ù\’YHÛÛXÚÏ^ÛX]ÚO¶*¶(öã6ã6+È6*¶-ö*6ã6`ˆ6+ö,ö*¶ãØ]ÛÓ[Ù[ŸOÙ]ÂŸB™[˜İ[ÛˆØ[\TÛ\ĞYZ[Š
^ÂˆÛÛœİİX‹Ù]X—O]\ÙTİ]J	Ø]XÚY[ÉÊNÂˆ™]\›ˆ]ˆÛ\ÜÓ˜[YOHœ[™[YZ[‹]ÛÜšÜÜXÙK\YÙH^\›ÛXYZ[ˆ]ˆ›ÛOHX›\İˆ\šXK[X™[H¶av+öã6,vã6*ˆ6`vã6-6+v`¶b6`¶ãˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\›^Ü˜\‰İÜ˜\	ËX\™Ú[›İÛNŒMŸ_OÖÖÉØ]XÚY[ÉË	ö`vã6-8 #6aö)öã6o¶ã6b6,ö*¶ã	×KÉİ\ØY	Ë	ö*6)ö,v«ö,6)ö,vã6`v)öã6a6+v`¶b6`ˆ6-6,vªv*‰×KÉÜ^\›Û	Ë	ö`vã6-8 #6aö)öã6+v`¶b6`¶ã6o¶,v,öa¶a	×WK›X\

ÚÙ^K]WJOO]Ûˆ›ÛOHXˆˆ\šXK\Ù[XİY^İXOOZÙ^_HÛ\ÜÓ˜[YO^ÉØˆ	ÊÊXOOZÙ^OÉÜ	Î‰ÉÊ_HÙ^O^ÚÙ^_HÛÛXÚÏ^Ê
OOœÙ]XŠÙ^J_Oİ]_OØ]ÛŠ_OÙ]]ˆ›ÛOHXœ[™[ˆÙ^O^İXŸOİXOOIİ\ØY	ÏÏÛÛ\[T^\›Û\ØYÏXOOIÜ^\›Û	ÏÏÛÛ\[T^\›Û\İÏØ[\TÛ\]XÚY[ĞYZ[‹ÏŸOÙ]Ù]ÂŸB™[˜İ[ÛˆØ[\TÛ\]XÚY[ĞYZ[Š
^ÂˆÛÛœİ[ÛÏVÉö`v,vb6,v+öã6a‰Ë	ö)ö,v+öã6*6aö-6*‰Ë	ö+¶,v+ö)ö+ÉË	ö*¶ã6,IË	öav,v+ö)ö+ÉË	ö-6aö,vã6b6,IË	öavaö,IË	ö(¶*6)öa‰Ë	ö(¶,6,IË	ö+öã	Ë	ö*6aöava‰Ë	ö)ö,ö`va¶+É×NÂˆÛÛœİÜKÙ]WO]\ÙTİ]J	ÉÊNÈÛÛœİİ\Ù\œËÙ]\Ù\œ×O]\ÙTİ]J×JNÈÛÛœİÜÙ[XİYÙ]Ù[XİYO]\ÙTİ]J[
NÂˆÛÛœİÜ›İÜËÙ]›İÜ×O]\ÙTİ]J×JNÈÛÛœİØ\ŞKÙ]\ŞWO]\ÙTİ]J˜[ÙJNÈÛÛœİÛØY[™ËÙ]ØY[™×O]\ÙTİ]J˜[ÙJNÂˆÛÛœİÛ\ÙËÙ]\Ù×O]\ÙTİ]J	ÉÊNÈÛÛœİÙš[KÙ]š[WO]\ÙTİ]J[
NÈÛÛœİÙ˜YËÙ]˜Y×O]\ÙTİ]J˜[ÙJNÂˆÛÛœİÛ›İÒK›İÒ›WO]Ù^RŠ
NÂˆÛÛœİÙ›Ü›KÙ]›Ü›WO]\ÙTİ]JÜ\š[ÙÚN››İÒK\š[ÙÚ›N››İÒ›K]N‰ÉßJNÂˆÛÛœİÙX\˜ÚX\Ş[˜Ê
OOÜÙ]ØY[™ÊYJNÜÙ]\ÙÊ	ÉÊNİ^ØÛÛœİX]ØZ]‹œØ[\TÛ\\Ù\œÊKš[J
JNÜÙ]\Ù\œÊ‹œ›İÜß×JNßXØ]Ú
J^ÜÙ]\ÙÊK›Y\ÜØYÙ_	ö+¶-ö)È6+ö,H6+6,ö*¶+6b	ÊNßYš[˜[^ÜÙ]ØY[™Ê˜[ÙJNß_NÂˆÛÛœİÙ[Xİ\Ù\X\Ş[˜ÊJOOÜÙ]Ù[XİY
JNÜÙ]›İÜÊ×JNÜÙ]\ÙÊ	ÉÊNİ^ØÛÛœİX]ØZ]‹œØ[\TÛ\Ñ›Ü•\Ù\ŠKšY
NÜÙ]›İÜÊ‹œ›İÜß×JNßXØ]Ú
J^ÜÙ]\ÙÊK›Y\ÜØYÙ_	ö+¶-ö)È6+ö,H6+ö,vã6)ö`v*ˆ6`vã6-8 #6aö)ÉÊNß_NÂˆ\ÙQY™™Xİ


OOÜÙX\˜Ú

NßK×JNÂˆÛÛœİÚÛÜÙQš[OJŠOOÚYŠYŠ\™]\›ØÛÛœİTİš[™Ê‹›˜[Y_	ÉÊKÓİÙ\Ø\ÙJ
NØÛÛœİÚÏVÉØ\XØ][Û‹Ü‰Ë	Ú[XYÙKÚœYÉË	Ú[XYÙKÜ™É×Kš[˜ÛY\Ê‹\J_×ŠŸœOÙß™ÊIË\İ
ŠNÚYŠ[ÚÊ^ÜÙ]\ÙÊ	ö`v`¶-È6`v)öã6aˆ6ã6)È6*¶-vb6ã6,H”ö#”QÈ6b‘È6`¶)ö*6a6)öa¶*¶+¶)ö*6)ö,ö*‹‰ÊNÜ™]\›ßZYŠ‹œÚ^™OŒL
ŒL
ŒL
^ÜÙ]\ÙÊ	ö+v+6aH6`v)öã6a6a¶*6)öã6+È6*6ã6-6*¶,H6)ö,ˆ6ìvì6av«ö)ö*6)öã6*ˆ6*6)ö-6+Ë‰ÊNÜ™]\›ß\Ù]š[JŠNÜÙ]\ÙÊ	ÉÊNßNÂˆÛÛœİ\ØYX\Ş[˜Ê
OOÚYŠ\Ù[XİY
\™]\›ˆÙ]\ÙÊ	ö)ö*6*¶+ö)È6ã6ªH6ªv)ö,v*6,H6,v)È6)öa¶*¶+¶)ö*6ªva¶ã6+Ë‰ÊNÚYŠYš[J\™]\›ˆÙ]\ÙÊ	ö`v)öã6aˆ6ã6)È6*¶-vb6ã6,H6`vã6-6,v)È6)öa¶*¶+¶)ö*6ªva¶ã6+Ë‰ÊNÜÙ]\ŞJYJNÜÙ]\ÙÊ	ÉÊNİ^Ø]ØZ]‹œØ[\TÛ\\ØY
Ù[XİYšY›Ü›Kš[JNÜÙ]\ÙÊ	ø§$È6`vã6-6+v`¶b6`¶ã6*6)È6avb6`v`¶ã6*ˆ6*6)ö,v«ö,6)ö,vã6b6*6,v)öã6ªv)ö,v*6,H6`¶)ö*6a6+ö,vã6)ö`v*ˆ6-6+Ë‰ÊNÜÙ]š[J[
NÜÙ]›Ü›JOŠË‹‹]N‰ÉßJJNØÛÛœİX]ØZ]‹œØ[\TÛ\Ñ›Ü•\Ù\ŠÙ[XİYšY
NÜÙ]›İÜÊ‹œ›İÜß×JNßXØ]Ú
J^ÜÙ]\ÙÊK›Y\ÜØYÙ_	ö*6)ö,v«ö,6)ö,vã6a¶)öavb6`v`ˆ6*6b6+ÉÊNßYš[˜[^ÜÙ]\ŞJ˜[ÙJNß_NÂˆÛÛœİ[X\Ş[˜ÊY
OOÚYŠXÛÛ™š\›J	ö)öã6aˆ6`vã6-6+v`¶b6`¶ã6+v,6`H6-6b6+ö'ÉÊJ\™]\›İ^Ø]ØZ]‹œØ[\TÛ\[]JY
NÜÙ]›İÜÊO™š[\ŠOœ‹šYOOZY
JNÜÙ]\ÙÊ	ø§$È6`vã6-6+v,6`H6-6+Ë‰ÊNßXØ]Ú
J^ÜÙ]\ÙÊK›Y\ÜØYÙ_	ö+v,6`H6a¶)öavb6`v`ˆ6*6b6+ÉÊNß_NÂˆ™]\›ˆ]ˆÛ\ÜÓ˜[YOHœ[™[Ø[\KXYZ[ˆYZ[‹]ÛÜšÜÜXÙK\YÙHYZ[‹Y›Ü›K\YÙH‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈYÙK]ÛÛ˜\ˆˆİ[O^ŞÚ\İYPÛÛ[‰ÜÜXÙKX™]ÙY[‰Ë[YÛ’][\Î‰ØÙ[\‰ËØ\ŒL‹›^Ü˜\‰İÜ˜\	ß_O‚ˆ]Ï¶av+öã6,vã6*ˆ6b6*6)ö,v«ö,6)ö,vã6`vã6-6+v`¶b6`¶ãÚÏÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒLËX\™Ú[•Ü__O¶`vã6-6+v`¶b6`¶ã6,v)È6*6aø #6-vb6,v*ˆˆ6ã6)È6*¶-vb6ã6,H”ËÔ‘È6*6,v)öã6aö,H6ªv)ö,v*6,v#6*6,H6)ö,ö)ö,È6,ö)öa6b6av)öaÈ6-6av,öã6*ö*6*ˆ6b6,öb6)ö*6`ˆ6`¶*6a6ã6,v)È6av+öã6,vã6*ˆ6ªva¶ã6+ËÜÙ]‚ˆÜ[ˆÛ\ÜÓ˜[YOH˜˜YÙHˆİ[O^ŞØÛÛÜ‰İ˜\ŠKXœ˜[™
IË›Ü™\ÛÛÜ‰İ˜\ŠKXœ˜[™
Iß_O”ˆÈ”ÈÈ‘È0­È6+v+ö)öªv*ö,H6ìvì6av«ö)ö*6)öã6*ÜÜ[‚ˆÙ]‚ˆÛ\ÙÉ‰]ˆİ[O^ŞÛX\™Ú[•ÜŒL‹Y[™Î‰ÌLLœ	Ë›Ü™\”˜Y]\ÎŒL˜XÚÙÜ›İ[™›\ÙËœİ\ÕÚ]
	ø§$ÉÊOÉÈÙXYŒIÎ‰ÈÙ™™ŒYŒ‰ËÛÛÜ›\ÙËœİ\ÕÚ]
	ø§$ÉÊOÉİ˜\ŠK[ÚÊIÎ‰İ˜\ŠKY[™Ù\ŠIË›ÛÙZYÚÌ_OÛ\ÙßOÙ]ŸBˆ]ˆÛ\ÜÓ˜[YOH™ÜšYˆˆİ[O^ŞÛX\™Ú[•ÜŒM‹[YÛ’][\Î‰Üİ\	ß_O‚ˆ]ˆÛ\ÜÓ˜[YOH˜Ø\™\‚ˆ¶ìKˆ6)öa¶*¶+¶)ö*6ªv)ö,v*6,OÚ‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\_O[œ]Û\ÜÓ˜[YOHš[œ]ˆ˜[YO^Ü_HÛÚ[™ÙO^ÙOOœÙ]JK\™Ù]˜[YJ_HÛ’Ù^QİÛ^ÙOO™KšÙ^OOOIÑ[\‰É‰œÙX\˜Ú

_HXÙZÛ\H¶a¶)öav#6a¶)öaH6ªv)ö,v*6,vã6#6avb6*6)öã6a6ã6)È6ªv+È6ava6ã‹Ï]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^ÜÙX\˜ÚH\ØX›Y^ÛØY[™ßOÛØY[™ÏÉö+ö,H6+v)öa6+6,ö*¶+6b	Î‰ö+6,ö*¶+6b	ßOØ]ÛÙ]‚ˆ]ˆİ[O^ŞÛX\™Ú[•ÜŒLX^ZYÚÌİ™\™›İÎ‰Ø]]Éß_Oİ\Ù\œË›[™İİ\Ù\œË›X\
OO]ÛˆÙ^O^İKšYH\OH˜]ÛˆˆÛÛXÚÏ^Ê
OOœÙ[Xİ\Ù\ŠJ_Hİ[O^ŞİÚY‰ÌL	IË^[YÛ‰ÜšYÚ	Ë\Ü^N‰Ù›^	Ë\İYPÛÛ[‰ÜÜXÙKX™]ÙY[‰Ë[YÛ’][\Î‰ØÙ[\‰ËØ\ŒLY[™ÎŒL‹X\™Ú[›İÛNË›Ü™\”˜Y]\ÎŒL‹›Ü™\œÙ[XİYËšYOO]KšYÉÌœÛÛY˜\ŠKXœ˜[™
IÎ‰Ì\ÛÛY˜\ŠK[[™JIË˜XÚÙÜ›İ[™œÙ[XİYËšYOO]KšYÉÈÙY	Î‰ÈÙ™™‰Ëİ\œÛÜ‰ÜÚ[\‰Ë›Û˜[Z[N‰Ú[š\š]	ß_OÜ[İK›˜[Y_K\Ù\›˜[Y_	ö*6+öb6aˆ6a¶)öaIßOØÛX[Û\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ\Ü^N‰Ø›ØÚÉËX\™Ú[•ÜŒß_OİK\Ù\›˜[Y_	ÉßHİK›[Øš[OÉÈ0­È	ÊİK›[Øš[N‰ÉßHİK›˜][Û˜[ØÛÙOÉÈ0­È	ÊİK›˜][Û˜[ØÛÙN‰ÉßOÜÛX[ÜÜ[Ü[ˆİ[O^ŞØÛÛÜ‰İ˜\ŠKXœ˜[™
IË›ÛÙZYÚ_O¶)öa¶*¶+¶)ö*ÜÜ[Ø]ÛŠNÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÜY[™ÎŒN^[YÛ‰ØÙ[\‰ß_O¶ªv)ö,v*6,vã6ã6)ö`v*ˆ6a¶-6+ËÜŸOÙ]‚ˆÙ]‚ˆ]‚ˆ]ˆÛ\ÜÓ˜[YOH˜Ø\™\‚ˆ¶ì‹ˆ6av-6+¶-v)ö*ˆ6b6`v)öã6a6`vã6-Ú‚ˆÈ\Ù[XİYÏÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÜY[™ÎŒŒ‹^[YÛ‰ØÙ[\‰ß_O¶*6,v)öã6-6,vb6.v#6ã6ªH6ªv)ö,v*6,H6,v)È6)ö,ˆ6,ö*¶b6aˆ6av`¶)ö*6a6)öa¶*¶+¶)ö*6ªva¶ã6+ËÜ‚ˆ]ˆİ[O^ŞÜY[™ÎŒLK›Ü™\”˜Y]\ÎŒL‹˜XÚÙÜ›İ[™‰ÈÙ™Y˜ÉËX\™Ú[›İÛNŒLŸ_OÜÙ[XİY›˜[Y_Ù[XİY\Ù\›˜[Y_OØ]ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒL‹X\™Ú[•ÜŒß_OÜÙ[XİY›[Øš[_	ö*6+öb6aˆ6-6av)ö,vaÉßH0­ÈÜÙ[XİY›˜][Û˜[ØÛÙ_	ö*6+öb6aˆ6ªv+È6ava6ã	ßOÙ]Ù]‚ˆ]ˆİ[O^ŞÙ\Ü^N‰ÙÜšY	ËÜšY[\]PÛÛ[[œÎ‰ÌYœˆYœ‰ËØ\ŒL‹X\™Ú[›İÛNŒL_O‚ˆX™[Ü[ˆÛ\ÜÓ˜[YOH›X™[¶,ö)öa6-6av,öãÜÜ[[œ]Û\ÜÓ˜[YOHš[œ]ˆİ[O^ŞİÚY‰ÌL	Iß_H\OH›[X™\ˆˆZ[HŒLÌˆX^HŒMLˆ˜[YO^Ù›Ü›Kœ\š[ÙÚ_HÛÚ[™ÙO^ÙOOœÙ]›Ü›JË‹‹™›Ü›K\š[ÙÚN™K\™Ù]˜[Y_J_KÏÛX™[‚ˆX™[Ü[ˆÛ\ÜÓ˜[YOH›X™[¶av)öaÏÜÜ[Ù[XİÛ\ÜÓ˜[YOHš[œ]ˆİ[O^ŞİÚY‰ÌL	Iß_H˜[YO^Ù›Ü›Kœ\š[ÙÚ›_HÛÚ[™ÙO^ÙOOœÙ]›Ü›JË‹‹™›Ü›K\š[ÙÚ›N™K\™Ù]˜[Y_J_OÛ[ÛË›X\

KJOOÜ[ÛˆÙ^O^Û_H˜[YO^ÚJÌ_OÛ_OÛÜ[ÛŠ_OÜÙ[XİÛX™[‚ˆÙ]‚ˆX™[İ[O^ŞÙ\Ü^N‰Ø›ØÚÉËX\™Ú[›İÛNŒL_OÜ[ˆÛ\ÜÓ˜[YOH›X™[¶.va¶b6)öaˆ6`vã6-ÜÜ[[œ]Û\ÜÓ˜[YOHš[œ]ˆİ[O^ŞİÚY‰ÌL	Iß_H˜[YO^Ù›Ü›K]_HÛÚ[™ÙO^ÙOOœÙ]›Ü›JË‹‹™›Ü›K]N™K\™Ù]˜[Y_J_HXÙZÛ\^Éö`vã6-6+v`¶b6`¶ã	ÊÛ[ÛÖÊ
Ù›Ü›Kœ\š[ÙÚ›_JKLWJÉÈ	ÊÙ›Ü›Kœ\š[ÙÚ_KÏÛX™[‚ˆ]ˆÛ‘˜YÓİ™\^ÙOOÙKœ™]™[Y˜][

NÜÙ]˜YÊYJ__HÛ‘˜YÓX]™O^Ê
OOœÙ]˜YÊ˜[ÙJ_HÛ‘›Ü^ÙOOÙKœ™]™[Y˜][

NÜÙ]˜YÊ˜[ÙJNØÚÛÜÙQš[JK™]U˜[œÙ™\‹™š[\ÏË–ÌJ__Hİ[O^ŞØ›Ü™\‰Ìœ\ÚY	ÊÊ˜YÏÉİ˜\ŠKXœ˜[™
IÎ‰İ˜\ŠK[[™JIÊK›Ü™\”˜Y]\ÎŒM‹Y[™ÎŒŒ‹^[YÛ‰ØÙ[\‰Ë˜XÚÙÜ›İ[™™˜YÏÉÈÙY	Î‰ÈÙ˜Y˜™™	ËX\™Ú[•ÜŒL_O‚ˆ]ˆİ[O^ŞÙ›ÛÚ^™NŒÍ_O¼'äáÙ]Ùš[OÙš[K›˜[YN‰ö`v)öã6aˆ6,v)È6)öã6a¶+6)È6,vaö)È6ªva¶ã6+ÉßOØ]ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒL‹X\™Ú[‰Í\L	ß_OÙš[OÙ˜JX]˜ÙZ[
š[KœÚ^™KÌL
JJÉÈ6ªvã6a6b6*6)öã6*‰Î‰öã6)È6)ö,ˆ6+öªvavaÈ6,¶ã6,H6)öa¶*¶+¶)ö*6ªva¶ã6+ÉßOÙ]‚ˆX™[Û\ÜÓ˜[YOH˜ˆÈˆİ[O^ŞÙ\Ü^N‰Ú[›[™KX›ØÚÉËİ\œÛÜ‰ÜÚ[\‰ß_O¶)öa¶*¶+¶)ö*6`v)öã6a[œ]\OH™š[HˆXØÙ\H˜\XØ][Û‹Ü‹[XYÙKÚœYË[XYÙKÜ™Ëœ‹šœËšœYËœ™Èˆİ[O^ŞÙ\Ü^N‰Û›Û™Iß_HÛÚ[™ÙO^ÙOO˜ÚÛÜÙQš[JK\™Ù]™š[\ÏË–ÌJ_KÏÛX™[‚ˆÙ]‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆİ[O^ŞİÚY‰ÌL	IËX\™Ú[•ÜŒL‹Y[™ÎŒLß_HÛÛXÚÏ^İ\ØYH\ØX›Y^Ø\Ş_OØ\ŞOÉö+ö,H6+v)öa6*6)ö,v«ö,6)ö,vã‹‹‰Î‰ö*6)ö,v«ö,6)ö,vã6b6*ö*6*ˆ6`vã6-6+v`¶b6`¶ã	ßOØ]Û‚ˆÏŸBˆÙ]‚ˆÜÙ[XİY	‰]ˆÛ\ÜÓ˜[YOH˜Ø\™\ˆİ[O^ŞÛX\™Ú[•ÜŒM_O¶`vã6-8 #6aö)öã6*ö*6*¸ #6-6+öaÏÚÜ›İÜË›[™İÜ›İÜË›X\
O]ˆÙ^O^Ü‹šYHÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÚ\İYPÛÛ[‰ÜÜXÙKX™]ÙY[‰ËY[™Î‰ÌL\	Ë›Ü™\›İÛN‰Ì\ÛÛY˜\ŠK[[™JIß_OÜ[Ü‹]_	ö`vã6-6+v`¶b6`¶ã	ßOØÛX[Û\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ\Ü^N‰Ø›ØÚÉß_OÜ‹œ\š[ÙÛX™[H0­ÈÊ‹›Z[YWİ\_	ÉÊKœİ\ÕÚ]
	Ú[XYÙKÉÊOÉö*¶-vb6ã6,H6`vã6-	Î‰Ô‰ßH0­ÈÜ‹™š[WÛ˜[Y_	ÜØ[\K\Û\	ßH0­ÈÙšŠ‹˜Ü™X]YØ]
_OÜÛX[ÜÜ[]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^Ê
OO™[
‹šY
_O¶+v,6`OØ]ÛÙ]ŠNÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÜY[™ÎŒM‹^[YÛ‰ØÙ[\‰ß_O¶*6,v)öã6)öã6aˆ6ªv)ö,v*6,H6`vã6-6ã6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‹ÜŸOÙ]ŸBˆÙ]‚ˆÙ]‚ˆÙ]ÂŸB‚™[˜İ[ÛˆŞ\İ[RX[\Ú›Ø\™

^ÂˆÛÛœİÙÙ]O]\ÙTİ]J[
NÈÛÛœİØ\ŞKÙ]\ŞWO]\ÙTİ]J˜[ÙJNÈÛÛœİÛ\ÙËÙ]\Ù×O]\ÙTİ]J	ÉÊNÈÛÛœİØ]]ËÙ]]]×O]\ÙTİ]J˜[ÙJNÂˆÛÛœİÙ]šXÙ\ËÙ]]šXÙ\×O]\ÙTİ]J×JNÈÛÛœİÙ]šXÙTİ]ËÙ]]šXÙTİ]×O]\ÙTİ]JßJNÈÛÛœİÙKÙ]WO]\ÙTİ]J	ÉÊNÂˆÛÛœİØÛÛ\Û™[İ]\ËÙ]ÛÛ\Û™[İ]\×O]\ÙTİ]J	Ø[	ÊNÈÛÛœİÙ]šXÙQ\œ›Ü‹Ù]]šXÙQ\œ›Ü—O]\ÙTİ]J	ÉÊNÈÛÛœİÙ]šXÙ\ÓØY[™ËÙ]]šXÙ\ÓØY[™×O]\ÙTİ]J˜[ÙJNÂˆÛÛœİ\ŞT™Y]\ÙT™YŠ˜[ÙJNÈÛÛœİ]šXÙT™\]Y\İ™Y]\ÙT™YŠ
NÂˆÛÛœİØY]šXÙ\ÏX\Ş[˜ÊOYJOOØÛÛœİ™\]Y\İJÊÙ]šXÙT™\]Y\İ™Y‹˜İ\œ™[ÜÙ]]šXÙ\ÓØY[™ÊYJNÜÙ]]šXÙQ\œ›ÜŠ	ÉÊNİ^ØÛÛœİX]ØZ]‹™]šXÙRX[
JNÚYŠ™\]Y\İOOY]šXÙT™\]Y\İ™Y‹˜İ\œ™[
^ÜÙ]]šXÙ\Êš][\ß×JNÜÙ]]šXÙTİ]Êœİ]ßßJNß_XØ]Ú
J^ÚYŠ™\]Y\İOOY]šXÙT™\]Y\İ™Y‹˜İ\œ™[
\Ù]]šXÙQ\œ›ÜŠK›Y\ÜØYÙ_	ö+ö,vã6)ö`v*ˆ6b6-¶.vã6*ˆ6+ö,ö*¶«ö)öaø #6aö)È6a¶)öavb6`v`ˆ6*6b6+ÉÊNßYš[˜[^ÚYŠ™\]Y\İOOY]šXÙT™\]Y\İ™Y‹˜İ\œ™[
\Ù]]šXÙ\ÓØY[™Ê˜[ÙJNßHNÂˆÛÛœİØYX\Ş[˜Ê[ŠOOÚYŠ\ŞT™Y‹˜İ\œ™[
\™]\›Ø\ŞT™Y‹˜İ\œ™[]YNÜÙ]\ŞJYJNÜÙ]\ÙÊ	ÉÊNİ^ØÛÛœİ\[Ø]ØZ]‹œŞ\İ[RX[[ÚXÚÜÊ
N˜]ØZ]‹œŞ\İ[RX[\Ú›Ø\™

NÜÙ]
ŠNØ]ØZ]ØY]šXÙ\Ê
NÚYŠ[ŠJÙ]\ÙÊ	ø§$È6¡¶ªH6,öa6)öav*ˆ6)ö+6,v)È6b6*ö*6*ˆ6-6+ÉÊKÚ[™İË’Ú]X\•Ø\İËœİXØÙ\ÜÊ	ø§$È6¡¶ªH6,öa6)öav*ˆ6)ö+6,v)È6b6*ö*6*ˆ6-6+ÉÊJNßXØ]Ú
J^ÜÙ]\ÙÊK›Y\ÜØYÙ_	ö+¶-ö)È6+ö,H6+ö,vã6)ö`v*ˆ6,öa6)öav*ˆ6,ö)öav)öa¶aÉÊNßYš[˜[^Ø\ŞT™Y‹˜İ\œ™[Y˜[ÙNÜÙ]\ŞJ˜[ÙJNßHNÂˆ\ÙQY™™Xİ


OOÈØY
˜[ÙJNÈK×JNÂˆ\ÙQY™™Xİ


OOÈYŠX]]Ê\™]\›È™]\›ˆİ\š\ÚX›TÛ[™Ê

OO›ØY
˜[ÙJKÌ
NÈKØ]]×JNÂˆÛÛœİ˜YÙOJİ
OOÈÛÛœİÏ\İOOIÛÚÉÏÉİ˜\ŠK[ÚÊIÎŠİOOIİØ\›š[™ÉÏÉÈÙNŒ	Î‰İ˜\ŠKY[™Ù\ŠIÊNÈÛÛœİ\İOOIÛÚÉÏÉö,ö)öa6aIÎŠİOOIİØ\›š[™ÉÏÉöaö-6+ö)ö,IÎ‰ö+¶-ö)ÉÊNÈ™]\›ˆÜ[ˆÛ\ÜÓ˜[YOH˜˜YÙHˆİ[O^ŞØÛÛÜ˜Ë›Ü™\ÛÛÜ˜ß_OİOÜÜ[ÈNÂˆÛÛœİY]OJŠOOÈ^Ü™]\›ˆ”ÓÓ‹œİš[™ÚYJŸßK[ŠNßXØ]Ú
J^Ü™]\›ˆ	ÉÎßHNÂˆÛÛœİİ]Ø\™ÏYÖÖÉöb6-¶.vã6*ˆ6ªva6ã	Ëœİ]\ÏOOIÛÚÉÏÉö,ö)öa6aIÎŠœİ]\ÏOOIİØ\›š[™ÉÏÉöaö-6+ö)ö,IÎ‰ö+¶-ö)ÉÊWKÉöa¶,ö+¶aÈ6,ö)öã6*‰ËœÚ]Wİ™\œÚ[Û—KÉöa¶,ö+¶aÈ6)öo‰Ë˜\İ™\œÚ[Û—KÉöªv)ö,v*6,v)öaˆ6`v.v)öa	Ëœİ]ÏË\Ù\œ×ØXİ]™WKÉö,v)öa¶a¶+ö«ö)öa‰Ëœİ]ÏË™š]™\œ×İİ[KÉö+¶-öb6-ÉËœİ]ÏË›[™\×İİ[KÉö+6a6,ö)ö*ˆ6*6)ö,‰Ëœİ]ÏË›Ü[—ÜİY™—ÜÙ\ÜÚ[Ûœ×KÉö+¶-ö)öã6)öoˆ6ì¶í6,ö)ö.v*‰Ëœİ]ÏË›[Øš[WÙ\œ›Üœ×ÌKÉö,v+È6+v-¶b6,H6ì¶í6,ö)ö.v*‰Ëœİ]ÏË˜][™[˜ÙWÜ™Z™Xİ×ÌKÉö-v`H6(¶`va6)öã6aˆ6a¶)öavb6`v`‰Ëœİ]ÏË›Ù™›[™WÙ˜Z[YKÉÑXY[]\‰Ëœİ]ÏË™[]™\WÙXYÛ]\œ×KÉöa¶avb6a¶aÈ6o¶a6)öªH6+ö,H6)öa¶*¶.6)ö,IËœİ]ÏËœ]WÜ[™[™×WN–×NÂˆÛÛœİÛÛ\Û™[ÏJË˜ÛÛ\Û™[ß×JK™š[\ŠÏO˜ÛÛ\Û™[İ]\ÏOOIØ[	ß
ÛÛ\Û™[İ]\ÏOOIÜ›Ø›[IÏØËœİ]\ÈOOIÛÚÉÎ˜Ëœİ]\ÏOOXÛÛ\Û™[İ]\ÊJNÂˆÛÛœİ›Ø›[PÛİ[JË˜ÛÛ\Û™[ß×JK™š[\ŠÏO˜Ëœİ]\ÈOOIÛÚÉÊK›[™İÂˆ™]\›Š]ˆÛ\ÜÓ˜[YOHœ[™[YZ[‹]ÛÜšÜÜXÙK\YÙHŞ\İ[KZX[\YÙH‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÚ\İYPÛÛ[‰ÜÜXÙKX™]ÙY[‰Ë[YÛ’][\Î‰ØÙ[\‰ËØ\ŒL›^Ü˜\‰İÜ˜\	ß_O‚ˆ]Ï¶+ö)ö-6*6b6,v+È6,öa6)öav*ˆ6,ö)öav)öa¶aÏÚÏÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒLËX\™Ú[•Ü_O¶o¶)öã6-6+öã6*¶)ö*6ã6,ö#6`v-¶)öã6,6+¶ã6,vaø #6,ö)ö,¶ã6#6-v`H6o¶ã6)öax #6aö)ö#6(¶`va6)öã6a¶#6+¶-ö)öaö)öã6avb6*6)öã6a6#ĞÔˆ6o¶a6)öªv#6,v*6)ö*¸ #6aö)È6b6ªv,vb6a¸ #6+6)ö*8 #6aö)ËÜÙ]‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\›^Ü˜\‰İÜ˜\	ß_O]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ê
OO›ØY
˜[ÙJ_H\ØX›Y^Ø\Ş_OØ\ŞOÉö+ö,H6+v)öa6+ö,vã6)ö`v*¸ )‰Î‰ö*6,vb6,¶,v,ö)öa¶ã	ßOØ]Û]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^Ê
OO›ØY
YJ_H\ØX›Y^Ø\Ş_OØ\ŞOÉöa6-ö`v)öbÈ6-v*6,H6ªva¶ã6+ø )‰Î‰ö)ö+6,v)öã6¡¶ªH6b6*ö*6*‰ßOØ]Û]ÛˆÛ\ÜÓ˜[YO^Ø]]ÏÉØˆ	Î‰ØˆÉßH\šXK\™\ÜÙY^Ø]]ßHÛÛXÚÏ^Ê
OOœÙ]]]ÊOOˆXJ_OØ]]ÏÉö*6,vb6,¶,v,ö)öa¶ã6+¶b6+öªv)ö,Nˆ6,vb6-6a‰Î‰ö*6,vb6,¶,v,ö)öa¶ã6+¶b6+öªv)ö,Nˆ6+¶)öavb6-	ßOØ]ÛÙ]‚ˆÙ]‚ˆÛ\ÙÉ‰›ÛO^Û\ÙËœİ\ÕÚ]
	ø§$ÉÊOÉÜİ]\ÉÎ‰Ø[\	ßHİ[O^ŞÙ›ÛÙZYÚÌÛÛÜ›\ÙËœİ\ÕÚ]
	ø§$ÉÊOÉİ˜\ŠK[ÚÊIÎ‰İ˜\ŠKY[™Ù\ŠIËX\™Ú[•ÜŒL_OÛ\ÙßOÜŸBˆÈYÏ]ˆÛ\ÜÓ˜[YOHÛÜšÜÜXÙKY[\K\İ]Hˆ›ÛOHœİ]\ÈØ\ŞOÉö+ö,H6+v)öa6+ö,vã6)ö`v*ˆ6b6-¶.vã6*ˆ6,ö)öav)öa¶aø )‰Î‰ö+ö)ö+öaø #6)öã6+ö,vã6)ö`v*ˆ6a¶-6+öaÈ6)ö,ö*‹ˆ6*6,v)öã6+ö,vã6)ö`v*ˆ6+öb6*6)ö,vaö#6+öªvavaöe6*6,vb6,¶,v,ö)öa¶ã6,v)È6*6,¶a¶ã6+Ë‰ßOÙ]‚ˆ]ˆÛ\ÜÓ˜[YOH™ÜšYˆİ[O^ŞÛX\™Ú[•ÜŒLŸ_OÜİ]Ø\™Ë›X\

ÚË—JOO]ˆÛ\ÜÓ˜[YOHšÜHˆÙ^O^ÚßOÜ[ÚßOÜÜ[İ\[ÙˆOOIÛ[X™\‰ÏÙ˜JŠNŠŸ	ø %	Ê_OØÙ]Š_OÙ]‚ˆ]ˆİ[O^ŞÛX\™Ú[‰ÌMœ	ß_O¶b6-¶.vã6*ˆ6ªva6ãØˆØ˜YÙJœİ]\Ê_HÜ[ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒL‹X\™Ú[”šYÚ_O¶(¶+¶,vã6aˆ6+ö,vã6)ö`v*ˆÙšŠ[YJ_OÜÜ[Ù]‚ˆ]ˆÛ\ÜÓ˜[YOHœŞ\İ[KZX[\ÙXİ[Û‹ZXY[™È]¶,öa6)öav*ˆ6)ö+6,¶)öã6,ö)öav)öa¶aÏÚÛ\ÜÓ˜[YOH›]]YÙ˜J˜ÛÛ\Û™[ÏË›[™İ
_H6*6+¶-6*6,v,v,öã8 #6-6+öaÈ0­ÈÙ˜J›Ø›[PÛİ[
_H6avb6,v+È6a¶ã6)ö,¶ava¶+È6o¶ã6«öã6,vãÜÙ]X™[¶a¶av)öã6-6b6-¶.vã6*ˆÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆ˜[YO^ØÛÛ\Û™[İ]\ßHÛÚ[™ÙO^ÙOOœÙ]ÛÛ\Û™[İ]\ÊK\™Ù]˜[YJ_OÜ[Ûˆ˜[YOH˜[¶aöavaöe6*6+¶-8 #6aö)ÏÛÜ[ÛÜ[Ûˆ˜[YOHœ›Ø›[H¶`v`¶-È6aö-6+ö)ö,vaö)È6b6+¶-ö)öaö)ÏÛÜ[ÛÜ[Ûˆ˜[YOHØ\›š[™È¶`v`¶-È6aö-6+ö)ö,vaö)ÏÛÜ[ÛÜ[Ûˆ˜[YOH™\œ›Üˆ¶`v`¶-È6+¶-ö)öaö)ÏÛÜ[ÛÜ[Ûˆ˜[YOH›ÚÈ¶`v`¶-È6,ö)öa6ax #6aö)ÏÛÜ[ÛÜÙ[XİÛX™[Ù]‚ˆ]ˆÛ\ÜÓ˜[YOHœŞ\İ[KZX[]X›K]Ü˜\X›Hİ[O^ŞÛZ[•ÚYÍŒ›ÛÚ^™NŒLŸ_OXY¶*6+¶-İ¶b6-¶.vã6*İ¶o¶ã6)öaOİ¶+6,¶)¶ã6)ö*İİİXY›ÙOØÛÛ\Û™[Ë›X\
ÏOˆÙ^O^ØËšÙ^_O‚ˆØË]_OØ]ˆÛ\ÜÓ˜[YOH›]]Yˆ\H›ˆˆİ[O^ŞÙ›ÛÚ^™NŒL_OØËšÙ^_OÙ]İØ˜YÙJËœİ]\Ê_OİØË›Y\ÜØYÙ_Oİ]Z[Ïİ[[X\Hİ[O^ŞØİ\œÛÜ‰ÜÚ[\‰ËÛÛÜ‰İ˜\ŠKXœ˜[™
Iß_O¶a¶av)öã6-Üİ[[X\O™H\H›ˆˆİ[O^ŞİÚ]TÜXÙN‰Ü™K]Ü˜\	Ë^[YÛ‰ÛY	ËX^ÚYLŒX^ZYÚŒŒŒİ™\™›İÎ‰Ø]]Éß_OÛY]JË›Y]J_OÜ™OÙ]Z[Ïİ‚ˆİŠ_^ÈXÛÛ\Û™[Ë›[™İ	‰ÛÛÜ[HˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^Şİ^[YÛ‰ØÙ[\‰ËY[™ÎŒŒŸ_O¶avb6,v+öã6*6)È6b6-¶.vã6*ˆ6)öa¶*¶+¶)ö*8 #6-6+öaÈ6b6+6b6+È6a¶+ö)ö,v+ËİİŸOİ›ÙOİX›OÙ]‚ˆ]ˆÛ\ÜÓ˜[YOH™ÜšYˆˆİ[O^ŞÛX\™Ú[•ÜŒM_O‚ˆ]ˆÛ\ÜÓ˜[YOH˜Ø\™\¶+¶-ö)öaö)È6b6aö-6+ö)ö,vaö)öã6)ö+¶ã6,H6,ö)öav)öa¶aÏÚÊœ™XÙ[Ù\œ›Üœß×JK›[™İÈ]ˆİ[O^ŞÛX^ZYÚŒŒİ™\™›İÎ‰Ø]]Éß_OÙœ™XÙ[Ù\œ›ÜœË›X\
O]ˆÙ^O^Ü‹šYHİ[O^ŞØ›Ü™\›İÛN‰Ì\ÛÛY˜\ŠK[[™JIËY[™Î‰ÍÜ	ß_Oˆİ[O^ŞØÛÛÜœ‹›]™[OOIÙ\œ›Ü‰ÏÉİ˜\ŠKY[™Ù\ŠIÎ‰ÈÙNŒ	ß_OÜ‹›]™[OØˆ0­ÈÜ‹œÛİ\˜Ù_O]ˆİ[O^ŞÙ›ÛÚ^™NŒLŸ_OÜ‹›Y\ÜØYÙ_OÙ]]ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒL_OÙšŠ‹˜Ü™X]YØ]
_OÙ]Ù]Š_OÙ]Û\ÜÓ˜[YOH›]]Y¶avb6,v+öã6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‹ÜŸOÙ]‚ˆ]ˆÛ\ÜÓ˜[YOH˜Ø\™\¶+¶-ö)öaö)öã6)ö+¶ã6,H6)öoˆ6avb6*6)öã6aÚÊœ™XÙ[Û[Øš[WÙ\œ›Üœß×JK›[™İÈ]ˆİ[O^ŞÛX^ZYÚŒŒİ™\™›İÎ‰Ø]]Éß_OÙœ™XÙ[Û[Øš[WÙ\œ›ÜœË›X\
O]ˆÙ^O^Ü‹šYHİ[O^ŞØ›Ü™\›İÛN‰Ì\ÛÛY˜\ŠK[[™JIËY[™Î‰ÍÜ	ß_OÜ‹œØÜ™Y[Ÿ	Ø\	ßOØ]ˆİ[O^ŞÙ›ÛÚ^™NŒLŸ_OÜ‹›Y\ÜØYÙ_OÙ]]ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒL_OÙšŠ‹˜Ü™X]YØ]
_H0­È6a¶,ö+¶aÈÜ‹˜\İ™\œÚ[ÛŸ	ø %	ßOÙ]Ù]Š_OÙ]Û\ÜÓ˜[YOH›]]Y¶avb6,v+öã6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‹ÜŸOÙ]‚ˆ]ˆÛ\ÜÓ˜[YOH˜Ø\™\¶-6ªv,ö*¸ #6aö)öã6(¶`va6)öã6aÚÊœ™XÙ[ÛÙ™›[™WÙ˜Z[\™\ß×JK›[™İÈ]ˆİ[O^ŞÛX^ZYÚŒŒİ™\™›İÎ‰Ø]]Éß_OÙœ™XÙ[ÛÙ™›[™WÙ˜Z[\™\Ë›X\
O]ˆÙ^O^Ü‹šYHİ[O^ŞØ›Ü™\›İÛN‰Ì\ÛÛY˜\ŠK[[™JIËY[™Î‰ÍÜ	ß_OÜ‹œİ]\ßOØˆ0­ÈÜ‹š][Wİ\_‹œÛİ\˜ÙWÜ]	ø %	ßO]ˆİ[O^ŞÙ›ÛÚ^™NŒL‹ÛÛÜ‰İ˜\ŠKY[™Ù\ŠIß_OÜ‹™\œ›ÜŸ‹˜ÛÛ™›XİÜ™X\ÛÛŸ	ÉßOÙ]]ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒL_OÙšŠ‹˜Ü™X]YØ]
_OÙ]Ù]Š_OÙ]Û\ÜÓ˜[YOH›]]Y¶avb6,v+öã6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‹ÜŸOÙ]‚ˆ]ˆÛ\ÜÓ˜[YOH˜Ø\™\¶*¶)ö,vã6+¶¡¶aÈ6¡¶ªx #6aö)ÏÚÊ˜ÚXÚÜ×Ú\İÜ_×JK›[™İÈ]ˆİ[O^ŞÛX^ZYÚŒŒİ™\™›İÎ‰Ø]]Éß_OÙ˜ÚXÚÜ×Ú\İÜK›X\

‹JOO]ˆÙ^O^Ú_Hİ[O^ŞØ›Ü™\›İÛN‰Ì\ÛÛY˜\ŠK[[™JIËY[™Î‰ÍÜ	ß_OØ˜YÙJ‹œİ]\Ê_Hˆ\H›ˆÜ‹˜ÚXÚ×ÚÙ^_OØ]ˆİ[O^ŞÙ›ÛÚ^™NŒLŸ_OÜ‹›Y\ÜØYÙ_OÙ]]ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒL_OÙšŠ‹˜ÚXÚÙYØ]
_OÙ]Ù]Š_OÙ]Û\ÜÓ˜[YOH›]]Y¶aöa¶b6,ˆ6¡¶ªH6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‹ÜŸOÙ]‚ˆÙ]‚ˆ]ˆÛ\ÜÓ˜[YOH˜Ø\™\ˆİ[O^ŞÛX\™Ú[•ÜŒMŸ_O‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÚ\İYPÛÛ[‰ÜÜXÙKX™]ÙY[‰Ë[YÛ’][\Î‰ØÙ[\‰ËØ\›^Ü˜\‰İÜ˜\	ß_O‚ˆ]¶,öa6)öav*ˆ6+ö,ö*¶«ö)öaø #6aö)öã6avb6*6)öã6aÚÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒLŸ_O¶(¶+¶,vã6aˆ6b6-¶.vã6*ˆ6*6)ö*¶,vã6#6+v)ö`v.6aö#6-6*6ªvaö#6o¶)ö,ö+ˆTH6b6a¶,ö+¶aÈ6)öa¶+ö,vb6ã6+È6ªv)ö,v*6,v)öa‹ÜÙ]‚ˆ›Ü›HÛ\ÜÓ˜[YOHœŞ\İ[KZX[Y]šXÙK\ÙX\˜ÚˆÛ”İX›Z]^ÙOOÙKœ™]™[Y˜][

NÛØY]šXÙ\ÊJNß_OX™[[›ÜH™]šXÙKZX[\ÙX\˜Ú¶+6,ö*¸ #6b6+6b6ã6+ö,ö*¶«ö)öaÏÛX™[[œ]YH™]šXÙKZX[\ÙX\˜ÚˆÛ\ÜÓ˜[YOHš[œ]ˆ\OHœÙX\˜Úˆ˜[YO^Ù_HÛÚ[™ÙO^ÙOOœÙ]JK\™Ù]˜[YJ_HXÙZÛ\H¶a¶)öaH6ªv)ö,v*6,v#6av+öa6ã6)È6a¶,ö+¶aÈ‹Ï]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆ\OHœİX›Z]ˆ\ØX›Y^Ù]šXÙ\ÓØY[™ßOÙ]šXÙ\ÓØY[™ÏÉö+ö,H6+v)öa6+6,ö*¸ #6b6+6b8 )‰Î‰ö+6,ö*¸ #6b6+6b	ßOØ]ÛÙI‰]Ûˆ\OH˜]ÛˆˆÛ\ÜÓ˜[YOH˜ˆÈˆ\ØX›Y^Ù]šXÙ\ÓØY[™ßHÛÛXÚÏ^Ê
OOÜÙ]J	ÉÊNÛØY]šXÙ\Ê	ÉÊNß_O¶o¶)öªx #6ªv,v+öaØ]ÛŸOÙ›Ü›O‚ˆÙ]‚ˆÙ]šXÙQ\œ›Ü‰‰]ˆÛ\ÜÓ˜[YOHÛÜšÜÜXÙKZ[›[™KY\œ›Üˆˆ›ÛOH˜[\Ù]šXÙQ\œ›ÜŸH]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆ\OH˜]ÛˆˆÛÛXÚÏ^Ê
OO›ØY]šXÙ\ÊJ_O¶*¶a6)ö-6+öb6*6)ö,vaÏØ]ÛÙ]ŸBˆ]ˆÛ\ÜÓ˜[YOH™ÜšYˆİ[O^ŞÛX\™Ú[‰ÌL	ß_OÖÂˆÉö+ö,ö*¶«ö)öaø #6aö)ÉË]šXÙTİ]Ëİ[Ù]šXÙ\×KÉö*6+öb6aˆ6«ö,¶)ö,v-6*¶)ö,¶aÉË]šXÙTİ]Ëœİ[WÙ]šXÙ\×KÉö+¶-ö)öãTIË]šXÙTİ]Ë˜\WÙ˜Z[YKÉö(¶`va6)öã6a‰Ë]šXÙTİ]Ë›Ù™›[™WÙ]šXÙ\×KÉö*6)ö*¶,vã6ªvaIË]šXÙTİ]Ë›İ×Ø˜]\WKÉö+v)ö`v.6aÈ6ªvaIË]šXÙTİ]Ë›İ×ÜİÜ˜YÙWKÉöavã6)öa¶«öã6aˆ6o¶)ö,ö+ˆTIË]šXÙTİ]Ë˜]™×Û][˜ŞWÛ\ÏÙ˜J]šXÙTİ]Ë˜]™×Û][˜ŞWÛ\ÊJÉÈ\ÉÎ‰ø %	×BˆK›X\

ÚË—JOO]ˆÛ\ÜÓ˜[YOHšÜHˆÙ^O^ÚßOÜ[ÚßOÜÜ[İ\[ÙˆOOIÛ[X™\‰ÏÙ˜JŠNŠŸ	öì	Ê_OØÙ]Š_OÙ]‚ˆ]ˆİ[O^ŞÛİ™\™›İÖ‰Ø]]Éß_OX›Hİ[O^ŞÛZ[•ÚYŒLML›ÛÚ^™NŒLŸ_OXY¶ªv)ö,v*6,Oİ¶+ö,ö*¶«ö)öaÏİ¶a¶,ö+¶aÏİ¶)öa¶+ö,vb6ã6+Ïİ¶*6)ö*¶,vãİ¶`v-¶)öã6(¶,¶)ö+Ïİ¶-6*6ªvaÏİTOİ¶(¶+¶,vã6aˆ6«ö,¶)ö,v-İ¶b6-¶.vã6*İİİXY›ÙO‚ˆÙ]šXÙ\Ë›[™İÙ]šXÙ\Ë›X\
OˆÙ^O^Ş\Ù\—ÚY
ÉËIÊŞ™]šXÙWÚÙ^_OŞ\Ù\—Û˜[Y_	ø %	ßOØ]ˆÛ\ÜÓ˜[YOH›]]YŞœ›ÛWİ]_	ÉßOÙ]İÖŞ›X[Y˜Xİ\™\‹›[Ù[Û˜[YWK™š[\Š›ÛÛX[ŠKš›Ú[Š	È	Ê_	ø %	ßOİ\H›ˆŞ˜\İ™\œÚ[ÛŸ	ø %	ßOİŞ˜[™›ÚYÜÙÏÙ˜J˜[™›ÚYÜÙÊN‰ø %	ßOİŞ˜˜]\WÛ]™[O[[Ù˜J˜˜]\WÛ]™[
JÉöj‰Î‰ø %	ßOİŞ™œ™YWÙ\Ú×Ø]\ÈO[[Ù˜JX]œ›İ[™
[X™\Š™œ™YWÙ\Ú×Ø]\ÊKÌLÌÍÍN
JJÉÈĞ‰Î‰ø %	ßOİÓ[X™\Š›™]ÛÜš×ØÛÛ›™XİY
OÉöav*¶-va	Î‰ö`¶-ö.IßOİÓ[X™\Š˜\WÛÚÊOÙ˜J˜\WÛ][˜ŞWÛ\ß
JÉÈ\ÉÎ‰öa¶)öavb6`v`‰ßOİÙšŠ˜Ø\\™YØ]
_OİØ˜YÙJšX[Üİ]\ÏOOIÜİ[IÏÉİØ\›š[™ÉÎšX[Üİ]\Ê_OİİŠNÛÛÜ[HŒLˆÛ\ÜÓ˜[YOH›]]YÙ]šXÙ\ÓØY[™ÏÉö+ö,H6+v)öa6+ö,vã6)ö`v*ˆ6)ö-öa6)ö.v)ö*ˆ6+ö,ö*¶«ö)öaø #6aö)ø )‰Î™]šXÙQ\œ›ÜÉö)ö-öa6)ö.v)ö*ˆ6+ö,ö*¶«ö)öaø #6aö)È6+ö,H6+ö,ö*¶,v,È6a¶ã6,ö*‹‰Î‰öaöã6¡ˆ6«ö,¶)ö,v-6+ö,ö*¶«ö)öaöã6*6,v)öã6)öã6aˆ6+6,ö*¸ #6b6+6b6ã6)ö`v*ˆ6a¶-6+Ë‰ßOİİŸBˆİ›ÙOİX›OÙ]‚ˆÙ]‚ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒL‹X\™Ú[•ÜŒLŸ_O¶*6,v)öã6*ö*6*ˆ6+öb6,vaø #6)öã6,öa6)öav*¶#6ªv,vb6a¸ #6+6)ö*6,v)È6,vb6ãÛÙH\H›ˆ‹Ø\KØÜ›Û‹ÜŞ\İ[KZX[\›Ø™OÚÙ^OPÔ“Ó—ÒÑVOØÛÙOˆ6*¶a¶.6ã6aH6ªva¶ã6+ËÜ‚ˆÏŸBˆÙ]ŠNÂŸB‚‚‚™[˜İ[ÛˆÛÛ\[T™\]Y\İĞYZ[Š
^ÂˆÛÛœİÕUTÏ^Ù˜Yˆ¶o¶ã6-8 #6a¶b6ã6,È‹Øİ[Y[×Ü[™[™Îˆ¶+ö,H6)öa¶*¶.6)ö,H6av+ö)ö,vªH‹^[Y[Ü[™[™Îˆ¶+ö,H6)öa¶*¶.6)ö,H6o¶,v+ö)ö+¶*ˆ‹[™[™×Ü™]šY]Îˆ¶+ö,H6)öa¶*¶.6)ö,H6*6,v,v,öã‹™YY×ØÛÜœ™Xİ[Ûˆ¶a¶ã6)ö,¶ava¶+È6)ö-va6)ö+H‹\›İ™Yˆ¶*¶(öã6ã6+ö-6+öaÈ‹™Z™XİYˆ¶,v+ö-6+öaÈ‹ÛÛ\]Yˆ¶*¶ªvavã6a8 #6-6+öaÈ‹Ø[˜Ù[Yˆ¶a6.¶b6-6+öaÈŸNÂˆÛÛœİVO^İ[œZYˆ¶o¶,v+ö)ö+¶*¸ #6a¶-6+öaÈ‹[™[™Îˆ¶+ö,H6)öa¶*¶.6)ö,H6*6,v,v,öã‹ZYˆ¶o¶,v+ö)ö+¶*¸ #6-6+öaÈ‹™Z™XİYˆ¶,v+ö-6+öaÈ‹˜Z[Yˆ¶a¶)öavb6`v`ˆŸNÂˆÛÛœİĞÏ^İXÚšXØ[Ú[œÜXİ[Ûˆ¶av.v)öã6a¶aÈ6`va¶ã‹[œİ\˜[˜ÙWÜÛXŞNˆ¶*6ã6avaø #6a¶)öavaÈ‹˜][Û˜[ØØ\™ˆ¶ªv)ö,v*ˆ6ava6ã‹š\ØÙ\YšXØ]WÜYÙLNˆ¶-6a¶)ö,öa¶)öavaÈ6-v`v+vaÈ6)öb6a‹š\ØÙ\YšXØ]WÜYÙLˆ¶-6a¶)ö,öa¶)öavaÈ6-v`v+vaÈ6+öb6aH‹™\ÚY[˜ÙWÙØİ[Y[ˆ¶av+ö,vªH6,öªvb6a¶*ˆ‹XÙ[œÙWÙœ›Ûˆ¶«öb6)öaöã6a¶)öavaÈ6,vb‹XÙ[œÙWØ˜XÚÎˆ¶«öb6)öaöã6a¶)öavaÈ6o¶-6*ˆ‹\œÛÛ˜[ÜİÎˆ¶.vªv,È6o¶,v,öa¶a6ã‹™ZXÛWØØ\™Ùœ›Ûˆ¶ªv)ö,v*ˆ6+¶b6+ö,vb6,vb‹™ZXÛWØØ\™Ø˜XÚÎˆ¶ªv)ö,v*ˆ6+¶b6+ö,vb6o¶-6*ˆ‹^[Y[Ü™XÙZ\ˆ¶,v,öã6+È6o¶,v+ö)ö+¶*ˆŸNÂˆÛÛœİİX‹Ù]X—O]\ÙTİ]Jœ™\]Y\İÈŠKÚ][\ËÙ]][\×O]\ÙTİ]J×JKÜKÙ]WO]\ÙTİ]JˆŠKÜİ]\ËÙ]İ]\×O]\ÙTİ]JˆŠKÜ^[Y[İ]\ËÙ]^[Y[İ]\×O]\ÙTİ]JˆŠKÛİ™\™YSÛ›KÙ]İ™\™YSÛ›WO]\ÙTİ]J˜[ÙJKÜİ]ËÙ]İ]×O]\ÙTİ]JßJKÛØY[™ËÙ]ØY[™×O]\ÙTİ]J˜[ÙJKÜXÚËÙ]XÚ×O]\ÙTİ]J[
KÙ]Z[Ù]]Z[O]\ÙTİ]J[
KÛ›İKÙ]›İWO]\ÙTİ]JˆŠKÜÙ][™ÜËÙ]Ù][™Ü×O]\ÙTİ]JßJKİ\\ËÙ]\\×O]\ÙTİ]J×JKÜØ]™YÙ]Ø]™YO]\ÙTİ]J˜[ÙJKÙ\œ‹Ù]\œ—O]\ÙTİ]JˆŠNÂˆÛÛœİØYİ]ÏX\Ş[˜Ê
OOİ^ØÛÛœİX]ØZ]ÑS‘
	ÑÑU	Ë	ËØYZ[‹ØÛÛ\[K\™\]Y\İËÜİ]ÉÊNÜÙ]İ]Êœİ]ßßJNßXØ]Ú
J^ÜÙ]\œŠK›Y\ÜØYÙJ__NÂˆÛÛœİØYX\Ş[˜Ê
OOÜÙ]ØY[™ÊYJNÜÙ]\œŠˆŠNİ^ØÛÛœİX]ØZ]ÑS‘
	ÑÑU	Ë	ËØYZ[‹ØÛÛ\[K\™\]Y\İÏÉÊÛ™]ÈT“ÙX\˜Ú\˜[\ÊÜKİ]\Ë^[Y[Üİ]\Îœ^[Y[İ]\Ëİ™\™YN›İ™\™YSÛ›OÉÌIÎ‰Ì	ßJJNÜÙ]][\Êš][\ß×JNßXØ]Ú
J^ÜÙ]\œŠK›Y\ÜØYÙJ_Yš[˜[^ÜÙ]ØY[™Ê˜[ÙJ__NÂˆÛÛœİØYÙ][™ÜÏX\Ş[˜Ê
OOİ^ØÛÛœİX]ØZ]ÑS‘
	ÑÑU	Ë	ËØYZ[‹ØÛÛ\[K\™\]Y\İ\Ù][™ÜÉÊNÜÙ]Ù][™ÜÊœÙ][™ÜßßJNÜÙ]\\Ê\\ß×JNßXØ]Ú
J^ÜÙ]\œŠK›Y\ÜØYÙJ__NÂˆ\ÙQY™™Xİ


OOÛØY

NÛØYİ]Ê
NÛØYÙ][™ÜÊ
NßK×JNÂˆÛÛœİÜ[X\Ş[˜ÊY
OOÜÙ]XÚÊY
NÜÙ]]Z[
[
NÜÙ]›İJˆŠNİ^ØÛÛœİX]ØZ]ÑS‘
	ÑÑU	Ë	ËØYZ[‹ØÛÛ\[K\™\]Y\İËÉÊÚY
NÜÙ]]Z[
š][JNßXØ]Ú
J^ÜÙ]\œŠK›Y\ÜØYÙJ__NÂˆÛÛœİXİX\Ş[˜Ê]›ÙJOOÜÙ]\œŠˆŠNİ^Ø]ØZ]ÑS‘
	ÔÔÕ	Ë]›ÙJNØ]ØZ]Ü[ŠXÚÊNØ]ØZ]ØY

NØ]ØZ]ØYİ]Ê
NßXØ]Ú
J^ÜÙ]\œŠK›Y\ÜØYÙJ__NÂˆÛÛœİÚ[™ÙTİ]\ÏX\Ş[˜Êİ
OOÂˆÛÛœİÛX[“›İOTİš[™Ê›İ_	ÉÊKš[J
NÂˆYŠ
İOOIÜ™Z™XİY	ßİOOIØØ[˜Ù[Y	ÊI‰ˆXÛX[“›İJ^ÂˆÙ]\œŠ	ö*6,v)öã6,v+È6ã6)È6a6.¶b6+ö,v+¶b6)ö,ö*¶#6*ö*6*ˆ6*¶b6-¶ã6+H6)öa6,¶)öavã6)ö,ö*‹‰ÊNÂˆ™]\›ÂˆBˆ]ØZ]Xİ
	ËØYZ[‹ØÛÛ\[K\™\]Y\İËÉÊÜXÚÊÉËÜİ]\ÉËÜİ]\Î”İš[™Êİ	ÉÊKš[J
K›İN˜ÛX[“›İ_JNÂˆNÂˆÛÛœİ[]T™\]Y\İX\Ş[˜Ê
OOÂˆYŠ\XÚÊ\™]\›ÂˆÛÛœİÛÙOY]Z[Ë˜XÚÚ[™×ØÛÙOÊ	È6*6)È6ªv+È6,vaö«öã6,vã	ÊÙ]Z[˜XÚÚ[™×ØÛÙJN‰ÉÎÂˆYŠ]Ú[™İË˜ÛÛ™š\›J	ö+ö,v+¶b6)ö,ö*‰ÊØÛÙJÉÈ6b6*¶av)öaH6av+ö)ö,vªH6b6o¶,v+ö)ö+¶*¸ #6aö)öã6b6)ö*6,ö*¶aÈ6+v,6`H6-6b6+ö'È6)öã6aˆ6.vava6ã6)ö*ˆ6`¶)ö*6a6*6)ö,¶«ö-6*ˆ6a¶ã6,ö*‹‰ÊJ\™]\›ÂˆÙ]\œŠ	ÉÊNÂˆ^Âˆ]ØZ]ÑS‘
	ÑSUIË	ËØYZ[‹ØÛÛ\[K\™\]Y\İËÉÊÜXÚËßJNÂˆÙ]XÚÊ[
NÜÙ]]Z[
[
NÜÙ]›İJ	ÉÊNÂˆ]ØZ]ØY

NØ]ØZ]ØYİ]Ê
NÂˆXØ]Ú
J^ÜÙ]\œŠK›Y\ÜØYÙ_	ö+v,6`H6+ö,v+¶b6)ö,ö*ˆ6a¶)öavb6`v`ˆ6*6b6+ÉÊNßBˆNÂˆÛÛœİÛÜœ™Xİ[ÛJ
OOÚYŠ[›İKš[J
J\™]\›ˆÙ]\œŠ	ö*¶b6-¶ã6+H6)ö-va6)ö+v)ö*ˆ6,v)È6b6)ö,v+È6ªva¶ã6+Ë‰ÊNØXİ
	ËØYZ[‹ØÛÛ\[K\™\]Y\İËÉÊÜXÚÊÉËÜ™\]Y\İXÛÜœ™Xİ[Û‰ËÛ›İ_JNßNÂˆÛÛœİ™]šY]Ô^OJ^KXÚ\Ú[ÛŠOOÛ]™X\ÛÛIÉÎÚYŠXÚ\Ú[ÛOOIÜ™Z™Xİ	Ê^Ü™X\ÛÛ\›Û\
	ö.va6*ˆ6,v+È6o¶,v+ö)ö+¶*ˆ6,v)È6b6)ö,v+È6ªva¶ã6+Î‰Ê_	ÉÎÚYŠ\™X\ÛÛŠ\™]\›ßXÛÛœİÜ›İO\›Û\
	öã6)ö+ö+ö)ö-6*ˆ6)öo¶,v)ö*¶b6,H
6)ö+¶*¶ã6)ö,vã
N‰Ê_	ÉÎØXİ
	ËØYZ[‹ØÛÛ\[K\™\]Y\İËÉÊÜXÚÊÉËÜ^[Y[\™]šY]ÉËÜ^[Y[ÚYœ^KšYXÚ\Ú[Û‹™X\ÛÛ‹›İN›Ü›İ_JNßNÂˆÛÛœİØ]™TÙ][™ÜÏX\Ş[˜Ê
OOÜÙ]Ø]™Y
˜[ÙJNÜÙ]\œŠˆŠNİ^Ø]ØZ]ÑS‘
	ÔÔÕ	Ë	ËØYZ[‹ØÛÛ\[K\™\]Y\İ\Ù][™ÜÉËÜÙ][™ÜË\\ßJNÜÙ]Ø]™Y
YJNØ]ØZ]ØYÙ][™ÜÊ
NßXØ]Ú
J^ÜÙ]\œŠK›Y\ÜØYÙJ__NÂˆÛÛœİØØ[”ÛOX\Ş[˜Ê
OOÜÙ]\œŠˆŠNİ^ØÛÛœİX]ØZ]ÑS‘
	ÔÔÕ	Ë	ËØYZ[‹ØÛÛ\[K\™\]Y\İËÜÛK\ØØ[‰ËßJNØ[\
	Ù˜J˜Ûİ[
_H6aö-6+ö)ö,H6avaöa6*ˆ6*6,v,v,öã6b6)ö,v,ö)öa6-6+Ë˜
NØ]ØZ]ØYİ]Ê
NØ]ØZ]ØY

NßXØ]Ú
J^ÜÙ]\œŠK›Y\ÜØYÙJ__NÂˆÛÛœİ[Û™^O[O™˜J[X™\ŠŸ
KÓØØ[Tİš[™Ê	Ù[‹UTÉÊJJÉÈ6,vã6)öa	ÎÂˆÛÛœİÙXİ\™PÛÛ\[SYYXU\›H]OˆÈÛÛœİÛX[Tİš[™Ê]	ÉÊKœ™\XÙJ×—ÊËË	ÉÊNÈYŠXÛX[ŠH™]\›ˆ	ÉÎÈÛÛœİOIËØ\KÛYYXOÜ]IÊÙ[˜ÛÙUT’PÛÛ\Û™[
ÛX[ŠNÈÛÛœİÚÙ[[ØØ[İÜ˜YÙKÚÙ[Ÿ	ÉÎÈ™]\›ˆÚÙ[ˆÈJÉÉÚÙ[IÊÙ[˜ÛÙUT’PÛÛ\Û™[
ÚÙ[ŠHˆNÈNÂˆÛÛœİš[U\›YOœÙXİ\™PÛÛ\[SYYXU\›
‹œ›ØÙ\ÜÙYÜ]‹™š[WÜ]	ÉÊNÂˆÛÛœİ[X•\›YOœÙXİ\™PÛÛ\[SYYXU\›
‹[X›˜Z[Ü]‹œ›ØÙ\ÜÙYÜ]‹™š[WÜ]	ÉÊNÂˆ™]\›ˆ]ˆÛ\ÜÓ˜[YOH˜YZ[‹]ÛÜšÜÜXÙK\YÙH‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\X\™Ú[›İÛNŒM›^Ü˜\‰İÜ˜\	ß_O‚ˆ]ÛˆÛ\ÜÓ˜[YO^ÉØˆ	ÊÊXOOIÜ™\]Y\İÉÏÉÜ	Î‰ÉÊ_HÛÛXÚÏ^Ê
OOœÙ]XŠ	Ü™\]Y\İÉÊ_O¶+ö,v+¶b6)ö,ö*¸ #6aö)ÏØ]Û‚ˆ]ÛˆÛ\ÜÓ˜[YO^ÉØˆ	ÊÊXOOIÜÙ][™ÜÉÏÉÜ	Î‰ÉÊ_HÛÛXÚÏ^Ê
OOœÙ]XŠ	ÜÙ][™ÜÉÊ_O¶*¶.v,v`vaÈ6b6o¶,v+ö)ö+¶*Ø]Û‚ˆÙ]‚ˆÙ\œ‰‰]ˆÛ\ÜÓ˜[YOHœ[™[ˆİ[O^ŞØ›Ü™\ÛÛÜ‰İ˜\ŠKY[™Ù\ŠIËÛÛÜ‰İ˜\ŠKY[™Ù\ŠIËX\™Ú[›İÛNŒLŸ_OÙ\œŸOÙ]ŸBˆİXOOIÜ™\]Y\İÉÉ‰‚ˆ]ˆİ[O^ŞÙ\Ü^N‰ÙÜšY	ËÜšY[\]PÛÛ[[œÎ‰Ü™\X]
]]ËYš]Z[›X^
M\YœŠJIËØ\ŒLX\™Ú[›İÛNŒLŸ_O‚ˆÖÖÉöªva6+ö,v+¶b6)ö,ö*¸ #6aö)ÉËİ]Ëİ[	ü'äê	×KÉö)öav,vb6,‰Ëİ]ËÙ^WØÛİ[	ü'åäÉ×KÉö+ö,H6)öa¶*¶.6)ö,H6*6,v,v,öã	Ëİ]Ëœ[™[™×Ü™]šY]Ë	ü'å#‰×KÉöa¶ã6)ö,¶ava¶+È6)ö-va6)ö+IËİ]Ë›™YY×ØÛÜœ™Xİ[Û‹	ü'æè	×KÉöo¶,v+ö)ö+¶*¸ #6aö)öã6av.va6`‰Ëİ]Ëœ^[Y[Ü[™[™Ë	ü'ä¬É×KÉö+¶)ö,v+6)ö,ˆ6avaöa6*‰Ëİ]Ë›İ™\™YK	ø£ì	×KÉö*¶ªvavã6a8 #6-6+öaÉËİ]Ë˜ÛÛ\]Y	ø§!I×WK›X\

JOO]ˆÙ^O^Ú_HÛ\ÜÓ˜[YOHœ[™[ˆİ[O^ŞÜY[™ÎŒL‹›Ü™\ÛÛÜšOOOMI‰“[X™\ŠÌWJOŒÉİ˜\ŠKY[™Ù\ŠIÎ[™Yš[™Y_O]ˆİ[O^ŞÙ›ÛÚ^™NŒŒŸ_OŞÌ—_OÙ]ˆİ[O^ŞÙ›ÛÚ^™NŒŒŸ_OÙ˜JÌW_
_OØ]ˆÛ\ÜÓ˜[YOH›]]YŞÌ_OÙ]Ù]Š_BˆÙ]‚ˆ]ˆÛ\ÜÓ˜[YOHœ[™[]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\›^Ü˜\‰İÜ˜\	ß_O‚ˆ[œ]Û\ÜÓ˜[YOHš[œ]ˆXÙZÛ\H¶+6,ö*¶+6b6ã6ªv+È6,vaö«öã6,vã6#6ªv)ö,v*6,H6ã6)È6+¶+öav*ˆˆ˜[YO^Ü_HÛÚ[™ÙO^ÙOOœÙ]JK\™Ù]˜[YJ_Hİ[O^ŞÛX^ÚYŒÌÌ_KÏ‚ˆÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆ˜[YO^Üİ]\ßHÛÚ[™ÙO^ÙOOœÙ]İ]\ÊK\™Ù]˜[YJ_Hİ[O^ŞÛX^ÚYŒŒL_OÜ[Ûˆ˜[YOHˆ¶aöavaÈ6b6-¶.vã6*¸ #6aö)ÏÛÜ[ÛÓØš™Xİ™[šY\ÊÕUTÊK›X\

ÚË—JOOÜ[ÛˆÙ^O^ÚßH˜[YO^ÚßOİŸOÛÜ[ÛŠ_OÜÙ[Xİ‚ˆÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆ˜[YO^Ü^[Y[İ]\ßHÛÚ[™ÙO^ÙOOœÙ]^[Y[İ]\ÊK\™Ù]˜[YJ_Hİ[O^ŞÛX^ÚYŒNL_OÜ[Ûˆ˜[YOHˆ¶aöavaÈ6o¶,v+ö)ö+¶*¸ #6aö)ÏÛÜ[ÛÓØš™Xİ™[šY\ÊVJK›X\

ÚË—JOOÜ[ÛˆÙ^O^ÚßH˜[YO^ÚßOİŸOÛÜ[ÛŠ_OÜÙ[Xİ‚ˆX™[Û\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\Ÿ_O[œ]\OH˜ÚXÚØ›ŞˆÚXÚÙY^Ûİ™\™YSÛ›_HÛÚ[™ÙO^ÙOOœÙ]İ™\™YSÛ›JK\™Ù]˜ÚXÚÙY
_KÏ¶`v`¶-È6+¶)ö,v+6)ö,ˆ6avaöa6*ÛX™[‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^Ê
OOÛØY

NÛØYİ]Ê
__O¶+6,ö*¶+6bØ]Û]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^ÜØØ[”Û_O¶*6,v,v,öã6b6)ö.va6)öaˆ6avaöa6*¸ #6aö)ÏØ]Û‚ˆÙ]Ù]‚ˆ]ˆÛ\ÜÓ˜[YOHœ[™[ˆİ[O^ŞÛİ™\™›İÖ‰Ø]]Éß_OÛØY[™ÏÏ]ˆİ[O^ŞÜY[™ÎŒ^[YÛ‰ØÙ[\‰ß_O¶+ö,H6+v)öa6+ö,vã6)ö`v*¸ )Ù]X›OXY¶ªv+È6,vaö«öã6,vãİ¶av*¶`¶)ö-¶ãİ¶+¶+öav*İ¶av*6a6.İ¶o¶,v+ö)ö+¶*İ¶b6-¶.vã6*İ¶*¶)ö,vã6+İİİİXY›ÙOÚ][\Ë›X\
OˆÙ^O^ŞšYOŞ˜XÚÚ[™×ØÛÙ_OØİŞ\Ù\—Û˜[Y_	ø %	ßOİŞœ™\]Y\İİ\Wİ]_OİÛ[Û™^J˜[[İ[
_OİÔVVŞœ^[Y[Üİ]\×_œ^[Y[Üİ]\ßOİÔÕUTÖŞœİ]\×_œİ]\ß^Ó[X™\Šš\×Ûİ™\™YJOOOLI‰]ˆİ[O^ŞØÛÛÜ‰İ˜\ŠKY[™Ù\ŠIË›ÛÚ^™NŒL__O¶+¶)ö,v+6)ö,ˆ6avaöa6*Ù]ŸOİÙ˜Q]J˜Ü™X]YØ]
_Oİİ[O^ŞØÛÛÜ“[X™\Šš\×Ûİ™\™YJOOOLOÉİ˜\ŠKY[™Ù\ŠIÎ[™Yš[™Y_OŞ™YWØ]Ù˜Q]J™YWØ]
N‰ø %	ßOİ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ê
OO›Ü[ŠšY
_O¶*6,v,v,öãØ]ÛİİŠ_^ÈZ][\Ë›[™İ	‰ÛÛÜ[Hˆİ[O^Şİ^[YÛ‰ØÙ[\‰ËÛÛÜ‰İ˜\ŠK[]]Y
Iß_O¶+ö,v+¶b6)ö,ö*¶ã6ã6)ö`v*ˆ6a¶-6+ËİİŸOİ›ÙOİX›OŸOÙ]‚ˆÏŸBˆİXOOIÜÙ][™ÜÉÉ‰]ˆÛ\ÜÓ˜[YOHœ[™[‚ˆÏ¶*¶.v,v`vaÈ6+¶+öav)ö*ÚÏ]ˆİ[O^ŞÛİ™\™›İÖ‰Ø]]Éß_OX›OXY¶+¶+öav*İ¶av*6a6.ˆ
6,vã6)öa
Oİ¶avaöa6*ˆ
6,vb6,ŠOİ¶`v.v)öaİ¶*¶b6-¶ã6+v)ö*İİİXY›ÙOİ\\Ë›X\

JOOˆÙ^O^İšYO[œ]Û\ÜÓ˜[YOHš[œ]ˆ˜[YO^İ]_	ÉßHÛÚ[™ÙO^ÙOOœÙ]\\Ê\\Ë›X\

‹ŠOOšOOZOŞË‹‹‹]N™K\™Ù]˜[Y_NŠJ_KÏİ[œ]Û\ÜÓ˜[YOHš[œ]ˆ\OH›[X™\ˆˆZ[HŒˆ˜[YO^İœšXÙ_HÛÚ[™ÙO^ÙOOœÙ]\\Ê\\Ë›X\

‹ŠOOšOOZOŞË‹‹‹šXÙNŠÙK\™Ù]˜[Y_NŠJ_KÏİ[œ]Û\ÜÓ˜[YOHš[œ]ˆ\OH›[X™\ˆˆZ[HŒHˆ˜[YO^İ™XY[™WÙ^\ß_HÛÚ[™ÙO^ÙOOœÙ]\\Ê\\Ë›X\

‹ŠOOšOOZOŞË‹‹‹XY[™WÙ^\ÎŠÙK\™Ù]˜[Y__NŠJ_KÏİ[œ]\OH˜ÚXÚØ›ŞˆÚXÚÙY^ÈHS[X™\Š™[˜X›Y
_HÛÚ[™ÙO^ÙOOœÙ]\\Ê\\Ë›X\

‹ŠOOšOOZOŞË‹‹‹[˜X›Y™K\™Ù]˜ÚXÚÙYÌNŒNŠJ_KÏİ[œ]Û\ÜÓ˜[YOHš[œ]ˆ˜[YO^İ™\ØÜš\[ÛŸ	ÉßHÛÚ[™ÙO^ÙOOœÙ]\\Ê\\Ë›X\

‹ŠOOšOOZOŞË‹‹‹\ØÜš\[Û™K\™Ù]˜[Y_NŠJ_KÏİİŠ_Oİ›ÙOİX›OÙ]‚ˆÈİ[O^ŞÛX\™Ú[•ÜŒŒ_O¶,vb6-8 #6aö)öã6o¶,v+ö)ö+¶*ÚÏ‚ˆ]ˆÛ\ÜÓ˜[YOH™ÜšYˆ‚ˆ]X™[Û\ÜÓ˜[YOH›X™[¶,vb6-6`v.v)öaÛX™[Ù[XİÛ\ÜÓ˜[YOHš[œ]ˆ˜[YO^ÜÙ][™ÜËœ^[Y[Û[Ù_	Ø›İ	ßHÛÚ[™ÙO^ÙOOœÙ]Ù][™ÜÊË‹‹œÙ][™ÜË^[Y[Û[ÙN™K\™Ù]˜[Y_J_OÜ[Ûˆ˜[YOH˜›İ¶ªvã6`H6o¶b6a6*6a6aÈ6b6ªv)ö,v*¸ #6*6aø #6ªv)ö,v*ÛÜ[ÛÜ[Ûˆ˜[YOH˜˜[WİØ[]¶`v`¶-È6ªvã6`H6o¶b6a6*6a6aÏÛÜ[ÛÜ[Ûˆ˜[YOH˜Ø\™İ×ØØ\™¶`v`¶-È6ªv)ö,v*¸ #6*6aø #6ªv)ö,v*ÛÜ[ÛÜÙ[XİÙ]‚ˆ]X™[Û\ÜÓ˜[YOH›X™[¶`v.v)öa8 #6*6b6+öaˆ6o¶,v+ö)ö+¶*ˆ6*6a6aÏÛX™[X™[Û\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\_O[œ]\OH˜ÚXÚØ›ŞˆÚXÚÙY^ÈH\Ù][™ÜË˜˜[WÜ^[Y[Ù[˜X›YHÛÚ[™ÙO^ÙOOœÙ]Ù][™ÜÊË‹‹œÙ][™ÜË˜[WÜ^[Y[Ù[˜X›Y™K\™Ù]˜ÚXÚÙYJ_KÏ¶`v.v)öaÛX™[Ù]‚ˆ]X™[Û\ÜÓ˜[YOH›X™[¶*¶b6ªvaˆ›İšY\ˆ6*6a6aÏÛX™[[œ]Û\ÜÓ˜[YOHš[œ]ˆ\OHœ\ÜİÛÜ™ˆ˜[YO^ÜÙ][™ÜË˜˜[WÜ›İšY\—İÚÙ[Ÿ	ÉßHÛÚ[™ÙO^ÙOOœÙ]Ù][™ÜÊË‹‹œÙ][™ÜË˜[WÜ›İšY\—İÚÙ[™K\™Ù]˜[Y_J_KÏÙ]‚ˆ]X™[Û\ÜÓ˜[YOH›X™[¶*¶-vb6ã6,H6-vb6,v*¶+v,ö)ö*6*6a6aÈ
T“
OÛX™[[œ]Û\ÜÓ˜[YOHš[œ]ˆ\H›ˆˆ˜[YO^ÜÙ][™ÜË˜˜[WÚ[›ÚXÙWÜİ×İ\›	ÉßHÛÚ[™ÙO^ÙOOœÙ]Ù][™ÜÊË‹‹œÙ][™ÜË˜[WÚ[›ÚXÙWÜİ×İ\›™K\™Ù]˜[Y_J_KÏÙ]‚ˆ]X™[Û\ÜÓ˜[YOH›X™[¶`v.v)öa8 #6*6b6+öaˆ6ªv)ö,v*¸ #6*6aø #6ªv)ö,v*ÛX™[X™[Û\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\_O[œ]\OH˜ÚXÚØ›ŞˆÚXÚÙY^ÜÙ][™ÜË˜Ø\™Ü^[Y[Ù[˜X›YOOY˜[Ù_HÛÚ[™ÙO^ÙOOœÙ]Ù][™ÜÊË‹‹œÙ][™ÜËØ\™Ü^[Y[Ù[˜X›Y™K\™Ù]˜ÚXÚÙYJ_KÏ¶`v.v)öaÛX™[Ù]]X™[Û\ÜÓ˜[YOH›X™[¶a¶)öaH6*6)öa¶ªOÛX™[[œ]Û\ÜÓ˜[YOHš[œ]ˆ˜[YO^ÜÙ][™ÜË˜Ø\™Ø˜[šß	ÉßHÛÚ[™ÙO^ÙOOœÙ]Ù][™ÜÊË‹‹œÙ][™ÜËØ\™Ø˜[šÎ™K\™Ù]˜[Y_J_KÏÙ]‚ˆ]X™[Û\ÜÓ˜[YOH›X™[¶a¶)öaH6-v)ö+v*6+v,ö)ö*ÛX™[[œ]Û\ÜÓ˜[YOHš[œ]ˆ˜[YO^ÜÙ][™ÜË˜Ø\™ÛİÛ™\Ÿ	ÉßHÛÚ[™ÙO^ÙOOœÙ]Ù][™ÜÊË‹‹œÙ][™ÜËØ\™ÛİÛ™\™K\™Ù]˜[Y_J_KÏÙ]‚ˆ]X™[Û\ÜÓ˜[YOH›X™[¶-6av)ö,vaÈ6ªv)ö,v*ÛX™[[œ]Û\ÜÓ˜[YOHš[œ]ˆ\H›ˆˆ˜[YO^ÜÙ][™ÜË˜Ø\™Û[X™\Ÿ	ÉßHÛÚ[™ÙO^ÙOOœÙ]Ù][™ÜÊË‹‹œÙ][™ÜËØ\™Û[X™\™K\™Ù]˜[Y_J_KÏÙ]‚ˆ]X™[Û\ÜÓ˜[YOH›X™[¶-6av)ö,vaÈ6-6*6)ÏÛX™[[œ]Û\ÜÓ˜[YOHš[œ]ˆ\H›ˆˆ˜[YO^ÜÙ][™ÜË˜Ø\™ÜÚX˜_	ÉßHÛÚ[™ÙO^ÙOOœÙ]Ù][™ÜÊË‹‹œÙ][™ÜËØ\™ÜÚX˜N™K\™Ù]˜[Y_J_KÏÙ]‚ˆ]X™[Û\ÜÓ˜[YOH›X™[¶avaöa6*ˆ6)ö,v,ö)öa6,v,öã6+È
6,ö)ö.v*ŠOÛX™[[œ]Û\ÜÓ˜[YOHš[œ]ˆ\OH›[X™\ˆˆZ[HŒHˆ˜[YO^ÜÙ][™ÜË˜Ø\™Ü™XÙZ\ÙXY[™WÚİ\œßHÛÚ[™ÙO^ÙOOœÙ]Ù][™ÜÊË‹‹œÙ][™ÜËØ\™Ü™XÙZ\ÙXY[™WÚİ\œÎŠÙK\™Ù]˜[Y_J_KÏÙ]]X™[Û\ÜÓ˜[YOH›X™[¶)öa6,¶)öaH6-6av)ö,vaÈ6o¶ã6«öã6,vãÛX™[[œ]\OH˜ÚXÚØ›ŞˆÚXÚÙY^ÜÙ][™ÜË˜Ø\™Ü™\]Z\™Wİ˜XÚÚ[™ÈOOY˜[Ù_HÛÚ[™ÙO^ÙOOœÙ]Ù][™ÜÊË‹‹œÙ][™ÜËØ\™Ü™\]Z\™Wİ˜XÚÚ[™Î™K\™Ù]˜ÚXÚÙYJ_KÏÙ]]X™[Û\ÜÓ˜[YOH›X™[¶)öa6,¶)öaH6av*6a6.ÛX™[[œ]\OH˜ÚXÚØ›ŞˆÚXÚÙY^ÜÙ][™ÜË˜Ø\™Ü™\]Z\™WØ[[İ[OOY˜[Ù_HÛÚ[™ÙO^ÙOOœÙ]Ù][™ÜÊË‹‹œÙ][™ÜËØ\™Ü™\]Z\™WØ[[İ[™K\™Ù]˜ÚXÚÙYJ_KÏÙ]]X™[Û\ÜÓ˜[YOH›X™[¶)öa6,¶)öaH6*¶)ö,vã6+ˆ6o¶,v+ö)ö+¶*ÛX™[[œ]\OH˜ÚXÚØ›ŞˆÚXÚÙY^ÜÙ][™ÜË˜Ø\™Ü™\]Z\™WÜZYØ]OOY˜[Ù_HÛÚ[™ÙO^ÙOOœÙ]Ù][™ÜÊË‹‹œÙ][™ÜËØ\™Ü™\]Z\™WÜZYØ]™K\™Ù]˜ÚXÚÙYJ_KÏÙ]]X™[Û\ÜÓ˜[YOH›X™[¶+v+ö)öªv*ö,H6+v+6aH6aö,H6`v)öã6a
PŠOÛX™[[œ]Û\ÜÓ˜[YOHš[œ]ˆ\OH›[X™\ˆˆZ[HŒHˆ˜[YO^ÜÙ][™ÜË›X^İ\ØYÛXŸLŸHÛÚ[™ÙO^ÙOOœÙ]Ù][™ÜÊË‹‹œÙ][™ÜËX^İ\ØYÛXŠÙK\™Ù]˜[Y_LŸJ_KÏÙ]]X™[Û\ÜÓ˜[YOH›X™[¶+v+ö)ö`¶a6)öav*¶ã6)ö,ˆ6o¶,6ã6,v-ÛX™[[œ]Û\ÜÓ˜[YOHš[œ]ˆ\OH›[X™\ˆˆZ[HŒŒˆX^HMHˆ˜[YO^ÜÙ][™ÜËœ]X[]WÛZ[—ÜØÛÜ™_M_HÛÚ[™ÙO^ÙOOœÙ]Ù][™ÜÊË‹‹œÙ][™ÜË]X[]WÛZ[—ÜØÛÜ™NŠÙK\™Ù]˜[Y_M_J_KÏÙ]]X™[Û\ÜÓ˜[YOH›X™[¶)öav*¶ã6)ö,ˆ6ªvã6`vã6*ˆ6ava¶)ö,ö*ÛX™[[œ]Û\ÜÓ˜[YOHš[œ]ˆ\OH›[X™\ˆˆZ[HLˆX^HMHˆ˜[YO^ÜÙ][™ÜËœ]X[]WÙÛÛÙÜØÛÜ™_ÌHÛÚ[™ÙO^ÙOOœÙ]Ù][™ÜÊË‹‹œÙ][™ÜË]X[]WÙÛÛÙÜØÛÜ™NŠÙK\™Ù]˜[Y_ÌJ_KÏÙ]]X™[Û\ÜÓ˜[YOH›X™[¶+v+ö)ö`¶a6.v,v-ˆ6*¶-vb6ã6,OÛX™[[œ]Û\ÜÓ˜[YOHš[œ]ˆ\OH›[X™\ˆˆZ[HÌˆ˜[YO^ÜÙ][™ÜËœ]X[]WÛZ[—İÚYLŒHÛÚ[™ÙO^ÙOOœÙ]Ù][™ÜÊË‹‹œÙ][™ÜË]X[]WÛZ[—İÚYŠÙK\™Ù]˜[Y_LŒJ_KÏÙ]]X™[Û\ÜÓ˜[YOH›X™[¶+v+ö)ö`¶a6)ö,v*¶`v)ö.H6*¶-vb6ã6,OÛX™[[œ]Û\ÜÓ˜[YOHš[œ]ˆ\OH›[X™\ˆˆZ[HLˆ˜[YO^ÜÙ][™ÜËœ]X[]WÛZ[—ÚZYÚHÛÚ[™ÙO^ÙOOœÙ]Ù][™ÜÊË‹‹œÙ][™ÜË]X[]WÛZ[—ÚZYÚŠÙK\™Ù]˜[Y_J_KÏÙ]]X™[Û\ÜÓ˜[YOH›X™[¶.v,v-ˆ6a¶,ö+¶aÈ6o¶,v+ö)ö,¶-8 #6-6+öaÏÛX™[[œ]Û\ÜÓ˜[YOHš[œ]ˆ\OH›[X™\ˆˆZ[HŒLŒˆX^HŒÌŒˆ˜[YO^ÜÙ][™ÜËœ›ØÙ\ÜÙYÛX^İÚYŒŒHÛÚ[™ÙO^ÙOOœÙ]Ù][™ÜÊË‹‹œÙ][™ÜË›ØÙ\ÜÙYÛX^İÚYŠÙK\™Ù]˜[Y_ŒŒJ_KÏÙ]]X™[Û\ÜÓ˜[YOH›X™[¶ªvã6`vã6*ˆ”QÈ6o¶,v+ö)ö,¶-8 #6-6+öaÏÛX™[[œ]Û\ÜÓ˜[YOHš[œ]ˆ\OH›[X™\ˆˆZ[HŒˆX^HMHˆ˜[YO^ÜÙ][™ÜËœ›ØÙ\ÜÙYÚœY×Ü]X[]_HÛÚ[™ÙO^ÙOOœÙ]Ù][™ÜÊË‹‹œÙ][™ÜË›ØÙ\ÜÙYÚœY×Ü]X[]NŠÙK\™Ù]˜[Y_J_KÏÙ]]X™[Û\ÜÓ˜[YOH›X™[¶ªva¶*¶,va6)ö+6*6)ö,vã6ªvã6`vã6*ÛX™[X™[Û\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\_O[œ]\OH˜ÚXÚØ›ŞˆÚXÚÙY^ÈH\Ù][™ÜËœ]X[]WÙ[™›Ü˜Ù_HÛÚ[™ÙO^ÙOOœÙ]Ù][™ÜÊË‹‹œÙ][™ÜË]X[]WÙ[™›Ü˜ÙN™K\™Ù]˜ÚXÚÙYJ_KÏ¶,v+È6+¶b6+öªv)ö,H6*¶-v)öb6ã6,H6-¶.vã6`v#6*¶)ö,v#6ªvax #6a¶b6,H6ã6)È6+ö)ö,v)öã6*6)ö,¶*¶)ö*6-6+öã6+ÏÛX™[Ù]‚ˆ]X™[Û\ÜÓ˜[YOH›X™[¶)ö,v,ö)öa6)ö.va6)öaˆ6+ö,v+¶b6)ö,ö*ˆ6+6+öã6+È6*6,v)öã6av+öã6,v)öaÛX™[X™[Û\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\_O[œ]\OH˜ÚXÚØ›ŞˆÚXÚÙY^ÜÙ][™ÜË››İYWØYZ[œÈOOY˜[Ù_HÛÚ[™ÙO^ÙOOœÙ]Ù][™ÜÊË‹‹œÙ][™ÜË›İYWØYZ[œÎ™K\™Ù]˜ÚXÚÙYJ_KÏ¶`v.v)öaÛX™[Ù]‚ˆ]X™[Û\ÜÓ˜[YOH›X™[¶aö-6+ö)ö,H6o¶ã6-6)ö,ˆ6o¶)öã6)öaˆ6avaöa6*ˆ
6,ö)ö.v*ŠOÛX™[[œ]Û\ÜÓ˜[YOHš[œ]ˆ\OH›[X™\ˆˆZ[HŒHˆX^HŒMˆ˜[YO^ÜÙ][™ÜËœÛWİØ\›š[™×Úİ\œßHÛÚ[™ÙO^ÙOOœÙ]Ù][™ÜÊË‹‹œÙ][™ÜËÛWİØ\›š[™×Úİ\œÎŠÙK\™Ù]˜[Y_J_KÏÙ]‚ˆ]X™[Û\ÜÓ˜[YOH›X™[¶-6a¶)ö,öaÈ6ªv)ö,v*6,v)öaˆ6av+öã6,H6+ö,vã6)ö`v*¸ #6ªva¶a¶+öaÈ6)ö.va6)öaÛX™[[œ]Û\ÜÓ˜[YOHš[œ]ˆ\H›ˆˆXÙZÛ\H¶av*ö)öaˆKK8 %6+¶)öa6ã6ã6.va¶ã6aöavaÈ6av+öã6,v)öaˆˆ˜[YO^ÊÙ][™ÜË››İYšXØ][Û—ØYZ[—İ\Ù\—ÚYß×JKš›Ú[Š	Ë	Ê_HÛÚ[™ÙO^ÙOOœÙ]Ù][™ÜÊË‹‹œÙ][™ÜË›İYšXØ][Û—ØYZ[—İ\Ù\—ÚYÎ™K\™Ù]˜[YKœÜ]
	Ë	ÊK›X\
OŠŞš[J
JK™š[\Š›ÛÛX[Š_J_KÏÙ]‚ˆ]X™[Û\ÜÓ˜[YOH›X™[¶*¶b6-¶ã6+v)ö*ˆ6ªv)ö,v*¸ #6*6aø #6ªv)ö,v*ÛX™[^\™XHÛ\ÜÓ˜[YOHš[œ]ˆ˜[YO^ÜÙ][™ÜË˜Ø\™Ù\ØÜš\[ÛŸ	ÉßHÛÚ[™ÙO^ÙOOœÙ]Ù][™ÜÊË‹‹œÙ][™ÜËØ\™Ù\ØÜš\[Û™K\™Ù]˜[Y_J_KÏÙ]‚ˆÙ]‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\ŒLX\™Ú[•ÜŒMŸ_O]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^ÜØ]™TÙ][™ÜßO¶,6+¶ã6,vaÈ6*¶a¶.6ã6av)ö*Ø]ÛÜØ]™Y	‰Ü[ˆİ[O^ŞØÛÛÜ‰İ˜\ŠK[ÚÊIß_O¸§$È6,6+¶ã6,vaÈ6-6+ÏÜÜ[ŸOÙ]‚ˆÙ]ŸBˆÜXÚÉ‰]ˆÛ\ÜÓ˜[YOH›[Ù[X™ÈˆÛÛXÚÏ^Ê
OOÜÙ]XÚÊ[
NÜÙ]]Z[
[
__O]ˆÛ\ÜÓ˜[YOH›[Ù[ˆİ[O^ŞÛX^ÚYŒLX^ZYÚ‰ÎLš	Ëİ™\™›İÖN‰Ø]]Éß_HÛÛXÚÏ^ÙOO™KœİÜ›ÜYØ][ÛŠ
_O‚ˆÈY]Z[Ï]ˆİ[O^ŞÜY[™ÎŒÌ^[YÛ‰ØÙ[\‰ß_O¶+ö,H6+v)öa6+ö,vã6)ö`v*ˆ6+6,¶)¶ã6)ö*¸ )Ù]‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÚ\İYPÛÛ[‰ÜÜXÙKX™]ÙY[‰ËØ\ŒL_OÏÙ]Z[œ™\]Y\İİ\Wİ]_H8 %Ù]Z[˜XÚÚ[™×ØÛÙ_OÚÏ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^Ê
OOÜÙ]XÚÊ[
NÜÙ]]Z[
[
__O¶*6,ö*¶aØ]ÛÙ]‚ˆ]ˆÛ\ÜÓ˜[YOH™ÜšYˆ]ˆÛ\ÜÓ˜[YOHœ[™[¶b6-¶.vã6*ˆ6+ö,v+¶b6)ö,ö*ØˆÔÕUTÖÙ]Z[œİ]\×_]Z[œİ]\ßOœ‹Ï¶b6-¶.vã6*ˆ6o¶,v+ö)ö+¶*ØˆÔVVÙ]Z[œ^[Y[Üİ]\×_]Z[œ^[Y[Üİ]\ßOœ‹Ï¶av*6a6.ØˆÛ[Û™^J]Z[˜[[İ[
_Oœ‹Ï¶*¶)ö,vã6+ØˆÙ˜Q]J]Z[˜Ü™X]YØ]
_Oœ‹Ï¶avaöa6*ØˆÙ]Z[™YWØ]Ù˜Q]J]Z[™YWØ]
N‰ø %	ß^Ù]Z[˜YZ[—Û›İI‰œ‹Ï¶(¶+¶,vã6aˆ6ã6)ö+ö+ö)ö-6*ˆ6av+öã6,NØˆÙ]Z[˜YZ[—Û›İ_OÏŸOÙ]]ˆÛ\ÜÓ˜[YOHœ[™[¶)ö-öa6)ö.v)ö*ˆ6`v,vaOØ™Hİ[O^ŞİÚ]TÜXÙN‰Ü™K]Ü˜\	Ë\™Xİ[Û‰Û‰Ë^[YÛ‰ÛY	Ë›ÛÚ^™NŒLŸ_OÒ”ÓÓ‹œİš[™ÚYJ]Z[™›Ü›WÙ]_ßK[Š_OÜ™OÙ]Ù]‚ˆÏ¶av+ö)ö,vªH6)ö,v,ö)öa6ãÚÏ]ˆİ[O^ŞÙ\Ü^N‰ÙÜšY	ËÜšY[\]PÛÛ[[œÎ‰Ü™\X]
]]ËYš]Z[›X^
NYœŠJIËØ\ŒL_OÊ]Z[™š[\ß×JK›X\
OHÙ^O^Ù‹šYH™Y^Ùš[U\›
Š_H\™Ù]H—Ø›[šÈˆÛ\ÜÓ˜[YOHœ[™[ˆİ[O^ŞÙ\Ü^N‰Ø›ØÚÉË^XÛÜ˜][Û‰Û›Û™IËÛÛÜ‰Ú[š\š]	ß_OÔİš[™Ê‹›Z[YWİ\_	ÉÊKœİ\ÕÚ]
	Ú[XYÙKÉÊOÏ[YÈØY[™ÏH›^HˆXÛÙ[™ÏH˜\Ş[˜ÈˆÜ˜Ï^İ[X•\›
Š_Hİ[O^ŞİÚY‰ÌL	IËZYÚŒMLØš™Xİš]‰ØÛÛZ[‰Ë›Ü™\”˜Y]\Î˜XÚÙÜ›İ[™‰ÈÙYYIß_KÏ]ˆİ[O^ŞÚZYÚŒML\Ü^N‰ÙÜšY	ËXÙR][\Î‰ØÙ[\‰Ë›ÛÚ^™N_O¼'äáÙ]ŸOÑĞÖÙ‹™Øİ[Y[İ\W_‹™Øİ[Y[İ\_OØ]ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒL__OÙ˜JX]œ›İ[™

‹™š[WÜÚ^™_
KÌL
J_HĞÙ]Ù‹œ]X[]WÜØÛÜ™HO[[	‰]ˆİ[O^ŞÙ›ÛÚ^™NŒLKÛÛÜ“[X™\Š‹œ]X[]WÜØÛÜ™JOMÌÉİ˜\ŠK[ÚÊIÎ“[X™\Š‹œ]X[]WÜØÛÜ™JOMOÉÈØM˜Œ	Î‰İ˜\ŠKY[™Ù\ŠIß_O¶ªvã6`vã6*ˆÙ˜J‹œ]X[]WÜØÛÜ™J_H6)ö,ˆ6ìvì6ìÙ]Ÿ^Ù‹œ]X[]WÛY]I‰]Z[Èİ[O^ŞÙ›ÛÚ^™NŒLKX\™Ú[•Ü__Oİ[[X\O¶+6,¶)¶ã6)ö*ˆ6ªva¶*¶,va6ªvã6`vã6*Üİ[[X\OÊ

OOÛ]O^ßNİ^ÜO]\[Ùˆ‹œ]X[]WÛY]OOOIÜİš[™ÉÏÒ”ÓÓ‹œ\œÙJ‹œ]X[]WÛY]JN™‹œ]X[]WÛY]_ß_XØ]Ú
Ê^ÜO^ß_\™]\›ˆ]ˆİ[O^ŞÛ[™RZYÚŒKK\™Xİ[Û‰Ü	Ë^[YÛ‰ÜšYÚ	ß_O]¶)ö*6.v)ö+ÎˆÙ˜JKÚY
_H0åÈÙ˜JKšZYÚ
_OÙ]]¶,vb6-6a¶)öã6ãˆÙ˜JK˜œšYÚ™\ÜÏÏÉø %	Ê_OÙ]]¶ªva¶*¶,v)ö,ö*ˆÙ˜JK˜ÛÛ˜\İÏÉø %	Ê_OÙ]]¶b6-¶b6+NˆÙ˜JKœÚ\œ™\ÜÏÏÉø %	Ê_OÙ]]¶*6)ö,¶*¶)ö*6a¶b6,NˆÙ˜JK™Û\™WÜ\˜Ù[ÏÌ
_vjÙ]]¶,ö)öã6aÈ6-6+öã6+ÎˆÙ˜JK™\š×Ü\˜Ù[ÏÌ
_vjÙ]]¶ava¶*6.NˆÙ‹œÛİ\˜ÙWİ\OOOIØØ[Y\˜IÏÉö+öb6,v*6ã6a‰Î™‹œÛİ\˜ÙWİ\OOOIÛXœ˜\IÏÉö«ö)öa6,vã	Î‰öa¶)öav-6+¶-IßOÙ]ÜK›ZÙ[WÜØÜ™Y[œÚİ	‰]ˆİ[O^ŞØÛÛÜ‰İ˜\ŠKY[™Ù\ŠIß_O¶)ö+v*¶av)öa6)ö,öªv,vã6a¸ #6-6)ö*Ù]Ÿ^ÊKØ\›š[™Üß×JK›X\

ËJOO]ˆÙ^O^Ú_Hİ[O^ŞØÛÛÜ‰ÈØM˜Œ	ß_O¸ (ˆİßOÙ]Š_OÙ]ŸJJ
_OÙ]Z[ÏŸ^Ù‹›ÜšYÚ[˜[Ü]	‰]ˆİ[O^ŞÙ\Ü^N‰Ù›^	ËØ\‹X\™Ú[•ÜŸ_OH™Y^ÉËÉÊÔİš[™Ê‹›ÜšYÚ[˜[Ü]
Kœ™\XÙJ×—ÊËË	ÉÊ_H\™Ù]H—Ø›[šÈˆÛ\ÜÓ˜[YOH˜ˆ¶a¶,ö+¶aÈ6)ö-va6ãØOH™Y^Ùš[U\›
Š_H\™Ù]H—Ø›[šÈˆÛ\ÜÓ˜[YOH˜ˆ¶a¶,ö+¶aÈ6o¶,v+ö)ö,¶-8 #6-6+öaÏØOÙ]ŸOØOŠ_OÙ]‚ˆÈİ[O^ŞÛX\™Ú[•ÜŒN_O¶o¶,v+ö)ö+¶*¸ #6aö)ÏÚÏÊ]Z[œ^[Y[ß×JK›X\
O]ˆÙ^O^ÜšYHÛ\ÜÓ˜[YOHœ[™[Ü›Y]ÙOOIØ˜[WİØ[]	ÏÉöªvã6`H6o¶b6a6*6a6aÉÎ‰öªv)ö,v*¸ #6*6aø #6ªv)ö,v*‰ßOØˆ8 %Û[Û™^J˜[[İ[
_H8 %ÔVVÜœİ]\×_œİ]\ß^Ü˜XÚÚ[™×ØÛÙI‰Ü[ˆ0­È6o¶ã6«öã6,vãˆÜ˜XÚÚ[™×ØÛÙ_OÜÜ[Ÿ^Ü™XÛ\™YØ[[İ[O[[	‰Ü[ˆ0­È6av*6a6.ˆ6)ö.va6)öavãˆÛ[Û™^J™XÛ\™YØ[[İ[
_OÜÜ[Ÿ^ÜœZYØ]	‰Ü[ˆ0­È6,¶av)öaˆ6o¶,v+ö)ö+¶*ˆÙ˜Q]JœZYØ]
_OÜÜ[Ÿ^Ü˜˜[š×Û˜[YI‰Ü[ˆ0­È6*6)öa¶ªH6av*6+ö(ÎˆÜ˜˜[š×Û˜[Y_OÜÜ[Ÿ^Üœ™XÙZ\Ùš[WÜ]	‰]H™Y^ÉËÉÊÜœ™XÙZ\Ùš[WÜ]œ™\XÙJ×—ÊËË	ÉÊ_H\™Ù]H—Ø›[šÈ¶av-6)öaö+öaÈ6,v,öã6+ÏØOÙ]Ÿ^Ü›Y]ÙOOIØØ\™İ×ØØ\™	É‰œœİ]\ÏOOIÜ[™[™ÉÉ‰]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\X\™Ú[•Ü_O]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^Ê
OOœ™]šY]Ô^J	Ø\›İ™IÊ_O¶*¶(öã6ã6+È6o¶,v+ö)ö+¶*Ø]Û]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^Ê
OOœ™]šY]Ô^J	Ü™Z™Xİ	Ê_O¶,v+È6o¶,v+ö)ö+¶*Ø]ÛÙ]ŸOÙ]Š_BˆÈİ[O^ŞÛX\™Ú[•ÜŒN_O¶)ö`¶+ö)öaH6av+öã6,vã6*¶ãÚÏ^\™XHÛ\ÜÓ˜[YOHš[œ]ˆXÙZÛ\H¶ã6)ö+ö+ö)ö-6*ˆ6ã6)È6*¶b6-¶ã6+H6)ö-va6)ö+v)ö*ˆˆ˜[YO^Û›İ_HÛÚ[™ÙO^ÙOOœÙ]›İJK\™Ù]˜[YJ_Hİ[O^ŞÛZ[’ZYÚ_KÏ‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\Ë›^Ü˜\‰İÜ˜\	ËX\™Ú[•ÜŒL_O]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^ØÛÜœ™Xİ[ÛŸO¶+ö,v+¶b6)ö,ö*ˆ6)ö-va6)ö+OØ]Û]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^Ê
OO˜Ú[™ÙTİ]\Ê	Ø\›İ™Y	Ê_O¶*¶(öã6ã6+È6+ö,v+¶b6)ö,ö*Ø]Û]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^Ê
OO˜Ú[™ÙTİ]\Ê	Ü™Z™XİY	Ê_O¶,v+È6+ö,v+¶b6)ö,ö*Ø]Û]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ê
OO˜Ú[™ÙTİ]\Ê	ØÛÛ\]Y	Ê_O¶*ö*6*ˆ6*¶ªvavã6aØ]Û]ÛˆÛ\ÜÓ˜[YOH˜ˆˆİ[O^ŞÛX\™Ú[’[›[™Tİ\‰Ø]]Éß_HÛÛXÚÏ^Ù[]T™\]Y\İO¶+v,6`H6+ö,v+¶b6)ö,ö*Ø]ÛÙ]‚ˆ]ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒLKX\™Ú[•Üß_O¶*6,v)öã6,v+È6+ö,v+¶b6)ö,ö*¶#6a¶b6-6*¶aˆ6.va6*ˆ6+ö,H6ªv)ö+ö,H6*6)öa6)È6)öa6,¶)öavã6)ö,ö*‹Ù]‚ˆÈİ[O^ŞÛX\™Ú[•ÜŒN_O¶*¶)ö,vã6+¶¡¶aÏÚÏ]Ê]Z[›ÙÜß×JK›X\

JOO]ˆÙ^O^Ú_Hİ[O^ŞÜY[™Î‰Î	Ë›Ü™\›İÛN‰Ì\ÛÛY˜\ŠK[[™JIß_OÛ\Ù\—Û˜[Y_	ö,ö)öav)öa¶aÉßNØˆÛ™\ØÜš\[ÛŸ˜Xİ[ÛŸOÜ[ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÛX\™Ú[’[›[™Tİ\›ÛÚ^™NŒL__OÙ˜Q]J˜Ü™X]YØ]
_OÜÜ[Ù]Š_OÙ]‚ˆÏŸBˆÙ]Ù]ŸBˆÙ]ÂŸB‚‚˜ÛÛœİ“SÓ•ÏVÉÉË	ö`v,vb6,v+öã6a‰Ë	ö)ö,v+öã6*6aö-6*‰Ë	ö+¶,v+ö)ö+ÉË	ö*¶ã6,IË	öav,v+ö)ö+ÉË	ö-6aö,vã6b6,IË	öavaö,IË	ö(¶*6)öa‰Ë	ö(¶,6,IË	ö+öã	Ë	ö*6aöava‰Ë	ö)ö,ö`va¶+É×NÂ™[˜İ[Ûˆš]™\”Ù\šXÙT™\Ü

^ÂˆÛÛœİÛšYÙ]šYO]\ÙTİ]J	ÉÊNÈÛÛœİŞYX\‹Ù]YX\—O]\ÙTİ]JMJNÈÛÛœİÙ]KÙ]]WO]\ÙTİ]J[
NÈÛÛœİÛ[ÛÙ][ÛO]\ÙTİ]J
NÈÛÛœİÛ›İXÙ\ËÙ]›İXÙ\×O]\ÙTİ]J[
NÈÛÛœİÛ\ÙËÙ]\Ù×O]\ÙTİ]J	ÉÊNÂˆÛÛœİÙX\˜ÚX\Ş[˜Ê
OOÜÙ]\ÙÊ	ÉÊNÜÙ][Û

Nİ^ØÛÛœİØK—OX]ØZ]›ÛZ\ÙK˜[
Ù‹™š]™\”\™›Ü›X[˜ÙJšYYX\ŠK‹™š]™\“›İXÙ\ÊšY
WJNÜÙ]]JJNÜÙ]›İXÙ\ÊŠNßXØ]Ú
J^ÜÙ]\ÙÊK›Y\ÜØYÙJ__NÂˆÛÛœİ[X\Ş[˜ÊY
OOÚYŠXÛÛ™š\›J	ö)öã6aˆ6*¶,6ªv,H6*6aø #6-vb6,v*ˆ6`vã6,¶ã6ªvã6b6.¶ã6,v`¶)ö*6a8 #6*6)ö,¶«ö-6*ˆ6+v,6`H6-6b6+ö'ÉÊJ\™]\›İ^Ø]ØZ]‹™[]Qš]™\“›İXÙJY
NÜÙ]›İXÙ\Ê]ØZ]‹™š]™\“›İXÙ\ÊšY
JNÜÙ]\ÙÊ	ö*¶,6ªv,H6+v,6`H6-6+Ë‰Ê_XØ]Ú
J^ÜÙ]\ÙÊK›Y\ÜØYÙJ__NÂˆÛÛœİš[™\ÜJ
OOÚ[™İËœš[

NÂˆÛÛœİ^Ü›İXÙ\ÏJ
OOİ^ØÛÛœİ›İÜÏJ›İXÙ\ÏËœ›İÜß×JK›X\
OŠÉö*¶)ö,vã6+‰Î˜Ü™X]YØ]	ÉË	öa¶b6.IÎœ™X\ÛÛŸ	ø %	Ë	ö)öb6a6b6ã6*‰Îœš[Üš]_	ø %	Ë	ö-6,v+IÎ˜›Ù_	ø %	Ë	ö*ö*6*¸ #6ªva¶a¶+öaÉÎœ™XÛÜ™\—Û˜[Y_	ø %	ßJJNÙ^ÜŞ
›İÜË	ö*¶,6ªv,v)ö*‰Ëš]™\‹[›İXÙ\ËIÛšYKŞ
_XØ]Ú
J^ÜÙ]\ÙÊK›Y\ÜØYÙJ__NÂˆÛÛœİ^Ü[›X[J
OOİ^ØÛÛœİ›İÜÏR“SÓ•ËœÛXÙJJK›X\

˜[YKJOOŠÉöav)öaÉÎ›˜[YK	ö*¶.v+ö)ö+È6,ö,vb6ã6,ÈÈ6*ö*6*ˆ6+v-¶b6,IÎ“[X™\Š]OË›[ÛÏË–ÚJÌW_
_JJNÜ›İÜËœ\Ú
Éöav)öaÉÎ‰ö+6av.H6ªva	Ë	ö*¶.v+ö)ö+È6,ö,vb6ã6,ÈÈ6*ö*6*ˆ6+v-¶b6,IÎ“[X™\Š]OËİ[
_JNÙ^ÜŞ
›İÜË	ö.vava6ªv,v+È6,ö)öa6ã6)öa¶aÉËš]™\‹\\™›Ü›X[˜ÙKIÛšYKIŞYX\ŸKŞ
_XØ]Ú
J^ÜÙ]\ÙÊK›Y\ÜØYÙJ__NÂˆÛÛœİ^Ü[ÛJ
OOİ^ÚYŠ[[Û
]›İÈ™]È\œ›ÜŠ	ö)ö*6*¶+ö)È6ã6ªH6av)öaÈ6,v)È6)öa¶*¶+¶)ö*6ªva¶ã6+ÉÊNØÛÛœİ›İÜÏJ]OË™]Z[ÏË–Û[Û_×JK›X\
OŠÉö*¶)ö,vã6+ˆ6-6av,öã	Îš™]_	ÉË	ö,¶av)öaˆ6b6,vb6+ÉÎ˜Ü™X]YØ]	ÉË	ö,¶av)öaˆ6+¶,vb6+	Î™^]Ø]	ö*6)ö,‰Ë	öav+ö*ˆ
6+ö`¶ã6`¶aÊIÎ“[X™\Š™\˜][Û—ÛZ[]\ß
K	öªv+È6+¶-ÉÎ›[™WØÛÙ_	ø %	Ë	öav*6+ö(ÉÎ›ÜšYÚ[Ÿ	ø %	Ë	öav`¶-v+ÉÎ™\İ[˜][ÛŸ	ø %	Ë	ö*ö*6*¸ #6ªva¶a¶+öaÉÎœ™XÛÜ™\—Û˜[Y_	ø %	ßJJNÙ^ÜŞ
›İÜË6,vã6,ˆ	Ò“SÓ•ÖÛ[Û_Xš]™\‹[[ÛIÛšYKIŞYX\ŸKIÔİš[™Ê[Û
KœYİ\
‹	Ì	Ê_KŞ
_XØ]Ú
J^ÜÙ]\ÙÊK›Y\ÜØYÙJ__NÂˆ™]\›ˆ]ˆÛ\ÜÓ˜[YOHœ[™[YZ[‹]ÛÜšÜÜXÙK\YÙH]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\›^Ü˜\‰İÜ˜\	Ë[YÛ’][\Î‰Ù[™	ß_O]X™[Û\ÜÓ˜[YOH›X™[¶ªv+È6ava6ã6*¶)öªv,öã6,v)öaÛX™[[œ]Û\ÜÓ˜[YOHš[œ]ˆX^[™İHŒLˆ˜[YO^ÛšYHÛÚ[™ÙO^ÙOOœÙ]šY
K\™Ù]˜[YKœ™\XÙJ×ÙË	ÉÊKœÛXÙJL
J_KÏÙ]]X™[Û\ÜÓ˜[YOH›X™[¶,ö)öa6-6av,öãÛX™[[œ]Û\ÜÓ˜[YOHš[œ]ˆİ[O^ŞİÚYŒLL_H˜[YO^ŞYX\ŸHÛÚ[™ÙO^ÙOOœÙ]YX\Š
ÙK\™Ù]˜[Y_MJ_KÏÙ]]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^ÜÙX\˜ÚO¶+6,ö*¶+6b6b6*¶aöã6aÈ6«ö,¶)ö,v-Ø]ÛÙ]I‰]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^Üš[™\ÜO¶¡¶)öoˆÈØ]ÛŸ^Ù]I‰]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ù^Ü[›X[O¶+¶,vb6+6ã^Ù[6.vava6ªv,v+È6,ö)öa6ã6)öa¶aÏØ]ÛŸ^Û›İXÙ\É‰]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ù^Ü›İXÙ\ßO¶+¶,vb6+6ã^Ù[6*¶,6ªv,v)ö*Ø]ÛŸOÙ]Û\ÙÉ‰İ[O^ŞØÛÛÜ›\ÙËš[˜ÛY\Ê	ö+v,6`H6-6+ÉÊOÉİ˜\ŠK[ÚÊIÎ‰İ˜\ŠKY[™Ù\ŠIß_OÛ\ÙßOÜŸBˆÙ]I‰Èİ[O^ŞÛX\™Ú[•ÜŒN_O¶«ö,¶)ö,v-6.vava6ªv,v+ÈÙ]K™š]™\‹™š\œİÛ˜[Y_HÙ]K™š]™\‹›\İÛ˜[Y_OÚÏ]ˆÛ\ÜÓ˜[YOH™ÜšYØ\™ÈÒ“SÓ•ËœÛXÙJJK›X\

˜[YKJOOØÛÛœİOZJÌKS[X™\Š]K›[ÛÖÛW_
NÜ™]\›ˆ]ÛˆÙ^O^Û_HÛ\ÜÓ˜[YOH˜Ø\™ˆİ[O^ŞØİ\œÛÜ‰ÜÚ[\‰Ë^[YÛ‰ØÙ[\‰Ëİ][™N›[ÛOO[OÉÌœÛÛY˜\ŠKXœ˜[™
IÎ‰Û›Û™Iß_HÛÛXÚÏ^Ê
OOœÙ][Û
J_OÛ˜[Y_OØ]ˆİ[O^ŞÙ›ÛÚ^™NŒ‹ÛÛÜ‰İ˜\ŠKXœ˜[™
IËX\™Ú[•Ü_OÙ˜JŠ_OÙ]ÛX[¶,ö,vb6ã6,ÈÈ6*ö*6*ˆ6+v-¶b6,OÜÛX[Ø]ÛŸJ_OÙ]Û[ÛŒ	‰]ˆİ[O^ŞÛX\™Ú[•ÜŒN_O]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÚ\İYPÛÛ[‰ÜÜXÙKX™]ÙY[‰ËØ\›^Ü˜\‰İÜ˜\	ß_OÏ¶,vã6,ˆ6«ö,¶)ö,v-Ò“SÓ•ÖÛ[Û_OÚÏ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ù^Ü[ÛO¶+¶,vb6+6ã^Ù[6,vã6,ˆ6b6,vb6+È6b6+¶,vb6+6av)öaÏØ]ÛÙ]X›OXY¶*¶)ö,vã6+İ¶b6,vb6+Ïİ¶+¶,vb6+İ¶av+ö*İ¶+¶-Ïİ¶*ö*6*¸ #6ªva¶a¶+öaÏİİİXY›ÙOÊ]K™]Z[ÖÛ[Û_×JK›X\
OˆÙ^O^ŞšYOÙ˜Jš™]J_OİÙ˜Q]J˜Ü™X]YØ]
_OİŞ™^]Ø]Ù˜Q]J™^]Ø]
N‰ö*6)ö,‰ßOİÙ˜J™\˜][Û—ÛZ[]\ß
_H6+ö`¶ã6`¶aÏİŞ›[™WØÛÙ_	ø %	ßHŞ›ÜšYÚ[‰‰™\İ[˜][ÛØ
	Ş›ÜšYÚ[Ÿx $ÉŞ™\İ[˜][ÛŸJX‰ÉßOİŞœ™XÛÜ™\—Û˜[Y_	ø %	ßOİİŠ_Oİ›ÙOİX›OÙ]ŸOÏŸBˆÛ›İXÙ\É‰]ˆİ[O^ŞÛX\™Ú[•ÜŒ_OÏ¶*¶,6ªv,v)ö*ˆ6*ö*6*¸ #6-6+öaÈ
Ù˜J›İXÙ\Ëİ[
_JOÚÏX›OXY¶*¶)ö,vã6+İ¶a¶b6.Oİ¶)öb6a6b6ã6*İ¶-6,v+Oİ¶*ö*6*¸ #6ªva¶a¶+öaÏİ¶.vava6ã6)ö*İİİXY›ÙOÛ›İXÙ\Ëœ›İÜË›X\
OˆÙ^O^ŞšYOÙ˜Q]J˜Ü™X]YØ]
_OİŞœ™X\ÛÛŸ	ø %	ßOİŞœš[Üš]_	ø %	ßOİŞ˜›Ù_	ø %	ßOİŞœ™XÛÜ™\—Û˜[Y_	ø %	ßOİ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^Ê
OO™[
šY
_O¶+v,6`H6+ö)ö)¶avãØ]ÛİİŠ_Oİ›ÙOİX›OÙ]ŸBˆÙ]ÂŸB‚™[˜İ[Ûˆ˜Q˜JŠ^Ü™]\›ˆİš[™ÊÏÉÉÊKœ™\XÙJÖÌNWKÙËO‰öì6ìvì¶ìöí6íví¶íöî6îIÖÙJNßB™[˜İ[Ûˆ˜Q\ØÊŠ^Ü™]\›ˆİš[™ÊÏÉÉÊKœ™\XÙJÖÉˆ‰×KÙËOOŠÉÉ‰Î‰É˜[\ÉË	Ï	Î‰É›ÉË	Ï‰Î‰É™İÉË	È‰Î‰Éœ][İÉË‰È‰ÉˆÌÎNÉßVÛWJJNßB˜ÛÛœİWĞĞT—ÔÕÔÏVÖÉØØ\—Ùœ›Û	Ë	ö+6a6b6ã6+¶b6+ö,vb	×KÉØØ\—Ø˜XÚÉË	öo¶-6*ˆ6+¶b6+ö,vb	×KÉØØ\—ÜšYÚ	Ë	ö,öav*ˆ6,v)ö,ö*ˆ6+¶b6+ö,vb	×KÉØØ\—ÛY	Ë	ö,öav*ˆ6¡¶oˆ6+¶b6+ö,vb	×KÉÛXÙ[œÙWÙœ›Û	Ë	ö,vb6ã6«öb6)öaöã6a¶)öavaÉ×KÉÛXÙ[œÙWØ˜XÚÉË	öo¶-6*ˆ6«öb6)öaöã6a¶)öavaÉ×KÉİ™ZXÛWØØ\™Ùœ›Û	Ë	ö,vb6ã6ªv)ö,v*ˆ6+¶b6+ö,vb	×KÉİ™ZXÛWØØ\™Ø˜XÚÉË	öo¶-6*ˆ6ªv)ö,v*ˆ6+¶b6+ö,vb	×KÉİXÚšXØ[Ú[œÜXİ[Û‰Ë	öav.v)öã6a¶aÈ6`va¶ã	×KÉÚ[œİ\˜[˜ÙIË	ö*6ã6avaø #6a¶)öavaÉ×KÉÙÜ™Y[—ØØ\™	Ë	ö*6,v«È6,ö*6,‰×WNÂ˜ÛÛœİWÓSÕÔ—ÔÕÔÏVÖÉÛ[İÜ—Ùœ›Û	Ë	ö+6a6b6ã6avb6*¶b6,v,öã6ªva6*‰×KÉÛ[İÜ—Ø˜XÚÉË	öo¶-6*ˆ6avb6*¶b6,v,öã6ªva6*‰×KÉÛ[İÜ—ÜšYÚ	Ë	ö,öav*ˆ6,v)ö,ö*ˆ6avb6*¶b6,v,öã6ªva6*‰×KÉÛ[İÜ—ÛY	Ë	ö,öav*ˆ6¡¶oˆ6avb6*¶b6,v,öã6ªva6*‰×KÉÛ[İÜ—ØØ\™Ùœ›Û	Ë	öªv)ö,v*ˆ6avb6*¶b6,v,öã6ªva6*‰×KÉÛ[İÜ—ØØ\™Ø˜XÚÉË	öo¶-6*ˆ6ªv)ö,v*ˆ6avb6*¶b6,v,öã6ªva6*‰×KÉÙÜ™Y[—ØØ\™	Ë	ö*6,v«È6,ö*6,‰×KÉÚ[œİ\˜[˜ÙIË	ö*6ã6avaø #6a¶)öavaÉ×KÉÛXÙ[œÙWÙœ›Û	Ë	ö,vb6ã6«öb6)öaöã6a¶)öavaÉ×KÉÛXÙ[œÙWØ˜XÚÉË	öo¶-6*ˆ6«öb6)öaöã6a¶)öavaÉ×WNÂ˜ÛÛœİWĞĞT—ĞÒPÒÔÏVÖÉÚY[]IË	ö*¶-ö*6ã6`ˆ6av-6+¶-v)ö*ˆ6+¶b6+ö,vb6*6)È6av+ö)ö,vªI×KÉÜ]IË	ö-v+v*ˆ6o¶a6)öªH6+¶b6+ö,vb	×KÉÛXÙ[œÙIË	ö-v+v*ˆ6«öb6)öaöã6a¶)öavaÈ6b6*¶)ö,vã6+ˆ6)ö.v*¶*6)ö,I×KÉÚ[œİ\˜[˜ÙIË	ö-v+v*ˆ6*6ã6avaÈ6-6+¶-H6*ö)öa6*È6b6*¶)ö,vã6+ˆ6)ö.v*¶*6)ö,I×KÉİXÚšXØ[	Ë	ö-v+v*ˆ6av.v)öã6a¶aÈ6`va¶ã6b6*¶)ö,vã6+ˆ6)ö.v*¶*6)ö,I×KÉÜİÜÉË	ö-v+v*ˆ6¡¶aö)ö,H6-ö,v`H6+¶b6+ö,vb6b6*¶-v)öb6ã6,H6av+ö)ö,vªI×KÉÙ\]Z\Y[	Ë	ö¡¶,v)ö.¸ #6«ö,v+ö)öa¶#6«ö,vav)öã6-6#6,ö,vav)öã6-6b6(¶avo¶a6ã8 #6`v)öã6,I×KÉÛ[X™\œÉË	ö-v+v*ˆ6-6av)ö,vaÈ6-6)ö,öã6#6avb6*¶b6,H6b’S‰×WNÂ˜ÛÛœİWÓSÕÔ—ĞÒPÒÔÏVÖÉÚY[]IË	ö*¶-ö*6ã6`ˆ6av-6+¶-v)ö*ˆ6avb6*¶b6,v,öã6ªva6*ˆ6*6)È6av+ö)ö,vªI×KÉÜ]IË	ö-v+v*ˆ6o¶a6)öªH6avb6*¶b6,v,öã6ªva6*‰×KÉÛXÙ[œÙIË	ö-v+v*ˆ6«öb6)öaöã6a¶)öavaÈ6b6*¶)ö,vã6+ˆ6)ö.v*¶*6)ö,I×KÉÚ[œİ\˜[˜ÙIË	ö-v+v*ˆ6*6ã6avaÈ6-6+¶-H6*ö)öa6*È6b6*¶)ö,vã6+ˆ6)ö.v*¶*6)ö,I×KÉÜİÜÉË	ö-v+v*ˆ6¡¶aö)ö,H6-ö,v`H6avb6*¶b6,v,öã6ªva6*ˆ6b6*¶-v)öb6ã6,H6av+ö)ö,vªI×KÉÛ[X™\œÉË	ö-v+v*ˆ6-6av)ö,vaÈ6avb6*¶b6,v#6*¶a¶aËö-6)ö,öã6b6,öã6,ö*¶aH6avb6*¶b6,I×WNÂ™[˜İ[Ûˆ˜T]JŠ^Ü™]\›ˆË˜\ÜÙ]İ\OOOIÛ[İÜ˜ŞXÛIÏØ	Ü‹›[İÜ˜ŞXÛWÜ]WİÜ	ÉßHÈ	Ü‹›[İÜ˜ŞXÛWÜ]WØ›İÛ_	ÉßXš[J
N˜	ÜËœ]WÜ\ÜšYÚ	ÉßH	ÜËœ]WÛ]\Ÿ	ÉßH	ÜËœ]WÜ\ÛY	ÉßH6)öã6,v)öaˆ	ÜËœ]WÚ\˜[Ÿ	ÉßXœ™\XÙJ×ÊËÙË	È	ÊKš[J
NßB™[˜İ[ÛˆT]JØ\ÜÙ]J^ÂˆYŠX\ÜÙ]
\™]\›ˆ[ÂˆÛÛœİ[İÜX\ÜÙ]˜\ÜÙ]İ\OOOIÛ[İÜ˜ŞXÛIÎÂˆÛÛœİYÚ]]Oœ˜Q˜JŸ	ø %	ÊNÂˆ™]\›ˆÜ[ˆ\H›ˆˆÛ\ÜÓ˜[YO^ÉÜ˜K[XÙ[œÙK\]H	ÊÊ[İÜÉÜ˜K[XÙ[œÙK\]K[[İÜ‰Î‰Ü˜K[XÙ[œÙK\]KXØ\‰Ê_H\šXK[X™[^Éöo¶a6)öªH	ÊÊ[İÜÉöavb6*¶b6,v,öã6ªva6*‰Î‰ö+¶b6+ö,vb	ÊJÉÈ	ÊÜ˜T]J\ÜÙ]
_O‚ˆÜ[ˆÛ\ÜÓ˜[YOHœ˜K[XÙ[œÙK\]KX˜[™’TÛX[’K”‹ÜÛX[ÜÜ[‚ˆÛ[İÜÏÜ[ˆÛ\ÜÓ˜[YOHœ˜K[XÙ[œÙK\]K[[İÜ‹[[X™\ˆÜ[ÙYÚ]
\ÜÙ]›[İÜ˜ŞXÛWÜ]WİÜ
_OÜÜ[Ü[ÙYÚ]
\ÜÙ]›[İÜ˜ŞXÛWÜ]WØ›İÛJ_OÜÜ[ÜÜ[Ü[ˆÛ\ÜÓ˜[YOHœ˜K[XÙ[œÙK\]KYYÚ]ÙYÚ]
\ÜÙ]œ]WÜ\ÜšYÚ
_OÜÜ[Ü[ˆÛ\ÜÓ˜[YOHœ˜K[XÙ[œÙK\]K[]\ˆØ\ÜÙ]œ]WÛ]\Ÿ	ø %	ßOÜÜ[Ü[ˆÛ\ÜÓ˜[YOHœ˜K[XÙ[œÙK\]KYYÚ]ÙYÚ]
\ÜÙ]œ]WÜ\ÛY
_OÜÜ[Ü[ˆÛ\ÜÓ˜[YOHœ˜K[XÙ[œÙK\]KZ\˜[ˆÛX[¶)öã6,v)öaÜÛX[ÙYÚ]
\ÜÙ]œ]WÚ\˜[Š_OØÜÜ[ÏŸBˆÜÜ[ÂŸB™[˜İ[Ûˆ˜Tİ]\ÊÊ^Ü™]\›ˆ
Ü[™[™Î‰ö+ö,H6)öa¶*¶.6)ö,H6*6,v,v,öã	Ë™\šYšYY‰ö*¶(öã6ã6+È6-6+öaÉË™YY×ØÛÜœ™Xİ[Û‰öa¶ã6)ö,¶ava¶+È6)ö-va6)ö+IË˜Y‰öo¶ã6-8 #6a¶b6ã6,ÉßVÜ×_ß	ø %	ÊNßB™[˜İ[ÛˆQšY[ÊØ_J^ØÛÛœİ[İÜXK˜\ÜÙ]İ\OOOIÛ[İÜ˜ŞXÛIÎØÛÛœİ›İÜÏ[[İÜÖÖÉöa¶b6.H6b6,öã6a6aÉË	öavb6*¶b6,v,öã6ªva6*‰×KÉöo¶a6)öªIË˜T]JJWKÉöªv)ö,v*6,vã6avb6*¶b6,IËK›[İÜ˜ŞXÛWİ\ØYÙWKÉö,öã6,ö*¶aH6avb6*¶b6,IËK›[İÜ˜ŞXÛWÜŞ\İ[WKÉö*¶ã6oˆ6avb6*¶b6,IËK›[İÜ˜ŞXÛWİ\WKÉö,öb6+¶*‰ËK™Y[İ\WKÉö,ö)öa6,ö)ö+¶*‰Ë˜Q˜JK›[Ù[ŞYX\ŠWKÉö,va¶«ÉËK˜ÛÛÜ—KÉö,öã6a6a¶+ö,IË˜Q˜JK˜Ş[[™\œÊWKÉö-6av)ö,vaÈ6avb6*¶b6,IËK™[™Ú[™WÛ[X™\—KÉö-6av)ö,vaÈ6*¶a¶aËö-6)ö,öã	ËK˜Ú\ÜÚ\×Û[X™\—KÉö«öb6)öaöã6a¶)öavaÉËK›XÙ[œÙWÛ[X™\—KÉö-v+öb6,H6«öb6)öaöã6a¶)öavaÉËK›XÙ[œÙWÚ\ÜİYWÙ]WKÉö)öa¶`¶-¶)öã6«öb6)öaöã6a¶)öavaÉËK›XÙ[œÙWÙ^\WÙ]WKÉö*6ã6avaÉËKš[œİ\˜[˜ÙWÛ[X™\—KÉö-6,vb6.H6*6ã6avaÉËKš[œİ\˜[˜ÙWÚ\ÜİYWÙ]WKÉöo¶)öã6)öaˆ6*6ã6avaÉËKš[œİ\˜[˜ÙWÙ^\WÙ]WWN–ÖÉöa¶b6.H6b6,öã6a6aÉË	ö+¶b6+ö,vb	×KÉöo¶a6)öªIË˜T]JJWKÉöa¶b6.H6+¶b6+ö,vb	ËK™ZXÛWİ\WKÉö,öb6+¶*‰ËK™Y[İ\WKÉö,ö)öa6,ö)ö+¶*‰Ë˜Q˜JK›[Ù[ŞYX\ŠWKÉö,va¶«ÉËK˜ÛÛÜ—KÉö-6av)ö,vaÈ6-6)ö,öã	ËK˜Ú\ÜÚ\×Û[X™\—KÉö-6av)ö,vaÈ6avb6*¶b6,IËK™[™Ú[™WÛ[X™\—KÉÕ’S‰ËKš[—KÉö«öb6)öaöã6a¶)öavaÉËK›XÙ[œÙWÛ[X™\—KÉö-v+öb6,H6«öb6)öaöã6a¶)öavaÉËK›XÙ[œÙWÚ\ÜİYWÙ]WKÉö)öa¶`¶-¶)öã6«öb6)öaöã6a¶)öavaÉËK›XÙ[œÙWÙ^\WÙ]WKÉö*6ã6avaÉËKš[œİ\˜[˜ÙWÛ[X™\—KÉö-6,vªv*ˆ6*6ã6avaÉËKš[œİ\˜[˜ÙWØÛÛ\[WKÉö-v+öb6,H6*6ã6avaÉËKš[œİ\˜[˜ÙWÚ\ÜİYWÙ]WKÉö)öa¶`¶-¶)öã6*6ã6avaÉËKš[œİ\˜[˜ÙWÙ^\WÙ]WKÉöav.v)öã6a¶aÈ6`va¶ã	ËKXÚšXØ[Ú[œÜXİ[Û—Û[X™\—KÉö-v+öb6,H6av.v)öã6a¶aÉËKXÚšXØ[Ú[œÜXİ[Û—Ú\ÜİYWÙ]WKÉö)öa¶`¶-¶)öã6av.v)öã6a¶aÉËKXÚšXØ[Ú[œÜXİ[Û—Ù^\WÙ]WKÉö¡¶,v)ö.¶«ö,v+ö)öaˆ6*ö)ö*6*‰Ë[X™\ŠK™š^YØ™XXÛÛŠOÉö*6a6aÉÎ‰ö+¶ã6,I×KÉö¡¶,v)ö.¶«ö,v+ö)öaˆ6av*¶+v,vªIË[X™\ŠK›[Øš[WØ™XXÛÛŠOÉö*6a6aÉÎ‰ö+¶ã6,I×KÉö«ö,vav)öã6-	Ë[X™\ŠKšX][™×ÛÚÊOÉö,ö)öa6aIÎ‰öa¶)ö,ö)öa6aI×KÉö,ö,vav)öã6-	Ë[X™\ŠK˜ÛÛÛ[™×ÛÚÊOÉö,ö)öa6aIÎ‰öa¶)ö,ö)öa6aI×KÉö(¶avo¶a6ã8 #6`v)öã6,IË[X™\ŠK˜[\YšY\ŠOÉö+ö)ö,v+ÉÎ‰öa¶+ö)ö,v+É×WNÜ™]\›ˆ]ˆİ[O^ŞÙ\Ü^N‰ÙÜšY	ËÜšY[\]PÛÛ[[œÎ‰Ü™\X]
]]ËYš]Z[›X^
NYœŠJIËØ\_OÜ›İÜË›X\

ÚË—JOO]ˆÙ^O^ÚßHİ[O^ŞØ›Ü™\‰Ì\ÛÛY˜\ŠK[[™JIË›Ü™\”˜Y]\ÎŒLY[™ÎK˜XÚÙÜ›İ[™‰ÈÙ™™‰ß_OÛX[Û\ÜÓ˜[YOH›]]YÚßOÜÛX[]ˆİ[O^ŞÙ›ÛÙZYÚÌX\™Ú[•ÜŒß_OİŸ	ø %	ßOÙ]Ù]Š_OÙ]ŸB™[˜İ[ÛˆR\İÜJÚ\İÜOV×_J^Ü™]\›ˆ]Ú\İÜK›[™İÚ\İÜK›X\
O]ˆÙ^O^ÚšYHİ[O^ŞØ›Ü™\›İÛN‰Ì\ÛÛY˜\ŠK[[™JIËY[™Î‰Î\	ß_OÚœ™\İ[OOIİ™\šYšYY	ÏÉö*¶(öã6ã6+È6a¶aö)öã6ã	Î‰öa¶ã6)ö,¶ava¶+È6)ö-va6)ö+IßOØ]ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒL__OÚ˜ÚXÚÙYØ]	ø %	ßHÚ˜ÚXÚÙ\—Û˜[YOØ8 %	Ú˜ÚXÚÙ\—Û˜[Y_X‰ÉßOÙ]Ú››İI‰]ˆİ[O^ŞÙ›ÛÚ^™NŒL‹X\™Ú[•ÜŒß_OÚ››İ_OÙ]ŸOÙ]ŠN]ˆÛ\ÜÓ˜[YOH›]]Y¶aöa¶b6,ˆ6,ö)ö*6`¶aø #6)öã6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‹Ù]ŸOÙ]ŸB˜ÛÛœİWÔÕ×ÓP‘SÏSØš™Xİ™œ›ÛQ[šY\ÊË‹‹”WĞĞT—ÔÕÔË‹‹”WÓSÕÔ—ÔÕÔ×JNÂ™[˜İ[ÛˆRY[YšY\Šİ˜[YKX™[J^ØÛÛœİTİš[™Ê˜[YOÏÉÉÊKš[J
NÜ™]\›ˆÜ[ˆ\H›ˆˆ]O^İŸ	ÛX™[H6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*˜Hİ[O^ŞÙ\Ü^N‰Ú[›[™KX›ØÚÉË\™Xİ[Û‰Û‰Ë[šXÛÙPšYN‰Ú\ÛÛ]IË›Û˜\šX[[Y\šXÎ‰İX[\‹[[\ÉË›Û˜[Z[N‰İZK[[Û›ÜÜXÙKÛÛœÛÛ\Ë[Û›ÜÜXÙIË›ÛÙZYÚÌ]\”ÜXÚ[™Î‰ËŒÍY[IËİ™\™›İÕÜ˜\‰Ø[]Ú\™IËX^ÚY‰ÌL	IË›ÛÚ^™NŒLß_OİŸÜ[ˆİ[O^ŞÙ›Û˜[Z[N‰Õ˜^š\›X]‹ZÛXIË›ÛÙZYÚÛÛÜ‰İ˜\ŠK[]]Y
Iß_O¶*ö*6*ˆ6a¶-6+öaÏÜÜ[ŸOÜÜ[ŸB™[˜İ[Ûˆ\œÛÛ›™[™ZXÛP\ÜÚYÛŠ
^ÂˆÛÛœİİ\Ù\œËÙ]\Ù\œ×O]\ÙTİ]J[
KÜKÙ]WO]\ÙTİ]J	ÉÊKØ\ŞKÙ]\ŞWO]\ÙTİ]J
KÙ\œ›Ü‹Ù]\œ›Ü—O]\ÙTİ]J	ÉÊKÛØY[™ËÙ]ØY[™×O]\ÙTİ]JYJNÂˆÛÛœİØYX\Ş[˜Ê
OOÜÙ]ØY[™ÊYJNÜÙ]\œ›ÜŠ	ÉÊNİ^ØÛÛœİX]ØZ]ÑU
	ËÜ\œÛÛ›™[]™ZXÛKX\ÜÙ]ËœÛÜX\ÜÚYÛ‹[\İ	ËİŒJNÜÙ]\Ù\œÊ\Ù\œß×JNßXØ]Ú
J^ÜÙ]\œ›ÜŠK›Y\ÜØYÙ_	ö+ö,vã6)ö`v*ˆ6`vaö,v,ö*ˆ6o¶,v,öa¶a6a¶)öavb6`v`ˆ6*6b6+Ë‰ÊNßYš[˜[^ÜÙ]ØY[™Ê˜[ÙJNß_NÂˆ\ÙQY™™Xİ


OOÛØY

NßK×JNÂˆÛÛœİÙ]\OX\Ş[˜ÊZY\JOOÜÙ]\ŞJZY
NÜÙ]\œ›ÜŠ	ÉÊNİ^Ø]ØZ]ÑS‘
	ÔÔÕ	Ë	ËÜ\œÛÛ›™[]™ZXÛKX\ÜÙ]ËœÛÜX\ÜÚYÛ‹\Ù]	Ëİ\Ù\—ÚYZY\ÜÙ]İ\N\_JNÜÙ]\Ù\œÊ\İO›\İ›X\
O“[X™\ŠšY
OOOS[X™\ŠZY
OŞË‹‹\ÜÙ]İ\N\_[N
JNßXØ]Ú
J^ÜÙ]\œ›ÜŠK›Y\ÜØYÙ_	ö,6+¶ã6,vaöe6*¶+¶-vã6-H6a¶)öavb6`v`ˆ6*6b6+Ë‰ÊNßYš[˜[^ÜÙ]\ŞJ
Nß_NÂˆYŠ\Ù\œÏOO[[	‰›ØY[™Ê\™]\›ˆÛ\ÜÓ˜[YOH›]]Yˆ›ÛOHœİ]\È¶+ö,H6+v)öa6+ö,vã6)ö`v*ˆ6`vaö,v,ö*ˆ6o¶,v,öa¶a8 )ÜÂˆYŠ\Ù\œÏOO[[
\™]\›ˆ]ˆÛ\ÜÓ˜[YOHÛÜšÜÜXÙKZ[›[™KY\œ›Üˆˆ›ÛOH˜[\Ù\œ›ÜŸO]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^ÛØYO¶*¶a6)ö-6+öb6*6)ö,vaÏØ]ÛÙ]ÂˆÛÛœİš[\™Y]\Ù\œË™š[\ŠOOØÛÛœİÏJK™š\œİÛ˜[YJÉÈ	ÊİK›\İÛ˜[YJÉÈ	ÊÊKœ›ÛWİ]_	ÉÊJKÓİÙ\Ø\ÙJ
NÜ™]\›ˆ\_Ëš[˜ÛY\ÊKÓİÙ\Ø\ÙJ
JNßJNÂˆ™]\›ˆ]ˆÛ\ÜÓ˜[YOHœ˜KX\ÜÚYÛ‹\YÙH‚ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÛX\™Ú[›İÛNŒL_O¶av-6+¶-H6ªva¶ã6+È6ªv+ö)öaH6o¶,v,öa¶a6av,ö)¶b6a6ã6ªH6+ö,ö*¶«ö)öaÈ6+¶b6+ö,vb6ã6)È6avb6*¶b6,v,öã6ªva6*ˆ6av(öavb6,vã6*¶ã6)ö,ö*‹ˆ6`v`¶-È6)ö`v,v)ö+öã6ªvaÈ6)öã6a¸ #6+6)È6*6,v)öã6-6)öaˆ6+¶b6+ö,vb6ã6)È6avb6*¶b6,v,öã6ªva6*ˆ6*¶+¶-vã6-H6+ö)ö+öaÈ6-6b6+ö#6+ö,H6*6,va¶)öavaöe6)öa¶+ö,vb6ã6+È6*6aÈ6*6+¶-0ªö*ö*6*ˆ6av-6+¶-v)ö*ˆ6+¶b6+ö,vböavb6*¶b6,v,öã6ªva6*°®È6+ö,ö*¶,v,öã6+¶b6)öaöa¶+È6+ö)ö-6*‹Ü‚ˆÙ\œ›Ü‰‰]ˆÛ\ÜÓ˜[YOHÛÜšÜÜXÙKZ[›[™KY\œ›Üˆˆ›ÛOH˜[\Ù\œ›ÜŸO]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^ÛØYO¶*¶a6)ö-6+öb6*6)ö,vaÏØ]ÛÙ]ŸBˆ]ˆÛ\ÜÓ˜[YOHœ˜KX\ÜÚYÛ‹]ÛÛ˜\ˆX™[¶+6,ö*¸ #6b6+6b6ã6o¶,v,öa¶a[œ]Û\ÜÓ˜[YOHš[œ]ˆ\OHœÙX\˜ÚˆXÙZÛ\H¶a¶)öaH6ã6)È6,öav*ˆˆ˜[YO^Ü_HÛÚ[™ÙO^ÙOOœÙ]JK\™Ù]˜[YJ_KÏÛX™[Ü[Ù˜Jš[\™Y›[™İ
_H6a¶`v,H6)ö,ˆÙ˜J\Ù\œË›[™İ
_H6a¶`v,OÜÜ[]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^ÛØYH\ØX›Y^ÛØY[™ßOÛØY[™ÏÉö+ö,H6+v)öa6+ö,vã6)ö`v*¸ )‰Î‰ö*6,vb6,¶,v,ö)öa¶ã	ßOØ]ÛÙ]‚ˆ™\ÜÛœÚ]™UX›OXY¶a¶)öaOİ¶,öav*İ¶*¶+¶-vã6-H6`v.va6ãİ¶a¶b6.H6b6,öã6a6aÏİİİXY›ÙO‚ˆÙš[\™Y›X\
OOˆÙ^O^İKšYO‚ˆİK™š\œİÛ˜[Y_HİK›\İÛ˜[Y_OØİ‚ˆİKœ›ÛWİ]_	ø %	ßOİ‚ˆİK˜\ÜÙ]İ\OOOIØØ\‰ÏÉö+¶b6+ö,vb	ÎK˜\ÜÙ]İ\OOOIÛ[İÜ˜ŞXÛIÏÉöavb6*¶b6,v,öã6ªva6*‰ÎÜ[ˆÛ\ÜÓ˜[YOH›]]Y¶*¶+¶-vã6-H6a¶-6+öaÏÜÜ[ŸOİ‚ˆİ[O^ŞİÚ]TÜXÙN‰Û›İÜ˜\	ß_O‚ˆÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆ\šXK[X™[^Éö*¶+¶-vã6-H6b6,öã6a6aÈ6*6aÈ	ÊİK™š\œİÛ˜[YJÉÈ	ÊİK›\İÛ˜[Y_Hİ[O^ŞÙ\Ü^N‰Ú[›[™KX›ØÚÉËÚYŒML_H\ØX›Y^Ø\ŞOOO]KšYH˜[YO^İK˜\ÜÙ]İ\_	ÉßHÛÚ[™ÙO^ÙOOœÙ]\JKšYK\™Ù]˜[YJ_O‚ˆÜ[Ûˆ˜[YOHˆ¸ %6*6+öb6aˆ6*¶+¶-vã6-H8 %ÛÜ[Û‚ˆÜ[Ûˆ˜[YOH˜Ø\ˆ¶+¶b6+ö,vbÛÜ[Û‚ˆÜ[Ûˆ˜[YOH›[İÜ˜ŞXÛH¶avb6*¶b6,v,öã6ªva6*ÛÜ[Û‚ˆÜÙ[Xİ‚ˆİ‚ˆİŠ_BˆÈYš[\™Y›[™İ	‰ÛÛÜ[HˆÛ\ÜÓ˜[YOH›]]Y¶`v,v+öã6ã6)ö`v*ˆ6a¶-6+ËİİŸBˆİ›ÙOÔ™\ÜÛœÚ]™UX›O‚ˆÙ]ÂŸB™[˜İ[Ûˆ\œÛÛ›™[™ZXÛP\ÜÙ]Ê
^ÂˆÛÛœİİX‹Ù]X—O]\ÙTİ]J	Ø\ÜÚYÛ‰ÊNÂˆÛÛœİÚ][\ËÙ]][\×O]\ÙTİ]J×JKÜÙ[XİYÙ]Ù[XİYO]\ÙTİ]J[
KÛØY[™ËÙ]ØY[™×O]\ÙTİ]J˜[ÙJKÙ]Z[ØY[™ËÙ]]Z[ØY[™×O]\ÙTİ]J˜[ÙJKÜKÙ]WO]\ÙTİ]J	ÉÊKİ\KÙ]\WO]\ÙTİ]J	Ø[	ÊKÙ\œ›Ü‹Ù]\œ›Ü—O]\ÙTİ]J	ÉÊNÂˆÛÛœİ]Z[™\]Y\İ]\ÙT™YŠ
NÂˆÛÛœİØYX\Ş[˜Ê
OOÜÙ]ØY[™ÊYJNÜÙ]\œ›ÜŠ	ÉÊNİ^ØÛÛœİ™\İ[X]ØZ]ÑU
	ËÜ\œÛÛ›™[]™ZXÛKX\ÜÙ]ËœÛÜ[\İ	ËİŒJNÜÙ]][\Ê™\İ[š][\ß×JNßXØ]Ú
J^ÜÙ]\œ›ÜŠK›Y\ÜØYÙ_	ö+ö,vã6)ö`v*ˆ6o¶,vb6a¶+öaø #6aö)È6a¶)öavb6`v`ˆ6*6b6+Ë‰ÊNßYš[˜[^ÜÙ]ØY[™Ê˜[ÙJNß_NÂˆ\ÙQY™™Xİ


OOÚYŠXOOIÙš[\ÉÊ[ØY

NßKİX—JNÂˆÛÛœİš[\™YZ][\Ë™š[\ŠOOØÛÛœİ˜[YOVØK™š\œİÛ˜[YKK›\İÛ˜[YK˜T]JJKK›˜][Û˜[ØÛÙWK™š[\Š›ÛÛX[ŠKš›Ú[Š	È	ÊKÓİÙ\Ø\ÙJ
NÜ™]\›ˆ˜[YKš[˜ÛY\ÊKš[J
KÓİÙ\Ø\ÙJ
JI‰Š\OOOIØ[	ßK˜\ÜÙ]İ\OOO]\JNßJNÂˆÛÛœİÜ[X\Ş[˜È\ÜÙ]OØÛÛœİ™\]Y\İJÊÙ]Z[™\]Y\İ˜İ\œ™[ÜÙ]]Z[ØY[™ÊYJNÜÙ]Ù[XİY
[
NÜÙ]\œ›ÜŠ	ÉÊNİ^ØÛÛœİ™\İ[X]ØZ]ÑU
	ËÜ\œÛÛ›™[]™ZXÛKX\ÜÙ]ËœÛÜY]Z[	šYIÊÙ[˜ÛÙUT’PÛÛ\Û™[
\ÜÙ]šY
KİŒJNÚYŠ™\]Y\İOOY]Z[™\]Y\İ˜İ\œ™[
\Ù]Ù[XİY
™\İ[˜\ÜÙ]\ÜÙ]
NßXØ]Ú
J^ÚYŠ™\]Y\İOOY]Z[™\]Y\İ˜İ\œ™[
\Ù]\œ›ÜŠK›Y\ÜØYÙ_	ö+ö,vã6)ö`v*ˆ6+6,¶)¶ã6)ö*ˆ6o¶,vb6a¶+öaÈ6a¶)öavb6`v`ˆ6*6b6+Ë‰ÊNßYš[˜[^ÚYŠ™\]Y\İOOY]Z[™\]Y\İ˜İ\œ™[
\Ù]]Z[ØY[™Ê˜[ÙJNß_NÂˆ™]\›ˆ]ˆÛ\ÜÓ˜[YOHœ[™[YZ[‹]ÛÜšÜÜXÙK\YÙH˜KX\ÜÙ]Ë\YÙH‚ˆ]ˆÛ\ÜÓ˜[YOHœ˜KX\ÜÙ]ËZ\›È]Ï¶av)ö-6ã6a¸ #6(¶a6)ö*ˆ6b6b6,ö)öã6a6av(öavb6,vã6*¶ãÚÏ¶*¶+¶-vã6-H6b6,ö)öã6a6*6aÈ6o¶,v,öa¶a6b6av-6)öaö+öaöe6o¶,vb6a¶+öaø #6aö)öã6*ö*6*¸ #6-6+öaÏÜÙ]İXOOIÙš[\ÉÉ‰]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ê
OO™İÛ›ØY›İXİYš[J	ËÜ\œÛÛ›™[]™ZXÛKX\ÜÙ]ËœÛÜY^Ü	Ë	Ü\œÛÛ›™[İ™ZXÛWØ\ÜÙ]ËŞ	Ê_O¶+¶,vb6+6ã^Ù[6b6*¶-v)öb6ã6,OØ]ÛŸOÙ]‚ˆ]ˆÛ\ÜÓ˜[YOHœ˜KX\ÜÙ]Ë]XœÈˆ›ÛOH™Ü›İ\ˆ\šXK[X™[H¶*6+¶-6b6,ö)öã6a6a¶`¶a6ã6aÈ]ÛˆÛ\ÜÓ˜[YO^ÉØˆ	ÊÊXOOIØ\ÜÚYÛ‰ÏÉÜ	Î‰ÙÉÊ_H\šXK\™\ÜÙY^İXOOIØ\ÜÚYÛ‰ßHÛÛXÚÏ^Ê
OOœÙ]XŠ	Ø\ÜÚYÛ‰Ê_O¶*¶+¶-vã6-H6+¶b6+ö,vb6b6avb6*¶b6,v,öã6ªva6*Ø]Û]ÛˆÛ\ÜÓ˜[YO^ÉØˆ	ÊÊXOOIÙš[\ÉÏÉÜ	Î‰ÙÉÊ_H\šXK\™\ÜÙY^İXOOIÙš[\ÉßHÛÛXÚÏ^Ê
OOœÙ]XŠ	Ùš[\ÉÊ_O¶o¶,vb6a¶+öaø #6aö)öã6*ö*6*¸ #6-6+öaÏØ]ÛÙ]‚ˆİXOOIØ\ÜÚYÛ‰ÏÏ\œÛÛ›™[™ZXÛP\ÜÚYÛ‹Ï‚ˆ]ˆÛ\ÜÓ˜[YOHœ˜KX\ÜÙ]Ë]ÛÛ˜\ˆX™[¶+6,ö*¸ #6b6+6b6ã6o¶,vb6a¶+öaÏ[œ]Û\ÜÓ˜[YOHš[œ]ˆ\OHœÙX\˜ÚˆXÙZÛ\H¶a¶)öav#6o¶a6)öªH6ã6)È6ªv+È6ava6ãˆ˜[YO^Ü_HÛÚ[™ÙO^ÙOOœÙ]JK\™Ù]˜[YJ_KÏÛX™[X™[¶a¶b6.H6b6,öã6a6aÏÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆ˜[YO^İ\_HÛÚ[™ÙO^ÙOOœÙ]\JK\™Ù]˜[YJ_OÜ[Ûˆ˜[YOH˜[¶aöavaöe6b6,ö)öã6aÛÜ[ÛÜ[Ûˆ˜[YOH˜Ø\ˆ¶+¶b6+ö,vbÛÜ[ÛÜ[Ûˆ˜[YOH›[İÜ˜ŞXÛH¶avb6*¶b6,v,öã6ªva6*ÛÜ[ÛÜÙ[XİÛX™[Ü[Ù˜Jš[\™Y›[™İ
_H6o¶,vb6a¶+öaÏÜÜ[]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^ÛØYH\ØX›Y^ÛØY[™ßOÛØY[™ÏÉö+ö,H6+v)öa6+ö,vã6)ö`v*¸ )‰Î‰ö*6,vb6,¶,v,ö)öa¶ã	ßOØ]ÛÙ]‚ˆÙ\œ›Ü‰‰]ˆÛ\ÜÓ˜[YOHÛÜšÜÜXÙKZ[›[™KY\œ›Üˆˆ›ÛOH˜[\Ü[Ù\œ›ÜŸOÜÜ[]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^ÜÙ[XİYÊ
OOœÙ]\œ›ÜŠ	ÉÊN›ØYO¶*¶a6)ö-6+öb6*6)ö,vaÏØ]ÛÙ]ŸBˆÛØY[™ÏÏ]ˆÛ\ÜÓ˜[YOHœ˜KX\ÜÙ]ËY[\Hˆ›ÛOHœİ]\È¶+ö,H6+v)öa6+ö,vã6)ö`v*ˆ6o¶,vb6a¶+öaø #6aö)ø )Ù]]ˆÛ\ÜÓ˜[YOHœ˜KX\ÜÙ]Ë]ÛÜšÜÜXÙH]ˆÛ\ÜÓ˜[YOHœ˜KX\ÜÙ]Ë[\İˆ\šXK[X™[H¶`vaö,v,ö*ˆ6o¶,vb6a¶+öaø #6aö)ÈÙš[\™Y›X\
\ÜÙ]O]ÛˆÙ^O^Ø\ÜÙ]šYH\OH˜]Ûˆˆ\šXK\™\ÜÙY^ÜÙ[XİYËšYOOX\ÜÙ]šYHÛ\ÜÓ˜[YO^ÉÜ˜KX\ÜÙ]ËZ][IÊÊÙ[XİYËšYOOX\ÜÙ]šYÉÈÛ‰Î‰ÉÊ_HÛÛXÚÏ^Ê
OO›Ü[Š\ÜÙ]
_Hİ[O^ŞÙ\Ü^N‰ÙÜšY	ËØ\^[YÛ‰ÜšYÚ	ËZ[’ZYÚŒL_OT]H\ÜÙ]^Ø\ÜÙ]KÏİ›Û™ÏØ\ÜÙ]™š\œİÛ˜[Y_HØ\ÜÙ]›\İÛ˜[Y_OÜİ›Û™ÏÜ[Ø\ÜÙ]˜\ÜÙ]İ\OOOIØØ\‰ÏÉö+¶b6+ö,vb	Î‰öavb6*¶b6,v,öã6ªva6*‰ßH0­ÈÜ˜Tİ]\Ê\ÜÙ]œİ]\Ê_OÜÜ[ÛX[¶(¶+¶,vã6aˆ6¡¶ªx #6a6ã6,ö*ˆØ\ÜÙ]˜ÚXÚÛ\İÛ\İØ]	ö*6+öb6aˆ6,ö)ö*6`¶aÉßOÜÛX[Ø]ÛŠ_^ÈYš[\™Y›[™İ	‰]ˆÛ\ÜÓ˜[YOHœ˜KX\ÜÙ]ËY[\HÚ][\Ë›[™İÉöo¶,vb6a¶+öaø #6)öã6*6)È6)öã6aˆ6av-6+¶-v)ö*ˆ6ã6)ö`v*ˆ6a¶-6+Ë‰Î‰öaöa¶b6,ˆ6o¶,vb6a¶+öaø #6)öã6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‹‰ßOÙ]ŸOÙ]]ˆÛ\ÜÓ˜[YOHœ˜KX\ÜÙ]ËY]Z[Ù]Z[ØY[™ÏÏ]ˆÛ\ÜÓ˜[YOHœ˜KX\ÜÙ]ËY[\Hˆ›ÛOHœİ]\È¶+ö,H6+v)öa6+ö,vã6)ö`v*ˆ6av-6+¶-v)ö*ˆ6b6av+ö)ö,vªx )Ù]œÙ[XİYÏP\ÜÙ]]Z[\ÜÙ]^ÜÙ[XİYKÏ]ˆÛ\ÜÓ˜[YOHœ˜KX\ÜÙ]ËY[\H¶*6,v)öã6av-6)öaö+öaöe6av-6+¶-v)ö*ˆ6b6av+ö)ö,vªv#6ã6ªH6o¶,vb6a¶+öaÈ6,v)È6)öa¶*¶+¶)ö*6ªva¶ã6+ËÙ]ŸOÙ]Ù]ŸBˆÏŸBˆÙ]ÂŸB™[˜İ[ÛˆP\ÜÙ]]Z[
Ø\ÜÙ]˜_J^Ü™]\›ˆ]ˆİ[O^ŞÙ\Ü^N‰ÙÜšY	ËØ\ŒLŸ_O‚ˆ]ˆÛ\ÜÓ˜[YOHœ˜KX\ÜÙ]\İ[[X\Hˆİ[O^ŞÙ\Ü^N‰Ù›^	Ë\İYPÛÛ[‰ÜÜXÙKX™]ÙY[‰Ë[YÛ’][\Î‰ØÙ[\‰ËØ\ŒL‹›^Ü˜\‰İÜ˜\	ËY[™ÎŒM›Ü™\”˜Y]\ÎŒM˜XÚÙÜ›İ[™‰İ˜\ŠKXœ˜[™\ÛÙÙYÙŒÊIË›Ü™\‰Ì\ÛÛY˜\ŠK[[™JIß_O]ˆİ[O^ŞÙ\Ü^N‰ÙÜšY	ËØ\_OT]H\ÜÙ]^Ø_KÏİ›Û™ÏØK™š\œİÛ˜[Y_HØK›\İÛ˜[Y_OÜİ›Û™ÏÜ[ˆÛ\ÜÓ˜[YOH›]]YØKœ›ÛWİ]_	ø %	ßH0­ÈØK˜\ÜÙ]İ\OOOIØØ\‰ÏÉö+¶b6+ö,vb	Î‰öavb6*¶b6,v,öã6ªva6*‰ßOÜÜ[Ù]Ü[ˆÛ\ÜÓ˜[YOHœ˜KXÚXÚÛ\İXÚ\Ü˜Tİ]\ÊKœİ]\Ê_OÜÜ[Ù]‚ˆÙXİ[ÛˆÛ\ÜÓ˜[YOHœ[™[ˆİ[O^ŞÛX\™Ú[Œ_O¶-6a¶)ö,öaø #6aö)öã6`va¶ã6b6,öã6a6aÏÚ]ˆİ[O^ŞÙ\Ü^N‰ÙÜšY	ËÜšY[\]PÛÛ[[œÎ‰Ü™\X]
]]ËYš]Z[›X^
NLYœŠJIËØ\ŒL_OÊK˜\ÜÙ]İ\OOOIØØ\‰ÏÖÖÉö-6av)ö,vaÈ’S‰ËKš[—KÉö-6av)ö,vaÈ6avb6*¶b6,IËK™[™Ú[™WÛ[X™\—KÉö-6av)ö,vaÈ6-6)ö,öã	ËK˜Ú\ÜÚ\×Û[X™\—WN–ÖÉö-6av)ö,vaÈ6avb6*¶b6,H6avb6*¶b6,v,öã6ªva6*‰ËK™[™Ú[™WÛ[X™\—KÉö-6av)ö,vaÈ6*¶a¶aÉËK˜Ú\ÜÚ\×Û[X™\—WJK›X\

ÛX™[˜[YWJOO]ˆÙ^O^ÛX™[Hİ[O^ŞØ›Ü™\‰Ì\ÛÛY˜\ŠK[[™JIË˜XÚÙÜ›İ[™‰İ˜\ŠKXØ\™Ù™™ŠIËY[™ÎŒL‹›Ü™\”˜Y]\ÎŒL‹Z[•ÚYŒ_O]ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒL‹X\™Ú[›İÛNß_OÛX™[OÙ]RY[YšY\ˆ˜[YO^İ˜[Y_HX™[^ÛX™[KÏÙ]Š_OÙ]ÊK˜\ÜÙ]İ\OOOIØØ\‰ÏÈXKš[ˆXK™[™Ú[™WÛ[X™\ŠI‰Û\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒL‹X\™Ú[•Ü__O¶`vã6a6+È6+¶)öa6ã6*6)öã6+È6*¶b6,ö-È6av,ö)¶b6a6b6,öã6a6aÈ6+ö,H6`v,vaH6)öa¶+ö,vb6ã6+È6*ö*6*ˆ6b6+öb6*6)ö,vaÈ6)ö,v,ö)öa6-6b6+ö&È6av`¶+ö)ö,H6+¶)öa6ã6*6aÈ6av.va¶ã6+¶-ö)öã6a¶av)öã6-6a¶ã6,ö*‹ÜŸOÜÙXİ[Û‚ˆÙXİ[ÛˆÛ\ÜÓ˜[YOHœ[™[ˆİ[O^ŞÛX\™Ú[Œ_O¶av-6+¶-v)ö*ˆ6ªv)öavaÚQšY[ÈO^Ø_KÏÜÙXİ[Û‚ˆÙXİ[ÛˆÛ\ÜÓ˜[YOHœ[™[ˆİ[O^ŞÛX\™Ú[Œ_O¶*¶-v)öb6ã6,H6b6av+ö)ö,vªH
Ü˜Q˜J
KœİÜß×JK›[™İ
_JOÚ]ˆİ[O^ŞÙ\Ü^N‰ÙÜšY	ËÜšY[\]PÛÛ[[œÎ‰Ü™\X]
]]ËYš]Z[›X^
M\YœŠJIËØ\ŒL_OÊKœİÜß×JK›X\
OšYİ\™HÙ^O^Üœİ×ÚÙ^_Hİ[O^ŞÛX\™Ú[Œ›Ü™\‰Ì\ÛÛY˜\ŠK[[™JIË›Ü™\”˜Y]\ÎŒLKY[™ÎË˜XÚÙÜ›İ[™‰İ˜\ŠKXØ\™Ù™™ŠIËZ[•ÚYŒ_O[YÈÜ˜Ï^Ü™]Wİ\š_H[^ÔWÔÕ×ÓP‘SÖÜœİ×ÚÙ^W_œİ×ÚÙ^_HØY[™ÏH›^Hˆİ[O^ŞİÚY‰ÌL	IËZYÚŒLÍKØš™Xİš]‰ØÛÛZ[‰Ë˜XÚÙÜ›İ[™‰İ˜\ŠK\ÛÙÙY™
IË›Ü™\”˜Y]\Îß_KÏšYØØ\[Ûˆİ[O^ŞÙ›ÛÚ^™NŒLK^[YÛ‰ØÙ[\‰ËX\™Ú[•ÜŸ_OÔWÔÕ×ÓP‘SÖÜœİ×ÚÙ^W_œİ×ÚÙ^_OÙšYØØ\[ÛÙšYİ\™OŠ_^ÈJKœİÜß×JK›[™İ	‰Û\ÜÓ˜[YOH›]]Y¶*¶-vb6ã6,vã6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‹ÜŸOÙ]ÜÙXİ[Û‚ˆÙXİ[ÛˆÛ\ÜÓ˜[YOHœ[™[ˆİ[O^ŞÛX\™Ú[Œ_O¶*¶)ö,vã6+¶¡¶aÈ6¡¶ªx #6a6ã6,ö*ÚR\İÜH\İÜO^ØK˜ÚXÚÛ\İÚ\İÜ_×_KÏÜÙXİ[Û‚Ù]ŸB™[˜İ[Ûˆ\œÛÛ›™[™ZXÛPÚXÚÛ\İŒŠ
^ÂˆÛÛœİÚ][\ËÙ]][\×O]\ÙTİ]J×JKÙ]Z[Ù]]Z[O]\ÙTİ]J[
KØÚXÚÜËÙ]ÚXÚÜ×O]\ÙTİ]JßJKÛ›İKÙ]›İWO]\ÙTİ]J	ÉÊNÂˆÛÛœİÜÙ[XİYYËÙ]Ù[XİYY×O]\ÙTİ]J×JNÂˆÛÛœİÜKÙ]WO]\ÙTİ]J	ÉÊKÜİ]\ËÙ]İ]\×O]\ÙTİ]J	Ø[	ÊKÛØY[™ËÙ]ØY[™×O]\ÙTİ]JYJKÙ]Z[ØY[™ËÙ]]Z[ØY[™×O]\ÙTİ]J˜[ÙJKÜØ]š[™ËÙ]Ø]š[™×O]\ÙTİ]J˜[ÙJKÙ\œ›Ü‹Ù]\œ›Ü—O]\ÙTİ]J	ÉÊKÛ›İXÙKÙ]›İXÙWO]\ÙTİ]J	ÉÊNÂˆÛÛœİ]Z[™\]Y\İ]\ÙT™YŠ
NÂˆÛÛœİØYX\Ş[˜Ê
OOÜÙ]ØY[™ÊYJNÜÙ]\œ›ÜŠ	ÉÊNİ^ØÛÛœİ™\İ[X]ØZ]ÑU
	ËÜ\œÛÛ›™[]™ZXÛKX\ÜÙ]ËœÛÜXÚXÚÛ\İ[\İ	ËİŒJNÜÙ]][\Ê™\İ[š][\ß×JNßXØ]Ú
J^ÜÙ]\œ›ÜŠK›Y\ÜØYÙ_	ö+ö,vã6)ö`v*ˆ6`vaö,v,ö*ˆ6b6,ö)öã6a6a¶)öavb6`v`ˆ6*6b6+Ë‰ÊNßYš[˜[^ÜÙ]ØY[™Ê˜[ÙJNß_NÂˆ\ÙQY™™Xİ


OOÛØY

NßK×JNÂˆÛÛœİÜ[X\Ş[˜È\ÜÙ]OØÛÛœİ™\]Y\İJÊÙ]Z[™\]Y\İ˜İ\œ™[ÜÙ]]Z[
[
NÜÙ]]Z[ØY[™ÊYJNÜÙ]\œ›ÜŠ	ÉÊNÜÙ]›İXÙJ	ÉÊNİ^ØÛÛœİ™\İ[X]ØZ]ÑU
	ËÜ\œÛÛ›™[]™ZXÛKX\ÜÙ]ËœÛÜY]Z[	šYIÊÙ[˜ÛÙUT’PÛÛ\Û™[
\ÜÙ]šY
KİŒJNÚYŠ™\]Y\İOOY]Z[™\]Y\İ˜İ\œ™[
\™]\›ØÛÛœİ™XÛÜ™\™\İ[˜\ÜÙ]\ÜÙ]ÜÙ]]Z[
™XÛÜ™
NØÛÛœİ˜[Y\Ï^ßNÊ™XÛÜ™˜ÚXÚÜß×JK™›Ü‘XXÚ
ÚXÚÏOİ˜[Y\ÖØÚXÚË˜ÚXÚ×ÚÙ^WOS[X™\ŠÚXÚË˜ÚXÚ×İ˜[YJOOOLNßJNÜÙ]ÚXÚÜÊ˜[Y\ÊNÜÙ]›İJ™XÛÜ™˜ÚXÚÛ\İÛ›İ_	ÉÊNßXØ]Ú
J^ÚYŠ™\]Y\İOOY]Z[™\]Y\İ˜İ\œ™[
\Ù]\œ›ÜŠK›Y\ÜØYÙ_	ö+ö,vã6)ö`v*ˆ6+6,¶)¶ã6)ö*ˆ6b6,öã6a6aÈ6a¶)öavb6`v`ˆ6*6b6+Ë‰ÊNßYš[˜[^ÚYŠ™\]Y\İOOY]Z[™\]Y\İ˜İ\œ™[
\Ù]]Z[ØY[™Ê˜[ÙJNß_NÂˆÛÛœİÛÜÙQ]Z[J
OOÙ]Z[™\]Y\İ˜İ\œ™[
ÊÎÜÙ]]Z[
[
NÜÙ]]Z[ØY[™Ê˜[ÙJNÜÙ]\œ›ÜŠ	ÉÊNßNÂˆÛÛœİ\İY]Z[Ë˜\ÜÙ]İ\OOOIÛ[İÜ˜ŞXÛIÏÔWÓSÕÔ—ĞÒPÒÔÎ”WĞĞT—ĞÒPÒÔÎÂˆÛÛœİÚXÚÙYÛİ[[\İ™š[\Š
ÚÙ^WJOO˜ÚXÚÜÖÚÙ^WHOO][™Yš[™Y
K›[™İÂˆÛÛœİ™Z™XİYÛİ[[\İ™š[\Š
ÚÙ^WJOO˜ÚXÚÜÖÚÙ^WOOOY˜[ÙJK›[™İÂˆÛÛœİš[\™YZ][\Ë™š[\ŠOOØÛÛœİ˜[YOVØK™š\œİÛ˜[YKK›\İÛ˜[YK˜T]JJKK›˜][Û˜[ØÛÙWK™š[\Š›ÛÛX[ŠKš›Ú[Š	È	ÊKÓİÙ\Ø\ÙJ
NÜ™]\›ˆ˜[YKš[˜ÛY\ÊKš[J
KÓİÙ\Ø\ÙJ
JI‰Šİ]\ÏOOIØ[	ß
İ]\ÏOOIØØ\‰ÏØK˜\ÜÙ]İ\OOOIØØ\‰Î˜K˜\ÜÙ]İ\OOOIÛ[İÜ˜ŞXÛIÊJNßJNÂˆÛÛœİ^Ü™ZXÛ\ÏX\ÜÙ]ÏOİ^ÂˆYŠX\ÜÙ]Ë›[™İ
]›İÈ™]È\œ›ÜŠ	ö)ö*6*¶+ö)È6+v+ö)ö`¶a6ã6ªH6b6,öã6a6aÈ6,v)È6)öa¶*¶+¶)ö*6ªva¶ã6+Ë‰ÊNÂˆYŠ\[ÙˆÖOOIİ[™Yš[™Y	Ê]›İÈ™]È\œ›ÜŠ	öªv*¶)ö*6+¶)öa¶aÈ6+¶,vb6+6ã6)öªv,öa6*6)ö,v«ö,6)ö,vã6a¶-6+öaÈ6)ö,ö*‹‰ÊNÂˆÛÛœİÛÛ[[œÏVÖÉö,v+öã6`IË
ËJOOšJÌWKÉöa¶b6.H6b6,öã6a6aÉËOO˜K˜\ÜÙ]İ\OOOIØØ\‰ÏÉö+¶b6+ö,vb	Î‰öavb6*¶b6,v,öã6ªva6*‰×KÉöo¶a6)öªIË˜T]WKÉöa¶)öaH6o¶,v,öa¶a	ËOO˜	ØK™š\œİÛ˜[Y_	ÉßH	ØK›\İÛ˜[Y_	ÉßXš[J
WKÉöªv+È6ava6ã	ËOO”İš[™ÊK›˜][Û˜[ØÛÙ_	ÉÊWKÉö,öav*‰ËOO˜Kœ›ÛWİ]_	É×KÉöb6-¶.vã6*ˆ6o¶,vb6a¶+öaÉËOOœ˜Tİ]\ÊKœİ]\ÊWKÉö,ö)öa6,ö)ö+¶*‰ËOO˜K›[Ù[ŞYX\Ÿ	É×KÉö,va¶«ÉËOO˜K˜ÛÛÜŸ	É×KÉöa¶b6.H6+¶b6+ö,vb	ËOO˜K™ZXÛWİ\_	É×KÉö,öã6,ö*¶aH6avb6*¶b6,v,öã6ªva6*‰ËOO˜K›[İÜ˜ŞXÛWÜŞ\İ[_	É×KÉöªv)ö,v*6,vã6avb6*¶b6,v,öã6ªva6*‰ËOO˜K›[İÜ˜ŞXÛWİ\ØYÙ_	É×KÉöa¶b6.H6,öb6+¶*‰ËOO˜K™Y[İ\_	É×KÉö-6av)ö,vaÈ6avb6*¶b6,IËOO˜K™[™Ú[™WÛ[X™\Ÿ	É×KÉö-6av)ö,vaÈ6-6)ö,öã	ËOO˜K˜Ú\ÜÚ\×Û[X™\Ÿ	É×KÉÕ’S‰ËOO˜Kš[Ÿ	É×KÉö-6av)ö,vaÈ6«öb6)öaöã6a¶)öavaÉËOO˜K›XÙ[œÙWÛ[X™\Ÿ	É×KÉö)öa¶`¶-¶)öã6«öb6)öaöã6a¶)öavaÉËOO˜K›XÙ[œÙWÙ^\WÙ]_	É×KÉö-6av)ö,vaÈ6*6ã6avaÉËOO˜Kš[œİ\˜[˜ÙWÛ[X™\Ÿ	É×KÉö-6,vªv*ˆ6*6ã6avaÉËOO˜Kš[œİ\˜[˜ÙWØÛÛ\[_	É×KÉö)öa¶`¶-¶)öã6*6ã6avaÉËOO˜Kš[œİ\˜[˜ÙWÙ^\WÙ]_	É×KÉö-6av)ö,vaÈ6av.v)öã6a¶aÈ6`va¶ã	ËOO˜KXÚšXØ[Ú[œÜXİ[Û—Û[X™\Ÿ	É×KÉö)öa¶`¶-¶)öã6av.v)öã6a¶aÈ6`va¶ã	ËOO˜KXÚšXØ[Ú[œÜXİ[Û—Ù^\WÙ]_	É×KÉö*¶.v+ö)ö+È6*6,v,v,öã	ËOO“[X™\ŠK˜ÚXÚÛ\İØÛİ[
WKÉö(¶+¶,vã6aˆ6a¶*¶ã6+6aÉËOOœ˜Tİ]\ÊK›\İÜ™\İ[
WKÉö(¶+¶,vã6aˆ6*6,v,v,öã8 #6ªva¶a¶+öaÉËOO˜K›\İØÚXÚÙ\—Û˜[Y_	É×KÉö*¶)ö,vã6+ˆ6(¶+¶,vã6aˆ6*6,v,v,öã	ËOO˜K˜ÚXÚÛ\İÛ\İØ]	É×KÉö*¶b6-¶ã6+v)ö*‰ËOO˜K˜ÚXÚÛ\İÛ›İ_	É×WNÂˆÛÛœİXY\œÏXÛÛ[[œË›X\

Û˜[YWJOO›˜[YJNÂˆÛÛœİÜÏVÖ][Ë˜[ØWİ×ÜÚY]
ÖÉö,ö)öav)öa¶aÈ6+¶-öã6)ö,H6)ö-öa6)ö.v)ö*ˆ6+¶b6+ö,vb6b6avb6*¶b6,v,öã6ªva6*‰×KØ6*¶.v+ö)ö+È6o¶,vb6a¶+öaÎˆ	Ü˜Q˜J\ÜÙ]Ë›[™İ
_H6*¶)ö,vã6+ˆ6*¶aöã6aÈ6«ö,¶)ö,v-ˆ	Û™]È]J
KÓØØ[Q]Tİš[™Ê	Ù˜KRT‰Ê_XK×KXY\œË‹‹˜\ÜÙ]Ë›X\

KJOO˜ÛÛ[[œË›X\

ËÙ]JOO™Ù]
KJJJWJNÂˆÛÛœİ\İVÖ][Ë™[˜ÛÙWØÛÛ
ÛÛ[[œË›[™İLJNÂˆÜÖÉÈ[Y\™Ù\É×OVŞÜÎÜŒÎŒKNÜŒÎ˜ÛÛ[[œË›[™İL__KÜÎÜŒKÎŒKNÜŒKÎ˜ÛÛ[[œË›[™İL__WNÂˆÜÖÉÈXÛÛÉ×OXÛÛ[[œË›X\

Û˜[YWJOOŠİØÚ›˜[YOOOIöo¶a6)öªIÏÌN›˜[YOOOIöa¶)öaH6o¶,v,öa¶a	ß˜[YOOOIö*¶b6-¶ã6+v)ö*‰ÏÌÌ“X]›X^
MK˜[YK›[™İ
ÍJ_JJNÂˆÜÖÉÈ\›İÜÉ×OVŞÚŒÍßKÚŒKÚŒLKÚŒÌWNİÜÖÉÈX]]Ùš[\‰×O^Ü™Y˜M‰Û\İIØ\ÜÙ]Ë›[™İ
ÍXNİÜÖÉÈ]šY]ÜÉ×OVŞÜšYÚÓYY_WNÂˆ›ÜŠ]›İÏLÜ›İÏ\ÜÙ]Ë›[™İ
ÍÜ›İÊÊÊY›ÜŠ]ÛÛLØÛÛÛÛ[[œË›[™İØÛÛ
ÊÊ^ØÛÛœİÙ[]ÜÖÖÖ][Ë™[˜ÛÙWØÙ[
Üœ›İËÎ˜ÛÛJWNÚYŠXÙ[
XÛÛ[YNØÙ[œÏ^Ù›ÛÛ˜[YN‰Õ˜^š\›X]‰ËŞœ›İÏOOLÌMÎŒLK›Ûœ›İÏOOL›İÏOOLËÛÛÜÜ™Øœ›İÏOOL›İÏOOLÏÉÑ‘‘‘‘‘‰Î‰ÌŒÌÍ	ß_Kš[Ù™ĞÛÛÜÜ™Øœ›İÏOOLÉÌÍPÍIÎœ›İÏOOLÏÉÌĞNIÎœ›İÉLÉÑŒIÎ‰Ñ‘‘‘‘‘‰ß_K[YÛ›Y[ÚÜš^›Û[œ›İÏÉØÙ[\‰Î‰ÜšYÚ	Ë™\XØ[‰ØÙ[\‰ß_NßBˆÛÛœİØVÖ][Ë˜›ÛÚ×Û™]Ê
NÖÖ][Ë˜›ÛÚ×Ø\[™ÜÚY]
Ø‹ÜË	öb6,ö)öã6a6a¶`¶a6ã6aÉÊNİØ‹•ÛÜšØ›ÛÚÏ^ÕšY]ÜÎ–ŞÔ•Y_W_NÂˆÖÜš]Qš[JØ‹6+¶-öã6)ö,Wöb6,ö)öã6aöa¶`¶a6ã6a×ÉØ\ÜÙ]Ë›[™İKŞ
NÂˆÙ]›İXÙJ6+¶,vb6+6ã6)öªv,öa	Ü˜Q˜J\ÜÙ]Ë›[™İ
_H6o¶,vb6a¶+öaÈ6(¶av)ö+öaÈ6-6+Ë˜
NÂˆXØ]Ú
J^ÜÙ]\œ›ÜŠK›Y\ÜØYÙ_	ö,ö)ö+¶*ˆ6+¶,vb6+6ã6)öªv,öa6a¶)öavb6`v`ˆ6*6b6+Ë‰ÊNß_NÂˆÛÛœİÙÙÛTÙ[XİYZYOœÙ]Ù[XİYYÊ™]Oœ™]‹š[˜ÛY\ÊY
OÜ™]‹™š[\ŠOOOZY
N–Ë‹‹œ™]‹YJNÂˆÛÛœİš[\™YYÏYš[\™Y›X\
OO˜KšY
K[š\ÚX›TÙ[XİYYš[\™YYË›[™İŒ	‰™š[\™YYË™]™\JYOœÙ[XİYYËš[˜ÛY\ÊY
JNÂˆÛÛœİİX›Z]X\Ş[˜È\›İ™YOÚYŠY]Z[Ø]š[™Ê\™]\›ØÛÛœİZ\ÜÚ[™Ï[\İ™š[\Š
ÚÙ^WJOO˜ÚXÚÜÖÚÙ^WOOO][™Yš[™Y
NÚYŠZ\ÜÚ[™Ë›[™İ
^ÜÙ]\œ›ÜŠ	ö)ö*6*¶+ö)È6b6-¶.vã6*ˆ6*¶av)öaH6avb6)ö,v+È6¡¶ªx #6a6ã6,ö*ˆ6,v)È6*¶.vã6ã6aˆ6ªva¶ã6+Ë‰ÊNÜ™]\›ßZYŠ\›İ™Y	‰œ™Z™XİYÛİ[
^ÜÙ]\œ›ÜŠ	ö*6,v)öã6*¶(öã6ã6+È6a¶aö)öã6ã6#6*¶av)öaH6avb6)ö,v+È6*6)öã6+È6*¶(öã6ã6+È6-6+öaÈ6*6)ö-6a¶+Ë‰ÊNÜ™]\›ß\Ù]Ø]š[™ÊYJNÜÙ]\œ›ÜŠ	ÉÊNİ^Ø]ØZ]ÑS‘
	ÔÔÕ	Ë	ËÜ\œÛÛ›™[]™ZXÛKX\ÜÙ]ËœÛÜXÚXÚÛ\İ]™\šYIËØ\ÜÙ]ÚY™]Z[šY\›İ™YÚXÚÜÎ“Øš™Xİ™œ›ÛQ[šY\Ê\İ›X\

ÚÙ^WJOO–ÚÙ^Kİ˜[YN˜ÚXÚÜÖÚÙ^WK›İN‰ÉßWJJK›İ_JNÜÙ]›İXÙJ\›İ™YÉöb6,öã6a6aÈ6*6)È6avb6`v`¶ã6*ˆ6*¶(öã6ã6+È6-6+Ë‰Î‰öo¶,vb6a¶+öaÈ6*6,v)öã6)ö-va6)ö+H6*6,v«ö-6*ˆ6+ö)ö+öaÈ6-6+Ë‰ÊNØÛÜÙQ]Z[

NØ]ØZ]ØY

NßXØ]Ú
J^ÜÙ]\œ›ÜŠK›Y\ÜØYÙ_	ö*ö*6*ˆ6a¶*¶ã6+6aöe6¡¶ªx #6a6ã6,ö*ˆ6a¶)öavb6`v`ˆ6*6b6+Ë‰ÊNßYš[˜[^ÜÙ]Ø]š[™Ê˜[ÙJNß_NÂˆ™]\›ˆ]ˆÛ\ÜÓ˜[YOHœ[™[YZ[‹]ÛÜšÜÜXÙK\YÙH˜KXÚXÚÛ\İ\YÙH‚ˆ]ˆÛ\ÜÓ˜[YOHœ˜KXÚXÚÛ\İZ\›È]Ï¶*6,v,v,öã6¡¶ªx #6a6ã6,ö*ˆ6+¶b6+ö,vb6b6avb6*¶b6,v,öã6ªva6*ÚÏ¶av-6+¶-v)ö*¶#6av+ö)ö,vªH6b6,öb6)ö*6`ˆ6b6,öã6a6aÈ6,v)È6*6*6ã6a¶ã6+È6b6a¶*¶ã6+6aöe6aö,H6avb6,v+È6,v)È6*ö*6*ˆ6ªva¶ã6+ËÜÙ]]ˆÛ\ÜÓ˜[YOHœ˜KXÚXÚÛ\İXÛİ[Ù˜J][\Ë›[™İ
_HÛX[¶o¶,vb6a¶+öaÏÜÛX[Ù]Ù]‚ˆÛ›İXÙI‰Û\ÜÓ˜[YOHœ˜KXÚXÚÛ\İ[›İXÙHˆ›ÛOHœİ]\ÈÛ›İXÙ_OÜŸBˆÙ\œ›Ü‰‰]ˆÛ\ÜÓ˜[YOHÛÜšÜÜXÙKZ[›[™KY\œ›Üˆˆ›ÛOH˜[\Ü[Ù\œ›ÜŸOÜÜ[ÈY]Z[	‰]Ûˆ\OH˜]ÛˆˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^ÛØYO¶*¶a6)ö-6+öb6*6)ö,vaÏØ]ÛŸOÙ]ŸBˆÈY]Z[	‰ˆY]Z[ØY[™ÏÏ‚ˆ]ˆÛ\ÜÓ˜[YOHœ˜KXÚXÚÛ\İYš[\œÈX™[¶+6,ö*¸ #6b6+6b6ã6o¶,vb6a¶+öaÏ[œ]Û\ÜÓ˜[YOHš[œ]ˆ\OHœÙX\˜ÚˆXÙZÛ\H¶a¶)öav#6o¶a6)öªH6ã6)È6ªv+È6ava6ãˆ˜[YO^Ü_HÛÚ[™ÙO^ÙOOœÙ]JK\™Ù]˜[YJ_KÏÛX™[X™[¶a¶b6.H6b6,öã6a6aÏÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆ˜[YO^Üİ]\ßHÛÚ[™ÙO^ÙOOœÙ]İ]\ÊK\™Ù]˜[YJ_OÜ[Ûˆ˜[YOH˜[¶aöavaöe6b6,ö)öã6aÛÜ[ÛÜ[Ûˆ˜[YOH˜Ø\ˆ¶+¶b6+ö,vb6aö)ÏÛÜ[ÛÜ[Ûˆ˜[YOH›[İÜ˜ŞXÛH¶avb6*¶b6,v,öã6ªva6*¸ #6aö)ÏÛÜ[ÛÜÙ[XİÛX™[]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆ\OH˜]Ûˆˆ\ØX›Y^ÛØY[™ßHÛÛXÚÏ^ÛØYO¶*6,vb6,¶,v,ö)öa¶ã6`vaö,v,ö*Ø]ÛÙ]‚ˆ]ˆÛ\ÜÓ˜[YOHœ˜KXÚXÚÛ\İYš[\œÈˆİ[O^ŞÛX\™Ú[•Ü[YÛ’][\Î‰ØÙ[\‰ß_OX™[İ[O^ŞÙ\Ü^N‰Ù›^	Ë[YÛ’][\Î‰ØÙ[\‰ËØ\_O[œ]\OH˜ÚXÚØ›ŞˆÚXÚÙY^Ø[š\ÚX›TÙ[XİYH\ØX›Y^ÈYš[\™YYË›[™İHÛÚ[™ÙO^ÙOOœÙ]Ù[XİYYÊ™]O™K\™Ù]˜ÚXÚÙYĞ\œ˜^K™œ›ÛJ™]ÈÙ]
Ë‹‹œ™]‹‹‹™š[\™YY×JJNœ™]‹™š[\ŠYOˆYš[\™YYËš[˜ÛY\ÊY
JJ_KÏ¶)öa¶*¶+¶)ö*6aöavaÈ6a¶*¶)öã6+6`vã6a6*¶,H
Ù˜Jš[\™Y›[™İ
_JOÛX™[]ÛˆÛ\ÜÓ˜[YOH˜ˆˆ\OH˜]Ûˆˆ\ØX›Y^ÈYš[\™Y›[™İØY[™ßHÛÛXÚÏ^Ê
OO™^Ü™ZXÛ\Êš[\™Y
_O¶+¶,vb6+6ã6)öªv,öa6a¶*¶)öã6+
Ù˜Jš[\™Y›[™İ
_JOØ]Û]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆ\OH˜]Ûˆˆ\ØX›Y^È\Ù[XİYYË›[™İHÛÛXÚÏ^Ê
OO™^Ü™ZXÛ\Ê][\Ë™š[\ŠOOœÙ[XİYYËš[˜ÛY\ÊKšY
JJ_O¶+¶,vb6+6ã6)öa¶*¶+¶)ö*8 #6-6+öaø #6aö)È
Ù˜JÙ[XİYYË›[™İ
_JOØ]ÛÜÙ[XİYYË›[™İŒ	‰]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆ\OH˜]ÛˆˆÛÛXÚÏ^Ê
OOœÙ]Ù[XİYYÊ×J_O¶a6.¶b6)öa¶*¶+¶)ö*Ø]ÛŸOÙ]‚ˆÛØY[™ÏÏÛ\ÜÓ˜[YOHœ˜KXÚXÚÛ\İY[\Hˆ›ÛOHœİ]\È¶+ö,H6+v)öa6+ö,vã6)ö`v*ˆ6o¶,vb6a¶+öaø #6aö)ø )Ü]ˆÛ\ÜÓ˜[YOHœ˜KXÚXÚÛ\İ[\İÙš[\™Y›X\
\ÜÙ]O]ˆÙ^O^Ø\ÜÙ]šYHÛ\ÜÓ˜[YOHœ˜KXÚXÚÛ\İZ][Hˆİ[O^ŞÙ\Ü^N‰Ù›^	Ë[YÛ’][\Î‰ØÙ[\‰ËØ\ŒL‹›^Ü˜\‰İÜ˜\	ß_O[œ]\OH˜ÚXÚØ›Şˆ\šXK[X™[^Éö)öa¶*¶+¶)ö*	ÊÜ˜T]J\ÜÙ]
_HÚXÚÙY^ÜÙ[XİYYËš[˜ÛY\Ê\ÜÙ]šY
_HÛÚ[™ÙO^Ê
OOÙÙÛTÙ[XİY
\ÜÙ]šY
_KÏ]Ûˆ\OH˜]ÛˆˆÛÛXÚÏ^Ê
OO›Ü[Š\ÜÙ]
_Hİ[O^ŞÙ›^ŒKZ[•ÚYŒNL\Ü^N‰Ù›^	Ë[YÛ’][\Î‰ØÙ[\‰ËØ\ŒL‹\İYPÛÛ[‰ÜÜXÙKX™]ÙY[‰Ë›^Ü˜\‰İÜ˜\	Ë›Ü™\Œ˜XÚÙÜ›İ[™‰İ˜[œÜ\™[	Ë^[YÛ‰ÜšYÚ	Ëİ\œÛÜ‰ÜÚ[\‰ËÛÛÜ‰Ú[š\š]	ß_O]ˆİ[O^ŞÙ\Ü^N‰ÙÜšY	ËØ\Ÿ_OT]H\ÜÙ]^Ø\ÜÙ]KÏÜ[Ø\ÜÙ]™š\œİÛ˜[Y_HØ\ÜÙ]›\İÛ˜[Y_OÜÜ[Ù]]ˆİ[O^ŞÙ\Ü^N‰ÙÜšY	ËØ\__OÜ[ˆÛ\ÜÓ˜[YOHœ˜KXÚXÚÛ\İXÚ\Ø\ÜÙ]˜\ÜÙ]İ\OOOIØØ\‰ÏÉö+¶b6+ö,vb	Î‰öavb6*¶b6,v,öã6ªva6*‰ßOÜÜ[ÛX[Ü˜Tİ]\Ê\ÜÙ]œİ]\Ê_H0­ÈØ\ÜÙ]˜ÚXÚÛ\İØÛİ[Ù˜J\ÜÙ]˜ÚXÚÛ\İØÛİ[
JÉÈ6*6,v,v,öã	Î‰ö*6+öb6aˆ6,ö)ö*6`¶aÉßOÜÛX[Ù]Ø]Û]Ûˆ\OH˜]ÛˆˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ê
OO™^Ü™ZXÛ\ÊØ\ÜÙ]J_H\šXK[X™[^Éö+¶,vb6+6ã6)öªv,öa	ÊÜ˜T]J\ÜÙ]
_O¶)öªv,öaØ]ÛÙ]Š_^ÈYš[\™Y›[™İ	‰]ˆÛ\ÜÓ˜[YOHœ˜KXÚXÚÛ\İY[\HÚ][\Ë›[™İÉöo¶,vb6a¶+öaø #6)öã6av-ö)ö*6`ˆ6+6,ö*¸ #6b6+6b6ã6-6av)È6ã6)ö`v*ˆ6a¶-6+Ë‰Î‰öaöa¶b6,ˆ6b6,öã6a6aø #6)öã6*6,v)öã6*6,v,v,öã6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‹‰ßOÙ]ŸOÙ]ŸBˆÏ™]Z[ØY[™ÏÏ]ˆÛ\ÜÓ˜[YOHœ˜KXÚXÚÛ\İY[\Hˆ›ÛOHœİ]\È¶+ö,H6+v)öa6+ö,vã6)ö`v*ˆ6+6,¶)¶ã6)ö*ˆ6b6av+ö)ö,vªH6b6,öã6a6aø )Ù]‚ˆ]ˆÛ\ÜÓ˜[YOHœ˜KXÚXÚÛ\İY]Z[ZXY]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^ØÛÜÙQ]Z[O¶*6)ö,¶«ö-6*ˆ6*6aÈ6`vaö,v,ö*Ø]Û]ˆİ[O^ŞÙ\Ü^N‰ÙÜšY	ËØ\_OT]H\ÜÙ]^Ù]Z[KÏÙ]Z[™š\œİÛ˜[Y_HÙ]Z[›\İÛ˜[Y_H0­ÈÜ˜Tİ]\Ê]Z[œİ]\Ê_OÜÙ]]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆ\OH˜]ÛˆˆÛÛXÚÏ^Ê
OO™^Ü™ZXÛ\ÊÙ]Z[J_O¶+¶,vb6+6ã6)öªv,öa6)öã6aˆ6b6,öã6a6aÏØ]ÛÙ]‚ˆÙXİ[ÛˆÛ\ÜÓ˜[YOHœ˜KXÚXÚÛ\İ\ÙXİ[Ûˆ¶av-6+¶-v)ö*ˆ6b6av)öa6ªH6b6,öã6a6aÏÚQšY[ÈO^Ù]Z[KÏÜÙXİ[Û‚ˆÙXİ[ÛˆÛ\ÜÓ˜[YOHœ˜KXÚXÚÛ\İ\ÙXİ[Ûˆ¶*¶-v)öb6ã6,H6b6av+ö)ö,vªOÚ]ˆÛ\ÜÓ˜[YOHœ˜KXÚXÚÛ\İ\İÜÈÊ]Z[œİÜß×JK›X\
İÏOšYİ\™HÙ^O^ÜİËœİ×ÚÙ^_O[YÈÜ˜Ï^ÜİË™]Wİ\š_H[^Éöav+ö,vªH	ÊÜİËœİ×ÚÙ^_HØY[™ÏH›^H‹ÏšYØØ\[ÛÜİËœİ×ÚÙ^_OÙšYØØ\[ÛÙšYİ\™OŠ_^ÈJ]Z[œİÜß×JK›[™İ	‰Û\ÜÓ˜[YOH›]]Y¶av+ö,vªvã6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‹ÜŸOÙ]ÜÙXİ[Û‚ˆÙXİ[ÛˆÛ\ÜÓ˜[YOHœ˜KXÚXÚÛ\İ\ÙXİ[Ûˆ¶,öb6)ö*6`ˆ6*6,v,v,öãÚR\İÜH\İÜO^Ù]Z[˜ÚXÚÛ\İÚ\İÜ_×_KÏÜÙXİ[Û‚ˆÙXİ[ÛˆÛ\ÜÓ˜[YOHœ˜KXÚXÚÛ\İ\ÙXİ[Ûˆ]ˆÛ\ÜÓ˜[YOHœ˜KXÚXÚÛ\İ\›ÙÜ™\ÜÈ¶)ö,v,¶ã6)ö*6ã6¡¶ªx #6a6ã6,ö*ÚÜ[Ù˜JÚXÚÙYÛİ[
_H6)ö,ˆÙ˜J\İ›[™İ
_H6avb6,v+È6*¶.vã6ã6aˆ6*¶ªva6ã6`H6-6+öaÏÜÜ[Ù]]ˆÛ\ÜÓ˜[YOHœ˜KXÚXÚÛ\İ\›İÜÈÛ\İ›X\

ÚÙ^K]WJOO]ˆÛ\ÜÓ˜[YOHœ˜KXÚXÚÛ\İ\›İÈˆÙ^O^ÚÙ^_Oİ›Û™Ïİ]_OÜİ›Û™Ï]ˆ›ÛOH™Ü›İ\ˆ\šXK[X™[^İ]_O]Ûˆ\OH˜]Ûˆˆ\šXK\™\ÜÙY^ØÚXÚÜÖÚÙ^WOOO]Y_HÛ\ÜÓ˜[YO^ÉØˆ	ÊÊÚXÚÜÖÚÙ^WOOO]YOÉÜ	Î‰ÙÉÊ_H\ØX›Y^ÜØ]š[™ßHÛÛXÚÏ^Ê
OOœÙ]ÚXÚÜÊİ\œ™[OŠË‹‹˜İ\œ™[ÚÙ^WNY_JJ_O¶*¶(öã6ã6+ÏØ]Û]Ûˆ\OH˜]Ûˆˆ\šXK\™\ÜÙY^ØÚXÚÜÖÚÙ^WOOOY˜[Ù_HÛ\ÜÓ˜[YO^ÉØˆ	ÊÊÚXÚÜÖÚÙ^WOOOY˜[ÙOÉÙ	Î‰ÙÉÊ_H\ØX›Y^ÜØ]š[™ßHÛÛXÚÏ^Ê
OOœÙ]ÚXÚÜÊİ\œ™[OŠË‹‹˜İ\œ™[ÚÙ^WN™˜[Ù_JJ_O¶,v+ÏØ]ÛÙ]Ù]Š_OÙ]X™[Û\ÜÓ˜[YOHœ˜KXÚXÚÛ\İ[›İH¶*¶b6-¶ã6+v)ö*ˆ6*6,v,v,öã^\™XHÛ\ÜÓ˜[YOHš[œ]ˆ›İÜÏHŒÈˆ˜[YO^Û›İ_HÛÚ[™ÙO^ÙOOœÙ]›İJK\™Ù]˜[YJ_HXÙZÛ\H¶+ö,H6-vb6,v*ˆ6a¶ã6)ö,¶#6.va6*ˆ6,v+È6ã6)È6*¶b6-¶ã6+v)ö*ˆ6*¶ªvavã6a6ã6,v)È6*6a¶b6ã6,öã6+ø )ˆ‹ÏÛX™[]ˆÛ\ÜÓ˜[YOHœ˜KXÚXÚÛ\İXXİ[ÛœÈ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆ\ØX›Y^ÜØ]š[™ßÚXÚÙYÛİ[OO[\İ›[™İHÛÛXÚÏ^Ê
OOœİX›Z]
˜[ÙJ_OÜØ]š[™ÏÉö+ö,H6+v)öa6*ö*6*¸ )‰Î‰ö*6)ö,¶«ö-6*ˆ6*6,v)öã6)ö-va6)ö+IßOØ]Û]ÛˆÛ\ÜÓ˜[YOH˜ˆˆ\ØX›Y^ÜØ]š[™ßÚXÚÙYÛİ[OO[\İ›[™İ™Z™XİYÛİ[ŒHÛÛXÚÏ^Ê
OOœİX›Z]
YJ_OÜØ]š[™ÏÉö+ö,H6+v)öa6*ö*6*¸ )‰Î‰ö*¶(öã6ã6+È6a¶aö)öã6ã6b6,öã6a6aÉßOØ]ÛÙ]ÜÙXİ[Û‚ˆÏŸBˆÙ]ÂŸB‚‹ÊˆĞÒÓÓÑT•’PÑHS“S‘HSÑSNˆ[™Y[ÈHØ[›ÛšXØ[[™[ÈTH[™Ú[È[˜Ú[™ÙYˆ
‹Â˜ÛÛœÛÛK›ÙÊ	ÔĞÒÓÓÑT•’PÑHQRSˆ•RSˆŒ‹LLLK]ŒIÊNÂŠ

OOØÛÛœİÏ^İÚÙ[›[›Ûİ›[™XYN™˜[ÙKXØÙ\ÜÎ›[NØÛÛœİÜÜÏYØİ[Y[˜Ü™X]Q[[Y[
	Üİ[IÊNØÜÜË^ÛÛ[IËœÜİ‹XÙ\Ü^N™›^Ø[YÛ‹Z][\Î˜Ù[\ÙØ\İÚYŒL	NÜY[™ÎŒLLœÛX\™Ú[Ø›Ü™\ŒØ›Ü™\‹\˜Y]\ÎŒLØ˜XÚÙÜ›İ[™˜[œÜ\™[ØÛÛÜš[š\š]Ù›ÛŒLÜ˜^š\›X]‹ZÛXNØİ\œÛÜœÚ[\İ^X[YÛœšYÚÙ\™Xİ[ÛœKœÜİ‹Xšİ™\Ø˜XÚÙÜ›İ[™ˆÙYYYŒŸKœÜİ‹\YÙKZÜİİÚYŒL	NØ›Ş\Ú^š[™Î˜›Ü™\‹X›ŞØ˜XÚÙÜ›İ[™ˆÙ™˜Ûİ™\™›İÎš\ÚX›NÜY[™ÎŒMœÙ\™Xİ[ÛœKœÜİ‹Z[›[™K\YÙ^İÚYŒL	NÛZ[‹ZZYÚŒL	NØ›Ş\Ú^š[™Î˜›Ü™\‹X›ŞKœÜİ‹Z[›[™K\YÙHœÜİ‹X›ŞİÚYŒL	NÛX^]ÚY››Û™NÚZYÚ˜]]ÎÛZ[‹ZZYÚ˜Ø[ÊLšHL
NØ›Ü™\‹\˜Y]\ÎŒMØ›Ş\ÚYİÎ››Û™_KœÜİ‹Z[›[™K\YÙHœÜİ‹X›Ù^Ûİ™\™›İÎš\ÚX›_KœÜİ‹[X\]Ü˜\Ù\Ü^N™ÜšYÙÜšY][\]KXÛÛ[[œÎ›Z[›X^
KŒÍYœŠHZ[›X^
ÍŒYœŠNÙØ\ŒLœØ[YÛ‹Z][\Îœİ™]ÚÛX\™Ú[‹X›İÛNŒLœKœÜİ‹[X\ÚZYÚLŒÛZ[‹ZZYÚŒØ›Ü™\‹\˜Y]\ÎŒMœÛİ™\™›İÎšY[Ø›Ü™\Œ\ÛÛYÙ™MYXØ˜XÚÙÜ›İ[™ˆÙYYŒÙŸKœÜİ‹[X\Z[™›ŞØ›Ü™\Œ\ÛÛYÙMNYNØ›Ü™\‹\˜Y]\ÎŒMØ˜XÚÙÜ›İ[™ˆÙ™™ÜY[™ÎŒLœÛİ™\™›İÎ˜]]ÎÛX^ZZYÚLŒKœÜİ‹\ØÚÛÛ\XÚŞÙ\Ü^N˜›ØÚÎİÚYŒL	NÜY[™Î\Ø›Ü™\Œ\ÛÛYÙMNYNØ›Ü™\‹\˜Y]\ÎŒLØ˜XÚÙÜ›İ[™ˆÙ™™ÛX\™Ú[‹X›İÛNÜØİ\œÛÜœÚ[\İ^X[YÛœšYÚÙ\™Xİ[ÛœÙ›ÛY˜[Z[N•˜^š\›X]‹ZÛX_KœÜİ‹\ØÚÛÛ\XÚÎšİ™\Ø›Ü™\‹XÛÛÜˆÌØMYØ˜XÚÙÜ›İ[™ˆÙŒY˜YŸKœÜİ‹[X\[YÙ[™Ù\Ü^N™›^ÙØ\ŒLÙ›^]Ü˜\Ü˜\ÛX\™Ú[‹X›İÛNŒLÙ›Û\Ú^™NŒL\KœÜİ‹[X\\İ]ÜY[™ÎLØ›Ü™\Œ\ÛÛYÙMNYNØ›Ü™\‹\˜Y]\ÎŒLØ˜XÚÙÜ›İ[™ˆÙ˜Y˜ŸKœÜİ‹[X\Y[\^Ù\Ü^N™›^Ø[YÛ‹Z][\Î˜Ù[\Ú\İYKXÛÛ[˜Ù[\ÚZYÚŒL	NØÛÛÜˆÍØNMÙ›ÛY˜[Z[N•˜^š\›X]‹ZÛX_KœÜİ‹X›ŞİÚY›Z[ŠLNMÊNÚZYÚ›Z[ŠŒLš
NØ˜XÚÙÜ›İ[™ˆÙ™™Ø›Ü™\‹\˜Y]\ÎŒNØ›Ş\ÚYİÎŒŒÌ™Ø˜JŒJNÙ\Ü^N™›^Ù›^Y\™Xİ[Û˜ÛÛ[[Ûİ™\™›İÎšY[Ù›ÛY˜[Z[N•˜^š\›X]‹ZÛX_KœÜİ‹ZXYÜY[™ÎŒMNØ˜XÚÙÜ›İ[™ˆÌØMYØÛÛÜˆÙ™™Ù\Ü^N™›^Ø[YÛ‹Z][\Î˜Ù[\Ú\İYKXÛÛ[œÜXÙKX™]ÙY[ŸKœÜİ‹]XœŞÙ\Ü^N™›^ÙØ\œÜY[™ÎŒLØ˜XÚÙÜ›İ[™ˆÙ™Ù›^]Ü˜\Ü˜\KœÜİ‹]XœÈ]ÛØ›Ü™\Œ\ÛÛYÙÙL™NØ˜XÚÙÜ›İ[™ˆÙ™™Ø›Ü™\‹\˜Y]\ÎŒLÜY[™ÎLœÙ›ÛY˜[Z[Nš[š\š]Øİ\œÛÜœÚ[\ŸKœÜİ‹]XœÈ]Û‹›ÛØ˜XÚÙÜ›İ[™ˆÌØMYØÛÛÜˆÙ™™ŸKœÜİ‹X›Ù^ÜY[™ÎŒMÛİ™\™›İÎ˜]]ßKœÜİ‹YÜšYÙ\Ü^N™ÜšYÙÜšY][\]KXÛÛ[[œÎœ™\X]
‹Z[›X^
YœŠJNÙØ\ŒLKœÜİ‹XØ\™Ø›Ü™\Œ\ÛÛYÙMNYNØ›Ü™\‹\˜Y]\ÎŒMÜY[™ÎŒLœØ˜XÚÙÜ›İ[™ˆÙ™™ŸKœÜİ‹Z[œ]İÚYŒL	NØ›Ş\Ú^š[™Î˜›Ü™\‹X›ŞØ›Ü™\Œ\ÛÛYÙYLMÎØ›Ü™\‹\˜Y]\ÎŒLÜY[™Î\Ù›ÛY˜[Z[Nš[š\š]KœÜİ‹]X›^İÚYŒL	NØ›Ü™\‹XÛÛ\ÙN˜ÛÛ\ÙNÙ›Û\Ú^™NŒLœKœÜİ‹]X›HœÜİ‹]X›HØ›Ü™\‹X›İÛNŒ\ÛÛYÙYŒŒÎÜY[™Îİ^X[YÛœšYÚİ™\XØ[X[YÛÜKœÜİ‹]X›HØ˜XÚÙÜ›İ[™ˆÙ˜Y˜ŸKœÜİ‹Y›Ü›K[[Ù[ÜÜÚ][Û™š^YÚ[œÙ]ŒØ˜XÚÙÜ›İ[™œ™Ø˜JMKŒË‹
NŞ‹Z[™^ŒLÙ\Ü^N™›^Ø[YÛ‹Z][\Î˜Ù[\Ú\İYKXÛÛ[˜Ù[\ÜY[™ÎŒŒKœÜİ‹Y›Ü›KX›ŞİÚY›Z[ŠÌŒMÊNÛX^ZZYÚLšØ˜XÚÙÜ›İ[™ˆÙ™™Ø›Ü™\‹\˜Y]\ÎŒNØ›Ş\ÚYİÎŒŒŒ™Ø˜JŒŠNÛİ™\™›İÎšY[ŸKœÜİ‹Y›Ü›KZXYÙ\Ü^N™›^Ø[YÛ‹Z][\Î˜Ù[\Ú\İYKXÛÛ[œÜXÙKX™]ÙY[Ø˜XÚÙÜ›İ[™ˆÌØMYØÛÛÜˆÙ™™ÜY[™ÎŒLÜMœKœÜİ‹Y›Ü›KX›Ù^ÜY[™ÎŒMœÛİ™\™›İÎ˜]]ßKœÜİ‹Y›Ü›KY›ÛİÙ\Ü^N™›^ÙØ\Ú\İYKXÛÛ[™›^\İ\ÜY[™ÎŒLœMœØ›Ü™\‹]ÜŒ\ÛÛYÙYŒŒßKœÜİ‹Y›Ü›KYÜšYÙ\Ü^N™ÜšYÙÜšY][\]KXÛÛ[[œÎœ™\X]
‹Z[›X^
YœŠJNÙØ\ŒLœKœÜİ‹Y›Ü›KYÜšYX™[Ù\Ü^N™›^Ù›^Y\™Xİ[Û˜ÛÛ[[ÙØ\\Ù›Û\Ú^™NŒLœKœÜİ‹Y›Ü›KY›Ûİ]ÛØ›Ü™\ŒØ›Ü™\‹\˜Y]\ÎŒLÜY[™Î\MœØ˜XÚÙÜ›İ[™ˆÌØMYØÛÛÜˆÙ™™Ù›ÛY˜[Z[Nš[š\š]Øİ\œÛÜœÚ[\ŸKœÜİ‹Y›Ü›KY›Ûİ]Û‹˜[Ø˜XÚÙÜ›İ[™ˆÙYYŒ™NØÛÛÜˆÌŒÌŒÎKœÜİ‹XÛÜÙ^Ø›Ü™\ŒØ˜XÚÙÜ›İ[™œ™Ø˜JMKMKMKŒMJNØÛÛÜˆÙ™™Ø›Ü™\‹\˜Y]\ÎÜY[™ÎÜL\Øİ\œÛÜœÚ[\ŸKœÜİ‹XXİ[ÛœŞÙ\Ü^N™›^ÙØ\Ù›^]Ü˜\Ü˜\ÛX\™Ú[ŒLKœÜİ‹XXİ[ÛœÈ]ÛØ›Ü™\ŒØ›Ü™\‹\˜Y]\ÎŒLÜY[™Î\LÜØ˜XÚÙÜ›İ[™ˆÌØMYØÛÛÜˆÙ™™Ù›ÛY˜[Z[Nš[š\š]Øİ\œÛÜœÚ[\ŸKœÜİ‹XXİ[ÛœÈ]Û‹˜[Ø˜XÚÙÜ›İ[™ˆÙYYŒ™NØÛÛÜˆÌŒÌŒÎKœÜİ‹\YÙ\Ù\Ü^N™›^Ø[YÛ‹Z][\Î˜Ù[\Ú\İYKXÛÛ[˜Ù[\ÙØ\ŒLœÜY[™ÎŒLœKœÜİ‹\YÙ\ˆ]ÛØ›Ü™\ŒØ›Ü™\‹\˜Y]\Î\ÜY[™ÎÜLÜØ˜XÚÙÜ›İ[™ˆÙYYŒ™NØÛÛÜˆÌŒÌŒÎØİ\œÛÜœÚ[\ŸKœÜİ‹\YÙ\ˆ]Û™\ØX›YÛÜXÚ]N‹NØİ\œÛÜ››İX[İÙYKœÜİ‹XÚ\Ù\Ü^Nš[›[™KY›^Ø[YÛ‹Z][\Î˜Ù[\ÙØ\ÜY[™ÎÜLØ›Ü™\Œ\ÛÛYÙL™MÙXÎØ›Ü™\‹\˜Y]\ÎŒNÛX\™Ú[Ø˜XÚÙÜ›İ[™ˆÙ˜Y˜ŸKœÜİ‹XÚ\]ÛØ›Ü™\ŒØ˜XÚÙÜ›İ[™˜[œÜ\™[ØÛÛÜˆÎXLØŒØØİ\œÛÜœÚ[\ŸKœÜİ‹[\ÙŞÜY[™ÎŒLØ›Ü™\‹\˜Y]\ÎŒLØ˜XÚÙÜ›İ[™ˆÙÙ˜YÛX\™Ú[KœÜİ‹Yš[^Ù\Ü^N››Û™_KœÜİ‹\›İËXXİ[ÛœŞÙ\Ü^N™›^Ø[YÛ‹Z][\Î˜Ù[\ÙØ\œÙ›^]Ü˜\Ü˜\KœÜİ‹\›İËXØ›Ü™\Œ\ÛÛYÙÙL™NØ˜XÚÙÜ›İ[™ˆÙ™™ØÛÛÜˆÌÍMØ›Ü™\‹\˜Y]\ÎÜY[™ÎœLÙ›ÛŒL\˜^š\›X]‹ZÛXNØİ\œÛÜœÚ[\Û[™KZZYÚŒKKœÜİ‹\›İËXšİ™\Ø˜XÚÙÜ›İ[™ˆÙØ›Ü™\‹XÛÛÜˆÌØMYØÛÛÜˆÌØMYŸKœÜİ‹\›İËX‹œš[X\^Ø˜XÚÙÜ›İ[™ˆÌØMYØ›Ü™\‹XÛÛÜˆÌØMYØÛÛÜˆÙ™™ŸKœÜİ‹\›İËX‹™[™Ù\ØÛÛÜˆØŒÌNØ›Ü™\‹XÛÛÜˆÙŒÎXÍ_KœÜİ‹\›İËX‹™[™Ù\šİ™\Ø˜XÚÙÜ›İ[™ˆÙ™™ŒØ›Ü™\‹XÛÛÜˆÙL™ŒØÛÛÜˆØŒÌNKœÜİ‹Y]Z[YÜšYÙ\Ü^N™ÜšYÙÜšY][\]KXÛÛ[[œÎœ™\X]
‹Z[›X^
YœŠJNÙØ\ŒLKœÜİ‹Y]Z[Z][^ÜY[™ÎŒLØ›Ü™\Œ\ÛÛYÙYŒŒÎØ›Ü™\‹\˜Y]\ÎŒLØ˜XÚÙÜ›İ[™ˆÙ˜Y˜™˜ßKœÜİ‹Y]Z[Z][HÛX[Ù\Ü^N˜›ØÚÎØÛÛÜˆÍÌNÙ›Û\Ú^™NŒLÛX\™Ú[‹X›İÛNKœÜİ‹Y]Z[Z][HÙ›Û\Ú^™NŒLœPYYXJX^]ÚYÌ
^ËœÜİ‹Y]Z[YÜšYÙÜšY][\]KXÛÛ[[œÎŒYœŸ_PYYXJX^]ÚY
^ËœÜİ‹YÜšYÙÜšY][\]KXÛÛ[[œÎŒYœŸKœÜİ‹X›ŞÚZYÚMš_IÎÙØİ[Y[šXY˜\[™Ú[
ÜÜÊNØÜÜË^ÛÛ[
ÏXœÜİ‹Y\ÚÙ\Ü^N™›^Ù›^Y\™Xİ[Û˜ÛÛ[[ÙØ\ŒMKœÜİ‹Y\ÚZXYÙ\Ü^N™›^Ú\İYKXÛÛ[œÜXÙKX™]ÙY[Ø[YÛ‹Z][\Î˜Ù[\ÙØ\ŒLœÜY[™ÎŒMœNØ›Ü™\Œ\ÛÛYÙLÙNYNØ›Ü™\‹\˜Y]\ÎŒMœØ˜XÚÙÜ›İ[™›[™X\‹YÜ˜YY[
LÍYYËÌØMY‹ÌL™NŠNØÛÛÜˆÙ™™ŸKœÜİ‹Y\ÚZXYÛX\™Ú[ŒÙ›Û\Ú^™NŒN\KœÜİ‹Y\ÚZXYÛX\™Ú[\ÛÜXÚ]N‹NÙ›Û\Ú^™NŒL\KœÜİ‹Y\Ú\™Yœ™\ÚØ›Ü™\Œ\ÛÛY™Ø˜JMKMKMKŒÊNØ˜XÚÙÜ›İ[™œ™Ø˜JMKMKMKŒLŠNØÛÛÜˆÙ™™Ø›Ü™\‹\˜Y]\ÎŒLÜY[™Î\LÜÙ›ÛY˜[Z[Nš[š\š]Øİ\œÛÜœÚ[\ŸKœÜİ‹ZÜ\ŞÙ\Ü^N™ÜšYÙÜšY][\]KXÛÛ[[œÎœ™\X]
KZ[›X^
YœŠJNÙØ\ŒLKœÜİ‹ZÜ^Ø›Ü™\Œ\ÛÛYÙMNYNØ›Ü™\‹\˜Y]\ÎŒMØ˜XÚÙÜ›İ[™ˆÙ™™ÜY[™ÎŒMØ›Ş\ÚYİÎŒœ™Ø˜JMKŒË‹Œ
_KœÜİ‹ZÜHÛX[Ù\Ü^N˜›ØÚÎØÛÛÜˆÍÍÎÎMNÙ›Û\Ú^™NŒL\KœÜİ‹ZÜHİ›Û™ŞÙ\Ü^N˜›ØÚÎÙ›Û\Ú^™NŒ\ÛX\™Ú[‹]ÜœKœÜİ‹ZÜHÜ[Ù\Ü^N˜›ØÚÎØÛÛÜˆÌØMYÙ›Û\Ú^™NŒLÛX\™Ú[‹]ÜKœÜİ‹XÚ\YÜšYÙ\Ü^N™ÜšYÙÜšY][\]KXÛÛ[[œÎœ™\X]
‹Z[›X^
YœŠJNÙØ\ŒLœKœÜİ‹XÚ\XØ\™Ø›Ü™\Œ\ÛÛYÙMNYNØ›Ü™\‹\˜Y]\ÎŒMØ˜XÚÙÜ›İ[™ˆÙ™™ÜY[™ÎŒMÛZ[‹]ÚYŒKœÜİ‹XÚ\XØ\™ŞÛX\™Ú[ŒLœÙ›Û\Ú^™NŒLÜKœÜİ‹X˜\œŞÙ\Ü^N™›^Ù›^Y\™Xİ[Û˜ÛÛ[[ÙØ\KœÜİ‹X˜\‹\›İŞÙ\Ü^N™ÜšYÙÜšY][\]KXÛÛ[[œÎ›Z[›X^
LYœŠH™œˆœØ[YÛ‹Z][\Î˜Ù[\ÙØ\Ù›Û\Ú^™NŒL\KœÜİ‹X˜\‹[X™[Ûİ™\™›İÎšY[İ^[İ™\™›İÎ™[\Ú\ÎİÚ]K\ÜXÙN››İÜ˜\KœÜİ‹X˜\‹]˜XÚŞÚZYÚ\Ø˜XÚÙÜ›İ[™ˆÙYŒYØ›Ü™\‹\˜Y]\ÎN\Ûİ™\™›İÎšY[ŸKœÜİ‹X˜\‹Yš[ÚZYÚŒL	NØ˜XÚÙÜ›İ[™ˆÌØMYØ›Ü™\‹\˜Y]\ÎN\KœÜİ‹X˜\‹]˜[Y^İ^X[YÛ›YÙ›Û]ÙZYÚÌKœÜİ‹]™[™Ù\Ü^N™›^Ø[YÛ‹Z][\Î™›^Y[™ÙØ\œÚZYÚŒNÜY[™ÎŒLØ›Ü™\‹X›İÛNŒ\ÛÛYÙYŒŒÎÛİ™\™›İË^˜]]ÎÛZ[‹]ÚYŒKœÜİ‹]™[™XÛÛÙ›^ŒÙ\Ü^N™›^Ù›^Y\™Xİ[Û˜ÛÛ[[Ø[YÛ‹Z][\Î˜Ù[\Ú\İYKXÛÛ[™›^Y[™ÚZYÚŒL	NÙØ\œKœÜİ‹]™[™X˜\İÚY›Z[ŠœÌ	JNÛZ[‹ZZYÚŒÜØ˜XÚÙÜ›İ[™ˆÌL™NØ›Ü™\‹\˜Y]\ÎÜÜœœKœÜİ‹]™[™XÛÛÛX[Ù›Û\Ú^™N\ØÛÛÜˆÍØÎMKœÜİ‹]™[™XÛÛÙ›Û\Ú^™NŒLKœÜİ‹YÛ]]Ü˜\Ù\Ü^N™›^Ø[YÛ‹Z][\Î˜Ù[\Ú\İYKXÛÛ[˜Ù[\ÙØ\ŒŒÛZ[‹ZZYÚŒNKœÜİ‹YÛ]İÚYŒMœÚZYÚŒMœØ›Ü™\‹\˜Y]\ÎL	NÜÜÚ][Ûœ™[]]™_KœÜİ‹YÛ]˜Y\ØÛÛ[ˆˆÜÜÚ][Û˜XœÛÛ]NÚ[œÙ]ŒØ›Ü™\‹\˜Y]\ÎL	NØ˜XÚÙÜ›İ[™ˆÙ™™ŸKœÜİ‹[YÙ[™Ù\Ü^N™›^Ù›^Y\™Xİ[Û˜ÛÛ[[ÙØ\Ù›Û\Ú^™NŒL\KœÜİ‹[YÙ[™^Ù\Ü^Nš[›[™KX›ØÚÎİÚY\ÚZYÚ\Ø›Ü™\‹\˜Y]\ÎŒÜÛX\™Ú[‹[YœKœÜİ‹Y[\KXÚ\ÜY[™ÎLİ^X[YÛ˜Ù[\ØÛÛÜˆÎNMXLÎÙ›Û\Ú^™NŒLœPYYXJX^]ÚYŒLL
^ËœÜİ‹ZÜ\ŞÙÜšY][\]KXÛÛ[[œÎœ™\X]
ËZ[›X^
YœŠJ__PYYXJX^]ÚY
^ËœÜİ‹XÚ\YÜšYÙÜšY][\]KXÛÛ[[œÎŒYœŸKœÜİ‹ZÜ\ŞÙÜšY][\]KXÛÛ[[œÎœ™\X]
‹Z[›X^
YœŠJ_KœÜİ‹Y\ÚZXYØ[YÛ‹Z][\Î™›^\İ\Ù›^Y\™Xİ[Û˜ÛÛ[[Ÿ_XÂ‚™[˜İ[ÛˆØ\\™J
^ØÛÛœİÛ]Ú[™İË™™]ÚÚYŠÚ[™İË—×ÜÜİ‘™]Ú
\™]\›İÚ[™İË—×ÜÜİ‘™]Ú]YNİÚ[™İË™™]ÚY[˜İ[ÛŠ[œ][š]
^İ^ØÛÛœİZ[š]	‰š[š]šXY\œÎÚYŠ
^ÚYŠ[œİ[˜Ù[ÙˆXY\œÊTËÚÙ[Z™Ù]
	Ğ]]Üš^˜][Û‰Ê_ËÚÙ[Ù[ÙHËÚÙ[Z]]Üš^˜][ÛŸ˜]]Üš^˜][ÛŸËÚÙ[Ÿ_XØ]Ú
Ê^ß\™]\›ˆÛ˜\J\Ë\™İ[Y[Ê__XØ\\™J
NÂ™[˜İ[Ûˆ›Ûİİ˜\]]ÚÙ[Š
^İ^ÚYŠËÚÙ[Š\™]\›ØÛÛœİÙ^\ÏV×NÙ›ÜŠ]OLÚOØØ[İÜ˜YÙK›[™İÚJÊÊ^ØÛÛœİÏ[ØØ[İÜ˜YÙKšÙ^JJ_	ÉÎÚYŠİÚÙ[ŸXØÙ\Üß]]ÚK\İ
ÊJZÙ^\Ëœ\Ú
Ê_Y›ÜŠÛÛœİÈÙˆÙ^\Ê^ØÛÛœİ[ØØ[İÜ˜YÙK™Ù]][JÊNÚYŠ]ŠXÛÛ[YNİ^ØÛÛœİR”ÓÓ‹œ\œÙJŠNØÛÛœİZË˜XØÙ\ÜßË˜XØÙ\Ü×İÚÙ[ŸËÚÙ[ŸË™]OË˜XØÙ\ÜßË™]OËÚÙ[ÚYŠ
^ÔËÚÙ[Tİš[™Ê
Kœİ\ÕÚ]
	Ğ™X\™\ˆ	ÊOÔİš[™Ê
N‰Ğ™X\™\ˆ	ÊİÜ™]\›Ÿ_XØ]Ú
Ê^ßZYŠ×™X\™\—ÊËÚK\İ
Š_‹›[™İŒŒ
^ÔËÚÙ[K×™X\™\—ÊËÚK\İ
ŠOİ‰Ğ™X\™\ˆ	ÊİÜ™]\›Ÿ__XØ]Ú
Ê^ß_B˜\Ş[˜È[˜İ[Ûˆ\J]Ü^ßJ^Ø›Ûİİ˜\]]ÚÙ[Š
NØÛÛœİSØš™Xİ˜\ÜÚYÛŠßKÜšXY\œßßJNÚYŠËÚÙ[ŠZ]]Üš^˜][ÛTËÚÙ[ØÛÛœİ™\OSØš™Xİ˜\ÜÚYÛŠßKÜÚXY\œÎšØXÚN‰Û›Ë\İÜ™IËÜ™Y[X[Î‰Ú[˜ÛYIßJNÚYŠ™\K˜›ÙI‰\[Ùˆ™\K˜›ÙOOOIÛØš™Xİ	É‰ˆJ™\K˜›ÙH[œİ[˜Ù[Ùˆ›Ü›Q]JI‰ˆJ™\K˜›ÙH[œİ[˜Ù[Ùˆ›ØŠI‰ˆJ™\K˜›ÙH[œİ[˜Ù[ÙˆT“ÙX\˜Ú\˜[\ÊI‰ˆJ™\K˜›ÙH[œİ[˜Ù[Ùˆ\œ˜^PY™™\ŠJ^Ü™\K˜›ÙOR”ÓÓ‹œİš[™ÚYJ™\K˜›ÙJNÚYŠSØš™XİšÙ^\Ê
KœÛÛYJÏOšËÓİÙ\Ø\ÙJ
OOOIØÛÛ[]\IÊJZÉĞÛÛ[U\I×OIØ\XØ][Û‹ÚœÛÛ‰ÎßXÛÛœİX]ØZ]™]Ú
]™\JNØÛÛœİX]ØZ]‹^

NÛ]^ßNİ^Ù]Ò”ÓÓ‹œ\œÙJ
Nß_XØ]Ú
Ê^İ›İÈ\œ›ÜŠ	öo¶)ö,ö+ˆ6a¶)öav.v*¶*6,H6)ö,ˆ6,ö,vb6,IÊ_NÚYŠ\‹›ÚÊ]›İÈ\œ›ÜŠ™\œ›ÜŸ	ö+¶-ö)öã6,ö,vb6,IÊNÜ™]\›ˆB™[˜İ[Ûˆ\ØÊŠ^Ü™]\›ˆİš[™ÊÏÉÉÊKœ™\XÙJÖÉˆ‰×KÙËOOŠÉÉ‰Î‰É˜[\ÉË	Ï	Î‰É›ÉË	Ï‰Î‰É™İÉË	È‰Î‰Éœ][İÉË‰È‰ÉˆÌÎNÉßVÛWJJ_B‚‚™[˜İ[ÛˆÜİ”ÚİÒ[œÜXİ[ÛŠY
^Âˆ\J	ËØ\KÜØÚÛÛ\Ù\šXÙKÚ[œÜXİ[ÛœËÉÊÚY
K[ŠOÂˆÛÛœİš[Û][ÛœÏJ‹š[Û][Ûœß×JK™š[\ŠOˆZ\ĞÙ\YšXØ]Uš[Û][ÛŠ‹]_ŠJK›X\
O\[ÙˆOOIÜİš[™ÉÏİ‹]JK™š[\Š›ÛÛX[ŠNÂˆÛÛœİİÜÏJ‹œİÜß×JK™š[\ŠOœ	‰œ™š[WÜ]
NÂˆÛÛœİ[IÏ]ˆÛ\ÜÏHœÜİ‹Y]Z[YÜšY‰ÊÂˆ	Ï]ˆÛ\ÜÏHœÜİ‹Y]Z[Z][HÛX[¶*6)ö,¶,v,È6*ö*6*¸ #6ªva¶a¶+öaÏÜÛX[‰ÊÙ\ØÊ‹š[œÜXİÜ—Û˜[Y_	öa¶)öav-6+¶-IÊJÉÏØ]ˆİ[OH™›Û\Ú^™NŒLØÛÛÜˆÍÌNÛX\™Ú[‹]ÜŒÜ‰ÊÙ\ØÊ‹š[œÜXİÜ—Ü›Û_	ÉÊJÉÏÙ]Ù]‰ÊÂˆ	Ï]ˆÛ\ÜÏHœÜİ‹Y]Z[Z][HÛX[¶*¶)ö,vã6+ˆ6b6,ö)ö.v*ˆ6*6)ö,¶+öã6+ÏÜÛX[‰ÊÜÜİ’˜[[Q]J‹š[Û][Û—Ù]JJÉÈ	ÊÙ\ØÊ‹š[Û][Û—İ[Y_	ÉÊJÉÏØÙ]‰ÊÂˆ	Ï]ˆÛ\ÜÏHœÜİ‹Y]Z[Z][HÛX[¶a¶)ö+vã6aÈ6(¶avb6,¶-6ãÜÛX[‰ÊÙ\ØÊ‹™YXØ][Û˜[Ù\İšXİ	öa¶)öav-6+¶-IÊJÉÏØÙ]‰ÊÂˆ	Ï]ˆÛ\ÜÏHœÜİ‹Y]Z[Z][HÛX[¶av+ö,v,öaÏÜÛX[‰ÊÙ\ØÊ‹œØÚÛÛÛ˜[Y_	öa¶)öav-6+¶-IÊJÉÏØÙ]‰ÊÂˆ	Ï]ˆÛ\ÜÏHœÜİ‹Y]Z[Z][HÛX[¶-6,vªv*ˆ6av+6,vãÜÛX[‰ÊÙ\ØÊ‹˜ÛÛ\[WÛ˜[Y_	öa¶)öav-6+¶-IÊJÉÏØÙ]‰ÊÂˆ	Ï]ˆÛ\ÜÏHœÜİ‹Y]Z[Z][HÛX[¶o¶a6)öªOÜÛX[‰ÊÜÜİ’\˜[”]JŠJÉÏØÙ]‰ÊÂˆ	Ï]ˆÛ\ÜÏHœÜİ‹Y]Z[Z][HÛX[¶a¶b6.H6b6,va¶«È6+¶b6+ö,vbÜÛX[‰ÊÙ\ØÊ
‹™ZXÛWİ\_	ø %	ÊJÉÈÈ	ÊÊ‹™ZXÛWØÛÛÜŸ	ø %	ÊJJÉÏØÙ]‰ÊÂˆ	Ï]ˆÛ\ÜÏHœÜİ‹Y]Z[Z][HÛX[¶,v)öa¶a¶+öaÈÈ6«öb6)öaöãÜÛX[‰ÊÙ\ØÊ
‹™š]™\—ÙÙ[™\Ÿ	ø %	ÊJÉÈÈ	ÊÊ‹˜Ù\YšXØ]WÜİ]\ß	ø %	ÊJJÉÏØÙ]‰ÊÂˆ	Ï]ˆÛ\ÜÏHœÜİ‹Y]Z[Z][HÛX[¶,ö,va¶-6ã6aˆ6+6a6bÈ6.v`¶*È6av+6avb6.OÜÛX[‰ÊÜÜİ‘˜J‹œ\ÜÙ[™Ù\—Ùœ›ÛØÛİ[
JÉÈÈ	ÊÜÜİ‘˜J‹œ\ÜÙ[™Ù\—Ü™X\—ØÛİ[
JÉÈÈ	ÊÜÜİ‘˜J‹œ\ÜÙ[™Ù\—ØÛİ[
JÉÏØÙ]‰ÊÂˆ	Ï]ˆÛ\ÜÏHœÜİ‹Y]Z[Z][HÛX[¶*¶+¶a6`v)ö*ˆ6*ö*6*¸ #6-6+öaÏÜÛX[‰ÊÙ\ØÊš[Û][ÛœËš›Ú[Š	ö#	Ê_	ö*6+öb6aˆ6avb6,v+È6*ö*6*¸ #6-6+öaÉÊJÉÏØÙ]‰ÊÂˆ	Ï]ˆÛ\ÜÏHœÜİ‹Y]Z[Z][Hˆİ[OH™ÜšYXÛÛ[[ŒKËLHÛX[¶av+va6*6)ö,¶+öã6+ÏÜÛX[‰ÊÙ\ØÊ‹›ØØ][Û—İ^	öa¶)öav-6+¶-IÊJÉÏØÙ]‰ÊÂˆ	Ï]ˆÛ\ÜÏHœÜİ‹Y]Z[Z][Hˆİ[OH™ÜšYXÛÛ[[ŒKËLHÛX[¶*¶b6-¶ã6+v)ö*ÜÛX[‰ÊÙ\ØÊ‹™\ØÜš\[ÛŸ	ø %	ÊJÉÏØÙ]‰ÊÂˆ	ÏÙ]‰ÊÂˆ
İÜË›[™İÉÏ]ˆİ[OH›X\™Ú[‹]ÜŒMİ[OH›X\™Ú[Œ¶*¶-v)öb6ã6,H6*6)ö,¶+öã6+È6b6*6)ö,¶,v,öãÚ]ˆİ[OH™\Ü^N™ÜšYÙÜšY][\]KXÛÛ[[œÎœ™\X]
]]ËYš]Z[›X^
ŒŒYœŠJNÙØ\ŒL‰ÊÜİÜË›X\

JOO‰ÏšYİ\™Hİ[OH›X\™Ú[ŒØ›Ü™\Œ\ÛÛYÙMNYNØ›Ü™\‹\˜Y]\ÎŒLœÛİ™\™›İÎšY[Ø˜XÚÙÜ›İ[™ˆÙ˜Y˜ˆ[YÈÜ˜ÏH‰ÊÙ\ØÊ™š[WÜ]
JÉÈˆ[H¶*¶-vb6ã6,H6*6)ö,¶+öã6+È	ÊÊJÌJJÉÈˆİ[OH™\Ü^N˜›ØÚÎİÚYŒL	NÛX^ZZYÚŒÍŒÛØš™XİYš]˜ÛÛZ[Ø˜XÚÙÜ›İ[™ˆÙŒ™ÈˆÛ™\œ›ÜH\Ëœİ[K™\Ü^OW	Û›Û™W	Îİ\Ë›™^[[Y[ÚX›[™Ëœİ[K™\Ü^OW	Ø›ØÚ×	ÈšYØØ\[Ûˆİ[OH™\Ü^N››Û™NÜY[™ÎŒLœØÛÛÜˆØŒÌNÙ›Û\Ú^™NŒL\¶*¶-vb6ã6,H6)ö,ˆ6av,öã6,H6,6+¶ã6,vaø #6-6+öaÈ6`¶)ö*6a6*6)ö,v«ö,6)ö,vã6a¶ã6,ö*‹ÙšYØØ\[ÛÙšYİ\™O‰ÊKš›Ú[Š	ÉÊJÉÏÙ]Ù]‰Î‰Ï]ˆÛ\ÜÏHœÜİ‹[\ÙÈˆİ[OH›X\™Ú[‹]ÜŒM¶*6,v)öã6)öã6aˆ6*6)ö,¶+öã6+È6*¶-vb6ã6,vã6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‹Ù]‰ÊNÂˆÜİ“[Ù[
	ö+6,¶)¶ã6)ö*ˆ6ªv)öava6*6)ö,¶+öã6+È6b6*6)ö,¶,v,öã	Ë[\Ş[˜Ê
OOYJNÂˆÛÛœİ[Ù[YØİ[Y[œ]Y\TÙ[XİÜŠ	ËœÜİ‹Y›Ü›K[[Ù[	ÊNÚYŠ[Ù[
^Û[Ù[œ]Y\TÙ[XİÜŠ	ËœÜİ‹\İX›Z]	ÊK^ÛÛ[Iö*6,ö*¶a‰ÎÛ[Ù[œ]Y\TÙ[XİÜŠ	ËœÜİ‹XØ[˜Ù[	ÊKœİ[K™\Ü^OIÛ›Û™IÎßBˆJK˜Ø]Ú
OO˜[\
K›Y\ÜØYÙ_	ö+6,¶)¶ã6)ö*ˆ6*6)ö,¶+öã6+È6+ö,vã6)ö`v*ˆ6a¶-6+Ë‰ÊJNÂŸB™[˜İ[Ûˆ\ĞÙ\YšXØ]Uš[Û][ÛŠŠ^ÂˆÛÛœİÏTİš[™ÊÏÉÉÊKœ™\XÙJÖ×LŒ×LŒ—KÙË	È	ÊKœ™\XÙJ×ÊËÙË	È	ÊKš[J
NÂˆ™]\›ˆö«öb6)öaöãÊ¶-va6)ö+vã6*Ÿ6-va6)ö+vã6*—Ê¶av.v*¶*6,_6+ö)ö-6*¶a—Ê¶ã6)×Ê¶a¶+ö)ö-6*¶a‹Ë\İ
ÊNÂŸB‚™[˜İ[ÛˆÜİ“[Ù[
]K[Û”Ø]™J^ØÛÛœİOYØİ[Y[˜Ü™X]Q[[Y[
	Ù]‰ÊNÛK˜Û\ÜÓ˜[YOIÜÜİ‹Y›Ü›K[[Ù[	ÎÛKš[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹Y›Ü›KX›Ş]ˆÛ\ÜÏHœÜİ‹Y›Ü›KZXY‰ÊÙ\ØÊ]JJÉÏØ]Ûˆ\OH˜]ÛˆˆÛ\ÜÏHœÜİ‹XÛÜÙH¶*6,ö*¶aØ]ÛÙ]]ˆÛ\ÜÏHœÜİ‹Y›Ü›KX›ÙH‰ÊÚ[
ÉÏÙ]]ˆÛ\ÜÏHœÜİ‹Y›Ü›KY›Ûİ]Ûˆ\OH˜]ÛˆˆÛ\ÜÏHœÜİ‹XØ[˜Ù[[¶)öa¶-v,v)ö`OØ]Û]Ûˆ\OH˜]ÛˆˆÛ\ÜÏHœÜİ‹\İX›Z]¶,6+¶ã6,vaÏØ]ÛÙ]Ù]‰ÎÙØİ[Y[˜›ÙK˜\[™Ú[
JNØÛÛœİÛÜÙOJ
OO›Kœ™[[İ™J
NÛKœ]Y\TÙ[XİÜŠ	ËœÜİ‹XÛÜÙIÊK›Û˜ÛXÚÏXÛÜÙNÛKœ]Y\TÙ[XİÜŠ	ËœÜİ‹XØ[˜Ù[	ÊK›Û˜ÛXÚÏXÛÜÙNÛKœ]Y\TÙ[XİÜŠ	ËœÜİ‹\İX›Z]	ÊK›Û˜ÛXÚÏX\Ş[˜Ê
OOØÛÛœİÚÏX]ØZ]Û”Ø]™JJNÚYŠÚÈOOY˜[ÙJXÛÜÙJ
_NÜ™]\›ˆ_B™[˜İ[ÛˆÜİÛÛ™š\›J]K›ÙKÛ–Y\Ê^ØÛÛœİOYØİ[Y[˜Ü™X]Q[[Y[
	Ù]‰ÊNÛK˜Û\ÜÓ˜[YOIÜÜİ‹Y›Ü›K[[Ù[	ÎÛKš[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹Y›Ü›KX›Ş]ˆÛ\ÜÏHœÜİ‹Y›Ü›KZXY‰ÊÙ\ØÊ]JJÉÏØ]Ûˆ\OH˜]ÛˆˆÛ\ÜÏHœÜİ‹XÛÜÙH¶*6,ö*¶aØ]ÛÙ]]ˆÛ\ÜÏHœÜİ‹Y›Ü›KX›ÙH]ˆÛ\ÜÏHœÜİ‹[\ÙÈ‰ÊØ›ÙJÉÏÙ]Ù]]ˆÛ\ÜÏHœÜİ‹Y›Ü›KY›Ûİ]Ûˆ\OH˜]ÛˆˆÛ\ÜÏHœÜİ‹XØ[˜Ù[[¶*6)ö,¶«ö-6*Ø]Û]Ûˆ\OH˜]ÛˆˆÛ\ÜÏHœÜİ‹\İX›Z]¶*¶(öã6ã6+ÏØ]ÛÙ]Ù]‰ÎÙØİ[Y[˜›ÙK˜\[™Ú[
JNØÛÛœİÛÜÙOJ
OO›Kœ™[[İ™J
NÛKœ]Y\TÙ[XİÜŠ	ËœÜİ‹XÛÜÙIÊK›Û˜ÛXÚÏXÛÜÙNÛKœ]Y\TÙ[XİÜŠ	ËœÜİ‹XØ[˜Ù[	ÊK›Û˜ÛXÚÏXÛÜÙNÛKœ]Y\TÙ[XİÜŠ	ËœÜİ‹\İX›Z]	ÊK›Û˜ÛXÚÏX\Ş[˜Ê
OOÛKœ]Y\TÙ[XİÜŠ	ËœÜİ‹\İX›Z]	ÊK™\ØX›Y]YNİ^Ø]ØZ]Û–Y\Ê
NØÛÜÙJ
_XØ]Ú
J^Ø[\
K›Y\ÜØYÙJNÛKœ]Y\TÙ[XİÜŠ	ËœÜİ‹\İX›Z]	ÊK™\ØX›YY˜[Ù__NÜ™]\›ˆ_B™[˜İ[Ûˆ\İšXİÙ^JŠ^ÂˆÛÛœİÏTİš[™ÊÏÉÉÊKš[J
Bˆœ™\XÙJÖöhvjWKÙËÚO‰ÌLŒÍMÎIÖÉöh6hvh¶höi6ivi¶iöj6jIËš[™^ÙŠÚ
WJBˆœ™\XÙJÖöìvîWKÙËÚO‰ÌLŒÍMÎIÖÉöì6ìvì¶ìöí6íví¶íöî6îIËš[™^ÙŠÚ
WJBˆœ™\XÙJ×Š6a¶)ö+vã6aß6ava¶-ö`¶aÊV××LŒ×LŒ—J‹Ë	ÉÊBˆœ™\XÙJÖ××LŒ×LŒ—JËÙË	ÉÊNÂˆ™]\›ˆÎÂŸB˜\Ş[˜È[˜İ[ÛˆÜİ‘[]Q›Ü›JÚ[™›İËØY
^ÂˆÛÛœİ\›İßßK\ĞÛÛ\[OZÚ[™OOIØÛÛ\[šY\ÉÎÛ]ÛÛ\[šY\ÏV×K\İšXİÏV×NÂˆYŠZ\ĞÛÛ\[J^Âˆ^ÂˆÛÛœİØÜ‹\—OX]ØZ]›ÛZ\ÙK˜[
Ø\J	ËØ\KÜØÚÛÛ\Ù\šXÙKØÛÛ\[šY\ÏÛ[Z]LŒ	ÊK\J	ËØ\KÜØÚÛÛ\Ù\šXÙKÛY]IÊWJNÂˆÛÛ\[šY\ÏXÜ‹š][\ß×NÙ\İšXİÏ[\‹™\İšXİß×NÂˆXØ]Ú
J^Ø[\
	ö`vaö,v,ö*ˆ6-6,vªv*¸ #6aö)È6ã6)È6a¶b6)ö+vã6+ö,vã6)ö`v*ˆ6a¶-6+Îˆ	ÊÙK›Y\ÜØYÙJNÜ™]\›ŸBˆBˆÛÛœİÙ[XİYÛÛ\[OS[X™\Š‹˜ÛÛ\[WÚY
NÂˆÛÛœİÙ[XİY\İšXİY\İšXİË™š[™
O™\İšXİÙ^J
OOOY\İšXİÙ^J‹™YXØ][Û˜[Ù\İšXİ
JNÂˆÛÛœİ\İšXİ˜[YO\Ù[XİY\İšXİOO][™Yš[™YÔİš[™ÊÙ[XİY\İšXİ
N‰ÉÎÂˆÛÛœİ[Z\ĞÛÛ\[BˆÉÏ]ˆÛ\ÜÏHœÜİ‹Y›Ü›KYÜšYX™[¶a¶)öaH6-6,vªv*[œ]YH™Y‹[˜[YHˆÛ\ÜÏHœÜİ‹Z[œ]ˆ˜[YOH‰ÊÙ\ØÊ‹›˜[Y_	ÉÊJÉÈÛX™[X™[¶a¶)öaH6av+öã6,v.v)öava[œ]YH™Y‹[X[˜YÙ\ˆˆÛ\ÜÏHœÜİ‹Z[œ]ˆ˜[YOH‰ÊÙ\ØÊ‹›X[˜YÙ\—Û˜[Y_	ÉÊJÉÈÛX™[X™[¶avb6*6)öã6a6av+öã6,v.v)öava[œ]YH™Y‹[X[˜YÙ\‹[[Øš[HˆÛ\ÜÏHœÜİ‹Z[œ]ˆ[œ][ÙOH[ˆ˜[YOH‰ÊÙ\ØÊ‹›X[˜YÙ\—Û[Øš[_	ÉÊJÉÈÛX™[X™[¶*¶a6`vaˆ6*ö)ö*6*[œ]YH™Y‹[[™[™HˆÛ\ÜÏHœÜİ‹Z[œ]ˆ[œ][ÙOH[ˆ˜[YOH‰ÊÙ\ØÊ‹›[™[™WÜÛ™_‹œÛ™_	ÉÊJÉÈÛX™[X™[¶(¶+ö,v,Ï[œ]YH™Y‹XY™\ÜÈˆÛ\ÜÏHœÜİ‹Z[œ]ˆ˜[YOH‰ÊÙ\ØÊ‹˜Y™\Üß	ÉÊJÉÈÛX™[X™[¶.v,v-ˆ6+6.¶,v)ö`vã6)öã6ã[œ]YH™Y‹[]ˆÛ\ÜÏHœÜİ‹Z[œ]ˆ[œ][ÙOH™XÚ[X[ˆ˜[YOH‰ÊÙ\ØÊ‹›]]YOÏÉÉÊJÉÈÛX™[X™[¶-öb6a6+6.¶,v)ö`vã6)öã6ã[œ]YH™Y‹[™ÈˆÛ\ÜÏHœÜİ‹Z[œ]ˆ[œ][ÙOH™XÚ[X[ˆ˜[YOH‰ÊÙ\ØÊ‹›Û™Ú]YOÏÉÉÊJÉÈÛX™[X™[¶av+ö)ö,v,È6*ö*6*¸ #6-6+öaÏ[œ]YH™Y‹\™YÚ\İ\™Y\ØÚÛÛÈˆÛ\ÜÏHœÜİ‹Z[œ]ˆ\OH›[X™\ˆˆZ[HŒˆ˜[YOH‰ÊÙ\ØÊ‹œ™YÚ\İ\™YÜØÚÛÛØÛİ[ÏÌ
JÉÈÛX™[X™[¶*¶.v+ö)ö+È6a¶av)öã6a¶+ö«ö)öa[œ]YH™Y‹\™\™\Ù[]]™\ÈˆÛ\ÜÏHœÜİ‹Z[œ]ˆ\OH›[X™\ˆˆZ[HŒˆ˜[YOH‰ÊÙ\ØÊ‹œ™\™\Ù[]]™WØÛİ[ÏÌ
JÉÈÛX™[X™[¶b6-¶.vã6*Ù[XİYH™Y‹\İ]\ÈˆÛ\ÜÏHœÜİ‹Z[œ]Ü[Ûˆ	ÊÊ
‹œİ]\ß	ö`v.v)öa	ÊOOOIö`v.v)öa	ÏÉÜÙ[XİY	Î‰ÉÊJÉÏ¶`v.v)öaÛÜ[ÛÜ[Ûˆ	ÊÊ
‹œİ]\ß	ö`v.v)öa	ÊOOOIö*¶.va6ã6`‰ÏÉÜÙ[XİY	Î‰ÉÊJÉÏ¶*¶.va6ã6`ÛÜ[ÛÜ[Ûˆ	ÊÊ
‹œİ]\ß	ö`v.v)öa	ÊOOOIö.¶ã6,v`v.v)öa	ÏÉÜÙ[XİY	Î‰ÉÊJÉÏ¶.¶ã6,v`v.v)öaÛÜ[ÛÜÙ[XİÛX™[X™[¶*¶ªvavã6a6o¶,vb6`v)öã6aÙ[XİYH™Y‹\›Ùš[HˆÛ\ÜÏHœÜİ‹Z[œ]Ü[Ûˆ˜[YOHŒHˆ	ÊÊ[X™\Š‹œ›Ùš[WØÛÛ\]JOÉÜÙ[XİY	Î‰ÉÊJÉÏ¶*¶ªvavã6aÛÜ[ÛÜ[Ûˆ˜[YOHŒˆ	ÊÊS[X™\Š‹œ›Ùš[WØÛÛ\]JOÉÜÙ[XİY	Î‰ÉÊJÉÏ¶a¶)ö`¶-OÛÜ[ÛÜÙ[XİÛX™[Ù]‰Âˆ‰Ï]ˆÛ\ÜÏHœÜİ‹Y›Ü›KYÜšYX™[¶a¶)öaH6av+ö,v,öaÏ[œ]YH™Y‹[˜[YHˆÛ\ÜÏHœÜİ‹Z[œ]ˆ˜[YOH‰ÊÙ\ØÊ‹›˜[Y_	ÉÊJÉÈÛX™[X™[¶ªv+È6av+ö,v,öaÏ[œ]YH™Y‹XÛÙHˆÛ\ÜÏHœÜİ‹Z[œ]ˆ˜[YOH‰ÊÙ\ØÊ‹˜ÛÙ_	ÉÊJÉÈÛX™[X™[¶a¶)ö+vã6aÈ6(¶avb6,¶-6ãÙ[XİYH™Y‹Y\İšXİˆÛ\ÜÏHœÜİ‹Z[œ]Ü[Ûˆ˜[YOHˆ¶)öa¶*¶+¶)ö*6ªva¶ã6+ÏÛÜ[Û‰ÊÙ\İšXİË›X\
O‰ÏÜ[Ûˆ˜[YOH‰ÊÙ\ØÊ
JÉÈˆ	ÊÊİš[™Ê
OOOY\İšXİ˜[YOÉÜÙ[XİY	Î‰ÉÊJÉÏ‰ÊÙ\ØÊ
JÉÏÛÜ[Û‰ÊKš›Ú[Š	ÉÊJÉÏÜÙ[XİÛX™[X™[¶a¶b6.H6av+ö,v,öaÏÙ[XİYH™Y‹YÙ[™\ˆˆÛ\ÜÏHœÜİ‹Z[œ]Ü[Ûˆ	ÊÊ
‹™Ù[™\Ÿ	öa¶)öav-6+¶-IÊOOOIö+ö+¶*¶,v)öa¶aÉÏÉÜÙ[XİY	Î‰ÉÊJÉÏ¶+ö+¶*¶,v)öa¶aÏÛÜ[ÛÜ[Ûˆ	ÊÊ
‹™Ù[™\Ÿ	öa¶)öav-6+¶-IÊOOOIöo¶,ö,v)öa¶aÉÏÉÜÙ[XİY	Î‰ÉÊJÉÏ¶o¶,ö,v)öa¶aÏÛÜ[ÛÜ[Ûˆ	ÊÊ
‹™Ù[™\Ÿ	öa¶)öav-6+¶-IÊOOOIöa¶)öav-6+¶-IÏÉÜÙ[XİY	Î‰ÉÊJÉÏ¶a¶)öav-6+¶-OÛÜ[ÛÜÙ[XİÛX™[X™[¶-6,vªv*ˆ6av+6,vã6,ö,vb6ã6,ÏÙ[XİYH™Y‹XÛÛ\[HˆÛ\ÜÏHœÜİ‹Z[œ]Ü[Ûˆ˜[YOHŒ¶a¶)öav-6+¶-OÛÜ[Û‰ÊØÛÛ\[šY\Ë›X\
O‰ÏÜ[Ûˆ˜[YOH‰ÊŞšY
ÉÈˆ	ÊÊÙ[XİYÛÛ\[OOOS[X™\ŠšY
OÉÜÙ[XİY	Î‰ÉÊJÉÏ‰ÊÙ\ØÊ›˜[YJJÉÏÛÜ[Û‰ÊKš›Ú[Š	ÉÊJÉÏÜÙ[XİÛX™[X™[¶(¶+ö,v,Ï[œ]YH™Y‹XY™\ÜÈˆÛ\ÜÏHœÜİ‹Z[œ]ˆ˜[YOH‰ÊÙ\ØÊ‹˜Y™\Üß	ÉÊJÉÈÛX™[Ù]‰ÎÂˆ™]\›ˆÜİ“[Ù[
\ĞÛÛ\[OÊ‹šYÉöb6ã6,v)öã6-6-6,vªv*‰Î‰ö)ö`v,¶b6+öaˆ6-6,vªv*‰ÊNŠ‹šYÉöb6ã6,v)öã6-6av+ö,v,öaÉÎ‰ö)ö`v,¶b6+öaˆ6av+ö,v,öaÉÊK[\Ş[˜ÈOOÂˆÛÛœİ›ÙOZ\ĞÛÛ\[BˆŞÛ˜[YN›Kœ]Y\TÙ[XİÜŠ	ÈÙY‹[˜[YIÊK˜[YKX[˜YÙ\—Û˜[YN›Kœ]Y\TÙ[XİÜŠ	ÈÙY‹[X[˜YÙ\‰ÊK˜[YKX[˜YÙ\—Û[Øš[N›Kœ]Y\TÙ[XİÜŠ	ÈÙY‹[X[˜YÙ\‹[[Øš[IÊK˜[YK[™[™WÜÛ™N›Kœ]Y\TÙ[XİÜŠ	ÈÙY‹[[™[™IÊK˜[YKÛ™N›Kœ]Y\TÙ[XİÜŠ	ÈÙY‹[[™[™IÊK˜[YKY™\ÜÎ›Kœ]Y\TÙ[XİÜŠ	ÈÙY‹XY™\ÜÉÊK˜[YK]]YN›Kœ]Y\TÙ[XİÜŠ	ÈÙY‹[]	ÊK˜[YKÛ™Ú]YN›Kœ]Y\TÙ[XİÜŠ	ÈÙY‹[™ÉÊK˜[YK™YÚ\İ\™YÜØÚÛÛØÛİ[›Kœ]Y\TÙ[XİÜŠ	ÈÙY‹\™YÚ\İ\™Y\ØÚÛÛÉÊK˜[YK™\™\Ù[]]™WØÛİ[›Kœ]Y\TÙ[XİÜŠ	ÈÙY‹\™\™\Ù[]]™\ÉÊK˜[YKİ]\Î›Kœ]Y\TÙ[XİÜŠ	ÈÙY‹\İ]\ÉÊK˜[YK›Ùš[WØÛÛ\]N›Kœ]Y\TÙ[XİÜŠ	ÈÙY‹\›Ùš[IÊK˜[YOOOIÌIßBˆÛ˜[YN›Kœ]Y\TÙ[XİÜŠ	ÈÙY‹[˜[YIÊK˜[YKÛÙN›Kœ]Y\TÙ[XİÜŠ	ÈÙY‹XÛÙIÊK˜[YKYXØ][Û˜[Ù\İšXİ›Kœ]Y\TÙ[XİÜŠ	ÈÙY‹Y\İšXİ	ÊK˜[YKÙ[™\›Kœ]Y\TÙ[XİÜŠ	ÈÙY‹YÙ[™\‰ÊK˜[YKÛÛ\[WÚY›Kœ]Y\TÙ[XİÜŠ	ÈÙY‹XÛÛ\[IÊK˜[Y_[Y™\ÜÎ›Kœ]Y\TÙ[XİÜŠ	ÈÙY‹XY™\ÜÉÊK˜[YK]]YN›Kœ]Y\TÙ[XİÜŠ	ÈÙY‹[]	ÊOË˜[Y_[Û™Ú]YN›Kœ]Y\TÙ[XİÜŠ	ÈÙY‹[™ÉÊOË˜[Y_[NÂˆ^Ø]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKÉÊÚÚ[™
Ê‹šYÉËÉÊÜ‹šY‰ÉÊKÛY]Ùœ‹šYÉÔU	Î‰ÔÔÕ	Ë›Ù_JNØ]ØZ]ØY

NÜ™]\›ˆY_XØ]Ú
J^Ø[\
K›Y\ÜØYÙJNÜ™]\›ˆ˜[Ù_BˆJBŸB™[˜İ[Ûˆ™\ÛÛ™TØÚÛÛYÙRÜİ
\™Ù]
^ÂšYŠ\™Ù]	‰\™Ù]››ÙU\OOOLJ\™]\›ˆÚÜİ\™Ù]İÛ™Y™˜[Ù_NÂ˜ÛÛœİÙ[ÏVÉÛXZ[‰Ë	Ë›XZ[‹XÛÛ[	Ë	Ë˜ÛÛ[	Ë	ËœYÙKXÛÛ[	Ë	ÖÜ›ÛOH›XZ[ˆ—I×NÂ™›ÜŠÛÛœİÙ[ÙˆÙ[Ê^ØÛÛœİ[YØİ[Y[œ]Y\TÙ[XİÜŠÙ[
NÚYŠ[	‰™[™Ù]›İ[™[™ĞÛY[™Xİ

KÚYL
\™]\›ˆÚÜİ™[İÛ™Y™˜[Ù__B˜ÛÛœİÜİYØİ[Y[˜Ü™X]Q[[Y[
	Ù]‰ÊNÚÜİ˜Û\ÜÓ˜[YOIÜÜİ‹\YÙKZÜİ	ÎÂ˜ÛÛœİ›ÛİYØİ[Y[œ]Y\TÙ[XİÜŠ	ÈÜ›Ûİ	Ê_Øİ[Y[˜›ÙNÜ›Ûİ˜\[™Ú[
Üİ
NÂœ™]\›ˆÚÜİİÛ™YY_BŸB™[˜İ[Ûˆ[İ[ØÚÛÛX\
ÛÛZ[™\‹›İÜÊ^ÂšYŠËœØÚÛÛX\	‰”ËœØÚÛÛX\œ™[[İ™J^İ^ÔËœØÚÛÛX\œ™[[İ™J
_XØ]Ú
Ê^ß_B˜ÛÛZ[™\‹š[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹[X\]Ü˜\]ˆYHœÜİ‹\ØÚÛÛ[X\ˆÛ\ÜÏHœÜİ‹[X\Ù]]ˆÛ\ÜÏHœÜİ‹[X\Z[™›È¶avb6`¶.vã6*ˆ6av+ö)ö,v,ÏØ]ˆYHœÜİ‹\ØÚÛÛ\Ú[Èˆİ[OH›X\™Ú[‹]ÜŒLÙ]Ù]Ù]‰ÎÂ˜ÛÛœİX\[XÛÛZ[™\‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹\ØÚÛÛ[X\	ÊNÚYŠ]Ú[™İË“
^ÛX\[š[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹[X\Y[\H¶ªv*¶)ö*6+¶)öa¶aÈ6a¶`¶-6aÈ6+ö,H6+ö,ö*¶,v,È6a¶ã6,ö*‹Ù]‰ÎÜ™]\›ŸB˜ÛÛœİX\S›X\
X\[Ş›ÛÛPÛÛ›ÛYK]šX][ÛÛÛ›ÛY_JKœÙ]šY]ÊÌÍ‹ŒMÌ‹NKŒ×KLJNÓ[S^Y\Š	ÚÎ‹ËŞÜßK[K›Ü[œİ™Y]X\›Ü™ËŞŞŸKŞŞKŞŞ_Kœ™ÉËÛX^›ÛÛNŒNK]šX][Û‰ğªHÜ[”İ™Y]X\	ßJK˜YÊX\
NÔËœØÚÛÛX\[X\Â˜ÛÛœİ\İXÛÛZ[™\‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹\ØÚÛÛ\Ú[ÉÊK›İ[™ÏV×NÛ]Ûİ[LÂŠ›İÜß×JK™›Ü‘XXÚ
OØÛÛœİ]S[X™\Š‹›]]YJK™ÏS[X™\Š‹›Û™Ú]YJNÚYŠS[X™\‹š\Ñš[š]J]
_S[X™\‹š\Ñš[š]J™ÊJ\™]\›ØÛİ[
ÊÎØ›İ[™Ëœ\Ú
Û]™×JNØÛÛœİX\šÙ\S›X\šÙ\ŠÛ]™×JK˜YÊX\
NØÛÛœİÛÛ\[OY\ØÊ‹˜ÛÛ\[WÛ˜[Y\ß	öa¶)öav-6+¶-IÊNÛX\šÙ\‹˜š[™Ü\
	Ï]ˆ\Hœˆİ[OH™›ÛY˜[Z[N•˜^š\›X]‹ZÛXNÛZ[‹]ÚYŒŒŒ‰ÊÙ\ØÊ‹›˜[Y_	öav+ö,v,öaÉÊJÉÏØ]¶a¶)ö+vã6aÎˆ	ÊÙ\ØÊ‹™YXØ][Û˜[Ù\İšXİ	öa¶)öav-6+¶-IÊJÉÏÙ]]¶a¶b6.Nˆ	ÊÙ\ØÊ‹™Ù[™\Ÿ	öa¶)öav-6+¶-IÊJÉÏÙ]]¶-6,vªv*ˆ6av+6,vãˆ	ÊØÛÛ\[JÉÏÙ]]¶(¶+ö,v,Îˆ	ÊÙ\ØÊ‹˜Y™\Üß	ö*ö*6*ˆ6a¶-6+öaÉÊJÉÏÙ]Ù]‰ÊNØÛÛœİYØİ[Y[˜Ü™X]Q[[Y[
	Ø]Û‰ÊNØ‹\OIØ]Û‰ÎØ‹˜Û\ÜÓ˜[YOIÜÜİ‹\ØÚÛÛ\XÚÉÎØ‹š[›™\’SIÏ‰ÊÙ\ØÊ‹›˜[Y_	öav+ö,v,öaÉÊJÉÏØ]ˆİ[OH™›Û\Ú^™NŒL\ØÛÛÜˆÍÌNÛX\™Ú[‹]ÜŒÜ‰ÊÙ\ØÊ‹™YXØ][Û˜[Ù\İšXİ	ÉÊJÉÈ8 (ˆ	ÊØÛÛ\[JÉÏÙ]‰ÎØ‹›Û˜ÛXÚÏJ
OOÛX\œÙ]šY]ÊÛ]™×KMÊNÛX\šÙ\‹›Ü[”Ü\

_NÛ\İ˜\[™Ú[
Š_JNÂšYŠXÛİ[
[\İš[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹[\ÙÈ¶*6,v)öã6av+ö)ö,v,È6`v.va6ã6av+¶*¶-v)ö*ˆ6+6.¶,v)ö`vã6)öã6ã6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‹Ù]‰ÎÙ[ÙHYŠ›İ[™Ë›[™İOOLJ[X\œÙ]šY]Ê›İ[™ÖÌKMŠNÙ[ÙHX\™š]›İ[™Ê›İ[™ËÜY[™Î–ÌKWKX^›ÛÛNŒMŸJNÂœÙ][Y[İ]


OO›X\š[˜[Y]TÚ^™J
KL
NÂŸB™[˜İ[ÛˆÜİ”ÚİÔØÚÛÛ\İÜJØÚÛÛYšYÙÙ\Š^ÂˆÛÛœİYS[X™\ŠØÚÛÛY
NÚYŠZY
\™]\›ÂˆYŠšYÙÙ\Š]šYÙÙ\‹™\ØX›Y]YNÂˆ\J	ËØ\KÜØÚÛÛ\Ù\šXÙKÜØÚÛÛËÉÊÚY
ÉËÚ[œÜXİ[ÛœÉÊK[Š]OOÂˆÛÛœİ][\ÏY]Kš][\ß×NÂˆÛÛœİ[Z][\Ë›[™İÉÏ]ˆİ[OH™\Ü^N™ÜšYÙØ\‰ÊÚ][\Ë›X\
O‰Ï]ˆİ[OH™\Ü^N™ÜšYÙÜšY][\]KXÛÛ[[œÎ›Z[›X^
YœŠH]]ÎÙØ\ŒLØ[YÛ‹Z][\Î˜Ù[\ÜY[™ÎŒLØ›Ü™\Œ\ÛÛYÙMNYNØ›Ü™\‹\˜Y]\ÎŒL]‰ÊÙ\ØÊ
‹š[Û][Û—Ù]_	ö*6+öb6aˆ6*¶)ö,vã6+‰ÊJÉÈ	ÊÊ‹š[Û][Û—İ[Y_	ÉÊJJÉÏØ]ˆİ[OH™›Û\Ú^™NŒL\ØÛÛÜˆÍÌNÛX\™Ú[‹]Ü¶o¶a6)öªNˆ	ÊÙ\ØÊ‹œ]_	öa¶)öav-6+¶-IÊJÉÈ0­È6*6)ö,¶,v,Îˆ	ÊÙ\ØÊ‹š[œÜXİÜ—Û˜[Y_	öa¶)öav-6+¶-IÊJÉÏÙ]]ˆİ[OH™›Û\Ú^™NŒL\ØÛÛÜˆÍÌNÛX\™Ú[‹]ÜŒÜ¶*¶+¶a6`v)ö*ˆ	ÊÙ\ØÊ
‹š[Û][Ûœß×JKš›Ú[Š	ö#	Ê_	ö*6+öb6aˆ6*¶+¶a6`H6*ö*6*¸ #6-6+öaÉÊJÉÏÙ]Ù]]Ûˆ\OH˜]ÛˆˆÛ\ÜÏHœÜİ‹\›İËXˆš[X\Hˆ]K[X\Z\İÜKY]Z[H‰ÊÜ‹šY
ÉÈ¶+6,¶)¶ã6)ö*Ø]ÛÙ]‰ÊKš›Ú[Š	ÉÊJÉÏÙ]‰Î‰Ï]ˆÛ\ÜÏHœÜİ‹[\ÙÈ¶*6,v)öã6)öã6aˆ6av+ö,v,öaÈ6,ö)ö*6`¶aöe6*6)ö,¶+öã6+öã6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‹Ù]‰ÎÂˆÛÛœİ[Ù[\Üİ“[Ù[
	ö,öb6)ö*6`ˆ6*6)ö,¶+öã6+È6av+ö,v,öaÈ8 %	ÊÊ]KœØÚÛÛË›˜[Y_	ÉÊK[\Ş[˜Ê
OOYJNÂˆ[Ù[œ]Y\TÙ[XİÜŠ	ËœÜİ‹\İX›Z]	ÊK^ÛÛ[Iö*6,ö*¶a‰ÎÂˆ[Ù[œ]Y\TÙ[XİÜŠ	ËœÜİ‹XØ[˜Ù[	ÊKœİ[K™\Ü^OIÛ›Û™IÎÂˆ[Ù[œ]Y\TÙ[XİÜ[
	ÖÙ]K[X\Z\İÜKY]Z[IÊK™›Ü‘XXÚ
O˜‹›Û˜ÛXÚÏJ
OOØÛÛœİ[œÜXİ[Û’YX‹™]\Ù]›X\\İÜQ]Z[Û[Ù[œ™[[İ™J
NÜÜİ”ÚİÒ[œÜXİ[ÛŠ[œÜXİ[Û’Y
_JNÂˆJK˜Ø]Ú
\œO˜[\
\œ‹›Y\ÜØYÙ_	ö+ö,vã6)ö`v*ˆ6,öb6)ö*6`ˆ6*6)ö,¶+öã6+È6av+ö,v,öaÈ6a¶)öavb6`v`ˆ6*6b6+Ë‰ÊJK™š[˜[J

OOÚYŠšYÙÙ\‰‰šYÙÙ\‹š\ĞÛÛ›™XİY
]šYÙÙ\‹™\ØX›YY˜[Ù_JNÂŸB™[˜İ[Ûˆ[İ[[œÜXİ[Û“X\
ÛÛZ[™\‹›İÜË\İšXİ›İ[™\šY\Ê^ÂˆYŠXÛÛZ[™\ŸXÛÛZ[™\‹š\ĞÛÛ›™XİY
\™]\›ÂˆYŠËœØÚÛÛ[œÜXİ[Û“X\	‰”ËœØÚÛÛ[œÜXİ[Û“X\œ™[[İ™J^İ^ÔËœØÚÛÛ[œÜXİ[Û“X\œ™[[İ™J
_XØ]Ú
Ê^ß_BˆÛÛZ[™\‹š[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹[X\]Ü˜\]]ˆÛ\ÜÏHœÜİ‹[X\[YÙ[™Ü[ˆÛ\ÜÏHœÜİ‹[X\\İ]¶av+ö)ö,v,È6+ö)ö,v)öã6*6)ö,¶+öã6+Îˆ	ÊÜÜİ‘˜J
›İÜß×JK›[™İ
JÉÏÜÜ[Ü[ˆÛ\ÜÏHœÜİ‹[X\\İ]¶av,v,ˆ6î6a¶)ö+vã6aÈ6(¶avb6,¶-8 #6b6o¶,vb6,v-ÜÜ[Ù]]ˆYHœÜİ‹Z[œÜXİ[Û‹[X\ˆÛ\ÜÏHœÜİ‹[X\Ù]Ù]]ˆÛ\ÜÏHœÜİ‹[X\Z[™›È¶av+ö)ö,v,È6*6)ö,¶+öã6+ö-6+öaÏØ]ˆYHœÜİ‹Z[œÜXİ[Û‹\Ú[Èˆİ[OH›X\™Ú[‹]ÜŒLÙ]Ù]Ù]‰ÎÂˆÛÛœİX\[XÛÛZ[™\‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹Z[œÜXİ[Û‹[X\	ÊNÚYŠ[X\[
\™]\›ÚYŠ]Ú[™İË“
^ÛX\[š[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹[X\Y[\H¶ªv*¶)ö*6+¶)öa¶aÈ6a¶`¶-6aÈ6+ö,H6+ö,ö*¶,v,È6a¶ã6,ö*‹Ù]‰ÎÜ™]\›ŸBˆÛÛœİX\S›X\
X\[Ş›ÛÛPÛÛ›ÛYK]šX][ÛÛÛ›ÛY_JKœÙ]šY]ÊÌÍ‹ŒMÌ‹NKŒ×KLJNÓ[S^Y\Š	ÚÎ‹ËŞÜßK[K›Ü[œİ™Y]X\›Ü™ËŞŞŸKŞŞKŞŞ_Kœ™ÉËÛX^›ÛÛNŒNK]šX][Û‰ğªHÜ[”İ™Y]X\	ßJK˜YÊX\
NÔËœØÚÛÛ[œÜXİ[Û“X\[X\ÂˆÛÛœİ\İXÛÛZ[™\‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹Z[œÜXİ[Û‹\Ú[ÉÊNÚYŠ[\İ
^İ^ÛX\œ™[[İ™J
_XØ]Ú
Ê^ßZYŠËœØÚÛÛ[œÜXİ[Û“X\OO[X\
TËœØÚÛÛ[œÜXİ[Û“X\[[Ü™]\›ŸXÛÛœİ›İ[™ÏV×NÂˆ
\İšXİ›İ[™\šY\ß×JK™›Ü‘XXÚ
OÂˆÛÛœİÏJœÚ[ß×JK›X\
O–Ó[X™\ŠË–ÌJK[X™\ŠË–ÌWJWJK™š[\ŠO“[X™\‹š\Ñš[š]JÌJI‰“[X™\‹š\Ñš[š]JÌWJJNÂˆYŠË›[™İÊ\™]\›ÂˆÛÛœİÛOSœÛYÛÛŠËØÛÛÜ‰ÈÌL™N‰ËÙZYÚŒ‹š[ÛÛÜ‰ÈÌL™N‰Ëš[ÜXÚ]N‹ŒßJNÂˆÛK˜YÊX\
K˜š[™ÛÛ\
İš[™Ê]_	öa¶)ö+vã6aÉÊKÜ\›X[™[YK\™Xİ[Û‰ØÙ[\‰ËÛ\ÜÓ˜[YN‰ÜÜİ‹Y\İšXİ[X™[	ËÜXÚ]N‹_JNÂˆË™›Ü‘XXÚ
O˜›İ[™Ëœ\Ú

JNÂˆJNÂˆ
›İÜß×JK™›Ü‘XXÚ
OØÛÛœİ]S[X™\Š‹›]]YJK™ÏS[X™\Š‹›Û™Ú]YJNÚYŠS[X™\‹š\Ñš[š]J]
_S[X™\‹š\Ñš[š]J™ÊJ\™]\›Ø›İ[™Ëœ\Ú
Û]™×JNØÛÛœİX\šÙ\S›X\šÙ\ŠÛ]™×JK˜YÊX\
NÂˆÛÛœİÜ\IÏ]ˆ\Hœˆİ[OH™›ÛY˜[Z[N•˜^š\›X]‹ZÛXNÛZ[‹]ÚYŒŒÌ‰ÊÙ\ØÊ‹›˜[Y_	öav+ö,v,öaÉÊJÉÏØ]¶a¶)ö+vã6aÎˆ	ÊÙ\ØÊ‹™YXØ][Û˜[Ù\İšXİ	öa¶)öav-6+¶-IÊJÉÏÙ]]¶*¶.v+ö)ö+È6*6)ö,¶+öã6+Îˆ	ÊÜÜİ‘˜J‹š[œÜXİ[Û—ØÛİ[
JÉÏÙ]]¶(¶+¶,vã6aˆ6*6)ö,¶,v,Îˆ	ÊÙ\ØÊ‹›\İÚ[œÜXİÜŸ	öa¶)öav-6+¶-IÊJÉÏÙ]]¶(¶+¶,vã6aˆ6*6)ö,¶+öã6+Îˆ	ÊÙ\ØÊ‹›\İÚ[œÜXİ[Û—Ø]	öa¶)öav-6+¶-IÊJÉÏÙ]]Ûˆ\OH˜]ÛˆˆÛ\ÜÏHœÜİ‹\›İËXˆš[X\Hˆİ[OH›X\™Ú[‹]Üˆ]K[X\Z[œÜXİ[Û‹\ØÚÛÛH‰ÊÜ‹šY
ÉÈ¶,öb6)ö*6`ˆ6*6)ö,¶+öã6+ÏØ]ÛÙ]‰ÎÂˆX\šÙ\‹˜š[™Ü\
Ü\ØÛÜÙP]ÛYK]]ĞÛÜÙN™˜[ÙKÛÜÙSÛÛXÚÎ™˜[Ù_JNÛX\šÙ\‹›ÛŠ	ÜÜ\Ü[‰Ë]OØÛÛœİÜ\[Y]‹œÜ\™Ù][[Y[

NØÛÛœİ\İÜP\Ü\[Ëœ]Y\TÙ[XİÜŠ	ÖÙ]K[X\Z[œÜXİ[Û‹\ØÚÛÛIÊNÚYŠZ\İÜPŸ\İÜP‹™]\Ù]š\İÜP›İ[™OOIÌIÊ\™]\›Ú\İÜP‹™]\Ù]š\İÜP›İ[™IÌIÎÚ\İÜP‹˜Y]™[\İ[™\Š	ØÛXÚÉË]™[OÙ]™[œ™]™[Y˜][

NÙ]™[œİÜ›ÜYØ][ÛŠ
NÚYŠÚ[™İË“	‰“‘ÛQ]™[
^Ó‘ÛQ]™[œ™]™[Y˜][
]™[
NÓ‘ÛQ]™[œİÜ›ÜYØ][ÛŠ]™[
_\Üİ”ÚİÔØÚÛÛ\İÜJ\İÜP‹™Ù]]šX]J	Ù]K[X\Z[œÜXİ[Û‹\ØÚÛÛ	ÊK\İÜPŠ_J_JNØÛÛœİYØİ[Y[˜Ü™X]Q[[Y[
	Ø]Û‰ÊNØ‹\OIØ]Û‰ÎØ‹˜Û\ÜÓ˜[YOIÜÜİ‹\ØÚÛÛ\XÚÉÎØ‹š[›™\’SIÏ‰ÊÙ\ØÊ‹›˜[Y_	öav+ö,v,öaÉÊJÉÏØ]ˆİ[OH™›Û\Ú^™NŒL\ØÛÛÜˆÍÌNÛX\™Ú[‹]ÜŒÜ‰ÊÙ\ØÊ‹™YXØ][Û˜[Ù\İšXİ	ÉÊJÉÈ8 (ˆ	ÊÜÜİ‘˜J‹š[œÜXİ[Û—ØÛİ[
JÉÈ6*6)ö,¶+öã6+ÏÙ]‰ÎØ‹›Û˜ÛXÚÏJ
OOÛX\œÙ]šY]ÊÛ]™×KMÊNÛX\šÙ\‹›Ü[”Ü\

_NÛ\İ˜\[™Ú[
ŠNÂˆJNÂˆYŠX›İ[™Ë›[™İ
[X\œÙ]šY]ÊÌÍ‹ŒMÌ‹NKŒ×KLJNÙ[ÙHX\™š]›İ[™Ê›İ[™ËÜY[™Î–ÌKWKX^›ÛÛNŒLŸJNÂˆYŠJ›İÜß×JKœÛÛYJO“[X™\‹š\Ñš[š]J[X™\Š‹›]]YJJI‰“[X™\‹š\Ñš[š]J[X™\Š‹›Û™Ú]YJJJJ[\İš[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹[\ÙÈ¶av,v,ˆ6a¶b6)ö+vã6a¶av)öã6-6+ö)ö+öaÈ6-6+ö&È6aöa¶b6,ˆ6av+ö,v,öaÈ6*6)ö,¶+öã6+ö-6+öaø #6)öã6*6)È6av+¶*¶-v)ö*ˆ6+6.¶,v)ö`vã6)öã6ã6*ö*6*¸ #6-6+öaÈ6b6+6b6+È6a¶+ö)ö,v+ËÙ]‰ÎÂˆÙ][Y[İ]


OO›X\š[˜[Y]TÚ^™J
KL
NÂŸB™[˜İ[ÛˆÜİ‘˜JŠ^Ü™]\›ˆ™]È[“[X™\‘›Ü›X]
	Ù˜KRT‰ÊK™›Ü›X]
[X™\ŠŠ_
_B™[˜İ[ÛˆÜİ’˜[[Q]J˜[YJ^ÂˆYŠ]˜[YJ\™]\›ˆ	ø %	ÎÂˆÛÛœİ˜]ÏTİš[™Ê˜[YJKš[J
NÂˆYŠ×ŒVÌÍWËËWWÌKŸVËËWWÌKŸKË\İ
˜]ÊJ\™]\›ˆ˜]ËœÛXÙJL
Kœ™\XÙJËKÙË	ËÉÊKœ™\XÙJ×ÙËO‰öì6ìvì¶ìöí6íví¶íöî6îIÖÓ[X™\Š
WJNÂˆÛÛœİ[Y\İ[\K×—ÍKWÌŸKWÌŸHÌŸN—ÌŸKË\İ
˜]ÊOÜ˜]Ëœ™\XÙJ	È	Ë	Õ	ÊJÉÊÌÎŒÌ	Îœ˜]ÎÂˆÛÛœİ]O[™]È]J[Y\İ[\
NÂˆ™]\›ˆ[X™\‹š\Ó˜SŠ]K™Ù][YJ
JOÉø %	Î›™]È[‘]U[YQ›Ü›X]
	Ù˜KRT‹]KXØK\\œÚX[‰Ëİ[YV›Û™N‰Ğ\ÚXKÕZ˜[‰ËYX\‰Û[Y\šXÉË[Û‰Ì‹YYÚ]	Ë^N‰Ì‹YYÚ]	ßJK™›Ü›X]
]JNÂŸB™[˜İ[ÛˆÜİ’\˜[”]J›İÊ^ÂˆÛÛœİYÚ]Ï]O™\ØÊİš[™ÊÏÉÉÊKœ™\XÙJ×ÙËO‰öì6ìvì¶ìöí6íví¶íöî6îIÖÓ[X™\Š
WJJNÂˆÛÛœİÛÏYYÚ]Ê›İËœ]WİÛÊK™YOYYÚ]Ê›İËœ]Wİ™YJK™YÚ[ÛYYÚ]Ê›İËœ]WÜ™YÚ[Û—ØÛÙJK]\Y\ØÊ›İËœ]WÛ]\Ÿ	ÉÊNÂˆYŠ]Ûß]™Y_\™YÚ[ÛŠ\™]\›ˆ	ÏÜ[ˆÛ\ÜÏHœÜİ‹[]]Y¶o¶a6)öªH6a¶)öav-6+¶-OÜÜ[‰ÎÂˆ™]\›ˆ	ÏÜ[ˆÛ\ÜÏHœÜİ‹Z\˜[‹\]Hˆ›ÛOHš[YÈˆ\šXK[X™[H¶o¶a6)öªH	ÊİÛÊÉÈ	ÊÛ]\ŠÉÈ	Êİ™YJÉÈ6)öã6,v)öaˆ	ÊÜ™YÚ[ÛŠÉÈÜ[ˆÛ\ÜÏHœÜİ‹Z\˜[‹X˜[™Ü[ˆÛ\ÜÏHœÜİ‹Y›YËXÛÛÜœÈÜÜ[ÛX[’K”‹ÜÛX[ÜÜ[Ü[ˆÛ\ÜÏHœÜİ‹Z\˜[‹]ÛÈ‰ÊİÛÊÉÏÜÜ[Ü[ˆÛ\ÜÏHœÜİ‹Z\˜[‹[]\ˆ‰ÊÛ]\ŠÉÏÜÜ[Ü[ˆÛ\ÜÏHœÜİ‹Z\˜[‹]™YH‰Êİ™YJÉÏÜÜ[Ü[ˆÛ\ÜÏHœÜİ‹Z\˜[‹XÛÙHÛX[¶)öã6,v)öaÜÛX[‰ÊÜ™YÚ[ÛŠÉÏØÜÜ[ÜÜ[‰ÎÂŸB™[˜İ[ÛˆÜİ”ÚİÔ]Uš\Ú]Ê›İËšYÙÙ\Š^ÂˆYŠšYÙÙ\Š]šYÙÙ\‹™\ØX›Y]YNÂˆÛÛœİ[Ù[\Üİ“[Ù[
	ö,öb6)ö*6`ˆ6*6)ö,¶+öã6+È6o¶a6)öªIË	Ï]ˆÛ\ÜÏHœÜİ‹[\ÙÈˆ›ÛOHœİ]\È¶+ö,H6+v)öa6+ö,vã6)ö`v*ˆ6,öb6)ö*6`ˆ6*6)ö,¶+öã6+ø )Ù]‰Ë\Ş[˜Ê
OOYJNÂˆ[Ù[œ]Y\TÙ[XİÜŠ	ËœÜİ‹\İX›Z]	ÊK^ÛÛ[Iö*6,ö*¶a‰ÎÂˆ[Ù[œ]Y\TÙ[XİÜŠ	ËœÜİ‹XØ[˜Ù[	ÊKœİ[K™\Ü^OIÛ›Û™IÎÂˆÛÛœİ›ÙO[[Ù[œ]Y\TÙ[XİÜŠ	ËœÜİ‹Y›Ü›KX›ÙIÊNÂˆÛÛœİ\˜[\Ï[™]ÈT“ÙX\˜Ú\˜[\ÊÜ]WİÛÎœ›İËœ]WİÛß	ÉË]WÛ]\œ›İËœ]WÛ]\Ÿ	ÉË]Wİ™YNœ›İËœ]Wİ™Y_	ÉË]WÜ™YÚ[Û—ØÛÙNœ›İËœ]WÜ™YÚ[Û—ØÛÙ_	ÉË[œÜXİ[Û—ÚY”İš[™Ê›İËšY
KYÙWÜÚ^™N‰ÌŒ	ßJNÂˆÛÛœİØYYÙOX\Ş[˜ÈYÙOOÂˆ\˜[\ËœÙ]
	ÜYÙIËİš[™ÊYÙJJNØ›ÙKš[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹[\ÙÈˆ›ÛOHœİ]\È¶+ö,H6+v)öa6+ö,vã6)ö`v*ˆ6,öb6)ö*6`¸ )Ù]‰ÎÂˆ^ÂˆÛÛœİ]OX]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKÚ[œÜXİ[ÛœË\]KZ\İÜOÉÊÜ\˜[\ËÔİš[™Ê
JNÂˆYŠ[[Ù[š\ĞÛÛ›™XİY
\™]\›ÂˆÛÛœİ][\ÏY]Kš][\ß×NÂˆ›ÙKš[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹]š\Ú]\İ[[X\H‰ÊÜÜİ’\˜[”]J›İÊJÉÏ]ˆÛ\ÜÏHœÜİ‹]š\Ú][Y]H‰ÊÜÜİ‘˜J]Kİ[
JÉÈ6*6)ö,¶+öã6+È6*ö*6*¸ #6-6+öaÏØÛX[¶,öb6)ö*6`ˆ6*6aÈ6*¶,v*¶ã6*6+6+öã6+ö*¶,vã6aˆ6*6)ö,¶+öã6+ÏÜÛX[Ù]Ù]‰ÊÂˆ
][\Ë›[™İÉÏ]ˆÛ\ÜÏHœÜİ‹]š\Ú]][Y[[™H‰ÊÚ][\Ë›X\

š\Ú][™^
OOÂˆÛÛœİ]S[X™\Šš\Ú]›]]YJK™ÏS[X™\Šš\Ú]›Û™Ú]YJNÂˆÛÛœİ\ÓX\]š\Ú]›]]YHO[[	‰š\Ú]›Û™Ú]YHO[[	‰“[X™\‹š\Ñš[š]J]
I‰“[X™\‹š\Ñš[š]J™ÊI‰“X]˜XœÊ]
ONL	‰“X]˜XœÊ™ÊOLNÂˆÛÛœİX\[šÏZ\ÓX\ÉÏHÛ\ÜÏHœÜİ‹\›İËXˆˆ\™Ù]H—Ø›[šÈˆ™[H››ÛÜ[™\ˆ›Ü™Y™\œ™\ˆˆ™YHšÎ‹ËİİİË›Ü[œİ™Y]X\›Ü™ËÏÛ[]IÊÛ]
ÉÉ›[ÛIÊÛ™ÊÉÈÛX\LM‹ÉÊÛ]
ÉËÉÊÛ™ÊÉÈ¶av-6)öaö+öaÈ6,vb6ã6a¶`¶-6aÏØO‰Î‰ÉÎÂˆ™]\›ˆ	Ï\XÛHÛ\ÜÏHœÜİ‹]š\Ú]Y[HÜ[ˆÛ\ÜÏHœÜİ‹]š\Ú]Z[™^‰ÊÜÜİ‘˜J
]KœYÙKLJJŒŒ
Ú[™^
ÌJJÉÏÜÜ[]ˆÛ\ÜÏHœÜİ‹]š\Ú]Z[™›Èİ›Û™Ï‰ÊÜÜİ’˜[[Q]Jš\Ú]š[Û][Û—Ù]JJÉÈÜ[‰ÊÙ\ØÊš\Ú]š[Û][Û—İ[Y_	ÉÊJÉÏÜÜ[Üİ›Û™Ï]¶*6)ö,¶+öã6+öªva¶a¶+öaÎØˆ	ÊÙ\ØÊš\Ú]š[œÜXİÜ—Û˜[Y_	öa¶)öav-6+¶-IÊJÉÏÙ]]¶avªv)öaˆ6*6)ö,¶+öã6+ÎØˆ	ÊÙ\ØÊš\Ú]›ØØ][Û—İ^	ö*ö*6*ˆ6a¶-6+öaÉÊJÉÏÙ]]ˆÛ\ÜÏHœÜİ‹[]]Y‰ÊÙ\ØÊš\Ú]œØÚÛÛÛ˜[Y_	öav+ö,v,öaÈ6a¶)öav-6+¶-IÊJÉÈ0­È	ÊÙ\ØÊš\Ú]˜ÛÛ\[WÛ˜[Y_	ö-6,vªv*ˆ6a¶)öav-6+¶-IÊJÉÏÙ]]ˆÛ\ÜÏHœÜİ‹]š\Ú]XXİ[ÛœÈ]Ûˆ\OH˜]ÛˆˆÛ\ÜÏHœÜİ‹\›İËXˆš[X\Hˆ]K]š\Ú]Y]Z[H‰ÊÓ[X™\Šš\Ú]šY
JÉÈ¶+6,¶)¶ã6)ö*ˆ6*6)ö,¶+öã6+ÏØ]Û‰ÊÛX\[šÊÉÏÙ]Ù]Ø\XÛO‰ÎÂˆJKš›Ú[Š	ÉÊJÉÏÙ]‰Î‰Ï]ˆÛ\ÜÏHœÜİ‹Y[\K\İ]H¶*6,v)öã6)öã6aˆ6o¶a6)öªH6,ö)ö*6`¶aø #6)öã6ã6)ö`v*ˆ6a¶-6+ËÙ]‰ÊJÂˆ	Ï˜]ˆÛ\ÜÏHœÜİ‹\YÙ\ˆˆ\šXK[X™[H¶-v`v+vaø #6*6a¶+öã6,öb6)ö*6`ˆ6*6)ö,¶+öã6+È]Ûˆ\OH˜]Ûˆˆ]K]š\Ú]\™]ˆ	ÊÊ]KœYÙOLOÉÙ\ØX›Y	Î‰ÉÊJÉÏ¶`¶*6a6ãØ]ÛÜ[¶-v`v+vaÈ	ÊÜÜİ‘˜J]KœYÙJJÉÈ6)ö,ˆ	ÊÜÜİ‘˜J]KœYÙ\ÊJÉÏÜÜ[]Ûˆ\OH˜]Ûˆˆ]K]š\Ú][™^	ÊÊ]KœYÙOY]KœYÙ\ÏÉÙ\ØX›Y	Î‰ÉÊJÉÏ¶*6.v+öãØ]ÛÛ˜]‰ÎÂˆ›ÙKœ]Y\TÙ[XİÜŠ	ÖÙ]K]š\Ú]\™]—IÊK›Û˜ÛXÚÏJ
OO›ØYYÙJ]KœYÙKLJNÂˆ›ÙKœ]Y\TÙ[XİÜŠ	ÖÙ]K]š\Ú][™^IÊK›Û˜ÛXÚÏJ
OO›ØYYÙJ]KœYÙJÌJNÂˆ›ÙKœ]Y\TÙ[XİÜ[
	ÖÙ]K]š\Ú]Y]Z[IÊK™›Ü‘XXÚ
]ÛO˜]Û‹›Û˜ÛXÚÏJ
OOœÜİ”ÚİÒ[œÜXİ[ÛŠ]Û‹™]\Ù]š\Ú]]Z[
JNÂˆXØ]Ú
\œ›ÜŠ^ÚYŠ[Ù[š\ĞÛÛ›™XİY
X›ÙKš[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹[\ÙÈˆ›ÛOH˜[\‰ÊÙ\ØÊ\œ›Ü‹›Y\ÜØYÙ_	ö+ö,vã6)ö`v*ˆ6,öb6)ö*6`ˆ6*6)ö,¶+öã6+È6a¶)öavb6`v`ˆ6*6b6+Ë‰ÊJÉÏÙ]]Ûˆ\OH˜]ÛˆˆÛ\ÜÏHœÜİ‹\›İËXˆˆYHœÜİ‹]š\Ú]\™]H¶*¶a6)ö-6+öb6*6)ö,vaÏØ]Û‰ÎÛ[Ù[œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹]š\Ú]\™]IÊOË˜Y]™[\İ[™\Š	ØÛXÚÉË

OO›ØYYÙJYÙJJNßBˆNÂˆØYYÙJJK™š[˜[J

OOÚYŠšYÙÙ\‰‰šYÙÙ\‹š\ĞÛÛ›™XİY
]šYÙÙ\‹™\ØX›YY˜[Ù_JNÂŸB™[˜İ[ÛˆÜİ‘Ü›İ\Y[œÜXİ[Û•X›J›İÜËYÙKÛÜ[[
^ÂˆÛÛœİXY[™ÏJX™[Ù^JOOœÛÜÜÜİ•™ZXÛTÛÜXY[™ÊX™[Ù^KÛÜšÙ^KÛÜ™\ŠN‰ÏØÛÜOH˜ÛÛ‰ÊÛX™[
ÉÏİ‰ÎÂˆ™]\›ˆ	Ï]ˆÛ\ÜÏHœÜİ‹]š\Ú]Z[›Èİ›Û™Ï¶`vaö,v,ö*ˆ6+¶b6+ö,vb6aö)öã6*6)ö,¶+öã6+ö-6+öaÏÜİ›Û™ÏÜ[‰ÊÜÜİ‘˜Jİ[
JÉÈ6o¶a6)öªH6ã6ªv*¶)ö&È6*6,v)öã6av-6)öaö+öaÈ6*¶)ö,vã6+¶¡¶aÈ6,vb6ã6*¶.v+ö)ö+È6*6)ö,¶+öã6+È6ªva6ã6ªH6ªva¶ã6+ËÜÜ[Ù]]ˆÛ\ÜÏHœÜİ‹]X›K]Ü˜\Üİ‹]š\Ú]]X›HX›HÛ\ÜÏHœÜİ‹]X›HXY¶,v+öã6`Oİ‰ÊÚXY[™Ê	öo¶a6)öªH6+¶b6+ö,vb	Ë	Ü]IÊJÉÏ¶a¶)ö+vã6aÏİ‰ÊÚXY[™Ê	ö-6,vªv*ˆÈ6av+ö,v,öaÉË	ØÛÛ\[IÊJÚXY[™Ê	ö(¶+¶,vã6aˆ6*6)ö,¶+öã6+öªva¶a¶+öaÉË	Ú[œÜXİÜ‰ÊJÚXY[™Ê	ö(¶+¶,vã6aˆ6*6)ö,¶+öã6+ÉË	Ù]IÊJÚXY[™Ê	ö*¶.v+ö)ö+È6*6)ö,¶+öã6+ÉË	İš\Ú]ÉÊJÉÏ¶.vava6ã6)ö*İİİXY›ÙO‰ÊÂˆ›İÜË›X\

‹JOO‰Ï‰ÊÜÜİ‘˜J
YÙKLJJŒJÚJÌJJÉÏİ‰ÊÜÜİ’\˜[”]JŠJÉÏİ‰ÊÙ\ØÊ‹™YXØ][Û˜[Ù\İšXİ	ø %	ÊJÉÏİİ›Û™Ï‰ÊÙ\ØÊ‹˜ÛÛ\[WÛ˜[Y_	öa¶)öav-6+¶-IÊJÉÏÜİ›Û™Ï]ˆÛ\ÜÏHœÜİ‹[]]Y‰ÊÙ\ØÊ‹œØÚÛÛÛ˜[Y_	öa¶)öav-6+¶-IÊJÉÏÙ]İ‰ÊÙ\ØÊ‹š[œÜXİÜ—Û˜[Y_	öa¶)öav-6+¶-IÊJÉÏİ‰ÊÜÜİ’˜[[Q]J‹š[Û][Û—Ù]JJÉÏİ]Ûˆ\OH˜]ÛˆˆÛ\ÜÏHœÜİ‹]š\Ú]XÛİ[ˆ]K\]K]š\Ú]ÏH‰ÊÚJÉÈˆ\šXK[X™[H¶av-6)öaö+öaÈ	ÊÜÜİ‘˜J‹š[œÜXİ[Û—ØÛİ[
JÉÈ6*6)ö,¶+öã6+È6)öã6aˆ6o¶a6)öªH‰ÊÜÜİ‘˜J‹š[œÜXİ[Û—ØÛİ[
JÉÈÜ[¶av-6)öaö+öaÈ6,öb6)ö*6`ÜÜ[Ø]Ûİ]Ûˆ\OH˜]ÛˆˆÛ\ÜÏHœÜİ‹\›İËXˆˆ]K]šY]ÏH‰ÊÜ‹šY
ÉÈ¶(¶+¶,vã6aˆ6*6)ö,¶+öã6+ÏØ]Û]Ûˆ\OH˜]ÛˆˆÛ\ÜÏHœÜİ‹\›İËXˆš[X\Hˆ]KYY]H‰ÊÜ‹šY
ÉÈ¶b6ã6,v)öã6-6(¶+¶,vã6aˆ6*6)ö,¶+öã6+ÏØ]Û]Ûˆ\OH˜]ÛˆˆÛ\ÜÏHœÜİ‹\›İËXˆ[™Ù\ˆˆ]KY[H‰ÊÜ‹šY
ÉÈ¶+v,6`H6(¶+¶,vã6aˆ6*6)ö,¶+öã6+ÏØ]Ûİİ‰ÊKš›Ú[Š	ÉÊJÂˆ
›İÜË›[™İÉÉÎ‰ÏÛÛÜ[H]ˆÛ\ÜÏHœÜİ‹Y[\K\İ]H¶o¶a6)öªvã6av-ö)ö*6`ˆ6`vã6a6*¶,vaö)öã6-6av)È6ã6)ö`v*ˆ6a¶-6+ËÙ]İİ‰ÊJÉÏİ›ÙOİX›OÙ]‰ÎÂŸB˜ÜÜË^ÛÛ[
ÏH	ËœÜİ‹]š\Ú]Z[›ŞÙ\Ü^N™›^Ú\İYKXÛÛ[œÜXÙKX™]ÙY[Ø[YÛ‹Z][\Î˜Ù[\Ù›^]Ü˜\Ü˜\ÙØ\ÛX\™Ú[‹X›İÛNŒMØÛÛÜˆÌMÍŒØ_KœÜİ‹]š\Ú]Z[›ÈÜ[ØÛÛÜˆÍÍÍ™NÙ›Û\Ú^™NŒLœKœÜİ‹]š\Ú]]X›^ÛX^ZZYÚMÛİ™\™›İÎ˜]]ßKœÜİ‹]š\Ú]]X›HXYÜÜÚ][ÛœİXÚŞNİÜŒŞ‹Z[™^ŒŸKœÜİ‹]š\Ú]XÛİ[Ù\Ü^Nš[›[™KY›^Ø[YÛ‹Z][\Î˜Ù[\Ú\İYKXÛÛ[˜Ù[\ÙØ\ÜÛZ[‹ZZYÚÜY[™ÎÜLœØ˜XÚÙÜ›İ[™ˆÙLÙXÎØÛÛÜˆÌMŒÍNØ›Ü™\Œ\ÛÛYØMYØ™Ø›Ü™\‹\˜Y]\ÎŒLœÙ›Û]ÙZYÚØİ\œÛÜœÚ[\ŸKœÜİ‹]š\Ú]XÛİ[Ü[Ù›Û\Ú^™NŒL\Ù›Û]ÙZYÚŒKœÜİ‹]š\Ú]XÛİ[šİ™\Ø˜XÚÙÜ›İ[™ˆØÎYXYŸKœÜİ‹]š\Ú]XÛİ[™›Øİ\Ë]š\ÚX›^Ûİ][™NŒÜÛÛYÍØXNÛİ][™K[Ù™œÙ]ŒœKœÜİ‹]š\Ú]\İ[[X\^Ù\Ü^N™›^Ø[YÛ‹Z][\Î˜Ù[\ÙØ\ŒMœÙ›^]Ü˜\Ü˜\ÜY[™ÎŒLœØ˜XÚÙÜ›İ[™ˆÙYYŒÎØ›Ü™\‹\˜Y]\ÎŒMÛX\™Ú[‹X›İÛNŒMKœÜİ‹]š\Ú]\İ[[X\O‹œÜİ‹Z\˜[‹\]^Ù›^Œ]]ÎÛZ[‹]ÚYŒNLKœÜİ‹]š\Ú]\İ[[X\O‹œÜİ‹]š\Ú][Y]^Ù\Ü^N™ÜšYÙØ\ŒÜKœÜİ‹]š\Ú]\İ[[X\O‹œÜİ‹]š\Ú][Y]HÛX[ØÛÛÜˆÍMÍßKœÜİ‹]š\Ú]][Y[[™^Ù\Ü^N™ÜšYÙØ\ŒLÛX^ZZYÚM]šÛİ™\™›İÎ˜]]ÎÜY[™ÎŒÜKœÜİ‹]š\Ú]Y[^Ù\Ü^N™›^ÙØ\ŒLœØ›Ü™\Œ\ÛÛYÙLYX™MØ›Ü™\‹\˜Y]\ÎŒMÜY[™ÎŒMØ˜XÚÙÜ›İ[™ˆÙ™™ŸKœÜİ‹]š\Ú]Z[™^Ù\Ü^N™ÜšYÜXÙKZ][\Î˜Ù[\ÛZ[‹]ÚYŒÍÚZYÚŒÍØ›Ü™\‹\˜Y]\ÎL	NØ˜XÚÙÜ›İ[™ˆÙYYYMØÛÛÜˆÌÎÙ›Û]ÙZYÚKœÜİ‹]š\Ú]Z[™›ŞÙ\Ü^N™ÜšYÙØ\ÜÛZ[‹]ÚYŒÛ[™KZZYÚŒKßKœÜİ‹]š\Ú]Z[™›Èİ›Û™ŞØÛÛÜˆÌLMÙŸKœÜİ‹]š\Ú]Z[™›Èİ›Û™ÈÜ[Ù›Û\Ú^™NŒLœKœÜİ‹]š\Ú]XXİ[ÛœŞÙ\Ü^N™›^ÙØ\Ù›^]Ü˜\Ü˜\ÛX\™Ú[‹]ÜPYYXJX^]ÚYÌ
^ËœÜİ‹]š\Ú]XÛİ[Ù›^Y\™Xİ[Û˜ÛÛ[[ÙØ\ŒKœÜİ‹]š\Ú]Y[^ÜY[™ÎŒLKœÜİ‹]š\Ú]\İ[[X\^Ú\İYKXÛÛ[˜Ù[\Ÿ_IÎÂ˜ÜÜË^ÛÛ[
ÏH	ËœÜİ‹Z\˜[‹\]^Ù\Ü^Nš[›[™KY›^Ù\™Xİ[Û›Ø[YÛ‹Z][\Îœİ™]ÚÛZ[‹]ÚYŒNLÚZYÚ\Ø˜XÚÙÜ›İ[™ˆÙ™™ØÛÛÜˆÌMÌYØ›Ü™\ŒœÛÛYÌŒÌ˜ŒÌÎØ›Ü™\‹\˜Y]\Î\Ûİ™\™›İÎšY[İÚ]K\ÜXÙN››İÜ˜\Ù›ÛY˜[Z[N•˜^š\›X]‹ZÛXKØ[œË\Ù\šYØ›Ş\ÚYİÎŒœ\ÌM˜LÍÌMÎİ™\XØ[X[YÛ›ZY_KœÜİ‹Z\˜[‹X˜[™Ù\Ü^N™›^Ù›^Y\™Xİ[Û˜ÛÛ[[Ø[YÛ‹Z][\Î˜Ù[\Ú\İYKXÛÛ[œÜXÙKX\›İ[™İÚYŒŒÜØ˜XÚÙÜ›İ[™ˆÌMMLNØÛÛÜˆÙ™™Ù›Û\Ú^™NŒLÜKœÜİ‹Z\˜[‹X˜[™ÛX[Ù›Û\Ú^™NÜKœÜİ‹Z\˜[‹]ÛËœÜİ‹Z\˜[‹]™YKœÜİ‹Z\˜[‹[]\Ù\Ü^N™›^Ø[YÛ‹Z][\Î˜Ù[\Ú\İYKXÛÛ[˜Ù[\Ù›Û\Ú^™NŒMÜÙ›Û]ÙZYÚÜY[™ÎŒ\KœÜİ‹Z\˜[‹[]\ÛZ[‹]ÚYŒÜKœÜİ‹Z\˜[‹XÛÙ^Ø›Ü™\‹[YŒœÛÛYÌŒÌ˜ŒÌÎÙ\Ü^N™›^Ù›^Y\™Xİ[Û˜ÛÛ[[Ø[YÛ‹Z][\Î˜Ù[\Ú\İYKXÛÛ[˜Ù[\ÜY[™ÎŒ\ÜÛ[™KZZYÚŒKŒŸKœÜİ‹Z\˜[‹XÛÙHÛX[Ù›Û\Ú^™N\KœÜİ‹Z\˜[‹XÛÙHÙ›Û\Ú^™NŒMÜKœÜİ‹Yš[\‹\[™[Ø˜XÚÙÜ›İ[™›[™X\‹YÜ˜YY[
LŒYËÙŒ˜Y‹Ù™™ŠNØ›Ü™\Œ\ÛÛYÙYX™LØ›Ü™\‹\˜Y]\ÎŒMœÜY[™ÎŒM\ÛX\™Ú[‹X›İÛNŒMKœÜİ‹Yš[\‹YÜšYÙ\Ü^N™ÜšYÙÜšY][\]KXÛÛ[[œÎœ™\X]
]]ËYš]Z[›X^
MŒYœŠJNÙØ\ŒLœØ[YÛ‹Z][\Î™[™KœÜİ‹Yš[\‹YÜšYX™[Ù\Ü^N™ÜšYÙØ\\Ù›Û\Ú^™NŒLœÙ›Û]ÙZYÚÌØÛÛÜˆÌÌM_KœÜİ‹Yš[\‹YÜšYœÜİ‹Z[œ]İÚYŒL	NÛZ[‹ZZYÚœKœÜİ‹Yš[\‹\[™[ŞÛX\™Ú[ŒLØÛÛÜˆÌLÌØ_KœÜİ‹]X›K]Ü˜\Ûİ™\™›İË^˜]]ÎÛX^]ÚYŒL	_KœÜİ‹]X›H›ÙHšİ™\Ø˜XÚÙÜ›İ[™ˆÙŒY_KœÜİ‹]X›HİÚ]K\ÜXÙN››İÜ˜\KœÜİ‹]X›Hİ™\XØ[X[YÛ›ZY_KœÜİ‹Y[\K\İ]^İ^X[YÛ˜Ù[\ÜY[™ÎŒØÛÛÜˆÍŒÍÍM™_KœÜİ‹]XœÈ]ÛÛZ[‹ZZYÚœKœÜİ‹\›İËXÛZ[‹ZZYÚŒÎPYYXJX^]ÚY
^ËœÜİ‹\YÙKZÜİÜY[™ÎKœÜİ‹Yš[\‹YÜšYÙÜšY][\]KXÛÛ[[œÎŒYœˆYœŸKœÜİ‹Z\˜[‹\]^ÛZ[‹]ÚYŒMÍ\KœÜİ‹Yš[\‹\[™[ÜY[™ÎŒL_IÎÂ˜ÜÜË^ÛÛ[
ÏH	ËœÜİ‹Y›YËXÛÛÜœŞİÚYŒM\ÚZYÚŒL\Ø›Ü™\Œ\ÛÛYÙØ˜XÚÙÜ›İ[™›[™X\‹YÜ˜YY[
È›İÛKÌŒÎYÌÉKÙ™™ˆÌÉH‰KÙL‰HL	J_IÎÂ˜ÜÜË^ÛÛ[
ÏH	ËœÜİ‹Z[›[™K\YÙHœÜİ‹ZXYØ˜XÚÙÜ›İ[™›[™X\‹YÜ˜YY[
LLYËÌNMÌLÎÊNÜY[™ÎŒNŒœKœÜİ‹Z[›[™K\YÙHœÜİ‹]XœŞÙØ\ÜY[™ÎŒLœMœØ˜XÚÙÜ›İ[™ˆÙYŒNØ›Ü™\‹X›İÛNŒ\ÛÛYÙ™MÙLŸKœÜİ‹Z[›[™K\YÙHœÜİ‹]XœÈ]ÛØ›Ü™\‹\˜Y]\ÎŒL\Ù›Û]ÙZYÚÌİ˜[œÚ][Û˜˜XÚÙÜ›İ[™ŒM\Ë›Ü™\‹XÛÛÜˆŒM\Ë›Ş\ÚYİÈŒM\ßKœÜİ‹Z[›[™K\YÙHœÜİ‹]XœÈ]Û‹›ÛØ›Ş\ÚYİÎŒÜL\ÌÌMŒKœÜİ‹Z[›[™K\YÙHœÜİ‹XØ\™Ø›Ü™\‹\˜Y]\ÎŒMœØ›Ü™\Œ\ÛÛYÙLX™MØ›Ş\ÚYİÎŒÜMÌXÍÌØŒŸKœÜİ‹Z[›[™K\YÙHœÜİ‹XXİ[ÛœŞÙØ\ŒLÙ›^]Ü˜\Ü˜\KœÜİ‹Z[›[™K\YÙHœÜİ‹Z[œ]™›Øİ\ŞÛİ][™NŒœÛÛYÎXÍ˜XÎÛİ][™K[Ù™œÙ]Œ\KœÜİ‹Z[›[™K\YÙH]Û™›Øİ\Ë]š\ÚX›^Ûİ][™NŒÜÛÛYÍXYÛİ][™K[Ù™œÙ]ŒœKœÜİ‹Z[›[™K\YÙHœÜİ‹\YÙ\Ù\Ü^N™›^Ú\İYKXÛÛ[˜Ù[\Ø[YÛ‹Z][\Î˜Ù[\Ù›^]Ü˜\Ü˜\ÙØ\ŒLœÜY[™ÎŒMœØ›Ü™\‹]ÜŒ\ÛÛYÙMYYN_KœÜİ‹Z[›[™K\YÙHœÜİ‹]X›^İÚYŒL	NØ›Ü™\‹XÛÛ\ÙNœÙ\\˜]NØ›Ü™\‹\ÜXÚ[™ÎŒKœÜİ‹Z[›[™K\YÙHœÜİ‹]X›HØ˜XÚÙÜ›İ[™ˆÙXÙYŒØÛÛÜˆÌYNMßKœÜİ‹Z[›[™K\YÙHœÜİ‹]X›HØ›Ü™\‹X›İÛNŒ\ÛÛYÙXYŒYPYYXJ™Y™\œË\™YXÙY[[İ[Ûœ™YXÙJ^ËœÜİ‹Z[›[™K\YÙHœÜİ‹]XœÈ]Ûİ˜[œÚ][Û››Û™__IÎÂ™[˜İ[ÛˆÜİ˜\œÊ][\Ë[Z]N
^ØÛÛœİOJ][\ß×JKœÛXÙJ[Z]
NÚYŠXK›[™İ
\™]\›ˆ	Ï]ˆÛ\ÜÏHœÜİ‹Y[\KXÚ\¶+ö)ö+öaø #6)öã6*6,v)öã6a¶av)öã6-6b6+6b6+È6a¶+ö)ö,v+ËÙ]‰ÎØÛÛœİ^SX]›X^
K‹‹˜K›X\
O“[X™\Š›Š_
JNÜ™]\›ˆ	Ï]ˆÛ\ÜÏHœÜİ‹X˜\œÈ‰ÊØK›X\
O‰Ï]ˆÛ\ÜÏHœÜİ‹X˜\‹\›İÈ]ˆÛ\ÜÏHœÜİ‹X˜\‹[X™[ˆ]OH‰ÊÙ\ØÊ›X™[	öa¶)öav-6+¶-IÊJÉÈ‰ÊÙ\ØÊ›X™[	öa¶)öav-6+¶-IÊJÉÏÙ]]ˆÛ\ÜÏHœÜİ‹X˜\‹]˜XÚÈ]ˆÛ\ÜÏHœÜİ‹X˜\‹Yš[ˆİ[OHÚY‰ÊÓX]›X^
‹X]œ›İ[™

[X™\Š›Š_
KÛ^
ŒL
JJÉÉHÙ]Ù]]ˆÛ\ÜÏHœÜİ‹X˜\‹]˜[YH‰ÊÜÜİ‘˜J›ŠJÉÏÙ]Ù]‰ÊKš›Ú[Š	ÉÊJÉÏÙ]‰ßB™[˜İ[ÛˆÜİ•™[™
][\Ê^ØÛÛœİOZ][\ß×NÚYŠXK›[™İ
\™]\›ˆ	Ï]ˆÛ\ÜÏHœÜİ‹Y[\KXÚ\¶aöa¶b6,ˆ6,ö)ö*6`¶aø #6)öã6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‹Ù]‰ÎØÛÛœİ^SX]›X^
K‹‹˜K›X\
O“[X™\Š›Š_
JNÜ™]\›ˆ	Ï]ˆÛ\ÜÏHœÜİ‹]™[™‰ÊØK›X\
O‰Ï]ˆÛ\ÜÏHœÜİ‹]™[™XÛÛ‰ÊÜÜİ‘˜J›ŠJÉÏØ]ˆÛ\ÜÏHœÜİ‹]™[™X˜\ˆˆİ[OHšZYÚ‰ÊÓX]›X^
ËX]œ›İ[™

[X™\Š›Š_
KÛ^
ŒLÍJJJÉÜÙ]ÛX[‰ÊÙ\ØÊİš[™Ê[_	ÉÊKœ™\XÙJ×ŠÍJKKË	ÉKÉÊJJÉÏÜÛX[Ù]‰ÊKš›Ú[Š	ÉÊJÉÏÙ]‰ßB™[˜İ[ÛˆÜİ‘Û]
][\Ê^ØÛÛœİOJ][\ß×JKœÛXÙJŠNÚYŠXK›[™İ
\™]\›ˆ	Ï]ˆÛ\ÜÏHœÜİ‹Y[\KXÚ\¶+ö)ö+öaø #6)öã6*6,v)öã6a¶av)öã6-6b6+6b6+È6a¶+ö)ö,v+ËÙ]‰ÎØÛÛœİİ[SX]›X^
KKœ™YXÙJ
Ë
OOœÊÊ[X™\Š›Š_
K
JNØÛÛœİÛÛÜœÏVÉÈÌØMY‰Ë	ÈÌL™N‰Ë	ÈÙNXLM‰Ë	ÈØM	Ë	ÈÍ™M˜N	Ë	ÈÍÌNM‰×NÛ]İ\LØÛÛœİİÜÏXK›X\

JOOØÛÛœİ[™\İ\
Ê[X™\Š›Š_
Kİİ[
ŒÍŒØÛÛœİXÛÛÜœÖÚIXÛÛÜœË›[™İJÉÈ	ÊÜİ\
ÉÙYÈ	ÊÙ[™
ÉÙYÉÎÜİ\Y[™Ü™]\›ˆŸJKš›Ú[Š	Ë	ÊNÜ™]\›ˆ	Ï]ˆÛ\ÜÏHœÜİ‹YÛ]]Ü˜\]ˆÛ\ÜÏHœÜİ‹YÛ]ˆİ[OH˜˜XÚÙÜ›İ[™˜ÛÛšXËYÜ˜YY[
	ÊÜİÜÊÉÊHÙ]]ˆÛ\ÜÏHœÜİ‹[YÙ[™‰ÊØK›X\

JOO‰Ï]Hİ[OH˜˜XÚÙÜ›İ[™‰ÊØÛÛÜœÖÚIXÛÛÜœË›[™İJÉÈÚO‰ÊÙ\ØÊ›X™[	öa¶)öav-6+¶-IÊJÉÈ‰ÊÜÜİ‘˜J›ŠJÉÏØÙ]‰ÊKš›Ú[Š	ÉÊJÉÏÙ]Ù]‰ßB˜\Ş[˜È[˜İ[ÛˆÜ[Š\™Ù]ÛÛÜÙJ^ÚYŠËœ›Ûİ
\™]\›ØÛÛœİOX]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKØXØÙ\ÜÉÊNÚYŠXK˜[İÙY
]›İÈ\œ›ÜŠ	ö+ö,ö*¶,v,öã6*6aÈ6,ö,vb6ã6,È6av+ö)ö,v,È6*6,v)öã6+v,ö)ö*6-6av)È6`v.v)öa6a¶ã6,ö*‹‰ÊNÔË˜XØÙ\ÜÏXNØÛÛœİ™\ÛÛ™Y\™\ÛÛ™TØÚÛÛYÙRÜİ
\™Ù]
NØÛÛœİÜİ\™\ÛÛ™YšÜİØÛÛœİOYØİ[Y[˜Ü™X]Q[[Y[
	Ù]‰ÊNÛK˜Û\ÜÓ˜[YOIÜÜİ‹Z[›[™K\YÙIÎÛKš[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹X›Ş]ˆÛ\ÜÏHœÜİ‹ZXY¶,ö,vb6ã6,È6av+ö)ö,v,ÏØ]ÛˆÛ\ÜÏHœÜİ‹XÛÜÙH¶*6,ö*¶aØ]ÛÙ]]ˆÛ\ÜÏHœÜİ‹]XœÈ]Ûˆ]K]H™\Ú›Ø\™ˆÛ\ÜÏH›Ûˆ¶+ö)ö-6*6b6,v+ÏØ]Û]Ûˆ]K]H˜Ü™X]H¶*ö*6*ˆ6*6)ö,¶+öã6+ÏØ]Û]Ûˆ]K]Hš[œÜXİ[ÛœÈ¶*6)ö,¶+öã6+öaö)È6b6*¶+¶a6`v)ö*Ø]Û]Ûˆ]K]H›X\¶a¶`¶-6aÈ6*6)ö,¶+öã6+öaö)ÏØ]Û]Ûˆ]K]H™ZXÛ\È¶+¶b6+ö,vb6aö)ÏØ]Û]Ûˆ]K]HœØÚÛÛÈ¶av+ö)ö,v,ÏØ]Û]Ûˆ]K]H˜ÛÛ\[šY\È¶-6,vªv*¸ #6aö)ÏØ]Û]Ûˆ]K]Hš[\Ü¶b6,vb6+È^Ù[Ø]Û]Ûˆ]K]Hœ™\ÜÈ¶«ö,¶)ö,v-8 #6aö)ÏØ]Û]Ûˆ]K]H˜ÛÛ™šYÈ¶*¶a¶.6ã6av)ö*Ø]Û]Ûˆ]K]Hœ\›Z\ÜÚ[ÛœÈ¶+ö,ö*¶,v,öã8 #6aö)ÏØ]ÛÙ]]ˆÛ\ÜÏHœÜİ‹X›ÙHÙ]Ù]‰ÎÚÜİ˜\[™Ú[
JNÔËœ›Ûİ[NØÛÛœİÛÜÙOJ
OOİ^ÛKœ™[[İ™J
_XØ]Ú
Ê^ßZYŠ™\ÛÛ™Y›İÛ™Y
^İ^ÚÜİœ™[[İ™J
_XØ]Ú
Ê^ß_TËœ›Ûİ[[İ^ÛÛÛÜÙI‰›ÛÛÜÙJ
_XØ]Ú
Ê^ß_NÛKœ]Y\TÙ[XİÜ[
	ÖÙ]K]IÊK™›Ü‘XXÚ
OØÛÛœİÏ^™]\Ù]ÚYŠÏOOIØÛÛ™šYÉÉ‰ˆXK˜Ø[—ÙY]
^œİ[K™\Ü^OIÛ›Û™IÎÚYŠÏOOIØÜ™X]IÉ‰ˆXK˜Ø[—ØÜ™X]J^œİ[K™\Ü^OIÛ›Û™IÎÚYŠÏOOIÚ[\Ü	É‰ˆXK˜Ø[—Ú[\Ü
^œİ[K™\Ü^OIÛ›Û™IÎÚYŠÏOOIÜ™\ÜÉÉ‰ˆXK˜Ø[—Ü™\Ü
^œİ[K™\Ü^OIÛ›Û™IÎßJNÛKœ]Y\TÙ[XİÜŠ	ËœÜİ‹XÛÜÙIÊK›Û˜ÛXÚÏXÛÜÙNÛK˜Y]™[\İ[™\Š	ØÛXÚÉËOOØÛÛœİYK\™Ù]˜ÛÜÙ\İ
	ÖÙ]K]IÊNÚYŠŠ^ÛKœ]Y\TÙ[XİÜ[
	ÖÙ]K]IÊK™›Ü‘XXÚ
O˜Û\ÜÓ\İœ™[[İ™J	ÛÛ‰ÊJNØ‹˜Û\ÜÓ\İ˜Y
	ÛÛ‰ÊNÜ™[™\Š‹™]\Ù]
__JNØ]ØZ]™[™\Š	Ù\Ú›Ø\™	Ê_B™[˜İ[ÛˆÛÜÙJ
^ÔËœ›ÛİËœ™[[İ™J
NÔËœ›Ûİ[[B˜\Ş[˜È[˜İ[Ûˆ™[™\Š
^ØÛÛœİ›ÛİTËœ›ÛİÚYŠ\›Ûİ\›Ûİš\ĞÛÛ›™XİY
\™]\›ØÛÛœİ\›Ûİœ]Y\TÙ[XİÜŠ	ËœÜİ‹X›ÙIÊNÚYŠXŠ\™]\›Ø‹š[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹[\ÙÈ¶+ö,H6+v)öa6+ö,vã6)ö`v*ˆ6)ö-öa6)ö.v)ö*¸ )Ù]‰Îİ^ÂšYŠOOIÚ[\Ü	Ê^ÚYŠJ]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKØXØÙ\ÜÉÊJK˜Ø[—Ú[\Ü
^Ø‹š[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹[\ÙÈ¶av+6b6,ˆ6b6,vb6+È^Ù[6*6,v)öã6-6av)È6`v.v)öa6a¶ã6,ö*‹Ù]‰ÎÜ™]\›ŸX‹š[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹XØ\™Ï¶b6,vb6+È6-6,vªv*¸ #6aö)È6b6av+ö)ö,v,ÏÚÏ¶`v)öã6aŞ6avã8 #6*¶b6)öa¶+È6ã6ªH6-6ã6*ˆ6ã6)È6¡¶a¶+È6-6ã6*ˆ6+ö)ö-6*¶aÈ6*6)ö-6+Ëˆ6aö,H6av+ö,v,öaÈ6`v`¶-È6ã6ªH0ªö-6,vªv*ˆ6av+6,vã6,ö,vb6ã6,È6+ö)öa¶-8 #6(¶avb6,¶ã0®È6+ö)ö,v+È6b6aö,H6-6,vªv*ˆ6avã8 #6*¶b6)öa¶+È6¡¶a¶+È6av+ö,v,öaÈ6+ö)ö-6*¶aÈ6*6)ö-6+ËÜ[œ]YHœÜİ‹Yš[HˆÛ\ÜÏHœÜİ‹Yš[Hˆ\OH™š[HˆXØÙ\H‹Ş]ˆÛ\ÜÏHœÜİ‹XXİ[ÛœÈ]ÛˆYHœÜİ‹\XÚÈ¶)öa¶*¶+¶)ö*6`v)öã6a^Ù[Ø]Û]ÛˆÛ\ÜÏH˜[ˆYHœÜİ‹][\]H¶+ö)öa¶a6b6+È6`¶)öa6*6o¶ã6-6a¶aö)ö+öãØ]ÛÙ]]ˆYHœÜİ‹\™\İ[Ù]Ù]‰ÎØ‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹\XÚÉÊK›Û˜ÛXÚÏJ
OO˜‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹Yš[IÊK˜ÛXÚÊ
NØ‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹Yš[IÊK›Û˜Ú[™ÙOX\Ş[˜ÈOOØÛÛœİYK\™Ù]™š[\ÖÌNÚYŠYŠ\™]\›ØÛÛœİ™[™]È›Ü›Q]J
NÙ™˜\[™
	Ùš[IËŠNİ^ØÛÛœİX]ØZ]™]Ú
	ËØ\KÜØÚÛÛ\Ù\šXÙKÚ[\Ü\™]šY]ÉËÛY]Ù‰ÔÔÕ	ËXY\œÎ”ËÚÙ[ŞĞ]]Üš^˜][Û”ËÚÙ[ŸNßK›ÙN™™JNØÛÛœİX]ØZ]‹šœÛÛŠ
NÚYŠ\‹›ÚÊ]›İÈ\œ›ÜŠ™\œ›ÜŸ	ö+¶-ö)ÉÊNØ‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹\™\İ[	ÊKš[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹[\ÙÈ¶o¶ã6-8 #6a¶av)öã6-ˆ	ÊÙœ›İÜÊÉÈ6,v+öã6`H6-6,vªv*ˆ6+6+öã6+Îˆ	ÊÙ›™]×ØÛÛ\[šY\ÊÉÈ6-6,vªv*ˆ6avb6+6b6+Îˆ	ÊÙ™^\İ[™×ØÛÛ\[šY\ÊÉÈ6av+ö,v,öaÈ6+6+öã6+Îˆ	ÊÙ›™]×ÜØÚÛÛÊÉÈ6av+ö,v,öaÈ6avb6+6b6+Îˆ	ÊÙ™^\İ[™×ÜØÚÛÛÊÉÈ6,v)ö*6-öaÈ6+6+öã6+Îˆ	ÊÙ›™]×ÛX\[™ÜÊÉÈ6,v)ö*6-öaÈ6avb6+6b6+Îˆ	ÊÙ™^\İ[™×ÛX\[™ÜÊÉÈ6,v+öã6`H6*¶ªv,v)ö,vãˆ	ÊÙ™\XØ]WÜ›İÜÊÉÈ6+¶-ö)Îˆ	ÊÙ™\œ›ÜœË›[™İ
ÉÏÙ]‰ÊÊ™\œ›ÜœË›[™İÉÏ™O‰ÊÙ\ØÊ™\œ›ÜœËš›Ú[Š	×‰ÊJJÉÏÜ™O‰Î‰ÉÊJÉÏ]ÛˆYHœÜİ‹XÛÛ™š\›KZ[\Ü¶*¶(öã6ã6+È6b6b6,vb6+È6a¶aö)öã6ãØ]Û‰ÎØ‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹XÛÛ™š\›KZ[\Ü	ÊK›Û˜ÛXÚÏX\Ş[˜Ê
OOØÛÛœİ™[™]È›Ü›Q]J
NÙ™‹˜\[™
	Ùš[IËŠNİ^ØÛÛœİœX]ØZ]™]Ú
	ËØ\KÜØÚÛÛ\Ù\šXÙKÚ[\Ü	ËÛY]Ù‰ÔÔÕ	ËXY\œÎ”ËÚÙ[ŞĞ]]Üš^˜][Û”ËÚÙ[ŸNßK›ÙN™™ŸJNØÛÛœİX]ØZ]œ‹šœÛÛŠ
NÚYŠ\œ‹›ÚÊ]›İÈ\œ›ÜŠ™\œ›ÜŸ	ö+¶-ö)ÉÊNØ‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹\™\İ[	ÊKš[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹[\ÙÈ¶b6,vb6+È6a¶aö)öã6ã6-6+ö&È6-6,vªv*ˆ6+6+öã6+Îˆ	ÊÙ˜ÛÛ\[šY\×ØÛİ[
Éö#6av+ö,v,öaÈ6+6+öã6+Îˆ	ÊÙœØÚÛÛ×ØÛİ[
Éö#6,v)ö*6-öaÎˆ	ÊÙ›X\[™Ü×ØÛİ[
Éö#6+¶-ö)Îˆ	ÊÙ™\œ›ÜœË›[™İ
ÉÏÙ]‰ÊÊ™\œ›ÜœË›[™İÉÏ™O‰ÊÙ\ØÊ™\œ›ÜœËš›Ú[Š	×‰ÊJJÉÏÜ™O‰Î‰ÉÊNßXØ]Ú

^Ø‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹\™\İ[	ÊKš[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹[\ÙÈ‰ÊÙ\ØÊ›Y\ÜØYÙJJÉÏÙ]‰ß__XØ]Ú

^Ø‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹\™\İ[	ÊKš[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹[\ÙÈ‰ÊÙ\ØÊ›Y\ÜØYÙJJÉÏÙ]‰ß_NØ‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹][\]IÊK›Û˜ÛXÚÏJ
OOØÛÛœİ›İÜÏVÖÉöªv+È6av+ö,v,öaÉË	öa¶)öaH6av+ö,v,öaÉË	öa¶)ö+vã6aÈ6(¶avb6,¶-6ã	Ë	öa¶b6.H6av+ö,v,öaÉË	ö-6,vªv*ˆ6av+6,vã6,ö,vb6ã6,È6+ö)öa¶-8 #6(¶avb6,¶ã	Ë	öav+öã6,v.v)öava	Ë	ö*¶a6`vaˆ6aöav,v)öaÈ6av+öã6,v.v)öava	Ë	ö*¶a6`vaˆ6*ö)ö*6*‰Ë	ö(¶+ö,v,ÉË	ö.v,v-ˆ6+6.¶,v)ö`vã6)öã6ã	Ë	ö-öb6a6+6.¶,v)ö`vã6)öã6ã	Ë	öav+ö)ö,v,È6*ö*6*¸ #6-6+öaÉË	ö*¶.v+ö)ö+È6a¶av)öã6a¶+ö«ö)öa‰Ë	öb6-¶.vã6*ˆ6-6,vªv*‰Ë	ö*¶ªvavã6a6o¶,vb6`v)öã6a	×KÉÌLIË	ö)öav)öaH6.va6ã	Ë	öìIË	öo¶,ö,v)öa¶aÉË	ö-6,vªv*ˆ6a¶avb6a¶aÉË	öav+öã6,H6a¶avb6a¶aÉË	ÌLML	Ë	ÌLKL	Ë	ö(¶+ö,v,ÉË	ÉË	ÉË	Ì	Ë	Ì	Ë	ö`v.v)öa	Ë	öa¶)ö`¶-I×WNØÛÛœİÜÏVÖ][Ë˜[ØWİ×ÜÚY]
›İÜÊKØVÖ][Ë˜›ÛÚ×Û™]Ê
NÖÖ][Ë˜›ÛÚ×Ø\[™ÜÚY]
Ø‹ÜË	öav+ö)ö,v,Ëv-6,vªv*¸ #6aö)ÉÊNÖÖÜš]Qš[JØ‹	ö`¶)öa6*öb6,vb6+×ö,ö,vb6ã6,×öav+ö)ö,v,ËŞ	Ê_NÜ™]\›ŸBšYŠOOIÙ\Ú›Ø\™	Ê^ØÛÛœİX]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKÙ\Ú›Ø\™	ÊNØÛÛœİÏY˜Ø\™ßßNØ‹š[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹Y\Ú]ˆÛ\ÜÏHœÜİ‹Y\ÚZXY]¶+ö)ö-6*6b6,v+È6av+öã6,vã6*¶ã6,ö,vb6ã6,È6av+ö)ö,v,ÏÚ¶*¶-vb6ã6,H6a6+v.6aø #6)öã6)ö,ˆ6o¶b6-6-6av+ö)ö,v,ö#6*6)ö,¶,v,öã6#6*¶+¶a6`v)ö*ˆ6b6b6-¶.vã6*ˆ6a¶)öb6«ö)öaÜÙ]]ÛˆYHœÜİ‹Y\Ú\™Yœ™\ÚˆÛ\ÜÏHœÜİ‹Y\Ú\™Yœ™\Ú¸¡®È6*6,vb6,¶,v,ö)öa¶ãØ]ÛÙ]]ˆÛ\ÜÏHœÜİ‹ZÜ\È]ˆÛ\ÜÏHœÜİ‹ZÜHÛX[¶av+ö)ö,v,È6`v.v)öaÜÛX[İ›Û™Ï‰ÊÜÜİ‘˜JË˜Xİ]™WÜØÚÛÛÊJÉÏÜİ›Û™ÏÜ[¶o¶b6-6-6`v.v)öaÜÜ[Ù]]ˆÛ\ÜÏHœÜİ‹ZÜHÛX[¶+ö)öa¶-8 #6(¶avb6,¶)öaˆ6,ö,vb6ã6,ø #6-6+öaÏÜÛX[İ›Û™Ï‰ÊÜÜİ‘˜JËœİY[ÊJÉÏÜİ›Û™ÏÜ[¶av+6avb6.H6*ö*6*¸ #6-6+öaÏÜÜ[Ù]]ˆÛ\ÜÏHœÜİ‹ZÜHÛX[¶-6,vªv*¸ #6aö)öã6`v.v)öaÜÛX[İ›Û™Ï‰ÊÜÜİ‘˜JË˜Xİ]™WØÛÛ\[šY\ÊJÉÏÜİ›Û™ÏÜ[¶av+6,vã6)öaˆ6,ö,vb6ã6,ÏÜÜ[Ù]]ˆÛ\ÜÏHœÜİ‹ZÜHÛX[¶+¶b6+ö,vb6aö)öã6`v.v)öaÜÛX[İ›Û™Ï‰ÊÜÜİ‘˜JË˜Xİ]™Wİ™ZXÛ\ÊJÉÏÜİ›Û™ÏÜ[¶a¶)öb6«ö)öaˆ6*6)ö,¶,v,öã8 #6-6+öaÏÜÜ[Ù]]ˆÛ\ÜÏHœÜİ‹ZÜHÛX[¶*6)ö,¶+öã6+È6ìöì6,vb6,ˆ6)ö+¶ã6,OÜÛX[İ›Û™Ï‰ÊÜÜİ‘˜JËš[œÜXİ[Ûœ×ÌÌ
JÉÏÜİ›Û™ÏÜ[¶)ö,ˆ	ÊÜÜİ‘˜JËš[œÜXİ[ÛœÊJÉÈ6*6)ö,¶+öã6+È6ªvaÜÜ[Ù]]ˆÛ\ÜÏHœÜİ‹ZÜHÛX[¶*6)ö,¶,v,ö)öaˆ6`v.v)öaÜÛX[İ›Û™Ï‰ÊÜÜİ‘˜JË˜Xİ]™WÚ[œÜXİÜœß
JÉÏÜİ›Û™ÏÜ[¶*6)ö,¶,v,È6+ö)ö,v)öã6b6-¶.vã6*ˆ6`v.v)öaÜÜ[Ù]Ù]]ˆÛ\ÜÏHœÜİ‹XÚ\YÜšY]ˆÛ\ÜÏHœÜİ‹XÚ\XØ\™Ï¶,vb6a¶+È6*6)ö,¶+öã6+öaö)öã6av)öaö)öa¶aÏÚÏ‰ÊÜÜİ•™[™
™[™
JÉÏÙ]]ˆÛ\ÜÏHœÜİ‹XÚ\XØ\™Ï¶b6-¶.vã6*ˆ6«öb6)öaöã6+¶b6+ö,vb6aö)ÏÚÏ‰ÊÜÜİ‘Û]
˜Ù\YšXØ]\ÊJÉÏÙ]]ˆÛ\ÜÏHœÜİ‹XÚ\XØ\™Ï¶*6)ö,¶+öã6+È6*6aÈ6*¶`vªvã6ªH6a¶)ö+vã6aÏÚÏ‰ÊÜÜİ˜\œÊ˜WÙ\İšXİ
JÉÏÙ]]ˆÛ\ÜÏHœÜİ‹XÚ\XØ\™Ï¶*¶.v+ö)ö+È6av+ö)ö,v,È6b6+ö)öa¶-8 #6(¶avb6,¶)öaˆ6*6aÈ6*¶`vªvã6ªH6a¶)ö+vã6aÏÚÏ‰ÊÜÜİ˜\œÊ
™\İšXİÜØÚÛÛß×JK›X\
OŠÛX™[›X™[œİY[ßJJK
JÉÏÙ]]ˆÛ\ÜÏHœÜİ‹XÚ\XØ\™Ï¶-6,vªv*¸ #6aö)öã6+ö)ö,v)öã6*6ã6-6*¶,vã6aˆ6*6)ö,¶+öã6+ÏÚÏ‰ÊÜÜİ˜\œÊ˜WØÛÛ\[K
JÉÏÙ]]ˆÛ\ÜÏHœÜİ‹XÚ\XØ\™Ï¶o¶,v*¶ªv,v)ö,v*¶,vã6aˆ6*¶+¶a6`v)ö*ÚÏ‰ÊÜÜİ˜\œÊ
˜Wİš[Û][ÛŸ×JK™š[\ŠOˆZ\ĞÙ\YšXØ]Uš[Û][ÛŠ›X™[
JK
JÉÏÙ]]ˆÛ\ÜÏHœÜİ‹XÚ\XØ\™Ï¶)öa¶b6)ö.H6+¶b6+ö,vb6aö)öã6`v.v)öaÚÏ‰ÊÜÜİ˜\œÊ™ZXÛWİ\\Ë
JÉÏÙ]]ˆÛ\ÜÏHœÜİ‹XÚ\XØ\™Ï¶av+ö)ö,v,È6*6)È6*6ã6-6*¶,vã6aˆ6*6)ö,¶+öã6+ÏÚÏ‰ÊÜÜİ˜\œÊ˜WÜØÚÛÛ
JÉÏÙ]Ù]]ˆÛ\ÜÏHœÜİ‹XØ\™ˆİ[OH›X\™Ú[‹]ÜŒœÈİ[OH›X\™Ú[Œ¶`vaö,v,ö*ˆ6*6)ö,¶,v,ö)öaˆ6b6*¶.v+ö)ö+È6*6)ö,¶+öã6+ÏÚÏ]ˆÛ\ÜÏHœÜİ‹Z[œÜXİÜ‹[\İ‰ÊÊ
˜Xİ]™WÚ[œÜXİÜœß×JK›[™İÊ˜Xİ]™WÚ[œÜXİÜœß×JK›X\
O‰Ï]ˆİ[OH™\Ü^N™›^Ú\İYKXÛÛ[œÜXÙKX™]ÙY[Ø[YÛ‹Z][\Î˜Ù[\ÙØ\ŒLœÜY[™ÎŒLØ›Ü™\‹X›İÛNŒ\ÛÛYÙYŒYŒ]ˆİ[OH™\Ü^N™›^Ù›^Y\™Xİ[Û˜ÛÛ[[ÙØ\ÛZ[‹]ÚYŒ‰ÊÙ\ØÊ›˜[Y_	öa¶)öav-6+¶-IÊJÉÏØÛX[İ[OH˜ÛÛÜˆÍ˜Ì‰ÊÙ\ØÊœ›ÛWİ]_	ÉÊJÉÏÜÛX[Ù]]ˆİ[OH™\Ü^N™›^Ù›^Y\™Xİ[Û˜ÛÛ[[Ø[YÛ‹Z][\Î™›^\İ\ÙØ\İÚ]K\ÜXÙN››İÜ˜\‰ÊÜÜİ‘˜Jš[œÜXİ[Û—ØÛİ[
JÉÈÜ[ˆİ[OH™›Û\Ú^™NŒLÙ›Û]ÙZYÚØÛÛÜˆÍÌH¶*6)ö,¶+öã6+È6ªvaÜÜ[ØÛX[İ[OH˜ÛÛÜˆÍÌH¶ìöì6,vb6,ˆ6)ö+¶ã6,Nˆ	ÊÜÜİ‘˜Jš[œÜXİ[Û—ØÛİ[ÌÌ
JÉÏÜÛX[Ù]Ù]‰ÊKš›Ú[Š	ÉÊN‰Ï]ˆÛ\ÜÏHœÜİ‹Y[\KXÚ\¶+ö,H6ìöì6,vb6,ˆ6)ö+¶ã6,H6*6)ö,¶+öã6+öã6*6)È6-6a¶)ö,öaöe6*6)ö,¶,v,È6*ö*6*¸ #6-6+öaÈ6*6,v)öã6a¶av)öã6-6b6+6b6+È6a¶+ö)ö,v+ËÙ]‰ÊJÉÏÙ]Ù]]ˆÛ\ÜÏHœÜİ‹XØ\™¶-6)ö+¶-H6*¶+¶a6`NØˆ6avã6)öa¶«öã6aˆ	ÊÜÜİ‘˜JË˜]™×İš[Û][Ûœ×Ü\—Ú[œÜXİ[ÛŠJÉÈ6avb6,v+È6*¶+¶a6`H6*6aÈ6)ö,¶)öã6aö,H6*6)ö,¶+öã6+È0­È¶avb6)ö,v+È6+ö)ö,v)öã6«öb6)öaöã6a¶)öav.v*¶*6,Kö)ö,v)ö)¶aø #6a¶-6+öaÎØˆ	ÊÜÜİ‘˜JËš[˜[YØÙ\YšXØ]\ÊJÉÈ0­È¶ªva6*¶+¶a6`v)ö*Øˆ	ÊÜÜİ‘˜JËš[Û][ÛœÊJÉÏÙ]Ù]‰ÎØ‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹Y\Ú\™Yœ™\Ú	ÊK›Û˜ÛXÚÏJ
OOœ™[™\Š	Ù\Ú›Ø\™	ÊNÜ™]\›ŸBšYŠOOIØÜ™X]IÊ^Â˜ÛÛœİ[š]X[TË™Y][™ßßNÂ˜ÛÛœİY]OX]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKÛY]IÊNÂ˜ÛÛœİÜÏX]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKØÛÛ\[šY\ÏÛ[Z]ML	ÊNÂ˜ÛÛœİÜÏX]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKÜØÚÛÛÏÛ[Z]ML	ÊNÂ˜ÛÛœİœÏ[Y]Kš[Û][Ûœß×NÂ˜ÛÛœİÙ^R[™]È[‘]U[YQ›Ü›X]
	Ù˜KRT‹]KXØK\\œÚX[‰ËŞYX\‰Û[Y\šXÉË[Û‰Ì‹YYÚ]	Ë^N‰Ì‹YYÚ]	ßJK™›Ü›X]
™]È]J
JNÂ˜ÛÛœİ]SÜÏP\œ˜^K™œ›ÛJÛ[™İÌŒ_K
ËJOOØÛÛœİ[™]È]J
NÙœÙ]İ\œÊL‹
NÙœÙ]]J™Ù]]J
JÚKLÍŒ
NÜ™]\›ˆ™]È[‘]U[YQ›Ü›X]
	Ù˜KRT‹]KXØK\\œÚX[‰ËŞYX\‰Û[Y\šXÉË[Û‰Ì‹YYÚ]	Ë^N‰Ì‹YYÚ]	ßJK™›Ü›X]

_JNÂ˜ÛÛœİ[YSÜÏP\œ˜^K™œ›ÛJÛ[™İŒK
ËJOO”İš[™ÊX]™›ÛÜŠKÌLŠJKœYİ\
‹	Ì	ÊJÉÎ‰ÊÔİš[™Ê
ILLŠJJKœYİ\
‹	Ì	ÊJNÂ˜ÛÛœİØÚÛÛ\ÓØÏS[X™\‹š\Ñš[š]J[X™\Š[š]X[œØÚÛÛÛ]]YJJI‰“[X™\‹š\Ñš[š]J[X™\Š[š]X[œØÚÛÛÛÛ™Ú]YJJNÂ˜ÛÛœİØÚÛÛØÓ]\ØÚÛÛ\ÓØÏÓ[X™\Š[š]X[œØÚÛÛÛ]]YJN“[X™\Š[š]X[›]]YJNÂ˜ÛÛœİØÚÛÛØÓ™Ï\ØÚÛÛ\ÓØÏÓ[X™\Š[š]X[œØÚÛÛÛÛ™Ú]YJN“[X™\Š[š]X[›Û™Ú]YJNÂ˜ÛÛœİ\ÙTØÚÛÛØÏ\ØÚÛÛ\ÓØÉ‰“[X™\‹š\Ñš[š]J[X™\Š[š]X[›]]YJJI‰“[X™\‹š\Ñš[š]J[X™\Š[š]X[›Û™Ú]YJJI‰“X]˜XœÊ[X™\Š[š]X[›]]YJKS[X™\Š[š]X[œØÚÛÛÛ]]YJJOŒ‰‰“X]˜XœÊ[X™\Š[š]X[›Û™Ú]YJKS[X™\Š[š]X[œØÚÛÛÛÛ™Ú]YJJOŒÂ˜‹š[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹XØ\™]ˆİ[OH™\Ü^N™›^Ú\İYKXÛÛ[œÜXÙKX™]ÙY[Ø[YÛ‹Z][\Î˜Ù[\ÙØ\Èİ[OH›X\™Ú[Œ‰ÊÊ[š]X[šYÉöb6ã6,v)öã6-6*6)ö,¶+öã6+ÉÎ‰ö*ö*6*ˆ6*6)ö,¶+öã6+È6+6+öã6+ÉÊJÉÏÚÏ]ÛˆYH™‹XØ[˜Ù[ˆÛ\ÜÏH˜[¶*6)ö,¶«ö-6*ˆ6*6aÈ6a6ã6,ö*Ø]ÛÙ]]ˆÛ\ÜÏHœÜİ‹[\ÙÈ¶)ö-öa6)ö.v)ö*ˆ6*6)ö,¶+öã6+È6,v)È6ªv)öava6ªva¶ã6+Ëˆ6avb6`¶.vã6*ˆ6av+ö,v,öaÈ6+ö,H6-vb6,v*ˆ6b6+6b6+È6a¶av)öã6-6+ö)ö+öaÈ6avã8 #6-6b6+È6b6avã8 #6*¶b6)öa¶ã6+È6(¶aˆ6,v)È6)ö-va6)ö+H6b6,6+¶ã6,vaÈ6ªva¶ã6+ËÙ]]ˆÛ\ÜÏHœÜİ‹YÜšYX™[¶a¶)ö+vã6aÈ6(¶avb6,¶-6ãÙ[XİYH™‹Y\İšXİˆÛ\ÜÏHœÜİ‹Z[œ]Ü[Ûˆ˜[YOHˆ¶)öa¶*¶+¶)ö*6ªva¶ã6+ÏÛÜ[Û‰ÊÊ
Y]K™\İšXİß×JK›X\
O‰ÏÜ[Ûˆ	ÊÊİš[™Ê
OOOTİš[™Ê[š]X[™YXØ][Û˜[Ù\İšXİ	ÉÊOÉÜÙ[XİY	Î‰ÉÊJÉÏ‰ÊÙ\ØÊ
JÉÏÛÜ[Û‰ÊKš›Ú[Š	ÉÊJJÉÏÜÙ[XİÛX™[X™[¶-6,vªv*ˆ6av+6,vãÙ[XİYH™‹XÛÛ\[HˆÛ\ÜÏHœÜİ‹Z[œ]Ü[Ûˆ˜[YOHˆ¶a¶)öav-6+¶-OÛÜ[Û‰ÊØÜËš][\Ë›X\
O‰ÏÜ[Ûˆ˜[YOH‰ÊŞšY
ÉÈˆ	ÊÊ[X™\Š[š]X[˜ÛÛ\[WÚY
OOOS[X™\ŠšY
OÉÜÙ[XİY	Î‰ÉÊJÉÏ‰ÊÙ\ØÊ›˜[YJJÉÏÛÜ[Û‰ÊKš›Ú[Š	ÉÊJÉÏÜÙ[XİÛX™[X™[İ[OH™ÜšYXÛÛ[[ŒKËLH¶+6,ö*¶+6b6ã6av+ö,v,öaÏ[œ]YH™‹\ØÚÛÛ\ÙX\˜ÚˆÛ\ÜÏHœÜİ‹Z[œ]ˆXÙZÛ\H¶a¶)öaH6ã6)È6ªv+È6av+ö,v,öaÈ]ˆYH™‹\ØÚÛÛ\™\İ[Èˆİ[OH›X\™Ú[‹]ÜÜÙ]ÛX™[X™[¶av+ö,v,öaÈ6)öa¶*¶+¶)ö*8 #6-6+öaÏ[œ]YH™‹\ØÚÛÛ[˜[YHˆÛ\ÜÏHœÜİ‹Z[œ]ˆ™XYÛ›H˜[YOH‰ÊÙ\ØÊ[š]X[œØÚÛÛÛ˜[Y_	ÉÊJÉÈ[œ]YH™‹\ØÚÛÛˆ\OHšY[ˆˆ˜[YOH‰ÊÙ\ØÊ[š]X[œØÚÛÛÚY	ÉÊJÉÈÛX™[X™[¶a¶b6.H6av+ö,v,öaÏÙ[XİYH™‹YÙ[™\ˆˆÛ\ÜÏHœÜİ‹Z[œ]‰ÊÊY]K™Ù[™\œß×JK›X\
O‰ÏÜ[Ûˆ	ÊÊOOJ[š]X[œØÚÛÛÙÙ[™\Ÿ	öa¶)öav-6+¶-IÊOÉÜÙ[XİY	Î‰ÉÊJÉÏ‰ÊÙ\ØÊ
JÉÏÛÜ[Û‰ÊKš›Ú[Š	ÉÊJÉÏÜÙ[XİÛX™[Ù]]ˆYH™‹\ØÚÛÛ[X\ˆÛ\ÜÏHœÜİ‹[X\ˆİ[OHšZYÚŒÍŒÛX\™Ú[Ù\Ü^N‰ÊÊ[š]X[œØÚÛÛÚYÉØ›ØÚÉÎ‰Û›Û™IÊJÉÈÙ]]ˆYH™‹[X\[›İHˆÛ\ÜÏHœÜİ‹[\ÙÈˆİ[OH™\Ü^N‰ÊÊ[š]X[œØÚÛÛÚYÉØ›ØÚÉÎ‰Û›Û™IÊJÉÈ¶a¶-6)öa¶«ö,H6av+ö,v,öaÈ6,v)È6avã8 #6*¶b6)öa¶ã6+È6+6)ö*6aø #6+6)È6ªva¶ã6+È6ã6)È6,vb6ã6a¶`¶-öaÈ6+6+öã6+È6a¶`¶-6aÈ6*6,¶a¶ã6+ö&È6,öo¶,È0ªö,6+¶ã6,vaÈ6avb6`¶.vã6*ˆ6av+ö,v,öağ®È6,v)È6*6,¶a¶ã6+ËÙ]]ˆÛ\ÜÏHœÜİ‹XXİ[ÛœÈ]Ûˆ\OH˜]ÛˆˆYH™‹]\ÙKYÜÈˆÛ\ÜÏH˜[¶)ö,ö*¶`v)ö+öaÈ6)ö,ˆ6avb6`¶.vã6*ˆ6`v.va6ã6av+ö,v,öaÏØ]Û]Ûˆ\OH˜]ÛˆˆYH™‹\Ø]™K\ØÚÛÛ[ØÈ¶,6+¶ã6,vaÈ6avb6`¶.vã6*ˆ6av+ö,v,öaÏØ]ÛÙ]]ˆÛ\ÜÏHœÜİ‹XØ\™Ï¶av-6+¶-v)ö*ˆ6+¶b6+ö,vbÚÏ]ˆÛ\ÜÏHœÜİ‹YÜšY]X™[¶o¶a6)öªH6+¶b6+ö,vbÛX™[]ˆİ[OHšZYÚØ›Ü™\ŒœÛÛYÌŒÌŒÎØ›Ü™\‹\˜Y]\Î\Ø˜XÚÙÜ›İ[™ˆÙ™™Ù\Ü^N™›^Ù\™Xİ[Û›Ûİ™\™›İÎšY[ˆ]ˆİ[OHÚYŒÎØ˜XÚÙÜ›İ[™ˆÌLØNNØÛÛÜˆÙ™™Ù\Ü^N™›^Ù›^Y\™Xİ[Û˜ÛÛ[[Ø[YÛ‹Z][\Î˜Ù[\Ú\İYKXÛÛ[˜Ù[\Ù›Û\Ú^™N\Ù›Û]ÙZYÚ’TÜ[ˆİ[OH™›Û\Ú^™NÛX\™Ú[‹]ÜŒÜ¶)öã6,v)öaÜÜ[Ù][œ]YH™‹\ˆˆX^[™İHŒˆˆ[œ][ÙOH›[Y\šXÈˆÛ\ÜÏHœÜİ‹Z[œ]ˆİ[OHšZYÚŒL	NØ›Ü™\ŒØ›Ü™\‹[YŒ\ÛÛYØXXNØ›Ü™\‹\˜Y]\ÎŒİ^X[YÛ˜Ù[\Ù›Û\Ú^™NŒŒœÙ›Û]ÙZYÚˆ˜[YOH‰ÊÙ\ØÊ[š]X[œ]WİÛß	ÉÊJÉÈ[œ]YH™‹\ˆX^[™İHŒHˆÛ\ÜÏHœÜİ‹Z[œ]ˆİ[OHšZYÚŒL	NØ›Ü™\ŒØ›Ü™\‹[YŒ\ÛÛYØXXNØ›Ü™\‹\˜Y]\ÎŒİ^X[YÛ˜Ù[\Ù›Û\Ú^™NŒŒœÙ›Û]ÙZYÚˆ˜[YOH‰ÊÙ\ØÊ[š]X[œ]WÛ]\Ÿ	ÉÊJÉÈ[œ]YH™‹\ÈˆX^[™İHŒÈˆ[œ][ÙOH›[Y\šXÈˆÛ\ÜÏHœÜİ‹Z[œ]ˆİ[OHšZYÚŒL	NØ›Ü™\ŒØ›Ü™\‹[YŒ\ÛÛYØXXNØ›Ü™\‹\˜Y]\ÎŒİ^X[YÛ˜Ù[\Ù›Û\Ú^™NŒŒœÙ›Û]ÙZYÚˆ˜[YOH‰ÊÙ\ØÊ[š]X[œ]Wİ™Y_	ÉÊJÉÈ]ˆİ[OHÚYÌœÙ\Ü^N™›^Ù›^Y\™Xİ[Û˜ÛÛ[[Ø[YÛ‹Z][\Î˜Ù[\Ú\İYKXÛÛ[˜Ù[\Ù›Û]ÙZYÚ¶)öã6,v)öaÜ[ˆİ[OH™›Û\Ú^™NØÛÛÜˆÍÌH¶o¶a6)öªH6ava6ãÜÜ[Ù]Ù]Ù]X™[¶a¶b6.H6+¶b6+ö,vbÙ[XİYH™‹]ˆÛ\ÜÏHœÜİ‹Z[œ]Ü[Ûˆ˜[YOHˆ¶)öa¶*¶+¶)ö*6ªva¶ã6+ÏÛÜ[Û‰ÊĞ\œ˜^K™œ›ÛJ™]ÈÙ]
Éö,ö)öã6,IË‹‹ŠY]K™ZXÛWİ\\ß×JWJJK›X\
O‰ÏÜ[Ûˆ	ÊÊOOJ[š]X[™ZXÛWİ\OÉÉÎ‰ÉÊOÉÜÙ[XİY	Î‰ÉÊJÉÏ‰ÊÙ\ØÊ
JÉÏÛÜ[Û‰ÊKš›Ú[Š	ÉÊJÉÏÜÙ[XİÛX™[X™[¶,va¶«È6+¶b6+ö,vbÙ[XİYH™‹]˜ÈˆÛ\ÜÏHœÜİ‹Z[œ]Ü[Ûˆ˜[YOHˆ¶)öa¶*¶+¶)ö*6ªva¶ã6+ÏÛÜ[Û‰ÊĞ\œ˜^K™œ›ÛJ™]ÈÙ]
Éö,ö)öã6,IË‹‹ŠY]K™ZXÛWØÛÛÜœß×JWJJK›X\
O‰ÏÜ[Ûˆ	ÊÊOOJ[š]X[™ZXÛWØÛÛÜÉÉÎ‰ÉÊOÉÜÙ[XİY	Î‰ÉÊJÉÏ‰ÊÙ\ØÊ
JÉÏÛÜ[Û‰ÊKš›Ú[Š	ÉÊJÉÏÜÙ[XİÛX™[]ˆYH™‹]Xİ\İÛK]Ü˜\ˆİ[OH™\Ü^N››Û™HX™[¶a¶b6.H6+¶b6+ö,vb8 %6,ö)öã6,O[œ]YH™‹]Xİ\İÛHˆÛ\ÜÏHœÜİ‹Z[œ]ˆ˜[YOHˆÛX™[Ù]]ˆYH™‹]˜ËXİ\İÛK]Ü˜\ˆİ[OH™\Ü^N››Û™HX™[¶,va¶«È6+¶b6+ö,vb8 %6,ö)öã6,O[œ]YH™‹]˜ËXİ\İÛHˆÛ\ÜÏHœÜİ‹Z[œ]ˆ˜[YOHˆÛX™[Ù]X™[¶,ö,va¶-6ã6aˆ6+6a6b]ˆİ[OH™\Ü^N™›^Ø[YÛ‹Z][\Î˜Ù[\ÙØ\œ]Ûˆ\OH˜]ÛˆˆYH™œ›Û[Z[\ÈˆÛ\ÜÏH˜[¸¢$Ø]Û[œ]YH™‹Yœ›ÛˆÛ\ÜÏHœÜİ‹Z[œ]ˆİ[OH^X[YÛ˜Ù[\ˆˆ˜[YOH‰ÊÙ\ØÊ[š]X[œ\ÜÙ[™Ù\—Ùœ›ÛØÛİ[ÏÌ
JÉÈˆ™XYÛ›O]Ûˆ\OH˜]ÛˆˆYH™œ›Û\\ÈŠÏØ]ÛÙ]ÛX™[X™[¶,ö,va¶-6ã6aˆ6.v`¶*]ˆİ[OH™\Ü^N™›^Ø[YÛ‹Z][\Î˜Ù[\ÙØ\œ]Ûˆ\OH˜]ÛˆˆYHœ™X\‹[Z[\ÈˆÛ\ÜÏH˜[¸¢$Ø]Û[œ]YH™‹\™X\ˆˆÛ\ÜÏHœÜİ‹Z[œ]ˆİ[OH^X[YÛ˜Ù[\ˆˆ˜[YOH‰ÊÙ\ØÊ[š]X[œ\ÜÙ[™Ù\—Ü™X\—ØÛİ[ÏÌ
JÉÈˆ™XYÛ›O]Ûˆ\OH˜]ÛˆˆYHœ™X\‹\\ÈŠÏØ]ÛÙ]ÛX™[Ù]Ù]]ˆÛ\ÜÏHœÜİ‹XØ\™Ï¶,v)öa¶a¶+öaö#6*¶+¶a6`H6b6,¶av)öaˆ6*6)ö,¶+öã6+ÏÚÏ]ˆÛ\ÜÏHœÜİ‹YÜšYX™[¶a¶b6.H6,v)öa¶a¶+öaÏÙ[XİYH™‹YÈˆÛ\ÜÏHœÜİ‹Z[œ]‰ÊÊY]K™š]™\—ÙÙ[™\œß×JK›X\
O‰ÏÜ[Ûˆ	ÊÊOOJ[š]X[™š]™\—ÙÙ[™\Ÿ	öa¶)öav-6+¶-IÊOÉÜÙ[XİY	Î‰ÉÊJÉÏ‰ÊÙ\ØÊ
JÉÏÛÜ[Û‰ÊKš›Ú[Š	ÉÊJÉÏÜÙ[XİÛX™[X™[¶«öb6)öaöã6-va6)ö+vã6*Ù[XİYH™‹XÙ\ˆÛ\ÜÏHœÜİ‹Z[œ]‰ÊÖÉöav.v*¶*6,IË	öa¶)öav.v*¶*6,IË	ö)ö,v)ö)¶aÈ6a¶-6+É×K›X\
O‰ÏÜ[Ûˆ	ÊÊOOJ[š]X[˜Ù\YšXØ]WÜİ]\ß	ö)ö,v)ö)¶aÈ6a¶-6+ÉÊOÉÜÙ[XİY	Î‰ÉÊJÉÏ‰ÊÙ\ØÊ
JÉÏÛÜ[Û‰ÊKš›Ú[Š	ÉÊJÉÏÜÙ[XİÛX™[X™[¶*¶)ö,vã6+ˆ6*6)ö,¶+öã6+ÏÙ[XİYH™‹Y]HˆÛ\ÜÏHœÜİ‹Z[œ]‰ÊÙ]SÜË›X\
O‰ÏÜ[Ûˆ	ÊÊOOJ[š]X[š[Û][Û—Ù]_Ù^RŠOÉÜÙ[XİY	Î‰ÉÊJÉÏ‰ÊÙ\ØÊ
JÉÏÛÜ[Û‰ÊKš›Ú[Š	ÉÊJÉÏÜÙ[XİÛX™[X™[¶,ö)ö.v*ˆ6*6)ö,¶+öã6+ÏÙ[XİYH™‹][YHˆÛ\ÜÏHœÜİ‹Z[œ]‰Êİ[YSÜË›X\
O‰ÏÜ[Ûˆ	ÊÊOOJ[š]X[š[Û][Û—İ[Y_[YSÜÖÓX]›X^
X]œ›İ[™

™]È]J
K™Ù]İ\œÊ
JŒ
Û™]È]J
K™Ù]Z[]\Ê
JKÍJJŒJW_	ÉÊOÉÜÙ[XİY	Î‰ÉÊJÉÏ‰ÊŞ
ÉÏÛÜ[Û‰ÊKš›Ú[Š	ÉÊJÉÏÜÙ[XİÛX™[Ù]]ˆİ[OH›X\™Ú[‹]ÜŒL¶*¶+¶a6`v)ö*Ø]ˆÛ\ÜÏHœÜİ‹XXİ[ÛœÈ‰ÊİœË›X\
O‰ÏX™[[œ]\OH˜ÚXÚØ›Şˆ]K]H‰Êİ‹šY
ÉÈˆ	ÊÊ
[š]X[š[Û][Ûœß×JKœÛÛYJO“[X™\ŠšY
OOOS[X™\Š‹šY
JOÉØÚXÚÙY	Î‰ÉÊJÉÏˆ	ÊÙ\ØÊ‹]JJÉÏÛX™[‰ÊKš›Ú[Š	ÉÊJÉÏÙ]Ù]Ù]]ˆÛ\ÜÏHœÜİ‹XØ\™Ï¶av+va6*6)ö,¶+öã6+È6b6*¶-vb6ã6,OÚÏX™[İ[OH™\Ü^N™›^Ø[YÛ‹Z][\Î˜Ù[\ÙØ\ÜY[™ÎŒL\Ø›Ü™\Œ\ÛÛYÙL™NYNØ›Ü™\‹\˜Y]\ÎŒLœ[œ]YH™‹\Ø[YK\ØÚÛÛˆ\OH˜ÚXÚØ›Şˆ	ÊÊ\ÙTØÚÛÛØÏÉØÚXÚÙY	Î‰ÉÊJÉÏˆÜ[¶av+va6*6)ö,¶+öã6+È6aöav)öaˆ6avªv)öaˆ6av+ö,v,öaÈ6)ö,ö*ØœÛX[¶*6)È6`v.v)öa8 #6ªv,v+öa¶#6av+¶*¶-v)ö*ˆ6,6+¶ã6,vaø #6-6+öaÈ6av+ö,v,öaÈ6*6,v)öã6*6)ö,¶+öã6+È6)ö,ö*¶`v)ö+öaÈ6avã8 #6-6b6+ËÜÛX[ÜÜ[ÛX™[]ˆÛ\ÜÏHœÜİ‹YÜšYˆİ[OH›X\™Ú[‹]ÜŒLX™[¶(¶+ö,v,Ëöav+va6*6)ö,¶+öã6+Ï[œ]YH™‹[ØÈˆÛ\ÜÏHœÜİ‹Z[œ]ˆ˜[YOH‰ÊÙ\ØÊ[š]X[›ØØ][Û—İ^	ÉÊJÉÈÛX™[X™[¶.v,v-ˆ6+6.¶,v)ö`vã6)öã6ã[œ]YH™‹[]ˆÛ\ÜÏHœÜİ‹Z[œ]ˆ˜[YOH‰ÊÙ\ØÊ[š]X[›]]YOÏÉÉÊJÉÈÛX™[X™[¶-öb6a6+6.¶,v)ö`vã6)öã6ã[œ]YH™‹[™ÈˆÛ\ÜÏHœÜİ‹Z[œ]ˆ˜[YOH‰ÊÙ\ØÊ[š]X[›Û™Ú]YOÏÉÉÊJÉÈÛX™[Ù]]ˆÛ\ÜÏHœÜİ‹XXİ[ÛœÈ]Ûˆ\OH˜]ÛˆˆYH™‹YÙ]YÜÈ¶+ö,vã6)ö`v*ˆ6avb6`¶.vã6*ˆ6*6)ö,¶+öã6+È6)ö,ˆÔÏØ]ÛÙ]X™[¶*¶-vb6ã6,H6+¶b6+ö,vb[œ]YH™‹\İÈˆÛ\ÜÏHœÜİ‹Z[œ]ˆ\OH™š[HˆXØÙ\Hš[XYÙKÊˆÛX™[X™[¶*¶b6-¶ã6+v)ö*^\™XHYH™‹Y\ØÈˆÛ\ÜÏHœÜİ‹Z[œ]ˆ›İÜÏH‰ÊÙ\ØÊ[š]X[™\ØÜš\[ÛŸ	ÉÊJÉÏİ^\™XOÛX™[Ù]]ˆÛ\ÜÏHœÜİ‹XXİ[ÛœÈ]ÛˆYH™‹\Ø]™H‰ÊÊ[š]X[šYÉö,6+¶ã6,vaÈ6*¶.¶ã6ã6,v)ö*‰Î‰ö*ö*6*ˆ6*6)ö,¶+öã6+ÉÊJÉÏØ]Û]ÛˆYH™‹XØ[˜Ù[LˆˆÛ\ÜÏH˜[¶)öa¶-v,v)ö`OØ]ÛÙ]Ù]‰ÎÂ˜ÛÛœİØ[˜Ù[J
OOÔË™Y][™Ï[[Ü™[™\Š	Ú[œÜXİ[ÛœÉÊ_NØ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹XØ[˜Ù[	ÊK›Û˜ÛXÚÏXØ[˜Ù[Ø‹œ]Y\TÙ[XİÜŠ	ÈÙ‹XØ[˜Ù[L‰ÊK›Û˜ÛXÚÏXØ[˜Ù[Â›]ØÚÛÛX\[[ØÚÛÛX\šÙ\[[Ù[XİYØÚÛÛ[[ØÚÛÛX\]\ØÚÛÛØÓ]ØÚÛÛX\™Ï\ØÚÛÛØÓ™ÎÂ˜ÛÛœİ\İ›ŞTØÚÛÛX\J
OOİ^ÚYŠØÚÛÛX\
\ØÚÛÛX\œ™[[İ™J
_XØ]Ú
Ê^È\ØÚÛÛX\[[ÜØÚÛÛX\šÙ\[[NÂ˜ÛÛœİ™[™\”ØÚÛÛX\J
OOØÛÛœİ›ŞX‹œ]Y\TÙ[XİÜŠ	ÈÙ‹\ØÚÛÛ[X\	ÊNÚYŠX›Ş
\™]\›ÚYŠ\Ù[XİYØÚÛÛ	‰ˆJ[X™\‹š\Ñš[š]J[X™\ŠØÚÛÛX\]
JI‰“[X™\‹š\Ñš[š]J[X™\ŠØÚÛÛX\™ÊJJJ^Ø›Şœİ[K™\Ü^OIÛ›Û™IÎÜ™]\›ŸX›Şœİ[K™\Ü^OIØ›ØÚÉÎÚYŠ]Ú[™İË“
^Ø›Şš[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹[X\Y[\H¶ªv*¶)ö*6+¶)öa¶aÈ6a¶`¶-6aÈ6+ö,H6+ö,ö*¶,v,È6a¶ã6,ö*‹Ù]‰ÎÜ™]\›ŸY\İ›ŞTØÚÛÛX\

NÜØÚÛÛX\S›X\
›Ş
KœÙ]šY]ÊÓ[X™\ŠØÚÛÛX\]
_Í‹ŒMÌ‹[X™\ŠØÚÛÛX\™Ê_NKŒ×K[X™\‹š\Ñš[š]J[X™\ŠØÚÛÛX\]
JOÌMŒLJNÓ[S^Y\Š	ÚÎ‹ËŞÜßK[K›Ü[œİ™Y]X\›Ü™ËŞŞŸKŞŞKŞŞ_Kœ™ÉËÛX^›ÛÛNŒNK]šX][Û‰ğªHÜ[”İ™Y]X\	ßJK˜YÊØÚÛÛX\
NÚYŠ[X™\‹š\Ñš[š]J[X™\ŠØÚÛÛX\]
JI‰“[X™\‹š\Ñš[š]J[X™\ŠØÚÛÛX\™ÊJJ^ÜØÚÛÛX\šÙ\S›X\šÙ\ŠÓ[X™\ŠØÚÛÛX\]
K[X™\ŠØÚÛÛX\™ÊWKÙ˜YÙØX›NY_JK˜YÊØÚÛÛX\
NÜØÚÛÛX\šÙ\‹›ÛŠ	Ù˜YÙ[™	Ë

OOØÛÛœİ\ØÚÛÛX\šÙ\‹™Ù]]™Ê
NÜØÚÛÛX\]\›]ÜØÚÛÛX\™Ï\›™ÎØ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹[]	ÊK˜[YO\›]Ø‹œ]Y\TÙ[XİÜŠ	ÈÙ‹[™ÉÊK˜[YO\›™ßJ_\ØÚÛÛX\›ÛŠ	ØÛXÚÉËOOÜØÚÛÛX\]YK›]™Ë›]ÜØÚÛÛX\™ÏYK›]™Ë›™ÎÚYŠØÚÛÛX\šÙ\Š\ØÚÛÛX\šÙ\‹œÙ]]™ÊK›]™ÊNÙ[ÙHØÚÛÛX\šÙ\S›X\šÙ\ŠK›]™ËÙ˜YÙØX›NY_JK˜YÊØÚÛÛX\
NØ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹[]	ÊK˜[YOYK›]™Ë›]Ø‹œ]Y\TÙ[XİÜŠ	ÈÙ‹[™ÉÊK˜[YOYK›]™Ë›™ÎßJNÜÙ][Y[İ]


OOœØÚÛÛX\š[˜[Y]TÚ^™J
KLŒ
_NÂ˜ÛÛœİÙ[XİØÚÛÛ^OÜÙ[XİYØÚÛÛ^Ø‹œ]Y\TÙ[XİÜŠ	ÈÙ‹\ØÚÛÛ	ÊK˜[YO^‹šYØ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹\ØÚÛÛ[˜[YIÊK˜[YO^‹›˜[YNØ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹[]	ÊK˜[YO^‹›]]YOÏÉÉÎØ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹[™ÉÊK˜[YO^‹›Û™Ú]YOÏÉÉÎÜØÚÛÛX\]^‹›]]YNÜØÚÛÛX\™Ï^‹›Û™Ú]YNØÛÛœİ\ÏS[X™\‹š\Ñš[š]J[X™\Š‹›]]YJJI‰“[X™\‹š\Ñš[š]J[X™\Š‹›Û™Ú]YJJNØ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹\ØÚÛÛ[X\	ÊKœİ[K™\Ü^OZ\ÏÉØ›ØÚÉÎ‰Ø›ØÚÉÎØ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹[X\[›İIÊKœİ[K™\Ü^OIØ›ØÚÉÎÜ™[™\”ØÚÛÛX\

_NÂ˜ÛÛœİØYØÚÛÛ™\İ[ÏX\Ş[˜Ê
OOØÛÛœİOTİš[™Ê‹œ]Y\TÙ[XİÜŠ	ÈÙ‹\ØÚÛÛ\ÙX\˜Ú	ÊK˜[Y_	ÉÊKš[J
KX‹œ]Y\TÙ[XİÜŠ	ÈÙ‹Y\İšXİ	ÊK˜[YNØÛÛœİœJ]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKÜØÚÛÛÏÙ\İšXİIÊÙ[˜ÛÙUT’PÛÛ\Û™[

JÊOÉÉœÙX\˜ÚIÊÙ[˜ÛÙUT’PÛÛ\Û™[
JN‰ÉÊJÉÉ›[Z]ML	ÊJKš][\ß×NØÛÛœİ›ŞX‹œ]Y\TÙ[XİÜŠ	ÈÙ‹\ØÚÛÛ\™\İ[ÉÊNØ›Şš[›™\’S\œ‹œÛXÙJ
K›X\
O‰Ï]Ûˆ\OH˜]Ûˆˆ]K\ØÚÛÛZYH‰ÊŞ‹šY
ÉÈˆÛ\ÜÏHœÜİ‹\ØÚÛÛ\XÚÈ‰ÊÙ\ØÊ‹›˜[YJJÉÏØ]‰ÊÙ\ØÊ‹˜ÛÙ_	ÉÊJÉÈ8 (ˆ6a¶)ö+vã6aÈ	ÊÙ\ØÊ‹™YXØ][Û˜[Ù\İšXİ	ÉÊJÉÈ8 (ˆ	ÊÙ\ØÊ‹˜ÛÛ\[WÛ˜[Y\ß	öa¶)öav-6+¶-IÊJÉÏÙ]Ø]Û‰ÊKš›Ú[Š	ÉÊ_	Ï]ˆÛ\ÜÏHœÜİ‹[\ÙÈ¶av+ö,v,öaø #6)öã6o¶ã6+ö)È6a¶-6+ËÙ]‰ÎØ›Şœ]Y\TÙ[XİÜ[
	ÖÙ]K\ØÚÛÛZYIÊK™›Ü‘XXÚ
O˜‹›Û˜ÛXÚÏJ
OOØÛÛœİ\œ‹™š[™
O“[X™\ŠšY
OOOS[X™\Š‹™]\Ù]œØÚÛÛY
JNÚYŠŠ\Ù[XİØÚÛÛ
Š_JNßNÂ˜‹œ]Y\TÙ[XİÜŠ	ÈÙ‹Y\İšXİ	ÊK›Û˜Ú[™ÙO[ØYØÚÛÛ™\İ[ÎØ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹\ØÚÛÛ\ÙX\˜Ú	ÊK›Ûš[œ]J
OOØÛX\•[Y[İ]
‹œ]Y\TÙ[XİÜŠ	ÈÙ‹\ØÚÛÛ\ÙX\˜Ú	ÊK—İ
NØ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹\ØÚÛÛ\ÙX\˜Ú	ÊK—İ\Ù][Y[İ]
ØYØÚÛÛ™\İ[ËŒŒ
_NÂšYŠ[š]X[œØÚÛÛÚY
^ØÛÛœİ\ÜËš][\Ë™š[™
O“[X™\ŠšY
OOOS[X™\Š[š]X[œØÚÛÛÚY
JNÚYŠŠ\Ù[XİØÚÛÛ
ŠNÙ[Ù^ÜÙ[XİYØÚÛÛ^ÚYš[š]X[œØÚÛÛÚY˜[YNš[š]X[œØÚÛÛÛ˜[Y_	ÉË]]YNœØÚÛÛØÓ]Û™Ú]YNœØÚÛÛØÓ™ËY™\ÜÎš[š]X[›ØØ][Û—İ^	ÉßNÜ™[™\”ØÚÛÛX\

__B˜‹œ]Y\TÙ[XİÜŠ	ÈÙ‹]\ÙKYÜÉÊK›Û˜ÛXÚÏJ
OOÛ˜]šYØ]Ü‹™Ù[ÛØØ][ÛË™Ù]İ\œ™[ÜÚ][ÛŠOÜØÚÛÛX\]\˜ÛÛÜ™Ë›]]YNÜØÚÛÛX\™Ï\˜ÛÛÜ™Ë›Û™Ú]YNØ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹[]	ÊK˜[YO\˜ÛÛÜ™Ë›]]YNØ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹[™ÉÊK˜[YO\˜ÛÛÜ™Ë›Û™Ú]YNÜ™[™\”ØÚÛÛX\

_K

OO˜[\
	ö+ö,vã6)ö`v*ˆ6avb6`¶.vã6*ˆ6`v.va6ã6a¶)öavb6`v`ˆ6*6b6+ÉÊKÙ[˜X›RYÚXØİ\˜XŞNY_J_NÂ˜‹œ]Y\TÙ[XİÜŠ	ÈÙ‹\Ø]™K\ØÚÛÛ[ØÉÊK›Û˜ÛXÚÏX\Ş[˜Ê
OOØÛÛœİYS[X™\Š‹œ]Y\TÙ[XİÜŠ	ÈÙ‹\ØÚÛÛ	ÊK˜[Y_
K]S[X™\Š‹œ]Y\TÙ[XİÜŠ	ÈÙ‹[]	ÊK˜[YJK™ÏS[X™\Š‹œ]Y\TÙ[XİÜŠ	ÈÙ‹[™ÉÊK˜[YJNÚYŠZYS[X™\‹š\Ñš[š]J]
_S[X™\‹š\Ñš[š]J™ÊJ\™]\›ˆ[\
	ö)ö*6*¶+ö)È6av+ö,v,öaÈ6b6av+¶*¶-v)ö*ˆ6av.v*¶*6,H6,v)È6av-6+¶-H6ªva¶ã6+Ë‰ÊNİ^Ø]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKÜØÚÛÛËÉÊÚY
ÉËÛØØ][Û‰ËÛY]Ù‰ÔÔÕ	Ë›ÙNÛ]]YN›]Û™Ú]YN›™ß_JNÜØÚÛÛX\][]ÜØÚÛÛX\™Ï[™ÎØ[\
	öavb6`¶.vã6*ˆ6av+ö,v,öaÈ6,6+¶ã6,vaÈ6-6+Ë‰ÊNÜ™[™\”ØÚÛÛX\

_XØ]Ú
J^Ø[\
K›Y\ÜØYÙJ__NÂ˜ÛÛœİİ\İÛU\OX‹œ]Y\TÙ[XİÜŠ	ÈÙ‹]	ÊKİ\İÛPÛÛÜX‹œ]Y\TÙ[XİÜŠ	ÈÙ‹]˜ÉÊNØÛÛœİÙ]İ\J
OOØÛÛœİXİ\İÛU\K˜[YOOOIö,ö)öã6,IË˜ÏXİ\İÛPÛÛÜ‹˜[YOOOIö,ö)öã6,IÎØ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹]Xİ\İÛK]Ü˜\	ÊKœİ[K™\Ü^O]ÉØ›ØÚÉÎ‰Û›Û™IÎØ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹]˜ËXİ\İÛK]Ü˜\	ÊKœİ[K™\Ü^O]˜ÏÉØ›ØÚÉÎ‰Û›Û™IÎßNØİ\İÛU\K›Û˜Ú[™ÙO\Ù]İ\Øİ\İÛPÛÛÜ‹›Û˜Ú[™ÙO\Ù]İ\Â˜ÛÛœİ[š]X[•Xİ\İÛU\Kœ]Y\TÙ[XİÜŠ	ÛÜ[Û›XÚ[
ŠIÊNÈYŠ[š]X[™ZXÛWİ\H	‰ˆVË‹‹ŠY]K™ZXÛWİ\\ß×JWKš[˜ÛY\Êİš[™Ê[š]X[™ZXÛWİ\JJJ^Øİ\İÛU\K˜[YOIö,ö)öã6,IÎØ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹]Xİ\İÛIÊK˜[YOZ[š]X[™ZXÛWİ\_Y[ÙHİ\İÛU\K˜[YOZ[š]X[™ZXÛWİ\_	ÉÎÚYŠ[š]X[™ZXÛWØÛÛÜˆ	‰ˆVË‹‹ŠY]K™ZXÛWØÛÛÜœß×JWKš[˜ÛY\Êİš[™Ê[š]X[™ZXÛWØÛÛÜŠJJ^Øİ\İÛPÛÛÜ‹˜[YOIö,ö)öã6,IÎØ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹]˜ËXİ\İÛIÊK˜[YOZ[š]X[™ZXÛWØÛÛÜŸY[ÙHİ\İÛPÛÛÜ‹˜[YOZ[š]X[™ZXÛWØÛÛÜŸ	ÉÎÜÙ]İ\Š
NÂ˜ÛÛœİÛİ[\JY[JOOØÛÛœİX‹œ]Y\TÙ[XİÜŠY
KSX]›X^

\œÙR[
˜[YKL
_
JÙ[JNŞ˜[YO[ŸNØ‹œ]Y\TÙ[XİÜŠ	ÈÙœ›Û\\ÉÊK›Û˜ÛXÚÏJ
OO˜Ûİ[\Š	ÈÙ‹Yœ›Û	ËJNØ‹œ]Y\TÙ[XİÜŠ	ÈÙœ›Û[Z[\ÉÊK›Û˜ÛXÚÏJ
OO˜Ûİ[\Š	ÈÙ‹Yœ›Û	ËLJNØ‹œ]Y\TÙ[XİÜŠ	ÈÜ™X\‹\\ÉÊK›Û˜ÛXÚÏJ
OO˜Ûİ[\Š	ÈÙ‹\™X\‰ËJNØ‹œ]Y\TÙ[XİÜŠ	ÈÜ™X\‹[Z[\ÉÊK›Û˜ÛXÚÏJ
OO˜Ûİ[\Š	ÈÙ‹\™X\‰ËLJNÂ˜ÛÛœİŞ[˜ÔØ[YOJ
OOØÛÛœİÚXÚÙYX‹œ]Y\TÙ[XİÜŠ	ÈÙ‹\Ø[YK\ØÚÛÛ	ÊK˜ÚXÚÙYÚYŠÚXÚÙY
^Ø‹œ]Y\TÙ[XİÜŠ	ÈÙ‹[]	ÊK˜[YO\ØÚÛÛX\]ÏÉÉÎØ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹[™ÉÊK˜[YO\ØÚÛÛX\™ÏÏÉÉÎØ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹[ØÉÊK˜[YOJÙ[XİYØÚÛÛ	‰œÙ[XİYØÚÛÛ˜Y™\ÜÊ_	öavªv)öaˆ6av+ö,v,öaÉÎØ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹[]	ÊKœ™XYÛ›O]YNØ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹[™ÉÊKœ™XYÛ›O]YNßY[Ù^Ø‹œ]Y\TÙ[XİÜŠ	ÈÙ‹[]	ÊKœ™XYÛ›OY˜[ÙNØ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹[™ÉÊKœ™XYÛ›OY˜[Ù__NØ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹\Ø[YK\ØÚÛÛ	ÊK›Û˜Ú[™ÙO\Ş[˜ÔØ[YNÜŞ[˜ÔØ[YJ
NÂ˜‹œ]Y\TÙ[XİÜŠ	ÈÙ‹YÙ]YÜÉÊK›Û˜ÛXÚÏJ
OO›˜]šYØ]Ü‹™Ù[ÛØØ][ÛË™Ù]İ\œ™[ÜÚ][ÛŠOØ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹[]	ÊK˜[YO\˜ÛÛÜ™Ë›]]YNØ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹[™ÉÊK˜[YO\˜ÛÛÜ™Ë›Û™Ú]YNØ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹\Ø[YK\ØÚÛÛ	ÊK˜ÚXÚÙYY˜[ÙNÜŞ[˜ÔØ[YJ
_K

OO˜[\
	ö+ö,vã6)ö`v*ˆÔÈ6a¶)öavb6`v`ˆ6*6b6+ÉÊKÙ[˜X›RYÚXØİ\˜XŞNY_JNÂ˜ÛÛœİ\ØYİÏX\Ş[˜ÊYš[JOOÚYŠYš[J\™]\›ØÛÛœİ™[™]È›Ü›Q]J
NÙ™˜\[™
	Ùš[IËš[Kš[K›˜[Y_	Ú[œÜXİ[Û‹šœÉÊNØÛÛœİ^ßNÚYŠËÚÙ[ŠZ]]Üš^˜][ÛTËÚÙ[ØÛÛœİœX]ØZ]™]Ú
	ËØ\KÜØÚÛÛ\Ù\šXÙKÚ[œÜXİ[ÛœËÉÊÚY
ÉËÜİÜÉËÛY]Ù‰ÔÔÕ	ËXY\œÎš›ÙN™™Ü™Y[X[Î‰Ú[˜ÛYIßJNØÛÛœİX]ØZ]œ‹šœÛÛŠ
NÚYŠ\œ‹›ÚÊ]›İÈ\œ›ÜŠ™\œ›ÜŸ	ö(¶o¶a6b6+È6*¶-vb6ã6,H6a¶)öavb6`v`ˆ6*6b6+Ë‰Ê_NÂ˜‹œ]Y\TÙ[XİÜŠ	ÈÙ‹\Ø]™IÊK›Û˜ÛXÚÏX\Ş[˜È]OÙ]‹œ™]™[Y˜][

NØÛÛœİ›ÙO^ÙYXØ][Û˜[Ù\İšXİ˜‹œ]Y\TÙ[XİÜŠ	ÈÙ‹Y\İšXİ	ÊK˜[YKÛÛ\[WÚY˜‹œ]Y\TÙ[XİÜŠ	ÈÙ‹XÛÛ\[IÊK˜[Y_[ØÚÛÛÚY˜‹œ]Y\TÙ[XİÜŠ	ÈÙ‹\ØÚÛÛ	ÊK˜[Y_[ØÚÛÛÙÙ[™\˜‹œ]Y\TÙ[XİÜŠ	ÈÙ‹YÙ[™\‰ÊK˜[YK]Wİ™YN˜‹œ]Y\TÙ[XİÜŠ	ÈÙ‹\ÉÊK˜[YK]WÛ]\˜‹œ]Y\TÙ[XİÜŠ	ÈÙ‹\	ÊK˜[YK]WİÛÎ˜‹œ]Y\TÙ[XİÜŠ	ÈÙ‹\‰ÊK˜[YK™ZXÛWİ\N˜İ\İÛU\K˜[YOOOIö,ö)öã6,IÏÊ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹]Xİ\İÛIÊK˜[Y_	ÉÊN˜İ\İÛU\K˜[YK™ZXÛWİ\WØİ\İÛN˜İ\İÛU\K˜[YOOOIö,ö)öã6,IÏÊ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹]Xİ\İÛIÊK˜[Y_	ÉÊNˆ	ÉË™ZXÛWØÛÛÜ˜İ\İÛPÛÛÜ‹˜[YOOOIö,ö)öã6,IÏÊ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹]˜ËXİ\İÛIÊK˜[Y_	ÉÊN˜İ\İÛPÛÛÜ‹˜[YK™ZXÛWØÛÛÜ—Øİ\İÛN˜İ\İÛPÛÛÜ‹˜[YOOOIö,ö)öã6,IÏÊ‹œ]Y\TÙ[XİÜŠ	ÈÙ‹]˜ËXİ\İÛIÊK˜[Y_	ÉÊN‰ÉË\ÜÙ[™Ù\—Ùœ›ÛØÛİ[œ\œÙR[
‹œ]Y\TÙ[XİÜŠ	ÈÙ‹Yœ›Û	ÊK˜[YKL
_\ÜÙ[™Ù\—Ü™X\—ØÛİ[œ\œÙR[
‹œ]Y\TÙ[XİÜŠ	ÈÙ‹\™X\‰ÊK˜[YKL
_š]™\—ÙÙ[™\˜‹œ]Y\TÙ[XİÜŠ	ÈÙ‹YÉÊK˜[YKÙ\YšXØ]WÜİ]\Î˜‹œ]Y\TÙ[XİÜŠ	ÈÙ‹XÙ\	ÊK˜[YKš[Û][Û—Ù]N˜‹œ]Y\TÙ[XİÜŠ	ÈÙ‹Y]IÊK˜[YKš[Û][Û—İ[YN˜‹œ]Y\TÙ[XİÜŠ	ÈÙ‹][YIÊK˜[YKØØ][Û—İ^˜‹œ]Y\TÙ[XİÜŠ	ÈÙ‹\Ø[YK\ØÚÛÛ	ÊK˜ÚXÚÙYÉöavªv)öaˆ6av+ö,v,öaÉÎ˜‹œ]Y\TÙ[XİÜŠ	ÈÙ‹[ØÉÊK˜[YK]]YN˜‹œ]Y\TÙ[XİÜŠ	ÈÙ‹[]	ÊK˜[Y_[Û™Ú]YN˜‹œ]Y\TÙ[XİÜŠ	ÈÙ‹[™ÉÊK˜[Y_[\ÙWÜØÚÛÛÛØØ][Û˜‹œ]Y\TÙ[XİÜŠ	ÈÙ‹\Ø[YK\ØÚÛÛ	ÊK˜ÚXÚÙYÌNŒ\ØÜš\[Û˜‹œ]Y\TÙ[XİÜŠ	ÈÙ‹Y\ØÉÊK˜[YKš[Û][Û—ÚYÎ–Ë‹‹˜‹œ]Y\TÙ[XİÜ[
	ÖÙ]K]—N˜ÚXÚÙY	ÊWK›X\
O™]\Ù]Š_Nİ^ØÛÛœİX]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKÚ[œÜXİ[ÛœÉÊÊ[š]X[šYÉËÉÊÚ[š]X[šY‰ÉÊKÛY]Ùš[š]X[šYÉÔU	Î‰ÔÔÕ	Ë›Ù_JNØÛÛœİYS[X™\Š‹šY[š]X[šY
NØÛÛœİİÏX‹œ]Y\TÙ[XİÜŠ	ÈÙ‹\İÉÊK™š[\ÏË–ÌNÚYŠİÉ‰šY
X]ØZ]\ØYİÊYİÊNØ[\
[š]X[šYÉöb6ã6,v)öã6-6*6)ö,¶+öã6+È6,6+¶ã6,vaÈ6-6+Ë‰Î‰ö*6)ö,¶+öã6+È6*6)È6avb6`v`¶ã6*ˆ6*ö*6*ˆ6-6+Ë‰ÊNÔË™Y][™Ï[[Ø]ØZ]™[™\Š	Ú[œÜXİ[ÛœÉÊ_XØ]Ú
J^Ø[\
K›Y\ÜØYÙJ__NÂœ™]\›ŸBšYŠOOIÜ™\ÜÉÊ^Ø‹š[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹XØ\™Ï¶«ö,¶)ö,v-8 #6aö)È6b6+¶,vb6+6ã^Ù[ÚÏ]ˆÛ\ÜÏHœÜİ‹XXİ[ÛœÈ[œ]YHœ™\\ÙX\˜ÚˆÛ\ÜÏHœÜİ‹Z[œ]ˆXÙZÛ\H¶+6,ö*¶+6b[œ]YHœ™\Y\İšXİˆÛ\ÜÏHœÜİ‹Z[œ]ˆXÙZÛ\H¶a¶)ö+vã6aÈ]ÛˆYHœÜİ‹Y^¶+¶,vb6+6ã6*6)ö,¶+öã6+öaö)ÏØ]Û]ÛˆYHœÜİ‹Y^\È¶+¶,vb6+6ã6av+ö)ö,v,ÏØ]Û]ÛˆYHœÜİ‹Y^XÈ¶+¶,vb6+6ã6-6,vªv*¸ #6aö)ÏØ]ÛÙ]Ù]‰ÎÖÖÉÜÜİ‹Y^	Ë	Ú[œÜXİ[ÛœÉ×KÉÜÜİ‹Y^\ÉË	ÜØÚÛÛÉ×KÉÜÜİ‹Y^XÉË	ØÛÛ\[šY\É×WK™›Ü‘XXÚ

ÚYJOO˜‹œ]Y\TÙ[XİÜŠ	ÈÉÊÚY
K›Û˜ÛXÚÏX\Ş[˜Ê
OOİ^ØÛÛœİ˜\ÙO]OOIÚ[œÜXİ[ÛœÉÏÉËØ\KÜØÚÛÛ\Ù\šXÙKÙ^ÜYš[\™Yİ\OZ[œÜXİ[ÛœÉœÙX\˜ÚIÊÙ[˜ÛÙUT’PÛÛ\Û™[
‹œ]Y\TÙ[XİÜŠ	ÈÜ™\\ÙX\˜Ú	ÊOË˜[Y_	ÉÊJÉÉ™\İšXİIÊÙ[˜ÛÙUT’PÛÛ\Û™[
‹œ]Y\TÙ[XİÜŠ	ÈÜ™\Y\İšXİ	ÊOË˜[Y_	ÉÊN‰ËØ\KÜØÚÛÛ\Ù\šXÙKÙ^Üİ\OIÊİØÛÛœİX]ØZ]™]Ú
˜\ÙKÚXY\œÎ”ËÚÙ[ŞĞ]]Üš^˜][Û”ËÚÙ[ŸNß_JNÚYŠ\‹›ÚÊ]›İÈ\œ›ÜŠ	ö+¶,vb6+6ã6`¶)ö*6a6+ö,vã6)ö`v*ˆ6a¶ã6,ö*‰ÊNØÛÛœİ›ØX]ØZ]‹˜›ØŠ
NØÛÛœİOUT“˜Ü™X]SØš™XİT“
›ØŠKOYØİ[Y[˜Ü™X]Q[[Y[
	ØIÊNØKš™Y]NØK™İÛ›ØYIö,ö,vb6ã6,×öav+ö)ö,v,×ÉÊİ
ÉËŞ	ÎØK˜ÛXÚÊ
NÜÙ][Y[İ]


OO•T“œ™]›ÚÙSØš™XİT“
JKL
_XØ]Ú
J^Ø[\
K›Y\ÜØYÙJ__JNÜ™]\›ŸBšYŠOOIØÛÛ™šYÉÊ^ÚYŠJ]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKØXØÙ\ÜÉÊJK˜Ø[—ÙY]
^Ø‹š[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹[\ÙÈ¶+ö,ö*¶,v,öã6av+öã6,vã6*ˆ6*¶a¶.6ã6av)ö*ˆ6a¶+ö)ö,vã6+ËÙ]‰ÎÜ™]\›ŸXÛÛœİX]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKØÛÛ™šYÉÊNØÛÛœİÜ›İ\ÏVÖÉÙ\İšXİÉË	öa¶)ö+vã6aø #6aö)öã6(¶avb6,¶-6ã	Ë	Ù\İšXİ	×KÉİ™ZXÛWİ\\ÉË	ö)öa¶b6)ö.H6+¶b6+ö,vb	Ë	İ™ZXÛWİ\I×KÉİ™ZXÛWØÛÛÜœÉË	ö,va¶«È6+¶b6+ö,vb	Ë	İ™ZXÛWØÛÛÜ‰×WNØ‹š[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹YÜšY‰ÊÙÜ›İ\Ë›X\
ÏO‰Ï]ˆÛ\ÜÏHœÜİ‹XØ\™Ï‰ÊÙÖÌWJÉÏÚÏ]ˆÛ\ÜÏHœÜİ‹XXİ[ÛœÈ[œ]Û\ÜÏHœÜİ‹Z[œ]ˆ]KXÙ™ËZ[œ]H‰ÊÙÖÌ—JÉÈˆXÙZÛ\H¶.va¶b6)öaˆ6+6+öã6+È]Ûˆ]KXÙ™ËXYH‰ÊÙÖÌ—JÉÈ¶)ö`v,¶b6+öaØ]ÛÙ]]‰ÊÙÙÖÌWK™š[\ŠO“[X™\Šš\×ØXİ]™JJK›X\
O‰ÏÜ[ˆÛ\ÜÏHœÜİ‹XÚ\‰ÊÙ\ØÊ]JJÉÈ]Ûˆ]KXÙ™ËY[H‰ÊÙÖÌ—JÉÈˆ]KZYH‰ÊŞšY
ÉÈ°åÏØ]ÛÜÜ[‰ÊKš›Ú[Š	ÉÊJÉÏÙ]Ù]‰ÊKš›Ú[Š	ÉÊNÂˆ‹œ]Y\TÙ[XİÜ[
	ÖÙ]KXÙ™ËXYIÊK™›Ü‘XXÚ
O˜‹›Û˜ÛXÚÏX\Ş[˜Ê
OOØÛÛœİ[œX‹œ]Y\TÙ[XİÜŠ	ÖÙ]KXÙ™ËZ[œ]H‰ÊØ‹™]\Ù]˜Ù™ĞY
ÉÈ—IÊNÚYŠZ[œ˜[YKš[J
J\™]\›Ø]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKØÛÛ™šYÉËÛY]Ù‰ÔÔÕ	Ë›ÙNİ\N˜‹™]\Ù]˜Ù™ĞY]Nš[œ˜[YKš[J
__JNÜ™[™\Š	ØÛÛ™šYÉÊ_JNØ‹œ]Y\TÙ[XİÜ[
	ÖÙ]KXÙ™ËY[IÊK™›Ü‘XXÚ
O˜‹›Û˜ÛXÚÏJ
OOœÜİÛÛ™š\›J	ö.¶ã6,v`v.v)öa8 #6,ö)ö,¶ã6«ö,¶ã6a¶aÉË	ö)öã6aˆ6«ö,¶ã6a¶aÈ6+ö,H6*ö*6*¸ #6aö)öã6+6+öã6+È6a¶av)öã6-6+ö)ö+öaÈ6a¶+¶b6)öaö+È6-6+Ë‰Ë\Ş[˜Ê
OOØ]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKØÛÛ™šYÏİ\OIÊÙ[˜ÛÙUT’PÛÛ\Û™[
‹™]\Ù]˜Ù™Ñ[
JÉÉšYIÊØ‹™]\Ù]šYÛY]Ù‰ÑSUIßJNÜ™[™\Š	ØÛÛ™šYÉÊ_JJNÜ™]\›ŸBšYŠOOIÜ\›Z\ÜÚ[ÛœÉÊ^ØÛÛœİX]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKÜ\›Z\ÜÚ[ÛœÉÊNØ‹š[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹XØ\™Ï¶+ö,ö*¶,v,öã6,öav*¸ #6aö)ÏÚÏX›HÛ\ÜÏHœÜİ‹]X›HXY¶,öav*İ¶av-6)öaö+öaÏİ¶*ö*6*İ¶b6ã6,v)öã6-İ¶+v,6`Oİ‘^Ù[İ¶«ö,¶)ö,v-İİİİXY›ÙO‰ÊÙš][\Ë›X\
O‰Ïˆ]K\›ÛOH‰ÊÜ‹šY
ÉÈ‰ÊÙ\ØÊ‹]JJÉÏİ‰ÊÖÉİšY]ÉË	ØÜ™X]IË	ÙY]	Ë	Ù[]IË	Ú[\Ü	Ë	Ü™\Ü	×K›X\
ÏO‰Ï[œ]\OH˜ÚXÚØ›Şˆ]KZÏH‰ÊÚÊÉÈˆ	ÊÊ–ÉØØ[—ÉÊÚ×OÉØÚXÚÙY	Î‰ÉÊJÉÏİ‰ÊKš›Ú[Š	ÉÊJÉÏ]ÛˆÛ\ÜÏHœÜİ‹\Ø]™K\\›H¶,6+¶ã6,vaÏØ]Ûİİ‰ÊKš›Ú[Š	ÉÊJÉÏİ›ÙOİX›OÙ]‰ÎØ‹œ]Y\TÙ[XİÜ[
	ËœÜİ‹\Ø]™K\\›IÊK™›Ü‘XXÚ
O˜‹›Û˜ÛXÚÏX\Ş[˜Ê
OOØÛÛœİX‹˜ÛÜÙ\İ
	İ‰ÊK›ÙO^ßNİ‹œ]Y\TÙ[XİÜ[
	ÖÙ]KZ×IÊK™›Ü‘XXÚ
O˜›ÙVÉØØ[—ÉÊŞ™]\Ù]š×O^˜ÚXÚÙYÌNŒ
NØ]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKÜ\›Z\ÜÚ[ÛœËÉÊİ‹™]\Ù]œ›ÛKÛY]Ù‰ÔÔÕ	Ë›Ù_JNØ‹^ÛÛ[Iö,6+¶ã6,vaÈ6-6+ÉÎÜÙ][Y[İ]


OO˜‹^ÛÛ[Iö,6+¶ã6,vaÉËLŒ
_JNÜ™]\›ŸBšYŠOOIÛX\	Ê^ÂˆÛÛœİX]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKÚ[œÜXİ[Û‹[X\	ÊNÚYŠTËœ›ÛİTËœ›Ûİš\ĞÛÛ›™XİYËœ›Ûİœ]Y\TÙ[XİÜŠ	ËœÜİ‹X›ÙIÊHOOXŸTËœ›Ûİœ]Y\TÙ[XİÜŠ	ÖÙ]K]H›X\—IÊOË˜Û\ÜÓ\İ˜ÛÛZ[œÊ	ÛÛ‰ÊJ\™]\›ØÛÛœİ›ÛİX]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKØ›Ûİİ˜\	ÊNÚYŠTËœ›ÛİTËœ›Ûİš\ĞÛÛ›™XİYËœ›Ûİœ]Y\TÙ[XİÜŠ	ËœÜİ‹X›ÙIÊHOOXŸTËœ›Ûİœ]Y\TÙ[XİÜŠ	ÖÙ]K]H›X\—IÊOË˜Û\ÜÓ\İ˜ÛÛZ[œÊ	ÛÛ‰ÊJ\™]\›Ù™\İšXİØ›İ[™\šY\ÏX›Ûİ™\İšXİØ›İ[™\šY\ß×NÂˆ‹š[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹XØ\™Ï¶a¶`¶-6aÈ6av+ö)ö,v,È6*6)ö,¶+öã6+ö-6+öaÈ6b6*6)ö,¶,v,öã8 #6-6+öaÏÚÏİ[OH™›Û\Ú^™NŒL\ØÛÛÜˆÍÌH¶+ö,H6)öã6aˆ6a¶`¶-6aÈ6`v`¶-È6av+ö)ö,v,öã6a¶av)öã6-6+ö)ö+öaÈ6avã8 #6-6b6a¶+È6ªvaÈ6+v+ö)ö`¶a6ã6ªH6*6)ö,¶+öã6+Ëö*6)ö,¶,v,öã6,ö,vb6ã6,È6av+ö)ö,v,È6*6,v)öã6(¶a¸ #6aö)È6*ö*6*ˆ6-6+öaÈ6b6av+¶*¶-v)ö*ˆ6+6.¶,v)ö`vã6)öã6ã6av.v*¶*6,H6+ö)ö,va¶+ËÜ]ˆYHœÜİ‹Z[œÜXİ[Û‹[X\X›ØÚÈÙ]Ù]‰ÎÂˆ[İ[[œÜXİ[Û“X\
‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹Z[œÜXİ[Û‹[X\X›ØÚÉÊKš][\ß×K™\İšXİØ›İ[™\šY\ß×JNÂˆ™]\›ÂŸB˜ÛÛœİ\Ò[œÏ]OOIÚ[œÜXİ[ÛœÉÎØÛÛœİOIÏ]ˆÛ\ÜÏHœÜİ‹XXİ[ÛœÈ‰ÊÊZ\Ò[œÏÉÏ]ÛˆYHœÜİ‹XY‰ÊÊOOIØÛÛ\[šY\ÉÏÉö)ö`v,¶b6+öaˆ6-6,vªv*‰Î‰ö)ö`v,¶b6+öaˆ6av+ö,v,öaÉÊJÉÏØ]Û‰Î‰Ï]ÛˆYHœÜİ‹[™]È¶*ö*6*ˆ6*6)ö,¶+öã6+È6+6+öã6+ÏØ]Û‰ÊJÉÏ[œ]YHœÜİ‹\ÙX\˜ÚˆÛ\ÜÏHœÜİ‹Z[œ]ˆXÙZÛ\H‰ÊÊ\Ò[œÏÉö+6,ö*¶+6b6ã6av+ö,v,öaö#6-6,vªv*¶#6o¶a6)öªH6ã6)È6av+va	ÎOOIØÛÛ\[šY\ÉÏÉö+6,ö*¶+6b6ã6-6,vªv*‰Î‰ö+6,ö*¶+6b6ã6av+ö,v,öaÉÊJÉÈÙ]]ˆYHœÜİ‹[\İˆÛ\ÜÏHœÜİ‹XØ\™¶+ö,H6+v)öa6+ö,vã6)ö`v*¸ )Ù]‰ÎØ‹š[›™\’S\NØÛÛœİ[œ]X‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹\ÙX\˜Ú	ÊNÚYŠ‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹[™]ÉÊJX‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹[™]ÉÊK›Û˜ÛXÚÏJ
OOÔË™Y][™Ï[[Ü™[™\Š	ØÜ™X]IÊ_NÚYŠ‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹XY	ÊJX‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹XY	ÊK›Û˜ÛXÚÏJ
OOœÜİ‘[]Q›Ü›J[ØY
NÛ]YÙOLNÂ˜ÛÛœİØYX\Ş[˜Ê
OOØÛÛœİ\]OOIØÛÛ\[šY\ÉÏÉØÛÛ\[šY\Ë\YÙIÎOOIÜØÚÛÛÉÏÉÜØÚÛÛË\YÙIÎ‰Ú[œÜXİ[ÛœË\YÙIÎÛ]]OOIİ™ZXÛ\ÉÏŞÚ][\Î–×Kİ[ŒYÙNŒKYÙ\ÎŒ_N˜]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKÉÊÙ\
ÉÏÜÙX\˜ÚIÊÙ[˜ÛÙUT’PÛÛ\Û™[
[œ]˜[YJJÉÉœYÙOIÊÜYÙJÉÉœYÙWÜÚ^™OLIÊÊ\Ò[œÏÉÉ™Ü›İ\ØWÜ]OLIÎ‰ÉÊJNÛ]›İÜÏ^š][\ß×KX\›İÜÏ\›İÜÎÚYŠOOIÜØÚÛÛÉÊ^İ^ØÛÛœİİ[SX]›Z[ŠL[X™\Šİ[›İÜË›[™İ
JNØÛÛœİYÙ\ÏSX]›X^
KX]˜ÙZ[
İ[ÌL
JNÛX\›İÜÏV×NÙ›ÜŠ]ÏLNÜÏ\YÙ\ÎÜÊÊÊ^ØÛÛœİ[OX]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKÜØÚÛÛË\YÙOÜÙX\˜ÚIÊÙ[˜ÛÙUT’PÛÛ\Û™[
[œ]˜[YJJÉÉœYÙOIÊÜÊÉÉœYÙWÜÚ^™OLL	ÊNØÛÛœİ\[[Kš][\ß×NÛX\›İÜÏ[X\›İÜË˜ÛÛ˜Ø]
\
NÚYŠ\›[™İL
Xœ™XZÎß_XØ]Ú
Ê^ÛX\›İÜÏ\›İÜÎßZYŠ›İÜË›[™İOOL	‰“[X™\Šİ[
OOOL	‰›X\›İÜË›[™İ
^Ü›İÜÏ[X\›İÜËœÛXÙJJNŞ^Ú][\Îœ›İÜËYÙNŒKYÙWÜÚ^™NŒKİ[›X\›İÜË›[™İYÙ\Î“X]›X^
KX]˜ÙZ[
X\›İÜË›[™İÌJJ_Nß_ZYŠOOIİ™ZXÛ\ÉÊ^Âˆ]YÙOLNÂˆ‹š[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹XØ\™]ˆÛ\ÜÏHœÜİ‹Yš[\‹\[™[Ï¶+6,ö*¸ #6b6+6b6b6`vã6a6*¶,H6+¶b6+ö,vb6aö)öã6,ö,vb6ã6,È6av+ö)ö,v,ÏÚÏ]ˆÛ\ÜÏHœÜİ‹Yš[\‹YÜšYX™[¶+6,ö*¸ #6b6+6b6ã6o¶a6)öªv#6a¶b6.H6b6,va¶«Ï[œ]YH™ZXÛK\ÙX\˜ÚˆÛ\ÜÏHœÜİ‹Z[œ]ˆ\OHœÙX\˜ÚˆXÙZÛ\H¶av*öa6)öbÈ6ìvìˆ6*6ìöí6íH6ã6)È6b6aˆÛX™[X™[¶a¶b6.H6+¶b6+ö,vbÙ[XİYH™ZXÛK]\HˆÛ\ÜÏHœÜİ‹Z[œ]Ü[Ûˆ˜[YOHˆ¶aöavaÈ6)öa¶b6)ö.OÛÜ[ÛÜÙ[XİÛX™[X™[¶,va¶«È6+¶b6+ö,vbÙ[XİYH™ZXÛKXÛÛÜˆˆÛ\ÜÏHœÜİ‹Z[œ]Ü[Ûˆ˜[YOHˆ¶aöavaÈ6,va¶«ø #6aö)ÏÛÜ[ÛÜÙ[XİÛX™[X™[¶a¶b6.H6,v)öa¶a¶+öaÏÙ[XİYH™ZXÛKYÙ[™\ˆˆÛ\ÜÏHœÜİ‹Z[œ]Ü[Ûˆ˜[YOHˆ¶aöavaÏÛÜ[ÛÜ[Û¶+¶)öa¶aOÛÜ[ÛÜ[Û¶(¶`¶)ÏÛÜ[ÛÜ[Û¶a¶)öav-6+¶-OÛÜ[ÛÜÙ[XİÛX™[X™[¶b6-¶.vã6*ˆ6«öb6)öaöãÙ[XİYH™ZXÛKXÙ\ˆÛ\ÜÏHœÜİ‹Z[œ]Ü[Ûˆ˜[YOHˆ¶aöavaÈ6b6-¶.vã6*¸ #6aö)ÏÛÜ[ÛÜ[Û¶av.v*¶*6,OÛÜ[ÛÜ[Û¶a¶)öav.v*¶*6,OÛÜ[ÛÜ[Û¶)ö,v)ö)¶aÈ6a¶-6+ÏÛÜ[ÛÜÙ[XİÛX™[]ÛˆYH™ZXÛKXÛX\ˆˆÛ\ÜÏHœÜİ‹\›İËXˆˆ\OH˜]Ûˆ¶o¶)öªx #6ªv,v+öaˆ6`vã6a6*¶,vaö)ÏØ]ÛÙ]Ù]]ˆÛ\ÜÏHœÜİ‹XXİ[ÛœÈˆİ[OHš\İYKXÛÛ[œÜXÙKX™]ÙY[ˆİ›Û™Ï¶`vaö,v,ö*ˆ6+¶b6+ö,vb6aö)ÏÜİ›Û™Ï]ÛˆYH™ZXÛK[™]È¶+¶b6+ö,vb6ã6+6+öã6+ÏØ]ÛÙ]]ˆYH™ZXÛK[\İˆİ[OH›X\™Ú[‹]ÜŒLœÙ]Ù]‰ÎÂˆÛÛœİ[œ]X‹œ]Y\TÙ[XİÜŠ	Èİ™ZXÛK\ÙX\˜Ú	ÊK\İX‹œ]Y\TÙ[XİÜŠ	Èİ™ZXÛK[\İ	ÊNÂˆÛÛœİØYX\Ş[˜Ê
OOÂˆ^ÂˆÛÛœİ\˜[\Ï[™]ÈT“ÙX\˜Ú\˜[\ÊÜÙX\˜Úš[œ]˜[YKš[J
KYÙN”İš[™ÊYÙJK[Z]‰ÌIË™ZXÛWİ\N˜‹œ]Y\TÙ[XİÜŠ	Èİ™ZXÛK]\IÊK˜[YK™ZXÛWØÛÛÜ˜‹œ]Y\TÙ[XİÜŠ	Èİ™ZXÛKXÛÛÜ‰ÊK˜[YKš]™\—ÙÙ[™\˜‹œ]Y\TÙ[XİÜŠ	Èİ™ZXÛKYÙ[™\‰ÊK˜[YKÙ\YšXØ]WÜİ]\Î˜‹œ]Y\TÙ[XİÜŠ	Èİ™ZXÛKXÙ\	ÊK˜[Y_JNÂˆÛÛœİX]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKİ™ZXÛ\ÏÉÊÜ\˜[\ËÔİš[™Ê
JNÂˆ\İš[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹]X›K]Ü˜\X›HÛ\ÜÏHœÜİ‹]X›HXY¶,v+öã6`Oİ¶o¶a6)öªOİ¶a¶b6.H6+¶b6+ö,vbİ¶,va¶«Ïİ¶,ö,va¶-6ã6aİ¶,v)öa¶a¶+öaÏİ¶«öb6)öaöãİ¶*¶.v+ö)ö+È6*6)ö,¶+öã6+Ïİ¶(¶+¶,vã6aˆ6*6)ö,¶+öã6+Ïİ¶.vava6ã6)ö*İİİXY›ÙO‰ÊÂˆ
š][\ß×JK›X\

‹ŠOO‰Ï‰ÊÜÜİ‘˜J
YÙKLJJŒJÛŠÌJJÉÏİ‰ÊÜÜİ’\˜[”]JŠJÉÏİ‰ÊÙ\ØÊ‹™ZXÛWİ\_	ø %	ÊJÉÏİ‰ÊÙ\ØÊ‹™ZXÛWØÛÛÜŸ	ø %	ÊJÉÏİ‰ÊÜÜİ‘˜J‹œ\ÜÙ[™Ù\—Ùœ›ÛØÛİ[
JÉÈ6+6a6bÈ	ÊÜÜİ‘˜J‹œ\ÜÙ[™Ù\—Ü™X\—ØÛİ[
JÉÈ6.v`¶*İİ›Û™Ï‰ÊÙ\ØÊ‹œÙ\[™Ùš]™\—Û˜[Y_	ö,v)öa¶a¶+öaÈ6a¶)öav-6+¶-IÊJÉÏÜİ›Û™Ï]ˆÛ\ÜÏHœÜİ‹[]]Y‰ÊÙ\ØÊ‹œÙ\[™Ùš]™\—Û˜][Û˜[ØÛÙ_	ÉÊJÉÏÙ]İÜ[ˆÛ\ÜÏHœÜİ‹XÚ\‰ÊÙ\ØÊ‹˜Ù\YšXØ]WÜİ]\ß	öa¶)öav-6+¶-IÊJÉÏÜÜ[İ‰ÊÜÜİ‘˜J‹š[œÜXİ[Û—ØÛİ[
JÉÏİ[YO‰ÊÜÜİ’˜[[Q]J‹›\İÚ[œÜXİ[Û—Ø]
JÉÏİ[YOİ]ˆÛ\ÜÏHœÜİ‹\›İËXXİ[ÛœÈ]ÛˆÛ\ÜÏHœÜİ‹\›İËXˆš[X\Hˆ]KYY]]H‰ÊÜ‹šY
ÉÈ¶b6ã6,v)öã6-Ø]Û]ÛˆÛ\ÜÏHœÜİ‹\›İËXˆ[™Ù\ˆˆ]KY[]H‰ÊÜ‹šY
ÉÈ¶.¶ã6,v`v.v)öaØ]ÛÙ]İİ‰ÊKš›Ú[Š	ÉÊJÂˆ

š][\ß×JK›[™İÉÉÎ‰ÏÛÛÜ[HŒL]ˆÛ\ÜÏHœÜİ‹Y[\K\İ]H¶+¶b6+ö,vb6ã6ã6av-ö)ö*6`ˆ6`vã6a6*¶,vaö)öã6)öa¶*¶+¶)ö*6ã6o¶ã6+ö)È6a¶-6+ËÙ]İİ‰ÊJÂˆ	Ïİ›ÙOİX›OÙ]]ˆÛ\ÜÏHœÜİ‹\YÙ\ˆ]ÛˆYH™ZXÛK\™]ˆˆ	ÊÊYÙOLOÉÙ\ØX›Y	Î‰ÉÊJÉÏ¶`¶*6a6ãØ]ÛÜ[¶-v`v+vaÈ	ÊÜÜİ‘˜JœYÙJJÉÈ6)ö,ˆ	ÊÜÜİ‘˜JœYÙ\ÊJÉÈ8 %	ÊÜÜİ‘˜Jİ[
JÉÈ6+¶b6+ö,vbÜÜ[]ÛˆYH™ZXÛK[™^ˆ	ÊÊYÙO^œYÙ\ÏÉÙ\ØX›Y	Î‰ÉÊJÉÏ¶*6.v+öãØ]ÛÙ]‰ÎÂˆYŠË˜XØÙ\ÜÉ‰ˆTË˜XØÙ\ÜË˜Ø[—ÙY]
[\İœ]Y\TÙ[XİÜ[
	ÖÙ]KYY]]—IÊK™›Ü‘XXÚ
Oœİ[K™\Ü^OIÛ›Û™IÊNÂˆYŠË˜XØÙ\ÜÉ‰ˆTË˜XØÙ\ÜË˜Ø[—Ù[]J[\İœ]Y\TÙ[XİÜ[
	ÖÙ]KY[]—IÊK™›Ü‘XXÚ
Oœİ[K™\Ü^OIÛ›Û™IÊNÂˆ\İœ]Y\TÙ[XİÜŠ	Èİ™ZXÛK\™]‰ÊK›Û˜ÛXÚÏJ
OOÚYŠYÙOŒJ^ÜYÙKKNÛØY

__NÂˆ\İœ]Y\TÙ[XİÜŠ	Èİ™ZXÛK[™^	ÊK›Û˜ÛXÚÏJ
OOÚYŠYÙOœYÙ\Ê^ÜYÙJÊÎÛØY

__NÂˆ\İœ]Y\TÙ[XİÜ[
	ÖÙ]KYY]]—IÊK™›Ü‘XXÚ
O˜‹›Û˜ÛXÚÏX\Ş[˜Ê
OOÂˆÛÛœİ›İÏJš][\ß×JK™š[™
O“[X™\Š‹šY
OOOS[X™\Š‹™]\Ù]™Y]ŠJNÈYŠ\›İÊ\™]\›ÂˆÛÛœİ[IÏ]ˆÛ\ÜÏHœÜİ‹Y›Ü›KYÜšYX™[¶o¶a6)öªO[œ]Û\ÜÏHœÜİ‹Z[œ]ˆ˜[YOH‰ÊÙ\ØÊ›İËœ]_	ÉÊJÉÈˆ™XYÛ›OÛX™[X™[¶a¶b6.H6+¶b6+ö,vb[œ]YH™‹]\HˆÛ\ÜÏHœÜİ‹Z[œ]ˆ˜[YOH‰ÊÙ\ØÊ›İË™ZXÛWİ\_	ÉÊJÉÈÛX™[X™[¶,va¶«È6+¶b6+ö,vb[œ]YH™‹XÛÛÜˆˆÛ\ÜÏHœÜİ‹Z[œ]ˆ˜[YOH‰ÊÙ\ØÊ›İË™ZXÛWØÛÛÜŸ	ÉÊJÉÈÛX™[X™[¶,ö,va¶-6ã6aˆ6+6a6b[œ]YH™‹Yœ›ÛˆÛ\ÜÏHœÜİ‹Z[œ]ˆ\OH›[X™\ˆˆZ[HŒˆ˜[YOH‰ÊÓ[X™\Š›İËœ\ÜÙ[™Ù\—Ùœ›ÛØÛİ[
JÉÈÛX™[X™[¶,ö,va¶-6ã6aˆ6.v`¶*[œ]YH™‹\™X\ˆˆÛ\ÜÏHœÜİ‹Z[œ]ˆ\OH›[X™\ˆˆZ[HŒˆ˜[YOH‰ÊÓ[X™\Š›İËœ\ÜÙ[™Ù\—Ü™X\—ØÛİ[
JÉÈÛX™[X™[¶+6a¶,öã6*ˆ6,v)öa¶a¶+öaÏÙ[XİYH™‹YÈˆÛ\ÜÏHœÜİ‹Z[œ]Ü[Û¶a¶)öav-6+¶-OÛÜ[ÛÜ[Û¶+¶)öa¶aOÛÜ[ÛÜ[Û¶(¶`¶)ÏÛÜ[ÛÜÙ[XİÛX™[X™[¶b6-¶.vã6*ˆ6«öb6)öaöãÙ[XİYH™‹XÙ\ˆÛ\ÜÏHœÜİ‹Z[œ]Ü[Û¶)ö,v)ö)¶aÈ6a¶-6+ÏÛÜ[ÛÜ[Û¶av.v*¶*6,OÛÜ[ÛÜ[Û¶a¶)öav.v*¶*6,OÛÜ[ÛÜÙ[XİÛX™[Ù]‰ÎÂˆÜİ“[Ù[
	öb6ã6,v)öã6-6+¶b6+ö,vb	Ë[\Ş[˜ÈOOÂˆ^Ø]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKİ™ZXÛ\ËÉÊÜ›İËšYÛY]Ù‰ÔU	Ë›ÙNİ™ZXÛWİ\N›Kœ]Y\TÙ[XİÜŠ	Èİ™‹]\IÊK˜[YKš[J
K™ZXÛWØÛÛÜ›Kœ]Y\TÙ[XİÜŠ	Èİ™‹XÛÛÜ‰ÊK˜[YKš[J
K\ÜÙ[™Ù\—Ùœ›ÛØÛİ[›Kœ]Y\TÙ[XİÜŠ	Èİ™‹Yœ›Û	ÊK˜[YK\ÜÙ[™Ù\—Ü™X\—ØÛİ[›Kœ]Y\TÙ[XİÜŠ	Èİ™‹\™X\‰ÊK˜[YKš]™\—ÙÙ[™\›Kœ]Y\TÙ[XİÜŠ	Èİ™‹YÉÊK˜[YKÙ\YšXØ]WÜİ]\Î›Kœ]Y\TÙ[XİÜŠ	Èİ™‹XÙ\	ÊK˜[Y__JNØ]ØZ]ØY

NÜ™]\›ˆY_XØ]Ú
J^Ø[\
K›Y\ÜØYÙJNÜ™]\›ˆ˜[Ù_BˆJNÂˆØİ[Y[œ]Y\TÙ[XİÜŠ	ËœÜİ‹Y›Ü›K[[Ù[İ™‹YÉÊK˜[YO\›İË™š]™\—ÙÙ[™\Ÿ	öa¶)öav-6+¶-IÎÙØİ[Y[œ]Y\TÙ[XİÜŠ	ËœÜİ‹Y›Ü›K[[Ù[İ™‹XÙ\	ÊK˜[YO\›İË˜Ù\YšXØ]WÜİ]\ß	ö)ö,v)ö)¶aÈ6a¶-6+ÉÎÂˆJNÂˆ\İœ]Y\TÙ[XİÜ[
	ÖÙ]KY[]—IÊK™›Ü‘XXÚ
O˜‹›Û˜ÛXÚÏJ
OOœÜİÛÛ™š\›J	ö.¶ã6,v`v.v)öa8 #6,ö)ö,¶ã6+¶b6+ö,vb	Ë	ö+¶b6+ö,vb6)ö,ˆ6`vaö,v,ö*ˆ6+¶b6+ö,vb6aö)öã6`v.v)öa6+¶)ö,v+6avã8 #6-6b6+È6b6,öb6)ö*6`ˆ6*6)ö,¶,v,öã6(¶aˆ6+v`v.6+¶b6)öaö+È6-6+Ë‰Ë\Ş[˜Ê
OOØ]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKİ™ZXÛ\ËÉÊØ‹™]\Ù]™[‹ÛY]Ù‰ÑSUIßJNÛØY

_JJNÂˆXØ]Ú
J^Û\İš[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹[\ÙÈ‰ÊÙ\ØÊK›Y\ÜØYÙ_	ö+¶-ö)È6+ö,H6+ö,vã6)ö`v*ˆ6+¶b6+ö,vb6aö)ÉÊJÉÏÙ]‰ßBˆNÂˆ‹œ]Y\TÙ[XİÜŠ	Èİ™ZXÛK[™]ÉÊKœİ[K™\Ü^OIÛ›Û™IÎÂˆYŠË˜XØÙ\ÜÉ‰ˆTË˜XØÙ\ÜË˜Ø[—ÙY]
X‹œ]Y\TÙ[XİÜŠ	Èİ™ZXÛK[™]ÉÊKœİ[K™\Ü^OIÛ›Û™IÎÂˆ[œ]›Ûš[œ]J
OOØÛX\•[Y[İ]
[œ]—İ
NÚ[œ]—İ\Ù][Y[İ]


OOÜYÙOLNÛØY

_KL
_NÂˆÉİ™ZXÛK]\IË	İ™ZXÛKXÛÛÜ‰Ë	İ™ZXÛKYÙ[™\‰Ë	İ™ZXÛKXÙ\	×K™›Ü‘XXÚ
YO˜‹œ]Y\TÙ[XİÜŠ	ÈÉÊÚY
K›Û˜Ú[™ÙOJ
OOÜYÙOLNÛØY

_JNÂˆ‹œ]Y\TÙ[XİÜŠ	Èİ™ZXÛKXÛX\‰ÊK›Û˜ÛXÚÏJ
OOÚ[œ]˜[YOIÉÎÖÉİ™ZXÛK]\IË	İ™ZXÛKXÛÛÜ‰Ë	İ™ZXÛKYÙ[™\‰Ë	İ™ZXÛKXÙ\	×K™›Ü‘XXÚ
YO˜‹œ]Y\TÙ[XİÜŠ	ÈÉÊÚY
K˜[YOIÉÊNÜYÙOLNÛØY

_NÂˆ^ÂˆÛÛœİY]OJ]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKØ›Ûİİ˜\	ÊJK›Y]_ßNÂˆÖÉİ™ZXÛK]\IËY]K™ZXÛWİ\\×KÉİ™ZXÛKXÛÛÜ‰ËY]K™ZXÛWØÛÛÜœ×WK™›Ü‘XXÚ

ÚY˜[Y\×JOOÂˆÛÛœİÙ[XİX‹œ]Y\TÙ[XİÜŠ	ÈÉÊÚY
NÂˆ
˜[Y\ß×JK™›Ü‘XXÚ
˜[YOOØÛÛœİÜ[ÛYØİ[Y[˜Ü™X]Q[[Y[
	ÛÜ[Û‰ÊNÛÜ[Û‹˜[YO]˜[YNÛÜ[Û‹^ÛÛ[]˜[YNÜÙ[Xİ˜\[™Ú[
Ü[ÛŠ_JNÂˆJNÂˆXØ]Ú
Ê^ËÊˆH™ZXÛH\İ™[XZ[œÈ\ØX›HYˆÜ[Û˜[š[\ˆY]Y]H\È[˜]˜Z[X›Kˆ
‹ßBˆ]ØZ]ØY

NÈ™]\›ÂŸBšYŠOOIØÛÛ\[šY\ÉÊX‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹[\İ	ÊKš[›™\’SIÏX›HÛ\ÜÏHœÜİ‹]X›HXY¶,v+öã6`Oİ¶-6,vªv*İ¶av+öã6,v.v)öavaİ¶avb6*6)öã6a6av+öã6,v.v)öavaİ¶*¶a6`vaˆ6*ö)ö*6*İ¶*¶.v+ö)ö+È6av+ö)ö,v,Ïİ¶av+ö)ö,v,È6*ö*6*¸ #6-6+öaÏİ¶a¶av)öã6a¶+ö«ö)öaİ¶b6-¶.vã6*İ¶o¶,vb6`v)öã6aİ¶.vava6ã6)ö*İİİXY›ÙO‰ÊÜ›İÜË›X\

‹JOO‰Ï‰ÊÊ
YÙKLJJŒJÚJÌJJÉÏİ‰ÊÙ\ØÊ‹›˜[YJJÉÏİ‰ÊÙ\ØÊ‹›X[˜YÙ\—Û˜[YJJÉÏİ‰ÊÙ\ØÊ‹›X[˜YÙ\—Û[Øš[_	ÉÊJÉÏİ‰ÊÙ\ØÊ‹›[™[™WÜÛ™_‹œÛ™_	ÉÊJÉÏİ‰ÊÜ‹œØÚÛÛØÛİ[
ÉÏİ‰ÊÓ[X™\Š‹œ™YÚ\İ\™YÜØÚÛÛØÛİ[
JÉÏİ‰ÊÓ[X™\Š‹œ™\™\Ù[]]™WØÛİ[
JÉÏİ‰ÊÙ\ØÊ‹œİ]\ß	ö`v.v)öa	ÊJÉÏİ‰ÊÊ[X™\Š‹œ›Ùš[WØÛÛ\]JOÉö*¶ªvavã6a	Î‰öa¶)ö`¶-IÊJÉÏİ]ˆÛ\ÜÏHœÜİ‹\›İËXXİ[ÛœÈ]ÛˆÛ\ÜÏHœÜİ‹\›İËXˆš[X\Hˆ]KYY]XÏH‰ÊÜ‹šY
ÉÈ¶b6ã6,v)öã6-Ø]Û]ÛˆÛ\ÜÏHœÜİ‹\›İËXˆ[™Ù\ˆˆ]KY[XÏH‰ÊÜ‹šY
ÉÈ¶+v,6`OØ]ÛÙ]İİ‰ÊKš›Ú[Š	ÉÊJÉÏİ›ÙOİX›O‰ÎÙ[ÙHYŠOOIÜØÚÛÛÉÊX‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹[\İ	ÊKš[›™\’SIÏ]ˆYHœÜİ‹\ØÚÛÛË[X\X›ØÚÈÙ]X›HÛ\ÜÏHœÜİ‹]X›HXY¶,v+öã6`Oİ¶av+ö,v,öaÏİ¶ªv+Ïİ¶a¶)ö+vã6aÏİ¶a¶b6.Oİ¶-6,vªv*İ¶avb6`¶.vã6*İ¶.vava6ã6)ö*İİİXY›ÙO‰ÊÜ›İÜË›X\

‹JOO‰Ï‰ÊÊ
YÙKLJJŒJÚJÌJJÉÏİ‰ÊÙ\ØÊ‹›˜[YJJÉÏİ‰ÊÙ\ØÊ‹˜ÛÙ_	ÉÊJÉÏİ‰ÊÙ\ØÊ‹™YXØ][Û˜[Ù\İšXİ
JÉÏİ‰ÊÙ\ØÊ‹™Ù[™\ŠJÉÏİ‰ÊÙ\ØÊ‹˜ÛÛ\[WÛ˜[Y\ß	öa¶)öav-6+¶-IÊJÉÏİ‰ÊÊ
[X™\‹š\Ñš[š]J[X™\Š‹›]]YJJI‰“[X™\‹š\Ñš[š]J[X™\Š‹›Û™Ú]YJJJOÉö*ö*6*ˆ6-6+öaÉÎ‰ö*ö*6*ˆ6a¶-6+öaÉÊJÉÏİ]ˆÛ\ÜÏHœÜİ‹\›İËXXİ[ÛœÈ]ÛˆÛ\ÜÏHœÜİ‹\›İËXˆš[X\Hˆ]KYY]\ÏH‰ÊÜ‹šY
ÉÈ¶b6ã6,v)öã6-Ø]Û]ÛˆÛ\ÜÏHœÜİ‹\›İËXˆ[™Ù\ˆˆ]KY[\ÏH‰ÊÜ‹šY
ÉÈ¶+v,6`OØ]ÛÙ]İİ‰ÊKš›Ú[Š	ÉÊJÉÏİ›ÙOİX›O‰ÎÙ[ÙH‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹[\İ	ÊKš[›™\’SIÏX›HÛ\ÜÏHœÜİ‹]X›HXY¶,v+öã6`Oİ¶a¶)ö+vã6aÏİ¶-6,vªv*İ¶av+ö,v,öaÏİ¶o¶a6)öªOİ¶*6)ö,¶,v,È6*ö*6*¸ #6ªva¶a¶+öaÏİ¶*¶+¶a6`v)ö*İ¶*¶)ö,vã6+İ¶.vava6ã6)ö*İİİXY›ÙO‰ÊÜ›İÜË›X\

‹JOO‰Ï‰ÊÊ
YÙKLJJŒJÚJÌJJÉÏİ‰ÊÙ\ØÊ‹™YXØ][Û˜[Ù\İšXİ
JÉÏİ‰ÊÙ\ØÊ‹˜ÛÛ\[WÛ˜[Y_	öa¶)öav-6+¶-IÊJÉÏİ‰ÊÙ\ØÊ‹œØÚÛÛÛ˜[Y_	öa¶)öav-6+¶-IÊJÉÏİ‰ÊÖÜ‹œ]Wİ™YK‹œ]WÛ]\‹‹œ]WİÛË	ö)öã6,v)öa‰Ë‹œ]WÜ™YÚ[Û—ØÛÙWK™š[\Š›ÛÛX[ŠKš›Ú[Š	È	ÊJÉÏİ‰ÊÙ\ØÊ‹š[œÜXİÜ—Û˜[Y_	öa¶)öav-6+¶-IÊJÉÏİ‰ÊÙ\ØÊ
‹š[Û][Ûœß×JK™š[\ŠOˆZ\ĞÙ\YšXØ]Uš[Û][ÛŠŠJKš›Ú[Š	ö#	ÊJJÉÏİ‰ÊÙ\ØÊ‹š[Û][Û—Ù]JJÉÈ	ÊÙ\ØÊ‹š[Û][Û—İ[YJJÉÏİ]ˆÛ\ÜÏHœÜİ‹\›İËXXİ[ÛœÈ]ÛˆÛ\ÜÏHœÜİ‹\›İËXˆˆ]K]šY]ÏH‰ÊÜ‹šY
ÉÈ¶+6,¶)¶ã6)ö*Ø]Û]ÛˆÛ\ÜÏHœÜİ‹\›İËXˆš[X\Hˆ]KYY]H‰ÊÜ‹šY
ÉÈ¶b6ã6,v)öã6-Ø]Û]ÛˆÛ\ÜÏHœÜİ‹\›İËXˆ[™Ù\ˆˆ]KY[H‰ÊÜ‹šY
ÉÈ¶+v,6`OØ]ÛÙ]İİ‰ÊKš›Ú[Š	ÉÊJÉÏİ›ÙOİX›O‰ÎÂšYŠ\Ò[œÊ^Ø‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹[\İ	ÊKš[›™\’S\Üİ‘Ü›İ\Y[œÜXİ[Û•X›J›İÜËYÙJNØ‹œ]Y\TÙ[XİÜ[
	ÖÙ]K\]K]š\Ú]×IÊK™›Ü‘XXÚ
]ÛO˜]Û‹›Û˜ÛXÚÏJ
OOœÜİ”ÚİÔ]Uš\Ú]Ê›İÜÖÓ[X™\Š]Û‹™]\Ù]œ]Uš\Ú]ÊWK]ÛŠJNßBšYŠOOIÜØÚÛÛÉÊ^ØÛÛœİX\›ØÚÏX‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹\ØÚÛÛË[X\X›ØÚÉÊNÚYŠX\›ØÚÊ[[İ[ØÚÛÛX\
X\›ØÚËX\›İÜÊ_NÚYŠË˜XØÙ\ÜÊ^ÚYŠTË˜XØÙ\ÜË˜Ø[—ØÜ™X]JX‹œ]Y\TÙ[XİÜ[
	ÈÜÜİ‹[™]ËÜÜİ‹XY	ÊK™›Ü‘XXÚ
Oœİ[K™\Ü^OIÛ›Û™IÊNÚYŠTË˜XØÙ\ÜË˜Ø[—ÙY]
X‹œ]Y\TÙ[XİÜ[
	ÖÙ]KYY]KÙ]KYY]X×KÙ]KYY]\×IÊK™›Ü‘XXÚ
Oœİ[K™\Ü^OIÛ›Û™IÊNÚYŠTË˜XØÙ\ÜË˜Ø[—Ù[]JX‹œ]Y\TÙ[XİÜ[
	ÖÙ]KY[KÙ]KY[X×KÙ]KY[\×IÊK™›Ü‘XXÚ
Oœİ[K™\Ü^OIÛ›Û™IÊNßX‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹[\İ	ÊKš[œÙ\Y˜XÙ[S
	Ø™Y›Ü™Y[™	Ë	Ï]ˆÛ\ÜÏHœÜİ‹\YÙ\ˆ]ÛˆYHœÜİ‹\™]ˆˆ	ÊÊYÙOLOÉÙ\ØX›Y	Î‰ÉÊJÉÏ¶`¶*6a6ãØ]ÛÜ[¶-v`v+vaÈ	ÊÜÜİ‘˜JœYÙJJÉÈ6)ö,ˆ	ÊÜÜİ‘˜JœYÙ\ÊJÉÈ8 %	ÊÜÜİ‘˜Jİ[
JÉÈ	ÊÊ\Ò[œÏÉöo¶a6)öªIÎ‰öavb6,v+ÉÊJÉÏÜÜ[]ÛˆYHœÜİ‹[™^ˆ	ÊÊYÙO^œYÙ\ÏÉÙ\ØX›Y	Î‰ÉÊJÉÏ¶*6.v+öãØ]ÛÙ]‰ÊNÂ˜‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹\™]‰ÊK›Û˜ÛXÚÏJ
OOÚYŠYÙOŒJ^ÜYÙKKNÛØY

__NÂ˜‹œ]Y\TÙ[XİÜŠ	ÈÜÜİ‹[™^	ÊK›Û˜ÛXÚÏJ
OOÚYŠYÙOœYÙ\Ê^ÜYÙJÊÎÛØY

__NÂ˜‹œ]Y\TÙ[XİÜ[
	ÖÙ]K]šY]×IÊK™›Ü‘XXÚ
O›Û˜ÛXÚÏX\Ş[˜Ê
OOØÛÛœİX]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKÚ[œÜXİ[ÛœËÉÊŞ™]\Ù]šY]ÊNØÛÛœİÛYØİ[Y[™Ù][[Y[RY
	ÜÜİ‹Y]Z[[[Ù[	ÊNÚYŠÛ
[Ûœ™[[İ™J
NØÛÛœİİÏJ‹œİÜß×JVÌKÜ˜Ï\İÏÊİË™š[WÜ]	ÉÊN‰ÉÎØÛÛœİOYØİ[Y[˜Ü™X]Q[[Y[
	Ù]‰ÊNÛKšYIÜÜİ‹Y]Z[[[Ù[	ÎÛKœİ[K˜ÜÜÕ^IÜÜÚ][Û™š^YÚ[œÙ]ŒŞ‹Z[™^NNNNNNØ˜XÚÙÜ›İ[™œ™Ø˜JMJNÙ\Ü^N™›^Ø[YÛ‹Z][\Î˜Ù[\Ú\İYKXÛÛ[˜Ù[\ÜY[™ÎŒŒ	ÎÛKš[›™\’SIÏ]ˆİ[OH˜˜XÚÙÜ›İ[™ˆÙ™™Ø›Ü™\‹\˜Y]\ÎŒMœÛX^]ÚYÌŒİÚYŒL	NÛX^ZZYÚLšÛİ™\™›İÎ˜]]ÎÜY[™ÎŒNÙ\™Xİ[Ûœ]ˆİ[OH™\Ü^N™›^Ú\İYKXÛÛ[œÜXÙKX™]ÙY[Ø[YÛ‹Z][\Î˜Ù[\ˆÈİ[OH›X\™Ú[Œ¶+6,¶)¶ã6)ö*ˆ6*6)ö,¶+öã6+ÏÚÏ]ÛˆYHœÜİ‹Y]Z[XÛÜÙH¶*6,ö*¶aØ]ÛÙ]¶*6)ö,¶,v,È6*ö*6*¸ #6ªva¶a¶+öaÎˆ	ÊÙ\ØÊ‹š[œÜXİÜ—Û˜[Y_	öa¶)öav-6+¶-IÊJÉÏœ¶a¶)ö+vã6aÎˆ	ÊÙ\ØÊ‹™YXØ][Û˜[Ù\İšXİ	öa¶)öav-6+¶-IÊJÉÏœ¶av+ö,v,öaÎˆ	ÊÙ\ØÊ‹œØÚÛÛÛ˜[Y_	öa¶)öav-6+¶-IÊJÉÏœ¶-6,vªv*ˆ	ÊÙ\ØÊ‹˜ÛÛ\[WÛ˜[Y_	öa¶)öav-6+¶-IÊJÉÏœ¶o¶a6)öªNˆ	ÊÙ\ØÊ‹œ]_	ÉÊJÉÏœ¶*¶+¶a6`v)ö*ˆ	ÊÙ\ØÊ
‹š[Û][Ûœß×JK›X\
O‹]JKš›Ú[Š	ö#	Ê_	ÉÊJÉÏœ¶av+vaˆ	ÊÙ\ØÊ‹›ØØ][Û—İ^	ÉÊJÉÏœ¶*¶b6-¶ã6+v)ö*ˆ	ÊÙ\ØÊ‹™\ØÜš\[ÛŸ	ÉÊJÉÏÜ‰ÊÊÜ˜ÏÉÏ[YÈÜ˜ÏH‰ÊÙ\ØÊÜ˜ÊJÉÈˆİ[OH™\Ü^N˜›ØÚÎİÚYŒL	NÛX^ZZYÚŒÛØš™XİYš]˜ÛÛZ[Ø›Ü™\‹\˜Y]\ÎŒLœØ˜XÚÙÜ›İ[™ˆÙŒ™Èˆ[H¶*¶-vb6ã6,H6+¶b6+ö,vb6ã6*6)ö,¶+öã6+ö-6+öaÈ‰Î‰Ï]ˆÛ\ÜÏHœÜİ‹[\ÙÈ¶*¶-vb6ã6,H6+¶b6+ö,vb6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‹Ù]‰ÊJÉÏÙ]‰ÎÙØİ[Y[˜›ÙK˜\[™Ú[
JNÛKœ]Y\TÙ[XİÜŠ	ÈÜÜİ‹Y]Z[XÛÜÙIÊK›Û˜ÛXÚÏJ
OO›Kœ™[[İ™J
NÛK›Û˜ÛXÚÏYOOÚYŠK\™Ù]OO[J[Kœ™[[İ™J
__JNÂ˜‹œ]Y\TÙ[XİÜ[
	ÖÙ]K]šY]×IÊK™›Ü‘XXÚ
O›Û˜ÛXÚÏJ
OOœÜİ”ÚİÒ[œÜXİ[ÛŠ™]\Ù]šY]ÊJNÂ˜‹œ]Y\TÙ[XİÜ[
	ÖÙ]KYY]IÊK™›Ü‘XXÚ
O›Û˜ÛXÚÏX\Ş[˜Ê
OOÔË™Y][™ÏX]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKÚ[œÜXİ[ÛœËÉÊŞ™]\Ù]™Y]
NÜ™[™\Š	ØÜ™X]IÊ_JNÂ˜‹œ]Y\TÙ[XİÜ[
	ÖÙ]KY[IÊK™›Ü‘XXÚ
O›Û˜ÛXÚÏJ
OOœÜİÛÛ™š\›J	ö+v,6`H6*6)ö,¶+öã6+ÉË	ö)öã6aˆ6*6)ö,¶+öã6+È6b6*¶+¶a6`v)ö*ˆ6b6)ö*6,ö*¶aÈ6*6aÈ6(¶aˆ6+v,6`H6avã8 #6-6b6+Ë‰Ë\Ş[˜Ê
OOØ]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKÚ[œÜXİ[ÛœËÉÊŞ™]\Ù]™[ÛY]Ù‰ÑSUIßJNÛØY

_JJNÂ˜‹œ]Y\TÙ[XİÜ[
	ÖÙ]KY[X×IÊK™›Ü‘XXÚ
O›Û˜ÛXÚÏJ
OOœÜİÛÛ™š\›J	ö.¶ã6,v`v.v)öa8 #6,ö)ö,¶ã6-6,vªv*‰Ë	ö-6,vªv*ˆ6)ö,ˆ6`vaö,v,ö*ˆ6`v.v)öa6+¶)ö,v+6avã8 #6-6b6+È6b6,öb6)ö*6`ˆ6`¶*6a6ã6+v`v.6+¶b6)öaö+È6-6+Ë‰Ë\Ş[˜Ê
OOØ]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKØÛÛ\[šY\ËÉÊŞ™]\Ù]™[ËÛY]Ù‰ÑSUIßJNÛØY

_JJNÂ˜‹œ]Y\TÙ[XİÜ[
	ÖÙ]KY[\×IÊK™›Ü‘XXÚ
O›Û˜ÛXÚÏJ
OOœÜİÛÛ™š\›J	ö.¶ã6,v`v.v)öa8 #6,ö)ö,¶ã6av+ö,v,öaÉË	öav+ö,v,öaÈ6)ö,ˆ6`vaö,v,ö*ˆ6`v.v)öa6+¶)ö,v+6avã8 #6-6b6+È6b6,öb6)ö*6`ˆ6`¶*6a6ã6+v`v.6+¶b6)öaö+È6-6+Ë‰Ë\Ş[˜Ê
OOØ]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKÜØÚÛÛËÉÊŞ™]\Ù]™[ËÛY]Ù‰ÑSUIßJNÛØY

_JJNÂ˜‹œ]Y\TÙ[XİÜ[
	ÖÙ]KYY]X×IÊK™›Ü‘XXÚ
O›Û˜ÛXÚÏX\Ş[˜Ê
OOØÛÛœİ›İÜÌJ]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKØÛÛ\[šY\ÏÜÙX\˜ÚIÊJKš][\ß×NØÛÛœİ\›İÜÌ‹™š[™
O“[X™\Š‹šY
OOOS[X™\Š™]\Ù]™Y]ÊJNÚYŠŠ\Üİ‘[]Q›Ü›J	ØÛÛ\[šY\ÉË‹ØY
_JNÂ˜‹œ]Y\TÙ[XİÜ[
	ÖÙ]KYY]\×IÊK™›Ü‘XXÚ
O›Û˜ÛXÚÏX\Ş[˜Ê
OOØÛÛœİ›İÜÌJ]ØZ]\J	ËØ\KÜØÚÛÛ\Ù\šXÙKÜØÚÛÛÏÜÙX\˜ÚIÊJKš][\ß×NØÛÛœİ\›İÜÌ‹™š[™
O“[X™\Š‹šY
OOOS[X™\Š™]\Ù]™Y]ÊJNÚYŠŠ\Üİ‘[]Q›Ü›J	ÜØÚÛÛÉË‹ØY
_JNÂŸNÚ[œ]›Ûš[œ]J
OOØÛX\•[Y[İ]
[œ]—İ
NÚ[œ]—İ\Ù][Y[İ]


OOÜYÙOLNÛØY

_KL
_NØ]ØZ]ØY

NßXØ]Ú
J^Ø‹š[›™\’SIÏ]ˆÛ\ÜÏHœÜİ‹[\ÙÈ‰ÊÙ\ØÊK›Y\ÜØYÙ_	ö+¶-ö)È6+ö,H6+ö,vã6)ö`v*ˆ6)ö-öa6)ö.v)ö*‰ÊJÉÏÙ]‰ß_BÚ[™İË›Ü[”ØÚÛÛÙ\šXÙHHÜ[ÂÚ[™İË˜ÛÜÙTØÚÛÛÙ\šXÙHHÛÜÙNÂ‹Êˆ6ava¶b6ã6,ö,vb6ã6,È6av+ö)ö,v,È6*¶b6,ö-È6o¶a¶a™XXİ6b6+ö,H6,ö)ö+¶*¶)ö,H6)ö-va6ã6,ö)öã6+ö*6)ö,H6,ö)ö+¶*¶aÈ6avã8 #6-6b6+Ë‚ˆ][˜Ú\ˆ6*6)öã6+È6+ö,H6+¶b6+È[™H6)ö-va6ã6*¶.v,vã6`H6-6b6+ö&È6+ö,H6.¶ã6,H6)öã6aˆ6-vb6,v*ˆ’QUÔÈ6aöa¶«ö)öaH6,ö)ö+¶*ˆ6o¶a¶aˆ6*6aÈØÚÛÛÙ\šXÙS][˜Ú\ˆ6)ö,v+6)ö.H6avã8 #6+öaö+È6b6a6ã6`v)öã6aØÚÛÛ\Ù\šXÙKXYZ[‹šœÈ6aöa¶b6,ˆ6)ö+6,v)È6a¶-6+öaÈ6)ö,ö*‹ˆ
‹ÂŸJJ
NÂ‚™[˜İ[ÛˆØÚÛÛÙ\šXÙS][˜Ú\Š
^ÂˆÛÛœİÜİ™Y]\ÙT™YŠ[
NÂˆÛÛœİÙ\œ›Ü‹Ù]\œ›Ü—O]\ÙTİ]JˆŠNÂˆ\ÙQY™™Xİ


OOÂˆ][]™O]YNÂˆÛÛœİÜİZÜİ™Y‹˜İ\œ™[ÂˆYŠZÜİ
\™]\›Âˆ›ÛZ\ÙKœ™\ÛÛ™J
Bˆ[Š

OOÚ[™İË›Ü[”ØÚÛÛÙ\šXÙJÜİ
JBˆ˜Ø]Ú
OOÚYŠ[]™J\Ù]\œ›ÜŠI‰™K›Y\ÜØYÙOÙK›Y\ÜØYÙNˆ¶+¶-ö)È6+ö,H6*6)ö,v«ö,6)ö,vã6,ö,vb6ã6,È6av+ö)ö,v,ÈŠNßJNÂˆ™]\›Š
OOØ[]™OY˜[ÙNİ^İÚ[™İË˜ÛÜÙTØÚÛÛÙ\šXÙI‰Ú[™İË˜ÛÜÙTØÚÛÛÙ\šXÙJ
_XØ]Ú
Ê^ß_NÂˆK×JNÂˆ™]\›ˆ]ˆ™Y^ÚÜİ™YŸHÛ\ÜÓ˜[YOHœÜİ‹\YÙKZÜİYZ[‹]ÛÜšÜÜXÙK\YÙHˆİ[O^ŞÛZ[’ZYÚˆ˜Ø[ÊLšHL
HŸ_O‚ˆÙ\œ›ÜÏ]ˆÛ\ÜÓ˜[YOHœÜİ‹[\ÙÈÙ\œ›ÜŸOÙ]›[BˆÙ]ÂŸB‚‚‚™[˜İ[ÛˆØÚÛÛÛÛ\Z[Ó][˜Ú\Š
^ÂˆÛÛœİĞÛÛ\Û™[Ù]ÛÛ\Û™[O]\ÙTİ]J[
KÙ\œ›Ü‹Ù]\œ›Ü—O]\ÙTİ]JˆŠNÂˆ\ÙQY™™Xİ


OOÂˆ][]™O]YNÂˆYŠYØİ[Y[œ]Y\TÙ[XİÜŠ	Û[šÖÙ]K\ØÚÛÛXÛÛ\Z[×IÊJ^ØÛÛœİÜÜÏYØİ[Y[˜Ü™X]Q[[Y[
›[šÈŠNØÜÜËœ™[Hœİ[\ÚY]ØÜÜËš™YH‹Ø\ÜÙ]ËÜØÚÛÛXÛÛ\Z[ËXYZ[‹˜ÜÜÏİLŒŒLL‹œØÚÛÛY]\ÈØÜÜË™]\Ù]œØÚÛÛÛÛ\Z[ÏHŒHÙØİ[Y[šXY˜\[™Ú[
ÜÜÊNßBˆÛÛœİ™XYOJ
OOÚYŠ[]™I‰\[ÙˆÚ[™İË’Ú]X\”ØÚÛÛÛÛ\Z[ÏOOH™[˜İ[ÛˆŠ\Ù]ÛÛ\Û™[


OOÚ[™İË’Ú]X\”ØÚÛÛÛÛ\Z[ÊNÙ[ÙHYŠ[]™J\Ù]\œ›ÜŠ¶,v)ö*6-È6-6ªv)öã6)ö*ˆ6*6)ö,v«ö,6)ö,vã6a¶-6+ÈŠNßNÂˆYŠÚ[™İË’Ú]X\”ØÚÛÛÛÛ\Z[Ê^Ü™XYJ
NÜ™]\›Š
OOØ[]™OY˜[ÙNßNßBˆÛÛœİØÜš\YØİ[Y[˜Ü™X]Q[[Y[
œØÜš\ŠNÜØÜš\œÜ˜ÏH‹Ø\ÜÙ]ËÜØÚÛÛXÛÛ\Z[ËXYZ[‹šœÏİLŒŒLL‹œØÚÛÛY]\ÈÜØÜš\›Û›ØY\™XYNÜØÜš\›Û™\œ›ÜJ
OOÚYŠ[]™J\Ù]\œ›ÜŠ¶+¶-ö)È6+ö,H6+ö,vã6)ö`v*ˆ6av)ö¦6b6a6-6ªv)öã6)ö*ˆŠNßNÙØİ[Y[šXY˜\[™Ú[
ØÜš\
NÂˆ™]\›Š
OOØ[]™OY˜[ÙNÜØÜš\›Û›ØY[[ÜØÜš\›Û™\œ›Ü[[ßNÂˆK×JNÂˆ™]\›ˆÛÛ\Û™[ÏÛÛ\Û™[Ù]^ÑÑUHÙ[™^ÔÑS‘H]TXÚÙ\^Ò‘]_KÏ]ˆÛ\ÜÓ˜[YOH˜Ø\™\ˆ›ÛOHœİ]\ÈÙ\œ›ÜŸ¶+ö,H6+v)öa6*6)ö,v«ö,6)ö,vã6-6ªv)öã6)ö*ˆ6,ö,vb6ã6,È6av+ö)ö,v,Ë‹‹ˆŸOÙ]ÂŸB‚™[˜İ[ÛˆÛÛ\Z[Ó][˜Ú\Š
^ÂˆÛÛœİÜİ™Y]\ÙT™YŠ[
NÂˆÛÛœİÙ\œ›Ü‹Ù]\œ›Ü—O]\ÙTİ]JˆŠNÂˆ\ÙQY™™Xİ


OOÂˆ][]™O]YNÂˆÛÛœİÜİZÜİ™Y‹˜İ\œ™[ÂˆYŠZÜİ
\™]\›ÂˆÛÛœİØY[Ù[OJ
OO›™]È›ÛZ\ÙJ
™\ÛÛ™K™Z™Xİ
OOÂˆYŠ\[ÙˆÚ[™İË›Ü[ÛÛ\Z[ÏOOH™[˜İ[ÛˆŠ\™]\›ˆ™\ÛÛ™J
NÂˆÛÛœİÜ˜ÏH‹Ø\ÜÙ]ËØÛÛ\Z[Ë\[™[šœÏİLŒŒLL‹˜ÛÛ\Z[XM\™XÙZ]™\ŒÈÂˆÛÛœİ^\İ[™ÏVË‹‹™Øİ[Y[œØÜš\×K™š[™
ÏO”İš[™ÊËœÜ˜ßˆŠKš[˜ÛY\Ê‹Ø\ÜÙ]ËØÛÛ\Z[Ë\[™[šœÈŠJNÂˆYŠ^\İ[™Ê^ÂˆÛÛœİİ\YQ]K››İÊ
NÂˆÛÛœİØZ]J
OOÂˆYŠ\[ÙˆÚ[™İË›Ü[ÛÛ\Z[ÏOOH™[˜İ[ÛˆŠ\™]\›ˆ™\ÛÛ™J
NÂˆYŠ]K››İÊ
K\İ\Y
\™]\›ˆ™Z™Xİ
™]È\œ›ÜŠ¶av)ö¦6b6a6-6ªv)öã6)ö*ˆ6*6)ö,v«ö,6)ö,vã6a¶-6+ËˆŠJNÂˆÙ][Y[İ]
ØZ]L
NÂˆNÂˆØZ]

NÈ™]\›ÂˆBˆÛÛœİÏYØİ[Y[˜Ü™X]Q[[Y[
œØÜš\ŠNÂˆËœÜ˜Ï\Ü˜ÎÈË˜\Ş[˜Ï]YNÂˆË›Û›ØYJ
OOÂˆYŠ\[ÙˆÚ[™İË›Ü[ÛÛ\Z[ÏOOH™[˜İ[ÛˆŠ\™\ÛÛ™J
NÂˆ[ÙH™Z™Xİ
™]È\œ›ÜŠ¶av)ö¦6b6a6-6ªv)öã6)ö*ˆ6*6)ö,v«ö,6)ö,vã6-6+È6)öav)È6,v)ö*6-È6(¶aˆ6(¶av)ö+öaÈ6a¶-6+ËˆŠJNÂˆNÂˆË›Û™\œ›ÜJ
OOœ™Z™Xİ
™]È\œ›ÜŠ¶`v)öã6a6av)ö¦6b6a6-6ªv)öã6)ö*ˆ6)ö,ˆ6,ö,vb6,H6+ö,vã6)ö`v*ˆ6a¶-6+ËˆŠJNÂˆØİ[Y[šXY˜\[™Ú[
ÊNÂˆJNÂˆØY[Ù[J
Bˆ[Š

OOÚ[™İË›Ü[ÛÛ\Z[ÊÜİ
JBˆ˜Ø]Ú
OOÚYŠ[]™J\Ù]\œ›ÜŠI‰™K›Y\ÜØYÙOÙK›Y\ÜØYÙNˆ¶+¶-ö)È6+ö,H6*6)ö,v«ö,6)ö,vã6-6ªv)öã6)ö*ˆ6*¶)öªv,öã6,v)öa¶)öaˆŠNßJNÂˆ™]\›Š
OOØ[]™OY˜[ÙNİ^İÚ[™İË˜ÛÜÙPÛÛ\Z[É‰Ú[™İË˜ÛÜÙPÛÛ\Z[Ê
_XØ]Ú
Ê^ß_NÂˆK×JNÂˆ™]\›ˆ]ˆ™Y^ÚÜİ™YŸHÛ\ÜÓ˜[YOHšÚË\YÙKZÜİYZ[‹]ÛÜšÜÜXÙK\YÙHˆİ[O^ŞÛZ[’ZYÚˆ˜Ø[ÊLšHL
HŸ_O‚ˆÙ\œ›ÜÏ]ˆÛ\ÜÓ˜[YOHœÜİ‹[\ÙÈÙ\œ›ÜŸOÙ]›[BˆÙ]ÂŸB‚‚™[˜İ[Ûˆ\œÛÛ›™[X]™T™\Ü

^ÂˆÛÛœİÙ]KÙ]]WO]\ÙTİ]JÜ›İÜÎ–×K\š[ÙÎ–×K™\]Y\İÎ–×_JNÂˆÛÛœİÜ\š[ÙÙ]\š[ÙO]\ÙTİ]JˆŠNÈÛÛœİİX‹Ù]X—O]\ÙTİ]J˜[ŠNÂˆÛÛœİÜÙ[XİYYÙ]Ù[XİYYO]\ÙTİ]J
NÈÛÛœİÜ]Y\KÙ]]Y\WO]\ÙTİ]JˆŠNÂˆÛÛœİØ\ŞKÙ]\ŞWO]\ÙTİ]J˜[ÙJNÈÛÛœİÙ\œ›Ü‹Ù]\œ›Ü—O]\ÙTİ]JˆŠNÂˆÛÛœİÙ^Ü\ŞKÙ]^Ü\ŞWO]\ÙTİ]J˜[ÙJNÈÛÛœİÙ^Ü\œ›Ü‹Ù]^Ü\œ›Ü—O]\ÙTİ]JˆŠNÂˆÛÛœİØYX\Ş[˜Ê™^\š[Ù
OOÂˆÙ]\ŞJYJNÜÙ]\œ›ÜŠˆŠNÜÙ]^Ü\œ›ÜŠˆŠNÂˆ^ØÛÛœİ\Ï[™^\š[ÙÈÈŠÛ™^\š[ÙˆˆØÛÛœİX]ØZ]ÑU
‹ØYZ[‹Ü\œÛÛ›™[[X]™K\™\ÜŠÜ\ËİŒJNÂˆÙ]]J
NØÛÛœİÚÜÙ[[™^\š[Ù
YX\‰‰™›[ÛØYX\IÙYX\ŸI›[ÛIÙ›[ÛXˆˆŠNÜÙ]\š[Ù
ÚÜÙ[ŠNÂˆYŠÙ[XİYY	‰ˆJœ›İÜß×JKœÛÛYJOŠŞœÛ˜\ÚİÚYOOJÜÙ[XİYY
J\Ù]Ù[XİYY

NÂˆXØ]Ú
J^ÜÙ]\œ›ÜŠK›Y\ÜØYÙ_¶+ö,vã6)ö`v*ˆ6«ö,¶)ö,v-6av,v+¶-vã6a¶)öavb6`v`ˆ6*6b6+ÈŠ_Yš[˜[^ÜÙ]\ŞJ˜[ÙJ_BˆNÂˆ\ÙQY™™Xİ


OOÛØY
ˆŠ_K×JNÂˆÛÛœİÙ[Xİ\š[ÙJŠOOÜÙ]Ù[XİYY

NÜÙ]XŠ˜[ŠNÜÙ]\š[Ù
ŠNÛØY
Š_NÂˆÛÛœİÙ[Xİ\œÛÛX\Ş[˜Ê›İÊOOÜÙ]Ù[XİYY

Ü›İËœÛ˜\ÚİÚY
NÜÙ]XŠ™]Z[ŠNÜÙ]\ŞJYJNÜÙ]\œ›ÜŠˆŠNÂˆ^ØÛÛœİOXŞYX\IÙ[˜ÛÙUT’PÛÛ\Û™[
›İËœ\š[ÙŞYX\Š_I›[ÛIÙ[˜ÛÙUT’PÛÛ\Û™[
›İËœ\š[ÙÛ[Û
_IœÛ˜\ÚİÚYIÙ[˜ÛÙUT’PÛÛ\Û™[
›İËœÛ˜\ÚİÚY
_XÜÙ]]J]ØZ]ÑU
‹ØYZ[‹Ü\œÛÛ›™[[X]™K\™\ÜŠÜKİŒJJ_BˆØ]Ú
J^ÜÙ]\œ›ÜŠK›Y\ÜØYÙ_¶+ö,vã6)ö`v*ˆ6+6,¶)¶ã6)ö*ˆ6a¶)öavb6`v`ˆ6*6b6+ÈŠ_Yš[˜[^ÜÙ]\ŞJ˜[ÙJ_BˆNÂˆÛÛœİ›İÜÏY]Kœ›İÜß×NØÛÛœİÙ[XİYY]KœÙ[XİY›İÜË™š[™
OŠŞœÛ˜\ÚİÚYOO\Ù[XİYY
_[ÂˆÛÛœİš[\™Y\›İÜË™š[\ŠO˜	Ü‹›˜[Y_‹œ\œÛÛ›™[Û˜[Y_H	Ü‹œ\œÛÛ›™[ØÛÙ_H	Ü‹œ›ÛWİ]_ˆŸXÓØØ[SİÙ\Ø\ÙJ
Kš[˜ÛY\Ê]Y\Kš[J
KÓØØ[SİÙ\Ø\ÙJ
JJNÂˆÛÛœİZ[œÏ]OØÛÛœİS[X™\ŠŸ
KÚYÛ[È¸¢$ˆˆˆ‹OSX]˜XœÊŠNÜ™]\›ˆÚYÛŠÔİš[™ÊX]™›ÛÜŠKÍŒ
JKœYİ\
‹ŒŠJÈˆŠÔİš[™ÊIMŒ
KœYİ\
‹ŒŠ_NÂˆÛÛœİÜ[Û˜[Z[œÏ]OO[[È¸ %›Z[œÊŠNÂˆÛÛœİÛİ[]O™˜J[X™\ŠŸ
JNÂˆÛÛœİ™\]Y\İİ]\Ï\İ]\ÏOŠÜ[™[™Îˆ¶+ö,H6)öa¶*¶.6)ö,H6*6,v,v,öã‹\›İ™Yˆ¶*¶(öã6ã6+ö-6+öaÈ‹™Z™XİYˆ¶,v+ö-6+öaÈ‹Ø[˜Ù[Yˆ¶a6.¶b6-6+öaÈ‹Ø[˜Ù[Yˆ¶a6.¶b6-6+öaÈ‹˜Yˆ¶o¶ã6-8 #6a¶b6ã6,ÈŸVÔİš[™Êİ]\ßˆŠKÓİÙ\Ø\ÙJ
W_¶b6-¶.vã6*ˆ6a¶)öav-6+¶-HŠNÂˆÛÛœİİ\œ™[İ]\Ï\OŠÜ™XYNˆ¶av+v)ö,ö*6aÈ6*¶)È6)öav,vb6,ˆ‹Z\ÜÚ[™×Ù[\Ş[Y[Üİ\ˆ¶*¶)ö,vã6+ˆ6-6,vb6.H6*ö*6*ˆ6a¶-6+öaö&È6)ö.v*¶*6)ö,H6+6+öã6+È6av+v)ö,ö*6aÈ6a¶-6+È‹Z\ÜÚ[™×İÛÜš×ÜÛXŞNˆ¶,öã6)ö,ö*ˆ6ªv)ö,vã6`v.v)öa6avb6+6b6+È6a¶ã6,ö*ˆ‹[›[šÙYˆ¶)ö*¶-v)öa6*6aÈ6+v,ö)ö*6ªv)ö,v*6,vã6a¶+ö)ö,v+È‹›×Øİ\œ™[ÜÛ˜\ÚİˆœÛ˜\Úİ6+6)ö,vã6avb6+6b6+È6a¶ã6,ö*ˆ‹Z\ÜÚ[™×ØØ\œWÜÛ˜\Úİˆ¶av)öa¶+öaöe6o¶)öã6)öaˆ6,ö)öa6`¶*6a6*6,v)öã6*6,v,v,öã6)öa¶*¶`¶)öa6*ö*6*ˆ6a¶-6+öaö&È6)öa¶*¶`¶)öa6-v`v,H6a6+v)ö.6-6+È‹[XšYİ[İ\×Øİ\œ™[ÜÛ˜\Úİˆ¶¡¶a¶+ÈÛ˜\Úİ6+6)ö,vã6&È6av+v)ö,ö*6aÈ6av*¶b6`¶`H6-6+È‹[˜[YÙ[\Ş[Y[ÛÜ—ÜÛ˜\ÚİÙ]Nˆ¶*¶)ö,vã6+ˆ6)ö,ö*¶+¶+ö)öaH6ã6)È6av*6a¶)È6a¶)öav.v*¶*6,H6)ö,ö*ˆ‹›İÜİ\Yˆ¶-6,vb6.H6aöavªv)ö,vã6+ö,H6(¶ã6a¶+öaÈ6)ö,ö*ˆ‹İ\œ™[Ø˜[[˜ÙWİ[˜]˜Z[X›Nˆ¶av+v)ö,ö*6aÈ6+6)ö,vã6+ö,H6+ö,ö*¶,v,È6a¶ã6,ö*ˆŸVÜ‹˜İ\œ™[Ø[›X[Üİ]\×_¸ %ŠNÂˆÛÛœİÙ\šXÙSX™[\Oœ‹˜İ\œ™[Ø[›X[ÜÙ\šXÙWÛ[ÛÏO[[È¸ %˜	Ù˜JX]™›ÛÜŠ[X™\Š‹˜İ\œ™[Ø[›X[ÜÙ\šXÙWÛ[ÛÊKÌLŠJ_H6,ö)öa6b	Ù˜J[X™\Š‹˜İ\œ™[Ø[›X[ÜÙ\šXÙWÛ[ÛÊILLŠ_H6av)öaØÂˆÛÛœİÚİĞ[J
OOÜÙ]XŠ˜[ŠNÚYŠXOOH™]Z[Š^ÜÙ]Ù[XİYY

NÛØY
\š[Ù
__NÂˆÛÛœİ^Ü™\ÜX\Ş[˜ÊÚ[™
OOÂˆYŠ^Ü\ŞJ\™]\›ÂˆYŠÚ[™OOH™]Z[‰‰ˆ\Ù[XİY
\™]\›ÂˆÛÛœİ\˜[\Ï[™]ÈT“ÙX\˜Ú\˜[\Ê\š[ÙˆŠNÂˆYŠ\\˜[\Ëš\ÊYX\ˆŠI‰™]KYX\Š^Ü\˜[\ËœÙ]
YX\ˆ‹]KYX\ŠNÜ\˜[\ËœÙ]
›[Û‹]K›[Û
_Bˆ\˜[\ËœÙ]
™^Ü‹Ú[™
NÂˆYŠÚ[™OOH˜[‰‰œ]Y\Kš[J
J\\˜[\ËœÙ]
œH‹]Y\Kš[J
JNÂˆYŠÚ[™OOH™]Z[Š\\˜[\ËœÙ]
œÛ˜\ÚİÚY‹Ù[XİYœÛ˜\ÚİÚY
NÂˆÛÛœİ˜\ÙOX6«ö,¶)ö,v-öav,v+¶-vãÉÙ]KYX\ŸˆŸWÉÙ]K›[ÛˆŸXÂˆÛÛœİš[[˜[YOZÚ[™OOH™]Z[Ø	Ø˜\Ù_WÉÔİš[™ÊÙ[XİYœ\œÛÛ›™[ØÛÙ_Ù[XİYœÛ˜\ÚİÚY
Kœ™\XÙJÖ×ÎŠÈŸKÙË‹HŠ_KŞ˜	Ø˜\Ù_Wö*¶)×ÉÔİš[™Ê›İÜÖÌOË˜İ\œ™[Ø[›X[Ø\×ÛÙŸ¶)öav,vb6,ˆŠKœ™\XÙJÖ×ÎŠÈŸKÙË‹HŠ_KŞÂˆÙ]^Ü\ŞJYJNÜÙ]^Ü\œ›ÜŠˆŠNÂˆ^Ø]ØZ]İÛ›ØY›İXİYš[JØYZ[‹Ü\œÛÛ›™[[X]™K\™\ÜÉÜ\˜[\ËÔİš[™Ê
_Xš[[˜[YJ_BˆØ]Ú
J^ÜÙ]^Ü\œ›ÜŠK›Y\ÜØYÙ_¶,ö)ö+¶*ˆ6+¶,vb6+6ã^Ù[6a¶)öavb6`v`ˆ6*6b6+ÈŠ_Bˆš[˜[^ÜÙ]^Ü\ŞJ˜[ÙJ_BˆNÂˆÛÛœİ^ÜY[™Îˆ\‹›Ü™\›İÛNˆŒœÛÛY˜\ŠK[[™JH‹Ú]TÜXÙNˆ››İÜ˜\‹›ÛÚ^™NŒL‹^[YÛˆœšYÚŸNÂˆÛÛœİ^ÜY[™Îˆ‹›Ü™\›İÛNˆŒ\ÛÛY˜\ŠK[[™JH‹›ÛÚ^™NŒL‹Ú]TÜXÙNˆ››İÜ˜\ŸNÂˆÛÛœİXY\œÏVÈ¶a¶)öaH6b6a¶)öaH6+¶)öa¶b6)ö+ö«öã‹¶ªv+È6o¶,v,öa¶a6ã‹¶,öav*ˆ‹¶av+6)ö,ˆ6av)öaö)öa¶aöe6av*6a¶)È‹¶av-v,v`H6av)öaö)öa¶aöe6av*6a¶)È‹¶*¶.v+ö)ö+È6av)öaö)öa¶aöe6av*6a¶)È‹¶av)öa¶+öaÈ6av)öaö)öa¶aöe6av*6a¶)È‹¶av+6)ö,ˆ6,ö)öa6)öa¶aöe6av*6a¶)È‹¶av-v,v`H6,ö)öa6)öa¶aöe6av*6a¶)È‹¶*¶.v+ö)ö+È6,ö)öa6)öa¶aöe6av*6a¶)È‹¶av)öa¶+öaÈ6,ö)öa6)öa¶aöe6av*6a¶)È‹¶av+6)ö,ˆ6*¶)È6)öav,vb6,ˆ‹¶av-v,v`H6,ö)öa6+6)ö,vã6*¶)È6)öav,vb6,ˆ‹¶av)öa¶+öaÈ6*¶)È6)öav,vb6,ˆ‹¶`¶)ö*6a6)ö,ö*¶`v)ö+öaÈ‹¶b6-¶.vã6*ˆ6av+v)ö,ö*6aÈ—NÂˆÛÛœİ˜[YT›İÏ\O–Ü‹›˜[Y_‹œ\œÛÛ›™[Û˜[YK‹œ\œÛÛ›™[ØÛÙK‹œ›ÛWİ]_¸ %‹Z[œÊ‹›[ÛWØ[İÙYÛZ[ŠKZ[œÊ‹›[ÛWİ\ÙYÛZ[ŠKÛİ[
‹›[ÛWİ\ÙYØÛİ[
KZ[œÊ‹›[ÛWØ˜[[˜ÙWÛZ[ŠKZ[œÊ‹YX\›WØ[İÙYÛZ[ŠKZ[œÊ‹YX\›Wİ\ÙYÛZ[ŠKÛİ[
‹YX\›Wİ\ÙYØÛİ[
KZ[œÊ‹YX\›WØ˜[[˜ÙWÛZ[ŠKÜ[Û˜[Z[œÊ‹˜İ\œ™[Ø[›X[Ø[İÙYÛZ[ŠKÜ[Û˜[Z[œÊ‹˜İ\œ™[Ø[›X[İ\ÙYÛZ[ŠKÜ[Û˜[Z[œÊ‹˜İ\œ™[Ø[›X[Ü™[XZ[š[™×ÛZ[ŠKÜ[Û˜[Z[œÊ‹˜İ\œ™[Ø[›X[Ø]˜Z[X›WÛZ[ŠKİ\œ™[İ]\ÊŠWNÂˆÛÛœİ™]OJ
OOØÛÛœİ›İÏ\›İÜË™š[™
][OOŠÚ][KœÛ˜\ÚİÚYOO\Ù[XİYY
NÚYŠÙ[XİYY	‰œ›İÊ\Ù[Xİ\œÛÛŠ›İÊNÙ[ÙHØY
\š[Ù
_NÂˆ™]\›ˆ]ˆÛ\ÜÓ˜[YOHœ[™[YZ[‹]ÛÜšÜÜXÙK\YÙH\œÛÛ›™[[X]™K\YÙHˆ\Hœˆ\šXKX\ŞO^Ø\Ş_O‚ˆ]ˆÛ\ÜÓ˜[YOHÛÜšÜÜXÙK\ÙXİ[Û‹ZXY[™È]Ü[¶ava¶)ö*6.H6)öa¶,ö)öa¶ãÜÜ[Ï¶«ö,¶)ö,v-6av,v+¶-vã6o¶,v,öa¶aÚÏØ\ŞOÈ¶+ö,H6+v)öa6+ö,vã6)ö`v*ˆ6)ö-öa6)ö.v)ö*ˆ6+öb6,vaø )ˆ¶av*6a¶)öã6*¶)ö,vã6+¶ãˆÙ]K›İYÚÚ™]_¸ %ŸH0­È6av)öa¶+öaöe6+6)ö,vã6*¶)ÈÜ›İÜÖÌOË˜İ\œ™[Ø[›X[Ø\×ÛÙŸ¸ %ŸH0­È6av+ö*¸ #6aö)È6*6aø #6-vb6,v*ˆ6,ö)ö.v*¶+ö`¶ã6`¶aÏÏŸOÜÙ]]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\›^Ü˜\ˆÜ˜\Ÿ_OÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆ\šXK[X™[H¶)öa¶*¶+¶)ö*6+öb6,vaÈ6«ö,¶)ö,v-6av,v+¶-vãˆ˜[YO^Ü\š[ÙH\ØX›Y^Ø\Ş_HÛÚ[™ÙO^ÙOOœÙ[Xİ\š[Ù
K\™Ù]˜[YJ_Hİ[O^ŞÛZ[•ÚYŒNL_OÙ]Kœ\š[ÙË›X\
OØÛÛœİXYX\IÜYX\ŸI›[ÛIÜ›[ÛXÜ™]\›ˆÜ[ÛˆÙ^O^İŸH˜[YO^İŸOÙ˜JYX\Š_KŞÙ˜Jİš[™Ê›[Û
KœYİ\
‹ŒŠJ_H0­È6*¶)ÈÜ›İYÚÚ™]_OÛÜ[ÛŸJ_OÜÙ[Xİ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆ\ØX›Y^Ø\Ş_HÛÛXÚÏ^Ê
OO›ØY
\š[Ù
_O¶*6)ö,¶+¶b6)öa¶ãØ]ÛÙ]Ù]‚ˆÈX\ŞI‰ˆY\œ›Ü‰‰]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\X\™Ú[•ÜŒM›^Ü˜\ˆÜ˜\Ÿ_H›ÛOH™Ü›İ\ˆ\šXK[X™[H¶a¶av)öã6-6b6+¶,vb6+6ã6«ö,¶)ö,v-6av,v+¶-vã]ÛˆÛ\ÜÓ˜[YO^Øˆ	İXOOH˜[ÈœˆˆŸXH\šXK\™\ÜÙY^İXOOH˜[ŸHÛÛXÚÏ^ÜÚİĞ[O¶«ö,¶)ö,v-6ªva6ã6aöavaöe6a¶ã6,vb6aö)È
ØÛİ[
›İÜË›[™İ
_JOØ]Û]ÛˆÛ\ÜÓ˜[YO^Øˆ	İXOOH™]Z[ÈœˆˆŸXH\šXK\™\ÜÙY^İXOOH™]Z[ŸHÛÛXÚÏ^Ê
OOœÙ]XŠ™]Z[Š_H\ØX›Y^È\Ù[XİYO¶+6,¶)¶ã6)ö*ˆ6av,v+¶-vã6ã6ªH6o¶,v,öa¶aØ]ÛİXOOH˜[Ï[œ]Û\ÜÓ˜[YOHš[œ]ˆ\šXK[X™[H¶+6,ö*¶+6b6ã6a¶)öaH6ã6)È6ªv+È6o¶,v,öa¶a6ãˆXÙZÛ\H¶+6,ö*¶+6b6ã6a¶)öaH6ã6)È6ªv+È6o¶,v,öa¶a6ãˆ˜[YO^Ü]Y\_HÛÚ[™ÙO^ÙOOœÙ]]Y\JK\™Ù]˜[YJ_Hİ[O^ŞÛX^ÚYŒŒ_KÏ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^Ê
OO™^Ü™\Ü
˜[Š_H\ØX›Y^ÈYš[\™Y›[™İ^Ü\Ş_OÙ^Ü\ŞOÈ¶+ö,H6+v)öa6(¶av)ö+öaø #6,ö)ö,¶ã^Ù[8 )ˆˆ¶+ö)öa¶a6b6+È^Ù[6ªva6ãŸOØ]ÛÏ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^Ê
OO™^Ü™\Ü
™]Z[Š_H\ØX›Y^È\Ù[XİY^Ü\Ş_OÙ^Ü\ŞOÈ¶+ö,H6+v)öa6(¶av)ö+öaø #6,ö)ö,¶ã^Ù[8 )ˆˆ¶+ö)öa¶a6b6+È^Ù[6+6,¶)¶ã6)ö*ˆŸOØ]ÛŸOÙ]ŸBˆÙ\œ›Ü‰‰]ˆÛ\ÜÓ˜[YOHÛÜšÜÜXÙKZ[›[™KY\œ›Üˆˆ›ÛOH˜[\ˆİ[O^ŞÙ\Ü^Nˆ™›^‹[YÛ’][\Îˆ˜Ù[\ˆ‹\İYPÛÛ[ˆœÜXÙKX™]ÙY[ˆ‹Ø\ŒL‹›^Ü˜\ˆÜ˜\Ÿ_OÜ[Ù\œ›ÜŸOÜÜ[]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ü™]_O¶*¶a6)ö-6+öb6*6)ö,vaÏØ]ÛÙ]ŸBˆÙ^Ü\œ›Ü‰‰Û\ÜÓ˜[YOHÛÜšÜÜXÙKZ[›[™KY\œ›Üˆˆ›ÛOH˜[\Ù^Ü\œ›ÜŸOÜŸBˆØ\ŞI‰]ˆÛ\ÜÓ˜[YOHÛÜšÜÜXÙKY[\K\İ]Hˆ›ÛOHœİ]\Èˆ\šXK[]™OHœÛ]H¶+ö,H6+v)öa6+ö,vã6)ö`v*ˆ6«ö,¶)ö,v-6av,v+¶-vã6b6av+v)ö,ö*6aöe6av)öa¶+öaø )Ù]ŸBˆÈX\ŞI‰ˆY\œ›Ü‰‰XOOH˜[‰‰]ˆÛ\ÜÓ˜[YOHX›K]Ü˜\ÛÜšÜÜXÙK]ÚYK]X›H\œÛÛ›™[[X]™K]X›Hˆ›ÛOHœ™YÚ[Ûˆˆ\šXK[X™[H¶«ö,¶)ö,v-6ªva6ã6av,v+¶-vã6&È6`¶)ö*6a6o¶ã6av)öã6-6)ö`v`¶ãˆX’[™^^ÌOX›Hİ[O^ŞØ›Ü™\ÛÛ\ÙNˆ˜ÛÛ\ÙH‹ÚYˆŒL	H‹Z[•ÚYŒLLŒ_OXYİ[O^ŞÜÜÚ][ÛˆœİXÚŞH‹ÜŒ˜XÚÙÜ›İ[™ˆ˜\ŠK\\\ŠH‹’[™^Œ__OÚXY\œË›X\
OÙ^O^ÚHİ[O^İOÚOİŠ_OİİXY›ÙOÙš[\™Y›X\
OˆÙ^O^Ü‹œÛ˜\ÚİÚYHİ[O^ŞØ˜XÚÙÜ›İ[™ŠÜ‹œÛ˜\ÚİÚYOO\Ù[XİYYÈ˜\ŠKXœ˜[™\ÛÙ
HˆˆŸ_Oİ˜[YT›İÊŠK›X\

‹JOOÙ^O^Ú_Hİ[O^İOÚOOOLÏ]Ûˆ\OH˜]ÛˆˆÛ\ÜÓ˜[YOHœ\œÛÛ›™[[X]™KY]Z[[[šÈˆÛÛXÚÏ^Ê
OOœÙ[Xİ\œÛÛŠŠ_H\šXK[X™[^È¶av-6)öaö+öaÈ6+6,¶)¶ã6)ö*ˆ6av,v+¶-vãŠİŸOİŸOØ]ÛŸOİŠ_OİŠ_Oİ›ÙOİX›OÈ\›İÜË›[™İ	‰Û\ÜÓ˜[YOHÛÜšÜÜXÙKY[\K\İ]H¶*6,v)öã6)öã6aˆ6+öb6,vaÈ6+ö)ö+öaø #6)öã6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‹ÜŸ^Ü›İÜË›[™İŒ	‰ˆYš[\™Y›[™İ	‰Û\ÜÓ˜[YOHÛÜšÜÜXÙKY[\K\İ]H¶avb6,v+öã6*6)È6)öã6aˆ6+6,ö*¶+6b6ã6)ö`v*ˆ6a¶-6+Ëˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ê
OOœÙ]]Y\JˆŠ_O¶o¶)öªx #6ªv,v+öaˆ6+6,ö*¶+6bØ]ÛÜŸOÙ]ŸBˆÈX\ŞI‰ˆY\œ›Ü‰‰XOOH™]Z[‰‰ˆ\Ù[XİY	‰Û\ÜÓ˜[YOH›]]Yˆİ[O^ŞÛX\™Ú[•ÜŒM_O¶*6,v)öã6av-6)öaö+öaöe6+6,¶)¶ã6)ö*¶#6ã6ªH6a¶`v,H6,v)È6)ö,ˆ6«ö,¶)ö,v-6ªva6ã6)öa¶*¶+¶)ö*6ªva¶ã6+ËÜŸBˆÈX\ŞI‰ˆY\œ›Ü‰‰XOOH™]Z[‰‰œÙ[XİY	‰]ˆİ[O^ŞÛX\™Ú[•ÜŒM_O‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÚ\İYPÛÛ[ˆœÜXÙKX™]ÙY[ˆ‹›^Ü˜\ˆÜ˜\‹Ø\ŒL_O]ÜÙ[XİY›˜[Y_Ù[XİYœ\œÛÛ›™[Û˜[Y_OØÜ[ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÛX\™Ú[”šYÚŒL_O¶ªv+ÈÜÙ[XİYœ\œÛÛ›™[ØÛÙ_H0­ÈÜÙ[XİYœ›ÛWİ]_¶,öav*ˆ6a¶)öav-6+¶-HŸOÜÜ[Ù]ÈY]Kœ™\]Y\İ×Ø]˜Z[X›I‰Ü[ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒLŸ_O¶)öã6aˆ6,v+öã6`H6aöa¶b6,ˆ6*6aÈ6+v,ö)ö*6ªv)ö,v*6,vã6ã6ªv*¶)È6av*¶-va6a¶ã6,ö*¶&È6,öb6)ö*6`ˆ6+ö,v+¶b6)ö,ö*ˆ6,ö)öav)öa¶aÈ6+ö,H6+ö,ö*¶,v,È6a¶ã6,ö*‹ÜÜ[ŸOÙ]‚ˆ]ˆİ[O^ŞÛİ™\™›İÎˆ˜]]È‹X\™Ú[•ÜŒL_OX›Hİ[O^ŞØ›Ü™\ÛÛ\ÙNˆ˜ÛÛ\ÙH‹ÚYˆŒL	HŸ_OXYÚXY\œËœÛXÙJÊK›X\
OÙ^O^ÚHİ[O^İOÚOİŠ_OİİXY›ÙOİ˜[YT›İÊÙ[XİY
KœÛXÙJÊK›X\

‹JOOÙ^O^Ú_Hİ[O^İOİŸOİŠ_Oİİ›ÙOİX›OÙ]‚ˆİ[O^ŞÛX\™Ú[•ÜŒN_O¶+ö,v+¶b6)ö,ö*¸ #6aö)öã6*ö*6*¸ #6-6+öaÈ6*¶)È6o¶)öã6)öaˆ6av)öaÈ6+6)ö,vã
Ù]Kœ™\]Y\İ×İ›İYÚÚ™]_¸ %ŸJOÚ‚ˆÈY]Kœ™\]Y\İ×Ø]˜Z[X›OÏÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒLŸ_O¶*6,v)öã6av-6)öaö+öaöe6,öb6)ö*6`ˆ6+ö,v+¶b6)ö,ö*¶#6)öã6aˆ6o¶,v,öa¶a6*6)öã6+È6+ö,H6`v)öã6aÔS6*6aÈ6+v,ö)ö*6ªv)ö,v*6,vã6ã6ªv*¶)È6av*¶-va6-6b6+ËÜ]ˆİ[O^ŞÛİ™\™›İÎˆ˜]]È‹X^ZYÚŒÍŒX\™Ú[•Ü_OX›Hİ[O^ŞØ›Ü™\ÛÛ\ÙNˆ˜ÛÛ\ÙH‹ÚYˆŒL	H‹Z[•ÚYL_OXYİ[O^ŞÜÜÚ][ÛˆœİXÚŞH‹ÜŒ˜XÚÙÜ›İ[™ˆ˜\ŠK\\\ŠHŸ_OÖÈ¶a¶b6.H‹¶)ö,ˆ6*¶)ö,vã6+ˆ‹¶*¶)È6*¶)ö,vã6+ˆ‹¶,ö)ö.v*ˆ‹¶av+ö*ˆ
6+ö`¶ã6`¶aÊH‹¶b6-¶.vã6*ˆ‹¶+öa6ã6a—K›X\
OÙ^O^ÚHİ[O^İOÚOİŠ_OİİXY›ÙOÊ]Kœ™\]Y\İß×JK›X\
OˆÙ^O^ŞšYOÖÊØ[›X[ˆ¶)ö,ö*¶+v`¶)ö`¶ã‹ÚXÚÎˆ¶)ö,ö*¶.va6)ö+6ã‹[œZYˆ¶*6+öb6aˆ6+v`¶b6`ˆŸJVŞ\W_\K™œ›ÛWÚ™]_WÙ]_¸ %‹×Ú™]_WÙ]_¸ %‹Ş™œ›ÛWİ[YK×İ[YWK™š[\Š›ÛÛX[ŠKš›Ú[Šˆ6*¶)ÈŠ_¸ %‹Ûİ[
›Z[]\ÊK™\]Y\İİ]\Êœİ]\ÊKœ™X\ÛÛŸ¸ %—K›X\

‹JOOÙ^O^Ú_Hİ[O^İOİŸOİŠ_OİŠ_Oİ›ÙOİX›OÈY]Kœ™\]Y\İÏË›[™İ	‰Û\ÜÓ˜[YOH›]]Yˆİ[O^ŞÜY[™ÎŒLŸ_O¶+ö,v+¶b6)ö,ö*ˆ6av,v+¶-vã6*ö*6*¸ #6-6+öaø #6)öã6*¶)È6o¶)öã6)öaˆ6av)öaÈ6+6)ö,vã6ã6)ö`v*ˆ6a¶-6+ËÜŸOÙ]ŸBˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒL‹X\™Ú[•ÜŒL_O¶*¶)ö,vã6+ˆ6-6,vb6.H6*6aÈ6ªv)ö,NˆÜÙ[XİY˜İ\œ™[Ø[›X[Ù[\Ş[Y[Üİ\Ù]_¶*ö*6*ˆ6a¶-6+öaÈŸH0­È6,ö)ö*6`¶aöe6av+v)ö,ö*6)ö*¶ãˆÜÙ\šXÙSX™[
Ù[XİY
_H0­È6-6,vb6.H6+öb6,vaÈ6,ö)öa6+6)ö,vãˆÜÙ[XİY˜İ\œ™[Ø[›X[Ü\š[ÙÜİ\Ú™]_¸ %ŸH0­È6av)öa¶+öaÈ6av*6a¶)öã6+6)ö,vãˆÛÜ[Û˜[Z[œÊÙ[XİY˜İ\œ™[Ø[›X[Ø˜\ÙWØ˜[[˜ÙWÛZ[Š_H0­È6a¶,v+ˆ6av)öaö)öa¶aöe6,öã6)ö,ö*ˆÛÜ[Û˜[Z[œÊÙ[XİY˜İ\œ™[Ø[›X[Û[ÛWØXØÜX[ÛZ[Š_H0­È6av)öa¶+öaÈ6)öa¶*¶`¶)öa6ã6)ö*6*¶+ö)öã6,ö)öaˆÛÜ[Û˜[Z[œÊÙ[XİY˜İ\œ™[Ø[›X[ØØ\œWÚ[—ÛZ[Š_H6)ö,ˆ6,ö`¶`H6)öa¶*¶`¶)öa6,öã6)ö,ö*ˆ6ªv)ö,vãÛÜ[Û˜[Z[œÊÙ[XİY˜İ\œ™[Ø[›X[ØØ\œWÛ[Z]ÛZ[Š_H0­È6av)öaø #6aö)öã6av-6avb6aˆÜÙ[XİY˜İ\œ™[Ø[›X[ØXØÜYYÛ[ÛÏO[[È¸ %˜Ûİ[
Ù[XİY˜İ\œ™[Ø[›X[ØXØÜYYÛ[ÛÊ_H0­È6,vb6,¶aö)öã6av-6avb6a6,ö)öa6+6)ö,vãˆÜÙ[XİY˜İ\œ™[Ø[›X[ØXØÜYYÙ^\ÏO[[È¸ %˜Ûİ[
Ù[XİY˜İ\œ™[Ø[›X[ØXØÜYYÙ^\Ê_H0­È6)ö.v*¶*6)ö,H6,ö)öa6+6)ö,vãˆÛÜ[Û˜[Z[œÊÙ[XİY˜İ\œ™[Ø[›X[ØXØÜYYÛZ[Š_H0­È6(¶+¶,vã6aˆÛ˜\ÚİˆÜÙ[XİY˜İ\œ™[Ø[›X[ÜÛ˜\Úİİ›İYÚ¶a¶+ö)ö,v+ÈŸH0­È6av+v)ö,ö*6aÈ6*¶)ÎˆÜÙ[XİY˜İ\œ™[Ø[›X[Ø\×ÛÙŸ¸ %ŸOÜ‚ˆİ[O^ŞÛX\™Ú[•ÜŒN_O¶+ö,v+¶b6)ö,ö*¸ #6aö)öã6)ö,ö*¶+v`¶)ö`¶ã6)ö*ö,v«ö,6)ö,H6*6,H6av)öa¶+öaöe6+6)ö,vã6*¶)È6o¶)öã6)öaˆ6av)öaÈ6+6)ö,vãÚ‚ˆ]ˆİ[O^ŞÛİ™\™›İÎˆ˜]]È‹X^ZYÚŒÌX\™Ú[•Ü_OX›Hİ[O^ŞØ›Ü™\ÛÛ\ÙNˆ˜ÛÛ\ÙH‹ÚYˆŒL	H‹Z[•ÚYL_OXYİ[O^ŞÜÜÚ][ÛˆœİXÚŞH‹ÜŒ˜XÚÙÜ›İ[™ˆ˜\ŠK\\\ŠHŸ_OÖÈ¶)ö,ˆ6*¶)ö,vã6+ˆ‹¶*¶)È6*¶)ö,vã6+ˆ‹¶,ö)ö.v*ˆ‹¶av+ö*ˆ
6+ö`¶ã6`¶aÊH‹¶b6-¶.vã6*ˆ‹¶+öa6ã6a—K›X\
OÙ^O^ÚHİ[O^İOÚOİŠ_OİİXY›ÙOÊ]K˜İ\œ™[Ü™\]Y\İß×JK›X\
OˆÙ^O^ŞšYOÖŞ™œ›ÛWÚ™]_WÙ]_¸ %‹×Ú™]_WÙ]_¸ %‹Ş™œ›ÛWİ[YK×İ[YWK™š[\Š›ÛÛX[ŠKš›Ú[Šˆ6*¶)ÈŠ_¸ %‹Ûİ[
›Z[]\ÊK™\]Y\İİ]\Êœİ]\ÊKœ™X\ÛÛŸ¸ %—K›X\

‹JOOÙ^O^Ú_Hİ[O^İOİŸOİŠ_OİŠ_Oİ›ÙOİX›OÈY]K˜İ\œ™[Ü™\]Y\İÏË›[™İ	‰Û\ÜÓ˜[YOH›]]Yˆİ[O^ŞÜY[™ÎŒLŸ_O¶+ö,v+¶b6)ö,ö*ˆ6)ö,ö*¶+v`¶)ö`¶ã6*¶(öã6ã6+ö-6+öaÈ6ã6)È6+ö,H6)öa¶*¶.6)ö,H6o¶,È6)ö,ˆ6av*6a¶)È6b6*¶)È6o¶)öã6)öaˆ6av)öaÈ6+6)ö,vã6ã6)ö`v*ˆ6a¶-6+ËÜŸOÙ]‚ˆÙ]ŸBˆÈX\ŞI‰ˆY\œ›Ü‰‰ÙXİ[Ûˆ\šXK[X™[H¶av*6a¶)öã6av+v)ö,ö*6aÈ6av,v+¶-vãˆİ[O^ŞØ›Ü™\•ÜˆŒ\ÛÛY˜\ŠK[[™JH‹X\™Ú[•ÜŒM‹Y[™ÕÜŒL‹›ÛÚ^™NŒLŸ_OÛ\ÜÓ˜[YOH›]]Y¶av*6a¶)öã6av+v)ö,ö*6aÎØˆ6av)öa¶+öaöe6av,v+¶-vã6*¶)È6)öav,vb6,ˆ6av+v)ö,ö*6aÈ6avã8 #6-6b6+Ëˆ6av)öa¶+öaÈ6*6)È6-6,vb6.H6aö,H6,ö)öa6-6av,öã6*6)ö,¶a¶-6)öa¶ã6avã8 #6-6b6+ö&È6*6,v)öã6)ö,ö*¶+¶+ö)öax #6aö)öã6aöavã6aˆ6,ö)öa6#6,vb6,ˆ6-6,vb6.H6ªv)ö,H6aöaH6+ö,H6)ö.v*¶*6)ö,H6,vb6,¶-6av)ö,H6a6+v)ö.6avã8 #6-6b6+ËÜ]Z[Ïİ[[X\Hİ[O^ŞØİ\œÛÜˆœÚ[\ˆ‹›ÛÙZYÚŒ_O¶+6,¶)¶ã6)ö*ˆ6)öa¶*¶`¶)öa6#6av-v,v`H6b6b6-¶.vã6*ˆ6+ö)ö+öaø #6aö)ÏÜİ[[X\OÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÛX\™Ú[•Ü_O¶av)öa¶+öaöe6av*ö*6*ˆ6o¶)öã6)öaˆ6,ö)öa6`¶*6a6`v`¶-È6*¶)È6,ö`¶`H0ªö)öa¶*¶`¶)öa6*6aÈ6,ö)öa6*6.v+ğ®È6,öã6)ö,ö*ˆ6ªv)ö,vã6ava¶*¶`¶a6avã8 #6-6b6+Ëˆ6)ö«ö,HÛ˜\Úİ6o¶)öã6)öaˆ6,ö)öa6`¶*6a6avb6+6b6+È6a¶*6)ö-6+ö#6)öa¶*¶`¶)öa6`¶)ö*6a6,v)ö,ö*¶ã8 #6(¶,¶av)öã6ã6a¶ã6,ö*ˆ6b6-v`v,H6a6+v)ö.6avã8 #6-6b6+Ëˆ6av,v+¶-vã6*¶(öã6ã6+ö-6+öaöe6av-v,v`x #6-6+öaÈ6*¶)È6)öav,vb6,ˆ6)ö,ˆ6av)öa¶+öaÈ6ªvaH6avã8 #6-6b6+ö&È6av,v+¶-vã6*¶(öã6ã6+ö-6+öaöe6(¶ã6a¶+öaÈ6b6+ö,v+¶b6)ö,ö*¸ #6aö)öã6+ö,H6)öa¶*¶.6)ö,H6`v`¶-È6)ö,ˆ0ªö`¶)ö*6a6)ö,ö*¶`v)ö+öağ®È6ªvaH6avã8 #6-6b6a¶+Ëˆ6,ö`¶`x #6aö)öã6av+6)ö,ˆ6+ö,v+¶b6)ö,ö*ˆ6+ö,H6,ö)öa6b6av)öaÈ6)ö,ˆ6,öã6)ö,ö*ˆ6ªv)ö,vã6+¶b6)öa¶+öaÈ6avã8 #6-6b6a¶+È6b6*6)È6,ö`¶`H6)öa¶*¶`¶)öa6av*¶`v)öb6*¸ #6)öa¶+Ëˆ6)ö«ö,H6*¶)ö,vã6+ˆ6-6,vb6.H6ã6)È6,öã6)ö,ö*ˆ6ªv)ö,vã6avb6+6b6+È6a¶*6)ö-6+ö#6)ö.v*¶*6)ö,H6+6+öã6+È6+v+ö,È6,¶+öaÈ6a¶avã8 #6-6b6+Ëˆ6av`¶)ö+öã6,H6ava¶`vã6+v`v.6-6+öaø #6)öa¶+ËÜÙ]Z[ÏÜÙXİ[ÛŸBˆÙ]ÂŸB‚‚‹ËÈš[[Û›HM[™ØØ\H^[İ]˜\ÙYÛˆHİ\YYš[È[›ÚXÙHØ[\K‚‹ËÈ\È\ÈHØØ[Ø[\È[›ÚXÙNÈ]Ù\È›İ™\XÙHH^X]]Üš]H[›ÚXÙK‚™[˜İ[ÛˆZ[š[Ò[›ÚXÙR[
[›ÚXÙKÙ[\Š^ÂˆÛÛœİ\ØÏ]O”İš[™ÊÏÈˆŠKœ™\XÙJÖÉˆ‰×KÙËÏOŠÈ‰ˆˆ‰˜[\È‹ˆ‰›È‹ˆˆ‰™İÈ‹	È‰Îˆ‰œ][İÈ‹‰Èˆ‰ˆÌÎNÈŸVØ×JJNÂˆÛÛœİYÚ]Ï]O”İš[™ÊÏÈˆŠKœ™\XÙJÖÌNWKÙËOˆ¶ì6ìvì¶ìöí6íví¶íöî6îH–Ó[X™\Š
WJNÂˆÛÛœİ[X™\]O“[X™\ŠŸ
KÓØØ[Tİš[™Ê™˜KRTˆŠNÂˆÛÛœİ^Y\]\[Ùˆ[›ÚXÙK˜ÛÛ\[WÜÛ˜\ÚİOOHœİš[™ÈÒ”ÓÓ‹œ\œÙJ[›ÚXÙK˜ÛÛ\[WÜÛ˜\ÚİßHŠNš[›ÚXÙK˜ÛÛ\[WÜÛ˜\ÚİßNÂˆÛÛœİÚYÛ™\J\[Ùˆ[›ÚXÙKœÚYÛ™\—ÜÛ˜\ÚİOOHœİš[™ÈÒ”ÓÓ‹œ\œÙJ[›ÚXÙKœÚYÛ™\—ÜÛ˜\Úİ›[ŠNš[›ÚXÙKœÚYÛ™\—ÜÛ˜\Úİ
_^Y\‹—Ú[›ÚXÙWÜÚYÛ™\Ÿ[ÂˆÛÛœİÚYÛ˜]\™TÜ˜ÏX^Y\‹—Ú[˜ÛYWÜÚYÛ˜]\™WÚ[XYÙOOOY˜[ÙOÈˆŠÚYÛ™\ËœÚYÛ˜]\™WÙ]_‹Ø\ÜÙ]ËÚ[›ÚXÙ\ËÜØ[\K\ÚYÛ˜]\™KšœÈŠNÂˆÛÛœİ][\Ï]\[Ùˆ[›ÚXÙK›[™WÚ][\ÏOOHœİš[™ÈÒ”ÓÓ‹œ\œÙJ[›ÚXÙK›[™WÚ][\ß–×HŠNš[›ÚXÙK›[™WÚ][\ß×NÂˆÛÛœİX™[J]K˜[YJOO˜Ü[‰İ]_NØˆ	Ù\ØÊYÚ]Ê˜[Y_ˆŠJ_OÜÜ[˜ÂˆÛÛœİ\OJ]K[]K\ÔÙ[\ŠOO˜ÙXİ[ÛˆÛ\ÜÏHœ\H‰İ]_OÚ]ˆÛ\ÜÏHœ\KYÜšY‚ˆ	ÛX™[
¶a¶)öaH6-6+¶-H6+v`¶ã6`¶ãö+v`¶b6`¶ã‹\ÔÙ[\Ù[]K›˜[YN™[]K˜ÛÛ\[WÛ˜[YJ_IÛX™[
¶-6av)ö,vaÈ6)ö`¶*¶-v)ö+öã‹[]K™XÛÛ›ÛZX×ØÛÙJ_IÛX™[
¶-6av)ö,vaÈ6*ö*6*ˆ‹[]Kœ™YÚ\İ˜][Û—Û[X™\Š_Bˆ	ÛX™[
¶a¶-6)öa¶ã6ªv)öava‹[]K˜Y™\ÜÊ_IÛX™[
¶)ö,ö*¶)öaˆ‹[]Kœ›İš[˜ÙJ_IÛX™[
¶-6aö,H‹[]K˜Ú]J_Bˆ	ÛX™[
¶-6a¶)ö,öaÈ6ava6ã‹[]K›˜][Û˜[ÚY
_IÛX™[
¶ªv+öo¶,ö*¶ã6ìvì6,v`¶avã‹[]KœÜİ[ØÛÙJ_IÛX™[
¶-6av)ö,vaÈ6*¶a6`vaˆ‹[]KœÛ™J_BˆÙ]ÜÙXİ[Û˜ÂˆÛÛœİİXİ[S[X™\Š[›ÚXÙKœİXİ[ÜšX[
K\ØÛİ[S[X™\Š[›ÚXÙK™\ØÛİ[ÜšX[
K^S[X™\Š[›ÚXÙK^ÜšX[
NÂˆ]\ÜÚYÛ™Y\ØÛİ[L\ÜÚYÛ™Y^LÂˆÛÛœİ›İÜÏJ\œ˜^Kš\Ğ\œ˜^J][\ÊOÚ][\Î–×JK›X\

][K[™^\œŠOOÂˆÛÛœİ[[İ[S[X™\Š][Kİ[ÜšX[ÏÓ[X™\Š][Kœ]X[]_
J“[X™\Š][K[š]ÜšXÙWÜšX[
JNÂˆÛÛœİÚ\™O\İXİ[ŒØ[[İ[ÜİXİ[ŒÂˆÛÛœİ›İÑ\ØÛİ[Z[™^OOX\œ‹›[™İLOÙ\ØÛİ[X\ÜÚYÛ™Y\ØÛİ[“X]œ›İ[™
\ØÛİ[
œÚ\™JNÂˆÛÛœİ›İÕ^Z[™^OOX\œ‹›[™İLOİ^X\ÜÚYÛ™Y^“X]œ›İ[™
^
œÚ\™JNÂˆ\ÜÚYÛ™Y\ØÛİ[
Ï\›İÑ\ØÛİ[Ø\ÜÚYÛ™Y^
Ï\›İÕ^Âˆ™]\›ˆ‰Û[X™\Š[™^
ÌJ_OİİÛ\ÜÏH™\ØÜš\[Ûˆ‰Ù\ØÊYÚ]Ê][K]JJ_Oİ‰Û[X™\Š][Kœ]X[]J_Oİ¶.v+ö+Ïİ‰Û[X™\Š][K[š]ÜšXÙWÜšX[
_Oİ‰Û[X™\Š[[İ[
_Oİ‰Û[X™\Š›İÑ\ØÛİ[
_Oİ‰Û[X™\Š[[İ[\›İÑ\ØÛİ[
_Oİ‰Û[X™\Š›İÕ^
_Oİ‰Û[X™\Š[[İ[\›İÑ\ØÛİ[
Ü›İÕ^
_Oİİ˜ÂˆJKš›Ú[ŠˆŠNÂˆÛÛœİ]OTİš[™Ê[›ÚXÙKš\ÜİYYÙ]_ˆŠKœ™\XÙJËKÙË‹ÈŠNÂˆ™]\›ˆYØİ\H[[[™ÏH™˜Hˆ\HœXYY]HÚ\œÙ]H•U‹N]O¶-vb6,v*¶+v,ö)ö*	Ù\ØÊ[›ÚXÙKš[›ÚXÙWÛ[X™\Š_Oİ]Oİ[O‚ˆYÙ^ÜÚ^™NM[™ØØ\NÛX\™Ú[ŒL[[HL[_JØ›Ş\Ú^š[™Î˜›Ü™\‹X›ŞX›Ù^ÛX\™Ú[ŒØÛÛÜˆÌLLNÙ›ÛY˜[Z[N•ZÛXK\šX[Ø[œË\Ù\šYÙ›Û\Ú^™NŒLÙ\™Xİ[ÛœØ˜XÚÙÜ›İ[™ˆÙ™™ŸZK‹ÛX\™Ú[ŒZXY\ÚZYÚŒÜÙ\Ü^N™ÜšYÙÜšY][\]KXÛÛ[[œÎŒYœˆYœˆYœØ[YÛ‹Z][\Îœİ\ZXY\ˆ^İ^X[YÛ˜Ù[\Ù›Û\Ú^™NŒM\ÛX\™Ú[‹]ÜZXY\ˆœYÙ^İ^X[YÛœšYÚÙ›Û\Ú^™NŒL\ZXY\ˆ›Y]^Ù\Ü^N™ÜšYÙÜšY][\]KXÛÛ[[œÎLLLÙØ\ŒÜœØ[YÛ‹Z][\Î˜Ù[\Ú\İYKXÛÛ[™[™İ^X[YÛœšYÚZXY\ˆ›Y]Hİ›Û™ŞØ›Ü™\Œ\ÛÛYÌÌÌÎİ^X[YÛ˜Ù[\ÜY[™ÎŒÜÙ›Û\Ú^™NŒL\Ù›Û]ÙZYÚÙ\™Xİ[Û›ŸKœ\^Ø›Ü™\Œ\ÛÛYÌŒŒÛX\™Ú[‹X›İÛNŒœKœ\H‹œÙXİ[Û‹ZXY[™ŞÙ›Û\Ú^™NŒLœİ^X[YÛ˜Ù[\Ø›Ü™\‹X›İÛNŒœÛÛYÌŒŒÜY[™Î\Ù›Û]ÙZYÚÌKœ\KYÜšYÙ\Ü^N™ÜšYÙÜšY][\]KXÛÛ[[œÎœ™\X]
ËZ[›X^
YœŠJNÙØ\œMœÜY[™Î\ÜÛZ[‹ZZYÚ\Kœ\KYÜšYÜ[İÚ]K\ÜXÙN››Ü›X[Ûİ™\™›İË]Ü˜\˜[]Ú\™_Kœ\KYÜšYÙ›Û]ÙZYÚLKœÙXİ[Û‹ZXY[™ŞØ›Ü™\Œ\ÛÛYÌŒŒÛX\™Ú[‹]ÜŒœ]X›^İÚYŒL	NØ›Ü™\‹XÛÛ\ÙN˜ÛÛ\ÙNİX›K[^[İ]™š^YÙ\™Xİ[ÛœÙ›Û\Ú^™N\]Ø›Ü™\Œ\ÛÛYÌLLNİ^X[YÛ˜Ù[\ÜY[™ÎœÜİ™\XØ[X[YÛ›ZY_]ÚZYÚLœÙ›Û]ÙZYÚÌ]ÚZYÚÜ]™\ØÜš\[Ûİ^X[YÛœšYÚÛ[™KZZYÚŒKÎÛİ™\™›İË]Ü˜\˜[]Ú\™_]X›H›XÚ[
J^İÚYŒÉ_]X›H›XÚ[
Š^İÚYI_]X›H›XÚ[
Ê^İÚYŒŒI_]X›H›XÚ[

^İÚYÉ_]X›H›XÚ[
J^İÚYÉ_]X›H›XÚ[
Š^İÚYI_]X›H›XÚ[
Ê^İÚYI_]X›H›XÚ[

^İÚYÉ_]X›H›XÚ[
J^İÚYŒLI_]X›H›XÚ[
L
^İÚYŒL	_]X›H›XÚ[
LJ^İÚYŒLI_]›ÛİÚZYÚŒÌÙ›Û]ÙZYÚÌ]›ÛİÛÜ™Şİ^X[YÛœšYÚÙ›Û]ÙZYÚK˜ÛÛ™][ÛœŞİÚYL	NÛX\™Ú[‹\šYÚŒÛX\™Ú[‹[Y˜]]ÎØ›Ü™\Œ\ÛÛYÌŒŒÙ›Û\Ú^™NŒL\K˜ÛÛ™][ÛœÏ™]ÜY[™ÎœØ›Ü™\‹X›İÛNŒ\ÛÛYÌŒŒŸK˜ÛÛ™][ÛœÏ™]›\İXÚ[Ø›Ü™\‹X›İÛNŒÛZ[‹ZZYÚŒÌÜKœÚYÛ˜]\™\ŞÙ\Ü^N™›^Ú\İYKXÛÛ[œÜXÙKX™]ÙY[ÛZ[‹ZZYÚŒLÍ\Ø[YÛ‹Z][\Î™›^Y[™ÜY[™ÎŒM\KœÚYÛ˜]\™\ÈÜ[İÚYŒÎ	Nİ^X[YÛ˜Ù[\Ù›Û\Ú^™NŒLœK™\ØÛZ[Y\Ù›Û\Ú^™Nİ^X[YÛ˜Ù[\ØÛÛÜˆÍMMNÛX\™Ú[‹]Ü\K˜Xİ[ÛœŞÜY[™ÎŒLİ^X[YÛ˜Ù[\ŸPYYXHš[Ë˜Xİ[ÛœŞÙ\Ü^N››Û™_]XYÙ\Ü^NX›KZXY\‹YÜ›İ\]Øœ™XZËZ[œÚYN˜]›ÚY_PYYXHØÜ™Y[Ø›Ù^ÛX^]ÚYŒLNÛX\™Ú[ŒM\]]ÎÜY[™ÎŒMK˜Xİ[ÛœÈ]ÛÜY[™ÎN_Bˆ›ÛY˜XÙ^Ù›ÛY˜[Z[N’[›ÚXÙU˜^š\ÜÜ˜Î\›
	ËØ\ÜÙ]ËÙ›ÛËÕ˜^š\›X]‹T™Yİ[\‹‰ÊH›Ü›X]
	İY]\IÊNÙ›Û]ÙZYÚÙ›ÛY\Ü^NœİØ\P›ÛY˜XÙ^Ù›ÛY˜[Z[N’[›ÚXÙU˜^š\ÜÜ˜Î\›
	ËØ\ÜÙ]ËÙ›ÛËÕ˜^š\›X]‹P›Û‰ÊH›Ü›X]
	İY]\IÊNÙ›Û]ÙZYÚÌÙ›ÛY\Ü^NœİØ\X›Ù^Ù›ÛY˜[Z[N’[›ÚXÙU˜^š\‹ZÛXKØ[œË\Ù\šYŸKœÚYÛ˜]\™\ŞØ[YÛ‹Z][\Î™›^\İ\ÜY[™Ë]ÜŒLœÛZ[‹ZZYÚŒM\KœÚYÛ˜]\™K\\œÛÛÙ\Ü^N˜›ØÚÎÛX\™Ú[‹]ÜœÙ›Û]ÙZYÚÌKœÚYÛ˜]\™K\›Û^Ù\Ü^N˜›ØÚÎÛX\™Ú[‹]ÜŒÜÙ›Û\Ú^™NŒLKœÚYÛ˜]\™K\Ø[\^Ù\Ü^N˜›ØÚÎİÚYŒLM\ÚZYÚœÛØš™XİYš]˜ÛÛZ[ÛX\™Ú[]]ÈÛZ^X›[™[[ÙN›][\_KœÚYÛ˜]\™KXØ\[ÛÙ\Ü^N˜›ØÚÎÙ›Û\Ú^™NØÛÛÜˆÍŸBˆÜİ[OÚXY›ÙOXY\]ˆÛ\ÜÏHœYÙH¶-v`v+vaÈ6ìH6)ö,ˆ6ìOÙ]O¶-vb6,v*¶+v,ö)ö*6`v,vb6-6ªv)öa6)È6b6+¶+öav)ö*ÚO]ˆÛ\ÜÏH›Y]HÜ[¶-6av)ö,vaÈ6,ö,vã6)öaÜÜ[İ›Û™Ï‰Ù\ØÊYÚ]Ê[›ÚXÙKš[›ÚXÙWÛ[X™\ŠJ_OÜİ›Û™ÏÜ[¶*¶)ö,vã6+ÜÜ[İ›Û™Ï‰Ù\ØÊYÚ]Ê]JJ_OÜİ›Û™ÏÙ]ÚXY\‚ˆ	Ü\J¶av-6+¶-v)ö*ˆ6`v,vb6-6a¶+öaÈ‹Ù[\‹YJ_IÜ\J¶av-6+¶-v)ö*ˆ6+¶,vã6+ö)ö,H‹^Y\‹˜[ÙJ_OˆÛ\ÜÏHœÙXİ[Û‹ZXY[™È¶av-6+¶-v)ö*ˆ6ªv)öa6)È6ã6)È6+¶+öav)ö*ˆ6avb6,v+È6av.v)öava6aÏÚ‚ˆX›OXY¶,v+öã6`Oİ¶ªv+È6ªv)öa6)Ïİ¶-6,v+H6ªv)öa6)È6ã6)È6+¶+öav)ö*İ¶*¶.v+ö)ö+Ëöav`¶+ö)ö,Oİ¶b6)ö+v+È6)öa¶+ö)ö,¶aø #6«öã6,vãİ¶av*6a6.ˆ6b6)ö+v+È
6,vã6)öa
Oİ¶av*6a6.ˆ6ªva
6,vã6)öa
Oİ¶av*6a6.ˆ6*¶+¶`vã6`Oİ¶av*6a6.ˆ6ªva6o¶,È6)ö,ˆ6*¶+¶`vã6`H
6,vã6)öa
Oİ¶+6av.H6.vb6)ö,v-ˆ6b6av)öa6ã6)ö*ˆ
6,vã6)öa
Oİ¶av*6a6.ˆ6ªva6*6.va6)öb6aÈ6av)öa6ã6)ö*ˆ6b6.vb6)ö,v-ˆ
6,vã6)öa
OİİİXY›ÙO‰Ü›İÜßOİ›ÙO›ÛİÛÛÜ[HˆˆÛ\ÜÏHÛÜ™È¶+6av.H6ªva6*6aÈ6+v,vb6`Nˆ8 %İ‰Û[X™\ŠİXİ[
_Oİ‰Û[X™\Š\ØÛİ[
_Oİ‰Û[X™\ŠİXİ[Y\ØÛİ[
_Oİ‰Û[X™\Š^
_Oİ‰Û[X™\Š[›ÚXÙKİ[ÜšX[
_Oİİİ›ÛİİX›O‚ˆ]ˆÛ\ÜÏH˜ÛÛ™][ÛœÈ]¶-6,v)öã6-È6b6a¶+vb6aÈ6`v,vb6-ˆ6a¶`¶+öã8¦$8à 6.¶ã6,va¶`¶+öã8¦$Ù]]¶*¶b6-¶ã6+v)ö*ˆ	Ù\ØÊ[›ÚXÙK™\ØÜš\[ÛŸˆŠ_OÙ]Ù]‚ˆ]ˆÛ\ÜÏHœÚYÛ˜]\™\ÈÜ[¶avaö,H6b6)öav-¶)öã6`v,vb6-6a¶+öaÎ‰ÜÚYÛ™\ØˆÛ\ÜÏHœÚYÛ˜]\™K\\œÛÛˆ‰Ù\ØÊÚYÛ™\‹™[Û˜[YJ_OØÛX[Û\ÜÏHœÚYÛ˜]\™K\›ÛH‰Ù\ØÊÚYÛ™\‹š›Ø—İ]_ˆŠ_OÜÛX[˜ˆˆŸIÜÚYÛ˜]\™TÜ˜ÏØ[YÈÛ\ÜÏHœÚYÛ˜]\™K\Ø[\HˆÜ˜ÏH‰Ù\ØÊÚYÛ˜]\™TÜ˜Ê_Hˆ[H¶)öav-¶)È˜ˆˆŸOÜÜ[Ü[¶avaö,H6b6)öav-¶)öã6+¶,vã6+ö)ö,NÜÜ[Ù]]ˆÛ\ÜÏH™\ØÛZ[Y\ˆ¶)öã6aˆ6`v)öªv*¶b6,H6+ö)ö+¶a6ã6)ö,ö*ˆ6b6+6)öã6«ö,¶ã6aˆ6-vb6,v*¶+v,ö)ö*6)öa6ªv*¶,vb6a¶ã6ªvã6,ö)öav)öa¶aÈ6av)6+öã6)öaˆ6a¶ã6,ö*‹Ù]]ˆÛ\ÜÏH˜Xİ[ÛœÈ]ÛˆÛ˜ÛXÚÏHÚ[™İËœš[

H¶¡¶)öoˆÈ6,6+¶ã6,vaÈØ]ÛÙ]Ø›ÙOÚ[˜ÂŸB™[˜İ[ÛˆİXœØÜš\[Û’[›ÚXÙ\ĞYZ[Š
^ÂˆÛÛœİÚ[›ÚXÙUX‹Ù][›ÚXÙUX—O]\ÙTİ]J™š[ÈŠNÂˆÛÛœİØÛÛ\[S›İXÙKÙ]ÛÛ\[S›İXÙWO]\ÙTİ]JˆŠNÂˆÛÛœİÜÙ[\‹Ù]Ù[\—O]\ÙTİ]J

OOİ^Ü™]\›ˆ”ÓÓ‹œ\œÙJØØ[İÜ˜YÙK™Ù]][JšÚ]X\‹™š[Ëš[›ÚXÙKœÙ[\‹ŒHŠ_ßHŠ_ßNßXØ]Ú
Ê^Ü™]\›ˆßNß_JNÂˆÛÛœİ\]TÙ[\JÙ^K˜[YJOOœÙ]Ù[\Š™]OØÛÛœİ™^^Ë‹‹œ™]‹ÚÙ^WN˜[Y_Nİ^ÛØØ[İÜ˜YÙKœÙ]][JšÚ]X\‹™š[Ëš[›ÚXÙKœÙ[\‹ŒH‹”ÓÓ‹œİš[™ÚYJ™^
JNßXØ]Ú
Ê^ß\™]\›ˆ™^ßJNÂˆÛÛœİØÛÛ\[šY\ËÙ]ÛÛ\[šY\×O]\ÙTİ]J×JNÂˆÛÛœİÜÚYÛ™\œËÙ]ÚYÛ™\œ×O]\ÙTİ]J×JNÂˆÛÛœİÜÚYÛ™\‘›Ü›KÙ]ÚYÛ™\‘›Ü›WO]\ÙTİ]JÚYˆˆ‹[Û˜[YNˆˆ‹›Ø—İ]Nˆˆ‹ÚYÛ˜]\™WÙ]NˆˆŸJNÂˆÛÛœİÚ[›ÚXÙ\ËÙ][›ÚXÙ\×O]\ÙTİ]J×JNÂˆÛÛœİÙ\œ›Ü‹Ù]\œ›Ü—O]\ÙTİ]JˆŠNÂˆÛÛœİØ\ŞKÙ]\ŞWO]\ÙTİ]J˜[ÙJNÂˆÛÛœİÙš[\‹Ù]š[\—O]\ÙTİ]JˆŠNÂˆÛÛœİØXİ]™R[›ÚXÙKÙ]Xİ]™R[›ÚXÙWO]\ÙTİ]J[
NÂˆÛÛœİØÛÛ\[Q›Ü›KÙ]ÛÛ\[Q›Ü›WO]\ÙTİ]JØÛÛ\[WÛ˜[YNˆˆ‹˜][Û˜[ÚYˆˆ‹XÛÛ›ÛZX×ØÛÙNˆˆ‹Û™Nˆˆ‹Y™\ÜÎˆˆŸJNÂˆÛÛœİÙ˜YÙ]˜YO]\ÙTİ]JØÛÛ\[WÚYˆˆ‹ÚYÛ™\—ÚYˆˆ‹[˜ÛYWÜÚYÛ˜]\™WÚ[XYÙNYK\ÜİYYÙ]NŠ

OOØÛÛœİ]Ù^RŠ
NÜ™]\›ˆİš[™ÊÌJJÈ‹HŠÔİš[™ÊÌWJKœYİ\
‹ŒŠJÈ‹HŠÔİš[™ÊÌ—JKœYİ\
‹ŒŠNßJJ
KYWÙ]Nˆˆ‹\ØÜš\[Ûˆˆ‹\ØÛİ[ÜšX[ˆŒ‹^Ü\˜Ù[ˆŒ‹][\Î–Şİ]Nˆ¶+v`ˆ6)ö-6*¶,v)öªH6,ö)öav)öa¶aÈ6+¶-öã6)ö,H
6av)öaö)öa¶aÊH‹]X[]NŒK[š]ÜšXÙWÜšX[ˆŒŸW_JNÂˆÛÛœİ[Û™^O]O™˜J[X™\ŠŸ
KÓØØ[Tİš[™Ê™[‹UTÈŠJJÈˆ6,vã6)öaÂˆÛÛœİ™Yœ™\ÚX\Ş[˜Ê
OOÂˆ^ÂˆÛÛœİØËK×OX]ØZ]›ÛZ\ÙK˜[
ÑÑU
‹ØYZ[‹ÜİXœØÜš\[Û‹Xİ\İÛY\œÈŠKÑU
‹ØYZ[‹ÜİXœØÜš\[Û‹Z[›ÚXÙ\ÈŠKÑU
‹ØYZ[‹Ú[›ÚXÙK\ÚYÛ™\œÈŠWJNÂˆÙ]ÛÛ\[šY\Ê\œ˜^Kš\Ğ\œ˜^JÊOØÎ–×JNÜÙ][›ÚXÙ\Ê\œ˜^Kš\Ğ\œ˜^JJOÚN–×JNÜÙ]ÚYÛ™\œÊ\œ˜^Kš\Ğ\œ˜^JÊOÜÎ–×JNÜÙ]\œ›ÜŠˆŠNÂˆXØ]Ú
J^ÜÙ]\œ›ÜŠK›Y\ÜØYÙ_¶*6)ö,¶ã6)ö*6ã6`v)öªv*¶b6,vaö)È6a¶)öavb6`v`ˆ6*6b6+ÈŠNßBˆNÂˆ\ÙQY™™Xİ


OOÜ™Yœ™\Ú

NßK×JNÂˆÛÛœİØ]™TÚYÛ™\X\Ş[˜Ê
OOÂˆYŠÚYÛ™\‘›Ü›K™[Û˜[YKš[J
K›[™İŠ^ÜÙ]\œ›ÜŠ¶a¶)öaH6)öav-¶)öªva¶a¶+öaÈ6,v)È6b6)ö,v+È6ªva¶ã6+ËˆŠNÜ™]\›ßBˆÙ]\ŞJYJNÂˆ^ÂˆÛÛœİ]\ÚYÛ™\‘›Ü›KšYÈ‹ØYZ[‹Ú[›ÚXÙK\ÚYÛ™\œËÈŠÜÚYÛ™\‘›Ü›KšYˆ‹ØYZ[‹Ú[›ÚXÙK\ÚYÛ™\œÈÂˆÛÛœİ™\İ[X]ØZ]ÑS‘
”ÔÕ‹]Ù[Û˜[YNœÚYÛ™\‘›Ü›K™[Û˜[YK›Ø—İ]NœÚYÛ™\‘›Ü›Kš›Ø—İ]KÚYÛ˜]\™WÙ]NœÚYÛ™\‘›Ü›KœÚYÛ˜]\™WÙ]_JNÂˆÛÛœİY\ÚYÛ™\‘›Ü›KšY™\İ[šYÂˆÙ]ÚYÛ™\œÊ]ØZ]ÑU
‹ØYZ[‹Ú[›ÚXÙK\ÚYÛ™\œÈŠJNÜÙ]˜Y
™]OŠË‹‹œ™]‹ÚYÛ™\—ÚY”İš[™ÊY
_JJNÂˆÙ]ÚYÛ™\‘›Ü›JÚYˆˆ‹[Û˜[YNˆˆ‹›Ø—İ]Nˆˆ‹ÚYÛ˜]\™WÙ]NˆˆŸJNÜÙ]\œ›ÜŠˆŠNÂˆXØ]Ú
J^ÜÙ]\œ›ÜŠK›Y\ÜØYÙ_¶,6+¶ã6,vaÈ6)öav-¶)öªva¶a¶+öaÈ6)öa¶+6)öaH6a¶-6+ÈŠNßYš[˜[^ÜÙ]\ŞJ˜[ÙJNßBˆNÂˆÛÛœİ\ØYÚYÛ™\”ÚYÛ˜]\™OYš[OOÂˆYŠYš[J\™]\›ÂˆYŠVÈš[XYÙKÜ™È‹š[XYÙKÚœYÈ‹š[XYÙKİÙXœ—Kš[˜ÛY\Êš[K\J_š[KœÚ^™OŒML
^ÜÙ]\œ›ÜŠ¶*¶-vb6ã6,H6)öav-¶)È6*6)öã6+È”ö#‘È6ã6)ÈÙX”6b6+v+ö)öªv*ö,H6ìvívì6ªvã6a6b6*6)öã6*ˆ6*6)ö-6+ËˆŠNÜ™]\›ßBˆÛÛœİ™XY\[™]Èš[T™XY\Š
NÂˆ™XY\‹›Û›ØYJ
OOÚYŠ\[Ùˆ™XY\‹œ™\İ[OOHœİš[™ÈŠ\Ù]ÚYÛ™\‘›Ü›J™]OŠË‹‹œ™]‹ÚYÛ˜]\™WÙ]Nœ™XY\‹œ™\İ[JJNÜÙ]\œ›ÜŠˆŠNßNÂˆ™XY\‹›Û™\œ›ÜJ
OOœÙ]\œ›ÜŠ¶+¶b6)öa¶+öaˆ6*¶-vb6ã6,H6)öav-¶)È6)öa¶+6)öaH6a¶-6+ËˆŠNÂˆ™XY\‹œ™XY\Ñ]UT“
š[JNÂˆNÂˆÛÛœİ\]R][OJKÙ^K˜[YJOOœÙ]˜Y
™]OŠË‹‹œ™]‹][\Îœ™]‹š][\Ë›X\

‹ŠOO›OOZOŞË‹‹‹ÚÙ^WN˜[Y_NŠ_JJNÂˆÛÛœİšXÙR][\ÏY˜Yš][\Ë›X\
O“[X™\Šœ]X[]_
J“[X™\Š[š]ÜšXÙWÜšX[
JNÂˆÛÛœİİXİ[\šXÙR][\Ëœ™YXÙJ
İ[K
OOœİ[JŞ
NÂˆÛÛœİ\ØÛİ[S[X™\Š˜Y™\ØÛİ[ÜšX[
NÂˆÛÛœİ^˜[YOSX]œ›İ[™
X]›X^
İXİ[Y\ØÛİ[
J“[X™\Š˜Y^Ü\˜Ù[
KÌL
NÂˆÛÛœİš[˜[İ[\İXİ[Y\ØÛİ[
İ^˜[YNÂˆÛÛœİYÛÛ\[OX\Ş[˜Ê
OOÂˆYŠXÛÛ\[Q›Ü›K˜ÛÛ\[WÛ˜[YKš[J
J^ÜÙ]\œ›ÜŠ¶a¶)öaH6-6,vªv*ˆ6)öa6,¶)öavã6)ö,ö*ˆŠNÜ™]\›ßBˆÙ]\ŞJYJNÜÙ]ÛÛ\[S›İXÙJˆŠNÂˆ^ÂˆÛÛœİ™\İ[X]ØZ]ÑS‘
”ÔÕ‹‹ØYZ[‹ÜİXœØÜš\[Û‹Xİ\İÛY\œÈ‹ÛÛ\[Q›Ü›JNÂˆÛÛœİÛÛ\[šY\Ó™^X]ØZ]ÑU
‹ØYZ[‹ÜİXœØÜš\[Û‹Xİ\İÛY\œÈŠNÂˆÙ]ÛÛ\[šY\ÊÛÛ\[šY\Ó™^×JNÂˆÙ]˜Y
™]OŠË‹‹œ™]‹ÛÛ\[WÚY”İš[™Ê™\İ[šY
_JJNÂˆÙ]ÛÛ\[Q›Ü›JØÛÛ\[WÛ˜[YNˆˆ‹˜][Û˜[ÚYˆˆ‹XÛÛ›ÛZX×ØÛÙNˆˆ‹Û™Nˆˆ‹Y™\ÜÎˆˆŸJNÂˆÙ]\œ›ÜŠˆŠNÂˆÙ]ÛÛ\[S›İXÙJ™\İ[™^\İ[™ÏÈ¶)öã6aˆ6-6,vªv*ˆ6`¶*6a6)öbÈ6*ö*6*ˆ6-6+öaÈ6*6b6+È6b6)ö,ˆ6`vaö,v,ö*ˆ6avb6+6b6+È6)öa¶*¶+¶)ö*6-6+Ëˆˆ¶-6,vªv*ˆ6+6+öã6+È6*ö*6*ˆ6b6*6,v)öã6-v+öb6,H6`v)öªv*¶b6,H6)öa¶*¶+¶)ö*6-6+ËˆŠNÂˆXØ]Ú
J^ÜÙ]\œ›ÜŠK›Y\ÜØYÙ_¶*ö*6*ˆ6-6,vªv*ˆ6a¶)öavb6`v`ˆ6*6b6+ÈŠNßBˆš[˜[^ÜÙ]\ŞJ˜[ÙJNßBˆNÂˆÛÛœİÜ™X]R[›ÚXÙOX\Ş[˜Ê
OOÂˆÙ]\ŞJYJNÂˆ^ÂˆÛÛœİ^[ØY^Ë‹‹™˜YÛÛ\[WÚY“[X™\Š˜Y˜ÛÛ\[WÚY
KÚYÛ™\—ÚY™˜YœÚYÛ™\—ÚYÓ[X™\Š˜YœÚYÛ™\—ÚY
N›[][\Î™˜Yš][\Ë›X\
OŠÂˆ]N”İš[™Ê]JKš[J
K]X[]N“[X™\Šœ]X[]JK[š]ÜšXÙWÜšX[“[X™\Š[š]ÜšXÙWÜšX[
BˆJJ_NÂˆYŠ\^[ØY˜ÛÛ\[WÚY\^[ØYš][\Ë™]™\JO]I‰œ]X[]OŒ	‰[š]ÜšXÙWÜšX[L
J]›İÈ™]È\œ›ÜŠ¶-6,vªv*ˆ6b6)ö`¶a6)öaH6`v)öªv*¶b6,H6,v)È6*¶ªvavã6a6ªva¶ã6+ËˆŠNÂˆÛÛœİÜ™X]YX]ØZ]ÑS‘
”ÔÕ‹‹ØYZ[‹ÜİXœØÜš\[Û‹Z[›ÚXÙ\È‹^[ØY
NÂˆ]ØZ]™Yœ™\Ú

NÂˆÙ]Xİ]™R[›ÚXÙJ[
NÂˆÙ]\œ›ÜŠˆŠNÂˆ[\
¶`v)öªv*¶b6,HŠØÜ™X]Yš[›ÚXÙWÛ[X™\ŠÈˆ6-v)ö+ö,H6-6+ËˆŠNÂˆXØ]Ú
J^ÜÙ]\œ›ÜŠK›Y\ÜØYÙ_¶-v+öb6,H6`v)öªv*¶b6,H6a¶)öavb6`v`ˆ6*6b6+ÈŠNßBˆš[˜[^ÜÙ]\ŞJ˜[ÙJNßBˆNÂˆÛÛœİÙ]İ]\ÏX\Ş[˜Ê[›ÚXÙKİ]\ÊOOÂˆYŠXÛÛ™š\›J¶*¶.¶ã6ã6,H6b6-¶.vã6*ˆ6`v)öªv*¶b6,HŠÚ[›ÚXÙKš[›ÚXÙWÛ[X™\ŠÈˆ6*6aÈŠÊİ]\ÏOOHœZYÈ¶o¶,v+ö)ö+¶*¸ #6-6+öaÈˆ¶*6)ö-öa8 #6-6+öaÈŠJÈˆ6)öa¶+6)öaH6-6b6+ö'ÈŠJ\™]\›Âˆ]^[Y[Ü™Y™\™[˜ÙOHˆÂˆYŠİ]\ÏOOHœZYŠ^ØÛÛœİ™Y™\™[˜ÙO\›Û\
¶-6av)ö,vaÈ6o¶ã6«öã6,vã6o¶,v+ö)ö+¶*ˆ
6)ö+¶*¶ã6)ö,vã
Nˆ‹ˆŠNÚYŠ™Y™\™[˜ÙOOO[[
\™]\›Ü^[Y[Ü™Y™\™[˜ÙO\™Y™\™[˜ÙNßBˆÙ]\ŞJYJNÂˆ^Ø]ØZ]ÑS‘
”ÔÕ‹‹ØYZ[‹ÜİXœØÜš\[Û‹Z[›ÚXÙ\ËÈŠÚ[›ÚXÙKšY
È‹Üİ]\È‹Üİ]\Ë^[Y[Ü™Y™\™[˜Ù_JNØ]ØZ]™Yœ™\Ú

NÜÙ]\œ›ÜŠˆŠNßBˆØ]Ú
J^ÜÙ]\œ›ÜŠK›Y\ÜØYÙ_¶*¶.¶ã6ã6,H6b6-¶.vã6*ˆ6a¶)öavb6`v`ˆ6*6b6+ÈŠNßBˆš[˜[^ÜÙ]\ŞJ˜[ÙJNßBˆNÂˆÛÛœİÛX[”š[\ÏO”İš[™ÊÏÏÈˆŠKœ™\XÙJÖÌNWKÙËOˆ¶ì6ìvì¶ìöí6íví¶íöî6îH–Ó[X™\Š
WJKœ™\XÙJÖÉˆ‰×KÙËÏOŠÈ‰ˆˆ‰˜[\È‹ˆ‰›È‹ˆˆ‰™İÈ‹	È‰Îˆ‰œ][İÈ‹‰Èˆ‰ˆÌÎNÈŸVØ×JJNÂˆÛÛœİš[[›ÚXÙOZ[›ÚXÙOOÂˆYŠ[›ÚXÙUXOOH™š[ÈŠ^Âˆ][İ^Ú[XZ[š[Ò[›ÚXÙR[
[›ÚXÙKÙ[\ŠNßXØ]Ú
Ê^ÜÙ]\œ›ÜŠ¶)ö-öa6)ö.v)ö*ˆ6)öã6aˆ6`v)öªv*¶b6,H6*6,v)öã6¡¶)öoˆ6av.v*¶*6,H6a¶ã6,ö*‹ˆŠNÜ™]\›ßBˆÛÛœİÜ\]Ú[™İË›Ü[Šˆ‹—Ø›[šÈŠNÚYŠ\Ü\
^ÜÙ]\œ›ÜŠ¶av,vb6,v«ö,H6o¶a¶+6,vaÈ6¡¶)öoˆ6,v)È6av,ö+öb6+È6ªv,v+öaÈ6)ö,ö*‹ˆŠNÜ™]\›ßBˆÜ\™Øİ[Y[›Ü[Š
NÜÜ\™Øİ[Y[Üš]J[
NÜÜ\™Øİ[Y[˜ÛÜÙJ
NÜÜ\™›Øİ\Ê
NÜ™]\›ÂˆBˆÛÛœİÛÛ\[O]\[Ùˆ[›ÚXÙK˜ÛÛ\[WÜÛ˜\ÚİOOHœİš[™ÈÒ”ÓÓ‹œ\œÙJ[›ÚXÙK˜ÛÛ\[WÜÛ˜\Úİ
Nš[›ÚXÙK˜ÛÛ\[WÜÛ˜\ÚİÂˆÛÛœİ][\Ï]\[Ùˆ[›ÚXÙK›[™WÚ][\ÏOOHœİš[™ÈÒ”ÓÓ‹œ\œÙJ[›ÚXÙK›[™WÚ][\ÊNš[›ÚXÙK›[™WÚ][\ÎÂˆÛÛœİ›İÜÏJ\œ˜^Kš\Ğ\œ˜^J][\ÊOÚ][\Î–×JK›X\

JOO‰Ï‰ÊÊJÌJJÉÏİ‰ÊØÛX[”š[
]JJÉÏİ‰ÊØÛX[”š[
œ]X[]JJÉÏİ‰ÊØÛX[”š[
[X™\Š[š]ÜšXÙWÜšX[
KÓØØ[Tİš[™Ê™˜KRTˆŠJJÉÏİ‰ÊØÛX[”š[
[X™\Šİ[ÜšX[
KÓØØ[Tİš[™Ê™˜KRTˆŠJJÉÏİİ‰ÊKš›Ú[ŠˆŠNÂˆÛÛœİ[IÏYØİ\H[[[™ÏH™˜Hˆ\HœXYY]HÚ\œÙ]H•U‹N]O¶`v)öªv*¶b6,H	ÊØÛX[”š[
[›ÚXÙKš[›ÚXÙWÛ[X™\ŠJÉÏİ]Oİ[O˜›Ù^Ù›ÛY˜[Z[N•ZÛXK\šX[Ø[œË\Ù\šYÛX\™Ú[ŒÍ\ØÛÛÜˆÌMÌÙŒÌÙ\™Xİ[ÛœZ^Ø›Ü™\‹X›İÛNŒÜÛÛYÌØMYÜY[™ËX›İÛNŒM]X›^Ø›Ü™\‹XÛÛ\ÙN˜ÛÛ\ÙNİÚYŒL	NÛX\™Ú[ŒŒœ]Ø›Ü™\Œ\ÛÛYØ˜ØØXÍÜY[™ÎŒLİ^X[YÛœšYÚ]Ø˜XÚÙÜ›İ[™ˆÙMŒ™XßKİ[Şİ^X[YÛ›YÛ[™KZZYÚŒŸK››İ^ØÛÛÜˆÍMM_HYYXHš[Ø]ÛÙ\Ü^N››Û™__OÜİ[OÚXY›ÙOO¶`v)öªv*¶b6,H6`v,vb6-6)ö-6*¶,v)öªH6,ö)öav)öa¶aÈ6+¶-öã6)ö,OÚO¶-6av)ö,vaÎØˆ	ÊØÛX[”š[
[›ÚXÙKš[›ÚXÙWÛ[X™\ŠJÉøà ¶*¶)ö,vã6+ˆ6-v+öb6,NØˆ	ÊØÛX[”š[
[›ÚXÙKš\ÜİYYÙ]JJÉøà ¶,ö,v,v,öã6+ÎØˆ	ÊØÛX[”š[
[›ÚXÙK™YWÙ]_¸ %ŠJÉÏÜ¶+¶,vã6+ö)ö,NØˆ	ÊØÛX[”š[
ÛÛ\[K˜ÛÛ\[WÛ˜[YJJÉøà ¶-6a¶)ö,öaÈ6ava6ãØˆ	ÊØÛX[”š[
ÛÛ\[K›˜][Û˜[ÚY¸ %ŠJÉøà ¶ªv+È6)ö`¶*¶-v)ö+öãØˆ	ÊØÛX[”š[
ÛÛ\[K™XÛÛ›ÛZX×ØÛÙ_¸ %ŠJÉÏÜ¶*¶a6`vaØˆ	ÊØÛX[”š[
ÛÛ\[KœÛ™_¸ %ŠJÉøà ¶a¶-6)öa¶ãØˆ	ÊØÛX[”š[
ÛÛ\[K˜Y™\Üß¸ %ŠJÉÏÜX›OXY¶,v+öã6`Oİ¶-6,v+H6+¶+öav)ö*ˆ6)ö-6*¶,v)öªOİ¶*¶.v+ö)ö+Ïİ¶av*6a6.ˆ6b6)ö+v+È
6,vã6)öa
Oİ¶+6av.H
6,vã6)öa
OİİİXY›ÙO‰ÊÜ›İÜÊÉÏİ›ÙOİX›O]ˆÛ\ÜÏHİ[È¶+6av.Nˆ	ÊÓ[X™\Š[›ÚXÙKœİXİ[ÜšX[
KÓØØ[Tİš[™Ê™˜KRTˆŠJÉÈ6,vã6)öaœ¶*¶+¶`vã6`Nˆ	ÊÓ[X™\Š[›ÚXÙK™\ØÛİ[ÜšX[
KÓØØ[Tİš[™Ê™˜KRTˆŠJÉÈ6,vã6)öaœ¶av)öa6ã6)ö*ˆ
	ÊØÛX[”š[
[›ÚXÙK^Ü\˜Ù[
JÉöjŠNˆ	ÊÓ[X™\Š[›ÚXÙK^ÜšX[
KÓØØ[Tİš[™Ê™˜KRTˆŠJÉÈ6,vã6)öa¶av*6a6.ˆ6`¶)ö*6a6o¶,v+ö)ö+¶*ˆ	ÊÓ[X™\Š[›ÚXÙKİ[ÜšX[
KÓØØ[Tİš[™Ê™˜KRTˆŠJÉÈ6,vã6)öaÚÙ]Û\ÜÏH››İH‰ÊØÛX[”š[
[›ÚXÙK™\ØÜš\[ÛŸˆŠJÉÏÜÛ\ÜÏH››İH¶)öã6aˆ6,öa¶+È6`v)öªv*¶b6,H6`v,vb6-6+ö)ö+¶a6ã6)ö,ö*ˆ6b6*6aø #6av.va¶)öã6*ö*6*ˆ6+ö,H6,ö)öav)öa¶aÈ6av)6+öã6)öaˆ6ã6)È6-v+öb6,H6-vb6,v*¶+v,ö)ö*6)öa6ªv*¶,vb6a¶ã6ªvã6av)öa6ã6)ö*¶ã6a¶ã6,ö*‹Ü]ÛˆÛ˜ÛXÚÏHÚ[™İËœš[

H¶¡¶)öoˆ6`v)öªv*¶b6,OØ]ÛØ›ÙOÚ[‰ÎÂˆÛÛœİÜ\]Ú[™İË›Ü[Šˆ‹—Ø›[šÈŠNÂˆYŠ\Ü\
^Ø[\
¶av,vb6,v«ö,H6o¶a¶+6,vaÈ6¡¶)öoˆ6,v)È6av,ö+öb6+È6ªv,v+öaÈ6)ö,ö*‹ˆŠNÜ™]\›ßBˆÜ\™Øİ[Y[›Ü[Š
NÜÜ\™Øİ[Y[Üš]J[
NÜÜ\™Øİ[Y[˜ÛÜÙJ
NÜÜ\™›Øİ\Ê
NÂˆNÂˆÛÛœİ[œJX™[˜[YKÛÚ[™ÙK\OH^ŠOOX™[İ[O^ŞÙ\Ü^Nˆ™ÜšY‹Ø\Z[•ÚYŒMŒ›^ˆŒHHMÌŸ_OÜ[ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒLŸ_OÛX™[OÜÜ[[œ]Û\ÜÓ˜[YOHš[œ]ˆ\O^İ\_H˜[YO^İ˜[YOÏÈˆŸHÛÚ[™ÙO^ÙOO›ÛÚ[™ÙJK\™Ù]˜[YJ_KÏÛX™[ÂˆÛÛœİİ]\Ñ˜O^İ[œZYˆ¶o¶,v+ö)ö+¶*¸ #6a¶-6+öaÈ‹ZYˆ¶o¶,v+ö)ö+¶*¸ #6-6+öaÈ‹Ø[˜Ù[Yˆ¶*6)ö-öa8 #6-6+öaÈŸNÂˆ™]\›ˆ]ˆÛ\ÜÓ˜[YOH˜YZ[‹]ÛÜšÜÜXÙK\YÙHİXœØÜš\[Û‹Z[›ÚXÙK\YÙHˆİ[O^ŞÙ\™Xİ[ÛˆœŸ_O‚ˆ]ˆÛ\ÜÓ˜[YOHœ[™[]ˆ›ÛOH™Ü›İ\ˆ\šXK[X™[H¶`¶)öa6*6-v+öb6,H6`v)öªv*¶b6,HˆÛ\ÜÓ˜[YOHœ›İÈ[›ÚXÙKY›Ü›X]\İÚ]Úˆİ[O^ŞÙØ\ŒL›^Ü˜\ˆÜ˜\Ÿ_O]Ûˆ\OH˜]Ûˆˆ\šXK\™\ÜÙY^Ú[›ÚXÙUXOOHœİ[™\™ŸHÛ\ÜÓ˜[YO^Ú[›ÚXÙUXOOHœİ[™\™È˜ˆˆ˜ˆÈŸHÛÛXÚÏ^Ê
OOœÙ][›ÚXÙUXŠœİ[™\™Š_O¶`v)öªv*¶b6,H6av.vavb6a6ãØ]Û]Ûˆ\OH˜]Ûˆˆ\šXK\™\ÜÙY^Ú[›ÚXÙUXOOH™š[ÈŸHÛ\ÜÓ˜[YO^Ú[›ÚXÙUXOOH™š[ÈÈ˜ˆˆ˜ˆÈŸHÛÛXÚÏ^Ê
OOœÙ][›ÚXÙUXŠ™š[ÈŠ_O¶`v)öªv*¶b6,H6*6)È6`¶)öa6*6`vã6a¶*¶bØ]ÛÙ]‚ˆÚ[›ÚXÙUXOOH™š[È‰‰]ˆİ[O^ŞÛX\™Ú[•ÜŒM_O¶av-6+¶-v)ö*ˆ6`v,vb6-6a¶+öaÈ6+ö,H6`¶)öa6*6`vã6a¶*¶bÚÛ\ÜÓ˜[YOH›]]Y¶av-6+¶-v)ö*ˆ6`v,vb6-6a¶+öaÈ6`v`¶-È6+ö,H6)öã6aˆ6av,vb6,v«ö,H6,6+¶ã6,vaÈ6avã8 #6-6b6a¶+Ëˆ6)ö-öa6)ö.v)ö*ˆ6+v`¶ã6`¶ã6ã6)È6+v`¶b6`¶ã6,v)È6av-ö)ö*6`ˆ6av+ö)ö,vªH6+¶b6+È6b6)ö,v+È6ªva¶ã6+ö&È6+¶)öa¶aø #6aö)öã6+¶)öa6ã6+ö,H6¡¶)öoˆ6+¶)öa6ã6avã8 #6av)öa¶a¶+ËÜ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\K›^Ü˜\ˆÜ˜\Ÿ_OÖÖÈ›˜[YH‹¶a¶)öaH6-6+¶-H6+v`¶ã6`¶ãö+v`¶b6`¶ã—KÈ™XÛÛ›ÛZX×ØÛÙH‹¶-6av)ö,vaÈ6)ö`¶*¶-v)ö+öã—KÈœ™YÚ\İ˜][Û—Û[X™\ˆ‹¶-6av)ö,vaÈ6*ö*6*ˆ—KÈ›˜][Û˜[ÚY‹¶-6a¶)ö,öaÈ6ava6ã—KÈœÜİ[ØÛÙH‹¶ªv+öo¶,ö*¶ã—KÈœ›İš[˜ÙH‹¶)ö,ö*¶)öaˆ—KÈ˜Ú]H‹¶-6aö,H—KÈœÛ™H‹¶-6av)ö,vaÈ6*¶a6`vaˆ—KÈ˜Y™\ÜÈ‹¶a¶-6)öa¶ã6ªv)öava—WK›X\

ÚÙ^K]WJOOX™[Ù^O^ÚÙ^_Hİ[O^ŞÙ\Ü^Nˆ™ÜšY‹Ø\›^ˆŒHHNLŸ_OÜ[ˆÛ\ÜÓ˜[YOH›]]Yİ]_OÜÜ[[œ]Û\ÜÓ˜[YOHš[œ]ˆ˜[YO^ÜÙ[\–ÚÙ^W_ˆŸHÛÚ[™ÙO^ÙOO\]TÙ[\ŠÙ^KK\™Ù]˜[YJ_KÏÛX™[Š_OÙ]Û\ÜÓ˜[YOH›]]Yˆİ[O^ŞÛX\™Ú[•ÜŒL_O¶*6,v)öã6¡¶)öo¶#6)ö,ˆ6+öªvavaÈ0ªöa¶av)öã6-6b6¡¶)öo°®È6ªva¶)ö,H6aö,H6`v)öªv*¶b6,H6+ö,H6o¶)öã6ã6aˆ6-v`v+vaÈ6)ö,ö*¶`v)ö+öaÈ6ªva¶ã6+ö&È6)öa¶+ö)ö,¶aöe6ªv)ö.¶,M6b6+6aö*ˆ6)ö`v`¶ã6)ö,ö*‹ÜÙ]ŸBˆÙ]‚ˆ]ˆÛ\ÜÓ˜[YOHœ[™[Ï¶-v+öb6,H6`v)öªv*¶b6,H6`v,vb6-6)ö-6*¶,v)öªH6+¶-öã6)ö,OÚÏ‚ˆÛ\ÜÓ˜[YOH›]]Y¶av*6)öa6.ˆ6*6,H6+v,ö*6,vã6)öa6)ö,ö*‹ˆ6av)öa6ã6)ö*ˆ6b6*¶+¶`vã6`H6*¶a¶aö)È6av-ö)ö*6`ˆ6av`¶)ö+öã6,vã6av+v)ö,ö*6aÈ6avã8 #6-6b6+È6ªvaÈ6+ö,H6`v)öªv*¶b6,H6b6)ö,v+È6ªv,v+öaø #6)öã6+ËÜ‚ˆÙ\œ›Ü‰‰›ÛOH˜[\ˆİ[O^ŞØÛÛÜˆ˜\ŠKY[™Ù\ŠHŸ_OÙ\œ›ÜŸOÜŸBˆØÛÛ\[S›İXÙI‰›ÛOHœİ]\Èˆİ[O^ŞØÛÛÜˆ˜\ŠK[ÚËÌMÙLŠHŸ_OØÛÛ\[S›İXÙ_OÜŸBˆ¶*ö*6*ˆ6-6,vªv*ˆ6-ö,v`H6`¶,v)ö,v+ö)ö+ÏÚ‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\K›^Ü˜\ˆÜ˜\Ÿ_O‚ˆÚ[œ
¶a¶)öaH6-6,vªv*ˆ‹ÛÛ\[Q›Ü›K˜ÛÛ\[WÛ˜[YKOœÙ]ÛÛ\[Q›Ü›JË‹‹˜ÛÛ\[Q›Ü›KÛÛ\[WÛ˜[YNŸJJ_BˆÚ[œ
¶-6a¶)ö,öaÈ6ava6ã‹ÛÛ\[Q›Ü›K›˜][Û˜[ÚYOœÙ]ÛÛ\[Q›Ü›JË‹‹˜ÛÛ\[Q›Ü›K˜][Û˜[ÚYŸJJ_BˆÚ[œ
¶ªv+È6)ö`¶*¶-v)ö+öã‹ÛÛ\[Q›Ü›K™XÛÛ›ÛZX×ØÛÙKOœÙ]ÛÛ\[Q›Ü›JË‹‹˜ÛÛ\[Q›Ü›KXÛÛ›ÛZX×ØÛÙNŸJJ_BˆÚ[œ
¶*¶a6`vaˆ‹ÛÛ\[Q›Ü›KœÛ™KOœÙ]ÛÛ\[Q›Ü›JË‹‹˜ÛÛ\[Q›Ü›KÛ™NŸJJ_BˆÚ[œ
¶a¶-6)öa¶ã‹ÛÛ\[Q›Ü›K˜Y™\ÜËOœÙ]ÛÛ\[Q›Ü›JË‹‹˜ÛÛ\[Q›Ü›KY™\ÜÎŸJJ_BˆÙ]‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆİ[O^ŞÛX\™Ú[•ÜŒL_H\ØX›Y^Ø\Ş_HÛÛXÚÏ^ØYÛÛ\[_O¶*ö*6*ˆ6-6,vªv*ˆ6+6+öã6+ÏØ]Û‚ˆÙ]‚ˆ]ˆÛ\ÜÓ˜[YOHœ[™[¶`v)öªv*¶b6,H6+6+öã6+ÏÚ‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\K›^Ü˜\ˆÜ˜\Ÿ_O‚ˆX™[İ[O^ŞÛZ[•ÚYŒŒŒ›^Œ__O¶-6,vªv*ˆ6+¶,vã6+ö)ö,OÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆİ[O^ŞİÚYˆŒL	HŸ_H˜[YO^Ù˜Y˜ÛÛ\[WÚYHÛÚ[™ÙO^ÙOOœÙ]˜Y
Ë‹‹™˜YÛÛ\[WÚY™K\™Ù]˜[Y_J_O‚ˆÜ[Ûˆ˜[YOHˆ¶)öa¶*¶+¶)ö*6-6,vªv*ÛÜ[ÛØÛÛ\[šY\Ë™š[\ŠÏO˜Ëš\×ØXİ]™OOLJK›X\
ÏOÜ[ÛˆÙ^O^ØËšYH˜[YO^ØËšYOØË˜ÛÛ\[WÛ˜[Y_OÛÜ[ÛŠ_BˆÜÙ[XİÛX™[‚ˆÚ[œ
¶*¶)ö,vã6+ˆ6-v+öb6,H
6ìví6ì6íKvì6îvì6íJH‹˜Yš\ÜİYYÙ]KOœÙ]˜Y
Ë‹‹™˜Y\ÜİYYÙ]NŸJJ_BˆÚ[œ
¶,ö,v,v,öã6+È
6)ö+¶*¶ã6)ö,vã
H‹˜Y™YWÙ]KOœÙ]˜Y
Ë‹‹™˜YYWÙ]NŸJJ_BˆÙ]‚ˆ]ˆİ[O^ŞÛX\™Ú[•ÜŒMY[™ÎŒL‹›Ü™\ˆŒ\ÛÛY˜\ŠK[[™JH‹›Ü™\”˜Y]\ÎŒLŸ_O‚ˆ¶avaö,H6b6)öav-¶)öã6`v,vb6-6a¶+öaÏÚ‚ˆÛ\ÜÓ˜[YOH›]]Y¶-6+¶-H6)öa¶*¶+¶)ö*8 #6-6+öaÈ6aöav,v)öaÈ6*6)È6,öav*ˆ6)öb6+ö,H6`v)öªv*¶b6,H6,6+¶ã6,vaÈ6avã8 #6-6b6+ö&È6b6ã6,v)öã6-6*6.v+öã6av-6+¶-v)ö*¶#6`v)öªv*¶b6,vaö)öã6`¶*6a6ã6,v)È6*¶.¶ã6ã6,H6a¶avã8 #6+öaö+ËÜ‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\K›^Ü˜\ˆÜ˜\‹[YÛ’][\Îˆ™[™Ÿ_O‚ˆX™[İ[O^ŞÙ›^ˆŒHHŒŒŸ_O¶)öa¶*¶+¶)ö*6)öav-¶)öªva¶a¶+öaÏÙ[XİÛ\ÜÓ˜[YOHš[œ]ˆİ[O^ŞİÚYˆŒL	HŸ_H˜[YO^Ù˜YœÚYÛ™\—ÚYHÛÚ[™ÙO^ÙOOœÙ]˜Y
Ë‹‹™˜YÚYÛ™\—ÚY™K\™Ù]˜[Y_J_OÜ[Ûˆ˜[YOHˆ¶*6+öb6aˆ6a¶)öaH6)öav-¶)öªva¶a¶+öaÏÛÜ[ÛÜÚYÛ™\œË›X\
ÏOÜ[ÛˆÙ^O^ÜËšYH˜[YO^ÜËšYOÜË™[Û˜[Y_^ÜËš›Ø—İ]OÈˆ0­ÈŠÜËš›Ø—İ]NˆˆŸOÛÜ[ÛŠ_OÜÙ[XİÛX™[‚ˆ]Ûˆ\OH˜]ÛˆˆÛ\ÜÓ˜[YOH˜ˆÈˆ\ØX›Y^ÈY˜YœÚYÛ™\—ÚYHÛÛXÚÏ^Ê
OOØÛÛœİÏ\ÚYÛ™\œË™š[™
ÏO”İš[™ÊËšY
OOOTİš[™Ê˜YœÚYÛ™\—ÚY
JNÚYŠÊ\Ù]ÚYÛ™\‘›Ü›JÚY”İš[™ÊËšY
K[Û˜[YNœË™[Û˜[YK›Ø—İ]NœËš›Ø—İ]_ˆ‹ÚYÛ˜]\™WÙ]NœËœÚYÛ˜]\™WÙ]_ˆŸJNß_O¶b6ã6,v)öã6-6-6+¶-H6)öa¶*¶+¶)ö*8 #6-6+öaÏØ]Û‚ˆÙ]‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\KX\™Ú[•ÜŒL›^Ü˜\ˆÜ˜\‹[YÛ’][\Îˆ™[™Ÿ_O‚ˆÚ[œ
¶a¶)öaH6b6a¶)öaH6+¶)öa¶b6)ö+ö«öã6)öav-¶)öªva¶a¶+öaÈ‹ÚYÛ™\‘›Ü›K™[Û˜[YKOœÙ]ÚYÛ™\‘›Ü›JË‹‹œÚYÛ™\‘›Ü›K[Û˜[YNŸJJ_BˆÚ[œ
¶,öav*ˆÈ6.va¶b6)öaˆ6,ö)ö,¶av)öa¶ã‹ÚYÛ™\‘›Ü›Kš›Ø—İ]KOœÙ]ÚYÛ™\‘›Ü›JË‹‹œÚYÛ™\‘›Ü›K›Ø—İ]NŸJJ_Bˆ]Ûˆ\OH˜]ÛˆˆÛ\ÜÓ˜[YOH˜ˆˆ\ØX›Y^Ø\Ş_HÛÛXÚÏ^ÜØ]™TÚYÛ™\ŸOÜÚYÛ™\‘›Ü›KšYÈ¶,6+¶ã6,vaÈ6b6ã6,v)öã6-ˆ¶)ö`v,¶b6+öaˆ6)öav-¶)öªva¶a¶+öaÈŸOØ]Û‚ˆÜÚYÛ™\‘›Ü›KšY	‰]Ûˆ\OH˜]ÛˆˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ê
OOœÙ]ÚYÛ™\‘›Ü›JÚYˆˆ‹[Û˜[YNˆˆ‹›Ø—İ]Nˆˆ‹ÚYÛ˜]\™WÙ]NˆˆŸJ_O¶)öa¶-v,v)ö`OØ]ÛŸBˆÙ]‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\ŒMX\™Ú[•ÜŒM›^Ü˜\ˆÜ˜\‹[YÛ’][\Îˆ˜Ù[\ˆŸ_O‚ˆ]ˆİ[O^ŞİÚYŒMÌZ[’ZYÚŒLK˜XÚÙÜ›İ[™ˆˆÙ™™ˆ‹›Ü™\ˆŒ\ÛÛY˜\ŠK[[™JH‹›Ü™\”˜Y]\ÎŒLY[™Î^[YÛˆ˜Ù[\ˆŸ_O[YÈÜ˜Ï^ÜÚYÛ™\‘›Ü›KœÚYÛ˜]\™WÙ]_
ÚYÛ™\œË™š[™
ÏO”İš[™ÊËšY
OOOTİš[™Ê˜YœÚYÛ™\—ÚY
JOËœÚYÛ˜]\™WÙ]J_‹Ø\ÜÙ]ËÚ[›ÚXÙ\ËÜØ[\K\ÚYÛ˜]\™KšœÈŸH[H¶o¶ã6-8 #6a¶av)öã6-6*¶-vb6ã6,H6)öav-¶)öã6`v,vb6-6a¶+öaÈˆİ[O^ŞÛX^ÚYˆŒL	H‹ZYÚKØš™Xİš]ˆ˜ÛÛZ[ˆŸ_KÏ]ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒL__O¶o¶ã6-8 #6a¶av)öã6-6)öav-¶)ÏÙ]Ù]‚ˆ]ˆİ[O^ŞÙ\Ü^Nˆ™ÜšY‹Ø\›^ˆŒHHŒŸ_O‚ˆX™[İ[O^ŞÙ\Ü^Nˆ™ÜšY‹Ø\__O¶*6)ö,v«ö,6)ö,vã6*¶-vb6ã6,H6)öav-¶)öã6-6+¶-OØ[œ]Û\ÜÓ˜[YOHš[œ]ˆ\OH™š[HˆXØÙ\Hš[XYÙKÜ™Ë[XYÙKÚœYË[XYÙKİÙXœˆ\šXK[X™[H¶)öa¶*¶+¶)ö*6*¶-vb6ã6,H6)öav-¶)ÈˆÛÚ[™ÙO^ÙOO\ØYÚYÛ™\”ÚYÛ˜]\™JK\™Ù]™š[\ÏË–ÌJ_KÏÛX™[‚ˆÜ[ˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÙ›ÛÚ^™NŒLŸ_O¶*¶-vb6ã6,H6)ö+¶*¶-v)ö-vã6o¶,È6)ö,ˆ0ªö)ö`v,¶b6+öaˆ6)öav-¶)öªva¶a¶+öağ®È6ã6)È0ªö,6+¶ã6,vaÈ6b6ã6,v)öã6-0®È6*ö*6*ˆ6avã8 #6-6b6+Ëˆ6+ö,H6-vb6,v*ˆ6a¶+ö)ö-6*¶aˆ6*¶-vb6ã6,H6)ö+¶*¶-v)ö-vã6#6a¶avb6a¶aÈ6)ö,v,ö)öa6ã6)ö,ö*¶`v)ö+öaÈ6avã8 #6-6b6+ËÜÜ[‚ˆÜÚYÛ™\‘›Ü›KœÚYÛ˜]\™WÙ]I‰]Ûˆ\OH˜]ÛˆˆÛ\ÜÓ˜[YOH˜ˆÈˆİ[O^ŞÚ\İYTÙ[ˆœİ\Ÿ_HÛÛXÚÏ^Ê
OOœÙ]ÚYÛ™\‘›Ü›J™]OŠË‹‹œ™]‹ÚYÛ˜]\™WÙ]NˆˆŸJJ_O¶+v,6`H6*¶-vb6ã6,H6)ö+¶*¶-v)ö-vãØ]ÛŸBˆX™[İ[O^ŞÙ\Ü^Nˆ™›^‹Ø\[YÛ’][\Îˆ˜Ù[\ˆŸ_O[œ]\OH˜ÚXÚØ›ŞˆÚXÚÙY^Ù˜Yš[˜ÛYWÜÚYÛ˜]\™WÚ[XYÙ_HÛÚ[™ÙO^ÙOOœÙ]˜Y
™]OŠË‹‹œ™]‹[˜ÛYWÜÚYÛ˜]\™WÚ[XYÙN™K\™Ù]˜ÚXÚÙYJJ_KÏÜ[¶+ö,v+6*¶-vb6ã6,H6)öav-¶)È6+ö,H6`¶)öa6*6¡¶)öo¶ã6`vã6a¶*¶bÜÜ[ÛX™[‚ˆÙ]‚ˆÙ]‚ˆÙ]‚ˆ]ˆİ[O^ŞÛİ™\™›İÖˆ˜]]È‹X\™Ú[•ÜŒLŸ_OX›Hİ[O^ŞİÚYˆŒL	HŸ_OXY¶-6,v+H6+¶+öav)ö*İ¶*¶.v+ö)ö+Ïİ¶av*6a6.ˆ6b6)ö+v+È
6,vã6)öa
Oİ¶+6av.H6,v+öã6`Oİ¶.vava6ã6)ö*İİİXY‚ˆ›ÙOÙ˜Yš][\Ë›X\

JOOˆÙ^O^Ú_O[œ]\šXK[X™[^Ø6-6,v+H6+¶+öav)ö*ˆ6,v+öã6`H	ÚJÌ_XHÛ\ÜÓ˜[YOHš[œ]ˆİ[O^ŞÛZ[•ÚYŒŒL_H˜[YO^Ş]_HÛÚ[™ÙO^ÙOO\]R][JK]H‹K\™Ù]˜[YJ_KÏİ‚ˆ[œ]\šXK[X™[^Ø6*¶.v+ö)ö+È6,v+öã6`H	ÚJÌ_XHÛ\ÜÓ˜[YOHš[œ]ˆİ[O^ŞİÚY__H\OH›[X™\ˆˆZ[HŒHˆX^HŒLˆ˜[YO^Şœ]X[]_HÛÚ[™ÙO^ÙOO\]R][JKœ]X[]H‹K\™Ù]˜[YJ_KÏİ‚ˆ[œ]\šXK[X™[^Ø6av*6a6.ˆ6b6)ö+v+È6,v+öã6`H	ÚJÌ_H6*6aÈ6,vã6)öaHÛ\ÜÓ˜[YOHš[œ]ˆİ[O^ŞÛZ[•ÚYŒM_H\OH›[X™\ˆˆZ[HŒˆİ\HŒHˆ˜[YO^Ş[š]ÜšXÙWÜšX[HÛÚ[™ÙO^ÙOO\]R][JK[š]ÜšXÙWÜšX[‹K\™Ù]˜[YJ_KÏİ‚ˆÛ[Û™^JšXÙR][\ÖÚWJ_Oİ]Ûˆ\OH˜]Ûˆˆ\šXK[X™[^Ø6+v,6`H6,v+öã6`H	ÚJÌ_XHÛ\ÜÓ˜[YOH˜ˆÈˆ\ØX›Y^Ù˜Yš][\Ë›[™İOOL_HÛÛXÚÏ^Ê
OOœÙ]˜Y
Ë‹‹™˜Y][\Î™˜Yš][\Ë™š[\Š
ËŠOO›ˆOOZJ_J_O¶+v,6`OØ]ÛİİŠ_Oİ›ÙOİX›OÙ]‚ˆ]Ûˆ\OH˜]ÛˆˆÛ\ÜÓ˜[YOH˜ˆÈˆ\ØX›Y^Ù˜Yš][\Ë›[™İLÌHÛÛXÚÏ^Ê
OOœÙ]˜Y
Ë‹‹™˜Y][\Î–Ë‹‹™˜Yš][\Ëİ]Nˆˆ‹]X[]NŒK[š]ÜšXÙWÜšX[ˆŒŸW_J_O¶)ö`v,¶b6+öaˆ6,v+öã6`OØ]Û‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÛX\™Ú[•ÜŒMØ\K›^Ü˜\ˆÜ˜\Ÿ_O‚ˆÚ[œ
¶*¶+¶`vã6`H
6,vã6)öa
H‹˜Y™\ØÛİ[ÜšX[OœÙ]˜Y
Ë‹‹™˜Y\ØÛİ[ÜšX[ŸJK›[X™\ˆŠ_BˆÚ[œ
¶+ö,v-v+È6av)öa6ã6)ö*ˆ
6+ö,H6-vb6,v*ˆ6-6avb6a
H‹˜Y^Ü\˜Ù[OœÙ]˜Y
Ë‹‹™˜Y^Ü\˜Ù[ŸJK›[X™\ˆŠ_BˆÚ[œ
¶-6,v+H6ã6)È6ã6)ö+ö+ö)ö-6*ˆ‹˜Y™\ØÜš\[Û‹OœÙ]˜Y
Ë‹‹™˜Y\ØÜš\[ÛŸJJ_BˆÙ]‚ˆİ[O^ŞÛ[™RZYÚŒŸ_O¶+6av.H6)ö`¶a6)öaNˆÛ[Û™^JİXİ[
_OØ¸à 6av)öa6ã6)ö*ˆÛ[Û™^J^˜[YJ_OØ¸à 6av*6a6.ˆ6a¶aö)öã6ãˆÛ[Û™^Jš[˜[İ[
_OØÜ‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆ\ØX›Y^Ø\Ş_Y˜Y˜ÛÛ\[WÚYš[˜[İ[HÛÛXÚÏ^ØÜ™X]R[›ÚXÙ_O¶-v+öb6,H6b6*ö*6*ˆ6`v)öªv*¶b6,OØ]Û‚ˆÙ]‚ˆ]ˆÛ\ÜÓ˜[YOHœ[™[]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÚ\İYPÛÛ[ˆœÜXÙKX™]ÙY[ˆ‹Ø\ŒL›^Ü˜\ˆÜ˜\Ÿ_O¶,öb6)ö*6`ˆ6`v)öªv*¶b6,vaö)ÏÚ]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ü™Yœ™\ÚO¸¡®È6*6,vb6,¶,v,ö)öa¶ãØ]ÛÙ]‚ˆX™[¶`vã6a6*¶,H6-6,vªv*¸à Ù[XİÛ\ÜÓ˜[YOHš[œ]ˆ˜[YO^Ùš[\ŸHÛÚ[™ÙO^ÙOOœÙ]š[\ŠK\™Ù]˜[YJ_OÜ[Ûˆ˜[YOHˆ¶aöavaÈ6-6,vªv*¸ #6aö)ÏÛÜ[ÛØÛÛ\[šY\Ë›X\
ÏOÜ[Ûˆ˜[YO^ØËšYHÙ^O^ØËšYOØË˜ÛÛ\[WÛ˜[Y_OÛÜ[ÛŠ_OÜÙ[XİÛX™[‚ˆ]ˆİ[O^ŞÛİ™\™›İÖˆ˜]]ÈŸ_OX›Hİ[O^ŞİÚYˆŒL	HŸ_OXY¶-6av)ö,vaÈ6`v)öªv*¶b6,Oİ¶-6,vªv*İ¶*¶)ö,vã6+İ¶av*6a6.ˆ
6,vã6)öa
Oİ¶b6-¶.vã6*İ¶.vava6ã6)ö*İİİXY‚ˆ›ÙOÚ[›ÚXÙ\Ë™š[\ŠOOˆYš[\Ÿİš[™ÊK˜ÛÛ\[WÚY
OOOYš[\ŠK›X\
OOˆÙ^O^ÚKšYOÚKš[›ÚXÙWÛ[X™\ŸOİÚK˜ÛÛ\[WÛ˜[Y_OİÚKš\ÜİYYÙ]_OİÛ[Û™^JKİ[ÜšX[
_OİÜİ]\Ñ˜VÚKœİ]\×_Kœİ]\ßOİ‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÙØ\K›^Ü˜\ˆÜ˜\Ÿ_O]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆÛÛXÚÏ^Ê
OOœš[[›ÚXÙJJ_O¶a¶av)öã6-6b6¡¶)öoØ]Û‚ˆÚKœİ]\ÏOOH[œZY‰‰]ÛˆÛ\ÜÓ˜[YOH˜ˆˆ\ØX›Y^Ø\Ş_HÛÛXÚÏ^Ê
OOœÙ]İ]\ÊKœZYŠ_O¶*ö*6*ˆ6o¶,v+ö)ö+¶*Ø]Û]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆ\ØX›Y^Ø\Ş_HÛÛXÚÏ^Ê
OOœÙ]İ]\ÊK˜Ø[˜Ù[YŠ_O¶)ö*6-ö)öaØ]ÛÏŸBˆÙ]İİŠ_Oİ›ÙOİX›OÚ[›ÚXÙ\Ë›[™İOOL	‰Û\ÜÓ˜[YOH›]]Y¶aöa¶b6,ˆ6`v)öªv*¶b6,vã6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‹ÜŸOÙ]‚ˆÙ]‚ˆÙ]ÂŸB‚™[˜İ[ÛˆÛÜšĞÛÛ˜XİÔYÙJ
^ÂˆÛÛœİÜ™XYKÙ]™XYWO]\ÙTİ]J˜[ÙJNÂˆ\ÙQY™™Xİ


OOÂˆ]Xİ]™O]YK][\ÏLÂˆÛÛœİ]XÚJ
OOÂˆYŠXXİ]™J\™]\›ÂˆYŠÚ[™İË’Ú]X\•ÛÜšĞÛÛ˜XİÏË›[İ[
^İÚ[™İË’Ú]X\•ÛÜšĞÛÛ˜XİË›[İ[

NÜÙ]™XYJYJNßBˆ[ÙHYŠ][\ÊÊÏLŠ\Ù][Y[İ]
]XÚŒ
NÂˆNÂˆ]XÚ

NÂˆ™]\›Š
OOØXİ]™OY˜[ÙNİÚ[™İË’Ú]X\•ÛÜšĞÛÛ˜XİÏË[›[İ[ËŠ
NßNÂˆK×JNÂˆ™]\›ˆÙXİ[ÛˆÛ\ÜÓ˜[YOHœ[™[YZ[‹]ÛÜšÜÜXÙK\YÙH]ˆYHšÚ]X\‹XÛÛ˜Xİ\YÙH‹ÏÈ\™XYI‰Û\ÜÓ˜[YOH›]]Y¶+ö,H6+v)öa6*6)ö,v«ö,6)ö,vã6)öã6+6)ö+È6b6o¶,vã6a¶*ˆ6`¶,v)ö,v+ö)ö+È6ªv)ö,vã8 )ÜŸOÜÙXİ[ÛÂŸB‚˜ÛÛœİ’QUÔÏ^ÂˆÙ[š[Üš]Nİˆ¶,öa¶b6)ö*ˆ6a¶ã6,vb6aö)È‹XÎˆ¼'äáˆ‹Î”\œÛÛ›™[Ù[š[Üš]_KˆÛİ™\Ù[šY\Îİˆ¶a¶.6)ö,v*ˆ‹XÎˆ¼'äî‹ÎÛİ™\Ù[šY\ßKˆ\Ú›Ø\™İˆ¶+ö)ö-6*6b6,v+È6av+öã6,vã6*ˆ‹XÎˆ¸¥©ˆ‹Î‘\Ú›Ø\™Kˆ™\ÜØÙ[\İˆ¶av,vªv,ˆ6«ö,¶)ö,v-8 #6aö)È‹XÎˆ¼'åàˆ‹Î”™\ÜĞÙ[\ŸKˆX[İˆ¶+ö)ö-6*6b6,v+È6,öa6)öav*ˆ6,ö)öav)öa¶aÈ‹XÎˆ¸¥âH‹Î”Ş\İ[RX[\Ú›Ø\™KˆX\İˆ¶a¶`¶-6aöe6,¶a¶+öaöe6a¶ã6,vb6aö)È‹XÎˆ¸¥ãˆ‹Î“]™SX\Kˆ™\Ù[İˆ¶(¶av)ö,H6a6+v.6aø #6)öã6+v)ö-¶,vã6aˆ6+ö,H6+¶-öb6-È‹XÎˆ¼'éãH‹Î”™\Ù[İ]ßKˆ™\Ù[Ú\İˆ¶a¶avb6+ö)ö,H6,¶a¶+öaöe6,v)öa¶a¶+ö«ö)öaˆ6+v)ö-¶,H‹XÎˆ¼'äâˆ‹Î”™\Ù[Ú\KˆÙ™šXÚX[Îİˆ¶+v-¶b6,H6av,ö)¶b6a6ã6aˆ6+ö,H6+¶-È‹XÎˆ¼'äi‹Î“Ù™šXÚX[ßKˆY\ÜØYÙ\Îİˆ¶o¶ã6)öax #6,v,ö)öa¶ã6*6aÈ6a¶ã6,vb6aö)È‹XÎˆ¸§"H‹Î“Y\ÜØYÙ\ßKˆØ[\\Û\Îİˆ¶*6)ö,v«ö,6)ö,vã6`vã6-6+v`¶b6`¶ã‹XÎˆ¼'ä¬È‹Î”Ø[\TÛ\ĞYZ[ŸKˆİXœØÜš\[Ûš[›ÚXÙ\Îİˆ¶-v+öb6,H6`v)öªv*¶b6,H‹XÎˆ¼'éïˆ‹Î”İXœØÜš\[Û’[›ÚXÙ\ĞYZ[ŸKˆY\ÜÙ[™Ù\˜Ù[\İˆ¶av,vªv,ˆ6)ö,v,ö)öa6,v*6)ö*¸ #6aö)È‹XÎˆ¼'é%ˆ‹Î“Y\ÜÙ[™Ù\Ù[\”[™[KˆÛÛ\[\™\]Y\İÎİˆ¶av+ö)ö,vªH6)ö,v,ö)öa6ã6-6,vªv*ˆ‹XÎˆ¼'äê‹ÎÛÛ\[T™\]Y\İĞYZ[ŸKˆ\Ù\œÎİˆ¶av+öã6,vã6*ˆ6ªv)ö,v*6,v)öaˆ‹XÎˆ¸¦-È‹Î•\Ù\œßKˆ›Û™\Îİˆ¶ava¶-ö`¶aø #6*6a¶+öã6a¶ã6,vb6aö)È‹XÎˆ¸«(H‹Î–›Û™\ßKˆÜ™Îİˆ¶¡¶)ö,v*ˆ6,ö)ö,¶av)öa¶ã‹XÎˆ¸©(ˆ‹Î“Ü™ĞÚ\Kˆš]™\œÎİˆ¶,v)öa¶a¶+ö«ö)öaˆ6b6+¶b6+ö,vb6aö)È‹XÎˆ[YÏˆ‹Î‘š]™\œßKˆš]™\œÙ\šXÙ\™\Üİˆ¶.vava6ªv,v+È6b6*¶,6ªv,v)ö*ˆ6*¶)öªv,öã6,v)öaˆ‹XÎˆ¼'äâ‹Î‘š]™\”Ù\šXÙT™\ÜKˆ[™\Îİˆ¶+¶-öb6-È6*¶)öªv,öã6,v)öa¶ã‹XÎˆ¸¡á‹Î“[™\ßKˆš[Îİˆ¶(¶*6b6a¶av)öaˆ6b6`vã6-8 #6aö)È‹XÎˆ¸ ªˆ‹Îš[ßKˆÛÛ™šYÎİˆ¶*¶,6ªv,v)ö*ˆ6b6¡¶ªx #6a6ã6,ö*ˆ‹XÎˆ¸§#ˆ‹ÎÛÛ™šYßKˆ›Ü›\Îİˆ¶`v,vax #6,ö)ö,ˆ‹XÎˆ¸¥©‹Î‘›Ü›PZ[\ŸKˆÛÜšØÛÛ˜XİÎİˆ¶)öã6+6)ö+È6b6o¶,vã6a¶*ˆ6`¶,v)ö,v+ö)ö+È6ªv)ö,vã‹XÎˆ¼'äá‹Î•ÛÜšĞÛÛ˜XİÔYÙ_Kˆ™\ÜÎİˆ¶«ö,v+ö-6«ö,¶)ö,v-8 #6aö)È‹XÎˆ¸§"H‹Î”™\ÜßKˆ™\Üİˆ¶«ö,¶)ö,v-8 #6«öã6,vã6o¶ã6-6,v`v*¶aÈ‹XÎˆ¼'äâˆ‹Î”™\Ü[™ßKˆ\™œ™\Üİˆ¶«ö,¶)ö,v-6.vava6ªv,v+È6o¶,v,öa¶a‹XÎˆ¼'ãáˆ‹Î”\œÛÛ›™[\™›Ü›X[˜Ù_KˆÙ[˜\™Nİˆ¶,v`v)öaöã6)ö*ˆ6,vb6)ö*6-È6.vavb6avã‹XÎˆ¼'ã H‹Î•Ù[˜\™_Kˆİ[\˜[İˆ¶`v.v)öa6ã6*¸ #6aö)öã6`v,vaöa¶«öã‹XÎˆ¼'ã«H‹Îİ[\˜[Kˆ^Ù[İˆ¶b6,vb6+È6)ö-öa6)ö.v)ö*ˆ
6)öªv,öa
H‹XÎˆ¸©$È‹Î‘^Ù[[\ÜKˆÙÜÎİˆ¶a6)ö«È6`v.v)öa6ã6*¸ #6aö)È‹XÎˆ¸£¦‹Î“ÙÜßKˆ\Ù\˜Xİİˆ¶`v.v)öa6ã6*ˆ6ªv)ö,v*6,v)öaˆ‹XÎˆ¸£ìH‹Î•\Ù\Xİ]š]_KˆÛÛ[Z]Y[Îİˆ¶*¶.vaö+ö)ö*ˆ6)öa¶-¶*6)ö-öã‹XÎˆ¼'äâÈ‹ÎÛÛ[Z]Y[ßKˆ[\š]™\œÎİˆ¶,v)öa¶a¶+ö«ö)öaˆ6avb6`¶*ˆ‹XÎˆ¼'æ¥H‹Î•[\š]™\œÔ[™[Kˆ™\Ù[˜ÙNİˆ¶-v+v*¸ #6,öa¶+6ã6+v-¶b6,H‹XÎˆ¼'äî‹Î”™\Ù[˜ÙPÚXÚÜßKˆÛ\Îİˆ¶)ö,v,ö)öa6o¶ã6)öavªH‹XÎˆ¸§"H‹Î”Û\ÔÙ[™KˆÛ\ÛÙÎİˆ¶*¶)ö,vã6+¶¡¶aöe6o¶ã6)öavªH‹XÎˆ¼'äç‹Î”Û\ÓÙßKˆ][™[˜ÙNİˆ¶+v-¶b6,H6a¶ã6,vb6aö)È‹XÎˆ¼'ådˆ‹Î”İY™][™[˜Ù_KˆÚYÎİˆ¶*¶a¶.6ã6av)ö*ˆ6-6ã6`v*ˆ6ªv)ö,vã‹XÎˆ¼'åäÈ‹Î”ÚYX[˜YÙ\ŸKˆ[Û]ÛÜšÜ™\Üİˆ¶«ö,¶)ö,v-6ªv)ö,vªv,v+È6av)öaö)öa¶aÈ‹XÎˆ¼'äáH‹Î”ÚY™\ÜKˆ]™\Üİˆ¶«ö,¶)ö,v-6*¶,v+ö+È6o¶,v,öa¶a‹XÎˆ¼'ådˆ‹Î][™[˜ÙT™\ÜKˆX]™\™\Üİˆ¶«ö,¶)ö,v-6av,v+¶-vã6o¶,v,öa¶a‹XÎˆ¼'ã-‹Î”\œÛÛ›™[X]™T™\ÜKˆÛÜšÜÛXŞNİˆ¶,öã6)ö,ö*ˆ6ªv)ö,vã‹XÎˆ¼'ää‹Î•ÛÜšÔÛXŞ_Kˆ™\]Y\İÎİˆ¶+ö,v+¶b6)ö,ö*¸ #6aö)öã6o¶,v,öa¶a‹XÎˆ¼'äâÈ‹ÎYZ[”™\]Y\İßKˆİ]YÙ\Îİˆ¶`¶-ö.vã6,öã6,ö*¶aH6a¶b6*6*¸ #6+öaöã‹XÎˆ¸¦å‹Î“İ]YÙT™\ÜKˆZ\ÜÚ[Û™\Ú›Ø\™İˆ¶+ö)ö-6*6b6,v+È6.vava6ã6)ö*ˆ6avã6+ö)öa¶ã‹XÎˆ¼'éëH‹Î“Z\ÜÚ[Û“Ü\˜][ÛœÑ\Ú›Ø\™KˆÚ]Y\Ú›Ø\™İˆ¶+ö)ö-6*6b6,v+È6av+öã6,vã6*¶ã6ªva8 #6-6aö,H‹XÎˆ¼'ãæH‹ÎÚ]SÜ\˜][ÛœÑ\Ú›Ø\™KˆZ\ÜÚ[Û[\]\Îİˆ¶avb6*¶b6,H6av(öavb6,vã6*ˆ8 %6)öa6«öb6aö)È6b6*¶a¶.6ã6av)ö*ˆ‹XÎˆ¼'ã«È‹Î“Z\ÜÚ[Û•[\]\ĞYZ[ŸKˆØÛÜ™Y[™Ú[™Nİˆ¶avb6*¶b6,H6)öav*¶ã6)ö,¶+öaöã‹XÎˆ¼'ãáˆ‹Î”ØÛÜ™Q[™Ú[™PYZ[ŸKˆİ\İÛYšY[Îİˆ¶`vã6a6+öaö)öã6,ö`v)ö,v-6ã‹XÎˆ¼'éêH‹Îİ\İÛQšY[ÓX[˜YÙ\ŸKˆ[™[ÜNİˆ¶)ö`¶a6)öaH6*¶+vb6ã6a6ã‹XÎˆ¼'äéˆ‹Î’[™[ÜPYZ[ŸKˆ\][\Îİˆ¶(¶ã6*¶ax #6aö)öã6)öoˆ6aö,H6,öav*ˆ‹XÎˆ¼'äìH‹Î”›ÛP\][\ÕšY]ßKˆÜ›Ûœİ]\Îİˆ¶o¶)öã6-6,öa6)öav*ˆ6ªv,vb6a¸ #6aö)È‹XÎˆ¸£ìH‹ÎÜ›Û”İ]\ÕšY]ßKˆXİ]™\Ù\ÜÚ[ÛœÎİˆ¶+6a6,ö)ö*ˆ6`v.v)öa6ªv)ö,v*6,v)öaˆ‹XÎˆ¼'å$‹ÎXİ]™TÙ\ÜÚ[ÛœÕšY]ßKˆ˜Y[ØÙ[\İˆ¶av,vªv,ˆ6*6ã8 #6,öã6aH‹XÎˆ¼'äîÈ‹Î”˜Y[ĞÙ[\ŸKˆ™ZXÛX\ÜÙ]Îİˆ¶av)ö-6ã6a¸ #6(¶a6)ö*ˆ6b6b6,ö)öã6a6av(öavb6,vã6*¶ã‹XÎˆ¼'æ¦H‹Î”\œÛÛ›™[™ZXÛP\ÜÙ]ßKˆ™ZXÛXÚXÚÛ\İİˆ¶¡¶ªx #6a6ã6,ö*ˆ6+¶b6+ö,vb6ã6ã6b6avb6*¶b6,vã‹XÎˆ¸¦$H‹Î”\œÛÛ›™[™ZXÛPÚXÚÛ\İŒŸKˆÙ][™ÜÎİˆ¶*¶a¶.6ã6av)ö*ˆ6,ö)öav)öa¶aÈ‹XÎˆ¸¦¦H‹Î”Ù][™ÜßKˆØÚÛÛÙ\šXÙNİˆ¶,ö,vb6ã6,È6av+ö)ö,v,È‹XÎˆœ›İ]H‹Î”ØÚÛÛÙ\šXÙS][˜Ú\ŸKˆØÚÛÛÛÛ\Z[Îİˆ¶-6ªv)öã6)ö*ˆ6,ö,vb6ã6,È6av+ö)ö,v,È‹XÎˆ˜Ú][Y\ÜØYÙH‹Î”ØÚÛÛÛÛ\Z[Ó][˜Ú\ŸKˆÛÛ\Z[Îİˆ¶-6ªv)öã6)ö*ˆ6*¶)öªv,öã6,v)öa¶)öaˆ‹XÎˆ˜Ú][Y\ÜØYÙH‹ÎÛÛ\Z[Ó][˜Ú\ŸKŸNÂ‚˜ÛÛœİS‘SÓQS•WÔÑPÕSÓ”ÏVÂˆÈ¶+ö)ö-6*6b6,v+È6b6a¶`¶-6aÈ‹È™\Ú›Ø\™‹›Z\ÜÚ[Û™\Ú›Ø\™‹˜Ú]Y\Ú›Ø\™‹›X\‹œ™\Ù[‹œ™\Ù[Ú\—WKˆÈ¶*6)ö,¶,v,öã6b6+¶+öav)ö*ˆ‹È›Ù™šXÚX[È‹œ™\Ù[˜ÙH‹˜Ûİ™\Ù[šY\È‹›İ]YÙ\È‹œØÚÛÛÙ\šXÙH‹œØÚÛÛÛÛ\Z[È‹˜ÛÛ\Z[È‹˜ÛÛ\[\™\]Y\İÈ—WKˆÈ¶*¶)öªv,öã6b6+¶-öb6-È‹È™š]™\œÈ‹[\š]™\œÈ‹›[™\È‹˜š[È—WKˆÈ¶)öavb6,H6av)öa6ã6b6)ö-6*¶,v)öªH‹ÈœİXœØÜš\[Ûš[›ÚXÙ\È—WKˆÈ¶«ö,¶)ö,v-8 #6aö)È6b6(¶av)ö,H‹Èœ™\ÜØÙ[\ˆ‹›[Û]ÛÜšÜ™\Ü‹˜]™\Ü‹›X]™\™\Ü‹œ\™œ™\Ü‹™š]™\œÙ\šXÙ\™\Ü‹œ™\ÜÈ‹œ™\Ü‹\Ù\˜Xİ—WKˆÈ¶o¶,v,öa¶a6b6ava¶)ö*6.H6)öa¶,ö)öa¶ã‹È\Ù\œÈ‹›Ü™È‹›Û™\È‹˜][™[˜ÙH‹œÚYÈ‹ÛÜšÜÛXŞH‹œÙ[š[Üš]H‹œ™\]Y\İÈ‹˜ÛÛ[Z]Y[È‹œØ[\\Û\È‹ÛÜšØÛÛ˜XİÈ—WKˆÈ¶*¶+6aöã6,¶)ö*ˆ6b6,v`v)öaÈ‹È™ZXÛX\ÜÙ]È‹™ZXÛXÚXÚÛ\İ‹š[™[ÜH‹Ù[˜\™H‹˜İ[\˜[—WKˆÈ¶o¶ã6)öax #6aö)È6b6)ö,v*¶*6)ö-ö)ö*ˆ‹È›Y\ÜØYÙ\È‹œÛ\È‹œÛ\ÛÙÈ‹›Y\ÜÙ[™Ù\˜Ù[\ˆ‹œ˜Y[ØÙ[\ˆ—WKˆÈ¶*¶a¶.6ã6av)ö*ˆ6b6)ö*6,¶)ö,vaö)È‹È›Z\ÜÚ[Û[\]\È‹œØÛÜ™Y[™Ú[™H‹™›Ü›\È‹˜ÛÛ™šYÈ‹˜İ\İÛYšY[È‹™^Ù[‹˜\][\È‹œÙ][™ÜÈ—WKˆÈ¶,öa6)öav*ˆ6b6)öava¶ã6*ˆ‹ÈšX[‹˜Ü›Ûœİ]\È‹˜Xİ]™\Ù\ÜÚ[ÛœÈ‹›ÙÜÈ—WK—NÂ˜ÛÛœİS‘SÓQS•WÒÑVUÓÔ‘Ï^ÂˆÛ\Îˆ¶)ö,È6)öaH6)ö,ÈÛ\È6o¶ã6)öaH6ªvb6*¶)öaÈ‹Û\ÛÙÎˆ¶o¶ã6)öavªH6)ö,v,ö)öa6*¶)ö,vã6+¶¡¶aÈ‹Y\ÜØYÙ\Îˆ¶o¶ã6)öaH6-va¶+öb6`ˆ6avªv)ö*¶*6aÈ‹ˆ\Ù\œÎˆ¶ªv)ö,v*6,H6o¶,v,öa¶a6a¶ã6,vb6)ö.v-¶)È‹İXœØÜš\[Ûš[›ÚXÙ\Îˆ¶-v+öb6,H6`v)öªv*¶b6,H6`v,vb6-6)ö-6*¶,v)öªH6+¶-öã6)ö,H6-6,vªv*¶aö)È6av)öa6ã‹Ø[\\Û\Îˆ¶+v`¶b6`ˆ6`vã6-6av)öa6ã‹ÛÜšØÛÛ˜XİÎˆ¶`¶,v)ö,v+ö)ö+È6ªv)ö,vã6)ö,ö*¶+¶+ö)öaH6o¶,v,öa¶a6¡¶)öoˆ6o¶,vã6a¶*ˆ6b6,v+È‹Ù[š[Üš]Nˆ¶,öa¶b6)ö*ˆ6+¶+öav*ˆ6,ö)ö*6`¶aÈ‹ˆ]™\Üˆ¶*¶,v+ö+È6b6,vb6+È6+¶,vb6+6+v-¶b6,H‹[Û]ÛÜšÜ™\Üˆ¶ªv)ö,vªv,v+È6av)öaöã6)öa¶aÈ6avb6.6`vã6-6ã6`v*ˆ6,ö)ö,¶av)öaˆ‹ˆ™\]Y\İÎˆ¶+ö,v+¶b6)ö,ö*ˆ6av,v+¶-vã6av)öavb6,vã6*ˆ‹[™[ÜNˆ¶)öa¶*6)ö,H6*¶+6aöã6,¶)ö*ˆ6b6)ö«ö,6)ö,vã6*¶+vb6ã6a‹ˆÙÜÎˆ¶,vb6ã6+ö)ö+È6,v+¶+ö)ö+È6)öava¶ã6*ˆ6+¶-ö)È6`v.v)öa6ã6*ˆ‹Xİ]™\Ù\ÜÚ[ÛœÎˆ¶a¶-6,ö*ˆ6+ö,ö*¶«ö)öaÈ6b6,vb6+È6)öava¶ã6*ˆ‹ˆØÚÛÛÙ\šXÙNˆ¶av+ö,v,öaÈ6av+ö)ö,v,È6,ö,vb6ã6,È6+ö)öa¶-6(¶avb6,ˆ‹ØÚÛÛÛÛ\Z[Îˆ¶-6ªv)öã6*ˆ6b6)öa6+öã6aˆ6,v)öa¶a¶+ö«ö)öaˆ6av+ö)ö,v,È‹ÛÛ\Z[Îˆ¶-6ªv)öã6*ˆ6-6ªv)öã6)ö*ˆ6)ö.v*¶,v)ö-ˆ‹ˆ›Û™\Îˆ¶ava¶-ö`¶aÈ6,¶ã6,vava¶-ö`¶aÈ6ava¶-ö`¶aÈ6*6a¶+öã‹\][\Îˆ¶ava¶b6(¶ã6*¶aH6+ö,ö*¶,v,öã6,öav*ˆ‹ˆÛİ™\Ù[šY\Îˆ¶a¶.6)ö,v*ˆ6*¶-vb6ã6,H6.vªv,È6,öa6`vã6a¶)öav+v,öb6,È‹ÛÜšÜÛXŞNˆ¶`¶b6)öa¶ã6aˆ6`¶)öa¶b6aˆ6ªv)ö,H6,öã6)ö,ö*ˆ‹ˆÛÛ™šYÎˆ¶*¶,6ªv,H6¡¶ªH6a6ã6,ö*ˆ6¡¶ªva6ã6,ö*ˆ‹™ZXÛXÚXÚÛ\İˆ¶¡¶ªH6a6ã6,ö*ˆ6¡¶ªva6ã6,ö*ˆ6+¶b6+ö,vb6avb6*¶b6,H‹ˆZ\ÜÚ[Û[\]\Îˆ¶av)öavb6,vã6*ˆ6)öa6«öb6*6)ö,¶+öã6+È6*6,va¶)öavaÈ‹ØÛÜ™Y[™Ú[™Nˆ¶)öav*¶ã6)ö,ˆ6,v*¶*6aÈ6)ö,v,¶ã6)ö*6ã‹ŸNÂ™[˜İ[Ûˆ›Ü›X[^™T[™[Y[U^
^
^Âˆ™]\›ˆİš[™Ê^ˆŠK››Ü›X[^™J“‘’ĞÈŠKœ™\XÙJÖöb¶bv)—KÙË¶ãŠKœ™\XÙJö`ËÙË¶ªHŠKœ™\XÙJÖö(ö)vlv(—KÙË¶)ÈŠKœ™\XÙJö)ÙË¶bŠKœ™\XÙJÖ×L‹WLY—LÌKÙËˆŠKœ™\XÙJÖ×LŒ×LŒKÙËˆŠKœ™\XÙJ×ÊËÙËˆŠKš[J
KÓİÙ\Ø\ÙJ
NÂŸB™[˜İ[Ûˆ[™[Y[SX]Ú\ÊÙ^KÙXİ[Û‹]Y\J^ÂˆÛÛœİÚÙ[œÏ[›Ü›X[^™T[™[Y[U^
]Y\JKœÜ]
ˆŠK™š[\Š›ÛÛX[ŠNÂˆÛÛœİ^\İXÚÏ[›Ü›X[^™T[™[Y[U^

’QUÔÖÚÙ^WOËˆŠJÈˆŠÜÙXİ[ÛŠÈˆŠÊS‘SÓQS•WÒÑVUÓÔ‘ÖÚÙ^W_ˆŠJNÂˆ™]\›ˆÚÙ[œË™]™\JÚÙ[Oš^\İXÚËš[˜ÛY\ÊÚÙ[ŠJNÂŸB‚™[˜İ[ÛˆÙÚ[ŠÛÛ“ÙÚ[‹œ˜[™J^ÂˆÛÛœİİ\Ù\›˜[YKÙ]\Ù\›˜[YWO]\ÙTİ]JˆŠNÈÛÛœİÜ\ÜİÛÜ™Ù]\ÜİÛÜ™O]\ÙTİ]JˆŠNÈÛÛœİØÛÙKÙ]ÛÙWO]\ÙTİ]JˆŠNÂˆÛÛœİÜÚİÔ\ÜİÛÜ™Ù]ÚİÔ\ÜİÛÜ™O]\ÙTİ]J˜[ÙJNÂˆÛÛœİÛÙÚ[“Y]ÙÙ]ÙÚ[“Y]ÙO]\ÙTİ]J[
NÈÛÛœİÛ[ÙKÙ][ÙWO]\ÙTİ]Jœ™\]Y\İŠNÂˆÛÛœİØÛÛ™šYÔ™]KÙ]ÛÛ™šYÔ™]WO]\ÙTİ]J
NÂˆÛÛœİÙ\œ‹Ù]\œ—O]\ÙTİ]JˆŠNÈÛÛœİÚ[™›ËÙ][™›×O]\ÙTİ]J

OOİ^ØÛÛœİ\ÙÏ\Ù\ÜÚ[Û”İÜ˜YÙK™Ù]][J	ÚÚÚYWÛY\ÜØYÙIÊ_	ÉÎÜÙ\ÜÚ[Û”İÜ˜YÙKœ™[[İ™R][J	ÚÚÚYWÛY\ÜØYÙIÊNÜ™]\›ˆ\ÙÎßXØ]Ú
Ê^Ü™]\›ˆ	ÉÎß_JNÈÛÛœİØ\ŞKÙ]\ŞWO]\ÙTİ]J˜[ÙJNÈÛÛœİØÛÛÛİÛ‹Ù]ÛÛÛİÛ—O]\ÙTİ]J
NÂˆ\ÙQY™™Xİ


OOÈ]Xİ]™O]YNÈÙ]ÙÚ[“Y]Ù
[
NÜÙ]\œŠˆŠNÙ‹ÙX“ÙÚ[ÛÛ™šYÊ
K[ŠOÚYŠVÉÜ\ÜİÛÜ™	Ë	ÜÛ\×Ûİ	Ë	Ø˜[WÛİ	×Kš[˜ÛY\ÊË›Y]Ù
J]›İÈ™]È\œ›ÜŠ	ö,vb6-6b6,vb6+È6)ö.va6)öax #6-6+öaÈ6av.v*¶*6,H6a¶ã6,ö*‹‰ÊNÚYŠXİ]™J\Ù]ÙÚ[“Y]Ù
›Y]Ù
NßJK˜Ø]Ú
OOÚYŠXİ]™J\Ù]\œŠK›Y\ÜØYÙ_	ö+ö,vã6)ö`v*ˆ6,vb6-6b6,vb6+È6a¶)öavb6`v`ˆ6*6b6+Ë‰ÊNßJNÈ™]\›Š
OOØXİ]™OY˜[Ù_NÈKØÛÛ™šYÔ™]WJNÂˆ\ÙQY™™Xİ


OOÈYŠÛÛÛİÛL
\™]\›ÈÛÛœİ\Ù][\˜[


OOœÙ]ÛÛÛİÛŠO“X]›X^
‹LJJKL
NÈ™]\›Š
OO˜ÛX\’[\˜[

NÈKØÛÛÛİÛ—JNÂˆÛÛœİY]ÙX™[[ÙÚ[“Y]ÙOOHœÛ\×ÛİÈ¶o¶ã6)öavªH›ÙÚ[“Y]ÙOOH˜˜[WÛİÈ¶,v*6)ö*ˆ6*6a6aÈˆ¶a¶)öaH6ªv)ö,v*6,vã6b6ªva6avaÈ6.v*6b6,HÂˆÛÛœİ›Ü›X[^™Y\Ù\›˜[YO]\Ù\›˜[YKš[J
NÂˆÛÛœİ›Ü›X[^™QYÚ]Ï]˜[YOO”İš[™Ê˜[YJKœ™\XÙJÖöìvîWKÙËÏO”İš[™Ê¶ì6ìvì¶ìöí6íví¶íöî6îH‹š[™^ÙŠÊJJKœ™\XÙJÖöhvjWKÙËÏO”İš[™Ê¶h6hvh¶höi6ivi¶iöj6jH‹š[™^ÙŠÊJJNÂˆÛÛœİ™\]Y\İÛÙOX\Ş[˜Ê
OOÂˆYŠ\Ş_ÛÛÛİÛŒ
\™]\›ÂˆYŠ[›Ü›X[^™Y\Ù\›˜[YJ^ÜÙ]\œŠ¶a¶)öaH6ªv)ö,v*6,vã6,v)È6b6)ö,v+È6ªva¶ã6+ËˆŠNÜ™]\›ßBˆÙ]\ŞJYJNÜÙ]\œŠˆŠNÜÙ][™›ÊˆŠNÂˆ^ÈÛÛœİX]ØZ]‹ÙX“ÙÚ[“İ™\]Y\İ
›Ü›X[^™Y\Ù\›˜[YJNÈÙ][ÙJ™\šYHŠNÈÙ]ÛÙJˆŠNÈÙ]ÛÛÛİÛŠŒ
NÂˆÙ][™›Ê˜Ú[›™[OOH˜˜[HÈ¶ªv+È6ã6ªx #6*6)ö,vav-v,v`H6)ö,ˆ6-ö,vã6`ˆ6,v*6)ö*ˆ6*6a6aÈ6)ö,v,ö)öa6-6+Ëˆˆ¶ªv+È6ã6ªx #6*6)ö,vav-v,v`H6*6aÈ6-6av)ö,vaÈ6aöav,v)öaÈ6*ö*6*¸ #6-6+öaÈ6+v,ö)ö*6ªv)ö,v*6,vã6)ö,v,ö)öa6-6+ËˆŠNÂˆXØ]Ú
J^ÜÙ]\œŠI‰™K›Y\ÜØYÙOÙK›Y\ÜØYÙNˆ¶)ö,v,ö)öa6ªv+È6a¶)öavb6`v`ˆ6*6b6+ÈŠNßYš[˜[^ÜÙ]\ŞJ˜[ÙJNßBˆNÂˆÛÛœİ\ÜİÛÜ™ÙÚ[X\Ş[˜Ê
OOÂˆYŠ\ŞJ\™]\›ÂˆYŠ[›Ü›X[^™Y\Ù\›˜[Y_\\ÜİÛÜ™
^ÜÙ]\œŠ¶a¶)öaH6ªv)ö,v*6,vã6b6ªva6avaÈ6.v*6b6,H6,v)È6ªv)öava6b6)ö,v+È6ªva¶ã6+ËˆŠNÜ™]\›ßBˆÙ]\ŞJYJNÜÙ]\œŠˆŠNÜÙ][™›ÊˆŠNÂˆ^ØÛÛœİX]ØZ]‹›ÙÚ[”\ÜİÛÜ™
›Ü›X[^™Y\Ù\›˜[YK\ÜİÛÜ™
NÛÛ“ÙÚ[Š\Ù\ŠNßXØ]Ú
J^ÜÙ]\œŠI‰™K›Y\ÜØYÙOÙK›Y\ÜØYÙNˆ¶b6,vb6+È6a¶)öavb6`v`ˆ6*6b6+ÈŠNßYš[˜[^ÜÙ]\ŞJ˜[ÙJNßBˆNÂˆÛÛœİ™\šYOX\Ş[˜Ê
OOÂˆYŠ\ŞJ\™]\›ÂˆYŠÛÙK›[™İOOMŠ^ÜÙ]\œŠ¶ªv+È6b6,vb6+È6*6)öã6+È6-6-6,v`¶aH6*6)ö-6+ËˆŠNÜ™]\›ßBˆÙ]\ŞJYJNÜÙ]\œŠˆŠNÜÙ][™›ÊˆŠNÂˆ^ØÛÛœİX]ØZ]‹ÙX“ÙÚ[“İ™\šYJ›Ü›X[^™Y\Ù\›˜[YKÛÙJNÛÛ“ÙÚ[Š\Ù\ŠNßXØ]Ú
J^ÜÙ]\œŠI‰™K›Y\ÜØYÙOÙK›Y\ÜØYÙNˆ¶ªv+È6b6)ö,v+ö-6+öaÈ6-v+vã6+H6a¶ã6,ö*ˆŠNßYš[˜[^ÜÙ]\ŞJ˜[ÙJNßBˆNÂˆÛÛœİİ[ÙÚ[“Y]ÙOOHœ\ÜİÛÜ™ÂˆYŠ[ÙÚ[“Y]Ù
\™]\›ˆ]ˆÛ\ÜÓ˜[YOH›ÙÚ[‹\YÙH]ˆÛ\ÜÓ˜[YOHœ[™[ÙÚ[‹XØ\™ˆ›ÛOHœİ]\ÈÙ\œŸ	ö+ö,H6+v)öa6+ö,vã6)ö`v*ˆ6,vb6-6b6,vb6+ø )‰ßOÜÙ\œ‰‰]ÛˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^Ê
OOœÙ]ÛÛ™šYÔ™]JOŠÌJ_O¶*¶a6)ö-6av+6+ö+ÏØ]ÛŸOÙ]Ù]Âˆ™]\›Š]ˆÛ\ÜÓ˜[YOH›ÙÚ[‹\YÙH‚ˆ]ˆÛ\ÜÓ˜[YOHœ[™[ÙÚ[‹XØ\™‚ˆ]ˆÛ\ÜÓ˜[YOH›ÙÚ[‹Xœ˜[™Øœ˜[™Ë›ÙÛÏÏ[YÈÜ˜Ï^Øœ˜[™›ÙÛßH[H¶a¶-6)öaˆ6,ö)öav)öa¶aÈ‹Ï[YÈÜ˜ÏH‹Øœ˜[™ZÚ]X\‹œ™Èˆ[H¶a¶-6)öaˆ6+¶-öã6)ö,H‹ÏŸBˆÜ[ˆÛ\ÜÓ˜[YOH›ÙÚ[‹Y^YXœ›İÈ¶o¶a¶a6av+öã6,vã6*ˆ6b6a¶.6)ö,v*ÜÜ[O¶b6,vb6+È6*6aÈØœ˜[™Ë]_¶+¶-öã6)ö,HŸOÚO¶*6,v)öã6)ö+ö)öavaö#6)ö-öa6)ö.v)ö*ˆ6+v,ö)ö*6,ö)ö,¶av)öa¶ã6+¶b6+È6,v)È6b6)ö,v+È6ªva¶ã6+ËÜÙ]‚ˆ]ˆÛ\ÜÓ˜[YOH›ÙÚ[‹[Y]Ù¶,vb6-6b6,vb6+È6`v.v)öaİ›Û™ÏÛY]ÙX™[OÜİ›Û™ÏÙ]‚ˆÛİ	‰›[ÙOOOHœ™\]Y\İ‰‰‚ˆİ[O^ŞÙ›ÛÚ^™NŒL‹ÛÛÜˆ˜\ŠK[]]Y
H‹[™RZYÚŒKKX\™Ú[›İÛNŒL_O¶a¶)öaH6ªv)ö,v*6,vã6+¶b6+È6,v)È6b6)ö,v+È6ªva¶ã6+È6*¶)È6ªv+È6ã6ªx #6*6)ö,vav-v,v`H6*6,v)öã6-6av)È6)ö,v,ö)öa6-6b6+ËÜ‚ˆX™[Û\ÜÓ˜[YOH›ÙÚ[‹YšY[¶a¶)öaH6ªv)ö,v*6,vã[œ]Û\ÜÓ˜[YOHš[œ]ˆ]]ĞÛÛ\]OH\Ù\›˜[YHˆ\H›ˆˆXÙZÛ\H¶a¶)öaH6ªv)ö,v*6,vã6,ö)ö,¶av)öa¶ãˆ˜[YO^İ\Ù\›˜[Y_HÛÚ[™ÙO^ÙOOœÙ]\Ù\›˜[YJK\™Ù]˜[YJ_HÛ’Ù^QİÛ^ÙOO™KšÙ^OOOIÑ[\‰É‰œ™\]Y\İÛÙJ
_H]]Ñ›Øİ\ÈÏÛX™[‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆİ[O^ŞİÚYˆŒL	H‹X\™Ú[•ÜŒM_HÛÛXÚÏ^Ü™\]Y\İÛÙ_H\ØX›Y^Ø\Ş_ÛÛÛİÛŒOØ\ŞOÉö+ö,H6+v)öa6)ö,v,ö)öa8 )‰Î˜ÛÛÛİÛŒÉö)ö,v,ö)öa6av+6+ö+È
	ÊØÛÛÛİÛŠÉÊIÎ‰ö+ö,vã6)ö`v*ˆ6ªv+È6b6,vb6+ÉßOØ]Û‚ˆÏŸBˆÛİ	‰›[ÙOOOH™\šYH‰‰‚ˆ]ˆİ[O^ŞÙ›ÛÚ^™NŒL‹ÛÛÜˆ˜\ŠK[]]Y
H‹[™RZYÚŒKKX\™Ú[›İÛNŒL_OÛÙÚ[“Y]ÙOOH˜˜[WÛİÈ¶ªv+È6-6-8 #6,v`¶avã6)ö,v,ö)öa8 #6-6+öaÈ6*¶b6,ö-È6,v*6)ö*ˆ6*6a6aÈ6,v)È6b6)ö,v+È6ªva¶ã6+Ëˆˆ¶ªv+È6-6-8 #6,v`¶avã6)ö,v,ö)öa8 #6-6+öaÈ6*6aÈ6-6av)ö,vaÈ6aöav,v)öaÈ6*ö*6*¸ #6-6+öaÈ6+v,ö)ö*6ªv)ö,v*6,vã6,v)È6b6)ö,v+È6ªva¶ã6+ËˆŸOÙ]‚ˆX™[Û\ÜÓ˜[YOH›ÙÚ[‹YšY[¶ªv+È6-6-8 #6,v`¶avã6b6,vb6+Ï[œ]Û\ÜÓ˜[YOHš[œ]ÙÚ[‹[İˆ[œ][ÙOH›[Y\šXÈˆ]]ĞÛÛ\]OH›Û™K][YKXÛÙHˆ\H›ˆˆX^[™İ^ÍŸHXÙZÛ\H‹KKKKKHˆ˜[YO^ØÛÙ_HÛÚ[™ÙO^ÙOOœÙ]ÛÙJ›Ü›X[^™QYÚ]ÊK\™Ù]˜[YJKœ™\XÙJÖ×ŒNWKÙË	ÉÊKœÛXÙJŠJ_HÛ’Ù^QİÛ^ÙOO™KšÙ^OOOIÑ[\‰É‰™\šYJ
_H]]Ñ›Øİ\ÈÏÛX™[‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆİ[O^ŞİÚYˆŒL	H‹X\™Ú[•ÜŒM_HÛÛXÚÏ^İ™\šY_H\ØX›Y^Ø\Ş_ÛÙK›[™İOOMŸOØ\ŞOÉö+ö,H6+v)öa6*6,v,v,öã8 )‰Î‰ö*¶(öã6ã6+È6b6b6,vb6+ÉßOØ]Û‚ˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÚ\İYPÛÛ[ˆœÜXÙKX™]ÙY[ˆ‹X\™Ú[•ÜŒL_O‚ˆ]Ûˆ\OH˜]ÛˆˆÛ\ÜÓ˜[YOH›ÙÚ[‹]^X]Ûˆˆ\ØX›Y^Ø\Ş_ÛÛÛİÛŒHÛÛXÚÏ^Ü™\]Y\İÛÙ_OØÛÛÛİÛŒØ6)ö,v,ö)öa6av+6+ö+È6*¶)È	ØÛÛÛİÛŸH6*ö)öa¶ã6aØˆ¶)ö,v,ö)öa6av+6+ö+È6ªv+ÈŸOØ]Û‚ˆ]Ûˆ\OH˜]ÛˆˆÛ\ÜÓ˜[YOH›ÙÚ[‹]^X]Ûˆˆ\ØX›Y^Ø\Ş_HÛÛXÚÏ^Ê
OOÜÙ][ÙJœ™\]Y\İŠNÜÙ]ÛÙJˆŠNÜÙ]\œŠˆŠNÜÙ][™›ÊˆŠNß_O¶*¶.¶ã6ã6,H6a¶)öaH6ªv)ö,v*6,vãØ]Û‚ˆÙ]‚ˆÏŸBˆÈ[İ	‰‚ˆX™[Û\ÜÓ˜[YOH›ÙÚ[‹YšY[¶a¶)öaH6ªv)ö,v*6,vã[œ]Û\ÜÓ˜[YOHš[œ]ˆ]]ĞÛÛ\]OH\Ù\›˜[YHˆ\H›ˆˆXÙZÛ\H¶a¶)öaH6ªv)ö,v*6,vã6,ö)ö,¶av)öa¶ãˆ˜[YO^İ\Ù\›˜[Y_HÛÚ[™ÙO^ÙOOœÙ]\Ù\›˜[YJK\™Ù]˜[YJ_HÛ’Ù^QİÛ^ÙOO™KšÙ^OOOIÑ[\‰É‰œ\ÜİÛÜ™ÙÚ[Š
_H]]Ñ›Øİ\ÈÏÛX™[‚ˆX™[Û\ÜÓ˜[YOH›ÙÚ[‹YšY[¶ªva6avaÈ6.v*6b6,OÜ[ˆÛ\ÜÓ˜[YOH›ÙÚ[‹\\ÜİÛÜ™]Ü˜\[œ]Û\ÜÓ˜[YOHš[œ]ˆ\O^ÜÚİÔ\ÜİÛÜ™È^ˆœ\ÜİÛÜ™ŸH]]ĞÛÛ\]OH˜İ\œ™[\\ÜİÛÜ™ˆ\H›ˆˆXÙZÛ\H¶ªva6avaÈ6.v*6b6,Hˆ˜[YO^Ü\ÜİÛÜ™HÛÚ[™ÙO^ÙOOœÙ]\ÜİÛÜ™
K\™Ù]˜[YJ_HÛ’Ù^QİÛ^ÙOO™KšÙ^OOOIÑ[\‰É‰œ\ÜİÛÜ™ÙÚ[Š
_HÏ]Ûˆ\OH˜]ÛˆˆÛ\ÜÓ˜[YOH›ÙÚ[‹\\ÜİÛÜ™]ÙÙÛHˆÛÛXÚÏ^Ê
OOœÙ]ÚİÔ\ÜİÛÜ™
Oˆ]Š_H\šXK[X™[^ÜÚİÔ\ÜİÛÜ™È¶o¶a¶aö)öaˆ6ªv,v+öaˆ6ªva6avaÈ6.v*6b6,Hˆ¶a¶av)öã6-6ªva6avaÈ6.v*6b6,HŸH\šXK\™\ÜÙY^ÜÚİÔ\ÜİÛÜ™OÜÚİÔ\ÜİÛÜ™È¶o¶a¶aö)öaˆˆ¶a¶av)öã6-ŸOØ]ÛÜÜ[ÛX™[‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆİ[O^ŞİÚYˆŒL	H‹X\™Ú[•ÜŒM_HÛÛXÚÏ^Ü\ÜİÛÜ™ÙÚ[ŸH\ØX›Y^Ø\Ş_OØ\ŞOÈ¶+ö,H6+v)öa6b6,vb6+ø )ˆˆ¶b6,vb6+ÈŸOØ]Û‚ˆÏŸBˆÚ[™›É‰›ÛOHœİ]\ÈˆÛ\ÜÓ˜[YOH›ÙÚ[‹Y™YY˜XÚÈÙÚ[‹Y™YY˜XÚË[ÚÈÚ[™›ßOÜŸBˆÙ\œ‰‰›ÛOH˜[\ˆÛ\ÜÓ˜[YOH›ÙÚ[‹Y™YY˜XÚÈÙÚ[‹Y™YY˜XÚËY\œ›ÜˆÙ\œŸOÜŸBˆÙ]Ù]ŠNÂŸB™[˜İ[Ûˆš\œİÙÚ[”\ÜİÛÜ™
Û˜[YKÛ‘Û™KÛ“ÙÛİ]J^ÂˆÛÛœİØİ\œ™[Ù]İ\œ™[O]\ÙTİ]J	ÉÊKÛ™^Ù]™^O]\ÙTİ]J	ÉÊKØÛÛ™š\›KÙ]ÛÛ™š\›WO]\ÙTİ]J	ÉÊNÂˆÛÛœİØ\ŞKÙ]\ŞWO]\ÙTİ]J˜[ÙJKÙ\œ›Ü‹Ù]\œ›Ü—O]\ÙTİ]J	ÉÊKİš\ÚX›KÙ]š\ÚX›WO]\ÙTİ]J˜[ÙJNÂˆÛÛœİİX›Z]X\Ş[˜ÊJOOÂˆKœ™]™[Y˜][

NÜÙ]\œ›ÜŠ	ÉÊNÂˆYŠ™^›[™İLŸ™^›[™İŒL
^ÜÙ]\œ›ÜŠ	ö,vav,ˆ6+6+öã6+È6*6)öã6+È6*6ã6aˆ6ìvìˆ6*¶)È6ìvì¶î6ªv)ö,v)öªv*¶,H6*6)ö-6+Ë‰ÊNÜ™]\›ßBˆYŠ™^OOXÛÛ™š\›J^ÜÙ]\œ›ÜŠ	ö*¶ªv,v)ö,H6,vav,ˆ6+6+öã6+È6av-ö)ö*6`¶*ˆ6a¶+ö)ö,v+Ë‰ÊNÜ™]\›ßBˆYŠİ\œ™[OO[™^
^ÜÙ]\œ›ÜŠ	ö,vav,ˆ6+6+öã6+È6*6)öã6+È6*6)È6,vav,ˆ6`v.va6ã6av*¶`v)öb6*ˆ6*6)ö-6+Ë‰ÊNÜ™]\›ßBˆÙ]\ŞJYJNÂˆ^Ø]ØZ]ÑS‘
	ÔÔÕ	Ë	ËÛ^KÙš\œİ[ÙÚ[‹\\ÜİÛÜ™	ËØİ\œ™[™^JNØ]ØZ]Û‘Û™J
NßBˆØ]Ú
J^ÜÙ]\œ›ÜŠK›Y\ÜØYÙ_	ö*¶.¶ã6ã6,H6,vav,ˆ6)öa¶+6)öaH6a¶-6+Ë‰ÊNßBˆš[˜[^ÜÙ]\ŞJ˜[ÙJNßBˆNÂˆ™]\›ˆXZ[ˆ\Hœˆİ[O^ŞÛZ[’ZYÚ‰ÌLš	Ë\Ü^N‰ÙÜšY	ËXÙR][\Î‰ØÙ[\‰ËY[™Î‰ÌMœ	Ë˜XÚÙÜ›İ[™‰Û[™X\‹YÜ˜YY[
MYYËÙXYŒÙ™‹Ù˜Y˜ÈŒ	KÙYY
Iß_O‚ˆÙXİ[Ûˆ\šXK[X™[YOH™š\œİ[ÙÚ[‹]]Hˆİ[O^ŞİÚY‰ÌL	IËX^ÚYŒ˜XÚÙÜ›İ[™‰ÈÙ™™‰Ë›Ü™\‰Ì\ÛÛYÙ™MYY‰Ë›Ü™\”˜Y]\ÎŒŒ‹Y[™Î‰ØÛ[\
Œœ]ËÍœ
IË›ŞÚYİÎ‰ÌNŒÌNØŒXIË›Û˜[Z[N‰Õ˜^š\›X]‹ZÛXKØ[œË\Ù\šY‰ß_O‚ˆ]ˆ\šXKZY[HYHˆİ[O^ŞİÚYMZYÚM\Ü^N‰ÙÜšY	ËXÙR][\Î‰ØÙ[\‰Ë›Ü™\”˜Y]\ÎŒM‹˜XÚÙÜ›İ[™‰ÈÙNYŒ™™‰ËÛÛÜ‰ÈÌMÍL	Ë›ÛÚ^™NŒËX\™Ú[›İÛNŒN_O¼'å$Ù]‚ˆHYH™š\œİ[ÙÚ[‹]]Hˆİ[O^ŞÙ›ÛÚ^™NŒŒ‹ÛÛÜ‰ÈÌMLÍMIËX\™Ú[‰ÌL	ß_O¶*¶.¶ã6ã6,H6,vav,ˆ6+ö,H6)öb6a6ã6aˆ6b6,vb6+ÏÚO‚ˆİ[O^ŞØÛÛÜ‰ÈÍLÍMÎIË[™RZYÚŒ‹X\™Ú[‰Ì	ß_O¶,öa6)öaHÛ˜[Y_	öaöavªv)ö,H6«ö,v)öavã	ßv#6*6,v)öã6+v`v)ö.6*ˆ6)ö,ˆ6+v,ö)ö*6-6av)È6a6)ö,¶aH6)ö,ö*ˆ6,vav,ˆ6)öb6a6ã6aÈ6,v)È6*¶.¶ã6ã6,H6+öaöã6+Ëˆ6o¶,È6)ö,ˆ6*ö*6*ˆ6,vav,ˆ6+6+öã6+ö#6o¶a¶a6av+öã6,vã6*ˆ6*6)ö,ˆ6avã8 #6-6b6+ËÜ‚ˆ›Ü›HÛ”İX›Z]^ÜİX›Z]Hİ[O^ŞÙ\Ü^N‰ÙÜšY	ËØ\ŒMŸ_O‚ˆX™[İ[O^ŞÙ\Ü^N‰ÙÜšY	ËØ\ËÛÛÜ‰ÈÌŒÙMMÉË›ÛÙZYÚŒ_O¶,vav,ˆ6`v.va6ã[œ]]]ĞÛÛ\]OH˜İ\œ™[\\ÜİÛÜ™ˆ\O^İš\ÚX›OÉİ^	Î‰Ü\ÜİÛÜ™	ßH™\]Z\™Y˜[YO^Øİ\œ™[HÛÚ[™ÙO^ÙOOœÙ]İ\œ™[
K\™Ù]˜[YJ_Hİ[O^ŞÜY[™ÎŒLË›Ü™\‰Ì\ÛÛYØ™Ø™IË›Ü™\”˜Y]\ÎŒL›Û‰Ú[š\š]	ËÚY‰ÌL	IË›ŞÚ^š[™Î‰Ø›Ü™\‹X›Ş	ß_KÏÛX™[‚ˆX™[İ[O^ŞÙ\Ü^N‰ÙÜšY	ËØ\ËÛÛÜ‰ÈÌŒÙMMÉË›ÛÙZYÚŒ_O¶,vav,ˆ6+6+öã6+È
6+v+ö)ö`¶a6ìvìˆ6ªv)ö,v)öªv*¶,JO[œ]]]ĞÛÛ\]OH›™]Ë\\ÜİÛÜ™ˆZ[“[™İ^ÌLŸHX^[™İ^ÌLH\O^İš\ÚX›OÉİ^	Î‰Ü\ÜİÛÜ™	ßH™\]Z\™Y˜[YO^Û™^HÛÚ[™ÙO^ÙOOœÙ]™^
K\™Ù]˜[YJ_Hİ[O^ŞÜY[™ÎŒLË›Ü™\‰Ì\ÛÛYØ™Ø™IË›Ü™\”˜Y]\ÎŒL›Û‰Ú[š\š]	ËÚY‰ÌL	IË›ŞÚ^š[™Î‰Ø›Ü™\‹X›Ş	ß_KÏÛX™[‚ˆX™[İ[O^ŞÙ\Ü^N‰ÙÜšY	ËØ\ËÛÛÜ‰ÈÌŒÙMMÉË›ÛÙZYÚŒ_O¶*¶ªv,v)ö,H6,vav,ˆ6+6+öã6+Ï[œ]]]ĞÛÛ\]OH›™]Ë\\ÜİÛÜ™ˆ\O^İš\ÚX›OÉİ^	Î‰Ü\ÜİÛÜ™	ßH™\]Z\™Y˜[YO^ØÛÛ™š\›_HÛÚ[™ÙO^ÙOOœÙ]ÛÛ™š\›JK\™Ù]˜[YJ_Hİ[O^ŞÜY[™ÎŒLË›Ü™\‰Ì\ÛÛYØ™Ø™IË›Ü™\”˜Y]\ÎŒL›Û‰Ú[š\š]	ËÚY‰ÌL	IË›ŞÚ^š[™Î‰Ø›Ü™\‹X›Ş	ß_KÏÛX™[‚ˆX™[İ[O^ŞÙ\Ü^N‰Ù›^	Ë[YÛ’][\Î‰ØÙ[\‰ËØ\KÛÛÜ‰ÈÍLÍMÎIËİ\œÛÜ‰ÜÚ[\‰ß_O[œ]\OH˜ÚXÚØ›ŞˆÚXÚÙY^İš\ÚX›_HÛÚ[™ÙO^ÙOOœÙ]š\ÚX›JK\™Ù]˜ÚXÚÙY
_KÏˆ6a¶av)öã6-6,vav,¶aö)ÏÛX™[‚ˆÙ\œ›Ü‰‰›ÛOH˜[\ˆİ[O^ŞØÛÛÜ‰ÈØŒÌN	Ë˜XÚÙÜ›İ[™‰ÈÙ™™ŒYIËY[™ÎŒL‹›Ü™\”˜Y]\ÎŒLX\™Ú[Œ[™RZYÚŒK_OÙ\œ›ÜŸOÜŸBˆ]Ûˆ\ØX›Y^Ø\Ş_H\OHœİX›Z]ˆİ[O^ŞÜY[™ÎŒM˜XÚÙÜ›İ[™‰ÈÌMÍX	ËÛÛÜ‰ÈÙ™™‰Ë›Ü™\Œ›Ü™\”˜Y]\ÎŒLK›Û‰ÍÌM\˜^š\›X]‹ZÛXIËİ\œÛÜ˜\ŞOÉİØZ]	Î‰ÜÚ[\‰ËÜXÚ]N˜\ŞOËNŒ__OØ\ŞOÉö+ö,H6+v)öa6,6+¶ã6,vaø )‰Î‰ö*¶.¶ã6ã6,H6,vav,ˆ6b6b6,vb6+È6*6aÈ6o¶a¶a	ßOØ]Û‚ˆ]Ûˆ\OH˜]ÛˆˆÛÛXÚÏ^ÛÛ“ÙÛİ]Hİ[O^ŞÜY[™ÎŒL˜XÚÙÜ›İ[™‰İ˜[œÜ\™[	Ë›Ü™\‰Ì\ÛÛYÙÙYXIË›Ü™\”˜Y]\ÎŒLÛÛÜ‰ÈÍLÍMÎIË›Û‰Ú[š\š]	Ëİ\œÛÜ‰ÜÚ[\‰ß_O¶+¶,vb6+6)ö,ˆ6+v,ö)ö*Ø]Û‚ˆÙ›Ü›O‚ˆİ[O^ŞÙ›ÛÚ^™NŒL‹ÛÛÜ‰ÈÍÎN‰Ë[™RZYÚŒKKX\™Ú[‰ÌN	ß_O¶)ö«ö,H6*6)È6ªv+È6ã6ªx #6*6)ö,vav-v,v`H6b6)ö,v+È6-6+öaø #6)öã6+È6b6,vav,ˆ6`v.va6ã6,v)È6a¶avã8 #6+ö)öa¶ã6+ö#6*6)È6av+öã6,H6,ö)öav)öa¶aÈ6*6,v)öã6*6)ö,¶ã6)ö*6ã6,vav,ˆ6aöav)öaöa¶«È6ªva¶ã6+ËÜ‚ˆÜÙXİ[Û‚ˆÛXZ[ÂŸB‚™[˜İ[ÛˆXØÛİ[\ÜİÛÜ™X[ÙÊÛÛÛÜÙ_J^ÂˆÛÛœİØİ\œ™[Ù]İ\œ™[O]\ÙTİ]J	ÉÊKÛ™^Ù]™^O]\ÙTİ]J	ÉÊKØÛÛ™š\›KÙ]ÛÛ™š\›WO]\ÙTİ]J	ÉÊNÂˆÛÛœİÜØ]š[™ËÙ]Ø]š[™×O]\ÙTİ]J˜[ÙJKÙ\œ›Ü‹Ù]\œ›Ü—O]\ÙTİ]J	ÉÊKÙÛ™KÙ]Û™WO]\ÙTİ]J˜[ÙJNÂˆÛÛœİİX›Z]X\Ş[˜ÊJOOÂˆKœ™]™[Y˜][

NÜÙ]\œ›ÜŠ	ÉÊNÂˆYŠ™^›[™İLŸ™^›[™İŒL
^ÜÙ]\œ›ÜŠ	ö,vav,ˆ6+6+öã6+È6*6)öã6+È6*6ã6aˆ6ìvìˆ6*¶)È6ìvì¶î6ªv)ö,v)öªv*¶,H6*6)ö-6+Ë‰ÊNÜ™]\›ßBˆYŠ™^OOXÛÛ™š\›J^ÜÙ]\œ›ÜŠ	ö,vav,ˆ6+6+öã6+È6b6*¶ªv,v)ö,H6(¶aˆ6ã6ªv,ö)öaˆ6a¶ã6,ö*¶a¶+Ë‰ÊNÜ™]\›ßBˆYŠ™^OOXİ\œ™[
^ÜÙ]\œ›ÜŠ	ö,vav,ˆ6+6+öã6+È6*6)öã6+È6av*¶`v)öb6*ˆ6)ö,ˆ6,vav,ˆ6`v.va6ã6*6)ö-6+Ë‰ÊNÜ™]\›ßBˆÙ]Ø]š[™ÊYJNÂˆ^Ø]ØZ]ÑS‘
	ÔÔÕ	Ë	ËØYZ[‹ØÚ[™ÙK\\ÜİÛÜ™	ËØİ\œ™[™^JNÜÙ]Û™JYJNÜÙ]İ\œ™[
	ÉÊNÜÙ]™^
	ÉÊNÜÙ]ÛÛ™š\›J	ÉÊNßBˆØ]Ú
\œŠ^ÜÙ]\œ›ÜŠ\œ‹›Y\ÜØYÙ_	ö*¶.¶ã6ã6,H6,vav,ˆ6)öa¶+6)öaH6a¶-6+Ë‰ÊNßBˆš[˜[^ÜÙ]Ø]š[™Ê˜[ÙJNßBˆNÂˆ™]\›ˆ[Ù[]OH¶*¶.¶ã6ã6,H6,vav,ˆ6.v*6b6,H6+v,ö)ö*ˆÛÛÜÙO^ÛÛÛÜÙ_Hİ[O^ŞİÚY‰ÛZ[ŠŒMÊIË\™Xİ[Û‰Ü	ß_O‚ˆÙÛ™OÏ]ˆ›ÛOHœİ]\ÈˆÛ\ÜÓ˜[YOH˜XØÛİ[\\ÜİÛÜ™\İXØÙ\ÜÈ¶,vav,ˆ6.v*6b6,H6-6av)È6*6)È6avb6`v`¶ã6*ˆ6*¶.¶ã6ã6,H6ªv,v+ËÜ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆ\OH˜]ÛˆˆÛÛXÚÏ^ÛÛÛÜÙ_O¶*6,ö*¶aØ]ÛÙ]›Ü›HÛ\ÜÓ˜[YOH˜XØÛİ[\\ÜİÛÜ™Y›Ü›HˆÛ”İX›Z]^ÜİX›Z]O‚ˆX™[¶,vav,ˆ6`v.va6ã[œ]Û\ÜÓ˜[YOHš[œ]ˆ\OHœ\ÜİÛÜ™ˆ]]ĞÛÛ\]OH˜İ\œ™[\\ÜİÛÜ™ˆ™\]Z\™Y˜[YO^Øİ\œ™[HÛÚ[™ÙO^ÙOOœÙ]İ\œ™[
K\™Ù]˜[YJ_KÏÛX™[‚ˆX™[¶,vav,ˆ6+6+öã6+È
6+v+ö)ö`¶a6ìvìˆ6ªv)ö,v)öªv*¶,JO[œ]Û\ÜÓ˜[YOHš[œ]ˆ\OHœ\ÜİÛÜ™ˆ]]ĞÛÛ\]OH›™]Ë\\ÜİÛÜ™ˆ™\]Z\™YZ[“[™İ^ÌLŸHX^[™İ^ÌLH˜[YO^Û™^HÛÚ[™ÙO^ÙOOœÙ]™^
K\™Ù]˜[YJ_KÏÛX™[‚ˆX™[¶*¶ªv,v)ö,H6,vav,ˆ6+6+öã6+Ï[œ]Û\ÜÓ˜[YOHš[œ]ˆ\OHœ\ÜİÛÜ™ˆ]]ĞÛÛ\]OH›™]Ë\\ÜİÛÜ™ˆ™\]Z\™Y˜[YO^ØÛÛ™š\›_HÛÚ[™ÙO^ÙOOœÙ]ÛÛ™š\›JK\™Ù]˜[YJ_KÏÛX™[‚ˆÙ\œ›Ü‰‰Û\ÜÓ˜[YOH˜XØÛİ[\\ÜİÛÜ™Y\œ›Üˆˆ›ÛOH˜[\Ù\œ›ÜŸOÜŸBˆ]ˆÛ\ÜÓ˜[YOHœ›İÈˆİ[O^ŞÚ\İYPÛÛ[‰Ù›^Y[™	ËØ\_O]ÛˆÛ\ÜÓ˜[YOH˜ˆÈˆ\OH˜]ÛˆˆÛÛXÚÏ^ÛÛÛÜÙ_O¶)öa¶-v,v)ö`OØ]Û]ÛˆÛ\ÜÓ˜[YOH˜ˆˆ\OHœİX›Z]ˆ\ØX›Y^ÜØ]š[™ßOÜØ]š[™ÏÉö+ö,H6+v)öa6,6+¶ã6,vaø )‰Î‰ö,6+¶ã6,vaÈ6,vav,ˆ6+6+öã6+ÉßOØ]ÛÙ]‚ˆÙ›Ü›OŸBˆÓ[Ù[ÂŸB‚™[˜İ[Ûˆ[™[İ\\ØY[™Êİ]OH¶+ö,H6+v)öa6(¶av)ö+öaø #6,ö)ö,¶ã6o¶a¶a6av+öã6,vã6*ˆ‹İYÙOH¶+ö,vã6)ö`v*ˆ6)ö-öa6)ö.v)ö*ˆ6b6*¶a¶.6ã6av)ö*ˆ6)öb6a6ã6aø )ˆŸJ^Âˆ™]\›ˆ]ˆÛ\ÜÓ˜[YOHšÚ[ÙÚ[‹\İ\\ˆ›ÛOHœİ]\Èˆ\šXK[]™OHœÛ]Hˆ\šXK[X™[^İ]_O‚ˆ]ˆÛ\ÜÓ˜[YOHšÚ[Û™Ë[Ü\˜][Û‹XØ\™‚ˆÜ[ˆÛ\ÜÓ˜[YOHšÚ[Û™Ë[Ü\˜][Û‹\Ü[›™\ˆˆ\šXKZY[HYHÜÜ[‚ˆÏİ]_OÚÏ‚ˆİ›Û™Ï¶+ö,H6+v)öa6o¶,v+ö)ö,¶-8 )Üİ›Û™Ï‚ˆ›ÙÜ™\ÜÈ\šXK[X™[H¶o¶ã6-6,v`v*ˆ6(¶av)ö+öaø #6,ö)ö,¶ã6o¶a¶a‹Ï‚ˆÜİYÙ_OÜ‚ˆÙ]‚ˆÙ]ÂŸB‚™[˜İ[Ûˆ\

^ÂˆÛÛœİÛYKÙ]YWO]\ÙTİ]J[
NÈÛÛœİØ]]™XYKÙ]]]™XYWO]\ÙTİ]J˜[ÙJNÈÛÛœİØ]]\œ›Ü‹Ù]]]\œ›Ü—O]\ÙTİ]J	ÉÊNÈÛÛœİØ]]™]KÙ]]]™]WO]\ÙTİ]J
NÈÛÛœİİ‹Ù]—O]\ÙTİ]J™\Ú›Ø\™ŠNÈÛÛœİØ[İÙYÙ][İÙYO]\ÙTİ]J×JNÈÛÛœİÙ˜]Ù\‹Ù]˜]Ù\—O]\ÙTİ]J˜[ÙJNÈÛÛœİØœ˜[™Ù]œ˜[™O]\ÙTİ]JßJNÂˆÛÛœİÛ˜]šYØ][Û”™\İÜ™YÙ]˜]šYØ][Û”™\İÜ™YO]\ÙTİ]J˜[ÙJNÂˆ\ÙQY™™Xİ


OOÂˆYŠ[YOËš\×ØYZ[Š^ÜÙ]˜]šYØ][Û”™\İÜ™Y
˜[ÙJNÜÙ]Š	Ù\Ú›Ø\™	ÊNÜ™]\›ßBˆ^ÂˆÛÛœİØ]™Y\Ù\ÜÚ[Û”İÜ˜YÙK™Ù]][J	ÚÚ]X\—ØYZ[—İšY]×ÉÊÛYKšY
NÂˆÙ]ŠØ]™Y	‰“Øš™Xİœ›İİ\Kš\ÓİÛ”›Ü\K˜Ø[
’QUÔËØ]™Y
OÜØ]™Y‰Ù\Ú›Ø\™	ÊNÂˆXØ]Ú
Ê^ÜÙ]Š	Ù\Ú›Ø\™	ÊNßBˆÙ]˜]šYØ][Û”™\İÜ™Y
YJNÂˆKÛYOËšYYOËš\×ØYZ[—JNÂˆ\ÙQY™™Xİ


OOÂˆYŠ[˜]šYØ][Û”™\İÜ™Y[YOËš\×ØYZ[Š\™]\›Âˆ^ÜÙ\ÜÚ[Û”İÜ˜YÙKœÙ]][J	ÚÚ]X\—ØYZ[—İšY]×ÉÊÛYKšYŠNßXØ]Ú
Ê^ßBˆKÛ˜]šYØ][Û”™\İÜ™YYOËšYYOËš\×ØYZ[‹—JNÂˆÛÛœİÛY[TÙX\˜ÚÙ]Y[TÙX\˜ÚO]\ÙTİ]JˆŠNÂˆÛÛœİY[T]Y\O[›Ü›X[^™T[™[Y[U^
Y[TÙX\˜Ú
NÂˆÛÛœİY[P]Û”™Y]\ÙT™YŠ[
NÂˆÛÛœİY[TÙX\˜Ú™Y]\ÙT™YŠ[
NÂˆÛÛœİY[S˜]”™Y]\ÙT™YŠ[
NÂˆ\ÙQY™™Xİ


OOÂˆYŠY˜]Ù\Š\™]\›ÂˆÛÛœİÛ’Ù^OYOOÚYŠKšÙ^OOOH‘\ØØ\HŠ^ÜÙ]˜]Ù\Š˜[ÙJNÛY[P]Û”™Y‹˜İ\œ™[Ë™›Øİ\Ê
Nß_NÂˆØİ[Y[˜Y]™[\İ[™\ŠšÙ^YİÛˆ‹Û’Ù^JNÂˆ™]\›Š
OO™Øİ[Y[œ™[[İ™Q]™[\İ[™\ŠšÙ^YİÛˆ‹Û’Ù^JNÂˆKÙ˜]Ù\—JNÂˆÛÛœİÜÚYX˜\ÛÛ\ÙYÙ]ÚYX˜\ÛÛ\ÙYO]\ÙTİ]J

OOÈ^Ü™]\›ˆØØ[İÜ˜YÙK™Ù]][J˜YZ[—ÜÚYX˜\—ØÛÛ\ÙYŠOOOHŒHßXØ]Ú
J^Ü™]\›ˆ˜[ÙNßHJNÂˆÛÛœİÙÙÛTÚYX˜\ÛÛ\ÙYJ
OOœÙ]ÚYX˜\ÛÛ\ÙY
™]OØÛÛœİ™^H\™]İ^ÛØØ[İÜ˜YÙKœÙ]][J˜YZ[—ÜÚYX˜\—ØÛÛ\ÙY‹™^ÈŒHˆŒŠNßXØ]Ú
J^ß\™]\›ˆ™^ßJNÂˆËÈ6ava¶b6aö)öã6)ö-va6ã6+ö,H6a6b6+È6)öb6a6ã6aÈ6*6,ö*¶aÈ6*6)ö-6a¶+ö&È6ªv)ö,v*6,H6`v`¶-È6*6+¶-6avb6,v+öa¶ã6)ö,ˆ6,v)È6*6)ö,ˆ6avã8 #6ªva¶+Ë‚ˆÛÛœİÛÜ[”ÙXİ[ÛœËÙ]Ü[”ÙXİ[Ûœ×O]\ÙTİ]JßJNÂˆÛÛœİÜÙ][™ÜÓØYY›Ü‹Ù]Ù][™ÜÓØYY›Ü—O]\ÙTİ]J[
NÂˆÛÛœİÙ][™ÜÓØY\œ›Ü]\ÙT™YŠ	ÉÊNÂˆÛÛœİØXØÛİ[Ü[‹Ù]XØÛİ[Ü[—O]\ÙTİ]J˜[ÙJNÂˆÛÛœİÜ\ÜİÛÜ™X[ÙËÙ]\ÜİÛÜ™X[Ù×O]\ÙTİ]J˜[ÙJNÂˆÛÛœİXØÛİ[™Y]\ÙT™YŠ[
NÂˆ\ÙQY™™Xİ


OOÂˆYŠXXØÛİ[Ü[Š\™]\›ÂˆÛÛœİÛÜÙOYOOÚYŠK\OOOIÚÙ^YİÛ‰É‰™KšÙ^OOOIÑ\ØØ\IÊ\Ù]XØÛİ[Ü[Š˜[ÙJNÙ[ÙHYŠK\OOOIÜÚ[\™İÛ‰É‰ˆXXØÛİ[™Y‹˜İ\œ™[Ë˜ÛÛZ[œÊK\™Ù]
J\Ù]XØÛİ[Ü[Š˜[ÙJNßNÂˆØİ[Y[˜Y]™[\İ[™\Š	ÜÚ[\™İÛ‰ËÛÜÙJNÙØİ[Y[˜Y]™[\İ[™\Š	ÚÙ^YİÛ‰ËÛÜÙJNÂˆ™]\›Š
OOÙØİ[Y[œ™[[İ™Q]™[\İ[™\Š	ÜÚ[\™İÛ‰ËÛÜÙJNÙØİ[Y[œ™[[İ™Q]™[\İ[™\Š	ÚÙ^YİÛ‰ËÛÜÙJNßNÂˆKØXØÛİ[Ü[—JNÂˆ\ÙQY™™Xİ


OOÈ‹œX›XÔÙ][™ÜÊ
K[ŠÏOÈÛÛœİ^İ]NœËœÚ]Wİ]_Ë›Ü™×İ]_¶+¶-öã6)ö,H‹ÙÛÎœËœÚ]WÛÙÛßË›Ü™×ÛÙÛßˆŸNÈÙ]œ˜[™
ŠNÈØİ[Y[]OX‹]NÈÚ[™İË—×Øœ˜[™ÙÛÏX‹›ÙÛÎÈJK˜Ø]Ú


OOßJNÈK×JNÂˆ\ÙQY™™Xİ


OOÈ]Xİ]™O]YNÈÙ]]]\œ›ÜŠ	ÉÊNÜÙ]]]™XYJ˜[ÙJNÈ‹œ™\İÜ™TÙ\ÜÚ[ÛŠ
K[ŠOOÚYŠXİ]™J\Ù]YJJNßJK˜Ø]Ú
OOÚYŠXİ]™J\Ù]]]\œ›ÜŠK›Y\ÜØYÙ_	ö)ö,v*¶*6)ö-È6*6)È6,ö,vb6,H6avb6`¶*¶)öbÈ6*6,v`¶,v)ö,H6a¶ã6,ö*‹‰ÊNßJK™š[˜[J

OOÚYŠXİ]™J\Ù]]]™XYJYJNßJNÈ™]\›Š
OOØXİ]™OY˜[Ù_NÈKØ]]™]WJNÂˆ\ÙQY™™Xİ


OOÂˆYŠ[YOËš\×ØYZ[ŸYK›]\İØÚ[™ÙWÜÊ^ÜÙ]Ù][™ÜÓØYY›ÜŠ[
NÜ™]\›ßBˆ]]™O]YNÂˆÛÛœİY[]OTİš[™ÊYKšY
JÉÎ‰ÊÔİš[™ÊYKœ›ÛWÚY
NÂˆÙ]Ù][™ÜÓØYY›ÜŠ[
NÂˆÙ][™ÜÓØY\œ›Ü‹˜İ\œ™[IÉÎÂˆ‹œÙ][™ÜÊİ[Y[İ]\ÎŒMLJK[ŠÏOÂˆYŠ[]™J\™]\›ÂˆÛÛœİ[\Ëœ›ÛWÜ\›\ßßNÂˆÛÛœİ\ÏSØš™Xİœ›İİ\Kš\ÓİÛ”›Ü\K˜Ø[
[İš[™ÊYKœ›ÛWÚY
J_Øš™Xİœ›İİ\Kš\ÓİÛ”›Ü\K˜Ø[
[YKœ›ÛWÚY
NÂˆÛÛœİœX[ÛYKœ›ÛWÚYNÂˆÙ][İÙY
\É‰\œ˜^Kš\Ğ\œ˜^Jœ
OÜœ›[
NÂˆÛÛœİ^İ]NœËœÚ]Wİ]_Ë›Ü™×İ]_¶+¶-öã6)ö,H‹ÙÛÎœËœÚ]WÛÙÛßË›Ü™×ÛÙÛßˆŸNÂˆÙ]œ˜[™
ŠNÈØİ[Y[]OX‹]NÈÚ[™İË—×Øœ˜[™ÙÛÏX‹›ÙÛÎÂˆJK˜Ø]Ú
OOÂˆYŠ]™J^ÂˆËÈ˜Z[ÛÜÙYYˆ›ÛH\›Z\ÜÚ[ÛœÈØ[››İ™HØYY\ÜXÚX[HY\‚ˆËÈİÚ]Ú[™ÈXØÛİ[È[ˆHØ[YHœ›İÜÙ\ˆÙ\ÜÚ[Û‹‚ˆÙ][İÙY
×JNÂˆÙ][™ÜÓØY\œ›Ü‹˜İ\œ™[YOË›Y\ÜØYÙ_	ö+ö,vã6)ö`v*ˆ6*¶a¶.6ã6av)ö*ˆ6av+öã6,vã6*¶ã6a¶)öavb6`v`ˆ6*6b6+Ë‰ÎÂˆÛÛœÛÛKØ\›Š	Ô[™[Ù][™ÜÈ[\Ü˜\š[H[˜]˜Z[X›N‰ËK›Y\ÜØYÙJNÂˆBˆJK™š[˜[J

OOÚYŠ]™J\Ù]Ù][™ÜÓØYY›ÜŠY[]JNßJNÂˆ™]\›Š
OOÛ]™OY˜[ÙNßNÂˆKÛYOËšYYOËœ›ÛWÚYYOËš\×ØYZ[‹YOË›]\İØÚ[™ÙWÜË]]™]WJNÂˆYŠX]]™XYJ\™]\›ˆ[™[İ\\ØY[™È]OH¶+ö,H6+v)öa6*6,v,v,öã6a¶-6,ö*ˆˆİYÙOH¶*6,v,v,öã6)ö.v*¶*6)ö,H6b6,vb6+È6b6)ö*¶-v)öa6*6aÈ6,ö,vb6,x )ˆ‹ÏÂˆYŠ]]\œ›Ü‰‰ˆ[YJ\™]\›ˆ]ˆ›ÛOH˜[\ˆİ[O^ŞÛZ[’ZYÚˆŒLš‹\Ü^Nˆ™ÜšY‹XÙR][\Îˆ˜Ù[\ˆ‹˜XÚÙÜ›İ[™ˆ˜\ŠK\\\ŠH‹Y[™ÎŒŒ‹^[YÛˆ˜Ù[\ˆŸ_O]ˆÛ\ÜÓ˜[YOH˜Ø\™\ˆİ[O^ŞÛX^ÚYÌ_OÏ¶)ö,v*¶*6)ö-È6avb6`¶*ˆ6*6)È6,ö,vb6,H6*6,v`¶,v)ö,H6a¶ã6,ö*ÚÏØ]]\œ›ÜŸOÜÛ\ÜÓ˜[YOH›]]Y¶a¶-6,ö*ˆ6-6av)È6+v`v.6-6+öaÈ6)ö,ö*‹ˆ6o¶,È6)ö,ˆ6*6,v`¶,v)ö,vã6)ö,v*¶*6)ö-È6+öb6*6)ö,vaÈ6*¶a6)ö-6ªva¶ã6+ËÜ]Ûˆ\OH˜]ÛˆˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^Ê
OOœÙ]]]™]JO›ŠÌJ_O¶*¶a6)ö-6av+6+ö+ÏØ]ÛÙ]Ù]ÂˆYŠ[YJ\™]\›ˆÙÚ[ˆÛ“ÙÚ[^ÜÙ]Y_Hœ˜[™^Øœ˜[™KÏÂˆYŠYK›]\İØÚ[™ÙWÜÊ\™]\›ˆš\œİÙÚ[”\ÜİÛÜ™˜[YO^ÛYK›˜[Y_HÛ‘Û™O^Ø\Ş[˜Ê
OOØÛÛœİOX]ØZ]‹œ™\İÜ™TÙ\ÜÚ[ÛŠ
NÚYŠ]J]›İÈ™]È\œ›ÜŠ	öa¶-6,ö*ˆ6-6av)È6ava¶`¶-¶ã6-6+öaÈ6)ö,ö*¶&È6+öb6*6)ö,vaÈ6b6)ö,v+È6-6b6ã6+Ë‰ÊNÜÙ]YJJNß_HÛ“ÙÛİ]^Ø\Ş[˜Ê
OOİ^Ø]ØZ]ØÛX\•ÙX”Ù\ÜÚ[ÛŠ
NÜÙ]YJ[
NßXØ]Ú
J^Ø[\
K›Y\ÜØYÙJNß__KÏÂˆYŠ[YKš\×ØYZ[ŠH™]\›ˆ
]ˆİ[O^ŞÛZ[’ZYÚˆŒLš‹\Ü^Nˆ™ÜšY‹XÙR][\Îˆ˜Ù[\ˆ‹^[YÛˆ˜Ù[\ˆ‹Y[™ÎŒ_O‚ˆ]ˆİ[O^ŞØÛÛÜˆ˜\ŠKY[™Ù\ŠHŸ_O¶+ö,ö*¶,v,öã6av+öã6,vã6*¶ã6a¶+ö)ö,vã6+ÏÚ‚ˆİ[O^ŞØÛÛÜˆ˜\ŠK[]]Y
H‹X^ÚYÌ[™RZYÚŒ‹X\™Ú[•Ü_O¶b6,vb6+È6*6aÈ6,ö)öav)öa¶aÈ6av+öã6,vã6*ˆ6b6a¶.6)ö,v*ˆ6*6,H6+¶-öb6-È6b6a¶ã6,vb6aö)öã6)ö+6,v)öã6ã6*¶)öªv,öã6,v)öa¶ã6*¶a¶aö)È6*6,v)öã6a¶ã6,vb6ã6)ö+ö)ö,vã6#6a¶ã6,vb6ã6)ö+ö)ö,vã6)ö,v-6+ö#6,vã6ã6,È6)ö+ö)ö,vaÈ6*6)ö,¶,v,öã6b6av+öã6,H6ªva6av+6)ö,ˆ6)ö,ö*‹ˆ6*6,v)öã6ªv)ö,vaö)öã6avã6+ö)öa¶ã6)ö,ˆ6)öoˆ6avb6*6)öã6aöb6*8 #6)öoˆ6)ö,ö*¶`v)ö+öaÈ6ªva¶ã6+ËÜ‚ˆ]ÛˆÛ\ÜÓ˜[YOH˜ˆˆİ[O^ŞÛX\™Ú[•ÜŒMŸ_HÛÛXÚÏ^Ø\Ş[˜Ê
OOİ^Ø]ØZ]ØÛX\•ÙX”Ù\ÜÚ[ÛŠ
NÜÙ]YJ[
NßXØ]Ú
J^Ø[\
K›Y\ÜØYÙJNß__O¶+¶,vb6+Ø]ÛÙ]Ù]ŠNÂˆYŠYKš\×ØYZ[‰‰ˆ[YK›]\İØÚ[™ÙWÜÉ‰ŠÙ][™ÜÓØYY›ÜˆOOTİš[™ÊYKšY
JÉÎ‰ÊÔİš[™ÊYKœ›ÛWÚY
_[˜]šYØ][Û”™\İÜ™Y
JBˆ™]\›ˆ[™[İ\\ØY[™È]OH¶+ö,H6+v)öa6(¶av)ö+öaø #6,ö)ö,¶ã6o¶a¶a6av+öã6,vã6*ˆˆİYÙOH¶*6)ö,v«ö,6)ö,vã6*¶a¶.6ã6av)ö*¶#6av+6b6,¶aö)È6b6-v`v+v)ö*ˆ6av+öã6,vã6*¶ã8 )ˆ‹ÏÂˆYŠYKš\×ØYZ[‰‰œÙ][™ÜÓØY\œ›Ü‹˜İ\œ™[
\™]\›ˆ]ˆ›ÛOH˜[\ˆÛ\ÜÓ˜[YOHšÚ[ÙÚ[‹\İ\\]ˆÛ\ÜÓ˜[YOHšÚ[Û™Ë[Ü\˜][Û‹XØ\™‚ˆÏ¶+ö,vã6)ö`v*ˆ6*¶a¶.6ã6av)ö*ˆ6o¶a¶a6a¶)öavb6`v`ˆ6*6b6+ÏÚÏÜÙ][™ÜÓØY\œ›Ü‹˜İ\œ™[OÜ‚ˆ¶*6,v)öã6+v`v.6)öava¶ã6*¶#6ava¶b6aö)È6b6)ö-öa6)ö.v)ö*ˆ6av+öã6,vã6*¶ã6*¶)È6+ö,vã6)ö`v*ˆ6av+6b6,¶aö)öã6av.v*¶*6,H6*6)ö,v«ö,6)ö,vã6a¶avã8 #6-6b6a¶+ËÜ‚ˆ]Ûˆ\OH˜]ÛˆˆÛ\ÜÓ˜[YOH˜ˆˆÛÛXÚÏ^Ê
OOÜÙ][™ÜÓØY\œ›Ü‹˜İ\œ™[IÉÎÜÙ]]]™]JO›ŠÌJNß_O¶*¶a6)ö-6av+6+ö+ÏØ]Û‚ˆÙ]Ù]ÂˆÛÛœİÑPÕSÓ”ÏTS‘SÓQS•WÔÑPÕSÓ”ÎÂˆÛÛœİØ[JÊOOˆX[İÙY[İÙYš[˜ÛY\ÊÊNÂˆÛÛœİš\œİ[İÙYTÑPÕSÓ”Ë™›]X\

ËÙ^\×JOOšÙ^\ÊK™š[™
ÏO•’QUÔÖÚ×I‰˜Ø[ŠÊJNÂˆÛÛœİšÏXØ[ŠŠOİŠš\œİ[İÙY™\Ú›Ø\™ŠNÂˆÛÛœİšY]ÏYš\œİ[İÙYX[İÙYÕ’QUÔÖİš×K˜ÎŠ
OOˆ]ˆ›ÛOHœİ]\ÈˆÛ\ÜÓ˜[YOH›]]Yˆİ[O^ŞÜY[™ÎŒ^[YÛˆ˜Ù[\ˆŸ_O¶*6,v)öã6,öav*ˆ6-6av)È6+ö,ö*¶,v,öã6*6aÈ6aöã6¡ˆ6-v`v+vaø #6)öã6*¶.v,vã6`H6a¶-6+öaÈ6)ö,ö*‹ˆ6*6)È6av+öã6,H6,ö)öav)öa¶aÈ6*¶av)ö,È6*6«öã6,vã6+ËÙ]ÂˆÛÛœİQS•WÒPÓÓ”Ï^Âˆ\Ú›Ø\™‰Ù\Ú›Ø\™ZÛYIË™\ÜØÙ[\‰Ü™\ÜËY›Û\‰ËX[‰ÜŞ\İ[KZX[	ËX\‰ÛX\[X\šÙ\‰Ë™\Ù[‰Ü™\Ù[YÜ›İ\	Ë™\Ù[Ú\‰Ü™\Ù[˜ÙKXÚ\	ËˆZ\ÜÚ[Û™\Ú›Ø\™‰Ü\™›Ü›X[˜ÙKYØ]YÙIËÚ]Y\Ú›Ø\™‰ØÚ]K[X\	ËZ\ÜÚ[Û[\]\Î‰Ù\Ú›Ø\™[^[İ]	ËØÛÜ™Y[™Ú[™N‰Û]™KXÚ\	ËˆÙ™šXÚX[Î‰ÛÙ™šXÚX[X˜YÙIË™\Ù[˜ÙN‰ÜÙ[‹XÚXÚÚ[‰Ë][™[˜ÙN‰Ø][™[˜ÙK\™YÚ\İ\‰ËÛÛ\[\™\]Y\İÎ‰ØÛÛ\[KY[™[ÜIËİ]YÙ\Î‰ÜÙ\šXÙK[İ]YÙIËÛİ™\Ù[šY\Î‰ØÛİ™\XØ[Y\˜IËˆš]™\œÎ‰Ùš]™\‹ZY	Ëš]™\œÙ\šXÙ\™\Ü‰Ùš]™\‹\Ù\šXÙKXÚ\	Ë[\š]™\œÎ‰İ[\Ü˜\KYš]™\‹XÛØÚÉË[™\Î‰Ü›İ]K[[™IË›Û™\Î‰Ş›Û™KYÜšY	Ëš[Î‰Øš[[™Ë\™XÙZ\	Ë]]˜Z[š[™Î‰ÜÙX\˜Ú]^IËˆ™\ÜÎ‰Ü™\ÜXØ\™	Ë™\Ü‰Ü™\Ü\Ù[™	Ë\™œ™\Ü‰ØÚXÚÙY]\Ù\‹[X[IË]™\Ü‰Ø][™[˜ÙKXØ[[™\‰ËX]™\™\Ü‰Ø][™[˜ÙKXØ[[™\‰Ë\Ù\˜Xİ‰İ\Ù\‹XXİ]š]IËˆÙ[š[Üš]N‰Ø][™[˜ÙKXØ[[™\‰ËÚYÎ‰ÜÚYXŞXÛIË[Û]ÛÜšÜ™\Ü‰Ø][™[˜ÙKXØ[[™\‰ËÛÜšÜÛXŞN‰İÛÜšË\ÛXŞIË™\]Y\İÎ‰Ü™\]Y\İY›Ü›IËØ[\\Û\Î‰ÜØ[\K\Û\	ËÛÛ[Z]Y[Î‰ØÛÛ[Z]Y[\ÚYÛ‰ËÙ[˜\™N‰İÙ[˜\™KYÚY	Ëİ[\˜[‰Øİ[\˜[X›ÛÚÉËˆY\ÜØYÙ\Î‰ÛY\ÜØYÙ\Ë[XZ[	ËÛ\Î‰ÜÛ\Ë\Û™IËÛ\ÛÙÎ‰ÜÛ\ËZ\İÜIËY\ÜÙ[™Ù\˜Ù[\‰ÛY\ÜÙ[™Ù\‹X›İ	Ë˜Y[ØÙ[\‰Ü˜Y[Ë]İÙ\‰Ë\Ù\œÎ‰İ\Ù\œËXYZ[‰ËÜ™Î‰ÛÜ™Ø[š^˜][Û‹]™YIË›Ü›\Î‰Ù›Ü›\Ë\[‰ËÛÜšØÛÛ˜XİÎ‰Ù›Ü›KYØİ[Y[	ËˆÛÛ™šYÎ‰ÜŞ\İ[KXÛÛ™šYÉËİ\İÛYšY[Î‰Øİ\İÛKYšY[ÉË[™[ÜN‰Ü™\]Y\İX›Ş	Ë^Ù[‰Ù^Ù[]\ØY	Ë\][\Î‰Ø\[Y[IËÜ›Ûœİ]\Î‰ØXİ]š]K]Ø]™IËXİ]™\Ù\ÜÚ[ÛœÎ‰ÜÙXİ\š]K[ØÚÉËÙÜÎ‰Ø]Y][ÙÜÉËÙ][™ÜÎ‰ÜÙ][™ÜËYÙX\œÉËˆ™ZXÛX\ÜÙ]Î‰ÛÜ\˜][Û‹]ÛÛÉË™ZXÛXÚXÚÛ\İ‰ØÚXÚÛ\İ	ËØÚÛÛÙ\šXÙN‰ØÚXÚÛ\İ	ËØÚÛÛÛÛ\Z[Î‰ØÚ][Y\ÜØYÙIËÛÛ\Z[Î‰ØÚ][Y\ÜØYÙIÂˆNÂˆÛÛœİİ\œ™[ÙXİ[ÛTÑPÕSÓ”Ë™š[™

ËÙ^\×JOOšÙ^\Ëš[˜ÛY\ÊšÊJNÂˆÛÛœİÛÜÙSÛ”XÚÏJÊOOÚYŠU’QUÔÖÚ×_XØ[ŠÊJ\™]\›ÜÙ]ŠÊNÜÙ]˜]Ù\Š˜[ÙJNÜÙ]Y[TÙX\˜Ú
ˆŠNØÛÛœİÙXİ[ÛTÑPÕSÓ”Ë™š[™

ËÙ^\×JOOšÙ^\Ëš[˜ÛY\ÊÊJNÚYŠÙXİ[ÛŠ\Ù]Ü[”ÙXİ[ÛœÊÖÜÙXİ[Û–ÌWNY_JNßNÂˆÚ[™İË—×Û˜]šYØ]UÏXÛÜÙSÛ”XÚÎÂˆÛÛœİY[TÙXİ[ÛœÏTÑPÕSÓ”Ë›X\

İ]KÙ^\×JOO–İ]KÙ^\Ë™š[\ŠÏO•’QUÔÖÚ×I‰˜Ø[ŠÊI‰œ[™[Y[SX]Ú\ÊË]KY[T]Y\JJWJK™š[\Š
ËÙ^\×JOOšÙ^\Ë›[™İ
NÂˆÛÛœİX]Ú[™ÓY[RÙ^\Ï[Y[TÙXİ[ÛœË™›]X\

ËÙ^\×JOOšÙ^\ÊNÂˆÛÛœİX]Ú[™ÓY[PÛİ[[X]Ú[™ÓY[RÙ^\Ë›[™İÂˆÛÛœİÛ“Y[TÙX\˜ÚÙ^OYOOÂˆYŠKšÙ^OOOH‘\ØØ\H‰‰›Y[TÙX\˜Ú
^ÙKœİÜ›ÜYØ][ÛŠ
NÜÙ]Y[TÙX\˜Ú
ˆŠNßBˆYŠKšÙ^OOOH‘[\ˆ‰‰›Y[T]Y\I‰›X]Ú[™ÓY[RÙ^\Ë›[™İ
^ÙKœ™]™[Y˜][

NØÛÜÙSÛ”XÚÊX]Ú[™ÓY[RÙ^\ÖÌJNßBˆYŠKšÙ^OOOH\œ›İÑİÛˆ‰‰›Y[T]Y\J^ÙKœ™]™[Y˜][

NÛY[S˜]”™Y‹˜İ\œ™[Ëœ]Y\TÙ[XİÜŠ	Ë›˜]š][N››İ
›ÙÛİ]Z][JIÊOË™›Øİ\Ê
NßBˆNÂˆ™]\›Š]ˆÛ\ÜÓ˜[YO^È›^[İ]ŠÊ˜]Ù\Èˆ˜]Ù\‹[Ü[ˆˆˆŠJÊÚYX˜\ÛÛ\ÙYÈˆÚYX˜\‹XÛÛ\ÙYˆˆŠ_O‚ˆHÛ\ÜÓ˜[YOHœÚÚ\[[šÈˆ™YHˆÜ[™[XÛÛ[¶,v`v*¶aˆ6*6aÈ6av+v*¶b6)öã6-v`v+vaÏØO‚ˆ]ˆÛ\ÜÓ˜[YOHœØÜš[HˆÛÛXÚÏ^Ê
OOœÙ]˜]Ù\Š˜[ÙJ_OÙ]‚ˆ\ÚYHÛ\ÜÓ˜[YOHœÚYH]ˆÛ\ÜÓ˜[YOH˜œ˜[™Øœ˜[™›ÙÛÏÏ[YÈÜ˜Ï^Øœ˜[™›ÙÛßHİ[O^ŞİÚYŒÎZYÚŒÎ›Ü™\”˜Y]\ÎŒLØš™Xİš]ˆ˜ÛÛZ[ˆ‹˜XÚÙÜ›İ[™ˆˆÙ™™ˆ‹Y[™ÎŒß_KÏ[YÈÜ˜ÏH‹Øœ˜[™ZÚ]X\‹œ™Èˆİ[O^ŞİÚYŒÎZYÚŒÎ›Ü™\”˜Y]\ÎŒNKØš™Xİš]ˆ˜Ûİ™\ˆŸ_KÏŸOÜ[Øœ˜[™]_¶+¶-öã6)ö,HŸOÜÜ[Ù]‚ˆ]ˆÛ\ÜÓ˜[YOH›Y[K\ÙX\˜ÚÜ[ˆÛ\ÜÓ˜[YOH›Y[K\ÙX\˜ÚZXÛÛˆˆ\šXKZY[HYH¸£%OÜÜ[[œ]™Y^ÛY[TÙX\˜Ú™YŸH\OHœÙX\˜ÚˆX^[™İ^ÌLH˜[YO^ÛY[TÙX\˜ÚHÛÚ[™ÙO^ÙOOœÙ]Y[TÙX\˜Ú
K\™Ù]˜[YJ_HÛ’Ù^QİÛ^ÛÛ“Y[TÙX\˜ÚÙ^_HXÙZÛ\H¶+6,ö*¶+6b6ã6,ö,vã6.H6-v`v+v)ö*¸ )ˆˆ\šXK[X™[H¶+6,ö*¶+6b6+ö,H6-v`v+v)ö*ˆ6o¶a¶aˆ\šXKXÛÛ›ÛÏHœ[™[[˜]šYØ][Ûˆ‹ÏÛY[TÙX\˜Ú	‰]Ûˆ\OH˜]ÛˆˆÛÛXÚÏ^Ê
OOÜÙ]Y[TÙX\˜Ú
ˆŠNÛY[TÙX\˜Ú™Y‹˜İ\œ™[Ë™›Øİ\Ê
Nß_H\šXK[X™[H¶o¶)öªH6ªv,v+öaˆ6+6,ö*¶+6b6ã6ava¶b°åÏØ]ÛŸOÙ]‚ˆ]Ûˆ\OH˜]ÛˆˆÛ\ÜÓ˜[YOH›Y[K\ÙX\˜Ú]šYÙÙ\ˆˆ\šXK[X™[H¶*6)ö,ˆ6ªv,v+öaˆ6+6,ö*¶+6b6ã6ava¶bˆÛÛXÚÏ^Ê
OOÜÙ]ÚYX˜\ÛÛ\ÙY
˜[ÙJNÜÙ][Y[İ]


OO›Y[TÙX\˜Ú™Y‹˜İ\œ™[Ë™›Øİ\Ê
K
Nß_O¸£%OØ]Û‚ˆÛY[T]Y\I‰]ˆÛ\ÜÓ˜[YOH›Y[K\™\İ[XÛİ[ˆ›ÛOHœİ]\ÈÙ˜JX]Ú[™ÓY[PÛİ[
_H6-v`v+vaÈ6o¶ã6+ö)È6-6+ÏÙ]ŸBˆ]Ûˆ\OH˜]ÛˆˆÛ\ÜÓ˜[YOHœÚYX˜\‹]ÙÙÛHˆ]O^ÜÚYX˜\ÛÛ\ÙYÈ¶*6)ö,¶«ö,v+ö)öa¶+öaˆ6ava¶b6ã6ªv)öavaˆ¶avã6a¶ã6av)öã6,ˆ6ªv,v+öaˆ6ava¶bŸH\šXK[X™[^ÜÚYX˜\ÛÛ\ÙYÈ¶*6)ö,¶«ö,v+ö)öa¶+öaˆ6ava¶b6ã6ªv)öavaˆ¶avã6a¶ã6av)öã6,ˆ6ªv,v+öaˆ6ava¶bŸHÛÛXÚÏ^İÙÙÛTÚYX˜\ÛÛ\ÙYOÜ[ˆ\šXKZY[HYHÜÚYX˜\ÛÛ\ÙYÈ¸¡éHˆ¸¡åŸOÜÜ[Ü[ˆÛ\ÜÓ˜[YOHœÚYX˜\‹]ÙÙÛK[X™[ÜÚYX˜\ÛÛ\ÙYÈ¶*6)ö,¶«ö-6*ˆ6ava¶bˆ¶avã6a¶ã6av)öã6,ˆ6ava¶bŸOÜÜ[Ø]Û‚ˆ˜]ˆ™Y^ÛY[S˜]”™YŸHYHœ[™[[˜]šYØ][ÛˆˆÛ\ÜÓ˜[YOH›˜]ˆˆ\šXK[X™[H¶-v`v+v)ö*ˆ6av+öã6,vã6*ˆˆİ[O^ŞÙ›^Œ__OÛY[TÙXİ[ÛœË›X\

İ]KÜ×JOOÈÛÛœİÜ[HH[Y[T]Y\_H[Ü[”ÙXİ[ÛœÖİ]WNÂˆ™]\›Š]ˆÙ^O^İ]_HÛ\ÜÓ˜[YO^È›˜]œÙXÈŠÊÜ[ÈˆÜ[ˆˆˆŠ_O‚ˆ]ÛˆÛ\ÜÓ˜[YOH›˜]œÙXËZXYˆÛÛXÚÏ^Ê
OOœÙ]Ü[”ÙXİ[ÛœÊİ\O˜İ\–İ]WOŞßNÖİ]WNY_J_H\šXKY^[™Y^ÛÜ[ŸO‚ˆÜ[İ]_OÜÜ[Ü[ˆÛ\ÜÓ˜[YOH›˜]œÙXË[Y]HÜ[ˆÛ\ÜÓ˜[YOH›˜]œÙXËXÛİ[Ù˜JÜË›[™İ
_OÜÜ[Ü[ˆÛ\ÜÓ˜[YOH›˜]‹XÚ]œ›Ûˆ¸ .OÜÜ[ÜÜ[‚ˆØ]Û‚ˆ]ˆÛ\ÜÓ˜[YOH›˜]œÙXËX›ÙHˆ\šXKZY[^È[Ü[ŸHİ[O^ŞÛX^ZYÚ›Ü[Ø	ÚÜË›[™İ
Œ\‰Ì	ËÜXÚ]N›Ü[ÌNŒ_O‚ˆÚÜË›X\
ÏO]ÛˆÙ^O^ÚßHX’[™^^ÛÜ[Ì‹L_H]O^Õ’QUÔÖÚ×KH\šXKXİ\œ™[^İšÏOOZÏÈœYÙH[™Yš[™YHÛ\ÜÓ˜[YO^È›˜]š][HŠÊšÏOOZÏÈ›ÛˆˆˆŠ_HÛÛXÚÏ^Ê
OO˜ÛÜÙSÛ”XÚÊÊ_OÜ[ˆÛ\ÜÓ˜[YOHšXÈÒN
QS•WÒPÓÓ”ÖÚ×J_OÜÜ[Ü[ˆÛ\ÜÓ˜[YOH›˜]›X™[Õ’QUÔÖÚ×KOÜÜ[Ø]ÛŠ_BˆÙ]‚ˆÙ]ŠNÈJ_BˆÛY[T]Y\I‰›X]Ú[™ÓY[PÛİ[OOL	‰Û\ÜÓ˜[YOH›Y[KY[\Hˆ›ÛOHœİ]\È¶-v`v+vaø #6)öã6o¶ã6+ö)È6a¶-6+Ëˆ6.v*6)ö,v*ˆ6+öã6«ö,vã6+6,ö*¶+6b6ªva¶ã6+ËÜŸBˆ]ÛˆÛ\ÜÓ˜[YOH›˜]š][HÙÛİ]Z][HˆÛÛXÚÏ^Ø\Ş[˜Ê
OOİ^Ø]ØZ]ØÛX\•ÙX”Ù\ÜÚ[ÛŠ
NÜÙ]YJ[
NßXØ]Ú
J^Ø[\
K›Y\ÜØYÙJNß__OÜ[ˆÛ\ÜÓ˜[YOHšXÈÒN
	ÛÙÛİ]YÛÜ‰Ê_OÜÜ[Ü[ˆÛ\ÜÓ˜[YOH›˜]›X™[¶+¶,vb6+ÜÜ[Ø]ÛÛ˜]‚ˆ]ˆÛ\ÜÓ˜[YOH˜\X˜\ˆ‚ˆ]¶*6,va¶)öavaø #6a¶b6ã6,öã6b6,v)öaø #6)öa¶+ö)ö,¶ã6-6+öaÈ6*¶b6,ö-È6-6,vªv*ˆ6av*6ã6aˆ6-6)ö*ˆ6av-6aö+È
6+¶,v+ö)ö+È6ìví6ì6íJOÙ]‚ˆ]ˆİ[O^ŞÛX\™Ú[•ÜÜXÚ]N‹__O¶a¶,ö+¶aöe6,ö)öã6*ˆÊÚ[™İË—×ÚX[	‰Ú[™İË—×ÚX[œÚ]Wİ™\œÚ[ÛŠOÙ˜JÚ[™İË—×ÚX[œÚ]Wİ™\œÚ[ÛŠNˆ¸ %ŸH0­ÈÜ[ˆİ[O^ŞØÛÛÜŠÚ[™İË—×ÚX[ÈˆÌM˜L˜HˆˆÙLÍÙHŠ__OİÚ[™İË—×ÚX[È¶av*¶-va6*6aÈ6,ö,vb6,Hˆ¶`¶-ö.HŸOÜÜ[Ù]‚ˆÙ]‚ˆØ\ÚYO‚ˆXZ[ˆÛ\ÜÓ˜[YOH›XZ[ˆ]ˆÛ\ÜÓ˜[YOHÜ‚ˆ]Ûˆ™Y^ÛY[P]Û”™YŸHÛ\ÜÓ˜[YOH˜\™Ù\ˆˆ\šXK[X™[^Ù˜]Ù\È¶*6,ö*¶aˆ6ava¶b6ã6-v`v+v)ö*ˆˆ¶*6)ö,ˆ6ªv,v+öaˆ6ava¶b6ã6-v`v+v)ö*ˆŸH\šXKY^[™Y^Ù˜]Ù\ŸHÛÛXÚÏ^Ê
OOÜÙ]ÚYX˜\ÛÛ\ÙY
˜[ÙJNÜÙ]˜]Ù\ŠOˆY
Nß_Oİ™ÈšY]Ğ›ŞHŒˆÚYHŒˆZYÚHŒˆ\šXKZY[HYHˆš[H››Û™Hˆİ›ÚÙOH˜İ\œ™[ÛÛÜˆˆİ›ÚÙUÚYHŒˆˆİ›ÚÙS[™XØ\Hœ›İ[™]H“MšM“MLšM“MNMˆ‹ÏÜİ™ÏØ]Û‚ˆ]ˆÛ\ÜÓ˜[YOHœYÙKZXY[™È]ˆÛ\ÜÓ˜[YOHœYÙKXœ™XYÜ[Xˆ¶o¶a¶a6av+öã6,vã6*ˆÜ[ˆ\šXKZY[HYH‹ÏÜÜ[ˆØİ\œ™[ÙXİ[ÛË–Ì_¶+¶-öã6)ö,HŸOÙ]Õ’QUÔÖİš×KOÚÙ]‚ˆ]ˆÛ\ÜÓ˜[YOH˜XØÛİ[[Y[K]Ü˜\ˆ™Y^ØXØÛİ[™YŸO]Ûˆ\OH˜]ÛˆˆÛ\ÜÓ˜[YOHÚÈXØÛİ[]šYÙÙ\ˆˆ\šXK[X™[^Éöava¶b6ã6+v,ö)ö*6ªv)ö,v*6,vã	ÊÛYK›˜[Y_H\šXKZ\ÜÜ\H›Y[Hˆ\šXKY^[™Y^ØXØÛİ[Ü[ŸHÛÛXÚÏ^Ê
OOœÙ]XØÛİ[Ü[ŠOˆ^
_OÜ[ÛYK›˜[Y_H8 %ÛYKœ›Û_^ÛYKœ˜[š×Üİ\œÏÈˆ0­ÈŠÈ¸¦!H‹œ™\X]
X]›X^
X]›Z[ŠK
ÛYKœ˜[š×Üİ\œÊJJNˆˆŸOÜÜ[]ˆÛ\ÜÓ˜[YOH˜]ˆ]][XØ]Y]˜]\ˆ\›^ÛYKœİßH˜[YO^ÛYK›˜[Y_KÏÙ]İ™ÈšY]Ğ›ŞHŒˆÚYHŒMˆˆZYÚHŒMˆˆ\šXKZY[HYHˆš[H››Û™Hˆİ›ÚÙOH˜İ\œ™[ÛÛÜˆˆİ›ÚÙUÚYHŒˆ]H›MˆHˆˆ‹Mˆ‹ÏÜİ™ÏØ]Û‚ˆØXØÛİ[Ü[‰‰]ˆÛ\ÜÓ˜[YOH˜XØÛİ[Y›ÜİÛˆˆ›ÛOH›Y[H]ˆÛ\ÜÓ˜[YOH˜XØÛİ[Y›ÜİÛ‹ZXYÛYK›˜[Y_OÛX[ÛYKœ›Û_OÜÛX[Ù]]Ûˆ›ÛOH›Y[Z][Hˆ\OH˜]ÛˆˆÛÛXÚÏ^Ê
OOÜÙ]XØÛİ[Ü[Š˜[ÙJNÜÙ]\ÜİÛÜ™X[ÙÊYJNß_O¶*¶.¶ã6ã6,H6,vav,ˆ6.v*6b6,OØ]Û]Ûˆ›ÛOH›Y[Z][Hˆ\OH˜]ÛˆˆÛ\ÜÓ˜[YOH˜XØÛİ[[ÙÛİ]ˆÛÛXÚÏ^Ø\Ş[˜Ê
OOÜÙ]XØÛİ[Ü[Š˜[ÙJNİ^Ø]ØZ]ØÛX\•ÙX”Ù\ÜÚ[ÛŠ
NÜÙ]YJ[
NßXØ]Ú
J^Ø[\
K›Y\ÜØYÙJNß__O¶+¶,vb6+6)ö,ˆ6b6*8 #6,ö)öã6*Ø]ÛÙ]ŸBˆÙ]Ù]‚ˆÜ\ÜİÛÜ™X[ÙÉ‰XØÛİ[\ÜİÛÜ™X[ÙÈÛÛÜÙO^Ê
OOœÙ]\ÜİÛÜ™X[ÙÊ˜[ÙJ_KÏŸBˆ]ˆYHœ[™[XÛÛ[ˆÛ\ÜÓ˜[YOHœYÙKXÛÛ[ˆ]K\YÙO^İšßHX’[™^^ËL_OšY]ÈØ[“˜]šYØ]O^ØØ[ŸKÏÙ]ÛXZ[Ù]ŠNÂŸB‚˜ÛÛœİS‘SĞ•RSÕ‘T”ÒSÓˆHŒ‹ŒÂ‹Êˆ6+¶-öã6)ö,Nˆ6*¶-¶avã6aˆ6avã8 #6ªva¶+È6*6.v+È6)ö,ˆ6aö,H6*6)ö,H6)öa¶*¶-6)ö,H6a¶,ö+¶aöe6+6+öã6+ö#6ªv)ö,v*6,H6*6)È6)öb6a6ã6aˆ6*6)ö,H6*6)ö,ˆ6ªv,v+öa‹öb6,vb6+È6*6aÈ6o¶a¶a6#ˆ6a¶,ö+¶aöe6*¶)ö,¶aöe6`v)öã6a8 #6aö)È
6a¶aÈ6a¶,ö+¶aöe6ªv-8 #6-6+öaöe6`¶+öã6avã6av,vb6,v«ö,JH6,v)È6*6*6ã6a¶+È8 %6*6+öb6aˆ6)öã6a¸ #6ªvaÈ6av+6*6b6,H6-6b6+È6+öb6*6)ö,vaÈ6b6)ö,v+È6-6b6+ö#ˆ6¡¶b6aˆ6)öã6aˆ6*6,v,v,öã6aöavã6-6aÈ6o¶ã6-6)ö,ˆ6a¶av)öã6-6-v`v+vaöe6b6,vb6+È6)öa¶+6)öaH6avã8 #6-6b6+Ëˆ
‹Â˜\Ş[˜È[˜İ[ÛˆÚ[œİ\™Qœ™\ÚZ[

^Âˆ^ÂˆYŠJÚ[™İË—×ÚX[	‰Ú[™İË—×ÚX[œÚ]Wİ™\œÚ[ÛŠJ\™]\›ÂˆÛÛœİÙ\™\•Tİš[™ÊÚ[™İË—×ÚX[œÚ]Wİ™\œÚ[ÛŠNÂˆYŠÙ\™\•OOTS‘SĞ•RSÕ‘T”ÒSÓŠ\™]\›ÂˆYŠÙ\ÜÚ[Û”İÜ˜YÙK™Ù]][J	ÚÚÜ™[ØYYÙ›Ü—ÉÊÜÙ\™\•ŠOOOIÌIÊ\™]\›ÈËÈ6)ö,ˆ6+va6`¶aöe6,v`v,v-6*6ã8 #6o¶)öã6)öaˆ6+6a6b6«öã6,vã6avã8 #6ªva¶+ÂˆÙ\ÜÚ[Û”İÜ˜YÙKœÙ]][J	ÚÚÜ™[ØYYÙ›Ü—ÉÊÜÙ\™\•‹	ÌIÊNÂˆYŠÚ[™İË˜ØXÚ\Ê^İ^ØÛÛœİ˜[Y\ÏX]ØZ]ØXÚ\ËšÙ^\Ê
NØ]ØZ]›ÛZ\ÙK˜[
˜[Y\Ë›X\
O˜ØXÚ\Ë™[]JŠJJNßXØ]Ú
J^ß_BˆØØ][Û‹š™Y[ØØ][Û‹œ]˜[YJÉÏ×İIÊÙ[˜ÛÙUT’PÛÛ\Û™[
Ù\™\•ŠJÉÉ—İIÊÑ]K››İÊ
NÂˆXØ]Ú
J^ßBŸB˜\Ş[˜È[˜İ[ÛˆÚ›Ü˜ÙQœ™\Ú™[ØYY\“ÙÚ[Š
^Âˆ^ÂˆYŠÚ[™İË˜ØXÚ\Ê^ØÛÛœİ˜[Y\ÏX]ØZ]ØXÚ\ËšÙ^\Ê
NØ]ØZ]›ÛZ\ÙK˜[
˜[Y\Ë›X\
O˜ØXÚ\Ë™[]JŠJJNßBˆXØ]Ú
J^ßBŸB‚Š\Ş[˜È

OOÂˆÛÛœİÚÈH]ØZ]ÚXÚĞÛÛ›™Xİ[ÛŠ
NÂˆÛÛœİ›ÛİHØİ[Y[™Ù][[Y[RY
œ›ÛİŠNÂˆYŠ[ÚÊ^ÈÛÛœİØY\YØİ[Y[™Ù][[Y[RY
šÚZ[š]X[[ØY\ˆŠNÈYŠØY\ŠHØY\‹˜Û\ÜÓ\İ˜Y
šÚ[ØY\‹ZYHŠNÈ›Ûİš[›™\’SH	Ï]ˆİ[OH›Z[‹ZZYÚŒLšÙ\Ü^N™ÜšYÜXÙKZ][\Î˜Ù[\İ^X[YÛ˜Ù[\ÜY[™ÎŒÙ›ÛY˜[Z[N•˜^š\›X]ˆ]ˆİ[OH˜ÛÛÜˆÙLŒØM¶)ö*¶-v)öa6*6aÈ6,ö,vb6,H6*6,v`¶,v)ö,H6a¶-6+ÏÚİ[OH˜ÛÛÜˆÍ˜ÎLÛX^]ÚYŒÛ[™KZZYÚŒˆ¶)öã6aˆ6o¶a¶a6*6)öã6+È6)ö,ˆ6(¶+ö,v,È6,ö,vb6,H6*6)ö,ˆ6-6b6+È
6av*öaÎ‹ËØ\[İ\ÙYš\İ\‹š\‹ÊKˆ6a6-ö`v)öbÈ6(¶+ö,v,È‹Ø\KÚX[Øˆ6,v)È6*6,v,v,öã6ªva¶ã6+È6b6av-öav)¶aˆ6-6b6ã6+È6a¶-v*6ªv)öava6-6+öaÈ6)ö,ö*‹ÜÙ]Ù]‰ÎÈ™]\›ÈBˆ]ØZ]Ú[œİ\™Qœ™\ÚZ[

NÂˆÛÛœÛÛK›ÙÊ”S‘S•RSˆ‹S‘SĞ•RSÕ‘T”ÒSÓŠNÂˆ™XXİÓK˜Ü™X]T›Ûİ
›Ûİ
Kœ™[™\Š\ÏŠNÈ™\]Y\İ[š[X][Û‘œ˜[YJ

OOœ™\]Y\İ[š[X][Û‘œ˜[YJ

OOØÛÛœİØY\YØİ[Y[™Ù][[Y[RY
šÚZ[š]X[[ØY\ˆŠNÚYŠØY\Š[ØY\‹˜Û\ÜÓ\İ˜Y
šÚ[ØY\‹ZYHŠNßJJNÂŸJJ
NÂ‚‹ËÈTÖKTÖSÎˆÛÛ\Z[ÈØ[›ÛšXØ[[Ù[HŒB