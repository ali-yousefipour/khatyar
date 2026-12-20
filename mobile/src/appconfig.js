import AsyncStorage from '@react-native-async-storage/async-storage';
import { request, cachedValue, setImageTransportConfig } from './api';
import { setImageConfig } from './img';
const KEY='app_config_v1',TTL=15*60*1000,FAILURE_COOLDOWN=60*1000;
let mem=null,memAt=0,memTag='',generation=0,inFlight=null,lastAttempt=0,writes=Promise.resolve();
const validTag=tag=>typeof tag==='string'&&/^"[a-f0-9]{64}"$/.test(tag);
const validConfig=c=>!!c&&typeof c==='object'&&!Array.isArray(c);
function observedAt(c){const sec=Number(c?.config_revision||0);return sec>0?sec*1000:0;}
function fresh(at,now=Date.now()){return at>0&&at<=now&&now-at<TTL;}
function adopt(c,at,tag=''){mem=c;memAt=at;memTag=validTag(tag)?tag:'';setImageConfig(c);setImageTransportConfig(c);return c;}
// Keep the previous plain-object storage format for offline policy readers.
function persist(c,at,tag,epoch){
  const task=writes.then(()=>{if(epoch===generation)return AsyncStorage.setItem(KEY,JSON.stringify({...c,_local_checked_at:at,_local_etag:tag}));}).catch(()=>{});
  writes=task;return task;
}
async function loadStored(epoch){
  try{
    await writes;
    const raw=await AsyncStorage.getItem(KEY);if(epoch!==generation||!raw)return null;
    const {_local_checked_at:at,_local_etag:tag,...c}=JSON.parse(raw);
    if(validConfig(c)&&Object.keys(c).length)return {c,at:Number(at)||observedAt(c),tag:validTag(tag)?tag:''};
  }catch(e){}
  return null;
}
export async function getAppConfig(force=false){
  if(mem&&!force&&fresh(memAt)){setImageConfig(mem);return mem;}
  if(inFlight)return inFlight;
  const epoch=generation;
  const task=(async()=>{
    if(!mem){
      const stored=await loadStored(epoch);
      if(epoch!==generation)return {};
      if(stored)adopt(stored.c,stored.at,stored.tag);
      if(!force){
        if(mem&&fresh(memAt))return mem;
        const boot=await cachedValue('/my/app-config').catch(()=>null);
        if(epoch!==generation)return {};
        if(validConfig(boot)&&fresh(observedAt(boot))&&(!mem||observedAt(boot)>memAt))return adopt(boot,observedAt(boot));
      }
    }
    if(force||!lastAttempt||Date.now()-lastAttempt>=FAILURE_COOLDOWN){
      lastAttempt=Date.now();
      try{
        const tag=memTag,cached=mem;
        const response=await request('/my/app-config',{noStore:true,forceNetwork:true,returnValidator:true,timeoutMs:10000,headers:tag?{'If-None-Match':tag}:null});
        if(epoch!==generation)return {};
        if(response?.notModified&&(!cached||!tag||response.etag!==tag))throw new Error('اعتبار کش تنظیمات تأیید نشد.');
        const c=response?.notModified?cached:response.data;
        if(validConfig(c)){
          const now=Date.now(),nextTag=validTag(response.etag)?response.etag:'';
          adopt(c,now,nextTag);
          await persist(c,now,nextTag,epoch);
          return epoch===generation?c:{};
        }
      }catch(e){}
    }
    if(epoch!==generation)return {};
    if(mem){setImageConfig(mem);return mem;} // offline: last known policy, never widen it
    return {};
  })();
  inFlight=task;
  try{return await task;}finally{if(inFlight===task)inFlight=null;}
}
export function clearAppConfigCache(){
  generation++;mem=null;memAt=0;memTag='';lastAttempt=0;inFlight=null;setImageConfig(null);setImageTransportConfig(null);
  writes=writes.then(()=>AsyncStorage.removeItem(KEY)).catch(()=>{});return writes;
}
export function applyBootstrapConfig(value){
  if(!validConfig(value))return;
  const at=observedAt(value)||Date.now();
  if(mem&&at<memAt)return;
  // A bootstrap may overlap a direct validation. Retain the validator only
  // if the effective configuration is unchanged (observation time is not policy).
  const withoutObservation=c=>{const {config_revision,...policy}=c;return JSON.stringify(policy);};
  const tag=mem&&withoutObservation(mem)===withoutObservation(value)?memTag:'';
  adopt(value,at,tag);
}
