const fs=require('node:fs');const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/radio-v2-config.html'),'utf8');
const js=fs.readFileSync(path.join(__dirname,'../app/assets/radio-v2-config.js'),'utf8');
for(const t of ['id="config-rows"','id="proposal-rows"','id="audit-rows"','id="telemetry-settings"','name="telemetry-type"','telemetry-window-4-start','حداکثر خلاصه در هر نوبت ارسال','تأیید مدیر دوم'])if(!html.includes(t))throw new Error('Admin UI missing '+t);
for(const t of ['/approve','/reject','/publish','/rollback','expected_version','legal_review_reference','Authorization','saveTelemetryOperational','saveTelemetrySensitive','telemetry.enabled_types','telemetry.upload_windows','telemetry.max_summaries_per_upload'])if(!js.includes(t))throw new Error('Admin UI action missing '+t);
if(js.includes('</button>></td>'))throw new Error('Malformed config row action markup');
if(/admin_2fa|backup.code|\/api\/admin\/2fa/.test(html+js))throw new Error('2FA UI must not be present');
console.log('PASS Radio v2 admin configuration UI contract');
