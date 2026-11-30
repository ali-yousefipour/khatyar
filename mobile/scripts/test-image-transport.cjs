const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../src/api.js'),'utf8');
const begin=source.indexOf('async function sendPresenceJpegMultipart(');
const end=source.indexOf('\nfunction isTransientPresenceDeliveryFailure(',begin);
assert.ok(begin>0&&end>begin,'multipart helper must exist');
const code=source.slice(begin,end);
const appended=[];
const saved=[];
const deleted=[];
class FormDataMock{
  constructor(){this.entries=[];}
  append(k,v){this.entries.push([k,v]);}
}
const FileSystem={
  cacheDirectory:'file:///cache/',documentDirectory:'file:///documents/',EncodingType:{Base64:'base64'},
  getInfoAsync:async uri=>({exists:uri.startsWith('file:///documents/offline-asset-')||uri.startsWith('file:///documents/official-visit-'),size:12000}),
  writeAsStringAsync:async(uri,data)=>{saved.push(uri);assert.ok(data.length);},
  deleteAsync:async uri=>{deleted.push(uri);}
};
let sent=null;
const ctx={FormData:FormDataMock,FileSystem,
  prepareJpegUpload:async(uri,mime,name)=>({uri:uri+'.jpg',mime:'image/jpeg',name}),
  fetchTimeout:async(url,init,timeout)=>{sent={url,init,timeout};return {ok:true,status:200};},
  apiBase:()=> 'https://khat-yar.ir/api',
  Date,Math,JSON,FormDataMock};
