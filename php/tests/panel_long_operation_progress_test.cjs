'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../app/assets/panel-long-operation-progress.js'),'utf8');
const panelSource=fs.readFileSync(require('node:path').join(__dirname,'../tools/panel_source.jsx'),'utf8');
const scheduled=new Map();let nextTimer=0;
let resolveFetch;
function rawFetch(){return new Promise(resolve=>{resolveFetch=resolve;});}
class FakeXHR {
 constructor(){this.listeners={};}
 open(method,url){this.method=method;this.url=url;}
 send(){this.sent=true;}
 addEventListener(type,handler){this.listeners[type]=handler;}
 complete(){this.listeners.loadend?.();}
}
const win={
 URL,XMLHttpRequest:FakeXHR,
 location:{href:'https://khat-yar.ir/panel',origin:'https://khat-yar.ir'},
 setTimeout(fn,ms=0){const id=++nextTimer;scheduled.set(id,{fn,ms});return id;},
 clearTimeout(id){scheduled.delete(id);},
 fetch:rawFetch
};
// The panel runtime captures the original browser fetch before progress patch loads.
win.__KHATYAR_NATIVE_FETCH__=rawFetch.bind(win);
const nodes=new Map();
const element=tag=>{
 const obj={tagName:tag,isConnected:true,hidden:false,attrs:{},
 setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];},
 querySelector(selector){if(!this.children)this.children=new Map();if(!this.children.has(selector))this.children.set(selector,element(selector));return this.children.get(selector);}
 };
 Object.defineProperty(obj,'id',{get(){return this._id;},set(v){this._id=v;nodes.set(v,this);}});
 return obj;
};
let mapMounted=false;
const doc={
 querySelector(selector){return selector==='.live-map-tabs'&&mapMounted?{}:null;},
 head:{appendChild(){}},body:{appendChild(el){el.isConnected=true;}},
 createElement:element,addEventListener(){},
 getElementById(id){return nodes.get(id)||null;},visibilityState:'visible'
};
vm.runInNewContext(source,{window:win,document:doc,URL,Promise});
const api=win.KhatyarLongOperation;
assert.ok(api,'progress manager registered');
assert.match(panelSource,/const workOperation=useRef\(null\)/,'work calculation owns an explicit session lease');
assert.match(panelSource,/manager\.begin\(title,\{stage:/,'work calculation starts its session lease with the progress job');
assert.match(panelSource,/window\.KhatyarLongOperation\.end\(operation,success===true\)/,'work calculation releases its lease with its actual result');
const overlay=()=>nodes.get('kh-long-operation-progress');
const advanceShort=(time)=>{
 for(const [id,task] of [...scheduled]){
  if(task.ms<=time){scheduled.delete(id);task.fn();}
 }
};
for(const url of ['/api/admin/stats','/api/admin/dashboard-discipline?days=30',
 '/api/admin/dashboard','/api/admin/live-staff-dashboard','/api/admin/top-workers']){
 const result=api.classify(url);
 assert.equal(result.title,'در حال بارگذاری داشبورد');
 assert.equal(result.delay,0,'dashboard spinner must begin on first interaction');
}
assert.equal(api.classify('/api/admin/attendance-report').delay,0);
assert.equal(api.classify('/api/admin/users').blocking,false);
assert.equal(api.classify('/api/admin/messages').blocking,false);
assert.equal(api.classify('/api/admin/shift-report/export').blocking,true);
assert.equal(api.classify('/api/admin/shift-report').delay,0);
assert.equal(api.classify('/api/admin/shift-report/export').delay,0);
assert.equal(api.classify('/api/admin/shift-report').keepSession,true,'calculations retain a bounded session lease');
assert.equal(api.classify('/api/admin/attendance-report').keepSession,true,'reports retain a bounded session lease');
assert.equal(api.classify('/api/admin/attendance/recalculate',{method:'POST'}).keepSession,true,'attendance recalculation retains a bounded session lease');
assert.equal(api.classify('/api/my/work-summary').keepSession,true,'work summaries retain a bounded session lease');
assert.equal(api.classify('/api/admin/company-requests/12/generate',{method:'POST'}).keepSession,true,'server-side report generation retains a bounded session lease');
assert.equal(api.classify('/api/admin/users').keepSession,false,'ordinary API reads do not retain the session');
assert.equal(api.classify('/api/admin/shift-report/progress?progress_id=12'),null,'progress polling does not create extra session leases');
assert.equal(api.classify('/api/admin/plate-training/status'),null,'status polling does not create extra session leases');
// Rapid location polling must never dim the map with the global modal.
for (const route of ['/api/admin/live','/api/admin/live-map','/api/admin/live/positions',
 '/api/admin/map/locations','/api/admin/locations','/api/location','/api/admin/staff-locations']) {
 assert.equal(api.classify(route),null,'live map must not trigger blocking progress: '+route);
}
assert.notEqual(api.classify('/api/admin/live-staff-dashboard'),null,'dashboard metrics retain progress');
assert.notEqual(api.classify('/api/admin/location-report'),null,'report export retains progress');
assert.equal(api.classify('/api/health'),null);
assert.equal(api.classify('https://different.invalid/api/admin/dashboard'),null);
assert.equal(api.classify('/api/admin/users',{method:'DELETE'}),null);
(async()=>{
 const xhr=new win.XMLHttpRequest();
 xhr.open('GET','/api/admin/shift-report/export');xhr.send();
 assert.equal(overlay().hidden,false,'slow XHR immediately displays reporting loader');
 xhr.complete();
 assert.equal(overlay().hidden,true,'XHR completion releases loader');
 const result=win.__KHATYAR_NATIVE_FETCH__('/api/admin/attendance-report?user_id=7');
 assert.equal(overlay().hidden,false,'captured authenticated native fetch is instrumented');
 assert.equal(overlay().attrs['data-mode'],'background');
 let completeText;
 resolveFetch({
  ok:true,status:200,body:{},
  text:()=>new Promise(resolve=>{completeText=resolve;})
 });
 const response=await result;
 assert.equal(overlay().hidden,false,'HTTP headers alone do not close progress');
 const parse=response.text();
 assert.equal(overlay().hidden,false,'loader remains visible while response body is read');
 completeText('{"days":[]}');
 await parse;
 assert.equal(overlay().hidden,true,'body read completion closes progress');
 const d=win.fetch('/api/admin/top-workers');
 assert.equal(overlay().hidden,false,'normal fetch is still observed');
 resolveFetch({ok:true,status:204,body:null});
 await d;
 assert.equal(overlay().hidden,true,'no-body responses clear without a watchdog');
 // Requests and explicit progress must stay invisible on live map even if
 // they target a generally slow admin endpoint (initial view and 15s polling).
 mapMounted=true;
 assert.equal(api.classify('/api/admin/users'),null);
 assert.equal(api.classify('/api/admin/stats'),null);
 const quiet=win.fetch('/api/admin/stats');
 assert.equal(overlay().hidden,true,'background fetch on map never blocks the view');
 resolveFetch({ok:true,status:204,body:null});await quiet;
 const mapExplicit=api.begin('در حال دریافت اطلاعات',{delay:0,percent:50});
 assert.equal(overlay().hidden,true,'explicit loaders also hidden on live map');
 api.end(mapExplicit);
 mapMounted=false;
 const id=api.begin('گزارش ماهانه',{delay:0,percent:47});
 assert.equal(overlay().hidden,false,'explicit work begins on click');
 assert.equal(overlay().attrs['data-mode'],'blocking');
 assert.equal(overlay().querySelector('progress').value,47);
 api.end(id);assert.equal(overlay().hidden,true);
 // Timer for untracked GETs must not trigger immediate display.
 const slow=win.fetch('/api/admin/users');
 assert.equal(overlay().hidden,true);
 advanceShort(600);
 assert.equal(overlay().hidden,false);
 resolveFetch({ok:true,status:204,body:null});
 await slow;
 assert.equal(overlay().hidden,true);
 assert.ok([...scheduled.values()].every(x=>x.ms<180000),'completed tasks free watchdog timers');
 const controller=new AbortController();const aborted=win.fetch('/api/admin/users',{signal:controller.signal});advanceShort(600);assert.equal(overlay().hidden,false);controller.abort();assert.equal(overlay().hidden,true,'aborted requests release indicator immediately');resolveFetch({status:204,body:null});await aborted;
 const stalled=win.fetch('/api/admin/messages');advanceShort(600);assert.equal(overlay().hidden,false);advanceShort(20000);assert.equal(overlay().hidden,true,'stalled background requests cannot retain indicator');resolveFetch({status:204,body:null});await stalled;
 const holdResults=[];win.KhatyarWebIdle={beginOperation:()=>Promise.resolve(success=>holdResults.push(success))};
 const report=win.__KHATYAR_NATIVE_FETCH__('/api/admin/shift-report?month=1405-1');await Promise.resolve();await Promise.resolve();
 let finishReportBody;resolveFetch({ok:true,status:200,body:{},text:()=>new Promise(resolve=>{finishReportBody=resolve;})});
 const reportResponse=await report;assert.deepEqual(holdResults,[],'report lease stays active until its response body is read');
 const reportBody=reportResponse.text();finishReportBody('{}');await reportBody;
 assert.deepEqual(holdResults,[true],'successful report releases its session lease after body consumption');
 const failedReport=win.fetch('/api/admin/attendance-report');await Promise.resolve();await Promise.resolve();
 resolveFetch({ok:false,status:500,body:{},json:()=>Promise.resolve({error:'failed'})});
 const failedResponse=await failedReport;await failedResponse.json();
 assert.deepEqual(holdResults,[true,false],'failed report releases its lease without marking successful activity');
 const xhrReport=new win.XMLHttpRequest();xhrReport.open('GET','/api/admin/shift-report');xhrReport.send();await Promise.resolve();await Promise.resolve();
 assert.equal(xhrReport.sent,true,'XHR reports wait for the bounded lease before starting');
 xhrReport.status=200;xhrReport.complete();assert.deepEqual(holdResults,[true,false,true],'XHR success releases its lease');
 const explicit=api.begin('ساخت خروجی طولانی',{delay:0});await Promise.resolve();await Promise.resolve();
 advanceShort(180000);assert.deepEqual(holdResults,[true,false,true],'UI watchdog cannot release an active client-side operation hold');
 api.end(explicit);await Promise.resolve();await Promise.resolve();
 assert.deepEqual(holdResults,[true,false,true,true],'explicit operation completion releases its session hold');
 const explicitFailed=api.begin('محاسبه ناموفق',{delay:0});await Promise.resolve();await Promise.resolve();
 api.end(explicitFailed,false);await Promise.resolve();await Promise.resolve();
 assert.deepEqual(holdResults,[true,false,true,true,false],'explicit operation failure releases its lease without extending the idle window');
 console.log('PASS tracked fetch/XHR, report session leases, response-body lifetime, dashboard and report loaders');
})().catch(e=>{console.error(e);process.exitCode=1});
