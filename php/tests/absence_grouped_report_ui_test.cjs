const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('php/tools/panel_source.jsx','utf8');
const bundle=fs.readFileSync('php/app/assets/panel.bundle.js','utf8');
for(const code of [source,bundle]){
 const start=code.indexOf('function GroupedAbsenceReport(');
 const end=code.indexOf('function AttendanceReport(props)',start);
 assert(start>=0&&end>start);
 const component=code.slice(start,end);
 new vm.Script(component);
 for(const token of ["'absence_grouped'","'incomplete_grouped'","finding_reasons","aria-expanded","AttendanceDailyReport","initialDetailDate","result.stats","page_size","ag-mobile-results","ag-person-card","data-label","ag-person-detail-toggle","@media(max-width:900px)"]) {
   assert(component.replace(/\s+/g,'').includes(token.replace(/\s+/g,'')),token);
 }
 assert(component.replace(/\s+/g,'').includes('detailOnly:true'),'grouped rows open attendance detail-only mode');
 assert(component.includes('onDetailClose'),'grouped detail modal close callback');
 const attendanceStart=code.indexOf('function AttendanceDailyReport(');
 const attendanceEnd=code.indexOf('function AttendanceConversionModal(',attendanceStart);
 assert(attendanceStart>=0&&attendanceEnd>attendanceStart,'attendance daily report component bounds');
 const attendance=code.slice(attendanceStart,attendanceEnd);
 for(const token of ['detailOnly','detailDateMissing','closeOpenDay','attendance-detail-overlay','attendance-detail-dialog'])assert(attendance.includes(token),token);
 assert(attendance.includes('!detailOnly'),'detail-only mode omits generic attendance report controls');
}
new vm.Script(bundle);
console.log('PASS grouped absence component and bundle syntax and contracts');
