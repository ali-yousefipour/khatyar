import AsyncStorage from '@react-native-async-storage/async-storage';
import { request } from './api';
import * as FileSystem from 'expo-file-system/legacy';
import { readVerifiedUser } from './offlineSession';
// Manual/offline plate search does not depend on the removed camera OCR scanner.
const digitsOnly = value => String(value ?? '').replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[^0-9]/g, '');
const buildTaxiPlate12 = (first, middle) => {
  const a = digitsOnly(first).slice(0, 2), b = digitsOnly(middle).slice(0, 3);
  return a.length === 2 && b.length === 3 ? `${a}ت${b}-12` : null;
};
const KEY_PREFIX = 'search_cache_v2:';
const CHECK_PREFIX = 'search_cache_check_v2:';
const LEGACY_KEY = 'search_cache_v1';
const CHECK_TTL_MS = 18 * 60 * 60 * 1000;
const CACHE_SCHEMA = 3;
// Keep large JSON outside Android AsyncStorage cursor/DB size limits.
const FILE_PREFIX='khatyar-search-snapshot-';
const INLINE_MAX_CHARS=96*1024;
const failedUntil=new Map();
let storageLock=Promise.resolve();
function withCacheLock(fn){const task=storageLock.then(fn,fn);storageLock=task.catch(()=>{});return task;}
const snapshotFile=(uid,name)=>typeof name==='string'&&new RegExp('^'+FILE_PREFIX+uid+'-[a-z0-9-]+[.]json$').test(name)&&FileSystem.documentDirectory?FileSystem.documentDirectory+name:null;
const flights = new Map();
const scheduled = new Map();
const cacheEpochs = new Map();
const listeners = new Set();
let legacyCleanup = null;
let globalCacheEpoch = 0;
function todayKey() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
function validOwner(owner) { const id=Number(owner?.id); return Number.isSafeInteger(id)&&id>0?id:null; }
async function clearLegacyKey() {
  if (!legacyCleanup) legacyCleanup = AsyncStorage.removeItem(LEGACY_KEY).catch(() => { legacyCleanup=null; });
  await legacyCleanup;
}
async function loadEntry(uid) {
  try {
    const raw=await AsyncStorage.getItem(KEY_PREFIX+uid);
    let entry=raw?JSON.parse(raw):null;
    if(entry?.file){
      const uri=snapshotFile(uid,entry.file);
      if(!uri||Number(entry.owner_id)!==uid)return null;
      const body=JSON.parse(await FileSystem.readAsStringAsync(uri));
      if(Number(body?.owner_id)!==uid||body.revision!==entry.revision||body.scope!==entry.scope||body.etag!==entry.etag)return null;
      entry={...body,scopeCheckedAt:entry.scopeCheckedAt};
    }
    return entry&&(entry.schema===2||entry.schema===CACHE_SCHEMA)&&Number(entry.owner_id)===uid&&validPayload(entry.data)?entry:null;
  }catch(_){return null;}
}
async function persistEntry(uid,entry,epoch,unchanged=false){
  return withCacheLock(async()=>{
    const current=()=>cacheEpoch(uid)===epoch;
    if(!current()||validOwner(await readVerifiedUser().catch(()=>null))!==uid)throw new Error('نشست تغییر کرد');
    let before=null;try{before=JSON.parse(await AsyncStorage.getItem(KEY_PREFIX+uid)||'null');}catch(_){}
    const oldPath=snapshotFile(uid,before?.file);
    if(unchanged&&oldPath&&before.etag===entry.etag&&before.revision===entry.revision&&before.scope===entry.scope){
      if(!current())throw new Error('کش پاک شد');
      await AsyncStorage.setItem(KEY_PREFIX+uid,JSON.stringify({...before,scopeCheckedAt:entry.scopeCheckedAt}));
      return;
    }
    const raw=JSON.stringify(entry);
    if(raw.length<=INLINE_MAX_CHARS){
      if(!current())throw new Error('کش پاک شد');
      await AsyncStorage.setItem(KEY_PREFIX+uid,raw);
      if(oldPath)await FileSystem.deleteAsync(oldPath,{idempotent:true}).catch(()=>{});
      return;
    }
    if(!FileSystem.documentDirectory)throw new Error('فضای ذخیره‌سازی کش در دسترس نیست');
    const file=FILE_PREFIX+uid+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)+'.json';
    const uri=snapshotFile(uid,file),partial=uri+'.partial';
    try{
      await FileSystem.writeAsStringAsync(partial,raw);
      // Publish only a complete file; failures retain the previous pointer.
      await FileSystem.moveAsync({from:partial,to:uri});
      if(!current()||validOwner(await readVerifiedUser().catch(()=>null))!==uid)throw new Error('نشست تغییر کرد');
      await AsyncStorage.setItem(KEY_PREFIX+uid,JSON.stringify({file,owner_id:uid,schema:entry.schema,revision:entry.revision,scope:entry.scope,etag:entry.etag,scopeCheckedAt:entry.scopeCheckedAt}));
    }catch(error){
      // Storage acknowledgement may be interrupted after commit.
      let stored=null,verified=false;try{stored=JSON.parse(await AsyncStorage.getItem(KEY_PREFIX+uid)||'null');verified=true;}catch(_){}
      await FileSystem.deleteAsync(partial,{idempotent:true}).catch(()=>{});
      if(!verified)throw error; // keep both files when pointer acknowledgement is ambiguous
      if(stored?.file!==file){await FileSystem.deleteAsync(uri,{idempotent:true}).catch(()=>{});throw error;}
    }
    if(oldPath&&oldPath!==uri)await FileSystem.deleteAsync(oldPath,{idempotent:true}).catch(()=>{});
  });
}
async function loadCheck(uid) { try { return JSON.parse(await AsyncStorage.getItem(CHECK_PREFIX+uid)||'null'); } catch (_) { return null; } }
function cacheEpoch(uid) { return `${globalCacheEpoch}:${cacheEpochs.get(uid)||0}`; }
function bumpCacheEpoch(uid) { cacheEpochs.set(uid,(cacheEpochs.get(uid)||0)+1);flights.delete(uid); }
// Keep the last authorized snapshot available through long offline periods.
// It remains private to its verified account and is replaced when the server
// revision or the account's line scope changes.
function usableForOffline(entry) { const checked=Number(entry?.scopeCheckedAt); return !!entry&&Number.isFinite(checked)&&checked>0&&checked<=Date.now(); }
function revisionCheckFresh(check,cached) { return !!check&&Number.isFinite(Number(check.checkedAt))&&Date.now()>=Number(check.checkedAt)&&Date.now()-Number(check.checkedAt)<CHECK_TTL_MS&&check.revision===cached?.revision&&check.scope===cached?.scope&&check.etag===cached?.etag; }
function validPayload(value) { return value&&Array.isArray(value.drivers)&&Array.isArray(value.lines)&&(value.vehicles===undefined||Array.isArray(value.vehicles)); }
async function writeCheck(uid,revision,scope,etag,epoch) {
  await withCacheLock(async()=>{if(cacheEpoch(uid)!==epoch)return;await AsyncStorage.setItem(CHECK_PREFIX+uid,JSON.stringify({checkedAt:Date.now(),revision:revision||null,scope:scope||null,etag:etag||null}));});
}
function samePayload(a,b) { try { return JSON.stringify(a)===JSON.stringify(b); } catch (_) { return false; } }
function emitSearchCacheChange(entry) { for(const listener of listeners)try{listener({owner_id:entry.owner_id,revision:entry.revision,scope:entry.scope});}catch(_){} }
export function subscribeSearchCacheChanges(listener) { if(typeof listener!=='function')return()=>{};listeners.add(listener);return()=>listeners.delete(listener); }
export async function readSearchCacheEntry(userId=null) {
  const owner=validOwner(userId==null?await readVerifiedUser().catch(()=>null):{id:userId});
  if(!owner||validOwner(await readVerifiedUser().catch(()=>null))!==owner)return null;
  const epoch=cacheEpoch(owner),entry=await loadEntry(owner);
  return cacheEpoch(owner)===epoch&&validOwner(await readVerifiedUser().catch(()=>null))===owner&&usableForOffline(entry)?entry:null;
}
async function refreshForOwner(uid,force,epoch) {
  let cached=await loadEntry(uid);
  const previousCheck=await loadCheck(uid);
  if(!force&&usableForOffline(cached)&&cached.schema>=CACHE_SCHEMA&&cached.versioned===true&&revisionCheckFresh(previousCheck,cached))return cached.data;
  if(!force&&usableForOffline(cached)&&cached.schema>=CACHE_SCHEMA&&cached.versioned!==true&&cached.day===todayKey())return cached.data;
  if(cacheEpoch(uid)!==epoch||validOwner(await readVerifiedUser().catch(()=>null))!==uid)throw new Error('نشست پیش از تازه‌سازی کش تغییر کرد');
  const options={noStore:true,queueIfOffline:false,timeoutMs:45000};
  let response=await request('/my/search-cache?batch=1',{...options,headers:cached?.schema>=CACHE_SCHEMA&&cached?.versioned&&cached?.etag?{'If-None-Match':cached.etag}:undefined});
  // Collect bounded pages in memory. Never publish a partial snapshot or
  // replace the previous file if the scope/revision changes mid-transfer.
  if(response?.next_offset!=null){
    if(!validPayload(response)||!response.etag||!response.versioned)throw new Error('نسخه کش صفحه‌بندی‌شده معتبر نیست');
    const first=response,combined={drivers:[...first.drivers],vehicles:[...(first.vehicles||[])],lines:first.lines,bills:new Map(),temp_lines:new Map()};
    const merge=(map,rows)=>{for(const row of rows||[])if(row?.id!=null)map.set(String(row.id),row);};
    merge(combined.bills,first.bills);merge(combined.temp_lines,first.temp_lines);
    let offset=first.next_offset,previous=0;
    while(offset!=null){
      if(!Number.isSafeInteger(offset)||offset<=previous||offset>10000000||cacheEpoch(uid)!==epoch||validOwner(await readVerifiedUser().catch(()=>null))!==uid)throw new Error('تطبیق نسخه کش ناموفق بود');
      const page=await request('/my/search-cache?batch=1&offset='+offset+'&snapshot='+encodeURIComponent(first.etag),options);
      if(!validPayload(page)||page.etag!==first.etag||page.scope!==first.scope||page.revision!==first.revision||!Object.prototype.hasOwnProperty.call(page,'next_offset'))throw new Error('نسخه اطلاعات در زمان دریافت تغییر کرد');
      combined.drivers.push(...page.drivers);combined.vehicles.push(...(page.vehicles||[]));merge(combined.bills,page.bills);merge(combined.temp_lines,page.temp_lines);
      previous=offset;offset=page.next_offset;
    }
    // Also check the revision after the final payload was read.
    const verification=await request('/my/search-cache?batch=1',{...options,headers:{'If-None-Match':first.etag}});
    if(verification?.notModified!==true||verification.etag!==first.etag)throw new Error('نسخه اطلاعات در زمان دریافت تغییر کرد');
    response={...first,...combined,bills:[...combined.bills.values()],temp_lines:[...combined.temp_lines.values()],next_offset:null};
  }
  const owner=validOwner(await readVerifiedUser().catch(()=>null));
  if(cacheEpoch(uid)!==epoch||owner!==uid)throw new Error('نشست هنگام تازه‌سازی کش تغییر کرد');
  if(response?.notModified===true&&cached&&cached.schema>=CACHE_SCHEMA&&response.etag===cached.etag){
    cached.scopeCheckedAt=Date.now();
    if(cacheEpoch(uid)!==epoch)throw new Error('کش هنگام تازه‌سازی پاک شد');
    await persistEntry(uid,cached,epoch,true);
    await writeCheck(uid,cached.revision,cached.scope,cached.etag,epoch);
    for(const listener of listeners)try{listener({owner_id:uid,revision:cached.revision,scope:cached.scope,verified:true,unchanged:true,checkedAt:cached.scopeCheckedAt});}catch(_){}
    return cached.data;
  }
  if(!validPayload(response)||(response?.versioned===true&&!Array.isArray(response.vehicles)))throw new Error('ساختار کش جست‌وجو از سرور معتبر نیست');
  const versioned=response.versioned===true&&typeof response.revision==='string'&&typeof response.scope==='string'&&typeof response.etag==='string'&&response.etag.length<=512;
  const payload={drivers:response.drivers,vehicles:Array.isArray(response.vehicles)?response.vehicles:[],lines:response.lines,bills:Array.isArray(response.bills)?response.bills:[],temp_lines:Array.isArray(response.temp_lines)?response.temp_lines:[]};
  const same=!!cached&&cached.schema>=CACHE_SCHEMA&&samePayload(cached.data,payload)&&cached.revision===(versioned?response.revision:null)&&cached.scope===(versioned?response.scope:null)&&cached.etag===(versioned?response.etag:null)&&cached.versioned===versioned;
  if(!same){
    const entry={schema:CACHE_SCHEMA,owner_id:uid,versioned,revision:versioned?response.revision:null,scope:versioned?response.scope:null,etag:versioned?response.etag:null,scopeCheckedAt:Date.now(),day:todayKey(),savedAt:Date.now(),data:payload};
    if(cacheEpoch(uid)!==epoch)throw new Error('کش هنگام تازه‌سازی پاک شد');
    await persistEntry(uid,entry,epoch);
    if(cacheEpoch(uid)!==epoch||validOwner(await readVerifiedUser().catch(()=>null))!==uid)throw new Error('نشست تغییر کرد');
    cached=entry;
    emitSearchCacheChange(entry);
  } else if(cached) {
    cached.scopeCheckedAt=Date.now();
    if(cacheEpoch(uid)!==epoch)throw new Error('کش هنگام تازه‌سازی پاک شد');
    await persistEntry(uid,cached,epoch,true);
    for(const listener of listeners)try{listener({owner_id:uid,revision:cached.revision,scope:cached.scope,verified:true,unchanged:true,checkedAt:cached.scopeCheckedAt});}catch(_){}
  }
  await writeCheck(uid,cached.revision,cached.scope,cached.etag,epoch);
  return cached.data;
}
function runRefresh(uid,force) {
  const existing=flights.get(uid);if(existing)return existing;
  const epoch=cacheEpoch(uid);
  let task;
  task=refreshForOwner(uid,force,epoch).then(data=>{failedUntil.delete(uid);return data;}).catch(async error=>{
    failedUntil.set(uid,Date.now()+Math.max(30000,Number(error?.retryAfterMs||0)));
    if(cacheEpoch(uid)!==epoch)return {drivers:[],vehicles:[],lines:[]};
    const sameOwner=validOwner(await readVerifiedUser().catch(()=>null));
    if([401,403].includes(Number(error?.status)))return {drivers:[],vehicles:[],lines:[]};
    const cached=sameOwner===uid?await loadEntry(uid):null;
    return usableForOffline(cached)?cached.data:{drivers:[],vehicles:[],lines:[]};
  }).finally(()=>{if(flights.get(uid)===task)flights.delete(uid);});
  flights.set(uid,task);return task;
}
function scheduleRefresh(uid) {
  if(flights.has(uid)||scheduled.has(uid))return;
  const delay=Math.max(5000+Math.floor(Math.random()*25000),(failedUntil.get(uid)||0)-Date.now());
  const timer=setTimeout(()=>{scheduled.delete(uid);runRefresh(uid,false).catch(()=>{});},delay);
  scheduled.set(uid,timer);
}
export async function clearSearchCache(userId=null) {
  if(userId==null){globalCacheEpoch++;for(const timer of scheduled.values())clearTimeout(timer);scheduled.clear();flights.clear();}
  else {const uid=Number(userId);bumpCacheEpoch(uid);const timer=scheduled.get(uid);if(timer)clearTimeout(timer);scheduled.delete(uid);}
  await clearLegacyKey();
  await withCacheLock(async()=>{try {
    const allKeys=await AsyncStorage.getAllKeys();
    const cacheKeys=allKeys.filter(key=>key.startsWith(KEY_PREFIX)||key.startsWith(CHECK_PREFIX));
    const target=userId==null?cacheKeys:cacheKeys.filter(key=>key===KEY_PREFIX+Number(userId)||key===CHECK_PREFIX+Number(userId));
    if(target.length)await AsyncStorage.multiRemove(target);
    if(FileSystem.documentDirectory){const names=await FileSystem.readDirectoryAsync(FileSystem.documentDirectory);const prefix=FILE_PREFIX+(userId==null?'':Number(userId)+'-');for(const name of names)if(name.startsWith(prefix)&&/^[a-z0-9-]+[.]json(?:[.]partial)?$/.test(name))await FileSystem.deleteAsync(FileSystem.documentDirectory+name,{idempotent:true}).catch(()=>{});}
  } catch (_) {}});
  if(userId==null)failedUntil.clear();else failedUntil.delete(Number(userId));
}
export async function scheduleSearchCacheRefresh(){const uid=validOwner(await readVerifiedUser().catch(()=>null));if(uid)scheduleRefresh(uid);}
export async function refreshSearchCache(force = false) {
  await clearLegacyKey();
  const uid=validOwner(await readVerifiedUser().catch(()=>null));
  if(!uid)return {drivers:[],vehicles:[],lines:[]};
  const cached=await loadEntry(uid),check=await loadCheck(uid),usable=usableForOffline(cached);
  const fresh=usable&&cached.schema>=CACHE_SCHEMA&&(cached.versioned===true?revisionCheckFresh(check,cached):cached.day===todayKey());
  if(!force&&fresh)return cached.data;
  if(!force&&Date.now()<(failedUntil.get(uid)||0))return usable?cached.data:{drivers:[],vehicles:[],lines:[]};
  if(!force&&usable&&cached.schema>=CACHE_SCHEMA){scheduleRefresh(uid);return cached.data;}
  const timer=scheduled.get(uid);if(timer){clearTimeout(timer);scheduled.delete(uid);}
  return runRefresh(uid,force);
}
export async function offlineSearch(q,mode=null) {
  await clearLegacyKey();
  const uid=validOwner(await readVerifiedUser().catch(()=>null));
  q = String(q || '').trim(); if (!q||!uid) return [];
  const qDigits = digitsOnly(q);
  const exactMode=mode||(qDigits.length===10&&/^\d{10}$/.test(qDigits)&&!q.includes('ت')?'nid':q.includes('ت')?'plate':null);
  const plateDigits=value=>{const raw=String(value??'');const n=digitsOnly(raw);const match=raw.match(/([0-9۰-۹٠-٩]{2})\s*ت\s*([0-9۰-۹٠-٩]{3})(?:\s*[- ]?\s*([0-9۰-۹٠-٩]{2}))?/);if(match)return !match[3]||digitsOnly(match[3])==='12'?digitsOnly(match[1])+digitsOnly(match[2]):'';return n.length===5?n:n.length===7&&n.endsWith('12')?n.slice(0,5):n.length===7&&n.startsWith('12')?n.slice(2):'';};
  const qPlate = qDigits.length >= 5 ? buildTaxiPlate12(qDigits.slice(0, 2), qDigits.slice(2, 5)) : null;
  const epoch=cacheEpoch(uid);
  const entry=await loadEntry(uid),data=entry?.data;
  if(cacheEpoch(uid)!==epoch||validOwner(await readVerifiedUser().catch(()=>null))!==uid)return [];
  if (!usableForOffline(entry)||!data || (!data.drivers && !data.vehicles)) return [];
  const norm = (s) => String(s || '');
  const dig = (s) => digitsOnly(s);
  const drivers = Array.isArray(data.drivers) ? data.drivers : [];
  const vehicles = Array.isArray(data.vehicles) ? data.vehicles : [];
  const qPlateNormalized=exactMode==='plate'?plateDigits(q):'';
  // Avoid checking every vehicle once per driver for an exact plate query.
  const hasExactVehicle=qPlateNormalized?vehicles.some(v=>[v.plate,v.plate_normalized].some(value=>plateDigits(value)===qPlateNormalized)):false;
  const foundDrivers = exactMode==='plate'&&hasExactVehicle?[]:drivers.filter((d) => {
    if(exactMode==='nid')return dig(d.national_id||d.national_code)===qDigits;
    if(exactMode==='plate')return !!qPlateNormalized&&[d.plate,d.plate_normalized,d.vehicle?.plate].some(value=>plateDigits(value)===qPlateNormalized);
    const hay = norm(d.first_name) + ' ' + norm(d.last_name) + ' ' + norm(d.plate) + ' ' + norm(d.plate_normalized);
    return norm(d.national_id).indexOf(q) >= 0
      || (qDigits && dig(d.national_id).indexOf(qDigits) >= 0)
      || hay.indexOf(q) >= 0
      || (qPlate && hay.indexOf(qPlate) >= 0)
      || (qPlate && norm(d.plate_normalized).indexOf(qPlate) >= 0)
      || (qDigits && dig(d.plate).indexOf(qDigits.slice(0,5)) >= 0)
      || (qDigits && dig(d.plate_normalized).indexOf(qDigits.slice(0,5)) >= 0)
      || (qDigits && dig(d.plate).indexOf(qDigits) >= 0);
  }).map(d=>{
    const vehicle=d.vehicle&&typeof d.vehicle==='object'?d.vehicle:(d.vehicle_id?{
      id:d.vehicle_id,plate:d.vehicle_plate||d.plate,model_name:d.vehicle_model_name||null,
      model_year:d.vehicle_model_year||null,line_id:d.vehicle_line_id||null,
      line_code:d.vehicle_line_code||d.line_code||null,line_origin:d.vehicle_line_origin||null,
      line_destination:d.vehicle_line_destination||null,line_code_in_line:d.line_code_in_line||null,
      vd_role:d.vehicle_role||null,vd_shift:d.vehicle_shift||null,
      tech_inspection_expire:d.tech_inspection_expire||null,insurance_expire:d.insurance_expire||null,
      inspection_status:d.inspection_status||null,insurance_status:d.insurance_status||null,
      beneficiary_name:d.beneficiary_name||null,
    }:{});
    const ownBills=(Array.isArray(data.bills)?data.bills:[]).filter(b=>
      (d.id&&String(b.driver_id)===String(d.id))||
      (d.national_id&&String(b.national_id)===String(d.national_id))||
      (vehicle.id&&String(b.vehicle_id)===String(vehicle.id))||
      (vehicle.plate&&String(b.plate)===String(vehicle.plate))
    );
    const ownTempLines=Array.isArray(d.temp_lines)?d.temp_lines:(Array.isArray(data.temp_lines)?data.temp_lines.filter(row=>String(row.driver_id)===String(d.id)):[]);
    return {...d,offline_type:'driver',vehicle,offline_bills:ownBills,offline_cache:true,offline_cache_schema:entry.schema,warnings:Array.isArray(d.warnings)?d.warnings:[],temp_lines:ownTempLines};
  });
  const foundVehicles = vehicles.filter((v) => {
    if(exactMode==='nid')return false;
    if(exactMode==='plate')return !!qPlateNormalized&&[v.plate,v.plate_normalized].some(value=>plateDigits(value)===qPlateNormalized);
    const hay = norm(v.plate) + ' ' + norm(v.plate_normalized) + ' ' + norm(v.model_name);
    return hay.indexOf(q) >= 0
      || (qPlate && hay.indexOf(qPlate) >= 0)
      || (qDigits && dig(v.plate).indexOf(qDigits.slice(0,5)) >= 0)
      || (qDigits && dig(v.plate_normalized).indexOf(qDigits.slice(0,5)) >= 0);
  }).map((v) => {
    const related=drivers.filter(d=>(v.id&&String(d.vehicle_id||d.vehicle?.id)===String(v.id))||(v.plate&&plateDigits(d.vehicle_plate||d.plate||d.vehicle?.plate)===plateDigits(v.plate)));
    const roles={beneficiary:'بهره‌بردار',helper:'کمکی',driver:'راننده'},shifts={morning:'صبح',evening:'عصر',night:'شب',صبح:'صبح',عصر:'عصر',شب:'شب'};
    const attached=related.map(d=>({...d,role:d.vehicle_role||d.vehicle?.vd_role||d.role||null,role_fa:d.role_fa||roles[d.vehicle_role||d.vehicle?.vd_role||d.role]||null,shift_fa:d.shift_fa||shifts[d.vehicle_shift||d.vehicle?.vd_shift]||d.vehicle_shift||d.vehicle?.vd_shift||null,offline_cache:true,offline_cache_schema:entry.schema,offline_bills:(Array.isArray(data.bills)?data.bills:[]).filter(b=>(d.id&&String(b.driver_id)===String(d.id))||(d.national_id&&String(b.national_id)===String(d.national_id))||(v.id&&String(b.vehicle_id)===String(v.id))||(v.plate&&String(b.plate)===String(v.plate)))}));
    return {...v,offline_type:'vehicle',drivers:attached,offline_cache:true,offline_cache_schema:entry.schema};
  });
  return foundDrivers.concat(foundVehicles).slice(0, 50);
}

