const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/../app/assets/web-idle-session.js','utf8');
const panel=fs.readFileSync(__dirname+'/../tools/panel_source.jsx','utf8');
const begin=panel.indexOf('function LiveStaffDashboard()'),end=panel.indexOf('function ',begin+25);
assert.ok(begin>=0&&end>begin);
const live=panel.slice(begin,end);
assert.doesNotMatch(live,/setInterval|refreshCountdown|countdownRef/);
assert.match(live,/const refreshNow=\(\)=>load\(\)/);
assert.match(live,/useEffect\(\(\)=>\{load\(\);\},\[\]\)/);
assert.match(live,/requestRef\.current/);
const now=1700000000000;let clock=now,seq=0;const timers=new Map(),listeners={},docListeners={},calls=[],redirects=[];
const data=new Map(),session=new Map();
const wrap=m=>({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)});
const makeToken=id=>'x.'+Buffer.from(JSON.stringify({dt:'web',web_idle:id,iat:now/1000})).toString('base64url')+'.x';
const id='a'.repeat(32);data.set('token',makeToken(id));
const win={localStorage:wrap(data),sessionStorage:wrap(session),atob:s=>Buffer.from(s,'base64').toString('binary'),
 document:{hidden:false,addEventListener:(n,f)=>docListeners[n]=f},addEventListener:(n,f)=>listeners[n]=f,
 location:{pathname:'/panel.html',replace:u=>redirects.push(u)},
 setTimeout:(f,ms)=>{timers.set(++seq,{f,at:clock+ms});return seq;},clearTimeout:n=>timers.delete(n),
 setInterval:()=>1,fetch:async(url,opt)=>{calls.push([url,opt]);return{ok:true,status:200};}};
const DateMock={now:()=>clock};
vm.runInNewContext(source,{window:win,Date:DateMock,Promise});
function advance(ms){clock+=ms;for(const [id,v] of [...timers])if(v.at<=clock){timers.delete(id);v.f();}}
(async()=>{
 advance(60000);assert.equal(calls.length,0,'passive timer no traffic');
 docListeners.pointerdown({isTrusted:false});assert.equal(calls.length,0,'synthetic input ignored');
 win.document.hidden=true;docListeners.keydown({isTrusted:true});assert.equal(calls.length,0,'hidden input ignored');
 win.document.hidden=false;docListeners.keydown({isTrusted:true});assert.equal(calls.length,1,'human activity sends update');
 await new Promise(r=>setImmediate(r));advance(1000);docListeners.pointermove({isTrusted:true});assert.equal(calls.length,1,'input throttled');
 advance(14000);await new Promise(r=>setImmediate(r));assert.equal(calls.length,2,'trailing activity delivered');
 advance(286000);assert.equal(redirects.length,1,'five minutes of actual inactivity expires UI');
 assert.equal(calls.at(-1)[0],'/api/session/web-signout');assert.equal(data.has('token'),false);
 assert.equal(data.get('kh_web_idle_expired'),'1');
 // Start a fresh session with a real login-time token, then a long import.
 const login=id=>{data.set('token','x.'+Buffer.from(JSON.stringify({dt:'web',web_idle:id,iat:clock/1000})).toString('base64url')+'.x');win.KhatyarWebIdle.sync();};
 const id2='b'.repeat(32);login(id2);
 const callCount=calls.length,redirectCount=redirects.length;
 const finish=win.KhatyarWebIdle.beginImport(3600000);
 assert.throws(()=>win.KhatyarWebIdle.beginImport(3600000),/در حال اجرا/);
 advance(3599999);win.KhatyarWebIdle.sync();
 assert.equal(redirects.length,redirectCount,'long real upload does not expire locally');
 assert.equal(calls.length,callCount,'no keepalive traffic during import');
 finish(true);assert.equal(data.has('kh_idle_import_'+id2),false);
 advance(299999);assert.equal(redirects.length,redirectCount);
 advance(1);assert.equal(redirects.length,redirectCount+1,'exact five minutes after confirmed completion');
 const id3='c'.repeat(32);login(id3);
 const failure=win.KhatyarWebIdle.beginImport(3600000);
 advance(360000);failure(false);
 assert.equal(redirects.length,redirectCount+2,'failed import does not renew session');
 const id4='d'.repeat(32);login(id4);
 const abandoned=win.KhatyarWebIdle.beginImport(7200000);
 advance(3599999);assert.equal(redirects.length,redirectCount+2,'valid until one millisecond before 60 minutes');
 advance(1);assert.equal(redirects.length,redirectCount+3,'abandoned import cannot keep session forever');
 const id5='e'.repeat(32);login(id5);abandoned(true);
 assert.equal(data.get('kh_idle_at_'+id5),String(clock),'old import cannot renew replacement lease');
 assert.match(panel,/withExcelImportRequest\(3600000,\(\)=>SEND\("POST","\/admin\/import-chunk\//);
 assert.match(panel,/withExcelImportRequest\(3600000,async/);
 assert.match(panel,/result\?\.web_import_activity===true/);
 console.log('PASS bounded import lifecycle, manual staff refresh, trusted-only activity, zero passive network traffic, throttle and browser expiry');
})().catch(e=>{console.error(e);process.exitCode=1});
