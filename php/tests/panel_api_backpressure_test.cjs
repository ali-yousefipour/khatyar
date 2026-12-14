const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync(__dirname+'/../app/assets/panel-fetch-resilience.js','utf8');
let now=1700000000000, calls=[],responses=[];
const fakeMath=Object.create(Math);fakeMath.random=()=>0;
const fakeDate={now:()=>now,parse:Date.parse};
const win={location:{href:'https://khat-yar.ir/panel.html',origin:'https://khat-yar.ir'},navigator:{onLine:true},Response,setTimeout,clearTimeout,
 fetch:async(input,init)=>{calls.push([input,init]);const next=responses.shift();return typeof next==='function'?next():next||new Response('{}',{status:200});}};
win.__KHATYAR_NATIVE_FETCH__=win.fetch;
vm.runInNewContext(code,{window:win,URL,Date:fakeDate,Math:fakeMath,WeakSet,JSON,Number,DOMException});
(async()=>{
 responses.push(new Response('{}',{status:503,headers:{'Retry-After':'8'}}));
 assert.equal((await win.fetch('/api/my/dashboard')).status,503);
 assert.equal(calls.length,1);
 const blocked=await win.__KHATYAR_NATIVE_FETCH__('/api/admin/users');
 assert.equal(blocked.status,503);assert.equal(blocked.headers.get('Retry-After'),'8');assert.equal(blocked.headers.get('X-Khatyar-Backpressure'),'local');
 assert.equal(calls.length,1,'shared cooldown prevents further network reads');
 // Mutations are neither suppressed nor replayed by the web wrapper.
 await win.fetch('/api/admin/users',{method:'PUT',body:'{}'});
 assert.equal(calls.length,2);
 await win.fetch('/assets/a.js');await win.fetch('https://other.invalid/api/a');
 assert.equal(calls.length,4,'non-API and other origins unaffected');
 now+=8001;
 let release;responses.push(()=>new Promise(r=>release=r));
 const probe=win.fetch('/api/auth/me');
 const second=await win.fetch('/api/my/dashboard');assert.equal(second.headers.get('X-Khatyar-Backpressure'),'local');
 assert.equal(calls.length,5,'only one recovery probe');
 release(new Response('{}',{status:504}));assert.equal((await probe).status,504);
 assert.ok(Number((await win.fetch('/api/my/dashboard')).headers.get('Retry-After'))>=6,'successive failure escalates cooldown');
 now+=6001;await win.fetch('/api/my/dashboard');assert.equal(calls.length,6);
 await win.fetch('/api/admin/users');assert.equal(calls.length,7,'successful probe restores reads');
 responses.push(new Response('{}',{status:429,headers:{'Retry-After':new Date(now+12000).toUTCString()}}));
 await win.fetch('/api/auth/me');const rate=await win.fetch('/api/admin/users');
 assert.equal(rate.status,429);assert.ok(Number(rate.headers.get('Retry-After'))>=11);
 const controller=new AbortController();controller.abort();
 await assert.rejects(win.fetch('/api/auth/me',{signal:controller.signal}),e=>e.name==='AbortError');
 console.log('PASS web API shared backpressure, Retry-After, single probe, recovery and mutation isolation');
})().catch(e=>{console.error(e);process.exitCode=1});
