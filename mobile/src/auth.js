import React,{createContext,useContext,useEffect,useState}from'react';
import{AppState,NativeModules}from'react-native';
import * as Network from 'expo-network';
import{afterUiReady}from'./androidCompat';
import*as SecureStore from'expo-secure-store';
import{request,loginRequest,requestLoginOtp,verifyLoginOtp,getAppLoginConfig,requestAppLoginOtp,verifyAppLoginOtp,setTokens,loadTokens,clearTokens,clearUserScopedApiCache,flushQueuedRequests,onSessionRevoked,loadMobileBootstrap}from'./api';
import{getDeviceId,getDeviceModel,setSecurityExempt,isSecurityExempt}from'./device';
import{startTracking,stopTracking}from'./location';
import{stopSmartPresence}from'./smartPresence';
import{startTelemetry,stopTelemetry,sendTelemetry}from'./telemetry';
import{startVpnMonitor,stopVpnMonitor}from'./vpnMonitor';
import{startHealthMonitor,stopHealthMonitor,flushHealthQueue}from'./healthMonitor';
import{getAppConfig,clearAppConfigCache,applyBootstrapConfig}from'./appconfig';
import{startNotifyPolling,stopNotifyPolling}from'./notify';
import{registerPush}from'./push';
import{saveVerifiedUser,readVerifiedUser,clearVerifiedUser}from'./offlineSession';
import{clearAccessCache}from'./accessCache';
import{clearSearchCache}from'./linecache';
import { invalidateAppItems } from './appItemPermissions';
import{clearSchoolServiceCache}from'./schoolServiceCache';
import {registerBackgroundQueue,unregisterBackgroundQueue} from './backgroundQueue';
async function resetAccountCaches(userId){await stopSmartPresence();await clearUserScopedApiCache();await clearAppConfigCache();await clearAccessCache();await clearSchoolServiceCache();if(userId)await invalidateAppItems(userId);}

const AuthCtx=createContext(null);export const useAuth=()=>useContext(AuthCtx);
function radioJwtPayload(token){
  try{
    const part=String(token||'').split('.')[1];if(!part)return null;
    const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';let value=0,bits=0,decoded='';
    for(const c of part.replace(/-/g,'+').replace(/_/g,'/').replace(/=+$/,'')){const n=alphabet.indexOf(c);if(n<0)return null;value=(value<<6)|n;bits+=6;if(bits>=8){bits-=8;decoded+=String.fromCharCode((value>>bits)&255);}}
    return JSON.parse(decoded);
  }catch{return null;}
}
async function restoreNativeRadioTokens(){
  try{
    const native=await NativeModules?.KhatyarRadio?.getStoredTokens?.();
    if(!native?.enabled||!native?.accessToken||!native?.refreshToken)return;
    const [stored]=await Promise.all([SecureStore.getItemAsync('access')]);
    const fresh=radioJwtPayload(native.accessToken),current=radioJwtPayload(stored);
    if(!fresh?.sub||Number(fresh.sub)!==Number(native.userId)||Number(fresh.exp||0)<=Number(current?.exp||0))return;
    await setTokens(native.accessToken,native.refreshToken);
  }catch(_){}
}
function roleStars(user={}){const role=String(user.role??user.role_name??user.role_title??user.position??user.position_name??user.job_title??user.job??user.post??user.title??user.rank_name??user.degree??user.semat??'').trim();if(!role)return 0;if(role.includes('سربازرس'))return 4;if(role.includes('بازرس'))return 2;if(role.includes('سرپرست خط')||role.includes('ناظر خط')||role.includes('اپراتور')||role.includes('مسئول خط'))return 1;return 0;}
function normalizeUser(user){if(!user||typeof user!=='object')return user;const explicit=[user.rank_stars,user.role_stars,user.degree_stars,user.stars].find(v=>v!==null&&v!==undefined&&v!=='');const explicitStars=Number(explicit);const stars=Number.isFinite(explicitStars)&&explicitStars>0?Math.max(0,Math.min(5,Math.trunc(explicitStars))):roleStars(user);return{...user,rank_stars:stars};}
function applySecurityExemption(user){const exempt=!!user&&(Number(user.security_exempt||0)===1||user.security_exempt===true);setSecurityExempt(exempt);if(exempt)stopVpnMonitor();}
let activityStartPromise=null;
async function beginActivityNow(){if(activityStartPromise)return activityStartPromise;activityStartPromise=(async()=>{try{const owner=await readVerifiedUser();if(owner?.id){const boot=await loadMobileBootstrap(owner.id);applyBootstrapConfig(boot.app_config);}}catch{}try{await registerPush()}catch{}try{sendTelemetry('session_start')}catch{}let gpsCheckSeconds=60,vpnCheckSeconds=60,stationCheckSeconds=60;try{const cfg=await getAppConfig();if(cfg){gpsCheckSeconds=cfg.gps_check_seconds||60;vpnCheckSeconds=cfg.vpn_check_seconds||60;stationCheckSeconds=cfg.station_check_seconds||60}}catch{}try{startTelemetry({gpsCheckSeconds,vpnCheckSeconds,stationCheckSeconds,securityExempt:isSecurityExempt()})}catch{}if(!isSecurityExempt())try{startVpnMonitor({intervalSeconds:vpnCheckSeconds,initialDelayMs:60000})}catch{}try{startHealthMonitor({intervalSeconds:1800})}catch{}try{await startTracking()}catch{}try{startNotifyPolling()}catch{}})();try{return await activityStartPromise}finally{activityStartPromise=null}}
function beginActivity(){return afterUiReady(()=>beginActivityNow(),1200)}