// A cache miss must not wait for the full line snapshot. The existing scoped
// exact lookup is authoritative for both plate and national ID.
export async function lookupTaxiOrDriver(term,kind){
  const owner=validOwner(await readVerifiedUser().catch(()=>null));
  if(!owner)throw new Error('ابتدا وارد حساب کاربری شوید.');
  const epoch=cacheEpoch(owner);
  const path='/search?'+(kind==='plate'?'plate=':'national_id=')+encodeURIComponent(term);
  let response;
  try{
    response=await request(path,{noStore:true,forceNetwork:true,queueIfOffline:false,timeoutMs:10000,retry:false});
  }catch(error){
    // A server rejection is authoritative. Only transport failures can use
    // the last verified, account-scoped snapshot.
    if(Number(error?.status)>0&&![408,429].includes(Number(error.status))&&Number(error.status)<500)throw error;
    const found=await offlineSearch(term,kind);
    if(cacheEpoch(owner)!==epoch||validOwner(await readVerifiedUser().catch(()=>null))!==owner)throw new Error('نشست تغییر کرده است');
    if(found.length)return {source:'offline',item:found.find(item=>kind==='plate'?item.offline_type==='vehicle':item.offline_type==='driver')||found[0]};
    throw error;
  }
  if(cacheEpoch(owner)!==epoch||validOwner(await readVerifiedUser().catch(()=>null))!==owner)throw new Error('نشست تغییر کرده است');
  const id=Number(kind==='plate'?response?.vehicle?.id:response?.driver?.id);
  if(response?.type!==(kind==='plate'?'vehicle':'driver')||!Number.isSafeInteger(id)||id<=0)throw Object.assign(new Error('پاسخ استعلام سرور معتبر نیست.'),{status:502});
  scheduleRefresh(owner);
  return {source:'server',item:response};
}
