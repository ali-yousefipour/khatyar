const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../src/screens/RequestsScreen.js'),'utf8');const start=source.indexOf('  const submit = async'),end=source.indexOf('  return (',start);
const build=new Function('ctx','with(ctx){'+source.slice(start,end)+';return submit;}');
(async()=>{
 let finish,calls=0,done=0;
 const ctx={submitInFlight:{current:false},cfg:{},manualSelfieRequired:null,unit:'daily',fromJ:'1405-09-01',toJd:'1405-09-01',needsSubstitute:false,reqSub:false,sub:null,setBusy:()=>{},user:{id:1},type:'annual',reason:'test',request:()=>{calls++;return new Promise(r=>finish=r);},Alert:{alert:()=>{}},onDone:()=>done++};
 const submit=build(ctx);const first=submit();await submit();assert.equal(calls,1);finish({id:9});await first;assert.equal(done,1);assert.equal(ctx.submitInFlight.current,false);
 ctx.request=async()=>{throw Error('offline');};await submit();assert.equal(ctx.submitInFlight.current,false,'failure unlocks form');assert.equal(done,1,'failure does not navigate away');
 let staleSent=false;Object.assign(ctx,{needsSubstitute:true,subLoading:true,reqSub:false,sub:{id:3,available:true},request:async()=>{staleSent=true;return{id:10};}});
 await submit();assert.equal(staleSent,false,'do not submit previous selection while the new date range is being checked');
 Object.assign(ctx,{needsSubstitute:false,subLoading:false});
 const alerts=[];Object.assign(ctx,{cfg:{manual:true},manualSelfieRequired:true,requestUserId:{current:1},setManualSelfiePolicy:()=>{},cachedValue:async()=>null,theDate:'1405-09-01',selfie:'data:image/jpeg;base64,fixture',manualKind:'both',inTime:'08:00',outTime:'14:00',applyManualRequestLocally:async()=>{throw Error('disk full');},Alert:{alert:(...a)=>alerts.push(a)}});
 ctx.request=async(path)=>path==='/my/app-config'?{manual_attendance_selfie:true}:{id:9};await submit();assert.equal(done,2,'server ACK remains successful when local projection fails');assert.equal(alerts[0][0],'درخواست ثبت شد');assert.match(alerts[0][1],/دوباره ثبت نکنید/);
 ctx.request=async(path)=>path==='/my/app-config'?{manual_attendance_selfie:true}:{queued:true};await submit();assert.equal(done,3,'durable queue ACK remains successful');assert.equal(alerts[1][0],'در صف ارسال');assert.doesNotMatch(alerts[1][1],/تردد شما به‌صورت موقت لحاظ شده/);
 // Regression: fresh policy wins over an opposite stale state.
 let posted=[];
 ctx.applyManualRequestLocally=async()=>{};
 ctx.selfie=null;ctx.manualSelfieRequired=true;
 ctx.request=async(path,options)=>{if(path==='/my/app-config')return{manual_attendance_selfie:false};posted.push(options);return{id:10};};
 await submit();assert.equal(posted.length,1);assert.equal('selfie_data' in posted[0].body,false);assert.equal(posted[0].queueIfOffline,true);
 ctx.manualSelfieRequired=false;ctx.request=async(path,options)=>{if(path==='/my/app-config')return{manual_attendance_selfie:true};posted.push(options);return{id:11};};
 await submit();assert.equal(posted.length,1);assert.equal(alerts.at(-1)[0],'تصویر سلفی لازم است');assert.equal(ctx.submitInFlight.current,false);
 // Offline known policy permits queue without selfie only if disabled.
 ctx.request=async(path,options)=>{if(path==='/my/app-config')throw Error('offline');posted.push(options);return{queued:true};};
 await submit();assert.equal(posted.length,2);assert.equal(posted.at(-1).queueIfOffline,true);
 ctx.manualSelfieRequired=true;await submit();assert.equal(posted.length,2);assert.equal(alerts.at(-1)[0],'تصویر سلفی لازم است');
 // Unknown policy: server can decide online, but no speculative offline attendance.
 ctx.manualSelfieRequired=null;await submit();assert.equal(posted.length,3);assert.equal(posted.at(-1).queueIfOffline,false);
 ctx.cachedValue=async()=>({manual_attendance_selfie:false});await submit();assert.equal(posted.length,4);assert.equal(posted.at(-1).queueIfOffline,true);
 console.log('PASS requests: submit lock, receipt handling, fresh and offline selfie policy');
})().catch(error=>{console.error(error);process.exitCode=1;});
