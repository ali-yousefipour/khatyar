const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../src/offline.js'),'utf8')
  .replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'');
const store=new Map(),record=[];
const ctx={
  Date,Math,JSON,Array,Set,Map,Promise,String,Number,
  AsyncStorage:{
    getItem:async key=>store.get(key)||null,
    setItem:async(key,value)=>{store.set(key,value);},
    removeItem:async key=>store.delete(key)
  },
  Network:{getNetworkStateAsync:async()=>({isConnected:true,isInternetReachable:true})},
  FileSystem:{documentDirectory:'file:///documents/',EncodingType:{Base64:'base64'},
    getInfoAsync:async()=>({exists:true}),
    writeAsStringAsync:async()=>{},deleteAsync:async()=>{}},
  readVerifiedUser:async()=>({id:7})
};
vm.createContext(ctx);
vm.runInContext(source+'\nthis.queue={enqueue,pending,flush,retryOne};',ctx);
(async()=>{
  const queue=ctx.queue;
  await queue.enqueue({path:'/my/checkout',client_uuid:'exitA',body:{checkin_client_uuid:'entryA'}});
  await queue.enqueue({path:'/my/checkin',client_uuid:'entryA',body:{client_uuid:'entryA'}});
  const first=await queue.flush(async item=>{
    record.push(item.path);
    if(item.path==='/my/checkin')throw Object.assign(Error('transient'),{status:503});
    return {ok:true,check_out:'2026-11-29 11:00:00'};
  },{force:true});
  assert.equal(first,0);
  assert.deepEqual(record,['/my/checkin'],'checkout must not follow failed check-in');
  assert.equal((await queue.pending()).length,2);
  await assert.rejects(queue.retryOne('exitA',async()=>{throw Error('must not send');}),/رسید ثبت ورود مرتبط/);
  assert.equal((await queue.pending()).length,2);
  record.length=0;
  const second=await queue.flush(async item=>{
    record.push(item.path);
    return item.path==='/my/checkin'?{ok:true,id:91}:{ok:true,check_out:'2026-11-29 11:00:00'};
  },{force:true});
  assert.equal(second,2);
  assert.deepEqual(record,['/my/checkin','/my/checkout']);
  assert.equal((await queue.pending()).length,0);
  await queue.enqueue({path:'/my/checkout',client_uuid:'unrelated',body:{attendance_id:123}});
  const third=await queue.flush(async item=>{record.push(item.client_uuid);return {ok:true,check_out:'2026-11-29 13:00:00'};},{force:true});
  assert.equal(third,1,'independent historic checkout must remain replayable');
  assert.equal((await queue.pending()).length,0);
  await queue.enqueue({path:'/my/checkout',client_uuid:'old-exit',body:{attendance_id:91}});
  await queue.enqueue({path:'/my/checkin',client_uuid:'next-entry',body:{client_uuid:'next-entry'}});
  const chronological=[];
  await queue.flush(async item=>{chronological.push(item.client_uuid);return {ok:true};},{force:true});
  assert.deepEqual(chronological,['old-exit','next-entry'],
    'an earlier session must close before a later unrelated check-in');
  assert.equal((await queue.pending()).length,0);
  await queue.enqueue({path:'/my/checkout',client_uuid:'disputed-exit',body:{attendance_id:222}});
  await queue.enqueue({path:'/my/checkin',client_uuid:'next-after-dispute',body:{client_uuid:'next-after-dispute'}});
  const sentOnConflict=[];
  await queue.flush(async item=>{
    sentOnConflict.push(item.client_uuid);
    if(item.path==='/my/checkout')throw Object.assign(Error('session conflict'),{status:409});
    return {ok:true,id:345};
  },{force:true});
  assert.deepEqual(sentOnConflict,['disputed-exit'],
    'a 409 must suspend later attendance instead of cascading duplicate-open errors');
  const conflicting=await queue.pending();
  assert.equal(conflicting.length,2);
  assert.equal(conflicting[0].delivery_status,'needs_reconciliation');
  // In production, a disputed attendance stream must not block independent
  // reports/checklists. Recovery probes are read-only and preserve the old UUID.
  await queue.enqueue({path:'/checklist/durable',client_uuid:'checklist-independent',body:{client_uuid:'checklist-independent'}});
  const attempts=[];
  await queue.flush(async(item,mode)=>{
    attempts.push([item.client_uuid,!!mode?.reconcileOnly]);
    if(mode?.reconcileOnly)return {queued:true,reconciliationPending:true};
    return {ok:true,id:99};
  },{force:true,reconcileConflicts:true});
  assert.deepEqual(attempts,[['disputed-exit',true],['checklist-independent',false]]);
  assert.equal((await queue.pending()).length,2,'unproven exit and dependent attendance are retained');
  const recovered=[];
  await queue.flush(async(item,mode)=>{
    recovered.push([item.client_uuid,!!mode?.reconcileOnly]);
    return item.client_uuid==='disputed-exit'?{ok:true,attendance_id:222,check_out:'2026-11-29 11:00:00'}:{ok:true,id:345};
  },{force:true,reconcileConflicts:true});
  assert.deepEqual(recovered,[['disputed-exit',true],['next-after-dispute',false]]);
  assert.equal((await queue.pending()).length,0,'proven old exit unblocks attendance without replay');
  await queue.enqueue({path:'/my/checkout',client_uuid:'exhausted-exit',body:{attendance_id:345}});
  await queue.enqueue({path:'/my/checkin',client_uuid:'later-entry',body:{client_uuid:'later-entry'}});
  for(let i=0;i<6;i++)await queue.flush(async item=>{
    assert.equal(item.client_uuid,'exhausted-exit');
    throw Object.assign(Error('server busy'),{status:503});
  },{force:true,reconcileConflicts:true});
  assert.equal((await queue.pending())[0].delivery_status,'manual_retry');
  await queue.enqueue({path:'/checklist/durable',client_uuid:'independent',body:{}});
  const afterExhaustion=[];
  await queue.flush(async item=>{afterExhaustion.push(item.client_uuid);return {ok:true};},{force:true,reconcileConflicts:true});
  assert.deepEqual(afterExhaustion,['independent']);
  await assert.rejects(queue.retryOne('later-entry',async()=>{throw Error('must not send');}),/تردد قدیمی‌تر/);
  const filtered=[];
  await queue.flush(async item=>{filtered.push(item.client_uuid);return {ok:true};},{force:true,paths:['/my/checkin'],reconcileConflicts:true});
  assert.deepEqual(filtered,[]);
  await queue.retryOne('exhausted-exit',async()=>({ok:true}));
  await queue.retryOne('later-entry',async()=>({ok:true}));
  assert.equal((await queue.pending()).length,0);
  await queue.enqueue({path:'/my/checkout',client_uuid:'pending-exit',body:{attendance_id:345}});
  await queue.enqueue({path:'/my/checkin',client_uuid:'following-entry',body:{}});
  const stillPending=[];
  await queue.flush(async item=>{stillPending.push(item.client_uuid);return {queued:true};},{force:true,reconcileConflicts:true});
  assert.deepEqual(stillPending,['pending-exit']);
  assert.equal((await queue.pending()).length,2);
  assert.equal(await queue.flush(async()=>null,{force:true,reconcileConflicts:true}),0);
  assert.equal((await queue.pending()).length,2,'missing server ACK must preserve every attendance');
  await queue.retryOne('pending-exit',async()=>({ok:true}));
  await queue.retryOne('following-entry',async()=>({ok:true}));
  assert.equal((await queue.pending()).length,0);
  let unblock;
  let entered;
  const blocked=new Promise(resolve=>{unblock=resolve;});
  const started=new Promise(resolve=>{entered=resolve;});
  await queue.enqueue({path:'/checklist/durable',client_uuid:'queue-blocker',body:{}});
  const backgroundFlush=queue.flush(async item=>{
    if(item.client_uuid==='queue-blocker'){entered();await blocked;}
    return {ok:true,id:700};
  },{force:true});
  await started;
  await queue.enqueue({path:'/attendance/exit',client_uuid:'urgent-exit',body:{driver_id:7,attendance_id:701}});
  let urgentSent=false;
  const urgentReceipt=await queue.retryOne('urgent-exit',async item=>{
    urgentSent=true;
    return {ok:true,id:701,driver_id:7,client_uuid:item.client_uuid};
  },{},false,true);
  assert.equal(urgentSent,true,'urgent driver exit must bypass an unrelated active queue drain');
  assert.equal(urgentReceipt.id,701);
  unblock();
  await backgroundFlush;
  assert.equal((await queue.pending()).length,0);
  const api=fs.readFileSync(path.join(__dirname,'../src/api.js'),'utf8');
  assert.ok(api.includes("request(path,{method:'POST',body:payload,noStore:true,queueIfOffline:true,forceNetwork:true,timeoutMs:12000})"),'online attendance must use direct network delivery before queue fallback');
  assert.ok(!api.includes('retryQueuedRequest(payload.client_uuid,{urgent:true})'),'online attendance must not wait for the offline queue');
  assert.ok(api.includes('false,urgent'));
  console.log('PASS offline check-in/checkout: dependent ACK, chronological sessions, blocked 409 cascade, manual retry and urgent driver-exit bypass');
})().catch(err=>{console.error(err);process.exitCode=1;});
