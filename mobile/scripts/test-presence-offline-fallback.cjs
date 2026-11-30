'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/api.js'),'utf8');
const start=source.indexOf('function isTransientPresenceDeliveryFailure(');
const end=source.indexOf('// Avoid sending duplicate concurrent presence GETs',start);
assert.ok(start>0&&end>start,'presence fallback and request implementation exist');
const decoder=source.slice(source.indexOf('function retryAfterMilliseconds('),source.indexOf('// Multiple polling requests'));
const code=decoder+source.slice(start,end);
const state={connected:true,reachable:null,response:null,error:null,writeFails:false,requests:[],queue:new Map(),fetches:0};
const context={
  Date,JSON,Math,Number,String,Object,Promise,
  attendanceMutationEpoch:{current:0},userCacheEpoch:0,accessToken:'fixture-access-token',latestApiObservation:null,
  setLastApi:()=>{},apiBase:()=> 'https://example.invalid/api',
  CACHE_MAX_AGE_MS:600000,memCache:{},pendingCacheWrites:new Set(),
  isAttendanceRead:()=>false,refreshAccess:async()=>false,
  capacityError:()=>null, // transport is mocked; capacity behavior has its own runtime test
  Network:{getNetworkStateAsync:async()=>({isConnected:state.connected,isInternetReachable:state.reachable??state.connected})},
  enqueue:async item=>{if(state.writeFails)throw Error('ذخیره صف آفلاین ناموفق بود');state.queue.set(item.client_uuid,item);},
  AsyncStorage:{getItem:async()=>null,setItem:async()=>{}},
  fetchTimeout:async()=>{state.fetches++;if(state.error)throw state.error;return {status:state.response.status,ok:state.response.status<400,headers:{get:name=>name==='retry-after'?state.response.retryAfter??null:null},text:async()=>state.response.raw===undefined?JSON.stringify(state.response.body||{}):state.response.raw}},
  sendPresenceJpegMultipart:async(path,body,headers,timeoutMs)=>context.fetchTimeout(context.apiBase()+path,{method:'POST',headers,body},timeoutMs),
  containsEmbeddedImage:body=>!!body&&typeof body==='object'&&Object.values(body).some(v=>typeof v==='string'&&v.startsWith('data:image/')),
  sendImagePayloadMultipart:async(path,method,body,headers,timeoutMs)=>context.fetchTimeout(context.apiBase()+path,{method,headers,body},timeoutMs),
  request:async()=>{throw new Error('unwanted recursive request')}
};
vm.createContext(context);
vm.runInContext(code+'\nthis.testApi={requestImpl,isTransientPresenceDeliveryFailure}',context);
const req=(path='/my/presence-check',extra={})=>context.testApi.requestImpl(path,{method:'POST',body:{client_uuid:'presence_7_local_77',slot:'12:30',selfie:'data:image/jpeg;base64,abc',vehicles_photo:'data:image/jpeg;base64,def'},noStore:true,queueIfOffline:true,...extra});
async function main(){
 state.connected=false;
 let r=await req();assert.equal(r.queued,true);assert.equal(state.fetches,0,'offline request must never start network upload');assert.equal(state.queue.size,1);
 state.queue.clear();state.connected=true;state.reachable=false;state.response={status:200,body:{ok:true,id:99}};
 let reachable=await req();assert.equal(reachable.id,99,'Internet probe failure must not block the reachable API');assert.equal(state.queue.size,0);
 state.reachable=null;state.queue.clear();state.connected=true;state.response={status:503,body:{error:'خطای داخلی سرور'},retryAfter:'12'};r=await req();assert.equal(r.queued,true,'HTTP 503 goes to queue');assert.equal(state.queue.size,1,'one durable queue entry');assert.ok(state.queue.get('presence_7_local_77').server_retry_at>Date.now()+10000,'initial queue retains server retry deadline');
 state.queue.clear();state.response={status:500,raw:'<html>gateway failure</html>'};r=await req();assert.equal(r.queued,true,'invalid 5xx body still queues');
 state.queue.clear();state.error=new Error('no route to host');r=await req();assert.equal(r.queued,true,'transport exception queues even when network checker says online');
 state.error=null;state.response={status:422,body:{error:'عکس معتبر نیست'}};state.queue.clear();await assert.rejects(req(),/عکس معتبر نیست/);assert.equal(state.queue.size,0,'validation failures never queue');
 state.response={status:401,body:{error:'نشست منقضی'}};await assert.rejects(req(),/نشست منقضی/);assert.equal(state.queue.size,0,'authorization failures never queue');
 state.response={status:503,body:{error:'server busy'}};await assert.rejects(req('/my/requests'),/server busy/);assert.equal(state.queue.size,0,'other APIs keep their existing policy');
 for(const status of [408,429,500,503]){
   state.queue.clear();
   state.response={status,body:{error:'temporary error'}};
   const attendance=await req('/my/checkin');
   assert.equal(attendance.queued,true,'attendance HTTP '+status+' is durably queued');
   assert.equal(state.queue.get('presence_7_local_77').body.client_uuid,'presence_7_local_77','original UUID preserved');
 }
 for(const status of [401,403,422]){
   state.queue.clear();
   state.response={status,body:{error:'permanent error'}};
   await assert.rejects(req('/my/checkout'),/permanent error/);
   assert.equal(state.queue.size,0,'attendance HTTP '+status+' must not be queued');
 }
 state.queue.clear();state.error=new Error('connection reset');state.response=null;
 assert.equal((await req('/my/checkout')).queued,true,'ambiguous checkout transport error is queued');
 state.error=null;state.queue.clear();state.response={status:503,body:{error:'server busy'}};

 await assert.rejects(req('/my/presence-check',{queueIfOffline:false,forceNetwork:true}),/server busy/);assert.equal(state.queue.size,0,'sync replay never queues itself again');
 state.writeFails=true;await assert.rejects(req(),/ذخیره صف آفلاین ناموفق بود/);state.writeFails=false;assert.equal(state.queue.size,0,'failure to persist must not be acknowledged as queued');
 state.response={status:200,body:{ok:true,id:123}};r=await req();assert.equal(r.id,123);assert.equal(state.queue.size,0,'successful server receipt is not queued');
 state.response={status:503,body:{error:'temporarily unavailable'}};await req();await req();assert.equal(state.queue.size,1,'stable UUID prevents duplicate queue records after retry');
 state.queue.clear();
 const originalFetch=context.fetchTimeout;
 let resolveResponse,started;
 const dispatched=new Promise(resolve=>{started=resolve;});
 context.fetchTimeout=async()=>{started();return new Promise(resolve=>{resolveResponse=resolve;});};
 const oldRequest=req('/my/checkout');
 await dispatched;context.userCacheEpoch++;
 resolveResponse({status:503,ok:false,text:async()=>JSON.stringify({error:'old session'})});
 await assert.rejects(oldRequest,/نشست تغییر کرده است/);
 assert.equal(state.queue.size,0,'a late failure cannot enter the next account queue');
 context.fetchTimeout=originalFetch;
 // Exercise the actual durable-first helper, including a concurrent worker
 // that removes an item after the server commits.
 const begin=source.indexOf('export async function submitDurablePresence(');
 const finish=source.indexOf('export async function submitDurableChecklist(',begin);
 assert.ok(begin>=0&&finish>begin);
 const durableState={items:[],connected:true,attempt:0,fail:null,receipt:null};
 const durable=new Function('eventBody','enqueue','Network','pendingOfflineItems','retryQueuedRequest','fetchDeliveryReceipt','userCacheEpoch','readVerifiedUser',
   source.slice(begin,finish).replace('export async function','async function')+';return submitDurablePresence;')(
   body=>({...body,client_time:1}),
   async record=>{if(durableState.fail==='disk')throw Error('disk full');assert.equal(record.expected_owner_user_id,7);durableState.items.push({...record,owner_user_id:7});},
   {getNetworkStateAsync:async()=>({isConnected:durableState.connected,isInternetReachable:false})},
   async()=>durableState.items,
   async uuid=>{durableState.attempt++;assert.ok(durableState.items.some(x=>x.client_uuid===uuid),'both images must be stored before network');if(durableState.fail==='race'){durableState.items=[];throw Error('already sent');}if(durableState.fail)throw Object.assign(Error('failure'),{status:durableState.fail});durableState.items=[];return {ok:true,id:44};},
   async()=>durableState.receipt,0,async()=>({id:7}));
 const payload={request_id:'local_7_123_456',client_uuid:'presence_7_123',captured_at:'2026-11-30T03:30:00Z',selfie:'data:image/jpeg;base64,YWJj',vehicles_photo:'data:image/jpeg;base64,ZGVm'};
 assert.equal((await durable(payload)).id,44,'ambiguous reachability does not prevent upload');
 durableState.connected=false;assert.equal((await durable(payload)).queued,true);assert.equal(durableState.attempt,1);
 durableState.connected=true;durableState.items=[{path:'/my/checkin',owner_user_id:7}];assert.equal((await durable(payload)).queued,true);assert.equal(durableState.attempt,1,'pending check-in precedes photo delivery');
 durableState.items=[];durableState.fail=422;assert.equal((await durable(payload)).needsReview,true);
 durableState.items=[];durableState.fail=503;assert.equal((await durable(payload)).queued,true);
 durableState.items=[];durableState.fail='race';durableState.receipt={ok:true,id:45};assert.equal((await durable(payload)).id,45);
 durableState.items=[];durableState.fail='disk';await assert.rejects(durable(payload),/disk full/);
 await assert.rejects(durable({...payload,vehicles_photo:null}),/دو تصویر/);
 const checklistStart=source.indexOf('export async function submitDurableChecklist(');
 const checklistEnd=source.indexOf('export async function submitDurableOfficialVisit(',checklistStart);
 const checklistState={items:[],connected:true,attempts:0,fail:null,receipt:null};
 const checklist=new Function('eventBody','enqueue','Network','pendingOfflineItems','retryQueuedRequest','fetchDeliveryReceipt','userCacheEpoch','readVerifiedUser','sha256Base64',
   source.slice(checklistStart,checklistEnd).replace('export async function','async function')+';return submitDurableChecklist;')(
   body=>({...body,client_time:1}),
   async item=>{if(checklistState.fail==='disk')throw Error('disk full');checklistState.items=[item];},
   {getNetworkStateAsync:async()=>{if(checklistState.fail==='probe')throw Error('probe');return{isConnected:checklistState.connected,isInternetReachable:false};}},
   async()=>checklistState.items,
   async uuid=>{checklistState.attempts++;assert.equal(checklistState.items[0].client_uuid,uuid);if(checklistState.fail==='race'){checklistState.items=[];throw Error('already delivered');}if(typeof checklistState.fail==='number')throw Object.assign(Error('send failed'),{status:checklistState.fail});checklistState.items=[];return{ok:true,id:66};},
   async()=>checklistState.receipt,0,async()=>({id:7}),raw=>require('node:crypto').createHash('sha256').update(Buffer.from(raw,'base64')).digest('hex'));
 const checkPayload={client_uuid:'checklist_stable_77',photo_data:'data:image/jpeg;base64,YWJj'};
 assert.equal((await checklist(checkPayload)).id,66,'false Internet reachability must not block checklist');
 const receiptValidator=new Function(source.slice(source.indexOf('function validateImageOperationReceipt('),source.indexOf('async function fetchDeliveryReceipt('))+';return validateImageOperationReceipt;')();
 const operation={path:'/checklist/durable',owner_user_id:7,client_uuid:'checklist_stable_77',body:{image_receipt_version:1,image_sha256:'a'.repeat(64)}};
 const proof={ok:true,id:9,endpoint:operation.path,owner_user_id:7,operation_uuid:operation.client_uuid,image_sha256:'a'.repeat(64),stored_sha256:'b'.repeat(64)};
 assert.equal(receiptValidator(operation,proof),proof);
 for(const patch of [{owner_user_id:8},{operation_uuid:'wrong'},{image_sha256:'c'.repeat(64)},{stored_sha256:''},{endpoint:'/reports'},{id:0}])assert.throws(()=>receiptValidator(operation,{...proof,...patch}),/رسید تصویری/);
 checklistState.connected=false;assert.equal((await checklist(checkPayload)).queued,true);assert.equal(checklistState.attempts,1);
 checklistState.connected=true;checklistState.fail='probe';assert.equal((await checklist(checkPayload)).id,66);
 checklistState.fail=503;assert.equal((await checklist(checkPayload)).queued,true);
 checklistState.fail=422;assert.equal((await checklist(checkPayload)).needsReview,true);
 checklistState.fail='race';checklistState.receipt={ok:true,id:67};assert.equal((await checklist(checkPayload)).id,67);
 checklistState.receipt=null;await assert.rejects(checklist(checkPayload),/رسید چک‌لیست/);
 checklistState.fail='disk';await assert.rejects(checklist(checkPayload),/disk full/);
 const officialStart=source.indexOf('export async function submitDurableOfficialVisit(');
 const officialEnd=source.indexOf('export async function submitDurableReport(',officialStart);
 const visits={items:[],network:true,attempts:0,status:0,reply:null};
 const visit=new Function('eventBody','enqueue','Network','pendingOfflineItems','retryQueuedRequest','fetchDeliveryReceipt','userCacheEpoch','readVerifiedUser','sha256Base64',
   source.slice(officialStart,officialEnd).replace('export async function','async function')+';return submitDurableOfficialVisit;')(
   body=>({...body,client_time:1}),async item=>{visits.items=[item];},
   {getNetworkStateAsync:async()=>({isConnected:visits.network})},async()=>visits.items,
   async uuid=>{visits.attempts++;assert.equal(visits.items[0].path,'/official-visits');assert.equal(visits.items[0].expected_owner_user_id,7);assert.equal(visits.items[0].client_uuid,uuid);assert.equal(visits.items[0].body.image_receipt_version,1);if(visits.status==='race'){visits.items=[];throw Error('already delivered');}if(visits.status)throw Object.assign(Error('failed'),{status:visits.status});visits.items=[];return{ok:true,id:77};},
   async()=>visits.reply,0,async()=>({id:7}),raw=>require('node:crypto').createHash('sha256').update(Buffer.from(raw,'base64')).digest('hex'));
 const vp={client_uuid:'visit_stable_77',photo_data:'data:image/jpeg;base64,YWJj',official_id:3,line_id:8,note:'visit'};
 visits.network=false;assert.equal((await visit(vp)).queued,true);assert.equal(visits.attempts,0);
 assert.equal(visits.items[0].body.image_sha256,require('node:crypto').createHash('sha256').update('abc').digest('hex'));
 visits.network=true;visits.status=503;assert.equal((await visit(vp)).queued,true);assert.equal(visits.items.length,1);
 visits.status=422;assert.equal((await visit(vp)).needsReview,true);
 visits.status=0;assert.equal((await visit(vp)).id,77);assert.equal(visits.items.length,0);
 visits.status='race';visits.reply={ok:true,id:78};assert.equal((await visit(vp)).id,78);
 await assert.rejects(visit({...vp,photo_data:'invalid'}),/JPG/);
 const wizard=fs.readFileSync(path.join(__dirname,'../src/PresenceCheckWizard.js'),'utf8');
 assert.match(wizard,/captureTimeRef\.current/,'original capture timestamp reused across retries');
 assert.match(wizard,/return true;\s*}\s*catch\(e\)/,'success acknowledges durable queue completion');
 assert.match(wizard,/markLocalPresenceCompleted\([\s\S]*?\)\.catch\(\(\)=>\{\}\)/,'secondary completion storage cannot fail the wizard after queue persisted');
 console.log('PASS presence offline delivery: offline, 500/503, timeouts, 401/422, queue failures, replay and idempotence');
}
main().catch(e=>{console.error(e);process.exitCode=1});
