import * as Location from 'expo-location';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { request, flushQueuedRequests } from './api';
import { getRadioConfig } from './radioConfig';
import { allowBillPayClick, flushDailyTelemetry, recordTelemetryTransition, isTelemetrySummaryActive } from './telemetryAggregation';

// بارگذاری امن NetInfo؛ اگر ماژول بومی نبود، اپ کرش نمی‌کند و فقط رصد اینترنت غیرفعال می‌شود
let NetInfo = null;
try { NetInfo = require('@react-native-community/netinfo').default || require('@react-native-community/netinfo'); } catch (e) { NetInfo = null; }

const TKEY = 'telemetry_queue';
let lastOnline = null;
let gpsTimer = null;
let appStateSub = null;
let netUnsubscribe = null;
let internetTimer = null;
let lastInternetOffCheckpoint = 0;
let telemetryQueueWrite = Promise.resolve();
let gpsProbeInFlight=false;
let lastNetworkKind=null;

async function checkGpsTelemetry(){
  if(gpsProbeInFlight)return;
  gpsProbeInFlight=true;
  try{
    const config=await getRadioConfig();if(!isTelemetrySummaryActive(config))return;
    const enabled=await Location.hasServicesEnabledAsync();
    await recordTelemetryTransition(enabled?'gps_on':'gps_off',new Date().toISOString());
  }catch(_){}finally{gpsProbeInFlight=false;}
}

// ارسال رویداد با زمان دقیق رخداد. اگر آفلاین بود، در صف ذخیره و بعداً با همان زمان ارسال می‌شود.
export function sendTelemetry(kind, meta) {
  const at = new Date().toISOString();
  Promise.resolve().then(async()=>{
    const config=await getRadioConfig(),aggregating=isTelemetrySummaryActive(config);
    const recorded=aggregating?await recordTelemetryTransition(kind,at).catch(()=>false):false;
    if(kind==='bill_pay_click'&&!await allowBillPayClick(meta?.bill_id,Date.parse(at)).catch(()=>true))return;
    // Lifecycle and online/offline states stay local and are sent in the daily
    // summary. Only GPS/Internet transition evidence and bill clicks still
    // need the real-time server ledger after cutover.
    if(aggregating&&recorded&&!['gps_on','gps_off','internet_on','internet_off'].includes(kind))return;
    if(aggregating&&['online','offline','heartbeat','app_foreground','app_background','session_start','session_end'].includes(kind))return;
    if(kind.startsWith('network_'))return;
    await request('/activity/telemetry', { method: 'POST', body: { kind, meta, at } }).catch(()=>{});
  }).catch(()=>{});
}

async function queueTelemetry(ev) {
  // Several GPS/Internet transitions may fail together. Serialize the
  // fallback journal so the last write cannot erase an earlier event.
  telemetryQueueWrite = telemetryQueueWrite.catch(() => {}).then(async () => {
    const raw = await AsyncStorage.getItem(TKEY);
    const q = raw ? JSON.parse(raw) : [];
    q.push(ev);
    await AsyncStorage.setItem(TKEY, JSON.stringify(q.slice(-500)));
  });
  return telemetryQueueWrite.catch(() => {});
}

// ارسال رویدادهای ذخیره‌شدهٔ آفلاین در اولین اتصال
export async function flushTelemetry() {
  try {
    await flushDailyTelemetry().catch(()=>{});
    await telemetryQueueWrite.catch(() => {});
    const raw = await AsyncStorage.getItem(TKEY);
    const q = raw ? JSON.parse(raw) : [];
    if (!q.length) return;
    const remain = [];
    for (const ev of q) {
      try { await request('/activity/telemetry', { method: 'POST', body: ev }); }
      catch { remain.push(ev); }
    }
    await AsyncStorage.setItem(TKEY, JSON.stringify(remain));
  } catch (e) {}
}

// رصد وضعیت اینترنت و ارسال online/offline هنگام تغییر
export function startTelemetry(opts = {}) {
  // Restart-safe: login/session transitions must not accumulate listeners.
  stopTelemetry();
  if(NetInfo?.addEventListener)netUnsubscribe=NetInfo.addEventListener(state=>{
    if(typeof state?.isConnected!=='boolean')return;
    const on=state.isConnected===true&&state.isInternetReachable!==false;
    if(on!==lastOnline){lastOnline=on;sendTelemetry(on?'online':'offline');}
    const generation=String(state?.details?.cellularGeneration||'').toLowerCase();
    const networkKind=on?(state.type==='wifi'?'network_wifi':state.type==='cellular'&&['3g','4g','5g'].includes(generation)?`network_${generation}`:state.type==='cellular'?'network_cellular':'network_other'):null;
    if(networkKind!==lastNetworkKind){if(lastNetworkKind)sendTelemetry(`${lastNetworkKind}_off`);lastNetworkKind=networkKind;if(networkKind)sendTelemetry(networkKind);}
  });
  appStateSub=AppState.addEventListener('change',st=>{sendTelemetry(st==='active'?'app_foreground':'app_background');if(st==='active')checkGpsTelemetry().catch(()=>{});});
  sendTelemetry('app_foreground');
  checkGpsTelemetry().catch(()=>{});
  gpsTimer=setInterval(()=>{checkGpsTelemetry().catch(()=>{});},5*60*1000);
}

export function stopTelemetry() {
  if (gpsTimer) { clearInterval(gpsTimer); gpsTimer = null; }
  if (internetTimer) { clearInterval(internetTimer); internetTimer = null; }
  try { netUnsubscribe?.(); } catch (_) {}
  netUnsubscribe = null;
  lastOnline = null;
  lastNetworkKind=null;
  gpsProbeInFlight=false;
  lastInternetOffCheckpoint = 0;
  try { if (appStateSub) { appStateSub.remove(); appStateSub = null; } } catch (e) {}
}
