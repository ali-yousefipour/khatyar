import React, { useEffect, useLayoutEffect, useState, useCallback, useRef } from 'react';
import { faNum } from '../num';
import { View, FlatList, StyleSheet, Modal, Image, ScrollView } from 'react-native';
import { Text, TouchableOpacity } from '../components/AppText';
import { request } from '../api';
import {useAuth} from '../auth';
import {readExpiryPreferences,expiryNoticeEnabled} from '../expiryDisplayPreferences';
import { C, FONT } from '../theme';
import { fj } from '../jdate';
import ActivityIndicator from '../components/PulseLoadingIndicator';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import DetailPageHeader from '../components/DetailPageHeader';
import {notificationUnreadCount} from '../notificationCounts';
import {refreshUnreadCounts} from '../unread';

export default function NotificationsScreen({ navigation }) {
  const {user}=useAuth();
  const [expiryPrefs,setExpiryPrefs]=useState(null);
  useLayoutEffect(()=>{navigation.setOptions({headerShown:false});},[navigation]);
  const [data, setData] = useState(null);
  const [opening, setOpening] = useState(false);
  const [allRead, setAllRead] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [error, setError] = useState('');
  const [aiCase,setAiCase]=useState(null);
  const [aiCaseOpen,setAiCaseOpen]=useState(false);
  const [aiCaseBusy,setAiCaseBusy]=useState(false);
  const [aiCaseError,setAiCaseError]=useState('');
  const alive=useRef(false),epoch=useRef(0),loading=useRef(null),actionLock=useRef(false);
  const current=version=>alive.current&&epoch.current===version;
  const beginAction=()=>{
    if(!alive.current||actionLock.current)return null;
    actionLock.current=true;loading.current=null;setRefreshing(false);
    return epoch.current;
  };

  const load = useCallback(async () => {
    if(!alive.current||actionLock.current||loading.current)return;
    const version=epoch.current,ticket={};loading.current=ticket;
    const fresh=()=>current(version)&&loading.current===ticket;
    setRefreshing(true);
    try {
      const prefs=await readExpiryPreferences(user?.id);
      if(!fresh())return;
      setExpiryPrefs(prefs);
      const d = await request('/my/notifications', { queueIfOffline: false,noStore:true,forceNetwork:true });
      if(!fresh())return;
      if(!d||!Array.isArray(d.items))throw new Error('پاسخ اعلان‌ها معتبر نیست؛ دوباره تلاش کنید.');
      setData(d);
      setAllRead(false);
      setError('');
    } catch (e) {
      if(fresh())setError(e?.message || 'دریافت اعلان‌ها ناموفق بود. اتصال اینترنت را بررسی کنید.');
    } finally {
      if(fresh())setRefreshing(false);
      if(loading.current===ticket)loading.current=null;
    }
  }, [user?.id]);

  useEffect(() => {
    alive.current=true;epoch.current++;setData(null);setAllRead(false);setOpening(false);setActionBusy(false);load();
    return()=>{alive.current=false;epoch.current++;loading.current=null;actionLock.current=false;};
  }, [load]);

  async function markRead() {
    const version=beginAction();if(version===null)return;
    setActionBusy(true);
    try {
      await request('/my/notifications/read', { method: 'POST', queueIfOffline: false });
      refreshUnreadCounts({force:true});
      if(!current(version))return;
      setAllRead(true);
      setData(prev => prev ? {
        ...prev,
        unread: 0,
        items: (prev.items || []).map(n => ({ ...n, is_read: true })),
      } : prev);
      setError('');
    } catch (e) {
      if(current(version))setError(e?.message || 'ثبت خوانده‌شدن اعلان‌ها ناموفق بود. دوباره تلاش کنید.');
    } finally {
      if(current(version)){actionLock.current=false;setActionBusy(false);}
    }
  }

  async function remove(n) {
    const version=beginAction();if(version===null)return;
    setActionBusy(true);
    try {
      await request(`/my/notifications/${n.id}`, { method: 'DELETE', queueIfOffline: false });
      refreshUnreadCounts({force:true});
      if(!current(version))return;
      setData(prev => prev ? { ...prev, items: (prev.items || []).filter(x => x.id !== n.id), unread: Math.max(0, (prev.unread || 0) - (n.is_read ? 0 : 1)) } : prev);
      setError('');
    } catch (e) {
      if(current(version))setError(e?.message || 'حذف اعلان ناموفق بود.');
    } finally {
      if(current(version)){actionLock.current=false;setActionBusy(false);}
    }
  }

  async function open(n) {
    const version=beginAction();if(version===null)return;
    setOpening(true);
    try {
      if (n.id && !n.is_read) {
        await request(`/my/notifications/${String(n.id)}/read`, { method: 'POST', queueIfOffline: false });
        refreshUnreadCounts({force:true});
        if(!current(version))return;
        setData(prev => prev ? {
          ...prev,
          unread: Math.max(0, (prev.unread || 1) - 1),
          items: (prev.items || []).map(x => x.id === n.id ? { ...x, is_read: true } : x),
        } : prev);
      }
      const nid = n.data?.national_id;
      if (nid) {
        const res = await request(`/search?national_id=${encodeURIComponent(nid)}`);
        if(!current(version))return;
        if(!res?.driver||typeof res.driver!=='object'||!res.driver.id)throw new Error('اطلاعات راننده ناقص دریافت شد؛ دوباره تلاش کنید.');
        navigation.navigate('Driver', {driver:res.driver,vehicle:res.vehicle||{},warnings:Array.isArray(res.warnings)?res.warnings:[],temp_lines:Array.isArray(res.temp_lines)?res.temp_lines:[]});
      }
      if(n.data?.type==='verification_ai_review'&&Number(n.data?.alert_id)>0){
        setAiCase(null);setAiCaseBusy(true);setAiCaseError('');setAiCaseOpen(true);
        const detail=await request('/admin/verification-ai/cases/'+Number(n.data.alert_id),{queueIfOffline:false,noStore:true,timeoutMs:15000});
        if(!current(version))return;
        setAiCase(detail);
      }
      setError('');
    } catch (e) {
      if(current(version)){
        setError(e?.message || 'باز کردن اعلان ناموفق بود.');
        if(n.data?.type==='verification_ai_review')setAiCaseError(e?.message||'دریافت پرونده ممکن نشد؛ سطح دسترسی یا اتصال را بررسی کنید.');
      }
    }
    finally { if(current(version)){actionLock.current=false;setOpening(false);setAiCaseBusy(false);} }
  }

  async function reviewAiCase(action){
    if(!aiCase?.alert_id||aiCaseBusy)return;
    setAiCaseBusy(true);setAiCaseError('');
    try{
      await request('/admin/verification-ai/cases/'+Number(aiCase.alert_id)+'/review',{method:'POST',body:{action},queueIfOffline:false});
      const detail=await request('/admin/verification-ai/cases/'+Number(aiCase.alert_id),{queueIfOffline:false,noStore:true,timeoutMs:15000});
      setAiCase(detail);
    }catch(e){setAiCaseError(e?.message||'ثبت نتیجهٔ بررسی انجام نشد.');}
    finally{setAiCaseBusy(false);}
  }

  if (!data && refreshing) return <View style={s.center}><ActivityIndicator color={C.brand} /></View>;

  const items = (data?.items || []).filter(n=>expiryNoticeEnabled(n,expiryPrefs));
  const unreadCount = allRead ? 0 : notificationUnreadCount(data,expiryPrefs);

  return (
    <View style={{ flex:1, backgroundColor:'#edf8f5' }}>
      <DetailPageHeader title="اعلان‌های شما" navigation={navigation}/>
      {opening && (
        <View style={s.overlay}>
          <ActivityIndicator color={C.brand} size="large" />
          <Text style={s.overlayTxt}>در حال باز کردن…</Text>
        </View>
      )}
      {!!error && <View style={s.errorBox}><Text style={s.errorText}>{error}</Text><TouchableOpacity onPress={load} style={s.retry}><Text style={s.retryText}>تلاش مجدد</Text></TouchableOpacity></View>}
      <View style={s.pageHeading}><View style={s.headerIcon}><MaterialCommunityIcons name="bell-outline" size={26} color={C.brand}/></View><View style={{flex:1}}><Text style={s.headingTitle}>اعلان‌های شما</Text><Text style={s.headingCaption}>{unreadCount?`${faNum(unreadCount)} اعلان خوانده‌نشده`:'همهٔ اعلان‌ها بررسی شده‌اند'}</Text></View></View>
      {items.length > 0 && (
        <TouchableOpacity style={[s.readAll, (unreadCount === 0 || actionBusy) && { opacity: 0.5 }]} onPress={markRead} disabled={unreadCount === 0 || actionBusy} accessibilityRole="button">
          <Text style={s.readAllTxt}>
            {unreadCount > 0
              ? `علامت‌گذاری همه به‌عنوان خوانده‌شده (${unreadCount > 99 ? '+۹۹' : faNum(unreadCount)})`
              : '✓ همهٔ اعلان‌ها خوانده شده‌اند'}
          </Text>
        </TouchableOpacity>
      )}
      <FlatList
        data={items}
        refreshing={refreshing}
        onRefresh={load}
        keyExtractor={(i, idx) => String(i.id || 'a' + idx)}
        contentContainerStyle={{ padding: 16, paddingBottom: 56 }}
        ListEmptyComponent={<Text style={s.empty}>{error ? 'اعلان‌ها در دسترس نیستند؛ دوباره تلاش کنید.' : 'اعلانی وجود ندارد'}</Text>}
        renderItem={({ item }) => {
          const isRead = allRead || !!item.is_read;
          return (
            <TouchableOpacity style={[s.card, !isRead && s.unread, item.type === 'alert' && s.alert]} onPress={() => open(item)} disabled={opening || actionBusy} accessibilityRole="button">
              <View style={s.cardHead}>
                <View style={s.titleRow}><MaterialCommunityIcons name={item.type==='alert'?'alert-circle-outline':'bell-outline'} size={21} color={item.type==='alert'?'#aa5d00':C.brand}/><Text style={s.title}>{item.title}</Text></View>
                <View style={[s.badge, isRead ? s.badgeRead : s.badgeUnread]}>
                  <Text style={[s.badgeTxt, isRead ? s.badgeTxtRead : s.badgeTxtUnread]}>
                    {item.type === 'alert' ? 'هشدار' : (isRead ? 'خوانده‌شده' : 'خوانده‌نشده')}
                  </Text>
                </View>
              </View>
              <Text style={s.body}>{item.body}</Text>
              {item.created_at ? <Text style={s.time}>{fj(item.created_at)}</Text> : null}
              {item.data?.national_id ? <Text style={s.hint}>برای مشاهدهٔ راننده ضربه بزنید ›</Text> : null}
              {item.data?.type==='verification_ai_review' ? <Text style={s.hint}>برای مشاهده و بررسی پرونده ضربه بزنید ›</Text> : null}
              {item.id && !String(item.id).startsWith('expiry:') ? <TouchableOpacity style={s.delBtn} disabled={opening || actionBusy} onPress={(e) => { e.stopPropagation && e.stopPropagation(); remove(item); }} accessibilityRole="button"><Text style={s.delTxt}>حذف اعلان</Text></TouchableOpacity> : null}
            </TouchableOpacity>
          );
        }}
      />
      <Modal visible={aiCaseOpen} animationType="slide" onRequestClose={()=>{if(!aiCaseBusy)setAiCaseOpen(false);}}>
        <View style={s.aiPage}>
          <View style={s.aiHeader}><Text style={s.aiTitle}>بررسی هوشمند صحت‌سنجی</Text><TouchableOpacity onPress={()=>setAiCaseOpen(false)} disabled={aiCaseBusy} style={s.aiClose}><Text style={s.aiCloseTxt}>بستن</Text></TouchableOpacity></View>
          {aiCaseBusy&&!aiCase?<View style={s.aiLoading}><ActivityIndicator color={C.brand}/><Text style={s.aiBody}>در حال دریافت پرونده…</Text></View>:null}
          {!!aiCaseError&&<Text style={s.aiError}>{aiCaseError}</Text>}
          {aiCase&&<ScrollView contentContainerStyle={s.aiContent}>
            <Text style={s.aiName}>{aiCase.name||'پرسنل'} · {aiCase.employee_code||'بدون کد'}</Text>
            <Text style={s.aiBody}>{aiCase.zone_name||'منطقه نامشخص'} · {aiCase.role_title||'سمت نامشخص'}</Text>
            <Text style={s.aiBody}>زمان صحت‌سنجی: {aiCase.captured_fa||aiCase.captured_at||'—'} · بازه: {aiCase.slot||'—'}</Text>
            <View style={s.aiCard}><Text style={s.aiSection}>تحلیل موقعیت</Text>
              <Text style={s.aiBody}>وضعیت: {aiLocationLabel(aiCase.location?.state)}</Text>
              <Text style={s.aiBody}>فاصله تا نزدیک‌ترین محدوده: {aiCase.location?.nearest_distance_m==null?'نامشخص':faNum(Math.round(Number(aiCase.location.nearest_distance_m)))+' متر'}</Text>
              <Text style={s.aiBody}>دقت GPS: {aiCase.location?.gps_accuracy_m==null?'نامشخص':faNum(Math.round(Number(aiCase.location.gps_accuracy_m)))+' متر'}</Text>
              <Text style={s.aiBody}>گزارش Mock Location: {aiCase.location?.mocked_location_reported==null?'نامشخص':aiCase.location.mocked_location_reported?'گزارش شده':'گزارش نشده'}</Text>
            </View>
            <View style={s.aiCard}><Text style={s.aiSection}>سلفی</Text><Text style={s.aiBody}>تطابق چهره غیرفعال است؛ مجوز و مدل ارزیابی‌شده موجود نیست.</Text>
              {aiCase.selfie_url?<AiImage path={aiCase.selfie_url}/>:<Text style={s.aiBody}>تصویر در دسترس نیست.</Text>}
            </View>
            <View style={s.aiCard}><Text style={s.aiSection}>تصویر ایستگاه</Text><Text style={s.aiBody}>تشخیص صحنه غیرفعال است؛ مجموعه‌مرجع ارزیابی‌شده موجود نیست.</Text>
              {aiCase.station_image_url?<AiImage path={aiCase.station_image_url}/>:<Text style={s.aiBody}>تصویر در دسترس نیست.</Text>}
            </View>
            <View style={s.aiCard}><Text style={s.aiSection}>دلایل بررسی</Text><Text style={s.aiBody}>{(aiCase.reason_codes||[]).map(aiReasonLabel).join('، ')||'دلیلی ثبت نشده است'}</Text></View>
            <View style={s.aiActions}>
              {[['confirm_check','تأیید صحت‌سنجی'],['false_alert','هشدار اشتباه'],['request_explanation','ثبت نیاز به توضیح'],['escalate','ارجاع به مسئول بالاتر'],['close','بستن پرونده']].map(([action,label])=><TouchableOpacity key={action} disabled={aiCaseBusy} onPress={()=>reviewAiCase(action)} style={[s.aiAction,aiCaseBusy&&{opacity:.5}]}><Text style={s.aiActionTxt}>{label}</Text></TouchableOpacity>)}
            </View>
            <Text style={s.aiFoot}>این تحلیل صرفاً برای بررسی انسانی است و هیچ تغییری در ثبت حضور یا کارکرد ایجاد نمی‌کند.</Text>
          </ScrollView>}
          {aiCaseBusy&&aiCase?<View style={s.aiBusy}><ActivityIndicator color={C.brand}/></View>:null}
        </View>
      </Modal>
    </View>
  );
}

