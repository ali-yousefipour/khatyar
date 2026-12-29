/* School complaints admin module; mounted by canonical panel launcher. */
(function(){
'use strict';
const R=window.React;
if(!R)return;
const {useState,useEffect,useRef}=R;
const base='/school-complaints';
const labels={pending:'در انتظار بررسی',in_progress:'در حال بررسی',answered:'پاسخ داده‌شده',escalated:'ارجاع به مسئول واحد',returned:'بررسی تکمیلی',closed:'مختومه'};
const actions={start:'شروع بررسی',note:'ثبت یادداشت',reply:'ثبت پاسخ',escalate:'ارجاع به مسئول واحد',return:'بازگشت برای تکمیل',close:'مختومه کردن'};
const fa=v=>String(v??'—').replace(/[0-9٠-٩]/g,x=>x>='٠'&&x<='٩'?'۰۱۲۳۴۵۶۷۸۹'[x.charCodeAt(0)-0x660]:'۰۱۲۳۴۵۶۷۸۹'[+x]);
const en=v=>String(v).replace(/[۰-۹]/g,x=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(x))).replace(/[٠-٩]/g,x=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(x)));
const faChild=value=>Array.isArray(value)?value.map(faChild):typeof value==='string'||typeof value==='number'?fa(value):value;
const h=(type,props,...children)=>{
 let nextProps=props;
 if(props&&typeof props==='object'){
  nextProps={...props};
  for(const key of ['aria-label','aria-description','title','placeholder','alt'])if(typeof nextProps[key]==='string')nextProps[key]=fa(nextProps[key]);
  if(type==='input'||type==='textarea'){
   const rawType=type==='input'?(props.type||'text'):'text';
   if(rawType==='number'){
    nextProps.type='text';nextProps.inputMode='numeric';nextProps.pattern='[0-9۰-۹٠-٩]*';nextProps.dir=props.dir||'ltr';nextProps.role='spinbutton';nextProps['data-fa-number']='true';
    if(props.min!==undefined)nextProps['aria-valuemin']=fa(props.min);
    if(props.max!==undefined)nextProps['aria-valuemax']=fa(props.max);
    if(props.step!==undefined)nextProps['data-step']=props.step;
    delete nextProps.min;delete nextProps.max;delete nextProps.step;
   }
   nextProps.lang=props.lang||'fa-IR';
   const nativeTypes=['date','time','datetime-local','month','week','file','checkbox','radio','range','color','hidden','button','submit','reset'];
   if(!nativeTypes.includes(rawType)&&props.value!==undefined&&props.value!==null){
    nextProps.value=fa(props.value);
    if(typeof props.onChange==='function')nextProps.onChange=event=>{
     const normalizedTarget=new Proxy(event.target,{get(target,key){return key==='value'?en(target.value):Reflect.get(target,key,target);}});
     const normalizedEvent=Object.create(event);
     Object.defineProperty(normalizedEvent,'target',{value:normalizedTarget});
     props.onChange(normalizedEvent);
    };
   }
  }
 }
 return R.createElement(type,nextProps,...children.map(faChild));
};
const calendarDate=new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-arabext',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Tehran'});
const date=v=>{
 if(!v)return '—';
 try{
  const iso=String(v).trim().replace(' ','T');
  // Timestamps may already include an explicit offset or UTC designator.
  if(/^\d{4}-\d{2}-\d{2}$/.test(iso))return calendarDate.format(new Date(iso+'T12:00:00+03:30'));
  const hasZone=/[zZ]$|[+-]\d{2}:?\d{2}$/.test(iso);
  const parsed=new Date(hasZone?iso:iso+'+03:30');
  if(!Number.isFinite(parsed.getTime()))return '—';
  return new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-arabext',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Tehran'}).format(parsed);
 }catch(_){return '—';}
};
const processTimeline=(events,publicView=false)=>{
 const rows=Array.isArray(events)?events:[];
 const timeline=rows.length?h('ol',{className:'sc-process-timeline','aria-label':'مراحل رسیدگی شکایت'},...rows.map((event,index)=>{
  const latest=index===rows.length-1;
  const title=publicView?(event.status_label||event.status||'به‌روزرسانی پرونده'):(actions[event.action]||'ثبت شکایت');
  const actor=!publicView&&event.actor_name?h('p',{className:'sc-process-actor'},'ثبت‌کننده: '+event.actor_name):null;
  const body=publicView?event.message:event.body;
  return h('li',{key:event.id||index,className:'sc-process-step'+(latest?' is-latest':'')},
   h('span',{className:'sc-process-marker','aria-hidden':'true'},fa(index+1)),
   h('article',{className:'sc-process-entry'},
    h('header',{className:'sc-process-entry-head'},h('div',{className:'sc-process-entry-title'},h('span',{className:'sc-process-step-label'},'مرحلهٔ '+fa(index+1)),h('strong',null,title)),h('time',null,date(publicView?event.at:event.created_at))),
    actor,
    body&&h('p',{className:'sc-process-body'},body),
    latest&&h('span',{className:'sc-process-current'},'آخرین وضعیت پرونده')));
 })):h('div',{className:'sc-process-empty',role:'status'},h('span',{className:'sc-process-empty-mark','aria-hidden':'true'},'·'),h('strong',null,'هنوز اقدامی در روند رسیدگی ثبت نشده است'),h('p',null,'با ثبت هر اقدام، زمان و شرح آن در این بخش نمایش داده می‌شود.'));
 const summary=h('div',{className:'sc-process-summary'},h('div',null,h('span',{className:'sc-process-kicker'},'پیگیری شفاف پرونده'),h('strong',null,'روند رسیدگی'),h('small',null,rows.length?'اقدام‌ها به ترتیب ثبت نمایش داده می‌شوند.':'پس از ثبت اقدام، تاریخچه در این بخش قرار می‌گیرد.')),h('span',{className:'sc-process-count'},fa(rows.length)+' مرحله'));
 return publicView?h('details',{className:'sc-portal-history sc-process-history'},h('summary',null,summary,h('span',{className:'sc-process-disclosure-mark','aria-hidden':'true'})),timeline):h('section',{className:'sc-card sc-process-history'},summary,timeline);
};
const validTimestamp=v=>/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(v);
const now=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran',dateStyle:'short',timeStyle:'medium'}).format(new Date()).replace(' ','T').slice(0,16);
const receptionLabel=v=>v==='phone'?'تلفنی':v==='in_person'?'حضوری':v==='direct'?'مستقیم توسط شاکی':'نامشخص';
const fresh=(profile={})=>{const students=Array.isArray(profile.students)?profile.students:[],student=students.length===1?students[0]:null,vehicle=student?.service_vehicle_snapshot||null;return {reception_type:'',complainant_type:'parent',first_name:profile.first_name||'',last_name:profile.last_name||'',phone:profile.mobile||'',address:profile.address||'',student_national_code:student?.national_code||'',school_id:student?.school_snapshot?.id||'',company_id:'',subject:'',custom_subject:'',body:'',received_at:now(),school_snapshot:student?.school_snapshot||{},company_snapshot:{},vehicle_check_enabled:!!vehicle,service_vehicle_id:vehicle?.id||null,service_vehicle_snapshot:vehicle};};
const btn=(label,fn,disabled=false,primary=false)=>h('button',{type:'button',className:'btn'+(primary?' p':''),onClick:fn,disabled},label);
const field=(label,props)=>h('label',{className:'sc-field'},h('span',null,label),h('input',{className:'input',...props}));
const select=(label,value,onChange,options)=>h('label',{className:'sc-field'},h('span',null,label),h('select',{className:'input',value,onChange:e=>onChange(e.target.value)},...options.map(([v,t])=>h('option',{key:v,value:v},t))));
const errorText=e=>e?.message||'خطا در ارتباط با سرور';
function Lookup({get,path,label,display,onPick,min=0,initial='',extra='',seed=[],optionContent=null,resultTitle='',loadingMessage='در حال جستجو…',emptyMessage='موردی یافت نشد',minMessage=''}){
 const [q,setQ]=useState(initial),[rows,setRows]=useState(seed),[err,setErr]=useState(''),[loading,setLoading]=useState(false),[open,setOpen]=useState(false);
 const boxRef=useRef(null),inputRef=useRef(null),listId=useRef('sc-lookup-results-'+Math.random().toString(36).slice(2));
 useEffect(()=>{
  if(!open)return;
  const outside=e=>{if(boxRef.current&&!boxRef.current.contains(e.target))setOpen(false);};
  document.addEventListener('pointerdown',outside);
  return()=>document.removeEventListener('pointerdown',outside);
 },[open]);
 useEffect(()=>{if(!open)return;let live=true;if(q.trim().length<min){setRows([]);setLoading(false);return;}setLoading(true);const t=setTimeout(()=>get(base+'/'+path+'?q='+encodeURIComponent(q.trim())+extra).then(v=>{if(live){setRows(Array.isArray(v)?v:[]);setErr('');}}).catch(e=>{if(live){setErr(errorText(e));setRows([]);}}).finally(()=>{if(live)setLoading(false);}),300);return()=>{live=false;clearTimeout(t);};},[q,extra,open,path]);
 const suppressFocus=useRef(false);
 const dismiss=()=>{setOpen(false);if(inputRef.current&&document.activeElement!==inputRef.current){suppressFocus.current=true;inputRef.current.focus();suppressFocus.current=false;}};
 const onInputKey=e=>{
  if(e.key==='Escape'){e.preventDefault();dismiss();}
  if(e.key==='ArrowDown'&&open&&rows.length&&!loading){e.preventDefault();boxRef.current?.querySelector('.sc-results [role="option"]')?.focus();}
 };
 const onOptionKey=e=>{
  if(e.key==='Escape'){e.preventDefault();dismiss();return;}
  if(!['ArrowDown','ArrowUp'].includes(e.key))return;
  e.preventDefault();
  const choices=[...boxRef.current.querySelectorAll('.sc-results [role="option"]')];
  const index=choices.indexOf(e.currentTarget);
  choices[(index+(e.key==='ArrowDown'?1:-1)+choices.length)%choices.length]?.focus();
 };
 return h('div',{className:'sc-lookup',ref:boxRef},
  field(label,{value:q,ref:inputRef,role:'combobox','aria-controls':listId.current,'aria-haspopup':'listbox',
    'aria-expanded':open,'aria-autocomplete':'list','aria-busy':loading,autoComplete:'off',
    onFocus:()=>{if(!suppressFocus.current)setOpen(true);},onChange:e=>{setQ(e.target.value);setOpen(true);},onKeyDown:onInputKey}),
  open&&h('div',{className:'sc-results'+(resultTitle?' sc-school-results':'')},
   resultTitle&&h('div',{className:'sc-school-results-head'},h('strong',null,resultTitle),h('span',{role:'status','aria-live':'polite'},q.trim().length<min?minMessage:err?'خطا در دریافت فهرست':loading?'در حال جستجو…':fa(rows.length)+' مورد')),
   q.trim().length<min&&h('p',{className:'sc-results-state is-prompt',role:'status'},minMessage),
   loading&&h('p',{className:'sc-results-state is-loading',role:'status'},loadingMessage),
   !loading&&err&&h('p',{className:'sc-results-state is-error',role:'alert'},err),
   !loading&&!err&&q.trim().length>=min&&!rows.length&&h('p',{className:'sc-results-state is-empty',role:'status'},emptyMessage),
   h('div',{className:'sc-school-option-list',id:listId.current,role:'listbox','aria-label':'نتایج '+label},
    !loading&&!err&&q.trim().length>=min&&rows.map((x,i)=>h('button',{key:x.id||x.national_code||i,type:'button',role:'option','aria-selected':false,
     onKeyDown:onOptionKey,onClick:()=>{onPick(x);setQ(display(x));dismiss();}},optionContent?optionContent(x):display(x))))));
}
function Snapshot({value,fields,onChange}){
 return h('div',{className:'sc-grid'},...fields.map(([key,label])=>field(label,{key,value:value[key]??'',readOnly:!onChange||!['address','educational_district','education_level','school_type','phone','manager_name','manager_mobile','landline_phone'].includes(key),onChange:e=>onChange?.({...value,[key]:e.target.value})})));
}
const schoolFields=[['name','نام مدرسه'],['code','کد مدرسه'],['educational_district','ناحیه'],['education_level','مقطع'],['school_type','نوع مدرسه'],['gender','جنسیت'],['shift','شیفت'],['student_count','تعداد دانش‌آموزان'],['phone','تلفن'],['address','آدرس']];
const companyFields=[['name','نام شرکت'],['manager_name','مدیرعامل'],['manager_mobile','همراه مدیرعامل'],['landline_phone','تلفن ثابت'],['address','آدرس']];
function QR({code}){if(!code)return null;try{if(!window.KhatyarSchoolQR)return h('p',{className:'sc-help'},'کد رهگیری قابل کپی است؛ نمایش QR در دسترس نیست');return h('div',{className:'sc-qr',dangerouslySetInnerHTML:{__html:window.KhatyarSchoolQR.svg(String(code))}});}catch(_){return h('p',{className:'sc-help'},'نمایش QR ممکن نیست؛ از کد رهگیری استفاده کنید');}}
const htmlEsc=x=>fa(x??'—').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function printOrganization(item,isReceipt=false){
 const code=String(item.tracking_code||'');
 const qr=window.KhatyarSchoolQR?window.KhatyarSchoolQR.svg(code,160):'';
 const line=(label,value)=>'<div class="line"><span>'+htmlEsc(label)+'</span><strong>'+htmlEsc(value)+'</strong></div>';
 const details=isReceipt?'':[
  '<section><h2>مشخصات شاکی</h2>',
  line('نوع دریافت',receptionLabel(item.reception_type)),line('نوع شاکی',item.complainant_type==='driver'?'راننده سرویس مدارس':'والدین دانش‌آموز'),
  line('نام و نام خانوادگی',[item.first_name,item.last_name].filter(Boolean).join(' ')),
  line('شماره تماس',fa(item.phone)),line('نشانی',item.address),'</section>',
  '<section><h2>مشخصات مدرسه</h2>',line('نام مدرسه',item.school_snapshot?.name),line('ناحیه آموزشی',item.school_snapshot?.educational_district),line('آدرس مدرسه',item.school_snapshot?.address),'</section>',
  '<section><h2>شرکت سرویس‌دهنده</h2>',line('نام شرکت',item.company_snapshot?.name),line('مدیرعامل',item.company_snapshot?.manager_name),line('همراه مدیرعامل',item.company_snapshot?.manager_mobile),'</section>',
  item.student_snapshot?'<section><h2>اطلاعات دانش‌آموز از سپند</h2>'+line('کد ملی دانش‌آموز',item.student_snapshot.national_code||item.student_national_code)+line('پایه',item.student_snapshot.grade)+line('وضعیت درخواست سرویس',item.student_snapshot.service_request_status)+line('مدرسه ثبت‌شده در سپند',item.student_snapshot.school_name)+line('راننده',item.student_snapshot.driver_name)+line('کد ملی راننده',item.student_snapshot.driver_national_code)+line('شناسه ملی شرکت',item.student_snapshot.company_national_id)+'</section>':'',
  '<section><h2>موضوع و متن شکایت</h2>',line('موضوع',item.subject),'<div class="description">'+htmlEsc(item.body)+'</div>',
  line('تاریخ دریافت',date(item.received_at)),line('تاریخ ثبت',date(item.created_at)),line('مهلت رسیدگی',date(item.due_at)),line('وضعیت',labels[item.status]||item.status),
  line('مسئول رسیدگی',item.assigned_name),line('تاریخ مختومه',date(item.closed_at)),'</section>',
  '<section><h2>تاریخچه رسیدگی</h2>',
  (item.events||[]).map(ev=>'<article class="event"><strong>'+htmlEsc(actions[ev.action]||ev.action||'ثبت اولیه')+' — '+htmlEsc(ev.actor_name)+'</strong><small>'+htmlEsc(date(ev.created_at))+'</small><p>'+htmlEsc(ev.body||'—')+'</p></article>').join('')||'<p>رویدادی ثبت نشده است.</p>','</section>'
 ].join('');
 const title=isReceipt?'رسید ثبت شکایت سرویس مدارس':'گزارش پرونده شکایت سرویس مدارس';
 const html='<!doctype html><html lang="fa" dir="rtl"><head><meta charset="UTF-8"><title>'+htmlEsc(title)+'</title>'+
 '<link rel="stylesheet" href="/vendor/vazirmatn/Vazirmatn-font-face.css">'+
 '<style>@page{size:A4;margin:14mm}*{box-sizing:border-box}body{margin:0;color:#1d342c;font:12px Vazirmatn,Tahoma,sans-serif;line-height:1.9;background:#fff}header{display:flex;align-items:center;gap:16px;border-bottom:3px solid #087f67;padding:5px 0 16px}header img{width:54px;height:54px;object-fit:contain}h1{font-size:19px;margin:0}header p{margin:0;color:#53675c}h2{font-size:14px;color:#087f67;margin:0 0 9px}main{padding-top:14px}.intro{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;border:1px solid #cddfd5;border-radius:12px;padding:15px;break-inside:avoid}.intro svg{width:135px;height:135px}.tracking{direction:ltr;unicode-bidi:embed;font:700 17px monospace;overflow-wrap:anywhere;color:#065844}.line{display:flex;gap:12px;padding:5px 0;border-bottom:1px solid #e3eae6;break-inside:avoid}.line span{min-width:135px;color:#52675b}.line strong{font-weight:650;overflow-wrap:anywhere;white-space:pre-wrap}section{margin-top:15px;border:1px solid #d7e5dd;border-radius:10px;padding:12px;break-inside:auto}section h2{border-bottom:1px solid #d7e5dd;padding-bottom:7px}.description,.event p{white-space:pre-wrap;overflow-wrap:anywhere}.description{padding:9px;background:#f5faf7;border-radius:7px}.event{padding:7px 12px;border-right:3px solid #087f67;margin:9px 0;break-inside:avoid}.event small{display:block;color:#60776b}footer{margin-top:20px;border-top:1px solid #dce6df;padding:11px 0;font-size:10px;color:#657c70;text-align:center}.print-control{margin:16px auto 0;padding:11px 20px;border:0;background:#087f67;color:white;border-radius:9px;font:inherit;cursor:pointer}@media print{.print-control{display:none}section,.intro{border-color:#b6c8be}body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body>'+
 '<header><img src="/brand-khatyar.png" alt="لوگوی خطیار"><div><h1>'+htmlEsc(title)+'</h1><p>سامانه مدیریت و نظارت خطیار</p></div></header><main>'+
 '<div class="intro"><div><div>کد رهگیری</div><div class="tracking">'+htmlEsc(code)+'</div><p>کد را برای پیگیری پرونده نزد خود نگهداری کنید.</p></div>'+qr+'</div>'+
 details+'</main><footer>تهیه‌شده در سامانه خطیار — '+htmlEsc(date(now()))+'</footer>'+
 '<button type="button" class="print-control" onclick="window.print()">چاپ / ذخیره به‌صورت PDF</button></body></html>';
 const pop=window.open('','_blank');
 if(!pop){window.print();return;}
 pop.document.open();pop.document.write(html);pop.document.close();pop.focus();
}
function SchoolMap({school}){
 const host=useRef(null),[error,E]=useState('');
 const lat=Number(school.latitude),lng=Number(school.longitude);
 const valid=school.latitude!=null&&school.longitude!=null&&String(school.latitude).trim()!==''&&String(school.longitude).trim()!==''&&Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=90&&Math.abs(lng)<=180&&!(lat===0&&lng===0);
 useEffect(()=>{E('');if(!valid||!host.current)return;if(!window.L){E('کتابخانه نقشه در دسترس نیست');return;}let map;let timer;try{const L=window.L;map=L.map(host.current,{scrollWheelZoom:false}).setView([lat,lng],16);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);const marker=L.marker([lat,lng]).addTo(map);const title=document.createElement('span');title.textContent=school.name||'مدرسه';marker.bindTooltip(title);timer=setTimeout(()=>map.invalidateSize(),100);}catch(e){E('نمایش نقشه امکان‌پذیر نیست');}return()=>{clearTimeout(timer);if(map)map.remove();};},[lat,lng,valid,school.name]);
 return h('section',{className:'sc-card sc-school-map'},h('h4',null,'موقعیت مدرسه روی نقشه'),valid?h('div',null,h('a',{href:'https://www.openstreetmap.org/?mlat='+encodeURIComponent(lat)+'&mlon='+encodeURIComponent(lng)+'#map=16/'+lat+'/'+lng,target:'_blank',rel:'noopener noreferrer'},'نمایش در نقشه خارجی'),h('div',{ref:host,style:{height:320,width:'100%',borderRadius:12},'aria-label':'نقشه موقعیت مدرسه'}),error&&h('p',{role:'alert'},error)):h('p',null,'موقعیت جغرافیایی مدرسه ثبت نشده است'));
}
function VehiclePlateLookup({get,selected,onConfirm}){
 const [plate,P]=useState({plate_two:'',plate_letter:'',plate_three:'',plate_region_code:''});
 const [result,R]=useState(null),[error,E]=useState(''),[loading,L]=useState(false);
 const letters=['ب','ج','د','س','ص','ط','ق','ل','م','ن','و','هـ','ی','ع','ک','الف','پ','ث','ش','ز','ف','گ','ژ','ت'];
 const digits=(key,max)=>h('input',{className:'sc-iran-plate-digit',type:'text',inputMode:'numeric',dir:'ltr',maxLength:max,
  value:fa(plate[key]),placeholder:'۰'.repeat(max),'aria-label':key==='plate_two'?'دو رقم اول پلاک':key==='plate_three'?'سه رقم اصلی پلاک':'کد دو رقمی ایران',
  onChange:e=>{const value=en(e.target.value).replace(/\D/g,'').slice(0,max);P(p=>({...p,[key]:value}));R(null);onConfirm(null);E('');}});
 const lookup=async()=>{if(!/^\d{2}$/.test(plate.plate_two)||!plate.plate_letter||!/^\d{3}$/.test(plate.plate_three)||!/^\d{2}$/.test(plate.plate_region_code)){E('همهٔ بخش‌های پلاک را کامل وارد کنید.');return;}L(true);E('');R(null);onConfirm(null);try{const q=new URLSearchParams(plate);const data=await get('/school-complaints/vehicles/lookup?'+q);if(!data?.found||!data.vehicle){E('خودرویی با این پلاک در فهرست سرویس مدارس پیدا نشد.');return;}R(data.vehicle);}catch(e){E(errorText(e));}finally{L(false);}};
 return h('section',{className:'sc-vehicle-lookup','aria-label':'استعلام مشخصات خودروی سرویس'},
  h('div',{className:'sc-vehicle-lookup-head'},h('div',null,h('strong',null,'استعلام خودروی سرویس'),h('small',null,'پلاک را دقیقاً مطابق کارت خودرو وارد کنید.')),selected&&h('span',{className:'sc-vehicle-confirmed','role':'status'},'خودرو تأیید شد')),
  h('div',{className:'sc-iran-plate','dir':'ltr'},h('div',{className:'sc-iran-plate-country'},h('span',null,'I.R.'),h('small',null,'IRAN')),digits('plate_two',2),h('select',{className:'sc-iran-plate-letter','aria-label':'حرف پلاک',value:plate.plate_letter,onChange:e=>{P(p=>({...p,plate_letter:e.target.value}));R(null);onConfirm(null);E('');}},h('option',{value:''},'حرف'),...letters.map(x=>h('option',{key:x,value:x},x))),digits('plate_three',3),h('div',{className:'sc-iran-plate-region'},h('small',null,'ایران'),digits('plate_region_code',2))),
  h('div',{className:'sc-vehicle-lookup-actions'},h('button',{type:'button',className:'sc-vehicle-lookup-button',disabled:loading,onClick:lookup},loading?'در حال بررسی پلاک…':'بررسی پلاک'),selected&&h('button',{type:'button',className:'sc-vehicle-reset-button',onClick:()=>{R(null);onConfirm(null);P({plate_two:'',plate_letter:'',plate_three:'',plate_region_code:''});}},'پاک کردن')),
  error&&h('p',{className:'sc-vehicle-lookup-error',role:'alert'},error),
  result&&h('div',{className:'sc-vehicle-result'},h('div',{className:'sc-vehicle-result-title'},h('span',null,'خودرو پیدا شد'),h('strong',{dir:'ltr'},[result.plate_two,result.plate_letter,result.plate_three,'ایران',result.plate_region_code].join(' '))),
   h('dl',null,h('div',null,h('dt',null,'نوع خودرو'),h('dd',null,result.vehicle_type||'ثبت نشده')),h('div',null,h('dt',null,'مدل'),h('dd',null,result.model_year||'ثبت نشده')),h('div',null,h('dt',null,'مالک یا راننده'),h('dd',null,result.owner_name||'در اطلاعات سپند ثبت نشده')),result.company_name&&h('div',null,h('dt',null,'شرکت'),h('dd',null,result.company_name))),
   h('button',{type:'button',className:'sc-vehicle-confirm-button',onClick:()=>{onConfirm(result);E('');}},'تأیید مشخصات این خودرو')));
}

