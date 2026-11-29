/* Scoped, bounded retries for transient API startup outages.
 * Never replay POST/PUT/PATCH/DELETE or consume successful responses. */
(function(win){
  'use strict';
  if(win.__KHATYAR_FETCH_RESILIENCE__)return;
  win.__KHATYAR_FETCH_RESILIENCE__=true;
  const startup=/^\/api\/(?:auth\/me|session\/(?:web-login-config|app-login-config|me)|(?:public\/settings|settings\/public|admin\/settings))(?:$|[/?])/;
  const wrap=base=>{
    if(typeof base!=='function')return base;
    if(base.__khResilient)return base;
    const fetcher=async function(input,init){
      const method=String(init?.method||input?.method||'GET').toUpperCase();
      let url;
      try{url=new URL(typeof input==='string'?input:input?.url,win.location.href);}catch{return base.apply(this,arguments);}
      if(method!=='GET'||url.origin!==win.location.origin||!startup.test(url.pathname))
        return base.apply(this,arguments);
      const signal=init?.signal||input?.signal;
      let first, firstError;
      try{first=await base.apply(this,arguments);}catch(error){
        if(signal?.aborted||error?.name!=='TypeError'||!signal||win.navigator?.onLine===false)throw error;
        firstError=error;
      }
      if(first&&![429,502,503,504].includes(first.status))return first;
      if(signal?.aborted){if(firstError)throw firstError;return first;}
      const seconds=Number(first?.headers?.get('Retry-After'));
      // Honor a long server backoff instead of adding another request during saturation.
      if(seconds>5)return first;
      const delay=Math.max(1500,Number.isFinite(seconds)&&seconds>0?seconds*1000:1800)+Math.random()*450;
      await new Promise(resolve=>{
        let timer;const finish=()=>{win.clearTimeout(timer);signal?.removeEventListener?.('abort',finish);resolve();};
        timer=win.setTimeout(finish,delay);signal?.addEventListener?.('abort',finish,{once:true});if(signal?.aborted)finish();
      });
      if(signal?.aborted){if(firstError)throw firstError;return first;}
      try{return await base.apply(this,arguments);}
      catch(error){if(firstError)throw error;return first;}
    };
    Object.defineProperty(fetcher,'__khResilient',{value:true});
    return fetcher;
  };
  if(typeof win.__KHATYAR_NATIVE_FETCH__==='function')
    win.__KHATYAR_NATIVE_FETCH__=wrap(win.__KHATYAR_NATIVE_FETCH__);
  win.fetch=wrap(win.fetch);
})(window);
