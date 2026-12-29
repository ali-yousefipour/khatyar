import {launchCamera,requestCameraAccess} from '../cameraLock';
import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { View, StyleSheet, ScrollView, Alert, Modal, useWindowDimensions } from 'react-native';
import { Text, TouchableOpacity } from '../components/AppText';
import Image from '../components/CachedImage';
import { postOrQueue, request, retryQueuedRequest } from '../api';
import { enqueue, pending, subscribeOfflineQueueChanges } from '../offline';
import { readVerifiedUser } from '../offlineSession';
import { imageSource } from '../api';
import {cacheDriverPortrait} from '../driverPortraitCache';

import * as ImageManipulator from 'expo-image-manipulator';
import { compressToDataUri, getImageConfig } from '../img';
import { getAppConfig } from '../appconfig';
import * as Location from 'expo-location';
import { C, FONT } from '../theme';
import ActivityIndicator from '../components/PulseLoadingIndicator';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { faNum } from '../num';
import TaxiPlate from '../components/TaxiPlate';
import DetailPageHeader from '../components/DetailPageHeader';

export default function DriverScreen({ route, navigation }) {
  useLayoutEffect(() => { navigation.setOptions({ headerShown:false }); }, [navigation]);
  const { width: viewportWidth, height: viewportHeight } = useWindowDimensions();
  const compact = viewportWidth < 390;
  const portraitFrameWidth = Math.max(160, Math.min(viewportWidth - 32, (viewportHeight - 260) * 3 / 4));
  const params = route?.params || {};
  const rawDriver = params.driver;
  const driver = rawDriver && typeof rawDriver === 'object' ? rawDriver : {};
  const vehicle = params.vehicle && typeof params.vehicle === 'object' ? params.vehicle : {};
  const warnings = Array.isArray(params.warnings) ? params.warnings : [];
  const temp_lines = Array.isArray(params.temp_lines) ? params.temp_lines : [];
  const [lastAttendance, setLastAttendance] = useState(null);
  const [busy, setBusy] = useState(false);
  const attendanceLock=useRef(false);
  const [pendingAttendance,setPendingAttendance]=useState(null);
  useEffect(()=>{let active=true;const update=async(rows,receipt)=>{const owner=await readVerifiedUser().catch(()=>null);if(!active||!owner?.id)return;setPendingAttendance(rows.find(item=>item.path==='/attendance'&&String(item.owner_user_id)===String(owner.id)&&String(item.body?.driver_id)===String(driver.id))||null);if(receipt?.item?.path==='/attendance'&&String(receipt.item.owner_user_id)===String(owner.id)&&String(receipt.item.body?.driver_id)===String(driver.id)&&Number(receipt.result?.id)>0)setLastAttendance(Date.now());};const unsub=subscribeOfflineQueueChanges((rows,receipt)=>{update(rows,receipt).catch(()=>{});});pending().then(rows=>update(rows)).catch(()=>{});return()=>{active=false;unsub();};},[driver.id]);
  const [access, setAccess] = useState({ welfare: false, cultural: false });
  const [complaintAllowed, setComplaintAllowed] = useState(false);
  const [portrait, setPortrait] = useState(driver?.photo_url||null);
  const [portraitDraft, setPortraitDraft] = useState(null);
  const [portraitQueued, setPortraitQueued] = useState(null);
  const [cachedPortrait,setCachedPortrait]=useState(null);
  useEffect(()=>{
    let active=true;setCachedPortrait(null);
    if(portrait&&driver.id)cacheDriverPortrait(driver.id,portrait).then(uri=>{if(active)setCachedPortrait(uri?{remote:portrait,uri}:null);});
    return ()=>{active=false;};
  },[driver.id,portrait]);
  const portraitImage=()=>cachedPortrait?.remote===portrait?{uri:cachedPortrait.uri}:imageSource(portrait);
  const portraitSendLock = useRef(false);
  const [cropSource,setCropSource] = useState(null);
  const [cropZoom,setCropZoom] = useState(1);
  const [cropX,setCropX] = useState(0);
  const [cropY,setCropY] = useState(0);
  const [portraitConsent, setPortraitConsent] = useState(false);
  const [portraitBusy, setPortraitBusy] = useState(false);
  const [portraitLoading, setPortraitLoading] = useState(true);
  const [portraitError, setPortraitError] = useState('');
  const [portraitFullScreen, setPortraitFullScreen] = useState(false);
  const cropWidth = cropSource ? Math.max(3,Math.floor(Math.min(cropSource.width,cropSource.height*3/4)/cropZoom/3)*3) : 0;
  const cropHeight = cropWidth*4/3;
  const cropScale = cropWidth ? 240/cropWidth : 1;
  const cropOriginX = cropSource ? Math.round((cropSource.width-cropWidth)*(cropX+1)/2) : 0;
  const cropOriginY = cropSource ? Math.round((cropSource.height-cropHeight)*(cropY+1)/2) : 0;
  const hasDriver = !!(driver && (driver.id || driver.national_id || driver.national_code));
  useEffect(() => {
    getAppConfig().then((c) => setAccess({ welfare: !!c.can_welfare, cultural: !!c.can_cultural })).catch(() => {});
    request('/complaints/access', { noStore: true }).then((x) => setComplaintAllowed(!!x?.can_submit)).catch(() => {});
  }, []);
  useEffect(() => {
    if (!driver.id) { setPortraitLoading(false); return; }
    if (params.offline === true || driver.offline_cache === true) {
      setPortrait(driver?.photo_url || null);
      setPortraitError('');
      setPortraitLoading(false);
      return;
    }
    let active = true;
    setPortrait(driver?.photo_url||null);
    setPortraitLoading(true);
    request('/driver-photos/' + driver.id, { noStore: true, queueIfOffline: false })
      .then(data => { if (active) { setPortrait(data?.photo || null); if(!data?.photo)cacheDriverPortrait(driver.id,null); setPortraitError(''); } })
      .catch(() => { if (active) setPortraitError('دریافت وضعیت تصویر ممکن نشد. دوباره تلاش کنید.'); })
      .finally(() => { if (active) setPortraitLoading(false); });
    const path='/driver-photos/'+driver.id;
    const sync=async(rows,receipt)=>{
      const owner=await readVerifiedUser().catch(()=>null);
      if(!active||!owner?.id)return;
      const item=rows.find(x=>x.path===path&&String(x.owner_user_id)===String(owner.id));
      setPortraitQueued(item||null);
      if(item?.body?.photo_data?.__khatyar_offline_asset){
        setPortraitDraft(item.body.photo_data.__khatyar_offline_asset);
        setPortraitConsent(true);
      }
      if(receipt?.item?.path===path&&String(receipt.item.owner_user_id)===String(owner.id)&&receipt.result?.ok===true&&typeof receipt.result.photo==='string'){
        setPortrait(receipt.result.photo);setPortraitDraft(null);setPortraitConsent(false);setPortraitError('');
      }
    };
    const unsub=subscribeOfflineQueueChanges((rows,receipt)=>{sync(rows,receipt).catch(()=>{});});
    pending().then(rows=>sync(rows)).catch(()=>{if(active)setPortraitError('خواندن صف تصویر ممکن نشد.');});
    return () => { active = false; unsub(); };
  }, [driver.id, params.offline, driver?.offline_cache, driver?.photo_url]);
  const capturePortrait = async () => {
    if(portraitBusy||portraitQueued)return;
    setPortraitBusy(true);
    try {
      const permission=await requestCameraAccess();
      if(!permission.granted)return Alert.alert('دوربین','مجوز دوربین لازم است.');
      const capture=await launchCamera({mediaTypes:['images'],quality:0.75,exif:false});
      const result=capture.assets?.[0];
      if(capture.canceled||!result?.uri)return;
      if(!Number.isFinite(result.width)||!Number.isFinite(result.height)||result.width<3||result.height<4)throw new Error('ابعاد تصویر مشخص نیست؛ دوباره عکس بگیرید.');
      setCropSource({uri:result.uri,width:result.width,height:result.height});
      setCropX(0);setCropY(0);setCropZoom(1);
    }catch(error){Alert.alert('دوربین',error?.message||'ثبت تصویر انجام نشد.');}
    finally{setPortraitBusy(false);}
  };
  const applyPortraitCrop = async () => {
    if (!cropSource || portraitBusy) return;
    setPortraitBusy(true);
    try {
      const {width,height,uri}=cropSource;
      const baseWidth=Math.min(width,Math.floor(height*3/4));
      const baseHeight=Math.min(height,Math.floor(width*4/3));
      const cropWidth=Math.max(3,Math.floor(baseWidth/cropZoom/3)*3);
      const cropHeight=cropWidth*4/3;
      const originX=Math.round((width-cropWidth)*(cropX+1)/2);
      const originY=Math.round((height-cropHeight)*(cropY+1)/2);
      const cropped=await ImageManipulator.manipulateAsync(uri,[{crop:{originX,originY,width:cropWidth,height:cropHeight}}],{format:ImageManipulator.SaveFormat.JPEG,compress:.85});
      const source = cropped.uri;
      await getAppConfig().catch(()=>{});
      const settings=getImageConfig();
      let compressed = null;
      // Portraits have a stricter 120 KB/backend aspect-ratio requirement.
      // Apply the user's central settings as additional upper limits.
      for (const [width, quality] of [[480, 0.34], [400, 0.28], [320, 0.22]]) {
        compressed = await compressToDataUri(source, {
          maxW:Math.min(width,settings.maxWidth),
          maxH:Math.min(640,settings.maxHeight),
          quality:Math.min(quality,settings.quality/100)
        });
        if (compressed && Math.floor((compressed.length - compressed.indexOf(',') - 1) * 3 / 4) <= 120 * 1024) break;
      }
      if (!compressed || Math.floor((compressed.length - compressed.indexOf(',') - 1) * 3 / 4) > 120 * 1024) throw new Error('فشرده‌سازی تصویر به حجم مجاز انجام نشد. دوباره عکس بگیرید.');
      setPortraitDraft(compressed);
      setPortraitConsent(false);
      setCropSource(null);
    } catch (error) { Alert.alert('تصویر پرسنلی', error?.message || 'ثبت تصویر ممکن نشد.'); }
    finally { setPortraitBusy(false); }
  };
  const confirmPortrait = async () => {
    if (!portraitDraft || !portraitConsent || portraitBusy || !driver.id || portraitSendLock.current) return;
    portraitSendLock.current=true;
    setPortraitBusy(true);
    try {
      const owner=await readVerifiedUser();
      if(!owner?.id)throw new Error('ابتدا وارد حساب کاربری شوید.');
      const path='/driver-photos/'+driver.id;
      const existing=(await pending()).find(x=>x.path===path&&String(x.owner_user_id)===String(owner.id));
      const id=existing?.client_uuid||await enqueue({path,method:'POST',type:'driver_portrait',body:{photo_data:portraitDraft,confirmed:true},expected_owner_user_id:owner.id});
      const saved=await retryQueuedRequest(id);
      if(saved?.ok!==true||typeof saved.photo!=='string'||!saved.photo.startsWith('/api/media?'))throw new Error('رسید معتبر ثبت تصویر از سرور دریافت نشد؛ تصویر برای تلاش مجدد محفوظ است.');
      setPortrait(saved.photo); setPortraitDraft(null); setPortraitConsent(false);setPortraitQueued(null);
      Alert.alert('ثبت تصویر', 'تصویر پرسنلی تاکسیران با موفقیت ذخیره شد.');
    } catch (error) {
      Alert.alert('ثبت تصویر تأیید نشد', error?.message || 'تصویر در صف ارسال محفوظ است.');
    }
    finally { portraitSendLock.current=false;setPortraitBusy(false); }
  };
  const deletePortrait = () => {
    if (!portrait || portraitBusy || portraitQueued || !driver.id) return;
    Alert.alert('حذف تصویر پرسنلی', 'تصویر فعلی تاکسیران حذف می‌شود و تا ثبت تصویر جدید، خدمات راننده به‌جز ثبت تذکر غیرفعال خواهد بود. ادامه می‌دهید؟', [
      { text: 'انصراف', style: 'cancel' },
      { text: 'حذف تصویر', style: 'destructive', onPress: async () => {
        setPortraitBusy(true);
        try {
          await request('/driver-photos/' + driver.id, { method: 'DELETE', queueIfOffline: false, noStore: true });
          await cacheDriverPortrait(driver.id,null); setPortrait(null); setPortraitDraft(null); setPortraitConsent(false); setPortraitFullScreen(false);
          Alert.alert('حذف شد', 'تصویر حذف شد. لطفاً تصویر جدید تاکسیران را ثبت کنید.');
        } catch (error) { Alert.alert('خطا در حذف تصویر', error?.message || 'دوباره تلاش کنید.'); }
        finally { setPortraitBusy(false); }
      } },
    ]);
  };
  const photoGate = () => {
    Alert.alert('ابتدا تصویر پرسنلی تاکسیران را ثبت کنید', 'عکس باید واضح و متعلق به راننده اصلی باشد. مسئولیت مغایرت تصویر با راننده بر عهده ثبت‌کننده است.', [
      { text: 'بعداً', style: 'cancel' },
      { text: 'رفتن به درج عکس', onPress: () => { if (!portraitDraft) capturePortrait(); } },
    ]);
  };
  const runDriverAction = (action) => {
    if (action.t === 'ثبت تذکر') return action.on();
    if (portraitLoading || portraitError) {
      return Alert.alert('بررسی تصویر پرسنلی', portraitError || 'لطفاً تا بررسی وضعیت تصویر پرسنلی صبر کنید.');
    }
    if (!portrait || portraitBusy || portraitDraft) return photoGate();
    return action.on();
  };
  const safeText = (v) => {
    if (v === null || v === undefined || v === '') return '';
    if (typeof v === 'string' || typeof v === 'number') return faNum(String(v));
    if (typeof v === 'boolean') return v ? 'بله' : 'خیر';
    return '';
  };
  const Row = ({ l, v }) => {
    const txt = safeText(v);
    return txt ? (
      <View style={s.detRow}><Text style={s.detL}>{l}</Text><Text style={s.detV}>{txt}</Text></View>
    ) : null;
  };

  if (!hasDriver) {
    return (
      <View style={{ flex: 1, backgroundColor: C.paper, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <Text style={{ fontFamily: FONT.bold, color: C.danger, textAlign: 'center' }}>اطلاعات راننده کامل دریافت نشد. لطفاً دوباره جستجو کنید.</Text>
        <TouchableOpacity style={[s.act, s.actPrimary, { marginTop: 16, width: 180 }]} onPress={() => navigation.goBack()}>
          <Text style={[s.actTxt, { color: '#fff' }]}>بازگشت به جستجو</Text>
        </TouchableOpacity>
      </View>
    );
  }

  async function registerAttendance() {
    if (busy||attendanceLock.current) return;
    attendanceLock.current=true;setBusy(true);
    try {
      if(!driver.id)throw new Error('شناسه راننده دریافت نشده است. دوباره جستجو کنید.');
      const owner=await readVerifiedUser();
      if(!owner?.id)throw new Error('نشست کاربری تأیید نشده است.');
      const outstanding=(await pending()).find(item=>['/attendance','/attendance/exit'].includes(item.path)&&String(item.owner_user_id)===String(owner.id)&&String(item.body?.driver_id)===String(driver.id));
      if(outstanding){setPendingAttendance(outstanding);Alert.alert('در صف ارسال','حضور یا خروج قبلی این راننده هنوز در صف است. وضعیت را در صف ارسال بررسی کنید.');return;}
      const permission=await Location.requestForegroundPermissionsAsync();
      if(!permission.granted)throw new Error('مجوز موقعیت مکانی برای ثبت حضور الزامی است.');
      let lat, lng;
      // ابتدا آخرین موقعیت معلوم (فوری)، سپس در صورت نبود، موقعیت با دقت متعادل و مهلت کوتاه
      try {
        const last = await Location.getLastKnownPositionAsync({ maxAge: 60000 });
        if (last) { lat = last.coords.latitude; lng = last.coords.longitude; }
        else {
          let timer;const pos=await Promise.race([Location.getCurrentPositionAsync({accuracy:Location.Accuracy.Balanced}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('زمان دریافت GPS پایان یافت')),12000);})]).finally(()=>clearTimeout(timer));
          lat = pos.coords.latitude; lng = pos.coords.longitude;
        }
      } catch {}
      if(!Number.isFinite(lat)||!Number.isFinite(lng))throw new Error('موقعیت معتبر دریافت نشد. GPS را روشن کنید و دوباره تلاش کنید.');
      if(String((await readVerifiedUser())?.id)!==String(owner.id))throw new Error('نشست تغییر کرده است.');
      const r = await postOrQueue('/attendance', { driver_id: driver.id, lat, lng });
      if (r.queued) {setPendingAttendance({client_uuid:r.client_uuid});Alert.alert(r.needsReview?'نیازمند بررسی':'در صف ارسال',r.needsReview?(r.error||'ثبت حضور در صف محفوظ است؛ وضعیت آن را در صف ارسال بررسی کنید.'):'حضور با زمان و موقعیت فعلی ذخیره شد و پس از اتصال به سرور ارسال می‌شود.');}
      else { setLastAttendance(Date.now()); Alert.alert('ثبت شد', 'حضور راننده ثبت شد و در لیست حاضرین خط قرار گرفت.'); }
    } catch (e) { Alert.alert('خطا', e.message); }
    finally { attendanceLock.current=false;setBusy(false); }
  }

  const ACTIONS = [
    { t: pendingAttendance?'حضور در صف ارسال':'ثبت حضور', e: 'account-check-outline', primary: true, on: registerAttendance },
    { t: 'بدهی تاکسیران', e: 'cash-multiple', on: () => navigation.navigate('Debt', { driver }) },
    { t: 'چک‌لیست خودرو', e: 'clipboard-check-outline', on: () => navigation.navigate('Checklist', { driver }) },
    { t: 'ثبت تذکر', e: 'note-edit-outline', taxi: true, on: () => navigation.navigate('Notice', { driver }) },
    { t: 'گزارش حضور', e: 'calendar-check-outline', on: () => navigation.navigate('Attendance', { driver }) },
    { t: 'تذکرات قبلی', e: 'text-box-multiple-outline', on: () => navigation.navigate('PastNotices', { driver }) },
    { t: 'چک‌لیست‌های قبلی', e: 'clipboard-list-outline', on: () => navigation.navigate('PastChecklists', { driver }) },
    { t: 'پیامک‌های راننده', e: 'message-text-outline', on: () => navigation.navigate('DriverSms', { driver }) },
    ...(complaintAllowed ? [
      { t: 'ثبت شکایت', e: 'bullhorn-outline', on: () => navigation.navigate('Complaints', { driver }) },
      { t: 'سوابق شکایات', e: 'file-document-multiple-outline', on: () => navigation.navigate('Complaints', { driver, tab: 'submit' }) },
    ] : []),
    ...(access.welfare ? [{ t: 'رفاهیات راننده', e: 'gift-outline', on: () => navigation.navigate('Welfare', { driver }) }] : []),
    ...(access.cultural ? [{ t: 'فعالیت فرهنگی', e: 'palette-outline', on: () => navigation.navigate('Cultural', { driver }) }] : []),
  ];

  return (
    <>
      <Modal visible={!!cropSource} transparent animationType="fade" onRequestClose={()=>setCropSource(null)}>
        <View style={s.cropOverlay}><View style={s.cropDialog}>
          <Text style={s.cropTitle}>تنظیم کادر تصویر پرسنلی</Text>
          <Text style={s.cropHint}>صورت تاکسیران را داخل قاب عمودی ۳×۴ قرار دهید. با کلیدهای جهت و بزرگ‌نمایی کادر را تنظیم کنید.</Text>
          {cropSource&&<View style={s.cropFrame}><Image source={{uri:cropSource.uri}} resizeMode="stretch" style={{position:'absolute',width:cropSource.width*cropScale,height:cropSource.height*cropScale,left:-cropOriginX*cropScale,top:-cropOriginY*cropScale}}/><View pointerEvents="none" style={s.cropGuide}><View style={s.cropGuideCircle}/></View></View>}
          <View style={s.cropButtons}><TouchableOpacity accessibilityRole="button" accessibilityLabel="کادر به چپ" onPress={()=>setCropX(v=>Math.max(-1,v-.18))} style={s.cropControl}><MaterialCommunityIcons name="arrow-left" size={23} color={C.brand}/></TouchableOpacity><TouchableOpacity accessibilityRole="button" accessibilityLabel="کادر به بالا" onPress={()=>setCropY(v=>Math.max(-1,v-.18))} style={s.cropControl}><MaterialCommunityIcons name="arrow-up" size={23} color={C.brand}/></TouchableOpacity><TouchableOpacity accessibilityRole="button" accessibilityLabel="کادر به پایین" onPress={()=>setCropY(v=>Math.min(1,v+.18))} style={s.cropControl}><MaterialCommunityIcons name="arrow-down" size={23} color={C.brand}/></TouchableOpacity><TouchableOpacity accessibilityRole="button" accessibilityLabel="کادر به راست" onPress={()=>setCropX(v=>Math.min(1,v+.18))} style={s.cropControl}><MaterialCommunityIcons name="arrow-right" size={23} color={C.brand}/></TouchableOpacity></View>
          <View style={s.cropButtons}><TouchableOpacity accessibilityRole="button" accessibilityLabel="کوچک‌نمایی" onPress={()=>setCropZoom(v=>Math.max(1,Math.round((v-.15)*100)/100))} style={s.cropControl}><MaterialCommunityIcons name="minus" size={22} color={C.brand}/></TouchableOpacity><Text style={s.cropZoomText}>بزرگ‌نمایی {faNum(Math.round(cropZoom*100))}٪</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel="بزرگ‌نمایی" onPress={()=>setCropZoom(v=>Math.min(2,Math.round((v+.15)*100)/100))} style={s.cropControl}><MaterialCommunityIcons name="plus" size={22} color={C.brand}/></TouchableOpacity></View>
          <View style={s.portraitActions}><TouchableOpacity style={s.portraitSecondary} disabled={portraitBusy} onPress={()=>setCropSource(null)}><Text style={s.portraitSecondaryText}>انصراف</Text></TouchableOpacity><TouchableOpacity style={s.portraitButton} disabled={portraitBusy} onPress={applyPortraitCrop}><Text style={s.portraitButtonText}>{portraitBusy?'در حال آماده‌سازی…':'تأیید برش ۳×۴'}</Text></TouchableOpacity></View>
        </View></View>
      </Modal>

      <Modal visible={portraitFullScreen} transparent animationType="fade" onRequestClose={() => setPortraitFullScreen(false)}><View style={{flex:1,backgroundColor:'#000',justifyContent:'center',alignItems:'center'}}><TouchableOpacity onPress={() => setPortraitFullScreen(false)} style={{position:'absolute',top:50,right:24,zIndex:2,padding:12}} accessibilityLabel="بستن تصویر"><MaterialCommunityIcons name="close" color="#fff" size={30}/></TouchableOpacity>{(portraitDraft || portrait) && <Image resizeMethod="resize" source={portraitDraft?{uri:portraitDraft}:portraitImage()} style={{width:'100%',height:'82%'}} resizeMode="contain" />}</View></Modal><ScrollView persistentScrollbar={true} style={{ backgroundColor: '#edf8f5' }} contentContainerStyle={{ padding: compact ? 10 : 16, paddingBottom: 56 }}>
      <DetailPageHeader title="اطلاعات تاکسیران" navigation={navigation}/>
      <View style={s.card}>
        <View style={[s.heroRow, compact && s.heroRowCompact]}>
          <View style={s.identity}>
            <View style={s.pf}>{portrait ? <Image resizeMethod="resize" source={portraitImage()} style={s.portraitAvatar} /> : <MaterialCommunityIcons name="account-tie" size={25} color="#fff" />}</View>
            <View style={s.identityText}>
              <Text style={s.name} numberOfLines={2}>{safeText(driver.first_name)} {safeText(driver.last_name)}</Text>
              <Text style={s.meta}>کد ملی: {safeText(driver.national_id || driver.national_code)}</Text>
              {portrait && !portraitDraft && <Text style={s.photoReady}>✓ تصویر ثبت‌شده</Text>}
            </View>
          </View>
        </View>
        <View style={s.portraitCard}>
          <Text style={s.portraitTitle}>تصویر پرسنلی تاکسیران</Text>
          {portrait && !portraitDraft && <><View style={s.portraitPhotoFrame}><TouchableOpacity onPress={() => setPortraitFullScreen(true)} accessibilityRole="button" accessibilityLabel="نمایش تمام‌صفحه تصویر تاکسیران"><Image resizeMethod="resize" source={portraitImage()} style={s.portraitPreview}/></TouchableOpacity><TouchableOpacity accessibilityRole="button" accessibilityLabel="حذف تصویر پرسنلی" accessibilityHint="پیش از حذف، کادر تأیید نمایش داده می‌شود" disabled={portraitBusy} onPress={deletePortrait} style={[s.portraitOverlayIcon,s.portraitRemoveIcon]}><MaterialCommunityIcons name="trash-can-outline" size={19} color="#b4232b"/></TouchableOpacity><TouchableOpacity accessibilityRole="button" accessibilityLabel="ویرایش تصویر پرسنلی" disabled={portraitBusy} onPress={capturePortrait} style={[s.portraitOverlayIcon,s.portraitEditIcon]}><MaterialCommunityIcons name="pencil-outline" size={19} color="#fff"/></TouchableOpacity></View><Text style={s.portraitHint}>برای نمایش تمام‌صفحه، تصویر را لمس کنید. برای تغییر تصویر، مداد پایین عکس را بزنید.</Text></>}
          {!portrait && !portraitDraft && <><Text style={s.portraitHint}>{portraitLoading ? 'در حال بررسی وضعیت تصویر…' : 'عکس واضح، روبه‌دوربین و متعلق به همین تاکسیران باشد.'}</Text>{!!portraitError && <Text style={s.portraitWarning}>{portraitError}</Text>}{!portraitLoading && <Text style={s.portraitWarning}>تا ثبت تصویر، همه خدمات تاکسیران به‌جز ثبت تذکر غیرفعال هستند.</Text>}<TouchableOpacity style={s.portraitButton} disabled={portraitBusy||portraitLoading} onPress={capturePortrait}><MaterialCommunityIcons name="camera-outline" size={21} color="#fff"/><Text style={s.portraitButtonText}>گرفتن عکس با دوربین</Text></TouchableOpacity></>}
          {!!portraitQueued && <Text accessibilityLiveRegion="polite" style={s.portraitWarning}>تصویر در صف ارسال محفوظ است؛ ثبت نهایی پس از تأیید سرور انجام می‌شود.</Text>}
          {!!portraitDraft && <><TouchableOpacity onPress={() => setPortraitFullScreen(true)} accessibilityLabel="نمایش تمام‌صفحه تصویر جدید"><Image resizeMethod="resize" source={{uri:portraitDraft}} style={s.portraitPreview}/></TouchableOpacity><TouchableOpacity accessibilityRole="checkbox" accessibilityState={{checked:portraitConsent}} onPress={() => setPortraitConsent(v=>!v)} style={s.consentRow}><MaterialCommunityIcons name={portraitConsent?'checkbox-marked':'checkbox-blank-outline'} size={23} color={C.brand}/><Text style={s.consentText}>تأیید می‌کنم تصویر واضح و متعلق به راننده اصلی است؛ مسئولیت مغایرت احتمالی با من است.</Text></TouchableOpacity><View style={s.portraitActions}><TouchableOpacity style={s.portraitSecondary} onPress={capturePortrait} disabled={portraitBusy||!!portraitQueued}><Text style={s.portraitSecondaryText}>عکس دوباره</Text></TouchableOpacity><TouchableOpacity style={[s.portraitButton,(!portraitConsent||portraitBusy)&&{opacity:.45}]} onPress={confirmPortrait} disabled={!portraitConsent||portraitBusy}><Text style={s.portraitButtonText}>{portraitBusy?'در حال ثبت…':portraitQueued?'تلاش مجدد ارسال':portrait?'تأیید و جایگزینی':'تأیید و ثبت تصویر'}</Text></TouchableOpacity></View></>}
        </View>
        {!!vehicle?.plate && <View style={{marginTop:16}}><TaxiPlate plate={vehicle.plate} compact={compact}/></View>}
        <View style={s.sectionHeader}><MaterialCommunityIcons name="card-account-details-outline" size={19} color={C.brand}/><Text style={s.sectionTitle}>مشخصات تاکسیران و خودرو</Text></View>
        {warnings.filter(Boolean).map((w, i) => {
          const wt = safeText(w) || safeText(w?.title) || safeText(w?.message) || safeText(w?.description);
          return wt ? <View style={s.warn} key={i}><Text style={s.warnTxt}>⚠ {wt}</Text></View> : null;
        })}
        <View style={{ marginTop: 10 }}>
          <Row l="نوع فعالیت راننده" v={vehicle?.activity_type || driver.driver_type} />
          <Row l="شیفت کاری" v={vehicle?.shift_fa} />
          {vehicle?.beneficiary_name ? <Row l="بهره‌بردار خودرو" v={vehicle?.beneficiary_name} /> : null}
          <Row l="وضعیت پروانه بهره‌برداری" v={driver.op_lic_status} />
          <Row l="اعتبار پروانه بهره‌برداری" v={driver.op_lic_expire} />
          <Row l="وضعیت پروانه تاکسیرانی" v={driver.taxi_lic_status} />
          <Row l="اعتبار پروانه تاکسیرانی" v={driver.taxi_lic_expire} />
          <Row l="خط محل فعالیت" v={vehicle?.line_code ? (vehicle?.line_code + (vehicle?.line_origin ? ' — ' + vehicle?.line_origin : '')) : null} />
          <Row l="کد در خط" v={vehicle?.line_code_in_line} />
          {temp_lines && temp_lines.length > 0 && temp_lines.map((t, idx) => (
            <View key={t?.id || idx} style={s.tempBadge}>
              <Text style={s.tempBadgeTxt}>🚕 راننده موقت در خط {safeText(t?.line_code)}{t?.line_code_in_line ? ` — کد در خط: ${safeText(t.line_code_in_line)}` : ''}</Text>
            </View>
          ))}
          <Row l="مدل خودرو" v={vehicle?.model_name} />
          <Row l="اعتبار معاینه فنی" v={vehicle?.tech_inspection_expire} />
          {vehicle?.inspection_status ? (
            <View style={s.detRow}><Text style={s.detL}>وضعیت معاینه فنی</Text>
              <Text style={[s.detV, { color: vehicle?.inspection_status === 'معتبر' ? C.ok : C.danger }]}>{vehicle?.inspection_status}</Text></View>
          ) : null}
          <Row l="اعتبار بیمه شخص ثالث" v={vehicle?.insurance_expire} />
          {vehicle?.insurance_status ? (
            <View style={s.detRow}><Text style={s.detL}>وضعیت بیمه شخص ثالث</Text>
              <Text style={[s.detV, { color: vehicle?.insurance_status === 'معتبر' ? C.ok : C.danger }]}>{vehicle?.insurance_status}</Text></View>
          ) : null}
        </View>
      </View>

      <View style={s.sectionHeader}><MaterialCommunityIcons name="view-dashboard-outline" size={20} color={C.brand}/><Text style={s.sectionTitle}>خدمات و عملیات</Text></View>
      <View style={s.acts}>
        {ACTIONS.map((a, i) => (
          <TouchableOpacity key={i} accessibilityRole="button" accessibilityLabel={a.primary?'ثبت فوری حضور راننده':a.t} accessibilityHint={a.primary?'این دکمه حضور را ثبت می‌کند؛ صرفاً صفحه‌ای باز نمی‌کند':a.t !== 'ثبت تذکر' && !portrait ? 'ابتدا تصویر پرسنلی تاکسیران را ثبت کنید' : undefined} accessibilityState={{disabled:!!(a.primary&&busy)}} activeOpacity={0.8} onPress={() => runDriverAction(a)} disabled={a.primary && busy}
            style={[s.act, a.primary && s.actPrimary, a.taxi && s.actTaxi, a.primary&&busy&&{opacity:0.6}]}>
            {a.primary && busy
              ? <ActivityIndicator color="#fff" />
              : <><View style={[s.actionIcon, a.primary && s.actionIconPrimary]}><MaterialCommunityIcons name={a.e} size={25} color={a.primary ? "#fff" : C.brand}/></View>
                  <Text style={[s.actTxt, a.primary && { color: '#fff' }]}>{a.t}</Text></>}
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView></>
  );
}

const s = StyleSheet.create({
  heroRow: { flexDirection:'row-reverse', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:12, backgroundColor:'#075f4e', borderRadius:19, padding:16, borderWidth:1, borderColor:'#25b58c' },
  heroRowCompact: { alignItems: 'stretch' },
  identity: { flexDirection: 'row-reverse', alignItems: 'center', flexGrow: 1, flexShrink: 1, minWidth: 165, gap: 9 },
  identityText: { flexShrink: 1, alignItems: 'flex-end' },
  sectionHeader: { flexDirection:'row-reverse', alignItems:'center', gap:8, marginTop:20, marginBottom:10, paddingBottom:10, borderBottomWidth:1, borderBottomColor:'#d2ece1' },
  sectionTitle: { fontFamily: FONT.bold, fontSize: 16, color:'#133d35', textAlign: 'right' },
  actionIcon: { width: 45, height: 45, borderRadius: 14, backgroundColor: '#e8f6f0', justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  actionIconPrimary: { backgroundColor: 'rgba(255,255,255,.18)' },
  tempBadge: { backgroundColor: '#eef7ff', borderRadius: 8, paddingVertical: 8, paddingHorizontal: 12, marginVertical: 4, borderWidth: 1, borderColor: '#bcd9f5' },
  tempBadgeTxt: { fontFamily: FONT.regular, color: '#1f6fd6', fontSize: 12.5, fontWeight: 'bold', textAlign: 'right' },
  card: { backgroundColor:'#fff', borderColor:'#bfe3d6', borderWidth:1, borderRadius:22, padding:15, marginTop:12, elevation:3, shadowColor:'#0c6b51', shadowOpacity:.09, shadowRadius:12 },
  row: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12 },
  pf: { width:65, height:78, borderRadius:13, backgroundColor:'#08775c', alignItems:'center', justifyContent:'center', overflow:'hidden', borderWidth:2, borderColor:'#e8fff5' },
  portraitAvatar: { width:65, height:86, borderRadius:12 },
  portraitCard: { marginTop:16, backgroundColor:'#f1faf6', borderWidth:1, borderColor:'#bfe4d4', borderRadius:17, padding:14, gap:10 },
  portraitTitle: { fontFamily: FONT.bold, color: C.brand, fontSize: 15, textAlign: 'right' },
  portraitHint: { fontFamily: FONT.regular, color: C.slate, fontSize: 13, lineHeight: 22, textAlign: 'right' },
  portraitWarning: { fontFamily: FONT.bold, color: C.danger, textAlign: 'right', fontSize: 12 },
  portraitPreview: { width: 120, height: 160, borderRadius: 14, alignSelf: 'center', backgroundColor: '#E1E8E4' },
  portraitPhotoFrame: {position:'relative',width:120,height:160,alignSelf:'center',borderRadius:14,overflow:'hidden',borderWidth:2,borderColor:'#d4eadf',backgroundColor:'#e1e8e4'},
  portraitOverlayIcon: {position:'absolute',width:48,height:48,borderRadius:12,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'rgba(255,255,255,.85)',elevation:3},
  portraitRemoveIcon: {top:7,left:7,backgroundColor:'#fff3f3'},
  portraitEditIcon: {bottom:7,left:7,backgroundColor:C.brand},
  cropOverlay: {flex:1,backgroundColor:'rgba(4,25,20,.82)',alignItems:'center',justifyContent:'center',padding:12},
  cropDialog: {width:'100%',maxWidth:420,backgroundColor:'#fff',padding:14,borderRadius:22,alignItems:'center',gap:11},
  cropTitle: {fontFamily:FONT.bold,fontSize:17,color:C.brand,textAlign:'center'},
  cropHint: {fontFamily:FONT.regular,fontSize:13,color:C.slate,textAlign:'center',lineHeight:20},
  cropFrame: {width:240,height:320,position:'relative',overflow:'hidden',backgroundColor:'#dbe6e0',borderRadius:12,borderWidth:2,borderColor:C.brand},
  cropGuide: {position:'absolute',top:0,left:0,right:0,bottom:0,borderWidth:1,borderColor:'rgba(255,255,255,.8)',alignItems:'center',justifyContent:'center'},
  cropGuideCircle: {width:155,height:196,borderWidth:1,borderColor:'rgba(255,255,255,.7)',borderRadius:90},
  cropButtons: {flexDirection:'row',alignItems:'center',justifyContent:'center',gap:10},
  cropControl: {width:44,height:44,borderRadius:12,backgroundColor:'#e7f5ee',borderWidth:1,borderColor:'#c7e6d9',alignItems:'center',justifyContent:'center'},
  cropZoomText: {fontFamily:FONT.bold,color:C.brand,fontSize:12,minWidth:126,textAlign:'center'},
  portraitSuccess: { fontFamily: FONT.regular, color: C.brand, fontSize: 12, textAlign: 'right', lineHeight: 21 },
  portraitButton: { minHeight: 48, minWidth: 0, borderRadius: 12, paddingHorizontal: 10, backgroundColor: C.brand, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 7, flex: 1 },
  portraitButtonText: { fontFamily: FONT.bold, color: '#fff', fontSize: 12.5 },
  portraitActions: { flexDirection: 'row-reverse', alignItems: 'center', gap: 9 },
  portraitSecondary: { minHeight: 48, minWidth: 0, flex: 1, paddingHorizontal: 10, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 7 },
  portraitDelete: {backgroundColor:'#FFF8F8',borderColor:'#F1C9CD'},
  portraitDisabled: {opacity:0.5},
  portraitSecondaryText: { fontFamily: FONT.bold, fontSize: 12, color: C.brand },
  consentRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, minHeight: 48 },
  consentText: { flex: 1, fontFamily: FONT.regular, color: C.ink, fontSize: 11.5, textAlign: 'right', lineHeight: 20 },
  pfTxt: { color: '#fff', fontFamily: FONT.bold, fontSize: 18 },
  name: { fontFamily:FONT.bold, fontSize:18, color:'#fff', textAlign:'right' },
  meta: { fontFamily:FONT.regular, fontSize:13, color:'#d5f3e9', textAlign:'right' },
  photoReady: { alignSelf:'flex-end', marginTop:7, overflow:'hidden', borderRadius:12, backgroundColor:'rgba(48,205,127,.27)', paddingHorizontal:10, paddingVertical:4, color:'#d4ffe8', fontFamily:FONT.bold, fontSize:11 },
  warn: { backgroundColor: '#fde6ea', borderRadius: 11, padding: 9, marginTop: 12 },
  warnTxt: { color: C.danger, fontFamily: FONT.bold, fontSize: 12, textAlign: 'right' },
  detRow: { flexDirection:'row-reverse', justifyContent:'space-between', alignItems:'center', gap:8, flexWrap:'wrap', paddingVertical:11, paddingHorizontal:7, borderBottomWidth:1, borderBottomColor:'#e0eee8' },
  detL: { fontFamily: FONT.regular, color: C.muted, fontSize: 12.5 },
  detV: { fontFamily: FONT.bold, color: C.ink, fontSize: 12.5, textAlign: 'left', flexShrink: 1, marginLeft: 8 },
  acts: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  act: { width:'47%', minHeight:110, backgroundColor:'#fff', borderColor:'#bce3d4', borderWidth:1,
    borderRadius:18, padding:12, alignItems:'center', justifyContent:'center', shadowColor:'#0b644c', shadowOpacity:.09, shadowRadius:9, elevation:3 },
  actPrimary: { backgroundColor: C.brand, borderColor: C.brand },
  actTaxi: { backgroundColor: C.taxi, borderColor: C.taxi },
  actEm: { fontSize: 22, marginBottom: 4 },
  actTxt: { fontFamily: FONT.bold, fontSize: 12.5, color: C.ink, width: '100%', textAlign: 'center' },
});