function AccountManager({get,send}){
 const empty=()=>({id:null,username:'',display_name:'',mobile:'',password:'',can_receive:true,can_report:false,can_observe:false,is_active:true});
 const [accounts,setAccounts]=useState([]),[form,setForm]=useState(empty),[busy,setBusy]=useState(false),[err,setErr]=useState(''),[notice,setNotice]=useState('');
 const reload=async()=>{const list=await get(base+'/accounts');setAccounts(Array.isArray(list)?list:[]);};
 useEffect(()=>{reload().catch(e=>setErr(errorText(e)));},[]);
 const change=(key,value)=>setForm(f=>({...f,[key]:value}));
 const save=async()=>{
  if(busy)return;
  setBusy(true);setErr('');setNotice('');
  try{
   if(!form.display_name.trim())throw Error('نام نمایشی الزامی است');
   if(!form.id&&!form.username.trim())throw Error('نام کاربری الزامی است');
   if(!form.id&&form.password.length<12)throw Error('رمز عبور باید حداقل ۱۲ کاراکتر داشته باشد');
   await send(form.id?'PUT':'POST',base+'/accounts'+(form.id?'/'+form.id:''),form);
   await reload();setForm(empty());setNotice('اطلاعات حساب اختصاصی ذخیره شد؛ تغییر مجوز یا رمز، نشست قبلی را باطل می‌کند');
  }catch(e){setErr(errorText(e));}finally{setBusy(false);}
 };
 return h('section',{className:'sc-card sc-account-manager'},
  h('h3',null,'کاربران اختصاصی شکایات سرویس مدارس'),
  h('p',{className:'sc-help'},'این حساب‌ها مستقل از پرسنل سازمان هستند؛ در فهرست کاربران، مناطق، چارت سازمانی و حضور و غیاب ثبت نمی‌شوند. ورود از پیوند اختصاصی موجود در صفحه ورود اصلی خطیار نیز امکان‌پذیر است؛ دسترسی این حساب‌ها مستقل می‌ماند.'),
  h('p',null,h('a',{href:'/school-complaints-portal',target:'_blank',rel:'noopener noreferrer'},'باز کردن صفحه ورود اختصاصی شکایات')),
  err&&h('p',{role:'alert',className:'sc-alert'},err),
  notice&&h('p',{role:'status',className:'sc-success'},notice),
  h('div',{className:'sc-grid'},
   field('نام و نام خانوادگی نمایشی',{value:form.display_name,maxLength:200,onChange:e=>change('display_name',e.target.value)}),
   field('نام کاربری لاتین',{value:form.username,maxLength:100,disabled:!!form.id,autoComplete:'off',onChange:e=>change('username',e.target.value)}),
   field('موبایل اعلان‌ها (اختیاری)',{value:form.mobile||'',inputMode:'tel',maxLength:13,dir:'ltr',placeholder:'09123456789',onChange:e=>change('mobile',e.target.value)}),
   field(form.id?'رمز جدید (خالی = بدون تغییر)':'رمز عبور اولیه (حداقل ۱۲ کاراکتر)',{type:'password',value:form.password,maxLength:128,autoComplete:'new-password',onChange:e=>change('password',e.target.value)})),
  h('div',{className:'sc-toolbar'},
   ...[['can_receive','اجازه ثبت و دریافت شکایت'],['can_report','گزارش‌گیری از تمام شکایات'],['can_observe','ناظر فقط‌خواندنی؛ مشاهده همه پرونده‌ها و فرایندها'],['is_active','حساب فعال']].map(([k,title])=>h('label',{key:k},h('input',{type:'checkbox',checked:!!form[k],onChange:e=>{const checked=e.target.checked;if(k==='can_observe')setForm(f=>({...f,can_observe:checked,...(checked?{can_receive:false,can_report:true}:{})}));else change(k,checked);}}),' '+title))),
  h('div',{className:'sc-toolbar'},btn(form.id?'ذخیره تغییرات کاربر':'ایجاد کاربر اختصاصی',save,busy,true),btn('پاک‌کردن فرم',()=>{setForm(empty());setErr('');},busy)),
  h('h4',null,'فهرست حساب‌های اختصاصی'),
  accounts.length?h('div',{className:'sc-table',role:'region',tabIndex:0,'aria-label':'جدول حساب‌های اختصاصی شکایات؛ برای مشاهده ستون‌های بیشتر پیمایش کنید'},h('table',{className:'sc-responsive-table'},
    h('thead',null,h('tr',null,...['نام','نام کاربری','موبایل اعلان','ثبت شکایت','گزارش جامع','ناظر','وضعیت','عملیات'].map(v=>h('th',{key:v},v)))),
    h('tbody',null,...accounts.map(a=>h('tr',{key:a.id},
      h('td',{'data-label':'نام'},a.display_name),h('td',{'data-label':'نام کاربری',dir:'ltr'},a.username),
      h('td',{'data-label':'موبایل اعلان',dir:'ltr'},fa(a.mobile||'—')),
      h('td',{'data-label':'ثبت شکایت'},a.can_receive?'مجاز':'غیرفعال'),
      h('td',{'data-label':'گزارش جامع'},a.can_report?'مجاز':'غیرفعال'),h('td',{'data-label':'ناظر'},a.can_observe?'فقط‌خواندنی':'—'),
      h('td',{'data-label':'وضعیت'},a.is_active?'فعال':'غیرفعال'),
      h('td',{'data-label':'عملیات'},btn('ویرایش / تغییر رمز',()=>{setForm({...a,password:''});setErr('');},busy))
    ))))):h('p',null,'هنوز کاربر اختصاصی تعریف نشده است')
 );
}

