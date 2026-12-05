const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'../src'),source=fs.readFileSync(path.join(root,'screens/CheckInScreen.js'),'utf8');
const start=source.indexOf('  async function startHandover()'),end=source.indexOf('  // وقتی اسلایدر',start);assert(start>0&&end>start);
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
function harness(){
 const calls=[],writes=[],alerts=[],pending=deferred();let changes=0,loads=0;
 const c={Date,Promise,Number,String,user:{id:7},handoverScanLock:{current:false},openRef:{current:null},getAccuratePosition:async()=>({coords:{latitude:36.3,longitude:59.6}}),request:async(p,o)=>{calls.push([p,o]);return pending.promise;},handoverQrHtml:()=>'',setBusy:v=>writes.push(['busy',v]),setScanOpen:v=>writes.push(['scanner',v]),setHandover:v=>writes.push(['qr',v]),setOpen:v=>writes.push(['open',v]),persistLocalOpen:async v=>writes.push(['persist',v]),invalidateCachedValue:async p=>writes.push(['invalidate',p]),publishAttendanceChange:()=>changes++,load:async()=>loads++,Alert:{alert:(...v)=>alerts.push(v)}};
 vm.createContext(c);const state=fs.readFileSync(path.join(root,'attendanceState.js'),'utf8').replace(/^export /gm,'');
 vm.runInContext(state+'\n'+source.slice(start,end)+'\nthis.h={startHandover,acceptHandover};this.epoch=attendanceMutationEpoch;',c);
 return {c,calls,writes,alerts,pending,get changes(){return c.epoch.current;},get loads(){return loads;}};
}
const settle=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};
(async()=>{
 const h=harness(),token='SHIFT_HANDOVER:'+'a'.repeat(48);
 const first=h.c.h.acceptHandover(token);await settle();await h.c.h.acceptHandover(token);
 assert.equal(h.calls.length,1,'camera frame repeats cannot send duplicate handovers');
 assert.equal(h.calls[0][1].queueIfOffline,false);assert.equal(h.calls[0][1].forceNetwork,true);
 assert(h.writes.some(([k,v])=>k==='scanner'&&v===false),'close camera immediately before awaiting location');
 h.pending.resolve({ok:true,checkin_id:42,line_id:7,check_in:'2026-12-05 12:00:00'});await first;
 assert.equal(h.c.openRef.current.id,42);assert.equal(h.changes,1);assert.equal(h.loads,1);assert.equal(h.c.handoverScanLock.current,false);
 assert(h.writes.some(([k,v])=>k==='invalidate'&&v==='/my/work-timer'));
 const failure=harness(),p=failure.c.h.acceptHandover(token);await settle();failure.pending.reject(Error('offline'));await p;
 assert.equal(failure.changes,0);assert.equal(failure.c.openRef.current,null);assert.equal(failure.c.handoverScanLock.current,false);assert(failure.alerts.some(a=>a[0]==='خطا'));
 const closed=harness(),closedRequest=closed.c.h.acceptHandover(token);await settle();closed.pending.resolve({ok:true,checkin_id:42,session_closed:true});await closedRequest;
 assert.equal(closed.c.openRef.current,null,'replay of a closed session must not resurrect local attendance');assert.equal(closed.loads,1);
 const start=harness(),s=start.c.h.startHandover();await settle();await start.c.h.startHandover();assert.equal(start.calls.length,1);start.pending.resolve({qr:token,token:'a'.repeat(48)});await s;
 assert(start.writes.some(([k])=>k==='qr'));
 console.log('PASS production mobile handover handlers: scan/start debounce, network-only mutations, confirmed local session/timer refresh and failure lock release');
})().catch(e=>{console.error(e);process.exitCode=1;});
