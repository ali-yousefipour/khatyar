'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const bundle=fs.readFileSync(path.join(__dirname,'../app/assets/panel.bundle.js'),'utf8');
const start=bundle.indexOf('function Dashboard()'),end=bundle.indexOf('function DashboardDiscipline(',start);
assert.ok(start>=0&&end>start);
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};}
function harness(){
  const states=[],refs=[],effects=[],frames=new Map(),timers=new Map(),ended=[];
  const stats=deferred(),birthdays=deferred(),workers=deferred();
  let si=0,ri=0,ei=0,id=0,writes=0,statsCalls=0,workerCalls=0;
  const node=(type,props,...children)=>({type,props:{...props,children}});
  const context={React:{createElement:node},
    useState(initial){const i=si++;if(!(i in states))states[i]=initial;return [states[i],v=>{writes++;states[i]=typeof v==='function'?v(states[i]):v;}];},
    useRef(initial){const i=ri++;return refs[i]||(refs[i]={current:initial});},
    useEffect(fn,deps){const i=ei++,old=effects[i];if(!old||deps.some((v,j)=>v!==old.deps[j]))effects[i]={fn,deps,pending:true,cleanup:old?.cleanup};},
    db:{stats(){statsCalls++;return stats.promise;},topWorkers(){workerCalls++;return workers.promise;}},GET:()=>birthdays.promise,
    window:{requestAnimationFrame(fn){const i=++id;frames.set(i,fn);return i;},cancelAnimationFrame:i=>frames.delete(i),setTimeout(fn){const i=++id;timers.set(i,fn);return i;},clearTimeout:i=>timers.delete(i),KhatyarLongOperation:{begin:()=>++id,end:i=>ended.push(i)}},
    fa:String,BirthdayCelebration:()=>null,DashboardDiscipline:()=>null,PersonnelDistributionDashboard:()=>null,LiveStaffDashboard:()=>null,WorkerGroup:()=>null,DashboardManagementInsights:()=>null,GROUP_COLORS:{}};
  vm.runInNewContext(bundle.slice(start,end)+'\nthis.Dashboard=Dashboard;',context);
  const flatten=t=>Array.isArray(t)?t.flatMap(flatten):t&&t.props?[t,...flatten(t.props.children)]:[];
  const render=()=>{si=ri=ei=0;return flatten(context.Dashboard());};
  const flushEffects=()=>{for(const e of effects)if(e.pending){e.cleanup?.();e.pending=false;e.cleanup=e.fn();}};
  const tick=()=>{const q=[...frames.values()];frames.clear();q.forEach(f=>f());};
  const unmount=()=>effects.forEach(e=>e.cleanup?.());
  const click=(tree,key)=>tree.find(n=>n.props.id==='dashboard-tab-'+key).props.onClick();
  return {states,stats,birthdays,workers,frames,timers,ended,render,flushEffects,tick,unmount,click,effects,get writes(){return writes;},get statsCalls(){return statsCalls;},get workerCalls(){return workerCalls;}};
}
const settle=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};
(async()=>{
  const h=harness();h.render();h.flushEffects();h.effects[1].fn();
  assert.equal(h.statsCalls,1,'duplicate startup/retry cannot start concurrent stats requests');
  assert.equal(h.workerCalls,0,'startup does not eagerly request worker rankings');
  h.unmount();const before=h.writes;
  h.stats.resolve({drivers:1});h.birthdays.resolve([]);await settle();
  assert.equal(h.writes,before,'late stats and birthdays cannot write after unmount');
  const tabs=harness();tabs.states[0]={drivers:1};tabs.states[6]=false;
  let tree=tabs.render();tabs.flushEffects();
  tabs.click(tree,'performance');tabs.click(tree,'attendance');tabs.tick();tabs.tick();
  assert.equal(tabs.states[3],'attendance','latest pending tab wins');
  tree=tabs.render();tabs.click(tree,'performance');tabs.click(tree,'attendance');tabs.tick();tabs.tick();
  assert.equal(tabs.states[3],'attendance','return to current tab cancels an earlier queued switch');
  tabs.click(tree,'performance');tabs.unmount();const tabWrites=tabs.writes;tabs.tick();
  assert.equal(tabs.frames.size,0);assert.equal(tabs.timers.size,0);assert.equal(tabs.writes,tabWrites);
  const w=harness();w.states[0]={drivers:1};w.states[3]='performance';w.states[6]=false;
  w.render();w.flushEffects();w.render();w.flushEffects();assert.equal(w.workerCalls,1);
  w.unmount();const workerWrites=w.writes;w.workers.reject(new Error('offline'));await settle();
  assert.equal(w.writes,workerWrites,'late worker errors cannot update departed dashboard');
  const ready=harness();ready.states[0]={drivers:1};ready.states[3]='performance';ready.states[6]=false;
  ready.render();ready.flushEffects();ready.workers.resolve({groups:[]});await settle();
  assert.equal(ready.states[2],'ready','mounted worker completion still reaches ready');
  ready.unmount();
  console.log('PASS compiled dashboard lifecycle: duplicate fetch, stale completion, rapid tab reversal and unmount cleanup');
})().catch(e=>{console.error(e);process.exitCode=1;});
