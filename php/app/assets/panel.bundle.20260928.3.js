Warning: truncated output (original token count: 337506)
... 301446 bytes omitted ...

const { useState, useEffect, useRef } = React;
const I8 = (name) => React.createElement("img", { src: `/assets/icons3d/${name}.png`, alt: "", width: "30", height: "30", loading: "eager", decoding: "async", style: { objectFit: 'contain' }, onError: e => { e.currentTarget.style.display = 'none'; } });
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
const tok = () => ({ Authorization: 'Bearer ' + (localStorage.token || '') });
// کش کوتاه‌مدت برای کاهش درخواست‌های تکراری (لیست کاربران/خطوط و …) → سرعت بیشتر
const _cache = {};
const _cacheTTL = {
    '/admin/users': 60000, '/admin/roles': 300000, '/admin/lines': 180000,
    '/lines': 180000, '/geofences': 300000, '/admin/zones': 300000, '/zones': 300000,
    '/notice-reasons': 300000, '/checklist/template': 300000, '/admin/settings': 60000,
    '/settings/public': 300000, '/admin/shifts': 120000, '/admin/user-shifts': 120000,
    '/admin/holidays': 300000, '/admin/app-config': 60000
};
function _cacheTtlFor(p) {
    for (const [prefix, ttl] of Object.entries(_cacheTTL))
        if (p === prefix || p.startsWith(prefix + '?'))
            return ttl;
    return 0;
}
function _invalidateCache() { for (const k in _cache)
    delete _cache[k]; }
