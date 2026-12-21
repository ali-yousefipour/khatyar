const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname,'../tools/panel_source.jsx'),'utf8');
const css = fs.readFileSync(path.join(__dirname,'../app/assets/panel.bundle.css'),'utf8');
const start=src.indexOf('function SmsReview(');
const end=src.indexOf('\n}',src.indexOf('function SmsExpiry({type,title,onCreditChanged}){'))+2;
assert(start>=0&&end>start);
const section=src.slice(start,end);
for(const method of ['drivers','custom','bill_bulk','taxi_lic','op_lic','inspection','insurance']) assert(section.includes('["'+method+'",'),method);
for(const contract of ['db.smsSendMixed(ids,manual,body,smsWebKey(requestKey,ids,manual,body))','db.smsSendMixed([],tokens,body,smsWebKey(requestKey,[],tokens,body))','/admin/bill-sms/preview','/admin/bill-sms/send','db.expiryPreview(type,mode,days,selLines.join(","))','db.expirySend(type,mode,days,selLines)','db.expirySample(type,mode,sampleNo.replace(/\\s/g,""))']) assert(section.includes(contract),contract);
assert(!section.includes('const CH=50'));
assert(!section.includes('totalCount>50'));
assert(section.includes('aria-multiselectable="true"'));
assert(section.includes('db.smsWebDrivers(ids)'));
const picker=section.slice(section.indexOf('function SmsDrivers({onCreditChanged}={}){'),section.indexOf('function SmsExpiry('));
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
assert(section.includes('function SmsWebQueue({active,onCreditChanged})'));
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

