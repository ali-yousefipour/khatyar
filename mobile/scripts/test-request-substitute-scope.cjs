const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const source=fs.readFileSync(require('path').join(__dirname,'../src/screens/RequestsScreen.js'),'utf8');
const expression=source.match(/const needsSubstitute\s*=\s*([^;]+);/)[1];
for(const subExempt of [null,true,false])for(const type of ['annual','sick','mission','overtime','manual'])for(const unit of ['daily','hourly'])assert.equal(vm.runInNewContext(expression,{type,unit,subExempt}),subExempt===false&&type==='annual'&&unit==='daily',type+'/'+unit+'/'+subExempt);
assert.ok(source.includes("!leavePolicyReady) return Alert.alert('سیاست مرخصی مشخص نیست'"),'daily annual leave must wait for server or valid cached regional policy');
assert.ok(source.includes('setLeavePolicyRetry(value=>value+1)'),'unavailable regional policy must be retryable');
console.log('PASS mobile substitute selector gate: daily annual leave only');

const configStart=source.indexOf('  // بارگذاری تنظیم الزام جایگزین'),configEnd=source.indexOf('  // وقتی بازهٔ تاریخ',configStart);
const loadStart=source.indexOf('  const loadSubs = async'),loadEnd=source.indexOf('  const pickAttach',loadStart);
const flush=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
 let cleanup,resolveConfig;
 const values=[];
 const config={user:{id:7},leavePolicyRetry:0,useEffect:fn=>{cleanup=fn();},request:()=>new Promise(resolve=>resolveConfig=resolve),setReqSub:v=>values.push(['required',v]),setSubExempt:v=>values.push(['exempt',v]),setLeavePolicyReady:v=>values.push(['ready',v]),setLeavePolicyLoading:v=>values.push(['loading',v]),setLeavePolicyError:v=>values.push(['error',v]),setManualSelfiePolicy:v=>values.push(['policy',v]),setSelfie:v=>values.push(['selfie',v])};
 new Function('ctx','with(ctx){'+source.slice(configStart,configEnd)+'}')(config);
 const initial=values.length;cleanup();resolveConfig({leave_require_substitute:true,leave_substitute_exempt:false});await flush();
 assert.equal(values.length,initial,'old account config cannot update unmounted form');
 let resolveList;const writes=[];
 const ctx={user:{id:7},type:'annual',unit:'daily',fromJ:'1405-09-01',toJd:'1405-09-02',theDate:'',needsSubstitute:true,substituteLoadEpoch:{current:0},
  useEffect:fn=>{cleanup=fn();},request:(url,options)=>{assert.deepEqual(options,{noStore:true,forceNetwork:true,queueIfOffline:false},'availability must not fall back to stale offline permissions');return new Promise(resolve=>resolveList=resolve);},setSubLoading:v=>writes.push(['loading',v]),setSubs:v=>writes.push(['list',v]),setSub:v=>writes.push(['selection',v]),setSubOpen:()=>{}};
 const make=new Function('ctx','with(ctx){'+source.slice(loadStart,loadEnd)+';return loadSubs;}');
 make(ctx);assert.equal(typeof cleanup,'function');const before=writes.length;cleanup();resolveList({substitutes:[{id:3}]});await flush();
 assert.equal(writes.length,before,'late list/finally cannot change unmounted or replaced date range');
 const load=make(ctx);resolveList({substitutes:[{id:4}]});await flush();
 assert.ok(writes.some(([kind,value])=>kind==='list'&&value[0]?.id===4),'current date response must populate list');
 let failure;ctx.request=()=>new Promise((_,reject)=>failure=reject);const pending=load();const count=writes.length;cleanup();failure(Error('network'));await pending;
 assert.equal(writes.length,count,'late error/finally must be ignored too');
 console.log('PASS substitute lifecycle: account config, unmount, stale success/error and current response');
})().catch(error=>{console.error(error);process.exitCode=1;});
