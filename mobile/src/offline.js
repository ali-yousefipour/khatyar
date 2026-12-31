import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Network from 'expo-network';
import * as FileSystem from 'expo-file-system/legacy';
import { readVerifiedUser } from './offlineSession';
const KEY='offline_queue_v2';const PORTRAIT_KEY='offline_driver_portraits_v1';
const MAX_AUTOMATIC_DELIVERY_ATTEMPTS=6;
const isPortrait=item=>/^\/driver-photos\/\d+$/.test(item?.path||'');
async function saveQueues(rows){
  // Only write a queue when its content changed. An interrupted storage
  // acknowledgement must be reconciled against the key that actually
  // committed, not a preceding unrelated portrait/normal queue write.
  // This also preserves the independent driver-portrait outbox on failure.
  const normal=JSON.stringify(rows.filter(x=>!isPortrait(x)));
  const portraits=JSON.stringify(rows.filter(isPortrait));
  const [storedNormal,storedPortraits]=await Promise.all([
    AsyncStorage.getItem(KEY),AsyncStorage.getItem(PORTRAIT_KEY)
  ]);
  if(normal!==storedNormal)await AsyncStorage.setItem(KEY,normal);
  if(portraits!==storedPortraits)await AsyncStorage.setItem(PORTRAIT_KEY,portraits);
}let flushPromise=null;let lastAutomaticFlushAt=0;let storageLock=Promise.resolve();const retryLocks=new Map();
const queueListeners=new Set();
export function subscribeOfflineQueueChanges(listener){queueListeners.add(listener);return()=>queueListeners.delete(listener);}
function emitQueueChanges(items,receipt=null){for(const listener of queueListeners){try{listener(items,receipt);}catch(_){}}}
function withStorageLock(fn){const run=storageLock.then(fn,fn);storageLock=run.catch(()=>{});return run;}
function uuid(){return'q_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,10)}
// SHA-256 over decoded bytes, not the base64 representation. No platform
// crypto package or network request is needed to verify durable evidence.
export function sha256Base64(encoded){
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const value=encoded.replace(/[\r\n]/g,'');
  if(!/^[A-Za-z0-9+/]+={0,2}$/.test(value)||value.length%4===1)throw new Error('فرمت پیوست نامعتبر است.');
  const rawLength=Math.floor(value.replace(/=+$/,'').length*6/8);
  const size=Math.ceil((rawLength+9)/64)*64, bytes=new Uint8Array(size);
  let acc=0,bits=0,n=0;
  for(const c of value){if(c==='=')break;acc=(acc<<6)|alphabet.indexOf(c);bits+=6;if(bits>=8){bits-=8;bytes[n++]=(acc>>>bits)&255;}}
  bytes[rawLength]=128;
  const view=new DataView(bytes.buffer);
  view.setUint32(size-4,(rawLength*8)>>>0,false);
  view.setUint32(size-8,Math.floor(rawLength*8/4294967296),false);
  const k=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const h=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const w=new Uint32Array(64),ror=(x,n)=>(x>>>n)|(x<<(32-n));
  for(let offset=0;offset<size;offset+=64){
    for(let i=0;i<16;i++)w[i]=view.getUint32(offset+i*4,false);
    for(let i=16;i<64;i++){const x=w[i-15],y=w[i-2];w[i]=(w[i-16]+(ror(x,7)^ror(x,18)^(x>>>3))+w[i-7]+(ror(y,17)^ror(y,19)^(y>>>10)))>>>0;}
    let [a,b,c,d,e,f,g,j]=h;
    for(let i=0;i<64;i++){const t1=(j+(ror(e,6)^ror(e,11)^ror(e,25))+((e&f)^(~e&g))+k[i]+w[i])>>>0,t2=((ror(a,2)^ror(a,13)^ror(a,22))+((a&b)^(a&c)^(b&c)))>>>0;j=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;}
    [a,b,c,d,e,f,g,j].forEach((v,i)=>{h[i]=(h[i]+v)>>>0;});
  }
  return h.map(v=>v.toString(16).padStart(8,'0')).join('');
}
// A queue record is acknowledged only after an atomic same-directory rename.
async function writeQueueAsset(uri,base64,created){
  const temp=uri+'.partial';
  created.push(temp,uri);
  const normalized=base64.replace(/[\r\n]/g,'');
  await FileSystem.writeAsStringAsync(temp,normalized,{encoding:FileSystem.EncodingType.Base64});
  const copy=await FileSystem.readAsStringAsync(temp,{encoding:FileSystem.EncodingType.Base64});
  if(copy.replace(/[\r\n]/g,'')!==normalized)throw new Error('یکپارچگی فایل صف تأیید نشد.');
  const before=await FileSystem.getInfoAsync(temp,{md5:true});
  if(!before.exists||!(before.size>0)||!before.md5)throw new Error('فایل صف ناقص است.');
  await FileSystem.moveAsync({from:temp,to:uri});
  const after=await FileSystem.getInfoAsync(uri,{md5:true});
  if(!after.exists||after.size!==before.size||after.md5!==before.md5)throw new Error('یکپارچگی فایل صف تأیید نشد.');
  return {asset_size:after.size,asset_md5:after.md5,asset_sha256:sha256Base64(normalized)};
}
async function preserveQueuedPhoto(item, clientUuid, created) {
  const body=item?.body;
  const photo=body?.photo_data;
  if(typeof photo!=='string' || !photo.startsWith('data:image/')) return item;
  const comma=photo.indexOf(',');
  if(comma<0 || !/;base64$/i.test(photo.slice(0,comma)))throw new Error('فرمت عکس برای صف آفلاین معتبر نیست.');
  const dir=FileSystem.documentDirectory;
  if(!dir)throw new Error('فضای دائمی برای ذخیره تصویر آفلاین در دسترس نیست.');
  const uri=`${dir}official-visit-${String(clientUuid).replace(/[^a-zA-Z0-9_-]/g,'')}.jpg`;
  const integrity=await writeQueueAsset(uri,photo.slice(comma+1),created);
  return {...item,body:{...body,photo_data:null,photo_file_uri:uri,photo_mime:photo.slice(5,comma).split(';')[0],photo_integrity:integrity}};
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
    const integrity=await writeQueueAsset(uri,match[2],created);
    return {__khatyar_offline_asset:uri,mime:match[1],...integrity};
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
// Called under the storage lock, before new writes. Only our own image
// namespaces are eligible. A corrupt queue must never trigger deletion.
let recovered=false;
async function persistMultipartFile(item,uuid,created){
  if(item.kind!=='multipart'||!item.copy_multipart)return item;
  const {copy_multipart,...record}=item;
  if(!item.fileUri)return record;
  if(/^https?:\/\//i.test(String(item.fileUri)))throw new Error('فایل پیوست باید در حافظه دستگاه قابل دسترسی باشد.');
  const dir=FileSystem.documentDirectory;
  if(!dir)throw new Error('فضای دائمی برای نگهداری پیوست در دسترس نیست.');
  if(!/^[A-Za-z0-9_-]{1,120}$/.test(uuid))throw new Error('شناسه پیوست معتبر نیست.');
  const ext=String(item.fileName||'').match(/\.([a-zA-Z0-9]{1,8})$/)?.[1]?.toLowerCase()||'bin';
  const uri=dir+'offline-upload-'+uuid+'.'+ext,partial=uri+'.partial';
  const before=await FileSystem.getInfoAsync(item.fileUri,{md5:true});
  if(!before.exists||!before.md5||!(Number(before.size)>0))throw new Error('فایل پیوست قابل اعتبارسنجی نیست.');
  const isJpeg=String(item.mimeType||'').toLowerCase()==='image/jpeg';
  if(isJpeg&&before.size>120*1024)throw new Error('حجم تصویر JPG بیشتر از ۱۲۰ کیلوبایت است.');
  const sha=isJpeg?sha256Base64(await FileSystem.readAsStringAsync(item.fileUri,{encoding:FileSystem.EncodingType.Base64})):null;
  created.push(partial,uri);
  await FileSystem.copyAsync({from:item.fileUri,to:partial});
  const copied=await FileSystem.getInfoAsync(partial,{md5:true});
  if(!copied.exists||copied.size!==before.size||copied.md5!==before.md5)throw new Error('یکپارچگی فایل پیوست تأیید نشد.');
  if(sha&&sha256Base64(await FileSystem.readAsStringAsync(partial,{encoding:FileSystem.EncodingType.Base64}))!==sha)throw new Error('هش فایل پیوست مطابقت ندارد.');
  await FileSystem.moveAsync({from:partial,to:uri});
  const final=await FileSystem.getInfoAsync(uri,{md5:true});
  if(!final.exists||final.size!==before.size||final.md5!==before.md5)throw new Error('یکپارچگی فایل ذخیره‌شده تأیید نشد.');
  return {...record,fileUri:uri,fileIntegrity:{asset_size:final.size,asset_md5:final.md5,asset_sha256:sha}};
}
async function recoverOrphanedAssets(queue){
  if(recovered||!FileSystem.documentDirectory)return;
  const dir=FileSystem.documentDirectory,referenced=new Set();
  const scan=value=>{
    if(!value||typeof value!=='object')return;
    if(typeof value.__khatyar_offline_asset==='string')referenced.add(value.__khatyar_offline_asset);
    if(typeof value.photo_file_uri==='string')referenced.add(value.photo_file_uri);
    if(value.kind==='multipart'&&typeof value.fileUri==='string')referenced.add(value.fileUri);
    for(const part of Object.values(value))scan(part);
  };
  scan(queue);
  const names=await FileSystem.readDirectoryAsync(dir);
  for(const name of names){
    if(!/^(?:offline-asset-[a-zA-Z0-9_-]+-\d+\.(?:jpeg|jpg|png|webp|pdf)|official-visit-[a-zA-Z0-9_-]+\.jpg|offline-upload-[a-zA-Z0-9_-]+\.[a-z0-9]{1,8})(?:\.partial)?$/.test(name))continue;
    const uri=dir+name;
    if(!referenced.has(uri))await FileSystem.deleteAsync(uri,{idempotent:true});
  }
  recovered=true;
}
export function imageManifestDigest(hashes){
  if(!hashes.length)return 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let raw=[];
  for(const hex of hashes){if(!/^[a-f0-9]{64}$/.test(hex))throw new Error('هش پیوست نامعتبر است.');for(let i=0;i<64;i+=2)raw.push(parseInt(hex.slice(i,i+2),16));}
  let encoded='';
  for(let i=0;i<raw.length;i+=3){const n=(raw[i]<<16)|((raw[i+1]||0)<<8)|(raw[i+2]||0);encoded+=alphabet[(n>>>18)&63]+alphabet[(n>>>12)&63]+(i+1<raw.length?alphabet[(n>>>6)&63]:'=')+(i+2<raw.length?alphabet[n&63]:'=');}
  return sha256Base64(encoded);
}
async function verifyQueuedAssets(item){
  const verify=async(uri,meta)=>{
    if(!meta?.asset_md5)return; // existing records retain their legacy contract
    const stat=await FileSystem.getInfoAsync(uri,{md5:true});
    if(!stat.exists||stat.size!==meta.asset_size||stat.md5!==meta.asset_md5)
      throw Object.assign(new Error('یکپارچگی پیوست صف تأیید نشد؛ عملیات محفوظ است.'),{status:422});
  };
  const scan=async value=>{
    if(!value||typeof value!=='object')return;
    if(typeof value.__khatyar_offline_asset==='string'){await verify(value.__khatyar_offline_asset,value);return;}
    for(const part of Object.values(value))await scan(part);
  };
  await scan(item.body);
  if(item.kind==='multipart'&&item.fileIntegrity){
    await verify(item.fileUri,item.fileIntegrity);
    if(item.fileIntegrity.asset_sha256&&sha256Base64(await FileSystem.readAsStringAsync(item.fileUri,{encoding:FileSystem.EncodingType.Base64}))!==item.fileIntegrity.asset_sha256)throw Object.assign(new Error('هش پیوست صف مطابقت ندارد.'),{status:422});
  }
  if(item.body?.photo_file_uri)await verify(item.body.photo_file_uri,item.body.photo_integrity);
  if(Number(item.body?.image_receipt_version)===1&&item.path==='/reports'){
    const hashes=[];
    for(const a of item.body.attachments||[]){
      const uri=a.data?.__khatyar_offline_asset;
      if(!uri)throw Object.assign(new Error('پیوست گزارش در صف یافت نشد.'),{status:422});
      hashes.push(sha256Base64(await FileSystem.readAsStringAsync(uri,{encoding:FileSystem.EncodingType.Base64})));
    }
    if(imageManifestDigest(hashes)!==item.body.image_sha256)throw Object.assign(new Error('هش پیوست گزارش با عملیات مطابقت ندارد.'),{status:422});
  }
  if(Number(item.body?.image_receipt_version)===1&&['/checklist/durable','/official-visits'].includes(item.path)){
    const uri=item.body.photo_file_uri;
    const raw=uri?await FileSystem.readAsStringAsync(uri,{encoding:FileSystem.EncodingType.Base64}):null;
    if(!raw||sha256Base64(raw)!==item.body.image_sha256)throw Object.assign(new Error('هش تصویر صف با عملیات مطابقت ندارد.'),{status:422});
  }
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
    await recoverOrphanedAssets(queue).catch(()=>{});
    const clientUuid=typeof item.client_uuid==='string'&&item.client_uuid.trim()?item.client_uuid:uuid();
    const owner=await readVerifiedUser().catch(()=>null);
    if(!owner?.id)throw new Error('برای ثبت آفلاین، ابتدا با حساب کاربری تأییدشده وارد شوید.');
    if(item.expected_owner_user_id&&String(item.expected_owner_user_id)!==String(owner.id))throw new Error('نشست تغییر کرده است');
    const portraitPath=/^\/driver-photos\/\d+$/.test(item.path);
    if(portraitPath){
      const outstanding=queue.find(x=>x.path===item.path&&String(x.owner_user_id)===String(owner.id));
      if(outstanding)return outstanding.client_uuid;
    }
    const existing=queue.find(x=>String(x.client_uuid||'')===String(clientUuid));
    if(existing){
      if(!existing.owner_user_id || String(existing.owner_user_id)!==String(owner.id) || existing.path!==item.path)
        throw new Error('این شناسه عملیات قبلاً برای حساب یا مسیر دیگری ثبت شده است.');
      const serverAt=Number(item.server_retry_at||0);
      if(Number.isSafeInteger(serverAt)&&serverAt>Number(existing.server_retry_at||0)){
        existing.server_retry_at=serverAt;existing.next_attempt_at=Math.max(serverAt,Number(existing.next_attempt_at||0));
        await saveQueues(queue);emitQueueChanges(queue);
      }
      return clientUuid;
    }
    let stored;
    const created=[];
    try {
      stored=await persistMultipartFile(item,clientUuid,created);
      stored=await preserveQueuedPhoto(stored,clientUuid,created);
      stored={...stored,body:await persistEmbeddedAssets(stored.body,clientUuid,created,{n:0})};
      if(item.path==='/my/presence-check'&&(!stored.body?.selfie?.__khatyar_offline_asset||!stored.body?.vehicles_photo?.__khatyar_offline_asset))
        throw new Error('هر دو تصویر صحت‌سنجی باید در حافظه دائمی ذخیره شوند.');
    } catch(error) {
      for(const uri of created)await FileSystem.deleteAsync(uri,{idempotent:true}).catch(()=>{});
      // Only the paths created by this attempt are owned by it.
      throw error;
    }
    const {expected_owner_user_id:ignoredOwner,...durableStored}=stored;
    const record={...durableStored,client_uuid:clientUuid,owner_user_id:owner?.id||null,
      type:item.type||item.path||'unknown',queued_at:Number(item.queued_at||Date.now()),attempts:Number(item.attempts||0),delivery_status:'pending'};
    try{await saveQueues([...queue,record]);}
    catch(error){
      // Storage may have committed despite an interrupted acknowledgement.
      // Never delete files if the persisted state cannot be established.
      let committed=null;
      try{committed=(await pending()).some(x=>x.client_uuid===clientUuid&&String(x.owner_user_id)===String(owner.id));}catch(_){}
      if(committed===true){emitQueueChanges([...queue,record]);return clientUuid;}
      if(committed===false)for(const uri of created)await FileSystem.deleteAsync(uri,{idempotent:true}).catch(()=>{});
      throw new Error('فضای ذخیره‌سازی صف آفلاین کافی نیست. ثبت انجام نشد.');}
    emitQueueChanges([...queue,record]);
    return clientUuid;
  });
}
async function readQueue(key){const raw=await AsyncStorage.getItem(key);if(!raw)return[];const parsed=JSON.parse(raw);if(!Array.isArray(parsed)||parsed.some(x=>!x||typeof x!=='object'||!x.path))throw new Error('invalid queue');return normalizeQueue(parsed).normalized;}
export async function pending(){try{
  const [normal,portraits]=await Promise.all([readQueue(KEY),readQueue(PORTRAIT_KEY)]);
  const all=new Map();for(const row of [...normal,...portraits])all.set(row.client_uuid,row);
  return [...all.values()];
}catch{throw new Error('خواندن صف آفلاین ممکن نیست؛ داده‌ها محفوظ هستند.');}}
export async function clearQueue(){return withStorageLock(async()=>{
  const queue=await pending();await saveQueues([]);emitQueueChanges([]);
  for(const item of queue)await deleteQueuedPhoto(item);
});}
export async function removeSynced(ids=[],receipt=null){return withStorageLock(async()=>{
  const idSet=new Set(ids.map(String));const queue=await pending();
  const remaining=queue.filter(item=>!idSet.has(String(item.client_uuid||'')));
  await saveQueues(remaining);emitQueueChanges(remaining,receipt);
  for(const item of queue.filter(x=>idSet.has(String(x.client_uuid||''))))await deleteQueuedPhoto(item);
  return queue.length-remaining.length;
});}
async function updateItem(item,patch){return withStorageLock(async()=>{
  const queue=await pending();const i=queue.findIndex(x=>String(x.client_uuid||'')===String(item.client_uuid||''));
  if(i<0)return;queue[i]={...queue[i],...patch};await saveQueues(queue);emitQueueChanges(queue);
});}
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

function deliveryPolicy(cfg={}){
  const clamp=(v,d,min,max)=>Number.isFinite(Number(v))&&Number(v)>0?Math.floor(Math.max(min,Math.min(max,Number(v)))):d;
  const base=clamp(cfg.queue_retry_base_ms,30000,5000,120000);
  return {base,max:Math.max(base,clamp(cfg.queue_retry_max_ms,900000,30000,3600000)),batch:clamp(cfg.queue_batch_limit,10,1,10),interval:clamp(cfg.queue_flush_interval_ms,20000,20000,300000)};
}
function deliveryRetryTimes(error,attempt,now=Date.now(),policy=deliveryPolicy()){
  const advertised=Number(error?.retryAfterMs||0);
  const serverDelay=Number.isSafeInteger(advertised)&&advertised>0?advertised:0;
  const exponential=Math.min(policy.max,policy.base*Math.pow(2,Math.min(16,Math.max(0,attempt-1))));
  const jitter=Math.round(exponential*(0.5+Math.random()*0.5));
  return {next_attempt_at:now+Math.max(jitter,serverDelay),server_retry_at:serverDelay?now+serverDelay:0};
}
function serverRetryPending(item,now=Date.now()){
  return Number(item.server_retry_at||0)>now;
}
function isTemporaryDeliveryFailure(error){
  const status=Number(error?.status||0);
  if(error?.transportStage==='native_multipart')return true;
  if(status===408||status===429||status===409&&Number(error?.retryAfterMs||0)>0||status>=500&&status<=599||status===401)return true;
  if(status>=400&&status<500)return false;
  const message=String(error?.message||error||'');
  return /اتصال به سرور|ارتباط با سرور|زمان انتظار|زمان ارسال|Network request failed|Failed to fetch|خطای داخلی سرور|پاسخ JSON دریافت نشد|سرور موقتاً/.test(message);
}
// Preserve FIFO within each dependent attendance stream while ensuring a
// backlog of large report images cannot delay an employee's clock-in/out.
// Presence proof follows attendance receipts, other writes remain FIFO.
const isDriverAttendance=item=>item?.path==='/attendance'||item?.path==='/attendance/exit';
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
    ...queue.filter(isDriverAttendance),
    ...queue.filter(item=>item?.path==='/my/presence-check'),
    ...queue.filter(item=>item?.path!=='/my/checkin'&&item?.path!=='/my/checkout'&&item?.path!=='/my/presence-check'&&!isDriverAttendance(item)&&!/^\/(?:locations|activity\/)/.test(item.path)),
    ...queue.filter(item=>/^\/(?:locations|activity\/)/.test(item.path))];
}
let portraitFlush=null,lastPortraitFlush=0;
export async function flushPortraits(send,{force=false,paths=null,config={},maxStartWindowMs=0,expectedOwnerId=null}={}){
  if(portraitFlush)return portraitFlush;
  if(!force&&Date.now()-lastPortraitFlush<30000)return 0;
  const deadline=maxStartWindowMs>0?Date.now()+maxStartWindowMs:Infinity;
  portraitFlush=(async()=>{
    const net=await Network.getNetworkStateAsync().catch(()=>null);
    if(net?.isConnected===false)return 0;
    lastPortraitFlush=Date.now();
    const rows=(await pending()).filter(isPortrait);
    let count=0;
    for(const item of rows){
      if(Date.now()>=deadline)break;
      if(paths&&!paths.includes(item.path))continue;
      const owner=await readVerifiedUser().catch(()=>null);
      if(!owner?.id||(expectedOwnerId!=null&&String(owner.id)!==String(expectedOwnerId)))break;
      if(String(owner.id)!==String(item.owner_user_id)||retryLocks.has(String(item.client_uuid)))continue;
      if(Number(item.attempts||0)>=MAX_AUTOMATIC_DELIVERY_ATTEMPTS||['rejected','needs_authorization'].includes(item.delivery_status)||serverRetryPending(item)||(!force&&Number(item.next_attempt_at||0)>Date.now()))continue;
      try{await retryOne(item.client_uuid,send,config,true);count++;}catch(e){if(isTemporaryDeliveryFailure(e))break;}
      if(count>=2)break;
    }
    return count;
  })();try{return await portraitFlush;}finally{portraitFlush=null;}
}
export async function flush(send,{force=false,paths=null,reconcileConflicts=false,config={},maxStartWindowMs=0,expectedOwnerId=null}={}){const deadline=Number(maxStartWindowMs)>0?Date.now()+Number(maxStartWindowMs):Infinity;const policy=deliveryPolicy(config);if(flushPromise)return flushPromise;if(!force&&Date.now()-lastAutomaticFlushAt<policy.interval)return 0;if(!force)lastAutomaticFlushAt=Date.now();flushPromise=(async()=>{let net;try{net=await Network.getNetworkStateAsync()}catch(_){net={isInternetReachable:true}}if(!force&&net.isConnected===false)return 0;const queue=await withStorageLock(async()=>{const rows=await pending();await recoverOrphanedAssets(rows).catch(()=>{});return rows;});if(!queue.length)return 0;let synced=0,attempted=0,attendanceBlocked=false;const selected=Array.isArray(paths)?new Set(paths.map(String)):null;for(const item of orderedReplayItems(queue.filter(x=>!isPortrait(x)))){if(Date.now()>=deadline)break;
      const owner=await readVerifiedUser().catch(()=>null);
      if(expectedOwnerId!=null&&String(owner?.id)!==String(expectedOwnerId))break;
      if(!owner?.id || !item.owner_user_id || String(item.owner_user_id)!==String(owner.id))continue;
      const attendance=item.path==='/my/checkin'||item.path==='/my/checkout';
      if(selected&&!selected.has(String(item.path||''))){if(attendance)attendanceBlocked=true;continue;}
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
          String(other.client_uuid)===String(item.body.checkin_client_uuid))){
          if(!reconcileConflicts)break;attendanceBlocked=true;continue;
        }
      }
      if(isDriverAttendance(item)){
        const outstanding=await pending();
        const index=outstanding.findIndex(other=>other.client_uuid===item.client_uuid);
        if(index<0||outstanding.slice(0,index).some(other=>isDriverAttendance(other)&&String(other.owner_user_id)===String(item.owner_user_id)&&String(other.body?.driver_id)===String(item.body?.driver_id)))continue;
      }
      const attempts=Number(item.attempts||0),last=Number(item.last_attempt_at||0);
      // Portraits have their own bounded retry policy; explicit manual retry remains available.
      // Exhausted automatic retries stay on disk; only an explicit per-item
      // retry may resume them. Avoid endless retries during server incidents.
      if(attempts>=MAX_AUTOMATIC_DELIVERY_ATTEMPTS){if(attendance){if(!reconcileConflicts)break;attendanceBlocked=true;}continue;}
      const now=Date.now();const blocked=['rejected','needs_reconciliation'].includes(item.delivery_status);const next=Number(item.next_attempt_at||0)||(last?last+Math.min(15*60*1000,Math.max(30*1000,attempts*30*1000)):0);const canReconcile=reconcileConflicts&&item.delivery_status==='needs_reconciliation'&&
        (['/my/checkin','/my/checkout','/my/presence-check','/checklist/durable','/attendance','/attendance/exit'].includes(item.path)||item.path==='/my/requests'&&item.body?.type==='manual'||['/reports','/official-visits'].includes(item.path)&&Number(item.body?.image_receipt_version)===1)&&
        !serverRetryPending(item,now)&&(force||Number(item.reconcile_after||0)<=now);
      if(canReconcile){
        if(attempted>=policy.batch)break;attempted++;
        try{
          const receipt=await send(item,{reconcileOnly:true});
          if(receipt?.ok===true&&!receipt.queued){
            await removeSynced([item.client_uuid],{item,result:receipt});synced++;continue;
          }
          await updateItem(item,{reconcile_after:now+15*60*1000});
        }catch(e){
          await updateItem(item,{reconcile_after:now+15*60*1000,...deliveryRetryTimes(e,Math.max(1,attempts),now,policy),last_error:String(e?.message||e).slice(0,500)});
          if(isTemporaryDeliveryFailure(e))break;
        }
        if(attendance)attendanceBlocked=true;
        continue;
      }
      if(serverRetryPending(item,now)||blocked||(!force&&next>now)){if(attendance){if(!reconcileConflicts)break;attendanceBlocked=true;}continue;}
      if(attempted>=policy.batch)break;attempted++;try{
        await updateItem(item,{delivery_status:'sending'});
        await verifyQueuedAssets(item);
        const res=await send(item);
        if(res?.queued){await updateItem(item,{delivery_status:'pending'});if(attendance){if(!reconcileConflicts)break;attendanceBlocked=true;}continue;}
        if(!res||typeof res!=='object'||Array.isArray(res)||!Object.keys(res).length)throw Object.assign(new Error('رسید معتبر عملیات دریافت نشد؛ مورد در صف محفوظ است.'),{status:502});
        if(res?.ok===false||res?.success===false)throw Object.assign(new Error(res.error||res.message||'سرور عملیات را تأیید نکرد'),{status:422});
        await removeSynced([item.client_uuid],{item,result:res});synced++;
      }catch(e){
        const tried=attempts+(e?.capacityPaused?0:1);
        await updateItem(item,{delivery_status:tried>=MAX_AUTOMATIC_DELIVERY_ATTEMPTS&&deliveryStatus(e)==='retryable'?'manual_retry':deliveryStatus(e),attempts:tried,last_attempt_at:Date.now(),...deliveryRetryTimes(e,Math.max(1,tried),Date.now(),policy),last_error:String(e?.message||e).slice(0,500)});
        // A disputed checkout/check-in boundary needs authoritative
        // reconciliation before sending later attendance from this device.
        // Continuing would generate misleading "already open" failures.
        if(isTemporaryDeliveryFailure(e))break;
        if(attendance){if(!reconcileConflicts)break;attendanceBlocked=true;}
        continue;
      }}return synced})();try{return await flushPromise}finally{flushPromise=null}}

