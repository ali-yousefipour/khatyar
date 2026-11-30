'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/offline.js'),'utf8').replace(/^import .*;\s*$/gm,'').replace(/\bexport\s+/g,'');
const store=new Map(),files=new Map();let failSecond=false,failChecklist=false,failCopy=false,failStorage=false,commitThenFail=false;
const FileSystem={
 documentDirectory:'file:///document/',
 EncodingType:{Base64:'base64'},
  readAsStringAsync:async uri=>files.get(uri),
  getInfoAsync:async uri=>({exists:files.has(uri),size:(files.get(uri)||'').length,md5:require('node:crypto').createHash('md5').update(files.get(uri)||'').digest('hex')}),
  moveAsync:async({from,to})=>{files.set(to,files.get(from));files.delete(from);},
  copyAsync:async({from,to})=>{files.set(to,failCopy?'partial':files.get(from));if(failCopy)throw Error('disk full');},
  readDirectoryAsync:async()=>[...files.keys()].map(uri=>uri.slice('file:///document/'.length)),
 writeAsStringAsync:async(uri,data)=>{files.set(uri,data);if((failSecond&&uri.endsWith('-2.jpeg.partial'))||(failChecklist&&uri.includes('official-visit-')))throw Error('disk full');},
 deleteAsync:async(uri)=>files.delete(uri),
};
const AsyncStorage={
 getItem:async key=>store.get(key)||null,
 setItem:async(key,value)=>{if(failStorage)throw Error('storage full');store.set(key,value);if(commitThenFail)throw Error('lost acknowledgement');},
 removeItem:async key=>store.delete(key)
};
const context={AsyncStorage,FileSystem,Network:{getNetworkStateAsync:async()=>({isConnected:true,isInternetReachable:true})},readVerifiedUser:async()=>({id:7}),Date,Math,Promise};
vm.createContext(context);
vm.runInContext(source+'\nthis.queue={enqueue,pending,flush,retryOne,sha256Base64,imageManifestDigest,deliveryPolicy,deliveryRetryTimes};',context);
const PHOTO='data:image/jpeg;base64,'+'A'.repeat(10000);
const PHOTO2='data:image/jpeg;base64,'+'B'.repeat(11000);
async function main(){
 const policy=context.queue.deliveryPolicy({queue_retry_base_ms:10000,queue_retry_max_ms:40000,queue_batch_limit:3,queue_flush_interval_ms:25000});
 assert.equal(policy.batch,3);assert.equal(policy.interval,25000);
 const retry=context.queue.deliveryRetryTimes({retryAfterMs:50000},4,1000,policy);
 assert.equal(retry.next_attempt_at,51000);assert.equal(retry.server_retry_at,51000);
 const jitter=context.queue.deliveryRetryTimes({},5,1000,policy);
 assert.ok(jitter.next_attempt_at>=21000&&jitter.next_attempt_at<=41000);
 console.log('PASS AUD-D-02 configured retry bounds, jitter and Retry-After');
 const hashList=['a'.repeat(64),'b'.repeat(64)];
 assert.equal(context.queue.imageManifestDigest(hashList),require('node:crypto').createHash('sha256').update(Buffer.from(hashList.join(''),'hex')).digest('hex'));
 const report={path:'/reports',client_uuid:'report_manifest_test',body:{image_receipt_version:1,image_sha256:context.queue.imageManifestDigest([context.queue.sha256Base64('YWJj')]),attachments:[{data:'data:image/jpeg;base64,YWJj'}]}};
 await context.queue.enqueue(report);
 const queuedReport=(await context.queue.pending())[0];
 assert.ok(queuedReport.body.attachments[0].data.asset_sha256);
 await context.queue.retryOne(report.client_uuid,async()=>({ok:true,id:1}));
 assert.equal((await context.queue.pending()).length,0);
 console.log('PASS AUD-A-03 report manifest verified before upload');
 for(const data of ['abc','hello world','a'.repeat(65),'b'.repeat(1024)]){
   const bytes=Buffer.from(data);
   assert.equal(context.queue.sha256Base64(bytes.toString('base64')),require('node:crypto').createHash('sha256').update(bytes).digest('hex'));
 }

 const record={path:'/my/presence-check',method:'POST',client_uuid:'presence_7_local_test',body:{slot:'19:25',selfie:PHOTO,vehicles_photo:PHOTO2,request_id:'local_test',captured_at:'2026-11-21T15:55:00.000Z'}};
 await context.queue.enqueue(record);
 let pending=await context.queue.pending();assert.equal(pending.length,1);
 const body=pending[0].body;
 assert.match(body.selfie.__khatyar_offline_asset,/offline-asset-presence_7_local_test-1\.jpeg$/);
 assert.match(body.vehicles_photo.__khatyar_offline_asset,/offline-asset-presence_7_local_test-2\.jpeg$/);
 assert.equal(files.size,2,'both photos must be persisted separately before acknowledging queue');
 assert.ok(!store.get('offline_queue_v2').includes('A'.repeat(100)),'large image base64 never stored in AsyncStorage');
 assert.equal(files.get(body.selfie.__khatyar_offline_asset),'A'.repeat(10000));
 assert.equal(files.get(body.vehicles_photo.__khatyar_offline_asset),'B'.repeat(11000));
 await context.queue.enqueue(record);
 assert.equal((await context.queue.pending()).length,1,'repeat with same UUID must not overwrite queued photos');
 const first=await context.queue.flush(async()=>{throw Object.assign(new Error('سرور پاسخ نمی‌دهد'),{status:503})},{force:true});
 assert.equal(first,0);
 assert.equal((await context.queue.pending()).length,1,'server 503 retains queued verification');
 assert.equal(files.size,2,'failed upload must not delete captured photos');
 let attempts=0;
 const second=await context.queue.flush(async()=>{attempts++;return {ok:true,id:22}},{force:true});
 assert.equal(second,1);assert.equal(attempts,1);
 assert.equal((await context.queue.pending()).length,0,'confirmed upload removes pending queue record');
 assert.equal(files.size,0,'confirmed upload cleans both local copies');
 const small={...record,client_uuid:'presence_small',body:{...record.body,selfie:'data:image/jpeg;base64,YWJj',vehicles_photo:'data:image/jpeg;base64,ZGVm'}};
 await context.queue.enqueue(small);
 let smallRow=(await context.queue.pending())[0];
 assert.ok(smallRow.body.selfie.__khatyar_offline_asset&&smallRow.body.vehicles_photo.__khatyar_offline_asset,'even small photos are files');
 await context.queue.enqueue({path:'/my/checkin',client_uuid:'pending_entry',body:{}});
 await assert.rejects(context.queue.retryOne('presence_small',async()=>{throw Error('must not send');}),/رسید ثبت ورود/);
 await context.queue.flush(async()=>({ok:true,id:23}),{force:true});
 assert.equal(files.size,0);
 await assert.rejects(context.queue.enqueue({...small,client_uuid:'missing_photo',body:{...small.body,vehicles_photo:null}}),/هر دو تصویر/);
 assert.equal(files.size,0,'missing photo cannot leave orphan');
 failSecond=true;
 await assert.rejects(context.queue.enqueue({...small,client_uuid:'partial_photo'}),/disk full/);
 assert.equal(files.size,0,'partially written second photo and first photo cleaned');
 assert.equal((await context.queue.pending()).length,0);
 failSecond=false;
 await context.queue.enqueue({path:'/reports',client_uuid:'small_report_image',body:{images:['data:image/jpeg;base64,YWJj']}});
 assert.ok((await context.queue.pending())[0].body.images[0].__khatyar_offline_asset,'small nested report image must be durable');
 await context.queue.flush(async()=>({ok:true,id:24}),{force:true});
 assert.equal(files.size,0);
 failChecklist=true;
 await assert.rejects(context.queue.enqueue({path:'/checklist/durable',client_uuid:'checklist_partial_77',body:{photo_data:PHOTO}}),/disk full/);
 assert.equal(files.size,0,'partial checklist file cleaned');
 assert.equal((await context.queue.pending()).length,0);
 failChecklist=false;
 const item={path:'/checklist/durable',client_uuid:'integrity_check_123',body:{photo_data:PHOTO}};
 await context.queue.enqueue(item);
 const recordWithHash=(await context.queue.pending())[0];
 assert.ok(recordWithHash.body.photo_integrity.asset_md5);
 assert.equal(recordWithHash.body.photo_integrity.asset_sha256,require('node:crypto').createHash('sha256').update(Buffer.from(PHOTO.split(',')[1],'base64')).digest('hex'));
 files.set(recordWithHash.body.photo_file_uri,'changed bytes');
 let sent=0;
 await assert.rejects(context.queue.retryOne(item.client_uuid,async()=>{sent++;return {ok:true,id:1};}),/یکپارچگی/);
 assert.equal(sent,0,'corrupt queue attachment must not be sent');
 assert.equal((await context.queue.pending()).length,1);
 // Start a fresh JS runtime against the same persistent stores, simulating a process restart.
 const orphan='file:///document/offline-asset-orphan-1.jpeg.partial';
 files.set(orphan,'partial');
 files.set(recordWithHash.body.photo_file_uri,PHOTO.split(',')[1]);
 const restarted={AsyncStorage,FileSystem,Network:context.Network,readVerifiedUser:context.readVerifiedUser,Date,Math,Promise};
 vm.createContext(restarted);vm.runInContext(source+'\nthis.queue={pending,flush,retryOne};',restarted);
 assert.equal((await restarted.queue.pending())[0].client_uuid,item.client_uuid);
 await restarted.queue.flush(async()=>({ok:true,id:25}),{force:true});
 assert.equal(files.has(orphan),false);assert.equal(files.has(recordWithHash.body.photo_file_uri),true,'rejected evidence needs explicit retry');
 await restarted.queue.retryOne(item.client_uuid,async()=>({ok:true,id:25}));
 assert.equal(files.has(recordWithHash.body.photo_file_uri),false);
 assert.equal((await restarted.queue.pending()).length,0);
 console.log('PASS AUD-E-02 restart preserves UUID and removes orphaned partial file');
 const original='file:///camera-source.jpg';files.set(original,'YWJj');
 const multipart={path:'/personnel-vehicle-asset-upload.php',kind:'multipart',client_uuid:'multipart_proof_001',copy_multipart:true,fileUri:original,fileName:'asset.jpg',mimeType:'image/jpeg'};
 failCopy=true;
 await assert.rejects(context.queue.enqueue(multipart),/disk full/);
 failCopy=false;
 assert.equal(files.size,1);assert.equal((await context.queue.pending()).length,0);
 failStorage=true;
 await assert.rejects(context.queue.enqueue(multipart),/فضای ذخیره/);
 failStorage=false;
 assert.equal(files.size,1);assert.equal((await context.queue.pending()).length,0);
 commitThenFail=true;
 await context.queue.enqueue(multipart);
 commitThenFail=false;
 const copied=(await context.queue.pending())[0];
 assert.equal(copied.fileIntegrity.asset_sha256,context.queue.sha256Base64('YWJj'));
 assert.notEqual(copied.fileUri,original);
 await context.queue.enqueue(multipart);assert.equal((await context.queue.pending()).length,1);
 files.set(copied.fileUri,'corrupt');
 await assert.rejects(context.queue.retryOne(multipart.client_uuid,async()=>{throw Error('must not send');}),/یکپارچگی/);
 files.set(copied.fileUri,'YWJj');
 await context.queue.retryOne(multipart.client_uuid,async()=>({ok:true,id:26}));
 assert.equal(files.has(copied.fileUri),false);assert.equal(files.has(original),true);
 store.set('offline_queue_v2','{"broken":true}');
 await assert.rejects(context.queue.pending(),/خواندن صف/);
 assert.equal(store.get('offline_queue_v2'),'{"broken":true}');
 console.log('PASS AUD-E-03 atomic multipart copy, hash, uncertain storage ACK, disk failure and corrupt queue protection');
 console.log('PASS presence offline photos: durable two-image storage, retry on 503, deduplication and cleanup after server receipt');
}
main().catch(e=>{console.error(e);process.exitCode=1});
