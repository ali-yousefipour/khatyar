const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('php/tools/panel_source.jsx','utf8');
const bundle=fs.readFileSync('php/app/assets/panel.bundle.js','utf8');
const panelCss=fs.readFileSync('php/app/assets/panel.bundle.css','utf8');
const panelHtml=fs.readFileSync('php/app/panel.html','utf8');
const deployWorkflow=fs.readFileSync('.github/workflows/deploy-php.yml','utf8');
const punchCardRule=panelCss.indexOf('.attendance-detail-dialog .attendance-punch-table tbody tr{display:grid;');
const responsiveDetailStart=panelCss.lastIndexOf('@media(max-width:900px){',punchCardRule);
assert(responsiveDetailStart>=0,'attendance details use card layout on narrow desktop and tablet viewports');
const responsiveDetailEnd=panelCss.indexOf('\n}',punchCardRule);
assert(responsiveDetailEnd>responsiveDetailStart,'responsive attendance detail styles have a complete media block');
const responsiveDetailCss=panelCss.slice(responsiveDetailStart,responsiveDetailEnd);
for(const token of ['.attendance-detail-dialog{width:min(100%,calc(100vw - 12px))!important;max-width:min(100%,calc(100vw - 12px))!important;','.attendance-detail-dialog .attendance-punch-table tbody tr{display:grid;','.attendance-detail-dialog .attendance-punch-table tbody td:nth-child(4)::before{content:"دستگاه"}'])assert(responsiveDetailCss.includes(token),token);
assert(panelHtml.includes('assets/panel.bundle.css?v=20261218.attendance-detail-wizard1'),'attendance detail CSS cache key is refreshed');
assert(panelHtml.includes('assets/panel.bundle.js?v=20261218.attendance-reports-renderfix1'),'attendance report UI uses a refreshed panel bundle');
assert(deployWorkflow.includes('app/assets/panel.bundle.js app/assets/panel.bundle.css app/assets/khatyar-emerald-system.css'),'attendance detail CSS is included in critical production reconciliation');
assert(deployWorkflow.includes('for rel in app/landing.html app/panel.html app/assets/panel.bundle.js app/assets/panel.bundle.css'),'public deployment verification downloads and compares panel CSS');
for(const code of [source,bundle]){
 const start=code.indexOf('function GroupedAbsenceReport(');
 const end=code.indexOf('function AttendanceReport(props)',start);
 assert(start>=0&&end>start);
 const component=code.slice(start,end);
 new vm.Script(component);
 const dateTextDeclaration=component.search(/\b(?:const|let|var)\s+dateText\s*=/);
 const collapsedFilterDeclaration=component.search(/\bconst\s+collapsedFilterChips\s*=/);
 assert(dateTextDeclaration>=0&&collapsedFilterDeclaration>=0&&dateTextDeclaration<collapsedFilterDeclaration,'date formatter is initialized before collapsed filter chips render');
 for(const token of ["'absence_grouped'","'incomplete_grouped'","finding_reasons","aria-expanded","AttendanceDailyReport","initialDetailDate","result.stats","page_size","ag-mobile-results","ag-person-card","data-label","ag-person-detail-toggle","@media(max-width:900px)"]) {
   assert(component.replace(/\s+/g,'').includes(token.replace(/\s+/g,'')),token);
 }
 for(const token of ['گام‌های پیشنهادی بررسی','پیشروی در فهرست روزهای دارای مغایرت','پیشروی در فهرست نقص‌های تردد','نمایش جمع‌بندی','به انتهای فهرست رسیدید','wizard.totalCases','aria-label'])assert(component.includes(token),token);
 for(const reason of ['خروج ثبت نشده','تردد تکراری','عدم انطباق با شیفت','تأخیر در ورود','تعجیل در خروج'])assert(new RegExp("'"+reason+"'\\s*:").test(component),`wizard guidance for ${reason}`);
  const exportStart=component.search(/\bconst\s+download\s*=\s*async\s*\(\s*\)\s*=>/);
  const exportEnd=component.indexOf('const shortcut',exportStart);
  assert(exportStart>=0&&exportEnd>exportStart,'grouped report export handler bounds');
  const exportHandler=component.slice(exportStart,exportEnd),compactComponent=component.replace(/\s+/g,'');
  assert(exportHandler.includes('setPreparedDownload(prepared)'),'successful export remains available as a visible download link');
  assert(!/\ba\s*\.\s*click\s*\(/.test(exportHandler),'file download waits for a real user click after async generation');
  assert(compactComponent.includes('href:preparedDownload.url')&&compactComponent.includes('download:preparedDownload.filename'),'prepared XLSX is exposed through a browser-download anchor');
  assert(component.includes('فایل اکسل آماده است؛ برای شروع دانلود، دکمهٔ زیر را بزنید.'),'ready state explains the follow-up download action');
  assert(compactComponent.includes('clearPreparedDownload();setFilters(old=>({...old,...patch}))'),'filter changes invalidate a prepared export');
  assert(compactComponent.includes('URL.revokeObjectURL(prepared.url)'),'prepared export object URL is released when replaced or unmounted');
 const wizardStart=component.search(/\b(?:const|var)\s+wizardItemsFor\s*=/),wizardEnd=component.search(/\b(?:const|var)\s+locked\s*=/);
 assert(wizardStart>=0&&wizardEnd>wizardStart,'guided wizard code bounds');
 const wizard=component.slice(wizardStart,wizardEnd);
 assert(wizard.includes('/admin/shift-report/range?')&&wizard.includes('query(page)')&&wizard.includes('GET('),'wizard follows the applied report filters');
 assert(!/\bSEND\s*\(\s*['"]POST/.test(wizard),'wizard does not write or resolve attendance automatically');
 assert(component.replace(/\s+/g,'').includes('detailOnly:true'),'grouped rows open attendance detail-only mode');
 assert(component.includes('onDetailClose'),'grouped detail modal close callback');
 const attendanceStart=code.indexOf('function AttendanceDailyReport(');
 const attendanceEnd=code.indexOf('function AttendanceConversionModal(',attendanceStart);
 assert(attendanceStart>=0&&attendanceEnd>attendanceStart,'attendance daily report component bounds');
 const attendance=code.slice(attendanceStart,attendanceEnd);
 for(const token of ['detailOnly','detailDateMissing','closeOpenDay','attendance-detail-overlay','attendance-detail-dialog'])assert(attendance.includes(token),token);
 assert(attendance.includes('!detailOnly'),'detail-only mode omits generic attendance report controls');
 assert(attendance.includes('filtersOpen'),'daily attendance filters can be collapsed');
 assert(attendance.includes('personnelCode.includes(nameQuery)'),'daily personnel search matches personnel codes');
 const vehicleStart=code.indexOf('function VehicleDutyReport('),vehicleEnd=code.indexOf('function AttendanceFindingsReport(',vehicleStart);
 assert(vehicleStart>=0&&vehicleEnd>vehicleStart,'vehicle and motorcycle report component bounds');
 const vehicle=code.slice(vehicleStart,vehicleEnd);
 for(const token of ['visibleRows','vehicle-duty-mobile-results','vehicle-duty-desktop-results','vehicle-duty-filter-summary','vehicle-duty-filter-footnote','vehicle-duty-summary','data.totals','aria-expanded'])assert(vehicle.includes(token),token);
 assert(vehicle.includes('visibleRows.map'),'vehicle search is applied to displayed results');
 const reportStart=code.indexOf('function AttendanceReport(props)'),reportEnd=code.indexOf('function MonthlyMetricDetails(',reportStart);
 assert(reportStart>=0&&reportEnd>reportStart,'attendance report tabs component bounds');
 const reportTabs=code.slice(reportStart,reportEnd);
 for(const token of ["'daily'","'incomplete'","'absent'","'vehicle'",'aria-selected','ArrowLeft','ArrowRight','attendance-report-workspace'])assert(reportTabs.includes(token),token);
 if(code===source){
   for(const token of ['گزارش تردد','ترددهای ناقص','گزارش‌گیری غایبین','گزارش محاسبه خودرویی و موتوری','role="tablist"','role="tabpanel"'])assert(reportTabs.includes(token),token);
   assert(reportTabs.includes('hidden={tab!==key}'),'inactive report tabs are hidden accessibly');
 }else{
   assert(reportTabs.includes('role: "tablist"')&&reportTabs.includes('role: "tabpanel"'),'compiled report tabs retain accessible roles');
   assert(reportTabs.includes('hidden: tab !== key'),'compiled inactive report tabs are hidden');
 }
 assert(reportTabs.includes('@media(max-width:600px)'),'attendance tabs and report filters have mobile layouts');
 for(const token of ['.attendance-report-workspace .attendance-report-filter-card,.attendance-report-workspace .vehicle-duty-filter-panel{display:block;','.attendance-report-workspace .vehicle-duty-intro{display:block;','.attendance-report-workspace .vehicle-duty-results{display:block;','flex-direction:row','white-space:nowrap'])assert(reportTabs.includes(token),token);
}
new vm.Script(bundle);
console.log('PASS grouped absence component and bundle syntax and contracts');
