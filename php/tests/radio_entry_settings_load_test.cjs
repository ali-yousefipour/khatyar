const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/../app/assets/radio-admin-entry.js','utf8');
const a=source.indexOf("let settingsToken="),b=source.indexOf("function boot()",a);
assert.ok(a>=0&&b>a);
let calls=0, pending=[],rendered=0;
const ctx=vm.createContext({localStorage:{token:'A'},fetch:()=>{calls++;return new Promise(r=>pending.push(r));},isAllowed:()=>true,addSidebar:()=>rendered++,injectPermissionOption:()=>{}});
vm.runInContext(source.slice(a,b),ctx);
(async()=>{
  const first=ctx.ready(), second=ctx.ready();assert.equal(calls,1);
  pending.shift()({ok:true,json:async()=>({role_perms:{}})});
  await Promise.all([first,second]);await ctx.ready();assert.equal(calls,1);
  ctx.localStorage.token='B';const b=ctx.ready();assert.equal(calls,2);
  ctx.localStorage.token='C';const c=ctx.ready();assert.equal(calls,3);
  const before=rendered;pending.shift()({ok:true,json:async()=>({role_perms:{}})});await b;assert.equal(rendered,before,'old session result ignored');
  pending.shift()({ok:true,json:async()=>({role_perms:{}})});await c;assert.equal(rendered,before+1);
  ctx.localStorage.token='D';const d=ctx.ready();pending.shift()({ok:false});await d;
  const retry=ctx.ready();assert.equal(calls,5,'failed read may retry');pending.shift()({ok:true,json:async()=>({role_perms:{}})});await retry;
  console.log('PASS legacy panel startup settings deduplicated and session isolated');
})().catch(e=>{console.error(e);process.exitCode=1});
