const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '../tools/panel_source.jsx'), 'utf8');
const bundle = fs.readFileSync(path.join(__dirname, '../app/assets/panel.bundle.js'), 'utf8');
for (const [label, text] of [['source', source], ['bundle', bundle]]) {
  assert.ok(text.includes('role_access'), `${label} persists detailed role access`);
  assert.ok(text.includes('canEdit'), `${label} passes read-only state into attendance editing controls`);
}
assert.ok(source.includes('ویرایش و تغییرات'), 'source exposes item edit access');
assert.ok(source.includes('تب‌های گزارش تردد پرسنل'), 'source exposes attendance sub-tabs');
const report = source.slice(source.indexOf('function AttendanceReport(props)'), source.indexOf('function MonthlyMetricDetails', source.indexOf('function AttendanceReport(props)')));
assert.match(report, /allTabs\.filter\(\(\[key\]\)=>canViewTab\(key\)\)/, 'denied attendance tabs are hidden');
assert.match(report, /canEditTab\('daily'\)/, 'attendance edit actions use their specific grant');
console.log('PASS role access UI: item view/edit, attendance tab visibility and read-only state');
