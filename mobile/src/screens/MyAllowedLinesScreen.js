import {request} from '../api';
import React,{useEffect,useLayoutEffect,useState,useRef,useMemo} from 'react';
import { Alert, ScrollView, View, StyleSheet, Modal } from 'react-native';
import { Text, TouchableOpacity } from '../components/AppText';
import {WebView} from 'react-native-webview';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {useAuth} from '../auth';
import {readAllowedLines,refreshAllowedLines} from '../allowedLinesCache';
import {faNum} from '../num';
import {C,FONT} from '../theme';
import DetailPageHeader from '../components/DetailPageHeader';
import TaxiPlate,{parseTaxiPlate} from '../components/TaxiPlate';


function allowedLinesMapHtml(lines){
 const groups=(lines||[]).flatMap(line=>(line.geofences||[]).map(g=>{
  let poly=g.polygon;if(typeof poly==='string'){try{poly=JSON.parse(poly)}catch{poly=[]}}
  return {id:line.id,code:String(line.code||line.id),type:g.type,lat:Number(g.center_lat),lng:Number(g.center_lng),radius:Number(g.radius_m||150),poly:Array.isArray(poly)?poly:[]};
 })).filter(g=>(g.type==='circle'&&Number.isFinite(g.lat)&&Number.isFinite(g.lng))||(g.type==='polygon'&&g.poly.length>=3));
 const safe=JSON.stringify(groups).replace(/</g,'\\u003c');
 return `<!doctype html><html lang="fa" dir="rtl"><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><style>*{box-sizing:border-box}body{margin:0;background:#e9f1ef;font-family:Tahoma}#map{position:absolute;inset:0;overflow:hidden;touch-action:none}#tiles img{position:absolute;width:256px;height:256px}svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}svg>*{cursor:pointer;stroke:#087b60;stroke-width:3;fill:rgba(18,171,125,.20)}.ctl{position:absolute;left:10px;top:10px;display:grid;gap:7px;z-index:5}button{background:white;border:1px solid #a7c6ba;border-radius:11px;width:43px;height:43px;font-size:23px;color:#075d4b}#note{position:absolute;bottom:9px;right:9px;background:#ffffffdd;padding:8px;border-radius:9px;font-size:11px}</style></head><body><div id="map"><div id="tiles"></div><svg id="shapes"></svg><div class="ctl"><button onclick="zoomBy(1)">+</button><button onclick="zoomBy(-1)">−</button><button onclick="fit()">⌖</button></div><div id="note">محدوده‌های مجاز • مشهد</div></div><script>
const lines=${safe};let z=12,lat=36.2972,lng=59.6067;const tile=document.getElementById('tiles'),svg=document.getElementById('shapes');
function tx(x){return(x+180)/360*Math.pow(2,z)}function ty(y){let s=Math.sin(y*Math.PI/180);return(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*Math.pow(2,z)}
function pt(y,x){return [innerWidth/2+(tx(x)-tx(lng))*256,innerHeight/2+(ty(y)-ty(lat))*256]}
function render(){tile.innerHTML='';svg.innerHTML='';let cx=tx(lng),cy=ty(lat),nx=Math.ceil(innerWidth/512)+2,ny=Math.ceil(innerHeight/512)+2;for(let dx=-nx;dx<=nx;dx++)for(let dy=-ny;dy<=ny;dy++){let x=Math.floor(cx)+dx,y=Math.floor(cy)+dy,img=document.createElement('img');img.src='https://a.tile.openstreetmap.org/'+z+'/'+x+'/'+y+'.png';img.style.left=(innerWidth/2+(x-cx)*256)+'px';img.style.top=(innerHeight/2+(y-cy)*256)+'px';img.onerror=()=>{img.style.background='#d5e4df'};tile.appendChild(img)}
lines.forEach(g=>{let shape;if(g.type==='circle'){let [x,y]=pt(g.lat,g.lng);shape=document.createElementNS('http://www.w3.org/2000/svg','circle');shape.setAttribute('cx',x);shape.setAttribute('cy',y);shape.setAttribute('r',Math.max(5,g.radius/(156543*Math.cos(g.lat*Math.PI/180)/Math.pow(2,z))))}else{shape=document.createElementNS('http://www.w3.org/2000/svg','polygon');shape.setAttribute('points',g.poly.map(p=>pt(+p[0],+p[1]).join(',')).join(' '))}shape.addEventListener('click',()=>{document.getElementById('note').textContent='خط '+g.code;window.ReactNativeWebView?.postMessage(JSON.stringify({id:g.id}))});svg.appendChild(shape)})}
function zoomBy(v){z=Math.max(10,Math.min(18,z+v));render()}
function fit(){let pts=[];lines.forEach(g=>{if(g.type==='circle'){let d=g.radius/111320;pts.push([g.lat-d,g.lng-d/0.8],[g.lat+d,g.lng+d/0.8])}else g.poly.forEach(p=>pts.push([+p[0],+p[1]]))});if(!pts.length){render();return}let minY=Math.min(...pts.map(p=>p[0])),maxY=Math.max(...pts.map(p=>p[0])),minX=Math.min(...pts.map(p=>p[1])),maxX=Math.max(...pts.map(p=>p[1]));lat=(minY+maxY)/2;lng=(minX+maxX)/2;for(let i=17;i>=10;i--){z=i;if((tx(maxX)-tx(minX))*256<innerWidth*.8&&(ty(minY)-ty(maxY))*256<innerHeight*.75)break}render()}
let start=null;document.getElementById('map').addEventListener('touchstart',e=>{if(e.touches.length===1)start={x:e.touches[0].clientX,y:e.touches[0].clientY,lat,lng}},{passive:true});document.getElementById('map').addEventListener('touchmove',e=>{if(!start||e.touches.length!==1)return;let dy=(e.touches[0].clientY-start.y)/256,dx=(e.touches[0].clientX-start.x)/256,lon=tx(start.lng)-dx,yy=ty(start.lat)-dy;lng=lon/Math.pow(2,z)*360-180;lat=Math.atan(Math.sinh(Math.PI*(1-2*yy/Math.pow(2,z))))*180/Math.PI;render()},{passive:true});document.getElementById('map').addEventListener('touchend',()=>{start=null});fit();
</script></body></html>`;
}

