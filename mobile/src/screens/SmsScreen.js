import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput, TouchableOpacity } from '../components/AppText';
import { request } from '../api';
import { C, FONT } from '../theme';
import { faNum, enNum } from '../num';
import ActivityIndicator from '../components/PulseLoadingIndicator';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const normalizeMobile = (value) => {
  const n = enNum(String(value || '')).replace(/\s|-/g, '');
  if (/^09\d{9}$/.test(n)) return n;
  if (/^989\d{9}$/.test(n)) return `0${n.slice(2)}`;
  if (/^9\d{9}$/.test(n)) return `0${n}`;
  return '';
};

const uniqueMobiles = (items) => Array.from(new Set((items || []).map(normalizeMobile).filter(Boolean)));

export default function SmsScreen() {
  const [tpls, setTpls] = useState([]);
  const [lines, setLines] = useState([]);
  const [selectedLines, setSelectedLines] = useState([]);
  const [lineMobiles, setLineMobiles] = useState([]);
  const [manual, setManual] = useState([]);
  const [mInput, setMInput] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingRecipients, setLoadingRecipients] = useState(false);
  const [tplOnly, setTplOnly] = useState(false);
  const [quota, setQuota] = useState(null);
  const [error, setError] = useState('');
  const recipientRequest = useRef(0);

  useEffect(() => {
    Promise.all([
      request('/sms/config', { noStore: true }),
      request('/my/lines', { noStore: true }),
      request('/my/sms-quota-v2', { noStore: true }).catch(() => null),
    ]).then(([cfg, l, q]) => {
      setTpls(Array.isArray(cfg?.templates) ? cfg.templates : []);
      setTplOnly(!!cfg?.templates_only);
      setLines(Array.isArray(l) ? l : []);
      setQuota(q || null);
      setError('');
    }).catch(e => setError(e?.message || 'دریافت تنظیمات پیامک و خطوط ناموفق بود.')).finally(() => setLoading(false));
  }, []);

  const toggleLine = async (id) => {
    const serial = ++recipientRequest.current;
    const key = String(id);
    const next = selectedLines.includes(key)
      ? selectedLines.filter((x) => x !== key)
      : [...selectedLines, key];
    setSelectedLines(next);
    setLoadingRecipients(true);
    try {
      if (!next.length) {
        setLineMobiles([]);
        return;
      }
      const results = await Promise.all(next.map((lineId) =>
        request('/sms/drivers-by-line?line_id=' + encodeURIComponent(lineId), { noStore: true })
      ));
      if (serial !== recipientRequest.current) return;
      const mobiles = uniqueMobiles(results.flat().map((d) => d?.mobile || d?.phone || d?.mobile_number));
      setLineMobiles(mobiles);
      setError('');
    } catch (e) {
      if (serial === recipientRequest.current) { setLineMobiles([]); setError(e?.message || 'دریافت کامل مخاطبان خطوط ناموفق بود.'); }
    } finally {
      if (serial === recipientRequest.current) setLoadingRecipients(false);
    }
  };

  const addManual = () => {
    const mobile = normalizeMobile(mInput);
    if (!mobile) {
      Alert.alert('توجه', 'شماره موبایل را به صورت ۱۱ رقمی و با ۰ وارد کنید.');
      return;
    }
    setManual((prev) => uniqueMobiles([...prev, mobile]));
    setMInput('');
  };

  const removeManual = (mobile) => setManual((prev) => prev.filter((x) => x !== mobile));

  const recipients = useMemo(() => uniqueMobiles([...lineMobiles, ...manual]), [lineMobiles, manual]);
  const totalCount = recipients.length;
  const panelCount = quota?.panel_credit?.sendable_count ?? quota?.panel_credit?.approx_count;
  const unitCost = quota?.panel_credit?.unit_cost;

  const send = () => {
    if (!msg.trim()) {
      Alert.alert('خطا', tplOnly ? 'یک قالب پیامک را انتخاب کنید.' : 'متن پیامک را وارد یا یک قالب انتخاب کنید.');
      return;
    }
    if (!totalCount) {
      Alert.alert('خطا', 'حداقل یک خط انتخاب یا یک شماره موبایل وارد کنید.');
      return;
    }
    if (loadingRecipients || error) { Alert.alert('توجه', 'ابتدا دریافت کامل مخاطبان و تنظیمات پیامک را انجام دهید.'); return; }
    if (totalCount > 50) { Alert.alert('محدودیت ارسال', 'در هر نوبت حداکثر ۵۰ شماره قابل ارسال است. گیرندگان را به گروه‌های کوچک‌تر تقسیم کنید.'); return; }
    if (panelCount != null && totalCount > Number(panelCount)) {
      Alert.alert('اعتبار ناکافی', `تعداد گیرندگان (${faNum(totalCount)}) از ظرفیت فعلی پنل (${faNum(panelCount)} پیامک) بیشتر است.`);
      return;
    }
    Alert.alert('تأیید ارسال', `ارسال پیامک به ${faNum(totalCount)} شماره؟`, [
      { text: 'انصراف', style: 'cancel' },
      { text: 'ارسال', onPress: async () => {
        setBusy(true);
        try {
          const r = await request('/sms/send', {
            method: 'POST', queueIfOffline: false,
            body: { driver_ids: [], mobiles: recipients, message: msg.trim() },
          });
          if (!r?.ok) throw new Error('سرور ارسال پیامک را تأیید نکرد.');
          Alert.alert('انجام شد', `پیامک به ${faNum(r?.sent || 0)} شماره ارسال شد.`);
          setSelectedLines([]);
          setLineMobiles([]);
          setManual([]);
          const fresh = await request('/my/sms-quota-v2').catch(() => null);
          if (fresh) setQuota(fresh);
        } catch (e) {
          Alert.alert('خطا', e?.message || 'ارسال پیامک ناموفق بود.');
        } finally {
          setBusy(false);
        }
      } },
    ]);
  };

  if (loading) return <View style={s.center}><ActivityIndicator color={C.brand} /></View>;

  return (
    <ScrollView style={s.wrap} contentContainerStyle={s.content} persistentScrollbar>
      <View style={s.hero}><View style={s.heroRow}><MaterialCommunityIcons name="message-text-fast-outline" size={27} color="#f3d99f"/><Text style={s.heroTitle}>ارسال پیامک به رانندگان</Text></View><Text style={s.heroSub}>انتخاب خطوط، قالب پیام و گیرندگان</Text></View>
      {!!error && <View style={s.errorBox}><Text style={s.errorText}>{error}</Text><TouchableOpacity accessibilityRole="button" style={s.retry} onPress={() => { setError(''); setLoading(true); Promise.all([request('/sms/config', { noStore: true }), request('/my/lines', { noStore: true })]).then(([cfg,l]) => { setTpls(Array.isArray(cfg?.templates) ? cfg.templates : []); setTplOnly(!!cfg?.templates_only); setLines(Array.isArray(l) ? l : []); }).catch(e => setError(e?.message || 'دریافت تنظیمات ناموفق بود.')).finally(() => setLoading(false)); }}><Text style={s.retryText}>تلاش مجدد</Text></TouchableOpacity></View>}
      {quota && (
        <View style={s.creditBox}>
          <Text style={s.creditTitle}>اعتبار پنل پیامک</Text>
          <Text style={s.creditText}>
            {faNum(Number(quota?.panel_credit?.amount || 0).toLocaleString())} ریال
          </Text>
          {panelCount != null && (
            <Text style={s.capacityText}>
              ظرفیت قابل ارسال: {faNum(panelCount)} پیامک{unitCost ? ` — هر پیامک ${faNum(unitCost.toLocaleString())} ریال` : ''}
            </Text>
          )}
          {quota?.effective_limit > 0 ? (
            <Text style={s.limitText}>باقیمانده سهمیه امروز: {faNum(quota.remaining_today)}</Text>
          ) : null}
        </View>
      )}

      <Text style={s.label}>قالب پیامک</Text>
      {tpls.length ? (
        Object.entries(tpls.reduce((acc, t) => {
          const cat = t.category || 'عمومی';
          (acc[cat] ||= []).push(t);
          return acc;
        }, {})).map(([cat, items]) => (
          <View key={cat} style={s.templateGroup}>
            <Text style={s.category}>{cat}</Text>
            <View style={s.templateRow}>
              {items.map((t, i) => (
                <TouchableOpacity key={t.id || i} style={s.template} onPress={() => setMsg(t.body || '')}>
                  <Text style={s.templateText}>{t.title || `قالب ${i + 1}`}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))
      ) : <Text style={s.muted}>قالبی تعریف نشده است.</Text>}

      <Text style={s.label}>متن پیامک{tplOnly ? ' — فقط قالب‌ها' : ''}</Text>
      <TextInput
        style={[s.input, s.messageInput, tplOnly && s.disabledInput]}
        multiline
        value={msg}
        onChangeText={tplOnly ? undefined : setMsg}
        editable={!tplOnly}
        placeholder={tplOnly ? 'یک قالب را انتخاب کنید' : 'متن دلخواه پیامک…'}
        placeholderTextColor={C.muted}
      />
      <Text style={s.muted}>تعداد نویسه: {faNum(msg.length)} · برآورد پیامک فارسی: {faNum(Math.max(1, Math.ceil(msg.length / (msg.length <= 70 ? 70 : 67))))} بخش</Text>

      <View style={s.sectionHeader}>
        <Text style={s.label}>گیرندگان: {faNum(totalCount)} شماره</Text>
        <TouchableOpacity onPress={() => { recipientRequest.current += 1; setLoadingRecipients(false); setSelectedLines([]); setLineMobiles([]); setManual([]); setError(''); }}>
          <Text style={s.clear}>پاک‌کردن</Text>
        </TouchableOpacity>
      </View>

      <Text style={s.hint}>انتخاب مخاطبین فقط از طریق خط‌ها:</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.linesScroll} contentContainerStyle={s.linesRow}>
        {lines.map((line) => {
          const id = String(line.id);
          const on = selectedLines.includes(id);
          return (
            <TouchableOpacity key={id} style={[s.lineChip, on && s.lineChipOn]} onPress={() => toggleLine(line.id)}>
              <Text style={[s.lineText, on && s.lineTextOn]}>خط {faNum(line.code)}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      {loadingRecipients ? (
        <View style={s.loadingRow}><ActivityIndicator color={C.brand} /><Text style={s.muted}>در حال دریافت مخاطبین خطوط…</Text></View>
      ) : selectedLines.length ? (
        <Text style={s.summary}>از {faNum(selectedLines.length)} خط، {faNum(lineMobiles.length)} شماره یکتا انتخاب شده است.</Text>
      ) : (
        <Text style={s.muted}>هیچ خطی انتخاب نشده است.</Text>
      )}

      <Text style={s.label}>افزودن شماره موبایل</Text>
      <View style={s.manualRow}>
        <TextInput style={[s.input, s.manualInput]} value={mInput} onChangeText={setMInput} keyboardType="number-pad" placeholder="09xxxxxxxxx" placeholderTextColor={C.muted} />
        <TouchableOpacity style={s.addButton} onPress={addManual}><Text style={s.addText}>افزودن</Text></TouchableOpacity>
      </View>
      {manual.length > 0 && (
        <View style={s.manualWrap}>
          {manual.map((mobile) => (
            <TouchableOpacity key={mobile} style={s.manualChip} onPress={() => removeManual(mobile)}>
              <Text style={s.manualText}>{mobile} ×</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <TouchableOpacity style={[s.sendButton, (busy || loadingRecipients || !!error) && s.disabledButton]} disabled={busy || loadingRecipients || !!error} onPress={send} accessibilityRole="button">
        <Text style={s.sendText}>{busy ? 'در حال ارسال…' : `ارسال به ${faNum(totalCount)} شماره`}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  errorBox: { backgroundColor: '#fff1f1', borderColor: '#f3b8c0', borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 12 },
  errorText: { color: '#982b3d', fontFamily: FONT.regular, textAlign: 'right', lineHeight: 22 },
  retry: { minHeight: 44, alignSelf: 'flex-end', paddingHorizontal: 14, justifyContent: 'center' },
  retryText: { color: C.brand, fontFamily: FONT.bold },
  wrap: { flex: 1, backgroundColor: '#f3f8f6' },
  hero:{backgroundColor:'#075f51',borderRadius:16,padding:16,marginBottom:14,elevation:2},heroRow:{flexDirection:'row-reverse',alignItems:'center',gap:10},heroTitle:{fontFamily:FONT.bold,color:'#fff',fontSize:19,textAlign:'right',flex:1},heroSub:{fontFamily:FONT.regular,color:'#e2f2e9',fontSize:12,textAlign:'right',marginTop:7},
  content: { padding: 14, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.paper },
  creditBox: { backgroundColor: '#e5f3ec', borderRadius: 17, padding: 16, marginBottom: 10, borderWidth:1,borderColor:'#cfe6d8' },
  creditTitle: { fontFamily: FONT.bold, fontSize: 13, color: C.ink, textAlign: 'right' },
  creditText: { fontFamily: FONT.bold, fontSize: 18, color: C.brand, textAlign: 'right', marginTop: 2 },
  capacityText: { fontFamily: FONT.regular, fontSize: 12, color: C.ink, textAlign: 'right', marginTop: 4 },
  limitText: { fontFamily: FONT.regular, fontSize: 11, color: '#b66a00', textAlign: 'right', marginTop: 3 },
  label: { fontFamily: FONT.bold, fontSize: 14, color: C.ink, textAlign: 'right', marginTop: 14, marginBottom: 6 },
  templateGroup: { marginBottom: 6 },
  category: { fontFamily: FONT.bold, color: C.muted, fontSize: 11, textAlign: 'right', marginBottom: 4 },
  templateRow: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 7 },
  template: { borderWidth: 1, borderColor: '#d7e8df', backgroundColor: '#fff', borderRadius: 13, paddingHorizontal: 12, paddingVertical: 10 },
  templateText: { fontFamily: FONT.regular, color: C.ink, fontSize: 12 },
  input: { borderWidth: 1, borderColor: '#cddfd4', borderRadius: 14, backgroundColor: '#fff', color: C.ink, fontFamily: FONT.regular, textAlign: 'right', paddingHorizontal: 12, paddingVertical: 11 },
  messageInput: { minHeight: 92, textAlignVertical: 'top' },
  disabledInput: { backgroundColor: '#f0f0f2', color: C.muted },
  muted: { fontFamily: FONT.regular, color: C.muted, fontSize: 13, textAlign: 'right', marginTop: 5 },
  sectionHeader: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  clear: { fontFamily: FONT.bold, color: C.danger || '#b3261e', fontSize: 12 },
  hint: { fontFamily: FONT.regular, color: C.ink, fontSize: 13, textAlign: 'right', marginBottom: 7 },
  linesScroll: { marginBottom: 3 },
  linesRow: { flexDirection: 'row-reverse', gap: 7 },
  lineChip: { borderWidth: 1, borderColor: C.border, backgroundColor: '#fff', borderRadius: 18, paddingHorizontal: 13, paddingVertical: 8 },
  lineChipOn: { backgroundColor: C.brand, borderColor: C.brand },
  lineText: { fontFamily: FONT.bold, color: C.ink, fontSize: 12 },
  lineTextOn: { color: '#fff' },
  loadingRow: { alignItems: 'center', paddingVertical: 12 },
  summary: { fontFamily: FONT.regular, color: C.ink, fontSize: 11, textAlign: 'right', marginTop: 5 },
  manualRow: { flexDirection: 'row-reverse', gap: 7 },
  manualInput: { flex: 1 },
  addButton: { backgroundColor: C.brand, borderRadius: 9, justifyContent: 'center', paddingHorizontal: 14 },
  addText: { fontFamily: FONT.bold, color: '#fff', fontSize: 12 },
  manualWrap: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  manualChip: { backgroundColor: '#fff', borderWidth: 1, borderColor: C.border, borderRadius: 15, paddingHorizontal: 9, paddingVertical: 6 },
  manualText: { fontFamily: FONT.regular, color: C.ink, fontSize: 11 },
  sendButton: { backgroundColor: '#075f51', borderRadius: 16, paddingVertical: 16, minHeight:52,alignItems: 'center', marginTop: 18, elevation:2 },
  disabledButton: { opacity: 0.6 },
  sendText: { fontFamily: FONT.bold, color: '#fff', fontSize: 14 },
});