export async function retryOne(clientUuid,send,config={},portraitWorker=false,urgent=false){
  const policy=deliveryPolicy(config);
  const key=String(clientUuid||'');
  if(retryLocks.has(key))return retryLocks.get(key);
  // Wait for an active automatic flush before examining the queue. The
  // same operation must not be sent through both paths concurrently.
  if(!portraitWorker&&!urgent){const candidate=(await pending()).find(x=>String(x.client_uuid)===key);if(!isPortrait(candidate)&&flushPromise)await flushPromise;}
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
    if(isDriverAttendance(item)){
      const index=queue.findIndex(other=>other.client_uuid===item.client_uuid);
      if(queue.slice(0,index).some(other=>isDriverAttendance(other)&&String(other.owner_user_id)===String(item.owner_user_id)&&String(other.body?.driver_id)===String(item.body?.driver_id)))
        throw new Error('ابتدا ثبت حضور یا خروج قبلی همین راننده را تعیین تکلیف کنید.');
    }
    if(item.path==='/my/checkin'||item.path==='/my/checkout'){
      const ordered=orderedReplayItems(queue.filter(other=>String(other.owner_user_id)===String(item.owner_user_id)));
      const earlier=ordered.slice(0,ordered.findIndex(other=>String(other.client_uuid)===key));
      if(earlier.some(other=>other.path==='/my/checkin'||other.path==='/my/checkout'))
        throw new Error('ابتدا باید تردد قدیمی‌تر این حساب تأیید و ارسال شود.');
    }
    try{
      await updateItem(item,{delivery_status:'sending'});
      await verifyQueuedAssets(item);
      const res=await send(item);
      if(res?.queued)throw new Error('هنوز ارتباط با سرور برقرار نیست.');
      if(!res||typeof res!=='object'||Array.isArray(res)||!Object.keys(res).length)throw Object.assign(new Error('رسید معتبر عملیات دریافت نشد؛ مورد در صف محفوظ است.'),{status:502});
      if(res?.ok===false||res?.success===false)throw Object.assign(new Error(res.error||res.message||'سرور عملیات را تأیید نکرد'),{status:422});
      await removeSynced([item.client_uuid],{item,result:res});return res;
    }catch(e){
      const tried=Number(item.attempts||0)+(e?.capacityPaused?0:1);
      await updateItem(item,{delivery_status:tried>=MAX_AUTOMATIC_DELIVERY_ATTEMPTS&&deliveryStatus(e)==='retryable'?'manual_retry':deliveryStatus(e),attempts:tried,last_attempt_at:Date.now(),...deliveryRetryTimes(e,Math.max(1,tried),Date.now(),policy),last_error:String(e?.message||e).slice(0,500)});
      throw e;
    }
  })();
  retryLocks.set(key,task);
  try{return await task}finally{if(retryLocks.get(key)===task)retryLocks.delete(key)}
}
