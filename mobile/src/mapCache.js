/**
 * کش تایل‌های نقشهٔ مشهد با expo-file-system.
 * تایل‌ها به‌صورت فایل در پوشهٔ دائمی ذخیره می‌شوند.
 * در WebView با یک ServiceWorker-like injection بارگذاری می‌شوند.
 */
import * as FileSystem from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';

const TILE_DIR = FileSystem.documentDirectory + 'map_tiles/';
const CACHE_META_KEY = 'map_tiles_cached_v3';
const MASHHAD = { minLat: 36.20, maxLat: 36.40, minLng: 59.48, maxLng: 59.78 };

function latToY(lat, z) {
  const r = Math.PI / 180;
  return Math.floor((1 - Math.log(Math.tan(lat * r) + 1 / Math.cos(lat * r)) / Math.PI) / 2 * Math.pow(2, z));
}
function lngToX(lng, z) {
  return Math.floor((lng + 180) / 360 * Math.pow(2, z));
}

function tileUrlFor(provider, s, z, x, y, neshanKey) {
  switch (provider) {
    case 'google': return `https://mt1.google.com/vt/lyrs=m&x=${x}&y=${y}&z=${z}`;
    case 'neshan': return neshanKey ? `https://static.neshan.org/sdk/leaflet/1.4.0/standard-day/${z}/${x}/${y}.png` : `https://${s}.tile.openstreetmap.org/${z}/${x}/${y}.png`;
    default: return `https://${s}.tile.openstreetmap.org/${z}/${x}/${y}.png`;
  }
}

function getTileUrls(provider = 'osm', neshanKey = '') {
  const urls = []; const subs = ['a', 'b', 'c'];
  for (let z = 12; z <= 15; z++) {
    const x0 = lngToX(MASHHAD.minLng, z), x1 = lngToX(MASHHAD.maxLng, z);
    const y0 = latToY(MASHHAD.maxLat, z), y1 = latToY(MASHHAD.minLat, z);
    for (let x = x0; x <= x1; x++)
      for (let y = y0; y <= y1; y++) {
        const s = subs[(x + y) % 3];
        urls.push({ url: tileUrlFor(provider, s, z, x, y, neshanKey), z, x, y });
      }
  }
  return urls;
}

// Cache keys include the provider. A tile from another source must never be reused.
function tileFile(z, x, y, provider = 'osm') {
  const safe = ['osm', 'google', 'neshan'].includes(provider) ? provider : 'osm';
  return TILE_DIR + safe + '_' + z + '_' + x + '_' + y + '.png';
}
const MAX_CACHE_BYTES = 80 * 1024 * 1024;
const MAX_CACHE_AGE_MS = 14 * 24 * 3600 * 1000;
export async function pruneMapTileCache(now = Date.now()) {
  const dir = await FileSystem.getInfoAsync(TILE_DIR).catch(() => ({exists:false}));
  if (!dir.exists) return {deleted:0,bytes:0};
  const names = await FileSystem.readDirectoryAsync(TILE_DIR).catch(() => []);
  const entries = [];
  let deleted = 0, bytes = 0;
  for (const name of names) {
    if (!/^(?:osm|google|neshan)_\\d+_\\d+_\\d+\\.png$/.test(name)) {
      // Remove only legacy cache files from this app-owned directory.
      if (/^\\d+_\\d+_\\d+\\.png$/.test(name)) {
        await FileSystem.deleteAsync(TILE_DIR + name, {idempotent:true}).catch(() => {});
        deleted++;
      }
      continue;
    }
    const uri = TILE_DIR + name;
    const info = await FileSystem.getInfoAsync(uri).catch(() => ({exists:false}));
    if (!info.exists || !Number.isFinite(info.size)) continue;
    const modified = Number(info.modificationTime || 0) * 1000;
    if (modified && now - modified > MAX_CACHE_AGE_MS) {
      await FileSystem.deleteAsync(uri, {idempotent:true}).catch(() => {});
      deleted++;
      continue;
    }
    entries.push({uri,size:info.size,modified});
    bytes += info.size;
  }
  entries.sort((a,b) => a.modified - b.modified);
  for (const file of entries) {
    if (bytes <= MAX_CACHE_BYTES) break;
    await FileSystem.deleteAsync(file.uri, {idempotent:true}).catch(() => {});
    bytes -= file.size; deleted++;
  }
  return {deleted,bytes};
}

