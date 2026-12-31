import {publishPunch,attendanceMutationEpoch,publishAttendanceChange} from './attendanceState';
import * as SecureStore from 'expo-secure-store';
import * as Network from 'expo-network';
import * as FileSystem from 'expo-file-system/legacy';
import {File as ExpoImageFile} from 'expo-file-system';
import {fetch as expoImageFetch} from 'expo/fetch';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiBase } from './config';
import { enqueue, pending as pendingOfflineItems, flush as flushOfflineQueue, flushPortraits, hasPendingPath, retryOne as retryOfflineItem, sha256Base64, imageManifestDigest } from './offline';
import {readVerifiedUser} from './offlineSession';
import {markManualRequestSynced} from './manualAttendance';
import {prepareJpegUpload} from './photoUpload';
import { setLastApi } from './crashReporter';
import {clearPrivateImageCache} from './mediaCache';
import {createSingleFlight,normalizeReadPath} from './readRequestDeduper';
let latestApiObservation=null,transportPolicy=null;
export function setImageTransportConfig(value){transportPolicy=value&&typeof value==='object'?value:null;}
export function getLatestApiObservation(){return latestApiObservation;}
// Availability is based on actual HTTP transport, not cached/local operation errors.
export function getConnectionObservation(){return connectionObservation;}
export function subscribeConnectionObservation(listener){connectionListeners.add(listener);return()=>connectionListeners.delete(listener);}
let accessToken=null;const memCache={};const CACHE_MAX_AGE_MS=10*60*1000;const pendingCacheWrites=new Set();
let userCacheEpoch=0;
const readSingleFlight=createSingleFlight();
const isAttendanceRead=path=>path==='/my/checkin-config'||path==='/my/work-timer';
export async function clearUserScopedApiCache(){
  referenceRevision++;referenceMemory.clear();
  userCacheEpoch++;latestApiObservation=null;transportPolicy=null;connectionObservation=null;notifyConnectionObservation();
  const clearingImages=clearPrivateImageCache();
  for(const key of Object.keys(memCache))delete memCache[key];
  // Complete writes issued by the previous session before removing its keys.
  // Otherwise a late AsyncStorage.setItem may restore private cached data.
  await Promise.allSettled([...pendingCacheWrites]);
  await clearingImages;
  try{const keys=(await AsyncStorage.getAllKeys()).filter(key=>key.startsWith('cache:'));if(keys.length)await AsyncStorage.multiRemove(keys);}catch(_){}
}

const tokenListeners=new Set();
const revokedListeners=new Set();
export function onSessionRevoked(listener){
  if(typeof listener!=='function')return()=>{};
  revokedListeners.add(listener);
  return()=>revokedListeners.delete(listener);
}
let revocationReported=false;
function confirmedRevocation(){
  if(revocationReported)return;
  revocationReported=true;
  for(const listener of revokedListeners){try{listener()}catch(_){}}
}
export function onAccessTokenChanged(listener){if(typeof listener!=='function')return()=>{};tokenListeners.add(listener);return()=>tokenListeners.delete(listener)}
let tokenWrites=Promise.resolve();
export async function setTokens(access,refresh,expectedEpoch=userCacheEpoch){
  const task=tokenWrites.catch(()=>{}).then(async()=>{
    if(expectedEpoch!==userCacheEpoch)return false;
    await SecureStore.setItemAsync('access',access);
    if(refresh)await SecureStore.setItemAsync('refresh',refresh);
    if(expectedEpoch!==userCacheEpoch)return false;
    revocationReported=false;accessToken=access;
    for(const listener of tokenListeners){try{listener(access)}catch(_){}}
    return true;
  });tokenWrites=task;return task;
}
export async function loadTokens(){accessToken=await SecureStore.getItemAsync('access');return accessToken}
 // Local ownership check only; the server still verifies the signed credential.
 // Headless tasks must not send an old account's queue using a new login token.
function queueTokenOwner(token){
  try{
    const part=String(token||'').split('.')[1];
    if(!part)return null;
    const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let value=0,bits=0,decoded='';
    for(const c of part.replace(/-/g,'+').replace(/_/g,'/').replace(/=+$/,'')){
      const n=alphabet.indexOf(c);if(n<0)return null;
      value=(value<<6)|n;bits+=6;
      if(bits>=8){bits-=8;decoded+=String.fromCharCode((value>>bits)&255);}
    }
    const uid=Number(JSON.parse(decoded).sub);
    return Number.isSafeInteger(uid)&&uid>0?uid:null;
  }catch{return null;}
}
export async function prepareQueueSession(ownerId){
  const epoch=userCacheEpoch,uid=Number(ownerId);
  if(!Number.isSafeInteger(uid)||uid<1||revocationReported)return false;
  await tokenWrites.catch(()=>{});
  if(epoch!==userCacheEpoch||revocationReported)return false;
  const stored=accessToken||await SecureStore.getItemAsync('access');
  const owner=await readVerifiedUser();
  if(epoch!==userCacheEpoch||revocationReported||Number(owner?.id)!==uid)return false;
  // A concurrent token renewal may have completed during the storage read.
  const current=accessToken||stored;
  if(queueTokenOwner(current)!==uid)return false;
  if(!accessToken)accessToken=current;
  return true;
}

export async function clearTokens(){revocationReported=false;accessToken=null;const clearingCache=clearUserScopedApiCache();const task=tokenWrites.catch(()=>{}).then(async()=>{await SecureStore.deleteItemAsync('access');await SecureStore.deleteItemAsync('refresh');});tokenWrites=task;await Promise.all([task,clearingCache]);}
// Server-wide capacity backpressure for this API origin. Do not let independent
// monitors, queue workers and screen reads immediately retry an overloaded host.
let capacityPauseUntil=0,capacityPauseStatus=503;
let capacityFailures=0,capacityLastFailure=0;
let connectionObservation=null;
const connectionListeners=new Set();
function notifyConnectionObservation(){
  for(const listener of connectionListeners){try{listener(connectionObservation);}catch(_){}}
}
function observeConnection(status,startedAt,epoch,now=Date.now()){
  if(epoch!==userCacheEpoch)return;
  const previous=connectionObservation;
  const reachable=status>=200&&status<500&&status!==408&&status!==429;
  // A request that was already in flight before a successful response is
  // not evidence that the entire API became unavailable afterwards.
  if(!reachable&&previous?.last_reachable_at!=null&&startedAt<=previous.last_reachable_at)return;
  const continuing=!reachable&&previous?.ok===false&&now-previous.observed_at<=60000;
  connectionObservation={ok:reachable,status,observed_at:now,
    last_reachable_at:reachable?now:previous?.last_reachable_at??null,
    failure_since:reachable?null:continuing?previous.failure_since:now,
    failure_count:reachable?0:continuing?previous.failure_count+1:1};
  notifyConnectionObservation();
}
function observeCapacity(response,now=Date.now(),startedAt=now){
  if(!isCapacityStatus(response.status)){
    if(response.status>=200&&response.status<500&&response.status!==408&&startedAt>=capacityLastFailure&&now>=capacityPauseUntil){
      capacityFailures=0;capacityPauseUntil=0;
    }
    return;
  }
  // Escalate only a new recovery attempt, not a burst of in-flight responses.
  if(!capacityFailures||startedAt>=capacityPauseUntil)capacityFailures=Math.min(5,capacityFailures+1);
  capacityLastFailure=now;
  const advertised=retryAfterMilliseconds(response,now);
  const base=response.status===429?1500:3000;
  const pause=Math.max(advertised,Math.min(30000,base*2**(capacityFailures-1)));
  const until=now+pause+Math.floor(Math.random()*1000);
  if(until>capacityPauseUntil){capacityPauseUntil=until;capacityPauseStatus=response.status;}
}
function capacityError(now=Date.now()){
  const remaining=capacityPauseUntil-now;
  return remaining>0?Object.assign(new Error('سرور موقتاً در دسترس نیست؛ درخواست با فاصله مجدداً ارسال می‌شود.'),{status:capacityPauseStatus,retryAfterMs:remaining,capacityPaused:true}):null;
}
async function fetchTimeout(url,opts={},ms=25000,transport=null){
  const ctrl=new AbortController(),epoch=userCacheEpoch;
  const gate=fetchTimeout._gate||(fetchTimeout._gate={active:0,normal:0,queue:[]});
  const urgent=/\/(?:session\/[^/?]+|auth\/[^/?]+|my\/(?:checkin|checkout|presence-check|app-items)|attendance|search)(?:[/?]|$)/.test(String(url));
  let id,release=null,transportStartedAt=null,httpStatus=0;
  // Keep one of four central HTTP slots available for attendance or auth.
  // Native radio transport is separate; this is not a server-wide limit.
  const pump=()=>{
    for(let i=0;i<gate.queue.length;){
      const q=gate.queue[i];
      if(q.signal.aborted||q.epoch!==userCacheEpoch){
        gate.queue.splice(i,1);q.signal.removeEventListener('abort',q.cancel);
        q.reject(new Error('نشست تغییر کرده است'));continue;
      }
      i++;
    }
    while(gate.active<4){
      let index=gate.queue.findIndex(q=>q.urgent);
      if(index<0&&gate.normal<3)index=gate.queue.findIndex(q=>!q.urgent);
      if(index<0)break;
      const q=gate.queue.splice(index,1)[0];
      q.signal.removeEventListener('abort',q.cancel);
      gate.active++;if(!q.urgent)gate.normal++;
      let done=false;
      q.resolve(()=>{if(done)return;done=true;gate.active--;if(!q.urgent)gate.normal--;pump();});
    }
  };
  const admit=()=>new Promise((resolve,reject)=>{
    if(gate.queue.length>=32){reject(new Error('اتصال به سرور ممکن نشد؛ صف ارتباط پر است.'));return;}
    const q={urgent,epoch,signal:ctrl.signal,resolve,reject,cancel:null};
    q.cancel=()=>{const i=gate.queue.indexOf(q);if(i>=0)gate.queue.splice(i,1);reject(new Error('زمان انتظار به پایان رسید'));};
    ctrl.signal.addEventListener('abort',q.cancel,{once:true});
    gate.queue.push(q);pump();
  });
  // The deadline covers both HTTP headers and the entire JSON response body.
  // A proxy may send headers immediately and stall before its body arrives.
  const deadline=new Promise((_,reject)=>{
    id=setTimeout(()=>{ctrl.abort();reject(new Error('ارتباط با سرور برقرار نشد (زمان انتظار به پایان رسید).'));},ms);
  });
  try{
    return await Promise.race([(async()=>{
      release=await admit();
      if(ctrl.signal.aborted||epoch!==userCacheEpoch){release();throw new Error('نشست تغییر کرده است');}
      const paused=capacityError();
      if(paused)throw paused;
      transportStartedAt=Date.now();
      const response=await (transport?transport(ctrl.signal):fetch(url,{...opts,signal:ctrl.signal}));
      httpStatus=response.status;
      // Observe capacity even if the error body is malformed or stalls.
      observeCapacity(response,Date.now(),transportStartedAt);
      const body=await response.text();
      if(!ctrl.signal.aborted)observeConnection(httpStatus,transportStartedAt,epoch);
      return {ok:response.ok,status:response.status,headers:response.headers,
        text:async()=>body,json:async()=>JSON.parse(body)};
    })(),deadline]);
  }catch(e){
    // Admission timeout, local file errors before transport and synthetic
    // capacity pauses must not be counted as new network failures.
    if(transportStartedAt!==null&&!e?.capacityPaused)observeConnection(httpStatus>=500||httpStatus===408||httpStatus===429?httpStatus:0,transportStartedAt,epoch);
    if(e?.capacityPaused)throw e;
    if(ctrl.signal.aborted||e?.name==='AbortError')throw new Error('ارتباط با سرور برقرار نشد (زمان انتظار به پایان رسید).');
    if(transport)throw Object.assign(new Error('ارسال باینری تصویر به سرور ناموفق بود؛ فایل در صف محفوظ است.'),{transportStage:'native_multipart'});
    throw new Error('اتصال به سرور ممکن نشد.');
  }finally{clearTimeout(id);if(release)release();}
}

