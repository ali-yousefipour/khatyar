const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const code=fs.readFileSync(path.join(__dirname,'../src/photoUpload.js'),'utf8')
  .replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'');
(async()=>{
  const calls=[];
  const AsyncStorage={getItem:async()=>JSON.stringify({data:{image_quality:64,image_max_width:1280,image_max_height:1920}})};
  const Image={getSize:(uri,success)=>success(2400,1600)};
  const ImageManipulator={
    SaveFormat:{JPEG:'jpeg'},
    manipulateAsync:async(uri,actions,options)=>{calls.push({uri,actions,options});return {uri:'file:///photo-compressed.jpg'};}
  };
  const ctx={AsyncStorage,Image,ImageManipulator};
  vm.createContext(ctx);
  vm.runInContext(code+'\nthis.prepare=prepareJpegUpload;',ctx);
  const out=await ctx.prepare('file:///camera.png','image/png','camera.png');
  assert.equal(out.mime,'image/jpeg');
  assert.equal(out.name,'camera.jpg');
  assert.equal(out.uri,'file:///photo-compressed.jpg');
  assert.equal(calls.length,1,'must not encode JPEG twice');
  assert.equal(calls[0].actions[0].resize.width,1280);
  assert.equal(calls[0].options.compress,0.64);
  const pdf=await ctx.prepare('file:///receipt.pdf','application/pdf','receipt.pdf');
  assert.equal(pdf.uri,'file:///receipt.pdf');
  assert.equal(calls.length,1,'non-image files must pass through untouched');
  console.log('PASS multipart JPEG: backend settings, resize, single encode, non-images');
})().catch(error=>{console.error(error);process.exitCode=1;});
