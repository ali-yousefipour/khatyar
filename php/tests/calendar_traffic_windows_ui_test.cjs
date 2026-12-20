const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const bundle=fs.readFileSync(path.join(__dirname,'../app/assets/panel.bundle.js'),'utf8');
const start=bundle.indexOf('function ShiftDayModal('),end=bundle.indexOf('// تقویم شمسی شیفت پیشرفته',start);
assert(start>=0&&end>start,'compiled calendar editor found');
let state=[],index=0,saved=[];
const context=vm.createContext({
  React:{createElement:(type,props,...children)=>({type,props:{...props,children}}),Fragment:'Fragment'},
  useState:value=>{const i=index++;if(!(i in state))state[i]=typeof value==='function'?value():value;return [state[i],next=>state[i]=typeof next==='function'?next(state[i]):next];},
  ShiftClockInput:'ShiftClockInput',ShiftModalTimeField:'ShiftModalTimeField',ShiftMinuteField:'ShiftMinuteField',TimeField:'TimeField'
});
vm.runInContext(bundle.slice(start,end),context);
const plain=value=>JSON.parse(JSON.stringify(value));
function find(tree,fn){
  if(Array.isArray(tree))return tree.flatMap(item=>find(item,fn));
  if(!tree||typeof tree!=='object')return [];
  return [...(fn(tree)?[tree]:[]),...find(tree.props.children,fn)];
}
const seg1={s:'08:00',e:'14:00',es:'07:30',ls:'08:30',ee:'13:45',le:'14:30'};
const seg2={s:'17:00',e:'21:00',es:'16:30',ls:'17:15',ee:'20:45',le:'21:30'};
let day={segments:[seg1,seg2],day_config:{type:'simple',p1_on:true,p2_on:true,traffic_start:'09:00',traffic_end:'invalid-old-value'}};
const render=()=>{index=0;return context.ShiftDayModal({day,jdate:'1405-09-10',onSave:value=>saved.push(plain(value)),onClose:()=>{}});};
const fields=tree=>find(tree,n=>n.type==='TimeField');
const overall=tree=>find(tree,n=>n.type==='ShiftModalTimeField'&&n.props.label.includes('بازه مجاز ثبت تردد'));
const clickSave=tree=>find(tree,n=>n.type==='button'&&n.props.children.includes('ثبت'))[0].props.onClick();
let tree=render();
assert.deepEqual(fields(tree).map(n=>n.props.label),['ورود از','ورود تا','خروج از','خروج تا','ورود از','ورود تا','خروج از','خروج تا']);
assert.deepEqual(fields(tree).map(n=>n.props.v),['07:30','08:30','13:45','14:30','16:30','17:15','20:45','21:30']);
assert.equal(overall(tree).length,0,'fixed days do not show redundant global bounds');
clickSave(tree);assert.deepEqual(saved.at(-1).segments,[seg1,seg2],'reopening and saving preserves both windows');
assert.equal(saved.at(-1).day_config.traffic_start,'','fixed save clears obsolete global start');
assert.equal(saved.at(-1).day_config.traffic_end,'','fixed save clears invalid obsolete global end without blocking save');
fields(tree)[0].props.on('07:15');fields(tree)[7].props.on('21:45');tree=render();clickSave(tree);
assert.deepEqual(saved.at(-1).segments,[{...seg1,es:'07:15'},{...seg2,le:'21:45'}],'independent segment edits persist');
const count=saved.length;fields(tree)[2].props.on('98:99');tree=render();clickSave(tree);assert.equal(saved.length,count,'invalid time cannot save');assert(find(render(),n=>n.props.role==='alert').length);
state=[];day={segments:[seg1,seg2]};tree=render();assert.equal(fields(tree).length,8,'old segments without day_config round trip');clickSave(tree);assert.deepEqual(saved.at(-1).segments,[seg1,seg2]);
state=[];day={segments:[seg2],day_config:{type:'simple',p1_on:false,p2_on:true}};tree=render();assert.equal(fields(tree).length,4);clickSave(tree);assert.deepEqual(saved.at(-1).segments,[seg2],'second-only day preserved');
state=[];day={segments:[],day_config:{type:'floating',traffic_start:'09:00',traffic_end:'17:00'}};tree=render();
assert.equal(fields(tree).length,0);assert.deepEqual(overall(tree).map(n=>n.props.value),['09:00','17:00']);
clickSave(tree);assert.deepEqual(saved.at(-1).segments,[]);assert.equal(saved.at(-1).day_config.traffic_start,'09:00');assert.equal(saved.at(-1).day_config.traffic_end,'17:00');
overall(tree)[1].props.onChange('');tree=render();const floatingCount=saved.length;clickSave(tree);assert.equal(saved.length,floatingCount,'floating requires both global limits or neither');
const fixedRadio=find(tree,n=>n.type==='input'&&n.props.type==='radio')[0];fixedRadio.props.onChange();tree=render();assert.equal(overall(tree).length,0,'switching to fixed hides global bounds');assert.equal(fields(tree).length,4);clickSave(tree);assert.equal(saved.at(-1).day_config.traffic_start,'');assert.equal(saved.at(-1).day_config.traffic_end,'');
console.log('PASS calendar registration UI: independent limits, reopen/save, legacy and second-only rows, invalid values and floating days');
