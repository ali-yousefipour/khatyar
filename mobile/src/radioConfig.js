import * as SQLite from 'expo-sqlite';
import {AppState,DeviceEventEmitter} from 'react-native';
import {request} from './api';

const KEY='radio_v2_config_v1';
const CLIENT_SCHEMA_VERSION=1;
const DEFAULTS={
  'radio.feature.enabled':false,
  'telemetry.summary_activation_date':null,
  'telemetry.upload_windows':[{start:'10:00',end:'12:00'},{start:'15:00',end:'16:00'}],
  'telemetry.enabled_types':['app','vpn','gps','network','session'],
  'telemetry.max_summaries_per_upload':2,
  'telemetry.pending_retention_days':7,
  'telemetry.max_intervals_per_day':256,
  'telemetry.merge_gap_seconds':60,
  'telemetry.max_payload_kb':256,
  'telemetry.upload_retry_max':8,
  'telemetry.upload_backoff_max_sec':21600,
  'telemetry.upload_jitter_sec':300,
  'radio.poll_interval_min_sec':30,
  'radio.poll_interval_max_sec':60,
  'radio.poll_doze_interval_sec':120,
  'radio.poll_trigger_debounce_sec':5,
  'radio.poll_backoff_max_sec':300,
  'radio.poll_resume_jitter_min_sec':30,
  'radio.poll_resume_jitter_max_sec':60,
  'protected_windows.enabled':true,
  'protected_windows.timezone':'Asia/Tehran',
  'protected_windows.attendance_hours':[7,9,13,14,17,21,23],
  'protected_windows.margin_minutes':15,
  'protected_windows.resume_jitter_min_sec':30,
  'protected_windows.resume_jitter_max_sec':60
};
const MAX_STALE_MS=7*24*60*60*1000;
let memory=null,etag='',fetchedAt=0,configVersion=0,inFlight=null,epoch=0,dbPromise=null;
async function getCacheDb(){
 if(!dbPromise)dbPromise=SQLite.openDatabaseAsync('radio-v2-config.db').then(async db=>{await db.execAsync('CREATE TABLE IF NOT EXISTS radio_config_cache (id INTEGER PRIMARY KEY NOT NULL CHECK(id=1), payload TEXT NOT NULL, fetched_at INTEGER NOT NULL, etag TEXT NOT NULL)');return db;}).catch(error=>{dbPromise=null;throw error;});
 return dbPromise;
}
async function persistCache(payload,at,tag){const db=await getCacheDb();await db.runAsync('INSERT INTO radio_config_cache(id,payload,fetched_at,etag) VALUES(1,?,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,fetched_at=excluded.fetched_at,etag=excluded.etag',JSON.stringify(payload),at,tag);}
const listeners=new Set();
const validObject=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const validEtag=v=>typeof v==='string'&&/^"[a-f0-9]{64}"$/.test(v);
function normalizePayload(payload){
  if(!validObject(payload)||!validObject(payload.config))throw new Error('Invalid config payload');
  if(!Number.isInteger(payload.schema_version)||payload.schema_version>CLIENT_SCHEMA_VERSION)throw new Error('Unsupported config schema');
  if(!Number.isInteger(payload.minimum_client_schema_version)||payload.minimum_client_schema_version>CLIENT_SCHEMA_VERSION)throw new Error('Client schema is below server minimum');
  if(!Number.isInteger(payload.config_version)||payload.config_version<0)throw new Error('Invalid config version');
  const next={...DEFAULTS};
  for(const [key,value] of Object.entries(payload.config)){
    if(Object.prototype.hasOwnProperty.call(DEFAULTS,key))next[key]=value;
  }
  if(typeof next['protected_windows.enabled']!=='boolean')throw new Error('Invalid protected windows flag');
  if(typeof next['radio.feature.enabled']!=='boolean')throw new Error('Invalid radio feature flag');
  if(!Array.isArray(next['protected_windows.attendance_hours'])||next['protected_windows.attendance_hours'].some(h=>!Number.isInteger(h)||h<0||h>23))throw new Error('Invalid protected hours');
  if(!Number.isInteger(next['protected_windows.margin_minutes'])||next['protected_windows.margin_minutes']<0||next['protected_windows.margin_minutes']>60)throw new Error('Invalid protected window margin');
  if(!Array.isArray(next['telemetry.upload_windows'])||next['telemetry.upload_windows'].length<1||next['telemetry.upload_windows'].length>4||next['telemetry.upload_windows'].some(w=>!w||typeof w.start!=='string'||typeof w.end!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(w.start)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(w.end)||w.start>=w.end))throw new Error('Invalid telemetry upload windows');
  const telemetryTypes=['app','vpn','gps','network','session'];
  if(!Array.isArray(next['telemetry.enabled_types'])||next['telemetry.enabled_types'].length>telemetryTypes.length||new Set(next['telemetry.enabled_types']).size!==next['telemetry.enabled_types'].length||next['telemetry.enabled_types'].some(type=>!telemetryTypes.includes(type)))throw new Error('Invalid telemetry enabled types');
  for(const [key,min,max] of [['telemetry.max_summaries_per_upload',1,30],['telemetry.pending_retention_days',1,30],['telemetry.max_intervals_per_day',24,256],['telemetry.merge_gap_seconds',0,300],['telemetry.max_payload_kb',16,1024],['telemetry.upload_retry_max',1,20],['telemetry.upload_backoff_max_sec',60,86400],['telemetry.upload_jitter_sec',0,1800]])if(!Number.isInteger(next[key])||next[key]<min||next[key]>max)throw new Error(`Invalid ${key}`);
  const min=next['radio.poll_interval_min_sec'],max=next['radio.poll_interval_max_sec'];
  if(!Number.isInteger(min)||!Number.isInteger(max)||min<15||max>600||min>=max)throw new Error('Invalid radio poll range');
  return {config:next,configVersion:payload.config_version,schemaVersion:payload.schema_version};
}
function publish(value){memory=value.config;configVersion=value.configVersion;fetchedAt=Date.now();for(const fn of listeners){try{fn(memory)}catch(_){}}return memory;}
async function restore(){
  try{
    const db=await getCacheDb();const saved=await db.getFirstAsync('SELECT payload,fetched_at,etag FROM radio_config_cache WHERE id=1');if(!saved)return null;
    const value=normalizePayload(JSON.parse(saved.payload));
    const at=Number(saved.fetched_at)||0;
    if(!at||Date.now()-at>MAX_STALE_MS)return null;
    etag=validEtag(saved.etag)?saved.etag:'';
    fetchedAt=at;configVersion=value.configVersion;memory=value.config;for(const fn of listeners){try{fn(memory)}catch(_){}}
    return memory;
  }catch(_){return null;}
}
export async function getRadioConfig(){if(memory)return memory;return (await restore())||{...DEFAULTS};}
export function isTelemetryTypeEnabled(type,config=memory||DEFAULTS){const types=config?.['telemetry.enabled_types'];return Array.isArray(types)&&types.includes(type);}
export function nativeRadioConfig(config=memory||DEFAULTS){
  const keys=['radio.feature.enabled','radio.poll_interval_min_sec','radio.poll_interval_max_sec','radio.poll_doze_interval_sec','radio.poll_trigger_debounce_sec','radio.poll_backoff_max_sec','radio.poll_resume_jitter_min_sec','radio.poll_resume_jitter_max_sec','protected_windows.enabled','protected_windows.timezone','protected_windows.attendance_hours','protected_windows.margin_minutes','protected_windows.resume_jitter_min_sec','protected_windows.resume_jitter_max_sec'];
  const out={};for(const key of keys)out[key]=config[key]??DEFAULTS[key];return out;
}
export function subscribeRadioConfig(listener){if(typeof listener!=='function')return()=>{};listeners.add(listener);return()=>listeners.delete(listener);}
export function computeProtectedWindows(config=memory||DEFAULTS){
  const hours=[...(config['protected_windows.attendance_hours']||DEFAULTS['protected_windows.attendance_hours'])].sort((a,b)=>a-b);
  const margin=Number(config['protected_windows.margin_minutes']??15),groups=[];
  for(const hour of hours){
    const last=groups.length-1;
    if(last>=0&&hour===groups[last].endHour+1)groups[last].endHour=hour;
    else groups.push({startHour:hour,endHour:hour});
  }
  const pad=n=>String(n).padStart(2,'0');
  return groups.map(g=>{
    const start=(g.startHour*60-margin+1440)%1440,end=(g.endHour*60+margin+1440)%1440;
    return {start:pad(Math.floor(start/60))+':'+pad(start%60),
      end:pad(Math.floor(end/60))+':'+pad(end%60),wrapsDay:start>end};
  });
}
export async function refreshRadioConfig(force=false){
  if(inFlight)return inFlight;
  const now=Date.now();
  if(!force&&memory&&now-fetchedAt<6*60*60*1000)return memory;
  const requestEpoch=epoch;
  const task=(async()=>{
    if(!memory)await restore();
    if(requestEpoch!==epoch)return getRadioConfig();
    try{
      const response=await request('/mobile/config',{noStore:true,forceNetwork:true,returnValidator:true,timeoutMs:10000,headers:etag?{'If-None-Match':etag}:null});
      if(requestEpoch!==epoch)return getRadioConfig();
      if(response?.notModified){
        if(!memory||!etag||response.etag!==etag)throw new Error('Config ETag mismatch');
        fetchedAt=Date.now();
        await persistCache({schema_version:CLIENT_SCHEMA_VERSION,minimum_client_schema_version:CLIENT_SCHEMA_VERSION,config_version:configVersion,config:memory},fetchedAt,etag);
        return memory;
      }
      const value=normalizePayload(response?.data);
      if(value.configVersion<configVersion)throw new Error('Config version rollback rejected');
      const nextTag=validEtag(response?.etag)?response.etag:'';
      publish(value);etag=nextTag;
      await persistCache(response.data,fetchedAt,etag);
      return memory;
    }catch(error){
      if(memory&&Date.now()-fetchedAt<=MAX_STALE_MS)return memory;
      return {...DEFAULTS};
    }
  })();
  inFlight=task;
  try{return await task;}finally{if(inFlight===task)inFlight=null;}
}
export function startRadioConfigSync(){
  let active=true;
  const sync=()=>{if(active)refreshRadioConfig().catch(()=>{});};
  sync();
  const timer=setInterval(sync,6*60*60*1000);
  const appState=AppState.addEventListener('change',state=>{if(state==='active')sync();});
  const force=DeviceEventEmitter.addListener('radio-config-force-refresh',()=>refreshRadioConfig(true).catch(()=>{}));
  return ()=>{active=false;clearInterval(timer);appState.remove();force.remove();epoch++;};
}
export function clearRadioConfigCache(){
  epoch++;memory=null;etag='';fetchedAt=0;configVersion=0;inFlight=null;
  return getCacheDb().then(db=>db.runAsync('DELETE FROM radio_config_cache WHERE id=1')).catch(()=>{});
}
