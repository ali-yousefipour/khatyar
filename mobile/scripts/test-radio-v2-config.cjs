const fs=require('node:fs');const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../src/radioConfig.js'),'utf8');
const ctx=fs.readFileSync(path.join(__dirname,'../src/radio/RadioContext.js'),'utf8');
for(const token of ['CLIENT_SCHEMA_VERSION=1','expo-sqlite','radio_config_cache','MAX_STALE_MS=7*24*60*60*1000','If-None-Match','notModified','value.configVersion<configVersion','radio-config-force-refresh','6*60*60*1000','protected_windows.attendance_hours','computeProtectedWindows'])
 if(!src.includes(token))throw new Error('Missing radio config contract: '+token);
if(src.includes('AsyncStorage'))throw new Error('Config cache must use SQLite, not AsyncStorage');
if(!ctx.includes('startRadioConfigSync()'))throw new Error('Radio config sync is not wired into RadioProvider');
console.log('PASS Radio v2 client config cache, ETag, schema and refresh contract');