function AiImage({path}){
  const {apiBase}=require('../config');
  const uri=String(path).startsWith('http')?path:apiBase().replace(/\/api$/,'')+path;
  return <Image source={{uri}} resizeMode="contain" style={s.aiImage} accessibilityLabel="تصویر صحت‌سنجی"/>;
}
function aiLocationLabel(value){return({inside:'داخل محدوده مجاز',near_boundary:'نزدیک مرز',outside_candidate:'خارج از محدوده فعلی',invalid_location:'موقعیت نامعتبر',stale_or_invalid:'موقعیت قدیمی یا نامعتبر',accuracy_insufficient:'دقت GPS ناکافی',possible_tampering:'احتمال دست‌کاری موقعیت',needs_review:'نیازمند بررسی انسانی',disabled:'تحلیل غیرفعال'})[value]||'نامشخص'}
function aiReasonLabel(value){return({
  outside_current_authorized_geofences:'خارج از محدوده خطوط فعلی',
  gps_near_geofence_boundary:'نزدیک مرز محدوده',
  gps_fix_stale:'موقعیت قدیمی',
  gps_timestamp_missing:'زمان GPS موجود نیست',
  gps_timestamp_invalid:'زمان GPS نامعتبر',
  gps_accuracy_insufficient:'دقت GPS ناکافی',
  gps_accuracy_missing:'دقت GPS موجود نیست',
  gps_invalid:'مختصات نامعتبر',
  possible_mock_location:'گزارش احتمالی Mock Location',
  authorized_station_reference_missing:'محدوده مرجع موجود نیست',
  authorized_station_reference_invalid:'محدوده مرجع ناقص است',
  historical_assignment_unverified:'تخصیص محل خدمت در زمان ثبت تأیید نشده',
  selfie_image_resolution_low:'وضوح سلفی پایین',
  station_image_image_resolution_low:'وضوح تصویر محل خدمت پایین',
  selfie_image_unreadable:'خواندن سلفی ممکن نشد',
  station_image_image_unreadable:'خواندن تصویر محل خدمت ممکن نشد',
  selfie_image_invalid:'فایل سلفی نامعتبر',
  station_image_image_invalid:'فایل تصویر محل خدمت نامعتبر',
  possible_selfie_reuse:'احتمال تکرار سلفی',
  possible_station_image_reuse:'احتمال تکرار تصویر محل خدمت'
})[value]||value}

