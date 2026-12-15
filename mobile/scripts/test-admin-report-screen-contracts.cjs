const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = p => fs.readFileSync(path.resolve(__dirname, '..', p), 'utf8');
const root = path.resolve(__dirname, '../..');
const routes = fs.readFileSync(path.join(root, 'php/lib/routes.php'), 'utf8');
const dashboard = read('src/screens/DashboardScreen.js');
const app = read('App.js');
const reports = read('src/screens/ReportListsScreens.js');
const lines = read('src/screens/MyAllowedLinesScreen.js');
const checkin = read('src/screens/CheckInScreen.js');

const expiry = routes.slice(routes.indexOf("function _my_expiring_validity_status("), routes.indexOf("route('GET', '/api/admin/presence'"));
assert.ok(expiry.includes("$_GET['include_missing']"), 'expiry endpoint must support including missing/invalid validity dates');
for (const label of ['فاقد اعتبار', 'تاریخ نامعتبر', 'منقضی', 'رو به انقضا']) assert.ok(expiry.includes(label), `expiry endpoint must classify ${label}`);
assert.ok(expiry.includes('COALESCE(v.beneficiary_national_id,v.owner_national_id)'), 'vehicle validity must link to the beneficiary or owner driver');
for (const type of ['insurance', 'inspection', 'taxi', 'oplic']) assert.ok(reports.includes(`/my/expiring?type=${type}&include_missing=1`), `${type} validity must be included in the unified screen`);
for (const label of ['بیمه', 'معاینه فنی', 'بهره‌برداری', 'پروانه تاکسیرانی']) assert.ok(reports.includes(label), `unified validity filters must expose ${label}`);
assert.ok(reports.includes('r.validity_status'), 'result cards must show the validity state');
assert.ok(reports.includes("navigation.navigate('Driver'"), 'validity results must open the driver profile');
assert.equal((dashboard.match(/اعتبار تاکسیرانان و ناوگان/g) || []).length, 1, 'dashboard must show one combined validity menu item');
assert.ok(dashboard.includes("['ExpInsurance','ExpTaxi','ExpOplic'].some(item => allowed.includes(item))"), 'existing role permissions must continue to reach the combined screen');
assert.ok(app.includes("['ExpInsurance','ExpTaxi','ExpOplic'].some(item=>access?.includes(item))"), 'screen-level authorization must accept prior validity permissions');

const members = routes.slice(routes.indexOf("route('GET','/api/my/lines/{id}/members'"), routes.indexOf("route('GET', '/api/my/reports'"));
assert.ok(members.includes('d.id driver_id') && members.includes('d.national_id'), 'fleet and helper member responses must expose a driver profile key');
assert.ok(lines.includes("import TaxiPlate,{parseTaxiPlate}"), 'Iranian vehicle plates must use the shared plate renderer');
assert.ok(lines.includes('navigation.navigate(\'Driver\''), 'line members must open the driver profile');
assert.ok(lines.includes('onPress={()=>openDriver(row)}'), 'fleet plate and member names must be actionable');

assert.ok(reports.includes('<CachedImage source={source} style={tm.avatarImage}'), 'subordinate thumbnails must use authenticated persistent image loading');
assert.ok(reports.includes('<CachedImage source={photoPreview.source}'), 'expanded subordinate photos must also use authenticated persistent image loading');
assert.ok(checkin.includes('Location.getLastKnownPositionAsync({maxAge:60000,requiredAccuracy:150})'), 'check-in map should use a recent fix before a slow fresh GPS request');
assert.ok(checkin.includes('samples:1,timeoutMs:7000,desiredAccuracy:20,maxAccuracy:120'), 'check-in should make one bounded precise GPS attempt');
assert.ok(!checkin.includes('mapWebRef.current?.reload()'), 'location refresh must not reload the live map WebView');
assert.ok(!checkin.includes('var BOUNDS={minLat:36.15'), 'map panning must not be clamped to Mashhad coordinates');
assert.ok(checkin.includes("fences[0] ? (fences[0].t==='c'"), 'no-fix map center must prefer an authorized geofence before the city fallback');
assert.ok(checkin.includes('mapBootstrapKey') && checkin.includes('mapBootstrapPointRef.current=fallbackMapPoint'), 'the initial authorized map center must be embedded once the first config loads');
console.log('PASS unified validity, line profiles, protected team photos and stable check-in map contracts');
