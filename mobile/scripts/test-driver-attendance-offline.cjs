const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..','src');
const source=fs.readFileSync(path.join(root,'linecache.js'),'utf8').replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'');
const storage=new Map(),files=new Map(),calls=[];let owner={id:7},failure=false,revision='r1',hold=null,lookupError=null;
const plate='71ت413-12',large={drivers:Array.from({length:9000},(_,i)=>({id:i+1,national_id:String(i).padStart(10,'0'),first_name:'راننده '+i,last_name:'آزمایشی',mobile:'00000000000',extra:'x'.repeat(180)})),vehicles:Array.from({length:9000},(_,i)=>({id:i+1,plate:i===8999?plate:`${String(i%100).padStart(2,'0')}ت${String(i%1000).padStart(3,'0')}-${String(i%10)}2`})),lines:[{id:2}],bills:[],temp_lines:[]};
const AsyncStorage={getItem:async k=>storage.get(k)??null,setItem:async(k,v)=>{if(Buffer.byteLength(v)>1024*1024)throw Error('CursorWindow');storage.set(k,v);},removeItem:async k=>storage.delete(k),getAllKeys:async()=>[...storage.keys()],multiRemove:async keys=>keys.forEach(k=>storage.delete(k))};
const FileSystem={documentDirectory:'file:///private/',writeAsStringAsync:async(k,v)=>{if(failure)throw Error('disk full');files.set(k,v);},readAsStringAsync:async k=>{if(!files.has(k))throw Error('missing');return files.get(k);},moveAsync:async({from,to})=>{files.set(to,files.get(from));files.delete(from);},deleteAsync:async k=>files.delete(k),readDirectoryAsync:async()=>[...files.keys()].map(k=>k.split('/').pop())};
let pageMode=false,badPage=false;
let response=()=>({...large,versioned:true,revision,scope:'scope-'+owner.id,etag:'"'+revision+'"'});
const request=async(p,o)=>{calls.push([p,o]);if(p.startsWith('/search?')){if(lookupError)throw lookupError;return {type:'vehicle',vehicle:{id:24,plate:'67ت933-12'},drivers:[]};}if(hold)return hold;if(o?.headers?.['If-None-Match']==='"'+revision+'"')return {notModified:true,etag:'"'+revision+'"'};if(pageMode){const offset=Number(new URL('https://example.invalid'+p).searchParams.get('offset')||0);const batch=response();return {...batch,revision:badPage&&offset>0?'changed':batch.revision,drivers:large.drivers.slice(offset,offset+750),vehicles:offset?[]:large.vehicles,next_offset:offset+750<large.drivers.length?offset+750:null};}return response();};
const ctx={AsyncStorage,FileSystem,request,readVerifiedUser:async()=>owner,Date,Map,Promise,Number,String,JSON,Math,encodeURIComponent,setTimeout:()=>1,clearTimeout:()=>{}};
vm.createContext(ctx);vm.runInContext(source+'\nthis.cache={refreshSearchCache,readSearchCacheEntry,offlineSearch,lookupTaxiOrDriver,clearSearchCache};',ctx);
(async()=>{
 const c=ctx.cache;
 await c.refreshSearchCache(true);const pointer=JSON.parse(storage.get('search_cache_v2:7'));
 assert.ok(pointer.file&&files.size===1,'large dataset is stored as a private file, not a huge AsyncStorage row');
 assert.equal((await c.readSearchCacheEntry()).data.drivers.length,9000);
 assert.equal((await c.offlineSearch('0000008999','nid'))[0].id,9000);
 assert.equal((await c.offlineSearch('0000008999','nid')).length,1);
 assert.equal((await c.offlineSearch(plate,'plate'))[0].id,9000,'exact cached plate lookup stays fast with equally large driver and vehicle snapshots');
 assert.equal((await c.offlineSearch('71ت414-12','plate')).length,0);
 const before=calls.length;let hit=await c.lookupTaxiOrDriver('67ت933-12','plate');
 assert.equal(hit.source,'server');assert.match(calls[before][0],/^\/search\?plate=/);assert.equal(calls.length,before+1,'miss does not block on full cache');
 lookupError=Object.assign(new Error('offline'),{status:503});await assert.rejects(c.lookupTaxiOrDriver('67ت933-12','plate'),/offline/);lookupError=null;
 await c.refreshSearchCache(true);assert.equal(JSON.parse(storage.get('search_cache_v2:7')).file,pointer.file,'304 updates only the pointer');
 revision='r2';pageMode=true;badPage=true;await c.refreshSearchCache(true);assert.equal((await c.readSearchCacheEntry()).revision,'r1','mixed revisions must never be published');badPage=false;await c.refreshSearchCache(true);assert.equal((await c.readSearchCacheEntry()).data.drivers.length,9000,'all 12 pages were assembled');assert.equal((await c.readSearchCacheEntry()).revision,'r2');
 revision='r3';failure=true;await c.refreshSearchCache(true);assert.equal((await c.readSearchCacheEntry()).revision,'r2','failed write preserves last verified snapshot');failure=false;
 owner={id:8};assert.equal((await c.offlineSearch(plate,'plate')).length,0,'foreign account cannot read file');
 owner={id:7};let release;hold=new Promise(r=>release=r);const task=c.refreshSearchCache(true);await new Promise(r=>setImmediate(r));await c.clearSearchCache(7);release(response());await task;assert.equal(await c.readSearchCacheEntry(),null);assert.equal(files.size,0,'logout clears owned files and late refresh cannot restore them');
 console.log('PASS driver cache: 9000 drivers and vehicles, 12 pages, mixed revision rejection, file storage, exact lookups, focused server fallback, failed-write recovery, owner isolation, concurrent logout');
})().catch(e=>{console.error(e);process.exitCode=1;});
// Online driver attendance must hit the API first; only offline/transient failures enter the durable queue.
const api=fs.readFileSync(path.join(root,'api.js'),'utf8');
const helperStart=api.indexOf('const isDriverAttendanceWrite='),helperEnd=api.indexOf('function isQueueableWrite(',helperStart);
const durableStart=api.indexOf('export async function submitDurableDriverAttendance('),durableEnd=api.indexOf('export async function postOrQueue(',durableStart);
assert.ok(helperStart>=0&&durableStart>=0);
(async()=>{
 const state={items:[],connected:true,failure:null,attempts:0,requestCalls:0,receipt:null,enqueueFailure:false};
 const driver=new Function('userCacheEpoch','readVerifiedUser','eventBody','enqueue','Network','request','pendingOfflineItems','fetchDeliveryReceipt',api.slice(helperStart,helperEnd)+api.slice(durableStart,durableEnd).replace('export async function','async function')+';return {submitDurableDriverAttendance,validateDriverAttendanceReceipt};')(
  0,async()=>({id:7}),body=>({...body,client_uuid:'driver_test_uuid_01',client_time:123}),
  async item=>{if(state.enqueueFailure)throw Error('disk full');state.items.push({...item,owner_user_id:7});},
  {getNetworkStateAsync:async()=>({isConnected:state.connected,isInternetReachable:state.connected})},
  async(path,options)=>{state.requestCalls++;assert.equal(options.forceNetwork,true);assert.equal(options.queueIfOffline,true);assert.equal(options.body.client_uuid,'driver_test_uuid_01');if(state.failure)throw Object.assign(Error('server unavailable'),{status:state.failure});return {ok:true,id:23,driver_id:42,client_uuid:options.body.client_uuid};},
  async()=>state.items,async()=>state.receipt);
 const body={driver_id:42,lat:36,lng:59};
 const online=await driver.submitDurableDriverAttendance('/attendance',body);
 assert.equal(online.id,23);assert.equal(state.requestCalls,1,'online check-in is sent directly');assert.equal(state.items.length,0,'successful online check-in is not queued');
 state.connected=false;state.requestCalls=0;
 const offline=await driver.submitDurableDriverAttendance('/attendance/exit',{...body,attendance_id:23});
 assert.equal(offline.queued,true);assert.equal(state.requestCalls,0,'known offline state skips network wait');assert.equal(state.items.length,1);
 state.items=[];state.connected=true;state.failure=503;
 const degraded=await driver.submitDurableDriverAttendance('/attendance',body);
 assert.equal(degraded.queued,true);assert.equal(state.requestCalls,1,'server failure is attempted directly first');assert.equal(state.items.length,1,'transient server failure falls back to durable queue');
 state.items=[];state.failure=422;
 await assert.rejects(driver.submitDurableDriverAttendance('/attendance',body),/server unavailable/);
 assert.equal(state.items.length,0,'validation errors are not queued');
 state.failure=503;state.receipt={ok:true,id:23,driver_id:42,client_uuid:'driver_test_uuid_01'};
 const reconciled=await driver.submitDurableDriverAttendance('/attendance',body);
 assert.equal(reconciled.id,23);assert.equal(state.items.length,0,'lost ACK reconciles receipt before queue fallback');
 state.receipt=null;state.failure=503;state.enqueueFailure=true;
 await assert.rejects(driver.submitDurableDriverAttendance('/attendance',body),/disk full/);
 state.enqueueFailure=false;
 await assert.rejects(driver.submitDurableDriverAttendance('/attendance/exit',body),/شناسه جلسه/);
 assert.throws(()=>driver.validateDriverAttendanceReceipt('/attendance/exit',{driver_id:42,attendance_id:23},{ok:true,id:24,driver_id:42}),/رسید/);
 const radio=fs.readFileSync(path.join(root,'radio/RadioContext.js'),'utf8');
 const server=fs.readFileSync(path.join(root,'../../php/app/radio-api-v2.php'),'utf8');
 assert.match(radio,/uploadFile\('\/radio-api-v2\.php\?op=send'/,'radio audio uses centralized authenticated multipart transport');
 assert.match(radio,/timeoutMs:30000,queueIfOffline:true/,'radio audio can be durably queued when offline');
 assert.match(server,/INTERVAL 120 SECOND/,'radio upload grace covers slow mobile finalization and transfer');
 console.log('PASS driver attendance: direct online send, offline fallback, transient server fallback, receipt reconciliation and validation; radio: authenticated AAC multipart delivery and upload grace');
})().catch(e=>{console.error(e);process.exitCode=1;});