const s = StyleSheet.create({
  pageHeading:{backgroundColor:'#dbf5e9',borderRadius:19,marginHorizontal:16,marginTop:16,padding:16,flexDirection:'row-reverse',alignItems:'center',gap:12,borderWidth:1,borderColor:'#b9e4d0',elevation:2},
  headerIcon:{width:48,height:48,borderRadius:15,backgroundColor:'#fff',alignItems:'center',justifyContent:'center'},
  headingTitle:{fontFamily:FONT.bold,fontSize:18,color:'#075d4b',textAlign:'right'},headingCaption:{fontFamily:FONT.regular,fontSize:13,color:'#366458',textAlign:'right',marginTop:3},
  titleRow:{flex:1,flexDirection:'row-reverse',alignItems:'center',gap:8},
  errorBox: { margin: 12, padding: 14, borderRadius: 14, backgroundColor: '#fff1f1', borderColor: '#f3b8c0', borderWidth: 1 },
  errorText: { fontFamily: FONT.regular, color: '#982b3d', lineHeight: 22, textAlign: 'right' },
  retry: { alignSelf: 'flex-end', backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, marginTop: 8 },
  retryText: { fontFamily: FONT.bold, color: C.brand, fontSize: 12 },
  cardHead: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  badge: { borderRadius: 99, paddingVertical: 6, paddingHorizontal: 10 },
  badgeUnread: { backgroundColor: '#e8f5ef' },
  badgeRead: { backgroundColor: '#eef1f6' },
  badgeTxt: { fontFamily: FONT.bold, fontSize: 11 },
  badgeTxtUnread: { color: '#0d7a5f' },
  badgeTxtRead: { color: '#8a93a6' },
  hint: { fontFamily: FONT.regular, color: C.brand, fontSize: 13, marginTop: 6, textAlign: 'left' },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,.7)', alignItems: 'center', justifyContent: 'center', zIndex: 50 },
  overlayTxt: { fontFamily: FONT.regular, color: C.ink, marginTop: 10 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.paper },
  empty: { color: C.muted, fontFamily: FONT.regular, textAlign: 'center', marginTop: 40 },
  readAll: { backgroundColor:'#08775c',borderWidth:1,borderColor:'#08775c',borderRadius:14,minHeight:49,marginHorizontal:16,marginTop:12,padding:10,alignItems:'center',justifyContent:'center',elevation:2 },
  readAllTxt: { color:'#fff', fontFamily:FONT.bold, fontSize:12 },
  card: { backgroundColor:'#fff', borderColor:'#bfe3d6', borderWidth:1, borderRadius:19, padding:16, marginBottom:12, elevation:2, shadowColor:'#0b624b', shadowOpacity:.07, shadowRadius:9 },
  delBtn: { alignSelf: 'flex-start', minHeight:44,justifyContent:'center',marginTop: 8, backgroundColor: '#fff0f1', borderRadius: 10, paddingVertical: 6, paddingHorizontal: 13 },
  delTxt: { fontFamily: FONT.bold, color: C.danger, fontSize: 11 },
  unread: { borderRightWidth:4, borderRightColor:'#0ebc9b', backgroundColor:'#fcfffe' },
  alert: { borderRightWidth: 4, borderRightColor: C.taxi },
  title: { fontFamily: FONT.bold, color: C.ink, textAlign: 'right',flexShrink:1,fontSize:14 },
  body: { fontFamily: FONT.regular, color: C.ink, textAlign: 'right', marginTop: 4, fontSize: 13 },
  time: { fontFamily: FONT.regular, color: C.muted, fontSize: 11, textAlign: 'right', marginTop: 6 },
  aiPage:{flex:1,backgroundColor:'#edf8f5'},aiHeader:{minHeight:62,backgroundColor:'#fff',paddingHorizontal:16,flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',borderBottomWidth:1,borderBottomColor:'#cfe7dd'},aiTitle:{fontFamily:FONT.bold,color:C.brand,fontSize:17},aiClose:{minHeight:44,justifyContent:'center',paddingHorizontal:14},aiCloseTxt:{fontFamily:FONT.bold,color:C.brand},aiContent:{padding:16,paddingBottom:40},aiName:{fontFamily:FONT.bold,color:C.ink,fontSize:16,textAlign:'right'},aiBody:{fontFamily:FONT.regular,color:C.ink,fontSize:13,lineHeight:22,textAlign:'right',marginTop:4},aiSection:{fontFamily:FONT.bold,color:C.brand,fontSize:15,textAlign:'right'},aiCard:{backgroundColor:'#fff',borderColor:'#cfe7dd',borderWidth:1,borderRadius:14,padding:14,marginTop:12},aiImage:{width:'100%',height:250,marginTop:10,backgroundColor:'#e8f1ed',borderRadius:10},aiActions:{gap:8,marginTop:14},aiAction:{minHeight:46,backgroundColor:C.brand,borderRadius:11,alignItems:'center',justifyContent:'center',paddingHorizontal:12},aiActionTxt:{fontFamily:FONT.bold,color:'#fff',fontSize:13},aiFoot:{fontFamily:FONT.regular,color:C.muted,fontSize:12,lineHeight:20,textAlign:'right',marginTop:14},aiError:{fontFamily:FONT.regular,color:C.danger,textAlign:'right',padding:12},aiLoading:{flex:1,alignItems:'center',justifyContent:'center',gap:12},aiBusy:{position:'absolute',top:0,bottom:0,left:0,right:0,alignItems:'center',justifyContent:'center',backgroundColor:'rgba(255,255,255,.55)'},
});