async function _readJsonResponse(r) {
    const text = await r.text();
    try {
        return text ? JSON.parse(text) : {};
    }
    catch (e) {
        const clean = String(text || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 260);
        throw new Error('پاسخ JSON معتبر از سرور دریافت نشد' + (clean ? ' — ' + clean : ''));
    }
}
async function GET(p, opts) {
    const ttl = (opts && opts.ttl) || _cacheTtlFor(p);
    const key = p;
    if (ttl && _cache[key] && (Date.now() - _cache[key].t) < ttl)
        return _cache[key].v;
    const r = await (window.__KHATYAR_NATIVE_FETCH__ || fetch)(API_BASE + p, { headers: tok(), cache: 'no-store' });
    const v = await _readJsonResponse(r);
    if (!r.ok)
        throw new Error(v.error || v.message || 'خطای سرور');
    if (ttl)
        _cache[key] = { t: Date.now(), v };
    return v;
}
async function downloadProtectedFile(path, filename) {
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
function exportXlsx(rows, sheetName, filename) {
    if (typeof XLSX === 'undefined')
        throw new Error('کتابخانه خروجی Excel بارگذاری نشده است');
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, String(sheetName || 'گزارش').slice(0, 31));
    XLSX.writeFile(wb, filename);
}
async function SEND(method, p, body) {
    const r = await (window.__KHATYAR_NATIVE_FETCH__ || fetch)(API_BASE + p, { method, headers: { 'content-type': 'application/json', ...tok() }, body: body ? JSON.stringify(body) : undefined });
    const v = await _readJsonResponse(r);
    if (!r.ok)
        throw new Error(v.error || v.message || 'خطای سرور');
    _invalidateCache(); // بعد از هر تغییر، کش پاک شود تا داده‌ها تازه بماند
    return v;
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
        try {
            const r = await fetch(url, { cache: 'no-store' });
            if (r.ok) {
                window.__health = await r.json().catch(() => ({}));
                return true;
            }
        }
        catch (e) { }
    }
    return false;
}
const db = {
    // نکته: بدنهٔ ورود به‌جای JSON با فرم urlencoded ارسال می‌شود، چون WAF هاست درخواست‌های
    // POST با Content-Type: application/json را (به‌خصوص برای فیلدهای شبیه به فرم ورود) مسدود
    // می‌کند؛ با تست مستقیم روی سرور واقعی تأیید شد که فرم urlencoded بدون مشکل عبور می‌کند.
    login: async (u, p) => {
        const username = String(u || '').trim();
        const password = String(p || '');
        if (!username)
            throw new Error('نام کاربری را وارد کنید');
        if (!password)
            throw new Error('رمز عبور را وارد کنید');
        let deviceId = localStorage.getItem('kh_web_device_id');
        if (!deviceId) {
            deviceId = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : ('web-' + Date.now() + '-' + Math.random().toString(36).slice(2));
            localStorage.setItem('kh_web_device_id', deviceId);
        }
        const form = new URLSearchParams();
        form.append('username', username);
        form.append('password', password);
        form.append('device_id', deviceId);
        form.append('device_type', 'web');
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 20000);
        let r;
        try {
            r = await (window.__KHATYAR_NATIVE_FETCH__ || fetch)(API_BASE + '/session/start', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded; charset=UTF-8', 'accept': 'application/json', 'cache-control': 'no-store' }, body: form.toString(), cache: 'no-store', signal: controller.signal });
        }
        catch (e) {
            if (e && e.name === 'AbortError')
                throw new Error('زمان پاسخ سرور تمام شد. اتصال سرور و مسیر /api/session/start را بررسی کنید.');
            throw new Error('اتصال به سرور برای ورود برقرار نشد.');
        }
        finally {
            clearTimeout(timer);
        }
        const d = await _readJsonResponse(r);
        if (!r.ok)
            throw new Error(d.error || d.message || ('ورود ناموفق بود (HTTP ' + r.status + ')'));
        if (!d.access)
            throw new Error('پاسخ ورود ناقص است: توکن دریافت نشد.');
        localStorage.token = d.access;
        return d;
    },
    stats: () => GET('/admin/stats'),
    systemHealthDashboard: () => GET('/admin/system-health-dashboard'),
    systemHealthRunChecks: () => SEND('POST', '/admin/system-health-dashboard/run', {}),
    systemHealthIncidents: () => GET('/admin/system-health-incidents'),
    deviceHealth: (q = '') => GET('/admin/device-health?q=' + encodeURIComponent(q)),
    users: (params) => GET('/admin/users?' + new URLSearchParams(params || {}).toString()),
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
    smsSendMixed: (driver_ids, mobiles, message) => SEND('POST', '/sms/send', { driver_ids, mobiles, message }),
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
    live: (shiftOnly) => GET('/locations/live' + (shiftOnly ? '?shift_only=1' : '')),
    track: (uid, from, to) => GET(`/locations/track?user_id=${uid}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`),
    appVersion: () => GET('/app/version'),
    presentStats: () => GET('/admin/present-stats'),
    stationExits: (since) => GET('/admin/station-exits' + (since ? ('?since=' + encodeURIComponent(since)) : '')),
    noticeReasons: () => GET('/notice-reasons'),
    checklist: () => GET('/checklist/template'),
    settings: () => GET('/admin/settings'),
    publicSettings: () => GET('/settings/public'),
    report: (type, from, to, q) => GET(`/admin/report?type=${type}&from=${from || ''}&to=${to || ''}&q=${encodeURIComponent(q || '')}`),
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
    saveShiftDays: (id, days) => SEND('POST', '/admin/shifts/' + id + '/days', { days }),
    userShifts: () => GET('/admin/user-shifts'),
    setUserShift: (b) => SEND('POST', '/admin/user-shifts', b),
    delUserShift: (uid) => SEND('DELETE', '/admin/user-shifts/' + uid, {}),
    holidays: () => GET('/admin/holidays'),
    addHolidays: (items) => SEND('POST', '/admin/holidays', { items }),
    delHoliday: (jdate) => SEND('DELETE', '/admin/holidays/' + jdate, {}),
    fetchHolidays: (year, month) => SEND('POST', '/admin/holidays/fetch', { year, month }),
    shiftReport: (year, month) => GET('/admin/shift-report?year=' + year + '&month=' + month),
    attendanceReport: (userId, from, to) => GET('/admin-attendance-report.php?user_id=' + userId + '&from=' + encodeURIComponent(from) + '&to=' + encodeURIComponent(to)),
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
    plateTrainingStatus: () => GET('/admin/plate-training/status'),
    plateTrainingSamples: (qs) => GET('/admin/plate-training/samples' + (qs || '')),
    plateTrainingReview: (id, body) => SEND('POST', '/admin/plate-training/samples/' + id + '/review', body),
    adminRequests: (qs) => GET('/admin/requests' + (qs || "")),
    userLeaveBalance: (id) => GET('/admin/users/' + id + '/leave-balance'),
    leaveBalanceInitList: () => GET('/admin/leave-balance-init'),
    leaveBalanceInitSave: (items) => SEND('POST', '/admin/leave-balance-init', { items }),
    workDashboard: (year, month) => GET('/admin/work-dashboard' + (year ? ('?year=' + year + '&month=' + month) : "")),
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
    revokeDevice: (id, type) => SEND('POST', '/admin/users/' + id + '/revoke-device', type ? { device_type: type } : {}),
    deleteUser: (id) => SEND('DELETE', '/admin/users/' + id),
    resetPassword: (id, password) => SEND('POST', '/admin/users/' + id + '/reset-password', { password }),
    createZone: (name) => SEND('POST', '/admin/zones', { name }),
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
    usersLite: () => GET('/admin/users-lite'),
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
        const r = await fetch(API_BASE + '/admin/import/' + kind, { method: 'POST', headers: tok(), body: fd });
        if (!r.ok)
            throw new Error('خطا در بارگذاری فایل');
        return r.json();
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
function JDate({ value, onChange, placeholder, jalali, yearFrom, yearTo }) {
    const [open, setOpen] = useState(false);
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
    const label = () => selected ? `${fa(selected[0])}/${fa(String(selected[1]).padStart(2, '0'))}/${fa(String(selected[2]).padStart(2, '0'))}` : '';
    return React.createElement("span", { style: { position: 'relative', display: 'inline-block', width: '100%', minWidth: 0 } },
        React.createElement("input", { className: "input", readOnly: true, value: label(), placeholder: placeholder || 'تاریخ', onClick: () => setOpen(v => !v), style: { cursor: 'pointer', maxWidth: 150, width: '100%' } }),
        value && React.createElement("button", { type: "button", onClick: () => onChange(''), style: { position: 'absolute', left: 6, top: 8, background: 'none', border: 0, cursor: 'pointer', color: 'var(--muted)', zIndex: 2 } }, "\u2715"),
        open && React.createElement("div", { style: { position: 'absolute', zIndex: 2147483000, background: '#fff', border: '1px solid var(--line)', borderRadius: 16, padding: 12, boxShadow: '0 18px 50px rgba(0,0,0,.18)', top: 'calc(100% + 7px)', right: 0, width: 330, direction: 'rtl' } },
            React.createElement("div", { style: { display: 'grid', gridTemplateColumns: '36px 1fr 36px', gap: 6, alignItems: 'center', marginBottom: 8 } },
                React.createElement("button", { type: "button", className: "btn g", onClick: () => shift(-1) }, "\u2039"),
                React.createElement("div", { style: { display: 'flex', gap: 6, justifyContent: 'center' } },
                    React.createElement("select", { className: "input", value: view.m, onChange: e => setView(v => ({ ...v, m: +e.target.value })), style: { padding: '6px 8px', fontSize: 11, maxWidth: 120 } }, J_MONTHS.map((m, i) => React.createElement("option", { key: i + 1, value: i + 1 }, m))),
                    React.createElement("select", { className: "input", value: view.y, onChange: e => setView(v => ({ ...v, y: +e.target.value })), style: { padding: '6px 8px', fontSize: 11, maxWidth: 90 } }, years.map(y => React.createElement("option", { key: y, value: y }, fa(y))))),
                React.createElement("button", { type: "button", className: "btn g", onClick: () => shift(1) }, "\u203A")),
            React.createElement("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 3, marginBottom: 5 } }, ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'].map(x => React.createElement("span", { key: x, style: { textAlign: 'center', fontSize: 10, fontWeight: 800, color: 'var(--muted)' } }, x))),
            React.createElement("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 3 } }, cells),
            React.createElement("div", { style: { display: 'flex', justifyContent: 'space-between', marginTop: 9, paddingTop: 9, borderTop: '1px solid var(--line)' } },
                React.createElement("button", { type: "button", className: "btn g", onClick: () => { emit(ty, tm, td); setView({ y: ty, m: tm }); setOpen(false); } }, "\u0627\u0645\u0631\u0648\u0632"),
                React.createElement("button", { type: "button", className: "btn t", onClick: () => setOpen(false) }, "\u0628\u0633\u062A\u0646"))));
}
function _g2j(gy, gm, gd) {
    const gdm = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334], gy2 = gm > 2 ? gy + 1 : gy;
    let days = 355666 + 365 * gy + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) + gd + gdm[gm - 1];
    let jy = -1595 + 33 * Math.floor(days / 12053);
    days %= 12053;
    jy += 4 * Math.floor(days / 1461);
    days %= 1461;
    if (days > 365) {
        jy += Math.floor((days - 1) / 365);
        days = (days - 1) % 365;
    }
    let jm, jd;
    if (days < 186) {
        jm = 1 + Math.floor(days / 31);
        jd = 1 + days % 31;
    }
    else {
        jm = 7 + Math.floor((days - 186) / 30);
        jd = 1 + (days - 186) % 30;
    }
    return [jy, jm, jd];
}
function _p2(n) { return String(n).padStart(2, '0'); }
function fj(s) {
    if (!s)
        return '';
    try {
        const raw = String(s).trim(), m = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{1,2}))?/);
        let Y, M, D, h = 0, mi = 0;
        const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw);
        if (m && !hasZone) {
            Y = +m[1];
            M = +m[2];
            D = +m[3];
            h = +(m[4] || 0);
            mi = +(m[5] || 0);
        }
        else {
            const d = new Date(raw.replace(' ', 'T'));
            if (isNaN(d))
                return raw;
            const t = new Date(d.getTime() + 210 * 60000);
            Y = t.getUTCFullYear();
            M = t.getUTCMonth() + 1;
            D = t.getUTCDate();
            h = t.getUTCHours();
            mi = t.getUTCMinutes();
        }
        const j = _g2j(Y, M, D);
        return faPlain(`${j[0]}/${_p2(j[1])}/${_p2(j[2])} ${_p2(h)}:${_p2(mi)}`);
    }
    catch (e) {
        return String(s);
    }
}
function faDate(value) {
    if (value === null || value === undefined || value === '')
        return '—';
    try {
        return fj(value) || '—';
    }
    catch (e) {
        return String(value || '—');
    }
}
function faTime(value) {
    if (value === null || value === undefined || value === '')
        return "—";
    try {
        const raw = String(value).trim();
        const timeOnly = raw.match(/(?:^|\s|T)(\d{1,2}):(\d{2})(?::(\d{2}))?/);
        if (timeOnly)
            return faPlain(String(timeOnly[1]).padStart(2, '0') + ':' + timeOnly[2]);
        const d = new Date(raw.replace(' ', 'T'));
        if (!isNaN(d.getTime()))
            return faPlain(d.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit', hour12: false }));
        return faPlain(raw);
    }
    catch (e) {
        return "—";
    }
}
const STATUS_FA = { sent: "ارسال‌شده", seen: "دیده‌شده", answered: "پاسخ‌داده‌شده", forwarded: "ارجاع‌شده", closed: "بسته‌شده" };
const badgeCls = s => s === "answered" ? "b-ok" : s === "forwarded" ? "b-no" : "b-w";
const fa = n => { const x = Number(n); return Number.isFinite(x) ? x.toLocaleString("fa") : "—"; };
const faPlain = n => (n === null || n === undefined) ? "" : String(n).replace(/[0-9]/g, d => "۰۱۲۳۴۵۶۷۸۹"[+d]);
const onlyDigits = v => String(v || "").replace(/[۰-۹]/g, d => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g, d => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\D/g, "");
// هوک صفحه‌بندی سمت‌کلاینت: پیش‌فرض ۱۰ آیتم، قابل تنظیم، با قبلی/بعدی
function usePager(items, initial) {
    const [page, setPage] = useState(1);
    const [per, setPer] = useState(initial || 10);
    const arr = Array.isArray(items) ? items : [];
    const total = arr.length;
    const pages = Math.max(1, Math.ceil(total / per));
    const cur = Math.min(page, pages);
    const slice = arr.slice((cur - 1) * per, cur * per);
    const Pager = () => total === 0 ? null : (React.createElement("div", { className: "row", style: { gap: 8, justifyContent: "center", alignItems: "center", marginTop: 12, flexWrap: "wrap" } },
        React.createElement("button", { className: "btn g", disabled: cur <= 1, onClick: () => setPage(cur - 1) }, "\u0642\u0628\u0644\u06CC"),
        React.createElement("span", { style: { alignSelf: "center" } },
            "\u0635\u0641\u062D\u0647\u0654 ",
            fa(cur),
            " \u0627\u0632 ",
            fa(pages),
            " \u00B7 \u0645\u062C\u0645\u0648\u0639 ",
            fa(total)),
        React.createElement("button", { className: "btn g", disabled: cur >= pages, onClick: () => setPage(cur + 1) }, "\u0628\u0639\u062F\u06CC"),
        React.createElement("span", { style: { color: "var(--muted)", fontSize: 12 } }, "\u062A\u0639\u062F\u0627\u062F \u062F\u0631 \u0635\u0641\u062D\u0647:"),
        React.createElement("select", { className: "input", style: { maxWidth: 80 }, value: per, onChange: e => { setPer(+e.target.value); setPage(1); } },
            React.createElement("option", { value: 10 }, "\u06F1\u06F0"),
            React.createElement("option", { value: 25 }, "\u06F2\u06F5"),
            React.createElement("option", { value: 50 }, "\u06F5\u06F0"),
            React.createElement("option", { value: 100 }, "\u06F1\u06F0\u06F0"))));
    return { slice, Pager, setPage };
}
function LiveStaffDashboard() {
    const tj = todayJ();
    const [live, setLive] = useState(null);
    const [tab, setTab] = useState("present");
    const load = () => db.workDashboard(tj[0], tj[1]).then(x => setLive(x && x.live ? x.live : null)).catch(() => setLive(null));
    useEffect(() => { load(); const iv = setInterval(load, 60000); return () => clearInterval(iv); }, []);
    const methodFa = { gps: "GPS", qr: "QR", wifi: "Wi‑Fi", manual: "دستی", nfc: "NFC", bluetooth: "بلوتوث", gsm: "GSM" };
    if (!live)
        return React.createElement("div", { className: "panel", style: { margin: "14px 0" } },
            React.createElement("span", { className: "muted" }, "\u062F\u0631 \u062D\u0627\u0644 \u062F\u0631\u06CC\u0627\u0641\u062A \u0648\u0636\u0639\u06CC\u062A \u062D\u0636\u0648\u0631 \u067E\u0631\u0633\u0646\u0644\u2026"));
    const rows = tab === "present" ? (live.present_list || []) : tab === "leave" ? (live.leave_list || []) : (live.absent_list || []);
    return React.createElement("div", { className: "panel", style: { margin: "14px 0" } },
        React.createElement("div", { className: "row", style: { justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" } },
            React.createElement("div", null,
                React.createElement("h3", { style: { margin: 0 } }, "\u0648\u0636\u0639\u06CC\u062A \u0644\u062D\u0638\u0647\u200C\u0627\u06CC \u062D\u0636\u0648\u0631 \u067E\u0631\u0633\u0646\u0644"),
                React.createElement("div", { className: "muted", style: { fontSize: 12, marginTop: 4 } },
                    "\u0627\u0645\u0631\u0648\u0632 ",
                    faPlain(live.jdate || ""),
                    " \u00B7 \u0628\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC \u062E\u0648\u062F\u06A9\u0627\u0631 \u0647\u0631 \u06F6\u06F0 \u062B\u0627\u0646\u06CC\u0647")),
            React.createElement("button", { className: "btn g", onClick: load }, "\u21BB \u0628\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC")),
        React.createElement("div", { className: "kpis", style: { marginTop: 12 } }, [["کل پرسنل", live.total], ["حاضر در شیفت", live.present], ["غایب", live.absent], ["مرخصی/ماموریت", live.leave]].map(([l, n], i) => React.createElement("div", { className: "kpi", key: i },
            React.createElement("div", { className: "n" }, fa(n || 0)),
            React.createElement("div", { className: "l" }, l)))),
        React.createElement("div", { className: "tabbar", style: { display: "flex", gap: 6, margin: "12px 0", borderBottom: "1px solid var(--line)", flexWrap: "wrap" } }, [["present", "حاضرین"], ["absent", "غایبین"], ["leave", "مرخصی و ماموریت"]].map(([k, l]) => React.createElement("button", { key: k, onClick: () => setTab(k), style: { background: "none", border: "none", borderBottom: tab === k ? "3px solid var(--brand)" : "3px solid transparent", padding: "8px 12px", fontFamily: "inherit", fontWeight: tab === k ? 800 : 500, cursor: "pointer", color: tab === k ? "var(--brand)" : "var(--muted)" } }, l))),
        rows.length === 0 ? React.createElement("p", { className: "muted" }, "\u0645\u0648\u0631\u062F\u06CC \u0628\u0631\u0627\u06CC \u0646\u0645\u0627\u06CC\u0634 \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F.") : React.createElement("div", { style: { overflowX: "auto" } },
            React.createElement("table", null,
                React.createElement("thead", null,
                    React.createElement("tr", null,
                        React.createElement("th", null, "\u0646\u0627\u0645"),
                        React.createElement("th", null, "\u0633\u0645\u062A"),
                        tab === "present" && React.createElement(React.Fragment, null,
                            React.createElement("th", null, "\u0633\u0627\u0639\u062A \u0648\u0631\u0648\u062F"),
                            React.createElement("th", null, "\u0645\u062D\u0644 \u062B\u0628\u062A"),
                            React.createElement("th", null, "\u062E\u0637"),
                            React.createElement("th", null, "\u0631\u0648\u0634"),
                            React.createElement("th", null, "\u0648\u0636\u0639\u06CC\u062A")))),
                React.createElement("tbody", null, rows.map((r, i) => React.createElement("tr", { key: r.user_id || i },
                    React.createElement("td", null, r.name || "—"),
                    React.createElement("td", null, r.role_title || "—"),
                    tab === "present" && React.createElement(React.Fragment, null,
                        React.createElement("td", null, r.check_in ? faTime(r.check_in) : "—"),
                        React.createElement("td", null, r.location || "—"),
                        React.createElement("td", null, r.line_code ? ("خط " + fa(r.line_code) + (r.line_description ? " — " + r.line_description : "")) : "—"),
                        React.createElement("td", null, methodFa[r.method] || r.method || "—"),
                        React.createElement("td", null,
                            React.createElement("span", { className: "badge " + (r.is_open ? "ok" : "muted") }, r.is_open ? "داخل شیفت" : "خروج ثبت شده")))))))));
}
function Dashboard() {
    const [s, setS] = useState(null);
    const [rep, setRep] = useState([]);
    const [tw, setTw] = useState({ top: [], bottom: [] });
    const chartRef = useRef();
    const lineRef = useRef();
    const [tab, setTab] = useState("charts");
    const [bdays, setBdays] = useState(null);
    const [loadErr, setLoadErr] = useState("");
    const [loading, setLoading] = useState(true);
    const loadStats = () => {
        setLoading(true);
        setLoadErr("");
        db.stats().then(setS).catch(e => setLoadErr(e && e.message ? e.message : "خطا در دریافت اطلاعات داشبورد")).finally(() => setLoading(false));
    };
    useEffect(() => { loadStats(); GET("/admin/birthdays-month").then(setBdays).catch(() => { }); }, []);
    useEffect(() => {
        if (tab === "reports") {
            db.reports().then(setRep).catch(() => { });
        }
        if (tab === "workers") {
            db.topWorkers().then(setTw).catch(() => { });
        }
    }, [tab]);
    useEffect(() => {
        if (!s || tab !== "charts" || !chartRef.current)
            return;
        const c = new Chart(chartRef.current, { type: "bar", data: { labels: (s.week_attendance || []).map(x => x.d || ""),
                datasets: [{ data: (s.week_attendance || []).map(x => x.n !== undefined ? x.n : x), backgroundColor: "#0d7a5f", borderRadius: 7 }] },
            options: { plugins: { legend: { display: false } }, scales: { y: { ticks: { font: { family: "Vazirmatn" } } }, x: { ticks: { font: { family: "Vazirmatn" } } } } } });
        let c2;
        if (lineRef.current && s.by_line) {
            c2 = new Chart(lineRef.current, { type: "bar", data: { labels: s.by_line.map(x => "خط " + x.code),
                    datasets: [{ data: s.by_line.map(x => x.n), backgroundColor: "#f6c324", borderRadius: 6 }] },
                options: { indexAxis: "y", plugins: { legend: { display: false } }, scales: { x: { ticks: { font: { family: "Vazirmatn" } } }, y: { ticks: { font: { family: "Vazirmatn" } } } } } });
        }
        return () => { c.destroy(); c2 && c2.destroy(); };
    }, [s, tab]);
    if (loading && !s)
        return React.createElement("div", { className: "panel", style: { margin: "14px 0" } },
            React.createElement("div", { className: "row", style: { justifyContent: "space-between", alignItems: "center", gap: 10 } },
                React.createElement("span", null, "\u062F\u0631 \u062D\u0627\u0644 \u062F\u0631\u06CC\u0627\u0641\u062A \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u062F\u0627\u0634\u0628\u0648\u0631\u062F\u2026"),
                React.createElement("span", { className: "muted", style: { fontSize: 12 } }, "\u0644\u0637\u0641\u0627\u064B \u0686\u0646\u062F \u0644\u062D\u0638\u0647 \u0635\u0628\u0631 \u06A9\u0646\u06CC\u062F")));
    if (loadErr && !s)
        return React.createElement("div", { className: "panel", style: { margin: "14px 0", border: "1px solid #f0caca" } },
            React.createElement("h3", { style: { marginTop: 0 } }, "\u0627\u0637\u0644\u0627\u0639\u0627\u062A \u062F\u0627\u0634\u0628\u0648\u0631\u062F \u062F\u0631\u06CC\u0627\u0641\u062A \u0646\u0634\u062F"),
            React.createElement("p", { style: { color: "var(--danger)", fontSize: 13, lineHeight: 1.9 } }, loadErr),
            React.createElement("button", { className: "btn p", onClick: loadStats }, "\u062A\u0644\u0627\u0634 \u0645\u062C\u062F\u062F"));
    if (!s)
        return React.createElement("div", { className: "panel", style: { margin: "14px 0" } }, "\u0627\u0637\u0644\u0627\u0639\u0627\u062A \u062F\u0627\u0634\u0628\u0648\u0631\u062F \u062F\u0631 \u062F\u0633\u062A\u0631\u0633 \u0646\u06CC\u0633\u062A.");
    const K = [["راننده فعال", s.drivers], ["خط فعال", s.lines], ["حضور امروز", s.today_attendance], ["فیش پرداخت‌نشده", s.unpaid_bills], ["تذکر این ماه", s.notices_month]];
    return (React.createElement(React.Fragment, null,
        React.createElement("div", { className: "kpis" }, K.map(([l, n], i) => React.createElement("div", { className: "kpi", key: i },
            React.createElement("div", { className: "n" }, fa(n)),
            React.createElement("div", { className: "l" }, l)))),
        React.createElement(LiveStaffDashboard, null),
        bdays && bdays.people && bdays.people.length > 0 && React.createElement("div", { style: { background: "linear-gradient(135deg,#fff5f8,#fef9ee)", border: "1px solid #f5d5e0", borderRadius: 14, padding: 16, margin: "14px 0" } },
            React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, marginBottom: 10 } },
                React.createElement("span", { style: { fontSize: 22 } }, "\uD83C\uDF82"),
                React.createElement("b", { style: { fontSize: 15 } },
                    "\u0633\u0627\u0644\u06AF\u0631\u062F \u062A\u0648\u0644\u062F \u0647\u0645\u06A9\u0627\u0631\u0627\u0646 \u062F\u0631 \u0645\u0627\u0647 ",
                    bdays.month_name,
                    " (",
                    fa(bdays.people.length),
                    " \u0646\u0641\u0631)")),
            React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 10 } }, bdays.people.map((p, i) => {
                const dl = p.days_left;
                const badge = p.is_today ? { t: "🎉 امروز!", c: "#16a06a", bg: "#e7f7ef" }
                    : (dl > 0 ? { t: fa(dl) + " روز مانده", c: "#b8860b", bg: "#fdf6e3" }
                        : { t: "گذشته", c: "#9aa6b6", bg: "#f0f2f5" });
                return React.createElement("div", { key: i, style: { background: "#fff", borderRadius: 10, padding: "10px 14px", border: p.is_today ? "2px solid #16a06a" : "1px solid #f0e0e8", minWidth: 200, display: "flex", alignItems: "center", gap: 10 } },
                    React.createElement("div", { style: { width: 38, height: 38, borderRadius: "50%", background: p.is_today ? "#e7f7ef" : "#fce4ec", display: "grid", placeItems: "center", fontSize: 18 } }, p.is_today ? "🎉" : "🎈"),
                    React.createElement("div", { style: { flex: 1 } },
                        React.createElement("div", { style: { fontWeight: 700, fontSize: 13.5 } }, p.name),
                        React.createElement("div", { style: { fontSize: 11.5, color: "var(--muted)" } },
                            p.role_title || "",
                            " \u00B7 ",
                            bdays.month_name,
                            " ",
                            fa(p.day)),
                        React.createElement("div", { style: { fontSize: 10.5, color: "#b08", direction: "ltr", textAlign: "right" } }, faPlain(p.birth_date || ""))),
                    React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: badge.c, background: badge.bg, borderRadius: 8, padding: "3px 8px", whiteSpace: "nowrap" } }, badge.t));
            }))),
        bdays && bdays.people && bdays.people.length === 0 && React.createElement("div", { style: { background: "#f7f9fc", border: "1px solid var(--line)", borderRadius: 12, padding: "12px 16px", margin: "14px 0", fontSize: 13, color: "var(--muted)" } },
            "\uD83C\uDF82 \u062F\u0631 \u0645\u0627\u0647 ",
            bdays.month_name,
            " \u0647\u06CC\u0686\u200C\u06CC\u06A9 \u0627\u0632 \u0647\u0645\u06A9\u0627\u0631\u0627\u0646 \u0633\u0627\u0644\u06AF\u0631\u062F \u062A\u0648\u0644\u062F \u0646\u062F\u0627\u0631\u0646\u062F."),
        React.createElement("div", { className: "tabbar", style: { display: "flex", gap: 8, margin: "14px 0", borderBottom: "2px solid var(--line)", flexWrap: "wrap" } }, [["charts", "📊 نمودارها"], ["workers", "👥 کارایی نیروها"], ["reports", "📨 گزارش‌های اخیر"]].map(([k, lbl]) => React.createElement("button", { key: k, onClick: () => setTab(k), style: { background: "none", border: "none", borderBottom: tab === k ? "3px solid var(--brand)" : "3px solid transparent", padding: "8px 14px", cursor: "pointer", fontWeight: tab === k ? 800 : 500, color: tab === k ? "var(--brand)" : "var(--muted)", fontFamily: "inherit", fontSize: 14 } }, lbl))),
        tab === "charts" && React.createElement("div", { className: "grid2" },
            React.createElement("div", { className: "panel" },
                React.createElement("h3", null, "\u0631\u0648\u0646\u062F \u062D\u0636\u0648\u0631 \u062F\u0631 \u06F7 \u0631\u0648\u0632 \u06AF\u0630\u0634\u062A\u0647"),
                React.createElement("canvas", { ref: chartRef, height: "130" })),
            React.createElement("div", { className: "panel" },
                React.createElement("h3", null, "\u062D\u0636\u0648\u0631 \u0628\u0647 \u062A\u0641\u06A9\u06CC\u06A9 \u062E\u0637 (\u06F3\u06F0 \u0631\u0648\u0632)"),
                React.createElement("canvas", { ref: lineRef, height: "130" }))),
        tab === "workers" && (tw && tw.groups && tw.groups.length > 0 ? React.createElement("div", null,
            React.createElement("h3", { style: { margin: "6px 0 10px", fontSize: 16 } },
                "\u067E\u0631\u06A9\u0627\u0631\u062A\u0631\u06CC\u0646 \u0648 \u06A9\u0645\u200C\u06A9\u0627\u0631\u062A\u0631\u06CC\u0646 \u0646\u06CC\u0631\u0648\u0647\u0627 \u0628\u0647 \u062A\u0641\u06A9\u06CC\u06A9 \u0646\u0642\u0634",
                tw.zone_scope === "own" ? " (منطقهٔ شما)" : ""),
            React.createElement("div", { className: "grid2" },
                tw.groups.map((g, i) => React.createElement(WorkerGroup, { key: g.key, title: g.title, data: g, color: GROUP_COLORS[g.key] || "#0d7a5f" })),
                tw.groups.length % 2 === 1 ? React.createElement("div", null) : null)) : React.createElement("p", { className: "muted", style: { padding: 16 } }, "\u062F\u0627\u062F\u0647\u200C\u0627\u06CC \u0628\u0631\u0627\u06CC \u0646\u0645\u0627\u06CC\u0634 \u0646\u06CC\u0633\u062A.")),
        tab === "reports" && React.createElement("div", { className: "panel" },
            React.createElement("h3", null, "\u06AF\u0632\u0627\u0631\u0634\u200C\u0647\u0627\u06CC \u0627\u062E\u06CC\u0631"),
            React.createElement("table", null,
                React.createElement("tbody", null, rep.map(r => React.createElement("tr", { key: r.id },
                    React.createElement("td", null,
                        r.first_name,
                        " ",
                        r.last_name),
                    React.createElement("td", null, r.subject),
                    React.createElement("td", null,
                        React.createElement("span", { className: "badge " + badgeCls(r.status) }, STATUS_FA[r.status] || r.status))))))),
        React.createElement(WorkDashboard, null)));
}
// خلاصهٔ تجمیعی کارکرد ماهانه + نمودار برترین‌ها
function WorkDashboard() {
    const tj = todayJ();
    const [jy, setJy] = useState(tj[0]);
    const [jm, setJm] = useState(tj[1]);
    const [d, setD] = useState(null);
    const barRef = useRef();
    const load = () => db.workDashboard(jy, jm).then(setD).catch(…232152 tokens truncated…بت حضور': Number(((_a = data === null || data === void 0 ? void 0 : data.months) === null || _a === void 0 ? void 0 : _a[i + 1]) || 0) }); });
        rows.push({ 'ماه': 'جمع کل', 'تعداد سرویس / ثبت حضور': Number((data === null || data === void 0 ? void 0 : data.total) || 0) });
        exportXlsx(rows, 'عملکرد سالیانه', `driver-performance-${nid}-${year}.xlsx`);
    }
    catch (e) {
        setMsg(e.message);
    } };
    const exportMonth = () => { var _a; try {
        if (!month)
            throw new Error('ابتدا یک ماه را انتخاب کنید');
        const rows = (((_a = data === null || data === void 0 ? void 0 : data.details) === null || _a === void 0 ? void 0 : _a[month]) || []).map(x => ({ 'تاریخ شمسی': x.jdate || '', 'زمان ورود': x.created_at || '', 'زمان خروج': x.exit_at || 'باز', 'مدت (دقیقه)': Number(x.duration_minutes || 0), 'کد خط': x.line_code || '—', 'مبدأ': x.origin || '—', 'مقصد': x.destination || '—', 'ثبت‌کننده': x.recorder_name || '—' }));
        exportXlsx(rows, `ریز ${JMONTHS[month]}`, `driver-month-${nid}-${year}-${String(month).padStart(2, '0')}.xlsx`);
    }
    catch (e) {
        setMsg(e.message);
    } };
    return React.createElement("div", { className: "panel" },
        React.createElement("div", { className: "row", style: { gap: 8, flexWrap: 'wrap', alignItems: 'end' } },
            React.createElement("div", null,
                React.createElement("label", { className: "label" }, "\u06A9\u062F \u0645\u0644\u06CC \u062A\u0627\u06A9\u0633\u06CC\u0631\u0627\u0646"),
                React.createElement("input", { className: "input", maxLength: "10", value: nid, onChange: e => setNid(e.target.value.replace(/\D/g, '').slice(0, 10)) })),
            React.createElement("div", null,
                React.createElement("label", { className: "label" }, "\u0633\u0627\u0644 \u0634\u0645\u0633\u06CC"),
                React.createElement("input", { className: "input", style: { width: 110 }, value: year, onChange: e => setYear(+e.target.value || 1405) })),
            React.createElement("button", { className: "btn p", onClick: search }, "\u062C\u0633\u062A\u062C\u0648 \u0648 \u062A\u0647\u06CC\u0647 \u06AF\u0632\u0627\u0631\u0634"),
            data && React.createElement("button", { className: "btn", onClick: printReport }, "\u0686\u0627\u067E / PDF"),
            data && React.createElement("button", { className: "btn g", onClick: exportAnnual }, "\u062E\u0631\u0648\u062C\u06CC Excel \u0639\u0645\u0644\u06A9\u0631\u062F \u0633\u0627\u0644\u06CC\u0627\u0646\u0647"),
            notices && React.createElement("button", { className: "btn g", onClick: exportNotices }, "\u062E\u0631\u0648\u062C\u06CC Excel \u062A\u0630\u06A9\u0631\u0627\u062A")),
        msg && React.createElement("p", { style: { color: msg.includes('حذف شد') ? 'var(--ok)' : 'var(--danger)' } }, msg),
        data && React.createElement(React.Fragment, null,
            React.createElement("h3", { style: { marginTop: 18 } },
                "\u06AF\u0632\u0627\u0631\u0634 \u0639\u0645\u0644\u06A9\u0631\u062F ",
                data.driver.first_name,
                " ",
                data.driver.last_name),
            React.createElement("div", { className: "grid cards" }, JMONTHS.slice(1).map((name, i) => { const m = i + 1, n = Number(data.months[m] || 0); return React.createElement("button", { key: m, className: "card", style: { cursor: 'pointer', textAlign: 'center', outline: month === m ? '2px solid var(--brand)' : 'none' }, onClick: () => setMonth(m) },
                React.createElement("b", null, name),
                React.createElement("div", { style: { fontSize: 26, color: 'var(--brand)', marginTop: 8 } }, fa(n)),
                React.createElement("small", null, "\u0633\u0631\u0648\u06CC\u0633 / \u062B\u0628\u062A \u062D\u0636\u0648\u0631")); })),
            month > 0 && React.createElement("div", { style: { marginTop: 18 } },
                React.createElement("div", { className: "row", style: { justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' } },
                    React.createElement("h3", null,
                        "\u0631\u06CC\u0632 \u06AF\u0632\u0627\u0631\u0634 ",
                        JMONTHS[month]),
                    React.createElement("button", { className: "btn g", onClick: exportMonth }, "\u062E\u0631\u0648\u062C\u06CC Excel \u0631\u06CC\u0632 \u0648\u0631\u0648\u062F \u0648 \u062E\u0631\u0648\u062C \u0645\u0627\u0647")),
                React.createElement("table", null,
                    React.createElement("thead", null,
                        React.createElement("tr", null,
                            React.createElement("th", null, "\u062A\u0627\u0631\u06CC\u062E"),
                            React.createElement("th", null, "\u0648\u0631\u0648\u062F"),
                            React.createElement("th", null, "\u062E\u0631\u0648\u062C"),
                            React.createElement("th", null, "\u0645\u062F\u062A"),
                            React.createElement("th", null, "\u062E\u0637"),
                            React.createElement("th", null, "\u062B\u0628\u062A\u200C\u06A9\u0646\u0646\u062F\u0647"))),
                    React.createElement("tbody", null, (data.details[month] || []).map(x => React.createElement("tr", { key: x.id },
                        React.createElement("td", null, fa(x.jdate)),
                        React.createElement("td", null, faDate(x.created_at)),
                        React.createElement("td", null, x.exit_at ? faDate(x.exit_at) : 'باز'),
                        React.createElement("td", null,
                            fa(x.duration_minutes || 0),
                            " \u062F\u0642\u06CC\u0642\u0647"),
                        React.createElement("td", null,
                            x.line_code || '—',
                            " ",
                            x.origin && x.destination ? `(${x.origin}–${x.destination})` : ''),
                        React.createElement("td", null, x.recorder_name || '—'))))))),
        notices && React.createElement("div", { style: { marginTop: 24 } },
            React.createElement("h3", null,
                "\u062A\u0630\u06A9\u0631\u0627\u062A \u062B\u0628\u062A\u200C\u0634\u062F\u0647 (",
                fa(notices.total),
                ")"),
            React.createElement("table", null,
                React.createElement("thead", null,
                    React.createElement("tr", null,
                        React.createElement("th", null, "\u062A\u0627\u0631\u06CC\u062E"),
                        React.createElement("th", null, "\u0646\u0648\u0639"),
                        React.createElement("th", null, "\u0627\u0648\u0644\u0648\u06CC\u062A"),
                        React.createElement("th", null, "\u0634\u0631\u062D"),
                        React.createElement("th", null, "\u062B\u0628\u062A\u200C\u06A9\u0646\u0646\u062F\u0647"),
                        React.createElement("th", null, "\u0639\u0645\u0644\u06CC\u0627\u062A"))),
                React.createElement("tbody", null, notices.rows.map(x => React.createElement("tr", { key: x.id },
                    React.createElement("td", null, faDate(x.created_at)),
                    React.createElement("td", null, x.reason || '—'),
                    React.createElement("td", null, x.priority || '—'),
                    React.createElement("td", null, x.body || '—'),
                    React.createElement("td", null, x.recorder_name || '—'),
                    React.createElement("td", null,
                        React.createElement("button", { className: "btn d", onClick: () => del(x.id) }, "\u062D\u0630\u0641 \u062F\u0627\u0626\u0645\u06CC"))))))));
}
function pvaFa(v) { return String(v !== null && v !== void 0 ? v : '').replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]); }
function pvaEsc(v) { return String(v !== null && v !== void 0 ? v : '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }
const PVA_CAR_PHOTOS = [['car_front', 'جلوی خودرو'], ['car_back', 'پشت خودرو'], ['car_right', 'سمت راست خودرو'], ['car_left', 'سمت چپ خودرو'], ['license_front', 'روی گواهینامه'], ['license_back', 'پشت گواهینامه'], ['vehicle_card_front', 'روی کارت خودرو'], ['vehicle_card_back', 'پشت کارت خودرو'], ['technical_inspection', 'معاینه فنی'], ['insurance', 'بیمه‌نامه'], ['green_card', 'برگ سبز']];
const PVA_MOTOR_PHOTOS = [['motor_front', 'جلوی موتورسیکلت'], ['motor_back', 'پشت موتورسیکلت'], ['motor_right', 'سمت راست موتورسیکلت'], ['motor_left', 'سمت چپ موتورسیکلت'], ['motor_card_front', 'کارت موتورسیکلت'], ['motor_card_back', 'پشت کارت موتورسیکلت'], ['green_card', 'برگ سبز'], ['insurance', 'بیمه‌نامه'], ['license_front', 'روی گواهینامه'], ['license_back', 'پشت گواهینامه']];
const PVA_CAR_CHECKS = [['identity', 'تطبیق مشخصات خودرو با مدارک'], ['plate', 'صحت پلاک خودرو'], ['license', 'صحت گواهینامه و تاریخ اعتبار'], ['insurance', 'صحت بیمه شخص ثالث و تاریخ اعتبار'], ['technical', 'صحت معاینه فنی و تاریخ اعتبار'], ['photos', 'صحت چهار طرف خودرو و تصاویر مدارک'], ['equipment', 'چراغ‌گردان، گرمایش، سرمایش و آمپلی‌فایر'], ['numbers', 'صحت شماره شاسی، موتور و VIN']];
const PVA_MOTOR_CHECKS = [['identity', 'تطبیق مشخصات موتورسیکلت با مدارک'], ['plate', 'صحت پلاک موتورسیکلت'], ['license', 'صحت گواهینامه و تاریخ اعتبار'], ['insurance', 'صحت بیمه شخص ثالث و تاریخ اعتبار'], ['photos', 'صحت چهار طرف موتورسیکلت و تصاویر مدارک'], ['numbers', 'صحت شماره موتور، تنه/شاسی و سیستم موتور']];
function pvaPlate(r) { return (r === null || r === void 0 ? void 0 : r.asset_type) === 'motorcycle' ? `${r.motorcycle_plate_top || ''} / ${r.motorcycle_plate_bottom || ''}`.trim() : `${(r === null || r === void 0 ? void 0 : r.plate_part_right) || ''} ${(r === null || r === void 0 ? void 0 : r.plate_letter) || ''} ${(r === null || r === void 0 ? void 0 : r.plate_part_left) || ''} ایران ${(r === null || r === void 0 ? void 0 : r.plate_iran) || ''}`.replace(/\s+/g, ' ').trim(); }
function pvaStatus(s) { return ({ pending: 'در انتظار بررسی', verified: 'تأیید شده', needs_correction: 'نیازمند اصلاح', draft: 'پیش‌نویس' }[s] || s || '—'); }
function PVAFields({ a }) { const motor = a.asset_type === 'motorcycle'; const rows = motor ? [['نوع وسیله', 'موتورسیکلت'], ['پلاک', pvaPlate(a)], ['کاربری موتور', a.motorcycle_usage], ['سیستم موتور', a.motorcycle_system], ['تیپ موتور', a.motorcycle_type], ['سوخت', a.fuel_type], ['سال ساخت', pvaFa(a.model_year)], ['رنگ', a.color], ['سیلندر', pvaFa(a.cylinders)], ['شماره موتور', a.engine_number], ['شماره تنه/شاسی', a.chassis_number], ['گواهینامه', a.license_number], ['صدور گواهینامه', a.license_issue_date], ['انقضای گواهینامه', a.license_expiry_date], ['بیمه', a.insurance_number], ['شروع بیمه', a.insurance_issue_date], ['پایان بیمه', a.insurance_expiry_date]] : [['نوع وسیله', 'خودرو'], ['پلاک', pvaPlate(a)], ['نوع خودرو', a.vehicle_type], ['سوخت', a.fuel_type], ['سال ساخت', pvaFa(a.model_year)], ['رنگ', a.color], ['شماره شاسی', a.chassis_number], ['شماره موتور', a.engine_number], ['VIN', a.vin], ['گواهینامه', a.license_number], ['صدور گواهینامه', a.license_issue_date], ['انقضای گواهینامه', a.license_expiry_date], ['بیمه', a.insurance_number], ['شرکت بیمه', a.insurance_company], ['صدور بیمه', a.insurance_issue_date], ['انقضای بیمه', a.insurance_expiry_date], ['معاینه فنی', a.technical_inspection_number], ['صدور معاینه', a.technical_inspection_issue_date], ['انقضای معاینه', a.technical_inspection_expiry_date], ['چراغگردان ثابت', Number(a.fixed_beacon) ? 'بله' : 'خیر'], ['چراغگردان متحرک', Number(a.mobile_beacon) ? 'بله' : 'خیر'], ['گرمایش', Number(a.heating_ok) ? 'سالم' : 'ناسالم'], ['سرمایش', Number(a.cooling_ok) ? 'سالم' : 'ناسالم'], ['آمپلی‌فایر', Number(a.amplifier) ? 'دارد' : 'ندارد']]; return React.createElement("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 8 } }, rows.map(([k, v]) => React.createElement("div", { key: k, style: { border: '1px solid var(--line)', borderRadius: 10, padding: 9, background: '#fff' } },
    React.createElement("small", { className: "muted" }, k),
    React.createElement("div", { style: { fontWeight: 700, marginTop: 3 } }, v || '—')))); }
