import React, { useEffect, useState, useCallback } from 'react';
import { faNum } from '../num';
import { View, FlatList, StyleSheet } from 'react-native';
import { Text, TouchableOpacity } from '../components/AppText';
import { request } from '../api';
import { C, FONT } from '../theme';
import { fj } from '../jdate';
import ActivityIndicator from '../components/PulseLoadingIndicator';
import {MaterialCommunityIcons} from '@expo/vector-icons';

const TYPE_ICON = { station_exit: 'map-marker-off-outline', station_enter: 'map-marker-check-outline', vpn_on: 'shield-alert-outline', gps_off: 'crosshairs-off', attendance_checkin: 'login', attendance_checkout: 'logout' };
const TYPE_LABEL = { station_exit: 'خروج از خط', station_enter: 'ورود به خط', vpn_on: 'روشن‌شدن VPN', gps_off: 'خاموش‌شدن GPS', attendance_checkin: 'ثبت ورود حضور من', attendance_checkout: 'ثبت خروج حضور من' };

export default function FieldAlertsScreen({ navigation }) {
  const [data, setData] = useState(null);
  const [allRead, setAllRead] = useState(false);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const d = await request('/my/field-alerts');
      if (!Array.isArray(d?.items)) throw new Error('پاسخ هشدارها معتبر نیست.');
      setData(d); setAllRead(false); setError('');
    } catch (e) { setError(e?.message || 'دریافت هشدارهای میدانی ناموفق بود.'); }
    finally { setRefreshing(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function markRead() {
    setBusy(true);
    try {
      await request('/my/field-alerts/read', { method: 'POST', queueIfOffline: false });
      setAllRead(true);
      setData(prev => prev ? { ...prev, unread: 0, items: (prev.items || []).map(n => ({ ...n, is_read: true })) } : prev);
      setError('');
    } catch (e) { setError(e?.message || 'ثبت خوانده‌شدن هشدارها ناموفق بود.'); }
    finally { setBusy(false); }
  }

  async function open(n) {
    if (n.id && !n.is_read) {
      setBusy(true);
      try {
        await request(`/my/notifications/${n.id}/read`, { method: 'POST', queueIfOffline: false });
        setData(prev => prev ? {
          ...prev,
          unread: Math.max(0, (prev.unread || 1) - 1),
          items: (prev.items || []).map(x => x.id === n.id ? { ...x, is_read: true } : x),
        } : prev);
        setError('');
      } catch (e) { setError(e?.message || 'ثبت خوانده‌شدن هشدار ناموفق بود.'); }
      finally { setBusy(false); }
    }
  }

  if (!data && refreshing) return <View style={s.center}><ActivityIndicator color={C.brand} /></View>;

  const items = data?.items || [];
  const unreadCount = allRead ? 0 : Math.min((data?.unread != null ? data.unread : items.filter(n => !n.is_read).length), 99);

  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      {!!error && <View style={s.errorBox}><Text style={s.errorText}>{error}</Text><TouchableOpacity accessibilityRole="button" style={s.retry} onPress={load}><Text style={s.retryText}>تلاش مجدد</Text></TouchableOpacity></View>}
      <View style={s.pageHeading}><View style={s.headerIcon}><MaterialCommunityIcons name="shield-alert-outline" size={27} color={C.brand}/></View><View style={{flex:1}}><Text style={s.headingTitle}>هشدارهای میدانی</Text><Text style={s.headingCaption}>{unreadCount?`${faNum(unreadCount)} هشدار خوانده‌نشده`:'همهٔ هشدارها بررسی شده‌اند'}</Text></View></View>
      {items.length > 0 && (
        <TouchableOpacity style={[s.readAll, (unreadCount === 0 || busy) && { opacity: 0.5 }]} onPress={markRead} disabled={unreadCount === 0 || busy} accessibilityRole="button">
          <Text style={s.readAllTxt}>
            {unreadCount > 0
              ? `علامت‌گذاری همه به‌عنوان خوانده‌شده (${unreadCount > 99 ? '+۹۹' : faNum(unreadCount)})`
              : '✓ همهٔ هشدارها خوانده شده‌اند'}
          </Text>
        </TouchableOpacity>
      )}
      <FlatList
        data={items}
        refreshing={refreshing}
        onRefresh={load}
        keyExtractor={(i, idx) => String(i.id || 'a' + idx)}
        contentContainerStyle={{ padding: 16, paddingBottom: 56 }}
        ListEmptyComponent={<Text style={s.empty}>{error ? 'دریافت هشدارها انجام نشد؛ دوباره تلاش کنید.' : 'هشدار میدانی‌ای وجود ندارد'}</Text>}
        renderItem={({ item }) => {
          const isRead = allRead || !!item.is_read;
          const t = item.data?.type;
          return (
            <TouchableOpacity style={[s.card, !isRead && s.unread]} onPress={() => open(item)} disabled={busy} accessibilityRole="button">
              <View style={s.cardHead}>
                <View style={s.titleRow}><MaterialCommunityIcons name={TYPE_ICON[t]||'alert-circle-outline'} size={22} color={C.brand}/><Text style={s.title}>{item.title}</Text></View>
                <View style={[s.badge, isRead ? s.badgeRead : s.badgeUnread]}>
                  <Text style={[s.badgeTxt, isRead ? s.badgeTxtRead : s.badgeTxtUnread]}>{isRead ? 'خوانده‌شده' : 'خوانده‌نشده'}</Text>
                </View>
              </View>
              {t && TYPE_LABEL[t] ? <Text style={s.typeLabel}>{TYPE_LABEL[t]}</Text> : null}
              <Text style={s.body}>{item.body}</Text>
              {item.created_at ? <Text style={s.time}>{fj(item.created_at)}</Text> : null}
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  pageHeading:{backgroundColor:'#075b4d',borderRadius:24,marginHorizontal:16,marginTop:16,padding:19,flexDirection:'row-reverse',alignItems:'center',gap:12,elevation:3},
  headerIcon:{width:52,height:52,borderRadius:16,backgroundColor:'rgba(255,255,255,0.14)',alignItems:'center',justifyContent:'center'},
  headingTitle:{fontFamily:FONT.bold,fontSize:19,color:'#fff',textAlign:'right'},headingCaption:{fontFamily:FONT.regular,fontSize:13,color:'#def5ed',textAlign:'right',marginTop:5},
  titleRow:{flex:1,flexDirection:'row-reverse',alignItems:'center',gap:8},
  errorBox: { padding: 14, borderRadius: 14, borderWidth: 1, borderColor: '#f3b8c0', backgroundColor: '#fff1f1', margin: 12 },
  errorText: { fontFamily: FONT.regular, color: '#982b3d', textAlign: 'right', lineHeight: 22 },
  retry: { minHeight: 44, alignSelf: 'flex-end', justifyContent: 'center', paddingHorizontal: 14 },
  retryText: { color: C.brand, fontFamily: FONT.bold },
  cardHead: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  badge: { borderRadius: 11, paddingVertical: 6, paddingHorizontal: 9 },
  badgeUnread: { backgroundColor: '#fdecea' },
  badgeRead: { backgroundColor: '#eef1f6' },
  badgeTxt: { fontFamily: FONT.bold, fontSize: 11 },
  badgeTxtUnread: { color: '#c0392b' },
  badgeTxtRead: { color: '#8a93a6' },
  typeLabel: { fontFamily: FONT.bold, color: C.taxiInk, backgroundColor: C.taxi, alignSelf: 'flex-start', borderRadius: 6, paddingVertical: 2, paddingHorizontal: 8, fontSize: 13, marginBottom: 6 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.paper },
  empty: { color: C.muted, fontFamily: FONT.regular, textAlign: 'center', marginTop: 40 },
  readAll: { backgroundColor: '#fff',borderWidth:1,borderColor:'#c9ded5',borderRadius:15,minHeight:48,marginHorizontal:16,marginTop:12,padding: 10,alignItems:'center',justifyContent:'center' },
  readAllTxt: { color: C.brand, fontFamily: FONT.bold, fontSize: 12 },
  card: { backgroundColor: '#fff', borderColor: '#dce9e5', borderWidth: 1, borderRadius: 21, padding: 17, marginBottom: 13,elevation:2 },
  unread: { borderRightWidth: 4, borderRightColor: C.danger },
  title: { fontFamily: FONT.bold, color: C.ink, textAlign: 'right',flexShrink:1,fontSize:14 },
  body: { fontFamily: FONT.regular, color: C.ink, textAlign: 'right', marginTop: 4, fontSize: 13 },
  time: { fontFamily: FONT.regular, color: C.muted, fontSize: 11, textAlign: 'right', marginTop: 6 },
});
