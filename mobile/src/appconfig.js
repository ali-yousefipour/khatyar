import AsyncStorage from '@react-native-async-storage/async-storage';
import { request, cachedValue, setImageTransportConfig } from './api';
import { setImageConfig } from './img';
const KEY='app_config_v1',TTL=15*60*1000,FAILURE_COOLDOWN=60*1000;
let mem=null,memAt=0,generation=0,inFlight=null,lastAttempt=0;
function observedAt(c){const sec=Number(c?.config_revision||0);return sec>0?sec*1000:0;}
function fresh(at,now=Date.now()){return at>0&&at<=now&&now-at<TTL;}
function adopt(c,at){mem=c;memAt=at;setImageConfig(c);setImageTransportConfig(c);return c;}
export async function getAppConfig(force=false){
  if(mem&&!force&&fresh(memAt)){setImageConfig(mem);return mem;}
  if(inFlight)return inFlight;
  const epoch=generation;
  const task=(async()=>{
    if(!force&&!mem){
      const boot=await cachedValue('/my/app-config').catch(()=>null);
      if(epoch!==generation)return {};
      if(boot&&typeof boot==='object'&&fresh(observedAt(boot)))return adopt(boot,observedAt(boot));
    }
    if(force||!lastAttempt||Date.now()-lastAttempt>=FAILURE_COOLDOWN){
      lastAttempt=Date.now();
      try{
        const c=await request('/my/app-config',{noStore:true,timeoutMs:10000});
        if(epoch!==generation)return {};
        if(c&&typeof c==='object'){
          adopt(c,observedAt(c)||Date.now());
          await AsyncStorage.setItem(KEY,JSON.stringify(c)).catch(()=>{});
          return epoch===generation?c:{};
        }
      }catch(e){}
    }
    if(epoch!==generation)return {};
    if(mem){setImageConfig(mem);return mem;} // offline: last known policy, never widen it
    try{const raw=await AsyncStorage.getItem(KEY);if(epoch!==generation)return {};if(raw){const c=JSON.parse(raw);if(c&&typeof c==='object')return adopt(c,observedAt(c));}}catch(e){}
    return {};
  })();
  inFlight=task;
  try{return await task;}finally{if(inFlight===task)inFlight=null;}
}
export function clearAppConfigCache(){generation++;mem=null;memAt=0;lastAttempt=0;inFlight=null;setImageConfig(null);setImageTransportConfig(null);return AsyncStorage.removeItem(KEY).catch(()=>{});}
export function applyBootstrapConfig(value){if(value&&typeof value==='object')adopt(value,observedAt(value)||Date.now());}
