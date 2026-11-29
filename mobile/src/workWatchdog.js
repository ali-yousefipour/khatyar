import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import NetInfo from '@react-native-community/netinfo';
import {isSecurityExempt} from './device';
import {getAppConfig} from './appconfig';
import {cachedValue,postOrQueue,request} from './api';
import {readVerifiedUser} from './offlineSession';
import {playSound} from './soundFx';
import {subscribeAttendanceChanges} from './attendanceState';
export const WORK_WATCHDOG_INTERVAL_MS=30*60*1000;
let inflight=null,previous=null,attendanceChanged=false;
subscribeAttendanceChanges(()=>{attendanceChanged=true;previous=null;setTimeout(()=>runWorkWatchdog({source:'attendance_change'}).catch(()=>{}),250);});
export function runWorkWatchdog({source='foreground_watchdog'}={}){
  if(inflight)return inflight;
  inflight=(async()=>{
    if(isSecurityExempt())return {checked:false,reason:'security_exempt'};
    const owner=await readVerifiedUser();if(!owner?.id)return {checked:false,reason:'inactive'};
    const key='work_watchdog_v2:'+owner.id;
    const now=Date.now();
    const last=Number(await AsyncStorage.getItem(key)||0);
    if(!attendanceChanged&&last&&now-last<WORK_WATCHDOG_INTERVAL_MS)return previous?.owner===owner.id?previous.result:{checked:false,reason:'interval'};
    attendanceChanged=false;
    let timer=null;
    try{timer=await request('/my/work-timer',{noStore:true,timeoutMs:7000});}catch{}
    const cfg=await getAppConfig(false);
    let open=!!timer?.open;
    if(!timer){
      const local=JSON.parse(await AsyncStorage.getItem('attendance_local_open_v1')||'null');
      open=!!(local?.check_in&&!local?.check_out&&Number(local.owner_user_id)===Number(owner.id));
      if(!open)open=!!(await cachedValue('/my/checkin-config'))?.open;
    }
    if(!open){const result={checked:false,reason:'inactive'};await AsyncStorage.setItem(key,String(now));previous={owner:owner.id,result};return result;}
    const gpsRequired=timer?.gps_work_required??!!cfg?.gps_work_required, internetRequired=cfg?.internet_work_required!==false;
    const [gps,net]=await Promise.all([gpsRequired?Location.hasServicesEnabledAsync().catch(()=>null):null,internetRequired?NetInfo.fetch().catch(()=>null):null]);
    if((await readVerifiedUser())?.id!==owner.id)return {checked:false,reason:'inactive'};
    const offline=typeof net?.isConnected==='boolean'?(net.isConnected===false||net.isInternetReachable===false):null;
    const at=new Date(now).toISOString();
    if(gpsRequired&&typeof gps==='boolean'){
      if(!gps)await playSound('gpsOff',{volume:1}).catch(()=>{});
      await postOrQueue('/activity/telemetry',{kind:gps?'gps_on':'gps_off',at,meta:{source,interval_minutes:30,penalty_minutes:gps?0:30,independent_of_location_tracking:true}}).catch(()=>{});
    }
    if(internetRequired&&offline!==null){
      if(offline)await playSound('internetOff',{volume:1}).catch(()=>{});
      await postOrQueue('/activity/telemetry',{kind:offline?'internet_off':'internet_on',at,meta:{source,interval_minutes:30,independent_penalty:true}}).catch(()=>{});
    }
    const result={checked:true,gpsRequired,gpsEnabled:gps,offline,penaltyMinutes:gps===false||offline===true?30:0};
    await AsyncStorage.setItem(key,String(now));previous={owner:owner.id,result};return result;
  })().finally(()=>{inflight=null;});
  return inflight;
}
