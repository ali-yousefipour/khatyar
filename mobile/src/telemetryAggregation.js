import * as SQLite from 'expo-sqlite';
import {getRadioConfig} from './radioConfig';
import {readVerifiedUser} from './offlineSession';
import {request} from './api';
import {NativeModules} from 'react-native';
import {getDeviceId} from './device';
import * as Network from 'expo-network';
import {enabledTypes,filterSummaryPayload,kindEnabled} from './telemetrySummaryPolicy';

const DB_NAME='radio-v2-telemetry.db';
const MAX_INTERVALS_PER_DAY=256;
const MERGE_GAP_MS=60000;
let dbPromise=null;
const recoveredOwners=new Map();
const db=()=>dbPromise||(dbPromise=SQLite.openDatabaseAsync(DB_NAME).then(async d=>{
  await d.execAsync('PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; CREATE TABLE IF NOT EXISTS telemetry_state(user_id INTEGER NOT NULL,kind TEXT NOT NULL,is_on INTEGER NOT NULL,started_at_ms INTEGER NOT NULL,updated_at_ms INTEGER NOT NULL,timezone TEXT NOT NULL DEFAULT \'Asia/Tehran\',PRIMARY KEY(user_id,kind)); CREATE TABLE IF NOT EXISTS telemetry_intervals(user_id INTEGER NOT NULL,local_date TEXT NOT NULL,kind TEXT NOT NULL,started_at_ms INTEGER NOT NULL,ended_at_ms INTEGER,confidence TEXT NOT NULL DEFAULT \'observed\',timezone TEXT NOT NULL DEFAULT \'Asia/Tehran\',PRIMARY KEY(user_id,kind,started_at_ms)); CREATE INDEX IF NOT EXISTS idx_telemetry_intervals_day ON telemetry_intervals(user_id,local_date,started_at_ms); CREATE TABLE IF NOT EXISTS telemetry_transition_counts(user_id INTEGER NOT NULL,local_date TEXT NOT NULL,kind TEXT NOT NULL,transitions INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(user_id,local_date,kind)); CREATE TABLE IF NOT EXISTS telemetry_outbox(user_id INTEGER NOT NULL,local_date TEXT NOT NULL,revision INTEGER NOT NULL,payload TEXT NOT NULL,updated_at_ms INTEGER NOT NULL,uploaded_at_ms INTEGER,attempts INTEGER NOT NULL DEFAULT 0,next_attempt_ms INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(user_id,local_date));');
  const stateCols=await d.getAllAsync('PRAGMA table_info(telemetry_state)');
  if(!stateCols.some(c=>c.name==='timezone'))await d.execAsync("ALTER TABLE telemetry_state ADD COLUMN timezone TEXT NOT NULL DEFAULT 'Asia/Tehran'");
  const intervalCols=await d.getAllAsync('PRAGMA table_info(telemetry_intervals)');
  if(!intervalCols.some(c=>c.name==='confidence'))await d.execAsync("ALTER TABLE telemetry_intervals ADD COLUMN confidence TEXT NOT NULL DEFAULT 'observed'");
  if(!intervalCols.some(c=>c.name==='timezone'))await d.execAsync("ALTER TABLE telemetry_intervals ADD COLUMN timezone TEXT NOT NULL DEFAULT 'Asia/Tehran'");
  return d;
}).catch(error=>{dbPromise=null;throw error;}));
const EVENT_STATE={session_start:['session',1],session_end:['session',0],app_foreground:['app_active',1],app_background:['app_active',0],online:['internet',1],internet_on:['internet',1],offline:['internet',0],internet_off:['internet',0],network_wifi:['network_wifi',1],network_wifi_off:['network_wifi',0],network_cellular:['network_cellular',1],network_cellular_off:['network_cellular',0],network_3g:['network_3g',1],network_3g_off:['network_3g',0],network_4g:['network_4g',1],network_4g_off:['network_4g',0],network_5g:['network_5g',1],network_5g_off:['network_5g',0],network_other:['network_other',1],network_other_off:['network_other',0],gps_on:['gps',1],gps_off:['gps',0],vpn_on:['vpn',1],vpn_off:['vpn',0]};
function kindsForTypes(types){return [...new Set(Object.values(EVENT_STATE).map(state=>state[0]).filter(kind=>kindEnabled(kind,types)))];}
function localDate(ms,timezone){return new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(ms));}
function addDate(date,days){const d=new Date(`${date}T12:00:00Z`);d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);}
function isoWithOffset(ms,timezone){
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(ms));
  const v=Object.fromEntries(parts.filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));
  const utc=Date.UTC(Number(v.year),Number(v.month)-1,Number(v.day),Number(v.hour),Number(v.minute),Number(v.second));
  const offset=Math.round((utc-Math.floor(ms/1000)*1000)/60000),sign=offset>=0?'+':'-',abs=Math.abs(offset);
  return `${v.year}-${v.month}-${v.day}T${v.hour}:${v.minute}:${v.second}${sign}${String(Math.floor(abs/60)).padStart(2,'0')}:${String(abs%60).padStart(2,'0')}`;
}
function protectedWindowDelay(config,now){
  if(!config?.['protected_windows.enabled'])return 0;
  const timezone=config['protected_windows.timezone']||'Asia/Tehran';let minute;
  try{const p=new Intl.DateTimeFormat('en-US',{timeZone:timezone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(now));minute=Number(p.find(x=>x.type==='hour')?.value)*60+Number(p.find(x=>x.type==='minute')?.value);}catch{return 0;}
  for(const window of (computeProtectedWindows(config)||[])){
    const [sh,sm]=window.start.split(':').map(Number),[eh,em]=window.end.split(':').map(Number),start=sh*60+sm,end=eh*60+em;
    if((start<=end&&minute>=start&&minute<end)||(start>end&&(minute>=start||minute<end))){const mins=start<=end?end-minute:(minute>=start?1440-minute+end:end-minute);const min=Number(config['protected_windows.resume_jitter_min_sec']||30),max=Number(config['protected_windows.resume_jitter_max_sec']||60);return mins*60000+Math.floor((min+Math.random()*Math.max(0,max-min+1))*1000);}
  }
  return 0;
}
export function isTelemetryProtectedWindow(config,now=Date.now()){return protectedWindowDelay(config,now)>0;}
function validOwner(value){const n=Number(value);return Number.isSafeInteger(n)&&n>0?n:0;}
function nextLocalDayBoundary(ms,timezone){
  const date=localDate(ms,timezone);let low=ms,high=ms+36*60*60*1000;
  while(localDate(high,timezone)===date)high+=12*60*60*1000;
  while(high-low>1){const mid=Math.floor((low+high)/2);if(localDate(mid,timezone)===date)low=mid;else high=mid;}
  return high;
}
function startOfLocalDate(date,timezone){
  const guess=Date.parse(date+'T12:00:00Z');let low=guess-36*60*60*1000,high=guess+36*60*60*1000;
  while(localDate(low,timezone)>=date)low-=12*60*60*1000;
  while(localDate(high,timezone)<date)high+=12*60*60*1000;
  while(high-low>1){const mid=Math.floor((low+high)/2);if(localDate(mid,timezone)<date)low=mid;else high=mid;}
  return high;
}
export function isTelemetrySummaryActive(config,now=Date.now()){
  const value=config?.['telemetry.summary_activation_date'];
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  try{return localDate(now,config['protected_windows.timezone']||'Asia/Tehran')>=value;}catch{return false;}
}
async function ownerId(){return validOwner((await readVerifiedUser().catch(()=>null))?.id);}
async function closePrevious(d,uid,kind,previous,nextAt,timezone,mergeGapMs,confidence='observed'){
  const row=await d.getFirstAsync('SELECT local_date,started_at_ms,confidence FROM telemetry_intervals WHERE user_id=? AND kind=? AND ended_at_ms IS NULL ORDER BY started_at_ms DESC LIMIT 1',uid,kind);
  if(!row)return;
  const end=Math.max(Number(row.started_at_ms),nextAt);
  let start=Number(row.started_at_ms),firstPiece=true;
  while(start<end){
    const pieceEnd=Math.min(end,nextLocalDayBoundary(start,timezone)),date=localDate(start,timezone);
    const prior=await d.getFirstAsync('SELECT started_at_ms,ended_at_ms,confidence FROM telemetry_intervals WHERE user_id=? AND kind=? AND local_date=? AND ended_at_ms IS NOT NULL ORDER BY started_at_ms DESC LIMIT 1',uid,kind,date);
    const merge=prior&&start-Number(prior.ended_at_ms)<mergeGapMs;
    const mergedConfidence=confidence==='unknown'||row.confidence==='unknown'||prior?.confidence==='unknown'?'unknown':confidence==='estimated'||row.confidence==='estimated'||prior?.confidence==='estimated'?'estimated':'observed';
    if(firstPiece){
      if(merge){await d.runAsync('UPDATE telemetry_intervals SET ended_at_ms=?,confidence=? WHERE user_id=? AND kind=? AND started_at_ms=?',pieceEnd,mergedConfidence,uid,kind,prior.started_at_ms);await d.runAsync('DELETE FROM telemetry_intervals WHERE user_id=? AND kind=? AND started_at_ms=?',uid,kind,row.started_at_ms);}
      else await d.runAsync('UPDATE telemetry_intervals SET ended_at_ms=?,local_date=?,confidence=?,timezone=? WHERE user_id=? AND kind=? AND started_at_ms=?',pieceEnd,date,confidence,timezone,uid,kind,row.started_at_ms);
      firstPiece=false;
    }else if(merge)await d.runAsync('UPDATE telemetry_intervals SET ended_at_ms=?,confidence=? WHERE user_id=? AND kind=? AND started_at_ms=?',pieceEnd,mergedConfidence,uid,kind,prior.started_at_ms);
    else await d.runAsync('INSERT OR IGNORE INTO telemetry_intervals(user_id,local_date,kind,started_at_ms,ended_at_ms,confidence,timezone) VALUES(?,?,?,?,?,?,?)',uid,date,kind,start,pieceEnd,confidence,timezone);
    start=pieceEnd;
  }
  void previous;
}
async function recoverOwner(uid,d,timezone,mergeGapMs,at=Date.now()){
  if(recoveredOwners.get(uid)===true)return;
  let task=recoveredOwners.get(`pending:${uid}`);
  if(!task){task=d.withTransactionAsync(async()=>{const active=await d.getAllAsync('SELECT kind,is_on,started_at_ms,timezone FROM telemetry_state WHERE user_id=? AND is_on=1',uid);for(const item of active){await closePrevious(d,uid,item.kind,item,at,item.timezone||timezone,mergeGapMs,'unknown');await d.runAsync('UPDATE telemetry_state SET is_on=0,updated_at_ms=? WHERE user_id=? AND kind=?',at,uid,item.kind);}});recoveredOwners.set(`pending:${uid}`,task);}
  try{await task;recoveredOwners.delete(`pending:${uid}`);recoveredOwners.set(uid,true);}catch(error){recoveredOwners.delete(`pending:${uid}`);throw error;}
}
export async function recordTelemetryTransition(event,at=new Date().toISOString()){
  const config=await getRadioConfig();
  if(!isTelemetrySummaryActive(config))return false;
  const state=EVENT_STATE[event];if(!state)return false;
  if(!kindEnabled(state[0],enabledTypes(config)))return false;
  const uid=await ownerId();if(!uid)return false;
  const mergeGapMs=Math.max(0,Math.min(300,Number(config['telemetry.merge_gap_seconds']??MERGE_GAP_MS/1000)))*1000;
  const ms=Date.parse(at);if(!Number.isFinite(ms)||ms>Date.now()+60000||ms<Date.now()-14*86400000)return true;
  const [kind,isOn]=state,timezone=config['protected_windows.timezone']||'Asia/Tehran',date=localDate(ms,timezone),d=await db();
  await recoverOwner(uid,d,timezone,mergeGapMs,ms);
  await d.withTransactionAsync(async()=>{
    const previous=await d.getFirstAsync('SELECT is_on,started_at_ms,timezone FROM telemetry_state WHERE user_id=? AND kind=?',uid,kind);
    const sameState=previous&&Number(previous.is_on)===isOn,sameZone=previous?.timezone===timezone;
    if(sameState&&sameZone)return;
    if(previous&&Number(previous.is_on)===1)await closePrevious(d,uid,kind,previous,ms,previous.timezone||timezone,mergeGapMs);
    await d.runAsync('INSERT INTO telemetry_state(user_id,kind,is_on,started_at_ms,updated_at_ms,timezone) VALUES(?,?,?,?,?,?) ON CONFLICT(user_id,kind) DO UPDATE SET is_on=excluded.is_on,started_at_ms=excluded.started_at_ms,updated_at_ms=excluded.updated_at_ms,timezone=excluded.timezone',uid,kind,isOn,ms,ms,timezone);
    if(isOn)await d.runAsync('INSERT OR IGNORE INTO telemetry_intervals(user_id,local_date,kind,started_at_ms,ended_at_ms,confidence,timezone) VALUES(?,?,?,?,NULL,\'observed\',?)',uid,date,kind,ms,timezone);
    if(!sameState)await d.runAsync('INSERT INTO telemetry_transition_counts(user_id,local_date,kind,transitions) VALUES(?,?,?,1) ON CONFLICT(user_id,local_date,kind) DO UPDATE SET transitions=transitions+1',uid,date,kind);
  });
  return true;
}
function makeSummary(rows,states,totals,transitions,totalIntervals,uid,deviceId,date,now,timezone,maxIntervals,types){
  const intervals=rows.map(r=>({kind:r.kind,start_ms:Number(r.started_at_ms),end_ms:Number(r.ended_at_ms),confidence:r.confidence||'observed',timezone:r.timezone||timezone})).filter(r=>kindEnabled(r.kind,types)&&Number.isFinite(r.end_ms)&&r.end_ms>=r.start_ms);
  const dayStart=startOfLocalDate(date,timezone),dayEnd=startOfLocalDate(addDate(date,1),timezone),snapshotEnd=Math.min(now,dayEnd);
  for(const s of states){if(Number(s.is_on)!==1||!kindEnabled(s.kind,types))continue;const from=Math.max(Number(s.started_at_ms),dayStart),to=Math.min(snapshotEnd,dayEnd);if(to>from)intervals.push({kind:s.kind,start_ms:from,end_ms:to,open:true,confidence:'observed',timezone:s.timezone||timezone});}
  intervals.sort((a,b)=>a.start_ms-b.start_ms||a.kind.localeCompare(b.kind));
  const openIntervals=intervals.filter(item=>item.open),allCount=Number(totalIntervals?.n||0)+openIntervals.length;
  const durations={};for(const r of totals){if(!kindEnabled(r.kind,types))continue;const seconds=Math.max(0,Math.floor(Number(r.total_ms||0)/1000));if(r.confidence!=='unknown')durations[r.kind]=(durations[r.kind]||0)+seconds;}
  for(const item of openIntervals)durations[item.kind]=(durations[item.kind]||0)+Math.max(0,Math.floor((item.end_ms-item.start_ms)/1000));
  if(intervals.length>maxIntervals)intervals.splice(maxIntervals);
  const typeNames={app_active:'app_foreground',internet:'network_online',network_wifi:'wifi',network_cellular:'cellular',network_3g:'network_3g',network_4g:'network_4g',network_5g:'network_5g',network_other:'network_other',gps:'gps_on',vpn:'vpn_on',session:'session_active'};
  const detailed=intervals.map(({kind,start_ms,end_ms,confidence:level,timezone:zone})=>({kind,type:typeNames[kind]||kind,start_ms,end_ms,start_at:isoWithOffset(start_ms,zone),end_at:isoWithOffset(end_ms,zone),duration_seconds:Math.max(0,Math.floor(end_ms/1000)-Math.floor(start_ms/1000)),confidence:level}));
  const transitionCounts=Object.fromEntries(transitions.filter(r=>kindEnabled(r.kind,types)).map(r=>[r.kind,Number(r.transitions)||0]));
  const has=type=>types.includes(type);
  const summary={app_foreground_seconds:has('app')?durations.app_active||0:0,app_background_seconds:has('app')?Math.max(0,(durations.session||0)-(durations.app_active||0)):0,session_active_seconds:has('session')?durations.session||0:0,session_idle_seconds:has('session')?Math.max(0,(durations.session||0)-(durations.app_active||0)):0,vpn_on_seconds:has('vpn')?durations.vpn||0:0,vpn_transitions:has('vpn')?transitionCounts.vpn||0:0,gps_on_seconds:has('gps')?durations.gps||0:0,gps_transitions:has('gps')?transitionCounts.gps||0:0,network_online_seconds:has('network')?durations.internet||0:0,network_transitions:has('network')?transitionCounts.internet||0:0,wifi_seconds:has('network')?durations.network_wifi||0:0,cellular_seconds:has('network')?(durations.network_cellular||0)+(durations.network_3g||0)+(durations.network_4g||0)+(durations.network_5g||0):0,network_3g_seconds:has('network')?durations.network_3g||0:0,network_4g_seconds:has('network')?durations.network_4g||0:0,network_5g_seconds:has('network')?durations.network_5g||0:0};
  return {user_id:uid,device_id:deviceId,local_date:date,summary_date:date,timezone,schema_version:1,enabled_types:types,intervals:detailed,durations_seconds:durations,summary,transitions:transitionCounts,intervals_truncated:allCount>detailed.length};
}
function utf8Size(value){const text=JSON.stringify(value);if(typeof TextEncoder!=='undefined')return new TextEncoder().encode(text).length;return encodeURIComponent(text).replace(/%[0-9A-F]{2}/gi,'x').length;}
export async function flushDailyTelemetry(){
  const config=await getRadioConfig();if(!isTelemetrySummaryActive(config))return {active:false,uploaded:0};
  const now=Date.now();
  // No SQLite, session, outbox, or network work during attendance windows.
  if(protectedWindowDelay(config,now)>0)return {active:true,deferred:'protected_window',uploaded:0};
  // Keep the summary request in a quiet daytime upload window. BackgroundTask
  // is periodic, so a missed window is retried at its next wakeup.
  const timezone=config['protected_windows.timezone']||'Asia/Tehran';
  let minuteOfDay=-1;try{const p=new Intl.DateTimeFormat('en-US',{timeZone:timezone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(now));minuteOfDay=Number(p.find(x=>x.type==='hour')?.value)*60+Number(p.find(x=>x.type==='minute')?.value);}catch{}
  const uploadWindows=Array.isArray(config['telemetry.upload_windows'])?config['telemetry.upload_windows']:[{start:'10:00',end:'12:00'},{start:'15:00',end:'16:00'}];
  const inUploadWindow=uploadWindows.some(window=>{if(typeof window?.start!=='string'||typeof window?.end!=='string')return false;const [sh,sm]=window.start.split(':').map(Number),[eh,em]=window.end.split(':').map(Number);return Number.isInteger(sh)&&Number.isInteger(sm)&&Number.isInteger(eh)&&Number.isInteger(em)&&minuteOfDay>=sh*60+sm&&minuteOfDay<eh*60+em;});
  if(!inUploadWindow)return {active:true,deferred:'upload_window',uploaded:0};
  const network=await Network.getNetworkStateAsync().catch(()=>null);
  if(network?.isConnected!==true||network?.isInternetReachable===false)return {active:true,deferred:'network_unavailable',uploaded:0};
  if(protectedWindowDelay(config,Date.now())>0)return {active:true,deferred:'protected_window',uploaded:0};
  const uid=await ownerId();if(!uid)return {active:true,uploaded:0};
  if(protectedWindowDelay(config,Date.now())>0)return {active:true,deferred:'protected_window',uploaded:0};
  const date=localDate(now,timezone),deviceId=await getDeviceId(),d=await db();
  const types=enabledTypes(config),maxIntervals=Math.max(24,Math.min(256,Number(config['telemetry.max_intervals_per_day']||MAX_INTERVALS_PER_DAY))),pendingDays=Math.max(1,Math.min(30,Number(config['telemetry.pending_retention_days']||7))),mergeGapMs=Math.max(0,Math.min(300,Number(config['telemetry.merge_gap_seconds']??MERGE_GAP_MS/1000)))*1000;
  await recoverOwner(uid,d,timezone,mergeGapMs,now);
  let states=await d.getAllAsync('SELECT kind,is_on,started_at_ms,timezone FROM telemetry_state WHERE user_id=?',uid);
  const allKinds=[...new Set(Object.values(EVENT_STATE).map(state=>state[0]))];
  await d.withTransactionAsync(async()=>{
    for(const state of states)if(Number(state.is_on)===1&&!kindEnabled(state.kind,types))await closePrevious(d,uid,state.kind,state,now,state.timezone||timezone,mergeGapMs);
    for(const kind of allKinds)if(!kindEnabled(kind,types)){
      await d.runAsync('DELETE FROM telemetry_state WHERE user_id=? AND kind=?',uid,kind);
      await d.runAsync('DELETE FROM telemetry_intervals WHERE user_id=? AND kind=?',uid,kind);
      await d.runAsync('DELETE FROM telemetry_transition_counts WHERE user_id=? AND kind=?',uid,kind);
    }
  });
  if(!types.length){
    await d.runAsync('DELETE FROM telemetry_outbox WHERE user_id=?',uid);
    return {active:true,uploaded:0,pending:0,deferred:'no_enabled_types'};
  }
  states=await d.getAllAsync('SELECT kind,is_on,started_at_ms,timezone FROM telemetry_state WHERE user_id=?',uid);
  await d.withTransactionAsync(async()=>{for(const s of states){if(Number(s.is_on)!==1)continue;const zone=s.timezone||timezone;if(localDate(Number(s.started_at_ms),zone)!==localDate(now,zone)||zone!==timezone){await closePrevious(d,uid,s.kind,s,now,zone,mergeGapMs);await d.runAsync('UPDATE telemetry_state SET started_at_ms=?,updated_at_ms=?,timezone=? WHERE user_id=? AND kind=?',now,now,timezone,uid,s.kind);await d.runAsync('INSERT OR IGNORE INTO telemetry_intervals(user_id,local_date,kind,started_at_ms,ended_at_ms,confidence,timezone) VALUES(?,?,?,?,NULL,\'observed\',?)',uid,date,s.kind,now,timezone);}}});
  states=await d.getAllAsync('SELECT kind,is_on,started_at_ms,timezone FROM telemetry_state WHERE user_id=?',uid);
  for(const summaryDate of [addDate(date,-1),date]){
    const allowedKinds=kindsForTypes(types),kindClause=allowedKinds.length?` AND kind IN (${allowedKinds.map(()=>'?').join(',')})`:' AND 1=0';
    const rows=await d.getAllAsync(`SELECT kind,started_at_ms,ended_at_ms,confidence,timezone FROM telemetry_intervals WHERE user_id=? AND local_date=? AND ended_at_ms IS NOT NULL${kindClause} ORDER BY started_at_ms LIMIT ?`,uid,summaryDate,...allowedKinds,maxIntervals);
    const totals=await d.getAllAsync('SELECT kind,confidence,SUM(ended_at_ms-started_at_ms) total_ms FROM telemetry_intervals WHERE user_id=? AND local_date=? AND ended_at_ms IS NOT NULL GROUP BY kind,confidence',uid,summaryDate);
    const transitions=await d.getAllAsync('SELECT kind,transitions FROM telemetry_transition_counts WHERE user_id=? AND local_date=?',uid,summaryDate);
    const intervalCounts=await d.getAllAsync('SELECT kind,COUNT(*) n FROM telemetry_intervals WHERE user_id=? AND local_date=? AND ended_at_ms IS NOT NULL GROUP BY kind',uid,summaryDate);
    const totalIntervals={n:intervalCounts.filter(row=>kindEnabled(row.kind,types)).reduce((sum,row)=>sum+Number(row.n||0),0)};
    const payload=makeSummary(rows,states,totals,transitions,totalIntervals,uid,deviceId,summaryDate,now,timezone,maxIntervals,types);
    if(summaryDate===date)try{const skips=await NativeModules?.KhatyarRadio?.getProtectedWindowSkips?.();if(Number.isFinite(Number(skips))&&Number(skips)>0)payload.protected_window_skips=Math.min(100000,Math.floor(Number(skips)));}catch{}
    const maxPayloadBytes=Math.max(16384,Math.min(1048576,Number(config['telemetry.max_payload_kb']||256)*1024));
    while(payload.intervals.length&&utf8Size(payload)>maxPayloadBytes){payload.intervals.pop();payload.intervals_truncated=true;}
    const serialized=JSON.stringify(payload),existing=await d.getFirstAsync('SELECT revision,payload FROM telemetry_outbox WHERE user_id=? AND local_date=?',uid,summaryDate);
    if(!existing||existing.payload!==serialized){
      const revision=Number(existing?.revision||0)+1;
      await d.runAsync('INSERT INTO telemetry_outbox(user_id,local_date,revision,payload,updated_at_ms,uploaded_at_ms,attempts,next_attempt_ms) VALUES(?,?,?,?,?,NULL,0,0) ON CONFLICT(user_id,local_date) DO UPDATE SET revision=excluded.revision,payload=excluded.payload,updated_at_ms=excluded.updated_at_ms,uploaded_at_ms=NULL,attempts=0,next_attempt_ms=0',uid,summaryDate,revision,serialized,now);
    }
  }
  // Pending summaries may outlive a change to the administrator's type policy.
  // Rewrite them before they can leave the device, so disabled categories are
  // absent from both the request body and the local outbox.
  const expiredBefore=now-pendingDays*86400000;
  await d.runAsync('DELETE FROM telemetry_outbox WHERE user_id=? AND uploaded_at_ms IS NULL AND updated_at_ms<?',uid,expiredBefore);
  const outbox=await d.getAllAsync('SELECT local_date,revision,payload,uploaded_at_ms FROM telemetry_outbox WHERE user_id=?',uid);
  for(const item of outbox){
    let filtered;
    try{filtered=filterSummaryPayload(JSON.parse(item.payload),types);}catch{continue;}
    const serialized=JSON.stringify(filtered);if(serialized===item.payload)continue;
    if(item.uploaded_at_ms!==null&&item.uploaded_at_ms!==undefined){
      await d.runAsync('UPDATE telemetry_outbox SET payload=? WHERE user_id=? AND local_date=? AND revision=? AND uploaded_at_ms IS NOT NULL',serialized,uid,item.local_date,item.revision);
      continue;
    }
    const revision=Number(item.revision)+1;
    await d.runAsync('UPDATE telemetry_outbox SET revision=?,payload=?,attempts=0,next_attempt_ms=0 WHERE user_id=? AND local_date=? AND revision=? AND uploaded_at_ms IS NULL',revision,serialized,uid,item.local_date,item.revision);
  }
  try{await NativeModules?.KhatyarRadio?.clearProtectedWindowSkips?.();}catch{}
  const maxRetries=Math.max(1,Math.min(20,Number(config['telemetry.upload_retry_max']||8)));
  const maxSummaries=Math.max(1,Math.min(30,Number(config['telemetry.max_summaries_per_upload']||2)));
  const pending=await d.getAllAsync('SELECT local_date,revision,payload,attempts FROM telemetry_outbox WHERE user_id=? AND local_date<? AND uploaded_at_ms IS NULL AND updated_at_ms>? AND next_attempt_ms<=? AND attempts<? ORDER BY local_date LIMIT ?',uid,date,now-pendingDays*86400000,now,maxRetries,maxSummaries);
  let uploaded=0;
  for(const item of pending){
    if(protectedWindowDelay(config,Date.now())>0)break;
    try{
      const body=JSON.parse(item.payload);body.revision=Number(item.revision);body.summary_id=`${uid}:${deviceId}:${item.local_date}`;
      const ack=await request('/activity/daily-summary',{method:'POST',body,timeoutMs:10000});
      if(!ack||ack.ok!==true||ack.summary_date!==item.local_date||Number(ack.revision)<Number(item.revision))throw new Error('invalid_daily_summary_ack');
      await d.runAsync('UPDATE telemetry_outbox SET uploaded_at_ms=?,attempts=attempts+1,next_attempt_ms=0 WHERE user_id=? AND local_date=? AND revision=?',Date.now(),uid,item.local_date,item.revision);uploaded++;
    }catch(error){
      const tries=Number(item.attempts||0)+1,backoffMax=Math.max(60000,Math.min(86400000,Number(config['telemetry.upload_backoff_max_sec']||21600)*1000)),base=Math.min(backoffMax,60000*2**Math.min(tries,10)),jitter=Math.floor(Math.random()*Math.max(1,Math.min(1800000,Number(config['telemetry.upload_jitter_sec']||300)*1000)));
      await d.runAsync('UPDATE telemetry_outbox SET attempts=?,next_attempt_ms=? WHERE user_id=? AND local_date=?',Math.min(tries,maxRetries),Date.now()+base+jitter,uid,item.local_date);
    }
  }
  await d.runAsync('DELETE FROM telemetry_outbox WHERE user_id=? AND ((uploaded_at_ms IS NOT NULL AND uploaded_at_ms<?) OR (uploaded_at_ms IS NULL AND updated_at_ms<?))',uid,now-30*86400000,now-pendingDays*86400000);
  await d.runAsync('DELETE FROM telemetry_intervals WHERE user_id=? AND local_date<?',uid,addDate(date,-30));
  await d.runAsync('DELETE FROM telemetry_transition_counts WHERE user_id=? AND local_date<?',uid,addDate(date,-30));
  return {active:true,uploaded,pending:pending.length};
}
