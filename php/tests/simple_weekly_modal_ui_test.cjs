const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const bundle=fs.readFileSync(path.join(__dirname,'../app/assets/panel.bundle.js'),'utf8');
const start=bundle.indexOf('const simpleWeeklyV2Css'),end=bundle.indexOf('function RotatingShiftEditor(',start);
assert(start>=0&&end>start,'compiled simple weekly editor found');
const states=[];let index=0,updates=0;
const seg={s:'08:00',e:'14:00',es:'07:30',ls:'08:30',ee:'13:45',le:'14:30'};
const night={s:'22:00',e:'06:00',es:'21:30',ls:'22:30',ee:'05:45',le:'06:30'};
let shift={weekly:{0:[seg],1:{segments:[night]},2:{s:'09:00',e:'17:00'}}};
const WD=['شنبه','یکشنبه','دوشنبه','سه شنبه','چهارشنبه','پنجشنبه','جمعه'];
const context=vm.createContext({
 React:{createElement:(type,props,...children)=>({type,props:{...props,children}}),Fragment:'Fragment'},
 useState:value=>{const i=index++;if(!(i in states))states[i]=typeof value==='function'?value():value;return [states[i],next=>states[i]=typeof next==='function'?next(states[i]):next];},
 Modal:'Modal',TimeField:'TimeField',WD,fa:String,faPlain:String,window:{},alert:message=>{throw Error(message);},confirm:()=>true,
 emptySeg:()=>({...seg})
});
vm.runInContext(bundle.slice(start,end),context);
const plain=value=>JSON.parse(JSON.stringify(value));
function find(tree,fn){
 if(Array.isArray(tree))return tree.flatMap(item=>find(item,fn));
 if(!tree||typeof tree!=='object')return [];
 return [...(fn(tree)?[tree]:[]),...find(tree.props.children,fn)];
}
const render=()=>{index=0;return context.SimpleWeekly({s:shift,set:patch=>{updates++;shift={...shift,...patch};}});};
const fields=tree=>find(tree,n=>n.type==='TimeField');
const cards=tree=>find(tree,n=>n.type==='article');
const modal=tree=>find(tree,n=>n.type==='Modal')[0];
const button=(tree,label)=>find(tree,n=>n.type==='button'&&n.props.children.join('')===label)[0];
const edit=(tree,d)=>button(cards(tree)[d],'ویرایش ساعت‌ها').props.onClick();
let tree=render();assert.equal(cards(tree).length,7);assert.equal(fields(tree).length,0,'no inline editors');
assert.equal(button(cards(tree)[0],'ویرایش ساعت‌ها').props['aria-haspopup'],'dialog');
edit(tree,0);tree=render();let dialog=modal(tree);
assert.equal(dialog.props.title,'ویرایش شیفت شنبه');
assert.equal(fields(dialog).length,6);
assert.equal(cards(tree).flatMap(fields).length,0,'all fields reside in modal, never day cards');
fields(dialog)[2].props.on('07:15');tree=render();assert.equal(fields(modal(tree))[2].props.v,'07:15');
assert.equal(updates,0,'draft is not applied while editing');
button(modal(tree),'انصراف').props.onClick();tree=render();assert(!modal(tree));assert.deepEqual(plain(shift.weekly[0]),[seg]);
edit(tree,0);tree=render();fields(modal(tree))[2].props.on('07:15');tree=render();button(modal(tree),'اعمال تغییرات روز').props.onClick();tree=render();
assert.equal(updates,1);assert.deepEqual(plain(shift.weekly[0]),[{...seg,es:'07:15'}]);assert(!modal(tree));assert.deepEqual(plain(shift.weekly[1]),{segments:[night]});
edit(tree,1);tree=render();assert.equal(fields(modal(tree))[1].props.v,'06:00');modal(tree).props.onClose();tree=render();assert(!modal(tree));assert.equal(updates,1);
edit(tree,3);tree=render();assert.equal(fields(modal(tree)).length,0);
button(modal(tree),'+ افزودن نوبت 1').props.onClick();tree=render();button(modal(tree),'+ افزودن نوبت 2').props.onClick();tree=render();assert.equal(fields(modal(tree)).length,12);assert(!button(modal(tree),'+ افزودن نوبت 3'));
button(modal(tree),'حذف نوبت').props.onClick();tree=render();assert.equal(fields(modal(tree)).length,6);button(modal(tree),'اعمال تغییرات روز').props.onClick();tree=render();assert.equal(shift.weekly[3].length,1);
button(cards(tree)[0],'کپی').props.onClick();tree=render();button(cards(tree)[1],'پیست').props.onClick();tree=render();assert.equal(fields(modal(tree))[2].props.v,'07:15');assert.deepEqual(plain(shift.weekly[1]),{segments:[night]});
button(modal(tree),'اعمال تغییرات روز').props.onClick();tree=render();assert.deepEqual(plain(shift.weekly[1]),[{...seg,es:'07:15'}]);
button(tree,'انتخاب گروهی روزها').props.onClick();tree=render();find(cards(tree)[4],n=>n.type==='input')[0].props.onChange();tree=render();
button(tree,'چسباندن الگو به انتخاب‌ها').props.onClick();tree=render();assert.deepEqual(plain(shift.weekly[4]),[{...seg,es:'07:15'}]);
const source=fs.readFileSync(path.join(__dirname,'../tools/panel_source.jsx'),'utf8');
assert(source.includes('db.updateShift(s.id,payload)'),'global persistence remains separate');
console.log('PASS simple weekly modal: isolated draft and cancel, all six fields, two segments, night, copy/paste, bulk edit, active day update');
