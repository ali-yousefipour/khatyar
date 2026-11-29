const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../src/api.js'),'utf8');
const start=src.indexOf('async function fetchTimeout(');
const end=src.indexOf('// Multiple polling requests',start);
assert.ok(start>=0&&end>start);
const upStart=src.indexOf('export async function uploadFile(');
const upEnd=src.indexOf('// Presence uploads have',upStart);
assert.ok(upStart>=0&&upEnd>upStart);
let state={mode:'success',sent:0,aborted:false};
const ctx=vm.createContext({AbortController,Promise,Date,Math,JSON,Object,Error,setTimeout,clearTimeout,
  userCacheEpoch:1,accessToken:'test-token',apiBase:()=> 'https://example.invalid/api',
  Network:{getNetworkStateAsync:async()=>({isConnected:true,isInternetReachable:true})},
  prepareJpegUpload:async(uri)=>({uri,name:'test.jpg',mime:'image/jpeg'}),
  FormData:class{append(){}},FileSystem:{deleteAsync:async()=>{}},
  refreshAccess:async()=>false,
  fetch:async(url,opts)=>{
    state.sent++;
    opts.signal.addEventListener('abort',()=>{state.aborted=true});
    if(state.mode==='headers')return new Promise(()=>{});
    return {ok:!['forbidden','busy','rate'].includes(state.mode),status:state.mode==='forbidden'?403:state.mode==='busy'?503:state.mode==='rate'?429:200,
      headers:{get:name=>name==='retry-after'&&state.mode==='rate'?'8':name==='content-type'?(state.mode==='html'?'text/html':'application/json'):null},
      text:async()=>state.mode==='body'?new Promise(()=>{}):state.mode==='empty'?'':state.mode==='null'?'null':state.mode==='object'?'{}':state.mode==='logical'?'{"ok":false,"error":"failed"}':JSON.stringify({ok:true,id:42})};
  }
});
vm.runInContext(src.slice(start,end)+src.slice(upStart,upEnd).replace('export async function','async function')+'\nthis.api={fetchTimeout,uploadFile,retryAfterMilliseconds,decodeApiResponse};',ctx);
(async()=>{
  const response=await ctx.api.fetchTimeout('https://example.invalid',{},1000);
  assert.equal((await response.json()).id,42);
  for(const mode of ['headers','body']){
    state.mode=mode;state.aborted=false;
    await assert.rejects(ctx.api.fetchTimeout('https://example.invalid',{},25),/زمان انتظار/);
    assert.equal(state.aborted,true,mode+' deadline aborts transport');
  }
  for(const [mode,status] of [['forbidden',403],['busy',503],['empty',502],['null',502],['object',502],['logical',422],['html',502],['rate',429]]){
    state.mode=mode;const before=state.sent;
    await assert.rejects(ctx.api.uploadFile('/upload',{},'file','file:///test.jpg','test.jpg','image/jpeg'),e=>e.status===status&&(mode!=='rate'||e.retryAfterMs===8000));
    assert.equal(state.sent,before+1,'never duplicate multipart write on error');
  }
  assert.equal(ctx.api.retryAfterMilliseconds({headers:{get:()=> 'Sun, 29 Nov 2026 12:00:10 GMT'}},Date.parse('Sun, 29 Nov 2026 12:00:00 GMT')),10000);
  const prior=state.sent;
  ctx.prepareJpegUpload=async(uri)=>{ctx.userCacheEpoch++;return {uri,name:'test.jpg',mime:'image/jpeg'};};
  await assert.rejects(ctx.api.uploadFile('/upload',{},'file','file:///test.jpg'),/نشست تغییر کرده است/);
  assert.equal(state.sent,prior,'account switch during preparation must not transmit prior attachment');
  console.log('PASS full response timeout, multipart HTTP classification and account switch');
})().catch(e=>{console.error(e);process.exitCode=1;});
