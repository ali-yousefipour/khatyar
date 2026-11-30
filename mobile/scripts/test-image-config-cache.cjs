'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/appconfig.js'),'utf8').replace(/^import .*;\s*$/gm,'').replace(/\bexport\s+/g,'');
let now=1700000000000,requests=0,offline=false,release=null;
const store=new Map(),seen=[];
const context={Date:{now:()=>now},AsyncStorage:{getItem:async k=>store.get(k)||null,setItem:async(k,v)=>store.set(k,v),removeItem:async k=>store.delete(k)},cachedValue:async()=>null,setImageConfig:c=>seen.push(c),setImageTransportConfig:()=>{},request:async()=>{requests++;if(offline)throw Error('offline');return {image_quality:55,config_revision:Math.floor(now/1000)};}};
vm.createContext(context);vm.runInContext(source+'\nthis.api={getAppConfig,clearAppConfigCache,applyBootstrapConfig};',context);
(async()=>{
 const a=await context.api.getAppConfig();assert.equal(a.image_quality,55);
 await context.api.getAppConfig();assert.equal(requests,1);
 now+=16*60*1000;offline=true;
 const b=await context.api.getAppConfig();assert.equal(b.image_quality,55);assert.equal(requests,2);
 await context.api.getAppConfig();assert.equal(requests,2,'offline refresh cooldown');
 now+=61000;offline=false;
 await Promise.all([context.api.getAppConfig(),context.api.getAppConfig()]);assert.equal(requests,3,'stale config refresh is single flight');
 await context.api.clearAppConfigCache();assert.equal(store.has('app_config_v1'),false);
 console.log('PASS AUD-G-02 config TTL, last-known offline fallback, refresh cooldown, single flight');
})().catch(e=>{console.error(e);process.exitCode=1});