// The workspace reads live credit using the same web-session and SMS permission
// as the sending endpoints, never the admin-only endpoint or a fixed tariff.
assert(src.includes("smsWebCapacity: ()=> GET('/sms/web/capacity',{ttl:0,timeoutMs:60000})"));
assert(section.includes('<SmsCreditOverview revision={creditRevision}/>'));
assert(section.includes('onCreditChanged={refreshCredit}'));
assert(section.includes('setTimeout(load,6000)'));
assert(!section.includes('setInterval(load'));
assert(css.includes('.sms-workspace .sms-credit-grid'));
const capRoute=routes.slice(routes.indexOf("route('GET', '/api/sms/web/capacity'"),routes.indexOf("route('GET', '/api/sms/web/lines'"));
assert(capRoute.includes("($u['device_type']??'')!=='web'")&&capRoute.includes('_can_send_sms($u)')&&capRoute.includes('private, no-store')&&capRoute.includes('Sms::capacity()'));
for(const [start,contract] of [
  ['bill-sms/send','_sms_checked_campaign($items,$campaign'],
  ['sms-expiry/send',"_sms_checked_campaign($items,'exp_'.$type"],
  ['sms-expiry/sample',"_sms_checked_send([$to]"],
  ['sms/test',"_sms_checked_send([$to]"]
]){
  const from=routes.indexOf("route('POST', '/api/admin/"+start+"'");
  const tail=routes.slice(from,routes.indexOf("\nroute(",from+1));
  assert(from>=0&&tail.includes(contract),'server credit guard '+start);
}
assert(section.includes('در حال بررسی اعتبار و ثبت…')&&section.includes('result.credit_stopped'));
assert(section.includes('r.credit_stopped?r.error'));
const html=fs.readFileSync(path.join(__dirname,'../app/panel.html'),'utf8');
assert(/panel\.bundle\.js\?v=[^"]+sms-credit-20261221/.test(html)&&/panel\.bundle\.css\?v=[^"]+sms-credit-20261221/.test(html));
assert(/panel\.bundle\.js\?v=[^"]+sms-preflight-20261221/.test(html));
// Execute the actual compiled component with a small hook/element harness.
const bundle=fs.readFileSync(path.join(__dirname,'../app/assets/panel.bundle.js'),'utf8');
const creditStart=bundle.indexOf('function SmsCreditOverview(');
const creditEnd=bundle.indexOf('function SmsSend()',creditStart);
assert(creditStart>=0&&creditEnd>creditStart,'compiled credit card is present');
const code=bundle.slice(creditStart,creditEnd);
function renderCredit(snapshot,loading=false,error=''){
  const state=[snapshot,loading,error],refs=[],changes=[];let cursor=0,refCursor=0;
  const React={createElement:(type,props,...children)=>({type,props:props||{},children})};
  const useState=()=>{const i=cursor++;return [state[i],v=>{state[i]=v;changes.push(i);}];};
  const useRef=v=>refs[refCursor++]||{current:v};
  const useEffect=()=>{};
  const db={smsWebCapacity:async()=>({ok:true,status:'ok',credit:0,count_fa:0,count_en:0,cost_fa:100,cost_en:100})};
  const component=new Function('React','useState','useEffect','useRef','db','fa',code+'\nreturn SmsCreditOverview;')(React,useState,useEffect,useRef,db,n=>Number(n).toLocaleString('fa'));
  const tree=component({revision:0});
  const strings=[];let button;
  function walk(node){if(Array.isArray(node))return node.forEach(walk);if(!node||typeof node==='boolean')return;if(typeof node==='string'||typeof node==='number'){strings.push(String(node));return;}if(node.type==='button')button=node;(node.children||[]).forEach(walk);}
  walk(tree);return {text:strings.join(' '),button,state,changes};
}
const ok=renderCredit({status:'ok',ok:true,credit:1250,count_fa:6,count_en:12,cost_fa:200,cost_en:100});
assert(ok.text.includes('۱٬۲۵۰')&&ok.text.includes('۶')&&ok.text.includes('۱۲')&&ok.text.includes('ریال'));
const zero=renderCredit({status:'ok',ok:true,credit:0,count_fa:0,count_en:0,cost_fa:100,cost_en:100});
assert(zero.text.includes('۰')&&!zero.button.props.disabled);
const missingTariff=renderCredit({status:'ok',ok:true,credit:1250,count_fa:null,count_en:null,cost_fa:0,cost_en:0});
assert(missingTariff.text.includes('تعرفه تنظیم نشده')&&missingTariff.text.includes('—'));
const failed=renderCredit(null,false,'دریافت اعتبار ناموفق بود');
assert(failed.text.includes('دریافت اعتبار ناموفق بود')&&!failed.text.includes('۰ ریال'));
const disabled=renderCredit({status:'disabled',ok:false,credit:null,cost_fa:100,cost_en:100});
assert(disabled.text.includes('سرویس پیامک فعال نیست'));
assert(renderCredit(null,true).button.props.disabled);
(async()=>{
  await ok.button.props.onClick();
  assert.equal(ok.state[0].credit,0,'refresh reads API and updates balance');
  assert.equal(ok.state[1],false,'refresh releases loading state');
  console.log('SMS credit workspace rendering, access and refresh: PASS');
})().catch(e=>{console.error(e);process.exitCode=1;});

// Low-credit settings is discoverable and uses a dedicated admin-only API.
const alertSource=src.slice(src.indexOf('function SmsLowCreditAlertSettings(){'),src.indexOf('function SmsCostPanel('));
for(const contract of ['threshold_toman','user_ids','/admin/sms/low-credit-alert','aria-label="گیرندگان هشدار اعتبار"','window.KhatyarToast?.success','load(false)','faPlain(form.threshold_toman)'])assert(alertSource.includes(contract),contract);
assert(src.includes('"id": "settings-sms-low-credit-alert"')&&src.includes('<SmsLowCreditAlertSettings/>'));
assert(bundle.includes('function SmsLowCreditAlertSettings()'));
for(const method of ['GET','PUT']){
  const i=routes.indexOf("route('"+method+"', '/api/admin/sms/low-credit-alert'");
  assert(i>=0&&routes.slice(i,routes.indexOf('\nroute(',i+1)).includes('false, ADMIN'),'admin guard '+method);
}
assert(routes.includes("'sms_low_credit_alert_config','sms_low_credit_alert_state'"));
assert(/panel\.bundle\.js\?v=[^"]+sms-low-credit-alert-20261221/.test(html));
console.log('Low-credit alert settings and admin access contracts: PASS');
const alertStart=bundle.indexOf('function SmsLowCreditAlertSettings()');
const alertEnd=bundle.indexOf('function SmsCostPanel(',alertStart);
assert(alertStart>=0&&alertEnd>alertStart);
const alertCode=bundle.slice(alertStart,alertEnd);
const fixtureConfig={enabled:true,threshold_toman:'1000000',user_ids:[1],message:'هشدار'};
const alertData={config:fixtureConfig,users:[{id:1,name:'User A',mobile:'09120000001'},{id:2,name:'User B',mobile:'09120000002'},{id:3,name:'Invalid',mobile:null}],state:{last_status:'ok',balance_rial:9000000,low:true,last_checked_at:100,last_result:{status:'fallback',fallback:1}}};
let alertState=[alertData,fixtureConfig,'',false,'',''],hookIndex=0;
const alertReact={createElement:(type,props,...children)=>({type,props:props||{},children})};
const alertComponent=new Function('React','useState','useRef','useEffect','normalizePanelMenuText','fa','faPlain','GET','SEND',alertCode+'\nreturn SmsLowCreditAlertSettings;')(
  alertReact,()=>{const i=hookIndex++;return [alertState[i],value=>{alertState[i]=typeof value==='function'?value(alertState[i]):value;}]},
  v=>({current:v}),()=>{},s=>String(s).toLowerCase(),n=>String(n),n=>String(n),()=>{},()=>{});
const alertTree=alertComponent(); const alertNodes=[]; const alertStrings=[];
function walkAlert(x){if(Array.isArray(x))return x.forEach(walkAlert);if(typeof x==='string'||typeof x==='number'){alertStrings.push(String(x));return;}if(!x||typeof x==='boolean')return;alertNodes.push(x);(x.children||[]).forEach(walkAlert);}
walkAlert(alertTree);
assert(alertStrings.join(' ').includes('900000 تومان'));assert(alertStrings.join(' ').includes('اعلان جایگزین ثبت شد'));
assert(!alertStrings.includes('Invalid'));assert(alertStrings.includes('User B'));
const checkboxes=alertNodes.filter(n=>n.type==='input'&&n.props.type==='checkbox');
assert.equal(checkboxes.length,3);checkboxes[2].props.onChange({target:{checked:true}});assert.deepEqual(alertState[1].user_ids,[1,2]);
console.log('Low-credit alert rendering, recipient selection and toman balance: PASS');
