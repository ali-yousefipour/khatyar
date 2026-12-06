const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../src/photoUpload.js'),'utf8')
  .replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'');
const run=async(config,sizeSequence,sourceMime='image/png',options={})=>{
  const conversions=[],removed=[],cache=new Map([
    ['cache:/my/app-config',JSON.stringify({t:Date.now(),data:config})],
    ['app_config_v1',JSON.stringify(config)]
  ]);
  const AsyncStorage={getItem:async key=>cache.get(key)||null};
  const Image={getSize:(uri,ok)=>ok(2400,1600)};
  const FileSystem={
    getInfoAsync:async uri=>({exists:true,size:sizeSequence[Number(uri.match(/out-(\d+)/)?.[1]||0)]??sizeSequence[0]}),
    deleteAsync:async uri=>{removed.push(uri);}
  };
  const ImageManipulator={
    SaveFormat:{JPEG:'jpeg'},
    manipulateAsync:async(uri,actions,params)=>{
      conversions.push({uri,actions,params});
      return {uri:'file:///out-'+(conversions.length-1)+'.jpg'};
    }
  };
  const ctx={AsyncStorage,Image,FileSystem,ImageManipulator};
  vm.createContext(ctx);
  vm.runInContext(source+'\nthis.prepare=prepareJpegUpload;',ctx);
  return {result:await ctx.prepare('file:///camera.png',sourceMime,'camera.png',options),conversions,removed,prepare:ctx.prepare,ctx};
};
(async()=>{
  const direct=await run({image_max_width:1024,image_max_height:1920},[100000],'image/jpeg',{sourceWidth:4000,sourceHeight:3000});
  assert.equal(direct.conversions[0].actions[0].resize.width,1024);assert.equal(direct.conversions[0].actions[0].resize.height,768,'camera metadata controls dimensions without Image.getSize');
  const regular=await run({image_quality:64,image_max_width:1280,image_max_height:1920},[100000]);
  assert.equal(regular.result.mime,'image/jpeg');
  assert.equal(regular.result.name,'camera.jpg');
  assert.equal(regular.conversions.length,1);
  assert.equal(regular.conversions[0].actions[0].resize.width,1280);
  assert.equal(regular.conversions[0].params.compress,0.64);
  const genericMime=await run({image_quality:55,image_max_width:1024,image_max_height:1920},[110000],
    'application/octet-stream');
  assert.equal(genericMime.result.mime,'image/jpeg','generic MIME must still convert photo.png to JPEG');
  assert.equal(genericMime.result.name,'camera.jpg');
  const capped=await run({image_quality:70,image_max_width:1024,image_max_height:1920,image_max_bytes:180000},
    [300000,230000,120000]);
  assert.equal(capped.conversions.length,3,'size cap must lower quality and dimensions');
  assert.equal(capped.result.uri,'file:///out-2.jpg');
  assert.deepEqual(capped.removed,['file:///out-0.jpg','file:///out-1.jpg']);
  assert.equal(vm.runInContext('normalizeImageSettings({image_max_bytes:200000}).maxBytes',regular.ctx),120*1024,'site configuration cannot exceed the global 120 KiB ceiling');
  const pdf=await regular.prepare('file:///doc.pdf','application/pdf','doc.pdf');
  assert.equal(pdf.uri,'file:///doc.pdf');
  assert.equal(regular.conversions.length,1,'non-image assets must never be transcoded');
  const tight=await run({image_quality:30,image_max_width:640,image_max_height:800,image_max_bytes:8192},
    [7000],'image/jpeg',{jpegQuality:100,maxWidth:4096,maxHeight:4096,maxBytes:999999});
  assert.equal(tight.conversions[0].params.compress,.3,'caller cannot override server quality upwards');
  assert.equal(tight.conversions[0].actions[0].resize.width,640);
  assert.equal(vm.runInContext('normalizeImageSettings({image_max_bytes:8192}).maxBytes',tight.ctx),8192,'bytes are not KB');
  assert.equal(vm.runInContext('normalizeImageSettings({image_max_kb:64}).maxBytes',tight.ctx),65536);
  assert.equal(vm.runInContext('normalizeImageSettings({image_max_bytes:0}).maxBytes',tight.ctx),120*1024);
  vm.runInContext('setUploadImageSettings({image_quality:25,image_max_width:320,image_max_height:320,image_max_bytes:7000})',tight.ctx);
  await tight.prepare('file:///camera.png','image/png','photo.png');
  assert.equal(tight.conversions[1].params.compress,.25,'fresh bootstrap wins over disk settings');
  assert.equal(tight.conversions[1].actions[0].resize.width,320);
  await assert.rejects(run({image_max_bytes:1000},[50000]),/محدودیت حجم/,'oversize output must never be returned');
  await assert.rejects(run({image_max_bytes:1000},[0]),/محدودیت حجم/,'unverifiable bytes must not be accepted');
  const document=await run({image_quality:60,image_max_width:1600,image_max_height:1920,image_max_bytes:100000},[300000,230000,80000],'image/jpeg',{document:true});
  assert.ok(document.conversions.every(c=>c.params.compress>=.45),'document compression cannot drop below readability proxy');
  await assert.rejects(run({image_quality:30},[50000],'image/jpeg',{document:true}),/خوانایی/);
  await assert.rejects(run({image_max_width:640,image_max_height:640},[50000],'image/jpeg',{document:true}),/خوانایی/);
  console.log('PASS AUD-G-01 document quality floor and controlled rejection');
  console.log('PASS JPEG settings: quality, width, height, byte cap, cleanup, non-image preservation');
})().catch(e=>{console.error(e);process.exitCode=1;});
