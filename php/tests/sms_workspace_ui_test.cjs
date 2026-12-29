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
assert(section.includes('role="group" aria-label="فهرست خطوط قابل انتخاب"'));
assert(section.includes('db.smsWebDrivers(ids)'));
const picker=section.slice(section.indexOf('function SmsDrivers({onCreditChanged}={}){'),section.indexOf('function SmsExpiry('));
assert(picker.includes('const [lineIds,setLineIds]=useState(null)'),'no eager registry-wide request');
assert(!picker.includes('loadLine([]);'),'no full registry load on mount');
const choose=picker.match(/const chooseLine=id=>\{([\s\S]*?)\n  \};/);
assert(choose,'line click handler exists');
assert(!choose[1].includes('if(loadingDrivers)return'),'selection must never be blocked by pending lookup');
// Execute the actual click handler with state/ref stubs, including rapid changes.
const helpers=section.slice(section.indexOf('function smsNextLineSelection('),section.indexOf('function SmsLineScope('));
const {smsNextLineSelection,smsLineChoices,smsLineScopeText,smsNormalizeLineSearch}=new Function('faPlain',helpers+';return {smsNextLineSelection,smsLineChoices,smsLineScopeText,smsNormalizeLineSearch}')(v=>String(v).replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[+d]));
let selection=null,serial={current:7},loading=true,lineSelectionRef={current:null};
const chooseLine=new Function('lineRequest','lineSelectionRef','setLoadingDrivers','setDrivers','setRecipientError','setSel','setLineIds','smsNextLineSelection','return id=>{'+choose[1]+'}')(serial,lineSelectionRef,v=>{loading=v;},()=>{},()=>{},()=>{},v=>{selection=v;},smsNextLineSelection);
chooseLine('700');assert.deepEqual(selection,['700']);assert.equal(serial.current,8);assert.equal(loading,true);
chooseLine(701);assert.deepEqual(selection,['700','701']);assert.equal(serial.current,9);
chooseLine('700');assert.deepEqual(selection,['701']);
chooseLine('701');assert.equal(selection,null);assert.equal(loading,false,'last line removal must not request the whole registry');
chooseLine('');assert.deepEqual(selection,[]);const revision=serial.current;
chooseLine('');assert.equal(serial.current,revision,'repeated all selection is idempotent');
chooseLine('700');assert.deepEqual(selection,['700']);
chooseLine(null);assert.equal(selection,null);assert.equal(loading,false);
assert.deepEqual(smsNextLineSelection([700,'701'],'700'),['701'],'normalize mixed ID types');
assert.deepEqual(smsNextLineSelection([],700),['700'],'explicit all changes to specific scope');
assert.equal(smsNextLineSelection(['700'],700),null);
const testLines=smsLineChoices([{id:1,code:'007',origin:'مبدا',destination:'فرودگاه'},{id:'2',code:'700A',origin:'آزادی'},{id:1,code:'duplicate'}]);
assert.equal(testLines.length,2);
assert(smsLineScopeText(testLines,['1','2']).includes('۰۰۷')&&smsLineScopeText(testLines,['1','2']).includes('۷۰۰A'),'preserve line code identity');
assert.equal(smsLineScopeText(testLines,[]),'همهٔ خطوط مجاز');
assert.equal(smsLineScopeText(testLines,null),'هیچ خطی انتخاب نشده');
assert.equal(smsNormalizeLineSearch('۷۰۰ كيش'),'700 کیش');
assert.equal((section.match(/<SmsLinePicker choices=/g)||[]).length,3,'shared selector on all line-based methods');
assert.equal((section.match(/lineScope=\{<SmsLineScope choices=/g)||[]).length,3,'selected scope visible in every review');
assert(section.includes('preview&&previewValid&&<div>'));
assert(section.includes('data&&previewValid&&<div'));
assert(section.includes('selLines===null||lineLoading||lineError'));
assert(css.includes('.sms-line-picker-option.is-selected')&&css.includes('.sms-line-picker-menu[hidden]')&&css.includes('.sms-line-selection-list'));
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
assert(section.includes('role="tablist"')&&section.includes('role="tab"')&&section.includes('aria-selected={tab===k}'));
assert(section.includes('ArrowLeft')&&section.includes('ArrowRight'),'SMS tabs support keyboard navigation');
assert(section.includes('lineRequest.current'));
assert(section.includes('contactQuery'));
assert(css.includes('.sms-workspace .sms-method-panel[hidden]'));
assert(css.includes('.sms-workspace .sms-actionbar'));
assert(css.includes('.sms-workspace .sms-methods{grid-template-columns:repeat(5,minmax(0,1fr));'));
assert(css.includes('@media (max-width:560px)')&&css.includes('.sms-workspace .sms-methods{grid-template-columns:repeat(2,minmax(0,1fr))'));
assert(css.includes('.sms-workspace .sms-inbox-message')&&css.includes('.sms-workspace .sms-campaign-card'));
const deploy=fs.readFileSync(path.join(__dirname,'../../.github/workflows/deploy-php.yml'),'utf8');
for(const library of ['Sms.php','SmsWebBulk.php','DeliveryQueue.php']){
  assert(deploy.includes('lib/'+library),'forced reconciliation: '+library);
  assert(deploy.indexOf("'"+library+"' => '"+library+"'")<deploy.indexOf("'routes.php' => 'routes.php'")&&deploy.indexOf("'"+library+"' => '"+library+"'")>=0,'protected installer dependency: '+library);
  assert(deploy.split('\n').some(l=>l.includes('for name in Media.php')&&l.includes(library)),'protected staging: '+library);
  assert(deploy.split('\n').some(l=>l.includes('for name in Db.php Jwt.php Http.php')&&l.includes(library)),'installer checksum: '+library);
}
console.log('SMS workspace static regression contracts: PASS');

const smsSource=src.slice(src.indexOf('function SmsInbox(){'),src.indexOf('function SmsSend(){'));
assert(smsSource.includes("smsInbox(from,startDate)"),'inbox paginates through provider IDs');
assert(smsSource.includes("driver_name||'فرستنده ناشناس'"),'inbox distinguishes matched drivers');
assert(smsSource.includes('smsCreateCampaign(preview)')&&smsSource.includes('smsSendMixed(ready.rows.map(x=>x.id)')&&smsSource.includes('requestId:crypto.randomUUID()'),'campaign confirmation gates queue submission and retries are idempotent');
assert(smsSource.includes('بازبینی گیرندگان و پیام')&&smsSource.includes('تأیید و ارسال'),'campaign requires explicit pre-send review');
assert(src.includes('Number(r.credit||0).toLocaleString(\'fa\')'),'SMS credit uses grouped Persian digits');
assert(src.includes('function SmsBillDateChoice(')&&src.includes('slice(0,30)'),'bulk bill date selection is searchable and bounded');
for(const [method,pathName] of [['GET','/api/sms/web/inbox'],['GET','/api/sms/web/campaigns'],['POST','/api/sms/web/campaigns']]){
  const i=routes.indexOf("route('"+method+"', '"+pathName+"'");
  assert(i>=0&&routes.slice(i,i+500).includes('_can_send_sms($u)'),'SMS inbox/campaign access '+method+' '+pathName);
}
console.log('SMS inbox, campaign review, grouped credit and responsive date selector contracts: PASS');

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
  ['bill-sms/send','SmsBillBulk::submit($u,$b,$where,$params,$tpl)'],
  ['sms-expiry/send',"_sms_checked_campaign($items,'exp_'.$type"],
  ['sms-expiry/sample',"_sms_checked_send([$to]"],
  ['sms/test',"_sms_checked_send([$to]"]
]){
  const from=routes.indexOf("route('POST', '/api/admin/"+start+"'");
  const tail=routes.slice(from,routes.indexOf("\nroute(",from+1));
  assert(from>=0&&tail.includes(contract),'server credit guard '+start);
}
const billBulk=fs.readFileSync(path.join(__dirname,'../lib/SmsWebBulk.php'),'utf8');
assert(billBulk.includes('class SmsBillBulk')&&billBulk.includes('function retryFailed('));
assert(billBulk.includes("Sms::sendWebBatch([$row['mobile']],$row['body'])"),'each bill retains its personalized text');
assert(billBulk.includes('function recoverUnknown('),'an interrupted provider call is never retried automatically');
assert(section.includes('function BillBulkOperations(')&&section.includes('/admin/bill-sms/operations/${id}/retry-failed'));
assert(section.includes('const pct=row.total?(row.total-row.queued)*100/row.total:0'));
assert(section.includes('در حال بررسی اعتبار و ثبت…')&&section.includes('r.credit_stopped'));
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
assert(/panel\.bundle\.js\?v=[^"]+sms-line-picker-20261221/.test(html)&&/panel\.bundle\.css\?v=[^"]+sms-line-picker-20261221/.test(html));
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

