const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const api=fs.readFileSync(path.join(__dirname,'../src/api.js'),'utf8');
const screen=fs.readFileSync(path.join(__dirname,'../src/screens/CheckInScreen.js'),'utf8');
const start=api.indexOf('export async function hasPendingCheckoutForSession(');
const end=api.indexOf('\nasync function restoreEmbeddedQueueAssets',start);
assert.ok(start>0&&end>start,'attendance session queue matcher exists');
const state={items:[]};
const scoped=new Function('pendingOfflineItems',
  api.slice(start,end).replace(/^export /gm,'')+';return hasPendingCheckoutForSession;')(
    async()=>state.items);
(async()=>{
  const open={id:51,client_uuid:'checkin_old'};
  state.items=[
    {path:'/my/checkout',owner_user_id:8,body:{attendance_id:51}},
    {path:'/my/checkout',owner_user_id:7,body:{attendance_id:72}},
  ];
  assert.equal(await scoped(7,open),false,'never adopt another account/session');
  state.items.push({path:'/my/checkout',owner_user_id:7,body:{attendance_id:51}});
  assert.equal(await scoped(7,open),true,'match exact server attendance');
  state.items=[{path:'/my/checkout',owner_user_id:7,body:{checkin_client_uuid:'checkin_old'}}];
  assert.equal(await scoped(7,open),true,'match offline check-in receipt');
  assert.equal(await scoped(7,{id:92,client_uuid:'new_session'}),false,'newer sessions remain open');

  const a=api.indexOf('async function fetchDeliveryReceipt(');
  const b=api.indexOf('\nexport async function flushQueuedRequests',a);
  assert.ok(a>0&&b>a,'durable transport replay exists');
  const cache=new Map(),received=[];
  let reply={ok:true};
  const replay=new Function('restoreEmbeddedQueueAssets','request','AsyncStorage',
    'invalidateCachedValue','attendanceMutationEpoch','publishAttendanceChange',
    'markManualRequestSynced','FileSystem','uploadFile','userCacheEpoch','prepareQueueSession',
    api.slice(a,b)+';return sendPersistedQueueItem;')(
      async body=>body,
      async(path,options)=>{received.push({path,options});return reply;},
      {getItem:async key=>cache.get(key)||null,setItem:async(key,v)=>cache.set(key,v)},
      async()=>{}, {current:0}, ()=>{},async()=>{}, {},async()=>{},0,async owner=>owner===7);
  const item={path:'/my/presence-check',owner_user_id:7,
    client_uuid:'presence_7_local_7',body:{request_id:'local_7_1000000000_1000000500'}};
  await assert.rejects(replay({...item,owner_user_id:8}),/نشست حساب/,'never replay using a different account');
  assert.equal(received.length,0);
  await assert.rejects(replay(item),/رسید معتبر صحت‌سنجی/,
    'HTTP 200 without image database ID must keep the item queued');
  reply={ok:true,id:19};
  const ack=await replay(item);
  assert.equal(ack.id,19);
  const recorded=JSON.parse(cache.get('presence_local_completions_v1'));
  assert.equal(recorded['user:7:local_7_1000000000_1000000500'].status,'done');
  assert.equal(received[0].options.forceNetwork,true,'queue replay cannot requeue itself');
  received.length=0;
  reply={ok:true,found:true,receipt:{ok:true,id:19,duplicate:true}};
  const old={...item,attempts:26};
  assert.equal((await replay(old)).id,19);
  assert.equal(received.length,1,'old receipt is read without retransmitting the two photos');
  assert.match(received[0].path,/delivery-receipt\?kind=presence/);
  reply={ok:true,found:false};
  received.length=0;
  const missing=await replay({...old,delivery_status:'needs_reconciliation'},true,{reconcileOnly:true});
  assert.equal(missing.reconciliationPending,true,'unproven request remains queued');
  assert.equal(received.length,1,'conflict probe never sends a POST');


  assert.match(screen,/hasPendingCheckoutForSession\(user\?\.id,serverOpen\)/,
    'outstanding checkout masks stale server-open snapshot');
  assert.match(screen,/if\(manualEnded\|\|checkoutForOpen\)/,
    'do not resurrect an already locally closed session');
  assert.match(screen,/snapshot&&Object\.prototype\.hasOwnProperty\.call\(snapshot,'open'\)/,
    'only a confirmed server close can clear a stale local session');
  assert.match(screen,/const transient=status===408\|\|status===429/,
    'host outages must be recognized independently of network reachability');
  assert.match(screen,/if\(!transient\|\|await hasPendingAttendanceCheckout\(user\?\.id\)\)/,
    'unauthorized reads or pending checkouts must not allow an unsafe check-in');
  console.log('PASS attendance reconciliation: user/session isolation, historical checkout, durable presence ACK and server-only closure');
})().catch(e=>{console.error(e);process.exitCode=1;});
