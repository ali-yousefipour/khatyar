const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const permissionsSource = read('mobile/src/appItemPermissions.js');
const auth = read('mobile/src/auth.js');
const api = read('mobile/src/api.js');
const checkinScreen = read('mobile/src/screens/CheckInScreen.js');
const offline = read('mobile/src/offline.js');
const radio = read('mobile/src/radio/RadioContext.js');

async function testPermissionRevocation() {
  const storage = new Map();
  let resolveRequest;
  let calls = 0;
  const asyncStorage = {
    getItem: async key => storage.get(key) || null,
    setItem: async (key, value) => { storage.set(key, value); },
    removeItem: async key => { storage.delete(key); },
  };
  const source = permissionsSource
    .replace(/^import .*;\s*$/gm, '')
    .replace(/export /g, '');
  const context = {
    AsyncStorage: asyncStorage,
    request: async () => {
      calls++;
      if (calls === 1) return new Promise(resolve => { resolveRequest = resolve; });
      return { items: ['Dashboard'] };
    },
  };
  vm.createContext(context);
  vm.runInContext(source + '\nthis.api = {readAppItems, refreshAppItems, invalidateAppItems};', context);
  const { readAppItems, refreshAppItems, invalidateAppItems } = context.api;
  const first = refreshAppItems(42);
  await Promise.resolve();
  assert.equal(typeof resolveRequest, 'function');
  await invalidateAppItems(42);
  resolveRequest({items: ['Admin']});
  await assert.rejects(first, /مجوزهای قدیمی/);
  assert.equal(await readAppItems(42), null, 'revoked routes must not be cached');
  assert.deepEqual(Array.from(await refreshAppItems(42)), ['Dashboard']);
  assert.deepEqual(Array.from(await readAppItems(42)), ['Dashboard']);
}


async function testConcurrentPermissionCacheWrites() {
  const storage = new Map();
  let releaseFirstWrite;
  let writeCount = 0;
  let fetchCount = 0;
  const ctx = {
    AsyncStorage: {
      getItem: async key => storage.get(key) || null,
      setItem: async (key, value) => {
        if (++writeCount === 1) await new Promise(resolve => { releaseFirstWrite = resolve; });
        storage.set(key, value);
      },
      removeItem: async key => { storage.delete(key); },
    },
    request: async () => ({ items: [++fetchCount === 1 ? 'OldRole' : 'NewRole'] }),
  };
  vm.createContext(ctx);
  vm.runInContext(permissionsSource.replace(/^import .*;\s*$/gm, '').replace(/export /g, '') +
    '\nthis.api={readAppItems,refreshAppItems,invalidateAppItems};', ctx);
  const first = ctx.api.refreshAppItems(14);
  for (let i = 0; i < 10 && !releaseFirstWrite; i++) await Promise.resolve();
  assert.equal(typeof releaseFirstWrite, 'function');
  const invalidation = ctx.api.invalidateAppItems(14);
  const second = ctx.api.refreshAppItems(14);
  releaseFirstWrite();
  await assert.rejects(first, /مجوزهای قدیمی/);
  await invalidation;
  assert.deepEqual(Array.from(await second), ['NewRole']);
  assert.deepEqual(Array.from(await ctx.api.readAppItems(14)), ['NewRole']);
}