vm.createContext(ctx);
vm.runInContext(code+'\nthis.multipart={containsEmbeddedImage,sendImagePayloadMultipart,sendPresenceJpegMultipart,imageTimeoutForBytes};',ctx);
(async()=>{
  const timeout=ctx.multipart.imageTimeoutForBytes;
  assert.equal(timeout(12000,60000),60000);
  assert.equal(timeout(12*1024*1024,60000),300000);
  assert.ok(timeout(3*1024*1024,60000)>60000);
  assert.equal(timeout(12*1024*1024,60000,{image_timeout_max_ms:120000}),120000);
  assert.equal(timeout(12*1024*1024,60000,{image_uplink_estimate_bps:10000000}),60000);
  const jpg='data:image/jpeg;base64,YWJj';
  const post={request_id:'local_1_1795930200_1795930300',client_uuid:'stable',
    selfie:jpg,vehicles_photo:jpg};
  await ctx.multipart.sendPresenceJpegMultipart('/my/presence-check',post,
    {'content-type':'application/json',Authorization:'Bearer test'},45000);
  assert.equal(sent.init.body.entries.filter(([k])=>k==='selfie'||k==='vehicles_photo').length,2);
  assert.equal(sent.init.headers['content-type'],undefined);
  assert.equal(sent.init.body.entries.find(([k])=>k==='client_uuid')[1],'stable');
  const beforeReplay=saved.length;
  const queued={...post,
    selfie:{__khatyar_offline_asset:'file:///documents/offline-asset-stable-1.jpg',mime:'image/jpeg'},
    vehicles_photo:{__khatyar_offline_asset:'file:///documents/offline-asset-stable-2.jpg',mime:'image/jpeg'}
  };
  await ctx.multipart.sendPresenceJpegMultipart('/my/presence-check',queued,
    {'content-type':'application/json',Authorization:'Bearer test'},45000);
  assert.equal(saved.length,beforeReplay,'offline JPG replay must not rewrite photos via base64');
  assert.equal(sent.init.body.entries.find(([key])=>key==='selfie')[1].uri,
    queued.selfie.__khatyar_offline_asset+'.jpg');
  assert.equal(deleted.some(uri=>uri===queued.selfie.__khatyar_offline_asset),false,
    'queued original image must survive until a confirmed server receipt');
  const payload={name:'report',items:[{photo_data:jpg,amount:100}],meta:{mode:'final'}};
  assert.equal(ctx.multipart.containsEmbeddedImage(payload),true);
  await ctx.multipart.sendImagePayloadMultipart('/my/reports','POST',payload,
    {'content-type':'application/json'},45000);
  const fields=sent.init.body.entries;
  assert.equal(fields.length,2);
  const data=JSON.parse(fields.find(([k])=>k==='payload_json')[1]);
  assert.deepEqual(data,{name:'report',items:[{photo_data:{__khatyar_upload_ref:'kh_jpeg_0'},amount:100}],meta:{mode:'final'}});
  assert.equal(saved.length,3);
  assert.equal(sent.init.headers['content-type'],undefined);

  const checklistPhoto='file:///documents/official-visit-stable.jpg';
  const nestedPhoto='file:///documents/offline-asset-stable-1.jpeg';
  const body={client_uuid:'stable',template_id:3,driver_id:42,answers:{brakes:'ok'},
    photo_data:{__khatyar_offline_asset:checklistPhoto,mime:'image/jpeg'}};
  const originalCount=saved.length;
  ctx.prepareJpegUpload=async(uri,mime,name,options)=>{
    assert.equal(mime,'image/jpeg');assert.equal(options.alreadyCompressed,true);
    return {uri,mime,name};
  };
  assert.equal(ctx.multipart.containsEmbeddedImage(body),true);
  await ctx.multipart.sendImagePayloadMultipart('/checklist/durable','POST',body,
    {'content-type':'application/json',Authorization:'Bearer test'},60000);
  assert.equal(sent.url,'https://khat-yar.ir/api/checklist/durable');
  assert.equal(sent.timeout,60000);
  const checkFields=sent.init.body.entries;
  const envelope=JSON.parse(checkFields.find(([k])=>k==='payload_json')[1]);
  assert.deepEqual(envelope,{client_uuid:'stable',template_id:3,driver_id:42,answers:{brakes:'ok'},photo_data:{__khatyar_upload_ref:'kh_jpeg_0'}});
  assert.equal(checkFields.find(([k])=>k==='kh_jpeg_0')[1].uri,checklistPhoto);
  assert.equal(saved.length,originalCount,'checklist replay must not rewrite JPEG via base64');
  await ctx.multipart.sendImagePayloadMultipart('/my/reports','POST',{images:[{__khatyar_offline_asset:nestedPhoto,mime:'image/jpeg'}]}, {},60000);
  assert.equal(sent.init.body.entries.find(([k])=>k==='kh_jpeg_0')[1].uri,nestedPhoto);
  assert.equal(saved.length,originalCount,'nested replay must not write temporary base64 files');
  const budgets=[];
  ctx.prepareJpegUpload=async(uri,mime,name,options)=>{budgets.push(options.maxBytes);return {uri,mime:'image/jpeg',name};};
  await ctx.multipart.sendImagePayloadMultipart('/my/reports','POST',{images:Array(12).fill({__khatyar_offline_asset:nestedPhoto,mime:'image/jpeg'})},{},60000);
  assert.equal(budgets.length,12);
  assert.ok(budgets.every(n=>n===1024*1024),'12 images must share the bounded multipart budget');
  await assert.rejects(ctx.multipart.sendImagePayloadMultipart('/my/reports','POST',{images:Array(13).fill(jpg)},{},60000),e=>e.status===413);
  assert.equal(budgets.length,12,'oversize image count rejected before file work');
  await ctx.multipart.sendImagePayloadMultipart('/my/reports','POST',{images:['data:image/jpeg;base64,YW\r\nJj']},{},60000);
  assert.equal(budgets.at(-1),3*1024*1024);
  // Exercise the native uploader with the actual checklist envelope and
  // pinned original bytes. A transport failure must not issue a second POST.
  const previousFetch=ctx.fetchTimeout;
  const sha='a'.repeat(64);
  const pinned={...body,image_receipt_version:1,image_sha256:sha,
    photo_data:{...body.photo_data,asset_sha256:sha}};
  let nativeCalls=0,cancels=0,mode='ok',nativeOptions;
  FileSystem.FileSystemUploadType={MULTIPART:1};
  FileSystem.createUploadTask=(url,uri,options)=>{
    nativeCalls++;nativeOptions=options;
    assert.equal(url,'https://khat-yar.ir/api/checklist/durable');
    assert.equal(uri,checklistPhoto);
    return {uploadAsync:async()=>{
      if(mode==='error')throw Error('native transport failure');
      if(mode==='cancel')return undefined;
      return {status:503,headers:{'Retry-After':'8'},body:'{"ok":false}'};
    },cancelAsync:async()=>{cancels++;}};
  };
  ctx.fetchTimeout=async(url,init,timeout,transport)=>{
    assert.equal(typeof transport,'function');
    const controller=new AbortController();
    if(mode==='cancel'){
      const pending=transport(controller.signal);controller.abort();return pending;
    }
    return transport(controller.signal);
  };
  const nativeResponse=await ctx.multipart.sendImagePayloadMultipart('/checklist/durable','POST',pinned,
    {'content-type':'application/json',Authorization:'Bearer test'},60000);
  assert.equal(nativeResponse.status,503);
  assert.equal(nativeResponse.headers.get('retry-after'),'8');
  assert.equal(await nativeResponse.text(),'{"ok":false}');
  assert.equal(nativeOptions.fieldName,'kh_jpeg_0');
  assert.equal(nativeOptions.uploadType,1);
  assert.equal(nativeOptions.mimeType,'image/jpeg');
  assert.equal(nativeOptions.headers.Authorization,'Bearer test');
  assert.equal(nativeOptions.headers['content-type'],undefined);
  assert.equal(JSON.parse(nativeOptions.parameters.payload_json).client_uuid,'stable');
  assert.equal(JSON.parse(nativeOptions.parameters.payload_json).image_sha256,sha);
  assert.equal(JSON.parse(nativeOptions.parameters.payload_json).photo_data.__khatyar_upload_ref,'kh_jpeg_0');
  mode='error';
  await assert.rejects(ctx.multipart.sendImagePayloadMultipart('/checklist/durable','POST',pinned,{},60000),/native transport failure/);
  assert.equal(nativeCalls,2,'no automatic second POST');
  mode='cancel';
  await assert.rejects(ctx.multipart.sendImagePayloadMultipart('/checklist/durable','POST',pinned,{},60000),/upload cancelled/);
  assert.equal(cancels,1);
  assert.equal(nativeCalls,3);
  assert.ok(!deleted.includes(checklistPhoto));
  // Manual attendance uses the same native transport, without a checklist-specific envelope.
  mode='ok';
  FileSystem.createUploadTask=(url,uri,options)=>{
    assert.equal(url,'https://khat-yar.ir/api/my/requests');
    assert.equal(uri,nestedPhoto);
    nativeOptions=options;nativeCalls++;
    return {uploadAsync:async()=>({status:200,headers:{'Content-Type':'application/json'},body:'{"ok":true,"id":42}'}),cancelAsync:async()=>{}};
  };
  const manual={type:'manual',client_uuid:'manual_request_42_stable',the_date:'1405-09-01',manual_kind:'both',in_time:'17:00',out_time:'21:00',selfie_data:{__khatyar_offline_asset:nestedPhoto,mime:'image/jpeg'}};
  const manualResponse=await ctx.multipart.sendImagePayloadMultipart('/my/requests','POST',manual,{'content-type':'application/json',Authorization:'Bearer test'},60000);
  assert.equal(manualResponse.status,200);
  assert.equal(JSON.parse(await manualResponse.text()).id,42);
  assert.deepEqual(JSON.parse(nativeOptions.parameters.payload_json),{...manual,selfie_data:{__khatyar_upload_ref:'kh_jpeg_0'}});
  assert.equal(nativeOptions.mimeType,'image/jpeg');
  assert.equal(nativeOptions.headers.Authorization,'Bearer test');
  assert.equal(nativeOptions.headers['content-type'],undefined);
  assert.equal(nativeCalls,4);
  assert.ok(!deleted.includes(nestedPhoto),'manual replay must preserve persisted selfie');
  // Every single-photo envelope uses the same native transport, including
  // official visits and notices, rather than a path-specific allowlist.
  const official={client_uuid:'visit_stable_42',official_id:3,line_id:8,note:'visit',photo_data:{__khatyar_offline_asset:checklistPhoto,mime:'image/jpeg',asset_sha256:sha},image_receipt_version:1,image_sha256:sha};
  let targets=[];
  FileSystem.createUploadTask=(url,uri,options)=>{
    targets.push(url);nativeOptions=options;
    return {uploadAsync:async()=>({status:200,headers:{},body:'{"ok":true,"id":42}'}),cancelAsync:async()=>{}};
  };
  for(const endpoint of ['/official-visits','/notices','/driver-photos/42','/me/photo','/admin/form-submit','/company-request/upload','/school-service/inspections','/mission-visits/start']){
    await ctx.multipart.sendImagePayloadMultipart(endpoint,'POST',endpoint==='/official-visits'?official:{photo_data:jpg,client_uuid:'stable'}, {},60000);
    assert.equal(nativeOptions.mimeType,'image/jpeg');
    assert.equal(JSON.parse(nativeOptions.parameters.payload_json).client_uuid,endpoint==='/official-visits'?'visit_stable_42':'stable');
  }
  assert.equal(targets.length,8);
  // Multi-photo requests use Expo File objects, preserving the special
  // presence field names and generic JSON envelope for reports.
  ctx.ExpoImageFile=class {constructor(uri){this.uri=uri;this.type='image/jpeg';}};
  let multi=[];
  ctx.expoImageFetch=async(url,init)=>{multi.push({url,init});return {status:200,ok:true,headers:{get:()=>null},text:async()=>'{"ok":true,"id":42}'};};
  await ctx.multipart.sendPresenceJpegMultipart('/my/presence-check',queued,{},60000);
  assert.equal(multi.length,1);
  assert.deepEqual(multi[0].init.body.entries.map(x=>x[0]),['request_id','client_uuid','selfie','vehicles_photo']);
  assert.ok(multi[0].init.body.entries.filter(x=>['selfie','vehicles_photo'].includes(x[0])).every(x=>x[1] instanceof ctx.ExpoImageFile));
  await ctx.multipart.sendImagePayloadMultipart('/reports','POST',{attachments:[{data:jpg},{data:jpg}]},{},60000);
  assert.equal(multi.length,2);
  assert.equal(multi[1].init.body.entries.filter(x=>x[1] instanceof ctx.ExpoImageFile).length,2);
  // Persisted evidence cannot be recompressed after a policy change.
  const priorPrepare=ctx.prepareJpegUpload;
  ctx.prepareJpegUpload=async()=>{throw Error('pinned JPEG must not be re-encoded');};
  const fixed={...queued,selfie:{...queued.selfie,asset_sha256:sha,asset_size:12000},vehicles_photo:{...queued.vehicles_photo,asset_sha256:sha,asset_size:12000}};
  await ctx.multipart.sendPresenceJpegMultipart('/my/presence-check',fixed,{},60000);
  assert.deepEqual(multi.at(-1).init.body.entries.filter(x=>x[1] instanceof ctx.ExpoImageFile).map(x=>x[1].uri),[fixed.selfie.__khatyar_offline_asset,fixed.vehicles_photo.__khatyar_offline_asset]);
  await assert.rejects(ctx.multipart.sendPresenceJpegMultipart('/my/presence-check',{...fixed,selfie:{...fixed.selfie,asset_size:1}}, {},60000),e=>e.status===422);
  await ctx.multipart.sendImagePayloadMultipart('/my/requests','POST',{...manual,selfie_data:{...manual.selfie_data,asset_sha256:sha,asset_size:12000}}, {},60000);
  assert.equal(nativeOptions.mimeType,'image/jpeg');
  ctx.prepareJpegUpload=priorPrepare;
  const beforeMultiFailure=multi.length;
    ctx.expoImageFetch=async()=>{throw Error('multi network failure');};
  await assert.rejects(ctx.multipart.sendImagePayloadMultipart('/reports','POST',{attachments:[{data:jpg},{data:jpg}]},{},60000),/multi network failure/);
  assert.equal(multi.length,beforeMultiFailure,'no second transport after failure');
  delete ctx.ExpoImageFile;delete ctx.expoImageFetch;
  delete FileSystem.createUploadTask;
  ctx.fetchTimeout=previousFetch;
  assert.match(source,/async function sendJpegMultipartWire\(/);
  assert.match(source,/export async function submitDurableOfficialVisit\(/);
  assert.match(source,/\/my\/manual-request-receipt\?uuid=/);
  assert.match(source,/path==='\/my\/requests'&&sendBody\?\.type==='manual'&&upper==='POST'&&queueable&&!forceNetwork/);
  ctx.fetchTimeout=async()=>{throw Error('network failure');};
  await assert.rejects(ctx.multipart.sendImagePayloadMultipart('/checklist/durable','POST',body,{},60000),/network failure/);
  assert.ok(!deleted.includes(checklistPhoto)&&!deleted.includes(nestedPhoto),'original files survive both send and transport failure');
  await assert.rejects(ctx.multipart.sendImagePayloadMultipart('/checklist/durable','POST',{photo_data:{__khatyar_offline_asset:'file:///documents/../secret.jpg',mime:'image/jpeg'}},{},60000),/معتبر نیست/);
  assert.match(source,/photo_data:\{__khatyar_offline_asset:file,mime:body\.photo_mime/);
  console.log('PASS multipart JPEG: presence fields, UUID, nested payload envelope, no base64 transport');
})().catch(e=>{console.error(e);process.exitCode=1;});
