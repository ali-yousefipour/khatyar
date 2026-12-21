import { NativeModules, Platform, AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { localPresenceCompletions, cachedPresencePolicy, localAttendanceSession, ensureLocalRandomSchedule, PRESENCE_LOCAL_SCHEDULE_KEY } from './presenceLocalSchedule';

// No network request is performed by this module. Native Android owns the clock,
// location/provider monitoring, quota and local alerts while JS is suspended.
const native=()=>Platform.OS==='android'?NativeModules.KhatyarRadio:null;
let serial=Promise.resolve(), signature='',configuredAt=0,lastActivityAt=0,activityOwner=0;
function run(fn){const next=serial.catch(()=>{}).then(fn);serial=next;return next;}
function decode(raw){try{return typeof raw==='string'?JSON.parse(raw):raw||{};}catch{return {};}}
async function json(key){try{return decode(await AsyncStorage.getItem(key));}catch{return {};}}
function point(x){return Array.isArray(x)&&x.length>=2&&x[0]!=null&&x[1]!=null&&Number.isFinite(Number(x[0]))&&Number.isFinite(Number(x[1]))&&Math.abs(Number(x[0]))<=90&&Math.abs(Number(x[1]))<=180;}
function normalizeFence(g){
  let p=g?.polygon;if(typeof p==='string'){try{p=JSON.parse(p);}catch{p=null;}}
  if(Array.isArray(p)&&p.length>=3&&p.length<=5000&&p.every(point))return {polygon:p.map(x=>[Number(x[0]),Number(x[1])])};
  if(point([g?.center_lat,g?.center_lng])&&Number.isFinite(Number(g.radius_m))&&Number(g.radius_m)>0)
    return {center_lat:Number(g.center_lat),center_lng:Number(g.center_lng),radius_m:Number(g.radius_m)};
  return null;
}
async function fencesFor(userId){
  const cfg=await json('attendance_checkin_config_v1:'+userId);
  let lines=Array.isArray(cfg.lines)?cfg.lines:null;
  if(!lines){const meta=await json('presence_line_metadata_v1');if(Number(meta.user_id)===userId&&Array.isArray(meta.lines))lines=meta.lines;}
  const app=await json('app_config_v1');
  return {fences:(lines||[]).flatMap(l=>Array.isArray(l.geofences)?l.geofences:[]).map(normalizeFence).filter(Boolean),
    tolerance:Math.max(0,Number(app.checkin_error_radius_m)||0)};
}
async function mirror(userId,state){
  if(Number(state?.user_id)!==userId||!Array.isArray(state.items))return;
  const old=await json(PRESENCE_LOCAL_SCHEDULE_KEY);
  if(Number(old.user_id)!==userId||String(old.attendance_id)!==String(state.start_sec))return;
  const items=state.items.map(({ts,slot,request_id,window_minutes,issued,done,reason})=>({ts,slot,request_id,window_minutes,issued,done,reason}));
  if(JSON.stringify(old.items)!==JSON.stringify(items)||!old.smart_mode)
    await AsyncStorage.setItem(PRESENCE_LOCAL_SCHEDULE_KEY,JSON.stringify({...old,items,smart_mode:true}));
}
async function stopInternal(userId,preserve){
  signature='';configuredAt=0;
  const bridge=native();if(!bridge?.stopSmartPresence)return;
  const before=decode(await bridge.readSmartPresence(userId));
  if(!before.enabled&&userId!==0)return;
  const state=decode(await bridge.stopSmartPresence(userId));
  if(preserve&&userId>0)await mirror(userId,state);
}
export function stopSmartPresence(userId=0,preserve=false){return run(()=>stopInternal(Number(userId)||0,preserve)).catch(()=>{});}
export function noteSmartPresenceActivity(userId){
  const uid=Number(userId)||0,now=Date.now();
  if(!uid||!native()?.smartPresenceActivity)return;
  if(activityOwner===uid&&now>=lastActivityAt&&now-lastActivityAt<15000)return;
  activityOwner=uid;lastActivityAt=now;native().smartPresenceActivity(uid);
}
export function acknowledgeSmartPresence(userId,id,finished){try{native()?.acknowledgeSmartPresence?.(Number(userId),String(id),!!finished);}catch{}}
export function supportsSmartPresence(){return !!native()?.configureSmartPresence;}
export function syncSmartPresence(userId,policy){
  const uid=Number(userId)||0;
  return run(async()=>{
    const bridge=native();if(!uid||!bridge?.configureSmartPresence)return null;
    const open=await localAttendanceSession(uid);
    if(!open){await stopInternal(uid,false);return null;}
    const cfg=policy||await cachedPresencePolicy(uid);
    // No policy yet: do not infer permission or disable a persisted active session.
    if(!cfg)return null;
    if(!cfg.enabled||!cfg.assigned||!cfg.smart_enabled){await stopInternal(uid,true);return null;}
    if(cfg.checks_per_shift===0){await stopInternal(uid,true);return null;}
    const startSec=Math.floor(open.start/1000);
    const geo=await fencesFor(uid);
    const target=Math.max(0,Math.min(24,Number(cfg.checks_per_shift??6)));
    const window=Math.max(3,Math.min(10,Number(cfg.window_minutes)||3));
    const key=JSON.stringify([uid,startSec,target,window,cfg.smart_idle_minutes,cfg.alarm,geo]);
    let state=decode(await bridge.readSmartPresence(uid));
    if(AppState.currentState==='active'&&(!state.enabled||state.start_sec!==startSec||key!==signature||Date.now()-configuredAt>=60000)){
      // Import the native ledger before a policy change; never schedule Expo
      // notifications in parallel with native smart notifications.
      if(state.enabled&&Number(state.start_sec)===startSec&&Number(state.user_id)===uid)await mirror(uid,state);
      const schedule=await ensureLocalRandomSchedule(uid,open,window,target,true);
      const completed=await localPresenceCompletions(uid);
      const items=await Promise.all((schedule?.items||[]).map(async item=>{
        const id=item.request_id;
        if(!id||item.done||Number(item.ts)*1000>Date.now())return item;
        const prefix='presence_user:'+uid+':presence_random_';
        const closed=completed[id]||await AsyncStorage.getItem(prefix+'done:'+id)||await AsyncStorage.getItem(prefix+'expired:'+id);
        return closed?{...item,issued:true,done:true}:item;
      }));
      // Re-read local attendance immediately before handing work to native.
      if(Math.floor((await localAttendanceSession(uid))?.start/1000)!==startSec){await stopInternal(uid,false);return null;}
      state=decode(await bridge.configureSmartPresence(JSON.stringify({user_id:uid,start_sec:startSec,target_count:target,window,
        idle_minutes:Number(cfg.smart_idle_minutes)||30,alarm:cfg.alarm!==false,...geo,items})));
      signature=key;configuredAt=Date.now();
    }
    if(Number(state.user_id)!==uid||Number(state.start_sec)!==startSec||!state.enabled)return null;
    await mirror(uid,state);
    return state;
  }).catch(error=>{console.warn('Smart presence local monitor:',error?.message||String(error));return null;});
}
