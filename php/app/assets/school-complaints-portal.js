/* Public school-complaint complainant OTP portal. */
(function(){
'use strict';
const R=window.React,DOM=window.ReactDOM,h=R&&R.createElement;
if(!R||!DOM||!window.KhatyarSchoolComplaints){document.getElementById('sc-portal-root').textContent='بارگذاری ماژول شکایات انجام نشد؛ صفحه را بازآوری کنید.';return;}
const KEY='khatyar_school_complainant_token';
async function request(method,path,body,token){const headers={Accept:'application/json'};if(body!==undefined)headers['Content-Type']='application/json';if(token)headers.Authorization='Bearer '+token;const r=await fetch('/api'+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),credentials:'omit',cache:'no-store'});let d;try{d=await r.json();}catch(_){throw Error('پاسخ معتبر از سرور دریافت نشد');}if(!r.ok)throw Error(d.error||'خطا در دریافت اطلاعات');return d;}
function Portal(){
 const [token,setToken]=R.useState(()=>{try{return sessionStorage.getItem(KEY)||'';}catch(_){return '';}}),[me,setMe]=R.useState(null),[mobile,setMobile]=R.useState(''),[code,setCode]=R.useState(''),[sent,setSent]=R.useState(false),[busy,setBusy]=R.useState(false),[error,setError]=R.useState('');
 const logout=async()=>{try{if(token)await request('POST','/school-complaints/public/logout',{},token);}catch(_){}try{sessionStorage.removeItem(KEY);}catch(_){}setToken('');setMe(null);setSent(false);setCode('');};
 R.useEffect(()=>{if(!token){setMe(null);return;}let live=true;request('GET','/school-complaints/public/me',undefined,token).then(x=>{if(live)setMe(x);}).catch(()=>{if(live){try{sessionStorage.removeItem(KEY);}catch(_){}setToken('');setError('نشست منقضی شده است؛ دوباره کد ورود بگیرید.');}});return()=>{live=false;};},[token]);
 const submit=async e=>{e.preventDefault();if(busy)return;setBusy(true);setError('');try{if(!sent){await request('POST','/school-complaints/otp/request',{mobile});setSent(true);}else{const x=await request('POST','/school-complaints/otp/verify',{mobile,code});sessionStorage.setItem(KEY,x.access);setToken(x.access);}}catch(e){setError(e.message);}finally{setBusy(false);}};
 const get=path=>request('GET',path,undefined,token),send=(method,path,body)=>request(method,path,body,token);
 const header=h('header',{className:'sc-portal-top'},h('div',{className:'sc-portal-brand'},h('img',{src:'/brand-khatyar.png',alt:'نشان خطیار'}),h('strong',null,'خطیار | شکایات سرویس مدارس')),me&&h('div',null,me.mobile,' ',h('button',{type:'button',onClick:logout},'خروج')));
 if(!me)return h(R.Fragment,null,header,h('main',{className:'sc-portal-main'},h('form',{className:'sc-portal-login',onSubmit:submit},h('h1',null,'ورود و ثبت‌نام شاکی'),h('p',null,'برای ورود یا ساخت حساب، کد یکبارمصرف به شماره همراه شما پیامک می‌شود.'),h('label',{className:'sc-field'},'شماره همراه',h('input',{className:'input',type:'tel',inputMode:'tel',autoComplete:'tel',value:mobile,disabled:sent,required:true,onChange:e=>setMobile(e.target.value)})),sent&&h('label',{className:'sc-field'},'کد پیامک‌شده',h('input',{className:'input',inputMode:'numeric',autoComplete:'one-time-code',maxLength:6,value:code,required:true,onChange:e=>setCode(e.target.value)})),error&&h('p',{className:'sc-portal-warning',role:'alert'},error),h('button',{className:'btn p',disabled:busy},busy?'لطفاً صبر کنید…':sent?'تأیید کد و ورود':'ارسال کد'))));
 return h(R.Fragment,null,header,h('main',{className:'sc-portal-main'},h(window.KhatyarSchoolComplaints,{get,send,publicComplainant:true})));
}
DOM.createRoot(document.getElementById('sc-portal-root')).render(h(Portal));
})();
