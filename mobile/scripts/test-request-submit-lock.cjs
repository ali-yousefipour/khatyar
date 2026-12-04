const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../src/screens/RequestsScreen.js'),'utf8');const start=source.indexOf('  const submit = async'),end=source.indexOf('  return (',start);
const build=new Function('ctx','with(ctx){'+source.slice(start,end)+';return submit;}');
(async()=>{
 let finish,calls=0,done=0;
 const ctx={submitInFlight:{current:false},cfg:{},unit:'daily',fromJ:'1405-09-01',toJd:'1405-09-01',needsSubstitute:false,reqSub:false,sub:null,setBusy:()=>{},user:{id:1},type:'annual',reason:'test',request:()=>{calls++;return new Promise(r=>finish=r);},Alert:{alert:()=>{}},onDone:()=>done++};
 const submit=build(ctx);const first=submit();await submit();assert.equal(calls,1);finish({id:9});await first;assert.equal(done,1);assert.equal(ctx.submitInFlight.current,false);
 ctx.request=async()=>{throw Error('offline');};await submit();assert.equal(ctx.submitInFlight.current,false,'failure unlocks form');assert.equal(done,1,'failure does not navigate away');
 console.log('PASS requests: concurrent taps coalesced, success/failure releases lock');
})().catch(error=>{console.error(error);process.exitCode=1;});
