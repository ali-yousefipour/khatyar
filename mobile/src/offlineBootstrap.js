import NetInfo from '@react-native-community/netinfo';
import { AppState } from 'react-native';

// Avoid a synchronous import cycle (config -> offline -> api -> config) and
// avoid a burst of DB connections while the login/initial GETs are loading.
let started=false;
let running=false;
let lastAttemptAt=0;
let retryAfter=0;
const INTERVAL_MS=60*1000;
const QUIET_MS=20*1000;
const MAX_BACKOFF_MS=5*60*1000;

export function startOfflineQueueSync(){
  if(started)return;
  started=true;
  const flush=async()=>{
    if(running||AppState.currentState!=='active')return;
    const now=Date.now();
    if(now<retryAfter||now-lastAttemptAt<QUIET_MS)return;
    let network;
    try{network=await NetInfo.fetch();}catch{return;}
    if(network?.isConnected!==true||network?.isInternetReachable===false)return;
    running=true;
    lastAttemptAt=Date.now();
    try{
      const {flushQueuedRequests}=await import('./api');
      await flushQueuedRequests();
      retryAfter=0;
    }catch(_){
      // A transient failure must not cause every focus/network event to
      // resend the same requests simultaneously.
      retryAfter=Date.now()+Math.min(MAX_BACKOFF_MS,Math.max(QUIET_MS,(retryAfter-lastAttemptAt)*2||QUIET_MS));
    }finally{running=false;}
  };
  // Startup is deliberately deferred to avoid competing with login and the
  // first attendance screen requests. Reconnection still syncs promptly.
  setTimeout(()=>{flush().catch(()=>{});},8000);
  NetInfo.addEventListener(state=>{
    if(state?.isConnected===true&&state?.isInternetReachable!==false)
      flush().catch(()=>{});
  });
  AppState.addEventListener('change',state=>{
    if(state==='active')flush().catch(()=>{});
  });
  setInterval(()=>{flush().catch(()=>{});},INTERVAL_MS);
}
