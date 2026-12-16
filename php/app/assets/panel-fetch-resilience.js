/* Same-origin API backpressure. Only GET/HEAD can be locally deferred;
 * no mutation, upload, login or session renewal is automatically replayed. */
(function(win){
  'use strict';
  if(win.__KHATYAR_FETCH_RESILIENCE__)return;
  win.__KHATYAR_FETCH_RESILIENCE__=true;
  const startup=/^\/api\/(?:auth\/me|session\/(?:web-login-config|app-login-config|me)|(?:public\/settings|settings\/public|admin\/settings))(?:$|[/?])/;
  const overloaded=status=>[429,502,503,504].includes(status);
  let pauseUntil=0,failures=0,lastFailure=0,lastStatus=503,probe=null;
  const seen=new WeakSet();
  function retryAfter(response,now){
    const value=response?.headers?.get('Retry-After')?.trim();
    if(!value)return 0;
    if(/^\d+$/.test(value)){
      const ms=Number(value)*1000;
      return Number.isSafeInteger(ms)?ms:0;
    }
    const stamp=Date.parse(value);
    return Number.isFinite(stamp)?Math.max(0,stamp-now):0;
  }
  function observe(response,started){
    if(!response||typeof response!=='object'||seen.has(response)||response.headers?.get('X-Khatyar-Backpressure')==='local')return;
    seen.add(response);
    const now=Date.now(),status=response.status;
    if(overloaded(status)){
      // Several in-flight responses from the same incident must not multiply backoff.
      if(!failures||started>=pauseUntil)failures=Math.min(5,failures+1);
      lastFailure=now;lastStatus=status;
      const base=status===429?1500:3000;
      const delay=Math.max(retryAfter(response,now),Math.min(30000,base*2**(failures-1)));
      pauseUntil=Math.max(pauseUntil,now+delay+Math.floor(Math.random()*1000));
    }else if(status>=200&&status<500&&status!==408&&started>=lastFailure&&now>=pauseUntil){
      failures=0;pauseUntil=0;
    }
  }
  function deferred(now){
    const seconds=Math.max(1,Math.ceil((pauseUntil-now)/1000));
    return new win.Response(JSON.stringify({ok:false,error:'سرور موقتاً شلوغ است؛ کمی بعد دوباره تلاش کنید.',error_code:'LOCAL_BACKPRESSURE',request_id:null,retryable:true}),{
      status:lastStatus,headers:{'Content-Type':'application/json; charset=utf-8','Retry-After':String(seconds),'Cache-Control':'no-store','X-Khatyar-Backpressure':'local'}
    });
  }
  const wrap=base=>{
    if(typeof base!=='function'||base.__khResilient)return base;
    const fetcher=async function(input,init){
      const method=String(init?.method||input?.method||'GET').toUpperCase();
      let url;
      try{url=new URL(typeof input==='string'?input:input?.url||String(input),win.location.href);}catch{return base.apply(this,arguments);}
      if(url.origin!==win.location.origin||!url.pathname.startsWith('/api/'))return base.apply(this,arguments);
      const read=method==='GET'||method==='HEAD';
      const signal=init?.signal||input?.signal;
      if(signal?.aborted)throw new DOMException('Aborted','AbortError');
      const started=Date.now();
      let myProbe=null;
      if(read&&failures){
        if(started<pauseUntil||(probe&&started-probe.started<10000))return deferred(started);
        myProbe={started};probe=myProbe;
      }
      try{
        let response;
        try{response=await base.apply(this,arguments);}
        catch(error){
          // Preserve one bounded startup network retry, only when no response
          // was received and the request has a cancellation deadline.
          if(!read||!startup.test(url.pathname)||failures||signal?.aborted||error?.name!=='TypeError'||!signal||win.navigator?.onLine===false)throw error;
          await new Promise(resolve=>{
            let timer;const finish=()=>{win.clearTimeout(timer);signal.removeEventListener?.('abort',finish);resolve();};
            timer=win.setTimeout(finish,1800+Math.random()*450);signal.addEventListener?.('abort',finish,{once:true});if(signal.aborted)finish();
          });
          if(signal.aborted)throw error;
          if(failures&&Date.now()<pauseUntil)return deferred(Date.now());
          response=await base.apply(this,arguments);
        }
        observe(response,started);
        return response;
      }finally{if(myProbe&&probe===myProbe)probe=null;}
    };
    Object.defineProperty(fetcher,'__khResilient',{value:true});
    return fetcher;
  };
  // Both callers share one cooldown. If native and public fetch are the same,
  // reuse a single wrapper to avoid double instrumentation.
  const native=win.__KHATYAR_NATIVE_FETCH__,publicFetch=win.fetch;
  if(typeof native==='function')win.__KHATYAR_NATIVE_FETCH__=wrap(native);
  win.fetch=native===publicFetch?win.__KHATYAR_NATIVE_FETCH__:wrap(publicFetch);
})(window);
