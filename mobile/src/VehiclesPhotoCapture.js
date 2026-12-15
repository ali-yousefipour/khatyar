import React, { useState, useRef, useEffect } from 'react';
import { faNum } from './num';
import { View, StyleSheet, Image, ScrollView, useWindowDimensions, Linking } from 'react-native';
import { Text, TouchableOpacity } from './components/AppText';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import { captureRef } from 'react-native-view-shot';
import { C, FONT } from './theme';
import { fjDateTime } from './jdate';
import ActivityIndicator from './components/PulseLoadingIndicator';
import { getImageConfig, compressToDataUri } from './img';
import { getAppConfig } from './appconfig';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCameraSession, waitForCameraRelease } from './cameraSession';
import { launchCamera, ImagePicker } from './cameraLock';
import { request, cachedValue } from './api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useAuth} from './auth';

export default function VehiclesPhotoCapture({ onCapture, onCancel, station = null, systemCameraFirst = true, autoConfirm = false, manualSystemCamera = false, active = true }) {
  const {user}=useAuth();
  const [perm, requestPerm] = useCameraPermissions();
  const camRef = useRef(null);
  const shotRef = useRef(null);
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [shot, setShot] = useState(null);
  const [metaBusy, setMetaBusy] = useState(false);
  const [stamp, setStamp] = useState({ date: '', coords: 'در حال دریافت موقعیت…', street: '', dist: '', source: '', operator: '', line: '', nearest: '' });
  const [coords, setCoords] = useState(null);
  const [error, setError] = useState('');
  const [imageReady, setImageReady] = useState(false);
  const [systemCameraOpen, setSystemCameraOpen] = useState(false);
  const [useInlineCamera] = useState(!systemCameraFirst);
  const captureGeneration = useRef(0);
  const autoCameraStarted = useRef(false);
  const permissionPromptStarted=useRef(false);
  const autoSubmissionStarted = useRef(false);
  const { cameraActive, cameraKey, restartCamera } = useCameraSession(active && !!perm?.granted && !shot && !systemCameraOpen && useInlineCamera);

  useEffect(() => { if (!cameraActive) setCameraReady(false); }, [cameraActive]);
  useEffect(()=>{
    if(!perm||perm.granted||!perm.canAskAgain||permissionPromptStarted.current)return;
    permissionPromptStarted.current=true;
    requestPerm().catch(()=>setError('دسترسی دوربین صادر نشد؛ مجوز را در تنظیمات گوشی بررسی کنید.'));
  },[perm?.granted,perm?.canAskAgain]);
  // Some Android devices report a mounted camera without delivering preview frames.
  // Recreate the native camera once if its ready event never arrives.
  const previewRetryRef = useRef(0);
  // onCameraReady does not guarantee that Android has produced visible preview frames.
  // Keep a user-triggered native remount available even when ready was reported.
  const recoverPreview = () => {
    if (busy || shot) return;
    setCameraReady(false);
    setError('در حال راه‌اندازی مجدد پیش‌نمایش دوربین…');
    previewRetryRef.current = 0;
    restartCamera();
  };
  useEffect(() => {
    if (!cameraActive || cameraReady || shot) return undefined;
    const timer = setTimeout(() => {
      if (previewRetryRef.current < 2) {
        previewRetryRef.current += 1;
        setError('پیش‌نمایش دوربین آماده نشد؛ در حال راه‌اندازی مجدد…');
        restartCamera();
      } else {
        setError('پیش‌نمایش دوربین فعال نشد. دوربین را دوباره راه‌اندازی کنید یا برنامه‌های استفاده‌کننده از دوربین را ببندید.');
      }
    }, 6500);
    return () => clearTimeout(timer);
  }, [cameraActive, cameraReady, cameraKey, shot]);
  useEffect(() => {
    if (cameraReady) { setError(''); previewRetryRef.current = 0; }
  }, [cameraReady]);
  // Keep retry count bounded across native mount failures. A successful photo
  // starts a fresh session when the user chooses to retake it.
  useEffect(() => {
    if (shot) previewRetryRef.current = 0;
  }, [shot]);
  useEffect(() => () => { captureGeneration.current += 1; }, []);

  useEffect(() => {
    getAppConfig(false).catch(() => {});
  }, []);

  function haversine(a, b, c, d) {
    const R = 6371000, t = Math.PI / 180, dl = (c - a) * t, do_ = (d - b) * t;
    const x = Math.sin(dl / 2) ** 2 + Math.cos(a * t) * Math.cos(c * t) * Math.sin(do_ / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(x)));
  }

  async function readLocation(onFix) {
    try {
      const p = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
        maximumAge: 15000,
      });
      const lat = p?.coords?.latitude ?? null;
      const lng = p?.coords?.longitude ?? null;
      const rawAccuracy=p?.coords?.accuracy;
      const accuracy=Number.isFinite(rawAccuracy)&&rawAccuracy>=0?rawAccuracy:null;
      const locationMeta={accuracy,accuracy_m:accuracy,
        timestamp_ms:p?.timestamp!=null&&Number.isFinite(Number(p.timestamp))?Number(p.timestamp):null,
        mocked:typeof p?.mocked==='boolean'?p.mocked:null};
      if (lat == null || lng == null) return { lat: null, lng: null, street: '', dist: '', ...locationMeta };
      // Preserve the GPS fix even when auxiliary street-name providers time out.
      onFix?.({lat,lng,...locationMeta});

      let street = '';
      let source = '';
      // Offline fallback is restricted to an actual nearby road resolved in the
      // last 24 hours; never display a road name from another station.
      const cacheKey='presence_last_street_v2';
      let lastRoad=null;
      try{
        const stored=JSON.parse(await AsyncStorage.getItem(cacheKey)||'null');
        if(stored?.street && Number(stored.lat) && Number(stored.lng) &&
           Date.now()-Number(stored.saved_at)<24*60*60*1000 &&
           haversine(lat,lng,Number(stored.lat),Number(stored.lng))<=75){
          lastRoad=stored;
        }
      }catch(_){}
      const deviceLookup=async()=>{
        try{
          const address=await Promise.race([
            Location.reverseGeocodeAsync({latitude:lat,longitude:lng}),
            new Promise(resolve=>setTimeout(()=>resolve([]),3500))
          ]);
          const row=address?.[0]||{};
          // Never mislabel a neighbourhood, city or landmark as a street.
          const road=String(row.street||'').trim();
          return road?{street:road,source:'device'}:null;
        }catch(_){return null}
      };
      const serverLookup=async()=>{
        try{
          const result=await request('/my/reverse-geocode?lat='+
            encodeURIComponent(lat.toFixed(6))+'&lng='+
            encodeURIComponent(lng.toFixed(6)),{
              noStore:true,timeoutMs:5500,queueIfOffline:false
            });
          const road=String(result?.street||'').trim();
          return road?{street:road,source:'openstreetmap'}:null;
        }catch(_){return null}
      };
      const neshanLookup=async()=>{
        try{
          const geo=await request('/geo/reverse?lat='+
            encodeURIComponent(lat.toFixed(6))+'&lng='+
            encodeURIComponent(lng.toFixed(6)),{
              noStore:true,timeoutMs:4500,queueIfOffline:false
            });
          const road=String(geo?.street||'').trim();
          return road?{street:road,source:'neshan'}:null;
        }catch(_){return null}
      };
      // Resolve independent providers in parallel. The previous sequential
      // fallback could finish AFTER the photo metadata timeout and silently
      // discard a valid map street. Reuse a nearby cached road without an
      // unnecessary Neshan call; fresh native/OSM results remain preferable.
      const [deviceRoad,serverRoad,mapRoad]=await Promise.all([
        deviceLookup(),serverLookup(),lastRoad?Promise.resolve(null):neshanLookup()
      ]);
      const resolved=deviceRoad||serverRoad||mapRoad||lastRoad;
      if(resolved){
        street=String(resolved.street).slice(0,120);
        source=resolved.source||'device';
        if(deviceRoad||serverRoad||mapRoad)await AsyncStorage.setItem(cacheKey,JSON.stringify({
          lat,lng,street,source,saved_at:Date.now()
        })).catch(()=>{});
      }

      let lineName='',nearestName='';
      let nearest=station;
      try {
        const open=JSON.parse(await AsyncStorage.getItem('attendance_local_open_v1')||'null');
        const snapshot=JSON.parse(await AsyncStorage.getItem('presence_line_metadata_v1')||'null');
        const stored=Number(snapshot?.user_id)===Number(user?.id)?snapshot:null;
        const config=stored||await cachedValue('/my/checkin-config');
        const line=(config?.lines||[]).find(item=>Number(item.id)===Number(open?.line_id));
        lineName=String([line?.code,line?.origin,line?.destination].filter(Boolean).join(' ـ ')||line?.name||'');
        const candidates=[...(config?.lines||[]).flatMap(item=>Array.isArray(item.geofences)?item.geofences:[]),...(Array.isArray(config?.stations)?config.stations:[])];
        let best=Infinity;
        for(const candidate of candidates){
          const a=Number(candidate?.center_lat??candidate?.lat??candidate?.latitude);
          const b=Number(candidate?.center_lng??candidate?.lng??candidate?.longitude);
          if(!Number.isFinite(a)||!Number.isFinite(b)||!a||!b)continue;
          const d=haversine(lat,lng,a,b);
          if(d<best){best=d;nearest=candidate;nearestName=String(candidate?.name||candidate?.title||candidate?.station_name||'');}
        }
        if(!nearestName&&nearest)nearestName=String(nearest?.name||nearest?.title||nearest?.station_name||'');
      }catch{}
      let dist = '';
      if (nearest?.center_lat != null && nearest?.center_lng != null) {
        try {
          const d = haversine(lat, lng, Number(nearest.center_lat??nearest.lat??nearest.latitude), Number(nearest.center_lng??nearest.lng??nearest.longitude));
          const edge = nearest.radius_m ? Math.max(0, d - (+nearest.radius_m)) : d;
          dist = `فاصله تا ایستگاه: ${faNum(Math.round(edge))} متر`;
        } catch (_) {}
      }
      return { lat, lng, street, dist, source, lineName, nearestName, ...locationMeta };
    } catch (_) {
      return { lat: null, lng: null, street: '', dist: '', accuracy:null, accuracy_m:null, timestamp_ms:null, mocked:null };
    }
  }

  // CameraX may report onCameraReady even when its preview surface is black.
  // The system camera is a camera-only fallback; no library/gallery access.
  async function openSystemCamera() {
    if (busy || shot || systemCameraOpen) return;
    setSystemCameraOpen(true); // unmount Expo CameraView before Android camera intent
    setCameraReady(false);
    setError('');
    const generation = ++captureGeneration.current;
    try {
      // Release CameraX surface before asking the OS camera application to open.
      if (!(await waitForCameraRelease())) throw new Error('camera_still_in_use');
      const result = await launchCamera({
        mediaTypes: ['images'],
        cameraType: ImagePicker.CameraType?.back || 'back',
        quality: 1,
        allowsEditing: false,
        base64: false,
        exif: false,
      });
      if (generation !== captureGeneration.current) return;
      if (result?.canceled) return;
      const uri = result?.assets?.[0]?.uri;
      if (!uri) throw new Error('system_camera_no_image');
      setBusy(true);
      await processPhoto(uri, generation);
    } catch (err) {
      if (generation === captureGeneration.current) {
        setError('دوربین گوشی باز نشد. دسترسی دوربین را بررسی کنید و دوباره تلاش کنید.');
      }
    } finally {
      setBusy(false);
      setSystemCameraOpen(false);
    }
  }

  useEffect(() => {
    if (!active || !systemCameraFirst || manualSystemCamera || !perm?.granted || autoCameraStarted.current) return;
    autoCameraStarted.current = true;
    openSystemCamera();
  }, [active, systemCameraFirst, perm?.granted]);

  async function processPhoto(uri, generation) {
    if (generation !== captureGeneration.current || !uri) return;
    setImageReady(false);
    setCameraReady(false);
    setCoords(null);
    setShot(uri);
    autoSubmissionStarted.current = false;
    setStamp({
      date: fjDateTime(new Date()),
      coords: 'در حال دریافت موقعیت…',
      street: '',
      dist: '',
      source: '',
    });
    setMetaBusy(true);
    // GPS and the street name are added to the captured image as before.
    let locationTimer, latestFix=null;
    Promise.race([readLocation(fix=>{latestFix=fix;}), new Promise(resolve => {
      locationTimer = setTimeout(() => resolve({ ...(latestFix||{lat:null,lng:null,accuracy:null,accuracy_m:null,timestamp_ms:null,mocked:null}), street: '', dist: '' }), 12000);
    })]).then(loc => {
      if (generation !== captureGeneration.current) return;
      const fix=loc.lat!=null&&loc.lng!=null?loc:(latestFix||loc);
      setCoords({ lat: fix.lat, lng: fix.lng, accuracy: fix.accuracy??fix.accuracy_m??null,
        accuracy_m:fix.accuracy_m??fix.accuracy??null,timestamp_ms:fix.timestamp_ms??null,
        mocked:typeof fix.mocked==='boolean'?fix.mocked:null });
      loc={...loc,lat:fix.lat,lng:fix.lng,accuracy:fix.accuracy??fix.accuracy_m??null,
        accuracy_m:fix.accuracy_m??fix.accuracy??null,timestamp_ms:fix.timestamp_ms??null,
        mocked:typeof fix.mocked==='boolean'?fix.mocked:null};
      setStamp(prev => ({
        ...prev,
        coords: loc.lat != null && loc.lng != null
          ? `${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)}` : 'موقعیت نامشخص',
        street: loc.street || '', dist: loc.dist || '', source: loc.source || '',
        operator:[user?.first_name,user?.last_name].filter(Boolean).join(' ')||user?.name||'',
        line:loc.lineName||'', nearest:loc.nearestName||'',
      }));
    }).catch(() => {
      if (generation === captureGeneration.current) {
        setCoords(null);
        setStamp(prev => ({ ...prev, coords: 'موقعیت نامشخص' }));
      }
    }).finally(() => {
      clearTimeout(locationTimer);
      if (generation === captureGeneration.current) setMetaBusy(false);
    });
  }

  async function snap() {
    if (!camRef.current || !cameraActive || !cameraReady || busy || systemCameraOpen) return;
    const generation = ++captureGeneration.current;
    setBusy(true);
    setError('');
    try {
      const photo = await camRef.current.takePictureAsync({
        quality: 1, exif: false, skipProcessing: false,
      });
      if (!photo?.uri) throw new Error('camera_empty_result');
      await processPhoto(photo.uri, generation);
    } catch (_) {
      setError('ثبت تصویر انجام نشد. از «دوربین اصلی گوشی» استفاده کنید.');
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    if (!shot || !imageReady || metaBusy || busy) return;
    setBusy(true);
    setError('');
    try {
      await getAppConfig().catch(()=>null); // Cached configuration is optional after the photo is already captured.
      const stamped = await captureRef(shotRef, { format: 'jpg', quality: 1 });
      const data = await compressToDataUri(stamped, {
        maxW: getImageConfig().maxWidth,
        quality: getImageConfig().quality,
      });
      if (!data) throw new Error('image_compression_failed');
      const submitted = await onCapture(data, coords);
      if (submitted === false) {
        setError('ارسال به سرور انجام نشد. برای ارسال دوباره همین تصویر تلاش کنید.');
        return;
      }
    } catch (_) {
      // Never submit the raw image when the required date/location watermark fails.
      setError('ثبت اطلاعات روی تصویر انجام نشد. دوباره تأیید کنید.');
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!autoConfirm || !shot || !imageReady || metaBusy || busy || autoSubmissionStarted.current) return;
    autoSubmissionStarted.current = true;
    confirm();
  }, [autoConfirm, shot, imageReady, metaBusy, busy]);

  if (!perm) return <View style={s.center}><ActivityIndicator color={C.brand} /></View>;

  if (!perm.granted) {
    return (
      <View style={s.center}>
        <Text style={s.hint}>برای گرفتن عکس، اجازهٔ دوربین لازم است.</Text>
        <TouchableOpacity style={s.btn} onPress={() => perm.canAskAgain ? requestPerm().catch(() => setError('دسترسی دوربین برقرار نشد.')) : Linking.openSettings()}>
          <Text style={s.btnTxt}>اجازهٔ دوربین</Text>
        </TouchableOpacity>
        {!!error && <Text style={s.error}>{error}</Text>}
      </View>
    );
  }

  if (shot) {
    const shotHeight = Math.max(190, Math.min(Math.round(height * 0.38), 390));
    return (
      <View style={s.previewWrap}>
        <ScrollView
          style={s.previewScroll}
          contentContainerStyle={[s.previewContent, { paddingBottom: Math.max(28, insets.bottom + 28) }]}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {!autoConfirm ? <Text accessibilityRole="header" style={s.title}>تأیید عکس خودروهای خط</Text> : null}
          <View
            ref={shotRef}
            collapsable={false}
            style={[s.shotBox, { height: shotHeight }]}
          >
            <Image source={{ uri: shot }} style={s.shotImg} resizeMode="contain"
              onLoad={() => setImageReady(true)}
              onError={() => { setImageReady(false); setError('نمایش عکس انجام نشد. دوباره عکس بگیرید.'); }} />
            <View style={s.stampBox} accessible accessibilityLabel={['خطیار، صحت‌سنجی حضور',stamp.date,'کاربر '+(stamp.operator||'نامشخص'),'خط '+(stamp.line||'نامشخص'),'ایستگاه '+(stamp.nearest||'نامشخص'),'خیابان '+(stamp.street||'نامشخص'),'مختصات '+stamp.coords].join('، ')}>
              <View style={s.stampHeader}>
                <Text numberOfLines={1} style={s.stampBrand}>خطیار • صحت‌سنجی حضور</Text>
                <Text numberOfLines={1} style={s.stampDate}>{stamp.date}</Text>
              </View>
              <Text numberOfLines={1} ellipsizeMode="tail" style={s.stampTxt}>کاربر: {stamp.operator || 'نامشخص'}  |  خط: {stamp.line || 'نامشخص'}</Text>
              <Text numberOfLines={1} ellipsizeMode="tail" style={s.stampTxt}>ایستگاه: {stamp.nearest || 'نامشخص'}</Text>
              <Text numberOfLines={2} ellipsizeMode="tail" style={s.stampGeo}>موقعیت: {faNum(stamp.coords)}  •  خیابان: {stamp.street || 'نامشخص'}</Text>
              {stamp.source === 'openstreetmap' ? <Text style={s.attribution}>© OpenStreetMap contributors</Text> : null}
            </View>
          </View>

          {autoConfirm ? <View style={s.processingOverlay}>
            {!error && <ActivityIndicator color={C.brand} />}
            <Text style={s.processingText}>{metaBusy ? 'در حال تکمیل اطلاعات موقعیت…' : 'در حال آماده‌سازی و ارسال تصویر…'}</Text>
            {error ? <><Text style={s.error}>{error}</Text><TouchableOpacity style={s.btn} onPress={confirm}><Text style={s.btnTxt}>تلاش دوباره برای ارسال</Text></TouchableOpacity></> : null}
          </View> : <>
          {metaBusy ? <Text style={s.metaLoading}>در حال تکمیل اطلاعات موقعیت…</Text> : null}
          <Text style={s.previewNote}>تصویر و اطلاعات موقعیت را بررسی کنید و سپس تأیید و ارسال را بزنید.</Text>
          {error ? <Text style={s.error}>{error}</Text> : null}
          <View style={s.rowBtns}>
            <TouchableOpacity style={[s.btn, s.outline]} disabled={busy} onPress={() => { captureGeneration.current += 1; setCameraReady(false); setImageReady(false); setCoords(null); setShot(null); setError(''); setMetaBusy(false); }}>
              <Text style={[s.btnTxt, { color: C.brand }]}>دوباره</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.btn, (!imageReady || metaBusy) && s.disabled]} onPress={confirm} disabled={busy || !imageReady || metaBusy}>
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnTxt}>تأیید و ارسال</Text>}
            </TouchableOpacity>
          </View>
          </>}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={s.camWrap}>
      {systemCameraFirst ? <View style={s.center}>
        {busy || systemCameraOpen ? <ActivityIndicator color={C.brand} /> : null}
        {!autoConfirm && <Text style={s.hint}>برای ثبت تصویر خودروهای خط، دوربین پشت گوشی باز می‌شود.</Text>}
        {error ? <Text style={s.error}>{error}</Text> : null}
        <TouchableOpacity accessibilityRole="button" style={[s.btn,{flex:0}]} disabled={busy || systemCameraOpen} onPress={openSystemCamera}><Text style={s.btnTxt}>باز کردن دوربین گوشی</Text></TouchableOpacity>
      </View> : <>
      {cameraActive && useInlineCamera && !systemCameraOpen && <CameraView
        key={cameraKey}
        ref={camRef}
        style={s.cam}
        facing="back"
        mode="picture"
        active
        onCameraReady={() => { setCameraReady(true); setError(''); }}
        onMountError={(event) => {
          setCameraReady(false);
          if (previewRetryRef.current < 2) {
            previewRetryRef.current += 1;
            setError('اتصال به دوربین برقرار نشد؛ تلاش مجدد به‌صورت خودکار انجام می‌شود.');
            restartCamera();
          } else {
            setError(event?.message || 'دوربین دستگاه در دسترس نیست. برنامه‌های دیگر استفاده‌کننده از دوربین را ببندید.');
          }
        }}
      />}
      <ScrollView style={s.bottom} contentContainerStyle={[s.cameraControls,{paddingBottom:Math.max(20,insets.bottom+12)}]}>
        <Text accessibilityRole="header" style={s.captureTitle}>عکس خودروهای خط</Text>
        <Text style={s.hint}>با دوربین پشت، از خودروهای حاضر در خط عکس بگیرید. تاریخ، ساعت و موقعیت به‌صورت خودکار روی عکس درج می‌شود.</Text>
        {error ? <Text style={s.error}>{error}</Text> : null}
        {useInlineCamera && !cameraReady && !error ? <Text style={s.cameraOnly}>در حال آماده‌سازی دوربین…</Text> : null}
        {useInlineCamera && <TouchableOpacity style={[s.shutter, (!cameraReady || busy) && s.disabled]} accessibilityRole="button" accessibilityLabel="گرفتن عکس خودروهای خط" onPress={snap} disabled={!cameraReady || busy}>
          {busy ? <ActivityIndicator color="#fff" /> : <View style={s.shutterInner} />}
        </TouchableOpacity>}
        {useInlineCamera && <TouchableOpacity accessibilityRole="button" disabled={busy || systemCameraOpen} onPress={recoverPreview} style={s.retryButton}>
          <Text style={s.retryText}>تصویر سیاه است؟ راه‌اندازی دوباره دوربین</Text>
        </TouchableOpacity>}
        <TouchableOpacity accessibilityRole="button" disabled={busy || systemCameraOpen} onPress={openSystemCamera} style={[s.retryButton, s.nativeButton]}>
          <Text style={s.retryText}>{systemCameraOpen ? 'در حال بازکردن دوربین گوشی…' : 'عکس‌برداری با دوربین اصلی گوشی'}</Text>
        </TouchableOpacity>

        {onCancel ? <TouchableOpacity onPress={onCancel}><Text style={s.cancel}>انصراف</Text></TouchableOpacity> : null}
        <Text style={s.cameraOnly}>ثبت تصویر فقط با دوربین پشت گوشی انجام می‌شود و انتخاب از گالری در این مرحله وجود ندارد.</Text>
      </ScrollView>
      </>}
    </View>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#000' },
  camWrap: { flex: 1, minHeight: 0, backgroundColor: '#000', overflow: 'hidden' },
  cam: { ...StyleSheet.absoluteFillObject },
  bottom: { position: 'absolute', bottom: 0, left: 0, right: 0, maxHeight:'68%', backgroundColor: 'rgba(10,21,26,0.94)' },
  cameraControls: { alignItems:'center', paddingHorizontal:18, paddingTop:16 },
  captureTitle: { color:'#fff', fontFamily:FONT.bold, fontSize:18, marginBottom:8 },
  hint: { color: '#fff', fontFamily: FONT.regular, fontSize: 13, marginBottom: 10, textAlign: 'center', lineHeight: 21 },
  shutter: { width: 72, height: 72, borderRadius: 36, borderWidth: 4, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  shutterInner: { width: 54, height: 54, borderRadius: 27, backgroundColor: '#fff' },
  disabled: { opacity: 0.55 },
  cancel: { color: '#fff', marginTop: 10, fontFamily: FONT.regular, fontSize: 13 },
  retryButton: { paddingVertical: 10, paddingHorizontal: 14, marginTop: 8, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },
  retryText: { color: '#fff', fontFamily: FONT.regular, fontSize: 12, textAlign: 'center' },
  nativeButton: { backgroundColor: '#166534', borderColor: '#a7f3d0', width: '100%', paddingVertical: 17, borderRadius: 12 },
  cameraOnly: { color: 'rgba(255,255,255,0.72)', fontFamily: FONT.regular, fontSize: 11, textAlign: 'center', marginTop: 8 },
  previewWrap: { flex: 1, minHeight: 0, width: '100%', backgroundColor: C.paper },
  processingOverlay: { ...StyleSheet.absoluteFillObject, zIndex: 2, backgroundColor: C.paper, alignItems: 'center', justifyContent: 'center', padding: 24 },
  processingText: { fontFamily: FONT.regular, color: C.ink, fontSize: 14, textAlign: 'center', marginTop: 16 },
  previewScroll: { flex: 1, width: '100%' },
  previewContent: { width: '100%', alignItems: 'center', paddingHorizontal: 16, paddingTop: 12 },
  title: { fontFamily: FONT.bold, fontSize: 18, color: C.ink, marginVertical: 8, textAlign: 'center' },
  shotBox: { width: '100%', borderRadius: 14, overflow: 'hidden', backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  shotImg: { width: '100%', height: '100%' },
  // Five compact information lines instead of the old oversized translucent card.
  stampBox: { position:'absolute', bottom:5, left:5, right:5, backgroundColor:'rgba(3,29,26,0.87)',
    borderRadius:8, borderWidth:0.5, borderColor:'rgba(166,243,207,0.36)',
    paddingHorizontal:7, paddingVertical:5, gap:1 },
  stampHeader: { flexDirection:'row-reverse', alignItems:'center', justifyContent:'space-between', gap:6 },
  stampDate: { color:'#defced', fontFamily:FONT.bold, fontSize:9, textAlign:'left', flexShrink:0, lineHeight:13 },
  stampTxt: { color:'#fff', fontFamily:FONT.regular, fontSize:9, textAlign:'right', writingDirection:'rtl',
    lineHeight:13, includeFontPadding:false },
  stampBrand: { color:'#f4d18a', fontFamily:FONT.bold, fontSize:9.5, textAlign:'right', flexShrink:1,
    lineHeight:14, includeFontPadding:false },
  stampGeo: { color:'#e4f7ef', fontFamily:FONT.regular, fontSize:8.5, textAlign:'right', lineHeight:12,
    writingDirection:'rtl', includeFontPadding:false },
  attribution: { color:'#d2e8dc', fontSize:7, textAlign:'left', lineHeight:11 },
  metaLoading: { fontFamily: FONT.regular, color: C.brand, fontSize: 12, textAlign: 'center', marginTop: 8 },
  previewNote: { fontFamily: FONT.regular, color: C.muted, fontSize: 12, textAlign: 'center', lineHeight: 20, marginTop: 8 },
  error: { fontFamily: FONT.regular, color: C.danger, fontSize: 12, textAlign: 'center', lineHeight: 20, marginTop: 6 },
  rowBtns: { flexDirection: 'row-reverse', gap: 12, marginTop: 12, width: '100%', justifyContent: 'center' },
  btn: { flex: 1, minHeight: 48, backgroundColor: C.brand, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  outline: { backgroundColor: '#fff', borderWidth: 1, borderColor: C.brand },
  btnTxt: { color: '#fff', fontFamily: FONT.bold, fontSize: 14, textAlign: 'center' },
});
