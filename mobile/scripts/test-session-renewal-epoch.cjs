const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const api=fs.readFileSync(path.join(__dirname,'../src/api.js'),'utf8');
const begin=api.indexOf('let renewalPromise=null,renewalEpoch=-1;'),end=api.indexOf('async function _sessionFormPost',begin);
assert.ok(begin>=0&&end>begin);
const requests=[],writes=[];let revocations=0;
const ctx={userCacheEpoch:1,SecureStore:{getItemAsync:async()=> 'refresh'},URLSearchParams,apiBase:()=> 'https://example.invalid',fetchTimeout:()=>new Promise(resolve=>requests.push(resolve)),setTokens:async(a,r,epoch)=>{writes.push({a,r,epoch});return true;},confirmedRevocation:()=>revocations++};
vm.createContext(ctx);vm.runInContext(api.slice(begin,end)+';this.renew=refreshAccess;',ctx);
const settle=()=>new Promise(resolve=>setImmediate(resolve));
const response=(access)=>({status:200,ok:true,json:async()=>({access,refresh:'new-refresh'})});
(async()=>{
const a=ctx.renew(),b=ctx.renew();await settle();assert.equal(requests.length,1,'Same epoch must share one network request');
ctx.userCacheEpoch=2;const c=ctx.renew(),d=ctx.renew();await settle();assert.equal(requests.length,2,'New session must not reuse old renewal');
requests[0](response('stale'));assert.equal(await a,false);assert.equal(await b,false);assert.equal(writes.length,0,'Stale token must not be persisted');
const e=ctx.renew();await settle();assert.equal(requests.length,2,'Stale completion must not clear new renewal');
requests[1](response('current'));assert.equal(await c,true);assert.equal(await d,true);assert.equal(await e,true);assert.equal(writes.length,1);assert.equal(writes[0].a,'current');assert.equal(writes[0].epoch,2);
const f=ctx.renew();await settle();ctx.userCacheEpoch=3;requests[2]({status:401,ok:false,json:async()=>({error:'نشست نامعتبر است'})});assert.equal(await f,false);assert.equal(revocations,0,'Old session response must not revoke current account');
console.log('PASS session renewal: single-flight per epoch, account switch, stale response and revocation isolation');
})().catch(e=>{console.error(e);process.exitCode=1;});
