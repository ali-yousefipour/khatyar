Warning: truncated output (original token count: 704367)
... 1768892 bytes omitted ...

const KH_COMPLAINTS_BUILD = "2026-10-06-v257";
// PANEL BUILD TARGET: 2026-10-14-v1
// Build sync: keep generated panel bundle aligned with panel_source changes.
const { useState, useEffect, useRef, useMemo } = React;
let khChartLoadPromise = null;
function khLoadChart() {
    if (typeof window.Chart === 'function')
        return Promise.resolve(window.Chart);
    if (!khChartLoadPromise) {
        khChartLoadPromise = new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'vendor/chartjs/chart.umd.min.js';
            script.onload = () => { if (typeof window.Chart === 'function')
                resolve(window.Chart);
            else {
                script.remove();
                reject(new Error('Chart.js unavailable'));
            } };
            script.onerror = () => { script.remove(); reject(new Error('Chart.js load failed')); };
            document.head.appendChild(script);
        }).catch(error => { khChartLoadPromise = null; throw error; });
    }
    return khChartLoadPromise;
}
function khMountChart(args) {
    let active = true, chart = null;
    khLoadChart().then(ChartClass => {
        if (!active)
            return;
        const [canvas, options] = args();
        if (!canvas || !canvas.isConnected)
            return;
        canvas.removeAttribute('data-chart-error');
        chart = new ChartClass(canvas, options);
    }).catch(error => {
        if (!active)
            return;
        const [canvas] = args();
        if (canvas) {
            canvas.setAttribute('data-chart-error', 'true');
            canvas.setAttribute('aria-label', 'بارگذاری نمودار ناموفق بود؛ صفحه را دوباره باز کنید.');
        }
        console.warn('Chart rendering failed', error);
    });
    return () => { active = false; if (chart)
        chart.destroy(); };
}
// Navigation icons share the Android dashboard's clean outlined-vector language.
// Unlike the former 3D PNGs, these are themeable, crisp at every zoom and never fail to load.
const I8 = (name) => {
    const n = String(name || '');
    const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' };
    const icon = (/dashboard|layout|grid|app-menu/.test(n)) ? React.createElement(React.Fragment, null,
        React.createElement("rect", { x: "3", y: "3", width: "7", height: "7", rx: "1.5" }),
        React.createElement("rect", { x: "14", y: "3", width: "7", height: "7", rx: "1.5" }),
        React.createElement("rect", { x: "3", y: "14", width: "7", height: "7", rx: "1.5" }),
        React.createElement("rect", { x: "14", y: "14", width: "7", height: "7", rx: "1.5" })) :
        (/map|route|zone|line/.test(n)) ? React.createElement(React.Fragment, null,
            React.createElement("path", { d: "m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z" }),
            React.createElement("path", { d: "M9 3v15m6-12v15" })) :
            (/user|people|present|official|driver|staff|organization|group/.test(n)) ? React.createElement(React.Fragment, null,
                React.createElement("circle", { cx: "9", cy: "8", r: "3" }),
                React.createElement("path", { d: "M3.5 20v-2a5.5 5.5 0 0 1 11 0v2M17 5a3 3 0 0 1 0 6m1 4a5 5 0 0 1 3 5" })) :
                (/attendance|shift|calendar|clock|seniority|temporary/.test(n)) ? React.createElement(React.Fragment, null,
                    React.createElement("rect", { x: "3", y: "5", width: "18", height: "16", rx: "2" }),
                    React.createElement("path", { d: "M7 3v4m10-4v4M3 10h18m-12 5 2 2 4-4" })) :
                    (/chart|gauge|performance|activity|score|health|wave/.test(n)) ? React.createElement(React.Fragment, null,
                        React.createElement("path", { d: "M3 19V5m0 14h18M7 15l4-5 3 3 6-7" }),
                        React.createElement("path", { d: "M17 6h3v3" })) :
                        (/report|document|folder|form|contract|commitment|audit|logs/.test(n)) ? React.createElement(React.Fragment, null,
                            React.createElement("path", { d: "M6 3h9l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" }),
                            React.createElement("path", { d: "M15 3v5h4M8 12h8M8 16h6" })) :
                            (/checklist|request|approval|checked/.test(n)) ? React.createElement(React.Fragment, null,
                                React.createElement("rect", { x: "5", y: "4", width: "14", height: "17", rx: "2" }),
                                React.createElement("path", { d: "M9 4V2h6v2M8 11l2 2 5-5M8 17h8" })) :
                                (/message|sms|bot|radio|envelope/.test(n)) ? React.createElement(React.Fragment, null,
                                    React.createElement("path", { d: "M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 3v-5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" }),
                                    React.createElement("path", { d: "M7 10h10M7 14h7" })) :
                                    (/security|lock|session/.test(n)) ? React.createElement(React.Fragment, null,
                                        React.createElement("rect", { x: "5", y: "10", width: "14", height: "11", rx: "2" }),
                                        React.createElement("path", { d: "M8 10V7a4 4 0 0 1 8 0v3m-4 5v2" })) :
                                        (/config|settings|gears|policy|custom/.test(n)) ? React.createElement(React.Fragment, null,
                                            React.createElement("path", { d: "M4 7h16M4 17h16" }),
                                            React.createElement("circle", { cx: "9", cy: "7", r: "3", fill: "var(--icon-surface, #075b4d)" }),
                                            React.createElement("circle", { cx: "16", cy: "17", r: "3", fill: "var(--icon-surface, #075b4d)" })) :
                                            (/car|vehicle|tools|taxi|school/.test(n)) ? React.createElement(React.Fragment, null,
                                                React.createElement("path", { d: "M5 16 3 14l2-7a2 2 0 0 1 2-1h10a2 2 0 0 1 2 1l2 7-2 2H5z" }),
                                                React.createElement("path", { d: "M3 13h18M7 16v3m10-3v3M7 10h.01M17 10h.01" })) :
                                                (/bill|receipt|salary|excel|upload/.test(n)) ? React.createElement(React.Fragment, null,
                                                    React.createElement("path", { d: "M5 3h14v18l-3-2-4 2-4-2-3 2z" }),
                                                    React.createElement("path", { d: "M9 8h6M9 12h6M9 16h3" })) :
                                                    (/camera|covert/.test(n)) ? React.createElement(React.Fragment, null,
                                                        React.createElement("path", { d: "M3 7h5l2-3h4l2 3h5v13H3z" }),
                                                        React.createElement("circle", { cx: "12", cy: "13", r: "4" })) :
                                                        (/welfare|gift|inventory|box|cultural/.test(n)) ? React.createElement(React.Fragment, null,
                                                            React.createElement("path", { d: "M3 9h18v12H3zM2 6h20v4H2zM12 6v15" }),
                                                            React.createElement("path", { d: "M12 6C5-1 3 7 12 6Zm0 0c7-7 9 1 0 0Z" })) :
                                                            (/logout/.test(n)) ? React.createElement(React.Fragment, null,
                                                                React.createElement("path", { d: "M11 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h6M15 7l5 5-5 5m5-5H9" })) :
                                                                React.createElement(React.Fragment, null,
                                                                    React.createElement("circle", { cx: "12", cy: "12", r: "9" }),
                                                                    React.createElement("path", { d: "M12 7v5l3 2" }));
    return React.createElement("svg", { className: "kh-nav-svg", viewBox: "0 0 24 24", width: "22", height: "22", "aria-hidden": "true", focusable: "false", ...common }, icon);
};
// چاپ حرفه‌ای با سربرگ (لوگو + عنوان سازمان + تاریخ تولید) — برای استفادهٔ مشترک در همهٔ گزارش‌ها
function printLetterhead(reportTitle, bodyHtml, opts) {
    const a = document.getElementById("print-area");
    if (!a)
        return;
    const orgTitle = document.title || "سامانه مدیریت و نظارت بر خطوط و نیروهای اجرایی تاکسیرانی";
    const logo = (window.__brandLogo) || "";
    const now = new Date();
    const dateStr = now.toLocaleDateString("fa-IR") + " — " + now.toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" });
    a.innerHTML = `<div style="padding:26px;font-family:Vazirmatn,sans-serif;color:#1c2530">
    <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid #0e8a6a;padding-bottom:14px;margin-bottom:18px">
      <div style="display:flex;align-items:center;gap:12px">
        ${logo ? `<img src="${logo}" style="width:52px;height:52px;object-fit:contain;border-radius:10px"/>` : ""}
        <div><div style="font-weight:800;font-size:16px">${orgTitle}</div>
          <div style="font-size:11px;color:#667085;margin-top:2px">گزارش رسمی سامانه — قابل استناد اداری</div></div>
      </div>
      <div style="text-align:left;font-size:11px;color:#667085">تاریخ تولید گزارش<br/><b style="color:#1c2530;font-size:12px">${dateStr}</b></div>
    </div>
    <h2 style="text-align:center;font-size:17px;margin:0 0 4px">${reportTitle}</h2>
    ${opts && opts.subtitle ? `<p style="text-align:center;color:#667085;font-size:12px;margin:0 0 16px">${opts.subtitle}</p>` : '<div style="margin-bottom:16px"></div>'}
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
const tok = () => { const token = localStorage.token || ''; return { Authorization: 'Bearer ' + token, 'X-Access-Token': token }; };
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
function _cacheTtlFor(p) {
    for (const [prefix, ttl] of Object.entries(_cacheTTL))
        if (p === prefix || p.startsWith(prefix + '?'))
            return ttl;
    return 0;
}
function _invalidateCache() { _readEpoch++; _pendingReads.clear(); for (const k in _cache)
    delete _cache[k]; }
async function _readJsonResponse(r) {
    const text = await r.text();
    try {
        return text ? JSON.parse(text) : {};
    }
    catch (e) {
        if ([429, 502, 503, 504].includes(r.status))
            throw Object.assign(new Error('سرور موقتاً در دسترس نیست؛ کمی بعد دوباره تلاش کنید.'), { status: r.status });
        throw Object.assign(new Error('پاسخ JSON معتبر از سرور دریافت نشد.'), { status: r.status });
    }
}
let _browserRenewalInFlight = null;
async function _renewBrowserSession() {
    if (_browserRenewalInFlight)
        return _browserRenewalInFlight;
    _browserRenewalInFlight = (async () => {
        var _a;
        const legacyRefresh = localStorage.getItem('refresh_token') || '';
        const beforeToken = localStorage.token || '';
        if (localStorage.getItem('kh_web_idle_expired') === '1' && !beforeToken)
            throw Object.assign(new Error('نشست منقضی شده است'), { status: 401 });
        const rawFetch = window.__KHATYAR_NATIVE_FETCH__ || fetch;
        const controller = new AbortController();
        const renewalTimer = setTimeout(() => controller.abort(), 8000);
        try {
            const rr = await rawFetch(API_BASE + '/session/renew', { signal: controller.signal,
                method: 'POST', credentials: 'same-origin', cache: 'no-store',
                headers: { 'content-type': 'application/json', 'accept': 'application/json', 'cache-control': 'no-store', 'X-Khatyar-Cookie-Session': '1' },
                body: JSON.stringify(legacyRefresh ? { refresh: legacyRefresh } : {}),
            });
            const d = await _readJsonResponse(rr);
            if (!rr.ok || !d.access)
                throw Object.assign(new Error(d.error || 'تمدید نشست ناموفق بود'), { status: rr.status });
            if ((localStorage.token || '') !== beforeToken || localStorage.getItem('kh_web_idle_expired') === '1')
                throw Object.assign(new Error('نشست تغییر کرده است'), { status: 401 });
            localStorage.token = d.access;
            localStorage.removeItem('refresh_token');
            (_a = window.KhatyarWebIdle) === null || _a === void 0 ? void 0 : _a.sync();
            return d;
        }
        finally {
            clearTimeout(renewalTimer);
        }
    })();
    try {
        return await _browserRenewalInFlight;
    }
    finally {
        _browserRenewalInFlight = null;
    }
}
async function _clearWebSession() {
    const result = await (window.__KHATYAR_NATIVE_FETCH__ || fetch)(API_BASE + '/session/web-signout', {
        method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'content-type': 'application/json', ...tok() }, body: '{}',
    });
    if (!result.ok)
        throw new Error('خروج امن انجام نشد؛ اتصال به سرور را بررسی کنید.');
    localStorage.removeItem('token');
    localStorage.removeItem('refresh_token');
    _invalidateCache();
}
async function _fetchWithAuth(url, options) {
    var _a, _b;
    const rawFetch = window.__KHATYAR_NATIVE_FETCH__ || fetch;
    const initialToken = localStorage.token || '';
    const init = { ...options, credentials: 'same-origin', headers: { ...(options && options.headers || {}), ...tok() } };
    let r = await rawFetch(url, init);
    if (r.status !== 401 || String(url).includes('/session/'))
        return r;
    try {
        if ((_a = options === null || options === void 0 ? void 0 : options.signal) === null || _a === void 0 ? void 0 : _a.aborted)
            return r;
        if ((localStorage.token || '') === initialToken)
            await _renewBrowserSession();
        if ((_b = options === null || options === void 0 ? void 0 : options.signal) === null || _b === void 0 ? void 0 : _b.aborted)
            return r;
        return await rawFetch(url, { ...options, credentials: 'same-origin', headers: { ...(options && options.headers || {}), ...tok() } });
    }
    catch (_) {
        return r;
    }
}
const _pendingReads = new Map();
let _readEpoch = 0;
async function GET(p, opts) {
    const ttl = opts && Object.prototype.hasOwnProperty.call(opts, 'ttl') ? opts.ttl : _cacheTtlFor(p);
    const key = p, token = localStorage.token || '', epoch = _readEpoch;
    const shared = true;
    const timeoutMs = (opts === null || opts === void 0 ? void 0 : opts.timeoutMs) || (/(?:report|export|download|backup)/i.test(p) ? 120000 : 20000);
    if (ttl && _cache[key] && _cache[key].token === token && Date.now() - _cache[key].t < ttl)
        return _cache[key].v;
    const flightKey = epoch + '|' + token + '|' + key + '|' + timeoutMs + '|' + ttl;
    if (shared && _pendingReads.has(flightKey))
        return _pendingReads.get(flightKey);
    const load = async () => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const r = await _fetchWithAuth(API_BASE + p, { cache: 'no-store', ...(controller ? { signal: controller.signal } : {}) });
            const v = await _readJsonResponse(r);
            if (!r.ok)
                throw Object.assign(new Error(v.error || v.message || (r.status === 503 ? 'سرور موقتاً شلوغ است؛ دوباره تلاش کنید.' : 'خطای سرور (HTTP ' + r.status + ')')), { status: r.status });
            if (ttl && epoch === _readEpoch && token === (localStorage.token || ''))
                _cache[key] = { t: Date.now(), v, token };
            return v;
        }
        catch (error) {
            if (controller && controller.signal.aborted)
                throw new Error('زمان دریافت اطلاعات پایان یافت؛ دوباره تلاش کنید.');
            if ((error === null || error === void 0 ? void 0 : error.name) === 'TypeError')
                throw new Error('ارتباط با سرور برقرار نشد. اتصال شبکه را بررسی کنید و دوباره تلاش کنید.');
            throw error;
        }
        finally {
            if (timer)
                clearTimeout(timer);
        }
    };
    if (!shared)
        return load();
    const pending = load();
    _pendingReads.set(flightKey, pending);
    try {
        return await pending;
    }
    finally {
        if (_pendingReads.get(flightKey) === pending)
            _pendingReads.delete(flightKey);
    }
}
async function downloadProtectedFile(path, filename) {
    // The generic network indicator ends when headers arrive; keep this job
    // active until the actual report body has been received and handed to the browser.
    const progress = window.KhatyarLongOperation;
    const job = progress === null || progress === void 0 ? void 0 : progress.begin('در حال دریافت فایل گزارش', { stage: 'در حال دریافت و آماده‌سازی فایل…', delay: 400 });
    try {
        const r = await fetch(API_BASE + path, { headers: tok(), cache: 'no-store' });
        if (!r.ok) {
            let m = 'خطا در دریافت خروجی';
            try {
                const j = await r.json();
                m = j.error || j.message || m;
            }
            catch (_) { }
            throw new Error(m);
        }
        const blob = await r.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename || 'report.xlsx';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
    finally {
        if (job != null)
            progress.end(job);
    }
}
function exportXlsx(rows, sheetName, filename) {
    if (typeof XLSX === 'undefined')
        throw new Error('کتابخانه خروجی Excel بارگذاری نشده است');
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, String(sheetName || 'گزارش').slice(0, 31));
    XLSX.writeFile(wb, filename);
}
async function SEND(method, p, body) {
    var _a, _b;
    const mutation = /^(PUT|PATCH|DELETE|POST)$/i.test(method) && !/(?:\/session\/|\/check-leave-window|\/preview(?:\/|$)|\/validate(?:\/|$)|\/search(?:\/|$)|\/test(?:\/|$)|\/export(?:\/|$))/i.test(p);
    try {
        const r = await _fetchWithAuth(API_BASE + p, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
        const v = await _readJsonResponse(r);
        if (!r.ok || (v === null || v === void 0 ? void 0 : v.ok) === false || (v === null || v === void 0 ? void 0 : v.success) === false)
            throw new Error((v === null || v === void 0 ? void 0 : v.error) || (v === null || v === void 0 ? void 0 : v.message) || 'خطای سرور');
        _invalidateCache();
        if (mutation && v && (v.ok === true || v.success === true || v.id != null))
            (_a = window.KhatyarToast) === null || _a === void 0 ? void 0 : _a.success(method === 'DELETE' ? 'حذف با موفقیت انجام شد.' : 'عملیات با موفقیت انجام شد.');
        return v;
    }
    catch (error) {
        if (mutation)
            (_b = window.KhatyarToast) === null || _b === void 0 ? void 0 : _b.error(error.message || 'ذخیره‌سازی ناموفق بود.');
        throw error;
    }
}
// باز کردن تصویر؛ اگر مسیر فایل فیزیکی (/api/media) باشد با توکن دریافت و در تب جدید باز می‌شود؛
// اگر data URI (base64 قدیمی) باشد مستقیماً باز می‌شود.
async function openMediaUrl(url) {
    if (!url)
        return;
    if (url.indexOf('data:') === 0) {
        const w = window.open();
        if (w)
            w.document.write('<img src="' + url + '" style="max-width:100%"/>');
        return;
    }
    try {
        const full = url.indexOf('/api/') === 0 ? (API_BASE.replace(/\/api$/, '') + url) : url;
        const r = await fetch(full, { headers: tok() });
        if (!r.ok)
            throw new Error('خطا در دریافت تصویر');
        const blob = await r.blob();
        const obj = URL.createObjectURL(blob);
        window.open(obj, '_blank');
        setTimeout(() => URL.revokeObjectURL(obj), 60000);
    }
    catch (e) {
        alert(e.message || 'خطا در نمایش تصویر');
    }
}
// بررسی اتصال به سرور (بدون حالت دمو؛ در صورت قطع اتصال خطا نمایش داده می‌شود)
async function checkConnection() {
    for (const url of [API_BASE + '/health', '/health']) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8000);
        try {
            const r = await fetch(url, { cache: 'no-store', signal: controller.signal });
            if (r.ok) {
                window.__health = await r.json().catch(() => ({}));
                return true;
            }
        }
        catch (e) { }
        finally {
            clearTimeout(timer);
        }
    }
    return false;
}
const db = {
    // نکته: بدنهٔ ورود به‌جای JSON با فرم urlencoded ارسال می‌شود، چون WAF هاست درخواست‌های
    // POST با Content-Type: application/json را (به‌خصوص برای فیلدهای شبیه به فرم ورود) مسدود
    // می‌کند؛ با تست مستقیم روی سرور واقعی تأیید شد که فرم urlencoded بدون مشکل عبور می‌کند.
    webLoginConfig: () => GET('/session/web-login-config'),
    loginPassword: async (username, password) => {
        var _a;
        const u = String(username || '').trim(), p = String(password || '');
        if (!u)
            throw new Error('نام کاربری را وارد کنید');
        if (!p)
            throw new Error('کلمه عبور را وارد کنید');
        let deviceId = localStorage.getItem('kh_web_device_id');
        if (!deviceId) {
            deviceId = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : ('web-' + Date.now() + '-' + Math.random().toString(36).slice(2));
            localStorage.setItem('kh_web_device_id', deviceId);
        }
        const r = await (window.__KHATYAR_NATIVE_FETCH__ || fetch)(API_BASE + '/session/start', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json', 'accept': 'application/json', 'cache-control': 'no-store', 'X-Khatyar-Cookie-Session': '1' }, body: JSON.stringify({ username: u, password: p, device_id: deviceId, device_type: 'web' }), cache: 'no-store' });
        const d = await _readJsonResponse(r);
        if (!r.ok)
            throw new Error(d.error || d.message || ('ورود ناموفق بود (HTTP ' + r.status + ')'));
        if (!d.access)
            throw new Error('پاسخ ورود ناقص است: توکن دریافت نشد.');
        localStorage.token = d.access;
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('kh_web_idle_expired');
        (_a = window.KhatyarWebIdle) === null || _a === void 0 ? void 0 : _a.sync();
        _invalidateCache();
        return d;
    },
    webLoginOtpRequest: async (username) => {
        const u = String(username || '').trim();
        if (!u)
            throw new Error('نام کاربری را وارد کنید');
        const r = await (window.__KHATYAR_NATIVE_FETCH__ || fetch)(API_BASE + '/session/otp-request', { method: 'POST', headers: { 'content-type': 'application/json', 'accept': 'application/json', 'cache-control': 'no-store' }, body: JSON.stringify({ username: u }), cache: 'no-store' });
        const d = await _readJsonResponse(r);
        if (!r.ok)
            throw new Error(d.error || d.message || ('ارسال کد ناموفق بود (HTTP ' + r.status + ')'));
        return d;
    },
    webLoginOtpVerify: async (username, code) => {
        var _a;
        const u = String(username || '').trim(), c = String(code || '').trim();
        const latin = c.replace(/[۰-۹]/g, d => '0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(d)]);
        if (!u)
            throw new Error('نام کاربری را وارد کنید');
        if (!/^\d{6}$/.test(latin))
            throw new Error('کد شش‌رقمی را وارد کنید');
        let deviceId = localStorage.getItem('kh_web_device_id');
        if (!deviceId) {
            deviceId = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : ('web-' + Date.now() + '-' + Math.random().toString(36).slice(2));
            localStorage.setItem('kh_web_device_id', deviceId);
        }
        const r = await (window.__KHATYAR_NATIVE_FETCH__ || fetch)(API_BASE + '/session/otp-verify', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json', 'accept': 'application/json', 'cache-control': 'no-store', 'X-Khatyar-Cookie-Session': '1' }, body: JSON.stringify({ username: u, code: latin, device_id: deviceId }), cache: 'no-store' });
        const d = await _readJsonResponse(r);
        if (!r.ok)
            throw new Error(d.error || d.message || ('تأیید کد ناموفق بود (HTTP ' + r.status + ')'));
        if (!d.access)
            throw new Error('پاسخ ورود ناقص است: توکن دریافت نشد.');
        localStorage.token = d.access;
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('kh_web_idle_expired');
        (_a = window.KhatyarWebIdle) === null || _a === void 0 ? void 0 : _a.sync();
        _invalidateCache();
        return d;
    },
    restoreSession: async () => {
        const access = localStorage.token || '';
        if (!access && localStorage.getItem('kh_web_idle_expired') === '1')
            return null;
        const me = async () => {
            const r = await (window.__KHATYAR_NATIVE_FETCH__ || fetch)(API_BASE + '/auth/me', { headers: tok(), cache: 'no-store', credentials: 'same-origin' });
            const d = await _readJsonResponse(r);
            if (!r.ok)
                throw Object.assign(new Error(d.error || d.message || 'نشست نامعتبر است'), { status: r.status });
            return d.user || null;
        };
        if (access) {
            try {
                return await me();
            }
            catch (e) {
                if (e.status !== 401)
                    throw e;
            }
        }
        try {
            await _renewBrowserSession();
            return await me();
        }
        catch (e) {
            if (e.status === 401) {
                localStorage.removeItem('token');
                localStorage.removeItem('refresh_token');
                return null;
            }
            throw e; // Preserve credentials on 403, 5xx and network errors.
        }
    },
    stats: () => GET('/admin/stats'),
    systemHealthDashboard: () => GET('/admin/system-health-dashboard'),
    systemHealthRunChecks: () => SEND('POST', '/admin/system-health-dashboard/run', {}),
    systemHealthIncidents: () => GET('/admin/system-health-incidents'),
    deviceHealth: (q = '') => GET('/admin/device-health?q=' + encodeURIComponent(q)),
    users: (params) => GET('/admin/users?' + new URLSearchParams(params || {}).toString()),
    userCommitments: (id) => GET('/admin/user-commitments?user_id=' + encodeURIComponent(id)),
    orgChart: () => GET('/admin/org-chart'),
    salarySlipUsers: (q = '') => GET('/admin/salary-slips/users?q=' + encodeURIComponent(q)),
    salarySlipsForUser: (id) => GET('/admin/users/' + id + '/salary-slips'),
    salarySlipDelete: (id) => SEND('DELETE', '/admin/salary-slips/' + id, {}),
    salarySlipUpload: async (id, fields, file) => {
        const fd = new FormData();
        Object.entries(fields || {}).forEach(([k, v]) => fd.append(k, String(v !== null && v !== void 0 ? v : '')));
        fd.append('file', file, file.name || 'salary-slip');
        const r = await fetch(API_BASE + '/admin/users/' + id + '/salary-slips', { method: 'POST', headers: tok(), body: fd });
        const v = await _readJsonResponse(r);
        if (!r.ok)
            throw new Error(v.error || v.message || 'خطا در بارگذاری فیش');
        _invalidateCache();
        return v;
    },
    roles: () => GET('/admin/roles'),
    smsCredit: () => GET('/admin/sms/credit'),
    smsTest: (mobile, message) => SEND('POST', '/admin/sms/test', { mobile, message }),
    smsTemplates: () => GET('/sms/templates'),
    smsDrivers: () => GET('/my/sms-drivers'),
    smsSend: (driver_ids, message) => SEND('POST', '/sms/send', { driver_ids, message }),
    smsLog: (from, to, kind, sentBy) => GET(`/admin/sms-log?from=${from}&to=${to}${kind ? `&kind=${kind}` : ""}${sentBy ? `&sent_by=${sentBy}` : ""}`),
    smsRefreshStatus: (from, to) => SEND('POST', `/admin/sms-log/refresh-status?from=${from}&to=${to}`, {}),
    smsDriversByLine: (lineId) => GET('/sms/drivers-by-line?line_id=' + lineId),
    smsWebLines: () => GET('/sms/web/lines'),
    smsWebCapacity: () => GET('/sms/web/capacity', { ttl: 0, timeoutMs: 60000 }),
    smsWebStatus: id => GET('/sms/web/operations/' + encodeURIComponent(id), { ttl: 0 }),
    smsWebQueue: () => GET('/sms/web/operations', { ttl: 0 }),
    smsWebDetail: id => GET('/sms/web/operations/' + encodeURIComponent(id) + '/detail', { ttl: 0 }),
    smsWebEdit: (id, body) => SEND('PUT', '/sms/web/operations/' + encodeURIComponent(id), body),
    smsWebCancel: id => SEND('POST', '/sms/web/operations/' + encodeURIComponent(id) + '/cancel', {}),
    smsWebRetryFailed: (id, body) => SEND('POST', '/sms/web/operations/' + encodeURIComponent(id) + '/retry-failed', body),
    smsWebProcess: async (id) => {
        const r = await _fetchWithAuth(API_BASE + '/sms/web/operations/' + encodeURIComponent(id) + '/process', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
        const v = await _readJsonResponse(r);
        if (!r.ok || !(v === null || v === void 0 ? void 0 : v.ok))
            throw new Error((v === null || v === void 0 ? void 0 : v.error) || (v === null || v === void 0 ? void 0 : v.message) || 'پردازش صف ناموفق بود');
        return v;
    },
    smsWebDrivers: (lineIds = []) => GET('/sms/web/drivers?line_ids=' + encodeURIComponent(lineIds.join(','))),
    smsSendMixed: (driver_ids, mobiles, message, idempotency_key) => SEND('POST', '/sms/web/send', { driver_ids, mobiles, message, idempotency_key }),
    lines: () => GET('/admin/lines'),
    expiryPreview: (type, mode, days, lines) => GET(`/admin/sms-expiry/preview?type=${type}&mode=${mode}&days=${days}${lines ? `&lines=${lines}` : ""}`),
    expirySample: (type, mode, mobile) => SEND('POST', '/admin/sms-expiry/sample', { type, mode, mobile }),
    expirySend: (type, mode, days, lines) => SEND('POST', '/admin/sms-expiry/send', { type, mode, days, lines }),
    presenceChecks: (from, to, uid) => GET(`/admin/presence-checks?from=${from}&to=${to}${uid ? `&user_id=${uid}` : ""}`),
    presenceCheck: (id) => GET('/admin/presence-checks/' + id),
    presenceExportUrl: (from, to, uid) => `${API_BASE}/admin/presence-checks/export?from=${from}&to=${to}${uid ? `&user_id=${uid}` : ""}`,
    presenceViolations: (from, to) => GET(`/admin/presence-violations?from=${from}&to=${to}`),
    addRole: (obj) => SEND('POST', '/admin/roles', obj),
    updateRole: (id, obj) => SEND('PUT', '/admin/roles/' + id, obj),
    deleteRole: (id) => SEND('DELETE', '/admin/roles/' + id),
    zones: () => GET('/admin/zones'),
    lines: () => GET('/admin/lines'),
    drivers: (params) => GET('/admin/drivers?' + new URLSearchParams(params).toString()),
    driverFull: (id) => GET('/admin/drivers/' + id + '/full'),
    driverPerformance: (nid, year) => GET('/admin/driver-performance?national_id=' + encodeURIComponent(nid) + '&year=' + year),
    driverNotices: (nid) => GET('/admin/driver-notices?national_id=' + encodeURIComponent(nid)),
    deleteDriverNotice: (id) => SEND('DELETE', '/admin/driver-notices/' + id, {}),
    driverNoticesExportUrl: (nid) => API_BASE + '/admin/driver-notices/export?national_id=' + encodeURIComponent(nid),
    driverSms: (id) => GET('/drivers/' + id + '/sms'),
    customFields: () => GET('/admin/custom-fields'),
    addCustomField: (b) => SEND('POST', '/admin/custom-fields', b),
    updCustomField: (id, b) => SEND('PUT', '/admin/custom-fields/' + id, b),
    delCustomField: (id) => SEND('DELETE', '/admin/custom-fields/' + id),
    userCustomValues: (id) => GET('/admin/users/' + id + '/custom-values'),
    saveUserCustomValues: (id, values) => SEND('POST', '/admin/users/' + id + '/custom-values', { values }),
    roleAppItems: () => GET('/admin/role-app-items'),
    saveRoleAppItems: (config) => SEND('POST', '/admin/role-app-items', { config }),
    maintenanceStatus: () => GET('/admin/maintenance'),
    saveMaintenance: (cfg) => SEND('POST', '/admin/maintenance', cfg),
    adminOutages: (qs) => GET('/admin/outages' + (qs || "")),
    usersExportUrl: () => `${API_BASE}/admin/users/export`,
    outagesExportUrl: (qs) => `${API_BASE}/admin/outages/export` + (qs || ""),
    formsAll: () => GET('/admin/forms?all=1'),
    updForm: (id, b) => SEND('PUT', '/admin/forms/' + id, b),
    delForm: (id) => SEND('DELETE', '/admin/forms/' + id, {}),
    formSubs: (id) => GET('/admin/forms/' + id + '/submissions'),
    formExportUrl: (id) => `${API_BASE}/admin/forms/${id}/export`,
    updateDriver: (id, b) => SEND('PUT', '/admin/drivers/' + id, b),
    deleteDriver: (id) => SEND('DELETE', '/admin/drivers/' + id),
    adminSetPhoto: (id, photo) => SEND('POST', '/admin/users/' + id + '/photo', { photo }),
    adminSetSignature: (id, signature_data) => SEND('POST', '/admin/users/' + id + '/signature', { signature_data }),
    invItemTypes: () => GET('/admin/inventory/item-types'),
    invAddItemType: (b) => SEND('POST', '/admin/inventory/item-types', b),
    invUpdItemType: (id, b) => SEND('PUT', '/admin/inventory/item-types/' + id, b),
    invAssign: (b) => SEND('POST', '/admin/inventory/assign', b),
    invLedger: (qs) => GET('/admin/inventory/ledger' + (qs || "")),
    invExportUrl: (qs) => `${API_BASE}/admin/inventory/export` + (qs || ""),
    userSessions: (id) => GET('/admin/users/' + id + '/sessions'),
    bills: () => GET('/admin/bills'),
    reports: () => GET('/reports?per=20').then(d => Array.isArray(d) ? d : (d.items || [])),
    logs: () => GET('/admin/logs'),
    live: (shiftOnly) => GET('/locations/live' + (shiftOnly ? '?shift_only=1' : ''), { timeoutMs: 20000 }),
    track: (uid, from, to) => GET(`/locations/track?user_id=${uid}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`),
    appVersion: () => GET('/app/version'),
    presentStats: () => GET('/admin/present-stats'),
    stationExits: (since) => GET('/admin/station-exits' + (since ? ('?since=' + encodeURIComponent(since)) : '')),
    noticeReasons: () => GET('/notice-reasons'),
    checklist: () => GET('/checklist/template'),
    settings: (opts) => GET('/admin/settings', opts),
    publicSettings: () => GET('/settings/public'),
    report: (type, from, to, q, cursor, lineId) => GET('/admin/report?' + new URLSearchParams({ type, from: from || '', to: to || '', q: q || '', batch: '1', ...(lineId ? { line_id: String(lineId) } : {}), ...(cursor ? { before_id: String(cursor.id), ...(cursor.date ? { before_date: cursor.date } : {}) } : {}) }), { ttl: 0 }),
    userLines: (id) => GET('/admin/users/' + id + '/lines'),
    createUser: (u) => SEND('POST', '/admin/users', u),
    updateUser: (id, b) => SEND('PUT', '/admin/users/' + id, b),
    lineIdents: (lineId) => GET('/admin/lines/' + lineId + '/idents'),
    setLineMethods: (lineId, methods) => SEND('PUT', '/admin/lines/' + lineId + '/checkin-methods', { methods }),
    addLineIdent: (lineId, b) => SEND('POST', '/admin/lines/' + lineId + '/idents', b),
    delLineIdent: (id) => SEND('DELETE', '/admin/line-idents/' + id, {}),
    userManagers: (id) => GET('/admin/users/' + id + '/managers'),
    setUserManagers: (id, manager_ids) => SEND('PUT', '/admin/users/' + id + '/managers', { manager_ids }),
    shifts: () => GET('/admin/shifts'),
    shift: (id) => GET('/admin/shifts/' + id),
    saveShift: (b) => SEND('POST', '/admin/shifts', b),
    updateShift: (id, b) => SEND('PUT', '/admin/shifts/' + id, b),
    delShift: (id) => SEND('DELETE', '/admin/shifts/' + id, {}),
    saveShiftDays: (id, days, deleted_dates = []) => SEND('POST', '/admin/shifts/' + id + '/days', { days, deleted_dates }),
    userShifts: () => GET('/admin/user-shifts'),
    setUserShift: (b) => SEND('POST', '/admin/user-shifts', b),
    delUserShift: (uid) => SEND('DELETE', '/admin/user-shifts/' + uid, {}),
    holidays: () => GET('/admin/holidays'),
    addHolidays: (items) => SEND('POST', '/admin/holidays', { items }),
    delHoliday: (jdate) => SEND('DELETE', '/admin/holidays/' + jdate, {}),
    fetchHolidays: (year, month) => SEND('POST', '/admin/holidays/fetch', { year, month }),
    shiftReport: (year, month) => GET('/admin/shift-report?year=' + year + '&month=' + month),
    attendanceReport: (userId, from, to) => {
        const rawId = userId && typeof userId === 'object' ? userId.id : userId;
        const numericId = Number(rawId);
        if (!Number.isSafeInteger(numericId) || numericId <= 0)
            return Promise.reject(new Error('شناسه پرسنل معتبر نیست؛ لطفاً شخص را دوباره انتخاب کنید.'));
        return GET('/admin/attendance-report?user_id=' + encodeURIComponent(String(numericId)) + '&from=' + encodeURIComponent(from) + '&to=' + encodeURIComponent(to));
    },
    attendanceSurplusConvert: (body) => SEND('POST', '/admin/attendance-surplus/convert', body),
    attendanceSurplusReset: (body) => SEND('POST', '/admin/attendance-surplus/reset', body),
    ruleEngineRoles: () => GET('/admin/rule-engine/roles'),
    saveRuleEngineRole: (roleKey, body) => SEND('PUT', '/admin/rule-engine/roles/' + encodeURIComponent(roleKey), body),
    attendanceRejectLogs: (qs) => GET('/admin/attendance-reject-logs' + (qs || '')),
    shiftPlanningDiagnostics: () => GET('/admin/shift-planning/diagnostics'),
    attendanceRecalculate: (body) => SEND('POST', '/admin/attendance/recalculate', body),
    autoCloseOpenSessions: (body) => SEND('POST', '/admin/attendance/auto-close-open-sessions', body),
    userRuleOverrides: (userId) => GET('/admin/rule-engine/user-overrides' + (userId ? ('?user_id=' + encodeURIComponent(userId)) : '')),
    saveUserRuleOverride: (userId, body) => SEND('PUT', '/admin/rule-engine/user-overrides/' + encodeURIComponent(userId), body),
    deleteUserRuleOverride: (userId) => SEND('DELETE', '/admin/rule-engine/user-overrides/' + encodeURIComponent(userId), {}),
    shiftAssignmentAudit: (userId) => GET('/admin/shift-assignment-audit' + (userId ? ('?user_id=' + encodeURIComponent(userId)) : '')),
    attendancePunchEdit: (id, body) => SEND('PUT', '/admin/attendance-punch/' + id, body),
    attendancePunchDelete: (id) => SEND('DELETE', '/admin/attendance-punch/' + id),
    attendancePunchAdd: (body) => SEND('POST', '/admin/attendance-punch', body),
    adminRequestCreate: (body) => SEND('POST', '/admin/requests', body),
    adminRequests: (qs) => GET('/admin/requests' + (qs || '')),
    plateTrainingStatus: () => GET('/admin/plate-training/status'),
    plateTrainingSamples: (qs) => GET('/admin/plate-training/samples' + (qs || '')),
    plateTrainingReview: (id, body) => SEND('POST', '/admin/plate-training/samples/' + id + '/review', body),
    adminRequests: (qs) => GET('/admin/requests' + (qs || "")),
    adminRequestDecision: (id, body) => SEND('POST', '/admin/requests/' + id + '/decision', body),
    adminRequestEdit: (id, body) => SEND('PUT', '/admin/requests/' + id, body),
    adminRequestDelete: (id) => SEND('DELETE', '/admin/requests/' + id, {}),
    userLeaveBalance: (id) => GET('/admin/users/' + id + '/leave-balance'),
    leaveBalanceInitList: () => GET('/admin/leave-balance-init'),
    leaveBalanceInitSave: (items) => SEND('POST', '/admin/leave-balance-init', { items }),
    workDashboard: (year, month) => GET('/admin/work-dashboard' + (year ? ('?year=' + year + '&month=' + month) : "")),
    liveStaffDashboard: () => GET('/admin/live-staff-dashboard', { timeoutMs: 20000 }),
    userPayroll: (id) => GET('/admin/users/' + id + '/payroll'),
    saveUserPayroll: (id, b) => SEND('POST', '/admin/users/' + id + '/payroll', b),
    userPayslip: (id, year, month) => GET('/admin/users/' + id + '/payslip?year=' + year + '&month=' + month),
    payrollExportUrl: (year, month) => `${API_BASE}/admin/payroll/export?year=${year}&month=${month}`,
    seedHolidays1404: () => SEND('POST', '/admin/holidays/seed-1404', {}),
    seedHolidays1405: () => SEND('POST', '/admin/holidays/seed-1405', {}),
    birthdayTest: (user_id) => SEND('POST', '/admin/birthday/test', { user_id }),
    baleSubscribers: () => GET('/admin/bale/subscribers'),
    baleLog: () => GET('/admin/bale/log'),
    baleTest: (mobile, message) => SEND('POST', '/admin/bale/test', { mobile, message }),
    baleMenuItems: () => GET('/admin/bale/menu-items'),
    baleMenuSave: (item) => item.id ? SEND('PUT', '/admin/bale/menu-items/' + item.id, item) : SEND('POST', '/admin/bale/menu-items', item),
    baleMenuDelete: (id) => SEND('DELETE', '/admin/bale/menu-items/' + id, {}),
    baleReplies: () => GET('/admin/bale/custom-replies'),
    baleReplySave: (item) => item.id ? SEND('PUT', '/admin/bale/custom-replies/' + item.id, item) : SEND('POST', '/admin/bale/custom-replies', item),
    baleReplyDelete: (id) => SEND('DELETE', '/admin/bale/custom-replies/' + id, {}),
    baleForms: () => GET('/admin/bale/forms'),
    baleFormSave: (item) => item.id ? SEND('PUT', '/admin/bale/forms/' + item.id, item) : SEND('POST', '/admin/bale/forms', item),
    baleFormDelete: (id) => SEND('DELETE', '/admin/bale/forms/' + id, {}),
    baleSubmissions: (status) => GET('/admin/bale/form-submissions' + (status ? ('?status=' + encodeURIComponent(status)) : '')),
    baleSubmissionReview: (id, body) => SEND('POST', '/admin/bale/form-submissions/' + id + '/review', body),
    baleEvents: () => GET('/admin/bale/events'),
    messengerSubscribers: (platform) => GET('/admin/messengers/' + platform + '/subscribers'),
    messengerLog: (platform) => GET('/admin/messengers/' + platform + '/log'),
    messengerTest: (platform, mobile, text) => SEND('POST', '/admin/messengers/' + platform + '/test', { mobile, text }),
    messengerMenuItems: (platform) => GET('/admin/messengers/' + platform + '/menu-items'),
    messengerMenuSave: (platform, item) => item.id ? SEND('PUT', '/admin/messengers/' + platform + '/menu-items/' + item.id, item) : SEND('POST', '/admin/messengers/' + platform + '/menu-items', item),
    messengerMenuDelete: (platform, id) => SEND('DELETE', '/admin/messengers/' + platform + '/menu-items/' + id, {}),
    messengerReplies: (platform) => GET('/admin/messengers/' + platform + '/custom-replies'),
    messengerReplySave: (platform, item) => item.id ? SEND('PUT', '/admin/messengers/' + platform + '/custom-replies/' + item.id, item) : SEND('POST', '/admin/messengers/' + platform + '/custom-replies', item),
    messengerReplyDelete: (platform, id) => SEND('DELETE', '/admin/messengers/' + platform + '/custom-replies/' + id, {}),
    messengerForms: (platform) => GET('/admin/messengers/' + platform + '/forms'),
    messengerFormSave: (platform, item) => item.id ? SEND('PUT', '/admin/messengers/' + platform + '/forms/' + item.id, item) : SEND('POST', '/admin/messengers/' + platform + '/forms', item),
    messengerFormDelete: (platform, id) => SEND('DELETE', '/admin/messengers/' + platform + '/forms/' + id, {}),
    messengerSubmissions: (platform, status) => GET('/admin/messengers/' + platform + '/form-submissions' + (status ? ('?status=' + encodeURIComponent(status)) : '')),
    messengerSubmissionReview: (platform, id, body) => SEND('POST', '/admin/messengers/' + platform + '/form-submissions/' + id + '/review', body),
    messengerEvents: (platform) => GET('/admin/messengers/' + platform + '/events'),
    messengerRegisterWebhook: (platform) => SEND('POST', '/admin/messengers/' + platform + '/register-webhook', {}),
    messengerSendBulk: (platform, target, text) => SEND('POST', '/admin/messengers/' + platform + '/send', { target, text }),
    messengerSendManual: (mobiles, message) => SEND('POST', '/messengers/send-group', { mobiles, message }),
    messengerInvite: (mobiles, text) => SEND('POST', '/admin/messengers/invite', { mobiles, text }),
    staffAttendance: (from, to) => GET('/admin/staff-attendance?from=' + from + '&to=' + to),
    setOrg: (id, b) => SEND('PUT', '/admin/users/' + id + '/org', b),
    assignLines: (id, ids) => SEND('PUT', '/admin/users/' + id + '/lines', { line_ids: ids }),
    assignCheckinLines: (id, ids) => SEND('PUT', '/admin/users/' + id + '/checkin-lines', { line_ids: ids }),
    revokeDevice: (id, type) => SEND('POST', '/admin/users/' + id + '/revoke-device', type ? { device_type: type } : {}),
    deleteUser: (id) => SEND('DELETE', '/admin/users/' + id),
    resetPassword: (id, password) => SEND('POST', '/admin/users/' + id + '/reset-password', { password }),
    createZone: (name, parentId = null, requiresSubstitute = false, workflow = {}) => SEND('POST', '/admin/zones', { name, parent_id: parentId, leave_requires_substitute: requiresSubstitute, ...workflow }),
    updateZone: (id, name, parentId, requiresSubstitute) => SEND('PUT', '/admin/zones/' + id, { name, ...(parentId === undefined ? {} : { parent_id: parentId }), ...(requiresSubstitute === undefined ? {} : { leave_requires_substitute: requiresSubstitute }) }),
    zoneLeaders: (id, fields) => SEND('PUT', '/admin/zones/' + id + '/leaders', fields),
    zoneWorkflow: (id, fields) => SEND('PUT', '/admin/zones/' + id + '/workflow', fields),
    zoneWorkflowAudit: () => GET('/admin/zones/workflow-audit', { ttl: 0 }),
    deleteZone: (id) => SEND('DELETE', '/admin/zones/' + id, {}),
    addReason: (title) => SEND('POST', '/admin/notice-reasons', { title }),
    delReason: (id) => SEND('DELETE', '/admin/notice-reasons/' + id),
    saveChecklist: (title, items) => SEND('POST', '/admin/checklist-templates', { title, items }),
    reportSubjects: () => GET('/admin/report-subjects'),
    addReportSubject: (title) => SEND('POST', '/admin/report-subjects', { title }),
    delReportSubject: (id) => SEND('DELETE', '/admin/report-subjects/' + id, {}),
    saveSettings: (obj) => SEND('PUT', '/admin/settings', obj),
    reportAction: (id, b) => SEND('POST', '/reports/' + id + '/action', b),
    reportDetail: (id) => GET('/reports/' + id),
    officialVisits: (official, from, to) => GET(`/admin/official-visits?official=${official || ''}&from=${from || ''}&to=${to || ''}`),
    officialChart: () => GET('/admin/official-visits/chart'),
    geofences: () => GET('/geofences'),
    createGeofence: (g) => SEND('POST', '/admin/geofences', g),
    createLine: (l) => SEND('POST', '/admin/lines', l),
    userLeaderboard: () => GET('/admin/user-leaderboard'),
    topWorkers: () => GET('/admin/top-workers'),
    usersLite: (attendanceSearch = false) => GET('/admin/users-lite' + (attendanceSearch ? '?attendance_search=1' : '')),
    userActivity: (uid, date) => GET('/admin/user-activity?user_id=' + uid + '&date=' + date),
    presence: () => GET('/admin/presence'),
    driversSearch: (q) => GET('/admin/drivers-search?q=' + encodeURIComponent(q)),
    deleteGeofence: (id) => SEND('DELETE', '/admin/geofences/' + id),
    messages: () => GET('/admin/messages'),
    sendMessage: (m) => SEND('POST', '/admin/messages', m),
    rolePerms: () => GET('/admin/settings').then(s => s.role_perms || {}),
    cleanupAttachments: () => SEND('POST', '/admin/cleanup-attachments', {}),
    receipts: (id) => GET('/admin/messages/' + id + '/receipts'),
    importExcel: async (kind, file) => {
        const fd = new FormData();
        fd.append('file', file);
        return withExcelImportRequest(3600000, async () => {
            const r = await _fetchWithAuth(API_BASE + '/admin/import/' + kind, { method: 'POST', body: fd });
            const v = await _readJsonResponse(r);
            if (!r.ok || (v === null || v === void 0 ? void 0 : v.ok) !== true)
                throw new Error((v === null || v === void 0 ? void 0 : v.error) || (v === null || v === void 0 ? void 0 : v.message) || 'خطا در بارگذاری فایل');
            _invalidateCache();
            return v;
        });
    },
};
// تبدیل تاریخ میلادی ذخیره‌شده به نمایش شمسی
// فشرده‌سازی خودکار عکس قبل از آپلود (کاهش ابعاد و کیفیت)
async function compressImage(file, maxDim = 1280, quality = 0.6) {
    if (!file || !file.type || file.type.indexOf('image/') !== 0)
        return await fileToDataUrl(file);
    const dataUrl = await fileToDataUrl(file);
    return await new Promise(res => {
        const img = new Image();
        img.onload = () => {
            let { width: w, height: h } = img;
            if (w > h && w > maxDim) {
                h = Math.round(h * maxDim / w);
                w = maxDim;
            }
            else if (h > maxDim) {
                w = Math.round(w * maxDim / h);
                h = maxDim;
            }
            const cv = document.createElement('canvas');
            cv.width = w;
            cv.height = h;
            cv.getContext('2d').drawImage(img, 0, 0, w, h);
            res(cv.toDataURL('image/jpeg', quality));
        };
        img.onerror = () => res(dataUrl);
        img.src = dataUrl;
    });
}
function fileToDataUrl(file) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); }); }
// ---- ابزار تاریخ شمسی (تبدیل + انتخابگر) ----
function gregToJalali(gy, gm, gd) {
    const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
    let jy = (gy <= 1600) ? 0 : 979;
    gy -= (gy <= 1600) ? 621 : 1600;
    let gy2 = (gm > 2) ? (gy + 1) : gy;
    let days = (365 * gy) + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) - 80 + gd + g_d_m[gm - 1];
    jy += 33 * Math.floor(days / 12053);
    days %= 12053;
    jy += 4 * Math.floor(days / 1461);
    days %= 1461;
    if (days > 365) {
        jy += Math.floor((days - 1) / 365);
        days = (days - 1) % 365;
    }
    const jm = (days < 186) ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
    const jd = 1 + ((days < 186) ? (days % 31) : ((days - 186) % 30));
    return [jy, jm, jd];
}
function jalaliToGreg(jy, jm, jd) {
    jy = +jy;
    jm = +jm;
    jd = +jd;
    let gy = (jy <= 979) ? 621 : 1600;
    jy -= (jy <= 979) ? 0 : 979;
    let days = (365 * jy) + (Math.floor(jy / 33) * 8) + Math.floor(((jy % 33) + 3) / 4) + 78 + jd + ((jm < 7) ? (jm - 1) * 31 : ((jm - 7) * 30) + 186);
    gy += 400 * Math.floor(days / 146097);
    days %= 146097;
    if (days > 36524) {
        gy += 100 * Math.floor(--days / 36524);
        days %= 36524;
        if (days >= 365)
            days++;
    }
    gy += 4 * Math.floor(days / 1461);
    days %= 1461;
    if (days > 365) {
        gy += Math.floor((days - 1) / 365);
        days = (days - 1) % 365;
    }
    let gd = days + 1;
    const sal_a = [0, 31, ((gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    let gm = 0;
    for (gm = 1; gm <= 12; gm++) {
        if (gd <= sal_a[gm])
            break;
        gd -= sal_a[gm];
    }
    return [gy, gm, gd];
}
const J_MONTHS = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
function todayJ() { const n = new Date(); return gregToJalali(n.getFullYear(), n.getMonth() + 1, n.getDate()); }
function previousJalaliDay(parts) { const [gy, gm, gd] = jalaliToGreg(...parts); const date = new Date(gy, gm - 1, gd, 12); date.setDate(date.getDate() - 1); return gregToJalali(date.getFullYear(), date.getMonth() + 1, date.getDate()); }
function todayJStr() { const [y, m, d] = todayJ(); return `${y}/${String(m).padStart(2, "0")}/${String(d).padStart(2, "0")}`; }
function isoFromJ(jy, jm, jd) { const [gy, gm, gd] = jalaliToGreg(jy, jm, jd); return `${gy}-${String(gm).padStart(2, "0")}-${String(gd).padStart(2, "0")}`; }
function jLabel(iso) { if (!iso)
    return ""; const [y, m, d] = iso.split("-").map(Number); const [jy, jm, jd] = gregToJalali(y, m, d); return `${jy}/${String(jm).padStart(2, "0")}/${String(jd).padStart(2, "0")}`; }
function seniorityLabel(iso) { if (!iso)
    return ""; const d = new Date(String(iso).replace(' ', 'T')); if (isNaN(d))
    return ""; const now = new Date(); let mo = (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth()); if (now.getDate() < d.getDate())
    mo--; if (mo < 0)
    return "تاریخ نامعتبر"; const y = Math.floor(mo / 12), m = mo % 12; return `سنوات: ${fa(y)} سال و ${fa(m)} ماه`; }
/* KHATYAR_REACT_JDATE_V2 */
function JDate({ value, onChange, placeholder, jalali, yearFrom, yearTo, portal = false }) {
    const [open, setOpen] = useState(false);
    const triggerRef = useRef(null);
    const [popupStyle, setPopupStyle] = useState(null);
    useEffect(() => {
        if (!open || !portal)
            return;
        const position = () => {
            var _a;
            const rect = (_a = triggerRef.current) === null || _a === void 0 ? void 0 : _a.getBoundingClientRect();
            if (!rect)
                return;
            const width = Math.min(330, window.innerWidth - 24);
            const left = Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12));
            const below = window.innerHeight - rect.bottom - 12;
            const above = rect.top - 12;
            const placeAbove = below < 380 && above > below;
            // The inline calendar defaults to right:0. Clear that anchor when portaled;
            // otherwise RTL layout ignores `left` and pins the popup to the viewport edge.
            setPopupStyle({ position: 'fixed', right: 'auto', left, top: placeAbove ? 'auto' : rect.bottom + 7, bottom: placeAbove ? window.innerHeight - rect.top + 7 : 'auto', width, maxHeight: Math.max(180, (placeAbove ? above : below) - 9), overflowY: 'auto', zIndex: 2147483000 });
        };
        position();
        window.addEventListener('resize', position);
        window.addEventListener('scroll', position, true);
        return () => { window.removeEventListener('resize', position); window.removeEventListener('scroll', position, true); };
    }, [open, portal]);
    const parse = () => {
        const raw = String(value || '').trim();
        if (!raw)
            return null;
        const sep = raw.includes('/') ? '/' : '-';
        const p = raw.split(sep).map(Number);
        if (p.length < 3 || p.some(v => !Number.isFinite(v) || v <= 0))
            return null;
        return jalali ? p : gregToJalali(p[0], p[1], p[2]);
    };
    const selected = parse();
    const initial = selected ? { y: selected[0], m: selected[1] } : (() => { const t = todayJ(); return { y: t[0], m: t[1] }; })();
    const [view, setView] = useState(initial);
    useEffect(() => { const p = parse(); if (p)
        setView({ y: p[0], m: p[1] }); }, [value, jalali]);
    const daysIn = (y, m) => {
        const a = jalaliToGreg(y, m, 1), b = jalaliToGreg(m === 12 ? y + 1 : y, m === 12 ? 1 : m + 1, 1);
        return a && b ? Math.round((Date.UTC(b[0], b[1] - 1, b[2]) - Date.UTC(a[0], a[1] - 1, a[2])) / 86400000) : (m <= 6 ? 31 : (m <= 11 ? 30 : 29));
    };
    const firstWeekday = (y, m) => {
        const g = jalaliToGreg(y, m, 1);
        return g ? ((new Date(Date.UTC(g[0], g[1] - 1, g[2], 12)).getUTCDay() + 1) % 7) : 0;
    };
    const [ty, tm, td] = todayJ();
    const yf = yearFrom || Math.max(1200, ty - 80), yt = yearTo || ty + 20;
    const years = [];
    for (let y = yt; y >= yf; y--)
        years.push(y);
    const monthLen = daysIn(view.y, view.m), first = firstWeekday(view.y, view.m), cells = [];
    for (let i = 0; i < first; i++)
        cells.push(React.createElement("span", { key: 'e' + i, style: { height: 36 } }));
    const emit = (y, m, d) => onChange(jalali ? `${y}/${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')}` : isoFromJ(y, m, d));
    for (let d = 1; d <= monthLen; d++) {
        const sel = !!selected && selected[0] === view.y && selected[1] === view.m && selected[2] === d;
        const tod = ty === view.y && tm === view.m && td === d;
        cells.push(React.createElement("button", { key: d, type: "button", className: sel ? "btn p" : "btn g", style: { height: 36, padding: 0, fontSize: 11, fontWeight: sel || tod ? 800 : 500, boxShadow: tod ? 'inset 0 0 0 1.5px var(--brand)' : 'none' }, onClick: () => { emit(view.y, view.m, d); setOpen(false); } }, fa(d)));
    }
    const shift = (delta) => { let y = view.y, m = view.m + delta; if (m < 1) {
        m = 12;
        y--;
    } if (m > 12) {
        m = 1;
        y++;
    } if (y >= yf && y <= yt)
        setView({ y, m }); };
    const label = () => selected ? faPlain(`${selected[0]}/${String(selected[1]).padStart(2, '0')}/${String(selected[2]).padStart(2, '0')}`) : '';
    const calendar = open && React.createElement("div", { style: { position: 'absolute', zIndex: 2147483000, background: '#fff', border: '1px solid var(--line)', borderRadius: 16, padding: 12, boxShadow: '0 18px 50px rgba(0,0,0,.18)', top: 'calc(100% +…232152 tokens truncated…u062C\u0627\u062F \u0648 \u067E\u0631\u06CC\u0646\u062A \u0642\u0631\u0627\u0631\u062F\u0627\u062F \u06A9\u0627\u0631\u06CC\u2026"));
}
const VIEWS = {
    seniority: { t: "سنوات نیروها", ic: "📆", c: PersonnelSeniority },
    covertselfies: { t: "نظارت", ic: "📸", c: CovertSelfies },
    dashboard: { t: "داشبورد مدیریت", ic: "▦", c: Dashboard },
    reportscenter: { t: "مرکز گزارش‌ها", ic: "🗂", c: ReportsCenter },
    health: { t: "داشبورد سلامت سامانه", ic: "◉", c: SystemHealthDashboard },
    map: { t: "نقشهٔ زندهٔ نیروها", ic: "◎", c: LiveMap },
    present: { t: "آمار لحظه‌ای حاضرین در خطوط", ic: "🧍", c: PresentStats },
    presentchart: { t: "نمودار زندهٔ رانندگان حاضر", ic: "📊", c: PresentChart },
    officials: { t: "حضور مسئولین در خط", ic: "👤", c: Officials },
    messages: { t: "پیام‌رسانی به نیروها", ic: "✉", c: Messages },
    salaryslips: { t: "بارگذاری فیش حقوقی", ic: "💳", c: SalarySlipsAdmin },
    subscriptioninvoices: { t: "صدور فاکتور", ic: "🧾", c: SubscriptionInvoicesAdmin },
    messengercenter: { t: "مرکز ارسال ربات‌ها", ic: "🤖", c: MessengerCenterPanel },
    companyrequests: { t: "مدارک ارسالی شرکت", ic: "📨", c: CompanyRequestsAdmin },
    users: { t: "مدیریت کاربران", ic: "☷", c: Users },
    zones: { t: "منطقه‌بندی نیروها", ic: "⬡", c: Zones },
    org: { t: "چارت سازمانی", ic: "⤢", c: OrgChart },
    drivers: { t: "رانندگان و خودروها", ic: "<img>", c: Drivers },
    driverservicereport: { t: "عملکرد و تذکرات تاکسیران", ic: "📈", c: DriverServiceReport },
    lines: { t: "خطوط تاکسیرانی", ic: "⇄", c: Lines },
    bills: { t: "آبونمان و فیش‌ها", ic: "₪", c: Bills },
    config: { t: "تذکرات و چک‌لیست", ic: "✎", c: Config },
    forms: { t: "فرم‌ساز", ic: "▤", c: FormBuilder },
    workcontracts: { t: "ایجاد و پرینت قرارداد کاری", ic: "📄", c: WorkContractsPage },
    reports: { t: "گردش گزارش‌ها", ic: "✉", c: Reports },
    report: { t: "گزارش‌گیری پیشرفته", ic: "📊", c: Reporting },
    perfreport: { t: "گزارش عملکرد پرسنل", ic: "🏆", c: PersonnelPerformance },
    welfare: { t: "رفاهیات روابط عمومی", ic: "🎁", c: Welfare },
    cultural: { t: "فعالیت‌های فرهنگی", ic: "🎭", c: Cultural },
    excel: { t: "ورود اطلاعات (اکسل)", ic: "⤓", c: ExcelImport },
    logs: { t: "لاگ فعالیت‌ها", ic: "⎘", c: Logs },
    useract: { t: "فعالیت کاربران", ic: "⏱", c: UserActivity },
    commitments: { t: "تعهدات انضباطی", ic: "📋", c: Commitments },
    tempdrivers: { t: "رانندگان موقت", ic: "🚕", c: TempDriversPanel },
    presence: { t: "صحت‌سنجی حضور", ic: "📸", c: PresenceChecks },
    sms: { t: "ارسال پیامک", ic: "✉", c: SmsSend },
    smslog: { t: "تاریخچهٔ پیامک", ic: "📜", c: SmsLog },
    attendance: { t: "حضور نیروها", ic: "🕒", c: StaffAttendance },
    shifts: { t: "تنظیمات شیفت کاری", ic: "🗓", c: ShiftManager },
    monthlyworkreport: { t: "گزارش کارکرد ماهانه", ic: "📅", c: ShiftReport },
    attreport: { t: "گزارش تردد پرسنل", ic: "🕒", c: AttendanceReport },
    leavereport: { t: "گزارش مرخصی پرسنل", ic: "🌴", c: PersonnelLeaveReport },
    workpolicy: { t: "سیاست کاری", ic: "📐", c: WorkPolicy },
    requests: { t: "درخواست‌های پرسنل", ic: "📋", c: AdminRequests },
    outages: { t: "قطعی سیستم نوبت‌دهی", ic: "⛔", c: OutageReport },
    missiondashboard: { t: "داشبورد عملیات میدانی", ic: "🧭", c: MissionOperationsDashboard },
    citydashboard: { t: "داشبورد مدیریتی کل‌شهر", ic: "🏙", c: CityOperationsDashboard },
    missiontemplates: { t: "موتور مأموریت — الگوها و تنظیمات", ic: "🎯", c: MissionTemplatesAdmin },
    scoreengine: { t: "موتور امتیازدهی", ic: "🏆", c: ScoreEngineAdmin },
    customfields: { t: "فیلدهای سفارشی", ic: "🧩", c: CustomFieldsManager },
    inventory: { t: "اقلام تحویلی", ic: "📦", c: InventoryAdmin },
    appitems: { t: "آیتم‌های اپ هر سمت", ic: "📱", c: RoleAppItemsView },
    cronstatus: { t: "پایش سلامت کرون‌ها", ic: "⏱", c: CronStatusView },
    activesessions: { t: "جلسات فعال کاربران", ic: "🔐", c: ActiveSessionsView },
    radiocenter: { t: "مرکز بی‌سیم", ic: "📻", c: RadioCenter },
    vehicleassets: { t: "ماشین‌آلات و وسایل مأموریتی", ic: "🚙", c: PersonnelVehicleAssets },
    vehiclechecklist: { t: "چک‌لیست خودرویی و موتوری", ic: "☑", c: PersonnelVehicleChecklistV2 },
    settings: { t: "تنظیمات سامانه", ic: "⚙", c: Settings },
    schoolservice: { t: "سرویس مدارس", ic: "route", c: SchoolServiceLauncher },
    schoolcomplaints: { t: "شکایات سرویس مدارس", ic: "chat-message", c: SchoolComplaintsLauncher },
    complaints: { t: "شکایات تاکسیرانان", ic: "chat-message", c: ComplaintsLauncher },
};
const PANEL_MENU_SECTIONS = [
    ["داشبورد و نقشه", ["dashboard", "missiondashboard", "citydashboard", "map", "present", "presentchart"]],
    ["بازرسی و خدمات", ["officials", "presence", "covertselfies", "outages", "schoolservice", "schoolcomplaints", "complaints", "companyrequests"]],
    ["تاکسی و خطوط", ["drivers", "tempdrivers", "lines", "bills"]],
    ["امور مالی و اشتراک", ["subscriptioninvoices"]],
    ["گزارش‌ها و آمار", ["reportscenter", "monthlyworkreport", "attreport", "leavereport", "perfreport", "driverservicereport", "reports", "report", "useract"]],
    ["پرسنل و منابع انسانی", ["users", "org", "zones", "attendance", "shifts", "workpolicy", "seniority", "requests", "commitments", "salaryslips", "workcontracts"]],
    ["تجهیزات و رفاه", ["vehicleassets", "vehiclechecklist", "inventory", "welfare", "cultural"]],
    ["پیام‌ها و ارتباطات", ["messages", "sms", "smslog", "messengercenter", "radiocenter"]],
    ["تنظیمات و ابزارها", ["missiontemplates", "scoreengine", "forms", "config", "customfields", "excel", "appitems", "settings"]],
    ["سلامت و امنیت", ["health", "cronstatus", "activesessions", "logs"]],
];
const PANEL_MENU_KEYWORDS = {
    sms: "اس ام اس sms پیام کوتاه", smslog: "پیامک ارسال تاریخچه", messages: "پیام صندوق مکاتبه",
    users: "کاربر پرسنل نیرو اعضا", subscriptioninvoices: "صدور فاکتور فروش اشتراک خطیار شرکتها مالی", salaryslips: "حقوق فیش مالی", workcontracts: "قرارداد کاری استخدام پرسنل چاپ پرینت ورد", seniority: "سنوات خدمت سابقه",
    attreport: "تردد ورود خروج حضور", monthlyworkreport: "کارکرد ماهیانه موظفی شیفت سازمان",
    requests: "درخواست مرخصی ماموریت", inventory: "انبار تجهیزات واگذاری تحویل",
    logs: "رویداد رخداد امنیت خطا فعالیت", activesessions: "نشست دستگاه ورود امنیت",
    schoolservice: "مدرسه مدارس سرویس دانش آموز", schoolcomplaints: "شکایت والدین رانندگان مدارس", complaints: "شکایت شکایات اعتراض",
    zones: "منطقه زیرمنطقه منطقه بندی", appitems: "منو آیتم دسترسی سمت",
    covertselfies: "نظارت تصویر عکس سلفی نامحسوس", workpolicy: "قوانین قانون کار سیاست",
    config: "تذکر چک لیست چکلیست", vehiclechecklist: "چک لیست چکلیست خودرو موتور",
    missiontemplates: "ماموریت الگو بازدید برنامه", scoreengine: "امتیاز رتبه ارزیابی",
};
function normalizePanelMenuText(text) {
    return String(text || "").normalize("NFKC").replace(/[يىئ]/g, "ی").replace(/ك/g, "ک").replace(/[أإٱآ]/g, "ا").replace(/ؤ/g, "و").replace(/[\u064b-\u065f\u0670]/g, "").replace(/[\u200c\u200d]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
}
function panelMenuMatches(key, section, query) {
    var _a;
    const tokens = normalizePanelMenuText(query).split(" ").filter(Boolean);
    const haystack = normalizePanelMenuText((((_a = VIEWS[key]) === null || _a === void 0 ? void 0 : _a.t) || "") + " " + section + " " + (PANEL_MENU_KEYWORDS[key] || ""));
    return tokens.every(token => haystack.includes(token));
}
function Login({ onLogin, brand }) {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [code, setCode] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loginMethod, setLoginMethod] = useState(null);
    const [mode, setMode] = useState("request");
    const [configRetry, setConfigRetry] = useState(0);
    const [err, setErr] = useState("");
    const [info, setInfo] = useState(() => { try {
        const msg = sessionStorage.getItem('kh_idle_message') || '';
        sessionStorage.removeItem('kh_idle_message');
        return msg;
    }
    catch (_) {
        return '';
    } });
    const [busy, setBusy] = useState(false);
    const [cooldown, setCooldown] = useState(0);
    useEffect(() => { let active = true; setLoginMethod(null); setErr(""); db.webLoginConfig().then(x => { if (!['password', 'sms_otp', 'bale_otp'].includes(x === null || x === void 0 ? void 0 : x.method))
        throw new Error('روش ورود اعلام‌شده معتبر نیست.'); if (active)
        setLoginMethod(x.method); }).catch(e => { if (active)
        setErr(e.message || 'دریافت روش ورود ناموفق بود.'); }); return () => { active = false; }; }, [configRetry]);
    useEffect(() => { if (cooldown <= 0)
        return; const t = setInterval(() => setCooldown(v => Math.max(0, v - 1)), 1000); return () => clearInterval(t); }, [cooldown]);
    const methodLabel = loginMethod === "sms_otp" ? "پیامک" : loginMethod === "bale_otp" ? "ربات بله" : "نام کاربری و کلمه عبور";
    const normalizedUsername = username.trim();
    const normalizeDigits = value => String(value).replace(/[۰-۹]/g, c => String("۰۱۲۳۴۵۶۷۸۹".indexOf(c))).replace(/[٠-٩]/g, c => String("٠١٢٣٤٥٦٧٨٩".indexOf(c)));
    const requestCode = async () => {
        if (busy || cooldown > 0)
            return;
        if (!normalizedUsername) {
            setErr("نام کاربری را وارد کنید.");
            return;
        }
        setBusy(true);
        setErr("");
        setInfo("");
        try {
            const d = await db.webLoginOtpRequest(normalizedUsername);
            setMode("verify");
            setCode("");
            setCooldown(60);
            setInfo(d.channel === "bale" ? "کد یک‌بارمصرف از طریق ربات بله ارسال شد." : "کد یک‌بارمصرف به شماره همراه ثبت‌شده حساب کاربری ارسال شد.");
        }
        catch (e) {
            setErr(e && e.message ? e.message : "ارسال کد ناموفق بود");
        }
        finally {
            setBusy(false);
        }
    };
    const passwordLogin = async () => {
        if (busy)
            return;
        if (!normalizedUsername || !password) {
            setErr("نام کاربری و کلمه عبور را کامل وارد کنید.");
            return;
        }
        setBusy(true);
        setErr("");
        setInfo("");
        try {
            const d = await db.loginPassword(normalizedUsername, password);
            onLogin(d.user);
        }
        catch (e) {
            setErr(e && e.message ? e.message : "ورود ناموفق بود");
        }
        finally {
            setBusy(false);
        }
    };
    const verify = async () => {
        if (busy)
            return;
        if (code.length !== 6) {
            setErr("کد ورود باید شش رقم باشد.");
            return;
        }
        setBusy(true);
        setErr("");
        setInfo("");
        try {
            const d = await db.webLoginOtpVerify(normalizedUsername, code);
            onLogin(d.user);
        }
        catch (e) {
            setErr(e && e.message ? e.message : "کد واردشده صحیح نیست");
        }
        finally {
            setBusy(false);
        }
    };
    const otp = loginMethod !== "password";
    if (!loginMethod)
        return React.createElement("div", { className: "login-page" },
            React.createElement("div", { className: "panel login-card", role: "status" },
                React.createElement("p", null, err || 'در حال دریافت روش ورود…'),
                err && React.createElement("button", { className: "btn p", onClick: () => setConfigRetry(v => v + 1) }, "\u062A\u0644\u0627\u0634 \u0645\u062C\u062F\u062F")));
    return (React.createElement("div", { className: "login-page" },
        React.createElement("div", { className: "panel login-card" },
            React.createElement("div", { className: "login-brand" },
                (brand === null || brand === void 0 ? void 0 : brand.logo) ? React.createElement("img", { src: brand.logo, alt: "\u0646\u0634\u0627\u0646 \u0633\u0627\u0645\u0627\u0646\u0647" }) : React.createElement("img", { src: "/brand-khatyar.png", alt: "\u0646\u0634\u0627\u0646 \u062E\u0637\u06CC\u0627\u0631" }),
                React.createElement("span", { className: "login-eyebrow" }, "\u067E\u0646\u0644 \u0645\u062F\u06CC\u0631\u06CC\u062A \u0648 \u0646\u0638\u0627\u0631\u062A"),
                React.createElement("h1", null,
                    "\u0648\u0631\u0648\u062F \u0628\u0647 ",
                    (brand === null || brand === void 0 ? void 0 : brand.title) || "خطیار"),
                React.createElement("p", null, "\u0628\u0631\u0627\u06CC \u0627\u062F\u0627\u0645\u0647\u060C \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u062D\u0633\u0627\u0628 \u0633\u0627\u0632\u0645\u0627\u0646\u06CC \u062E\u0648\u062F \u0631\u0627 \u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F.")),
            React.createElement("div", { className: "login-method" },
                "\u0631\u0648\u0634 \u0648\u0631\u0648\u062F \u0641\u0639\u0627\u0644 ",
                React.createElement("strong", null, methodLabel)),
            otp && mode === "request" && React.createElement(React.Fragment, null,
                React.createElement("p", { style: { fontSize: 12, color: "var(--muted)", lineHeight: 1.9, marginBottom: 10 } }, "\u0646\u0627\u0645 \u06A9\u0627\u0631\u0628\u0631\u06CC \u062E\u0648\u062F \u0631\u0627 \u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F \u062A\u0627 \u06A9\u062F \u06CC\u06A9\u200C\u0628\u0627\u0631\u0645\u0635\u0631\u0641 \u0628\u0631\u0627\u06CC \u0634\u0645\u0627 \u0627\u0631\u0633\u0627\u0644 \u0634\u0648\u062F."),
                React.createElement("label", { className: "login-field" },
                    "\u0646\u0627\u0645 \u06A9\u0627\u0631\u0628\u0631\u06CC",
                    React.createElement("input", { className: "input", autoComplete: "username", dir: "ltr", placeholder: "\u0646\u0627\u0645 \u06A9\u0627\u0631\u0628\u0631\u06CC \u0633\u0627\u0632\u0645\u0627\u0646\u06CC", value: username, onChange: e => setUsername(e.target.value), onKeyDown: e => e.key === 'Enter' && requestCode(), autoFocus: true })),
                React.createElement("button", { className: "btn p", style: { width: "100%", marginTop: 14 }, onClick: requestCode, disabled: busy || cooldown > 0 }, busy ? 'در حال ارسال…' : cooldown > 0 ? 'ارسال مجدد (' + cooldown + ')' : 'دریافت کد ورود')),
            otp && mode === "verify" && React.createElement(React.Fragment, null,
                React.createElement("div", { style: { fontSize: 12, color: "var(--muted)", lineHeight: 1.9, marginBottom: 10 } }, loginMethod === "bale_otp" ? "کد شش‌رقمی ارسال‌شده توسط ربات بله را وارد کنید." : "کد شش‌رقمی ارسال‌شده به شماره همراه ثبت‌شده حساب کاربری را وارد کنید."),
                React.createElement("label", { className: "login-field" },
                    "\u06A9\u062F \u0634\u0634\u200C\u0631\u0642\u0645\u06CC \u0648\u0631\u0648\u062F",
                    React.createElement("input", { className: "input login-otp", inputMode: "numeric", autoComplete: "one-time-code", dir: "ltr", maxLength: 6, placeholder: "------", value: code, onChange: e => setCode(normalizeDigits(e.target.value).replace(/[^0-9]/g, '').slice(0, 6)), onKeyDown: e => e.key === 'Enter' && verify(), autoFocus: true })),
                React.createElement("button", { className: "btn p", style: { width: "100%", marginTop: 14 }, onClick: verify, disabled: busy || code.length !== 6 }, busy ? 'در حال بررسی…' : 'تأیید و ورود'),
                React.createElement("div", { className: "row", style: { justifyContent: "space-between", marginTop: 10 } },
                    React.createElement("button", { type: "button", className: "login-text-button", disabled: busy || cooldown > 0, onClick: requestCode }, cooldown > 0 ? `ارسال مجدد تا ${cooldown} ثانیه` : "ارسال مجدد کد"),
                    React.createElement("button", { type: "button", className: "login-text-button", disabled: busy, onClick: () => { setMode("request"); setCode(""); setErr(""); setInfo(""); } }, "\u062A\u063A\u06CC\u06CC\u0631 \u0646\u0627\u0645 \u06A9\u0627\u0631\u0628\u0631\u06CC"))),
            !otp && React.createElement(React.Fragment, null,
                React.createElement("label", { className: "login-field" },
                    "\u0646\u0627\u0645 \u06A9\u0627\u0631\u0628\u0631\u06CC",
                    React.createElement("input", { className: "input", autoComplete: "username", dir: "ltr", placeholder: "\u0646\u0627\u0645 \u06A9\u0627\u0631\u0628\u0631\u06CC \u0633\u0627\u0632\u0645\u0627\u0646\u06CC", value: username, onChange: e => setUsername(e.target.value), onKeyDown: e => e.key === 'Enter' && passwordLogin(), autoFocus: true })),
                React.createElement("label", { className: "login-field" },
                    "\u06A9\u0644\u0645\u0647 \u0639\u0628\u0648\u0631",
                    React.createElement("span", { className: "login-password-wrap" },
                        React.createElement("input", { className: "input", type: showPassword ? "text" : "password", autoComplete: "current-password", dir: "ltr", placeholder: "\u06A9\u0644\u0645\u0647 \u0639\u0628\u0648\u0631", value: password, onChange: e => setPassword(e.target.value), onKeyDown: e => e.key === 'Enter' && passwordLogin() }),
                        React.createElement("button", { type: "button", className: "login-password-toggle", onClick: () => setShowPassword(v => !v), "aria-label": showPassword ? "پنهان کردن کلمه عبور" : "نمایش کلمه عبور", "aria-pressed": showPassword }, showPassword ? "پنهان" : "نمایش"))),
                React.createElement("button", { className: "btn p", style: { width: "100%", marginTop: 14 }, onClick: passwordLogin, disabled: busy }, busy ? "در حال ورود…" : "ورود")),
            info && React.createElement("p", { role: "status", className: "login-feedback login-feedback-ok" }, info),
            err && React.createElement("p", { role: "alert", className: "login-feedback login-feedback-error" }, err))));
}
function FirstLoginPassword({ name, onDone, onLogout }) {
    const [current, setCurrent] = useState(''), [next, setNext] = useState(''), [confirm, setConfirm] = useState('');
    const [busy, setBusy] = useState(false), [error, setError] = useState(''), [visible, setVisible] = useState(false);
    const submit = async (e) => {
        e.preventDefault();
        setError('');
        if (next.length < 12 || next.length > 128) {
            setError('رمز جدید باید بین ۱۲ تا ۱۲۸ کاراکتر باشد.');
            return;
        }
        if (next !== confirm) {
            setError('تکرار رمز جدید مطابقت ندارد.');
            return;
        }
        if (current === next) {
            setError('رمز جدید باید با رمز فعلی متفاوت باشد.');
            return;
        }
        setBusy(true);
        try {
            await SEND('POST', '/my/first-login-password', { current, next });
            await onDone();
        }
        catch (e) {
            setError(e.message || 'تغییر رمز انجام نشد.');
        }
        finally {
            setBusy(false);
        }
    };
    return React.createElement("main", { dir: "rtl", style: { minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '24px 16px', background: 'linear-gradient(145deg,#eaf3ff,#f8fafc 60%,#eef8f4)' } },
        React.createElement("section", { "aria-labelledby": "first-login-title", style: { width: '100%', maxWidth: 460, background: '#fff', border: '1px solid #dbe5ef', borderRadius: 22, padding: 'clamp(22px,5vw,36px)', boxShadow: '0 18px 60px #183b601a', fontFamily: 'Vazirmatn,Tahoma,sans-serif' } },
            React.createElement("div", { "aria-hidden": "true", style: { width: 54, height: 54, display: 'grid', placeItems: 'center', borderRadius: 16, background: '#e9f2ff', color: '#174d90', fontSize: 27, marginBottom: 18 } }, "\uD83D\uDD10"),
            React.createElement("h1", { id: "first-login-title", style: { fontSize: 22, color: '#153455', margin: '0 0 10px' } }, "\u062A\u063A\u06CC\u06CC\u0631 \u0631\u0645\u0632 \u062F\u0631 \u0627\u0648\u0644\u06CC\u0646 \u0648\u0631\u0648\u062F"),
            React.createElement("p", { style: { color: '#536579', lineHeight: 2, margin: '0 0 24px' } },
                "\u0633\u0644\u0627\u0645 ",
                name || 'همکار گرامی',
                "\u060C \u0628\u0631\u0627\u06CC \u062D\u0641\u0627\u0638\u062A \u0627\u0632 \u062D\u0633\u0627\u0628 \u0634\u0645\u0627 \u0644\u0627\u0632\u0645 \u0627\u0633\u062A \u0631\u0645\u0632 \u0627\u0648\u0644\u06CC\u0647 \u0631\u0627 \u062A\u063A\u06CC\u06CC\u0631 \u062F\u0647\u06CC\u062F. \u067E\u0633 \u0627\u0632 \u062B\u0628\u062A \u0631\u0645\u0632 \u062C\u062F\u06CC\u062F\u060C \u067E\u0646\u0644 \u0645\u062F\u06CC\u0631\u06CC\u062A \u0628\u0627\u0632 \u0645\u06CC\u200C\u0634\u0648\u062F."),
            React.createElement("form", { onSubmit: submit, style: { display: 'grid', gap: 16 } },
                React.createElement("label", { style: { display: 'grid', gap: 7, color: '#263e57', fontWeight: 600 } },
                    "\u0631\u0645\u0632 \u0641\u0639\u0644\u06CC",
                    React.createElement("input", { autoComplete: "current-password", type: visible ? 'text' : 'password', required: true, value: current, onChange: e => setCurrent(e.target.value), style: { padding: 13, border: '1px solid #bdcbda', borderRadius: 10, font: 'inherit', width: '100%', boxSizing: 'border-box' } })),
                React.createElement("label", { style: { display: 'grid', gap: 7, color: '#263e57', fontWeight: 600 } },
                    "\u0631\u0645\u0632 \u062C\u062F\u06CC\u062F (\u062D\u062F\u0627\u0642\u0644 \u06F1\u06F2 \u06A9\u0627\u0631\u0627\u06A9\u062A\u0631)",
                    React.createElement("input", { autoComplete: "new-password", minLength: 12, maxLength: 128, type: visible ? 'text' : 'password', required: true, value: next, onChange: e => setNext(e.target.value), style: { padding: 13, border: '1px solid #bdcbda', borderRadius: 10, font: 'inherit', width: '100%', boxSizing: 'border-box' } })),
                React.createElement("label", { style: { display: 'grid', gap: 7, color: '#263e57', fontWeight: 600 } },
                    "\u062A\u06A9\u0631\u0627\u0631 \u0631\u0645\u0632 \u062C\u062F\u06CC\u062F",
                    React.createElement("input", { autoComplete: "new-password", type: visible ? 'text' : 'password', required: true, value: confirm, onChange: e => setConfirm(e.target.value), style: { padding: 13, border: '1px solid #bdcbda', borderRadius: 10, font: 'inherit', width: '100%', boxSizing: 'border-box' } })),
                React.createElement("label", { style: { display: 'flex', alignItems: 'center', gap: 9, color: '#536579', cursor: 'pointer' } },
                    React.createElement("input", { type: "checkbox", checked: visible, onChange: e => setVisible(e.target.checked) }),
                    " \u0646\u0645\u0627\u06CC\u0634 \u0631\u0645\u0632\u0647\u0627"),
                error && React.createElement("p", { role: "alert", style: { color: '#b42318', background: '#fff0ee', padding: 12, borderRadius: 10, margin: 0, lineHeight: 1.8 } }, error),
                React.createElement("button", { disabled: busy, type: "submit", style: { padding: 14, background: '#1765b4', color: '#fff', border: 0, borderRadius: 11, font: '700 15px Vazirmatn,Tahoma', cursor: busy ? 'wait' : 'pointer', opacity: busy ? .65 : 1 } }, busy ? 'در حال ذخیره…' : 'تغییر رمز و ورود به پنل'),
                React.createElement("button", { type: "button", onClick: onLogout, style: { padding: 10, background: 'transparent', border: '1px solid #d3deea', borderRadius: 10, color: '#536579', font: 'inherit', cursor: 'pointer' } }, "\u062E\u0631\u0648\u062C \u0627\u0632 \u062D\u0633\u0627\u0628")),
            React.createElement("p", { style: { fontSize: 12, color: '#66798b', lineHeight: 1.9, margin: '18px 0 0' } }, "\u0627\u06AF\u0631 \u0628\u0627 \u06A9\u062F \u06CC\u06A9\u200C\u0628\u0627\u0631\u0645\u0635\u0631\u0641 \u0648\u0627\u0631\u062F \u0634\u062F\u0647\u200C\u0627\u06CC\u062F \u0648 \u0631\u0645\u0632 \u0641\u0639\u0644\u06CC \u0631\u0627 \u0646\u0645\u06CC\u200C\u062F\u0627\u0646\u06CC\u062F\u060C \u0628\u0627 \u0645\u062F\u06CC\u0631 \u0633\u0627\u0645\u0627\u0646\u0647 \u0628\u0631\u0627\u06CC \u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0631\u0645\u0632 \u0647\u0645\u0627\u0647\u0646\u06AF \u06A9\u0646\u06CC\u062F.")));
}
function AccountPasswordDialog({ onClose }) {
    const [current, setCurrent] = useState(''), [next, setNext] = useState(''), [confirm, setConfirm] = useState('');
    const [saving, setSaving] = useState(false), [error, setError] = useState(''), [done, setDone] = useState(false);
    const submit = async (e) => {
        e.preventDefault();
        setError('');
        if (next.length < 12 || next.length > 128) {
            setError('رمز جدید باید بین ۱۲ تا ۱۲۸ کاراکتر باشد.');
            return;
        }
        if (next !== confirm) {
            setError('رمز جدید و تکرار آن یکسان نیستند.');
            return;
        }
        if (next === current) {
            setError('رمز جدید باید متفاوت از رمز فعلی باشد.');
            return;
        }
        setSaving(true);
        try {
            await SEND('POST', '/admin/change-password', { current, next });
            setDone(true);
            setCurrent('');
            setNext('');
            setConfirm('');
        }
        catch (err) {
            setError(err.message || 'تغییر رمز انجام نشد.');
        }
        finally {
            setSaving(false);
        }
    };
    return React.createElement(Modal, { title: "\u062A\u063A\u06CC\u06CC\u0631 \u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u062D\u0633\u0627\u0628", onClose: onClose, style: { width: 'min(460px,94vw)', direction: 'rtl' } }, done ? React.createElement("div", { role: "status", className: "account-password-success" },
        React.createElement("p", null, "\u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0634\u0645\u0627 \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u062A\u063A\u06CC\u06CC\u0631 \u06A9\u0631\u062F."),
        React.createElement("button", { className: "btn p", type: "button", onClick: onClose }, "\u0628\u0633\u062A\u0646")) : React.createElement("form", { className: "account-password-form", onSubmit: submit },
        React.createElement("label", null,
            "\u0631\u0645\u0632 \u0641\u0639\u0644\u06CC",
            React.createElement("input", { className: "input", type: "password", autoComplete: "current-password", required: true, value: current, onChange: e => setCurrent(e.target.value) })),
        React.createElement("label", null,
            "\u0631\u0645\u0632 \u062C\u062F\u06CC\u062F (\u062D\u062F\u0627\u0642\u0644 \u06F1\u06F2 \u06A9\u0627\u0631\u0627\u06A9\u062A\u0631)",
            React.createElement("input", { className: "input", type: "password", autoComplete: "new-password", required: true, minLength: 12, maxLength: 128, value: next, onChange: e => setNext(e.target.value) })),
        React.createElement("label", null,
            "\u062A\u06A9\u0631\u0627\u0631 \u0631\u0645\u0632 \u062C\u062F\u06CC\u062F",
            React.createElement("input", { className: "input", type: "password", autoComplete: "new-password", required: true, value: confirm, onChange: e => setConfirm(e.target.value) })),
        error && React.createElement("p", { className: "account-password-error", role: "alert" }, error),
        React.createElement("div", { className: "row", style: { justifyContent: 'flex-end', gap: 8 } },
            React.createElement("button", { className: "btn g", type: "button", onClick: onClose }, "\u0627\u0646\u0635\u0631\u0627\u0641"),
            React.createElement("button", { className: "btn p", type: "submit", disabled: saving }, saving ? 'در حال ذخیره…' : 'ذخیره رمز جدید'))));
}
function PanelStartupLoading({ title = "در حال آماده‌سازی پنل مدیریت", stage = "دریافت اطلاعات و تنظیمات اولیه…" }) {
    return React.createElement("div", { className: "kh-login-startup", role: "status", "aria-live": "polite", "aria-label": title },
        React.createElement("div", { className: "kh-long-operation-card" },
            React.createElement("span", { className: "kh-long-operation-spinner", "aria-hidden": "true" }),
            React.createElement("h3", null, title),
            React.createElement("strong", null, "\u062F\u0631 \u062D\u0627\u0644 \u067E\u0631\u062F\u0627\u0632\u0634\u2026"),
            React.createElement("progress", { "aria-label": "\u067E\u06CC\u0634\u0631\u0641\u062A \u0622\u0645\u0627\u062F\u0647\u200C\u0633\u0627\u0632\u06CC \u067E\u0646\u0644" }),
            React.createElement("p", null, stage)));
}
function App() {
    const [me, setMe] = useState(null);
    const [authReady, setAuthReady] = useState(false);
    const [authError, setAuthError] = useState('');
    const [authRetry, setAuthRetry] = useState(0);
    const [v, setV] = useState("dashboard");
    const [allowed, setAllowed] = useState([]);
    const [drawer, setDrawer] = useState(false);
    const [brand, setBrand] = useState({});
    const [navigationRestored, setNavigationRestored] = useState(false);
    useEffect(() => {
        if (!(me === null || me === void 0 ? void 0 : me.is_admin)) {
            setNavigationRestored(false);
            setV('dashboard');
            return;
        }
        try {
            const saved = sessionStorage.getItem('khatyar_admin_view_' + me.id);
            setV(saved && Object.prototype.hasOwnProperty.call(VIEWS, saved) ? saved : 'dashboard');
        }
        catch (_) {
            setV('dashboard');
        }
        setNavigationRestored(true);
    }, [me === null || me === void 0 ? void 0 : me.id, me === null || me === void 0 ? void 0 : me.is_admin]);
    useEffect(() => {
        if (!navigationRestored || !(me === null || me === void 0 ? void 0 : me.is_admin))
            return;
        try {
            sessionStorage.setItem('khatyar_admin_view_' + me.id, v);
        }
        catch (_) { }
    }, [navigationRestored, me === null || me === void 0 ? void 0 : me.id, me === null || me === void 0 ? void 0 : me.is_admin, v]);
    const [menuSearch, setMenuSearch] = useState("");
    const menuQuery = normalizePanelMenuText(menuSearch);
    const menuButtonRef = useRef(null);
    const menuSearchRef = useRef(null);
    const menuNavRef = useRef(null);
    useEffect(() => {
        if (!drawer)
            return;
        const onKey = e => { var _a; if (e.key === "Escape") {
            setDrawer(false);
            (_a = menuButtonRef.current) === null || _a === void 0 ? void 0 : _a.focus();
        } };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [drawer]);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(() => { try {
        return localStorage.getItem("admin_sidebar_collapsed") === "1";
    }
    catch (e) {
        return false;
    } });
    const toggleSidebarCollapsed = () => setSidebarCollapsed(prev => { const next = !prev; try {
        localStorage.setItem("admin_sidebar_collapsed", next ? "1" : "0");
    }
    catch (e) { } return next; });
    // منوهای اصلی در لود اولیه بسته باشند؛ کاربر فقط بخش موردنیاز را باز می‌کند.
    const [openSections, setOpenSections] = useState({});
    const [settingsLoadedFor, setSettingsLoadedFor] = useState(null);
    const settingsLoadError = useRef('');
    const [accountOpen, setAccountOpen] = useState(false);
    const [passwordDialog, setPasswordDialog] = useState(false);
    const accountRef = useRef(null);
    useEffect(() => {
        if (!accountOpen)
            return;
        const close = e => { var _a; if (e.type === 'keydown' && e.key === 'Escape')
            setAccountOpen(false);
        else if (e.type === 'pointerdown' && !((_a = accountRef.current) === null || _a === void 0 ? void 0 : _a.contains(e.target)))
            setAccountOpen(false); };
        document.addEventListener('pointerdown', close);
        document.addEventListener('keydown', close);
        return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close); };
    }, [accountOpen]);
    useEffect(() => { db.publicSettings().then(s => { const b = { title: s.site_title || s.org_title || "خطیار", logo: s.site_logo || s.org_logo || "" }; setBrand(b); document.title = b.title; window.__brandLogo = b.logo; }).catch(() => { }); }, []);
    useEffect(() => { let active = true; setAuthError(''); setAuthReady(false); db.restoreSession().then(u => { if (active)
        setMe(u); }).catch(e => { if (active)
        setAuthError(e.message || 'ارتباط با سرور موقتاً برقرار نیست.'); }).finally(() => { if (active)
        setAuthReady(true); }); return () => { active = false; }; }, [authRetry]);
    useEffect(() => {
        if (!(me === null || me === void 0 ? void 0 : me.is_admin) || me.must_change_pw) {
            setSettingsLoadedFor(null);
            return;
        }
        let live = true;
        const identity = String(me.id) + ':' + String(me.role_id);
        setSettingsLoadedFor(null);
        settingsLoadError.current = '';
        db.settings({ timeoutMs: 15000 }).then(s => {
            if (!live)
                return;
            const all = s.role_perms || {};
            const has = Object.prototype.hasOwnProperty.call(all, String(me.role_id)) || Object.prototype.hasOwnProperty.call(all, me.role_id);
            const rp = all[me.role_id];
            setAllowed(has && Array.isArray(rp) ? rp : null);
            const b = { title: s.site_title || s.org_title || "خطیار", logo: s.site_logo || s.org_logo || "" };
            setBrand(b);
            document.title = b.title;
            window.__brandLogo = b.logo;
        }).catch(e => {
            if (live) {
                // Fail closed if role permissions cannot be loaded, especially after
                // switching accounts in the same browser session.
                setAllowed([]);
                settingsLoadError.current = (e === null || e === void 0 ? void 0 : e.message) || 'دریافت تنظیمات مدیریتی ناموفق بود.';
                console.warn('Panel settings temporarily unavailable:', e.message);
            }
        }).finally(() => { if (live)
            setSettingsLoadedFor(identity); });
        return () => { live = false; };
    }, [me === null || me === void 0 ? void 0 : me.id, me === null || me === void 0 ? void 0 : me.role_id, me === null || me === void 0 ? void 0 : me.is_admin, me === null || me === void 0 ? void 0 : me.must_change_pw, authRetry]);
    if (!authReady)
        return React.createElement(PanelStartupLoading, { title: "\u062F\u0631 \u062D\u0627\u0644 \u0628\u0631\u0631\u0633\u06CC \u0646\u0634\u0633\u062A", stage: "\u0628\u0631\u0631\u0633\u06CC \u0627\u0639\u062A\u0628\u0627\u0631 \u0648\u0631\u0648\u062F \u0648 \u0627\u062A\u0635\u0627\u0644 \u0628\u0647 \u0633\u0631\u0648\u0631\u2026" });
    if (authError && !me)
        return React.createElement("div", { role: "alert", style: { minHeight: "100vh", display: "grid", placeItems: "center", background: "var(--paper)", padding: 22, textAlign: "center" } },
            React.createElement("div", { className: "card-p", style: { maxWidth: 470 } },
                React.createElement("h3", null, "\u0627\u0631\u062A\u0628\u0627\u0637 \u0645\u0648\u0642\u062A \u0628\u0627 \u0633\u0631\u0648\u0631 \u0628\u0631\u0642\u0631\u0627\u0631 \u0646\u06CC\u0633\u062A"),
                React.createElement("p", null, authError),
                React.createElement("p", { className: "muted" }, "\u0646\u0634\u0633\u062A \u0634\u0645\u0627 \u062D\u0641\u0638 \u0634\u062F\u0647 \u0627\u0633\u062A. \u067E\u0633 \u0627\u0632 \u0628\u0631\u0642\u0631\u0627\u0631\u06CC \u0627\u0631\u062A\u0628\u0627\u0637 \u062F\u0648\u0628\u0627\u0631\u0647 \u062A\u0644\u0627\u0634 \u06A9\u0646\u06CC\u062F."),
                React.createElement("button", { type: "button", className: "btn p", onClick: () => setAuthRetry(n => n + 1) }, "\u062A\u0644\u0627\u0634 \u0645\u062C\u062F\u062F")));
    if (!me)
        return React.createElement(Login, { onLogin: setMe, brand: brand });
    if (me.must_change_pw)
        return React.createElement(FirstLoginPassword, { name: me.name, onDone: async () => { const u = await db.restoreSession(); if (!u)
                throw new Error('نشست شما منقضی شده است؛ دوباره وارد شوید.'); setMe(u); }, onLogout: async () => { try {
                await _clearWebSession();
                setMe(null);
            }
            catch (e) {
                alert(e.message);
            } } });
    if (!me.is_admin)
        return (React.createElement("div", { style: { minHeight: "100vh", display: "grid", placeItems: "center", textAlign: "center", padding: 24 } },
            React.createElement("div", null,
                React.createElement("h2", { style: { color: "var(--danger)" } }, "\u062F\u0633\u062A\u0631\u0633\u06CC \u0645\u062F\u06CC\u0631\u06CC\u062A\u06CC \u0646\u062F\u0627\u0631\u06CC\u062F"),
                React.createElement("p", { style: { color: "var(--muted)", maxWidth: 430, lineHeight: 2, marginTop: 8 } }, "\u0648\u0631\u0648\u062F \u0628\u0647 \u0633\u0627\u0645\u0627\u0646\u0647 \u0645\u062F\u06CC\u0631\u06CC\u062A \u0648 \u0646\u0638\u0627\u0631\u062A \u0628\u0631 \u062E\u0637\u0648\u0637 \u0648 \u0646\u06CC\u0631\u0648\u0647\u0627\u06CC \u0627\u062C\u0631\u0627\u06CC\u06CC \u062A\u0627\u06A9\u0633\u06CC\u0631\u0627\u0646\u06CC \u062A\u0646\u0647\u0627 \u0628\u0631\u0627\u06CC \u0646\u06CC\u0631\u0648\u06CC \u0627\u062F\u0627\u0631\u06CC\u060C \u0646\u06CC\u0631\u0648\u06CC \u0627\u062F\u0627\u0631\u06CC \u0627\u0631\u0634\u062F\u060C \u0631\u06CC\u06CC\u0633 \u0627\u062F\u0627\u0631\u0647 \u0628\u0627\u0632\u0631\u0633\u06CC \u0648 \u0645\u062F\u06CC\u0631 \u06A9\u0644 \u0645\u062C\u0627\u0632 \u0627\u0633\u062A. \u0628\u0631\u0627\u06CC \u06A9\u0627\u0631\u0647\u0627\u06CC \u0645\u06CC\u062F\u0627\u0646\u06CC \u0627\u0632 \u0627\u067E \u0645\u0648\u0628\u0627\u06CC\u0644/\u0648\u0628\u200C\u0627\u067E \u0627\u0633\u062A\u0641\u0627\u062F\u0647 \u06A9\u0646\u06CC\u062F."),
                React.createElement("button", { className: "btn p", style: { marginTop: 16 }, onClick: async () => { try {
                        await _clearWebSession();
                        setMe(null);
                    }
                    catch (e) {
                        alert(e.message);
                    } } }, "\u062E\u0631\u0648\u062C"))));
    if (me.is_admin && !me.must_change_pw && (settingsLoadedFor !== String(me.id) + ':' + String(me.role_id) || !navigationRestored))
        return React.createElement(PanelStartupLoading, { title: "\u062F\u0631 \u062D\u0627\u0644 \u0622\u0645\u0627\u062F\u0647\u200C\u0633\u0627\u0632\u06CC \u067E\u0646\u0644 \u0645\u062F\u06CC\u0631\u06CC\u062A", stage: "\u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u062A\u0646\u0638\u06CC\u0645\u0627\u062A\u060C \u0645\u062C\u0648\u0632\u0647\u0627 \u0648 \u0635\u0641\u062D\u0627\u062A \u0645\u062F\u06CC\u0631\u06CC\u062A\u06CC\u2026" });
    if (me.is_admin && settingsLoadError.current)
        return React.createElement("div", { role: "alert", className: "kh-login-startup" },
            React.createElement("div", { className: "kh-long-operation-card" },
                React.createElement("h3", null, "\u062F\u0631\u06CC\u0627\u0641\u062A \u062A\u0646\u0638\u06CC\u0645\u0627\u062A \u067E\u0646\u0644 \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F"),
                React.createElement("p", null, settingsLoadError.current),
                React.createElement("p", null, "\u0628\u0631\u0627\u06CC \u062D\u0641\u0638 \u0627\u0645\u0646\u06CC\u062A\u060C \u0645\u0646\u0648\u0647\u0627 \u0648 \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0645\u062F\u06CC\u0631\u06CC\u062A\u06CC \u062A\u0627 \u062F\u0631\u06CC\u0627\u0641\u062A \u0645\u062C\u0648\u0632\u0647\u0627\u06CC \u0645\u0639\u062A\u0628\u0631 \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u0646\u0645\u06CC\u200C\u0634\u0648\u0646\u062F."),
                React.createElement("button", { type: "button", className: "btn p", onClick: () => { settingsLoadError.current = ''; setAuthRetry(n => n + 1); } }, "\u062A\u0644\u0627\u0634 \u0645\u062C\u062F\u062F")));
    const SECTIONS = PANEL_MENU_SECTIONS;
    const can = (k) => !allowed || allowed.includes(k);
    const firstAllowed = SECTIONS.flatMap(([, keys]) => keys).find(k => VIEWS[k] && can(k));
    const vk = can(v) ? v : (firstAllowed || "dashboard");
    const View = firstAllowed || !allowed ? VIEWS[vk].c : () => React.createElement("div", { role: "status", className: "muted", style: { padding: 24, textAlign: "center" } }, "\u0628\u0631\u0627\u06CC \u0633\u0645\u062A \u0634\u0645\u0627 \u062F\u0633\u062A\u0631\u0633\u06CC \u0628\u0647 \u0647\u06CC\u0686 \u0635\u0641\u062D\u0647\u200C\u0627\u06CC \u062A\u0639\u0631\u06CC\u0641 \u0646\u0634\u062F\u0647 \u0627\u0633\u062A. \u0628\u0627 \u0645\u062F\u06CC\u0631 \u0633\u0627\u0645\u0627\u0646\u0647 \u062A\u0645\u0627\u0633 \u0628\u06AF\u06CC\u0631\u06CC\u062F.");
    const MENU_ICONS = {
        dashboard: 'dashboard-home', reportscenter: 'reports-folder', health: 'system-health', map: 'map-marker', present: 'present-group', presentchart: 'presence-chart',
        missiondashboard: 'performance-gauge', citydashboard: 'city-map', missiontemplates: 'dashboard-layout', scoreengine: 'live-chart',
        officials: 'official-badge', presence: 'self-checkin', attendance: 'attendance-register', companyrequests: 'company-envelope', outages: 'service-outage', covertselfies: 'covert-camera',
        drivers: 'driver-id', driverservicereport: 'driver-service-chart', tempdrivers: 'temporary-driver-clock', lines: 'route-line', zones: 'zone-grid', bills: 'billing-receipt', platetraining: 'search-taxi',
        reports: 'report-card', report: 'report-send', perfreport: 'checked-user-male', attreport: 'attendance-calendar', leavereport: 'attendance-calendar', useract: 'user-activity',
        seniority: 'attendance-calendar', shifts: 'shift-cycle', monthlyworkreport: 'attendance-calendar', workpolicy: 'work-policy', requests: 'request-form', salaryslips: 'salary-slip', commitments: 'commitment-sign', welfare: 'welfare-gift', cultural: 'cultural-book',
        messages: 'messages-mail', sms: 'sms-phone', smslog: 'sms-history', messengercenter: 'messenger-bot', radiocenter: 'radio-tower', users: 'users-admin', org: 'organization-tree', forms: 'forms-pen', workcontracts: 'form-document',
        config: 'system-config', customfields: 'custom-fields', inventory: 'request-box', excel: 'excel-upload', appitems: 'app-menu', cronstatus: 'activity-wave', activesessions: 'security-lock', logs: 'audit-logs', settings: 'settings-gears',
        vehicleassets: 'operation-tools', vehiclechecklist: 'checklist', schoolservice: 'checklist', schoolcomplaints: 'chat-message', complaints: 'chat-message'
    };
    const currentSection = SECTIONS.find(([, keys]) => keys.includes(vk));
    const closeOnPick = (k) => { if (!VIEWS[k] || !can(k))
        return; setV(k); setDrawer(false); setMenuSearch(""); const section = SECTIONS.find(([, keys]) => keys.includes(k)); if (section)
        setOpenSections({ [section[0]]: true }); };
    window.__navigateTo = closeOnPick;
    const menuSections = SECTIONS.map(([title, keys]) => [title, keys.filter(k => VIEWS[k] && can(k) && panelMenuMatches(k, title, menuQuery))]).filter(([, keys]) => keys.length);
    const matchingMenuKeys = menuSections.flatMap(([, keys]) => keys);
    const matchingMenuCount = matchingMenuKeys.length;
    const onMenuSearchKey = e => {
        var _a, _b;
        if (e.key === "Escape" && menuSearch) {
            e.stopPropagation();
            setMenuSearch("");
        }
        if (e.key === "Enter" && menuQuery && matchingMenuKeys.length) {
            e.preventDefault();
            closeOnPick(matchingMenuKeys[0]);
        }
        if (e.key === "ArrowDown" && menuQuery) {
            e.preventDefault();
            (_b = (_a = menuNavRef.current) === null || _a === void 0 ? void 0 : _a.querySelector('.navitem:not(.logout-item)')) === null || _b === void 0 ? void 0 : _b.focus();
        }
    };
    return (React.createElement("div", { className: "layout" + (drawer ? " drawer-open" : "") + (sidebarCollapsed ? " sidebar-collapsed" : "") },
        React.createElement("a", { className: "skip-link", href: "#panel-content" }, "\u0631\u0641\u062A\u0646 \u0628\u0647 \u0645\u062D\u062A\u0648\u0627\u06CC \u0635\u0641\u062D\u0647"),
        React.createElement("div", { className: "scrim", onClick: () => setDrawer(false) }),
        React.createElement("aside", { className: "side" },
            React.createElement("div", { className: "brand" },
                brand.logo ? React.createElement("img", { src: brand.logo, style: { width: 38, height: 38, borderRadius: 10, objectFit: "contain", background: "#fff", padding: 3 } }) : React.createElement("img", { src: "/brand-khatyar.png", style: { width: 38, height: 38, borderRadius: 19, objectFit: "cover" } }),
                React.createElement("span", null, brand.title || "خطیار")),
            React.createElement("div", { className: "menu-search" },
                React.createElement("span", { className: "menu-search-icon", "aria-hidden": "true" }, "\u2315"),
                React.createElement("input", { ref: menuSearchRef, type: "search", maxLength: 100, value: menuSearch, onChange: e => setMenuSearch(e.target.value), onKeyDown: onMenuSearchKey, placeholder: "\u062C\u0633\u062A\u062C\u0648\u06CC \u0633\u0631\u06CC\u0639 \u0635\u0641\u062D\u0627\u062A\u2026", "aria-label": "\u062C\u0633\u062A\u062C\u0648 \u062F\u0631 \u0635\u0641\u062D\u0627\u062A \u067E\u0646\u0644", "aria-controls": "panel-navigation" }),
                menuSearch && React.createElement("button", { type: "button", onClick: () => { var _a; setMenuSearch(""); (_a = menuSearchRef.current) === null || _a === void 0 ? void 0 : _a.focus(); }, "aria-label": "\u067E\u0627\u06A9 \u06A9\u0631\u062F\u0646 \u062C\u0633\u062A\u062C\u0648\u06CC \u0645\u0646\u0648" }, "\u00D7")),
            React.createElement("button", { type: "button", className: "menu-search-trigger", "aria-label": "\u0628\u0627\u0632 \u06A9\u0631\u062F\u0646 \u062C\u0633\u062A\u062C\u0648\u06CC \u0645\u0646\u0648", onClick: () => { setSidebarCollapsed(false); setTimeout(() => { var _a; return (_a = menuSearchRef.current) === null || _a === void 0 ? void 0 : _a.focus(); }, 0); } }, "\u2315"),
            menuQuery && React.createElement("div", { className: "menu-result-count", role: "status" },
                fa(matchingMenuCount),
                " \u0635\u0641\u062D\u0647 \u067E\u06CC\u062F\u0627 \u0634\u062F"),
            React.createElement("button", { type: "button", className: "sidebar-toggle", title: sidebarCollapsed ? "بازگرداندن منوی کامل" : "مینیمایز کردن منو", "aria-label": sidebarCollapsed ? "بازگرداندن منوی کامل" : "مینیمایز کردن منو", onClick: toggleSidebarCollapsed },
                React.createElement("span", { "aria-hidden": "true" }, sidebarCollapsed ? "⇥" : "⇔"),
                React.createElement("span", { className: "sidebar-toggle-label" }, sidebarCollapsed ? "بازگشت منو" : "مینیمایز منو")),
            React.createElement("nav", { ref: menuNavRef, id: "panel-navigation", className: "nav", "aria-label": "\u0635\u0641\u062D\u0627\u062A \u0645\u062F\u06CC\u0631\u06CC\u062A", style: { flex: 1 } },
                menuSections.map(([title, ks]) => {
                    const open = !!menuQuery || !!openSections[title];
                    return (React.createElement("div", { key: title, className: "navsec" + (open ? " open" : "") },
                        React.createElement("button", { className: "navsec-head", onClick: () => setOpenSections(cur => cur[title] ? {} : { [title]: true }), "aria-expanded": open },
                            React.createElement("span", null, title),
                            React.createElement("span", { className: "navsec-meta" },
                                React.createElement("span", { className: "navsec-count" }, fa(ks.length)),
                                React.createElement("span", { className: "nav-chevron" }, "\u2039"))),
                        React.createElement("div", { className: "navsec-body", "aria-hidden": !open, style: { maxHeight: open ? `${ks.length * 60}px` : '0px', opacity: open ? 1 : 0 } }, ks.map(k => React.createElement("button", { key: k, tabIndex: open ? 0 : -1, title: VIEWS[k].t, "aria-current": vk === k ? "page" : undefined, className: "navitem " + (vk === k ? "on" : ""), onClick: () => closeOnPick(k) },
                            React.createElement("span", { className: "ic" }, I8(MENU_ICONS[k])),
                            React.createElement("span", { className: "navlabel" }, VIEWS[k].t))))));
                }),
                menuQuery && matchingMenuCount === 0 && React.createElement("p", { className: "menu-empty", role: "status" }, "\u0635\u0641\u062D\u0647\u200C\u0627\u06CC \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F. \u0639\u0628\u0627\u0631\u062A \u062F\u06CC\u06AF\u0631\u06CC \u062C\u0633\u062A\u062C\u0648 \u06A9\u0646\u06CC\u062F."),
                React.createElement("button", { className: "navitem logout-item", onClick: async () => { try {
                        await _clearWebSession();
                        setMe(null);
                    }
                    catch (e) {
                        alert(e.message);
                    } } },
                    React.createElement("span", { className: "ic" }, I8('logout-door')),
                    React.createElement("span", { className: "navlabel" }, "\u062E\u0631\u0648\u062C"))),
            React.createElement("div", { className: "apibar" },
                React.createElement("div", null, "\u0628\u0631\u0646\u0627\u0645\u0647\u200C\u0646\u0648\u06CC\u0633\u06CC \u0648 \u0631\u0627\u0647\u200C\u0627\u0646\u062F\u0627\u0632\u06CC \u0634\u062F\u0647 \u062A\u0648\u0633\u0637 \u0634\u0631\u06A9\u062A \u0645\u0628\u06CC\u0646 \u0634\u0627\u062A \u0645\u0634\u0647\u062F (\u062E\u0631\u062F\u0627\u062F \u06F1\u06F4\u06F0\u06F5)"),
                React.createElement("div", { style: { marginTop: 4, opacity: .85 } },
                    "\u0646\u0633\u062E\u0647\u0654 \u0633\u0627\u06CC\u062A ",
                    (window.__health && window.__health.site_version) ? fa(window.__health.site_version) : "—",
                    " \u00B7 ",
                    React.createElement("span", { style: { color: (window.__health ? "#16a06a" : "#e3403e") } }, window.__health ? "متصل به سرور" : "قطع")))),
        React.createElement("main", { className: "main" },
            React.createElement("div", { className: "top" },
                React.createElement("button", { ref: menuButtonRef, className: "burger", "aria-label": drawer ? "بستن منوی صفحات" : "باز کردن منوی صفحات", "aria-expanded": drawer, onClick: () => { setSidebarCollapsed(false); setDrawer(d => !d); } },
                    React.createElement("svg", { viewBox: "0 0 24 24", width: "24", height: "24", "aria-hidden": "true", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round" },
                        React.createElement("path", { d: "M4 6h16M4 12h16M4 18h16" }))),
                React.createElement("div", { className: "page-heading" },
                    React.createElement("div", { className: "page-breadcrumb" },
                        "\u067E\u0646\u0644 \u0645\u062F\u06CC\u0631\u06CC\u062A ",
                        React.createElement("span", { "aria-hidden": "true" }, "/"),
                        " ",
                        (currentSection === null || currentSection === void 0 ? void 0 : currentSection[0]) || "خطیار"),
                    React.createElement("h2", null, VIEWS[vk].t)),
                React.createElement("div", { className: "account-menu-wrap", ref: accountRef },
                    React.createElement("button", { type: "button", className: "who account-trigger", "aria-label": 'منوی حساب کاربری ' + me.name, "aria-haspopup": "menu", "aria-expanded": accountOpen, onClick: () => setAccountOpen(x => !x) },
                        React.createElement("span", null,
                            me.name,
                            " \u2014 ",
                            me.role,
                            me.rank_stars ? " · " + "★".repeat(Math.max(0, Math.min(5, +me.rank_stars))) : ""),
                        React.createElement("div", { className: "av" },
                            React.createElement(AuthenticatedAvatar, { url: me.photo, name: me.name })),
                        React.createElement("svg", { viewBox: "0 0 24 24", width: "16", height: "16", "aria-hidden": "true", fill: "none", stroke: "currentColor", strokeWidth: "2" },
                            React.createElement("path", { d: "m6 9 6 6 6-6" }))),
                    accountOpen && React.createElement("div", { className: "account-dropdown", role: "menu" },
                        React.createElement("div", { className: "account-dropdown-head" },
                            me.name,
                            React.createElement("small", null, me.role)),
                        React.createElement("button", { role: "menuitem", type: "button", onClick: () => { setAccountOpen(false); setPasswordDialog(true); } }, "\u062A\u063A\u06CC\u06CC\u0631 \u0631\u0645\u0632 \u0639\u0628\u0648\u0631"),
                        React.createElement("button", { role: "menuitem", type: "button", className: "account-logout", onClick: async () => { setAccountOpen(false); try {
                                await _clearWebSession();
                                setMe(null);
                            }
                            catch (e) {
                                alert(e.message);
                            } } }, "\u062E\u0631\u0648\u062C \u0627\u0632 \u0648\u0628\u200C\u0633\u0627\u06CC\u062A")))),
            passwordDialog && React.createElement(AccountPasswordDialog, { onClose: () => setPasswordDialog(false) }),
            React.createElement("div", { id: "panel-content", className: "page-content", "data-page": vk, tabIndex: -1 },
                React.createElement(View, { canNavigate: can })))));
}
const PANEL_BUILD_VERSION = "2.0.48";
/* خطیار: تضمین می‌کند بعد از هر بار انتشار نسخهٔ جدید، کاربر با اولین بار باز کردن/ورود به پنل،
   نسخهٔ تازهٔ فایل‌ها (نه نسخهٔ کش‌شدهٔ قدیمی مرورگر) را ببیند — بدون این‌که مجبور شود دوباره وارد شود،
   چون این بررسی همیشه پیش از نمایش صفحهٔ ورود انجام می‌شود. */
async function khEnsureFreshBuild() {
    try {
        if (!(window.__health && window.__health.site_version))
            return;
        const serverV = String(window.__health.site_version);
        if (serverV === PANEL_BUILD_VERSION)
            return;
        if (sessionStorage.getItem('kh_reloaded_for_' + serverV) === '1')
            return; // از حلقهٔ رفرش بی‌پایان جلوگیری می‌کند
        sessionStorage.setItem('kh_reloaded_for_' + serverV, '1');
        if (window.caches) {
            try {
                const names = await caches.keys();
                await Promise.all(names.map(n => caches.delete(n)));
            }
            catch (e) { }
        }
        location.href = location.pathname + '?_v=' + encodeURIComponent(serverV) + '&_t=' + Date.now();
    }
    catch (e) { }
}
async function khForceFreshReloadAfterLogin() {
    try {
        if (window.caches) {
            const names = await caches.keys();
            await Promise.all(names.map(n => caches.delete(n)));
        }
    }
    catch (e) { }
}
(async () => {
    const ok = await checkConnection();
    const root = document.getElementById("root");
    if (!ok) {
        const loader = document.getElementById("kh-initial-loader");
        if (loader)
            loader.classList.add("kh-loader-hide");
        root.innerHTML = '<div style="min-height:100vh;display:grid;place-items:center;text-align:center;padding:24px;font-family:Vazirmatn"><div><h2 style="color:#e23b54">اتصال به سرور برقرار نشد</h2><p style="color:#6b7890;max-width:420px;line-height:2">این پنل باید از آدرس سرور باز شود (مثل https://app.yousefipour.ir/). لطفاً آدرس <b>/api/health</b> را بررسی کنید و مطمئن شوید نصب کامل شده است.</p></div></div>';
        return;
    }
    await khEnsureFreshBuild();
    console.log("PANEL BUILD:", PANEL_BUILD_VERSION);
    ReactDOM.createRoot(root).render(React.createElement(App, null));
    requestAnimationFrame(() => requestAnimationFrame(() => { const loader = document.getElementById("kh-initial-loader"); if (loader)
        loader.classList.add("kh-loader-hide"); }));
})();
// DEPLOY-SYNC: complaints canonical module v269
