import AsyncStorage from '@react-native-async-storage/async-storage';
import { request, cachedValue } from './api';
import { setImageConfig } from './img';
const KEY = 'app_config_v1';
let mem = null;
export async function getAppConfig(force = false) {
  if (mem && !force) { setImageConfig(mem); return mem; }
  if(!force){const boot=await cachedValue('/my/app-config');if(boot&&typeof boot==='object'){mem=boot;setImageConfig(boot);return boot;}}
  try {
    const c = await request('/my/app-config', force?{noStore:true,timeoutMs:10000}:{});
    if (c && typeof c === 'object') { mem = c; setImageConfig(c); AsyncStorage.setItem(KEY, JSON.stringify(c)).catch(() => {}); return c; }
  } catch (e) {}
  try { const s = await AsyncStorage.getItem(KEY); if (s) { mem = JSON.parse(s); setImageConfig(mem); return mem; } } catch (e) {}
  return mem || {};
}
export function clearAppConfigCache() { mem = null;setImageConfig(null);return AsyncStorage.removeItem(KEY).catch(()=>{}); }
export function applyBootstrapConfig(value){if(value&&typeof value==='object'){mem=value;setImageConfig(value);}}
