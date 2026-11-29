'use strict';const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');const s=fs.readFileSync(__dirname+'/../tools/panel_source.jsx','utf8');const a=s.indexOf('function startVisiblePolling('),b=s.indexOf('function StationExits(',a);assert.ok(a>=0&&b>a);let hidden=false,listener,timers=new Map(),id=0,calls=0,finish;const doc={get hidden(){return hidden},addEventListener:(e,fn)=>listener=fn,removeEventListener:()=>listener=null};const ctx={document:doc,setTimeout:fn=>{timers.set(++id,fn);return id},clearTimeout:n=>timers.delete(n)};vm.createContext(ctx);vm.runInContext(s.slice(a,b),ctx);const stop=ctx.startVisiblePolling(()=>{calls++;return new Promise(r=>finish=r)},15000);assert.equal(calls,1);hidden=true;listener();hidden=false;listener();assert.equal(calls,1,'no overlap when visibility changes');(async()=>{finish();await new Promise(resolve=>setImmediate(resolve));assert.equal(timers.size,1);hidden=true;listener();assert.equal(timers.size,0);hidden=false;listener();assert.equal(calls,2);stop();finish();await new Promise(resolve=>setImmediate(resolve));assert.equal(timers.size,0);assert.equal(listener,null);assert.equal((s.match(/startVisiblePolling\(load,15000\)/g)||[]).length,0);assert.match(s,/key\+'\|'\+timeoutMs\+'\|'\+ttl/);console.log('PASS visible polling, overlap prevention, disposal and request policy key');})().catch(e=>{console.error(e);process.exitCode=1;});
for(const name of ['StationExits','PresenceLists','PresentChart','PresentStats','RadioCenter']){
 const start=s.indexOf('function '+name+'()'),end=s.indexOf('\nfunction ',start+1);assert.ok(start>=0&&end>start,name);
 const view=s.slice(start,end);assert.match(view,/useManualSnapshot\(/,name);assert.doesNotMatch(view,/startVisiblePolling\(|setInterval\(/,name);
}
const map=s.slice(s.indexOf('function LiveMap(){'),s.indexOf('\nfunction ',s.indexOf('function LiveMap(){')+1));
assert.doesNotMatch(map,/startVisiblePolling\(drawUsers/);assert.match(map,/onClick=\{drawUsers\}/);
const radio=s.slice(s.indexOf('function RadioLiveTab('),s.indexOf('function RadioArchiveTab('));
assert.match(radio,/\[enabled,setEnabled\]=useState\(false\)/);assert.match(radio,/cid&&enabled\?startVisiblePolling\(poll,1800\)/);
console.log('PASS manual snapshots and opt-in live radio');

(async()=>{
 let effect,cleanup,done,loads=0;const refs=[];
 const mock={useRef:value=>{const r={current:value};refs.push(r);return r;},useState:value=>[value,()=>{}],useEffect:fn=>{effect=fn;}};
 vm.createContext(mock);vm.runInContext(s.slice(s.indexOf('function useManualSnapshot('),s.indexOf('function StationExits(')),mock);
 const snapshot=mock.useManualSnapshot(()=>{loads++;return new Promise(resolve=>done=resolve);});
 cleanup=effect();assert.equal(loads,1,'one initial snapshot');
 await snapshot.refresh();assert.equal(loads,1,'overlapping manual refresh blocked');
 done();await new Promise(setImmediate);
 await new Promise(setImmediate);assert.equal(loads,1,'no passive refresh');
 const refresh=snapshot.refresh();assert.equal(loads,2,'explicit refresh');done();await refresh;
 cleanup();await snapshot.refresh();assert.equal(loads,2,'unmounted snapshot cannot request');
 console.log('PASS manual snapshot execution, single-flight and cleanup');
})().catch(e=>{console.error(e);process.exitCode=1;});
