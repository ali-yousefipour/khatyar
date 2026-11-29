'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../app/assets/panel-fetch-resilience.js'),'utf8');
const panel=fs.readFileSync(path.join(__dirname,'../tools/panel_source.jsx'),'utf8');
function setup(replies){let count=0;const win={location:{href:'https://khat-yar.ir/login',origin:'https://khat-yar.ir'},navigator:{onLine:true},setTimeout:fn=>setTimeout(fn,0),clearTimeout,fetch:async()=>{const r=replies[count++];if(r instanceof Error)throw r;return r;}};vm.runInNewContext(source,{window:win,URL,Math});return{win,count:()=>count};}
const resp=(status,seconds=null)=>({status,headers:{get:()=>seconds}});
(async()=>{let a=setup([resp(503,'3'),resp(200)]);assert.equal((await a.win.fetch('/api/admin/settings',{signal:new AbortController().signal})).status,200);assert.equal(a.count(),2);
a=setup([new TypeError('Failed to fetch'),resp(200)]);assert.equal((await a.win.fetch('/api/admin/settings',{signal:new AbortController().signal})).status,200);assert.equal(a.count(),2);
a=setup([resp(403)]);assert.equal((await a.win.fetch('/api/admin/settings')).status,403);assert.equal(a.count(),1);
a=setup([resp(503,'30')]);assert.equal((await a.win.fetch('/api/admin/settings')).status,503);assert.equal(a.count(),1);
a=setup([resp(503)]);await a.win.fetch('/api/admin/settings',{method:'PUT'});assert.equal(a.count(),1);
a=setup([resp(503)]);let ctrl=new AbortController();ctrl.abort();await a.win.fetch('/api/admin/settings',{signal:ctrl.signal});assert.equal(a.count(),1);
const settings=panel.slice(panel.indexOf('function Settings(){'),panel.indexOf('const TABS=',panel.indexOf('function Settings(){')));assert.match(settings,/setSettingsAttempt\(n=>n\+1\)/);assert.match(settings,/settingsAttempt\?\{ttl:0,timeoutMs:15000\}/);assert.match(panel,/error\?\.name==='TypeError'/);console.log('PASS settings retry, abort, authorization and no write replay');})().catch(e=>{console.error(e);process.exitCode=1;});