async function testOfflineReplayConcurrency() {
  const queueStore = new Map();
  const user = {id: 23};
  const storage = {
    getItem: async key => queueStore.get(key) || null,
    setItem: async (key, value) => {queueStore.set(key, value);},
    removeItem: async key => {queueStore.delete(key);},
  };
  const ctx = {
    AsyncStorage: storage,
    Network: {getNetworkStateAsync: async () => ({isConnected:true, isInternetReachable:true})},
    FileSystem: {documentDirectory:null},
    readVerifiedUser: async () => user,
  };
  vm.createContext(ctx);
  vm.runInContext(offline.replace(/^import .*;\s*$/gm, '').replace(/export /g, '') +
    '\nthis.queue={enqueue,pending,retryOne,flush};', ctx);
  await ctx.queue.enqueue({path:'/my/requests', client_uuid:'test-replay-23', body:{type:'manual'}});
  user.id=24;
  await assert.rejects(ctx.queue.enqueue({path:'/my/requests',client_uuid:'test-replay-23',body:{type:'manual'}}),/حساب یا مسیر دیگری/);
  user.id=23;
  await assert.rejects(ctx.queue.enqueue({path:'/my/checkout',client_uuid:'test-replay-23',body:{}}),/حساب یا مسیر دیگری/);
  assert.equal((await ctx.queue.pending()).length,1,'duplicate UUID must preserve the original queue item');
  let finishManual;
  let sends = 0;
  const manual = ctx.queue.retryOne('test-replay-23', async () => {
    sends++;
    return new Promise(resolve => {finishManual = resolve;});
  });
  // A queue handoff spans multiple real asynchronous storage boundaries.
  // Wait for the worker rather than assuming it starts within 30 microtasks.
  for(let i=0;i<30&&!finishManual;i++) await new Promise(resolve=>setImmediate(resolve));
  assert.equal(typeof finishManual, 'function', 'manual replay must begin');
  const automatic = ctx.queue.flush(async () => {sends++; return {ok:true};});
  finishManual({ok:true});
  await manual;
  await automatic;
  assert.equal(sends, 1, 'automatic flush must skip an active manual retry');
  assert.equal((await ctx.queue.pending()).length, 0, 'successful retry must leave no queued item');

  await ctx.queue.enqueue({path:'/my/requests', client_uuid:'test-replay-24', body:{type:'manual'}});
  let finishAutomatic;
  const ongoingFlush = ctx.queue.flush(async () => {
    sends++;
    return new Promise(resolve => {finishAutomatic = resolve;});
  }, {force:true});
  // A queue handoff spans multiple real asynchronous storage boundaries.
  // Wait for the worker rather than assuming it starts within 30 microtasks.
  for(let i=0;i<30&&!finishAutomatic;i++) await new Promise(resolve=>setImmediate(resolve));
  assert.equal(typeof finishAutomatic, 'function', 'automatic replay must begin');
  const delayedManual = ctx.queue.retryOne('test-replay-24', async () => {
    sends++;
    return {ok:true};
  });
  const duplicateRejected = assert.rejects(delayedManual, /قبلاً ارسال شده است/);
  finishAutomatic({ok:true});
  await ongoingFlush;
  await duplicateRejected;
  assert.equal(sends, 2, 'manual retry must not resubmit an automatically delivered item');
  await ctx.queue.enqueue({path:'/my/checkout',client_uuid:'checkout-reconcile-23',body:{attendance_id:78}});
  await ctx.queue.flush(async()=>{
    throw Object.assign(new Error('جلسه حضور به تطبیق نیاز دارد.'),{status:409});
  },{force:true});
  let pending=await ctx.queue.pending();
  assert.equal(pending.length,1,'an unresolved checkout must remain durable');
  assert.equal(pending[0].delivery_status,'needs_reconciliation','409 requires reconciliation instead of deleting attendance');
  assert.equal(pending[0].attempts,1,'failed delivery must track attempts');
  await ctx.queue.retryOne('checkout-reconcile-23',async()=>({ok:true,attendance_id:78,check_out:'2026-11-29 07:30:00'}));
  assert.equal((await ctx.queue.pending()).length,0,'a confirmed closed attendance may finally leave the queue');
  await ctx.queue.enqueue({path:'/my/reports',client_uuid:'large-report-23',body:{type:'photo'}});
  await ctx.queue.enqueue({path:'/my/checkin',client_uuid:'checkin-priority-23',body:{line_id:1}});
  const scoped=[];
  await ctx.queue.flush(async item=>{scoped.push(item.path);return {ok:true};},
    {force:true,paths:['/my/checkin','/my/checkout']});
  assert.deepEqual(scoped,['/my/checkin'],'attendance replay must not block on a report upload');
  assert.equal((await ctx.queue.pending()).length,1,'report remains queued after scoped attendance sync');
  assert.equal((await ctx.queue.pending())[0].path,'/my/reports');
  await ctx.queue.flush(async()=>{throw Object.assign(new Error('busy'),{status:429,retryAfterMs:60000});},{force:true});
  const rateLimited=(await ctx.queue.pending())[0];
  assert.ok(rateLimited.server_retry_at>Date.now(),'Retry-After must survive app queue storage');
  let retried=0;
  await ctx.queue.flush(async()=>{retried++;return {ok:true};},{force:true});
  await assert.rejects(ctx.queue.retryOne(rateLimited.client_uuid,async()=>{retried++;return {ok:true};}),e=>e.status===429);
  assert.equal(retried,0,'forced automatic and manual replay cannot bypass server cooldown');
  // Persistent image evidence must stop automatic replay after six failures,
  // but remain available for an explicit, authenticated manual retry.
  await ctx.queue.enqueue({path:'/reports',client_uuid:'bounded-jpeg-replay-23',body:{type:'photo'}});
  let imageAttempts=0;
  for(let n=0;n<8;n++){
    await ctx.queue.flush(async()=>{imageAttempts++;throw Object.assign(new Error('temporary outage'),{status:500});},
      {force:true,paths:['/reports']});
  }
  assert.equal(imageAttempts,6,'the global automatic retry ceiling is six');
  const stuck=(await ctx.queue.pending()).find(x=>x.client_uuid==='bounded-jpeg-replay-23');
  assert.equal(stuck?.delivery_status,'manual_retry','exhausted JPEG upload must remain retrievable');
  await ctx.queue.retryOne(stuck.client_uuid,async()=>({ok:true,id:77}));
  assert.equal((await ctx.queue.pending()).some(x=>x.client_uuid===stuck.client_uuid),false,
    'an explicit successful manual retry clears its own immutable queue record');


}


