// Radio history is intentionally limited to the latest three messages from responsible officials; live polling handles playback separately.
import {subscribePunch} from '../attendanceState';
import React,{createContext,useContext,useEffect,useMemo,useRef,useState}from'react';import{Alert,AppState,DeviceEventEmitter,NativeModules}from'react-native';import AsyncStorage from'@react-native-async-storage/async-storage';import NetInfo from'@react-native-community/netinfo';import * as SecureStore from'expo-secure-store';import * as FileSystem from'expo-file-system/legacy';import{createAudioPlayer,useAudioPlayer,useAudioRecorder,setAudioModeAsync,getRecordingPermissionsAsync,requestRecordingPermissionsAsync}from'expo-audio';import * as Notifications from'expo-notifications';import{request,uploadFile,onAccessTokenChanged,setTokens}from'../api';import{startRadioConfigSync,subscribeRadioConfig,nativeRadioConfig,getRadioConfig}from'../radioConfig';import{apiBase}from'../config';import{useAuth}from'../auth';
const RadioContext=createContext(null),KEY_ENABLED='khatyar.radio.enabled',KEY_CHANNEL='khatyar.radio.channel',KEY_VOLUME_PTT='khatyar.radio.volume_ptt',DEFAULT_TALK_MS=25000,MIN_TALK_MS=1500,PTT_RELEASE_GRACE_MS=500,NATIVE=NativeModules?.KhatyarRadio;
const RECORDING_OPTIONS={extension:'.m4a',sampleRate:8000,numberOfChannels:1,bitRate:12000,android:{extension:'.m4a',outputFormat:'mpeg4',audioEncoder:'aac',sampleRate:8000,numberOfChannels:1,bitRate:12000},ios:{extension:'.m4a',outputFormat:'mpeg4aac',audioQuality:0,linearPCMBitDepth:16,linearPCMIsBigEndian:false,linearPCMIsFloat:false,sampleRate:8000,bitRate:12000},web:{mimeType:'audio/webm',bitsPerSecond:12000}};
const extractChannels=r=>{const a=Array.isArray(r)?r:(Array.isArray(r?.channels)?r.channels:Array.isArray(r?.data?.channels)?r.data.channels:Array.isArray(r?.items)?r.items:Array.isArray(r?.data?.items)?r.data.items:[]);return a.filter(x=>x&&x.id!=null).map(x=>({...x,id:Number(x.id)}));};
// The server sends the active attendance punch in Tehran local time.
// A blank value intentionally means there is no verified active shift.
const shiftStartFromResponse=r=>typeof r?.shift_started_at==='string'?r.shift_started_at:'';
const activeListenAllSpeaker=response=>{
  const rows=Array.isArray(response?.active_speakers)?response.active_speakers:[];
  const item=rows[0];
  if(!item)return null;
  return {id:Number(item.speaker_id),name:[item.first_name,item.last_name].filter(Boolean).join(' ').trim()||item.username||'کاربر در حال صحبت',role:item.speaker_role||'',channelId:Number(item.channel_id),channelName:item.channel_name||''};
};
export function RadioProvider({children}){const{user}=useAuth();const[enabled,setEnabledState]=useState(false),[channels,setChannels]=useState([]),[channelId,setChannelIdState]=useState(0),[volumePttEnabled,setVolumePttEnabledState]=useState(false),[minTalkMs,setMinTalkMs]=useState(MIN_TALK_MS),[busy,setBusy]=useState(false),[speaker,setSpeaker]=useState(null),[recording,setRecording]=useState(false),[status,setStatus]=useState(''),[lastMessage,setLastMessage]=useState(null),[recentMessages,setRecentMessages]=useState([]),[playingMessageId,setPlayingMessageId]=useState(0),[maxTalkMs,setMaxTalkMs]=useState(DEFAULT_TALK_MS),[loading,setLoading]=useState(false),[loadError,setLoadError]=useState(''),[listenAll,setListenAllState]=useState(false),[listenAllAllowed,setListenAllAllowed]=useState(false),[globalShiftLimit,setGlobalShiftLimitState]=useState(true),[shiftLimitToggleAllowed,setShiftLimitToggleAllowed]=useState(false);const enabledRef=useRef(false),channelRef=useRef(0),lastIdRef=useRef(0),pollingRef=useRef(false),recentLoadingRef=useRef(false),recentRefreshPendingRef=useRef(false),recentRequestIdRef=useRef(0),mountedRef=useRef(true),recordingRef=useRef(false),takingRef=useRef(false),uploadingRef=useRef(false),talkChannelRef=useRef(0),limitRef=useRef(DEFAULT_TALK_MS),talkStartRef=useRef(0),talkAutoStopTimerRef=useRef(null),autoStoppedRef=useRef(false),pttReleaseTimerRef=useRef(null),pttDownRef=useRef(false),talkGenerationRef=useRef(0),pttInputGenerationRef=useRef(0),listenAllRef=useRef(false),listenAllLastIdRef=useRef(0),pollAllRef=useRef(false),resyncingRef=useRef(true),sessionRef=useRef(0),playbackRef=useRef(null),channelsRef=useRef([]),loadSequenceRef=useRef(0),wsRef=useRef(null),wsConnectedRef=useRef(false),wsConnectingRef=useRef(false),wsAttemptRef=useRef(0),wsPendingRef=useRef(false);const recorder=useAudioRecorder(RECORDING_OPTIONS);const nativeRecordingRef=useRef(false);
const lastWsSafetyPollAtRef=useRef(0);
const entryPlayer=useAudioPlayer(require('../../assets/sounds/vorod.mp3'));
const exitPlayer=useAudioPlayer(require('../../assets/sounds/khoroj.mp3'));
const powerKey=KEY_ENABLED+'.'+user?.id;
const eotPlayer=useAudioPlayer(require('../../assets/sounds/radio_eot.wav')),pttPressPlayer=useAudioPlayer(require('../../assets/sounds/radio_ptt_press.wav')),rogerPlayer=useAudioPlayer(require('../../assets/sounds/radio_roger_beep.wav')),squelchOpenPlayer=useAudioPlayer(require('../../assets/sounds/radio_squelch_open.wav')),squelchClosePlayer=useAudioPlayer(require('../../assets/sounds/radio_squelch_close.wav'));
const startupRef=useRef(false),startupPendingRef=useRef(false),startupFailuresRef=useRef(0),nextStartupAtRef=useRef(0),networkReachableRef=useRef(null),volumePttRef=useRef(false),initializingRef=useRef(null),readyRef=useRef(false),[ready,setReady]=useState(false);
const wait=ms=>new Promise(resolve=>setTimeout(resolve,Math.max(0,Number(ms)||0)));
const callAlertPlayer=useAudioPlayer(require('../../assets/sounds/radio_call_alert.wav'));
// The native radio module synthesizes release_click; use a bundled sound if native playback is unavailable.
const releasePlayer=useAudioPlayer(require('../../assets/sounds/radio_squelch_close.wav'));
const playEffect=async(kind,fallback,fallbackMs=0)=>{
  if(NATIVE?.playRadioEffect){
    try{if(await NATIVE.playRadioEffect(kind))return;}catch(error){}
  }
  if(!fallback)return;
  try{
    fallback.volume=1;
    await fallback.seekTo(0);
    fallback.play();
    if(fallbackMs)await wait(fallbackMs);
  }catch(error){}
};
const playReceiveLeadIn=()=>playEffect('receive_leadin',callAlertPlayer,360);
const playReceiveTail=()=>playEffect('receive_tail',squelchClosePlayer,110);
const lastBusyRef=useRef(null),policyRefreshAtRef=useRef(0),policyRefreshingRef=useRef(false),policyLegacyUntilRef=useRef(0),globalShiftLimitRef=useRef(true),shiftStartedAtRef=useRef(''),lastPresenceAtRef=useRef(0),lastRecentRefreshAtRef=useRef(0),lastRecentRequestAtRef=useRef(0);
useEffect(()=>{if(!user?.id)return;return startRadioConfigSync();},[user?.id]);useEffect(()=>{if(!user?.id||!NATIVE?.updateRuntimeConfig)return;let active=true;const apply=config=>{if(!active)return;try{NATIVE.updateRuntimeConfig(JSON.stringify(nativeRadioConfig(config))).catch(()=>{});}catch(e){}};const unsubscribe=subscribeRadioConfig(apply);getRadioConfig().then(apply).catch(()=>{});return()=>{active=false;unsubscribe();};},[user?.id]);useEffect(()=>{enabledRef.current=enabled},[enabled]);useEffect(()=>{channelRef.current=channelId},[channelId]);useEffect(()=>{mountedRef.current=true;return()=>{mountedRef.current=false;sessionRef.current++;cancelPlayback();if(pttReleaseTimerRef.current)clearTimeout(pttReleaseTimerRef.current);if(talkAutoStopTimerRef.current)clearTimeout(talkAutoStopTimerRef.current)}},[]);
const syncVolumePttNative=async(value)=>{try{if(NATIVE?.setVolumePttEnabled)await NATIVE.setVolumePttEnabled(!!value);else if(NATIVE?.setVolumePtt)await NATIVE.setVolumePtt(!!value)}catch(e){}};
const syncNative=async(overrides={})=>{
  if(!NATIVE||!user?.id||(resyncingRef.current&&!overrides.initialized))return;
  const generation=overrides.generation??sessionRef.current;
  try{const [token,refreshToken]=await Promise.all([SecureStore.getItemAsync('access'),SecureStore.getItemAsync('refresh')]);if(generation!==sessionRef.current||!mountedRef.current)return;
    const cid=Number(overrides.channelId??channelRef.current),ch=channelsRef.current.find(x=>Number(x.id)===cid),nextEnabled=overrides.enabled??enabledRef.current;
    const nextVolumePtt=overrides.volumePttEnabled??(volumePttRef.current&&nextEnabled);
    const cursor=overrides.lastMessageId??(listenAllRef.current?listenAllLastIdRef.current:lastIdRef.current);
    await NATIVE.configure(token||'',refreshToken||'',apiBase(),Number(user.id),cid,nextEnabled,cursor,overrides.listenAll??listenAllRef.current);
    if(generation!==sessionRef.current)return;
    if(NATIVE.setChannelInfo)await NATIVE.setChannelInfo(cid,String(ch?.name||ch?.title||`کانال ${cid}`));
    if(NATIVE.setUserInfo)await NATIVE.setUserInfo(String(user?.name||user?.full_name||[user?.first_name,user?.last_name].filter(Boolean).join(' ')).trim(),String(user?.role_title||user?.role_name||user?.position_name||user?.position||user?.role||'').trim(),shiftStartedAtRef.current);
    await syncVolumePttNative(nextVolumePtt);
  }catch(error){if(overrides.initialized)throw error;}
};
useEffect(()=>{if(!NATIVE)return;const sub=DeviceEventEmitter.addListener('khatyarRadioTokenRefreshed',event=>{if(event?.access&&event?.refresh)setTokens(event.access,event.refresh).catch(()=>{});});return()=>{try{sub.remove()}catch(_){}}},[]);
// A refreshed access token must reach the Android foreground service too.
// Otherwise its native poller keeps using the expired token after JS has recovered.
useEffect(()=>{if(!user?.id||!NATIVE)return;return onAccessTokenChanged(token=>{if(token&&mountedRef.current&&enabledRef.current&&readyRef.current&&!resyncingRef.current)syncNative({initialized:true}).catch(()=>{});});},[user?.id,enabled,channelId,volumePttEnabled]);
const sortRecentMessages=list=>{const map=new Map();for(const m of(Array.isArray(list)?list:[])){if(m&&m.id!=null)map.set(String(m.id),m)}return Array.from(map.values()).sort((a,b)=>Number(b?.id||0)-Number(a?.id||0)).slice(0,3)};
const loadRecentMessages=async({force=false}={})=>{if(!user?.id||!enabledRef.current||!channelRef.current||resyncingRef.current)return;if(!force&&Date.now()-lastRecentRequestAtRef.current<30000)return;if(recentLoadingRef.current){recentRefreshPendingRef.current=true;return}lastRecentRequestAtRef.current=Date.now();const requestId=++recentRequestIdRef.current;const requestedChannel=Number(channelRef.current);recentLoadingRef.current=true;try{const r=await request(`/radio-api-v2.php?op=responsible-recent&channel_id=${requestedChannel}`,{noStore:true});if(!mountedRef.current||requestId!==recentRequestIdRef.current||requestedChannel!==Number(channelRef.current))return;const list=Array.isArray(r?.messages)?r.messages:[];setRecentMessages(sortRecentMessages(list))}catch(e){}finally{recentLoadingRef.current=false;if(recentRefreshPendingRef.current){recentRefreshPendingRef.current=false;setTimeout(()=>loadRecentMessages(),0)}}};
const cancelPlayback=()=>{playbackRef.current?.cancel?.();setPlayingMessageId(0);setLastMessage(null);};
const beginSession=()=>{closeRealtime();const generation=++sessionRef.current;lastRecentRequestAtRef.current=0;resyncingRef.current=true;lastBusyRef.current=null;lastIdRef.current=0;listenAllLastIdRef.current=0;recentRequestIdRef.current+=1;setRecentMessages([]);setBusy(false);setSpeaker(null);cancelPlayback();readyRef.current=false;setReady(false);if(NATIVE)NATIVE.stop().catch(()=>{});return generation;};
const shiftDenied=e=>e?.confirmedRevocation||e?.errorCode==='radio_access_denied'||
  (Number(e?.status)===403&&/شیفت کاری|ورود خود را ثبت کنید|عضو این کانال نیستید|دسترسی این دستگاه|فقط برای سمت/.test(String(e?.message||'')));
const initializeLive=async(generation,cid,all=listenAllRef.current,bootstrapCursor=null)=>{
  if(initializingRef.current?.generation===generation)return initializingRef.current.promise;
  const task=(async()=>{
  if(!cid)return false;
  let response;
  try{response=bootstrapCursor===null?await request(`/radio-api-v2.php?op=${all?'poll-all':'poll'}&channel_id=${cid}&initialize=1`,{noStore:true,timeoutMs:8000}):{last_message_id:bootstrapCursor};}
  catch(error){
    if(shiftDenied(error)&&generation===sessionRef.current){
      // An explicit denial invalidates playback, PTT and the native session.
      powerOffLocal();
      setLoadError('برای استفاده از بی‌سیم ابتدا از «ثبت حضور من» ورود بزنید.');
      return false;
    }
    throw error;
  }
  if(!mountedRef.current||generation!==sessionRef.current||cid!==Number(channelRef.current))return false;
  const cursor=Number(response.last_message_id);
  if(!Number.isSafeInteger(cursor)||cursor<0)throw new Error('همگام‌سازی زندهٔ بی‌سیم ناموفق بود؛ دوباره کانال را بارگذاری کنید.');
  if(all)listenAllLastIdRef.current=cursor;else lastIdRef.current=cursor;
  await syncNative({channelId:cid,lastMessageId:cursor,listenAll:all,initialized:true,generation});
  if(generation!==sessionRef.current)return false;
  resyncingRef.current=false;readyRef.current=true;setReady(true);setLoadError('');return true;
  })();initializingRef.current={generation,promise:task};try{return await task;}finally{if(initializingRef.current?.promise===task)initializingRef.current=null;}
};
const apply=async(r,savedC,savedE,boot=false)=>{
  shiftStartedAtRef.current=shiftStartFromResponse(r);
  const generation=boot?sessionRef.current:beginSession(),list=extractChannels(r);channelsRef.current=list;setChannels(list);
  const cid=Number((boot?r?.channel_id:savedC)||r?.channel_id||r?.data?.channel_id||list?.[0]?.id||0),chosen=list.find(x=>Number(x.id)===cid)||list[0],actual=Number(chosen?.id||0);
  setChannelIdState(actual);channelRef.current=actual;
  const minLimit=Math.max(MIN_TALK_MS,Number(chosen?.min_talk_ms||MIN_TALK_MS)),limit=Math.max(minLimit,Number(chosen?.max_talk_ms||DEFAULT_TALK_MS));
  setMinTalkMs(minLimit);setMaxTalkMs(limit);limitRef.current=limit;
  const en=enabledRef.current && r?.shift_allowed!==false;setEnabledState(en);enabledRef.current=en;
  setShiftLimitToggleAllowed(!!r?.shift_limit_toggle_allowed);globalShiftLimitRef.current=!!r?.global_shift_restricted;setGlobalShiftLimitState(globalShiftLimitRef.current);
  const allowed=!!r?.listen_all_allowed,all=allowed&&!!r?.listen_all;setListenAllAllowed(allowed);setListenAllState(all);listenAllRef.current=all;
  if(actual&&en){const cursor=boot?(all?r.listen_all_last_message_id:chosen?.last_message_id):null;if(boot&&(!Number.isSafeInteger(Number(cursor))||cursor==null||Number(cursor)<0))throw new Error('پاسخ همگام‌سازی بی‌سیم نامعتبر است.');await initializeLive(generation,actual,all,boot?Number(cursor):null);}
  return list;
};
const load=async(boot=false)=>{
  if(!user?.id||!enabledRef.current||(!boot&&startupRef.current))return;if(takingRef.current||recordingRef.current||uploadingRef.current){setLoadError('پس از پایان ارسال پیام، کانال‌ها را بروزرسانی کنید.');return;}
  const sequence=++loadSequenceRef.current;setLoading(true);setLoadError('');
  try{
    const [savedE,savedC,savedV]=await Promise.all([AsyncStorage.getItem(powerKey),AsyncStorage.getItem(KEY_CHANNEL),AsyncStorage.getItem(KEY_VOLUME_PTT)]);
    const beganAt=Date.now();const response=boot?await request('/radio-api-v2.php?op=bootstrap',{method:'POST',body:{channel_id:Number(savedC)||0},noStore:true,queueIfOffline:false,timeoutMs:8000}):await request('/radio-api-v2.php?op=channels',{noStore:true,timeoutMs:8000});
    if(!mountedRef.current||sequence!==loadSequenceRef.current)return;
    if(boot&&(!response?.ok||response.bootstrap_version!==1))throw Object.assign(new Error('نسخه API بی‌سیم با نرم‌افزار سازگار نیست.'),{status:422});
    volumePttRef.current=savedV==='1';setVolumePttEnabledState(volumePttRef.current);const list=await apply(response,savedC,savedE,boot);policyRefreshAtRef.current=Date.now();
    if(boot&&readyRef.current)console.info('[radio] startup completed ms='+Math.max(0,Date.now()-beganAt));
    if(!mountedRef.current||sequence!==loadSequenceRef.current)return;
    if(response.shift_allowed===false){powerOffLocal();setLoadError('بی‌سیم غیرفعال است: برای استفاده باید در «ثبت حضور من» ورود ثبت کنید و خروج نزده باشید.');}
    else if(!list.length)setLoadError('هیچ کانال مجازی برای حساب شما دریافت نشد.');else if(!boot)setTimeout(()=>loadRecentMessages(),0);
  }catch(error){if(mountedRef.current&&sequence===loadSequenceRef.current)setLoadError(error.message||'دریافت کانال‌های بی‌سیم ناموفق بود.');if(boot)throw error;}
  finally{if(mountedRef.current&&sequence===loadSequenceRef.current)setLoading(false);}
};
useEffect(()=>{if(!user?.id){startupRef.current=false;startupPendingRef.current=false;startupFailuresRef.current=0;nextStartupAtRef.current=0;enabledRef.current=false;setEnabledState(false);setGlobalShiftLimitState(true);setShiftLimitToggleAllowed(false);loadSequenceRef.current++;shiftStartedAtRef.current='';beginSession();channelsRef.current=[];setChannels([]);setChannelIdState(0);setRecording(false);setRecentMessages([]);setLoadError('');if(NATIVE)NATIVE.stop().catch(()=>{});return}powerOffLocal();return()=>{try{if(nativeRecordingRef.current&&NATIVE?.stopOutgoingRecording)NATIVE.stopOutgoingRecording().catch(()=>{});nativeRecordingRef.current=false}catch(e){}try{recorder.stop()}catch(e){}}},[user?.id]);
// Native configuration is performed by initializeLive; token/volume changes are explicit.
const setGlobalShiftLimit=async value=>{
  if(!enabledRef.current||!shiftLimitToggleAllowed||loading||takingRef.current||recordingRef.current||uploadingRef.current)return;
  const next=!!value;
  setLoading(true);setLoadError('');
  try{
    const result=await request('/radio-api-v2.php?op=shift-limit-set',{method:'POST',body:{enabled:next},queueIfOffline:false,noStore:true});
    if(result?.global_shift_restricted!==next||result?.radio_limit_to_shift!==next)throw new Error('تغییر محدودیت عمومی توسط سرور تأیید نشد.');
    // The web checkbox and the mobile switch must read back the same
    // app_settings.radio_limit_to_shift value.
    const verified=await request('/radio-api-v2.php?op=channels',{noStore:true});
    if(verified?.global_shift_restricted!==next||verified?.radio_limit_to_shift!==next)throw new Error('وضعیت محدودیت عمومی با تنظیم سایت مطابقت ندارد.');
    globalShiftLimitRef.current=next;setGlobalShiftLimitState(next);
    await load();
  }catch(error){setLoadError(error?.message||'ذخیره محدودیت عمومی بی‌سیم ناموفق بود.');}
  finally{setLoading(false);}
};
const setVolumePttEnabled=async value=>{const next=!!value;volumePttRef.current=next;setVolumePttEnabledState(next);await AsyncStorage.setItem(KEY_VOLUME_PTT,next?'1':'0');await syncNative({volumePttEnabled:next});};
const powerOffLocal=()=>{
  pttDownRef.current=false;pttInputGenerationRef.current++;
  if(recordingRef.current){
    talkGenerationRef.current++;recordingRef.current=false;setRecording(false);setStatus('');
    if(talkAutoStopTimerRef.current)clearTimeout(talkAutoStopTimerRef.current);
    if(nativeRecordingRef.current){
      nativeRecordingRef.current=false;
      NATIVE.stopOutgoingRecording().then(r=>{if(r?.uri)return FileSystem.deleteAsync(r.uri,{idempotent:true});}).catch(()=>{});
    }else Promise.resolve(recorder.stop()).catch(()=>{});
    releaseTake().catch(()=>{});
  }
  startupRef.current=false;startupPendingRef.current=false;startupFailuresRef.current=0;nextStartupAtRef.current=0;enabledRef.current=false;setEnabledState(false);loadSequenceRef.current++;beginSession();setLoading(false);};
const setEnabled=async value=>{
  if(takingRef.current||recordingRef.current||uploadingRef.current)return;
  const next=!!value;
  if(startupRef.current||!user?.id)return;
  if(!next){const cid=channelRef.current;powerOffLocal();await AsyncStorage.setItem(powerKey,'0');if(cid)await request('/radio-api-v2.php?op=settings',{method:'POST',body:{enabled:false,channel_id:cid},queueIfOffline:false}).catch(()=>{});return;}
  if(!enabledRef.current){beginSession();enabledRef.current=true;setEnabledState(true);}
  startupPendingRef.current=true;
  if(networkReachableRef.current===false){setLoading(false);setLoadError('اینترنت در دسترس نیست؛ بی‌سیم پس از اتصال دوباره تلاش می‌کند.');return;}
  setLoading(true);startupRef.current=true;const startupSequence=loadSequenceRef.current+1;
  try{await load(true);
    if(startupSequence!==loadSequenceRef.current)return;
    if(!enabledRef.current||resyncingRef.current||!channelRef.current){powerOffLocal();return;}
    startupPendingRef.current=false;startupFailuresRef.current=0;nextStartupAtRef.current=0;
    await AsyncStorage.setItem(powerKey,'1');
  }catch(error){if(startupSequence!==loadSequenceRef.current)return;const code=Number(error?.status||0);if(shiftDenied(error)||code>=400&&code<500&&![401,403,408,429].includes(code)){powerOffLocal();setLoadError(error.message||'دسترسی بی‌سیم برقرار نشد.');}else{startupFailuresRef.current++;nextStartupAtRef.current=Date.now()+radioRetryDelay(startupFailuresRef.current);setLoadError(error.message||'ارتباط با سرور برقرار نشد؛ تلاش مجدد خودکار.');}}
  finally{if(startupSequence===loadSequenceRef.current)startupRef.current=false;if(mountedRef.current&&startupSequence===loadSequenceRef.current){setLoading(false);if(readyRef.current)loadRecentMessages();}}
};
useEffect(()=>{
  if(!user?.id)return;
  let alive=true,changed=false,sound=0;
  const generation=sessionRef.current,seen=new Set();
  const unsubscribe=subscribePunch(({owner,entry,audible,key})=>{
    if(owner!==Number(user.id)||seen.has(key))return;
    seen.add(key);if(seen.size>64)seen.delete(seen.values().next().value);
    changed=true;
    const ticket=++sound;
    if(entry){
      AsyncStorage.setItem(powerKey,'1').catch(()=>{});
      if(!enabledRef.current||startupPendingRef.current)setEnabled(true).catch(()=>{});
    }else{
      powerOffLocal();
      AsyncStorage.setItem(powerKey,'0').catch(()=>{});
    }
    try{entryPlayer.pause();exitPlayer.pause();}catch(_){}
    if(audible){
      const player=entry?entryPlayer:exitPlayer;
      Promise.resolve(player.seekTo(0)).then(()=>{if(alive&&ticket===sound)player.play();}).catch(()=>{});
    }
  });
  Promise.all([AsyncStorage.getItem(powerKey),AsyncStorage.getItem('attendance_local_open_v1')])
    .then(([intent,raw])=>{
      const open=JSON.parse(raw||'null');
      if(alive&&!changed&&generation===sessionRef.current&&intent==='1'&&
         Number(open?.owner_user_id)===Number(user.id)&&Number(open?.id)>0&&!open.check_out)
        return setEnabled(true);
    }).catch(()=>{});
  return ()=>{alive=false;unsubscribe();try{entryPlayer.pause();exitPlayer.pause();}catch(_){}};
},[user?.id]);
const setListenAll=async value=>{
  if(startupPendingRef.current||startupRef.current||!enabledRef.current||!listenAllAllowed||takingRef.current||recordingRef.current||uploadingRef.current)return;const next=!!value,generation=beginSession();setListenAllState(next);listenAllRef.current=next;setLoading(true);
  try{if(enabledRef.current)await initializeLive(generation,Number(channelRef.current),next);
    if(generation!==sessionRef.current)return;
    await request('/radio-api-v2.php?op=settings',{method:'POST',body:{enabled:enabledRef.current,channel_id:channelRef.current,listen_all:next},queueIfOffline:false});
  }catch(error){if(generation===sessionRef.current)setLoadError(error.message||'همگام‌سازی شنود ناموفق بود.');}
  finally{if(generation===sessionRef.current)setLoading(false);}
};
const setChannel=async id=>{
  if(startupPendingRef.current||startupRef.current||!enabledRef.current)return;
  const cid=Number(id),selected=channels.find(item=>Number(item.id)===cid);if(!selected||takingRef.current||recordingRef.current||uploadingRef.current)return;
  if(cid===Number(channelRef.current)&&!resyncingRef.current)return;
  const generation=beginSession();channelRef.current=cid;setChannelIdState(cid);setLoading(true);setLoadError('');
  const minLimit=Math.max(MIN_TALK_MS,Number(selected.min_talk_ms||MIN_TALK_MS)),limit=Math.max(minLimit,Number(selected.max_talk_ms||DEFAULT_TALK_MS));
  setMinTalkMs(minLimit);setMaxTalkMs(limit);limitRef.current=limit;
  try{if(!await initializeLive(generation,cid))return;
    await AsyncStorage.setItem(KEY_CHANNEL,String(cid));if(generation!==sessionRef.current)return;
    await request('/radio-api-v2.php?op=settings',{method:'POST',body:{enabled:enabledRef.current,channel_id:cid},queueIfOffline:false});
    if(generation===sessionRef.current&&Date.now()-lastRecentRefreshAtRef.current>=15000){lastRecentRefreshAtRef.current=Date.now();loadRecentMessages();}
  }catch(error){if(generation===sessionRef.current){if(Number(error?.status)===404&&String(error?.message||'').includes('کانال بی‌سیم یافت نشد')){setLoadError('فهرست کانال‌ها تغییر کرده است؛ در حال دریافت کانال‌های معتبر…');await load();return;}setLoadError(error.message||'تغییر کانال ناموفق بود؛ دوباره تلاش کنید.');}}
  finally{if(generation===sessionRef.current)setLoading(false);}
};
const playFile=async(message,{generation=sessionRef.current,manual=false,all=false}={})=>{
  const current=()=>mountedRef.current&&generation===sessionRef.current&&(manual||(!resyncingRef.current&&enabledRef.current))&&(all||Number(message.channel_id)===Number(channelRef.current));
  if(playbackRef.current)await playbackRef.current.done;
  if(!message?.audio_url||!current())return;
  const target=(FileSystem.cacheDirectory||FileSystem.documentDirectory)+`radio-${message.id}-${generation}.m4a`;
  let resolveDone;const entry={player:null,timer:null,finished:false,done:new Promise(resolve=>{resolveDone=resolve;})};
  const finish=()=>{if(entry.finished)return;entry.finished=true;if(entry.timer)clearTimeout(entry.timer);try{entry.player?.release();}catch(error){}FileSystem.deleteAsync(target,{idempotent:true}).catch(()=>{});if(playbackRef.current===entry){playbackRef.current=null;if(mountedRef.current)setPlayingMessageId(0);}resolveDone();};
  entry.cancel=finish;playbackRef.current=entry;
  try{const token=await SecureStore.getItemAsync('access'),url=message.audio_url.startsWith('http')?message.audio_url:apiBase().replace(/\/api$/,'')+message.audio_url;
    await FileSystem.downloadAsync(url,target,{headers:token?{Authorization:`Bearer ${token}`}:{}});
    if(!current()||entry.finished){FileSystem.deleteAsync(target,{idempotent:true}).catch(()=>{});finish();return;}
    await playReceiveLeadIn();if(!current()||entry.finished){finish();return;}
    try{await NATIVE?.setMaxMediaVolume?.();}catch(error){}
    if(!current()||entry.finished){finish();return;}
    entry.player=createAudioPlayer(target);entry.player.play();setLastMessage(message);setPlayingMessageId(Number(message.id)||0);
    entry.timer=setTimeout(async()=>{try{entry.player?.release();entry.player=null;if(current())await playReceiveTail();}finally{finish();}},Math.max(600,Number(message.duration_ms||0)+150));
    await entry.done;
  }catch(error){finish();}
};
// Keep failed long-polls from hammering PHP during a transient outage.
const pollFailRef=useRef(0),pollAllFailRef=useRef(0),nextPollAtRef=useRef(0),nextPollAllAtRef=useRef(0),reconnectRef=useRef(false),nextReconnectRef=useRef(0);
const radioRetryDelay=failures=>Math.min(30000,1500*Math.pow(2,Math.min(5,Math.max(0,failures-1))))+Math.floor(Math.random()*750);
const readLive=async(url,generation)=>{
  const ticket=NATIVE?.claimJsPoll?await NATIVE.claimJsPoll():-1;
  if(!ticket)return null;
  try{
    if(generation!==sessionRef.current||AppState.currentState!=='active')return null;
    return await request(url,{noStore:true,timeoutMs:8000});
  }finally{if(ticket>0)NATIVE.finishJsPoll(ticket);}
};
const poll=async({wait=true}={})=>{
  if(!user?.id||!enabledRef.current||AppState.currentState!=='active'||pollingRef.current||!channelRef.current||resyncingRef.current||listenAllRef.current||Date.now()<nextPollAtRef.current)return;
  pollingRef.current=true;const requestedChannel=Number(channelRef.current),generation=sessionRef.current;
  try{const response=await readLive(`/radio-api-v2.php?op=poll&channel_id=${requestedChannel}&after=${lastIdRef.current}&wait_ms=${wait?3500:0}`,generation);
    if(!response||AppState.currentState!=='active')return;
    if(!mountedRef.current||generation!==sessionRef.current||resyncingRef.current)return;
    pollFailRef.current=0;nextPollAtRef.current=0;setLoadError('');const channelBusy=!!response.busy;setBusy(channelBusy);setSpeaker(response.speaker_id?{id:Number(response.speaker_id),name:response.speaker_name||'کاربر در حال صحبت',role:response.speaker_role||''}:null);
    if(lastBusyRef.current!==null&&lastBusyRef.current!==channelBusy&&!recordingRef.current){playEffect(channelBusy?'channel_busy':'channel_free',channelBusy?squelchClosePlayer:squelchOpenPlayer)}lastBusyRef.current=channelBusy;
    for(const message of Array.isArray(response.messages)?response.messages:[]){
      if(generation!==sessionRef.current||resyncingRef.current)break;
      if(Number(message.channel_id)!==requestedChannel||Number(message.id)<=lastIdRef.current)continue;
      lastIdRef.current=Number(message.id);
      if(AppState.currentState==='active'&&Number(message.sender_id)!==Number(user.id))await playFile(message,{generation});
    }
    if(generation===sessionRef.current)loadRecentMessages();
  }catch(error){if(generation===sessionRef.current){if(shiftDenied(error)){powerOffLocal();setLoadError(error.message||'مجوز استفاده از بی‌سیم تأیید نشد.');}else{pollFailRef.current++;nextPollAtRef.current=Date.now()+radioRetryDelay(pollFailRef.current);if(mountedRef.current&&pollFailRef.current>=3)setLoadError(error.message||'دریافت پیام بی‌سیم ناموفق بود.');}}}
  finally{pollingRef.current=false;if(wsPendingRef.current&&wsConnectedRef.current){wsPendingRef.current=false;setTimeout(()=>listenAllRef.current?pollAll({wait:false}):poll({wait:false}),0);}}
};
const pollAll=async({wait=true}={})=>{
  if(!user?.id||!enabledRef.current||AppState.currentState!=='active'||!listenAllRef.current||pollAllRef.current||resyncingRef.current||Date.now()<nextPollAllAtRef.current)return;
  pollAllRef.current=true;const generation=sessionRef.current;
  try{const response=await readLive(`/radio-api-v2.php?op=poll-all&after=${listenAllLastIdRef.current}&wait_ms=${wait?3500:0}`,generation);
    if(!response||AppState.currentState!=='active')return;
    if(!mountedRef.current||generation!==sessionRef.current||resyncingRef.current)return;
    pollAllFailRef.current=0;nextPollAllAtRef.current=0;setLoadError('');
    const activeSpeaker=activeListenAllSpeaker(response);
    setBusy(!!activeSpeaker);setSpeaker(activeSpeaker);
    for(const message of Array.isArray(response.messages)?response.messages:[]){
      if(generation!==sessionRef.current||resyncingRef.current)break;
      if(Number(message.id)<=listenAllLastIdRef.current)continue;listenAllLastIdRef.current=Number(message.id);
      if(AppState.currentState==='active'&&Number(message.sender_id)!==Number(user.id))await playFile(message,{generation,all:true});
    }
  }catch(error){if(generation===sessionRef.current){if(shiftDenied(error)){powerOffLocal();setLoadError(error.message||'مجوز استفاده از بی‌سیم تأیید نشد.');}else{pollAllFailRef.current++;nextPollAllAtRef.current=Date.now()+radioRetryDelay(pollAllFailRef.current);if(pollAllFailRef.current>=3)setLoadError(error.message||'دریافت پیام شنود ناموفق بود.');}}}
  finally{pollAllRef.current=false;if(wsPendingRef.current&&wsConnectedRef.current){wsPendingRef.current=false;setTimeout(()=>listenAllRef.current?pollAll({wait:false}):poll({wait:false}),0);}}
};
const closeRealtime=()=>{wsAttemptRef.current++;wsConnectedRef.current=false;wsConnectingRef.current=false;wsPendingRef.current=false;const ws=wsRef.current;wsRef.current=null;if(ws){try{ws.close(1000,'radio session changed')}catch(_){try{ws.terminate?.()}catch(__){}}}};
const connectRealtime=async(generation)=>{
  if(wsConnectingRef.current||wsRef.current||generation!==sessionRef.current||!enabledRef.current||resyncingRef.current||AppState.currentState!=='active')return;
  wsConnectingRef.current=true;const attempt=++wsAttemptRef.current;let ws=null;
  try{
    if(listenAllRef.current)await pollAll();else await poll();
    if(attempt!==wsAttemptRef.current||generation!==sessionRef.current||AppState.currentState!=='active')return;
    const ticket=await request(`/radio-api-v2.php?op=realtime-ticket&channel_id=${Number(channelRef.current)}&listen_all=${listenAllRef.current?1:0}`,{noStore:true,queueIfOffline:false,timeoutMs:6000});
    if(!ticket?.ok||typeof ticket.ticket!=='string')throw new Error('WebSocket ticket unavailable');
    const base=apiBase().replace(/\/api\/?$/i,'').replace(/^https:\/\//i,'wss://').replace(/^http:\/\//i,'ws://');
    ws=new WebSocket(`${base}:9443/`);wsRef.current=ws;
    ws.onopen=()=>{if(attempt!==wsAttemptRef.current||generation!==sessionRef.current){ws.close();return;}try{ws.send(JSON.stringify({type:'auth',ticket:ticket.ticket}));}catch(_){ws.close();}};
    ws.onmessage=event=>{if(attempt!==wsAttemptRef.current||generation!==sessionRef.current)return;let message;try{message=JSON.parse(String(event?.data||''));}catch(_){return;}if(message?.type==='ready'){wsConnectedRef.current=true;lastWsSafetyPollAtRef.current=Date.now();pollFailRef.current=0;pollAllFailRef.current=0;return;}if(message?.type==='radio_changed'){if(listenAllRef.current){if(pollAllRef.current)wsPendingRef.current=true;else pollAll({wait:false});}else{if(pollingRef.current)wsPendingRef.current=true;else poll({wait:false});}}};
    ws.onerror=()=>{wsConnectedRef.current=false;};
    ws.onclose=()=>{if(attempt===wsAttemptRef.current){wsConnectedRef.current=false;if(wsRef.current===ws)wsRef.current=null;}};
  }catch(_){if(attempt===wsAttemptRef.current){wsConnectedRef.current=false;if(wsRef.current===ws)wsRef.current=null;}}
  finally{if(attempt===wsAttemptRef.current)wsConnectingRef.current=false;}
};
const presence=async()=>{if(!user?.id||!enabledRef.current||!channelRef.current)return;try{await request('/radio-api-v2.php?op=presence',{method:'POST',body:{channel_id:channelRef.current}})}catch(e){}};
const retryPendingShift=async()=>{
  if(startupPendingRef.current||startupRef.current||initializingRef.current||!resyncingRef.current||!enabledRef.current||!channelRef.current||reconnectRef.current||Date.now()<nextReconnectRef.current)return;
  reconnectRef.current=true;nextReconnectRef.current=Date.now()+7000;
  try{await initializeLive(sessionRef.current,Number(channelRef.current));}
  catch(error){if(mountedRef.current)setLoadError(error.message||'اتصال مجدد بی‌سیم ناموفق بود.');}
  finally{reconnectRef.current=false;}
};
const resyncToLive=async()=>{
  if(!enabledRef.current||startupPendingRef.current||startupRef.current||takingRef.current||recordingRef.current||uploadingRef.current)return;
  if(initializingRef.current)return;
  // Returning from background is not a new radio session. Keep the established
  // cursor and native service; reconnect the realtime transport in place.
  if(readyRef.current&&!resyncingRef.current){
    closeRealtime();
    connectRealtime(sessionRef.current);
    return;
  }
  const generation=beginSession();
  try{if(enabledRef.current&&channelRef.current)await initializeLive(generation,Number(channelRef.current));}
  catch(error){if(generation===sessionRef.current)setLoadError(error.message||'همگام‌سازی بی‌سیم ناموفق بود؛ بروزرسانی کنید.');}
};
useEffect(()=>{if(!user?.id||!enabled||!channelRef.current)return;lastPresenceAtRef.current=0;const tick=()=>{if(!enabledRef.current||startupPendingRef.current||startupRef.current||initializingRef.current||networkReachableRef.current===false||AppState.currentState!=='active')return;if(AppState.currentState==='active'&&!takingRef.current&&!recordingRef.current&&!uploadingRef.current&&!policyRefreshingRef.current&&Date.now()-policyRefreshAtRef.current>=30000){policyRefreshAtRef.current=Date.now();policyRefreshingRef.current=true;const policyGeneration=sessionRef.current;const policyOptions={noStore:true,queueIfOffline:false};const legacyPolicy=()=>request('/radio-api-v2.php?op=channels',policyOptions);(Date.now()<policyLegacyUntilRef.current?legacyPolicy():request('/radio-api-v2.php?op=policy',policyOptions).catch(error=>{if(error?.status===404&&policyGeneration===sessionRef.current){policyLegacyUntilRef.current=Date.now()+5*60*1000;return legacyPolicy();}throw error;})).then(r=>{if(policyGeneration!==sessionRef.current||typeof r?.global_shift_restricted!=='boolean')return;const next=r.global_shift_restricted;if(mountedRef.current&&next!==globalShiftLimitRef.current){globalShiftLimitRef.current=next;setGlobalShiftLimitState(next);load().catch(()=>{});}}).catch(()=>{}).finally(()=>{policyRefreshingRef.current=false});}if(resyncingRef.current){retryPendingShift();return;}if(!wsConnectedRef.current){if(listenAllRef.current)pollAll();else poll();}if(Date.now()-lastPresenceAtRef.current>=20000){lastPresenceAtRef.current=Date.now();presence()}};tick();loadRecentMessages();const t=setInterval(tick,3000),sub=AppState.addEventListener('change',s=>{if(s==='active'){nextPollAtRef.current=0;nextPollAllAtRef.current=0;nextReconnectRef.current=0;resyncToLive().then(()=>{tick();connectRealtime(sessionRef.current)});}else closeRealtime();});return()=>{clearInterval(t);try{sub.remove()}catch(e){}}},[user?.id,enabled,channelId]);
useEffect(()=>{if(!user?.id||!enabled||!channelRef.current){closeRealtime();return;}let active=true;const connect=()=>{if(active&&AppState.currentState==='active'&&!startupPendingRef.current&&!resyncingRef.current)connectRealtime(sessionRef.current)};connect();const timer=setInterval(connect,5000);return()=>{active=false;clearInterval(timer);closeRealtime();};},[user?.id,enabled,channelId,listenAll]);
useEffect(()=>{if(!user?.id||!enabled)return;const timer=setInterval(()=>{if(!wsConnectedRef.current||AppState.currentState!=='active'||Date.now()-lastWsSafetyPollAtRef.current<30000)return;lastWsSafetyPollAtRef.current=Date.now();if(listenAllRef.current)pollAll({wait:false});else poll({wait:false});},30000);return()=>clearInterval(timer);},[user?.id,enabled,channelId,listenAll]);
useEffect(()=>{if(!user?.id||!enabled)return;const retry=()=>{if(!enabledRef.current||!startupPendingRef.current||startupRef.current||networkReachableRef.current===false||AppState.currentState!=='active'||Date.now()<nextStartupAtRef.current)return;setEnabled(true).catch(()=>{});};const unsubscribe=NetInfo.addEventListener(state=>{const before=networkReachableRef.current;networkReachableRef.current=state?.isConnected===false||state?.isInternetReachable===false?false:state?.isConnected===true?true:null;if(before===false&&networkReachableRef.current===true){nextStartupAtRef.current=0;nextPollAtRef.current=0;nextPollAllAtRef.current=0;nextReconnectRef.current=0;if(startupPendingRef.current)retry();else if(resyncingRef.current)retryPendingShift();else if(listenAllRef.current)pollAll();else poll();}});const timer=setInterval(retry,3000);return()=>{clearInterval(timer);unsubscribe?.();networkReachableRef.current=null;};},[user?.id,enabled]);
useEffect(()=>{if(!NATIVE)return;const send=v=>{try{NATIVE.setForegroundState(v)?.catch(()=>{})}catch(e){}};send(AppState.currentState==='active');const sub=AppState.addEventListener('change',s=>send(s==='active'));const hb=setInterval(()=>{if(AppState.currentState==='active')send(true)},2000);return()=>{try{sub.remove()}catch(e){}clearInterval(hb);send(false)}},[]);
const releaseTake=async()=>{try{await request('/radio-api-v2.php?op=release',{method:'POST',body:{channel_id:talkChannelRef.current||channelRef.current},queueIfOffline:false})}catch(_){} };
const startTalk=async()=>{if(!enabledRef.current)return;if(takingRef.current||recordingRef.current||uploadingRef.current)return;takingRef.current=true;if(pttReleaseTimerRef.current){clearTimeout(pttReleaseTimerRef.current);pttReleaseTimerRef.current=null}const inputGeneration=++pttInputGenerationRef.current;pttDownRef.current=true;if(recordingRef.current)return;try{if(!channelRef.current){pttDownRef.current=false;Alert.alert('بی‌سیم',channels.length?'ابتدا یک کانال انتخاب کنید.':'هیچ کانال مجازی برای شما در دسترس نیست.');return}if(resyncingRef.current){pttDownRef.current=false;Alert.alert('بی‌سیم',/حضور|شیفت کاری|ورود بزنید|ورود ثبت/i.test(loadError)?'برای استفاده از بی‌سیم ابتدا از «ثبت حضور من» ورود بزنید.':'اتصال بی‌سیم در حال همگام‌سازی است؛ پس از برقراری اتصال دوباره تلاش کنید.');return}let mic=await getRecordingPermissionsAsync().catch(()=>({granted:false}));if(!mic?.granted)mic=await requestRecordingPermissionsAsync().catch(()=>({granted:false}));if(!mic?.granted){pttDownRef.current=false;return}if(!pttDownRef.current||inputGeneration!==pttInputGenerationRef.current)return;const r=await request('/radio-api-v2.php?op=take',{method:'POST',body:{channel_id:channelRef.current}});if(!r.ok)throw new Error(r.error);talkChannelRef.current=Number(r.channel_id||channelRef.current);if(!pttDownRef.current||inputGeneration!==pttInputGenerationRef.current){await releaseTake();return}const minLimit=Math.max(MIN_TALK_MS,Number(channels.find(x=>Number(x.id)===Number(channelRef.current))?.min_talk_ms||minTalkMs||MIN_TALK_MS));const limit=Math.max(minLimit,Number(r.lease_ms||limitRef.current||DEFAULT_TALK_MS));limitRef.current=limit;setMaxTalkMs(limit);await setAudioModeAsync({playsInSilentMode:true,allowsRecording:true,interruptionMode:'doNotMix'});if(!pttDownRef.current||inputGeneration!==pttInputGenerationRef.current){await releaseTake();return}await playEffect('ptt_press',pttPressPlayer,110);if(!pttDownRef.current||inputGeneration!==pttInputGenerationRef.current){await releaseTake();return}let nativeStarted=false;if(NATIVE?.startOutgoingRecording){try{await NATIVE.startOutgoingRecording();nativeRecordingRef.current=true;nativeStarted=true}catch(_){nativeRecordingRef.current=false}}if(!nativeStarted){await recorder.prepareToRecordAsync()}if(!pttDownRef.current||inputGeneration!==pttInputGenerationRef.current){if(nativeRecordingRef.current){try{await NATIVE.stopOutgoingRecording()}catch(_){}}nativeRecordingRef.current=false;try{await recorder.stop()}catch(_){ }await releaseTake();return}if(!nativeStarted)recorder.record();talkStartRef.current=Date.now();autoStoppedRef.current=false;recordingRef.current=true;talkGenerationRef.current+=1;setRecording(true);setStatus(`در حال صحبت… حداکثر ${Math.round(limit/1000)} ثانیه`);if(talkAutoStopTimerRef.current)clearTimeout(talkAutoStopTimerRef.current);const activeTalkGeneration=talkGenerationRef.current;talkAutoStopTimerRef.current=setTimeout(()=>{talkAutoStopTimerRef.current=null;if(recordingRef.current&&talkGenerationRef.current===activeTalkGeneration){autoStoppedRef.current=true;stopTalk({immediate:true})}},limit)}catch(e){pttDownRef.current=false;setStatus('');if(/استفاده|اشغال|busy|409|423/i.test(String(e?.message||e)))playEffect('channel_busy',squelchClosePlayer);try{await releaseTake()}catch(_){}Alert.alert('بی‌سیم',String(e.message||'').includes('استفاده')?'کانال در حال استفاده است.':(e.message||'امکان صحبت وجود ندارد.'))}finally{takingRef.current=false;if(!recordingRef.current)talkChannelRef.current=0}};
const sendAudio=async(uri,duration)=>{if(Number(duration)<minTalkMs)return null;const started=Date.now();const result=await uploadFile('/radio-api-v2.php?op=send',{channel_id:String(talkChannelRef.current||channelRef.current),duration_ms:String(Math.min(duration,limitRef.current))},'audio',uri,'radio.m4a','audio/mp4',{timeoutMs:30000,queueIfOffline:true,clientUuid:`radio_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`});console.info('[radio] audio delivery completed ms='+Math.max(0,Date.now()-started)+' queued='+Boolean(result?.queued));return result};
const finishTalk=async generation=>{if(!recordingRef.current||generation!==talkGenerationRef.current)return;recordingRef.current=false;if(talkAutoStopTimerRef.current){clearTimeout(talkAutoStopTimerRef.current);talkAutoStopTimerRef.current=null}uploadingRef.current=true;pttDownRef.current=false;setRecording(false);setStatus('در حال تکمیل ضبط و ارسال…');let uri=null;try{if(nativeRecordingRef.current&&NATIVE?.stopOutgoingRecording){const result=await NATIVE.stopOutgoingRecording();nativeRecordingRef.current=false;uri=result?.uri||result?.path||null}else{await recorder.stop();uri=recorder.uri}playEffect('release_click',releasePlayer);if(!uri)throw new Error('فایل صوتی ساخته نشد.');const duration=Math.max(300,Math.min(limitRef.current,Date.now()-(talkStartRef.current||Date.now())));if(duration<minTalkMs){await releaseTake();setStatus('');return}playEffect(autoStoppedRef.current?'eot':'roger',autoStoppedRef.current?eotPlayer:rogerPlayer);const delivery=await sendAudio(uri,duration);if(delivery?.queued){setStatus('پیام در صف ارسال ذخیره شد.');}else{setStatus('');loadRecentMessages();poll();}}catch(e){await releaseTake();setStatus('');Alert.alert('بی‌سیم',e.message||'ارسال پیام صوتی ناموفق بود.')}finally{if(uri)await FileSystem.deleteAsync(uri,{idempotent:true}).catch(()=>{});uploadingRef.current=false;talkChannelRef.current=0}};
const stopTalk=async({immediate=false}={})=>{++pttInputGenerationRef.current;if(!recordingRef.current){pttDownRef.current=false;return}if(immediate){if(pttReleaseTimerRef.current){clearTimeout(pttReleaseTimerRef.current);pttReleaseTimerRef.current=null}return finishTalk(talkGenerationRef.current)}pttDownRef.current=false;if(pttReleaseTimerRef.current)clearTimeout(pttReleaseTimerRef.current);const generation=talkGenerationRef.current;setStatus('در حال تکمیل ضبط…');pttReleaseTimerRef.current=setTimeout(()=>{pttReleaseTimerRef.current=null;if(!pttDownRef.current)finishTalk(generation)},PTT_RELEASE_GRACE_MS)};
useEffect(()=>{if(!NATIVE)return;const sub=DeviceEventEmitter.addListener('khatyarRadioPTT',event=>{if(event?.source==='radio_refresh'){
  const generation=sessionRef.current;
  if(enabledRef.current)request('/radio-api-v2.php?op=policy',{noStore:true,queueIfOffline:false})
    .catch(error=>{if(generation===sessionRef.current&&shiftDenied(error))powerOffLocal();});
  return;
}if(event?.source==='attendance_revoked'){powerOffLocal();return;}if(event?.down)startTalk();else stopTalk()});return()=>{try{sub.remove()}catch(_){}}},[NATIVE,startTalk,stopTalk]);
const value=useMemo(()=>({enabled,ready,channels,channelId,busy,speaker,recording,status,lastMessage,recentMessages,playingMessageId,maxTalkMs,minTalkMs,loading,loadError,listenAll,listenAllAllowed,globalShiftLimit,shiftLimitToggleAllowed,setGlobalShiftLimit,volumePttEnabled,setVolumePttEnabled,setListenAll,setEnabled,setChannel,startTalk,stopTalk,reloadChannels:()=>startupPendingRef.current?setEnabled(true):load(),playRecentMessage:async message=>{if(message?.audio_url)await playFile(message,{manual:true})},backgroundRadio:!!NATIVE}),[enabled,ready,channels,channelId,busy,speaker,recording,status,lastMessage,recentMessages,playingMessageId,maxTalkMs,minTalkMs,loading,loadError,listenAll,listenAllAllowed,globalShiftLimit,shiftLimitToggleAllowed,volumePttEnabled]);return <RadioContext.Provider value={value}>{children}</RadioContext.Provider>};export const useRadio=()=>useContext(RadioContext);
