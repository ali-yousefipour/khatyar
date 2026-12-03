const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../src/screens/RequestScreens.js'),'utf8');
const start=source.indexOf('export function WorkSummaryScreen()');
const code=source.slice(start,source.indexOf('  const hm =',start)).replace('export ','')+'return {changeMonth};}';
assert.match(source,/accessibilityLabel="ماه قبل" onPress=\{\(\)=>changeMonth\(-1\)\}/);
assert.match(source,/accessibilityLabel="ماه بعد" onPress=\{\(\)=>changeMonth\(1\)\}/);
const state=[],calls=[];let cursor=0,lastDeps='',cleanup;
const context={React:{createElement:(type,props,...children)=>({type,props:props||{},children:children.flat(Infinity)}),Fragment:'Fragment'},
  useState:init=>{const i=cursor++;if(!(i in state))state[i]=typeof init==='function'?init():init;return[state[i],next=>state[i]=typeof next==='function'?next(state[i]):next];},
  useRef:init=>{const i=cursor++;return state[i]||(state[i]={current:init});},
  useCallback:(fn,deps)=>({fn,deps}),useFocusEffect:effect=>{const key=JSON.stringify(effect.deps);if(key!==lastDeps){cleanup?.();lastDeps=key;cleanup=effect.fn();}},
  request:path=>new Promise((resolve,reject)=>calls.push({path,resolve,reject})),
  tehranGregorianParts:()=>({year:2026,month:3,day:21}),g2j:()=>[1405,1,1],jToday:()=>[1405,1,1],
  faNum:String,C:{},FONT:{},s:new Proxy({},{get:()=>({})}),Date,Math,Number,Object,String,
  View:'View',Text:'Text',ScrollView:'ScrollView',TouchableOpacity:'TouchableOpacity',ActivityIndicator:'ActivityIndicator',MaterialCommunityIcons:'Icon'};
vm.createContext(context);vm.runInContext(code,context);
function render(){cursor=0;return context.WorkSummaryScreen();}
const tick=async()=>{await Promise.resolve();await Promise.resolve();};
(async()=>{
  let tree=render();
  assert.ok(calls.some(x=>x.path==='/my/work-summary?year=1405&month=1'));
  tree.changeMonth(-1);tree=render();
  const previous=calls.find(x=>x.path==='/my/work-summary?year=1404&month=12');assert.ok(previous,'Farvardin rolls back to prior Esfand');
  tree.changeMonth(1);tree=render();tree.changeMonth(1);tree=render();
  const latest=calls.find(x=>x.path==='/my/work-summary?year=1405&month=2');assert.ok(latest);
  const latestSlip=calls.find(x=>x.path==='/my/payslip?year=1405&month=2');assert.ok(latestSlip,'Payslip uses the displayed month');
  latest.resolve({year:1405,month:2,data:{worked:120},through_jdate:'1405-02-31'});latestSlip.resolve({net:22});await tick();
  previous.resolve({year:1404,month:12,data:{worked:999}});calls.find(x=>x.path==='/my/payslip?year=1404&month=12').resolve({net:999});await tick();
  assert.equal(state[0].worked,120,'Late previous report cannot replace selected month');assert.equal(state[2].net,22,'Late previous payslip cannot replace selected month');
  tree=render();tree.changeMonth(1);tree=render();
  assert.equal(state[2],null,'Previous slip clears immediately on month change');
  calls.find(x=>x.path==='/my/work-summary?year=1405&month=3').resolve({year:1405,month:3,data:null});await tick();tree=render();
  assert.equal(state[0],null);assert.equal(typeof tree.changeMonth,'function','Empty month retains navigation');
  tree.changeMonth(-1);render();const errorCall=calls.filter(x=>x.path==='/my/work-summary?year=1405&month=2').at(-1);errorCall.reject(new Error('network unavailable'));await tick();
  assert.equal(state[4],'network unavailable');
  console.log('PASS work-summary months: Jalali year rollover, selected-period report/payslip, stale responses, empty and error states');
})().catch(error=>{console.error(error);process.exitCode=1;});