export function AuthProvider({children}){const[user,setUser]=useState(null),[loading,setLoading]=useState(true),[offlineSession,setOfflineSession]=useState(false);useEffect(()=>{(async()=>{try{await restoreNativeRadioTokens();const token=await loadTokens();if(token){try{const net=await Network.getNetworkStateAsync().catch(()=>null);if(net?.isConnected===false)throw new Error('اتصال به سرور ممکن نشد.');const me=await request('/auth/me',{noStore:true,timeoutMs:4500});const normalized=normalizeUser(me.user);applySecurityExemption(normalized);setUser(normalized);setOfflineSession(false);await saveVerifiedUser(normalized);beginActivity()}catch(e){// A transient 500, timeout or JSON/proxy error is not proof of a revoked
// session. Preserve verified offline identity and refresh credentials.
const confirmedRevocation=e?.confirmedRevocation===true; // 401/403 alone can be a transient gateway or token error
const cached=!confirmedRevocation?await readVerifiedUser():null;
if(cached){applySecurityExemption(cached);setUser(normalizeUser(cached));setOfflineSession(true);beginActivity();}
else if(confirmedRevocation){setSecurityExempt(false);await clearTokens();await clearVerifiedUser();}
else {setSecurityExempt(false);setOfflineSession(true);}}}}catch{}finally{setLoading(false)}})()},[]);useEffect(()=>{const sub=AppState.addEventListener('change',st=>{if(st==='active'){if(user?.id){try{startNotifyPolling()}catch{};applySecurityExemption(user);try{registerPush()}catch{}}}else{try{stopNotifyPolling()}catch{}}});return()=>sub.remove()},[user?.id]);useEffect(()=>{
  let live=true;
  const unsubscribe=onSessionRevoked(()=>{
    // This event is raised only after the server rejects the signed refresh
    // credential for the exact registered device, not after 500/network errors.
    if(!live)return;
    (async()=>{
      try{stopTelemetry();stopVpnMonitor();stopHealthMonitor();stopNotifyPolling()}catch{}
      try{await stopTracking()}catch{}
  await stopSmartPresence().catch(()=>{});
      const previousUser = await readVerifiedUser().catch(()=>null);
      await clearTokens().catch(()=>{});await clearAppConfigCache();
      await clearVerifiedUser().catch(()=>{});
      if(previousUser?.id)await clearSearchCache(previousUser.id).catch(()=>{});
      await unregisterBackgroundQueue().catch(()=>{});
      await clearAccessCache().catch(()=>{});
      await clearSchoolServiceCache().catch(()=>{});
      if(previousUser?.id)await invalidateAppItems(previousUser.id).catch(()=>{});
      setSecurityExempt(false);
      if(live){setUser(null);setOfflineSession(false);}
    })().catch(()=>{});
  });
  return()=>{live=false;unsubscribe()};
},[]);
useEffect(()=>{
  if(!user?.id)return;
  // Register only from authenticated foreground UI. Headless loading must
  // not replace a currently running WorkManager job.
  const register=()=>registerBackgroundQueue().catch(error=>console.warn('background delivery registration failed',error?.message));
  register();
  const sub=AppState.addEventListener('change',state=>{if(state==='active')register();});
  return()=>sub.remove();
},[user?.id]);
useEffect(()=>{
  if(!user?.id)return;
  let alive=true;
  let latest=0;
  const validate=async()=>{
    if(!alive||Date.now()-latest<15*60*1000)return;
    latest=Date.now();
    try{
      const net=await Network.getNetworkStateAsync();
      if(net?.isConnected===false)return;
      const me=await request('/auth/me',{noStore:true,timeoutMs:8000});
      if(!alive)return;
      const fresh=me?.user&&normalizeUser(me.user);
      if(fresh?.id && String(fresh.id)===String(user.id)){
        const permissionsChanged=String(user.role_id)!==String(fresh.role_id)
          ||String(user.level)!==String(fresh.level)
          ||String(user.is_admin)!==String(fresh.is_admin)
          ||String(user.role_title)!==String(fresh.role_title);
        if(permissionsChanged){
          await invalidateAppItems(user.id);
          await clearUserScopedApiCache();await clearAppConfigCache();
          if(!alive)return;
          await clearAccessCache();
          if(!alive)return;
          setUser(fresh);
        }
        if(permissionsChanged || String(user.security_exempt)!==String(fresh.security_exempt)){
          applySecurityExemption(fresh);
          if(!permissionsChanged && alive)setUser(fresh);
        }
        // A successful session check renews the verified offline snapshot even
        // when role and security flags are unchanged.
        if(alive)await saveVerifiedUser(fresh);
      }
      if(alive)setOfflineSession(false);
      if(alive)loadMobileBootstrap(user.id).then(boot=>{if(alive)applyBootstrapConfig(boot.app_config);}).catch(()=>{});
    }catch(_){
      // Network and server failures are NOT revocation.
      // The API renew handler is the only source of confirmed revocation.
    }
  };
  const sub=AppState.addEventListener('change',state=>{if(state==='active')validate().catch(()=>{})});
  const interval=setInterval(()=>{validate().catch(()=>{})},15*60*1000);
  validate().catch(()=>{});
  return()=>{alive=false;clearInterval(interval);sub.remove()};
},[user?.id]);
async function login(username,password,remember){const device_id=await getDeviceId();const d=await loginRequest({username,password,device_id,device_type:'android',device_model:getDeviceModel()});await resetAccountCaches(d.user?.id);await setTokens(d.access,d.refresh);await SecureStore.setItemAsync('remember','1');const normalized=normalizeUser(d.user);applySecurityExemption(normalized);setUser(normalized);setOfflineSession(false);await saveVerifiedUser(normalized);beginActivity();return d.user;}async function loginOtpRequest(mobile){await requestLoginOtp(mobile)}async function loginOtpVerify(mobile,code){const device_id=await getDeviceId();const d=await verifyLoginOtp({mobile,code,device_id,device_type:'android',device_model:getDeviceModel()});await resetAccountCaches(d.user?.id);await setTokens(d.access,d.refresh);await SecureStore.setItemAsync('remember','1');const normalized=normalizeUser(d.user);applySecurityExemption(normalized);setUser(normalized);setOfflineSession(false);await saveVerifiedUser(normalized);beginActivity();return d.user;}
async function appLoginConfig(){return getAppLoginConfig()}
async function appLoginOtpRequest(username){return requestAppLoginOtp(username,await getDeviceId())}
async function appLoginOtpVerify(username,code){const device_id=await getDeviceId();const d=await verifyAppLoginOtp({username,code,device_id,device_type:'android',device_model:getDeviceModel()});await resetAccountCaches(d.user?.id);await setTokens(d.access,d.refresh);await SecureStore.setItemAsync('remember','1');const normalized=normalizeUser(d.user);applySecurityExemption(normalized);setUser(normalized);setOfflineSession(false);await saveVerifiedUser(normalized);beginActivity();return d.user;}async function logout(){
  // Local sign-out must succeed even if the API is temporarily unavailable.
  // Never queue a delayed logout request: it could revoke a newer session.
  try{await request('/auth/logout',{method:'POST',queueIfOffline:false,forceNetwork:true,timeoutMs:7000,noStore:true})}catch(e){if(e?.status===403 && /خروج از حساب کاربری|سقف مجاز|سقف خروج/.test(String(e?.message||'')))throw e;console.warn('Remote logout unavailable; clearing local session:',e?.message||e)}
  try{sendTelemetry('session_end');stopTelemetry();stopVpnMonitor();stopHealthMonitor();stopNotifyPolling()}catch{}
  try{await stopTracking()}catch{}
  await stopSmartPresence().catch(()=>{});
  setSecurityExempt(false);
  try{await clearTokens()}finally{
    await clearAppConfigCache();
    await clearVerifiedUser().catch(()=>{});
    if(user?.id)await clearSearchCache(user.id).catch(()=>{});
    await unregisterBackgroundQueue().catch(()=>{});
    await clearAccessCache().catch(()=>{});
    await clearSchoolServiceCache().catch(()=>{});
    if(user?.id)await invalidateAppItems(user.id).catch(()=>{});
    await SecureStore.setItemAsync('remember','0').catch(()=>{});
    setUser(null);setOfflineSession(false);
  }
}async function refreshUser(){try{const me=await request('/auth/me');const normalized=normalizeUser(me.user);if(user?.id===normalized?.id && (String(user.role_id)!==String(normalized.role_id)||String(user.level)!==String(normalized.level))){await invalidateAppItems(normalized.id);await clearUserScopedApiCache();await clearSearchCache(normalized.id);}applySecurityExemption(normalized);setUser(normalized);setOfflineSession(false);await saveVerifiedUser(normalized);return normalized}catch{return null}}return <AuthCtx.Provider value={{user,loading,offlineSession,login,loginOtpRequest,loginOtpVerify,appLoginConfig,appLoginOtpRequest,appLoginOtpVerify,logout,refreshUser}}>{children}</AuthCtx.Provider>;}
