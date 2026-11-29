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
  return {result:await ctx.prepare('file:///camera.png',sourceMime,'camera.png',options),conversions,removed,prepare:ctx.prepare};
};
(async()=>{
  const regular=await run({image_quality:64,image_max_width:1280,image_max_height:1920},[200000]);
  assert.equal(regular.result.mime,'image/jpeg');
  assert.equal(regular.result.name,'camera.jpg');
  assert.equal(regular.conversions.length,1);
  assert.equal(regular.conversions[0].actions[0].resize.width,1280);
  assert.equal(regular.conversions[0].params.compress,0.64);
  const genericMime=await run({image_quality:55,image_max_width:1024,image_max_height:1920},[150000],
    'application/octet-stream');
  assert.equal(genericMime.result.mime,'image/jpeg','generic MIME must still convert photo.png to JPEG');
  assert.equal(genericMime.result.name,'camera.jpg');
  const capped=await run({image_quality:70,image_max_width:1024,image_max_height:1920,image_max_bytes:180000},
    [300000,230000,120000]);
  assert.equal(capped.conversions.length,3,'size cap must lower quality and dimensions');
  assert.equal(capped.result.uri,'file:///out-2.jpg');
  assert.deepEqual(capped.removed,['file:///out-0.jpg','file:///out-1.jpg']);
  const pdf=await regular.prepare('file:///doc.pdf','application/pdf','doc.pdf');
  assert.equal(pdf.uri,'file:///doc.pdf');
  assert.equal(regular.conversions.length,1,'non-image assets must never be transcoded');
  console.log('PASS JPEG settings: quality, width, height, byte cap, cleanup, non-image preservation');
})().catch(e=>{console.error(e);process.exitCode=1;});
