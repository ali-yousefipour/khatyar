/* Shared long-operation feedback for the administrative web shell.
 * The work-report progress dialog remains authoritative for its own job.
 * Never fabricate a percentage for requests without server progress data.
 */
(function (win, doc) {
  'use strict';
  if (!win || !doc || win.KhatyarLongOperation) return;
  const nativeFetch = win.fetch;
  if (typeof nativeFetch !== 'function') return;
  const DELAY_MS = 600;
  const MAX_WAIT_MS = 180000; // Explicit export/report jobs retain their own progress.
  const BACKGROUND_WAIT_MS = 20000;
  const tasks = new Map();
  const explicitOperationHolds = new Map();
  let seq = 0;
  let host = null;

  const excluded = /\/(?:health|auth\/me|session\/(?:renew|me)|radio|presence\/live|notifications?|ping|heartbeat)(?:\/|$)/i;
  // Live map is updated every few seconds; its polling must never open the
  // blocking, global progress dialog. Keep report/download loaders unchanged.
  const liveMapPolling = /^\/api\/(?:admin\/)?(?:live(?:[-\/](?:map|locations?|positions?|staff))?|live-map(?:[-\/].*)?|map(?:[-\/](?:live|locations?|positions?|staff))?|(?:staff[-\/])?locations?|(?:staff[-\/])?positions?)(?:\/|$)/i;
  const reports = /(?:export|download|report|excel|xlsx|csv|pdf|print|backup|statement|صورت.?وضعیت|گزارش)/i;
  const calculations = /(?:calculat|recalculat|recalc|(?:^|[-_/])calc(?:[-_/]|$)|(?:^|[-_/])summary(?:[-_/]|$)|finaliz(?:e|ation)|generat(?:e|ion)|refresh|محاسبه)/i;
  const fileExtensions = /\.(?:xlsx?|csv|pdf)(?:$|\?)/i;
  // Dashboard cards and their tabs must not appear frozen while API data is pending.
  const dashboardData = /\/api\/admin\/(?:dashboard(?:[-\/]|$)|stats(?:\/|$)|top-workers(?:\/|$)|live-staff-dashboard(?:\/|$)|personnel-distribution(?:\/|$)|mission-dashboard(?:\/|$)|city-dashboard(?:\/|$))/i;
  // The live-map view has continuous polling (locations, users, settings and fences).
  // Suppress EVERY blocking global loader while that view is mounted, including
  // explicitly-started loaders and requests that predate its first map refresh.
  const liveMapVisible = () => !!(typeof doc.querySelector === 'function' &&
    doc.querySelector('.live-map-tabs'));
  const normalize = (input) => {
    try {
      const raw = typeof input === 'string' ? input : input && input.url;
      const url = new URL(raw, win.location.href);
      return url.origin === win.location.origin ? url : null;
    } catch (_) { return null; }
  };
  function classify(input, init) {
    const url = normalize(input);
    if (!url || !url.pathname.startsWith('/api/')) return null;
    if (liveMapVisible()) return null;
    const method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
    // Polling endpoints must not start a fresh operation lease on every tick.
    if (url.pathname === '/api/admin/shift-report/progress' || /(?:^|\/)(?:progress|status)(?:\/|$)/i.test(url.pathname)) return null;
    if (excluded.test(url.pathname) || liveMapPolling.test(url.pathname)) return null;
    const report = reports.test(url.pathname) || fileExtensions.test(url.pathname);
    const calculation=calculations.test(url.pathname);
    const longWork=report||calculation;
    if (method !== 'GET' && !(method === 'POST' && longWork)) return null;
    const dashboard = method === 'GET' && dashboardData.test(url.pathname);
    return {
      title: dashboard ? 'در حال بارگذاری داشبورد' : report ? 'در حال تهیه گزارش یا خروجی' : calculation ? 'در حال انجام محاسبه' : 'در حال دریافت اطلاعات',
      stage: dashboard ? 'در حال دریافت اطلاعات کارت‌ها و تب‌های داشبورد…' : longWork ? 'لطفاً تا آماده‌شدن نتیجه صبر کنید…' : 'دریافت اطلاعات از سامانه در حال انجام است…',
      blocking: /(?:\/export(?:\/|$)|\/download(?:\/|$)|\/backup(?:\/|$)|\/print(?:\/|$))/i.test(url.pathname) || fileExtensions.test(url.pathname),
      keepSession: longWork,
      delay: dashboard || longWork ? 0 : DELAY_MS
    };
  }
  function ensureHost() {
    if (host && host.isConnected) return host;
    if (!doc.body) return null;
    host = doc.createElement('div');
    host.id = 'kh-long-operation-progress';
    host.setAttribute('role', 'status');
    host.setAttribute('aria-live', 'polite');
    host.setAttribute('aria-atomic', 'true');
    host.setAttribute('dir', 'rtl');
    host.hidden = true;
    host.innerHTML = '<div class="kh-long-operation-card"><span class="kh-long-operation-spinner" aria-hidden="true"></span><h3 data-long-title>در حال دریافت اطلاعات</h3><strong data-long-progress>در حال پردازش…</strong><progress aria-label="پیشرفت عملیات"></progress><p data-long-stage></p></div>';
    doc.body.appendChild(host);
    return host;
  }
  function workDialogActive() {
    const work = doc.getElementById('kh-work-progress');
    return !!(work && !work.hidden && work.open);
  }
  function paint() {
    const el = ensureHost();
    if (!el) return;
    if (liveMapVisible() || workDialogActive() || doc.visibilityState === 'hidden') {
      el.hidden = true;
      return;
    }
    const started = Array.from(tasks.values()).filter(task => task.started);
    const current = started.find(task => task.blocking) || started[0];
    el.hidden = !current;
    if (!current) return;
    el.setAttribute('data-mode',current.blocking?'blocking':'background');
    el.querySelector('[data-long-title]').textContent = current.title;
    el.querySelector('[data-long-stage]').textContent = current.stage;
    const bar = el.querySelector('progress');
    const label = el.querySelector('[data-long-progress]');
    if (typeof current.percent === 'number' && Number.isFinite(current.percent)) {
      const value = Math.min(100, Math.max(0, current.percent));
      bar.value = value;
      bar.max = 100;
      label.textContent = String(Math.round(value)).replace(/\d/g, x => '۰۱۲۳۴۵۶۷۸۹'[x]) + '٪';
    } else {
      bar.removeAttribute('value');
      label.textContent = 'در حال پردازش…';
    }
  }
  function begin(details, delay) {
    const id = ++seq;
    const task = { ...details, started: false, timer: null, watchdog: null };
    tasks.set(id, task);
    const wait = delay == null ? DELAY_MS : Math.max(0, delay);
    if (wait === 0) {
      task.started = true;
      paint(); // Paint before the network request or expensive React tab render begins.
    } else {
      task.timer = win.setTimeout(() => {
        if (!tasks.has(id)) return;
        task.started = true;
        paint();
      }, wait);
    }
    task.watchdog = win.setTimeout(() => end(id,true), task.blocking ? MAX_WAIT_MS : BACKGROUND_WAIT_MS);
    return id;
  }
  function update(id, details) {
    const task = tasks.get(id);
    if (!task) return;
    Object.assign(task, details);
    paint();
  }
  function end(id, preserveSession, successful) {
    const task = tasks.get(id);
    let changed=!!task;
    if (task) {
      win.clearTimeout(task.timer);
      win.clearTimeout(task.watchdog);
      tasks.delete(id);
    }
    if(!preserveSession&&explicitOperationHolds.has(id)){
      const hold=explicitOperationHolds.get(id);explicitOperationHolds.delete(id);
      changed=true;
      Promise.resolve(hold).then(release=>{if(release)release(successful!==false);}).catch(()=>{});
    }
    if(changed)paint();
  }
  function beginExplicit(title,options={}){
    const id=begin({title:String(title||'در حال پردازش'),stage:options.stage||'در حال انجام عملیات…',percent:options.percent,blocking:options.blocking!==false},options.delay);
    const idle=win.KhatyarWebIdle;
    if(idle&&typeof idle.beginOperation==='function'){
      try{explicitOperationHolds.set(id,Promise.resolve(idle.beginOperation()).catch(()=>null));}catch(_){}
    }
    return id;
  }
  win.KhatyarLongOperation = Object.freeze({
    begin: beginExplicit,
    update: (id, options) => update(id, options || {}),
    end: (id, success) => end(id, false, success!==false),
    classify
  });
  // Most authenticated panel calls intentionally use the pre-captured browser
  // fetch, bypassing window.fetch. Instrument BOTH entry points without nesting.
  // Finishing at response headers is too early: tables often take much longer
  // to receive/parse the response body than to receive its HTTP status.
  function trackedFetch(native) {
    return function (input, init) {
      const detail = classify(input, init);
      if (!detail) return native.apply(this, arguments);
      const id = begin(detail, detail.delay);
      const signal = init?.signal || input?.signal;
      const idle=win.KhatyarWebIdle;
      const shouldHold=detail.keepSession&&idle&&typeof idle.beginOperation==='function';
      let holdPromise=Promise.resolve(null);
      if(shouldHold){
        try{holdPromise=Promise.resolve(idle.beginOperation()).catch(()=>null);}catch(_){holdPromise=Promise.resolve(null);}
      }
      let hold=null,finished=false,outcome=false;
      const finish = success => {
        if(finished)return;
        finished=true;outcome=success===true;
        signal?.removeEventListener?.('abort',onAbort);end(id);
        if(hold)hold(outcome);else holdPromise.then(operation=>{if(operation)operation(outcome);}).catch(()=>{});
      };
      const onAbort=()=>finish(false);
      if(signal?.aborted)finish(false);else signal?.addEventListener?.('abort',onAbort,{once:true});
      const context=this,args=arguments;
      const handleResponse=response=>{
        if (!response || !response.body || response.status === 204 || response.status === 304) {
          finish(response?.ok===true); return response;
        }
        let consumed = false;
        const methods = ['json', 'text', 'blob', 'arrayBuffer', 'formData'];
        for (const method of methods) {
          if (typeof response[method] !== 'function') continue;
          const original = response[method].bind(response);
          try {
            Object.defineProperty(response, method, {
              configurable: true, value: function () {
                consumed = true;
                let value;
                try { value = original.apply(response, arguments); }
                catch (error) { finish(false); throw error; }
                return Promise.resolve(value).finally(()=>finish(response.ok===true));
              }
            });
          } catch (_) {} // A frozen Response is still usable; watchdog cleans up.
        }
        // A caller that inspects only HTTP status must not leave an orphan hold.
        win.setTimeout(() => { if (!consumed) finish(response.ok===true); }, 1600);
        return response;
      };
      const handleError=error=>{finish(false);throw error;};
      const startRequest=()=>{
        let result;
        try { result = native.apply(context,args); }
        catch (error) { finish(false); throw error; }
        return Promise.resolve(result).then(handleResponse,handleError);
      };
      if(shouldHold)return holdPromise.then(operation=>{hold=operation;return startRequest();},handleError);
      return startRequest();
    };
  }
  win.fetch = trackedFetch(nativeFetch);
  const captured = win.__KHATYAR_NATIVE_FETCH__;
  if (typeof captured === 'function' && captured !== nativeFetch) {
    win.__KHATYAR_NATIVE_FETCH__ = trackedFetch(captured);
  }
  // Some older panel modules and libraries use XMLHttpRequest instead of fetch.
  // Observe only duration; do not inspect or modify request/response payloads.
  const XHR = win.XMLHttpRequest;
  if (XHR && XHR.prototype && typeof XHR.prototype.open === 'function' && typeof XHR.prototype.send === 'function') {
    const originalOpen = XHR.prototype.open;
    const originalSend = XHR.prototype.send;
    const xhrDetails = new WeakMap();
    XHR.prototype.open = function (method, url) {
      xhrDetails.set(this, classify(url, { method }));
      return originalOpen.apply(this, arguments);
    };
    XHR.prototype.send = function () {
      const details = xhrDetails.get(this);
      if (!details) return originalSend.apply(this, arguments);
      const id = begin(details, details.delay);
      const xhr=this,args=arguments,context=this;
      let hold=null,finished=false,outcome=false;
      const finish=success=>{
        if(finished)return;finished=true;outcome=success===true;end(id);
        if(hold)hold(outcome);else holdPromise.then(operation=>{if(operation)operation(outcome);}).catch(()=>{});
      };
      const idle=win.KhatyarWebIdle;
      let holdPromise=Promise.resolve(null);
      if(details.keepSession&&idle&&typeof idle.beginOperation==='function'){
        try{holdPromise=Promise.resolve(idle.beginOperation()).catch(()=>null);}catch(_){holdPromise=Promise.resolve(null);}
      }
      this.addEventListener('loadend', () => finish(xhr.status>=200&&xhr.status<400), { once: true });
      if(details.keepSession&&idle&&typeof idle.beginOperation==='function'){
        holdPromise.then(operation=>{
          hold=operation;
          if(finished)return;
          if(xhrDetails.get(xhr)!==details){finish(false);return;}
          try{originalSend.apply(context,args);}catch(error){finish(false);}
        });
        return;
      }
      try { return originalSend.apply(context,args); }
      catch (error) { finish(false); throw error; }
    };
  }
  // Navigation may mount the map after a previous dashboard request has started.
  // Repaint on view changes to close that old loader immediately. Observe only
  // the React root so our own overlay updates cannot create observer loops.
  const root = doc.getElementById('root');
  if (root && typeof win.MutationObserver === 'function') {
    let lastMap = liveMapVisible();
    const navObserver = new win.MutationObserver(() => { if(!tasks.size)return;const next=liveMapVisible();if(next!==lastMap){lastMap=next;paint();} });
    navObserver.observe(root, { childList: true, subtree: true });
  }
  doc.addEventListener('visibilitychange', paint);
  const style = doc.createElement('style');
  style.textContent = `
.kh-login-startup{min-height:100vh;min-height:100dvh;display:grid;place-items:center;padding:16px;background:radial-gradient(circle at 90% 0%,#e6f3ec 0%,#f4f8f6 55%,#edf5f0 100%);direction:rtl;box-sizing:border-box}
.kh-login-startup .kh-long-operation-card{width:min(420px,100%)}
#kh-long-operation-progress[hidden]{display:none!important}
#kh-long-operation-progress{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:16px;background:rgba(8,33,28,.46);font:14px Vazirmatn,Tahoma,sans-serif;direction:rtl}
#kh-long-operation-progress[data-mode="background"]{inset:auto 12px 48px auto;display:block;padding:0;background:transparent;pointer-events:none;max-width:calc(100vw - 24px)}
#kh-long-operation-progress[data-mode="background"] .kh-long-operation-card{display:flex;align-items:center;gap:10px;width:auto;max-width:100%;padding:10px 14px;border-radius:12px;box-shadow:0 4px 20px #0002}
#kh-long-operation-progress[data-mode="background"] .kh-long-operation-spinner{width:20px;height:20px;border-width:2px;flex-shrink:0;margin:0}
#kh-long-operation-progress[data-mode="background"] h3{font-size:12px;margin:0}
#kh-long-operation-progress[data-mode="background"] strong,#kh-long-operation-progress[data-mode="background"] progress,#kh-long-operation-progress[data-mode="background"] p{display:none}
.kh-long-operation-card{width:min(420px,100%);max-height:calc(100dvh - 32px);overflow:auto;box-sizing:border-box;background:#fff;color:#16352b;border:1px solid #d3e5dd;border-radius:22px;box-shadow:0 20px 70px #0004;padding:26px;text-align:center}
.kh-long-operation-card h3{font-size:17px;margin:13px 0}
.kh-long-operation-card strong{display:block;font-size:18px;color:#087f5b}
.kh-long-operation-card p{line-height:1.9;margin:12px 0 0}
.kh-long-operation-card progress{display:block;width:100%;height:14px;margin:14px 0 0;accent-color:#087f5b}
.kh-long-operation-spinner{display:block;width:38px;height:38px;border:4px solid #d6eae1;border-top-color:#087f5b;border-radius:50%;margin:auto;animation:khLongOperationSpin .9s linear infinite}
@keyframes khLongOperationSpin{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){.kh-long-operation-spinner{animation:none}}
@media(max-width:430px){.kh-long-operation-card{padding:18px;border-radius:17px}}
`;
  (doc.head || doc.documentElement).appendChild(style);
})(window, document);
