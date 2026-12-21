const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawnSync}=require('node:child_process');
const root=path.join(__dirname,'..'),native=path.join(root,'plugins','khatyar-radio-native');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'khatyar-smart-'));
try{
 const compile=spawnSync('java',['com.sun.tools.javac.Main','-d',temp,path.join(native,'SmartPresenceEngine.java'),path.join(__dirname,'fixtures','SmartPresenceEngineTest.java')],{encoding:'utf8'});
 assert.equal(compile.status,0,compile.stderr||compile.error?.message);
 const run=spawnSync('java',['-cp',temp,'ir.mashhad.taxicontrol.radio.SmartPresenceEngineTest'],{encoding:'utf8'});assert.equal(run.status,0,run.stderr||run.error?.message);console.log(run.stdout.trim());
}finally{fs.rmSync(temp,{recursive:true,force:true});}
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const service=read('plugins/khatyar-radio-native/SmartPresenceMonitorService.java'),bridge=read('src/smartPresence.js'),gate=read('src/PresenceGate.js'),checkin=read('src/screens/CheckInScreen.js'),auth=read('src/auth.js');
assert.match(service,/isProviderEnabled\(LocationManager.GPS_PROVIDER\)/);
assert.match(service,/SystemClock.elapsedRealtime\(\)/);
assert.match(service,/startForeground\(SERVICE_ID/);
assert.match(service,/write\(this,s\); \/\/ durable BEFORE alert/);
assert.doesNotMatch(service,/https?:\/\/|HttpURLConnection|OkHttp|ConnectivityManager/);
assert.doesNotMatch(bridge,/\brequest\(|\bfetch\(/);
assert.match(bridge,/localAttendanceSession\(uid\)/);
assert.match(checkin,/await AsyncStorage.removeItem\(LOCAL_OPEN_KEY\);await stopSmartPresence\(uid\)/);
assert.match(auth,/await stopSmartPresence\(\)/);
assert.match(gate,/cfg.smart_enabled&&supportsSmartPresence\(\)/);
assert.match(gate,/acknowledgeSmartPresence\(userId,requestId,true\)/);
assert.match(read('plugins/withKhatyarRadio.js'),/SmartPresenceMonitorService.java/);
console.log('PASS smart integration contract: independent of network, lifecycle, local persistence, native alerts, checkout/logout cleanup');

assert.match(read('plugins/withKhatyarRadio.js'),/android\.intent\.action\.BOOT_COMPLETED/);
const vm=require('node:vm');
(async()=>{
  const saved=new Map(),events=[];
  let now=1797741000000,session={start:now},policy={enabled:true,assigned:true,smart_enabled:true,checks_per_shift:3,window_minutes:3,smart_idle_minutes:30,alarm:true};
  let state={},nativeOwner=0;
  const date=class extends Date {static now(){return now;}};
  const AsyncStorage={getItem:async k=>saved.get(k)||null,setItem:async(k,v)=>saved.set(k,v)};
  let owner=7;
  saved.set('attendance_checkin_config_v1:7',JSON.stringify({lines:[{geofences:[{center_lat:36.3,center_lng:59.5,radius_m:100},{polygon:[[36,59],[36.01,59],[36.01,59.01]]},{radius_m:100}]}]}));
  saved.set('app_config_v1',JSON.stringify({checkin_error_radius_m:20}));
  const bridge={
    readSmartPresence:async uid=>JSON.stringify(uid===nativeOwner?state:{}),
    configureSmartPresence:async raw=>{const cfg=JSON.parse(raw);events.push(['configure',cfg]);nativeOwner=cfg.user_id;state={...cfg,enabled:true,active:null};return JSON.stringify(state);},
    stopSmartPresence:async uid=>{events.push(['stop',uid]);if(uid===nativeOwner||uid===0)state.enabled=false;return JSON.stringify(state);},
    smartPresenceActivity:uid=>events.push(['activity',uid]),
    acknowledgeSmartPresence:(uid,id,done)=>events.push(['ack',uid,id,done])
  };
  const scheduleKey='local-plan',ctx=vm.createContext({
    NativeModules:{KhatyarRadio:bridge},Platform:{OS:'android'},AppState:{currentState:'active'},AsyncStorage,
    localPresenceCompletions:async()=>({}),
    localAttendanceSession:async uid=>uid===owner?session:null,
    cachedPresencePolicy:async uid=>uid===owner?policy:null,
    PRESENCE_LOCAL_SCHEDULE_KEY:scheduleKey,
    ensureLocalRandomSchedule:async(uid,open,window,target,smart)=>{assert.equal(smart,true);const items=[{ts:Math.floor(open.start/1000)+120,slot:'10:00',request_id:'local_7_slot',window_minutes:window}];saved.set(scheduleKey,JSON.stringify({user_id:uid,attendance_id:String(Math.floor(open.start/1000)),items,smart_mode:true}));return {items};},
    Date:date,console
  });
  vm.runInContext(read('src/smartPresence.js').replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'')+'\nthis.api={syncSmartPresence,stopSmartPresence,noteSmartPresenceActivity,acknowledgeSmartPresence};',ctx);
  const api=ctx.api,first=await api.syncSmartPresence(7);
  assert.equal(first.enabled,true);assert.equal(first.target_count,3);assert.equal(first.fences.length,2);assert.equal(first.tolerance,20);
  assert.equal(events.filter(x=>x[0]==='configure').length,1);
  await api.syncSmartPresence(7);assert.equal(events.filter(x=>x[0]==='configure').length,1,'same open session is not duplicated');
  api.noteSmartPresenceActivity(7);api.noteSmartPresenceActivity(7);assert.equal(events.filter(x=>x[0]==='activity').length,1);
  now+=15000;api.noteSmartPresenceActivity(7);assert.equal(events.filter(x=>x[0]==='activity').length,2);
  await api.syncSmartPresence(8);assert.equal(state.enabled,true,'other account cannot stop active user session');
  api.acknowledgeSmartPresence(7,'local_7_slot',true);assert.deepEqual(events.at(-1),['ack',7,'local_7_slot',true]);
  policy={...policy,checks_per_shift:0};assert.equal(await api.syncSmartPresence(7),null);assert.equal(state.enabled,false);
  policy={...policy,checks_per_shift:3};await api.syncSmartPresence(7);assert.equal(state.enabled,true);
  session=null;assert.equal(await api.syncSmartPresence(7),null);assert.equal(state.enabled,false,'offline checkout stops monitor');
  console.log('PASS offline JS bridge: cached fences/role, no duplicate monitor, interaction throttle, account isolation, zero quota, offline checkout');
})().catch(e=>{console.error(e);process.exitCode=1;});