function PVAHistory({ history = [] }) { return React.createElement("div", null, history.length ? history.map(h => React.createElement("div", { key: h.id, style: { borderBottom: '1px solid var(--line)', padding: '9px 0' } },
    React.createElement("b", null, h.result === 'verified' ? 'تأیید نهایی' : 'نیازمند اصلاح'),
    React.createElement("div", { className: "muted", style: { fontSize: 11 } },
        h.checked_at || '—',
        " ",
        h.checker_name ? `— ${h.checker_name}` : ''),
    h.note && React.createElement("div", { style: { fontSize: 12, marginTop: 3 } }, h.note))) : React.createElement("div", { className: "muted" }, "\u0647\u0646\u0648\u0632 \u0633\u0627\u0628\u0642\u0647\u200C\u0627\u06CC \u062B\u0628\u062A \u0646\u0634\u062F\u0647 \u0627\u0633\u062A.")); }
function PersonnelVehicleAssign() {
    const [users, setUsers] = useState(null), [q, setQ] = useState(''), [busy, setBusy] = useState(0);
    const load = async () => { try {
        const d = await GET('/personnel-vehicle-assets.php?op=assign-list', { ttl: 0 });
        setUsers(d.users || []);
    }
    catch (e) {
        alert(e.message);
        setUsers([]);
    } };
    useEffect(() => { load(); }, []);
    const setType = async (uid, type) => { setBusy(uid); try {
        await SEND('POST', '/personnel-vehicle-assets.php?op=assign-set', { user_id: uid, asset_type: type });
        setUsers(list => list.map(x => Number(x.id) === Number(uid) ? { ...x, asset_type: type || null } : x));
    }
    catch (e) {
        alert(e.message);
    }
    finally {
        setBusy(0);
    } };
    if (users === null)
        return React.createElement("p", { className: "muted" }, "\u062F\u0631 \u062D\u0627\u0644 \u062F\u0631\u06CC\u0627\u0641\u062A \u0641\u0647\u0631\u0633\u062A \u067E\u0631\u0633\u0646\u0644\u2026");
    const filtered = users.filter(u => { const s = (u.first_name + ' ' + u.last_name + ' ' + (u.role_title || '')).toLowerCase(); return !q || s.includes(q.toLowerCase()); });
    return React.createElement("div", null,
        React.createElement("p", { className: "muted", style: { marginBottom: 10 } }, "\u0645\u0634\u062E\u0635 \u06A9\u0646\u06CC\u062F \u06A9\u062F\u0627\u0645 \u067E\u0631\u0633\u0646\u0644 \u0645\u0633\u0626\u0648\u0644 \u06CC\u06A9 \u062F\u0633\u062A\u06AF\u0627\u0647 \u062E\u0648\u062F\u0631\u0648 \u06CC\u0627 \u0645\u0648\u062A\u0648\u0631\u0633\u06CC\u06A9\u0644\u062A \u0645\u0623\u0645\u0648\u0631\u06CC\u062A\u06CC \u0627\u0633\u062A. \u0641\u0642\u0637 \u0627\u0641\u0631\u0627\u062F\u06CC \u06A9\u0647 \u0627\u06CC\u0646\u200C\u062C\u0627 \u0628\u0631\u0627\u06CC\u0634\u0627\u0646 \u062E\u0648\u062F\u0631\u0648 \u06CC\u0627 \u0645\u0648\u062A\u0648\u0631\u0633\u06CC\u06A9\u0644\u062A \u062A\u062E\u0635\u06CC\u0635 \u062F\u0627\u062F\u0647 \u0634\u0648\u062F\u060C \u062F\u0631 \u0628\u0631\u0646\u0627\u0645\u0647\u0654 \u0627\u0646\u062F\u0631\u0648\u06CC\u062F \u0628\u0647 \u0628\u062E\u0634 \u00AB\u062B\u0628\u062A \u0645\u0634\u062E\u0635\u0627\u062A \u062E\u0648\u062F\u0631\u0648/\u0645\u0648\u062A\u0648\u0631\u0633\u06CC\u06A9\u0644\u062A\u00BB \u062F\u0633\u062A\u0631\u0633\u06CC \u062E\u0648\u0627\u0647\u0646\u062F \u062F\u0627\u0634\u062A."),
        React.createElement("input", { className: "input", style: { marginBottom: 10, maxWidth: 320 }, placeholder: "\u062C\u0633\u062A\u062C\u0648\u06CC \u0646\u0627\u0645 \u06CC\u0627 \u0633\u0645\u062A", value: q, onChange: e => setQ(e.target.value) }),
        React.createElement("table", { style: { fontSize: 12.5 } },
            React.createElement("thead", null,
                React.createElement("tr", null,
                    React.createElement("th", null, "\u0646\u0627\u0645"),
                    React.createElement("th", null, "\u0633\u0645\u062A"),
                    React.createElement("th", null, "\u062A\u062E\u0635\u06CC\u0635 \u0641\u0639\u0644\u06CC"),
                    React.createElement("th", null))),
            React.createElement("tbody", null,
                filtered.map(u => React.createElement("tr", { key: u.id },
                    React.createElement("td", null,
                        React.createElement("b", null,
                            u.first_name,
                            " ",
                            u.last_name)),
                    React.createElement("td", null, u.role_title || '—'),
                    React.createElement("td", null, u.asset_type === 'car' ? 'خودرو' : u.asset_type === 'motorcycle' ? 'موتورسیکلت' : React.createElement("span", { className: "muted" }, "\u062A\u062E\u0635\u06CC\u0635 \u0646\u0634\u062F\u0647")),
                    React.createElement("td", { style: { whiteSpace: 'nowrap' } },
                        React.createElement("select", { className: "input", style: { display: 'inline-block', width: 150 }, disabled: busy === u.id, value: u.asset_type || '', onChange: e => setType(u.id, e.target.value) },
                            React.createElement("option", { value: "" }, "\u2014 \u0628\u062F\u0648\u0646 \u062A\u062E\u0635\u06CC\u0635 \u2014"),
                            React.createElement("option", { value: "car" }, "\u062E\u0648\u062F\u0631\u0648"),
                            React.createElement("option", { value: "motorcycle" }, "\u0645\u0648\u062A\u0648\u0631\u0633\u06CC\u06A9\u0644\u062A"))))),
                !filtered.length && React.createElement("tr", null,
                    React.createElement("td", { colSpan: "4", className: "muted" }, "\u0641\u0631\u062F\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F.")))));
}
function PersonnelVehicleAssets() {
    const [tab, setTab] = useState('assign');
    const [items, setItems] = useState([]), [selected, setSelected] = useState(null), [loading, setLoading] = useState(true), [q, setQ] = useState('');
    const load = async () => { setLoading(true); try {
        const d = await GET('/personnel-vehicle-assets.php?op=list', { ttl: 0 });
        setItems(d.items || []);
    }
    catch (e) {
        alert(e.message);
    }
    finally {
        setLoading(false);
    } };
    useEffect(() => { if (tab === 'files')
        load(); }, [tab]);
    const filtered = items.filter(a => { const s = (a.first_name + ' ' + a.last_name + ' ' + pvaPlate(a) + ' ' + (a.national_code || '')).toLowerCase(); return !q || s.includes(q.toLowerCase()); });
    const open = async (a) => { try {
        const d = await GET('/personnel-vehicle-assets.php?op=detail&id=' + encodeURIComponent(a.id), { ttl: 0 });
        setSelected(d.asset);
    }
    catch (e) {
        alert(e.message);
    } };
    return React.createElement("div", { className: "panel" },
        React.createElement("div", { className: "row", style: { justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' } },
            React.createElement("h3", null, "\u0645\u0627\u0634\u06CC\u0646\u200C\u0622\u0644\u0627\u062A \u0648 \u0648\u0633\u0627\u06CC\u0644 \u0645\u0623\u0645\u0648\u0631\u06CC\u062A\u06CC"),
            tab === 'files' && React.createElement("button", { className: "btn g", onClick: () => downloadProtectedFile('/personnel-vehicle-assets.php?op=export', 'personnel_vehicle_assets.xlsx') }, "\u062E\u0631\u0648\u062C\u06CC Excel + \u062A\u0635\u0627\u0648\u06CC\u0631")),
        React.createElement("div", { className: "row", style: { gap: 8, margin: '10px 0' } },
            React.createElement("button", { className: "btn " + (tab === 'assign' ? 'p' : 'g'), onClick: () => setTab('assign') }, "\u062A\u062E\u0635\u06CC\u0635 \u062E\u0648\u062F\u0631\u0648/\u0645\u0648\u062A\u0648\u0631\u0633\u06CC\u06A9\u0644\u062A"),
            React.createElement("button", { className: "btn " + (tab === 'files' ? 'p' : 'g'), onClick: () => setTab('files') }, "\u067E\u0631\u0648\u0646\u062F\u0647\u200C\u0647\u0627\u06CC \u062B\u0628\u062A\u200C\u0634\u062F\u0647")),
        tab === 'assign' ? React.createElement(PersonnelVehicleAssign, null) :
            loading ? React.createElement("p", { className: "muted" }, "\u062F\u0631 \u062D\u0627\u0644 \u062F\u0631\u06CC\u0627\u0641\u062A \u0627\u0637\u0644\u0627\u0639\u0627\u062A\u2026") : React.createElement(React.Fragment, null,
                React.createElement("input", { className: "input", style: { marginBottom: 10, maxWidth: 320 }, placeholder: "\u062C\u0633\u062A\u062C\u0648\u06CC \u0646\u0627\u0645\u060C \u067E\u0644\u0627\u06A9 \u06CC\u0627 \u06A9\u062F \u0645\u0644\u06CC", value: q, onChange: e => setQ(e.target.value) }),
                React.createElement("div", { style: { display: 'grid', gridTemplateColumns: 'minmax(250px,32%) 1fr', gap: 10 } },
                    React.createElement("div", { style: { display: 'grid', gap: 7, maxHeight: 650, overflow: 'auto' } },
                        filtered.map(a => React.createElement("button", { key: a.id, type: "button", onClick: () => open(a), style: { textAlign: 'right', border: '1px solid var(--line)', background: '#fff', borderRadius: 12, padding: 10, cursor: 'pointer', outline: (selected === null || selected === void 0 ? void 0 : selected.id) === a.id ? '2px solid var(--brand)' : 'none' } },
                            React.createElement("b", null, pvaPlate(a) || 'بدون پلاک'),
                            React.createElement("div", { style: { fontSize: 12 } },
                                a.first_name,
                                " ",
                                a.last_name,
                                " \u2014 ",
                                a.asset_type === 'car' ? 'خودرو' : 'موتورسیکلت'),
                            React.createElement("div", { className: "muted", style: { fontSize: 11 } },
                                pvaStatus(a.status),
                                " \u00B7 \u0622\u062E\u0631\u06CC\u0646 \u0686\u06A9\u200C\u0644\u06CC\u0633\u062A: ",
                                a.checklist_last_at || '—'))),
                        !filtered.length && React.createElement("div", { className: "muted", style: { padding: 20, textAlign: 'center' } }, "\u067E\u0631\u0648\u0646\u062F\u0647\u200C\u0627\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F.")),
                    React.createElement("div", { style: { background: '#f8fafc', border: '1px solid var(--line)', borderRadius: 14, padding: 14 } }, selected ? React.createElement(PVAAssetDetail, { asset: selected }) : React.createElement("div", { className: "muted", style: { padding: 30, textAlign: 'center' } }, "\u0628\u0631\u0627\u06CC \u0645\u0634\u0627\u0647\u062F\u0647 \u0645\u0634\u062E\u0635\u0627\u062A\u060C \u06CC\u06A9 \u062E\u0648\u062F\u0631\u0648 \u06CC\u0627 \u0645\u0648\u062A\u0648\u0631\u0633\u06CC\u06A9\u0644\u062A \u0631\u0627 \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0646\u06CC\u062F.")))));
}
function PVAAssetDetail({ asset: a }) { return React.createElement("div", null,
    React.createElement("div", { className: "row", style: { justifyContent: 'space-between', alignItems: 'start' } },
        React.createElement("div", null,
            React.createElement("h3", null,
                a.asset_type === 'car' ? 'خودرو' : 'موتورسیکلت',
                " \u2014 ",
                pvaPlate(a)),
            React.createElement("div", { className: "muted" },
                a.first_name,
                " ",
                a.last_name,
                " \u00B7 ",
                a.role_title || '—',
                " \u00B7 \u0648\u0636\u0639\u06CC\u062A: ",
                pvaStatus(a.status)))),
    React.createElement("div", { className: "panel" },
        React.createElement("h4", null, "\u0645\u0634\u062E\u0635\u0627\u062A \u06A9\u0627\u0645\u0644"),
        React.createElement(PVAFields, { a: a })),
    React.createElement("div", { className: "panel" },
        React.createElement("h4", null, "\u062A\u0635\u0627\u0648\u06CC\u0631 \u0648 \u0645\u062F\u0627\u0631\u06A9"),
        React.createElement("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))', gap: 10 } }, (a.photos || []).map(p => React.createElement("figure", { key: p.photo_key, style: { margin: 0, border: '1px solid var(--line)', borderRadius: 10, padding: 6 } },
            React.createElement("img", { src: p.data_uri, style: { width: '100%', height: 120, objectFit: 'contain', background: '#f5f6f8', borderRadius: 7 } }),
            React.createElement("figcaption", { style: { fontSize: 10, textAlign: 'center' } }, p.photo_key))))),
    React.createElement("div", { className: "panel" },
        React.createElement("h4", null, "\u062A\u0627\u0631\u06CC\u062E\u0686\u0647 \u0686\u06A9\u200C\u0644\u06CC\u0633\u062A"),
        React.createElement(PVAHistory, { history: a.checklist_history || [] }))); }
