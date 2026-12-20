import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import {ensurePresenceChannel,PRESENCE_ALARM_CHANNEL} from './notify';
import {tehranGregorianParts,g2j} from './jdate';

export const PRESENCE_LOCAL_SCHEDULE_KEY = 'presence_local_schedule_v2';
const MODE_KEY = 'presence_daily_policy_v2';
const POLICY_REFRESH_MS=60*1000;
const MAX_RANDOM_PER_SESSION = 6;
const BLOCK_MS = 4 * 60 * 60 * 1000;
const DEFAULT_WINDOW_MINUTES = 3;
const policyDay = () => { const p=tehranGregorianParts(new Date()); return p?`${p.year}-${String(p.month).padStart(2,'0')}-${String(p.day).padStart(2,'0')}`:new Date().toISOString().slice(0,10); };
const FIXED_KEY='presence_fixed_notifications_v1';
async function scheduleFixedAlerts(policy){
  let existing=null;
  try{existing=JSON.parse(await AsyncStorage.getItem(FIXED_KEY)||'null')}catch{}
  if(!policy?.enabled||!policy?.assigned||policy?.random_enabled||!policy?.slots?.length){
    for(const item of existing?.items||[])if(item.notification_id)
      await Notifications.cancelScheduledNotificationAsync(item.notification_id).catch(()=>{});
    await AsyncStorage.removeItem(FIXED_KEY).catch(()=>{});
    return;
  }
  if(existing?.version===3&&existing?.user_id===policy.user_id&&existing?.day===policy.day&&existing?.window_minutes===policy.window_minutes&&JSON.stringify(existing?.slots)===JSON.stringify(policy.slots))return;
  for(const item of existing?.items||[])if(item.notification_id)await Notifications.cancelScheduledNotificationAsync(item.notification_id).catch(()=>{});
  await ensurePresenceChannel();
  const items=[];
  for(const slot of policy.slots){
    if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(slot)))continue;
    const ts=Date.parse(policy.day+'T'+slot+':00+03:30');
    if(!Number.isFinite(ts)||ts<=Date.now())continue;
    try{
      const notification_id=await Notifications.scheduleNotificationAsync({
        content:{title:'صحت‌سنجی حضور',body:'زمان ثبت سلفی و تصویر ایستگاه فرا رسیده است.',sound:'presence_validation_alert.mp3',channelId:PRESENCE_ALARM_CHANNEL,priority:Notifications.AndroidNotificationPriority.MAX,
          data:{type:'presence_check',owner_user_id:policy.user_id,slot,request_id:policy.day+'_'+slot,ts:Math.floor(ts/1000),window_minutes:policy.window_minutes}},
        trigger:{type:Notifications.SchedulableTriggerInputTypes.DATE,date:new Date(ts)}
      });
      items.push({slot,notification_id});
      await AsyncStorage.setItem('presence_user:'+policy.user_id+':presence_notified:'+policy.day+':'+slot,'1');
    }catch{}
  }
  await AsyncStorage.setItem(FIXED_KEY,JSON.stringify({version:3,user_id:policy.user_id,day:policy.day,window_minutes:policy.window_minutes,slots:policy.slots,items}));
}
export async function cachedPresencePolicy(userId) {
  try { const p=JSON.parse(await AsyncStorage.getItem(MODE_KEY)||'null'); return Number(p?.user_id)===Number(userId)?p:null; } catch { return null; }
}
export async function storePresencePolicy(userId,config) {
  const policy={user_id:Number(userId),day:policyDay(),saved_at:Date.now(),enabled:!!config.enabled,required:!!config.required,assigned:config.assigned===undefined?!!config.required:!!config.assigned,random_enabled:!!config.random_enabled||!!config.smart_enabled,smart_enabled:!!config.smart_enabled,smart_idle_minutes:Math.max(10,Math.min(180,Number(config.smart_idle_minutes)||30)),checks_per_shift:Number.isInteger(config.checks_per_shift)?Math.max(0,Math.min(24,config.checks_per_shift)):MAX_RANDOM_PER_SESSION,slots:Array.isArray(config.slots)?config.slots:[],window_minutes:Number(config.window_minutes||3),alarm:config.alarm!==false,immediate_requests:[]};
  await AsyncStorage.setItem(MODE_KEY,JSON.stringify(policy));
  await scheduleFixedAlerts(policy).catch(()=>{});
  return policy;
}
export async function currentPresencePolicy(userId,request) {
  const cached=await cachedPresencePolicy(userId);
  if(cached?.day===policyDay()&&!cached.stale&&Date.now()-Number(cached.saved_at||0)<POLICY_REFRESH_MS){await scheduleFixedAlerts(cached).catch(()=>{});return cached;}
  try {
    const remote=await request('/my/presence-config',{auth:true,noStore:true,timeoutMs:8000});
    if(!remote?.enabled||!remote?.assigned||!remote?.random_enabled)
      await suspendLocalRandomSchedule().catch(()=>{});
    const stored=await storePresencePolicy(userId,remote);
    return {...stored,immediate_requests:Array.isArray(remote?.immediate_requests)?remote.immediate_requests:[]};
  }
  catch {
    if(cached?.day!==policyDay()&&cached){
      const fallback={...cached,day:policyDay(),stale:true};
      await AsyncStorage.setItem(MODE_KEY,JSON.stringify(fallback)).catch(()=>{});
      await scheduleFixedAlerts(fallback).catch(()=>{});
      return fallback;
    }
    return cached;
  }
}
function checkInTimestamp(value) {
  if(!value)return NaN;
  if(typeof value==='number')return value;
  const str=String(value);
  const parsed=Date.parse(str.includes('T')?str:str.replace(' ','T')+'+03:30');
  return parsed;
}
export async function localAttendanceSession(userId) {
  try {
    const open=JSON.parse(await AsyncStorage.getItem('attendance_local_open_v1')||'null');
    if(!open?.check_in||open?.check_out)return null;
    if(Number(open.owner_user_id||0)!==Number(userId))return null;
    const start=checkInTimestamp(open.check_in);
    return Number.isFinite(start)?{user_id:Number(userId),attendance_id:String(open.id||''),start,shift_end_ms:Number(open.shift_end_ms||0)}:null;
  }catch{return null;}
}
// Use the already cached shift schedule: no server-generated random slots.
function dutyTimeMinutes(raw){
  if(typeof raw==='number')return raw>=0&&raw<1440?raw:null;
  const m=String(raw||'').match(/^(\d{1,2}):(\d{2})/);
  if(!m)return null;
  const minutes=Number(m[1])*60+Number(m[2]);
  return minutes>=0&&minutes<1440?minutes:null;
}
async function cachedDutyWindow(open){
  try{
    const raw=await AsyncStorage.getItem('cache:/my/shift-schedule?scope=current-month');
    const parsed=JSON.parse(raw||'null');
    const schedule=parsed?.data||parsed;
    const days=Array.isArray(schedule?.days)?schedule.days:[];
    if(!days.length)return null;
    const dayString=epoch=>{
      const parts=tehranGregorianParts(new Date(epoch));
      return parts?parts.year+'-'+String(parts.month).padStart(2,'0')+'-'+String(parts.day).padStart(2,'0'):null;
    };
    const today=dayString(open.start);
    const yesterday=dayString(open.start-86400000);
    const jalaliDate=epoch=>{
      const p=tehranGregorianParts(new Date(epoch));
      if(!p)return null;
      const [y,m,d]=g2j(p.year,p.month,p.day);
      return y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');
    };
    const todayJ=jalaliDate(open.start),yesterdayJ=jalaliDate(open.start-86400000);
    const candidates=days.filter(day=>day?.is_today||day?.is_yesterday||
      [today,yesterday,todayJ,yesterdayJ].includes(String(day?.date||'').replace(/\//g,'-').slice(0,10)));
    // Night shifts starting before midnight may belong to yesterday, even
    // though the phone's current calendar day has already changed.
    for(const day of candidates){
      if(day?.is_off)continue;
      const rawDate=String(day?.date||'').replace(/\//g,'-').slice(0,10);
      const dutyDate=[yesterday,yesterdayJ].includes(rawDate)||day.is_yesterday?yesterday:today;
      if(!dutyDate)continue;
      let segments=day.segments??day.day_config?.segments??day.shift_segments;
      if(typeof segments==='string')segments=JSON.parse(segments);
      if(!Array.isArray(segments)||!segments.length)continue;
      const intervals=[];
      const base=Date.parse(dutyDate+'T00:00:00+03:30');
      for(const segment of segments){
        const item=Array.isArray(segment)?{start:segment[0],end:segment[1]}:segment;
        const from=dutyTimeMinutes(item?.start??item?.s??item?.from??item?.start_time??item?.in);
        const to=dutyTimeMinutes(item?.end??item?.e??item?.to??item?.end_time??item?.out);
        if(from===null||to===null)continue;
        const start=base+from*60000;
        let end=base+to*60000;
        if(end<=start)end+=86400000;
        intervals.push({start,end});
      }
      if(!intervals.length)continue;
      const earliestStart=Math.min(...intervals.map(x=>x.start));
      const latestEnd=Math.max(...intervals.map(x=>x.end));
      // Do not accidentally use tonight's shift for a check-in in the
      // early morning that actually belongs to the preceding night.
      if(earliestStart>open.start+3600000||latestEnd<=open.start)continue;
      return intervals.filter(x=>x.end>open.start)
        .map(x=>({start:Math.max(open.start,x.start),end:x.end}))
        .sort((a,b)=>a.start-b.start);
    }
    return null;
  }catch{return null;}
}

async function installLocalAlerts(schedule) {
  if(schedule?.smart_mode||!schedule?.items?.length)return;
  await ensurePresenceChannel();
  const now=Date.now();
  for(const item of schedule.items) {
    if(item.notification_id||item.ts*1000<=now+1000||item.ts*1000>now+24*60*60*1000)continue;
    try {
      const identifier=await Notifications.scheduleNotificationAsync({
        content:{title:'صحت‌سنجی حضور',body:'لطفاً عکس سلفی و تصویر ایستگاه را ثبت کنید.',sound:'presence_validation_alert.mp3',channelId:PRESENCE_ALARM_CHANNEL,priority:Notifications.AndroidNotificationPriority.MAX,data:{type:'presence_check',owner_user_id:schedule.user_id,random:true,local:true,slot:item.slot,request_id:item.request_id,ts:item.ts,window_minutes:item.window_minutes}},
        trigger:{type:Notifications.SchedulableTriggerInputTypes.DATE,date:new Date(item.ts*1000)}
      });
      item.notification_id=identifier;
      await AsyncStorage.setItem('presence_user:'+schedule.user_id+':presence_random_notified:'+item.request_id,'1');
    }catch{}
  }
}
export async function ensureLocalRandomSchedule(userId,open,windowMinutes=DEFAULT_WINDOW_MINUTES,checksPerShift=MAX_RANDOM_PER_SESSION,smartMode=false) {
  if(!open?.start||!Number.isFinite(open.start))return null;
  const targetCount=Number.isInteger(checksPerShift)?Math.max(0,Math.min(24,checksPerShift)):MAX_RANDOM_PER_SESSION;
  let existing=null;
  try{existing=JSON.parse(await AsyncStorage.getItem(PRESENCE_LOCAL_SCHEDULE_KEY)||'null')}catch{}
  // The clock-in epoch (not the temporary/server database ID) survives offline sync.
  const id=String(Math.floor(open.start/1000));
  const sameSession=Number(existing?.user_id)===Number(userId)&&existing?.attendance_id===id;
  if(sameSession&&Array.isArray(existing?.items)&&(existing.target_count??MAX_RANDOM_PER_SESSION)===targetCount&&existing.notification_channel_version===4&&!(smartMode&&targetCount>0&&existing.items.length===0)){
    const nextWindow=Math.min(10,Math.max(3,Number(windowMinutes)||DEFAULT_WINDOW_MINUTES));
    if(!existing.suspended&&!!existing.smart_mode===!!smartMode&&existing.notification_channel_version===4&&existing.items.every(item=>item.window_minutes===nextWindow)&&(!smartMode||targetCount===0||existing.items.length)){
      if(existing.items.some(item=>!item.notification_id&&item.ts*1000>Date.now()+1000)){await installLocalAlerts(existing);await AsyncStorage.setItem(PRESENCE_LOCAL_SCHEDULE_KEY,JSON.stringify(existing));}
      return existing;
    }
    // Switching mode cancels Expo alarms: Android native owns smart alerts.
    existing.smart_mode=!!smartMode;
    for(const item of existing.items)if(item.ts*1000>Date.now())item.window_minutes=nextWindow;
    // Refresh pending notifications when the channel or policy window changes.
    for(const item of existing.items)if(item.notification_id){await Notifications.cancelScheduledNotificationAsync(item.notification_id).catch(()=>{});delete item.notification_id;}
    await installLocalAlerts(existing);
    existing.notification_channel_version=4;
    existing.suspended=false;
    await AsyncStorage.setItem(PRESENCE_LOCAL_SCHEDULE_KEY,JSON.stringify(existing));
    return existing;
  }
  if(existing?.items?.length)for(const item of existing.items)if(item.notification_id)await Notifications.cancelScheduledNotificationAsync(item.notification_id).catch(()=>{});
  // Policy changes replace only future alerts; elapsed challenges keep their IDs.
  const past=sameSession?(existing.items||[]).filter(item=>item.ts*1000<=Date.now()):[];
  const dutyEnd=Number(open.shift_end_ms||open.end||0);
  const validEnd=Number.isFinite(dutyEnd)&&dutyEnd>open.start&&dutyEnd<=open.start+86400000;
  const intervals=await cachedDutyWindow(open)||(
    validEnd?[{start:open.start,end:dutyEnd}]:null
  );
  // Never fabricate an eight-hour shift when duty data are unavailable.
  if(!intervals&&!smartMode)return null;
  const window=Math.min(10,Math.max(3,Number(windowMinutes)||DEFAULT_WINDOW_MINUTES));
  const margin=Math.max(60000,window*60000);
  const earliest=Math.max(open.start+margin,Date.now()+30000);
  const available=(intervals||[]).map(x=>({start:Math.max(x.start,earliest),end:x.end-margin}))
    .filter(x=>x.end>x.start);
  const span=available.reduce((total,x)=>total+x.end-x.start,0);
  const remaining=Math.max(0,targetCount-past.length);
  const pendingCount=Math.min(remaining,Math.floor(span/(window*60000)));
  const items=[...past];
  const phase=.12+Math.random()*.72;
  for(let i=0;i<pendingCount;i++){
    // Stratify across actual working minutes, excluding split-shift breaks.
    let offset=span*(i+phase)/pendingCount;
    let at=available[available.length-1].start;
    for(const interval of available){
      const width=interval.end-interval.start;
      if(offset<=width){at=interval.start+offset;break;}
      offset-=width;
    }
    const ts=Math.floor(at/1000);
    items.push({ts,slot:new Date(at).toLocaleTimeString('en-GB',{timeZone:'Asia/Tehran',hour:'2-digit',minute:'2-digit'}),request_id:'local_'+Number(userId)+'_'+id+'_'+ts,window_minutes:window});
  }
  const schedule={user_id:Number(userId),attendance_id:id,target_count:targetCount,start:open.start,shift_end_ms:intervals?.length?Math.max(...intervals.map(x=>x.end)):0,items,created_at:Date.now(),notification_channel_version:4,smart_mode:!!smartMode};
  await installLocalAlerts(schedule);
  await AsyncStorage.setItem(PRESENCE_LOCAL_SCHEDULE_KEY,JSON.stringify(schedule));
  return schedule;
}
export async function clearFixedPresenceNotifications(expectedUserId=0) {
  let existing=null;
  try{existing=JSON.parse(await AsyncStorage.getItem(FIXED_KEY)||'null')}catch{}
  if(expectedUserId&&Number(existing?.user_id||0)!==Number(expectedUserId))return;
  await scheduleFixedAlerts({enabled:false,assigned:false,random_enabled:false,slots:[]});
}
export async function suspendLocalRandomSchedule(expectedUserId=0) {
  let existing=null;
  try{existing=JSON.parse(await AsyncStorage.getItem(PRESENCE_LOCAL_SCHEDULE_KEY)||'null')}catch{}
  if(!existing?.items?.length)return;
  if(expectedUserId&&Number(existing.user_id||0)!==Number(expectedUserId))return;
  for(const item of existing.items)if(item.notification_id){
    await Notifications.cancelScheduledNotificationAsync(item.notification_id).catch(()=>{});
    delete item.notification_id;
  }
  existing.suspended=true;
  await AsyncStorage.setItem(PRESENCE_LOCAL_SCHEDULE_KEY,JSON.stringify(existing));
}
export async function clearLocalRandomSchedule() {
  const raw=await AsyncStorage.getItem(PRESENCE_LOCAL_SCHEDULE_KEY);
  if(raw){try{for(const item of JSON.parse(raw)?.items||[])if(item.notification_id)await Notifications.cancelScheduledNotificationAsync(item.notification_id).catch(()=>{})}catch{}}
  await AsyncStorage.removeItem(PRESENCE_LOCAL_SCHEDULE_KEY);
}
export async function localPresenceCompletions(userId=0) {
  let stored={};
  try{stored=JSON.parse(await AsyncStorage.getItem('presence_local_completions_v1')||'{}')}catch{return {}}
  if(!stored||typeof stored!=='object'||Array.isArray(stored))return {};
  if(!Number(userId))return stored;
  const uid=Number(userId),prefix='user:'+uid+':',owned={};
  for(const [key,item] of Object.entries(stored)){
    if(Number(item?.user_id||0)!==uid)continue;
    if(!key.startsWith('user:'))owned[key]=item; // Legacy single-user records
  }
  for(const [key,item] of Object.entries(stored)){
    if(key.startsWith(prefix)&&Number(item?.user_id||0)===uid)
      owned[key.slice(prefix.length)]=item;
  }
  return owned;
}
export async function markLocalPresenceCompleted(requestId,state='done',metadata={}) {
  const all=await localPresenceCompletions(),uid=Number(metadata?.user_id||0);
  const key=uid>0?'user:'+uid+':'+String(requestId):String(requestId);
  const now=Date.now();
  all[key]={...metadata,status:state,time:now};
  // Completed records older than three months are backed by the server. Never
  // prune queued/failed evidence that still requires offline synchronization.
  for(const [id,item] of Object.entries(all)){
    if(item?.status==='done'&&Number(item.time||0)<now-90*86400000)delete all[id];
  }
  await AsyncStorage.setItem('presence_local_completions_v1',JSON.stringify(all));
}
