const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const screen=fs.readFileSync(path.join(__dirname,'../src/screens/ChecklistScreen.js'),'utf8');
const start=screen.indexOf('const takePhoto=async'),end=screen.indexOf('async function submit()',start);
assert(start>=0&&end>start);
const build=new Function('ctx','with(ctx){'+screen.slice(start,end)+';return takePhoto;}');
(async()=>{
 let captures=0,compressions=0,busy=false,error='',photo='previous',phase='',fail=true;
 const asset={uri:'file:///camera.jpg',width:4000,height:3000};
 const ctx={photoLock:{current:null},submitLock:{current:false},pendingPhoto:{current:null},photoMounted:{current:true},setPhotoBusy:v=>busy=v,setPhotoPhase:v=>phase=v,setPhotoError:v=>error=v,setPhoto:v=>photo=v,requestCameraAccess:async()=>({granted:true}),launchCamera:async()=>{captures++;return{assets:[asset]};},checklistDeadline:async(fn,ms)=>{if(ms===30000&&phase==='processing'&&fail)throw Error('processing timed out');return fn();},compressToDataUri:async(uri,opt)=>{compressions++;assert.equal(uri,asset.uri);assert.equal(opt.sourceWidth,4000);return 'data:image/jpeg;base64,fixture';}};
 const take=build(ctx);await take();assert.equal(busy,false);assert.match(error,/timed out/);assert.equal(photo,'previous');assert.equal(ctx.pendingPhoto.current,asset);
 fail=false;await take(true);assert.equal(captures,1);assert.equal(compressions,1);assert.equal(photo,'data:image/jpeg;base64,fixture');assert.equal(busy,false);assert.equal(ctx.pendingPhoto.current,null);
 ctx.launchCamera=async()=>({canceled:true});await take();assert.equal(busy,false);assert.equal(photo,'data:image/jpeg;base64,fixture');
 let resolve;ctx.launchCamera=()=>new Promise(r=>resolve=r);const pending=take();await Promise.resolve();await Promise.resolve();await take();assert.equal(busy,true);resolve({assets:[asset]});await pending;assert.equal(busy,false);
 assert.match(screen,/disabled=\{busy\|\|photoBusy\} onPress=\{submit\}/);
 console.log('PASS checklist capture: timeout, retained image/answers, same-image retry, cancellation and duplicate taps');
})().catch(e=>{console.error(e);process.exitCode=1;});