function PersonnelVehicleChecklist() { const [items, setItems] = useState([]), [selected, setSelected] = useState(null), [detail, setDetail] = useState(null), [checks, setChecks] = useState({}), [note, setNote] = useState(''), [loading, setLoading] = useState(true), [saving, setSaving] = useState(false); const load = async () => { setLoading(true); try {
    const d = await GET('/personnel-vehicle-assets.php?op=checklist-list', { ttl: 0 });
    setItems(d.items || []);
}
catch (e) {
    alert(e.message);
}
finally {
    setLoading(false);
} }; useEffect(() => { load(); }, []); const open = async (a) => { setSelected(a); setLoading(true); try {
    const d = await GET('/personnel-vehicle-assets.php?op=detail&id=' + encodeURIComponent(a.id), { ttl: 0 });
    const x = d.asset || a;
    setDetail(x);
    const m = {};
    (x.checks || []).forEach(c => m[c.check_key] = !!Number(c.check_value));
    setChecks(m);
    setNote(x.checklist_note || '');
}
catch (e) {
    alert(e.message);
}
finally {
    setLoading(false);
} }; const motor = (detail === null || detail === void 0 ? void 0 : detail.asset_type) === 'motorcycle', list = motor ? PVA_MOTOR_CHECKS : PVA_CAR_CHECKS; const submit = async (approved) => { const missing = list.filter(([k]) => checks[k] === undefined); if (missing.length) {
    alert('تمام موارد چک‌لیست را تعیین تکلیف کنید.');
    return;
} if (approved && list.some(([k]) => checks[k] !== true)) {
    alert('برای تأیید نهایی همه موارد باید تأیید شده باشند.');
    return;
} setSaving(true); try {
    await SEND('POST', '/personnel-vehicle-assets.php?op=checklist-verify', { asset_id: detail.id, approved, checks: Object.fromEntries(list.map(([k]) => [k, { value: !!checks[k], note: '' }])), note });
    alert(approved ? 'وسیله تأیید شد.' : 'وسیله برای اصلاح برگشت داده شد.');
    setSelected(null);
    setDetail(null);
    await load();
}
catch (e) {
    alert(e.message);
}
finally {
    setSaving(false);
} }; if (loading && !detail)
    return React.createElement("div", { className: "panel" },
        React.createElement("p", { className: "muted" }, "\u062F\u0631 \u062D\u0627\u0644 \u062F\u0631\u06CC\u0627\u0641\u062A \u0627\u0637\u0644\u0627\u0639\u0627\u062A\u2026")); return React.createElement("div", { className: "panel" },
    React.createElement("h3", null, "\u0686\u06A9\u200C\u0644\u06CC\u0633\u062A \u062E\u0648\u062F\u0631\u0648\u06CC\u06CC \u0648 \u0645\u0648\u062A\u0648\u0631\u06CC"),
    !detail ? React.createElement(React.Fragment, null,
        React.createElement("p", { className: "muted" }, "\u067E\u0644\u0627\u06A9 \u0631\u0627 \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0646\u06CC\u062F \u062A\u0627 \u0645\u0634\u062E\u0635\u0627\u062A \u06A9\u0627\u0645\u0644\u060C \u062A\u0635\u0627\u0648\u06CC\u0631 \u0645\u062F\u0627\u0631\u06A9 \u0648 \u0633\u0648\u0627\u0628\u0642 \u0686\u06A9\u200C\u0644\u06CC\u0633\u062A \u0646\u0645\u0627\u06CC\u0634 \u062F\u0627\u062F\u0647 \u0634\u0648\u062F."),
        React.createElement("div", { style: { display: 'grid', gap: 8 } },
            items.map(a => React.createElement("button", { key: a.id, type: "button", onClick: () => open(a), style: { textAlign: 'right', background: '#fff', border: '1px solid var(--line)', borderRadius: 12, padding: 12, cursor: 'pointer' } },
                React.createElement("b", null, pvaPlate(a)),
                React.createElement("div", null,
                    a.first_name,
                    " ",
                    a.last_name,
                    " \u2014 ",
                    a.asset_type === 'car' ? 'خودرو' : 'موتورسیکلت'),
                React.createElement("small", { className: "muted" },
                    pvaStatus(a.status),
                    " \u00B7 ",
                    a.checklist_count ? `${pvaFa(a.checklist_count)} بار بررسی شده` : 'بدون سابقه'))),
            !items.length && React.createElement("div", { className: "muted" }, "\u0647\u0646\u0648\u0632 \u0648\u0633\u06CC\u0644\u0647\u200C\u0627\u06CC \u0628\u0631\u0627\u06CC \u0628\u0631\u0631\u0633\u06CC \u062B\u0628\u062A \u0646\u0634\u062F\u0647 \u0627\u0633\u062A."))) : React.createElement(React.Fragment, null,
        React.createElement("button", { className: "btn g", onClick: () => { setDetail(null); setSelected(null); } }, "\u0628\u0627\u0632\u06AF\u0634\u062A \u0628\u0647 \u0641\u0647\u0631\u0633\u062A"),
        React.createElement("div", { className: "panel" },
            React.createElement("h4", null, "\u0645\u0634\u062E\u0635\u0627\u062A \u0648 \u0645\u0627\u0644\u06A9"),
            React.createElement(PVAFields, { a: detail })),
        React.createElement("div", { className: "panel" },
            React.createElement("h4", null, "\u062A\u0635\u0627\u0648\u06CC\u0631 \u0648 \u0645\u062F\u0627\u0631\u06A9"),
            React.createElement("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))', gap: 10 } }, (detail.photos || []).map(p => React.createElement("figure", { key: p.photo_key, style: { margin: 0 } },
                React.createElement("img", { src: p.data_uri, style: { width: '100%', height: 130, objectFit: 'contain', border: '1px solid var(--line)', borderRadius: 10 } }),
                React.createElement("figcaption", { style: { fontSize: 10, textAlign: 'center' } }, p.photo_key))))),
        React.createElement("div", { className: "panel" },
            React.createElement("h4", null, "\u062A\u0627\u0631\u06CC\u062E\u0686\u0647 \u0642\u0628\u0644\u06CC"),
            React.createElement(PVAHistory, { history: detail.checklist_history || [] })),
        React.createElement("div", { className: "panel" },
            React.createElement("h4", null, "\u0628\u0631\u0631\u0633\u06CC \u0686\u06A9\u200C\u0644\u06CC\u0633\u062A"),
            list.map(([k, t]) => React.createElement("div", { key: k, style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: '1px solid var(--line)' } },
                React.createElement("b", { style: { fontSize: 13 } }, t),
                React.createElement("div", { className: "row", style: { gap: 6 } },
                    React.createElement("button", { className: 'btn ' + (checks[k] === true ? 'p' : ''), onClick: () => setChecks(x => ({ ...x, [k]: true })) }, "\u062A\u0623\u06CC\u06CC\u062F"),
                    React.createElement("button", { className: 'btn ' + (checks[k] === false ? 'd' : ''), onClick: () => setChecks(x => ({ ...x, [k]: false })) }, "\u0631\u062F")))),
            React.createElement("label", { className: "label", style: { display: 'block', marginTop: 12 } }, "\u062A\u0648\u0636\u06CC\u062D\u0627\u062A"),
            React.createElement("textarea", { className: "input", rows: "4", value: note, onChange: e => setNote(e.target.value) }),
            React.createElement("div", { className: "row", style: { gap: 8, marginTop: 10 } },
                React.createElement("button", { className: "btn d", disabled: saving, onClick: () => submit(false) }, "\u0646\u06CC\u0627\u0632\u0645\u0646\u062F \u0627\u0635\u0644\u0627\u062D"),
                React.createElement("button", { className: "btn p", disabled: saving, onClick: () => submit(true) }, saving ? 'در حال ثبت…' : 'تأیید نهایی'))))); }
