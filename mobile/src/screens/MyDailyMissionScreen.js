import React, { useEffect, useState, useRef } from 'react';
import { View, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { Text, TouchableOpacity } from '../components/AppText';
import { request } from '../api';
import { C, FONT } from '../theme';
import { faNum } from '../num';
import ActivityIndicator from '../components/PulseLoadingIndicator';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const roleTitle = { line_supervisor: 'ناظر خط', motor_patrol: 'گشت موتوری', vehicle_patrol: 'بازرس گشت خودرویی', resident_inspector: 'بازرس مقیم', chief_inspector: 'سربازرس', administrative_visit: 'نیروی اداری' };
const percent = value => Math.max(0, Math.min(100, Number(value) || 0));

export default function MyDailyMissionScreen() {
  const [data, setData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const active = useRef(false);
  const inFlight = useRef(false);

  const load = async () => {
    if (!active.current || inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    try {
      let lastError;
      for (const endpoint of ['/operations/my-mission', '/my/missions/today']) {
        try {
          const value = await request(endpoint, { noStore: true });
          if (!active.current) return;
          if (!value || !(value.mission || Array.isArray(value.targets) || value.summary || value.role_key)) {
            throw new Error('پاسخ مأموریت معتبر نیست.');
          }
          setData(value);
          setLoadError(value.warning || '');
          return;
        } catch (error) {
          if (!active.current) return;
          lastError = error;
        }
      }
      if (active.current) setLoadError(lastError?.message || 'دریافت مأموریت ناموفق بود.');
    } finally { inFlight.current = false; if (active.current) setLoading(false); }
  };

  useEffect(() => { active.current = true; load(); return () => { active.current = false; }; }, []);
  const refresh = async () => { if (inFlight.current) return; setRefreshing(true); try { await load(); } finally { if (active.current) setRefreshing(false); } };
  if (!data && loading) return <View style={s.center}><ActivityIndicator color={C.brand} /></View>;
  if (!data) return <View style={s.center}><View style={s.errorCard}><Text style={s.errorText}>{loadError || 'اطلاعات مأموریت در دسترس نیست.'}</Text><TouchableOpacity style={s.retry} accessibilityRole="button" onPress={load}><Text style={s.retryText}>تلاش مجدد</Text></TouchableOpacity></View></View>;

  const sum = data.summary || {};
  return <ScrollView persistentScrollbar style={s.page} contentContainerStyle={s.content}
    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[C.brand]} />}>
    <View style={s.head}>
      <View style={s.headIcon}><MaterialCommunityIcons name="target" size={25} color="#f6dba2" /></View>
      <Text style={s.headTitle}>مأموریت روزانه من</Text>
      <Text style={s.headSub}>{roleTitle[data.role_key] || 'نیروی اجرایی'} · {data.source === 'user_override' ? 'مأموریت اختصاصی' : 'الگوی سمت'}</Text>
      <View style={s.achievementRing}><Text style={s.big}>{faNum(Math.round(percent(sum.weighted_achievement)))}٪</Text><Text style={s.ringLabel}>تحقق وزنی مأموریت امروز</Text></View>
    </View>
    {!!loadError && <View style={s.errorCard}><Text style={s.errorText}>{loadError}</Text><TouchableOpacity style={s.retry} accessibilityRole="button" onPress={load}><Text style={s.retryText}>تلاش مجدد</Text></TouchableOpacity></View>}
    {!data.mission ? <View style={s.empty}><Text style={s.emptyT}>{data.warning || 'برای سمت شما هنوز الگوی مأموریت فعالی تعریف نشده است.'}</Text></View> : <>
      <View style={s.summary}>
        <Mini n={data.assigned_lines || 0} t="خط تخصیصی" />
        <Mini n={sum.visited_lines || 0} t="بازدید" />
        <Mini n={sum.validated_lines || 0} t="پوشش معتبر" />
        <Mini n={sum.present_total || 0} t="راننده حاضر" />
      </View>
      <View style={s.mission}><Text style={s.mTitle}>{data.mission.title}</Text><Text style={s.mSub}>اهداف با عملکرد ثبت‌شده امروز محاسبه می‌شوند.</Text></View>
      {(data.targets || []).map(t => {
        const ach = Number(t.achievement_percent || 0), actual = Number(t.actual_count || 0), den = Number(t.denominator_count || 0);
        return <View key={t.metric_key} style={s.card}>
          <View style={s.row}><Text style={s.title}>{t.title}</Text><Text style={ach >= 100 ? s.ok : s.target}>{faNum(Math.round(ach))}٪ تحقق</Text></View>
          <Text style={s.desc}>{t.description || ''}</Text>
          <View style={s.track}><View style={[s.fill, { width: `${percent(ach)}%` }]} /></View>
          <View style={s.row2}><Text style={s.actual}>عملکرد: {faNum(actual)} از {faNum(den)}</Text><Text style={s.weight}>هدف: {faNum(Number(t.target_percent || 0))}٪</Text></View>
          {Number(t.remaining_count || 0) > 0 && <Text style={s.minimum}>باقی‌مانده تا هدف: {faNum(Number(t.remaining_count))}</Text>}
        </View>;
      })}
    </>}
  </ScrollView>;
}

const Mini = ({ n, t }) => <View style={s.mini}><Text style={s.miniN}>{faNum(Number(n || 0))}</Text><Text style={s.miniT}>{t}</Text></View>;
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.paper }, content: { padding: 14, paddingBottom: 40 }, center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.paper },
  errorCard: { backgroundColor: '#fff1f1', borderColor: '#f3b8c0', borderWidth: 1, borderRadius: 14, padding: 14, margin: 16 },
  errorText: { fontFamily: FONT.regular, color: '#982b3d', textAlign: 'right', lineHeight: 22 },
  retry: { minHeight: 44, paddingHorizontal: 16, justifyContent: 'center', alignSelf: 'flex-end' }, retryText: { fontFamily: FONT.bold, color: C.brand },
  head: { backgroundColor: '#075f51', borderRadius: 16, padding: 16, elevation: 3 }, headIcon: { alignSelf: 'flex-end', marginBottom: 5 }, headTitle: { fontFamily: FONT.bold, color: '#fff', fontSize: 20, textAlign: 'right' },
  headSub: { fontFamily: FONT.regular, color: '#dce8f4', textAlign: 'right', marginTop: 5 }, big: { fontFamily: FONT.bold, color: '#fff', fontSize: 34, textAlign: 'center', marginTop: 10 },
  achievementRing:{alignSelf:'center',width:162,height:162,borderRadius:81,borderWidth:12,borderColor:'#a1e5cd',borderTopColor:'#f2cf89',borderRightColor:'#f2cf89',marginTop:18,alignItems:'center',justifyContent:'center'},
  ringLabel:{fontFamily:FONT.regular,color:'#e1f5eb',fontSize:13,textAlign:'center',marginTop:5},
  summary: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 9, marginTop: 12 }, mini: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#dcebe3', borderRadius: 18, padding: 14, minWidth: '47%', alignItems: 'center', elevation: 1 },
  miniN: { fontFamily: FONT.bold, color: C.ink, fontSize: 18 }, miniT: { fontFamily: FONT.regular, color: C.muted, fontSize: 11 },
  mission: { backgroundColor: '#e7f5ee', borderWidth: 1, borderColor: '#d1e9da', borderRadius: 18, padding: 17, marginTop: 14 }, mTitle: { fontFamily: FONT.bold, color: C.ink, fontSize: 16, textAlign: 'right' }, mSub: { fontFamily: FONT.regular, color: C.muted, textAlign: 'right', marginTop: 5 },
  card: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#dcebe3', borderRadius: 19, padding: 17, marginTop: 10, elevation: 1 }, row: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontFamily: FONT.bold, color: C.ink, flex: 1, textAlign: 'right' }, target: { fontFamily: FONT.bold, color: '#9a5c00', backgroundColor: '#fff4d7', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 10 },
  ok: { fontFamily: FONT.bold, color: '#0f7c55', backgroundColor: '#e8f7f0', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 10 }, desc: { fontFamily: FONT.regular, color: C.muted, textAlign: 'right', marginTop: 7, lineHeight: 20 },
  track: { height: 9, backgroundColor: '#e1e9e4', borderRadius: 8, overflow: 'hidden', marginTop: 12 }, fill: { height: '100%', backgroundColor: '#079064', borderRadius: 8 },
  row2: { flexDirection: 'row-reverse', justifyContent: 'space-between', marginTop: 10 }, actual: { fontFamily: FONT.bold, color: '#315f8c' }, weight: { fontFamily: FONT.regular, color: C.muted },
  minimum: { fontFamily: FONT.regular, color: '#b04a42', textAlign: 'right', marginTop: 7 }, empty: { backgroundColor: '#fff', padding: 20, borderRadius: 14, marginTop: 12 }, emptyT: { fontFamily: FONT.regular, color: C.muted, textAlign: 'center' },
});