async function testMultipartQueueDuplicateSafety() {
  const files=new Map([['file:///source-a','YQ=='],['file:///source-b','Yg==']]);
  const store=new Map();
  let failEnqueue=false;
  const fsMock={
    documentDirectory:'file:///permanent/',EncodingType:{Base64:'base64'},
    copyAsync:async ({from,to})=>{files.set(to,files.get(from));},
    moveAsync:async ({from,to})=>{files.set(to,files.get(from));files.delete(from);},
    getInfoAsync:async uri=>({exists:files.has(uri),size:Buffer.from(files.get(uri)||'','base64').length,md5:require('node:crypto').createHash('md5').update(Buffer.from(files.get(uri)||'','base64')).digest('hex')}),
    readAsStringAsync:async uri=>files.get(uri),
    readDirectoryAsync:async()=>[...files.keys()].filter(x=>x.startsWith('file:///permanent/')).map(x=>x.slice('file:///permanent/'.length)),
    deleteAsync:async uri=>files.delete(uri),
  };
  const source=api.slice(api.indexOf('async function queueMultipart('),api.indexOf('\nasync function uploadMultipartXHR'));
  const context={FileSystem:fsMock,readVerifiedUser:async()=>({id:23}),
    AsyncStorage:{getItem:async k=>store.get(k)||null,setItem:async(k,v)=>{if(failEnqueue)throw new Error('queue persistence failed');store.set(k,v);}},
    Network:{getNetworkStateAsync:async()=>({isConnected:true})}};
  vm.createContext(context);
  vm.runInContext(offline.replace(/^import .*;\s*$/gm,'').replace(/export /g,'')+'\n'+source+'\nthis.queueMultipart=queueMultipart;this.pendingRows=pending;',context);
  await context.queueMultipart('/media',{client_uuid:'q_photo_duplicate_1'},'file','file:///source-a','photo.jpg','image/jpeg');
  const original=(await context.pendingRows())[0].fileUri;
  assert.equal(files.get(original),'YQ==');
  await context.queueMultipart('/media',{client_uuid:'q_photo_duplicate_1'},'file','file:///source-b','photo.jpg','image/jpeg');
  assert.equal((await context.pendingRows()).length,1,'duplicate UUID must not add an extra queued upload');
  assert.equal(files.get(original),'YQ==','duplicate upload must not overwrite the original attachment');
  assert.equal(files.size,3,'no duplicate temporary attachment');
  failEnqueue=true;
  await assert.rejects(context.queueMultipart('/media',{client_uuid:'q_photo_failure_2'},'file','file:///source-b','photo.jpg','image/jpeg'),/فضای ذخیره/);
  assert.equal(files.size,3,'failed enqueue must not leak a copied file');
}

async function testCapacityBackpressure() {
  let calls=0;
  const ctx={Date,Math,AbortController,setTimeout,clearTimeout,fetch:async()=>{
    calls++;
    return {ok:false,status:503,headers:{get:key=>key==='retry-after'?'10':null},text:async()=>'<html>capacity</html>'};
  }};
  vm.createContext(ctx);
  const source=api.slice(api.indexOf('let capacityPauseUntil='),api.indexOf('async function decodeApiResponse'));
  vm.runInContext('let userCacheEpoch=0;'+source+'\nthis.transport={fetchTimeout,capacityError,observeCapacity,reset:()=>{capacityPauseUntil=0}};',ctx);
  const transport=ctx.transport;
  const first=await transport.fetchTimeout('https://example.test/api/activity/telemetry',{},1000);
  assert.equal(first.status,503);
  const paused=transport.capacityError();
  assert.equal(paused.status,503);
  assert.ok(paused.retryAfterMs>=9000);
  await assert.rejects(transport.fetchTimeout('https://example.test/api/my/checkin',{},1000),e=>e.status===503&&e.capacityPaused&&e.retryAfterMs>0);
  await assert.rejects(transport.fetchTimeout('https://example.test/api/session/renew',{},1000),e=>e.status===503);
  assert.equal(calls,1,'all independent requests honor shared host backpressure');
  transport.reset();
  transport.observeCapacity({status:429,headers:{get:()=> '2'}});
  assert.equal(transport.capacityError().status,429);
  transport.reset();
  transport.observeCapacity({status:409,headers:{get:()=> '3'}});
  assert.equal(transport.capacityError(),null,'individual request conflicts do not pause API');
  await transport.fetchTimeout('https://example.test/api/my/checkin',{},1000);
  assert.equal(calls,2,'admission resumes once the capacity window expires');
}

