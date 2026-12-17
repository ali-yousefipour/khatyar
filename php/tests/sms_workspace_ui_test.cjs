const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname,'../tools/panel_source.jsx'),'utf8');
const css = fs.readFileSync(path.join(__dirname,'../app/assets/panel.bundle.css'),'utf8');
const start=src.indexOf('function SmsReview(');
const end=src.indexOf('\n}',src.indexOf('function SmsExpiry({type,title}){'))+2;
assert(start>=0&&end>start);
const section=src.slice(start,end);
for(const method of ['drivers','custom','bill_bulk','taxi_lic','op_lic','inspection','insurance']) assert(section.includes('["'+method+'",'),method);
for(const contract of ['db.smsSendMixed(ids,manual,body,smsWebKey(requestKey,ids,manual,body))','db.smsSendMixed([],tokens,body,smsWebKey(requestKey,[],tokens,body))','/admin/bill-sms/preview','/admin/bill-sms/send','db.expiryPreview(type,mode,days,selLines.join(","))','db.expirySend(type,mode,days,selLines)','db.expirySample(type,mode,sampleNo.replace(/\\s/g,""))']) assert(section.includes(contract),contract);
assert(!section.includes('const CH=50'));
assert(!section.includes('totalCount>50'));
assert(section.includes('aria-multiselectable="true"'));
assert(section.includes('db.smsWebDrivers(ids)'));
const picker=section.slice(section.indexOf('function SmsDrivers(){'),section.indexOf('function SmsExpiry('));
assert(picker.includes('const [lineIds,setLineIds]=useState(null)'),'no eager registry-wide request');
assert(!picker.includes('loadLine([]);'),'no full registry load on mount');
const choose=picker.match(/const chooseLine=id=>\{([\s\S]*?)\n  \};/);
assert(choose,'line click handler exists');
assert(!choose[1].includes('if(loadingDrivers)return'),'selection must never be blocked by pending lookup');
// Execute the actual click handler with state/ref stubs, including rapid changes.
let selection=null,serial={current:7},loading=true;
const chooseLine=new Function('lineRequest','setLoadingDrivers','setDrivers','setRecipientError','setLineIds','return id=>{'+choose[1]+'}')(serial,v=>{loading=v;},()=>{},()=>{},fn=>{selection=fn(selection);});
chooseLine('700');assert.deepEqual(selection,['700']);assert.equal(serial.current,8);assert.equal(loading,true);
chooseLine('701');assert.deepEqual(selection,['700','701']);assert.equal(serial.current,9);
chooseLine('700');assert.deepEqual(selection,['701']);
chooseLine('');assert.deepEqual(selection,[]);
assert(picker.includes('if(serial===lineRequest.current)'),'stale response guard');
assert(picker.includes('clearTimeout(timer)'),'debounced request cleanup');

assert(src.includes("SEND('POST','/sms/web/send'"));
assert(src.includes("SEND('POST','/sms/send'"));
assert(section.includes('sending.current'));
assert(section.includes('smsWebResultText'));
assert(section.includes('["queue","صف ارسال"]'));
assert(section.includes('function SmsWebQueue({active})'));
assert(section.includes('<Modal title="پیشرفت ارسال پیامک"'));
assert(section.includes('db.smsWebProcess(id)'));
assert(section.includes('db.smsWebCancel(row.operation_id)'));
assert(section.includes('db.smsWebEdit(edit.operation_id'));
assert(section.includes('row.pending===row.total&&!row.attempted'));
assert(section.includes('status.cancelled'));
const routes=fs.readFileSync(path.join(__dirname,'../lib/routes.php'),'utf8');
for(const [method,suffix] of [['GET',''],['GET','/{id}/detail'],['PUT','/{id}'],['POST','/{id}/cancel'],['POST','/{id}/process']]){
  const route=routes.indexOf("route('"+method+"', '/api/sms/web/operations"+suffix+"'");
  assert(route>=0,'queue route '+suffix);
  assert(routes.slice(route,route+280).includes('_can_send_sms($u)'),'queue access guard '+suffix);
}

assert(section.includes('normalizeSmsMobile'));
assert(section.includes('previewKey===filterKey'));
assert(section.includes('hidden={tab!==k}'));
assert(section.includes('aria-pressed={tab===k}'));
assert(section.includes('lineRequest.current'));
assert(section.includes('contactQuery'));
assert(css.includes('.sms-workspace .sms-method-panel[hidden]'));
assert(css.includes('.sms-workspace .sms-actionbar'));
const deploy=fs.readFileSync(path.join(__dirname,'../../.github/workflows/deploy-php.yml'),'utf8');
for(const library of ['Sms.php','SmsWebBulk.php','DeliveryQueue.php']){
  assert(deploy.includes('lib/'+library),'forced reconciliation: '+library);
  assert(deploy.indexOf("'"+library+"' => '"+library+"'")<deploy.indexOf("'routes.php' => 'routes.php'")&&deploy.indexOf("'"+library+"' => '"+library+"'")>=0,'protected installer dependency: '+library);
  assert(deploy.split('\n').some(l=>l.includes('for name in Media.php')&&l.includes(library)),'protected staging: '+library);
  assert(deploy.split('\n').some(l=>l.includes('for name in Db.php Jwt.php Http.php')&&l.includes(library)),'installer checksum: '+library);
}
console.log('SMS workspace static regression contracts: PASS');