export const VISIBLE_MAP_DIR='kh-map-visible-v1';
const VISIBLE_DIR=FileSystem.cacheDirectory+VISIBLE_MAP_DIR+'/';
const TILE_META='kh_visible_tiles_v1:';
const FALLBACK_FRESH_MS=7*24*60*60*1000;
let tileTail=Promise.resolve(),activeTiles=0;
const tileFlights=new Map(),tileWaiters=[];
function tileSerial(fn){const next=tileTail.catch(()=>{}).then(fn);tileTail=next;return next;}
function validTile(z,x,y){return Number.isInteger(z)&&z>=0&&z<=19&&Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<2**z&&y<2**z;}
function tileHeader(headers,name){return Object.entries(headers||{}).find(([key])=>key.toLowerCase()===name)?.[1]||'';}
function tileFreshUntil(headers,now){
  const cc=String(tileHeader(headers,'cache-control'));
  if(/no-cache|no-store/i.test(cc))return now;
  const age=/max-age=(\d+)/i.exec(cc);
  if(age)return now+Math.min(30*86400,Number(age[1]))*1000;
  const expires=Date.parse(tileHeader(headers,'expires'));
  return Number.isFinite(expires)?Math.max(now,expires):now+FALLBACK_FRESH_MS;
}
async function limitedTile(fn){if(activeTiles>=3)await new Promise(r=>tileWaiters.push(r));else activeTiles++;
  try{return await fn();}finally{const next=tileWaiters.shift();if(next)next();else activeTiles--;}}
// A stalled tile must release one of the three download slots; discard late output.
async function boundedTileDownload(url,tmp,options){
  let timer,expired=false;
  const native=typeof FileSystem.createDownloadResumable==='function'?FileSystem.createDownloadResumable(url,tmp,options):null;
  const job=Promise.resolve().then(()=>native?native.downloadAsync():FileSystem.downloadAsync(url,tmp,options));
  job.finally(()=>{if(expired)FileSystem.deleteAsync(tmp,{idempotent:true}).catch(()=>{});}).catch(()=>{});
  try{return await Promise.race([job,new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;try{native?.pauseAsync()?.catch(()=>{});}catch{}reject(new Error('tile download timeout'));},12000);})]);}
  finally{clearTimeout(timer);}
}
// Visible tiles use a separate opportunistically pruned cache; offline
// explicitly downloaded tiles keep their existing 80 MB / 14-day policy.
const VISIBLE_MAX_BYTES=40*1024*1024;
const VISIBLE_MAX_AGE_MS=14*24*3600*1000;
let lastVisiblePrune=0;
export async function pruneVisibleTileCache(now=Date.now()){
  const names=await FileSystem.readDirectoryAsync(VISIBLE_DIR).catch(()=>[]);
  let total=0,deleted=0;const keep=[];
  for(const name of names){
    if(!/^\d+_\d+_\d+\.png$/.test(name))continue;
    const uri=VISIBLE_DIR+name;
    const fi=await FileSystem.getInfoAsync(uri).catch(()=>null);
    if(!fi?.exists)continue;
    const size=Number(fi.size||0),modified=Number(fi.modificationTime||0)*1000;
    const stale=!size||size>1024*1024||(modified>0&&now-modified>VISIBLE_MAX_AGE_MS);
    if(stale){await FileSystem.deleteAsync(uri,{idempotent:true}).catch(()=>{});deleted++;continue;}
    keep.push({uri,size,modified});total+=size;
  }
  keep.sort((a,b)=>a.modified-b.modified);
  for(const item of keep){if(total<=VISIBLE_MAX_BYTES)break;await FileSystem.deleteAsync(item.uri,{idempotent:true}).catch(()=>{});total-=item.size;deleted++;}
  return {deleted,bytes:total};
}
async function periodicVisiblePrune(){
  const now=Date.now();if(now-lastVisiblePrune<30*60*1000)return;
  lastVisiblePrune=now;
  if(typeof FileSystem.readDirectoryAsync==='function')await pruneVisibleTileCache(now).catch(()=>{});
}

async function localPng(uri){
  try{const fi=await FileSystem.getInfoAsync(uri);if(!fi.exists||Number(fi.size)<1)return null;
    const raw=await FileSystem.readAsStringAsync(uri,{encoding:FileSystem.EncodingType.Base64});
    return raw.startsWith('iVBORw0KGg')?'data:image/png;base64,'+raw:null;
  }catch{return null;}
}
// Cache only visible OSM tiles automatically, respecting the provider's HTTP
// cache directives. No speculative offline prefetch is triggered by rendering.
export async function resolveVisibleOsmTile(z,x,y,{offline=false}={}){
  if(!validTile(z,x,y))return null;
  const key=z+'_'+x+'_'+y,uri=VISIBLE_DIR+key+'.png',metaKey=TILE_META+key;
  if(tileFlights.has(key))return tileFlights.get(key);
  const task=limitedTile(async()=>{
    const old=await localPng(uri);
    let meta={};try{meta=JSON.parse(await AsyncStorage.getItem(metaKey)||'{}')||{};}catch{}
    if(offline)return old||await localPng(tileFile(z,x,y,'osm'));
    if(old&&Date.now()<Number(meta.freshUntil||0))return old;
    await FileSystem.makeDirectoryAsync(VISIBLE_DIR,{intermediates:true});
    await periodicVisiblePrune();
    const tmp=uri+'.'+Math.random().toString(36).slice(2)+'.part';
    try{
      const headers={'User-Agent':'Khatyar Android/2 (khat-yar.ir)'};
      if(old&&meta.etag)headers['If-None-Match']=meta.etag;
      if(old&&meta.modified)headers['If-Modified-Since']=meta.modified;
      const response=await boundedTileDownload('https://tile.openstreetmap.org/'+z+'/'+x+'/'+y+'.png',tmp,{headers,md5:true});
      const noStore=/no-store/i.test(String(tileHeader(response.headers,'cache-control')));
      const nextMeta={etag:tileHeader(response.headers,'etag')||meta.etag||'',modified:tileHeader(response.headers,'last-modified')||meta.modified||'',freshUntil:tileFreshUntil(response.headers,Date.now())};
      if(response.status===304&&old){await AsyncStorage.setItem(metaKey,JSON.stringify(nextMeta));return old;}
      if(response.status!==200)return old;
      const data=await localPng(tmp);if(!data)return old;
      if(noStore){await FileSystem.deleteAsync(uri,{idempotent:true}).catch(()=>{});await AsyncStorage.removeItem(metaKey).catch(()=>{});return data;}
      // Do not replace identical bytes, even if a provider omitted ETag.
      if(data!==old){
        await tileSerial(async()=>{
          const backup=uri+'.old';
          await FileSystem.deleteAsync(backup,{idempotent:true}).catch(()=>{});
          if(old)await FileSystem.moveAsync({from:uri,to:backup});
          try{await FileSystem.moveAsync({from:tmp,to:uri});}catch(error){if(old)await FileSystem.moveAsync({from:backup,to:uri}).catch(()=>{});throw error;}
          await FileSystem.deleteAsync(backup,{idempotent:true}).catch(()=>{});
        });
      }
      await AsyncStorage.setItem(metaKey,JSON.stringify(nextMeta));return data;
    }catch{return old;}finally{await FileSystem.deleteAsync(tmp,{idempotent:true}).catch(()=>{});}
  }).catch(()=>null).finally(()=>{tileFlights.delete(key);});
  tileFlights.set(key,task);return task;
}

