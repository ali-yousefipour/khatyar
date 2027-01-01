const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../src/screens/CheckInScreen.js'),'utf8');
const a=source.indexOf('function buildMapHtml('),b=source.indexOf('\nconst s = StyleSheet.create',a);assert(a>0&&b>a);
const builder={};vm.runInNewContext(source.slice(a,b)+'\nthis.build=buildMapHtml;',builder);
const html=builder.build({geofences:[{type:'circle',center_lat:36.3,center_lng:59.6,radius_m:150}]},null,{},{});
const script=html.match(/<script>([\s\S]*)<\/script>/)[1];
const listeners={},elements={},messages=[];let srcWrites=0;
function node(){
 const n={style:{},children:[],setAttribute(){},appendChild(c){this.children.push(c);c.parentNode=this;},removeChild(c){this.children=this.children.filter(x=>x!==c);},remove(){this.parentNode?.removeChild(this);}};
 let src='',inner='';Object.defineProperty(n,'src',{get:()=>src,set:v=>{srcWrites++;src=v;}});Object.defineProperty(n,'innerHTML',{get:()=>inner,set:v=>{inner=v;n.children=[];}});return n;
}
const context={window:{innerWidth:360,innerHeight:480,ReactNativeWebView:{postMessage:v=>messages.push(v)}},document:{getElementById:id=>elements[id]||(elements[id]=node()),createElement:()=>node(),createElementNS:()=>node(),addEventListener:(name,fn)=>listeners[name]=fn}};
vm.createContext(context);vm.runInContext(script,context);
context.window.khSetPosition({lat:36.31,lng:59.61,acc:30});assert.equal(context.cx,59.61,'first fix centers map');
context.window.khSetPosition({lat:36.32,lng:59.62,acc:10});assert.equal(context.cx,59.62,'better fix can follow before user interaction');
listeners.touchstart({touches:[{clientX:40,clientY:40}]});listeners.touchmove({touches:[{clientX:80,clientY:60}]});
context.changeZoom(1);const center=[context.cx,context.cy,context.zoom],tiles=context.tileEls,writes=srcWrites,requests=messages.length;
for(let i=0;i<30;i++)context.window.khSetPosition({lat:36.32+i/100000,lng:59.62+i/100000,acc:8});
assert.deepEqual([context.cx,context.cy,context.zoom],center,'GPS updates preserve manual pan and zoom');assert.equal(context.tileEls,tiles);assert.equal(srcWrites,writes,'marker updates do not reload image tiles');assert.equal(messages.length,requests,'marker updates do not request new tile grids');
const key=Object.keys(tiles)[0];context.window.khApplyTile(key,'file:///cached-tile.png');const cachedWrites=srcWrites;
for(let i=0;i<30;i++)context.window.khApplyTile(key,'file:///cached-tile.png');assert.equal(srcWrites,cachedWrites,'identical local cache refresh cannot reload images');
context.window.khApplyTile('15_0_0','file:///offscreen.png');assert.equal(context.LOCAL_TILES['15_0_0'],'file:///offscreen.png','retain offscreen prefetch for later panning');
const pos=context.POS;context.window.khSetPosition({lat:NaN,lng:59});assert.equal(context.POS,pos);
const failedKey=Object.keys(context.tileEls).find(k=>k!==key);context.window.khApplyTile(failedKey,null);
const beforeRetry=messages.length;context.window.khRefreshMap(null,false);assert(messages.length>beforeRetry,'manual refresh retries missing tile');
const afterRetry=messages.length;context.window.khRefreshMap(null,false);assert.equal(messages.length,afterRetry,'pending tiles are deduplicated');
const zoomBefore=context.zoom;context.window.khRefreshMap({lat:36.33,lng:59.63,acc:8},true);assert.equal(context.cx,59.63);assert.equal(context.cy,36.33);assert.equal(context.zoom,zoomBefore,'manual recenter preserves zoom');
const tileGrid=context.tileEls;context.window.khSetFences([{t:'c',lat:36.33,lng:59.63,r:100,c:'#000'}]);assert.equal(context.tileEls,tileGrid,'geometry refresh does not replace tile grid');
assert.match(source,/const mapSource=useMemo[^\n]+\[user\?\.id,mapRuntime\.provider,appCfg\.neshan_api_key,mapBootstrapKey\]/,'no GPS, connectivity or repeated geometry document rebuild');
const performStart=source.indexOf('  const performLoad = async'),performEnd=source.indexOf('  const load = (options)',performStart);
assert(performStart>0&&performEnd>performStart,'attendance load implementation exists');
const performLoad=source.slice(performStart,performEnd);
assert(performLoad.indexOf('if(refreshLocation){')<performLoad.indexOf("const savedConfig=await AsyncStorage.getItem(LOCAL_CONFIG_KEY)"),
  'initial map location starts before local and network attendance loading');
assert.match(performLoad,/getLastKnownPositionAsync[\s\S]*getGsmPosition[\s\S]*getAccuratePosition/,
  'the map gets a cached or network fix immediately and a precise GPS refinement later');
assert.match(source,/if\(!mapBootstrapPointRef\.current&&fallbackMapPoint\)mapBootstrapPointRef\.current=fallbackMapPoint/,'first authorized fence is latched as the initial center after configuration loads');
assert.doesNotMatch(source,/screenActive\?<WebView ref=\{mapWebRef\}/,'background transition retains map WebView');
const start=source.indexOf('  const onMapTileMessage=async event=>'),end=source.indexOf('  const availableMethods',start);assert(start>0&&end>start);
let resolve;const injected=[];const bridge={mapRuntime:{provider:'osm',offline:false},mapEpoch:{current:1},mapWebRef:{current:{injectJavaScript:s=>injected.push(s)}},resolveVisibleOsmTile:()=>new Promise(r=>resolve=r)};
vm.createContext(bridge);vm.runInContext(source.slice(start,end)+'\nthis.receive=onMapTileMessage;',bridge);
(async()=>{
 const event={nativeEvent:{data:JSON.stringify({kind:'kh_map_tile',z:15,x:100,y:100})}};
 const old=bridge.receive(event);bridge.mapEpoch.current++;resolve('file:///old.png');await old;assert.equal(injected.length,0,'old document tile completion ignored');
 const current=bridge.receive(event);resolve('file:///current.png');await current;assert.equal(injected.length,1);
 console.log('PASS actual map HTML/bridge: first/better fix, preserved pan/zoom, no GPS tile reload, idempotent cache, offscreen cache and stale document guard');
})().catch(e=>{console.error(e);process.exitCode=1;});
