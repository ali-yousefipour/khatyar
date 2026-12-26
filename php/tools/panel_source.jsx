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
    if(canvas){canvas.setAttribute('data-chart-error','true');canvas.setAttribute('aria-label','بارگذاری نمودار ناموفق بود؛ صفحه را دوباره باز کنید.');}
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

// چاپ حرفه‌ای با سربرگ (لوگو + عنوان سازمان + تاریخ تولید) — برای استفادهٔ مشترک در همهٔ گزارش‌ها
function printLetterhead(reportTitle, bodyHtml, opts){
  const a=document.getElementById("print-area"); if(!a) return;
  const orgTitle=document.title||"سامانه مدیریت و نظارت بر خطوط و نیروهای اجرایی تاکسیرانی";
  const logo=(window.__brandLogo)||"";
  const now=new Date();
  const dateStr=now.toLocaleDateString("fa-IR")+" — "+now.toLocaleTimeString("fa-IR",{hour:"2-digit",minute:"2-digit"});
  a.innerHTML=`<div style="padding:26px;font-family:Vazirmatn,sans-serif;color:#1c2530">
    <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid #0e8a6a;padding-bottom:14px;margin-bottom:18px">
      <div style="display:flex;align-items:center;gap:12px">
        ${logo?`<img src="${logo}" style="width:52px;height:52px;object-fit:contain;border-radius:10px"/>`:""}
        <div><div style="font-weight:800;font-size:16px">${orgTitle}</div>
          <div style="font-size:11px;color:#667085;margin-top:2px">گزارش رسمی سامانه — قابل استناد اداری</div></div>
      </div>
      <div style="text-align:left;font-size:11px;color:#667085">تاریخ تولید گزارش<br/><b style="color:#1c2530;font-size:12px">${dateStr}</b></div>
    </div>
    <h2 style="text-align:center;font-size:17px;margin:0 0 4px">${reportTitle}</h2>
    ${opts&&opts.subtitle?`<p style="text-align:center;color:#667085;font-size:12px;margin:0 0 16px">${opts.subtitle}</p>`:'<div style="margin-bottom:16px"></div>'}
    ${bodyHtml}
    <div style="margin-top:28px;padding-top:10px;border-top:1px solid #e4e7ec;font-size:10px;color:#98a2b3;text-align:center">این گزارش به‌صورت خودکار از سامانهٔ مدیریت خطوط و نیروهای اجرایی تاکسیرانی تولید شده است.</div>
  </div>`;
  window.print();
}

/* ============================================================
   لایهٔ API — حالت واقعی به‌صورت خودکار تشخیص داده می‌شود:
   اگر پنل پشت سرور سرو شود (/api/health پاسخ دهد) همه‌چیز واقعی است،
   و اگر فایل به‌تنهایی باز شود، به حالت دموی نمونه برمی‌گردد.
   ============================================================ */
const API_BASE = '/api';
const tok = () => { const token=localStorage.token||''; return { Authorization: 'Bearer '+token, 'X-Access-Token': token }; };
// کش کوتاه‌مدت برای کاهش درخواست‌های تکراری (لیست کاربران/خطوط و …) → سرعت بیشتر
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
    if([429,502,503,504].includes(r.status))throw Object.assign(new Error('سرور موقتاً در دسترس نیست؛ کمی بعد دوباره تلاش کنید.'),{status:r.status});
    throw Object.assign(new Error('پاسخ JSON معتبر از سرور دریافت نشد.'),{status:r.status});
  }
}
let _browserRenewalInFlight=null;
async function _renewBrowserSession(){
  if(_browserRenewalInFlight)return _browserRenewalInFlight;
  _browserRenewalInFlight=(async()=>{
  const legacyRefresh=localStorage.getItem('refresh_token')||'';
  const beforeToken=localStorage.token||'';
  if(localStorage.getItem('kh_web_idle_expired')==='1'&&!beforeToken)throw Object.assign(new Error('نشست منقضی شده است'),{status:401});
  const rawFetch=window.__KHATYAR_NATIVE_FETCH__||fetch;
  const controller=new AbortController();const renewalTimer=setTimeout(()=>controller.abort(),8000);
  try{
  const rr=await rawFetch(API_BASE+'/session/renew',{signal:controller.signal,
    method:'POST',credentials:'same-origin',cache:'no-store',
    headers:{'content-type':'application/json','accept':'application/json','cache-control':'no-store','X-Khatyar-Cookie-Session':'1'},
    body:JSON.stringify(legacyRefresh?{refresh:legacyRefresh}:{}),
  });
  const d=await _readJsonResponse(rr);
  if(!rr.ok||!d.access) throw Object.assign(new Error(d.error||'تمدید نشست ناموفق بود'),{status:rr.status});
  if((localStorage.token||'')!==beforeToken||localStorage.getItem('kh_web_idle_expired')==='1')throw Object.assign(new Error('نشست تغییر کرده است'),{status:401});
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
  if(!result.ok) throw new Error('خروج امن انجام نشد؛ اتصال به سرور را بررسی کنید.');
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
      if(!r.ok)throw Object.assign(new Error(v.error||v.message||(r.status===503?'سرور موقتاً شلوغ است؛ دوباره تلاش کنید.':'خطای سرور (HTTP '+r.status+')')),{status:r.status});
      if(ttl&&epoch===_readEpoch&&token===(localStorage.token||''))_cache[key]={t:Date.now(),v,token};
      return v;
    }catch(error){if(controller&&controller.signal.aborted)throw new Error('زمان دریافت اطلاعات پایان یافت؛ دوباره تلاش کنید.');if(error?.name==='TypeError')throw new Error('ارتباط با سرور برقرار نشد. اتصال شبکه را بررسی کنید و دوباره تلاش کنید.');throw error;}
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
  const job=progress?.begin('در حال دریافت فایل گزارش',{stage:'در حال دریافت و آماده‌سازی فایل…',delay:400});
  try{
    const r=await fetch(API_BASE+path,{headers:tok(),cache:'no-store'});
    if(!r.ok){let m='خطا در دریافت خروجی';try{const j=await r.json();m=j.error||j.message||m}catch(_){}throw new Error(m)}
    const blob=await r.blob(); const url=URL.createObjectURL(blob); const a=document.createElement('a');
    a.href=url; a.download=filename||'report.xlsx'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }finally{if(job!=null)progress.end(job);}
}
function exportXlsx(rows, sheetName, filename){
  if(typeof XLSX==='undefined') throw new Error('کتابخانه خروجی Excel بارگذاری نشده است');
  const ws=XLSX.utils.json_to_sheet(rows); const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,ws,String(sheetName||'گزارش').slice(0,31)); XLSX.writeFile(wb,filename);
}
async function SEND(method,p,body){
  const mutation=/^(PUT|PATCH|DELETE|POST)$/i.test(method)&&!/(?:\/session\/|\/check-leave-window|\/preview(?:\/|$)|\/validate(?:\/|$)|\/search(?:\/|$)|\/test(?:\/|$)|\/export(?:\/|$))/i.test(p);
  try{
    const r = await _fetchWithAuth(API_BASE+p,{method,headers:{'content-type':'application/json'},body:body?JSON.stringify(body):undefined});
    const v = await _readJsonResponse(r);
    if(!r.ok||v?.ok===false||v?.success===false) throw new Error(v?.error||v?.message||'خطای سرور');
    _invalidateCache();
    if(mutation&&v&&(v.ok===true||v.success===true||v.id!=null))window.KhatyarToast?.success(method==='DELETE'?'حذف با موفقیت انجام شد.':'عملیات با موفقیت انجام شد.');
    return v;
  }catch(error){if(mutation)window.KhatyarToast?.error(error.message||'ذخیره‌سازی ناموفق بود.');throw error;}
}
// باز کردن تصویر؛ اگر مسیر فایل فیزیکی (/api/media) باشد با توکن دریافت و در تب جدید باز می‌شود؛
// اگر data URI (base64 قدیمی) باشد مستقیماً باز می‌شود.
async function openMediaUrl(url){
  if(!url) return;
  if(url.indexOf('data:')===0){ const w=window.open(); if(w) w.document.write('<img src="'+url+'" style="max-width:100%"/>'); return; }
  try{
    const full = url.indexOf('/api/')===0 ? (API_BASE.replace(/\/api$/,'')+url) : url;
    const r = await fetch(full,{headers:tok()});
    if(!r.ok) throw new Error('خطا در دریافت تصویر');
    const blob = await r.blob(); const obj = URL.createObjectURL(blob);
    window.open(obj,'_blank');
    setTimeout(()=>URL.revokeObjectURL(obj), 60000);
  }catch(e){ alert(e.message||'خطا در نمایش تصویر'); }
}
// بررسی اتصال به سرور (بدون حالت دمو؛ در صورت قطع اتصال خطا نمایش داده می‌شود)
async function checkConnection(){
  for (const url of [API_BASE+'/health','/health']) {
    const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),8000);
    try { const r=await fetch(url,{cache:'no-store',signal:controller.signal}); if(r.ok){ window.__health=await r.json().catch(()=>({})); return true; } } catch(e){}finally{clearTimeout(timer);}
  }
  return false;
}

const db = {
  // نکته: بدنهٔ ورود به‌جای JSON با فرم urlencoded ارسال می‌شود، چون WAF هاست درخواست‌های
  // POST با Content-Type: application/json را (به‌خصوص برای فیلدهای شبیه به فرم ورود) مسدود
  // می‌کند؛ با تست مستقیم روی سرور واقعی تأیید شد که فرم urlencoded بدون مشکل عبور می‌کند.
  webLoginConfig: ()=> GET('/session/web-login-config'),
  loginPassword: async(username,password)=>{
    const u=String(username||'').trim(), p=String(password||'');
    if(!u) throw new Error('نام کاربری را وارد کنید');
    if(!p) throw new Error('کلمه عبور را وارد کنید');
    let deviceId=localStorage.getItem('kh_web_device_id');
    if(!deviceId){ deviceId=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():('web-'+Date.now()+'-'+Math.random().toString(36).slice(2)); localStorage.setItem('kh_web_device_id',deviceId); }
    const r=await (window.__KHATYAR_NATIVE_FETCH__||fetch)(API_BASE+'/session/start',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json','accept':'application/json','cache-control':'no-store','X-Khatyar-Cookie-Session':'1'},body:JSON.stringify({username:u,password:p,device_id:deviceId,device_type:'web'}),cache:'no-store'});
    const d=await _readJsonResponse(r); if(!r.ok) throw new Error(d.error||d.message||('ورود ناموفق بود (HTTP '+r.status+')'));
    if(!d.access) throw new Error('پاسخ ورود ناقص است: توکن دریافت نشد.');
    localStorage.token=d.access; localStorage.removeItem('refresh_token'); localStorage.removeItem('kh_web_idle_expired'); window.KhatyarWebIdle?.sync(); _invalidateCache(); return d;
  },
  webLoginOtpRequest: async(username)=>{
    const u=String(username||'').trim(); if(!u) throw new Error('نام کاربری را وارد کنید');
    const r=await (window.__KHATYAR_NATIVE_FETCH__||fetch)(API_BASE+'/session/otp-request',{method:'POST',headers:{'content-type':'application/json','accept':'application/json','cache-control':'no-store'},body:JSON.stringify({username:u}),cache:'no-store'});
    const d=await _readJsonResponse(r); if(!r.ok) throw new Error(d.error||d.message||('ارسال کد ناموفق بود (HTTP '+r.status+')')); return d;
  },
  webLoginOtpVerify: async(username,code)=>{
    const u=String(username||'').trim(), c=String(code||'').trim();
    const latin=c.replace(/[۰-۹]/g,d=>'0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(d)]);
    if(!u) throw new Error('نام کاربری را وارد کنید');
    if(!/^\d{6}$/.test(latin)) throw new Error('کد شش‌رقمی را وارد کنید');
    let deviceId=localStorage.getItem('kh_web_device_id');
    if(!deviceId){ deviceId=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():('web-'+Date.now()+'-'+Math.random().toString(36).slice(2)); localStorage.setItem('kh_web_device_id',deviceId); }
    const r=await (window.__KHATYAR_NATIVE_FETCH__||fetch)(API_BASE+'/session/otp-verify',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json','accept':'application/json','cache-control':'no-store','X-Khatyar-Cookie-Session':'1'},body:JSON.stringify({username:u,code:latin,device_id:deviceId}),cache:'no-store'});
    const d=await _readJsonResponse(r); if(!r.ok) throw new Error(d.error||d.message||('تأیید کد ناموفق بود (HTTP '+r.status+')'));
    if(!d.access) throw new Error('پاسخ ورود ناقص است: توکن دریافت نشد.');
    localStorage.token=d.access; localStorage.removeItem('refresh_token'); localStorage.removeItem('kh_web_idle_expired'); window.KhatyarWebIdle?.sync(); _invalidateCache(); return d;
  },
  restoreSession: async()=>{
    const access=localStorage.token||'';
    if(!access&&localStorage.getItem('kh_web_idle_expired')==='1')return null;
    const me=async()=>{
      const r=await (window.__KHATYAR_NATIVE_FETCH__||fetch)(API_BASE+'/auth/me',{headers:tok(),cache:'no-store',credentials:'same-origin'});
      const d=await _readJsonResponse(r);
      if(!r.ok)throw Object.assign(new Error(d.error||d.message||'نشست نامعتبر است'),{status:r.status});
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
    const v=await _readJsonResponse(r); if(!r.ok) throw new Error(v.error||v.message||'خطا در بارگذاری فیش');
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
    if(!r.ok||!v?.ok)throw new Error(v?.error||v?.message||'پردازش صف ناموفق بود');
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
    if(!Number.isSafeInteger(numericId) || numericId <= 0) return Promise.reject(new Error('شناسه پرسنل معتبر نیست؛ لطفاً شخص را دوباره انتخاب کنید.'));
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
      const v=await _readJsonResponse(r);if(!r.ok||v?.ok!==true)throw new Error(v?.error||v?.message||'خطا در بارگذاری فایل');
      _invalidateCache();return v;
    }); },
};

// تبدیل تاریخ میلادی ذخیره‌شده به نمایش شمسی
// فشرده‌سازی خودکار عکس قبل از آپلود (کاهش ابعاد و کیفیت)
async function compressImage(file, maxDim=1280, quality=0.6){
  if(!file || !file.type || file.type.indexOf('image/')!==0) return await fileToDataUrl(file);
  const dataUrl=await fileToDataUrl(file);
  return await new Promise(res=>{ const img=new Image(); img.onload=()=>{ let {width:w,height:h}=img;
    if(w>h && w>maxDim){ h=Math.round(h*maxDim/w); w=maxDim; } else if(h>maxDim){ w=Math.round(w*maxDim/h); h=maxDim; }
    const cv=document.createElement('canvas'); cv.width=w; cv.height=h; cv.getContext('2d').drawImage(img,0,0,w,h);
    res(cv.toDataURL('image/jpeg',quality)); }; img.onerror=()=>res(dataUrl); img.src=dataUrl; });
}
function fileToDataUrl(file){ return new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(file); }); }
// ---- ابزار تاریخ شمسی (تبدیل + انتخابگر) ----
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
const J_MONTHS=["فروردین","اردیبهشت","خرداد","تیر","مرداد","شهریور","مهر","آبان","آذر","دی","بهمن","اسفند"];
function todayJ(){ const n=new Date(); return gregToJalali(n.getFullYear(),n.getMonth()+1,n.getDate()); }
function previousJalaliDay(parts){ const [gy,gm,gd]=jalaliToGreg(...parts); const date=new Date(gy,gm-1,gd,12); date.setDate(date.getDate()-1); return gregToJalali(date.getFullYear(),date.getMonth()+1,date.getDate()); }
function todayJStr(){ const [y,m,d]=todayJ(); return `${y}/${String(m).padStart(2,"0")}/${String(d).padStart(2,"0")}`; }
function isoFromJ(jy,jm,jd){ const [gy,gm,gd]=jalaliToGreg(jy,jm,jd); return `${gy}-${String(gm).padStart(2,"0")}-${String(gd).padStart(2,"0")}`; }
function jLabel(iso){ if(!iso)return""; const [y,m,d]=iso.split("-").map(Number); const [jy,jm,jd]=gregToJalali(y,m,d); return `${jy}/${String(jm).padStart(2,"0")}/${String(jd).padStart(2,"0")}`; }
function seniorityLabel(iso){ if(!iso)return""; const d=new Date(String(iso).replace(' ','T')); if(isNaN(d))return""; const now=new Date(); let mo=(now.getFullYear()-d.getFullYear())*12+(now.getMonth()-d.getMonth()); if(now.getDate()<d.getDate())mo--; if(mo<0)return"تاریخ نامعتبر"; const y=Math.floor(mo/12),m=mo%12; return `سنوات: ${fa(y)} سال و ${fa(m)} ماه`; }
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
      <div style={{display:'grid',gridTemplateColumns:'36px 1fr 36px',gap:6,alignItems:'center',marginBottom:8}}><button type="button" className="btn g" onClick={()=>shift(-1)}>‹</button><div style={{display:'flex',gap:6,justifyContent:'center'}}><select className="input" value={view.m} onChange={e=>setView(v=>({...v,m:+e.target.value}))} style={{padding:'6px 8px',fontSize:11,maxWidth:120}}>{J_MONTHS.map((m,i)=><option key={i+1} value={i+1}>{m}</option>)}</select><select className="input" value={view.y} onChange={e=>setView(v=>({...v,y:+e.target.value}))} style={{padding:'6px 8px',fontSize:11,maxWidth:90}}>{years.map(y=><option key={y} value={y}>{fa(y)}</option>)}</select></div><button type="button" className="btn g" onClick={()=>shift(1)}>›</button></div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:3,marginBottom:5}}>{['ش','ی','د','س','چ','پ','ج'].map(x=><span key={x} style={{textAlign:'center',fontSize:10,fontWeight:800,color:'var(--muted)'}}>{x}</span>)}</div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:3}}>{cells}</div>
      <div style={{display:'flex',justifyContent:'space-between',marginTop:9,paddingTop:9,borderTop:'1px solid var(--line)'}}><button type="button" className="btn g" onClick={()=>{emit(ty,tm,td);setView({y:ty,m:tm});setOpen(false);}}>امروز</button><button type="button" className="btn t" onClick={()=>setOpen(false)}>بستن</button></div>
    </div>;
  return <span ref={triggerRef} style={{position:'relative',display:'inline-block',width:'100%',minWidth:0}}>
    <input className="input" readOnly value={label()} placeholder={placeholder||'تاریخ'} onClick={()=>setOpen(v=>!v)} style={{cursor:'pointer',maxWidth:150,width:'100%'}}/>
    {value&&<button type="button" onClick={()=>onChange('')} style={{position:'absolute',left:6,top:8,background:'none',border:0,cursor:'pointer',color:'var(--muted)',zIndex:2}}>✕</button>}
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
  if(value===null||value===undefined||value==='') return '—';
  try { return fj(value) || '—'; } catch(e) { return String(value||'—'); }
}
function faTime(value){
  if(value===null||value===undefined||value==='') return "—";
  try{
    const raw=String(value).trim();
    const timeOnly=raw.match(/(?:^|\s|T)(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if(timeOnly) return faPlain(String(timeOnly[1]).padStart(2,'0')+':'+timeOnly[2]);
    const d=new Date(raw.replace(' ','T'));
    if(!isNaN(d.getTime())) return faPlain(d.toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit',hour12:false}));
    return faPlain(raw);
  }catch(e){ return "—"; }
}

const STATUS_FA={sent:"ارسال‌شده",seen:"دیده‌شده",answered:"پاسخ‌داده‌شده",forwarded:"ارجاع‌شده",closed:"بسته‌شده"};
const badgeCls=s=>s==="answered"?"b-ok":s==="forwarded"?"b-no":"b-w";
const fa=n=>{ const x=Number(n); return Number.isFinite(x)?x.toLocaleString("fa"):"—"; };
const faPlain=n=>(n===null||n===undefined)?"":String(n).replace(/[0-9]/g,d=>"۰۱۲۳۴۵۶۷۸۹"[+d]);
const onlyDigits=v=>String(v||"").replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\D/g,"");

// هوک صفحه‌بندی سمت‌کلاینت: پیش‌فرض ۱۰ آیتم، قابل تنظیم، با قبلی/بعدی
function usePager(items, initial){
  const [page,setPage]=useState(1); const [per,setPer]=useState(initial||10);
  const arr=Array.isArray(items)?items:[];
  const total=arr.length; const pages=Math.max(1,Math.ceil(total/per));
  const cur=Math.min(page,pages);
  const slice=arr.slice((cur-1)*per, cur*per);
  const Pager=()=> total===0 ? null : (
    <div className="row" style={{gap:8,justifyContent:"center",alignItems:"center",marginTop:12,flexWrap:"wrap"}}>
      <button className="btn g" disabled={cur<=1} onClick={()=>setPage(cur-1)}>قبلی</button>
      <span style={{alignSelf:"center"}}>صفحهٔ {fa(cur)} از {fa(pages)} · مجموع {fa(total)}</span>
      <button className="btn g" disabled={cur>=pages} onClick={()=>setPage(cur+1)}>بعدی</button>
      <span style={{color:"var(--muted)",fontSize:12}}>تعداد در صفحه:</span>
      <select className="input" style={{maxWidth:80}} value={per} onChange={e=>{setPer(+e.target.value);setPage(1);}}>
        <option value={10}>۱۰</option><option value={25}>۲۵</option><option value={50}>۵۰</option><option value={100}>۱۰۰</option></select>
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
      if(!x||!x.live)throw new Error("اطلاعات حضور در پاسخ سرور موجود نیست.");
      setLive(x.live);setLoadError("");setLastUpdated(new Date());
    }).catch(e=>setLoadError(e?.message||"دریافت وضعیت حضور ناموفق بود")).finally(()=>{requestRef.current=false;setRefreshing(false);});
  };
  const refreshNow=()=>load();
  useEffect(()=>{load();},[]);
  const methodFa={gps:"GPS",wifi:"Wi‑Fi",manual:"دستی",gsm:"GSM"};
  const [sortConfig,setSortConfig]=useState({key:"check_in",direction:"asc"});
  if(!live)return <div className="panel dashboard-live dashboard-live-placeholder" role="status"><h3>وضعیت لحظه‌ای حضور پرسنل</h3><p className="muted">{loadError||"در حال دریافت وضعیت حضور پرسنل…"}</p>{loadError&&<button type="button" className="btn p" onClick={refreshNow}>تلاش مجدد</button>}</div>;
  const isOpenSession=(r)=>r.is_open===true||r.is_open===1||["1","true","open"].includes(String(r.is_open??"").trim().toLowerCase());
  const baseRows=tab==="present"?[...(live.present_list||[])].filter(isOpenSession):tab==="leave"?(live.leave_list||[]):(live.absent_list||[]);
  const absenceReason=(r)=>String(r.absence_reason||r.reason||r.absent_reason||r.status_reason||r.reason_text||r.leave_reason||r.request_reason||r.note||"ثبت نشده").trim();
  const statusLists={present:live.present_list||[],absent:live.absent_list||[],leave:live.leave_list||[]};
  const allStaff=[...statusLists.present,...statusLists.absent,...statusLists.leave];
  const statusCards=[["total","کل پرسنل",live.total],["present","حاضر در شیفت",live.present],["absent","غایب",live.absent],["leave","مرخصی/ماموریت",live.leave]];
  const selectedRows=selectedStatus==="total"?allStaff:(statusLists[selectedStatus]||[]);
  const searchText=modalSearch.trim().toLocaleLowerCase("fa");
  const modalRows=selectedRows.filter(r=>!searchText||[r.name,r.role_title,r.line_code,absenceReason(r)].some(x=>String(x??"").toLocaleLowerCase("fa").includes(searchText)));
  const statusLabel=key=>statusCards.find(([k])=>k===key)?.[1]||"";
  const statusForRow=r=>statusLists.present.includes(r)?"حاضر":statusLists.leave.includes(r)?"مرخصی/مأموریت":"غایب";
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
  const sortButton=(key,label)=><button type="button" className="btn g" onClick={()=>setSortConfig(prev=>({key,direction:prev.key===key&&prev.direction==="asc"?"desc":"asc"}))} aria-label={"مرتب‌سازی "+label} title={"مرتب‌سازی "+label} style={{padding:"2px 6px",marginInlineStart:5,fontSize:11,lineHeight:1.4,whiteSpace:"nowrap"}}>{sortConfig.key===key?(sortConfig.direction==="asc"?"↑":"↓"):"↕"}</button>;
  return <section className="panel dashboard-live" aria-label="وضعیت لحظه‌ای حضور پرسنل">
    <div className="dashboard-live-head">
      <div><span className="dashboard-section-kicker">پایش برخط نیروها</span><h3>وضعیت لحظه‌ای حضور پرسنل</h3><div className="dashboard-live-meta"><span>امروز {faPlain(live.jdate||"")}</span><span aria-hidden="true">·</span><span>به‌روزرسانی دستی{lastUpdated?' · آخرین دریافت: '+lastUpdated.toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit',second:'2-digit'}):''}</span></div></div>
      <button type="button" className="btn g dashboard-live-refresh" disabled={refreshing} onClick={refreshNow}>{refreshing?"در حال دریافت…":"↻ بروزرسانی"}</button>
    </div>
    {loadError&&<div className="dashboard-live-warning" role="status">اطلاعات قبلی نمایش داده می‌شود؛ بروزرسانی ناموفق بود: {loadError}</div>}
    <div className="kpis dashboard-live-stats">
      {statusCards.map(([key,label,count])=><button type="button" key={key}
        onClick={()=>{setModalSearch("");setSelectedStatus(key);}}
        title={"مشاهده فهرست "+label} aria-label={"مشاهده "+fa(count||0)+" نفر: "+label}
        className={"kpi dashboard-live-stat dashboard-live-stat-"+key}>
        <div className="n">{fa(count||0)}</div><div className="l">{label}</div>
        <span className="dashboard-live-stat-action">مشاهده فهرست <span aria-hidden="true">‹</span></span>
      </button>)}
    </div>
    <div className="dashboard-live-list-head"><h4>فهرست وضعیت نیروها</h4><span className="muted">{fa(rows.length)} مورد</span></div>
    <div className="tabbar dashboard-live-tabs" role="tablist" aria-label="فیلتر وضعیت حضور">
      {[["present","حاضرین"],["absent","غایبین"],["leave","مرخصی و مأموریت"]].map(([k,l])=><button type="button" role="tab" aria-selected={tab===k} key={k} onClick={()=>setTab(k)} className={tab===k?"dashboard-live-tab-active":""}>{l}</button>)}
    </div>
    {rows.length===0?<p className="dashboard-live-empty">موردی برای نمایش در این وضعیت وجود ندارد.</p>:<div className="table-wrap dashboard-live-table" tabIndex={0} role="region" aria-label="جدول حضور پرسنل؛ قابل پیمایش افقی"><table><thead><tr><th>نام {tab==="present"&&sortButton("name","نام")}</th><th>سمت {tab==="present"&&sortButton("role_title","سمت")}</th>{tab==="absent"&&<th>علت غیبت</th>}{tab==="present"&&<><th>ساعت ورود {sortButton("check_in","ساعت ورود")}</th><th>خط {sortButton("line_code","خط")}</th><th>روش {sortButton("method","روش")}</th><th>وضعیت {sortButton("is_open","وضعیت")}</th></>}</tr></thead><tbody>
      {rows.map((r,i)=><tr key={r.user_id||i}><td>{r.name||"—"}</td><td>{r.role_title||"—"}</td>{tab==="absent"&&<td>{absenceReason(r)}</td>}{tab==="present"&&<><td>{r.check_in?faTime(r.check_in):"—"}</td><td>{r.line_code?("خط "+fa(r.line_code)+(r.line_description?" — "+r.line_description:"")):"—"}</td><td>{methodFa[r.method]||r.method||"—"}</td><td><span className={"badge "+(isOpenSession(r)?"ok":"muted")}>{isOpenSession(r)?"داخل شیفت":"خروج ثبت شده"}</span></td></>}</tr>)}
    </tbody></table></div>}
    {selectedStatus&&<Modal title={"فهرست "+statusLabel(selectedStatus)+" — "+fa(selectedRows.length)+" نفر"} onClose={()=>setSelectedStatus(null)}
      style={{width:"min(850px,95vw)",maxWidth:"95vw",maxHeight:"85vh",overflowY:"auto",direction:"rtl"}}>
      <div style={{display:"flex",gap:12,alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",marginBottom:12}}>
        <span className="muted">تاریخ: {faPlain(live.jdate||"")} · تعداد: {fa(selectedRows.length)}</span>
        <input className="input" aria-label="جست‌وجوی نیروهای حاضر، غایب یا مرخصی" placeholder="جست‌وجوی نام، سمت یا خط…" value={modalSearch}
          onChange={e=>setModalSearch(e.target.value)} style={{width:"100%",maxWidth:320}}/>
      </div>
      <div style={{maxHeight:"55vh",overflow:"auto"}}>
        <table style={{width:"100%"}}>
          <thead><tr><th>ردیف</th><th>نام و نام خانوادگی</th><th>سمت</th><th>وضعیت</th><th>ورود</th><th>خط</th><th>توضیحات</th></tr></thead>
          <tbody>{modalRows.map((r,i)=><tr key={(r.user_id??"row")+"-"+i}>
            <td>{fa(i+1)}</td><td>{r.name||"—"}</td><td>{r.role_title||"—"}</td>
            <td>{statusForRow(r)}</td><td>{r.check_in?faTime(r.check_in):"—"}</td>
            <td>{r.line_code?("خط "+fa(r.line_code)):"—"}</td>
            <td>{statusLists.absent.includes(r)?absenceReason(r):statusLists.present.includes(r)?(isOpenSession(r)?"داخل شیفت":"خروج ثبت شده"):(r.reason||r.leave_reason||"—")}</td>
          </tr>)}</tbody>
        </table>
        {modalRows.length===0&&<p className="muted" style={{padding:14,textAlign:"center"}}>شخصی با مشخصات واردشده یافت نشد.</p>}
      </div>
      <div style={{marginTop:14,textAlign:"left"}}><button type="button" className="btn g" onClick={()=>setSelectedStatus(null)}>بستن</button></div>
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
    }).catch(e=>{if(active)setError(e?.message||"دریافت اطلاعات پرسنل ناموفق بود");});
    return()=>{active=false};
  },[]);
  if(error)return <div className="panel personnel-stats"><span className="muted">آمار نیروها در دسترس نیست: {error}</span></div>;
  if(!data)return <div className="panel personnel-stats"><span className="muted">در حال دریافت آمار نیروها…</span></div>;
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
      if(name&&name!=="—"){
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
      title={"مشاهده فهرست "+name} aria-label={"مشاهده "+fa(people.length)+" نفر در "+name}
      onClick={()=>{setSearch("");setSelected({kind,name});}}
      style={{fontFamily:"inherit",color:"inherit",cursor:"pointer",textAlign:"inherit",width:"100%",border:"1px solid var(--line,#d9e3e0)",transition:"border-color .15s"}}>
      <div className="personnel-stat-number">{fa(people.length)} <span>نفر</span></div><div className="l">{name}</div><span className="personnel-stat-view">مشاهده افراد ‹</span>
    </button>)}</div>;
  const activeGroups=selected?.kind==="role"?roleGroups:zoneGroups;
  const matching=selected?(activeGroups.find(([name])=>name===selected.name)?.[1]||[]):[];
  const q=search.trim().toLocaleLowerCase("fa");
  const shown=matching.filter(u=>!q||[
    u.first_name,u.last_name,u.username,u.personnel_code,getRole(u),getZone(u)
  ].some(v=>String(v??"").toLocaleLowerCase("fa").includes(q)));
  const fullName=u=>[u.first_name,u.last_name].filter(Boolean).join(" ").trim()||u.name||u.full_name||u.username||"—";
  return <section className="panel personnel-stats dashboard-personnel" aria-label="آمار نیروها">
    <div className="dashboard-section-head"><div><span className="dashboard-section-kicker">ترکیب سازمانی</span><h2>آمار و توزیع نیروها</h2></div><span className="dashboard-section-caption">بر اساس فهرست پرسنل، مستقل از حضور و غیاب</span></div>
    <div className="personnel-stat-section-head"><h4>تعداد نیروها به تفکیک سمت</h4><span>{fa(roleGroups.length)} سمت</span></div>{cards(roleGroups,"role")}
    <div className="personnel-stat-section-head"><h4>تعداد نیروها به تفکیک منطقه</h4><span>{fa(zoneGroups.length)} منطقه</span></div>{cards(zoneGroups,"zone")}
    {selected&&<Modal title={(selected.kind==="role"?"نیروهای سمت: ":"نیروهای منطقه: ")+selected.name} onClose={()=>setSelected(null)}
      style={{width:"min(760px,94vw)",maxWidth:"94vw",maxHeight:"85vh",overflowY:"auto",direction:"rtl"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,marginBottom:12,flexWrap:"wrap"}}>
        <span className="muted">تعداد: <b>{fa(matching.length)}</b> نفر</span>
        <input className="input" aria-label="جست‌وجوی افراد" placeholder="جست‌وجوی نام یا کد پرسنلی…" value={search}
          onChange={e=>setSearch(e.target.value)} style={{maxWidth:320,width:"100%"}}/>
      </div>
      <div style={{overflowX:"auto",maxHeight:"54vh",overflowY:"auto"}}>
        <table style={{width:"100%"}}>
          <thead><tr><th>ردیف</th><th>نام و نام خانوادگی</th><th>کد پرسنلی</th><th>سمت</th><th>منطقه</th><th>وضعیت</th></tr></thead>
          <tbody>{shown.map((u,i)=><tr key={u.id||u.username||i}>
            <td>{fa(i+1)}</td><td>{fullName(u)}</td><td>{u.personnel_code?fa(u.personnel_code):"—"}</td>
            <td>{getRole(u)||"—"}</td><td>{getZone(u)||"—"}</td>
            <td>{u.is_active==1||u.is_active===true?"فعال":"غیرفعال"}</td>
          </tr>)}</tbody>
        </table>
        {shown.length===0&&<div className="muted" style={{padding:16,textAlign:"center"}}>شخصی با این مشخصات یافت نشد.</div>}
      </div>
      <div style={{marginTop:14,textAlign:"left"}}><button type="button" className="btn g" onClick={()=>setSelected(null)}>بستن</button></div>
    </Modal>}
  </section>;
}

function ResponsiveTable({children,...props}){
  return <div className="table-wrap" tabIndex={0} role="region" aria-label="جدول اطلاعات؛ برای مشاهده ستون‌های بیشتر پیمایش کنید"><table {...props}>{children}</table></div>;
}

function BirthdayCelebration({bdays}){
  if(!bdays||!Array.isArray(bdays.people))return null;
  const people=bdays.people.filter(p=>p.is_today||Number(p.days_left)>0);
  if(!people.length)return null;
  const ordered=[...people].sort((a,b)=>(a.is_today?0:1)-(b.is_today?0:1)||Number(a.days_left)-Number(b.days_left));
  return <section className="birthday-celebration" aria-label="سالگرد تولد همکاران">
    <div className="birthday-celebration-head"><div className="birthday-celebration-icon" aria-hidden="true">🎂</div><div className="birthday-celebration-heading"><span className="birthday-celebration-eyebrow">مناسبت‌های این ماه</span><h2>سالگرد تولد همکاران <span>در ماه {bdays.month_name}</span></h2><p>به همکاران عزیزمان تبریک می‌گوییم و برایشان روزهایی پر از شادی آرزو داریم.</p></div><span className="birthday-celebration-count">{fa(people.length)} نفر</span></div>
    <div className="birthday-celebration-grid">{ordered.map((p,i)=>{
      const status=p.is_today?"today":"upcoming";
      const statusText=p.is_today?"امروز، تولدت مبارک!":fa(p.days_left)+" روز مانده";
      return <article className={"birthday-person birthday-person-"+status} key={p.id||p.birth_date+"-"+i}>
        <div className="birthday-person-avatar" aria-hidden="true">{p.is_today?"🎉":p.days_left>0?"🎁":"🎈"}</div>
        <div className="birthday-person-details"><h3>{p.name}</h3><div className="birthday-person-role">{p.role_title||"همکار خطیار"}</div><div className="birthday-person-date"><span>سالگرد تولد</span><b>{fa(p.day)} {bdays.month_name}</b><span className="birthday-person-year">{faPlain(p.birth_date||"")}</span></div></div>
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
    const op=progress.begin('در حال آماده‌سازی تب داشبورد',{stage:'در حال بارگذاری و آماده‌سازی اطلاعات تب انتخاب‌شده…',delay:0});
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
    db.stats().then(data=>{if(mounted.current)setS(data);}).catch(e=>{if(mounted.current)setLoadErr(e&&e.message?e.message:"خطا در دریافت اطلاعات داشبورد");}).finally(()=>{statsPending.current=false;if(mounted.current)setLoading(false);});
  };
  useEffect(()=>{loadStats(); GET("/admin/birthdays-month").then(data=>{if(mounted.current)setBdays(data);}).catch(()=>{});},[]);
  useEffect(()=>{if(!['performance','insights'].includes(activeTab)||workersState!=='idle'||workersPending.current)return;workersPending.current=true;setWorkersState('loading');db.topWorkers().then(data=>{if(mounted.current){setTw(data);setWorkersState('ready');}}).catch(()=>{if(mounted.current)setWorkersState('error');}).finally(()=>{workersPending.current=false;});},[activeTab,workersState]);
  if(loading&&!s)return <div className="panel" style={{margin:"14px 0"}}><div className="row" style={{justifyContent:"space-between",alignItems:"center",gap:10}}><span>در حال دریافت اطلاعات داشبورد…</span><span className="muted" style={{fontSize:12}}>لطفاً چند لحظه صبر کنید</span></div></div>;
  if(loadErr&&!s)return <div className="panel" style={{margin:"14px 0",border:"1px solid #f0caca"}}><h3 style={{marginTop:0}}>اطلاعات داشبورد دریافت نشد</h3><p style={{color:"var(--danger)",fontSize:13,lineHeight:1.9}}>{loadErr}</p><button className="btn p" onClick={loadStats}>تلاش مجدد</button></div>;
  if(!s)return <div className="panel" style={{margin:"14px 0"}}>اطلاعات داشبورد در دسترس نیست.</div>;
  const K=[["راننده فعال",s.drivers,"کاربران فعال ناوگان"],["خط فعال",s.lines,"خطوط در حال بهره‌برداری"],["حضور امروز",s.today_attendance,"تردد ثبت‌شده امروز"],["فیش پرداخت‌نشده",s.unpaid_bills,"نیازمند پیگیری"],["تذکر این ماه",s.notices_month,"موارد ثبت‌شده ماه جاری"]];
  return(<div className="dashboard-page">
    <BirthdayCelebration bdays={bdays}/>
    <div className="dashboard-primary-tabs" role="tablist" aria-label="دسته‌بندی داشبورد مدیریت">
      {[["overview","نمای کلی"],["personnel","ترکیب نیروها"],["attendance","حضور پرسنل"],["performance","کارایی نیروها"],["insights","تحلیل مدیریتی"]].map(([key,label])=><button type="button" role="tab" key={key} id={'dashboard-tab-'+key} aria-controls={'dashboard-content-'+key} aria-selected={activeTab===key} tabIndex={activeTab===key?0:-1} className={activeTab===key?'active':''} onClick={()=>switchDashboardTab(key)} onKeyDown={e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const tabs=[...e.currentTarget.parentElement.querySelectorAll('[role="tab"]')];const i=tabs.indexOf(e.currentTarget);const j=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowLeft'?1:-1)+tabs.length)%tabs.length;tabs[j]?.focus();switchDashboardTab(['overview','personnel','attendance','performance','insights'][j]);}}>{label}</button>)}
    </div>
    {activeTab==='overview'&&<section className="dashboard-overview" id="dashboard-content-overview" role="tabpanel" aria-labelledby="dashboard-tab-overview" aria-label="آمار کلی سامانه">
      <div className="dashboard-section-head"><div><span className="dashboard-section-kicker">نمای کلی سامانه</span><h2>آمار و شاخص‌های اصلی</h2></div><span className="dashboard-section-caption">خلاصه وضعیت جاری خطیار</span></div>
      <div className="kpis dashboard-overview-grid">{K.map(([l,n,desc],i)=><div className="kpi" key={l}><span className="dashboard-kpi-index" aria-hidden="true">{fa(i+1).padStart(2,"۰")}</span><div className="n">{n==null?"—":fa(n)}</div><div className="l">{l}</div><div className="dashboard-kpi-desc">{desc}</div></div>)}</div>
      <DashboardDiscipline/>
    </section>}
    {activeTab==='personnel'&&<div id="dashboard-content-personnel" role="tabpanel" aria-labelledby="dashboard-tab-personnel"><PersonnelDistributionDashboard/></div>}
    {activeTab==='attendance'&&<div id="dashboard-content-attendance" role="tabpanel" aria-labelledby="dashboard-tab-attendance"><LiveStaffDashboard/></div>}
    {['performance','insights'].includes(activeTab)&&workersState==='loading'&&<p role="status" className="panel muted">در حال دریافت کارایی نیروها…</p>}
    {['performance','insights'].includes(activeTab)&&workersState==='error'&&<div role="alert" className="panel">دریافت کارایی نیروها ناموفق بود. <button className="btn g" onClick={()=>setWorkersState('idle')}>تلاش مجدد</button></div>}
    {activeTab==='performance'&&workersState==='ready'&&(tw && tw.groups && tw.groups.length>0 ? <section className="dashboard-workers" id="dashboard-content-performance" role="tabpanel" aria-labelledby="dashboard-tab-performance" aria-label="کارایی نیروها">
      <div className="dashboard-section-head"><div><span className="dashboard-section-kicker">ارزیابی عملکرد</span><h2>کارایی نیروها به تفکیک سمت</h2></div><span className="dashboard-section-caption">{tw.zone_scope==="own"?"محدوده منطقه شما":"پرکارترین و کم‌کارترین همکاران"}</span></div>
      <div className="grid2 dashboard-worker-grid">
        {tw.groups.map((g,i)=><WorkerGroup key={g.key} title={g.title} data={g} color={GROUP_COLORS[g.key]||"#0d7a5f"}/>)}
        {tw.groups.length%2===1?<div></div>:null}
      </div>
    </section> : <p className="panel muted" id="dashboard-content-performance" role="tabpanel">داده‌ای برای نمایش کارایی نیروها نیست.</p>)}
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
    GET('/admin/dashboard-discipline?'+query).then(v=>{if(alive){syncClock(v);setData(v);}}).catch(e=>{if(alive)setErr(e?.message||'خطا در دریافت نتایج ذخیره‌شده')});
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
      if(mounted.current){setErr(e?.message||'به‌روزرسانی کامل نشد؛ نتیجه قبلی محفوظ است.');try{const v=await GET('/admin/dashboard-discipline?'+query);if(mounted.current){syncClock(v);setData(v);}}catch(_){}}
    }finally{refreshing.current=false;if(mounted.current)setBusy(false);}
  };
  const faText=v=>String(v??'').replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
  const timeLabel=n=>n?new Intl.DateTimeFormat('fa-IR',{timeZone:'Asia/Tehran',dateStyle:'medium',timeStyle:'short'}).format(new Date(n*1000)):'هنوز انجام نشده';
  const leftLabel=n=>faText(String(Math.floor(n/3600)).padStart(2,'0')+':'+String(Math.floor(n%3600/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0'));
  const hm=n=>fa(Math.floor(n/60))+':'+String(n%60).padStart(2,'0').replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
  const tables=[{title:'۱۰ نیروی دارای بیشترین اصلاحات تردد',rows:data?.corrections,cols:[['تردد دستی','manual'],['اصلاح ساعت','edits'],['مجموع','total']]},{title:'۱۰ نیروی دارای بیشترین بی‌نظمی کاری',rows:data?.irregular,cols:[['کسر کار','shortage'],['دیرکرد','late'],['تعجیل','early'],['خروج خودکار','auto_close']]}];
  return <section className="panel" dir="rtl" style={{marginTop:16}}>
    <div className="dashboard-section-head" style={{flexWrap:'wrap'}}><div><h2>نظم کاری نیروها</h2><span className="muted">نیروهای فعال موظف به حضور</span></div><label>بازه <select disabled={busy} value={days} onChange={e=>setDays(Number(e.target.value))}><option value={-1}>ماه جاری شمسی (روزهای کامل)</option>{[7,14,30].map(n=><option key={n} value={n}>{fa(n)} روز اخیر</option>)}<option value={0}>بازه دلخواه</option></select></label></div>
    {days===0&&<div className="row" style={{flexWrap:'wrap',gap:10,margin:'12px 0'}}><div><label>از تاریخ</label><JDate value={from} onChange={setFrom} portal/></div><div><label>تا تاریخ</label><JDate value={to} onChange={setTo} portal/></div><button className="btn p" disabled={busy||!from||!to||from>to} onClick={()=>{setCustom('from='+encodeURIComponent(from)+'&to='+encodeURIComponent(to));setRetry(n=>n+1)}}>اعمال بازه</button><small className="muted">حداکثر ۳۱ روز کامل</small></div>}
    {query&&<div className="panel" style={{margin:'12px 0',display:'flex',flexWrap:'wrap',gap:12,alignItems:'center',justifyContent:'space-between'}}>
      <div><b>نتایج ذخیره‌شده در دیتابیس</b><div className="muted" style={{fontSize:12}}>آخرین محاسبه این بازه: {timeLabel(data?.generated_at)}</div>{running&&<div role="status" className="muted">{fa(data.job.processed)} نیرو بررسی شده است · {faText(data.job.from)} تا {faText(data.job.to)}</div>}</div>
      <div style={{display:'grid',gap:5}}><button type="button" className="btn p" disabled={!data||busy||(!running&&remaining>0)} onClick={refresh}>{busy?'در حال به‌روزرسانی…':running&&remaining>0?'ادامه به‌روزرسانی جدول':'به‌روزرسانی جدول'}</button>{remaining>0&&<small className="muted">تا به‌روزرسانی جدید: {leftLabel(remaining)}</small>}</div>
    </div>}
    {err&&<div role="alert">{err} {!busy&&<button className="btn" onClick={()=>setRetry(n=>n+1)}>بازخوانی نتایج ذخیره‌شده</button>}</div>}
    {!data?<p className="muted" role="status">{!query?'بازه تاریخ را انتخاب کنید.':'در حال دریافت اطلاعات ذخیره‌شده…'}</p>:!data.has_cache?<p className="muted">برای این بازه هنوز نتیجه ذخیره‌شده‌ای وجود ندارد. {remaining>0&&!running?'پس از پایان محدودیت ۲۴ ساعته می‌توانید به‌روزرسانی کنید.':'با دکمه به‌روزرسانی جدول محاسبه را آغاز کنید.'}</p>:<>
    <p className="muted">{String(data.from).replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[Number(d)])} تا {String(data.to).replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[Number(d)])}</p>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,360px),1fr))',gap:12}}>{tables.map(t=><article className="panel" key={t.title} style={{minWidth:0,margin:0}}><h3>{t.title}</h3>{!t.rows?.length?<p className="muted">موردی در این بازه ثبت نشده است.</p>:<div style={{overflowX:'auto'}}><table style={{width:'100%',whiteSpace:'nowrap',fontVariantNumeric:'tabular-nums'}}><thead><tr><th>رتبه</th><th>نام و سمت</th>{t.cols.map(([label,key])=><th key={key}>{label}</th>)}</tr></thead><tbody>{t.rows.map((p,i)=><tr key={p.id}><td>{fa(i+1)}</td><td><button type="button" onClick={()=>setSelected({person:p,title:t.title,correction:t.cols[0][1]==='manual'})} className="btn g" style={{display:'flex',alignItems:'center',gap:8,textAlign:'right'}}><span className="avatar" style={{width:38,height:38,borderRadius:'50%',overflow:'hidden',display:'grid',placeItems:'center'}}><AuthenticatedAvatar url={p.photo} name={p.name}/></span><span><b>{p.name}</b><small className="muted" style={{display:'block'}}>{p.role}</small></span></button></td>{t.cols.map(([,key])=><td key={key}>{key==='shortage'?hm(p[key]):fa(p[key])}</td>)}</tr>)}</tbody></table></div>}</article>)}</div>
    <p className="muted" style={{fontSize:12}}>نمایش از آخرین محاسبه ذخیره‌شده است؛ باز کردن صفحه یا تغییر فیلتر محاسبه تردد را دوباره اجرا نمی‌کند. رتبه اصلاحات بر اساس مجموع رکوردهای دستی و فیلدهای اصلاح‌شده یکتا؛ رتبه بی‌نظمی ابتدا بر اساس دقایق کسری است.</p></>}
    {selected&&<Modal title={'جزئیات '+selected.person.name} onClose={()=>setSelected(null)} style={{width:'min(800px,95vw)'}}><p className="muted">{selected.title}</p><div style={{maxHeight:'60vh',overflow:'auto'}}>{(selected.person.details||[]).map((d,i)=><article className="panel" key={i}><b>{String(d.date).replace(/[0-9]/g,x=>'۰۱۲۳۴۵۶۷۸۹'[Number(x)])}</b>{selected.correction?<div>{d.manual.map((m,k)=><p key={k}>ورود: {String(m.in||'—').replace(/[0-9]/g,x=>'۰۱۲۳۴۵۶۷۸۹'[Number(x)])} | خروج: {String(m.out||'—').replace(/[0-9]/g,x=>'۰۱۲۳۴۵۶۷۸۹'[Number(x)])}</p>)}</div>:<p>کسر کار: {hm(d.shortage)} | دیرکرد: {hm(d.late)} | تعجیل: {hm(d.early)} | خروج خودکار: {fa(d.auto_close)}</p>}</article>)}{selected.correction&&(selected.person.edits_detail||[]).map((e,i)=><article className="panel" key={'e'+i}><b>{String(e.date).replace(/[0-9]/g,x=>'۰۱۲۳۴۵۶۷۸۹'[Number(x)])} — اصلاح {e.side==='check_in'?'ورود':'خروج'}</b><p>قبل: {String(e.before||'—').slice(11,16).replace(/[0-9]/g,x=>'۰۱۲۳۴۵۶۷۸۹'[Number(x)])||'—'} | بعد: {String(e.after||'—').slice(11,16).replace(/[0-9]/g,x=>'۰۱۲۳۴۵۶۷۸۹'[Number(x)])||'—'}</p></article>)}</div></Modal>}
  </section>;
}

function DashboardManagementInsights({stats,workers}){
  const people=(workers?.groups||[]).flatMap(g=>g.top||[]);
  const fields=[['ثبت حضور', 'attendances'],['چک‌لیست', 'checklists'],['تذکر', 'notices'],['فرم', 'forms'],['حضور مسئولین', 'visits'],['گزارش', 'reports']];
  const activities=fields.map(([label,key])=>({label,value:people.reduce((sum,p)=>sum+Math.max(0,Number(p[key])||0),0)}));
  const roleValues=(workers?.groups||[]).map(g=>({label:g.title||'بدون عنوان',value:(g.top||[]).reduce((sum,p)=>sum+Math.max(0,Number(p.total)||0),0)}));
  const topActivity=activities.reduce((best,item)=>item.value>best.value?item:best,{label:'—',value:0});
  const Chart=({title,description,rows})=>{
    const max=Math.max(1,...rows.map(x=>x.value));
    return <section className="panel dashboard-analysis-chart" aria-label={title}><h3>{title}</h3><p>{description}</p>
      {rows.length?rows.map((row,i)=><div className="dashboard-analysis-row" key={row.label}>
        <div className="dashboard-analysis-row-head"><span>{row.label}</span><b>{fa(row.value)}</b></div>
        <div className="dashboard-analysis-track" role="meter" aria-label={row.label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={row.value}><span style={{width:(row.value/max*100)+'%',background:i%2?'#0c8a70':'#d8a94c'}}/></div>
      </div>):<div className="muted">اطلاعات کافی برای رسم نمودار موجود نیست.</div>}
    </section>;
  };
  return <section className="dashboard-management-insights" aria-label="تحلیل مدیریتی"><div className="dashboard-section-head"><div><span className="dashboard-section-kicker">مرکز تحلیل</span><h2>تحلیل مدیریتی عملیات</h2></div><span className="dashboard-section-caption">تحلیل داده‌های موجود بدون برآورد یا آمار ساختگی</span></div>
    <div className="dashboard-analysis-summary"><div><span>پرکاربردترین نوع فعالیت در نمونه نیروهای برتر</span><strong>{topActivity.value?topActivity.label:'داده موجود نیست'}</strong></div><div><span>تعداد گروه‌های دارای داده عملکرد</span><strong>{fa(roleValues.filter(x=>x.value>0).length)}</strong></div><div><span>فیش‌های پرداخت‌نشده</span><strong>{fa(stats?.unpaid_bills||0)}</strong><small>نیازمند بررسی واحد مالی</small></div></div>
    <div className="dashboard-analysis-grid"><Chart title="ترکیب فعالیت‌های ثبت‌شده" description="مجموع فعالیت‌های نمونه نیروهای برتر هر سمت؛ نه کل سازمان" rows={activities}/><Chart title="مقایسه عملکرد گروه‌های شغلی" description="مجموع امتیاز نمونه نیروهای برتر هر گروه؛ برای مقایسه اولیه" rows={roleValues}/></div>
    <p className="dashboard-analysis-note">این نمودارها بر اساس خروجی موجود «کارایی نیروها» محاسبه می‌شوند. چون داده‌های نمونه برترین‌ها کاملِ کل پرسنل نیست، از آن‌ها برای رتبه‌بندی قطعی مناطق یا ارزیابی همه کارکنان استفاده نکنید.</p>
  </section>;
}

const GROUP_COLORS={supervisor:"#0d7a5f",operator:"#0891b2",admin_staff:"#2563eb",chief_inspector:"#7c3aed",inspector:"#d97706"};
// نمایش پرکارترین/کم‌کارترین یک گروه نقش + پنجرهٔ بالنی جزئیات با کلیک روی نام
function WorkerGroup({title,data,color}){
  const [pop,setPop]=useState(null);
  const d=data||{top:[],bottom:[]};
  const Row=(x,i,rank)=><li key={(rank?'t':'b')+(x.id||i)}><button type="button" className="dashboard-worker-person" onClick={()=>setPop({x})} aria-label={"مشاهده جزئیات عملکرد "+x.name}><span className="dashboard-worker-rank">{fa(i+1)}</span><span className="dashboard-worker-name">{x.name}</span><strong>{fa(x.total||0)}</strong><span className="dashboard-worker-arrow" aria-hidden="true">‹</span></button></li>;
  return(<div className="panel dashboard-worker-card" style={{"--worker-accent":color}}><div className="dashboard-worker-card-head"><span className="dashboard-worker-indicator" aria-hidden="true"/><h3>{title}</h3></div>
    {(!d.top||d.top.length===0)&&(!d.bottom||d.bottom.length===0)?<p className="muted">داده‌ای برای این سمت موجود نیست.</p>:<>
      <div className="dashboard-worker-subhead"><span>پرکارترین</span><span>مجموع فعالیت</span></div>
      <ol className="dashboard-worker-list">{(d.top||[]).map((x,i)=>Row(x,i,true))}</ol>
      <div className="dashboard-worker-subhead dashboard-worker-subhead-bottom"><span>کم‌کارترین</span><span>مجموع فعالیت</span></div>
      <ol className="dashboard-worker-list">{(d.bottom||[]).map((x,i)=>Row(x,i,false))}</ol></>}
    <p className="dashboard-worker-hint">برای مشاهده ریز فعالیت‌ها، نام هر همکار را انتخاب کنید.</p>
    {pop&&<WorkerPop x={pop.x} onClose={()=>setPop(null)}/>}
  </div>);
}
function WorkerPop({x,onClose}){
  const items=[["ثبت حضور رانندگان",x.attendances],["چک‌لیست انجام‌شده",x.checklists],["تذکر داده‌شده",x.notices],["تکمیل فرم",x.forms],["حضور مسئولین",x.visits],["گزارش ارسالی",x.reports]];
  return(<div className="modal-bg" onClick={onClose}><div className="modal" style={{maxWidth:360}} onClick={e=>e.stopPropagation()}>
    <h3 style={{display:"flex",justifyContent:"space-between"}}><span>{x.name}</span><b style={{color:"var(--brand)"}}>مجموع: {fa(x.total)}</b></h3>
    <div style={{fontSize:12,color:"var(--muted)",marginBottom:10}}>{x.role}</div>
    <table><tbody>{items.map(([l,n],i)=><tr key={i}><td>{l}</td><td style={{textAlign:"left"}}><b>{fa(n||0)}</b></td></tr>)}</tbody></table>
    <button className="btn g" style={{marginTop:14,width:"100%"}} onClick={onClose}>بستن</button>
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
    try{await load();}catch(e){if(mounted.current)setError(e.message||'دریافت اطلاعات ناموفق بود');}
    finally{busyRef.current=false;if(mounted.current)setBusy(false);}
  };
  useEffect(()=>{mounted.current=true;refresh();return()=>{mounted.current=false;};},[]);
  return {refresh,busy,error};
}
function StationExits(){
  const [rows,setRows]=useState([]);
  const {refresh,busy,error}=useManualSnapshot(()=>db.stationExits().then(r=>setRows(r||[])));
  return(<div className="panel" style={{marginTop:14}}>
    <h3 style={{display:"flex",justifyContent:"space-between"}}><span>🚶 خروج نیرو از محدودهٔ ایستگاه (امروز)</span><span className="badge b-no">{fa(rows.length)}</span></h3>
    <button className="btn g" disabled={busy} onClick={refresh}>{busy?"در حال دریافت…":"به‌روزرسانی دستی"}</button>{error&&<p role="alert">{error}</p>}
    <div style={{maxHeight:240,overflow:"auto"}}>
      <table><thead><tr><th>نیرو</th><th>سمت</th><th>ایستگاه/خط</th><th>زمان خروج</th><th>نشان</th></tr></thead>
      <tbody>{rows.length?rows.map(x=><tr key={x.id}>
        <td><b>{x.name}</b></td><td>{x.role||"—"}</td>
        <td>{x.station_name||"—"}{x.line_code?` (خط ${x.line_code})`:""}</td>
        <td>{fj(x.exited_at)}</td>
        <td>{x.lat?<a className="btn g" style={{textDecoration:"none"}} target="_blank" rel="noopener" href={`https://maps.google.com/?q=${x.lat},${x.lng}`}>نشان</a>:"—"}</td></tr>)
        :<tr><td colSpan={5} className="muted" style={{textAlign:"center"}}>امروز خروجی از محدودهٔ ایستگاه ثبت نشده است.</td></tr>}</tbody></table>
    </div>
  </div>);
}

function PresenceLists(){
  const [d,setD]=useState({online:[],offline:[],inactive:[]});
  const {refresh,busy,error}=useManualSnapshot(()=>db.presence().then(setD));
  const Col=({title,items,color})=>(<div className="panel" style={{margin:0}}>
    <h3 style={{display:"flex",justifyContent:"space-between"}}><span><span style={{color}}>●</span> {title}</span><span className="badge b-ok">{fa(items.length)}</span></h3>
    <div style={{maxHeight:220,overflow:"auto"}}>{items.length?items.map(x=><div key={x.id} className="card-p" style={{display:"block",padding:"7px 9px"}}>
      <b style={{fontSize:13}}>{x.name}</b><div className="muted" style={{fontSize:11}}>{x.role}{x.captured_at?(" · "+fj(x.captured_at)):""}</div></div>):<p className="muted" style={{fontSize:12}}>—</p>}</div>
  </div>);
  return(<div>
    <button className="btn g" disabled={busy} onClick={refresh}>{busy?"در حال دریافت…":"به‌روزرسانی دستی وضعیت نیروها"}</button>{error&&<p role="alert">{error}</p>}
    <div className="grid3" style={{marginTop:14,gap:12,display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))"}}>
      <Col title="آنلاین" items={d.online} color="#16a06a"/>
      <Col title="غیرفعال (بدون موقعیت)" items={d.inactive} color="#f6c324"/>
      <Col title="آفلاین" items={d.offline} color="#8a93a6"/>
    </div>
  </div>);
}

// انتخابگر کاربر با جستجو (تایپ بخشی از نام/نام‌خانوادگی)
function UserPicker({users,value,onChange,placeholder}){
  const [q,setQ]=useState(""); const [open,setOpen]=useState(false);
  const list=users||[];
  const sel=list.find(u=>String(u.id)===String(value));
  const selName=sel?((sel.first_name||"")+" "+(sel.last_name||"")):"";
  const f=q.trim();
  const filtered=f?list.filter(u=>((u.first_name||"")+" "+(u.last_name||"")).includes(f)).slice(0,30):list.slice(0,30);
  return(<div style={{position:"relative",minWidth:240}}>
    <input className="input" placeholder={placeholder||"جستجوی کاربر…"} value={open?q:(selName||q)}
      onFocus={()=>{setOpen(true);setQ("");}} onChange={e=>{setQ(e.target.value);setOpen(true);}}/>
    {open&&<div style={{position:"absolute",top:"100%",right:0,left:0,background:"#fff",border:"1px solid var(--line)",borderRadius:10,boxShadow:"var(--shadow)",zIndex:50,maxHeight:240,overflow:"auto",marginTop:4}}>
      {filtered.length?filtered.map(u=><div key={u.id} className="card-p" style={{margin:6,cursor:"pointer"}}
        onClick={()=>{onChange(String(u.id));setOpen(false);setQ("");}}>
        <b style={{fontSize:13}}>{u.first_name} {u.last_name}</b> <small className="muted">{u.role_title||""}</small></div>)
        :<p className="muted" style={{padding:10,fontSize:12}}>موردی یافت نشد.</p>}
    </div>}
  </div>);
}

const mapEscapeHtml=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
// فیلتر نمایش نقشهٔ زنده: بر اساس سمت یا اشخاص خاص (برای افزایش سرعت نمایش)
function MapFilters({allUsers,roleFilter,setRoleFilter,personFilter,setPersonFilter,onApply}){
  const [roles,setRoles]=React.useState([]);
  const [q,setQ]=React.useState("");
  React.useEffect(()=>{ db.roles().then(rs=>setRoles(rs||[])).catch(()=>{}); },[]);
  const toggleRole=(id)=>{ const cur=roleFilter?[...roleFilter]:[]; const i=cur.indexOf(String(id)); i>=0?cur.splice(i,1):cur.push(String(id)); setRoleFilter(cur.length?cur:null); };
  const togglePerson=(id)=>{ const cur=personFilter?[...personFilter]:[]; const i=cur.indexOf(String(id)); i>=0?cur.splice(i,1):cur.push(String(id)); setPersonFilter(cur.length?cur:null); };
  const filtered=q.trim()?allUsers.filter(u=>((u.first_name||"")+" "+(u.last_name||"")).includes(q.trim())):allUsers;
  return(<section className="live-map-filters" aria-label="فیلتر نیروهای روی نقشه">
    <p>برای نمایش سریع‌تر نقشه، سمت‌ها یا اشخاص موردنظر را انتخاب کنید. بدون انتخاب، همه نمایش داده می‌شوند.</p>
    <div style={{marginBottom:10}}>
      <b style={{fontSize:13}}>نمایش بر اساس سمت:</b>
      <div style={{display:"flex",flexWrap:"wrap",gap:6,marginTop:6}}>
        {roles.map(r=>{ const on=roleFilter&&roleFilter.includes(String(r.id)); return(
          <label key={r.id} style={{display:"inline-flex",alignItems:"center",gap:4,fontSize:12,background:on?"var(--brand)":"#fff",color:on?"#fff":"var(--ink)",borderRadius:8,padding:"4px 10px",cursor:"pointer",border:"1px solid var(--line)"}}>
            <input type="checkbox" checked={!!on} onChange={()=>toggleRole(r.id)} style={{margin:0}}/>{r.title}</label>); })}
      </div>
    </div>
    <div>
      <b style={{fontSize:13}}>یا نمایش اشخاص مشخص:</b>
      <input className="input" aria-label="جست‌وجوی نام شخص برای فیلتر نقشه" style={{marginTop:6,marginBottom:6}} placeholder="جستجوی نام شخص…" value={q} onChange={e=>setQ(e.target.value)}/>
      <div style={{display:"flex",flexWrap:"wrap",gap:6,maxHeight:160,overflowY:"auto"}}>
        {filtered.slice(0,100).map(u=>{ const on=personFilter&&personFilter.includes(String(u.id)); return(
          <label key={u.id} style={{display:"inline-flex",alignItems:"center",gap:4,fontSize:12,background:on?"var(--brand)":"#fff",color:on?"#fff":"var(--ink)",borderRadius:8,padding:"4px 10px",cursor:"pointer",border:"1px solid var(--line)"}}>
            <input type="checkbox" checked={!!on} onChange={()=>togglePerson(u.id)} style={{margin:0}}/>{u.first_name} {u.last_name}</label>); })}
      </div>
    </div>
    <div className="row" style={{gap:8,marginTop:10}}>
      <button className="btn p" onClick={onApply}>اعمال فیلتر</button>
      <button className="btn g" onClick={()=>{setRoleFilter(null);setPersonFilter(null);onApply({roles:null,people:null});}}>نمایش همه</button>
    </div>
  </section>);
}

// کنترل پخش مسیر طی‌شده روی نقشه با نشانگر متحرک، تنظیم سرعت و میانگین سرعت بین نقاط
function PlaybackControls({trkPts,pbIdx,setPbIdx,pbPlaying,setPbPlaying,pbSpeed,setPbSpeed,mapRef,pbMarkerRef,pbIvRef}){
  const pts=(trkPts||[]).filter(p=>p.lat&&p.lng);
  // فاصلهٔ هاورساین بین دو نقطه (متر)
  const dist=(a,b)=>{ const R=6371000, toR=x=>x*Math.PI/180;
    const dLat=toR(b.lat-a.lat), dLng=toR(b.lng-a.lng);
    const s=Math.sin(dLat/2)**2+Math.cos(toR(a.lat))*Math.cos(toR(b.lat))*Math.sin(dLng/2)**2;
    return 2*R*Math.asin(Math.sqrt(s)); };
  // میانگین سرعت بین نقطهٔ فعلی و قبلی (km/h)
  const speedAt=(i)=>{ if(i<=0||i>=pts.length)return 0;
    const a=pts[i-1], b=pts[i];
    const d=dist({lat:+a.lat,lng:+a.lng},{lat:+b.lat,lng:+b.lng}); // متر
    const dt=(new Date(b.captured_at)-new Date(a.captured_at))/1000; // ثانیه
    if(dt<=0)return 0; return (d/dt)*3.6; };
  // قراردادن نشانگر روی نقطهٔ فعلی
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
      <button className="btn p" onClick={()=>setPbPlaying(!pbPlaying)} style={{minWidth:90}}>{pbPlaying?"⏸ توقف":"▶ پخش مسیر"}</button>
      <button className="btn g" onClick={()=>{setPbPlaying(false);setPbIdx(0);}}>⏮ ابتدا</button>
      <span className="label">سرعت پخش:</span>
      <select className="input" style={{maxWidth:90,padding:"5px 8px"}} value={pbSpeed} onChange={e=>setPbSpeed(+e.target.value)}>
        <option value="0.5">۰٫۵×</option><option value="1">۱×</option><option value="2">۲×</option><option value="4">۴×</option><option value="8">۸×</option>
      </select>
    </div>
    <input type="range" min="0" max={pts.length-1} value={pbIdx} onChange={e=>{setPbPlaying(false);setPbIdx(+e.target.value);}} style={{width:"100%",marginTop:12,accentColor:"#0d7a5f"}}/>
    <div className="row" style={{justifyContent:"space-between",fontSize:12.5,marginTop:6,flexWrap:"wrap",gap:6}}>
      <span>نقطه {fa(pbIdx+1)} از {fa(pts.length)}</span>
      <span>{cur.captured_at?fj(cur.captured_at):""}</span>
      <span style={{fontWeight:700,color:spd>0?"#0d7a5f":"var(--muted)"}}>میانگین سرعت: {fa(Math.round(spd))} km/h</span>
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
  const [roleFilter,setRoleFilter]=useState(()=>{ try{return JSON.parse(localStorage.liveRoleFilter||"null");}catch(e){return null;} }); // null = همه
  const [personFilter,setPersonFilter]=useState(()=>{ try{return JSON.parse(localStorage.livePersonFilter||"null");}catch(e){return null;} }); // null = همه
  const [showFilters,setShowFilters]=useState(false);
  // وضعیت پخش مسیر (playback)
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
      case "google": return {url:"https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}",opts:{attribution:"© Google",maxZoom:20}};
      case "google_sat": return {url:"https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}",opts:{attribution:"© Google",maxZoom:20}};
      case "balad": return {url:"https://tile-{s}.balad.ir/v1/main/{z}/{x}/{y}.png",opts:{attribution:"© بلد",subdomains:["a","b","c"],maxZoom:18}};
      case "neshan":
        // تایل نشان از طریق سرور SDK نشان (با کلید وب). الگوی رسمی SDK نشان.
        if(k.neshan) return {url:"https://static.neshan.org/sdk/leaflet/1.4.0/standard-day/{z}/{x}/{y}.png",opts:{attribution:"© نشان",maxZoom:19},note:false};
        return {url:"https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",opts:{attribution:"© OSM (کلید نشان تنظیم نشده)",maxZoom:19},note:true};
      default: return {url:"https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",opts:{attribution:"© OpenStreetMap",maxZoom:19}};
    }
  };
  const applyBase=(prov)=>{ const map=mapRef.current; if(!map)return;
    if(baseRef.current){ map.removeLayer(baseRef.current); baseRef.current=null; }
    const t=tileFor(prov);
    const opts={...t.opts, crossOrigin:true};
    const layer=L.tileLayer(t.url,opts);
    // اگر تایل نشان لود نشد (مثلاً دامنه whitelist نشده)، خودکار به OpenStreetMap برگرد
    if(prov==="neshan"){
      let errCount=0;
      layer.on("tileerror",()=>{ errCount++; if(errCount>=3 && baseRef.current===layer){
        map.removeLayer(layer);
        baseRef.current=L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:"© OSM (نشان در دسترس نبود)",maxZoom:19,crossOrigin:true}).addTo(map);
        if(baseRef.current.bringToBack)baseRef.current.bringToBack();
      }});
    }
    baseRef.current=layer.addTo(map); if(baseRef.current.bringToBack)baseRef.current.bringToBack();
  };
  useEffect(()=>{if(mapRef.current&&mapProvider==="neshan")applyBase(mapProvider);},[mapKeys.neshan]);
  const changeProvider=(prov)=>{ setMapProvider(prov); localStorage.mapProvider=prov; applyBase(prov); };
  // رنگ خط دور تصویر بر اساس سطح/نقش کاربر
  const roleColor=(u)=>{ const r=(u.role_title||""); const lv=+u.level||0;
    if(r.includes("مدیر کل"))return "#7c3aed";
    if(r.includes("بازرسی")||r.includes("سربازرس"))return "#d97706";
    if(r.includes("بازرس"))return "#dc2626";
    if(r.includes("اپراتور"))return "#0891b2";
    if(r.includes("ناظر"))return "#0d7a5f";
    if(lv>=8)return "#7c3aed"; if(lv>=6)return "#d97706"; return "#0d7a5f"; };
  const markersRef=useRef({});
  const liveDataRef=useRef([]);
  const focusRef=useRef(""); // کاربر منتخب برای نمایش انحصاری روی نقشه
  const centerRef=useRef(false);
  const markerHtml=(u)=>{ const online=!!(+u.online); const ring=roleColor(u);
    const initials=((u.first_name||"؟")[0]||"")+((u.last_name||"")[0]||"");
    const safePhoto=typeof u.photo==="string"&&(/^(https?:\/\/|\/)/i).test(u.photo)?u.photo:"";
    const dim=online?1:0.5;
    return `<div style="position:relative;width:42px;height:52px;opacity:${dim}">
      <div style="width:40px;height:40px;border-radius:50%;border:3px solid ${ring};box-shadow:0 2px 6px rgba(0,0,0,.4);background:${ring};display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:13px;overflow:hidden">${safePhoto?`<img src="${mapEscapeHtml(safePhoto)}" alt="" style="width:100%;height:100%;object-fit:cover"/>`:mapEscapeHtml(initials)}</div>
      <div style="position:absolute;bottom:0;left:50%;transform:translateX(-50%);width:0;height:0;border-left:7px solid transparent;border-right:7px solid transparent;border-top:10px solid ${ring}"></div>
      <div style="position:absolute;top:-2px;right:-2px;width:11px;height:11px;border-radius:50%;border:2px solid #fff;background:${online?"#16a06a":"#9aa6b6"}"></div>
      ${(+u.vpn_on)?'<div style="position:absolute;top:-4px;left:-4px;background:#dc2626;color:#fff;font-size:8px;font-weight:700;border-radius:4px;padding:0 3px">VPN</div>':''}
      ${(+u.via_gsm)?'<div style="position:absolute;bottom:8px;left:-6px;background:#d97706;color:#fff;font-size:9px;font-weight:700;border-radius:8px;padding:1px 4px;box-shadow:0 1px 3px rgba(0,0,0,.4)">📶</div>':''}
    </div>`; };
  const popupHtml=(u)=>{ const online=!!(+u.online); const mins=Math.max(0,Math.floor((+u.secs_ago||0)/60));
    const name=mapEscapeHtml((u.first_name||"")+" "+(u.last_name||"")),role=mapEscapeHtml(u.role_title||""),country=mapEscapeHtml(u.ip_country||"");
    return `<b>${name}</b><br>${role}<br>${online?'<span style="color:#16a06a">● آنلاین (در حال ارسال موقعیت)</span>':'<span style="color:#8a93a6">● آفلاین — '+(mins>0?('آخرین ارسال '+fa(mins)+' دقیقه پیش'):'لحظاتی پیش')+'</span>'}${(+u.vpn_on)?'<br><span style="color:#dc2626">⚠ فیلترشکن روشن'+(country&&country!=='IR'?(' (کشور IP: '+country+')'):'')+'</span>':''}${(country&&country!=='IR'&&!(+u.vpn_on))?'<br><span style="color:#d97706">🌐 کشور IP: '+country+'</span>':''}${(+u.via_gsm)?'<br><span style="color:#d97706">📶 موقعیت حدودی (آنتن GSM — GPS خاموش)</span>':''}${(u.battery_level!=null&&u.battery_level!=='')?'<br><span style="color:'+(u.battery_level<20?'#dc2626':'#16a06a')+'">🔋 باتری: '+fa(u.battery_level)+'٪'+(+u.battery_charging?' (در حال شارژ)':'')+'</span>':''}<br>${mapEscapeHtml(fj(u.captured_at))}`; };
  const drawUsers=()=>{ const map=mapRef.current; if(!map)return;
    if(!layerRef.current){ layerRef.current=L.layerGroup().addTo(map); }
    const grp=layerRef.current; const mk=markersRef.current; const seen={};
    if(liveRequestRef.current){refreshPendingRef.current=true;return;}
    liveRequestRef.current=true; setLiveLoading(true);
    const requestedShift=shiftFilterRef.current;
    return db.live(requestedShift).then(list=>{ if(!liveMountedRef.current||requestedShift!==shiftFilterRef.current)return; setLiveError(''); setLiveUpdated(new Date()); (list||[]).forEach(u=>{ if(!u.lat||!u.lng)return; const id=u.user_id;
      if(focusRef.current && String(id)!==String(focusRef.current)) return; // فقط کاربر منتخب
      // فیلتر سمت: اگر فهرست سمت‌ها تعیین شده باشد، فقط همان سمت‌ها نمایش داده شوند
      const rf=roleFilterRef.current;
      if(rf && rf.length && !rf.includes(String(u.role_id||u.role_title||""))) return;
      // فیلتر اشخاص: اگر فهرست اشخاص تعیین شده باشد، فقط همان افراد نمایش داده شوند
      const pf=personFilterRef.current;
      if(pf && pf.length && !pf.includes(String(id))) return;
      // فیلتر فقط آنلاین: اگر فعال باشد، افراد آفلاین نمایش داده نشوند
      if(onlyOnlineRef.current && !Number(u.online)) return;
      seen[id]=1;
      const pos=[+u.lat,+u.lng]; const icon=L.divIcon({html:markerHtml(u),className:"",iconSize:[42,52],iconAnchor:[21,52],popupAnchor:[0,-50]});
      if(mk[id]){ // فقط موقعیت/آیکن/پاپ‌آپ را به‌روزرسانی کن (بدون حذف و رسم مجدد → بدون چشمک‌زدن)
        mk[id].setLatLng(pos); mk[id].setIcon(icon); mk[id].getPopup()?mk[id].setPopupContent(popupHtml(u)):mk[id].bindPopup(popupHtml(u));
      } else {
        mk[id]=L.marker(pos,{icon}).addTo(grp).bindPopup(popupHtml(u));
      }
      if(focusRef.current && String(id)===String(focusRef.current) && centerRef.current){ map.setView(pos, Math.max(map.getZoom()||12,15)); centerRef.current=false; mk[id].openPopup(); }
    });
    // حذف مارکر کسانی که دیگر در فهرست نیستند
    Object.keys(mk).forEach(id=>{ if(!seen[id]){ grp.removeLayer(mk[id]); delete mk[id]; } });
    // ذخیرهٔ داده‌های فعلی برای استفاده در ذخیرهٔ تصویر نقشه
    liveDataRef.current=(list||[]).filter(u=>{ if(!u.lat||!u.lng)return false;
      const rf=roleFilterRef.current; if(rf&&rf.length&&!rf.includes(String(u.role_id||u.role_title||"")))return false;
      const pf=personFilterRef.current; if(pf&&pf.length&&!pf.includes(String(u.user_id)))return false;
      return true; });
    setOnlineUsers((list||[]).filter(u=>+u.online).map(u=>({id:u.user_id,name:(u.first_name||'')+' '+(u.last_name||'')})).sort((a,b)=>a.name.localeCompare(b.name,'fa')));
    }).catch(error=>{if(liveMountedRef.current)setLiveError(error.message||'دریافت موقعیت‌ها ناموفق بود.');}).finally(()=>{liveRequestRef.current=false;if(liveMountedRef.current){setLiveLoading(false);if(requestedShift!==shiftFilterRef.current||refreshPendingRef.current){refreshPendingRef.current=false;drawUsers();}}});
  };
  useEffect(()=>{
    liveMountedRef.current=true;
    const map=L.map(ref.current).setView([36.297,59.606],12); mapRef.current=map;
    applyBase(mapProvider);
    db.geofences().then(gs=>{setFences(gs||[]);return (gs||[]).forEach(g=>{
      if(g.type==="circle"&&g.center_lat)L.circle([g.center_lat,g.center_lng],{radius:g.radius_m||200,color:g.color,fillColor:g.color,fillOpacity:.18}).addTo(map).bindPopup(`ایستگاه: ${g.name}${g.line_code?" — خط "+g.line_code:""}`);
      else if(g.type==="polygon"&&g.polygon)L.polygon(g.polygon,{color:g.color,fillColor:g.color,fillOpacity:.18}).addTo(map).bindPopup(`محدوده: ${g.name}${g.line_code?" — خط "+g.line_code:""}`);
    });}).catch(()=>{});
    setTimeout(()=>map.invalidateSize(),200);
    return()=>{liveMountedRef.current=false;if(trkIv.current){trkIv.current();trkIv.current=null;}if(pbIvRef.current){clearInterval(pbIvRef.current);pbIvRef.current=null;}map.remove();mapRef.current=null;};
  },[]);

  // با انتخاب یک نفر از کشوی رهگیری، در حالت زنده فقط همان نفر روی نقشه نمایش داده شود
  useEffect(()=>{
    focusRef.current=trkUser; centerRef.current=!!trkUser;
    if(mode==="live" && mapRef.current){
      const mk=markersRef.current, grp=layerRef.current;
      // حذف فوری مارکرهای غیرمنتخب تا محو شدن آنی دیده شود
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
    // نقاط میانی: هر جا موقعیت بیش از ۲۰ متر تغییر کرده، یک نقطهٔ قابل‌کلیک با مشخصات
    let last=null;
    all.forEach((p,i)=>{ const la=+p.lat,lo=+p.lng; const isEnd=(i===0||i===all.length-1);
      if(!isEnd){ if(last && dist(last[0],last[1],la,lo)<20) return; last=[la,lo];
        const isGsm=(+p.via_gsm); const ptColor=isGsm?"#d97706":"#0d7a5f";
        L.circleMarker([la,lo],{radius:4,color:ptColor,weight:1.5,fillColor:isGsm?"#fde68a":"#fff",fillOpacity:1}).addTo(grp)
          .bindPopup(`<b>نقطهٔ تردد</b><br>${fj(p.captured_at)}<br>${isGsm?'<span style="color:#d97706">📶 موقعیت حدودی (آنتن GSM — GPS خاموش)</span><br>':''}${p.mocked?'<span style="color:#e3403e">موقعیت جعلی</span><br>':''}<a href="https://maps.google.com/?q=${la},${lo}" target="_blank">نمایش روی نقشهٔ گوگل</a>`);
      } else { last=[la,lo]; }
    });
    // نقطهٔ شروع و پایان (با مشخصات)
    L.circleMarker(latlng[0],{radius:7,color:"#fff",weight:2,fillColor:"#16a06a",fillOpacity:1}).addTo(grp)
      .bindPopup(`<b>شروع مسیر</b><br>${fj(all[0].captured_at)}`);
    L.circleMarker(latlng[latlng.length-1],{radius:7,color:"#fff",weight:2,fillColor:"#e3403e",fillOpacity:1}).addTo(grp)
      .bindPopup(`<b>پایان مسیر</b><br>${fj(all[all.length-1].captured_at)}`);
    map.fitBounds(L.polyline(latlng).getBounds(),{padding:[30,30]});
  };
  // رهگیری زنده: مسیر امروزِ کاربر انتخابی هر ۱۵ ثانیه به‌روز می‌شود
  const startLive=()=>{ if(!trkUser){alert("یک کاربر را انتخاب کنید");return;} setMode("track");
    if(trkIv.current)trkIv.current();
    const today=localIsoDate(new Date());
    const run=()=>db.track(trkUser,today+" 00:00:00",today+" 23:59:59").then(r=>{drawTrack(r.points);setTrkInfo({name:r.name,count:r.count});}).catch(()=>{});
    trkIv.current=startVisiblePolling(run,15000);
  };
  // گزارش رهگیری: مسیر کاربر در بازهٔ تاریخی انتخاب‌شده
  const showReport=()=>{ if(!trkUser){alert("یک کاربر را انتخاب کنید");return;}
    if(!fromD||!toD){alert("بازهٔ تاریخ را انتخاب کنید");return;}
    if(trkIv.current){trkIv.current();trkIv.current=null;} setMode("report");
    const from=fromD+" "+(fromT||"00:00")+":00", to=toD+" "+(toT||"23:59")+":59";
    db.track(trkUser,from,to).then(r=>{drawTrack(r.points);setTrkInfo({name:r.name,count:r.count});setTrkPts(r.points||[]);}).catch(e=>alert(e.message||"خطا"));
    db.stationExits(from).then(ex=>setTrkExits((ex||[]).filter(e=>String(e.user_id)===String(trkUser)))).catch(()=>setTrkExits([]));
  };
  const exitNearTime=(cap)=>{ const t=new Date(String(cap).replace(' ','T')).getTime(); for(const e of trkExits){ const et=new Date(String(e.exited_at).replace(' ','T')).getTime(); if(Math.abs(et-t)<=90000) return fj(e.exited_at); } return ""; };
  // محاسبهٔ نام ایستگاه یا فاصله تا نزدیک‌ترین ایستگاه/خط (متر)
  const stationOf=(la,lo)=>{ const st=(fences||[]).filter(g=>g.center_lat&&g.center_lng&&g.radius_m); if(!st.length)return "—";
    const D=(a,b,c,d)=>{const R=6371000,t=Math.PI/180,dLa=(c-a)*t,dLo=(d-b)*t;const x=Math.sin(dLa/2)**2+Math.cos(a*t)*Math.cos(c*t)*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.sqrt(x));};
    let best=null,bd=Infinity; st.forEach(s=>{const dd=D(la,lo,+s.center_lat,+s.center_lng); if(dd<bd){bd=dd;best=s;}});
    if(best&&bd<=(+best.radius_m)) return "داخل: "+best.name+(best.line_code?` (خط ${best.line_code})`:"");
    return `${Math.round(bd)} متر تا «${best?best.name:'?'}»`+(best&&best.line_code?` (خط ${best.line_code})`:""); };
  // preset بازه‌های زمانی آماده
  const localIsoDate=x=>[x.getFullYear(),String(x.getMonth()+1).padStart(2,"0"),String(x.getDate()).padStart(2,"0")].join("-");
  const setPreset=(p)=>{ const d=new Date(); const iso=localIsoDate;
    if(p==="today"){ setFromD(iso(d)); setToD(iso(d)); setFromT("00:00"); setToT("23:59"); }
    else if(p==="yesterday"){ const y=new Date(d.getTime()-86400000); setFromD(iso(y)); setToD(iso(y)); setFromT("00:00"); setToT("23:59"); }
    else if(p==="7d"){ const a=new Date(d.getTime()-6*86400000); setFromD(iso(a)); setToD(iso(d)); setFromT("00:00"); setToT("23:59"); }
    else if(p==="30d"){ const a=new Date(d.getTime()-29*86400000); setFromD(iso(a)); setToD(iso(d)); setFromT("00:00"); setToT("23:59"); }
  };
  // خروجی اکسل ریز تردد پرسنل (نقاط مسیر با زمان شمسی + لینک نقشه + ایستگاه/فاصله)
  const exportTrack=async()=>{ if(!trkUser){alert("یک کاربر را انتخاب کنید");return;} if(!fromD||!toD){alert("بازهٔ تاریخ را انتخاب کنید");return;}
    const from=fromD+" "+(fromT||"00:00")+":00", to=toD+" "+(toT||"23:59")+":59";
    try{
      const [r, fences, exits] = await Promise.all([db.track(trkUser,from,to), db.geofences().catch(()=>[]), db.stationExits(from).catch(()=>[])]);
      const pts=r.points||[]; if(!pts.length){alert("نقطه‌ای در این بازه ثبت نشده است");return;}
      const stations=(fences||[]).filter(g=>g.center_lat&&g.center_lng&&g.radius_m);
      const dist=(la1,lo1,la2,lo2)=>{ const R=6371000,t=Math.PI/180,dLa=(la2-la1)*t,dLo=(lo2-lo1)*t;
        const a=Math.sin(dLa/2)**2+Math.cos(la1*t)*Math.cos(la2*t)*Math.sin(dLo/2)**2; return 2*R*Math.asin(Math.sqrt(a)); };
      const stationCol=(la,lo)=>{ if(!stations.length) return "—"; let best=null,bestD=Infinity;
        stations.forEach(s=>{ const d=dist(la,lo,+s.center_lat,+s.center_lng); if(d<bestD){bestD=d;best=s;} });
        if(best && bestD<=(+best.radius_m)) return "داخل ایستگاه: "+best.name;
        return `${Math.round(bestD)} متر تا «${best?best.name:'?'}»`; };
      // زمان‌های خروج از ایستگاه برای این کاربر (برای ستون «خروج از ایستگاه»)
      const exitTimes=(exits||[]).filter(e=>String(e.user_id)===String(trkUser)).map(e=>new Date(String(e.exited_at).replace(' ','T')).getTime());
      const exitNear=(cap)=>{ const t=new Date(String(cap).replace(' ','T')).getTime(); for(const et of exitTimes){ if(Math.abs(et-t)<=90000) return fj(cap); } return ""; };
      // ساخت کاربرگ با هایپرلینک واقعی
      const head=["ردیف","نام کاربر","تاریخ/ساعت (شمسی)","عرض جغرافیایی","طول جغرافیایی","موقعیت جعلی","ایستگاه/فاصله","خروج از ایستگاه","نشان روی نقشه"];
      const aoa=[head]; pts.forEach((p,i)=>{ const la=+p.lat,lo=+p.lng;
        aoa.push([i+1,r.name||"",fj(p.captured_at),la,lo,p.mocked?"بله":"خیر",stationCol(la,lo),exitNear(p.captured_at),"نمایش روی نقشه"]); });
      const ws=XLSX.utils.aoa_to_sheet(aoa);
      // افزودن هایپرلینک به ستون آخر (نشان روی نقشه)
      pts.forEach((p,i)=>{ const cell=XLSX.utils.encode_cell({r:i+1,c:8}); if(ws[cell]) ws[cell].l={Target:`https://maps.google.com/?q=${p.lat},${p.lng}`,Tooltip:"نمایش روی نقشه"}; });
      ws['!cols']=[{wch:6},{wch:18},{wch:20},{wch:12},{wch:12},{wch:10},{wch:28},{wch:18},{wch:16}];
      const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,"ریز تردد");
      XLSX.writeFile(wb,`tracking_${trkUser}_${fromD}_${toD}.xlsx`);
    }catch(e){ alert(e.message||"خطا"); }
  };
  // ذخیرهٔ تصویر باکیفیت نقشه با موقعیت نیروها
  const [savingImg,setSavingImg]=useState(false);
  const saveMapImage=async()=>{
    const map=mapRef.current; if(!map){alert("نقشه آماده نیست");return;}
    setSavingImg(true);
    try{
      const mapEl=map.getContainer();
      const W=mapEl.clientWidth, H=mapEl.clientHeight;
      const scale=2;
      const cv=document.createElement("canvas");
      cv.width=W*scale; cv.height=H*scale;
      const ctx=cv.getContext("2d");
      ctx.scale(scale,scale);
      // پس‌زمینه
      ctx.fillStyle="#e8eef2"; ctx.fillRect(0,0,W,H);
      const mapRect=mapEl.getBoundingClientRect();
      // کشیدن کاشی‌های نقشه (تصاویری که leaflet در DOM دارد)
      const imgs=mapEl.querySelectorAll("img.leaflet-tile, .leaflet-tile-loaded");
      let drawn=0, failed=0;
      for(const img of imgs){
        try{
          if(!img.src||!img.complete||img.naturalWidth===0) continue;
          const r=img.getBoundingClientRect();
          const x=r.left-mapRect.left, y=r.top-mapRect.top;
          // فقط اگر CORS اجازه دهد، در غیر این صورت در catch می‌افتد
          ctx.drawImage(img, x, y, r.width, r.height);
          drawn++;
        }catch(e){ failed++; }
      }
      // کشیدن مارکرها با عکس پروفایل + نام + سمت هر نیرو
      const users=liveDataRef.current||[];
      // ابتدا عکس‌ها را به‌صورت موازی لود کن (با توکن)
      const loadImg=(url)=>new Promise((res)=>{
        if(!url){res(null);return;}
        const full=url.indexOf("/api/")===0?(API_BASE.replace(/\/api$/,"")+url):url;
        fetch(full,{headers:tok()}).then(r=>r.ok?r.blob():null).then(bl=>{
          if(!bl){res(null);return;} const im=new Image(); im.onload=()=>res(im); im.onerror=()=>res(null); im.src=URL.createObjectURL(bl);
        }).catch(()=>res(null));
      });
      const mapRect2=mapEl.getBoundingClientRect();
      const mkEls=mapEl.querySelectorAll(".leaflet-marker-icon");
      // تطبیق مارکرها با کاربران بر اساس موقعیت پیکسلی
      for(let mi=0; mi<mkEls.length; mi++){
        const mkEl=mkEls[mi];
        const r=mkEl.getBoundingClientRect();
        const x=r.left-mapRect2.left+r.width/2, y=r.top-mapRect2.top+r.height/2;
        // پیدا کردن کاربر متناظر (نزدیک‌ترین به این پیکسل با تبدیل latLng→pixel)
        let u=null;
        try{ const map=mapRef.current;
          let best=1e9;
          for(const cand of users){ const pt=map.latLngToContainerPoint([+cand.lat,+cand.lng]); const d=Math.hypot(pt.x-x,pt.y-y); if(d<best){best=d;u=cand;} }
          if(best>40) u=null;
        }catch(e){}
        const photo = u? (u.photo||null) : null;
        const img = await loadImg(photo);
        // دایرهٔ عکس
        const R=16;
        ctx.save(); ctx.beginPath(); ctx.arc(x,y,R,0,Math.PI*2); ctx.closePath();
        ctx.lineWidth=3; ctx.strokeStyle=u&&+u.online?"#16a06a":"#8a93a6";
        if(img){ ctx.clip(); ctx.drawImage(img,x-R,y-R,R*2,R*2); ctx.restore(); ctx.beginPath(); ctx.arc(x,y,R,0,Math.PI*2); ctx.lineWidth=3; ctx.strokeStyle=u&&+u.online?"#16a06a":"#8a93a6"; ctx.stroke(); }
        else { ctx.fillStyle="#0d7a5f"; ctx.fill(); ctx.stroke(); ctx.restore();
          if(u){ ctx.fillStyle="#fff"; ctx.font="bold 12px Tahoma"; ctx.textAlign="center"; ctx.fillText(((u.first_name||"؟")[0]||"؟"),x,y+4); } }
        // نام و سمت زیر عکس
        if(u){ const nm=((u.first_name||"")+" "+(u.last_name||"")).trim();
          ctx.font="bold 11px Tahoma"; ctx.textAlign="center"; ctx.direction="rtl";
          // پس‌زمینهٔ نیم‌شفاف برای خوانایی
          const tw=Math.max(ctx.measureText(nm).width, ctx.measureText(u.role_title||"").width)+10;
          ctx.fillStyle="rgba(255,255,255,0.85)"; ctx.fillRect(x-tw/2,y+R+2,tw,(u.role_title?28:16));
          ctx.fillStyle="#0f1b2d"; ctx.fillText(nm,x,y+R+13);
          if(u.role_title){ ctx.font="10px Tahoma"; ctx.fillStyle="#5a6678"; ctx.fillText(u.role_title,x,y+R+25); }
        }
      }
      // سربرگ
      ctx.fillStyle="rgba(13,122,95,0.92)"; ctx.fillRect(0,0,W,32);
      ctx.fillStyle="#fff"; ctx.font="bold 14px Tahoma,sans-serif"; ctx.textAlign="right"; ctx.direction="rtl";
      ctx.fillText("موقعیت لحظه‌ای نیروها — "+new Date().toLocaleString("fa-IR"), W-12, 21);

      if(failed>0 && drawn===0){
        // همهٔ کاشی‌ها CORS داشتند → نقشه قابل‌رسم نیست، فقط مارکرها
        alert("کاشی‌های نقشهٔ آنلاین به‌دلیل محدودیت امنیتی (CORS) قابل ذخیره نیستند. تصویر فقط شامل موقعیت نیروهاست. برای تصویر کامل‌تر، نوع نقشه را به OpenStreetMap تغییر دهید.");
      }
      const url=cv.toDataURL("image/png");
      const a=document.createElement("a");
      a.href=url; a.download="map_positions_"+Date.now()+".png"; a.click();
    }catch(e){
      alert("ذخیرهٔ تصویر ناموفق بود: "+(e.message||e)+"\nمی‌توانید از کلید Print Screen ویندوز استفاده کنید.");
    }finally{ setSavingImg(false); }
  };
  const stopTrack=()=>{ if(trkIv.current){trkIv.current();trkIv.current=null;} const map=mapRef.current; if(lineRef.current&&map)map.removeLayer(lineRef.current); setTrkInfo(null); setTrkPts(null); setMode("live"); drawUsers(); };
  return(<div className="panel admin-workspace-page live-map-page"><div className="live-map-heading"><div><span className="dashboard-section-kicker">پایش میدانی</span><h3>نقشهٔ زندهٔ نیروها و رهگیری</h3><p>موقعیت نیروها، رهگیری مسیر و گزارش‌های تردد</p></div>
    <div className="live-map-toolbar">
      <select className="input" aria-label="انتخاب سرویس نقشه" value={mapProvider} onChange={e=>changeProvider(e.target.value)}>
        <option value="osm">نقشهٔ OpenStreetMap</option>
        <option value="google">نقشهٔ گوگل</option>
        <option value="google_sat">ماهواره‌ای گوگل</option>
        <option value="neshan">نشان (Neshan)</option>
        <option value="balad">بلد (Balad)</option>
      </select>
      <button className="btn g" onClick={()=>{stopTrack();}}>{mode==="live"?"● زنده":"زنده"}</button>
      <button className="btn g" onClick={()=>setShowFilters(s=>!s)}>{(roleFilter&&roleFilter.length)||(personFilter&&personFilter.length)?"⚙ فیلتر فعال":"⚙ فیلتر نمایش"}</button>
      <button className={shiftFilter?"btn p":"btn g"} onClick={()=>{ const n=!shiftFilter; shiftFilterRef.current=n; setShiftFilter(n); localStorage.liveShiftFilter=n?"1":""; const mk=markersRef.current,grp=layerRef.current; if(grp){Object.keys(mk).forEach(id=>{grp.removeLayer(mk[id]);delete mk[id];}); } drawUsers(); }} title={shiftFilter?"نمایش همه":"فقط در شیفت"}>{shiftFilter?"👥 فقط در شیفت":"👥 همه"}</button>
      <button className={onlyOnline?"btn p":"btn g"} onClick={()=>{ const n=!onlyOnline; onlyOnlineRef.current=n; setOnlyOnline(n); const mk=markersRef.current,grp=layerRef.current; if(grp){Object.keys(mk).forEach(id=>{grp.removeLayer(mk[id]);delete mk[id];}); } drawUsers(); }} title={onlyOnline?"نمایش همه":"فقط آنلاین‌ها"}>{onlyOnline?"🟢 فقط آنلاین":"🟢 آنلاین/آفلاین"}</button>
      <button className="btn g" disabled={savingImg} onClick={saveMapImage}>{savingImg?"در حال ذخیره…":"📷 ذخیرهٔ تصویر نقشه"}</button></div></div>
    <div className="live-map-status" role="status" aria-live="polite">{liveLoading?'در حال دریافت موقعیت‌ها…':liveUpdated?'آخرین دریافت: '+liveUpdated.toLocaleTimeString('fa-IR'):'موقعیتی دریافت نشده است'}<button className="btn g" disabled={liveLoading} onClick={drawUsers}>تازه‌سازی موقعیت‌ها</button></div>
    {liveError&&<p role="alert">{liveError} — موقعیت‌های قبلی حفظ شده‌اند.</p>}
    <button className="btn g" disabled={diagnosticBusy} onClick={diagnoseMap}>{diagnosticBusy?'در حال بررسی…':'بررسی اتصال و سرعت نقشه'}</button>
    {mapDiagnostic&&<Modal title="بررسی سرعت نقشه" onClose={()=>setMapDiagnostic(null)}>{mapDiagnostic.error?<p role="alert">{mapDiagnostic.error}</p>:<><p>زمان بررسی پایگاه داده: {fa(mapDiagnostic.elapsed_ms)} میلی‌ثانیه</p><p>تعداد ستون‌های ایندکس: {fa(mapDiagnostic.indexes.length)}</p><p>حجم تصاویر قدیمیِ درون پاسخ: {fa(Math.round((mapDiagnostic.inline_photo_bytes||0)/1024))} کیلوبایت</p><div className="table-wrap"><table><thead><tr><th>بخش</th><th>نوع دسترسی</th><th>ایندکس</th><th>برآورد ردیف</th><th>روش اجرا</th></tr></thead><tbody>{mapDiagnostic.plan.map((row,index)=><tr key={index}><td>{row.table}</td><td>{row.type}</td><td>{row.key||'—'}</td><td>{fa(row.rows||0)}</td><td>{row.Extra||"—"}</td></tr>)}</tbody></table></div><h4>ایندکس‌های موقعیت</h4><ul>{mapDiagnostic.indexes.map((item,index)=><li key={index}>{item.Key_name}: {item.Seq_in_index} — {item.Column_name}</li>)}</ul></>}</Modal>}
    {/* تب‌بندی نقشه */}
    <div className="tabbar live-map-tabs" role="tablist" aria-label="بخش‌های نقشه زنده">
      {[["main","🗺 نقشهٔ اصلی نیروها"],["live","🛰 رهگیری زنده"],["report","📊 گزارش مسیر و پخش"],["exits","⛔ خروج از محدوده امروز"]].map(([k,lbl])=>
        <button type="button" role="tab" aria-selected={viewTab===k} className={viewTab===k?"live-map-tab-active":""} key={k} onClick={()=>{ setViewTab(k); if(k==="main")stopTrack(); else if(k!=="live"&&trkIv.current){trkIv.current();trkIv.current=null;setMode("live");} }}>{lbl}</button>)}
    </div>
    {showFilters&&<MapFilters allUsers={allUsers} roleFilter={roleFilter} setRoleFilter={setRoleFilter} personFilter={personFilter} setPersonFilter={setPersonFilter} onApply={overrides=>{if(overrides){roleFilterRef.current=overrides.roles;personFilterRef.current=overrides.people;}const mk=markersRef.current,grp=layerRef.current; if(grp){Object.keys(mk).forEach(id=>{grp.removeLayer(mk[id]);delete mk[id];});} drawUsers();}}/>}
    {viewTab==="live"&&<div className="row" style={{gap:8,flexWrap:"wrap",marginBottom:8,alignItems:"center"}}>
      <span style={{fontSize:12,color:"var(--muted)",fontWeight:700}}>رهگیری زنده:</span>
      <select className="input" style={{maxWidth:220}} value={trkUser} onChange={e=>setTrkUser(e.target.value)}>
        <option value="">— انتخاب از کاربران آنلاین —</option>
        {onlineUsers.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      <button className="btn g" onClick={startLive}>شروع رهگیری زنده</button>
      {mode!=="live"&&<button className="btn" onClick={stopTrack}>توقف/بازگشت</button>}
    </div>}
    {viewTab==="report"&&<>
    <div className="row" style={{gap:8,flexWrap:"wrap",marginBottom:8,alignItems:"center"}}>
      <span style={{fontSize:12,color:"var(--muted)",fontWeight:700}}>گزارش مسیر برای:</span>
      <UserPicker users={allUsers} value={trkUser} onChange={setTrkUser} placeholder="جستجوی نام/نام‌خانوادگی…"/>
    </div>
    <div className="row" style={{gap:6,flexWrap:"wrap",marginBottom:8,alignItems:"center"}}>
      <span style={{fontSize:12,color:"var(--muted)"}}>بازهٔ آماده:</span>
      <button className="btn g" onClick={()=>setPreset("today")}>امروز</button>
      <button className="btn g" onClick={()=>setPreset("yesterday")}>دیروز</button>
      <button className="btn g" onClick={()=>setPreset("7d")}>۷ روز اخیر</button>
      <button className="btn g" onClick={()=>setPreset("30d")}>۳۰ روز اخیر</button>
    </div></>}
    {viewTab==="report"&&<div className="row" style={{gap:6,flexWrap:"wrap",marginBottom:10,alignItems:"center"}}>
      <span style={{fontSize:12,color:"var(--muted)"}}>از</span>
      <JDate value={fromD} onChange={setFromD} placeholder="از تاریخ"/>
      <input className="input" type="time" value={fromT} onChange={e=>setFromT(e.target.value)} style={{maxWidth:110}}/>
      <span style={{fontSize:12,color:"var(--muted)"}}>تا</span>
      <JDate value={toD} onChange={setToD} placeholder="تا تاریخ"/>
      <input className="input" type="time" value={toT} onChange={e=>setToT(e.target.value)} style={{maxWidth:110}}/>
      <button className="btn t" onClick={showReport}>نمایش مسیر</button>
      <button className="btn p" onClick={exportTrack}>خروجی اکسل ریز تردد</button>
    </div>}
    {trkInfo&&<p style={{fontSize:13,color:"var(--ink)",margin:"4px 0"}}>{trkInfo.name?`کاربر: ${trkInfo.name} — `:""}تعداد نقاط مسیر: {fa(trkInfo.count||0)}{mode==="track"?" (به‌روزرسانی زنده)":""}</p>}
    <div id="map" className="live-map-canvas" ref={ref} role="region" aria-label="نقشه تعاملی موقعیت نیروها"></div>
    {(viewTab==="main"||viewTab==="live")&&<div style={{display:"flex",gap:14,flexWrap:"wrap",fontSize:11.5,color:"var(--muted)",padding:"8px 4px 0"}}>
      <span style={{display:"inline-flex",alignItems:"center",gap:4}}><span style={{width:10,height:10,borderRadius:"50%",background:"#16a06a",display:"inline-block"}}></span> آنلاین (GPS)</span>
      <span style={{display:"inline-flex",alignItems:"center",gap:4}}><span style={{background:"#d97706",color:"#fff",borderRadius:6,padding:"0 4px",fontWeight:700}}>📶</span> موقعیت حدودی از آنتن GSM (GPS خاموش)</span>
      <span style={{display:"inline-flex",alignItems:"center",gap:4}}><span style={{background:"#dc2626",color:"#fff",borderRadius:4,padding:"0 4px",fontWeight:700,fontSize:9}}>VPN</span> فیلترشکن روشن</span>
    </div>}
    {mode==="report"&&trkPts&&<div style={{marginTop:12}}>
      <PlaybackControls trkPts={trkPts} pbIdx={pbIdx} setPbIdx={setPbIdx} pbPlaying={pbPlaying} setPbPlaying={setPbPlaying} pbSpeed={pbSpeed} setPbSpeed={setPbSpeed} mapRef={mapRef} pbMarkerRef={pbMarkerRef} pbIvRef={pbIvRef}/>
      <h4 style={{margin:"6px 0"}}>ریز نقاط تردد ({fa((trkPts||[]).length)} نقطه)</h4>
      {trkPts.length? <div style={{maxHeight:"40vh",overflow:"auto"}}>
        <table><thead><tr><th>ردیف</th><th>تاریخ/ساعت</th><th>ایستگاه / فاصله تا نزدیک‌ترین خط</th><th>خروج از ایستگاه</th><th>موقعیت جعلی</th><th>نشان</th></tr></thead>
        <tbody>{trkPts.map((p,i)=>{ const ex=exitNearTime(p.captured_at); return(<tr key={i} style={ex?{background:"#fff5f5"}:null}>
          <td>{fa(i+1)}</td><td>{fj(p.captured_at)}</td><td>{stationOf(+p.lat,+p.lng)}</td>
          <td>{ex?<span className="badge b-no">{ex}</span>:"—"}</td>
          <td>{p.mocked?<span className="badge b-no">بله</span>:<span className="badge b-ok">خیر</span>}</td>
          <td><a href={`https://maps.google.com/?q=${p.lat},${p.lng}`} target="_blank" rel="noopener" className="btn g" style={{textDecoration:"none"}}>نشان روی نقشه</a></td>
        </tr>); })}</tbody></table></div>
        :<p className="muted">در این بازه نقطه‌ای ثبت نشده است.</p>}
    </div>}
    <p style={{fontSize:12,color:"var(--muted)",marginTop:10}}>
      <span style={{color:"#16a06a"}}>●</span> آنلاین ·
      <span style={{color:"#8a93a6"}}> ●</span> آفلاین (آخرین موقعیت) · خط سبز = مسیر طی‌شده. فهرست با دکمهٔ به‌روزرسانی دستی تازه می‌شود.</p>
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
      <div className="dashboard-dialog-head"><h3 id={titleId.current}>{title}</h3><button className="dashboard-dialog-close" type="button" aria-label="بستن پنجره" onClick={onClose}>×</button></div>
      {children}
    </div>
  </div>;
}

function seniorityEn(value){return String(value??'').replace(/[۰-۹]/g,digit=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)).replace(/[٠-٩]/g,digit=>'٠١٢٣٤٥٦٧٨٩'.indexOf(digit));}
function seniorityEscapeHtml(value){return String(value??'').replace(/[&<>"']/g,character=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));}
function seniorityPrintBody(rows){
  const escape=seniorityEscapeHtml;
  const headers=['نام و نام خانوادگی','شماره پرسنلی','سمت','منطقه','مبنای سنوات','اصلاح دستی','جمع ماه‌ها','سنوات کل (روز)'];
  const total=rows.reduce((sum,row)=>sum+Number(row.seniority_days||0),0);
  return '<style>@media print{@page{size:A4 landscape;margin:12mm}#root{display:none!important}#print-area{display:block!important;direction:rtl}.seniority-print thead{display:table-header-group}.seniority-print tr{break-inside:avoid}.seniority-print th{position:static!important;background:#e8f3ef!important;color:#163a2d!important}.seniority-print td,.seniority-print th{border:1px solid #cdded5;padding:8px;font-size:11px;white-space:normal!important}.seniority-print tbody tr:nth-child(even){background:#f3f8f5!important}}</style><div dir="rtl"><p>تعداد نیروها: '+escape(fa(rows.length))+' · جمع سنوات: '+escape(fa(total))+' روز</p><table class="seniority-print" style="width:100%;border-collapse:collapse;text-align:right"><thead><tr>'+headers.map(title=>'<th>'+escape(title)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+[[row.first_name,row.last_name].join(' '),row.personnel_code,row.role_title,row.zone_name,row.base_days??'—',row.adjustment_days??'—',row.monthly_days,row.seniority_days??'ثبت نشده'].map(value=>'<td>'+escape(value)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
async function downloadSeniorityReport(rows,period){
  const response=await _fetchWithAuth(API_BASE+'/admin/seniority/export',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({user_ids:rows.map(row=>row.id),period})});
  if(!response.ok){let message='ساخت فایل اکسل انجام نشد.';try{const detail=await response.json();message=detail.error||detail.message||message;}catch(_){}throw new Error(message);}
  const blob=await response.blob();
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download='seniority-'+period+'.xlsx';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function downloadSeniorityHistory(period=''){
  const response=await _fetchWithAuth(API_BASE+'/admin/seniority/period-history-export',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({period})});
  if(!response.ok){let message='ساخت فایل تاریخچه سنوات ناموفق بود.';try{const detail=await response.json();message=detail.error||detail.message||message;}catch(_){}throw new Error(message);}
  const url=URL.createObjectURL(await response.blob()),link=document.createElement('a');
  link.href=url;link.download='seniority-period-history.xlsx';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function seniorityFilter(rows,filters){
  const normalize=value=>seniorityEn(value).replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/\s+/g,' ').trim().toLowerCase();
  const query=normalize(filters.q);
  return rows.filter(row=>(!query||normalize([row.first_name,row.last_name,row.username,row.national_code,row.personnel_code].join(' ')).includes(query))&&(!filters.role||String(row.role_id)===filters.role)&&(!filters.zone||String(row.zone_id)===filters.zone)&&(filters.active===''||Number(row.is_active)===Number(filters.active))&&(!filters.initialized||String(Number(row.initialized))===filters.initialized));
}
function seniorityExportRows(rows,period){
  const safe=value=>/^[=+\-@\t\r]/.test(String(value??''))?"'"+String(value):value??'';
  return rows.map(row=>({"نام":safe(row.first_name),"نام خانوادگی":safe(row.last_name),"شماره پرسنلی":safe(row.personnel_code),"کد ملی":safe(row.national_code||row.username),"سمت":safe(row.role_title),"منطقه":safe(row.zone_name),"فعال":Number(row.is_active)?'بله':'خیر',"مبنای سنوات (روز)":row.base_days??'',"تاریخ مبنا":row.base_through_jdate||'',"اصلاح دستی":row.adjustment_days??'',"جمع ماه‌ها":row.monthly_days,"ماه گزارش":period,"سهم ماه جاری":row.current_month_days,"غیبت ماه جاری":row.current_month_absent??'',"میزان سنوات شخص (روز)":row.seniority_days??'',"وضعیت":row.initialized?'ثبت‌شده':'نیازمند ثبت مبنا'}));
}
async function seniorityBatchUpdate(rows,period,update,onProgress){
  const results=[];
  for(const row of rows){
    try{results.push({id:row.id,name:[row.first_name,row.last_name].join(' '),ok:true,...await update(row.id,period)});}
    catch(error){results.push({id:row.id,name:[row.first_name,row.last_name].join(' '),ok:false,error:error.message||'به‌روزرسانی انجام نشد'});}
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
    try{const next=await GET('/admin/seniority');if(!Array.isArray(next?.rows))throw new Error('فهرست سنوات معتبر نیست.');if(generation.current===current){setData(next);setSelectedPeriod(previous=>previous||next.period);}}
    catch(failure){if(generation.current===current)setError(failure.message||'دریافت سنوات ناموفق بود.');}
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
      .catch(failure=>{if(live)setError(failure.message||'وضعیت دوره دریافت نشد.');});
    return()=>{live=false;};
  },[selectedPeriod,data]);
  const filteredPeriodHistory=(periodHistory||[]).filter(run=>(!periodHistoryQuery||seniorityEn([run.period,run.actor_name,run.status].join(' ')).includes(seniorityEn(periodHistoryQuery)))&&(!periodHistoryType||run.run_type===periodHistoryType));
  const periodHistoryPager=usePager(filteredPeriodHistory,20);
  const currentYear=Number((data?.period||'1405-01').slice(0,4));
  const years=Array.from({length:9},(_,i)=>currentYear-4+i);
  const monthNames=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
  const chosenType=selectedPeriod>(data?.period||'')?'پیش‌بینی':'قطعی';
  const chosenState=periodStatus?.status==='calculated'?'محاسبه‌شده':periodStatus?.status==='forecast'?'پیش‌بینی‌شده':periodStatus?.status==='partial'?'محاسبه ناقص':periodStatus?.status==='failed'?'ناموفق':periodStatus?.status==='running'?'در حال پردازش':'محاسبه‌نشده';
  const roles=Array.from(new Map((data?.rows||[]).filter(row=>row.role_id).map(row=>[String(row.role_id),row.role_title])).entries());
  const zones=Array.from(new Map((data?.rows||[]).filter(row=>row.zone_id).map(row=>[String(row.zone_id),row.zone_name])).entries());
  const totals=rows.reduce((sum,row)=>({days:sum.days+(Number(row.seniority_days)||0),initialized:sum.initialized+(row.initialized?1:0)}),{days:0,initialized:0});
  const openEdit=row=>{setEditing(row);setDays(row.seniority_days==null?'':String(row.seniority_days));setReason('');setBaseline(row.base_through_jdate||data?.baseline||'1405-06-31');};
  const save=async()=>{
    if(mutation.current)return;
    const value=seniorityEn(days).trim();
    if(!/^\d+$/.test(value)||Number(value)>1000000||!reason.trim())return alert('تعداد روز صحیح و غیرمنفی و دلیل تغییر الزامی است.');
    mutation.current=true;setBusy(true);
    try{await SEND('PUT','/admin/seniority/'+editing.id,{seniority_days:Number(value),revision:editing.revision,reason:reason.trim(),base_through_jdate:seniorityEn(baseline).replace(/\//g,'-')});setEditing(null);await load();}
    catch(failure){alert(failure.message||'ذخیره سنوات ناموفق بود.');}
    finally{mutation.current=false;setBusy(false);}
  };
  const recalculate=async()=>{
    if(mutation.current||!data||!selectedPeriod||!periodStatus)return;
    const targets=rows.filter(row=>row.initialized&&Number(row.is_active)===1);
    if(!targets.length)return alert('نیروی فعال دارای مبنا در فهرست انتخابی وجود ندارد.');
    setPeriodConfirm(true);
  };
  const performPeriodRun=async()=>{
    if(mutation.current||!selectedPeriod)return;
    const targets=rows.filter(row=>row.initialized&&Number(row.is_active)===1);
    const total=targets.length, chunkSize=8;
    setPeriodConfirm(false);mutation.current=true;setBusy(true);setPeriodResult(null);
    setProgress('آماده‌سازی پردازش '+fa(total)+' پرونده…');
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
        setProgress('بررسی '+fa(completed)+' از '+fa(total)+' نفر · '+fa(percent)+'٪');
      }
      setPeriodResult({period:selectedPeriod,type:chosenType==='پیش‌بینی'?'forecast':'final',processed,skipped,failed,errors:allErrors,run_ids:runIds});
      await load();
    } catch(failure){
      setError('عملیات پس از پردازش '+fa(completed)+' پرونده متوقف شد: '+(failure.message||'خطای ارتباط با سرور')+'؛ رکوردهای قطعی ثبت‌شده حفظ شده‌اند. برای ادامه پس از بررسی وضعیت، دوباره اجرا کنید.');
    } finally {setProgress('');mutation.current=false;setBusy(false);}
  };
  const loadPeriodHistory=async()=>{
    try {const result=await GET('/admin/seniority/period-history?limit=100');setPeriodHistory(result.rows||[]);}
    catch(failure){alert(failure.message||'تاریخچه به‌روزرسانی دریافت نشد.');}
  };
  const showHistory=async row=>{
    if(mutation.current)return;
    mutation.current=true;setBusy(true);
    try{const response=await GET('/admin/seniority/'+row.id+'/history');setHistory({person:row,rows:response.rows||[]});}
    catch(failure){alert(failure.message||'دریافت تاریخچه ناموفق بود.');}
    finally{mutation.current=false;setBusy(false);}
  };
  const exportReport=async()=>{if(mutation.current||!data)return;mutation.current=true;setBusy(true);try{await downloadSeniorityReport(rows,data.period);}catch(failure){alert(failure.message);}finally{mutation.current=false;setBusy(false);}};
  const printReport=()=>{
    const body=seniorityPrintBody(rows);
    printLetterhead('سنوات نیروها — '+faPlain(data.period),body,{subtitle:'واحد: روز؛ سهم ماه جاری تا پایان ماه و به‌صورت علی‌الحساب است.'});
  };
  return <div className="panel admin-workspace-page" data-testid="personnel-seniority">
    <div className="row" style={{justifyContent:'space-between',gap:12,flexWrap:'wrap'}}><div><h3>سنوات نیروها</h3><p style={{color:'var(--muted)',lineHeight:2}}>میزان سنوات شخص بر اساس تعداد روز؛ مبنای اکسل تا پایان شهریور ۱۴۰۵.</p></div><div className="row" style={{gap:8,flexWrap:'wrap'}}><button className="btn g" disabled={loading||busy} onClick={load}>بازخوانی</button><button className="btn g" disabled={!rows.length||busy} onClick={exportReport}>خروجی اکسل</button><button className="btn g" disabled={!rows.length||busy} onClick={printReport}>چاپ گزارش</button><button className="btn g" disabled={busy} onClick={loadPeriodHistory}>تاریخچه به‌روزرسانی سنوات</button><button className="btn p" disabled={!data||busy||loading||!periodStatus} onClick={recalculate}>به‌روزرسانی سنوات تا پایان ماه انتخابی</button></div></div>
    <div className="row" style={{gap:12,flexWrap:'wrap',alignItems:'end',margin:'14px 0'}}>
      <label className="label">سال محاسبه سنوات<input className="input" type="number" min="1300" max="1600" step="1" dir="ltr" style={{width:125}} value={selectedPeriod.slice(0,4)} onChange={event=>{const y=seniorityEn(event.target.value);if(/^1[3-6][0-9]{2}$/.test(y)&&Number(y)<=1600)setSelectedPeriod(y+'-'+(selectedPeriod.slice(5)||'01'));}}/></label>
      <label className="label">انتخاب ماه محاسبه سنوات<select className="input" value={selectedPeriod.slice(5)} onChange={event=>setSelectedPeriod(selectedPeriod.slice(0,4)+'-'+event.target.value)}>{monthNames.map((name,index)=><option key={name} value={String(index+1).padStart(2,'0')}>{name}</option>)}</select></label>
      <div role="status" style={{lineHeight:2}}>نوع: <b>{chosenType}</b> · وضعیت: <b>{periodStatus?chosenState:'در حال دریافت…'}</b><div>پایان دوره: {faPlain(selectedPeriod)} / {fa(Number(selectedPeriod.slice(5))<=6?31:Number(selectedPeriod.slice(5))<=11?30:'پایان اسفند')}</div></div>
    </div>
    {busy&&progress&&<div role="status" aria-live="polite" style={{padding:12,border:'1px solid var(--line)',borderRadius:12}}>{progress}{batchProgress&&<div style={{height:9,background:'var(--line)',borderRadius:8,overflow:'hidden',marginTop:8}}><div style={{height:'100%',background:'var(--brand)',width:batchProgress.percent+'%',transition:'width .2s'}}/></div>}</div>}
    {periodStatus?.final_count>0&&<div role="note" style={{margin:'10px 0',lineHeight:2}}>برای دوره انتخابی {fa(periodStatus.final_count)} پرونده قطعی ثبت شده است. پردازش دوباره این پرونده‌ها مسدود است و فقط پرونده‌های فاقد محاسبه بررسی می‌شوند.{periodStatus.latest_run&&<div>آخرین اجرا: {periodStatus.latest_run.actor_name||'مدیر سامانه'} · {periodStatus.latest_run.started_at} · پردازش {fa(periodStatus.latest_run.processed_count)} نفر</div>}</div>}
    {periodResult&&periodResult.processed===0&&periodResult.skipped>0&&<div role="alert" style={{padding:12,border:'1px solid var(--line)',borderRadius:10}}>سنوات مربوط به ماه انتخاب‌شده قبلاً به‌روزرسانی شده است. برای جلوگیری از ثبت محاسبات تکراری، اجرای مجدد برای پرونده‌های محاسبه‌شده امکان‌پذیر نیست.</div>}
    {periodResult&&<div role="status" style={{padding:12,lineHeight:2}}>نتیجه عملیات {faPlain(periodResult.period)}: {fa(periodResult.processed)} پردازش، {fa(periodResult.skipped)} بدون تغییر، {fa(periodResult.failed)} خطا · {periodResult.type==='forecast'?'پیش‌بینی':'قطعی'}</div>}
    <div role="note" style={{background:'#edf8f4',border:'1px solid var(--line)',borderRadius:14,padding:14,lineHeight:2,margin:'16px 0'}}>ماه جاری: <b>{faPlain(data?.period||'—')}</b> · تعداد روزهای ماه: {fa(data?.month_days||'—')}<br/>محاسبه: تمام روزهای ماه منهای غیبتِ روزهای پایان‌یافته، مطابق گزارش تردد. جمعه، تعطیلی و مرخصیِ تأییدشده غیبت محسوب نمی‌شوند. روزهای آینده علی‌الحساب منظور می‌شوند و با اصلاح تردد، سهم همین ماه اصلاح خواهد شد؛ ماه‌های قبل دوباره افزوده نمی‌شوند. نیروهای بدون مبنا و غیرفعال خودکار محاسبه نمی‌شوند.</div>
    {error&&<div role="alert" style={{color:'var(--danger)',padding:12}}>{error} <button className="btn g" disabled={loading||busy} onClick={load}>تلاش مجدد</button></div>}
    <div className="row" style={{gap:10,flexWrap:'wrap',marginBottom:16}}><input className="input" style={{maxWidth:320}} aria-label="جستجوی پرسنل" placeholder="نام، کد ملی یا شماره پرسنلی" value={filters.q} onChange={event=>setFilters({...filters,q:event.target.value})}/><select className="input" style={{maxWidth:180}} aria-label="فیلتر سمت" value={filters.role} onChange={event=>setFilters({...filters,role:event.target.value})}><option value="">همه سمت‌ها</option>{roles.map(([id,title])=><option key={id} value={id}>{title}</option>)}</select><select className="input" style={{maxWidth:180}} aria-label="فیلتر منطقه" value={filters.zone} onChange={event=>setFilters({...filters,zone:event.target.value})}><option value="">همه مناطق</option>{zones.map(([id,title])=><option key={id} value={id}>{title}</option>)}</select><select className="input" style={{maxWidth:180}} aria-label="وضعیت نیرو" value={filters.active} onChange={event=>setFilters({...filters,active:event.target.value})}><option value="">فعال و غیرفعال</option><option value="1">فعال</option><option value="0">غیرفعال</option></select><select className="input" style={{maxWidth:180}} aria-label="وضعیت سنوات" value={filters.initialized} onChange={event=>setFilters({...filters,initialized:event.target.value})}><option value="">همه وضعیت‌ها</option><option value="1">مبنای ثبت‌شده</option><option value="0">نیازمند ثبت مبنا</option></select></div>
    <div className="row" style={{gap:16,flexWrap:'wrap',marginBottom:14}}><b>{fa(rows.length)} نفر</b><span>{fa(totals.initialized)} نفر دارای مبنا</span><span>جمع سنوات فهرست: <b>{fa(totals.days)} روز</b></span><span style={{color:'var(--danger)'}}>{fa(rows.length-totals.initialized)} نفر نیازمند تطبیق یا ثبت مبنا</span></div>
    {loading&&<p role="status">در حال دریافت اطلاعات…</p>}
    <div style={{overflowX:'auto',border:'1px solid var(--line)',borderRadius:14}}><table className="tbl" style={{minWidth:1100,width:'100%'}}><thead><tr>{['نام و نام خانوادگی','شماره پرسنلی','سمت / منطقه','مبنا (روز)','تا تاریخ','اصلاح دستی','جمع ماه‌ها','سهم ماه جاری','غیبت ماه جاری','میزان سنوات شخص (روز)','عملیات'].map(title=><th key={title}>{title}</th>)}</tr></thead><tbody>{pager.slice.map(row=><tr key={row.id}><td>{row.first_name} {row.last_name}<small style={{display:'block',color:'var(--muted)'}}>{row.national_code||row.username}</small></td><td>{faPlain(row.personnel_code||'—')}</td><td>{row.role_title||'—'}<small style={{display:'block'}}>{row.zone_name||'—'}</small></td><td>{fa(row.base_days??'—')}</td><td>{faPlain(row.base_through_jdate||'—')}</td><td>{fa(row.adjustment_days??'—')}</td><td>{fa(row.monthly_days)}</td><td title={'بررسی تا '+(row.checked_through_jdate||'—')}>{row.current_month_updated_at?fa(row.current_month_days):'محاسبه نشده'}</td><td title={(row.absence_dates||[]).join('، ')}>{fa(row.current_month_absent??'—')}</td><td><b style={{color:row.initialized?'var(--brand)':'var(--danger)'}}>{row.initialized?fa(row.seniority_days):'نیازمند مبنا'}</b></td><td><div className="row" style={{gap:6,flexWrap:'wrap'}}><button className="btn g" disabled={busy} onClick={()=>openEdit(row)}>{row.initialized?'ویرایش':'ثبت مبنا'}</button><button className="btn g" disabled={busy||!row.initialized} onClick={()=>showHistory(row)}>تاریخچه</button></div></td></tr>)}{!loading&&!rows.length&&<tr><td colSpan={11} style={{padding:28,textAlign:'center'}}>پرسنلی با این فیلتر یافت نشد.</td></tr>}</tbody></table></div>{pager.Pager()}
    {results&&<div role="status" style={{padding:14,lineHeight:2}}><b>نتیجه به‌روزرسانی: {fa(results.filter(result=>result.ok).length)} موفق، {fa(results.filter(result=>!result.ok).length)} ناموفق؛ تغییر خالص {fa(results.filter(result=>result.ok).reduce((sum,result)=>sum+Number(result.delta_days||0),0))} روز.</b>{results.filter(result=>!result.ok).map(result=><div key={result.id} style={{color:'var(--danger)'}}>{result.name}: {result.error}</div>)}</div>}
    {periodConfirm&&<Modal title="تأیید محاسبه سنوات" onClose={()=>setPeriodConfirm(false)}><div style={{lineHeight:2}}><p>ماه انتخابی: <b>{faPlain(selectedPeriod)}</b> · نوع محاسبه: <b>{chosenType}</b></p><p>نیروهای واجد شرایط در فهرست: <b>{fa(rows.filter(row=>row.initialized&&Number(row.is_active)===1).length)} نفر</b></p><p>رکوردهای قطعی موجود هر شخص و دوره دوباره ثبت یا بازنویسی نمی‌شوند. پیش‌بینی‌ها نیز وارد سنوات قطعی نخواهند شد.</p>{periodStatus?.final_count>0&&<p style={{color:'var(--danger)'}}>برای این ماه {fa(periodStatus.final_count)} رکورد قطعی موجود است و پردازش مجدد آن‌ها انجام نمی‌شود.</p>}<div className="row" style={{gap:8}}><button className="btn p" onClick={performPeriodRun}>تأیید و اجرا</button><button className="btn g" onClick={()=>setPeriodConfirm(false)}>انصراف</button></div></div></Modal>}
    {periodHistory&&<Modal title="تاریخچه به‌روزرسانی سنوات" onClose={()=>setPeriodHistory(null)}><div className="row" style={{gap:8,flexWrap:'wrap',marginBottom:12}}><input className="input" aria-label="جستجوی تاریخچه سنوات" placeholder="ماه، نام مدیر یا وضعیت" value={periodHistoryQuery} onChange={event=>setPeriodHistoryQuery(event.target.value)}/><select className="input" aria-label="فیلتر نوع محاسبه سنوات" value={periodHistoryType} onChange={event=>setPeriodHistoryType(event.target.value)}><option value="">همه انواع</option><option value="final">قطعی</option><option value="forecast">پیش‌بینی</option></select><button className="btn g" onClick={()=>downloadSeniorityHistory().catch(failure=>alert(failure.message))}>خروجی اکسل تاریخچه</button></div><div style={{maxHeight:'65vh',overflow:'auto'}}><table className="tbl"><thead><tr>{['ماه','نوع','تاریخ اجرا','اجراکننده','پردازش‌شده','بدون تغییر','خطا','وضعیت'].map(title=><th key={title}>{title}</th>)}</tr></thead><tbody>{periodHistoryPager.slice.map(run=><tr key={run.id}><td>{faPlain(run.period)}</td><td>{run.run_type==='forecast'?'پیش‌بینی':'قطعی'}</td><td>{run.started_at}</td><td>{run.actor_name||'—'}</td><td>{fa(run.processed_count)}</td><td>{fa(run.skipped_count)}</td><td>{fa(run.failed_count)}</td><td>{run.status}</td></tr>)}{!filteredPeriodHistory.length&&<tr><td colSpan={8}>هنوز عملیاتی ثبت نشده است.</td></tr>}</tbody></table></div>{periodHistoryPager.Pager()}</Modal>}
    {editing&&<Modal title={'سنوات '+editing.first_name+' '+editing.last_name} onClose={()=>!busy&&setEditing(null)}><form onSubmit={event=>{event.preventDefault();save();}}><label className="label" style={{display:'block',marginTop:14}}>میزان سنوات شخص (روز)<input className="input" style={{display:'block',marginTop:6}} aria-label="میزان سنوات شخص بر اساس تعداد روز" inputMode="numeric" value={days} onChange={event=>setDays(event.target.value)} required disabled={busy}/></label>{!editing.initialized?<label className="label" style={{display:'block',marginTop:14}}>سنوات تا پایان این تاریخ (شمسی)<input className="input" style={{display:'block',marginTop:6}} aria-label="تاریخ مبنای سنوات" dir="ltr" placeholder="1405-06-31" value={baseline} onChange={event=>setBaseline(event.target.value)} required disabled={busy}/></label>:<p style={{lineHeight:2}}>مبنای اکسل و سهم ماه‌ها حفظ می‌شود؛ اختلاف عدد واردشده به‌عنوان اصلاح دستی ثبت خواهد شد.</p>}<label className="label" style={{display:'block',marginTop:14}}>دلیل ثبت یا اصلاح<textarea className="input" rows={3} style={{display:'block',marginTop:6,resize:'vertical'}} aria-label="دلیل اصلاح سنوات" value={reason} onChange={event=>setReason(event.target.value)} maxLength={500} required disabled={busy}/></label><div className="row" style={{gap:8,marginTop:14}}><button type="submit" className="btn p" disabled={busy}>{busy?'در حال ذخیره…':'ذخیره سنوات'}</button><button type="button" className="btn g" disabled={busy} onClick={()=>setEditing(null)}>انصراف</button></div></form></Modal>}
    {history&&<Modal title={'تاریخچه سنوات '+history.person.first_name+' '+history.person.last_name} onClose={()=>setHistory(null)}><div style={{maxHeight:'65vh',overflow:'auto'}}>{history.rows.length?history.rows.map(event=><div key={event.id} style={{padding:12,borderBottom:'1px solid var(--line)',lineHeight:2}}><b>{event.kind==='recalculate'?'محاسبه ماهانه':event.kind==='import'?'ورود اکسل':event.kind==='initialize'?'ثبت مبنا':'اصلاح دستی'} {faPlain(event.period||'')}</b><div>{fa(event.total_before)} ← {fa(event.total_after)} روز · اختلاف {fa(event.delta_days)}</div><div>{event.reason}</div><small>{event.actor_name||'ورود از SQL'} · {event.created_at}</small></div>):<p>تاریخچه‌ای ثبت نشده است.</p>}</div></Modal>}
  </div>;
}

function offlineNationalIdWeb(raw){
  const value=String(raw??"").trim().replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)>1700?d.charCodeAt(0)-1776:d.charCodeAt(0)-1632));
  if(!value)return {valid:false,empty:true,message:"کد ملی وارد نشده است."};
  if(!/^[0-9]{10}$/.test(value))return {valid:false,message:"کد ملی باید ۱۰ رقم باشد."};
  if(/^(\\d)\\1{9}$/.test(value))return {valid:false,message:"کد ملی واردشده از نظر رقم کنترل معتبر نیست."};
  let sum=0;for(let i=0;i<9;i++)sum+=Number(value[i])*(10-i);
  const mod=sum%11,check=mod<2?mod:11-mod;
  return check===Number(value[9])?{valid:true,value,message:"ساختار کد ملی معتبر است؛ هویت صاحب آن تأیید نشده است."}:{valid:false,message:"کد ملی واردشده از نظر رقم کنترل معتبر نیست."};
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
    if(editDirty&&!confirm('تغییرات ذخیره‌نشده وجود دارد. از ویرایش کاربر خارج شوید؟'))return;
    editBaselineRef.current=null;setCustomDirty(false);setSaveMessage("");setEdit(null);setPw("");
  };
  const [identityAudit,setIdentityAudit]=useState(null),[identityAuditQ,setIdentityAuditQ]=useState(""),[identityAuditBusy,setIdentityAuditBusy]=useState(false);
  const requestSeq=useRef(0);
  const clean=o=>{const x={...o};Object.keys(x).forEach(k=>(x[k]===""||x[k]==null)&&delete x[k]);return x;};
  const reload=async(filters=f)=>{const request=++requestSeq.current;setUsersLoading(true);setUsersError("");try{const us=await db.users(clean(filters));if(request!==requestSeq.current)return;setUsers((Array.isArray(us)?us:[]).map(u=>({...u,is_active:(u.is_active==1||u.is_active===true)})));pg.setPage(1);}catch(error){if(request===requestSeq.current)setUsersError(error.message||"دریافت فهرست کاربران ناموفق بود.");}finally{if(request===requestSeq.current)setUsersLoading(false);}};
  const pg=usePager(users,10);
  useEffect(()=>{reload(); db.roles().then(setRoles).catch(()=>{}); db.zones().then(setZones).catch(()=>{})},[]);
  const rt=id=>roles.find(r=>r.id===id)?.title||""; const zn=id=>zones.find(z=>z.id===id)?.name||"—";
  const defaultStars=(role)=>{ const r=String(role||""); if(r.includes("سربازرس"))return 4; if(r.includes("بازرس"))return 2; if(r.includes("ناظر خط")||r.includes("اپراتور"))return 1; return 0; };
  const starsForUser=(u)=>{ const n=(u.rank_stars!==null&&u.rank_stars!==undefined&&u.rank_stars!=="")?Math.max(0,Math.min(5,+u.rank_stars||0)):defaultStars(u.role_title||rt(u.role_id)); return n?"★".repeat(n):"—"; };
  const save=async (u,closeAfter=true)=>{if(savingUser)return;
    if(String(u.national_code||"").trim()){
      const nationalCheck=offlineNationalIdWeb(u.national_code);
      if(!nationalCheck.valid){alert(nationalCheck.message);return;}
      u={...u,national_code:nationalCheck.value};
    }if(u.employment_start_date&&u.employment_end_date&&String(u.employment_end_date).replaceAll('/','-')<String(u.employment_start_date).replaceAll('/','-')){alert('تاریخ پایان همکاری نمی‌تواند قبل از تاریخ شروع به کار باشد.');return;}setSavingUser(true);try{const customChanges=customSaveRef.current?await customSaveRef.current('payload'):{};if(customChanges===false)throw new Error('فیلدهای تکمیلی هنوز آماده نیستند');await db.updateUser(u.id,{custom_values:customChanges,new_password:pw||'',employment_start_date:u.employment_start_date||null,employment_end_date:u.employment_end_date||null,first_name:u.first_name,last_name:u.last_name,email:u.email,role_id:u.role_id,zone_id:u.zone_id,is_active:u.is_active,allow_android:u.allow_android?1:0,allow_web:u.allow_web?1:0,security_exempt:u.security_exempt?1:0,phone:u.phone,national_code:u.national_code,marital_status:u.marital_status,address:u.address,children_count:u.children_count,presence_required:u.presence_required?1:0,seniority_start:u.seniority_start||null,can_send_sms:u.can_send_sms?1:0,can_be_substitute:u.can_be_substitute?1:0,can_welfare:u.can_welfare?1:0,can_cultural:u.can_cultural?1:0,can_manage_temp_drivers:u.can_manage_temp_drivers?1:0,personnel_code:u.personnel_code||null,birth_date:u.birth_date||null,rank_stars:(u.rank_stars===''||u.rank_stars==null)?null:Math.max(0,Math.min(5,+u.rank_stars||0))});
    // POST has committed atomically. A subsequent verification/read failure
    // must not be mistaken for a failed save or cause the user to resubmit.
    if(customSaveRef.current)await customSaveRef.current('committed');
    editBaselineRef.current={...u};
    setCustomDirty(false);setPw("");
    let persisted=null;
    try{persisted=await GET('/admin/users/'+u.id+'/employment-period');}
    catch(readError){
      setSaveMessage('اطلاعات ذخیره شد؛ تأیید مجدد تاریخ همکاری به دلیل خطای ارتباط ممکن نبود.');
      alert('ذخیره موفق بود، اما بازخوانی اطلاعات از سرور انجام نشد. برای بررسی صحت تاریخ همکاری دوباره تلاش کنید.');
      return;
    }
    const normalizeDate=v=>String(v||'').trim().replaceAll('/','-');
    if(normalizeDate(persisted.seniority_start)!==normalizeDate(u.seniority_start)||normalizeDate(persisted.employment_start_date)!==normalizeDate(u.employment_start_date)||normalizeDate(persisted.employment_end_date)!==normalizeDate(u.employment_end_date)){
      const actualStart=persisted.employment_start_date||'',actualEnd=persisted.employment_end_date||'';
      editBaselineRef.current={...u,employment_start_date:actualStart,employment_end_date:actualEnd};
      setEdit(current=>current&&Number(current.id)===Number(u.id)?{...current,employment_start_date:actualStart,employment_end_date:actualEnd}:current);
      setSaveMessage('اطلاعات ذخیره شد، اما تاریخ همکاری ثبت‌شده با مقدار درخواستی مغایرت دارد.');
      alert('تاریخ همکاری ذخیره‌شده در سرور متفاوت است؛ مقدار واقعی نمایش داده شد.');
      return;
    }
    setCustomDirty(false);
    setSaveMessage("اطلاعات کاربر با موفقیت ذخیره شد.");
    setPw("");
    if(closeAfter){editBaselineRef.current=null;setEdit(null);}
    else setEdit(current=>current&&Number(current.id)===Number(u.id)?{...current,...u}:current);
    await reload();
  }catch(error){setSaveMessage("");alert('ذخیرهٔ اطلاعات کاربر ناموفق بود: '+(error.message||error));}
  finally{setSavingUser(false);} };
  const add=async u=>{ const r=await db.createUser(u); setAdding(false); reload(); if(r&&r.sms_sent) alert("کاربر ساخته شد و نام کاربری/رمز عبور برای او پیامک شد."); };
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
        if(scanned===0||++steps>10000)throw Error('ادامه ممیزی امکان‌پذیر نیست؛ عملیات متوقف شد.');
        offset=Number(page.next_offset);
      }
    }catch(error){alert('ممیزی اطلاعات کاربران ناموفق بود: '+(error.message||error));}
    finally{setIdentityAuditBusy(false);}
  };
  const exportIdentityAudit=async()=>{
    try{
      const response=await fetch(API_BASE+'/admin/company-work/identity-audit/export',{headers:tok()});
      if(!response.ok)throw Error('دسترسی به گزارش ممیزی امکان‌پذیر نیست');
      const blob=await response.blob(),url=URL.createObjectURL(blob);
      const a=document.createElement('a');a.href=url;a.download='ممیزی-اطلاعات-هویتی-بانکی.xlsx';a.click();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
    }catch(e){alert(e.message||'دانلود گزارش ناموفق بود');}
  };

  const revoke=async(id,type)=>{ if(confirm("شناسهٔ دستگاه ("+(type==='android'?'اندروید':'وب')+") حذف شود؟")){ await db.revokeDevice(id,type); reload(); } };
  const delUser=async u=>{ if(confirm('حذف کامل کاربر «'+u.first_name+' '+u.last_name+'»؟ برگشت‌ناپذیر است.')){try{await db.deleteUser(u.id);await reload();}catch(error){alert('حذف کاربر ناموفق بود: '+(error.message||error));}} };
  const pickPhoto=async(u,file)=>{ if(!file)return; const data=await compressImage(file,512,0.6); await db.adminSetPhoto(u.id,data); setEdit(e=>e?{...e,photo:data}:e); reload(); };
  const pickSignature=async(u,file)=>{ if(!file)return; const data=await compressImage(file,500,0.7); await db.adminSetSignature(u.id,data); setEdit(e=>e?{...e,signature_data:data}:e); reload(); };
  const clearSignature=async(u)=>{ if(!confirm("امضای این کاربر حذف شود؟"))return; await db.adminSetSignature(u.id,""); setEdit(e=>e?{...e,signature_data:null}:e); reload(); };
  if(usersTab!=="users") return(<div className="panel">
    <h3>مدیریت کاربران</h3>
    <div className="row" style={{gap:8,marginBottom:14,flexWrap:"wrap"}}>
      <button className={"btn "+(usersTab==="users"?"p":"g")} onClick={()=>setUsersTab("users")}>اطلاعات کاربران</button>
      <button className={"btn "+(usersTab==="vehicles"?"p":"g")} onClick={()=>setUsersTab("vehicles")}>خودرو و موتورسیکلت</button>
      <button className={"btn "+(usersTab==="checklist"?"p":"g")} onClick={()=>setUsersTab("checklist")}>چک‌لیست خودرو و موتورسیکلت</button>
    </div>
    {usersTab==="vehicles"?<PersonnelVehicleAssets/>:<PersonnelVehicleChecklistV2/>}
  </div>);
  return(<div className="panel admin-workspace-page admin-list-page users-management-page"><div className="users-hero"><div className="users-hero-copy"><span className="users-eyebrow">مدیریت منابع انسانی / دسترسی‌ها</span><h3>مدیریت کاربران</h3><p>اطلاعات پرسنل، سطح دسترسی و دستگاه‌های متصل را از یک نمای یکپارچه مدیریت کنید.</p></div><div className="users-hero-actions"><button className="btn p" onClick={()=>setAdding(true)}>+ افزودن کاربر</button><button className="btn g" disabled={exportingUsers} onClick={async()=>{setExportingUsers(true);try{const res=await fetch(db.usersExportUrl(),{headers:tok()});if(!res.ok)throw new Error("دریافت فایل از سرور ناموفق بود");const blob=await res.blob();const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="اطلاعات_کامل_کاربران.xlsx";a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);}catch(e){alert(e.message||"خطا در دریافت خروجی کاربران");}finally{setExportingUsers(false);}}}>{exportingUsers?"در حال آماده‌سازی خروجی…":"⤓ خروجی کامل کاربران (Excel)"}</button></div></div>
    <div className="users-overview" aria-label="خلاصه نتایج فعلی"><div className="users-overview-card"><span>کاربران در نتایج فعلی</span><strong>{fa(users.length)}</strong><small>مطابق آخرین فیلتر اعمال‌شده</small></div><div className="users-overview-card"><span>کاربران فعال</span><strong>{fa(users.filter(u=>u.is_active).length)}</strong><small>در نتایج فعلی</small></div><div className="users-overview-card"><span>کاربران غیرفعال</span><strong>{fa(users.filter(u=>!u.is_active).length)}</strong><small>در نتایج فعلی</small></div></div>
    <div className="row page-switcher" style={{gap:8,marginBottom:14,flexWrap:"wrap"}}>
      <button className="btn p">اطلاعات کاربران</button>
      <button className="btn g" onClick={()=>setUsersTab("vehicles")}>خودرو و موتورسیکلت</button>
      <button className="btn g" onClick={()=>setUsersTab("checklist")}>چک‌لیست خودرو و موتورسیکلت</button>
    </div>
    <form className="users-filter-panel" onSubmit={e=>{e.preventDefault();reload();}}><div className="users-filter-heading"><div><strong>جست‌وجو و پالایش</strong><span>برای یافتن سریع‌تر نیروها، فیلترهای موردنظر را تنظیم کنید.</span></div><span className="users-filter-count" aria-live="polite">{usersLoading?"در حال دریافت…":fa(users.length)+" نتیجه"}</span></div><div className="users-filter-grid">
      <label className="users-filter-field">نام یا کد ملی<input className="input" type="search" placeholder="جست‌وجوی نام یا کد ملی…" value={f.q} onChange={e=>setF({...f,q:e.target.value})}/></label>
      <label className="users-filter-field">سمت<select className="input" value={f.role_id} onChange={e=>setF({...f,role_id:e.target.value})}><option value="">همهٔ سمت‌ها</option>{roles.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select></label>
      <label className="users-filter-field">منطقه<select className="input" value={f.zone_id} onChange={e=>setF({...f,zone_id:e.target.value})}><option value="">همهٔ مناطق</option>{zones.map(z=><option key={z.id} value={z.id}>{z.name}</option>)}</select></label>
      <label className="users-filter-field">وضعیت<select className="input" value={f.active} onChange={e=>setF({...f,active:e.target.value})}><option value="">همهٔ وضعیت‌ها</option><option value="1">فعال</option><option value="0">غیرفعال</option></select></label>
      <button className="btn p users-filter-submit" type="submit" disabled={usersLoading}>{usersLoading?"در حال جست‌وجو…":"اعمال فیلتر"}</button></div></form>
    {usersError&&<div className="workspace-inline-error users-load-error" role="alert"><span>دریافت فهرست کاربران انجام نشد: {usersError}</span><button type="button" className="btn g" onClick={()=>reload()}>تلاش دوباره</button></div>}
    <div className="users-table-heading"><div><h4>فهرست کاربران</h4><span>مشاهده و مدیریت اطلاعات کاربران در نتایج فعلی</span></div><span className="users-table-count">{fa(users.length)} کاربر</span></div>
    <ResponsiveTable><thead><tr><th></th><th>نام</th><th>کد ملی</th><th>سمت</th><th>درجه</th><th>ایمیل</th><th>تعهدات</th><th>دستگاه‌ها</th><th>وضعیت</th><th>اقدامات</th></tr></thead>
    <tbody>{pg.slice.map(u=><tr key={u.id}>
      <td>{u.photo?<img loading="lazy" decoding="async" className="users-avatar" src={u.photo} alt={"تصویر "+(u.first_name||"")+" "+(u.last_name||"")}/>:<span className="pf2 users-avatar-fallback">{(u.first_name||"؟")[0]}</span>}</td>
      <td><strong className="users-person-name">{u.first_name} {u.last_name}</strong></td><td style={{direction:"ltr",textAlign:"right"}}>{u.username||"—"}</td>
      <td>{u.role_title||rt(u.role_id)}</td><td style={{whiteSpace:"nowrap",color:"#b7791f",fontWeight:800}}>{starsForUser(u)}</td><td style={{direction:"ltr",textAlign:"right",fontSize:12}}>{u.email||"—"}</td>
      <td style={{textAlign:"center"}}>{(u.commitments_count>0)?<button type="button" className="badge" style={{background:"#fde7c9",color:"#b45309",border:"1px solid #f3d39f",cursor:"pointer",fontFamily:"inherit",fontWeight:800}} onClick={async()=>{try{const rows=await db.userCommitments(u.id);setCommitmentsModal({user:u,rows:Array.isArray(rows)?rows:[]});}catch(e){alert(e.message||"خطا در دریافت تعهدات");}}}>{fa(u.commitments_count)}</button>:<span style={{color:"var(--muted)"}}>۰</span>}</td>
      <td><div className="users-device-tags">{u.android_bound&&<span title="دستگاه اندروید متصل">📱 اندروید</span>}{u.web_bound&&<span title="مرورگر وب متصل">🖥 وب</span>}{!u.android_bound&&!u.web_bound&&<span className="users-device-empty">—</span>}</div></td>
      <td><span className={"badge "+(u.is_active?"b-ok":"b-no")}>{u.is_active?"فعال":"غیرفعال"}</span></td>
      <td><div className="row users-row-actions" style={{gap:6,flexWrap:"wrap"}}>
        <button className="btn g" onClick={()=>{setEditTab("profile");const newDraft={...u,seniority_loading:true,allow_android:u.allow_android==1,allow_web:u.allow_web==1,security_exempt:u.security_exempt==1,presence_required:u.presence_required==1,can_send_sms:u.can_send_sms==1,can_be_substitute:u.can_be_substitute==1,can_welfare:u.can_welfare==1,can_cultural:u.can_cultural==1,can_manage_temp_drivers:u.can_manage_temp_drivers==1,birth_iso:u.birth_date?isoFromJ(...String(u.birth_date).replace(/[\/.]/g,"-").split("-").map(Number)):""};editBaselineRef.current=newDraft;setCustomDirty(false);setSaveMessage("");setEdit(newDraft);setPw("");GET('/admin/users/'+u.id+'/employment-period').then(period=>{if(editBaselineRef.current&&Number(editBaselineRef.current.id)===Number(u.id))editBaselineRef.current={...editBaselineRef.current,employment_start_date:period.employment_start_date||'',employment_end_date:period.employment_end_date||''};setEdit(current=>current&&Number(current.id)===Number(u.id)?{...current,employment_start_date:period.employment_start_date||'',employment_end_date:period.employment_end_date||''}:current)}).catch(error=>{alert('دریافت تاریخ همکاری از سرور ناموفق بود: '+(error.message||error));});GET('/admin/seniority').then(result=>{const record=(result.rows||[]).find(row=>Number(row.id)===Number(u.id));setEdit(current=>current&&Number(current.id)===Number(u.id)?{...current,seniority_loading:false,seniority_days:record?.initialized?record.seniority_days:null}:current)}).catch(()=>setEdit(current=>current&&Number(current.id)===Number(u.id)?{...current,seniority_loading:false,seniority_days:null}:current));}}>ویرایش</button>
        <button className="btn g" onClick={()=>setLineModal(u)}>خطوط</button>
        <button className="btn g users-danger-action" onClick={()=>delUser(u)}>حذف</button></div></td></tr>)}</tbody></ResponsiveTable>
    {!users.length&&!usersLoading&&!usersError&&<div className="users-empty-state" role="status"><strong>کاربری با این فیلترها پیدا نشد</strong><span>عبارت جست‌وجو یا وضعیت و سمت انتخابی را تغییر دهید و دوباره فیلتر کنید.</span><button className="btn g" onClick={()=>{const cleared={q:"",role_id:"",zone_id:"",active:""};setF(cleared);reload(cleared);}}>پاک‌کردن فیلترها</button></div>}
    {pg.Pager()}
    {commitmentsModal&&<Modal title={"تعهدات "+(commitmentsModal.user.first_name||"")+" "+(commitmentsModal.user.last_name||"")} onClose={()=>setCommitmentsModal(null)}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,marginBottom:12}}>
        <div style={{fontSize:12,color:"var(--muted)"}}>تعداد تعهدات: <b style={{color:"#b45309"}}>{fa(commitmentsModal.rows.length)}</b></div>
        <span className="badge" style={{background:"#fde7c9",color:"#b45309"}}>تعهدات انضباطی</span>
      </div>
      {commitmentsModal.rows.length?<div style={{display:"grid",gap:10,maxHeight:"65vh",overflowY:"auto"}}>
        {commitmentsModal.rows.map((c,i)=><div key={c.id||i} style={{border:"1px solid var(--line)",borderRadius:12,padding:12,background:"var(--card,#fff)"}}>
          <div style={{display:"flex",justifyContent:"space-between",gap:10,alignItems:"flex-start"}}>
            <b>{c.title||"تعهد بدون عنوان"}</b>
            <span style={{fontSize:11,color:"var(--muted)",whiteSpace:"nowrap"}}>{c.commit_jdate||"—"}</span>
          </div>
          {c.reason_title&&<div style={{fontSize:11,color:"var(--muted)",marginTop:5}}>دلیل: {c.reason_title}</div>}
          {c.description&&<div style={{fontSize:12,lineHeight:1.8,marginTop:8,whiteSpace:"pre-wrap"}}>{c.description}</div>}
          <div className="row" style={{gap:8,marginTop:9,flexWrap:"wrap"}}>
            {c.created_by_name&&<span style={{fontSize:10,color:"var(--muted)"}}>ثبت‌کننده: {c.created_by_name}</span>}
            {c.has_attachment?<button type="button" className="btn g" onClick={async()=>{try{const a=await GET('/admin/user-commitments/'+c.id+'/attachment');if(a&&a.attachment_data){const w=window.open();if(w)w.document.write('<iframe src="'+a.attachment_data.replace(/"/g,'&quot;')+'" style="border:0;width:100vw;height:100vh"></iframe>');}}catch(e){alert(e.message||"خطا در دریافت پیوست");}}}>مشاهده پیوست</button>:null}
          </div>
        </div>)}
      </div>:<p className="muted" style={{textAlign:"center",padding:12}}>برای این نیرو تعهدی ثبت نشده است.</p>}
      <button className="btn g" style={{marginTop:14,width:"100%"}} onClick={()=>setCommitmentsModal(null)}>بستن</button>
    </Modal>}
    {edit&&<Modal title="ویرایش کاربر" className="users-edit-dialog" style={{width:"min(1100px,calc(100vw - 24px))"}} onClose={closeUserEditor}>
      <div className="users-edit-summary">
        {edit.photo?<img src={edit.photo} alt="تصویر پرسنلی" className="users-edit-avatar"/>:<span className="users-edit-avatar users-edit-avatar-fallback">{(edit.first_name||"؟")[0]}</span>}
        <div className="users-edit-summary-name">
          <strong>{edit.first_name||""} {edit.last_name||""}</strong>
          <small>{edit.username||"—"} · {edit.personnel_code||"کد پرسنلی ثبت نشده"} · {edit.role_title||rt(edit.role_id)||"سمت ثبت نشده"}</small>
        </div>
        <span className={"badge "+(edit.is_active?"b-ok":"b-no")}>{edit.is_active?"حساب فعال":"حساب غیرفعال"}</span>
      </div>
      <div className="users-edit-navigation" aria-label="دسته‌بندی اطلاعات کاربر">
        <div className="users-edit-groups" role="group" aria-label="گروه‌های اطلاعات">
          {[
            {key:"personal",label:"مشخصات فردی",first:"identity",tabs:["profile","identity","contact","family"]},
            {key:"work",label:"سازمانی و همکاری",first:"organization",tabs:["organization","employment"]},
            {key:"finance",label:"مالی و حقوق",first:"financial",tabs:["financial"]},
            {key:"extra",label:"اطلاعات تکمیلی",first:"custom",tabs:["custom"]},
            {key:"security",label:"حساب و دسترسی",first:"access",tabs:["access"]}
          ].map(group=><button key={group.key} type="button" className={"btn "+(group.tabs.includes(editTab)?"p":"g")}
            aria-pressed={group.tabs.includes(editTab)} onClick={()=>setEditTab(group.first)}>{group.label}</button>)}
        </div>
        <label className="users-edit-subnav">زیر‌بخش
          <select className="input" aria-label="انتخاب زیر‌بخش اطلاعات کاربر" value={editTab} onChange={e=>setEditTab(e.target.value)}>
            {( ["profile","identity","contact","family"].includes(editTab)
              ?[["profile","مشخصات اصلی و تصویر"],["identity","هویتی"],["contact","تماس و نشانی"],["family","خانوادگی"]]
              :["organization","employment"].includes(editTab)
              ?[["organization","سمت و محل خدمت"],["employment","همکاری و سنوات"]]
              :editTab==="financial"?[["financial","حقوق و اطلاعات مالی"]]
              :editTab==="custom"?[["custom","اطلاعات تکمیلی و سفارشی"]]
              :[["access","تنظیمات حساب و دسترسی"]]
            ).map(([key,title])=><option key={key} value={key}>{title}</option>)}
          </select>
        </label>
      </div>
      <div className="users-edit-body">
      {<div>

      <div style={{display:editTab==="profile"?"block":"none"}}>
        <div className="row" style={{marginBottom:14}}><label className="btn g" style={{cursor:"pointer"}}>تغییر تصویر کاربر<input type="file" accept="image/*" hidden onChange={e=>pickPhoto(edit,e.target.files[0])}/></label></div>
        <div className="row" style={{gap:10,flexWrap:"wrap"}}>
          <div style={{flex:1,minWidth:180}}><label>نام</label><input className="input" value={edit.first_name||""} onChange={e=>setEdit({...edit,first_name:e.target.value})}/></div>
          <div style={{flex:1,minWidth:180}}><label>نام خانوادگی</label><input className="input" value={edit.last_name||""} onChange={e=>setEdit({...edit,last_name:e.target.value})}/></div>
        </div>
        <div style={{marginTop:14,paddingTop:12,borderTop:"1px solid var(--line)"}}>
          <label className="label">امضای پرسنلی</label>
          <div className="row" style={{gap:10,alignItems:"center",flexWrap:"wrap",marginTop:6}}>
            {edit.signature_data?<img src={edit.signature_data} alt="امضای پرسنلی" style={{width:120,height:60,borderRadius:8,objectFit:"contain",background:"#fff",border:"1px solid var(--line)"}}/>:<span className="muted">امضایی ثبت نشده است.</span>}
            <label className="btn g" style={{cursor:"pointer"}}>{edit.signature_data?"تغییر امضا":"افزودن امضا"}<input type="file" accept="image/*" hidden onChange={e=>pickSignature(edit,e.target.files[0])}/></label>
            {edit.signature_data&&<button type="button" className="btn g" style={{color:"var(--danger)"}} onClick={()=>clearSignature(edit)}>حذف امضا</button>}
          </div>
          <p className="muted" style={{fontSize:11.5}}>امضای ثبت‌شده در گزارش‌ها و چاپ‌های مرتبط با کاربر استفاده می‌شود.</p>
        </div>
      </div>
      <div style={{display:editTab==="identity"?"block":"none"}}>
        <div className="row" style={{gap:12,flexWrap:"wrap"}}>
          <div style={{flex:1,minWidth:180}}><label>کد ملی</label><input className="input" dir="ltr" maxLength="32" value={faPlain(edit.national_code||"")} onChange={e=>setEdit({...edit,national_code:onlyDigits(e.target.value)})}/>{edit.national_code&&<small role="status" style={{color:offlineNationalIdWeb(edit.national_code).valid?"var(--ok,#087f5b)":"var(--danger,#bd2929)"}}>{offlineNationalIdWeb(edit.national_code).message}</small>}</div>
          <div style={{flex:1,minWidth:180}}><label>کد پرسنلی</label><input className="input" dir="ltr" value={faPlain(edit.personnel_code||"")} onChange={e=>setEdit({...edit,personnel_code:onlyDigits(e.target.value)})}/></div>
          <div style={{flex:1,minWidth:180}}><label>تاریخ تولد</label><JDate yearFrom={1320} yearTo={todayJ()[0]} value={edit.birth_iso||(edit.birth_date?isoFromJ(...String(edit.birth_date).replace(/[\/.]/g,"-").split("-").map(Number)):"")} onChange={v=>{let bd="";if(v){const [y,m,d]=v.split("-").map(Number);const [jy,jm,jd]=gregToJalali(y,m,d);bd=jy+"-"+String(jm).padStart(2,"0")+"-"+String(jd).padStart(2,"0");}setEdit({...edit,birth_iso:v,birth_date:bd});}}/>{edit.birth_date&&<span className="muted" style={{fontSize:11}}>{faPlain(String(edit.birth_date).replace(/-/g,"/"))}</span>}</div>
        </div>
      </div>
      <div style={{display:editTab==="contact"?"block":"none"}}>
        <div className="row" style={{gap:12,flexWrap:"wrap"}}>
          <div style={{flex:1,minWidth:190}}><label>تلفن همراه</label><input className="input" dir="ltr" inputMode="tel" value={faPlain(edit.phone||"")} onChange={e=>setEdit({...edit,phone:e.target.value.replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))})}/></div>
          <div style={{flex:1,minWidth:190}}><label>ایمیل</label><input className="input" dir="ltr" value={edit.email||""} onChange={e=>setEdit({...edit,email:e.target.value})}/></div>
        </div>
        <label>آدرس محل سکونت</label><textarea className="input" rows="3" value={edit.address||""} onChange={e=>setEdit({...edit,address:e.target.value})}/>
      </div>
      <div style={{display:editTab==="organization"?"block":"none"}}>
        <div className="row" style={{gap:12,flexWrap:"wrap"}}>
          <div style={{flex:1,minWidth:180}}><label>سمت</label><select className="input" value={edit.role_id||""} onChange={e=>setEdit({...edit,role_id:+e.target.value})}>{roles.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select></div>
          <div style={{flex:1,minWidth:180}}><label>منطقه</label><select className="input" value={edit.zone_id||""} onChange={e=>setEdit({...edit,zone_id:e.target.value?+e.target.value:null})}><option value="">بدون منطقه</option>{zones.map(z=><option key={z.id} value={z.id}>{z.name}</option>)}</select></div>
          <div style={{flex:1,minWidth:160}}><label>تعداد ستاره درجه</label><input className="input" type="text" inputMode="numeric" value={faPlain(edit.rank_stars??"")} placeholder="خالی = پیش‌فرض سمت" onChange={e=>{const digits=onlyDigits(e.target.value);setEdit({...edit,rank_stars:digits===""?null:Math.max(0,Math.min(5,Number(digits)))})}}/><small className="muted">پیش‌فرض: ناظر/اپراتور ۱، بازرس ۲، سربازرس ۴</small></div>
        </div>
        {(edit.device_model||edit.android_version)&&<p className="muted" style={{fontSize:12}}>دستگاه: {edit.device_model||"—"} · {edit.android_version||""} · نسخه برنامه: {edit.app_version||"—"}</p>}
      </div>
      <div style={{display:editTab==="employment"?"block":"none"}}>
        <div className="row" style={{gap:12,flexWrap:"wrap"}}>
          <div style={{flex:1,minWidth:190}}><label>تاریخ شروع به کار</label><JDate jalali yearFrom={1350} yearTo={todayJ()[0]+2} value={edit.employment_start_date||""} onChange={v=>setEdit({...edit,employment_start_date:v})}/></div>
          <div style={{flex:1,minWidth:190}}><label>تاریخ شروع سنوات</label><JDate jalali yearFrom={1350} yearTo={todayJ()[0]+2} value={edit.seniority_start||""} onChange={v=>setEdit({...edit,seniority_start:v})}/></div>
          <div style={{flex:1,minWidth:190}}><label>تاریخ اتمام همکاری (اختیاری)</label><JDate jalali yearFrom={1350} yearTo={todayJ()[0]+5} value={edit.employment_end_date||""} onChange={v=>setEdit({...edit,employment_end_date:v})}/><button type="button" className="btn g" onClick={()=>setEdit({...edit,employment_end_date:""})}>حذف تاریخ اتمام</button></div>
          <div style={{flex:1,minWidth:170}}><label>تعداد روز سنوات</label><input className="input" type="text" readOnly aria-label="تعداد روز سنوات (فقط نمایش)" value={edit.seniority_loading?"در حال دریافت…":edit.seniority_days==null?"ثبت نشده":fa(edit.seniority_days)} style={{background:"var(--surface,#f2f5f7)",cursor:"default",fontWeight:700}}/><small className="muted">اطلاعات از مدیریت سنوات دریافت می‌شود.</small></div>
        </div>
        <LeaveBalance userId={edit.id}/>
      </div>
      <div style={{display:editTab==="family"?"block":"none"}}>
        <div className="row" style={{gap:12,flexWrap:"wrap"}}>
          <div style={{flex:1,minWidth:180}}><label>وضعیت تأهل</label><select className="input" value={edit.marital_status||""} onChange={e=>setEdit({...edit,marital_status:e.target.value})}><option value="">—</option><option value="مجرد">مجرد</option><option value="متاهل">متاهل</option></select></div>
          <div style={{flex:1,minWidth:180}}><label>تعداد فرزند</label><input className="input" type="text" inputMode="numeric" value={faPlain(edit.children_count??"")} onChange={e=>{const digits=onlyDigits(e.target.value);setEdit({...edit,children_count:digits===""?null:Number(digits)})}}/></div>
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
      <label>تغییر رمز عبور (خالی = بدون تغییر)</label><input className="input" type="password" autoComplete="new-password" value={pw} placeholder="رمز جدید" onChange={e=>setPw(e.target.value)}/>
      <div className="row" style={{gap:16,marginTop:12,flexWrap:"wrap"}}>
        <label className="row" style={{gap:6}}><input type="checkbox" checked={edit.is_active} onChange={e=>setEdit({...edit,is_active:e.target.checked})}/>فعال</label>
        <label className="row" style={{gap:6}}><input type="checkbox" checked={edit.allow_android} onChange={e=>setEdit({...edit,allow_android:e.target.checked})}/>ورود با اندروید</label>
        <label className="row" style={{gap:6}}><input type="checkbox" checked={edit.allow_web} onChange={e=>setEdit({...edit,allow_web:e.target.checked})}/>ورود با وب</label>
        <label className="row" style={{gap:6}}><input type="checkbox" checked={!!edit.can_send_sms} onChange={e=>setEdit({...edit,can_send_sms:e.target.checked})}/>اجازهٔ ارسال پیامک</label>
        <label className="row" style={{gap:6}}><input type="checkbox" checked={!!edit.presence_required} onChange={e=>setEdit({...edit,presence_required:e.target.checked})}/>مشمول صحت‌سنجی حضور</label>
        <label className="row" style={{gap:6}}><input type="checkbox" checked={!!edit.can_be_substitute} onChange={e=>setEdit({...edit,can_be_substitute:e.target.checked})}/>می‌تواند نیروی جایگزین مرخصی باشد</label>
        <label className="row" style={{gap:6}}><input type="checkbox" checked={!!edit.can_welfare} onChange={e=>setEdit({...edit,can_welfare:e.target.checked})}/>دسترسی ثبت رفاهیات</label>
        <label className="row" style={{gap:6}}><input type="checkbox" checked={!!edit.can_cultural} onChange={e=>setEdit({...edit,can_cultural:e.target.checked})}/>دسترسی ثبت فعالیت فرهنگی</label>
        <label className="row" style={{gap:6}}><input type="checkbox" checked={!!edit.can_manage_temp_drivers} onChange={e=>setEdit({...edit,can_manage_temp_drivers:e.target.checked})}/>اجازهٔ مدیریت رانندگان موقت خطوط ویژه</label></div>
      <div style={{marginTop:12,padding:"10px 12px",background:"var(--warn-soft)",borderRadius:10,border:"1px solid #f0e2b8"}}>
        <label className="row" style={{gap:8,alignItems:"flex-start"}}><input type="checkbox" checked={!!edit.security_exempt} onChange={e=>setEdit({...edit,security_exempt:e.target.checked})}/>
          <span><b>معافیت امنیتی این کاربر</b><br/><small style={{color:"var(--muted)"}}>در صورت فعال‌بودن، این کاربر می‌تواند با وجود روشن‌بودن «حالت توسعه‌دهنده»، «موقعیت جعلی» و «VPN» وارد و از برنامه استفاده کند (محدودیت‌های امنیتی برای او اعمال نمی‌شود).</small></span></label></div>
      <div className="row" style={{gap:8,marginTop:12}}>
        <button className="btn g" onClick={()=>revoke(edit.id,'android')}>حذف دستگاه اندروید</button>
        <button className="btn g" onClick={()=>revoke(edit.id,'web')}>حذف نشست وب</button></div>
      </>}
      </div>
      <div className="users-edit-footer">
        <span className="muted" role="status">{savingUser?"در حال ذخیره اطلاعات کاربر…":editDirty?"تغییرات ذخیره‌نشده وجود دارد.":saveMessage||"اطلاعات اصلی و تکمیلی به‌صورت یکپارچه ذخیره می‌شوند."}</span>
        <button className="btn g" type="button" disabled={savingUser} onClick={closeUserEditor}>انصراف</button>
        <button className="btn g" type="button" disabled={savingUser||!editDirty} onClick={()=>save(edit,false)}>ذخیره تغییرات</button>
        <button className="btn p" type="button" disabled={savingUser} onClick={()=>save(edit)}>{savingUser?"در حال ذخیره…":"ذخیره و بستن"}</button>
      </div></Modal>}
    {identityAudit&&<Modal title="ممیزی ساختاری کاربران فعال و غیرفعال" onClose={()=>setIdentityAudit(null)} style={{width:"min(96vw,1100px)"}}>
      <p role="status">پیشرفت: {fa(identityAudit.scanned)} از {fa(identityAudit.total)} کاربر {identityAudit.done?"— تکمیل شد":"— در حال بررسی"}</p>
      <progress style={{width:"100%"}} max={Math.max(identityAudit.total,1)} value={identityAudit.scanned} aria-label="میزان واقعی پیشرفت ممیزی"/>
      <div className="row" style={{gap:8,flexWrap:"wrap",marginBlock:12}}>
        {Object.entries(identityAudit.counts||{}).filter(([key])=>key!=="valid").map(([key,value])=><span className="badge" key={key}>{({invalid_national:"کد ملی نامعتبر",missing_national:"کد ملی ناموجود",duplicate_national:"کد ملی تکراری",invalid_iban:"شبای نامعتبر",bank_mismatch:"مغایرت بانک",unverified_account:"حساب استعلام‌نشده",missing_banking:"اطلاعات بانکی ناموجود"})[key]||key}: {fa(value)}</span>)}
      </div>
      <label>جستجو در مغایرت‌ها<input className="input" type="search" value={identityAuditQ} onChange={e=>setIdentityAuditQ(e.target.value)}/></label>
      <div style={{overflowX:"auto",maxHeight:"50vh"}}><table style={{minWidth:650}}><thead><tr><th>نام</th><th>شماره پرسنلی</th><th>وضعیت</th><th>مغایرت</th></tr></thead>
      <tbody>{identityAudit.issues.filter(r=>[r.name,r.personnel_code,...(r.errors||[])].join(" ").includes(identityAuditQ)).map(r=><tr key={r.user_id}><td>{r.name}</td><td>{faPlain(r.personnel_code||"—")}</td><td>{r.is_active?"فعال":"غیرفعال"}</td><td>{(r.errors||[]).join("؛ ")}</td></tr>)}</tbody></table></div>
      <p className="muted">بدون تغییر اطلاعات کاربران؛ ساختار شماره‌ها بررسی می‌شود و مالکیت حساب تأیید نمی‌شود.</p>
      <div className="row" style={{gap:8,flexWrap:"wrap"}}><button className="btn" disabled={identityAuditBusy} onClick={exportIdentityAudit}>خروجی Excel مغایرت‌ها</button><button className="btn" onClick={()=>setIdentityAudit(null)}>بستن</button></div>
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
    catch(error){alert(error.message||"ثبت کاربر انجام نشد.");}
    finally{setSaving(false);}
  };
  return(<Modal title="افزودن کاربر جدید" onClose={onClose}>
    <div className="row"><div><label>نام</label><input className="input" onChange={e=>setF({...f,first_name:e.target.value})}/></div>
      <div><label>نام خانوادگی</label><input className="input" onChange={e=>setF({...f,last_name:e.target.value})}/></div></div>
    <label>نام کاربری (کد ملی)</label><input className="input" dir="ltr" maxLength="32" value={f.username} onChange={e=>setF({...f,username:e.target.value})}/>{f.username&&<small role="status" style={{color:offlineNationalIdWeb(f.username).valid?"var(--ok,#087f5b)":"var(--danger,#bd2929)"}}>{offlineNationalIdWeb(f.username).message}</small>}
    <label>ایمیل (اختیاری)</label><input className="input" dir="ltr" onChange={e=>setF({...f,email:e.target.value})}/>
    <div className="row" style={{gap:10,flexWrap:"wrap"}}><div style={{flex:1,minWidth:170}}><label>تاریخ تولد</label><JDate yearFrom={1320} yearTo={todayJ()[0]} value={f.birth_iso||""} onChange={v=>{ let bd=""; if(v){ const [y,m,d]=v.split("-").map(Number); const [jy,jm,jd]=gregToJalali(y,m,d); bd=`${jy}-${String(jm).padStart(2,"0")}-${String(jd).padStart(2,"0")}`; } setF({...f,birth_iso:v,birth_date:bd}); }}/>{f.birth_date&&<span className="muted" style={{fontSize:11}}>{String(f.birth_date).replace(/-/g,"/")}</span>}</div></div>
    <label>تاریخ شروع به کار (اختیاری)</label><JDate jalali yearFrom={1350} yearTo={todayJ()[0]+2} value={f.employment_start_date||""} onChange={value=>setF({...f,employment_start_date:value})}/>
    <label>تاریخ شروع سنوات (اختیاری)</label><JDate jalali yearFrom={1350} yearTo={todayJ()[0]+2} value={f.seniority_start||""} onChange={value=>setF({...f,seniority_start:value})}/>
    <label>سمت</label><select className="input" value={f.role_id} onChange={e=>setF({...f,role_id:+e.target.value})}>{roles.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select>
    <label>منطقه</label><select className="input" onChange={e=>setF({...f,zone_id:e.target.value?+e.target.value:null})}><option value="">بدون منطقه</option>{zones.map(z=><option key={z.id} value={z.id}>{z.name}</option>)}</select>
    <label>رمز اولیهٔ تصادفی (حداقل ۱۲ کاراکتر)</label><div className="row" style={{gap:8}}><input className="input" dir="ltr" value={f.password} onChange={e=>setF({...f,password:e.target.value})}/><button type="button" className="btn g" onClick={()=>setF({...f,password:crypto.randomUUID().replace(/-/g,"").slice(0,16)})}>رمز جدید</button></div>
    <div className="row" style={{gap:16,marginTop:10}}>
      <label className="row" style={{gap:6}}><input type="checkbox" checked={f.allow_android} onChange={e=>setF({...f,allow_android:e.target.checked?1:0})}/>اندروید</label>
      <label className="row" style={{gap:6}}><input type="checkbox" checked={f.allow_web} onChange={e=>setF({...f,allow_web:e.target.checked?1:0})}/>وب</label></div>
    <button className="btn p" style={{marginTop:12}} disabled={saving} onClick={submit}>{saving?"در حال ثبت…":"ساخت کاربر"}</button></Modal>);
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
  return(<Modal title={`خطوط مجاز — ${user.first_name} ${user.last_name}`} onClose={onClose}>
    <p style={{fontSize:12,color:"var(--muted)",marginBottom:10}}>خطوطی که این نیرو مجاز به مشاهدهٔ اطلاعات آنهاست را انتخاب کنید. مجوز ثبت حضور در ستون جداگانه تعیین می‌شود.</p>
    <input className="input" placeholder="جستجوی خط (کد یا مبدأ/مقصد)…" value={q} onChange={e=>setQ(e.target.value)} style={{marginBottom:8}}/>
    <div className="row" style={{justifyContent:"space-between",marginBottom:6,flexWrap:"wrap"}}>
      <button className="btn g" onClick={()=>setSel(s=>Array.from(new Set([...s,...flt.map(l=>Number(l.id))])))}>انتخاب همهٔ نتایج</button>
      <button className="btn g" onClick={()=>{setSel([]);setCheckinSel([]);}}>پاک‌کردن انتخاب‌ها</button>
      <span className="muted" style={{fontSize:12}}>{fa(sel.length)} خط دارای دسترسی اطلاعات · {fa(checkinSel.filter(id=>sel.includes(Number(id))).length)} خط مجاز ثبت حضور</span>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) 94px 94px",gap:8,padding:"8px 10px",fontSize:11,fontWeight:800,color:"var(--muted)",borderBottom:"1px solid var(--line)"}}>
      <span>خط</span><span style={{textAlign:"center"}}>دسترسی اطلاعات</span><span style={{textAlign:"center"}}>ثبت حضور من</span>
    </div>
    <div style={{maxHeight:340,overflow:"auto"}}>{flt.map(l=>{
      const id=Number(l.id),selected=sel.includes(id),checkin=checkinSel.includes(id);
      return <div key={l.id} style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) 94px 94px",gap:8,alignItems:"center",padding:"9px 10px",border:"1px solid var(--line)",borderRadius:10,marginBottom:6}}>
        <span style={{fontSize:13}}>خط {l.code} — {l.origin} به {l.destination}</span>
        <label style={{display:"flex",justifyContent:"center",alignItems:"center",gap:5,fontSize:11,cursor:"pointer"}}><input type="checkbox" checked={selected} onChange={()=>toggle(id)}/><span>مجاز</span></label>
        <label style={{display:"flex",justifyContent:"center",alignItems:"center",gap:5,fontSize:11,cursor:selected?"pointer":"not-allowed",opacity:selected?1:.45}}><input type="checkbox" checked={selected&&checkin} disabled={!selected} onChange={()=>toggleCheckin(id)}/><span>مجاز</span></label>
      </div>;
    })}</div>
    <button className="btn p" style={{marginTop:12,width:"100%"}} onClick={save}>ذخیرهٔ مجوزها ({fa(sel.length)} خط اطلاعات · {fa(checkinSel.filter(id=>sel.includes(Number(id))).length)} خط ثبت حضور)</button>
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
  const roleOf=user=>String(user.role_title||'').replace(/[يكئ]/g,character=>character==='ك'?'ک':'ی').replace(/[\s\u200c\u200dـ]/g,'');
  // Match OrgChart::roleKey / eligibleZoneLeader on the server exactly:
  // supervisors, office staff and senior chiefs are never area inspectors.
  const leaderKind=(user,kind)=>{
    const role=roleOf(user);
    if(Number(user.is_active)!==1)return false;
    if(role.includes('صدورپروانه')||role.includes('مدیراجرایی')||
       (role.includes('معاون')&&role.includes('بازرسی'))||
       (role.includes('رییساداره')&&role.includes('بازرسی'))||
       role.includes('سربازرسارشد'))return false;
    if(kind==='senior')return role.includes('سربازرس');
    if(role.includes('سربازرس')||role.includes('اداری'))return false;
    if(role.includes('گشت')&&role.includes('موتور'))return role.includes('بازرس');
    return role.includes('بازرس');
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
    setError(prior.length!==valid.length?'بازرسان غیرفعال یا دارای سمت نامعتبر از انتخاب‌های قبلی کنار گذاشته شدند. لطفاً مسئولان فعلی را بررسی کنید.':'');
  };
  const openCreate=(parentId=null)=>{
    setLeadership({id:null,name:'منطقه جدید',parent_id:parentId,workflow_mode:''});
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
    if(!workflowValid)throw Error('نوع سلسله‌مراتب و مسئولان الزامی را تکمیل کنید.');
    const payload=workflowPayload();
    const previous=leadership;
    let created=null;
    if(!previous.id){
      if(!nz.trim())throw Error('نام منطقه را وارد کنید.');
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
      setError('سلسله‌مراتب ذخیره شد؛ اما تازه‌سازی فهرست با خطا روبه‌رو شد. صفحه را بازخوانی کنید: '+(refreshError?.message||'خطای ارتباط با سرور'));
    }
  });
  const pathFor=zone=>{const parts=[],seen=new Set();let current=zone;while(current&&!seen.has(+current.id)){seen.add(+current.id);parts.unshift(current.name);current=zones.find(item=>+item.id===+current.parent_id);}return parts.join(' / ');};
  const isDescendant=(candidate,ancestor)=>{const seen=new Set();let current=candidate;while(current&&!seen.has(+current.id)){if(+current.id===+ancestor)return true;seen.add(+current.id);current=zones.find(item=>+item.id===+current.parent_id);}return false;};
  const ordered=zones.slice().sort((left,right)=>pathFor(left).localeCompare(pathFor(right),'fa'));
  // «ادمین» حساب سیستمی است؛ پرچم مدیریت سمت یا سطح ۱ به‌تنهایی دلیل حذف پرسنل نیست.
  const isRegionMember=u=>Number(u.is_active)===1&&!['admin','superadmin'].includes(String(u.username||'').trim().toLowerCase());
  const reload=async()=>{
    const [nextUsers,nextZones,audit]=await Promise.all([db.users(),db.zones(),
      db.zoneWorkflowAudit().catch(e=>{setAuditError(e.message||'خطای گزارش تنظیمات مناطق');return null;})]);
    setUsers(nextUsers.filter(isRegionMember));setZones(nextZones);
    if(audit){setWorkflowAudit(audit);setAuditError('');}
  };
  useEffect(()=>{reload().catch(failure=>setError(failure.message||'بارگذاری مناطق انجام نشد.'))},[]);
  const mutate=async action=>{if(mutation.current)return;mutation.current=true;setBusy(true);setError("");try{await action();}catch(failure){setError(failure.message||'ذخیره تغییرات انجام نشد.');}finally{mutation.current=false;setBusy(false);}};
  const setLeaveRequirement=(zone,required)=>mutate(async()=>{await db.updateZone(zone.id,zone.name,undefined,required);setZones(current=>current.map(item=>+item.id===+zone.id?{...item,leave_requires_substitute:required?1:0}:item));});
  const assign=(uid,zid)=>{if(!users.some(user=>+user.id===+uid))return;return mutate(async()=>{await db.setOrg(uid,{zone_id:zid});setUsers(current=>current.map(user=>+user.id===+uid?{...user,zone_id:zid}:user));});};
  const addZone=()=>openCreate(newParent?Number(newParent):null);
  const addChild=()=>openCreate(child?Number(child.id):null);
  const saveZone=()=>{const name=editName.trim();if(!name||!editing)return;return mutate(async()=>{const parent_id=editParent?+editParent:null;await db.updateZone(editing.id,name,parent_id);setZones(current=>current.map(zone=>+zone.id===+editing.id?{...zone,name,parent_id}:zone));setEditing(null);});};
  const removeZone=zone=>{if(busy||!confirm(`منطقهٔ «${zone.name}» حذف شود؟ نیروهای آن حذف نمی‌شوند و به «بدون منطقه» منتقل می‌شوند.`))return;return mutate(async()=>{await db.deleteZone(zone.id);setZones(current=>current.filter(item=>+item.id!==+zone.id).map(item=>+item.parent_id===+zone.id?{...item,parent_id:null}:item));setUsers(current=>current.map(user=>+user.zone_id===+zone.id?{...user,zone_id:null}:user));});};
  const Card=u=><div className="card-p kh-region-person" key={u.id} draggable={!busy} onDragStart={e=>e.dataTransfer.setData("uid",u.id)}>
    <span>{u.first_name} {u.last_name}</span><small>{u.role_title}</small></div>;
  const Col=(title,zid)=><div className={"col"+(over===zid?" over":"")} key={zid||"none"}
    onDragOver={e=>{e.preventDefault();setOver(zid)}} onDragLeave={()=>setOver(null)}
    onDrop={e=>{assign(+e.dataTransfer.getData("uid"),zid);setOver(null)}}>
    {zid!=null&&(()=>{const zone=zones.find(item=>+item.id===+zid);return <label className="row" style={{gap:6,marginBottom:8,fontSize:13}}><input type="checkbox" disabled={busy} checked={!!Number(zone.leave_requires_substitute)} onChange={event=>setLeaveRequirement(zone,event.target.checked)}/> نیاز به نیروی جایگزین مرخصی</label>;})()}
    <h4 className="row" style={{justifyContent:"space-between",gap:8,flexWrap:'wrap'}}><span>{title}</span>{zid!=null&&<span className="row" style={{gap:5,flexWrap:'wrap'}}><button className="btn g" disabled={busy} onClick={()=>openLeaders(zones.find(item=>+item.id===+zid))}>تعیین مسئولان</button><button className="btn g" disabled={busy} onClick={()=>{const zone=zones.find(item=>+item.id===+zid);openCreate(Number(zone.id));}}>+ زیرمنطقه</button><button className="btn g" disabled={busy} onClick={()=>{const zone=zones.find(item=>+item.id===+zid);setEditing(zone);setEditName(zone.name);setEditParent(zone.parent_id?String(zone.parent_id):'');}}>ویرایش</button><button className="btn d" disabled={busy} onClick={()=>removeZone(zones.find(item=>+item.id===+zid))}>حذف</button></span>}</h4>{zid!=null&&(()=>{const zone=zones.find(item=>+item.id===+zid);return <div style={{fontSize:12,lineHeight:2,marginBottom:10}}><div className="muted">{pathFor(zone)}</div><div className={'kh-region-status '+(zone.workflow_configured?'ready':'missing')}>{zone.workflow_configured?(zone.workflow_mode==='inspection'?'سلسله‌مراتب بازرسی':'سلسله‌مراتب اداری'):'نیازمند تعیین سلسله‌مراتب و مسئول'}</div>{zone.workflow_mode==='inspection'?<><div>سربازرس: {zone.senior_user_id?userName(zone.senior_user_id):'تعیین نشده'}</div><div>بازرسان: {(zone.inspector_ids||[]).length?zone.inspector_ids.map(userName).join('، '):'تعیین نشده'}</div></>:zone.workflow_mode==='administrative'?<div>مسئول اولیه: {zone.admin_reviewer_id?userName(zone.admin_reviewer_id):'بدون مرحله اولیه'} | سربازرس ارشد: {zone.to_chief?'بله':'خیر'} | رئیس اداره: {zone.to_head?'بله':'خیر'}</div>:<div>برای ثبت درخواست باید تنظیمات این منطقه کامل شود.</div>}</div>;})()}{users.filter(u=>Number(u.is_active)===1&&(zid==null?!u.zone_id:+u.zone_id===+zid)&&(!memberQuery||[u.first_name,u.last_name,u.username,u.role_title].join(' ').toLocaleLowerCase().includes(memberQuery.toLocaleLowerCase()))).map(Card)}</div>;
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
  return(<div className="panel admin-workspace-page"><h3>مدیریت مناطق و سلسله‌مراتب تأیید
    <span className="row" style={{gap:8}}><input className="input" maxLength={150} style={{padding:"6px 10px",width:160}} placeholder="نام منطقهٔ جدید" value={nz} onChange={e=>setNz(e.target.value)}/>
      <select aria-label="منطقه والد برای منطقه جدید" className="input" style={{maxWidth:230}} value={newParent} onChange={event=>setNewParent(event.target.value)}><option value="">منطقه مستقل (بدون والد)</option>{ordered.map(zone=><option key={zone.id} value={zone.id}>{pathFor(zone)}</option>)}</select><button className="btn p" disabled={busy} onClick={addZone}>+ تعریف منطقه با مسئولان</button></span></h3>
    {error&&<p role="alert" style={{color:"var(--danger)"}}>{error}</p>}
    {auditError&&<p role="alert" style={{color:"var(--danger)"}}>بررسی کامل مناطق انجام نشد: {auditError}</p>}
    {workflowAudit.total_unconfigured>0&&<section className="kh-workflow-audit" role="status" style={{padding:14,marginBottom:14,border:'1px solid var(--danger)',borderRadius:14}}>
      <strong>هشدار: {fa(workflowAudit.total_unconfigured)} منطقه فاقد سلسله‌مراتب تأیید</strong>
      <p>در این مناطق {fa(workflowAudit.pending_requests)} درخواست معلق وجود دارد. درخواست‌ها با زنجیره منطقه صاحب درخواست بررسی می‌شوند، نه منطقه بازرس؛ تا تعیین مسئولان، تأیید آن‌ها متوقف است.</p>
      <div className="row" style={{gap:8,flexWrap:'wrap'}}>
      {workflowAudit.unconfigured.map(item=><button type="button" className="btn g" key={item.id} disabled={busy}
        onClick={()=>{const zone=zones.find(z=>+z.id===+item.id);if(zone)openLeaders(zone);}}>
        {item.name} (شناسه {fa(item.id)}، درخواست معلق: {fa(item.pending_requests)})
      </button>)}</div>
    </section>}
    <section className="kh-region-toolbar"><div><strong>نواحی سازمانی و مسئولان</strong><p>برای جابه‌جایی نیرو کارت او را بکشید یا از انتقال سریع استفاده کنید. مناطق ناقص مشخص شده‌اند.</p></div>
      <input className="input" aria-label="جستجوی نیروی منطقه" placeholder="جستجوی زنده نام، نام کاربری یا سمت..." value={memberQuery} onChange={e=>setMemberQuery(e.target.value)}/>
      <select className="input" aria-label="انتخاب نیرو برای انتقال" value={selectedMember} onChange={e=>setSelectedMember(e.target.value)}><option value="">انتخاب نیرو برای جابه‌جایی</option>{users.map(u=><option key={u.id} value={u.id}>{userName(u.id)} — {u.role_title}</option>)}</select>
      <select className="input" aria-label="منطقه مقصد" value={targetZone} onChange={e=>setTargetZone(e.target.value)}><option value="">انتخاب منطقه مقصد</option>{ordered.filter(z=>z.workflow_configured).map(z=><option key={z.id} value={z.id}>{pathFor(z)}</option>)}</select>
      <button className="btn p" disabled={busy||!selectedMember||!targetZone} onClick={()=>mutate(async()=>{await db.setOrg(Number(selectedMember),{zone_id:Number(targetZone)});await reload();setSelectedMember('');setTargetZone('');})}>انتقال نیرو</button>
    </section>
    <div className="org kh-region-board">{Col("بدون منطقه",null)}{zoneTree}</div>
    {leadership&&<Modal title={leadership.id?'سلسله‌مراتب تأیید — '+pathFor(leadership):'تعریف منطقه و سلسله‌مراتب'} onClose={()=>{if(!busy)setLeadership(null);}}>
      <div className="kh-workflow-editor" dir="rtl">
        {!leadership.id&&<><label>نام منطقه جدید</label><input className="input" maxLength={150} placeholder="نام منطقه" value={nz} onChange={e=>setNz(e.target.value)}/>
          <p className="muted">منطقه والد: {zones.find(z=>+z.id===+leadership.parent_id)?.name||'منطقه مستقل'}</p></>}
        <p className="muted">هر منطقه باید نوع گردش تأیید و مسئولان معتبر خودش را داشته باشد. ارجاع خودکار به سربازرس ارشد در نبود تنظیمات حذف شده است.</p>
        <div className="kh-workflow-modes" role="group" aria-label="نوع سلسله‌مراتب">
          <button type="button" className={'kh-mode '+(workflowMode==='inspection'?'chosen':'')} onClick={()=>setWorkflowMode('inspection')}><strong>سلسله‌مراتب بازرسی</strong><span>بازرس ← سربازرس ← سربازرس ارشد ← رئیس اداره</span></button>
          <button type="button" className={'kh-mode '+(workflowMode==='administrative'?'chosen':'')} onClick={()=>setWorkflowMode('administrative')}><strong>سلسله‌مراتب اداری</strong><span>مسئول اختیاری و مراحل قابل انتخاب</span></button>
        </div>
        {workflowMode==='inspection'&&<div className="kh-workflow-fields"><label>سربازرس مسئول منطقه (الزامی)</label>
          <select className="input" value={senior} onChange={e=>setSenior(e.target.value)}><option value="">انتخاب سربازرس فعال</option>{seniorUsers.map(u=><option key={u.id} value={u.id}>{userName(u.id)} — {u.role_title}</option>)}</select>
          <label>بازرس یا بازرسان مسئول (حداقل یک نفر)</label>
          <input className="input" aria-label="جستجوی بازرس" placeholder="جستجوی نام بازرس..." value={workflowQuery} onChange={e=>setWorkflowQuery(e.target.value)}/>
          <div className="kh-workflow-people">{inspectorUsers.filter(u=>!workflowQuery||[u.first_name,u.last_name,u.username].join(' ').toLocaleLowerCase().includes(workflowQuery.toLocaleLowerCase())).map(u=><label key={u.id}><input type="checkbox" checked={inspectors.includes(+u.id)} onChange={e=>setInspectors(current=>e.target.checked?[...current,+u.id]:current.filter(id=>id!==+u.id))}/>{userName(u.id)} <small>{u.role_title}</small></label>)}</div>
          <p className="muted">پس از تأیید بازرس اصلی، درخواست به سربازرس منطقه، سربازرس ارشد و رئیس اداره می‌رود. سایر بازرسان هم‌زمان مجبور به تأیید نیستند.</p>
        </div>}
        {workflowMode==='administrative'&&<div className="kh-workflow-fields"><label>مسئول اولیه درخواست (اختیاری)</label>
          <input className="input" aria-label="جستجوی مسئول اداری" placeholder="جستجوی نام یا نام کاربری..." value={workflowQuery} onChange={e=>setWorkflowQuery(e.target.value)}/>
          <select className="input" value={adminReviewer} onChange={e=>setAdminReviewer(e.target.value)}><option value="">بدون مسئول اولیه</option>{users.filter(u=>!workflowQuery||[u.first_name,u.last_name,u.username,u.role_title].join(' ').toLocaleLowerCase().includes(workflowQuery.toLocaleLowerCase())||String(u.id)===adminReviewer).map(u=><option value={u.id} key={u.id}>{userName(u.id)} — {u.role_title}</option>)}</select>
          <label className="kh-check"><input type="checkbox" checked={toChief} onChange={e=>setToChief(e.target.checked)}/> ارجاع به سربازرس ارشد</label>
          <label className="kh-check"><input type="checkbox" checked={toHead} onChange={e=>setToHead(e.target.checked)}/> ارجاع به رئیس اداره بازرسی</label>
          <p className="muted">اگر مسئول اولیه مشخص شود، درخواست ابتدا به او می‌رسد؛ سپس فقط مراحل انتخاب‌شده اجرا می‌شوند. حداقل یک مرحله الزامی است.</p>
        </div>}
        <div className="kh-workflow-footer"><span className={workflowValid?'kh-valid':'kh-invalid'}>{workflowValid?'پیکربندی اولیه تکمیل است':'تعیین نوع و مسئولان الزامی است'}</span><button className="btn p" disabled={busy||!workflowValid||(!leadership.id&&!nz.trim())} onClick={saveLeaders}>ذخیره و فعال‌سازی سلسله‌مراتب</button></div>
        {error&&<p role="alert" style={{color:'var(--danger)'}}>{error}</p>}
      </div>
    </Modal>}
    {editing&&<Modal title="ویرایش منطقه" onClose={()=>{if(!busy)setEditing(null);}}><label>نام منطقه</label><input className="input" maxLength={150} value={editName} onChange={event=>setEditName(event.target.value)}/><label>منطقه والد</label><select aria-label="منطقه والد" className="input" value={editParent} onChange={event=>setEditParent(event.target.value)}><option value="">منطقه مستقل (بدون والد)</option>{ordered.filter(zone=>!isDescendant(zone,editing.id)).map(zone=><option key={zone.id} value={zone.id}>{pathFor(zone)}</option>)}</select>{error&&<p role="alert" style={{color:"var(--danger)"}}>{error}</p>}<button className="btn p" disabled={busy||!editName.trim()} onClick={saveZone}>ذخیرهٔ منطقه</button></Modal>}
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
  const reload=()=>db.orgChart().then(next=>{setError("");setData({users:(next.users||[]).filter(u=>Number(u.is_active)===1),edges:next.edges||[],default_edges:next.default_edges||[],zones:next.zones||[]});}).catch(failure=>setError(failure.message||'بارگذاری چارت انجام نشد.'));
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
  // گراف سازمانی ممکن است چندوالدی، دارای چرخهٔ داده‌ای یا بخش‌های جداافتاده باشد.
  // برای جلوگیری از خالی‌شدن چارت، همهٔ مؤلفه‌ها یک ریشهٔ نمایشی امن دریافت می‌کنند.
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
  const setMgr=async(uid,mid)=>{try{await db.setOrg(uid,{manager_id:mid||null});reload();}catch(failure){setError(failure.message||'ذخیره ارتباط انجام نشد.');}};
  const onUserDrop=async(target)=>{if(mode!=="saved")return;const d=dragUser;setDragUser(null);setOver(null);if(!d||d.id===target.id)return; if(parents(target.id).includes(+d.id)){alert('این ارتباط باعث ایجاد چرخه می‌شود.');return;} await setMgr(d.id,target.id)};
  const centerAt=(z=zoom)=>{const el=viewport.current;if(!el)return;setPan({x:(el.clientWidth-canvasW*z)/2,y:Math.max(18,(el.clientHeight-canvasH*z)/2)});};
  const fit=()=>{const el=viewport.current;if(!el)return;const z=Math.min((el.clientWidth-36)/canvasW,(el.clientHeight-36)/canvasH,1.25);const nz=Math.max(.06,z);setZoom(nz);setPan({x:(el.clientWidth-canvasW*nz)/2,y:Math.max(18,(el.clientHeight-canvasH*nz)/2)});};
  const reset=()=>{setZoom(1);requestAnimationFrame(()=>centerAt(1))};
  const toggle=id=>setExpanded(s=>{const n=new Set(s);n.has(id)?n.delete(id):n.add(id);return n});
  useEffect(()=>{const el=viewport.current;if(!el)return;const prev=lastCanvas.current;if(prev.w&&prev.h&&(prev.w!==canvasW||prev.h!==canvasH)){setPan(p=>({x:p.x-(canvasW-prev.w)*zoom/2,y:p.y-(canvasH-prev.h)*zoom/2}));}lastCanvas.current={w:canvasW,h:canvasH};},[canvasW,canvasH]);
  const printChart=()=>{const node=document.querySelector('.org-canvas');if(!node)return;const w=window.open('','_org_print','width=1200,height=900');if(!w){alert('اجازهٔ باز شدن پنجره چاپ را فعال کنید.');return;}const styles=[...document.querySelectorAll('link[rel="stylesheet"],style')].map(x=>x.outerHTML).join('');const html=node.outerHTML;w.document.write(`<html dir="rtl"><head><meta charset="utf-8"><title>چاپ چارت سازمانی</title>${styles}<style>@page{size:A4 landscape;margin:5mm}html,body{width:287mm;height:200mm;margin:0;padding:0;overflow:hidden;background:#fff!important}.print-page{width:277mm;height:190mm;display:flex;flex-direction:column;align-items:center;justify-content:flex-start}.title{text-align:center;font-size:15px;font-weight:bold;height:10mm;line-height:10mm}.chart-fit{width:277mm;height:180mm;position:relative;overflow:hidden;display:flex;align-items:flex-start;justify-content:center}.org-canvas{position:relative!important;margin:0!important;transform-origin:top center!important}.org-canvas button{display:none!important}</style></head><body><div class="print-page"><div class="title">چارت سازمانی نیروها</div><div class="chart-fit">${html}</div></div><script>window.onload=()=>setTimeout(()=>{const n=document.querySelector('.org-canvas'),box=document.querySelector('.chart-fit');if(n&&box){n.style.transform='none';const sw=Math.max(n.scrollWidth,n.offsetWidth,1),sh=Math.max(n.scrollHeight,n.offsetHeight,1);const sc=Math.min(box.clientWidth/sw,box.clientHeight/sh,1);n.style.transform='scale('+sc+')';n.style.transformOrigin='top center';n.style.flex='0 0 '+sw+'px';}setTimeout(()=>window.print(),250)},350)<\/script></body></html>`);w.document.close();};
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
      <div className="row" style={{justifyContent:"space-between",gap:10,flexWrap:"wrap"}}><div><h3 style={{margin:0}}>چارت سازمانی نیروها</h3><p className="muted" style={{margin:"5px 0 0",fontSize:12}}>چارت پیش‌فرض از منطقه و سمت نیروها ساخته می‌شود. گشت‌های موتوری مستقیماً زیر نظر سربازرس ارشد هستند. برای ویرایش ارتباط‌های دستی، نمای «روابط ثبت‌شده» را انتخاب کنید. با + هر شاخه را باز کنید.</p></div>
      <div className="row" style={{gap:6,flexWrap:"wrap"}}><button className="btn g" disabled={!!filtered} onClick={collapseAll}>بستن همه</button><button className="btn g" disabled={!!filtered} onClick={expandAll}>بازکردن همه</button><button className="btn g" onClick={fit}>جا دادن در صفحه</button><button className="btn g" onClick={()=>centerAt()}>مرکز کردن</button><button className="btn p" onClick={printChart}>🖨 چاپ چارت</button></div></div>
      <div className="row" style={{gap:8,marginTop:12,flexWrap:"wrap"}}>
        <select className="input" style={{maxWidth:220}} aria-label="نوع چارت" value={mode} onChange={event=>{setMode(event.target.value);setExpanded(new Set());}}><option value="regional">پیش‌فرض منطقه‌بندی</option><option value="saved">روابط ثبت‌شده</option></select>
        <select className="input" style={{maxWidth:220}} aria-label="منطقه چارت" value={zoneFilter} onChange={event=>setZoneFilter(event.target.value)}><option value="">همهٔ مناطق</option><option value="none">بدون منطقه</option>{data.zones.map(zone=><option key={zone.id} value={zone.id}>{zone.name}</option>)}</select>
        <input className="input" style={{maxWidth:280}} placeholder="جستجوی نام یا سمت…" value={query} onChange={e=>setQuery(e.target.value)}/>
        <button className="btn g" onClick={reload}>تازه‌سازی</button>
        <button className="btn g" title="بزرگ‌نمایی" onClick={()=>setZoom(z=>Math.min(2.2,z+.15))}>＋</button><button className="btn g" title="کوچک‌نمایی" onClick={()=>setZoom(z=>Math.max(.06,z-.15))}>−</button><button className="btn g" onClick={reset}>۱۰۰٪</button>
        <span className="muted" style={{fontSize:12}}>بزرگ‌نمایی: {fa(Math.round(zoom*100))}٪ · {fa(shown.length)} نفر</span>
        {filtered&&<span className="muted" style={{fontSize:11}}>در حالت فیلتر، نتایج و بالادست‌ها به‌صورت کامل نمایش داده می‌شوند.</span>}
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
          <div className="row" style={{gap:8,alignItems:"flex-start"}}><div style={{width:38,height:38,borderRadius:12,background:"var(--brand-soft)",display:"grid",placeItems:"center",fontWeight:800,color:"var(--brand)"}}>{(u.first_name||'?').charAt(0)}</div><div style={{minWidth:0,flex:1}}><b style={{display:"block",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{u.first_name} {u.last_name}</b><small className="muted" style={{display:"block",marginTop:3,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{u.role_title||'بدون سمت'}</small></div>
          {kids.length>0&&!filtered&&<button className="btn g" onClick={e=>{e.stopPropagation();toggle(id)}} style={{padding:0,width:28,height:28,borderRadius:9,fontSize:18,lineHeight:1}} title={isOpen?'بستن زیرمجموعه‌ها':'نمایش زیرمجموعه‌ها'}>{isOpen?'−':'+'}</button>}</div>
          <small className="muted" style={{fontSize:11}}>{u.zone_name||'بدون منطقه'}</small>
          <div className="row" style={{justifyContent:"space-between",gap:5}}><span className="muted" style={{fontSize:10.5}}>{kids.length?fa(kids.length)+' زیرمجموعه':'بدون زیرمجموعه'}{parentCount>1?' · '+fa(parentCount)+' مسئول':''}</span>{mode==="saved"&&<button className="btn g" style={{padding:"3px 7px",fontSize:10.5}} onClick={e=>{e.stopPropagation();setMultiUser(u)}}>تنظیم ارتباط‌ها</button>}</div>
        </div>})}
      </div>
      {!shown.length&&<div style={{position:"absolute",inset:0,display:"grid",placeItems:"center"}}><div className="muted">نتیجه‌ای برای نمایش وجود ندارد.</div></div>}
    </div>
    {multiUser&&<ManagersEditor user={multiUser} users={users} onClose={()=>{setMultiUser(null);reload();}}/>}
  </div>);
}

// ویرایش چند مقام بالاسری برای یک نیرو
function ManagersEditor({user,users,onClose}){
  const [sel,setSel]=useState([]); const [q,setQ]=useState("");
  useEffect(()=>{ db.userManagers(user.id).then(ids=>setSel(ids||[])).catch(()=>{}); },[]);
  const toggle=(id)=>setSel(s=>s.includes(id)?s.filter(x=>x!==id):[...s,id]);
  const save=async()=>{ await db.setUserManagers(user.id, sel); alert("مقام‌های بالاسری ذخیره شد."); onClose(); };
  const cand=users.filter(m=>m.id!==user.id && (!q.trim() || (m.first_name+" "+m.last_name).includes(q.trim()) || (m.role_title||"").includes(q.trim())));
  return(<Modal title={`مقام‌های بالاسری — ${user.first_name} ${user.last_name}`} onClose={onClose}>
    <p style={{fontSize:12,color:"var(--muted)",marginBottom:8}}>یک نیرو می‌تواند چند مقام بالاسری داشته باشد (مثلاً یک ناظر خط زیر نظر دو یا سه بازرس). گزارش‌های این فرد برای همهٔ مقام‌های انتخاب‌شده ارسال/ارجاع می‌شود.</p>
    <input className="input" placeholder="جستجوی نام یا سمت…" value={q} onChange={e=>setQ(e.target.value)} style={{marginBottom:8}}/>
    <div style={{maxHeight:300,overflow:"auto",border:"1px solid var(--line)",borderRadius:10}}>
      {cand.map(m=><label key={m.id} className="row" style={{gap:8,padding:"8px 12px",borderBottom:"1px solid var(--line)",cursor:"pointer"}}>
        <input type="checkbox" checked={sel.includes(m.id)} onChange={()=>toggle(m.id)}/>
        <span style={{flex:1}}>{m.first_name} {m.last_name}</span><span className="muted" style={{fontSize:11}}>{m.role_title}</span>
      </label>)}
    </div>
    <button className="btn p" style={{marginTop:12,width:"100%"}} onClick={save}>ذخیرهٔ مقام‌های بالاسری ({fa(sel.length)})</button>
  </Modal>);
}

// تاریخچهٔ پیامک‌های یک راننده (در جزئیات راننده)
function DriverCultural({nid}){
  const [list,setList]=useState(null);
  useEffect(()=>{ if(nid) GET("/admin/driver-cultural?national_id="+nid).then(setList).catch(()=>setList([])); },[nid]);
  if(list===null)return <p className="muted">در حال بارگذاری…</p>;
  if(!list.length)return <p className="muted">فعالیت فرهنگی ثبت نشده است.</p>;
  return <div>{list.map((c,i)=><div key={i} className="card-p" style={{display:"flex",justifyContent:"space-between",gap:8}}>
    <span><b>{c.type_title}</b>{c.place_title?(" — "+c.place_title):(c.location?(" — "+c.location):"")}{c.hours?(" · "+fa(c.hours)+" ساعت"):""}{c.note?(" — "+c.note):""}</span>
    <span style={{fontSize:11.5,color:"var(--muted)",whiteSpace:"nowrap"}}>{fa(c.activity_jdate)}{c.recorded_by_name?(" · "+c.recorded_by_name):""}</span>
  </div>)}</div>;
}

function DriverWelfare({nid}){
  const [list,setList]=useState(null);
  useEffect(()=>{ if(nid) GET("/admin/driver-welfare?national_id="+nid).then(setList).catch(()=>setList([])); },[nid]);
  if(list===null)return <p className="muted">در حال بارگذاری…</p>;
  if(!list.length)return <p className="muted">رفاهیتی ثبت نشده است.</p>;
  return <div>{list.map((w,i)=><div key={i} className="card-p" style={{display:"flex",justifyContent:"space-between",gap:8}}>
    <span><b>{w.item_title}</b>{w.count>1?(" × "+fa(w.count)):""}{w.place_title?(" — "+w.place_title):""}{w.note?(" — "+w.note):""}</span>
    <span style={{fontSize:11.5,color:"var(--muted)",whiteSpace:"nowrap"}}>{fa(w.granted_jdate)}{w.granted_by_name?(" · "+w.granted_by_name):""}</span>
  </div>)}</div>;
}

function DriverSmsHistory({driverId}){
  const [rows,setRows]=useState(null);
  useEffect(()=>{ if(driverId) db.driverSms(driverId).then(setRows).catch(()=>setRows([])); },[driverId]);
  if(rows===null) return <p className="muted">در حال بارگذاری…</p>;
  if(!rows.length) return <p className="muted">پیامکی برای این راننده ثبت نشده است.</p>;
  const dlv=(c)=>c==1?["تحویل شد","b-ok"]:c==2?["تحویل نشد","b-no"]:c==null?["—","b-pending"]:["در صف","b-pending"];
  return <div>{rows.map(s=>{ const d=dlv(s.delivery_code); return(
    <div key={s.id} className="card-p" style={{marginBottom:6}}>
      <div className="row" style={{justifyContent:"space-between",flexWrap:"wrap",gap:6}}>
        <span style={{fontSize:11,color:"var(--muted)"}}>{fj(s.created_at)} {s.sender?("· "+s.sender):""}</span>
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
    {src?<img loading="lazy" decoding="async" src={src} alt={'تصویر پرسنلی '+name} style={{width:'100%',height:'100%',objectFit:'cover'}}/>:<span className="muted" style={{fontSize:10,textAlign:'center',padding:4}}>{failed?'تصویر در دسترس نیست':'در حال بارگذاری…'}</span>}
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
      const image=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(Error('خواندن تصویر ممکن نشد.'));reader.onload=()=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('تصویر معتبر نیست.'));img.src=reader.result;};reader.readAsDataURL(file);});
      const ratio=Math.min(1,480/image.width,640/image.height);
      const canvas=document.createElement('canvas');canvas.width=Math.round(image.width*ratio);canvas.height=Math.round(image.height*ratio);
      const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,canvas.width,canvas.height);
      let data='';for(const q of [.35,.26,.18]){data=canvas.toDataURL('image/jpeg',q);if((data.length-data.indexOf(',')-1)*.75<=120*1024)break;}
      if((data.length-data.indexOf(',')-1)*.75>120*1024)throw Error('حجم عکس هنوز بیش از ۱۲۰ کیلوبایت است.');
      await SEND('PUT','/admin/drivers/'+id+'/photo',{photo_data:data,confirmed:true});
      await showFull(id);load(page);
      alert('تصویر پرسنلی راننده با موفقیت ثبت شد.');
    }catch(error){alert(error.message||'ثبت تصویر انجام نشد.');}finally{setPhotoBusy(false);}
  };
  const clean=o=>{const x={...o};Object.keys(x).forEach(k=>!x[k]&&delete x[k]);return x;};
  const norm=d=>Array.isArray(d)?{rows:d,total:d.length,page:1,pages:1}:(d&&Array.isArray(d.rows)?d:{rows:[],total:0,page:1,pages:1});
  const load=(pg=1,filters=f)=>{ db.drivers({...clean(filters),page:pg,per}).then(d=>{const n=norm(d);setData(n);setPage(n.page);}).catch(()=>setData({rows:[],total:0,page:1,pages:1})); };
  useEffect(()=>{load(1)},[]);
  useEffect(()=>{let active=true;db.lines().then(lines=>{if(active){setDriverLines(Array.isArray(lines)?lines:[]);setDriverLinesError(false);}}).catch(()=>{if(active)setDriverLinesError(true);});return()=>{active=false;};},[]);
  const exportXlsx=async()=>{ const d=await db.drivers({...clean(f),per:10000,page:1}); const rows=norm(d).rows;
    const ws=XLSX.utils.json_to_sheet(rows.map(r=>({'کد ملی':r.national_id,'نام':r.first_name,'نام خانوادگی':r.last_name,'موبایل':r.mobile,'جنسیت':r.gender,'نوع راننده':r.driver_type,'پروانه تاکسیرانی':r.taxi_lic_status,'پروانه بهره‌برداری':r.op_lic_status})));
    const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,'رانندگان'); XLSX.writeFile(wb,'drivers.xlsx'); };
  const showFull=async id=>{ setFull({loading:true}); try{ setFull(await db.driverFull(id)); }catch(e){ setFull(null); alert(e.message);} };
  const del=async x=>{ if(confirm('حذف راننده «'+x.first_name+' '+x.last_name+'»؟')){ await db.deleteDriver(x.id); load(page); } };
  const saveEdit=async()=>{ await db.updateDriver(edit.id,edit); setEdit(null); load(page); };
  return(<div className="panel admin-workspace-page admin-list-page"><h3>رانندگان و خودروها <button className="btn p" onClick={exportXlsx}>⬇ خروجی اکسل</button></h3>
    <div className="row page-toolbar" style={{gap:8,flexWrap:"wrap",marginBottom:12}}>
      <input className="input" style={{maxWidth:170}} placeholder="کد ملی یا نام" value={f.q} onChange={e=>setF({...f,q:e.target.value})}/>
      <label style={{display:'grid',gap:4,minWidth:190,flex:'1 1 210px'}}><span className="label">فیلتر بر اساس خط</span><select className="input" aria-label="فیلتر رانندگان بر اساس خط" value={f.line} onChange={e=>setF({...f,line:e.target.value})}><option value="">تمام خطوط</option>{driverLines.map(line=><option key={line.id} value={line.code}>{line.code} — {line.origin||'مبدأ نامشخص'}{line.destination?' ← '+line.destination:''}</option>)}{f.line&&!driverLines.some(line=>String(line.code)===String(f.line))&&<option value={f.line}>{f.line}</option>}</select></label>
      {driverLinesError&&<span role="alert" className="muted" style={{fontSize:12}}>فهرست خطوط بارگذاری نشد؛ صفحه را تازه‌سازی کنید.</span>}
      <input className="input" style={{maxWidth:140}} placeholder="مدل خودرو" value={f.model} onChange={e=>setF({...f,model:e.target.value})}/>
      <select className="input" style={{maxWidth:110}} value={f.gender} onChange={e=>setF({...f,gender:e.target.value})}><option value="">جنسیت</option><option>مرد</option><option>زن</option></select>
      <input className="input" style={{maxWidth:130}} placeholder="نوع راننده" value={f.driver_type} onChange={e=>setF({...f,driver_type:e.target.value})}/>
      <label style={{display:'inline-flex',alignItems:'center',gap:8,minHeight:44,padding:'7px 12px',border:'1px solid var(--line)',borderRadius:12,background:f.with_photo?'#e7f4ee':'#fff',color:'var(--ink)',cursor:'pointer',fontSize:13,fontWeight:600}}>
        <input type="checkbox" checked={f.with_photo==='1'} onChange={e=>{const next={...f,with_photo:e.target.checked?'1':''};setF(next);load(1,next);}} style={{width:18,height:18,accentColor:'var(--brand)',cursor:'pointer'}}/>
        فقط دارای عکس پرسنلی
      </label>
      <button className="btn p" onClick={()=>load(1)}>اعمال فیلتر</button></div>
    <p className="muted" style={{marginBottom:8}}>مجموع: {fa(data.total)} راننده</p>
    <ResponsiveTable><thead><tr><th>تصویر</th><th>ثبت‌کننده و زمان تصویر</th><th>کد ملی</th><th>نام</th><th>موبایل</th><th>جنسیت</th><th>پروانه بهره‌برداری</th><th>اقدامات</th></tr></thead>
    <tbody>{data.rows.map(x=><tr key={x.id}>
      <td>{x.photo?<DriverPortraitThumbnail url={x.photo} name={x.first_name+' '+x.last_name}/>:<span className="badge b-pending">بدون عکس</span>}</td>
      <td>{x.photo?<div style={{display:'grid',gap:4,minWidth:130}}><strong style={{fontSize:12}}>{x.photo_uploaded_by|| (x.photo_uploaded_by_id?'کاربر #'+fa(x.photo_uploaded_by_id):'نامشخص')}</strong><time style={{fontSize:11,color:'var(--muted)',whiteSpace:'nowrap'}}>{x.photo_uploaded_at?fj(x.photo_uploaded_at):'زمان ثبت نامشخص'}</time></div>:<span className="muted">—</span>}</td>
      <td style={{direction:"ltr",textAlign:"right"}}>{x.national_id}</td><td>{x.first_name} {x.last_name}</td>
      <td style={{direction:"ltr",textAlign:"right"}}>{x.mobile}</td><td>{x.gender}</td>
      <td><span className={"badge "+(x.op_lic_status==="فعال"?"b-ok":"b-no")}>{x.op_lic_status||"—"}</span></td>
      <td><div className="row" style={{gap:6,flexWrap:"wrap"}}>
        <button className="btn g" onClick={()=>showFull(x.id)}>اطلاعات کامل</button>
        <button className="btn g" onClick={()=>setEdit({...x})}>ویرایش</button>
        <button className="btn g" style={{color:'var(--danger)'}} onClick={()=>del(x)}>حذف</button></div></td></tr>)}</tbody></ResponsiveTable>
    <div className="row page-toolbar" style={{gap:8,justifyContent:"center",alignItems:"center",marginTop:12}}>
      <button className="btn g" disabled={page<=1} onClick={()=>load(page-1)}>قبلی</button>
      <span style={{alignSelf:"center"}}>صفحهٔ {fa(data.page)} از {fa(data.pages||1)}</span>
      <button className="btn g" disabled={page>=data.pages} onClick={()=>load(page+1)}>بعدی</button>
      <span style={{color:"var(--muted)",fontSize:12}}>تعداد در صفحه:</span>
      <select className="input" style={{maxWidth:80}} value={per} onChange={e=>{setPer(+e.target.value);setTimeout(()=>load(1),0);}}>
        <option value={10}>۱۰</option><option value={25}>۲۵</option><option value={50}>۵۰</option><option value={100}>۱۰۰</option></select></div>
    {full&&<Modal title="اطلاعات کامل راننده" onClose={()=>setFull(null)}>
      {full.loading?<p className="muted">در حال بارگذاری…</p>:<div>
        <p><b>{full.first_name} {full.last_name}</b> — کد ملی {full.national_id}</p>
        <div className="card-p" style={{display:'flex',flexDirection:'column',alignItems:'center',gap:10,marginBottom:12}}><b>تصویر پرسنلی تاکسیران</b>{photoPreview?<img src={photoPreview} alt="عکس پرسنلی تاکسیران" style={{width:120,height:156,objectFit:'cover',borderRadius:12}}/>:<span className="muted">{full.photo?'در حال دریافت تصویر…':'تصویری ثبت نشده است'}</span>}{full.photo&&<div style={{width:'100%',display:'grid',gap:5,padding:10,background:'#f3f8f6',borderRadius:11,fontSize:12,textAlign:'right'}}><span>ثبت اولیه: <b>{full.photo_captured_by||'نامشخص'}</b> · {full.photo_confirmed_at?fj(full.photo_confirmed_at):'زمان نامشخص'}</span>{full.photo_updated_at&&<span>آخرین تغییر: <b>{full.photo_uploaded_by||'نامشخص'}</b> · {fj(full.photo_updated_at)}</span>}</div>}<label className="btn g" style={{cursor:photoBusy?'wait':'pointer'}}> {full.photo?'ویرایش تصویر توسط مدیر':'درج تصویر توسط مدیر'} <input type="file" accept="image/jpeg,image/png,image/webp" disabled={photoBusy} style={{display:'none'}} onChange={e=>uploadPortrait(full.id,e.target.files?.[0])}/></label><small className="muted">تصویر به‌صورت کم‌حجم ذخیره می‌شود؛ تعویض عکس فقط برای مدیر مجاز است.</small></div>
        <p className="muted">موبایل: {full.mobile||"—"} · جنسیت: {full.gender||"—"} · نوع: {full.driver_type||"—"}</p>
        <h4 style={{marginTop:12}}>خودروها</h4>{(full.vehicles||[]).map((v,i)=><div key={i} className="card-p">{v.plate} — {v.model_name||""} {v.model_year||""} {v.line_code?("/ خط "+v.line_code):""}</div>)}
        <h4 style={{marginTop:12}}>تذکرات</h4>{(full.notices||[]).length?full.notices.map((n,i)=><div key={i} className="card-p">{fj(n.created_at)} — {n.reason||""} ({n.priority})</div>):<p className="muted">—</p>}
        <h4 style={{marginTop:12}}>بدهی‌ها</h4>{(full.bills||[]).length?full.bills.map((bb,i)=><div key={i} className="card-p">{fa(Number(bb.amount||0).toLocaleString('en-US'))} ریال — {bb.status}</div>):<p className="muted">—</p>}
        <h4 style={{marginTop:12}}>چک‌لیست‌ها</h4>{(full.checklists||[]).length?full.checklists.map((c,i)=><div key={i} className="card-p">{fj(c.created_at)}{c.photo?<a href="#" onClick={(e)=>{e.preventDefault();openMediaUrl(c.photo);}} style={{marginInlineStart:8}}>مشاهدهٔ عکس</a>:""}</div>):<p className="muted">—</p>}
        <h4 style={{marginTop:12}}>تاریخچهٔ پیامک‌ها</h4><DriverSmsHistory driverId={full.id}/>
        <h4 style={{marginTop:12}}>🎁 رفاهیات دریافت‌شده</h4><DriverWelfare nid={full.national_id}/>
        <h4 style={{marginTop:12}}>🎭 فعالیت‌های فرهنگی</h4><DriverCultural nid={full.national_id}/>
      </div>}</Modal>}
    {edit&&<Modal title="ویرایش راننده" onClose={()=>setEdit(null)}>
      <div className="row"><div><label>نام</label><input className="input" value={edit.first_name||""} onChange={e=>setEdit({...edit,first_name:e.target.value})}/></div>
        <div><label>نام خانوادگی</label><input className="input" value={edit.last_name||""} onChange={e=>setEdit({...edit,last_name:e.target.value})}/></div></div>
      <label>موبایل</label><input className="input" value={edit.mobile||""} onChange={e=>setEdit({...edit,mobile:e.target.value})}/>
      <label>جنسیت</label><select className="input" value={edit.gender||""} onChange={e=>setEdit({...edit,gender:e.target.value})}><option value="">—</option><option>مرد</option><option>زن</option></select>
      <button className="btn p" style={{marginTop:12}} onClick={saveEdit}>ذخیره</button></Modal>}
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
  return(<div className="panel admin-workspace-page"><h3>آبونمان و فیش‌ها</h3>
    <div className="row" style={{gap:8,marginBottom:10,flexWrap:"wrap"}}>
      <input className="input" style={{maxWidth:260}} placeholder="جستجو: نام، کد ملی، پلاک یا شناسه قبض" value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>e.key==='Enter'&&load(q,1)}/>
      <button className="btn p" onClick={()=>load(q,1)}>جستجو</button>
      <button className="btn g" onClick={()=>{ setQ(""); load("",1); }}>همه</button>
      <button className="btn g" style={{background:"#fff0e6",color:"#c2410c"}} onClick={async()=>{ if(!confirm("ردیف‌های خالی و خراب فیش‌ها حذف شوند؟"))return; try{ const r=await SEND("POST","/admin/bills-cleanup",{}); alert("\u2713 "+fa(r.deleted)+" \u0631\u062f\u06cc\u0641 \u062e\u0627\u0644\u06cc \u062d\u0630\u0641 \u0634\u062f."); load(q,1); }catch(e){ alert(e.message||"\u062e\u0637\u0627"); } }}>🧹 پاکسازی ردیف‌های خالی</button>
    </div>
    {loading?<p className="muted">در حال بارگذاری…</p>:b.length===0?<p className="muted">نتیجه‌ای یافت نشد.</p>:<>
    <p className="muted" style={{marginBottom:8}}>مجموع <b>{fa(data.total)}</b> فیش · صفحهٔ {fa(data.page)} از {fa(data.pages)}</p>
    <ResponsiveTable><thead><tr><th>شخص / راننده</th><th>کد ملی</th><th>پلاک</th><th>خط</th><th>مبلغ (ریال)</th><th>وضعیت</th><th>تاریخ</th><th>دلیل</th></tr></thead>
    <tbody>{b.map(x=><tr key={x.id}>
      <td><div>{x.person_title}</div>{x.driver_name&&x.driver_name.trim()&&<div className="muted" style={{fontSize:11}}>{x.driver_name}</div>}</td>
      <td style={{direction:"ltr",textAlign:"right"}}>{x.national_id}</td>
      <td>{x.plate}</td>
      <td style={{fontSize:11}}>{x.line_text||"\u2014"}</td>
      <td>{fa(x.amount)}</td>
      <td><span className={"badge "+(x.status==="پرداخت شده"?"b-ok":"b-no")}>{x.status}</span></td>
      <td style={{fontSize:11}}>{x.pay_date||"\u2014"}</td>
      <td style={{fontSize:11}}>{x.reason||"\u2014"}</td>
    </tr>)}</tbody></ResponsiveTable>
    <div className="row" style={{gap:8,justifyContent:"center",alignItems:"center",marginTop:12,flexWrap:"wrap"}}>
      <button className="btn g" disabled={data.page<=1} onClick={()=>load(q,data.page-1)}>قبلی</button>
      <span>صفحهٔ {fa(data.page)} از {fa(data.pages)} · مجموع {fa(data.total)}</span>
      <button className="btn g" disabled={data.page>=data.pages} onClick={()=>load(q,data.page+1)}>بعدی</button>
    </div></>}
  </div>);
}

function Config(){
  const [tab,setTab]=useState("define");
  const TABS=[["define","تعریف موضوعات و چک‌لیست"],["reportsubjects","موضوعات گزارش‌ها"],["notices","تذکرات داده‌شده"],["checklists","چک‌لیست‌های داده‌شده"]];
  return(<div className="admin-workspace-page">
    <div className="tabbar" role="tablist" aria-label="بخش‌های تذکر و چک‌لیست" style={{display:"flex",gap:8,marginBottom:14,borderBottom:"2px solid var(--line)",flexWrap:"wrap"}}>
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
  const load=()=>{setLoading(true);return db.reportSubjects().then(r=>{setRows(r);setError("");}).catch(e=>setError(e.message||"دریافت موضوعات گزارش ناموفق بود.")).finally(()=>setLoading(false));};
  useEffect(load,[]);
  const add=async()=>{const t=title.trim();if(!t){setError("عنوان موضوع جدید را وارد کنید.");return;}setBusy(true);setError("");try{await db.addReportSubject(t);setTitle("");await load();}catch(e){setError(e.message||"ثبت موضوع ناموفق بود.");}finally{setBusy(false)}};
  const del=async(id)=>{if(!confirm("این موضوع غیرفعال شود؟"))return;setBusy(true);setError("");try{await db.delReportSubject(id);await load();}catch(e){setError(e.message||"غیرفعال‌کردن موضوع ناموفق بود.");}finally{setBusy(false)}};
  return <div className="panel report-subjects-page"><h3>تعریف موضوعات گزارش‌ها</h3><p className="muted">این موضوعات در فرم ارسال گزارش نرم‌افزار نمایش داده می‌شوند. گزینه «سایر» همیشه برای درج موضوع دلخواه در دسترس است.</p>
    {error&&<p role="alert" className="workspace-inline-error">{error}</p>}
    <form className="row report-subjects-form" style={{gap:8}} onSubmit={e=>{e.preventDefault();add();}}><label className="report-subjects-field">عنوان موضوع جدید<input className="input" value={title} onChange={e=>setTitle(e.target.value)} placeholder="مثلاً تخلف راننده" maxLength={190}/></label><button type="submit" className="btn p" disabled={busy}>{busy?"در حال ثبت…":"افزودن موضوع"}</button></form>
    <div className="chiprow report-subjects-list" style={{marginTop:12}}>{rows.filter(x=>Number(x.is_active)!==0).map(r=><span className="chip" key={r.id}>{r.title}<button type="button" className="report-subject-remove" aria-label={`غیرفعال کردن موضوع ${r.title}`} disabled={busy} onClick={()=>del(r.id)}>×</button></span>)}</div>
    {!loading&&!rows.filter(x=>Number(x.is_active)!==0).length&&<p className="muted">موضوعی تعریف نشده است.</p>}{loading&&<p role="status" className="muted">در حال دریافت موضوعات…</p>}</div>;
}

function GivenFilters({f,setF,recorders,onApply,onClear}){
  const roles=[...new Set(recorders.map(r=>r.role_title).filter(Boolean))];
  const people=f.recorder_role?recorders.filter(r=>r.role_title===f.recorder_role):recorders;
  return(<div className="filters" style={{display:"flex",flexWrap:"wrap",gap:8,marginBottom:12,alignItems:"center"}}>
    <select className="input" style={{maxWidth:150,padding:"6px 10px"}} value={f.recorder_role||""} onChange={e=>setF({...f,recorder_role:e.target.value,recorder_id:""})}>
      <option value="">همهٔ سمت‌ها</option>{roles.map(r=><option key={r} value={r}>{r}</option>)}
    </select>
    <select className="input" style={{maxWidth:160,padding:"6px 10px"}} value={f.recorder_id||""} onChange={e=>setF({...f,recorder_id:e.target.value})}>
      <option value="">همهٔ افراد</option>{people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
    </select>
    <input className="input" style={{maxWidth:130,padding:"6px 10px"}} placeholder="کد ملی راننده" value={f.national_id||""} onChange={e=>setF({...f,national_id:e.target.value})}/>
    <input className="input" style={{maxWidth:110,padding:"6px 10px"}} placeholder="خط" value={f.line||""} onChange={e=>setF({...f,line:e.target.value})}/>
    <span className="label">از</span><JDate value={f.from||""} onChange={v=>setF({...f,from:v})}/>
    <span className="label">تا</span><JDate value={f.to||""} onChange={v=>setF({...f,to:v})}/>
    <button className="btn p" onClick={onApply}>فیلتر</button>
    <button className="btn g" onClick={onClear}>پاک کردن</button>
  </div>);
}

function GivenNotices(){
  const [rows,setRows]=useState([]); const [recorders,setRecorders]=useState([]); const [f,setF]=useState({}); const [loading,setLoading]=useState(false);
  const [error,setError]=useState(""); const requestSeq=useRef(0);
  const qs=filters=>{ const p=[]; ["recorder_role","recorder_id","national_id","line","from","to"].forEach(k=>{ if(filters[k]) p.push(k+"="+encodeURIComponent(filters[k])); }); return p.length?("?"+p.join("&")):""; };
  const load=(filters=f)=>{ const seq=++requestSeq.current;setLoading(true);setError("");GET("/admin/given-notices"+qs(filters)).then(data=>{if(seq===requestSeq.current)setRows(data);}).catch(e=>{if(seq===requestSeq.current)setError(e.message||"دریافت تذکرات ناموفق بود.");}).finally(()=>{if(seq===requestSeq.current)setLoading(false);}); };
  useEffect(()=>{ load(); GET("/admin/recorders").then(setRecorders).catch(()=>{}); },[]);
  const PR={low:"کم",medium:"متوسط",high:"زیاد"};
  const exportExcel=()=>{ const aoa=[["تاریخ","راننده","کد ملی","خط","موضوع","اولویت","متن","ثبت‌کننده","سمت ثبت‌کننده"],
    ...rows.map(r=>[fj(r.created_at),r.driver_name||"",r.national_id||"",r.line||"",r.reason||"",PR[r.priority]||r.priority,r.body||"",r.recorder_name||"",r.recorder_role||""])];
    const ws=XLSX.utils.aoa_to_sheet(aoa); const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,"تذکرات"); XLSX.writeFile(wb,"تذکرات_داده_شده.xlsx"); };
  return(<div className="panel"><h3>تذکرات داده‌شده</h3>
    <GivenFilters f={f} setF={setF} recorders={recorders} onApply={()=>load(f)} onClear={()=>{setF({});load({});}}/>
    {error&&<p role="alert" className="workspace-inline-error">{error} <button type="button" className="btn g" onClick={()=>load(f)}>تلاش مجدد</button></p>}
    <div className="row" style={{justifyContent:"space-between",marginBottom:8}}>
      <span className="muted" style={{fontSize:12}}>{loading?"در حال بارگذاری…":fa(rows.length)+" تذکر"}</span>
      <button className="btn g" onClick={exportExcel} disabled={!rows.length}>⤓ خروجی اکسل</button>
    </div>
    <div style={{overflowX:"auto"}}><table style={{fontSize:12,minWidth:820}}><thead><tr><th>تاریخ</th><th>راننده</th><th>کد ملی</th><th>خط</th><th>موضوع</th><th>اولویت</th><th>متن</th><th>ثبت‌کننده</th><th>سمت</th></tr></thead>
      <tbody>{rows.map(r=><tr key={r.id}><td>{fj(r.created_at)}</td><td>{r.driver_name||"—"}</td><td>{r.national_id||"—"}</td><td>{r.line||"—"}</td><td>{r.reason||"—"}</td><td>{PR[r.priority]||r.priority}</td><td style={{maxWidth:200,fontSize:11}}>{r.body||"—"}{r.has_attachment?" 📎":""}</td><td>{r.recorder_name||"—"}</td><td style={{fontSize:11}}>{r.recorder_role||"—"}</td></tr>)}
      {!rows.length&&!loading&&<tr><td colSpan="9" className="muted" style={{textAlign:"center"}}>تذکری یافت نشد</td></tr>}</tbody></table></div>
  </div>);
}

function GivenChecklists(){
  const [rows,setRows]=useState([]); const [recorders,setRecorders]=useState([]); const [f,setF]=useState({}); const [loading,setLoading]=useState(false);
  const [error,setError]=useState(""); const requestSeq=useRef(0);
  const qs=filters=>{ const p=[]; ["recorder_role","recorder_id","national_id","line","from","to"].forEach(k=>{ if(filters[k]) p.push(k+"="+encodeURIComponent(filters[k])); }); return p.length?("?"+p.join("&")):""; };
  const load=(filters=f)=>{const seq=++requestSeq.current;setLoading(true);setError("");GET("/admin/given-checklists"+qs(filters)).then(data=>{if(seq===requestSeq.current)setRows(data);}).catch(e=>{if(seq===requestSeq.current)setError(e.message||"دریافت چک‌لیست‌ها ناموفق بود.");}).finally(()=>{if(seq===requestSeq.current)setLoading(false);});};
  useEffect(()=>{ load(); GET("/admin/recorders").then(setRecorders).catch(()=>{}); },[]);
  const exportExcel=()=>{ const aoa=[["تاریخ","راننده","کد ملی","خط","چک‌لیست","پاسخ‌ها","ثبت‌کننده","سمت ثبت‌کننده"],
    ...rows.map(r=>[fj(r.created_at),r.driver_name||"",r.national_id||"",r.line||"",r.template_title||"",(r.answers_pretty||[]).map(a=>a.label+": "+a.value).join(" | "),r.recorder_name||"",r.recorder_role||""])];
    const ws=XLSX.utils.aoa_to_sheet(aoa); const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,"چک‌لیست‌ها"); XLSX.writeFile(wb,"چک_لیست_های_داده_شده.xlsx"); };
  return(<div className="panel"><h3>چک‌لیست‌های داده‌شده</h3>
    <GivenFilters f={f} setF={setF} recorders={recorders} onApply={()=>load(f)} onClear={()=>{setF({});load({});}}/>
    {error&&<p role="alert" className="workspace-inline-error">{error} <button type="button" className="btn g" onClick={()=>load(f)}>تلاش مجدد</button></p>}
    <div className="row" style={{justifyContent:"space-between",marginBottom:8}}>
      <span className="muted" style={{fontSize:12}}>{loading?"در حال بارگذاری…":fa(rows.length)+" چک‌لیست"}</span>
      <button className="btn g" onClick={exportExcel} disabled={!rows.length}>⤓ خروجی اکسل</button>
    </div>
    <div style={{overflowX:"auto"}}><table style={{fontSize:12,minWidth:820}}><thead><tr><th>تاریخ</th><th>راننده</th><th>کد ملی</th><th>خط</th><th>چک‌لیست</th><th>پاسخ‌ها</th><th>ثبت‌کننده</th><th>سمت</th></tr></thead>
      <tbody>{rows.map(r=><tr key={r.id}><td>{fj(r.created_at)}</td><td>{r.driver_name||"—"}</td><td>{r.national_id||"—"}</td><td>{r.line||"—"}</td><td>{r.template_title||"—"}</td>
        <td style={{maxWidth:260,fontSize:11}}>{(r.answers_pretty||[]).map((a,i)=><div key={i}><b>{a.label}:</b> {a.value}</div>)}</td>
        <td>{r.recorder_name||"—"}</td><td style={{fontSize:11}}>{r.recorder_role||"—"}</td></tr>)}
      {!rows.length&&!loading&&<tr><td colSpan="9" className="muted" style={{textAlign:"center"}}>چک‌لیستی یافت نشد</td></tr>}</tbody></table></div>
  </div>);
}

function ConfigDefine(){
  const [reasons,setReasons]=useState([]); const [items,setItems]=useState([]); const [nr,setNr]=useState(""); const [ni,setNi]=useState("");
  useEffect(()=>{db.noticeReasons().then(setReasons).catch(()=>{}); db.checklist().then(c=>setItems((c?.items||[]).map(i=>({...i,optStr:(i.options||[]).join("، "),answer_type:i.answer_type||"single"})))).catch(()=>{})},[]);
  const addR=async()=>{ if(!nr)return; const r=await db.addReason(nr); setReasons([...reasons,r]); setNr(""); };
  const delR=async id=>{ await db.delReason(id); setReasons(reasons.filter(r=>r.id!==id)); };
  const saveCl=async()=>{
    const payload=items.map(i=>({label:String(i.label||"").trim(), answer_type:i.answer_type||"single", options:(i.optStr||"").split(/[،,]/).map(s=>s.trim()).filter(Boolean)})).filter(i=>i.label);
    if(!payload.length){alert("حداقل یک آیتم چک‌لیست تعریف کنید.");return;}
    try{await db.saveChecklist("چک‌لیست بازدید خودرو", payload); alert("چک‌لیست ذخیره شد.");}
    catch(e){alert(e.message||"ذخیره چک‌لیست ناموفق بود.");}
  };
  return(<div className="grid2">
    <div className="panel"><h3>موضوعات تذکر</h3>
      <div className="row"><input className="input" value={nr} onChange={e=>setNr(e.target.value)} placeholder="موضوع جدید…"/>
        <button className="btn p" onClick={addR}>افزودن</button></div>
      <div className="chiprow">{reasons.map(r=><span className="chip" key={r.id}>{r.title}<b onClick={()=>delR(r.id)}>✕</b></span>)}</div></div>
    <div className="panel"><h3>آیتم‌های چک‌لیست خودرو</h3>
      <p className="muted" style={{marginBottom:8}}>برای هر آیتم می‌توانید پاسخ‌های دلخواه تعریف کنید (با کاما جدا کنید). اگر خالی بماند، پیش‌فرض «سالم/ایراد/ندارد» است.</p>
      <div className="row"><input className="input" value={ni} onChange={e=>setNi(e.target.value)} placeholder="عنوان آیتم جدید…"/>
        <button className="btn p" onClick={()=>{if(ni){setItems([...items,{id:Date.now(),label:ni,optStr:""}]);setNi("")}}}>افزودن</button></div>
      <div style={{marginTop:10}}>{items.map((it,i)=><div key={i} className="card-p" style={{display:"block"}}>
        <div className="between"><b>{it.label}</b><b style={{cursor:"pointer",color:"var(--danger)"}} onClick={()=>setItems(items.filter((_,j)=>j!==i))}>✕</b></div>
        <div className="row" style={{gap:8,marginTop:6,flexWrap:"wrap"}}>
          <select className="input" style={{maxWidth:170,fontSize:12}} value={it.answer_type||"single"} onChange={e=>setItems(items.map((x,j)=>j===i?{...x,answer_type:e.target.value}:x))}>
            <option value="single">تک‌گزینه‌ای</option><option value="multi">چندگزینه‌ای</option><option value="text">پاسخ متنی</option></select>
          {it.answer_type!=="text"&&<input className="input" style={{flex:1,minWidth:160,fontSize:12}} placeholder="گزینه‌ها با کاما: عالی، خوب، ضعیف" value={it.optStr} onChange={e=>setItems(items.map((x,j)=>j===i?{...x,optStr:e.target.value}:x))}/>}
        </div>
      </div>)}</div>
      <button className="btn p" style={{marginTop:12}} onClick={saveCl}>ذخیرهٔ چک‌لیست</button></div></div>);
}

function FormBuilder(){
  const DRIVER_ATTRS=[["","—"],["first_name","نام"],["last_name","نام خانوادگی"],["father_name","نام پدر"],["national_id","کد ملی"],["mobile","موبایل"],["gender","جنسیت"],["birth_date","تاریخ تولد"],["address","آدرس"],["smart_no","شماره هوشمند"],["operating_code","کد بهره‌برداری"],["op_lic_status","وضعیت پروانه بهره‌برداری"],["op_lic_issue","صدور بهره‌برداری"],["op_lic_expire","انقضای بهره‌برداری"],["taxi_lic_status","وضعیت پروانه تاکسیرانی"],["taxi_lic_issue","صدور تاکسیرانی"],["taxi_lic_expire","انقضای تاکسیرانی"],["driver_type","نوع راننده"],["plate","پلاک خودرو"],["model_name","مدل خودرو"],["model_year","سال خودرو"],["line_code","کد خط"],["insurance_expire","انقضای بیمه"],["tech_inspection_expire","انقضای معاینه فنی"]];
  const TYPES=[["text","متن"],["number","عدد"],["textarea","متن بلند"],["select","لیست کشویی"],["combobox","کمبوباکس"],["checkbox","بله/خیر"],["signature","امضا"],["national_id","کد ملی (فراخوان راننده)"],["date","تاریخ (تقویم شمسی)"],["file","پیوست فایل"],["sheba","شمارهٔ شبا"]];
  const [fields,setFields]=useState([{key:"nid",label:"کد ملی راننده",type:"national_id",options:[],required:true,prefill:"",showIfKey:"",showIfVal:""}]);
  const [title,setTitle]=useState("فرم بازدید میدانی");
  const [editId,setEditId]=useState(null);
  const [isPublic,setIsPublic]=useState(false);
  const [publicSlug,setPublicSlug]=useState(null);
  const [list,setList]=useState([]); const [subsFor,setSubsFor]=useState(null);
  const loadList=()=>db.formsAll().then(r=>setList(r||[])).catch(()=>{});
  useEffect(()=>{loadList();},[]);
  const add=()=>setFields([...fields,{key:"f"+Date.now(),label:"فیلد جدید",type:"text",options:[],required:false,prefill:"",showIfKey:"",showIfVal:"",allowedTypes:"",maxSizeKB:2048}]);
  const upd=(i,k,val)=>setFields(fields.map((f,j)=>j===i?{...f,[k]:val}:f));
  const resetForm=()=>{ setEditId(null); setTitle("فرم جدید"); setIsPublic(false); setPublicSlug(null); setFields([{key:"nid",label:"کد ملی راننده",type:"national_id",options:[],required:true,prefill:"",showIfKey:"",showIfVal:""}]); };
  const editForm=(f)=>{ setEditId(f.id); setTitle(f.title); setIsPublic(!!f.public_enabled); setPublicSlug(f.public_slug||null); setFields(Array.isArray(f.schema)&&f.schema.length?f.schema:[]); window.scrollTo(0,0); };
  const delForm=async(f)=>{ if(!confirm("حذف فرم «"+f.title+"» و همهٔ پاسخ‌های آن؟"))return; try{ await db.delForm(f.id); loadList(); if(editId===f.id)resetForm(); }catch(e){alert(e.message);} };
  const exportForm=async(f)=>{ try{ const res=await fetch(db.formExportUrl(f.id),{headers:tok()}); if(!res.ok)throw new Error("خطا"); const blob=await res.blob(); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="فرم_"+f.title+".csv"; a.click(); }catch(e){alert(e.message);} };
  const viewSubs=async(f)=>{ try{ const d=await db.formSubs(f.id); setSubsFor(d); }catch(e){alert(e.message);} };
  const publicUrl=(slug)=>slug?(location.origin+"/f/"+slug):"";
  const copyLink=(slug)=>{ navigator.clipboard?.writeText(publicUrl(slug)); alert("لینک فرم کپی شد:\n"+publicUrl(slug)); };
  const save=async()=>{ try{ if(editId){ const r=await db.updForm(editId,{title,schema:fields,public_enabled:isPublic}); if(r?.public_slug)setPublicSlug(r.public_slug); alert("فرم ویرایش شد."); } else { const r=await SEND('POST','/admin/forms',{title,schema:fields,public_enabled:isPublic}); if(r?.public_slug)setPublicSlug(r.public_slug); alert("فرم ذخیره شد."); } loadList(); }catch(e){ alert(e.message); } };
  return(<div className="panel admin-workspace-page"><h3>فرم‌ساز حرفه‌ای {editId?<span style={{fontSize:13,color:"var(--brand)"}}>(ویرایش فرم #{fa(editId)})</span>:""} <button className="btn p" onClick={add}>+ افزودن فیلد</button> {editId&&<button className="btn g" onClick={resetForm}>فرم جدید</button>}</h3>
    <label className="label">عنوان فرم</label><input className="input" value={title} onChange={e=>setTitle(e.target.value)} style={{marginBottom:14}}/>
    {fields.map((f,i)=><div key={i} className="card-p" style={{display:"block"}}>
      <div className="row" style={{gap:8,flexWrap:"wrap"}}>
        <input className="input" style={{maxWidth:200}} value={f.label} onChange={e=>upd(i,"label",e.target.value)} placeholder="عنوان فیلد"/>
        <select className="input" style={{maxWidth:190}} value={f.type} onChange={e=>upd(i,"type",e.target.value)}>{TYPES.map(([v,tt])=><option key={v} value={v}>{tt}</option>)}</select>
        <label className="row" style={{gap:4,fontSize:12}}><input type="checkbox" checked={f.required} onChange={e=>upd(i,"required",e.target.checked)}/>اجباری</label>
        <button className="btn g" onClick={()=>setFields(fields.filter((_,j)=>j!==i))}>حذف</button>
      </div>
      {(f.type==="select"||f.type==="combobox")&&<input className="input" style={{marginTop:6,fontSize:12}} placeholder="گزینه‌ها با کاما: تایید، رد" value={(f.options||[]).join("، ")} onChange={e=>upd(i,"options",e.target.value.split(/[،,]/).map(s=>s.trim()).filter(Boolean))}/>}
      {f.type==="file"&&<div className="row" style={{gap:8,marginTop:6,flexWrap:"wrap"}}>
        <span style={{fontSize:12,color:"var(--muted)"}}>نوع‌های مجاز (مثال: image/jpeg,image/png,application/pdf):</span>
        <input className="input" style={{maxWidth:280,fontSize:12}} placeholder="خالی = هر نوعی مجاز" value={f.allowedTypes||""} onChange={e=>upd(i,"allowedTypes",e.target.value)}/>
        <span style={{fontSize:12,color:"var(--muted)"}}>حداکثر حجم (کیلوبایت):</span>
        <input className="input" type="number" style={{maxWidth:100,fontSize:12}} value={f.maxSizeKB??2048} onChange={e=>upd(i,"maxSizeKB",Number(e.target.value)||2048)}/>
      </div>}
      {f.type!=="national_id"&&f.type!=="signature"&&<div className="row" style={{gap:8,marginTop:6,flexWrap:"wrap"}}>
        <span style={{fontSize:12,color:"var(--muted)"}}>فراخوان خودکار از اطلاعات راننده:</span>
        <select className="input" style={{maxWidth:200,fontSize:12}} value={f.prefill||""} onChange={e=>upd(i,"prefill",e.target.value)}>{DRIVER_ATTRS.map(([v,tt])=><option key={v} value={v}>{tt}</option>)}</select></div>}
      <div className="row" style={{gap:8,marginTop:6,flexWrap:"wrap"}}>
        <span style={{fontSize:12,color:"var(--muted)"}}>نمایش مشروط: اگر فیلد</span>
        <select className="input" style={{maxWidth:150,fontSize:12}} value={f.showIfKey||""} onChange={e=>upd(i,"showIfKey",e.target.value)}><option value="">(همیشه نمایش)</option>{fields.filter(x=>x.key!==f.key).map(x=><option key={x.key} value={x.key}>{x.label}</option>)}</select>
        <span style={{fontSize:12}}>=</span>
        <input className="input" style={{maxWidth:110,fontSize:12}} value={f.showIfVal||""} onChange={e=>upd(i,"showIfVal",e.target.value)} placeholder="مقدار"/>
      </div>
    </div>)}
    <button className="btn p" style={{marginTop:10}} onClick={save}>{editId?"ذخیرهٔ ویرایش":"ذخیره فرم"}</button>
    <div className="card-p" style={{marginTop:14}}>
      <label className="row" style={{gap:8,alignItems:"center",cursor:"pointer"}}>
        <input type="checkbox" checked={isPublic} onChange={e=>setIsPublic(e.target.checked)}/>
        <b>این فرم عمومی و قابل اشتراک‌گذاری باشد</b>
      </label>
      <p style={{fontSize:12,color:"var(--muted)",marginTop:6}}>با فعال‌بودن این گزینه، هر فردی (حتی بدون ورود به سامانه) با باز کردن لینک اختصاصی زیر می‌تواند این فرم را مشاهده و تکمیل کند.</p>
      {isPublic&&publicSlug&&<div className="row" style={{gap:8,marginTop:8,alignItems:"center",flexWrap:"wrap"}}>
        <input className="input" readOnly value={publicUrl(publicSlug)} style={{flex:1,minWidth:220,fontSize:12}} onClick={e=>e.target.select()}/>
        <button className="btn g" type="button" onClick={()=>copyLink(publicSlug)}>کپی لینک</button>
      </div>}
      {isPublic&&!publicSlug&&<p style={{fontSize:12,color:"var(--brand)",marginTop:6}}>لینک پس از ذخیرهٔ فرم ساخته می‌شود.</p>}
    </div>
    <p style={{fontSize:12,color:"var(--muted)",marginTop:10}}>فیلد «کد ملی» در اپ یک دکمهٔ «فراخوان» می‌سازد که با کد ملی، فیلدهای دارای «فراخوان خودکار» را از اطلاعات راننده پر می‌کند.</p>
    <div style={{marginTop:20,paddingTop:16,borderTop:"2px solid var(--line)"}}>
      <h3 style={{marginTop:0}}>فرم‌های ساخته‌شده</h3>
      {list.length===0?<p className="muted">فرمی ساخته نشده است.</p>:
      <div style={{overflowX:"auto"}}><table style={{fontSize:12.5,minWidth:560}}><thead><tr><th>عنوان</th><th>فیلدها</th><th>وضعیت</th><th>عمومی</th><th>عملیات</th></tr></thead><tbody>
        {list.map(f=><tr key={f.id}>
          <td><b>{f.title}</b></td><td>{fa((f.schema||[]).length)}</td>
          <td>{f.is_active?<span className="badge b-ok">فعال</span>:<span className="badge b-no">غیرفعال</span>}</td>
          <td>{f.public_enabled&&f.public_slug?<button className="btn g" onClick={()=>copyLink(f.public_slug)}>کپی لینک</button>:<span className="muted">—</span>}</td>
          <td style={{whiteSpace:"nowrap"}}>
            <button className="btn g" onClick={()=>editForm(f)}>ویرایش</button>{" "}
            <button className="btn g" onClick={()=>viewSubs(f)}>پاسخ‌ها</button>{" "}
            <button className="btn g" onClick={()=>exportForm(f)}>⤓ اکسل</button>{" "}
            <button className="btn g" onClick={()=>db.updForm(f.id,{is_active:f.is_active?0:1}).then(loadList)}>{f.is_active?"غیرفعال":"فعال"}</button>{" "}
            <button className="btn d" onClick={()=>delForm(f)}>حذف</button>
          </td>
        </tr>)}
      </tbody></table></div>}
    </div>
    {subsFor&&<Modal title={"پاسخ‌های فرم: "+subsFor.form.title} onClose={()=>setSubsFor(null)}>
      {subsFor.submissions.length===0?<p className="muted">پاسخی ثبت نشده است.</p>:
      <div style={{overflowX:"auto"}}><table style={{fontSize:11.5,minWidth:600}}><thead><tr><th>تاریخ</th><th>ثبت‌کننده</th><th>راننده</th>{(subsFor.form.schema||[]).map((c,i)=><th key={i}>{c.label}</th>)}</tr></thead><tbody>
        {subsFor.submissions.map(sb=><tr key={sb.id}><td style={{whiteSpace:"nowrap"}}>{fj(sb.created_at)}</td><td>{sb.by_name}</td><td>{(sb.driver_name||"").trim()||"—"}</td>
          {(subsFor.form.schema||[]).map((c,i)=>{ let val=sb.answers?(sb.answers[c.key]??sb.answers[c.label]??""):""; if(!val&&c.prefill){ const mp={first_name:"driver_first_name",last_name:"driver_last_name",mobile:"driver_mobile",gender:"driver_gender",line_code_in_line:"driver_line_code"}; val=sb[mp[c.prefill]||""]||""; } if(Array.isArray(val))val=val.join("، "); if(typeof val==="string"&&val.startsWith("data:image"))val="[تصویر]"; return <td key={i}>{val||"—"}</td>; })}
        </tr>)}
      </tbody></table></div>}
      <button className="btn p" style={{marginTop:10}} onClick={()=>exportForm(subsFor.form)}>⤓ خروجی اکسل</button>
    </Modal>}
    </div>);
}

function Cultural(){
  const [tab,setTab]=useState("add");
  const [types,setTypes]=useState([]);
  const [places,setPlaces]=useState([]);
  const [newType,setNewType]=useState({title:"",description:""});
  const [newPlace,setNewPlace]=useState({title:"",address:"",phone:""});
  // فرم ثبت
  const [nid,setNid]=useState("");
  const [driver,setDriver]=useState(null);
  const [typeId,setTypeId]=useState("");
  const [placeId,setPlaceId]=useState("");
  const [adate,setAdate]=useState(todayJStr());
  const [hours,setHours]=useState("");
  const [note,setNote]=useState("");
  const [msg,setMsg]=useState("");
  // گزارش
  const [rep,setRep]=useState(null);
  const [repType,setRepType]=useState("");
  const [from,setFrom]=useState("");
  const [to,setTo]=useState("");

  const loadTypes=()=>GET("/admin/cultural-types").then(setTypes).catch(()=>{});
  const loadPlaces=()=>GET("/admin/cultural-places").then(setPlaces).catch(()=>{});
  useEffect(()=>{loadTypes();loadPlaces();},[]);

  const saveType=async()=>{ if(!newType.title.trim())return; await SEND("POST","/admin/cultural-types",newType); setNewType({title:"",description:""}); loadTypes(); };
  const toggleType=async(it)=>{ await SEND("POST","/admin/cultural-types",{...it,is_active:it.is_active?0:1}); loadTypes(); };
  const delType=async(id)=>{ if(!confirm("حذف این نوع فعالیت؟"))return; await SEND("DELETE","/admin/cultural-types/"+id); loadTypes(); };
  const savePlace=async()=>{ if(!newPlace.title.trim())return; await SEND("POST","/admin/cultural-places",newPlace); setNewPlace({title:"",address:"",phone:""}); loadPlaces(); };
  const togglePlace=async(pl)=>{ await SEND("POST","/admin/cultural-places",{...pl,is_active:pl.is_active?0:1}); loadPlaces(); };
  const delPlace=async(id)=>{ if(!confirm("حذف این مکان؟"))return; await SEND("DELETE","/admin/cultural-places/"+id); loadPlaces(); };

  const lookup=async()=>{
    const n=nid.replace(/\D/g,""); if(n.length<8){setMsg("کد ملی معتبر وارد کنید");return;}
    try{ const r=await GET("/search?national_id="+n); if(r.type==="driver"){setDriver(r.driver);setMsg("");} else setMsg("راننده یافت نشد"); }
    catch(e){ setDriver(null); setMsg("راننده‌ای با این کد ملی یافت نشد"); }
  };
  const addActivity=async()=>{
    const n=nid.replace(/\D/g,""); if(n.length<8){setMsg("کد ملی معتبر وارد کنید");return;}
    if(!typeId){setMsg("نوع فعالیت را انتخاب کنید");return;}
    if(!adate){setMsg("تاریخ فعالیت را انتخاب کنید");return;}
    try{ const r=await SEND("POST","/admin/cultural-activities",{type_id:+typeId,place_id:placeId?+placeId:null,driver_national_id:n,activity_jdate:adate,hours:hours||null,note});
      setMsg("✓ فعالیت فرهنگی برای "+(r.driver_name||"راننده")+" ثبت شد"); setNid("");setDriver(null);setTypeId("");setPlaceId("");setHours("");setNote(""); }
    catch(e){ setMsg(e.message||"خطا در ثبت"); }
  };

  const loadReport=()=>{ const p=[]; if(repType)p.push("type_id="+repType); if(from)p.push("from="+from); if(to)p.push("to="+to);
    GET("/admin/cultural-activities"+(p.length?"?"+p.join("&"):"")).then(setRep).catch(()=>{}); };
  useEffect(()=>{ if(tab==="report")loadReport(); },[tab]);
  const delActivity=async(id)=>{ if(!confirm("حذف این فعالیت؟"))return; await SEND("DELETE","/admin/cultural-activities/"+id); loadReport(); };
  const exportRep=()=>{ if(!rep||!rep.rows.length)return;
    const ws=XLSX.utils.json_to_sheet(rep.rows.map(r=>({"فعالیت":r.type_title,"مکان":r.place_title,"کد ملی":r.driver_national_id,"نام راننده":r.driver_name,"تاریخ":r.activity_jdate,"ساعت":r.hours,"ثبت‌کننده":r.recorded_by_name,"توضیح":r.note})));
    const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,"فعالیت فرهنگی"); XLSX.writeFile(wb,"گزارش_فعالیت_فرهنگی.xlsx"); };

  return(<div className="admin-workspace-page">
    <div className="row" style={{gap:8,marginBottom:14,flexWrap:"wrap"}}>
      {[["add","➕ ثبت فعالیت"],["types","🎭 انواع فعالیت"],["places","📍 مکان‌ها"],["report","📊 گزارش‌گیری"]].map(([k,l])=>
        <button key={k} className={"btn "+(tab===k?"p":"g")} onClick={()=>setTab(k)}>{l}</button>)}
    </div>

    {tab==="types"&&<div className="panel">
      <h3>تعریف انواع فعالیت فرهنگی</h3>
      <p style={{fontSize:13,color:"var(--muted)",marginBottom:10}}>مثل: سرویس‌دهی صلواتی، خدمت‌رسانی در چراغ‌برات، حمل‌ونقل رایگان زائر و …</p>
      <div className="row" style={{gap:8,flexWrap:"wrap",marginBottom:12}}>
        <input className="input" style={{maxWidth:220}} placeholder="عنوان فعالیت" value={newType.title} onChange={e=>setNewType({...newType,title:e.target.value})}/>
        <input className="input" style={{maxWidth:300,flex:1}} placeholder="توضیح (اختیاری)" value={newType.description} onChange={e=>setNewType({...newType,description:e.target.value})}/>
        <button className="btn p" onClick={saveType}>افزودن</button>
      </div>
      <div style={{overflowX:"auto"}}><table style={{fontSize:13,minWidth:480}}>
        <thead><tr><th>عنوان</th><th>توضیح</th><th>وضعیت</th><th>عملیات</th></tr></thead>
        <tbody>{types.map(it=><tr key={it.id}>
          <td style={{fontWeight:700}}>{it.title}</td><td style={{fontSize:12,color:"var(--muted)"}}>{it.description||"—"}</td>
          <td><span style={{color:it.is_active?"var(--ok)":"var(--muted)"}}>{it.is_active?"فعال":"غیرفعال"}</span></td>
          <td><button className="btn g" style={{fontSize:11,padding:"3px 8px"}} onClick={()=>toggleType(it)}>{it.is_active?"غیرفعال":"فعال"}</button> <button className="btn g" style={{fontSize:11,padding:"3px 8px",color:"var(--danger)"}} onClick={()=>delType(it.id)}>حذف</button></td>
        </tr>)}</tbody></table>
        {types.length===0&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>هنوز فعالیتی تعریف نشده است.</p>}
      </div>
    </div>}

    {tab==="places"&&<div className="panel">
      <h3>مدیریت مکان‌های خدمات فرهنگی</h3>
      <p style={{fontSize:13,color:"var(--muted)",marginBottom:10}}>مکان‌هایی که خدمات فرهنگی در آن‌ها ارائه می‌شود (حرم، میادین، مسیرهای زیارتی و …).</p>
      <div className="row" style={{gap:8,flexWrap:"wrap",marginBottom:12}}>
        <input className="input" style={{maxWidth:200}} placeholder="نام مکان" value={newPlace.title} onChange={e=>setNewPlace({...newPlace,title:e.target.value})}/>
        <input className="input" style={{maxWidth:280,flex:1}} placeholder="آدرس" value={newPlace.address} onChange={e=>setNewPlace({...newPlace,address:e.target.value})}/>
        <input className="input" style={{maxWidth:140}} placeholder="تلفن" value={newPlace.phone} onChange={e=>setNewPlace({...newPlace,phone:e.target.value})}/>
        <button className="btn p" onClick={savePlace}>افزودن</button>
      </div>
      <div style={{overflowX:"auto"}}><table style={{fontSize:13,minWidth:520}}>
        <thead><tr><th>نام مکان</th><th>آدرس</th><th>تلفن</th><th>وضعیت</th><th>عملیات</th></tr></thead>
        <tbody>{places.map(pl=><tr key={pl.id}>
          <td style={{fontWeight:700}}>{pl.title}</td><td style={{fontSize:12,color:"var(--muted)"}}>{pl.address||"—"}</td><td dir="ltr">{fa(pl.phone||"—")}</td>
          <td><span style={{color:pl.is_active?"var(--ok)":"var(--muted)"}}>{pl.is_active?"فعال":"غیرفعال"}</span></td>
          <td><button className="btn g" style={{fontSize:11,padding:"3px 8px"}} onClick={()=>togglePlace(pl)}>{pl.is_active?"غیرفعال":"فعال"}</button> <button className="btn g" style={{fontSize:11,padding:"3px 8px",color:"var(--danger)"}} onClick={()=>delPlace(pl.id)}>حذف</button></td>
        </tr>)}</tbody></table>
        {places.length===0&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>هنوز مکانی تعریف نشده است.</p>}
      </div>
    </div>}

    {tab==="add"&&<div className="panel">
      <h3>ثبت فعالیت فرهنگی راننده</h3>
      <label className="label">کد ملی راننده</label>
      <div className="row" style={{gap:8}}>
        <input className="input" dir="ltr" maxLength="10" style={{maxWidth:200}} placeholder="کد ملی" value={nid} onChange={e=>setNid(e.target.value)}/>
        <button className="btn g" onClick={lookup}>🔍 فراخوان راننده</button>
      </div>
      {driver&&<div style={{background:"#eef7f3",borderRadius:10,padding:12,margin:"10px 0",border:"1px solid #cfe8df"}}>
        <b>{driver.first_name} {driver.last_name}</b>
        <div style={{fontSize:12.5,color:"var(--muted)",marginTop:4}}>موبایل: {fa(driver.mobile||"—")} · نوع: {driver.driver_type||"—"} · کد بهره‌برداری: {fa(driver.operating_code||"—")}</div>
      </div>}
      <label className="label" style={{marginTop:10}}>نوع فعالیت فرهنگی</label>
      <select className="input" value={typeId} onChange={e=>setTypeId(e.target.value)}>
        <option value="">— انتخاب کنید —</option>
        {types.filter(it=>it.is_active).map(it=><option key={it.id} value={it.id}>{it.title}</option>)}
      </select>
      <label className="label" style={{marginTop:10}}>مکان خدمات</label>
      <select className="input" value={placeId} onChange={e=>setPlaceId(e.target.value)}>
        <option value="">— بدون مکان —</option>
        {places.filter(pl=>pl.is_active).map(pl=><option key={pl.id} value={pl.id}>{pl.title}{pl.address?(" — "+pl.address):""}</option>)}
      </select>
      <div className="row" style={{gap:10,marginTop:10,flexWrap:"wrap"}}>
        <div style={{flex:1,minWidth:150}}><label className="label">تاریخ فعالیت</label><JDate value={adate} onChange={setAdate} jalali/></div>
        <div style={{flex:1,minWidth:120}}><label className="label">مدت (ساعت)</label><input className="input" type="number" min="0" step="0.5" placeholder="اختیاری" value={hours} onChange={e=>setHours(e.target.value)}/></div>
      </div>
      <label className="label" style={{marginTop:10}}>توضیحات (اختیاری)</label>
      <input className="input" value={note} onChange={e=>setNote(e.target.value)}/>
      <button className="btn p" style={{marginTop:14}} onClick={addActivity}>ثبت فعالیت فرهنگی</button>
      {msg&&<p style={{marginTop:10,color:msg.startsWith("✓")?"var(--ok)":"var(--danger)",fontSize:13,fontWeight:700}}>{msg}</p>}
    </div>}

    {tab==="report"&&<div className="panel">
      <h3>گزارش فعالیت‌های فرهنگی</h3>
      <div className="filters" style={{flexWrap:"wrap",gap:8}}>
        <select className="input" style={{maxWidth:180}} value={repType} onChange={e=>setRepType(e.target.value)}>
          <option value="">همهٔ فعالیت‌ها</option>
          {types.map(it=><option key={it.id} value={it.id}>{it.title}</option>)}
        </select>
        <span className="label">از</span><JDate value={from} onChange={setFrom} jalali/>
        <span className="label">تا</span><JDate value={to} onChange={setTo} jalali/>
        <button className="btn p" onClick={loadReport}>اعمال</button>
        <button className="btn g" onClick={()=>{setFrom("");setTo("");setRepType("");setTimeout(loadReport,0);}}>پاک</button>
        <button className="btn g" onClick={exportRep} disabled={!rep||!rep.rows.length}>⤓ اکسل</button>
      </div>
      {rep&&<>
        {rep.summary&&rep.summary.length>0&&<div className="kpis" style={{marginTop:12}}>
          {rep.summary.map((s,i)=><div className="kpi" key={i}><div className="n">{fa(s.activity_count)}</div><div className="l">{s.title}{s.total_hours>0?(" · "+fa(s.total_hours)+" ساعت"):""}</div></div>)}
        </div>}
        <div style={{overflowX:"auto",marginTop:14}}><table style={{fontSize:12.5,minWidth:720}}>
          <thead><tr><th>فعالیت</th><th>مکان</th><th>راننده</th><th>کد ملی</th><th>تاریخ</th><th>ساعت</th><th>ثبت‌کننده</th><th></th></tr></thead>
          <tbody>{rep.rows.map(r=><tr key={r.id}>
            <td style={{fontWeight:700}}>{r.type_title}</td><td style={{fontSize:11.5}}>{r.place_title||r.location||"—"}</td><td>{r.driver_name||"—"}</td><td dir="ltr">{faPlain(r.driver_national_id)}</td>
            <td>{fa(r.activity_jdate)}</td><td>{r.hours?fa(r.hours):"—"}</td><td style={{fontSize:11}}>{r.recorded_by_name||"—"}</td>
            <td><button className="btn g" style={{fontSize:11,padding:"2px 7px",color:"var(--danger)"}} onClick={()=>delActivity(r.id)}>حذف</button></td>
          </tr>)}</tbody>
        </table>
        {rep.rows.length===0&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>موردی یافت نشد.</p>}</div>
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
  // فرم تحویل
  const [nid,setNid]=useState("");
  const [driver,setDriver]=useState(null);
  const [grantItem,setGrantItem]=useState("");
  const [grantPlace,setGrantPlace]=useState("");
  const [gdate,setGdate]=useState(todayJStr());
  const [count,setCount]=useState(1);
  const [note,setNote]=useState("");
  const [msg,setMsg]=useState("");
  // گزارش
  const [rep,setRep]=useState(null);
  const [repItem,setRepItem]=useState("");
  const [from,setFrom]=useState("");
  const [to,setTo]=useState("");

  const loadItems=()=>GET("/admin/welfare-items").then(setItems).catch(()=>{});
  const loadPlaces=()=>GET("/admin/welfare-places").then(setPlaces).catch(()=>{});
  useEffect(()=>{loadItems();loadPlaces();},[]);

  const saveItem=async()=>{ if(!newItem.title.trim())return; await SEND("POST","/admin/welfare-items",newItem); setNewItem({title:"",description:""}); loadItems(); };
  const toggleItem=async(it)=>{ await SEND("POST","/admin/welfare-items",{...it,is_active:it.is_active?0:1}); loadItems(); };
  const delItem=async(id)=>{ if(!confirm("حذف این نوع رفاهیت؟"))return; await SEND("DELETE","/admin/welfare-items/"+id); loadItems(); };
  const savePlace=async()=>{ if(!newPlace.title.trim())return; await SEND("POST","/admin/welfare-places",newPlace); setNewPlace({title:"",address:"",phone:""}); loadPlaces(); };
  const togglePlace=async(pl)=>{ await SEND("POST","/admin/welfare-places",{...pl,is_active:pl.is_active?0:1}); loadPlaces(); };
  const delPlace=async(id)=>{ if(!confirm("حذف این مکان؟"))return; await SEND("DELETE","/admin/welfare-places/"+id); loadPlaces(); };

  const lookup=async()=>{
    const n=nid.replace(/\D/g,""); if(n.length<8){setMsg("کد ملی معتبر وارد کنید");return;}
    try{ const r=await GET("/search?national_id="+n); if(r.type==="driver"){setDriver(r.driver);setMsg("");} else setMsg("راننده یافت نشد"); }
    catch(e){ setDriver(null); setMsg("راننده‌ای با این کد ملی یافت نشد"); }
  };
  const grant=async()=>{
    const n=nid.replace(/\D/g,""); if(n.length<8){setMsg("کد ملی معتبر وارد کنید");return;}
    if(!grantItem){setMsg("نوع رفاهیت را انتخاب کنید");return;}
    try{ const r=await SEND("POST","/admin/welfare-grants",{item_id:+grantItem,place_id:grantPlace?+grantPlace:null,driver_national_id:n,count:+count,note,granted_jdate:gdate});
      setMsg("✓ رفاهیت برای "+(r.driver_name||"راننده")+" ثبت شد"); setNid("");setDriver(null);setCount(1);setNote("");setGrantItem("");setGrantPlace(""); }
    catch(e){ setMsg(e.message||"خطا در ثبت"); }
  };

  const loadReport=()=>{ const p=[]; if(repItem)p.push("item_id="+repItem); if(from)p.push("from="+from); if(to)p.push("to="+to);
    GET("/admin/welfare-grants"+(p.length?"?"+p.join("&"):"")).then(setRep).catch(()=>{}); };
  useEffect(()=>{ if(tab==="report")loadReport(); },[tab]);
  const delGrant=async(id)=>{ if(!confirm("حذف این تحویل؟"))return; await SEND("DELETE","/admin/welfare-grants/"+id); loadReport(); };
  const exportRep=()=>{ if(!rep||!rep.rows.length)return;
    const ws=XLSX.utils.json_to_sheet(rep.rows.map(r=>({"رفاهیت":r.item_title,"مکان":r.place_title,"آدرس":r.place_address,"کد ملی":r.driver_national_id,"نام راننده":r.driver_name,"موبایل":r.driver_mobile,"تعداد":r.count,"تاریخ تحویل":r.granted_jdate,"ثبت‌کننده":r.granted_by_name,"توضیح":r.note})));
    const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,"رفاهیات"); XLSX.writeFile(wb,"گزارش_رفاهیات.xlsx"); };

  return(<div className="admin-workspace-page">
    <div className="row" style={{gap:8,marginBottom:14,flexWrap:"wrap"}}>
      {[["grant","➕ تحویل رفاهیت"],["items","🎁 انواع رفاهیات"],["places","📍 مکان‌ها"],["report","📊 گزارش‌گیری"]].map(([k,l])=>
        <button key={k} className={"btn "+(tab===k?"p":"g")} onClick={()=>setTab(k)}>{l}</button>)}
    </div>

    {tab==="items"&&<div className="panel">
      <h3>تعریف انواع رفاهیات</h3>
      <p style={{fontSize:13,color:"var(--muted)",marginBottom:10}}>مثل: بن استخر رایگان، بسته معیشتی، بن خرید، هدیهٔ مناسبتی و …</p>
      <div className="row" style={{gap:8,flexWrap:"wrap",marginBottom:12}}>
        <input className="input" style={{maxWidth:220}} placeholder="عنوان رفاهیت" value={newItem.title} onChange={e=>setNewItem({...newItem,title:e.target.value})}/>
        <input className="input" style={{maxWidth:300,flex:1}} placeholder="توضیح (اختیاری)" value={newItem.description} onChange={e=>setNewItem({...newItem,description:e.target.value})}/>
        <button className="btn p" onClick={saveItem}>افزودن</button>
      </div>
      <div style={{overflowX:"auto"}}><table style={{fontSize:13,minWidth:480}}>
        <thead><tr><th>عنوان</th><th>توضیح</th><th>وضعیت</th><th>عملیات</th></tr></thead>
        <tbody>{items.map(it=><tr key={it.id}>
          <td style={{fontWeight:700}}>{it.title}</td><td style={{fontSize:12,color:"var(--muted)"}}>{it.description||"—"}</td>
          <td><span style={{color:it.is_active?"var(--ok)":"var(--muted)"}}>{it.is_active?"فعال":"غیرفعال"}</span></td>
          <td><button className="btn g" style={{fontSize:11,padding:"3px 8px"}} onClick={()=>toggleItem(it)}>{it.is_active?"غیرفعال":"فعال"}</button> <button className="btn g" style={{fontSize:11,padding:"3px 8px",color:"var(--danger)"}} onClick={()=>delItem(it.id)}>حذف</button></td>
        </tr>)}</tbody></table>
        {items.length===0&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>هنوز رفاهیتی تعریف نشده است.</p>}
      </div>
    </div>}

    {tab==="places"&&<div className="panel">
      <h3>مدیریت مکان‌های ارائهٔ رفاهیت</h3>
      <p style={{fontSize:13,color:"var(--muted)",marginBottom:10}}>مثل: استخر فلان، باشگاه فلان — با نام، آدرس و تلفن.</p>
      <div className="row" style={{gap:8,flexWrap:"wrap",marginBottom:12}}>
        <input className="input" style={{maxWidth:200}} placeholder="نام مکان" value={newPlace.title} onChange={e=>setNewPlace({...newPlace,title:e.target.value})}/>
        <input className="input" style={{maxWidth:280,flex:1}} placeholder="آدرس" value={newPlace.address} onChange={e=>setNewPlace({...newPlace,address:e.target.value})}/>
        <input className="input" style={{maxWidth:140}} placeholder="تلفن" value={newPlace.phone} onChange={e=>setNewPlace({...newPlace,phone:e.target.value})}/>
        <button className="btn p" onClick={savePlace}>افزودن</button>
      </div>
      <div style={{overflowX:"auto"}}><table style={{fontSize:13,minWidth:520}}>
        <thead><tr><th>نام مکان</th><th>آدرس</th><th>تلفن</th><th>وضعیت</th><th>عملیات</th></tr></thead>
        <tbody>{places.map(pl=><tr key={pl.id}>
          <td style={{fontWeight:700}}>{pl.title}</td><td style={{fontSize:12,color:"var(--muted)"}}>{pl.address||"—"}</td><td dir="ltr">{fa(pl.phone||"—")}</td>
          <td><span style={{color:pl.is_active?"var(--ok)":"var(--muted)"}}>{pl.is_active?"فعال":"غیرفعال"}</span></td>
          <td><button className="btn g" style={{fontSize:11,padding:"3px 8px"}} onClick={()=>togglePlace(pl)}>{pl.is_active?"غیرفعال":"فعال"}</button> <button className="btn g" style={{fontSize:11,padding:"3px 8px",color:"var(--danger)"}} onClick={()=>delPlace(pl.id)}>حذف</button></td>
        </tr>)}</tbody></table>
        {places.length===0&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>هنوز مکانی تعریف نشده است.</p>}
      </div>
    </div>}

    {tab==="grant"&&<div className="panel">
      <h3>ثبت تحویل رفاهیت به راننده</h3>
      <label className="label">کد ملی راننده</label>
      <div className="row" style={{gap:8}}>
        <input className="input" dir="ltr" maxLength="10" style={{maxWidth:200}} placeholder="کد ملی" value={nid} onChange={e=>setNid(e.target.value)}/>
        <button className="btn g" onClick={lookup}>🔍 فراخوان راننده</button>
      </div>
      {driver&&<div style={{background:"#eef7f3",borderRadius:10,padding:12,margin:"10px 0",border:"1px solid #cfe8df"}}>
        <b>{driver.first_name} {driver.last_name}</b>
        <div style={{fontSize:12.5,color:"var(--muted)",marginTop:4}}>موبایل: {fa(driver.mobile||"—")} · نوع: {driver.driver_type||"—"} · کد بهره‌برداری: {fa(driver.operating_code||"—")}</div>
      </div>}
      <label className="label" style={{marginTop:10}}>نوع رفاهیت</label>
      <select className="input" value={grantItem} onChange={e=>setGrantItem(e.target.value)}>
        <option value="">— انتخاب کنید —</option>
        {items.filter(it=>it.is_active).map(it=><option key={it.id} value={it.id}>{it.title}</option>)}
      </select>
      <label className="label" style={{marginTop:10}}>مکان ارائه (استخر/مرکز)</label>
      <select className="input" value={grantPlace} onChange={e=>setGrantPlace(e.target.value)}>
        <option value="">— بدون مکان —</option>
        {places.filter(pl=>pl.is_active).map(pl=><option key={pl.id} value={pl.id}>{pl.title}{pl.address?(" — "+pl.address):""}</option>)}
      </select>
      <div className="row" style={{gap:10,marginTop:10,flexWrap:"wrap"}}>
        <div style={{flex:1,minWidth:140}}><label className="label">تاریخ تحویل</label><JDate value={gdate} onChange={setGdate} jalali/></div>
        <div style={{flex:1,minWidth:90}}><label className="label">تعداد</label><input className="input" type="number" min="1" value={count} onChange={e=>setCount(e.target.value)}/></div>
      </div>
      <label className="label" style={{marginTop:10}}>توضیح (اختیاری)</label>
      <input className="input" value={note} onChange={e=>setNote(e.target.value)}/>
      <button className="btn p" style={{marginTop:14}} onClick={grant}>ثبت تحویل رفاهیت</button>
      {msg&&<p style={{marginTop:10,color:msg.startsWith("✓")?"var(--ok)":"var(--danger)",fontSize:13,fontWeight:700}}>{msg}</p>}
    </div>}

    {tab==="report"&&<div className="panel">
      <h3>گزارش تحویل رفاهیات</h3>
      <div className="filters" style={{flexWrap:"wrap",gap:8}}>
        <select className="input" style={{maxWidth:180}} value={repItem} onChange={e=>setRepItem(e.target.value)}>
          <option value="">همهٔ رفاهیات</option>
          {items.map(it=><option key={it.id} value={it.id}>{it.title}</option>)}
        </select>
        <span className="label">از</span><JDate value={from} onChange={setFrom} jalali/>
        <span className="label">تا</span><JDate value={to} onChange={setTo} jalali/>
        <button className="btn p" onClick={loadReport}>اعمال</button>
        <button className="btn g" onClick={()=>{setFrom("");setTo("");setRepItem("");setTimeout(loadReport,0);}}>پاک</button>
        <button className="btn g" onClick={exportRep} disabled={!rep||!rep.rows.length}>⤓ اکسل</button>
      </div>
      {rep&&<>
        {rep.summary&&rep.summary.length>0&&<div className="kpis" style={{marginTop:12}}>
          {rep.summary.map((s,i)=><div className="kpi" key={i}><div className="n">{fa(s.total_count)}</div><div className="l">{s.title} ({fa(s.grant_count)} تحویل)</div></div>)}
        </div>}
        <div style={{overflowX:"auto",marginTop:14}}><table style={{fontSize:12.5,minWidth:760}}>
          <thead><tr><th>رفاهیت</th><th>مکان</th><th>راننده</th><th>کد ملی</th><th>تعداد</th><th>تاریخ تحویل</th><th>ثبت‌کننده</th><th></th></tr></thead>
          <tbody>{rep.rows.map(r=><tr key={r.id}>
            <td style={{fontWeight:700}}>{r.item_title}</td><td style={{fontSize:11.5}}>{r.place_title||"—"}</td><td>{r.driver_name||"—"}</td><td dir="ltr">{faPlain(r.driver_national_id)}</td>
            <td>{fa(r.count)}</td><td>{fa(r.granted_jdate)}</td><td style={{fontSize:11}}>{r.granted_by_name||"—"}</td>
            <td><button className="btn g" style={{fontSize:11,padding:"2px 7px",color:"var(--danger)"}} onClick={()=>delGrant(r.id)}>حذف</button></td>
          </tr>)}</tbody>
        </table>
        {rep.rows.length===0&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>موردی یافت نشد.</p>}</div>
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
  return(<div className="panel"><h3>📶 گزارش موقعیت‌های آنتن GSM</h3>
    <p style={{fontSize:13,color:"var(--muted)",marginBottom:10}}>موقعیت‌هایی که هنگام خاموش بودن GPS کاربر، از طریق آنتن مخابراتی (GSM) به‌صورت حدودی ثبت و ارسال شده‌اند.</p>
    <div className="filters" style={{flexWrap:"wrap",gap:8}}>
      <span className="label">از</span><JDate value={from} onChange={setFrom}/>
      <span className="label">تا</span><JDate value={to} onChange={setTo}/>
      <button className="btn p" onClick={load}>اعمال</button>
      <button className="btn g" onClick={()=>{setFrom("");setTo("");setTimeout(load,0);}}>کل دوره</button>
    </div>
    {loading&&<p style={{color:"var(--muted)"}}>در حال بارگذاری…</p>}
    {data&&<>
      <div className="kpis" style={{marginTop:12}}>
        <div className="kpi"><div className="n">{fa(data.summary.total)}</div><div className="l">کل موقعیت‌های GSM</div></div>
        <div className="kpi"><div className="n">{fa(data.summary.users)}</div><div className="l">کاربر با موقعیت GSM</div></div>
      </div>
      {data.by_user&&data.by_user.length>0&&<div style={{marginTop:14}}>
        <h4 style={{marginBottom:8}}>تفکیک بر اساس کاربر</h4>
        <div style={{overflowX:"auto"}}>
          <table style={{fontSize:12.5,minWidth:420}}><thead><tr><th>نام</th><th>سمت</th><th>تعداد</th><th>آخرین</th></tr></thead>
          <tbody>{data.by_user.map((u,i)=><tr key={i}><td style={{fontWeight:700}}>{u.name||"—"}</td><td style={{fontSize:11,color:"var(--muted)"}}>{u.role_title||"—"}</td><td>{fa(u.count)}</td><td style={{fontSize:11}}>{fj(u.last)}</td></tr>)}</tbody></table>
        </div>
      </div>}
      {data.rows&&data.rows.length>0&&<div style={{marginTop:16}}>
        <h4 style={{marginBottom:8}}>جزئیات موقعیت‌ها</h4>
        <div style={{overflowX:"auto",maxHeight:400,overflowY:"auto"}}>
          <table style={{fontSize:12,minWidth:480}}><thead><tr><th>نام</th><th>زمان</th><th>موقعیت</th></tr></thead>
          <tbody>{data.rows.slice(0,1000).map((r,i)=><tr key={i}><td>{r.name||"—"}</td><td style={{fontSize:11}}>{fj(r.captured_at)}</td>
            <td><a href={`https://www.google.com/maps?q=${r.lat},${r.lng}`} target="_blank" rel="noreferrer" style={{color:"var(--brand)"}}>نمایش روی نقشه</a></td></tr>)}</tbody></table>
        </div>
      </div>}
      {data.summary.total===0&&<p style={{color:"var(--muted)",textAlign:"center",padding:20}}>موقعیتی از طریق GSM ثبت نشده است.</p>}
    </>}
  </div>);
}


const MISSION_ROLE_LABELS={line_supervisor:"ناظر خط",motor_patrol:"گشت موتوری",vehicle_patrol:"بازرس گشت خودرویی",resident_inspector:"بازرس مقیم",chief_inspector:"سربازرس",administrative_visit:"نیروی اداری",other:"سایر"};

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
  return(<div className="panel admin-workspace-page"><h3>🧭 داشبورد عملیات میدانی</h3>
    <p style={{fontSize:13,color:"var(--muted)",marginBottom:10}}>عملکرد وزن‌دار روزانهٔ نیروهای میدانی (ناظر خط، گشت موتوری، بازرس مقیم، بازرس گشت خودرویی، سربازرس) نسبت به مأموریت مؤثر آن‌ها (الگوی سمت یا مأموریت اختصاصی).</p>
    <div className="filters" style={{flexWrap:"wrap",gap:8,marginBottom:10}}>
      <span className="label">تاریخ</span><JDate value={date} onChange={setDate} jalali/>
      <button className="btn p" onClick={load}>اعمال</button>
    </div>
    {err&&<p style={{color:"var(--danger)"}}>{err}</p>}
    {loading&&<p style={{color:"var(--muted)"}}>در حال بارگذاری…</p>}
    {summary&&<div className="kpis" style={{marginBottom:14}}>
      <div className="kpi"><div className="n">{fa(summary.total)}</div><div className="l">کل نیروهای میدانی</div></div>
      <div className="kpi"><div className="n">{fa(summary.withMission)}</div><div className="l">دارای مأموریت مؤثر</div></div>
      <div className="kpi"><div className="n">٪{fa(summary.avg)}</div><div className="l">میانگین تحقق وزن‌دار</div></div>
      <div className="kpi"><div className="n">{fa(summary.full)}</div><div className="l">تحقق ≥ ۹۰٪</div></div>
      <div className="kpi"><div className="n">{fa(summary.weak)}</div><div className="l">تحقق &lt; ۵۰٪ (نیازمند پیگیری)</div></div>
    </div>}
    {roleSummary&&roleSummary.length>0&&<div style={{marginBottom:16}}>
      <h4 style={{marginBottom:8,fontSize:14}}>📋 خلاصه بر اساس سمت</h4>
      <div style={{overflowX:"auto"}}>
        <table style={{fontSize:12.5,minWidth:420}}><thead><tr><th>سمت</th><th>تعداد نفرات</th><th>میانگین تحقق</th><th>مجموع امتیاز</th></tr></thead>
        <tbody>{roleSummary.map(g=>(<tr key={g.role_key}><td style={{fontWeight:700}}>{MISSION_ROLE_LABELS[g.role_key]||g.role_key}</td>
          <td>{fa(g.count)}</td><td>٪{fa(g.avg_achievement)}</td><td>{fa(Math.round(g.total_score*10)/10)}</td></tr>))}</tbody></table>
      </div>
    </div>}
    {rows&&<div style={{overflowX:"auto"}}>
      {rows.length>0&&<button className="btn g" style={{marginBottom:8}} onClick={()=>exportXlsx(rows.map(r=>({'نام':r.user_name,'سمت':r.role_title||MISSION_ROLE_LABELS[r.role_key]||r.role_key,
        'منبع مأموریت':r.mission_source==='user_override'?'اختصاصی':r.mission_source==='role_template'?'الگوی سمت':'—',
        'خطوط تخصیص‌یافته':r.assigned_lines_count,'خطوط بازدیدشده':r.visited_lines_count,'خطوط تأییدشده':r.validated_lines_count,
        'تحقق وزن‌دار (٪)':r.weighted_achievement})),"عملکرد میدانی",`عملکرد_میدانی_${date}.xlsx`)}>⤓ خروجی اکسل</button>}
      <table style={{fontSize:12.5,minWidth:640}}><thead><tr><th>نام</th><th>سمت</th><th>منبع مأموریت</th><th>خطوط تخصیص‌یافته</th><th>خطوط بازدیدشده</th><th>خطوط تأییدشده</th><th>تحقق وزن‌دار</th><th></th></tr></thead>
      <tbody>{rows.sort((a,b)=>Number(b.weighted_achievement||0)-Number(a.weighted_achievement||0)).map((r,i)=>{
        const wa=Number(r.weighted_achievement||0);
        const color=wa>=90?"var(--ok)":wa>=50?"var(--warning,#c99b23)":"var(--danger)";
        return(<React.Fragment key={i}><tr><td style={{fontWeight:700}}>{r.user_name}</td><td style={{fontSize:11,color:"var(--muted)"}}>{r.role_title||MISSION_ROLE_LABELS[r.role_key]||r.role_key}</td>
          <td style={{fontSize:11}}>{r.mission_source==='user_override'?'اختصاصی':r.mission_source==='role_template'?'الگوی سمت':'—'}</td>
          <td>{fa(r.assigned_lines_count)}</td><td>{fa(r.visited_lines_count)}</td><td>{fa(r.validated_lines_count)}</td>
          <td style={{fontWeight:800,color}}>٪{fa(wa)}</td>
          <td><button className="btn g" style={{fontSize:11,padding:"3px 8px"}} onClick={()=>setTrendUser(trendUser===r.user_id?null:r.user_id)}>📈 روند</button></td></tr>
        {trendUser===r.user_id&&<tr><td colSpan={8} style={{background:"#fafbfc",padding:14}}><MissionTrendChart userId={r.user_id} title={`روند ۳۰ روز — ${r.user_name}`}/></td></tr>}
        </React.Fragment>);})}</tbody></table>
      {!rows.length&&<p style={{color:"var(--muted)",textAlign:"center",padding:20}}>برای این تاریخ عملکردی ثبت نشده است.</p>}
    </div>}
  </div>);
}

const MISSION_METRIC_LABELS_FALLBACK={driver_attendance_percent:"ثبت حضور رانندگان",vehicle_checklist_percent:"تکمیل چک‌لیست خودروها",expired_notice_percent:"تذکر اعتبارات منقضی",subscription_debt_notice_percent:"تذکر بدهی آبونمان",assigned_lines_visit_percent:"بازدید خطوط تخصیص‌یافته",subordinate_review_percent:"بررسی زیرمجموعه",station_visit_percent:"بازدید ایستگاه‌ها",end_shift_report:"گزارش پایان شیفت"};

function MissionTargetsEditor({metrics,targets,setTargets}){
  const add=()=>setTargets([...targets,{metric_key:metrics[0]?.metric_key||"",target_percent:70,weight:1,is_required:true}]);
  const upd=(i,k,v)=>{ const t=[...targets]; t[i]={...t[i],[k]:v}; setTargets(t); };
  const rm=(i)=>setTargets(targets.filter((_,x)=>x!==i));
  return(<div>
    {targets.map((t,i)=>(<div key={i} className="row" style={{gap:8,alignItems:"center",marginBottom:6,flexWrap:"wrap"}}>
      <select className="input" style={{maxWidth:220}} value={t.metric_key} onChange={e=>upd(i,'metric_key',e.target.value)}>
        {metrics.map(m=><option key={m.metric_key} value={m.metric_key}>{m.title||MISSION_METRIC_LABELS_FALLBACK[m.metric_key]||m.metric_key}</option>)}
      </select>
      <span className="label">هدف٪</span><input className="input" type="number" min={0} max={100} style={{maxWidth:80}} value={t.target_percent} onChange={e=>upd(i,'target_percent',+e.target.value)}/>
      <span className="label">وزن</span><input className="input" type="number" min={0} step={0.5} style={{maxWidth:70}} value={t.weight} onChange={e=>upd(i,'weight',+e.target.value)}/>
      <label style={{display:"flex",alignItems:"center",gap:4,fontSize:12}}><input type="checkbox" checked={!!t.is_required} onChange={e=>upd(i,'is_required',e.target.checked)}/>الزامی</label>
      <button className="btn g" onClick={()=>rm(i)}>حذف</button>
    </div>))}
    <button className="btn g" onClick={add}>➕ افزودن هدف</button>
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
    setTitle('مأموریت روزانه '+(MISSION_ROLE_LABELS[roleKey]||roleKey));
    setTargets((recommended[roleKey]||[]).map(([metric_key,target_percent,weight])=>({metric_key,target_percent,weight,is_required:true,minimum_count:null})));
    setMsg('پیشنهاد بر اساس الگوی مرجع سامانه آماده شد؛ اهداف را بررسی و ذخیره کنید.');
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
    if(!title.trim()){setMsg("عنوان الگو را وارد کنید");return;}
    if(!targets.length){setMsg("حداقل یک هدف تعریف کنید");return;}
    setSaving(true);
    try{ await SEND(editing?"PUT":"POST","/admin/mission-templates"+(editing?"/"+editing:""),{title:title.trim(),role_key:roleKey,period,is_default:isDefault,is_active:true,targets});
      (setMsg("✓ الگو ذخیره شد"),window.KhatyarToast?.success("✓ الگو ذخیره شد")); setTitle(""); setTargets([]); setEditing(null); await loadTemplates(); }
    catch(e){ setMsg(e.message||"خطا در ذخیره"); } finally{setSaving(false);} };
  const delTemplate=async(id)=>{ if(!confirm("این الگوی مأموریت حذف شود؟"))return; await SEND("DELETE","/admin/mission-templates/"+id); loadTemplates(); };

  const saveOverride=async()=>{ setMsg("");
    if(!ovUser){setMsg("کاربر را انتخاب کنید");return;}
    if(!ovTargets.length){setMsg("حداقل یک هدف تعریف کنید");return;}
    try{ await SEND("PUT","/admin/user-mission-overrides/"+ovUser,{period:"daily",is_active:true,targets:ovTargets});
      (setMsg("✓ مأموریت اختصاصی ذخیره شد"),window.KhatyarToast?.success("✓ مأموریت اختصاصی ذخیره شد")); setOvTargets([]); loadOverrides(); }
    catch(e){ setMsg(e.message||"خطا در ذخیره"); } };
  const delOverride=async(uid)=>{ if(!confirm("مأموریت اختصاصی این کاربر حذف شود؟"))return; await SEND("DELETE","/admin/user-mission-overrides/"+uid+"?period=daily"); loadOverrides(); };

  const saveSettings=async()=>{ setMsg("");
    try{ const items=Object.entries(settings).map(([setting_key,setting_value])=>({setting_key,setting_value:String(setting_value)}));
      await SEND("PUT","/admin/mission-execution-settings",{items}); (setMsg("✓ تنظیمات ذخیره شد"),window.KhatyarToast?.success("✓ تنظیمات ذخیره شد")); }
    catch(e){ setMsg(e.message||"خطا در ذخیره"); } };

  const SETTINGS_LABELS={visit_min_duration_minutes:"حداقل مدت بازدید (دقیقه)",visit_min_checked_percent:"حداقل درصد چک‌لیست‌شده برای تأیید بازدید",
    visit_require_start_photo:"الزام تصویر شروع بازدید (true/false)",visit_require_finish_photo:"الزام تصویر پایان بازدید (true/false)",
    visit_require_end_report:"الزام گزارش پایان بازدید (true/false)",visit_geo_extra_radius_m:"شعاع مجاز اضافه از محدودهٔ خط (متر)",
    visit_photo_width:"عرض تصویر ذخیره‌شده (پیکسل)",visit_photo_quality:"کیفیت فشرده‌سازی تصویر (٪)"};

  return(<div className="panel admin-workspace-page admin-form-page"><h3>🎯 موتور مأموریت — الگوها و تنظیمات</h3>
    <div className="row page-switcher" style={{gap:8,marginBottom:14,flexWrap:"wrap"}}>
      {[["templates","📐 الگوهای هر سمت"],["overrides","👤 مأموریت اختصاصی کاربر"],["settings","⚙ تنظیمات اجرای بازدید"],["visits","📑 گزارش بازدیدهای ثبت‌شده"]].map(([k,l])=>
        <button key={k} className={"btn "+(tab===k?"p":"g")} onClick={()=>{setTab(k);setMsg("");}}>{l}</button>)}
    </div>
    {msg&&<p style={{color:msg.startsWith("✓")?"var(--ok)":"var(--danger)",marginBottom:10}}>{msg}</p>}

    {tab==="templates"&&<div>
      <div style={{border:"1px solid var(--line)",borderRadius:10,padding:12,marginBottom:16}}>
        <h4 style={{marginBottom:8}}>{editing?"ویرایش الگوی مأموریت":"افزودن الگوی جدید"}</h4>
        <div className="row" style={{gap:8,flexWrap:"wrap",marginBottom:8}}>
          <div><label className="label">عنوان الگو</label><input className="input" value={title} onChange={e=>setTitle(e.target.value)} placeholder="مثلاً الگوی روزانهٔ ناظر خط"/></div>
          <div><label className="label">سمت</label><select className="input" value={roleKey} disabled={!!editing} onChange={e=>setRoleKey(e.target.value)}>
            {Object.entries(MISSION_ROLE_LABELS).filter(([k])=>k!=='administrative_visit'&&k!=='other').map(([k,l])=><option key={k} value={k}>{l}</option>)}
          </select></div>
          <div><label className="label">دوره</label><select className="input" value={period} disabled={!!editing} onChange={e=>setPeriod(e.target.value)}>
            <option value="daily">روزانه</option><option value="weekly">هفتگی</option><option value="monthly">ماهانه</option></select></div>
          <label style={{display:"flex",alignItems:"center",gap:4,fontSize:12,marginTop:18}}><input type="checkbox" checked={isDefault} onChange={e=>setIsDefault(e.target.checked)}/>الگوی پیش‌فرض این سمت</label>
        </div>
        <MissionTargetsEditor metrics={metrics} targets={targets} setTargets={setTargets}/>
        <button className="btn g" disabled={saving} onClick={prepareRecommended}>آماده‌سازی پیشنهاد روزانه این سمت</button>
        <button className="btn p" style={{marginTop:10}} onClick={saveTemplate} disabled={saving}>{saving?"در حال ذخیره…":"ذخیرهٔ الگو"}</button>{editing&&<button className="btn g" disabled={saving} onClick={()=>{setEditing(null);setTitle("");setTargets([]);}}>انصراف از ویرایش</button>}
      </div>
      <div style={{overflowX:"auto"}}>
        <table style={{fontSize:12.5,minWidth:560}}><thead><tr><th>عنوان</th><th>سمت</th><th>دوره</th><th>پیش‌فرض</th><th>تعداد اهداف</th><th></th></tr></thead>
        <tbody>{templates.map(t=>(<tr key={t.id}><td style={{fontWeight:700}}>{t.title}</td><td>{MISSION_ROLE_LABELS[t.role_key]||t.role_key}</td>
          <td style={{fontSize:11}}>{t.period==='daily'?'روزانه':t.period==='weekly'?'هفتگی':'ماهانه'}</td>
          <td>{Number(t.is_default)?'✓':'—'}</td><td>{fa((t.targets||[]).length)}</td>
          <td><button className="btn g" disabled={saving} onClick={()=>{setEditing(t.id);setTitle(t.title);setRoleKey(t.role_key);setPeriod(t.period);setIsDefault(!!Number(t.is_default));setTargets((t.targets||[]).map(x=>({...x,is_required:!!Number(x.is_required)})));}}>ویرایش و مشاهده اهداف</button></td></tr>))}</tbody></table>
        {!templates.length&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>هنوز الگویی تعریف نشده است.</p>}
      </div>
    </div>}

    {tab==="overrides"&&<div>
      <div style={{border:"1px solid var(--line)",borderRadius:10,padding:12,marginBottom:16}}>
        <h4 style={{marginBottom:8}}>تعریف مأموریت اختصاصی برای یک کاربر</h4>
        <div className="row" style={{gap:8,marginBottom:8}}>
          <select className="input" style={{maxWidth:260}} value={ovUser} onChange={e=>setOvUser(e.target.value)}>
            <option value="">— انتخاب کاربر —</option>
            {users.map(u=><option key={u.id} value={u.id}>{u.first_name} {u.last_name} — {u.role_title||''}</option>)}
          </select>
        </div>
        <MissionTargetsEditor metrics={metrics} targets={ovTargets} setTargets={setOvTargets}/>
        <button className="btn p" style={{marginTop:10}} onClick={saveOverride}>ذخیرهٔ مأموریت اختصاصی (روزانه)</button>
      </div>
      <div style={{overflowX:"auto"}}>
        <table style={{fontSize:12.5,minWidth:420}}><thead><tr><th>کاربر</th><th>دوره</th><th>تعداد اهداف</th><th></th></tr></thead>
        <tbody>{overrides.map(o=>(<tr key={o.id}><td style={{fontWeight:700}}>{o.user_name}</td><td style={{fontSize:11}}>{o.period}</td>
          <td>{fa((o.targets||[]).length)}</td><td><button className="btn g" onClick={()=>delOverride(o.user_id)}>حذف</button></td></tr>))}</tbody></table>
        {!overrides.length&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>مأموریت اختصاصی ثبت نشده است.</p>}
      </div>
    </div>}

    {tab==="settings"&&settings&&<div style={{maxWidth:480}}>
      {Object.keys(SETTINGS_LABELS).map(k=>(<div key={k} style={{marginBottom:10}}>
        <label className="label">{SETTINGS_LABELS[k]}</label>
        <input className="input" value={settings[k]??''} onChange={e=>setSettings({...settings,[k]:e.target.value})}/>
      </div>))}
      <button className="btn p" onClick={saveSettings}>ذخیرهٔ تنظیمات</button>
    </div>}

    {tab==="visits"&&<div>
      <div className="filters" style={{flexWrap:"wrap",gap:8,marginBottom:10}}>
        <span className="label">از</span><JDate value={from} onChange={setFrom} jalali/>
        <span className="label">تا</span><JDate value={to} onChange={setTo} jalali/>
        <button className="btn p" onClick={loadVisits}>اعمال</button>
      </div>
      <div style={{overflowX:"auto"}}>
        <table style={{fontSize:12,minWidth:640}}><thead><tr><th>نیرو</th><th>سمت</th><th>خط</th><th>شروع</th><th>مدت (دقیقه)</th><th>تأییدشده</th><th>درصد اعتبارسنجی</th></tr></thead>
        <tbody>{(visitRows||[]).map((v,i)=>(<tr key={i}><td style={{fontWeight:700}}>{v.user_name}</td><td style={{fontSize:11,color:"var(--muted)"}}>{v.role_title||''}</td>
          <td style={{fontSize:11}}>{v.line_code} ({v.origin}–{v.destination})</td><td style={{fontSize:11}}>{fj(v.started_at)}</td>
          <td>{v.duration_minutes!=null?fa(Math.round(v.duration_minutes)):'—'}</td>
          <td>{Number(v.validated)?<span style={{color:"var(--ok)"}}>✓</span>:<span style={{color:"var(--danger)"}}>✗</span>}</td>
          <td>٪{fa(v.validation_percent)}</td></tr>))}</tbody></table>
        {visitRows&&!visitRows.length&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>بازدیدی در این بازه ثبت نشده است.</p>}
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
          {label:"درصد تحقق",data:data.items.map(x=>x.achievement),borderColor:"#0d7a5f",backgroundColor:"rgba(13,122,95,.12)",fill:true,tension:.3,yAxisID:"y"},
          {label:"امتیاز روز",data:data.items.map(x=>x.score),borderColor:"#f6a623",backgroundColor:"rgba(246,166,35,.1)",fill:true,tension:.3,yAxisID:"y1"},
        ]},
      options:{plugins:{legend:{labels:{font:{family:"Vazirmatn"}}}},
        scales:{
          x:{ticks:{font:{family:"Vazirmatn"},maxRotation:0}},
          y:{position:"left",title:{display:true,text:"٪ تحقق",font:{family:"Vazirmatn"}},min:0,max:100,ticks:{font:{family:"Vazirmatn"}}},
          y1:{position:"right",title:{display:true,text:"امتیاز",font:{family:"Vazirmatn"}},grid:{drawOnChartArea:false},ticks:{font:{family:"Vazirmatn"}}},
        }}}]);
  },[data]);
  return(<div><h4 style={{marginBottom:8,fontSize:14}}>📈 {title||"روند ۳۰ روز گذشته"}</h4>
    {!data?<p style={{color:"var(--muted)"}}>در حال بارگذاری…</p>:<canvas ref={ref} height="90"></canvas>}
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
      <h3 style="font-size:13px;margin:14px 0 6px">پوشش کل شهر</h3>
      ${tbl(["پوشش","خودرو بررسی‌شده","کل خودرو","تعداد خطوط"],[[`٪${data.city_coverage.coverage_percent}`,data.city_coverage.checked_count,data.city_coverage.total_vehicles,data.city_coverage.lines_count]])}
      <h3 style="font-size:13px;margin:14px 0 6px">خطوط کم‌پوشش</h3>
      ${tbl(["خط","بررسی‌شده/کل","پوشش"],data.weak_lines.map(l=>[`${l.code} (${l.origin}–${l.destination})`,`${l.checked_count}/${l.total_vehicles}`,`٪${l.coverage_percent}`]))}
      <h3 style="font-size:13px;margin:14px 0 6px">عملکرد سمت‌ها</h3>
      ${tbl(["سمت","تعداد","میانگین تحقق","مجموع امتیاز"],data.role_summary.map(g=>[MISSION_ROLE_LABELS[g.role_key]||g.role_key,g.count,`٪${g.avg_achievement}`,g.total_score]))}
      <h3 style="font-size:13px;margin:14px 0 6px">مأموریت‌های ناقص</h3>
      ${tbl(["نام","سمت","تحقق"],data.incomplete_missions.items.map(r=>[r.name,r.role_title||"",`٪${Math.round(r.weighted_achievement)}`]))}
      <h3 style="font-size:13px;margin:14px 0 6px">کاربران برتر</h3>
      ${tbl(["رتبه","نام","امتیاز"],data.top_users.map(u=>[u.rank,u.user_name,Math.round(u.total_points*10)/10]))}
    `;
    printLetterhead("داشبورد مدیریتی عملیات میدانی — کل شهر",body,{subtitle:"تاریخ گزارش: "+date});
  };
  return(<div className="panel admin-workspace-page"><h3>🏙 داشبورد مدیریتی عملیات میدانی — کل شهر</h3>
    <div className="filters" style={{flexWrap:"wrap",gap:8,marginBottom:14}}>
      <span className="label">تاریخ</span><JDate value={date} onChange={setDate} jalali/>
      <button className="btn p" onClick={load}>اعمال</button>
      <button className="btn g" onClick={doPrint} disabled={!data}>🖨 چاپ گزارش</button>
    </div>
    {err&&<p style={{color:"var(--danger)"}}>{err}</p>}
    {loading&&<p style={{color:"var(--muted)"}}>در حال بارگذاری…</p>}
    {data&&<>
      <div className="kpis" style={{marginBottom:18}}>
        <div className="kpi"><div className="n">٪{fa(data.city_coverage.coverage_percent)}</div><div className="l">پوشش کل شهر (چک‌لیست)</div></div>
        <div className="kpi"><div className="n">{fa(data.city_coverage.checked_count)}/{fa(data.city_coverage.total_vehicles)}</div><div className="l">خودرو بررسی‌شده از کل</div></div>
        <div className="kpi"><div className="n">{fa(data.city_coverage.lines_count)}</div><div className="l">تعداد خطوط فعال</div></div>
        <div className="kpi"><div className="n">{fa(data.incomplete_missions.count)}</div><div className="l">مأموریت ناقص امروز</div></div>
      </div>

      <button className="btn g" style={{marginBottom:14}} onClick={()=>{
        if(typeof XLSX==='undefined'){alert('کتابخانه خروجی Excel بارگذاری نشده است');return;}
        const wb=XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(data.weak_lines.map(l=>({'خط':l.code,'مبدأ':l.origin,'مقصد':l.destination,'بررسی‌شده':l.checked_count,'کل خودرو':l.total_vehicles,'پوشش (٪)':l.coverage_percent}))),"خطوط کم‌پوشش".slice(0,31));
        XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(data.role_summary.map(g=>({'سمت':MISSION_ROLE_LABELS[g.role_key]||g.role_key,'تعداد نفرات':g.count,'میانگین تحقق (٪)':g.avg_achievement,'مجموع امتیاز':g.total_score}))),"عملکرد سمت‌ها".slice(0,31));
        XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(data.incomplete_missions.items.map(r=>({'نام':r.name,'سمت':r.role_title||MISSION_ROLE_LABELS[r.role_key]||r.role_key,'خطوط بازدیدشده':r.visited_lines,'خطوط تخصیص‌یافته':r.assigned_lines,'تحقق (٪)':Math.round(r.weighted_achievement)}))),"مأموریت ناقص".slice(0,31));
        XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(data.top_users.map(r=>({'رتبه':r.rank,'نام':r.user_name,'امتیاز':Math.round(r.total_points*10)/10}))),"کاربران برتر".slice(0,31));
        XLSX.writeFile(wb,`داشبورد_کل_شهر_${date}.xlsx`);
      }}>⤓ خروجی اکسل کامل گزارش</button>

      <div style={{marginBottom:18,background:"#fff",border:"1px solid var(--line)",borderRadius:10,padding:14}}>
        <MissionTrendChart title="روند میانگین تحقق مأموریت و مجموع امتیاز کل شهر (۳۰ روز)"/>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:18}}>
        <div>
          <h4 style={{marginBottom:8,fontSize:14}}>⚠ خطوط کم‌پوشش (۱۰ خط ضعیف‌تر)</h4>
          <div style={{overflowX:"auto"}}>
            <table style={{fontSize:12,minWidth:280}}><thead><tr><th>خط</th><th>خودرو</th><th>پوشش</th></tr></thead>
            <tbody>{data.weak_lines.map(l=>(<tr key={l.id}><td style={{fontWeight:700}}>{l.code} ({l.origin}–{l.destination})</td>
              <td>{fa(l.checked_count)}/{fa(l.total_vehicles)}</td>
              <td style={{fontWeight:800,color:l.coverage_percent>=70?"var(--ok)":l.coverage_percent>=40?"#c99b23":"var(--danger)"}}>٪{fa(l.coverage_percent)}</td></tr>))}</tbody></table>
            {!data.weak_lines.length&&<p style={{color:"var(--muted)",padding:10}}>خطی با خودروی ثبت‌شده یافت نشد.</p>}
          </div>
        </div>
        <div>
          <h4 style={{marginBottom:8,fontSize:14}}>🏆 کاربران برتر امروز</h4>
          <div style={{overflowX:"auto"}}>
            <table style={{fontSize:12,minWidth:260}}><thead><tr><th>رتبه</th><th>نام</th><th>امتیاز</th></tr></thead>
            <tbody>{data.top_users.map(r=>(<tr key={r.user_id}><td>{r.rank<=3?["🥇","🥈","🥉"][r.rank-1]:fa(r.rank)}</td>
              <td style={{fontWeight:700}}>{r.user_name}</td><td style={{fontWeight:800,color:"var(--ok)"}}>{fa(Math.round(r.total_points*10)/10)}</td></tr>))}</tbody></table>
            {!data.top_users.length&&<p style={{color:"var(--muted)",padding:10}}>امتیازی برای این تاریخ ثبت نشده است.</p>}
          </div>
        </div>
      </div>

      <h4 style={{marginBottom:8,fontSize:14}}>👮 عملکرد گشت‌ها و ناظران بر اساس سمت</h4>
      <div style={{overflowX:"auto",marginBottom:18}}>
        <table style={{fontSize:12.5,minWidth:420}}><thead><tr><th>سمت</th><th>تعداد نفرات</th><th>میانگین تحقق</th><th>مجموع امتیاز</th></tr></thead>
        <tbody>{data.role_summary.map(g=>(<tr key={g.role_key}><td style={{fontWeight:700}}>{MISSION_ROLE_LABELS[g.role_key]||g.role_key}</td>
          <td>{fa(g.count)}</td><td>٪{fa(g.avg_achievement)}</td><td>{fa(Math.round(g.total_score*10)/10)}</td></tr>))}</tbody></table>
      </div>

      <h4 style={{marginBottom:8,fontSize:14}}>🚫 مأموریت‌های ناقص (تحقق زیر ۵۰٪)</h4>
      <div style={{overflowX:"auto"}}>
        <table style={{fontSize:12.5,minWidth:420}}><thead><tr><th>نام</th><th>سمت</th><th>خطوط بازدیدشده</th><th>تحقق</th></tr></thead>
        <tbody>{data.incomplete_missions.items.map(r=>(<tr key={r.user_id}><td style={{fontWeight:700}}>{r.name}</td>
          <td style={{fontSize:11,color:"var(--muted)"}}>{r.role_title||MISSION_ROLE_LABELS[r.role_key]||r.role_key}</td>
          <td>{fa(r.visited_lines||0)}/{fa(r.assigned_lines||0)}</td>
          <td style={{fontWeight:800,color:"var(--danger)"}}>٪{fa(Math.round(r.weighted_achievement))}</td></tr>))}</tbody></table>
        {!data.incomplete_missions.items.length&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>مأموریت ناقصی برای این تاریخ ثبت نشده — عالی‌ست 🎉</p>}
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
    try{ await SEND("PUT","/admin/score-rules",{items:rules.map(r=>({rule_key:r.rule_key,base_points:r.base_points,is_active:r.is_active}))}); (setMsg("✓ ذخیره شد"),window.KhatyarToast?.success("✓ ذخیره شد")); }
    catch(e){ setMsg(e.message||"خطا"); } };
  const saveRoleCo=async()=>{ setMsg("");
    try{ await SEND("PUT","/admin/role-score-coefficients",{items:roleCo}); (setMsg("✓ ذخیره شد"),window.KhatyarToast?.success("✓ ذخیره شد")); }
    catch(e){ setMsg(e.message||"خطا"); } };
  const saveLineCo=async()=>{ setMsg("");
    try{ await SEND("PUT","/admin/line-score-coefficients",{items:lineCo}); (setMsg("✓ ذخیره شد"),window.KhatyarToast?.success("✓ ذخیره شد")); }
    catch(e){ setMsg(e.message||"خطا"); } };

  return(<div className="panel admin-workspace-page"><h3>🏆 موتور امتیازدهی نیروهای میدانی</h3>
    <p style={{fontSize:13,color:"var(--muted)",marginBottom:10}}>امتیاز نهایی هر ردیف = امتیاز پایه × ضریب سمت × میانگین ضریب سختی خطوط تخصیص‌یافته. محاسبه به‌صورت خودکار و روزانه، هم‌زمان با بارگذاری «مأموریت روزانه» یا «برنامه بازدید» هر کاربر انجام می‌شود.</p>
    <div className="row" style={{gap:8,marginBottom:14,flexWrap:"wrap"}}>
      {[["rules","📐 قوانین امتیاز"],["roles","👤 ضریب سمت‌ها"],["lines","🛣 ضریب سختی خطوط"],["daily","📊 جدول امتیازات روزانه"],["leaderboard","🏆 رتبه‌بندی و نشان‌ها"]].map(([k,l])=>
        <button key={k} className={"btn "+(tab===k?"p":"g")} onClick={()=>{setTab(k);setMsg("");}}>{l}</button>)}
    </div>
    {msg&&<p style={{color:msg.startsWith("✓")?"var(--ok)":"var(--danger)",marginBottom:10}}>{msg}</p>}

    {tab==="rules"&&rules&&<div style={{overflowX:"auto"}}>
      <table style={{fontSize:12.5,minWidth:560}}><thead><tr><th>عنوان</th><th>نوع</th><th>امتیاز پایه</th><th>فعال</th></tr></thead>
      <tbody>{rules.map((r,i)=>(<tr key={r.rule_key}><td style={{fontWeight:700}}>{r.title}</td>
        <td style={{color:Number(r.is_negative)?"var(--danger)":"var(--ok)",fontSize:11}}>{Number(r.is_negative)?"منفی":"مثبت"}</td>
        <td><input className="input" type="number" step={0.5} style={{maxWidth:90}} value={r.base_points}
          onChange={e=>{ const a=[...rules]; a[i]={...a[i],base_points:e.target.value}; setRules(a); }}/></td>
        <td><input type="checkbox" checked={!!Number(r.is_active)} onChange={e=>{ const a=[...rules]; a[i]={...a[i],is_active:e.target.checked?1:0}; setRules(a); }}/></td>
      </tr>))}</tbody></table>
      <button className="btn p" style={{marginTop:10}} onClick={saveRules}>ذخیرهٔ قوانین</button>
    </div>}

    {tab==="roles"&&roleCo&&<div style={{maxWidth:420}}>
      {roleCo.map((r,i)=>(<div key={r.role_key} className="row" style={{gap:8,alignItems:"center",marginBottom:8}}>
        <span style={{minWidth:140}}>{MISSION_ROLE_LABELS[r.role_key]||r.role_key}</span>
        <input className="input" type="number" step={0.1} style={{maxWidth:100}} value={r.coefficient}
          onChange={e=>{ const a=[...roleCo]; a[i]={...a[i],coefficient:e.target.value}; setRoleCo(a); }}/>
      </div>))}
      <button className="btn p" onClick={saveRoleCo}>ذخیرهٔ ضرایب سمت‌ها</button>
    </div>}

    {tab==="lines"&&lineCo&&<div style={{overflowX:"auto"}}>
      <table style={{fontSize:12.5,minWidth:420}}><thead><tr><th>خط</th><th>ضریب سختی</th><th>یادداشت</th></tr></thead>
      <tbody>{lineCo.map((l,i)=>(<tr key={l.line_id}><td style={{fontWeight:700}}>{l.code} ({l.origin}–{l.destination})</td>
        <td><input className="input" type="number" step={0.1} style={{maxWidth:90}} value={l.coefficient}
          onChange={e=>{ const a=[...lineCo]; a[i]={...a[i],coefficient:e.target.value}; setLineCo(a); }}/></td>
        <td><input className="input" value={l.note||''} onChange={e=>{ const a=[...lineCo]; a[i]={...a[i],note:e.target.value}; setLineCo(a); }}/></td>
      </tr>))}</tbody></table>
      <button className="btn p" style={{marginTop:10}} onClick={saveLineCo}>ذخیرهٔ ضرایب خطوط</button>
    </div>}

    {tab==="daily"&&<div>
      <div className="filters" style={{flexWrap:"wrap",gap:8,marginBottom:10}}>
        <span className="label">تاریخ</span><JDate value={date} onChange={setDate} jalali/>
        <button className="btn p" onClick={loadDaily}>اعمال</button>
      </div>
      {daily&&<div style={{overflowX:"auto"}}>
        <table style={{fontSize:12.5,minWidth:480}}><thead><tr><th>نیرو</th><th>سمت</th><th>مجموع امتیاز روز</th><th></th></tr></thead>
        <tbody>{(daily.items||[]).sort((a,b)=>b.total_points-a.total_points).map(u=>(<React.Fragment key={u.user_id}><tr>
          <td style={{fontWeight:700}}>{u.user_name}</td><td style={{fontSize:11,color:"var(--muted)"}}>{u.role_title||''}</td>
          <td style={{fontWeight:800,color:u.total_points>=0?"var(--ok)":"var(--danger)"}}>{fa(Math.round(u.total_points*10)/10)}</td>
          <td><button className="btn g" style={{fontSize:11,padding:"3px 8px"}} onClick={()=>setAdjUser(adjUser===u.user_id?null:u.user_id)}>جزئیات</button></td>
        </tr>
        {adjUser===u.user_id&&<tr><td colSpan={4} style={{background:"#fafbfc",padding:12}}>
          <table style={{fontSize:12,width:"100%"}}><thead><tr><th>مورد</th><th>تعداد</th><th>امتیاز</th><th></th></tr></thead>
          <tbody>{u.items.map((it,ix)=>{
            const rule=rules?.find(rr=>rr.rule_key===it.rule_key);
            const isAdjEditing=adjForm&&adjForm.user_id===u.user_id&&adjForm.rule_key===it.rule_key;
            return(<tr key={ix}>
              <td>{rule?.title||it.rule_key}{Number(it.is_adjusted)===1&&<span title={it.adjustment_reason||''} style={{color:"var(--brand)",fontSize:10,marginRight:4}}> ✎ تعدیل‌شده</span>}</td>
              <td>{fa(Math.round(it.count*10)/10)}</td>
              <td style={{fontWeight:700,color:it.points>=0?"var(--ok)":"var(--danger)"}}>{fa(Math.round(it.points*10)/10)}</td>
              <td>{Number(it.points)<0&&!isAdjEditing&&<button className="btn g" style={{fontSize:10,padding:"2px 6px"}} onClick={()=>setAdjForm({user_id:u.user_id,rule_key:it.rule_key,points:it.points,reason:""})}>بازبینی</button>}
                {isAdjEditing&&<div className="row" style={{gap:6,alignItems:"center",flexWrap:"wrap"}}>
                  <input className="input" type="number" step={0.5} style={{maxWidth:80}} value={adjForm.points} onChange={e=>setAdjForm({...adjForm,points:e.target.value})}/>
                  <input className="input" placeholder="دلیل بازبینی (الزامی)" style={{maxWidth:220}} value={adjForm.reason} onChange={e=>setAdjForm({...adjForm,reason:e.target.value})}/>
                  <button className="btn p" style={{fontSize:11}} onClick={async()=>{
                    if(!adjForm.reason.trim()){alert('دلیل بازبینی الزامی است');return;}
                    try{ await SEND('POST','/admin/score-daily/adjust',{user_id:adjForm.user_id,score_date:date,rule_key:adjForm.rule_key,adjusted_points:adjForm.points,reason:adjForm.reason});
                      setAdjForm(null); loadDaily(); }catch(e){alert(e.message||'خطا در ثبت بازبینی');}
                  }}>ثبت</button>
                  <button className="btn g" style={{fontSize:11}} onClick={()=>setAdjForm(null)}>انصراف</button>
                </div>}
              </td>
            </tr>);})}</tbody></table>
        </td></tr>}
        </React.Fragment>))}</tbody></table>
        {!daily.items?.length&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>برای این تاریخ امتیازی محاسبه نشده است.</p>}
      </div>}
    </div>}

    {tab==="leaderboard"&&<div>
      <div className="row" style={{gap:8,marginBottom:14}}>
        {[["daily","روزانه"],["weekly","هفتگی (شمسی)"],["monthly","ماهانه (شمسی)"]].map(([k,l])=>
          <button key={k} className={"btn "+(lbPeriod===k?"p":"g")} onClick={()=>setLbPeriod(k)}>{l}</button>)}
      </div>
      {leaderboard&&<div style={{overflowX:"auto",marginBottom:16}}>
        <p style={{fontSize:12,color:"var(--muted)",marginBottom:6}}>بازهٔ: {leaderboard.from} تا {leaderboard.to}</p>
        <table style={{fontSize:12.5,minWidth:480}}><thead><tr><th>رتبه</th><th>نیرو</th><th>سمت</th><th>مجموع امتیاز</th></tr></thead>
        <tbody>{(leaderboard.items||[]).map(r=>(<tr key={r.user_id} style={r.rank<=3?{background:"#fff8e6"}:{}}>
          <td style={{fontWeight:800}}>{r.rank<=3?["🥇","🥈","🥉"][r.rank-1]:fa(r.rank)}</td>
          <td style={{fontWeight:700}}>{r.user_name}</td><td style={{fontSize:11,color:"var(--muted)"}}>{r.role_title||''}</td>
          <td style={{fontWeight:800,color:r.total_points>=0?"var(--ok)":"var(--danger)"}}>{fa(Math.round(r.total_points*10)/10)}</td>
        </tr>))}</tbody></table>
        {!leaderboard.items?.length&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>در این بازه امتیازی ثبت نشده است.</p>}
      </div>}
      <h4 style={{marginBottom:8,fontSize:14}}>🏅 نشان‌های اعطاشده در این بازه</h4>
      <div style={{overflowX:"auto"}}>
        <table style={{fontSize:12.5,minWidth:420}}><thead><tr><th>نیرو</th><th>نشان</th><th>دورهٔ اعطا</th><th>تاریخ اعطا</th></tr></thead>
        <tbody>{(badgeList||[]).map((b,i)=>(<tr key={i}><td style={{fontWeight:700}}>{b.user_name}</td>
          <td>{({gold:"🥇 نفر اول",silver:"🥈 نفر دوم",bronze:"🥉 نفر سوم",discipline:"🛡 انضباط",best_report:"📷 بهترین گزارش"})[b.badge_key]||b.badge_key}</td>
          <td style={{fontSize:11}}>{b.period_key}</td><td style={{fontSize:11,color:"var(--muted)"}}>{fj(b.awarded_at)}</td></tr>))}</tbody></table>
        {!badgeList?.length&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>هنوز نشانی در این بازه اعطا نشده است (نشان‌ها پایان روز/هفته/ماه به‌صورت خودکار محاسبه می‌شوند).</p>}
      </div>
    </div>}
  </div>);
}

function PersonnelPerformance(){
  const tj=todayJ();
  const [from,setFrom]=useState(""); const [to,setTo]=useState("");
  const [data,setData]=useState(null); const [loading,setLoading]=useState(false);const [error,setError]=useState('');
  const qs=(fromDate=from,toDate=to)=>{const p=new URLSearchParams();if(fromDate)p.set('from',fromDate);if(toDate)p.set('to',toDate);return p.toString()?'?'+p.toString():'';};
  const load=(fromDate=from,toDate=to)=>{setLoading(true);setError('');GET("/admin/personnel-performance"+qs(fromDate,toDate)).then(setData).catch(e=>setError(e.message||'دریافت عملکرد پرسنل ناموفق بود.')).finally(()=>setLoading(false));};
  useEffect(()=>{load();},[]);
  const exportExcel=()=>{ if(!data)return;
    const cols=["نام","سمت","چک‌لیست","حضور راننده","تذکر","حضور مسئول","گزارش","پیامک ارسالی","پیامک آبونمان","مجموع فعالیت"];
    const rows=data.people.map(p=>[p.name,p.role_title||"",p.checklists,p.driver_attendances,p.notices,p.official_visits,p.reports,p.sms_total||0,p.sms_abonman||0,p.total]);
    const ws=XLSX.utils.aoa_to_sheet([cols,...rows]); const wb=XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb,ws,"عملکرد پرسنل"); XLSX.writeFile(wb,"عملکرد_پرسنل.xlsx"); };
  return(<div className="panel admin-workspace-page personnel-performance-page"><div className="workspace-section-heading"><div><span>تحلیل عملکرد</span><h3>گزارش عملکرد پرسنل</h3><p>مقایسه فعالیت‌های ثبت‌شده نیروها در بازه انتخابی</p></div><span className="workspace-heading-count">{fa(data?.people?.length||0)} نیرو</span></div>
    <p style={{fontSize:13,color:"var(--muted)",marginBottom:10}}>تعداد فعالیت‌های هر نیرو در بازهٔ انتخابی شامل چک‌لیست، حضور، تذکر، گزارش، پیامک‌های ارسالی. خالی گذاشتن تاریخ = کل دوره.</p>
    <div className="filters workspace-filterbar">
      <span className="label">از</span><JDate value={from} onChange={setFrom} jalali/>
      <span className="label">تا</span><JDate value={to} onChange={setTo} jalali/>
      <button className="btn p" disabled={loading} onClick={()=>load()}>اعمال</button>
      <button className="btn g" disabled={loading} onClick={()=>{setFrom("");setTo("");load("","");}}>کل دوره</button>
      <button className="btn g" onClick={exportExcel} disabled={!data}>⤓ خروجی اکسل</button>
    </div>
    {error&&<p className="workspace-inline-error" role="alert">{error}</p>}
    {loading&&<p className="workspace-empty-state" role="status">در حال بارگذاری…</p>}
    {data&&!loading&&<div className="table-wrap workspace-wide-table">
      <table style={{fontSize:12.5,minWidth:980}}>
        <thead><tr><th>نام</th><th>سمت</th><th>چک‌لیست</th><th>حضور راننده</th><th>تذکر</th><th>حضور مسئول</th><th>گزارش</th><th>پیامک</th><th>آبونمان</th><th>کلیک پرداخت</th><th>پرداخت موفق</th><th>مجموع</th></tr></thead>
        <tbody>{data.people.map((p,i)=><tr key={i} style={i<3?{background:"#f0faf6"}:{}}>
          <td style={{fontWeight:700}}>{p.name}</td><td style={{fontSize:11,color:"var(--muted)"}}>{p.role_title||"—"}</td>
          <td>{fa(p.checklists)}</td><td>{fa(p.driver_attendances)}</td><td>{fa(p.notices)}</td>
          <td>{fa(p.official_visits)}</td><td>{fa(p.reports)}</td>
          <td>{fa(p.sms_total||0)}</td><td>{fa(p.sms_abonman||0)}</td>
          <td style={{fontWeight:800,color:"var(--brand)"}}>{fa(p.total)}</td></tr>)}</tbody>
      </table>
      {data.people.length===0&&<p style={{color:"var(--muted)",textAlign:"center",padding:20}}>داده‌ای یافت نشد.</p>}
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
    if(!Array.isArray(data?.cols)||!Array.isArray(data?.rows)||!Object.prototype.hasOwnProperty.call(data,'next_cursor'))throw new Error('پاسخ کامل گزارش دریافت نشد؛ دوباره تلاش کنید.');
    if(cursor&&JSON.stringify(data.cols)!==JSON.stringify(cols))throw new Error('ساختار گزارش در هنگام دریافت تغییر کرد؛ دوباره تلاش کنید.');
    cols=data.cols;
    for(const row of data.rows)rows.push(row);
    onProgress(rows.length);
    cursor=data.next_cursor??null;
    if(cursor){
      const key=JSON.stringify(cursor);
      if(!Number.isSafeInteger(cursor.id)||cursor.id<=0||!data.rows.length||seen.has(key))throw new Error('دریافت کامل گزارش ناموفق بود؛ دوباره تلاش کنید.');
      seen.add(key);
    }
  }while(cursor);
  return {cols,rows};
}
// SheetJS Community Edition does not write custom cell styles. Produce genuine
// Office Open XML using its bundled ZIP engine; never export identifiers as numbers.
function buildAdvancedReportWorkbook(columns,rows,meta,logoBytes,xlsx){
  if(!columns.length||!xlsx?.CFB)throw new Error('امکان ساخت فایل اکسل فراهم نیست؛ صفحه را دوباره بارگذاری کنید.');
  const zip=xlsx.CFB.utils.cfb_new(),enc=new TextEncoder();
  const put=(path,value)=>xlsx.CFB.utils.cfb_add(zip,path,typeof value==='string'?enc.encode(value):value);
  const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const pkg='http://schemas.openxmlformats.org/package/2006/relationships';
  const esc=value=>String(value??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
  const col=i=>{let result='';for(i++;i>0;i=Math.floor((i-1)/26))result=String.fromCharCode(65+(i-1)%26)+result;return result;};
  const str=(address,value,style)=>`<c r="${address}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${esc(String(value??'').slice(0,32767))}</t></is></c>`;
  const num=(address,value,style)=>`<c r="${address}" s="${style}" t="n"><v>${value}</v></c>`;
  const numeric=columns.map(c=>['تعداد دفعات حضور','تعداد روزهای حضور','مبلغ(ریال)'].includes(c));
  const toInt=v=>{const s=String(v??'').replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[,٬]/g,'');return /^-?\d{1,15}$/.test(s)&&Number.isSafeInteger(Number(s))?Number(s):null;};
  const font=(size,color,bold=false)=>`<font>${bold?'<b/>':''}<sz val="${size}"/><color rgb="FF${color}"/><name val="Vazirmatn"/><family val="2"/></font>`;
  const fill=color=>`<fill><patternFill patternType="solid"><fgColor rgb="FF${color}"/><bgColor indexed="64"/></patternFill></fill>`;
  const borderSide=name=>`<${name} style="thin"><color rgb="FFD7E5DE"/></${name}>`;
  const xf=(fontId,fillId,borderId,numFmtId=0,align='center')=>`<xf numFmtId="${numFmtId}" fontId="${fontId}" fillId="${fillId}" borderId="${borderId}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"${numFmtId?' applyNumberFormat="1"':''}><alignment horizontal="${align}" vertical="center" wrapText="1" readingOrder="2"/></xf>`;
  put('xl/styles.xml',xml+`<styleSheet xmlns="${ns}"><fonts count="4">${font(11,'172F28')}${font(17,'FFFFFF',true)}${font(11,'FFFFFF',true)}${font(11,'065F46',true)}</fonts><fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill('065F46')}${fill('087F5B')}${fill('F1F8F4')}</fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>${['left','right','top','bottom'].map(borderSide).join('')}<diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="8">${xf(0,0,0)}${xf(1,2,0)}${xf(3,4,0)}${xf(2,3,1)}${xf(0,0,1)}${xf(0,4,1)}${xf(0,0,1,3)}${xf(0,4,1,3)}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`);
  const logo=logoBytes&&logoBytes.length>8&&[137,80,78,71,13,10,26,10].every((v,i)=>logoBytes[i]===v);
  const max=1048572,count=Math.max(1,Math.ceil(rows.length/max)),last=col(columns.length-1);
  const hasLogo=logo&&columns.length>1;
  if(hasLogo)put('xl/media/khatyar-logo.png',logoBytes);
  const types=[],sheets=[],links=[],names=[];
  const baseName=String(meta.title||'گزارش').replace(/[\\/:*?\[\]]/g,' ').replace(/^'+|'+$/g,'').trim()||'گزارش';
  const widths=columns.map((c,i)=>Math.max(14,Math.min(40,Math.max(String(c).length+7,...rows.slice(0,200).map(r=>String(r[i]??'').length+4)))));
  for(let s=1;s<=count;s++){
    const name=baseName.slice(0,count>1?26:31)+(count>1?' '+s:''),start=(s-1)*max,end=Math.min(s*max,rows.length);
    sheets.push(`<sheet name="${esc(name)}" sheetId="${s}" r:id="rId${s}"/>`);
    types.push(`<Override PartName="/xl/worksheets/sheet${s}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`);
    links.push(`<Relationship Id="rId${s}" Type="${rel}/worksheet" Target="worksheets/sheet${s}.xml"/>`);
    names.push(`<definedName name="_xlnm.Print_Titles" localSheetId="${s-1}">${esc("'"+name.replace(/'/g,"''")+"'!$1:$4")}</definedName>`);
    const firstTitle=hasLogo?'B':'A';
    const out=[xml,`<worksheet xmlns="${ns}" xmlns:r="${rel}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${last}${end-start+4}"/><sheetViews><sheetView workbookViewId="0" rightToLeft="1" showGridLines="0"><pane ySplit="4" topLeftCell="A5" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A5" sqref="A5"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="22"/><cols>${widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>`,
      `<row r="1" ht="50" customHeight="1">${hasLogo?str('A1','',1):''}${str(firstTitle+'1','خطیار | '+meta.title,1)}${columns.slice(hasLogo?2:1).map((_,i)=>str(col(i+(hasLogo?2:1))+'1','',1)).join('')}</row>`,
      `<row r="2" ht="30" customHeight="1">${str('A2',meta.scope||'سامانه مدیریت و نظارت بر خطوط تاکسیرانی',2)}${columns.slice(1).map((_,i)=>str(col(i+1)+'2','',2)).join('')}</row>`,
      `<row r="3" ht="30" customHeight="1">${str('A3',meta.details||'',2)}${columns.slice(1).map((_,i)=>str(col(i+1)+'3','',2)).join('')}</row>`,
      `<row r="4" ht="32" customHeight="1">${columns.map((c,i)=>str(col(i)+'4',c,3)).join('')}</row>`];
    for(let i=start;i<end;i++){
      const rn=i-start+5,alt=i%2;
      out.push(`<row r="${rn}">${columns.map((_,j)=>{const v=rows[i][j],address=col(j)+rn,n=numeric[j]?toInt(v):null;return n===null?str(address,v,4+alt):num(address,n,6+alt);}).join('')}</row>`);
    }
    const merges=[firstTitle+'1:'+last+'1','A2:'+last+'2','A3:'+last+'3'].filter(x=>x.split(':')[0]!==x.split(':')[1]);
    out.push(`</sheetData><autoFilter ref="A4:${last}${end-start+4}"/>${merges.length?'<mergeCells count="'+merges.length+'">'+merges.map(r=>'<mergeCell ref="'+r+'"/>').join('')+'</mergeCells>':''}<printOptions horizontalCentered="1"/><pageMargins left="0.25" right="0.25" top="0.4" bottom="0.4" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>&amp;Cخطیار | صفحه &amp;P از &amp;N</oddFooter></headerFooter>${hasLogo?'<drawing r:id="rId1"/>':''}</worksheet>`);
    put('xl/worksheets/sheet'+s+'.xml',out.join(''));
    if(hasLogo){
      types.push(`<Override PartName="/xl/drawings/drawing${s}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`);
      put('xl/worksheets/_rels/sheet'+s+'.xml.rels',xml+`<Relationships xmlns="${pkg}"><Relationship Id="rId1" Type="${rel}/drawing" Target="../drawings/drawing${s}.xml"/></Relationships>`);
      put('xl/drawings/drawing'+s+'.xml',xml+`<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${rel}"><xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>38100</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>38100</xdr:rowOff></xdr:from><xdr:ext cx="552450" cy="552450"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="1" name="KhatYar"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="552450" cy="552450"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>`);
      put('xl/drawings/_rels/drawing'+s+'.xml.rels',xml+`<Relationships xmlns="${pkg}"><Relationship Id="rId1" Type="${rel}/image" Target="../media/khatyar-logo.png"/></Relationships>`);
    }
  }
  put('xl/workbook.xml',xml+`<workbook xmlns="${ns}" xmlns:r="${rel}"><bookViews><workbookView/></bookViews><sheets>${sheets.join('')}</sheets><definedNames>${names.join('')}</definedNames></workbook>`);
  put('xl/_rels/workbook.xml.rels',xml+`<Relationships xmlns="${pkg}">${links.join('')}<Relationship Id="rIdStyles" Type="${rel}/styles" Target="styles.xml"/></Relationships>`);
  put('_rels/.rels',xml+`<Relationships xmlns="${pkg}"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  put('[Content_Types].xml',xml+`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${hasLogo?'<Default Extension="png" ContentType="image/png"/>':''}<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${types.join('')}</Types>`);
  return xlsx.CFB.write(zip,{fileType:'zip',type:'array',compression:true});
}
function Reporting(){
  const TYPES={attendance:"حضور رانندگان",line_attendance:"میزان حضور رانندگان یک خط",notices:"تذکرات",checklists:"چک‌لیست‌ها",bills:"بدهی آبونمان",presence_violations:"تخلفات عدم صحت‌سنجی حضور"};
  const [type,setType]=useState("attendance"); const [from,setFrom]=useState(""); const [to,setTo]=useState(""); const [person,setPerson]=useState("");
  const [lines,setLines]=useState([]),[lineId,setLineId]=useState(''),[lineQuery,setLineQuery]=useState(''),[linesLoading,setLinesLoading]=useState(false),[linesError,setLinesError]=useState(''),[lineRetry,setLineRetry]=useState(0);
  const [exporting,setExporting]=useState(false),exportLock=useRef(false);
  const lineReport=type==='line_attendance';
  useEffect(()=>{
    if(!lineReport)return;
    let active=true;setLinesLoading(true);setLinesError('');
    db.lines().then(data=>{if(active){if(!Array.isArray(data))throw new Error('دریافت فهرست خطوط ناموفق بود.');setLines(smsLineChoices(data));}}).catch(e=>{if(active)setLinesError(e.message||'دریافت فهرست خطوط ناموفق بود.');}).finally(()=>{if(active)setLinesLoading(false);});
    return()=>{active=false;};
  },[lineReport,lineRetry]);
  const selectedLine=lines.find(l=>l.key===lineId);
  const lineLabel=selectedLine?faPlain(selectedLine.code)+(selectedLine.route?' — '+selectedLine.route:''):'';
  const visibleLines=lines.filter(l=>l.key===lineId||!lineQuery||faPlain(l.code+' '+l.route).includes(faPlain(lineQuery.trim())));
  const [cur,setCur]=useState({cols:[],rows:[]}); const [loaded,setLoaded]=useState(false); const [loading,setLoading]=useState(false);const [error,setError]=useState('');
  const [received,setReceived]=useState(0);
  const request=useRef(0),running=useRef(false);
  useEffect(()=>()=>{request.current++;running.current=false;},[]);
  const changeDate=(setter,value)=>{request.current++;running.current=false;setter(value);setLoaded(false);setLoading(false);setError('');setCur({cols:[],rows:[]});setPage(1);};
  const load=async()=>{
    if(running.current)return;
    if(lineReport&&(!selectedLine||!from||!to)){setError('خط و هر دو تاریخ شروع و پایان را انتخاب کنید.');return;}
    if(from&&to&&from>to){setError('تاریخ شروع باید قبل از تاریخ پایان باشد.');return;}
    running.current=true;const generation=++request.current;
    const current=()=>request.current===generation;
    setLoading(true);setError('');setLoaded(false);setReceived(0);setCur({cols:[],rows:[]});
    try{
      const data=await collectAdvancedReport(cursor=>db.report(type,from,to,person,cursor,lineReport?lineId:null),setReceived,current);
      if(current()&&data){setCur(data);setLoaded(true);setPage(1);}
    }catch(e){if(current())setError(e.message||'دریافت گزارش ناموفق بود.');}
    finally{if(current()){running.current=false;setLoading(false);}}
  };
  // Only render one page, while search and exports still cover the entire result.
  const jrows=useMemo(()=>cur.rows.map(r=>r.map(c=>{const s=String(c);return /^\d{4}-\d{2}-\d{2}/.test(s)?fj(s):c;})),[cur.rows]);
  const shownRows=useMemo(()=>jrows.filter(r=>!person||r.join("").includes(person)),[jrows,person]);
  const {slice,Pager,setPage}=usePager(shownRows,50);
  const attendanceStats=useMemo(()=>lineReport?shownRows.reduce((sum,r)=>({visits:sum.visits+Number(r[2]||0),present:sum.present+(Number(r[2])>0?1:0)}),{visits:0,present:0}):null,[lineReport,shownRows]);
  const reportScope=(lineReport?'خط '+lineLabel+' | ':'')+(type==='bills'?'بدهی آبونمان':('بازه: '+(from?fj(from).split(' ')[0]:'بدون تاریخ شروع')+' تا '+(to?fj(to).split(' ')[0]:'بدون تاریخ پایان')));
  const exportExcel=async()=>{
    if(exportLock.current||!loaded)return;
    exportLock.current=true;setExporting(true);setError('');
    try{
      const meta={title:TYPES[type],scope:reportScope,details:'تعداد ردیف: '+fa(shownRows.length)+(attendanceStats?' | مجموع حضور: '+fa(attendanceStats.visits):'')+(person?' | جست‌وجو: '+person:'')+' | تاریخ تهیه: '+new Date().toLocaleDateString('fa-IR',{timeZone:'Asia/Tehran'})};
      let logo=null;
      try{const response=await fetch('/brand-khatyar-loader.png',{cache:'force-cache'});if(response.ok)logo=new Uint8Array(await response.arrayBuffer());}catch(_){}
      const bytes=buildAdvancedReportWorkbook(cur.cols,shownRows,meta,logo,window.XLSX);
      const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
      const a=document.createElement('a');a.href=url;a.download='خطیار_'+TYPES[type]+(lineReport?'_'+selectedLine.code.replace(/[^0-9۰-۹a-zA-Z_-]/g,'_'):'')+'.xlsx';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
    }catch(e){setError(e.message||'ساخت فایل اکسل ناموفق بود.');}
    finally{exportLock.current=false;setExporting(false);}
  };
  const printPdf=()=>{ const a=document.getElementById("print-area");const escape=v=>String(v??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
    a.innerHTML=`<div style="padding:24px;font-family:Vazirmatn"><h2 style="text-align:center">گزارش ${TYPES[type]}</h2>
      <p style="text-align:center;color:#666">سامانه مدیریت و نظارت بر خطوط و نیروهای اجرایی تاکسیرانی — ${new Date().toLocaleDateString("fa-IR")}</p><p style="text-align:center">${escape(reportScope)} | ${escape(fa(shownRows.length))} ردیف</p>
      <table style="width:100%;border-collapse:collapse;margin-top:16px;font-size:13px"><thead><tr>${cur.cols.map(c=>`<th style="border:1px solid #ccc;padding:8px;background:#eef1f7">${escape(c)}</th>`).join("")}</tr></thead>
      <tbody>${shownRows.map(r=>`<tr>${r.map(c=>`<td style="border:1px solid #ccc;padding:8px;text-align:center">${escape(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    window.print(); };
  return(<div className="panel admin-workspace-page advanced-report-page"><div className="workspace-section-heading"><div><span>ساخت گزارش</span><h3>گزارش‌گیری پیشرفته</h3><p>گزارش دلخواه با فیلتر و خروجی اکسل یا چاپ</p></div><span className="workspace-heading-count">{loaded?fa(shownRows.length)+' ردیف':'آماده'}</span></div>
    <div className="filters no-print workspace-filterbar">
      <select className="input" aria-label="نوع گزارش" value={type} disabled={loading} onChange={e=>changeDate(setType,e.target.value)}>{Object.entries(TYPES).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
      {lineReport&&<><input className="input" aria-label="جست‌وجوی خط" placeholder="کد، مبدأ یا مقصد خط…" value={lineQuery} onChange={e=>setLineQuery(e.target.value)}/><select className="input" aria-label="انتخاب خط" value={lineId} disabled={loading||linesLoading||!!linesError} onChange={e=>changeDate(setLineId,e.target.value)}><option value="">{linesLoading?'در حال دریافت خطوط…':'انتخاب خط'}</option>{visibleLines.map(l=><option key={l.key} value={l.key}>{faPlain(l.code)}{l.route?' — '+l.route:''}</option>)}</select></>}
      <JDate value={from} onChange={value=>changeDate(setFrom,value)} placeholder="از تاریخ"/>
      <JDate value={to} onChange={value=>changeDate(setTo,value)} placeholder="تا تاریخ"/>
      <input className="input" aria-label="جست‌وجوی شخص" placeholder="نام شخص…" value={person} disabled={loading} onChange={e=>{setPerson(e.target.value);setPage(1);}}/>
      <button className="btn g" disabled={loading||(lineReport&&(linesLoading||!!linesError))} onClick={load}>اعمال فیلتر</button>
      <button className="btn p" onClick={exportExcel} disabled={!loaded||loading||exporting}>{exporting?"در حال ساخت اکسل…":"⬇ خروجی Excel"}</button>
      <button className="btn t" onClick={printPdf} disabled={!loaded||loading}>🖨 چاپ / PDF</button></div>
    {lineReport&&linesError&&<p role="alert" className="workspace-inline-error">{linesError} <button className="btn g" onClick={()=>setLineRetry(n=>n+1)}>دریافت دوباره خطوط</button></p>}
    {lineReport&&<p className="muted" style={{fontSize:12,margin:"8px 0"}}>تعداد دفعات حضور، تعداد ثبت ورود راننده در خط انتخابی است؛ روزهای حضور بدون تکرار محاسبه می‌شوند. رانندگان تخصیص‌یافته بدون حضور نیز در گزارش نمایش داده می‌شوند.</p>}
    {loaded&&attendanceStats&&<div className="workspace-filterbar" style={{display:"flex",flexWrap:"wrap",gap:12,marginBottom:12}}><strong>خط {lineLabel}</strong><span>رانندگان: {fa(shownRows.length)}</span><span>دارای حضور: {fa(attendanceStats.present)}</span><span>بدون حضور: {fa(shownRows.length-attendanceStats.present)}</span><span>مجموع دفعات حضور: {fa(attendanceStats.visits)}</span></div>}
    {error&&<p className="workspace-inline-error" role="alert">{error}</p>}
    {loading?<p className="muted" style={{textAlign:"center",padding:"30px 0"}} role="status">در حال دریافت گزارش… {received>0?fa(received)+' ردیف دریافت شد':''}</p>
     :!loaded?<div style={{textAlign:"center",padding:"40px 16px",color:"var(--muted)"}}>
        <div style={{fontSize:40,marginBottom:8}}>🔎</div>
        <p>برای نمایش گزارش، نوع گزارش و بازهٔ تاریخ را انتخاب کنید و «اعمال فیلتر» را بزنید.</p></div>
     :<div className="table-wrap workspace-wide-table"><table><thead><tr>{cur.cols.map((c,i)=><th key={i}>{c}</th>)}</tr></thead>
      <tbody>{slice.map((r,i)=><tr key={i}>{r.map((c,j)=><td key={j}>{typeof c==="number"?fa(c):c}</td>)}</tr>)}</tbody></table>{shownRows.length===0&&<p className="workspace-empty-state">موردی با فیلترهای انتخاب‌شده یافت نشد.</p>}<Pager/></div>}
    <p style={{fontSize:12,color:"var(--muted)",marginTop:10}}>خروجی اکسل با قالب سازمانی خطیار و شامل تمام ردیف‌های فیلترشده است.</p></div>);
}

// مدیریت فیلدهای سفارشی پرسنل (تعریف فیلد دلخواه برای اطلاعات کارکنان)
// تنظیم آیتم‌های قابل نمایش اپ برای هر سمت (نقش)
// نمای مستقل آیتم‌های اپ هر سمت (در سایدبار)
function ReportsCenter({canNavigate=()=>true}={}){
  const [query,setQuery]=useState("");
  const CATS=[
    {t:"عملیات میدانی",items:[
      ["missiondashboard","🧭","داشبورد عملیات میدانی","تحقق مأموریت روزانهٔ همهٔ نیروهای میدانی"],
      ["citydashboard","🏙","داشبورد مدیریتی کل‌شهر","پوشش کل شهر، خطوط ضعیف، مأموریت‌های ناقص، برترین‌ها"],
      ["missiontemplates","🎯","گزارش بازدید خطوط","لیست کامل بازدیدهای ثبت‌شده با وضعیت اعتبارسنجی (تب «گزارش بازدید»)"],
      ["scoreengine","🏆","امتیازات و رتبه‌بندی","جدول امتیاز روزانه، رتبه‌بندی و نشان‌های اعطاشده"],
    ]},
    {t:"پرسنل و حضور",items:[
      ["perfreport","🏆","عملکرد پرسنل","امتیازدهی و رتبه‌بندی ماهانهٔ نیروها بر اساس شاخص‌های کاری"],
      ["attreport","🕒","تردد پرسنل","ورود/خروج و ساعات کاری ثبت‌شده"],
      ["leavereport","🌴","گزارش مرخصی پرسنل","مانده و مصرف مرخصی دوره‌ای و جزئیات درخواست‌های ثبت‌شده"],
      ["useract","⏱","فعالیت کاربران","لاگ کامل اقدامات هر کاربر در سامانه"],
      ["commitments","📋","تعهدات انضباطی","سوابق تعهدنامه و برخورد انضباطی پرسنل"],
      ["shifts","🗓","تنظیمات شیفت کاری","برنامهٔ شیفت‌ها و محاسبهٔ کارکرد"],
      ["monthlyworkreport","📅","گزارش کارکرد ماهانه","گزارش کامل ماهانه و خروجی اکسل"],
    ]},
    {t:"تاکسیرانی",items:[
      ["driverservicereport","📈","عملکرد و تذکرات تاکسیران","سابقهٔ کامل هر راننده: حضور، چک‌لیست، تذکر"],
      ["reports","✉","گردش گزارش‌ها","گزارش‌های ارسالی/دریافتی بین نیروها"],
      ["report","📊","گزارش‌گیری پیشرفته","ساخت گزارش سفارشی با فیلتر و خروجی اکسل"],
    ]},
    {t:"مالی و ارتباطات",items:[
      ["salaryslips","💳","فیش‌های حقوقی بارگذاری‌شده","آرشیو فیش‌های حقوقی هر کاربر"],
      ["smslog","📜","تاریخچهٔ پیامک","سوابق کامل پیامک‌های ارسالی سامانه"],
    ]},
  ];
  const normalizedQuery=query.trim().toLocaleLowerCase("fa");
  const visibleCategories=CATS.map(cat=>({...cat,items:cat.items.filter(([key,,title,desc])=>canNavigate(key)&&(!normalizedQuery||(title+" "+desc+" "+cat.t).toLocaleLowerCase("fa").includes(normalizedQuery)))})).filter(cat=>cat.items.length);
  const reportCount=visibleCategories.reduce((sum,cat)=>sum+cat.items.length,0);
  return(<div className="panel reports-center-page admin-workspace-page"><div className="workspace-section-heading"><div><span>مرکز اطلاعات مدیریتی</span><h3>مرکز گزارش‌ها</h3><p>دسترسی به گزارش‌های سامانه بر اساس دسته‌بندی و سطح دسترسی</p></div><span className="workspace-heading-count">{fa(reportCount)} گزارش</span></div>
    <div className="reports-center-search"><label htmlFor="reports-center-query">جست‌وجوی گزارش</label><input id="reports-center-query" className="input" placeholder="نام گزارش یا موضوع موردنظر…" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button type="button" className="btn g" onClick={()=>setQuery("")}>پاک کردن</button>}</div>
    {!visibleCategories.length&&<div className="workspace-empty-state">گزارشی مطابق جست‌وجوی شما یافت نشد.</div>}
    {visibleCategories.map(cat=>{const items=cat.items;return(<section key={cat.t} className="report-category">
      <h4 style={{fontSize:14,marginBottom:10,color:"var(--brand)"}}>{cat.t}</h4>
      <div className="report-card-grid">
        {items.map(([key,ic,title,desc])=>(
          <button key={key} className="report-link-card" onClick={()=>window.__navigateTo&&window.__navigateTo(key)}>
            <span className="report-link-icon" aria-hidden="true">{ic}</span>
            <span className="report-link-copy">
              <span style={{display:"block",fontWeight:800,fontSize:13,color:"var(--ink)"}}>{title}</span>
              <span style={{display:"block",fontSize:11,color:"var(--muted)",marginTop:4,lineHeight:1.7}}>{desc}</span>
            </span>
            <span className="report-link-arrow" aria-hidden="true">‹</span>
          </button>
        ))}
      </div>
    </section>);})}
  </div>);
}

function ActiveSessionsView(){
  const [data,setData]=useState(null); const [loading,setLoading]=useState(false); const [q,setQ]=useState("");
  const [deviceFilter,setDeviceFilter]=useState("all"); const [selected,setSelected]=useState([]);
  const [busy,setBusy]=useState(false); const [error,setError]=useState(""); const [notice,setNotice]=useState("");
  const load=async()=>{setLoading(true);setError("");setSelected([]);try{const result=await GET("/admin/active-sessions");setData(result);}catch(e){setError(e.message||"دریافت نشست‌ها ناموفق بود.");}finally{setLoading(false);}};
  useEffect(()=>{ load(); },[]);
  const revoke=async(userId,type,name)=>{
    if(busy||loading)return;
    if(!confirm(`نشست ${type==='android'?'اندروید':'وب'} کاربر «${name}» قطع شود؟ کاربر باید دوباره وارد شود.`)) return;
    setBusy(true);setError("");setNotice("");
    try{await db.revokeDevice(userId,type);await load();setNotice("نشست انتخاب‌شده قطع شد.");}
    catch(e){setError(e.message||"قطع نشست ناموفق بود.");}
    finally{setBusy(false);}
  };
  const items=(data?.items||[]).filter(r=>(deviceFilter==="all"||r.device_type===deviceFilter)&&(!q||(r.user_name||"").includes(q)||(r.device_model||"").includes(q)||(r.device_id||"").includes(q)));
  const visibleIds=items.map(s=>Number(s.id));
  const allVisibleSelected=visibleIds.length>0&&visibleIds.every(id=>selected.includes(id));
  const toggleAll=checked=>setSelected(checked?visibleIds:[]);
  const toggleOne=(id,checked)=>setSelected(previous=>checked?[...previous.filter(value=>value!==id),id]:previous.filter(value=>value!==id));
  const revokeSelected=async()=>{
    if(busy||loading||!selected.length)return;
    const chosen=items.filter(s=>selected.includes(Number(s.id)));
    if(!chosen.length)return;
    const types=[...new Set(chosen.map(s=>s.device_type))].map(t=>t==='android'?'اندروید':t==='web'?'وب':t).join(" و ");
    if(!confirm(`آیا از قطع ${fa(chosen.length)} نشست ${types} مطمئن هستید؟ کاربران انتخاب‌شده باید دوباره وارد شوند.`))return;
    setBusy(true);setError("");setNotice("");
    try{const result=await SEND('POST','/admin/active-sessions/revoke',{session_ids:chosen.map(s=>Number(s.id))});await load();setNotice(`${fa(result.revoked_count??chosen.length)} نشست قطع شد.`);}
    catch(e){setError(e.message||"قطع گروهی نشست‌ها ناموفق بود. فهرست را تازه‌سازی کنید.");}
    finally{setBusy(false);}
  };
  return(<div className="panel admin-workspace-page active-sessions-page"><h3>🔐 جلسات فعال کاربران</h3>
    <p style={{fontSize:13,color:"var(--muted)",marginBottom:12}}>هر کاربر می‌تواند هم‌زمان یک نشست اندروید و یک نشست وب داشته باشد. اگر مشکوک به دسترسی غیرمجاز هستید، می‌توانید هر نشست را از راه دور قطع کنید — کاربر بلافاصله باید دوباره وارد شود.</p>
    <div className="active-sessions-toolbar">
      <label>جست‌وجوی نشست<input className="input" type="search" placeholder="نام کاربر یا شناسه دستگاه…" value={q} onChange={e=>{setQ(e.target.value);setSelected([]);}}/></label>
      <label>نوع نشست<select className="input" value={deviceFilter} onChange={e=>{setDeviceFilter(e.target.value);setSelected([]);}}><option value="all">همه نشست‌ها</option><option value="web">وب</option><option value="android">اندروید</option></select></label>
      <button type="button" className="btn g" disabled={loading||busy} onClick={load}>بروزرسانی</button>
      <span className="active-sessions-count">{data?fa(items.length)+" نشست فعال":""}</span>
    </div>
    {error&&<p className="active-sessions-message error" role="alert">{error}</p>}
    {notice&&<p className="active-sessions-message success" role="status">{notice}</p>}
    {loading&&<p role="status" style={{color:"var(--muted)"}}>در حال بارگذاری…</p>}
    {data&&<><div className="active-sessions-bulkbar">
      <label><input type="checkbox" checked={allVisibleSelected} disabled={busy||loading||!items.length} onChange={e=>toggleAll(e.target.checked)}/> انتخاب همه نتایج نمایش‌داده‌شده</label>
      <span>{fa(selected.length)} نشست انتخاب‌شده</span>
      <button type="button" className="btn d" disabled={busy||loading||!selected.length} onClick={revokeSelected}>{busy?"در حال قطع نشست‌ها…":`قطع گروهی ${fa(selected.length)} نشست`}</button>
    </div><div className="table-wrap" style={{overflowX:"auto"}}>
      <table style={{fontSize:12.5,minWidth:720}}><thead><tr><th>انتخاب</th><th>کاربر</th><th>سمت</th><th>نوع دستگاه</th><th>مدل/شناسه</th><th>زمان ورود</th><th>عملیات</th></tr></thead>
      <tbody>{items.map(s=>(<tr key={s.id}>
        <td><input type="checkbox" aria-label={`انتخاب نشست ${s.user_name} (${s.device_type==='android'?'اندروید':'وب'})`} checked={selected.includes(Number(s.id))} disabled={busy||loading} onChange={e=>toggleOne(Number(s.id),e.target.checked)}/></td>
        <td style={{fontWeight:700}}>{s.user_name}</td>
        <td style={{fontSize:11,color:"var(--muted)"}}>{s.role_title||""}</td>
        <td>{s.device_type==='android'?"📱 اندروید":s.device_type==='web'?"🖥 وب":s.device_type}</td>
        <td style={{fontSize:11,fontFamily:"monospace"}}>{s.device_model||s.device_id||"—"}</td>
        <td style={{fontSize:11}}>{fj(s.created_at)}</td>
        <td><button className="btn g" disabled={busy||loading} onClick={()=>revoke(s.user_id,s.device_type,s.user_name)}>قطع نشست</button></td>
      </tr>))}</tbody></table>
      {!items.length&&<p style={{color:"var(--muted)",textAlign:"center",padding:16}}>نشست فعالی با فیلترهای انتخاب‌شده یافت نشد.</p>}
    </div></>}
  </div>);
}

function CronStatusView(){
  const [data,setData]=useState(null); const [loading,setLoading]=useState(false); const [err,setErr]=useState("");
  const [origin,setOrigin]=useState("");
  const load=()=>{ setLoading(true); setErr("");
    GET("/admin/cron-status").then(setData).catch(e=>setErr(e.message)).finally(()=>setLoading(false)); };
  useEffect(()=>{ load(); try{ setOrigin(window.location.origin.replace(/\/$/,"")); }catch(e){} },[]);
  const STATUS_META={
    ok:{ic:"✅",t:"سالم — طبق زمان‌بندی اجرا شده",color:"var(--ok)"},
    late:{ic:"⏰",t:"دیرکرد — احتمالاً در کنترل‌پنل هاست تنظیم نشده یا زمان‌بندی‌اش اشتباه است",color:"#c99b23"},
    never_run:{ic:"❌",t:"هرگز اجرا نشده — در کنترل‌پنل هاست اضافه نشده است",color:"var(--danger)"},
    error:{ic:"🛑",t:"آخرین اجرا با خطا مواجه شده",color:"var(--danger)"},
  };
  return(<div className="panel admin-workspace-page"><h3>⏱ پایش سلامت کرون‌های سامانه</h3>
    <p style={{fontSize:13,color:"var(--muted)",marginBottom:6}}>هر ردیف یکی از فایل‌های Cron موجود در پروژه است. برای اضافه‌کردن هرکدام در cPanel → Cron Jobs،
      دستور را با مسیر واقعی فایل روی هاست خودتان جایگزین کنید (این فایل‌ها کنار index.php هستند):</p>
    <p style={{fontSize:12,color:"var(--muted)",marginBottom:14,fontFamily:"monospace",background:"var(--bg2,#f4f6f9)",padding:8,borderRadius:8}}>
      /usr/local/bin/php {origin?origin.replace(/^https?:\/\//,"/home/کاربر-هاست/public_html/"):"/home/.../public_html/"}[نام‌فایل].php
    </p>
    <button className="btn p" onClick={load} style={{marginBottom:14}}>بروزرسانی وضعیت</button>
    {err&&<p style={{color:"var(--danger)"}}>{err}</p>}
    {loading&&<p style={{color:"var(--muted)"}}>در حال بارگذاری…</p>}
    {data&&<div style={{overflowX:"auto"}}>
      <table style={{fontSize:12.5,minWidth:720}}><thead><tr><th>وضعیت</th><th>نام فایل</th><th>کار</th><th>زمان‌بندی پیشنهادی</th><th>آخرین اجرا</th><th>تعداد اجرا</th></tr></thead>
      <tbody>{data.items.map(c=>{ const m=STATUS_META[c.status]||STATUS_META.never_run;
        return(<tr key={c.key}>
          <td><span title={m.t} style={{color:m.color,fontWeight:800}}>{m.ic}</span></td>
          <td style={{fontWeight:700,fontFamily:"monospace"}}>{c.file}</td>
          <td>{c.title}{c.optional_bundle&&<span style={{fontSize:10,color:"var(--muted)"}}> (اختیاری/جایگزین)</span>}</td>
          <td style={{fontSize:11}}>{c.schedule}</td>
          <td style={{fontSize:11}}>{c.last_run_at?`${fj(c.last_run_at)} (${c.minutes_since<60?fa(c.minutes_since)+' دقیقه پیش':c.minutes_since<1440?fa(Math.round(c.minutes_since/60))+' ساعت پیش':fa(Math.round(c.minutes_since/1440))+' روز پیش'})`:"—"}</td>
          <td>{fa(c.run_count)}</td>
        </tr>);})}</tbody></table>
      <div style={{marginTop:14,fontSize:12,color:"var(--muted)",lineHeight:2}}>
        <div>✅ سالم — در بازهٔ منتظره اجرا شده · ⏰ دیرکرد — بیشتر از حد انتظار از آخرین اجرا گذشته، زمان‌بندی‌اش را در کنترل‌پنل هاست بررسی کنید ·
        ❌ هرگز اجرا نشده — احتمالاً این فایل هنوز به Cron Jobs هاست اضافه نشده · 🛑 خطا — آخرین اجرا با خطا مواجه شده (روی مشکل کلیک/هاور کنید)</div>
        <div style={{marginTop:6}}>نکته: کارهای «sms-expiry, push-expiry, birthday, cleanup» را می‌توانید تک‌تک یا یک‌جا با فایل <code>cron_daily.php</code> اجرا کنید — هرکدام را استفاده کنید، وضعیتش در همین جدول جداگانه ثبت می‌شود.</div>
      </div>
    </div>}
  </div>);
}

function RoleAppItemsView(){
  return(<div className="panel admin-workspace-page"><h3>📱 آیتم‌های قابل نمایش اپ بر اساس سمت</h3><RoleAppItems/></div>);
}

function RoleAppItems(){
  // منبع حقیقت آیتم‌های اپ: باید دقیقاً با MainStack در mobile/App.js یکسان باشد.
  const ITEMS=[
    ["Dashboard","داشبورد"],["Search","جستجوی تاکسی و تاکسیران"],["Driver","اطلاعات راننده"],["Vehicle","اطلاعات خودرو"],["Debt","بدهی آبونمان"],["Checklist","چک‌لیست خودرو"],["Notice","ثبت تذکر"],["Reports","ارسال گزارش"],["Sms","ارسال پیامک به رانندگان"],["BotMessages","ارسال پیام در ربات‌ها"],["Requests","درخواست‌ها"],["RequestInbox","کارتابل تأیید درخواست‌ها"],["WorkSummary","کارکرد من"],["SalarySlips","فیش‌های حقوقی من"],["CompanyRequests","ارسال برای شرکت"],["Subscription","اشتراک گروهی و انفرادی"],["CheckIn","ثبت حضور من"],["Forms","فرم‌ها"],["Cultural","فعالیت‌های فرهنگی"],["Welfare","رفاهیات"],["TempDrivers","رانندگان موقت"],["Notifications","اعلان‌ها"],["FieldAlerts","هشدارها"],["ActivityReport","فعالیت رانندگان هر خط"],["ExpInsurance","وضعیت بیمه و معاینه"],["ExpTaxi","افراد فاقد اعتبار"],["ExpOplic","خودروهای فاقد بهره‌برداری"],["TeamReport","زیرمجموعه من"],["InboxReports","گزارشات دریافتی"],["ReportDetail","جزئیات گزارش"],["OfficialPresence","ثبت حضور مسئولین در خط"],["Inventory","اقلام تحویلی"],["Messages","پیام‌ها"],["Attendance","گزارش حضور"],["PastNotices","تذکرات قبلی"],["PastChecklists","چک‌لیست‌های قبلی"],["DriverSms","پیامک‌های راننده"],["MySms","پیامک‌های ارسالی من"],["CustomFields","اطلاعات تکمیلی"],["Outage","اعلام قطع سیستم نوبت‌دهی"],["Profile","حساب کاربری"],["ChangePassword","تغییر رمز"],["EditProfile","ویرایش اطلاعات من"],["PersonnelVehicleAsset","مشخصات خودرو یا موتورسیکلت"],["PersonnelVehicleChecklist","چک‌لیست خودرویی و موتوری"],["MapSettings","تنظیمات نقشه"],["ExpiryNotificationSettings","تنظیمات اعلان اعتبار"],["FieldAlertSettings","تنظیمات هشدارهای میدانی"],["ImportTimes","آخرین زمان‌های به‌روزرسانی"],["AppLockSettings","قفل برنامه"],["CrashReports","گزارش خطاهای برنامه"],["LineVisitProgram","برنامه بازدید و پوشش خط"],["LineLocation","ثبت موقعیت و تصویر خطوط"],["MyDailyMission","مأموریت روزانه من"],["RoleDashboard","داشبورد و امتیاز من"],["Leaderboard","رتبه‌بندی و نشان‌ها"],["Radio","بی‌سیم خطیار"],["Help","راهنمای برنامه"],["StationCapture","ثبت موقعیت و تصویر خطوط"],["MyStations","ایستگاه‌های ثبت‌شده من"],["PresentList","حاضرین در خط"],["SendQueue","صف ارسال"],["Settings","تنظیمات"],["PrivacyPolicy","سیاست حریم خصوصی"],["AboutApp","درباره برنامه"],["SchoolService","سرویس مدارس"],["Complaints","شکایات تاکسیرانان"],["ComplaintDetail","جزئیات شکایت"],["PresenceCheckWizard","صحت‌سنجی حضور"]
  ];
  const [roles,setRoles]=useState([]); const [cfg,setCfg]=useState({}); const [rid,setRid]=useState(""); const [saving,setSaving]=useState(false);
  useEffect(()=>{ db.roleAppItems().then(d=>{ setRoles(d.roles||[]); setCfg(d.config&&!Array.isArray(d.config)?d.config:{}); if(d.roles&&d.roles[0])setRid(String(d.roles[0].id)); }).catch(()=>{}); },[]);
  const sel = (cfg[rid]===undefined) ? null : (cfg[rid]||[]);
  const allKeys = ITEMS.map(i=>i[0]);
  const toggleItem=(k)=>{ const cur=sel===null?allKeys.slice():sel.slice(); const i=cur.indexOf(k); if(i>=0)cur.splice(i,1); else cur.push(k); setCfg({...cfg,[rid]:cur}); };
  const setAll=()=>{ const c={...cfg}; delete c[rid]; setCfg(c); };
  const setNone=()=>setCfg({...cfg,[rid]:[]});
  const save=async()=>{setSaving(true);try{await db.saveRoleAppItems(cfg);alert("ذخیره شد. کاربران آن سمت پس از ورود مجدد تغییر را می‌بینند.");}catch(e){alert(e.message||"خطا");}finally{setSaving(false);}};
  return <div>
    <p style={{fontSize:12,color:"var(--muted)",marginBottom:10}}>این فهرست فقط آیتم‌های واقعی نرم‌افزار اندروید است و مستقیماً با Routeهای <code>MainStack</code> در اپ تطبیق داده شده است؛ هیچ آیتم پنل وب در این بخش قرار ندارد.</p>
    <div className="row" style={{gap:8,alignItems:"center",flexWrap:"wrap"}}><span className="label">سمت:</span><select className="input" style={{maxWidth:240}} value={rid} onChange={e=>setRid(e.target.value)}>{roles.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select><button className="btn g" onClick={setAll}>نمایش همه</button><button className="btn g" onClick={setNone}>هیچ‌کدام</button></div>
    <p className="muted" style={{fontSize:11,marginTop:8}}>{sel===null?`وضعیت فعلی: همهٔ ${fa(ITEMS.length)} آیتم نمایش داده می‌شوند`:`وضعیت فعلی: ${fa(sel.length)} از ${fa(ITEMS.length)} آیتم انتخاب شده`}</p>
    <div className="row" style={{gap:8,flexWrap:"wrap",marginTop:6}}>{ITEMS.map(([k,l])=>{const on=sel===null?true:sel.includes(k);return <label key={k} className="row" style={{gap:6,minWidth:200,padding:"6px 8px",border:"1px solid var(--line)",borderRadius:8,background:on?"#e7f3ee":"#fff"}}><input type="checkbox" checked={on} onChange={()=>toggleItem(k)}/>{l}</label>})}</div>
    <button className="btn p" style={{marginTop:12}} disabled={saving} onClick={save}>{saving?"در حال ذخیره…":"ذخیرهٔ تنظیمات"}</button>
  </div>;
}

function RadioSettings(){
  const [data,setData]=useState({channels:[],users:[],roles:[],regions:[],retention_days:1,retention_hours:24});
  const [busy,setBusy]=useState(false); const [loadErr,setLoadErr]=useState(''); const [loading,setLoading]=useState(true);
  const [shiftLimit,setShiftLimit]=useState(true);const [shiftSaving,setShiftSaving]=useState(false); const [form,setForm]=useState({id:0,name:'',code:'',description:'',channel_type:'region',match_mode:'OR',max_talk_ms:25000,priority:0,is_active:true,rules:{regions:[],users:[],roles:[]}});
  const api=async(op,opt={})=>{const r=await fetch(`/api/radio-admin-api.php?op=${op}`,{...opt,headers:{...(opt.headers||{}),Authorization:`Bearer ${localStorage.token||''}`,'Content-Type':'application/json'},cache:'no-store'});const d=await r.json().catch(()=>null);if(!r.ok||!d||d.ok===false)throw Error((d&&d.error)||`خطای سرور (کد ${r.status})`);return d;};
  /* خطیار: قبلاً فقط alert() نشان داده می‌شد که ممکن بود دیده/بسته شود بدون توجه؛ حالا خطای بارگذاری
     به‌صورت دائمی و واضح در خودِ صفحه نمایش داده می‌شود تا علت واقعیِ خالی‌بودن این تب مشخص شود. */
  const load=async()=>{setLoading(true);setLoadErr('');try{
    const [bootstrap,gate]=await Promise.all([api('bootstrap'),api('shift-limit-get')]);
    setData(bootstrap);setShiftLimit(!!gate.radio_limit_to_shift);
  }catch(e){setLoadErr(e.message||'خطای نامشخص در بارگذاری تنظیمات بی‌سیم');}finally{setLoading(false);}};
  const saveShiftLimit=async(next)=>{if(shiftSaving)return;setShiftSaving(true);try{
    const saved=await api('shift-limit-set',{method:'POST',body:JSON.stringify({radio_limit_to_shift:next})});
    setShiftLimit(!!saved.radio_limit_to_shift);
  }catch(e){alert(e.message||'ذخیره محدودیت بی‌سیم ناموفق بود.');}finally{setShiftSaving(false);}}; useEffect(()=>{load()},[]);
  const save=async()=>{setBusy(true);try{await api('save',{method:'POST',body:JSON.stringify(form)});setForm({id:0,name:'',code:'',description:'',channel_type:'region',match_mode:'OR',max_talk_ms:25000,priority:0,is_active:true,rules:{regions:[],users:[],roles:[]}});await load();}catch(e){alert(e.message)}finally{setBusy(false)}};
  const edit=c=>setForm({...c,rules:c.rules||{regions:[],users:[],roles:[]},max_talk_ms:Number(c.max_talk_ms||25000)});
  const del=async(id)=>{if(!confirm('این کانال حذف شود؟'))return;try{await api('delete',{method:'POST',body:JSON.stringify({id})});await load()}catch(e){alert(e.message)}};
  const toggle=(key,id)=>setForm(f=>({...f,rules:{...f.rules,[key]:f.rules[key].includes(id)?f.rules[key].filter(x=>x!==id):[...f.rules[key],id]}}));
  return <div className="radio-settings-module"><p className="muted" style={{fontSize:12}}>تنظیمات بی‌سیم اکنون بخشی از تنظیمات اصلی سامانه است. مدیریت کانال‌ها و نگهداری آرشیو از همین تب انجام می‌شود.</p>
  {!loading&&!loadErr&&<div className="panel" style={{marginTop:12}}>
    <h3>محدودیت دسترسی بی‌سیم</h3>
    <label className="row" style={{gap:10,alignItems:'center',cursor:shiftSaving?'wait':'pointer',fontWeight:700,color:'var(--brand)'}}>
      <input type="checkbox" checked={shiftLimit} disabled={shiftSaving} onChange={e=>saveShiftLimit(e.target.checked)}/>
      <span>اعمال محدودیت حضور برای بی‌سیم نیروهای سطح ۵ تا ۹</span>
    </label>
    <p className="muted" style={{fontSize:12,lineHeight:2,marginTop:8}}>در حالت فعال، نیروهای سطوح ۵ تا ۹ (حتی مدیران دارای سطح ۵ تا ۹) فقط بین ثبت ورود و خروج می‌توانند صدای بی‌سیم را دریافت و ارسال کنند. در حالت غیرفعال، الزام حضور برای این سطوح برداشته می‌شود؛ مجوز کانال و احراز هویت همچنان برقرار است. سطوح ۱ تا ۴ می‌توانند از داخل بی‌سیم نرم‌افزار، محدودیت شخصی خود را مستقل از این گزینه روشن یا خاموش کنند.</p>
    {shiftSaving&&<span className="muted" style={{fontSize:12}}>در حال ذخیره…</span>}
  </div>}

  {loading?<p className="muted">در حال بارگذاری تنظیمات بی‌سیم…</p>:null}
  {loadErr?<div className="panel" style={{borderColor:'#e23b54',background:'#fdeef0'}}><b style={{color:'#e23b54'}}>بارگذاری تنظیمات بی‌سیم ناموفق بود</b><p style={{marginTop:6,fontSize:13}}>{loadErr}</p><button className="btn g" style={{marginTop:8}} onClick={load}>تلاش مجدد</button></div>:null}
  {!loading&&!loadErr?<><div className="panel"><h3>{form.id?'ویرایش کانال':'ایجاد کانال جدید'}</h3><div className="grid2"><div><label className="label">نام کانال</label><input className="input" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></div><div><label className="label">کد یکتا</label><input className="input" dir="ltr" value={form.code} onChange={e=>setForm({...form,code:e.target.value})}/></div><div><label className="label">نوع کانال</label><select className="input" value={form.channel_type} onChange={e=>setForm({...form,channel_type:e.target.value})}><option value="region">منطقه‌ای</option><option value="users">اعضای انتخابی</option><option value="roles">سمت‌محور</option><option value="custom">ترکیبی</option></select></div><div><label className="label">منطق شروط</label><select className="input" value={form.match_mode} onChange={e=>setForm({...form,match_mode:e.target.value})}><option value="OR">OR</option><option value="AND">AND</option></select></div><div><label className="label">حداکثر زمان صحبت (ثانیه)</label><input className="input" type="number" min="5" max="120" value={Math.round(form.max_talk_ms/1000)} onChange={e=>setForm({...form,max_talk_ms:Math.max(5000,Math.min(120000,(Number(e.target.value)||25)*1000))})}/></div><div><label className="label">اولویت</label><input className="input" type="number" value={form.priority} onChange={e=>setForm({...form,priority:Number(e.target.value)||0})}/></div></div><label className="row" style={{gap:8,marginTop:10}}><input type="checkbox" checked={!!form.is_active} onChange={e=>setForm({...form,is_active:e.target.checked})}/>کانال فعال باشد</label><label className="label" style={{marginTop:10}}>توضیحات</label><textarea className="input" value={form.description||''} onChange={e=>setForm({...form,description:e.target.value})}/><div className="grid2" style={{marginTop:10}}>{[['regions','مناطق مجاز',data.regions],['roles','سمت‌های مجاز',data.roles],['users','کاربران مجاز',data.users]].map(([k,l,arr])=><div key={k}><label className="label">{l}</label><div style={{maxHeight:150,overflow:'auto',border:'1px solid var(--line)',padding:8,borderRadius:8}}>{(arr||[]).map(x=><label key={x.id} className="row" style={{gap:6,fontSize:11,padding:3}}><input type="checkbox" checked={form.rules[k].includes(Number(x.id))} onChange={()=>toggle(k,Number(x.id))}/>{x.name||x.title||`${x.first_name||''} ${x.last_name||''}`}</label>)}</div></div>)}</div><div className="row" style={{gap:8,marginTop:12}}><button className="btn p" disabled={busy} onClick={save}>{busy?'در حال ذخیره…':'ذخیره کانال'}</button>{form.id>0&&<button className="btn g" onClick={()=>setForm({id:0,name:'',code:'',description:'',channel_type:'region',match_mode:'OR',max_talk_ms:25000,priority:0,is_active:true,rules:{regions:[],users:[],roles:[]}})}>انصراف</button>}</div></div><div className="panel"><div className="row" style={{justifyContent:'space-between'}}><h3>نگهداری آرشیو</h3><span className="muted">{fa(data.retention_hours||24)} ساعت</span></div><div className="row" style={{gap:8,alignItems:'center',flexWrap:'wrap'}}><input className="input" type="number" min="1" max="87600" value={data.retention_hours||24} onChange={e=>setData({...data,retention_hours:Number(e.target.value)||24,retention_days:Math.max(1,Math.ceil((Number(e.target.value)||24)/24))})}/><span className="muted">ساعت</span><button className="btn p" onClick={async()=>{try{await api('retention-set',{method:'POST',body:JSON.stringify({retention_hours:data.retention_hours})});await load()}catch(e){alert(e.message)}}}>ذخیره</button></div><p className="muted" style={{marginTop:6}}>پیش‌فرض: ۲۴ ساعت. پیام‌های قدیمی‌تر از این بازه توسط پاکسازی خودکار حذف می‌شوند.</p></div><div className="panel"><h3>کانال‌های تعریف‌شده</h3><table><thead><tr><th>کانال</th><th>نوع</th><th>اولویت</th><th>وضعیت</th><th>عملیات</th></tr></thead><tbody>{data.channels.map(c=><tr key={c.id}><td><b>{c.name}</b><br/><small>{c.code}</small></td><td>{({region:'منطقه‌ای',users:'اعضای انتخابی',roles:'سمت‌محور',custom:'ترکیبی'}[c.channel_type]||c.channel_type)}</td><td>{fa(c.priority||0)}</td><td>{c.is_active?'فعال':'غیرفعال'}</td><td><button className="btn g" onClick={()=>edit(c)}>ویرایش</button> <button className="btn d" onClick={()=>del(c.id)}>حذف</button></td></tr>)}</tbody></table></div></>:null}</div>;
}

function RadioCenter(){
  /* خطیار — مرکز بی‌سیم (بازنویسی کامل)
     تب «پخش زنده»: هر پیام تازه‌ای که برای کانال انتخاب‌شده برسد، به‌صورت خودکار (بدون کلیک کاربر) پخش می‌شود؛
       پیام‌ها در صف قرار می‌گیرند و یکی‌یکی، بدون همپوشانی، پخش می‌شوند (نه هم‌زمان/اکو).
     تب «آرشیو پیام‌ها»: پیام‌های ۲۴ ساعت اخیر هر کانال (قابل تغییر به بازه‌های دیگر) با امکان پخش پیش‌نمایش و دانلود فایل صوتی.
  */
  const [tab,setTab]=useState('live');
  const [channels,setChannels]=useState([]);
  const [cid,setCid]=useState(0);
  const [err,setErr]=useState('');

  const api=async(op,opts)=>{const r=await fetch(`/api/radio-admin-api.php?op=${op}`,{headers:{Authorization:`Bearer ${localStorage.token||''}`},cache:'no-store',...(opts||{})});const d=await r.json().catch(()=>null);if(!r.ok||!d||d.ok===false)throw Error((d&&d.error)||'خطای سرور');return d;};

  const loadChannels=async()=>{try{const d=await api('channel-list');const chs=d.channels||[];setChannels(chs);setCid(x=>x||(chs[0]?.id||0));setErr('');}catch(e){setErr(e.message);}};
  const {refresh:refreshChannels,busy:channelsBusy}=useManualSnapshot(loadChannels);

  return <div className="admin-workspace-page">
    <div className="tabbar">
      <button className={'tabbtn'+(tab==='live'?' on':'')} onClick={()=>setTab('live')}>پخش زنده</button>
      <button className={'tabbtn'+(tab==='archive'?' on':'')} onClick={()=>setTab('archive')}>آرشیو پیام‌ها</button>
      <button className="btn g" disabled={channelsBusy} onClick={refreshChannels}>به‌روزرسانی کانال‌ها</button>
    </div>
    {err&&<p className="muted" style={{color:'#c0392b'}}>{err}</p>}
    {tab==='live'
      ? <RadioLiveTab api={api} channels={channels} cid={cid} setCid={setCid}/>
      : <RadioArchiveTab api={api} channels={channels} cid={cid} setCid={setCid}/>}
  </div>;
}

function RadioLiveTab({api,channels,cid,setCid}){
  const [items,setItems]=useState([]),[playingId,setPlayingId]=useState(0),[listening,setListening]=useState(false),[error,setError]=useState(''),[blocked,setBlocked]=useState(false);
  const [enabled,setEnabled]=useState(false);
  const afterRef=useRef(0),channelRef=useRef(cid),queueRef=useRef([]),playingRef=useRef(false),audioElRef=useRef(null),pollingRef=useRef(null),sessionRef=useRef(0),readyRef=useRef(false),blockedRef=useRef(false),pollFailRef=useRef(0),pollRetryRef=useRef(0);
  const stopAudio=()=>{const audio=audioElRef.current;audioElRef.current=null;playingRef.current=false;if(audio){audio.onended=null;audio.onerror=null;try{audio.pause();audio.removeAttribute?.('src');audio.load?.();}catch(failure){}}};
  const reset=()=>{sessionRef.current++;readyRef.current=false;queueRef.current=[];blockedRef.current=false;stopAudio();setItems([]);setPlayingId(0);setListening(false);setBlocked(false);setError('');};
  const playNext=()=>{
    if(playingRef.current||blockedRef.current||!readyRef.current)return;
    const next=queueRef.current.shift();if(!next){setPlayingId(0);return;}
    const generation=sessionRef.current,audio=new Audio(next.audio_url);let finished=false;
    audioElRef.current=audio;playingRef.current=true;setPlayingId(next.id);
    const finish=(failed,message)=>{
      if(finished)return;finished=true;
      if(generation!==sessionRef.current||audioElRef.current!==audio)return;
      audioElRef.current=null;playingRef.current=false;setPlayingId(0);
      if(failed){queueRef.current.unshift(next);blockedRef.current=true;setBlocked(true);setError(message);return;}
      playNext();
    };
    audio.onended=()=>finish(false);audio.onerror=()=>finish(true,'دریافت صدا ناموفق بود؛ برای تلاش مجدد دکمهٔ پخش را بزنید.');
    try{Promise.resolve(audio.play()).catch(()=>finish(true,'پخش خودکار توسط مرورگر متوقف شد؛ فعال‌کردن صدا را بزنید.'));}catch(failure){finish(true,failure.message);}
  };
  const poll=async()=>{
    const channel=Number(channelRef.current),generation=sessionRef.current;if(!channel||document.hidden||Date.now()<pollRetryRef.current||pollingRef.current?.generation===generation)return;
    const requestScope={generation};pollingRef.current=requestScope;
    try{
      const initializing=!readyRef.current,response=await api(`monitor&channel_id=${channel}&after=${afterRef.current}${initializing?'&initialize=1':''}`);
      if(generation!==sessionRef.current)return;
      pollFailRef.current=0;pollRetryRef.current=0;
      if(initializing){const cursor=Number(response.last_message_id);if(!Number.isSafeInteger(cursor)||cursor<0)throw Error('همگام‌سازی کانال ناموفق بود');afterRef.current=cursor;readyRef.current=true;setListening(true);setError('');return;}
      const messages=(response.messages||[]).filter(message=>Number(message.channel_id)===channel&&Number(message.id)>afterRef.current);
      if(messages.length){afterRef.current=Math.max(afterRef.current,...messages.map(message=>Number(message.id)));setItems(previous=>[...messages,...previous].slice(0,60));queueRef.current.push(...messages);if(queueRef.current.length>60)queueRef.current=queueRef.current.slice(-60);playNext();}
    }catch(failure){if(generation===sessionRef.current){pollFailRef.current++;pollRetryRef.current=Date.now()+Math.min(60000,3000*2**Math.min(5,pollFailRef.current-1))+Math.floor(Math.random()*1000);setError(failure.message||'دریافت بی‌سیم ناموفق بود');}}
    finally{if(pollingRef.current===requestScope)pollingRef.current=null;}
  };
  useEffect(()=>{reset();channelRef.current=cid;afterRef.current=0;pollFailRef.current=0;pollRetryRef.current=0;const stop=cid&&enabled?startVisiblePolling(poll,1800):()=>{};return()=>{sessionRef.current++;readyRef.current=false;stop();queueRef.current=[];stopAudio();};},[cid,enabled]);
  return <>
    <div className="panel"><div className="row" style={{gap:8,alignItems:'center',flexWrap:'wrap'}}>
      <label className="label">کانال</label>
      <select className="input" style={{maxWidth:280}} value={cid} onChange={e=>{reset();setCid(Number(e.target.value));}}>
        {channels.map(c=><option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}
      </select>
      <button className={enabled?'btn g':'btn p'} disabled={!cid} onClick={()=>setEnabled(v=>!v)}>{enabled?'توقف شنود زنده':'شروع شنود زنده'}</button>
      <span className="muted">{listening?'در حال شنود زنده… پیام‌های تازه خودکار پخش می‌شوند':enabled?'در حال اتصال…':'شنود متوقف است'}</span>
    </div></div>
    {error&&<p role="alert" style={{color:"var(--danger)"}}>{error}</p>}{blocked&&<button className="btn p" onClick={()=>{blockedRef.current=false;setBlocked(false);setError('');playNext();}}>فعال‌کردن صدا / تلاش مجدد</button>}
    <div className="panel">
      <h3>پخش زنده</h3>
      <p className="muted" style={{marginBottom:8}}>پس از شروع شنود، پیام‌های تازهٔ این کانال همین‌جا و به‌صورت خودکار (یکی پس از دیگری) پخش می‌شوند. پیام‌های قبل‌تر را در تب «آرشیو پیام‌ها» ببینید.</p>
      {items.length?items.map(m=><div key={m.id} className="row" style={{justifyContent:'space-between',gap:10,padding:'10px 0',borderBottom:'1px solid var(--line)',alignItems:'center'}}>
        <div><b>{m.sender_name||'کاربر'}</b>{playingId===m.id&&<span style={{color:'var(--accent,#2a9d63)',marginRight:8,fontSize:12}}>● در حال پخش</span>}
          <div className="muted" style={{fontSize:11}}>{m.created_at||''} · {fa(Math.round(Number(m.duration_ms||0)/1000))} ثانیه</div>
        </div>
        <button className="btn g" onClick={()=>{queueRef.current.unshift(m);playNext();}}>پخش مجدد</button>
      </div>):<p className="muted">هنوز پیام تازه‌ای دریافت نشده است.</p>}
    </div>
  </>;
}

function RadioArchiveTab({api,channels,cid,setCid}){
  const [messages,setMessages]=useState(null);
  const [hours,setHours]=useState(24);
  const [retention,setRetention]=useState(24);
  const requestRef=useRef(0),audioContainer=useRef(null);
  const [error,setError]=useState('');

  const load=async()=>{
    const generation=++requestRef.current;setError('');
    audioContainer.current?.querySelectorAll('audio').forEach(audio=>audio.pause());
    if(!cid){setMessages([]);return;}
    setMessages(null);
    try{
      const d=await api(`archive&channel_id=${cid}&hours=${hours}&limit=200`);
      if(generation!==requestRef.current)return;
      setMessages(d.messages||[]);
      setRetention(d.retention_hours||24);
    }catch(e){if(generation===requestRef.current){setMessages([]);setError(e.message||'دریافت آرشیو ناموفق بود');}}
  };
  useEffect(()=>{load();return()=>{requestRef.current++;audioContainer.current?.querySelectorAll('audio').forEach(audio=>audio.pause());};},[cid,hours]);

  return <>
    <div className="panel"><div className="row" style={{gap:8,alignItems:'center',flexWrap:'wrap'}}>
      <label className="label">کانال</label>
      <select className="input" style={{maxWidth:280}} value={cid} onChange={e=>setCid(Number(e.target.value))}>
        {channels.map(c=><option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}
      </select>
      <label className="label">بازه</label>
      <select className="input" style={{maxWidth:160}} value={hours} onChange={e=>setHours(Number(e.target.value))}>
        <option value={24}>۲۴ ساعت اخیر</option>
        <option value={48}>۲ روز اخیر</option>
        <option value={168}>۷ روز اخیر</option>
      </select>
      <span className="muted">مدت نگهداری آرشیو روی سرور: {fa(retention)} ساعت</span>
    </div></div>
    <div className="panel" ref={audioContainer}>
      <h3>آرشیو پیام‌های صوتی</h3>{error&&<p role="alert" style={{color:"var(--danger)"}}>{error}</p>}
      {messages===null?<p className="muted">در حال بارگذاری…</p>:
       messages.length?messages.map(m=><div key={m.id} className="row" style={{justifyContent:'space-between',gap:10,padding:'10px 0',borderBottom:'1px solid var(--line)',alignItems:'center',flexWrap:'wrap'}}>
        <div><b>{m.sender_name||'کاربر'}</b>
          <div className="muted" style={{fontSize:11}}>{m.created_at||''} · {fa(Math.round(Number(m.duration_ms||0)/1000))} ثانیه</div>
        </div>
        <div className="row" style={{gap:8,alignItems:'center'}}>
          <audio controls preload="none" src={m.audio_url} style={{maxWidth:240}}/>
          <a className="btn g" href={m.download_url} download>دانلود</a>
        </div>
      </div>):<p className="muted">در این بازه پیامی برای این کانال ثبت نشده است.</p>}
    </div>
  </>;
}

function CustomFieldsManager(){
  const [fields,setFields]=useState(null);
  const [form,setForm]=useState(null); // فرم افزودن/ویرایش
  const TYPES=[["text","متن کوتاه"],["textarea","متن بلند"],["number","عدد"],["date","تاریخ شمسی"],["time","ساعت"],["mobile","شماره همراه"],["phone","تلفن ثابت"],["email","ایمیل"],["national_id","کد ملی"],["iban","شماره شبا"],["account","شماره حساب"],["card","شماره کارت"],["address","نشانی"],["checkbox","بله/خیر"],["boolean","گزینه بولی"],["select","فهرست انتخابی"],["radio","انتخاب تکی"],["multiselect","انتخاب چندتایی"],["repeater","گروه تکرارشونده (فرزندان)"],["image","تصویر خصوصی پرسنلی"],["file","فایل خصوصی پرسنلی"]];
  const load=()=>db.customFields().then(setFields).catch(()=>setFields([]));
  useEffect(()=>{load();},[]);
  const blank={label:"",ftype:"text",options:"",required:0,user_editable:1,sort_order:0};
  const defaultRepeater=()=>({min_rows:0,max_rows:12,columns:[
    {key:"child_name",label:"نام فرزند",type:"text",required:true},
    {key:"child_national_id",label:"کد ملی فرزند",type:"national_id"},
    {key:"child_birth_date",label:"تاریخ تولد فرزند",type:"date"}
  ]});
  const parseRepeater=raw=>{try{const parsed=JSON.parse(raw||"{}");return Array.isArray(parsed.columns)?parsed:defaultRepeater();}catch(_){return defaultRepeater();}};
  const repeaterConfig=form?.ftype==="repeater"?parseRepeater(form.options):null;
  const updateRepeater=change=>setForm(prev=>{
    const config=parseRepeater(prev.options);
    change(config);
    return {...prev,options:JSON.stringify(config)};
  });
  const save=async()=>{
    if(!form.label.trim()){alert("عنوان فیلد را وارد کنید");return;}
    try{
      if(form.id) await db.updCustomField(form.id,form);
      else await db.addCustomField(form);
      setForm(null); load();
    }catch(e){alert(e.message||"خطا");}
  };
  const toggle=async(fld,key)=>{ try{ await db.updCustomField(fld.id,{[key]:fld[key]?0:1}); load(); }catch(e){alert(e.message);} };
  const del=async(fld)=>{
    if(!confirm("فیلد «"+fld.label+"» غیرفعال شود؟ اطلاعات ثبت‌شده کاربران محفوظ می‌ماند."))return;
    try{await db.updCustomField(fld.id,{is_active:0});load();}
    catch(e){alert(e.message||"غیرفعال‌سازی فیلد ناموفق بود.");}
  };
  if(fields===null) return <p className="muted">در حال بارگذاری…</p>;
  const needOptions = form && ["select","radio","multiselect"].includes(form.ftype);
  return(<div className="admin-workspace-page">
    <p style={{fontSize:12,color:"var(--muted)",marginBottom:10}}>فیلدهای دلخواه برای اطلاعات پرسنل تعریف کنید (مثل شماره شناسنامه، شبا، سایز لباس، قد، شماره بیمه و ...). فیلدهای «قابل تکمیل توسط کاربر» در اپ به نیرو نمایش داده می‌شوند تا کامل کند.</p>
    {!form && <button className="btn p" onClick={()=>setForm({...blank})}>+ افزودن فیلد جدید</button>}
    {form && <div className="card-p" style={{marginTop:10}}>
      <div className="row" style={{gap:8,flexWrap:"wrap"}}>
        <div style={{flex:1,minWidth:160}}><label className="label">عنوان فیلد</label><input className="input" value={form.label} onChange={e=>setForm({...form,label:e.target.value})} placeholder="مثلاً شماره شبا"/></div>
        <div style={{minWidth:150}}><label className="label">نوع</label><select className="input" value={form.ftype} onChange={e=>setForm({...form,ftype:e.target.value,options:e.target.value==="repeater"?JSON.stringify(defaultRepeater()):form.options})}>{TYPES.map(([k,l])=><option key={k} value={k}>{l}</option>)}</select></div>
        <div style={{width:90}}><label className="label">ترتیب</label><input className="input" type="number" value={form.sort_order} onChange={e=>setForm({...form,sort_order:e.target.value})}/></div>
      </div>
      {needOptions && <div style={{marginTop:8}}><label className="label">گزینه‌ها (با | جدا کنید)</label><input className="input" value={form.options||""} onChange={e=>setForm({...form,options:e.target.value})} placeholder="مثلاً S|M|L|XL"/></div>}
      {repeaterConfig&&<div className="card-p" style={{marginTop:12,padding:14}}>
        <h4>ستون‌های گروه تکرارشونده</h4>
        <p className="muted">برای هر فرزند یک ردیف مستقل ثبت می‌شود. کلید ستون ثابت است؛ تغییر عنوان و تعداد ستون‌ها اطلاعات قبلی را پاک نمی‌کند.</p>
        <label>حداکثر تعداد ردیف
          <input className="input" type="number" min="1" max="20" value={repeaterConfig.max_rows||12}
            onChange={e=>updateRepeater(config=>config.max_rows=Math.max(1,Math.min(20,Number(e.target.value)||1)))}/>
        </label>
        {repeaterConfig.columns.map((column,index)=><div key={column.key} style={{border:"1px solid var(--line)",padding:10,borderRadius:10,marginTop:8}}>
          <p className="muted">کلید ثابت: <code>{column.key}</code></p>
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
            <label>عنوان ستون<input className="input" value={column.label} onChange={e=>updateRepeater(config=>config.columns[index].label=e.target.value)}/></label>
            <label>نوع
              <select className="input" value={column.type} onChange={e=>updateRepeater(config=>{config.columns[index].type=e.target.value;})}>
                {[["text","متن"],["number","عدد"],["date","تاریخ شمسی"],["mobile","موبایل"],["national_id","کد ملی"],["boolean","بله/خیر"],["select","انتخابی"]].map(([value,label])=><option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label className="row" style={{gap:5}}><input type="checkbox" checked={!!column.required}
              onChange={e=>updateRepeater(config=>config.columns[index].required=e.target.checked)}/>اجباری</label>
          </div>
          {column.type==="select"&&<label>گزینه‌ها با | جدا شوند
            <input className="input" value={(column.options||[]).join("|")}
              onChange={e=>updateRepeater(config=>config.columns[index].options=e.target.value.split("|").map(v=>v.trim()).filter(Boolean))}/>
          </label>}
          <button type="button" className="btn g" disabled={repeaterConfig.columns.length<2}
            onClick={()=>updateRepeater(config=>config.columns.splice(index,1))}>حذف ستون</button>
        </div>)}
        <button type="button" className="btn g" style={{marginTop:10}} disabled={repeaterConfig.columns.length>=8}
          onClick={()=>updateRepeater(config=>{
            let n=1;while(config.columns.some(c=>c.key==="column_"+n))n++;
            config.columns.push({key:"column_"+n,label:"ستون جدید",type:"text"});
          })}>+ افزودن ستون</button>
      </div>}
      <div className="row" style={{gap:14,marginTop:10,flexWrap:"wrap"}}>
        <label className="row" style={{gap:6}}><input type="checkbox" checked={!!form.required} onChange={e=>setForm({...form,required:e.target.checked?1:0})}/>تکمیل الزامی</label>
        <label className="row" style={{gap:6}}><input type="checkbox" checked={!!form.user_editable} onChange={e=>setForm({...form,user_editable:e.target.checked?1:0})}/>قابل تکمیل توسط کاربر در اپ</label>
      </div>
      <div className="row" style={{gap:8,marginTop:12}}>
        <button className="btn p" onClick={save}>{form.id?"ذخیرهٔ تغییرات":"افزودن"}</button>
        <button className="btn g" onClick={()=>setForm(null)}>انصراف</button>
      </div>
    </div>}
    <table style={{marginTop:14,fontSize:12.5}}><thead><tr><th>عنوان</th><th>نوع</th><th>الزامی</th><th>کاربر پر کند</th><th>فعال</th><th></th></tr></thead><tbody>
      {fields.length===0?<tr><td colSpan="6" className="muted">فیلدی تعریف نشده است.</td></tr>:
       fields.map(f=>{ const ty=(TYPES.find(t=>t[0]===f.ftype)||["",""])[1]; return(<tr key={f.id}>
        <td><b>{f.label}</b>{f.options?<div style={{fontSize:10.5,color:"var(--muted)"}}>{f.options.replace(/\|/g,"، ")}</div>:""}</td>
        <td>{ty}</td>
        <td><input type="checkbox" checked={!!f.required} onChange={()=>toggle(f,"required")}/></td>
        <td><input type="checkbox" checked={!!f.user_editable} onChange={()=>toggle(f,"user_editable")}/></td>
        <td><input type="checkbox" checked={!!f.is_active} onChange={()=>toggle(f,"is_active")}/></td>
        <td style={{whiteSpace:"nowrap"}}><button className="btn g" onClick={()=>setForm({...f})}>ویرایش</button> <button className="btn g" disabled={!f.is_active} onClick={()=>del(f)}>غیرفعال‌سازی امن</button></td>
      </tr>); })}
    </tbody></table>
  </div>);
}

function InventoryAdmin(){
  const [tab,setTab]=useState("assign");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [reportLoading,setReportLoading]=useState(false);
  const ledgerRequest=useRef(0);
  const [types,setTypes]=useState(null);
  const [typeForm,setTypeForm]=useState(null);
  const [users,setUsers]=useState([]);
  const [assignForm,setAssignForm]=useState({item_type_id:"",to_user_id:"",quantity:"",note:"",transferable:true});
  const [ledger,setLedger]=useState(null);
  const [filt,setFilt]=useState({item_type_id:"",from:"",to:""});
  const loadTypes=()=>db.invItemTypes().then(d=>setTypes(d.items||[])).catch(e=>{setError(e.message||"دریافت انواع اقلام ناموفق بود.");setTypes([]);});
  useEffect(()=>{ loadTypes(); db.users({}).then(d=>setUsers(Array.isArray(d)?d:(d.rows||d.items||[]))).catch(e=>setError(e.message||"دریافت کاربران ناموفق بود.")); },[]);
  const saveType=async()=>{
    if(!typeForm.name?.trim()){alert("نام قلم را وارد کنید");return;}
    setBusy(true);setError("");try{ if(typeForm.id) await db.invUpdItemType(typeForm.id,typeForm); else await db.invAddItemType(typeForm); setTypeForm(null); await loadTypes();(setNotice("اطلاعات قلم ذخیره شد."),window.KhatyarToast?.success("اطلاعات قلم ذخیره شد.")); }catch(e){setError(e.message||"ذخیره نوع قلم ناموفق بود.");}finally{setBusy(false);}
  };
  const toggleType=async(t)=>{ try{ await db.invUpdItemType(t.id,{is_active:t.is_active?0:1}); loadTypes(); }catch(e){alert(e.message);} };
  const doAssign=async()=>{
    if(!assignForm.item_type_id||!assignForm.to_user_id||!Number.isSafeInteger(Number(assignForm.quantity))||Number(assignForm.quantity)<=0){setError("نوع قلم، تحویل‌گیرنده و تعداد صحیح و مثبت را وارد کنید.");return;}
    setBusy(true);setError("");try{ await db.invAssign({...assignForm,quantity:+assignForm.quantity});(setNotice("واگذاری ثبت شد؛ پس از تأیید گیرنده در برنامه، به موجودی او افزوده می‌شود."),window.KhatyarToast?.success("واگذاری ثبت شد؛ پس از تأیید گیرنده در برنامه، به موجودی او افزوده می‌شود."));setAssignForm({item_type_id:"",to_user_id:"",quantity:"",note:"",transferable:true}); }catch(e){setError(e.message||"واگذاری ناموفق بود.");}finally{setBusy(false);}
  };
  const loadLedger=async()=>{
    if(filt.from&&filt.to&&filt.from>filt.to){setError("تاریخ شروع نباید بعد از تاریخ پایان باشد.");return;}
    const requestId=++ledgerRequest.current;
    const qs=new URLSearchParams(Object.fromEntries(Object.entries(filt).filter(([,v])=>v))).toString();
    setReportLoading(true);setError("");try{const d=await db.invLedger(qs?("?"+qs):"");if(requestId===ledgerRequest.current)setLedger(d.items||[]);}catch(e){if(requestId===ledgerRequest.current){setLedger(null);setError(e.message||"دریافت گزارش اقلام ناموفق بود.");}}finally{if(requestId===ledgerRequest.current)setReportLoading(false);}
  };
  useEffect(()=>{ if(tab==="report") loadLedger(); },[tab]);
  const exportUrl=()=>{ const qs=new URLSearchParams(Object.fromEntries(Object.entries(filt).filter(([,v])=>v))).toString(); return db.invExportUrl(qs?("?"+qs):""); };
  return(<div className="admin-workspace-page admin-form-page inventory-workspace">
    <div className="workspace-section-heading"><div><span>مدیریت تجهیزات</span><h3>اقلام تحویلی و واگذاری‌ها</h3><p>ثبت واگذاری، مدیریت انواع اقلام و گزارش تحویل‌های تأییدشده</p></div></div>
    {error&&<p className="workspace-inline-error" role="alert">{error}</p>}
    {notice&&<p role="status" style={{background:"var(--brand-soft)",borderRadius:10,padding:12}}>{notice}</p>}
    <div className="row page-switcher" role="tablist" aria-label="بخش‌های اقلام تحویلی" style={{gap:8,marginBottom:14}}>
      {[["assign","واگذاری اقلام"],["types","انواع اقلام"],["report","گزارش و خروجی اکسل"]].map(([k,l])=>
        <button key={k} type="button" role="tab" aria-selected={tab===k} className={"btn "+(tab===k?"p":"g")} onClick={()=>setTab(k)}>{l}</button>)}
    </div>

    {tab==="assign" && <div className="panel">
      <h3>واگذاری اقلام به یک شخص</h3>
      <p style={{fontSize:12.5,color:"var(--muted)",marginBottom:10}}>پس از واگذاری، قلم به‌صورت «در انتظار تأیید» برای همان شخص نمایش داده می‌شود و تا زمانی‌که او در برنامه دریافت را تأیید نکند، به موجودی‌اش اضافه نمی‌شود. آن شخص نیز می‌تواند بعداً بخشی از موجودیِ تأییدشدهٔ خود را به دیگران تحویل دهد.</p>
      <div className="grid2" style={{gap:10}}>
        <div><label className="label">نوع قلم</label>
          <select className="input" value={assignForm.item_type_id} onChange={e=>setAssignForm({...assignForm,item_type_id:e.target.value})}>
            <option value="">— انتخاب کنید —</option>
            {(types||[]).filter(t=>t.is_active).map(t=><option key={t.id} value={t.id}>{t.name}{t.unit?" ("+t.unit+")":""}</option>)}
          </select></div>
        <div><label className="label">تحویل‌گیرنده</label>
          <select className="input" value={assignForm.to_user_id} onChange={e=>setAssignForm({...assignForm,to_user_id:e.target.value})}>
            <option value="">— انتخاب کنید —</option>
            {users.map(u2=><option key={u2.id} value={u2.id}>{u2.first_name} {u2.last_name}{u2.role_title?" — "+u2.role_title:""}</option>)}
          </select></div>
        <div><label className="label" htmlFor="inventory-quantity">تعداد</label><input id="inventory-quantity" className="input" type="number" min="1" step="1" inputMode="numeric" value={assignForm.quantity} onChange={e=>setAssignForm({...assignForm,quantity:e.target.value})}/></div>
        <div><label className="label">توضیح (اختیاری)</label><input className="input" value={assignForm.note} onChange={e=>setAssignForm({...assignForm,note:e.target.value})}/></div>
      </div>
      <label className="row" style={{gap:8,marginTop:10}}><input type="checkbox" checked={assignForm.transferable} onChange={e=>setAssignForm({...assignForm,transferable:e.target.checked})}/>گیرنده اجازه داشته باشد این قلم را به شخص دیگری هم منتقل کند</label>
      <button className="btn p" style={{marginTop:12}} disabled={busy} onClick={doAssign}>{busy?"در حال ثبت…":"ثبت واگذاری"}</button>
    </div>}

    {tab==="types" && <div className="panel">
      <h3>انواع اقلام</h3>
      {!typeForm && <button className="btn p" onClick={()=>setTypeForm({name:"",unit:""})}>+ افزودن نوع قلم</button>}
      {typeForm && <div className="card-p" style={{marginTop:10}}>
        <div className="row" style={{gap:8,flexWrap:"wrap"}}>
          <div style={{flex:1,minWidth:160}}><label className="label">نام قلم</label><input className="input" value={typeForm.name} onChange={e=>setTypeForm({...typeForm,name:e.target.value})} placeholder="مثلاً بی‌سیم"/></div>
          <div style={{width:120}}><label className="label">واحد (اختیاری)</label><input className="input" value={typeForm.unit||""} onChange={e=>setTypeForm({...typeForm,unit:e.target.value})} placeholder="عدد"/></div>
        </div>
        <div className="row" style={{gap:8,marginTop:10}}>
          <button className="btn p" disabled={busy} onClick={saveType}>{busy?"در حال ذخیره…":typeForm.id?"ذخیرهٔ تغییرات":"افزودن"}</button>
          <button className="btn g" onClick={()=>setTypeForm(null)}>انصراف</button>
        </div>
      </div>}
      <div className="table-wrap" style={{marginTop:14}} role="region" aria-label="فهرست انواع اقلام" tabIndex={0}><table style={{fontSize:12.5,minWidth:460}}><thead><tr><th>نام</th><th>واحد</th><th>فعال</th><th>عملیات</th></tr></thead><tbody>
        {(types||[]).length===0?<tr><td colSpan="4" className="muted">نوع قلمی تعریف نشده است.</td></tr>:
         (types||[]).map(t=>(<tr key={t.id}>
          <td><b>{t.name}</b></td><td>{t.unit||"—"}</td>
          <td><input type="checkbox" checked={!!t.is_active} onChange={()=>toggleType(t)}/></td>
          <td><button className="btn g" onClick={()=>setTypeForm({...t})}>ویرایش</button></td>
        </tr>))}
      </tbody></table></div>
    </div>}

    {tab==="report" && <div className="panel">
      <h3>گزارش تحویل‌های تأییدشده</h3>
      <div className="row" style={{gap:8,marginBottom:10,flexWrap:"wrap"}}>
        <select className="input" aria-label="فیلتر نوع قلم" style={{maxWidth:200}} value={filt.item_type_id} onChange={e=>setFilt({...filt,item_type_id:e.target.value})}>
          <option value="">همهٔ اقلام</option>
          {(types||[]).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <label style={{display:"grid",gap:4}}>از تاریخ<input className="input" type="date" value={filt.from} onChange={e=>setFilt({...filt,from:e.target.value})} style={{maxWidth:150}}/></label>
        <label style={{display:"grid",gap:4}}>تا تاریخ<input className="input" type="date" value={filt.to} onChange={e=>setFilt({...filt,to:e.target.value})} style={{maxWidth:150}}/></label>
        <button className="btn p" disabled={reportLoading} onClick={loadLedger}>{reportLoading?"در حال دریافت…":"نمایش گزارش"}</button>
        <button className="btn g" onClick={async()=>{ try{ const res=await fetch(exportUrl(),{headers:tok()}); if(!res.ok)throw new Error("خطا در دریافت خروجی"); const blob=await res.blob(); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="گزارش_اقلام_تحویلی.xlsx"; a.click(); }catch(e){alert(e.message||"خطا");} }}>⤓ خروجی اکسل (با امضا)</button>
      </div>
      <div className="table-wrap" role="region" aria-label="گزارش اقلام تحویلی" tabIndex={0}><table style={{fontSize:12.5,minWidth:820}}><thead><tr><th>قلم</th><th>تعداد</th><th>تحویل‌دهنده</th><th>تحویل‌گیرنده</th><th>قابل انتقال مجدد</th><th>تاریخ تأیید</th></tr></thead><tbody>
        {ledger===null?<tr><td colSpan="6" className="muted">{reportLoading?"در حال بارگذاری…":error?"بارگذاری ناموفق بود؛ دوباره تلاش کنید.":"برای دریافت گزارش، دکمه نمایش را بزنید."}</td></tr>:
         ledger.length===0?<tr><td colSpan="6" className="muted">موردی یافت نشد.</td></tr>:
         ledger.map(r=>(<tr key={r.id}>
          <td>{r.item_name}</td><td>{r.quantity}{r.unit?" "+r.unit:""}</td>
          <td>{r.from_name||"مدیر سامانه"}</td><td>{r.to_name}</td><td>{r.transferable?"بله":"خیر"}</td><td>{r.confirmed_at_fa||r.confirmed_at}</td>
        </tr>))}
      </tbody></table></div>
    </div>}
  </div>);
}

function StringListEditor({value,onChange,placeholder}){
  const [txt,setTxt]=React.useState("");
  const arr=Array.isArray(value)?value:[];
  const add=()=>{ const t=txt.trim(); if(!t)return; if(arr.includes(t)){setTxt("");return;} onChange([...arr,t]); setTxt(""); };
  const del=(i)=>onChange(arr.filter((_,j)=>j!==i));
  return(<div>
    <div className="row" style={{gap:8}}>
      <input className="input" style={{flex:1}} value={txt} onChange={e=>setTxt(e.target.value)} placeholder={placeholder||"مورد جدید"} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();add();}}}/>
      <button className="btn g" onClick={add}>+ افزودن</button>
    </div>
    <div style={{display:"flex",flexWrap:"wrap",gap:6,marginTop:8}}>
      {arr.map((it,i)=><span key={i} style={{background:"#eef2f6",borderRadius:14,padding:"5px 10px",fontSize:13,display:"inline-flex",alignItems:"center",gap:6}}>{it}<button type="button" aria-label={"حذف "+it} title={"حذف "+it} style={{cursor:"pointer",color:"#b42340",background:"transparent",border:0,fontWeight:700,minWidth:28,minHeight:28}} onClick={()=>del(i)}>×</button></span>)}
      {arr.length===0&&<span style={{color:"var(--muted)",fontSize:12}}>موردی اضافه نشده است.</span>}
    </div>
  </div>);
}

function OrgBrandingSettings({v,set,save}){
  const orgRef=React.useRef(); const siteRef=React.useRef();
  const pickLogo=(key,e)=>{ const f=e.target.files&&e.target.files[0]; if(!f)return;
    if(!/^image\/(png|jpeg|webp|svg\+xml|gif)$/i.test(f.type||"")){ alert("فقط فایل تصویر مجاز است."); return; }
    if(f.size>700*1024){ alert("حجم لوگو باید کمتر از ۷۰۰ کیلوبایت باشد."); return; }
    const r=new FileReader(); r.onload=()=>set(key,r.result); r.readAsDataURL(f); };
  const LogoPicker=({keyName,label,refObj})=><div style={{marginTop:10}}><label className="label">{label}</label>
    <div className="row" style={{gap:12,alignItems:"center",marginTop:4}}>
      {v[keyName]? <img src={v[keyName]} alt="لوگو" style={{height:64,width:64,objectFit:"contain",border:"1px solid var(--line)",borderRadius:10,background:"#fff",padding:4}}/> : <div style={{height:64,width:64,border:"1px dashed var(--line)",borderRadius:10,display:"grid",placeItems:"center",color:"var(--muted)",fontSize:11}}>بدون لوگو</div>}
      <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif" ref={refObj} style={{display:"none"}} onChange={e=>pickLogo(keyName,e)}/>
      <button className="btn g" onClick={()=>refObj.current&&refObj.current.click()}>انتخاب لوگو</button>
      {v[keyName]&&<button className="btn g" onClick={()=>set(keyName,"")}>حذف لوگو</button>}
    </div></div>;
  return(<div>
    <p style={{fontSize:13,color:"var(--muted)",marginBottom:10}}>عنوان و لوگوی سایت در صفحه ورود، سایدبار، عنوان مرورگر و همچنین سربرگ چاپ گزارش‌ها استفاده می‌شود.</p>
    <label className="label">عنوان سایت</label>
    <input className="input" value={v.site_title||v.org_title||""} onChange={e=>set("site_title",e.target.value)} placeholder="مثلاً سامانه مدیریت و نظارت تاکسیرانی"/>
    <label className="label" style={{marginTop:10}}>عنوان اداره برای چاپ</label>
    <input className="input" value={v.org_title||""} onChange={e=>set("org_title",e.target.value)} placeholder="مثلاً سازمان مدیریت و نظارت بر تاکسیرانی شهر مشهد"/>
    <LogoPicker keyName="site_logo" label="لوگوی سایت و صفحه ورود" refObj={siteRef}/>
    <LogoPicker keyName="org_logo" label="لوگوی سربرگ چاپ و خروجی‌ها" refObj={orgRef}/>
    <button className="btn p" style={{marginTop:12}} onClick={save}>ذخیرهٔ لوگو و عنوان</button>
  </div>);
}

// پشتیبان‌گیری، بازیابی و پاکسازی دیتابیس
// ویرایشگر بازه‌های ساعتی به فرمت [{from:"HH:MM", to:"HH:MM"}]
function HoursRangeEditor({value,onChange}){
  const list=Array.isArray(value)?value:[];
  const [from,setFrom]=React.useState("08:00"); const [to,setTo]=React.useState("14:00");
  const add=()=>{ if(!/^\d{1,2}:\d{2}$/.test(from)||!/^\d{1,2}:\d{2}$/.test(to)){alert("ساعت را به شکل 08:00 وارد کنید");return;} onChange([...list,{from,to}]); };
  const del=(i)=>{ onChange(list.filter((_,j)=>j!==i)); };
  return(<div>
    <div className="chiprow" style={{margin:"6px 0",display:"flex",flexWrap:"wrap",gap:6}}>
      {list.length?list.map((h,i)=><span key={i} className="chip" style={{background:"var(--brand-soft)",borderRadius:8,padding:"3px 9px"}}>{h.from} تا {h.to} <b style={{cursor:"pointer",color:"var(--danger)"}} onClick={()=>del(i)}>×</b></span>):<span className="muted" style={{fontSize:12}}>بازه‌ای تعریف نشده (همهٔ ساعات).</span>}
    </div>
    <div className="row" style={{gap:8,alignItems:"center",flexWrap:"wrap"}}>
      <span className="label">از</span><input className="input" style={{maxWidth:90}} placeholder="08:00" value={from} onChange={e=>setFrom(e.target.value)}/>
      <span className="label">تا</span><input className="input" style={{maxWidth:90}} placeholder="14:00" value={to} onChange={e=>setTo(e.target.value)}/>
      <button className="btn g" onClick={add}>+ افزودن بازه</button>
    </div>
  </div>);
}

function BackupSettings(){
  const [busy,setBusy]=useState("");
  const [restoreResult,setRestoreResult]=useState(null);
  const [purgeKinds,setPurgeKinds]=useState([]);
  const [purgeConfirm,setPurgeConfirm]=useState("");
  const [purgeResult,setPurgeResult]=useState(null);
  const [migResult,setMigResult]=useState(null);
  // مهاجرت تصاویر قدیمی از دیتابیس به فایل فیزیکی (دسته‌ای تا تمام شود)
  const runMigration=async()=>{
    setBusy("migrate"); setMigResult(null);
    let totalMig=0, rounds=0, failed=0, skipped=0, bytes=0, cursors={};
    try{
      const preview=await SEND("POST","/admin/migrate-images",{limit:10,apply:false});
      if(!preview.ok)throw new Error("پیش‌نمایش مهاجرت ناموفق بود؛ وضعیت پاکسازی یا دیتابیس را بررسی کنید.");
      const eligible=Object.values(preview.report||{}).reduce((n,r)=>n+(r?.eligible||0),0);
      const previewBytes=Object.values(preview.report||{}).reduce((n,r)=>n+(r?.source_bytes||0),0);
      if(!confirm("پیش‌نمایش دسته اول: "+fa(eligible)+" تصویر معتبر و "+fa(Math.round(previewBytes/1024))+" کیلوبایت داده. تصاویر پس از تأیید ذخیره فایل JPG منتقل می‌شوند؛ فایل‌های نامعتبر، اسناد و تصاویر منقضی حفظ می‌شوند. اجرای مهاجرت را تأیید می‌کنید؟"))return;
      let more=true;
      while(more && rounds<100){
        const d=await SEND("POST","/admin/migrate-images",{limit:10,apply:true,cursors});
        if(!d.ok)throw new Error("مهاجرت متوقف شد؛ تصاویر تأییدنشده در دیتابیس حفظ شده‌اند.");
        rounds++; totalMig+=Number(d.migrated||0);bytes+=Number(d.source_bytes_cleared||0);
        for(const r of Object.values(d.report||{})){failed+=Number(r?.failed||0);skipped+=Number(r?.skipped||0);}
        more=!!d.more;
        if(more&&JSON.stringify(cursors)===JSON.stringify(d.cursors||{}))throw new Error("مهاجرت پیشرفتی نداشت؛ برای جلوگیری از درخواست تکراری متوقف شد.");
        cursors=d.cursors||{};
        setMigResult({running:true,total:totalMig,rounds,failed,skipped,bytes});
        if(more)await new Promise(resolve=>setTimeout(resolve,750));
      }
      setMigResult({running:false,total:totalMig,rounds,failed,skipped,bytes,done:!more});
    }catch(e){ setMigResult({running:false,error:e.message,total:totalMig,failed,skipped,bytes}); } finally{ setBusy(""); }
  };
  const PURGE_OPTIONS=[
    ["reports","گزارش‌ها و گردش آن‌ها"],["notices","تذکرها"],["checklists","چک‌لیست‌ها"],
    ["attendance","حضور رانندگان و نیروها"],["presence","صحت‌سنجی حضور"],["covert","نظارت"],
    ["official_visits","حضور مسئولین"],["messages","پیام‌ها"],["outages","قطعی سیستم نوبت‌دهی"],
    ["requests","درخواست‌ها (مرخصی/ماموریت)"],["sms_log","تاریخچهٔ پیامک"],["locations","ردیابی موقعیت"],
    ["forms","پاسخ فرم‌ها"],["all_images","فقط خالی‌کردن همهٔ تصاویر (بدون حذف رکورد)"],
  ];
  const download=(light)=>{ setBusy(light?"backup-light":"backup");
    const url=API_BASE+"/admin/backup"+(light?"?light=1&":"?")+"token="+encodeURIComponent(localStorage.token||"");
    const a=document.createElement("a"); a.href=url; a.download=""; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>setBusy(""),2000);
  };
  const downloadJson=(light)=>{ setBusy(light?"json-light":"json");
    const url=API_BASE+"/admin/backup-json"+(light?"?light=1&":"?")+"token="+encodeURIComponent(localStorage.token||"");
    const a=document.createElement("a"); a.href=url; a.download=""; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>setBusy(""),2000);
  };
  const doRestore=async(input)=>{ const file=input.files[0]; if(!file)return;
    if(!confirm("⚠ هشدار جدی: بازیابی، داده‌های فعلی را با محتوای فایل بکاپ جایگزین می‌کند و این عمل برگشت‌ناپذیر است. آیا مطمئن هستید؟"))return;
    setBusy("restore"); setRestoreResult(null);
    try{ const fd=new FormData(); fd.append("file",file);
      const r=await fetch(API_BASE+"/admin/restore",{method:"POST",headers:tok(),body:fd});
      const d=await r.json(); if(!r.ok)throw new Error(d.error||"خطا در بازیابی");
      setRestoreResult({ok:true,executed:d.executed,errors:d.errors||[]});
    }catch(e){ setRestoreResult({ok:false,error:e.message}); } finally{ setBusy(""); input.value=""; }
  };
  const toggleKind=(k)=>{ setPurgeKinds(ks=>ks.includes(k)?ks.filter(x=>x!==k):[...ks,k]); };
  const doPurge=async()=>{
    if(!purgeKinds.length)return alert("حداقل یک مورد را برای پاکسازی انتخاب کنید.");
    if(purgeConfirm!=="پاکسازی")return alert("برای تأیید، کلمهٔ «پاکسازی» را دقیقاً در کادر بنویسید.");
    if(!confirm("⚠ هشدار جدی: داده‌های انتخاب‌شده برای همیشه حذف می‌شوند و قابل بازگشت نیستند. قبل از ادامه حتماً بکاپ بگیرید. ادامه می‌دهید؟"))return;
    setBusy("purge"); setPurgeResult(null);
    try{ const d=await SEND("POST","/admin/purge",{kinds:purgeKinds,confirm:purgeConfirm});
      setPurgeResult({ok:true,report:d.report||{}}); setPurgeKinds([]); setPurgeConfirm("");
    }catch(e){ setPurgeResult({ok:false,error:e.message}); } finally{ setBusy(""); }
  };
  return(<div>
    {/* بکاپ */}
    <div style={{marginBottom:20}}>
      <h4 style={{margin:"0 0 8px"}}>۱) تهیهٔ نسخهٔ پشتیبان</h4>
      <p style={{fontSize:13,color:"var(--muted)",marginBottom:10}}>یک فایل SQL از کل دیتابیس دانلود می‌شود. نسخهٔ «سبک» بدون تصاویر است (حجم کمتر، مناسب پشتیبان‌گیری مرتب).</p>
      <div className="row" style={{gap:10,flexWrap:"wrap"}}>
        <button className="btn p" disabled={!!busy} onClick={()=>download(false)}>{busy==="backup"?"در حال آماده‌سازی…":"⤓ دانلود بکاپ کامل"}</button>
        <button className="btn g" disabled={!!busy} onClick={()=>download(true)}>{busy==="backup-light"?"در حال آماده‌سازی…":"⤓ دانلود بکاپ سبک (بدون تصاویر)"}</button>
      </div>
      <p style={{fontSize:12,color:"var(--muted)",marginTop:8}}>💡 از این پس چون تصاویر روی هاست (پوشهٔ uploads) ذخیره می‌شوند، برای پشتیبان کامل، علاوه بر این فایل، از پوشهٔ public/uploads هم در هاست بکاپ بگیرید.</p>
    </div>

    {/* بکاپ JSON + نرم‌افزار ویندوزی آفلاین */}
    <div style={{marginBottom:20,padding:14,background:"#0f1a2e",borderRadius:10,border:"1px solid #1e3a5f"}}>
      <h4 style={{margin:"0 0 8px"}}>🖥 نرم‌افزار پشتیبان و مرور آفلاین (ویندوز)</h4>
      <p style={{fontSize:13,color:"var(--muted)",marginBottom:10}}>برای نگهداری ماهانهٔ کل اطلاعات سامانه و استفادهٔ آفلاین روی ویندوز، یک نرم‌افزار پایتونی فراهم شده است. این نرم‌افزار کل دیتابیس را به‌صورت JSON دریافت و در یک پایگاه‌دادهٔ محلی (SQLite) ایمپورت می‌کند و امکان مرور همهٔ داده‌ها (پرسنل، خطوط، گزارش‌ها، چک‌لیست‌ها، ترددها، تصاویر و …) را به‌صورت آفلاین می‌دهد.</p>
      <div className="row" style={{gap:10,flexWrap:"wrap"}}>
        <button className="btn p" disabled={!!busy} onClick={()=>downloadJson(false)}>{busy==="json"?"در حال آماده‌سازی…":"⤓ دانلود بکاپ JSON کامل"}</button>
        <button className="btn g" disabled={!!busy} onClick={()=>downloadJson(true)}>{busy==="json-light"?"در حال آماده‌سازی…":"⤓ دانلود JSON سبک (بدون تصاویر)"}</button>
      </div>
      <p style={{fontSize:12,color:"var(--muted)",marginTop:10,lineHeight:1.9}}>
        <b>راه‌اندازی نرم‌افزار ویندوزی:</b> پوشهٔ <code>windows-backup-app</code> (همراه فایل‌های سامانه) شامل برنامهٔ <code>taxi_backup.py</code> است.<br/>
        ۱) پایتون را نصب کنید و دستور <code>pip install requests</code> را اجرا کنید.<br/>
        ۲) برنامه را با <code>python taxi_backup.py</code> اجرا کنید (یا با <code>build_exe.bat</code> یک فایل اجرایی EXE بسازید).<br/>
        ۳) در برنامه، آدرس سرور و توکن ادمین را وارد کرده و «دریافت پشتیبان» را بزنید.<br/>
        نرم‌افزار به‌صورت خودکار از همین endpointها (<code>/admin/backup-json</code> و تصاویر) استفاده می‌کند و همه‌چیز را آفلاین در دسترس قرار می‌دهد.
      </p>
    </div>
    {/* تبدیل تصاویر قدیمی */}
    <div style={{marginBottom:20,paddingTop:16,borderTop:"1px solid var(--line)"}}>
      <h4 style={{margin:"0 0 8px"}}>۲) تبدیل تصاویر موجود (base64) به فایل فیزیکی</h4>
      <p style={{fontSize:13,color:"var(--muted)",marginBottom:10}}>تصاویری که از قبل به‌صورت base64 داخل دیتابیس ذخیره شده‌اند را به فایل فشردهٔ فیزیکی روی هاست منتقل می‌کند. این کار حجم دیتابیس را کم می‌کند. عملیات در چند دسته انجام می‌شود و ممکن است چند دقیقه طول بکشد.</p>
      <button className="btn p" disabled={!!busy} onClick={runMigration}>{busy==="migrate"?"در حال تبدیل…":"🖼 تبدیل تصاویر موجود به فایل"}</button>
      {migResult&&<div className="card" style={{marginTop:10}}>
        {migResult.error?<p style={{color:"var(--danger)"}}>خطا: {migResult.error} (تا این لحظه {fa(migResult.total||0)} تصویر منتقل شد)</p>
         :migResult.running?<p style={{color:"var(--muted)"}}>در حال انتقال… تا کنون {fa(migResult.total)} تصویر (دور {fa(migResult.rounds)})</p>
         :<p style={{color:"var(--brand)"}}>{migResult.done?"پویش تصاویر واجد شرایط پایان یافت.":"سقف اجرای این نوبت رسید؛ برای ادامه دوباره اجرا کنید."} {fa(migResult.total)} تصویر منتقل شد؛ {fa(migResult.failed||0)} تصویر نامعتبر یا ذخیره‌نشده و {fa(migResult.skipped||0)} مورد تعویقی. حجم داده حذف‌شده از ستون‌ها: {fa(Math.round((migResult.bytes||0)/1024))} کیلوبایت.</p>}
      </div>}
    </div>
    {/* بازیابی */}
    <div style={{marginBottom:20,paddingTop:16,borderTop:"1px solid var(--line)"}}>
      <h4 style={{margin:"0 0 8px"}}>۳) بازیابی از فایل پشتیبان</h4>
      <div style={{background:"#fdeef0",border:"1px solid #f5c2c7",borderRadius:10,padding:12,marginBottom:10}}>
        <p style={{fontSize:13,color:"#a12d3b",margin:0}}>⚠ بازیابی، داده‌های فعلی را با محتوای فایل جایگزین می‌کند و برگشت‌ناپذیر است. قبل از بازیابی حتماً یک بکاپ از وضعیت فعلی بگیرید.</p>
      </div>
      <div className="row" style={{gap:10,alignItems:"center"}}>
        <input type="file" accept=".sql" id="restoreFile" style={{fontSize:12}} disabled={!!busy}/>
        <button className="btn p" disabled={!!busy} onClick={()=>doRestore(document.getElementById("restoreFile"))}>{busy==="restore"?"در حال بازیابی…":"بازیابی"}</button>
      </div>
      {restoreResult&&<div className="card" style={{marginTop:10}}>
        {restoreResult.ok?<div><p style={{color:"var(--brand)"}}>✅ بازیابی انجام شد. {fa(restoreResult.executed)} دستور اجرا شد.</p>
          {restoreResult.errors.length>0&&<div style={{marginTop:6}}><p className="muted" style={{fontSize:12}}>چند خطای جزئی (معمولاً قابل‌اغماض):</p>{restoreResult.errors.slice(0,5).map((e,i)=><div key={i} style={{fontSize:11,color:"var(--muted)"}}>{e}</div>)}</div>}</div>
        :<p style={{color:"var(--danger)"}}>خطا: {restoreResult.error}</p>}
      </div>}
    </div>
    {/* پاکسازی */}
    <div style={{paddingTop:16,borderTop:"1px solid var(--line)"}}>
      <h4 style={{margin:"0 0 8px"}}>۴) پاکسازی انتخابی داده‌ها</h4>
      <div style={{background:"#fdeef0",border:"1px solid #f5c2c7",borderRadius:10,padding:12,marginBottom:12}}>
        <p style={{fontSize:13,color:"#a12d3b",margin:0}}>⚠ موارد انتخاب‌شده برای همیشه حذف می‌شوند. این عمل برگشت‌ناپذیر است. حتماً قبل از پاکسازی بکاپ بگیرید.</p>
      </div>
      <div style={{display:"flex",flexWrap:"wrap",gap:8,marginBottom:12}}>
        {PURGE_OPTIONS.map(([k,t])=>{ const on=purgeKinds.includes(k); return(
          <label key={k} style={{display:"inline-flex",alignItems:"center",gap:6,fontSize:12.5,background:on?"#fde7ea":"#f4f6f9",border:"1px solid "+(on?"#e89aa6":"var(--line)"),borderRadius:8,padding:"6px 11px",cursor:"pointer"}}>
            <input type="checkbox" checked={on} onChange={()=>toggleKind(k)} style={{margin:0}}/>{t}</label>); })}
      </div>
      <div className="row" style={{gap:10,alignItems:"center",flexWrap:"wrap"}}>
        <span className="label">برای تأیید، کلمهٔ «پاکسازی» را بنویسید:</span>
        <input className="input" style={{maxWidth:160}} value={purgeConfirm} onChange={e=>setPurgeConfirm(e.target.value)} placeholder="پاکسازی"/>
        <button className="btn" style={{background:"#d63b54",color:"#fff"}} disabled={!!busy||purgeKinds.length===0||purgeConfirm!=="پاکسازی"} onClick={doPurge}>{busy==="purge"?"در حال پاکسازی…":"پاکسازی موارد انتخاب‌شده"}</button>
      </div>
      {purgeResult&&<div className="card" style={{marginTop:10}}>
        {purgeResult.ok?<div><p style={{color:"var(--brand)"}}>✅ پاکسازی انجام شد.</p>
          {Object.entries(purgeResult.report).map(([k,v])=><div key={k} style={{fontSize:12}}>{k}: {typeof v==="number"?fa(v)+" رکورد حذف شد":String(v)}</div>)}</div>
        :<p style={{color:"var(--danger)"}}>خطا: {purgeResult.error}</p>}
      </div>}
    </div>
  </div>);
}

function SmsLowCreditAlertSettings(){
  const [data,setData]=useState(null),[form,setForm]=useState(null),[q,setQ]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
  const lock=useRef(false);
  const load=async(reset=true)=>{
    if(lock.current)return;lock.current=true;setBusy(true);setError("");
    try{const d=await GET("/admin/sms/low-credit-alert",{ttl:0,timeoutMs:15000});
      if(!d?.config||!Array.isArray(d.users))throw new Error("پاسخ تنظیمات هشدار معتبر نیست.");
      setData(d);if(reset)setForm({...d.config,user_ids:(d.config.user_ids||[]).map(Number),threshold_toman:String(d.config.threshold_toman)});
    }catch(e){setError(e.message||"دریافت تنظیمات هشدار ناموفق بود");}finally{lock.current=false;setBusy(false);}
  };
  useEffect(()=>{load();},[]);
  const saved=async()=>{
    if(lock.current||!form)return;
    const threshold=Number(form.threshold_toman);
    if(!Number.isSafeInteger(threshold)||threshold<1||threshold>1000000000||!form.message.trim()||(form.enabled&&!form.user_ids.length)){
      setError("مبلغ، متن هشدار و حداقل یک گیرنده را بررسی کنید.");return;
    }
    lock.current=true;setBusy(true);setError("");setNotice("");
    try{
      const d=await SEND("PUT","/admin/sms/low-credit-alert",{...form,threshold_toman:threshold});
      if(!d?.config)throw new Error("ذخیره تنظیمات تأیید نشد.");
      setData(d);setForm({...d.config,user_ids:(d.config.user_ids||[]).map(Number),threshold_toman:String(d.config.threshold_toman)});
      setNotice("تنظیمات هشدار ذخیره شد.");window.KhatyarToast?.success("تنظیمات هشدار اعتبار پیامک ذخیره شد.");
    }catch(e){setError(e.message||"ذخیره تنظیمات هشدار ناموفق بود");window.KhatyarToast?.error?.(e.message||"ذخیره ناموفق بود");}
    finally{lock.current=false;setBusy(false);}
  };
  if(!form)return <div role={error?"alert":"status"}>{error||"در حال دریافت تنظیمات هشدار…"}{error&&<button type="button" className="btn g" onClick={()=>load()}>تلاش مجدد</button>}</div>;
  const set=(key,value)=>{setNotice("");setForm(prev=>({...prev,[key]:value}));};
  const toggle=id=>{const selected=form.user_ids.includes(id);if(!selected&&form.user_ids.length>=20)return;set("user_ids",selected?form.user_ids.filter(x=>x!==id):[...form.user_ids,id]);};
  const people=data.users||[],chosen=form.user_ids.map(id=>people.find(u=>u.id===id)||{id,name:"کاربر غیرفعال یا حذف‌شده"});
  const normalized=normalizePanelMenuText(q);
  const options=people.filter(u=>u.mobile&&normalizePanelMenuText(u.name+" "+u.mobile).includes(normalized));
  const state=data.state||{},result=state.last_result;
  const statusLabels={sent:"ارسال به وب‌سرویس پذیرفته شد",partial:"ارسال بخشی از هشدارها",fallback:"اعلان جایگزین ثبت شد",failed:"ارسال ناموفق",unknown:"وضعیت ارسال برخی پیامک‌ها نامشخص",claimed:"وضعیت ارسال در انتظار نتیجه یا نامشخص"};
  const reasonLabels={insufficient:"اعتبار برای خود پیامک هشدار کافی نبود",tariff_unavailable:"تعرفه معتبر پیامک در دسترس نبود",provider_credit_rejected:"وب‌سرویس پیامک به دلیل کمبود اعتبار ارسال را رد کرد"};
  const fmtTime=t=>t?new Date(Number(t)*1000).toLocaleString("fa-IR",{timeZone:"Asia/Tehran"}):"—";
  return <div dir="rtl">
    <p className="muted" style={{fontSize:12,lineHeight:1.9}}>در هر چرخه کاهش اعتبار فقط یک هشدار ارسال می‌شود؛ پس از افزایش اعتبار تا آستانه، چرخه دوباره فعال خواهد شد. بررسی از طریق صف فعلی و استعلام‌های موجود انجام می‌شود.</p>
    <fieldset disabled={busy} style={{border:0,padding:0,margin:0,minWidth:0}}>
      <label className="row" style={{gap:8,marginBottom:12}}><input type="checkbox" checked={!!form.enabled} onChange={e=>set("enabled",e.target.checked)}/><b>فعال‌سازی هشدار کمبود اعتبار پیامک</b></label>
      <label className="settings-field"><span>آستانه هشدار (تومان)</span>
        <input className="input" type="text" inputMode="numeric" dir="ltr" value={faPlain(form.threshold_toman)} onChange={e=>{const val=e.target.value.replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[,٬]/g,"");if(/^\d{0,10}$/.test(val))set("threshold_toman",val);}}/>
      </label>
      <label className="settings-field"><span>جستجوی گیرندگان هشدار</span><input type="search" className="input" placeholder="نام یا شماره همراه" value={q} onChange={e=>setQ(e.target.value)}/></label>
      <div role="group" aria-label="گیرندگان هشدار اعتبار" style={{border:"1px solid var(--line)",borderRadius:10,padding:10}}>
        <div className="row" style={{flexWrap:"wrap",gap:8,justifyContent:"space-between"}}><strong>{fa(form.user_ids.length)} گیرنده انتخاب شده</strong><button type="button" className="btn g" disabled={!form.user_ids.length} onClick={()=>set("user_ids",[])}>پاک‌کردن انتخاب</button></div>
        {!!chosen.length&&<div style={{display:"flex",flexWrap:"wrap",gap:6,margin:"8px 0"}}>{chosen.map(u=><button type="button" className="btn g" key={u.id} aria-label={"حذف "+u.name} onClick={()=>toggle(u.id)}>{u.name} ×</button>)}</div>}
        <div style={{maxHeight:210,overflowY:"auto",display:"grid",gap:6,marginTop:8}}>
          {options.map(u=><label key={u.id} className="row" style={{gap:8,flexWrap:"wrap",padding:"5px 0"}}><input type="checkbox" checked={form.user_ids.includes(u.id)} disabled={!form.user_ids.includes(u.id)&&form.user_ids.length>=20} onChange={()=>toggle(u.id)}/><span>{u.name}</span><small dir="ltr" className="muted">{faPlain(u.mobile)}</small></label>)}
          {!options.length&&<p className="muted">کاربر فعال دارای شماره همراه معتبر یافت نشد.</p>}
        </div>
        <small className="muted">حداکثر ۲۰ کاربر فعال دارای همراه معتبر</small>
      </div>
      <label className="settings-field" style={{marginTop:12}}><span>متن پیامک هشدار</span><textarea className="input" rows={3} maxLength={300} value={form.message} onChange={e=>set("message",e.target.value)}/><small className="muted">متغیرها: {"{threshold}"} آستانه و {"{balance}"} اعتبار فعلی، هر دو به تومان.</small></label>
      <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:10}}><button type="button" className="btn p" onClick={saved}>{busy?"در حال پردازش…":"ذخیره تنظیمات هشدار"}</button><button type="button" className="btn g" onClick={()=>load(false)}>تازه‌سازی وضعیت</button></div>
    </fieldset>
    {error&&<p role="alert" className="workspace-inline-error">{error}</p>}{notice&&<p role="status" style={{color:"var(--ok)"}}>{notice}</p>}
    <div style={{borderTop:"1px solid var(--line)",marginTop:14,paddingTop:12}} role="status" aria-live="polite">
      <div className="row" style={{flexWrap:"wrap",gap:8,justifyContent:"space-between"}}><b>آخرین وضعیت بررسی</b><span className={"badge "+(state.last_status==="ok"?(state.low?"b-no":"b-ok"):"")}>{state.last_status==="ok"?(state.low?"اعتبار پایین":"اعتبار کافی"):state.last_status==="unavailable"?"عدم دسترسی به اعتبار":"در انتظار بررسی"}</span></div>
      <p style={{margin:"8px 0"}}>آخرین اعتبار معتبر: <b>{state.balance_rial!==undefined?fa(Math.floor(state.balance_rial/10))+" تومان":"—"}</b></p>
      <small className="muted">زمان دریافت: {fmtTime(state.last_checked_at)}</small>
      {result&&<div style={{marginTop:10}}><b>آخرین هشدار: {statusLabels[result.status]||"نامشخص"}</b><p className="muted">{fmtTime(state.last_alert_at)} · {fa(result.accepted||0)} پیامک پذیرفته، {fa(result.failed||0)} ناموفق، {fa(result.unknown||0)} نامشخص، {fa(result.fallback||0)} اعلان جایگزین{result.skipped? "، "+fa(result.skipped)+" گیرنده غیرفعال":""}</p>{result.reason&&<small className="muted">{reasonLabels[result.reason]||""}</small>}</div>}
    </div>
  </div>;
}

function SmsCostPanel({v,set,save}){
  const [cap,setCap]=useState(null);
  const loadCap=()=>GET("/admin/sms/capacity",{ttl:0,timeoutMs:60000}).then(setCap).catch(()=>setCap({ok:false,status:"unavailable"}));
  useEffect(()=>{loadCap();},[]);
  return(<div>
    <p style={{fontSize:13,color:"var(--muted)",marginBottom:10}}>تعرفهٔ هر پارت پیامک را بر اساس پنل پیامک وارد کنید (ریال). بدون تعرفهٔ معتبر، ارسال پیامک از بخش ارسال امکان‌پذیر نیست.</p>
    <div className="row" style={{gap:12,flexWrap:"wrap",marginBottom:10}}>
      <div><label className="label">هزینهٔ هر پیامک فارسی</label>
        <input className="input" type="number" min="0" style={{maxWidth:160}} value={v.sms_cost_fa||0} onChange={e=>set("sms_cost_fa",parseInt(e.target.value)||0)}/></div>
      <div><label className="label">هزینهٔ هر پیامک انگلیسی</label>
        <input className="input" type="number" min="0" style={{maxWidth:160}} value={v.sms_cost_en||0} onChange={e=>set("sms_cost_en",parseInt(e.target.value)||0)}/></div>
    </div>
    <button className="btn p" onClick={()=>{save();setTimeout(loadCap,500);}}>ذخیره و محاسبه</button>
    {cap&&!cap.ok&&<p role="status" className="muted" style={{marginTop:12}}>{cap.status==="disabled"?"سرویس پیامک فعال نیست.":"دریافت اعتبار پنل پیامک ناموفق بود؛ دوباره تلاش کنید."}</p>}
    {cap?.ok&&<div style={{background:"var(--brand-soft)",borderRadius:10,padding:14,marginTop:14}}>
      <div style={{fontSize:14,marginBottom:8}}>مانده اعتبار پنل: <b>{fa(cap.credit)} ریال</b></div>
      <div className="row" style={{gap:20,flexWrap:"wrap"}}>
        <div style={{flex:1,minWidth:140,background:"#fff",borderRadius:8,padding:10,textAlign:"center"}}>
          <div style={{fontSize:12,color:"var(--muted)"}}>پیامک فارسی قابل ارسال</div>
          <div style={{fontSize:22,fontWeight:800,color:"var(--brand)"}}>{cap.count_fa!=null?fa(cap.count_fa.toLocaleString()):"—"}</div>
          <div style={{fontSize:11,color:"var(--muted)"}}>{cap.cost_fa>0?`هر کدام ${fa(cap.cost_fa)} ریال`:"هزینه تنظیم نشده"}</div>
        </div>
        <div style={{flex:1,minWidth:140,background:"#fff",borderRadius:8,padding:10,textAlign:"center"}}>
          <div style={{fontSize:12,color:"var(--muted)"}}>پیامک انگلیسی قابل ارسال</div>
          <div style={{fontSize:22,fontWeight:800,color:"var(--brand)"}}>{cap.count_en!=null?fa(cap.count_en.toLocaleString()):"—"}</div>
          <div style={{fontSize:11,color:"var(--muted)"}}>{cap.cost_en>0?`هر کدام ${fa(cap.cost_en)} ریال`:"هزینه تنظیم نشده"}</div>
        </div>
      </div>
    </div>}
  </div>);
}

function SmsCreditAndLimit(){
  const [credit,setCredit]=useState(null); const [loading,setLoading]=useState(false);
  const [limit,setLimit]=useState(0); const [userLimits,setUserLimits]=useState([]);
  const [users,setUsers]=useState([]); const [usage,setUsage]=useState([]);
  const [busy,setBusy]=useState(false);
  const loadCredit=async()=>{ setLoading(true);
    try{ const r=await GET('/admin/sms/credit');
      if(r.ok){ const c=r.credit; const perSms=0.4; // تقریب هزینهٔ هر پیامک (ریال)
        setCredit({raw:c, perSms, approx: c&&perSms ? Math.floor(c/perSms) : null}); }
      else setCredit({err:r.error||"خطا"});
    }catch(e){setCredit({err:e.message}); } setLoading(false); };
  const loadData=async()=>{
    try{ const [lim,us,uu]=await Promise.all([GET('/admin/sms/limit'),GET('/admin/users?active=1'),GET('/admin/sms/usage').catch(()=>[])]);
      setLimit(lim.global_limit||0); setUsers(us||[]); setUsage(Array.isArray(uu)?uu:[]);
      // تنظیم‌های اختصاصی کاربران
      const ul={}; (us||[]).forEach(u=>{ ul[u.id]={user_id:u.id,limit:0}; }); setUserLimits(Object.values(ul));
    }catch(e){}
  };
  React.useEffect(()=>{ loadData(); },[]);
  const save=async()=>{ setBusy(true);
    try{ await SEND('POST','/admin/sms/limit',{global_limit:+limit,user_limits:userLimits.filter(x=>x.limit>0)});
      alert('ذخیره شد'); }catch(e){alert(e.message||'خطا');} setBusy(false); };
  const usageMap={}; usage.forEach(u=>{usageMap[u.sent_by]=+u.sent_today;});
  return(<div>
    {/* اعتبار */}
    <div style={{marginBottom:16,padding:12,background:"var(--brand-soft)",borderRadius:12}}>
      <div className="row" style={{gap:10,alignItems:"center",flexWrap:"wrap"}}>
        {credit?
          credit.err?<span style={{color:"var(--danger)"}}>{credit.err}</span>:
          <span style={{fontFamily:"bold"}}><b>{fa(Math.round(credit.raw||0))} ریال</b> اعتبار باقی‌مانده — تقریباً <b>{fa(credit.approx||0)} پیامک</b></span>
          :<span className="muted">برای نمایش اعتبار دکمه را بزنید</span>}
        <button className="btn p" onClick={loadCredit} disabled={loading}>{loading?"در حال دریافت…":"🔄 نمایش اعتبار فعلی"}</button>
      </div>
    </div>
    {/* محدودیت کلی */}
    <div style={{marginBottom:14}}>
      <label className="label">سقف ارسال روزانه برای همهٔ کاربران (۰ = بدون محدودیت):</label>
      <div className="row" style={{gap:8,marginTop:4}}>
        <input className="input" type="number" min="0" style={{maxWidth:120}} value={limit} onChange={e=>setLimit(+e.target.value||0)}/>
        <span className="muted" style={{fontSize:12}}>تعداد پیامک در روز — شامل همهٔ انواع ارسال (تذکر، فیش، ثبت‌نام و...)</span>
      </div>
    </div>
    {/* آمار ارسال امروز */}
    {usage.length>0&&<div style={{marginBottom:14}}>
      <label className="label">ارسال امروز:</label>
      <div className="row" style={{gap:8,flexWrap:"wrap",marginTop:6}}>
        {usage.map(u=><span key={u.sent_by} className="chip" style={{background:"#f0f4ff",borderRadius:8,padding:"4px 10px",fontSize:12}}>
          {u.first_name} {u.last_name}: {fa(u.sent_today)} پیامک</span>)}
      </div>
    </div>}
    {/* محدودیت اختصاصی کاربران */}
    {users.length>0&&<div style={{marginBottom:14}}>
      <label className="label">محدودیت اختصاصی هر کاربر (۰ = از محدودیت کلی پیروی کند):</label>
      <div style={{maxHeight:220,overflow:"auto",marginTop:8}}>
        {users.filter(u=>u.is_active).map(u=>{
          const ul=userLimits.find(x=>x.user_id===u.id)||{user_id:u.id,limit:0};
          return(<div key={u.id} className="row" style={{gap:8,marginBottom:8,alignItems:"center"}}>
            <input className="input" type="number" min="0" style={{maxWidth:90}} value={ul.limit} onChange={e=>{
              const v=+e.target.value||0;
              setUserLimits(ls=>ls.map(x=>x.user_id===u.id?{...x,limit:v}:x).concat(ls.find(x=>x.user_id===u.id)?[]:[{user_id:u.id,limit:v}]));
            }}/>
            <span style={{fontFamily:"inherit",fontSize:13}}>{u.first_name} {u.last_name} ({u.role_title||"—"})</span>
            {usageMap[u.id]>0&&<span className="muted" style={{fontSize:11}}>امروز: {fa(usageMap[u.id])}</span>}
          </div>);
        })}
      </div>
    </div>}
    <button className="btn p" disabled={busy} onClick={save}>{busy?"در حال ذخیره…":"ذخیرهٔ محدودیت‌ها"}</button>
  </div>);
}


function BaleNotificationEditor({v,set,save}){
  const sections=[['messages','پیام‌های عمومی'],['attendance','حضور و غیاب'],['presence_check','صحت‌سنجی حضور'],['report','گزارش‌ها'],['inbox_report','گزارش دریافتی'],['birthday','تولد'],['warnings','تذکرها'],['bills','قبوض و بدهی'],['driver','پیام راننده'],['user','پیام پرسنل'],['bale_form_submission','نتیجه فرم ربات'],['bale_welcome','خوش‌آمد'],['bale_help','راهنما'],['bale_menu','پیام منو']];
  const [section,setSection]=useState('messages'),[busy,setBusy]=useState(false);
  const rules=v.bale_notification_rules||{};
  const rule=rules[section]||{enabled:true,template:'{text}'};
  const update=patch=>set('bale_notification_rules',{...rules,[section]:{...rule,...patch}});
  const sample={'{text}':'عنوان اعلان نمونه\nمتن اصلی پیام سامانه برای این بخش.','{title}':'عنوان اعلان نمونه','{body}':'متن اصلی پیام سامانه برای این بخش.','{reference}':'۱۲۳۴'};
  const preview=String(rule.template||'{text}').replace(/\{(?:text|title|body|reference)\}/g,key=>sample[key]);
  const persist=async()=>{if(busy)return;setBusy(true);try{await save();}finally{setBusy(false);}};
  return <section aria-label="طراحی اعلان‌های بله" dir="rtl">
    <h4>ساختار پیام و اعلان هر بخش</h4>
    <p className="muted">متن اصلی هر رویداد از سامانه دریافت می‌شود. با افزودن عنوان سازمانی، جداکننده و راهنمای پیگیری، قالب آن را تنظیم کنید. پیش‌نمایش، پیامی ارسال نمی‌کند.</p>
    <button className="btn g" disabled={busy} onClick={()=>set('bale_notification_rules',Object.fromEntries(sections.map(([key,title])=>[key,rules[key]||{enabled:true,template:'خطیار | '+title+'\n──────────\n{text}\n──────────\nسامانه مدیریت و نظارت خطیار'}])))}>آماده‌سازی قالب سازمانی برای بخش‌ها</button>
    <div className="grid2">
      <div className="panel">
        <label className="label" htmlFor="bale-notification-section">بخش سامانه</label>
        <select id="bale-notification-section" className="input" value={section} onChange={e=>setSection(e.target.value)}>{sections.map(([key,title])=><option key={key} value={key}>{title}</option>)}</select>
        <label className="row" style={{gap:8,margin:'12px 0'}}><input type="checkbox" checked={rule.enabled!==false} onChange={e=>update({enabled:e.target.checked})}/>ارسال پیام این بخش فعال باشد</label>
        <label className="label" htmlFor="bale-notification-template">قالب پیام</label>
        <textarea id="bale-notification-template" className="input" rows={8} maxLength={3000} value={rule.template} onChange={e=>update({template:e.target.value})}/>
        <p className="muted">متغیر الزامی: <code dir="ltr">{'{text}'}</code> (متن کامل اصلی). متغیرهای اختیاری: <code dir="ltr">{'{title} / {body} / {reference}'}</code>. اولویت قالب: نوع رویداد، دسته اعلان، نوع مخاطب.</p>
        <button className="btn p" disabled={busy||!String(rule.template).includes('{text}')} onClick={persist}>{busy?'در حال ذخیره…':'ذخیره تنظیمات اعلان‌ها'}</button>
        <button className="btn g" disabled={busy} onClick={()=>update({enabled:true,template:'{text}'})}>بازگشت به متن اصلی</button>
      </div>
      <div className="panel"><h4>پیش‌نمایش پیام بله</h4><div role="status" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',lineHeight:2,padding:20,borderRadius:16,background:'#edf8f4',color:'#142033',border:'1px solid #b9daca'}}>{rule.enabled===false?'ارسال این بخش غیرفعال است.':preview}</div><p className="muted">گیرندگان، سطح دسترسی و محتوای اصلی رویداد با تغییر قالب عوض نمی‌شوند. پیام‌های پرداخت و اتصال حساب از قالب‌های عمومی مستقل‌اند.</p></div>
    </div>
  </section>;
}

function baleMoveMenu(items,sourceId,targetId){
  const from=items.findIndex(x=>String(x.id)===String(sourceId)),to=items.findIndex(x=>String(x.id)===String(targetId));
  if(from<0||to<0||from===to)return items;
  const moved=[...items];moved.splice(to,0,moved.splice(from,1)[0]);return moved.map((x,i)=>({...x,sort_order:i}));
}
function balePreviewText(template,data){
  return String(template||'').replace(/\{\{([a-z_]+)\}\}|\{([a-z_]+)\}/g,(token,a,b)=>Object.prototype.hasOwnProperty.call(data,a||b)?String(data[a||b]??''):token);
}
function BaleManagementCenter(){
  const [state,setState]=useState(null),[config,setConfig]=useState(null),[pane,setPane]=useState('status'),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[dirty,setDirty]=useState(false),[search,setSearch]=useState(''),[selected,setSelected]=useState(''),[previewParent,setPreviewParent]=useState(null),[roles,setRoles]=useState([]);
  const alive=useRef(true),lock=useRef(false),dragId=useRef(null),templateRef=useRef(null);
  const accept=data=>{if(!alive.current)return;setState(data);setConfig(data.draft?.config||data.published?.config||{});setDirty(false);};
  const load=async()=>{if(lock.current)return;lock.current=true;setBusy(true);setError('');try{accept(await GET('/admin/bale/management',{ttl:0}));}catch(e){if(alive.current)setError(e.message||'دریافت مرکز مدیریت ناموفق بود.');}finally{lock.current=false;if(alive.current)setBusy(false);}};
  useEffect(()=>{alive.current=true;load();db.roles().then(r=>{if(alive.current)setRoles(Array.isArray(r)?r:[]);}).catch(()=>{});return()=>{alive.current=false;};},[]);
  const update=patch=>{setConfig(old=>({...old,...patch}));setDirty(true);setNotice('');};
  const revision=state?.published?.revision||0;
  const mutate=async(action,body)=>{if(lock.current)return;lock.current=true;setBusy(true);setError('');setNotice('');try{const data=await SEND(action==='draft'?'PUT':'POST','/admin/bale/management/'+action,{...body,base_revision:revision,draft_revision:state?.draft_revision||0});if(alive.current){accept(data);setNotice(action==='draft'?'پیش‌نویس ذخیره شد؛ رفتار ربات هنوز تغییر نکرده است.':action==='publish'?'تنظیمات منتشر شد و برای پیام‌های بعدی ربات اعمال می‌شود.':'نسخه انتخابی بازیابی و منتشر شد.');}}catch(e){if(alive.current)setError(e.message||'عملیات انجام نشد.');}finally{lock.current=false;if(alive.current)setBusy(false);}};
  const menus=Array.isArray(config?.menus)?config.menus:[],commands=Array.isArray(config?.commands)?config.commands:[],templates=config?.templates||{},messages=config?.messages||{};
  const setMenus=value=>update({menus:value}),setCommands=value=>update({commands:value});
  const editMenu=(id,patch)=>setMenus(menus.map(x=>String(x.id)===String(id)?{...x,...patch}:x));
  const catalog=Array.isArray(state?.catalog?.templates)?state.catalog.templates:[];
  const templateTitles={attendance:'ورود، خروج و تردد',presence_check:'صحت‌سنجی حضور',leave:'مرخصی',request:'درخواست‌ها',warnings:'هشدارها و تذکرها',birthday:'تولد',messages:'پیام‌های عمومی',bale_welcome:'خوش‌آمدگویی',bale_help:'راهنما',bale_menu:'پیام منو',bale_profile:'اطلاعات حساب',bale_bind:'اتصال حساب',report:'گزارش جدید',report_forward:'ارجاع گزارش',report_reply:'پاسخ گزارش',report_cc:'رونوشت گزارش',report_rejected:'رد گزارش',inbox_report:'گزارش دریافتی',driver:'پیام راننده',user:'پیام پرسنل',bills:'قبوض و بدهی',bale_form_submission:'نتیجه فرم'};
  const options=[...catalog,...Object.keys(templates).filter(key=>!catalog.some(x=>x.key===key)).map(key=>({key,variables:state?.catalog?.variables||['text','title','body','reference'],default_template:'{text}'}))].map(x=>({...x,title:templateTitles[x.key]||x.title||x.key}));
  const entry=options.find(x=>x.key===selected)||options[0],rule=entry?(templates[entry.key]||{enabled:true,template:entry.default_template||'{text}'}):null;
  const editRule=patch=>update({templates:{...templates,[entry.key]:{...rule,...patch}}});
  const validatePreview=async()=>{if(lock.current||!entry)return;lock.current=true;setBusy(true);setError('');try{const r=await SEND('POST','/admin/bale/management/preview',{config,event:entry.key,data:sample});if(alive.current)setNotice(r.text===null?'ارسال این دسته غیرفعال است.':r.text);}catch(e){if(alive.current)setError(e.message||'قالب معتبر نیست.');}finally{lock.current=false;if(alive.current)setBusy(false);}};
  const sendOwnTest=async()=>{if(lock.current||!entry||!confirm('این پیام نمونه فقط به حساب بلهٔ متصل به حساب مدیریتی خود شما ارسال شود؟'))return;lock.current=true;setBusy(true);setError('');setNotice('');try{const r=await SEND('POST','/admin/bale/management/test',{config,event:entry.key,data:sample});if(alive.current)setNotice(r.skipped?'ارسال این دسته غیرفعال است؛ پیامی ارسال نشد.':'پیام آزمایشی به حساب بلهٔ متصل به حساب مدیریتی شما ارسال شد.');}catch(e){if(alive.current)setError(e.message||'ارسال آزمایشی انجام نشد.');}finally{lock.current=false;if(alive.current)setBusy(false);}};
  const sample={text:'ثبت حضور نمونه\nورود پرسنل با موفقیت ثبت شد.',title:'ثبت حضور نمونه',body:'ورود پرسنل با موفقیت ثبت شد.',reference:'۱۲۳۴',user_name:'کاربر نمونه',personnel_code:'۱۰۰۱',date:'۱۴۰۵/۰۹/۲۱',time:'۰۸:۰۰',station_name:'ایستگاه نمونه',shift_name:'شیفت صبح',entry_time:'۰۸:۰۰',exit_time:'۱۶:۰۰',delay_minutes:'۰',request_status:'تأیید شده',manager_name:'مدیر نمونه',description:'توضیحات نمونه'};
  const rolePicker=(value,onChange,label)=><fieldset style={{border:'1px solid var(--line)',borderRadius:8,padding:10}}><legend>{label}</legend><p className="muted">
... 766824 bytes omitted ...
equest.current;setStatusBusy(true);
    try{const res=await fetch(API_BASE+"/admin/shift-report/finalization?year="+year+"&month="+month,{headers:tok()});const data=await res.json();if(!res.ok)throw Error(data.error||data.message||"خطا در دریافت وضعیت");if(generation===finalRequest.current&&finalScope.current===scope)setFinalStatus({...data,period:scope});}
    catch(e){if(generation===finalRequest.current&&finalScope.current===scope)alert(e.message);}
    finally{if(generation===finalRequest.current&&finalScope.current===scope)setStatusBusy(false);}
  };
  const finalizeMonth=async()=>{
    if(finalLock.current||statusBusy)return;
    const year=jy,month=jm,scope=periodKey;
    if(!window.confirm("کارکرد "+J_MONTHS[month-1]+" "+year+" برای همیشه ثابت شود؟ این عملیات قابل بازگشت نیست."))return;
    finalLock.current=true;setFinalBusy(true);
    try{const res=await fetch(API_BASE+"/admin/shift-report/finalization",{method:"POST",headers:{"Content-Type":"application/json",...tok()},body:JSON.stringify({year,month})});const data=await res.json();if(!res.ok)throw Error(data.error||data.message||"نهایی‌سازی ناموفق بود");if(finalScope.current===scope){await loadFinalStatus(year,month);setRows(null);alert("کارکرد ماه نهایی شد.");}}
    catch(e){if(finalScope.current===scope)alert(e.message);}
    finally{finalLock.current=false;if(finalScope.current===scope)setFinalBusy(false);}
  };
  const hm=(m)=>faPlain(`${fa(Math.floor((m||0)/60))}:${String((m||0)%60).padStart(2,"0")}`);
  const metricCell=(r,key,value)=><button type="button" className="btn g" style={{font:"inherit",fontWeight:700,color:"inherit",textDecoration:"underline",textUnderlineOffset:3,padding:"3px 6px"}} title="مشاهده مبنا و ریز روزانه" onClick={()=>setMetricDetail({row:r,metric:key,year:jy,month:jm})}>{hm(value)}</button>;
    const run = async () => { const id=beginWork('در حال محاسبه کارکرد نیروها'); if(!id)return; const generation = ++monthlyRequest.current; const year = jy, month = jm; setBusy(true); setReportError(""); try {
        await new Promise(resolve=>setTimeout(resolve,0));
        const response=await fetch(API_BASE+'/admin/shift-report?year='+year+'&month='+month+'&forecast_remaining='+(forecastRemaining?1:0)+'&progress_id='+(id==="local"?"":id),{headers:tok()});
        const r=await response.json().catch(()=>({}));
        if(!response.ok)throw Error(r.error||r.message||'خطا در محاسبه کارکرد');
        if(!Array.isArray(r.rows))throw Error('پاسخ گزارش کارکرد معتبر نیست');
        if (generation === monthlyRequest.current)
            setRows(r.rows);
        reuseReport.current=r.reuse_token?{token:r.reuse_token,year,month,at:Date.now()}:null;
        endWork(true);
    }
    catch (e) {
        if (generation === monthlyRequest.current) {
            setRows(null);
            setReportError(e.message || "دریافت گزارش کارکرد ناموفق بود.");
            endWork();
        }
    }
    finally {
        if (generation === monthlyRequest.current)
            setBusy(false);
    } };
  const exportExcel=async()=>{ try{ const res=await fetch(`${API_BASE}/admin/shift-report/export?year=${jy}&month=${jm}&forecast_remaining=${forecastRemaining?1:0}`,{headers:tok()}); if(!res.ok)throw new Error("خطا"); const blob=await res.blob(); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=`کارکرد_${jy}_${jm}.xlsx`; a.click(); }catch(e){ alert(e.message); } };
  const [forecastRemaining,setForecastRemaining]=useState(true);
  const [includeSurplusInOvertime,setIncludeSurplusInOvertime]=useState(false);
    const exportOrganization = async () => { const id=beginWork('در حال ساخت فایل اکسل سازمان'); if(!id)return; setReportError(''); try {
        await new Promise(resolve=>setTimeout(resolve,0));
        const reuse=null,useReuse=false;
        const res = await fetch(`${API_BASE}/admin/shift-report/organization-export?year=${jy}&month=${jm}&forecast_remaining=${forecastRemaining ? 1 : 0}&include_surplus=${includeSurplusInOvertime ? 1 : 0}&progress_id=${id==="local"?"":id}&reuse_token=${useReuse?reuse.token:""}`, { headers: tok() });
        if (!res.ok) {
            const detail=await res.json().catch(()=>({}));
            throw Error(detail.error||detail.message||(res.status===403?"دسترسی مجاز نیست":"خطا در تولید فایل سازمان (HTTP "+res.status+")"));
        }
        const blob = await res.blob();
        if(blob.size<4 || new Uint8Array(await blob.slice(0,4).arrayBuffer()).join(",")!=="80,75,3,4")throw Error("فایل دریافت‌شده اکسل معتبر نیست");
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `کارکرد-سازمان-${jy}-${jm}.xlsx`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        endWork(true);
    }
    catch (e) {
        if(progressOp.current===id){setReportError(e.message || "خطا در تولید فایل سازمان");endWork();}
    } };
  return(<div className="admin-workspace-page monthly-work-report-page">
    {workProgress&&(typeof document==="undefined"||!document.getElementById("kh-work-progress"))&&<div role="dialog" aria-modal="true" aria-label={workProgress.title} style={{position:"fixed",inset:0,zIndex:2147483640,background:"rgba(0,0,0,.55)",display:"grid",placeItems:"center",padding:16}}><div style={{width:"min(420px,100%)",background:"var(--card,#fff)",color:"var(--text,#172033)",borderRadius:20,padding:24,textAlign:"center",fontFamily:"Vazirmatn,Tahoma"}}><h3>{workProgress.title}</h3><strong style={{fontSize:34,color:"#087f5b"}}>{workProgress.percent==null?"—":faPlain(workProgress.percent)+"٪"}</strong><progress max={100} value={workProgress.percent??undefined} style={{width:"100%",accentColor:"#087f5b"}}/><p role="status">{workProgress.stage}</p>{workProgress.total!=null&&<p>{faPlain(workProgress.done??0)} از {faPlain(workProgress.total)} نفر</p>}</div></div>}
    <style>{`.monthly-work-report-page .work-report-heading{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px}.monthly-work-report-page .work-report-heading h3{margin:0}.monthly-work-report-page .work-report-state{padding:22px;border:1px dashed var(--line);border-radius:14px;text-align:center;background:var(--card,#fff);line-height:1.9;margin-top:12px}.monthly-work-report-page .work-report-state[role=alert]{border:1px solid #e2b7b7;background:#fff5f4;color:#9e2727}.monthly-work-report-page .work-report-table-wrap{overflow:auto;max-height:65vh;border:1px solid var(--line);border-radius:12px}.monthly-work-report-page .work-report-table-wrap:focus-visible{outline:3px solid #0d7a5f;outline-offset:2px}.monthly-work-report-page .work-report-table{border-collapse:separate;border-spacing:0;font-size:12px;min-width:1580px;width:100%}.monthly-work-report-page .work-report-table th{position:sticky;top:0;z-index:2;background:#edf6f1;white-space:normal;line-height:1.6;border-bottom:2px solid #0d7a5f}.monthly-work-report-page .work-report-table td{white-space:nowrap}.monthly-work-report-page .work-report-table tbody tr:nth-child(even){background:rgba(13,122,95,.035)}.monthly-work-report-page .work-report-table tbody tr:hover{background:rgba(13,122,95,.09)}.monthly-work-report-page .work-report-table th:first-child,.monthly-work-report-page .work-report-table td:first-child{position:sticky;right:0;z-index:1;background:var(--card,#fff);min-width:175px}.monthly-work-report-page .work-report-table th:first-child{z-index:3;background:#edf6f1}.monthly-work-report-page .tabbar{display:flex;overflow-x:auto;gap:6px;padding-bottom:7px;scrollbar-width:thin}.monthly-work-report-page .tabbtn{white-space:nowrap;flex-shrink:0}`}</style>
    <div className="work-report-heading"><div><h3>گزارش‌های کارکرد نیروها</h3><p className="muted" style={{margin:"5px 0 0"}}>محاسبه و بررسی کارکرد، خروجی سازمان و نهایی‌سازی ماهانه</p></div>{rows&&<span className="muted" role="status">{fa(rows.length)} نفر · {J_MONTHS[jm-1]} {fa(jy)}</span>}</div>
    <div className="tabbar" role="tablist" aria-label="بخش‌های گزارش کارکرد" style={{marginBottom:12}}>{[["monthly","گزارش کارکرد ماهانه"],["organization","تولید گزارش کارکرد برای ارسال به سازمان"],["company-final","فایل نهایی شرکت"],["organization-reconcile","یکسان‌سازی کارکرد با دریافتی سازمان"],["rotation","محاسبه چرخش شیفت نیروها"],["finalize","نهایی کردن کارکرد نیروها"]].map(([key,label])=><button key={key} type="button" role="tab" aria-selected={reportTab===key} className={"tabbtn"+(reportTab===key?" on":"")} disabled={finalBusy||!!workProgress} onClick={()=>{setReportTab(key);if(key==="finalize")setFinalStatus(null);}}>{label}</button>)}</div>
    {reportTab==="organization-reconcile"?<OrganizationWorkReconciliation key={periodKey} year={jy} month={jm} onPeriodChange={selectReportPeriod}/>:reportTab==="company-final"?<CompanyWorkReport key={periodKey} year={jy} month={jm} onPeriodChange={selectReportPeriod}/>:reportTab==="rotation"?<ShiftRotationReport year={jy} month={jm} onPeriodChange={selectReportPeriod} disabled={finalBusy||!!workProgress}/>:reportTab==="finalize"?<div className="panel"><h4>نهایی کردن کارکرد نیروها</h4><p className="muted">پس از نهایی‌سازی، گزارش ماهانه و جزئیات تردد ذخیره شده و تغییر شیفت یا موتور محاسبات اعداد این ماه را تغییر نمی‌دهد.</p><div className="row" style={{gap:10,flexWrap:"wrap"}}><label>سال <input className="input" type="text" inputMode="numeric" dir="ltr" style={{textAlign:"center"}} value={yearDraft} disabled={finalBusy||!!workProgress} onChange={e=>changeReportYear(e.target.value)} onBlur={()=>{if(yearDraft.length!==4)setYearDraft(faPlain(jy));}}/></label><label>ماه <select className="input" value={jm} disabled={finalBusy||!!workProgress} onChange={e=>selectReportPeriod(jy,+e.target.value)}>{J_MONTHS.map((m,i)=><option key={i} value={i+1}>{m}</option>)}</select></label><button className="btn g" disabled={statusBusy||finalBusy} onClick={()=>loadFinalStatus()}>بررسی وضعیت</button><button className="btn p" disabled={finalBusy||statusBusy||(finalStatus?.period===periodKey&&finalStatus?.finalized)} onClick={finalizeMonth}>{finalBusy?"در حال ثبت…":"نهایی کردن کارکرد"}</button></div>{finalStatus?.period===periodKey&&<p>{finalStatus.finalized?"این ماه نهایی شده است. تاریخ: "+finalStatus.finalized_at:"این ماه هنوز نهایی نشده است."}</p>}</div>:reportTab==="organization"?<div className="panel">{reportError&&<div role="alert" className="work-report-state">{reportError}<button className="btn p" onClick={exportOrganization}>تلاش دوباره</button></div>}<h4>تولید گزارش کارکرد برای ارسال به سازمان</h4><p className="muted">اضافه‌کاری = اضافه‌کار + مأموریت − کسر کار؛ تعطیل‌کاری و جمعه‌کاری از کارکرد همان ماه استخراج می‌شوند. جزئیات محاسبات در یادداشت سلول‌های اکسل درج می‌شود.</p><div className="row" style={{gap:10,flexWrap:"wrap"}}><label>سال <input className="input" type="text" inputMode="numeric" dir="ltr" style={{textAlign:"center"}} value={yearDraft} disabled={finalBusy||!!workProgress} onChange={e=>changeReportYear(e.target.value)} onBlur={()=>{if(yearDraft.length!==4)setYearDraft(faPlain(jy));}}/></label><label>ماه <select className="input" value={jm} disabled={finalBusy||!!workProgress} onChange={e=>selectReportPeriod(jy,+e.target.value)}>{J_MONTHS.map((m,i)=><option key={i} value={i+1}>{m}</option>)}</select></label><label style={{display:"flex",alignItems:"center",gap:6}}><input type="checkbox" checked={forecastRemaining} disabled={!!workProgress} onChange={e=>{setForecastRemaining(e.target.checked);setRows(null);}}/> پیش‌بینی از امروز تا پایان ماه</label><label><input type="checkbox" checked={includeSurplusInOvertime} disabled={!!workProgress} onChange={e=>setIncludeSurplusInOvertime(e.target.checked)}/> لحاظ مازاد حضور در میانگین و مجموع اضافه‌کار</label><WorkTemplateControls key={periodKey} year={jy} month={jm} forecast={forecastRemaining} surplus={includeSurplusInOvertime} beginWork={beginWork} endWork={endWork} working={!!workProgress} legacyExport={exportOrganization}/></div></div>:<>
    <div className="row" style={{gap:8,marginBottom:12,flexWrap:"wrap",alignItems:"flex-end"}}>
      <div><label className="label">سال</label><input className="input" type="text" inputMode="numeric" dir="ltr" style={{maxWidth:100,textAlign:"center"}} value={yearDraft} disabled={finalBusy||!!workProgress} onChange={e=>changeReportYear(e.target.value)} onBlur={()=>{if(yearDraft.length!==4)setYearDraft(faPlain(jy));}}/></div>
      <div><label className="label">ماه</label><select className="input" style={{maxWidth:130}} value={jm} disabled={finalBusy||!!workProgress} onChange={e=>selectReportPeriod(jy,+e.target.value)}>{J_MONTHS.map((m,i)=><option key={i} value={i+1}>{m}</option>)}</select></div>
      <label style={{display:"flex",alignItems:"center",gap:6}}><input type="checkbox" checked={forecastRemaining} disabled={busy||!!workProgress} onChange={e=>{setForecastRemaining(e.target.checked);setRows(null);}}/>پیش‌بینی از امروز تا پایان ماه</label><button className="btn p" disabled={busy||!!workProgress} onClick={run}>{busy?"در حال محاسبه…":"محاسبه کارکرد"}</button>
      {rows&&rows.length>0&&<button className="btn g" onClick={exportExcel}>⤓ خروجی اکسل</button>}
      <span className="muted" style={{fontSize:12}}>کارکرد قطعی تا دیروز؛ از امروز تا پایان ماه پیش‌بینی بدون کسورات، با لحاظ مرخصی‌های تأییدشده.</span>
    </div>
    {busy&&<div className="work-report-state" role="status" aria-live="polite">در حال دریافت و محاسبهٔ کارکرد ماه انتخاب‌شده…</div>}
    {!busy&&reportError&&<div className="work-report-state" role="alert"><strong>دریافت گزارش انجام نشد.</strong><div>{reportError}</div><button type="button" className="btn p" onClick={run}>تلاش دوباره</button></div>}
    {!busy&&!reportError&&rows===null&&<div className="work-report-state" role="status">سال و ماه را انتخاب کنید و دکمهٔ «محاسبه کارکرد» را بزنید.</div>}
    {!busy&&rows&&(rows.length===0?<div className="work-report-state" role="status">داده‌ای برای این ماه وجود ندارد (نیرویی شیفت ندارد یا ترددی ثبت نشده است).</div>:
    <div className="work-report-table-wrap" role="region" tabIndex={0} aria-label="جدول کارکرد ماهانه؛ برای دیدن ستون‌های بیشتر پیمایش کنید"><table className="work-report-table"><thead><tr><th>نام و نام خانوادگی</th><th>موظفی</th><th>حضور کل</th><th>حضور در شیفت</th><th>تاخیر ورود</th><th>تعجیل خروج</th><th>کسری کار</th><th>غیبت</th><th>جمع غیبت و کسری</th><th>شب کاری</th><th>اضافه کاری</th><th>مازاد حضور</th><th>جمعه کاری</th><th>تعطیل کاری</th><th>ماموریت</th><th>م.استحقاقی</th><th>م.استعلاجی</th></tr></thead><tbody>
      {rows.map((r,i)=>{ const gh=(r.absent_min||0)+(r.shortage||0); return(<tr key={i}><td style={{fontWeight:700}}><button type="button" onClick={()=>setAttendanceModal({id:r.user_id,name:r.name,year:jy,month:jm})} style={{background:"none",border:0,padding:0,color:"var(--primary,#087f5b)",font:"inherit",fontWeight:700,cursor:"pointer",textDecoration:"underline"}}>{r.name}</button></td><td>{hm(r.expected)}</td><td>{hm(r.worked)}</td><td>{hm(r.in_shift||r.worked)}</td><td style={{color:r.late_in?"var(--danger)":"inherit"}}>{metricCell(r,"late_in",r.late_in||0)}</td><td style={{color:r.early_out?"var(--danger)":"inherit"}}>{metricCell(r,"early_out",r.early_out||0)}</td><td style={{color:r.shortage?"var(--danger)":"inherit"}}>{hm(r.shortage)}</td><td style={{color:r.absent_min?"var(--danger)":"inherit"}}>{hm(r.absent_min||0)}</td><td>{hm(gh)}</td><td>{metricCell(r,"night",r.night)}</td><td style={{color:"var(--ok)"}}>{metricCell(r,"overtime",r.regular_overtime??r.overtime)}</td><td style={{color:"var(--danger,#c62828)",fontWeight:700}}>{metricCell(r,"surplus",r.surplus??0)}</td><td>{hm(r.friday??0)}</td><td>{hm(r.holiday??0)}</td><td>{hm(r.mission_min||0)}</td><td>{hm(r.annual_min||0)}</td><td>{hm(r.sick_min||0)}</td></tr>); })}
    </tbody></table></div>)}
    </>}
    {metricDetail&&<MonthlyMetricDetails detail={metricDetail} onClose={()=>setMetricDetail(null)}/>}
    {attendanceModal&&<div role="dialog" aria-modal="true" aria-label={"گزارش تردد ماهانه "+attendanceModal.name} style={{position:"fixed",inset:0,zIndex:9900,background:"rgba(0,0,0,.65)",display:"flex",justifyContent:"center",alignItems:"center",padding:16}} onClick={e=>{if(e.target===e.currentTarget){setAttendanceModal(null);run();}}}>
      <div style={{background:"var(--card,#fff)",borderRadius:14,width:"min(98vw,1600px)",maxHeight:"94vh",overflow:"auto",padding:16}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,marginBottom:10}}><strong>گزارش تردد ماهانه و ویرایش — {attendanceModal.name}</strong><button type="button" className="btn" onClick={()=>{setAttendanceModal(null);run();}}>✕ بستن</button></div>
        <AttendanceReport key={attendanceModal.id+"-"+attendanceModal.year+"-"+attendanceModal.month} initialUserId={attendanceModal.id} initialName={attendanceModal.name} initialFrom={attendanceModal.year+"/"+String(attendanceModal.month).padStart(2,"0")+"/01"} initialTo={attendanceModal.year+"/"+String(attendanceModal.month).padStart(2,"0")+"/"+(attendanceModal.month<=6?"31":attendanceModal.month<=11?"30":((attendanceModal.year%33)%4===1?"30":"29"))} onChanged={()=>run()}/>
      </div>
    </div>}
  </div>);
}

// تنظیم پایهٔ حقوق و مشاهدهٔ فیش حقوقی یک کاربر
function PayrollEditor({userId,userName}){
 const [open,setOpen]=useState(false),[base,setBase]=useState(null),[records,setRecords]=useState([]),[selected,setSelected]=useState(''),[detail,setDetail]=useState(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const fields=[['base_monthly','حقوق پایهٔ ماهانه'],['housing','حق مسکن'],['family','حق خانوار'],['food','بن/خواربار'],['other_allow','سایر مزایا'],['insurance_pct','مبلغ بیمه طبق فیش (ریال)'],['tax_pct','مبلغ مالیات طبق فیش (ریال)'],['other_deduct','سایر کسورات']];
 const latest=async()=>{
  setBusy(true);setMessage('');
  try{
   const existing=await db.userPayroll(userId);setBase(existing||{});
   const response=await GET('/admin/payroll?'+new URLSearchParams({user_id:userId,page:1}));
   const rows=(response.rows||[]).filter(row=>Number(row.user_id)===Number(userId));
   setRecords(rows);
   if(rows.length){
    const first=await GET('/admin/payroll/'+rows[0].id);
    const d=first.row?.data||{};
    const monthly=Number(d.monthly_wage||0);
    const patch={base_monthly:monthly,housing:Number(d.housing||0),family:Number(d.marriage||0)+Number(d.child_allowance||0),food:Number(d.food||0),other_allow:Number(d.other||0),other_deduct:Number(d.advance||0),insurance_pct:Number(d.insurance||0),tax_pct:Number(d.tax||0)};
    // The company file provides insurance/tax deduction amounts, not legal percentage rates.
    // Store the exact imported figures without inferring or calculating percentages.
    const merged={...(existing||{}),...patch};
    await db.saveUserPayroll(userId,merged);setBase(merged);
    (setMessage('مقادیر از جدیدترین فیش شرکت خوانده و ذخیره شد. مقادیر بیمه و مالیات عیناً از ستون‌های فایل شرکت دریافت شده‌اند و هیچ درصدی محاسبه نشده است.'),window.KhatyarToast?.success('مقادیر از جدیدترین فیش شرکت خوانده و ذخیره شد. مقادیر بیمه و مالیات عیناً از ستون‌های فایل شرکت دریافت شده‌اند و هیچ درصدی محاسبه نشده است.'));
   }else setMessage('برای این کاربر هنوز فیش تطبیق‌یافته‌ای در فایل شرکت موجود نیست.');
  }catch(e){setMessage(e.message||'دریافت اطلاعات حقوق ممکن نشد.')}finally{setBusy(false);}
 };
 const show=async()=>{if(!selected)return;setBusy(true);try{const row=await GET('/admin/payroll/'+selected);if(Number(row.row?.user_id)!==Number(userId))throw Error('فیش انتخاب‌شده متعلق به این کاربر نیست.');setDetail(row);}catch(e){setMessage(e.message||'دریافت فیش ناموفق بود.')}finally{setBusy(false)}};
 const save=async()=>{try{await db.saveUserPayroll(userId,base);(setMessage('اطلاعات پایهٔ حقوق ذخیره شد.'),window.KhatyarToast?.success('اطلاعات پایهٔ حقوق ذخیره شد.'))}catch(e){setMessage(e.message||'ذخیره ناموفق بود.')}};
 if(!userId)return null;
 return <div className="card-p" style={{marginTop:12}}>
  <button type="button" className="btn g" onClick={()=>{setOpen(!open);if(!open)latest()}}>حقوق و دستمزد و فیش حقوقی</button>
  {open&&<div style={{marginTop:14}}>
   <div className="row" style={{justifyContent:'space-between',gap:12,flexWrap:'wrap'}}><b>پایهٔ حقوق (ریال) — {userName}</b><button className="btn" disabled={busy} onClick={latest}>به‌روزرسانی از آخرین فایل شرکت</button></div>
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:12,marginTop:12}}>
    {fields.map(([key,title])=><label key={key} style={{display:'flex',flexDirection:'column',gap:6}}>{title}<input className="input" type="number" value={base?.[key]??''} onChange={e=>setBase(old=>({...old,[key]:e.target.value}))}/></label>)}
   </div>
   <button className="btn p" style={{marginTop:12}} disabled={!base||busy} onClick={save}>ذخیره اطلاعات حقوق</button>
   <div style={{borderTop:'1px solid var(--line)',paddingTop:14,marginTop:16}}>
    <b>مشاهده فیش حقوقی ثبت‌شده شرکت</b>
    <p className="muted">فیش از فایل بارگذاری‌شده شرکت خوانده می‌شود؛ محاسبه مجدد انجام نمی‌شود.</p>
    <div className="row" style={{gap:10,flexWrap:'wrap'}}>
     <select className="input" aria-label="انتخاب سال و ماه فیش" value={selected} onChange={e=>{setSelected(e.target.value);setDetail(null)}}>
      <option value="">انتخاب سال و ماه</option>{records.map(row=><option key={row.id} value={row.id}>{row.period_jy} / {String(row.period_jm).padStart(2,'0')}</option>)}
     </select>
     <button className="btn p" disabled={!selected||busy} onClick={show}>مشاهده فیش</button>
     {detail&&<button className="btn" onClick={()=>payrollPrint(detail.row.id)}>چاپ فیش A5</button>}
    </div>
    {detail&&<div style={{maxHeight:350,overflow:'auto',marginTop:12}}><table className="tbl"><tbody>{detail.fields.map((key,index)=><tr key={key}><td>{detail.labels[index]}</td><td>{detail.row.data[key]??'—'}</td></tr>)}</tbody></table></div>}
   </div>
   {message&&<p role="status" className="muted">{message}</p>}
  </div>}
 </div>;
}

function UserCustomValues({userId}){
  const [open,setOpen]=useState(true); const [fields,setFields]=useState(null); const [vals,setVals]=useState({});
  const load=()=>{ setOpen(true); db.userCustomValues(userId).then(fs=>{ setFields(fs); const m={}; fs.forEach(f=>{ m[f.id]= f.ftype==="multiselect" ? (f.value?f.value.split("|"):[]) : (f.value||""); }); setVals(m); }).catch(()=>setFields([])); };
  useEffect(()=>{load();},[userId]);
  const save=async()=>{ try{ await db.saveUserCustomValues(userId,vals); alert("اطلاعات ذخیره شد."); }catch(e){alert(e.message||"خطا");} };
  if(!userId) return null;
  const setV=(id,v)=>setVals(s=>({...s,[id]:v}));
  const renderInput=(f)=>{
    const opts=(f.options||"").split("|").filter(Boolean);
    if(f.ftype==="textarea") return <textarea className="input" rows="2" value={vals[f.id]||""} onChange={e=>setV(f.id,e.target.value)}/>;
    if(f.ftype==="number") return <input className="input" type="number" value={vals[f.id]||""} onChange={e=>setV(f.id,e.target.value)}/>;
    if(f.ftype==="date") return <JDate value={vals[f.id]||""} onChange={v=>setV(f.id,v)}/>;
    if(f.ftype==="checkbox") return <label className="row" style={{gap:6}}><input type="checkbox" checked={vals[f.id]==="1"||vals[f.id]===1||vals[f.id]===true} onChange={e=>setV(f.id,e.target.checked?"1":"0")}/>بله</label>;
    if(f.ftype==="select") return <select className="input" value={vals[f.id]||""} onChange={e=>setV(f.id,e.target.value)}><option value="">—</option>{opts.map(o=><option key={o} value={o}>{o}</option>)}</select>;
    if(f.ftype==="multiselect") return <div className="row" style={{gap:6,flexWrap:"wrap"}}>{opts.map(o=>{ const arr=Array.isArray(vals[f.id])?vals[f.id]:[]; const on=arr.includes(o); return <button type="button" key={o} className={"chip"+(on?" on":"")} onClick={()=>setV(f.id, on?arr.filter(x=>x!==o):[...arr,o])}>{o}</button>; })}</div>;
    return <input className="input" value={vals[f.id]||""} onChange={e=>setV(f.id,e.target.value)}/>;
  };
  return(<div style={{marginTop:10,paddingTop:10,borderTop:"1px solid var(--line)"}}>
    {!open?<button className="btn g" type="button" onClick={load}>اطلاعات تکمیلی پرسنل (فیلدهای سفارشی)</button>:
     fields===null?<span className="muted">در حال بارگذاری…</span>:
     fields.length===0?<span className="muted">فیلد سفارشی‌ای تعریف نشده است. از تنظیمات → فیلدهای پرسنل اضافه کنید.</span>:
     <div>
       {fields.map(f=><div key={f.id} style={{marginBottom:8}}><label className="label">{f.label}{f.required?" *":""}{!f.user_editable?" (فقط مدیر)":""}</label>{renderInput(f)}</div>)}
       <button className="btn p" onClick={save}>ذخیرهٔ اطلاعات تکمیلی</button>
     </div>}
  </div>);
}

// نمایش مانده مرخصی/ماموریت/اضافه‌کار یک کاربر
function LeaveBalance({userId}){
  const [bal,setBal]=useState(null); const [open,setOpen]=useState(false);
  const load=()=>{ setOpen(true); db.userLeaveBalance(userId).then(setBal).catch(()=>{}); };
  if(!userId) return null;
  const num=(x)=>x==null?"∞":fa(typeof x==="number"?(Math.round(x*10)/10):x);
  const hm=(m)=>`${fa(Math.floor((m||0)/60))}:${String((m||0)%60).padStart(2,"0")}`;
  return(<div style={{marginTop:10,paddingTop:10,borderTop:"1px solid var(--line)"}}>
    {!open?<button className="btn g" type="button" onClick={load}>نمایش مانده مرخصی و سقف‌ها</button>:
     !bal?<span className="muted">در حال بارگذاری…</span>:
     <div style={{fontSize:12}}>
       <b>مانده‌ها (ماه {fa(bal.month)} / سال {fa(bal.year)}):</b>
       <table style={{marginTop:6,fontSize:11.5}}><thead><tr><th>نوع</th><th>مصرف ماه</th><th>مانده ماه</th><th>مصرف سال</th><th>مانده سال</th></tr></thead><tbody>
         {[["annual_daily","استحقاقی روزانه (روز)"],["annual_hourly","استحقاقی ساعتی (ساعت)"],["sick_daily","استعلاجی روزانه (روز)"],["sick_hourly","استعلاجی ساعتی (ساعت)"]].map(([k,l])=>{ const b=bal.balance[k]||{}; return(
           <tr key={k}><td>{l}</td><td>{num(b.used_month)}</td><td style={{color:"var(--ok)"}}>{num(b.left_month)}</td><td>{num(b.used_year)}</td><td style={{color:"var(--ok)"}}>{num(b.left_year)}</td></tr>); })}
         <tr><td>اضافه‌کار</td><td colSpan="2">ماه: {fa(bal.balance.overtime.used_count_month)} بار / {hm(bal.balance.overtime.used_min_month)}</td><td colSpan="2">سال: {fa(bal.balance.overtime.used_count_year)} بار / {hm(bal.balance.overtime.used_min_year)}</td></tr>
         <tr><td>ماموریت</td><td colSpan="2">ماه: {fa(bal.balance.mission.used_count_month)} بار / {hm(bal.balance.mission.used_min_month)}</td><td colSpan="2">سال: {fa(bal.balance.mission.used_count_year)} بار / {hm(bal.balance.mission.used_min_year)}</td></tr>
       </tbody></table>
       <span className="muted" style={{fontSize:10.5}}>∞ = بدون سقف. مانده = سقف منهای مجموع درخواست‌های در انتظار و تأییدشده.</span>
     </div>}
  </div>);
}

// گزارش قطعی سیستم نوبت‌دهی (جدول + نمودار per-خط + خروجی)
function OutageReport(){
  const tj=todayJ();
  // بازهٔ پیش‌فرض: از ابتدای ماه جاری تا امروز (روز پایان = روز امروز، نه ۳۱ که ممکن است نامعتبر باشد)
  const [from,setFrom]=useState(isoFromJ(tj[0],tj[1],1));
  const [to,setTo]=useState(isoFromJ(tj[0],tj[1],tj[2]));
  const [data,setData]=useState(null); const [loading,setLoading]=useState(false); const barRef=useRef(); const cntRef=useRef();
  const qs=()=>{ const p=[]; if(from)p.push("from="+from); if(to)p.push("to="+to); return p.length?("?"+p.join("&")):""; };
  const load=()=>{ setLoading(true); db.adminOutages(qs()).then(setData).catch(()=>{}).finally(()=>setLoading(false)); };
  useEffect(()=>{load();},[]);
  useEffect(()=>{
    if(!data||!barRef.current) return;
    const labels=Object.keys(data.by_line||{}); const vals=labels.map(k=>Math.round((data.by_line[k]/60)*10)/10);
    if(!labels.length) return;
    return khMountChart(()=>[barRef.current,{type:"bar",data:{labels,datasets:[{label:"ساعت قطعی در بازه",data:vals,backgroundColor:"#d63b54",borderRadius:6}]},
      options:{plugins:{legend:{labels:{font:{family:"Vazirmatn"}}}},scales:{y:{ticks:{font:{family:"Vazirmatn"}}},x:{ticks:{font:{family:"Vazirmatn"}}}}}}]);
  },[data]);
  // نمودار بیشترین تعداد قطعی هر خط
  useEffect(()=>{
    if(!data||!cntRef.current) return;
    const top=(data.top_by_count||[]).slice(0,10);
    if(!top.length) return;
    return khMountChart(()=>[cntRef.current,{type:"bar",data:{labels:top.map(x=>"خط "+x.line),datasets:[{label:"تعداد دفعات قطعی",data:top.map(x=>x.count),backgroundColor:"#f6c324",borderRadius:6}]},
      options:{indexAxis:"y",plugins:{legend:{labels:{font:{family:"Vazirmatn"}}}},scales:{y:{ticks:{font:{family:"Vazirmatn"}}},x:{ticks:{font:{family:"Vazirmatn"},precision:0}}}}}]);
  },[data]);
  const hm=(m)=>`${fa(Math.floor((m||0)/60))}:${String((m||0)%60).padStart(2,"0")}`;
  const exportExcel=async()=>{ try{ const res=await fetch(db.outagesExportUrl(qs()),{headers:tok()}); if(!res.ok)throw new Error("خطا"); const blob=await res.blob(); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="قطعی_سیستم.csv"; a.click(); }catch(e){alert(e.message);} };
  return(<div className="panel admin-workspace-page"><h3>⛔ گزارش قطعی سیستم نوبت‌دهی</h3>
    <div className="filters" style={{flexWrap:"wrap",gap:8}}>
      <span className="label">از</span><JDate value={from} onChange={setFrom}/>
      <span className="label">تا</span><JDate value={to} onChange={setTo}/>
      <button className="btn p" onClick={load}>اعمال</button>
      <button className="btn g" onClick={()=>{ setFrom(""); setTo(""); setTimeout(load,0); }}>همهٔ تاریخ‌ها</button>
      <button className="btn g" onClick={exportExcel}>⤓ خروجی اکسل</button>
      <button className="btn g" title="اگر قطعی‌های قدیمی نمایش داده نمی‌شوند، یک‌بار این را بزنید" onClick={async()=>{ if(!confirm("تاریخ قطعی‌های قدیمی (که جلالی ذخیره شده‌اند) به میلادی اصلاح شود؟ این کار یک‌بار لازم است."))return; try{ const r=await SEND("POST","/admin/outages/fix-dates",{}); alert(`${fa(r.fixed)} رکورد اصلاح شد.`); load(); }catch(e){alert(e.message||"خطا");} }}>🔧 اصلاح تاریخ‌های قدیمی</button>
    </div>
    {loading?<p className="muted">در حال بارگذاری…</p>:!data?<p className="muted">—</p>:<>
      <div className="kpis" style={{marginTop:12}}>
        <div className="kpi"><div className="n">{hm(data.total)}</div><div className="l">مجموع قطعی در بازه</div></div>
        <div className="kpi"><div className="n">{fa((data.rows||[]).length)}</div><div className="l">تعداد موارد ثبت‌شده</div></div>
        <div className="kpi"><div className="n">{fa(Object.keys(data.by_line||{}).length)}</div><div className="l">خطوط درگیر</div></div>
      </div>
      {Object.keys(data.by_line||{}).length>0&&<div style={{marginTop:14}}><b style={{fontSize:13}}>مجموع ساعت قطعی هر خط:</b><canvas ref={barRef} height="130"></canvas></div>}
      {(data.top_by_count||[]).length>0&&<div style={{marginTop:18}}><b style={{fontSize:13}}>خطوط با بیشترین تعداد قطعی:</b><canvas ref={cntRef} height="130"></canvas></div>}
      {data.by_month&&Object.keys(data.by_month).length>0&&<div style={{marginTop:18}}><b style={{fontSize:13}}>آمار ماهانهٔ قطعی:</b>
        <div style={{overflowX:"auto",marginTop:8}}><table style={{fontSize:12,minWidth:420}}><thead><tr><th>ماه</th><th>تعداد قطعی</th><th>مجموع مدت</th></tr></thead><tbody>
          {Object.keys(data.by_month).sort().reverse().map(m=><tr key={m}><td>{m}</td><td>{fa(data.by_month[m].count)}</td><td>{hm(data.by_month[m].minutes)}</td></tr>)}
        </tbody></table></div></div>}
      <div style={{overflowX:"auto",marginTop:14}}><table style={{fontSize:12,minWidth:720}}><thead><tr><th>تاریخ</th><th>خط</th><th>شروع</th><th>پایان</th><th>مدت</th><th>ثبت‌کننده</th><th>توضیحات</th></tr></thead><tbody>
        {(data.rows||[]).map(r=><tr key={r.id}><td>{fj(r.outage_date)}</td><td>{r.line_code?("خط "+r.line_code):("#"+r.line_id)}</td><td>{r.start_time}</td><td>{r.end_time}</td><td>{hm(r.minutes)}</td><td>{r.reporter||"—"}</td><td style={{fontSize:11,color:"var(--muted)"}}>{r.note||""}</td></tr>)}
        {(!data.rows||!data.rows.length)&&<tr><td colSpan="7" className="muted">موردی ثبت نشده است.</td></tr>}
      </tbody></table></div>
    </>}
  </div>);
}

// تبدیل ISO به جلالی YYYY-MM-DD برای کوئری
function jFromIso(iso){ if(!iso)return ""; const d=new Date(iso); if(isNaN(d))return ""; const [jy,jm,jd]=gregToJalali(d.getFullYear(),d.getMonth()+1,d.getDate()); return `${jy}-${String(jm).padStart(2,"0")}-${String(jd).padStart(2,"0")}`; }

// درخواست‌های پرسنل برای ادمین (مرخصی/ماموریت/اضافه‌کار/تردد دستی)
function RequestLeaveUsage({requestId,initialContext}){
  const [open,setOpen]=useState(false); const [context,setContext]=useState(initialContext||null);
  const [loading,setLoading]=useState(false); const [error,setError]=useState('');
  const show=async()=>{if(loading)return;if(open){setOpen(false);return;}setOpen(true);if(context?.usage_through_today)return;setLoading(true);setError('');try{setContext(await GET('/admin/requests/'+requestId+'/leave-context'));}catch(e){setError(e.message||'دریافت ماندهٔ مرخصی ناموفق بود');}finally{setLoading(false);}};
  const titles={annual:'استحقاقی',sick:'استعلاجی',unpaid:'بدون حقوق'};
  return <section style={{margin:'12px 0'}}><button className="btn g" onClick={show} disabled={loading}>{loading?'در حال محاسبه…':open?'بستن خلاصهٔ مرخصی':'نمایش ساعات مرخصی مصرف‌شده و مانده تا امروز'}</button>{open&&<div role="status">{error&&<p style={{color:'var(--danger)'}}>{error}<button className="btn g" onClick={()=>{setOpen(false);}}>بستن و تلاش مجدد</button></p>}{context?.usage_through_today&&<><p>مصرف تأییدشده تا پایان {faPlain(context.usage_through_today.through_jdate)} · سیاست: {context.policy_title||'سیاست کاری اختصاص‌یافته'}</p><div className="table-wrap"><table><thead><tr><th>مرخصی / ساعت</th><th>مصرف ماه تا امروز</th><th>مصرف سال تا امروز</th><th>مانده ماه</th><th>مانده سال</th><th>در انتظار سال</th><th>تأییدشده آینده در سال</th></tr></thead><tbody>{Object.entries(context.usage_through_today.types).map(([type,value])=><tr key={type}><td>{titles[type]||type}</td><td>{fa(value.used_hours_month)}</td><td>{fa(value.used_hours_year)}</td><td>{value.remaining_hours_month==null?'بدون سقف':fa(value.remaining_hours_month)}</td><td>{value.remaining_hours_year==null?'بدون سقف':fa(value.remaining_hours_year)}</td><td>{fa(value.pending_hours_year)}</td><td>{fa(value.future_approved_hours_year)}</td></tr>)}</tbody></table></div><p className="muted">همهٔ مقادیر به ساعت هستند. هر روز مرخصی طبق قرارداد سامانه ۸ ساعت است. مصرف تا امروز شامل مرخصی آینده نیست؛ ماندهٔ قابل درخواست، رزرو درخواست‌های در انتظار و تأییدشدهٔ آینده را هم کسر می‌کند.</p></>}</div>}</section>;
}
function RequestDetails({requestId,onClose}){
  const [data,setData]=useState(null); const [error,setError]=useState(''); const [imageError,setImageError]=useState(false);
  useEffect(()=>{let active=true;GET('/admin/requests/'+requestId+'/detail').then(value=>{if(active)setData(value);}).catch(e=>{if(active)setError(e.message||'دریافت جزئیات ناموفق بود');});return()=>{active=false;};},[requestId]);
  const TY={annual:'مرخصی استحقاقی',sick:'مرخصی استعلاجی',unpaid:'مرخصی بدون حقوق',mission:'ماموریت',overtime:'اضافه‌کار',manual:'تردد دستی'};
  const ST={pending:'در انتظار',approved:'تأییدشده',rejected:'ردشده',canceled:'لغوشده'};
  const selfie=data?.selfie_data||data?.selfie_url||'';
  const safeImage=value=>/^data:image\/(?:jpeg|jpg|png|webp);base64,/i.test(value)||/^\/api\/media\?/.test(value);
  const attachment=data?.attachment_data||'';
  const safeAttachment=/^data:(?:image\/(?:jpeg|jpg|png|webp)|application\/(?:pdf|octet-stream|msword|vnd\.openxmlformats-officedocument\.[a-z.]+));base64,/i.test(attachment);
  const fieldGroup=(title,fields)=><section className="request-detail-section"><h4>{title}</h4><dl className="request-detail-grid">{fields.map(([label,value])=><div className="request-detail-field" key={label}><dt>{label}</dt><dd>{value!==null&&value!==undefined&&value!==''?faPlain(value):'—'}</dd></div>)}</dl></section>;
  return <Modal className="personnel-request-dialog" title={'جزئیات درخواست #'+fa(requestId)} onClose={onClose} style={{width:'min(94vw,900px)',maxHeight:'92vh',overflowY:'auto'}}>{error?<p role="alert">{error}</p>:!data?<p role="status">در حال دریافت جزئیات…</p>:<div className="request-detail-modal" dir="rtl">
    <div className="request-detail-summary"><div><span className="request-detail-eyebrow">نوع درخواست</span><strong>{TY[data.type]||data.type||'درخواست پرسنلی'}</strong><span className="request-detail-requester">{data.requester||'درخواست‌کننده نامشخص'}</span></div><span className={'request-detail-status status-'+(ST[data.status]?data.status:'unknown')}>{ST[data.status]||data.status||'نامشخص'}</span></div>
    {fieldGroup('مشخصات درخواست',[['واحد درخواست',data.type==='manual'?'تردد دستی':data.unit==='daily'?'روزانه':data.unit==='hourly'?'ساعتی':'—'],['مدت درخواست',data.type==='manual'?'مطابق ساعت ورود / خروج':data.unit==='daily'?(Math.round(Number(data.minutes||0)/480*100)/100)+' روز':(Math.floor(Number(data.minutes||0)/60)+' ساعت و '+(Number(data.minutes||0)%60)+' دقیقه')],['از تاریخ',data.from_jdate||data.the_date],['تا تاریخ',data.to_jdate||data.the_date||data.from_jdate],['ساعت شروع / ورود',data.from_time||data.in_time],['ساعت پایان / خروج',data.to_time||data.out_time]])}
    {fieldGroup('ثبت و گردش بررسی',[['زمان ثبت',fj(data.created_at)],['زمان تصمیم',data.decided_at?fj(data.decided_at):'—'],['تأییدکننده',data.approver],['مسئول فعلی بررسی',data.status==='pending'?data.pending_on_name:'—']])}
    <section className="request-detail-section"><h4>سوابق تأیید و بررسی</h4>{(data.approval_steps||[]).length?<ol className="request-approval-timeline">{data.approval_steps.map((step,index)=><li key={step.id||index}><span className="request-approval-step-number" aria-hidden="true">{fa(index+1)}</span><div className="request-approval-step-content"><div className="request-approval-step-head"><strong>{step.actor_name||'مسئول بررسی'}</strong><span className={'request-detail-status status-'+(step.decision==='approved'?'approved':step.decision==='rejected'?'rejected':'pending')}>{step.decision==='approved'?'تأیید نهایی':step.decision==='rejected'?'رد درخواست':step.decision==='forwarded'?'تأیید و ارجاع':'بررسی'}</span></div><time className="request-approval-step-time" dateTime={step.created_at||undefined}>تاریخ و ساعت: {step.created_at?fj(step.created_at):'ثبت نشده'}</time>{step.note&&<p className="request-approval-step-note">{step.note}</p>}</div></li>)}</ol>:<p className="muted">هنوز سابقه تأییدی برای این درخواست ثبت نشده است.</p>}</section>
    <h4>توضیحات درخواست</h4><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{data.reason||'توضیحی ثبت نشده است.'}</p>{data.approver_note&&<><h4>پاسخ بررسی‌کننده</h4><p style={{whiteSpace:'pre-wrap'}}>{data.approver_note}</p></>}
    {data.type==='manual'&&<section><h4>تصویر سلفی هنگام ثبت تردد دستی</h4>{selfie&&safeImage(selfie)&&!imageError?<img src={selfie} alt="سلفی ثبت‌شده همراه درخواست تردد دستی" onError={()=>setImageError(true)} style={{display:'block',maxWidth:'100%',width:420,maxHeight:480,objectFit:'contain',borderRadius:12}}/>:<p className="muted">{imageError?'تصویر قابل بارگذاری نیست.':'تصویر سلفی قابل نمایش برای این درخواست ثبت نشده است.'}</p>}</section>}
    {data.attachment_name&&<section><h4>پیوست</h4>{safeAttachment?<a className="btn g" href={attachment} download={data.attachment_name}>{data.attachment_name} — دریافت پیوست</a>:<p>{data.attachment_name} — فایل قابل دریافت موجود نیست.</p>}{attachment&&safeImage(attachment)&&<img src={attachment} alt="پیوست درخواست" style={{display:'block',maxWidth:'100%',maxHeight:360,objectFit:'contain'}}/>}</section>}
    {data.type==='annual'&&(data.unit||'daily')==='daily'&&data.substitute_user_id&&<section><h4>نیروی جایگزین مرخصی</h4><p>{data.substitute_name||'کاربر #'+fa(data.substitute_user_id)}</p>{data.status==='approved'&&data.substitute_assignment?.status==='active'?<p>شیفت موقت مطابق شیفت مؤثر درخواست‌کننده از {faPlain(data.substitute_assignment.from_date)} تا {faPlain(data.substitute_assignment.to_date)} اعمال می‌شود. پس از این بازه شیفت اصلی جایگزین معتبر است.</p>:<p className="muted">{data.status==='pending'?'پس از تأیید، شیفت درخواست‌کننده در بازهٔ مرخصی برای جایگزین اعمال می‌شود.':'جایگزینی فعالی برای این درخواست وجود ندارد.'}</p>}</section>}
    {['annual','sick','unpaid'].includes(data.type)&&<RequestLeaveUsage key={data.id} requestId={data.id}/>}
    {!!data.edit_history?.length&&<section><h4>سابقهٔ اصلاح درخواست</h4>{data.edit_history.map(item=><p key={item.id}>{item.actor||'مدیر سامانه'} · {faPlain(fj(item.created_at))} · {item.edit_reason}</p>)}</section>}
  </div>}<button className="btn g" onClick={onClose} style={{marginTop:16}}>بستن جزئیات</button></Modal>;
}
function ApprovedRequestEditor({requestId,users,onClose,onSaved}){
  const [data,setData]=useState(null),[draft,setDraft]=useState(null),[error,setError]=useState(''),[saving,setSaving]=useState(false);
  const alive=useRef(true),lock=useRef(false);
  useEffect(()=>{alive.current=true;GET('/admin/requests/'+requestId+'/detail').then(r=>{
    if(!alive.current)return;if(r.status!=='approved'||!r.edit_token)throw Error('درخواست تأییدشده را از فهرست تازه دوباره باز کنید.');
    const norm=v=>String(v||'').replace(/\//g,'-');
    setData(r);setDraft({from_jdate:norm(r.from_jdate||r.the_date),to_jdate:norm(r.to_jdate||r.the_date||r.from_jdate),the_date:norm(r.the_date||r.from_jdate),from_time:(r.from_time||'').slice(0,5),to_time:(r.to_time||'').slice(0,5),in_time:(r.in_time||'').slice(0,5),out_time:(r.out_time||'').slice(0,5),reason:r.reason||'',approver_note:r.approver_note||'',substitute_user_id:r.substitute_user_id?String(r.substitute_user_id):'',edit_reason:''});
  }).catch(e=>{if(alive.current)setError(e.message||'دریافت درخواست ناموفق بود');});return()=>{alive.current=false;};},[requestId]);
  const change=(key,value)=>setDraft(old=>({...old,[key]:['the_date','from_jdate','to_jdate'].includes(key)?String(value).replace(/\//g,'-'):value}));
  const submit=async(event)=>{
    event?.preventDefault();if(lock.current||!data||!draft)return;setError('');
    const single=data.type==='manual'||data.unit==='hourly';
    if(single&&!draft.the_date||!single&&(!draft.from_jdate||!draft.to_jdate)){setError('تاریخ درخواست را کامل کنید.');return;}
    if(!single&&draft.to_jdate<draft.from_jdate){setError('تاریخ پایان نباید قبل از تاریخ شروع باشد.');return;}
    if(data.type!=='manual'&&data.unit==='hourly'){
      const time=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
      if(!time.test(draft.from_time)||!time.test(draft.to_time)){setError('ساعت شروع و پایان معتبر وارد کنید.');return;}
      if(draft.from_time>=draft.to_time){setError('ساعت شروع باید کوچک‌تر از ساعت پایان باشد.');return;}
    }
    if(draft.edit_reason.trim().length<3){setError('علت اصلاح را حداقل در ۳ نویسه وارد کنید.');return;}
    lock.current=true;setSaving(true);
    try{const body={...draft,edit_token:data.edit_token};if(data.type!=='annual'||(data.unit||'daily')!=='daily')delete body.substitute_user_id;const result=await db.adminRequestEdit(requestId,body);if(alive.current)await onSaved(result);}
    catch(e){if(alive.current)setError(e.message||'ثبت اصلاح ناموفق بود');}
    finally{lock.current=false;if(alive.current)setSaving(false);}
  };
  const TY={annual:'مرخصی استحقاقی',sick:'مرخصی استعلاجی',unpaid:'مرخصی بدون حقوق',mission:'ماموریت',overtime:'اضافه‌کار',manual:'تردد دستی'};
  const single=data&&(data.type==='manual'||data.unit==='hourly');
  return <Modal className="personnel-request-dialog" title="ویرایش درخواست تأییدشده" onClose={()=>{if(!lock.current)onClose();}} style={{width:'min(94vw,760px)',maxHeight:'92vh',overflowY:'auto'}}>
    {error&&<p role="alert" style={{color:'var(--danger,#bd2929)'}}>{error}</p>}
    {!draft&&!error&&<p role="status">در حال دریافت درخواست…</p>}
    {draft&&<form onSubmit={submit}>
      <p><strong>{data.requester}</strong> · {TY[data.type]||data.type} · {data.type==='manual'?'ورود/خروج':data.unit==='hourly'?'ساعتی':'روزانه'} · شماره {fa(data.id)}</p>
      <p className="muted">وضعیت تأیید و تأییدکنندهٔ اصلی حفظ می‌شوند. سابقهٔ اصلاح ثبت می‌شود؛ گزارش‌های نهایی‌شده و فایل‌های آرشیوی ثابت می‌مانند.</p>
      <fieldset disabled={saving} style={{border:0,padding:0,margin:0}}><div className="grid2" style={{gap:12}}>
        {single?<label>تاریخ درخواست<JDate jalali value={draft.the_date} onChange={v=>change('the_date',v)} placeholder="تاریخ درخواست"/></label>:<><label>از تاریخ<JDate jalali value={draft.from_jdate} onChange={v=>change('from_jdate',v)} placeholder="از تاریخ درخواست"/></label><label>تا تاریخ<JDate jalali value={draft.to_jdate} onChange={v=>change('to_jdate',v)} placeholder="تا تاریخ درخواست"/></label></>}
        {data.type!=='manual'&&data.unit==='hourly'&&<><label>ساعت شروع<input className="input" aria-label="ساعت شروع درخواست" type="time" value={draft.from_time} onChange={e=>change('from_time',e.target.value)}/></label><label>ساعت پایان<input className="input" aria-label="ساعت پایان درخواست" type="time" value={draft.to_time} onChange={e=>change('to_time',e.target.value)}/></label></>}
        {data.type==='manual'&&<>{data.in_time&&<label>ساعت ورود<input className="input" aria-label="ویرایش ساعت ورود" type="time" value={draft.in_time} onChange={e=>change('in_time',e.target.value)}/></label>}{data.out_time&&<label>ساعت خروج<input className="input" aria-label="ویرایش ساعت خروج" type="time" value={draft.out_time} onChange={e=>change('out_time',e.target.value)}/></label>}</>}
      </div>
      {data.type==='manual'&&<p className="muted">ساعت خروج کمتر از ورود برای ترددِ ورود و خروج، خروج روز بعد محسوب می‌شود. تردد مرتبط باید یکتا باشد. تاریخ درخواستِ فقط خروج باید در روز ورود مرتبط بماند.</p>}
      {data.type==='annual'&&(data.unit||'daily')==='daily'&&<label>نیروی جایگزین<select className="input" aria-label="ویرایش نیروی جایگزین" value={draft.substitute_user_id} onChange={e=>change('substitute_user_id',e.target.value)}><option value="">بدون جایگزین</option>{data.substitute_user_id&&!users.some(u=>Number(u.id)===Number(data.substitute_user_id))&&<option value={data.substitute_user_id}>{data.substitute_name||'جایگزین فعلی'}</option>}{users.filter(u=>Number(u.id)!==Number(data.user_id)).map(u=><option key={u.id} value={u.id}>{u.first_name} {u.last_name}</option>)}</select></label>}
      <label>توضیحات درخواست<textarea className="input" aria-label="ویرایش توضیحات درخواست" maxLength={4000} value={draft.reason} onChange={e=>change('reason',e.target.value)}/></label>
      <label>یادداشت تأییدکننده<textarea className="input" aria-label="ویرایش یادداشت تأیید" maxLength={4000} value={draft.approver_note} onChange={e=>change('approver_note',e.target.value)}/></label>
      <label>علت اصلاح (الزامی)<textarea className="input" aria-label="علت اصلاح درخواست" required minLength={3} maxLength={500} value={draft.edit_reason} onChange={e=>change('edit_reason',e.target.value)}/></label>
      <button className="btn p" type="submit" disabled={saving}>{saving?'در حال ثبت اصلاح…':'ذخیرهٔ اصلاح درخواست'}</button></fieldset>
    </form>}
    <button type="button" className="btn g" disabled={saving} onClick={onClose} style={{marginTop:12}}>انصراف از ویرایش</button>
  </Modal>;
}
const personnelRequestsV4Styles=`
.requests-v4{--pr-green:#087455;--pr-border:var(--border,#d7e4dd);display:grid;gap:16px;min-width:0}
.requests-v4 [hidden]{display:none!important}
.requests-v4 .request-page-head{padding:20px;border:1px solid var(--pr-border);border-radius:16px}
.requests-v4 .request-status-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;padding:6px;border:1px solid var(--pr-border);border-radius:14px}
.requests-v4 .request-status-tabs button{min-height:44px;font-weight:600;border-radius:10px;white-space:normal}
.requests-v4 .request-status-active{background:var(--pr-green)!important;color:#fff!important}
.requests-v4 .request-filter-shell{padding:16px;border-radius:14px;border:1px solid var(--pr-border)}
.requests-v4 .pr-quick-search{display:flex;align-items:end;gap:10px;flex-wrap:wrap;margin-top:12px}
.requests-v4 .pr-quick-search label{flex:1 1 240px;display:grid;gap:6px;min-width:0}
.requests-v4 .input,.personnel-request-dialog .input{min-height:42px;font:inherit}
.requests-v4 .btn,.personnel-request-dialog .btn{min-height:40px}
.requests-v4 .pr-filter-summary{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.requests-v4 .pr-filter-summary span{border:1px solid var(--pr-border);padding:4px 10px;border-radius:999px}
.requests-v4 .pr-filter-summary small{flex-basis:100%}
.requests-v4 .request-filters{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;align-items:start;margin-top:14px}
.requests-v4 .request-filters>label{display:grid;gap:6px}
.requests-v4 .request-results-table{border:1px solid var(--pr-border);border-radius:12px;overflow:auto}
.requests-v4 .request-results-table td{padding:12px 9px;vertical-align:middle}
.requests-v4 .request-results-table tr:focus-within{outline:2px solid #16805a;outline-offset:-2px}
.requests-v4 .request-row-actions .btn{margin:2px;min-height:36px}
.requests-v4 .pr-pagination{display:flex;align-items:center;justify-content:flex-end;gap:10px;flex-wrap:wrap;padding:12px 0}
.requests-v4 .pr-pagination label{display:flex;align-items:center;gap:6px}
.requests-v4 .request-state{padding:24px;text-align:center;border:1px dashed var(--pr-border);border-radius:12px}
.personnel-request-dialog{--pr-border:var(--border,#d7e4dd)}
.personnel-request-dialog .pr-review-targets{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin:12px 0}
.personnel-request-dialog .pr-review-targets article,.personnel-request-dialog .leave-review,.personnel-request-dialog .request-detail-section{display:grid;gap:8px;padding:14px;border:1px solid var(--pr-border);border-radius:12px;margin:10px 0;overflow-wrap:anywhere}
.personnel-request-dialog .pr-review-targets article p{margin:0;white-space:pre-wrap}
.personnel-request-dialog form label{display:grid;gap:6px;margin-block:8px}
.personnel-request-dialog .request-detail-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}
.personnel-request-dialog .request-detail-field{padding:8px;border:1px solid var(--pr-border);border-radius:8px}
.personnel-request-dialog .request-detail-field dd{margin:4px 0 0;font-weight:600}
.requests-v4 button:focus-visible,.personnel-request-dialog button:focus-visible{outline:2px solid #16805a;outline-offset:2px}
@media(max-width:700px){.requests-v4 .request-status-tabs{grid-template-columns:repeat(2,minmax(0,1fr))}.requests-v4 .request-page-head{padding:12px}.requests-v4 .request-filters{grid-template-columns:1fr}.requests-v4 .pr-quick-search>*{flex:1 1 140px}.personnel-request-dialog .grid2{grid-template-columns:1fr!important}.requests-v4 .pr-pagination{justify-content:center}}
`;
function AdminRequests(){
  const [users,setUsers]=useState([]); const [rows,setRows]=useState([]); const [loading,setLoading]=useState(false);
  const [calendarTab,setCalendarTab]=useState(false); const [advanced,setAdvanced]=useState(false); const [page,setPage]=useState(1); const [pageSize,setPageSize]=useState(25); const [appliedQuery,setAppliedQuery]=useState(""); const [exporting,setExporting]=useState(false);
  const [fUser,setFUser]=useState(""); const [fType,setFType]=useState(""); const [fStatus,setFStatus]=useState("pending"); const [busyId,setBusyId]=useState(null);
  const [userQuery,setUserQuery]=useState(""); const [fReviewer,setFReviewer]=useState(""); const [reviewerQuery,setReviewerQuery]=useState("");
  const [fFrom,setFFrom]=useState(""); const [fTo,setFTo]=useState(""); const [search,setSearch]=useState("");
  const [detailId,setDetailId]=useState(null);
  const [editId,setEditId]=useState(null);
  const [selected,setSelected]=useState([]); const [review,setReview]=useState(null); const [reviewLoading,setReviewLoading]=useState(false); const [actionMessage,setActionMessage]=useState(''); const [reviewError,setReviewError]=useState(''); const actionLock=useRef(false); const loadVersion=useRef(0);
  const TY={annual:"مرخصی استحقاقی",sick:"مرخصی استعلاجی",unpaid:"مرخصی بدون حقوق",mission:"ماموریت",overtime:"اضافه‌کار",manual:"تردد دستی"};
  const ST={pending:["در انتظار","b-pending"],approved:["تأییدشده","b-ok"],rejected:["ردشده","b-no"],canceled:["لغوشده","b-no"]};
  const [dateBasis,setDateBasis]=useState("effective"); const [loadError,setLoadError]=useState(""); const [failures,setFailures]=useState([]); const [sort,setSort]=useState({key:null,direction:'desc'});
  const normalizePerson=value=>String(value??'').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).toLocaleLowerCase('fa').trim();
  const selectedUser=users.find(u=>String(u.id)===String(fUser));
  const selectedReviewer=users.find(u=>String(u.id)===String(fReviewer));
  const matchingUsers=useMemo(()=>{const query=normalizePerson(userQuery);if(!query)return [];return users.filter(u=>normalizePerson([u.first_name,u.last_name,u.username,u.personnel_code,u.id].join(' ')).includes(query)).slice(0,30);},[users,userQuery]);
  const matchingReviewers=useMemo(()=>{const query=normalizePerson(reviewerQuery);if(!query)return [];return users.filter(u=>normalizePerson([u.first_name,u.last_name,u.username,u.personnel_code,u.id].join(' ')).includes(query)).slice(0,30);},[users,reviewerQuery]);
  const selectUser=id=>{setFUser(String(id));setUserQuery('');setSelected([]);};
  const selectReviewer=id=>{setFReviewer(String(id));setReviewerQuery('');setSelected([]);};
  const sortBy=key=>setSort(previous=>({key,direction:previous.key===key&&previous.direction==='asc'?'desc':'asc'}));
  const sortedRows=!sort.key?rows:[...rows].sort((a,b)=>{
    const value=row=>({id:Number(row.id),requester:row.requester,type:TY[row.type]||row.type,unit:row.unit,date:row.the_date||row.from_jdate||'',time:row.from_time||row.in_time||'',minutes:Number(row.minutes||0),status:ST[row.status]?.[0]||row.status,approver:row.approver||'',pending_on_name:row.pending_on_name||'',reason:row.reason||''})[sort.key];
    const first=value(a),second=value(b),result=typeof first==='number'&&typeof second==='number'?first-second:String(first??'').localeCompare(String(second??''),'fa',{numeric:true});
    return (sort.direction==='asc'?1:-1)*result;
  });
  const pageCount=Math.max(1,Math.ceil(sortedRows.length/pageSize)); const currentPage=Math.min(page,pageCount); const visibleRows=sortedRows.slice((currentPage-1)*pageSize,currentPage*pageSize);
  useEffect(()=>{setPage(1);},[rows,sort,pageSize]);
  const column=(key,title)=><button type="button" className="request-sort-button" onClick={()=>sortBy(key)} aria-label={'مرتب‌سازی بر اساس '+title} aria-sort={sort.key===key?(sort.direction==='asc'?'ascending':'descending'):undefined}>{title}<span aria-hidden="true">{sort.key===key?(sort.direction==='asc'?' ↑':' ↓'):' ↕'}</span></button>;
  const execute=async(ids,status)=>{
    if(actionLock.current)return; actionLock.current=true; setBusyId('batch'); setActionMessage('');setFailures([]);
    const failed=[]; let succeeded=0;
    try{for(const id of ids){try{if(status==='delete')await db.adminRequestDelete(id);else await db.adminRequestDecision(id,{status,note:review?.note||''});succeeded++;}catch(error){failed.push({id,message:error.message||'عملیات ناموفق بود'});}}
      const message='موفق: '+fa(succeeded)+(failed.length?'؛ ناموفق: '+failed.map(item=>'#'+item.id+' '+item.message).join(' | '):'');
      setSelected(failed.map(item=>item.id));setActionMessage(message);setFailures(failed);setReviewError(failed.length?'برخی درخواست‌ها انجام نشدند. علت هر مورد در فهرست زیر آمده است.':'');
      if(failed.length)setReview(previous=>previous?{...previous,ids:failed.map(item=>item.id),targets:previous.targets.filter(row=>failed.some(item=>item.id===row.id)),leaves:previous.leaves.filter(item=>failed.some(f=>f.id===item.row.id))}:null);
      await load({keepReview:failed.length>0,query:appliedQuery});
    }finally{actionLock.current=false;setBusyId(null);}
  };
  const prepare=async(ids,status)=>{
    if(actionLock.current||reviewLoading||!ids.length)return;
    if(loading||review)return;
    const targets=rows.filter(row=>ids.includes(row.id)&&(status==='delete'||row.status==='pending'||(status==='approved'&&row.status==='rejected')));
    if(!targets.length){setActionMessage('از موارد انتخاب‌شده، درخواستی برای این عملیات وجود ندارد.');return;}
    const note='';
    setReviewLoading(true);setActionMessage('');setReviewError('');setFailures([]);
    try{const leaves=[];const warnings=[];if(status==='approved'){for(const row of targets.filter(row=>['annual','sick','unpaid'].includes(row.type))){try{const context=await GET('/admin/requests/'+row.id+'/leave-context');leaves.push({row,context});}catch(error){warnings.push('درخواست #'+row.id+': '+(error.message||'خلاصه مرخصی در دسترس نیست'));}}}
      setReview({ids:targets.map(row=>row.id),status,note,leaves,warnings,targets});
    }catch(error){setActionMessage(error.message||'اطلاعات مرخصی دریافت نشد؛ تأیید انجام نشد.');}finally{setReviewLoading(false);}
  };
  const act=(id,status)=>prepare([id],status); const del=id=>prepare([id],'delete');
  useEffect(()=>{ db.usersLite().then(u=>setUsers(u||[])).catch(()=>{}); },[]);
  useEffect(()=>{if(calendarTab)return;setSelected([]);load();},[fStatus,calendarTab]);
  const qs=()=>{ const p=[]; if(fFrom||fTo)p.push("date_basis="+dateBasis); if(fUser)p.push("user_id="+fUser); if(fReviewer)p.push("pending_on="+encodeURIComponent(fReviewer)); if(fType)p.push("type="+fType); if(fStatus)p.push("status="+fStatus); if(fFrom)p.push("from="+encodeURIComponent(fFrom)); if(fTo)p.push("to="+encodeURIComponent(fTo)); if(search.trim())p.push("q="+encodeURIComponent(search.trim())); return p.length?"?"+p.join("&"):""; };
  const load=async(options={})=>{if(options.query==null&&fFrom&&fTo&&fFrom>fTo){setActionMessage('ابتدای بازه باید قبل از پایان آن باشد');return;}const version=++loadVersion.current;setLoading(true);setLoadError("");if(!options.keepReview)setReview(null);try{const query=options.query??qs(); const data=await db.adminRequests(query);if(version===loadVersion.current){setAppliedQuery(query);setRows(data||[]);setSelected(previous=>previous.filter(id=>(data||[]).some(row=>row.id===id)));}}catch(error){if(version===loadVersion.current){setRows([]);setSelected([]);setLoadError(error.message||'دریافت درخواست‌ها ناموفق بود');setActionMessage(error.message||'دریافت درخواست‌ها ناموفق بود');}}finally{if(version===loadVersion.current)setLoading(false);}};
  const hm=(m)=>m!=null?`${fa(Math.floor(m/60))}:${String(m%60).padStart(2,"0")}`:"—";
  const exportExcel=async()=>{ if(exporting)return;setExporting(true);try{ const res=await _fetchWithAuth(`${API_BASE}/admin/requests/export${appliedQuery}`); if(!res.ok)throw new Error("خطا"); const blob=await res.blob(); const a=document.createElement("a"); const url=URL.createObjectURL(blob); a.href=url; a.download="درخواستهای_پرسنل.xlsx"; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000); }catch(e){setActionMessage(e.message||"دریافت اکسل ناموفق بود");}finally{setExporting(false);} };
  return(<div className="panel admin-workspace-page admin-list-page admin-requests-page requests-v4" dir="rtl"><style>{personnelRequestsV4Styles}</style><div className="request-page-head"><div><span className="request-page-eyebrow">مدیریت منابع انسانی</span><h3>درخواست‌های پرسنل</h3><p>بررسی، پیگیری و مدیریت درخواست‌های ثبت‌شده</p></div>{!calendarTab&&<div className="request-page-count" role="status"><strong>{fa(rows.length)}</strong><span>درخواست در فهرست</span></div>}</div>{detailId!=null&&<RequestDetails key={detailId} requestId={detailId} onClose={()=>setDetailId(null)}/>}{editId!=null&&<ApprovedRequestEditor key={editId} requestId={editId} users={users} onClose={()=>{setEditId(null);setBusyId(null);}} onSaved={async()=>{setEditId(null);setBusyId(null);setDetailId(null);setActionMessage('درخواست تأییدشده اصلاح شد.');await load();}}/>}
    <div role="tablist" aria-label="بخش‌های درخواست‌های پرسنل" className="request-status-tabs">{[["pending","در انتظار بررسی"],["approved","تأییدشده"],["rejected","ردشده"]].map(([key,title])=><button role="tab" aria-selected={!calendarTab&&fStatus===key} className={!calendarTab&&fStatus===key?"request-status-active":""} key={key} disabled={!!busyId||reviewLoading||!!review} onClick={()=>{if(!calendarTab&&key===fStatus)return;loadVersion.current++;setLoading(false);setSelected([]);setRows([]);setCalendarTab(false);setFStatus(key);}}>{title}</button>)}<button type="button" role="tab" aria-selected={calendarTab} className={calendarTab?"request-status-active":""} disabled={!!busyId||reviewLoading||!!review||detailId!=null} onClick={()=>{if(calendarTab)return;loadVersion.current++;setLoading(false);setSelected([]);setCalendarTab(true);}}>شیفت کاری نیروهای جایگزین</button></div>{calendarTab?<section className="shift-manager-v3" role="tabpanel" aria-label="شیفت کاری نیروهای جایگزین"><style>{shiftManagerV3Styles}</style><div className="sm-content"><SubstituteCalendar/></div></section>:<><div className="request-bulk-toolbar" hidden={!selected.length}><label><input type="checkbox" aria-label="انتخاب همه درخواست‌های نمایش‌داده‌شده" disabled={!!busyId||reviewLoading||loading} checked={rows.length>0&&rows.every(row=>selected.includes(row.id))} onChange={event=>setSelected(event.target.checked?rows.map(row=>row.id):[])}/> انتخاب همهٔ نتایج نمایش‌داده‌شده</label><span>{fa(selected.filter(id=>rows.some(row=>row.id===id)).length)} انتخاب</span>{[['approved','تأیید گروهی'],['rejected','رد گروهی'],['delete','حذف گروهی']].map(([status,title])=><button className={status==="approved"?"btn p":"btn g"} key={status} disabled={!!busyId||reviewLoading||loading||!selected.length} onClick={()=>prepare(selected,status)}>{title}</button>)}</div>
    {reviewLoading&&<p role="status">در حال دریافت اطلاعات مرخصی…</p>}{actionMessage&&<p role={failures.length?'alert':'status'} className={failures.length?'workspace-inline-error':'request-action-feedback'}>{faPlain(actionMessage)}</p>}
    {review&&<Modal className="personnel-request-dialog" style={{width:"min(94vw,960px)",maxHeight:"92vh",overflowY:"auto"}} title={review.status==='delete'?'حذف درخواست‌ها':review.status==='approved'?'بررسی و تأیید درخواست‌ها':'رد درخواست‌ها'} onClose={()=>{if(!busyId)setReview(null);}}><p>{fa(review.ids.length)} درخواست {review.status==='delete'?'حذف خواهند شد؛ این عملیات قابل بازگشت نیست.':'بررسی خواهند شد. درخواست‌های در انتظار و درخواست‌های ردشدهٔ انتخاب‌شده، طبق سیاست کاری بررسی می‌شوند.'}</p><div className="pr-review-targets">{review.targets.map(row=><article key={row.id}><strong>{row.requester}</strong><span>{TY[row.type]||row.type} · #{fa(row.id)}</span><span>{faPlain(row.from_jdate||row.the_date||"—")}{row.to_jdate&&row.to_jdate!==row.from_jdate?" تا "+faPlain(row.to_jdate):""}</span><p>{row.reason||"بدون توضیحات"}</p></article>)}</div>{review.warnings?.length>0&&<p role="alert" className="workspace-inline-error">خلاصهٔ مرخصی برای برخی درخواست‌ها در دسترس نیست ({faPlain(review.warnings.join(' | '))}). تأیید همچنان در سرور بر اساس سیاست کاری کنترل می‌شود.</p>}{reviewError&&<div role="alert" className="request-review-errors"><strong>{reviewError}</strong><ul>{failures.map(item=><li key={item.id}><b>درخواست {fa(item.id)}:</b> {faPlain(item.message)}</li>)}</ul></div>}{review.leaves.map(({row,context})=><section className="leave-review" key={row.id}><h4>{row.requester} — {TY[row.type]}</h4><RequestLeaveUsage key={row.id} requestId={row.id} initialContext={context}/><p>از ابتدای ماه جاری: {faPlain(context.year+'/'+context.month)}</p>{Object.entries(context.balance||{}).filter(([key])=>key.startsWith(row.type+'_')).map(([key,value])=><p key={key}>{key.endsWith('daily')?'روزانه (روز)':'ساعتی (ساعت)'}: مصرف ماه {fa(value.used_month)} · در انتظار ماه {fa(value.pending_month||0)} · باقی‌مانده ماه {value.left_month==null?'سقف تعیین نشده':fa(value.left_month)} · مصرف سال {fa(value.used_year)} · در انتظار سال {fa(value.pending_year)} · باقی‌مانده سال {value.left_year==null?'سقف تعیین نشده':fa(value.left_year)}</p>)}<p className="muted">مانده طبق سیاست جاری محاسبه شده و درخواست‌های در انتظار را نیز در نظر می‌گیرد.</p><div className="table-wrap"><table><thead><tr><th>نوع</th><th>از</th><th>تا</th><th>وضعیت</th></tr></thead><tbody>{(context.requests||[]).map(item=><tr key={item.id}><td>{TY[item.type]||item.type}</td><td>{faPlain(item.from_jdate||item.the_date)}</td><td>{faPlain(item.to_jdate||item.the_date)}</td><td>{ST[item.status]?.[0]||item.status}</td></tr>)}</tbody></table></div>{!(context.requests||[]).length&&<p>درخواستی از ابتدای ماه ثبت نشده است.</p>}</section>)}{review.status!=='delete'&&<label style={{display:'grid',gap:8,margin:'16px 0'}}>{review.status==='rejected'?'علت رد درخواست (اختیاری)':'یادداشت تأییدکننده (اختیاری)'}<textarea className="input" rows={3} value={review.note||''} disabled={!!busyId} onChange={event=>setReview(previous=>previous?{...previous,note:event.target.value}:previous)} placeholder="توضیحات مسئول بررسی"/></label>}<div style={{display:'flex',flexWrap:'wrap',gap:8,justifyContent:'flex-end',marginTop:16}}><button type="button" className="btn g" disabled={!!busyId} onClick={()=>setReview(null)}>انصراف</button><button type="button" className="btn p" disabled={!!busyId} onClick={()=>execute(review.ids,review.status)}>{busyId?'در حال پردازش…':review.status==='delete'?'حذف نهایی':review.status==='rejected'?'رد درخواست':'تأیید نهایی'}</button></div></Modal>}

    <div className="request-filter-shell"><div className="request-filter-heading"><div><strong>جست‌وجو و فیلتر درخواست‌ها</strong><small>نام نیرو یا مسئول جاری را تایپ کنید؛ نتیجه‌های مشابه بلافاصله نمایش داده می‌شوند.</small></div><button type="button" className="btn g" disabled={loading||!!busyId||reviewLoading} onClick={()=>{setFUser('');setUserQuery('');setFReviewer('');setReviewerQuery('');setFType('');setDateBasis('effective');setFFrom('');setFTo('');setSearch('');setSelected([]);load({query:"?status="+encodeURIComponent(fStatus)});}}>پاک‌کردن فیلترها</button></div>
    <div className="pr-quick-search"><label>جست‌وجوی درخواست<input type="search" className="input" placeholder="نام نیرو، توضیحات یا شماره درخواست" value={search} onChange={e=>{setSearch(e.target.value);setSelected([]);}} onKeyDown={e=>{if(e.key==="Enter")load();}}/></label><button type="button" className="btn p" disabled={loading||!!busyId||reviewLoading} onClick={()=>load()}>جست‌وجو و اعمال فیلتر</button><button type="button" className="btn g" aria-expanded={advanced} onClick={()=>setAdvanced(v=>!v)}>فیلترهای پیشرفته {advanced?"−":"+"}</button><button type="button" className="btn g" disabled={loading||exporting||!!busyId||reviewLoading||!!loadError} onClick={exportExcel}>{exporting?"در حال دریافت…":"خروجی اکسل"}</button></div><div className="pr-filter-summary">{[fUser&&"نیرو: "+(selectedUser?selectedUser.first_name+" "+selectedUser.last_name:fa(fUser)),fReviewer&&"مسئول: "+(selectedReviewer?selectedReviewer.first_name+" "+selectedReviewer.last_name:"تعیین نشده"),fType&&TY[fType],fFrom&&"از "+faPlain(fFrom),fTo&&"تا "+faPlain(fTo)].filter(Boolean).map((v,i)=><span key={i}>{v}</span>)}{appliedQuery!==qs()&&!loading&&<small role="status">فیلترها تغییر کرده‌اند؛ برای اعمال، دکمه جست‌وجو را بزنید.</small>}</div><div className="filters request-filters" hidden={!advanced}>
      <div className="request-user-field"><label htmlFor="request-user-search">انتخاب نیرو</label><div className="request-user-search"><input id="request-user-search" className="input" type="search" autoComplete="off" value={userQuery} onChange={e=>setUserQuery(e.target.value)} placeholder="نام، نام کاربری یا شناسه نیرو" aria-describedby="request-user-help"/><span aria-hidden="true">⌕</span></div><small id="request-user-help">{userQuery?`${fa(matchingUsers.length)} نتیجهٔ نزدیک${matchingUsers.length===30?' (۳۰ مورد نخست)':''}`:selectedUser?'نیروی انتخاب‌شده در فیلتر اعمال می‌شود.':'برای نمایش تمام نیروها کادر را خالی بگذارید.'}</small>{selectedUser&&<div className="request-selected-user"><span>{selectedUser.first_name} {selectedUser.last_name} <small>#{fa(selectedUser.id)}</small></span><button type="button" aria-label="حذف فیلتر نیروی انتخاب‌شده" onClick={()=>selectUser('')}>×</button></div>}{userQuery.trim()&&<div className="request-user-results" role="group" aria-label="نتایج جستجوی نیرو">{matchingUsers.length?matchingUsers.map(u=><button type="button" key={u.id} onClick={()=>selectUser(u.id)}><strong>{u.first_name} {u.last_name}</strong><span>{u.username||'—'} · #{fa(u.id)}</span></button>):<p>نیرویی با این مشخصات یافت نشد.</p>}</div>}</div>
      <div className="request-user-field"><label htmlFor="request-reviewer-search">مسئول جاری</label><div className="request-user-search"><input id="request-reviewer-search" className="input" type="search" autoComplete="off" value={reviewerQuery} onChange={e=>setReviewerQuery(e.target.value)} placeholder="جست‌وجوی نام مسئول جاری" aria-describedby="request-reviewer-help"/><span aria-hidden="true">⌕</span></div><small id="request-reviewer-help">{reviewerQuery?`${fa(matchingReviewers.length)} نتیجهٔ نزدیک`:fReviewer==='unassigned'?'درخواست‌های فاقد مسئول جاری نمایش داده می‌شوند.':selectedReviewer?'درخواست‌های ارجاع‌شده به این مسئول نمایش داده می‌شوند.':'همهٔ مسئولان؛ برای انتخاب نام را تایپ کنید.'}</small>{fReviewer&&<div className="request-selected-user"><span>{fReviewer==='unassigned'?'مسئول تعیین نشده':`${selectedReviewer?.first_name||''} ${selectedReviewer?.last_name||''}`} {selectedReviewer&&<small>#{fa(selectedReviewer.id)}</small>}</span><button type="button" aria-label="حذف فیلتر مسئول جاری" onClick={()=>selectReviewer('')}>×</button></div>}{reviewerQuery.trim()&&<div className="request-user-results" role="group" aria-label="نتایج جستجوی مسئول جاری">{matchingReviewers.map(u=><button type="button" key={u.id} onClick={()=>selectReviewer(u.id)}><strong>{u.first_name} {u.last_name}</strong><span>{u.username||'—'} · #{fa(u.id)}</span></button>)}{!matchingReviewers.length&&<p>مسئولی با این مشخصات یافت نشد.</p>}</div>}<button type="button" className="request-unassigned-button" onClick={()=>selectReviewer('unassigned')}>فقط درخواست‌های بدون مسئول</button></div>
      <label>نوع درخواست<select className="input" value={fType} onChange={e=>{setFType(e.target.value);setSelected([]);}}><option value="">همهٔ انواع</option>{Object.entries(TY).map(([k,t])=><option key={k} value={k}>{t}</option>)}</select></label>

      <label>مبنای تاریخ<select className="input" value={dateBasis} onChange={e=>{setDateBasis(e.target.value);setSelected([]);}}><option value="effective">تاریخ اجرای درخواست</option><option value="created">تاریخ ثبت درخواست</option></select></label>
      <label>از تاریخ <JDate value={fFrom} onChange={value=>{setFFrom(value);setSelected([]);}} placeholder="تاریخ شروع"/></label>
      <label>تا تاریخ <JDate value={fTo} onChange={value=>{setFTo(value);setSelected([]);}} placeholder="تاریخ پایان"/></label>
    </div></div>
    <p className="muted">{fa(rows.length)} درخواست نمایش داده می‌شود؛ حداکثر ۵۰۰ نتیجهٔ آخر (خروجی XLSX حداکثر ۵۰۰۰ مورد). برای نتایج قدیمی‌تر بازهٔ تاریخ را محدود کنید.</p>
    {loading?<p className="request-state" role="status">در حال بارگذاری درخواست‌ها…</p>:loadError?<p className="request-state" role="alert">{loadError} <button className="btn g" onClick={()=>load()}>تلاش مجدد</button></p>:rows.length===0?<p className="request-state">درخواستی با این فیلترها یافت نشد.</p>:
    <><div className="request-table-hint">برای مرتب‌سازی روی عنوان ستون بزنید. عنوان‌ها هنگام پیمایش ثابت می‌مانند.</div>
    <div className="table-wrap request-results-table" role="region" aria-label="فهرست درخواست‌های پرسنل؛ قابل پیمایش افقی و عمودی" tabIndex={0}><table><thead><tr><th><input type="checkbox" aria-label="انتخاب تمام ردیف‌ها از سرستون" title="انتخاب همه" disabled={!!busyId||reviewLoading||loading} checked={rows.length>0&&rows.every(row=>selected.includes(row.id))} onChange={event=>setSelected(event.target.checked?rows.map(row=>row.id):[])}/></th><th>{column('requester','شماره / نیرو')}</th><th>{column('type','نوع')}</th><th>{column('unit','واحد')}</th><th>{column('date','تاریخ')}</th><th>{column('time','ساعت')}</th><th>{column('minutes','مدت')}</th><th>{column('status','وضعیت')}</th><th>{column('approver','تأییدکننده قبلی')}</th><th>{column('pending_on_name','مسئول جاری')}</th><th>{column('reason','توضیحات')}</th><th>عملیات</th></tr></thead><tbody>
      {visibleRows.map(r=>{ const st=ST[r.status]||["—","b-pending"]; return(<tr key={r.id}>
        <td><input type="checkbox" aria-label={"انتخاب درخواست "+r.id} checked={selected.includes(r.id)} disabled={!!busyId||reviewLoading} onChange={event=>setSelected(previous=>event.target.checked?[...previous,r.id]:previous.filter(id=>id!==r.id))}/></td><td><small>#{fa(r.id)}</small><br/>{r.requester}</td><td>{TY[r.type]||r.type}</td><td>{r.unit==="hourly"?"ساعتی":r.unit==="daily"?"روزانه":"—"}</td>
        <td style={{whiteSpace:"nowrap"}}>{faPlain(r.the_date||r.from_jdate)}{r.to_jdate&&r.to_jdate!==r.from_jdate?` تا ${faPlain(r.to_jdate)}`:""}</td>
        <td style={{whiteSpace:"nowrap"}}>{faPlain(r.from_time?`${r.from_time}–${r.to_time}`:(r.in_time||r.out_time)?`${r.in_time||"—"}/${r.out_time||"—"}`:"—")}</td>
        <td>{r.type!=="manual"&&r.unit==="daily"?fa(Math.round(Number(r.minutes||0)/480*100)/100)+" روز":faPlain(hm(r.minutes))}</td><td><span className={"badge "+st[1]}>{st[0]}</span></td>
        <td>{(r.approver||"").trim()||"—"}</td><td><span className={r.status==='pending'?'request-current-reviewer':''}>{r.status==='pending'?(r.pending_on_name||'تعیین نشده'):'—'}</span></td><td className="request-note-cell" title={faPlain(r.reason||'')}>{faPlain(r.reason||"")}{r.approver_note?` | پاسخ: ${faPlain(r.approver_note)}`:""}{r.attachment_name?" · پیوست":""}</td><td className="request-row-actions"><button className="btn g" onClick={()=>setDetailId(r.id)}>جزئیات</button>{r.status==="approved"&&<button className="btn g" disabled={!!busyId||reviewLoading||loading} onClick={()=>{setDetailId(null);setBusyId("edit");setEditId(r.id);}}>ویرایش</button>}{["pending","rejected"].includes(r.status)&&<><button className="btn p" disabled={!!busyId||reviewLoading} onClick={()=>act(r.id,"approved")}>{r.status==="rejected"?"تأیید مجدد":"تأیید"}</button>{r.status==="pending"&&<button className="btn g" disabled={!!busyId||reviewLoading} onClick={()=>act(r.id,"rejected")}>رد</button>}</>}<button className="btn g" disabled={!!busyId||reviewLoading} onClick={()=>del(r.id)}>حذف</button></td>
      </tr>); })}
    </tbody></table></div><nav className="pr-pagination" aria-label="صفحه‌بندی درخواست‌ها"><span>{fa((currentPage-1)*pageSize+1)} تا {fa(Math.min(currentPage*pageSize,rows.length))} از {fa(rows.length)}</span><label>تعداد در صفحه <select className="input" value={pageSize} onChange={e=>setPageSize(Number(e.target.value))}>{[25,50,100].map(n=><option key={n} value={n}>{fa(n)}</option>)}</select></label><button className="btn g" disabled={currentPage<=1} onClick={()=>setPage(currentPage-1)}>قبلی</button><span>صفحه {fa(currentPage)} از {fa(pageCount)}</span><button className="btn g" disabled={currentPage>=pageCount} onClick={()=>setPage(currentPage+1)}>بعدی</button></nav></>}
    </>}
  </div>);
}

// گزارش ثبت حضور نیروها (چک‌این/چک‌اوت)
function StaffAttendance(){
  const now=new Date();const today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
  const [from,setFrom]=useState(today); const [to,setTo]=useState(today); const [rows,setRows]=useState([]); const [loading,setLoading]=useState(false); const [error,setError]=useState('');const [exporting,setExporting]=useState(false);
  const [fUser,setFUser]=useState(""); const [fLine,setFLine]=useState(""); const [fRole,setFRole]=useState(""); const [fMethod,setFMethod]=useState("");
  const [users,setUsers]=useState([]); const [lines,setLines]=useState([]); const [roles,setRoles]=useState([]);
  const M={gps:"موقعیت",wifi:"WiFi",manual:"دستی"};
  const qs=()=>{ const p=[]; const f=jFromIso?jFromIso(from):from, t2=jFromIso?jFromIso(to):to;
    p.push("from="+(f||from)); p.push("to="+(t2||to));
    if(fUser)p.push("user_id="+fUser); if(fLine)p.push("line_id="+fLine); if(fRole)p.push("role_id="+fRole); if(fMethod)p.push("method="+fMethod);
    return p.join("&"); };
  const load=()=>{ setLoading(true);setError(''); GET("/admin/staff-attendance?"+qs()).then(r=>setRows(r||[])).catch(e=>setError(e.message||'دریافت گزارش حضور ناموفق بود.')).finally(()=>setLoading(false)); };
  useEffect(()=>{load();
    db.usersLite().then(u=>setUsers(u||[])).catch(()=>{});
    db.lines&&db.lines().then(l=>setLines(l||[])).catch(()=>{});
    db.roles().then(r=>setRoles(r||[])).catch(()=>{});
  },[]);
  const fmtDur=(m)=>{ m=+m||0; const h=Math.floor(m/60), mm=m%60; return (h?fa(h)+" ساعت ":"")+fa(mm)+" دقیقه"; };
  const exportExcel=async()=>{setExporting(true);setError('');try{const res=await _fetchWithAuth(API_BASE+"/admin/staff-attendance/export?"+qs());if(!res.ok)throw new Error('دریافت خروجی اکسل ناموفق بود.');const blob=await res.blob();const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='گزارش_حضور_نیروها.xlsx';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}catch(e){setError(e.message||'خطا در خروجی اکسل');}finally{setExporting(false);}};
  return(<div className="panel admin-workspace-page staff-attendance-page"><div className="workspace-section-heading"><div><span>گزارش‌های حضور</span><h3>گزارش حضور نیروها</h3><p>مرور ورود، خروج و مدت حضور ثبت‌شده نیروها</p></div><span className="workspace-heading-count">{fa(rows.length)} رکورد</span></div>
    <div className="filters workspace-filterbar">
      <span className="label">از</span><JDate value={from} onChange={setFrom}/>
      <span className="label">تا</span><JDate value={to} onChange={setTo}/>
      <select className="input" style={{maxWidth:170}} value={fUser} onChange={e=>setFUser(e.target.value)}>
        <option value="">همهٔ کاربران</option>{users.map(u=><option key={u.id} value={u.id}>{u.first_name} {u.last_name}</option>)}</select>
      <select className="input" style={{maxWidth:140}} value={fRole} onChange={e=>setFRole(e.target.value)}>
        <option value="">همهٔ سمت‌ها</option>{roles.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select>
      <select className="input" style={{maxWidth:130}} value={fLine} onChange={e=>setFLine(e.target.value)}>
        <option value="">همهٔ خطوط</option>{lines.map(l=><option key={l.id} value={l.id}>خط {l.code}</option>)}</select>
      <select className="input" style={{maxWidth:120}} value={fMethod} onChange={e=>setFMethod(e.target.value)}>
        <option value="">همهٔ روش‌ها</option><option value="gps">موقعیت</option><option value="wifi">WiFi</option></select>
      <button className="btn p" disabled={loading} onClick={load}>اعمال فیلتر</button>
      <button className="btn g" disabled={loading||exporting} onClick={exportExcel}>{exporting?'در حال دریافت…':'⤓ خروجی اکسل'}</button>
    </div>
    {error&&<p className="workspace-inline-error" role="alert">{error}</p>}
    {loading?<p className="workspace-empty-state" role="status">در حال بارگذاری گزارش…</p>:rows.length?(
    <ResponsiveTable><thead><tr><th>نام</th><th>سمت</th><th>خط</th><th>روش</th><th>ورود</th><th>خروج</th><th>مدت</th></tr></thead>
    <tbody>{rows.map(r=><tr key={r.id}>
      <td>{r.name}</td><td>{r.role||"—"}</td><td>{r.line||"—"}</td>
      <td><span className="badge b-ok">{M[r.method]||r.method||"—"}</span></td>
      <td style={{whiteSpace:"nowrap"}}>{fj(r.check_in)}</td>
      <td style={{whiteSpace:"nowrap"}}>{r.check_out?fj(r.check_out):<span className="badge b-pending">در حال حضور</span>}</td>
      <td>{fmtDur(r.minutes)}</td>
    </tr>)}</tbody></ResponsiveTable>
    ):<p className="workspace-empty-state">{error?'نمایش آخرین داده‌های دریافت‌شده ممکن نیست.':'ثبت حضوری در این بازه یافت نشد.'}</p>}
  </div>);
}

// تاریخچهٔ پیامک‌ها: فهرست، وضعیت تحویل، خروجی اکسل
function SmsLog(){
  const localDate=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  const today=localDate(new Date());
  const weekAgo=localDate(new Date(Date.now()-7*86400000));
  const [from,setFrom]=useState(weekAgo); const [to,setTo]=useState(today); const [kind,setKind]=useState(""); const [sentBy,setSentBy]=useState("");
  const [users,setUsers]=useState([]);
  const [rows,setRows]=useState([]); const [loading,setLoading]=useState(false); const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [exporting,setExporting]=useState(false);
  const KIND={register:"ثبت‌نام",reset:"بازیابی رمز",driver:"به راننده",test:"آزمایشی"};
  const DELV={"-1":"ارسال نشده","1":"تحویل به گیرنده","2":"ناموفق","8":"تحویل به مخابرات","16":"عدم تحویل مخابرات","0":"نامشخص"};
  const load=()=>{ setLoading(true);setError(''); db.smsLog(from,to,kind,sentBy).then(r=>setRows(r||[])).catch(e=>setError(e.message||'دریافت تاریخچه پیامک ناموفق بود.')).finally(()=>setLoading(false)); };
  useEffect(()=>{load(); db.usersLite().then(u=>setUsers(u||[])).catch(()=>{});},[]);
  const refresh=async()=>{ setBusy(true); try{ const r=await db.smsRefreshStatus(from,to); if(r.ok)alert(`وضعیت ${fa(r.updated||0)} پیامک به‌روزرسانی شد.`+(r.note?("\n"+r.note):"")); else alert("خطا: "+(r.error||"")); load(); }catch(e){ alert(e.message||"خطا"); } setBusy(false); };
  const exportExcel=async()=>{ setExporting(true);setError('');try{
      const res=await fetch(`${API_BASE}/admin/sms-log/export?from=${from}&to=${to}${kind?`&kind=${kind}`:""}${sentBy?`&sent_by=${sentBy}`:""}`,{headers:tok()});
      if(!res.ok)throw new Error("خطا در دریافت فایل");
      const blob=await res.blob(); const a=document.createElement("a");const url=URL.createObjectURL(blob);
      a.href=url; a.download=`گزارش_پیامک_${from}_${to}.csv`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
    }catch(e){setError(e.message||"خطا در خروجی");}finally{setExporting(false);} };
  const delvBadge=(c)=>{ if(c===null||c===undefined)return <span className="muted">بررسی‌نشده</span>;
    const cls = (c==1)?"b-ok":((c==2||c==16)?"b-no":"b-pending"); return <span className={"badge "+cls}>{DELV[String(c)]||("کد "+c)}</span>; };
  return(<div className="panel admin-workspace-page admin-list-page sms-history-page"><div className="workspace-section-heading"><div><span>گزارش‌های ارتباطی</span><h3>تاریخچه پیامک‌های ارسالی</h3><p>سوابق ارسال و وضعیت تحویل پیامک‌ها</p></div><span className="workspace-heading-count">{fa(rows.length)} پیامک</span></div>
    <div className="filters workspace-filterbar">
      <span className="label">از</span><JDate value={from} onChange={setFrom}/>
      <span className="label">تا</span><JDate value={to} onChange={setTo}/>
      <select className="input" style={{maxWidth:150}} value={kind} onChange={e=>setKind(e.target.value)}>
        <option value="">همهٔ انواع</option><option value="driver">به راننده</option><option value="register">ثبت‌نام</option><option value="reset">بازیابی رمز</option><option value="test">آزمایشی</option>
      </select>
      <select className="input" style={{maxWidth:180}} value={sentBy} onChange={e=>setSentBy(e.target.value)}>
        <option value="">همهٔ فرستندگان</option>
        {users.map(u=><option key={u.id} value={u.id}>{u.first_name} {u.last_name}</option>)}
      </select>
      <button className="btn p" disabled={loading} onClick={load}>اعمال فیلتر</button>
      <button className="btn g" disabled={busy} onClick={refresh}>{busy?"در حال بررسی…":"به‌روزرسانی وضعیت تحویل"}</button>
      <button className="btn g" disabled={loading||exporting} onClick={exportExcel}>{exporting?'در حال دریافت…':'⤓ خروجی CSV'}</button>
    </div>
    {error&&<p className="workspace-inline-error" role="alert">{error}</p>}
    {loading?<p className="workspace-empty-state" role="status">در حال بارگذاری…</p>:rows.length?(
    <ResponsiveTable><thead><tr><th>تاریخ</th><th>گیرنده</th><th>نوع</th><th>وضعیت ارسال</th><th>وضعیت تحویل</th><th>فرستنده</th><th>متن</th></tr></thead>
    <tbody>{rows.map(r=><tr key={r.id}>
      <td style={{whiteSpace:"nowrap"}}>{fj(r.created_at)}</td>
      <td dir="ltr">{r.to_mobile}</td>
      <td>{KIND[r.kind]||r.kind||"—"}</td>
      <td>{r.status==="ok"?<span className="badge b-ok">ارسال‌شده</span>:<span className="badge b-no">خطا</span>}</td>
      <td>{delvBadge(r.delivery_code)}</td>
      <td>{(r.sender||"").trim()||"—"}</td>
      <td style={{maxWidth:280,fontSize:12,color:"var(--muted)"}}>{(r.body||"").slice(0,80)}{(r.body||"").length>80?"…":""}</td>
    </tr>)}</tbody></ResponsiveTable>
    ):<p className="workspace-empty-state">پیامکی در این بازه ثبت نشده است.</p>}
    <p style={{fontSize:12,color:"var(--muted)",marginTop:10}}>توجه: بررسی وضعیت تحویل از سمت مخابرات فقط تا ۷ روز پس از ارسال امکان‌پذیر است.</p>
  </div>);
}

// تنظیم قالب و ارسال خودکار پیامک‌های انقضا (۴ نوع)
function ExpirySettings({v,setV,save}){
  const TYPES=[["taxi_lic","پروانهٔ تاکسیرانی"],["op_lic","پروانهٔ بهره‌برداری"],["inspection","معاینهٔ فنی"],["insurance","بیمهٔ شخص ثالث"]];
  const [lines,setLines]=useState([]); const [open,setOpen]=useState("taxi_lic");
  useEffect(()=>{ db.lines().then(l=>setLines(l||[])).catch(()=>{}); },[]);
  const cfg=v.sms_expiry||{};
  const get=(t)=>cfg[t]||{template:"",auto_enabled:false,days:30,lines:["all"]};
  const setT=(t,patch)=>setV({...v,sms_expiry:{...cfg,[t]:{...get(t),...patch}}});
  const toggleLine=(t,id)=>{ const c=get(t); let ls=Array.isArray(c.lines)?c.lines.filter(x=>x!=="all"):[]; ls=ls.includes(id)?ls.filter(x=>x!==id):[...ls,id]; setT(t,{lines:ls.length?ls:["all"]}); };
  const DEFAULT="تاکسیران گرامی {name}\n{lic} شما در مورخ {expire} {verb}؛ لطفاً هرچه سریع‌تر با مراجعه به شرکت {company} واقع در {address} مراجعه نمایید و یا با شماره {phone} تماس حاصل نمایید.";
  return(<div>
    <p style={{fontSize:13,color:"var(--muted)",marginBottom:10}}>متغیرها: <code dir="ltr">{"{name}"}</code> نام، <code dir="ltr">{"{expire}"}</code> تاریخ انقضا، <code dir="ltr">{"{lic}"}</code> نوع پروانه، <code dir="ltr">{"{verb}"}</code> (می‌شود/شده است)، <code dir="ltr">{"{company}"}</code>، <code dir="ltr">{"{address}"}</code>، <code dir="ltr">{"{phone}"}</code></p>
    <div className="tabbar" style={{flexWrap:"wrap"}}>{TYPES.map(([k,t])=><button key={k} className={"tabbtn"+(open===k?" on":"")} onClick={()=>setOpen(k)}>{t}</button>)}</div>
    {TYPES.filter(([k])=>k===open).map(([k,t])=>{ const c=get(k); const ls=Array.isArray(c.lines)?c.lines:["all"]; const allLines=ls.includes("all"); return(<div key={k} style={{marginTop:12}}>
      <div className="label">متن پیامک {t}:</div>
      <textarea className="input" rows="4" placeholder={DEFAULT} value={c.template||""} onChange={e=>setT(k,{template:e.target.value})}/>
      <button className="btn g" style={{marginTop:6}} onClick={()=>setT(k,{template:DEFAULT})}>درج متن پیش‌فرض</button>
      <div className="card-p" style={{marginTop:12}}>
        <label className="row" style={{gap:8,marginBottom:8}}><input type="checkbox" checked={!!c.auto_enabled} onChange={e=>setT(k,{auto_enabled:e.target.checked})}/><b>ارسال خودکار روزانه</b></label>
        <div className="row" style={{gap:10,flexWrap:"wrap",alignItems:"flex-end"}}>
          <div><label className="label">ارسال برای انقضای تا چند روز آینده</label><input className="input" type="number" min="1" style={{maxWidth:110}} value={c.days??30} onChange={e=>setT(k,{days:Math.max(1,+e.target.value||1)})}/></div>
        </div>
        <div className="label" style={{marginTop:10}}>خطوط مشمول ارسال خودکار:</div>
        <label className="row" style={{gap:6,margin:"6px 0"}}><input type="checkbox" checked={allLines} onChange={()=>setT(k,{lines:["all"]})}/>همهٔ خطوط</label>
        {!allLines&&<div className="chiprow">{lines.map(l=><label key={l.id} className="chip" style={{cursor:"pointer",background:ls.includes(l.id)?"var(--brand)":"",color:ls.includes(l.id)?"#fff":""}}><input type="checkbox" style={{marginInlineEnd:4}} checked={ls.includes(l.id)} onChange={()=>toggleLine(k,l.id)}/>خط {l.code}</label>)}</div>}
      </div>
    </div>); })}
    <div className="row" style={{gap:10,marginTop:14}}><button className="btn p" onClick={save}>ذخیرهٔ تنظیمات انقضا</button></div>
    <p style={{fontSize:12,color:"var(--muted)",marginTop:10}}>برای ارسال خودکار، یک Cron روزانه به آدرس <code dir="ltr">/api/cron/sms-expiry?key=کلید</code> تنظیم کنید (کلید = <code dir="ltr">cron_key</code> در تنظیمات). از ارسال تکراری به یک شماره طی ۷ روز جلوگیری می‌شود.</p>
  </div>);
}

// ارسال پیامک: تب رانندگان + تب‌های انقضای پروانه/معاینه/بیمه
function SmsReview({message,count,children,label="گیرنده",note="",lineScope=null}){
  const body=String(message||"");
  const unicode=/[^\x0A\x0C\x0D\x20-\x5F\x61-\x7E]/.test(body);
  const weights=Array.from(body,c=>unicode?c.length:("^{}\\[]~|\f".includes(c)?2:1));
  const units=weights.reduce((n,w)=>n+w,0);
  let parts=units?1:0;
  if(units>(unicode?70:160)){
    const limit=unicode?67:153;let used=0;
    for(const weight of weights){if(used+weight>limit){parts++;used=0;}used+=weight;}
  }
  return <section className="sms-review" aria-label="خلاصه ارسال">
    <div className="sms-review-stats" aria-live="polite">
      <div><small>{label}</small><strong>{fa(count||0)}</strong></div>
      <div><small>نویسه</small><strong>{fa(body.length)}</strong></div>
      <div><small>پارت تقریبی هر متن</small><strong>{fa(parts)}</strong></div>
    </div>
    {lineScope&&<div className="sms-review-lines"><span className="label">محدوده خطوط گیرندگان</span>{lineScope}</div>}
    {body&&<details className="sms-message-preview"><summary>پیش‌نمایش پیامک</summary><div className="sms-phone-preview"><span>پیامک سامانه خطیار</span><p>{body}</p></div></details>}
    {note&&<p className="muted">{note}</p>}
    <div className="sms-actionbar">{children}</div>
  </section>;
}
function normalizeSmsMobile(value){
  const s=String(value??"").trim().replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[\s()-]+/g,"");
  const m=s.match(/^(?:\+98|0098|98|0)?(9[0-9]{9})$/);
  return m?"0"+m[1]:null;
}
function smsMobileTokens(raw){return String(raw??"").split(/[\s,;،]+/).filter(Boolean);}
function smsWebKey(ref,driverIds,mobiles,message){
  const signature=JSON.stringify([driverIds.map(Number).sort((a,b)=>a-b),mobiles.map(String).sort(),message.trim()]);
  if(ref.current?.signature!==signature){
    const key=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,"0")).join("");
    ref.current={signature,key};
  }
  return ref.current.key;
}
function smsWebResultText(r){
  return "عملیات "+fa(r.operation_id)+" ثبت شد: "+fa(r.queued||0)+" در صف، "+fa(r.sent||0)+" ارسال موفق، "+fa(r.failed||0)+" ناموفق، "+fa(r.cancelled||0)+" لغوشده، "+fa(r.unknown||0)+" نامشخص"+(r.invalid?"، "+fa(r.invalid)+" شماره نامعتبر":"")+(r.duplicate?" (درخواست قبلاً ثبت شده است)":"")+".";
}
function smsWebPollDelay(worker){
  const ms=Number(worker?.retry_after_ms);
  return Number.isFinite(ms)&&ms>=5500?Math.min(30000,ms):10000;
}
function SmsWebProgress({initial,onClose,onUpdate,onCreditChanged,autoStart=true}){
  const [status,setStatus]=useState(initial),[error,setError]=useState(""),[retry,setRetry]=useState(0),[open,setOpen]=useState(true);
  const id=initial.operation_id;
  const updateRef=useRef(onUpdate);updateRef.current=onUpdate;
  useEffect(()=>{
    if(!open||!autoStart)return;
    let active=true,timer;
    setError("");
    const poll=async()=>{
      try{
        // The owner-scoped process endpoint already reads authoritative
        // status and processes at most one bounded batch. Avoid a redundant GET.
        const next=await db.smsWebProcess(id);
        if(!active)return;
        if(!next?.ok||Number(next.operation_id)!==Number(id))throw new Error("وضعیت پردازش معتبر نیست");
        setStatus(next);updateRef.current?.(next);
        if(Number(next.queued)>0)timer=setTimeout(poll,smsWebPollDelay(next.worker));
      }catch(e){if(active)setError(e.message||"دریافت وضعیت ارسال ناموفق بود");}
    };
    if(Number(status.queued)>0||retry>0)timer=setTimeout(poll,retry>0?0:250);
    return()=>{active=false;clearTimeout(timer);};
  },[id,retry,open,autoStart]);
  const total=Number(status.total)||0,queued=Number(status.queued)||0;
  const percent=total>0?Math.max(0,Math.min(100,Math.floor((total-queued)*100/total))):0;
  const creditNotified=useRef(false);
  useEffect(()=>{
    if(queued===0&&!creditNotified.current&&total>0){
      creditNotified.current=true;onCreditChanged?.();
    }
  },[queued,total,onCreditChanged]);
  const close=()=>{if(queued>0&&(Number(status.sent)>0||Number(status.unknown)>0))onCreditChanged?.();setOpen(false);onClose?.();};
  if(!open)return <button type="button" className="btn g" style={{marginTop:12}} onClick={()=>setOpen(true)}>مشاهده و ادامه وضعیت عملیات {fa(id)}</button>;
  return <Modal title="پیشرفت ارسال پیامک" onClose={close} style={{maxWidth:520,width:"92vw"}}>
    <div dir="rtl" role="status" aria-live="polite" style={{padding:16,textAlign:"center"}}>
      <div style={{fontSize:38,fontWeight:800,color:"var(--brand,#087f5b)"}}>{fa(percent)}٪</div>
      <strong>{queued>0?"در حال پردازش صف ارسال":"پردازش صف پایان یافت"}</strong>
      <progress max={100} value={percent} aria-label="درصد پردازش گیرندگان" style={{width:"100%",height:18,margin:"16px 0",accentColor:"#087f5b"}}/>
      <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:8,textAlign:"right"}}>
        {[["کل گیرندگان",total],["در انتظار / پردازش",queued],["ارسال موفق",status.sent],["ناموفق",status.failed],["لغوشده",status.cancelled],["نامشخص",status.unknown]].map(([label,n])=><div key={label} style={{padding:10,border:"1px solid var(--line)",borderRadius:9}}>{label}: <b>{fa(n||0)}</b></div>)}
      </div>
      <div className="muted" style={{fontSize:12,marginTop:8}}>{smsWebResultText(status)}</div>
      {!!status.errors?.length&&<div style={{textAlign:"right",marginTop:10}}>{status.errors.map((item,i)=><p key={i} className="muted">{fa(item.n)} گیرنده: {item.error}</p>)}</div>}
      <p className="muted" style={{fontSize:12,lineHeight:1.9,marginTop:14}}>درصد بر اساس تعیین تکلیف گیرندگان است؛ ارسال موفق به معنی تحویل قطعی به گوشی نیست. بستن پنجره عملیات را لغو نمی‌کند.</p>
      {error&&<p role="alert" className="workspace-inline-error">{error} <button type="button" className="btn g" onClick={()=>setRetry(n=>n+1)}>ادامه پردازش</button></p>}
      <button type="button" className="btn p" onClick={close}>{queued>0?"بستن و مراجعه به صف ارسال":"بستن"}</button>
    </div>
  </Modal>;
}
function SmsWebQueue({active,onCreditChanged}){
  const [items,setItems]=useState([]),[loading,setLoading]=useState(false),[error,setError]=useState(""),[edit,setEdit]=useState(null),[progress,setProgress]=useState(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState("");
  const serial=useRef(0),retryKeys=useRef({}),retryInFlight=useRef(false);
  const load=async()=>{const seq=++serial.current;setLoading(true);setError("");try{const r=await db.smsWebQueue();if(seq===serial.current)setItems(r.items||[]);}catch(e){if(seq===serial.current)setError(e.message||"دریافت صف ناموفق بود");}finally{if(seq===serial.current)setLoading(false);}};
  useEffect(()=>{if(active)load();return()=>{serial.current++;};},[active]);
  const change=async row=>{setBusy(true);setError("");try{const r=await db.smsWebDetail(row.operation_id);if(!r.pending||r.pending!==r.total||r.attempted)throw new Error("ارسال آغاز شده و ویرایش دیگر مجاز نیست");setEdit({...r,numbers:r.mobiles.join("\n")});}catch(e){setError(e.message);}finally{setBusy(false);}};
  const save=async()=>{if(!edit||busy)return;setBusy(true);setError("");try{await db.smsWebEdit(edit.operation_id,{message:edit.body,mobiles:smsMobileTokens(edit.numbers)});setEdit(null);await load();}catch(e){setError(e.message);}finally{setBusy(false);}};
  const cancel=async row=>{if(busy||!confirm("لغو "+fa(row.pending)+" گیرنده در انتظار؟ پیامک‌های ارسال‌شده قابل بازگشت نیستند."))return;setBusy(true);setError("");try{await db.smsWebCancel(row.operation_id);await load();}catch(e){setError(e.message);}finally{setBusy(false);}};
  const retryFailed=async row=>{
    if(busy||retryInFlight.current||row.queued||!row.retryable)return;
    if(!confirm("ارسال مجدد "+fa(row.retryable)+" پیامک ناموفق قطعی با همان متن و گیرنده؟ موارد موفق، لغوشده و نامشخص ارسال نمی‌شوند. اعتبار و سهمیه دوباره بررسی می‌شود."))return;
    retryInFlight.current=true;setBusy(true);setError("");setNotice("");
    const id=row.operation_id;
    try{
      let request=retryKeys.current[id];
      if(!request||request.expected_attempted!==Number(row.attempted)){
        request={idempotency_key:Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,"0")).join(""),expected_attempted:Number(row.attempted)||0};
        retryKeys.current[id]=request;
      }
      const next=await db.smsWebRetryFailed(id,request);
      if(!next?.ok||Number(next.operation_id)!==Number(id))throw new Error("ثبت ارسال مجدد تأیید نشد");
      delete retryKeys.current[id];
      setItems(prev=>prev.map(item=>item.operation_id===id?{...item,...next}:item));
      setNotice(next.duplicate?"درخواست ارسال مجدد قبلاً ثبت شده است.":fa(next.requeued||0)+" پیامک به صف بازگشت"+(next.skipped_recipients?"؛ "+fa(next.skipped_recipients)+" مورد به علت تغییر شماره یا دسترسی کنار گذاشته شد.":"."));
      if(next.queued)setProgress(next);
      onCreditChanged?.();
    }catch(e){setError(e.message||"ثبت ارسال مجدد ناموفق بود؛ دوباره تلاش کنید.");}
    finally{retryInFlight.current=false;setBusy(false);}
  };
  return <div dir="rtl">
    <div className="row" style={{justifyContent:"space-between",flexWrap:"wrap",gap:8}}><div><h4>صف ارسال پیامک</h4><p className="muted">عملیات حساب شما؛ ویرایش فقط پیش از نخستین ارسال، لغو برای موارد در انتظار و ارسال مجدد برای ناموفق‌های قطعی پس از پایان پردازش ممکن است.</p></div><button type="button" className="btn g" disabled={loading||busy} onClick={load}>تازه‌سازی</button></div>
    {notice&&<p role="status" className="sms-sender-info">{notice}</p>}
    {error&&!edit&&<p role="alert" className="workspace-inline-error">{error}</p>}
    {loading&&<p role="status">در حال دریافت صف…</p>}
    {!loading&&!items.length&&<p className="muted">عملیاتی ثبت نشده است.</p>}
    <div style={{display:"grid",gap:12}}>
      {items.map(row=><article key={row.operation_id} style={{border:"1px solid var(--line)",borderRadius:12,padding:14}}>
        <div className="row" style={{justifyContent:"space-between",gap:8,flexWrap:"wrap"}}><strong>عملیات {fa(row.operation_id)}</strong><span className="muted">{fa(row.created_at)}</span></div>
        <p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{row.body}</p>
        <p className="muted">کل: {fa(row.total)} | انتظار: {fa(row.pending)} | در حال پردازش: {fa(row.processing)} | موفق: {fa(row.sent)} | ناموفق: {fa(row.failed)} | لغو: {fa(row.cancelled)} | نامشخص: {fa(row.unknown)}</p>
        {!!row.unknown&&<p className="muted">موارد نامشخص به‌دلیل احتمال ثبت پیامک در پنل، مجدداً ارسال نمی‌شوند.</p>}
        {!!row.retryable&&!!row.queued&&<p className="muted">پس از پایان پردازش، ارسال مجدد ناموفق‌ها در دسترس است.</p>}
        <div className="row" style={{gap:8,flexWrap:"wrap"}}>
          {!row.queued&&!!row.retryable&&<button type="button" className="btn p" disabled={busy||loading} onClick={()=>retryFailed(row)}>ارسال مجدد ناموفق‌ها ({fa(row.retryable)})</button>}
          {!!row.queued&&<button type="button" className="btn p" disabled={busy} onClick={()=>setProgress(row)}>ادامه پردازش و نمایش درصد</button>}
          {!!row.pending&&row.pending===row.total&&!row.attempted&&<button type="button" className="btn g" disabled={busy} onClick={()=>change(row)}>ویرایش</button>}
          {!!row.pending&&<button type="button" className="btn g" disabled={busy} onClick={()=>cancel(row)}>لغو باقیمانده</button>}
        </div>
      </article>)}
    </div>
    {edit&&<Modal title={"ویرایش عملیات "+fa(edit.operation_id)} onClose={()=>{if(!busy){setEdit(null);setError("");}}} style={{maxWidth:600,width:"92vw"}}>
      <label className="label">متن پیامک</label><textarea className="input" rows={4} value={edit.body} disabled={busy} onChange={e=>setEdit(p=>({...p,body:e.target.value}))}/>
      <label className="label">شماره گیرندگان (هر شماره یک سطر)</label><textarea className="input" dir="ltr" rows={8} value={edit.numbers} disabled={busy} onChange={e=>setEdit(p=>({...p,numbers:e.target.value}))}/>
      {error&&<p role="alert" className="workspace-inline-error">{error}</p>}
      <div className="row" style={{gap:8,marginTop:12}}><button type="button" className="btn p" disabled={busy||!edit.body.trim()||!edit.numbers.trim()} onClick={save}>ذخیره تغییرات</button><button type="button" className="btn g" disabled={busy} onClick={()=>{setEdit(null);setError("");}}>انصراف</button></div>
    </Modal>}
    {progress&&active&&<SmsWebProgress key={progress.operation_id} initial={progress} onCreditChanged={onCreditChanged} onClose={()=>{setProgress(null);load();}} onUpdate={next=>setItems(prev=>prev.map(row=>row.operation_id===next.operation_id?{...row,...next}:row))}/>}
  </div>;
}
function SmsCustomList({onCreditChanged}={}){
  const [text,setText]=useState("");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const [result,setResult]=useState(null);
  const [fileInfo,setFileInfo]=useState(null);
  const sending=useRef(false),requestKey=useRef(null);
  const parseNumbers=raw=>Array.from(new Set(smsMobileTokens(raw).map(normalizeSmsMobile).filter(Boolean)));
  const numbers=parseNumbers(text);

  const onFile=async(e)=>{
    const file=e.target.files[0]; if(!file) return;
    try{
      const buf=await file.arrayBuffer();
      const wb=XLSX.read(buf,{type:"array"});
      const ws=wb.Sheets[wb.SheetNames[0]];
      const aoa=XLSX.utils.sheet_to_json(ws,{header:1,raw:false,defval:""});
      const flat=aoa.flat().map(x=>String(x||'').trim()).filter(Boolean);
      const found=parseNumbers(flat.join("\n"));
      setText(t=>(t.trim()?t.trim()+"\n":"")+found.join("\n"));
      setFileInfo({name:file.name,rows:aoa.length,found:found.length});
    }catch(err){ alert("خطا در خواندن فایل اکسل: "+(err.message||err)); }
    e.target.value="";
  };

  const doSend=async()=>{
    if(sending.current)return;
    if(!numbers.length){ alert("هیچ شمارهٔ معتبری در لیست یافت نشد."); return; }
    if(!message.trim()){ alert("متن پیامک را وارد کنید."); return; }
    if(!confirm(`ارسال پیامک به ${fa(numbers.length)} شماره؟ (متن یکسان برای همه ارسال می‌شود)`)) return;
    sending.current=true; setBusy(true); setResult(null);
    try {
      const tokens=smsMobileTokens(text),body=message.trim();
      const r=await db.smsSendMixed([],tokens,body,smsWebKey(requestKey,[],tokens,body));
      if(!r?.ok)throw new Error(r?.error||"ثبت ارسال تأیید نشد");
      requestKey.current=null;setResult(r);
    } catch(e){alert(e.message||"ثبت ارسال ناموفق بود؛ در تلاش دوباره همین درخواست بررسی می‌شود");onCreditChanged?.();}
    finally {sending.current=false;setBusy(false);}
  };

  return(<div>
    <p style={{fontSize:13,color:"var(--muted)",marginBottom:12}}>شماره‌ها را مستقیم تایپ/جای‌گذاری کنید (هر شماره در یک خط، یا جداشده با کاما/فاصله) یا یک فایل اکسل بارگذاری کنید — همهٔ سلول‌های همهٔ ستون‌ها بررسی و شماره‌های معتبر از میان آن‌ها استخراج می‌شوند. سپس متن دلخواه را بنویسید و ارسال کنید.</p>
    <div style={{marginBottom:10}}>
      <label className="label">لیست شماره‌ها</label>
      <textarea className="input" rows={6} style={{width:"100%",fontFamily:"monospace"}} value={text} onChange={e=>setText(e.target.value)}
        placeholder={"مثال:\n09121234567\n09359876543\nیا: 09121234567,09359876543"}/>
    </div>
    <div className="row" style={{gap:10,alignItems:"center",marginBottom:10,flexWrap:"wrap"}}>
      <label className="btn g" style={{cursor:"pointer"}}>📥 بارگذاری از فایل اکسل<input type="file" accept=".xlsx,.xls" hidden onChange={onFile}/></label>
      {fileInfo&&<span style={{fontSize:12,color:"var(--muted)"}}>از «{fileInfo.name}» ({fa(fileInfo.rows)} ردیف): {fa(fileInfo.found)} شمارهٔ معتبر یافت و به لیست بالا اضافه شد.</span>}
      {text&&<button className="btn g" onClick={()=>{setText("");setFileInfo(null);}}>پاک‌کردن لیست</button>}
    </div>
    <p style={{fontSize:13,marginBottom:14}}>تعداد شمارهٔ معتبر شناسایی‌شده: <b style={{color:numbers.length?"var(--ok)":"var(--danger)"}}>{fa(numbers.length)}</b></p>

    <div style={{marginBottom:10}}>
      <label className="label">متن پیامک (برای همهٔ شماره‌ها یکسان ارسال می‌شود)</label>
      <textarea className="input" rows={4} style={{width:"100%"}} value={message} onChange={e=>setMessage(e.target.value)} placeholder="متن دلخواه پیامک را اینجا بنویسید…"/>
    </div>

    <SmsReview count={numbers.length} message={message} note="ارسال توسط صف سامانه انجام می‌شود؛ نتیجه در تاریخچه پیامک ثبت خواهد شد."><button className="btn p" onClick={doSend} disabled={busy||!numbers.length||!message.trim()}>
      {busy?"در حال بررسی اعتبار و ثبت…":`✉ ارسال به ${fa(numbers.length)} شماره`}
    </button></SmsReview>

    {result&&<SmsWebProgress key={result.operation_id} initial={result} onCreditChanged={onCreditChanged}/>}
  </div>);
}

function SmsCreditOverview({revision=0}){
  const [snapshot,setSnapshot]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState("");
  const serial=useRef(0);
  const load=async()=>{
    const seq=++serial.current;setLoading(true);setError("");
    try{
      const r=await db.smsWebCapacity();
      if(seq!==serial.current)return;
      if(!r||!["ok","disabled","unavailable"].includes(r.status))throw new Error("پاسخ اعتبار پنل معتبر نیست");
      setSnapshot(r);
      if(r.status==="unavailable")setError("دریافت اعتبار پنل ناموفق بود؛ دوباره تلاش کنید.");
    }catch(e){if(seq===serial.current){setSnapshot(null);setError(e.message||"دریافت اعتبار پنل ناموفق بود");}}
    finally{if(seq===serial.current)setLoading(false);}
  };
  useEffect(()=>{load();return()=>{serial.current++;};},[]);
  // Wait until the provider's send interval has passed, then read once.
  useEffect(()=>{if(!revision)return;const timer=setTimeout(load,6000);return()=>clearTimeout(timer);},[revision]);
  const valid=!loading&&!error&&snapshot?.ok===true&&snapshot.credit!=null&&Number.isFinite(Number(snapshot.credit));
  const number=v=>valid&&v!=null&&Number.isFinite(Number(v))?fa(v):"—";
  const tariff=v=>Number(v)>0?fa(v)+" ریال / پارت":"تعرفه تنظیم نشده";
  const checked=valid&&Number.isFinite(Number(snapshot.checked_at))&&Number(snapshot.checked_at)>0?new Intl.DateTimeFormat("fa-IR",{hour:"2-digit",minute:"2-digit",timeZone:"Asia/Tehran"}).format(new Date(Number(snapshot.checked_at)*1000)):"";
  return <section className="sms-credit-overview" aria-label="اعتبار پنل پیامک" aria-busy={loading}>
    <div className="sms-credit-header">
      <div><h4>اعتبار پنل پیامک</h4><span className="muted">{checked?"آخرین دریافت: "+checked:"اعتبار حساب مشترک سامانه"}</span></div>
      <button type="button" className="btn g" onClick={load} disabled={loading}>{loading?"در حال دریافت…":"↻ به‌روزرسانی اعتبار"}</button>
    </div>
    <div className="sms-credit-grid" aria-live="polite">
      <div className="sms-credit-balance"><small>مانده اعتبار</small><strong>{number(snapshot?.credit)}{valid&&<span> ریال</span>}</strong></div>
      <div><small>پیامک فارسی باقی‌مانده</small><strong>{number(snapshot?.count_fa)}</strong><span>{loading||!snapshot?"":tariff(snapshot.cost_fa)}</span></div>
      <div><small>پیامک انگلیسی باقی‌مانده</small><strong>{number(snapshot?.count_en)}</strong><span>{loading||!snapshot?"":tariff(snapshot.cost_en)}</span></div>
    </div>
    {error&&<p role="alert" className="workspace-inline-error">{error}</p>}
    {!loading&&snapshot?.status==="disabled"&&<p role="status" className="muted">سرویس پیامک فعال نیست.</p>}
    {valid&&<p className="muted sms-credit-note">تعدادها بر اساس پیامک تک‌پارت و تعرفهٔ تنظیم‌شده هستند. قبل از ارسال، سامانه اعتبار واقعی و هزینه پیام‌های در صف و تمام گیرندگان این درخواست را بررسی می‌کند؛ در صورت ناکافی بودن اعتبار، ارسال متوقف می‌شود.</p>}
  </section>;
}
function SmsSend(){
  const TABS=[["drivers","به رانندگان"],["custom","لیست دلخواه (تایپی/اکسل)"],["bill_bulk","آبونمان (گروهی)"],["taxi_lic","پروانهٔ تاکسیرانی"],["op_lic","پروانهٔ بهره‌برداری"],["inspection","معاینهٔ فنی"],["insurance","بیمهٔ شخص ثالث"],["queue","صف ارسال"]];
  const [tab,setTab]=useState("drivers");
  const [visited,setVisited]=useState(["drivers"]);
  const [creditRevision,setCreditRevision]=useState(0);
  const refreshCredit=React.useCallback(()=>setCreditRevision(n=>n+1),[]);
  const activate=k=>{setVisited(prev=>prev.includes(k)?prev:[...prev,k]);setTab(k);};
  return(<div className="panel admin-workspace-page admin-form-page sms-workspace" dir="rtl">
    <header className="workspace-section-heading"><div><span>پیام‌ها و ارتباطات</span><h3>ارسال پیامک</h3><p>روش ارسال را انتخاب کنید و پیش از ارسال، گیرندگان و متن را بررسی کنید.</p></div></header>
    <div className="sms-sender-info"><strong>فرستنده: سرویس پیامکی سامانه</strong><span>شماره فرستنده را سرویس پیامکی تعیین می‌کند؛ خط تاکسیرانی فقط برای انتخاب گیرندگان است.</span></div>
    <SmsCreditOverview revision={creditRevision}/>
    <div className="tabbar sms-methods" aria-label="روش ارسال پیامک">
      {TABS.map(([k,t])=><button type="button" key={k} className={"tabbtn"+(tab===k?" on":"")} aria-pressed={tab===k} onClick={()=>activate(k)}>{t}</button>)}
    </div>
    {TABS.filter(([k])=>visited.includes(k)).map(([k,t])=><section key={k} hidden={tab!==k} className="sms-method-panel" aria-label={t}>
      {k==="drivers"?<SmsDrivers onCreditChanged={refreshCredit}/>:k==="custom"?<SmsCustomList onCreditChanged={refreshCredit}/>:k==="bill_bulk"?<SmsBillBulk onCreditChanged={refreshCredit}/>:k==="queue"?<SmsWebQueue active={tab===k} onCreditChanged={refreshCredit}/>:<SmsExpiry type={k} title={t} onCreditChanged={refreshCredit}/>}
    </section>)}
  </div>);
}

// Shared SMS line scope. Never interpret removal of the last line as "all".
function smsNextLineSelection(previous,id){
  if(id===null)return null;
  if(id==="")return [];
  const key=String(id),ids=(previous||[]).map(String);
  const next=ids.includes(key)?ids.filter(v=>v!==key):[...ids,key];
  return next.length?next:null;
}
function smsNormalizeLineSearch(value){
  return String(value??"").trim().toLowerCase().replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}
function smsLineChoices(lines,keyField="id"){
  const byKey=new Map();
  for(const line of lines||[]){
    const key=String(line[keyField]??"").trim();
    if(!key||byKey.has(key))continue;
    const code=String(line.code??key),route=[line.origin,line.destination].filter(Boolean).join(" ← ");
    byKey.set(key,{key,code,route});
  }
  return [...byKey.values()];
}
function smsSelectedLineChoices(choices,selection){
  const byKey=new Map(choices.map(line=>[line.key,line]));
  return (selection||[]).map(String).map(key=>byKey.get(key)||{key,code:key,route:""});
}
function smsLineScopeText(choices,selection){
  if(selection===null)return "هیچ خطی انتخاب نشده";
  if(!selection.length)return "همهٔ خطوط مجاز";
  return smsSelectedLineChoices(choices,selection).map(line=>"خط "+faPlain(line.code)).join("، ");
}
function SmsLineScope({choices,selection,onRemove,disabled=false,live=false}){
  const selected=smsSelectedLineChoices(choices,selection);
  const all=selection!==null&&!selection.length;
  return <div className="sms-line-scope">
    <div className="sms-line-scope-heading" aria-live={live?"polite":undefined}>
      <strong>{selection===null?"هیچ خطی انتخاب نشده":all?"همهٔ خطوط مجاز":fa(selected.length)+" خط انتخاب شده"}</strong>
      {all&&<span className="muted">بدون محدودیت به یک خط خاص</span>}
    </div>
    {selected.length>0&&<ul className="sms-line-selection-list" aria-label="خطوط انتخاب‌شده">
      {selected.map(line=><li key={line.key} className="sms-line-chip">
        <span><b>خط {faPlain(line.code)}</b>{line.route&&<small>{line.route}</small>}</span>
        {onRemove&&<button type="button" disabled={disabled} onClick={()=>onRemove(line.key)} aria-label={"حذف خط "+faPlain(line.code)}>×</button>}
      </li>)}
    </ul>}
  </div>;
}
function SmsLinePicker({choices,selection,onChange,pickerId,loading=false,error="",onRetry,disabled=false}){
  const [open,setOpen]=useState(false),[query,setQuery]=useState("");
  const trigger=useRef(null);
  const selectedKeys=new Set((selection||[]).map(String)),all=selection!==null&&!selection.length;
  const needle=smsNormalizeLineSearch(query);
  const filtered=choices.filter(line=>smsNormalizeLineSearch(line.code+" "+line.route).includes(needle));
  const close=()=>{setOpen(false);trigger.current?.focus();};
  const remove=key=>{onChange(key);trigger.current?.focus();};
  return <section className="sms-line-picker" aria-label="انتخاب خطوط تاکسیرانی" onKeyDown={event=>{if(open&&event.key==="Escape"){event.preventDefault();close();}}}>
    <div className="sms-line-picker-heading">
      <div><strong>خطوط تاکسیرانی</strong><small>خطوط موردنظر برای انتخاب گیرندگان پیامک</small></div>
      <button type="button" className="btn g sms-line-picker-trigger" ref={trigger} disabled={disabled} aria-expanded={open} aria-controls={pickerId+"-options"} onClick={()=>setOpen(v=>!v)}>{open?"بستن فهرست":"انتخاب یا تغییر خطوط"} <span aria-hidden="true">{open?"⌃":"⌄"}</span></button>
    </div>
    <SmsLineScope choices={choices} selection={selection} onRemove={remove} disabled={disabled} live/>
    {selection!==null&&<button type="button" className="sms-line-clear" disabled={disabled} onClick={()=>remove(null)}>پاک کردن انتخاب خطوط</button>}
    {loading&&<p className="muted" role="status">در حال دریافت خطوط…</p>}
    {error&&<p role="alert" className="workspace-inline-error">{error} {onRetry&&<button type="button" className="btn g" disabled={disabled||loading} onClick={onRetry}>تلاش دوباره</button>}</p>}
    <div id={pickerId+"-options"} className="sms-line-picker-menu" hidden={!open}>
      <button className="sms-line-all" type="button" aria-pressed={all} disabled={disabled||loading||!!error} onClick={()=>onChange("")}>
        <span className="sms-line-mark" aria-hidden="true">{all?"✓":""}</span><span><strong>همهٔ خطوط مجاز</strong><small>برای انتخاب خط خاص، گزینه‌های زیر را علامت بزنید.</small></span>
        {all&&<span className="sms-line-selected-text">انتخاب شده</span>}
      </button>
      <label className="sms-line-search-label" htmlFor={pickerId+"-search"}>جستجوی خطوط</label>
      <input id={pickerId+"-search"} className="input sms-line-picker-search" type="search" placeholder="کد، مبدأ یا مقصد خط" value={query} disabled={disabled} onChange={event=>setQuery(event.target.value)}/>
      <div className="sms-line-picker-meta"><span>{fa(filtered.length)} خط در فهرست</span><span>{fa(selectedKeys.size)} انتخاب مشخص</span></div>
      <div className="sms-line-picker-options" role="group" aria-label="فهرست خطوط قابل انتخاب">
        {filtered.map(line=>{const checked=selectedKeys.has(line.key);return <label key={line.key} className={"sms-line-picker-option"+(checked?" is-selected":"")}>
          <input type="checkbox" checked={checked} disabled={disabled||loading||!!error} onChange={()=>onChange(line.key)}/>
          <span className="sms-line-option-title"><strong>خط {faPlain(line.code)}</strong>{line.route&&<small>{line.route}</small>}</span>
          {checked&&<span className="sms-line-selected-text">انتخاب شده</span>}
        </label>;})}
        {!loading&&!error&&!filtered.length&&<p role="status" className="sms-line-picker-empty">{needle?"خطی با این مشخصات پیدا نشد.":"خطی در دسترس نیست."}</p>}
      </div>
      <div className="sms-line-picker-footer"><button type="button" className="btn p" onClick={close}>تأیید انتخاب</button></div>
    </div>
  </section>;
}

function SmsBillBulk({onCreditChanged}={}){
  const [opts,setOpts]=useState({dates:[],lines:[],contacts:[]});
  const [fromDate,setFromDate]=useState(""); const [toDate,setToDate]=useState(""); const [oneDate,setOneDate]=useState("");
  const [selLines,setSelLines]=useState([]); // کدهای خط انتخاب‌شده
  const [preview,setPreview]=useState(null); const [loading,setLoading]=useState(false); const [sending,setSending]=useState(false); const [result,setResult]=useState(null);
  const [showPrev,setShowPrev]=useState(false);
  // گیرندگان خارج از لیست
  const [extra,setExtra]=useState([]); // [{name,phone}]
  const [exName,setExName]=useState(""); const [exPhone,setExPhone]=useState("");const [contactQuery,setContactQuery]=useState("");const [lineLoading,setLineLoading]=useState(true);const [lineError,setLineError]=useState("");const contactDialog=useRef(null);const contactTrigger=useRef(null);
  const loadOpts=()=>{setLineLoading(true);setLineError("");return GET("/admin/bill-sms/options").then(setOpts).catch(e=>setLineError(e.message||"دریافت خطوط ناموفق بود")).finally(()=>setLineLoading(false));};
  useEffect(()=>{loadOpts();},[]);
  const lineChoices=smsLineChoices(opts.lines,"code");
  const toggleLine=code=>setSelLines(s=>smsNextLineSelection(s,code));
  const filterBody=()=>({ from_date:fromDate, to_date:toDate, pay_date:oneDate, lines:selLines?.length?selLines:undefined });
  const filterKey=JSON.stringify([filterBody(),selLines]);const [previewKey,setPreviewKey]=useState("");const previewValid=previewKey===filterKey;
  const doPreview=async()=>{ if(selLines===null||lineLoading||lineError||loading||sending)return;setLoading(true); setResult(null); setShowPrev(false);
    try{ const r=await SEND("POST","/admin/bill-sms/preview",filterBody()); setPreview(r);setPreviewKey(filterKey); }
    catch(e){ alert(e.message||"خطا"); setPreview(null); } setLoading(false); };
  const doSend=async()=>{ if(selLines===null||lineLoading||lineError||!preview||!preview.count||!previewValid||loading||sending) return;
    if(!confirm(`ارسال پیامک به ${fa(preview.count)} راننده${extra.length?` و ${fa(extra.length)} گیرندهٔ خارج از لیست`:""}؟\nخطوط گیرندگان: ${smsLineScopeText(lineChoices,selLines)}`)) return;
    setSending(true);
    try{ const r=await SEND("POST","/admin/bill-sms/send",{...filterBody(),extra_numbers:extra.map(e=>e.phone)}); setResult(r); setPreview(null); setShowPrev(false); }
    catch(e){ alert(e.message||"خطا"); } finally{setSending(false);onCreditChanged?.();} };
  const addExtra=()=>{ const ph=exPhone.trim(); if(!ph){alert("شماره را وارد کنید");return;} if(extra.find(e=>e.phone===ph)){alert("این شماره قبلاً اضافه شده");return;} setExtra([...extra,{name:exName.trim(),phone:ph}]); setExName(""); setExPhone(""); };
  const saveContact=async(c)=>{ try{ await SEND("POST","/admin/sms-contacts",{name:c.name,phone:c.phone}); loadOpts(); alert("در دفترچهٔ مخاطبین ذخیره شد."); }catch(e){alert(e.message||"خطا");} };
  const addFromContact=(c)=>{ if(extra.find(e=>e.phone===c.phone)){return;} setExtra([...extra,{name:c.name,phone:c.phone}]); };
  return(<div>
    <p style={{fontSize:13,color:"var(--muted)",marginBottom:10}}>برای رانندگانی که فیش آبونمان پرداخت‌نشده دارند، هر فیش به‌صورت یک پیامک جدا با شناسهٔ قبض، مبلغ و لینک درگاه پرداخت ارسال می‌شود. قالب پیامک در «تنظیمات → پیامک» قابل ویرایش است (متغیرها: {"{name}"}، {"{bill_id}"}، {"{pay_id}"}، {"{amount}"}، {"{pay_url}"}، {"{plate}"}، {"{line}"}).</p>

    {/* انتخاب تاریخ از دراپ‌داون فیش‌های موجود */}
    <div style={{background:"var(--brand-soft)",borderRadius:10,padding:12,marginBottom:10}}>
      <b style={{fontSize:13}}>۱) انتخاب تاریخ فیش</b>
      <div className="row" style={{gap:8,flexWrap:"wrap",marginTop:8,alignItems:"center"}}>
        <span className="label">یک تاریخ مشخص:</span>
        <select className="input" style={{maxWidth:180}} value={oneDate} onChange={e=>{setOneDate(e.target.value);setFromDate("");setToDate("");}}>
          <option value="">— انتخاب از فیش‌های موجود —</option>
          {opts.dates.map(d=><option key={d} value={d}>{d}</option>)}
        </select>
        <span className="label">یا بازه:</span>
        <select className="input" style={{maxWidth:150}} value={fromDate} onChange={e=>{setFromDate(e.target.value);setOneDate("");}}>
          <option value="">از تاریخ…</option>{opts.dates.map(d=><option key={d} value={d}>{d}</option>)}
        </select>
        <select className="input" style={{maxWidth:150}} value={toDate} onChange={e=>{setToDate(e.target.value);setOneDate("");}}>
          <option value="">تا تاریخ…</option>{opts.dates.map(d=><option key={d} value={d}>{d}</option>)}
        </select>
      </div>
    </div>

    <SmsLinePicker choices={lineChoices} selection={selLines} onChange={toggleLine} pickerId="sms-bill-lines" loading={lineLoading} error={lineError} onRetry={loadOpts} disabled={sending}/>
    {selLines===null&&<p className="muted">برای پیش‌نمایش، دست‌کم یک خط یا همهٔ خطوط مجاز را انتخاب کنید.</p>}

    <div className="row" style={{gap:8,flexWrap:"wrap",marginBottom:10}}>
      <button className="btn p" onClick={doPreview} disabled={loading||sending||selLines===null||lineLoading||!!lineError}>{loading?"در حال بارگذاری…":"🔄 بارگذاری لیست فیش‌ها"}</button>
      {preview&&preview.count>0&&previewValid&&<button className="btn g" onClick={()=>setShowPrev(s=>!s)}>👁 پیش‌نمایش پیامک با اطلاعات واقعی</button>}
    </div>

    {result&&<div role={result.credit_stopped?"alert":"status"} className={result.credit_stopped?"workspace-inline-error":""} style={{border:"1px solid var(--line)",borderRadius:10,padding:12,marginBottom:12}}>
      {result.credit_stopped?result.error:"نتیجه ارسال:"} {fa(result.sent)} موفق{result.failed>0?`، ${fa(result.failed)} ناموفق`:""} از مجموع {fa(result.total)} راننده{result.extra_sent>0?` + ${fa(result.extra_sent)} گیرندهٔ خارج از لیست`:""}{result.extra_failed>0?`، ${fa(result.extra_failed)} گیرندهٔ اضافی ناموفق`:""}.
    </div>}

    {/* پیش‌نمایش پیامک واقعی ۵ نفر اول و آخر */}
    {showPrev&&preview&&previewValid&&<div style={{background:"#fffdf3",border:"1px solid #f0d98a",borderRadius:10,padding:12,marginBottom:12}}>
      <b style={{fontSize:13}}>نمونهٔ پیامک‌های واقعی:</b>
      <div style={{marginTop:8}}><b style={{fontSize:12,color:"var(--brand)"}}>۵ نفر اول لیست:</b>
        {(preview.preview_first||[]).map((m,i)=><div key={i} style={{background:"#fff",borderRadius:8,padding:8,marginTop:6,fontSize:12}}><b>{m.name||"—"}</b> ({m.phone})<div style={{whiteSpace:"pre-wrap",marginTop:4,color:"var(--ink)"}}>{m.msg}</div></div>)}
      </div>
      <div style={{marginTop:10}}><b style={{fontSize:12,color:"var(--brand)"}}>۵ نفر آخر لیست:</b>
        {(preview.preview_last||[]).map((m,i)=><div key={i} style={{background:"#fff",borderRadius:8,padding:8,marginTop:6,fontSize:12}}><b>{m.name||"—"}</b> ({m.phone})<div style={{whiteSpace:"pre-wrap",marginTop:4,color:"var(--ink)"}}>{m.msg}</div></div>)}
      </div>
    </div>}

    {preview&&!previewValid&&<p role="alert">فیلتر تغییر کرده است؛ پیش‌نمایش را دوباره دریافت کنید.</p>}
    {preview&&previewValid&&<div>
      <div style={{background:"var(--brand-soft)",borderRadius:10,padding:12,marginBottom:10}}>
        <b>{fa(preview.count)} راننده</b> با مجموع <b>{fa(preview.total_amount.toLocaleString())} ریال</b> بدهی آبونمان پرداخت‌نشده.
        {preview.total_match!==undefined&&preview.count===0&&preview.total_match>0&&<div style={{color:"#b45309",fontSize:12.5,marginTop:6}}>⚠ {fa(preview.total_match)} فیش با این فیلتر یافت شد اما {fa(preview.no_phone)} مورد شمارهٔ موبایل ندارند، یا همگی پرداخت‌شده‌اند. لطفاً فیلتر تاریخ/خط را بررسی کنید.</div>}
        {preview.no_phone>0&&preview.count>0&&<div style={{color:"#b45309",fontSize:12,marginTop:4}}>({fa(preview.no_phone)} فیش بدون موبایل از فهرست کنار گذاشته شد.)</div>}
      </div>

      {/* گیرندگان خارج از لیست */}
      <div style={{background:"#f7f9fc",border:"1px solid var(--line)",borderRadius:10,padding:12,marginBottom:10}}>
        <b style={{fontSize:13}}>➕ افزودن گیرندگان خارج از لیست</b>
        <p style={{fontSize:12,color:"var(--muted)",margin:"6px 0"}}>این شماره‌ها متن پیامک «نفر آخر لیست» را با عبارت «جهت استحضار» دریافت می‌کنند.</p>
        <div className="row" style={{gap:8,flexWrap:"wrap",marginBottom:8}}>
          <input className="input" style={{maxWidth:140}} placeholder="نام (اختیاری)" value={exName} onChange={e=>setExName(e.target.value)}/>
          <input className="input" style={{maxWidth:150}} placeholder="شمارهٔ موبایل" value={exPhone} onChange={e=>setExPhone(e.target.value)}/>
          <button className="btn g" onClick={addExtra}>افزودن</button>
        </div>
        {extra.length>0&&<div className="chiprow" style={{marginBottom:8}}>
          {extra.map((e,i)=><span key={i} className="chip">{e.name?e.name+" ":""}{e.phone}
            <b style={{cursor:"pointer",marginRight:6}} onClick={()=>saveContact(e)} title="ذخیره در دفترچه">💾</b>
            <b style={{cursor:"pointer"}} onClick={()=>setExtra(extra.filter((_,j)=>j!==i))}>✕</b></span>)}
        </div>}
        {opts.contacts.length>0&&<div>
          <button type="button" ref={contactTrigger} className="btn g" onClick={()=>{contactDialog.current?.showModal();}}>انتخاب از دفترچه مخاطبین</button>
          <dialog ref={contactDialog} className="sms-contact-dialog" aria-label="دفترچه مخاطبین" onClose={()=>{contactTrigger.current?.focus();}}>
            <div className="sms-contact-heading"><h3>انتخاب مخاطبان ذخیره‌شده</h3><button type="button" className="btn g" aria-label="بستن دفترچه" onClick={()=>contactDialog.current?.close()}>×</button></div>
            <input autoFocus className="input" type="search" aria-label="جستجوی دفترچه مخاطبین" placeholder="جستجوی نام یا شماره…" value={contactQuery} onChange={e=>setContactQuery(e.target.value)}/>
            <div className="sms-contact-list">{opts.contacts.filter(c=>[c.name,c.phone].some(v=>String(v||"").includes(contactQuery.trim()))).map(c=><label key={c.id} className="sms-contact-row"><input type="checkbox" checked={extra.some(e=>e.phone===c.phone)} onChange={e=>e.target.checked?setExtra(prev=>prev.some(v=>v.phone===c.phone)?prev:[...prev,{name:c.name,phone:c.phone}]):setExtra(prev=>prev.filter(v=>v.phone!==c.phone))}/><span>{c.name||"بدون نام"}</span><span dir="ltr">{c.phone}</span></label>)}</div>
            <div className="sms-contact-heading"><button type="button" className="btn g" onClick={()=>setExtra(prev=>{const next=[...prev];for(const c of opts.contacts.filter(c=>[c.name,c.phone].some(v=>String(v||"").includes(contactQuery.trim())))){if(!next.some(v=>v.phone===c.phone))next.push({name:c.name,phone:c.phone});}return next;})}>انتخاب همه نتایج</button><button type="button" className="btn p" onClick={()=>contactDialog.current?.close()}>تأیید ({fa(extra.length)})</button></div>
          </dialog>
        </div>}
      </div>

      {preview.count>0&&<div style={{overflowX:"auto",maxHeight:360,overflowY:"auto"}}>
        <table style={{fontSize:12,minWidth:560}}><thead><tr><th>راننده</th><th>کد ملی</th><th>پلاک</th><th>خط</th><th>تعداد فیش</th><th>مبلغ کل</th><th>موبایل</th></tr></thead>
        <tbody>{preview.recipients.map((r,i)=><tr key={i}><td>{r.person_title||"—"}</td><td>{r.national_id||"—"}</td><td>{r.plate||"—"}</td><td style={{fontSize:11}}>{r.line_text||"—"}</td><td>{fa(r.bill_count)}</td><td>{fa(Number(r.total_amount).toLocaleString())}</td><td>{r.phone}</td></tr>)}</tbody></table>
      </div>}
    </div>}
    {preview&&preview.count>0&&<SmsReview count={previewValid?preview.count+extra.length:0} lineScope={<SmsLineScope choices={lineChoices} selection={selLines}/>} label="پیام اختصاصی / گیرنده اضافی" message={previewValid?preview.last_msg||"":""} note="متن نمایش‌داده‌شده نمونه است. هر فیش جداگانه ارسال می‌شود."><button className="btn p" onClick={doSend} disabled={sending||loading||!previewValid||selLines===null||lineLoading||!!lineError}>{sending?"در حال ارسال…":`ارسال ${fa(previewValid?preview.count+extra.length:0)} پیام`}</button></SmsReview>}
    <BillBulkReport/>
  </div>);
}

function BillBulkReport(){
  const [rows,setRows]=useState([]);
  const load=()=>GET("/admin/bill-sms/report").then(setRows).catch(()=>{});
  useEffect(()=>{load();},[]);
  if(!rows.length) return null;
  return(<div style={{marginTop:20}}>
    <h4 style={{marginBottom:8}}>📊 گزارش پیامک‌های گروهی آبونمان</h4>
    <div style={{overflowX:"auto"}}><table style={{fontSize:12,minWidth:480}}><thead><tr><th>تاریخ ارسال</th><th>ارسال‌کننده</th><th>تعداد پیامک</th></tr></thead>
      <tbody>{rows.map((r,i)=><tr key={i}><td>{fj(r.sent_at)}</td><td>{r.sender||"—"}</td><td>{fa(r.total)}</td></tr>)}</tbody></table></div>
  </div>);
}

// تب رانندگان: انتخاب بر اساس خط، چک‌باکس، و ورود دستی شماره
function SmsDrivers({onCreditChanged}={}){
  const [tpls,setTpls]=useState([]); const [lines,setLines]=useState([]); const [lineIds,setLineIds]=useState(null);const [lineError,setLineError]=useState("");const [loadingLines,setLoadingLines]=useState(false);
  const [drivers,setDrivers]=useState([]); const [sel,setSel]=useState({}); const [manual,setManual]=useState([]); const [mInput,setMInput]=useState("");
  const [msg,setMsg]=useState(""); const [result,setResult]=useState(null); const [busy,setBusy]=useState(false); const [q,setQ]=useState(""); const [recipientError,setRecipientError]=useState(""); const [loadingDrivers,setLoadingDrivers]=useState(false); const lineRequest=useRef(0),lineSelectionRef=useRef(null),sending=useRef(false),requestKey=useRef(null);
  const loadLines=()=>{setLoadingLines(true);setLineError("");db.smsWebLines().then(l=>setLines(Array.isArray(l)?l:[])).catch(e=>setLineError(e.message||"دریافت خطوط ناموفق بود")).finally(()=>setLoadingLines(false));};
  useEffect(()=>{db.smsTemplates().then(t=>setTpls(t||[])).catch(()=>{});loadLines();return()=>{lineRequest.current++;};},[]);
  // Fetch only after explicit selection. Changes remain responsive while a previous request is in flight.
  useEffect(()=>{if(lineIds===null){setLoadingDrivers(false);setSel({});return;}const timer=setTimeout(()=>loadLine(lineIds),150);return()=>clearTimeout(timer);},[lineIds]);
  const loadLine=(ids)=>{ const serial=++lineRequest.current;setDrivers([]);setRecipientError("");setLoadingDrivers(true); db.smsWebDrivers(ids).then(d=>{if(serial===lineRequest.current){setDrivers(d||[]);setSel(prev=>Object.fromEntries((d||[]).filter(row=>prev[row.id]).map(row=>[row.id,true])));}}).catch(e=>{if(serial===lineRequest.current)setRecipientError(e.message||"دریافت رانندگان ناموفق بود");}).finally(()=>{if(serial===lineRequest.current)setLoadingDrivers(false);}); };
  const lineChoices=smsLineChoices(lines);
  const chooseLine=id=>{
    // Invalidate older responses immediately; do not lock the picker during a slow request.
    const prev=lineSelectionRef.current;
    if((id===""&&prev!==null&&!prev.length)||(id===null&&prev===null))return;
    const next=smsNextLineSelection(prev,id);
    lineSelectionRef.current=next;
    lineRequest.current++;setLoadingDrivers(next!==null);setDrivers([]);setRecipientError("");
    if(next===null)setSel({});
    setLineIds(next);
  };
  const toggle=(id)=>setSel(s=>({...s,[id]:!s[id]}));
  const chosen=drivers.filter(d=>sel[d.id]);
  const filtered=q.trim()?drivers.filter(d=>(d.name||"").includes(q.trim())||(d.mobile||"").includes(q.trim())):drivers;
  const selectAll=()=>{ const ns={...sel}; filtered.forEach(d=>ns[d.id]=true); setSel(ns); };
  const addManual=()=>{const values=smsMobileTokens(mInput).map(normalizeSmsMobile);if(!values.length)return;const valid=values.filter(Boolean);setManual(prev=>Array.from(new Set([...prev,...valid])));setMInput("");if(valid.length<values.length)alert(fa(values.length-valid.length)+" شماره نامعتبر اضافه نشد.");};
  const totalCount=new Set([...chosen.map(d=>normalizeSmsMobile(d.mobile)),...manual].filter(Boolean)).size;
  const send=async()=>{
    if(sending.current)return;
    if(!msg.trim())return alert("متن پیامک را وارد یا قالبی انتخاب کنید");
    if(!totalCount)return alert("حداقل یک گیرنده انتخاب یا وارد کنید");
    if(loadingDrivers||recipientError)return alert("ابتدا فهرست گیرندگان را کامل دریافت کنید");
    if(!confirm(`ارسال پیامک به ${fa(totalCount)} گیرنده؟\nخطوط گیرندگان: ${smsLineScopeText(lineChoices,lineIds)}${manual.length?"\nشماره‌های دستی: "+fa(manual.length):""}`))return;
    sending.current=true;setBusy(true);setResult(null);
    try{ const ids=chosen.map(d=>d.id),body=msg.trim();const r=await db.smsSendMixed(ids,manual,body,smsWebKey(requestKey,ids,manual,body)); if(!r?.ok)throw new Error(r?.error||"ثبت ارسال تأیید نشد");requestKey.current=null;setResult(r); }
    catch(e){ alert(e.message||"خطا در ثبت ارسال؛ در تلاش دوباره همین درخواست بررسی می‌شود");onCreditChanged?.(); }
    finally{sending.current=false;setBusy(false);}
  };
  return(<div>
    <div className="sms-section-title">۱. متن پیامک</div><div className="label">قالب پیامک:</div>
    <div className="row" style={{gap:8,flexWrap:"wrap",margin:"6px 0 12px"}}>
      {tpls.length?tpls.map((t,i)=><button key={i} className="btn g" onClick={()=>setMsg(t.body||"")}>{t.title||("قالب "+(i+1))}</button>):<span className="muted" style={{fontSize:12}}>قالبی تعریف نشده — می‌توانید متن دلخواه بنویسید.</span>}
    </div>
    <textarea className="input" rows="3" placeholder="متن پیامک…" value={msg} onChange={e=>setMsg(e.target.value)}/>
    <div className="sms-section-title">۲. انتخاب گیرندگان از خطوط</div>
    <SmsLinePicker choices={lineChoices} selection={lineIds} onChange={chooseLine} pickerId="sms-drivers-lines" loading={loadingLines} error={lineError} onRetry={loadLines} disabled={busy}/>
    <div className="row sms-driver-filters" style={{gap:8,margin:"10px 0",flexWrap:"wrap",alignItems:"flex-end"}}>
      <input className="input" style={{maxWidth:160}} placeholder="جستجوی راننده…" value={q} onChange={e=>setQ(e.target.value)}/>
      <button className="btn g" disabled={loadingDrivers||!filtered.length} onClick={selectAll}>انتخاب همه نتایج</button>
      <button className="btn g" onClick={()=>setSel({})}>پاک کردن انتخاب رانندگان</button>
    </div>
    {recipientError?<p role="alert" className="workspace-inline-error">{recipientError} <button className="btn g" onClick={()=>loadLine(lineIds)}>تلاش دوباره</button></p>:loadingDrivers?<p role="status">در حال دریافت رانندگان…</p>:lineIds===null?<p className="muted">برای دریافت رانندگان، یک یا چند خط یا گزینه همهٔ خطوط مجاز را انتخاب کنید.</p>:filtered.length===0?<p className="muted">راننده‌ای با موبایل مطابق فیلتر یافت نشد.</p>:
    <div style={{maxHeight:280,overflow:"auto",border:"1px solid var(--line)",borderRadius:10}}>
      {filtered.map(d=><label key={d.id} className="row" style={{gap:8,padding:"8px 12px",borderBottom:"1px solid var(--line)",cursor:"pointer"}}>
        <input type="checkbox" checked={!!sel[d.id]} onChange={()=>toggle(d.id)}/>
        <span style={{flex:1}}>{d.name}</span><span className="muted" dir="ltr">{d.mobile}</span>
      </label>)}
    </div>}
    <div style={{marginTop:14}}>
      <div className="sms-section-title">۳. شماره‌های دستی</div><div className="label">یک یا چند شماره موبایل:</div>
      <div className="row" style={{gap:8,marginTop:6}}>
        <input className="input" dir="ltr" style={{maxWidth:180}} aria-label="شماره‌های دستی" placeholder="09xxxxxxxxx" value={mInput} onChange={e=>setMInput(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addManual()}/>
        <button className="btn g" onClick={addManual}>+ افزودن شماره</button>
      </div>
      {manual.length>0&&<div className="chiprow" style={{marginTop:8}}>{manual.map(m=><span key={m} className="chip" dir="ltr">{m} <button type="button" className="sms-chip-remove" aria-label={"حذف "+m} onClick={()=>setManual(prev=>prev.filter(x=>x!==m))}>×</button></span>)}</div>}
    </div>
    <SmsReview count={totalCount} message={msg} lineScope={<SmsLineScope choices={lineChoices} selection={lineIds}/>} note="هزینه نهایی توسط سرویس پیامک تعیین می‌شود؛ نتیجه ارسال در تاریخچه ثبت خواهد شد."><button className="btn p" disabled={busy||loadingDrivers||!!recipientError||!msg.trim()||!totalCount} onClick={send}>{busy?"در حال بررسی اعتبار و ثبت…":`ارسال به ${fa(totalCount)} گیرنده`}</button></SmsReview>
    {result&&<SmsWebProgress key={result.operation_id} initial={result} onCreditChanged={onCreditChanged}/>}
  </div>);
}

// تب انقضا: پروانه/معاینه/بیمه
function SmsExpiry({type,title,onCreditChanged}){
  const [mode,setMode]=useState("expiring"); const [days,setDays]=useState(30);
  const [lines,setLines]=useState([]); const [selLines,setSelLines]=useState([]);const [lineLoading,setLineLoading]=useState(true);const [lineError,setLineError]=useState("");
  const [data,setData]=useState(null); const [busy,setBusy]=useState(false); const [sampleNo,setSampleNo]=useState("");const [previewKey,setPreviewKey]=useState("");const filterKey=JSON.stringify([type,mode,days,selLines]);const previewValid=previewKey===filterKey;
  const loadLines=()=>{setLineLoading(true);setLineError("");return db.lines().then(l=>setLines(l||[])).catch(e=>setLineError(e.message||"دریافت خطوط ناموفق بود")).finally(()=>setLineLoading(false));};
  useEffect(()=>{loadLines();},[]);
  const lineChoices=smsLineChoices(lines);
  const preview=async()=>{ if(selLines===null||lineLoading||lineError||busy)return;setBusy(true); try{ const r=await db.expiryPreview(type,mode,days,selLines.join(",")); setData(r);setPreviewKey(filterKey); }catch(e){ alert(e.message||"خطا");setData(null); } setBusy(false); };
  const sendAll=async()=>{ if(busy||selLines===null||lineLoading||lineError||!data||!data.count||!previewValid)return alert("ابتدا پیش‌نمایش فیلتر فعلی را دریافت کنید"); if(!confirm(`ارسال پیامک به ${fa(data.count)} نفر؟\nخطوط گیرندگان: ${smsLineScopeText(lineChoices,selLines)}`))return; setBusy(true);
    try{ const r=await db.expirySend(type,mode,days,selLines); alert(r.ok?`${r.credit_stopped?r.error+" ":"نتیجه ارسال: "}${fa(r.sent)} موفق${r.failed?`، ${fa(r.failed)} ناموفق`:""}`:("خطا: "+(r.error||""))); }catch(e){ alert(e.message||"خطا"); } finally{setBusy(false);onCreditChanged?.();} };
  const sendSample=async()=>{ if(busy)return;if(!/^0\d{10}$/.test(sampleNo.replace(/\s/g,"")))return alert("شمارهٔ نمونه را درست وارد کنید");setBusy(true); try{ const r=await db.expirySample(type,mode,sampleNo.replace(/\s/g,"")); alert(r.ok?"پیامک نمونه ارسال شد.":("خطا: "+(r.error||""))); }catch(e){ alert(e.message||"خطا"); } finally{setBusy(false);onCreditChanged?.();} };
  const toggleLine=id=>setSelLines(s=>smsNextLineSelection(s,id));
  return(<div>
    <p style={{fontSize:13,color:"var(--muted)",marginBottom:10}}>ارسال پیامک یادآوری به افرادی که {title} آن‌ها منقضی شده یا در روزهای آینده منقضی می‌شود. متن پیامک و اطلاعات شرکت در «تنظیمات → پیامک» قابل ویرایش است.{type==="op_lic"?" (فقط برای بهره‌برداران ارسال می‌شود، نه کمکی‌ها.)":""}</p>
    <div className="row" style={{gap:14,flexWrap:"wrap",alignItems:"flex-end",marginBottom:12}}>
      <div><label className="label">وضعیت</label>
        <select className="input" style={{maxWidth:180}} value={mode} onChange={e=>setMode(e.target.value)}>
          <option value="expiring">رو به انقضا (در روزهای آینده)</option>
          <option value="expired">منقضی‌شده</option>
        </select>
      </div>
      {mode==="expiring"&&<div><label className="label">تا چند روز آینده</label><input className="input" type="number" min="1" style={{maxWidth:100}} value={days} onChange={e=>setDays(Math.max(1,+e.target.value||1))}/></div>}
    </div>
    <SmsLinePicker choices={lineChoices} selection={selLines} onChange={toggleLine} pickerId={"sms-expiry-"+type} loading={lineLoading} error={lineError} onRetry={loadLines} disabled={busy}/>
    {selLines===null&&<p className="muted">برای پیش‌نمایش، دست‌کم یک خط یا همهٔ خطوط مجاز را انتخاب کنید.</p>}
    <button className="btn p" style={{margin:"10px 0"}} disabled={busy||selLines===null||lineLoading||!!lineError} onClick={preview}>پیش‌نمایش گیرندگان</button>
    {data&&previewValid&&<div className="card-p" style={{marginBottom:12}}>
      <b>{fa(data.count)} گیرنده یافت شد.</b>
      {data.count>0&&<div style={{maxHeight:240,overflow:"auto",marginTop:8,border:"1px solid var(--line)",borderRadius:8}}>
        <table style={{fontSize:12}}><thead><tr><th>نام</th><th>موبایل</th><th>انقضا</th></tr></thead>
        <tbody>{data.recipients.slice(0,200).map((r,i)=><tr key={i}><td>{r.name}</td><td dir="ltr">{r.mobile}</td><td>{r.expire}</td></tr>)}</tbody></table>
      </div>}
      {data.count>0&&<div style={{marginTop:10,padding:10,background:"var(--paper)",borderRadius:8,fontSize:12,whiteSpace:"pre-wrap"}}><b>نمونهٔ متن:</b><br/>{data.recipients[0].message}</div>}
    </div>}
    <div className="row" style={{gap:8,flexWrap:"wrap",alignItems:"flex-end"}}>
      <input className="input" dir="ltr" style={{maxWidth:170}} placeholder="شمارهٔ نمونه 09..." value={sampleNo} onChange={e=>setSampleNo(e.target.value)}/>
      <button className="btn g" disabled={busy} onClick={sendSample}>ارسال پیامک نمونه</button>
    </div>
    {data&&!previewValid&&<p role="alert">فیلتر تغییر کرده است؛ پیش‌نمایش را دوباره دریافت کنید.</p>}
    <SmsReview count={previewValid?data?.count:0} lineScope={<SmsLineScope choices={lineChoices} selection={selLines}/>} message={previewValid?data?.recipients?.[0]?.message:""} note="متن نمایش‌داده‌شده نمونه است؛ متن واقعی برای هر گیرنده جداگانه تولید می‌شود."><button className="btn p" disabled={busy||!data||!data.count||!previewValid||selLines===null||lineLoading||!!lineError} onClick={sendAll}>{busy?"در حال ارسال…":`ارسال به همه (${previewValid&&data?fa(data.count):"۰"})`}</button></SmsReview>
  </div>);
}

// صحت‌سنجی حضور: مشاهدهٔ ارسال‌ها (سلفی + عکس خودروها) و تخلفات عدم ارسال
function PresenceChecks(){
  const [immediateOpen,setImmediateOpen]=useState(false);
  useEffect(()=>{const onTab=event=>setImmediateOpen(event.detail==='immediate');window.addEventListener('khatyar:presence-tab',onTab);return()=>window.removeEventListener('khatyar:presence-tab',onTab);},[]);
  const today=new Date().toISOString().slice(0,10);
  const [from,setFrom]=useState(today); const [to,setTo]=useState(today);
  const [rows,setRows]=useState([]); const [viol,setViol]=useState([]); const [loading,setLoading]=useState(false);
  const [pick,setPick]=useState(null); const [tab,setTab]=useState("sent");
  const [person,setPerson]=useState(""); const [personId,setPersonId]=useState("");
  const [personOpen,setPersonOpen]=useState(false); const [personActive,setPersonActive]=useState(-1);
  const [personnel,setPersonnel]=useState([]); const [personnelLoading,setPersonnelLoading]=useState(true);
  const [timeFrom,setTimeFrom]=useState(""); const [timeTo,setTimeTo]=useState("");
  const [pageSize,setPageSize]=useState(25); const [page,setPage]=useState(1);
  const norm=s=>String(s||"").replace(/[۰-۹]/g,c=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(c))).replace(/[٠-٩]/g,c=>String("٠١٢٣٤٥٦٧٨٩".indexOf(c))).replace(/\s+/g," ").trim();
  const normalizePerson=s=>norm(s).normalize("NFKC").replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/[\u200c\u200e\u200f]/g," ").toLowerCase();
  useEffect(()=>{let active=true;db.usersLite(true).then(list=>{if(active)setPersonnel(Array.isArray(list)?list:[]);}).catch(()=>{if(active)setPersonnel([]);}).finally(()=>{if(active)setPersonnelLoading(false);});return()=>{active=false;};},[]);
  const matchingPersonnel=useMemo(()=>{
    const query=normalizePerson(person);
    return personnel.filter(u=>!query||normalizePerson(`${u.first_name||""} ${u.last_name||""}`).includes(query)||normalizePerson(u.pcode||"").includes(query))
      .sort((a,b)=>new Intl.Collator("fa",{sensitivity:"base"}).compare(`${a.last_name||""} ${a.first_name||""}`,`${b.last_name||""} ${b.first_name||""}`));
  },[personnel,person]);
  const choosePerson=u=>{setPersonId(String(u.id));setPerson(`${u.first_name||""} ${u.last_name||""}`.trim());setPersonOpen(false);setPersonActive(-1);};
  const matchesName=r=>personId?String(r.user_id)===personId:!person.trim()||normalizePerson(r.name).includes(normalizePerson(person));
  const hourOf=r=>{const v=norm(r.captured_fa||r.captured_at||"");const m=v.match(/(?:^|\s)(\d{1,2}):(\d{2})(?::\d{2})?/);return m?m[1].padStart(2,"0")+":"+m[2]:"";};
  const inHours=h=>(!timeFrom||h>=timeFrom)&&(!timeTo||h<=timeTo);
  const visibleRows=rows.filter(r=>matchesName(r)&&((!timeFrom&&!timeTo)||!!hourOf(r)&&inHours(hourOf(r))));
  const visibleViol=viol.filter(v=>matchesName(v)&&((!timeFrom&&!timeTo)||inHours(norm(v.slot||"").match(/\d{1,2}:\d{2}/)?.[0]?.padStart(5,"0")||"")));
  const currentResults=tab==="sent"?visibleRows:visibleViol;
  const totalPages=Math.max(1,Math.ceil(currentResults.length/pageSize));
  const currentPage=Math.min(page,totalPages);
  const shownResults=currentResults.slice((currentPage-1)*pageSize,currentPage*pageSize);
  useEffect(()=>setPage(1),[from,to,person,personId,timeFrom,timeTo,tab,pageSize]);

  const load=()=>{ setLoading(true); Promise.all([db.presenceChecks(from,to,""),db.presenceViolations(from,to)])
    .then(([r,v])=>{setRows(r||[]);setViol(v||[]);}).catch(()=>{}).finally(()=>setLoading(false)); };
  useEffect(()=>{load();},[]);
  const [geo,setGeo]=useState(null); const [full,setFull]=useState(null);
  const [imageError,setImageError]=useState({});
  const [renewingImages,setRenewingImages]=useState(false);
  const imageRenewalRef=useRef(false);
  useEffect(()=>{
    if(!pick&&!full)return;
    const onKey=e=>{if(e.key==='Escape'){if(full)setFull(null);else setPick(null);}};
    document.addEventListener('keydown',onKey);
    return()=>document.removeEventListener('keydown',onKey);
  },[pick,full]);
  const recordedAt=r=>r?.captured_fa|| (r?.captured_at?fj(r.captured_at):"—");
  const presenceSlot=r=>{
    const value=norm(r?.slot||"");
    return !value||/^0{1,2}:00(?::00)?$/.test(value)?"بازه ثبت نشده":value;
  };
  const refreshImages=async()=>{
    if(!pick?.id||imageRenewalRef.current)return;
    imageRenewalRef.current=true;setRenewingImages(true);
    try{const updated=await db.presenceCheck(pick.id);setPick(updated);setFull(null);setImageError({});}
    catch(e){setImageError({selfie:"دریافت تصویر ممکن نشد؛ نشست یا دسترسی خود را بررسی کنید.",vehicles_photo:"دریافت تصویر ممکن نشد؛ نشست یا دسترسی خود را بررسی کنید."});}
    finally{setRenewingImages(false);imageRenewalRef.current=false;}
  };
  const openImg=async(id)=>{ try{ const d=await db.presenceCheck(id); setPick(d); setGeo(null);setFull(null);setImageError({});
    if(d.lat&&d.lng){ GET(`/geo/reverse?lat=${d.lat}&lng=${d.lng}`).then(g=>setGeo(g)).catch(()=>setGeo(null)); }
  }catch(e){ alert(e.message||"خطا"); } };
  const dlImg=(url,name)=>{ const a=document.createElement("a"); a.href=url; a.download=name||"presence.jpg"; a.target="_blank"; a.click(); };
  const exportExcel=()=>{try{
    if(typeof XLSX==="undefined")throw new Error("کتابخانه اکسل بارگذاری نشده است");
    const entries=visibleRows.map((r,i)=>({
      "ردیف":i+1,"نام و نام خانوادگی":r.name||"","سمت":r.role||"",
      "بازه":r.slot||"","زمان ثبت (تهران)":r.captured_fa||fj(r.captured_at),
      "موقعیت در نقشه":r.lat&&r.lng?"نمایش در Google Maps":"—",
      "شناسه ثبت":r.id
    }));
    const heading=["ردیف","نام و نام خانوادگی","سمت","بازه","زمان ثبت (تهران)","موقعیت در نقشه","شناسه ثبت"];
    const ws=XLSX.utils.aoa_to_sheet([
      ["سامانه خطیار | گزارش صحت‌سنجی حضور"],
      ["بازه گزارش: "+from+" تا "+to],
      ["تعداد نتایج: "+visibleRows.length.toLocaleString("fa-IR")],
      [],heading
    ]);
    XLSX.utils.sheet_add_json(ws,entries,{origin:"A6",skipHeader:true,header:heading});
    ws["!merges"]=[{s:{r:0,c:0},e:{r:0,c:6}},{s:{r:1,c:0},e:{r:1,c:6}},{s:{r:2,c:0},e:{r:2,c:6}}];
    ws["!cols"]=[{wch:9},{wch:34},{wch:24},{wch:20},{wch:32},{wch:29},{wch:18}];
    ws["!rows"]=[{hpt:35},{hpt:27},{hpt:25},{hpt:12},{hpt:31}];
    ws["!autofilter"]={ref:"A5:G"+Math.max(5,entries.length+5)};
    ws["!views"]=[{rightToLeft:true}];
    const styles={
      title:{font:{name:"Vazirmatn",sz:18,bold:true,color:{rgb:"FFFFFF"}},fill:{fgColor:{rgb:"087B59"}},alignment:{horizontal:"center",vertical:"center"}},
      sub:{font:{name:"Vazirmatn",sz:12,bold:true,color:{rgb:"07583E"}},fill:{fgColor:{rgb:"E7F4ED"}},alignment:{horizontal:"right",vertical:"center"}},
      header:{font:{name:"Vazirmatn",sz:11,bold:true,color:{rgb:"FFFFFF"}},fill:{fgColor:{rgb:"087B59"}},alignment:{horizontal:"center",vertical:"center"}},
      even:{font:{name:"Vazirmatn",sz:11},fill:{fgColor:{rgb:"FFFFFF"}},alignment:{horizontal:"right",vertical:"center"}},
      odd:{font:{name:"Vazirmatn",sz:11},fill:{fgColor:{rgb:"F0F8F3"}},alignment:{horizontal:"right",vertical:"center"}}
    };
    for(let row=0;row<entries.length+5;row++){
      for(let col=0;col<7;col++){
        const address=XLSX.utils.encode_cell({r:row,c:col}),cell=ws[address];
        if(!cell)continue;
        cell.s=row===0?styles.title:row<=2?styles.sub:row===4?styles.header:(row%2?styles.odd:styles.even);
      }
    }
    visibleRows.forEach((r,i)=>{
      if(!r.lat||!r.lng)return;
      const address="F"+(i+6);
      if(ws[address])ws[address].l={Target:"https://www.google.com/maps?q="+encodeURIComponent(r.lat+","+r.lng),Tooltip:"نمایش موقعیت صحت‌سنجی در نقشه"};
    });
    const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,"صحت‌سنجی حضور");wb.Workbook={Views:[{RTL:true}]};
    XLSX.writeFile(wb,"خطیار_صحت‌سنجی_"+from+"_"+to+".xlsx");
  }catch(e){alert("خطا در ایجاد فایل اکسل: "+(e.message||e));}};
  return(<div className="panel admin-workspace-page presence-workspace"><style>{`
    .presence-workspace .presence-filters{background:var(--card,#fff);border:1px solid var(--line);border-radius:18px;padding:18px;box-shadow:0 8px 28px rgba(10,43,35,.06);margin:14px 0}
    .presence-workspace .presence-filter-grid{display:grid;grid-template-columns:repeat(2,minmax(155px,1fr)) minmax(250px,1.6fr) repeat(2,minmax(135px,.85fr));gap:12px;align-items:start}
    .presence-workspace .presence-field{display:flex;flex-direction:column;gap:7px;min-width:0;position:relative}
    .presence-workspace .presence-field .label{font-weight:750;font-size:12px;color:var(--muted)}
    .presence-workspace .presence-field .input{width:100%;min-height:43px}
    .presence-workspace .presence-field>div:not([role]){max-width:100%}
    .presence-workspace .presence-actions{display:flex;gap:9px;flex-wrap:wrap;margin-top:14px;align-items:center}
    .presence-workspace .presence-actions .btn{min-height:42px;border-radius:11px}
    .presence-workspace .presence-results{overflow-x:auto;border:1px solid var(--line);border-radius:15px;margin-top:14px}
    .presence-workspace .presence-results table{width:100%;min-width:680px;margin:0}
    .presence-workspace .presence-results th{background:var(--brand-soft,#e8f5ef);white-space:nowrap}
    .presence-workspace .presence-results td{vertical-align:middle}
    .presence-photo-frame{width:100%;aspect-ratio:4/3;background:#142126;border-radius:12px;overflow:hidden;display:flex;align-items:center;justify-content:center}
    .presence-photo-frame img{width:100%;height:100%;object-fit:contain;cursor:zoom-in}
    .presence-workspace .presence-pagination{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 4px}
    .presence-workspace .presence-pagination select{width:auto;min-width:85px;min-height:40px}
    .presence-workspace .presence-pagination .btn{min-height:40px}
    .presence-workspace .presence-results tbody tr:hover{background:var(--brand-soft,#f1f8f4)}
    @media(max-width:1050px){.presence-workspace .presence-filter-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.presence-workspace .presence-person-field{grid-column:span 2}}
    @media(max-width:540px){.presence-workspace .presence-filters{padding:12px}.presence-workspace .presence-filter-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.presence-workspace .presence-person-field{grid-column:span 2}.presence-workspace .presence-actions .btn{flex:1 1 auto}}
  `}</style><div id="khatyar-presence-extension"/><div hidden={immediateOpen}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:12,marginBottom:6}}><div><h3 style={{margin:0}}>صحت‌سنجی حضور نیروها</h3><p className="muted" style={{margin:"6px 0 0",fontSize:12}}>مشاهده تصاویر، زمان ثبت و سوابق صحت‌سنجی پرسنل</p></div><span className="badge" style={{background:"var(--brand-soft,#e8f5ef)",color:"var(--brand,#087b59)"}}>نتایج: {fa(visibleRows.length)}</span></div>
    <div className="presence-filters"><div className="row" style={{justifyContent:"space-between",alignItems:"center",marginBottom:12,flexWrap:"wrap",gap:8}}><b>فیلتر و جستجوی پیشرفته</b><small className="muted">برای محدودکردن نتایج، نام، تاریخ یا ساعت را مشخص کنید.</small></div><div className="presence-filter-grid">
      <div className="presence-field"><label className="label">از تاریخ</label><JDate portal value={from} onChange={setFrom}/></div>
      <div className="presence-field"><label className="label">تا تاریخ</label><JDate portal value={to} onChange={setTo}/></div>
      <div className="presence-field presence-person-field">
        <label className="label" htmlFor="presence-person-search">انتخاب پرسنل</label>
        <input id="presence-person-search" className="input" role="combobox" aria-autocomplete="list" aria-expanded={personOpen} aria-controls="presence-person-options" aria-activedescendant={personOpen&&matchingPersonnel[personActive]?`presence-person-${matchingPersonnel[personActive].id}`:undefined} autoComplete="off" placeholder="نام، نام خانوادگی یا کد پرسنلی" value={person} onFocus={()=>{setPersonOpen(true);setPersonActive(-1);}} onBlur={e=>{if(!e.currentTarget.parentElement.contains(e.relatedTarget))setPersonOpen(false);}} onChange={e=>{setPerson(e.target.value);setPersonId("");setPersonActive(-1);setPersonOpen(true);}} onKeyDown={e=>{if(e.key==="Escape"){setPersonOpen(false);return;}if(e.key==="ArrowDown"){e.preventDefault();setPersonOpen(true);setPersonActive(i=>Math.min(matchingPersonnel.length-1,i+1));}if(e.key==="ArrowUp"){e.preventDefault();setPersonActive(i=>Math.max(0,i-1));}if(e.key==="Enter"&&personOpen&&matchingPersonnel.length){e.preventDefault();choosePerson(matchingPersonnel[Math.max(0,personActive)]);}}}/>
        {personOpen&&<div id="presence-person-options" role="listbox" aria-label="فهرست پرسنل" style={{position:"absolute",top:"100%",insetInline:0,zIndex:100510,maxHeight:290,overflowY:"auto",background:"var(--card,#fff)",border:"1px solid var(--line)",borderRadius:10,boxShadow:"0 10px 28px rgba(0,0,0,.16)",padding:4}}>
          {personnelLoading?<div className="muted" style={{padding:10}}>در حال دریافت فهرست پرسنل…</div>:matchingPersonnel.length?matchingPersonnel.map((u,i)=><button key={u.id} id={`presence-person-${u.id}`} role="option" aria-selected={i===personActive} type="button" onPointerDown={e=>e.preventDefault()} onMouseEnter={()=>setPersonActive(i)} onClick={()=>choosePerson(u)} style={{display:"flex",justifyContent:"space-between",width:"100%",gap:10,textAlign:"right",padding:"9px 10px",border:0,borderRadius:7,background:i===personActive?"var(--soft,#eef6f3)":"transparent",color:"inherit",cursor:"pointer"}}><span>{u.first_name} {u.last_name}</span><small className="muted">{u.pcode?`کد ${u.pcode}`:`شناسه ${u.id}`}</small></button>):<div className="muted" style={{padding:10}}>پرسنلی یافت نشد.</div>}
        </div>}
        <small className="muted">{personnelLoading?"در حال بارگذاری…":`${matchingPersonnel.length.toLocaleString("fa-IR")} نفر از ${personnel.length.toLocaleString("fa-IR")} پرسنل`}</small>
      </div>
      <label className="presence-field"><span className="label">از ساعت</span><input className="input" type="time" value={timeFrom} onChange={e=>setTimeFrom(e.target.value)}/></label>
      <label className="presence-field"><span className="label">تا ساعت</span><input className="input" type="time" value={timeTo} onChange={e=>setTimeTo(e.target.value)}/></label>
    </div><div className="presence-actions">
      <button className="btn p" disabled={loading} onClick={load}>{loading?"در حال دریافت…":"اعمال بازه تاریخی"}</button>
      <button className="btn g" onClick={()=>{setPerson("");setPersonId("");setPersonOpen(false);setTimeFrom("");setTimeTo("");}}>پاک‌کردن جستجو و ساعت</button>
      {tab==="sent"&&visibleRows.length>0&&<button className="btn g" onClick={exportExcel}>دریافت گزارش اکسل</button>}
    </div></div>
    <div className="tabbar" style={{marginTop:6}}>
      <button className={"tabbtn"+(tab==="sent"?" on":"")} onClick={()=>setTab("sent")}>ارسال‌شده ({fa(visibleRows.length)})</button>
      <button className={"tabbtn"+(tab==="miss"?" on":"")} onClick={()=>setTab("miss")}>تخلف عدم ارسال ({fa(visibleViol.length)})</button>
    </div>
    <div className="presence-pagination">
      <label className="row" style={{gap:8,alignItems:"center"}}><span className="muted">تعداد در هر صفحه</span><select className="input" value={pageSize} onChange={e=>setPageSize(Number(e.target.value))}>{[10,25,50,100].map(n=><option key={n} value={n}>{fa(n)}</option>)}</select></label>
      <span className="muted">نمایش {currentResults.length?fa((currentPage-1)*pageSize+1):"۰"} تا {fa(Math.min(currentPage*pageSize,currentResults.length))} از {fa(currentResults.length)} مورد</span>
      <div className="row" style={{gap:8,alignItems:"center"}}><button type="button" className="btn g" disabled={currentPage<=1} onClick={()=>setPage(p=>Math.max(1,p-1))}>قبلی</button><span>{fa(currentPage)} / {fa(totalPages)}</span><button type="button" className="btn g" disabled={currentPage>=totalPages} onClick={()=>setPage(p=>Math.min(totalPages,p+1))}>بعدی</button></div>
    </div>
    {loading?<p className="muted">در حال بارگذاری…</p>: tab==="sent"?(
      visibleRows.length?<div className="presence-results"><table><thead><tr><th>نیرو</th><th>سمت</th><th>بازه</th><th>موقعیت</th><th>زمان ثبت (تهران)</th><th>تصاویر</th></tr></thead>
      <tbody>{shownResults.map(r=><tr key={r.id}>
        <td><b>{r.name}</b></td><td>{r.role||"—"}</td><td>{r.slot}</td>
        <td>{r.lat?<a href={`https://maps.google.com/?q=${r.lat},${r.lng}`} target="_blank" rel="noopener noreferrer">نقشه</a>:"—"}</td>
        <td>{recordedAt(r)}</td>
        <td><button className="btn g" onClick={()=>openImg(r.id)}>مشاهده عکس‌ها</button></td>
      </tr>)}</tbody></table></div>:<p className="muted" style={{padding:22,textAlign:"center"}}>ارسالی مطابق این فیلترها یافت نشد.</p>
    ):(
      visibleViol.length?<div className="presence-results"><table><thead><tr><th>نیرو</th><th>سمت</th><th>تاریخ</th><th>بازه</th><th>نوع تخلف</th></tr></thead>
      <tbody>{shownResults.map((v,i)=><tr key={v.id||i}><td><b>{v.name}</b></td><td>{v.role||"—"}</td><td>{fj(v.slot_date)}</td><td>{presenceSlot(v)}</td><td><span className="badge b-no">{v.type}</span></td></tr>)}</tbody></table></div>
      :<p className="muted">تخلفی در این بازه نیست.</p>
    )}
    {pick&&ReactDOM.createPortal(<div className="modal-bg" role="presentation" style={{zIndex:11000}} onClick={()=>{setPick(null);setFull(null);}}><div className="modal" role="dialog" aria-modal="true" aria-label="جزئیات صحت‌سنجی حضور" style={{width:"min(680px,96vw)",maxWidth:680,maxHeight:"min(90dvh,900px)"}} onClick={e=>e.stopPropagation()}>
      <h3>{pick.name} — {fj(pick.slot_date)}</h3>
      <div className="muted" style={{marginBottom:10}}>بازه: {presenceSlot(pick)} · زمان ثبت: {recordedAt(pick)}</div>
      {geo&&<div style={{background:"var(--brand-soft,#eef7f3)",borderRadius:10,padding:"10px 12px",margin:"10px 0",fontSize:13,lineHeight:2}}>
        {geo.address&&<div>📍 <b>آدرس:</b> {geo.address}</div>}
        {geo.street&&<div>🛣 <b>خیابان:</b> {geo.street}</div>}
        {geo.nearest_line&&<div>🚖 <b>نزدیک‌ترین خط:</b> {geo.nearest_line}{geo.nearest_station?` (${geo.nearest_station})`:""}{geo.distance_m!=null?` — فاصله: ${fa(geo.distance_m)} متر`:""}</div>}
      </div>}
      <div className="grid2" style={{marginTop:10}}>
        {["selfie","vehicles_photo"].map(key=>{ const src=pick[key]?(pick[key].indexOf("/api/")===0?API_BASE.replace(/\/api$/,"")+pick[key]:pick[key]):null;
          return(<div key={key}><div className="label" style={{marginBottom:6}}>{key==="selfie"?"سلفی":"خودروهای خط"}</div>
            {src?<div style={{position:"relative"}}>
              <div className="presence-photo-frame"><img src={src} alt={key==="selfie"?"تصویر سلفی صحت‌سنجی":"تصویر خودروهای خط"} onClick={()=>setFull(src)} onError={()=>setImageError(prev=>({...prev,[key]:"بارگذاری تصویر ناموفق بود؛ لینک را تازه‌سازی کنید."}))}/></div>
              {imageError[key]&&<div role="alert" style={{color:"var(--danger)",fontSize:12,marginTop:6}}>{imageError[key]} <button type="button" className="btn g" disabled={renewingImages} onClick={refreshImages}>{renewingImages?"در حال دریافت…":"تلاش دوباره"}</button></div>}
              {/* درج اطلاعات روی عکس */}
              {geo&&(geo.street||geo.nearest_line)&&<div style={{position:"absolute",bottom:0,left:0,right:0,background:"rgba(0,0,0,.6)",color:"#fff",fontSize:11,padding:"5px 8px",borderRadius:"0 0 10px 10px",lineHeight:1.7}}>
                {geo.street?`🛣 ${geo.street}`:""}{geo.nearest_line?` · 🚖 ${geo.nearest_line}${geo.distance_m!=null?` (${fa(geo.distance_m)}م)`:""}`:""}
              </div>}
              <div style={{display:"flex",gap:6,marginTop:6}}>
                <button className="btn g" style={{flex:1}} onClick={()=>setFull(src)}>🔍 تمام‌صفحه</button>
                <button className="btn g" style={{flex:1}} onClick={()=>dlImg(src,`${pick.name}_${key}.jpg`)}>⤓ ذخیره</button>
              </div>
            </div>:<p className="muted">—</p>}</div>);
        })}
      </div>
      {pick.lat?<p style={{marginTop:10,fontSize:13}}>موقعیت: <a href={`https://maps.google.com/?q=${pick.lat},${pick.lng}`} target="_blank">{pick.lat}, {pick.lng}</a></p>:null}
      <button className="btn g" style={{marginTop:12,width:"100%"}} onClick={()=>setPick(null)}>بستن</button>
    </div></div>,document.body)}
    {full&&ReactDOM.createPortal(<div role="dialog" aria-modal="true" aria-label="نمایش تمام‌صفحه تصویر صحت‌سنجی" onClick={()=>setFull(null)} style={{position:"fixed",inset:0,background:"rgba(0,0,0,.94)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:11010,padding:16,flexDirection:"column",gap:12}}>
      <img src={full} alt="تصویر صحت‌سنجی در اندازه بزرگ" style={{maxWidth:"min(96vw,1400px)",maxHeight:"min(82dvh,1100px)",objectFit:"contain",borderRadius:8}} onClick={e=>e.stopPropagation()}/>
      <div style={{display:"flex",gap:10}}>
        <button className="btn p" onClick={(e)=>{e.stopPropagation();dlImg(full,"presence_full.jpg");}}>⤓ ذخیرهٔ تصویر</button>
        <button className="btn g" onClick={()=>setFull(null)}>بستن</button>
      </div>
    </div>,document.body)}
  </div></div>);
}

// صحت‌سنجی حضور: مشاهدهٔ ارسال‌ها (سلفی + عکس خودروها) و تخلفات عدم ارسال
function TempDriversPanel(){
  const [list,setList]=useState(null);
  const [lines,setLines]=useState([]);
  const [fLine,setFLine]=useState("");
  // افزودن
  const [nid,setNid]=useState("");
  const [vehicleQ,setVehicleQ]=useState("");
  const [vehicleFound,setVehicleFound]=useState(null);
  const [selectedDrivers,setSelectedDrivers]=useState({});
  const [found,setFound]=useState(null);
  const [lineId,setLineId]=useState("");
  const [codeInLine,setCodeInLine]=useState("");
  const [note,setNote]=useState("");
  const [msg,setMsg]=useState("");

  const loadLines=()=>GET("/temp-drivers/special-lines").then(r=>setLines(r||[])).catch(()=>{});
  const load=()=>{ const q=fLine?("?line_id="+fLine):""; GET("/temp-drivers"+q).then(r=>setList(r||[])).catch(()=>setList([])); };
  useEffect(()=>{loadLines();load();},[]);

  const lookup=async()=>{ const n=onlyDigits(nid); if(n.length<8){setMsg("کد ملی معتبر وارد کنید");return;}
    setMsg(""); setFound(null); setVehicleFound(null); setSelectedDrivers({});
    try{ const r=await GET("/temp-drivers/search?national_id="+encodeURIComponent(n)); setFound(r); }
    catch(e){ setMsg(e.message||"راننده یافت نشد"); } };
  const lookupVehicle=async()=>{ const q=String(vehicleQ||"").trim(); if(q.length<2){setMsg("پلاک، کد خودرو یا بخشی از مشخصات خودرو را وارد کنید");return;}
    setMsg(""); setFound(null); setVehicleFound(null); setSelectedDrivers({});
    try{ const r=await GET("/temp-drivers/vehicle-search?q="+encodeURIComponent(q)); setVehicleFound(r); const sel={}; (r.drivers||[]).forEach(d=>{ if(d.role==='beneficiary'||d.role==='helper') sel[d.id]=true; }); setSelectedDrivers(sel); }
    catch(e){ setMsg(e.message||"خودرو یافت نشد"); } };
  const chosenDriverIds=()=> vehicleFound?.drivers ? Object.keys(selectedDrivers).filter(k=>selectedDrivers[k]).map(k=>+k) : (found?.driver?[+found.driver.id]:[]);
  const add=async()=>{ const ids=chosenDriverIds(); if(!ids.length){setMsg("ابتدا راننده یا خودرو را جستجو و راننده‌های موردنظر را انتخاب کنید");return;} if(!lineId){setMsg("خط ویژه را انتخاب کنید");return;}
    try{ await SEND("POST","/temp-drivers",{driver_ids:ids,national_id:found?.driver?.national_id||null,line_id:+lineId,line_code_in_line:codeInLine||null,note:note||null});
      (setMsg("✓ تخصیص موقت ثبت شد"),window.KhatyarToast?.success("✓ تخصیص موقت ثبت شد")); setLineId("");setCodeInLine("");setNote(""); if(found)lookup(); if(vehicleFound)lookupVehicle(); load(); }
    catch(e){ setMsg(e.message||"خطا در افزودن"); } };
  const endTemp=async(id)=>{ if(!confirm("پایان این تخصیص موقت؟"))return; await SEND("DELETE","/temp-drivers/"+id); load(); if(found)lookup(); };
  const exportExcel=()=>{ if(!list||!list.length)return;
    const ws=XLSX.utils.json_to_sheet(list.map(t=>({"نام":t.first_name+" "+t.last_name,"کد ملی":t.national_id,"خط ویژه":t.line_code,"کد در خط":t.line_code_in_line||"","موبایل":t.mobile||"","توضیح":t.note||"","افزوده‌شده توسط":t.added_by_name||""})));
    const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,"رانندگان موقت"); XLSX.writeFile(wb,"رانندگان_موقت.xlsx"); };

  return(<div className="panel admin-workspace-page"><h3>🚕 رانندگان موقت خطوط ویژه</h3>
    <p style={{fontSize:13,color:"var(--muted)",marginBottom:12}}>رانندگانی که خط اصلی آن‌ها حفظ شده ولی به‌صورت موقت به خطوط ویژه (۳۰۰، ۵۰۰، ۵۰۱، ۵۰۲، ۵۰۳، ۵۰۵، ۷۰۰) اضافه شده‌اند. این رانندگان برای ناظر/اپراتور/بازرسِ آن خط قابل مشاهده و بررسی (چک‌لیست، تذکر) هستند.</p>

    <div className="card-p" style={{marginBottom:16}}>
      <h4 style={{marginBottom:10}}>افزودن راننده به خط ویژه</h4>
      <div className="row" style={{gap:8,flexWrap:"wrap",alignItems:"flex-end"}}>
        <div><label className="label">کد ملی راننده</label><input className="input" style={{maxWidth:170}} value={nid} onChange={e=>setNid(onlyDigits(e.target.value).slice(0,10))} placeholder="کد ملی" inputMode="numeric" maxLength="10"/></div>
        <button className="btn p" onClick={lookup}>🔍 جستجوی راننده</button>
        <div><label className="label">جستجوی خودرو / پلاک / کد بهره‌برداری</label><input className="input" style={{maxWidth:260}} value={vehicleQ} onChange={e=>setVehicleQ(e.target.value)} placeholder="مثلاً ۱۲۳ یا ایران ۱۲"/></div>
        <button className="btn p" onClick={lookupVehicle}>🚕 جستجوی خودرو</button>
      </div>
      {vehicleFound && vehicleFound.vehicle ? (
        <div style={{marginTop:12,padding:12,background:"#f6f9fc",borderRadius:10}}>
          <b style={{fontSize:15}}>خودرو: {vehicleFound.vehicle.plate || "—"}</b>
          <span style={{color:"var(--muted)",marginRight:10,fontSize:12}}>مدل: {vehicleFound.vehicle.model_name || "—"}</span>
          <div style={{fontSize:12.5,color:"var(--muted)",marginTop:4}}>
            خط فعلی خودرو: {vehicleFound.main_line && vehicleFound.main_line.line_code ? faPlain(vehicleFound.main_line.line_code) : (vehicleFound.vehicle.line_text || "نامشخص")}
          </div>
          <div style={{marginTop:10}}>
            <b style={{fontSize:12.5}}>انتخاب رانندگان برای ثبت همزمان:</b>
            {((vehicleFound.drivers || []).length === 0) ? (
              <p className="muted">برای این خودرو بهره‌بردار یا کمکی ثبت نشده است.</p>
            ) : (
              (vehicleFound.drivers || []).map(d => (
                <label key={d.id} className="row" style={{justifyContent:"space-between",background:"#fff",borderRadius:6,padding:"7px 10px",marginTop:5,cursor:"pointer"}}>
                  <span style={{fontSize:12.5}}>
                    {d.first_name || ""} {d.last_name || ""} — {d.role === 'beneficiary' ? 'بهره‌بردار' : d.role === 'helper' ? 'کمکی' : 'راننده'} — کد ملی: {faPlain(d.national_id || "")}
                  </span>
                  <input
                    type="checkbox"
                    checked={!!selectedDrivers[d.id]}
                    onChange={e => setSelectedDrivers({...selectedDrivers, [d.id]: e.target.checked})}
                  />
                </label>
              ))
            )}
          </div>
        </div>
      ) : null}
      {found?.driver&&<div style={{marginTop:12,padding:12,background:"#f6f9fc",borderRadius:10}}>
        <b style={{fontSize:15}}>{found.driver.first_name} {found.driver.last_name}</b>
        <span style={{color:"var(--muted)",marginRight:10,fontSize:12}}>کد ملی: {faPlain(found.driver.national_id)}</span>
        <div style={{fontSize:12.5,color:"var(--muted)",marginTop:4}}>خط اصلی: {found.main_line?.line_code?fa(found.main_line.line_code):"نامشخص"}{found.main_line?.line_code_in_line?(" — کد در خط: "+fa(found.main_line.line_code_in_line)):""}</div>
        {found.temp_lines?.length>0&&<div style={{marginTop:8}}>
          <b style={{fontSize:12.5}}>خطوط موقت فعلی:</b>
          {found.temp_lines.map(t=><div key={t.id} className="row" style={{justifyContent:"space-between",background:"#fff",borderRadius:6,padding:"5px 10px",marginTop:4}}>
            <span style={{fontSize:12.5}}>خط {fa(t.line_code)}{t.line_code_in_line?(" — کد "+fa(t.line_code_in_line)):""}</span>
            <button className="btn g" style={{color:"var(--danger)",fontSize:11,padding:"2px 8px"}} onClick={()=>endTemp(t.id)}>پایان</button>
          </div>)}
        </div>}
        <div className="row" style={{gap:8,flexWrap:"wrap",alignItems:"flex-end",marginTop:12}}>
          <div><label className="label">خط ویژه</label><select className="input" style={{maxWidth:200}} value={lineId} onChange={e=>setLineId(e.target.value)}><option value="">انتخاب…</option>{lines.map(l=><option key={l.id} value={l.id}>خط {l.code}{l.origin?(" ("+l.origin+")"):""}</option>)}</select></div>
          <div><label className="label">کد در خط (اختیاری)</label><input className="input" style={{maxWidth:120}} value={codeInLine} onChange={e=>setCodeInLine(e.target.value)} placeholder="کد"/></div>
          <div style={{flex:1,minWidth:160}}><label className="label">توضیح (اختیاری)</label><input className="input" value={note} onChange={e=>setNote(e.target.value)} placeholder="علت تخصیص"/></div>
          <button className="btn p" onClick={add}>➕ افزودن موقت</button>
        </div>
      </div>}
      {msg&&<p style={{marginTop:8,color:msg.startsWith("✓")?"var(--ok)":"var(--danger)",fontSize:13,fontWeight:700}}>{msg}</p>}
    </div>

    <div className="filters" style={{flexWrap:"wrap",gap:8,marginBottom:10}}>
      <select className="input" style={{maxWidth:200}} value={fLine} onChange={e=>setFLine(e.target.value)}><option value="">همهٔ خطوط ویژه</option>{lines.map(l=><option key={l.id} value={l.id}>خط {l.code}</option>)}</select>
      <button className="btn p" onClick={load}>اعمال</button>
      <button className="btn g" onClick={()=>{setFLine("");setTimeout(load,0);}}>همه</button>
      <button className="btn g" onClick={exportExcel} disabled={!list||!list.length}>⤓ خروجی اکسل</button>
    </div>
    {list===null?<p className="muted">در حال بارگذاری…</p>:list.length===0?<p className="muted">راننده موقتی ثبت نشده است.</p>:
    <div style={{overflowX:"auto"}}><table style={{fontSize:12.5,minWidth:720}}><thead><tr><th>نام</th><th>کد ملی</th><th>خط ویژه</th><th>کد در خط</th><th>موبایل</th><th>توضیح</th><th>افزوده توسط</th><th></th></tr></thead><tbody>
      {list.map(t=><tr key={t.id}>
        <td style={{fontWeight:700}}>{t.first_name} {t.last_name}</td><td style={{direction:"ltr",textAlign:"right"}}>{faPlain(t.national_id)}</td>
        <td><span className="badge" style={{background:"#dbeafe",color:"#1d4ed8"}}>{fa(t.line_code)}</span></td>
        <td>{t.line_code_in_line?fa(t.line_code_in_line):"—"}</td><td style={{direction:"ltr",textAlign:"right",fontSize:11}}>{t.mobile||"—"}</td>
        <td style={{fontSize:11.5,color:"var(--muted)"}}>{t.note||"—"}</td><td style={{fontSize:11}}>{t.added_by_name||"—"}</td>
        <td><button className="btn g" style={{color:"var(--danger)",fontSize:11,padding:"2px 8px"}} onClick={()=>endTemp(t.id)}>پایان</button></td>
      </tr>)}
    </tbody></table></div>}
  </div>);
}

function Commitments(){
  const [tab,setTab]=useState("add");
  const [users,setUsers]=useState([]);
  const [reasons,setReasons]=useState([]);
  // فرم ثبت
  const [uid,setUid]=useState("");
  const [uq,setUq]=useState("");
  const [reasonId,setReasonId]=useState("");
  const [title,setTitle]=useState("");
  const [desc,setDesc]=useState("");
  const [cdate,setCdate]=useState(todayJStr());
  const [att,setAtt]=useState(null);
  const [msg,setMsg]=useState("");
  // فهرست همه
  const [all,setAll]=useState(null);
  const [fUser,setFUser]=useState("");
  const [fReason,setFReason]=useState("");
  // مدیریت دلایل
  const [newReason,setNewReason]=useState("");

  const loadUsers=()=>db.users().then(setUsers).catch(()=>{});
  const loadReasons=()=>GET("/admin/commitment-reasons").then(r=>setReasons(r||[])).catch(()=>{});
  useEffect(()=>{loadUsers();loadReasons();},[]);

  const pickFile=(e)=>{ const f=e.target.files[0]; if(!f)return; if(f.size>5*1024*1024){setMsg("حجم فایل باید کمتر از ۵ مگابایت باشد");return;}
    const rd=new FileReader(); rd.onload=()=>setAtt({name:f.name,data:rd.result}); rd.readAsDataURL(f); };

  const save=async()=>{
    if(!uid){setMsg("کاربر را انتخاب کنید");return;}
    const rTitle=reasonId?(reasons.find(r=>r.id==reasonId)||{}).title:"";
    const finalTitle=(title.trim()||rTitle).trim();
    if(!finalTitle){setMsg("عنوان تعهد را وارد کنید یا یک دلیل انتخاب کنید");return;}
    try{ await SEND("POST","/admin/user-commitments",{user_id:+uid,title:finalTitle,reason_id:reasonId?+reasonId:null,description:desc,commit_jdate:cdate,attachment_name:att?att.name:null,attachment_data:att?att.data:null});
      (setMsg("✓ تعهد ثبت شد"),window.KhatyarToast?.success("✓ تعهد ثبت شد")); setTitle("");setDesc("");setAtt(null);setReasonId("");
      if(tab==="list")loadAll(); }
    catch(e){ setMsg(e.message||"خطا در ثبت"); }
  };

  const loadAll=()=>{ const p=[]; if(fUser)p.push("user_id="+fUser); if(fReason)p.push("reason_id="+fReason);
    GET("/admin/commitments-all"+(p.length?"?"+p.join("&"):"")).then(r=>setAll(r||[])).catch(()=>setAll([])); };
  useEffect(()=>{ if(tab==="list")loadAll(); },[tab]);
  const del=async(id)=>{ if(!confirm("حذف این تعهد؟"))return; await SEND("DELETE","/admin/user-commitments/"+id); loadAll(); };
  const viewAtt=async(id)=>{ try{ const r=await GET("/admin/user-commitments/"+id+"/attachment"); if(r.attachment_data){ const w=window.open(); if(w) w.document.write('<iframe src="'+r.attachment_data+'" style="width:100%;height:100%;border:0"></iframe>'); } }catch(e){ alert("پیوست در دسترس نیست"); } };
  const exportAll=()=>{ if(!all||!all.length)return;
    const ws=XLSX.utils.json_to_sheet(all.map(c=>({"کاربر":c.user_name,"سمت":c.user_role||"",  "عنوان تعهد":c.title,"دلیل":c.reason_title||"",  "تاریخ":c.commit_jdate,"توضیح":c.description||"","ثبت‌کننده":c.created_by_name||"","پیوست":c.has_attachment?"دارد":"ندارد"})));
    const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,"تعهدات"); XLSX.writeFile(wb,"تعهدات_انضباطی.xlsx"); };

  // مدیریت دلایل
  const addReason=async()=>{ if(!newReason.trim())return; await SEND("POST","/admin/commitment-reasons",{title:newReason.trim()}); setNewReason(""); loadReasons(); };
  const toggleReason=async(r)=>{ await SEND("POST","/admin/commitment-reasons",{...r,is_active:r.is_active?0:1}); loadReasons(); };
  const delReason=async(id)=>{ if(!confirm("حذف این دلیل؟"))return; await SEND("DELETE","/admin/commitment-reasons/"+id); loadReasons(); };

  const fUsers=users.filter(u=>{ const s=(u.first_name+" "+u.last_name+" "+(u.role_title||"")); return !uq||s.indexOf(uq)>=0; });

  return(<div className="panel admin-workspace-page"><h3>📋 تعهدات انضباطی</h3>
    <div className="row" style={{gap:8,marginBottom:14,flexWrap:"wrap"}}>
      {[["add","➕ ثبت تعهد"],["list","📑 فهرست تعهدات"],["reasons","⚙ مدیریت دلایل"]].map(([k,l])=>
        <button key={k} className={"btn "+(tab===k?"p":"g")} onClick={()=>setTab(k)}>{l}</button>)}
    </div>

    {tab==="add"&&<div>
      <div className="row" style={{gap:10,flexWrap:"wrap",alignItems:"flex-end",marginBottom:10}}>
        <div><label className="label">جستجوی کاربر</label><input className="input" placeholder="نام/سمت…" value={uq} onChange={e=>setUq(e.target.value)} style={{maxWidth:160}}/></div>
        <div style={{flex:1,minWidth:220}}><label className="label">کاربر *</label><select className="input" value={uid} onChange={e=>setUid(e.target.value)}><option value="">انتخاب کاربر…</option>{fUsers.map(u=><option key={u.id} value={u.id}>{u.first_name} {u.last_name} — {u.role_title}</option>)}</select></div>
        <div><label className="label">تاریخ اخذ</label><JDate value={cdate} onChange={setCdate} jalali/></div>
      </div>
      <label className="label">دلیل تعهد (از لیست)</label>
      <select className="input" value={reasonId} onChange={e=>{setReasonId(e.target.value); const rt=(reasons.find(r=>r.id==e.target.value)||{}).title; if(rt&&!title)setTitle(rt);}}>
        <option value="">— انتخاب دلیل (اختیاری) —</option>
        {reasons.filter(r=>r.is_active).map(r=><option key={r.id} value={r.id}>{r.title}</option>)}
      </select>
      <label className="label" style={{marginTop:10}}>عنوان تعهد {reasonId?"(در صورت خالی بودن، از دلیل استفاده می‌شود)":"*"}</label>
      <input className="input" placeholder="مثلاً تعهد عدم تکرار تأخیر" value={title} onChange={e=>setTitle(e.target.value)}/>
      <label className="label" style={{marginTop:10}}>توضیحات (اختیاری)</label>
      <textarea className="input" rows="2" value={desc} onChange={e=>setDesc(e.target.value)}/>
      <div className="row" style={{gap:10,marginTop:10,alignItems:"center",flexWrap:"wrap"}}>
        <label className="btn g" style={{cursor:"pointer"}}>📎 پیوست (تصویر/PDF)<input type="file" accept="image/*,application/pdf" style={{display:"none"}} onChange={pickFile}/></label>
        {att&&<span style={{fontSize:12,color:"var(--ok)"}}>✓ {att.name}</span>}
        <button className="btn p" onClick={save}>ثبت تعهد</button>
      </div>
      {msg&&<p style={{marginTop:8,color:msg.startsWith("✓")?"var(--ok)":"var(--danger)",fontSize:13,fontWeight:700}}>{msg}</p>}
    </div>}

    {tab==="list"&&<div>
      <div className="filters" style={{flexWrap:"wrap",gap:8,marginBottom:10}}>
        <select className="input" style={{maxWidth:200}} value={fUser} onChange={e=>setFUser(e.target.value)}><option value="">همهٔ کاربران</option>{users.map(u=><option key={u.id} value={u.id}>{u.first_name} {u.last_name}</option>)}</select>
        <select className="input" style={{maxWidth:180}} value={fReason} onChange={e=>setFReason(e.target.value)}><option value="">همهٔ دلایل</option>{reasons.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select>
        <button className="btn p" onClick={loadAll}>اعمال</button>
        <button className="btn g" onClick={()=>{setFUser("");setFReason("");setTimeout(loadAll,0);}}>پاک</button>
        <button className="btn g" onClick={exportAll} disabled={!all||!all.length}>⤓ خروجی اکسل</button>
      </div>
      {all===null?<p className="muted">در حال بارگذاری…</p>:all.length===0?<p className="muted">تعهدی ثبت نشده است.</p>:
      <div style={{overflowX:"auto"}}><table style={{fontSize:12.5,minWidth:760}}><thead><tr><th>کاربر</th><th>سمت</th><th>عنوان</th><th>دلیل</th><th>تاریخ</th><th>پیوست</th><th>ثبت‌کننده</th><th></th></tr></thead><tbody>
        {all.map(c=><tr key={c.id}>
          <td style={{fontWeight:700}}>{c.user_name}</td><td style={{fontSize:11,color:"var(--muted)"}}>{c.user_role||"—"}</td>
          <td>{c.title}</td><td style={{fontSize:11.5}}>{c.reason_title||"—"}</td><td>{fa(c.commit_jdate)}</td>
          <td>{c.has_attachment?<button className="btn t" style={{fontSize:11,padding:"2px 8px"}} onClick={()=>viewAtt(c.id)}>مشاهده</button>:"—"}</td>
          <td style={{fontSize:11}}>{c.created_by_name||"—"}</td>
          <td><button className="btn g" style={{color:"var(--danger)",fontSize:11,padding:"2px 8px"}} onClick={()=>del(c.id)}>حذف</button></td>
        </tr>)}
      </tbody></table></div>}
    </div>}

    {tab==="reasons"&&<div>
      <p style={{fontSize:13,color:"var(--muted)",marginBottom:10}}>دلایل از پیش‌تعریف‌شده برای تعهدات. هنگام ثبت تعهد می‌توان از این لیست انتخاب کرد.</p>
      <div className="row" style={{gap:8,marginBottom:12,flexWrap:"wrap"}}>
        <input className="input" style={{flex:1,minWidth:220}} placeholder="عنوان دلیل جدید (مثلاً تأخیر مکرر در حضور)" value={newReason} onChange={e=>setNewReason(e.target.value)}/>
        <button className="btn p" onClick={addReason}>+ افزودن</button>
      </div>
      {reasons.length===0?<p className="muted">هنوز دلیلی تعریف نشده است.</p>:
      <table><thead><tr><th>عنوان</th><th>وضعیت</th><th>عملیات</th></tr></thead><tbody>
        {reasons.map(r=><tr key={r.id}>
          <td style={{fontWeight:700}}>{r.title}</td>
          <td><span style={{color:r.is_active?"var(--ok)":"var(--muted)"}}>{r.is_active?"فعال":"غیرفعال"}</span></td>
          <td><button className="btn g" style={{fontSize:11,padding:"3px 8px"}} onClick={()=>toggleReason(r)}>{r.is_active?"غیرفعال":"فعال"}</button> <button className="btn g" style={{fontSize:11,padding:"3px 8px",color:"var(--danger)"}} onClick={()=>delReason(r.id)}>حذف</button></td>
        </tr>)}
      </tbody></table>}
    </div>}
  </div>);
}

function UserActivity(){
  const [users,setUsers]=useState([]); const [uid,setUid]=useState(""); const [q,setQ]=useState("");
  const [from,setFrom]=useState(""); const [to,setTo]=useState(""); const [data,setData]=useState(null);
  const [loading,setLoading]=useState(false); const [error,setError]=useState(''); const [usersError,setUsersError]=useState(''); const [detailBusy,setDetailBusy]=useState(false);
  const requestId=useRef(0);
  useEffect(()=>{db.users().then(setUsers).catch(e=>setUsersError(e.message||'دریافت فهرست کاربران ناموفق بود'));},[]);
  const load=async()=>{if(!uid){setError('لطفاً یک کاربر انتخاب کنید.');return;}const f=from||new Date().toISOString().slice(0,10);const tt=to||f;
    if(f>tt){setError('تاریخ شروع نباید بعد از تاریخ پایان باشد.');return;}
    const req=++requestId.current;setLoading(true);setError('');setData(null);
    try{const result=await GET(`/admin/user-activity-range?user_id=${encodeURIComponent(uid)}&from=${encodeURIComponent(f)}&to=${encodeURIComponent(tt)}`);if(req===requestId.current)setData(result);}catch(e){if(req===requestId.current)setError(e.message||'دریافت گزارش فعالیت ناموفق بود');}finally{if(req===requestId.current)setLoading(false);} };
  const fmt=(sec)=>{ sec=+sec||0; const h=Math.floor(sec/3600),m=Math.floor((sec%3600)/60); return (h?fa(h)+" ساعت ":"")+fa(m)+" دقیقه"; };
  const filtered=users.filter(u=>{ const s=(u.first_name+" "+u.last_name+" "+(u.role_title||"")); return !q||s.indexOf(q)>=0; });
  const selName=()=>{ const u=users.find(x=>x.id==uid); return u?(u.first_name+" "+u.last_name):""; };
  const exportExcel=()=>{ if(!data)return; const rows=[
      ["کاربر",selName()],["از تاریخ",jLabel(data.from)],["تا تاریخ",jLabel(data.to)],
      ["مدت استفاده از برنامه",fmt(data.usage_seconds)],["مدت روشن‌بودن اینترنت",fmt(data.online_seconds)],
      ["مدت روشن‌بودن GPS",fmt(data.gps_on_seconds)],["اولین ورود",data.first_login?fj(data.first_login):"—"],["آخرین خروج",data.last_logout?fj(data.last_logout):"—"]];
    const ws=XLSX.utils.aoa_to_sheet(rows); const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,"فعالیت"); XLSX.writeFile(wb,`فعالیت_${selName()}.xlsx`); };
  // خروجی اکسل ریز عملکرد: ساعات استفاده، خاموشی GPS و قطعی اینترنت (از سرور با زمان شمسی)
  const exportDetail=async()=>{ if(!uid)return alert("یک کاربر را انتخاب کنید");
    const f=from||new Date().toISOString().slice(0,10); const tt=to||f;
    if(f>tt)return setError('تاریخ شروع نباید بعد از تاریخ پایان باشد.');
    setDetailBusy(true);
    try{
      const res=await fetch(`${API_BASE}/admin/user-activity/export?user_id=${uid}&from=${f}&to=${tt}`,{headers:tok()});
      if(!res.ok) throw new Error("خطا در دریافت فایل");
      const blob=await res.blob(); const a=document.createElement("a");
      const url=URL.createObjectURL(blob);a.href=url; a.download=`ریز_عملکرد_${selName()}_${f}_${tt}.csv`; a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
    }catch(e){ setError(e.message||"خطا در دریافت ریز عملکرد"); }finally{setDetailBusy(false);}
  };
  // خروجی اکسل فعالیت همهٔ کاربران (گزارش کلی)
  const [allBusy,setAllBusy]=useState(false);
  const exportAll=async()=>{
    const f=from||new Date().toISOString().slice(0,10); const tt=to||f;
    if(f>tt)return setError('تاریخ شروع نباید بعد از تاریخ پایان باشد.');
    setAllBusy(true);
    try{
      const r=await GET(`/admin/user-activity-all?from=${f}&to=${tt}`);
      if(!r||!r.people||!r.people.length){ alert("داده‌ای برای این بازه یافت نشد"); setAllBusy(false); return; }
      const cols=["نام","سمت","مدت استفاده (دقیقه)","مدت آنلاین (دقیقه)","مدت GPS روشن (دقیقه)","استفاده از VPN","پیامک ارسالی","پیامک آبونمان","تعداد تعهدات"];
      const rows=r.people.map(p=>[p.name,p.role_title||"",Math.round((p.usage_seconds||0)/60),Math.round((p.online_seconds||0)/60),Math.round((p.gps_on_seconds||0)/60),p.vpn_used?"بله":"خیر",p.sms_total||0,p.sms_abonman||0,p.commitments_count||0]);
      const ws=XLSX.utils.aoa_to_sheet([cols,...rows]); const wb=XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb,ws,"فعالیت همه کاربران"); XLSX.writeFile(wb,`فعالیت_همه_کاربران_${f}_${tt}.xlsx`);
    }catch(e){ alert(e.message||"خطا"); }
    setAllBusy(false);
  };
  return(<div className="panel admin-workspace-page user-activity-page"><div className="user-activity-intro"><h3>گزارش فعالیت کاربران</h3><p>مدت استفاده از برنامه، اتصال اینترنت، GPS و رویدادهای شبکه را در بازهٔ دلخواه بررسی کنید.</p></div>
   {usersError&&<p className="workspace-inline-error" role="alert">{usersError}</p>}
   <div className="row" style={{gap:8,flexWrap:"wrap",alignItems:"flex-end"}}>
     <div><label className="label">جستجوی کاربر</label><input className="input" placeholder="نام/سمت…" value={q} onChange={e=>setQ(e.target.value)} style={{maxWidth:170}}/></div>
     <div><label className="label">کاربر</label><select className="input" style={{maxWidth:240}} value={uid} onChange={e=>{setUid(e.target.value);setData(null);setError('');requestId.current++;setLoading(false);}}><option value="">انتخاب…</option>{filtered.map(u=><option key={u.id} value={u.id}>{u.first_name} {u.last_name} — {u.role_title}</option>)}</select></div>
     <div><label className="label">از تاریخ</label><br/><JDate value={from} onChange={setFrom} placeholder="از تاریخ"/></div>
     <div><label className="label">تا تاریخ</label><br/><JDate value={to} onChange={setTo} placeholder="تا تاریخ"/></div>
     <button className="btn p" onClick={load} disabled={loading}>{loading?'در حال دریافت…':'نمایش گزارش'}</button>
     {data&&<button className="btn g" onClick={exportExcel}>⬇ خروجی Excel (خلاصه)</button>}
     {uid&&<button className="btn t" disabled={detailBusy} onClick={exportDetail}>{detailBusy?'در حال دریافت…':'⬇ خروجی اکسل ریز عملکرد'}</button>}
     <button className="btn g" onClick={exportAll} disabled={allBusy} style={{background:"#0f766e",color:"#fff"}}>{allBusy?"در حال آماده‌سازی…":"⬇ خروجی اکسل همهٔ کاربران"}</button></div>
   {error&&<div className="workspace-inline-error" role="alert">{error}</div>}
   {!data&&!loading&&!error&&<div className="user-activity-empty" role="status">یک کاربر و بازهٔ تاریخی را انتخاب کنید، سپس «نمایش گزارش» را بزنید.</div>}
   {data&&<div className="kpis" style={{marginTop:14}}>
     <div className="kpi"><div className="n">{fmt(data.usage_seconds)}</div><div className="l">مدت استفاده از برنامه</div></div>
     <div className="kpi"><div className="n">{fmt(data.online_seconds)}</div><div className="l">مدت روشن‌بودن اینترنت</div></div>
     <div className="kpi"><div className="n">{fmt(data.gps_on_seconds)}</div><div className="l">مدت روشن‌بودن GPS</div></div>
     <div className="kpi"><div className="n">{data.first_login?fj(data.first_login):"—"}</div><div className="l">اولین ورود</div></div>
     <div className="kpi"><div className="n">{data.last_logout?fj(data.last_logout):"—"}</div><div className="l">آخرین خروج</div></div>
     <div className="kpi" style={{borderColor:data.vpn_used?"#e23b54":undefined}}><div className="n" style={{color:data.vpn_used?"#e23b54":"#16a06a",fontSize:18}}>{data.vpn_used?"بله":"خیر"}</div><div className="l">استفاده از VPN (فیلترشکن)</div></div>
   </div>}
   {data&&data.vpn_spans&&data.vpn_spans.length>0&&<div className="panel" style={{marginTop:14,borderColor:"#f3c0ca"}}>
     <h3 style={{color:"#e23b54"}}>زمان‌های روشن‌بودن فیلترشکن ({fa(data.vpn_spans.length)})</h3>
     <ResponsiveTable><thead><tr><th>#</th><th>روشن شد</th><th>خاموش شد</th></tr></thead>
     <tbody>{data.vpn_spans.map((s,i)=><tr key={i}><td>{fa(i+1)}</td><td>{fj(s[0])}</td><td>{fj(s[1])}</td></tr>)}</tbody></ResponsiveTable>
   </div>}
   {data&&data.vpn_events&&data.vpn_events.length>0&&<div style={{marginTop:12}}>
     <h3 style={{color:"#e23b54"}}>رویدادهای شبکه و کشور IP</h3>
     <ResponsiveTable><thead><tr><th>زمان</th><th>وضعیت</th><th>کشور IP</th><th>IP</th></tr></thead>
     <tbody>{data.vpn_events.map((e,i)=><tr key={i}>
       <td>{fj(e.at)}</td>
       <td><span style={{color:e.state?"#e23b54":"#16a06a"}}>{e.state?"فیلترشکن روشن":"خاموش"}</span></td>
       <td style={{fontWeight:700,color:(e.country&&e.country!=="IR")?"#d97706":"inherit"}} dir="ltr">{e.country||"—"}</td>
       <td dir="ltr" style={{fontSize:11}}>{e.ip||"—"}</td>
     </tr>)}</tbody></ResponsiveTable>
   </div>}
   <p className="muted" style={{marginTop:10,fontSize:12}}>مدت روشن/خاموش بودن اینترنت و GPS از اپ موبایل ارسال می‌شود و برای کاربرانی که اپ نصب دارند در دسترس است.</p>
  </div>);
}

function PresentChart(){
  const [data,setData]=useState(null);
  const {refresh:load,busy,error}=useManualSnapshot(()=>db.presentStats().then(setData));
  if(!data) return <div className="panel"><h3>نمودار زندهٔ رانندگان حاضر</h3>{error?<p role="alert">{error}</p>:<p className="muted">در حال بارگذاری…</p>}<button className="btn g" disabled={busy} onClick={load}>به‌روزرسانی</button></div>;
  const all=data.lines||[];
  const withDrivers=all.filter(l=>l.present>0).sort((a,b)=>b.present-a.present);
  const zero=all.filter(l=>!l.present||l.present===0);
  const max=withDrivers.length?withDrivers[0].present:1;
  return(<div className="panel admin-workspace-page"><h3>نمودار زندهٔ رانندگان حاضر در خطوط
    <span className="row" style={{gap:8}}><span className="btn g">جمع کل: {fa(data.total_present||0)}</span>
      <button className="btn g" disabled={busy} onClick={load}>به‌روزرسانی</button></span></h3>
    {withDrivers.length?<div style={{display:"flex",flexDirection:"column",gap:8,marginTop:6}}>
      {withDrivers.map(l=>{ const pct=Math.round((l.present/max)*100);
        return(<div key={l.line_id} style={{display:"flex",alignItems:"center",gap:10}}>
          <div style={{minWidth:130,fontSize:13,textAlign:"left"}}>
            <b>خط {l.code||"—"}</b> <span className="muted" style={{fontSize:11}}>#{fa(l.line_id)}</span>
            {l.origin?<div className="muted" style={{fontSize:11}}>{l.origin}{l.destination?` ← ${l.destination}`:""}</div>:null}
          </div>
          <div style={{flex:1,background:"#eef1f7",borderRadius:8,height:26,position:"relative",overflow:"hidden"}}>
            <div style={{width:pct+"%",height:"100%",background:"linear-gradient(90deg,#0d7a5f,#16a06a)",borderRadius:8,transition:"width .5s"}}></div>
            <span style={{position:"absolute",right:8,top:0,lineHeight:"26px",fontSize:12,fontWeight:700,color:pct>40?"#fff":"#0d7a5f"}}>{fa(l.present)} نفر</span>
          </div>
        </div>); })}
    </div>:<p className="muted" style={{textAlign:"center",padding:"20px 0"}}>در حال حاضر هیچ راننده‌ای در هیچ خطی حاضر نیست.</p>}

    {zero.length>0&&<div style={{marginTop:18}}>
      <h4 style={{margin:"6px 0"}}>خطوط بدون رانندهٔ حاضر ({fa(zero.length)})</h4>
      <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
        {zero.map(l=><span key={l.line_id} className="badge b-no" style={{fontSize:12}}>خط {l.code||"—"} <span style={{opacity:.7}}>#{fa(l.line_id)}</span></span>)}
      </div>
    </div>}
    <p style={{fontSize:12,color:"var(--muted)",marginTop:14}}>نمودار به‌صورت دستی به‌روز می‌شود؛ خطوط دارای راننده به‌ترتیب بیشترین به کمترین نمایش داده می‌شوند و خطوط بدون راننده جداگانه فهرست شده‌اند.</p>
    {error&&<p role="alert">{error}</p>}
  </div>);
}

function PresentStats(){
  const [data,setData]=useState(null); const [q,setQ]=useState("");
  const {refresh:load,busy,error}=useManualSnapshot(()=>db.presentStats().then(setData));
  const chartRef=useRef();
  // فقط خطوطی که حداقل ۱ نفر حاضر دارند (برای سرعت و وضوح)
  const present1=React.useMemo(()=>(data?.lines||[]).filter(l=>(l.present||0)>=1).sort((a,b)=>b.present-a.present),[data]);
  useEffect(()=>{
    if(!chartRef.current||!present1.length) return;
    const top=present1.slice(0,15);
    return khMountChart(()=>[chartRef.current,{type:"bar",data:{labels:top.map(l=>"خط "+(l.code||l.line_id)),
      datasets:[{label:"تعداد حاضر",data:top.map(l=>l.present),backgroundColor:"#0d7a5f",borderRadius:6}]},
      options:{indexAxis:"y",plugins:{legend:{display:false}},scales:{x:{ticks:{font:{family:"Vazirmatn"},precision:0}},y:{ticks:{font:{family:"Vazirmatn"}}}}}}]);
  },[present1]);
  if(!data) return <div className="panel"><h3>آمار لحظه‌ای حاضرین در خطوط</h3>{error?<p role="alert">{error}</p>:<p className="muted">در حال بارگذاری…</p>}<button className="btn g" disabled={busy} onClick={load}>به‌روزرسانی</button></div>;
  const term=q.trim();
  const rows=present1.filter(l=>!term ||
    (l.code&&String(l.code).includes(term)) ||
    (l.origin&&l.origin.includes(term)) ||
    (l.destination&&l.destination.includes(term)));
  return(<div className="panel admin-workspace-page"><h3>آمار لحظه‌ای حاضرین در خطوط
    <span className="row" style={{gap:8}}><span className="btn g">جمع کل: {fa(data.total_present||0)}</span></span></h3>
    <div className="row" style={{gap:8,marginBottom:10}}>
      <input className="input" style={{maxWidth:260}} placeholder="فیلتر بر اساس نام/کد خط یا مبدا/مقصد" value={q} onChange={e=>setQ(e.target.value)}/>
      <button className="btn g" disabled={busy} onClick={load}>به‌روزرسانی</button>
    </div>
    {present1.length>0&&<div style={{marginBottom:14}}><b style={{fontSize:13}}>نمودار لحظه‌ای حاضرین (خطوط فعال):</b><canvas ref={chartRef} height="120"></canvas></div>}
    <table><thead><tr><th>ردیف</th><th>کد خط</th><th>مبدا</th><th>مقصد</th><th>تعداد حاضر</th></tr></thead>
      <tbody>{rows.length?rows.map((l,i)=><tr key={l.line_id}>
        <td>{fa(i+1)}</td><td>{l.code||"—"}</td><td>{l.origin||"—"}</td><td>{l.destination||"—"}</td>
        <td><b style={{color:l.present>0?"#0d7a5f":"var(--muted)"}}>{fa(l.present)}</b></td></tr>)
        :<tr><td colSpan={5} className="muted" style={{textAlign:"center"}}>در حال حاضر هیچ خطی نیروی حاضر ندارد</td></tr>}</tbody></table>
    <p style={{fontSize:12,color:"var(--muted)",marginTop:8}}>فقط خطوط دارای حداقل یک نیروی حاضر نمایش داده می‌شوند. با دکمهٔ به‌روزرسانی تازه می‌شود.</p>
    {error&&<p role="alert">{error}</p>}
  </div>);
}

function CovertSelfieImg({id}){
  const [src,setSrc]=React.useState(null);
  React.useEffect(()=>{ let alive=true;
    fetch(API_BASE+"/admin/covert-selfies/"+id+"/image",{headers:tok()})
      .then(r=>r.blob()).then(b=>{ if(alive) setSrc(URL.createObjectURL(b)); }).catch(()=>{});
    return ()=>{ alive=false; };
  },[id]);
  if(!src)return <div style={{width:"100%",height:150,background:"#eef1f7",borderRadius:8}}/>;
  return <img src={src} alt="" style={{width:"100%",height:150,objectFit:"cover",borderRadius:8}} />;
}
function CovertSelfieRequestForm(){
  const [users,setUsers]=useState([]); const [roles,setRoles]=useState([]); const [zones,setZones]=useState([]);
  const [mode,setMode]=useState("user"); // user | role | zone
  const [sel,setSel]=useState(""); const [note,setNote]=useState(""); const [busy,setBusy]=useState(false); const [result,setResult]=useState(null);
  useEffect(()=>{
    db.usersLite&&db.usersLite().then(u=>setUsers(u||[])).catch(()=>{});
    db.roles&&db.roles().then(r=>setRoles(r||[])).catch(()=>{});
    db.zones&&db.zones().then(z=>setZones(z||[])).catch(()=>{});
  },[]);
  const send=async()=>{ if(!sel){alert("یک گزینه انتخاب کنید");return;} setBusy(true); setResult(null);
    try{ const body={note}; body[mode==="user"?"user_id":mode==="role"?"role_id":"zone_id"]=+sel;
      const r=await SEND("POST","/admin/covert-selfie-request",body);
      setResult({ok:true,msg:`درخواست نظارت ثبت شد؛ کاربر تا ۳۰ دقیقه فرصت دارد در اپ فعال، دوربین را باز کند و تصویر را ارسال کند.`}); setSel(""); setNote("");
    }catch(e){ setResult({ok:false,msg:e.message}); } setBusy(false); };
  return(<div style={{background:"var(--brand-soft)",borderRadius:12,padding:14,marginBottom:16}}>
    <h4 style={{margin:"0 0 10px"}}>📤 ارسال درخواست نظارت</h4>
    <p style={{fontSize:12.5,color:"var(--muted)",marginBottom:10}}>درخواست در اپِ فعال نمایش داده می‌شود. تصویر پس از بازکردن دوربین و ارسال توسط کاربر در بخش تصاویر نظارت ثبت می‌شود؛ ثبت درخواست به معنی دریافت تصویر نیست.</p>
    <div className="row" style={{gap:8,marginBottom:8,flexWrap:"wrap"}}>
      {[["user","فرد خاص"],["role","سمت"],["zone","منطقه"]].map(([m,t])=>
        <label key={m} style={{display:"inline-flex",gap:4,alignItems:"center",cursor:"pointer",fontSize:13}}>
          <input type="radio" name="covert_mode" value={m} checked={mode===m} onChange={()=>{setMode(m);setSel("");}}/>{t}</label>)}
    </div>
    <select className="input" style={{marginBottom:8}} value={sel} onChange={e=>setSel(e.target.value)}>
      <option value="">انتخاب کنید…</option>
      {mode==="user"&&users.map(u=><option key={u.id} value={u.id}>{u.first_name} {u.last_name}</option>)}
      {mode==="role"&&roles.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}
      {mode==="zone"&&zones.map(z=><option key={z.id} value={z.id}>{z.name}</option>)}
    </select>
    <input className="input" placeholder="یادداشت (اختیاری)" value={note} onChange={e=>setNote(e.target.value)} style={{marginBottom:8}}/>
    <button className="btn p" disabled={busy||!sel} onClick={send}>{busy?"در حال ارسال…":"درخواست نظارت هدفمند"}</button>
    {result&&<p style={{marginTop:8,fontSize:13,color:result.ok?"var(--ok)":"var(--danger)"}}>{result.msg}</p>}
  </div>);
}

function CovertSelfies(){
  const [tab,setTab]=React.useState("command");
  const TABS=[["command","درخواست نظارت فوری"],["request","درخواست نظارت هدفمند"],["gallery","تصاویر نظارت"]];
  return(<div className="admin-workspace-page">
    <div className="tabbar" style={{display:"flex",gap:8,marginBottom:14,borderBottom:"2px solid var(--line)",flexWrap:"wrap"}}>
      {TABS.map(([k,lbl])=>
        <button key={k} onClick={()=>setTab(k)} style={{background:"none",border:"none",borderBottom:tab===k?"3px solid var(--brand)":"3px solid transparent",padding:"8px 14px",cursor:"pointer",fontWeight:tab===k?800:500,color:tab===k?"var(--brand)":"var(--muted)",fontFamily:"inherit",fontSize:14}}>{lbl}</button>)}
    </div>
    {tab==="command"&&<CovertCommand/>}
    {tab==="request"&&<div className="panel"><CovertSelfieRequestForm/></div>}
    {tab==="gallery"&&<CovertGallery/>}
  </div>);
}

function CovertCommand(){
  const [cmdType,setCmdType]=React.useState("all");
  const [cmdUsers,setCmdUsers]=React.useState([]); const [cmdRoles,setCmdRoles]=React.useState([]); const [cmdZones,setCmdZones]=React.useState([]);
  const [users,setUsers]=React.useState([]); const [roles,setRoles]=React.useState([]); const [zones,setZones]=React.useState([]);
  const [cmdBusy,setCmdBusy]=React.useState(false); const [cmdResult,setCmdResult]=React.useState(null);
  React.useEffect(()=>{ db.usersLite().then(u=>setUsers(u||[])).catch(()=>{}); db.roles().then(r=>setRoles(r||[])).catch(()=>{}); db.zones&&db.zones().then(z=>setZones(z||[])).catch(()=>{}); },[]);
  const sendCmd=async()=>{
    if(!confirm("درخواست سلفی با پیش‌نمایش دوربین و تأیید کاربر ارسال شود؟"))return;
    setCmdBusy(true); setCmdResult(null);
    try{ const ids=cmdType==="user"?cmdUsers:cmdType==="role"?cmdRoles:cmdZones;
      const r=await SEND("POST","/admin/covert-selfie/command",{target_type:cmdType,ids});
      setCmdResult(`درخواست برای ${fa(r.sent||0)} کاربر ثبت شد. دریافت عکس پس از تأیید کاربر و ذخیره موفق در سرور است.`);
    }catch(e){setCmdResult("خطا: "+e.message);}finally{setCmdBusy(false);}
  };
  return(<div className="panel" style={{background:"var(--brand-soft)",borderRadius:12}}>
    <h3 style={{marginBottom:8}}>درخواست نظارت فوری</h3>
    <p style={{fontSize:13,color:"var(--muted)",marginBottom:10}}>در نسخهٔ اصلاح‌شده، برنامه در حالت باز درخواست را بررسی و دوربین را با اطلاع و تأیید کاربر نمایش می‌دهد. ثبت درخواست به معنی دریافت عکس نیست.</p>
    <div className="row" style={{gap:8,flexWrap:"wrap",marginBottom:10}}>
      {[["all","همهٔ نیروها"],["user","کاربر مشخص"],["role","سمت مشخص"],["zone","منطقهٔ مشخص"]].map(([v,t])=>
        <button key={v} className={"btn "+(cmdType===v?"p":"g")} onClick={()=>setCmdType(v)}>{t}</button>)}
    </div>
    {cmdType==="user"&&<div><label className="label">انتخاب کاربر:</label>
      <select className="input" multiple style={{height:100}} onChange={e=>setCmdUsers([...e.target.selectedOptions].map(o=>+o.value))}>
        {users.map(u=><option key={u.id} value={u.id}>{u.first_name} {u.last_name}</option>)}</select></div>}
    {cmdType==="role"&&<div><label className="label">انتخاب سمت:</label>
      <select className="input" multiple style={{height:80}} onChange={e=>setCmdRoles([...e.target.selectedOptions].map(o=>+o.value))}>
        {roles.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select></div>}
    {cmdType==="zone"&&<div><label className="label">انتخاب منطقه:</label>
      <select className="input" multiple style={{height:80}} onChange={e=>setCmdZones([...e.target.selectedOptions].map(o=>+o.value))}>
        {zones.map(z=><option key={z.id} value={z.id}>{z.name}</option>)}</select></div>}
    <button className="btn p" style={{marginTop:10}} disabled={cmdBusy} onClick={sendCmd}>{cmdBusy?"در حال ارسال…":"ارسال درخواست نظارت فوری"}</button>
    {cmdResult&&<p style={{marginTop:8,fontSize:13,color:"var(--brand)"}}>{cmdResult}</p>}
  </div>);
}

function CovertGallery(){
  const [rows,setRows]=React.useState(null); const [view,setView]=React.useState(null);
  const [error,setError]=React.useState("");
  const [fName,setFName]=React.useState(""); const [fRole,setFRole]=React.useState(""); const [from,setFrom]=React.useState(""); const [to,setTo]=React.useState("");
  const reload=()=>{setError("");return GET("/admin/covert-selfies").then(setRows).catch(failure=>{setRows([]);setError(failure.message||"دریافت فهرست تصاویر ناموفق بود.");});};
  React.useEffect(()=>{reload();},[]);
  const del=async(id,e)=>{ e.stopPropagation(); if(!confirm("این سلفی حذف شود؟"))return;
    try{ await SEND("DELETE","/admin/covert-selfies/"+id,{}); setRows(r=>r.filter(x=>x.id!==id)); }catch(ex){ alert(ex.message||"خطا"); } };
  if(rows===null)return <div className="card">در حال بارگذاری…</div>;
  const roles=[...new Set(rows.map(r=>r.role_title).filter(Boolean))];
  const filtered=rows.filter(r=>{
    if(fName&&!((r.name||"").includes(fName)))return false;
    if(fRole&&r.role_title!==fRole)return false;
    return true;
  }).filter(r=>{
    if(!from&&!to)return true;
    const j=jFromIso(r.created_at); // به شمسی
    if(from&&j<from)return false; if(to&&j>to)return false; return true;
  });
  return(<div className="panel">
    <h3 style={{marginBottom:10}}>تصاویر دریافتی سامانه</h3>
    <p style={{color:"var(--muted)",fontSize:13,marginBottom:12}}>فقط تصاویر ثبت‌شده در سرور نمایش داده می‌شوند. سلفی‌های درخواست‌شده در نسخهٔ اصلاح‌شده پس از تأیید کاربر ارسال می‌شوند.</p>
    <button className="btn g" onClick={reload}>تازه‌سازی تصاویر</button>
    {error&&<p role="alert" style={{color:"var(--danger)"}}>{error}</p>}
    <div className="filters" style={{display:"flex",flexWrap:"wrap",gap:8,marginBottom:12,alignItems:"center"}}>
      <input className="input" style={{maxWidth:150,padding:"6px 10px"}} placeholder="نام شخص" value={fName} onChange={e=>setFName(e.target.value)}/>
      <select className="input" style={{maxWidth:150,padding:"6px 10px"}} value={fRole} onChange={e=>setFRole(e.target.value)}>
        <option value="">همهٔ سمت‌ها</option>{roles.map(r=><option key={r} value={r}>{r}</option>)}
      </select>
      <span className="label">از</span><JDate value={from} onChange={setFrom}/>
      <span className="label">تا</span><JDate value={to} onChange={setTo}/>
      {(fName||fRole||from||to)&&<button className="btn g" onClick={()=>{setFName("");setFRole("");setFrom("");setTo("");}}>پاک کردن</button>}
    </div>
    <p className="muted" style={{fontSize:12,marginBottom:10}}>{fa(filtered.length)} سلفی</p>
    {filtered.length===0?<div className="card">موردی یافت نشد.</div>:
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(150px,1fr))",gap:12}}>
      {filtered.map(r=><div key={r.id} className="card" style={{padding:8,cursor:"pointer",position:"relative"}} onClick={()=>setView(r)}>
        <CovertSelfieImg id={r.id}/>
        <div style={{fontSize:12,marginTop:6,fontWeight:700}}>{r.name||("کاربر "+r.user_id)}</div>
        {r.role_title&&<div style={{fontSize:11,color:"var(--muted)"}}>{r.role_title}</div>}
        <div style={{fontSize:11,color:"var(--muted)"}}>{fj(r.created_at)}</div>
        {r.reason&&<div style={{fontSize:11,color:"var(--muted)"}}>{r.reason.startsWith('sr:')||r.reason.startsWith('sc:')||r.reason==='server_command'?'درخواست مدیر':r.reason==='screenshot'?'تصویر صفحه':r.reason==='login'?'هنگام ورود':r.reason==='checkin'?'ثبت حضور':r.reason==='manual'?'دستی':'دوره‌ای'}</div>}
        <button onClick={(e)=>del(r.id,e)} style={{position:"absolute",top:4,left:4,background:"var(--danger)",color:"#fff",border:"none",borderRadius:6,padding:"2px 7px",fontSize:11,cursor:"pointer"}}>✕ حذف</button>
      </div>)}
    </div>}
    {view&&<div onClick={()=>setView(null)} style={{position:"fixed",inset:0,background:"rgba(0,0,0,.85)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:200,padding:20}}>
      <div style={{maxWidth:"92%",maxHeight:"88%"}}><CovertSelfieImg id={view.id}/></div>
    </div>}
  </div>);
}


function PlateTrainingPanel(){
  const [rows,setRows]=useState([]);
  const [st,setSt]=useState(null);
  const [status,setStatus]=useState('pending');
  const [q,setQ]=useState('');
  const [msg,setMsg]=useState('');
  const [busy,setBusy]=useState(false);
  const load=async()=>{ setBusy(true); setMsg(''); try{ const qs='?status='+encodeURIComponent(status||'')+'&q='+encodeURIComponent(q||'')+'&limit=500'; const d=await db.plateTrainingSamples(qs); setRows(d.items||[]); setSt(d.status||null); }catch(e){ setMsg(e.message||'خطا در دریافت نمونه‌ها'); } finally{ setBusy(false); } };
  useEffect(()=>{ load(); },[status]);
  const review=async(r,newStatus)=>{ const d2=prompt('دو رقم اول پلاک:', r.corrected_digits_2||'')||''; const d3=prompt('سه رقم آخر پلاک:', r.corrected_digits_3||'')||''; if((d2+d3).replace(/\D/g,'').length<5) return; const note=prompt('یادداشت بررسی:', r.review_note||'')||''; try{ await db.plateTrainingReview(r.id,{status:newStatus,corrected_digits_2:d2,corrected_digits_3:d3,review_note:note}); (setMsg('✓ نمونه ثبت شد'),window.KhatyarToast?.success('✓ نمونه ثبت شد')); if(status==='pending') setRows(xs=>xs.filter(x=>x.id!==r.id)); else load(); }catch(e){ setMsg(e.message||'خطا در ثبت بررسی'); } };
  const quick=async(r,newStatus)=>{ try{ const body={status:newStatus,review_note:r.review_note||''}; if(r.corrected_plate) body.corrected_plate=r.corrected_plate; await db.plateTrainingReview(r.id,body); setMsg('✓ وضعیت نمونه تغییر کرد'); if(status==='pending' && newStatus!=='pending') setRows(xs=>xs.filter(x=>x.id!==r.id)); else load(); }catch(e){ setMsg(e.message||'خطا در تغییر وضعیت'); } };
  const stat=st?.samples||{};
  return(<div className="panel admin-workspace-page">
    <h3>مدیریت نمونه‌های پلاک‌خوان</h3>
    <p className="muted" style={{fontSize:13,marginBottom:12}}>تشخیص پلاک به‌طور کامل روی گوشی (ML Kit) انجام می‌شود. این بخش صرفاً برای بازبینی و آرشیو نمونه‌های ثبت‌شده توسط کاربران است.</p>
    <div className="grid2" style={{marginTop:0}}>
      <div className="card-p"><h4>وضعیت دیتاست</h4><p>کل نمونه‌ها: <b>{fa(stat.total||0)}</b></p><p>تأییدشده: <b>{fa(stat.verified||0)}</b> · در انتظار: <b>{fa(stat.pending||0)}</b> · ردشده: <b>{fa(stat.rejected||0)}</b></p><p>دارای عکس برش‌خورده: <b>{fa(stat.with_crop||0)}</b></p></div>
    </div>
    <div className="row" style={{gap:8,flexWrap:'wrap',alignItems:'center',margin:'12px 0'}}>
      <select className="input" style={{maxWidth:170}} value={status} onChange={e=>setStatus(e.target.value)}><option value="">همه وضعیت‌ها</option><option value="verified">تأییدشده</option><option value="pending">در انتظار</option><option value="rejected">ردشده</option></select>
      <input className="input" placeholder="جستجوی پلاک/کاربر/متن OCR" value={q} onChange={e=>setQ(e.target.value)} style={{maxWidth:260}} onKeyDown={e=>{if(e.key==='Enter')load();}}/>
      <button className="btn p" onClick={load} disabled={busy}>{busy?'در حال دریافت':'نمایش'}</button>
    </div>
    {msg&&<p style={{fontWeight:700,color:msg.startsWith('✓')?'var(--ok)':'var(--danger)',marginBottom:8}}>{msg}</p>}
    <div style={{overflowX:'auto'}}><table style={{minWidth:1120,fontSize:12}}><thead><tr><th>#</th><th>تصویر</th><th>پلاک اصلاح‌شده</th><th>OCR</th><th>کاربر/خودرو</th><th>وضعیت</th><th>زمان</th><th>عملیات</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}>
      <td>{fa(r.id)}</td>
      <td>{r.crop_image?<img loading="lazy" decoding="async" src={r.crop_image} onClick={()=>openMediaUrl(r.crop_image)} style={{width:145,height:54,objectFit:'cover',borderRadius:8,border:'1px solid var(--line)',cursor:'pointer'}}/>:<span className="muted">بدون برش</span>}{r.original_image&&<div><button className="btn g" style={{fontSize:10,padding:'3px 7px',marginTop:4}} onClick={()=>openMediaUrl(r.original_image)}>تصویر اصلی</button></div>}</td>
      <td><b>{r.corrected_plate||'—'}</b><div className="muted" dir="ltr" style={{fontSize:10}}>{r.corrected_digits_2||'--'} + {r.corrected_digits_3||'---'} / ت / 12</div></td>
      <td>{r.detected_plate||'—'}<div className="muted" style={{fontSize:10}}>اطمینان: {r.confidence!=null?fa(Math.round(Number(r.confidence)*100))+'٪':'—'} · {r.ocr_source||'—'}</div>{r.raw_text&&<details><summary style={{cursor:'pointer',color:'var(--brand)'}}>متن خام</summary><pre style={{whiteSpace:'pre-wrap',maxWidth:260,direction:'ltr',textAlign:'left'}}>{r.raw_text}</pre></details>}</td>
      <td><b>{r.user_name||'—'}</b><div className="muted" style={{fontSize:10}}>{r.vehicle_plate||'—'} {r.line_code?(' / خط '+r.line_code):''}</div></td>
      <td><span className="badge">{{verified:'تأییدشده',pending:'در انتظار',rejected:'ردشده'}[r.status]||r.status}</span>{r.reviewer_name&&<div className="muted" style={{fontSize:10}}>بررسی: {r.reviewer_name}</div>}</td>
      <td>{fj(r.created_at)}{r.client_time&&<div className="muted" style={{fontSize:10}}>ثبت واقعی: {fj(r.client_time)}</div>}</td>
      <td><div className="row" style={{gap:4,flexWrap:'wrap'}}><button className="btn g" onClick={()=>review(r,'verified')}>اصلاح/تأیید</button><button className="btn g" onClick={()=>quick(r,'pending')}>در انتظار</button><button className="btn g" style={{color:'var(--danger)'}} onClick={()=>quick(r,'rejected')}>رد</button></div></td>
    </tr>)}</tbody></table>{!rows.length&&<p className="muted" style={{textAlign:'center',padding:18}}>نمونه‌ای برای نمایش وجود ندارد.</p>}</div>
  </div>);
}



function MessengerCenterPanel(){
  const platforms=[
    {id:'bale',title:'بله',icon:'🟢'},
    {id:'telegram',title:'تلگرام',icon:'🔵'},
    {id:'eitaa',title:'ایتا',icon:'🟠'}
  ];
  const [active,setActive]=useState('bale');
  const [subs,setSubs]=useState({bale:[],telegram:[],eitaa:[]});
  const [loading,setLoading]=useState(false);
  const [sending,setSending]=useState(false);
  const [msg,setMsg]=useState('');
  const [q,setQ]=useState('');
  const [target,setTarget]=useState('all_drivers');
  const [text,setText]=useState('');
  const [manual,setManual]=useState('');
  const [inviteMobiles,setInviteMobiles]=useState('');
  const [inviteText,setInviteText]=useState('');
  const normalizeList=(value)=>String(value||'').split(/[،,;\n\r]+/).map(x=>x.trim()).filter(Boolean);
  const loadPlatform=async(platform)=>{
    setLoading(true); setMsg('');
    try{
      const rows=await db.messengerSubscribers(platform);
      setSubs(prev=>({...prev,[platform]:Array.isArray(rows)?rows:[]}));
    }catch(e){setMsg(e.message||'خطا در دریافت مشترکین');}
    finally{setLoading(false);}
  };
  const loadAll=async()=>{
    setLoading(true); setMsg('');
    try{
      const out=await Promise.all(platforms.map(p=>db.messengerSubscribers(p.id)));
      setSubs({bale:out[0]||[],telegram:out[1]||[],eitaa:out[2]||[]});
    }catch(e){setMsg(e.message||'خطا در دریافت مشترکین');}
    finally{setLoading(false);}
  };
  useEffect(()=>{loadAll();},[]);
  const send=async()=>{
    if(!text.trim())return setMsg('متن پیام را وارد کنید.');
    setSending(true); setMsg('');
    try{
      const selected=platforms.map(p=>p.id);
      const results=[];
      for(const platform of selected){
        const r=await db.messengerSendBulk(platform,target,text.trim());
        results.push({platform,...r});
      }
      const mobiles=normalizeList(manual);
      let manualResult=null;
      if(mobiles.length)manualResult=await db.messengerSendManual(mobiles,text.trim());
      const summary=results.map(r=>`${platforms.find(p=>p.id===r.platform)?.title||r.platform}: ${fa(r.sent||0)} موفق، ${fa(r.not_connected||0)} عضو نشده، ${fa(r.failed||0)} ناموفق`).join(' | ');
      setMsg('✓ '+summary+(manualResult?` | شماره‌های دستی: ${fa(manualResult.sent||0)} موفق` : ''));
    }catch(e){setMsg(e.message||'ارسال پیام ناموفق بود');}
    finally{setSending(false);}
  };
  const invite=async()=>{
    const mobiles=normalizeList(inviteMobiles);
    if(!mobiles.length)return setMsg('حداقل یک شماره برای دعوت وارد کنید.');
    setSending(true); setMsg('');
    try{const r=await db.messengerInvite(mobiles,inviteText.trim());setMsg(`✓ دعوت برای ${fa(r.sent||r.count||mobiles.length)} شماره ارسال شد.`);}
    catch(e){setMsg(e.message||'ارسال دعوت ناموفق بود');}
    finally{setSending(false);}
  };
  const rows=(subs[active]||[]).filter(r=>{
    const z=(String(r.mobile||'')+' '+String(r.display_name||'')+' '+String(r.user_name||'')+' '+String(r.driver_name||'')+' '+String(r.chat_id||'')).toLowerCase();
    return !q.trim()||z.includes(q.trim().toLowerCase());
  });
  const counts={}; platforms.forEach(p=>{const a=subs[p.id]||[];counts[p.id]={all:a.length,active:a.filter(x=>Number(x.is_active??(x.status==='active'?1:0))===1).length};});
  return <div className="panel messenger-center-native admin-workspace-page">
    <div className="row" style={{justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap'}}>
      <div><h3>مرکز ارسال ربات‌ها</h3><p className="muted" style={{marginTop:5}}>ارسال گروهی، دعوت مشترکین و مدیریت اتصال کاربران به ربات‌های رسمی سامانه</p></div>
      <button className="btn g" onClick={loadAll} disabled={loading}>{loading?'در حال بروزرسانی':'بروزرسانی همه'}</button>
    </div>
    {msg&&<div style={{marginTop:12,padding:'11px 13px',borderRadius:12,background:msg.startsWith('✓')?'#eaf8f1':'#fff1f2',color:msg.startsWith('✓')?'var(--ok)':'var(--danger)',fontWeight:700,lineHeight:1.9}}>{msg}</div>}
    <div className="grid2" style={{marginTop:16,alignItems:'start'}}>
      <div className="card-p">
        <h4>ارسال گروهی در همه ربات‌ها</h4>
        <label className="muted">گروه گیرندگان</label>
        <select className="input" value={target} onChange={e=>setTarget(e.target.value)} style={{width:'100%',marginTop:5}}><option value="all_drivers">همه رانندگان دارای شماره</option><option value="all_users">همه کاربران فعال</option></select>
        <label className="muted" style={{display:'block',marginTop:12}}>متن پیام</label>
        <textarea className="input" value={text} onChange={e=>setText(e.target.value)} placeholder="متن پیام گروهی…" style={{width:'100%',minHeight:130,marginTop:5}}/>
        <label className="muted" style={{display:'block',marginTop:12}}>شماره‌های دستی اختیاری</label>
        <textarea className="input" value={manual} onChange={e=>setManual(e.target.value)} placeholder="شماره‌ها را با ویرگول یا خط جدید جدا کنید" style={{width:'100%',minHeight:78,marginTop:5}}/>
        <button className="btn p" onClick={send} disabled={sending} style={{width:'100%',marginTop:12}}>{sending?'در حال ارسال':'ارسال در بله، تلگرام و ایتا'}</button>
      </div>
      <div className="card-p">
        <h4>دعوت به ربات‌ها</h4>
        <p className="muted" style={{lineHeight:1.9}}>کاربرانی که هنوز ربات را فعال نکرده‌اند از طریق پیامک، لینک ورود به ربات‌های رسمی را دریافت می‌کنند.</p>
        <textarea className="input" value={inviteMobiles} onChange={e=>setInviteMobiles(e.target.value)} placeholder="شماره‌ها را با ویرگول یا خط جدید جدا کنید" style={{width:'100%',minHeight:110,marginTop:8}}/>
        <textarea className="input" value={inviteText} onChange={e=>setInviteText(e.target.value)} placeholder="متن دعوت اختیاری" style={{width:'100%',minHeight:90,marginTop:8}}/>
        <button className="btn p" onClick={invite} disabled={sending} style={{width:'100%',marginTop:12}}>ارسال دعوت پیامکی</button>
      </div>
    </div>
    <div className="card-p" style={{marginTop:16}}>
      <div className="row" style={{justifyContent:'space-between',alignItems:'center',gap:10,flexWrap:'wrap'}}><div><h4 style={{marginBottom:4}}>مشترکین ربات‌ها</h4><span className="muted">هر پیام‌رسان فهرست مستقل خود را دارد.</span></div><input className="input" value={q} onChange={e=>setQ(e.target.value)} placeholder="جستجو در مشترکین" style={{maxWidth:280}}/></div>
      <div className="row" style={{gap:8,marginTop:14,flexWrap:'wrap'}}>{platforms.map(p=><button key={p.id} className={active===p.id?'btn p':'btn g'} onClick={()=>{setActive(p.id);if(!(subs[p.id]||[]).length)loadPlatform(p.id);}}>{p.icon} {p.title} · {fa(counts[p.id].active)} فعال از {fa(counts[p.id].all)}</button>)}</div>
      <div style={{overflowX:'auto',marginTop:14}}><table style={{minWidth:900}}><thead><tr><th>#</th><th>نام مشترک</th><th>شماره همراه</th><th>ارتباط با سامانه</th><th>شناسه گفتگو</th><th>وضعیت</th><th>آخرین مشاهده</th><th>تاریخ اتصال</th></tr></thead><tbody>{rows.map((r,i)=><tr key={r.id||i}><td>{fa(i+1)}</td><td><b>{r.display_name||r.user_name||r.driver_name||'—'}</b></td><td dir="ltr">{r.mobile||'—'}</td><td>{r.driver_name?`راننده: ${r.driver_name}`:(r.user_name?`کاربر: ${r.user_name}`:'—')}</td><td dir="ltr">{r.chat_id||'—'}</td><td><span className="badge" style={{color:Number(r.is_active??(r.status==='active'?1:0))===1?'var(--ok)':'var(--danger)'}}>{Number(r.is_active??(r.status==='active'?1:0))===1?'فعال':'غیرفعال'}</span></td><td>{fj(r.last_seen_at)||'—'}</td><td>{fj(r.created_at)||'—'}</td></tr>)}</tbody></table>{!rows.length&&<p className="muted" style={{padding:24,textAlign:'center'}}>برای ربات {platforms.find(p=>p.id===active)?.title} مشترکی ثبت نشده است.</p>}</div>
    </div>
  </div>;
}

function payrollEscape(value){return String(value??'').replace(/[&<>"']/g,character=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));}
function payrollNumber(value,decimals=0){return value===null || value===undefined || value===''?'—':Number(value).toLocaleString('fa-IR',{maximumFractionDigits:decimals});}
function payrollSlipHtml(row,layout){
  const months=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
  const bindings={'نام':'first_name','نام خانوادگی':'last_name','کد ملی':'national_code','سمت':'role','صفر مجرد - یک متاهل':'married','تعداد فرزند':'children','روز کارکرد کل':'days','مرخصی':'leave_days','غیبت':'absence_days','استعلاجی':'sick_days','روز کارکرد موثر':'effective_days','دستمزد  روزانه':'daily_wage','مزد سنوات':'seniority_wage','مزد شغل':'job_wage','حقوق ماهیانه':'monthly_wage','حق تاهل':'marriage','حق اولاد':'child_allowance','ساعت جمعه کاری':'friday_hours','جمعه کاری':'friday_amount','ساعت تعطیل کاری':'holiday_hours','تعطیل کاری':'holiday_amount','ساعت شب کاری':'night_hours','شب کاری':'night_amount','درصد نوبت کاری':'shift_percent','مبلغ نوبت کاری':'shift_amount','ساعت اضافه کار':'overtime_hours','اضافه کار':'overtime_amount','حق مسکن':'housing','حق بن':'food','متفرقه':'other','جمع حقوق و مزایا':'gross','مساعده/سایر کسورات':'advance','بیمه تامین اجتماعی':'insurance','مالیات':'tax','خالص پرداختی':'net'};
  const cells=layout.controls.map(control=>{
    const position=`left:${Number(control.Left||0)/layout.width*100}%;top:${Number(control.Top||0)/layout.height*100}%;width:${Number(control.Width||0)/layout.width*100}%;height:${Number(control.Height||0)/layout.height*100}%;`;
    if(control.kind==='Rectangle' || control.kind==='Line')return `<div class="${control.kind==='Line'?'divider':'frame'}" style="${position}"></div>`;
    if(control.kind==='Image')return `<img alt="نشان شرکت" src="${payrollEscape(layout.logo)}" style="${position}object-fit:contain">`;
    const field=bindings[control.ControlSource];
    const value=control.kind==='TextBox'?(field?row.data[field]:null):(control.Name==='Label86'?`${months[Number(row.period_jm)-1]}ماه ${Number(row.period_jy).toLocaleString('fa-IR',{useGrouping:false})}`:control.Caption);
    const text=control.kind==='TextBox' && !['first_name','last_name','national_code','role'].includes(field)?(value===null||value===undefined?'':payrollNumber(value,control.Format==='General Number'?6:0)):value;
    const boxed=control.kind==='TextBox'||['Label87','Label88','Label89'].includes(control.Name);
    return `<div class="cell ${boxed?'boxed':''}" style="${position}font-size:${Number(control.FontSize||10)}pt;font-weight:${Number(control.FontWeight||400)}">${payrollEscape(text)}</div>`;
  }).join('');
  return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>فیش حقوقی ${payrollEscape(row.period_jy+'/'+row.period_jm)}</title><link rel="stylesheet" href="/vendor/vazirmatn/Vazirmatn-font-face.css"><style>@page{size:A5 landscape;margin:5mm}*{box-sizing:border-box}body{margin:0;background:white;color:black;font-family:'B Homa',Vazirmatn,Tahoma,sans-serif}.slip{position:relative;direction:ltr;width:200mm;height:${200*layout.height/layout.width}mm}.slip>*{position:absolute}.cell{direction:rtl;display:flex;align-items:center;justify-content:center;white-space:nowrap;line-height:1.1}.boxed{border:.2mm solid black;background:white}.frame{border:.2mm solid #999;pointer-events:none}.divider{border-left:.2mm solid #aaa;pointer-events:none}.actions{padding:12px;text-align:center}@media print{.actions{display:none}body{width:200mm}}</style></head><body><div class="actions"><button onclick="window.print()">چاپ فیش A5</button> — مقیاس ۱۰۰٪، بدون سربرگ مرورگر</div><main class="slip">${cells}</main></body></html>`;
}
async function payrollPrint(id){
  const popup=window.open('','_blank');
  if(!popup){alert('برای چاپ، اجازهٔ باز شدن پنجره را بدهید.');return;}
  popup.document.write('<p dir="rtl">در حال آماده‌سازی فیش…</p>');
  try{
    const [detail,response]=await Promise.all([GET('/admin/payroll/'+id),fetch('/assets/payroll-access-layout.json')]);
    if(!response.ok)throw new Error('قالب چاپ بارگذاری نشد');
    const layout=await response.json();popup.document.open();popup.document.write(payrollSlipHtml(detail.row,layout));popup.document.close();
    await popup.document.fonts.ready;
    popup.document.querySelectorAll('.cell').forEach(cell=>{if(cell.scrollWidth>cell.clientWidth){const size=parseFloat(popup.getComputedStyle(cell).fontSize);cell.style.fontSize=Math.max(8,size*cell.clientWidth/cell.scrollWidth)+'px';}});
    await Promise.all(Array.from(popup.document.images).map(image=>image.complete?Promise.resolve():new Promise(resolve=>{image.onload=resolve;image.onerror=resolve;})));
    if(!popup.closed){popup.focus();popup.print();}
  }catch(error){if(!popup.closed)popup.close();alert(error.message||'آماده‌سازی چاپ ناموفق بود');}
}
function CompanyPayrollUpload(){
  const [jy,jm]=todayJ();const [form,setForm]=useState({period_jy:jy,period_jm:jm});const [file,setFile]=useState(null);const [preview,setPreview]=useState(null);const [replace,setReplace]=useState(false);const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');const lock=useRef(false);
  const reset=()=>{setPreview(null);setReplace(false);setMessage('');};
  const submit=async(commit)=>{
    if(lock.current)return;if(!file){setMessage('فایل XLSX شرکت را انتخاب کنید.');return;}
    if(commit && (!preview || (preview.revision && !replace))){setMessage('پیش‌نمایش و تأیید جایگزینی لازم است.');return;}
    lock.current=true;setBusy(true);setMessage('');
    try{const body=new FormData();body.append('file',file);Object.entries(form).forEach(([key,value])=>body.append(key,String(value)));body.append('mode',commit?'commit':'preview');if(commit){body.append('token',preview.token);body.append('replace',replace?'1':'0');}
      const response=await _fetchWithAuth(API_BASE+'/admin/payroll/import',{method:'POST',body});const result=await _readJsonResponse(response);if(!response.ok)throw new Error(result.error||'بارگذاری ناموفق بود');
      if(commit){_invalidateCache();setPreview(null);setReplace(false);setMessage('✓ '+result.count+' ردیف ثبت شد؛ فیش‌های تطبیق‌یافته در اندروید قابل مشاهده‌اند.');}else setPreview(result);
    }catch(error){setMessage(error.message);if(commit){setPreview(null);setReplace(false);}}finally{lock.current=false;setBusy(false);}
  };
  return <div className="card-p"><h3>بارگذاری فایل حقوق شرکت</h3><p className="muted">فقط XLSX مطابق نمونهٔ شرکت؛ واحد مبالغ ریال است. ابتدا پیش‌نمایش را بررسی و سپس ثبت نهایی کنید. اطلاعات این فایل، تأیید بانکی واریز نیست.</p><div className="row" style={{gap:10,flexWrap:'wrap',marginTop:14}}><label>سال <input aria-label="سال حقوق" className="input" type="number" min="1300" max="1500" disabled={busy} value={form.period_jy} onChange={event=>{reset();setForm({...form,period_jy:event.target.value});}}/></label><label>ماه <select aria-label="ماه حقوق" className="input" disabled={busy} value={form.period_jm} onChange={event=>{reset();setForm({...form,period_jm:event.target.value});}}>{Array.from({length:12},(_,index)=><option key={index+1} value={index+1}>{index+1}</option>)}</select></label><input aria-label="فایل حقوق شرکت" type="file" accept=".xlsx" disabled={busy} onChange={event=>{reset();setFile(event.target.files?.[0]||null);}}/><button className="btn p" disabled={busy||!file} onClick={()=>submit(false)}>{busy?'در حال پردازش…':'بررسی و پیش‌نمایش'}</button></div>{message&&<p role="status">{message}</p>}{preview&&<div style={{marginTop:16}}><p><b>{preview.count} ردیف؛ {preview.matched} تطبیق یکتا؛ {preview.count-preview.matched} نیازمند تطبیق دستی</b></p><p className="muted">ردیف‌های نامنطبق برای مدیر حفظ می‌شوند و به هیچ کاربری نمایش داده نمی‌شوند. نام و نام خانوادگی برای تطبیق خودکار استفاده نمی‌شود.</p>{preview.revision>0&&<label><input type="checkbox" checked={replace} onChange={event=>setReplace(event.target.checked)} disabled={busy}/> تأیید جایگزینی نسخهٔ فعال این ماه؛ نسخهٔ قبلی در سابقهٔ سرور حفظ می‌شود.</label>}<div style={{overflow:'auto',maxHeight:420}}><table className="tbl"><thead><tr><th>ردیف اکسل</th><th>پرسنل</th><th>کد ملی</th><th>خالص پرداختی (ریال)</th><th>تطبیق</th><th>هشدار</th></tr></thead><tbody>{preview.rows.map(row=><tr key={row.source_row}><td>{row.source_row}</td><td>{row.data.first_name} {row.data.last_name}</td><td>{row.data.national_code}</td><td>{payrollNumber(row.data.net)}</td><td>{row.user_id?'کاربر #'+row.user_id:row.match_status==='conflict'?'تعارض شناسه':'نیازمند تطبیق'}</td><td>{row.warnings.join(' ')}</td></tr>)}</tbody></table></div><button className="btn p" style={{marginTop:14}} disabled={busy||(preview.revision>0&&!replace)} onClick={()=>submit(true)}>ثبت نهایی اطلاعات حقوق</button></div>}</div>;
}
function CompanyPayrollList(){
  const [filters,setFilters]=useState({year:'',month:'',q:'',status:'',page:1});const [result,setResult]=useState(null);const [error,setError]=useState('');const [busy,setBusy]=useState(false);const [refresh,setRefresh]=useState(0);const [detail,setDetail]=useState(null);const [mapping,setMapping]=useState(null);const [query,setQuery]=useState('');const [users,setUsers]=useState([]);const [userId,setUserId]=useState('');const generation=useRef(0);const action=useRef(false);
  useEffect(()=>{const version=++generation.current;setBusy(true);setError('');const timer=setTimeout(()=>{GET('/admin/payroll?'+new URLSearchParams(filters)).then(value=>{if(version===generation.current)setResult(value);}).catch(failure=>{if(version===generation.current){setResult(null);setError(failure.message);}}).finally(()=>{if(version===generation.current)setBusy(false);});},250);return()=>{clearTimeout(timer);generation.current++;};},[filters,refresh]);
  const filter=(key,value)=>setFilters(previous=>({...previous,[key]:value,page:1}));
  const showDetail=async(id)=>{if(action.current)return;action.current=true;try{setDetail(await GET('/admin/payroll/'+id));}catch(failure){setError(failure.message);}finally{action.current=false;}};
  const searchUsers=async()=>{if(action.current)return;action.current=true;try{const value=await db.salarySlipUsers(query);setUsers(value.rows||[]);}catch(failure){setError(failure.message);}finally{action.current=false;}};
  const match=async()=>{const selected=users.find(user=>String(user.id)===String(userId));if(!selected||!mapping||action.current)return;if(!confirm(`تطبیق دستی «${mapping.employee_name}» با «${selected.name||selected.username}»؟ این فیش به این حساب نمایش داده خواهد شد.`))return;action.current=true;try{await SEND('PUT','/admin/payroll/'+mapping.id+'/match',{user_id:Number(userId)});setMapping(null);setRefresh(value=>value+1);}catch(failure){setError(failure.message);}finally{action.current=false;}};
  return <div className="card-p"><h3>فیش‌های حقوقی پرسنل</h3><p className="muted">مبالغ طبق فایل شرکت (ریال)؛ این اطلاعات به‌تنهایی رسید بانکی واریز محسوب نمی‌شود.</p><div className="card-p" style={{background:"var(--surface,#f8fafc)",borderRadius:14,padding:14,marginBottom:14}}><h4 style={{margin:"0 0 12px"}}>جستجو و فیلتر فیش‌های پرسنل</h4><div className="row" style={{gap:8,flexWrap:'wrap',alignItems:"end"}}><input className="input" aria-label="فیلتر سال" type="number" placeholder="همهٔ سال‌ها" value={filters.year} onChange={event=>filter('year',event.target.value)}/><select className="input" aria-label="فیلتر ماه" value={filters.month} onChange={event=>filter('month',event.target.value)}><option value="">همهٔ ماه‌ها</option>{Array.from({length:12},(_,index)=><option key={index} value={index+1}>{index+1}</option>)}</select><input className="input" placeholder="نام، کد ملی، شماره پرسنلی یا سمت" value={filters.q} onChange={event=>filter('q',event.target.value)}/><select className="input" aria-label="وضعیت تطبیق" value={filters.status} onChange={event=>filter('status',event.target.value)}><option value="">همهٔ ردیف‌ها</option><option value="pending">نیازمند تطبیق دستی</option></select><button className="btn" onClick={()=>setRefresh(value=>value+1)}>تازه‌سازی</button><button className="btn" onClick={()=>setFilters({year:"",month:"",q:"",status:"",page:1})}>پاک‌کردن فیلترها</button></div></div>{error&&<p role="alert">{error}</p>}{busy?<p role="status">در حال دریافت…</p>:result&&<><p>{result.summary.count} فیش · جمع خالص: {payrollNumber(result.summary.total_net)} ریال · نامنطبق: {result.summary.pending||0}</p><div style={{overflow:'auto'}}><table className="tbl"><thead><tr><th>ماه</th><th>پرسنل</th><th>شماره پرسنلی</th><th>سمت</th><th>خالص (ریال)</th><th>عملیات</th></tr></thead><tbody>{result.rows.map(row=><tr key={row.id}><td>{row.period_jy}/{String(row.period_jm).padStart(2,'0')}</td><td>{row.employee_name}</td><td>{row.personnel_code||'—'}</td><td>{row.role_title}</td><td>{payrollNumber(row.net)}</td><td><button className="btn" onClick={()=>showDetail(row.id)}>جزئیات</button> <button className="btn" onClick={()=>payrollPrint(row.id)}>چاپ فیش حقوق</button>{!row.user_id&&<button className="btn" onClick={()=>{setMapping(row);setUsers([]);setQuery('');setUserId('');}}>تطبیق دستی</button>}</td></tr>)}</tbody></table>{!result.rows.length&&<p>فیشی برای این فیلتر یافت نشد.</p>}</div><div className="row" style={{gap:12,marginTop:12}}><button className="btn" disabled={filters.page<=1} onClick={()=>setFilters(previous=>({...previous,page:previous.page-1}))}>قبلی</button><span>صفحهٔ {filters.page}</span><button className="btn" disabled={filters.page*result.page_size>=Number(result.summary.count)} onClick={()=>setFilters(previous=>({...previous,page:previous.page+1}))}>بعدی</button></div></>}{detail&&<Modal title="جزئیات حقوق اعلامی شرکت — ریال" onClose={()=>setDetail(null)}><p>{detail.row.employee_name} — {detail.row.period_jy}/{detail.row.period_jm}</p><p className="muted">نسخهٔ {detail.row.revision} · بارگذاری: {detail.row.created_at}</p>{detail.row.warnings.map((warning,index)=><p key={index}>{warning}</p>)}<div style={{maxHeight:'60vh',overflow:'auto'}}>{detail.fields.map((field,index)=><div className="row" key={field} style={{justifyContent:'space-between',borderBottom:'1px solid #eee',padding:8}}><b>{detail.labels[index]}</b><span>{index<7?detail.row.data[field]||'—':detail.row.data[field]===null?'—':payrollNumber(detail.row.data[field],6)}</span></div>)}</div><button className="btn p" onClick={()=>payrollPrint(detail.row.id)}>چاپ فیش حقوق A5</button></Modal>}{mapping&&<Modal title={'تطبیق دستی '+mapping.employee_name} onClose={()=>setMapping(null)}><p>کد ملی فایل: {mapping.national_code} · شماره پرسنلی: {mapping.personnel_code}</p><input className="input" value={query} onChange={event=>setQuery(event.target.value)} placeholder="جستجوی نام یا کد ملی کاربر"/><button className="btn" onClick={searchUsers}>جستجوی کاربر</button><select className="input" value={userId} onChange={event=>setUserId(event.target.value)}><option value="">انتخاب کاربر</option>{users.map(user=><option key={user.id} value={user.id}>{user.name||user.username} — {user.national_code} — #{user.id}</option>)}</select><button className="btn p" disabled={!userId} onClick={match}>تأیید تطبیق دستی</button></Modal>}</div>;
}
function SalarySlipsAdmin(){
  const [tab,setTab]=useState('attachments');
  return <div className="panel admin-workspace-page payroll-admin"><div role="tablist" aria-label="مدیریت فیش حقوقی" className="row" style={{gap:8,flexWrap:'wrap',marginBottom:16}}>{[['attachments','فیش‌های پیوستی'],['upload','بارگذاری فایل حقوق شرکت'],['payroll','فیش‌های حقوقی پرسنل']].map(([key,title])=><button role="tab" aria-selected={tab===key} className={'btn '+(tab===key?'p':'')} key={key} onClick={()=>setTab(key)}>{title}</button>)}</div><div role="tabpanel" key={tab}>{tab==='upload'?<CompanyPayrollUpload/>:tab==='payroll'?<CompanyPayrollList/>:<SalarySlipAttachmentsAdmin/>}</div></div>;
}
function SalarySlipAttachmentsAdmin(){
  const months=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
  const [q,setQ]=useState(''); const [users,setUsers]=useState([]); const [selected,setSelected]=useState(null);
  const [rows,setRows]=useState([]); const [busy,setBusy]=useState(false); const [loading,setLoading]=useState(false);
  const [msg,setMsg]=useState(''); const [file,setFile]=useState(null); const [drag,setDrag]=useState(false);
  const [nowJy,nowJm]=todayJ();
  const [form,setForm]=useState({period_jy:nowJy,period_jm:nowJm,title:''});
  const search=async()=>{setLoading(true);setMsg('');try{const r=await db.salarySlipUsers(q.trim());setUsers(r.rows||[]);}catch(e){setMsg(e.message||'خطا در جستجو');}finally{setLoading(false);}};
  const selectUser=async(u)=>{setSelected(u);setRows([]);setMsg('');try{const r=await db.salarySlipsForUser(u.id);setRows(r.rows||[]);}catch(e){setMsg(e.message||'خطا در دریافت فیش‌ها');}};
  useEffect(()=>{search();},[]);
  const chooseFile=(f)=>{if(!f)return;const n=String(f.name||'').toLowerCase();const ok=['application/pdf','image/jpeg','image/png'].includes(f.type)||/\.(pdf|jpe?g|png)$/.test(n);if(!ok){setMsg('فقط فایل PDF یا تصویر JPG، JPEG و PNG قابل انتخاب است.');return;}if(f.size>10*1024*1024){setMsg('حجم فایل نباید بیشتر از ۱۰ مگابایت باشد.');return;}setFile(f);setMsg('');};
  const upload=async()=>{if(!selected)return setMsg('ابتدا یک کاربر را انتخاب کنید.');if(!file)return setMsg('فایل PDF یا تصویر فیش را انتخاب کنید.');setBusy(true);setMsg('');try{await db.salarySlipUpload(selected.id,form,file);setMsg('✓ فیش حقوقی با موفقیت بارگذاری و برای کاربر قابل دریافت شد.');setFile(null);setForm(x=>({...x,title:''}));const r=await db.salarySlipsForUser(selected.id);setRows(r.rows||[]);}catch(e){setMsg(e.message||'بارگذاری ناموفق بود');}finally{setBusy(false);}};
  const del=async(id)=>{if(!confirm('این فیش حقوقی حذف شود؟'))return;try{await db.salarySlipDelete(id);setRows(x=>x.filter(r=>r.id!==id));setMsg('✓ فیش حذف شد.');}catch(e){setMsg(e.message||'حذف ناموفق بود');}};
  return <div className="panel salary-admin admin-workspace-page admin-form-page">
    <div className="row page-toolbar" style={{justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap'}}>
      <div><h3>مدیریت و بارگذاری فیش حقوقی</h3><p className="muted" style={{fontSize:13,marginTop:5}}>فیش حقوقی را به‌صورت PDF یا تصویر JPG/PNG برای هر کاربر، بر اساس سال و ماه شمسی ثبت و سوابق قبلی را مدیریت کنید.</p></div>
      <span className="badge" style={{color:'var(--brand)',borderColor:'var(--brand)'}}>PDF / JPG / PNG · حداکثر ۱۰ مگابایت</span>
    </div>
    {msg&&<div style={{marginTop:12,padding:'10px 12px',borderRadius:10,background:msg.startsWith('✓')?'#eaf8f1':'#fff1f2',color:msg.startsWith('✓')?'var(--ok)':'var(--danger)',fontWeight:700}}>{msg}</div>}
    <div className="grid2" style={{marginTop:16,alignItems:'start'}}>
      <div className="card-p">
        <h4>۱. انتخاب کاربر</h4>
        <div className="row" style={{gap:8}}><input className="input" value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>e.key==='Enter'&&search()} placeholder="نام، نام کاربری، موبایل یا کد ملی"/><button className="btn p" onClick={search} disabled={loading}>{loading?'در حال جستجو':'جستجو'}</button></div>
        <div style={{marginTop:10,maxHeight:430,overflow:'auto'}}>{users.length?users.map(u=><button key={u.id} type="button" onClick={()=>selectUser(u)} style={{width:'100%',textAlign:'right',display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,padding:12,marginBottom:7,borderRadius:12,border:selected?.id===u.id?'2px solid var(--brand)':'1px solid var(--line)',background:selected?.id===u.id?'#edf8f4':'#fff',cursor:'pointer',fontFamily:'inherit'}}><span><b>{u.name||u.username||'بدون نام'}</b><small className="muted" style={{display:'block',marginTop:3}}>{u.username||''} {u.mobile?' · '+u.mobile:''} {u.national_code?' · '+u.national_code:''}</small></span><span style={{color:'var(--brand)',fontWeight:800}}>انتخاب</span></button>):<p className="muted" style={{padding:18,textAlign:'center'}}>کاربری یافت نشد.</p>}</div>
      </div>
      <div>
        <div className="card-p">
          <h4>۲. مشخصات و فایل فیش</h4>
          {!selected?<p className="muted" style={{padding:22,textAlign:'center'}}>برای شروع، یک کاربر را از ستون مقابل انتخاب کنید.</p>:<>
            <div style={{padding:11,borderRadius:12,background:'#f6f9fc',marginBottom:12}}><b>{selected.name||selected.username}</b><div className="muted" style={{fontSize:12,marginTop:3}}>{selected.mobile||'بدون شماره'} · {selected.national_code||'بدون کد ملی'}</div></div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:10}}>
              <label><span className="label">سال شمسی</span><input className="input" style={{width:'100%'}} type="number" min="1300" max="1500" value={form.period_jy} onChange={e=>setForm({...form,period_jy:e.target.value})}/></label>
              <label><span className="label">ماه</span><select className="input" style={{width:'100%'}} value={form.period_jm} onChange={e=>setForm({...form,period_jm:e.target.value})}>{months.map((m,i)=><option key={m} value={i+1}>{m}</option>)}</select></label>
            </div>
            <label style={{display:'block',marginBottom:10}}><span className="label">عنوان فیش</span><input className="input" style={{width:'100%'}} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder={'فیش حقوقی '+months[(+form.period_jm||1)-1]+' '+form.period_jy}/></label>
            <div onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);chooseFile(e.dataTransfer.files?.[0])}} style={{border:'2px dashed '+(drag?'var(--brand)':'var(--line)'),borderRadius:16,padding:22,textAlign:'center',background:drag?'#edf8f4':'#fafbfd',marginTop:10}}>
              <div style={{fontSize:34}}>📄</div><b>{file?file.name:'فایل PDF را اینجا رها کنید'}</b><div className="muted" style={{fontSize:12,margin:'5px 0 10px'}}>{file?fa(Math.ceil(file.size/1024))+' کیلوبایت':'یا از دکمه زیر انتخاب کنید'}</div>
              <label className="btn g" style={{display:'inline-block',cursor:'pointer'}}>انتخاب فایل<input type="file" accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png" style={{display:'none'}} onChange={e=>chooseFile(e.target.files?.[0])}/></label>
            </div>
            <button className="btn p" style={{width:'100%',marginTop:12,padding:13}} onClick={upload} disabled={busy}>{busy?'در حال بارگذاری...':'بارگذاری و ثبت فیش حقوقی'}</button>
          </>}
        </div>
        {selected&&<div className="card-p" style={{marginTop:14}}><h4>فیش‌های ثبت‌شده</h4>{rows.length?rows.map(r=><div key={r.id} className="row" style={{justifyContent:'space-between',padding:'11px 0',borderBottom:'1px solid var(--line)'}}><span><b>{r.title||'فیش حقوقی'}</b><small className="muted" style={{display:'block'}}>{r.period_label} · {(r.mime_type||'').startsWith('image/')?'تصویر فیش':'PDF'} · {r.file_name||'salary-slip'} · {fj(r.created_at)}</small></span><button className="btn d" onClick={()=>del(r.id)}>حذف</button></div>):<p className="muted" style={{padding:16,textAlign:'center'}}>برای این کاربر فیشی ثبت نشده است.</p>}</div>}
      </div>
    </div>
  </div>;
}

function SystemHealthDashboard(){
  const [d,setD]=useState(null); const [busy,setBusy]=useState(false); const [msg,setMsg]=useState(''); const [auto,setAuto]=useState(false);
  const [devices,setDevices]=useState([]); const [deviceStats,setDeviceStats]=useState({}); const [dq,setDq]=useState('');
  const [componentStatus,setComponentStatus]=useState('all'); const [deviceError,setDeviceError]=useState(''); const [devicesLoading,setDevicesLoading]=useState(false);
  const busyRef=useRef(false); const deviceRequestRef=useRef(0);
  const loadDevices=async(q=dq)=>{const request=++deviceRequestRef.current;setDevicesLoading(true);setDeviceError('');try{const x=await db.deviceHealth(q);if(request===deviceRequestRef.current){setDevices(x.items||[]);setDeviceStats(x.stats||{});}}catch(e){if(request===deviceRequestRef.current)setDeviceError(e.message||'دریافت وضعیت دستگاه‌ها ناموفق بود');}finally{if(request===deviceRequestRef.current)setDevicesLoading(false);} };
  const load=async(run)=>{if(busyRef.current)return;busyRef.current=true;setBusy(true);setMsg('');try{const r=run?await db.systemHealthRunChecks():await db.systemHealthDashboard();setD(r);await loadDevices();if(run)(setMsg('✓ چک سلامت اجرا و ثبت شد'),window.KhatyarToast?.success('✓ چک سلامت اجرا و ثبت شد'));}catch(e){setMsg(e.message||'خطا در دریافت سلامت سامانه');}finally{busyRef.current=false;setBusy(false);} };
  useEffect(()=>{ load(false); },[]);
  useEffect(()=>{ if(!auto)return; return startVisiblePolling(()=>load(false),30000); },[auto]);
  const badge=(st)=>{ const c=st==='ok'?'var(--ok)':(st==='warning'?'#d18b00':'var(--danger)'); const t=st==='ok'?'سالم':(st==='warning'?'هشدار':'خطا'); return <span className="badge" style={{color:c,borderColor:c}}>{t}</span>; };
  const meta=(v)=>{ try{return JSON.stringify(v||{},null,2);}catch(e){return '';} };
  const statCards=d?[['وضعیت کلی',d.status==='ok'?'سالم':(d.status==='warning'?'هشدار':'خطا')],['نسخه سایت',d.site_version],['نسخه اپ',d.app_version],['کاربران فعال',d.stats?.users_active],['رانندگان',d.stats?.drivers_total],['خطوط',d.stats?.lines_total],['جلسات باز',d.stats?.open_staff_sessions],['خطای اپ ۲۴ساعت',d.stats?.mobile_errors_24h],['رد حضور ۲۴ساعت',d.stats?.attendance_rejects_24h],['صف آفلاین ناموفق',d.stats?.offline_failed],['Dead-letter',d.stats?.delivery_dead_letters],['نمونه پلاک در انتظار',d.stats?.plate_pending]]:[];
  const components=(d?.components||[]).filter(c=>componentStatus==='all'||(componentStatus==='problem'?c.status!=='ok':c.status===componentStatus));
  const problemCount=(d?.components||[]).filter(c=>c.status!=='ok').length;
  return(<div className="panel admin-workspace-page system-health-page">
    <div className="row" style={{justifyContent:'space-between',alignItems:'center',gap:10,flexWrap:'wrap'}}>
      <div><h3>داشبورد سلامت سامانه</h3><p className="muted" style={{fontSize:13,marginTop:4}}>پایش دیتابیس، فضای ذخیره‌سازی، صف پیام‌ها، آفلاین، خطاهای موبایل، OCR پلاک، ربات‌ها و کرون‌جاب‌ها.</p></div>
      <div className="row" style={{gap:8,flexWrap:'wrap'}}><button className="btn g" onClick={()=>load(false)} disabled={busy}>{busy?'در حال دریافت…':'بروزرسانی'}</button><button className="btn p" onClick={()=>load(true)} disabled={busy}>{busy?'لطفاً صبر کنید…':'اجرای چک و ثبت'}</button><button className={auto?'btn p':'btn g'} aria-pressed={auto} onClick={()=>setAuto(a=>!a)}>{auto?'بروزرسانی خودکار: روشن':'بروزرسانی خودکار: خاموش'}</button></div>
    </div>
    {msg&&<p role={msg.startsWith('✓')?'status':'alert'} style={{fontWeight:700,color:msg.startsWith('✓')?'var(--ok)':'var(--danger)',marginTop:10}}>{msg}</p>}
    {!d?<div className="workspace-empty-state" role="status">{busy?'در حال دریافت وضعیت سامانه…':'داده‌ای دریافت نشده است. برای دریافت دوباره، دکمهٔ بروزرسانی را بزنید.'}</div>:<>
      <div className="grid" style={{marginTop:12}}>{statCards.map(([k,v])=><div className="kpi" key={k}><span>{k}</span><b>{typeof v==='number'?fa(v):(v||'—')}</b></div>)}</div>
      <div style={{margin:'16px 0 8px'}}><b>وضعیت کلی:</b> {badge(d.status)} <span className="muted" style={{fontSize:12,marginRight:8}}>آخرین دریافت: {fj(d.time)}</span></div>
      <div className="system-health-section-heading"><div><h4>سلامت اجزای سامانه</h4><p className="muted">{fa(d.components?.length||0)} بخش بررسی‌شده · {fa(problemCount)} مورد نیازمند پیگیری</p></div><label>نمایش وضعیت <select className="input" value={componentStatus} onChange={e=>setComponentStatus(e.target.value)}><option value="all">همهٔ بخش‌ها</option><option value="problem">فقط هشدارها و خطاها</option><option value="warning">فقط هشدارها</option><option value="error">فقط خطاها</option><option value="ok">فقط سالم‌ها</option></select></label></div>
      <div className="system-health-table-wrap"><table style={{minWidth:760,fontSize:12}}><thead><tr><th>بخش</th><th>وضعیت</th><th>پیام</th><th>جزئیات</th></tr></thead><tbody>{components.map(c=><tr key={c.key}>
        <td><b>{c.title}</b><div className="muted" dir="ltr" style={{fontSize:10}}>{c.key}</div></td><td>{badge(c.status)}</td><td>{c.message}</td><td><details><summary style={{cursor:'pointer',color:'var(--brand)'}}>نمایش</summary><pre dir="ltr" style={{whiteSpace:'pre-wrap',textAlign:'left',maxWidth:520,maxHeight:220,overflow:'auto'}}>{meta(c.meta)}</pre></details></td>
      </tr>)}{!components.length&&<tr><td colSpan="4" className="muted" style={{textAlign:'center',padding:22}}>موردی با وضعیت انتخاب‌شده وجود ندارد.</td></tr>}</tbody></table></div>
      <div className="grid2" style={{marginTop:14}}>
        <div className="card-p"><h4>خطاها و هشدارهای اخیر سامانه</h4>{(d.recent_errors||[]).length? <div style={{maxHeight:260,overflow:'auto'}}>{d.recent_errors.map(r=><div key={r.id} style={{borderBottom:'1px solid var(--line)',padding:'7px 0'}}><b style={{color:r.level==='error'?'var(--danger)':'#d18b00'}}>{r.level}</b> · {r.source}<div style={{fontSize:12}}>{r.message}</div><div className="muted" style={{fontSize:10}}>{fj(r.created_at)}</div></div>)}</div>:<p className="muted">موردی ثبت نشده است.</p>}</div>
        <div className="card-p"><h4>خطاهای اخیر اپ موبایل</h4>{(d.recent_mobile_errors||[]).length? <div style={{maxHeight:260,overflow:'auto'}}>{d.recent_mobile_errors.map(r=><div key={r.id} style={{borderBottom:'1px solid var(--line)',padding:'7px 0'}}><b>{r.screen||'app'}</b><div style={{fontSize:12}}>{r.message}</div><div className="muted" style={{fontSize:10}}>{fj(r.created_at)} · نسخه {r.app_version||'—'}</div></div>)}</div>:<p className="muted">موردی ثبت نشده است.</p>}</div>
        <div className="card-p"><h4>شکست‌های آفلاین</h4>{(d.recent_offline_failures||[]).length? <div style={{maxHeight:260,overflow:'auto'}}>{d.recent_offline_failures.map(r=><div key={r.id} style={{borderBottom:'1px solid var(--line)',padding:'7px 0'}}><b>{r.status}</b> · {r.item_type||r.source_path||'—'}<div style={{fontSize:12,color:'var(--danger)'}}>{r.error||r.conflict_reason||''}</div><div className="muted" style={{fontSize:10}}>{fj(r.created_at)}</div></div>)}</div>:<p className="muted">موردی ثبت نشده است.</p>}</div>
        <div className="card-p"><h4>تاریخچه چک‌ها</h4>{(d.checks_history||[]).length? <div style={{maxHeight:260,overflow:'auto'}}>{d.checks_history.map((r,i)=><div key={i} style={{borderBottom:'1px solid var(--line)',padding:'7px 0'}}>{badge(r.status)} <b dir="ltr">{r.check_key}</b><div style={{fontSize:12}}>{r.message}</div><div className="muted" style={{fontSize:10}}>{fj(r.checked_at)}</div></div>)}</div>:<p className="muted">هنوز چک ثبت نشده است.</p>}</div>
      </div>
      <div className="card-p" style={{marginTop:16}}>
        <div className="row" style={{justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'}}>
          <div><h4>سلامت دستگاه‌های موبایل</h4><p className="muted" style={{fontSize:12}}>آخرین وضعیت باتری، حافظه، شبکه، پاسخ API و نسخه اندروید کاربران.</p></div>
          <form className="system-health-device-search" onSubmit={e=>{e.preventDefault();loadDevices(dq);}}><label htmlFor="device-health-search">جست‌وجوی دستگاه</label><input id="device-health-search" className="input" type="search" value={dq} onChange={e=>setDq(e.target.value)} placeholder="نام کاربر، مدل یا نسخه"/><button className="btn g" type="submit" disabled={devicesLoading}>{devicesLoading?'در حال جست‌وجو…':'جست‌وجو'}</button>{dq&&<button type="button" className="btn g" disabled={devicesLoading} onClick={()=>{setDq('');loadDevices('');}}>پاک‌کردن</button>}</form>
        </div>
        {deviceError&&<div className="workspace-inline-error" role="alert">{deviceError} <button className="btn g" type="button" onClick={()=>loadDevices(dq)}>تلاش دوباره</button></div>}
        <div className="grid" style={{margin:'10px 0'}}>{[
          ['دستگاه‌ها',deviceStats.total_devices],['بدون گزارش تازه',deviceStats.stale_devices],['خطای API',deviceStats.api_failed],['آفلاین',deviceStats.offline_devices],['باتری کم',deviceStats.low_battery],['حافظه کم',deviceStats.low_storage],['میانگین پاسخ API',deviceStats.avg_latency_ms?fa(deviceStats.avg_latency_ms)+' ms':'—']
        ].map(([k,v])=><div className="kpi" key={k}><span>{k}</span><b>{typeof v==='number'?fa(v):(v||'۰')}</b></div>)}</div>
        <div style={{overflowX:'auto'}}><table style={{minWidth:1150,fontSize:12}}><thead><tr><th>کاربر</th><th>دستگاه</th><th>نسخه</th><th>اندروید</th><th>باتری</th><th>فضای آزاد</th><th>شبکه</th><th>API</th><th>آخرین گزارش</th><th>وضعیت</th></tr></thead><tbody>
          {devices.length?devices.map(x=><tr key={x.user_id+'-'+x.device_key}><td><b>{x.user_name||'—'}</b><div className="muted">{x.role_title||''}</div></td><td>{[x.manufacturer,x.model_name].filter(Boolean).join(' ')||'—'}</td><td dir="ltr">{x.app_version||'—'}</td><td>{x.android_sdk?fa(x.android_sdk):'—'}</td><td>{x.battery_level!=null?fa(x.battery_level)+'٪':'—'}</td><td>{x.free_disk_bytes!=null?fa(Math.round(Number(x.free_disk_bytes)/1073741824))+' GB':'—'}</td><td>{Number(x.network_connected)?'متصل':'قطع'}</td><td>{Number(x.api_ok)?fa(x.api_latency_ms||0)+' ms':'ناموفق'}</td><td>{fj(x.captured_at)}</td><td>{badge(x.health_status==='stale'?'warning':x.health_status)}</td></tr>):<tr><td colSpan="10" className="muted">{devicesLoading?'در حال دریافت اطلاعات دستگاه‌ها…':deviceError?'اطلاعات دستگاه‌ها در دسترس نیست.':'هیچ گزارش دستگاهی برای این جست‌وجو یافت نشد.'}</td></tr>}
        </tbody></table></div>
      </div>
      <p className="muted" style={{fontSize:12,marginTop:12}}>برای ثبت دوره‌ای سلامت، کرون‌جاب را روی <code dir="ltr">/api/cron/system-health-probe?key=CRON_KEY</code> تنظیم کنید.</p>
    </>}
  </div>);
}



function CompanyRequestsAdmin(){
  const STATUS={draft:"پیش‌نویس",documents_pending:"در انتظار مدارک",payment_pending:"در انتظار پرداخت",pending_review:"در انتظار بررسی",needs_correction:"نیازمند اصلاح",approved:"تأییدشده",rejected:"ردشده",completed:"تکمیل‌شده",cancelled:"لغوشده"};
  const PAY={unpaid:"پرداخت‌نشده",pending:"در انتظار بررسی",paid:"پرداخت‌شده",rejected:"ردشده",failed:"ناموفق"};
  const DOC={technical_inspection:"معاینه فنی",insurance_policy:"بیمه‌نامه",national_card:"کارت ملی",birth_certificate_page1:"شناسنامه صفحه اول",birth_certificate_page2:"شناسنامه صفحه دوم",residence_document:"مدرک سکونت",license_front:"گواهینامه رو",license_back:"گواهینامه پشت",personal_photo:"عکس پرسنلی",vehicle_card_front:"کارت خودرو رو",vehicle_card_back:"کارت خودرو پشت",payment_receipt:"رسید پرداخت"};
  const [tab,setTab]=useState("requests"),[items,setItems]=useState([]),[q,setQ]=useState(""),[status,setStatus]=useState(""),[paymentStatus,setPaymentStatus]=useState(""),[overdueOnly,setOverdueOnly]=useState(false),[stats,setStats]=useState({}),[loading,setLoading]=useState(false),[pick,setPick]=useState(null),[detail,setDetail]=useState(null),[note,setNote]=useState(""),[settings,setSettings]=useState({}),[types,setTypes]=useState([]),[saved,setSaved]=useState(false),[err,setErr]=useState("");
  const loadStats=async()=>{try{const x=await SEND('GET','/admin/company-requests/stats');setStats(x.stats||{});}catch(e){setErr(e.message)}};
  const load=async()=>{setLoading(true);setErr("");try{const x=await SEND('GET','/admin/company-requests?'+new URLSearchParams({q,status,payment_status:paymentStatus,overdue:overdueOnly?'1':'0'}));setItems(x.items||[]);}catch(e){setErr(e.message)}finally{setLoading(false)}};
  const loadSettings=async()=>{try{const x=await SEND('GET','/admin/company-request-settings');setSettings(x.settings||{});setTypes(x.types||[]);}catch(e){setErr(e.message)}};
  useEffect(()=>{load();loadStats();loadSettings();},[]);
  const open=async(id)=>{setPick(id);setDetail(null);setNote("");try{const x=await SEND('GET','/admin/company-requests/'+id);setDetail(x.item);}catch(e){setErr(e.message)}};
  const act=async(path,body)=>{setErr("");try{await SEND('POST',path,body);await open(pick);await load();await loadStats();}catch(e){setErr(e.message)}};
  const changeStatus=async(st)=>{
    const cleanNote=String(note||'').trim();
    if((st==='rejected'||st==='cancelled')&&!cleanNote){
      setErr('برای رد یا لغو درخواست، ثبت توضیح الزامی است.');
      return;
    }
    await act('/admin/company-requests/'+pick+'/status',{status:String(st||'').trim(),note:cleanNote});
  };
  const deleteRequest=async()=>{
    if(!pick)return;
    const code=detail?.tracking_code?(' با کد رهگیری '+detail.tracking_code):'';
    if(!window.confirm('درخواست'+code+' و تمام مدارک و پرداخت‌های وابسته حذف شود؟ این عملیات قابل بازگشت نیست.'))return;
    setErr('');
    try{
      await SEND('DELETE','/admin/company-requests/'+pick,{});
      setPick(null);setDetail(null);setNote('');
      await load();await loadStats();
    }catch(e){setErr(e.message||'حذف درخواست ناموفق بود');}
  };
  const correction=()=>{if(!note.trim())return setErr('توضیح اصلاحات را وارد کنید.');act('/admin/company-requests/'+pick+'/request-correction',{note});};
  const reviewPay=(pay,decision)=>{let reason='';if(decision==='reject'){reason=prompt('علت رد پرداخت را وارد کنید:')||'';if(!reason)return;}const opNote=prompt('یادداشت اپراتور (اختیاری):')||'';act('/admin/company-requests/'+pick+'/payment-review',{payment_id:pay.id,decision,reason,note:opNote});};
  const saveSettings=async()=>{setSaved(false);setErr("");try{await SEND('POST','/admin/company-request-settings',{settings,types});setSaved(true);await loadSettings();}catch(e){setErr(e.message)}};
  const scanSla=async()=>{setErr("");try{const x=await SEND('POST','/admin/company-requests/sla-scan',{});alert(`${fa(x.count||0)} هشدار مهلت بررسی و ارسال شد.`);await loadStats();await load();}catch(e){setErr(e.message)}};
  const money=n=>fa(Number(n||0).toLocaleString('en-US'))+' ریال';
  const secureCompanyMediaUrl = path => { const clean=String(path||'').replace(/^\/+/, ''); if(!clean) return ''; const q='/api/media?path='+encodeURIComponent(clean); const token=localStorage.token||''; return token ? q+'&token='+encodeURIComponent(token) : q; };
  const fileUrl=f=>secureCompanyMediaUrl(f.processed_path||f.file_path||'');
  const thumbUrl=f=>secureCompanyMediaUrl(f.thumbnail_path||f.processed_path||f.file_path||'');
  return <div className="admin-workspace-page">
    <div className="row" style={{gap:8,marginBottom:14,flexWrap:'wrap'}}>
      <button className={'btn '+(tab==='requests'?'p':'')} onClick={()=>setTab('requests')}>درخواست‌ها</button>
      <button className={'btn '+(tab==='settings'?'p':'')} onClick={()=>setTab('settings')}>تعرفه و پرداخت</button>
    </div>
    {err&&<div className="panel" style={{borderColor:'var(--danger)',color:'var(--danger)',marginBottom:12}}>{err}</div>}
    {tab==='requests'&&<>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(145px,1fr))',gap:10,marginBottom:12}}>
        {[['کل درخواست‌ها',stats.total,'📨'],['امروز',stats.today_count,'🗓'],['در انتظار بررسی',stats.pending_review,'🔎'],['نیازمند اصلاح',stats.needs_correction,'🛠'],['پرداخت‌های معلق',stats.payment_pending,'💳'],['خارج از مهلت',stats.overdue,'⏰'],['تکمیل‌شده',stats.completed,'✅']].map((x,i)=><div key={i} className="panel" style={{padding:12,borderColor:i===5&&Number(x[1])>0?'var(--danger)':undefined}}><div style={{fontSize:22}}>{x[2]}</div><b style={{fontSize:22}}>{fa(x[1]||0)}</b><div className="muted">{x[0]}</div></div>)}
      </div>
      <div className="panel"><div className="row" style={{gap:8,flexWrap:'wrap'}}>
        <input className="input" placeholder="جستجوی کد رهگیری، کاربر یا خدمت" value={q} onChange={e=>setQ(e.target.value)} style={{maxWidth:330}}/>
        <select className="input" value={status} onChange={e=>setStatus(e.target.value)} style={{maxWidth:210}}><option value="">همه وضعیت‌ها</option>{Object.entries(STATUS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
        <select className="input" value={paymentStatus} onChange={e=>setPaymentStatus(e.target.value)} style={{maxWidth:190}}><option value="">همه پرداخت‌ها</option>{Object.entries(PAY).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
        <label className="row" style={{gap:6}}><input type="checkbox" checked={overdueOnly} onChange={e=>setOverdueOnly(e.target.checked)}/>فقط خارج از مهلت</label>
        <button className="btn p" onClick={()=>{load();loadStats()}}>جستجو</button><button className="btn" onClick={scanSla}>بررسی و اعلان مهلت‌ها</button>
      </div></div>
      <div className="panel" style={{overflowX:'auto'}}>{loading?<div style={{padding:24,textAlign:'center'}}>در حال دریافت…</div>:<table><thead><tr><th>کد رهگیری</th><th>متقاضی</th><th>خدمت</th><th>مبلغ</th><th>پرداخت</th><th>وضعیت</th><th>تاریخ</th><th></th></tr></thead><tbody>{items.map(x=><tr key={x.id}><td><b>{x.tracking_code}</b></td><td>{x.user_name||'—'}</td><td>{x.request_type_title}</td><td>{money(x.amount)}</td><td>{PAY[x.payment_status]||x.payment_status}</td><td>{STATUS[x.status]||x.status}{Number(x.is_overdue)===1&&<div style={{color:'var(--danger)',fontSize:11}}>خارج از مهلت</div>}</td><td>{faDate(x.created_at)}</td><td style={{color:Number(x.is_overdue)===1?'var(--danger)':undefined}}>{x.due_at?faDate(x.due_at):'—'}</td><td><button className="btn g" onClick={()=>open(x.id)}>بررسی</button></td></tr>)}{!items.length&&<tr><td colSpan="8" style={{textAlign:'center',color:'var(--muted)'}}>درخواستی یافت نشد.</td></tr>}</tbody></table>}</div>
    </>}
    {tab==='settings'&&<div className="panel">
      <h3>تعرفه خدمات</h3><div style={{overflowX:'auto'}}><table><thead><tr><th>خدمت</th><th>مبلغ (ریال)</th><th>مهلت (روز)</th><th>فعال</th><th>توضیحات</th></tr></thead><tbody>{types.map((t,i)=><tr key={t.id}><td><input className="input" value={t.title||''} onChange={e=>setTypes(types.map((z,j)=>j===i?{...z,title:e.target.value}:z))}/></td><td><input className="input" type="number" min="0" value={t.price||0} onChange={e=>setTypes(types.map((z,j)=>j===i?{...z,price:+e.target.value||0}:z))}/></td><td><input className="input" type="number" min="1" value={t.deadline_days||1} onChange={e=>setTypes(types.map((z,j)=>j===i?{...z,deadline_days:+e.target.value||1}:z))}/></td><td><input type="checkbox" checked={!!Number(t.enabled)} onChange={e=>setTypes(types.map((z,j)=>j===i?{...z,enabled:e.target.checked?1:0}:z))}/></td><td><input className="input" value={t.description||''} onChange={e=>setTypes(types.map((z,j)=>j===i?{...z,description:e.target.value}:z))}/></td></tr>)}</tbody></table></div>
      <h3 style={{marginTop:20}}>روش‌های پرداخت</h3>
      <div className="grid2">
        <div><label className="label">روش فعال</label><select className="input" value={settings.payment_mode||'both'} onChange={e=>setSettings({...settings,payment_mode:e.target.value})}><option value="both">کیف پول بله و کارت‌به‌کارت</option><option value="bale_wallet">فقط کیف پول بله</option><option value="card_to_card">فقط کارت‌به‌کارت</option></select></div>
        <div><label className="label">فعال‌بودن پرداخت بله</label><label className="row" style={{gap:8}}><input type="checkbox" checked={!!settings.bale_payment_enabled} onChange={e=>setSettings({...settings,bale_payment_enabled:e.target.checked})}/>فعال</label></div>
        <div><label className="label">توکن Provider بله</label><input className="input" type="password" value={settings.bale_provider_token||''} onChange={e=>setSettings({...settings,bale_provider_token:e.target.value})}/></div>
        <div><label className="label">تصویر صورتحساب بله (URL)</label><input className="input" dir="ltr" value={settings.bale_invoice_photo_url||''} onChange={e=>setSettings({...settings,bale_invoice_photo_url:e.target.value})}/></div>
        <div><label className="label">فعال‌بودن کارت‌به‌کارت</label><label className="row" style={{gap:8}}><input type="checkbox" checked={settings.card_payment_enabled!==false} onChange={e=>setSettings({...settings,card_payment_enabled:e.target.checked})}/>فعال</label></div><div><label className="label">نام بانک</label><input className="input" value={settings.card_bank||''} onChange={e=>setSettings({...settings,card_bank:e.target.value})}/></div>
        <div><label className="label">نام صاحب حساب</label><input className="input" value={settings.card_owner||''} onChange={e=>setSettings({...settings,card_owner:e.target.value})}/></div>
        <div><label className="label">شماره کارت</label><input className="input" dir="ltr" value={settings.card_number||''} onChange={e=>setSettings({...settings,card_number:e.target.value})}/></div>
        <div><label className="label">شماره شبا</label><input className="input" dir="ltr" value={settings.card_sheba||''} onChange={e=>setSettings({...settings,card_sheba:e.target.value})}/></div>
        <div><label className="label">مهلت ارسال رسید (ساعت)</label><input className="input" type="number" min="1" value={settings.card_receipt_deadline_hours||24} onChange={e=>setSettings({...settings,card_receipt_deadline_hours:+e.target.value||24})}/></div><div><label className="label">الزام شماره پیگیری</label><input type="checkbox" checked={settings.card_require_tracking!==false} onChange={e=>setSettings({...settings,card_require_tracking:e.target.checked})}/></div><div><label className="label">الزام مبلغ</label><input type="checkbox" checked={settings.card_require_amount!==false} onChange={e=>setSettings({...settings,card_require_amount:e.target.checked})}/></div><div><label className="label">الزام تاریخ پرداخت</label><input type="checkbox" checked={settings.card_require_paid_at!==false} onChange={e=>setSettings({...settings,card_require_paid_at:e.target.checked})}/></div><div><label className="label">حداکثر حجم هر فایل (MB)</label><input className="input" type="number" min="1" value={settings.max_upload_mb||12} onChange={e=>setSettings({...settings,max_upload_mb:+e.target.value||12})}/></div><div><label className="label">حداقل امتیاز پذیرش</label><input className="input" type="number" min="20" max="95" value={settings.quality_min_score||55} onChange={e=>setSettings({...settings,quality_min_score:+e.target.value||55})}/></div><div><label className="label">امتیاز کیفیت مناسب</label><input className="input" type="number" min="50" max="95" value={settings.quality_good_score||70} onChange={e=>setSettings({...settings,quality_good_score:+e.target.value||70})}/></div><div><label className="label">حداقل عرض تصویر</label><input className="input" type="number" min="700" value={settings.quality_min_width||1200} onChange={e=>setSettings({...settings,quality_min_width:+e.target.value||1200})}/></div><div><label className="label">حداقل ارتفاع تصویر</label><input className="input" type="number" min="450" value={settings.quality_min_height||800} onChange={e=>setSettings({...settings,quality_min_height:+e.target.value||800})}/></div><div><label className="label">عرض نسخه پردازش‌شده</label><input className="input" type="number" min="1200" max="3200" value={settings.processed_max_width||2200} onChange={e=>setSettings({...settings,processed_max_width:+e.target.value||2200})}/></div><div><label className="label">کیفیت JPEG پردازش‌شده</label><input className="input" type="number" min="60" max="95" value={settings.processed_jpeg_quality||88} onChange={e=>setSettings({...settings,processed_jpeg_quality:+e.target.value||88})}/></div><div><label className="label">کنترل اجباری کیفیت</label><label className="row" style={{gap:8}}><input type="checkbox" checked={!!settings.quality_enforce} onChange={e=>setSettings({...settings,quality_enforce:e.target.checked})}/>رد خودکار تصاویر ضعیف، تار، کم‌نور یا دارای بازتاب شدید</label></div>
        <div><label className="label">ارسال اعلان درخواست جدید برای مدیران</label><label className="row" style={{gap:8}}><input type="checkbox" checked={settings.notify_admins!==false} onChange={e=>setSettings({...settings,notify_admins:e.target.checked})}/>فعال</label></div>
        <div><label className="label">هشدار پیش از پایان مهلت (ساعت)</label><input className="input" type="number" min="1" max="168" value={settings.sla_warning_hours||24} onChange={e=>setSettings({...settings,sla_warning_hours:+e.target.value||24})}/></div>
        <div><label className="label">شناسه کاربران مدیر دریافت‌کننده اعلان</label><input className="input" dir="ltr" placeholder="مثال: 1,5,8 — خالی یعنی همه مدیران" value={(settings.notification_admin_user_ids||[]).join(',')} onChange={e=>setSettings({...settings,notification_admin_user_ids:e.target.value.split(',').map(x=>+x.trim()).filter(Boolean)})}/></div>
        <div><label className="label">توضیحات کارت‌به‌کارت</label><textarea className="input" value={settings.card_description||''} onChange={e=>setSettings({...settings,card_description:e.target.value})}/></div>
      </div>
      <div className="row" style={{gap:10,marginTop:16}}><button className="btn p" onClick={saveSettings}>ذخیره تنظیمات</button>{saved&&<span style={{color:'var(--ok)'}}>✓ ذخیره شد</span>}</div>
    </div>}
    {pick&&<div className="modal-bg" onClick={()=>{setPick(null);setDetail(null)}}><div className="modal" style={{maxWidth:1000,maxHeight:'92vh',overflowY:'auto'}} onClick={e=>e.stopPropagation()}>
      {!detail?<div style={{padding:30,textAlign:'center'}}>در حال دریافت جزئیات…</div>:<>
        <div className="row" style={{justifyContent:'space-between',gap:10}}><h3>{detail.request_type_title} — {detail.tracking_code}</h3><button className="btn" onClick={()=>{setPick(null);setDetail(null)}}>بستن</button></div>
        <div className="grid2"><div className="panel"><b>وضعیت درخواست:</b> {STATUS[detail.status]||detail.status}<br/><b>وضعیت پرداخت:</b> {PAY[detail.payment_status]||detail.payment_status}<br/><b>مبلغ:</b> {money(detail.amount)}<br/><b>تاریخ:</b> {faDate(detail.created_at)}<br/><b>مهلت:</b> {detail.due_at?faDate(detail.due_at):'—'}{detail.admin_note&&<><br/><b>آخرین یادداشت مدیر:</b> {detail.admin_note}</>}</div><div className="panel"><b>اطلاعات فرم</b><pre style={{whiteSpace:'pre-wrap',direction:'ltr',textAlign:'left',fontSize:12}}>{JSON.stringify(detail.form_data||{},null,2)}</pre></div></div>
        <h3>مدارک ارسالی</h3><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:10}}>{(detail.files||[]).map(f=><a key={f.id} href={fileUrl(f)} target="_blank" className="panel" style={{display:'block',textDecoration:'none',color:'inherit'}}>{String(f.mime_type||'').startsWith('image/')?<img loading="lazy" decoding="async" src={thumbUrl(f)} style={{width:'100%',height:150,objectFit:'contain',borderRadius:8,background:'#f5f5f5'}}/>:<div style={{height:150,display:'grid',placeItems:'center',fontSize:44}}>📄</div>}<b>{DOC[f.document_type]||f.document_type}</b><div className="muted" style={{fontSize:11}}>{fa(Math.round((f.file_size||0)/1024))} KB</div>{f.quality_score!=null&&<div style={{fontSize:11,color:Number(f.quality_score)>=70?'var(--ok)':Number(f.quality_score)>=45?'#a66b00':'var(--danger)'}}>کیفیت: {fa(f.quality_score)} از ۱۰۰</div>}{f.quality_meta&&<details style={{fontSize:11,marginTop:5}}><summary>جزئیات کنترل کیفیت</summary>{(()=>{let q={};try{q=typeof f.quality_meta==='string'?JSON.parse(f.quality_meta):f.quality_meta||{}}catch(_){q={}}return <div style={{lineHeight:1.9,direction:'rtl',textAlign:'right'}}><div>ابعاد: {fa(q.width||0)} × {fa(q.height||0)}</div><div>روشنایی: {fa(q.brightness??'—')}</div><div>کنتراست: {fa(q.contrast??'—')}</div><div>وضوح: {fa(q.sharpness??'—')}</div><div>بازتاب نور: {fa(q.glare_percent??0)}٪</div><div>سایه شدید: {fa(q.dark_percent??0)}٪</div><div>منبع: {f.source_type==='camera'?'دوربین':f.source_type==='library'?'گالری':'نامشخص'}</div>{q.likely_screenshot&&<div style={{color:'var(--danger)'}}>احتمال اسکرین‌شات</div>}{(q.warnings||[]).map((w,i)=><div key={i} style={{color:'#a66b00'}}>• {w}</div>)}</div>})()}</details>}{f.original_path&&<div style={{display:'flex',gap:6,marginTop:6}}><a href={'/'+String(f.original_path).replace(/^\/+/, '')} target="_blank" className="btn">نسخه اصلی</a><a href={fileUrl(f)} target="_blank" className="btn">نسخه پردازش‌شده</a></div>}</a>)}</div>
        <h3 style={{marginTop:18}}>پرداخت‌ها</h3>{(detail.payments||[]).map(p=><div key={p.id} className="panel"><b>{p.method==='bale_wallet'?'کیف پول بله':'کارت‌به‌کارت'}</b> — {money(p.amount)} — {PAY[p.status]||p.status}{p.tracking_code&&<span> · پیگیری: {p.tracking_code}</span>}{p.declared_amount!=null&&<span> · مبلغ اعلامی: {money(p.declared_amount)}</span>}{p.paid_at&&<span> · زمان پرداخت: {faDate(p.paid_at)}</span>}{p.bank_name&&<span> · بانک مبدأ: {p.bank_name}</span>}{p.receipt_file_path&&<div><a href={'/'+p.receipt_file_path.replace(/^\/+/, '')} target="_blank">مشاهده رسید</a></div>}{p.method==='card_to_card'&&p.status==='pending'&&<div className="row" style={{gap:8,marginTop:8}}><button className="btn p" onClick={()=>reviewPay(p,'approve')}>تأیید پرداخت</button><button className="btn d" onClick={()=>reviewPay(p,'reject')}>رد پرداخت</button></div>}</div>)}
        <h3 style={{marginTop:18}}>اقدام مدیریتی</h3><textarea className="input" placeholder="یادداشت یا توضیح اصلاحات" value={note} onChange={e=>setNote(e.target.value)} style={{minHeight:80}}/>
        <div className="row" style={{gap:7,flexWrap:'wrap',marginTop:10}}><button className="btn" onClick={correction}>درخواست اصلاح</button><button className="btn p" onClick={()=>changeStatus('approved')}>تأیید درخواست</button><button className="btn d" onClick={()=>changeStatus('rejected')}>رد درخواست</button><button className="btn g" onClick={()=>changeStatus('completed')}>ثبت تکمیل</button><button className="btn d" style={{marginInlineStart:'auto'}} onClick={deleteRequest}>حذف درخواست</button></div>
        <div className="muted" style={{fontSize:11,marginTop:7}}>برای رد درخواست، نوشتن علت در کادر بالا الزامی است.</div>
        <h3 style={{marginTop:18}}>تاریخچه</h3><div>{(detail.logs||[]).map((l,i)=><div key={i} style={{padding:'8px 0',borderBottom:'1px solid var(--line)'}}><b>{l.user_name||'سامانه'}:</b> {l.description||l.action}<span className="muted" style={{marginInlineStart:8,fontSize:11}}>{faDate(l.created_at)}</span></div>)}</div>
      </>}
    </div></div>}
  </div>;
}


const JMONTHS=['','فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
function DriverServiceReport(){
  const [nid,setNid]=useState(''); const [year,setYear]=useState(1405); const [data,setData]=useState(null); const [month,setMonth]=useState(0); const [notices,setNotices]=useState(null); const [msg,setMsg]=useState('');
  const search=async()=>{setMsg('');setMonth(0);try{const [a,n]=await Promise.all([db.driverPerformance(nid,year),db.driverNotices(nid)]);setData(a);setNotices(n);}catch(e){setMsg(e.message)}};
  const del=async(id)=>{if(!confirm('این تذکر به‌صورت فیزیکی و غیرقابل‌بازگشت حذف شود؟'))return;try{await db.deleteDriverNotice(id);setNotices(await db.driverNotices(nid));setMsg('تذکر حذف شد.')}catch(e){setMsg(e.message)}};
  const printReport=()=>window.print();
  const exportNotices=()=>{try{const rows=(notices?.rows||[]).map(x=>({'تاریخ':x.created_at||'','نوع':x.reason||'—','اولویت':x.priority||'—','شرح':x.body||'—','ثبت‌کننده':x.recorder_name||'—'}));exportXlsx(rows,'تذکرات',`driver-notices-${nid}.xlsx`)}catch(e){setMsg(e.message)}};
  const exportAnnual=()=>{try{const rows=JMONTHS.slice(1).map((name,i)=>({'ماه':name,'تعداد سرویس / ثبت حضور':Number(data?.months?.[i+1]||0)}));rows.push({'ماه':'جمع کل','تعداد سرویس / ثبت حضور':Number(data?.total||0)});exportXlsx(rows,'عملکرد سالیانه',`driver-performance-${nid}-${year}.xlsx`)}catch(e){setMsg(e.message)}};
  const exportMonth=()=>{try{if(!month)throw new Error('ابتدا یک ماه را انتخاب کنید');const rows=(data?.details?.[month]||[]).map(x=>({'تاریخ شمسی':x.jdate||'','زمان ورود':x.created_at||'','زمان خروج':x.exit_at||'باز','مدت (دقیقه)':Number(x.duration_minutes||0),'کد خط':x.line_code||'—','مبدأ':x.origin||'—','مقصد':x.destination||'—','ثبت‌کننده':x.recorder_name||'—'}));exportXlsx(rows,`ریز ${JMONTHS[month]}`,`driver-month-${nid}-${year}-${String(month).padStart(2,'0')}.xlsx`)}catch(e){setMsg(e.message)}};
  return <div className="panel admin-workspace-page"><div className="row" style={{gap:8,flexWrap:'wrap',alignItems:'end'}}><div><label className="label">کد ملی تاکسیران</label><input className="input" maxLength="10" value={nid} onChange={e=>setNid(e.target.value.replace(/\D/g,'').slice(0,10))}/></div><div><label className="label">سال شمسی</label><input className="input" style={{width:110}} value={year} onChange={e=>setYear(+e.target.value||1405)}/></div><button className="btn p" onClick={search}>جستجو و تهیه گزارش</button>{data&&<button className="btn" onClick={printReport}>چاپ / PDF</button>}{data&&<button className="btn g" onClick={exportAnnual}>خروجی Excel عملکرد سالیانه</button>}{notices&&<button className="btn g" onClick={exportNotices}>خروجی Excel تذکرات</button>}</div>{msg&&<p style={{color:msg.includes('حذف شد')?'var(--ok)':'var(--danger)'}}>{msg}</p>}
  {data&&<><h3 style={{marginTop:18}}>گزارش عملکرد {data.driver.first_name} {data.driver.last_name}</h3><div className="grid cards">{JMONTHS.slice(1).map((name,i)=>{const m=i+1,n=Number(data.months[m]||0);return <button key={m} className="card" style={{cursor:'pointer',textAlign:'center',outline:month===m?'2px solid var(--brand)':'none'}} onClick={()=>setMonth(m)}><b>{name}</b><div style={{fontSize:26,color:'var(--brand)',marginTop:8}}>{fa(n)}</div><small>سرویس / ثبت حضور</small></button>})}</div>{month>0&&<div style={{marginTop:18}}><div className="row" style={{justifyContent:'space-between',gap:8,flexWrap:'wrap'}}><h3>ریز گزارش {JMONTHS[month]}</h3><button className="btn g" onClick={exportMonth}>خروجی Excel ریز ورود و خروج ماه</button></div><table><thead><tr><th>تاریخ</th><th>ورود</th><th>خروج</th><th>مدت</th><th>خط</th><th>ثبت‌کننده</th></tr></thead><tbody>{(data.details[month]||[]).map(x=><tr key={x.id}><td>{fa(x.jdate)}</td><td>{faDate(x.created_at)}</td><td>{x.exit_at?faDate(x.exit_at):'باز'}</td><td>{fa(x.duration_minutes||0)} دقیقه</td><td>{x.line_code||'—'} {x.origin&&x.destination?`(${x.origin}–${x.destination})`:''}</td><td>{x.recorder_name||'—'}</td></tr>)}</tbody></table></div>}</>}
  {notices&&<div style={{marginTop:24}}><h3>تذکرات ثبت‌شده ({fa(notices.total)})</h3><table><thead><tr><th>تاریخ</th><th>نوع</th><th>اولویت</th><th>شرح</th><th>ثبت‌کننده</th><th>عملیات</th></tr></thead><tbody>{notices.rows.map(x=><tr key={x.id}><td>{faDate(x.created_at)}</td><td>{x.reason||'—'}</td><td>{x.priority||'—'}</td><td>{x.body||'—'}</td><td>{x.recorder_name||'—'}</td><td><button className="btn d" onClick={()=>del(x.id)}>حذف دائمی</button></td></tr>)}</tbody></table></div>}
  </div>;
}

function pvaFa(v){return String(v??'').replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);}
function pvaEsc(v){return String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));}
const PVA_CAR_PHOTOS=[['car_front','جلوی خودرو'],['car_back','پشت خودرو'],['car_right','سمت راست خودرو'],['car_left','سمت چپ خودرو'],['license_front','روی گواهینامه'],['license_back','پشت گواهینامه'],['vehicle_card_front','روی کارت خودرو'],['vehicle_card_back','پشت کارت خودرو'],['technical_inspection','معاینه فنی'],['insurance','بیمه‌نامه'],['green_card','برگ سبز']];
const PVA_MOTOR_PHOTOS=[['motor_front','جلوی موتورسیکلت'],['motor_back','پشت موتورسیکلت'],['motor_right','سمت راست موتورسیکلت'],['motor_left','سمت چپ موتورسیکلت'],['motor_card_front','کارت موتورسیکلت'],['motor_card_back','پشت کارت موتورسیکلت'],['green_card','برگ سبز'],['insurance','بیمه‌نامه'],['license_front','روی گواهینامه'],['license_back','پشت گواهینامه']];
const PVA_CAR_CHECKS=[['identity','تطبیق مشخصات خودرو با مدارک'],['plate','صحت پلاک خودرو'],['license','صحت گواهینامه و تاریخ اعتبار'],['insurance','صحت بیمه شخص ثالث و تاریخ اعتبار'],['technical','صحت معاینه فنی و تاریخ اعتبار'],['photos','صحت چهار طرف خودرو و تصاویر مدارک'],['equipment','چراغ‌گردان، گرمایش، سرمایش و آمپلی‌فایر'],['numbers','صحت شماره شاسی، موتور و VIN']];
const PVA_MOTOR_CHECKS=[['identity','تطبیق مشخصات موتورسیکلت با مدارک'],['plate','صحت پلاک موتورسیکلت'],['license','صحت گواهینامه و تاریخ اعتبار'],['insurance','صحت بیمه شخص ثالث و تاریخ اعتبار'],['photos','صحت چهار طرف موتورسیکلت و تصاویر مدارک'],['numbers','صحت شماره موتور، تنه/شاسی و سیستم موتور']];
function pvaPlate(r){return r?.asset_type==='motorcycle'?`${r.motorcycle_plate_top||''} / ${r.motorcycle_plate_bottom||''}`.trim():`${r?.plate_part_right||''} ${r?.plate_letter||''} ${r?.plate_part_left||''} ایران ${r?.plate_iran||''}`.replace(/\s+/g,' ').trim();}
function PVAPlate({asset}){
  if(!asset)return null;
  const motor=asset.asset_type==='motorcycle';
  const digit=v=>pvaFa(v||'—');
  return <span dir="ltr" className={'pva-license-plate '+(motor?'pva-license-plate-motor':'pva-license-plate-car')} aria-label={'پلاک '+(motor?'موتورسیکلت':'خودرو')+' '+pvaPlate(asset)}>
    <span className="pva-license-plate-band">IR<small>I.R.</small></span>
    {motor?<span className="pva-license-plate-motor-number"><span>{digit(asset.motorcycle_plate_top)}</span><span>{digit(asset.motorcycle_plate_bottom)}</span></span>:<><span className="pva-license-plate-digit">{digit(asset.plate_part_right)}</span><span className="pva-license-plate-letter">{asset.plate_letter||'—'}</span><span className="pva-license-plate-digit">{digit(asset.plate_part_left)}</span><span className="pva-license-plate-iran"><small>ایران</small><b>{digit(asset.plate_iran)}</b></span></>}
  </span>;
}
function pvaStatus(s){return ({pending:'در انتظار بررسی',verified:'تأیید شده',needs_correction:'نیازمند اصلاح',draft:'پیش‌نویس'}[s]||s||'—');}
function PVAFields({a}){const motor=a.asset_type==='motorcycle';const rows=motor?[['نوع وسیله','موتورسیکلت'],['پلاک',pvaPlate(a)],['کاربری موتور',a.motorcycle_usage],['سیستم موتور',a.motorcycle_system],['تیپ موتور',a.motorcycle_type],['سوخت',a.fuel_type],['سال ساخت',pvaFa(a.model_year)],['رنگ',a.color],['سیلندر',pvaFa(a.cylinders)],['شماره موتور',a.engine_number],['شماره تنه/شاسی',a.chassis_number],['گواهینامه',a.license_number],['صدور گواهینامه',a.license_issue_date],['انقضای گواهینامه',a.license_expiry_date],['بیمه',a.insurance_number],['شروع بیمه',a.insurance_issue_date],['پایان بیمه',a.insurance_expiry_date]]:[['نوع وسیله','خودرو'],['پلاک',pvaPlate(a)],['نوع خودرو',a.vehicle_type],['سوخت',a.fuel_type],['سال ساخت',pvaFa(a.model_year)],['رنگ',a.color],['شماره شاسی',a.chassis_number],['شماره موتور',a.engine_number],['VIN',a.vin],['گواهینامه',a.license_number],['صدور گواهینامه',a.license_issue_date],['انقضای گواهینامه',a.license_expiry_date],['بیمه',a.insurance_number],['شرکت بیمه',a.insurance_company],['صدور بیمه',a.insurance_issue_date],['انقضای بیمه',a.insurance_expiry_date],['معاینه فنی',a.technical_inspection_number],['صدور معاینه',a.technical_inspection_issue_date],['انقضای معاینه',a.technical_inspection_expiry_date],['چراغگردان ثابت',Number(a.fixed_beacon)?'بله':'خیر'],['چراغگردان متحرک',Number(a.mobile_beacon)?'بله':'خیر'],['گرمایش',Number(a.heating_ok)?'سالم':'ناسالم'],['سرمایش',Number(a.cooling_ok)?'سالم':'ناسالم'],['آمپلی‌فایر',Number(a.amplifier)?'دارد':'ندارد']];return <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:8}}>{rows.map(([k,v])=><div key={k} style={{border:'1px solid var(--line)',borderRadius:10,padding:9,background:'#fff'}}><small className="muted">{k}</small><div style={{fontWeight:700,marginTop:3}}>{v||'—'}</div></div>)}</div>}
function PVAHistory({history=[]}){return <div>{history.length?history.map(h=><div key={h.id} style={{borderBottom:'1px solid var(--line)',padding:'9px 0'}}><b>{h.result==='verified'?'تأیید نهایی':'نیازمند اصلاح'}</b><div className="muted" style={{fontSize:11}}>{h.checked_at||'—'} {h.checker_name?`— ${h.checker_name}`:''}</div>{h.note&&<div style={{fontSize:12,marginTop:3}}>{h.note}</div>}</div>):<div className="muted">هنوز سابقه‌ای ثبت نشده است.</div>}</div>}
const PVA_PHOTO_LABELS=Object.fromEntries([...PVA_CAR_PHOTOS,...PVA_MOTOR_PHOTOS]);
function PVAIdentifier({value,label}){const v=String(value??'').trim();return <span dir="ltr" title={v||`${label} ثبت نشده است`} style={{display:'inline-block',direction:'ltr',unicodeBidi:'isolate',fontVariantNumeric:'tabular-nums',fontFamily:'ui-monospace,Consolas,monospace',fontWeight:700,letterSpacing:'.035em',overflowWrap:'anywhere',maxWidth:'100%',fontSize:13}}>{v||<span style={{fontFamily:'Vazirmatn,Tahoma',fontWeight:400,color:'var(--muted)'}}>ثبت نشده</span>}</span>}
function PersonnelVehicleAssign(){
  const [users,setUsers]=useState(null),[q,setQ]=useState(''),[busy,setBusy]=useState(0),[error,setError]=useState(''),[loading,setLoading]=useState(true);
  const load=async()=>{setLoading(true);setError('');try{const d=await GET('/personnel-vehicle-assets.php?op=assign-list',{ttl:0});setUsers(d.users||[]);}catch(e){setError(e.message||'دریافت فهرست پرسنل ناموفق بود.');}finally{setLoading(false);}};
  useEffect(()=>{load();},[]);
  const setType=async(uid,type)=>{setBusy(uid);setError('');try{await SEND('POST','/personnel-vehicle-assets.php?op=assign-set',{user_id:uid,asset_type:type});setUsers(list=>list.map(x=>Number(x.id)===Number(uid)?{...x,asset_type:type||null}:x));}catch(e){setError(e.message||'ذخیرهٔ تخصیص ناموفق بود.');}finally{setBusy(0);}};
  if(users===null&&loading)return <p className="muted" role="status">در حال دریافت فهرست پرسنل…</p>;
  if(users===null)return <div className="workspace-inline-error" role="alert">{error}<button className="btn g" onClick={load}>تلاش دوباره</button></div>;
  const filtered=users.filter(u=>{const s=(u.first_name+' '+u.last_name+' '+(u.role_title||'')).toLowerCase();return !q||s.includes(q.toLowerCase());});
  return <div className="pva-assign-page">
    <p className="muted" style={{marginBottom:10}}>مشخص کنید کدام پرسنل مسئول یک دستگاه خودرو یا موتورسیکلت مأموریتی است. فقط افرادی که این‌جا برایشان خودرو یا موتورسیکلت تخصیص داده شود، در برنامهٔ اندروید به بخش «ثبت مشخصات خودرو/موتورسیکلت» دسترسی خواهند داشت.</p>
    {error&&<div className="workspace-inline-error" role="alert">{error}<button className="btn g" onClick={load}>تلاش دوباره</button></div>}
    <div className="pva-assign-toolbar"><label>جست‌وجوی پرسنل<input className="input" type="search" placeholder="نام یا سمت" value={q} onChange={e=>setQ(e.target.value)}/></label><span>{fa(filtered.length)} نفر از {fa(users.length)} نفر</span><button className="btn g" onClick={load} disabled={loading}>{loading?'در حال دریافت…':'بروزرسانی'}</button></div>
    <ResponsiveTable><thead><tr><th>نام</th><th>سمت</th><th>تخصیص فعلی</th><th>نوع وسیله</th></tr></thead><tbody>
      {filtered.map(u=><tr key={u.id}>
        <td><b>{u.first_name} {u.last_name}</b></td>
        <td>{u.role_title||'—'}</td>
        <td>{u.asset_type==='car'?'خودرو':u.asset_type==='motorcycle'?'موتورسیکلت':<span className="muted">تخصیص نشده</span>}</td>
        <td style={{whiteSpace:'nowrap'}}>
          <select className="input" aria-label={'تخصیص وسیله به '+u.first_name+' '+u.last_name} style={{display:'inline-block',width:150}} disabled={busy===u.id} value={u.asset_type||''} onChange={e=>setType(u.id,e.target.value)}>
            <option value="">— بدون تخصیص —</option>
            <option value="car">خودرو</option>
            <option value="motorcycle">موتورسیکلت</option>
          </select>
        </td>
      </tr>)}
      {!filtered.length&&<tr><td colSpan="4" className="muted">فردی یافت نشد.</td></tr>}
    </tbody></ResponsiveTable>
  </div>;
}
function PersonnelVehicleAssets(){
  const [tab,setTab]=useState('assign');
  const [items,setItems]=useState([]),[selected,setSelected]=useState(null),[loading,setLoading]=useState(false),[detailLoading,setDetailLoading]=useState(false),[q,setQ]=useState(''),[type,setType]=useState('all'),[error,setError]=useState('');
  const detailRequest=useRef(0);
  const load=async()=>{setLoading(true);setError('');try{const result=await GET('/personnel-vehicle-assets.php?op=list',{ttl:0});setItems(result.items||[]);}catch(e){setError(e.message||'دریافت پرونده‌ها ناموفق بود.');}finally{setLoading(false);}};
  useEffect(()=>{if(tab==='files')load();},[tab]);
  const filtered=items.filter(a=>{const value=[a.first_name,a.last_name,pvaPlate(a),a.national_code].filter(Boolean).join(' ').toLowerCase();return value.includes(q.trim().toLowerCase())&&(type==='all'||a.asset_type===type);});
  const open=async asset=>{const request=++detailRequest.current;setDetailLoading(true);setSelected(null);setError('');try{const result=await GET('/personnel-vehicle-assets.php?op=detail&id='+encodeURIComponent(asset.id),{ttl:0});if(request===detailRequest.current)setSelected(result.asset||asset);}catch(e){if(request===detailRequest.current)setError(e.message||'دریافت جزئیات پرونده ناموفق بود.');}finally{if(request===detailRequest.current)setDetailLoading(false);}};
  return <div className="panel admin-workspace-page pva-assets-page">
    <div className="pva-assets-hero"><div><h3>ماشین‌آلات و وسایل مأموریتی</h3><p>تخصیص وسایل به پرسنل و مشاهدهٔ پرونده‌های ثبت‌شده</p></div>{tab==='files'&&<button className="btn g" onClick={()=>downloadProtectedFile('/personnel-vehicle-assets.php?op=export','personnel_vehicle_assets.xlsx')}>خروجی Excel و تصاویر</button>}</div>
    <div className="pva-assets-tabs" role="group" aria-label="بخش وسایل نقلیه"><button className={'btn '+(tab==='assign'?'p':'g')} aria-pressed={tab==='assign'} onClick={()=>setTab('assign')}>تخصیص خودرو و موتورسیکلت</button><button className={'btn '+(tab==='files'?'p':'g')} aria-pressed={tab==='files'} onClick={()=>setTab('files')}>پرونده‌های ثبت‌شده</button></div>
    {tab==='assign'?<PersonnelVehicleAssign/>:<>
      <div className="pva-assets-toolbar"><label>جست‌وجوی پرونده<input className="input" type="search" placeholder="نام، پلاک یا کد ملی" value={q} onChange={e=>setQ(e.target.value)}/></label><label>نوع وسیله<select className="input" value={type} onChange={e=>setType(e.target.value)}><option value="all">همهٔ وسایل</option><option value="car">خودرو</option><option value="motorcycle">موتورسیکلت</option></select></label><span>{fa(filtered.length)} پرونده</span><button className="btn g" onClick={load} disabled={loading}>{loading?'در حال دریافت…':'بروزرسانی'}</button></div>
      {error&&<div className="workspace-inline-error" role="alert"><span>{error}</span><button className="btn g" onClick={selected?()=>setError(''):load}>تلاش دوباره</button></div>}
      {loading?<div className="pva-assets-empty" role="status">در حال دریافت پرونده‌ها…</div>:<div className="pva-assets-workspace"><div className="pva-assets-list" aria-label="فهرست پرونده‌ها">{filtered.map(asset=><button key={asset.id} type="button" aria-pressed={selected?.id===asset.id} className={'pva-assets-item'+(selected?.id===asset.id?' on':'')} onClick={()=>open(asset)} style={{display:'grid',gap:8,textAlign:'right',minHeight:100}}><PVAPlate asset={asset}/><strong>{asset.first_name} {asset.last_name}</strong><span>{asset.asset_type==='car'?'خودرو':'موتورسیکلت'} · {pvaStatus(asset.status)}</span><small>آخرین چک‌لیست: {asset.checklist_last_at||'بدون سابقه'}</small></button>)}{!filtered.length&&<div className="pva-assets-empty">{items.length?'پرونده‌ای با این مشخصات یافت نشد.':'هنوز پرونده‌ای ثبت نشده است.'}</div>}</div><div className="pva-assets-detail">{detailLoading?<div className="pva-assets-empty" role="status">در حال دریافت مشخصات و مدارک…</div>:selected?<PVAAssetDetail asset={selected}/>:<div className="pva-assets-empty">برای مشاهدهٔ مشخصات و مدارک، یک پرونده را انتخاب کنید.</div>}</div></div>}
    </>}
  </div>;
}
function PVAAssetDetail({asset:a}){return <div style={{display:'grid',gap:12}}>
  <div className="pva-asset-summary" style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap',padding:14,borderRadius:14,background:'var(--brand-soft,#edf7f3)',border:'1px solid var(--line)'}}><div style={{display:'grid',gap:8}}><PVAPlate asset={a}/><strong>{a.first_name} {a.last_name}</strong><span className="muted">{a.role_title||'—'} · {a.asset_type==='car'?'خودرو':'موتورسیکلت'}</span></div><span className="pva-checklist-chip">{pvaStatus(a.status)}</span></div>
  <section className="panel" style={{margin:0}}><h4>شناسه‌های فنی وسیله</h4><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(190px,1fr))',gap:10}}>{(a.asset_type==='car'?[['شماره VIN',a.vin],['شماره موتور',a.engine_number],['شماره شاسی',a.chassis_number]]:[['شماره موتور موتورسیکلت',a.engine_number],['شماره تنه',a.chassis_number]]).map(([label,value])=><div key={label} style={{border:'1px solid var(--line)',background:'var(--card,#fff)',padding:12,borderRadius:12,minWidth:0}}><div className="muted" style={{fontSize:12,marginBottom:7}}>{label}</div><PVAIdentifier value={value} label={label}/></div>)}</div>{(a.asset_type==='car'?!a.vin:!a.engine_number)&&<p className="muted" style={{fontSize:12,marginTop:9}}>فیلد خالی باید توسط مسئول وسیله در فرم اندروید ثبت و دوباره ارسال شود؛ مقدار خالی به معنی خطای نمایش نیست.</p>}</section>
  <section className="panel" style={{margin:0}}><h4>مشخصات کامل</h4><PVAFields a={a}/></section>
  <section className="panel" style={{margin:0}}><h4>تصاویر و مدارک ({pvaFa((a.photos||[]).length)})</h4><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(145px,1fr))',gap:10}}>{(a.photos||[]).map(p=><figure key={p.photo_key} style={{margin:0,border:'1px solid var(--line)',borderRadius:11,padding:7,background:'var(--card,#fff)',minWidth:0}}><img src={p.data_uri} alt={PVA_PHOTO_LABELS[p.photo_key]||p.photo_key} loading="lazy" style={{width:'100%',height:135,objectFit:'contain',background:'var(--soft,#f5f6f8)',borderRadius:7}}/><figcaption style={{fontSize:11,textAlign:'center',marginTop:6}}>{PVA_PHOTO_LABELS[p.photo_key]||p.photo_key}</figcaption></figure>)}{!(a.photos||[]).length&&<p className="muted">تصویری ثبت نشده است.</p>}</div></section>
  <section className="panel" style={{margin:0}}><h4>تاریخچه چک‌لیست</h4><PVAHistory history={a.checklist_history||[]}/></section>
</div>}
function PersonnelVehicleChecklistV2(){
  const [items,setItems]=useState([]),[detail,setDetail]=useState(null),[checks,setChecks]=useState({}),[note,setNote]=useState('');
  const [selectedIds,setSelectedIds]=useState([]);
  const [q,setQ]=useState(''),[status,setStatus]=useState('all'),[loading,setLoading]=useState(true),[detailLoading,setDetailLoading]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
  const detailRequest=useRef(0);
  const load=async()=>{setLoading(true);setError('');try{const result=await GET('/personnel-vehicle-assets.php?op=checklist-list',{ttl:0});setItems(result.items||[]);}catch(e){setError(e.message||'دریافت فهرست وسایل ناموفق بود.');}finally{setLoading(false);}};
  useEffect(()=>{load();},[]);
  const open=async asset=>{const request=++detailRequest.current;setDetail(null);setDetailLoading(true);setError('');setNotice('');try{const result=await GET('/personnel-vehicle-assets.php?op=detail&id='+encodeURIComponent(asset.id),{ttl:0});if(request!==detailRequest.current)return;const record=result.asset||asset;setDetail(record);const values={};(record.checks||[]).forEach(check=>{values[check.check_key]=Number(check.check_value)===1;});setChecks(values);setNote(record.checklist_note||'');}catch(e){if(request===detailRequest.current)setError(e.message||'دریافت جزئیات وسیله ناموفق بود.');}finally{if(request===detailRequest.current)setDetailLoading(false);}};
  const closeDetail=()=>{detailRequest.current++;setDetail(null);setDetailLoading(false);setError('');};
  const list=detail?.asset_type==='motorcycle'?PVA_MOTOR_CHECKS:PVA_CAR_CHECKS;
  const checkedCount=list.filter(([key])=>checks[key]!==undefined).length;
  const rejectedCount=list.filter(([key])=>checks[key]===false).length;
  const filtered=items.filter(a=>{const name=[a.first_name,a.last_name,pvaPlate(a),a.national_code].filter(Boolean).join(' ').toLowerCase();return name.includes(q.trim().toLowerCase())&&(status==='all'||(status==='car'?a.asset_type==='car':a.asset_type==='motorcycle'));});
  const exportVehicles=assets=>{try{
    if(!assets.length)throw new Error('ابتدا حداقل یک وسیله را انتخاب کنید.');
    if(typeof XLSX==='undefined')throw new Error('کتابخانه خروجی اکسل بارگذاری نشده است.');
    const columns=[['ردیف',(_,i)=>i+1],['نوع وسیله',a=>a.asset_type==='car'?'خودرو':'موتورسیکلت'],['پلاک',pvaPlate],['نام پرسنل',a=>`${a.first_name||''} ${a.last_name||''}`.trim()],['کد ملی',a=>String(a.national_code||'')],['سمت',a=>a.role_title||''],['وضعیت پرونده',a=>pvaStatus(a.status)],['سال ساخت',a=>a.model_year||''],['رنگ',a=>a.color||''],['نوع خودرو',a=>a.vehicle_type||''],['سیستم موتورسیکلت',a=>a.motorcycle_system||''],['کاربری موتورسیکلت',a=>a.motorcycle_usage||''],['نوع سوخت',a=>a.fuel_type||''],['شماره موتور',a=>a.engine_number||''],['شماره شاسی',a=>a.chassis_number||''],['VIN',a=>a.vin||''],['شماره گواهینامه',a=>a.license_number||''],['انقضای گواهینامه',a=>a.license_expiry_date||''],['شماره بیمه',a=>a.insurance_number||''],['شرکت بیمه',a=>a.insurance_company||''],['انقضای بیمه',a=>a.insurance_expiry_date||''],['شماره معاینه فنی',a=>a.technical_inspection_number||''],['انقضای معاینه فنی',a=>a.technical_inspection_expiry_date||''],['تعداد بررسی',a=>Number(a.checklist_count||0)],['آخرین نتیجه',a=>pvaStatus(a.last_result)],['آخرین بررسی‌کننده',a=>a.last_checker_name||''],['تاریخ آخرین بررسی',a=>a.checklist_last_at||''],['توضیحات',a=>a.checklist_note||'']];
    const headers=columns.map(([name])=>name);
    const ws=XLSX.utils.aoa_to_sheet([['سامانه خطیار | اطلاعات خودرو و موتورسیکلت'],[`تعداد پرونده: ${pvaFa(assets.length)} | تاریخ تهیه گزارش: ${new Date().toLocaleDateString('fa-IR')}`],[],headers,...assets.map((a,i)=>columns.map(([,get])=>get(a,i)))]);
    const last=XLSX.utils.encode_col(columns.length-1);
    ws['!merges']=[{s:{r:0,c:0},e:{r:0,c:columns.length-1}},{s:{r:1,c:0},e:{r:1,c:columns.length-1}}];
    ws['!cols']=columns.map(([name])=>({wch:name==='پلاک'?25:name==='نام پرسنل'||name==='توضیحات'?30:Math.max(15,name.length+5)}));
    ws['!rows']=[{hpt:37},{hpt:28},{hpt:10},{hpt:30}];ws['!autofilter']={ref:`A4:${last}${assets.length+4}`};ws['!views']=[{rightToLeft:true}];
    for(let row=0;row<assets.length+4;row++)for(let col=0;col<columns.length;col++){const cell=ws[XLSX.utils.encode_cell({r:row,c:col})];if(!cell)continue;cell.s={font:{name:'Vazirmatn',sz:row===0?17:11,bold:row===0||row===3,color:{rgb:row===0||row===3?'FFFFFF':'203348'}},fill:{fgColor:{rgb:row===0?'075C4A':row===3?'087B59':row%2?'F0F8F5':'FFFFFF'}},alignment:{horizontal:row<4?'center':'right',vertical:'center'}};}
    const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'وسایل نقلیه');wb.Workbook={Views:[{RTL:true}]};
    XLSX.writeFile(wb,`خطیار_وسایل_نقلیه_${assets.length}.xlsx`);
    setNotice(`خروجی اکسل ${pvaFa(assets.length)} پرونده آماده شد.`);
  }catch(e){setError(e.message||'ساخت خروجی اکسل ناموفق بود.');}};
  const toggleSelected=id=>setSelectedIds(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id]);
  const filteredIds=filtered.map(a=>a.id),allVisibleSelected=filteredIds.length>0&&filteredIds.every(id=>selectedIds.includes(id));
  const submit=async approved=>{if(!detail||saving)return;const missing=list.filter(([key])=>checks[key]===undefined);if(missing.length){setError('ابتدا وضعیت تمام موارد چک‌لیست را تعیین کنید.');return;}if(approved&&rejectedCount){setError('برای تأیید نهایی، تمام موارد باید تأیید شده باشند.');return;}setSaving(true);setError('');try{await SEND('POST','/personnel-vehicle-assets.php?op=checklist-verify',{asset_id:detail.id,approved,checks:Object.fromEntries(list.map(([key])=>[key,{value:checks[key],note:''}])),note});setNotice(approved?'وسیله با موفقیت تأیید شد.':'پرونده برای اصلاح برگشت داده شد.');closeDetail();await load();}catch(e){setError(e.message||'ثبت نتیجهٔ چک‌لیست ناموفق بود.');}finally{setSaving(false);}};
  return <div className="panel admin-workspace-page pva-checklist-page">
    <div className="pva-checklist-hero"><div><h3>بررسی چک‌لیست خودرو و موتورسیکلت</h3><p>مشخصات، مدارک و سوابق وسیله را ببینید و نتیجهٔ هر مورد را ثبت کنید.</p></div><div className="pva-checklist-count">{fa(items.length)} <small>پرونده</small></div></div>
    {notice&&<p className="pva-checklist-notice" role="status">{notice}</p>}
    {error&&<div className="workspace-inline-error" role="alert"><span>{error}</span>{!detail&&<button type="button" className="btn g" onClick={load}>تلاش دوباره</button>}</div>}
    {!detail&&!detailLoading?<>
      <div className="pva-checklist-filters"><label>جست‌وجوی پرونده<input className="input" type="search" placeholder="نام، پلاک یا کد ملی" value={q} onChange={e=>setQ(e.target.value)}/></label><label>نوع وسیله<select className="input" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">همهٔ وسایل</option><option value="car">خودروها</option><option value="motorcycle">موتورسیکلت‌ها</option></select></label><button className="btn g" type="button" disabled={loading} onClick={load}>بروزرسانی فهرست</button></div>
      <div className="pva-checklist-filters" style={{marginTop:8,alignItems:'center'}}><label style={{display:'flex',alignItems:'center',gap:8}}><input type="checkbox" checked={allVisibleSelected} disabled={!filteredIds.length} onChange={e=>setSelectedIds(prev=>e.target.checked?Array.from(new Set([...prev,...filteredIds])):prev.filter(id=>!filteredIds.includes(id)))}/>انتخاب همه نتایج فیلتر ({fa(filtered.length)})</label><button className="btn p" type="button" disabled={!filtered.length||loading} onClick={()=>exportVehicles(filtered)}>خروجی اکسل نتایج ({fa(filtered.length)})</button><button className="btn g" type="button" disabled={!selectedIds.length} onClick={()=>exportVehicles(items.filter(a=>selectedIds.includes(a.id)))}>خروجی انتخاب‌شده‌ها ({fa(selectedIds.length)})</button>{selectedIds.length>0&&<button className="btn g" type="button" onClick={()=>setSelectedIds([])}>لغو انتخاب</button>}</div>
      {loading?<p className="pva-checklist-empty" role="status">در حال دریافت پرونده‌ها…</p>:<div className="pva-checklist-list">{filtered.map(asset=><div key={asset.id} className="pva-checklist-item" style={{display:'flex',alignItems:'center',gap:12,flexWrap:'wrap'}}><input type="checkbox" aria-label={'انتخاب '+pvaPlate(asset)} checked={selectedIds.includes(asset.id)} onChange={()=>toggleSelected(asset.id)}/><button type="button" onClick={()=>open(asset)} style={{flex:1,minWidth:190,display:'flex',alignItems:'center',gap:12,justifyContent:'space-between',flexWrap:'wrap',border:0,background:'transparent',textAlign:'right',cursor:'pointer',color:'inherit'}}><div style={{display:'grid',gap:6}}><PVAPlate asset={asset}/><span>{asset.first_name} {asset.last_name}</span></div><div style={{display:'grid',gap:5}}><span className="pva-checklist-chip">{asset.asset_type==='car'?'خودرو':'موتورسیکلت'}</span><small>{pvaStatus(asset.status)} · {asset.checklist_count?fa(asset.checklist_count)+' بررسی':'بدون سابقه'}</small></div></button><button type="button" className="btn g" onClick={()=>exportVehicles([asset])} aria-label={'خروجی اکسل '+pvaPlate(asset)}>اکسل</button></div>)}{!filtered.length&&<div className="pva-checklist-empty">{items.length?'پرونده‌ای مطابق جست‌وجوی شما یافت نشد.':'هنوز وسیله‌ای برای بررسی ثبت نشده است.'}</div>}</div>}
    </>:detailLoading?<div className="pva-checklist-empty" role="status">در حال دریافت جزئیات و مدارک وسیله…</div>:<>
      <div className="pva-checklist-detail-head"><button className="btn g" onClick={closeDetail}>بازگشت به فهرست</button><div style={{display:'grid',gap:8}}><PVAPlate asset={detail}/><p>{detail.first_name} {detail.last_name} · {pvaStatus(detail.status)}</p></div><button className="btn g" type="button" onClick={()=>exportVehicles([detail])}>خروجی اکسل این وسیله</button></div>
      <section className="pva-checklist-section"><h4>مشخصات و مالک وسیله</h4><PVAFields a={detail}/></section>
      <section className="pva-checklist-section"><h4>تصاویر و مدارک</h4><div className="pva-checklist-photos">{(detail.photos||[]).map(photo=><figure key={photo.photo_key}><img src={photo.data_uri} alt={'مدرک '+photo.photo_key} loading="lazy"/><figcaption>{photo.photo_key}</figcaption></figure>)}{!(detail.photos||[]).length&&<p className="muted">مدرکی ثبت نشده است.</p>}</div></section>
      <section className="pva-checklist-section"><h4>سوابق بررسی</h4><PVAHistory history={detail.checklist_history||[]}/></section>
      <section className="pva-checklist-section"><div className="pva-checklist-progress"><h4>ارزیابی چک‌لیست</h4><span>{fa(checkedCount)} از {fa(list.length)} مورد تعیین تکلیف شده</span></div><div className="pva-checklist-rows">{list.map(([key,title])=><div className="pva-checklist-row" key={key}><strong>{title}</strong><div role="group" aria-label={title}><button type="button" aria-pressed={checks[key]===true} className={'btn '+(checks[key]===true?'p':'g')} disabled={saving} onClick={()=>setChecks(current=>({...current,[key]:true}))}>تأیید</button><button type="button" aria-pressed={checks[key]===false} className={'btn '+(checks[key]===false?'d':'g')} disabled={saving} onClick={()=>setChecks(current=>({...current,[key]:false}))}>رد</button></div></div>)}</div><label className="pva-checklist-note">توضیحات بررسی<textarea className="input" rows="3" value={note} onChange={e=>setNote(e.target.value)} placeholder="در صورت نیاز، علت رد یا توضیحات تکمیلی را بنویسید…"/></label><div className="pva-checklist-actions"><button className="btn d" disabled={saving||checkedCount!==list.length} onClick={()=>submit(false)}>{saving?'در حال ثبت…':'بازگشت برای اصلاح'}</button><button className="btn p" disabled={saving||checkedCount!==list.length||rejectedCount>0} onClick={()=>submit(true)}>{saving?'در حال ثبت…':'تأیید نهایی وسیله'}</button></div></section>
    </>}
  </div>;
}

/* SCHOOL SERVICE INLINE MODULE: bundled into the canonical panel; API endpoints unchanged. */
console.log('SCHOOL SERVICE ADMIN BUILD: 2026-10-05-v245');
(()=>{const S={token:null,root:null,ready:false,access:null};const css=document.createElement('style');css.textContent='.ssv-btn{display:flex;align-items:center;gap:8px;width:100%;padding:10px 12px;margin:4px 0;border:0;border-radius:10px;background:transparent;color:inherit;font:600 13px Vazirmatn,Tahoma;cursor:pointer;text-align:right;direction:rtl}.ssv-btn:hover{background:#eef5f2}.ssv-page-host{width:100%;box-sizing:border-box;background:#f6f8fb;overflow:visible;padding:16px;direction:rtl}.ssv-inline-page{width:100%;min-height:100%;box-sizing:border-box}.ssv-inline-page .ssv-box{width:100%;max-width:none;height:auto;min-height:calc(100vh - 100px);border-radius:14px;box-shadow:none}.ssv-inline-page .ssv-body{overflow:visible}.ssv-map-wrap{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(360px,1fr);gap:12px;align-items:stretch;margin-bottom:12px}.ssv-map{height:520px;min-height:420px;border-radius:16px;overflow:hidden;border:1px solid #dfe5eb;background:#eef3f6}.ssv-map-info{border:1px solid #e4e8ee;border-radius:14px;background:#fff;padding:12px;overflow:auto;max-height:520px}.ssv-school-pick{display:block;width:100%;padding:9px;border:1px solid #e4e8ee;border-radius:10px;background:#fff;margin-bottom:7px;cursor:pointer;text-align:right;direction:rtl;font-family:Vazirmatn,Tahoma}.ssv-school-pick:hover{border-color:#0d7a5f;background:#f1faf6}.ssv-map-legend{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px;font-size:11px}.ssv-map-stat{padding:8px 10px;border:1px solid #e4e8ee;border-radius:10px;background:#f8fafb}.ssv-map-empty{display:flex;align-items:center;justify-content:center;height:100%;color:#7a8694;font-family:Vazirmatn,Tahoma}.ssv-box{width:min(1180px,96vw);height:min(820px,92vh);background:#fff;border-radius:18px;box-shadow:0 20px 70px rgba(0,0,0,.25);display:flex;flex-direction:column;overflow:hidden;font-family:Vazirmatn,Tahoma}.ssv-head{padding:14px 18px;background:#0d7a5f;color:#fff;display:flex;align-items:center;justify-content:space-between}.ssv-tabs{display:flex;gap:6px;padding:10px;background:#f4f6f8;flex-wrap:wrap}.ssv-tabs button{border:1px solid #dce2e8;background:#fff;border-radius:10px;padding:8px 12px;font-family:inherit;cursor:pointer}.ssv-tabs button.on{background:#0d7a5f;color:#fff}.ssv-body{padding:14px;overflow:auto}.ssv-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.ssv-card{border:1px solid #e4e8ee;border-radius:14px;padding:12px;background:#fff}.ssv-input{width:100%;box-sizing:border-box;border:1px solid #d9e0e7;border-radius:10px;padding:9px;font-family:inherit}.ssv-table{width:100%;border-collapse:collapse;font-size:12px}.ssv-table th,.ssv-table td{border-bottom:1px solid #edf0f3;padding:8px;text-align:right;vertical-align:top}.ssv-table th{background:#f8fafb}.ssv-form-modal{position:fixed;inset:0;background:rgba(15,23,42,.48);z-index:100000;display:flex;align-items:center;justify-content:center;padding:20px}.ssv-form-box{width:min(720px,96vw);max-height:90vh;background:#fff;border-radius:18px;box-shadow:0 20px 60px rgba(0,0,0,.2);overflow:hidden}.ssv-form-head{display:flex;align-items:center;justify-content:space-between;background:#0d7a5f;color:#fff;padding:13px 16px}.ssv-form-body{padding:16px;overflow:auto}.ssv-form-foot{display:flex;gap:8px;justify-content:flex-start;padding:12px 16px;border-top:1px solid #edf0f3}.ssv-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.ssv-form-grid label{display:flex;flex-direction:column;gap:5px;font-size:12px}.ssv-form-foot button{border:0;border-radius:10px;padding:9px 16px;background:#0d7a5f;color:#fff;font-family:inherit;cursor:pointer}.ssv-form-foot button.alt{background:#eef2f5;color:#263238}.ssv-close{border:0;background:rgba(255,255,255,.15);color:#fff;border-radius:8px;padding:7px 11px;cursor:pointer}.ssv-actions{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.ssv-actions button{border:0;border-radius:10px;padding:9px 13px;background:#0d7a5f;color:#fff;font-family:inherit;cursor:pointer}.ssv-actions button.alt{background:#eef2f5;color:#263238}.ssv-pager{display:flex;align-items:center;justify-content:center;gap:12px;padding:12px}.ssv-pager button{border:0;border-radius:9px;padding:7px 13px;background:#eef2f5;color:#263238;cursor:pointer}.ssv-pager button:disabled{opacity:.45;cursor:not-allowed}.ssv-chip{display:inline-flex;align-items:center;gap:4px;padding:7px 10px;border:1px solid #e2e7ec;border-radius:18px;margin:4px;background:#f8fafb}.ssv-chip button{border:0;background:transparent;color:#9a3b3b;cursor:pointer}.ssv-msg{padding:10px;border-radius:10px;background:#f7faf8;margin:8px 0}.ssv-file{display:none}.ssv-row-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.ssv-row-btn{border:1px solid #dce2e8;background:#fff;color:#344054;border-radius:8px;padding:6px 10px;font:600 11px Vazirmatn,Tahoma;cursor:pointer;line-height:1.4}.ssv-row-btn:hover{background:#f4f8f6;border-color:#0d7a5f;color:#0d7a5f}.ssv-row-btn.primary{background:#0d7a5f;border-color:#0d7a5f;color:#fff}.ssv-row-btn.danger{color:#b42318;border-color:#f0c9c5}.ssv-row-btn.danger:hover{background:#fff4f2;border-color:#d92d20;color:#b42318}.ssv-detail-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.ssv-detail-item{padding:10px;border:1px solid #edf0f3;border-radius:10px;background:#fafbfc}.ssv-detail-item small{display:block;color:#667085;font-size:10px;margin-bottom:4px}.ssv-detail-item b{font-size:12px}@media(max-width:700px){.ssv-detail-grid{grid-template-columns:1fr}}@media(max-width:800px){.ssv-grid{grid-template-columns:1fr}.ssv-box{height:96vh}}';document.head.appendChild(css);css.textContent+=`.ssv-dash{display:flex;flex-direction:column;gap:14px}.ssv-dash-head{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:16px 18px;border:1px solid #e3e8ee;border-radius:16px;background:linear-gradient(135deg,#0d7a5f,#126e8f);color:#fff}.ssv-dash-head h2{margin:0;font-size:19px}.ssv-dash-head p{margin:5px 0 0;opacity:.85;font-size:11px}.ssv-dash-refresh{border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.12);color:#fff;border-radius:10px;padding:9px 13px;font-family:inherit;cursor:pointer}.ssv-kpis{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}.ssv-kpi{border:1px solid #e4e8ee;border-radius:14px;background:#fff;padding:14px;box-shadow:0 2px 8px rgba(15,23,42,.04)}.ssv-kpi small{display:block;color:#778395;font-size:11px}.ssv-kpi strong{display:block;font-size:25px;margin-top:6px}.ssv-kpi span{display:block;color:#0d7a5f;font-size:10px;margin-top:4px}.ssv-chart-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.ssv-chart-card{border:1px solid #e4e8ee;border-radius:14px;background:#fff;padding:14px;min-width:0}.ssv-chart-card h3{margin:0 0 12px;font-size:13px}.ssv-bars{display:flex;flex-direction:column;gap:8px}.ssv-bar-row{display:grid;grid-template-columns:minmax(100px,1fr) 2fr 42px;align-items:center;gap:8px;font-size:11px}.ssv-bar-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ssv-bar-track{height:9px;background:#edf1f4;border-radius:99px;overflow:hidden}.ssv-bar-fill{height:100%;background:#0d7a5f;border-radius:99px}.ssv-bar-value{text-align:left;font-weight:700}.ssv-trend{display:flex;align-items:flex-end;gap:6px;height:180px;padding:10px 4px 4px;border-bottom:1px solid #edf0f3;overflow-x:auto;min-width:0}.ssv-trend-col{flex:0 0 24px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:6px}.ssv-trend-bar{width:min(42px,70%);min-height:3px;background:#126e8f;border-radius:7px 7px 2px 2px}.ssv-trend-col small{font-size:9px;color:#7b8794}.ssv-trend-col b{font-size:10px}.ssv-donut-wrap{display:flex;align-items:center;justify-content:center;gap:20px;min-height:180px}.ssv-donut{width:142px;height:142px;border-radius:50%;position:relative}.ssv-donut:after{content:"";position:absolute;inset:28px;border-radius:50%;background:#fff}.ssv-legend{display:flex;flex-direction:column;gap:8px;font-size:11px}.ssv-legend i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-left:6px}.ssv-empty-chart{padding:40px 10px;text-align:center;color:#8a95a3;font-size:12px}@media(max-width:1050px){.ssv-kpis{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:800px){.ssv-chart-grid{grid-template-columns:1fr}.ssv-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.ssv-dash-head{align-items:flex-start;flex-direction:column}}`;

function capture(){const old=window.fetch;if(window.__ssvFetch)return;window.__ssvFetch=true;window.fetch=function(input,init){try{const h=init&&init.headers;if(h){if(h instanceof Headers)S.token=h.get('Authorization')||S.token;else S.token=h.Authorization||h.authorization||S.token}}catch(_){}return old.apply(this,arguments)}}capture();
function bootstrapAuthToken(){try{if(S.token)return;const keys=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i)||'';if(/token|access|auth/i.test(k))keys.push(k)}for(const k of keys){const v=localStorage.getItem(k);if(!v)continue;try{const j=JSON.parse(v);const t=j?.access||j?.access_token||j?.token||j?.data?.access||j?.data?.token;if(t){S.token=String(t).startsWith('Bearer ')?String(t):'Bearer '+t;return}}catch(_){}if(/^Bearer\s+/i.test(v)||v.length>20){S.token=/^Bearer\s+/i.test(v)?v:'Bearer '+v;return}}}catch(_){}}
async function api(path,opt={}){bootstrapAuthToken();const h=Object.assign({},opt.headers||{});if(S.token)h.Authorization=S.token;const req=Object.assign({},opt,{headers:h,cache:'no-store',credentials:'include'});if(req.body&&typeof req.body==='object'&&!(req.body instanceof FormData)&&!(req.body instanceof Blob)&&!(req.body instanceof URLSearchParams)&&!(req.body instanceof ArrayBuffer)){req.body=JSON.stringify(req.body);if(!Object.keys(h).some(k=>k.toLowerCase()==='content-type'))h['Content-Type']='application/json';}const r=await fetch(path,req);const t=await r.text();let d={};try{d=t?JSON.parse(t):{}}catch(_){throw Error('پاسخ نامعتبر از سرور')};if(!r.ok)throw Error(d.error||'خطای سرور');return d}
function esc(v){return String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))}


function ssvShowInspection(id){
 api('/api/school-service/inspections/'+id).then(r=>{
  const violations=(r.violations||[]).filter(v=>!isCertificateViolation(v.title||v)).map(v=>typeof v==='string'?v:v.title).filter(Boolean);
  const photos=(r.photos||[]).filter(p=>p&&p.file_path);
  const html='<div class="ssv-detail-grid">'+
   '<div class="ssv-detail-item"><small>بازرس ثبت‌کننده</small><b>'+esc(r.inspector_name||'نامشخص')+'</b><div style="font-size:10px;color:#667085;margin-top:3px">'+esc(r.inspector_role||'')+'</div></div>'+
   '<div class="ssv-detail-item"><small>تاریخ و ساعت بازدید</small><b>'+ssvJalaliDate(r.violation_date)+' '+esc(r.violation_time||'')+'</b></div>'+
   '<div class="ssv-detail-item"><small>ناحیه آموزشی</small><b>'+esc(r.educational_district||'نامشخص')+'</b></div>'+
   '<div class="ssv-detail-item"><small>مدرسه</small><b>'+esc(r.school_name||'نامشخص')+'</b></div>'+
   '<div class="ssv-detail-item"><small>شرکت مجری</small><b>'+esc(r.company_name||'نامشخص')+'</b></div>'+
   '<div class="ssv-detail-item"><small>پلاک</small><b>'+ssvIranPlate(r)+'</b></div>'+
   '<div class="ssv-detail-item"><small>نوع و رنگ خودرو</small><b>'+esc((r.vehicle_type||'—')+' / '+(r.vehicle_color||'—'))+'</b></div>'+
   '<div class="ssv-detail-item"><small>راننده / گواهی</small><b>'+esc((r.driver_gender||'—')+' / '+(r.certificate_status||'—'))+'</b></div>'+
   '<div class="ssv-detail-item"><small>سرنشین جلو / عقب / مجموع</small><b>'+ssvFa(r.passenger_front_count)+' / '+ssvFa(r.passenger_rear_count)+' / '+ssvFa(r.passenger_count)+'</b></div>'+
   '<div class="ssv-detail-item"><small>تخلفات ثبت‌شده</small><b>'+esc(violations.join('، ')||'بدون مورد ثبت‌شده')+'</b></div>'+
   '<div class="ssv-detail-item" style="grid-column:1/-1"><small>محل بازدید</small><b>'+esc(r.location_text||'نامشخص')+'</b></div>'+
   '<div class="ssv-detail-item" style="grid-column:1/-1"><small>توضیحات</small><b>'+esc(r.description||'—')+'</b></div>'+
   '</div>'+
   (photos.length?'<div style="margin-top:14px"><h4 style="margin:0 0 8px">تصاویر بازدید و بازرسی</h4><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px">'+photos.map((p,i)=>'<figure style="margin:0;border:1px solid #e4e8ee;border-radius:12px;overflow:hidden;background:#f8fafb"><img src="'+esc(p.file_path)+'" alt="تصویر بازدید '+(i+1)+'" style="display:block;width:100%;max-height:360px;object-fit:contain;background:#f2f4f7" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'block\'"><figcaption style="display:none;padding:12px;color:#b42318;font-size:11px">تصویر از مسیر ذخیره‌شده قابل بارگذاری نیست.</figcaption></figure>').join('')+'</div></div>':'<div class="ssv-msg" style="margin-top:14px">برای این بازدید تصویری ثبت نشده است.</div>');
  ssvModal('جزئیات کامل بازدید و بازرسی',html,async()=>true);
  const modal=document.querySelector('.ssv-form-modal');if(modal){modal.querySelector('.ssv-submit').textContent='بستن';modal.querySelector('.ssv-cancel').style.display='none';}
 }).catch(e=>alert(e.message||'جزئیات بازدید دریافت نشد.'));
}
function isCertificateViolation(v){
 const s=String(v??'').replace(/[\u200c\u200f]/g,' ').replace(/\s+/g,' ').trim();
 return /گواهی\s*صلاحیت|صلاحیت\s*معتبر|داشتن\s*یا\s*نداشتن/.test(s);
}

function ssvModal(title,html,onSave){const m=document.createElement('div');m.className='ssv-form-modal';m.innerHTML='<div class="ssv-form-box"><div class="ssv-form-head"><b>'+esc(title)+'</b><button type="button" class="ssv-close">بستن</button></div><div class="ssv-form-body">'+html+'</div><div class="ssv-form-foot"><button type="button" class="ssv-cancel alt">انصراف</button><button type="button" class="ssv-submit">ذخیره</button></div></div>';document.body.appendChild(m);const close=()=>m.remove();m.querySelector('.ssv-close').onclick=close;m.querySelector('.ssv-cancel').onclick=close;m.querySelector('.ssv-submit').onclick=async()=>{const ok=await onSave(m);if(ok!==false)close()};return m}
function ssvConfirm(title,body,onYes){const m=document.createElement('div');m.className='ssv-form-modal';m.innerHTML='<div class="ssv-form-box"><div class="ssv-form-head"><b>'+esc(title)+'</b><button type="button" class="ssv-close">بستن</button></div><div class="ssv-form-body"><div class="ssv-msg">'+body+'</div></div><div class="ssv-form-foot"><button type="button" class="ssv-cancel alt">بازگشت</button><button type="button" class="ssv-submit">تأیید</button></div></div>';document.body.appendChild(m);const close=()=>m.remove();m.querySelector('.ssv-close').onclick=close;m.querySelector('.ssv-cancel').onclick=close;m.querySelector('.ssv-submit').onclick=async()=>{m.querySelector('.ssv-submit').disabled=true;try{await onYes();close()}catch(e){alert(e.message);m.querySelector('.ssv-submit').disabled=false}};return m}
function districtKey(v){
 const s=String(v??'').trim()
  .replace(/[٠-٩]/g,ch=>'0123456789'['٠١٢٣٤٥٦٧٨٩'.indexOf(ch)])
  .replace(/[۰-۹]/g,ch=>'0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(ch)])
  .replace(/^(ناحیه|منطقه)[\\s\\u200c\\u200f]*/,'')
  .replace(/[\\s\\u200c\\u200f]+/g,'');
 return s;
}
async function ssvEntityForm(kind,row,load){
 const r=row||{},isCompany=kind==='companies';let companies=[],districts=[];
 if(!isCompany){
  try{
   const [cr,mr]=await Promise.all([api('/api/school-service/companies?limit=200'),api('/api/school-service/meta')]);
   companies=cr.items||[];districts=mr.districts||[];
  }catch(e){alert('فهرست شرکت‌ها یا نواحی دریافت نشد: '+e.message);return}
 }
 const selectedCompany=Number(r.company_id||0);
 const selectedDistrict=districts.find(x=>districtKey(x)===districtKey(r.educational_district));
 const districtValue=selectedDistrict!==undefined?String(selectedDistrict):'';
 const html=isCompany
 ?'<div class="ssv-form-grid"><label>نام شرکت<input id="ef-name" class="ssv-input" value="'+esc(r.name||'')+'"></label><label>نام مدیرعامل<input id="ef-manager" class="ssv-input" value="'+esc(r.manager_name||'')+'"></label><label>موبایل مدیرعامل<input id="ef-manager-mobile" class="ssv-input" inputmode="tel" value="'+esc(r.manager_mobile||'')+'"></label><label>تلفن ثابت<input id="ef-landline" class="ssv-input" inputmode="tel" value="'+esc(r.landline_phone||r.phone||'')+'"></label><label>آدرس<input id="ef-address" class="ssv-input" value="'+esc(r.address||'')+'"></label><label>عرض جغرافیایی<input id="ef-lat" class="ssv-input" inputmode="decimal" value="'+esc(r.latitude??'')+'"></label><label>طول جغرافیایی<input id="ef-lng" class="ssv-input" inputmode="decimal" value="'+esc(r.longitude??'')+'"></label><label>مدارس ثبت‌شده<input id="ef-registered-schools" class="ssv-input" type="number" min="0" value="'+esc(r.registered_school_count??0)+'"></label><label>تعداد نمایندگان<input id="ef-representatives" class="ssv-input" type="number" min="0" value="'+esc(r.representative_count??0)+'"></label><label>وضعیت<select id="ef-status" class="ssv-input"><option '+((r.status||'فعال')==='فعال'?'selected':'')+'>فعال</option><option '+((r.status||'فعال')==='تعلیق'?'selected':'')+'>تعلیق</option><option '+((r.status||'فعال')==='غیرفعال'?'selected':'')+'>غیرفعال</option></select></label><label>تکمیل پروفایل<select id="ef-profile" class="ssv-input"><option value="1" '+(Number(r.profile_complete)?'selected':'')+'>تکمیل</option><option value="0" '+(!Number(r.profile_complete)?'selected':'')+'>ناقص</option></select></label></div>'
 :'<div class="ssv-form-grid"><label>نام مدرسه<input id="ef-name" class="ssv-input" value="'+esc(r.name||'')+'"></label><label>کد مدرسه<input id="ef-code" class="ssv-input" value="'+esc(r.code||'')+'"></label><label>ناحیه آموزشی<select id="ef-district" class="ssv-input"><option value="">انتخاب کنید</option>'+districts.map(x=>'<option value="'+esc(x)+'" '+(String(x)===districtValue?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label><label>نوع مدرسه<select id="ef-gender" class="ssv-input"><option '+((r.gender||'نامشخص')==='دخترانه'?'selected':'')+'>دخترانه</option><option '+((r.gender||'نامشخص')==='پسرانه'?'selected':'')+'>پسرانه</option><option '+((r.gender||'نامشخص')==='نامشخص'?'selected':'')+'>نامشخص</option></select></label><label>شرکت مجری سرویس<select id="ef-company" class="ssv-input"><option value="0">نامشخص</option>'+companies.map(x=>'<option value="'+x.id+'" '+(selectedCompany===Number(x.id)?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select></label><label>آدرس<input id="ef-address" class="ssv-input" value="'+esc(r.address||'')+'"></label></div>';
 return ssvModal(isCompany?(r.id?'ویرایش شرکت':'افزودن شرکت'):(r.id?'ویرایش مدرسه':'افزودن مدرسه'),html,async m=>{
  const body=isCompany
   ?{name:m.querySelector('#ef-name').value,manager_name:m.querySelector('#ef-manager').value,manager_mobile:m.querySelector('#ef-manager-mobile').value,landline_phone:m.querySelector('#ef-landline').value,phone:m.querySelector('#ef-landline').value,address:m.querySelector('#ef-address').value,latitude:m.querySelector('#ef-lat').value,longitude:m.querySelector('#ef-lng').value,registered_school_count:m.querySelector('#ef-registered-schools').value,representative_count:m.querySelector('#ef-representatives').value,status:m.querySelector('#ef-status').value,profile_complete:m.querySelector('#ef-profile').value==='1'}
   :{name:m.querySelector('#ef-name').value,code:m.querySelector('#ef-code').value,educational_district:m.querySelector('#ef-district').value,gender:m.querySelector('#ef-gender').value,company_id:m.querySelector('#ef-company').value||null,address:m.querySelector('#ef-address').value,latitude:m.querySelector('#ef-lat')?.value||null,longitude:m.querySelector('#ef-lng')?.value||null};
  try{await api('/api/school-service/'+kind+(r.id?'/'+r.id:''),{method:r.id?'PUT':'POST',body});await load();return true}catch(e){alert(e.message);return false}
 })
}
function resolveSchoolPageHost(target){
if(target&&target.nodeType===1)return {host:target,owned:false};
const sels=['main','.main-content','.content','.page-content','[role="main"]'];
for(const sel of sels){const el=document.querySelector(sel);if(el&&el.getBoundingClientRect().width>500)return {host:el,owned:false}}
const host=document.createElement('div');host.className='ssv-page-host';
const root=document.querySelector('#root')||document.body;root.appendChild(host);
return {host,owned:true}
}
function mountSchoolMap(container,rows){
if(S.schoolMap&&S.schoolMap.remove){try{S.schoolMap.remove()}catch(_){}}
container.innerHTML='<div class="ssv-map-wrap"><div id="ssv-school-map" class="ssv-map"></div><div class="ssv-map-info"><b>موقعیت مدارس</b><div id="ssv-school-points" style="margin-top:10px"></div></div></div>';
const mapEl=container.querySelector('#ssv-school-map');if(!window.L){mapEl.innerHTML='<div class="ssv-map-empty">کتابخانه نقشه در دسترس نیست.</div>';return}
const map=L.map(mapEl,{zoomControl:true,attributionControl:true}).setView([36.2972,59.6067],11);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);S.schoolMap=map;
const list=container.querySelector('#ssv-school-points'),bounds=[];let count=0;
(rows||[]).forEach(r=>{const lat=Number(r.latitude),lng=Number(r.longitude);if(!Number.isFinite(lat)||!Number.isFinite(lng))return;count++;bounds.push([lat,lng]);const marker=L.marker([lat,lng]).addTo(map);const company=esc(r.company_names||'نامشخص');marker.bindPopup('<div dir="rtl" style="font-family:Vazirmatn,Tahoma;min-width:220px"><b>'+esc(r.name||'مدرسه')+'</b><div>ناحیه: '+esc(r.educational_district||'نامشخص')+'</div><div>نوع: '+esc(r.gender||'نامشخص')+'</div><div>شرکت مجری: '+company+'</div><div>آدرس: '+esc(r.address||'ثبت نشده')+'</div></div>');const btn=document.createElement('button');btn.type='button';btn.className='ssv-school-pick';btn.innerHTML='<b>'+esc(r.name||'مدرسه')+'</b><div style="font-size:11px;color:#667085;margin-top:3px">'+esc(r.educational_district||'')+' • '+company+'</div>';btn.onclick=()=>{map.setView([lat,lng],17);marker.openPopup()};list.appendChild(btn)});
if(!count)list.innerHTML='<div class="ssv-msg">برای مدارس فعلی مختصات جغرافیایی ثبت نشده است.</div>';else if(bounds.length===1)map.setView(bounds[0],16);else map.fitBounds(bounds,{padding:[25,25],maxZoom:16});
setTimeout(()=>map.invalidateSize(),250);
}
function ssvShowSchoolHistory(schoolId,trigger){
 const id=Number(schoolId||0);if(!id)return;
 if(trigger)trigger.disabled=true;
 api('/api/school-service/schools/'+id+'/inspections').then(data=>{
  const items=data.items||[];
  const html=items.length?'<div style="display:grid;gap:8px">'+items.map(r=>'<div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:10px;border:1px solid #e4e8ee;border-radius:10px"><div><b>'+esc((r.violation_date||'بدون تاریخ')+' '+(r.violation_time||''))+'</b><div style="font-size:11px;color:#667085;margin-top:4px">پلاک: '+esc(r.plate||'نامشخص')+' · بازرس: '+esc(r.inspector_name||'نامشخص')+'</div><div style="font-size:11px;color:#667085;margin-top:3px">تخلفات: '+esc((r.violations||[]).join('، ')||'بدون تخلف ثبت‌شده')+'</div></div><button type="button" class="ssv-row-btn primary" data-map-history-detail="'+r.id+'">جزئیات</button></div>').join('')+'</div>':'<div class="ssv-msg">برای این مدرسه سابقهٔ بازدیدی ثبت نشده است.</div>';
  const modal=ssvModal('سوابق بازدید مدرسه — '+(data.school?.name||''),html,async()=>true);
  modal.querySelector('.ssv-submit').textContent='بستن';
  modal.querySelector('.ssv-cancel').style.display='none';
  modal.querySelectorAll('[data-map-history-detail]').forEach(btn=>btn.onclick=()=>{const inspectionId=btn.dataset.mapHistoryDetail;modal.remove();ssvShowInspection(inspectionId)});
 }).catch(err=>alert(err.message||'دریافت سوابق بازدید مدرسه ناموفق بود.')).finally(()=>{if(trigger&&trigger.isConnected)trigger.disabled=false});
}
function mountInspectionMap(container,rows,districtBoundaries){
 if(!container||!container.isConnected)return;
 if(S.schoolInspectionMap&&S.schoolInspectionMap.remove){try{S.schoolInspectionMap.remove()}catch(_){}}
 container.innerHTML='<div class="ssv-map-wrap"><div><div class="ssv-map-legend"><span class="ssv-map-stat">مدارس دارای بازدید: '+ssvFa((rows||[]).length)+'</span><span class="ssv-map-stat">مرز ۸ ناحیه آموزش‌وپرورش</span></div><div id="ssv-inspection-map" class="ssv-map"></div></div><div class="ssv-map-info"><b>مدارس بازدیدشده</b><div id="ssv-inspection-points" style="margin-top:10px"></div></div></div>';
 const mapEl=container.querySelector('#ssv-inspection-map');if(!mapEl)return;if(!window.L){mapEl.innerHTML='<div class="ssv-map-empty">کتابخانه نقشه در دسترس نیست.</div>';return}
 const map=L.map(mapEl,{zoomControl:true,attributionControl:true}).setView([36.2972,59.6067],11);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);S.schoolInspectionMap=map;
 const list=container.querySelector('#ssv-inspection-points');if(!list){try{map.remove()}catch(_){}if(S.schoolInspectionMap===map)S.schoolInspectionMap=null;return}const bounds=[];
 (districtBoundaries||[]).forEach(d=>{
   const pts=(d.points||[]).map(p=>[Number(p?.[0]),Number(p?.[1])]).filter(p=>Number.isFinite(p[0])&&Number.isFinite(p[1]));
   if(pts.length<3)return;
   const poly=L.polygon(pts,{color:'#126e8f',weight:2,fillColor:'#126e8f',fillOpacity:.07});
   poly.addTo(map).bindTooltip(String(d.title||'ناحیه'),{permanent:true,direction:'center',className:'ssv-district-label',opacity:.9});
   pts.forEach(p=>bounds.push(p));
 });
 (rows||[]).forEach(r=>{const lat=Number(r.latitude),lng=Number(r.longitude);if(!Number.isFinite(lat)||!Number.isFinite(lng))return;bounds.push([lat,lng]);const marker=L.marker([lat,lng]).addTo(map);
  const popup='<div dir="rtl" style="font-family:Vazirmatn,Tahoma;min-width:230px"><b>'+esc(r.name||'مدرسه')+'</b><div>ناحیه: '+esc(r.educational_district||'نامشخص')+'</div><div>تعداد بازدید: '+ssvFa(r.inspection_count)+'</div><div>آخرین بازرس: '+esc(r.last_inspector||'نامشخص')+'</div><div>آخرین بازدید: '+esc(r.last_inspection_at||'نامشخص')+'</div><button type="button" class="ssv-row-btn primary" style="margin-top:8px" data-map-inspection-school="'+r.id+'">سوابق بازدید</button></div>';
  marker.bindPopup(popup,{closeButton:true,autoClose:false,closeOnClick:false});marker.on('popupopen',ev=>{const popupEl=ev.popup.getElement();const historyBtn=popupEl?.querySelector('[data-map-inspection-school]');if(!historyBtn||historyBtn.dataset.historyBound==='1')return;historyBtn.dataset.historyBound='1';historyBtn.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();if(window.L&&L.DomEvent){L.DomEvent.preventDefault(event);L.DomEvent.stopPropagation(event)}ssvShowSchoolHistory(historyBtn.getAttribute('data-map-inspection-school'),historyBtn)})});const btn=document.createElement('button');btn.type='button';btn.className='ssv-school-pick';btn.innerHTML='<b>'+esc(r.name||'مدرسه')+'</b><div style="font-size:11px;color:#667085;margin-top:3px">'+esc(r.educational_district||'')+' • '+ssvFa(r.inspection_count)+' بازدید</div>';btn.onclick=()=>{map.setView([lat,lng],17);marker.openPopup()};list.appendChild(btn);
 });
 if(!bounds.length)map.setView([36.2972,59.6067],11);else map.fitBounds(bounds,{padding:[25,25],maxZoom:12});
 if(!(rows||[]).some(r=>Number.isFinite(Number(r.latitude))&&Number.isFinite(Number(r.longitude))))list.innerHTML='<div class="ssv-msg">مرز نواحی نمایش داده شد؛ هنوز مدرسه بازدیدشده‌ای با مختصات جغرافیایی ثبت‌شده وجود ندارد.</div>';
 setTimeout(()=>map.invalidateSize(),250);
}
function ssvFa(n){return new Intl.NumberFormat('fa-IR').format(Number(n)||0)}
function ssvJalaliDate(value){
  if(!value)return '—';
  const raw=String(value).trim();
  if(/^1[34]\d\d[/-]\d{1,2}[/-]\d{1,2}/.test(raw))return raw.slice(0,10).replace(/-/g,'/').replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
  const timestamp=/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(raw)?raw.replace(' ','T')+'+03:30':raw;
  const date=new Date(timestamp);
  return Number.isNaN(date.getTime())?'—':new Intl.DateTimeFormat('fa-IR-u-ca-persian',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
}
function ssvIranPlate(row){
  const digits=v=>esc(String(v??'').replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[Number(d)]));
  const two=digits(row.plate_two),three=digits(row.plate_three),region=digits(row.plate_region_code),letter=esc(row.plate_letter||'');
  if(!two||!three||!region)return '<span class="ssv-muted">پلاک نامشخص</span>';
  return '<span class="ssv-iran-plate" role="img" aria-label="پلاک '+two+' '+letter+' '+three+' ایران '+region+'"><span class="ssv-iran-band"><span class="ssv-flag-colors"></span><small>I.R.</small></span><span class="ssv-iran-two">'+two+'</span><span class="ssv-iran-letter">'+letter+'</span><span class="ssv-iran-three">'+three+'</span><span class="ssv-iran-code"><small>ایران</small><b>'+region+'</b></span></span>';
}
function ssvShowPlateVisits(row,trigger){
  if(trigger)trigger.disabled=true;
  const modal=ssvModal('سوابق بازدید پلاک','<div class="ssv-msg" role="status">در حال دریافت سوابق بازدید…</div>',async()=>true);
  modal.querySelector('.ssv-submit').textContent='بستن';
  modal.querySelector('.ssv-cancel').style.display='none';
  const body=modal.querySelector('.ssv-form-body');
  const params=new URLSearchParams({plate_two:row.plate_two||'',plate_letter:row.plate_letter||'',plate_three:row.plate_three||'',plate_region_code:row.plate_region_code||'',inspection_id:String(row.id),page_size:'20'});
  const loadPage=async page=>{
    params.set('page',String(page));body.innerHTML='<div class="ssv-msg" role="status">در حال دریافت سوابق…</div>';
    try{
      const data=await api('/api/school-service/inspections-plate-history?'+params.toString());
      if(!modal.isConnected)return;
      const items=data.items||[];
      body.innerHTML='<div class="ssv-visit-summary">'+ssvIranPlate(row)+'<div class="ssv-visit-meta"><b>'+ssvFa(data.total)+' بازدید ثبت‌شده</b><small>سوابق به ترتیب جدیدترین بازدید</small></div></div>'+
        (items.length?'<div class="ssv-visit-timeline">'+items.map((visit,index)=>{
          const lat=Number(visit.latitude),lng=Number(visit.longitude);
          const hasMap=visit.latitude!=null&&visit.longitude!=null&&Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=90&&Math.abs(lng)<=180;
          const mapLink=hasMap?'<a class="ssv-row-btn" target="_blank" rel="noopener noreferrer" href="https://www.openstreetmap.org/?mlat='+lat+'&mlon='+lng+'#map=16/'+lat+'/'+lng+'">مشاهده روی نقشه</a>':'';
          return '<article class="ssv-visit-entry"><span class="ssv-visit-index">'+ssvFa((data.page-1)*20+index+1)+'</span><div class="ssv-visit-info"><strong>'+ssvJalaliDate(visit.violation_date)+' <span>'+esc(visit.violation_time||'')+'</span></strong><div><b>بازدیدکننده:</b> '+esc(visit.inspector_name||'نامشخص')+'</div><div><b>مکان بازدید:</b> '+esc(visit.location_text||'ثبت نشده')+'</div><div class="ssv-muted">'+esc(visit.school_name||'مدرسه نامشخص')+' · '+esc(visit.company_name||'شرکت نامشخص')+'</div><div class="ssv-visit-actions"><button type="button" class="ssv-row-btn primary" data-visit-detail="'+Number(visit.id)+'">جزئیات بازدید</button>'+mapLink+'</div></div></article>';
        }).join('')+'</div>':'<div class="ssv-empty-state">برای این پلاک سابقه‌ای یافت نشد.</div>')+
        '<nav class="ssv-pager" aria-label="صفحه‌بندی سوابق بازدید"><button type="button" data-visit-prev '+(data.page<=1?'disabled':'')+'>قبلی</button><span>صفحه '+ssvFa(data.page)+' از '+ssvFa(data.pages)+'</span><button type="button" data-visit-next '+(data.page>=data.pages?'disabled':'')+'>بعدی</button></nav>';
      body.querySelector('[data-visit-prev]').onclick=()=>loadPage(data.page-1);
      body.querySelector('[data-visit-next]').onclick=()=>loadPage(data.page+1);
      body.querySelectorAll('[data-visit-detail]').forEach(button=>button.onclick=()=>ssvShowInspection(button.dataset.visitDetail));
    }catch(error){if(modal.isConnected)body.innerHTML='<div class="ssv-msg" role="alert">'+esc(error.message||'دریافت سوابق بازدید ناموفق بود.')+'</div><button type="button" class="ssv-row-btn" id="ssv-visit-retry">تلاش دوباره</button>';modal.querySelector('#ssv-visit-retry')?.addEventListener('click',()=>loadPage(page));}
  };
  loadPage(1).finally(()=>{if(trigger&&trigger.isConnected)trigger.disabled=false});
}
function ssvGroupedInspectionTable(rows,x,page,sort=null){
  const heading=(label,key)=>sort?ssvVehicleSortHeading(label,key,sort.key,sort.dir):'<th scope="col">'+label+'</th>';
  return '<div class="ssv-visit-intro"><strong>فهرست خودروهای بازدیدشده</strong><span>'+ssvFa(x.total)+' پلاک یکتا؛ برای مشاهده تاریخچه روی تعداد بازدید کلیک کنید.</span></div><div class="ssv-table-wrap ssv-visit-table"><table class="ssv-table"><thead><tr><th>ردیف</th>'+heading('پلاک خودرو','plate')+'<th>ناحیه</th>'+heading('شرکت / مدرسه','company')+heading('آخرین بازدیدکننده','inspector')+heading('آخرین بازدید','date')+heading('تعداد بازدید','visits')+'<th>عملیات</th></tr></thead><tbody>'+
    rows.map((r,i)=>'<tr><td>'+ssvFa((page-1)*25+i+1)+'</td><td>'+ssvIranPlate(r)+'</td><td>'+esc(r.educational_district||'—')+'</td><td><strong>'+esc(r.company_name||'نامشخص')+'</strong><div class="ssv-muted">'+esc(r.school_name||'نامشخص')+'</div></td><td>'+esc(r.inspector_name||'نامشخص')+'</td><td>'+ssvJalaliDate(r.violation_date)+'</td><td><button type="button" class="ssv-visit-count" data-plate-visits="'+i+'" aria-label="مشاهده '+ssvFa(r.inspection_count)+' بازدید این پلاک">'+ssvFa(r.inspection_count)+' <span>مشاهده سوابق</span></button></td><td><button type="button" class="ssv-row-btn" data-view="'+r.id+'">آخرین بازدید</button><button type="button" class="ssv-row-btn primary" data-edit="'+r.id+'">ویرایش آخرین بازدید</button><button type="button" class="ssv-row-btn danger" data-del="'+r.id+'">حذف آخرین بازدید</button></td></tr>').join('')+
    (rows.length?'':'<tr><td colspan="8"><div class="ssv-empty-state">پلاکی مطابق فیلترهای شما یافت نشد.</div></td></tr>')+'</tbody></table></div>';
}
css.textContent += '.ssv-visit-intro{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:14px;color:#174b3a}.ssv-visit-intro span{color:#64776e;font-size:12px}.ssv-visit-table{max-height:540px;overflow:auto}.ssv-visit-table thead th{position:sticky;top:0;z-index:2}.ssv-visit-count{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:44px;padding:7px 12px;background:#e3f4ec;color:#096345;border:1px solid #a5d7bf;border-radius:12px;font-weight:800;cursor:pointer}.ssv-visit-count span{font-size:11px;font-weight:600}.ssv-visit-count:hover{background:#c9eadb}.ssv-visit-count:focus-visible{outline:3px solid #4caa84;outline-offset:2px}.ssv-visit-summary{display:flex;align-items:center;gap:16px;flex-wrap:wrap;padding:12px;background:#eef8f3;border-radius:14px;margin-bottom:14px}.ssv-visit-summary>.ssv-iran-plate{flex:0 0 auto;min-width:190px}.ssv-visit-summary>.ssv-visit-meta{display:grid;gap:3px}.ssv-visit-summary>.ssv-visit-meta small{color:#567667}.ssv-visit-timeline{display:grid;gap:10px;max-height:55vh;overflow:auto;padding:3px}.ssv-visit-entry{display:flex;gap:12px;border:1px solid #e1ebe6;border-radius:14px;padding:14px;background:#fff}.ssv-visit-index{display:grid;place-items:center;min-width:34px;height:34px;border-radius:50%;background:#d9eee4;color:#0b664c;font-weight:800}.ssv-visit-info{display:grid;gap:7px;min-width:0;line-height:1.7}.ssv-visit-info strong{color:#12543f}.ssv-visit-info strong span{font-size:12px}.ssv-visit-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:4px}@media(max-width:700px){.ssv-visit-count{flex-direction:column;gap:0}.ssv-visit-entry{padding:10px}.ssv-visit-summary{justify-content:center}}';
css.textContent += '.ssv-iran-plate{display:inline-flex;direction:ltr;align-items:stretch;min-width:190px;height:45px;background:#fff;color:#171d24;border:2px solid #232b33;border-radius:5px;overflow:hidden;white-space:nowrap;font-family:Vazirmatn,Tahoma,sans-serif;box-shadow:0 2px 5px #142a3717;vertical-align:middle}.ssv-iran-band{display:flex;flex-direction:column;align-items:center;justify-content:space-around;width:23px;background:#154b91;color:#fff;font-size:13px}.ssv-iran-band small{font-size:7px}.ssv-iran-two,.ssv-iran-three,.ssv-iran-letter{display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:800;padding:0 5px}.ssv-iran-letter{min-width:27px}.ssv-iran-code{border-left:2px solid #232b33;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:1px 7px;line-height:1.2}.ssv-iran-code small{font-size:9px}.ssv-iran-code b{font-size:17px}.ssv-filter-panel{background:linear-gradient(120deg,#f0faf6,#fff);border:1px solid #d9ebe2;border-radius:16px;padding:15px;margin-bottom:14px}.ssv-filter-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;align-items:end}.ssv-filter-grid label{display:grid;gap:5px;font-size:12px;font-weight:700;color:#30564a}.ssv-filter-grid .ssv-input{width:100%;min-height:42px}.ssv-filter-panel h3{margin:0 0 10px;color:#124c3a}.ssv-table-wrap{overflow-x:auto;max-width:100%}.ssv-table tbody tr:hover{background:#f1f8f5}.ssv-table th{white-space:nowrap}.ssv-table td{vertical-align:middle}.ssv-empty-state{text-align:center;padding:28px;color:#63756e}.ssv-tabs button{min-height:42px}.ssv-row-btn{min-height:38px}@media(max-width:680px){.ssv-page-host{padding:8px}.ssv-filter-grid{grid-template-columns:1fr 1fr}.ssv-iran-plate{min-width:175px}.ssv-filter-panel{padding:10px}}';
css.textContent += '.ssv-flag-colors{width:15px;height:11px;border:1px solid #ddd;background:linear-gradient(to bottom,#239f40 0 33%,#fff 33% 66%,#da0000 66% 100%)}';
css.textContent += '.ssv-inline-page .ssv-head{background:linear-gradient(110deg,#0b5948,#138267);padding:18px 22px}.ssv-inline-page .ssv-tabs{gap:8px;padding:12px 16px;background:#edf4f1;border-bottom:1px solid #dbe7e2}.ssv-inline-page .ssv-tabs button{border-radius:11px;font-weight:700;transition:background .15s,border-color .15s,box-shadow .15s}.ssv-inline-page .ssv-tabs button.on{box-shadow:0 3px 11px #08725624}.ssv-inline-page .ssv-card{border-radius:16px;border:1px solid #e0ebe6;box-shadow:0 3px 14px #1c433b0b}.ssv-inline-page .ssv-actions{gap:10px;flex-wrap:wrap}.ssv-inline-page .ssv-input:focus{outline:2px solid #81c6ac;outline-offset:1px}.ssv-inline-page button:focus-visible{outline:3px solid #69b69d;outline-offset:2px}.ssv-inline-page .ssv-pager{display:flex;justify-content:center;align-items:center;flex-wrap:wrap;gap:12px;padding:16px;border-top:1px solid #e4eee9}.ssv-inline-page .ssv-table{width:100%;border-collapse:separate;border-spacing:0}.ssv-inline-page .ssv-table th{background:#ecf5f0;color:#1d5947}.ssv-inline-page .ssv-table td{border-bottom:1px solid #eaf0ed}@media(prefers-reduced-motion:reduce){.ssv-inline-page .ssv-tabs button{transition:none}}';
function ssvBars(items,limit=8){const a=(items||[]).slice(0,limit);if(!a.length)return '<div class="ssv-empty-chart">داده‌ای برای نمایش وجود ندارد.</div>';const mx=Math.max(1,...a.map(x=>Number(x.n)||0));return '<div class="ssv-bars">'+a.map(x=>'<div class="ssv-bar-row"><div class="ssv-bar-label" title="'+esc(x.label||'نامشخص')+'">'+esc(x.label||'نامشخص')+'</div><div class="ssv-bar-track"><div class="ssv-bar-fill" style="width:'+Math.max(2,Math.round((Number(x.n)||0)/mx*100))+'%"></div></div><div class="ssv-bar-value">'+ssvFa(x.n)+'</div></div>').join('')+'</div>'}
function ssvTrend(items){const a=items||[];if(!a.length)return '<div class="ssv-empty-chart">هنوز سابقه‌ای ثبت نشده است.</div>';const mx=Math.max(1,...a.map(x=>Number(x.n)||0));return '<div class="ssv-trend">'+a.map(x=>'<div class="ssv-trend-col"><b>'+ssvFa(x.n)+'</b><div class="ssv-trend-bar" style="height:'+Math.max(3,Math.round((Number(x.n)||0)/mx*135))+'px"></div><small>'+esc(String(x.ym||'').replace(/^(\\d{4})-/,'$1/'))+'</small></div>').join('')+'</div>'}
function ssvDonut(items){const a=(items||[]).slice(0,6);if(!a.length)return '<div class="ssv-empty-chart">داده‌ای برای نمایش وجود ندارد.</div>';const total=Math.max(1,a.reduce((s,x)=>s+(Number(x.n)||0),0));const colors=['#0d7a5f','#126e8f','#d99a16','#b54b68','#6f56a8','#718096'];let start=0;const stops=a.map((x,i)=>{const end=start+(Number(x.n)||0)/total*360;const z=colors[i%colors.length]+' '+start+'deg '+end+'deg';start=end;return z}).join(',');return '<div class="ssv-donut-wrap"><div class="ssv-donut" style="background:conic-gradient('+stops+')"></div><div class="ssv-legend">'+a.map((x,i)=>'<div><i style="background:'+colors[i%colors.length]+'"></i>'+esc(x.label||'نامشخص')+' <b>'+ssvFa(x.n)+'</b></div>').join('')+'</div></div>'}
async function open(target,onClose){if(S.root)return;const a=await api('/api/school-service/access');if(!a.allowed)throw Error('دسترسی به سرویس مدارس برای حساب شما فعال نیست.');S.access=a;const resolved=resolveSchoolPageHost(target);const host=resolved.host;const m=document.createElement('div');m.className='ssv-inline-page';m.innerHTML='<div class="ssv-box"><div class="ssv-head"><b>سرویس مدارس</b><button class="ssv-close">بستن</button></div><div class="ssv-tabs"><button data-t="dashboard" class="on">داشبورد</button><button data-t="create">ثبت بازدید</button><button data-t="inspections">بازدیدها و تخلفات</button><button data-t="map">نقشه بازدیدها</button><button data-t="vehicles">خودروها</button><button data-t="schools">مدارس</button><button data-t="companies">شرکت‌ها</button><button data-t="import">ورود Excel</button><button data-t="reports">گزارش‌ها</button><button data-t="config">تنظیمات</button><button data-t="permissions">دسترسی‌ها</button></div><div class="ssv-body"></div></div>';host.appendChild(m);S.root=m;const close=()=>{try{m.remove()}catch(_){}if(resolved.owned){try{host.remove()}catch(_){}}S.root=null;try{onClose&&onClose()}catch(_){}};m.querySelectorAll('[data-t]').forEach(x=>{const k=x.dataset.t;if(k==='config'&&!a.can_edit)x.style.display='none';if(k==='create'&&!a.can_create)x.style.display='none';if(k==='import'&&!a.can_import)x.style.display='none';if(k==='reports'&&!a.can_report)x.style.display='none';});m.querySelector('.ssv-close').onclick=close;m.addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b){m.querySelectorAll('[data-t]').forEach(x=>x.classList.remove('on'));b.classList.add('on');render(b.dataset.t)}});await render('dashboard')}
function close(){S.root?.remove();S.root=null}
async function render(t){const root=S.root;if(!root||!root.isConnected)return;const b=root.querySelector('.ssv-body');if(!b)return;b.innerHTML='<div class="ssv-msg">در حال دریافت اطلاعات…</div>';try{
if(t==='import'){if(!(await api('/api/school-service/access')).can_import){b.innerHTML='<div class="ssv-msg">مجوز ورود Excel برای شما فعال نیست.</div>';return}b.innerHTML='<div class="ssv-card"><h3>ورود شرکت‌ها و مدارس</h3><p>فایل xlsx می‌تواند یک شیت یا چند شیت داشته باشد. هر مدرسه فقط یک «شرکت مجری سرویس دانش‌آموزی» دارد و هر شرکت می‌تواند چند مدرسه داشته باشد.</p><input id="ssv-file" class="ssv-file" type="file" accept=".xlsx"><div class="ssv-actions"><button id="ssv-pick">انتخاب فایل Excel</button><button class="alt" id="ssv-template">دانلود قالب پیشنهادی</button></div><div id="ssv-result"></div></div>';b.querySelector('#ssv-pick').onclick=()=>b.querySelector('#ssv-file').click();b.querySelector('#ssv-file').onchange=async e=>{const f=e.target.files[0];if(!f)return;const fd=new FormData();fd.append('file',f);try{const r=await fetch('/api/school-service/import-preview',{method:'POST',headers:S.token?{Authorization:S.token}:{},body:fd});const d=await r.json();if(!r.ok)throw Error(d.error||'خطا');b.querySelector('#ssv-result').innerHTML='<div class="ssv-msg">پیش‌نمایش: '+d.rows+' ردیف | شرکت جدید: '+d.new_companies+' | شرکت موجود: '+d.existing_companies+' | مدرسه جدید: '+d.new_schools+' | مدرسه موجود: '+d.existing_schools+' | رابطه جدید: '+d.new_mappings+' | رابطه موجود: '+d.existing_mappings+' | ردیف تکراری: '+d.duplicate_rows+' | خطا: '+d.errors.length+'</div>'+(d.errors.length?'<pre>'+esc(d.errors.join('\\n'))+'</pre>':'')+'<button id="ssv-confirm-import">تأیید و ورود نهایی</button>';b.querySelector('#ssv-confirm-import').onclick=async()=>{const fd2=new FormData();fd2.append('file',f);try{const rr=await fetch('/api/school-service/import',{method:'POST',headers:S.token?{Authorization:S.token}:{},body:fd2});const dd=await rr.json();if(!rr.ok)throw Error(dd.error||'خطا');b.querySelector('#ssv-result').innerHTML='<div class="ssv-msg">ورود نهایی شد؛ شرکت جدید: '+dd.companies_count+'، مدرسه جدید: '+dd.schools_count+'، رابطه: '+dd.mappings_count+'، خطا: '+dd.errors.length+'</div>'+(dd.errors.length?'<pre>'+esc(dd.errors.join('\\n'))+'</pre>':'');}catch(x){b.querySelector('#ssv-result').innerHTML='<div class="ssv-msg">'+esc(x.message)+'</div>'}}}catch(x){b.querySelector('#ssv-result').innerHTML='<div class="ssv-msg">'+esc(x.message)+'</div>'}};b.querySelector('#ssv-template').onclick=()=>{const rows=[['کد مدرسه','نام مدرسه','ناحیه آموزشی','نوع مدرسه','شرکت مجری سرویس دانش‌آموزی','مدیرعامل','تلفن همراه مدیرعامل','تلفن ثابت','آدرس','عرض جغرافیایی','طول جغرافیایی','مدارس ثبت‌شده','تعداد نمایندگان','وضعیت شرکت','تکمیل پروفایل'],['1001','امام علی','۱','پسرانه','شرکت نمونه','مدیر نمونه','09150000000','051-00000000','آدرس','','','0','0','فعال','ناقص']];const ws=XLSX.utils.aoa_to_sheet(rows),wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'مدارس-شرکت‌ها');XLSX.writeFile(wb,'قالب_ورود_سرویس_مدارس.xlsx')};return}
if(t==='dashboard'){const d=await api('/api/school-service/dashboard');const c=d.cards||{};b.innerHTML='<div class="ssv-dash"><div class="ssv-dash-head"><div><h2>داشبورد مدیریتی سرویس مدارس</h2><p>تصویر لحظه‌ای از پوشش مدارس، بازرسی، تخلفات و وضعیت ناوگان</p></div><button id="ssv-dash-refresh" class="ssv-dash-refresh">↻ بروزرسانی</button></div><div class="ssv-kpis"><div class="ssv-kpi"><small>مدارس فعال</small><strong>'+ssvFa(c.active_schools)+'</strong><span>پوشش فعال</span></div><div class="ssv-kpi"><small>دانش‌آموزان سرویس‌شده</small><strong>'+ssvFa(c.students)+'</strong><span>مجموع ثبت‌شده</span></div><div class="ssv-kpi"><small>شرکت‌های فعال</small><strong>'+ssvFa(c.active_companies)+'</strong><span>مجریان سرویس</span></div><div class="ssv-kpi"><small>خودروهای فعال</small><strong>'+ssvFa(c.active_vehicles)+'</strong><span>ناوگان بازرسی‌شده</span></div><div class="ssv-kpi"><small>بازدید ۳۰ روز اخیر</small><strong>'+ssvFa(c.inspections_30d)+'</strong><span>از '+ssvFa(c.inspections)+' بازدید کل</span></div><div class="ssv-kpi"><small>بازرسان فعال</small><strong>'+ssvFa(c.active_inspectors||0)+'</strong><span>بازرس دارای وضعیت فعال</span></div></div><div class="ssv-chart-grid"><div class="ssv-chart-card"><h3>روند بازدیدهای ماهانه</h3>'+ssvTrend(d.trend)+'</div><div class="ssv-chart-card"><h3>وضعیت گواهی خودروها</h3>'+ssvDonut(d.certificates)+'</div><div class="ssv-chart-card"><h3>بازدید به تفکیک ناحیه</h3>'+ssvBars(d.by_district,8)+'</div><div class="ssv-chart-card"><h3>تعداد مدارس و دانش‌آموزان به تفکیک ناحیه</h3>'+ssvBars((d.district_schools||[]).map(x=>({label:x.label,n:x.students})),8)+'</div><div class="ssv-chart-card"><h3>شرکت‌های دارای بیشترین بازدید</h3>'+ssvBars(d.by_company,8)+'</div><div class="ssv-chart-card"><h3>پرتکرارترین تخلفات</h3>'+ssvBars((d.by_violation||[]).filter(x=>!isCertificateViolation(x.label)),8)+'</div><div class="ssv-chart-card"><h3>انواع خودروهای فعال</h3>'+ssvBars(d.vehicle_types,8)+'</div><div class="ssv-chart-card"><h3>مدارس با بیشترین بازدید</h3>'+ssvBars(d.by_school,8)+'</div></div><div class="ssv-card" style="margin-top:2px"><h3 style="margin:0 0 8px">فهرست بازرسان و تعداد بازدید</h3><div class="ssv-inspector-list">'+((d.active_inspectors||[]).length?(d.active_inspectors||[]).map(x=>'<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid #edf1f0"><div style="display:flex;flex-direction:column;gap:4px;min-width:0"><b>'+esc(x.name||'نامشخص')+'</b><small style="color:#6b7280">'+esc(x.role_title||'')+'</small></div><div style="display:flex;flex-direction:column;align-items:flex-start;gap:4px;white-space:nowrap"><b>'+ssvFa(x.inspection_count||0)+' <span style="font-size:10px;font-weight:400;color:#667085">بازدید کل</span></b><small style="color:#667085">۳۰ روز اخیر: '+ssvFa(x.inspection_count_30d||0)+'</small></div></div>').join(''):'<div class="ssv-empty-chart">در ۳۰ روز اخیر بازدیدی با شناسهٔ بازرس ثبت‌شده برای نمایش وجود ندارد.</div>')+'</div></div><div class="ssv-card"><b>شاخص تخلف:</b> میانگین '+ssvFa(c.avg_violations_per_inspection)+' مورد تخلف به ازای هر بازدید · <b>موارد دارای گواهی نامعتبر/ارائه‌نشده:</b> '+ssvFa(c.invalid_certificates)+' · <b>کل تخلفات:</b> '+ssvFa(c.violations)+'</div></div>';b.querySelector('#ssv-dash-refresh').onclick=()=>render('dashboard');return}
if(t==='create'){
const initial=S.editing||{};
const meta=await api('/api/school-service/meta');
const cs=await api('/api/school-service/companies?limit=500');
const ss=await api('/api/school-service/schools?limit=500');
const vs=meta.violations||[];
const todayJ=new Intl.DateTimeFormat('fa-IR-u-ca-persian',{year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const dateOpts=Array.from({length:721},(_,i)=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+i-360);return new Intl.DateTimeFormat('fa-IR-u-ca-persian',{year:'numeric',month:'2-digit',day:'2-digit'}).format(d)});
const timeOpts=Array.from({length:288},(_,i)=>String(Math.floor(i/12)).padStart(2,'0')+':'+String((i%12)*5).padStart(2,'0'));
const schoolHasLoc=Number.isFinite(Number(initial.school_latitude))&&Number.isFinite(Number(initial.school_longitude));
const schoolLocLat=schoolHasLoc?Number(initial.school_latitude):Number(initial.latitude);
const schoolLocLng=schoolHasLoc?Number(initial.school_longitude):Number(initial.longitude);
const useSchoolLoc=schoolHasLoc&&Number.isFinite(Number(initial.latitude))&&Number.isFinite(Number(initial.longitude))&&Math.abs(Number(initial.latitude)-Number(initial.school_latitude))<0.00002&&Math.abs(Number(initial.longitude)-Number(initial.school_longitude))<0.00002;
b.innerHTML='<div class="ssv-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h3 style="margin:0">'+(initial.id?'ویرایش بازدید':'ثبت بازدید جدید')+'</h3><button id="f-cancel" class="alt">بازگشت به لیست</button></div><div class="ssv-msg">اطلاعات بازدید را کامل کنید. موقعیت مدرسه در صورت وجود نمایش داده می‌شود و می‌توانید آن را اصلاح و ذخیره کنید.</div><div class="ssv-grid"><label>ناحیه آموزشی<select id="f-district" class="ssv-input"><option value="">انتخاب کنید</option>'+((meta.districts||[]).map(x=>'<option '+(String(x)===String(initial.educational_district||'')?'selected':'')+'>'+esc(x)+'</option>').join(''))+'</select></label><label>شرکت مجری<select id="f-company" class="ssv-input"><option value="">نامشخص</option>'+cs.items.map(x=>'<option value="'+x.id+'" '+(Number(initial.company_id)===Number(x.id)?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select></label><label style="grid-column:1/-1">جستجوی مدرسه<input id="f-school-search" class="ssv-input" placeholder="نام یا کد مدرسه"><div id="f-school-results" style="margin-top:7px"></div></label><label>مدرسه انتخاب‌شده<input id="f-school-name" class="ssv-input" readonly value="'+esc(initial.school_name||'')+'"><input id="f-school" type="hidden" value="'+esc(initial.school_id||'')+'"></label><label>نوع مدرسه<select id="f-gender" class="ssv-input">'+(meta.genders||[]).map(x=>'<option '+(x===(initial.school_gender||'نامشخص')?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label></div><div id="f-school-map" class="ssv-map" style="height:360px;margin:8px 0;display:'+(initial.school_id?'block':'none')+'"></div><div id="f-map-note" class="ssv-msg" style="display:'+(initial.school_id?'block':'none')+'">نشانگر مدرسه را می‌توانید جابه‌جا کنید یا روی نقطه جدید نقشه بزنید؛ سپس «ذخیره موقعیت مدرسه» را بزنید.</div><div class="ssv-actions"><button type="button" id="f-use-gps" class="alt">استفاده از موقعیت فعلی مدرسه</button><button type="button" id="f-save-school-loc">ذخیره موقعیت مدرسه</button></div><div class="ssv-card"><h3>مشخصات خودرو</h3><div class="ssv-grid"><div><label>پلاک خودرو</label><div style="height:64px;border:2px solid #263238;border-radius:9px;background:#fff;display:flex;direction:ltr;overflow:hidden"><div style="width:38px;background:#1267a9;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:9px;font-weight:800">IR<span style="font-size:8px;margin-top:3px">ایران</span></div><input id="f-p2" maxlength="2" inputmode="numeric" class="ssv-input" style="height:100%;border:0;border-left:1px solid #aaa;border-radius:0;text-align:center;font-size:22px;font-weight:800" value="'+esc(initial.plate_two||'')+'"><input id="f-pl" maxlength="1" class="ssv-input" style="height:100%;border:0;border-left:1px solid #aaa;border-radius:0;text-align:center;font-size:22px;font-weight:800" value="'+esc(initial.plate_letter||'')+'"><input id="f-p3" maxlength="3" inputmode="numeric" class="ssv-input" style="height:100%;border:0;border-left:1px solid #aaa;border-radius:0;text-align:center;font-size:22px;font-weight:800" value="'+esc(initial.plate_three||'')+'"><div style="width:72px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:800">ایران<span style="font-size:8px;color:#667085">پلاک ملی</span></div></div></div><label>نوع خودرو<select id="f-vt" class="ssv-input"><option value="">انتخاب کنید</option>'+Array.from(new Set(['سایر',...(meta.vehicle_types||[])])).map(x=>'<option '+(x===(initial.vehicle_type?'':'')?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label><label>رنگ خودرو<select id="f-vc" class="ssv-input"><option value="">انتخاب کنید</option>'+Array.from(new Set(['سایر',...(meta.vehicle_colors||[])])).map(x=>'<option '+(x===(initial.vehicle_color?'':'')?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label><div id="f-vt-custom-wrap" style="display:none"><label>نوع خودرو — سایر<input id="f-vt-custom" class="ssv-input" value=""></label></div><div id="f-vc-custom-wrap" style="display:none"><label>رنگ خودرو — سایر<input id="f-vc-custom" class="ssv-input" value=""></label></div><label>سرنشین جلو<div style="display:flex;align-items:center;gap:6px"><button type="button" id="front-minus" class="alt">−</button><input id="f-front" class="ssv-input" style="text-align:center" value="'+esc(initial.passenger_front_count??0)+'" readonly><button type="button" id="front-plus">+</button></div></label><label>سرنشین عقب<div style="display:flex;align-items:center;gap:6px"><button type="button" id="rear-minus" class="alt">−</button><input id="f-rear" class="ssv-input" style="text-align:center" value="'+esc(initial.passenger_rear_count??0)+'" readonly><button type="button" id="rear-plus">+</button></div></label></div></div><div class="ssv-card"><h3>راننده، تخلف و زمان بازدید</h3><div class="ssv-grid"><label>نوع راننده<select id="f-dg" class="ssv-input">'+(meta.driver_genders||[]).map(x=>'<option '+(x===(initial.driver_gender||'نامشخص')?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label><label>گواهی صلاحیت<select id="f-cert" class="ssv-input">'+['معتبر','نامعتبر','ارائه نشد'].map(x=>'<option '+(x===(initial.certificate_status||'ارائه نشد')?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label><label>تاریخ بازدید<select id="f-date" class="ssv-input">'+dateOpts.map(x=>'<option '+(x===(initial.violation_date||todayJ)?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label><label>ساعت بازدید<select id="f-time" class="ssv-input">'+timeOpts.map(x=>'<option '+(x===(initial.violation_time||timeOpts[Math.max(0,Math.round((new Date().getHours()*60+new Date().getMinutes())/5)*1)]||'')?'selected':'')+'>'+x+'</option>').join('')+'</select></label></div><div style="margin-top:10px"><b>تخلفات</b><div class="ssv-actions">'+vs.map(v=>'<label><input type="checkbox" data-v="'+v.id+'" '+((initial.violations||[]).some(x=>Number(x.id||x)===Number(v.id))?'checked':'')+'> '+esc(v.title)+'</label>').join('')+'</div></div></div><div class="ssv-card"><h3>محل بازدید و تصویر</h3><label style="display:flex;align-items:center;gap:8px;padding:11px;border:1px solid #e2e8ee;border-radius:12px"><input id="f-same-school" type="checkbox" '+(useSchoolLoc?'checked':'')+'> <span><b>محل بازدید همان مکان مدرسه است</b><br><small>با فعال‌کردن، مختصات ذخیره‌شده مدرسه برای بازدید استفاده می‌شود.</small></span></label><div class="ssv-grid" style="margin-top:10px"><label>آدرس/محل بازدید<input id="f-loc" class="ssv-input" value="'+esc(initial.location_text||'')+'"></label><label>عرض جغرافیایی<input id="f-lat" class="ssv-input" value="'+esc(initial.latitude??'')+'"></label><label>طول جغرافیایی<input id="f-lng" class="ssv-input" value="'+esc(initial.longitude??'')+'"></label></div><div class="ssv-actions"><button type="button" id="f-get-gps">دریافت موقعیت بازدید از GPS</button></div><label>تصویر خودرو<input id="f-photo" class="ssv-input" type="file" accept="image/*"></label><label>توضیحات<textarea id="f-desc" class="ssv-input" rows="4">'+esc(initial.description||'')+'</textarea></label></div><div class="ssv-actions"><button id="f-save">'+(initial.id?'ذخیره تغییرات':'ثبت بازدید')+'</button><button id="f-cancel-2" class="alt">انصراف</button></div></div>';
const cancel=()=>{S.editing=null;render('inspections')};b.querySelector('#f-cancel').onclick=cancel;b.querySelector('#f-cancel-2').onclick=cancel;
let schoolMap=null,schoolMarker=null,selectedSchool=null,schoolMapLat=schoolLocLat,schoolMapLng=schoolLocLng;
const destroySchoolMap=()=>{try{if(schoolMap)schoolMap.remove()}catch(_){ }schoolMap=null;schoolMarker=null};
const renderSchoolMap=()=>{const box=b.querySelector('#f-school-map');if(!box)return;if(!selectedSchool&&!(Number.isFinite(Number(schoolMapLat))&&Number.isFinite(Number(schoolMapLng)))){box.style.display='none';return}box.style.display='block';if(!window.L){box.innerHTML='<div class="ssv-map-empty">کتابخانه نقشه در دسترس نیست.</div>';return}destroySchoolMap();schoolMap=L.map(box).setView([Number(schoolMapLat)||36.2972,Number(schoolMapLng)||59.6067],Number.isFinite(Number(schoolMapLat))?16:11);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(schoolMap);if(Number.isFinite(Number(schoolMapLat))&&Number.isFinite(Number(schoolMapLng))){schoolMarker=L.marker([Number(schoolMapLat),Number(schoolMapLng)],{draggable:true}).addTo(schoolMap);schoolMarker.on('dragend',()=>{const p=schoolMarker.getLatLng();schoolMapLat=p.lat;schoolMapLng=p.lng;b.querySelector('#f-lat').value=p.lat;b.querySelector('#f-lng').value=p.lng})}schoolMap.on('click',e=>{schoolMapLat=e.latlng.lat;schoolMapLng=e.latlng.lng;if(schoolMarker)schoolMarker.setLatLng(e.latlng);else schoolMarker=L.marker(e.latlng,{draggable:true}).addTo(schoolMap);b.querySelector('#f-lat').value=e.latlng.lat;b.querySelector('#f-lng').value=e.latlng.lng;});setTimeout(()=>schoolMap.invalidateSize(),120)};
const selectSchool=z=>{selectedSchool=z;b.querySelector('#f-school').value=z.id;b.querySelector('#f-school-name').value=z.name;b.querySelector('#f-lat').value=z.latitude??'';b.querySelector('#f-lng').value=z.longitude??'';schoolMapLat=z.latitude;schoolMapLng=z.longitude;const has=Number.isFinite(Number(z.latitude))&&Number.isFinite(Number(z.longitude));b.querySelector('#f-school-map').style.display=has?'block':'block';b.querySelector('#f-map-note').style.display='block';renderSchoolMap()};
const loadSchoolResults=async()=>{const q=String(b.querySelector('#f-school-search').value||'').trim(),d=b.querySelector('#f-district').value;const rr=(await api('/api/school-service/schools?district='+encodeURIComponent(d)+(q?'&search='+encodeURIComponent(q):'')+'&limit=500')).items||[];const box=b.querySelector('#f-school-results');box.innerHTML=rr.slice(0,40).map(z=>'<button type="button" data-school-id="'+z.id+'" class="ssv-school-pick"><b>'+esc(z.name)+'</b><div>'+esc(z.code||'')+' • ناحیه '+esc(z.educational_district||'')+' • '+esc(z.company_names||'نامشخص')+'</div></button>').join('')||'<div class="ssv-msg">مدرسه‌ای پیدا نشد.</div>';box.querySelectorAll('[data-school-id]').forEach(btn=>btn.onclick=()=>{const z=rr.find(x=>Number(x.id)===Number(btn.dataset.schoolId));if(z)selectSchool(z)});};
b.querySelector('#f-district').onchange=loadSchoolResults;b.querySelector('#f-school-search').oninput=()=>{clearTimeout(b.querySelector('#f-school-search')._t);b.querySelector('#f-school-search')._t=setTimeout(loadSchoolResults,220)};
if(initial.school_id){const z=ss.items.find(x=>Number(x.id)===Number(initial.school_id));if(z)selectSchool(z);else{selectedSchool={id:initial.school_id,name:initial.school_name||'',latitude:schoolLocLat,longitude:schoolLocLng,address:initial.location_text||''};renderSchoolMap()}}
b.querySelector('#f-use-gps').onclick=()=>{navigator.geolocation?.getCurrentPosition(p=>{schoolMapLat=p.coords.latitude;schoolMapLng=p.coords.longitude;b.querySelector('#f-lat').value=p.coords.latitude;b.querySelector('#f-lng').value=p.coords.longitude;renderSchoolMap()},()=>alert('دریافت موقعیت فعلی ناموفق بود'),{enableHighAccuracy:true})};
b.querySelector('#f-save-school-loc').onclick=async()=>{const id=Number(b.querySelector('#f-school').value||0),lat=Number(b.querySelector('#f-lat').value),lng=Number(b.querySelector('#f-lng').value);if(!id||!Number.isFinite(lat)||!Number.isFinite(lng))return alert('ابتدا مدرسه و مختصات معتبر را مشخص کنید.');try{await api('/api/school-service/schools/'+id+'/location',{method:'POST',body:{latitude:lat,longitude:lng}});schoolMapLat=lat;schoolMapLng=lng;alert('موقعیت مدرسه ذخیره شد.');renderSchoolMap()}catch(e){alert(e.message)}};
const customType=b.querySelector('#f-vt'),customColor=b.querySelector('#f-vc');const setOther=()=>{const vt=customType.value==='سایر',vc=customColor.value==='سایر';b.querySelector('#f-vt-custom-wrap').style.display=vt?'block':'none';b.querySelector('#f-vc-custom-wrap').style.display=vc?'block':'none';};customType.onchange=setOther;customColor.onchange=setOther;
const initialVT=customType.querySelector('option:nth-child(2)'); if(initial.vehicle_type && ![...(meta.vehicle_types||[])].includes(String(initial.vehicle_type))){customType.value='سایر';b.querySelector('#f-vt-custom').value=initial.vehicle_type}else customType.value=initial.vehicle_type||'';if(initial.vehicle_color && ![...(meta.vehicle_colors||[])].includes(String(initial.vehicle_color))){customColor.value='سایر';b.querySelector('#f-vc-custom').value=initial.vehicle_color}else customColor.value=initial.vehicle_color||'';setOther();
const counter=(id,delta)=>{const x=b.querySelector(id),n=Math.max(0,(parseInt(x.value,10)||0)+delta);x.value=n};b.querySelector('#front-plus').onclick=()=>counter('#f-front',1);b.querySelector('#front-minus').onclick=()=>counter('#f-front',-1);b.querySelector('#rear-plus').onclick=()=>counter('#f-rear',1);b.querySelector('#rear-minus').onclick=()=>counter('#f-rear',-1);
const syncSame=()=>{const checked=b.querySelector('#f-same-school').checked;if(checked){b.querySelector('#f-lat').value=schoolMapLat??'';b.querySelector('#f-lng').value=schoolMapLng??'';b.querySelector('#f-loc').value=(selectedSchool&&selectedSchool.address)||'مکان مدرسه';b.querySelector('#f-lat').readOnly=true;b.querySelector('#f-lng').readOnly=true;}else{b.querySelector('#f-lat').readOnly=false;b.querySelector('#f-lng').readOnly=false}};b.querySelector('#f-same-school').onchange=syncSame;syncSame();
b.querySelector('#f-get-gps').onclick=()=>navigator.geolocation?.getCurrentPosition(p=>{b.querySelector('#f-lat').value=p.coords.latitude;b.querySelector('#f-lng').value=p.coords.longitude;b.querySelector('#f-same-school').checked=false;syncSame()},()=>alert('دریافت GPS ناموفق بود'),{enableHighAccuracy:true});
const uploadPhoto=async(id,file)=>{if(!file)return;const fd=new FormData();fd.append('file',file,file.name||'inspection.jpg');const h={};if(S.token)h.Authorization=S.token;const rr=await fetch('/api/school-service/inspections/'+id+'/photos',{method:'POST',headers:h,body:fd,credentials:'include'});const dd=await rr.json();if(!rr.ok)throw Error(dd.error||'آپلود تصویر ناموفق بود.')};
b.querySelector('#f-save').onclick=async ev=>{ev.preventDefault();const body={educational_district:b.querySelector('#f-district').value,company_id:b.querySelector('#f-company').value||null,school_id:b.querySelector('#f-school').value||null,school_gender:b.querySelector('#f-gender').value,plate_three:b.querySelector('#f-p3').value,plate_letter:b.querySelector('#f-pl').value,plate_two:b.querySelector('#f-p2').value,vehicle_type:customType.value==='سایر'?(b.querySelector('#f-vt-custom').value||''):customType.value,vehicle_type_custom:customType.value==='سایر'?(b.querySelector('#f-vt-custom').value||''): '',vehicle_color:customColor.value==='سایر'?(b.querySelector('#f-vc-custom').value||''):customColor.value,vehicle_color_custom:customColor.value==='سایر'?(b.querySelector('#f-vc-custom').value||''):'',passenger_front_count:parseInt(b.querySelector('#f-front').value,10)||0,passenger_rear_count:parseInt(b.querySelector('#f-rear').value,10)||0,driver_gender:b.querySelector('#f-dg').value,certificate_status:b.querySelector('#f-cert').value,violation_date:b.querySelector('#f-date').value,violation_time:b.querySelector('#f-time').value,location_text:b.querySelector('#f-same-school').checked?'مکان مدرسه':b.querySelector('#f-loc').value,latitude:b.querySelector('#f-lat').value||null,longitude:b.querySelector('#f-lng').value||null,use_school_location:b.querySelector('#f-same-school').checked?1:0,description:b.querySelector('#f-desc').value,violation_ids:[...b.querySelectorAll('[data-v]:checked')].map(x=>x.dataset.v)};try{const r=await api('/api/school-service/inspections'+(initial.id?'/'+initial.id:''),{method:initial.id?'PUT':'POST',body});const id=Number(r.id||initial.id||0);const photo=b.querySelector('#f-photo').files?.[0];if(photo&&id)await uploadPhoto(id,photo);alert(initial.id?'ویرایش بازدید ذخیره شد.':'بازدید با موفقیت ثبت شد.');S.editing=null;await render('inspections')}catch(e){alert(e.message)}};
return}
if(t==='reports'){b.innerHTML='<div class="ssv-card"><h3>گزارش‌ها و خروجی Excel</h3><div class="ssv-actions"><input id="rep-search" class="ssv-input" placeholder="جستجو"><input id="rep-district" class="ssv-input" placeholder="ناحیه"><button id="ssv-exp">خروجی بازدیدها</button><button id="ssv-exp-s">خروجی مدارس</button><button id="ssv-exp-c">خروجی شرکت‌ها</button></div></div>';[['ssv-exp','inspections'],['ssv-exp-s','schools'],['ssv-exp-c','companies']].forEach(([id,tp])=>b.querySelector('#'+id).onclick=async()=>{try{const base=tp==='inspections'?'/api/school-service/export-filtered?type=inspections&search='+encodeURIComponent(b.querySelector('#rep-search')?.value||'')+'&district='+encodeURIComponent(b.querySelector('#rep-district')?.value||''):'/api/school-service/export?type='+tp;const r=await fetch(base,{headers:S.token?{Authorization:S.token}:{}});if(!r.ok)throw Error('خروجی قابل دریافت نیست');const blob=await r.blob();const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='سرویس_مدارس_'+tp+'.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}catch(e){alert(e.message)}});return}
if(t==='config'){if(!(await api('/api/school-service/access')).can_edit){b.innerHTML='<div class="ssv-msg">دسترسی مدیریت تنظیمات ندارید.</div>';return}const d=await api('/api/school-service/config');const groups=[['districts','ناحیه‌های آموزشی','district'],['vehicle_types','انواع خودرو','vehicle_type'],['vehicle_colors','رنگ خودرو','vehicle_color']];b.innerHTML='<div class="ssv-grid">'+groups.map(g=>'<div class="ssv-card"><h3>'+g[1]+'</h3><div class="ssv-actions"><input class="ssv-input" data-cfg-input="'+g[2]+'" placeholder="عنوان جدید"><button data-cfg-add="'+g[2]+'">افزودن</button></div><div>'+d[g[0]].filter(x=>Number(x.is_active)).map(x=>'<span class="ssv-chip">'+esc(x.title)+' <button data-cfg-del="'+g[2]+'" data-id="'+x.id+'">×</button></span>').join('')+'</div></div>').join('');
 b.querySelectorAll('[data-cfg-add]').forEach(btn=>btn.onclick=async()=>{const inp=b.querySelector('[data-cfg-input="'+btn.dataset.cfgAdd+'"]');if(!inp.value.trim())return;await api('/api/school-service/config',{method:'POST',body:{type:btn.dataset.cfgAdd,title:inp.value.trim()}});render('config')});b.querySelectorAll('[data-cfg-del]').forEach(btn=>btn.onclick=()=>ssvConfirm('غیرفعال‌سازی گزینه','این گزینه در ثبت‌های جدید نمایش داده نخواهد شد.',async()=>{await api('/api/school-service/config?type='+encodeURIComponent(btn.dataset.cfgDel)+'&id='+btn.dataset.id,{method:'DELETE'});render('config')}));return}
if(t==='permissions'){const d=await api('/api/school-service/permissions');b.innerHTML='<div class="ssv-card"><h3>دسترسی سمت‌ها</h3><table class="ssv-table"><thead><tr><th>سمت</th><th>مشاهده</th><th>ثبت</th><th>ویرایش</th><th>حذف</th><th>Excel</th><th>گزارش</th><th></th></tr></thead><tbody>'+d.items.map(r=>'<tr data-role="'+r.id+'"><td>'+esc(r.title)+'</td>'+['view','create','edit','delete','import','report'].map(k=>'<td><input type="checkbox" data-k="'+k+'" '+(r['can_'+k]?'checked':'')+'></td>').join('')+'<td><button class="ssv-save-perm">ذخیره</button></td></tr>').join('')+'</tbody></table></div>';b.querySelectorAll('.ssv-save-perm').forEach(btn=>btn.onclick=async()=>{const tr=btn.closest('tr'),body={};tr.querySelectorAll('[data-k]').forEach(x=>body['can_'+x.dataset.k]=x.checked?1:0);await api('/api/school-service/permissions/'+tr.dataset.role,{method:'POST',body});btn.textContent='ذخیره شد';setTimeout(()=>btn.textContent='ذخیره',1200)});return}
if(t==='map'){
 const d=await api('/api/school-service/inspection-map');if(!S.root||!S.root.isConnected||S.root.querySelector('.ssv-body')!==b||!S.root.querySelector('[data-t="map"]')?.classList.contains('on'))return;const boot=await api('/api/school-service/bootstrap');if(!S.root||!S.root.isConnected||S.root.querySelector('.ssv-body')!==b||!S.root.querySelector('[data-t="map"]')?.classList.contains('on'))return;d.district_boundaries=boot.district_boundaries||[];
 b.innerHTML='<div class="ssv-card"><h3>نقشه مدارس بازدیدشده و بازرسی‌شده</h3><p style="font-size:11px;color:#667085">در این نقشه فقط مدارسی نمایش داده می‌شوند که حداقل یک بازدید/بازرسی سرویس مدارس برای آن‌ها ثبت شده و مختصات جغرافیایی معتبر دارند.</p><div id="ssv-inspection-map-block"></div></div>';
 mountInspectionMap(b.querySelector('#ssv-inspection-map-block'),d.items||[],d.district_boundaries||[]);
 return;
}
const isIns=t==='inspections';const q='<div class="ssv-actions">'+(!isIns?'<button id="ssv-add">'+(t==='companies'?'افزودن شرکت':'افزودن مدرسه')+'</button>':'<button id="ssv-new">ثبت بازدید جدید</button>')+'<input id="ssv-search" class="ssv-input" placeholder="'+(isIns?'جستجوی مدرسه، شرکت، پلاک یا محل':t==='companies'?'جستجوی شرکت':'جستجوی مدرسه')+'"></div><div id="ssv-list" class="ssv-card">در حال دریافت…</div>';b.innerHTML=q;const input=b.querySelector('#ssv-search');if(b.querySelector('#ssv-new'))b.querySelector('#ssv-new').onclick=()=>{S.editing=null;render('create')};if(b.querySelector('#ssv-add'))b.querySelector('#ssv-add').onclick=()=>ssvEntityForm(t,null,load);let page=1;
const load=async()=>{const ep=t==='companies'?'companies-page':t==='schools'?'schools-page':'inspections-page';let x=t==='vehicles'?{items:[],total:0,page:1,pages:1}:await api('/api/school-service/'+ep+'?search='+encodeURIComponent(input.value)+'&page='+page+'&page_size=25'+(isIns?'&group_by_plate=1':''));let rows=x.items||[],mapRows=rows;if(t==='schools'){try{const total=Math.min(10000,Number(x.total||rows.length));const pages=Math.max(1,Math.ceil(total/100));mapRows=[];for(let pg=1;pg<=pages;pg++){const mm=await api('/api/school-service/schools-page?search='+encodeURIComponent(input.value)+'&page='+pg+'&page_size=100');const part=mm.items||[];mapRows=mapRows.concat(part);if(part.length<100)break;}}catch(_){mapRows=rows;}if(rows.length===0&&Number(x.total||0)===0&&mapRows.length){rows=mapRows.slice(0,25);x={items:rows,page:1,page_size:25,total:mapRows.length,pages:Math.max(1,Math.ceil(mapRows.length/25))};}}if(t==='vehicles'){
  let page=1;
  b.innerHTML='<div class="ssv-card"><div class="ssv-filter-panel"><h3>جست‌وجو و فیلتر خودروهای سرویس مدارس</h3><div class="ssv-filter-grid"><label>جست‌وجوی پلاک، نوع و رنگ<input id="vehicle-search" class="ssv-input" type="search" placeholder="مثلاً ۱۲ ب ۳۴۵ یا ون"></label><label>نوع خودرو<select id="vehicle-type" class="ssv-input"><option value="">همه انواع</option></select></label><label>رنگ خودرو<select id="vehicle-color" class="ssv-input"><option value="">همه رنگ‌ها</option></select></label><label>نوع راننده<select id="vehicle-gender" class="ssv-input"><option value="">همه</option><option>خانم</option><option>آقا</option><option>نامشخص</option></select></label><label>وضعیت گواهی<select id="vehicle-cert" class="ssv-input"><option value="">همه وضعیت‌ها</option><option>معتبر</option><option>نامعتبر</option><option>ارائه نشد</option></select></label><button id="vehicle-clear" class="ssv-row-btn" type="button">پاک‌کردن فیلترها</button></div></div><div class="ssv-actions" style="justify-content:space-between"><strong>فهرست خودروها</strong><button id="vehicle-new">خودروی جدید</button></div><div id="vehicle-list" style="margin-top:12px"></div></div>';
  const input=b.querySelector('#vehicle-search'),list=b.querySelector('#vehicle-list');
  const load=async()=>{
    try{
      const params=new URLSearchParams({search:input.value.trim(),page:String(page),limit:'25',vehicle_type:b.querySelector('#vehicle-type').value,vehicle_color:b.querySelector('#vehicle-color').value,driver_gender:b.querySelector('#vehicle-gender').value,certificate_status:b.querySelector('#vehicle-cert').value});
      const x=await api('/api/school-service/vehicles?'+params.toString());
      list.innerHTML='<div class="ssv-table-wrap"><table class="ssv-table"><thead><tr><th>ردیف</th><th>پلاک</th><th>نوع خودرو</th><th>رنگ</th><th>سرنشین</th><th>راننده</th><th>گواهی</th><th>تعداد بازدید</th><th>آخرین بازدید</th><th>عملیات</th></tr></thead><tbody>'+
      (x.items||[]).map((r,n)=>'<tr><td>'+ssvFa((page-1)*25+n+1)+'</td><td>'+ssvIranPlate(r)+'</td><td>'+esc(r.vehicle_type||'—')+'</td><td>'+esc(r.vehicle_color||'—')+'</td><td>'+ssvFa(r.passenger_front_count||0)+' جلو / '+ssvFa(r.passenger_rear_count||0)+' عقب</td><td><strong>'+esc(r.sepand_driver_name||'راننده نامشخص')+'</strong><div class="ssv-muted">'+esc(r.sepand_driver_national_code||'')+'</div></td><td><span class="ssv-chip">'+esc(r.certificate_status||'نامشخص')+'</span></td><td>'+ssvFa(r.inspection_count||0)+'</td><td><time>'+ssvJalaliDate(r.last_inspection_at)+'</time></td><td><div class="ssv-row-actions"><button class="ssv-row-btn primary" data-edit-v="'+r.id+'">ویرایش</button><button class="ssv-row-btn danger" data-del-v="'+r.id+'">غیرفعال</button></div></td></tr>').join('')+
      ((x.items||[]).length?'':'<tr><td colspan="10"><div class="ssv-empty-state">خودرویی مطابق فیلترهای انتخابی پیدا نشد.</div></td></tr>')+
      '</tbody></table></div><div class="ssv-pager"><button id="vehicle-prev" '+(page<=1?'disabled':'')+'>قبلی</button><span>صفحه '+ssvFa(x.page)+' از '+ssvFa(x.pages)+' — '+ssvFa(x.total)+' خودرو</span><button id="vehicle-next" '+(page>=x.pages?'disabled':'')+'>بعدی</button></div>';
      if(S.access&&!S.access.can_edit)list.querySelectorAll('[data-edit-v]').forEach(x=>x.style.display='none');
      if(S.access&&!S.access.can_delete)list.querySelectorAll('[data-del-v]').forEach(x=>x.style.display='none');
      list.querySelector('#vehicle-prev').onclick=()=>{if(page>1){page--;load()}};
      list.querySelector('#vehicle-next').onclick=()=>{if(page<x.pages){page++;load()}};
      list.querySelectorAll('[data-edit-v]').forEach(btn=>btn.onclick=async()=>{
        const row=(x.items||[]).find(v=>Number(v.id)===Number(btn.dataset.editV)); if(!row)return;
        const html='<div class="ssv-form-grid"><label>پلاک<input class="ssv-input" value="'+esc(row.plate||'')+'" readonly></label><label>نوع خودرو<input id="vf-type" class="ssv-input" value="'+esc(row.vehicle_type||'')+'"></label><label>رنگ خودرو<input id="vf-color" class="ssv-input" value="'+esc(row.vehicle_color||'')+'"></label><label>سرنشین جلو<input id="vf-front" class="ssv-input" type="number" min="0" value="'+Number(row.passenger_front_count||0)+'"></label><label>سرنشین عقب<input id="vf-rear" class="ssv-input" type="number" min="0" value="'+Number(row.passenger_rear_count||0)+'"></label><label>جنسیت راننده<select id="vf-dg" class="ssv-input"><option>نامشخص</option><option>خانم</option><option>آقا</option></select></label><label>وضعیت گواهی<select id="vf-cert" class="ssv-input"><option>ارائه نشد</option><option>معتبر</option><option>نامعتبر</option></select></label></div>';
        ssvModal('ویرایش خودرو',html,async m=>{
          try{await api('/api/school-service/vehicles/'+row.id,{method:'PUT',body:{vehicle_type:m.querySelector('#vf-type').value.trim(),vehicle_color:m.querySelector('#vf-color').value.trim(),passenger_front_count:m.querySelector('#vf-front').value,passenger_rear_count:m.querySelector('#vf-rear').value,driver_gender:m.querySelector('#vf-dg').value,certificate_status:m.querySelector('#vf-cert').value}});await load();return true}catch(e){alert(e.message);return false}
        });
        document.querySelector('.ssv-form-modal #vf-dg').value=row.driver_gender||'نامشخص';document.querySelector('.ssv-form-modal #vf-cert').value=row.certificate_status||'ارائه نشد';
      });
      list.querySelectorAll('[data-del-v]').forEach(btn=>btn.onclick=()=>ssvConfirm('غیرفعال‌سازی خودرو','خودرو از فهرست خودروهای فعال خارج می‌شود و سوابق بازرسی آن حفظ خواهد شد.',async()=>{await api('/api/school-service/vehicles/'+btn.dataset.delV,{method:'DELETE'});load()}));
    }catch(e){list.innerHTML='<div class="ssv-msg">'+esc(e.message||'خطا در دریافت خودروها')+'</div>'}
  };
  b.querySelector('#vehicle-new').style.display='none';
  if(S.access&&!S.access.can_edit)b.querySelector('#vehicle-new').style.display='none';
  input.oninput=()=>{clearTimeout(input._t);input._t=setTimeout(()=>{page=1;load()},250)};
  ['vehicle-type','vehicle-color','vehicle-gender','vehicle-cert'].forEach(id=>b.querySelector('#'+id).onchange=()=>{page=1;load()});
  b.querySelector('#vehicle-clear').onclick=()=>{input.value='';['vehicle-type','vehicle-color','vehicle-gender','vehicle-cert'].forEach(id=>b.querySelector('#'+id).value='');page=1;load()};
  try{
    const meta=(await api('/api/school-service/bootstrap')).meta||{};
    [['vehicle-type',meta.vehicle_types],['vehicle-color',meta.vehicle_colors]].forEach(([id,values])=>{
      const select=b.querySelector('#'+id);
      (values||[]).forEach(value=>{const option=document.createElement('option');option.value=value;option.textContent=value;select.appendChild(option)});
    });
  }catch(_){/* The vehicle list remains usable if optional filter metadata is unavailable. */}
  await load(); return;
}
if(t==='companies')b.querySelector('#ssv-list').innerHTML='<table class="ssv-table"><thead><tr><th>ردیف</th><th>شرکت</th><th>مدیرعامل</th><th>موبایل مدیرعامل</th><th>تلفن ثابت</th><th>تعداد مدارس</th><th>مدارس ثبت‌شده</th><th>نمایندگان</th><th>وضعیت</th><th>پروفایل</th><th>عملیات</th></tr></thead><tbody>'+rows.map((r,i)=>'<tr><td>'+((page-1)*25+i+1)+'</td><td>'+esc(r.name)+'</td><td>'+esc(r.manager_name)+'</td><td>'+esc(r.manager_mobile||'')+'</td><td>'+esc(r.landline_phone||r.phone||'')+'</td><td>'+r.school_count+'</td><td>'+Number(r.registered_school_count||0)+'</td><td>'+Number(r.representative_count||0)+'</td><td>'+esc(r.status||'فعال')+'</td><td>'+(Number(r.profile_complete)?'تکمیل':'ناقص')+'</td><td><div class="ssv-row-actions"><button class="ssv-row-btn primary" data-edit-c="'+r.id+'">ویرایش</button><button class="ssv-row-btn danger" data-del-c="'+r.id+'">حذف</button></div></td></tr>').join('')+'</tbody></table>';else if(t==='schools')b.querySelector('#ssv-list').innerHTML='<div id="ssv-schools-map-block"></div><table class="ssv-table"><thead><tr><th>ردیف</th><th>مدرسه</th><th>کد</th><th>ناحیه</th><th>نوع</th><th>شرکت</th><th>موقعیت</th><th>عملیات</th></tr></thead><tbody>'+rows.map((r,i)=>'<tr><td>'+((page-1)*25+i+1)+'</td><td>'+esc(r.name)+'</td><td>'+esc(r.code||'')+'</td><td>'+esc(r.educational_district)+'</td><td>'+esc(r.gender)+'</td><td>'+esc(r.company_names||'نامشخص')+'</td><td>'+((Number.isFinite(Number(r.latitude))&&Number.isFinite(Number(r.longitude)))?'ثبت شده':'ثبت نشده')+'</td><td><div class="ssv-row-actions"><button class="ssv-row-btn primary" data-edit-s="'+r.id+'">ویرایش</button><button class="ssv-row-btn danger" data-del-s="'+r.id+'">حذف</button></div></td></tr>').join('')+'</tbody></table>';else b.querySelector('#ssv-list').innerHTML='<table class="ssv-table"><thead><tr><th>ردیف</th><th>ناحیه</th><th>شرکت</th><th>مدرسه</th><th>پلاک</th><th>بازرس ثبت‌کننده</th><th>تخلفات</th><th>تاریخ</th><th>عملیات</th></tr></thead><tbody>'+rows.map((r,i)=>'<tr><td>'+((page-1)*25+i+1)+'</td><td>'+esc(r.educational_district)+'</td><td>'+esc(r.company_name||'نامشخص')+'</td><td>'+esc(r.school_name||'نامشخص')+'</td><td>'+[r.plate_three,r.plate_letter,r.plate_two,'ایران',r.plate_region_code].filter(Boolean).join(' ')+'</td><td>'+esc(r.inspector_name||'نامشخص')+'</td><td>'+esc((r.violations||[]).filter(v=>!isCertificateViolation(v)).join('، '))+'</td><td>'+esc(r.violation_date)+' '+esc(r.violation_time)+'</td><td><div class="ssv-row-actions"><button class="ssv-row-btn" data-view="'+r.id+'">جزئیات</button><button class="ssv-row-btn primary" data-edit="'+r.id+'">ویرایش</button><button class="ssv-row-btn danger" data-del="'+r.id+'">حذف</button></div></td></tr>').join('')+'</tbody></table>';
if(isIns){b.querySelector('#ssv-list').innerHTML=ssvGroupedInspectionTable(rows,x,page);b.querySelectorAll('[data-plate-visits]').forEach(button=>button.onclick=()=>ssvShowPlateVisits(rows[Number(button.dataset.plateVisits)],button));}
if(t==='schools'){const mapBlock=b.querySelector('#ssv-schools-map-block');if(mapBlock)mountSchoolMap(mapBlock,mapRows)};if(S.access){if(!S.access.can_create)b.querySelectorAll('#ssv-new,#ssv-add').forEach(x=>x.style.display='none');if(!S.access.can_edit)b.querySelectorAll('[data-edit],[data-edit-c],[data-edit-s]').forEach(x=>x.style.display='none');if(!S.access.can_delete)b.querySelectorAll('[data-del],[data-del-c],[data-del-s]').forEach(x=>x.style.display='none');}b.querySelector('#ssv-list').insertAdjacentHTML('beforeend','<div class="ssv-pager"><button id="ssv-prev" '+(page<=1?'disabled':'')+'>قبلی</button><span>صفحه '+ssvFa(x.page)+' از '+ssvFa(x.pages)+' — '+ssvFa(x.total)+' '+(isIns?'پلاک':'مورد')+'</span><button id="ssv-next" '+(page>=x.pages?'disabled':'')+'>بعدی</button></div>');
b.querySelector('#ssv-prev').onclick=()=>{if(page>1){page--;load()}};
b.querySelector('#ssv-next').onclick=()=>{if(page<x.pages){page++;load()}};
b.querySelectorAll('[data-view]').forEach(x=>x.onclick=async()=>{const r=await api('/api/school-service/inspections/'+x.dataset.view);const old=document.getElementById('ssv-detail-modal');if(old)old.remove();const photo=(r.photos||[])[0],src=photo?(photo.file_path||''):'';const m=document.createElement('div');m.id='ssv-detail-modal';m.style.cssText='position:fixed;inset:0;z-index:999999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:20px';m.innerHTML='<div style="background:#fff;border-radius:16px;max-width:720px;width:100%;max-height:90vh;overflow:auto;padding:18px;direction:rtl"><div style="display:flex;justify-content:space-between;align-items:center"><h3 style="margin:0">جزئیات بازدید</h3><button id="ssv-detail-close">بستن</button></div><p>بازرس ثبت‌کننده: '+esc(r.inspector_name||'نامشخص')+'<br>ناحیه: '+esc(r.educational_district||'نامشخص')+'<br>مدرسه: '+esc(r.school_name||'نامشخص')+'<br>شرکت: '+esc(r.company_name||'نامشخص')+'<br>پلاک: '+esc(r.plate||'')+'<br>تخلفات: '+esc((r.violations||[]).map(v=>v.title).join('، ')||'')+'<br>محل: '+esc(r.location_text||'')+'<br>توضیحات: '+esc(r.description||'')+'</p>'+(src?'<img src="'+esc(src)+'" style="display:block;width:100%;max-height:420px;object-fit:contain;border-radius:12px;background:#f2f4f7" alt="تصویر خودروی بازدیدشده">':'<div class="ssv-msg">تصویر خودرو ثبت نشده است.</div>')+'</div>';document.body.appendChild(m);m.querySelector('#ssv-detail-close').onclick=()=>m.remove();m.onclick=e=>{if(e.target===m)m.remove()}});
b.querySelectorAll('[data-view]').forEach(x=>x.onclick=()=>ssvShowInspection(x.dataset.view));
b.querySelectorAll('[data-edit]').forEach(x=>x.onclick=async()=>{S.editing=await api('/api/school-service/inspections/'+x.dataset.edit);render('create')});
b.querySelectorAll('[data-del]').forEach(x=>x.onclick=()=>ssvConfirm('حذف بازدید','این بازدید و تخلفات وابسته به آن حذف می‌شود.',async()=>{await api('/api/school-service/inspections/'+x.dataset.del,{method:'DELETE'});load()}));
b.querySelectorAll('[data-del-c]').forEach(x=>x.onclick=()=>ssvConfirm('غیرفعال‌سازی شرکت','شرکت از فهرست فعال خارج می‌شود و سوابق قبلی حفظ خواهد شد.',async()=>{await api('/api/school-service/companies/'+x.dataset.delC,{method:'DELETE'});load()}));
b.querySelectorAll('[data-del-s]').forEach(x=>x.onclick=()=>ssvConfirm('غیرفعال‌سازی مدرسه','مدرسه از فهرست فعال خارج می‌شود و سوابق قبلی حفظ خواهد شد.',async()=>{await api('/api/school-service/schools/'+x.dataset.delS,{method:'DELETE'});load()}));
b.querySelectorAll('[data-edit-c]').forEach(x=>x.onclick=async()=>{const rows2=(await api('/api/school-service/companies?search=')).items||[];const r=rows2.find(z=>Number(z.id)===Number(x.dataset.editC));if(r)ssvEntityForm('companies',r,load)});
b.querySelectorAll('[data-edit-s]').forEach(x=>x.onclick=async()=>{const rows2=(await api('/api/school-service/schools?search=')).items||[];const r=rows2.find(z=>Number(z.id)===Number(x.dataset.editS));if(r)ssvEntityForm('schools',r,load)});
};input.oninput=()=>{clearTimeout(input._t);input._t=setTimeout(()=>{page=1;load()},250)};await load();}catch(e){b.innerHTML='<div class="ssv-msg">'+esc(e.message||'خطا در دریافت اطلاعات')+'</div>'}}
window.openSchoolService = open;
window.closeSchoolService = close;
/* منوی سرویس مدارس توسط پنل React و در ساختار اصلی سایدبار ساخته می‌شود.
   Launcher باید در خود bundle اصلی تعریف شود؛ در غیر این صورت VIEWS هنگام ساخت پنل
   به SchoolServiceLauncher ارجاع می‌دهد ولی فایل school-service-admin.js هنوز اجرا نشده است. */
})();

function SchoolServiceLauncher(){
  const hostRef=useRef(null);
  const [error,setError]=useState("");
  useEffect(()=>{
    let alive=true;
    const host=hostRef.current;
    if(!host)return;
    Promise.resolve()
      .then(()=>window.openSchoolService(host))
      .catch(e=>{if(alive)setError(e&&e.message?e.message:"خطا در بارگذاری سرویس مدارس");});
    return()=>{alive=false;try{window.closeSchoolService&&window.closeSchoolService()}catch(_){}};
  },[]);
  return <div ref={hostRef} className="ssv-page-host admin-workspace-page" style={{minHeight:"calc(100vh - 100px)"}}>
    {error?<div className="ssv-msg">{error}</div>:null}
  </div>;
}



function SchoolComplaintsLauncher(){
 const [Component,setComponent]=useState(null),[error,setError]=useState("");
 useEffect(()=>{
  let alive=true;
  if(!document.querySelector('link[data-school-complaints]')){const css=document.createElement("link");css.rel="stylesheet";css.href="/assets/school-complaints-admin.css?v=20261126.school-dates";css.dataset.schoolComplaints="1";document.head.appendChild(css);}
  const ready=()=>{if(alive&&typeof window.KhatyarSchoolComplaints==="function")setComponent(()=>window.KhatyarSchoolComplaints);else if(alive)setError("رابط شکایات بارگذاری نشد");};
  if(window.KhatyarSchoolComplaints){ready();return()=>{alive=false;};}
  const script=document.createElement("script");script.src="/assets/school-complaints-admin.js?v=20261126.school-dates";script.onload=ready;script.onerror=()=>{if(alive)setError("خطا در دریافت ماژول شکایات");};document.head.appendChild(script);
  return()=>{alive=false;script.onload=null;script.onerror=null;};
 },[]);
 return Component?<Component get={GET} send={SEND} DatePicker={JDate}/>:<div className="card-p" role="status">{error||"در حال بارگذاری شکایات سرویس مدارس..."}</div>;
}

function ComplaintsLauncher(){
  const hostRef=useRef(null);
  const [error,setError]=useState("");
  useEffect(()=>{
    let alive=true;
    const host=hostRef.current;
    if(!host)return;
    const loadModule=()=>new Promise((resolve,reject)=>{
      if(typeof window.openComplaints==="function")return resolve();
      const src="/assets/complaints-panel.js?v=20261102.complaint-a4-receiver3";
      const existing=[...document.scripts].find(s=>String(s.src||"").includes("/assets/complaints-panel.js"));
      if(existing){
        const started=Date.now();
        const wait=()=>{
          if(typeof window.openComplaints==="function")return resolve();
          if(Date.now()-started>8000)return reject(new Error("ماژول شکایات بارگذاری نشد."));
          setTimeout(wait,100);
        };
        wait(); return;
      }
      const s=document.createElement("script");
      s.src=src; s.async=true;
      s.onload=()=>{
        if(typeof window.openComplaints==="function")resolve();
        else reject(new Error("ماژول شکایات بارگذاری شد اما رابط آن آماده نشد."));
      };
      s.onerror=()=>reject(new Error("فایل ماژول شکایات از سرور دریافت نشد."));
      document.head.appendChild(s);
    });
    loadModule()
      .then(()=>window.openComplaints(host))
      .catch(e=>{if(alive)setError(e&&e.message?e.message:"خطا در بارگذاری شکایات تاکسیرانان");});
    return()=>{alive=false;try{window.closeComplaints&&window.closeComplaints()}catch(_){}};
  },[]);
  return <div ref={hostRef} className="khc-page-host admin-workspace-page" style={{minHeight:"calc(100vh - 100px)"}}>
    {error?<div className="ssv-msg">{error}</div>:null}
  </div>;
}


function PersonnelLeaveReport(){
  const [data,setData]=useState({rows:[],periods:[],requests:[]});
  const [period,setPeriod]=useState(""); const [tab,setTab]=useState("all");
  const [selectedId,setSelectedId]=useState(0); const [query,setQuery]=useState("");
  const [busy,setBusy]=useState(false); const [error,setError]=useState("");
  const [exportBusy,setExportBusy]=useState(false); const [exportError,setExportError]=useState("");
  const load=async(nextPeriod)=>{
    setBusy(true);setError("");setExportError("");
    try{const qs=nextPeriod?"?"+nextPeriod:"";const d=await GET("/admin/personnel-leave-report"+qs,{ttl:0});
      setData(d);const chosen=nextPeriod||(d.year&&d.month?`year=${d.year}&month=${d.month}`:"");setPeriod(chosen);
      if(selectedId&&!(d.rows||[]).some(x=>+x.snapshot_id===+selectedId))setSelectedId(0);
    }catch(e){setError(e.message||"دریافت گزارش مرخصی ناموفق بود")}finally{setBusy(false)}
  };
  useEffect(()=>{load("")},[]);
  const selectPeriod=(v)=>{setSelectedId(0);setTab("all");setPeriod(v);load(v)};
  const selectPerson=async(row)=>{setSelectedId(+row.snapshot_id);setTab("detail");setBusy(true);setError("");
    try{const q=`?year=${encodeURIComponent(row.period_year)}&month=${encodeURIComponent(row.period_month)}&snapshot_id=${encodeURIComponent(row.snapshot_id)}`;setData(await GET("/admin/personnel-leave-report"+q,{ttl:0}))}
    catch(e){setError(e.message||"دریافت جزئیات ناموفق بود")}finally{setBusy(false)}
  };
  const rows=data.rows||[];const selected=data.selected||rows.find(x=>+x.snapshot_id===selectedId)||null;
  const filtered=rows.filter(r=>`${r.name||r.personnel_name} ${r.personnel_code} ${r.role_title||""}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const mins=v=>{const n=Number(v||0),sign=n<0?"−":"",a=Math.abs(n);return sign+String(Math.floor(a/60)).padStart(2,"0")+":"+String(a%60).padStart(2,"0")};
  const optionalMins=v=>v==null?"—":mins(v);
  const count=v=>fa(Number(v||0));
  const requestStatus=status=>({pending:"در انتظار بررسی",approved:"تأییدشده",rejected:"ردشده",canceled:"لغوشده",cancelled:"لغوشده",draft:"پیش‌نویس"}[String(status||"").toLowerCase()]||"وضعیت نامشخص");
  const currentStatus=r=>({ready:"محاسبه تا امروز",missing_employment_start:"تاریخ شروع ثبت نشده؛ اعتبار جدید محاسبه نشد",missing_work_policy:"سیاست کاری فعال موجود نیست",unlinked:"اتصال به حساب کاربری ندارد",no_current_snapshot:"snapshot جاری موجود نیست",missing_carry_snapshot:"ماندهٔ پایان سال قبل برای بررسی انتقال ثبت نشده؛ انتقال صفر لحاظ شد",ambiguous_current_snapshot:"چند snapshot جاری؛ محاسبه متوقف شد",invalid_employment_or_snapshot_date:"تاریخ استخدام یا مبنا نامعتبر است",not_started:"شروع همکاری در آینده است",current_balance_unavailable:"محاسبه جاری در دسترس نیست"}[r.current_annual_status]||"—");
  const serviceLabel=r=>r.current_annual_service_months==null?"—":`${fa(Math.floor(Number(r.current_annual_service_months)/12))} سال و ${fa(Number(r.current_annual_service_months)%12)} ماه`;
  const showAll=()=>{setTab("all");if(tab==="detail"){setSelectedId(0);load(period)}};
  const exportReport=async(kind)=>{
    if(exportBusy)return;
    if(kind==="detail"&&!selected)return;
    const params=new URLSearchParams(period||"");
    if(!params.has("year")&&data.year){params.set("year",data.year);params.set("month",data.month)}
    params.set("export",kind);
    if(kind==="all"&&query.trim())params.set("q",query.trim());
    if(kind==="detail")params.set("snapshot_id",selected.snapshot_id);
    const base=`گزارش_مرخصی_${data.year||""}_${data.month||""}`;
    const filename=kind==="detail"?`${base}_${String(selected.personnel_code||selected.snapshot_id).replace(/[\\/:*?"<>|]/g,"-")}.xlsx`:`${base}_تا_${String(rows[0]?.current_annual_as_of||"امروز").replace(/[\\/:*?"<>|]/g,"-")}.xlsx`;
    setExportBusy(true);setExportError("");
    try{await downloadProtectedFile(`/admin/personnel-leave-report?${params.toString()}`,filename)}
    catch(e){setExportError(e.message||"ساخت خروجی Excel ناموفق بود")}
    finally{setExportBusy(false)}
  };
  const th={padding:"9px 8px",borderBottom:"2px solid var(--line)",whiteSpace:"nowrap",fontSize:12,textAlign:"right"};
  const td={padding:"8px",borderBottom:"1px solid var(--line)",fontSize:12,whiteSpace:"nowrap"};
  const headers=["نام و نام خانوادگی","کد پرسنلی","سمت","مجاز ماهانهٔ مبنا","مصرف ماهانهٔ مبنا","تعداد ماهانهٔ مبنا","مانده ماهانهٔ مبنا","مجاز سالانهٔ مبنا","مصرف سالانهٔ مبنا","تعداد سالانهٔ مبنا","مانده سالانهٔ مبنا","مجاز تا امروز","مصرف سال جاری تا امروز","مانده تا امروز","قابل استفاده","وضعیت محاسبه"];
  const valueRow=r=>[r.name||r.personnel_name,r.personnel_code,r.role_title||"—",mins(r.monthly_allowed_min),mins(r.monthly_used_min),count(r.monthly_used_count),mins(r.monthly_balance_min),mins(r.yearly_allowed_min),mins(r.yearly_used_min),count(r.yearly_used_count),mins(r.yearly_balance_min),optionalMins(r.current_annual_allowed_min),optionalMins(r.current_annual_used_min),optionalMins(r.current_annual_remaining_min),optionalMins(r.current_annual_available_min),currentStatus(r)];
  const retry=()=>{const row=rows.find(item=>+item.snapshot_id===selectedId);if(selectedId&&row)selectPerson(row);else load(period)};
  return <div className="panel admin-workspace-page personnel-leave-page" dir="rtl" aria-busy={busy}>
    <div className="workspace-section-heading"><div><span>منابع انسانی</span><h3>گزارش مرخصی پرسنل</h3><p>{busy?"در حال دریافت اطلاعات دوره…":<>مبنای تاریخی: {data.through_jdate||"—"} · ماندهٔ جاری تا {rows[0]?.current_annual_as_of||"—"} · مدت‌ها به‌صورت ساعت:دقیقه</>}</p></div><div className="row" style={{gap:8,flexWrap:"wrap"}}><select className="input" aria-label="انتخاب دوره گزارش مرخصی" value={period} disabled={busy} onChange={e=>selectPeriod(e.target.value)} style={{minWidth:190}}>{data.periods.map(p=>{const v=`year=${p.year}&month=${p.month}`;return <option key={v} value={v}>{fa(p.year)}/{fa(String(p.month).padStart(2,"0"))} · تا {p.through_jdate}</option>})}</select><button className="btn g" disabled={busy} onClick={()=>load(period)}>بازخوانی</button></div></div>
    {!busy&&!error&&<div className="row" style={{gap:8,marginTop:14,flexWrap:"wrap"}} role="group" aria-label="نمایش و خروجی گزارش مرخصی"><button className={`btn ${tab==="all"?"p":""}`} aria-pressed={tab==="all"} onClick={showAll}>گزارش کلی همهٔ نیروها ({count(rows.length)})</button><button className={`btn ${tab==="detail"?"p":""}`} aria-pressed={tab==="detail"} onClick={()=>setTab("detail")} disabled={!selected}>جزئیات مرخصی یک پرسنل</button>{tab==="all"?<><input className="input" aria-label="جستجوی نام یا کد پرسنلی" placeholder="جستجوی نام یا کد پرسنلی" value={query} onChange={e=>setQuery(e.target.value)} style={{maxWidth:260}}/><button className="btn" onClick={()=>exportReport("all")} disabled={!filtered.length||exportBusy}>{exportBusy?"در حال آماده‌سازی Excel…":"دانلود Excel کلی"}</button></>:<button className="btn" onClick={()=>exportReport("detail")} disabled={!selected||exportBusy}>{exportBusy?"در حال آماده‌سازی Excel…":"دانلود Excel جزئیات"}</button>}</div>}
    {error&&<div className="workspace-inline-error" role="alert" style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><span>{error}</span><button className="btn g" onClick={retry}>تلاش دوباره</button></div>}
    {exportError&&<p className="workspace-inline-error" role="alert">{exportError}</p>}
    {busy&&<div className="workspace-empty-state" role="status" aria-live="polite">در حال دریافت گزارش مرخصی و محاسبهٔ مانده…</div>}
    {!busy&&!error&&tab==="all"&&<div className="table-wrap workspace-wide-table personnel-leave-table" role="region" aria-label="گزارش کلی مرخصی؛ قابل پیمایش افقی" tabIndex={0}><table style={{borderCollapse:"collapse",width:"100%",minWidth:1120}}><thead style={{position:"sticky",top:0,background:"var(--paper)",zIndex:1}}><tr>{headers.map(h=><th key={h} style={th}>{h}</th>)}</tr></thead><tbody>{filtered.map(r=><tr key={r.snapshot_id} style={{background:+r.snapshot_id===selectedId?"var(--brand-soft)":""}}>{valueRow(r).map((v,i)=><td key={i} style={td}>{i===0?<button type="button" className="personnel-leave-detail-link" onClick={()=>selectPerson(r)} aria-label={"مشاهده جزئیات مرخصی "+v}>{v}</button>:v}</td>)}</tr>)}</tbody></table>{!rows.length&&<p className="workspace-empty-state">برای این دوره داده‌ای ثبت نشده است.</p>}{rows.length>0&&!filtered.length&&<p className="workspace-empty-state">موردی با این جستجو یافت نشد. <button className="btn g" onClick={()=>setQuery("")}>پاک‌کردن جستجو</button></p>}</div>}
    {!busy&&!error&&tab==="detail"&&!selected&&<p className="muted" style={{marginTop:14}}>برای مشاهدهٔ جزئیات، یک نفر را از گزارش کلی انتخاب کنید.</p>}
    {!busy&&!error&&tab==="detail"&&selected&&<div style={{marginTop:14}}>
      <div className="row" style={{justifyContent:"space-between",flexWrap:"wrap",gap:10}}><div><b>{selected.name||selected.personnel_name}</b><span className="muted" style={{marginRight:10}}>کد {selected.personnel_code} · {selected.role_title||"سمت نامشخص"}</span></div>{!data.requests_available&&<span className="muted" style={{fontSize:12}}>این ردیف هنوز به حساب کاربری یکتا متصل نیست؛ سوابق درخواست سامانه در دسترس نیست.</span>}</div>
      <div style={{overflow:"auto",marginTop:10}}><table style={{borderCollapse:"collapse",width:"100%"}}><thead><tr>{headers.slice(3).map(h=><th key={h} style={th}>{h}</th>)}</tr></thead><tbody><tr>{valueRow(selected).slice(3).map((v,i)=><td key={i} style={td}>{v}</td>)}</tr></tbody></table></div>
      <h4 style={{marginTop:18}}>درخواست‌های ثبت‌شده تا پایان ماه جاری ({data.requests_through_jdate||"—"})</h4>
      {!data.requests_available?<p className="muted" style={{fontSize:12}}>برای مشاهدهٔ سوابق درخواست، این پرسنل باید در فایل SQL به حساب کاربری یکتا متصل شود.</p>:<div style={{overflow:"auto",maxHeight:360,marginTop:8}}><table style={{borderCollapse:"collapse",width:"100%",minWidth:850}}><thead style={{position:"sticky",top:0,background:"var(--paper)"}}><tr>{["نوع","از تاریخ","تا تاریخ","ساعت","مدت (دقیقه)","وضعیت","دلیل"].map(h=><th key={h} style={th}>{h}</th>)}</tr></thead><tbody>{(data.requests||[]).map(x=><tr key={x.id}>{[({annual:"استحقاقی",sick:"استعلاجی",unpaid:"بدون حقوق"})[x.type]||x.type,x.from_jdate||x.the_date||"—",x.to_jdate||x.the_date||"—",[x.from_time,x.to_time].filter(Boolean).join(" تا ")||"—",count(x.minutes),requestStatus(x.status),x.reason||"—"].map((v,i)=><td key={i} style={td}>{v}</td>)}</tr>)}</tbody></table>{!data.requests?.length&&<p className="muted" style={{padding:12}}>درخواست مرخصی ثبت‌شده‌ای تا پایان ماه جاری یافت نشد.</p>}</div>}
      <p className="muted" style={{fontSize:12,marginTop:10}}>تاریخ شروع به کار: {selected.current_annual_employment_start_date||"ثبت نشده"} · سابقهٔ محاسباتی: {serviceLabel(selected)} · شروع دوره سال جاری: {selected.current_annual_period_start_jdate||"—"} · مانده مبنای جاری: {optionalMins(selected.current_annual_base_balance_min)} · نرخ ماهانهٔ سیاست: {optionalMins(selected.current_annual_monthly_accrual_min)} · مانده انتقالی ابتدای سال: {optionalMins(selected.current_annual_carry_in_min)} از سقف انتقال سیاست کاری {optionalMins(selected.current_annual_carry_limit_min)} · ماه‌های مشمول: {selected.current_annual_accrued_months==null?"—":count(selected.current_annual_accrued_months)} · روزهای مشمول سال جاری: {selected.current_annual_accrued_days==null?"—":count(selected.current_annual_accrued_days)} · اعتبار سال جاری: {optionalMins(selected.current_annual_accrued_min)} · آخرین snapshot: {selected.current_annual_snapshot_through||"ندارد"} · محاسبه تا: {selected.current_annual_as_of||"—"}</p>
      <h4 style={{marginTop:18}}>درخواست‌های استحقاقی اثرگذار بر ماندهٔ جاری تا پایان ماه جاری</h4>
      <div style={{overflow:"auto",maxHeight:300,marginTop:8}}><table style={{borderCollapse:"collapse",width:"100%",minWidth:850}}><thead style={{position:"sticky",top:0,background:"var(--paper)"}}><tr>{["از تاریخ","تا تاریخ","ساعت","مدت (دقیقه)","وضعیت","دلیل"].map(h=><th key={h} style={th}>{h}</th>)}</tr></thead><tbody>{(data.current_requests||[]).map(x=><tr key={x.id}>{[x.from_jdate||x.the_date||"—",x.to_jdate||x.the_date||"—",[x.from_time,x.to_time].filter(Boolean).join(" تا ")||"—",count(x.minutes),requestStatus(x.status),x.reason||"—"].map((v,i)=><td key={i} style={td}>{v}</td>)}</tr>)}</tbody></table>{!data.current_requests?.length&&<p className="muted" style={{padding:12}}>درخواست استحقاقی تأییدشده یا در انتظار پس از مبنا و تا پایان ماه جاری یافت نشد.</p>}</div>
    </div>}
    {!busy&&!error&&<section aria-label="مبنای محاسبه مرخصی" style={{borderTop:"1px solid var(--line)",marginTop:16,paddingTop:12,fontSize:12}}><p className="muted"><b>مبنای محاسبه:</b> ماندهٔ مرخصی تا امروز محاسبه می‌شود. مانده با شروع هر سال شمسی بازنشانی می‌شود؛ برای استخدام‌های همین سال، روز شروع کار هم در اعتبار روزشمار لحاظ می‌شود.</p><details><summary style={{cursor:"pointer",fontWeight:600}}>جزئیات انتقال، مصرف و وضعیت داده‌ها</summary><p className="muted" style={{marginTop:8}}>ماندهٔ مثبت پایان سال قبل فقط تا سقف «انتقال به سال بعد» سیاست کاری منتقل می‌شود. اگر snapshot پایان سال قبل موجود نباشد، انتقال قابل راستی‌آزمایی نیست و صفر لحاظ می‌شود. مرخصی تأییدشدهٔ مصرف‌شده تا امروز از مانده کم می‌شود؛ مرخصی تأییدشدهٔ آینده و درخواست‌های در انتظار فقط از «قابل استفاده» کم می‌شوند. سقف‌های مجاز درخواست در سال و ماه از سیاست کاری خوانده می‌شوند و با سقف انتقال متفاوت‌اند. اگر تاریخ شروع یا سیاست کاری موجود نباشد، اعتبار جدید حدس زده نمی‌شود. مقادیر منفی حفظ شده‌اند.</p></details></section>}
  </div>;
}


// Print-only A4 landscape layout, based on the supplied Finto invoice sample.
// This is a local sales invoice; it does not replace a tax-authority invoice.
function buildFintoInvoiceHtml(invoice,seller){
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const digits=v=>String(v??"").replace(/[0-9]/g,d=>"۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
  const number=v=>Number(v||0).toLocaleString("fa-IR");
  const buyer=typeof invoice.company_snapshot==="string"?JSON.parse(invoice.company_snapshot||"{}"):invoice.company_snapshot||{};
  const signer=(typeof invoice.signer_snapshot==="string"?JSON.parse(invoice.signer_snapshot||"null"):invoice.signer_snapshot)||buyer._invoice_signer||null;
  const signatureSrc=buyer._include_signature_image===false?"":(signer?.signature_data||"/assets/invoices/sample-signature.jpg");
  const items=typeof invoice.line_items==="string"?JSON.parse(invoice.line_items||"[]"):invoice.line_items||[];
  const label=(title,value)=>`<span><b>${title}:</b> ${esc(digits(value||" "))}</span>`;
  const party=(title,entity,isSeller)=>`<section class="party"><h2>${title}</h2><div class="party-grid">
    ${label("نام شخص حقیقی/حقوقی",isSeller?entity.name:entity.company_name)}${label("شماره اقتصادی",entity.economic_code)}${label("شماره ثبت",entity.registration_number)}
    ${label("نشانی کامل",entity.address)}${label("استان",entity.province)}${label("شهر",entity.city)}
    ${label("شناسه ملی",entity.national_id)}${label("کدپستی ۱۰ رقمی",entity.postal_code)}${label("شماره تلفن",entity.phone)}
  </div></section>`;
  const subtotal=Number(invoice.subtotal_rial||0),discount=Number(invoice.discount_rial||0),tax=Number(invoice.tax_rial||0);
  let assignedDiscount=0,assignedTax=0;
  const rows=(Array.isArray(items)?items:[]).map((item,index,arr)=>{
    const amount=Number(item.total_rial??Number(item.quantity||0)*Number(item.unit_price_rial||0));
    const share=subtotal>0?amount/subtotal:0;
    const rowDiscount=index===arr.length-1?discount-assignedDiscount:Math.round(discount*share);
    const rowTax=index===arr.length-1?tax-assignedTax:Math.round(tax*share);
    assignedDiscount+=rowDiscount;assignedTax+=rowTax;
    return `<tr><td>${number(index+1)}</td><td></td><td class="description">${esc(digits(item.title))}</td><td>${number(item.quantity)}</td><td>عدد</td><td>${number(item.unit_price_rial)}</td><td>${number(amount)}</td><td>${number(rowDiscount)}</td><td>${number(amount-rowDiscount)}</td><td>${number(rowTax)}</td><td>${number(amount-rowDiscount+rowTax)}</td></tr>`;
  }).join("");
  const date=String(invoice.issued_date||"").replace(/-/g,"/");
  return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="UTF-8"><title>صورتحساب ${esc(invoice.invoice_number)}</title><style>
  @page{size:A4 landscape;margin:11mm 10mm}*{box-sizing:border-box}body{margin:0;color:#111;font-family:Tahoma,Arial,sans-serif;font-size:10px;direction:rtl;background:#fff}h1,h2,p{margin:0}header{height:63px;display:grid;grid-template-columns:1fr 1fr 1fr;align-items:start}header h1{text-align:center;font-size:15px;margin-top:4px}header .page{text-align:right;font-size:11px}header .meta{display:grid;grid-template-columns:90px 110px;gap:3px 6px;align-items:center;justify-content:end;text-align:right}header .meta strong{border:1px solid #333;text-align:center;padding:3px;font-size:11px;font-weight:400;direction:ltr}.party{border:1px solid #222;margin-bottom:2px}.party h2,.section-heading{font-size:12px;text-align:center;border-bottom:2px solid #222;padding:5px;font-weight:700}.party-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px 16px;padding:9px 7px;min-height:65px}.party-grid span{white-space:normal;overflow-wrap:anywhere}.party-grid b{font-weight:500}.section-heading{border:1px solid #222;margin-top:2px}table{width:100%;border-collapse:collapse;table-layout:fixed;direction:rtl;font-size:9px}th,td{border:1px solid #111;text-align:center;padding:6px 3px;vertical-align:middle}th{height:52px;font-weight:700}td{height:47px}td.description{text-align:right;line-height:1.7;overflow-wrap:anywhere}table th:nth-child(1){width:3%}table th:nth-child(2){width:5%}table th:nth-child(3){width:21%}table th:nth-child(4){width:7%}table th:nth-child(5){width:7%}table th:nth-child(6){width:9%}table th:nth-child(7){width:9%}table th:nth-child(8){width:7%}table th:nth-child(9){width:11%}table th:nth-child(10){width:10%}table th:nth-child(11){width:11%}tfoot td{height:30px;font-weight:700}tfoot .words{text-align:right;font-weight:400}.conditions{width:50%;margin-right:0;margin-left:auto;border:1px solid #222;font-size:11px}.conditions>div{padding:6px;border-bottom:1px solid #222}.conditions>div:last-child{border-bottom:0;min-height:33px}.signatures{display:flex;justify-content:space-between;min-height:135px;align-items:flex-end;padding:0 55px 8px}.signatures span{width:38%;text-align:center;font-size:12px}.disclaimer{font-size:8px;text-align:center;color:#555;margin-top:5px}.actions{padding:10px;text-align:center}@media print{.actions{display:none}thead{display:table-header-group}tr{break-inside:avoid}}@media screen{body{max-width:1180px;margin:15px auto;padding:14px}.actions button{padding:8px 18px}}
  @font-face{font-family:InvoiceVazir;src:url('/assets/fonts/Vazirmatn-Regular.ttf') format('truetype');font-weight:400;font-display:swap}@font-face{font-family:InvoiceVazir;src:url('/assets/fonts/Vazirmatn-Bold.ttf') format('truetype');font-weight:700;font-display:swap}body{font-family:InvoiceVazir,Tahoma,sans-serif}.signatures{align-items:flex-start;padding-top:12px;min-height:145px}.signature-person{display:block;margin-top:6px;font-weight:700}.signature-role{display:block;margin-top:3px;font-size:10px}.signature-sample{display:block;width:115px;height:82px;object-fit:contain;margin:4px auto 0;mix-blend-mode:multiply}.signature-caption{display:block;font-size:8px;color:#666}
  </style></head><body><header><div class="page">صفحه ۱ از ۱</div><h1>صورتحساب فروش کالا و خدمات</h1><div class="meta"><span>شماره سریال:</span><strong>${esc(digits(invoice.invoice_number))}</strong><span>تاریخ:</span><strong>${esc(digits(date))}</strong></div></header>
  ${party("مشخصات فروشنده",seller,true)}${party("مشخصات خریدار",buyer,false)}<h2 class="section-heading">مشخصات کالا یا خدمات مورد معامله</h2>
  <table><thead><tr><th>ردیف</th><th>کد کالا</th><th>شرح کالا یا خدمات</th><th>تعداد/مقدار</th><th>واحد اندازه‌گیری</th><th>مبلغ واحد (ریال)</th><th>مبلغ کل (ریال)</th><th>مبلغ تخفیف</th><th>مبلغ کل پس از تخفیف (ریال)</th><th>جمع عوارض و مالیات (ریال)</th><th>مبلغ کل بعلاوه مالیات و عوارض (ریال)</th></tr></thead><tbody>${rows}</tbody><tfoot><tr><td colspan="6" class="words">جمع کل به حروف: —</td><td>${number(subtotal)}</td><td>${number(discount)}</td><td>${number(subtotal-discount)}</td><td>${number(tax)}</td><td>${number(invoice.total_rial)}</td></tr></tfoot></table>
  <div class="conditions"><div>شرایط و نحوه فروش: نقدی ☐　غیرنقدی ☐</div><div>توضیحات: ${esc(invoice.description||"")}</div></div>
  <div class="signatures"><span>مهر و امضای فروشنده:${signer?`<b class="signature-person">${esc(signer.full_name)}</b><small class="signature-role">${esc(signer.job_title||"")}</small>`:""}${signatureSrc?`<img class="signature-sample" src="${esc(signatureSrc)}" alt="امضا">`:""}</span><span>مهر و امضای خریدار:</span></div><div class="disclaimer">این فاکتور داخلی است و جایگزین صورتحساب الکترونیکی سامانه مؤدیان نیست.</div><div class="actions"><button onclick="window.print()">چاپ / ذخیره PDF</button></div></body></html>`;
}
function SubscriptionInvoicesAdmin(){
  const [invoiceTab,setInvoiceTab]=useState("finto");
  const [companyNotice,setCompanyNotice]=useState("");
  const [seller,setSeller]=useState(()=>{try{return JSON.parse(localStorage.getItem("khatyar.finto.invoice.seller.v1")||"{}")||{};}catch(_){return {};}});
  const updateSeller=(key,value)=>setSeller(prev=>{const next={...prev,[key]:value};try{localStorage.setItem("khatyar.finto.invoice.seller.v1",JSON.stringify(next));}catch(_){}return next;});
  const [companies,setCompanies]=useState([]);
  const [signers,setSigners]=useState([]);
  const [signerForm,setSignerForm]=useState({id:"",full_name:"",job_title:"",signature_data:""});
  const [invoices,setInvoices]=useState([]);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [filter,setFilter]=useState("");
  const [activeInvoice,setActiveInvoice]=useState(null);
  const [companyForm,setCompanyForm]=useState({company_name:"",national_id:"",economic_code:"",phone:"",address:""});
  const [draft,setDraft]=useState({company_id:"",signer_id:"",include_signature_image:true,issued_date:(()=>{const t=todayJ();return String(t[0])+"-"+String(t[1]).padStart(2,"0")+"-"+String(t[2]).padStart(2,"0");})(),due_date:"",description:"",discount_rial:"0",tax_percent:"0",items:[{title:"حق اشتراک سامانه خطیار (ماهانه)",quantity:1,unit_price_rial:"0"}]});
  const money=v=>fa(Number(v||0).toLocaleString("en-US"))+" ریال";
  const refresh=async()=>{
    try{
      const [c,i,s]=await Promise.all([GET("/admin/subscription-customers"),GET("/admin/subscription-invoices"),GET("/admin/invoice-signers")]);
      setCompanies(Array.isArray(c)?c:[]);setInvoices(Array.isArray(i)?i:[]);setSigners(Array.isArray(s)?s:[]);setError("");
    }catch(e){setError(e.message||"بازیابی فاکتورها ناموفق بود");}
  };
  useEffect(()=>{refresh();},[]);
  const saveSigner=async()=>{
    if(signerForm.full_name.trim().length<2){setError("نام امضاکننده را وارد کنید.");return;}
    setBusy(true);
    try{
      const path=signerForm.id?"/admin/invoice-signers/"+signerForm.id:"/admin/invoice-signers";
      const result=await SEND("POST",path,{full_name:signerForm.full_name,job_title:signerForm.job_title,signature_data:signerForm.signature_data});
      const id=signerForm.id||result.id;
      setSigners(await GET("/admin/invoice-signers"));setDraft(prev=>({...prev,signer_id:String(id)}));
      setSignerForm({id:"",full_name:"",job_title:"",signature_data:""});setError("");
    }catch(e){setError(e.message||"ذخیره امضاکننده انجام نشد");}finally{setBusy(false);}
  };
  const uploadSignerSignature=file=>{
    if(!file)return;
    if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>150000){setError("تصویر امضا باید JPG، PNG یا WebP و حداکثر ۱۵۰ کیلوبایت باشد.");return;}
    const reader=new FileReader();
    reader.onload=()=>{if(typeof reader.result==="string")setSignerForm(prev=>({...prev,signature_data:reader.result}));setError("");};
    reader.onerror=()=>setError("خواندن تصویر امضا انجام نشد.");
    reader.readAsDataURL(file);
  };
  const updateItem=(i,key,value)=>setDraft(prev=>({...prev,items:prev.items.map((v,n)=>n===i?{...v,[key]:value}:v)}));
  const priceItems=draft.items.map(x=>Number(x.quantity||0)*Number(x.unit_price_rial||0));
  const subtotal=priceItems.reduce((sum,x)=>sum+x,0);
  const discount=Number(draft.discount_rial||0);
  const taxValue=Math.round(Math.max(0,subtotal-discount)*Number(draft.tax_percent||0)/100);
  const finalTotal=subtotal-discount+taxValue;
  const addCompany=async()=>{
    if(!companyForm.company_name.trim()){setError("نام شرکت الزامی است");return;}
    setBusy(true);setCompanyNotice("");
    try{
      const result=await SEND("POST","/admin/subscription-customers",companyForm);
      const companiesNext=await GET("/admin/subscription-customers");
      setCompanies(companiesNext||[]);
      setDraft(prev=>({...prev,company_id:String(result.id)}));
      setCompanyForm({company_name:"",national_id:"",economic_code:"",phone:"",address:""});
      setError("");
      setCompanyNotice(result.existing?"این شرکت قبلاً ثبت شده بود و از فهرست موجود انتخاب شد.":"شرکت جدید ثبت و برای صدور فاکتور انتخاب شد.");
    }catch(e){setError(e.message||"ثبت شرکت ناموفق بود");}
    finally{setBusy(false);}
  };
  const createInvoice=async()=>{
    setBusy(true);
    try{
      const payload={...draft,company_id:Number(draft.company_id),signer_id:draft.signer_id?Number(draft.signer_id):null,items:draft.items.map(x=>({
        title:String(x.title).trim(),quantity:Number(x.quantity),unit_price_rial:Number(x.unit_price_rial)
      }))};
      if(!payload.company_id||!payload.items.every(x=>x.title&&x.quantity>0&&x.unit_price_rial>=0))throw new Error("شرکت و اقلام فاکتور را تکمیل کنید.");
      const created=await SEND("POST","/admin/subscription-invoices",payload);
      await refresh();
      setActiveInvoice(null);
      setError("");
      alert("فاکتور "+created.invoice_number+" صادر شد.");
    }catch(e){setError(e.message||"صدور فاکتور ناموفق بود");}
    finally{setBusy(false);}
  };
  const setStatus=async(invoice,status)=>{
    if(!confirm("تغییر وضعیت فاکتور "+invoice.invoice_number+" به "+(status==="paid"?"پرداخت‌شده":"باطل‌شده")+" انجام شود؟"))return;
    let payment_reference="";
    if(status==="paid"){const reference=prompt("شماره پیگیری پرداخت (اختیاری):","");if(reference===null)return;payment_reference=reference;}
    setBusy(true);
    try{await SEND("POST","/admin/subscription-invoices/"+invoice.id+"/status",{status,payment_reference});await refresh();setError("");}
    catch(e){setError(e.message||"تغییر وضعیت ناموفق بود");}
    finally{setBusy(false);}
  };
  const cleanPrint=s=>String(s??"").replace(/[0-9]/g,d=>"۰۱۲۳۴۵۶۷۸۹"[Number(d)]).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const printInvoice=invoice=>{
    if(invoiceTab==="finto"){
      let html;try{html=buildFintoInvoiceHtml(invoice,seller);}catch(_){setError("اطلاعات این فاکتور برای چاپ معتبر نیست.");return;}
      const popup=window.open("","_blank");if(!popup){setError("مرورگر پنجره چاپ را مسدود کرده است.");return;}
      popup.document.open();popup.document.write(html);popup.document.close();popup.focus();return;
    }
    const company=typeof invoice.company_snapshot==="string"?JSON.parse(invoice.company_snapshot):invoice.company_snapshot;
    const items=typeof invoice.line_items==="string"?JSON.parse(invoice.line_items):invoice.line_items;
    const rows=(Array.isArray(items)?items:[]).map((x,i)=>'<tr><td>'+(i+1)+'</td><td>'+cleanPrint(x.title)+'</td><td>'+cleanPrint(x.quantity)+'</td><td>'+cleanPrint(Number(x.unit_price_rial).toLocaleString("fa-IR"))+'</td><td>'+cleanPrint(Number(x.total_rial).toLocaleString("fa-IR"))+'</td></tr>').join("");
    const html='<!doctype html><html lang="fa" dir="rtl"><head><meta charset="UTF-8"><title>فاکتور '+cleanPrint(invoice.invoice_number)+'</title><style>body{font-family:Tahoma,Arial,sans-serif;margin:35px;color:#173f32;direction:rtl}h1{border-bottom:3px solid #0d7a5f;padding-bottom:14px}table{border-collapse:collapse;width:100%;margin:22px 0}td,th{border:1px solid #bccac4;padding:10px;text-align:right}th{background:#e4f2ec}.totals{text-align:left;line-height:2}.note{color:#555} @media print{button{display:none}}</style></head><body><h1>فاکتور فروش اشتراک سامانه خطیار</h1><p><b>شماره:</b> '+cleanPrint(invoice.invoice_number)+'　<b>تاریخ صدور:</b> '+cleanPrint(invoice.issued_date)+'　<b>سررسید:</b> '+cleanPrint(invoice.due_date||"—")+'</p><p><b>خریدار:</b> '+cleanPrint(company.company_name)+'　<b>شناسه ملی:</b> '+cleanPrint(company.national_id||"—")+'　<b>کد اقتصادی:</b> '+cleanPrint(company.economic_code||"—")+'</p><p><b>تلفن:</b> '+cleanPrint(company.phone||"—")+'　<b>نشانی:</b> '+cleanPrint(company.address||"—")+'</p><table><thead><tr><th>ردیف</th><th>شرح خدمات اشتراک</th><th>تعداد</th><th>مبلغ واحد (ریال)</th><th>جمع (ریال)</th></tr></thead><tbody>'+rows+'</tbody></table><div class="totals">جمع: '+Number(invoice.subtotal_rial).toLocaleString("fa-IR")+' ریال<br>تخفیف: '+Number(invoice.discount_rial).toLocaleString("fa-IR")+' ریال<br>مالیات ('+cleanPrint(invoice.tax_percent)+'٪): '+Number(invoice.tax_rial).toLocaleString("fa-IR")+' ریال<h2>مبلغ قابل پرداخت: '+Number(invoice.total_rial).toLocaleString("fa-IR")+' ریال</h2></div><p class="note">'+cleanPrint(invoice.description||"")+'</p><p class="note">این سند فاکتور فروش داخلی است و به‌معنای ثبت در سامانه مؤدیان یا صدور صورتحساب الکترونیکی مالیاتی نیست.</p><button onclick="window.print()">چاپ فاکتور</button></body></html>';
    const popup=window.open("","_blank");
    if(!popup){alert("مرورگر پنجره چاپ را مسدود کرده است.");return;}
    popup.document.open();popup.document.write(html);popup.document.close();popup.focus();
  };
  const inp=(label,value,onChange,type="text")=><label style={{display:"grid",gap:4,minWidth:160,flex:"1 1 170px"}}><span className="muted" style={{fontSize:12}}>{label}</span><input className="input" type={type} value={value??""} onChange={e=>onChange(e.target.value)}/></label>;
  const statusFa={unpaid:"پرداخت‌نشده",paid:"پرداخت‌شده",cancelled:"باطل‌شده"};
  return <div className="admin-workspace-page subscription-invoice-page" style={{direction:"rtl"}}>
    <div className="panel"><div role="group" aria-label="قالب صدور فاکتور" className="row invoice-format-switch" style={{gap:10,flexWrap:"wrap"}}><button type="button" aria-pressed={invoiceTab==="standard"} className={invoiceTab==="standard"?"btn p":"btn g"} onClick={()=>setInvoiceTab("standard")}>فاکتور معمولی</button><button type="button" aria-pressed={invoiceTab==="finto"} className={invoiceTab==="finto"?"btn p":"btn g"} onClick={()=>setInvoiceTab("finto")}>فاکتور با قالب فینتو</button></div>
      {invoiceTab==="finto"&&<div style={{marginTop:14}}><h4>مشخصات فروشنده در قالب فینتو</h4><p className="muted">مشخصات فروشنده فقط در این مرورگر ذخیره می‌شوند. اطلاعات حقیقی یا حقوقی را مطابق مدارک خود وارد کنید؛ خانه‌های خالی در چاپ خالی می‌مانند.</p><div className="row" style={{gap:9,flexWrap:"wrap"}}>{[["name","نام شخص حقیقی/حقوقی"],["economic_code","شماره اقتصادی"],["registration_number","شماره ثبت"],["national_id","شناسه ملی"],["postal_code","کدپستی"],["province","استان"],["city","شهر"],["phone","شماره تلفن"],["address","نشانی کامل"]].map(([key,title])=><label key={key} style={{display:"grid",gap:4,flex:"1 1 190px"}}><span className="muted">{title}</span><input className="input" value={seller[key]||""} onChange={e=>updateSeller(key,e.target.value)}/></label>)}</div><p className="muted" style={{marginTop:10}}>برای چاپ، از دکمه «نمایش و چاپ» کنار هر فاکتور در پایین صفحه استفاده کنید؛ اندازهٔ کاغذ A4 و جهت افقی است.</p></div>}
    </div>
    <div className="panel"><h3>صدور فاکتور فروش اشتراک خطیار</h3>
      <p className="muted">مبالغ بر حسب ریال است. مالیات و تخفیف تنها مطابق مقادیری محاسبه می‌شود که در فاکتور وارد کرده‌اید.</p>
      {error&&<p role="alert" style={{color:"var(--danger)"}}>{error}</p>}
      {companyNotice&&<p role="status" style={{color:"var(--ok,#147d52)"}}>{companyNotice}</p>}
      <h4>ثبت شرکت طرف قرارداد</h4>
      <div className="row" style={{gap:9,flexWrap:"wrap"}}>
        {inp("نام شرکت",companyForm.company_name,v=>setCompanyForm({...companyForm,company_name:v}))}
        {inp("شناسه ملی",companyForm.national_id,v=>setCompanyForm({...companyForm,national_id:v}))}
        {inp("کد اقتصادی",companyForm.economic_code,v=>setCompanyForm({...companyForm,economic_code:v}))}
        {inp("تلفن",companyForm.phone,v=>setCompanyForm({...companyForm,phone:v}))}
        {inp("نشانی",companyForm.address,v=>setCompanyForm({...companyForm,address:v}))}
      </div>
      <button className="btn g" style={{marginTop:10}} disabled={busy} onClick={addCompany}>ثبت شرکت جدید</button>
    </div>
    <div className="panel"><h4>فاکتور جدید</h4>
      <div className="row" style={{gap:9,flexWrap:"wrap"}}>
        <label style={{minWidth:220,flex:1}}>شرکت خریدار<select className="input" style={{width:"100%"}} value={draft.company_id} onChange={e=>setDraft({...draft,company_id:e.target.value})}>
          <option value="">انتخاب شرکت</option>{companies.filter(c=>c.is_active==1).map(c=><option key={c.id} value={c.id}>{c.company_name}</option>)}
        </select></label>
        {inp("تاریخ صدور (۱۴۰۵-۰۸-۰۵)",draft.issued_date,v=>setDraft({...draft,issued_date:v}))}
        {inp("سررسید (اختیاری)",draft.due_date,v=>setDraft({...draft,due_date:v}))}
      </div>
      <div style={{marginTop:14,padding:12,border:"1px solid var(--line)",borderRadius:12}}>
        <h4>مهر و امضای فروشنده</h4>
        <p className="muted">شخص انتخاب‌شده همراه با سمت او در فاکتور ذخیره می‌شود؛ ویرایش بعدی مشخصات، فاکتورهای قبلی را تغییر نمی‌دهد.</p>
        <div className="row" style={{gap:9,flexWrap:"wrap",alignItems:"end"}}>
          <label style={{flex:"1 1 220px"}}>انتخاب امضاکننده<select className="input" style={{width:"100%"}} value={draft.signer_id} onChange={e=>setDraft({...draft,signer_id:e.target.value})}><option value="">بدون نام امضاکننده</option>{signers.map(s=><option key={s.id} value={s.id}>{s.full_name}{s.job_title?" · "+s.job_title:""}</option>)}</select></label>
          <button type="button" className="btn g" disabled={!draft.signer_id} onClick={()=>{const s=signers.find(s=>String(s.id)===String(draft.signer_id));if(s)setSignerForm({id:String(s.id),full_name:s.full_name,job_title:s.job_title||"",signature_data:s.signature_data||""});}}>ویرایش شخص انتخاب‌شده</button>
        </div>
        <div className="row" style={{gap:9,marginTop:10,flexWrap:"wrap",alignItems:"end"}}>
          {inp("نام و نام خانوادگی امضاکننده",signerForm.full_name,v=>setSignerForm({...signerForm,full_name:v}))}
          {inp("سمت / عنوان سازمانی",signerForm.job_title,v=>setSignerForm({...signerForm,job_title:v}))}
          <button type="button" className="btn p" disabled={busy} onClick={saveSigner}>{signerForm.id?"ذخیره ویرایش":"افزودن امضاکننده"}</button>
          {signerForm.id&&<button type="button" className="btn g" onClick={()=>setSignerForm({id:"",full_name:"",job_title:"",signature_data:""})}>انصراف</button>}
        </div>
        <div className="row" style={{gap:14,marginTop:14,flexWrap:"wrap",alignItems:"center"}}>
          <div style={{width:170,minHeight:125,background:"#fff",border:"1px solid var(--line)",borderRadius:10,padding:8,textAlign:"center"}}><img src={signerForm.signature_data||(signers.find(s=>String(s.id)===String(draft.signer_id))?.signature_data)||"/assets/invoices/sample-signature.jpg"} alt="پیش‌نمایش تصویر امضای فروشنده" style={{maxWidth:"100%",height:85,objectFit:"contain"}}/><div className="muted" style={{fontSize:11}}>پیش‌نمایش امضا</div></div>
          <div style={{display:"grid",gap:8,flex:"1 1 260px"}}>
            <label style={{display:"grid",gap:5}}><b>بارگذاری تصویر امضای شخص</b><input className="input" type="file" accept="image/png,image/jpeg,image/webp" aria-label="انتخاب تصویر امضا" onChange={e=>uploadSignerSignature(e.target.files?.[0])}/></label>
            <span className="muted" style={{fontSize:12}}>تصویر اختصاصی پس از «افزودن امضاکننده» یا «ذخیره ویرایش» ثبت می‌شود. در صورت نداشتن تصویر اختصاصی، نمونه ارسالی استفاده می‌شود.</span>
            {signerForm.signature_data&&<button type="button" className="btn g" style={{justifySelf:"start"}} onClick={()=>setSignerForm(prev=>({...prev,signature_data:""}))}>حذف تصویر اختصاصی</button>}
            <label style={{display:"flex",gap:8,alignItems:"center"}}><input type="checkbox" checked={draft.include_signature_image} onChange={e=>setDraft(prev=>({...prev,include_signature_image:e.target.checked}))}/><span>درج تصویر امضا در قالب چاپی فینتو</span></label>
          </div>
        </div>
      </div>
      <div style={{overflowX:"auto",marginTop:12}}><table style={{width:"100%"}}><thead><tr><th>شرح خدمات</th><th>تعداد</th><th>مبلغ واحد (ریال)</th><th>جمع ردیف</th><th>عملیات</th></tr></thead>
        <tbody>{draft.items.map((x,i)=><tr key={i}><td><input aria-label={`شرح خدمات ردیف ${i+1}`} className="input" style={{minWidth:210}} value={x.title} onChange={e=>updateItem(i,"title",e.target.value)}/></td>
          <td><input aria-label={`تعداد ردیف ${i+1}`} className="input" style={{width:85}} type="number" min="1" max="10000" value={x.quantity} onChange={e=>updateItem(i,"quantity",e.target.value)}/></td>
          <td><input aria-label={`مبلغ واحد ردیف ${i+1} به ریال`} className="input" style={{minWidth:140}} type="number" min="0" step="1" value={x.unit_price_rial} onChange={e=>updateItem(i,"unit_price_rial",e.target.value)}/></td>
          <td>{money(priceItems[i])}</td><td><button type="button" aria-label={`حذف ردیف ${i+1}`} className="btn g" disabled={draft.items.length===1} onClick={()=>setDraft({...draft,items:draft.items.filter((_,n)=>n!==i)})}>حذف</button></td></tr>)}</tbody></table></div>
      <button type="button" className="btn g" disabled={draft.items.length>=30} onClick={()=>setDraft({...draft,items:[...draft.items,{title:"",quantity:1,unit_price_rial:"0"}]})}>افزودن ردیف</button>
      <div className="row" style={{marginTop:14,gap:9,flexWrap:"wrap"}}>
        {inp("تخفیف (ریال)",draft.discount_rial,v=>setDraft({...draft,discount_rial:v}),"number")}
        {inp("درصد مالیات (در صورت شمول)",draft.tax_percent,v=>setDraft({...draft,tax_percent:v}),"number")}
        {inp("شرح یا یادداشت",draft.description,v=>setDraft({...draft,description:v}))}
      </div>
      <p style={{lineHeight:2}}>جمع اقلام: <b>{money(subtotal)}</b>　 مالیات: <b>{money(taxValue)}</b>　 مبلغ نهایی: <b>{money(finalTotal)}</b></p>
      <button className="btn p" disabled={busy||!draft.company_id||finalTotal<0} onClick={createInvoice}>صدور و ثبت فاکتور</button>
    </div>
    <div className="panel"><div className="row" style={{justifyContent:"space-between",gap:10,flexWrap:"wrap"}}><h4>سوابق فاکتورها</h4><button className="btn g" onClick={refresh}>↻ بروزرسانی</button></div>
      <label>فیلتر شرکت　<select className="input" value={filter} onChange={e=>setFilter(e.target.value)}><option value="">همه شرکت‌ها</option>{companies.map(c=><option value={c.id} key={c.id}>{c.company_name}</option>)}</select></label>
      <div style={{overflowX:"auto"}}><table style={{width:"100%"}}><thead><tr><th>شماره فاکتور</th><th>شرکت</th><th>تاریخ</th><th>مبلغ (ریال)</th><th>وضعیت</th><th>عملیات</th></tr></thead>
        <tbody>{invoices.filter(i=>!filter||String(i.company_id)===filter).map(i=><tr key={i.id}><td>{i.invoice_number}</td><td>{i.company_name}</td><td>{i.issued_date}</td><td>{money(i.total_rial)}</td><td>{statusFa[i.status]||i.status}</td>
          <td><div className="row" style={{gap:5,flexWrap:"wrap"}}><button className="btn g" onClick={()=>printInvoice(i)}>نمایش و چاپ</button>
            {i.status==="unpaid"&&<><button className="btn p" disabled={busy} onClick={()=>setStatus(i,"paid")}>ثبت پرداخت</button><button className="btn g" disabled={busy} onClick={()=>setStatus(i,"cancelled")}>ابطال</button></>}
          </div></td></tr>)}</tbody></table>{invoices.length===0&&<p className="muted">هنوز فاکتوری ثبت نشده است.</p>}</div>
    </div>
  </div>;
}

function WorkContractsPage(){
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    let active=true,attempts=0;
    const attach=()=>{
      if(!active)return;
      if(window.KhatyarWorkContracts?.mount){window.KhatyarWorkContracts.mount();setReady(true);}
      else if(attempts++<12)setTimeout(attach,200);
    };
    attach();
    return()=>{active=false;window.KhatyarWorkContracts?.unmount?.();};
  },[]);
  return <section className="panel admin-workspace-page"><div id="khatyar-contract-page"/>{!ready&&<p className="muted">در حال بارگذاری ایجاد و پرینت قرارداد کاری…</p>}</section>;
}

const VIEWS={
  seniority:{t:"سنوات نیروها",ic:"📆",c:PersonnelSeniority},
  covertselfies:{t:"نظارت",ic:"📸",c:CovertSelfies},
  dashboard:{t:"داشبورد مدیریت",ic:"▦",c:Dashboard},
  reportscenter:{t:"مرکز گزارش‌ها",ic:"🗂",c:ReportsCenter},
  health:{t:"داشبورد سلامت سامانه",ic:"◉",c:SystemHealthDashboard},
  map:{t:"نقشهٔ زندهٔ نیروها",ic:"◎",c:LiveMap},
  present:{t:"آمار لحظه‌ای حاضرین در خطوط",ic:"🧍",c:PresentStats},
  presentchart:{t:"نمودار زندهٔ رانندگان حاضر",ic:"📊",c:PresentChart},
  officials:{t:"حضور مسئولین در خط",ic:"👤",c:Officials},
  messages:{t:"پیام‌رسانی به نیروها",ic:"✉",c:Messages},
  salaryslips:{t:"بارگذاری فیش حقوقی",ic:"💳",c:SalarySlipsAdmin},
  subscriptioninvoices:{t:"صدور فاکتور",ic:"🧾",c:SubscriptionInvoicesAdmin},
  messengercenter:{t:"مرکز ارسال ربات‌ها",ic:"🤖",c:MessengerCenterPanel},
  companyrequests:{t:"مدارک ارسالی شرکت",ic:"📨",c:CompanyRequestsAdmin},
  users:{t:"مدیریت کاربران",ic:"☷",c:Users},
  zones:{t:"منطقه‌بندی نیروها",ic:"⬡",c:Zones},
  org:{t:"چارت سازمانی",ic:"⤢",c:OrgChart},
  drivers:{t:"رانندگان و خودروها",ic:"<img>",c:Drivers},
  driverservicereport:{t:"عملکرد و تذکرات تاکسیران",ic:"📈",c:DriverServiceReport},
  lines:{t:"خطوط تاکسیرانی",ic:"⇄",c:Lines},
  bills:{t:"آبونمان و فیش‌ها",ic:"₪",c:Bills},
  config:{t:"تذکرات و چک‌لیست",ic:"✎",c:Config},
  forms:{t:"فرم‌ساز",ic:"▤",c:FormBuilder},
  workcontracts:{t:"ایجاد و پرینت قرارداد کاری",ic:"📄",c:WorkContractsPage},
  reports:{t:"گردش گزارش‌ها",ic:"✉",c:Reports},
  report:{t:"گزارش‌گیری پیشرفته",ic:"📊",c:Reporting},
  perfreport:{t:"گزارش عملکرد پرسنل",ic:"🏆",c:PersonnelPerformance},
  welfare:{t:"رفاهیات روابط عمومی",ic:"🎁",c:Welfare},
  cultural:{t:"فعالیت‌های فرهنگی",ic:"🎭",c:Cultural},
  excel:{t:"ورود اطلاعات (اکسل)",ic:"⤓",c:ExcelImport},
  logs:{t:"لاگ فعالیت‌ها",ic:"⎘",c:Logs},
  useract:{t:"فعالیت کاربران",ic:"⏱",c:UserActivity},
  commitments:{t:"تعهدات انضباطی",ic:"📋",c:Commitments},
  tempdrivers:{t:"رانندگان موقت",ic:"🚕",c:TempDriversPanel},
  presence:{t:"صحت‌سنجی حضور",ic:"📸",c:PresenceChecks},
  sms:{t:"ارسال پیامک",ic:"✉",c:SmsSend},
  smslog:{t:"تاریخچهٔ پیامک",ic:"📜",c:SmsLog},
  attendance:{t:"حضور نیروها",ic:"🕒",c:StaffAttendance},
  shifts:{t:"تنظیمات شیفت کاری",ic:"🗓",c:ShiftManager},
  monthlyworkreport:{t:"گزارش کارکرد ماهانه",ic:"📅",c:ShiftReport},
  attreport:{t:"گزارش تردد پرسنل",ic:"🕒",c:AttendanceReport},
  leavereport:{t:"گزارش مرخصی پرسنل",ic:"🌴",c:PersonnelLeaveReport},
  workpolicy:{t:"سیاست کاری",ic:"📐",c:WorkPolicy},
  requests:{t:"درخواست‌های پرسنل",ic:"📋",c:AdminRequests},
  outages:{t:"قطعی سیستم نوبت‌دهی",ic:"⛔",c:OutageReport},
  missiondashboard:{t:"داشبورد عملیات میدانی",ic:"🧭",c:MissionOperationsDashboard},
  citydashboard:{t:"داشبورد مدیریتی کل‌شهر",ic:"🏙",c:CityOperationsDashboard},
  missiontemplates:{t:"موتور مأموریت — الگوها و تنظیمات",ic:"🎯",c:MissionTemplatesAdmin},
  scoreengine:{t:"موتور امتیازدهی",ic:"🏆",c:ScoreEngineAdmin},
  customfields:{t:"فیلدهای سفارشی",ic:"🧩",c:CustomFieldsManager},
  inventory:{t:"اقلام تحویلی",ic:"📦",c:InventoryAdmin},
  appitems:{t:"آیتم‌های اپ هر سمت",ic:"📱",c:RoleAppItemsView},
  cronstatus:{t:"پایش سلامت کرون‌ها",ic:"⏱",c:CronStatusView},
  activesessions:{t:"جلسات فعال کاربران",ic:"🔐",c:ActiveSessionsView},
  radiocenter:{t:"مرکز بی‌سیم",ic:"📻",c:RadioCenter},
  vehicleassets:{t:"ماشین‌آلات و وسایل مأموریتی",ic:"🚙",c:PersonnelVehicleAssets},
  vehiclechecklist:{t:"چک‌لیست خودرویی و موتوری",ic:"☑",c:PersonnelVehicleChecklistV2},
  settings:{t:"تنظیمات سامانه",ic:"⚙",c:Settings},
  schoolservice:{t:"سرویس مدارس",ic:"route",c:SchoolServiceLauncher},
  schoolcomplaints:{t:"شکایات سرویس مدارس",ic:"chat-message",c:SchoolComplaintsLauncher},
  complaints:{t:"شکایات تاکسیرانان",ic:"chat-message",c:ComplaintsLauncher},
};

const PANEL_MENU_SECTIONS=[
  ["داشبورد و نقشه",["dashboard","missiondashboard","citydashboard","map","present","presentchart"]],
  ["بازرسی و خدمات",["officials","presence","covertselfies","outages","schoolservice","schoolcomplaints","complaints","companyrequests"]],
  ["تاکسی و خطوط",["drivers","tempdrivers","lines","bills"]],
  ["امور مالی و اشتراک",["subscriptioninvoices"]],
  ["گزارش‌ها و آمار",["reportscenter","monthlyworkreport","attreport","leavereport","perfreport","driverservicereport","reports","report","useract"]],
  ["پرسنل و منابع انسانی",["users","org","zones","attendance","shifts","workpolicy","seniority","requests","commitments","salaryslips","workcontracts"]],
  ["تجهیزات و رفاه",["vehicleassets","vehiclechecklist","inventory","welfare","cultural"]],
  ["پیام‌ها و ارتباطات",["messages","sms","smslog","messengercenter","radiocenter"]],
  ["تنظیمات و ابزارها",["missiontemplates","scoreengine","forms","config","customfields","excel","appitems","settings"]],
  ["سلامت و امنیت",["health","cronstatus","activesessions","logs"]],
];
const PANEL_MENU_KEYWORDS={
  sms:"اس ام اس sms پیام کوتاه",smslog:"پیامک ارسال تاریخچه",messages:"پیام صندوق مکاتبه",
  users:"کاربر پرسنل نیرو اعضا",subscriptioninvoices:"صدور فاکتور فروش اشتراک خطیار شرکتها مالی",salaryslips:"حقوق فیش مالی",workcontracts:"قرارداد کاری استخدام پرسنل چاپ پرینت ورد",seniority:"سنوات خدمت سابقه",
  attreport:"تردد ورود خروج حضور",monthlyworkreport:"کارکرد ماهیانه موظفی شیفت سازمان",
  requests:"درخواست مرخصی ماموریت",inventory:"انبار تجهیزات واگذاری تحویل",
  logs:"رویداد رخداد امنیت خطا فعالیت",activesessions:"نشست دستگاه ورود امنیت",
  schoolservice:"مدرسه مدارس سرویس دانش آموز",schoolcomplaints:"شکایت والدین رانندگان مدارس",complaints:"شکایت شکایات اعتراض",
  zones:"منطقه زیرمنطقه منطقه بندی",appitems:"منو آیتم دسترسی سمت",
  covertselfies:"نظارت تصویر عکس سلفی نامحسوس",workpolicy:"قوانین قانون کار سیاست",
  config:"تذکر چک لیست چکلیست",vehiclechecklist:"چک لیست چکلیست خودرو موتور",
  missiontemplates:"ماموریت الگو بازدید برنامه",scoreengine:"امتیاز رتبه ارزیابی",
};
function normalizePanelMenuText(text){
  return String(text||"").normalize("NFKC").replace(/[يىئ]/g,"ی").replace(/ك/g,"ک").replace(/[أإٱآ]/g,"ا").replace(/ؤ/g,"و").replace(/[\u064b-\u065f\u0670]/g,"").replace(/[\u200c\u200d]/g," ").replace(/\s+/g," ").trim().toLowerCase();
}
function panelMenuMatches(key,section,query){
  const tokens=normalizePanelMenuText(query).split(" ").filter(Boolean);
  const haystack=normalizePanelMenuText((VIEWS[key]?.t||"")+" "+section+" "+(PANEL_MENU_KEYWORDS[key]||""));
  return tokens.every(token=>haystack.includes(token));
}

function Login({onLogin,brand}){
  const [username,setUsername]=useState(""); const [password,setPassword]=useState(""); const [code,setCode]=useState("");
  const [showPassword,setShowPassword]=useState(false);
  const [loginMethod,setLoginMethod]=useState(null); const [mode,setMode]=useState("request");
  const [configRetry,setConfigRetry]=useState(0);
  const [err,setErr]=useState(""); const [info,setInfo]=useState(()=>{try{const msg=sessionStorage.getItem('kh_idle_message')||'';sessionStorage.removeItem('kh_idle_message');return msg;}catch(_){return '';}}); const [busy,setBusy]=useState(false); const [cooldown,setCooldown]=useState(0);
  useEffect(()=>{ let active=true; setLoginMethod(null);setErr("");db.webLoginConfig().then(x=>{if(!['password','sms_otp','bale_otp'].includes(x?.method))throw new Error('روش ورود اعلام‌شده معتبر نیست.');if(active)setLoginMethod(x.method);}).catch(e=>{if(active)setErr(e.message||'دریافت روش ورود ناموفق بود.');}); return()=>{active=false}; },[configRetry]);
  useEffect(()=>{ if(cooldown<=0)return; const t=setInterval(()=>setCooldown(v=>Math.max(0,v-1)),1000); return()=>clearInterval(t); },[cooldown]);
  const methodLabel=loginMethod==="sms_otp"?"پیامک":loginMethod==="bale_otp"?"ربات بله":"نام کاربری و کلمه عبور";
  const normalizedUsername=username.trim();
  const normalizeDigits=value=>String(value).replace(/[۰-۹]/g,c=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(c))).replace(/[٠-٩]/g,c=>String("٠١٢٣٤٥٦٧٨٩".indexOf(c)));
  const requestCode=async()=>{
    if(busy||cooldown>0)return;
    if(!normalizedUsername){setErr("نام کاربری را وارد کنید.");return;}
    setBusy(true);setErr("");setInfo("");
    try{ const d=await db.webLoginOtpRequest(normalizedUsername); setMode("verify"); setCode(""); setCooldown(60);
      setInfo(d.channel==="bale"?"کد یک‌بارمصرف از طریق ربات بله ارسال شد.":"کد یک‌بارمصرف به شماره همراه ثبت‌شده حساب کاربری ارسال شد.");
    }catch(e){setErr(e&&e.message?e.message:"ارسال کد ناموفق بود");}finally{setBusy(false);}
  };
  const passwordLogin=async()=>{
    if(busy)return;
    if(!normalizedUsername||!password){setErr("نام کاربری و کلمه عبور را کامل وارد کنید.");return;}
    setBusy(true);setErr("");setInfo("");
    try{const d=await db.loginPassword(normalizedUsername,password);onLogin(d.user);}catch(e){setErr(e&&e.message?e.message:"ورود ناموفق بود");}finally{setBusy(false);}
  };
  const verify=async()=>{
    if(busy)return;
    if(code.length!==6){setErr("کد ورود باید شش رقم باشد.");return;}
    setBusy(true);setErr("");setInfo("");
    try{const d=await db.webLoginOtpVerify(normalizedUsername,code);onLogin(d.user);}catch(e){setErr(e&&e.message?e.message:"کد واردشده صحیح نیست");}finally{setBusy(false);}
  };
  const otp=loginMethod!=="password";
  if(!loginMethod)return <div className="login-page"><div className="panel login-card" role="status"><p>{err||'در حال دریافت روش ورود…'}</p>{err&&<button className="btn p" onClick={()=>setConfigRetry(v=>v+1)}>تلاش مجدد</button>}</div></div>;
  return(<div className="login-page">
    <div className="panel login-card">
      <div className="login-brand">{brand?.logo?<img src={brand.logo} alt="نشان سامانه"/>:<img src="/brand-khatyar.png" alt="نشان خطیار"/>}
        <span className="login-eyebrow">پنل مدیریت و نظارت</span><h1>ورود به {brand?.title||"خطیار"}</h1><p>برای ادامه، اطلاعات حساب سازمانی خود را وارد کنید.</p></div>
      <div className="login-method">روش ورود فعال <strong>{methodLabel}</strong></div>
      {otp&&mode==="request"&&<>
        <p style={{fontSize:12,color:"var(--muted)",lineHeight:1.9,marginBottom:10}}>نام کاربری خود را وارد کنید تا کد یک‌بارمصرف برای شما ارسال شود.</p>
        <label className="login-field">نام کاربری<input className="input" autoComplete="username" dir="ltr" placeholder="نام کاربری سازمانی" value={username} onChange={e=>setUsername(e.target.value)} onKeyDown={e=>e.key==='Enter'&&requestCode()} autoFocus /></label>
        <button className="btn p" style={{width:"100%",marginTop:14}} onClick={requestCode} disabled={busy||cooldown>0}>{busy?'در حال ارسال…':cooldown>0?'ارسال مجدد ('+cooldown+')':'دریافت کد ورود'}</button>
      </>}
      {otp&&mode==="verify"&&<>
        <div style={{fontSize:12,color:"var(--muted)",lineHeight:1.9,marginBottom:10}}>{loginMethod==="bale_otp"?"کد شش‌رقمی ارسال‌شده توسط ربات بله را وارد کنید.":"کد شش‌رقمی ارسال‌شده به شماره همراه ثبت‌شده حساب کاربری را وارد کنید."}</div>
        <label className="login-field">کد شش‌رقمی ورود<input className="input login-otp" inputMode="numeric" autoComplete="one-time-code" dir="ltr" maxLength={6} placeholder="------" value={code} onChange={e=>setCode(normalizeDigits(e.target.value).replace(/[^0-9]/g,'').slice(0,6))} onKeyDown={e=>e.key==='Enter'&&verify()} autoFocus /></label>
        <button className="btn p" style={{width:"100%",marginTop:14}} onClick={verify} disabled={busy||code.length!==6}>{busy?'در حال بررسی…':'تأیید و ورود'}</button>
        <div className="row" style={{justifyContent:"space-between",marginTop:10}}>
          <button type="button" className="login-text-button" disabled={busy||cooldown>0} onClick={requestCode}>{cooldown>0?`ارسال مجدد تا ${cooldown} ثانیه`:"ارسال مجدد کد"}</button>
          <button type="button" className="login-text-button" disabled={busy} onClick={()=>{setMode("request");setCode("");setErr("");setInfo("");}}>تغییر نام کاربری</button>
        </div>
      </>}
      {!otp&&<>
        <label className="login-field">نام کاربری<input className="input" autoComplete="username" dir="ltr" placeholder="نام کاربری سازمانی" value={username} onChange={e=>setUsername(e.target.value)} onKeyDown={e=>e.key==='Enter'&&passwordLogin()} autoFocus /></label>
        <label className="login-field">کلمه عبور<span className="login-password-wrap"><input className="input" type={showPassword?"text":"password"} autoComplete="current-password" dir="ltr" placeholder="کلمه عبور" value={password} onChange={e=>setPassword(e.target.value)} onKeyDown={e=>e.key==='Enter'&&passwordLogin()} /><button type="button" className="login-password-toggle" onClick={()=>setShowPassword(v=>!v)} aria-label={showPassword?"پنهان کردن کلمه عبور":"نمایش کلمه عبور"} aria-pressed={showPassword}>{showPassword?"پنهان":"نمایش"}</button></span></label>
        <button className="btn p" style={{width:"100%",marginTop:14}} onClick={passwordLogin} disabled={busy}>{busy?"در حال ورود…":"ورود"}</button>
      </>}
      {info&&<p role="status" className="login-feedback login-feedback-ok">{info}</p>}
      {err&&<p role="alert" className="login-feedback login-feedback-error">{err}</p>}
    </div></div>);
}
function FirstLoginPassword({name,onDone,onLogout}){
  const [current,setCurrent]=useState(''),[next,setNext]=useState(''),[confirm,setConfirm]=useState('');
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[visible,setVisible]=useState(false);
  const submit=async(e)=>{
    e.preventDefault();setError('');
    if(next.length<12||next.length>128){setError('رمز جدید باید بین ۱۲ تا ۱۲۸ کاراکتر باشد.');return;}
    if(next!==confirm){setError('تکرار رمز جدید مطابقت ندارد.');return;}
    if(current===next){setError('رمز جدید باید با رمز فعلی متفاوت باشد.');return;}
    setBusy(true);
    try{await SEND('POST','/my/first-login-password',{current,next});await onDone();}
    catch(e){setError(e.message||'تغییر رمز انجام نشد.');}
    finally{setBusy(false);}
  };
  return <main dir="rtl" style={{minHeight:'100vh',display:'grid',placeItems:'center',padding:'24px 16px',background:'linear-gradient(145deg,#eaf3ff,#f8fafc 60%,#eef8f4)'}}>
    <section aria-labelledby="first-login-title" style={{width:'100%',maxWidth:460,background:'#fff',border:'1px solid #dbe5ef',borderRadius:22,padding:'clamp(22px,5vw,36px)',boxShadow:'0 18px 60px #183b601a',fontFamily:'Vazirmatn,Tahoma,sans-serif'}}>
      <div aria-hidden="true" style={{width:54,height:54,display:'grid',placeItems:'center',borderRadius:16,background:'#e9f2ff',color:'#174d90',fontSize:27,marginBottom:18}}>🔐</div>
      <h1 id="first-login-title" style={{fontSize:22,color:'#153455',margin:'0 0 10px'}}>تغییر رمز در اولین ورود</h1>
      <p style={{color:'#536579',lineHeight:2,margin:'0 0 24px'}}>سلام {name||'همکار گرامی'}، برای حفاظت از حساب شما لازم است رمز اولیه را تغییر دهید. پس از ثبت رمز جدید، پنل مدیریت باز می‌شود.</p>
      <form onSubmit={submit} style={{display:'grid',gap:16}}>
        <label style={{display:'grid',gap:7,color:'#263e57',fontWeight:600}}>رمز فعلی<input autoComplete="current-password" type={visible?'text':'password'} required value={current} onChange={e=>setCurrent(e.target.value)} style={{padding:13,border:'1px solid #bdcbda',borderRadius:10,font:'inherit',width:'100%',boxSizing:'border-box'}}/></label>
        <label style={{display:'grid',gap:7,color:'#263e57',fontWeight:600}}>رمز جدید (حداقل ۱۲ کاراکتر)<input autoComplete="new-password" minLength={12} maxLength={128} type={visible?'text':'password'} required value={next} onChange={e=>setNext(e.target.value)} style={{padding:13,border:'1px solid #bdcbda',borderRadius:10,font:'inherit',width:'100%',boxSizing:'border-box'}}/></label>
        <label style={{display:'grid',gap:7,color:'#263e57',fontWeight:600}}>تکرار رمز جدید<input autoComplete="new-password" type={visible?'text':'password'} required value={confirm} onChange={e=>setConfirm(e.target.value)} style={{padding:13,border:'1px solid #bdcbda',borderRadius:10,font:'inherit',width:'100%',boxSizing:'border-box'}}/></label>
        <label style={{display:'flex',alignItems:'center',gap:9,color:'#536579',cursor:'pointer'}}><input type="checkbox" checked={visible} onChange={e=>setVisible(e.target.checked)}/> نمایش رمزها</label>
        {error&&<p role="alert" style={{color:'#b42318',background:'#fff0ee',padding:12,borderRadius:10,margin:0,lineHeight:1.8}}>{error}</p>}
        <button disabled={busy} type="submit" style={{padding:14,background:'#1765b4',color:'#fff',border:0,borderRadius:11,font:'700 15px Vazirmatn,Tahoma',cursor:busy?'wait':'pointer',opacity:busy?.65:1}}>{busy?'در حال ذخیره…':'تغییر رمز و ورود به پنل'}</button>
        <button type="button" onClick={onLogout} style={{padding:10,background:'transparent',border:'1px solid #d3deea',borderRadius:10,color:'#536579',font:'inherit',cursor:'pointer'}}>خروج از حساب</button>
      </form>
      <p style={{fontSize:12,color:'#66798b',lineHeight:1.9,margin:'18px 0 0'}}>اگر با کد یک‌بارمصرف وارد شده‌اید و رمز فعلی را نمی‌دانید، با مدیر سامانه برای بازیابی رمز هماهنگ کنید.</p>
    </section>
  </main>;
}

function AccountPasswordDialog({onClose}){
  const [current,setCurrent]=useState(''),[next,setNext]=useState(''),[confirm,setConfirm]=useState('');
  const [saving,setSaving]=useState(false),[error,setError]=useState(''),[done,setDone]=useState(false);
  const submit=async(e)=>{
    e.preventDefault();setError('');
    if(next.length<12||next.length>128){setError('رمز جدید باید بین ۱۲ تا ۱۲۸ کاراکتر باشد.');return;}
    if(next!==confirm){setError('رمز جدید و تکرار آن یکسان نیستند.');return;}
    if(next===current){setError('رمز جدید باید متفاوت از رمز فعلی باشد.');return;}
    setSaving(true);
    try{await SEND('POST','/admin/change-password',{current,next});setDone(true);setCurrent('');setNext('');setConfirm('');}
    catch(err){setError(err.message||'تغییر رمز انجام نشد.');}
    finally{setSaving(false);}
  };
  return <Modal title="تغییر رمز عبور حساب" onClose={onClose} style={{width:'min(460px,94vw)',direction:'rtl'}}>
    {done?<div role="status" className="account-password-success"><p>رمز عبور شما با موفقیت تغییر کرد.</p><button className="btn p" type="button" onClick={onClose}>بستن</button></div>:<form className="account-password-form" onSubmit={submit}>
      <label>رمز فعلی<input className="input" type="password" autoComplete="current-password" required value={current} onChange={e=>setCurrent(e.target.value)}/></label>
      <label>رمز جدید (حداقل ۱۲ کاراکتر)<input className="input" type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={next} onChange={e=>setNext(e.target.value)}/></label>
      <label>تکرار رمز جدید<input className="input" type="password" autoComplete="new-password" required value={confirm} onChange={e=>setConfirm(e.target.value)}/></label>
      {error&&<p className="account-password-error" role="alert">{error}</p>}
      <div className="row" style={{justifyContent:'flex-end',gap:8}}><button className="btn g" type="button" onClick={onClose}>انصراف</button><button className="btn p" type="submit" disabled={saving}>{saving?'در حال ذخیره…':'ذخیره رمز جدید'}</button></div>
    </form>}
  </Modal>;
}

function PanelStartupLoading({title="در حال آماده‌سازی پنل مدیریت",stage="دریافت اطلاعات و تنظیمات اولیه…"}){
  return <div className="kh-login-startup" role="status" aria-live="polite" aria-label={title}>
    <div className="kh-long-operation-card">
      <span className="kh-long-operation-spinner" aria-hidden="true"></span>
      <h3>{title}</h3>
      <strong>در حال پردازش…</strong>
      <progress aria-label="پیشرفت آماده‌سازی پنل"/>
      <p>{stage}</p>
    </div>
  </div>;
}

function App(){
  const [me,setMe]=useState(null); const [authReady,setAuthReady]=useState(false); const [authError,setAuthError]=useState(''); const [authRetry,setAuthRetry]=useState(0); const [v,setV]=useState("dashboard"); const [allowed,setAllowed]=useState([]); const [drawer,setDrawer]=useState(false); const [brand,setBrand]=useState({});
  const [navigationRestored,setNavigationRestored]=useState(false);
  useEffect(()=>{
    if(!me?.is_admin){setNavigationRestored(false);setV('dashboard');return;}
    try{
      const saved=sessionStorage.getItem('khatyar_admin_view_'+me.id);
      setV(saved&&Object.prototype.hasOwnProperty.call(VIEWS,saved)?saved:'dashboard');
    }catch(_){setV('dashboard');}
    setNavigationRestored(true);
  },[me?.id,me?.is_admin]);
  useEffect(()=>{
    if(!navigationRestored||!me?.is_admin)return;
    try{sessionStorage.setItem('khatyar_admin_view_'+me.id,v);}catch(_){}
  },[navigationRestored,me?.id,me?.is_admin,v]);
  const [menuSearch,setMenuSearch]=useState("");
  const menuQuery=normalizePanelMenuText(menuSearch);
  const menuButtonRef=useRef(null);
  const menuSearchRef=useRef(null);
  const menuNavRef=useRef(null);
  useEffect(()=>{
    if(!drawer)return;
    const onKey=e=>{if(e.key==="Escape"){setDrawer(false);menuButtonRef.current?.focus();}};
    document.addEventListener("keydown",onKey);
    return()=>document.removeEventListener("keydown",onKey);
  },[drawer]);
  const [sidebarCollapsed,setSidebarCollapsed]=useState(()=>{ try{return localStorage.getItem("admin_sidebar_collapsed")==="1";}catch(e){return false;} });
  const toggleSidebarCollapsed=()=>setSidebarCollapsed(prev=>{const next=!prev;try{localStorage.setItem("admin_sidebar_collapsed",next?"1":"0");}catch(e){}return next;});
  // منوهای اصلی در لود اولیه بسته باشند؛ کاربر فقط بخش موردنیاز را باز می‌کند.
  const [openSections,setOpenSections]=useState({});
  const [settingsLoadedFor,setSettingsLoadedFor]=useState(null);
  const settingsLoadError=useRef('');
  const [accountOpen,setAccountOpen]=useState(false);
  const [passwordDialog,setPasswordDialog]=useState(false);
  const accountRef=useRef(null);
  useEffect(()=>{
    if(!accountOpen)return;
    const close=e=>{if(e.type==='keydown'&&e.key==='Escape')setAccountOpen(false);else if(e.type==='pointerdown'&&!accountRef.current?.contains(e.target))setAccountOpen(false);};
    document.addEventListener('pointerdown',close);document.addEventListener('keydown',close);
    return()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',close);};
  },[accountOpen]);
  useEffect(()=>{ db.publicSettings().then(s=>{ const b={title:s.site_title||s.org_title||"خطیار", logo:s.site_logo||s.org_logo||""}; setBrand(b); document.title=b.title; window.__brandLogo=b.logo; }).catch(()=>{}); },[]);
  useEffect(()=>{ let active=true; setAuthError('');setAuthReady(false); db.restoreSession().then(u=>{if(active)setMe(u);}).catch(e=>{if(active)setAuthError(e.message||'ارتباط با سرور موقتاً برقرار نیست.');}).finally(()=>{if(active)setAuthReady(true);}); return()=>{active=false}; },[authRetry]);
  useEffect(()=>{
    if(!me?.is_admin||me.must_change_pw){setSettingsLoadedFor(null);return;}
    let live=true;
    const identity=String(me.id)+':'+String(me.role_id);
    setSettingsLoadedFor(null);
    settingsLoadError.current='';
    db.settings({timeoutMs:15000}).then(s=>{
      if(!live)return;
      const all=s.role_perms||{};
      const has=Object.prototype.hasOwnProperty.call(all,String(me.role_id))||Object.prototype.hasOwnProperty.call(all,me.role_id);
      const rp=all[me.role_id];
      setAllowed(has&&Array.isArray(rp)?rp:null);
      const b={title:s.site_title||s.org_title||"خطیار", logo:s.site_logo||s.org_logo||""};
      setBrand(b); document.title=b.title; window.__brandLogo=b.logo;
    }).catch(e=>{
      if(live){
        // Fail closed if role permissions cannot be loaded, especially after
        // switching accounts in the same browser session.
        setAllowed([]);
        settingsLoadError.current=e?.message||'دریافت تنظیمات مدیریتی ناموفق بود.';
        console.warn('Panel settings temporarily unavailable:',e.message);
      }
    }).finally(()=>{if(live)setSettingsLoadedFor(identity);});
    return()=>{live=false;};
  },[me?.id,me?.role_id,me?.is_admin,me?.must_change_pw,authRetry]);
  if(!authReady)return <PanelStartupLoading title="در حال بررسی نشست" stage="بررسی اعتبار ورود و اتصال به سرور…"/>;
  if(authError&&!me)return <div role="alert" style={{minHeight:"100vh",display:"grid",placeItems:"center",background:"var(--paper)",padding:22,textAlign:"center"}}><div className="card-p" style={{maxWidth:470}}><h3>ارتباط موقت با سرور برقرار نیست</h3><p>{authError}</p><p className="muted">نشست شما حفظ شده است. پس از برقراری ارتباط دوباره تلاش کنید.</p><button type="button" className="btn p" onClick={()=>setAuthRetry(n=>n+1)}>تلاش مجدد</button></div></div>;
  if(!me)return <Login onLogin={setMe} brand={brand}/>;
  if(me.must_change_pw)return <FirstLoginPassword name={me.name} onDone={async()=>{const u=await db.restoreSession();if(!u)throw new Error('نشست شما منقضی شده است؛ دوباره وارد شوید.');setMe(u);}} onLogout={async()=>{try{await _clearWebSession();setMe(null);}catch(e){alert(e.message);}}}/>;
  if(!me.is_admin) return (<div style={{minHeight:"100vh",display:"grid",placeItems:"center",textAlign:"center",padding:24}}>
    <div><h2 style={{color:"var(--danger)"}}>دسترسی مدیریتی ندارید</h2>
    <p style={{color:"var(--muted)",maxWidth:430,lineHeight:2,marginTop:8}}>ورود به سامانه مدیریت و نظارت بر خطوط و نیروهای اجرایی تاکسیرانی تنها برای نیروی اداری، نیروی اداری ارشد، رییس اداره بازرسی و مدیر کل مجاز است. برای کارهای میدانی از اپ موبایل/وب‌اپ استفاده کنید.</p>
    <button className="btn p" style={{marginTop:16}} onClick={async()=>{try{await _clearWebSession();setMe(null);}catch(e){alert(e.message);}}}>خروج</button></div></div>);
  if(me.is_admin&&!me.must_change_pw&&(settingsLoadedFor!==String(me.id)+':'+String(me.role_id)||!navigationRestored))
    return <PanelStartupLoading title="در حال آماده‌سازی پنل مدیریت" stage="بارگذاری تنظیمات، مجوزها و صفحات مدیریتی…"/>;
  if(me.is_admin&&settingsLoadError.current)return <div role="alert" className="kh-login-startup"><div className="kh-long-operation-card">
    <h3>دریافت تنظیمات پنل ناموفق بود</h3><p>{settingsLoadError.current}</p>
    <p>برای حفظ امنیت، منوها و اطلاعات مدیریتی تا دریافت مجوزهای معتبر بارگذاری نمی‌شوند.</p>
    <button type="button" className="btn p" onClick={()=>{settingsLoadError.current='';setAuthRetry(n=>n+1);}}>تلاش مجدد</button>
  </div></div>;
  const SECTIONS=PANEL_MENU_SECTIONS;
  const can=(k)=>!allowed||allowed.includes(k);
  const firstAllowed=SECTIONS.flatMap(([,keys])=>keys).find(k=>VIEWS[k]&&can(k));
  const vk=can(v)?v:(firstAllowed||"dashboard");
  const View=firstAllowed||!allowed?VIEWS[vk].c:()=> <div role="status" className="muted" style={{padding:24,textAlign:"center"}}>برای سمت شما دسترسی به هیچ صفحه‌ای تعریف نشده است. با مدیر سامانه تماس بگیرید.</div>;
  const MENU_ICONS={
    dashboard:'dashboard-home', reportscenter:'reports-folder', health:'system-health', map:'map-marker', present:'present-group', presentchart:'presence-chart',
    missiondashboard:'performance-gauge', citydashboard:'city-map', missiontemplates:'dashboard-layout', scoreengine:'live-chart',
    officials:'official-badge', presence:'self-checkin', attendance:'attendance-register', companyrequests:'company-envelope', outages:'service-outage', covertselfies:'covert-camera',
    drivers:'driver-id', driverservicereport:'driver-service-chart', tempdrivers:'temporary-driver-clock', lines:'route-line', zones:'zone-grid', bills:'billing-receipt', platetraining:'search-taxi',
    reports:'report-card', report:'report-send', perfreport:'checked-user-male', attreport:'attendance-calendar', leavereport:'attendance-calendar', useract:'user-activity',
    seniority:'attendance-calendar', shifts:'shift-cycle', monthlyworkreport:'attendance-calendar', workpolicy:'work-policy', requests:'request-form', salaryslips:'salary-slip', commitments:'commitment-sign', welfare:'welfare-gift', cultural:'cultural-book',
    messages:'messages-mail', sms:'sms-phone', smslog:'sms-history', messengercenter:'messenger-bot', radiocenter:'radio-tower', users:'users-admin', org:'organization-tree', forms:'forms-pen', workcontracts:'form-document',
    config:'system-config', customfields:'custom-fields', inventory:'request-box', excel:'excel-upload', appitems:'app-menu', cronstatus:'activity-wave', activesessions:'security-lock', logs:'audit-logs', settings:'settings-gears',
    vehicleassets:'operation-tools', vehiclechecklist:'checklist', schoolservice:'checklist', schoolcomplaints:'chat-message', complaints:'chat-message'
  };
  const currentSection=SECTIONS.find(([,keys])=>keys.includes(vk));
  const closeOnPick=(k)=>{if(!VIEWS[k]||!can(k))return;setV(k);setDrawer(false);setMenuSearch("");const section=SECTIONS.find(([,keys])=>keys.includes(k));if(section)setOpenSections({[section[0]]:true});};
  window.__navigateTo=closeOnPick;
  const menuSections=SECTIONS.map(([title,keys])=>[title,keys.filter(k=>VIEWS[k]&&can(k)&&panelMenuMatches(k,title,menuQuery))]).filter(([,keys])=>keys.length);
  const matchingMenuKeys=menuSections.flatMap(([,keys])=>keys);
  const matchingMenuCount=matchingMenuKeys.length;
  const onMenuSearchKey=e=>{
    if(e.key==="Escape"&&menuSearch){e.stopPropagation();setMenuSearch("");}
    if(e.key==="Enter"&&menuQuery&&matchingMenuKeys.length){e.preventDefault();closeOnPick(matchingMenuKeys[0]);}
    if(e.key==="ArrowDown"&&menuQuery){e.preventDefault();menuNavRef.current?.querySelector('.navitem:not(.logout-item)')?.focus();}
  };
  return(<div className={"layout"+(drawer?" drawer-open":"")+(sidebarCollapsed?" sidebar-collapsed":"")}>
    <a className="skip-link" href="#panel-content">رفتن به محتوای صفحه</a>
    <div className="scrim" onClick={()=>setDrawer(false)}></div>
    <aside className="side"><div className="brand">{brand.logo?<img src={brand.logo} style={{width:38,height:38,borderRadius:10,objectFit:"contain",background:"#fff",padding:3}}/>:<img src="/brand-khatyar.png" style={{width:38,height:38,borderRadius:19,objectFit:"cover"}}/>}<span>{brand.title||"خطیار"}</span></div>
      <div className="menu-search"><span className="menu-search-icon" aria-hidden="true">⌕</span><input ref={menuSearchRef} type="search" maxLength={100} value={menuSearch} onChange={e=>setMenuSearch(e.target.value)} onKeyDown={onMenuSearchKey} placeholder="جستجوی سریع صفحات…" aria-label="جستجو در صفحات پنل" aria-controls="panel-navigation"/>{menuSearch&&<button type="button" onClick={()=>{setMenuSearch("");menuSearchRef.current?.focus();}} aria-label="پاک کردن جستجوی منو">×</button>}</div>
      <button type="button" className="menu-search-trigger" aria-label="باز کردن جستجوی منو" onClick={()=>{setSidebarCollapsed(false);setTimeout(()=>menuSearchRef.current?.focus(),0);}}>⌕</button>
      {menuQuery&&<div className="menu-result-count" role="status">{fa(matchingMenuCount)} صفحه پیدا شد</div>}
      <button type="button" className="sidebar-toggle" title={sidebarCollapsed?"بازگرداندن منوی کامل":"مینیمایز کردن منو"} aria-label={sidebarCollapsed?"بازگرداندن منوی کامل":"مینیمایز کردن منو"} onClick={toggleSidebarCollapsed}><span aria-hidden="true">{sidebarCollapsed?"⇥":"⇔"}</span><span className="sidebar-toggle-label">{sidebarCollapsed?"بازگشت منو":"مینیمایز منو"}</span></button>
      <nav ref={menuNavRef} id="panel-navigation" className="nav" aria-label="صفحات مدیریت" style={{flex:1}}>{menuSections.map(([title,ks])=>{ const open=!!menuQuery||!!openSections[title];
        return(<div key={title} className={"navsec"+(open?" open":"")}>
          <button className="navsec-head" onClick={()=>setOpenSections(cur=>cur[title]?{}:{[title]:true})} aria-expanded={open}>
            <span>{title}</span><span className="navsec-meta"><span className="navsec-count">{fa(ks.length)}</span><span className="nav-chevron">‹</span></span>
          </button>
          <div className="navsec-body" aria-hidden={!open} style={{maxHeight:open?`${ks.length*60}px`:'0px',opacity:open?1:0}}>
            {ks.map(k=><button key={k} tabIndex={open?0:-1} title={VIEWS[k].t} aria-current={vk===k?"page":undefined} className={"navitem "+(vk===k?"on":"")} onClick={()=>closeOnPick(k)}><span className="ic">{I8(MENU_ICONS[k])}</span><span className="navlabel">{VIEWS[k].t}</span></button>)}
          </div>
        </div>); })}
        {menuQuery&&matchingMenuCount===0&&<p className="menu-empty" role="status">صفحه‌ای پیدا نشد. عبارت دیگری جستجو کنید.</p>}
        <button className="navitem logout-item" onClick={async()=>{try{await _clearWebSession();setMe(null);}catch(e){alert(e.message);}}}><span className="ic">{I8('logout-door')}</span><span className="navlabel">خروج</span></button></nav>
      <div className="apibar">
        <div>برنامه‌نویسی و راه‌اندازی شده توسط شرکت مبین شات مشهد (خرداد ۱۴۰۵)</div>
        <div style={{marginTop:4,opacity:.85}}>نسخهٔ سایت {(window.__health&&window.__health.site_version)?fa(window.__health.site_version):"—"} · <span style={{color:(window.__health?"#16a06a":"#e3403e")}}>{window.__health?"متصل به سرور":"قطع"}</span></div>
      </div>
    </aside>
    <main className="main"><div className="top">
      <button ref={menuButtonRef} className="burger" aria-label={drawer?"بستن منوی صفحات":"باز کردن منوی صفحات"} aria-expanded={drawer} onClick={()=>{setSidebarCollapsed(false);setDrawer(d=>!d);}}><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>
      <div className="page-heading"><div className="page-breadcrumb">پنل مدیریت <span aria-hidden="true">/</span> {currentSection?.[0]||"خطیار"}</div><h2>{VIEWS[vk].t}</h2></div>
      <div className="account-menu-wrap" ref={accountRef}><button type="button" className="who account-trigger" aria-label={'منوی حساب کاربری '+me.name} aria-haspopup="menu" aria-expanded={accountOpen} onClick={()=>setAccountOpen(x=>!x)}><span>{me.name} — {me.role}{me.rank_stars?" · "+"★".repeat(Math.max(0,Math.min(5,+me.rank_stars))):""}</span><div className="av"><AuthenticatedAvatar url={me.photo} name={me.name}/></div><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6"/></svg></button>
        {accountOpen&&<div className="account-dropdown" role="menu"><div className="account-dropdown-head">{me.name}<small>{me.role}</small></div><button role="menuitem" type="button" onClick={()=>{setAccountOpen(false);setPasswordDialog(true);}}>تغییر رمز عبور</button><button role="menuitem" type="button" className="account-logout" onClick={async()=>{setAccountOpen(false);try{await _clearWebSession();setMe(null);}catch(e){alert(e.message);}}}>خروج از وب‌سایت</button></div>}
      </div></div>
      {passwordDialog&&<AccountPasswordDialog onClose={()=>setPasswordDialog(false)}/>}
      <div id="panel-content" className="page-content" data-page={vk} tabIndex={-1}><View canNavigate={can}/></div></main></div>);
}

const PANEL_BUILD_VERSION = "2.0.48";
/* خطیار: تضمین می‌کند بعد از هر بار انتشار نسخهٔ جدید، کاربر با اولین بار باز کردن/ورود به پنل،
   نسخهٔ تازهٔ فایل‌ها (نه نسخهٔ کش‌شدهٔ قدیمی مرورگر) را ببیند — بدون این‌که مجبور شود دوباره وارد شود،
   چون این بررسی همیشه پیش از نمایش صفحهٔ ورود انجام می‌شود. */
async function khEnsureFreshBuild(){
  try{
    if(!(window.__health&&window.__health.site_version))return;
    const serverV=String(window.__health.site_version);
    if(serverV===PANEL_BUILD_VERSION)return;
    if(sessionStorage.getItem('kh_reloaded_for_'+serverV)==='1')return; // از حلقهٔ رفرش بی‌پایان جلوگیری می‌کند
    sessionStorage.setItem('kh_reloaded_for_'+serverV,'1');
    if(window.caches){try{const names=await caches.keys();await Promise.all(names.map(n=>caches.delete(n)));}catch(e){}}
    location.href=location.pathname+'?_v='+encodeURIComponent(serverV)+'&_t='+Date.now();
  }catch(e){}
}
async function khForceFreshReloadAfterLogin(){
  try{
    if(window.caches){const names=await caches.keys();await Promise.all(names.map(n=>caches.delete(n)));}
  }catch(e){}
}

(async ()=>{
  const ok = await checkConnection();
  const root = document.getElementById("root");
  if(!ok){ const loader=document.getElementById("kh-initial-loader"); if(loader) loader.classList.add("kh-loader-hide"); root.innerHTML = '<div style="min-height:100vh;display:grid;place-items:center;text-align:center;padding:24px;font-family:Vazirmatn"><div><h2 style="color:#e23b54">اتصال به سرور برقرار نشد</h2><p style="color:#6b7890;max-width:420px;line-height:2">این پنل باید از آدرس سرور باز شود (مثل https://app.yousefipour.ir/). لطفاً آدرس <b>/api/health</b> را بررسی کنید و مطمئن شوید نصب کامل شده است.</p></div></div>'; return; }
  await khEnsureFreshBuild();
  console.log("PANEL BUILD:",PANEL_BUILD_VERSION);
  ReactDOM.createRoot(root).render(<App/>); requestAnimationFrame(()=>requestAnimationFrame(()=>{const loader=document.getElementById("kh-initial-loader");if(loader)loader.classList.add("kh-loader-hide");}));
})();

// DEPLOY-SYNC: complaints canonical module v269
