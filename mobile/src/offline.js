import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Network from 'expo-network';
import * as FileSystem from 'expo-file-system/legacy';
import { readVerifiedUser } from './offlineSession';
const KEY='offline_queue_v2';let flushPromise=null;let lastAutomaticFlushAt=0;let storageLock=Promise.resolve();const retryLocks=new Map();
const queueListeners=new Set();
export function subscribeOfflineQueueChanges(listener){queueListeners.add(listener);return()=>queueListeners.delete(listener);}
function emitQueueChanges(items,receipt=null){for(const listener of queueListeners){try{listener(items,receipt);}catch(_){}}}
function withStorageLock(fn){const run=storageLock.then(fn,fn);storageLock=run.catch(()=>{});return run;}
function uuid(){return'q_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,10)}
async function preserveQueuedPhoto(item, clientUuid, created) {
  const body=item?.body;
  const photo=body?.photo_data;
  if(typeof photo!=='string' || !photo.startsWith('data:image/')) return item;
  const comma=photo.indexOf(',');
  if(comma<0 || !/;base64$/i.test(photo.slice(0,comma)))throw new Error('فرمت عکس برای صف آفلاین معتبر نیست.');
  const dir=FileSystem.documentDirectory;
  if(!dir)throw new Error('فضای دائمی برای ذخیره تصویر آفلاین در دسترس نیست.');
  const uri=`${dir}official-visit-${String(clientUuid).replace(/[^a-zA-Z0-9_-]/g,'')}.jpg`;
  created.push(uri);
  await FileSystem.writeAsStringAsync(uri,photo.slice(comma+1),{encoding:FileSystem.EncodingType.Base64});
  return {...item,body:{...body,photo_data:null,photo_file_uri:uri,photo_mime:photo.slice(5,comma).split(';')[0]}};
}
// Persist embedded photo/PDF data URIs as files. This supports report
// attachments and complaint signatures, not only official visit photos.
async function persistEmbeddedAssets(value,clientUuid,created,index={n:0}) {
  if(typeof value==='string') {
    const match=/^data:(image\/(?:jpeg|png|webp)|application\/pdf);base64,([A-Za-z0-9+/=\r\n]+)$/i.exec(value);
    if(!match || (value.length<8192&&match[1].toLowerCase()==='application/pdf'))return value;
    const dir=FileSystem.documentDirectory;
    if(!dir)throw new Error('فضای دائمی برای ذخیره پیوست آفلاین در دسترس نیست.');
    const ext=match[1]==='application/pdf'?'pdf':match[1].split('/')[1];
    const uri=`${dir}offline-asset-${String(clientUuid).replace(/[^a-zA-Z0-9_-]/g,'')}-${++index.n}.${ext}`;
    // Register the destination first, so a partial write is cleaned on failure.
    created.push(uri);
    await FileSystem.writeAsStringAsync(uri,match[2],{encoding:FileSystem.EncodingType.Base64});
    return {__khatyar_offline_asset:uri,mime:match[1]};
  }
  if(Array.isArray(value)) {
    const out=[];
    for(const part of value)out.push(await persistEmbeddedAssets(part,clientUuid,created,index));
    return out;
  }
  if(value && typeof value==='object') {
    const out={};
    for(const [key,part] of Object.entries(value))
      out[key]=await persistEmbeddedAssets(part,clientUuid,created,index);
    return out;
  }
  return value;
}
async function deleteEmbeddedAssets(value) {
  if(!value || typeof value!=='object')return;
  if(typeof value.__khatyar_offline_asset==='string'){
    const uri=value.__khatyar_offline_asset;
    if((FileSystem.documentDirectory||'') && uri.startsWith(FileSystem.documentDirectory) && uri.includes('offline-asset-'))
      await FileSystem.deleteAsync(uri,{idempotent:true}).catch(()=>{});
    return;
  }
  for(const part of Object.values(value))await deleteEmbeddedAssets(part);
}
async function deleteQueuedPhoto(item) {
  await deleteEmbeddedAssets(item?.body);
  // Multipart attachments are copied into app-owned document storage by
  // queueMultipart(). Clean up that copy only after confirmed delivery.
  if(item?.kind==='multipart' && typeof item.fileUri==='string') {
    const multipartUri=item.fileUri;
    if((FileSystem.documentDirectory||'') && multipartUri.startsWith(FileSystem.documentDirectory) &&
       multipartUri.includes('offline-') && multipartUri.includes(String(item.client_uuid||''))) {
      await FileSystem.deleteAsync(multipartUri,{idempotent:true}).catch(()=>{});
    }
  }
  const uri=item?.body?.photo_file_uri;
  if(typeof uri==='string' && uri.startsWith(FileSystem.documentDirectory||'') && uri.includes('official-visit-')) {
    await FileSystem.deleteAsync(uri,{idempotent:true}).catch(()=>{});
  }
}
function normalizeQueue(value){const source=Array.isArray(value)?value:[];let changed=!Array.isArray(value);const normalized=source.filter(x=>x&&typeof x==='object'&&x.path).map(item=>{if(typeof item.client_uuid==='string'&&item.client_uuid.trim())return item;changed=true;return{...item,client_uuid:uuid()}});return{normalized,changed}}
export async function enqueue(item={}) {
  if(!item?.path)throw new Error('مسیر عملیات آفلاین نامعتبر است.');
  return withStorageLock(async()=>{
    const queue=await pending();
    const clientUuid=typeof item.client_uuid==='string'&&item.client_uuid.trim()?item.client_uuid:uuid();
    const owner=await readVerifiedUser().catch(()=>null);
    if(!owner?.id)throw new Error('برای ثبت آفلاین، ابتدا با حساب کاربری تأییدشده وارد شوید.');
    const existing=queue.find(x=>String(x.client_uuid||'')===String(clientUuid));
    if(existing){
      if(!existing.owner_user_id || String(existing.owner_user_id)!==String(owner.id) || existing.path!==item.path)
        throw new Error('این شناسه عملیات قبلاً برای حساب یا مسیر دیگری ثبت شده است.');
      const serverAt=Number(item.server_retry_at||0);
      if(Number.isSafeInteger(serverAt)&&serverAt>Number(existing.server_retry_at||0)){
        existing.server_retry_at=serverAt;existing.next_attempt_at=Math.max(serverAt,Number(existing.next_attempt_at||0));
        await AsyncStorage.setItem(KEY,JSON.stringify(queue));emitQueueChanges(queue);
      }
      return clientUuid;
    }
    let stored;
    const created=[];
    try {
      stored=await preserveQueuedPhoto(item,clientUuid,created);
      stored={...stored,body:await persistEmbeddedAssets(stored.body,clientUuid,created,{n:0})};
      if(item.path==='/my/presence-check'&&(!stored.body?.selfie?.__khatyar_offline_asset||!stored.body?.vehicles_photo?.__khatyar_offline_asset))
        throw new Error('هر دو تصویر صحت‌سنجی باید در حافظه دائمی ذخیره شوند.');
    } catch(error) {
      for(const uri of created)await FileSystem.deleteAsync(uri,{idempotent:true}).catch(()=>{});
      if(stored)await deleteQueuedPhoto(stored);
      throw error;
    }
    const record={...stored,client_uuid:clientUuid,owner_user_id:owner?.id||null,
      type:item.type||item.path||'unknown',queued_at:Number(item.queued_at||Date.now()),attempts:Number(item.attempts||0),delivery_status:'pending'};
    try{await AsyncStorage.setItem(KEY,JSON.stringify([...queue,record]));}
    catch(error){await deleteQueuedPhoto(stored);throw new Error('فضای ذخیره‌سازی صف آفلاین کافی نیست. ثبت انجام نشد.');}
    emitQueueChanges([...queue,record]);
    return clientUuid;
  });
}
export async function pending(){const raw=await AsyncStorage.getItem(KEY);if(!raw)return[];try{const parsed=JSON.parse(raw);const{normalized,changed}=normalizeQueue(parsed);if(changed)await AsyncStorage.setItem(KEY,JSON.stringify(normalized));return normalized}catch(error){throw new Error('خواندن صف آفلاین ممکن نیست؛ داده‌ها برای جلوگیری از حذف ناخواسته حفظ شده‌اند.')}}
export async function clearQueue(){
  return withStorageLock(async()=>{
    const queue=await pending();
    await AsyncStorage.removeItem(KEY);
    emitQueueChanges([]);
    for(const item of queue)await deleteQueuedPhoto(item);
  });
}
export async function removeSynced(ids=[],receipt=null){return withStorageLock(async()=>{const idSet=new Set((ids||[]).map(String));const queue=await pending();const remaining=queue.filter(item=>!idSet.has(String(item.client_uuid||'')));await AsyncStorage.setItem(KEY,JSON.stringify(remaining));emitQueueChanges(remaining,receipt);
    for(const item of queue.filter(x=>idSet.has(String(x.client_uuid||''))))await deleteQueuedPhoto(item);
    return queue.length-remaining.length;});}
async function updateItem(item,patch){return withStorageLock(async()=>{const queue=await pending();const i=queue.findIndex(x=>String(x.client_uuid||'')===String(item.client_uuid||''));if(i<0)return;queue[i]={...queue[i],...patch};await AsyncStorage.setItem(KEY,JSON.stringify(queue));});}
export async function hasPendingPath(path){const queue=await pending();return queue.some(item=>String(item?.path||'')===String(path||''));}
// Stop a batch after a transport/server outage: otherwise every queued item
// immediately repeats the same failing request and amplifies the incident.
function deliveryStatus(error) {
  const status=Number(error?.status||0);
  if(status===409)return Number(error?.retryAfterMs||0)>0?'retryable':'needs_reconciliation';
  if(status===401||status===403)return 'needs_authorization';
  if(status===400||status===404||status===413||status===415||status===422)return 'rejected';
  return 'retryable';
}

function deliveryRetryTimes(error,attempt,now=Date.now()){
  const advertised=Number(error?.retryAfterMs||0);
  const serverDelay=Number.isSafeInteger(advertised)&&advertised>0?advertised:0;
  const exponential=Math.min(15*60*1000,30000*Math.pow(2,Math.min(5,Math.max(0,attempt-1))));
  const jitter=Math.round(exponential*(0.5+Math.random()*0.5));
  return {next_attempt_at:now+Math.max(jitter,serverDelay),server_retry_at:serverDelay?now+serverDelay:0};
}
function serverRetryPending(item,now=Date.now()){
  return Number(item.server_retry_at||0)>now;
}
function isTemporaryDeliveryFailure(error){
  const status=Number(error?.status||0);
  if(status===408||status===429||status===409&&Number(error?.retryAfterMs||0)>0||status>=500&&status<=599||status===401)return true;
  if(status>=400&&status<500)return false;
  const message=String(error?.message||error||'');
  return /اتصال به سرور|ارتباط با سرور|زمان انتظار|زمان ارسال|Network request failed|Failed to fetch|خطای داخلی سرور|پاسخ JSON دریافت نشد|سرور موقتاً/.test(message);
}
// Preserve FIFO within each dependent attendance stream while ensuring a
// backlog of large report images cannot delay an employee's clock-in/out.
// Presence proof follows attendance receipts, other writes remain FIFO.
function orderedReplayItems(queue){
  // Attendance must precede large report uploads, but successive sessions
  // still require chronological FIFO. In particular, an earlier checkout
  // must be delivered before a later check-in. Reorder ONLY an explicitly
  // linked check-in that follows its dependent checkout in an old queue.
  const attendance=queue.filter(item=>item?.path==='/my/checkin'||item?.path==='/my/checkout');
  for(let i=0;i<attendance.length;i++){
    const exit=attendance[i];
    if(exit.path!=='/my/checkout'||!exit.body?.checkin_client_uuid)continue;
    const dependency=attendance.findIndex((item,n)=>n>i&&item.path==='/my/checkin'&&
      String(item.client_uuid)===String(exit.body.checkin_client_uuid)&&
      String(item.owner_user_id)===String(exit.owner_user_id));
    if(dependency>i){
      const [entry]=attendance.splice(dependency,1);
      attendance.splice(i,0,entry);
      i++;
    }
  }
  return [...attendance,
    ...queue.filter(item=>item?.path==='/my/presence-check'),
    ...queue.filter(item=>item?.path!=='/my/checkin'&&item?.path!=='/my/checkout'&&item?.path!=='/my/presence-check'&&!/^\/(?:locations|activity\/)/.test(item.path)),
    ...queue.filter(item=>/^\/(?:locations|activity\/)/.test(item.path))];
}
export async function flush(send,{force=false,paths=null,reconcileConflicts=false}={}){if(flushPromise)return flushPromise;if(!force&&Date.now()-lastAutomaticFlushAt<20000)return 0;if(!force)lastAutomaticFlushAt=Date.now();flushPromise=(async()=>{let net;try{net=await Network.getNetworkStateAsync()}catch(_){net={isInternetReachable:true}}if(!force&&net.isConnected===false)return 0;const queue=await pending();if(!queue.length)return 0;let synced=0,attempted=0,attendanceBlocked=false;const selected=Array.isArray(paths)?new Set(paths.map(String)):null;for(const item of orderedReplayItems(queue)){if(selected&&!selected.has(String(item.path||'')))continue;
      const owner=await readVerifiedUser().catch(()=>null);
      if(!owner?.id || !item.owner_user_id || String(item.owner_user_id)!==String(owner.id))continue;
      const attendance=item.path==='/my/checkin'||item.path==='/my/checkout';
      if(attendanceBlocked&&(attendance||item.path==='/my/presence-check'&&!item.body?.immediate))continue;
      if(retryLocks.has(String(item.client_uuid))){if(attendance){if(!reconcileConflicts)break;attendanceBlocked=true;}continue;}
      // A checkout tied to an offline check-in must never outrun that
      // check-in's durable server acknowledgement. Failed/paused check-ins
      // remain in the queue; keep the dependent exit untouched until the
      // next successful replay, preserving its capture timestamp and UUID.
      if(item.path==='/my/checkout'&&item.body?.checkin_client_uuid){
        const outstanding=await pending();
        if(outstanding.some(other=>other.path==='/my/checkin'&&
          String(other.owner_user_id)===String(item.owner_user_id)&&
          String(other.client_uuid)===String(item.body.checkin_client_uuid)))
          continue;
      }
      const attempts=Number(item.attempts||0),last=Number(item.last_attempt_at||0);const now=Date.now();const blocked=['rejected','needs_reconciliation'].includes(item.delivery_status);const next=Number(item.next_attempt_at||0)||(last?last+Math.min(15*60*1000,Math.max(30*1000,attempts*30*1000)):0);const canReconcile=reconcileConflicts&&item.delivery_status==='needs_reconciliation'&&
        ['/my/checkin','/my/checkout','/my/presence-check','/checklist/durable'].includes(item.path)&&
        !serverRetryPending(item,now)&&(force||Number(item.reconcile_after||0)<=now);
      if(canReconcile){
        if(attempted>=10)break;attempted++;
        try{
          const receipt=await send(item,{reconcileOnly:true});
          if(receipt?.ok===true&&!receipt.queued){
            await removeSynced([item.client_uuid],{item,result:receipt});synced++;continue;
          }
          await updateItem(item,{reconcile_after:now+15*60*1000});
        }catch(e){
          await updateItem(item,{reconcile_after:now+15*60*1000,...deliveryRetryTimes(e,Math.max(1,attempts),now),last_error:String(e?.message||e).slice(0,500)});
          if(isTemporaryDeliveryFailure(e))break;
        }
        if(attendance)attendanceBlocked=true;
        continue;
      }
      if(serverRetryPending(item,now)||blocked||(!force&&next>now)){if(attendance){if(!reconcileConflicts)break;attendanceBlocked=true;}continue;}
      if(attempted>=10)break;attempted++;try{
        await updateItem(item,{delivery_status:'sending'});
        const res=await send(item);
        if(res?.queued){await updateItem(item,{delivery_status:'pending'});continue;}
        if(res?.ok===false)throw Object.assign(new Error(res.error||res.message||'سرور عملیات را تأیید نکرد'),{status:422});
        await removeSynced([item.client_uuid],{item,result:res});synced++;
      }catch(e){
        const tried=attempts+(e?.capacityPaused?0:1);
        await updateItem(item,{delivery_status:deliveryStatus(e),attempts:tried,last_attempt_at:Date.now(),...deliveryRetryTimes(e,Math.max(1,tried)),last_error:String(e?.message||e).slice(0,500)});
        // A disputed checkout/check-in boundary needs authoritative
        // reconciliation before sending later attendance from this device.
        // Continuing would generate misleading "already open" failures.
        if(isTemporaryDeliveryFailure(e))break;
        if(attendance){if(!reconcileConflicts)break;attendanceBlocked=true;}
        continue;
      }}return synced})();try{return await flushPromise}finally{flushPromise=null}}

export async function retryOne(clientUuid,send){
  const key=String(clientUuid||'');
  if(retryLocks.has(key))return retryLocks.get(key);
  // Wait for an active automatic flush before examining the queue. The
  // same operation must not be sent through both paths concurrently.
  if(flushPromise)await flushPromise;
  if(retryLocks.has(key))return retryLocks.get(key);
  const task=(async()=>{
    const queue=await pending();const item=queue.find(x=>String(x?.client_uuid||'')===key);
    if(!item)throw new Error('این مورد دیگر در صف ارسال نیست یا قبلاً ارسال شده است.');
    if(serverRetryPending(item))throw Object.assign(new Error('سرور زمان ارسال مجدد را مشخص کرده است؛ کمی بعد دوباره تلاش کنید.'),{status:429,retryAfterMs:Number(item.server_retry_at)-Date.now()});
    const owner=await readVerifiedUser().catch(()=>null);
    if(!owner?.id || !item.owner_user_id || String(item.owner_user_id)!==String(owner.id))
      throw new Error('این مورد مربوط به حساب دیگری است یا ورود شما تأیید نشده است.');
    if(item.path==='/my/presence-check'&&!item.body?.immediate&&queue.some(other=>other.path==='/my/checkin'&&String(other.owner_user_id)===String(item.owner_user_id)))
      throw new Error('ابتدا باید رسید ثبت ورود از سرور دریافت شود. تصاویر محفوظ هستند.');
    if(item.path==='/my/checkout'&&item.body?.checkin_client_uuid){
      const outstanding=await pending();
      if(outstanding.some(other=>other.path==='/my/checkin'&&
        String(other.owner_user_id)===String(item.owner_user_id)&&
        String(other.client_uuid)===String(item.body.checkin_client_uuid)))
        throw new Error('ابتدا باید رسید ثبت ورود مرتبط با این خروج از سرور دریافت شود.');
    }
    try{
      await updateItem(item,{delivery_status:'sending'});
      const res=await send(item);
      if(res?.queued)throw new Error('هنوز ارتباط با سرور برقرار نیست.');
      if(res?.ok===false)throw Object.assign(new Error(res.error||res.message||'سرور عملیات را تأیید نکرد'),{status:422});
      await removeSynced([item.client_uuid],{item,result:res});return res;
    }catch(e){
      const tried=Number(item.attempts||0)+(e?.capacityPaused?0:1);
      await updateItem(item,{delivery_status:deliveryStatus(e),attempts:tried,last_attempt_at:Date.now(),...deliveryRetryTimes(e,Math.max(1,tried)),last_error:String(e?.message||e).slice(0,500)});
      throw e;
    }
  })();
  retryLocks.set(key,task);
  try{return await task}finally{if(retryLocks.get(key)===task)retryLocks.delete(key)}
}