function SchoolServiceLauncher() {
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(true);
    const [host, setHost] = useState(null);
    const launch = () => {
        setBusy(true);
        setError("");
        try {
            if (!window.openSchoolService)
                throw new Error("ماژول سرویس مدارس هنوز بارگذاری نشده است.");
            if (host)
                Promise.resolve(window.openSchoolService(host, () => { setBusy(false); setError(""); })).catch(e => { setError(e && e.message ? e.message : "باز کردن سرویس مدارس ناموفق بود"); setBusy(false); });
        }
        catch (e) {
            setError(e && e.message ? e.message : "باز کردن سرویس مدارس ناموفق بود");
            setBusy(false);
        }
    };
    useEffect(() => { if (host)
        launch(); }, [host]);
    return React.createElement("div", { className: "panel", style: { margin: "14px 0", padding: 0, border: 0, background: "transparent" } },
        busy && !error && React.createElement("div", { className: "muted", style: { padding: "10px 14px" } }, "\u062F\u0631 \u062D\u0627\u0644 \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u0648\u06CC\u0632\u0627\u0631\u062F \u0633\u0631\u0648\u06CC\u0633 \u0645\u062F\u0627\u0631\u0633\u2026"),
        error && React.createElement("div", { style: { padding: "14px" } },
            React.createElement("p", { style: { color: "var(--danger)", lineHeight: 1.9 } }, error),
            React.createElement("button", { className: "btn p", onClick: launch }, "\u062A\u0644\u0627\u0634 \u0645\u062C\u062F\u062F")),
        React.createElement("div", { ref: setHost, style: { width: "100%" } }));
}
const VIEWS = {
    covertselfies: { t: "سلفی‌های نامحسوس", ic: "📸", c: CovertSelfies },
    dashboard: { t: "داشبورد مدیریت", ic: "▦", c: Dashboard },
    reportscenter: { t: "مرکز گزارش‌ها", ic: "🗂", c: ReportsCenter },
    health: { t: "داشبورد سلامت سامانه", ic: "◉", c: SystemHealthDashboard },
    map: { t: "نقشهٔ زندهٔ نیروها", ic: "◎", c: LiveMap },
    present: { t: "آمار لحظه‌ای حاضرین در خطوط", ic: "🧍", c: PresentStats },
    presentchart: { t: "نمودار زندهٔ رانندگان حاضر", ic: "📊", c: PresentChart },
    officials: { t: "حضور مسئولین در خط", ic: "👤", c: Officials },
    messages: { t: "پیام‌رسانی به نیروها", ic: "✉", c: Messages },
    salaryslips: { t: "بارگذاری فیش حقوقی", ic: "💳", c: SalarySlipsAdmin },
    messengercenter: { t: "مرکز ارسال ربات‌ها", ic: "🤖", c: MessengerCenterPanel },
    companyrequests: { t: "مدارک ارسالی شرکت", ic: "📨", c: CompanyRequestsAdmin },
    users: { t: "مدیریت کاربران", ic: "☷", c: Users },
    zones: { t: "منطقه‌بندی نیروها", ic: "⬡", c: Zones },
    org: { t: "چارت سازمانی", ic: "⤢", c: OrgChart },
    drivers: { t: "رانندگان و خودروها", ic: "<img>", c: Drivers },
    platetraining: { t: "پلاک‌خوان", ic: "🔎", c: PlateTrainingPanel },
    driverservicereport: { t: "عملکرد و تذکرات تاکسیران", ic: "📈", c: DriverServiceReport },
    lines: { t: "خطوط تاکسیرانی", ic: "⇄", c: Lines },
    bills: { t: "آبونمان و فیش‌ها", ic: "₪", c: Bills },
    config: { t: "تذکرات و چک‌لیست", ic: "✎", c: Config },
    forms: { t: "فرم‌ساز", ic: "▤", c: FormBuilder },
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
    shifts: { t: "شیفت و کارکرد", ic: "🗓", c: ShiftManager },
    attreport: { t: "گزارش تردد پرسنل", ic: "🕒", c: AttendanceReport },
    workpolicy: { t: "سیاست کاری", ic: "📐", c: WorkPolicy },
    requests: { t: "گزارش درخواست‌ها", ic: "📋", c: AdminRequests },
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
    vehiclechecklist: { t: "چک‌لیست خودرویی و موتوری", ic: "☑", c: PersonnelVehicleChecklist },
    settings: { t: "تنظیمات سامانه", ic: "⚙", c: Settings },
    schoolservice: { t: "سرویس مدارس", ic: "route", c: SchoolServiceLauncher },
};
function Login({ onLogin, brand }) {
    const [u, setU] = useState("");
    const [p, setP] = useState("");
    const [err, setErr] = useState("");
    const [mode, setMode] = useState("login");
    const [code, setCode] = useState("");
    const [np, setNp] = useState("");
    const [info, setInfo] = useState("");
    const [busy, setBusy] = useState(false);
    const submit = async () => { if (busy)
        return; setBusy(true); setErr(""); try {
        const d = await db.login(u, p);
        onLogin(d.user);
    }
    catch (e) {
        setErr(e && e.message ? e.message : 'ورود ناموفق بود');
    }
    finally {
        setBusy(false);
    } };
    const sendCode = async () => { setErr(""); setInfo(""); try {
        await SEND('POST', '/auth/forgot-password', { username: u });
        setInfo("اگر نام کاربری معتبر باشد، کد بازیابی پیامک شد.");
        setMode("reset");
    }
    catch (e) {
        setErr(e.message);
    } };
    const doReset = async () => { setErr(""); setInfo(""); try {
        await SEND('POST', '/auth/reset-password', { username: u, code, password: np });
        setInfo("رمز با موفقیت تغییر کرد. اکنون وارد شوید.");
        setMode("login");
        setP("");
    }
    catch (e) {
        setErr(e.message);
    } };
    return (React.createElement("div", { style: { minHeight: "100vh", display: "grid", placeItems: "center", background: "var(--paper)" } },
        React.createElement("div", { className: "panel", style: { width: 380 } },
            React.createElement("div", { style: { textAlign: "center", marginBottom: 18 } },
                (brand === null || brand === void 0 ? void 0 : brand.logo) ? React.createElement("img", { src: brand.logo, style: { margin: "0 auto 10px", width: 58, height: 58, borderRadius: 14, objectFit: "contain", background: "#fff", padding: 5, border: "1px solid var(--line)" } }) : React.createElement("img", { src: "/brand-khatyar.png", style: { margin: "0 auto 10px", width: 58, height: 58, borderRadius: 29, objectFit: "cover" } }),
                React.createElement("h3", { style: { justifyContent: "center" } },
                    "\u0648\u0631\u0648\u062F \u0628\u0647 ",
                    (brand === null || brand === void 0 ? void 0 : brand.title) || "خطیار")),
            React.createElement("input", { className: "input", placeholder: "\u0646\u0627\u0645 \u06A9\u0627\u0631\u0628\u0631\u06CC (\u06A9\u062F \u0645\u0644\u06CC)", value: u, onChange: e => setU(e.target.value), style: { marginBottom: 10 } }),
            mode === "login" && React.createElement(React.Fragment, null,
                React.createElement("input", { className: "input", type: "password", placeholder: "\u0631\u0645\u0632 \u0639\u0628\u0648\u0631", value: p, onChange: e => setP(e.target.value), onKeyDown: e => e.key === 'Enter' && submit() }),
                React.createElement("button", { className: "btn p", style: { width: "100%", marginTop: 14 }, onClick: submit, disabled: busy }, busy ? 'در حال ورود…' : 'ورود'),
                React.createElement("p", { style: { textAlign: "center", marginTop: 10 } },
                    React.createElement("a", { style: { fontSize: 12, color: "var(--brand)", cursor: "pointer" }, onClick: () => { setErr(""); setInfo(""); setMode("forgot"); } }, "\u0641\u0631\u0627\u0645\u0648\u0634\u06CC \u0631\u0645\u0632 \u0639\u0628\u0648\u0631"))),
            mode === "forgot" && React.createElement(React.Fragment, null,
                React.createElement("p", { style: { fontSize: 12, color: "var(--muted)", marginBottom: 8 } }, "\u0646\u0627\u0645 \u06A9\u0627\u0631\u0628\u0631\u06CC \u062E\u0648\u062F \u0631\u0627 \u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F \u062A\u0627 \u06A9\u062F \u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0628\u0647 \u0645\u0648\u0628\u0627\u06CC\u0644 \u062B\u0628\u062A\u200C\u0634\u062F\u0647 \u067E\u06CC\u0627\u0645\u06A9 \u0634\u0648\u062F."),
                React.createElement("button", { className: "btn p", style: { width: "100%" }, onClick: sendCode }, "\u0627\u0631\u0633\u0627\u0644 \u06A9\u062F \u0628\u0627\u0632\u06CC\u0627\u0628\u06CC"),
                React.createElement("p", { style: { textAlign: "center", marginTop: 10 } },
                    React.createElement("a", { style: { fontSize: 12, color: "var(--muted)", cursor: "pointer" }, onClick: () => setMode("login") }, "\u0628\u0627\u0632\u06AF\u0634\u062A \u0628\u0647 \u0648\u0631\u0648\u062F"))),
            mode === "reset" && React.createElement(React.Fragment, null,
                React.createElement("input", { className: "input", dir: "ltr", placeholder: "\u06A9\u062F \u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u067E\u06CC\u0627\u0645\u06A9\u200C\u0634\u062F\u0647", value: code, onChange: e => setCode(e.target.value), style: { marginBottom: 10 } }),
                React.createElement("input", { className: "input", type: "password", placeholder: "\u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u062C\u062F\u06CC\u062F", value: np, onChange: e => setNp(e.target.value) }),
                React.createElement("button", { className: "btn p", style: { width: "100%", marginTop: 14 }, onClick: doReset }, "\u062A\u063A\u06CC\u06CC\u0631 \u0631\u0645\u0632"),
                React.createElement("p", { style: { textAlign: "center", marginTop: 10 } },
                    React.createElement("a", { style: { fontSize: 12, color: "var(--muted)", cursor: "pointer" }, onClick: () => setMode("login") }, "\u0628\u0627\u0632\u06AF\u0634\u062A \u0628\u0647 \u0648\u0631\u0648\u062F"))),
            info && React.createElement("p", { style: { color: "var(--ok)", fontSize: 12, marginTop: 8 } }, info),
            err && React.createElement("p", { style: { color: "var(--danger)", fontSize: 12, marginTop: 8 } }, err))));
}
function App() {
    const [me, setMe] = useState(null);
    const [v, setV] = useState("dashboard");
    const [allowed, setAllowed] = useState(null);
    const [drawer, setDrawer] = useState(false);
    const [brand, setBrand] = useState({});
    const [schoolServiceAllowed, setSchoolServiceAllowed] = useState(false);
    const [openSections, setOpenSections] = useState({ "داشبورد و پایش": true, "عملیات میدانی": true, "تاکسی و تاکسیران": false, "گزارش‌ها": false, "منابع انسانی": false, "ارتباطات": false, "مدیریت سامانه": false });
    useEffect(() => { db.publicSettings().then(s => { const b = { title: s.site_title || s.org_title || "خطیار", logo: s.site_logo || s.org_logo || "" }; setBrand(b); document.title = b.title; window.__brandLogo = b.logo; }).catch(() => { }); }, []);
    useEffect(() => { if (me && me.is_admin) {
        db.settings().then(s => { const all = s.role_perms || {}; const has = Object.prototype.hasOwnProperty.call(all, String(me.role_id)) || Object.prototype.hasOwnProperty.call(all, me.role_id); const rp = all[me.role_id]; setAllowed(has && Array.isArray(rp) ? rp : null); const b = { title: s.site_title || s.org_title || "خطیار", logo: s.site_logo || s.org_logo || "" }; setBrand(b); document.title = b.title; window.__brandLogo = b.logo; }).catch(() => setAllowed(null));
    } }, [me]);
    useEffect(() => { if (!me || !me.is_admin) {
        setSchoolServiceAllowed(false);
        return;
    } let alive = true; GET("/school-service/access").then(a => { if (alive)
        setSchoolServiceAllowed((a === null || a === void 0 ? void 0 : a.allowed) === true); }).catch(() => { if (alive)
        setSchoolServiceAllowed(false); }); return () => { alive = false; }; }, [me]);
    if (!me)
        return React.createElement(Login, { onLogin: setMe, brand: brand });
    if (!me.is_admin)
        return (React.createElement("div", { style: { minHeight: "100vh", display: "grid", placeItems: "center", textAlign: "center", padding: 24 } },
            React.createElement("div", null,
                React.createElement("h2", { style: { color: "var(--danger)" } }, "\u062F\u0633\u062A\u0631\u0633\u06CC \u0645\u062F\u06CC\u0631\u06CC\u062A\u06CC \u0646\u062F\u0627\u0631\u06CC\u062F"),
                React.createElement("p", { style: { color: "var(--muted)", maxWidth: 430, lineHeight: 2, marginTop: 8 } }, "\u0648\u0631\u0648\u062F \u0628\u0647 \u0633\u0627\u0645\u0627\u0646\u0647 \u0645\u062F\u06CC\u0631\u06CC\u062A \u0648 \u0646\u0638\u0627\u0631\u062A \u0628\u0631 \u062E\u0637\u0648\u0637 \u0648 \u0646\u06CC\u0631\u0648\u0647\u0627\u06CC \u0627\u062C\u0631\u0627\u06CC\u06CC \u062A\u0627\u06A9\u0633\u06CC\u0631\u0627\u0646\u06CC \u062A\u0646\u0647\u0627 \u0628\u0631\u0627\u06CC \u0646\u06CC\u0631\u0648\u06CC \u0627\u062F\u0627\u0631\u06CC\u060C \u0646\u06CC\u0631\u0648\u06CC \u0627\u062F\u0627\u0631\u06CC \u0627\u0631\u0634\u062F\u060C \u0631\u06CC\u06CC\u0633 \u0627\u062F\u0627\u0631\u0647 \u0628\u0627\u0632\u0631\u0633\u06CC \u0648 \u0645\u062F\u06CC\u0631 \u06A9\u0644 \u0645\u062C\u0627\u0632 \u0627\u0633\u062A. \u0628\u0631\u0627\u06CC \u06A9\u0627\u0631\u0647\u0627\u06CC \u0645\u06CC\u062F\u0627\u0646\u06CC \u0627\u0632 \u0627\u067E \u0645\u0648\u0628\u0627\u06CC\u0644/\u0648\u0628\u200C\u0627\u067E \u0627\u0633\u062A\u0641\u0627\u062F\u0647 \u06A9\u0646\u06CC\u062F."),
                React.createElement("button", { className: "btn p", style: { marginTop: 16 }, onClick: () => { localStorage.removeItem("token"); setMe(null); } }, "\u062E\u0631\u0648\u062C"))));
    const CORE_VIEWS = ["dashboard", "driverservicereport"];
    const vk = (!allowed || allowed.includes(v) || CORE_VIEWS.includes(v)) ? v : "dashboard";
    const View = VIEWS[vk].c;
    window.__navigateTo = (k) => { setV(k); setDrawer(false); };
    const SECTIONS = [
        ["داشبورد و پایش", ["dashboard", "reportscenter", "health", "map", "present", "presentchart"]],
        ["عملیات میدانی", ["missiondashboard", "citydashboard", "missiontemplates", "scoreengine", "officials", "presence", "attendance", "companyrequests", "outages", "covertselfies"]],
        ["تاکسی و تاکسیران", ["drivers", "driverservicereport", "tempdrivers", "platetraining", "lines", "zones", "bills"]],
        ["گزارش‌ها", ["reports", "report", "perfreport", "attreport", "useract"]],
        ["منابع انسانی", ["shifts", "workpolicy", "requests", "salaryslips", "commitments", "welfare", "cultural", "vehicleassets", "vehiclechecklist"]],
        ["ارتباطات", ["messages", "sms", "smslog", "messengercenter", "radiocenter"]],
        ["مدیریت سامانه", ["users", "org", "forms", "config", "customfields", "inventory", "excel", "appitems", "cronstatus", "activesessions", "logs", "settings"]],
    ];
    const CORE = ["dashboard", "driverservicereport"];
    const MENU_ICONS = {
        dashboard: 'dashboard-home', reportscenter: 'reports-folder', health: 'system-health', map: 'map-marker', present: 'present-group', presentchart: 'presence-chart',
        missiondashboard: 'performance-gauge', citydashboard: 'city-map', missiontemplates: 'dashboard-layout', scoreengine: 'live-chart',
        officials: 'official-badge', presence: 'self-checkin', attendance: 'attendance-register', companyrequests: 'company-envelope', outages: 'service-outage', covertselfies: 'covert-camera',
        drivers: 'driver-id', driverservicereport: 'driver-service-chart', tempdrivers: 'temporary-driver-clock', lines: 'route-line', zones: 'zone-grid', bills: 'billing-receipt', platetraining: 'search-taxi',
        reports: 'report-card', report: 'report-send', perfreport: 'checked-user-male', attreport: 'attendance-calendar', useract: 'user-activity',
        shifts: 'shift-cycle', workpolicy: 'work-policy', requests: 'request-form', salaryslips: 'salary-slip', commitments: 'commitment-sign', welfare: 'welfare-gift', cultural: 'cultural-book',
        messages: 'messages-mail', sms: 'sms-phone', smslog: 'sms-history', messengercenter: 'messenger-bot', radiocenter: 'radio-tower', users: 'users-admin', org: 'organization-tree', forms: 'forms-pen',
        config: 'system-config', customfields: 'custom-fields', inventory: 'request-box', excel: 'excel-upload', appitems: 'app-menu', cronstatus: 'activity-wave', activesessions: 'security-lock', logs: 'audit-logs', settings: 'settings-gears',
        vehicleassets: 'operation-tools', vehiclechecklist: 'checklist', schoolservice: 'checklist'
    };
    const can = (k) => k === "schoolservice" ? (schoolServiceAllowed || (me === null || me === void 0 ? void 0 : me.is_admin) === true) : (!allowed || allowed.includes(k) || CORE.includes(k));
    const closeOnPick = (k) => { setV(k); setDrawer(false); };
    return (React.createElement("div", { className: "layout" + (drawer ? " drawer-open" : "") },
        React.createElement("div", { className: "scrim", onClick: () => setDrawer(false) }),
        React.createElement("aside", { className: "side" },
            React.createElement("div", { className: "brand" },
                brand.logo ? React.createElement("img", { src: brand.logo, style: { width: 38, height: 38, borderRadius: 10, objectFit: "contain", background: "#fff", padding: 3 } }) : React.createElement("img", { src: "/brand-khatyar.png", style: { width: 38, height: 38, borderRadius: 19, objectFit: "cover" } }),
                React.createElement("span", null, brand.title || "خطیار")),
            React.createElement("nav", { className: "nav", style: { flex: 1 } },
                React.createElement("button", { "data-school-service": "canonical", className: "navitem " + (v === "schoolservice" ? "on" : ""), style: { display: "flex", visibility: "visible", opacity: 1, position: "relative", zIndex: 2, order: -9999, flex: "0 0 54px", width: "100%", minHeight: 54 }, onClick: () => closeOnPick("schoolservice") },
                    React.createElement("span", { className: "ic" }, I8(MENU_ICONS.schoolservice)),
                    React.createElement("span", { className: "navlabel" }, "\u0633\u0631\u0648\u06CC\u0633 \u0645\u062F\u0627\u0631\u0633")),
                SECTIONS.map(([title, keys]) => {
                    const ks = keys.filter(k => VIEWS[k] && can(k));
                    if (!ks.length)
                        return null;
                    const open = !!openSections[title];
                    return (React.createElement("div", { key: title, className: "navsec" + (open ? " open" : "") },
                        React.createElement("button", { className: "navsec-head", onClick: () => setOpenSections(cur => ({ ...cur, [title]: !cur[title] })), "aria-expanded": open },
                            React.createElement("span", null, title),
                            React.createElement("span", { className: "nav-chevron" }, "\u2039")),
                        React.createElement("div", { className: "navsec-body", style: { maxHeight: open ? `${ks.length * 60}px` : '0px', opacity: open ? 1 : 0 } }, ks.map(k => React.createElement("button", { key: k, className: "navitem " + (v === k ? "on" : ""), onClick: () => closeOnPick(k) },
                            React.createElement("span", { className: "ic" }, I8(MENU_ICONS[k])),
                            React.createElement("span", { className: "navlabel" }, VIEWS[k].t))))));
                }),
                React.createElement("button", { className: "navitem logout-item", onClick: () => { localStorage.removeItem("token"); setMe(null); } },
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
                React.createElement("button", { className: "burger", onClick: () => setDrawer(d => !d) }, "\u2630"),
                React.createElement("h2", null, VIEWS[vk].t),
                React.createElement("div", { className: "who" },
                    React.createElement("span", null,
                        me.name,
                        " \u2014 ",
                        me.role,
                        me.rank_stars ? " · " + "★".repeat(Math.max(0, Math.min(5, +me.rank_stars))) : ""),
                    React.createElement("div", { className: "av" }, (me.name || "؟")[0]))),
            React.createElement(View, null))));
}
const PANEL_BUILD_VERSION = "1.5.4";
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
        root.innerHTML = '<div style="min-height:100vh;display:grid;place-items:center;text-align:center;padding:24px;font-family:Vazirmatn"><div><h2 style="color:#e23b54">اتصال به سرور برقرار نشد</h2><p style="color:#6b7890;max-width:420px;line-height:2">این پنل باید از آدرس سرور باز شود (مثل https://app.yousefipour.ir/). لطفاً آدرس <b>/api/health</b> را بررسی کنید و مطمئن شوید نصب کامل شده است.</p></div></div>';
        return;
    }
    await khEnsureFreshBuild();
    console.log("PANEL BUILD: 1.5.4 (school-service-final-inline-map)");
    ReactDOM.createRoot(root).render(React.createElement(App, null));
})();
