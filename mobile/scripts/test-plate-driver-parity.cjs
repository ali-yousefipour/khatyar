const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const s=fs.readFileSync(path.join(__dirname,'../src/screens/ListScreens.js'),'utf8');const a=s.indexOf('  async function openDriver(d)'),b=s.indexOf('  return (',a);
const create=new Function('openingDriver','driverScreenActive','setDriverLoading','request','navigation','Alert',s.slice(a,b)+';return openDriver;');
(async()=>{
 let finish,calls=0;const navigations=[],alerts=[],active={current:true};const result={driver:{id:7},vehicle:{insurance_status:'منقضی'},warnings:['اعتبار منقضی'],temp_lines:[{line_id:2}]};
 const open=create({current:false},active,()=>{},async url=>{assert.match(url,/national_id=0012345678/);calls++;return new Promise(r=>finish=r);},{navigate:(...x)=>navigations.push(x)},{alert:(...x)=>alerts.push(x)});
 const pending=open({id:7,national_id:'0012345678'});await open({id:7,national_id:'0012345678'});assert.equal(calls,1);finish(result);await pending;
 assert.deepEqual(navigations[0],['Driver',result]);
 await open({id:7,access_blocked:true});assert.equal(calls,1,'helper restriction retained');
 const late=open({id:7,national_id:'0012345678'});active.current=false;finish(result);await late;assert.equal(navigations.length,1,'no navigation after leaving screen');
 console.log('PASS plate-to-driver: canonical vehicle validity, warnings, temporary lines, repeat tap, blocked helper and unmount');
})().catch(e=>{console.error(e);process.exitCode=1;});
