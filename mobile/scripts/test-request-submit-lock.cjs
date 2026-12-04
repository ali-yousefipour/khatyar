const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../src/screens/RequestsScreen.js'),'utf8');const start=source.indexOf('  const submit = async'),end=source.indexOf('  return (',start);
const build=new Function('ctx','with(ctx){'+source.slice(start,end)+';return submit;}');
(async()=>{
 let finish,calls=0,done=0;
 const ctx={submitInFlight:{current:false},cfg:{},unit:'daily',fromJ:'1405-09-01',toJd:'1405-09-01',needsSubstitute:false,reqSub:false,sub:null,setBusy:()=>{},user:{id:1},type:'annual',reason:'test',request:()=>{calls++;return new Promise(r=>finish=r);},Alert:{alert:()=>{}},onDone:()=>done++};
 const submit=build(ctx);const first=submit();await submit();assert.equal(calls,1);finish({id:9});await first;assert.equal(done,1);assert.equal(ctx.submitInFlight.current,false);
 ctx.request=async()=>{throw Error('offline');};await submit();assert.equal(ctx.submitInFlight.current,false,'failure unlocks form');assert.equal(done,1,'failure does not navigate away');
 let staleSent=false;Object.assign(ctx,{needsSubstitute:true,subLoading:true,reqSub:false,sub:{id:3,available:true},request:async()=>{staleSent=true;return{id:10};}});
 await submit();assert.equal(staleSent,false,'do not submit previous selection while the new date range is being checked');
 Object.assign(ctx,{needsSubstitute:false,subLoading:false});
 const alerts=[];Object.assign(ctx,{cfg:{manual:true},theDate:'1405-09-01',selfie:'data:image/jpeg;base64,fixture',manualKind:'both',inTime:'08:00',outTime:'14:00',applyManualRequestLocally:async()=>{throw Error('disk full');},Alert:{alert:(...a)=>alerts.push(a)}});
 ctx.request=async()=>({id:9});await submit();assert.equal(done,2,'server ACK remains successful when local projection fails');assert.equal(alerts[0][0],'درخواست ثبت شد');assert.match(alerts[0][1],/دوباره ثبت نکنید/);
 ctx.request=async()=>({queued:true});await submit();assert.equal(done,3,'durable queue ACK remains successful');assert.equal(alerts[1][0],'در صف ارسال');assert.doesNotMatch(alerts[1][1],/تردد شما به‌صورت موقت لحاظ شده/);
 console.log('PASS requests: concurrent taps coalesced, success/failure releases lock');
})().catch(error=>{console.error(error);process.exitCode=1;});