function retryAfterMilliseconds(response,now=Date.now()){
  const raw=response?.headers?.get?.('retry-after');
  if(typeof raw!=='string'||!raw.trim())return 0;
  const v=raw.trim();
  if(/^\d+$/.test(v)){
    const ms=Number(v)*1000;
    return Number.isSafeInteger(ms)?ms:0;
  }
  const date=Date.parse(v);
  return Number.isFinite(date)?Math.max(0,date-now):0;
}
function isCapacityStatus(status){return [429,502,503,504].includes(status);}
function responseError(response,message,status=response.status,data=null){
  const pause=isCapacityStatus(response.status)?capacityError():null;
  const errorCode=typeof data?.error_code==='string'?data.error_code:null;
  const requestId=typeof data?.request_id==='string'?data.request_id:response.headers?.get?.('x-request-id')||null;
  // Server retryable is diagnostic advice only. Existing durable delivery
  // and account-epoch rules still decide whether a write can be retried.
  return Object.assign(new Error(message),{status,httpStatus:response.status,retryAfterMs:Math.max(retryAfterMilliseconds(response),pause?.retryAfterMs||0),errorCode,requestId,serverRetryable:data?.retryable===true});
}
async function decodeApiResponse(response,{write=false}={}){
  const raw=await response.text();
  let data;
  try{data=JSON.parse(raw)}catch(_){
    throw responseError(response,response.ok?'پاسخ معتبر JSON از سرور دریافت نشد.':'خطای داخلی سرور؛ پاسخ JSON دریافت نشد.',response.ok?502:response.status);
  }
  if(!response.ok)throw responseError(response,data?.error||data?.message||'خطای سرور',response.status,data);
  const contentType=response.headers?.get?.('content-type');
  if(contentType&&!/^(?:application\/(?:json|[a-z0-9.+-]+\+json))(?:\s*;|$)/i.test(contentType.trim()))
    throw responseError(response,'نوع پاسخ سرور نامعتبر است.',502);
  if(!data||typeof data!=='object'||(write&&(Array.isArray(data)||Object.keys(data).length===0)))
    throw responseError(response,'رسید معتبر عملیات از سرور دریافت نشد.',502);
  if(data.ok===false||data.success===false)
    throw responseError(response,data.error||data.message||'سرور عملیات را تأیید نکرد.',422,data);
  return data;
}
// Multiple polling requests often observe the same expired access token.
// Serialize renewal to avoid simultaneous updates and transient logout races.
let renewalPromise=null,renewalEpoch=-1;
async function refreshAccess(){
  const epoch=userCacheEpoch;
  if(renewalPromise&&renewalEpoch===epoch)return renewalPromise;
  renewalEpoch=epoch;
  const task=(async()=>{
    const refresh=await SecureStore.getItemAsync('refresh');
    if(!refresh||epoch!==userCacheEpoch)return false;
    const form=new URLSearchParams();form.append('refresh',refresh);
    const transient=()=>Object.assign(new Error('سرور موقتاً در دسترس نیست؛ نشست شما حفظ شده است.'),{status:503});
    for(let attempt=0;attempt<2;attempt++){
      try{
        const r=await fetchTimeout(`${apiBase()}/session/renew`,{
          method:'POST',
          headers:{'content-type':'application/x-www-form-urlencoded; charset=UTF-8','accept':'application/json'},
          body:form.toString()
        },18000);
        if(epoch!==userCacheEpoch)return false;
        if(r.status===401||r.status===403){
          // A WAF/proxy signature error is NOT evidence that the administrator
          // removed the registered device session. Keep the verified local user.
          let detail={};try{detail=await r.json()}catch(_){}
          const reason=String(detail?.error||detail?.message||'');
          if(epoch!==userCacheEpoch)return false;
          if(r.status===401 && reason==='نشست نامعتبر است'){
            confirmedRevocation();
            throw Object.assign(new Error('نشست این دستگاه توسط سرور باطل شده است.'),{status:401,confirmedRevocation:true});
          }
          return false;
        } // Only exact server session revocation forces logout
        if(!r.ok){if(r.status===429||r.status>=500){throw responseError(r,'سرور موقتاً در دسترس نیست؛ نشست شما حفظ شده است.');}return false;}
        const d=await r.json();
        if(!d?.access||!d?.refresh)throw transient();
        if(epoch!==userCacheEpoch)return false;
        return await setTokens(d.access,d.refresh,epoch);
      }catch(error){
        if(epoch!==userCacheEpoch)return false;
        if(error?.confirmedRevocation)throw error;
        if(error?.status===429||error?.status>=500||attempt===1)throw error?.status?error:transient();
      }
    }
    throw transient();
  })();
  renewalPromise=task;
  try{return await task}finally{if(renewalPromise===task)renewalPromise=null;}
}
async function _sessionFormPost(path,body,{timeoutMs=25000}={}){const form=new URLSearchParams();Object.entries(body||{}).forEach(([k,v])=>{if(v!==undefined&&v!==null)form.append(k,String(v))});setLastApi({path,method:'POST',started_at:new Date().toISOString()});const res=await fetchTimeout(`${apiBase()}${path}`,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded; charset=UTF-8','accept':'application/json','cache-control':'no-store','user-agent':'Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36 KhatyarApp/1.0'},body:form.toString()},timeoutMs);const text=await res.text();let data={};try{data=text?JSON.parse(text):{}}catch(_){throw new Error(`پاسخ سرور JSON نیست (HTTP ${res.status}).`)}if(!res.ok)throw new Error(data.error||data.message||`خطای سرور (HTTP ${res.status})`);return data}
export async function loginRequest(body,opts){return _sessionFormPost('/session/start',body,opts)}
export async function requestLoginOtp(mobile){return _sessionFormPost('/session/otp-request',{mobile})}
export async function verifyLoginOtp(body){return _sessionFormPost('/session/otp-verify',body)}
export async function getAppLoginConfig(){
  const path='/session/app-login-config';
  setLastApi({path,method:'GET',started_at:new Date().toISOString()});
  const res=await fetchTimeout(`${apiBase()}${path}`,{
    method:'GET',headers:{accept:'application/json','cache-control':'no-store'}
  },15000);
  if(res.status===404)throw new Error('API تنظیمات ورود روی سرور نصب نشده است؛ با مدیر سامانه تماس بگیرید.');
  const body=await res.text();
  let data;
  try{data=JSON.parse(body)}catch(_){throw new Error(`پاسخ تنظیمات ورود معتبر نیست (HTTP ${res.status}).`)}
  if(!res.ok)throw new Error(data?.error||data?.message||`خطای سرور (HTTP ${res.status})`);
  if(!['password','sms_otp','bale_otp'].includes(data?.method))throw new Error('روش ورود اعلام‌شده توسط سرور نامعتبر است.');
  return data;
}
export async function requestAppLoginOtp(username,device_id){return _sessionFormPost('/session/app-login-request',{username,device_id})}
export async function verifyAppLoginOtp(body){return _sessionFormPost('/session/app-login-verify',body)}
export function canonicalizeServerUrl(value) {
  try {
    const url = new URL(String(value));
    const host = url.hostname.toLowerCase();
    const retiredHost = host === 'yousefipour.ir' || host.endsWith('.yousefipour.ir');
    if (retiredHost || host === '94.184.25.243' || host === 'www.khat-yar.ir') {
      url.protocol = 'https:';
      url.hostname = 'khat-yar.ir';
      url.port = '';
      return url.toString();
    }
    if (host === 'khat-yar.ir' && url.protocol !== 'https:') {
      url.protocol = 'https:';
      url.port = '';
      return url.toString();
    }
  } catch (_) {}
  return value;
}

export function imageSource(val){
  if(!val)return null;if(typeof val!=='string')return val;
  if(val.indexOf('data:')===0)return{uri:val};
  const base=apiBase().replace(/\/api$/,'');
  let uri=canonicalizeServerUrl(val.indexOf('/api/')===0?base+val:val);
  const trustedApiOrigins=[base,'https://khat-yar.ir','https://www.khat-yar.ir'];
  const firstParty=trustedApiOrigins.some(origin=>uri.startsWith(origin+'/api/'));
  // Android already authenticates via headers. Strip the rotating, short-lived
  // signed media query token so the cache identity is stable across responses.
  if(firstParty&&accessToken&&uri.startsWith(base+'/api/media?')){
    const [path,query]=uri.split('?');
    uri=path+'?'+query.split('&').filter(pair=>pair.split('=')[0]!=='token').join('&');
  }
  return {uri,...(firstParty&&accessToken?{headers:{Authorization:'Bearer '+accessToken,'X-Access-Token':accessToken}}:{})};
}
// A 401 from a protected image uses the existing single-flight session renewal.
export async function renewImageSource(source){
  const epoch=userCacheEpoch;
  if(!source?.uri?.startsWith(apiBase()+'/'))return null;
  const previous=String(source.headers?.Authorization||source.headers?.authorization||source.headers?.['X-Access-Token']||'').replace(/^Bearer\s+/i,'');
  const owner=await readVerifiedUser();
  if(epoch!==userCacheEpoch||!owner?.id||queueTokenOwner(previous)!==Number(owner.id))return null;
  if(!accessToken||accessToken===previous){if(!await refreshAccess())return null;}
  if(epoch!==userCacheEpoch||queueTokenOwner(accessToken)!==Number(owner.id))return null;
  return imageSource(source.uri);
}
async function queueMultipart(path,fields,fileField,fileUri,fileName,mimeType,ensureSameAccount=()=>{}){
  const id=String(fields?.client_uuid||`q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,10)}`);
  const owner=await readVerifiedUser();
  ensureSameAccount();
  if(!owner?.id)throw new Error('نشست تغییر کرده است');
  await enqueue({path,kind:'multipart',fields:fields||{},fileField:fileField||'file',fileUri,
    fileName:fileName||'photo.jpg',mimeType:mimeType||'image/jpeg',client_uuid:id,client_time:Date.now(),type:path,
    expected_owner_user_id:owner.id,copy_multipart:true});
  ensureSameAccount();
  return {queued:true,ok:true,id,client_uuid:id,client_time:Date.now()};
}
async function uploadMultipartXHR(url,fields,fileField,fileUri,fileName,mimeType,timeoutMs=60000){
  return new Promise((resolve,reject)=>{
    try{
      const xhr=new XMLHttpRequest();
      xhr.open('POST',url,true);
      xhr.timeout=timeoutMs;
      if(accessToken){xhr.setRequestHeader('Authorization','Bearer '+accessToken);xhr.setRequestHeader('X-Access-Token',accessToken);}
      const fd=new FormData();
      for(const[k,v]of Object.entries(fields||{})){if(v!=null)fd.append(k,String(v))}
      if(fileUri)fd.append(fileField,{uri:fileUri,name:fileName,type:mimeType});
      xhr.onload=()=>{
        const text=xhr.responseText||'';
        let json={};
        try{json=text?JSON.parse(text):{}}catch(_){
          reject(new Error(xhr.status>=200&&xhr.status<300?'پاسخ نامعتبر از سرور دریافت شد.':'خطای داخلی سرور؛ پاسخ قابل خواندن نیست.'));
          return;
        }
        if(xhr.status<200||xhr.status>=300){
          if(xhr.status===401){reject(Object.assign(new Error(json.error||json.message||'احراز هویت منقضی شده است.'),{status:401}));return}
          reject(new Error(json.error||json.message||`خطای سرور (HTTP ${xhr.status})`));return;
        }
        resolve(json);
      };
      xhr.onerror=()=>reject(new Error('ارسال فایل به سرور ناموفق بود.'));
      xhr.ontimeout=()=>reject(new Error('زمان ارسال فایل به سرور به پایان رسید.'));
      xhr.send(fd);
    }catch(e){reject(e)}
  });
}

export async function uploadFile(path,fields={},fileField='file',fileUri=null,fileName='photo.jpg',mimeType='image/jpeg',opts={}){
  const uploadEpoch=userCacheEpoch,ensureSameAccount=()=>{if(uploadEpoch!==userCacheEpoch)throw new Error('نشست تغییر کرده است');};
  const base=apiBase(),clientUuid=opts.clientUuid||`q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,10)}`;
  const sendFields={...(fields||{}),client_uuid:clientUuid};
  let net;
  try{net=await Network.getNetworkStateAsync()}catch(_){net={isConnected:true,isInternetReachable:true}}
  ensureSameAccount();
  const definitelyOffline=net?.isConnected===false;
  let timeout=opts.timeoutMs||60000;
  // All image-bearing multipart endpoints upload a compressed JPG file, not
  // a JSON/base64 payload. Preserve the request UUID across auth renewal.
  const preparedOriginalUri=fileUri;
  const pinned=opts.queuedFileIntegrity?.asset_sha256&&String(mimeType).toLowerCase()==='image/jpeg';
  const prepared=pinned?{uri:fileUri,mime:mimeType,name:fileName}:await prepareJpegUpload(fileUri,mimeType,fileName,opts);
  fileUri=prepared.uri; mimeType=prepared.mime; fileName=prepared.name;
  if(fileUri&&String(mimeType).startsWith('image/'))timeout=await imageTransferTimeout([fileUri],timeout);
  let receivedHttpResponse=false,responseStatus=0,networkStarted=false;
  const startedMs=Date.now();
  const doFetch=async()=>{
    ensureSameAccount();
    const transmit=async()=>{
      ensureSameAccount();
      const h={...(accessToken?{Authorization:'Bearer '+accessToken,'X-Access-Token':accessToken}:{}),...(opts.clientUuid?{'X-Client-UUID':opts.clientUuid}:{})};
      const params=Object.fromEntries(Object.entries(sendFields).filter(([,v])=>v!=null).map(([k,v])=>[k,String(v)]));
      if(fileUri&&mimeType==='image/jpeg')
        return sendJpegMultipartWire(base+path,'POST',h,params,[{field:fileField,uri:fileUri,name:fileName}],timeout,ensureSameAccount);
      const fd=new FormData();
      for(const[k,v]of Object.entries(params))fd.append(k,v);
      if(fileUri)fd.append(fileField,{uri:fileUri,name:fileName,type:mimeType});
      return fetchTimeout(base+path,{method:'POST',headers:h,body:fd},timeout);
    };
    const sentAccessToken=accessToken;
    networkStarted=true;
    let r=await transmit();
    receivedHttpResponse=true;responseStatus=r.status;
    ensureSameAccount();
    if(r.status===401&&((accessToken&&sentAccessToken&&accessToken!==sentAccessToken)||await refreshAccess())){
      ensureSameAccount();
      r=await transmit();
    }
    ensureSameAccount();
    responseStatus=r.status;
    const json=await decodeApiResponse(r,{write:true});
    ensureSameAccount();
    latestApiObservation={ok:true,latency_ms:Date.now()-startedMs,status:r.status,observed_at:Date.now()};
    return json;
  };
  try{
    ensureSameAccount();
    if(opts.queueIfOffline!==false&&definitelyOffline)return await queueMultipart(path,sendFields,fileField,fileUri,fileName,mimeType,ensureSameAccount);
    return await doFetch();
  }catch(firstError){
    if(networkStarted&&uploadEpoch===userCacheEpoch){
      const status=Number(firstError?.status)||responseStatus||0;
      if(status===0||status===408||status===429||status>=500||!latestApiObservation||latestApiObservation.ok===true)
        latestApiObservation={ok:false,latency_ms:Date.now()-startedMs,status,observed_at:Date.now()};
    }
    // A received HTTP response (including 4xx, 5xx or malformed JSON) must
    // never cause a second multipart write via XHR. The server may have
    // committed the operation already.
    if(receivedHttpResponse)throw firstError;
    // No HTTP response is ambiguous. The server may already have committed
    // this upload; neither automatic XHR replay nor offline queuing is safe.
    // Only requests known offline BEFORE the first send enter the queue.
    throw firstError;
  }finally{
    // Native image-manipulator output is temporary. Preserve the original
    // queued/source attachment, never leak repeated transcoded JPEGs.
    if(fileUri&&fileUri!==preparedOriginalUri)
      FileSystem.deleteAsync(fileUri,{idempotent:true}).catch(()=>{});
  }
}

// Presence uploads have a stable user/challenge key and the backend updates one
// user/day/slot record. Queue transport failures and temporary server errors,
// but never queue authorization or payload-validation failures.
// Preserve the existing JSON request/response API while transmitting the two
// presence photos as binary multipart files. The backend accepts the same
// selfie/vehicles_photo field names; the UUID remains stable across retries.
async function sendPresenceJpegMultipart(path,body,headers,timeoutMs,ensureSameAccount=()=>{}){
  const temp=[],uploads=[],attachments=[],parameters={};
  if(!body?.selfie||!body?.vehicles_photo)throw Object.assign(new Error('هر دو تصویر صحت‌سنجی الزامی است.'),{status:422});
  try{
    for(const [key,value] of Object.entries(body||{})){
      if(key==='selfie'||key==='vehicles_photo'){
        let sourceUri='',sourceMime='image/jpeg';
        if(value&&typeof value==='object'&&typeof value.__khatyar_offline_asset==='string'){
          // Stream a queued JPG directly from durable storage instead of
          // inflating and rewriting its bytes through JS base64 on each retry.
          sourceUri=value.__khatyar_offline_asset;
          sourceMime=String(value.mime||'image/jpeg').toLowerCase();
          if(!sourceMime.startsWith('image/')||
            !FileSystem.documentDirectory||
            !sourceUri.startsWith(FileSystem.documentDirectory)||
            !/^offline-asset-[a-zA-Z0-9_-]+-\d+\.(?:jpg|jpeg|png|webp)$/.test(sourceUri.slice(FileSystem.documentDirectory.length)))
            throw new Error('مسیر تصویر ذخیره‌شده صحت‌سنجی نامعتبر است.');
          const info=await FileSystem.getInfoAsync(sourceUri);
          if(!info?.exists||!(Number(info.size)>0))throw new Error('تصویر صحت‌سنجی ذخیره‌شده در صف یافت نشد یا خالی است.');
        }else if(typeof value==='string'){
          const match=/^data:(image\/[a-z0-9.+-]+);base64,([a-z0-9+/=]+)$/i.exec(value);
          if(!match)throw new Error('فرمت تصویر صحت‌سنجی معتبر نیست.');
          sourceMime=match[1].toLowerCase();
          sourceUri=FileSystem.cacheDirectory+'presence_'+Date.now()+'_'+Math.random().toString(36).slice(2)+(sourceMime==='image/jpeg'?'.jpg':sourceMime==='image/png'?'.png':sourceMime==='image/webp'?'.webp':'.img');
          temp.push(sourceUri);
          await FileSystem.writeAsStringAsync(sourceUri,match[2],{encoding:FileSystem.EncodingType.Base64});
        }else throw new Error('تصویر صحت‌سنجی در صف یا درخواست موجود نیست.');
        const photo=await prepareJpegUpload(sourceUri,sourceMime,key+'.jpg',{
          alreadyCompressed:sourceMime==='image/jpeg'
        });
        if(photo.uri!==sourceUri)temp.push(photo.uri);
        uploads.push(photo.uri);
        attachments.push({field:key,uri:photo.uri,name:key+'.jpg'});
      }else if(value!==null&&value!==undefined){
        parameters[key]=typeof value==='object'?JSON.stringify(value):String(value);
      }
    }
    const multipartHeaders={...headers};
    delete multipartHeaders['content-type'];
    ensureSameAccount();
    return await sendJpegMultipartWire(apiBase()+path,'POST',multipartHeaders,parameters,attachments,await imageTransferTimeout(uploads,timeoutMs),ensureSameAccount);
  }finally{
    for(const uri of temp)await FileSystem.deleteAsync(uri,{idempotent:true}).catch(()=>{});
  }
}
// Generic transport for image-bearing JSON writes. Keep nested business
// payloads intact using a JSON envelope and binary JPEG attachment references.
// Legacy PHP route handlers still receive the exact original object shape.
// Conservative configured uplink estimate. Bounds are clamped to safe limits.
function imageTimeoutForBytes(bytes,requested=60000,policy={},bps=0){
  const bound=(v,d,lo,hi)=>Number.isFinite(Number(v))&&Number(v)>0?Math.max(lo,Math.min(hi,Number(v))):d;
  const min=bound(policy.image_timeout_min_ms,60000,15000,300000);
  const max=Math.max(min,bound(policy.image_timeout_max_ms,300000,60000,600000));
  const speed=bound(bps||policy.image_uplink_estimate_bps,500000,64000,50000000);
  return Math.ceil(Math.min(max,Math.max(min,Number(requested)||0,20000+Math.max(0,Number(bytes)||0)*8/speed*1500)));
}
async function imageTransferTimeout(uris,requested){
  let bytes=0;
  for(const uri of uris){const stat=await FileSystem.getInfoAsync(uri).catch(()=>null);bytes+=Number(stat?.size||0);}
  const cfg=(typeof transportPolicy!=='undefined'&&transportPolicy)||(typeof memCache!=='undefined'?memCache['cache:/my/app-config']||{}:{});
  return imageTimeoutForBytes(bytes,requested,cfg);
}
function isQueuedImageAsset(value){
  return !!value&&typeof value==='object'&&typeof value.__khatyar_offline_asset==='string'&&/^image\/[a-z0-9.+-]+$/i.test(String(value.mime||''));
}
function containsEmbeddedImage(value){
  if(isQueuedImageAsset(value))return true;
  if(typeof value==='string')return /^data:image\/[a-z0-9.+-]+;base64,/i.test(value);
  if(Array.isArray(value))return value.some(containsEmbeddedImage);
  return !!value&&typeof value==='object'&&Object.values(value).some(containsEmbeddedImage);
}
async function sendImagePayloadMultipart(path,method,body,headers,timeoutMs,ensureSameAccount=()=>{}){
  // The server accepts up to 12 compressed JPEGs per request, each at most
  // 120 KiB. Non-image documents have a separate, explicitly typed contract. Bound the total image budget before preparing any files,
  // leaving room for multipart headers, JSON fields and other metadata.
  const countImages=value=>{
    if(isQueuedImageAsset(value)||typeof value==='string'&&/^data:image\/[a-z0-9.+-]+;base64,/i.test(value))return 1;
    if(value&&typeof value==='object')return Object.values(value).reduce((n,part)=>n+countImages(part),0);
    return 0;
  };
  const count=countImages(body);
  if(count>12)throw Object.assign(new Error('تعداد تصاویر ارسالی بیش از حد مجاز است.'),{status:413});
  const imageBudget=Math.min(120*1024,Math.floor(12*120*1024/Math.max(1,count)));
  const temp=[],attachments=[];
  const encode=async value=>{
    if(isQueuedImageAsset(value)){
      if(attachments.length>=12)throw new Error('تعداد تصاویر ارسالی بیش از حد مجاز است.');
      const uri=value.__khatyar_offline_asset,dir=FileSystem.documentDirectory;
      const relative=dir&&uri.startsWith(dir)?uri.slice(dir.length):'';
      if(!/^(?:official-visit-[a-zA-Z0-9_-]+\.jpg|offline-asset-[a-zA-Z0-9_-]+-\d+\.(?:jpg|jpeg|png|webp))$/.test(relative))
        throw new Error('مسیر پیوست ذخیره‌شده در صف معتبر نیست.');
      const info=await FileSystem.getInfoAsync(uri);
      if(!info?.exists||!(Number(info.size)>0))throw new Error('تصویر ذخیره‌شده در صف یافت نشد یا خالی است؛ درخواست محفوظ ماند.');
      const field='kh_jpeg_'+attachments.length;
      const mime=String(value.mime).toLowerCase();
      // Strong receipts pin the uploaded bytes to the persisted capture. A
      // change in policy must not silently change the image under the same UUID.
      const pinned=['/checklist/durable','/reports','/official-visits'].includes(path)&&Number(body.image_receipt_version)===1;
      if(pinned&&(mime!=='image/jpeg'||!value.asset_sha256||(path!=='/reports'&&value.asset_sha256!==body.image_sha256)||info.size>imageBudget))throw Object.assign(new Error('تصویر ثابت چک‌لیست با هش یا سقف مجاز سازگار نیست.'),{status:422});
      const portrait=/^\/driver-photos\/\d+$/.test(path);
      if(portrait&&(mime!=='image/jpeg'||!value.asset_sha256||info.size<2000||info.size>120*1024))
        throw Object.assign(new Error('فایل تصویر راننده خارج از محدوده مجاز است؛ تصویر در صف محفوظ است.'),{status:422});
      const jpg=pinned||portrait?{uri,mime,name:field+'.jpg'}:await prepareJpegUpload(uri,mime,field+'.jpg',{alreadyCompressed:mime==='image/jpeg',maxBytes:imageBudget});
      if(jpg.uri!==uri)temp.push(jpg.uri);
      attachments.push({field,uri:jpg.uri});
      return {__khatyar_upload_ref:field};
    }
    if(typeof value==='string'&&/^data:image\/[a-z0-9.+-]+;base64,/i.test(value)){
      const match=/^data:(image\/[a-z0-9.+-]+);base64,([a-z0-9+/=\r\n]+)$/i.exec(value);
      if(!match)throw new Error('فرمت پیوست تصویری نامعتبر است.');
      if(attachments.length>=12)throw new Error('تعداد تصاویر ارسالی بیش از حد مجاز است.');
      const field='kh_jpeg_'+attachments.length;
      const ext=match[1].toLowerCase()==='image/jpeg'?'jpg':match[1].toLowerCase()==='image/png'?'png':match[1].toLowerCase()==='image/webp'?'webp':'img';
      const uri=FileSystem.cacheDirectory+field+'_'+Date.now()+'_'+Math.random().toString(36).slice(2)+'.'+ext;
      temp.push(uri);
      await FileSystem.writeAsStringAsync(uri,match[2].replace(/[\r\n]/g,''),{encoding:FileSystem.EncodingType.Base64});
      const jpg=await prepareJpegUpload(uri,match[1],field+'.jpg',{alreadyCompressed:match[1].toLowerCase()==='image/jpeg',maxBytes:imageBudget});
      if(jpg.uri!==uri)temp.push(jpg.uri);
      attachments.push({field,uri:jpg.uri});
      return {__khatyar_upload_ref:field};
    }
    if(Array.isArray(value)){
      const out=[];
      for(const item of value)out.push(await encode(item));
      return out;
    }
    if(value&&typeof value==='object'){
      const out={};
      for(const [key,item] of Object.entries(value))out[key]=await encode(item);
      return out;
    }
    return value;
  };
  try{
    const envelope=await encode(body);
    const h={...headers};delete h['content-type'];
    const timeout=await imageTransferTimeout(attachments.map(x=>x.uri),timeoutMs);
    ensureSameAccount();
    return await sendJpegMultipartWire(apiBase()+path,method,h,{payload_json:JSON.stringify(envelope)},attachments,timeout,ensureSameAccount);
  }finally{
    for(const uri of temp)await FileSystem.deleteAsync(uri,{idempotent:true}).catch(()=>{});
  }
}
// Shared wire transport: one file uses the Android native file uploader;
// several files use Expo's File/Blob multipart implementation, not RN's
// file-URI FormData bridge. The server sees the same field names and bytes.
// Select one transport BEFORE sending; never fall back after an ambiguous POST.
async function sendJpegMultipartWire(url,method,headers,parameters,attachments,timeout,ensureSameAccount=()=>{}){
  const h={...headers};
  for(const key of Object.keys(h))if(key.toLowerCase()==='content-type')delete h[key];
  ensureSameAccount();
  if(method==='POST'&&attachments.length===1&&typeof FileSystem.createUploadTask==='function'&&FileSystem.FileSystemUploadType?.MULTIPART!=null){
    const file=attachments[0];
    const nativeTransport=async signal=>{
      ensureSameAccount();
      if(signal.aborted)throw new Error('upload cancelled');
      const task=FileSystem.createUploadTask(url,file.uri,{
        httpMethod:'POST',uploadType:FileSystem.FileSystemUploadType.MULTIPART,
        fieldName:file.field,mimeType:'image/jpeg',parameters,headers:h
      });
      const abort=()=>{Promise.resolve(task.cancelAsync()).catch(()=>{});};
      signal.addEventListener('abort',abort,{once:true});
      try{
        if(signal.aborted){abort();throw new Error('upload cancelled');}
        const response=await task.uploadAsync();
        if(signal.aborted||!response)throw new Error('upload cancelled');
        const status=Number(response.status);
        if(!Number.isInteger(status)||status<100||status>599)throw new Error('invalid HTTP status');
        const entries=Object.entries(response.headers||{});
        return {status,ok:status>=200&&status<300,
          headers:{get:key=>{const found=entries.find(([k])=>k.toLowerCase()===String(key).toLowerCase());return found?String(found[1]):null;}},
          text:async()=>String(response.body??'')};
      }finally{signal.removeEventListener('abort',abort);}
    };
    return fetchTimeout(url,{method,headers:h},timeout,nativeTransport);
  }
  if(attachments.length&&typeof ExpoImageFile==='function'&&typeof expoImageFetch==='function'){
    const form=new FormData();
    for(const [key,value] of Object.entries(parameters))form.append(key,value);
    for(const file of attachments)form.append(file.field,new ExpoImageFile(file.uri),file.name||file.field+'.jpg');
    return fetchTimeout(url,{method,headers:h},timeout,signal=>{
      ensureSameAccount();
      return expoImageFetch(url,{method,headers:h,body:form,signal});
    });
  }
  // Compatibility for runtimes without the native module. No retry/fallback
  // is performed after a transport starts.
  const form=new FormData();
  for(const [key,value] of Object.entries(parameters))form.append(key,value);
  for(const file of attachments)form.append(file.field,{uri:file.uri,name:file.name||file.field+'.jpg',type:'image/jpeg'});
  return fetchTimeout(url,{method,headers:h,body:form},timeout);
}
function isTransientPresenceDeliveryFailure(path,method,queueable,forceNetwork,status,responseReceived,error){
  if(path!=='/my/presence-check'||String(method).toUpperCase()!=='POST'||!queueable||forceNetwork)return false;
  if(status===408||status===429||status===409&&Number(error?.retryAfterMs||0)>0||status>=500&&status<=599)return true;
  // No HTTP response: request may have reached the server; the same stable
  // client_uuid is retried from disk rather than issuing an immediate second POST.
  return !responseReceived && !Number(error?.status);
}
const isDriverAttendanceWrite=(path,method='POST')=>String(method).toUpperCase()==='POST'&&(path==='/attendance'||path==='/attendance/exit');
function validateDriverAttendanceReceipt(path,body,result){
  if(!Number.isSafeInteger(Number(result?.id))||Number(result.id)<=0||result?.ok===false||
    (result?.client_uuid&&result.client_uuid!==body?.client_uuid)||
    (result?.driver_id!=null&&Number(result.driver_id)!==Number(body?.driver_id))||
    (path==='/attendance/exit'&&Number(body?.attendance_id)>0&&Number(result.id)!==Number(body.attendance_id)))
    throw Object.assign(new Error('رسید معتبر حضور راننده دریافت نشد؛ درخواست برای تطبیق محفوظ است.'),{status:502});
  return {...result,ok:true};
}
function isQueueableWrite(path,method){if(!['POST','PUT','PATCH','DELETE'].includes(String(method).toUpperCase()))return false;const p=String(path||'');if(/^\/session\//.test(p)||/^\/auth\//.test(p)||p.includes('radio-api-v2.php'))return false;return true}
function eventBody(body){const now=Date.now();if(body&&typeof body==='object'&&!Array.isArray(body))return{...body,client_uuid:body.client_uuid||`q_${now.toString(36)}_${Math.random().toString(36).slice(2,10)}`,client_time:body.client_time||now,client_timestamp_ms:body.client_timestamp_ms||now};return body}
async function queueWrite(path,body,method,error=null,expectedOwnerId=null){const b=eventBody(body);const delay=Number(error?.retryAfterMs||0),retryAt=Number.isSafeInteger(delay)&&delay>0?Date.now()+delay:0;await enqueue({path,body:b,method,type:path,client_uuid:b?.client_uuid,client_time:b?.client_time,...(expectedOwnerId?{expected_owner_user_id:expectedOwnerId}:{}),...(retryAt?{server_retry_at:retryAt,next_attempt_at:retryAt}:{})});return{queued:true,ok:true,id:b?.client_uuid||`queued_${Date.now()}`,client_uuid:b?.client_uuid,client_time:b?.client_time}}
async function requestImpl(path,{method='GET',body,auth=true,retry=true,noStore=false,timeoutMs,queueIfOffline=true,forceNetwork=false,headers:requestHeaders=null,returnValidator=false}={}){const readEpoch=userCacheEpoch,readAttendanceEpoch=attendanceMutationEpoch.current,upper=String(method||'GET').toUpperCase(),headers={'content-type':'application/json',...(noStore?{'cache-control':'no-store, no-cache'}:{})};const conditionalTag=requestHeaders&&typeof requestHeaders==='object'?Object.entries(requestHeaders).find(([key])=>String(key).toLowerCase()==='if-none-match')?.[1]:null;if(typeof conditionalTag==='string'&&conditionalTag.length<=512)headers['If-None-Match']=conditionalTag;setLastApi({path,method:upper,started_at:new Date().toISOString()});if(auth&&accessToken){headers.Authorization=`Bearer ${accessToken}`;headers['X-Access-Token']=accessToken;}const cachePath=String(path)==='/my/shift-schedule'?'/my/shift-schedule?scope=current-month':'cache:'+path;const cacheKey=cachePath.startsWith('cache:')?cachePath:'cache:'+cachePath,hasImagePayload=body!==undefined&&containsEmbeddedImage(body),effectiveTimeout=timeoutMs||(hasImagePayload?60000:undefined),queueable=queueIfOffline&&isQueueableWrite(path,upper),sendBody=queueable?eventBody(body):body;let responseReceived=false,responseStatus=0;const startedMs=Date.now(),ensureSameAccount=()=>{if(auth&&readEpoch!==userCacheEpoch)throw new Error('نشست تغییر کرده است');};let driverOwnerId=null;try{if(queueable&&isDriverAttendanceWrite(path,upper)){driverOwnerId=(await readVerifiedUser().catch(()=>null))?.id;if(!driverOwnerId||readEpoch!==userCacheEpoch)throw Object.assign(new Error('نشست مالک ثبت حضور تأیید نشد.'),{status:401});}if(queueable&&!forceNetwork){let net;try{net=await Network.getNetworkStateAsync()}catch(_){net={isConnected:true}}if(auth&&readEpoch!==userCacheEpoch)throw new Error('نشست تغییر کرده است');if(net?.isConnected===false)return queueWrite(path,sendBody,upper,null,driverOwnerId)}const res=path==='/my/presence-check'&&upper==='POST'&&sendBody?.selfie&&sendBody?.vehicles_photo ? await sendPresenceJpegMultipart(path,sendBody,headers,effectiveTimeout||45000,ensureSameAccount) : sendBody!==undefined&&containsEmbeddedImage(sendBody) ? await sendImagePayloadMultipart(path,upper,sendBody,headers,effectiveTimeout||45000,ensureSameAccount) : await fetchTimeout(`${apiBase()}${path}`,{method:upper,headers,body:sendBody!==undefined?JSON.stringify(sendBody):undefined},effectiveTimeout);responseReceived=true;responseStatus=res.status;if(auth&&readEpoch!==userCacheEpoch)throw new Error('نشست تغییر کرده است');if(readEpoch===userCacheEpoch)latestApiObservation={ok:res.ok||res.status===304,latency_ms:Date.now()-startedMs,status:res.status,observed_at:Date.now()};if(res.status===304&&upper==='GET')return{notModified:true,etag:res.headers?.get?.('etag')||headers['If-None-Match']||''};if(res.status===401&&auth&&retry&&((accessToken&&headers.Authorization&&headers.Authorization!=='Bearer '+accessToken)||await refreshAccess())){if(readEpoch!==userCacheEpoch)throw new Error('نشست تغییر کرده است');return request(path,{method:upper,body:sendBody,auth,retry:false,noStore,timeoutMs,queueIfOffline,forceNetwork,headers:requestHeaders,returnValidator});}let data=await decodeApiResponse(res,{write:['POST','PUT','PATCH','DELETE'].includes(upper)});if(isDriverAttendanceWrite(path,upper))data=validateDriverAttendanceReceipt(path,sendBody,data);if(path==='/my/requests'&&upper==='POST'&&sendBody?.type==='manual'&&!(Number.isSafeInteger(Number(data?.id))&&Number(data.id)>0))throw Object.assign(new Error('رسید ثبت تردد دستی معتبر نیست.'),{status:502});if(auth&&readEpoch!==userCacheEpoch)throw new Error('نشست تغییر کرده است');if(upper==='GET'&&(!noStore||forceNetwork&&String(path)==='/my/shift-schedule?scope=current-month'&&Array.isArray(data?.days))&&readEpoch===userCacheEpoch&&(!isAttendanceRead(path)||readAttendanceEpoch===attendanceMutationEpoch.current)){memCache[cacheKey]=data;const write=AsyncStorage.setItem(cacheKey,JSON.stringify({t:Date.now(),data})).catch(()=>{});pendingCacheWrites.add(write);write.finally(()=>pendingCacheWrites.delete(write)).catch(()=>{})}return returnValidator&&upper==='GET'?{data,etag:res.headers?.get?.('etag')||''}:data}catch(e){
    if(auth&&readEpoch!==userCacheEpoch)throw new Error('نشست تغییر کرده است');
    if(readEpoch===userCacheEpoch&&(!responseReceived||responseStatus>=200&&responseStatus<300))latestApiObservation={ok:false,latency_ms:Date.now()-startedMs,status:Number(e?.status)||responseStatus||0,observed_at:Date.now()};
    if(e?.capacityPaused)responseStatus=Number(e.status)||503;
    if(responseReceived&&responseStatus>=200&&responseStatus<300&&Number(e?.status)===502)responseStatus=502;
    if(queueable&&!forceNetwork&&['/locations','/activity/telemetry','/activity/vpn-status','/activity/device-health'].includes(path)&&(!responseReceived||responseStatus===408||responseStatus===429||responseStatus===409&&Number(e?.retryAfterMs||0)>0||responseStatus>=500))return await queueWrite(path,sendBody,upper,e);
    if(isTransientPresenceDeliveryFailure(path,upper,queueable,forceNetwork,responseStatus,responseReceived,e)||
       (path==='/my/requests'&&sendBody?.type==='manual'&&upper==='POST'&&queueable&&!forceNetwork&&
        typeof sendBody.client_uuid==='string'&&(!responseReceived&&!Number(e?.status)||responseStatus===408||responseStatus===429||responseStatus===409&&Number(e?.retryAfterMs||0)>0||responseStatus>=500&&responseStatus<=599))){
      // enqueue() writes image data URIs as app-owned files. Only acknowledge
      // queued=true after that durable write succeeds.
      return await queueWrite(path,sendBody,upper,e);
    }
    if(queueable&&isDriverAttendanceWrite(path,upper)&&driverOwnerId&&
      (!responseReceived&&!Number(e?.status)||responseStatus===408||responseStatus===429||responseStatus===409&&Number(e?.retryAfterMs||0)>0||responseStatus>=500&&responseStatus<=599)){
      return await queueWrite(path,sendBody,upper,e,driverOwnerId);
    }
    // No HTTP response does not imply the server did not commit the write.
    // Only attendance endpoints are safe to replay: the backend persists a
    // user-scoped receipt keyed by client_uuid for check-in and check-out.
    // Attendance writes have server-side client_uuid receipts. Preserve ambiguous 408/429/5xx outcomes
    // in the durable queue with the SAME uuid, including when the server replied with an error.
    // Do not queue validation (4xx) or authorization (401/403) failures.
    if(queueable&&queueIfOffline&&(path==='/my/checkin'||path==='/my/checkout')&&(!responseReceived||responseStatus===408||responseStatus===429||responseStatus===409&&Number(e?.retryAfterMs||0)>0||responseStatus>=500&&responseStatus<=599)){
      try{return await queueWrite(path,sendBody,upper,e)}catch(_){}
    }if(upper==='GET'&&!noStore&&!forceNetwork&&responseStatus!==401&&responseStatus!==403&&readEpoch===userCacheEpoch&&(!isAttendanceRead(path)||readAttendanceEpoch===attendanceMutationEpoch.current)){try{const c=await AsyncStorage.getItem(cacheKey);if(readEpoch!==userCacheEpoch||isAttendanceRead(path)&&readAttendanceEpoch!==attendanceMutationEpoch.current)throw new Error('stale auth session cache');if(c){const j=JSON.parse(c);if(j&&Number.isFinite(Number(j.t))&&Date.now()-Number(j.t)<=CACHE_MAX_AGE_MS&&Date.now()>=Number(j.t))return j.data;}}catch(_){} }throw e}}
// Coalesce equivalent GET work for a single session. Writes are never merged.
const requestConditionalTag=options=>{const headers=options?.headers;if(!headers||typeof headers!=='object')return '';const entry=Object.entries(headers).find(([key])=>String(key).toLowerCase()==='if-none-match');return typeof entry?.[1]==='string'?entry[1].slice(0,512):'';};const canonicalReadKey=(path,options)=>JSON.stringify([userCacheEpoch,String(accessToken||''),normalizeReadPath(path),options.auth!==false,!!options.noStore,!!options.forceNetwork,Number(options.timeoutMs)||0,options.retry!==false,options.queueIfOffline!==false,requestConditionalTag(options),!!options.returnValidator,isAttendanceRead(path)?attendanceMutationEpoch.current:0]);
// Cache only reference lists; permissions, attendance, identity and financial reads stay live.
const referenceTtls = {'/my/lines':60000,'/notice-reasons':900000,'/inventory/item-types':900000,'/my/cultural-types':900000,'/my/cultural-places':900000,'/my/welfare-items':900000,'/my/welfare-places':900000};
const referenceMutation = path => /^\/admin\/(?:notice-reasons|cultural-(?:types|places)|welfare-(?:items|places)|inventory\/item-types|lines|users\/[^/]+\/(?:lines|checkin-lines))(?:\/|\?|$)/.test(String(path));
const referenceMemory = new Map();
const validReferenceTag=tag=>typeof tag==='string'&&/^"[a-f0-9]{64}"$/.test(tag);
const validReferenceData=(path,data)=>Array.isArray(data)||(path==='/inventory/item-types'&&Array.isArray(data?.items));
let referenceRevision = 0;
const referenceInvalidated=new Map();
async function clearReferenceReads() {
  referenceRevision++;referenceMemory.clear();
  for(const path of Object.keys(referenceTtls))referenceInvalidated.set(path,Date.now());
  await Promise.allSettled([...pendingCacheWrites]);
  const keys=(await AsyncStorage.getAllKeys()).filter(key=>key.startsWith('cache:reference:v1:'));
  if(keys.length)await AsyncStorage.multiRemove(keys);
}
async function referenceRead(path,options) {
  const epoch=userCacheEpoch,revision=referenceRevision,user=await readVerifiedUser();
  if(epoch!==userCacheEpoch)throw new Error('نشست تغییر کرده است');
  if(!user?.id)return requestImpl(path,options);
  const key='cache:reference:v1:'+JSON.stringify(['GET',path,user.id,user.role_id,user.level,user.is_admin,user.role_title]);
  const flightKey=JSON.stringify([epoch,revision,key,options.timeoutMs||0,options.retry!==false]);
  return readSingleFlight('reference:'+flightKey,async()=>{
    let entry=referenceMemory.get(key);
    if(!entry)try{entry=JSON.parse(await AsyncStorage.getItem(key)||'null');}catch{}
    if(epoch!==userCacheEpoch||revision!==referenceRevision)throw new Error('کش تغییر کرده است');
    if(entry&&validReferenceData(path,entry.data)&&entry.t<=Date.now()&&(!referenceInvalidated.has(path)||entry.revision===revision)&&Date.now()-entry.t<referenceTtls[path]){referenceMemory.set(key,entry);return entry.data;}
    const usable=entry&&validReferenceData(path,entry.data)&&(!referenceInvalidated.has(path)||entry.revision===revision);
    const tag=usable&&validReferenceTag(entry.etag)?entry.etag:null;
    const response=await requestImpl(path,{...options,forceNetwork:true,returnValidator:true,headers:tag?{'If-None-Match':tag}:null});
    if(epoch!==userCacheEpoch||revision!==referenceRevision)throw new Error('اطلاعات ذخیره‌شده تغییر کرده است؛ دوباره تلاش کنید.');
    if(response?.notModified&&(!tag||response.etag!==tag))throw Object.assign(new Error('اعتبار کش تأیید نشد.'),{status:502});
    const data=response?.notModified?entry.data:response.data;
    if(epoch===userCacheEpoch&&revision===referenceRevision&&validReferenceData(path,data)){
      entry={t:Date.now(),data,revision,etag:validReferenceTag(response.etag)?response.etag:''};referenceMemory.set(key,entry);
      const write=AsyncStorage.setItem(key,JSON.stringify(entry)).catch(()=>{});pendingCacheWrites.add(write);
      write.finally(()=>pendingCacheWrites.delete(write)).catch(()=>{});
    }
    return data;
  });
}
export async function cachedReadSnapshot(path) {
  const epoch=userCacheEpoch;
  try{const entry=JSON.parse(await AsyncStorage.getItem('cache:'+path)||'null');
    if(epoch!==userCacheEpoch||!entry||!Number.isFinite(entry.t)||entry.t>Date.now()||Date.now()-entry.t>CACHE_MAX_AGE_MS)return null;
    return entry;
  }catch{return null;}
}
export function request(path, options = {}) {
  const verb = String(options.method || 'GET').toUpperCase();
  if(verb==='GET'&&referenceTtls[path]&&!options.noStore&&!options.forceNetwork&&!options.returnValidator&&!options.headers&&options.auth!==false)return referenceRead(path,options);
  if(verb==='GET')return readSingleFlight('http:'+canonicalReadKey(path,options),()=>requestImpl(path,options));
  return requestImpl(path, options).then(data=>{if(!data?.queued&&referenceMutation(path))clearReferenceReads().catch(()=>{});return data;});
}
// Remove a stale GET snapshot after a successful attendance mutation.
const BOOTSTRAP_TTL_MS=15*60*1000;
const bootstrapInflight=new Map();
export async function loadMobileBootstrap(userId,{force=false}={}){
  const uid=Number(userId),epoch=userCacheEpoch,attendanceEpoch=attendanceMutationEpoch.current;
  if(!uid||!accessToken)throw new Error('حساب کاربری معتبر نیست');
  const key='cache:mobile-bootstrap:v1:'+uid;
  const inFlightKey=epoch+':'+uid;
  if(bootstrapInflight.has(inFlightKey))return bootstrapInflight.get(inFlightKey);
  const task=(async()=>{
    const valid=x=>x?.schema_version===1&&Number(x.user_id)===uid&&x?.data&&typeof x.revision==='string';
    let cached=null;
    try{cached=JSON.parse(await AsyncStorage.getItem(key)||'null');}catch{}
    if(epoch!==userCacheEpoch)throw new Error('نشست تغییر کرده است');
    let value=null;
    const ttl=x=>x?.complete===false?60*1000:BOOTSTRAP_TTL_MS;
    if(!force&&valid(cached)&&Date.now()>=Number(cached.savedAt)&&Date.now()-Number(cached.savedAt)<ttl(cached))value=cached;
    if(!value){
      try{
        const response=await request('/my/mobile-bootstrap?partial=1',{noStore:true,timeoutMs:20000});
        if(!valid(response)||!['app_config','app_items','school_access','lines','checkin_config'].every(k=>response.data[k]!=null))throw new Error('پاسخ bootstrap معتبر نیست');
        value={...response,savedAt:Date.now()};
      }catch(e){
        if(e?.status===401||e?.status===403||!valid(cached)||!Number.isFinite(Number(cached.savedAt))||Date.now()<Number(cached.savedAt)||Date.now()-Number(cached.savedAt)>ttl(cached))throw e;
        value=cached;
      }
    }
    if(epoch!==userCacheEpoch)throw new Error('نشست تغییر کرده است');
    const data=value.data;
    const sections={'/my/app-config':data.app_config,'/my/app-items':data.app_items,'/school-service/access':data.school_access,'/my/lines':data.lines,'/my/shift-schedule?scope=current-month':data.shift_schedule,'/me/full-profile':data.profile};
    // Never seed the active attendance session from a cached bootstrap; an
    // explicit fresh check-in/work-timer read remains authoritative.
    if(value!==cached&&attendanceEpoch===attendanceMutationEpoch.current&&data.checkin_config)sections['/my/checkin-config']=data.checkin_config;
    const entries=Object.entries(sections).filter(([,v])=>v!==undefined&&v!==null);
    for(const [path,v] of entries)memCache['cache:'+path]=v;
    const writes=entries.map(([path,v])=>['cache:'+path,JSON.stringify({t:value.savedAt,data:v})]);
    writes.push([key,JSON.stringify(value)]);
    const write=AsyncStorage.multiSet(writes);
    pendingCacheWrites.add(write);
    try{await write;}finally{pendingCacheWrites.delete(write);}
    if(epoch!==userCacheEpoch)throw new Error('نشست تغییر کرده است');
    return data;
  })();
  bootstrapInflight.set(inFlightKey,task);
  try{return await task;}finally{if(bootstrapInflight.get(inFlightKey)===task)bootstrapInflight.delete(inFlightKey);}
}
export async function invalidateCachedValue(path){
  const key='cache:'+String(path);
  delete memCache[key];
  try { await AsyncStorage.removeItem(key); } catch (_) {}
}
export async function cachedShiftSnapshot(path){const epoch=userCacheEpoch;try{const raw=await AsyncStorage.getItem('cache:'+path);const entry=JSON.parse(raw||'null');if(epoch!==userCacheEpoch||!entry||!Number.isFinite(entry.t)||entry.t>Date.now()||Date.now()-entry.t>24*60*60*1000)return null;return entry;}catch{return null;}}
export async function cachedValue(path){const key='cache:'+((String(path)==='/my/shift-schedule')?'/my/shift-schedule?scope=current-month':String(path));if(memCache[key]!==undefined)return memCache[key];try{const c=await AsyncStorage.getItem(key);if(c){const j=JSON.parse(c);return j&&j.data!==undefined?j.data:j}}catch(_){}return null}
export async function swr(path,onData){try{const c=await cachedValue(path);if(c!==null&&c!==undefined)onData(c,true)}catch(_){}try{const fresh=await request(path);onData(fresh,false);return fresh}catch(_){return null}}
// The new checklist contract is a durable outbox: persist the exact
// payload first, then attempt delivery. An interrupted upload never loses
// its original UUID or photo, and an uncertain commit is reconcilable.
// Save both proofs before any HTTP attempt. A process kill, lost response
// or timeout can no longer erase the completed capture.
export async function submitDurablePresence(body,{queueIfOffline=true}={}){
  const epoch=userCacheEpoch;
  if(!queueIfOffline)throw new Error('ذخیره امن صحت‌سنجی الزامی است.');
  if(!body?.request_id||!body?.client_uuid||!body?.captured_at||
     ![body.selfie,body.vehicles_photo].every(value=>typeof value==='string'&&/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(value)))
    throw Object.assign(new Error('اطلاعات یا دو تصویر JPG صحت‌سنجی کامل نیست.'),{status:422});
  const payload=eventBody(body),path='/my/presence-check';
  await enqueue({path,body:payload,method:'POST',type:'presence',client_uuid:payload.client_uuid,client_time:payload.client_time});
  const same=()=>{if(epoch!==userCacheEpoch)throw new Error('نشست تغییر کرده است');};
  same();
  const queued={ok:true,queued:true,client_uuid:payload.client_uuid};
  try{
    let net;
    try{net=await Network.getNetworkStateAsync()}catch(_){}
    same();
    if(net?.isConnected===false)return queued;
    const items=await pendingOfflineItems();
    same();
    const record=items.find(x=>String(x.client_uuid)===payload.client_uuid);
    if(record&&!payload.immediate&&items.some(x=>x.path==='/my/checkin'&&String(x.owner_user_id)===String(record.owner_user_id)))return queued;
    // retryOne serializes manual and automatic replay, checks ownership and
    // only removes the evidence after a validated positive receipt.
    const result=await retryQueuedRequest(payload.client_uuid);
    same();
    return result;
  }catch(error){
    same();
    // If the automatic worker delivered it while we waited, reconcile using
    // the challenge receipt rather than claiming an already-sent item is queued.
    try{
      const remaining=await pendingOfflineItems();
      same();
      if(!remaining.some(x=>String(x.client_uuid)===payload.client_uuid)){
        const receipt=await fetchDeliveryReceipt({path,body:payload,client_uuid:payload.client_uuid});
        same();
        if(receipt?.ok===true&&Number.isSafeInteger(Number(receipt.id))&&Number(receipt.id)>0)return receipt;
        throw new Error('رسید صحت‌سنجی قابل تأیید نیست.');
      }
    }catch(reconcileError){same();throw reconcileError;}
    return {...queued,needsReview:[400,401,403,404,409,413,415,422].includes(Number(error?.status))&&!Number(error?.retryAfterMs||0)};
  }
}
export async function submitDurableChecklist(body){
  const epoch=userCacheEpoch;
  const path='/checklist/durable';
  const owner=await readVerifiedUser();
  if(!owner?.id||epoch!==userCacheEpoch)throw new Error('نشست تغییر کرده است');
  const raw=typeof body?.photo_data==='string'?/^data:image\/jpeg;base64,([a-z0-9+/=\r\n]+)$/i.exec(body.photo_data):null;
  const payload=eventBody(raw?{...body,image_receipt_version:1,image_sha256:sha256Base64(raw[1])}:body);
  await enqueue({path,body:payload,method:'POST',type:'checklist',client_uuid:payload.client_uuid,client_time:payload.client_time,expected_owner_user_id:owner.id});
  const same=()=>{if(epoch!==userCacheEpoch)throw new Error('نشست تغییر کرده است');};
  same();
  const queued={ok:true,queued:true,client_uuid:payload.client_uuid};
  try{
    let net;
    try{net=await Network.getNetworkStateAsync()}catch(_){}
    same();
    // Android's Internet probe can fail even while our API is reachable.
    if(net?.isConnected===false)return queued;
    const result=await retryQueuedRequest(payload.client_uuid);
    same();
    return result;
  }catch(error){
    same();
    // The automatic worker may have acknowledged this exact item while the
    // manual send waited for the queue lock. Never report it as pending again.
    const items=await pendingOfflineItems();
    same();
    if(!items.some(x=>String(x.client_uuid)===payload.client_uuid)){
      const receipt=await fetchDeliveryReceipt({path,body:payload,client_uuid:payload.client_uuid,owner_user_id:owner?.id});
      same();
      if(receipt?.ok===true&&Number.isSafeInteger(Number(receipt.id))&&Number(receipt.id)>0)return receipt;
      throw new Error('رسید چک‌لیست قابل تأیید نیست.');
    }
    return {...queued,needsReview:[400,401,403,404,409,413,415,422].includes(Number(error?.status))&&!Number(error?.retryAfterMs||0)};
  }
}
export async function submitDurableOfficialVisit(body){
  const epoch=userCacheEpoch;
  const path='/official-visits';
  const owner=await readVerifiedUser();
  if(!owner?.id||epoch!==userCacheEpoch)throw new Error('نشست تغییر کرده است');
  const raw=typeof body?.photo_data==='string'?/^data:image\/jpeg;base64,([a-z0-9+/=\r\n]+)$/i.exec(body.photo_data):null;
  if(!raw)throw Object.assign(new Error('تصویر حضور مسئول باید JPG معتبر باشد.'),{status:422});
  const payload=eventBody({...body,image_receipt_version:1,image_sha256:sha256Base64(raw[1])});
  await enqueue({path,body:payload,method:'POST',type:'official_visit',client_uuid:payload.client_uuid,client_time:payload.client_time,expected_owner_user_id:owner.id});
  const same=()=>{if(epoch!==userCacheEpoch)throw new Error('نشست تغییر کرده است');};
  same();
  const queued={ok:true,queued:true,client_uuid:payload.client_uuid};
  try{
    let net;
    try{net=await Network.getNetworkStateAsync()}catch(_){}
    same();
    // Android's Internet probe can fail even while our API is reachable.
    if(net?.isConnected===false)return queued;
    const result=await retryQueuedRequest(payload.client_uuid);
    same();
    return result;
  }catch(error){
    same();
    // The automatic worker may have acknowledged this exact item while the
    // manual send waited for the queue lock. Never report it as pending again.
    const items=await pendingOfflineItems();
    same();
    if(!items.some(x=>String(x.client_uuid)===payload.client_uuid)){
      const receipt=await fetchDeliveryReceipt({path,body:payload,client_uuid:payload.client_uuid,owner_user_id:owner?.id});
      same();
      if(receipt?.ok===true&&Number.isSafeInteger(Number(receipt.id))&&Number(receipt.id)>0)return receipt;
      throw new Error('رسید حضور مسئول قابل تأیید نیست.');
    }
    return {...queued,needsReview:[400,401,403,404,409,413,415,422].includes(Number(error?.status))&&!Number(error?.retryAfterMs||0)};
  }
}
export async function submitDurableReport(body){
  const epoch=userCacheEpoch,path='/reports',owner=await readVerifiedUser();
  if(!owner?.id||epoch!==userCacheEpoch)throw new Error('نشست تغییر کرده است');
  const attachments=body?.attachments||[];
  if(!Array.isArray(attachments)||attachments.length>5)throw new Error('حداکثر پنج پیوست گزارش مجاز است.');
  const budget=Math.min(3*1024*1024,Math.floor(12*1024*1024/Math.max(1,attachments.length)));
  const hashes=attachments.map(a=>{
    const raw=typeof a?.data==='string'?/^data:image\/jpeg;base64,([a-z0-9+/=\r\n]+)$/i.exec(a.data):null;
    if(!raw)throw new Error('پیوست گزارش باید JPG باشد.');
    const n=Math.floor(raw[1].replace(/[=\r\n]/g,'').length*6/8);
    if(n>budget)throw new Error('حجم پیوست گزارش بیش از سقف مجاز است؛ تصویر کوچک‌تری انتخاب کنید.');
    return sha256Base64(raw[1]);
  });
  const payload=eventBody({...body,attachments,image_receipt_version:1,image_sha256:imageManifestDigest(hashes)});
  await enqueue({path,body:payload,method:'POST',type:'report',client_uuid:payload.client_uuid,client_time:payload.client_time,expected_owner_user_id:owner.id});
  if(epoch!==userCacheEpoch)throw new Error('نشست تغییر کرده است');
  const queued={ok:true,queued:true,client_uuid:payload.client_uuid};
  try{
    const net=await Network.getNetworkStateAsync().catch(()=>null);
    if(net?.isConnected===false)return queued;
    return await retryQueuedRequest(payload.client_uuid);
  }catch(error){
    if(epoch!==userCacheEpoch)throw error;
    const item=(await pendingOfflineItems()).find(x=>x.client_uuid===payload.client_uuid);
    if(!item){
      const receipt=await fetchDeliveryReceipt({path,body:payload,client_uuid:payload.client_uuid,owner_user_id:owner.id});
      if(receipt)return receipt;
      throw new Error('رسید گزارش قابل تأیید نیست.');
    }
    return {...queued,needsReview:['rejected','needs_reconciliation'].includes(item.delivery_status)};
  }
}
// Persist the operation before any network activity, including when online.
export async function submitDurableDriverAttendance(path,body){
  const epoch=userCacheEpoch,owner=await readVerifiedUser();
  const same=()=>{if(epoch!==userCacheEpoch)throw new Error('نشست تغییر کرده است');};
  same();if(!owner?.id||!isDriverAttendanceWrite(path))throw new Error('نشست مالک ثبت حضور تأیید نشد.');
  const payload=eventBody(body);
  if(!Number.isSafeInteger(Number(payload?.driver_id))||Number(payload.driver_id)<=0)throw new Error('شناسه راننده نامعتبر است.');
  if(path==='/attendance/exit'&&!(Number.isSafeInteger(Number(payload.attendance_id))&&Number(payload.attendance_id)>0))throw new Error('شناسه جلسه حضور مشخص نیست.');
  const queued={ok:true,queued:true,client_uuid:payload.client_uuid,client_time:payload.client_time};
  const persistFallback=async error=>{
    await enqueue({path,body:payload,method:'POST',type:path==='/attendance'?'driver_entry':'driver_exit',client_uuid:payload.client_uuid,client_time:payload.client_time,expected_owner_user_id:owner.id,...(error?{last_error:String(error.message||error)}:{})});
    same();
    return {...queued,...(error?{error:error.message}: {})};
  };
  const net=await Network.getNetworkStateAsync().catch(()=>null);
  same();
  if(net?.isConnected===false||net?.isInternetReachable===false)return persistFallback();
  try{
    // Online attendance is sent to the API immediately; durable queueing is
    // only the fallback for a confirmed offline state or transient transport failure.
    const result=await request(path,{method:'POST',body:payload,noStore:true,queueIfOffline:true,forceNetwork:true,timeoutMs:12000});
    same();
    if(result?.queued===true)return {...queued,...result};
    return validateDriverAttendanceReceipt(path,payload,result);
  }catch(error){
    same();
    const status=Number(error?.status)||0;
    const transient=!status||status===408||status===429||
      (status===409&&Number(error?.retryAfterMs||0)>0)||(status>=500&&status<=599);
    if(!transient)throw error;
    const receipt=await fetchDeliveryReceipt({path,body:payload,client_uuid:payload.client_uuid,owner_user_id:owner.id}).catch(()=>null);
    same();
    if(receipt)return validateDriverAttendanceReceipt(path,payload,receipt);
    const existing=(await pendingOfflineItems()).find(item=>String(item.client_uuid)===String(payload.client_uuid)&&String(item.owner_user_id)===String(owner.id));
    same();
    if(existing)return {...queued,needsReview:['rejected','needs_reconciliation','manual_retry'].includes(existing.delivery_status),error:existing.last_error||error?.message};
    return persistFallback(error);
  }
}
export async function postOrQueue(path,body,type=null,opts={}){if(isDriverAttendanceWrite(path))return submitDurableDriverAttendance(path,body);const epoch=userCacheEpoch,eventMs=Date.now(),sendBody=body&&typeof body==='object'&&!Array.isArray(body)?{...body,client_uuid:body.client_uuid||`q_${eventMs.toString(36)}_${Math.random().toString(36).slice(2,10)}`,client_time:body.client_time||eventMs,client_timestamp_ms:body.client_timestamp_ms||eventMs}:body;let net;try{net=await Network.getNetworkStateAsync()}catch(_){net={isInternetReachable:true}}if(epoch!==userCacheEpoch)throw new Error('نشست تغییر کرده است');if(net?.isConnected===false||net?.isInternetReachable===false){await enqueue({path,body:sendBody,type:type||path,client_uuid:sendBody?.client_uuid,client_time:eventMs});return{queued:true,ok:true,id:sendBody?.client_uuid,client_time:eventMs,client_uuid:sendBody?.client_uuid}}return request(path,{method:'POST',body:sendBody,timeoutMs:opts.timeoutMs,queueIfOffline:true,forceNetwork:path==='/my/checkin'||path==='/my/checkout'})}
export async function hasPendingAttendanceCheckin(userId){return (await pendingOfflineItems()).some(item=>item.path==='/my/checkin'&&Number(item.owner_user_id)===Number(userId));}
export async function hasPendingAttendanceCheckout(userId){if(!Number(userId))return false;return (await pendingOfflineItems()).some(item=>item.path==='/my/checkout'&&Number(item.owner_user_id)===Number(userId));}
export async function hasPendingCheckoutForSession(userId,open){
  if(!Number(userId)||!open)return false;
  const sessionId=Number(open.id||0);
  const sessionUuid=String(open.client_uuid||'');
  const queue=await pendingOfflineItems();
  return queue.some(item=>{
    if(item.path!=='/my/checkout'||Number(item.owner_user_id)!==Number(userId))return false;
    const body=item.body||{};
    if(Number.isSafeInteger(sessionId)&&sessionId>0&&Number(body.attendance_id||0)===sessionId)return true;
    return !!sessionUuid&&String(body.checkin_client_uuid||'')===sessionUuid;
  });
}
async function restoreEmbeddedQueueAssets(value) {
  // Keep JPEG/PNG/WebP as private file references until the multipart encoder.
  // Other assets (PDFs) retain their existing JSON data-URI contract.
  if(isQueuedImageAsset(value))return value;
  if(value && typeof value==='object' && typeof value.__khatyar_offline_asset==='string') {
    const info=await FileSystem.getInfoAsync(value.__khatyar_offline_asset);
    if(!info.exists)throw new Error('پیوست ذخیره‌شدهٔ آفلاین یافت نشد؛ عملیات در صف باقی ماند.');
    const base64=await FileSystem.readAsStringAsync(value.__khatyar_offline_asset,{
      encoding:FileSystem.EncodingType.Base64,
    });
    return `data:${value.mime||'application/octet-stream'};base64,${base64}`;
  }
  if(Array.isArray(value)) {
    const out=[];
    for(const part of value)out.push(await restoreEmbeddedQueueAssets(part));
    return out;
  }
  if(value && typeof value==='object') {
    const out={};
    for(const [key,part] of Object.entries(value))out[key]=await restoreEmbeddedQueueAssets(part);
    return out;
  }
  return value;
}
function validateImageOperationReceipt(item,receipt){
  if(Number(item.body?.image_receipt_version)!==1)return receipt;
  if(!receipt||receipt.ok!==true||!Number.isSafeInteger(Number(receipt.id))||Number(receipt.id)<=0||
    String(receipt.operation_uuid)!==String(item.client_uuid)||String(receipt.owner_user_id)!==String(item.owner_user_id)||
    receipt.endpoint!==item.path||receipt.image_sha256!==item.body.image_sha256||
    !/^[a-f0-9]{64}$/.test(String(receipt.stored_sha256||'')))
    throw Object.assign(new Error('رسید تصویری با حساب، عملیات یا هش پیوست تطبیق ندارد؛ فایل محفوظ است.'),{status:409});
  return receipt;
}
async function fetchDeliveryReceipt(item){
  if(/^\/driver-photos\/\d+$/.test(item.path)){
    const result=await request(item.path+'/receipt?uuid='+encodeURIComponent(item.client_uuid),{noStore:true,forceNetwork:true,queueIfOffline:false,timeoutMs:12000});
    if(result?.ok!==true||typeof result.found!=='boolean'||(result.found&&result.receipt?.client_uuid!==item.client_uuid))
      throw Object.assign(new Error('رسید عملیات تصویر نامعتبر است.'),{status:502});
    return result.found?result.receipt:null;
  }
  if(Number(item.body?.image_receipt_version)===1){
    const url='/my/image-operation-receipt?endpoint='+encodeURIComponent(item.path)+'&uuid='+encodeURIComponent(String(item.client_uuid));
    const data=await request(url,{noStore:true,forceNetwork:true,queueIfOffline:false,timeoutMs:12000});
    if(data?.ok!==true||typeof data.found!=='boolean')throw Object.assign(new Error('پاسخ رسید تصویری نامعتبر است.'),{status:502});
    return data.found?validateImageOperationReceipt(item,data.receipt):null;
  }
  if(item.path==='/my/requests'&&item.body?.type==='manual'){
    const data=await request('/my/manual-request-receipt?uuid='+encodeURIComponent(String(item.client_uuid)),{noStore:true,forceNetwork:true,queueIfOffline:false,timeoutMs:12000});
    if(data?.ok!==true||typeof data.found!=='boolean'||data.found&&!(Number.isSafeInteger(Number(data.receipt?.id))&&Number(data.receipt.id)>0&&data.receipt.ok===true))throw Object.assign(new Error('رسید تردد دستی نامعتبر است.'),{status:502});
    return data.found?data.receipt:null;
  }
  const kind=({'/my/checkin':'checkin','/my/checkout':'checkout','/my/presence-check':'presence','/checklist/durable':'checklist','/attendance':'driver_entry','/attendance/exit':'driver_exit'})[item.path];
  if(!kind)return null;
  const uuid=kind==='presence'?item.body?.request_id:item.body?.client_uuid||item.client_uuid;
  if(!uuid)return null;
  let url='/my/delivery-receipt?kind='+kind+'&uuid='+encodeURIComponent(String(uuid));
  if(kind==='checkout'){
    const id=Number(item.body?.attendance_id||0);
    if(Number.isSafeInteger(id)&&id>0)url+='&attendance_id='+id;
    if(item.body?.checkin_client_uuid)url+='&entry_uuid='+encodeURIComponent(String(item.body.checkin_client_uuid));
  }
  const data=await request(url,{noStore:true,forceNetwork:true,queueIfOffline:false,timeoutMs:12000});
  if(data?.ok!==true||typeof data.found!=='boolean')throw Object.assign(new Error('پاسخ تطبیق رسید نامعتبر است.'),{status:502});
  if(data.found&&data.receipt?.ok!==true)throw Object.assign(new Error('رسید تطبیق نامعتبر است.'),{status:502});
  if(data.found&&isDriverAttendanceWrite(item.path))return validateDriverAttendanceReceipt(item.path,{...item.body,client_uuid:item.body?.client_uuid||item.client_uuid},data.receipt);
  return data.found?data.receipt:null;
}
async function sendPersistedQueueItem(item,forceNetwork=true,{reconcileOnly=false}={}) {
  if(!item?.path)throw new Error('صف نامعتبر است');
  if(item.kind==='multipart')return uploadFile(item.path,item.fields||{},item.fileField||'file',
    item.fileUri||null,item.fileName||'upload.bin',item.mimeType||'application/octet-stream',
    {queueIfOffline:false,clientUuid:item.client_uuid,queuedFileIntegrity:item.fileIntegrity});
  // Check old/uncertain attempts before reading or retransmitting photos.
  // A missing receipt never acknowledges an operation or changes its UUID.
  const epoch=userCacheEpoch;
  let body=item.body||{},result=null;
  if(/^\/driver-photos\/\d+$/.test(item.path))body={...body,client_uuid:item.client_uuid};
  if(isDriverAttendanceWrite(item.path))body={...body,client_uuid:body.client_uuid||item.client_uuid,...(!body.client_time&&!body.client_timestamp_ms?{client_time:item.client_time||item.queued_at}:{})};
  if(reconcileOnly||Number(item.attempts||0)>0||item.delivery_status==='needs_reconciliation'||item.delivery_status==='sending'){
    try{result=await fetchDeliveryReceipt(item);}
    catch(error){if(error?.status!==404||reconcileOnly)throw error;}
  }
  if(epoch!==userCacheEpoch)throw new Error('نشست تغییر کرده است');
  if(!result&&reconcileOnly)return {queued:true,reconciliationPending:true};
  if(!result){
  // Stream queued image evidence directly from durable files, including legacy photo_file_uri records.
  body=item.path==='/my/presence-check'?body:await restoreEmbeddedQueueAssets(body);
  if(body?.photo_file_uri){
    // A queued visit keeps the photo in a permanent file, never in the
    // Android AsyncStorage database (large base64 values exceed its limits).
    const file=body.photo_file_uri;
    const info=await FileSystem.getInfoAsync(file);
    if(!info.exists)throw new Error('عکس این ثبت آفلاین در حافظه دستگاه یافت نشد. مورد در صف باقی ماند.');
    body={...body,photo_data:{__khatyar_offline_asset:file,mime:body.photo_mime||'image/jpeg',...body.photo_integrity}};
    delete body.photo_file_uri;
    delete body.photo_mime;
    delete body.photo_integrity;
  }
  if(epoch!==userCacheEpoch)throw new Error('نشست تغییر کرده است');
  result=await request(item.path,{method:item.method||'POST',body,queueIfOffline:false,noStore:true,forceNetwork,...(item.path==='/checklist/durable'||item.path==='/my/presence-check'||/^\/driver-photos\/\d+$/.test(item.path)?{timeoutMs:60000}:{})});
  }
  if(epoch!==userCacheEpoch)throw new Error('نشست تغییر کرده است');
  if(/^\/driver-photos\/\d+$/.test(item.path)&&!(result?.ok===true&&typeof result.photo==='string'&&result.photo.startsWith('/api/media?')&&result.client_uuid===item.client_uuid))
    throw Object.assign(new Error('رسید معتبر تصویر راننده دریافت نشد؛ تصویر در صف محفوظ است.'),{status:502});
  if(Number(item.body?.image_receipt_version)===1)validateImageOperationReceipt(item,result);
  if(item.path==='/official-visits'&&Number(item.body?.image_receipt_version)!==1&&Number.isSafeInteger(Number(result?.id))&&Number(result.id)>0&&result?.ok!==false)result={...result,ok:true};
  if(item.path==='/official-visits'&&!(result?.ok===true&&Number.isSafeInteger(Number(result.id))&&Number(result.id)>0))
    throw Object.assign(new Error('رسید معتبر حضور مسئول دریافت نشد؛ تصویر در صف محفوظ است.'),{status:502});
  if(item.path==='/checklist/durable'&&!(result?.ok===true&&Number.isSafeInteger(Number(result.id))&&Number(result.id)>0))
    throw Object.assign(new Error('رسید معتبر چک‌لیست دریافت نشد؛ تصویر در صف محفوظ است.'),{status:502});
  // A malformed or unrelated 2xx response must not discard telemetry either.
  if(['/locations','/activity/telemetry','/activity/vpn-status','/activity/device-health'].includes(item.path)&&result?.ok!==true)
    throw Object.assign(new Error('رسید معتبر پایش از سرور دریافت نشد؛ درخواست در صف حفظ شد.'),{status:502});
  if(isDriverAttendanceWrite(item.path))result=validateDriverAttendanceReceipt(item.path,body,result);
  // A completed HTTP request is not by itself a durable attendance ACK.
  // Never discard a queued operation without the corresponding server result.
  if(item.path==='/my/checkin' && !(result?.ok===true && Number(result?.id)>0))
    throw Object.assign(new Error('رسید معتبر ثبت ورود از سرور دریافت نشد؛ درخواست در صف حفظ شد.'),{status:502});
  if(item.path==='/my/checkout' && !(result?.ok===true && typeof result?.check_out==='string' && result.check_out.length>=10))
    throw Object.assign(new Error('رسید معتبر ثبت خروج از سرور دریافت نشد؛ درخواست در صف حفظ شد.'),{status:502});
  if(item.path==='/my/presence-check' && !(result?.ok===true && Number.isSafeInteger(Number(result?.id)) && Number(result.id)>0))
    throw Object.assign(new Error('رسید معتبر صحت‌سنجی از سرور دریافت نشد؛ دو تصویر و درخواست در صف محفوظ ماندند.'),{status:502});
  if((item.path==='/my/checkin'||item.path==='/my/checkout')&&result?.ok&&!result?.queued){
    const acknowledgementEpoch=++attendanceMutationEpoch.current;
    await invalidateCachedValue('/my/checkin-config');
    await invalidateCachedValue('/my/work-timer');
    if(item.path==='/my/checkin')try{
      const key='attendance_local_open_v1';
      const local=JSON.parse(await AsyncStorage.getItem(key)||'null');
      const matches=Number(local?.owner_user_id)===Number(item.owner_user_id)&&local?.client_uuid===item.client_uuid;
      const linkedExit=await hasPendingCheckoutForSession(item.owner_user_id,{id:result.id,client_uuid:item.client_uuid});
      if(!result.session_closed&&!linkedExit&&(matches||!local)&&acknowledgementEpoch===attendanceMutationEpoch.current){
        const confirmed={...(matches?local:{}),...(result.open||{}),id:result.id,line_id:result.open?.line_id||result.line_id||item.body?.line_id,check_in:result.open?.check_in||result.check_in||local?.check_in||item.body?.client_time,check_out:null,client_uuid:item.client_uuid,owner_user_id:Number(item.owner_user_id)};
        publishPunch(item.owner_user_id,item.path,result,item.client_uuid);
        if(confirmed.check_in)await AsyncStorage.setItem(key,JSON.stringify(confirmed));
      }
    }catch(_){}
    if(item.path==='/my/checkout'&&acknowledgementEpoch===attendanceMutationEpoch.current)
      publishPunch(item.owner_user_id,item.path,result,item.client_uuid);
    publishAttendanceChange();
  }
  if(item.path==='/my/requests'&&body?.type==='manual'){
    if(!(Number.isSafeInteger(Number(result?.id))&&Number(result.id)>0))throw Object.assign(new Error('رسید ثبت تردد دستی معتبر نیست؛ درخواست و تصویر در صف محفوظ است.'),{status:502});
    try{await markManualRequestSynced(item.owner_user_id,item.client_uuid,result.id);}
    catch(error){console.warn('manual attendance acknowledgement storage failed:',error?.message||error);}
    result={...result,ok:true};
  }
  if(item.path==='/my/presence-check'&&result?.ok&&!result?.queued&&body?.request_id){
    try{
      const key='presence_local_completions_v1';
      const map=JSON.parse(await AsyncStorage.getItem(key)||'{}');
      const uid=Number(item.owner_user_id||0);
      const receiptKey=uid>0?'user:'+uid+':'+String(body.request_id):String(body.request_id);
      map[receiptKey]={...map[receiptKey],user_id:uid,status:'done',time:Date.now()};
      await AsyncStorage.setItem(key,JSON.stringify(map));
    }catch{}
  }
  return result;
}
async function sendOwnedQueueItem(item,mode){
  const epoch=userCacheEpoch;
  if(!await prepareQueueSession(item.owner_user_id)||epoch!==userCacheEpoch)
    throw Object.assign(new Error('نشست مالک درخواست صف تأیید نشد؛ مورد محفوظ است.'),{status:401});
  return sendPersistedQueueItem(item,true,mode);
}
export async function flushQueuedRequests(options={}){
  const settings={force:!!options.force,paths:Array.isArray(options.paths)?options.paths:null,reconcileConflicts:true,config:transportPolicy||memCache['cache:/my/app-config']||{},maxStartWindowMs:options.maxStartWindowMs||0,expectedOwnerId:options.expectedOwnerId??null};
  const send=(item,mode)=>sendOwnedQueueItem(item,mode);
  // Separate workers; transport still enforces the shared network capacity budget.
  const results=await Promise.allSettled([flushOfflineQueue(send,settings),flushPortraits(send,settings)]);
  if(results.every(x=>x.status==='rejected'))throw results[0].reason;
  return results.reduce((sum,x)=>sum+(x.status==='fulfilled'?Number(x.value||0):0),0);
}
export async function retryQueuedRequest(clientUuid,{urgent=false}={}){
  return retryOfflineItem(clientUuid,item=>sendOwnedQueueItem(item),transportPolicy||memCache['cache:/my/app-config']||{},false,urgent);
}
