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
  ctx.fetchTimeout=async()=>{throw Error('network failure');};
  await assert.rejects(ctx.multipart.sendImagePayloadMultipart('/checklist/durable','POST',body,{},60000),/network failure/);
  assert.ok(!deleted.includes(checklistPhoto)&&!deleted.includes(nestedPhoto),'original files survive both send and transport failure');
  await assert.rejects(ctx.multipart.sendImagePayloadMultipart('/checklist/durable','POST',{photo_data:{__khatyar_offline_asset:'file:///documents/../secret.jpg',mime:'image/jpeg'}},{},60000),/معتبر نیست/);
  assert.match(source,/photo_data:\{__khatyar_offline_asset:file,mime:body\.photo_mime/);
  console.log('PASS multipart JPEG: presence fields, UUID, nested payload envelope, no base64 transport');
})().catch(e=>{console.error(e);process.exitCode=1;});
