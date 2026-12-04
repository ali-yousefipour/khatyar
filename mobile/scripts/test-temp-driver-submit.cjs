const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../src/screens/TempDriversScreen.js'),'utf8');
const block=source.slice(source.indexOf('  const add = async'),source.indexOf('  const removeTemp'));
const create=new Function('adding','chosenDriverIds','lineId','setBusy','request','found','vehicleFound','codeInLine','note','Alert','faNum','setLineId','setCodeInLine','setNote','lookup','lookupVehicle',block+';return add;');
function fixture(request){const alerts=[],guard={current:false};return {alerts,guard,add:create(guard,()=>[1],2,()=>{},request,null,null,'','',{alert:(...a)=>alerts.push(a)},String,()=>{},()=>{},()=>{},async()=>{},async()=>{})};}
(async()=>{
 let resolve,calls=0;const good=fixture(()=>{calls++;return new Promise(r=>resolve=r);});
 const first=good.add();await good.add();assert.equal(calls,1);resolve({ok:true,added_count:1});await first;assert.equal(good.alerts[0][0],'ثبت شد');assert.equal(good.guard.current,false);
 for(const result of [{ok:true,added_count:0},{ok:true},{ok:true,added_count:2}]){const bad=fixture(async()=>result);await bad.add();assert.equal(bad.alerts[0][0],'خطا');assert.equal(bad.guard.current,false);}
 const timeout=fixture(async()=>{throw Error('timeout');});await timeout.add();assert.match(timeout.alerts[0][1],/ممکن است ثبت انجام شده باشد/);assert.equal(timeout.guard.current,false);
 console.log('PASS temp-driver submission: single flight, confirmed count, invalid response, ambiguous failure');
})().catch(e=>{console.error(e);process.exitCode=1;});
