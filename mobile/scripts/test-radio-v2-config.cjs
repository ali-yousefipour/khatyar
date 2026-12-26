const fs=require('node:fs');const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../src/radioConfig.js'),'utf8');
const ctx=fs.readFileSync(path.join(__dirname,'../src/radio/RadioContext.js'),'utf8');
for(const token of ['CLIENT_SCHEMA_VERSION=1','expo-sqlite','radio_config_cache','MAX_STALE_MS=7*24*60*60*1000','If-None-Match','notModified','value.configVersion<configVersion','radio-config-force-refresh','6*60*60*1000','protected_windows.attendance_hours','protected_windows.margin_minutes','radio.feature.enabled','computeProtectedWindows','nativeRadioConfig'])
 if(!src.includes(token))throw new Error('Missing radio config contract: '+token);
if(src.includes('AsyncStorage'))throw new Error('Config cache must use SQLite, not AsyncStorage');
if(!src.includes('memory=value.config;for(const fn of listeners)'))throw new Error('Restored config cache is not replayed to native subscribers');
if(!ctx.includes('startRadioConfigSync()')||!ctx.includes('getRadioConfig().then(apply)'))throw new Error('Initial cached config and refresh are not synchronized into RadioProvider');
if(!ctx.includes('updateRuntimeConfig'))throw new Error('Validated config is not synchronized to the native radio service');
const native=fs.readFileSync(path.join(__dirname,'../plugins/khatyar-radio-native/KhatyarRadioService.java'),'utf8');
for(const token of ['protectedWindowDelayMs','radio.feature.enabled','protected attendance window','radio.poll_interval_min_sec','radio.poll_doze_interval_sec'])
 if(!native.includes(token))throw new Error('Missing native Radio v2 enforcement: '+token);
const twin=fs.readFileSync(path.join(__dirname,'../android/app/src/main/java/ir/mashhad/taxicontrol/radio/KhatyarRadioService.java'),'utf8');
if(native!==twin)throw new Error('Plugin and generated Android RadioService sources differ');
const telemetry=fs.readFileSync(path.join(__dirname,'../src/telemetryAggregation.js'),'utf8');
for(const token of ['telemetry_state','telemetry_intervals','telemetry_outbox','withTransactionAsync','MAX_INTERVALS_PER_DAY','summary_id','protectedWindowDelay','pendingDays','telemetry.upload_windows','telemetry.enabled_types','telemetry.max_summaries_per_upload','telemetry.max_payload_kb','kindEnabled','enabled_types:types','device_id','intervals_truncated','wifi_seconds','cellular_seconds','confidence:level','isoWithOffset','transition_counts','recoveredOwners','Network.getNetworkStateAsync','start_at','end_at'])
 if(!telemetry.includes(token))throw new Error('Missing local telemetry contract: '+token);
for(const token of ["'telemetry.enabled_types':['app','vpn','gps','network','session']","'telemetry.max_summaries_per_upload':2","'telemetry.pending_retention_days':7","'telemetry.upload_retry_max':8","'telemetry.upload_backoff_max_sec':21600","'telemetry.upload_jitter_sec':300"])
 if(!src.includes(token))throw new Error('Telemetry setting is not accepted by the mobile config cache: '+token);
if(telemetry.includes('DELETE FROM telemetry_intervals WHERE user_id=? AND local_date=?'))throw new Error('Interval overflow must preserve numerical totals and only truncate the uploaded detail');
const background=fs.readFileSync(path.join(__dirname,'../src/backgroundQueue.js'),'utf8');
if(!background.includes('DAILY_TELEMETRY_TASK')||!background.includes('minimumInterval:1440')||!background.includes('flushDailyTelemetry()'))throw new Error('Daily headless telemetry task is not registered independently');
const telemetryRuntime=fs.readFileSync(path.join(__dirname,'../src/telemetry.js'),'utf8');
const removedBillEvent='bill'+'_pay'+'_click';
if(telemetryRuntime.includes(removedBillEvent)||fs.readFileSync(path.join(__dirname,'../src/screens/DebtScreen.js'),'utf8').includes(removedBillEvent))throw new Error('Removed bill payment click event must not be emitted');
const vpnMonitor=fs.readFileSync(path.join(__dirname,'../src/vpnMonitor.js'),'utf8');
if(!telemetryRuntime.includes('checkGpsTelemetry')||!telemetryRuntime.includes("enabled?'gps_on':'gps_off'")||!vpnMonitor.includes("confirmed?'vpn_on':'vpn_off'")||vpnMonitor.includes('vpn_heartbeat'))throw new Error('GPS/VPN transitions must be recorded without heartbeat traffic');
const moduleSource=fs.readFileSync(path.join(__dirname,'../plugins/khatyar-radio-native/KhatyarRadioModule.java'),'utf8');
const moduleTwin=fs.readFileSync(path.join(__dirname,'../android/app/src/main/java/ir/mashhad/taxicontrol/radio/KhatyarRadioModule.java'),'utf8');
if(moduleSource!==moduleTwin)throw new Error('Plugin and generated Android RadioModule sources differ');
console.log('PASS Radio v2 config, protected windows, telemetry outbox and native twin contracts');
