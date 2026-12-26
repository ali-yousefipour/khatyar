import { useSafeAreaInsets } from 'react-native-safe-area-context';
import React, { useState, useEffect, useMemo } from 'react';
import {useAuth} from '../auth';
import {getAppConfig} from '../appconfig';
import {applyManualRequestLocally, getProvisionalManual, reconcileProvisionalManual} from '../manualAttendance';
import {pending as pendingOfflineRequests} from '../offline';
import { View, StyleSheet, ScrollView, Alert, Modal, useWindowDimensions } from 'react-native';
import { Text, TextInput, TouchableOpacity } from '../components/AppText';
import Image from '../components/CachedImage';
import { ImagePicker, launchCamera, launchLibrary, requestCameraAccess } from '../cameraLock';
import { compressToDataUri } from '../img';
import * as DocumentPicker from 'expo-document-picker';
import { request, cachedValue } from '../api';
import { C, FONT } from '../theme';
import JDatePicker, { jLabel } from '../components/JDatePicker';
import TimePicker from '../components/TimePicker';
import ActivityIndicator from '../components/PulseLoadingIndicator';
import { g2j, jToday } from '../jdate';
import { MaterialCommunityIcons } from '@expo/vector-icons';

// فیلد تاریخ شمسی (فقط از تقویم) — مقدار شمسی YYYY-MM-DD برمی‌گرداند
function JDateField({ label, value, onPick }) {
  const [open, setOpen] = React.useState(false);
  const FA = '۰۱۲۳۴۵۶۷۸۹'; const fa = (s) => String(s).replace(/[0-9]/g, (d) => FA[+d]);
  const show = value ? fa(value) : 'انتخاب تاریخ';
  return (
    <View style={{ marginTop: 10 }}>
      <Text style={pf.label}>{label}</Text>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={`${label}، ${value ? fa(value) : 'انتخاب نشده'}`} style={pf.btn} onPress={() => setOpen(true)}>
        <Text style={[pf.btnTxt, !value && { color: C.muted }]}>{show}</Text><MaterialCommunityIcons name="calendar-month-outline" size={20} color={C.brand}/>
      </TouchableOpacity>
      <JDatePicker visible={open} onClose={() => setOpen(false)} initial={value || null}
        onSelect={(d) => onPick(`${d.jy}-${String(d.jm).padStart(2, '0')}-${String(d.jd).padStart(2, '0')}`)} />
    </View>
  );
}
function TimeField({ label, value, onPick }) {
  const [open, setOpen] = React.useState(false);
  const FA = '۰۱۲۳۴۵۶۷۸۹'; const fa = (s) => String(s).replace(/[0-9]/g, (d) => FA[+d]);
  return (
    <View style={{ marginTop: 10 }}>
      <Text style={pf.label}>{label}</Text>
      <TouchableOpacity style={pf.btn} onPress={() => setOpen(true)}>
        <Text style={[pf.btnTxt, !value && { color: C.muted }]}>{value ? fa(value) : 'انتخاب ساعت'}</Text><MaterialCommunityIcons name="clock-time-four-outline" size={20} color={C.brand}/>
      </TouchableOpacity>
      <TimePicker visible={open} onClose={() => setOpen(false)} initial={value} label={label} onSelect={onPick} />
    </View>
  );
}
const pf = StyleSheet.create({
  label: { fontFamily: FONT.regular, color: C.muted, fontSize: 13, marginBottom: 6, textAlign: 'right' },
  btn: { backgroundColor: '#fff', borderColor: C.line, borderWidth: 1, borderRadius: 12, padding: 13, flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center' },
  btnTxt: { fontFamily: FONT.bold, color: C.ink, fontSize: 14 },
});


const TYPES = [
  { k: 'annual', t: 'مرخصی استحقاقی', units: true },
  { k: 'sick', t: 'مرخصی استعلاجی', units: true, attach: true },
  { k: 'mission', t: 'ماموریت', units: true },
  { k: 'overtime', t: 'اضافه‌کار', units: true },
  { k: 'manual', t: 'تردد دستی', manual: true },
];

function AnnualLeaveStatus({ balance }) {
  const daily = balance?.balance?.annual_daily || {};
  const hourly = balance?.balance?.annual_hourly || {};
  const snapshot = balance?.official_snapshot;
  const current = balance?.annual_current;
  const hasDailyLimit = [daily.cap_month, daily.cap_year].some((v) => v != null && Number(v) > 0);
  const hasHourlyLimit = [hourly.cap_month, hourly.cap_year].some((v) => v != null && Number(v) > 0);
  const fmt = (value, unit, unlimited = false) => {
    if (value == null) return unlimited ? 'نامحدود' : '—';
    if (value === '' || !Number.isFinite(Number(value))) return '—';
    return `${Number(value).toLocaleString('fa-IR', { maximumFractionDigits: 1 })} ${unit}`;
  };
  const fmtDuration = (value) => {
    if (value == null || !Number.isFinite(Number(value))) return '—';
    const minutes = Math.round(Number(value));
    const absolute = Math.abs(minutes);
    const sign = minutes < 0 ? 'منفی ' : '';
    return `${sign}${Math.floor(absolute / 60).toLocaleString('fa-IR')} ساعت و ${(absolute % 60).toLocaleString('fa-IR',{minimumIntegerDigits:2,useGrouping:false})} دقیقه`;
  };
  const exact = (data, key, unit, unlimited=false) => Object.prototype.hasOwnProperty.call(data,key+'_min') ? (data[key+'_min']==null ? (unlimited?'نامحدود':'—') : fmtDuration(data[key+'_min'])) : fmt(data[key],unit,unlimited);
  const unitSummary = (label, data, unit) => (
    <View key={label} style={s.leaveUnit}>
      <Text style={s.leaveUnitTitle}>{label}</Text>
      <Text style={s.leaveLine}>مصرف قطعی ماه جاری: <Text style={s.leaveValue}>{exact(data, 'used_month', unit)}</Text></Text>
      <Text style={s.leaveLine}>در انتظار تأیید این ماه: <Text style={s.leavePending}>{exact(data, 'pending_month', unit)}</Text></Text>
      <Text style={s.leaveLine}>مصرف قطعی سال: <Text style={s.leaveValue}>{exact(data, 'used_year', unit)}</Text></Text>
      <Text style={s.leaveLine}>در انتظار تأیید: <Text style={s.leavePending}>{exact(data, 'pending_year', unit)}</Text></Text>
      <Text style={s.leaveLine}>مانده سهمیه سال: <Text style={s.leaveValue}>{exact(data, 'left_year', unit, true)}</Text></Text>
      <Text style={s.leaveLine}>مانده مجاز ماه جاری: <Text style={s.leaveValue}>{exact(data, 'left_month', unit, true)}</Text></Text>
    </View>
  );
  const hasUsage = [daily,hourly].some(x=>['used_month','used_year','pending_month','pending_year'].some(key=>Number(x[key])>0));
  const hasLimit = hasDailyLimit || hasHourlyLimit || hasUsage;
  if (!hasLimit && !snapshot && !current) return <Text style={s.leaveHint}>گزارش رسمی مرخصی یا سهمیهٔ قابل دریافت برای این کاربر وجود ندارد.</Text>;
  return (
    <View>
      {current ? <View style={s.leaveUnit}>
        {[['مانده فعلی',current.remaining_min,'پس از کسر مصرف قطعی'],['قابل درخواست',current.available_min,'پس از کسر رزرو آینده و درخواست‌های در انتظار']].map(([label,value,hint]) => (
          <View key={label} style={s.leaveMetric}>
            <Text style={s.leaveMetricLabel}>{label}</Text>
            <Text style={[s.leaveMetricNumber, Number(value)<0 && s.leaveNegative]}>{fmtDuration(value)}</Text>
            <Text style={s.leaveHint}>{hint}</Text>
          </View>
        ))}
        <Text style={s.leaveUnitTitle}>جزئیات استحقاق و مصرف</Text>
        {[['مانده مبنا',current.base_balance_min],['استحقاق افزوده',current.accrued_min],['مصرف قطعی سال جاری',current.used_current_year_min],['مصرف قطعی پس از مبنا',current.used_after_snapshot_min],['مرخصی تأییدشده آینده',current.approved_future_min],['در انتظار تأیید',current.pending_min]].map(([label,value]) => (
          <View key={label} style={s.leaveDetail}>
            <Text style={s.leaveDetailLabel}>{label}</Text>
            <Text style={s.leaveDetailValue}>{fmtDuration(value)}</Text>
          </View>
        ))}
        <Text style={s.leaveHint}>استحقاق هر ماه: {fmtDuration(current.monthly_accrual_min)}؛ شامل سهم کامل ماه جاری. درخواست در انتظار، مصرف قطعی نیست.</Text>
      </View> : null}
      {snapshot ? (
        <View style={s.leaveUnit}>
          <Text style={s.leaveUnitTitle}>آخرین گزارش رسمی مرخصی</Text>
          <Text style={s.leaveLine}>ماه — مجاز: <Text style={s.leaveValue}>{fmtDuration(snapshot.monthly_allowed_min)}</Text></Text>
          <Text style={s.leaveLine}>ماه — مصرف‌شده: <Text style={s.leaveValue}>{fmtDuration(snapshot.monthly_used_min)}</Text></Text>
          <Text style={s.leaveLine}>ماه — باقی‌مانده: <Text style={s.leaveValue}>{fmtDuration(snapshot.monthly_balance_min)}</Text></Text>
          <Text style={s.leaveLine}>سال — مجاز: <Text style={s.leaveValue}>{fmtDuration(snapshot.yearly_allowed_min)}</Text></Text>
          <Text style={s.leaveLine}>سال — مصرف‌شده: <Text style={s.leaveValue}>{fmtDuration(snapshot.yearly_used_min)}</Text></Text>
          <Text style={s.leaveLine}>سال — باقی‌مانده: <Text style={s.leaveValue}>{fmtDuration(snapshot.yearly_balance_min)}</Text></Text>
        </View>
      ) : null}
      {hasLimit ? (
        <View>
          <Text style={s.leaveHint}>محدودیت ثبت درخواست طبق سیاست کاری؛ این اعداد به مانده استحقاق اضافه نمی‌شوند. هر روز مرخصی در محاسبات سامانه ۸ ساعت است.</Text>
          {unitSummary('کنترل سقف مدت درخواست‌ها', hourly, 'ساعت')}
          <Text style={s.leaveHint}>مصرف قطعی فقط درخواست‌های تأییدشده است؛ درخواست‌های در انتظار جدا نمایش داده می‌شوند و در محاسبهٔ ماندهٔ سهمیهٔ سامانه لحاظ شده‌اند.</Text>
        </View>
      ) : null}
    </View>
  );
}

const faDigits = (value) => String(value ?? '').replace(/[0-9]/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
const requestDate = (r) => String(r.the_date || r.from_jdate || r.created_at || '').slice(0, 10).replace(/\//g, '-');
const requestPerson = (r) => r.approver_name || r.approved_by_name || r.decided_by_name || r.reviewer_name || r.approver?.name || r.approval?.approver_name || '';
const pendingPerson = (r) => r.pending_approver_name || r.next_approver_name || r.assigned_to_name || r.current_approver_name || r.approver_name || r.approver?.name || '';
const rejectionNote = (r) => r.rejection_reason || r.reject_reason || r.decision_note || r.approver_note || r.approval?.note || '';
const manualTimeSummary = (r) => {
  if (r.type !== 'manual') return '';
  const entry = r.in_time ? `ورود ${faDigits(r.in_time)}` : '';
  const exit = r.out_time ? `خروج ${faDigits(r.out_time)}` : '';
  return [entry, exit].filter(Boolean).join(' · ') || 'ساعت تردد ثبت نشده';
};
const STATUS = { queued: ['در صف ارسال آفلاین', '#a16207'], pending: ['در انتظار بررسی', '#cc7a14'], approved: ['تأییدشده', '#0d7a5f'], rejected: ['ردشده', '#d63b54'], canceled: ['لغوشده', '#64748b'] };

function SubstituteReservation({ item }) {
  if (item.type !== 'annual' || item.unit === 'hourly' || !item.substitute_user_id) return null;
  const reservation = item.substitute_reservation;
  const state = item.status === 'approved' ? 'تأیید نهایی' : item.status === 'pending' ? 'رزرو در انتظار تأیید' : 'رزرو غیرفعال';
  return <View style={s.approvalTimeline}>
    <Text style={s.approvalTitle}>اطلاعات نیروی جایگزین</Text>
    <Text style={s.approvalName}>نیروی جایگزین: {item.substitute_name || 'نام ثبت نشده'}{reservation?.substitute_role ? ' — ' + reservation.substitute_role : ''}</Text>
    <Text style={s.approvalName}>رزروکننده: {reservation?.reserved_by_name || 'در سوابق قدیمی ثبت نشده'}{reservation?.reserved_by_role ? ' — ' + reservation.reserved_by_role : ''}</Text>
    <Text style={s.approvalDate}>بازه: {faDigits(reservation?.from_date || item.from_jdate)} تا {faDigits(reservation?.to_date || item.to_jdate || item.from_jdate)}</Text>
    <Text style={s.approvalNote}>{state}</Text>
  </View>;
}

function ApprovalTimeline({ item }) {
  const steps = Array.isArray(item.approval_steps) ? item.approval_steps : [];
  const current = item.status === 'pending' ? pendingPerson(item) : '';
  const finalName = requestPerson(item);
  const events = steps.map(step => ({ ...step, label: step.decision === 'rejected' ? 'رد کرده' : step.decision === 'forwarded' ? 'تأیید و به مسئول بعد ارجاع داده' : 'تأیید نهایی کرده', color: step.decision === 'rejected' ? C.danger : C.ok }));
  const upcoming = Array.isArray(item.upcoming_approvers) ? item.upcoming_approvers : [];
  if (!steps.length && item.status === 'approved' && finalName) events.push({ actor_name: finalName, label: 'تأیید نهایی کرده', color: C.ok, legacy: true });
  if (!steps.length && item.status === 'rejected' && finalName) events.push({ actor_name: finalName, label: 'رد کرده', color: C.danger, legacy: true });
  return <View style={s.approvalTimeline}>
    <Text style={s.approvalTitle}>مسیر بررسی و تأیید</Text>
    {events.map((step, i) => <View key={i} style={s.approvalEvent}><MaterialCommunityIcons name={step.decision === 'rejected' ? 'close-circle' : 'check-circle'} size={18} color={step.color}/><View style={{ flex:1 }}><Text style={s.approvalName}>{step.actor_name || 'نام مسئول موجود نیست'} <Text style={{ color:step.color }}>{step.label}</Text></Text>{step.created_at ? <Text style={s.approvalDate}>{faDigits(step.created_at)}</Text> : null}{step.note ? <Text style={s.approvalNote}>{step.note}</Text> : null}</View></View>)}
    {item.status === 'pending' && upcoming.length ? upcoming.map((person, index) => <View key={`upcoming-${person.user_id || index}`} style={s.approvalEvent}><MaterialCommunityIcons name={index===0?'clock-outline':'progress-clock'} size={18} color={index===0?'#bc7816':C.slate}/><View style={{flex:1}}><Text style={s.approvalName}>{person.name || 'نام مسئول ثبت نشده'}</Text><Text style={s.approvalDate}>{index===0?'در انتظار بررسی و تأیید این مسئول':'در مرحله بعد؛ هنوز بررسی نکرده است'}</Text></View></View>) : null}
    {item.status === 'pending' && !upcoming.length ? <View style={s.approvalEvent}><MaterialCommunityIcons name="clock-outline" size={18} color="#bc7816"/><Text style={[s.approvalName, { flex:1 }]}>در انتظار بررسی: {current || 'نام مسئول از سرور دریافت نشده است'}</Text></View> : null}
    {item.status==='pending' && item.approval_mode==='hierarchical' && !upcoming.length ? <Text style={s.approvalLegacy}>نام مسئولان مراحل بعد هنوز از سرور مشخص نشده است.</Text> : null}
    {!steps.length && <Text style={s.approvalLegacy}>تاریخچه مراحل قبلی این درخواست در سامانه ثبت نشده است؛ فقط وضعیت فعلی و آخرین مسئول قابل نمایش است.</Text>}
  </View>;
}

// تبدیل Date → رشتهٔ شمسی YYYY-MM-DD بدون وابستگی به Intl/Hermes
function toJ(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  const [jy, jm, jd] = g2j(date.getFullYear(), date.getMonth() + 1, date.getDate());
  return `${jy}-${String(jm).padStart(2, '0')}-${String(jd).padStart(2, '0')}`;
}
const todayJ = () => { const [y, m, d] = jToday(); return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; };

export default function RequestsScreen({ route }) {
  const initialType = route?.params?.initialType;
  const initialDate = route?.params?.initialDate;
  const [tab, setTab] = useState('new');
  return (
    <View style={s.wrap}>
      <View style={s.tabbar}>
        <TouchableOpacity style={[s.tab, tab === 'new' && s.tabOn]} onPress={() => setTab('new')}><Text style={[s.tabT, tab === 'new' && s.tabTOn]}>ثبت درخواست</Text></TouchableOpacity>
        <TouchableOpacity style={[s.tab, tab === 'list' && s.tabOn]} onPress={() => setTab('list')}><Text style={[s.tabT, tab === 'list' && s.tabTOn]}>درخواست‌های من</Text></TouchableOpacity>
      </View>
      {tab === 'new' ? <NewRequest onDone={() => setTab('list')} initialType={initialType} initialDate={initialDate} /> : <MyRequests />}
    </View>
  );
}

function NewRequest({ onDone, initialType, initialDate }) {
  const leaveInsets=useSafeAreaInsets();
  const {user}=useAuth();
  const submitInFlight=React.useRef(false);
  const requestUserId=React.useRef(user?.id);
  requestUserId.current=user?.id;
  const [manualSelfiePolicy,setManualSelfiePolicy]=useState(null);
  const manualSelfieRequired=manualSelfiePolicy?.userId===user?.id ? manualSelfiePolicy?.required ?? null : null;
  const [type, setType] = useState(['annual','sick','mission','overtime','manual'].includes(initialType) ? initialType : 'annual');
  const [unit, setUnit] = useState('daily');
  const [fromJ, setFromJ] = useState(() => initialDate || todayJ());
  const [toJd, setToJd] = useState(() => initialDate || todayJ());
  const [theDate, setTheDate] = useState(() => initialDate || todayJ());
  const [fromTime, setFromTime] = useState('08:00');
  const [toTime, setToTime] = useState('12:00');
  const [inTime, setInTime] = useState('08:00');
  const [outTime, setOutTime] = useState('14:00');
  const [manualKind, setManualKind] = useState('both');
  const [reason, setReason] = useState('');
  const [attach, setAttach] = useState(null);
  const [selfie, setSelfie] = useState(null);
  const [busy, setBusy] = useState(false);
  const [subs, setSubs] = useState([]);          // نیروهای جایگزین در دسترس
  const [sub, setSub] = useState(null);          // جایگزین انتخاب‌شده
  const [subOpen, setSubOpen] = useState(false);
  const [subLoading, setSubLoading] = useState(false);
  const substituteLoadEpoch=React.useRef(0);
  const [leavePolicyReady,setLeavePolicyReady]=useState(false);
  const [leavePolicyLoading,setLeavePolicyLoading]=useState(false);
  const [leavePolicyError,setLeavePolicyError]=useState('');
  const [leavePolicyRetry,setLeavePolicyRetry]=useState(0);
  const [leaveStatusOpen, setLeaveStatusOpen] = useState(false);
  const [leaveBalance, setLeaveBalance] = useState(null);
  const [leaveBalanceLoading, setLeaveBalanceLoading] = useState(false);
  const [leaveBalanceError, setLeaveBalanceError] = useState('');
  const leaveLoadEpoch = React.useRef(0);
  const closeLeaveStatus = () => {
    ++leaveLoadEpoch.current;
    setLeaveStatusOpen(false);
  };
  useEffect(() => () => { ++leaveLoadEpoch.current; }, [user?.id]);
  const openLeaveStatus = async () => {
    const epoch = ++leaveLoadEpoch.current;
    setLeaveStatusOpen(true);
    setLeaveBalance(null);
    setLeaveBalanceLoading(true);
    setLeaveBalanceError('');
    try {
      const result = await request('/my/leave-balance', { noStore: true, forceNetwork: true, queueIfOffline: false });
      if (epoch === leaveLoadEpoch.current) setLeaveBalance(result);
    } catch (e) {
      if (epoch === leaveLoadEpoch.current) setLeaveBalanceError(e.message || 'دریافت وضعیت مرخصی ناموفق بود.');
    } finally {
      if (epoch === leaveLoadEpoch.current) setLeaveBalanceLoading(false);
    }
  };
  const [subExempt,setSubExempt]=useState(null);
  const [reqSub, setReqSub] = useState(false);   // آیا جایگزین الزامی است
  const cfg = TYPES.find((t) => t.k === type);
  // Hourly leave never needs a substitute. Daily leave uses the user-specific
  // server rule (substitute employees exempt, except Samen / entry-gateway zones).
  const needsSubstitute = subExempt===false && type === 'annual' && unit === 'daily';

  // وقتی صفحه از «عملکرد روزانه» باز می‌شود، همان روز و نوع درخواست را مستقیماً آماده کن.
  useEffect(() => {
    if (initialType && ['annual','sick','mission','overtime','manual'].includes(initialType)) setType(initialType);
    if (initialDate) { setTheDate(initialDate); setFromJ(initialDate); setToJd(initialDate); }
  }, [initialType, initialDate]);

  // بارگذاری تنظیم الزام جایگزین
  useEffect(() => {
    let active = true;
    setReqSub(false);setSubExempt(null);setLeavePolicyReady(false);setLeavePolicyLoading(true);setLeavePolicyError('');setManualSelfiePolicy(null);setSelfie(null);
    const applyManualPolicy = (c) => {
      if(active && typeof c?.manual_attendance_selfie === 'boolean')
        setManualSelfiePolicy({userId:user?.id,required:c.manual_attendance_selfie});
    };
    const applyLeavePolicy = (c) => {
      if(typeof c?.leave_require_substitute!=='boolean'||typeof c?.leave_substitute_exempt!=='boolean')return false;
      setReqSub(c.leave_require_substitute);setSubExempt(c.leave_substitute_exempt);setLeavePolicyReady(true);
      applyManualPolicy(c);
      return true;
    };
    // Force a fresh policy read and retain the account-scoped API cache for offline requests.
    request('/my/app-config', { forceNetwork: true, queueIfOffline: false })
      .then((c) => {if(active&&!applyLeavePolicy(c))throw new Error('سیاست مرخصی از سرور کامل دریافت نشد.');})
      .catch(async (e) => {
        if(!active)return;
        if(Number(e?.status)===401||Number(e?.status)===403){setLeavePolicyError('نشست معتبر نیست؛ دوباره وارد سامانه شوید.');return;}
        const cached=await cachedValue('/my/app-config').catch(()=>null);
        if(!active)return;
        if(applyLeavePolicy(cached))return;
        setLeavePolicyError('سیاست منطقه و الزام جایگزین دریافت نشد. برای ادامه دوباره تلاش کنید.');
      }).finally(()=>{if(active)setLeavePolicyLoading(false);});
    return () => { active = false; };
  }, [user?.id,leavePolicyRetry]);

  // وقتی بازهٔ تاریخ مشخص شد، نیروهای جایگزینِ در دسترس را برای آن بازه می‌گیریم
  const loadSubs = async () => {
    const seq=++substituteLoadEpoch.current;
    const f = unit === 'hourly' ? theDate : fromJ;
    const t = unit === 'hourly' ? theDate : toJd;
    if (!needsSubstitute || !f || !t) return;
    setSubLoading(true);
    try {
      const r = await request(`/my/substitutes?from=${encodeURIComponent(f)}&to=${encodeURIComponent(t)}`, { noStore: true, forceNetwork: true, queueIfOffline: false });
      if(seq!==substituteLoadEpoch.current)return;
      const fresh=Array.isArray(r.substitutes)?r.substitutes:[];
      setSubs(fresh);
      setSub(prev=>{
        if(!prev)return null;
        const next=fresh.find(x=>Number(x.id)===Number(prev.id));
        return next||{...prev,available:false,reason:'این نیرو دیگر در بازه انتخابی در فهرست جایگزین‌های مجاز نیست'};
      });
    } catch (e) { if(seq===substituteLoadEpoch.current){setSubs([]);setSub(prev=>prev?{...prev,available:false,reason:'دسترس‌پذیری جایگزین تأیید نشد'}:null);} }
    finally { if(seq===substituteLoadEpoch.current)setSubLoading(false); }
  };
  useEffect(() => {
    if (!needsSubstitute) { substituteLoadEpoch.current++;setSub(null); setSubs([]); setSubOpen(false);setSubLoading(false); return; }
    loadSubs();
    return () => { substituteLoadEpoch.current++; };
  }, [type, unit, fromJ, toJd, theDate, needsSubstitute, user?.id]);

  const pickAttach = async () => {
    try {
      const r = await DocumentPicker.getDocumentAsync({
        type: ['image/*','application/pdf'],copyToCacheDirectory:true,multiple:false
      });
      if(r.canceled||!r.assets?.[0])return;
      const file=r.assets[0];
      if(!file.uri)throw new Error('فایل انتخاب‌شده در دسترس نیست.');
      const mime=String(file.mimeType||'').toLowerCase();
      const image=mime.startsWith('image/')||/\.(?:jpe?g|png|webp|heic|heif|bmp)$/i.test(String(file.name||''));
      if(image){
        // Image proof must use the same site-owned quality, dimensions and
        // strict 120 KiB JPEG ceiling as all other Android upload sources.
        await getAppConfig().catch(()=>{});
        const data=await compressToDataUri(file.uri);
        const bytes=data&&data.indexOf(',')>=0?Math.floor((data.length-data.indexOf(',')-1)*3/4):0;
        if(!data?.startsWith('data:image/jpeg;base64,')||bytes<4||bytes>120*1024)
          throw new Error('تبدیل تصویر به JPG حداکثر ۱۲۰ کیلوبایت ناموفق بود. تصویر دیگری انتخاب کنید.');
        const name=String(file.name||'request-photo').replace(/\.[^.]+$/,'')+'.jpg';
        setAttach({name,data});
      }else{
        // Non-image documents have their own legacy PDF contract, never
        // re-encode or advertise them as JPEG images.
        if(mime!=='application/pdf'&&!/\.pdf$/i.test(String(file.name||'')))
          throw new Error('تنها تصویر یا فایل PDF قابل بارگذاری است.');
        if(Number(file.size)>8*1024*1024)throw new Error('حجم فایل PDF باید حداکثر ۸ مگابایت باشد.');
        const data=await fileToB64(file.uri);
        if(!/^data:application\/pdf;base64,/i.test(String(data||'')))
          throw new Error('خواندن فایل PDF انجام نشد.');
        setAttach({name:file.name||'request.pdf',data});
      }
    }catch(error){
      Alert.alert('خطا در پیوست',error?.message||'آماده‌سازی فایل پیوست ناموفق بود.');
    }
  };
  const takeSelfie = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const perm = await requestCameraAccess();
      if (!perm?.granted) throw new Error('برای عکس‌برداری دسترسی دوربین گوشی را فعال کنید.');
      // No embedded preview/shutter or gallery: hand off to the device camera.
      const captured = await launchCamera({
        mediaTypes:['images'], cameraType:ImagePicker.CameraType?.front||'front',
        allowsEditing:false,base64:false,quality:1,exif:false
      });
      if (captured?.canceled) return;
      const uri=captured?.assets?.[0]?.uri;
      if (!uri) throw new Error('دوربین گوشی تصویری برنگرداند؛ دوباره عکس بگیرید.');
      await getAppConfig(); // use the cached server image settings offline
      const photo=await compressToDataUri(uri);
      if (!photo?.startsWith('data:image/jpeg;base64,')||photo.length<100)
        throw new Error('فشرده‌سازی عکس انجام نشد؛ برای ثبت درخواست دوباره عکس بگیرید.');
      setSelfie(photo);
    } catch(error) {
      Alert.alert('خطا در دوربین گوشی',error?.message||'امکان ثبت سلفی وجود ندارد.');
    } finally { setBusy(false); }
  };

  const submit = async () => {
    if(submitInFlight.current)return;
    if (cfg.manual && !theDate) return Alert.alert('توجه', 'تاریخ را از تقویم انتخاب کنید.');
    if (cfg.manual && (manualKind === 'in' || manualKind === 'both') && !inTime) return Alert.alert('توجه', 'ساعت ورود را انتخاب کنید.');
    if (cfg.manual && (manualKind === 'out' || manualKind === 'both') && !outTime) return Alert.alert('توجه', 'ساعت خروج را انتخاب کنید.');
    if (!cfg.manual && unit === 'hourly' && !theDate) return Alert.alert('توجه', 'تاریخ را از تقویم انتخاب کنید.');
    if (!cfg.manual && unit === 'daily' && (!fromJ || !toJd)) return Alert.alert('توجه', 'بازهٔ تاریخ را از تقویم انتخاب کنید.');
    if (!cfg.manual && type==='annual' && unit==='daily' && !leavePolicyReady) return Alert.alert('سیاست مرخصی مشخص نیست', 'تا دریافت سیاست منطقه و الزام انتخاب جایگزین، ارسال مرخصی روزانه ممکن نیست.');
    if (needsSubstitute && subLoading) return Alert.alert('در حال بررسی جایگزین', 'پس از دریافت فهرست جایگزین‌های بازهٔ انتخابی، درخواست را ارسال کنید.');
    if (needsSubstitute && reqSub && !sub) return Alert.alert('توجه', 'برای این مرخصی، معرفی نیروی جایگزین الزامی است.');
    if (needsSubstitute && sub && sub.available === false) return Alert.alert('توجه', sub.reason || 'نیروی جایگزین انتخابی در این بازه در دسترس نیست.');
    submitInFlight.current=true;setBusy(true);
    try {
      let selfieRequired=cfg.manual ? manualSelfieRequired : null;
      if(cfg.manual){
        // Recheck at submission: an administrator may have changed the policy
        // after this form was opened. A cached rule is only an offline fallback.
        try{
          const policy=await request('/my/app-config',{forceNetwork:true,queueIfOffline:false,timeoutMs:5000});
          if(requestUserId.current!==user?.id)throw new Error('نشست تغییر کرده است');
          if(typeof policy?.manual_attendance_selfie==='boolean'){
            selfieRequired=policy.manual_attendance_selfie;
            setManualSelfiePolicy({userId:user?.id,required:selfieRequired});
          }
        }catch(error){
          if(requestUserId.current!==user?.id||Number(error?.status)===401||Number(error?.status)===403||error?.message==='نشست تغییر کرده است')throw error;
          if(selfieRequired===null){
            const cached=await cachedValue('/my/app-config').catch(()=>null);
            if(typeof cached?.manual_attendance_selfie==='boolean')selfieRequired=cached.manual_attendance_selfie;
          }
        }
        if(requestUserId.current!==user?.id)throw new Error('نشست تغییر کرده است');
        if(selfieRequired===true&&!selfie)return Alert.alert('تصویر سلفی لازم است','ابتدا با دوربین اصلی گوشی یک عکس سلفی بگیرید، سپس درخواست تردد دستی را ثبت کنید.');
      }
      const clientUuid='manual_request_'+String(user?.id||'')+'_'+Date.now()+'_'+Math.random().toString(36).slice(2,8);
      const body = { type, reason, ...(cfg.manual?{client_uuid:clientUuid,client_time:Date.now()}:null) };
      if (cfg.manual) {
        body.the_date = theDate;
        body.manual_kind = manualKind;
        body.in_time = manualKind === 'out' ? null : inTime;
        body.out_time = manualKind === 'in' ? null : outTime;
        if (selfie) body.selfie_data = selfie;
      } else {
        body.unit = unit;
        if (unit === 'hourly') { body.the_date = theDate; body.from_time = fromTime; body.to_time = toTime; }
        else { body.from_jdate = fromJ; body.to_jdate = toJd; }
        if (cfg.attach && attach) { body.attachment_name = attach.name; body.attachment_data = attach.data; }
      }
      if (needsSubstitute && sub) body.substitute_user_id = sub.id;
      // Unknown policy must not create an offline provisional request without proof.
      // Online, the server always enforces the active policy independently.
      const result=await request('/my/requests', { method:'POST',body,timeoutMs:60000,queueIfOffline:!cfg.manual||selfieRequired!==null||!!selfie });
      let provisionalFailed=false;
      const recordProvisional=async(queued,id)=>{try{await applyManualRequestLocally(Number(user?.id),body,clientUuid,queued,id);}catch(_){provisionalFailed=true;}};
      const provisionalHint=()=>provisionalFailed?'\nبه‌روزرسانی کارکرد موقت روی گوشی انجام نشد. درخواست را دوباره ثبت نکنید؛ وضعیت را در درخواست‌های من بررسی کنید.':'';
      if(result?.queued){
        if(cfg.manual) await recordProvisional(true,null);
        Alert.alert('در صف ارسال',cfg.manual
          ? 'درخواست تردد دستی روی گوشی ذخیره شد و پس از اتصال ارسال می‌شود.'+(provisionalFailed?'':' تردد شما به‌صورت موقت لحاظ شده و در صورت رد مسئول از کارکرد حذف می‌شود.')+provisionalHint()
          : 'درخواست ذخیره شد و پس از اتصال به اینترنت ارسال می‌شود.');
      } else {
        if(!Number(result?.id))throw new Error('سرور ثبت درخواست را تأیید نکرد.');
        if(cfg.manual) await recordProvisional(false,result.id);
        Alert.alert('درخواست ثبت شد',cfg.manual
          ? (provisionalFailed?'درخواست شما توسط سرور ثبت شد.':'ورود یا خروج شما تا زمان بررسی مسئول به‌صورت موقت لحاظ می‌شود. در صورت تأیید نشدن، این تردد از کارکرد شما حذف خواهد شد.')+provisionalHint()
          : 'درخواست شما ارسال و برای تأیید ارجاع شد.');
      }
      onDone();
    } catch (e) { Alert.alert('خطا', e.message || 'ارسال ناموفق'); }
    finally { submitInFlight.current=false;setBusy(false); }
  };

  return (
    <ScrollView persistentScrollbar={true} contentContainerStyle={{ padding: 14, paddingBottom: 40 }}>
      <Text style={s.label}>نوع درخواست</Text>
      <View style={s.chips}>
        {TYPES.map((t) => (
          <TouchableOpacity key={t.k} style={[s.chip, type === t.k && s.chipOn]} onPress={() => setType(t.k)}>
            <Text style={[s.chipT, type === t.k && s.chipTOn]}>{t.t}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {type === 'annual' && (
        <TouchableOpacity style={s.attachBtn} onPress={openLeaveStatus}>
          <Text style={s.attachT}>وضعیت استحقاق مرخصی</Text>
        </TouchableOpacity>
      )}
      {!cfg.manual && (
        <>
          <Text style={s.label}>واحد</Text>
          <View style={s.chips}>
            <TouchableOpacity style={[s.chip, unit === 'daily' && s.chipOn]} onPress={() => setUnit('daily')}><Text style={[s.chipT, unit === 'daily' && s.chipTOn]}>روزانه</Text></TouchableOpacity>
            <TouchableOpacity style={[s.chip, unit === 'hourly' && s.chipOn]} onPress={() => setUnit('hourly')}><Text style={[s.chipT, unit === 'hourly' && s.chipTOn]}>ساعتی</Text></TouchableOpacity>
          </View>
        </>
      )}

      {!cfg.manual && type==='annual' && unit==='daily' && !leavePolicyReady ? <View style={{marginBottom:10}}>
        <Text style={leavePolicyError?s.leaveError:s.leaveHint}>{leavePolicyLoading?'در حال دریافت سیاست منطقه و الزام نیروی جایگزین…':leavePolicyError||'سیاست منطقه برای مرخصی روزانه هنوز تأیید نشده است.'}</Text>
        {!leavePolicyLoading?<TouchableOpacity style={s.leaveRetry} onPress={()=>setLeavePolicyRetry(value=>value+1)}><Text style={s.leaveRetryText}>تلاش مجدد</Text></TouchableOpacity>:null}
      </View>:null}

      {cfg.manual ? (
        <>
          <Text style={s.label}>نوع ثبت تردد</Text>
          <View style={s.chips} accessibilityRole="radiogroup">
            {[["in","فقط ورود"],["out","فقط خروج"],["both","ورود و خروج"]].map(([kind,label])=><TouchableOpacity key={kind} accessibilityRole="radio" accessibilityState={{checked:manualKind===kind}} style={[s.chip,manualKind===kind&&s.chipOn]} onPress={()=>setManualKind(kind)}><Text style={[s.chipT,manualKind===kind&&s.chipTOn]}>{label}</Text></TouchableOpacity>)}
          </View>
          <JDateField label="تاریخ" value={theDate} onPick={setTheDate} />
          <View style={{ flexDirection: 'row-reverse', gap: 10 }}>
            {manualKind!=='out'&&<View style={{ flex: 1 }}><TimeField label="ساعت ورود" value={inTime} onPick={setInTime} /></View>}
            {manualKind!=='in'&&<View style={{ flex: 1 }}><TimeField label="ساعت خروج" value={outTime} onPick={setOutTime} /></View>}
          </View>
          {manualKind==='out'&&<Text style={s.subWarn}>درخواست فقط خروج، پس از تأیید به ورود باز همان روز متصل می‌شود.</Text>}
          <TouchableOpacity style={s.attachBtn} disabled={busy} onPress={takeSelfie}>
            <Text style={s.attachT}>{busy ? 'در حال پردازش تصویر…' : selfie ? '✓ عکس سلفی دریافت شد · گرفتن دوباره' : manualSelfieRequired===false ? '📷 گرفتن سلفی با دوربین گوشی (اختیاری)' : manualSelfieRequired===true ? '📷 گرفتن سلفی با دوربین گوشی (الزامی)' : '📷 گرفتن سلفی با دوربین گوشی'}</Text>
          </TouchableOpacity>
          {selfie ? <Image source={{uri:selfie}} resizeMode="contain" accessibilityLabel="تصویر سلفی ثبت‌شده برای درخواست تردد دستی"
            style={{width:116,height:145,borderRadius:12,alignSelf:'flex-end',backgroundColor:'#e8eff2',marginTop:7}}/> : null}
        </>
      ) : unit === 'hourly' ? (
        <>
          <JDateField label="تاریخ" value={theDate} onPick={setTheDate} />
          <View style={{ flexDirection: 'row-reverse', gap: 10 }}>
            <View style={{ flex: 1 }}><TimeField label="از ساعت" value={fromTime} onPick={setFromTime} /></View>
            <View style={{ flex: 1 }}><TimeField label="تا ساعت" value={toTime} onPick={setToTime} /></View>
          </View>
        </>
      ) : (
        <View style={{ flexDirection: 'row-reverse', gap: 10 }}>
          <View style={{ flex: 1 }}><JDateField label="از تاریخ" value={fromJ} onPick={setFromJ} /></View>
          <View style={{ flex: 1 }}><JDateField label="تا تاریخ" value={toJd} onPick={setToJd} /></View>
        </View>
      )}

      {needsSubstitute && (
        <View style={{ marginBottom: 4 }}>
          <Text style={s.label}>نیروی جایگزین {reqSub ? '(الزامی)' : '(اختیاری)'}</Text>
          <TouchableOpacity style={s.subBtn} onPress={() => {
            const f = unit === 'hourly' ? theDate : fromJ;
            if (!f) return Alert.alert('توجه', 'ابتدا تاریخ مرخصی را انتخاب کنید تا جایگزین‌های در دسترس نمایش داده شوند.');
            loadSubs(); setSubOpen(true);
          }}>
            <Text style={[s.subBtnT, !sub && { color: C.muted }]}>{sub ? sub.name : 'انتخاب نیروی جایگزین'}</Text>
          </TouchableOpacity>
          {sub && sub.available === false && <Text style={s.subWarn}>⚠ {sub.reason || 'این فرد در بازهٔ انتخابی در دسترس نیست.'}</Text>}
        </View>
      )}

      <Text style={s.label}>توضیحات</Text>
      <TextInput style={[s.input, { height: 70, textAlignVertical: 'top' }]} multiline value={reason} onChangeText={setReason} placeholder="توضیحات…" placeholderTextColor={C.muted} />

      {cfg.attach && (
        <TouchableOpacity style={s.attachBtn} onPress={pickAttach}><Text style={s.attachT}>{attach ? `✓ ${attach.name}` : '📎 الصاق پیوست (تصویر/PDF)'}</Text></TouchableOpacity>
      )}

      <TouchableOpacity style={[s.btn, busy && { opacity: 0.6 }]} disabled={busy} onPress={submit}>
        <Text style={s.btnT}>{busy ? 'در حال ارسال…' : 'ارسال درخواست'}</Text>
      </TouchableOpacity>

      <Modal visible={leaveStatusOpen} transparent animationType="slide" onRequestClose={closeLeaveStatus}>
        <View style={s.modalWrap}>
          <View style={[s.modalCard,s.leaveModal,{paddingBottom:16+leaveInsets.bottom}]}>
            <Text style={s.leaveModalTitle} accessibilityRole="header">وضعیت استحقاق مرخصی</Text>
            <ScrollView style={s.leaveScroll} contentContainerStyle={s.leaveScrollContent} keyboardShouldPersistTaps="handled">
              {leaveBalanceLoading ? <View><ActivityIndicator color={C.brand} /><Text style={s.leaveHint}>در حال دریافت وضعیت مرخصی…</Text></View> :
                leaveBalanceError ? <View><Text style={s.leaveError}>{leaveBalanceError}</Text>
                  <TouchableOpacity style={s.leaveRetry} onPress={openLeaveStatus}><Text style={s.leaveRetryText}>تلاش مجدد</Text></TouchableOpacity></View> :
                <AnnualLeaveStatus balance={leaveBalance} />}
            </ScrollView>
            <TouchableOpacity style={s.modalClose} onPress={closeLeaveStatus}>
              <Text style={s.modalCloseT}>بستن</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <Modal visible={subOpen} transparent animationType="slide" onRequestClose={() => setSubOpen(false)}>
        <View style={s.modalWrap}>
          <View style={s.modalCard}>
            <Text style={s.modalTitle}>انتخاب نیروی جایگزین</Text>
            <Text style={s.modalHint}>فقط افرادی که برای این بازهٔ زمانی در دسترس‌اند قابل انتخاب‌اند.</Text>
            {subLoading ? <ActivityIndicator color={C.brand} style={{ marginVertical: 16 }} /> : (
              <ScrollView persistentScrollbar={true} style={{ maxHeight: 360 }}>
                <TouchableOpacity style={s.subRow} onPress={() => { setSub(null); setSubOpen(false); }}>
                  <Text style={s.subRowT}>بدون جایگزین</Text>
                </TouchableOpacity>
                {subs.length === 0 ? <Text style={s.muted}>نیروی جایگزینی تعریف نشده است.</Text> :
                  subs.map((x) => (
                    <TouchableOpacity key={x.id} style={[s.subRow, x.available === false && { opacity: 0.5 }]}
                      disabled={x.available === false}
                      onPress={() => { setSub(x); setSubOpen(false); }}>
                      <Text style={s.subRowT}>{x.name}{x.role_title ? ` (${x.role_title})` : ''}</Text>
                      <Text style={[s.subRowS, { color: x.available === false ? C.danger : C.ok }]}>
                        {x.available === false ? `در دسترس نیست — ${x.reason || ''}` : '✓ در دسترس'}
                      </Text>
                    </TouchableOpacity>
                  ))}
              </ScrollView>
            )}
            <TouchableOpacity style={s.modalClose} onPress={() => setSubOpen(false)}><Text style={s.modalCloseT}>بستن</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

function MyRequests() {
  const {user}=useAuth();
  const [rows, setRows] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [bal, setBal] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [fromFilter, setFromFilter] = useState('');
  const [toFilter, setToFilter] = useState('');
  const { width } = useWindowDimensions();
  const load = async () => {
    setLoadError('');
    let items=null;
    try {
      const response = await request('/my/requests', { noStore:true,forceNetwork:true,queueIfOffline:false,timeoutMs:8000 });
      items = Array.isArray(response) ? response :
        (Array.isArray(response?.requests) ? response.requests :
        (Array.isArray(response?.rows) ? response.rows :
        (Array.isArray(response?.data) ? response.data : null)));
      if (!items) throw new Error('ساختار پاسخ فهرست درخواست‌ها نامعتبر است.');
      await reconcileProvisionalManual(user?.id,items).catch(()=>{});
    } catch (error) {
      setLoadError(error?.message || 'دریافت آنلاین درخواست‌ها ناموفق بود؛ موارد ذخیره‌شدهٔ آفلاین همچنان نمایش داده می‌شوند.');
    }
    try {
      const queue=await pendingOfflineRequests();
      const local=queue.filter(item=>item.path==='/my/requests'&&String(item.owner_user_id)===String(user?.id))
        .map(item=>({...(item.body||{}),id:item.client_uuid,status:'queued',
          client_uuid:item.client_uuid,type:item.body?.type||'manual',
          created_at:new Date(item.queued_at||Date.now()).toISOString()}));
      const merged=[...(items||[]),...local.filter(row=>!(items||[]).some(remote=>String(remote.client_uuid||'')===String(row.client_uuid)))];
      setRows(previous=>items?merged:[...(previous||[]).filter(item=>item.status!=='queued'),...local]);
    } catch(error) {
      setRows(previous=>items||previous||[]);
      setLoadError(error?.message||'خواندن صف ذخیره‌شدهٔ آفلاین ممکن نشد.');
    }
  };
  const removeRequest = (item) => {
    if(item.status!=='pending'||deletingId!==null)return;
    Alert.alert('حذف درخواست','این درخواست هنوز تأیید نهایی نشده است. آیا از حذف آن مطمئن هستید؟',[
      {text:'انصراف',style:'cancel'},
      {text:'حذف درخواست',style:'destructive',onPress:async()=>{
        setDeletingId(item.id);
        try{
          await request(`/my/requests/${item.id}`,{method:'DELETE',queueIfOffline:false});
          setRows(previous=>(previous||[]).filter(row=>Number(row.id)!==Number(item.id)));
          await load();
        }catch(error){Alert.alert('حذف انجام نشد',error?.message||'درخواست قابل حذف نیست.');await load();}
        finally{setDeletingId(null);}
      }}
    ]);
  };
  useEffect(() => {
    cachedValue('/my/requests').then((saved) => { if (Array.isArray(saved)) setRows(saved); }).finally(load);
    request('/my/leave-balance', { noStore: true, forceNetwork: true, queueIfOffline: false }).then(setBal).catch(() => {});
  }, []);
  const filteredRows = (rows || []).filter((r) => {
    const date = requestDate(r);
    return (filterType === 'all' || r.type === filterType) && (!fromFilter || date >= fromFilter) && (!toFilter || date <= toFilter);
  }).sort((a,b) => requestDate(b).localeCompare(requestDate(a)));
  if (!rows) return <View style={s.center}><ActivityIndicator color={C.brand} /></View>;
  const TY = { annual: 'مرخصی استحقاقی', sick: 'مرخصی استعلاجی', mission: 'ماموریت', overtime: 'اضافه‌کار', manual: 'تردد دستی' };
  const num = (x) => (x == null ? '—' : faDigits(String(Math.round((Number(x) + Number.EPSILON) * 10) / 10)));
  return (
    <ScrollView persistentScrollbar={true} contentContainerStyle={{ paddingHorizontal: width < 360 ? 10 : 14, paddingTop:14, paddingBottom: 56 }}>
      <View style={s.requestFilterPanel}>
        <View style={s.requestSectionHead}><MaterialCommunityIcons name="filter-variant" size={21} color={C.brand}/><Text style={s.requestSectionTitle}>فیلتر درخواست‌ها</Text><Text style={s.requestCount}>{faDigits(filteredRows.length)} مورد</Text></View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.requestFilterChips}>
          {[{k:'all',t:'همه'},...TYPES].map(t=><TouchableOpacity key={t.k} onPress={()=>setFilterType(t.k)} style={[s.chip,filterType===t.k&&s.chipOn]}><Text style={[s.chipT,filterType===t.k&&s.chipTOn]}>{t.t}</Text></TouchableOpacity>)}
        </ScrollView>
        <View style={s.requestDates}><View style={{flex:1}}><JDateField label="از تاریخ" value={fromFilter} onPick={setFromFilter}/></View><View style={{flex:1}}><JDateField label="تا تاریخ" value={toFilter} onPick={setToFilter}/></View></View>
        {(filterType!=='all'||fromFilter||toFilter)?<TouchableOpacity onPress={()=>{setFilterType('all');setFromFilter('');setToFilter('')}} style={s.requestReset}><MaterialCommunityIcons name="filter-remove-outline" size={17} color={C.brand}/><Text style={s.requestResetText}>پاک کردن فیلترها</Text></TouchableOpacity>:null}
      </View>
      {bal && (
        <View style={s.balCard}>
          <View style={s.balHeader}><MaterialCommunityIcons name="calendar-check-outline" size={22} color={C.brand}/><Text style={s.balTitle}>گزارش مانده مرخصی</Text></View>
          <Text style={s.balHint}>مانده قابل استفاده در ماه جاری و کل سال، مطابق اطلاعات ثبت‌شده در سامانه</Text>
          {[['annual_daily', 'استحقاقی روزانه', 'روز'], ['annual_hourly', 'استحقاقی ساعتی', 'ساعت'], ['sick_daily', 'استعلاجی روزانه', 'روز'], ['sick_hourly', 'استعلاجی ساعتی', 'ساعت']].map(([k, l, un]) => {
            const b = (bal.balance || {})[k] || {};
            if (!b.cap_month && !b.cap_year) return null;
            return (
              <View key={k} style={s.balRow}>
                <Text style={s.balL}>{l}</Text>
                <View style={s.balValues}><View style={s.balMetric}><Text style={s.balMetricLabel}>ماه جاری</Text><Text style={s.balMetricNumber}>{num(b.left_month)} <Text style={s.balMetricUnit}>{un}</Text></Text></View><View style={s.balMetric}><Text style={s.balMetricLabel}>سال</Text><Text style={s.balMetricNumber}>{num(b.left_year)} <Text style={s.balMetricUnit}>{un}</Text></Text></View></View>
              </View>
            );
          })}
          {!['annual_daily', 'annual_hourly', 'sick_daily', 'sick_hourly'].some((k) => { const b = (bal.balance || {})[k] || {}; return b.cap_month || b.cap_year; }) && <Text style={s.muted}>سقفی تعریف نشده (نامحدود).</Text>}
        </View>
      )}
      {loadError ? <View><Text style={s.subWarn}>خطا در دریافت درخواست‌ها: {loadError}</Text><TouchableOpacity style={s.attachBtn} onPress={load}><Text style={s.attachT}>تلاش مجدد</Text></TouchableOpacity></View> : null}
      {!loadError && !filteredRows.length ? <Text style={[s.muted, { padding: 20 }]}>{rows.length?'درخواستی با فیلترهای انتخاب‌شده یافت نشد.':'درخواستی ثبت نکرده‌اید.'}</Text> : filteredRows.map((r) => {
        const st = STATUS[r.status] || ['—', C.muted];
        const approver = r.status === 'pending' ? pendingPerson(r) : requestPerson(r);
        const rejectedReason = r.status === 'rejected' ? rejectionNote(r) : '';
        return (
          <View key={r.id} style={s.card}>
            <View style={{ flexDirection: 'row-reverse', justifyContent: 'space-between' }}>
              <Text style={s.cardT}>{TY[r.type] || r.type} {r.unit === 'hourly' ? '(ساعتی)' : r.unit === 'daily' ? '(روزانه)' : ''}</Text>
              <View style={[s.badge, { backgroundColor: st[1] + '22' }]}><Text style={{ color: st[1], fontFamily: FONT.bold, fontSize: 11 }}>{st[0]}</Text></View>
            </View>
            <Text style={s.cardMeta}>{faDigits(r.the_date || r.from_jdate) }{r.to_jdate && r.to_jdate !== r.from_jdate ? ` تا ${faDigits(r.to_jdate)}` : ''}{r.from_time ? `  ${faDigits(r.from_time)}–${faDigits(r.to_time)}` : ''}{r.type==='manual' ? `  ${manualTimeSummary(r)}` : ''}</Text>
            {r.reason ? <Text style={s.cardReason}>{r.reason}</Text> : null}
            {r.status==='rejected' ? <View style={s.rejectedBox}><MaterialCommunityIcons name="alert-circle-outline" size={18} color={C.danger}/><Text style={s.rejectedText}>دلیل رد: {rejectedReason || 'دلیل رد توسط تأییدکننده ثبت نشده است.'}</Text></View> : null}
            <SubstituteReservation item={r}/>
            <ApprovalTimeline item={r}/>
            {r.status==='pending' && <TouchableOpacity accessibilityRole="button" accessibilityLabel="حذف درخواست در انتظار تأیید" disabled={deletingId!==null} onPress={()=>removeRequest(r)} style={s.deleteRequestBtn}>
              <MaterialCommunityIcons name="trash-can-outline" size={18} color={C.danger}/>
              <Text style={s.deleteRequestText}>{deletingId===r.id?'در حال حذف…':'حذف درخواست'}</Text>
            </TouchableOpacity>}
          </View>
        );
      })}
    </ScrollView>
  );
}

function Field({ label, v, on, hint }) {
  return (
    <View>
      <Text style={s.label}>{label}</Text>
      <TextInput style={s.input} value={v} onChangeText={on} placeholder={hint} placeholderTextColor={C.muted} />
    </View>
  );
}

async function fileToB64(uri) {
  const res = await fetch(uri); const blob = await res.blob();
  return new Promise((resolve) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.readAsDataURL(blob); });
}

const s = StyleSheet.create({
  requestFilterPanel:{backgroundColor:'#fff',borderWidth:1,borderColor:'#dce9e5',borderRadius:22,padding:17,marginBottom:16,elevation:1},
  requestSectionHead:{flexDirection:'row-reverse',alignItems:'center',gap:8,marginBottom:12},
  requestSectionTitle:{fontFamily:FONT.bold,fontSize:14,color:C.ink,flex:1,textAlign:'right'},
  requestCount:{fontFamily:FONT.bold,fontSize:11,color:C.brand},
  requestFilterChips:{flexDirection:'row-reverse',gap:7,paddingBottom:4},
  requestDates:{flexDirection:'row-reverse',gap:9},
  requestReset:{flexDirection:'row-reverse',alignItems:'center',gap:5,marginTop:12,alignSelf:'flex-end'},
  requestResetText:{fontFamily:FONT.bold,fontSize:12,color:C.brand},
  rejectedBox:{flexDirection:'row-reverse',alignItems:'flex-start',gap:7,backgroundColor:'#fff0f1',borderRadius:11,padding:11,marginTop:11},
  rejectedText:{flex:1,fontFamily:FONT.regular,color:C.danger,fontSize:12,textAlign:'right',lineHeight:21},
  deleteRequestBtn:{flexDirection:'row-reverse',alignItems:'center',justifyContent:'center',gap:8,alignSelf:'flex-start',minHeight:44,paddingHorizontal:15,marginTop:12,borderRadius:12,backgroundColor:'#fff1f2',borderWidth:1,borderColor:'#fecdd3'},
  deleteRequestText:{fontFamily:FONT.bold,fontSize:12.5,color:C.danger},
  approverBox:{flexDirection:'row-reverse',alignItems:'center',gap:7,backgroundColor:'#eaf5ef',borderRadius:11,padding:11,marginTop:11},
  approverText:{flex:1,fontFamily:FONT.regular,color:C.brand,fontSize:12,textAlign:'right',lineHeight:20},
  approvalTimeline:{backgroundColor:'#f6f9fc',borderRadius:13,borderWidth:1,borderColor:'#e5edf2',padding:12,marginTop:12},
  approvalTitle:{fontFamily:FONT.bold,color:C.ink,fontSize:12.5,textAlign:'right',marginBottom:8},
  approvalEvent:{flexDirection:'row-reverse',alignItems:'flex-start',gap:8,paddingVertical:7,borderTopWidth:1,borderTopColor:'#e9eef3'},
  approvalName:{fontFamily:FONT.bold,color:C.slate,fontSize:11.8,textAlign:'right',lineHeight:20},
  approvalDate:{fontFamily:FONT.regular,color:C.muted,fontSize:10.5,textAlign:'right'},
  approvalNote:{fontFamily:FONT.regular,color:C.slate,fontSize:13,textAlign:'right',marginTop:2},
  approvalLegacy:{fontFamily:FONT.regular,color:C.muted,fontSize:10.5,lineHeight:18,textAlign:'right',marginTop:5},
  subBtn: { backgroundColor: '#fff', borderColor: C.line, borderWidth: 1, borderRadius: 10, padding: 12 },
  subBtnT: { fontFamily: FONT.regular, color: C.ink, fontSize: 13.5, textAlign: 'right' },
  subWarn: { fontFamily: FONT.regular, color: C.danger, fontSize: 12, textAlign: 'right', marginTop: 5 },
  modalWrap: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: C.paper, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, maxHeight: '75%' },
  modalTitle: { fontFamily: FONT.bold, color: C.ink, fontSize: 15, textAlign: 'right', marginBottom: 4 },
  modalHint: { fontFamily: FONT.regular, color: C.muted, fontSize: 13, textAlign: 'right', marginBottom: 10 },
  subRow: { backgroundColor: '#fff', borderColor: C.line, borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 7 },
  subRowT: { fontFamily: FONT.bold, color: C.ink, fontSize: 13.5, textAlign: 'right' },
  subRowS: { fontFamily: FONT.regular, fontSize: 11.5, textAlign: 'right', marginTop: 3 },
  modalClose: { backgroundColor: C.ink, borderRadius: 16, padding: 15, alignItems: 'center', marginTop: 6 },
  modalCloseT: { color: '#fff', fontFamily: FONT.bold },
  wrap: { flex: 1, backgroundColor: C.paper },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tabbar: { flexDirection: 'row-reverse', backgroundColor: '#e8f3ef', padding:7,gap:8,marginHorizontal:12,marginTop:12,borderRadius:17 },
  tab: { flex: 1, minHeight:48,paddingVertical: 14, alignItems: 'center',justifyContent:'center',borderRadius:13,backgroundColor:'#fff' },
  tabOn: { backgroundColor:'#075b4d',elevation:2 },
  tabT: { fontFamily: FONT.regular, color: C.muted, fontSize: 14 },
  tabTOn: { color: '#fff', fontFamily: FONT.bold },
  label: { fontFamily: FONT.bold, fontSize: 13, color: C.ink, textAlign: 'right', marginTop: 12, marginBottom: 5 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#cedfd8', borderRadius: 14, padding: 13,minHeight:48, fontFamily: FONT.regular, fontSize: 14, textAlign: 'right', color: C.ink },
  chips: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 13, backgroundColor: '#fff' },
  chipOn: { backgroundColor: C.brand, borderColor: C.brand },
  chipT: { fontFamily: FONT.regular, fontSize: 12.5, color: C.ink },
  chipTOn: { color: '#fff', fontFamily: FONT.bold },
  muted: { fontFamily: FONT.regular, color: C.muted, fontSize: 13, textAlign: 'center' },
  attachBtn: { borderWidth: 1, borderColor: C.brand, borderRadius: 11, paddingVertical: 12, alignItems: 'center', marginTop: 12, backgroundColor: '#e7f3ee' },
  attachT: { color: C.brand, fontFamily: FONT.bold, fontSize: 13 },
  btn: { backgroundColor: '#075b4d', borderRadius: 17, paddingVertical: 17,minHeight:52,justifyContent:'center', alignItems: 'center', marginTop: 18 },
  btnT: { color: '#fff', fontFamily: FONT.bold, fontSize: 15 },
  card: { backgroundColor: '#fff', borderRadius: 22, padding: 17, marginBottom: 14, borderWidth: 1, borderColor: '#dce9e5',elevation:2 },
  cardT: { fontFamily: FONT.bold, color: C.ink, fontSize: 14 },
  cardMeta: { fontFamily: FONT.regular, color: C.muted, fontSize: 13, textAlign: 'right', marginTop: 5 },
  cardReason: { fontFamily: FONT.regular, color: C.slate, fontSize: 12.5, textAlign: 'right', marginTop: 5 },
  badge: { borderRadius: 8, paddingVertical: 3, paddingHorizontal: 9 },
  balCard: { backgroundColor: '#fff', borderRadius: 20, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: C.line },
  balHeader: { flexDirection: 'row-reverse', alignItems: 'center', gap: 9 },
  balTitle: { fontFamily: FONT.bold, color: C.ink, fontSize: 16, textAlign: 'right' },
  balHint: { fontFamily: FONT.regular, color: C.muted, fontSize: 13, lineHeight: 20, textAlign: 'right', marginTop: 7, marginBottom: 10 },
  balRow: { paddingVertical: 12, borderTopWidth: 1, borderTopColor: C.line, gap: 9 },
  balL: { fontFamily: FONT.bold, color: C.slate, fontSize: 13, textAlign: 'right' },
  balValues: { flexDirection: 'row-reverse', gap: 9 },
  balMetric: { flex: 1, borderRadius: 12, padding: 10, backgroundColor: '#eef8f3', alignItems: 'center' },
  balMetricLabel: { color: C.slate, fontFamily: FONT.regular, fontSize: 13 },
  balMetricNumber: { color: C.brand, fontFamily: FONT.bold, fontSize: 17, marginTop: 4 },
  balMetricUnit: { color: C.brand, fontFamily: FONT.regular, fontSize: 11 },
  balV: { fontFamily: FONT.regular, color: C.muted, fontSize: 12 },
  leaveUnit: { backgroundColor: '#f7fafc', borderColor: C.line, borderWidth: 1, borderRadius: 10, padding: 10, marginBottom: 9 },
  leaveModal: { maxHeight: '90%' },
  leaveModalTitle: { fontFamily: FONT.bold, color: C.ink, fontSize: 20, textAlign: 'right', marginBottom: 12 },
  leaveScroll: { flexShrink: 1 },
  leaveScrollContent: { paddingBottom: 8 },
  leaveMetric: { backgroundColor: '#eaf5ef', borderRadius: 12, padding: 14, marginBottom: 12 },
  leaveMetricLabel: { fontFamily: FONT.bold, color: '#074f42', fontSize: 18, textAlign: 'right' },
  leaveMetricNumber: { fontFamily: FONT.bold, color: '#142033', fontSize: 26, textAlign: 'right', marginVertical: 6 },
  leaveNegative: { color: '#a11e2d' },
  leaveHint: { fontFamily: FONT.regular, color: '#314159', fontSize: 15, textAlign: 'right', marginBottom: 8 },
  leaveDetail: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line, paddingVertical: 10 },
  leaveDetailLabel: { fontFamily: FONT.regular, color: '#314159', fontSize: 16, textAlign: 'right' },
  leaveDetailValue: { fontFamily: FONT.bold, color: C.ink, fontSize: 18, textAlign: 'right', marginTop: 3 },
  leaveError: { fontFamily: FONT.regular, color: '#a11e2d', fontSize: 16, textAlign: 'right', marginVertical: 10 },
  leaveRetry: { backgroundColor: '#074f42', borderRadius: 12, padding: 12, alignItems: 'center', marginBottom: 8 },
  leaveRetryText: { fontFamily: FONT.bold, color: '#ffffff', fontSize: 16 },
  leaveUnitTitle: { fontFamily: FONT.bold, color: C.brand, fontSize: 18, textAlign: 'right', marginBottom: 8 },
  leaveLine: { fontFamily: FONT.regular, color: C.ink, fontSize: 16, textAlign: 'right', paddingVertical: 6 },
  leaveValue: { fontFamily: FONT.bold, color: C.ink },
  leavePending: { fontFamily: FONT.bold, color: '#875000' },
});
