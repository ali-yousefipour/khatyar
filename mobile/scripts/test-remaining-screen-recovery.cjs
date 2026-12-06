const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.resolve(__dirname, '../src/screens', name), 'utf8');

const gate = read('CompanyRequestsDriverGateScreen.js');
const request = read('CompanyRequestsScreen.js');
assert.doesNotMatch(gate, /global\.fetch\s*=/, 'Driver selection must not monkey-patch all network requests');
assert.match(gate, /selectedDriver=\{driver\}/, 'Selected driver must be passed directly');
assert.match(request, /driver_id:Number\(selectedDriver\.id\)/, 'Company request must include the chosen driver explicitly');

const checklist = read('ChecklistScreen.js');
assert.match(checklist, /const loadTemplate=/, 'Checklist must support retry');
assert.match(checklist, /loadError\?/, 'Checklist must distinguish a failed template fetch from loading');
assert.match(checklist, /if\(!compressed\?\.startsWith\('data:image\/jpeg;base64,'\)\)throw Error\('پردازش تصویر ناموفق بود/, 'Checklist photo compression failure must be reported');
assert.match(checklist, /catch\(e\)\{if\(current\(\)\)setPhotoError/, 'Checklist camera and compression errors must be reported');
assert.match(checklist, /accessibilityRole="alert"[\s\S]*?\{photoError\}/, 'Checklist errors are visible and accessible');

const station = read('StationCaptureV5Screen.js');
assert.doesNotMatch(station, /permItems==null\?true/, 'Missing station permissions cannot be treated as all-access');
assert.match(station, /queueIfOffline:false/, 'Station permission must come from live server');
assert.match(station, /if\(loadError\)return/, 'Failed station setup needs a recoverable error screen');

assert.match(station,/const saveInFlight=useRef\(false\)/,'station save must use synchronous in-flight guard');
assert.match(station,/queueIfOffline:false,body:\{station_id:editId\|\|0/,'station save cannot be replayed from generic offline queue');
const list = read('ListScreens.js');
assert.match(list, /function useRemoteRows\(path\)/, 'Historical lists need a common error/retry mechanism');
assert.equal((list.match(/onRetry=\{retry\}/g) || []).length, 5, 'All five history pages must expose retry');

for (const page of ['AppLockSettingsScreen.js', 'RoleDashboardScreen.js', 'ReportsScreen.js', 'CulturalScreen.js']) {
  assert.match(read(page), /تلاش دوباره/, `${page} needs a recoverable error state`);
}
assert.match(read('SetupScreen.js'), /AbortController/, 'Server setup must time out');
console.log('PASS remaining Android UI: driver binding, checklist, station access and error recovery');

// Run the actual handler: its guard now validates the complete form, not the current step.
const start=station.indexOf(' const save=async()=>'),end=station.indexOf('\n',start);
assert.ok(start>0&&end>start);
const makeSave=new Function('ctx','with(ctx){'+station.slice(start,end)+';return save;}');
(async()=>{
  let finish,calls=0;
  const alerts=[],states=[];
  const ctx={saveInFlight:{current:false},photoLock:{current:false},gpsLock:{current:false},allowed:true,
    validPosition:()=>true,gps:{latitude:36.3,longitude:59.6,accuracy:10,method:'gps'},MAX_ACCURACY:20,
    line:{id:7,code:'7'},signs:[{type_id:1,newPhoto:'fixture'}],photo:'fixture',existingPhoto:null,address:'address',
    life:{current:1},editId:9,editing:true,setSaving:v=>states.push(v),Alert:{alert:(...a)=>alerts.push(a)},
    navigation:{goBack:()=>{}},request:()=>{calls++;return new Promise(r=>finish=r);}};
  const save=makeSave(ctx),first=save();await save();assert.equal(calls,1,'double tap must not resubmit');
  finish({ok:true,line_code:'7'});await first;assert.equal(ctx.saveInFlight.current,false);assert.deepEqual(states,[true,false]);
  ctx.request=async()=>{throw Error('offline');};await save();assert.equal(ctx.saveInFlight.current,false,'failure unlocks save');
  assert.equal(alerts.at(-1)[0],'خطا');
  const count=alerts.length;ctx.request=()=>new Promise(r=>finish=r);const late=save();ctx.life.current++;
  finish({ok:true});await late;assert.equal(alerts.length,count,'unmounted page must not report late success');
  assert.equal(ctx.saveInFlight.current,false);
  for(const key of ['photoLock','gpsLock']){ctx[key].current=true;let sent=false;ctx.request=async()=>{sent=true;};await save();assert.equal(sent,false);ctx[key].current=false;}
  ctx.allowed=false;ctx.request=async()=>{throw Error('must not send');};await save();assert.equal(alerts.at(-1)[0],'اطلاعات ناقص');
  console.log('PASS station save runtime: repeated taps, failure, unmount and competing operations');
})().catch(error=>{console.error(error);process.exitCode=1;});
