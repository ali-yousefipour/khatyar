import NetInfo from '@react-native-community/netinfo';
import { AppState } from 'react-native';
import {getRadioConfig} from './radioConfig';
import {isTelemetryProtectedWindow} from './telemetryAggregation';

// Shared coordinator for foreground, network changes, location callbacks and
// OS-scheduled headless work. Never start overlapping drains or bypass backoff.
let started=false;
let running=null;
let lastAttemptAt=0;
let retryAfter=0;
let failures=0;
const INTERVAL_MS=60*1000;
const QUIET_MS=20*1000;
const MAX_BACKOFF_MS=5*60*1000;

export function runOfflineQueueSync({allowBackground=false,headless=false}={}){
  if(!allowBackground&&AppState.currentState!=='active')return Promise.resolve(0);
  if(running)return running;
  const now=Date.now();
  if(now<retryAfter||(lastAttemptAt&&now-lastAttemptAt<QUIET_MS))return Promise.resolve(0);
  running=(async()=>{
    const config=await getRadioConfig();
    const protectedWindow=isTelemetryProtectedWindow(config,Date.now());
    // Inside attendance windows, replay only direct attendance and essential
    // security evidence. Deferrable business writes and generic retries wait.
    const paths=protectedWindow?['/my/checkin','/my/checkout','/my/presence-check','/attendance','/attendance/exit','/activity/telemetry']:null;
    // Lazy imports avoid config -> API -> config cycles, including headless startup.
    const {readVerifiedUser}=await import('./offlineSession');
    const owner=await readVerifiedUser();
    if(!owner?.id)return 0;
    const {pending}=await import('./offline');
    const rows=await pending();
    if(!rows.some(item=>String(item.owner_user_id)===String(owner.id)&&item.delivery_status!=='rejected'))return 0;
    // Internet reachability probes can be wrong while the API is reachable.
    // A definite lack of network connectivity is the only negative gate.
    const network=await NetInfo.fetch().catch(()=>null);
    if(network?.isConnected===false)return 0;
    const {prepareQueueSession,flushQueuedRequests,cachedValue,setImageTransportConfig}=await import('./api');
    if(!await prepareQueueSession(owner.id))return 0;
    lastAttemptAt=Date.now();
    // Use the previously cached server policy in a cold headless runtime,
    // without adding a config request to the server.
    const policy=await cachedValue('/my/app-config');
    if(policy)setImageTransportConfig(policy);
    if(!await prepareQueueSession(owner.id))return 0;
    const count=await flushQueuedRequests({expectedOwnerId:owner.id,paths,maxStartWindowMs:headless||AppState.currentState!=='active'?120000:0});
    failures=0;retryAfter=0;
    return count;
  })().catch(()=>{
    failures++;
    retryAfter=Date.now()+Math.min(MAX_BACKOFF_MS,QUIET_MS*Math.pow(2,Math.min(4,failures-1)));
    return 0;
  }).finally(()=>{running=null;});
  return running;
}

export function startOfflineQueueSync(){
  if(started)return;
  started=true;
  const awake=()=>['active','background','inactive'].includes(AppState.currentState);
  const flush=()=>{if(awake())return runOfflineQueueSync({allowBackground:true});};
  // Opportunistic execution while the JS runtime is awake. The Android
  // WorkManager task provides the independent fallback when timers suspend.
  setTimeout(()=>{flush();},8000);
  NetInfo.addEventListener(state=>{if(state?.isConnected===true)flush();});
  AppState.addEventListener('change',state=>{
    if(['active','background'].includes(state))runOfflineQueueSync({allowBackground:true});
  });
  setInterval(()=>{flush();},INTERVAL_MS);
}
