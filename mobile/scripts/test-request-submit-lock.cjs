const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../src/screens/RequestsScreen.js'),'utf8');const start=source.indexOf('  const submit = async'),end=source.indexOf('  return (',start);
const build=new Function('ctx','with(ctx){'+source.slice(start,end)+';return submit;}');
(async()=>{
 let finish,calls=0,done=0;const alerts=[];
 const ctx={submitInFlight:{current:false},cfg:{},manualSelfieRequired:null,leavePolicyReady:false,unit:'daily',fromJ:'1405-09-01',toJd:'1405-09-01',needsSubstitute:false,reqSub:false,sub:null,setBusy:()=>{},user:{id:1},type:'annual',reason:'test',request:()=>{calls++;return new Promise(r=>finish=r);},Alert:{alert:(...a)=>alerts.push(a)},onDone:()=>done++};
 const submit=build(ctx);await submit();assert.equal(calls,0,'unknown regional leave policy blocks daily annual leave');assert.equal(alerts.at(-1)[0],'سیاست مرخصی مشخص نیست');
 ctx.leavePolicyReady=true;const first=submit();await submit();assert.equal(calls,1,'concurrent submission sends once');finish({id:9});await first;assert.equal(done,1);assert.equal(ctx.submitInFlight.current,false);
 ctx.request=async()=>{throw Error('offline');};await submit();assert.equal(ctx.submitInFlight.current,false,'failure unlocks form');assert.equal(done,1,'failure does not navigate away');
 let staleSent=false;Object.assign(ctx,{needsSubstitute:true,subLoading:true,reqSub:false,sub:{id:3,available:true},request:async()=>{staleSent=true;return{id:10};}});
 await submit();assert.equal(staleSent,false,'do not submit previous selection while the new date range is being checked');
 console.log('PASS requests: leave policy guard, submit lock and stale substitute protection');
})().catch(error=>{console.error(error);process.exitCode=1;});
