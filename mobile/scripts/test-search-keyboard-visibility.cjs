const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const babel = require('@babel/core');
const source = fs.readFileSync(require('node:path').join(__dirname, '../src/screens/SearchScreen.js'), 'utf8');
const code = babel.transformSync(source, {filename:'SearchScreen.js', babelrc:false, configFile:false,
  presets:[require.resolve('babel-preset-expo')], plugins:[require.resolve('@babel/plugin-transform-modules-commonjs')]}).code;

for (const mode of ['nid', 'plate']) {
  const effects = [], listeners = new Map(), removed = [], calls = [];
  let stateIndex = 0;
  const React = {useState:initial=>[stateIndex++===0?mode:initial,()=>{}], useRef:initial=>({current:initial}),
    useEffect:effect=>effects.push(effect), useLayoutEffect:()=>{}};
  const exports = {};
  vm.runInNewContext(code, {exports, require:name=>{
    if(name==='react')return React;
    if(name==='react/jsx-runtime')return {jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})};
    if(name.startsWith('@babel/runtime/'))return require(name);
    if(name==='react-native')return {View:'View',ScrollView:'ScrollView',KeyboardAvoidingView:'KeyboardAvoidingView',
      StyleSheet:{create:x=>x},Platform:{OS:'android'},useWindowDimensions:()=>({width:360}),
      Keyboard:{addListener:(event,callback)=>{listeners.set(event,callback);return {remove:()=>removed.push(event)};}}};
    if(name==='../components/AppText')return {Text:'Text',TextInput:'TextInput',TouchableOpacity:'TouchableOpacity'};
    if(name==='../linecache')return {refreshSearchCache:()=>Promise.resolve()};
    if(name==='../theme')return {C:{},FONT:{}};
    if(name==='../num')return {enNum:x=>x};
    if(name==='@expo/vector-icons')return {MaterialCommunityIcons:'Icon'};
    return {};
  }});
  const tree = exports.default({navigation:{},route:{}});
  const scroll = tree.props.children;
  assert.equal(tree.type,'KeyboardAvoidingView');
  assert.equal(tree.props.behavior,'height');
  scroll.props.ref.current={scrollTo:options=>calls.push(options.y)};
  const form = scroll.props.children.find(child=>child?.props?.onLayout);
  form.props.onLayout({nativeEvent:{layout:{y:320}}});
  const cleanups = effects.map(effect=>effect());
  scroll.props.onLayout();
  assert.equal(calls.length,0,'ordinary layout must not move the search form');
  listeners.get('keyboardDidShow')();
  assert.equal(calls.at(-1),320,'both search modes reveal their actual form position');
  form.props.onLayout({nativeEvent:{layout:{y:490}}});
  scroll.props.onLayout();
  assert.equal(calls.at(-1),490,'keyboard resize or large font relayout uses the new form position');
  listeners.get('keyboardDidHide')();
  const count = calls.length;
  scroll.props.onLayout();
  assert.equal(calls.length,count,'closing keyboard must not force another scroll');
  cleanups.forEach(cleanup=>cleanup?.());
  assert.deepEqual(removed.sort(),['keyboardDidHide','keyboardDidShow']);
}
console.log('PASS search keyboard: national ID and plate forms reveal on show/resize and remove listeners');