const noticeStages=[
 ['created','ثبت اولیه شکایت','پس از ایجاد پرونده و صدور کد رهگیری'],
 ['start','شروع رسیدگی','وقتی مسئول رسیدگی بررسی را آغاز می‌کند'],
 ['reply','ثبت پاسخ','زمان ثبت پاسخ کارشناس'],
 ['escalate','ارجاع به مسئول','وقتی پرونده برای تصمیم به مسئول واحد ارجاع می‌شود'],
 ['return','بازگشت برای تکمیل','پس از ارجاع دوباره پرونده به رسیدگی‌کننده'],
 ['close','مختومه شدن','بعد از بسته‌شدن پرونده']
];
const noticeRecipients=[['complainant','شاکی'],['company','شرکت سرویس‌دهنده'],['operator','کاربر ثبت و دریافت شکایت'],['reviewer','کارشناس رسیدگی'],['supervisor','مسئول واحد']];
function NotificationSettings({value,onChange}){
 const current=value||{};
 const toggle=(stage,recipient,channel,checked)=>{
  const next={...current,[stage]:{...(current[stage]||{}),[recipient]:{...((current[stage]||{})[recipient]||{}),[channel]:checked}}};
  onChange(next);
 };
 const count=noticeStages.reduce((n,[stage])=>n+noticeRecipients.reduce((m,[recipient])=>m+['sms','bale'].filter(channel=>current[stage]?.[recipient]?.[channel]===true).length,0),0);
 return h('section',{className:'sc-notification-settings','aria-labelledby':'sc-notification-heading'},
   h('div',{className:'sc-notification-heading'},
     h('div',null,h('h3',{id:'sc-notification-heading'},'اطلاع‌رسانی مرحله‌ای شکایات'),
       h('p',{className:'sc-help'},'برای هر مرحله، مخاطب و روش ارسال را مستقل فعال کنید. همه گزینه‌ها به‌صورت پیش‌فرض خاموش هستند.')),
     h('span',{className:'sc-notification-total',role:'status'},fa(count)+' مسیر فعال')),
   h('div',{className:'sc-notification-list'},...noticeStages.map(([stage,title,help],index)=>
     h('section',{key:stage,className:'sc-notification-stage'},
       h('header',{className:'sc-notification-stage-head'},
         h('span',{className:'sc-notification-step'},fa(index+1)),
         h('div',null,h('h4',null,title),h('p',null,help))),
       h('div',{className:'sc-notification-recipients'},...noticeRecipients.map(([recipient,label])=>
         h('div',{key:recipient,className:'sc-notification-recipient'},
           h('strong',null,label),
           ...[['sms','پیامک نگین'],['bale','ربات بله']].map(([channel,method])=>
             h('label',{key:channel,className:'sc-notification-switch'},
               h('input',{type:'checkbox',checked:current[stage]?.[recipient]?.[channel]===true,
                 onChange:e=>toggle(stage,recipient,channel,e.target.checked),'aria-label':title+'، '+label+'، '+method}),
               h('span',null,method))))))))),
   h('p',{className:'sc-help sc-notification-footnote'},'ارسال فقط برای شماره موبایل معتبر انجام می‌شود. دریافت پیام بله به اتصال قبلی شماره به ربات نیاز دارد. پیام‌ها فاقد متن محرمانه شکایت هستند و وضعیت ارسال در صف ثبت می‌شود.'));
}
function ComplaintClock({value,onChange}){
 return h('input',{className:'input',type:'text',inputMode:'numeric',dir:'ltr',maxLength:5,
  placeholder:'۰۰:۰۰','aria-label':'ساعت دریافت',value:fa(value),
  onChange:e=>onChange(en(e.target.value).replace(/[^0-9:]/g,''))});
}
function ReceptionEditor({record,DatePicker,onSave,busy}){
 const original=String(record.received_at||'').replace(' ','T').slice(0,16);
 const [kind,Kind]=useState(record.reception_type||'');
 const [value,Value]=useState(original);
 return h('section',{className:'sc-card sc-no-print'},
   h('h4',null,'اصلاح اطلاعات دریافت شکایت'),
   h('p',{className:'sc-wizard-help'},'اصلاحات در سابقه حسابرسی ثبت می‌شوند و تاریخ ثبت سیستمی پرونده بدون تغییر می‌ماند.'),
   h('div',{className:'sc-grid'},
     select('نوع دریافت',kind,Kind,[['','انتخاب کنید'],['phone','تلفنی'],['in_person','حضوری']]),
     h('label',{className:'sc-field'},h('span',null,'تاریخ دریافت'),
       DatePicker?h(DatePicker,{value:value.slice(0,10),portal:true,onChange:v=>Value((v||value.slice(0,10))+value.slice(10))}):
         h('p',{role:'alert'},'تقویم بارگذاری نشده است')),
     h('label',{className:'sc-field'},h('span',null,'ساعت دریافت'),
       h(ComplaintClock,{value:value.slice(11,16),onChange:v=>Value(value.slice(0,11)+v)}))),
   btn('ذخیره اصلاحات',()=>onSave({reception_type:kind,received_at:value.replace('T',' ')+':00'}),busy||!DatePicker||!kind||!validTimestamp(value),true));
}
function Module({get,send,DatePicker,publicComplainant=false,complainantMobile='',complainantName='',complainantProfile={},onProfileChange=()=>{}}){
 const [access,A]=useState(null),[tab,T]=useState(publicComplainant?'mine':'dashboard'),[err,E]=useState(''),[msg,M]=useState(''),[busy,B]=useState(false),[refresh,F]=useState(0),[stats,S]=useState(null);
 const [draft,D]=useState(()=>fresh(publicComplainant?complainantProfile:{})),[step,J]=useState(0),[topics,Topics]=useState([]),[related,C]=useState([]),[detail,Q]=useState(null),[note,N]=useState(''),[act,Act]=useState('note'),[audience,Audience]=useState(['official']);
 const [files,Files]=useState([]),[filterTopics,FilterTopics]=useState([]);
 const [receipt,Receipt]=useState(null),[inboxStats,InboxStats]=useState(null);
 const [filters,G]=useState({}),[page,P]=useState(1),[data,V]=useState(null),[config,K]=useState(null),[people,People]=useState({});
 const running=useRef(false), requestKey=useRef(null);
 // After a wizard transition, announce the new step and put keyboard focus on its heading.
 useEffect(()=>{if(tab!=='receive')return;document.getElementById('sc-wizard-heading')?.focus({preventScroll:true});},[step,tab]);
 // Put validation/network errors in the keyboard reading order; role=alert also announces them.
 useEffect(()=>{if(!err)return;document.querySelector('.sc-module > .sc-alert')?.focus({preventScroll:true});},[err]);
 const set=(key,val)=>D(d=>({...d,[key]:val}));
 useEffect(()=>{if(publicComplainant&&complainantMobile)D(d=>d.phone===complainantMobile?d:{...d,phone:complainantMobile,complainant_type:'parent'});},[publicComplainant,complainantMobile]);
 const perform=async fn=>{if(running.current)return;running.current=true;B(true);E('');M('');try{await fn();}catch(e){E(errorText(e));}finally{running.current=false;B(false);}};
 const query=(p)=>new URLSearchParams({...Object.fromEntries(Object.entries(filters).filter(([k,v])=>!k.endsWith('_label')&&v!==''&&v!=null)),...(p?{page:String(p),page_size:'25'}:{})}).toString();
 useEffect(()=>{let live=true;if(publicComplainant){A({allowed:true,receive:true,public:true});return()=>{live=false;};}get(base+'/access').then(a=>{if(live)A(a);}).catch(e=>{if(live)E(errorText(e));});return()=>{live=false;};},[]);
 useEffect(()=>{if(!access?.allowed)return;let live=true;E('');const load=async()=>{if(publicComplainant&&tab==='mine'){const rows=await get(base+'/my');if(live)V({rows,total:rows.length});}else if(tab==='dashboard'){S(null);const x=await get(base+'/dashboard?'+query());if(live)S(x);}else if(tab==='receive'){const x=await get(base+'/topics');if(live)Topics(x);}else if(tab==='inbox'||tab==='search'){V(null);const x=await get(base+'/'+tab+'?'+query(page));if(live)V(x);if(live&&tab==='inbox')InboxStats(x.metrics||x.summary||null);}else if(tab==='settings'){const x=await get(base+'/settings');if(live)K({...x,receivers:x.receivers||[],reporters:x.reporters||[],topics:x.topics||[],review_hours:x.review_hours||24,supervisor_hours:x.supervisor_hours||24,auto_escalate_hours:x.auto_escalate_hours||0,copy_notifications_to_observers:x.copy_notifications_to_observers===true,require_supervisor:x.require_supervisor!==false});}};const timeout=setTimeout(()=>load().catch(e=>{if(live)E(errorText(e));}),tab==='search'||tab==='inbox'?250:0);return()=>{live=false;clearTimeout(timeout);};},[access,tab,refresh,page,filters]);
 useEffect(()=>{if(!draft.school_id)return;let live=true;C([]);get(base+'/companies?school_id='+encodeURIComponent(draft.school_id)).then(x=>{if(live){const companies=Array.isArray(x)?x:[];C(companies);const preferred=companies.find(item=>String(item.id)===String(draft.company_id))||companies[0]||null;D(d=>String(d.school_id)===String(draft.school_id)?{...d,company_id:preferred?.id||'',company_snapshot:preferred||{}}:d);}}).catch(e=>{if(live)E(errorText(e));});return()=>{live=false;};},[draft.school_id]);
 const chooseStudent=student=>{const vehicle=student.service_vehicle_snapshot||null,school=student.school_snapshot||{};D(d=>({...d,student_national_code:student.national_code||'',school_id:school.id||'',school_snapshot:school,company_id:'',company_snapshot:{},vehicle_check_enabled:!!vehicle,service_vehicle_id:vehicle?.id||null,service_vehicle_snapshot:vehicle}));C([]);E('');};
 // Re-entering the current tab must refresh its data too. In the complainant
 // portal this matters after returning from a newly created complaint detail.
 const go=t=>{Q(null);E('');M('');G({});P(1);if(t===tab)F(n=>n+1);T(t);};
 const open=id=>perform(async()=>{Q(await get(base+'/'+id));Files(await get(base+'/'+id+'/attachments'));N('');Act('note');});
 useEffect(()=>{if(!access?.allowed)return;let live=true;get(base+'/topics').then(x=>{if(live)FilterTopics(Array.isArray(x)?x:[]);}).catch(()=>{});return()=>{live=false;};},[access,refresh]);
 const upload=(id,file)=>perform(async()=>{if(!file)return;if(file.size>3*1024*1024)throw Error('حداکثر حجم فایل ۳ مگابایت است');if(!['image/jpeg','image/png','application/pdf'].includes(file.type))throw Error('فرمت فایل مجاز نیست');const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(Error('خواندن فایل ناموفق بود'));reader.readAsDataURL(file);});await send('POST',base+'/'+id+'/attachments',{filename:file.name,content:data});Files(await get(base+'/'+id+'/attachments'));M('مستند ثبت شد');});
 const download=(id,aid)=>perform(async()=>{const x=await get(base+'/'+id+'/attachments/'+aid);const bytes=Uint8Array.from(atob(x.content),c=>c.charCodeAt(0));const url=URL.createObjectURL(new Blob([bytes],{type:x.mime}));const a=document.createElement('a');a.href=url;a.download=x.filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
 const deadline=x=>x.status==='closed'?'پایان یافته':x.remaining_minutes==null?'—':(Number(x.remaining_minutes)<0?'تأخیر: ':'باقی‌مانده: ')+fa(Math.abs(Number(x.remaining_minutes)))+' دقیقه';
 const verifyStep=(at=step)=>{const phone=en(draft.phone).trim().replace(/[\s()-]/g,'');if(at===0){if(!publicComplainant&&!['phone','in_person'].includes(draft.reception_type))throw Error('نوع دریافت شکایت (تلفنی یا حضوری) را انتخاب کنید');if(!draft.first_name.trim()||!draft.last_name.trim()||(draft.complainant_type==='parent'&&!draft.address.trim()))throw Error('نام، نام خانوادگی و نشانی شاکی را کامل کنید');if(draft.complainant_type==='parent'&&draft.vehicle_check_enabled&&!draft.service_vehicle_id)throw Error('برای افزودن مشخصات خودرو، پلاک را بررسی و خودرو را تأیید کنید.');if(!publicComplainant&&!(draft.complainant_type==='driver'?/^09\d{9}$/:/^0[1-9]\d{9}$/).test(phone))throw Error(draft.complainant_type==='driver'?'شماره همراه راننده باید ۱۱ رقم و با ۰۹ شروع شود':'شماره تماس والدین باید ۱۱ رقم و با ۰ شروع شود');}if(!publicComplainant&&at===0&&validTimestamp(draft.received_at)&&draft.received_at>now())throw Error('تاریخ دریافت شکایت نمی‌تواند در آینده باشد');if(at===1&&!draft.school_id)throw Error('مدرسه را انتخاب کنید');if(at===2&&!draft.company_id)throw Error('شرکت سرویس‌دهنده را انتخاب کنید');if(at===3){if((!publicComplainant&&!validTimestamp(draft.received_at))||!draft.subject||!draft.body.trim()||(draft.subject==='سایر'&&!draft.custom_subject.trim()))throw Error('تاریخ، ساعت، موضوع و متن شکایت را کامل کنید');}};
 const advance=()=>{try{verifyStep();E('');J(n=>Math.min(n+1,4));}catch(e){E(errorText(e));}};
 const register=()=>perform(async()=>{for(let i=0;i<4;i++){try{verifyStep(i);}catch(e){J(i);throw e;}}if(!requestKey.current)requestKey.current=crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');const payload={...draft};if(publicComplainant)delete payload.received_at;const result=await send('POST',publicComplainant?base+'/submit':base,{...payload,complainant_type:publicComplainant?'parent':draft.complainant_type,reception_type:publicComplainant?'direct':draft.reception_type,submission_key:requestKey.current,phone:publicComplainant?complainantMobile:en(draft.phone).trim(),address:draft.complainant_type==='parent'?draft.address:'',service_vehicle_id:draft.vehicle_check_enabled?draft.service_vehicle_id:null,...(!publicComplainant?{received_at:draft.received_at.replace('T',' ')+':00'}:{})});requestKey.current=null;Receipt({...draft,...result,phone:publicComplainant?complainantMobile:draft.phone,received_at:result.received_at||draft.received_at.replace('T',' ')+':00'});M('شکایت با موفقیت ثبت شد');if(publicComplainant){const profile={...complainantProfile,first_name:draft.first_name,last_name:draft.last_name,address:draft.address,mobile:complainantMobile,profile_complete:true};onProfileChange(profile);D(fresh(profile));}else D(fresh());J(0);});
 const filt=(k,v)=>{P(1);G(f=>({...f,[k]:v}));};
 const name=x=>[x.first_name,x.last_name].filter(Boolean).join(' ');
 const print=()=>window.print();
 const savePdf=(item,receipt=false)=>perform(async()=>{if(!window.KhatyarSchoolPdf)throw Error('موتور PDF بارگذاری نشده است؛ صفحه را بازآوری کنید');const progress=window.KhatyarLongOperation;const job=progress?.begin('در حال تهیه فایل PDF',{delay:0,stage:'در حال آماده‌سازی صفحات و تصاویر PDF…'});try{if(job!=null)await new Promise(resolve=>setTimeout(resolve,0));await window.KhatyarSchoolPdf.download(receipt?item:{...item,attachments:files},{receipt,onProgress:(done,total)=>{if(job!=null)progress.update(job,{stage:done>=total?'صفحات PDF آماده شدند؛ در حال ساخت فایل نهایی…':'در حال پردازش صفحه '+String(done+1)+' از '+String(total)+' فایل PDF…'});}});M('فایل PDF آماده شد');}finally{if(job!=null)progress.end(job);}});
 const exportRows=()=>perform(async()=>{if(!window.XLSX)throw Error('کتابخانه Excel موجود نیست');const progress=window.KhatyarLongOperation;const job=progress?.begin('در حال تهیه خروجی اکسل',{delay:0,stage:'در حال دریافت ردیف‌های گزارش…'});try{if(job!=null)await new Promise(resolve=>setTimeout(resolve,0));let all=[],p=1,total=0;do{const x=await get(base+'/'+tab+'?'+query(p));if(!Array.isArray(x.rows))throw Error('ساختار گزارش معتبر نیست');total=Number(x.total);if(!Number.isSafeInteger(total)||total<0||total<all.length+x.rows.length)throw Error('تعداد ردیف‌های گزارش معتبر نیست؛ خروجی برای جلوگیری از فایل ناقص متوقف شد');if(total>10000)throw Error('بازه گزارش را محدود کنید (حداکثر ده هزار ردیف)');all.push(...x.rows);if(job!=null)progress.update(job,{stage:'دریافت '+String(all.length)+' ردیف از گزارش…'});if(all.length>10000)throw Error('بازه گزارش را محدود کنید (حداکثر ده هزار ردیف)');if(!x.rows.length)break;p++;}while(all.length<total);if(all.length!==total)throw Error('دریافت همه ردیف‌های گزارش کامل نشد؛ فایل ناقص ایجاد نمی‌شود');const safe=v=>typeof v==='string'&&/^[=+@\-\t\r]/.test(v)?"'"+v:v;if(job!=null){progress.update(job,{stage:'در حال آماده‌سازی '+String(all.length)+' ردیف اکسل…'});await new Promise(resolve=>setTimeout(resolve,0));}const rows=[];for(let i=0;i<all.length;i+=250){for(const x of all.slice(i,i+250))rows.push({'کد رهگیری':x.tracking_code,'شاکی':safe(name(x)),'تلفن':safe(String(x.phone||'')),'مدرسه':safe(x.school_name),'شرکت':safe(x.company_name),'موضوع':safe(x.subject),'وضعیت':labels[x.status]||x.status,'نوع دریافت':receptionLabel(x.reception_type),'تاریخ دریافت':date(x.received_at),'تاریخ ثبت':date(x.created_at),'مهلت':date(x.due_at)});if(job!=null){progress.update(job,{stage:'آماده‌سازی '+String(rows.length)+' از '+String(all.length)+' ردیف اکسل…'});await new Promise(resolve=>setTimeout(resolve,0));}}const ws=XLSX.utils.json_to_sheet(rows);ws['!cols']=Array.from({length:11},()=>({wch:25}));if(ws['!ref'])ws['!autofilter']={ref:ws['!ref']};const wb=XLSX.utils.book_new();wb.Workbook={Views:[{RTL:true}]};XLSX.utils.book_append_sheet(wb,ws,'شکایات');const addSummary=(title,key,label)=>{const counts=new Map();for(const x of all){const k=String(label(x[key])||'نامشخص');counts.set(k,(counts.get(k)||0)+1);}const sheet=XLSX.utils.aoa_to_sheet([[title,'تعداد'],...Array.from(counts.entries()).sort((a,b)=>b[1]-a[1])]);sheet['!cols']=[{wch:40},{wch:16}];sheet['!autofilter']={ref:sheet['!ref']};XLSX.utils.book_append_sheet(wb,sheet,title);};if(job!=null){progress.update(job,{stage:'در حال تولید برگه‌های آماری…'});await new Promise(resolve=>setTimeout(resolve,0));}addSummary('آمار وضعیت','status',v=>labels[v]||v);addSummary('آمار مدارس','school_name',safe);addSummary('آمار شرکت‌ها','company_name',safe);addSummary('آمار موضوعات','subject',safe);addSummary('نوع دریافت','reception_type',receptionLabel);addSummary('نوع شاکی','complainant_type',v=>v==='parent'?'والدین':'رانندگان');if(job!=null){progress.update(job,{stage:'در حال ساخت و ذخیره فایل Excel…'});await new Promise(resolve=>setTimeout(resolve,0));}XLSX.writeFile(wb,'school-complaints.xlsx');}finally{if(job!=null)progress.end(job);}});
 const loadFallback=message=>err?h('section',{className:'sc-card sc-error-state',role:'status'},h('h3',null,'دریافت اطلاعات انجام نشد'),h('p',null,'برای ادامه، اتصال را بررسی و دوباره تلاش کنید.'),btn('تلاش مجدد',()=>F(n=>n+1),busy,true)):h('div',{className:'sc-loading-panel',role:'status','aria-live':'polite'},h('span',{className:'sc-loading-spinner','aria-hidden':'true'}),h('p',null,message));
 const content=()=>{
  if(detail){const d=detail;const own=d.can_act===true&&d.status!=='closed';return h('div',{className:'sc-case-workspace'},h('div',{className:'sc-toolbar sc-case-toolbar sc-no-print'},btn('بازگشت',()=>Q(null)),btn('چاپ پرونده',()=>printOrganization(d)),btn('دریافت PDF مستقل',()=>savePdf(d),busy)),h('h3',{className:'sc-case-heading'},'پرونده '+d.tracking_code),h('div',{className:'sc-case-qr'},h(QR,{code:d.tracking_code}),h('div',null,h('strong',{dir:'ltr',className:'sc-code'},d.tracking_code),h('p',{className:'sc-help'},'برای پیگیری، کد رهگیری را در بخش جستجوی شکایات وارد کنید'))),h('p',null,labels[d.status],d.overdue?' | دارای تأخیر':'',' | مهلت: '+date(d.due_at)),h('p',null,'مسئول فعلی: '+(d.assigned_name||'—')+' | '+deadline(d)),h('p',null,'مهلت کلی: '+date(d.overall_due_at)+' | '+deadline({...d,remaining_minutes:d.overall_remaining_minutes})),d.overall_overdue&&h('p',{className:'sc-overdue'},'مهلت کلی پرونده سپری شده است'),h('section',{className:'sc-card'},h('h4',null,'مشخصات شاکی'),h('p',null,name(d)+' — '+fa(d.phone)),h('p',null,d.address)),h('section',{className:'sc-card'},h('h4',null,'مدرسه'),h(Snapshot,{value:d.school_snapshot||{},fields:schoolFields})),h('section',{className:'sc-card'},h('h4',null,'شرکت'),h(Snapshot,{value:d.company_snapshot||{},fields:companyFields})),d.student_snapshot&&h('section',{className:'sc-card sc-student-snapshot'},h('h4',null,'اطلاعات دانش‌آموز از سپند'),h('dl',{className:'sc-wizard-facts'},...Object.entries({'کد ملی دانش‌آموز':d.student_snapshot.national_code||d.student_national_code,'پایه':d.student_snapshot.grade,'جنسیت':d.student_snapshot.gender,'وضعیت درخواست سرویس':d.student_snapshot.service_request_status,'نوع سرویس':d.student_snapshot.service_type,'مدرسه ثبت‌شده در سپند':d.student_snapshot.school_name,'کد مدرسه':d.student_snapshot.school_code,'کد ملی راننده':d.student_snapshot.driver_national_code,'راننده':d.student_snapshot.driver_name,'شناسه ملی شرکت':d.student_snapshot.company_national_id}).filter(([,value])=>value).map(([label,value])=>summary(label,label==='کد ملی دانش‌آموز'||label==='کد مدرسه'||label==='کد ملی راننده'?fa(value):value))),d.student_snapshot.service_vehicle&&h('p',null,'خودروی مرتبط: '+[d.student_snapshot.service_vehicle.plate_two,d.student_snapshot.service_vehicle.plate_letter,d.student_snapshot.service_vehicle.plate_three,'ایران',d.student_snapshot.service_vehicle.plate_region_code].filter(Boolean).join(' '))),h('section',{className:'sc-card'},h('h4',null,d.subject),h('p',{className:'sc-long'},d.body),h('p',null,'نوع دریافت: '+receptionLabel(d.reception_type)),h('p',null,'دریافت: '+date(d.received_at)),h('p',null,'ثبت: '+date(d.created_at)),h('p',null,'پایان رسیدگی: '+date(d.closed_at))),d.can_edit_reception&&h(ReceptionEditor,{key:d.id+'-'+d.received_at,record:d,DatePicker,busy,onSave:values=>perform(async()=>{await send('PATCH',base+'/'+d.id+'/reception',values);Q(await get(base+'/'+d.id));F(x=>x+1);M('اطلاعات دریافت اصلاح و در سابقه حسابرسی ثبت شد');})}),h('section',{className:'sc-card'},h('h4',null,'سابقه اصلاح دریافت'),...(d.reception_audit||[]).map((x,i)=>h('p',{key:i},'شناسه کاربر: '+fa(x.actor_id)+' | '+receptionLabel(x.old_reception_type)+' ← '+receptionLabel(x.new_reception_type)+' | '+date(x.old_received_at)+' ← '+date(x.new_received_at)+' | '+date(x.changed_at))),!(d.reception_audit||[]).length&&h('p',null,'اصلاحی ثبت نشده است')),h('section',{className:'sc-card'},h('h4',null,'مستندات پرونده'),files.length?files.map(x=>h('div',{key:x.id,className:'sc-toolbar'},h('span',null,x.filename+' — '+fa(Math.ceil(x.byte_size/1024))+' کیلوبایت'),btn('دریافت',()=>download(d.id,x.id),busy))):h('p',null,'مستندی ثبت نشده است'),d.can_attach&&h('label',{className:'sc-field sc-no-print'},'افزودن مستند (PDF یا تصویر، حداکثر ۳ مگابایت)',h('input',{type:'file',accept:'.pdf,.jpg,.jpeg,.png',disabled:busy,onChange:e=>{const file=e.target.files[0];e.target.value='';upload(d.id,file);}}))),processTimeline(d.events||[]),own&&h('section',{className:'sc-card sc-no-print'},select('عملیات',act,v=>{Act(v);Audience(v==='reply'?['official','complainant']:['official']);},Object.entries(actions).filter(([k])=>(d.allowed_actions||[]).includes(k))),h('textarea',{className:'input',rows:4,value:note,onChange:e=>N(e.target.value),placeholder:'توضیحات عملیات'}),h('fieldset',{className:'sc-visibility-picker'},h('legend',null,'نمایش این یادداشت / پاسخ برای'),...[[ 'official','مسئولان رسیدگی'],['company','شرکت سرویس‌دهنده'],['complainant','شاکی']].map(([key,label])=>h('label',{key},h('input',{type:'checkbox',checked:audience.includes(key),onChange:e=>Audience(v=>e.target.checked?[...new Set([...v,key])]:v.filter(x=>x!==key))}),label))),btn('ثبت عملیات',()=>perform(async()=>{await send('POST',base+'/'+d.id+'/action',{action:act,body:note,visibility:audience});Q(await get(base+'/'+d.id));N('');Audience(['official']);F(x=>x+1);M('عملیات ثبت شد');}),busy,true))); }
  if(publicComplainant&&tab==='mine'){
   if(!data)return loadFallback('در حال دریافت پرونده‌های شما…');
   const rows=data.rows||[],active=rows.filter(x=>x.status!=='closed').length,answered=rows.filter(x=>x.status==='answered').length,closed=rows.filter(x=>x.status==='closed').length;
   const statusClass=status=>['pending','in_progress','answered','closed'].includes(status)?status:'other';
   const copyCode=code=>perform(async()=>{try{await navigator.clipboard.writeText(fa(code));M('کد رهگیری کپی شد');}catch(_){throw Error('کپی خودکار در این مرورگر در دسترس نیست؛ کد را انتخاب و کپی کنید.');}});
   return h('div',{className:'sc-portal-dashboard'},
    h('section',{className:'sc-portal-welcome'},h('div',null,h('span',{className:'sc-portal-eyebrow'},'فضای پیگیری شما'),h('h3',null,complainantName?'سلام '+complainantName:'سلام، خوش آمدید'),h('p',null,'ثبت شکایت تازه یا پیگیری مرحله‌به‌مرحلهٔ پرونده‌های قبلی در همین‌جا انجام می‌شود.'),h('div',{className:'sc-portal-profile'},h('span',null,'حساب تأییدشده'),h('strong',{dir:'ltr'},complainantMobile||'—'))),h('div',{className:'sc-portal-welcome-mark','aria-hidden':'true'},'ش')),
    (complainantProfile.students||[]).length?h('section',{className:'sc-portal-student-overview','aria-label':'دانش‌آموزان و سرویس‌های ثبت‌شده در سپند'},h('div',{className:'sc-portal-students-heading'},h('h3',null,'دانش‌آموزان و سرویس‌های شما'),h('p',null,'براساس شماره همراه تأییدشدهٔ حساب')),...(complainantProfile.students||[]).map(student=>h('article',{key:student.national_code,className:'sc-portal-student-summary'},h('div',null,h('strong',null,'کد ملی دانش‌آموز '+fa(student.national_code)),h('span',null,(student.school_name||student.school_snapshot?.name||'مدرسه ثبت نشده')+' · '+(student.grade||'پایه ثبت نشده'))),h('div',null,h('strong',null,student.service_vehicle_snapshot?[student.service_vehicle_snapshot.plate_two,student.service_vehicle_snapshot.plate_letter,student.service_vehicle_snapshot.plate_three,'ایران',student.service_vehicle_snapshot.plate_region_code].filter(Boolean).join(' '):'سرویس تخصیص‌یافته ثبت نشده'),h('span',null,student.driver_name||student.driver_national_code?'راننده در اطلاعات سپند موجود است':'اطلاعات راننده موجود نیست'))),h('small',null,student.service_request_status||'وضعیت درخواست ثبت نشده'))):null,
    h('section',{className:'sc-portal-overview','aria-label':'خلاصه پرونده‌های من'},
     h('article',{className:'sc-portal-stat'},h('span',null,'همهٔ شکایت‌ها'),h('strong',null,fa(rows.length)),h('small',null,'پرونده ثبت‌شده')),
     h('article',{className:'sc-portal-stat is-active'},h('span',null,'در حال پیگیری'),h('strong',null,fa(active)),h('small',null,'پرونده باز')),
     h('article',{className:'sc-portal-stat is-answered'},h('span',null,'پاسخ داده‌شده'),h('strong',null,fa(answered)),h('small',null,'منتظر مشاهده یا ادامه')),
     h('article',{className:'sc-portal-stat is-closed'},h('span',null,'مختومه'),h('strong',null,fa(closed)),h('small',null,'رسیدگی پایان‌یافته'))),
    h('div',{className:'sc-portal-section-head'},h('div',null,h('h3',null,'پرونده‌های من'),h('p',null,'کد رهگیری، وضعیت فعلی و تاریخچهٔ عمومی رسیدگی را ببینید.')),btn('ثبت شکایت جدید',()=>{Receipt(null);go('receive');},busy,true)),
    rows.length?h('div',{className:'sc-portal-cases'},...rows.map((x,i)=>h('article',{key:x.tracking_code||i,className:'sc-portal-case'},
      h('header',{className:'sc-portal-case-head'},h('div',null,h('span',{className:'sc-portal-case-kicker'},'پروندهٔ شکایت'),h('h4',null,x.subject||'شکایت سرویس مدارس')),h('span',{className:'sc-portal-status status-'+statusClass(x.status)},labels[x.status]||'در حال رسیدگی')),
      h('div',{className:'sc-portal-case-facts'},h('div',{className:'sc-portal-tracking'},h('span',null,'کد رهگیری'),h('strong',{dir:'ltr'},x.tracking_code||'—'),x.tracking_code&&h('button',{type:'button',className:'sc-portal-copy',onClick:()=>copyCode(x.tracking_code),disabled:busy,'aria-label':'کپی کد رهگیری '+x.tracking_code},'کپی کد')),h('div',null,h('span',null,'مدرسه'),h('strong',null,x.school_name||'ثبت نشده')),h('div',null,h('span',null,'تاریخ ثبت'),h('strong',null,date(x.created_at))),h('div',null,h('span',null,'آخرین به‌روزرسانی'),h('strong',null,date(x.last_updated||x.created_at)))),
      x.student_snapshot&&h('div',{className:'sc-portal-linked-vehicle'},h('strong',null,'دانش‌آموز و سرویس سپند ثبت‌شده در پرونده'),h('span',null,'کد ملی دانش‌آموز '+fa(x.student_snapshot.national_code||x.student_national_code)),h('small',null,[x.student_snapshot.grade&&'پایه '+x.student_snapshot.grade,x.student_snapshot.school_name,x.student_snapshot.driver_name,x.student_snapshot.service_vehicle?.vehicle_type].filter(Boolean).join(' · '))),
      x.service_vehicle_snapshot&&!x.student_snapshot&&h('div',{className:'sc-portal-linked-vehicle'},h('strong',null,'خودروی اعلام‌شده'),h('span',null,[x.service_vehicle_snapshot.plate_two,x.service_vehicle_snapshot.plate_letter,x.service_vehicle_snapshot.plate_three,'ایران',x.service_vehicle_snapshot.plate_region_code].filter(Boolean).join(' ')),h('small',null,(x.service_vehicle_snapshot.vehicle_type||'نوع ثبت نشده')+' · '+(x.service_vehicle_snapshot.owner_name||'راننده ثبت نشده'))),
      processTimeline(x.history||[],true)))):
     h('div',{className:'sc-portal-empty'},h('span',{className:'sc-portal-empty-mark','aria-hidden':'true'},'✓'),h('h4',null,'هنوز شکایتی ثبت نکرده‌اید'),h('p',null,'برای شروع، شکایت سرویس مدرسه را در چند مرحله ثبت کنید. بعد از ثبت، کد رهگیری و روند رسیدگی همین‌جا نمایش داده می‌شود.'),btn('شروع ثبت شکایت',()=>go('receive'),busy,true)));
  }
  if(tab==='dashboard'){
   if(!stats)return loadFallback('در حال دریافت آمار…');
   const metric=(key,label,filter,suffix='')=>{
    const number=stats[key]==null?'—':fa(Math.round(Number(stats[key])*10)/10)+suffix;
    const content=[h('span',{key:'label'},label),h('strong',{key:'value'},number)];
    return filter?h('button',{key,type:'button',className:'sc-dashboard-metric',onClick:()=>{go('search');G(filter);}},...content):
      h('div',{key,className:'sc-dashboard-metric'},...content);
   };
   const chart=(key,title,label=v=>fa(v||'نامشخص'))=>{
    const rows=stats.charts?.[key]||[];
    const max=Math.max(1,...rows.map(row=>Number(row.total)));
    const filterFor=(row)=>{
     const value=String(row.label??'');
     if(!value)return null;
     if(key==='subject')return {subject:value};
     if(key==='status'&&labels[value])return {status:value};
     if(key==='reception'&&['phone','in_person'].includes(value))return {reception_type:value};
     if(key==='type'&&['parent','driver'].includes(value))return {complainant_type:value};
     if(key==='district')return {district:value};
     if(key==='overdue'&&Number(value)===1)return {overdue:'1'};
     return null;
    };
    return h('section',{key,className:'sc-dashboard-chart'},h('h4',null,title),
     rows.length?rows.map((row,i)=>{const caption=label(row.label),filter=filterFor(row),children=[h('span',{key:'label'},caption),h('strong',{key:'total'},fa(row.total)),h('progress',{key:'progress',max,value:Number(row.total),'aria-label':caption+'، '+fa(row.total)+' شکایت'})];return filter?h('button',{key:i,type:'button',className:'sc-chart-row sc-chart-drill','aria-label':'نمایش شکایت‌های '+caption+'، '+fa(row.total)+' مورد',onClick:()=>{go('search');G(filter);}},...children):h('div',{key:i,className:'sc-chart-row'},...children);}):
       h('p',{className:'sc-dashboard-empty'},'داده‌ای برای نمایش وجود ندارد.'));
   };
   const byMonth=v=>v?fa(String(v).replace('-','/')):'—';
   return h('div',{className:'sc-dashboard'},
    h('header',{className:'sc-dashboard-heading'},h('div',null,h('span',{className:'sc-view-eyebrow'},'مرکز کنترل رسیدگی'),h('h3',null,'داشبورد شکایات'),h('p',null,'وضعیت پرونده‌ها، مهلت‌های نزدیک و روند دریافت شکایت‌ها را یک‌جا ببینید.')),access?.receive&&btn('ثبت شکایت',()=>go('receive'),busy,true)),
    h('section',{className:'sc-dashboard-summary','aria-label':'خلاصهٔ شکایات'},
     metric('total','کل شکایات',{}),metric('today','دریافت امروز'),metric('month','دریافت این ماه'),
     metric('overdue','دارای تأخیر',{overdue:'1'})),
    h('section',{className:'sc-dashboard-stage'},h('h4',null,'وضعیت رسیدگی'),
     h('div',{className:'sc-dashboard-metrics'},
      ...Object.entries(labels).map(([key,label])=>metric(key,label,{status:key})),
      metric('overall_overdue','عبور از مهلت کلی'),
      metric('resolved_percent','تعیین تکلیف',null,'٪'),
      metric('on_time_percent','مختومه در مهلت تمام مراحل',null,'٪'),
      metric('average_resolution_minutes','میانگین زمان رسیدگی (دقیقه)'))),
    h('div',{className:'sc-dashboard-grid sc-dashboard-lead'},
     chart('month','شکایات دریافتی به تفکیک ماه',byMonth),
     chart('reception','روش دریافت شکایت',receptionLabel)),
    h('section',{className:'sc-dashboard-stage'},h('h4',null,'دریافت و نوع شاکی'),
     h('div',{className:'sc-dashboard-metrics'},
      metric('phone','تلفنی',{reception_type:'phone'}),metric('in_person','حضوری',{reception_type:'in_person'}),
      metric('reception_unknown','روش دریافت نامشخص'),
      metric('parents','والدین',{complainant_type:'parent'}),metric('drivers','رانندگان',{complainant_type:'driver'}))),
    h('details',{className:'sc-dashboard-detail-group'},h('summary',null,h('strong',null,'تحلیل موضوع و محدوده'),h('span',null,'موضوع شکایت، ناحیه، مدرسه و شرکت')),h('div',{className:'sc-dashboard-grid sc-dashboard-breakdowns'},chart('subject','موضوع شکایات'),chart('district','ناحیهٔ آموزشی'),chart('school','مدارس'),chart('company','شرکت‌ها'))),
    h('details',{className:'sc-dashboard-detail-group'},h('summary',null,h('strong',null,'تحلیل روند و مسئولیت'),h('span',null,'روز دریافت، نوع شاکی، تأخیر و مسئول پرونده')),h('div',{className:'sc-dashboard-grid sc-dashboard-breakdowns'},chart('day','روز دریافت',date),chart('type','نوع شاکی',v=>v==='parent'?'والدین':'رانندگان'),chart('overdue','وضعیت تأخیر',v=>+v?'دارای تأخیر':'بدون تأخیر'),chart('receiver','ثبت‌کنندگان'),chart('assignee','مسئولان جاری'))));
  }
  if(tab==='receive'&&receipt){return h('section',{className:'sc-card sc-receipt'},h('h3',null,'رسید ثبت شکایت'),h('p',null,'کد رهگیری پرونده'),h(QR,{code:receipt.tracking_code}),h('strong',{dir:'ltr',className:'sc-code'},receipt.tracking_code),h('div',{className:'sc-toolbar sc-no-print'},btn('کپی کد رهگیری',()=>perform(async()=>{await navigator.clipboard.writeText(receipt.tracking_code);M('کد رهگیری کپی شد');})),btn('چاپ رسید',()=>printOrganization(receipt,true)),btn('دریافت PDF رسید',()=>savePdf(receipt,true),busy),btn('مشاهده پرونده',()=>open(receipt.id),busy),btn('ثبت شکایت جدید',()=>{Receipt(null);M('');},false,true)));}
  if(tab==='receive'){
   const steps=publicComplainant?[['مشخصات شاکی','اطلاعات تماس و شرح کوتاه شاکی'],['انتخاب مدرسه','مدرسه و موقعیت آن را بررسی کنید'],['شرکت سرویس‌دهنده','شرکت مرتبط با سرویس مدرسه'],['شرح شکایت','موضوع و جزئیات اتفاق'],['بازبینی نهایی','بررسی اطلاعات و ثبت امن شکایت']]:[['دریافت و شاکی','نوع و زمان دریافت، اطلاعات شاکی'],['انتخاب مدرسه','اطلاعات و موقعیت مدرسه'],['انتخاب شرکت','شرکت سرویس‌دهنده'],['شرح شکایت','تاریخ، موضوع و متن'],['بازبینی نهایی','تأیید و صدور کد رهگیری']];
   const school=draft.school_snapshot||{},company=draft.company_snapshot||{};
   const summary=(label,value)=>h('div',{className:'sc-wizard-summary-item'},h('dt',null,label),h('dd',null,value||'تکمیل نشده'));
   const panel=(n,title,children)=>h('section',{key:n,className:'sc-wizard-review-card'},
     h('header',null,h('h5',null,title),btn('ویرایش',()=>{E('');J(n);},busy)),
     h('div',{className:'sc-wizard-review-content'},children));
   const stepsBar=h('ol',{className:'sc-wizard-stepper','aria-label':'مراحل ثبت شکایت'},
     ...steps.map(([label],i)=>h('li',{key:i,className:(i===step?'is-current ':i<step?'is-done ':'')},
       h('button',{type:'button',disabled:busy||i>step,onClick:()=>{E('');J(i);},'aria-current':i===step?'step':undefined},
         h('span',{className:'sc-wizard-step-index','aria-hidden':'true'},i<step?'✓':fa(i+1)),
         h('span',{className:'sc-wizard-step-label'},label)))));
   let body;
   if(step===0)body=h('div',{className:'sc-wizard-stage'},
     h('h4',null,publicComplainant?'مشخصات شاکی':'اطلاعات دریافت شکایت'),
     publicComplainant&&h('div',{className:'sc-portal-direct-note'},h('strong',null,'ثبت مستقیم شکایت'),h('span',null,'این پرونده با شماره همراه حساب شما ثبت می‌شود.')),
     !publicComplainant&&h('div',{className:'sc-wizard-type-group',role:'group','aria-label':'نوع دریافت شکایت'},
       ...[['phone','تلفنی','دریافت از طریق تماس تلفنی'],['in_person','حضوری','مراجعه و ثبت حضوری']].map(([v,title,desc])=>
         h('button',{type:'button',key:v,'aria-pressed':draft.reception_type===v,
           className:'sc-wizard-type'+(draft.reception_type===v?' selected':''),
           onClick:()=>{set('reception_type',v);E('');}},h('strong',null,title),h('small',null,desc)))),
     publicComplainant
       ? h('p',{className:'sc-portal-direct-note'},'تاریخ و ساعت ثبت به‌صورت خودکار از زمان سرور ثبت می‌شود و قابل ویرایش نیست.')
       : h('div',{className:'sc-wizard-form-grid'},
         h('div',{className:'sc-field'},h('span',null,'تاریخ دریافت *'),
           DatePicker?h(DatePicker,{value:draft.received_at.split('T')[0],portal:true,
             onChange:v=>set('received_at',(v||draft.received_at.split('T')[0])+'T'+(draft.received_at.split('T')[1]||'00:00'))}):h('p',{role:'alert'},'تقویم بارگذاری نشده است')),
         h('div',{className:'sc-field'},h('span',null,'ساعت دریافت *'),
           h(ComplaintClock,{value:draft.received_at.split('T')[1]||'',onChange:v=>set('received_at',draft.received_at.split('T')[0]+'T'+v)}),
           btn('زمان فعلی',()=>set('received_at',now()),busy))),
     h('h4',null,'اطلاعات شاکی'),
     publicComplainant&&h('section',{className:'sc-portal-students-list','aria-label':'دانش‌آموزان و سرویس‌های سپند'},h('div',{className:'sc-portal-students-heading'},h('strong',null,'دانش‌آموزان و سرویس‌های متصل به شماره شما'),h('small',null,'اطلاعات از فایل سپند نمایش داده می‌شود و در صورت انتخاب، برای این شکایت پیش‌فرض خواهد شد.')),
       (complainantProfile.students||[]).length?(complainantProfile.students||[]).map(student=>{const vehicle=student.service_vehicle_snapshot,selected=String(draft.student_national_code||'')===String(student.national_code||'');return h('button',{key:student.national_code,type:'button',className:'sc-portal-student-card'+(selected?' is-selected':''),'aria-pressed':selected,onClick:()=>chooseStudent(student)},h('span',{className:'sc-portal-student-card-main'},h('strong',null,'دانش‌آموز · کد ملی '+fa(student.national_code)),h('small',null,(student.school_name||student.school_snapshot?.name||'مدرسه ثبت نشده')+' · '+(student.grade||'پایه ثبت نشده'))),h('span',{className:'sc-portal-student-card-service'},vehicle?[vehicle.plate_two,vehicle.plate_letter,vehicle.plate_three,'ایران',vehicle.plate_region_code].filter(Boolean).join(' '):(student.driver_name||student.driver_national_code?'راننده ثبت شده':'اطلاعات سرویس ثبت نشده')));}):h('p',{className:'sc-portal-student-empty'},'هنوز دانش‌آموزی با این شماره همراه در اطلاعات سپند پیدا نشده است؛ مدرسه را می‌توانید در مرحلهٔ بعد انتخاب کنید.')),
     !publicComplainant&&h('div',{className:'sc-wizard-type-group',role:'group','aria-label':'نوع شاکی'},
       ...[['parent','والدین دانش‌آموز','ثبت شکایت توسط والد یا سرپرست'],['driver','راننده سرویس مدارس','ثبت شکایت توسط راننده']].map(([v,title,desc])=>
         h('button',{type:'button',key:v,'aria-pressed':draft.complainant_type===v,
            className:'sc-wizard-type'+(draft.complainant_type===v?' selected':''),
            onClick:()=>{set('complainant_type',v);E('');}},
           h('strong',null,title),h('small',null,desc)))),
     draft.complainant_type==='driver'&&h('div',{className:'sc-wizard-search'},
       h('h5',null,'تکمیل سریع از اطلاعات رانندگان سپند'),
       h(Lookup,{get,path:'drivers',label:'جستجوی نام یا تلفن راننده',min:2,display:x=>name(x)+' — '+fa(x.mobile),
         onPick:x=>D(d=>({...d,first_name:x.first_name||'',last_name:x.last_name||'',phone:x.mobile||''}))})),
     h('div',{className:'sc-wizard-form-grid'},
       field('نام *',{value:draft.first_name,maxLength:100,required:true,autoComplete:'given-name',onChange:e=>set('first_name',e.target.value)}),
       field('نام خانوادگی *',{value:draft.last_name,maxLength:100,required:true,autoComplete:'family-name',onChange:e=>set('last_name',e.target.value)}),
       publicComplainant?h('label',{className:'sc-field sc-portal-locked-phone'},h('span',null,'شماره همراه حساب *'),h('input',{className:'input',type:'tel',dir:'ltr',inputMode:'tel',autoComplete:'tel',value:complainantMobile||draft.phone,readOnly:true,'aria-readonly':true,'aria-describedby':'sc-complainant-phone-help'}),h('small',{id:'sc-complainant-phone-help'},'شماره همراه تأییدشدهٔ حساب؛ قابل ویرایش نیست.')):field('شماره تماس *',{value:draft.phone,maxLength:18,required:true,dir:'ltr',inputMode:'tel',autoComplete:'tel',
         placeholder:draft.complainant_type==='driver'?'09123456789':'05112345678',onChange:e=>set('phone',e.target.value)}),
       draft.complainant_type==='parent'&&h('div',{className:'sc-wizard-span'},field('نشانی شاکی *',{value:draft.address,maxLength:700,required:true,autoComplete:'street-address',onChange:e=>set('address',e.target.value)}),
        h('div',{className:'sc-vehicle-optin'},h('label',{className:'sc-vehicle-optin-label'},h('input',{type:'checkbox',checked:!!draft.vehicle_check_enabled,disabled:!!draft.student_national_code&&!!draft.service_vehicle_id,onChange:e=>D(d=>({...d,vehicle_check_enabled:e.target.checked,service_vehicle_id:null,service_vehicle_snapshot:null}))}),h('span',null,h('strong',null,draft.student_national_code&&draft.service_vehicle_id?'خودروی تخصیص‌یافتهٔ سپند':'مشخصات خودروی سرویس مدارس را دارم'),h('small',null,draft.student_national_code&&draft.service_vehicle_id?'خودرو از اطلاعات سپند به پرونده پیوست می‌شود.':'در صورت تمایل، پلاک را بررسی کنید تا مشخصات خودرو به پرونده اضافه شود.'))),
         draft.vehicle_check_enabled&&h(VehiclePlateLookup,{key:'vehicle-plate-lookup',get,selected:!!draft.service_vehicle_id,onConfirm:vehicle=>D(d=>({...d,service_vehicle_id:vehicle?.id||null,service_vehicle_snapshot:vehicle||null}))})))),
     h('p',{className:'sc-wizard-help'},publicComplainant?(complainantProfile.profile_complete?'مشخصات از حساب شما تکمیل شده‌اند؛ در صورت نیاز می‌توانید آن‌ها را اصلاح کنید. شماره همراه حساب قابل تغییر نیست.':'مشخصات شما پس از ثبت اولین شکایت ذخیره می‌شوند تا دفعات بعد خودکار تکمیل شوند. شماره همراه حساب قابل تغییر نیست.'):'فیلدهای ستاره‌دار الزامی هستند. شماره تماس باید ۱۱ رقم و با صفر شروع شود.'));
   if(step===1)body=h('div',{className:'sc-wizard-stage'},
     h('p',{className:'sc-wizard-lead'},'مدرسه را با نام یا کد جستجو کنید؛ سپس اطلاعات و موقعیت آن را بررسی کنید.'),
     h('div',{className:'sc-wizard-search'},
       h('div',{className:'sc-school-search-context'},h('span',{className:'sc-school-search-context-mark','aria-hidden':'true'}),h('div',null,h('strong',null,school.name?'مدرسهٔ انتخاب‌شده را بررسی کنید':'مدرسهٔ مرتبط را پیدا کنید'),h('small',null,'نام، کد مدرسه یا ناحیه را وارد کنید؛ کد و ناحیهٔ هر نتیجه را برای انتخاب دقیق ببینید.'))),
       h(Lookup,{key:'school-lookup',get,path:'schools',label:'نام، کد یا ناحیهٔ مدرسه را جستجو کنید',min:2,minMessage:'برای نمایش مدارس، دست‌کم ۲ حرف یا رقم وارد کنید.',initial:school.name||'',resultTitle:'مدارس منطبق با جستجو',loadingMessage:'در حال دریافت فهرست مدارس…',emptyMessage:'مدرسه‌ای با این نام، کد یا ناحیه پیدا نشد. عبارت جستجو را کوتاه‌تر یا اصلاح کنید.',display:x=>x.name+' — '+fa(x.educational_district),optionContent:x=>h('span',{className:'sc-school-option'},x.school_photo_url&&h('img',{className:'sc-school-option-photo',src:x.school_photo_url,alt:'',loading:'lazy',decoding:'async',onError:e=>{e.currentTarget.hidden=true;}}),h('span',{className:'sc-school-option-copy'},h('span',{className:'sc-school-option-head'},h('strong',null,x.name),x.education_level&&h('span',{className:'sc-school-option-level'},x.education_level)),h('span',{className:'sc-school-option-meta'},h('span',null,h('b',null,'ناحیه'),fa(x.educational_district||'ثبت نشده')),h('span',null,h('b',null,'کد مدرسه'),fa(x.code||'ثبت نشده')),x.school_type&&h('span',null,h('b',null,'نوع'),x.school_type)),x.address&&h('span',{className:'sc-school-option-address'},x.address))),
         onPick:x=>{const linked=(complainantProfile.students||[]).find(student=>String(student.national_code)===String(draft.student_national_code));const keep=!!linked&&String(linked.school_code||'')===String(x.code||'');D(d=>({...d,student_national_code:keep?d.student_national_code:'',school_id:x.id,school_snapshot:x,company_id:'',company_snapshot:{},vehicle_check_enabled:keep?d.vehicle_check_enabled:false,service_vehicle_id:keep?d.service_vehicle_id:null,service_vehicle_snapshot:keep?d.service_vehicle_snapshot:null}));C([]);E('');}})),
     draft.school_id&&h('div',{className:'sc-wizard-selection'},
       h('div',{className:'sc-wizard-selection-header'},school.school_photo_url&&h('img',{className:'sc-wizard-selection-photo',src:school.school_photo_url,alt:'تصویر مدرسهٔ '+(school.name||''),loading:'lazy',decoding:'async',onError:e=>{e.currentTarget.hidden=true;}}),h('div',null,h('strong',null,school.name||'مدرسه انتخاب‌شده'),h('small',null,'ناحیه '+fa(school.educational_district||'—')+' · کد '+fa(school.code||'—'))),
         btn('تغییر مدرسه',()=>{D(d=>({...d,school_id:'',school_snapshot:{},company_id:'',company_snapshot:{}}));C([]);},busy)),
       school.latitude&&school.longitude&&h('p',{className:'sc-school-location-hint'},'موقعیت مکانی ثبت‌شدهٔ مدرسه در نقشه نمایش داده شده است.'),
       h('details',{className:'sc-wizard-expand'},h('summary',null,'نمایش جزئیات مدرسه'),h(Snapshot,{value:school,fields:schoolFields})),
       related.length>0&&h('div',{className:'sc-school-company-default',role:'status'},h('span',null,'شرکت پیش‌فرض مدرسه'),h('strong',null,related.find(x=>String(x.id)===String(draft.company_id))?.name||related[0]?.name||'در حال دریافت…'),h('small',null,'در مرحلهٔ بعد امکان انتخاب شرکت دیگری را دارید.')),
       h(SchoolMap,{school})));
   if(step===2)body=h('div',{className:'sc-wizard-stage'},
     h('p',{className:'sc-wizard-lead'},'شرکت مربوط به سرویس مدرسه را انتخاب کنید. در صورت نبودن در فهرست، نام شرکت را جستجو کنید.'),
     related.length>0&&h('div',{className:'sc-wizard-search'},
       select('شرکت‌های سرویس‌دهنده مدرسه',String(draft.company_id||''),v=>{
         const x=related.find(x=>String(x.id)===v);
         D(d=>({...d,company_id:x?.id||'',company_snapshot:x||{}}));
       },[['','انتخاب شرکت'],...related.map(x=>[String(x.id),x.name])])),
     h('div',{className:'sc-wizard-search'},
       h(Lookup,{key:'company-lookup',get,path:'companies',label:'جستجوی شرکت دیگر',initial:company.name||'',display:x=>x.name,
         onPick:x=>{D(d=>({...d,company_id:x.id,company_snapshot:x}));E('');}})),
     draft.company_id&&h('div',{className:'sc-wizard-selection'},
       h('div',{className:'sc-wizard-selection-header'},h('div',null,h('strong',null,company.name||'شرکت انتخاب‌شده'),h('small',null,'مدیرعامل: '+(company.manager_name||'ثبت نشده'))),
         btn('تغییر شرکت',()=>D(d=>({...d,company_id:'',company_snapshot:{}})),busy)),
       h('details',{className:'sc-wizard-expand'},h('summary',null,'نمایش و اصلاح اطلاعات شرکت و مدیرعامل'),h(Snapshot,{value:company,fields:companyFields,onChange:x=>set('company_snapshot',x)}))));
   if(step===3)body=h('div',{className:'sc-wizard-stage'},
     h('div',{className:'sc-wizard-form-grid'},
       h('div',{className:'sc-wizard-span'},
         select('موضوع شکایت *',draft.subject,v=>set('subject',v),[['','موضوع را انتخاب کنید'],...topics.map(x=>[x,x])])),
       draft.subject==='سایر'&&h('div',{className:'sc-wizard-span'},
         field('موضوع سفارشی *',{value:draft.custom_subject,maxLength:255,required:true,onChange:e=>set('custom_subject',e.target.value)})),
       h('label',{className:'sc-field sc-wizard-span'},h('span',null,'شرح کامل شکایت *'),
         h('textarea',{className:'input',rows:7,maxLength:12000,required:true,value:draft.body,
           placeholder:'چه اتفاقی افتاده است؟ زمان، محل و جزئیات مرتبط را دقیق و روشن شرح دهید…',
           onChange:e=>set('body',e.target.value)}),
         h('small',{className:'sc-wizard-count'},fa(draft.body.length)+' / ۱۲٬۰۰۰ نویسه'))),
     h('p',{className:'sc-wizard-help'},'پس از ثبت نهایی، کد رهگیری پرونده صادر می‌شود.'));
   if(step===4)body=h('div',{className:'sc-wizard-review'},
     h('p',{className:'sc-wizard-lead'},'پیش از ثبت نهایی، همه اطلاعات را بررسی کنید. برای اصلاح هر بخش از «ویرایش» استفاده کنید.'),
     panel(0,'مشخصات شاکی',h('div',null,h('dl',{className:'sc-wizard-facts'},
       summary('نحوه ثبت',publicComplainant?'مستقیم توسط شاکی':receptionLabel(draft.reception_type)),summary(publicComplainant?'تاریخ ثبت':'تاریخ دریافت',date(draft.received_at)),!publicComplainant&&summary('نوع شاکی',draft.complainant_type==='driver'?'راننده سرویس مدارس':'والدین دانش‌آموز'),
       summary('نام و نام خانوادگی',name(draft)),summary(publicComplainant?'شماره همراه حساب':'شماره تماس',fa(publicComplainant?complainantMobile:draft.phone)),
       draft.student_national_code&&summary('دانش‌آموز منتخب',fa(draft.student_national_code)),draft.complainant_type==='parent'&&summary('نشانی',draft.address)),draft.service_vehicle_snapshot&&h('div',{className:'sc-vehicle-review'},h('strong',null,'خودروی تأییدشده'),h('span',null,[draft.service_vehicle_snapshot.plate_two,draft.service_vehicle_snapshot.plate_letter,draft.service_vehicle_snapshot.plate_three,'ایران',draft.service_vehicle_snapshot.plate_region_code].filter(Boolean).join(' ')),h('small',null,(draft.service_vehicle_snapshot.vehicle_type||'خودرو')+' · '+(draft.service_vehicle_snapshot.model_year||'مدل ثبت نشده')+' · '+(draft.service_vehicle_snapshot.owner_name||'راننده ثبت نشده'))))),
     panel(1,'مدرسه',h('div',null,h('dl',{className:'sc-wizard-facts'},summary('نام مدرسه',school.name),summary('ناحیه',fa(school.educational_district))),h(SchoolMap,{school}))),
     panel(2,'شرکت سرویس‌دهنده',h('dl',{className:'sc-wizard-facts'},summary('شرکت',company.name),summary('مدیرعامل',company.manager_name),summary('همراه مدیرعامل',fa(company.manager_mobile)))),
     panel(3,'شرح شکایت',h('dl',{className:'sc-wizard-facts'},summary('تاریخ و ساعت',date(draft.received_at)),summary('موضوع',draft.subject==='سایر'?draft.custom_subject:draft.subject),summary('شرح شکایت',draft.body))));
   return h('div',{className:'sc-wizard'},
     h('div',{className:'sc-wizard-hero'},
       h('div',null,h('span',{className:'sc-wizard-eyebrow'},'ثبت پرونده جدید سرویس مدارس'),
         h('h3',null,'ویزارد ثبت شکایت'),h('p',null,'ثبت مرحله‌ای، بررسی مشخصات و تأیید نهایی در یک فرایند روشن')),
       h('div',{className:'sc-wizard-position',role:'status'},h('strong',null,fa(step+1)+' / '+fa(steps.length)),h('span',null,'مرحله'))),
     h('div',{className:'sc-wizard-track',role:'progressbar','aria-valuemin':1,'aria-valuemax':5,'aria-valuenow':step+1,'aria-label':'پیشرفت ثبت شکایت'},
       h('span',{style:{width:((step+1)/steps.length*100)+'%'}})),
     stepsBar,
     h('div',{className:'sc-wizard-layout'},
       h('main',{className:'sc-wizard-content'},
         h('section',{className:'sc-wizard-panel','aria-labelledby':'sc-wizard-heading'},
           h('header',{className:'sc-wizard-panel-header'},
             h('div',null,h('span',null,'مرحله '+fa(step+1)),h('h4',{id:'sc-wizard-heading',tabIndex:-1},steps[step][0]),h('p',null,steps[step][1])),
             h('span',{className:'sc-wizard-panel-number','aria-hidden':'true'},fa(step+1))),
           body,
           h('footer',{className:'sc-wizard-actions'},
             btn(step===0?'بازگشت':'مرحله قبل',()=>{E('');if(step===0)go('dashboard');else J(x=>x-1);},busy),
             step<4?btn('تأیید و ادامه',advance,busy,true):btn(busy?'در حال ثبت…':'تأیید و ثبت نهایی شکایت',register,busy,true)))),
       h('aside',{className:'sc-wizard-aside','aria-label':'خلاصه اطلاعات'},
         h('h5',null,'خلاصه اطلاعات پرونده'),
         h('dl',null,summary('شاکی',name(draft)),summary('شماره تماس',fa(draft.phone||'')),summary('مدرسه',school.name),
           summary('شرکت',company.name),summary('موضوع',draft.subject==='سایر'?draft.custom_subject:draft.subject)),
         h('p',null,'تا قبل از ثبت نهایی می‌توانید به مراحل قبلی بازگردید و اطلاعات را اصلاح کنید.'))));
  }
  if(tab==='inbox'||tab==='search'){
    const isInbox=tab==='inbox';
    const filterNames={first_name:'نام',last_name:'نام خانوادگی',phone:'تلفن',tracking_code:'کد رهگیری',school_id:'مدرسه',company_id:'شرکت',from:'از تاریخ دریافت',to:'تا تاریخ دریافت',district:'ناحیه آموزشی',subject:'موضوع',closed_from:'از تاریخ مختومه',closed_to:'تا تاریخ مختومه',status:'وضعیت',reception_type:'نوع دریافت',complainant_type:'نوع شاکی',overdue:'تأخیر'};
    const activeFilters=Object.entries(filters).filter(([key,value])=>value!==''&&value!=null&&!key.endsWith('_label')&&!['sort','direction'].includes(key)).map(([key,value])=>({key,label:filterNames[key]||key,value:key==='status'?(labels[value]||value):key==='reception_type'?receptionLabel(value):key==='complainant_type'?value==='parent'?'والدین':'راننده':key==='overdue'?'دارای تأخیر':key==='school_id'?(filters.school_label||'انتخاب‌شده'):key==='company_id'?(filters.company_label||'انتخاب‌شده'):['from','to','closed_from','closed_to'].includes(key)?date(value):value}));
    const clearActive=key=>{P(1);G(f=>{const next={...f,[key]:''};if(key==='school_id')next.school_label='';if(key==='company_id')next.company_label='';return next;});};
    const toggleQueue=key=>{P(1);G(f=>key==='total'?{...f,status:'',overdue:''}:key==='overdue'?{...f,status:'',overdue:f.overdue==='1'?'':'1'}:{...f,status:f.status===key?'':key,overdue:''});};
    const firstResult=data&&data.total?(page-1)*25+1:0,lastResult=data?Math.min(page*25,Number(data.total||0)):0;
    return h('div',{className:'sc-worklist '+(isInbox?'sc-worklist-inbox':'sc-worklist-report')},
      h('header',{className:'sc-view-heading'},h('div',null,h('span',{className:'sc-view-eyebrow'},isInbox?'رسیدگی روزانه':'گزارش و پایش'),h('h3',null,isInbox?'صندوق ورودی شکایات':'گزارش جامع شکایات'),h('p',null,isInbox?'پرونده‌های قابل رسیدگی را بر اساس وضعیت، مسئول و مهلت مرتب کنید.':'شرایط گزارش را ترکیب کنید و نتیجهٔ کامل را برای بررسی یا خروجی بگیرید.')),isInbox&&Number(inboxStats?.pending)>0&&h('span',{className:'sc-view-alert-count',role:'status'},fa(inboxStats.pending)+' پرونده در انتظار')),
      h('section',{className:'sc-grid sc-card sc-no-print sc-filter-panel','aria-label':'فیلترهای شکایات'},h('div',{className:'sc-filter-heading'},h('div',null,h('h3',null,isInbox?'صندوق ورودی شکایات':'فیلترهای گزارش جامع'),h('p',{className:'sc-help'},isInbox?'با جستجوی سریع یا فیلترهای بیشتر، نوبت رسیدگی را پیدا کنید.':'فیلترهای گزارش را ترکیب کنید؛ خروجی اکسل همهٔ نتایج را در بر می‌گیرد.'))),...['first_name','last_name','phone','tracking_code'].map((k,i)=>field(['نام','نام خانوادگی','تلفن','کد رهگیری'][i],{key:k,value:filters[k]||'',onChange:e=>filt(k,e.target.value)})),h('details',{className:'sc-filter-advanced'},h('summary',null,'فیلترهای بیشتر: مدرسه، شرکت، بازه و وضعیت'),h('div',{className:'sc-filter-advanced-grid'},h(Lookup,{key:'school-'+(filters.school_id||''),get,path:'schools',label:'مدرسه',initial:filters.school_label||'',display:x=>x.name,onPick:x=>{P(1);G(f=>({...f,school_id:x.id,school_label:x.name}));}}),h(Lookup,{key:'company-'+(filters.company_id||''),get,path:'companies',label:'شرکت',initial:filters.company_label||'',display:x=>x.name,onPick:x=>{P(1);G(f=>({...f,company_id:x.id,company_label:x.name}));}}),...['from','to'].map((k,i)=>h('div',{className:'sc-field',key:k},h('span',null,i?'تا تاریخ دریافت':'از تاریخ دریافت'),DatePicker?h(DatePicker,{value:(filters[k]||'').slice(0,10),portal:true,onChange:v=>filt(k,v?v+(k==='from'?' 00:00:00':' 23:59:59'):'')}):h('p',null,'تقویم بارگذاری نشده است'))),field('ناحیه آموزشی',{value:filters.district||'',onChange:e=>filt('district',en(e.target.value))}),select('موضوع شکایت',filters.subject||'',v=>filt('subject',v),[['','همه'],...filterTopics.filter(x=>x!=='سایر').map(x=>[x,x])]),...['closed_from','closed_to'].map((k,i)=>h('div',{className:'sc-field',key:k},h('span',null,i?'تا تاریخ مختومه':'از تاریخ مختومه'),DatePicker?h(DatePicker,{value:(filters[k]||'').slice(0,10),portal:true,onChange:v=>filt(k,v?v+(i?' 23:59:59':' 00:00:00'):'')}):h('p',null,'تقویم بارگذاری نشده است'))),select('وضعیت',filters.status||'',v=>filt('status',v),[['','همه'],...Object.entries(labels)]),select('نوع دریافت',filters.reception_type||'',v=>filt('reception_type',v),[['','همه'],['phone','تلفنی'],['in_person','حضوری']]),select('نوع شاکی',filters.complainant_type||'',v=>filt('complainant_type',v),[['','همه'],['parent','والدین'],['driver','راننده']]),select('تأخیر',filters.overdue||'',v=>filt('overdue',v),[['','همه'],['1','دارای تأخیر']]),select('مرتب‌سازی',filters.sort||'id',v=>filt('sort',v),[['id','ردیف'],['received_at','تاریخ'],['due_at','مهلت'],['last_name','نام خانوادگی']]),select('جهت',filters.direction||'desc',v=>filt('direction',v),[['desc','نزولی'],['asc','صعودی']]),)),btn('حذف فیلترها',()=>{G({});P(1);}),btn(isInbox?'خروجی اکسل صندوق':'خروجی اکسل کامل',exportRows,busy),btn('چاپ صفحهٔ جاری',print)),activeFilters.length&&h('div',{className:'sc-active-filters','aria-label':'فیلترهای اعمال‌شده'},h('span',{className:'sc-active-filter-title'},'فیلترهای فعال'),...activeFilters.map(item=>h('button',{key:item.key,type:'button',className:'sc-active-filter',onClick:()=>clearActive(item.key),'aria-label':'حذف فیلتر '+item.label},h('span',null,item.label),h('strong',null,item.value),h('span',{className:'sc-active-filter-remove','aria-hidden':'true'},'×')))),data?h('div',{className:'sc-worklist-results'},tab==='inbox'&&inboxStats&&h('div',{className:'sc-metrics'},...Object.entries({total:'کل شکایات',pending:'در انتظار بررسی',in_progress:'در حال بررسی',escalated:'ارجاع‌شده',answered:'پاسخ داده‌شده',closed:'مختومه',overdue:'دارای تأخیر'}).map(([k,t])=>h('button',{type:'button',key:k,className:'sc-card sc-metric sc-queue-filter'+((k==='total'&&!filters.status&&!filters.overdue||k==='overdue'&&filters.overdue==='1'||filters.status===k)?' is-selected':''),'aria-pressed':k==='total'?!filters.status&&!filters.overdue:k==='overdue'?filters.overdue==='1':filters.status===k,onClick:()=>toggleQueue(k)},h('span',null,t),h('strong',null,fa(inboxStats[k]))))),h('div',{className:'sc-results-heading','aria-live':'polite'},h('strong',null,isInbox?'پرونده‌های صندوق':'نتایج گزارش'),h('span',null,'نمایش '+fa(firstResult)+' تا '+fa(lastResult)+' از '+fa(data.total)+' پرونده')),h('div',{className:'sc-table',role:'region',tabIndex:0,'aria-label':'فهرست پرونده‌های شکایات؛ برای مشاهده ستون‌های بیشتر پیمایش کنید'},h('table',{className:'sc-responsive-table'},h('caption',{className:'sc-visually-hidden'},'فهرست نتایج شکایات سرویس مدارس؛ '+fa(data.total)+' پرونده'),h('thead',null,h('tr',null,...['کد رهگیری','شاکی','نوع دریافت','تاریخ دریافت','مدرسه','شرکت','موضوع','وضعیت','مسئول فعلی','مهلت','عملیات'].map(t=>h('th',{key:t},t)))),h('tbody',null,...(!(data.rows||[]).length?[h('tr',{key:'empty'},h('td',{colSpan:11,role:'status',className:'sc-empty-results'},'هیچ پرونده‌ای با فیلترهای انتخاب‌شده یافت نشد. فیلترها را تغییر دهید.'))]:[]),...(data.rows||[]).map(x=>h('tr',{key:x.id},h('td',{'data-label':'کد رهگیری'},x.tracking_code),h('td',{'data-label':'شاکی'},name(x),h('small',null,fa(x.phone))),h('td',{'data-label':'نوع دریافت'},receptionLabel(x.reception_type)),h('td',{'data-label':'تاریخ دریافت'},date(x.received_at)),h('td',{'data-label':'مدرسه'},x.school_name),h('td',{'data-label':'شرکت'},x.company_name),h('td',{'data-label':'موضوع'},x.subject),h('td',{'data-label':'وضعیت'},labels[x.status],x.overdue==1&&h('small',{className:'sc-overdue'},'دارای تأخیر')),h('td',{'data-label':'مسئول فعلی'},x.assigned_name||'—'),h('td',{'data-label':'مهلت'},date(x.due_at),h('small',null,deadline(x)),h('small',null,'مهلت کلی: '+date(x.overall_due_at))),h('td',{'data-label':'عملیات'},btn('جزئیات',()=>open(x.id),busy))))))),h('div',{className:'sc-toolbar sc-no-print'},btn('قبلی',()=>P(p=>p-1),page<=1),h('span',{role:'status','aria-live':'polite'},'صفحه '+fa(page)+' از '+fa(Math.max(1,Math.ceil(Number(data.total||0)/25)))),btn('بعدی',()=>P(p=>p+1),page*25>=data.total))):loadFallback('در حال دریافت اطلاعات…')); }
  if(tab==='settings'){if(!config)return loadFallback('در حال دریافت تنظیمات…');const change=(k,v)=>K(c=>({...c,[k]:v}));const pick=(k,x)=>{People(p=>({...p,[x.id]:name(x)}));if(k==='receivers'||k==='reporters')K(c=>({...c,[k]:[...new Set([...(c[k]||[]).map(Number),+x.id])]}));else change(k,+x.id);};return h('section',{className:'sc-card'},h('h3',null,'مسئولان و گردش کار'),h('p',{className:'sc-help'},'دریافت‌کنندگان، رسیدگی‌کننده و مسئول واحد را تعیین کنید. تغییرات برای پرونده‌های جدید اعمال می‌شوند.'),...['reviewer','supervisor','receivers','reporters'].map((k,i)=>h('div',{key:k},h(Lookup,{get,path:'users',label:['رسیدگی‌کننده','مسئول واحد','دریافت‌کنندگان','کاربران مجاز به گزارش‌گیری از تمام پرونده‌ها'][i],display:x=>name(x)+' — '+x.username,onPick:x=>pick(k,x)}),h('div',{className:'sc-toolbar'},...(['receivers','reporters'].includes(k)?(config[k]||[]):[config[k]]).filter(Boolean).map(id=>h('span',{key:id},people[id]||'شناسه '+fa(id),' ',btn('حذف',()=>change(k,['receivers','reporters'].includes(k)?config[k].filter(x=>+x!==+id):null))))))),h('div',{className:'sc-grid'},field('مهلت رسیدگی (ساعت)',{type:'number',min:1,max:8760,value:config.review_hours,onChange:e=>change('review_hours',+e.target.value)}),field('مهلت مسئول واحد (ساعت)',{type:'number',min:1,max:8760,value:config.supervisor_hours,onChange:e=>change('supervisor_hours',+e.target.value)}),field('ارجاع هوشمند پس از بی‌پیگیری (ساعت؛ صفر = خاموش)',{type:'number',min:0,max:8760,value:config.auto_escalate_hours,onChange:e=>change('auto_escalate_hours',+e.target.value)})),h('label',null,h('input',{type:'checkbox',checked:config.require_supervisor,onChange:e=>change('require_supervisor',e.target.checked)}),' بررسی مسئول واحد الزامی است'),h('label',{className:'sc-setting-toggle'},h('input',{type:'checkbox',checked:config.copy_notifications_to_observers,onChange:e=>change('copy_notifications_to_observers',e.target.checked)}),' ارسال رونوشت اعلان‌های شکایات برای کاربران ناظر'),h('p',{className:'sc-help'},'ارجاع هوشمند در چرخهٔ زمان‌بندی‌شدهٔ سامانه اجرا می‌شود؛ پرونده پس از سپری‌شدن زمان تنظیم‌شده از آخرین رویداد رسیدگی به مسئول واحد می‌رود.'),h(NotificationSettings,{value:config.notifications||{},onChange:v=>change('notifications',v)}),h('h3',null,'موضوعات شکایت'),h('textarea',{className:'input',rows:7,value:config.topics.join('\n'),onChange:e=>change('topics',e.target.value.split('\n')),placeholder:'هر موضوع در یک خط'}),btn('ذخیره تنظیمات',()=>perform(async()=>{await send('PUT',base+'/settings',{...config,topics:config.topics.map(x=>x.trim()).filter(Boolean)});M('تنظیمات ذخیره شد');}),busy,true),h(AccountManager,{get,send}));}
 };
 const tabs=publicComplainant?[['mine','شکایات من'],['receive','ثبت شکایت']]:[['dashboard','داشبورد'],...(access?.receive?[['receive','دریافت شکایت']]:[]),['inbox','صندوق ورودی شکایات'],['search',access?.report?'گزارش جامع شکایات':'جستجوی پرونده‌های مرتبط'],...(access?.admin?[['settings','تنظیمات']]:[])];
 return h('div',{className:'sc-module',dir:'rtl',lang:'fa-IR'},h('header',{className:'sc-header'},h('h2',null,'شکایات سرویس مدارس'),h('p',null,'ثبت، پیگیری و مدیریت پرونده‌های شکایات')),err&&h('div',{className:'sc-alert',role:'alert',tabIndex:-1},err),msg&&h('div',{className:'sc-success',role:'status'},msg),access?access.allowed?h(R.Fragment,null,h('nav',{className:'sc-tabs sc-no-print','aria-label':'بخش‌های مدیریت شکایات'},...tabs.map(([k,t])=>h('button',{key:k,type:'button',className:'btn '+(k===tab?'p':''),'aria-current':k===tab?'page':undefined,onClick:()=>go(k)},t,k==='inbox'&&Number(inboxStats?.pending)>0&&h('span',{className:'sc-inbox-count','aria-label':fa(inboxStats.pending)+' شکایت جدید'},fa(inboxStats.pending)))),btn('بروزرسانی',()=>F(x=>x+1),busy)),h('main',{className:'sc-content',id:'sc-module-content'},content())):h('p',{className:'sc-no-access',role:'alert'},'دسترسی به این ماژول مجاز نیست.'):h('p',{className:'sc-access-loading',role:'status','aria-live':'polite'},'در حال بررسی دسترسی…'));
}
window.KhatyarSchoolComplaints=Module;
})();
