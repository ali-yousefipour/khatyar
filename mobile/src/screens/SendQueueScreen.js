import { userQueueItems } from '../queuePresentation';
import React from 'react';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TouchableOpacity } from '../components/AppText';
import { C, FONT } from '../theme';
import { pending } from '../offline';
import { retryQueuedRequest, flushQueuedRequests } from '../api';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { faNum } from '../num';
import {useAuth} from '../auth';

function queueType(item){
  const p=String(item?.path||'').toLowerCase();
  if(/school-service|school.*inspection|inspection.*school/.test(p)) return 'school';
  if(p==='/attendance'||p==='/attendance/exit')return 'driverAttendance';
  if(/checkin|checkout|attendance|presence/.test(p)) return /driver|driver.*attendance|attendance.*driver/.test(p)?'driverAttendance':'attendance';
  if(/official-visits/.test(p)) return 'officialVisit';
  if(/complaints/.test(p)) return 'complaint';
  if(/mission-visits|visit-program/.test(p)) return 'fieldVisit';
  if(/checklist/.test(p)) return 'checklist';
  if(/report/.test(p)) return 'report';
  if(/notice|warning|tazkor|تذکر/.test(p)) return 'notice';
  return 'other';
}
function label(item){
  const p=String(item?.path||'').toLowerCase();
  if(/school-service|school.*inspection|inspection.*school/.test(p)) return 'بازدید / تذکر بازرسی سرویس مدارس';
  if(/\/driver-photos\//.test(p))return 'ثبت تصویر پرسنلی راننده';
  if(p==='/attendance')return 'ثبت حضور راننده';
  if(p==='/attendance/exit')return 'ثبت خروج راننده';
  if(p==='/my/checkin')return 'ثبت ورود کاربر';
  if(p==='/my/checkout')return 'ثبت خروج کاربر';
  if(p==='/my/presence-check')return 'صحت‌سنجی حضور';
  if(/checkin|checkout|attendance|presence/.test(p)) return /driver|driver.*attendance|attendance.*driver/.test(p)?'ثبت حضور رانندگان':'ثبت حضور کاربر';
  if(/official-visits/.test(p)) return 'حضور مسئولین در خط';
  if(/complaints/.test(p)) return 'ثبت و پیگیری شکایت';
  if(/mission-visits|visit-program/.test(p)) return 'بازدید میدانی خط';
  if(/checklist/.test(p)) return 'چک‌لیست';
  if(/report/.test(p)) return 'گزارشات';
  if(/notice|warning|tazkor|تذکر/.test(p)) return 'ثبت تذکر';
  return 'ارسال اطلاعات';
}
function deliveryLabel(item){
  switch(item?.delivery_status){
    case 'sending':return 'در حال ارسال';
    case 'needs_reconciliation':return 'نیازمند تطبیق با سرور';
    case 'needs_authorization':return 'نیازمند بررسی دسترسی';
    case 'rejected':return 'ردشده؛ نیازمند رسیدگی';
    case 'retryable':return 'خطای موقت؛ قابل تلاش مجدد';
    case 'manual_retry':return '۶ تلاش خودکار ناموفق؛ ارسال دستی لازم است';
    default:return 'در انتظار ارسال';
  }
}
function friendlyError(error){
  const value=String(error?.message||error||'');
  if(value.length<=500&&/^(?:زمان|شناسه|نوع درخواست|بازه|درخواست فوری|صحت‌سنجی|تصاویر|تصویر JPG|عکس|هر دو تصویر|در زمان صحت|تعداد صحت|سقف شش)/.test(value))return value;
  const status=Number(error?.status||error?.statusCode||value.match(/(?:HTTP|status|کد)\s*[:=]?\s*(\d{3})/i)?.[1]||0);
  if(status===401||/unauthorized|token.*expired|نشست.*منقضی/i.test(value))return 'نشست کاربری منقضی شده است؛ دوباره وارد شوید.';
  if(status===403||/forbidden|permission|دسترسی.*مجاز نیست/i.test(value))return 'مجوز ارسال این مورد وجود ندارد.';
  if(status===413||/too large|حجم.*مجاز/i.test(value))return 'حجم فایل بیش از حد مجاز است.';
  if(status===429||/rate limit|too many requests/i.test(value))return 'تعداد درخواست‌ها بیش از حد مجاز است؛ بعداً تلاش کنید.';
  if(status>=500||/server.*unavailable|service unavailable|سرور.*در دسترس نیست/i.test(value))return 'سرور موقتاً در دسترس نیست.';
  if(/timeout|timed out|زمان انتظار/i.test(value))return 'زمان انتظار پاسخ سرور پایان یافت.';
  if(/network|fetch failed|اتصال|ارتباط با سرور/i.test(value))return 'ارتباط با سرور برقرار نشد.';
  if(/json|invalid response|پاسخ.*معتبر/i.test(value))return 'پاسخ دریافتی از سرور معتبر نیست.';
  if(/missing.*file|file.*not found|asset.*missing|فایل.*یافت نشد/i.test(value))return 'فایل پیوست در گوشی یافت نشد.';
  if(status===409)return 'این درخواست نیازمند تطبیق با اطلاعات سرور است.';
  if(status===422)return 'اطلاعات ارسالی معتبر نیست؛ مورد را بررسی کنید.';
  return 'ارسال اطلاعات ناموفق بود؛ دوباره تلاش کنید یا با پشتیبانی تماس بگیرید.';
}
function detail(item){
  const b=item?.body||item?.fields||{};
  const id=String(b?.client_uuid||item?.client_uuid||'').match(/\d+$/)?.[0];
  return [label(item), id ? 'شناسه: '+faNum(id.slice(-8)) : '', item?.last_error ? 'آخرین خطا: '+friendlyError(item.last_error) : '', item?.owner_user_id ? '' : 'حساب ثبت‌کننده در صف قدیمی مشخص نیست'].filter(Boolean).join(' • ');
}
export default function SendQueueScreen(){
 const {user}=useAuth();
 const [items,setItems]=React.useState([]),[busy,setBusy]=React.useState(false),[retrying,setRetrying]=React.useState({});
 const [loading,setLoading]=React.useState(true),[error,setError]=React.useState('');
 const load=React.useCallback(async({silent=false}={})=>{if(!silent)setLoading(true);try{const q=await pending();setItems(userQueueItems(q,user?.id));setError('')}catch(e){setError(friendlyError(e))}finally{if(!silent)setLoading(false)}},[user?.id]);
 React.useEffect(()=>{load();const t=setInterval(()=>load({silent:true}),4000);return()=>clearInterval(t)},[load]);
 const retryOne=async id=>{if(retrying[id]||busy)return;setRetrying(x=>({...x,[id]:true}));try{await retryQueuedRequest(id);await load()}catch(e){Alert.alert('ارسال ناموفق',friendlyError(e))}finally{setRetrying(x=>({...x,[id]:false}))}};
 const confirmRetry=item=>{
   if(item.owner_user_id)return retryOne(item.client_uuid);
   Alert.alert('بررسی ثبت قدیمی','حساب ثبت‌کننده این مورد در نسخه قدیمی ذخیره نشده است. فقط اگر مطمئن هستید این ثبت متعلق به حساب فعلی شماست، ارسال دستی را تأیید کنید.',[
     {text:'انصراف',style:'cancel'},
     {text:'تأیید و ارسال',onPress:()=>retryOne(item.client_uuid)},
   ]);
 };
 const retryAll=async()=>{if(busy)return;setBusy(true);try{await flushQueuedRequests({force:true});await load()}catch(e){setError(friendlyError(e))}finally{setBusy(false)}};
 return <View style={s.page}>
  <View style={s.head}><View style={s.heroRow}><MaterialCommunityIcons name="cloud-sync-outline" size={28} color="#f4d99e"/><Text style={s.title}>صف ارسال</Text></View><Text style={s.sub}>{items.length?'موارد ارسال‌نشده منتظر ارسال هستند.':'صف ارسال خالی است.'}</Text></View>
  <View style={s.stats}>{[['در انتظار',items.length,'clock-outline'],['نیازمند بررسی',items.filter(x=>!!x.last_error||!x.owner_user_id).length,'alert-outline'],['آماده ارسال',items.filter(x=>!x.last_error&&!!x.owner_user_id).length,'check-circle-outline']].map(([label,n,icon])=><View key={label} style={s.stat}><MaterialCommunityIcons name={icon} size={21} color={C.brand}/><Text style={s.statNumber}>{faNum(n)}</Text><Text style={s.statLabel}>{label}</Text></View>)}</View>
  <View style={s.actions}><TouchableOpacity style={[s.primary,(busy||loading||!items.length)&&{opacity:.55}]} disabled={busy||loading||!items.length} onPress={retryAll}><Text style={s.primaryText}>{busy?'در حال ارسال…':'تلاش مجدد برای ارسال همه'}</Text></TouchableOpacity><TouchableOpacity style={s.refresh} disabled={loading} onPress={load}><Text style={s.refreshText}>{loading?'در حال دریافت…':'بروزرسانی'}</Text></TouchableOpacity></View>
  <ScrollView refreshControl={<RefreshControl refreshing={loading} onRefresh={load}/>} contentContainerStyle={s.list}>
   {error?<View style={s.errorBox}><Text style={s.errorText}>{error}</Text><TouchableOpacity onPress={load} style={s.retry}><Text style={s.retryText}>تلاش مجدد</Text></TouchableOpacity></View>:null}
   {!loading&&!error&&!items.length?<View style={s.empty}><Text style={s.emptyIcon}>✓</Text><Text style={s.emptyTitle}>موردی برای ارسال وجود ندارد</Text><Text style={s.emptyText}>داده‌های موقعیتی که در پس‌زمینه ارسال می‌شوند در این فهرست نمایش داده نمی‌شوند.</Text></View>:items.map(item=><View key={String(item.client_uuid)} style={s.card}>
    <View style={s.row}><View style={s.badge}><Text style={s.badgeText}>{deliveryLabel(item)}</Text></View><Text style={s.cardTitle}>{label(item)}</Text></View>
    <Text style={s.detail}>{detail(item)}</Text>
    <Text style={s.time}>تلاش قبلی: {faNum(Number(item.attempts||0))} بار</Text>{Number(item.server_retry_at||0)>Date.now()?<Text style={s.time}>ارسال مجدد پس از {faNum(Math.ceil((Number(item.server_retry_at)-Date.now())/1000))} ثانیه</Text>:null}
    <TouchableOpacity style={s.retry} disabled={busy||!!retrying[item.client_uuid]||Number(item.server_retry_at||0)>Date.now()} onPress={()=>confirmRetry(item)}><Text style={s.retryText}>{retrying[item.client_uuid]?'در حال ارسال…':Number(item.server_retry_at||0)>Date.now()?'در انتظار اجازه سرور':item.delivery_status==='needs_reconciliation'?'تطبیق و ارسال':'تلاش مجدد برای ارسال'}</Text></TouchableOpacity>
   </View>)}
  </ScrollView>
 </View>
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:'#f3f8f6'},head:{padding:16,backgroundColor:'#075f51',borderBottomLeftRadius:23,borderBottomRightRadius:23,elevation:2},heroRow:{flexDirection:'row-reverse',alignItems:'center',gap:10},title:{color:'#fff',fontFamily:FONT.bold,fontSize:22,textAlign:'right',writingDirection:'rtl'},sub:{color:'#dcefe9',fontFamily:FONT.regular,fontSize:12,marginTop:6,textAlign:'right',writingDirection:'rtl'},stats:{flexDirection:'row-reverse',gap:8,paddingHorizontal:12,marginTop:12},stat:{flex:1,backgroundColor:'#fff',borderWidth:1,borderColor:'#dce9e1',borderRadius:15,alignItems:'center',paddingVertical:10},statNumber:{fontFamily:FONT.bold,color:C.brand,fontSize:21,marginTop:5},statLabel:{fontFamily:FONT.regular,color:C.muted,fontSize:13,textAlign:'center'},actions:{padding:12,flexDirection:'row-reverse',gap:8},primary:{flex:1,minHeight:48,borderRadius: 15, backgroundColor: '#075f51',alignItems:'center',justifyContent:'center'},primaryText:{color:'#fff',fontFamily:FONT.bold,fontSize:12},refresh:{width:105,minHeight:48,borderRadius:12,borderWidth:1,borderColor:'#dce9e1',backgroundColor:'#fff',alignItems:'center',justifyContent:'center'},refreshText:{color:C.ink,fontFamily:FONT.bold,fontSize:12},list:{padding:12,paddingBottom:30},card:{backgroundColor:'#fff',borderWidth:1,borderColor:'#dce9e1',borderRadius: 19, padding: 16,marginBottom:10,elevation:1},row:{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between'},cardTitle:{flex:1,color:C.ink,fontFamily:FONT.bold,fontSize:14,textAlign:'right',writingDirection:'rtl'},badge:{backgroundColor:'#fff4d6',borderRadius:8,paddingHorizontal:9,paddingVertical:5,marginLeft:8},badgeText:{color:'#8a6100',fontFamily:FONT.bold,fontSize:10},detail:{color:C.muted,fontFamily:FONT.regular,fontSize:11,lineHeight:19,textAlign:'right',writingDirection:'rtl',marginTop:8},time:{color:C.muted,fontFamily:FONT.regular,fontSize:10,textAlign:'right',writingDirection:'rtl',marginTop:5},retry:{marginTop:11,minHeight:44,borderRadius:12,backgroundColor:C.soft,alignItems:'center',justifyContent:'center'},retryText:{color:C.brand,fontFamily:FONT.bold,fontSize:12},empty:{backgroundColor:'#fff',borderWidth:1,borderColor:C.line,borderRadius:16,padding:28,alignItems:'center',marginTop:10},emptyIcon:{fontSize:34,color:'#159447',fontFamily:FONT.bold},emptyTitle:{fontFamily:FONT.bold,color:C.ink,fontSize:15,marginTop:8},emptyText:{fontFamily:FONT.regular,color:C.muted,fontSize:11,lineHeight:20,textAlign:'center',marginTop:7},errorBox:{backgroundColor:'#fff1f1',borderWidth:1,borderColor:'#f3b8c0',padding:14,borderRadius:14,marginBottom:12},errorText:{fontFamily:FONT.regular,color:'#982b3d',textAlign:'right',lineHeight:22}
});
