import React, { useCallback, useEffect, useState } from 'react';
import { View, ScrollView, Switch, StyleSheet, Alert } from 'react-native';
import { Text, TextInput, TouchableOpacity } from '../components/AppText';
import { request } from '../api';
import {useAuth} from '../auth';
import {readExpiryPreferences,saveExpiryPreferences} from '../expiryDisplayPreferences';
import { C, FONT } from '../theme';
import ActivityIndicator from '../components/PulseLoadingIndicator';

const TYPE_ROWS = [
  ['taxi_license', 'پایان اعتبار پروانه تاکسیرانی'],
  ['operation_license', 'پایان اعتبار پروانه بهره‌برداری'],
  ['technical_inspection', 'پایان اعتبار معاینه فنی'],
  ['third_party_insurance', 'پایان اعتبار بیمه شخص ثالث'],
];

export default function ExpiryNotificationSettingsScreen() {
  const {user}=useAuth();
  const [cfg, setCfg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dirty, setDirty] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const stored=await readExpiryPreferences(user?.id);
      if(stored)setCfg(stored);
      const data = await request('/my/expiry-notification-settings', { noStore: true,queueIfOffline:false });
      if (!data || typeof data !== 'object' || !data.types) throw new Error('پاسخ تنظیمات نامعتبر است.');
      setCfg(data);
      await saveExpiryPreferences(user?.id,data);
      setDirty(false);
    } catch (e) {
      setError(e?.message || 'دریافت تنظیمات ناموفق بود.');
    } finally { setLoading(false); }
  }, [user?.id]);

  useEffect(() => { load(); }, [load]);

  function setType(key, value) {
    setDirty(true);
    setCfg(prev => ({ ...prev, types: { ...(prev?.types || {}), [key]: value } }));
  }

  function numeric(name, value) {
    const clean = String(value || '').replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 1776)).replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632)).replace(/[^0-9]/g, '').slice(0, 3);
    setDirty(true);
    setCfg(prev => ({ ...prev, [name]: clean }));
  }

  async function save() {
    if (busy || !cfg) return;
    setBusy(true);
    try {
      const body = {
        types: cfg.types,
        check_days: Math.max(0, Math.min(365, Number(cfg.check_days || 0))),
        repeat_days: Math.max(1, Math.min(365, Number(cfg.repeat_days || 30))),
      };
      await saveExpiryPreferences(user?.id,body);
      const saved = await request('/my/expiry-notification-settings', { method: 'POST', body,queueIfOffline:true });
      setCfg(saved?.queued?body:saved);
      setDirty(false);
      Alert.alert(saved?.queued?'در صف ارسال':'ذخیره شد',saved?.queued?'انتخاب‌های شما روی این گوشی اعمال و برای همگام‌سازی با سرور در صف ذخیره شد.':'تنظیمات اعلان‌های پایان اعتبار ذخیره شد.');
    } catch (e) {
      Alert.alert('خطا', e.message || 'ذخیره تنظیمات ناموفق بود.');
    } finally { setBusy(false); }
  }

  if (!cfg) return <View style={s.center}>{loading ? <ActivityIndicator size={90} message="در حال دریافت تنظیمات اعلان‌ها…" /> : <><Text accessibilityLiveRegion="polite" style={s.error}>{error || 'تنظیمات دریافت نشد.'}</Text><TouchableOpacity accessibilityRole="button" onPress={load} style={s.button}><Text style={s.buttonText}>تلاش دوباره</Text></TouchableOpacity></>}</View>;

  return (
    <ScrollView persistentScrollbar={true} style={s.page} contentContainerStyle={s.content}>
      <Text style={s.help}>اعلان‌ها فقط برای رانندگان و خودروهای خطوطی نمایش داده می‌شوند که کاربر به آن‌ها دسترسی دارد.</Text>
      {error ? <View accessibilityLiveRegion="polite" style={s.errorBox}><Text style={s.error}>{error}</Text><TouchableOpacity accessibilityRole="button" onPress={load} disabled={loading || busy}><Text style={s.retry}>{loading ? 'در حال دریافت…' : 'دریافت دوباره تنظیمات'}</Text></TouchableOpacity></View> : null}
      <View style={s.card}>
        <Text style={s.heading}>نوع اعلان‌های فعال</Text>
        {TYPE_ROWS.map(([key, label]) => (
          <View key={key} style={s.row}>
            <Switch accessibilityLabel={label} disabled={busy} value={cfg.types?.[key] !== false} onValueChange={v => setType(key, v)} />
            <Text style={s.label}>{label}</Text>
          </View>
        ))}
      </View>

      <View style={s.card}>
        <Text style={s.heading}>دوره بررسی</Text>
        <Text style={s.desc}>چند روز مانده به پایان اعتبار، اعلان نمایش داده شود. مقدار صفر یعنی فقط موارد منقضی‌شده.</Text>
        <TextInput accessibilityLabel="روزهای مانده به پایان اعتبار" editable={!busy} maxLength={3} style={s.input} keyboardType="number-pad" value={String(cfg.check_days ?? '')} onChangeText={v => numeric('check_days', v)} textAlign="center" />
        <Text style={s.unit}>روز مانده به انقضا</Text>
      </View>

      <View style={s.card}>
        <Text style={s.heading}>ارسال مجدد پس از خواندن</Text>
        <Text style={s.desc}>وقتی اعلان خوانده شود، تا این تعداد روز دوباره برای همان راننده یا خودرو نمایش داده نمی‌شود.</Text>
        <TextInput accessibilityLabel="فاصله تکرار اعلان بر حسب روز" editable={!busy} maxLength={3} style={s.input} keyboardType="number-pad" value={String(cfg.repeat_days ?? '')} onChangeText={v => numeric('repeat_days', v)} textAlign="center" />
        <Text style={s.unit}>روز؛ پیش‌فرض ۳۰ روز</Text>
      </View>

      <TouchableOpacity accessibilityRole="button" style={[s.button, busy && { opacity: .6 }]} disabled={busy} onPress={save}>
        <Text style={s.buttonText}>{busy ? 'در حال ذخیره…' : dirty ? 'ذخیره تغییرات' : 'ذخیره تنظیمات'}</Text>
      </TouchableOpacity>
      {dirty ? <Text style={s.unsaved}>تغییرات هنوز ذخیره نشده‌اند.</Text> : null}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.paper }, content: { padding: 16, paddingBottom: 48 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.paper, padding: 24 },
  errorBox: { borderWidth: 1, borderColor: '#fecaca', borderRadius: 14, backgroundColor: '#fff7f7', padding: 14, marginBottom: 14 },
  error: { color: '#9f1d1d', fontFamily: FONT.regular, textAlign: 'center', lineHeight: 23, marginBottom: 12 },
  retry: { color: C.brand, fontFamily: FONT.bold, textAlign: 'center', padding: 12 },
  unsaved: { color: C.muted, fontFamily: FONT.regular, textAlign: 'center', marginTop: 10 },
  help: { fontFamily: FONT.regular, color: C.muted, textAlign: 'right', lineHeight: 23, marginBottom: 12 },
  card: { backgroundColor: '#fff', borderColor: C.line, borderWidth: 1, borderRadius: 18, padding: 17, marginBottom: 12 },
  heading: { fontFamily: FONT.bold, color: C.ink, textAlign: 'right', fontSize: 15, marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#eef1f4' },
  label: { flex: 1, fontFamily: FONT.regular, color: C.ink, textAlign: 'right', marginLeft: 12 },
  desc: { fontFamily: FONT.regular, color: C.muted, textAlign: 'right', lineHeight: 22 },
  input: { alignSelf: 'center', minWidth: 120, marginTop: 12, backgroundColor: '#f7f8fa', borderColor: C.line, borderWidth: 1, borderRadius: 10, padding: 10, fontFamily: FONT.bold, color: C.ink, fontSize: 18 },
  unit: { fontFamily: FONT.regular, color: C.muted, textAlign: 'center', marginTop: 7 },
  button: { backgroundColor: C.brand, borderRadius: 12, padding: 16, minHeight: 48, alignItems: 'center', marginTop: 4 },
  buttonText: { color: '#fff', fontFamily: FONT.bold },
});
