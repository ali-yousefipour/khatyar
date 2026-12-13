const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/../tools/panel_source.jsx','utf8');
const begin=source.indexOf('function baleMoveMenu('),end=source.indexOf('function BaleSettings(',begin);
assert(begin>0&&end>begin);
const bundle=fs.readFileSync(__dirname+'/../app/assets/panel.bundle.js','utf8');
const compiledBegin=bundle.indexOf('function baleMoveMenu('),compiledEnd=bundle.indexOf('function BaleSettings(',compiledBegin);assert(compiledBegin>0&&compiledEnd>compiledBegin,'build panel bundle before this test');
const code=bundle.slice(compiledBegin,compiledEnd);
let cursor=0,effects=[],states=[],refs=[],refCursor=0,pending,requests=[];
const ctx={React:{createElement:(type,props,...children)=>({type,props:props||{},children})},
 useState(value){const i=cursor++;if(states[i]===undefined)states[i]=value;return[states[i],v=>{states[i]=typeof v==='function'?v(states[i]):v;}];},
 useRef(value){const i=refCursor++;return refs[i]||(refs[i]={current:value});},useEffect(fn){effects.push(fn);},
 GET:async()=>({published:{revision:2,config:{menus:[],commands:[],messages:{},settings:{columns:2},templates:{}}},draft:null,draft_revision:1,catalog:{templates:[]},history:[]}),
 SEND:(method,path,body)=>{requests.push({method,path,body});return new Promise(r=>{pending=r;});},db:{roles:async()=>[]},fa:String,fj:String,confirm:()=>true,console};
vm.createContext(ctx);vm.runInContext(code,ctx);
const nodes=t=>!t||typeof t!=='object'?[]:[t,...(t.children||[]).flat(Infinity).flatMap(nodes)];
const text=t=>typeof t==='string'?t:!t?'':(t.children||[]).flat(Infinity).map(text).join('');
const render=()=>{cursor=0;refCursor=0;effects=[];return vm.runInContext('BaleManagementCenter()',ctx);};
const button=(tree,label)=>nodes(tree).find(n=>n.type==='button'&&text(n)===label);
(async()=>{
 const items=[{id:'a'},{id:'b'},{id:'c'}];assert.deepEqual(JSON.parse(JSON.stringify(ctx.baleMoveMenu(items,'c','a'))),[{id:'c',sort_order:0},{id:'a',sort_order:1},{id:'b',sort_order:2}]);assert.equal(items[0].id,'a');
 assert.equal(ctx.balePreviewText('{{user_name}} / {text}',{user_name:'<script>bad</script>',text:'{{time}}'}),'<script>bad</script> / {{time}}','preview never interprets substituted tokens');
 render();const cleanup=effects[0]();await new Promise(r=>setImmediate(r));let tree=render();assert(button(tree,'انتشار تنظیمات').props.disabled,'publish disabled without stored draft');
 const state=states[0];states[1]={...states[1],settings:{columns:3}};states[6]=true;tree=render();
 const save=button(tree,'ذخیره پیش‌نویس');assert(!save.props.disabled);const first=save.props.onClick();save.props.onClick();assert.equal(requests.length,1,'repeat click blocked');assert.equal(requests[0].body.base_revision,2);assert.equal(requests[0].body.draft_revision,1);assert.equal(requests[0].path,'/admin/bale/management/draft');
 pending({...state,draft:{config:states[1]},draft_revision:2});await first;tree=render();assert(!button(tree,'انتشار تنظیمات').props.disabled);assert(button(tree,'ذخیره پیش‌نویس').props.disabled);
 states[0]={...states[0],catalog:{templates:[{key:'attendance',title:'تردد',variables:['text'],default_template:'{text}'}]}};states[2]='templates';tree=render();const ownButton=button(tree,'ارسال آزمایشی به بلهٔ خودم');assert(ownButton);const ownTest=ownButton.props.onClick();ownButton.props.onClick();assert.equal(requests.length,2,'test send is single-flight');assert.equal(requests[1].path,'/admin/bale/management/test');assert.deepEqual(Object.keys(requests[1].body).sort(),['config','data','event'],'no selectable destination sent');pending({ok:true});await ownTest;tree=render();assert(states[5].includes('حساب مدیریتی شما'));
 const publish=button(tree,'انتشار تنظیمات').props.onClick();assert.equal(requests[2].body.draft_revision,2);cleanup();pending({...state,published:{revision:99,config:{}},draft:null});await publish;assert.equal(states[0].published.revision,2,'completion after unmount ignored');
 assert(!source.slice(begin,end).includes('dangerouslySetInnerHTML'));assert(source.includes("['replies','پاسخ‌های تطبیقی قبلی']"),'legacy replies remain reachable');
 console.log('PASS Bale management UI: immutable accessible reorder, literal preview, draft/publish lifecycle, revision conflict payload, repeated mutation lock and unmount guard');
})().catch(e=>{console.error(e);process.exitCode=1;});

assert(!source.slice(begin,end).includes('className: \"panel\"'),'nested management cards must not use globally hidden settings panel class');
