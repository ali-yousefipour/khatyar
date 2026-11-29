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
    return {ok:state.mode!=='forbidden'&&state.mode!=='busy',status:state.mode==='forbidden'?403:state.mode==='busy'?503:200,
      text:async()=>state.mode==='body'?new Promise(()=>{}):state.mode==='empty'?'':JSON.stringify({ok:true,id:42})};
  }
});
vm.runInContext(src.slice(start,end)+src.slice(upStart,upEnd).replace('export async function','async function')+'\nthis.api={fetchTimeout,uploadFile};',ctx);
(async()=>{
  const response=await ctx.api.fetchTimeout('https://example.invalid',{},1000);
  assert.equal((await response.json()).id,42);
  for(const mode of ['headers','body']){
    state.mode=mode;state.aborted=false;
    await assert.rejects(ctx.api.fetchTimeout('https://example.invalid',{},25),/زمان انتظار/);
    assert.equal(state.aborted,true,mode+' deadline aborts transport');
  }
  for(const [mode,status] of [['forbidden',403],['busy',503],['empty',502]]){
    state.mode=mode;const before=state.sent;
    await assert.rejects(ctx.api.uploadFile('/upload',{},'file','file:///test.jpg','test.jpg','image/jpeg'),e=>e.status===status);
    assert.equal(state.sent,before+1,'never duplicate multipart write on error');
  }
  const prior=state.sent;
  ctx.prepareJpegUpload=async(uri)=>{ctx.userCacheEpoch++;return {uri,name:'test.jpg',mime:'image/jpeg'};};
  await assert.rejects(ctx.api.uploadFile('/upload',{},'file','file:///test.jpg'),/نشست تغییر کرده است/);
  assert.equal(state.sent,prior,'account switch during preparation must not transmit prior attachment');
  console.log('PASS full response timeout, multipart HTTP classification and account switch');
})().catch(e=>{console.error(e);process.exitCode=1;});