// Render the generated bundle's actual picker and persistent scope using a
// minimal element/hook harness. Fixtures include mixed IDs and leading zeros.
const linePickerStart=bundle.indexOf('function smsNextLineSelection(');
const linePickerEnd=bundle.indexOf('function SmsBillBulk(',linePickerStart);
assert(linePickerStart>=0&&linePickerEnd>linePickerStart);
const compiledPicker=bundle.slice(linePickerStart,linePickerEnd);
function renderLinePicker(selection,query='',open=true,options={}){
  const states=[open,query];let i=0;const changes=[];
  const R={createElement:(type,props,...children)=>({type,props:props||{},children})};
  const f=new Function('React','useState','useRef','fa','faPlain',compiledPicker+';return {SmsLinePicker,smsLineChoices}')(
    R,()=>{const n=i++;return [states[n],v=>{states[n]=typeof v==='function'?v(states[n]):v;}]},()=>({current:null}),
    n=>Number(n).toLocaleString('fa'),s=>String(s).replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[+d]));
  const choices=f.smsLineChoices([{id:700,code:'007',origin:'آزادی',destination:'فرودگاه'},{id:'701',code:'701',origin:'میدان',destination:'ایستگاه'},{id:702,code:'702',origin:'شمال',destination:'جنوب'}]);
  const nodes=[],strings=[];
  function walk(n){if(Array.isArray(n))return n.forEach(walk);if(n==null||typeof n==='boolean')return;if(typeof n==='string'||typeof n==='number'){strings.push(String(n));return;}if(typeof n.type==='function')return walk(n.type({...n.props,children:n.children}));nodes.push(n);n.children.forEach(walk);}
  walk(f.SmsLinePicker({choices,selection,onChange:id=>changes.push(id),pickerId:'test-lines',...options}));
  return {nodes,strings,changes,states};
}
const selectedPicker=renderLinePicker(['700','701']);
const lineChecks=selectedPicker.nodes.filter(n=>n.type==='input'&&n.props.type==='checkbox');
assert.deepEqual(lineChecks.map(n=>n.props.checked),[true,true,false]);
assert.equal(selectedPicker.nodes.filter(n=>n.props.className==='sms-line-picker-option is-selected').length,2);
assert.equal(selectedPicker.nodes.filter(n=>n.props.className==='sms-line-chip').length,2);
assert(selectedPicker.strings.includes('آزادی ← فرودگاه'));
lineChecks[2].props.onChange();assert.deepEqual(selectedPicker.changes,['702']);
const removeSeven=selectedPicker.nodes.find(n=>n.props['aria-label']==='حذف خط ۰۰۷');
removeSeven.props.onClick();assert.deepEqual(selectedPicker.changes,['702','700']);
const searchedPicker=renderLinePicker(['700','701'],'۷۰۱');
assert.equal(searchedPicker.nodes.filter(n=>n.type==='input'&&n.props.type==='checkbox').length,1);
assert.equal(searchedPicker.nodes.filter(n=>n.props.className==='sms-line-chip').length,2,'selected chips persist while searching');
const collapsedPicker=renderLinePicker(['700','701'],'',false);
assert(collapsedPicker.nodes.find(n=>n.props.className==='sms-line-picker-menu').props.hidden);
assert.equal(collapsedPicker.nodes.filter(n=>n.props.className==='sms-line-chip').length,2,'selected chips persist when closed');
const allPicker=renderLinePicker([]);
assert(allPicker.nodes.find(n=>n.props.className==='sms-line-all').props['aria-pressed']);
assert(allPicker.nodes.filter(n=>n.type==='input'&&n.props.type==='checkbox').every(n=>!n.props.checked));
const noPicker=renderLinePicker(null);
assert(!noPicker.nodes.find(n=>n.props.className==='sms-line-all').props['aria-pressed']);
assert(noPicker.strings.includes('هیچ خطی انتخاب نشده'));
assert(renderLinePicker(['700'],'',true,{loading:true}).nodes.filter(n=>n.type==='input'&&n.props.type==='checkbox').every(n=>n.props.disabled));
assert(renderLinePicker(['700'],'',true,{error:'خطای دریافت'}).strings.includes('خطای دریافت'));
console.log('SMS line picker compiled rendering, selection, persistent chips, search, remove, all, empty, loading and error: PASS');

