const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const babel = require('@babel/core');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const deduperSource=read('src/readRequestDeduper.js').replace(/^export /gm,'');
const {createSingleFlight,normalizeReadPath}=new Function(deduperSource+';return {createSingleFlight,normalizeReadPath};')();

const numbers = {};
vm.runInNewContext(read('src/num.js').replace(/export default faNum;/, '').replace(/export /g, '') + '\nthis.faNum=faNum;this.enNum=enNum;', numbers);
assert.equal(numbers.faNum('0012 / ١٢ / ۱۲'), '۰۰۱۲ / ۱۲ / ۱۲');
assert.equal(numbers.enNum(numbers.faNum('0012')), '0012');
const React = {
  forwardRef: render => render,
  Children: { map: (children, mapper) => (Array.isArray(children) ? children : [children]).map(mapper) },
};
const exportsObject = {};
const compiled = babel.transformSync(read('src/components/AppText.js'), { filename:'AppText.js',babelrc:false, configFile:false,
  presets:[require.resolve('babel-preset-expo')], plugins:[require.resolve('@babel/plugin-transform-modules-commonjs')] }).code;
vm.runInNewContext(compiled, { exports:exportsObject, require:name => {
  if(name==='react')return React;
  if(name==='react-native')return {Text:'Text',TextInput:'TextInput',TouchableOpacity:'TouchableOpacity',StyleSheet:{flatten:value=>value}};
  if(name==='../theme')return {CONTROL:{minHeight:48}};
  if(name.startsWith('@babel/runtime/'))return require(name);
  if(name==='../num')return numbers;
  if(name==='react/jsx-runtime')return {jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})};
  throw Error(name);
}});
const child = {type:'Nested',props:{children:'raw'}};
const text = exportsObject.Text({children:['ID 0012',child,0],onPress:()=>{},accessibilityLabel:'شماره 12'});
assert.equal(text.props.children[0], 'ID ۰۰۱۲');
assert.equal(text.props.children[1],child,'nested elements retain their identity and handlers');
assert.equal(text.props.children[2],'۰');
let received;
const input = exportsObject.TextInput({value:'0012',keyboardType:'number-pad',onChangeText:value=>received=value});
assert.equal(input.props.value,'۰۰۱۲');input.props.onChangeText('۰۰۱۲٣');assert.equal(received,'00123');
const touch=exportsObject.TouchableOpacity({style:{width:24,height:32},hitSlop:2});
assert.equal(touch.props.hitSlop.left,12);assert.equal(touch.props.hitSlop.top,8);
assert.equal(touch.props.accessibilityRole,'button');
const password = exportsObject.TextInput({value:'0012',keyboardType:'numeric',secureTextEntry:true,onChangeText:value=>received=value});
assert.equal(password.props.value,'0012','passwords must not be localized');
password.props.onChangeText('۱۲');assert.equal(received,'۱۲');

const queue = {};
vm.runInNewContext(read('src/queuePresentation.js').replace(/export /g,'')+'\nthis.items=userQueueItems;',queue);
const items = [{owner_user_id:7,path:'/my/requests'},{owner_user_id:7,path:'/my/gps'},
  {owner_user_id:8,path:'/checklists'},{path:'/checklists'},
  {owner_user_id:7,path:'/activity/telemetry',body:{kind:'gps'}},
  {owner_user_id:7,path:'/official-visits'},{owner_user_id:7,path:'/driver-photos/42'}];
assert.deepEqual(Array.from(queue.items(items,7),item=>item.path),['/my/requests','/official-visits','/driver-photos/42']);
assert.equal(queue.items(items,null).length,0);

