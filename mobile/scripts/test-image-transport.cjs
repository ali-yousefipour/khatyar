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
class FormDataMock{
  constructor(){this.entries=[];}
  append(k,v){this.entries.push([k,v]);}
}
const FileSystem={
  cacheDirectory:'file:///cache/',EncodingType:{Base64:'base64'},
  writeAsStringAsync:async(uri,data)=>{saved.push(uri);assert.ok(data.length);},
  deleteAsync:async()=>{}
};
let sent=null;
const ctx={FormData:FormDataMock,FileSystem,
  prepareJpegUpload:async(uri,mime,name)=>({uri:uri+'.jpg',mime:'image/jpeg',name}),
  fetchTimeout:async(url,init,timeout)=>{sent={url,init,timeout};return {ok:true,status:200};},
  apiBase:()=> 'https://khat-yar.ir/api',
  Date,Math,JSON,FormDataMock};
vm.createContext(ctx);
vm.runInContext(code+'\nthis.multipart={containsEmbeddedImage,sendImagePayloadMultipart,sendPresenceJpegMultipart};',ctx);
(async()=>{
  const jpg='data:image/jpeg;base64,YWJj';
  const post={request_id:'local_1_1795930200_1795930300',client_uuid:'stable',
    selfie:jpg,vehicles_photo:jpg};
  await ctx.multipart.sendPresenceJpegMultipart('/my/presence-check',post,
    {'content-type':'application/json',Authorization:'Bearer test'},45000);
  assert.equal(sent.init.body.entries.filter(([k])=>k==='selfie'||k==='vehicles_photo').length,2);
  assert.equal(sent.init.headers['content-type'],undefined);
  assert.equal(sent.init.body.entries.find(([k])=>k==='client_uuid')[1],'stable');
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
  console.log('PASS multipart JPEG: presence fields, UUID, nested payload envelope, no base64 transport');
})().catch(e=>{console.error(e);process.exitCode=1;});
