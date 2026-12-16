const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8').replace(/\r\n/g,'\n');
const source=read('src/screens/CheckInScreen.js');
const loadStart=source.indexOf('  const performLoad =');
const loadSource=source.slice(loadStart,source.indexOf('  useEffect(',loadStart));
assert.ok(loadSource.length>1000,'real attendance loader extracted');
const settle=()=>new Promise(r=>setImmediate(r));
function fixture(){
  const writes=[],waiting=[];
  const context={
    user:{id:4},cfg:null,LOCAL_CONFIG_KEY:'config',attendanceStateEpochRef:{current:0},
    loadGenerationRef:{current:0},loadInFlightRef:{current:null},mapFixEpoch:{current:0},
    AsyncStorage:{getItem:async()=>null},readAllowedLines:async()=>[],
    getProvisionalManual:async()=>null,readLocalOpen:async()=>null,
    readLocalWorked:async()=>null,cacheAuthorizedWifi:async()=>{},
    hasPendingAttendanceCheckin:async()=>false,retainQueuedOpen:()=>null,
    provisionalOpen:()=>null,persistLocalOpen:async()=>{},persistLocalWorked:async()=>{},
    request:(url)=>new Promise(resolve=>waiting.push({url,resolve})),
    Location:{requestForegroundPermissionsAsync:async()=>({status:'denied'})},
    setLoadError:v=>writes.push(['error',v]),setLoading:v=>writes.push(['loading',v]),
    setCfg:v=>writes.push(['cfg',v]),setOpen:v=>writes.push(['open',v]),
    setTimerInfo:v=>writes.push(['timer',v]),setPos:v=>writes.push(['pos',v]),
  };
  vm.createContext(context);vm.runInContext(loadSource+'\nthis.load=load;',context);
  return {context,writes,waiting,reply(from=0,config={lines:[],open:null}){
    waiting.slice(from).forEach(p=>p.resolve(p.url.includes('config')?config:{}));
  }};
}
async function attendance(){
  let f=fixture();
  const first=f.context.load();
  for(let i=0;i<30;i++)assert.equal(f.context.load(),first,'same lifecycle/attendance epoch coalesces');
  await settle();assert.equal(f.waiting.length,2,'one config and one timer request');
  f.reply();await first;assert.equal(f.writes.filter(([k])=>k==='cfg').length,1);

  f=fixture();const obsolete=f.context.load();await settle();
  f.context.loadGenerationRef.current++;const before=f.writes.length;
  f.reply();await obsolete;assert.equal(f.writes.length,before,'late response after blur/unmount ignored');

  f=fixture();const old=f.context.load();await settle();
  f.context.attendanceStateEpochRef.current++;
  const fresh=f.context.load();assert.notEqual(old,fresh,'attendance mutation requires a fresh snapshot');
  await settle();assert.equal(f.waiting.length,4);
  f.reply(2);await fresh;const count=f.writes.length;
  f.reply(0);await old;assert.equal(f.writes.length,count,'old epoch cannot overwrite new session');

  f=fixture();const invalid=f.context.load();await settle();f.reply(0,null);await invalid;
  assert.ok(f.writes.some(([k,v])=>k==='error'&&String(v).includes('معتبر نیست')),'incomplete response becomes retryable error');
  assert.ok(f.writes.some(([k,v])=>k==='loading'&&v===false));
}
function navigation(){
  const src=read('src/navigationRef.js').replace(/^import .*;\s*$/gm,'').replace(/export /g,'');
  let now=1000,calls=0;
  const c={createNavigationContainerRef:()=>({}),Date:{now:()=>now}};
  vm.createContext(c);vm.runInContext(src+'\nthis.go=navigateToItem;',c);
  const nav={navigate:()=>calls++};
  assert.equal(c.go(nav,'CheckIn'),true);
  for(let i=0;i<20;i++)assert.equal(c.go(nav,'CheckIn'),false);
  assert.equal(calls,1);now+=601;assert.equal(c.go(nav,'CheckIn'),true);
  assert.equal(c.go({navigate:()=>{throw Error('not ready');}},'CheckIn'),false);
}
function lazy(){
  let state=[],effects=[],cursor=0,cancelled=false,task,loads=0;
  const React={useState(value){const i=cursor++;if(!(i in state))state[i]=typeof value==='function'?value():value;
    return[state[i],v=>state[i]=typeof v==='function'?v(state[i]):v];},
    useEffect(fn){effects.push(fn);},createElement:(type,props)=>({type,props})};
  const c={React,ActivityIndicator:'Loading',afterUiReady:fn=>{task=fn;return()=>{cancelled=true;task=null;};}};
  vm.createContext(c);vm.runInContext(read('src/lazyScreen.js').replace(/^import .*;\s*$/gm,'').replace(/export /g,'')+'\nthis.lazy=lazyScreen;',c);
  const Screen=()=>null,Deferred=c.lazy(()=>{loads++;return Screen;});
  assert.equal(loads,0,'registration does not evaluate optional screen');
  assert.equal(Deferred({}).type,'Loading');assert.equal(loads,0,'first render paints loading');
  const cleanup=effects.shift()();cleanup();assert.ok(cancelled);assert.equal(loads,0,'cancelled navigation does not initialize screen');
  effects=[];cursor=0;Deferred({});effects.shift()();task();
  cursor=0;assert.equal(Deferred({id:9}).type,Screen);assert.equal(loads,1);
  state=[];cursor=0;assert.equal(Deferred({}).type,Screen);assert.equal(loads,1,'reopening reuses component identity');
}
function mapMemo(){
  let slots=[],index=0,builds=0;
  const code=source.slice(source.indexOf('  const mapLine=useMemo'),source.indexOf('  mapLive.current='));
  const c={user:{id:4},cfg:{lines:[{geofences:[]}]},pos:null,appCfg:{},mapRuntime:{},mapBootstrapKey:null,normalizeMapFences:line=>line.geofences,
    useMemo(fn,deps){const i=index++;if(!slots[i]||deps.some((d,j)=>d!==slots[i].deps[j]))slots[i]={deps,value:fn()};return slots[i].value;},
    buildMapHtml(){builds++;return 'map';}};
  vm.createContext(c);const run=()=>{index=0;return vm.runInContext('(function(){'+code+';return mapSource;})()',c);};
  const initial=run();for(let i=0;i<60;i++)assert.equal(run(),initial);
  assert.equal(builds,1,'sixty timer renders do not rebuild map HTML/source');
  c.pos={lat:36,lng:59};assert.equal(run(),initial,'GPS updates use the live bridge');
  c.cfg=JSON.parse(JSON.stringify(c.cfg));c.appCfg={...c.appCfg};c.mapRuntime={...c.mapRuntime,tiles:{tile:'file://cached'}};
  assert.equal(run(),initial,'equivalent config and tile cache refreshes preserve the document');assert.equal(builds,1);
  c.cfg={lines:[{geofences:[{type:'circle',center_lat:36,center_lng:59}]}]};c.mapBootstrapKey='36:59';
  const bootstrapped=run();assert.notEqual(bootstrapped,initial,'first authorized fence corrects the default center once');assert.equal(builds,2);
  c.cfg={lines:[{geofences:[{type:'circle',center_lat:37,center_lng:60}]}]};assert.equal(run(),bootstrapped,'later geometry uses the live bridge without remounting');assert.equal(builds,2);
  c.mapRuntime={provider:'neshan'};assert.notEqual(run(),bootstrapped,'provider change rebuilds');assert.equal(builds,3);
}
async function startupDeadline(){
  const src=read('src/StartupGate.js');const begin=src.indexOf('async function readMaintenanceStatus()');
  let timer,cleared=false;
  const c={Network:{getNetworkStateAsync:async()=>({isConnected:true})},apiBase:()=>'',Date,AbortController,
    AsyncStorage:{getItem:async()=>null},MAINTENANCE_CACHE_KEY:'maintenance',
    setTimeout:fn=>{timer=fn;return 7;},clearTimeout:()=>{cleared=true;},
    fetch:async(_,opts)=>({ok:true,json:()=>new Promise((_,reject)=>opts.signal.addEventListener('abort',()=>reject(Error('timeout'))))})};
  vm.createContext(c);vm.runInContext(src.slice(begin,src.indexOf('export default function',begin))+';this.read=readMaintenanceStatus;',c);
  const pending=c.read();await settle();assert.equal(cleared,false,'body still has an active deadline');
  timer();assert.equal((await pending).unavailable,true);assert.equal(cleared,true,'timeout handle released');
}
(async()=>{await attendance();await startupDeadline();navigation();lazy();mapMemo();console.log('PASS startup/attendance: deferred modules, cancelled navigation, repeat taps, coalesced requests, stale lifecycle/mutation, malformed response');})().catch(e=>{console.error(e);process.exitCode=1;});
