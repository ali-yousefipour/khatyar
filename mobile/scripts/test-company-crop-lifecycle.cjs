const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const s=fs.readFileSync(path.join(__dirname,'../src/screens/CompanyRequestsScreen.js'),'utf8');const a=s.indexOf('  async function crop()'),b=s.indexOf('  const pos=',a);assert.ok(a>0&&b>a);
let calls=0,resolve,done=false;const pending=new Promise(r=>resolve=r),errors=[];
const create=new Function('info','box','cropInFlight','setBusy','ImageManipulator','source','compressToDataUri','onDone','Alert',s.slice(a,b)+';return crop;');
const manipulation={SaveFormat:{JPEG:'jpeg'},manipulateAsync:async(uri,actions)=>{calls++;const r=actions[0].crop;assert.ok(r.originX>=0&&r.originX+r.width<=1);assert.ok(r.originY+r.height<=1);await pending;return{uri:'cropped'};}};
const crop=create({w:1,h:1},{left:100,top:100,right:100,bottom:100},{current:false},()=>{},manipulation,{uri:'source'},async()=> 'data:image/jpeg;base64,abc',async()=>{await Promise.resolve();done=true;},{alert:(...x)=>errors.push(x)});
(async()=>{const first=crop();await crop();assert.equal(calls,1);resolve();await first;assert.equal(done,true);assert.equal(errors.length,0);assert.doesNotMatch(s,/source\.width\|\|1200/);console.log('PASS crop: tiny-image bounds, repeat taps, awaited completion, no fabricated dimensions');})().catch(e=>{console.error(e);process.exitCode=1;});
