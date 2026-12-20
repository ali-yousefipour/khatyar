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
