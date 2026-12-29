import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import Constants from 'expo-constants';
import { AppState } from 'react-native';
import { postOrQueue, cachedValue } from './api';
import { isSecurityExempt } from './device';
import { FEATURES } from './config';
import { isInShift } from './shiftCheck';
import { requestBackgroundLocationCompat } from './androidCompat';
import { runWorkWatchdog } from './workWatchdog';
import {runOfflineQueueSync} from './offlineBootstrap';
import AsyncStorage from '@react-native-async-storage/async-storage';
export const BG_TASK='taxi-bg-location';
export async function getAccuratePosition({samples=2,timeoutMs=7000,desiredAccuracy=20,maxAccuracy=80}={}){let best=null;for(let i=0;i<samples;i++){try{const p=await Promise.race([Location.getCurrentPositionAsync({accuracy:Location.Accuracy.High,mayShowUserSettingsDialog:!isSecurityExempt()}),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),timeoutMs))]);if(p?.coords){const a=p.coords.accuracy??9999;if(!best||a<(best.coords.accuracy??9999))best=p;if(a<=desiredAccuracy)break;}}catch{}}const a=best?.coords?.accuracy??9999;return best&&a<=maxAccuracy?best:null;}
export async function getFastPosition({maxAgeMs=30000,timeoutMs=5000,maxAccuracy=100}={}){try{const last=await Location.getLastKnownPositionAsync({maxAge:maxAgeMs,requiredAccuracy:maxAccuracy});if(last?.coords){Location.getCurrentPositionAsync({accuracy:Location.Accuracy.High,mayShowUserSettingsDialog:!isSecurityExempt()}).catch(()=>{});return last;}}catch{}try{const p=await Promise.race([Location.getCurrentPositionAsync({accuracy:Location.Accuracy.Balanced,mayShowUserSettingsDialog:!isSecurityExempt()}),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),timeoutMs))]);const a=p?.coords?.accuracy??9999;if(p?.coords&&a<=maxAccuracy)return p;}catch{}return null;}
export async function getGsmPosition({timeoutMs=5000,maxAccuracy=100}={}){try{const p=await Promise.race([Location.getCurrentPositionAsync({accuracy:Location.Accuracy.Lowest}),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),timeoutMs))]);const a=p?.coords?.accuracy??9999;if(p?.coords&&a<=maxAccuracy)return{coords:p.coords,timestamp:p.timestamp,viaGsm:true};}catch{}return null;}
export async function getTrackingPosition(){const providers=await Location.getProviderStatusAsync().catch(()=>null);const gpsOff=providers?.gpsAvailable===false;const fast=gpsOff?null:await getFastPosition();if(fast?.coords)return{lat:fast.coords.latitude,lng:fast.coords.longitude,acc:fast.coords.accuracy,viaGsm:(fast.coords.accuracy??0)>80,ts:fast.timestamp};const gps=gpsOff?null:await getAccuratePosition({samples:1,timeoutMs:7000,desiredAccuracy:25,maxAccuracy:100});if(gps?.coords)return{lat:gps.coords.latitude,lng:gps.coords.longitude,acc:gps.coords.accuracy,viaGsm:false,ts:gps.timestamp};const gsm=await getGsmPosition({timeoutMs:5000,maxAccuracy:1000});if(gsm?.coords)return{lat:gsm.coords.latitude,lng:gsm.coords.longitude,acc:gsm.coords.accuracy,viaGsm:true,ts:gsm.timestamp};return null;}
const IS_EXPO_GO=Constants.appOwnership==='expo'||Constants.executionEnvironment==='storeClient';
const DEFAULT_LOCATION_INTERVAL_MS=10*60*1000;
const MIN_LOCATION_INTERVAL_MS=60*1000;
const MAX_LOCATION_INTERVAL_MS=15*60*1000;
async function locationIntervalMs(){
  try{
    const config=await cachedValue('/my/app-config');
    const seconds=Number(config?.location_interval_sec);
    if(Number.isFinite(seconds)&&seconds>0)return Math.max(MIN_LOCATION_INTERVAL_MS,Math.min(MAX_LOCATION_INTERVAL_MS,seconds*1000));
  }catch{}
  return DEFAULT_LOCATION_INTERVAL_MS;
}
let locationSendPromise=null,trackingStartPromise=null,foregroundTimer=null;
const LOCATION_SENT_KEY='khatyar:last-location-v3';
export async function sendLocationSample(sample){
  if(locationSendPromise)return locationSendPromise;
  locationSendPromise=(async()=>{
    const {readVerifiedUser}=require('./offlineSession');
    const owner=await readVerifiedUser();if(!owner?.id)return;
    const key=LOCATION_SENT_KEY+':'+owner.id;
    const now=Date.now(),last=Number(await AsyncStorage.getItem(key)||0);
    const intervalMs=await locationIntervalMs();
    if(last&&now-last<intervalMs)return;
    if(!await isInShift().catch(()=>false))return;
    const p=sample||await getTrackingPosition();if(!p)return;
    if((await readVerifiedUser())?.id!==owner.id)return;
    await postOrQueue('/locations',{pings:[{lat:p.lat,lng:p.lng,captured_at:new Date(p.ts||Date.now()).toISOString(),accuracy:p.acc,via_gsm:!!p.viaGsm,provider:p.viaGsm?'network':'gps',mocked:!!p.mocked}]});
    await AsyncStorage.setItem(key,String(now));
  })();
  try{return await locationSendPromise;}finally{locationSendPromise=null;}
}
try{TaskManager.defineTask(BG_TASK,async({data,error})=>{
  // Keep the existing location/watchdog path independent of queue upload latency.
  try{
    if(error||!data?.locations?.length)return;
    await runWorkWatchdog({source:'location_task_watchdog'}).catch(()=>{});
    const l=data.locations[data.locations.length-1],acc=l.coords.accuracy;
    const providers=await Location.getProviderStatusAsync().catch(()=>null);
    const viaGsm=providers?.gpsAvailable===false||(acc??0)>80;
    await sendLocationSample({lat:l.coords.latitude,lng:l.coords.longitude,acc,ts:l.timestamp,viaGsm,mocked:!!(l.mocked||l.coords.mocked)}).catch(()=>{});
  }finally{
    // Even absent coordinates or off-shift, attempt the independent queue.
    await runOfflineQueueSync({allowBackground:true});
  }
});}catch{}
export async function startTracking(){
  if(trackingStartPromise)return trackingStartPromise;
  trackingStartPromise=(async()=>{
    const fg=await Location.requestForegroundPermissionsAsync().catch(()=>null);
    if(!fg?.granted)return;
    if(foregroundTimer){clearInterval(foregroundTimer);foregroundTimer=null;}
    if(FEATURES.bgTracking&&!IS_EXPO_GO){
      const bg=await requestBackgroundLocationCompat(Location).catch(()=>null);
      if(bg?.granted){
        const running=await Location.hasStartedLocationUpdatesAsync(BG_TASK).catch(()=>false);
        if(running)await Location.stopLocationUpdatesAsync(BG_TASK).catch(()=>{});
        try{
          const intervalMs=await locationIntervalMs();
          await Location.startLocationUpdatesAsync(BG_TASK,{accuracy:Location.Accuracy.High,timeInterval:intervalMs,distanceInterval:0,pausesUpdatesAutomatically:false,activityType:Location.ActivityType.AutomotiveNavigation,showsBackgroundLocationIndicator:true,foregroundService:{notificationTitle:'خطیار',notificationBody:'خطیار در پس زمینه در حال اجرا و متصل است',notificationColor:'#0d7a5f',killServiceOnDestroy:false}});
          return;
        }catch{}
      }
    }
    const tick=()=>{if(AppState.currentState==='active')sendLocationSample().catch(()=>{});};
    const intervalMs=await locationIntervalMs();
    tick();foregroundTimer=setInterval(tick,intervalMs);
  })();
  try{return await trackingStartPromise;}finally{trackingStartPromise=null;}
}
export async function isTrackingActive(){return !!foregroundTimer||(!IS_EXPO_GO&&await Location.hasStartedLocationUpdatesAsync(BG_TASK).catch(()=>false));}
export async function stopTracking(){
  if(foregroundTimer){clearInterval(foregroundTimer);foregroundTimer=null;}
  if(!IS_EXPO_GO&&await Location.hasStartedLocationUpdatesAsync(BG_TASK).catch(()=>false))await Location.stopLocationUpdatesAsync(BG_TASK).catch(()=>{});
}