(async () => {
  await testCapacityBackpressure();
  await testPermissionRevocation();
  await testOfflineReplayConcurrency();
  await testMultipartQueueDuplicateSafety();
  await testConcurrentPermissionCacheWrites();
  assert.match(auth, /const me=await request\('\/auth\/me',\{noStore:true,timeoutMs:8000\}\)/);
  assert.match(auth, /await invalidateAppItems\(user\.id\)/);
  assert.match(permissionsSource, /invalidating\.has\(key\) \|\| epoch !==/);
  assert.match(auth, /resetAccountCaches\(d\.user\?\.id\)/);
  assert.match(auth, /invalidateAppItems\(normalized\.id\)/);
  assert.match(auth, /queueIfOffline:false,forceNetwork:true,timeoutMs:7000/);
  assert.match(offline, /if\(!owner\?\.id\)throw new Error/);
  assert.match(offline, /!item\.owner_user_id \|\| String\(item\.owner_user_id\)!==String\(owner\.id\)/);
  assert.match(offline, /if\(retryLocks\.has\(key\)\)return retryLocks\.get\(key\)/);
  assert.match(offline, /if\(!isPortrait\(candidate\)&&flushPromise\)await flushPromise/,'manual retry waits for non-portrait automatic replay while portraits stay independent');
  assert.match(offline, /if\(retryLocks\.has\(String\(item\.client_uuid\)\)\)\{if\(attendance\)\{if\(!reconcileConflicts\)break;attendanceBlocked=true;\}continue;\}/);
  assert.match(api, /body:sendBody,auth,retry:false,noStore,timeoutMs,queueIfOffline,forceNetwork/);
  assert.match(api, /if\(receivedHttpResponse\)throw firstError/);
  assert.match(api,/await Promise\.allSettled\(\[\.\.\.pendingCacheWrites\]\)/,'session cleanup must drain outstanding private cache writes');
  assert.match(api,/pendingCacheWrites\.add\(write\)/,'private cache writes must be tracked until completed');
  assert.match(api,/queueIfOffline\&\&\(path===\x27\/my\/checkin\x27\|\|path===\x27\/my\/checkout\x27\)\&\&\(!responseReceived\|\|responseStatus===408\|\|responseStatus===429/,'only idempotent attendance may queue after transport or transient HTTP failures');
  assert.match(radio,/takingRef\.current\|\|recordingRef\.current\|\|uploadingRef\.current/,'PTT acquisition must lock channel controls');
  assert.match(radio,/talkGenerationRef\.current===activeTalkGeneration/,'old radio timers cannot stop newer recordings');
  assert.match(radio,/finally\{if\(uri\)await FileSystem\.deleteAsync\(uri/,'failed radio uploads must delete transient audio');

  assert.match(api, /const id=String\(fields\?\.client_uuid\|\|/,'multipart queue must use original UUID');
  assert.match(api, /Only requests known offline BEFORE the first send enter the queue/);
  assert.match(api, /Number\(item.owner_user_id\)===Number\(userId\)/,'offline checkout must be user scoped');
  assert.match(api,/item.path==='\/my\/checkout' && !\(result\?\.ok===true/,'checkout queue must require a meaningful server ACK');
  assert.match(api,/item.path==='\/my\/checkin' && !\(result\?\.ok===true/,'checkin queue must require an ID-bearing server ACK');
  assert.match(checkinScreen,/attendance_id:sessionId/,'checkout must send its original server session');
  assert.match(checkinScreen,/historicalCheckoutPending/,'stale checkout must not permanently block a valid new checkin');

  assert.match(checkinScreen, /hasPendingAttendanceCheckout\(user\?\.id\)/, 'check-in screen must pass current user to pending checkout verification');
  assert.match(api, /readEpoch!==userCacheEpoch\|\|isAttendanceRead\(path\)/,'asynchronous cache fallback must re-check session');
  assert.match(api, /Date.now\(\)-Number\(j.t\)<=CACHE_MAX_AGE_MS/,'offline cache must expire');
  assert.match(auth, /e\?\.status===403 && \/خروج از حساب کاربری/,'logout must respect explicit administrator policy');

  console.log('Mobile reliability regression checks passed.');
})().catch(error => { console.error(error); process.exitCode = 1; });
