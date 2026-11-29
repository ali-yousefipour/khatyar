/* Scoped, bounded retries for transient API startup outages.
 * Never replay POST/PUT/PATCH/DELETE or consume successful responses. */
(function(win){
  'use strict';
  if(win.__KHATYAR_FETCH_RESILIENCE__)return;
  win.__KHATYAR_FETCH_RESILIENCE__=true;
  const startup=/^\/api\/(?:auth\/me|session\/(?:web-login-config|app-login-config|me)|public\/settings)(?:$|[/?])/;
  const wrap=base=>{
    if(typeof base!=='function')return base;
    if(base.__khResilient)return base;
    const fetcher=async function(input,init){
      const method=String(init?.method||input?.method||'GET').toUpperCase();
      let url;
      try{url=new URL(typeof input==='string'?input:input?.url,win.location.href);}catch{return base.apply(this,arguments);}
      if(method!=='GET'||url.origin!==win.location.origin||!startup.test(url.pathname))
        return base.apply(this,arguments);
      let first;
      try{first=await base.apply(this,arguments);}catch(error){throw error;}
      if(![429,502,503,504].includes(first.status))return first;
      const signal=init?.signal||input?.signal;
      if(signal?.aborted)return first;
      const seconds=Number(first.headers?.get('Retry-After'));
      const delay=Math.min(3500,Math.max(750,(Number.isFinite(seconds)&&seconds>0?seconds*1000:1400)+Math.random()*450));
      await new Promise(resolve=>win.setTimeout(resolve,delay));
      if(signal?.aborted)return first;
      try{return await base.apply(this,arguments);}
      catch(_){return first;}
    };
    Object.defineProperty(fetcher,'__khResilient',{value:true});
    return fetcher;
  };
  if(typeof win.__KHATYAR_NATIVE_FETCH__==='function')
    win.__KHATYAR_NATIVE_FETCH__=wrap(win.__KHATYAR_NATIVE_FETCH__);
  win.fetch=wrap(win.fetch);
})(window);