async function cacheTests() {
  const source=read('src/api.js');
  const keyingStart=source.indexOf('const requestConditionalTag=');
  const keyingEnd=source.indexOf('// Cache only reference lists',keyingStart);
  const start=source.indexOf('const referenceTtls =');
  const end=source.indexOf('// Remove a stale GET snapshot',start);
  assert.ok(keyingStart>=0&&keyingEnd>keyingStart&&start>keyingEnd&&end>start,'API cache and request key sources exist');
  const region=source.slice(keyingStart,keyingEnd)+source.slice(start,end);
  let now=100000,calls=0,user={id:7,role_id:2},hold=null;
  const tag='"'+'a'.repeat(64)+'"';let validated=0;
  const disk=new Map();
  const context={Map,Set,Promise,JSON,Number,Date:{now:()=>now},userCacheEpoch:0,accessToken:'test',attendanceMutationEpoch:{current:0},normalizeReadPath,isAttendanceRead:path=>path==='/my/checkin-config'||path==='/my/work-timer',
    pendingCacheWrites:new Set(),CACHE_MAX_AGE_MS:600000,
    readSingleFlight:createSingleFlight(),
    readVerifiedUser:async()=>user,
    AsyncStorage:{getItem:async key=>disk.get(key)||null,setItem:async(key,value)=>disk.set(key,value),
      getAllKeys:async()=>[...disk.keys()],multiRemove:async keys=>keys.forEach(key=>disk.delete(key))},
    requestImpl:async(route,options)=>{calls++;if(hold)await hold;if(options.method==='POST')return {ok:true};if(options.returnValidator){if(options.headers?.['If-None-Match']===tag){validated++;return {notModified:true,etag:tag};}return {data:[{code:12}],etag:tag};}return [{code:12}];},
  };
  vm.createContext(context);
  vm.runInContext(region.replace(/export /g,'')+'\nthis.read=request;this.clear=clearReferenceReads;',context);
  await Promise.all([context.read('/notice-reasons'),context.read('/notice-reasons')]);
  assert.equal(calls,1,'same-scope duplicate GETs coalesce');
  await context.read('/notice-reasons');assert.equal(calls,1,'fresh reference data avoids HTTP');
  now+=900001;await context.read('/notice-reasons');assert.equal(calls,2,'TTL expiry revalidates');assert.equal(validated,1,'unchanged data receives 304');
  await context.read('/notice-reasons',{noStore:true});assert.equal(calls,3,'no-store bypasses cached data');
  await context.read('/notice-reasons',{forceNetwork:true});assert.equal(calls,4,'forced refresh bypasses cached data');
  await context.read('/auth/me');await context.read('/auth/me');assert.equal(calls,6,'identity is not cached by the reference layer');
  user={id:7,role_id:3};await context.read('/notice-reasons');assert.equal(calls,7,'role scope isolates cached references');
  user={id:8,role_id:3};await context.read('/notice-reasons');assert.equal(calls,8,'account scope isolates cached references');
  await context.read('/activity/telemetry',{method:'POST'});await context.read('/notice-reasons');assert.equal(calls,9,'unrelated telemetry must not invalidate reference lists');
  await context.read('/admin/notice-reasons',{method:'POST'});await context.read('/notice-reasons');assert.equal(calls,11,'related successful mutation invalidates reference snapshots');
  await context.clear();let release;hold=new Promise(resolve=>release=resolve);
  const pending=context.read('/notice-reasons');await new Promise(resolve=>setImmediate(resolve));
  context.userCacheEpoch++;release();await assert.rejects(pending,/تغییر/);
  assert.equal([...disk.keys()].filter(key=>key.startsWith('cache:reference:')).length,0,'late responses cannot repopulate another account cache');
}
async function reportTests() {
  const source=read('src/screens/ReportListsScreens.js');
  const code=source.slice(source.indexOf('function useFetch('),source.indexOf('function ReportFeedback('));
  let index=0,user={id:7,role_id:2},snapshot=null,plan=async()=>{throw Error('offline');},calls=0;
  const slots=[],effects=[];
  const context={JSON,Number,Array,useAuth:()=>({user}),tehranGregorianParts:()=>({year:2026,month:12,day:16}),
    useState:initial=>{const key=index++;if(!(key in slots))slots[key]=typeof initial==='function'?initial():initial;return [slots[key],value=>slots[key]=typeof value==='function'?value(slots[key]):value];},
    useRef:initial=>{const key=index++;return slots[key]||(slots[key]={current:initial});},
    useCallback:callback=>{index++;return callback;},
    useEffect:(effect,deps)=>{const key=index++,signature=JSON.stringify(deps);if(slots[key]?.signature!==signature){slots[key]?.cleanup?.();effects.push(()=>slots[key]={signature,cleanup:effect()});}},
    cachedReadSnapshot:async()=>snapshot,request:async()=>{calls++;return plan();},
  };
  vm.createContext(context);vm.runInContext(code+'\nthis.hook=useFetch;',context);
  const render=()=>{index=0;const state=context.hook('/my/driver-activity');effects.splice(0).forEach(effect=>effect());return state;};
  const settle=async()=>{await new Promise(resolve=>setImmediate(resolve));await new Promise(resolve=>setImmediate(resolve));};
  render();await settle();let state=render();assert.equal(state.data,null,'network failure must not become an empty successful list');assert.ok(state.error);
  snapshot={data:[{line:12}]};state.retry();state.retry();render();await settle();state=render();
  assert.equal(calls,2,'double retry coalesces');assert.equal(state.data[0].line,12);assert.equal(state.stale,true);assert.ok(state.error);
  let release;plan=()=>new Promise(resolve=>release=resolve);state.retry();render();await settle();
  state=render();assert.equal(state.data[0].line,12,'retry keeps valid old rows visible');assert.equal(state.loading,true);
  snapshot=null;user={id:8,role_id:3};plan=async()=>[{line:99}];render();await settle();
  release([{line:77}]);await settle();state=render();assert.equal(state.data[0].line,99,'late response from previous account cannot overwrite new rows');
  assert.equal(state.error,'');assert.equal(state.stale,false);
}
async function drawerTests() {
  const source=read('App.js');
  const code=source.slice(source.indexOf('function CustomDrawerOverlay(){'),source.indexOf('export default function App()'));
  const compiled=babel.transformSync(code,{filename:'Drawer.js',babelrc:false,configFile:false,presets:[require.resolve('babel-preset-expo')],plugins:[require.resolve('@babel/plugin-transform-modules-commonjs')]}).code;
  let index=0,controls,route='A';const slots=[],effects=[],listeners={},focus=[];
  const hooks={
    useState:initial=>{const key=index++;if(!(key in slots))slots[key]=initial;return [slots[key],value=>slots[key]=typeof value==='function'?value(slots[key]):value];},
    useRef:initial=>{const key=index++;return slots[key]||(slots[key]={current:initial});},
    useCallback:callback=>{index++;return callback;},
    useEffect:(effect,deps)=>{const key=index++,signature=JSON.stringify(deps);if(slots[key]?.signature!==signature){slots[key]?.cleanup?.();effects.push(()=>slots[key]={signature,cleanup:effect()});}},
  };
  hooks.useLayoutEffect=hooks.useEffect;
  let drawerUser={id:7,role_id:2};
  const context={useAuth:()=>({user:drawerUser}),React:hooks,View:'View',Modal:'Modal',TouchableOpacity:'TouchableOpacity',DrawerMenuScreen:'Drawer',ScreenFlasher:'Flasher',TheftAlarmOverlay:'Alarm',C:{paper:'#fff'},DRAWER_WIDTH:320,
    setDrawerControlRef:value=>controls=value,getTheftAlarmStatus:async()=>({armed:false,arming:false}),
    setInterval:()=>1,clearInterval:()=>{},requestAnimationFrame:callback=>callback(),findNodeHandle:value=>value,
    navigationRef:{getCurrentRoute:()=>({key:route})},AccessibilityInfo:{setAccessibilityFocus:value=>focus.push(value)},
    DeviceEventEmitter:{addListener:(name,callback)=>{listeners[name]=callback;return {remove:()=>delete listeners[name]};}},
    AppState:{currentState:'active',addEventListener:(name,callback)=>{const key=name==='change'?'appState':'appBlur';listeners[key]=callback;return {remove:()=>delete listeners[key]};}},
    require:name=>{if(name==='react/jsx-runtime')return {jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props}),Fragment:'Fragment'};if(name.startsWith('@babel/runtime/'))return require(name);throw Error(name);},
  };
  vm.createContext(context);vm.runInContext(compiled+'\nthis.component=CustomDrawerOverlay;',context);
  const render=()=>{index=0;const tree=context.component();effects.splice(0).forEach(effect=>effect());return tree;};
  const nodes=tree=>Array.isArray(tree)?tree.flatMap(nodes):tree&&typeof tree==='object'?[tree,...nodes(tree.props?.children)]:[];
  render();controls.open(17);let tree=render();const modal=nodes(tree).find(node=>node.type==='Modal');assert.ok(modal);
  modal.props.onRequestClose();assert.equal(render(),null,'system Back closes only the drawer');assert.deepEqual(focus,[17]);
  controls.open(17);render();listeners['khatyar.appLock.visibilityChanged'](true);
  assert.equal(render(),null,'native drawer must yield to the existing lock screen');
  controls.open(17);assert.equal(render(),null,'locked presentation cannot reopen the drawer');
  modal.props.onDismiss();assert.equal(focus.length,1,'closing for a security lock must not focus background content');
  listeners['khatyar.appLock.visibilityChanged'](false);controls.open(17);render();
  context.AppState.currentState='background';listeners.appState('background');assert.equal(render(),null,'backgrounding dismisses the native drawer');
  context.AppState.currentState='active';controls.open(17);tree=render();route='B';nodes(tree).find(node=>node.type==='Modal').props.onRequestClose();
  assert.equal(focus.length,1,'navigation must not focus an unmounted opener from the old route');
  controls.open(17);render();drawerUser={id:8,role_id:3};render();assert.equal(render(),null,'account and role changes dismiss the old drawer');
  controls.open(18);render();listeners['khatyar.presentation.guardChanged']({guard:'permission',visible:true});assert.equal(render(),null,'permission overlay takes precedence');
  listeners['khatyar.presentation.guardChanged']({guard:'security',visible:true});listeners['khatyar.presentation.guardChanged']({guard:'permission',visible:false});controls.open(18);assert.equal(render(),null,'one cleared guard cannot clear another active guard');
  listeners['khatyar.presentation.guardChanged']({guard:'security',visible:false});controls.open(18);assert.ok(nodes(render()).some(node=>node.type==='Modal'),'drawer works again only after all guards clear');
  tree=render();nodes(tree).find(node=>node.type==='Drawer').props.onStartTheftAlarm();tree=render();assert.ok(nodes(tree).some(node=>node.type==='Alarm'));assert.ok(!nodes(tree).some(node=>node.type==='Modal'),'alarm remains independent above a dismissed drawer');
  nodes(tree).find(node=>node.type==='Alarm').props.onClose();render();controls.open(18);tree=render();nodes(tree).find(node=>node.type==='Drawer').props.onStartFlasher();tree=render();assert.ok(nodes(tree).some(node=>node.type==='Flasher'));assert.ok(!nodes(tree).some(node=>node.type==='Modal'),'flasher remains independent above a dismissed drawer');
  assert.match(read('src/AppLock.js'),/useLayoutEffect\(\(\)=>\{DeviceEventEmitter.emit\('khatyar.appLock.visibilityChanged',locked\)/,'lock visibility is published before paint without changing lock policy');
}
Promise.all([cacheTests(),reportTests(),drawerTests()]).then(()=>console.log('PASS UI/UX: display/input/passwords, targets, queue/cache/report races, native drawer Back, focus, lock precedence and background dismissal')).catch(error=>{console.error(error);process.exitCode=1;});
