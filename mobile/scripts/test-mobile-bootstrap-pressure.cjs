const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../src/api.js'),'utf8');
const a=src.indexOf('const BOOTSTRAP_TTL_MS='),b=src.indexOf('export async function invalidateCachedValue',a);
assert.ok(a>=0&&b>a);
let clock=1700000000000,calls=0,mode='partial';
const store=new Map(),memCache={};
const mandatory={app_config:{},app_items:[],school_access:{allowed:false},lines:[],checkin_config:{open:null}};
const ctx={Date:{now:()=>clock},Number,Map,Set,Object,JSON,Promise,Error,userCacheEpoch:1,attendanceMutationEpoch:{current:0},accessToken:'fixture',memCache,pendingCacheWrites:new Set(),
 AsyncStorage:{getItem:async k=>store.get(k)||null,multiSet:async rows=>{for(const [k,v] of rows)store.set(k,v)}},
 request:async path=>{calls++;assert.equal(path,'/my/mobile-bootstrap?partial=1');if(mode==='auth')throw Object.assign(Error('revoked'),{status:401});return {schema_version:1,user_id:7,revision:'fixture',complete:mode!=='partial',data:mode==='invalid'?{...mandatory,app_items:null}:mode==='partial'?mandatory:{...mandatory,shift_schedule:{days:[]},profile:{id:7}}};}};
vm.createContext(ctx);vm.runInContext(src.slice(a,b).replace('export async function','async function')+';this.load=loadMobileBootstrap;',ctx);
(async()=>{
 const [a,b]=await Promise.all([ctx.load(7),ctx.load(7)]);assert.equal(calls,1);assert.equal(a.profile,undefined);assert.equal(b.school_access.allowed,false);
 assert.equal(memCache['cache:/me/full-profile'],undefined);
 clock+=59000;await ctx.load(7);assert.equal(calls,1);
 clock+=2000;mode='complete';await ctx.load(7);assert.equal(calls,2);assert.equal(memCache['cache:/me/full-profile'].id,7);
 clock+=120000;await ctx.load(7);assert.equal(calls,2);
 mode='auth';await assert.rejects(ctx.load(7,{force:true}),/revoked/);
 mode='invalid';clock+=16*60000;await assert.rejects(ctx.load(7),/bootstrap/);
 assert.equal(calls,4);
 const app=fs.readFileSync(path.join(__dirname,'../App.js'),'utf8');assert.match(app,/alive&&Number\(error\?\.status\)===404/);
 console.log('PASS partial mobile bootstrap, mandatory sections, single-flight, cache TTL and no overload fan-out');
})().catch(e=>{console.error(e);process.exitCode=1});
