const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const source=fs.readFileSync(__dirname+'/../tools/panel_source.jsx','utf8'),bundle=fs.readFileSync(__dirname+'/../app/assets/panel.bundle.js','utf8');
const index=JSON.parse(source.match(/const SETTINGS_SECTION_INDEX=(\[[\s\S]*?\]);/)[1]);
assert.equal(index.length,53);assert.equal(index.find(x=>x.id==='settings-sms-low-credit-alert')?.tab,'sms');assert.equal(new Set(index.map(x=>x.id)).size,index.length);
assert.equal(index.find(x=>x.id==='settings-staff-attendance-timing')?.tab,'general');
assert.equal(index.find(x=>x.id==='settings-attendance-correction')?.tab,'attendance-correction');
const sectionIds=new Set(index.map(x=>x.id));
assert.ok(!index.some(x=>x.id==='settings-section-14'),'global request settings removed');
assert.ok(!source.includes('function RequestSettings('),'legacy editor removed');
for(const [title,tab] of [['سمت‌ها (نقش‌ها)','access'],['سیاست تمدید اجباری','security'],['📍 اعلان‌های میدانی و حضور','monitoring'],['حذف خودکار تصاویر و پیوست‌ها','backup']])assert.equal(index.find(x=>x.title===title)?.tab,tab);
const start=bundle.indexOf('function Settings()'),end=bundle.indexOf('\nfunction ',start+1),code=bundle.slice(start,end);
let cursor=0;const states=[{},'general',['general'],'','',false];
const context={SETTINGS_SECTION_INDEX:index,React:{createElement:(type,props,...children)=>({type,props:props||{},children})},
 useState(initial){const id=cursor++;if(states[id]===undefined)states[id]=initial;return[states[id],value=>states[id]=typeof value==='function'?value(states[id]):value];},useRef:()=>({current:false}),useEffect(){},fa:String,faPlain:value=>String(value).replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[Number(d)]),normalizePanelMenuText:s=>s.toLowerCase(),setTimeout(){},db:{},alert(){},console};
for(const match of code.matchAll(/React\.createElement\(([A-Z]\w*)/g))context[match[1]]=()=>null;
context.React={createElement:(type,props,...children)=>({type,props:props||{},children})};
vm.createContext(context);vm.runInContext(code,context);
const render=()=>{cursor=0;return vm.runInContext('Settings()',context);};
const nodes=tree=>!tree||typeof tree!=='object'?[]:[tree,...(tree.children||[]).flat(Infinity).flatMap(nodes)];
const text=tree=>typeof tree==='string'?tree:!tree?'':(tree.children||[]).flat(Infinity).map(text).join('');
let tree=render();assert.equal(nodes(tree).filter(n=>sectionIds.has(n.props.id)).length,index.filter(x=>x.tab==='general').length,'initial mount only includes general cards');
const input=nodes(tree).find(n=>n.type==='input'&&n.props.value==='');assert.ok(input);
const radioButton=nodes(tree).find(n=>n.type==='button'&&text(n).includes('تنظیمات بی‌سیم'));assert.ok(radioButton);radioButton.props.onClick();
tree=render();assert.equal(states[1],'radio');assert.ok(states[2].includes('general')&&states[2].includes('radio'),'visited panes stay mounted');
for(const tab of new Set(index.map(x=>x.tab))){states[1]=tab;states[2]=[tab];tree=render();const cards=nodes(tree).filter(n=>sectionIds.has(n.props.id));assert.equal(cards.length,index.filter(x=>x.tab===tab).length,'all cards reachable in '+tab);}
states[1]='fields';states[2]=['fields'];states[3]='';tree=render();
const lock=()=>nodes(tree).find(n=>n.type==='label'&&text(n).includes('ممنوعیت ویرایش اطلاعات شخصی'))?.children.flat(Infinity).find(n=>n?.type==='input');
assert.equal(lock().props.checked,false,'default permits editing');lock().props.onChange({target:{checked:true}});
assert.equal(states[0].allow_android_profile_edit,false);tree=render();assert.equal(lock().props.checked,true);
lock().props.onChange({target:{checked:false}});assert.equal(states[0].allow_android_profile_edit,true);
states[3]='موقعیت';tree=render();assert.ok(nodes(tree).some(n=>n.type==='button'&&text(n).includes('تنظیمات موقعیت‌یابی')),'section search reaches relocated card');
console.log('PASS settings: 53 unique reachable sections, retired global request editor, corrected categories, deferred mounting and visited state retention');

