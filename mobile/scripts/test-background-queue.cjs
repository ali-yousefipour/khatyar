const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const strip=s=>s.replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'');
(async()=>{
 let clock=100000,owner={id:7},rows=[],net={isConnected:true,isInternetReachable:false},calls=0,prepared=[],opts=[],release=null,registered=false,registrationCount=0,unregistrationCount=0,handler;
 const AppState={currentState:'background',addEventListener:()=>({remove(){}})};
 const ctx={AppState,Date:{now:()=>clock},Math,Promise,getRadioConfig:async()=>({}),isTelemetryProtectedWindow:()=>false,flushDailyTelemetry:async()=>({active:false}),NetInfo:{fetch:async()=>net,addEventListener(){}},
  setTimeout(){},setInterval(){},
  deps:{'./offlineSession':{readVerifiedUser:async()=>owner},'./offline':{pending:async()=>rows},'./api':{
    prepareQueueSession:async id=>{prepared.push(id);return id===owner?.id;},cachedValue:async()=>({queue_batch_limit:4}),setImageTransportConfig(){},
    flushQueuedRequests:async options=>{calls++;opts.push(options);if(release)await release.promise;return 1;}}}};
 vm.createContext(ctx);
 vm.runInContext(strip(read('src/offlineBootstrap.js')).replace(/import\('([^']+)'\)/g,"Promise.resolve(deps['$1'])")+'\nthis.run=runOfflineQueueSync;',ctx);
 assert.equal(await ctx.run(),0,'UI-only trigger remains gated');
 assert.equal(await ctx.run({allowBackground:true}),0,'empty queue requires no HTTP');
 rows=[{owner_user_id:8}];assert.equal(await ctx.run({allowBackground:true}),0,'other account queue is isolated');
 rows=[{owner_user_id:7,delivery_status:'rejected'}];assert.equal(await ctx.run({allowBackground:true}),0,'rejected writes are not retried');
 rows=[{owner_user_id:7,path:'/my/requests'}];net={isConnected:false};
 assert.equal(await ctx.run({allowBackground:true}),0);assert.equal(calls,0);
 net={isConnected:true,isInternetReachable:false};
 let done;release={promise:new Promise(r=>done=r)};
 const first=ctx.run({allowBackground:true,headless:true}),second=ctx.run({allowBackground:true});
 assert.equal(first,second,'all wake paths share single drain');
 done();assert.equal(await first,1);release=null;assert.equal(calls,1);
 assert.equal(opts[0].expectedOwnerId,7);assert.equal(opts[0].maxStartWindowMs,120000);
 assert.ok(prepared.every(x=>x===7));
 assert.equal(await ctx.run({allowBackground:true}),0,'quiet window retained');
 clock+=60000;owner=null;assert.equal(await ctx.run({allowBackground:true}),0);
 Object.assign(ctx,{Platform:{OS:'android'},Constants:{executionEnvironment:'standalone'},
  TaskManager:{isTaskDefined:()=>false,defineTask:(name,fn)=>{if(name==='khatyar-offline-delivery-v1')handler=fn;},isTaskRegisteredAsync:async()=>registered},
  BackgroundTask:{BackgroundTaskResult:{Success:1,Failed:2},registerTaskAsync:async(name,options)=>{assert.equal(options.minimumInterval,15);registered=true;registrationCount++;},unregisterTaskAsync:async()=>{registered=false;unregistrationCount++;}}});
 vm.runInContext(strip(read('src/backgroundQueue.js'))+'\nthis.reg=registerBackgroundQueue;this.unreg=unregisterBackgroundQueue;',ctx);
 assert.equal(typeof handler,'function','task defined without UI');
 assert.equal(await ctx.reg(),false,'headless does not register again');
 AppState.currentState='active';await Promise.all([ctx.reg(),ctx.reg()]);assert.equal(registrationCount,1);
 AppState.currentState='background';owner={id:7};clock+=60000;
 assert.equal(await handler({}),1);assert.equal(calls,2,'native wake executes while backgrounded');
 assert.equal(await handler({error:new Error('failed')}),2);
 await ctx.unreg();assert.equal(unregistrationCount,1);
 const api=read('src/api.js');
 const tokenCode=api.slice(api.indexOf('function queueTokenOwner('),api.indexOf('export async function clearTokens(')).replace(/export /g,'');
 const token=uid=>'x.'+Buffer.from(JSON.stringify({sub:uid})).toString('base64url')+'.x';
 const secure={value:token(7)};
 const a={userCacheEpoch:0,revocationReported:false,tokenWrites:Promise.resolve(),accessToken:null,SecureStore:{getItemAsync:async()=>secure.value},readVerifiedUser:async()=>({id:7})};
 vm.createContext(a);vm.runInContext(tokenCode+'\nthis.prepare=prepareQueueSession;',a);
 assert.equal(await a.prepare(7),true);assert.equal(a.accessToken,token(7));
 a.accessToken=null;secure.value=token(8);assert.equal(await a.prepare(7),false);assert.equal(a.accessToken,null);
 a.revocationReported=true;secure.value=token(7);assert.equal(await a.prepare(7),false);
 assert.match(read('src/location.js'),/finally\{[\s\S]*?runOfflineQueueSync\(\{allowBackground:true\}\)/);
 assert.match(read('src/auth.js'),/unregisterBackgroundQueue\(\)/);
 assert.match(read('src/offline.js'),/expectedOwnerId!=null&&String\(owner\?\.id\)!==String\(expectedOwnerId\)/);
 console.log('PASS independent background delivery, false reachability, empty and foreign queues, authentication, coalescing, WorkManager task lifecycle');
})().catch(error=>{console.error(error);process.exitCode=1;});
