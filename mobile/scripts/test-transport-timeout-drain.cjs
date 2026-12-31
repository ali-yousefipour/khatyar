const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const api=fs.readFileSync(path.join(__dirname,'../src/api.js'),'utf8');
const start=api.indexOf('async function fetchTimeout('),end=api.indexOf('\nfunction retryAfterMilliseconds',start);
assert.ok(start>=0&&end>start);
const factory=new Function('AbortController','setTimeout','clearTimeout','fetch','capacityError','observeCapacity','observeConnection','userCacheEpoch',api.slice(start,end)+';return fetchTimeout;');
async function scenario(stuck){
 const timers=new Map();let next=0,finish,signal,capacityObservations=0;
 const f=factory(AbortController,(fn,ms)=>{timers.set(++next,{fn,ms});return next},id=>timers.delete(id),()=>{throw Error('unexpected fetch')},()=>null,()=>{capacityObservations++},()=>{},0);
 const tick=async()=>{for(let i=0;i<20;i++)await Promise.resolve()};
 const p=f('/upload',{},10,s=>{signal=s;return new Promise(r=>finish=r)});
 const rejected=assert.rejects(p,/زمان انتظار/);
 await tick();assert.equal(f._gate.active,1);
 timers.get(1).fn();await tick();
 assert.equal(signal.aborted,true);assert.equal(f._gate.active,1);
 if(stuck){const drain=[...timers.values()].find(t=>t.ms===5000);assert.ok(drain);drain.fn();}
 else finish({status:200,ok:true,text:async()=>'{}'});
 await rejected;assert.equal(f._gate.active,0);assert.equal(f._gate.normal,0);
 if(stuck){finish({status:503,ok:false,text:async()=>'{}'});await tick();assert.equal(f._gate.active,0);}
 assert.equal(capacityObservations,0,'cancelled responses must not update shared capacity');
}
(async()=>{await scenario(false);await scenario(true);console.log('PASS transport drain and bounded recovery');})().catch(e=>{console.error(e);process.exitCode=1});
