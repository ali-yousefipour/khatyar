import AsyncStorage from '@react-native-async-storage/async-storage';
import { request } from './api';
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
const OFFLINE_SCOPE_TTL_MS = 24 * 60 * 60 * 1000;
const flights = new Map();
const scheduled = new Map();
const cacheEpochs = new Map();
let legacyCleanup = null;
let globalCacheEpoch = 0;
function todayKey() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
function validOwner(owner) { const id=Number(owner?.id); return Number.isSafeInteger(id)&&id>0?id:null; }
async function clearLegacyKey() {
  if (!legacyCleanup) legacyCleanup = AsyncStorage.removeItem(LEGACY_KEY).catch(() => { legacyCleanup=null; });
  await legacyCleanup;
}
async function loadEntry(uid) {
  try { const raw=await AsyncStorage.getItem(KEY_PREFIX+uid); const entry=raw?JSON.parse(raw):null; return entry&&entry.schema===2&&Number(entry.owner_id)===uid&&entry.data?entry:null; } catch (_) { return null; }
}
async function loadCheck(uid) { try { return JSON.parse(await AsyncStorage.getItem(CHECK_PREFIX+uid)||'null'); } catch (_) { return null; } }
function cacheEpoch(uid) { return `${globalCacheEpoch}:${cacheEpochs.get(uid)||0}`; }
function bumpCacheEpoch(uid) { cacheEpochs.set(uid,cacheEpoch(uid)+1);flights.delete(uid); }
function usableForOffline(entry) { const checked=Number(entry?.scopeCheckedAt); return !!entry&&Number.isFinite(checked)&&checked>0&&checked<=Date.now()&&Date.now()-checked<=OFFLINE_SCOPE_TTL_MS; }
function revisionCheckFresh(check,cached) { return !!check&&Number.isFinite(Number(check.checkedAt))&&Date.now()>=Number(check.checkedAt)&&Date.now()-Number(check.checkedAt)<CHECK_TTL_MS&&check.revision===cached?.revision&&check.scope===cached?.scope&&check.etag===cached?.etag; }
function validPayload(value) { return value&&Array.isArray(value.drivers)&&Array.isArray(value.lines)&&(value.vehicles===undefined||Array.isArray(value.vehicles)); }
async function writeCheck(uid,revision,scope,etag,epoch) {
  if(cacheEpoch(uid)!==epoch)return;
  await AsyncStorage.setItem(CHECK_PREFIX+uid,JSON.stringify({checkedAt:Date.now(),revision:revision||null,scope:scope||null,etag:etag||null}));
}
function samePayload(a,b) { try { return JSON.stringify(a)===JSON.stringify(b); } catch (_) { return false; } }
async function refreshForOwner(uid,force,epoch) {
  let cached=await loadEntry(uid);
  const previousCheck=await loadCheck(uid);
  if(!force&&usableForOffline(cached)&&cached.versioned===true&&revisionCheckFresh(previousCheck,cached))return cached.data;
  if(!force&&usableForOffline(cached)&&cached.versioned!==true&&cached.day===todayKey())return cached.data;
  if(cacheEpoch(uid)!==epoch||validOwner(await readVerifiedUser().catch(()=>null))!==uid)throw new Error('نشست پیش از تازه‌سازی کش تغییر کرد');
  const response=await request('/my/search-cache',{noStore:true,queueIfOffline:false,timeoutMs:12000,headers:cached?.versioned&&cached?.etag?{'If-None-Match':cached.etag}:undefined});
  const owner=validOwner(await readVerifiedUser().catch(()=>null));
  if(cacheEpoch(uid)!==epoch||owner!==uid)throw new Error('نشست هنگام تازه‌سازی کش تغییر کرد');
  if(response?.notModified===true&&cached&&response.etag===cached.etag){
    cached.scopeCheckedAt=Date.now();
    if(cacheEpoch(uid)!==epoch)throw new Error('کش هنگام تازه‌سازی پاک شد');
    await AsyncStorage.setItem(KEY_PREFIX+uid,JSON.stringify(cached));
    await writeCheck(uid,cached.revision,cached.scope,cached.etag,epoch);
    return cached.data;
  }
  if(!validPayload(response)||(response?.versioned===true&&!Array.isArray(response.vehicles)))throw new Error('ساختار کش جست‌وجو از سرور معتبر نیست');
  const versioned=response.versioned===true&&typeof response.revision==='string'&&typeof response.scope==='string'&&typeof response.etag==='string'&&response.etag.length<=512;
  const payload={drivers:response.drivers,vehicles:Array.isArray(response.vehicles)?response.vehicles:[],lines:response.lines};
  const same=!!cached&&samePayload(cached.data,payload)&&cached.revision===(versioned?response.revision:null)&&cached.scope===(versioned?response.scope:null)&&cached.etag===(versioned?response.etag:null)&&cached.versioned===versioned;
  if(!same){
    const entry={schema:2,owner_id:uid,versioned,revision:versioned?response.revision:null,scope:versioned?response.scope:null,etag:versioned?response.etag:null,scopeCheckedAt:Date.now(),day:todayKey(),savedAt:Date.now(),data:payload};
    if(cacheEpoch(uid)!==epoch)throw new Error('کش هنگام تازه‌سازی پاک شد');
    await AsyncStorage.setItem(KEY_PREFIX+uid,JSON.stringify(entry));
    cached=entry;
  } else if(cached) {
    cached.scopeCheckedAt=Date.now();
    if(cacheEpoch(uid)!==epoch)throw new Error('کش هنگام تازه‌سازی پاک شد');
    await AsyncStorage.setItem(KEY_PREFIX+uid,JSON.stringify(cached));
  }
  await writeCheck(uid,cached.revision,cached.scope,cached.etag,epoch);
  return cached.data;
}
function runRefresh(uid,force) {
  const existing=flights.get(uid);if(existing)return existing;
  const epoch=cacheEpoch(uid);
  let task;
  task=refreshForOwner(uid,force,epoch).catch(async()=>{
    if(cacheEpoch(uid)!==epoch)return {drivers:[],vehicles:[],lines:[]};
    const sameOwner=validOwner(await readVerifiedUser().catch(()=>null));
    const cached=sameOwner===uid?await loadEntry(uid):null;
    return usableForOffline(cached)?cached.data:{drivers:[],vehicles:[],lines:[]};
  }).finally(()=>{if(flights.get(uid)===task)flights.delete(uid);});
  flights.set(uid,task);return task;
}
function scheduleRefresh(uid) {
  if(flights.has(uid)||scheduled.has(uid))return;
  const delay=5000+Math.floor(Math.random()*25000);
  const timer=setTimeout(()=>{scheduled.delete(uid);runRefresh(uid,false).catch(()=>{});},delay);
  scheduled.set(uid,timer);
}
export async function clearSearchCache(userId=null) {
  if(userId==null){globalCacheEpoch++;for(const timer of scheduled.values())clearTimeout(timer);scheduled.clear();flights.clear();}
  else {const uid=Number(userId);bumpCacheEpoch(uid);const timer=scheduled.get(uid);if(timer)clearTimeout(timer);scheduled.delete(uid);}
  await clearLegacyKey();
  try {
    const allKeys=await AsyncStorage.getAllKeys();
    const cacheKeys=allKeys.filter(key=>key.startsWith(KEY_PREFIX)||key.startsWith(CHECK_PREFIX));
    const target=userId==null?cacheKeys:cacheKeys.filter(key=>key===KEY_PREFIX+Number(userId)||key===CHECK_PREFIX+Number(userId));
    if(target.length)await AsyncStorage.multiRemove(target);
  } catch (_) {}
}
export async function refreshSearchCache(force = false) {
  await clearLegacyKey();
  const uid=validOwner(await readVerifiedUser().catch(()=>null));
  if(!uid)return {drivers:[],vehicles:[],lines:[]};
  const cached=await loadEntry(uid),check=await loadCheck(uid),usable=usableForOffline(cached);
  const fresh=usable&&(cached.versioned===true?revisionCheckFresh(check,cached):cached.day===todayKey());
  if(!force&&fresh)return cached.data;
  if(!force&&usable){scheduleRefresh(uid);return cached.data;}
  const timer=scheduled.get(uid);if(timer){clearTimeout(timer);scheduled.delete(uid);}
  return runRefresh(uid,force);
}
export async function offlineSearch(q) {
  await clearLegacyKey();
  const uid=validOwner(await readVerifiedUser().catch(()=>null));
  q = String(q || '').trim(); if (!q||!uid) return [];
  const qDigits = digitsOnly(q);
  const qPlate = qDigits.length >= 5 ? buildTaxiPlate12(qDigits.slice(0, 2), qDigits.slice(2, 5)) : null;
  const entry=await loadEntry(uid),data=entry?.data;
  if (!usableForOffline(entry)||!data || (!data.drivers && !data.vehicles)) return [];
  const norm = (s) => String(s || '');
  const dig = (s) => digitsOnly(s);
  const drivers = Array.isArray(data.drivers) ? data.drivers : [];
  const vehicles = Array.isArray(data.vehicles) ? data.vehicles : [];
  const foundDrivers = drivers.filter((d) => {
    const hay = norm(d.first_name) + ' ' + norm(d.last_name) + ' ' + norm(d.plate) + ' ' + norm(d.plate_normalized);
    return norm(d.national_id).indexOf(q) >= 0
      || (qDigits && dig(d.national_id).indexOf(qDigits) >= 0)
      || hay.indexOf(q) >= 0
      || (qPlate && hay.indexOf(qPlate) >= 0)
      || (qPlate && norm(d.plate_normalized).indexOf(qPlate) >= 0)
      || (qDigits && dig(d.plate).indexOf(qDigits.slice(0,5)) >= 0)
      || (qDigits && dig(d.plate_normalized).indexOf(qDigits.slice(0,5)) >= 0)
      || (qDigits && dig(d.plate).indexOf(qDigits) >= 0);
  });
  const foundVehicles = vehicles.filter((v) => {
    const hay = norm(v.plate) + ' ' + norm(v.plate_normalized) + ' ' + norm(v.model_name);
    return hay.indexOf(q) >= 0
      || (qPlate && hay.indexOf(qPlate) >= 0)
      || (qDigits && dig(v.plate).indexOf(qDigits.slice(0,5)) >= 0)
      || (qDigits && dig(v.plate_normalized).indexOf(qDigits.slice(0,5)) >= 0);
  }).map((v) => ({ ...v, offline_type: 'vehicle' }));
  return foundDrivers.concat(foundVehicles).slice(0, 50);
}
