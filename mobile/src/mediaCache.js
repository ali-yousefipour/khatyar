import * as FileSystem from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {readVerifiedUser} from './offlineSession';

export const VIEWED_MEDIA_DIR='kh-viewed-media-v1';
const PREFIX='kh_viewed_media_v1:';
const FRESH_MS=5*60*1000,MAX_AGE=30*24*60*60*1000,MAX_BYTES=192*1024*1024,MAX_FILES=1200;
const ROOT=FileSystem.cacheDirectory?FileSystem.cacheDirectory+VIEWED_MEDIA_DIR+'/':null;
let generation=0,writeTail=Promise.resolve(),active=0,clearing=false;
const inflight=new Map(),listeners=new Set(),waiting=[];
const header=(headers,name)=>Object.entries(headers||{}).find(([key])=>key.toLowerCase()===name)?.[1]||'';
function serial(fn){const next=writeTail.catch(()=>{}).then(fn);writeTail=next;return next;}
function emit(){for(const fn of listeners)try{fn(generation);}catch{}}
export function imageCacheEpoch(){return generation;}
export function subscribeImageCacheInvalidation(fn){listeners.add(fn);return()=>listeners.delete(fn);}
async function drop(uri){if(uri)await FileSystem.deleteAsync(uri,{idempotent:true}).catch(()=>{});}
function cacheIdentity(source){
  // Persist only authenticated first-party media, never signed URLs or
  // arbitrary external images. External images keep their normal HTTP cache.
  if(!ROOT||typeof source?.uri!=='string'||!/^https:\/\/khat-yar\.ir\/api\/media\?/.test(source.uri))return null;
  try{
    const query=source.uri.slice(source.uri.indexOf('?')+1).split('&');
    const parts=query.map(x=>{const i=x.indexOf('=');return [decodeURIComponent(i<0?x:x.slice(0,i)),i<0?'':decodeURIComponent(x.slice(i+1))];});
    if(parts.some(([k])=>k!=='path'&&k!=='v')||parts.filter(([k])=>k==='path').length!==1||parts.filter(([k])=>k==='v').length>1)return null;
    const path=parts.find(([k])=>k==='path')[1];
    if(!/^uploads\/[A-Za-z0-9_./-]+\.(?:jpg|jpeg|png|webp|gif)$/i.test(path)||path.split('/').includes('..'))return null;
    if(!header(source.headers,'authorization')&&!header(source.headers,'x-access-token'))return null;
    return path;
  }catch{return null;}
}
export function isPersistentImageSource(source){return !!cacheIdentity(source);}
async function ownerId(){const owner=await readVerifiedUser();const id=Number(owner?.id);return Number.isSafeInteger(id)&&id>0?id:null;}
function tokenOwner(source){
  try{
    const token=String(header(source.headers,'authorization')||header(source.headers,'x-access-token')).replace(/^Bearer\s+/i,'');
    const part=token.split('.')[1];if(!part)return null;
    const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let value=0,bits=0,decoded='';
    for(const c of part.replace(/-/g,'+').replace(/_/g,'/').replace(/=+$/,'')){const n=alphabet.indexOf(c);if(n<0)return null;value=(value<<6)|n;bits+=6;if(bits>=8){bits-=8;decoded+=String.fromCharCode((value>>bits)&255);}}
    const id=Number(JSON.parse(decoded).sub);return Number.isSafeInteger(id)&&id>0?id:null;
  }catch{return null;}
}
async function index(uid){
  try{const parsed=JSON.parse(await AsyncStorage.getItem(PREFIX+uid)||'{}');return parsed&&typeof parsed==='object'&&!Array.isArray(parsed)?parsed:{};}catch{return {};}
}
function safeFile(uid,name){return typeof name==='string'&&/^[a-z0-9_-]+\.(?:jpg|png|webp|gif)$/i.test(name)?ROOT+uid+'/'+name:null;}
async function writeIndex(uid,data){await AsyncStorage.setItem(PREFIX+uid,JSON.stringify(data));}
async function prune(uid,data,keep){
  let bytes=0,count=0;
  const now=Date.now();
  for(const [key,item] of Object.entries(data).sort((a,b)=>Number(b[1]?.usedAt||0)-Number(a[1]?.usedAt||0))){
    const size=Number(item?.bytes||0),uri=safeFile(uid,item?.name);
    if(key!==keep&&(!uri||now-Number(item?.usedAt||0)>MAX_AGE||count>=MAX_FILES||bytes+size>MAX_BYTES)){delete data[key];await drop(uri);}
    else{count++;bytes+=size;}
  }
}
async function withDownload(fn){
  if(active>=2)await new Promise(resolve=>waiting.push(resolve));else active++;
  try{return await fn();}finally{const next=waiting.shift();if(next)next();else active--;}
}
export async function clearPrivateImageCache(){
  generation++;const epoch=generation;clearing=true;emit();inflight.clear();
  if(!ROOT){clearing=false;return;}
  await serial(async()=>{
    const keys=(await AsyncStorage.getAllKeys()).filter(key=>key.startsWith(PREFIX));
    if(keys.length)await AsyncStorage.multiRemove(keys);
    await drop(ROOT);
  }).catch(()=>{}).finally(()=>{if(epoch===generation)clearing=false;});
}
export async function resolvePersistentImage(source,onLocal=()=>{}){
  const key=cacheIdentity(source),epoch=generation;
  if(!key)return source;
  if(clearing)return null;
  const uid=await ownerId();
  if(!uid||tokenOwner(source)!==uid||epoch!==generation)return null;
  const stillCurrent=async()=>!clearing&&epoch===generation&&await ownerId()===uid&&epoch===generation&&!clearing;
  const old=await serial(async()=>{
    if(epoch!==generation)return null;
    const data=await index(uid),item=data[key],uri=safeFile(uid,item?.name);
    if(!uri||!(await FileSystem.getInfoAsync(uri).catch(()=>null))?.exists)return null;
    item.usedAt=Date.now();await writeIndex(uid,data).catch(()=>{});
    return {...item,uri};
  });
  if(!await stillCurrent())return null;
  // Cached bytes can render immediately. A subsequent 304 never replaces them.
  if(old)onLocal({uri:old.uri});
  const now=Date.now();
  if(old&&old.version===source.uri&&now>=old.checkedAt&&now-old.checkedAt<FRESH_MS)return {uri:old.uri};
  const flightKey=epoch+':'+uid+':'+key;
  const previous=inflight.get(flightKey);
  if(previous){
    if(previous.version===source.uri)return previous.task;
    await previous.task.catch(()=>null);
    if(!await stillCurrent())return null;
    return resolvePersistentImage(source,onLocal);
  }
  const task=withDownload(async()=>{
    if(!await stillCurrent())return null;
    const dir=ROOT+uid+'/';
    await FileSystem.makeDirectoryAsync(dir,{intermediates:true});
    const stamp=Date.now().toString(36)+'_'+Math.random().toString(36).slice(2);
    const tmp=dir+'tmp_'+stamp+'.part';
    let newFile=null;
    try{
      const headers={...source.headers};
      if(old?.etag)headers['If-None-Match']=old.etag;
      const response=await FileSystem.downloadAsync(source.uri,tmp,{headers,md5:true});
      if(!await stillCurrent())return null;
      const status=Number(response?.status);
      if([401,403,404,410].includes(status)){
        await serial(async()=>{if(epoch!==generation)return;const data=await index(uid),item=data[key];delete data[key];await writeIndex(uid,data);await drop(safeFile(uid,item?.name));});
        return null;
      }
      if(status===304&&old){
        await serial(async()=>{if(epoch!==generation)return;const data=await index(uid);if(data[key]?.name===old.name){data[key]={...data[key],checkedAt:Date.now(),usedAt:Date.now(),version:source.uri};await writeIndex(uid,data);}});
        return {uri:old.uri};
      }
      if(status!==200)return old?{uri:old.uri}:null;
      const mime=String(header(response.headers,'content-type')).split(';')[0].trim().toLowerCase();
      const ext=({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif'})[mime];
      const info=await FileSystem.getInfoAsync(tmp,{md5:true});
      const bytes=Number(info?.size||0),md5=String(response.md5||info?.md5||'');
      if(!ext||!info?.exists||bytes<1||bytes>12*1024*1024||!/^([a-f0-9]{32})$/i.test(md5))return old?{uri:old.uri}:null;
      const etag=String(header(response.headers,'etag')).slice(0,200);
      const result=await serial(async()=>{
        if(epoch!==generation)return null;
        const data=await index(uid),prior=data[key];
        if(old&&old.md5===md5&&prior?.name===old.name){
          data[key]={...prior,etag,checkedAt:Date.now(),usedAt:Date.now(),version:source.uri};await writeIndex(uid,data);return {uri:old.uri};
        }
        const name=stamp+'.'+ext;newFile=dir+name;
        await FileSystem.moveAsync({from:tmp,to:newFile});
        data[key]={name,bytes,md5,etag,checkedAt:Date.now(),usedAt:Date.now(),version:source.uri};
        await prune(uid,data,key);await writeIndex(uid,data);
        const previous=safeFile(uid,prior?.name);
        const saved={uri:newFile};newFile=null;
        if(previous&&previous!==saved.uri)await drop(previous);
        return saved;
      });
      return result;
    }catch{return await stillCurrent()&&old?{uri:old.uri}:null;}
    finally{await drop(tmp);await drop(newFile);}
  }).catch(()=>old&&epoch===generation?{uri:old.uri}:null).finally(()=>{if(inflight.get(flightKey)?.task===task)inflight.delete(flightKey);});
  inflight.set(flightKey,{version:source.uri,task});
  return task;
}
