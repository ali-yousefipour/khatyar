import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Modal, ScrollView, StyleSheet, View } from 'react-native';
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
  const [lineRows, setLineRows] = useState([]);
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
      request('/sms/web/lines', { noStore: true }),
      request('/my/sms-quota-v2', { noStore: true }).catch(() => null),
    ]).then(([cfg, l, q]) => {
      setTpls(Array.isArray(cfg?.templates) ? cfg.templates : []);
      setTplOnly(!!cfg?.templates_only);
      setLines(Array.isArray(l) ? l : []);
      setQuota(q || null);
      setError('');
    }).catch(e => setError(e?.message || 'دریافت تنظیمات پیامک و خطوط ناموفق بود.')).finally(() => setLoading(false));
  }, []);

  const [editing,setEditing]=useState(0);
  const [queue,setQueue]=useState(null);
  const [progress,setProgress]=useState(null);
  const [filter,setFilter]=useState('');
  const lock=useRef(false),attempt=useRef({}),lineIds=useRef([]),lookup=useRef(null);
  const mounted=useRef(true);
  const options={noStore:true,queueIfOffline:false,forceNetwork:true,timeoutMs:60000};
  const operation=id=>'/sms/web/operations/'+id;
  const perform=async fn=>{
    if(lock.current||!mounted.current)return;
    lock.current=true;setBusy(true);
    try{await fn();}
    catch(e){if(mounted.current)Alert.alert('عملیات تأیید نشد',e.message+'\nوضعیت را در صف ارسال بررسی کنید.');}
    finally{lock.current=false;if(mounted.current)setBusy(false);}
  };
  const loadQueue=async()=>{
    const response=await request('/sms/web/operations',options);
    if(!response?.ok||!Array.isArray(response.items))throw Error('صف دریافت نشد.');
    setQueue(response.items);
  };
  const summary=r=>'پذیرفته‌شده پنل '+faNum(r.sent)+'، در صف '+faNum(r.queued)+'، ناموفق '+faNum(r.failed)+'، نامشخص '+faNum(r.unknown)+'، لغو '+faNum(r.cancelled)+'، نامعتبر '+faNum(r.invalid);
  useEffect(()=>{
    mounted.current=true;
    return ()=>{mounted.current=false;clearTimeout(lookup.current);recipientRequest.current++;};
  },[]);
  useEffect(()=>{
    if(!progress?.queued)return;
    let alive=true;
    const timer=setTimeout(async()=>{
      try{
        const r=await request(operation(progress.operation_id)+'/process',{...options,method:'POST',body:{}});
        if(!r?.ok||r.operation_id!==progress.operation_id||!r.total)throw Error();
        if(alive)setProgress(r);
      }catch{
        if(alive){setProgress(null);Alert.alert('وضعیت دریافت نشد','عملیات را از صف ارسال پیگیری کنید.');}
      }
    },Math.max(5500,Number(progress.worker?.retry_after_ms)||0));
    return ()=>{alive=false;clearTimeout(timer);};
  },[progress]);
  const selectLines=next=>{
    const serial=++recipientRequest.current;
    clearTimeout(lookup.current);
    lineIds.current=next;setSelectedLines(next);setLineRows([]);setError('');
    setLoadingRecipients(!!next.length);
    if(!next.length)return;
    lookup.current=setTimeout(async()=>{
      try{
        const data=await request('/sms/web/drivers?line_ids='+encodeURIComponent(next.join(',')),options);
        if(serial===recipientRequest.current)setLineRows(data.filter(d=>normalizeMobile(d.mobile)));
      }catch(e){if(serial===recipientRequest.current)setError(e.message||'دریافت مخاطبان ناموفق بود.');}
      finally{if(serial===recipientRequest.current)setLoadingRecipients(false);}
    },320);
  };
  const toggleLine=id=>{
    const key=String(id),ids=lineIds.current;
    selectLines(ids.includes(key)?ids.filter(x=>x!==key):[...ids,key]);
  };
  const clearDraft=()=>{setEditing(0);setManual([]);setMsg('');setMInput('');selectLines([]);};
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

  const lineMobiles=useMemo(()=>uniqueMobiles(lineRows.map(d=>d.mobile)),[lineRows]);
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
    if (!editing && panelCount != null && totalCount > Number(panelCount)) {
      Alert.alert('اعتبار ناکافی', `تعداد گیرندگان (${faNum(totalCount)}) از ظرفیت فعلی پنل (${faNum(panelCount)} پیامک) بیشتر است.`);
      return;
    }
    Alert.alert(editing?'تأیید ویرایش':'تأیید ارسال', `${editing?"ویرایش پیامک برای":"ارسال پیامک به"} ${faNum(totalCount)} شماره؟`, [
      { text: 'انصراف', style: 'cancel' },
      { text: 'تأیید', onPress: () => perform(async()=>{
        const body={driver_ids:lineRows.map(d=>d.id),mobiles:editing?recipients:manual,message:msg.trim()};
        const fingerprint=JSON.stringify(body);
        if(attempt.current.fingerprint!==fingerprint)attempt.current={fingerprint,key:'app_'+Date.now()+'_'+Math.random().toString(36).slice(2)};
        const r=await request(editing?operation(editing):'/sms/web/send',{
          ...options,method:editing?'PUT':'POST',body:editing?body:{...body,idempotency_key:attempt.current.key}
        });
        if(!r?.ok||!r.operation_id||!r.total)throw Error('رسید عملیات معتبر نیست.');
        attempt.current={};
        if(!mounted.current)return;
        clearDraft();
        if(editing){Alert.alert('ویرایش ثبت شد');await loadQueue();}
        else setProgress(r);
        request('/my/sms-quota-v2',options).then(q=>{if(mounted.current)setQuota(q);}).catch(()=>{});
      }) },
    ]);
  };

  if (loading) return <View style={s.center}><ActivityIndicator color={C.brand} /></View>;

  return (
    <ScrollView style={s.wrap} contentContainerStyle={s.content} persistentScrollbar>
      <View style={s.hero}><View style={s.heroRow}><MaterialCommunityIcons name="message-text-fast-outline" size={27} color="#f3d99f"/><Text style={s.heroTitle}>ارسال پیامک به رانندگان</Text></View><Text style={s.heroSub}>انتخاب خطوط، قالب پیام و گیرندگان</Text></View>
      <Modal transparent animationType="fade" visible={!!progress} onRequestClose={()=>setProgress(null)}>
        <View style={{flex:1,justifyContent:'center',backgroundColor:'#0008',padding:22}}>
          <View style={{backgroundColor:'white',borderRadius:16,padding:18,gap:14}}>
            <Text style={s.label}>پیشرفت ارسال پیامک</Text>
            {!!progress&&<><Text style={s.label}>{faNum(Math.floor(100*(progress.total-progress.queued)/progress.total))}٪</Text>
              <Text style={s.hint}>{summary(progress)}</Text></>}
            <TouchableOpacity style={s.sendButton} onPress={()=>{setProgress(null);perform(loadQueue);}}><Text style={s.sendText}>بازگشت به صف</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>
      <View style={s.linesRow}>
        <TouchableOpacity style={s.lineChip} disabled={busy} onPress={()=>{if(editing)clearDraft();setQueue(null);}}><Text style={s.lineText}>پیام جدید</Text></TouchableOpacity>
        <TouchableOpacity style={s.lineChip} disabled={busy} onPress={()=>perform(loadQueue)}><Text style={s.lineText}>صف ارسال</Text></TouchableOpacity>
      </View>
      {queue?<View>
        {!queue.length&&<Text style={s.hint}>صف خالی است.</Text>}
        {queue.map(item=><View style={s.creditBox} key={item.operation_id}>
          <Text style={s.creditText}>{item.body}</Text><Text style={s.capacityText}>{summary(item)}</Text>
          {!!item.queued&&<TouchableOpacity style={s.lineChip} onPress={()=>setProgress(item)}><Text style={s.lineText}>پیگیری ارسال</Text></TouchableOpacity>}
          {!!item.pending&&<TouchableOpacity style={s.lineChip} onPress={()=>Alert.alert('لغو باقیمانده ارسال؟','',[{text:'خیر'},{text:'لغو ارسال',onPress:()=>perform(async()=>{
            await request(operation(item.operation_id)+'/cancel',{...options,method:'POST',body:{}});await loadQueue();
          })}])}><Text style={s.lineText}>لغو باقیمانده</Text></TouchableOpacity>}
          {!tplOnly&&item.pending===item.total&&!item.attempted&&<TouchableOpacity style={s.lineChip} onPress={()=>perform(async()=>{
            const d=await request(operation(item.operation_id)+'/detail',options);
            if(!d?.ok||d.pending!==d.total)throw Error('ارسال شروع شده است.');
            clearDraft();setManual(d.mobiles);setMsg(d.body);setEditing(item.operation_id);setQueue(null);
          })}><Text style={s.lineText}>ویرایش</Text></TouchableOpacity>}
        </View>)}
      </View>:<View pointerEvents={busy?'none':'auto'}>
      {!!error && <View style={s.errorBox}><Text style={s.errorText}>{error}</Text><TouchableOpacity accessibilityRole="button" style={s.retry} onPress={() => { if(lineIds.current.length){selectLines(lineIds.current);return;} setError(''); setLoading(true); Promise.all([request('/sms/config', { noStore: true }), request('/sms/web/lines', { noStore: true })]).then(([cfg,l]) => { setTpls(Array.isArray(cfg?.templates) ? cfg.templates : []); setTplOnly(!!cfg?.templates_only); setLines(Array.isArray(l) ? l : []); }).catch(e => setError(e?.message || 'دریافت تنظیمات ناموفق بود.')).finally(() => setLoading(false)); }}><Text style={s.retryText}>تلاش مجدد</Text></TouchableOpacity></View>}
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
        <TouchableOpacity onPress={() => { recipientRequest.current += 1; setLoadingRecipients(false); setSelectedLines([]); setLineRows([]); setManual([]); setError(''); }}>
          <Text style={s.clear}>پاک‌کردن</Text>
        </TouchableOpacity>
      </View>

      <Text style={s.hint}>انتخاب مخاطبین فقط از طریق خط‌ها:</Text>
      <TextInput style={s.input} placeholder="جستجوی خط یا مقصد" value={filter} onChangeText={setFilter}/>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.linesScroll} contentContainerStyle={s.linesRow}>
        {lines.filter(l=>enNum(filter).trim().split(/\s+/).every(word=>enNum([l.code,l.origin,l.destination].join(' ')).includes(word))).map((line) => {
          const id = String(line.id);
          const on = selectedLines.includes(id);
          return (
            <TouchableOpacity key={id} style={[s.lineChip, on && s.lineChipOn]} onPress={() => toggleLine(line.id)}>
              <Text style={[s.lineText, on && s.lineTextOn]}>خط {faNum(line.code)} {line.destination}</Text>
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
        <Text style={s.sendText}>{busy ? 'در حال ثبت…' : editing ? 'ذخیره تغییرات' : `ارسال به ${faNum(totalCount)} شماره`}</Text>
      </TouchableOpacity>
      </View>}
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
