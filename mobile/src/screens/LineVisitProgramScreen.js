import React,{useEffect,useRef,useState} from 'react';
import { View, ScrollView, StyleSheet, Alert, RefreshControl } from 'react-native';
import { Text, TextInput, TouchableOpacity } from '../components/AppText';
import Image from '../components/CachedImage';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {request} from '../api';
import {useAuth} from '../auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {getFastPosition} from '../location';
import { ImagePicker, launchCamera, requestCameraAccess } from '../cameraLock';
import {compressToDataUri} from '../img';
import {C,FONT} from '../theme';
import {faNum} from '../num';
import ActivityIndicator from '../components/PulseLoadingIndicator';

export function validVisitCoordinates(coords){
 if(!coords)return false;
 const values=[coords.latitude,coords.longitude,coords.accuracy];
 if(values.some(value=>value==null||value===''||!Number.isFinite(Number(value))))return false;
 return Math.abs(Number(coords.latitude))<=90&&Math.abs(Number(coords.longitude))<=180&&Number(coords.accuracy)>=0&&Number(coords.accuracy)<=150;
}

export default function LineVisitProgramScreen(){
 const {user}=useAuth();
 const cacheKey=user?.id?`@khatyar:visit-program:reference:v1:${user.id}`:null;
 const loadSequence=useRef(0);
 const operationInFlight=useRef(false);
 const [offlineSnapshot,setOfflineSnapshot]=useState(false);
 const scrollRef=useRef(null);
 const [data,setData]=useState(null),[selected,setSelected]=useState(null),[actual,setActual]=useState(''),[note,setNote]=useState(''),[photo,setPhoto]=useState(null),[busy,setBusy]=useState(false),[refreshing,setRefreshing]=useState(false),[loadError,setLoadError]=useState(''),[filter,setFilter]=useState('all');
 const load=async()=>{
  const sequence=++loadSequence.current;
  try{
   const d=await request('/operations/visit-program',{noStore:true,queueIfOffline:false,timeoutMs:12000});
   if(!Array.isArray(d?.lines))throw new Error('پاسخ برنامه بازدید معتبر نیست.');
   if(sequence!==loadSequence.current)return;
   if(d?.warning)Alert.alert('هشدار',d.warning);
   setData(d);setOfflineSnapshot(false);setLoadError('');
   if(cacheKey)AsyncStorage.setItem(cacheKey,JSON.stringify({data:d,saved_at:Date.now()})).catch(()=>{});
  }catch(e){
   if(sequence!==loadSequence.current)return;
   try{
    const raw=cacheKey?await AsyncStorage.getItem(cacheKey):null;
    const cached=raw?JSON.parse(raw):null;
    if(sequence!==loadSequence.current)return;
    if(Array.isArray(cached?.data?.lines)&&Date.now()-Number(cached.saved_at||0)<7*86400000){
     setData(cached.data);setOfflineSnapshot(true);
     setLoadError('برنامه بازدید از اطلاعات ذخیره‌شده نمایش داده می‌شود. شروع و پایان رسمی بازدید نیازمند تأیید آنلاین سرور است.');
    }else{
     setLoadError(e?.message||'دریافت برنامه بازدید ناموفق بود');
    }
   }catch(_){setLoadError(e?.message||'دریافت برنامه بازدید ناموفق بود');}
  }
 };
 useEffect(()=>{
  setData(null);setSelected(null);setOfflineSnapshot(false);
  load();
  return()=>{loadSequence.current++};
 },[cacheKey]);
 const refresh=async()=>{setRefreshing(true);await load();setRefreshing(false)};
 const choose=l=>{setSelected(l);setActual(String(l.present_count||0));setPhoto(null);setNote('');scrollRef.current?.scrollTo({y:0,animated:true});};
 const camera=async()=>{try{const p=await requestCameraAccess();if(!p.granted)return Alert.alert('توجه','دسترسی دوربین لازم است');const r=await launchCamera({quality:1});if(!r.canceled&&r.assets?.[0]?.uri)setPhoto(await compressToDataUri(r.assets[0].uri));}catch(e){Alert.alert('خطای دوربین',e?.message||'ثبت تصویر انجام نشد.');}};
 const pos=async()=>{const p=await getFastPosition({maxAgeMs:5000,timeoutMs:18000,highAccuracy:true});if(!p?.coords)throw new Error('موقعیت مکانی دریافت نشد');if(!validVisitCoordinates(p.coords))throw new Error('دقت موقعیت کافی نیست؛ چند لحظه در فضای باز منتظر بمانید.');return p.coords;};
 const start=async()=>{
  if(!selected||operationInFlight.current)return;
  if(offlineSnapshot)return Alert.alert('نیازمند اتصال', 'شروع بازدید مأموریتی باید توسط سرور و با کنترل موقعیت تأیید شود؛ اطلاعات قدیمی برای شروع معتبر نیست.');
  operationInFlight.current=true;setBusy(true);try{const c=await pos();const r=await request('/mission-visits/start',{method:'POST',queueIfOffline:false,body:{line_id:selected.line.id,lat:c.latitude,lng:c.longitude,accuracy:c.accuracy,provider:'gps',photo_data:photo}});Alert.alert('شروع شد',r.already_started?'بازدید قبلاً شروع شده بود.':'زمان و موقعیت شروع بازدید ثبت شد.');setSelected(null);await load();}catch(e){Alert.alert('خطا',e.message||'شروع بازدید ناموفق بود')}finally{operationInFlight.current=false;setBusy(false)}};
 const finish=async()=>{
  if(!selected?.today_visit?.id||operationInFlight.current)return;
  if(offlineSnapshot)return Alert.alert('نیازمند اتصال', 'برای جلوگیری از ثبت ناقص و اختلاف شمارش، تأیید پایان بازدید مأموریتی باید آنلاین انجام شود. عکس و گزارش را تا اتصال حفظ کنید.');if(!photo)return Alert.alert('عکس الزامی است','تصویر پایان بازدید باید مستقیم از دوربین ثبت شود.');if(!note.trim())return Alert.alert('گزارش الزامی است','شرح بازدید را ثبت کنید.');const count=Number(actual);if(!Number.isSafeInteger(count)||count<0)return Alert.alert('تعداد نامعتبر','تعداد واقعی خودروها باید عدد صحیح صفر یا بیشتر باشد.');operationInFlight.current=true;setBusy(true);try{const c=await pos();const r=await request('/mission-visits/finish',{method:'POST',queueIfOffline:false,body:{session_id:selected.today_visit.id,actual_present_count:count,report_text:note.trim(),photo_data:photo,lat:c.latitude,lng:c.longitude,accuracy:c.accuracy,provider:'gps'}});Alert.alert(r.validated?'پوشش معتبر ثبت شد':'بازدید ثبت شد',`اعتبار پوشش: ${faNum(Math.round(r.validation_percent||0))}٪\nچک‌لیست این بازدید: ${faNum(r.snapshot?.checked_count||0)}\nاختلاف شمارش: ${faNum(r.difference||0)}`);setSelected(null);await load();}catch(e){Alert.alert('خطا',e.message||'پایان بازدید ناموفق بود')}finally{operationInFlight.current=false;setBusy(false)}};
 if(!data&&!loadError)return <View style={s.center}><ActivityIndicator color={C.brand}/></View>;
 if(!data&&loadError)return <View style={s.center}><View style={s.errorCard}><Text style={s.error}>{loadError}</Text><TouchableOpacity accessibilityRole="button" onPress={load} style={s.retry}><Text style={s.retryText}>تلاش مجدد</Text></TouchableOpacity></View></View>;
 const summary=data.summary||{};
 const statusKey=x=>x.today_visit?.validated?'validated':x.today_visit?.status==='in_progress'?'in_progress':x.today_visit?'recorded':'not_started';
 const shownLines=(data.lines||[]).filter(x=>filter==='all'||statusKey(x)===filter);
 const filters=[['all','همه'],['validated','پوشش معتبر'],['in_progress','در حال بازدید'],['not_started','بازدید نشده'],['recorded','ثبت‌شده']];
 return <ScrollView ref={scrollRef} persistentScrollbar={true} style={[s.page,polish.page]} contentContainerStyle={{padding:14,paddingBottom:40}} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh}/> }>
  <View style={[s.mode,polish.hero]}><View style={polish.heroIcon}><MaterialCommunityIcons name="map-marker-path" size={28} color="#f5d99c"/><Text style={[s.modeT,polish.heroTitle]}>برنامه بازدید و پوشش خط</Text></View><Text style={s.modeT}>نوع فعالیت: {modeTitle(data.mode)}</Text><Text style={s.modeS}>پوشش معتبر امروز: {faNum(summary.validated_lines||0)} از {faNum(data.lines?.length||0)} خط</Text></View>
  {offlineSnapshot&&<View style={s.offlineBanner}><MaterialCommunityIcons name="cloud-off-outline" size={20} color="#805b12"/><Text style={s.offlineBannerText}>حالت مشاهده آفلاین؛ برنامه و شمارش‌ها ممکن است قدیمی باشند. برای ثبت شروع یا پایان بازدید به اتصال سرور نیاز است.</Text></View>}
  <Text style={s.h}>برنامه بازدید و پوشش خطوط امروز</Text>{loadError&&<View style={s.errorCard}><Text style={s.error}>{loadError}</Text><TouchableOpacity accessibilityRole="button" onPress={load} style={s.retry}><Text style={s.retryText}>تلاش مجدد</Text></TouchableOpacity></View>}{!(data.lines||[]).length&&!loadError&&<Text style={s.empty}>هیچ خطی به حساب شما تخصیص داده نشده است.</Text>}
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={polish.filters}>{filters.map(([key,title])=><TouchableOpacity key={key} accessibilityRole="tab" accessibilityState={{selected:filter===key}} style={[polish.filter,filter===key&&polish.filterOn]} onPress={()=>setFilter(key)}><Text style={[polish.filterText,filter===key&&polish.filterTextOn]}>{title}</Text></TouchableOpacity>)}</ScrollView>
  {selected&&<View style={[s.form,polish.form]}><View style={s.selectedHead}><Text style={s.h}>خط {selected.line.code}</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel="بستن فرم خط انتخاب‌شده" onPress={()=>setSelected(null)} style={s.closeBtn}><MaterialCommunityIcons name="close" size={22} color={C.ink}/></TouchableOpacity></View>{!selected.today_visit||selected.today_visit.status!=='in_progress'?<>
    <Text style={s.help}>برای شروع، در محدوده خط حضور داشته باشید. زمان و GPS ثبت می‌شود.</Text><TouchableOpacity accessibilityRole="button" disabled={busy} style={s.start} onPress={start}><Text style={s.btnT}>{busy?'در حال ثبت…':'شروع بازدید خط'}</Text></TouchableOpacity>
  </>:<>
    <Text style={s.help}>بازدید فعال است. پس از انجام عملیات، شمارش واقعی، گزارش و تصویر مستقیم را ثبت کنید.</Text><Text style={s.label}>تعداد واقعی خودروهای حاضر</Text><TextInput accessibilityLabel="تعداد واقعی خودروهای حاضر" keyboardType="number-pad" style={s.input} value={actual} onChangeText={setActual}/><Text style={s.compare}>حاضر ثبت‌شده سامانه: {faNum(selected.present_count||0)}</Text><Text style={s.label}>گزارش پایان بازدید</Text><TextInput accessibilityLabel="گزارش پایان بازدید" multiline style={[s.input,{minHeight:90,textAlignVertical:'top'}]} value={note} onChangeText={setNote} placeholder="شرح وضعیت خط، اقدامات انجام‌شده و مغایرت‌ها"/><TouchableOpacity accessibilityRole="button" disabled={busy} style={s.photoBtn} onPress={camera}><MaterialCommunityIcons name="camera-outline" size={20} color="#fff"/><Text style={s.btnT}>{photo?'تعویض تصویر دوربین':'ثبت مستقیم تصویر پایان بازدید'}</Text></TouchableOpacity>{photo&&<Image source={{uri:photo}} accessibilityLabel="تصویر پایان بازدید" style={s.photo}/>}<TouchableOpacity accessibilityRole="button" disabled={busy} style={[s.submit,busy&&{opacity:.6}]} onPress={finish}><Text style={s.btnT}>{busy?'در حال ثبت…':'پایان بازدید و اعتبارسنجی پوشش'}</Text></TouchableOpacity>
  </>}</View>}
  {shownLines.length===0&&(data.lines||[]).length>0&&<Text style={s.empty}>خطی با این وضعیت یافت نشد.</Text>}
  {shownLines.map(x=>{const l=x.line||{},v=x.today_visit;const status=v?.status==='in_progress'?'در حال بازدید':v?.validated?'پوشش معتبر':v?'بازدید ثبت‌شده':'بازدید نشده';return <TouchableOpacity accessibilityRole="button" accessibilityState={{selected:selected?.line?.id===l.id}} accessibilityLabel={`بازدید خط ${l.code}، ${status}`} key={l.id} style={[s.card,polish.card,selected?.line?.id===l.id&&s.sel]} onPress={()=>choose(x)}>
    <View style={s.row}><Text style={s.title}>خط {l.code}</Text><Text style={v?.validated?s.done:v?.status==='in_progress'?s.progress:s.wait}>{status}</Text></View>
    <Text style={s.sub}>{l.origin||''}{l.destination?` ← ${l.destination}`:''}</Text>
    <View style={s.stats}><Stat n={x.total_vehicles} t="کل خودرو"/><Stat n={x.present_count} t="حاضر امروز"/><Stat n={x.checked_count} t="چک‌لیست"/><Stat n={x.notice_count} t="تذکر"/><Stat n={x.expired_present_count} t="اعتبار منقضی"/><Stat n={x.coverage_percent} t="٪ پوشش"/></View>
  </TouchableOpacity>})}
 </ScrollView>;
}
const Stat=({n,t})=><View style={s.stat}><Text style={s.num}>{faNum(Number(n||0))}</Text><Text style={s.st}>{t}</Text></View>;
const modeTitle=m=>({resident_inspector:'بازرس مقیم',vehicle_patrol:'بازرس گشت خودرویی',motor_patrol:'گشت موتوری',line_supervisor:'ناظر خط',administrative_visit:'سرکشی نیروی اداری',chief_inspector:'سربازرس'}[m]||'بازدید میدانی');
const polish=StyleSheet.create({page:{backgroundColor:'#f3f8f6'},hero:{backgroundColor:'#075f51',borderRadius:16,padding:16,elevation:3,marginBottom:8},heroIcon:{flexDirection:'row-reverse',alignItems:'center',gap:10,marginBottom:12},heroTitle:{fontSize:19,flex:1},form:{borderRadius:20,borderColor:'#bfddcf',elevation:2,padding:17},card:{borderRadius:20,borderColor:'#d9e9e0',elevation:1,padding:17},filters:{flexDirection:'row-reverse',gap:8,paddingVertical:5,paddingBottom:13},filter:{paddingHorizontal:14,minHeight:44,borderRadius:13,backgroundColor:'#fff',borderWidth:1,borderColor:'#dceae2',justifyContent:'center'},filterOn:{backgroundColor:'#075f51',borderColor:'#075f51'},filterText:{fontFamily:FONT.bold,fontSize:12,color:C.ink},filterTextOn:{color:'#fff'}});
const s=StyleSheet.create({offlineBanner:{flexDirection:'row-reverse',alignItems:'center',gap:8,backgroundColor:'#fff3d6',borderRadius:12,padding:12,marginBottom:10},offlineBannerText:{flex:1,textAlign:'right',color:'#805b12',fontFamily:FONT.regular,fontSize:12},page:{backgroundColor:C.paper},center:{flex:1,alignItems:'center',justifyContent:'center',backgroundColor:C.paper},errorCard:{backgroundColor:'#fff1f1',borderWidth:1,borderColor:'#f3b8c0',borderRadius:14,padding:14,margin:16},retry:{alignSelf:'flex-end',minHeight:48,justifyContent:'center',paddingHorizontal:14},retryText:{fontFamily:FONT.bold,color:C.brand},mode:{backgroundColor:'#173d69',padding:12,borderRadius:12},modeT:{color:'#fff',fontFamily:FONT.bold,textAlign:'right'},modeS:{color:'#dce8f4',fontFamily:FONT.regular,textAlign:'right',marginTop:5},h:{fontFamily:FONT.bold,color:C.ink,fontSize:16,textAlign:'right',marginVertical:12},card:{backgroundColor:'#fff',borderWidth:1,borderColor:C.line,borderRadius:18,padding:15,marginBottom:10,minHeight:48},sel:{borderColor:C.brand,borderWidth:2},row:{flexDirection:'row-reverse',justifyContent:'space-between'},title:{fontFamily:FONT.bold,color:C.ink,fontSize:15},sub:{fontFamily:FONT.regular,color:C.muted,textAlign:'right',marginTop:4},done:{fontFamily:FONT.bold,color:'#16875c'},progress:{fontFamily:FONT.bold,color:'#b36a00'},wait:{fontFamily:FONT.bold,color:'#d33'},stats:{flexDirection:'row-reverse',flexWrap:'wrap',gap:7,marginTop:10},stat:{backgroundColor:'#f5f7fa',borderRadius:9,padding:7,minWidth:'30%',alignItems:'center'},num:{fontFamily:FONT.bold,color:C.ink},st:{fontFamily:FONT.regular,color:C.muted,fontSize:10},form:{backgroundColor:'#fff',borderRadius:15,padding:14,borderWidth:1,borderColor:C.line,marginBottom:14},selectedHead:{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between'},closeBtn:{minWidth:48,minHeight:48,alignItems:'center',justifyContent:'center'},help:{fontFamily:FONT.regular,color:C.muted,textAlign:'right',lineHeight:22},label:{fontFamily:FONT.bold,color:C.ink,textAlign:'right',marginTop:9,marginBottom:6},input:{borderWidth:1,borderColor:C.line,borderRadius:11,padding:11,minHeight:48,fontFamily:FONT.regular,textAlign:'right',color:C.ink},compare:{fontFamily:FONT.regular,color:C.muted,textAlign:'right',marginTop:6},photoBtn:{backgroundColor:'#315f8c',padding:13,borderRadius:12,alignItems:'center',justifyContent:'center',flexDirection:'row-reverse',gap:8,minHeight:48,marginTop:12},start:{backgroundColor:'#1f7a55',padding:14,borderRadius:12,alignItems:'center',minHeight:48,marginTop:12},submit:{backgroundColor:C.brand,padding:14,borderRadius:12,alignItems:'center',minHeight:48,marginTop:12},btnT:{color:'#fff',fontFamily:FONT.bold},photo:{width:'100%',height:180,borderRadius:12,marginTop:9},error:{fontFamily:FONT.regular,color:'#b00020',textAlign:'right',backgroundColor:'#fdecec',padding:10,borderRadius:10},empty:{fontFamily:FONT.regular,color:C.muted,textAlign:'center',padding:20}});
