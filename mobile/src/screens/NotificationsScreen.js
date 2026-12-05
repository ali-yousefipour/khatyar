import React, { useEffect, useLayoutEffect, useState, useCallback, useRef } from 'react';
import { faNum } from '../num';
import { View, FlatList, StyleSheet } from 'react-native';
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
      setError('');
    } catch (e) { if(current(version))setError(e?.message || 'باز کردن اعلان ناموفق بود.'); }
    finally { if(current(version)){actionLock.current=false;setOpening(false);} }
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
              {item.id && !String(item.id).startsWith('expiry:') ? <TouchableOpacity style={s.delBtn} disabled={opening || actionBusy} onPress={(e) => { e.stopPropagation && e.stopPropagation(); remove(item); }} accessibilityRole="button"><Text style={s.delTxt}>حذف اعلان</Text></TouchableOpacity> : null}
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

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
});
