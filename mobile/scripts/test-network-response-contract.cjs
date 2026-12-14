const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../src/api.js'),'utf8');
const start=src.indexOf('let capacityPauseUntil=');
const end=src.indexOf('// Multiple polling requests',start);
assert.ok(start>=0&&end>start);
const upStart=src.indexOf('export async function uploadFile(');
const upEnd=src.indexOf('// Presence uploads have',upStart);
assert.ok(upStart>=0&&upEnd>upStart);
let state={mode:'success',sent:0,aborted:false,held:[]};
const ctx=vm.createContext({AbortController,Promise,Date,Math,JSON,Object,Error,setTimeout,clearTimeout,
  userCacheEpoch:1,latestApiObservation:null,accessToken:'test-token',apiBase:()=> 'https://example.invalid/api',
  Network:{getNetworkStateAsync:async()=>({isConnected:true,isInternetReachable:true})},
  prepareJpegUpload:async(uri)=>({uri,name:'test.jpg',mime:'image/jpeg'}),
  FormData:class{append(){}},FileSystem:{deleteAsync:async()=>{},getInfoAsync:async()=>({size:12000})},
  refreshAccess:async()=>false,
  fetch:async(url,opts)=>{
    state.sent++;
    opts.signal.addEventListener('abort',()=>{state.aborted=true});
    if(state.mode==='held')return new Promise(resolve=>state.held.push({url,resolve}));
    if(state.mode==='headers')return new Promise(()=>{});
    return {ok:!['forbidden','busy','rate'].includes(state.mode),status:state.mode==='forbidden'?403:state.mode==='busy'?503:state.mode==='rate'?429:200,
      headers:{get:name=>name==='retry-after'&&state.mode==='rate'?'8':name==='content-type'?(state.mode==='html'?'text/html':'application/json'):null},
      text:async()=>state.mode==='body'?new Promise(()=>{}):state.mode==='empty'?'':state.mode==='null'?'null':state.mode==='object'?'{}':state.mode==='logical'?'{"ok":false,"error":"failed"}':JSON.stringify({ok:true,id:42})};
  }
});
vm.runInContext(src.slice(start,end)+src.slice(src.indexOf('function imageTimeoutForBytes('),src.indexOf('function isQueuedImageAsset('))+src.slice(src.indexOf('async function sendJpegMultipartWire('),src.indexOf('function isTransientPresenceDeliveryFailure('))+ src.slice(upStart,upEnd).replace('export async function','async function')+'\nthis.api={fetchTimeout,uploadFile,retryAfterMilliseconds,decodeApiResponse,observeConnection,observeCapacity,capacityError,getConnection:()=>connectionObservation,resetCapacity:()=>{capacityPauseUntil=0;capacityFailures=0;capacityLastFailure=0}};',ctx);
(async()=>{
  // A late failure from an older in-flight request cannot overwrite newer
  // successful server evidence, and old account completions are ignored.
  ctx.api.observeConnection(200,100,1,200);
  ctx.api.observeConnection(0,150,1,250);
  assert.equal(ctx.api.getConnection().ok,true);
  ctx.api.observeConnection(503,300,1,400);
  assert.equal(ctx.api.getConnection().failure_count,1);
  assert.equal(ctx.api.getConnection().last_reachable_at,200);
  ctx.api.observeConnection(503,500,1,6000);
  assert.equal(ctx.api.getConnection().failure_count,2);
  assert.equal(ctx.api.getConnection().failure_since,400);
  ctx.api.observeConnection(200,7000,0,8000);
  assert.equal(ctx.api.getConnection().ok,false,'old account must not alter banner');
  ctx.api.observeConnection(200,7000,1,8000);
  assert.equal(ctx.api.getConnection().failure_count,0);
  const envelope={error:'server busy',error_code:'SERVICE_UNAVAILABLE',request_id:'fixture-request',retryable:true};
  await assert.rejects(ctx.api.decodeApiResponse({ok:false,status:503,headers:{get:()=>null},text:async()=>JSON.stringify(envelope)}),e=>e.status===503&&e.errorCode==='SERVICE_UNAVAILABLE'&&e.requestId==='fixture-request'&&e.serverRetryable===true);
  await assert.rejects(ctx.api.decodeApiResponse({ok:false,status:403,headers:{get:n=>n==='x-request-id'?'header-id':null},text:async()=>'{"error":"legacy"}'}),e=>e.status===403&&e.errorCode===null&&e.requestId==='header-id'&&e.serverRetryable===false);
  const response=await ctx.api.fetchTimeout('https://example.invalid',{},1000);
  assert.equal((await response.json()).id,42);
  for(const mode of ['headers','body']){
    state.mode=mode;state.aborted=false;
    await assert.rejects(ctx.api.fetchTimeout('https://example.invalid',{},25),/زمان انتظار/);
    assert.equal(state.aborted,true,mode+' deadline aborts transport');
  }
  // A single outage episode shares a bounded pause across all transports.
  ctx.api.resetCapacity();
  const gateway=status=>({status,headers:{get:()=>null}});
  ctx.api.observeCapacity(gateway(504),1000,900);
  const firstPause=ctx.api.capacityError(1000).retryAfterMs;
  assert.ok(firstPause>=3000&&firstPause<4000);
  ctx.api.observeCapacity(gateway(502),1100,950);
  assert.ok(ctx.api.capacityError(1100).retryAfterMs<4000,'concurrent failures must not escalate');
  const next=1100+ctx.api.capacityError(1100).retryAfterMs+1;
  ctx.api.observeCapacity(gateway(503),next,next);
  assert.ok(ctx.api.capacityError(next).retryAfterMs>=6000,'successive failed probes increase cooldown');
  const recovered=next+ctx.api.capacityError(next).retryAfterMs+1;
  ctx.api.observeCapacity(gateway(200),recovered,recovered);
  assert.equal(ctx.api.capacityError(recovered),null);
  ctx.api.observeCapacity(gateway(503),recovered+1,recovered+1);
  assert.ok(ctx.api.capacityError(recovered+1).retryAfterMs<4000,'recovery resets backoff');
  ctx.api.resetCapacity();
  // Native transport goes through the same admission/timeout and capacity gate.
  let nativeAttempts=0,nativeCancelled=false;
  await assert.rejects(ctx.api.fetchTimeout('https://example.invalid/api/checklist/durable',{},25,signal=>{
    nativeAttempts++;signal.addEventListener('abort',()=>{nativeCancelled=true;});
    return new Promise(()=>{});
  }),/زمان انتظار/);
  assert.equal(nativeAttempts,1);assert.equal(nativeCancelled,true);
  const nativeResponse=await ctx.api.fetchTimeout('https://example.invalid/api/checklist/durable',{},1000,async()=>({
    ok:false,status:503,headers:{get:()=>null},text:async()=>'{"ok":false}'
  }));
  assert.equal(nativeResponse.status,503);
  const beforeCapacityObservation=ctx.api.getConnection();
  await assert.rejects(ctx.api.fetchTimeout('https://example.invalid/api/checklist/durable',{},1000,async()=>{
    nativeAttempts++;throw Error('must not send during capacity pause');
  }),e=>e.capacityPaused===true);
  assert.equal(nativeAttempts,1);
  assert.equal(ctx.api.getConnection(),beforeCapacityObservation,'synthetic capacity pause is not new network evidence');
  ctx.api.resetCapacity();
  for(const [mode,status] of [['forbidden',403],['busy',503],['empty',502],['null',502],['object',502],['logical',422],['html',502],['rate',429]]){
    ctx.api.resetCapacity();state.mode=mode;const before=state.sent;
    await assert.rejects(ctx.api.uploadFile('/upload',{},'file','file:///test.jpg','test.jpg','image/jpeg'),e=>e.status===status&&(mode!=='rate'||e.retryAfterMs>=8000));
    assert.equal(state.sent,before+1,'never duplicate multipart write on error');
    if([429,502,503].includes(status))assert.equal(ctx.latestApiObservation.status,status,'multipart failure visible to connectivity UI');
  }
  assert.equal(ctx.api.retryAfterMilliseconds({headers:{get:()=> 'Sun, 29 Nov 2026 12:00:10 GMT'}},Date.parse('Sun, 29 Nov 2026 12:00:00 GMT')),10000);
  // Three ordinary requests may run together; the fourth slot is reserved for critical operations.
  ctx.api.resetCapacity();state.mode='held';state.held=[];const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
  const normal=Array.from({length:5},(_,i)=>ctx.api.fetchTimeout('https://example.invalid/api/report/'+i,{},1000));
  await tick();assert.equal(state.held.length,3);
  const urgent=ctx.api.fetchTimeout('https://example.invalid/api/my/checkin',{},1000);
  await tick();assert.equal(state.held.length,4);assert.match(state.held[3].url,/checkin$/);
  const reply={ok:true,status:200,text:async()=>'{"ok":true}'};
  state.held[0].resolve(reply);await tick();assert.equal(state.held.length,5);
  state.held[1].resolve(reply);await tick();assert.equal(state.held.length,6);
  state.held.forEach(x=>x.resolve(reply));await Promise.all([...normal,urgent]);
  // A request queued behind occupied slots must never transmit after its account changes.
  state.held=[];const first=Array.from({length:3},(_,i)=>ctx.api.fetchTimeout('https://example.invalid/api/old/'+i,{},1000));
  const stale=ctx.api.fetchTimeout('https://example.invalid/api/stale',{},1000);const rejected=assert.rejects(stale);
  await tick();ctx.userCacheEpoch++;state.held[0].resolve(reply);await rejected;
  assert.equal(state.held.length,3);state.held.forEach(x=>x.resolve(reply));await Promise.all(first);
  state.mode='success';
  const prepare=ctx.prepareJpegUpload;
  ctx.prepareJpegUpload=async()=>{throw Error('must not re-encode pinned queued image');};
  assert.equal((await ctx.api.uploadFile('/upload',{},'file','file:///test.jpg','test.jpg','image/jpeg',{queuedFileIntegrity:{asset_sha256:'a'.repeat(64)}})).id,42);
  assert.equal(ctx.latestApiObservation.ok,true,'successful multipart updates connectivity UI');
  ctx.prepareJpegUpload=prepare;
  const prior=state.sent;
  ctx.prepareJpegUpload=async(uri)=>{ctx.userCacheEpoch++;return {uri,name:'test.jpg',mime:'image/jpeg'};};
  await assert.rejects(ctx.api.uploadFile('/upload',{},'file','file:///test.jpg'),/نشست تغییر کرده است/);
  assert.equal(state.sent,prior,'account switch during preparation must not transmit prior attachment');
  console.log('PASS full response timeout, multipart HTTP classification and account switch');
})().catch(e=>{console.error(e);process.exitCode=1;});
