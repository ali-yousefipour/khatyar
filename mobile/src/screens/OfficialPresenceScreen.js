import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, ScrollView, Alert, Modal, FlatList, Keyboard, Linking } from 'react-native';
import { Text, TextInput, TouchableOpacity } from '../components/AppText';
import Image from '../components/CachedImage';
import * as Location from 'expo-location';
import { getFastPosition } from '../location';
import { launchCamera, requestCameraAccess, ImagePicker } from '../cameraLock';
import { waitForCameraRelease } from '../cameraSession';
import { compressToDataUri } from '../img';
import { request, postOrQueue, submitDurableOfficialVisit } from '../api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../auth';
import { C, FONT } from '../theme';
import { fj } from '../jdate';
import ModalKeyboardView from '../components/ModalKeyboardView';
import { playSound } from '../soundFx';
import ActivityIndicator from '../components/PulseLoadingIndicator';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { faNum } from '../num';

function photoDeadline(task,ms,message){
  let timer;
  return Promise.race([Promise.resolve().then(task),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(message)),ms);})]).finally(()=>clearTimeout(timer));
}

export default function OfficialPresenceScreen() {
  const { user } = useAuth();
  const [officials, setOfficials] = useState([]);
  const [lines, setLines] = useState([]);
  const [picked, setPicked] = useState(null);
  const [roleSel, setRoleSel] = useState('');
  const [nameQ, setNameQ] = useState('');
  const [lineId, setLineId] = useState(null);
  const [lineQ, setLineQ] = useState('');
  const [lineOpen, setLineOpen] = useState(false);
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState(null);
  const [dropOpen, setDropOpen] = useState(false);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [reqPhoto, setReqPhoto] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [roleQ, setRoleQ] = useState('');
  const [expandedHistory, setExpandedHistory] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [usingOfflineSnapshot, setUsingOfflineSnapshot] = useState(false);
  const [syncWarning, setSyncWarning] = useState('');
  const [requiredDataReady, setRequiredDataReady] = useState(false);
  const cacheKey = user?.id ? `@khatyar:official-presence:reference:v1:${user.id}` : null;
  const cameraBusyRef = useRef(null);
  const pendingPhotoRef=useRef(null);
  const [photoPhase,setPhotoPhase]=useState('');
  const [photoError,setPhotoError]=useState('');
  const [cameraSettingsNeeded,setCameraSettingsNeeded]=useState(false);
  const submitBusyRef = useRef(false);
  const loadSequenceRef = useRef(0);

  const load = async () => {
    const sequence=++loadSequenceRef.current;
    setLoading(true);
    setSyncWarning('');
    let snapshot = null;
    if (cacheKey) {
      try {
        const raw = await AsyncStorage.getItem(cacheKey);
        const data = raw ? JSON.parse(raw) : null;
        if (data && Array.isArray(data.officials) && Array.isArray(data.lines)
            && typeof data.require_photo === 'boolean') snapshot = data;
      } catch (_) {}
    }
    if(sequence!==loadSequenceRef.current)return;
    if(snapshot){
      setOfficials(snapshot.officials);
      setLines(snapshot.lines);
      setReqPhoto(snapshot.require_photo);
      setHistory(Array.isArray(snapshot.history)?snapshot.history:[]);
      setRequiredDataReady(true);
      setUsingOfflineSnapshot(true);
      setLoadError('');
      setLoading(false);
    }
    try {
      const results = await Promise.allSettled([
        request('/officials', { noStore: true, queueIfOffline: false, timeoutMs: 12000 }),
        request('/my/lines', { noStore: true, queueIfOffline: false, timeoutMs: 12000 }),
        request('/my/official-visits', { noStore: true, queueIfOffline: false, timeoutMs: 12000 }),
        request('/officials/config', { noStore: true, queueIfOffline: false, timeoutMs: 12000 }),
      ]);
      if(sequence!==loadSequenceRef.current)return;
      const [o,l,h,cfg] = results;
      const validOfficials=o.status==='fulfilled' && Array.isArray(o.value);
      const validLines=l.status==='fulfilled' && Array.isArray(l.value);
      const validConfig=cfg.status==='fulfilled' && typeof cfg.value?.require_photo === 'boolean';
      const merged = {
        officials: validOfficials ? o.value : snapshot?.officials,
        lines: validLines ? l.value : snapshot?.lines,
        require_photo: validConfig ? cfg.value.require_photo : snapshot?.require_photo,
        history: h.status==='fulfilled' && Array.isArray(h.value) ? h.value : snapshot?.history || [],
        saved_at: Date.now(),
      };
      const ready=Array.isArray(merged.officials)
        && Array.isArray(merged.lines)
        && typeof merged.require_photo==='boolean';
      if(ready) {
        setOfficials(merged.officials);
        setLines(merged.lines);
        setReqPhoto(merged.require_photo);
        // Preserve the last complete verified reference set, including
        // photo policy, for offline use by the same signed-in account.
        if(cacheKey && (validOfficials || validLines || validConfig)) {
          AsyncStorage.setItem(cacheKey,JSON.stringify(merged)).catch(()=>{});
        }
      }
      const cached=ready && !(validOfficials && validLines && validConfig);
      setRequiredDataReady(ready);
      setUsingOfflineSnapshot(cached);
      setLoadError(ready ? '' : 'اطلاعات ضروری مسئولان، خطوط یا الزام عکس در دسترس نیست؛ یک‌بار در حالت آنلاین بارگذاری کنید.');
      if(h.status==='fulfilled' && Array.isArray(h.value))setHistory(h.value);
      else if (snapshot && Array.isArray(snapshot.history))setHistory(snapshot.history);
      else setSyncWarning('سوابق بازدید فعلاً به‌روز نیست؛ ثبت جدید با اطلاعات معتبر همچنان امکان‌پذیر است.');
    } catch (error) {
      if(sequence!==loadSequenceRef.current)return;
      if(snapshot){
        setOfficials(snapshot.officials);
        setLines(snapshot.lines);
        setReqPhoto(snapshot.require_photo);
        setRequiredDataReady(true);
        setUsingOfflineSnapshot(true);
        setLoadError('');
      } else {
        setRequiredDataReady(false);
        setLoadError('اطلاعات اولیه بازدید دریافت نشد. ابتدا هنگام اتصال به اینترنت این صفحه را باز کنید.');
      }
    } finally {
      if(sequence===loadSequenceRef.current)setLoading(false);
    }
  };
  useEffect(() => {
    cameraBusyRef.current=null;pendingPhotoRef.current=null;setPhotoPhase('');setPhotoError('');setCameraSettingsNeeded(false);
    setOfficials([]);setLines([]);setHistory([]);setPicked(null);setPhoto(null);
    setRequiredDataReady(false);setUsingOfflineSnapshot(false);setLoadError('');
    load();
    return () => {loadSequenceRef.current++;cameraBusyRef.current=null;pendingPhotoRef.current=null;};
  }, [cacheKey]);

  const roles = useMemo(() => [...new Set(officials.map(o => o.role_title).filter(Boolean))], [officials]);

  const takePhoto = async (retry=false) => {
    if(cameraBusyRef.current||submitBusyRef.current)return;
    const token={};cameraBusyRef.current=token;
    const current=()=>cameraBusyRef.current===token;
    setPhotoError('');setCameraSettingsNeeded(false);setPhotoPhase('opening');
    Keyboard.dismiss();
    try {
      let asset=retry?pendingPhotoRef.current:null;
      if(!asset){
        const perm=await photoDeadline(requestCameraAccess,30000,'دریافت مجوز دوربین طول کشید؛ دوباره تلاش کنید.');
        if(!current())return;
        if(!perm?.granted){setCameraSettingsNeeded(perm?.canAskAgain===false);throw new Error('برای ثبت تصویر حضور مسئول، دسترسی دوربین را فعال کنید.');}
        if(!(await waitForCameraRelease()))throw new Error('دوربین هنوز در حال استفاده است. دوباره تلاش کنید.');
        if(!current())return;
        setPhotoPhase('camera');
        const r=await launchCamera({mediaTypes:['images'],cameraType:ImagePicker.CameraType?.back||'back',quality:0.8,allowsEditing:false,base64:false,exif:false},{timeoutMs:180000});
        if(!current())return;
        if(r?.canceled)return;
        if(!r?.assets?.[0]?.uri)throw new Error('دوربین تصویری برنگرداند؛ دوباره عکس بگیرید.');
        asset=r.assets[0];pendingPhotoRef.current=asset;
      }
      setPhotoPhase('processing');
      const c=await photoDeadline(()=>compressToDataUri(asset.uri,{sourceWidth:asset.width,sourceHeight:asset.height}),30000,'پردازش تصویر طول کشید؛ همان تصویر را دوباره پردازش کنید یا عکس تازه بگیرید.');
      if(!current())return;
      if(!c?.startsWith('data:image/jpeg;base64,'))throw new Error('تصویر دوربین قابل پردازش نبود.');
      setPhoto(c);pendingPhotoRef.current=null;
    } catch (e) {
      if(current())setPhotoError('ثبت تصویر ناموفق بود: '+(e?.message||'دوربین را ببندید و دوباره تلاش کنید.'));
    } finally {
      if(current()){cameraBusyRef.current=null;setPhotoPhase('');}
    }
  };

  async function submit() {
    if (submitBusyRef.current || busy || cameraBusyRef.current) return;
    if (!requiredDataReady || loadError) return Alert.alert('اطلاعات ناقص', 'ابتدا اطلاعات ضروری مسئولان و خطوط را دریافت کنید.');
    if (!picked) return Alert.alert('توجه', 'یک مسئول را انتخاب کنید.');
    if (!officials.some(o => String(o.id)===String(picked.id)))
      return Alert.alert('اطلاعات مسئول تغییر کرده', 'فهرست مسئولان را تازه‌سازی و شخص را دوباره انتخاب کنید.');
    if (!lineId) return Alert.alert('توجه', 'انتخاب خط الزامی است.');
    if (!lines.some(l => String(l.id)===String(lineId)))
      return Alert.alert('خط نامعتبر', 'برای ثبت بازدید خطی را از فهرست مجاز خود انتخاب کنید.');
    if (!note.trim()) return Alert.alert('توجه', 'درج توضیحات الزامی است.');
    if ((reqPhoto || usingOfflineSnapshot) && !photo) return Alert.alert('عکس الزامی است', 'برای ثبت آفلاین عکس الزامی است؛ ممکن است سیاست الزام عکس در سرور تغییر کرده باشد.');
    submitBusyRef.current=true;setBusy(true);
    try {
      let lat, lng;
      try { const p = await getFastPosition({ maxAgeMs: 15000, timeoutMs: 8000 }); if (p) { lat = p.coords.latitude; lng = p.coords.longitude; } } catch {}
      // The server verifies the selected official, line and photo policy
      // again on replay. Capture position while online or from cached GPS.
      const payload={official_id:picked.id,line_id:lineId,note,lat,lng,photo_data:photo};
      const r = photo?await submitDurableOfficialVisit(payload):await postOrQueue('/official-visits', payload);
      if (!r.queued) playSound('officialPresenceRegistered').catch(() => {});
      Alert.alert(r.queued ? (r.needsReview?'نیازمند بررسی':'در صف ارسال') : 'ثبت شد',
        r.queued ? (r.needsReview?'درخواست و عکس محفوظ است؛ وضعیت را در صف ارسال بررسی کنید.':'حضور مسئول و تصویر ذخیره شد و بعداً ارسال می‌شود.') : 'حضور مسئول در خط ثبت شد.');
      setPicked(null); setNote(''); setLineId(null); setPhoto(null); setNameQ(''); setRoleSel(''); if (!r.queued) load();
    } catch (e) { Alert.alert('خطا', e.message || 'ثبت ناموفق'); }
    finally { submitBusyRef.current=false;setBusy(false); }
  }

  if (loading) return <View style={s.center}><ActivityIndicator color={C.brand} /></View>;

  const filtered = officials.filter((o) =>
    (!roleSel || o.role_title === roleSel) &&
    (!nameQ || ((o.first_name || '') + ' ' + (o.last_name || '')).indexOf(nameQ) >= 0));

  return (
    <>
    <ScrollView keyboardShouldPersistTaps="handled" persistentScrollbar={true} style={{ backgroundColor: '#f3f8f6' }} contentContainerStyle={{ padding: 16, paddingBottom: 56 }}>
      {usingOfflineSnapshot && <View style={s.offlineInfo}><MaterialCommunityIcons name="cloud-off-outline" size={19} color="#775600"/><Text style={s.offlineInfoText}>اطلاعات مسئولان و خطوط از ذخیره معتبر قبلی این حساب خوانده شده است. ثبت‌های جدید در حالت قطع ارتباط در صف ارسال می‌مانند و هنگام اتصال توسط سرور بازبینی می‌شوند.</Text></View>}
      {!!syncWarning && <Text style={s.syncWarning}>{syncWarning}</Text>}
      {!!loadError && <View style={s.loadErrorCard}><MaterialCommunityIcons name="alert-circle-outline" size={24} color="#9f2820"/><Text style={s.loadErrorText}>{loadError}</Text><TouchableOpacity accessibilityRole="button" onPress={load} style={s.retryLoad}><Text style={s.retryLoadText}>تلاش دوباره</Text></TouchableOpacity></View>}
      <View style={s.hero}><View style={s.heroRow}><MaterialCommunityIcons name="account-check-outline" size={27} color="#f3d89d"/><Text style={s.heroTitle}>ثبت حضور مسئولین در خط</Text></View><Text style={s.heroSubtitle}>اطلاعات بازدید میدانی را ثبت و سوابق خود را مشاهده کنید.</Text></View>
      <View style={s.formCard}>
      <View style={s.sectionRow}><MaterialCommunityIcons name="account-tie-outline" size={20} color={C.brand}/><Text style={s.label}>۱. سمت مسئول</Text></View>
      <TouchableOpacity accessibilityRole="button" style={s.select} onPress={() => setRoleOpen(true)}><Text style={[s.selectTxt, !roleSel && {color:C.muted}]}>{roleSel || 'انتخاب یا جستجوی سمت مسئول'}</Text><MaterialCommunityIcons name="chevron-down" size={22} color={C.muted}/></TouchableOpacity>
      <Modal visible={roleOpen} animationType="slide" transparent onRequestClose={() => setRoleOpen(false)}>
        <ModalKeyboardView style={s.modalWrap}><View style={s.modalCard}>
          <Text style={s.modalTitle}>انتخاب سمت مسئول</Text>
          <TextInput style={s.input} value={roleQ} onChangeText={setRoleQ} placeholder="جستجوی سمت…" placeholderTextColor={C.muted} autoFocus/>
          <FlatList data={roles.filter(r => r.includes(roleQ.trim()))} keyExtractor={r => r} style={{maxHeight:350,marginTop:10}} ListEmptyComponent={<Text style={s.empty}>سمتی یافت نشد.</Text>} renderItem={({item})=><TouchableOpacity style={s.optRow} onPress={() => {setRoleSel(item);setPicked(null);setNameQ('');setRoleOpen(false);setRoleQ('');}}><Text style={s.optName}>{item}</Text></TouchableOpacity>}/>
          <TouchableOpacity style={s.modalClose} onPress={() => setRoleOpen(false)}><Text style={s.modalCloseTxt}>بستن</Text></TouchableOpacity>
        </View></ModalKeyboardView>
      </Modal>
      <View style={s.sectionRow}><MaterialCommunityIcons name="account-search-outline" size={20} color={C.brand}/><Text style={s.label}>۲. انتخاب مسئول</Text></View>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="انتخاب مسئول" accessibilityState={{ disabled: !roleSel }} style={s.select} onPress={() => { if (!roleSel) { Alert.alert('توجه', 'ابتدا سمت مسئول را انتخاب کنید.'); return; } setDropOpen(true); }}>
        <Text style={[s.selectTxt, !picked && { color: C.muted }]}>{picked ? `${picked.first_name} ${picked.last_name}` : (roleSel ? 'برای انتخاب/جستجو ضربه بزنید' : 'ابتدا سمت را انتخاب کنید')}</Text>
        <Text style={{ color: C.muted }}>▾</Text>
      </TouchableOpacity>

      <Modal visible={dropOpen} animationType="slide" transparent onRequestClose={() => setDropOpen(false)}>
        <ModalKeyboardView style={s.modalWrap}>
          <View style={s.modalCard}>
            <Text style={s.modalTitle}>انتخاب مسئول ({roleSel || 'همه'})</Text>
            <TextInput style={s.input} value={nameQ} onChangeText={setNameQ} placeholder="جستجوی نام/نام خانوادگی" placeholderTextColor={C.muted} autoFocus />
            <FlatList keyboardShouldPersistTaps="handled" data={filtered} keyExtractor={(it) => String(it.id)} style={{ maxHeight: 320, flexShrink: 1, marginTop: 8 }}
              ListEmptyComponent={<Text style={s.empty}>موردی یافت نشد.</Text>}
              renderItem={({ item }) => (
                <TouchableOpacity style={s.optRow} onPress={() => { setPicked(item); setDropOpen(false); }}>
                  <Text style={s.optName}>{item.first_name} {item.last_name}</Text>
                  <Text style={s.optRole}>{item.role_title}</Text>
                </TouchableOpacity>
              )} />
            <TouchableOpacity style={s.modalClose} onPress={() => setDropOpen(false)}><Text style={s.modalCloseTxt}>بستن</Text></TouchableOpacity>
          </View>
        </ModalKeyboardView>
      </Modal>

      <View style={s.sectionRow}><MaterialCommunityIcons name="map-marker-path" size={20} color={C.brand}/><Text style={s.label}>۳. خط مورد بازدید (الزامی)</Text></View>
      {lines.length === 0 ? <Text style={s.empty}>خطی به شما اختصاص نیافته است.</Text> : (
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="انتخاب خط محل حضور" style={s.select} onPress={() => setLineOpen(true)}>
          <Text style={[s.selectTxt, !lineId && { color: C.muted }]}>{(() => { const pl = lines.find((l) => l.id === lineId); return pl ? `خط ${pl.code}${pl.origin ? ` (${pl.origin} - ${pl.destination || ''})` : ''}` : 'انتخاب/جستجوی خط'; })()}</Text>
          <Text style={{ color: C.muted }}>▾</Text>
        </TouchableOpacity>
      )}

      <Modal visible={lineOpen} animationType="slide" transparent onRequestClose={() => setLineOpen(false)}>
        <ModalKeyboardView style={s.modalWrap}>
          <View style={s.modalCard}>
            <Text style={s.modalTitle}>انتخاب خط</Text>
            <TextInput style={s.input} value={lineQ} onChangeText={setLineQ} placeholder="جستجو بر اساس شماره یا نام خط" placeholderTextColor={C.muted} autoFocus />
            <FlatList keyboardShouldPersistTaps="handled" data={lines.filter((l) => !lineQ || String(l.code).indexOf(lineQ) >= 0 || ((l.origin || '') + (l.destination || '')).indexOf(lineQ) >= 0)} keyExtractor={(it) => String(it.id)} style={{ maxHeight: 320, flexShrink: 1, marginTop: 8 }}
              ListEmptyComponent={<Text style={s.empty}>خطی یافت نشد.</Text>}
              renderItem={({ item }) => (
                <TouchableOpacity style={s.optRow} onPress={() => { setLineId(item.id); setLineOpen(false); }}>
                  <Text style={s.optName}>خط {item.code}</Text>
                  {!!item.origin && <Text style={s.optRole}>{item.origin} - {item.destination || ''}</Text>}
                </TouchableOpacity>
              )} />
            <TouchableOpacity style={s.modalClose} onPress={() => setLineOpen(false)}><Text style={s.modalCloseTxt}>بستن</Text></TouchableOpacity>
          </View>
        </ModalKeyboardView>
      </Modal>

      <View style={s.sectionRow}><MaterialCommunityIcons name="camera-outline" size={20} color={C.brand}/><Text style={s.label}>۴. عکس حضور مسئول {reqPhoto || usingOfflineSnapshot ? '(الزامی)' : '(اختیاری)'}</Text></View>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={photo ? 'گرفتن دوباره عکس حضور مسئول' : 'گرفتن عکس حضور مسئول'} style={[s.photoBtn,(!!photoPhase||busy)&&{opacity:0.6}]} disabled={!!photoPhase||busy} onPress={()=>takePhoto(false)}>
        <Text style={s.photoBtnTxt}>{photoPhase==='opening'?'در حال آماده‌سازی دوربین…':photoPhase==='camera'?'در انتظار دوربین گوشی…':photoPhase==='processing'?'در حال پردازش تصویر…':photo ? '✓ عکس گرفته شد (تعویض)' : 'الصاق تصویر با دوربین گوشی'}</Text>
      </TouchableOpacity>
      {!!photoError&&<View style={s.photoErrorBox}><Text accessibilityRole="alert" style={s.loadErrorText}>{photoError}</Text>
        {cameraSettingsNeeded&&<TouchableOpacity style={s.photoBtn} onPress={()=>Linking.openSettings().catch(()=>Alert.alert('دسترسی دوربین','مجوز دوربین را از تنظیمات گوشی فعال کنید.'))}><Text style={s.photoBtnTxt}>تنظیمات مجوز دوربین</Text></TouchableOpacity>}
        {!!pendingPhotoRef.current&&<TouchableOpacity style={s.photoBtn} disabled={!!photoPhase||busy} onPress={()=>takePhoto(true)}><Text style={s.photoBtnTxt}>پردازش دوباره همین تصویر</Text></TouchableOpacity>}
      </View>}
      {photo ? <Image source={{ uri: photo }} style={{ width: '100%', height: 170, borderRadius: 12, marginTop: 8 }} resizeMode="cover" /> : null}

      <View style={s.sectionRow}><MaterialCommunityIcons name="text-box-outline" size={20} color={C.brand}/><Text style={s.label}>۵. توضیحات (الزامی)</Text></View>
      <TextInput style={[s.input,s.noteInput]} multiline textAlignVertical="top" value={note} onChangeText={setNote} placeholder="مثلاً بازدید میدانی از خط ۵۰۰" placeholderTextColor={C.muted} />

      <TouchableOpacity accessibilityRole="button" style={[s.btn, (busy||!!loadError||!!photoPhase) && { opacity: 0.6 }]} disabled={busy||!!loadError||!!photoPhase} onPress={submit}><MaterialCommunityIcons name="check-circle-outline" size={21} color="#fff"/><Text style={s.btnTxt}>{busy ? 'در حال ثبت…' : 'ثبت حضور مسئول'}</Text></TouchableOpacity>
      </View>

      <View style={s.historyHeader}><View style={s.sectionRow}><MaterialCommunityIcons name="history" size={21} color={C.brand}/><Text style={s.historyHeading}>آخرین ثبت‌های شما</Text></View><Text style={s.historyCount}>{faNum(history.length)} ثبت</Text></View>
      {history.length === 0 && <View style={s.histCard}><Text style={s.empty}>هنوز حضوری ثبت نشده است.</Text></View>}
      {history.map((h, i) => {
        const key = String(h.id ?? i);
        const open = expandedHistory === key;
        return <View key={key} style={s.histCard}>
          <TouchableOpacity accessibilityRole="button" accessibilityState={{expanded:open}} style={s.historySummary} onPress={() => setExpandedHistory(open ? null : key)}>
            <View style={s.historyIcon}><MaterialCommunityIcons name="account-check-outline" size={22} color={C.brand}/></View>
            <View style={{flex:1}}><Text style={s.histTitle}>{h.official || 'مسئول'}{h.line ? ` — خط ${faNum(h.line)}` : ''}</Text><Text style={s.histTime}>{faNum(fj(h.created_at))}</Text></View>
            <MaterialCommunityIcons name={open?'chevron-up':'chevron-down'} size={22} color={C.muted}/>
          </TouchableOpacity>
          {open && <View style={s.historyDetails}><Text style={s.histNote}>{h.note || 'توضیحی ثبت نشده است.'}</Text></View>}
        </View>;
      })}

    </ScrollView>
    <Modal visible={busy} transparent animationType="fade" onRequestClose={() => {}}>
      <View style={s.overlay}>
        <View style={s.overlayBox} accessibilityViewIsModal accessibilityState={{busy:true}}>
          <ActivityIndicator size="large" color={C.brand} />
          <Text accessibilityLiveRegion="polite" style={s.overlayTxt}>در حال ثبت حضور…</Text>
          <Text style={s.overlaySub}>دریافت موقعیت و ارسال اطلاعات. لطفاً صبر کنید.</Text>
        </View>
      </View>
    </Modal>
    </>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.paper },
  offlineInfo: {flexDirection:'row-reverse',alignItems:'center',gap:8,backgroundColor:'#fff7de',padding:12,borderRadius:12,marginBottom:10},
  offlineInfoText: {flex:1,fontFamily:FONT.regular,fontSize:12,color:'#775600',textAlign:'right'},
  syncWarning: {fontFamily:FONT.regular,color:'#775600',textAlign:'right',fontSize:12,marginBottom:10},
  loadErrorCard: { backgroundColor: '#fff2f0', borderWidth: 1, borderColor: '#eec6c1', borderRadius: 16, padding: 14, marginBottom: 14, alignItems: 'center', gap: 10 },
  loadErrorText: { fontFamily: FONT.regular, color: '#89241e', fontSize: 13, textAlign: 'center', lineHeight: 22 },
  retryLoad: { minHeight: 48, minWidth: 150, backgroundColor: C.brand, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  retryLoadText: { fontFamily: FONT.bold, color: '#fff', fontSize: 13 },
  label: { fontFamily: FONT.bold, color: C.ink, fontSize: 13.5, textAlign: 'right', flexShrink:1 },
  hero:{backgroundColor:'#075f51',borderRadius:16,padding:16,marginBottom:15,elevation:3},
  heroRow:{flexDirection:'row-reverse',alignItems:'center',gap:10},
  heroTitle:{fontFamily:FONT.bold,fontSize:20,color:'#fff',textAlign:'right'},
  heroSubtitle:{fontFamily:FONT.regular,fontSize:13,color:'#e3f4ed',textAlign:'right',marginTop:9,lineHeight:21},
  formCard:{backgroundColor:'#fff',borderWidth:1,borderColor:'#dceae2',borderRadius:21,padding:16,elevation:1},
  sectionRow:{flexDirection:'row-reverse',alignItems:'center',gap:7,marginTop:13,marginBottom:9},
  noteInput:{minHeight:100},
  historyHeader:{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',marginTop:19,marginBottom:6},
  historyHeading:{fontFamily:FONT.bold,fontSize:15,color:C.ink},
  historyCount:{fontFamily:FONT.bold,color:C.brand,backgroundColor:'#e7f5ef',paddingHorizontal:10,paddingVertical:5,borderRadius:9},
  historySummary:{flexDirection:'row-reverse',alignItems:'center',gap:10},
  historyIcon:{width:40,height:40,borderRadius:12,backgroundColor:'#e7f5ef',alignItems:'center',justifyContent:'center'},
  historyDetails:{borderTopWidth:1,borderTopColor:C.line,marginTop:12,paddingTop:10},
  chips: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
  chip: { borderColor: C.line, borderWidth: 1, backgroundColor: '#fff', borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12 },
  chipTxt: { fontFamily: FONT.bold, fontSize: 12.5, color: C.ink, textAlign: 'right' },
  chipRole: { fontFamily: FONT.regular, fontSize: 10.5, color: C.muted, textAlign: 'right' },
  lchip: { borderColor: C.line, borderWidth: 1, backgroundColor: '#fff', borderRadius: 99, paddingVertical: 7, paddingHorizontal: 14 },
  input: { backgroundColor: '#fff', borderColor: C.line, borderWidth: 1, borderRadius: 13, padding: 12, textAlign: 'right', fontFamily: FONT.regular, color: C.ink },
  select: { backgroundColor: '#fff', borderColor: C.line, borderWidth: 1, borderRadius: 13, padding: 13, flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center' },
  selectTxt: { fontFamily: FONT.bold, color: C.ink, fontSize: 13.5, textAlign: 'right', flex: 1 },
  modalWrap: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#f3f8f6', borderTopLeftRadius: 27, borderTopRightRadius: 27, padding: 19, maxHeight: '85%' },
  modalTitle: { fontFamily: FONT.bold, color: C.ink, fontSize: 15, textAlign: 'right', marginBottom: 10 },
  optRow: { backgroundColor: '#fff', borderColor: C.line, borderWidth: 1, borderRadius: 16, padding: 15, marginBottom: 10 },
  optName: { fontFamily: FONT.bold, color: C.ink, fontSize: 14, textAlign: 'right' },
  optRole: { fontFamily: FONT.regular, color: C.muted, fontSize: 11.5, textAlign: 'right', marginTop: 2 },
  modalClose: { backgroundColor: C.ink, borderRadius: 16, padding: 15, alignItems: 'center', marginTop: 6 },
  modalCloseTxt: { color: '#fff', fontFamily: FONT.bold },
  photoBtn: { borderWidth: 1, borderColor: C.brand, borderRadius: 12, paddingVertical: 12, alignItems: 'center', backgroundColor: '#e7f3ee' },
  photoBtnTxt: { color: C.brand, fontFamily: FONT.bold, fontSize: 14 },
  photoErrorBox:{marginTop:8,padding:10,borderRadius:12,backgroundColor:'#fff2f0',gap:8},
  btn: { backgroundColor: C.brand, borderRadius: 14, padding: 14, alignItems: 'center', justifyContent:'center',flexDirection:'row-reverse',gap:9,marginTop:18,minHeight:54 },
  btnTxt: { color: '#fff', fontFamily: FONT.bold, fontSize: 15 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  overlayBox: { backgroundColor: '#fff', borderRadius: 16, padding: 26, alignItems: 'center', width: '85%', maxWidth: 320 },
  overlayTxt: { fontFamily: FONT.bold, color: C.ink, fontSize: 15, marginTop: 14 },
  overlaySub: { fontFamily: FONT.regular, color: C.muted, fontSize: 12, marginTop: 6, textAlign: 'center' },
  empty: { color: C.muted, fontFamily: FONT.regular, textAlign: 'center', paddingVertical: 12 },
  histCard: { backgroundColor: '#fff', borderColor: '#dceae2', borderWidth: 1, borderRadius: 18, padding: 16, marginBottom: 9, elevation: 1 },
  histTitle: { fontFamily: FONT.bold, color: C.ink, textAlign: 'right' },
  histNote: { fontFamily: FONT.regular, color: C.ink, fontSize: 13, textAlign: 'right', marginTop: 2 },
  histTime: { fontFamily: FONT.regular, color: C.muted, fontSize: 11, textAlign: 'right', marginTop: 4 },
});