// Queue manual retry and server-paced poll contracts.
assert(src.includes("SEND('POST','/sms/web/operations/'+encodeURIComponent(id)+'/retry-failed',body)"));
const retryRoute=routes.indexOf("route('POST', '/api/sms/web/operations/{id}/retry-failed'");
assert(retryRoute>=0&&routes.slice(retryRoute,retryRoute+500).includes('_can_send_sms($u)')&&routes.slice(retryRoute,retryRoute+500).includes('SmsWebBulk::retryFailed($u'));
const progressSource=section.slice(section.indexOf('function SmsWebProgress('),section.indexOf('function SmsWebQueue('));
assert(!progressSource.includes('db.smsWebStatus(id)'),'process returns authoritative status; no redundant status GET');
assert(progressSource.includes('smsWebPollDelay(next.worker)'));
assert(progressSource.includes('(total-queued)*100/total'),'progress uses authoritative recipient counts without truncating small percentages');
const delayStart=bundle.indexOf('function smsWebPollDelay('),delayEnd=bundle.indexOf('function SmsWebProgress(',delayStart);
const pollDelay=new Function(bundle.slice(delayStart,delayEnd)+';return smsWebPollDelay')();
assert.equal(pollDelay({retry_after_ms:5500}),5500);
assert.equal(pollDelay({retry_after_ms:10000}),10000);
assert.equal(pollDelay({retry_after_ms:1}),10000,'legacy or invalid hints use conservative delay');
assert.equal(pollDelay({retry_after_ms:999999}),30000);
assert.equal(pollDelay(undefined),10000);
const progressStart=bundle.indexOf('function SmsWebProgress('),progressEnd=bundle.indexOf('function SmsWebQueue(',progressStart);
function progressValue(initial){
  let stateIndex=0;const React={createElement:(type,props,...children)=>({type,props:props||{},children})};
  const component=new Function('React','useState','useRef','useEffect','db','fa','smsWebResultText','Modal',
    bundle.slice(progressStart,progressEnd)+';return SmsWebProgress')(
    React,v=>{stateIndex++;return [v,()=>{}]},v=>({current:v}),()=>{},
    {smsWebProcess:async()=>initial},String,()=>'',()=>null);
  const tree=component({initial,onClose:()=>{}});let value=null;
  function walk(n){if(Array.isArray(n))return n.forEach(walk);if(!n||typeof n!=='object')return;if(n.type==='progress')value=n.props.value;(n.children||[]).forEach(walk);}
  walk(tree);return value;
}
assert(Math.abs(progressValue({operation_id:1,total:5001,queued:4981,sent:20})-20*100/5001)<0.000001,'large campaign shows fractional progress');
assert.equal(progressValue({operation_id:1,total:5001,queued:0,sent:5000,failed:1}),100,'terminal failure still resolves progress');
assert(/panel\.bundle\.js\?v=[^"]+sms-retry-20261221/.test(html));
assert(src.includes("smsInboxExportUrl: startDate=>API_BASE+'/sms/web/inbox/export?startDate='+encodeURIComponent(startDate)"));
assert(src.includes("smsCampaignExportUrl: ()=>API_BASE+'/sms/web/campaigns/export'"));
assert(section.includes('خروجی اکسل صندوق ناموفق بود')&&section.includes('شمارهٔ مقصد را با خط دریافت فعال'));
assert(section.includes('خروجی اکسل کمپین‌ها ناموفق بود'));
for(const suffix of ['/inbox/export','/campaigns/export']){
  const route=routes.indexOf("route('GET', '/api/sms/web"+suffix+"'");
  assert(route>=0,'SMS export route '+suffix);
  assert(routes.slice(route,route+450).includes('_can_send_sms($u)'),'SMS export permission '+suffix);
  assert(routes.slice(route,route+1800).includes('XlsxWriter'),'real XLSX writer '+suffix);
}
assert(routes.includes('XlsxWriter::outputTwoSheets($summary,$detail'),'campaign workbook has summary and response sheets');
const queueStart=bundle.indexOf('function SmsWebQueue('),queueEnd=bundle.indexOf('function SmsCustomList(',queueStart);
const queueCode=bundle.slice(queueStart,queueEnd);
const failedRow={operation_id:23,body:'test',total:5,sent:1,failed:2,retryable:2,unknown:1,cancelled:1,pending:0,processing:0,queued:0,attempted:2};
function queueFixture(row,send,confirmAnswer=true){
  const values=[[row],false,'',null,null,false,''],refs=[],calls=[];let i=0,j=0;
  const React={createElement:(type,props,...children)=>({type,props:props||{},children})};
  const db={smsWebRetryFailed:async(id,request)=>{calls.push([id,{...request}]);return send(id,request);}};
  const component=new Function('React','useState','useRef','useEffect','db','fa','crypto','confirm','SmsWebProgress','Modal',queueCode+';return SmsWebQueue')(
    React,()=>{const k=i++;return [values[k],v=>{values[k]=typeof v==='function'?v(values[k]):v;}]},
    v=>{const k=j++;return refs[k]||(refs[k]={current:v});},()=>{},db,n=>String(n),require('node:crypto').webcrypto,()=>confirmAnswer,()=>null,()=>null);
  function buttons(){i=0;j=0;const found=[];function walk(n){if(Array.isArray(n))return n.forEach(walk);if(!n||typeof n!=='object')return;if(n.type==='button')found.push(n);(n.children||[]).forEach(walk);}walk(component({active:true}));return found;}
  function retryButton(){return buttons().find(n=>String(n.children[0]).includes('ارسال مجدد ناموفق‌ها'));}
  return {values,calls,retryButton};
}
(async()=>{
  const send=async()=>({ok:true,operation_id:23,queued:2,pending:2,requeued:2,retryable:0,sent:1,unknown:1,cancelled:1});
  const no=queueFixture({...failedRow,retryable:0},send);
  assert(!no.retryButton());
  assert(!queueFixture({...failedRow,queued:1},send).retryButton(),'cannot retry ongoing operation');
  const declined=queueFixture(failedRow,send,false);await declined.retryButton().props.onClick();assert.equal(declined.calls.length,0);
  let attempts=0;const q=queueFixture(failedRow,async()=>{if(++attempts===1)throw Error('network');return send();});
  await q.retryButton().props.onClick();assert.equal(q.values[2],'network');
  await q.retryButton().props.onClick();assert.equal(q.calls.length,2);
  assert.deepEqual(q.calls[0],q.calls[1],'same idempotency key retained after ambiguous request failure');
  assert.equal(q.calls[0][1].expected_attempted,2);
  assert.match(q.calls[0][1].idempotency_key,/^[a-f0-9]{32}$/);
  assert.equal(q.values[4].queued,2,'progress opens immediately on retry registration');
  assert.equal(q.values[0][0].sent,1,'prior accepted count retained in queue');
  console.log('SMS queue retry rendered controls, idempotent network retry and paced polling: PASS');
})().catch(e=>{console.error(e);process.exitCode=1;});