export async function getTileCacheMeta() {
  try { const d=await AsyncStorage.getItem(CACHE_META_KEY); return d?JSON.parse(d):null; } catch { return null; }
}

export async function isTileCached(provider = null) {
  try {
    const d = await AsyncStorage.getItem(CACHE_META_KEY);
    if (!d) return false;
    const meta = JSON.parse(d);
    return meta.at && (Date.now() - meta.at) < 14 * 24 * 3600 * 1000 && meta.count > 50 && (!provider || meta.provider === provider);
  } catch { return false; }
}

export async function cacheMashhadTiles(onProgress, provider = 'osm', neshanKey = '') {
  // ساخت پوشه
  const info = await FileSystem.getInfoAsync(TILE_DIR);
  if (!info.exists) await FileSystem.makeDirectoryAsync(TILE_DIR, { intermediates: true });
  await pruneMapTileCache();
  const tiles = getTileUrls(provider, neshanKey);
  const total = tiles.length;
  let done = 0, saved = 0;
  for (const t of tiles) {
    const path = tileFile(t.z, t.x, t.y, provider);
    // اگر قبلاً ذخیره شده، رد کن
    const fi = await FileSystem.getInfoAsync(path).catch(() => ({ exists: false }));
    if (!fi.exists) {
      try {
        const result = await FileSystem.downloadAsync(t.url, path);
        if (result.status >= 200 && result.status < 300) saved++;
        else await FileSystem.deleteAsync(path, {idempotent:true}).catch(() => {});
      } catch {}
    } else { saved++; }
    done++;
    onProgress && onProgress(done, total, saved);
    // هر ۲۰ تایل کوتاه صبر کن تا UI block نشود
    if (done % 20 === 0) await new Promise(r => setTimeout(r, 10));
  }
  await pruneMapTileCache();
  await AsyncStorage.setItem(CACHE_META_KEY, JSON.stringify({ at: Date.now(), count: saved, provider }));
  return { total, saved };
}

// بازگرداندن base64 یک تایل از فایل محلی (برای inject در WebView)
export async function getLocalTileBase64(z, x, y, provider = 'osm') {
  try {
    if(provider==='osm'){
      const visible=await localPng(VISIBLE_DIR+z+'_'+x+'_'+y+'.png');
      if(visible)return visible.slice('data:image/png;base64,'.length);
    }
    const path = tileFile(z, x, y, provider);
    const fi = await FileSystem.getInfoAsync(path).catch(() => ({ exists: false }));
    if (!fi.exists) return null;
    return await FileSystem.readAsStringAsync(path, { encoding: FileSystem.EncodingType.Base64 });
  } catch { return null; }
}

// آدرس فایل محلی یک تایل (برای استفاده در WebView با allowFileAccess)
export function localTileUri(z, x, y, provider = 'osm') { return tileFile(z, x, y, provider); }

export function tilesDirUri() { return TILE_DIR; }


export async function loadLocalTilesAround(lat, lng, zoom = 15, radius = 2, provider = 'osm') {
  const cx=lngToX(lng,zoom), cy=latToY(lat,zoom), out={};
  for(let dx=-radius;dx<=radius;dx++) for(let dy=-radius;dy<=radius;dy++){
    const x=cx+dx,y=cy+dy,key=`${zoom}_${x}_${y}`;
    const b64=await getLocalTileBase64(zoom,x,y,provider);
    if(b64) out[key]=`data:image/png;base64,${b64}`;
  }
  return out;
}