const lineStatus=value=>({active:'فعال',inactive:'غیرفعال',disabled:'غیرفعال',open:'فعال',closed:'بسته',1:'فعال',0:'غیرفعال'}[String(value??'').toLowerCase()]||null);

export default function MyAllowedLinesScreen({navigation}){
  useLayoutEffect(()=>{navigation.setOptions({headerShown:false});},[navigation]);
  const{user}=useAuth();
  const [members,setMembers]=useState(null),[memberRows,setMemberRows]=useState([]),[memberBusy,setMemberBusy]=useState(false),[memberError,setMemberError]=useState(''),[memberMore,setMemberMore]=useState(false);
  const memberEpoch=useRef(0),lineEpoch=useRef(0);
  useEffect(()=>()=>{memberEpoch.current++;},[]);
  const closeMembers=()=>{memberEpoch.current++;setMembers(null);};
  const openingDriverRef=useRef(false);
  const openDriver=async row=>{
    const isFleet=members?.kind==='fleet';
    const driverId=row?.driver_id||(!isFleet?row?.id:null);
    const nationalId=String(row?.national_id||'').trim();
    const query=driverId?'driver_id='+encodeURIComponent(driverId):nationalId?'national_id='+encodeURIComponent(nationalId):null;
    if(!query){Alert.alert('اطلاعات تاکسیران','شناسه راننده برای این مورد ثبت نشده است.');return;}
    if(openingDriverRef.current)return;
    const openingKey=String(row?.driver_id||row?.id||row?.plate||nationalId);
    openingDriverRef.current=true;setOpeningDriver(openingKey);
    const epoch=memberEpoch.current;
    try{
      const result=await request('/search?'+query,{noStore:true});
      if(epoch!==memberEpoch.current)return;
      if(result?.type!=='driver'||!result.driver)throw new Error('اطلاعات تاکسیران یافت نشد.');
      closeMembers();
      navigation.navigate('Driver',{driver:result.driver,vehicle:result.vehicle||{},warnings:Array.isArray(result.warnings)?result.warnings:[],temp_lines:Array.isArray(result.temp_lines)?result.temp_lines:[]});
    }catch(error){if(epoch===memberEpoch.current)Alert.alert('دریافت اطلاعات ناموفق بود',error?.message||'اطلاعات تاکسیران دریافت نشد.');}
    finally{openingDriverRef.current=false;setOpeningDriver(null);}
  };
  const openMembers=async(line,kind,label,page=1)=>{
    const epoch=++memberEpoch.current;
    setMembers({line,kind,label,page});setMemberBusy(true);setMemberError('');setMemberRows([]);setMemberMore(false);
    try{const result=await request('/my/lines/'+encodeURIComponent(line.id)+'/members?kind='+kind+'&page='+page,{noStore:true});
      if(epoch!==memberEpoch.current)return;
      if(!Array.isArray(result?.items))throw Error('پاسخ فهرست معتبر نیست.');
      setMemberRows(result.items);setMemberMore(result.has_more===true);
    }catch(error){if(epoch===memberEpoch.current)setMemberError(error.message||'دریافت فهرست ناموفق بود.');}
    finally{if(epoch===memberEpoch.current)setMemberBusy(false);}
  };

  const[lines,setLines]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState(false);
  const[tab,setTab]=useState('map'),[geo,setGeo]=useState([]),[selected,setSelected]=useState(null);
  const[openingDriver,setOpeningDriver]=useState(null);
  const readGeofences=async(isCurrent=()=>true)=>{try{const raw=await AsyncStorage.getItem('presence_line_metadata_v1');const saved=raw?JSON.parse(raw):null;if(isCurrent()&&Number(saved?.user_id)===Number(user?.id)&&Array.isArray(saved?.lines))setGeo(saved.lines);}catch{}};
  const refresh=async()=>{
    const epoch=++lineEpoch.current,isCurrent=()=>epoch===lineEpoch.current;
    setLoading(true);
    try{const rows=await refreshAllowedLines(user?.id,{force:true});if(!isCurrent())return;setLines(rows);setError(false);await readGeofences(isCurrent);}
    catch(_){if(isCurrent())setError(true);}
    finally{if(isCurrent())setLoading(false);}
  };
  useEffect(()=>{
    let active=true;const epoch=++lineEpoch.current,isCurrent=()=>active&&epoch===lineEpoch.current;
    setLines(null);setGeo([]);setSelected(null);closeMembers();setError(false);setLoading(true);
    (async()=>{
      await readGeofences(isCurrent);if(!isCurrent())return;
      const cached=await readAllowedLines(user?.id);if(!isCurrent())return;
      if(cached!==null){setLines(cached);setLoading(false);}
      try{const rows=await refreshAllowedLines(user?.id);if(isCurrent()){setLines(rows);setError(false);}}
      catch(_){if(isCurrent())setError(true);}finally{if(isCurrent())setLoading(false);}
    })().catch(()=>{if(isCurrent()){setError(true);setLoading(false);}});
    return()=>{active=false;lineEpoch.current++;memberEpoch.current++;};
  },[user?.id]);
  const mapSource=useMemo(()=>({html:allowedLinesMapHtml(geo.filter(x=>(lines||[]).some(l=>Number(l.id)===Number(x.id))))}),[geo,lines]);
  return <ScrollView style={s.page} contentContainerStyle={s.content}>
    <DetailPageHeader title="خطوط مجاز شما" navigation={navigation}/>
    <View style={s.head}><MaterialCommunityIcons name="routes" size={30} color="#e3fff1"/><View style={{flex:1}}><Text style={s.title}>خطوط مجاز شما</Text><Text style={[s.hint,{color:'#d8f5e9'}]}>خطوط اختصاص‌یافته به حساب کاربری شما و آمار هر خط</Text></View></View>
    <View style={s.tabs}><TouchableOpacity accessibilityRole="tab" accessibilityState={{selected:tab==='map'}} style={[s.tab,tab==='map'&&s.tabOn]} onPress={()=>setTab('map')}><Text style={[s.tabText,tab==='map'&&s.tabTextOn]}>نقشه خطوط</Text></TouchableOpacity><TouchableOpacity accessibilityRole="tab" accessibilityState={{selected:tab==='lines'}} style={[s.tab,tab==='lines'&&s.tabOn]} onPress={()=>setTab('lines')}><Text style={[s.tabText,tab==='lines'&&s.tabTextOn]}>خطوط</Text></TouchableOpacity></View>
    {lines!==null&&<View style={s.countBar}><Text style={s.countBarTitle}>{faNum(lines.length)} خط مجاز</Text><Text style={s.hint}>{loading?'در حال به‌روزرسانی…':error?'اطلاعات ذخیره‌شده':'اطلاعات به‌روز'}</Text></View>}
    {error&&<View style={s.notice}><MaterialCommunityIcons name="wifi-off" size={22} color="#a65e00"/><View style={{flex:1}}><Text style={s.noticeText}>{lines!==null?'اتصال به سرور برقرار نشد؛ آخرین اطلاعات ذخیره‌شده نمایش داده می‌شود.':'دریافت خطوط مجاز ممکن نشد. اتصال اینترنت را بررسی کنید.'}</Text><TouchableOpacity accessibilityRole="button" onPress={refresh} disabled={loading} style={s.retry}><Text style={s.retryText}>{loading?'در حال دریافت…':'تلاش دوباره'}</Text></TouchableOpacity></View></View>}
    {lines===null&&!error?<Text style={s.hint}>در حال دریافت خطوط مجاز…</Text>:null}
    {tab==='map'&&lines?.length>0?<View style={s.card}><Text style={s.lineTitle}>نقشه خطوط مجاز شما</Text><Text style={s.hint}>برای مشاهده مشخصات هر خط، محدوده آن را لمس کنید. با + و − بزرگ‌نمایی را تغییر دهید.</Text><WebView originWhitelist={['*']} style={{height:410,marginTop:12,borderRadius:15,overflow:'hidden'}} source={mapSource} onMessage={e=>{try{const id=Number(JSON.parse(e.nativeEvent.data).id);setSelected(lines.find(x=>Number(x.id)===id)||null)}catch{}}}/>{selected?<View style={s.detail}><Text style={s.lineTitle}>خط {faNum(selected.code??selected.id)}</Text><Text style={s.route}>{selected.origin||'مبدأ نامشخص'} ← {selected.destination||'مقصد نامشخص'}</Text><Text style={s.hint}>ناوگان: {faNum(selected.fleet_count??'—')} • راننده اصلی: {faNum(selected.primary_driver_count??'—')} • راننده کمکی: {faNum(selected.helper_driver_count??'—')}</Text></View>:null}{!geo.some(x=>lines.some(l=>Number(l.id)===Number(x.id))&&Array.isArray(x.geofences)&&x.geofences.length)?<Text style={s.noticeText}>محدوده‌های خطوط در حافظه دستگاه موجود نیست. ابتدا صفحه «حضور من» را هنگام اتصال اینترنت باز کنید تا اطلاعات محدوده‌ها ذخیره شود.</Text>:null}</View>:null}
    {lines?.length===0?<View style={s.card}><Text style={s.hint}>هنوز خطی به حساب شما اختصاص داده نشده است.</Text></View>:null}
    {tab==='lines'&&lines?.map((line,index)=><View key={String(line.id||index)} style={s.card}><View style={s.lineHead}><View style={{flex:1}}><Text style={s.lineTitle}>خط {faNum(line.code??line.id)}</Text><Text style={s.route}>{line.origin||'مبدأ نامشخص'}{line.destination?' ← '+line.destination:''}</Text></View><MaterialCommunityIcons name="bus-multiple" size={28} color={C.brand}/></View>{lineStatus(line.status)&&<Text style={s.status}>{lineStatus(line.status)}</Text>}<View style={s.stats}>{[['ناوگان',line.fleet_count,'fleet'],['بهره‌برداران',line.primary_driver_count,'beneficiary'],['رانندگان کمکی',line.helper_driver_count,'helper']].map(([label,value,kind])=><TouchableOpacity key={label} style={s.stat} accessibilityRole="button" accessibilityLabel={'مشاهده '+label+' خط '+line.code} onPress={()=>openMembers(line,kind,label)}><Text style={s.count}>{value==null?'—':faNum(value)}</Text><Text style={s.hint}>{label}</Text></TouchableOpacity>)}</View></View>)}
    <Modal visible={!!members} transparent animationType="slide" onRequestClose={closeMembers}>
      <View style={{flex:1,justifyContent:'center',padding:20,backgroundColor:'rgba(0,0,0,.45)'}}><View style={{backgroundColor:'#fff',borderRadius:18,padding:18,maxHeight:'85%'}}>
        <Text style={s.lineTitle}>{members?.label} — خط {faNum(members?.line?.code||'')}</Text>
        <TouchableOpacity accessibilityRole="button" onPress={closeMembers} style={s.retry}><Text style={s.retryText}>بستن</Text></TouchableOpacity>
        <ScrollView>{memberBusy?<Text style={s.hint}>در حال دریافت…</Text>:memberError?<Text style={s.noticeText}>{memberError}</Text>:memberRows.length===0?<Text style={s.hint}>موردی ثبت نشده است.</Text>:memberRows.map(row=>{
          const isFleet=members?.kind==='fleet',name=[row.first_name,row.last_name].filter(Boolean).join(' ')||'راننده ثبت‌نشده',canOpen=!!(row.driver_id||(!isFleet&&row.id)),disabled=!canOpen||!!openingDriver;
          const openingKey=String(row.driver_id||row.id||row.plate||row.national_id||'');
          return <View key={row.id} style={s.memberCard}>
            <View style={s.memberCardHead}><View style={s.memberIcon}><MaterialCommunityIcons name={isFleet?'car-side':'account-tie-outline'} size={21} color={C.brand}/></View><View style={{flex:1}}>
              <Text style={s.memberRole}>{isFleet?'ناوگان خط':members?.kind==='beneficiary'?'بهره‌بردار':'رانندهٔ کمکی'}</Text>
              {isFleet?<Text style={s.memberName}>{row.model_name||'خودرو'}</Text>:<TouchableOpacity accessibilityRole="button" accessibilityLabel={'مشاهدهٔ اطلاعات '+name} disabled={disabled} onPress={()=>openDriver(row)}><Text style={[s.memberName,s.memberLink]}>{name}</Text></TouchableOpacity>}
            </View></View>
            {isFleet&&parseTaxiPlate(row.plate)?<TouchableOpacity accessibilityRole="button" accessibilityLabel={'مشاهدهٔ تاکسیران پلاک '+row.plate} disabled={disabled} onPress={()=>openDriver(row)} style={s.plateTap}><TaxiPlate plate={row.plate} compact/><Text style={s.profileHint}>{openingDriver===openingKey?'در حال دریافت اطلاعات…':canOpen?'برای مشاهدهٔ اطلاعات راننده، پلاک را لمس کنید':'برای این خودرو راننده‌ای در سامانه پیوند نشده است'}</Text></TouchableOpacity>:isFleet?<TouchableOpacity accessibilityRole="button" accessibilityLabel={'مشاهدهٔ تاکسیران پلاک '+(row.plate||'نامشخص')} disabled={disabled} onPress={()=>openDriver(row)} style={s.plateFallback}><MaterialCommunityIcons name="alert-circle-outline" size={18} color={C.slate}/><Text style={s.plateFallbackText}>{faNum(row.plate||'پلاک نامشخص')}</Text></TouchableOpacity>:<Text style={s.memberHint}>{canOpen?'برای مشاهدهٔ پرونده، نام راننده را لمس کنید':'شناسه راننده برای پیوند پرونده ثبت نشده است'}</Text>}
          </View>;
        })}</ScrollView>
        {members&&<View style={s.stats}><TouchableOpacity style={s.retry} disabled={memberBusy||members.page<=1} onPress={()=>openMembers(members.line,members.kind,members.label,members.page-1)}><Text style={s.retryText}>قبلی</Text></TouchableOpacity><TouchableOpacity style={s.retry} disabled={memberBusy||!memberMore} onPress={()=>openMembers(members.line,members.kind,members.label,members.page+1)}><Text style={s.retryText}>بعدی</Text></TouchableOpacity>{memberError&&<TouchableOpacity style={s.retry} onPress={()=>openMembers(members.line,members.kind,members.label,members.page)}><Text style={s.retryText}>تلاش مجدد</Text></TouchableOpacity>}</View>}
      </View></View>
    </Modal>
  </ScrollView>;
}
const s=StyleSheet.create({tabs:{flexDirection:'row-reverse',gap:8,marginBottom:14},tab:{flex:1,alignItems:'center',justifyContent:'center',padding:13,borderRadius:13,backgroundColor:'#fff',borderWidth:1,borderColor:'#bedfd4'},tabOn:{backgroundColor:C.brand},tabText:{fontFamily:FONT.bold,color:C.brand},tabTextOn:{color:'#fff'},detail:{marginTop:12,padding:12,backgroundColor:'#ecfaf4',borderRadius:12},memberCard:{marginTop:10,padding:12,backgroundColor:'#fff',borderRadius:14,borderWidth:1,borderColor:'#d8e9e2'},memberCardHead:{flexDirection:'row-reverse',alignItems:'center',gap:10},memberIcon:{width:39,height:39,borderRadius:12,backgroundColor:'#e7f6ef',alignItems:'center',justifyContent:'center'},memberRole:{fontFamily:FONT.regular,color:C.muted,fontSize:11,textAlign:'right'},memberName:{fontFamily:FONT.bold,color:C.ink,fontSize:14,textAlign:'right',marginTop:3},memberLink:{color:C.brand,textDecorationLine:'underline'},memberHint:{fontFamily:FONT.regular,color:C.muted,fontSize:11,textAlign:'right',marginTop:10},profileHint:{fontFamily:FONT.regular,color:C.brand,fontSize:10,textAlign:'center',marginTop:6},plateTap:{marginTop:11,alignItems:'center'},plateFallback:{marginTop:11,minHeight:44,borderRadius:10,backgroundColor:'#f6f8f7',alignItems:'center',justifyContent:'center',flexDirection:'row-reverse',gap:8,padding:8},plateFallbackText:{fontFamily:FONT.bold,color:C.slate},page:{flex:1,backgroundColor:'#edf8f5'},content:{padding:16,paddingBottom:48},head:{backgroundColor:'#075d4b',borderRadius:16,padding:16,flexDirection:'row-reverse',alignItems:'center',gap:12,marginTop:14,marginBottom:16,borderWidth:1,borderColor:'#1fba8c'},title:{fontFamily:FONT.bold,fontSize:19,color:'#fff',textAlign:'right'},hint:{fontFamily:FONT.regular,fontSize:13,color:C.muted,textAlign:'right',lineHeight:21},countBar:{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center',marginBottom:13,backgroundColor:'#def5eb',borderRadius:15,padding:13,borderWidth:1,borderColor:'#bde4d5'},countBarTitle:{fontFamily:FONT.bold,fontSize:14,color:C.ink},notice:{backgroundColor:'#fff8e8',borderRadius:14,padding:14,marginBottom:12,flexDirection:'row-reverse',gap:10},noticeText:{fontFamily:FONT.regular,color:C.ink,fontSize:12,textAlign:'right',lineHeight:21},retry:{alignSelf:'flex-end',minHeight:48,justifyContent:'center',paddingHorizontal:15},retryText:{fontFamily:FONT.bold,color:C.brand},card:{backgroundColor:'#fff',borderWidth:1,borderColor:'#bfe3d6',borderRadius:20,padding:16,marginBottom:13,elevation:3,shadowColor:'#0b624b',shadowOpacity:.08,shadowRadius:10},lineHead:{flexDirection:'row-reverse',alignItems:'center',gap:12},lineTitle:{fontFamily:FONT.bold,fontSize:17,color:C.brand,textAlign:'right'},route:{fontFamily:FONT.regular,fontSize:13,color:C.ink,textAlign:'right',marginTop:7},status:{fontFamily:FONT.bold,color:C.brand,backgroundColor:'#eaf6f0',borderRadius:99,alignSelf:'flex-start',overflow:'hidden',paddingHorizontal:12,paddingVertical:5,marginTop:10,fontSize:12},stats:{flexDirection:'row-reverse',gap:8,marginTop:14},stat:{flex:1,alignItems:'center',padding:10,borderRadius:13,backgroundColor:'#e9f8f1',borderWidth:1,borderColor:'#d1eddf'},count:{fontFamily:FONT.bold,fontSize:17,color:C.ink}});
