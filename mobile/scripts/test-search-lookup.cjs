const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const source=fs.readFileSync(path.join(__dirname,'..','src','linecache.js'),'utf8')
  .replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'');
const owner={id:7};
const cachedDriver={id:3,national_id:'0012345678',first_name:'Old',vehicle:{id:5,plate:'12ت345-12'}};
const cachedVehicle={id:5,plate:'12ت345-12'};
const storage=new Map([['search_cache_v2:7',JSON.stringify({
  schema:3,owner_id:7,scopeCheckedAt:Date.now(),data:{drivers:[cachedDriver],vehicles:[cachedVehicle],lines:[]}
})]]);
const AsyncStorage={getItem:async key=>storage.get(key)||null,removeItem:async key=>storage.delete(key)};
let response,seen=[];
const request=async (url,options)=>{seen.push({url,options});if(response instanceof Error)throw response;return response;};
const ctx={AsyncStorage,request,readVerifiedUser:async()=>owner,Date,Map,Promise,Number,String,JSON,Math,encodeURIComponent,setTimeout:()=>1};
vm.createContext(ctx);
vm.runInContext(source+'\nthis.lookupTaxiOrDriver=lookupTaxiOrDriver;',ctx);

(async()=>{
  response={type:'driver',driver:{id:3,national_id:'0012345678',first_name:'Fresh',photo_url:'/api/media?path=photo'},vehicle:{id:5}};
  const fresh=await ctx.lookupTaxiOrDriver('0012345678','nid');
  assert.equal(fresh.source,'server');
  assert.equal(fresh.item.driver.first_name,'Fresh');
  assert.equal(fresh.item.driver.photo_url,'/api/media?path=photo');
  assert.match(seen[0].url,/^\/search\?national_id=/);
  assert.equal(seen[0].options.retry,false);
  assert.equal(seen[0].options.timeoutMs,10000);

  response={type:'vehicle',vehicle:{id:5,plate:'12ت345-12'},drivers:[{...cachedDriver,photo_url:'/api/media?path=photo'}]};
  const plate=await ctx.lookupTaxiOrDriver('12ت345-12','plate');
  assert.equal(plate.source,'server');
  assert.equal(plate.item.drivers[0].photo_url,'/api/media?path=photo');

  response=new Error('network timeout');
  const fallback=await ctx.lookupTaxiOrDriver('0012345678','nid');
  assert.equal(fallback.source,'offline');
  assert.equal(fallback.item.first_name,'Old');
  const fallbackPlate=await ctx.lookupTaxiOrDriver('12ت345-12','plate');
  assert.equal(fallbackPlate.item.offline_type,'vehicle');

  response=Object.assign(new Error('Forbidden'),{status:403});
  await assert.rejects(ctx.lookupTaxiOrDriver('0012345678','nid'),error=>error.status===403);
  response=Object.assign(new Error('Not found'),{status:404});
  await assert.rejects(ctx.lookupTaxiOrDriver('0012345678','nid'),error=>error.status===404);
  console.log('PASS exact driver and plate lookup prefer current server data, preserve verified offline fallback and honor server rejections');
})().catch(error=>{console.error(error);process.exitCode=1;});
