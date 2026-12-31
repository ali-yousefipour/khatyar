import {publishPunch,attendanceMutationEpoch,retainQueuedOpen,subscribeAttendanceChanges,publishAttendanceChange,acquireAttendanceAction,attendanceQueueState,attendanceActionMode} from '../attendanceState';
import {mergePresenceRows} from '../presencePresentation';
import {handoverQrHtml} from '../handoverQr';
import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import {pending as pendingOfflineItems,subscribeOfflineQueueChanges,enqueue as enqueueOfflineItem} from '../offline';
import {useCameraSession} from '../cameraSession';
import { useNavigation, useFocusEffect, useIsFocused } from '@react-navigation/native';
import { faNum } from '../num';
import { tehranTimeToEpochMs } from '../jdate';
import { View, Text as NativeText, StyleSheet, Alert, ScrollView, PanResponder, Animated, Modal, Platform, AppState, PermissionsAndroid, Linking, useWindowDimensions } from 'react-native';
import { Text, TextInput, TouchableOpacity } from '../components/AppText';
import { WebView } from 'react-native-webview';
import * as Location from 'expo-location';
import * as IntentLauncher from 'expo-intent-launcher';
import { getAccuratePosition, getGsmPosition } from '../location';
import { isSecurityExempt } from '../device';
import { CameraView, useCameraPermissions } from 'expo-camera';
import {shiftDisplayTitle,shiftSnapshotMatchesMonth} from '../shiftPresentation';
import { request, postOrQueue, cachedShiftSnapshot, cachedValue, flushQueuedRequests, hasPendingAttendanceCheckout, hasPendingCheckoutForSession, hasPendingAttendanceCheckin, invalidateCachedValue } from '../api';
import { getAppConfig } from '../appconfig';
import { useAuth } from '../auth';
import { refreshAccessCache } from '../accessCache';
import { refreshAppItems } from '../appItemPermissions';
import { refreshAllowedLines, readAllowedLines } from '../allowedLinesCache';
import { loadSchoolServiceCache } from '../schoolServiceCache';
import { C, FONT } from '../theme';
import ActivityIndicator from '../components/PulseLoadingIndicator';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import {ensureLocalRandomSchedule, clearLocalRandomSchedule, currentPresencePolicy, localPresenceCompletions, localAttendanceSession, PRESENCE_LOCAL_SCHEDULE_KEY} from '../presenceLocalSchedule';
import {syncSmartPresence,stopSmartPresence,supportsSmartPresence} from '../smartPresence';
import {getProvisionalManual, provisionalOpen, reconcileProvisionalManual, markManualOrdinaryCheckout} from '../manualAttendance';
import NetInfo from '@react-native-community/netinfo';
import WifiManager from 'react-native-wifi-reborn';
import { loadLocalTilesAround, resolveVisibleOsmTile } from '../mapCache';
import { MaterialCommunityIcons } from '@expo/vector-icons';

// فاصلهٔ هاورساین به متر
const WIFI_BSSID_CACHE_KEY = 'wifi_authorized_bssids_v1';
function normalizeBssid(value) {
  const raw = String(value || '').trim();
  const match = raw.match(/(?:[0-9a-f]{2}[:-]){5}[0-9a-f]{2}|(?:[0-9a-f]{4}\.){2}[0-9a-f]{4}|\b[0-9a-f]{12}\b/i);
  return match ? match[0].replace(/[^0-9a-f]/gi, '').toLowerCase() : '';
}
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371000, toR = (d) => (d * Math.PI) / 180;
  const dLat = toR(lat2 - lat1), dLon = toR(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toR(lat1)) * Math.cos(toR(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
function distToSegmentM(plat, plng, alat, alng, blat, blng) {
  const latRef = (alat + blat) / 2, mLat = 111320, mLng = 111320 * Math.cos(latRef * Math.PI / 180);
  const px = (plng - alng) * mLng, py = (plat - alat) * mLat;
  const bx = (blng - alng) * mLng, by = (blat - alat) * mLat;
  const len2 = bx * bx + by * by;
  if (len2 <= 1e-9) return Math.sqrt(px * px + py * py);
  const t = Math.max(0, Math.min(1, (px * bx + py * by) / len2));
  const dx = px - t * bx, dy = py - t * by;
  return Math.sqrt(dx * dx + dy * dy);
}
function distToPolygonEdges(lat, lng, poly) {
  let min = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const d = distToSegmentM(lat, lng, poly[i][0], poly[i][1], poly[j][0], poly[j][1]);
    if (d < min) min = d;
  }
  return min;
}
// فاصله تا یک محدوده (دایره: تا لبه؛ چندضلعی: داخل=۰ وگرنه تا نزدیک‌ترین ضلع)
function parsePolygon(g) {
  let poly = g.polygon;
  if (!poly) return null;
  try { if (typeof poly === 'string') poly = JSON.parse(poly); } catch { return null; }
  return (Array.isArray(poly) && poly.length >= 3) ? poly : null;
}
function distanceToFence(lat, lng, g) {
  // ابتدا چندضلعی را امتحان کن (مستقل از مقدار فیلد type) چون مهم‌ترین حالت است
  const poly = parsePolygon(g);
  if (poly) {
    if (pointInPolygon(lat, lng, poly)) return 0;
    return distToPolygonEdges(lat, lng, poly);
  }
  // سپس دایره
  if (g.center_lat != null && g.center_lng != null && g.radius_m) {
    return Math.max(0, haversine(lat, lng, +g.center_lat, +g.center_lng) - (+g.radius_m || 0));
  }
  return Infinity;
}
function pointInPolygon(lat, lng, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const yi = poly[i][0], xi = poly[i][1], yj = poly[j][0], xj = poly[j][1];
    const inter = (yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (inter) inside = !inside;
  }
  return inside;
}

function CheckInCore({ viewportHeight }) {
  const { user } = useAuth();
  const navigation=useNavigation();
  const screenFocused=useIsFocused();
  const [appState,setAppState]=useState(AppState.currentState);
  useEffect(()=>{const sub=AppState.addEventListener('change',setAppState);return()=>sub.remove();},[]);
  const screenActive=screenFocused&&appState==='active';
  const loadGenerationRef=useRef(0);
  const loadInFlightRef=useRef(null);
  const handoverScanLock=useRef(false);
  const [attendanceQueue,setAttendanceQueue]=useState(null);
  const queueStateRef=useRef(null);
  const queueReadEpoch=useRef(0);
  const updateQueueState=items=>{const next=attendanceQueueState(items,user?.id);queueStateRef.current=next;setAttendanceQueue(next);return next;};
  const refreshAttendanceQueue=async()=>{const epoch=++queueReadEpoch.current;try{const items=await pendingOfflineItems();return epoch===queueReadEpoch.current?updateQueueState(items):queueStateRef.current;}catch{if(epoch===queueReadEpoch.current){queueStateRef.current=null;setAttendanceQueue(null);}return null;}};
  const [cfg, setCfg] = useState(null);
  const [appCfg, setAppCfg] = useState({ map_provider: 'osm' });
  const [mapRuntime,setMapRuntime]=useState({mode:'smart',provider:'osm',offline:false,tiles:{}});
  const mapWebRef=useRef(null);
  const mapReady=useRef(false),mapEpoch=useRef(0),mapLive=useRef(null),mapSynced=useRef(null),mapLoadFailed=useRef(false);
  const mapFixEpoch=useRef(0),mapRefreshLock=useRef(null),mapDataRefresh=useRef(null);
  const [mapNetworkOffline,setMapNetworkOffline]=useState(false);
  const [mapSettingsRevision,setMapSettingsRevision]=useState(0);
  useEffect(()=>NetInfo.addEventListener(n=>setMapNetworkOffline(n?.isConnected===false||n?.isInternetReachable===false)),[]);
  useEffect(()=>()=>{mapEpoch.current++;mapReady.current=false;mapFixEpoch.current++;},[]);
  const [pos, setPos] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lineId, setLineId] = useState(null);
  const [method, setMethod] = useState('gps');
  const [open, setOpen] = useState(null);          // جلسهٔ باز
  const openRef=useRef(open);openRef.current=open;
  const [loadError, setLoadError] = useState(null);
  const [timerInfo, setTimerInfo] = useState(null);
  const [handover, setHandover] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [busy, setBusy] = useState(false);
  // جلوگیری از race بین loadهای پس‌زمینه و ورود/خروج جدید؛ پاسخ یک load قدیمی
  // نباید وضعیت جلسهٔ جدید را دوباره null یا به جلسهٔ قبلی برگرداند.
  const attendanceStateEpochRef = attendanceMutationEpoch;
  const lastNetworkRefreshRef = useRef(0);
  const [scanOpen, setScanOpen] = useState(false);
  const [proofVal, setProofVal] = useState('');
  const [wifiScanStatus, setWifiScanStatus] = useState('');
  const [wifiMatch, setWifiMatch] = useState(null);
  const [exitReminder, setExitReminder] = useState(false);
  const exitReminderIdRef = useRef(null);
  const exitReminderAlertRef = useRef(false);
  const [perm, requestPerm] = useCameraPermissions();
  const {cameraActive:qrCameraActive,cameraKey:qrCameraKey}=useCameraSession(screenActive&&scanOpen&&!!perm?.granted);
  useEffect(()=>{if(!screenFocused)setScanOpen(false);},[screenFocused]);
  const timerRef = useRef(null);
  const timerSyncRef = useRef(null);
  const surplusAlertShownRef = useRef(false);
  const PRESENCE_RANDOM_CACHE_KEY = 'presence_random_schedule_v1';
  const LOCAL_OPEN_KEY = 'attendance_local_open_v1';
  const LOCAL_CONFIG_KEY = 'attendance_checkin_config_v1:' + String(user?.id||'unknown');
  const LOCAL_WORKED_KEY = 'attendance_local_worked_v1';
  const REMEMBER_SOUND = 'remember.mp3';
  const REMEMBER_CHANNEL_ID = 'attendance_8h_reminder_v1';
  const persistLocalOpen = async (value) => { try { const uid=Number(user?.id||0);if (value) {await AsyncStorage.setItem(LOCAL_OPEN_KEY, JSON.stringify({...value,owner_user_id:uid}));syncSmartPresence(uid).catch(()=>{});} else {await AsyncStorage.removeItem(LOCAL_OPEN_KEY);await stopSmartPresence(uid);} } catch {} };
  const readLocalOpen = async () => {
    try {
      const manual=await getProvisionalManual(user?.id);
      const raw=await AsyncStorage.getItem(LOCAL_OPEN_KEY);
      const stored=raw?JSON.parse(raw):null;
      const storedOpen=stored&&Number(stored.owner_user_id)===Number(user?.id)?stored:null;
      const storedStart=storedOpen?.check_in?tehranTimeToEpochMs(storedOpen.check_in):null;
      if(manual?.end_ms&&['queued','pending'].includes(manual.status)&&(!storedStart||storedStart<=Number(manual.end_ms)))return null;
      if(storedOpen&&manual?.end_ms&&storedStart>Number(manual.end_ms))return storedOpen;
      const provisional=provisionalOpen(manual);
      return provisional||storedOpen;
    }catch{return null;}
  };
  const readLocalWorked = async () => { try { const raw = await AsyncStorage.getItem(LOCAL_WORKED_KEY); return raw ? JSON.parse(raw) : null; } catch { return null; } };
  const persistLocalWorked = async (value) => { try { if (value) await AsyncStorage.setItem(LOCAL_WORKED_KEY, JSON.stringify(value)); else await AsyncStorage.removeItem(LOCAL_WORKED_KEY); } catch {} };

  const cacheAuthorizedWifi = async (config) => {
    try {
      const entries = (config?.lines || []).flatMap((l) => (l.idents || [])
        .filter((ident) => String(ident.kind || '').trim().toLowerCase() === 'wifi' && normalizeBssid(ident.value) && (!Array.isArray(l.checkin_methods) || !l.checkin_methods.length || l.checkin_methods.some((m) => String(m || '').trim().toLowerCase() === 'wifi')))
        .map((ident) => ({ line_id: Number(l.id), line_code: String(l.code || l.id), bssid: normalizeBssid(ident.value), label: String(ident.label || '') })));
      await AsyncStorage.setItem(WIFI_BSSID_CACHE_KEY, JSON.stringify({ entries, cached_at: Date.now() }));
      const lines=(config?.lines||[]).map(line=>({
        id:line.id,code:line.code,origin:line.origin,destination:line.destination,
        geofences:Array.isArray(line.geofences)?line.geofences.map(f=>({
          id:f.id,name:f.name,type:f.type||((f.polygon&&String(f.polygon)!=='[]')?'polygon':'circle'),color:f.color,center_lat:f.center_lat,center_lng:f.center_lng,radius_m:f.radius_m,
          polygon:f.polygon
        })):[]
      }));
      await AsyncStorage.setItem('presence_line_metadata_v1',JSON.stringify({user_id:Number(user?.id||0),lines,cached_at:Date.now()}));
      if(user?.id&&Array.isArray(config?.lines))await AsyncStorage.setItem('attendance_checkin_config_v1:'+String(user.id),JSON.stringify({...config,open:null}));
    } catch {}
  };
  const getAuthorizedWifi = async () => {
    let config = null;
    let freshConfigLoaded = false;
    try {
      config = await request('/my/checkin-config', { noStore: true, timeoutMs: 10000 });
      freshConfigLoaded = true;
      if (config && typeof config === 'object') await cacheAuthorizedWifi(config);
    } catch {
      config = cfg;
      if (!config?.lines?.length) { try { config = await cachedValue('/my/checkin-config'); } catch {} }
    }
    if (Array.isArray(config?.lines)) {
      const entries = config.lines.flatMap((l) => (l.idents || [])
        .filter((ident) => String(ident.kind || '').trim().toLowerCase() === 'wifi' && normalizeBssid(ident.value) && (!Array.isArray(l.checkin_methods) || !l.checkin_methods.length || l.checkin_methods.some((m) => String(m || '').trim().toLowerCase() === 'wifi')))
        .map((ident) => ({ line: l, line_id: Number(l.id), line_code: String(l.code || l.id), bssid: normalizeBssid(ident.value), label: String(ident.label || '') })));
      if (entries.length) return entries;
      if (freshConfigLoaded) return [];
    }
    try {
      const raw = await AsyncStorage.getItem(WIFI_BSSID_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return (parsed?.entries || []).map((e) => ({ ...e, line: (config?.lines || []).find((l) => Number(l.id) === Number(e.line_id)) || { id: Number(e.line_id), code: e.line_code } }));
    } catch { return []; }
  };
  const ensureWifiScanPermissions = async () => {
    const granted = PermissionsAndroid.RESULTS.GRANTED;
    const fineLocation = PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION || 'android.permission.ACCESS_FINE_LOCATION';
    const coarseLocation = PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION || 'android.permission.ACCESS_COARSE_LOCATION';
    const nearbyWifi = 'android.permission.NEARBY_WIFI_DEVICES';

    // Wi-Fi scan results require fine location permission even though this
    // attendance method uses the BSSID only and does not use GPS coordinates.
    let fineGranted = await PermissionsAndroid.check(fineLocation);
    if (!fineGranted) {
      const result = await PermissionsAndroid.requestMultiple([coarseLocation, fineLocation]);
      fineGranted = result[fineLocation] === granted || await PermissionsAndroid.check(fineLocation);
      if (!fineGranted) {
        const permanentlyDenied = result[fineLocation] === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN
          || result[coarseLocation] === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN;
        const error = new Error(permanentlyDenied
          ? 'مجوز لازم برای اسکن شبکه‌های Wi-Fi داده نشده است. از تنظیمات برنامه، دسترسی موقعیت مکانی را فعال کنید.'
          : 'برای اسکن شبکه‌های اطراف، دسترسی موقعیت مکانی دقیق را در درخواست اندروید تأیید کنید.');
        if (permanentlyDenied) error.wifiSettingsAction = 'app';
        throw error;
      }
    }

    // Android 13+ has an additional runtime permission for nearby Wi-Fi devices.
    if (Number(Platform.Version) >= 33) {
      const nearbyGranted = await PermissionsAndroid.check(nearbyWifi);
      if (!nearbyGranted) {
        const result = await PermissionsAndroid.request(nearbyWifi, {
          title: 'اجازه اسکن شبکه‌های Wi-Fi اطراف',
          message: 'برای شناسایی BSSID خط مجاز و ثبت حضور با Wi-Fi، اجازه دسترسی به دستگاه‌های Wi-Fi نزدیک را بدهید. برنامه از مختصات GPS برای این روش استفاده نمی‌کند.',
          buttonPositive: 'اجازه دادن',
          buttonNegative: 'انصراف',
        });
        if (result !== granted) {
          const permanentlyDenied = result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN;
          const error = new Error(permanentlyDenied
            ? 'مجوز اسکن Wi-Fi اطراف غیرفعال است. از تنظیمات برنامه، دسترسی دستگاه‌های نزدیک را فعال کنید.'
            : 'برای ثبت حضور با Wi-Fi، اجازه دسترسی به دستگاه‌های Wi-Fi نزدیک را تأیید کنید.');
          if (permanentlyDenied) error.wifiSettingsAction = 'app';
          throw error;
        }
      }
    }
  };

  const showWifiPrerequisiteAlert = (error) => {
    const action = error?.wifiSettingsAction;
    if (!action) return false;
    const title = action === 'app'
      ? 'اجازه دسترسی لازم است'
      : action === IntentLauncher.ActivityAction.LOCATION_SOURCE_SETTINGS
        ? 'موقعیت مکانی خاموش است'
        : 'Wi-Fi خاموش است';
    const buttonLabel = action === 'app'
      ? 'تنظیمات برنامه'
      : action === IntentLauncher.ActivityAction.LOCATION_SOURCE_SETTINGS
        ? 'روشن کردن موقعیت مکانی'
        : 'روشن کردن Wi-Fi';
    Alert.alert(title, error.message, [
      { text: 'انصراف', style: 'cancel' },
      {
        text: buttonLabel,
        onPress: async () => {
          try {
            if (action === 'app') await Linking.openSettings();
            else await IntentLauncher.startActivityAsync(action);
          } catch {
            Alert.alert('تنظیمات دستگاه', 'تنظیمات مربوطه را باز کنید، دسترسی یا Wi-Fi را فعال کنید و دوباره گزینه Wi-Fi را بزنید.');
            return;
          }
          // The settings activity returns to this screen. Re-check permissions and
          // radio state, then continue scanning if the user enabled the requirement.
          try { await scanNearbyWifi({ quiet: false }); } catch {}
        },
      },
    ]);
    return true;
  };

  const scanNearbyWifi = async ({ quiet = false } = {}) => {
    setWifiScanStatus('در حال بررسی مجوزها و اسکن شبکه‌های اطراف…');
    try {
      if (Platform.OS !== 'android') throw new Error('اسکن شبکه‌های اطراف برای ثبت حضور در حال حاضر فقط در نسخه اندروید پشتیبانی می‌شود.');
      await ensureWifiScanPermissions();
      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        const error = new Error('برای اسکن شبکه‌های اطراف، سرویس موقعیت مکانی اندروید را روشن کنید. برای این روش نیازی به ثبت مختصات GPS نیست.');
        error.wifiSettingsAction = IntentLauncher.ActivityAction.LOCATION_SOURCE_SETTINGS;
        throw error;
      }
      const wifiEnabled = await WifiManager.isEnabled();
      if (!wifiEnabled) {
        const error = new Error('Wi-Fi گوشی خاموش است. تنظیمات Wi-Fi را باز کنید و Wi-Fi را روشن کنید؛ اتصال به شبکه لازم نیست.');
        error.wifiSettingsAction = IntentLauncher.ActivityAction.WIFI_SETTINGS;
        throw error;
      }
      let networks = [];
      // react-native-wifi-reborn may resolve a status string instead of rejecting
      // when Android declines/throttles a fresh scan. Only arrays are scan results.
      try {
        const freshNetworks = await WifiManager.reScanAndLoadWifiList();
        if (Array.isArray(freshNetworks)) networks = freshNetworks;
      } catch {}
      // If a fresh scan was rejected or returned no rows, fall back to the most
      // recent platform scan cache instead of interpreting the status string as
      // an empty scan. Android can throttle repeated scans in a short window.
      if (!Array.isArray(networks) || networks.length === 0) {
        try {
          const cachedNetworks = await WifiManager.loadWifiList();
          if (Array.isArray(cachedNetworks) && cachedNetworks.length > 0) networks = cachedNetworks;
        } catch {}
      }
      if (!Array.isArray(networks)) networks = [];
      const authorized = await getAuthorizedWifi();
      if (!authorized.length) throw new Error('شناسه‌های Wi-Fi خطوط مجاز در حافظه موجود نیست. برنامه را یک‌بار با اینترنت باز کنید تا فهرست دریافت شود.');
      const found = [];
      for (const network of (Array.isArray(networks) ? networks : [])) {
        const bssid = normalizeBssid(network?.BSSID || network?.bssid);
        if (!bssid || bssid === '020000000000' || bssid === '000000000000') continue;
        const allowed = authorized.find((item) => item.bssid === bssid);
        if (allowed) found.push({ ...allowed, bssid, ssid: String(network?.SSID || ''), level: Number(network?.level || -100) });
      }
      // اگر اسکن فهرست اطراف به‌دلیل محدودیت Android خالی/قدیمی بود، BSSID شبکهٔ متصل را هم بررسی کن.
      // این مسیر فقط یک منبع کمکی است؛ ثبت همچنان باید با شناسهٔ مجاز تطبیق داشته باشد.
      if (!found.length) {
        try {
          const connectedBssid = normalizeBssid(await WifiManager.getBSSID());
          if (connectedBssid && connectedBssid !== '020000000000' && connectedBssid !== '000000000000') {
            const allowed = authorized.find((item) => item.bssid === connectedBssid);
            if (allowed) {
              let connectedSsid = '';
              try { connectedSsid = String(await WifiManager.getSSID() || ''); } catch {}
              found.push({ ...allowed, bssid: connectedBssid, ssid: connectedSsid, level: -1 });
            }
          }
        } catch {}
      }
      found.sort((a, b) => b.level - a.level);
      if (!found.length) {
        const scannedCount = Array.isArray(networks) ? networks.length : 0;
        throw new Error(scannedCount
          ? `شبکه‌های اطراف اسکن شدند، اما BSSID آن‌ها با شناسه‌های مجاز خطوط شما تطبیق ندارد (شبکه‌های دیده‌شده: ${scannedCount}، شناسه‌های مجاز: ${authorized.length}). BSSID ثبت‌شده در تنظیمات خط را با BSSID واقعی روتر بررسی کنید.`
          : `اندروید فهرست شبکه‌های Wi-Fi را برنگرداند (شناسه‌های مجاز: ${authorized.length}). موقعیت مکانی و مجوزهای Wi-Fi نزدیک را روشن کنید، چند ثانیه صبر کنید و دوباره اسکن کنید.`);
      }
      const match = found[0];
      setWifiMatch(match);
      if (match.line?.id) setLineId(Number(match.line.id));
      setWifiScanStatus('شبکه مجاز شناسایی شد' + (match.ssid ? ': ' + match.ssid : ''));
      return match;
    } catch (e) {
      setWifiMatch(null);
      setWifiScanStatus(e?.message || 'اسکن شبکه‌های Wi-Fi ناموفق بود.');
      if (e?.wifiSettingsAction) {
        if (!quiet) showWifiPrerequisiteAlert(e);
      } else if (!quiet) {
        Alert.alert('اسکن Wi-Fi', e?.message || 'اسکن شبکه‌های Wi-Fi ناموفق بود.');
      }
      throw e;
    }
  };

  const performLoad = async ({ refreshLocation = true, refreshCache = false } = {}) => {
    const loadEpoch = attendanceStateEpochRef.current;
    const generation=loadGenerationRef.current;
    const fixEpoch=refreshLocation?++mapFixEpoch.current:mapFixEpoch.current;
    const current=()=>generation===loadGenerationRef.current&&loadEpoch===attendanceStateEpochRef.current;
    setLoadError(null);
    // اول کش محلی را بخوان؛ ثبت حضور باید حتی بدون اینترنت بتواند از آخرین
    // اطلاعات خطوط مجاز و جلسهٔ باز استفاده کند. سپس نسخهٔ تازه را در پس‌زمینه بگیر.
    try {
      const savedConfig=await AsyncStorage.getItem(LOCAL_CONFIG_KEY).catch(()=>null);
      let cachedCfg=savedConfig?JSON.parse(savedConfig):null;
      if(!cachedCfg?.lines?.length){
        const allowed=await readAllowedLines(user?.id);
        const saved=await AsyncStorage.getItem('presence_line_metadata_v1').catch(()=>null);
        const metadata=saved?JSON.parse(saved):null;
        if(Array.isArray(allowed)&&Array.isArray(metadata?.lines)&&Number(metadata.user_id)===Number(user?.id)){
          const ids=new Set(allowed.map(l=>Number(l.id)));
          cachedCfg={lines:metadata.lines.filter(l=>ids.has(Number(l.id))),open:await readLocalOpen()};
        }
      }
      if (cachedCfg && Array.isArray(cachedCfg.lines) && current()) {
        setCfg(cachedCfg);
        await cacheAuthorizedWifi(cachedCfg);
        const localOpen = await readLocalOpen();
        if (current()) {
          setOpen(localOpen || null);
          setLoading(false); // The offline dashboard must not wait for network timeouts.
        }
      }
    } catch {}
    if(!current())return;
    const pendingManual=await getProvisionalManual(user?.id);
    let manualOnline=true;
    if(pendingManual){try{const network=await NetInfo.fetch();manualOnline=network?.isConnected!==false&&network?.isInternetReachable!==false;}catch{}}
    const [cfgResult, timerResult, manualResult] = await Promise.allSettled([
      request('/my/checkin-config', { noStore: true, forceNetwork: refreshCache, timeoutMs: 8000 }),
      request('/my/work-timer', { noStore: true, forceNetwork: refreshCache, timeoutMs: 8000 }),
      pendingManual&&manualOnline?request('/my/requests', {noStore:true,forceNetwork:true,queueIfOffline:false,timeoutMs:6500}):Promise.resolve(null),
    ]);
    const currentManual=manualResult.status==='fulfilled'&&Array.isArray(manualResult.value)
      ? await reconcileProvisionalManual(user?.id,manualResult.value)
      : pendingManual;
    if (!current()) return;
    if (timerResult && timerResult.status === 'fulfilled') {
      if(!current())return;
      setTimerInfo(timerResult.value);
      try {
        const localOpen = await readLocalOpen();
        const workedSec = Math.max(0, Number(timerResult.value?.elapsed_sec || 0));
        const completedSec = Math.max(0, Number(timerResult.value?.completed_sec || 0));
        const gdate = String(
          timerResult.value?.open?.check_in ||
          localOpen?.check_in ||
          new Date().toISOString()
        ).slice(0,10);
        if (workedSec > 0) {
          await persistLocalWorked({
            gdate,
            worked_sec: workedSec,
            expected_min: Math.max(0, Number(timerResult.value?.expected_min || 453)),
            ot_cap_min: Math.max(0, Number(timerResult.value?.ot_cap_min || 27)),
            completed_sec: completedSec,
          });
        }
      } catch {}
    }
    if (cfgResult.status === 'fulfilled') {
      if (!current()) return;
      const fresh = cfgResult.value;
      if(!fresh||!Array.isArray(fresh.lines))throw new Error('اطلاعات خطوط حضور معتبر نیست. لطفاً دوباره تلاش کنید.');
      setCfg(fresh);
      await cacheAuthorizedWifi(fresh);
      if (!current()) return;
      // وقتی API آنلاین با موفقیت پاسخ داده، وضعیت جلسهٔ سرور مرجع قطعی است.
      // نباید جلسهٔ قدیمیِ کش‌شده بعد از Auto-close دوباره به‌عنوان جلسهٔ باز نمایش داده شود.
      const serverOpen=fresh.open||null;
      // A server snapshot may predate a durable checkout receipt. Do not
      // resurrect that exact session on the screen while its original
      // offline checkout is still in the queue. Unrelated/newer sessions
      // remain visible and authoritative.
      const checkoutForOpen=serverOpen
        ?await hasPendingCheckoutForSession(user?.id,serverOpen):false;
      const pendingManualState=currentManual&&['pending','queued'].includes(currentManual.status);
      const serverStart=serverOpen?.check_in?tehranTimeToEpochMs(serverOpen.check_in):null;
      const manualEnded=pendingManualState&&!!currentManual.end_ms&&(!serverStart||serverStart<=Number(currentManual.end_ms));
      const fallback=provisionalOpen(currentManual);
      const queuedOpen=retainQueuedOpen(await readLocalOpen(),await hasPendingAttendanceCheckin(user?.id),user?.id);
      if(!current())return;
      if(manualEnded||checkoutForOpen){
        // Preserve the user's local checkout until its receipt is reconciled.
        // Never discard the queued operation or repopulate a closed local open.
        setOpen(null);
      } else if(serverOpen){
        const samePendingSession=pendingManualState&&currentManual.start_ms&&serverStart!=null&&
          Math.abs(serverStart-Number(currentManual.start_ms))<=5*60000&&
          !currentManual.end_ms;
        const displayOpen=samePendingSession
          ? {...serverOpen,provisional:true,manual_request_id:currentManual.request_id}
          : serverOpen;
        await persistLocalOpen(serverOpen);
        if(!current())return;
        setOpen(displayOpen);
      } else if(fallback||queuedOpen){
        setOpen(fallback||queuedOpen);
      } else {
        await persistLocalOpen(null);
        if(!current())return;
        setOpen(null);
      }
    } else if (!cfg) {
      setLoadError(cfgResult.reason?.message || 'اطلاعات خطوط مجاز در دسترس نیست. ابتدا برنامه را یک‌بار با اتصال اینترنت باز کنید.');
    }

    // اگر تایمر آنلاین در دسترس نبود، جلسه و مجموع کارکرد محلی باید مبنای
    // ادامهٔ تایمر باشند؛ وگرنه پس از باز و بسته کردن اپ در حالت آفلاین،
    // جلسهٔ قبلی در نمایش تایمر از دست می‌رفت.
    if (timerResult.status !== 'fulfilled') {
      try {
        const localOpen = await readLocalOpen();
        const localWorked = await readLocalWorked();
        if (localOpen?.check_in&&current()) {
          const sessionDate = String(localOpen.check_in).slice(0,10);
          const workedDate = String(localWorked?.gdate || '');
          const completedSec = workedDate === sessionDate
            ? Math.max(0, Number(localWorked?.completed_sec || 0))
            : 0;
          const start = tehranTimeToEpochMs(localOpen.check_in);
          const liveElapsed = start != null
            ? Math.max(0, Math.floor((Date.now() - start) / 1000))
            : 0;
          setTimerInfo({
            expected_min: Math.max(0, Number(localWorked?.expected_min || 453)),
            ot_cap_min: Math.max(0, Number(localWorked?.ot_cap_min || 27)),
            elapsed_sec: completedSec + liveElapsed,
            completed_sec: completedSec,
            open: localOpen,
            next_sync_sec: 60,
          });
        }
      } catch {}
    }

    if(!current())return;
    setLoading(false); // صفحه را فوری نشان بده
    // تعیین خودکار محدوده: ابتدا موقعیت تقریبی شبکه/GSM و سپس جایگزینی با GPS دقیق.
    if (refreshLocation) try {
      const fixCurrent=()=>current()&&fixEpoch===mapFixEpoch.current;
      if(!fixCurrent())return;
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted'&&fixCurrent()) {
        let positioned=false;
        try{
          const cached=await Location.getLastKnownPositionAsync({maxAge:60000,requiredAccuracy:150});
          if(cached?.coords&&Number.isFinite(cached.coords.latitude)&&Number.isFinite(cached.coords.longitude)&&fixCurrent()){
            setPos({lat:cached.coords.latitude,lng:cached.coords.longitude,acc:cached.coords.accuracy,ts:cached.timestamp,viaGsm:true});positioned=true;
          }
        }catch{}
        if(!positioned){
          const gsm=await getGsmPosition({timeoutMs:3000});
          if(gsm?.coords&&fixCurrent()){
            setPos({lat:gsm.coords.latitude,lng:gsm.coords.longitude,acc:gsm.coords.accuracy,ts:gsm.timestamp,viaGsm:true});positioned=true;
          }
        }
        // A single short precise request refines the visible map; check-in
        // eligibility and geofence validation remain authoritative on the server.
        if(!fixCurrent())return;
        const gps=await getAccuratePosition({samples:1,timeoutMs:7000,desiredAccuracy:20,maxAccuracy:120});
        if(gps?.coords&&fixCurrent())setPos({lat:gps.coords.latitude,lng:gps.coords.longitude,acc:gps.coords.accuracy,ts:gps.timestamp,viaGsm:false});
      }
    } catch {}
  };
  const load = (options) => {
    const epoch=attendanceStateEpochRef.current,generation=loadGenerationRef.current;
    const pending=loadInFlightRef.current;
    if(pending?.epoch===epoch&&pending.generation===generation)return pending.promise;
    const promise=performLoad(options).catch(error=>{
      if(generation===loadGenerationRef.current&&epoch===attendanceStateEpochRef.current){
        setLoadError(error?.message||'دریافت اطلاعات حضور ناموفق بود.');setLoading(false);
      }
    }).finally(()=>{if(loadInFlightRef.current?.promise===promise)loadInFlightRef.current=null;});
    loadInFlightRef.current={epoch,generation,promise};
    return promise;
  };
  useEffect(()=>{
    if(!handover||!screenActive)return;
    let active=true,running=false;
    const timer=setInterval(async()=>{
      if(running)return;
      if(Date.now()-handover.createdAt>=Number(handover.expires_min||5)*60000){setHandover(null);return;}
      running=true;
      try{
        const fresh=await request('/my/checkin-config',{noStore:true,forceNetwork:true,queueIfOffline:false,timeoutMs:8000});
        if(active&&(!fresh.open||Number(fresh.open.id)!==Number(handover.attendance_id))){
          setHandover(null);await invalidateCachedValue('/my/checkin-config');publishAttendanceChange();
        }
      }catch(_){}finally{running=false;}
    },5000);
    return()=>{active=false;clearInterval(timer);};
  },[handover,screenActive]);
  useEffect(() => {
    if(!screenActive)return;
    load({refreshLocation:!pos});
    queueStateRef.current=null;setAttendanceQueue(null);refreshAttendanceQueue();
    const unsubscribeQueue=subscribeOfflineQueueChanges((items,receipt)=>{
      const previous=queueStateRef.current;queueReadEpoch.current++;
      const next=attendanceQueueState(items,user?.id);
      if(previous?.count&&!next.count&&Number(receipt?.item?.owner_user_id)===Number(user?.id)){
        const item=receipt.item,result=receipt.result;
        if(item.path==='/my/checkin'&&result?.ok===true&&!result.session_closed&&Number(result.id)>0){
          const confirmed={...(result.open||{}),id:Number(result.id),line_id:result.open?.line_id||result.line_id||item.body?.line_id,check_in:result.open?.check_in||result.check_in||item.body?.client_time,check_out:null,client_uuid:item.client_uuid};
          openRef.current=confirmed;setOpen(confirmed);
        }else if(item.path==='/my/checkout'&&result?.ok===true){
          const current=openRef.current;
          if(!current||Number(result.attendance_id||item.body?.attendance_id||0)===Number(current.id)||item.body?.checkin_client_uuid&&item.body.checkin_client_uuid===current.client_uuid){openRef.current=null;setOpen(null);}
        }
      }
      updateQueueState(items);
      if(previous?.count&&!next.count)load({refreshLocation:false}).catch(()=>{});
    });
    const unsubscribeAttendance=subscribeAttendanceChanges(()=>{load({refreshLocation:false}).catch(()=>{});});
    let alive = true;
    let wasReachable=null;
    let netSub = null;
    try { netSub = NetInfo.addEventListener(state => {
      if(!alive)return;
      const reachable=state?.isInternetReachable;
      const recovered=reachable===true&&wasReachable===false;
      if(reachable!=null)wasReachable=reachable;
      if(!recovered)return;
      // Network listeners can fire repeatedly; refresh presence promptly without
      // waiting for a potentially long offline-upload queue.
      const now = Date.now();
      if (now - lastNetworkRefreshRef.current < 30000) return;
      lastNetworkRefreshRef.current = now;
      // Reconnection should refresh server state without repeating GSM + six
      // GPS samples and competing with queued image uploads.
      flushQueuedRequests().catch(() => {});
      load({refreshLocation:false}).catch(() => {});
    }); } catch {}
    AsyncStorage.getItem('attendance_exit_reminder_8h').then(v => {if(alive)setExitReminder(v === '1')}).catch(() => {});
    getAppConfig().then((c) => {if(alive&&c)setAppCfg(c)}).catch(() => {});
    return () => {
      alive = false;loadGenerationRef.current++;queueReadEpoch.current++;unsubscribeQueue();unsubscribeAttendance();try { netSub?.(); } catch {};

    };
  }, [user?.id,screenActive]);
  useEffect(()=>()=>{if(exitReminderIdRef.current)Notifications.cancelScheduledNotificationAsync(exitReminderIdRef.current).catch(()=>{});},[user?.id]);
  // A connectivity event, not a GPS fix, drives online/offline mode.
  // Read offline tiles only when the approximate area changes.
  const fallbackMapPoint=useMemo(()=>{
    for(const line of cfg?.lines||[])for(const fence of line.geofences||[]){
      if(fence.type==='circle'&&Number.isFinite(Number(fence.center_lat))&&Number.isFinite(Number(fence.center_lng)))return{lat:Number(fence.center_lat),lng:Number(fence.center_lng)};
      if(fence.type==='polygon')try{const points=typeof fence.polygon==='string'?JSON.parse(fence.polygon):fence.polygon;const point=Array.isArray(points)&&points[0];if(Array.isArray(point)&&Number.isFinite(Number(point[0]))&&Number.isFinite(Number(point[1])))return{lat:Number(point[0]),lng:Number(point[1])};}catch{}
    }
    return null;
  },[cfg?.lines]);
  const mapBootstrapUserRef=useRef(user?.id),mapBootstrapPointRef=useRef(null);
  if(mapBootstrapUserRef.current!==user?.id){mapBootstrapUserRef.current=user?.id;mapBootstrapPointRef.current=null;}
  if(!mapBootstrapPointRef.current&&fallbackMapPoint)mapBootstrapPointRef.current=fallbackMapPoint;
  const mapBootstrapPoint=mapBootstrapPointRef.current;
  const mapBootstrapKey=mapBootstrapPoint?`${mapBootstrapPoint.lat}:${mapBootstrapPoint.lng}`:null;
  const mapCell=mapRuntime.offline&&pos ? Math.floor(pos.lat*250)+':'+Math.floor(pos.lng*250) : '';
  useEffect(()=>{
    let alive=true;
    (async()=>{
      const mode=await AsyncStorage.getItem('map_offline_mode')||'smart';
      const provider=await AsyncStorage.getItem('map_offline_provider')||appCfg?.map_provider||'osm';
      const offline=mode==='offline'||(mode==='smart'&&mapNetworkOffline);
      if(!alive)return;
      setMapRuntime(previous=>previous.mode===mode&&previous.provider===provider&&previous.offline===offline?previous:{mode,provider,offline,tiles:previous.provider===provider?previous.tiles:{}});
      if(!offline)return;
      const c=pos||fallbackMapPoint||{lat:36.297,lng:59.606};
      const tiles=await loadLocalTilesAround(c.lat,c.lng,15,3,provider);
      if(alive)setMapRuntime(previous=>previous.provider===provider&&previous.offline?{...previous,tiles}:previous);
    })().catch(()=>{});
    return()=>{alive=false;};
  },[mapCell,mapNetworkOffline,appCfg?.map_provider,mapSettingsRevision,screenActive,fallbackMapPoint]);


  // تشخیص خودکار نزدیک‌ترین خط تعریف‌شده برای کاربر بر اساس موقعیت دقیق GPS؛ انتخاب دستی خط حذف شده است.
  useEffect(() => {
    if (!pos || !cfg?.lines?.length || open) return;
    let best = null;
    for (const l of cfg.lines) {
      const fences = l.geofences || [];
      if (!fences.length) continue;
      const ds = fences.map((g) => distanceToFence(pos.lat, pos.lng, g)).filter((x) => isFinite(x));
      if (!ds.length) continue;
      const d = Math.min(...ds);
      if (!best || d < best.d) best = { id: l.id, d };
    }
    if (best && best.id !== lineId) setLineId(best.id);
  }, [pos?.lat, pos?.lng, cfg?.lines?.length, open]);

  // بروزرسانی موقعیت من روی نقشه
  const [refreshingPos, setRefreshingPos] = useState(false);
  const refreshMyLocation = async () => {
    if(mapRefreshLock.current)return;
    const token={},generation=loadGenerationRef.current,fixEpoch=++mapFixEpoch.current;
    mapRefreshLock.current=token;setRefreshingPos(true);
    const current=()=>generation===loadGenerationRef.current&&fixEpoch===mapFixEpoch.current;
    const refreshMap=(fix,center)=>{
      if(!current())return;
      if(fix)setPos(fix);
      // The WebView is already loading. Reloading it here discarded tile
      // requests and caused the visible map to flash during location refresh.
      if(!mapReady.current)return;
      mapWebRef.current?.injectJavaScript('window.khRefreshMap&&window.khRefreshMap('+JSON.stringify(fix||null)+','+JSON.stringify(center)+');true;');
    };
    try{
    setMapSettingsRevision(v=>v+1);
    // Retry missing tiles immediately; a GPS fix must not wait for unrelated APIs.
    refreshMap(null,false);
    if(!mapDataRefresh.current){
      const task=Promise.allSettled([
        load({ refreshLocation: false, refreshCache: true }),
        getAppConfig(true).then(c => { if (c&&current()) setAppCfg(c); }),
        request('/my/shift-schedule?scope=current-month', { forceNetwork: true, timeoutMs: 10000 }),
        refreshAccessCache(),
        loadSchoolServiceCache({ refresh: true }),
        ...(user?.id ? [refreshAllowedLines(user.id), refreshAppItems(user.id)] : []),
      ]);
      mapDataRefresh.current=task;
      task.finally(()=>{if(mapDataRefresh.current===task)mapDataRefresh.current=null;});
    }
      const { status } = await Location.getForegroundPermissionsAsync();
      if(status!=='granted'||!current())return;
      const makeFix=(p,viaGsm)=>p?.coords?{lat:p.coords.latitude,lng:p.coords.longitude,acc:p.coords.accuracy,ts:p.timestamp,viaGsm}:null;
      let cached=null;
      try{cached=await Location.getLastKnownPositionAsync({maxAge:60000,requiredAccuracy:150});}catch{}
      const coarse=makeFix(cached,true)||makeFix(await getGsmPosition({timeoutMs:3000}).catch(()=>null),true);
      if(coarse&&current())refreshMap(coarse,true);
      if(!current())return;
      const gps=await getAccuratePosition({samples:1,timeoutMs:7000,desiredAccuracy:20,maxAccuracy:120}).catch(()=>null);
      const precise=makeFix(gps,false);
      if(precise&&current())refreshMap(precise,true);
      else if(!coarse&&current())refreshMap(null,true);
    }catch(_){}finally{
      if(mapRefreshLock.current===token){mapRefreshLock.current=null;setRefreshingPos(false);}
    }
  };

  const cancelExitReminder = async () => {
    if (exitReminderIdRef.current) {
      try { await Notifications.cancelScheduledNotificationAsync(exitReminderIdRef.current); } catch {}
      exitReminderIdRef.current = null;
    }
  };

  const scheduleExitReminder = async (checkInValue, completedSec = 0) => {
    await cancelExitReminder();
    if (!exitReminder || !checkInValue) return;
    try {
      const { status } = await Notifications.getPermissionsAsync();
      if (status !== 'granted') return;
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync(REMEMBER_CHANNEL_ID, {
          name: 'یادآور ثبت خروج',
          importance: Notifications.AndroidImportance.HIGH,
          sound: REMEMBER_SOUND,
          vibrationPattern: [0, 500, 250, 700],
        });
      }
      const start = tehranTimeToEpochMs(checkInValue);
      if (start == null) return;
      const completed = Math.max(0, Number(completedSec) || 0);
      const openElapsedSec = Math.max(0, Math.floor((Date.now() - start) / 1000));
      const remainingSec = Math.max(0, 8 * 60 * 60 - completed - openElapsedSec);
      const fireAt = new Date(Date.now() + remainingSec * 1000);
      if (remainingSec <= 0 || fireAt.getTime() <= Date.now()) return;
      exitReminderIdRef.current = await Notifications.scheduleNotificationAsync({
        content: {
          title: 'ساعت کارکرد شما به هشت ساعت رسیده است',
          body: '( در صورت اتمام شیفت کاری، ثبت خروج خود را فراموش نکنید)',
          sound: REMEMBER_SOUND,
          priority: Notifications.AndroidNotificationPriority.HIGH,
          data: { type: 'attendance_exit_reminder_8h' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: fireAt,
          ...(Platform.OS === 'android' ? { channelId: REMEMBER_CHANNEL_ID } : {}),
        },
      });
    } catch {}
  };

  const setExitReminderEnabled = async (value) => {
    const next = !!value;
    setExitReminder(next);
    await AsyncStorage.setItem('attendance_exit_reminder_8h', next ? '1' : '0');
    if (!next) {
      exitReminderAlertRef.current = false;
      await cancelExitReminder();
      return;
    }
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') {
        setExitReminder(false);
        await AsyncStorage.setItem('attendance_exit_reminder_8h', '0');
        Alert.alert('مجوز اعلان', 'برای فعال‌سازی یاداور ثبت خروج، اجازه ارسال اعلان را فعال کنید.');
        return;
      }
      if (open?.check_in) {
        const completedSec = Number(timerInfo?.completed_sec || 0);
        if (Number(timerInfo?.elapsed_sec || 0) >= 8 * 60 * 60) {
          exitReminderAlertRef.current = false;
          Alert.alert('ساعت کارکرد شما به هشت ساعت رسیده است', '( در صورت اتمام شیفت کاری، ثبت خروج خود را فراموش نکنید)');
        } else {
          await scheduleExitReminder(open.check_in, completedSec);
        }
      }
    } catch {}
  };

  // تایمر حضور: مجموع تمام بازه‌های حضور امروز + بازهٔ باز فعلی.
  // خروج زودهنگام تایمر را صفر نمی‌کند؛ ورود بعدی ادامهٔ مجموع قبلی است.
  useEffect(() => {
    if (!screenActive)return;
    if (open && open.check_in) {
      const start = tehranTimeToEpochMs(open.check_in);
      if (start == null) { setElapsed(Number(timerInfo?.elapsed_sec || 0)); return; }
      const completedSec = Math.max(0, Number(timerInfo?.completed_sec || 0));
      const tick = () => setElapsed(Math.max(0, completedSec + Math.floor((Date.now() - start) / 1000)));
      tick();
      timerRef.current = setInterval(tick, 1000);
      return () => clearInterval(timerRef.current);
    } else {
      setElapsed(0);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  }, [screenActive,open, timerInfo?.completed_sec]);


  useEffect(() => {
    if (open?.check_in && exitReminder) {
      scheduleExitReminder(open.check_in, Number(timerInfo?.completed_sec || 0));
    } else cancelExitReminder();
  }, [open?.id, open?.check_in, exitReminder, timerInfo?.completed_sec]);

  // هشدار داخل برنامه نیز دقیقاً در رسیدن تایمر به ۸ ساعت نمایش داده می‌شود.
  useEffect(() => {
    if (!open || !exitReminder) {
      exitReminderAlertRef.current = false;
      return;
    }
    if (elapsed >= 8 * 3600 && !exitReminderAlertRef.current) {
      exitReminderAlertRef.current = true;
      Alert.alert('ساعت کارکرد شما به هشت ساعت رسیده است', '( در صورت اتمام شیفت کاری، ثبت خروج خود را فراموش نکنید)');

    }
  }, [elapsed, open?.id, exitReminder]);

  // همگام‌سازی دوره‌ای تایمر با سرور؛ محاسبهٔ لحظه‌ای روی گوشی انجام می‌شود اما مرجع زمان سرور است.
  useEffect(() => {
    if (timerSyncRef.current) clearInterval(timerSyncRef.current);
    if (!screenActive||!open) { surplusAlertShownRef.current = false; return; }
    let active=true,pending=false;
    const syncTimer = async () => {
      if(!active||pending)return;
      pending=true;
      try {
        const syncEpoch=attendanceStateEpochRef.current;
        const r = await request('/my/work-timer',{noStore:true});
        if(!active||syncEpoch!==attendanceStateEpochRef.current)return;
        if (r) {
          setTimerInfo(r);
          if (r.auto_closed) {
            await persistLocalOpen(null);
            setOpen(null);
            setElapsed(0);
            surplusAlertShownRef.current = false;
            Alert.alert('ثبت حضور بسته شد', 'برای این حضور بیش از ۱۴ ساعت خروج ثبت نشده بود؛ جلسه کاری به‌صورت خودکار بسته شد و اکنون امکان ثبت حضور جدید دارید.');
          }
        }
      } catch {} finally {pending=false;}
    };
    timerSyncRef.current = setInterval(syncTimer, Math.max(30, +(timerInfo?.next_sync_sec || 60)) * 1000);
    return () => { active=false; if (timerSyncRef.current) clearInterval(timerSyncRef.current); };
  }, [screenActive,open?.id, timerInfo?.next_sync_sec]);

  const line = useMemo(()=>cfg?.lines?.find(l=>l.id===lineId),[cfg?.lines,lineId]);
  // اگر روش فعلی برای خط انتخابی مجاز نباشد، به اولین روش مجاز سوییچ کن
  useEffect(() => {
    if (!line) return;
    const configured = Array.isArray(line.checkin_methods) ? line.checkin_methods : [];
    const allowed = configured.filter((k) => !['qr', 'nfc', 'rfid', 'bt', 'bluetooth'].includes(String(k).toLowerCase()));
    if (['qr', 'nfc', 'rfid', 'bt', 'bluetooth'].includes(String(method).toLowerCase())) setMethod(allowed[0] || 'gps');
    else if (allowed.length && !allowed.includes(method)) setMethod(allowed[0] || 'gps');
  }, [lineId]);
  // فاصلهٔ این بخش فقط وضعیت جغرافیایی محدوده را نشان می‌دهد؛ منع مجوز ثبت حضور در محدودهٔ خط، جداگانه از پاسخ ثبت حضور اعلام می‌شود.
  // نزدیک‌ترین فاصله تا محدودهٔ خط انتخاب‌شده
  const toleranceM = appCfg?.checkin_error_radius_m || 0;
  const distance=useMemo(()=>{
    const fences=open?(cfg?.lines||[]).flatMap(l=>l.geofences||[]):(line?.geofences||[]);
    if(!pos||!fences.length)return null;
    return fences.reduce((nearest,g)=>Math.min(nearest,distanceToFence(pos.lat,pos.lng,g)),Infinity);
  },[pos,!!open,cfg?.lines,line?.geofences]);
  const inArea = distance != null && distance <= toleranceM;

  const fmtTime = (s) => {
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
    const p = (n) => String(n).padStart(2, '0');
    return faNum(`${p(h)}:${p(m)}:${p(ss)}`);
  };

  const fmtHM = (minutes) => {
    const m = Math.max(0, Math.floor(+minutes || 0));
    return `${faNum(String(Math.floor(m / 60)).padStart(2, '0'))}:${faNum(String(m % 60).padStart(2, '0'))}`;
  };
  const liveTimer = (() => {
    if (!open || !timerInfo) return null;
    const unassigned = timerInfo.phase === 'unassigned';
    const expected = unassigned ? 0 : Math.max(0, +(timerInfo.expected_min ?? 0));
    const cap = unassigned ? 0 : Math.max(0, +(timerInfo.ot_cap_min ?? 0));
    const elapsedMin = Math.max(0, Math.floor(elapsed / 60));
    const remaining = Math.max(0, expected - elapsedMin);
    const overtime = unassigned ? 0 : Math.max(0, Math.min(Math.max(0, elapsedMin - expected), cap));
    const surplus = unassigned ? 0 : Math.max(0, elapsedMin - expected - cap);
    const phase = unassigned ? 'unassigned' : remaining > 0 ? 'duty' : (overtime < cap ? 'overtime' : 'surplus');
    return { expected, cap, elapsedMin, remaining, overtime, surplus, phase };
  })();
  useEffect(() => {
    if (liveTimer?.phase === 'surplus' && !surplusAlertShownRef.current) {
      surplusAlertShownRef.current = true;
      Alert.alert('سقف اضافه‌کار', 'سقف اضافه‌کار روزانه شما پر شده است؛ لطفاً ثبت خروج را انجام دهید.');
    }
    if (liveTimer?.phase !== 'surplus') surplusAlertShownRef.current = false;
  }, [liveTimer?.phase]);

  // اعتبارسنجی محلی محدوده؛ در حالت آفلاین نباید برای تصمیم ورود/خروج به سرور وابسته باشیم.
  const getLocalAuthorizedLine = (latitude, longitude) => {
    if (latitude == null || longitude == null || !cfg?.lines?.length) return null;
    const tolerance = Number(appCfg?.checkin_error_radius_m || 0);
    let best = null;
    for (const l of cfg.lines) {
      const fences = Array.isArray(l.geofences) ? l.geofences : [];
      for (const g of fences) {
        const d = distanceToFence(latitude, longitude, g);
        if (!isFinite(d)) continue;
        if (!best || d < best.distance) best = { line: l, distance: d };
      }
    }
    return best && best.distance <= tolerance ? best : null;
  };

  const getPositionForAttendance = async () => {
    // A network/GSM map fix is useful for display, but is not GPS proof for attendance.
    const permitted = await Location.getForegroundPermissionsAsync().catch(() => null);
    if (!permitted?.granted) {
      const updated = permitted?.canAskAgain
        ? await Location.requestForegroundPermissionsAsync().catch(() => null)
        : null;
      if (!updated?.granted) throw new Error('مجوز موقعیت مکانی خطیار فعال نیست. از تنظیمات گوشی دسترسی موقعیت دقیق را فعال کنید.');
    }
    const enabled = await Location.hasServicesEnabledAsync().catch(() => false);
    if (!enabled) throw new Error('سرویس موقعیت مکانی گوشی خاموش است. آن را روشن کنید و دوباره تلاش کنید.');
    const valid = (p) => p?.lat != null && p?.lng != null
      && Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng))
      && Number.isFinite(Number(p.acc)) && Number(p.acc) <= 100
      && !p.viaGsm && Number.isFinite(Number(p.ts))
      && Date.now() - Number(p.ts) >= -5000 && Date.now() - Number(p.ts) <= 30000;
    // Reuse a fresh, accurate fix already shown on the map.
    if (valid(pos)) return pos;
    let p = await getAccuratePosition({ samples: 2, timeoutMs: 7000, desiredAccuracy: 20, maxAccuracy: 100 }).catch(() => null);
    // On devices with a slow first fix, try the platform's recent accurate GPS fix.
    if (!p?.coords) {
      p = await Location.getLastKnownPositionAsync({ maxAge: 30000, requiredAccuracy: 100 }).catch(() => null);
    }
    if (!p?.coords || !Number.isFinite(Number(p.timestamp))
      || Date.now() - Number(p.timestamp) > 30000
      || (p.coords.accuracy ?? Infinity) > 100) {
      throw new Error('موقعیت دقیق GPS دریافت نشد. در فضای باز چند لحظه صبر کنید و موقعیت را به‌روزرسانی کنید.');
    }
    const next = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, ts: p.timestamp, viaGsm: false };
    if (!valid(next)) throw new Error('موقعیت GPS معتبر یا به‌روز نیست. موقعیت را تازه‌سازی و دوباره تلاش کنید.');
    setPos(next);
    return next;
  };

  async function doCheckin(proof) {
    const release=acquireAttendanceAction(user?.id);if(!release)return;
    // هر ورود جدید نسل وضعیت را عوض می‌کند تا load قبلی نتواند جلسهٔ جدید را overwrite کند.
    attendanceStateEpochRef.current += 1;
    setBusy(true);
    try {
      // قبل از ورود جدید، صف خروج آفلاین را تخلیه و وضعیت جلسه را از سرور تازه می‌کنیم.
      // اگر خروج روی گوشی ثبت شده ولی هنوز همگام نشده باشد، ورود جدید نباید قبل از
      // ارسال خروج به سرور اجرا شود.
      let attendanceOnline=false;
      try {const state=await NetInfo.fetch();attendanceOnline=state?.isConnected===true&&state?.isInternetReachable!==false;}catch{}
      if(attendanceOnline)try { if(await hasPendingAttendanceCheckout(user?.id)||await hasPendingAttendanceCheckin(user?.id))await flushQueuedRequests({force:true,paths:['/my/checkin','/my/checkout']}); } catch {}
      const outstanding=await refreshAttendanceQueue();
      if(!outstanding||outstanding.count){navigation.navigate('SendQueue');return;}
      if(openRef.current||(!attendanceOnline&&await readLocalOpen())){Alert.alert('جلسه باز','ابتدا خروج حضور جاری را ثبت کنید.');return;}
      const previousQueuedOpen=retainQueuedOpen(await readLocalOpen(),await hasPendingAttendanceCheckin(user?.id),user?.id);
      if(previousQueuedOpen){setOpen(previousQueuedOpen);throw new Error('ورود قبلی در صف ارسال است؛ نیازی به ثبت ورود مجدد نیست.');}
      try {
        // A historical checkout awaiting reconciliation must not lock the user
        // out forever when the server confirms there is no current open session.
        const historicalCheckoutPending=attendanceOnline && await hasPendingAttendanceCheckout(user?.id);
        const freshCfg = attendanceOnline ? await request('/my/checkin-config', { noStore: true, timeoutMs: 8000 }) : null;
        if (attendanceOnline && freshCfg && Object.prototype.hasOwnProperty.call(freshCfg, 'open')) {
          const serverOpen = freshCfg.open || null;
          if (serverOpen) {
            await persistLocalOpen(serverOpen);
            setOpen(serverOpen);
            throw new Error('جلسهٔ ورودِ باز برای شما وجود دارد؛ ابتدا خروج همان جلسه را ثبت کنید.');
          }
          await persistLocalOpen(null);
          setOpen(null);
          // Keep historical queued checkout intact for manual reconciliation;
          // the backend will independently validate no active attendance exists.
          if(historicalCheckoutPending) invalidateCachedValue('/my/work-timer').catch(()=>{});
        } else if (attendanceOnline) {
          throw new Error('وضعیت جلسه حضور از سرور دریافت نشد؛ پیش از ورود مجدد وضعیت را تازه‌سازی کنید.');
        }
      } catch (e) {
        const message=String(e?.message||'');
        if (message.includes('جلسهٔ ورودِ باز') || message.includes('وضعیت جلسه حضور از سرور')) throw e;
        // A mobile network can report "online" while the host is unreachable.
        // Retain offline check-in in that specific transient case, but never
        // bypass a 401/403/422 validation response or a pending checkout.
        const status=Number(e?.status||0);
        const transient=status===408||status===429||status>=500&&status<600||
          /اتصال به سرور|ارتباط با سرور|زمان انتظار|Network request failed|Failed to fetch/.test(message);
        if(attendanceOnline){
          if(!transient||await hasPendingAttendanceCheckout(user?.id))
            throw new Error('وضعیت جلسه باز از سرور تأیید نشد. ابتدا اتصال یا خروج قبلی را بررسی و صفحه را تازه‌سازی کنید.');
          attendanceOnline=false; // allow the existing durable UUID queue path
        }
      }
      if (appCfg?.gps_work_required && !isSecurityExempt()) {
        let gpsEnabled = true;
        try { gpsEnabled = await Location.hasServicesEnabledAsync(); } catch {}
        if (!gpsEnabled) throw new Error('برای ثبت حضور، GPS باید روشن باشد.');
      }
      let localLine = null;
      let body = null;
      if (method === 'wifi') {
        // Wi-Fi attendance uses nearby scan results and cached assigned BSSIDs, not GPS/geofences.
        const match = await scanNearbyWifi({ quiet: true });
        if (!match?.line_id) throw new Error('خط متناظر با شبکه Wi-Fi مجاز مشخص نشد.');
        localLine = { line: match.line };
        body = { method, line_id: Number(match.line_id), proof: match.bssid };
      } else {
        const current = await getPositionForAttendance();
        if (current?.lat == null || current?.lng == null) throw new Error('موقعیت دستگاه در دسترس نیست؛ برای این روش ثبت حضور GPS را روشن کنید.');
        localLine = getLocalAuthorizedLine(current.lat, current.lng);
        if (!localLine) throw new Error('شما در محدوده هیچ‌یک از خطوط مجاز خود قرار ندارید؛ ثبت حضور انجام نشد.');
        body = { method, lat: current.lat, lng: current.lng, accuracy: current.acc || undefined, line_id: Number(localLine.line.id) };
        if (method !== 'gps') body.proof = proof != null ? proof : proofVal;
      }
      body.client_time = new Date().toISOString();
      body.client_uuid = 'checkin_' + Date.now() + '_' + Math.random().toString(36).slice(2,8);
      let r;
      try {
        r = await postOrQueue('/my/checkin', body, 'checkin');
      } catch (firstError) {
        const msg=String(firstError?.message||'');
        if(method==='gps' && (msg.includes('محدوده') || msg.includes('موقعیت'))){
          const fresh=await getAccuratePosition({ samples: 6, timeoutMs: 15000, desiredAccuracy: 12 });
          if(fresh){
            body.lat=fresh.coords.latitude; body.lng=fresh.coords.longitude; body.accuracy=fresh.coords.accuracy;
            body.client_uuid='checkin_retry_'+Date.now()+'_'+Math.random().toString(36).slice(2,8);
            r=await postOrQueue('/my/checkin',body,'checkin');
          } else throw firstError;
        } else throw firstError;
      }
      if(!r?.queued&&(!r?.ok||!Number.isSafeInteger(Number(r?.id))||Number(r.id)<=0))throw new Error('تأیید ثبت ورود از سرور دریافت نشد؛ وضعیت حضور را به‌روزرسانی کنید.');
      publishPunch(user?.id,'/my/checkin',r,body.client_uuid);
      if (r.queued) {
        await refreshAttendanceQueue();
        const localWorked = await readLocalWorked();
        const todayKey = String(body.client_time || '').slice(0,10);
        const completedSec = localWorked?.gdate === todayKey
          ? Math.max(0, Number(localWorked?.worked_sec || 0))
          : 0;
        const localOpen = { id: `local_${Date.now()}`, line_id: Number(localLine.line.id), check_in: body.client_time, check_out: null, method,client_uuid:body.client_uuid };
        // A load started while the check-in request was in flight must not replace
        // this newly-created local session with its older server snapshot.
        attendanceStateEpochRef.current += 1;
        openRef.current=localOpen;setOpen(localOpen);
        await persistLocalOpen(localOpen);
        publishAttendanceChange();
        setTimerInfo({ completed_sec: completedSec, elapsed_sec: completedSec });
        setElapsed(completedSec);
        await scheduleExitReminder(localOpen.check_in, completedSec);
      } else {
        const confirmedOpen = r.open || { id: r.id, line_id: Number(r.line_id || localLine.line.id), check_in: r.check_in || body.client_time, check_out: null, method };
        // Update the UI as soon as check-in is accepted; do not wait for work-timer.
        // This also invalidates any load whose response was captured before the write.
        attendanceStateEpochRef.current += 1;
        await invalidateCachedValue('/my/checkin-config');
        await invalidateCachedValue('/my/work-timer');
        openRef.current=confirmedOpen;setOpen(confirmedOpen);
        await persistLocalOpen(confirmedOpen);
        publishAttendanceChange();

      }
      // A local schedule is created at check-in, even when the attendance write is queued.
      // Keep the accepted attendance UI responsive: shift/policy fetch and
      // local notification scheduling may take seconds and must not block it.
      Promise.resolve().then(async()=>{
        const uid=Number(user?.id||0);
        const policy=await currentPresencePolicy(uid,request);
        if(!policy?.enabled||!policy?.random_enabled||policy?.assigned===false)return;
        // The existing shift API is read-only. Cache its duty segments for
        // device-side scheduling; the server creates no random challenges.
        const shiftKey='/my/shift-schedule?scope=current-month';
        if(!(await cachedValue(shiftKey)))await request(shiftKey,{timeoutMs:8000}).catch(()=>null);
        const local=await localAttendanceSession(uid);
        if(local){if(policy.smart_enabled&&supportsSmartPresence())await syncSmartPresence(uid,policy);else await ensureLocalRandomSchedule(uid,local,policy.window_minutes,policy.checks_per_shift);}
      }).catch(error=>console.warn('presence local schedule:',error?.message||error));
      if (appCfg?.gps_work_required && !isSecurityExempt()) {
        Alert.alert(
          'الزام GPS و شیفت کاری',
          'حضور شما ملزم به روشن بودن GPS و شیفت کاری میباشد و نرم افزار هر سی دقیقه یکبار وضعیت GPS شما را بررسی مینماید و در صورتی که GPS شما خاموش باشد زمان کارکرد برای شما محاسبه نمیشود.'
        );
      } else {
        Alert.alert(r.queued ? 'آفلاین' : 'ثبت شد', r.queued ? 'ورود ذخیره شد و بعد از اتصال ارسال می‌شود.' : 'ورود شما ثبت شد.');
      }
      setProofVal('');
      if(r.queued){navigation.navigate('SendQueue');return;}
      if (!r.queued) {
        // پس از ورود مجدد، تایمر نباید از صفر یا از موظفی کامل روز شروع شود.
        // work-timer مجموع تمام جلسات بسته‌شده امروز + جلسه باز فعلی را برمی‌گرداند.
        // پاسخ آن را بلافاصله مرجع تایمر قرار می‌دهیم تا کش/جلسه جدید مقدار قبلی را
        // از بین نبرد.
        try {
          const wt = await request('/my/work-timer', { noStore: true, timeoutMs: 8000 });
          if (wt) {
            setTimerInfo(wt);
            const previousCompleted = Math.max(0, Number(wt.completed_sec || 0));
            const currentOpen = r.open || wt.open || {
              id: r.id,
              line_id: Number(r.line_id || localLine.line.id),
              check_in: r.check_in || body.client_time,
              check_out: null,
              method
            };
            await persistLocalOpen(currentOpen);
            setOpen(currentOpen);
            const currentStart = tehranTimeToEpochMs(currentOpen.check_in);
            const live = currentStart != null
              ? Math.max(0, Math.floor((Date.now() - currentStart) / 1000))
              : Math.max(0, Number(wt.open_elapsed_sec || 0));
            setElapsed(previousCompleted + live);
            await persistLocalWorked({
              gdate: String(currentOpen.check_in || body.client_time || '').slice(0,10),
              worked_sec: Math.max(0, Number(wt.elapsed_sec || 0)),
              expected_min: Math.max(0, Number(wt.expected_min || 453)),
              ot_cap_min: Math.max(0, Number(wt.ot_cap_min || 27)),
              completed_sec: previousCompleted
            });
          }
        } catch {
          await load();
        }
      }
    } catch (e) {
      if (e?.wifiSettingsAction) showWifiPrerequisiteAlert(e);
      else Alert.alert('خطا', e.message || 'ثبت ورود ناموفق');
    }
    finally { release();setBusy(false); }
  }
  async function doCheckout({allowQueuedEntry=false}={}) {
    const release=acquireAttendanceAction(user?.id);if(!release)return;
    setBusy(true);
    // The queue is ordered; avoid a forced network upload during true offline use.
    if(!allowQueuedEntry&&open?.provisional){
      try{
        const state=await NetInfo.fetch();
        if(state?.isInternetReachable===true)await flushQueuedRequests({force:true,paths:['/my/checkin','/my/checkout']});
      }catch{}
    }
    // خروج جاری نیز باید هر load قدیمی را بی‌اعتبار کند؛ مخصوصاً loadای که
    // بعد از خروج قبلی در پس‌زمینه باقی مانده و ممکن است open=null را دیر برگرداند.
    attendanceStateEpochRef.current += 1;
    setBusy(true);
    try {
      const outstanding=await refreshAttendanceQueue();
      const queuedEntry=allowQueuedEntry&&outstanding?.entry&&!outstanding?.exit&&open?.client_uuid===outstanding.entry.client_uuid;
      if(!outstanding||outstanding.count&&!queuedEntry){navigation.navigate('SendQueue');return;}
      if(!open)return;
      // موقعیت نمایش‌داده‌شده روی نقشه قبلاً توسط load() به‌روز شده است.
      // منتظر ماندن برای ۵ نمونه GPS و timeout دوازده‌ثانیه‌ای هنگام خروج باعث تأخیر محسوس می‌شد.
      // ابتدا همان موقعیت معتبر فعلی را ارسال می‌کنیم؛ فقط اگر موقعیت نداریم یک GPS کوتاه می‌گیریم.
      const current = await getPositionForAttendance();
      if (!current?.lat || !current?.lng) throw new Error('موقعیت دستگاه در دسترس نیست؛ برای ثبت خروج GPS را روشن کنید.');
      const localLine = getLocalAuthorizedLine(current.lat, current.lng);
      let checkoutOnline = true;
      try {
        const net = await NetInfo.fetch();
        checkoutOnline = net?.isConnected===true && net?.isInternetReachable!==false;
      } catch {}
      // در حالت آفلاین خروج را به‌خاطر عدم دسترسی لحظه‌ای به سرور یا
      // تغییر محدوده متوقف نکن؛ جلسهٔ باز از قبل روی گوشی معتبر است.
      // پس از اتصال، سرور موقعیت و جلسهٔ باز را دوباره اعتبارسنجی می‌کند.
      if (checkoutOnline && !localLine) {
        throw new Error('شما در محدوده هیچ‌یک از خطوط مجاز خود قرار ندارید؛ ثبت خروج انجام نشد.');
      }
      const lat = current.lat, lng = current.lng, accuracy = current.acc;
      const checkoutLineId = localLine?.line?.id || Number(open?.line_id || 0) || undefined;
      const checkoutClientTime = new Date().toISOString();
      // Bind the queued checkout to its original check-in. Never serialize a
      // provisional local UUID as a numeric server attendance identifier.
      const sessionId=Number(open?.id);
      const sessionUuid=String(open?.client_uuid||'');
      const checkoutBody = {
        lat, lng, accuracy,
        client_time: checkoutClientTime,
        ...(checkoutLineId ? { local_line_id: checkoutLineId } : {}),
        ...(Number.isSafeInteger(sessionId)&&sessionId>0 ? { attendance_id:sessionId } : {}),
        ...(!(Number.isSafeInteger(sessionId)&&sessionId>0) && sessionUuid && /^[A-Za-z0-9_-]{12,120}$/.test(sessionUuid) ? { checkin_client_uuid:sessionUuid } : {}),
        client_uuid: 'checkout_' + Date.now() + '_' + Math.random().toString(36).slice(2,8)
      };
      // A deliberate offline exit is valid even if the original entry is queued.
      // It must never overtake the entry on the network.
      let r;
      if(queuedEntry){await enqueueOfflineItem({path:'/my/checkout',method:'POST',body:checkoutBody,type:'checkout',client_uuid:checkoutBody.client_uuid});r={ok:true,queued:true};}
      else r=await postOrQueue('/my/checkout',checkoutBody,'checkout');

      if(!r?.queued&&!r?.ok&&!r?.auto_closed&&!r?.already_closed)throw new Error('رسید معتبر ثبت خروج دریافت نشد.');
      publishPunch(user?.id,'/my/checkout',r,checkoutBody.client_uuid);
      if(r?.queued)await refreshAttendanceQueue();
      // اگر سرور هنگام درخواست خروج، جلسهٔ قدیمی را به‌دلیل عبور از ۱۴ ساعت
      // خودکار بسته باشد، این یک موفقیت است و نباید به خطای «جلسه باز وجود ندارد»
      // تبدیل شود. همچنین زمان را با checkoutClientTime دوباره محاسبه نمی‌کنیم تا
      // کارکرد محلی از سقف ۱۴ ساعت عبور نکند.
      if (r?.auto_closed || r?.already_closed) {
        await markManualOrdinaryCheckout(user?.id,tehranTimeToEpochMs(r.check_out||r.auto_closed_at)||Date.now()).catch(()=>{});
        attendanceStateEpochRef.current += 1;
        setOpen(null);
        await persistLocalOpen(null);
        try { await clearLocalRandomSchedule(); } catch {}
        setElapsed(0);
        setTimerInfo(null);
        Alert.alert('ثبت حضور بسته شد', r?.already_closed ? 'این جلسه قبلاً بسته شده است. زمان ثبت‌شده حفظ شد و وضعیت حضور به‌روزرسانی گردید.' : 'جلسه حضور طبق تنظیمات سامانه به‌صورت خودکار بسته شده است. زمان ثبت‌شده در سرور حفظ شد.');
        load().catch(() => {});
        return;
      }

      // برای خروج آفلاین، زمان این بازه را به مجموع کارکرد روز اضافه کن تا
      // ورود بعدی حتی بدون اینترنت نیز تایمر را از زمان قبلی ادامه دهد.
      try {
        const previous = await readLocalWorked();
        const sessionDateKey = String(open?.check_in || '').slice(0,10);
        const previousCompletedSec = previous?.gdate === sessionDateKey
          ? Math.max(0, Number(previous?.completed_sec || 0))
          : 0;
        // برای خروج آفلاین فقط زمانِ جلسات بستهٔ قبلی پایه است؛
        // worked_sec شامل زمان جلسهٔ باز فعلی نیز هست و نباید دوباره به آن
        // اضافه شود.
        const baseSec = Math.max(
          0,
          Number(timerInfo?.completed_sec || 0),
          previousCompletedSec
        );
        const start = tehranTimeToEpochMs(open?.check_in);
        const end = tehranTimeToEpochMs(checkoutClientTime);
        const sessionSec = start != null && end != null ? Math.max(0, Math.floor((end - start) / 1000)) : 0;
        const workedSec = Math.max(0, baseSec + sessionSec);
        if (workedSec > 0) {
          await persistLocalWorked({
            gdate: String(open?.check_in || '').slice(0,10) || new Date().toISOString().slice(0,10),
            worked_sec: workedSec,
            expected_min: Math.max(0, Number(timerInfo?.expected_min || 453)),
            ot_cap_min: Math.max(0, Number(timerInfo?.ot_cap_min || 27)),
            completed_sec: workedSec,
          });
        }
      } catch {}
      await markManualOrdinaryCheckout(user?.id,tehranTimeToEpochMs(checkoutClientTime)||Date.now()).catch(()=>{});
      const lineText = r?.checkout_line_code ? ` در خط ${faNum(String(r.checkout_line_code))}` : '';
      Alert.alert(
        r.queued ? 'آفلاین' : 'ثبت شد',
        r.queued
          ? 'خروج ذخیره شد و بعد از اتصال، موقعیت شما در تمام خطوط مجاز بررسی و ثبت می‌شود.'
          : r?.already_closed
            ? 'جلسه حضور شما قبلاً بسته شده است. زمان ثبت‌شده حفظ شد و وضعیت حضور به‌روزرسانی گردید.'
            : `خروج شما${lineText} ثبت شد.`
      );
      // پاسخ موفق سرور کافی است؛ صفحه را بلافاصله از حالت «حضور باز» خارج کن.
      // بارگذاری مجدد وضعیت/موقعیت در پس‌زمینه انجام می‌شود تا دکمه خروج معطل GPS نشود.
      attendanceStateEpochRef.current += 1;
      await invalidateCachedValue('/my/checkin-config');
      setOpen(null);
      await persistLocalOpen(null);
      publishAttendanceChange();
      try { await clearLocalRandomSchedule(); } catch {}
      setElapsed(0);
      if (!r.queued) {
        // پاسخ آنلاین و سپس load() مرجع نهایی سرور برای مجموع کارکرد روز است.
      }
      setTimerInfo(null);
      if(r.queued){navigation.navigate('SendQueue');return;}
      load().catch(() => {});
    } catch (e) {
      const message=String(e?.message||'');
      const missingOrStaleSession=Number(e?.status)===409||
        /جلسه.*باز.*وجود ندارد|GPS|موقعیت مکانی|موقعیت دقیق/.test(message);
      if(missingOrStaleSession){
        try{
          const snapshot=await request('/my/checkin-config',{
            noStore:true,forceNetwork:true,queueIfOffline:false,timeoutMs:8000
          });
          // A positively confirmed closed session is a successful
          // reconciliation, even when its old checkout can no longer be
          // accepted. Never infer closure from a failed/empty HTTP response.
          if(snapshot&&Object.prototype.hasOwnProperty.call(snapshot,'open')&&
            !snapshot.open&&!await hasPendingAttendanceCheckin(user?.id)&&
            !await hasPendingAttendanceCheckout(user?.id)){
            attendanceStateEpochRef.current+=1;
            await persistLocalOpen(null);
            setOpen(null);
            await clearLocalRandomSchedule().catch(()=>{});
            setTimerInfo(null);
            setElapsed(0);
            Alert.alert('جلسه حضور بسته شده است',
              'سرور تأیید کرد که جلسه باز ندارید؛ وضعیت قدیمی گوشی پاک شد و ثبت خروج تکراری انجام نشد.');
            return;
          }
        }catch(_){}
      }
      Alert.alert('خطا',message||'ثبت خروج ناموفق');
    }
    finally { release();setBusy(false); }
  }

  // خواندن خودکار BSSID شبکهٔ WiFi متصل (نیازمند مجوز موقعیت و روشن‌بودن GPS در اندروید)
  async function startHandover() {
    const release=acquireAttendanceAction(user?.id);if(!release)return;
    setBusy(true);
    try {
      const r = await request('/my/shift-handover/start', { method: 'POST', body: { ttl_min: 5 },queueIfOffline:false,forceNetwork:true });
      const qr=String(r.qr||'SHIFT_HANDOVER:'+r.token);handoverQrHtml(qr);
      setHandover({...r,qr,createdAt:Date.now()});
      Alert.alert('تحویل شیفت', 'کد تحویل شیفت ساخته شد. تحویل‌گیرنده باید این کد/QR را اسکن کند.');
    } catch (e) { Alert.alert('خطا', e.message || 'ساخت کد تحویل شیفت ناموفق بود'); }
    finally { release();setBusy(false); }
  }
  async function acceptHandover(token) {
    if(handoverScanLock.current)return;
    const release=acquireAttendanceAction(user?.id);if(!release)return;
    handoverScanLock.current=true;setScanOpen(false);
    setBusy(true);
    try {
      let lat, lng;
      try { const p = await getAccuratePosition({ samples: 3, timeoutMs: 9000, desiredAccuracy: 20 }); if (p) { lat = p.coords.latitude; lng = p.coords.longitude; } } catch {}
      const result=await request('/my/shift-handover/accept', { method: 'POST', body: { token, lat, lng },queueIfOffline:false,forceNetwork:true });
      if(result?.ok!==true||!Number(result.checkin_id))throw new Error('نتیجه تحویل شیفت از سرور تأیید نشد.');
      if(result.session_closed){
        publishAttendanceChange();await load({refreshLocation:false,refreshCache:true});
        Alert.alert('تحویل قبلاً انجام شده','حضور مربوط به این کد قبلاً بسته شده است؛ ورود جدیدی ثبت نشد.');return;
      }
      const confirmed={id:Number(result.checkin_id),line_id:result.line_id,check_in:result.check_in,check_out:null};
      openRef.current=confirmed;setOpen(confirmed);await persistLocalOpen(confirmed);
      await Promise.all([invalidateCachedValue('/my/checkin-config'),invalidateCachedValue('/my/work-timer')]);
      publishAttendanceChange();
      Alert.alert('ثبت شد', 'تحویل شیفت انجام شد؛ برای نفر قبلی خروج و برای شما ورود ثبت شد.');
      setScanOpen(false); await load();
    } catch (e) { Alert.alert('خطا', e.message || 'تحویل شیفت ناموفق بود'); }
    finally { release();handoverScanLock.current=false;setBusy(false); }
  }

  // وقتی اسلایدر کامل کشیده شد
  const actionMode=attendanceActionMode(attendanceQueue,open);
  const onSlideComplete = () => {
    if(busy||!queueStateRef.current)return;
    if(queueStateRef.current.count){navigation.navigate('SendQueue');return;}
    if (open) { doCheckout(); return; }
    if (method === 'wifi') { doCheckin(); return; }
    if (method === 'gps') {
      // تصمیم نهایی با سرور است. سرور همهٔ خطوط تعریف‌شده برای کاربر را بررسی می‌کند و اگر کاربر داخل هرکدام باشد همان خط را ثبت می‌کند.
      doCheckin();
    } else {
      if (!proofVal.trim()) { Alert.alert('توجه', 'مقدار شناسه را وارد کنید یا با دکمهٔ خواندن خودکار/اسکن دریافت کنید.'); return; }
      doCheckin(proofVal.trim());
    }
  };

  const handoverSource=useMemo(()=>handover?{html:handoverQrHtml(handover.qr)}:null,[handover]);
  const mapLine=useMemo(()=>({geofences:(cfg?.lines||[]).flatMap(l=>l.geofences||[])}),[cfg?.lines]);
  const mapGeometryKey=useMemo(()=>JSON.stringify(normalizeMapFences(mapLine)),[mapLine]);
  // Keep the document mounted across GPS, timer, connectivity and geometry changes.
  // Bootstrap once at the first authorized fence; later geometry syncs in place.
  const mapSource=useMemo(()=>({html:buildMapHtml(mapLine,pos,appCfg,mapRuntime)}),[user?.id,mapRuntime.provider,appCfg.neshan_api_key,mapBootstrapKey]);
  mapLive.current={pos,tiles:mapRuntime.tiles,geometry:mapGeometryKey,offline:mapRuntime.offline};
  const syncMap=()=>{
    if(!screenActive||!mapReady.current)return;
    const live=mapLive.current,previous=mapSynced.current;
    const js=[];
    if(!previous||previous.geometry!==live.geometry)js.push('window.khSetFences&&window.khSetFences('+live.geometry+');');
    if(!previous||previous.tiles!==live.tiles)js.push('var tiles='+JSON.stringify(live.tiles||{})+';Object.keys(tiles).forEach(function(key){window.khApplyTile&&window.khApplyTile(key,tiles[key]);});');
    if(!previous||previous.offline!==live.offline)js.push('window.khSetOffline&&window.khSetOffline('+JSON.stringify(live.offline)+');');
    if(!previous||previous.pos!==live.pos)js.push('window.khSetPosition&&window.khSetPosition('+JSON.stringify(live.pos)+');');
    if(js.length&&mapWebRef.current){mapWebRef.current.injectJavaScript('(function(){'+js.join('')+'})();true;');mapSynced.current=live;}
  };
  useEffect(()=>{syncMap();},[screenActive,pos,mapRuntime.tiles,mapRuntime.offline,mapGeometryKey,mapSource]);

  if (loading) return <View style={s.center}><ActivityIndicator color={C.brand} /></View>;
  if (loadError && !cfg) return <View style={s.center}>
    <Text style={{ color: '#b04a42', fontFamily: FONT.bold, textAlign: 'center', marginBottom: 14, paddingHorizontal: 20 }}>{loadError}</Text>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="تلاش دوباره برای دریافت اطلاعات حضور" onPress={() => { setLoading(true); load(); }} style={{ backgroundColor: C.brand, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 28 }}>
      <Text style={{ color: '#fff', fontFamily: FONT.bold }}>تلاش مجدد</Text>
    </TouchableOpacity>
  </View>;
  if (!cfg?.lines?.length) return <View style={s.center}><Text style={s.muted}>خط مجازی برای شما تعریف نشده است.</Text></View>;

  // هنگام حضور باز، نقشه محدوده تمام خطوط مجاز را نشان می‌دهد؛ بنابراین خروج در خطی غیر از خط ورود نیز قابل مشاهده و کنترل است.

  const onMapTileMessage=async event=>{
    try{
      const data=JSON.parse(event.nativeEvent.data||'{}');
      if(data?.kind!=='kh_map_tile'||mapRuntime.provider!=='osm')return;
      const {z,x,y}=data;
      if(![z,x,y].every(Number.isInteger)||z<0||z>19||x<0||y<0||x>=2**z||y>=2**z)return;
      const key=z+'_'+x+'_'+y;
      const epoch=mapEpoch.current;
      const tile=await resolveVisibleOsmTile(z,x,y,{offline:mapRuntime.offline});
      if(epoch!==mapEpoch.current)return;
      mapWebRef.current?.injectJavaScript('window.khApplyTile&&window.khApplyTile('+JSON.stringify(key)+','+JSON.stringify(tile)+');true;');
    }catch{}
  };
  const availableMethods = [['gps', 'GPS', 'crosshairs-gps'], ['wifi', 'Wi-Fi', 'wifi']].filter(([key]) => {
    if (key === 'wifi') return (cfg?.lines || []).some((item) => {
      const allowed = Array.isArray(item.checkin_methods) ? item.checkin_methods.filter((x) => !['qr','nfc','rfid','bt','bluetooth'].includes(String(x).toLowerCase())) : [];
      return (!allowed.length || allowed.includes('wifi')) && (item.idents || []).some((ident) => String(ident.kind || '').toLowerCase() === 'wifi' && normalizeBssid(ident.value));
    });
    const allowed = Array.isArray(line?.checkin_methods) ? line.checkin_methods.filter((x) => !['qr','nfc','rfid','bt','bluetooth'].includes(String(x).toLowerCase())) : [];
    return !line || !allowed.length || allowed.includes('gps');
  });

  return (
    <ScrollView persistentScrollbar={true} style={{ backgroundColor: C.paper }} contentContainerStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 20 }}>
      {loadError && cfg && <View style={{ backgroundColor: '#fff4d7', borderRadius: 10, padding: 10, marginBottom: 10, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: '#8a6100', fontFamily: FONT.regular, fontSize: 12, flex: 1 }}>آخرین تازه‌سازی وضعیت ناموفق بود؛ اطلاعات نمایش‌داده‌شده ممکن است قدیمی باشد.</Text>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="دریافت دوباره وضعیت حضور" onPress={() => load()} style={{ marginRight: 8, minHeight: 48, justifyContent: 'center' }}><Text style={{ color: C.brand, fontFamily: FONT.bold, fontSize: 12 }}>تلاش مجدد</Text></TouchableOpacity>
      </View>}
      {/* نقشه */}
      <View style={[s.mapBox,s.mapFullScreen,{height:viewportHeight > 0 ? viewportHeight : 420}]}>
        <WebView ref={mapWebRef} cacheEnabled={true} cacheMode="LOAD_DEFAULT" onMessage={onMapTileMessage} originWhitelist={['*', 'file://']} source={mapSource}
          onLoadStart={()=>{mapReady.current=false;mapLoadFailed.current=false;mapSynced.current=null;mapEpoch.current++;}}
          onLoadEnd={()=>{if(!mapLoadFailed.current){mapReady.current=true;syncMap();}}}
          style={{ flex: 1 }} scrollEnabled={false}
          javaScriptEnabled domStorageEnabled mixedContentMode="always"
          setSupportMultipleWindows={false}
          allowFileAccess allowUniversalAccessFromFileURLs allowFileAccessFromFileURLs
          onError={()=>{mapLoadFailed.current=true;mapReady.current=false;mapEpoch.current++;}} />
        <View pointerEvents="box-none" style={s.mapOverlayTop}>
          <View pointerEvents="box-none" style={s.mapInfoColumn}>
          <View style={s.mapLineGlass}><MaterialCommunityIcons name="bus-marker" size={18} color={C.brand}/><Text numberOfLines={1} style={s.mapLineGlassText}>{open ? `خط ورود: ${faNum(String(cfg?.lines?.find(l=>Number(l.id)===Number(open.line_id))?.code||open.line_id||'نامشخص'))}` : line ? `خط ${faNum(line.code||line.id)}` : 'در حال تشخیص خط...'}</Text>{open?<MaterialCommunityIcons name="check-circle" size={18} color={C.ok}/>:null}</View>
          <View style={s.mapGlassStatus}>
            <MaterialCommunityIcons name={method==='wifi'&&!open ? (wifiMatch?'wifi-check':'wifi-strength-alert-outline') : inArea?'check-circle-outline':'map-marker-radius-outline'} size={21} color={method==='wifi'&&!open ? (wifiMatch?C.ok:C.brand) : inArea?C.ok:C.danger}/>
            <Text style={s.mapStatusText}>
              {method==='wifi'&&!open ? (wifiMatch ? `وای‌فای مجاز · خط ${faNum(String(wifiMatch.line?.code || wifiMatch.line_id))}` : (wifiScanStatus || 'در انتظار شناسایی وای‌فای مجاز')) : distance == null ? 'موقعیت یا محدوده در دسترس نیست' : inArea ? 'شما داخل محدوده مجاز ایستگاه هستید' : `فاصله تا نزدیک‌ترین خط: ${faNum(Math.round(distance))} متر`}
            </Text>
          </View>
          </View>
          {open && <View style={s.mapTimerGlass}>
            <View style={s.mapTimerHead}>
              <MaterialCommunityIcons name="timer-outline" size={21} color={C.brand}/>
              <View style={s.mapTimerTimeWrap}><Text style={s.mapTimerCaption}>مدت حضور</Text><Text style={s.mapTimerValue}>{faNum(fmtTime(elapsed))}</Text></View>
            </View>
            <View style={s.mapTimerDivider}/>
            <View style={s.mapTimerDetails}>
              <MaterialCommunityIcons name={liveTimer?.phase==='duty'?'clock-alert-outline':liveTimer?.phase==='overtime'?'clock-plus-outline':liveTimer?.phase==='surplus'?'alert-circle-outline':'calendar-clock'} size={19} color={liveTimer?.phase==='surplus'?C.danger:C.brand}/>
              <Text style={[s.mapTimerDuty,liveTimer?.phase==='surplus'&&{color:C.danger}]}>
                {!liveTimer?'در حال دریافت اطلاعات کارکرد…':liveTimer.phase==='unassigned'?'شیفت فعالی تخصیص داده نشده است':liveTimer.phase==='duty'?`باقی‌مانده موظفی: ${fmtHM(liveTimer.remaining)}`:liveTimer.phase==='overtime'?`اضافه‌کار مجاز: ${faNum(liveTimer.overtime)} از ${faNum(liveTimer.cap)} دقیقه`:`مازاد حضور: ${faNum(liveTimer.surplus)} دقیقه · سقف اضافه‌کار تکمیل`}
              </Text>
            </View>
            {open?.provisional
              ? <Text style={[s.mapTimerSource,{color:'#a16207'}]}>حضور موقت بر اساس درخواست تردد دستی؛ در صورت رد مسئول از کارکرد حذف می‌شود.</Text>
              : <Text style={s.mapTimerSource}>محاسبه کارکرد براساس اطلاعات سرور</Text>}
          </View>}
        </View>
        <View pointerEvents="box-none" style={s.mapOverlayBottom}>
          <View style={s.mapToolsRow}>
          <View accessibilityRole="radiogroup" style={s.mapMethodGroup}>
            {availableMethods.map(([key,label,icon]) => <TouchableOpacity key={key} accessibilityRole="radio" accessibilityLabel={`ثبت حضور با ${label}`} accessibilityState={{checked:method===key}} style={[s.mapMethodButton,method===key&&s.mapMethodActive]} onPress={() => {setMethod(key);if(key==='wifi')scanNearbyWifi().catch(()=>{});}}>
              <MaterialCommunityIcons name={icon} size={19} color={method===key?'#fff':C.brand}/>
              <Text style={[s.mapMethodLabel,method===key&&{color:'#fff'}]}>{label}</Text>
            </TouchableOpacity>)}
          </View>
          <TouchableOpacity accessibilityRole="checkbox" accessibilityLabel="یادآور خروج پس از هشت ساعت" accessibilityState={{checked:!!exitReminder}} onPress={()=>setExitReminderEnabled(!exitReminder)} style={[s.mapToolButton,exitReminder&&s.mapToolSelected]}><MaterialCommunityIcons name={exitReminder?'clock-check-outline':'clock-outline'} size={20} color={C.brand}/><Text style={s.mapToolLabel}>یادآور</Text></TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={open?'تحویل شیفت با QR':'اسکن کد تحویل شیفت'} disabled={busy||actionMode==='send'||actionMode==='loading'} onPress={open?startHandover:()=>{if(!perm?.granted)requestPerm().then(r=>{if(r.granted)setScanOpen(true);});else setScanOpen(true);}} style={s.mapToolButton}><MaterialCommunityIcons name="qrcode-scan" size={20} color={C.brand}/><Text style={s.mapToolLabel}>تحویل</Text></TouchableOpacity>
          </View>
          <View style={s.mapSliderGlass}>
            <View style={s.mapSliderHeading}><MaterialCommunityIcons name={actionMode==='send'?'cloud-upload-outline':open?'logout':'login'} size={18} color={actionMode==='send'?'#a16207':open?C.danger:C.brand}/><Text style={s.mapSliderTitle}>{actionMode==='send'?'در انتظار ارسال':open?'ثبت خروج':'ثبت ورود'}</Text></View>
            {actionMode==='send'?<><Text style={{fontFamily:FONT.regular,color:'#8a6100',textAlign:'center',marginBottom:8}}> {attendanceQueue?.exit?'خروج':'ورود'} در گوشی ذخیره شده است. تا دریافت رسید سرور، درخواست تکراری ثبت نکنید.</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel="ارسال درخواست حضور ذخیره شده" disabled={busy} onPress={()=>navigation.navigate('SendQueue')} style={{minHeight:50,borderRadius:14,backgroundColor:'#a16207',alignItems:'center',justifyContent:'center'}}><Text style={{fontFamily:FONT.bold,color:'#fff',fontSize:16}}>ارسال</Text></TouchableOpacity>{attendanceQueue?.entry&&!attendanceQueue?.exit&&open?.client_uuid===attendanceQueue.entry.client_uuid?<TouchableOpacity disabled={busy} accessibilityRole="button" onPress={()=>Alert.alert('ثبت خروج آفلاین','درخواست خروج پس از ارسال ورود قبلی ثبت می‌شود.',[{text:'انصراف',style:'cancel'},{text:'ثبت خروج',onPress:()=>doCheckout({allowQueuedEntry:true})}])} style={{padding:12,alignItems:'center'}}><Text style={{color:C.danger,fontFamily:FONT.bold}}>ثبت خروج آفلاین</Text></TouchableOpacity>:null}</>:actionMode==='loading'?<TouchableOpacity accessibilityRole="button" onPress={refreshAttendanceQueue} style={{padding:16,alignItems:'center'}}><Text style={{fontFamily:FONT.bold,color:C.brand}}>بررسی وضعیت صف حضور</Text></TouchableOpacity>:<SlideButton mode={open?'out':'in'} disabled={busy} onComplete={onSlideComplete}/>}
          </View>
          <View style={s.mapRefreshRow}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="به‌روزرسانی بی‌صدای نقشه و اطلاعات برنامه" accessibilityHint="دریافت دوباره موقعیت، شیفت، خطوط و اطلاعات کش‌شده برنامه بدون نمایش پیام" accessibilityState={{disabled:refreshingPos}} style={s.mapRefreshButton} onPress={refreshMyLocation} disabled={refreshingPos}>
            <MaterialCommunityIcons name={refreshingPos?'progress-clock':'refresh'} size={23} color={C.brand}/>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="نمایش تمام محدوده‌های مجاز ورود روی نقشه" style={s.mapRefreshButton} onPress={()=>mapWebRef.current?.injectJavaScript('fitAllFences();true;')}>
            <MaterialCommunityIcons name="help-circle-outline" size={23} color={C.brand}/>
          </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* ابزارهای تکمیلی وای‌فای؛ انتخاب روش روی نقشه انجام می‌شود. */}
      {!open && method === 'wifi' && (
            <>
              <TouchableOpacity accessibilityRole="button" style={s.readBtn} onPress={() => scanNearbyWifi().catch(() => {})}><MaterialCommunityIcons name="wifi-refresh" size={19} color="#3b5bd6"/><Text style={s.readBtnTxt}>اسکن دوباره وای‌فای</Text></TouchableOpacity>
              {!!wifiScanStatus && <Text style={[s.hint, wifiMatch ? { color: C.ok } : null]}>{wifiScanStatus}</Text>}
              {wifiMatch ? <Text style={s.hint}>خط شناسایی‌شده: {faNum(String(wifiMatch.line?.code || wifiMatch.line_id))} · قدرت سیگنال: {faNum(String(wifiMatch.level))} dBm</Text> : null}
            </>
      )}

      {handover ? <View style={s.qrBox}><Text style={s.qrTitle}>کد تحویل شیفت</Text>
        <WebView
          originWhitelist={['*']}
          scrollEnabled={false}
          style={{ width: 240, height: 240, alignSelf: 'center', backgroundColor: '#fff' }}
          javaScriptEnabled={false}
          source={handoverSource}
        />
        <NativeText selectable style={[s.qrCode,{writingDirection:'ltr'}]}>{handover.qr || handover.token}</NativeText><Text style={s.hint}>اعتبار کد محدود است. تحویل‌گیرنده تصویر QR را اسکن کند.</Text></View> : null}

      {/* اسکنر QR */}
      <Modal visible={scanOpen} animationType="slide" onRequestClose={() => setScanOpen(false)}>
        <View style={{ flex: 1, backgroundColor: '#000' }}>
          {perm?.granted ? (
            qrCameraActive?<CameraView key={qrCameraKey} style={{ flex: 1 }} barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={({ data }) => { if (String(data||'').startsWith('SHIFT_HANDOVER:')) acceptHandover(data); else { setScanOpen(false); doCheckin(data); } }} />:<ActivityIndicator color={C.brand}/>
          ) : <View style={s.center}><Text style={{ color: '#fff' }}>دسترسی دوربین لازم است</Text></View>}
          <TouchableOpacity style={s.scanClose} onPress={() => setScanOpen(false)}><Text style={s.scanCloseTxt}>بستن</Text></TouchableOpacity>
        </View>
      </Modal>
    </ScrollView>
  );
}

function fmtMinFa(min){const n=Math.max(0,Number(min)||0),h=Math.floor(n/60),m=n%60;return `${faNum(h)}:${String(m).padStart(2,'0').replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d])}`;}
function dailyAttendanceTime(value){
  if(!value)return '—';
  const str=String(value).trim();
  const match=str.match(/(?:^|[ T])(\d{1,2}:\d{2})(?::\d{2})?/);
  if(match)return faNum(match[1]);
  return '—';
}
function dailyAttendanceSessions(response){
  const rows=Array.isArray(response?.sessions)?response.sessions:[];
  return rows.filter(r=>r&&r.check_in).slice().sort((a,b)=>String(a.check_in).localeCompare(String(b.check_in)));
}
function CheckInPerformanceTab(){
  const navigation=useNavigation();
  const [date,setDate]=useState(null);
  const [data,setData]=useState(null);
  const [busy,setBusy]=useState(true);
  const [err,setErr]=useState('');
  const requestSeq=useRef(0);
  const load=async(d=date)=>{
    const seq=++requestSeq.current;
    setBusy(true);setErr('');
    try{
      const q=d?'?date='+encodeURIComponent(d):'';
      const result=await request('/my/daily-performance'+q,{noStore:true,timeoutMs:12000});
      if(seq===requestSeq.current)setData(result||null);
    }catch(e){
      if(seq===requestSeq.current){
        setErr(e.message||'دریافت عملکرد روزانه ناموفق بود.');
        if(d && data?.date!==d)setData(null);
      }
    }finally{
      if(seq===requestSeq.current)setBusy(false);
    }
  };
  useEffect(()=>{load();return()=>{requestSeq.current++;};},[date]);
  const shiftDate=(delta)=>{
    const baseDate=data?.date||date;
    if(!baseDate||busy)return;
    const [y,m,d]=baseDate.split('-').map(Number);
    const g=jalali_to_gregorian_client(y,m,d);
    const t=new Date(Date.UTC(g[0],g[1]-1,g[2]+delta,12,0,0));
    const j=gregorian_to_jalali_client(t.getUTCFullYear(),t.getUTCMonth()+1,t.getUTCDate());
    setDate(j[0]+'-'+String(j[1]).padStart(2,'0')+'-'+String(j[2]).padStart(2,'0'));
  };
  if(busy&&!data)return <View style={s.center}><ActivityIndicator size={80} message="در حال دریافت عملکرد…"/></View>;
  if(!busy&&(!data||!data.data)){
    return <ScrollView contentContainerStyle={{padding:14,paddingBottom:32}}>
      <View style={s.perfNav}>
        <TouchableOpacity style={s.perfNavBtn} onPress={()=>shiftDate(1)} disabled={busy}><Text style={s.perfNavTxt}>روز بعد ›</Text></TouchableOpacity>
        <Text style={s.perfDate}>{data?.weekday||''} {(data?.date||date)?('('+(data?.date||date)+')'):''}</Text>
        <TouchableOpacity style={s.perfNavBtn} onPress={()=>shiftDate(-1)} disabled={busy}><Text style={s.perfNavTxt}>‹ روز قبل</Text></TouchableOpacity>
      </View>
      <View style={[s.perfCardWide,{marginTop:12,alignItems:'center'}]}>
        <Text style={s.perfTitleEmpty}>عملکرد روزانه در دسترس نیست</Text>
        <Text style={s.perfHint}>{data?.message||err||'برای این تاریخ، اطلاعات کارکرد برنگشت.'}</Text>
        <TouchableOpacity style={s.readBtn} onPress={()=>load(date)} disabled={busy}><Text style={s.readBtnTxt}>{busy?'در حال دریافت…':'تلاش مجدد'}</Text></TouchableOpacity>
      </View>
    </ScrollView>;
  }
  const w=data?.data||{};
  const shortage=Math.max(0,Number(w.shortage||0));
  const absent=Math.max(0,Number(w.absent_min||0));
  const hasAttendanceDeficit=shortage>0||absent>0;
  const hasGpsInvalidMinutes=w.gps_invalid_min!==undefined && w.gps_invalid_min!==null && Number.isFinite(Number(w.gps_invalid_min));
  const cards=[['کارکرد',w.worked],['حضور در شیفت',w.in_shift],['موظفی',w.expected],['اضافه‌کار',w.overtime],['مازاد حضور',w.surplus??w.surplus_min??w.excess??0],['کسری کار',w.shortage],['شب‌کاری',w.night],['مأموریت ساعتی تأییدشده',w.hourly_mission_min??0],['کسر کار خاموشی اینترنت',w.internet_invalid_min??null],['کسر کار خاموشی GPS/توقف برنامه',hasGpsInvalidMinutes?Number(w.gps_invalid_min):null]];
  const sessions=dailyAttendanceSessions(data);
  const openRequest=(type)=>{if(!data?.date)return;navigation.navigate('Requests',{initialType:type,initialDate:data.date,returnToDailyPerformance:true});};
  return <ScrollView persistentScrollbar={true} contentContainerStyle={{padding:14,paddingBottom:32}}>
    {err?<View><Text style={s.warnText}>{err}</Text><TouchableOpacity accessibilityRole="button" accessibilityState={{disabled:busy}} disabled={busy} style={s.readBtn} onPress={()=>load(date)}><Text style={s.readBtnTxt}>{busy?'در حال بروزرسانی…':'تلاش دوباره'}</Text></TouchableOpacity></View>:null}
    <View style={s.perfNav}>
      <TouchableOpacity style={s.perfNavBtn} onPress={()=>shiftDate(1)} disabled={busy}><Text style={[s.perfNavTxt,busy&&{opacity:.5}]}>روز بعد ›</Text></TouchableOpacity>
      <Text style={s.perfDate}>{data?.weekday||''} {'('}{faNum(data?.date||'')}{')'}</Text>
      <TouchableOpacity style={s.perfNavBtn} onPress={()=>shiftDate(-1)} disabled={busy}><Text style={[s.perfNavTxt,busy&&{opacity:.5}]}>‹ روز قبل</Text></TouchableOpacity>
    </View>
    <View style={s.perfHero}><Text style={s.perfTitle}>عملکرد روزانه</Text><Text style={s.perfShift}>{shiftDisplayTitle(data?.shift_title,data?.shift_type)}</Text></View>
    <View style={s.perfGrid}>{cards.map(([l,v])=><View key={l} style={[s.perfCard,(l==='کسری کار'||l.startsWith('کسر کار'))&&s.perfDangerCard]}><Text style={[s.perfValue,(l==='کسری کار'||l.startsWith('کسر کار'))&&{color:C.danger}]}>{v===null?'—':fmtMinFa(v)}</Text><Text style={s.perfLabel}>{l}</Text></View>)}</View>
    <View style={s.dailySessionsPanel}>
      <View style={s.dailySessionsHeader}><MaterialCommunityIcons name="clock-check-outline" size={23} color={C.brand}/><Text style={s.dailySessionsTitle}>ریز ترددهای روز</Text><Text style={s.dailySessionsCount}>{faNum(sessions.length)} نوبت</Text></View>
      {sessions.length===0?<Text style={s.dailySessionsEmpty}>برای این روز ترددی ثبت نشده است.</Text>:sessions.map((session,index)=><View key={String(session.id??index)+'-'+String(session.check_in)} style={s.dailySessionCard}>
        <View style={s.dailySessionHead}><Text style={s.dailySessionIndex}>تردد {faNum(index+1)}</Text><Text style={[s.dailySessionState,!session.check_out&&s.dailySessionOpen]}>{session.check_out?'خروج ثبت شده':'جلسه باز'}</Text></View>
        <View style={s.dailySessionTimes}><View style={s.dailySessionTimeBox}><Text style={s.dailySessionTimeLabel}>ساعت ورود</Text><Text style={s.dailySessionTimeValue}>{dailyAttendanceTime(session.check_in)}</Text></View><MaterialCommunityIcons name="arrow-left" size={20} color={C.muted}/><View style={s.dailySessionTimeBox}><Text style={s.dailySessionTimeLabel}>ساعت خروج</Text><Text style={s.dailySessionTimeValue}>{dailyAttendanceTime(session.check_out)}</Text></View></View>
      </View>)}
    </View>
    {!hasGpsInvalidMinutes ? <Text style={[s.perfHint,{color:C.danger}]}>سرور مقدار کسرکار GPS/توقف برنامه را برای این روز برنگرداند؛ عدد «—» به معنی صفر بودن کسرکار نیست. تنظیم کارکرد GPS و پاسخ API باید بررسی شود.</Text> : <Text style={s.perfHint}>{w.gps_work_required ? 'فقط رویداد صریح خاموشی GPS کسر کار ایجاد می‌کند؛ رفتن برنامه به پس‌زمینه یا نرسیدن checkpoint به‌تنهایی کسر نمی‌شود.' : 'محاسبهٔ کسر کار GPS/توقف برنامه در تنظیمات کارکرد GPS فعال نیست؛ برای اعمال آن، تنظیم مربوطه در بک‌اند باید فعال باشد.'}</Text>}
    <View style={s.perfCardWide}>
      <Text style={s.perfLabel}>وضعیت این روز</Text>
      <Text style={s.perfStatus}>{data?.holiday?'تعطیل: '+(data.holiday_title||'رسمی'):(w.is_off?'روز بدون شیفت':(w.worked>0?'حضور ثبت شده':'هنوز حضوری ثبت نشده'))}</Text>
      {w.late_in>0?<Text style={s.perfHint}>تأخیر ورود: {faNum(w.late_in)} دقیقه</Text>:null}
      {w.early_out>0?<Text style={s.perfHint}>تعجیل خروج: {faNum(w.early_out)} دقیقه</Text>:null}
      {absent>0?<Text style={[s.perfHint,{color:C.danger,fontFamily:FONT.bold}]}>غیبت: {fmtMinFa(absent)}</Text>:null}
      {shortage>0?<Text style={[s.perfHint,{color:'#b7791f',fontFamily:FONT.bold}]}>کسری کار: {fmtMinFa(shortage)}</Text>:null}
    </View>
    {hasAttendanceDeficit&&<View style={s.perfActions}><Text style={s.perfActionTitle}>اقدام برای اصلاح وضعیت این روز</Text><Text style={s.perfActionHint}>در صورت وجود غیبت یا کسری کار، می‌توانید درخواست مرتبط را برای همین تاریخ ثبت کنید.</Text><View style={s.perfActionRow}><TouchableOpacity style={s.perfActionLeave} onPress={()=>openRequest('annual')}><Text style={s.perfActionIcon}>🗓️</Text><Text style={s.perfActionLeaveTxt}>درخواست مرخصی</Text></TouchableOpacity><TouchableOpacity style={s.perfActionManual} onPress={()=>openRequest('manual')}><Text style={s.perfActionIcon}>🕒</Text><Text style={s.perfActionManualTxt}>ثبت تردد دستی</Text></TouchableOpacity></View></View>}
    {busy&&data?<ActivityIndicator size={42} message="در حال بروزرسانی…"/>:null}
    <TouchableOpacity style={[s.readBtn,{marginTop:12}]} onPress={()=>load(date)} disabled={busy}><Text style={s.readBtnTxt}>{busy?'در حال بروزرسانی…':'بروزرسانی عملکرد'}</Text></TouchableOpacity>
  </ScrollView>;
}
function jalali_to_gregorian_client(j,m,d){
  let jy=Number(j)+1595;
  let days=-355668+365*jy+Math.floor(jy/33)*8+Math.floor((jy%33+3)/4)+Number(d)+(m<7?(m-1)*31:(m-7)*30+186);
  let gy=400*Math.floor(days/146097); days%=146097;
  if(days>36524){gy+=100*Math.floor((days-1)/36524);days=(days-1)%36524;if(days>=365)days++;}
  gy+=4*Math.floor(days/1461);days%=1461;
  if(days>365){gy+=Math.floor((days-1)/365);days=(days-1)%365;}
  const gd=days+1;const sal=[31,(gy%4===0&&(gy%100!==0||gy%400===0))?29:28,31,30,31,30,31,31,30,31,30,31];let gm=0,dd=gd;
  while(gm<12&&dd>sal[gm]){dd-=sal[gm];gm++;}
  return [gy,gm+1,dd];
}
function gregorian_to_jalali_client(gy,gm,gd){
  gy=Number(gy);gm=Number(gm);gd=Number(gd);
  const gdm=[0,31,59,90,120,151,181,212,243,273,304,334];
  const leap=(gy%4===0&&gy%100!==0)||gy%400===0;
  const gy2=gy-1600;
  let gDayNo=365*gy2+Math.floor((gy2+3)/4)-Math.floor((gy2+99)/100)+Math.floor((gy2+399)/400);
  gDayNo+=gdm[gm-1];
  if(gm>2&&leap)gDayNo++;
  gDayNo+=gd-1;
  let jDayNo=gDayNo-79;
  const jNp=Math.floor(jDayNo/12053);
  jDayNo%=12053;
  let jy=979+33*jNp+4*Math.floor(jDayNo/1461);
  jDayNo%=1461;
  if(jDayNo>=366){jy+=Math.floor((jDayNo-1)/365);jDayNo=(jDayNo-1)%365;}
  const monthDays=[31,31,31,31,31,31,30,30,30,30,30,29];
  let jm=0;
  while(jm<11&&jDayNo>=monthDays[jm]){jDayNo-=monthDays[jm];jm++;}
  return [jy,jm+1,jDayNo+1];
}
function shiftTimeFa(value){
  if(value===null||value===undefined||value==='')return '—';
  if(typeof value==='number')return faNum(String(Math.floor(value/60)).padStart(2,'0')+':'+String(value%60).padStart(2,'0'));
  const str=String(value);
  const match=str.match(/(\d{1,2}:\d{2})/);
  return faNum(match?match[1]:str);
}
function shiftIntervals(day){
  const raw=day?.segments??day?.day_config?.segments??day?.shift_segments??[];
  let segments=raw;
  if(typeof segments==='string'){try{segments=JSON.parse(segments)}catch{return []}}
  if(!Array.isArray(segments))return [];
  return segments.map((segment,index)=>{
    const x=Array.isArray(segment)?{start:segment[0],end:segment[1]}:segment;
    if(!x||typeof x!=='object')return null;
    const start=x.start??x.s??x.from??x.start_time??x.in??x.check_in??x.entry_time;
    const end=x.end??x.e??x.to??x.end_time??x.out??x.check_out??x.exit_time;
    if(start==null&&end==null)return null;
    const trafficMode=x.traffic_mode??day?.traffic_policy?.mode;
    const field=(canonical,legacy)=>Object.prototype.hasOwnProperty.call(x,canonical)?x[canonical]:
      ['overall','unrestricted'].includes(trafficMode)?null:x[legacy]??null;
    const limits=[
      ['ورود از',field('allowed_entry_from','es'),x.allowed_entry_from_day_offset],
      ['ورود تا',field('allowed_entry_until','ls'),x.allowed_entry_until_day_offset],
      ['خروج از',field('allowed_exit_from','ee'),x.allowed_exit_from_day_offset],
      ['خروج تا',field('allowed_exit_until','le'),x.allowed_exit_until_day_offset]
    ];
    return {key:String(x.id??index),start,end,label:x.title??x.name??x.label??('بازه '+faNum(index+1)),limits,trafficMode};
  }).filter(Boolean);
}
function shiftLimitTimeFa(value,dayOffset){
  if(value===null||value===undefined||value==='')return 'تعریف نشده';
  let offset=Number(dayOffset)||0;
  let time=value;
  const match=String(value).match(/^(\d{1,2}):(\d{2})/);
  if(match&&Number(match[1])>=24){
    if(dayOffset==null)offset=Math.floor(Number(match[1])/24);
    time=String(Number(match[1])%24).padStart(2,'0')+':'+match[2];
  }
  return shiftTimeFa(time)+(offset>0?' (روز بعد)':offset<0?' (روز قبل)':'');
}
function shiftJalaliFa(value){
  if(!value)return '—';
  const v=String(value).replace(/\//g,'-');
  if(/^\d{4}-\d{2}-\d{2}$/.test(v)){
    const [y,m,d]=v.split('-').map(Number);
    if(y>=1700){const j=gregorian_to_jalali_client(y,m,d);return faNum(j.join('/'))}
    return faNum(v.replace(/-/g,'/'));
  }
  return faNum(v);
}
function shiftCoverageJdate(raw){
  const value=String(raw||'').replace(/\//g,'-');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
  const [y,m,d]=value.split('-').map(Number);
  if(y<1700)return value;
  const j=gregorian_to_jalali_client(y,m,d);
  return j[0]+'-'+String(j[1]).padStart(2,'0')+'-'+String(j[2]).padStart(2,'0');
}
function shiftCurrentJalaliMonthDates(){
  // Use Tehran time so an employee viewing the app abroad still sees the
  // operational month. Extra month-end dates are harmless read-only probes.
  const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Tehran',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(new Date());
  const value=key=>Number(parts.find(x=>x.type===key)?.value)||0;
  const g=gregorian_to_jalali_client(value('year'),value('month'),value('day'));
  return Array.from({length:31},(_,i)=>g[0]+'-'+String(g[1]).padStart(2,'0')+'-'+String(i+1).padStart(2,'0'));
}
function shiftCoverageCaption(day){
  const leaves=day?.leave||[];
  if(!leaves.length)return null;
  if(leaves.some(v=>v.unit!=='hourly'))return 'مرخصی تأییدشده';
  return 'مرخصی ساعتی تأییدشده';
}
function shiftCalendarDaySummary(day,coverageDay){
  const covers=Array.isArray(coverageDay?.cover)?coverageDay.cover:[];
  const known=v=>v!=null&&v!==''&&Number.isFinite(Number(v))&&Number(v)>=0;
  // Schedule and approved coverage are independent authoritative server inputs.
  // A positive but partial legacy schedule must never discard a second cover shift.
  const scheduled=known(day?.minutes)&&!day?.is_off&&Number(day.minutes)>0;
  if(!covers.length)return {working:!day?.is_off,minutes:known(day?.minutes)?Number(day.minutes):0,unknown:!day?.is_off&&!known(day?.minutes)};
  const unique=[...new Map(covers.map((v,i)=>[v.assignment_id??v.request_id??('unknown-'+i),v])).values()];
  const duty=v=>v.shift?.duty_minutes??v.shift?.minutes;
  const unknown=unique.some(v=>!known(duty(v)));
  const coveredDuty=unique.reduce((sum,v)=>sum+(known(duty(v))?Number(duty(v)):0),0);
  // The canonical API distinguishes original permanent duty from approved cover duty.
  // The effective schedule may already contain both; choose the stronger complete
  // server-derived total rather than summing the same cover twice.
  const permanent=known(day?.primary_minutes)?Number(day.primary_minutes):0;
  const independentlyKnown=permanent+coveredDuty;
  const minutes=scheduled?Math.max(Number(day.minutes),independentlyKnown):independentlyKnown;
  return {working:minutes>0||(!day?.is_off&&!!day)||unique.some(v=>!!v.shift?.segments?.length),minutes,
    unknown:unknown||(day?.primary_segments?.length>0&&!known(day?.primary_minutes))};
}
function CheckInShiftTab(){
  const [data,setData]=useState(null);
  const [coverage,setCoverage]=useState({});
  const [coverageError,setCoverageError]=useState('');
  const [busy,setBusy]=useState(true);
  const [err,setErr]=useState('');
  const [scheduleFromCache,setScheduleFromCache]=useState(false);
  const [lastScheduleRefresh,setLastScheduleRefresh]=useState(null);
  const [expanded,setExpanded]=useState({});
  const requestSeq=useRef(0);
  const loadSchedule=async()=>{
    const seq=++requestSeq.current;
    setBusy(true);setErr('');setCoverageError('');setCoverage({});
    try{
      const cacheKey='/my/shift-schedule?scope=current-month';
      const month=shiftCurrentJalaliMonthDates()[0]?.slice(0,7);
      const cached=await cachedShiftSnapshot(cacheKey);
      if(seq!==requestSeq.current)return;
      if(cached&&shiftSnapshotMatchesMonth(cached.data,month,shiftCoverageJdate)){setData(cached.data);setScheduleFromCache(true);setLastScheduleRefresh(new Date(cached.t).toISOString());}
      else {setData(null);setLastScheduleRefresh(null);}
      const fresh=await request(cacheKey,{timeoutMs:12000,noStore:true,forceNetwork:true});
      if(!fresh||!Array.isArray(fresh.days))throw new Error('پاسخ برنامه شیفت نامعتبر است.');
      if(seq===requestSeq.current){setData(fresh||{shift:null,days:[],message:'پاسخ برنامه شیفت خالی است.'});setScheduleFromCache(false);setLastScheduleRefresh(new Date().toISOString());}
      const scheduleDates=[...new Set((fresh?.days||[]).map(d=>shiftCoverageJdate(d.date)).filter(Boolean))];
      const dates=scheduleDates.length?scheduleDates:shiftCurrentJalaliMonthDates();
      if(dates.length){
        try {
          const related=await request('/my/shift-cover-status?dates='+encodeURIComponent(dates.join(',')),{
            noStore:true,forceNetwork:true,queueIfOffline:false,timeoutMs:10000
          });
          if(seq===requestSeq.current){setCoverage(related?.days||{});setCoverageError('');}
        } catch(cause){
          if(seq===requestSeq.current){setCoverage({});setCoverageError('وضعیت مرخصی و جایگزینی بارگذاری نشد؛ دوباره به‌روزرسانی کنید.');}
        }
      } else if(seq===requestSeq.current){setCoverage({});setCoverageError('');}
    }catch(e){if(seq===requestSeq.current){setErr(e.message||'دریافت برنامه شیفت ناموفق بود.');if([401,403].includes(Number(e?.status))){setData(null);setLastScheduleRefresh(null);setScheduleFromCache(false);}else setScheduleFromCache(true);}}
    finally{if(seq===requestSeq.current)setBusy(false);}
  };
  useEffect(()=>{loadSchedule();return()=>{requestSeq.current++}},[]);
  if(busy&&!data)return <View style={s.center}><ActivityIndicator size={80} message="در حال دریافت شیفت کاری…"/></View>;
  const scheduled=Array.isArray(data?.days)?data.days:[];
  // Show confirmed leave/cover events even for staff without a permanent shift.
  const byDate=new Map(scheduled.map(d=>[shiftCoverageJdate(d.date)||d.date,d]));
  for(const date of Object.keys(coverage))if(!byDate.has(date))byDate.set(date,{date,weekday:'روز',is_off:true,minutes:0,shift_title:'بدون شیفت دائمی'});
  const days=[...byDate.entries()].sort(([a],[b])=>String(a).localeCompare(String(b))).map(([,day])=>day);
  // A temporary substitute can have dated shifts even without a permanent assignment.
  const shiftMissing=days.length===0;
  const summaries=days.map(d=>shiftCalendarDaySummary(d,coverage[shiftCoverageJdate(d.date)]));
  const total=summaries.reduce((sum,d)=>sum+d.minutes,0);
  const working=summaries.filter(d=>d.working).length;
  const unknownDuty=summaries.some(d=>d.unknown);
  const shiftType=data?.shift?.type??data?.shift_type;
  return <ScrollView persistentScrollbar contentContainerStyle={{padding:14,paddingBottom:45}}>
    {scheduleFromCache?<Text style={s.warnText}>نمایش اطلاعات ذخیره‌شده؛ اعتبار فعلی تخصیص‌ها تأیید نشده است. {lastScheduleRefresh?'آخرین دریافت: '+new Intl.DateTimeFormat('fa-IR',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Tehran'}).format(new Date(lastScheduleRefresh)):'زمان دریافت نامشخص است.'}</Text>:lastScheduleRefresh?<Text style={[s.shiftHeroSub,{color:C.muted}]}>آخرین دریافت موفق برنامه: {new Intl.DateTimeFormat('fa-IR',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Tehran'}).format(new Date(lastScheduleRefresh))}</Text>:null}
    {err?<Text style={s.warnText}>{err}</Text>:null}
    {coverageError?<Text style={s.warnText}>{coverageError}</Text>:null}
    <View style={s.shiftHero}><Text style={s.shiftHeroTitle}>تقویم شیفت کاری</Text><Text style={s.shiftHeroSub}>برنامه ماه جاری • تاریخ شمسی</Text></View>
    <View style={s.shiftSummaryRow}>
      <View style={s.shiftSummaryItem}><Text style={s.shiftSummaryValue}>{faNum(working)}</Text><Text style={s.shiftSummaryLabel}>روز کاری</Text></View>
      <View style={s.shiftSummaryItem}><Text style={s.shiftSummaryValue}>{unknownDuty?(total?fmtMinFa(total)+' + نامشخص':'نامشخص'):fmtMinFa(total)}</Text><Text style={s.shiftSummaryLabel}>مجموع موظفی</Text></View>
    </View>
    {shiftType?<Text style={s.shiftTypeHint}>نوع شیفت: {shiftDisplayTitle(data?.shift?.title??data?.shift_title,shiftType)}</Text>:null}
    {shiftMissing?<View style={[s.perfCardWide,{marginTop:12,alignItems:'center'}]}><Text style={s.perfTitleEmpty}>برنامه شیفت نمایش داده نمی‌شود</Text><Text style={s.perfHint}>{data?.message||err||'برای این کاربر شیفت فعالی پیدا نشد.'}</Text></View>:days.map((d,index)=>{
      const coverageDay=coverage[shiftCoverageJdate(d.date)]||{};
      const hasConfirmedCoverage=!!coverageDay.cover?.length;
      const ownIntervals=shiftIntervals(hasConfirmedCoverage?{segments:d.primary_segments||[],traffic_policy:d.primary_traffic_policy}:d).map(interval=>({...interval,label:hasConfirmedCoverage?(shiftDisplayTitle(d.primary_shift_title,null,'شیفت اصلی')):'ساعت تردد'}));
      const leaveCaption=shiftCoverageCaption(coverageDay);
      const fullDayLeave=!!coverageDay.leave?.some(v=>v.unit!=='hourly');
      const coverNames=[...new Set((coverageDay.cover||[]).map(v=>v.absent_name).filter(Boolean))];
      const confirmedCovers=coverageDay.cover||[];
      const coverCaption=confirmedCovers.length?'حضور به‌جای: '+(coverNames.length?coverNames.join('، '):'نام نیروی اصلی در سرور ثبت نشده'):null;
      const sourceIntervals=confirmedCovers.flatMap(cover=>shiftIntervals(cover.shift).map(interval=>({...interval,label:cover.absent_name||'نیروی اصلی نامشخص'})));
      const intervals=coverCaption?[...ownIntervals,...sourceIntervals]:ownIntervals;
      const summary=summaries[index];
      const active=expanded[d.date]??!!d.is_today;
      const overtimeCap=d.overtime_cap_min??d.max_overtime_min??d.day_config?.overtime_cap_min??data?.shift?.overtime_cap_min;
      const ownKind=d.is_no_shift?'بدون شیفت':d.traffic_policy?.shift_type==='floating'?'شیفت شناور':shiftDisplayTitle(d.shift_title,d.shift_type|| (d.is_substitute_shift?'substitute':null));
      const kind=coverCaption?([d.primary_segments?.length?shiftDisplayTitle(d.primary_shift_title,null,'شیفت اصلی'):null,...confirmedCovers.map(v=>shiftDisplayTitle(v.shift?.title,v.shift?.type||'substitute'))].filter(Boolean).join('، ')||'شیفت جایگزینی؛ جزئیات نامشخص'):ownKind;
      return <View key={String(d.date??index)} style={[s.shiftModernCard,d.is_today&&s.shiftTodayCard,leaveCaption&&s.shiftLeaveCard,coverCaption&&s.shiftCoverCard]}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={`${d.weekday}، ${shiftJalaliFa(d.date)}، ${leaveCaption||coverCaption||kind}`} accessibilityState={{expanded:active}} activeOpacity={0.8} onPress={()=>setExpanded(prev=>({...prev,[d.date]:!active}))} style={s.shiftModernHead}>
          <View style={{flex:1,alignItems:'flex-end'}}><Text style={s.shiftModernDate}>{d.weekday} • {shiftJalaliFa(d.date)} {d.is_today?'  ● امروز':''}</Text><Text style={s.shiftModernMeta}>{leaveCaption||coverCaption||(d.is_holiday?'تعطیل: '+(d.holiday_title||'رسمی'):d.is_no_shift?'بدون شیفت':d.is_off?'روز استراحت · '+kind:kind)}</Text></View>
          <View style={s.shiftModernPill}><Text style={s.shiftModernPillText}>{fullDayLeave?'مرخصی':coverCaption?'جایگزینی':d.is_off?'استراحت':fmtMinFa(d.minutes)}</Text></View>
          <MaterialCommunityIcons name={active?'chevron-up':'chevron-down'} size={22} color={C.brand}/>
        </TouchableOpacity>
        {active?<View style={s.shiftDetails}>
          {leaveCaption?<View style={s.shiftLeaveNotice}><Text style={s.shiftLeaveNoticeTitle}>{leaveCaption}</Text><Text style={s.shiftLeaveNoticeText}>درخواست مرخصی برای این تاریخ تأیید شده است.</Text>{(coverageDay.leave||[]).filter(v=>v.unit==='hourly').map((v,i)=><Text key={'hourly-'+i} style={s.shiftLeaveNoticeText}>بازه مرخصی: {shiftTimeFa(v.from_time)} تا {shiftTimeFa(v.to_time)}</Text>)}</View>:null}
          {(coverageDay.cover||[]).map(cover=><View key={'cover-'+cover.request_id} style={s.shiftCoverNotice}>
            <Text style={s.shiftCoverNoticeTitle}>حضور به‌جای: {cover.absent_name||'نام نیروی اصلی نامشخص'}</Text>
            <Text style={s.shiftCoverNoticeText}>{shiftDisplayTitle(cover.shift?.title,cover.shift?.type||'substitute')}</Text>
            {shiftIntervals(cover.shift).length?shiftIntervals(cover.shift).map((interval,i)=><View key={i}>
              <Text style={s.shiftCoverNoticeText}>ورود {shiftTimeFa(interval.start)} تا خروج {shiftTimeFa(interval.end)}</Text>
              {cover.shift?.traffic_policy?.mode==='overall'?<ShiftOverallTraffic policy={cover.shift.traffic_policy}/>:null}
              <Text style={s.shiftCoverNoticeText}>{cover.shift?.segment_locations?.[i]
                ?'خط خدمت: '+cover.shift.segment_locations[i].line_name+' · '+cover.shift.segment_locations[i].service_location
                :'محل خدمت تاریخی این نوبت ثبت نشده است.'}</Text>
            </View>):<Text style={s.shiftCoverNoticeText}>ساعت معتبر این تخصیص در پاسخ سرور مشخص نشده است.</Text>}
            <Text style={s.shiftCoverNoticeText}>{cover.completion_status==='completed'?'این نوبت بر اساس تردد واقعی انجام شده است.':'انجام این نوبت هنوز با شواهد کامل تردد تأیید نشده است.'}</Text>
            {cover.reserved_by_name?<Text style={s.shiftCoverNoticeText}>رزروکننده: {cover.reserved_by_name}</Text>:null}
          </View>)}
          {(coverageDay.reservations||[]).map(reservation=><View key={'reservation-'+reservation.request_id} style={s.shiftLeaveNotice}>
            <Text style={s.shiftLeaveNoticeTitle}>رزرو جایگزینی — در انتظار تأیید</Text>
            <Text style={s.shiftLeaveNoticeText}>به‌جای: {reservation.absent_name||'نام ثبت نشده'}</Text>
            <Text style={s.shiftLeaveNoticeText}>این رزرو هنوز تخصیص قطعی و الزام حضور نیست.</Text>
            {shiftIntervals(reservation.shift).map((interval,i)=><Text key={i} style={s.shiftLeaveNoticeText}>{shiftTimeFa(interval.start)} تا {shiftTimeFa(interval.end)}</Text>)}
          </View>)}
          <Text style={s.shiftDetailHeading}>نوع شیفت: {kind}</Text>
          {(!d.is_off||d.traffic_policy?.shift_type==='auto')?<ShiftOverallTraffic policy={hasConfirmedCoverage?d.primary_traffic_policy:d.traffic_policy}/>:null}
          {!coverCaption&&d.is_off&&d.traffic_policy?.shift_type!=='auto'?<Text style={s.shiftDetailEmpty}>برای این روز ساعت ورود و خروج موظفی تعریف نشده است.</Text>:intervals.length?intervals.map((interval,i)=><View key={interval.key+'-'+i} style={s.shiftIntervalRow}><Text style={s.shiftIntervalLabel}>{coverCaption?interval.label:(intervals.length>1?('نوبت '+faNum(i+1)):'ساعت تردد')}</Text><Text style={s.shiftIntervalTimes}>شروع {shiftTimeFa(interval.start)}  ←  پایان {shiftTimeFa(interval.end)}</Text><ShiftTrafficLimits interval={interval}/></View>):['floating','auto'].includes(d.traffic_policy?.shift_type)?null:<Text style={s.shiftDetailEmpty}>ساعت ورود و خروج شیفت تأییدشده در پاسخ سرور مشخص نشده است.</Text>}
          <View style={s.shiftDetailFooter}><Text style={s.shiftDetailFooterText}>موظفی: {summary.unknown?(summary.minutes?fmtMinFa(summary.minutes)+' + نامشخص':'نامشخص'):(summary.working?fmtMinFa(summary.minutes):'—')}</Text><Text style={s.shiftDetailFooterText}>سقف اضافه‌کار: {overtimeCap==null?'تعریف نشده':fmtMinFa(overtimeCap)}</Text></View>
        </View>:null}
      </View>;
    })}
    {busy&&data?<ActivityIndicator size={42} message="در حال بروزرسانی…"/>:null}
    <TouchableOpacity style={[s.readBtn,{marginTop:12}]} onPress={loadSchedule} disabled={busy}><Text style={s.readBtnTxt}>{busy?'در حال بروزرسانی…':'بروزرسانی شیفت کاری'}</Text></TouchableOpacity>
  </ScrollView>;
}
function ShiftTrafficLimits({interval}){
  if(['overall','unrestricted'].includes(interval.trafficMode))return null;
  return <View style={s.shiftTrafficGrid}>
    {interval.limits.map(([label,value,offset])=><View key={label} style={s.shiftTrafficCell}>
      <Text style={s.shiftTrafficLabel}>{label}</Text>
      <Text style={s.shiftTrafficValue}>{shiftLimitTimeFa(value,offset)}</Text>
    </View>)}
  </View>;
}
function ShiftOverallTraffic({policy}){
  if(policy?.mode==='auto_entry'&&policy.entry_from&&policy.entry_until)return <View style={s.shiftTrafficOverall}><Text style={s.shiftTrafficLabel}>بازه مجاز ورود در شیفت خودکار</Text><Text style={s.shiftTrafficValue}>{shiftTimeFa(policy.entry_from)} تا {shiftTimeFa(policy.entry_until)} · خروج بدون محدودیت</Text></View>;
  if(policy?.mode==='auto_any_time')return <View style={s.shiftTrafficOverall}><Text style={s.shiftTrafficLabel}>محدودیت شیفت خودکار</Text><Text style={s.shiftTrafficValue}>ورود در تمام ساعات · خروج بدون محدودیت</Text></View>;
  if(policy?.mode==='auto_disabled')return <View style={s.shiftTrafficOverall}><Text style={s.shiftTrafficLabel}>محدودیت شیفت خودکار</Text><Text style={s.shiftTrafficValue}>ثبت ورود غیرفعال · خروج بدون محدودیت</Text></View>;
  if(policy?.mode==='auto_unconfigured')return <View style={s.shiftTrafficOverall}><Text style={s.shiftTrafficLabel}>محدودیت شیفت خودکار</Text><Text style={s.shiftTrafficValue}>قانون شیفت خودکار یا بازه مجاز ورود تنظیم نشده است.</Text></View>;
  if(policy?.from&&policy?.until)return <View style={s.shiftTrafficOverall}><Text style={s.shiftTrafficLabel}>بازه کلی مجاز ثبت تردد</Text><Text style={s.shiftTrafficValue}>{shiftTimeFa(policy.from)} تا {shiftTimeFa(policy.until)}</Text></View>;
  if(policy?.mode==='unrestricted')return <Text style={s.shiftDetailEmpty}>بازه ثابت مجاز ثبت ورود و خروج برای این روز تعریف نشده است.</Text>;
  return null;
}
function SlideButton({ mode, onComplete, disabled }) {
  const x = useRef(new Animated.Value(0)).current;   // مقدار مثبت = میزان پیشروی
  const widthRef = useRef(0);
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;
  const completeRef=useRef(onComplete);completeRef.current=onComplete;
  const animatingRef=useRef(false);
  const THUMB = 58;
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderMove: (_, g) => {
      if (disabledRef.current||animatingRef.current) return;
      const max = Math.max(0, widthRef.current - THUMB - 6);
      // در RTL کاربر به چپ می‌کشد (dx منفی) و در LTR به راست؛ هر دو را بپذیر
      const prog = Math.min(Math.max(0, Math.abs(g.dx)), max);
      x.setValue(prog);
    },
    onPanResponderRelease: (_, g) => {
      if (disabledRef.current||animatingRef.current) { Animated.spring(x, { toValue: 0, useNativeDriver: false }).start(); return; }
      const max = Math.max(0, widthRef.current - THUMB - 6);
      const prog = Math.min(Math.abs(g.dx), max);
      if (max>0 && prog >= max * 0.75) {
        animatingRef.current=true;
        Animated.timing(x, { toValue: max, duration: 120, useNativeDriver: false }).start(() => {
          if(!disabledRef.current)completeRef.current?.();
          setTimeout(() => Animated.timing(x, { toValue: 0, duration: 200, useNativeDriver: false }).start(()=>{animatingRef.current=false;}), 400);
        });
      } else {
        Animated.spring(x, { toValue: 0, useNativeDriver: false }).start();
      }
    },
  })).current;
  const isOut = mode === 'out';
  // در RTL، انگشتشمار از سمت راست به چپ حرکت می‌کند؛ تامبِ ابتدای ریل سمت راست است
  // و با پیشروی به چپ می‌رود، پس translateX منفی می‌شود.
  const tx = x.interpolate({ inputRange: [0, 1], outputRange: [0, -1] });
  return (
    <View style={[ss.track, { backgroundColor: isOut ? '#fdecef' : '#e7f3ee', borderColor: isOut ? C.danger : C.brand, opacity: disabled ? 0.6 : 1 }]}
      onLayout={(e) => { widthRef.current = e.nativeEvent.layout.width; }}>
      <Text style={[ss.trackTxt, { color: isOut ? C.danger : C.brand }]}>{isOut ? '◀ برای خروج بکشید' : '◀ برای ورود بکشید'}</Text>
      <Animated.View style={[ss.thumb, { right: 3, transform: [{ translateX: tx }], backgroundColor: isOut ? C.danger : C.brand }]} {...pan.panHandlers}>
        <Text style={ss.thumbTxt}>{isOut ? '⏻' : '◀'}</Text>
      </Animated.View>
    </View>
  );
}

// ساخت HTML نقشهٔ Leaflet
function buildMapHtml(line, pos, appCfg, mapRuntime={}) {
  const provider = mapRuntime.provider || (appCfg && appCfg.map_provider) || 'osm';
  const neshanKey = (appCfg && appCfg.neshan_api_key) || '';
  const fences = normalizeMapFences(line);
  const center = pos ? [pos.lat, pos.lng] : (fences[0] ? (fences[0].t === 'c' ? [fences[0].lat, fences[0].lng] : fences[0].poly[0]) : [36.297, 59.606]);
  let sources;
  if (provider === 'google') sources = ['https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}'];
  else if (provider === 'google_sat') sources = ['https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}'];
  else if (provider === 'neshan' && neshanKey) sources = ['https://api.neshan.org/v1.0/tile/standard-day/{z}/{x}/{y}?key=' + neshanKey];
  else if (provider === 'balad') sources = ['https://t0.maps.balad.ir/v4/standard/{z}/{x}/{y}.png'];
  else sources = ['https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', 'https://tile.openstreetmap.de/{z}/{x}/{y}.png', 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png'];
  return `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
*{margin:0;padding:0;box-sizing:border-box}
html,body,#app{width:100%;height:100%;overflow:hidden;background:#e8eef2;font-family:Tahoma,sans-serif}
#map-wrap{position:relative;width:100%;height:100%;overflow:hidden}
#osm{position:absolute;inset:0}
#osm img{position:absolute;image-rendering:pixelated}
#svg-overlay{position:absolute;inset:0;pointer-events:none}
#me{position:absolute;width:22px;height:22px;background:#1e63d6;border:3px solid #fff;border-radius:50%;transform:translate(-50%,-50%);box-shadow:0 0 0 5px rgba(30,99,214,.28);pointer-events:none;z-index:20}
#info{position:absolute;bottom:8px;right:8px;background:rgba(255,255,255,.9);border-radius:8px;padding:5px 10px;font-size:11px;color:#555;z-index:30;max-width:180px;text-align:right;direction:rtl}
#zoom-btns{position:absolute;top:8px;left:8px;display:flex;flex-direction:column;gap:4px;z-index:30}
.zb{width:48px;height:48px;background:#fff;border:none;border-radius:8px;font-size:24px;line-height:48px;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.18);cursor:pointer}
#err{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#e8eef2;font-size:13px;color:#666;text-align:center;padding:20px;direction:rtl;z-index:5}
</style></head><body>
<div id="app">
  <div id="map-wrap">
    <div id="osm"></div>
    <svg id="svg-overlay" xmlns="http://www.w3.org/2000/svg"></svg>
    <div id="me" style="display:none"></div>
    <div id="info"></div>
    <div id="zoom-btns"><button class="zb" aria-label="بزرگ‌نمایی نقشه" onclick="changeZoom(1)">+</button><button class="zb" aria-label="کوچک‌نمایی نقشه" onclick="changeZoom(-1)">−</button></div>
  </div>
</div>
<script>
var FENCES=${JSON.stringify(fences)};
var POS=${pos ? JSON.stringify({lat:pos.lat,lng:pos.lng,acc:pos.acc||20}) : 'null'};
var LOCAL_TILES=${JSON.stringify(mapRuntime.tiles||{})};
var OFFLINE_MODE=${mapRuntime.offline?'true':'false'};
var MAP_PROVIDER=${JSON.stringify(provider)};
var TILE_SOURCES=${JSON.stringify(sources)};
var INIT_CENTER=${pos ? JSON.stringify([pos.lat,pos.lng]) : (fences[0] ? (fences[0].t==='c' ? JSON.stringify([fences[0].lat,fences[0].lng]) : JSON.stringify(fences[0].poly[0])) : '[36.297,59.606]')};

// --- تبدیل geo به pixel ---
var zoom=OFFLINE_MODE?15:16, cx=INIT_CENTER[1], cy=INIT_CENTER[0];
var userMovedMap=false;
var W=window.innerWidth, H=window.innerHeight;

function lngToTileX(lng,z){ return (lng+180)/360*Math.pow(2,z); }
function latToTileY(lat,z){ var s=Math.sin(lat*Math.PI/180); return (0.5-Math.log((1+s)/(1-s))/(4*Math.PI))*Math.pow(2,z); }

function geoToScreen(lat,lng){
  var tx=lngToTileX(lng,zoom), ty=latToTileY(lat,zoom);
  var ocx=lngToTileX(cx,zoom), ocy=latToTileY(cy,zoom);
  return { x:W/2+(tx-ocx)*256, y:H/2+(ty-ocy)*256 };
}

// --- رندر تایل‌های OSM ---
var tileEls={};
window.khApplyTile=function(key,value){
  if(value)LOCAL_TILES[key]=value;
  var el=tileEls[key];if(!el)return;
  el.khPending=false;
  if(value){el.khFailed=false;if(el.src!==value)el.src=value;}
  else{el.khFailed=true;el.style.background='#d4dde6';}
};
function requestMapTile(el){
  if(el.khPending)return;
  var t=el.khTile;if(!t)return;
  if(MAP_PROVIDER==='osm'&&window.ReactNativeWebView){
    el.khPending=true;el.khFailed=false;
    window.ReactNativeWebView.postMessage(JSON.stringify({kind:'kh_map_tile',z:t.z,x:t.x,y:t.y}));
  }else if(!OFFLINE_MODE){
    el.khFailed=false;
    el.src=TILE_SOURCES[0].replace('{s}',t.s).replace('{z}',t.z).replace('{x}',t.x).replace('{y}',t.y);
  }
}
function retryMissingTiles(){
  Object.keys(tileEls).forEach(function(key){
    var el=tileEls[key];
    if(!el.khPending&&(el.khFailed||!el.src))requestMapTile(el);
  });
}
function renderTiles(){
  var dom=document.getElementById('osm');
  var used={};
  var tx0=lngToTileX(cx,zoom), ty0=latToTileY(cy,zoom);
  var cols=Math.ceil(W/256)+3, rows=Math.ceil(H/256)+3;
  for(var dx=-Math.floor(cols/2);dx<=Math.ceil(cols/2);dx++){
    for(var dy=-Math.floor(rows/2);dy<=Math.ceil(rows/2);dy++){
      var tx=Math.floor(tx0)+dx, ty=Math.floor(ty0)+dy;
      if(tx<0||ty<0||tx>=Math.pow(2,zoom)||ty>=Math.pow(2,zoom))continue;
      var key=zoom+'_'+tx+'_'+ty;
      used[key]=true;
      var sx=W/2+(tx-tx0)*256, sy=H/2+(ty-ty0)*256;
      var el=tileEls[key];
      if(!el){
        el=document.createElement('img');
        el.width=256; el.height=256;
        var local=LOCAL_TILES[key];
        var s=['a','b','c'][Math.abs(tx+ty)%3];
        el.khTile={z:zoom,x:tx,y:ty,s:s};el.khPending=false;el.khFailed=false;
        el.onerror=function(){this.khPending=false;this.khFailed=true;this.style.background='#d4dde6';};
        el.onload=function(){this.khPending=false;this.khFailed=false;this.style.background='';};
        el.style.position='absolute'; el.crossOrigin='anonymous';
        dom.appendChild(el); tileEls[key]=el;
        if(local)el.src=local;else requestMapTile(el);
      }
      el.style.left=Math.round(sx)+'px'; el.style.top=Math.round(sy)+'px';
    }
  }
  // حذف تایل‌های بیرون از viewport
  Object.keys(tileEls).forEach(function(k){ if(!used[k]){ tileEls[k].remove(); delete tileEls[k]; } });
}

// --- رندر geofenceها روی SVG ---
function renderFences(){
  var svg=document.getElementById('svg-overlay');
  svg.innerHTML='';
  svg.setAttribute('viewBox','0 0 '+W+' '+H);
  FENCES.forEach(function(g){
    if(g.t==='c'){
      var p=geoToScreen(g.lat,g.lng);
      // تبدیل radius متر به pixel (تقریبی)
      var mpp=156543.03*Math.cos(g.lat*Math.PI/180)/Math.pow(2,zoom);
      var r=g.r/mpp;
      var c=document.createElementNS('http://www.w3.org/2000/svg','circle');
      c.setAttribute('cx',p.x); c.setAttribute('cy',p.y); c.setAttribute('r',r);
      c.setAttribute('stroke',g.c); c.setAttribute('stroke-width','3');
      c.setAttribute('fill',g.c); c.setAttribute('fill-opacity','0.15');
      svg.appendChild(c);
    } else if(g.t==='p'&&g.poly&&g.poly.length){
      var pts=g.poly.map(function(pp){ var s=geoToScreen(pp[0],pp[1]); return s.x+','+s.y; }).join(' ');
      var poly=document.createElementNS('http://www.w3.org/2000/svg','polygon');
      poly.setAttribute('points',pts);
      poly.setAttribute('stroke',g.c); poly.setAttribute('stroke-width','3');
      poly.setAttribute('fill',g.c); poly.setAttribute('fill-opacity','0.15');
      svg.appendChild(poly);
    }
  });
}

// --- موقعیت کاربر ---
function renderMe(){
  var me=document.getElementById('me');
  if(!POS){me.style.display='none';return;}
  var p=geoToScreen(POS.lat,POS.lng);
  me.style.display='block';
  me.style.left=p.x+'px'; me.style.top=p.y+'px';
  var acc=POS.acc||20;
  var mpp=156543.03*Math.cos(POS.lat*Math.PI/180)/Math.pow(2,zoom);
  document.getElementById('info').textContent=(OFFLINE_MODE?'نقشه آفلاین • ':'')+'دقت: '+Math.round(acc)+' متر';
}

window.khSetPosition=function(next){
  if(next&&(!Number.isFinite(next.lat)||!Number.isFinite(next.lng)))return;
  var moved=next&&(!POS||next.lat!==POS.lat||next.lng!==POS.lng);
  POS=next;
  if(moved&&!userMovedMap){var center=clampCenter(next.lat,next.lng);cy=center.lat;cx=center.lng;render();}
  else renderMe();
};

window.khSetFences=function(next){
  if(!Array.isArray(next)||JSON.stringify(next)===JSON.stringify(FENCES))return;
  FENCES=next;
  if(!POS&&!userMovedMap&&next.length){
    var f=next[0],p=f.t==='c'?[f.lat,f.lng]:f.poly&&f.poly[0];
    if(p){var c=clampCenter(+p[0],+p[1]);cx=c.lng;cy=c.lat;render();return;}
  }
  renderFences();
};
window.khSetOffline=function(next){
  if(OFFLINE_MODE===!!next)return;
  OFFLINE_MODE=!!next;renderMe();retryMissingTiles();
};
window.khRefreshMap=function(next,recenter){
  if(next&&Number.isFinite(next.lat)&&Number.isFinite(next.lng))POS=next;
  if(recenter&&POS){userMovedMap=false;var c=clampCenter(POS.lat,POS.lng);cx=c.lng;cy=c.lat;render();}
  else renderMe();
  retryMissingTiles();
};
function render(){ renderTiles(); renderFences(); renderMe(); }

// --- تبدیل tile ↔ latLng ---
function tileXToLng(tx,z){ return tx/Math.pow(2,z)*360-180; }
function tileYToLat(ty,z){ var n=Math.PI-2*Math.PI*ty/Math.pow(2,z); return 180/Math.PI*Math.atan(0.5*(Math.exp(n)-Math.exp(-n))); }
// Keep map centers valid worldwide. A fixed Mashhad box displaced users and
// authorized lines elsewhere in the country back to Mashhad.
function clampCenter(lat,lng){ return {lat:Math.max(-85,Math.min(85,Number(lat)||0)),lng:Math.max(-180,Math.min(180,Number(lng)||0))}; }
// --- pan با لمس (محاسبهٔ صحیح درجه/پیکسل از سیستم tile) ---
var touch0=null, startTx, startTy;
document.addEventListener('touchstart',function(e){ if(e.touches.length===1){
  userMovedMap=true;
  touch0={x:e.touches[0].clientX,y:e.touches[0].clientY};
  startTx=lngToTileX(cx,zoom); startTy=latToTileY(cy,zoom);
} },{passive:true});
document.addEventListener('touchmove',function(e){ if(e.touches.length===1&&touch0){
  var dx=e.touches[0].clientX-touch0.x, dy=e.touches[0].clientY-touch0.y;
  // هر پیکسل = 1/256 واحد tile
  var newTx=startTx - dx/256, newTy=startTy - dy/256;
  var clamped=clampCenter(tileYToLat(newTy,zoom), tileXToLng(newTx,zoom));
  cy=clamped.lat; cx=clamped.lng; render();
} },{passive:true});

// --- zoom ---
function changeZoom(d){ userMovedMap=true;zoom=Math.max(10,Math.min(19,zoom+d)); tileEls={}; document.getElementById('osm').innerHTML=''; render(); }
function fitAllFences(){
  userMovedMap=true;
  var pts=[];
  FENCES.forEach(function(f){if(f.t==='p'&&Array.isArray(f.poly))f.poly.forEach(function(p){if(Number.isFinite(+p[0])&&Number.isFinite(+p[1]))pts.push([+p[0],+p[1]]);});
  else if(f.t==='c'&&Number.isFinite(f.lat)&&Number.isFinite(f.lng)){var dlat=(f.r||150)/111320,dlng=dlat/Math.max(.2,Math.cos(f.lat*Math.PI/180));pts.push([f.lat-dlat,f.lng-dlng],[f.lat+dlat,f.lng+dlng]);}});
  if(!pts.length)return;
  var la=pts.map(function(p){return p[0]}),lo=pts.map(function(p){return p[1]});
  cy=(Math.min.apply(null,la)+Math.max.apply(null,la))/2;cx=(Math.min.apply(null,lo)+Math.max.apply(null,lo))/2;
  for(var z=18;z>=10;z--){var dx=(lngToTileX(Math.max.apply(null,lo),z)-lngToTileX(Math.min.apply(null,lo),z))*256;
    var dy=(latToTileY(Math.min.apply(null,la),z)-latToTileY(Math.max.apply(null,la),z))*256;
    if(dx<W*.78&&dy<H*.68){zoom=z;break;}}
  render();
}

// When neither a device fix nor an authorized fence exists, use a Mashhad
// fallback. In normal use the first authorized fence is the map center.
var initClamped=clampCenter(cy,cx); cy=initClamped.lat; cx=initClamped.lng;
render();
</script></body></html>`;
}

function normalizeMapFences(line){
  return (line?.geofences || []).map((g) => {
    if (g.type === 'circle' && g.center_lat != null) return { t: 'c', lat: +g.center_lat, lng: +g.center_lng, r: +g.radius_m || 150, c: g.color || '#0d7a5f' };
    if (g.type === 'polygon' && g.polygon) { let p = g.polygon; try { if (typeof p === 'string') p = JSON.parse(p); } catch { p = []; } return { t: 'p', poly: p, c: g.color || '#0d7a5f' }; }
    return null;
  }).filter(Boolean);
}

const s = StyleSheet.create({
  shiftSummaryRow:{flexDirection:'row-reverse',gap:10,marginVertical:12},
  shiftSummaryItem:{flex:1,backgroundColor:'#fff',borderRadius:19,borderWidth:1,borderColor:'#dceae2',padding:16,alignItems:'center',elevation:1},
  shiftSummaryValue:{fontFamily:FONT.bold,fontSize:19,color:C.brand},
  shiftSummaryLabel:{fontFamily:FONT.regular,fontSize:13,color:C.muted,marginTop:5},
  shiftTypeHint:{fontFamily:FONT.bold,color:C.ink,textAlign:'right',marginVertical:9,fontSize:13},
  shiftModernCard:{backgroundColor:'#fff',borderRadius:19,borderWidth:1,borderColor:'#dceae2',marginBottom:11,overflow:'hidden',elevation:1},
  shiftLeaveCard:{borderColor:'#c89b3c',borderWidth:1.5},
  shiftCoverCard:{borderColor:'#13866d',borderWidth:1.5},
  shiftLeaveNotice:{backgroundColor:'#fff6de',borderColor:'#eacb78',borderWidth:1,borderRadius:12,padding:12,gap:4},
  shiftLeaveNoticeTitle:{fontFamily:FONT.bold,color:'#80530c',fontSize:14,textAlign:'right'},
  shiftLeaveNoticeText:{fontFamily:FONT.regular,color:'#80530c',fontSize:12,textAlign:'right',lineHeight:22},
  shiftCoverNotice:{backgroundColor:'#eaf8f2',borderColor:'#9dcfbc',borderWidth:1,borderRadius:12,padding:12,gap:4},
  shiftCoverNoticeTitle:{fontFamily:FONT.bold,color:'#08694c',fontSize:14,textAlign:'right'},
  shiftCoverNoticeText:{fontFamily:FONT.regular,color:'#12664d',fontSize:12,textAlign:'right',lineHeight:22},
  shiftTodayCard:{borderColor:C.brand,borderWidth:1.5},
  shiftModernHead:{flexDirection:'row-reverse',alignItems:'center',padding:13,gap:10,minHeight:76},
  shiftModernDate:{fontFamily:FONT.bold,fontSize:13,color:C.ink,textAlign:'right'},
  shiftModernMeta:{fontFamily:FONT.regular,fontSize:13,color:C.muted,marginTop:5,textAlign:'right'},
  shiftModernPill:{backgroundColor:'#eaf5f1',borderRadius:10,paddingHorizontal:10,paddingVertical:8},
  shiftModernPillText:{fontFamily:FONT.bold,color:C.brand,fontSize:11},
  shiftDetails:{borderTopWidth:1,borderColor:'#edf1f3',padding:13,gap:10},
  shiftDetailHeading:{fontFamily:FONT.bold,color:C.ink,fontSize:13,textAlign:'right'},
  shiftDetailEmpty:{fontFamily:FONT.regular,color:C.muted,fontSize:12,textAlign:'right'},
  shiftIntervalRow:{backgroundColor:'#f4f8f7',borderRadius:11,padding:12,gap:6},
  shiftIntervalLabel:{fontFamily:FONT.bold,color:C.brand,fontSize:13,textAlign:'right'},
  shiftIntervalTimes:{fontFamily:FONT.bold,color:C.ink,fontSize:13,textAlign:'right'},
  shiftTrafficGrid:{flexDirection:'row-reverse',flexWrap:'wrap',gap:6,marginTop:4},
  shiftTrafficCell:{flexBasis:'47%',flexGrow:1,backgroundColor:C.paper,borderRadius:8,padding:8,alignItems:'flex-end'},
  shiftTrafficLabel:{fontFamily:FONT.regular,color:C.muted,fontSize:12,textAlign:'right'},
  shiftTrafficValue:{fontFamily:FONT.bold,color:C.ink,fontSize:13,textAlign:'right',marginTop:3},
  shiftTrafficOverall:{backgroundColor:'#edf5f2',borderRadius:9,padding:10,alignItems:'flex-end'},
  shiftDetailFooter:{flexDirection:'row-reverse',justifyContent:'space-between',flexWrap:'wrap',gap:10,marginTop:3},
  shiftDetailFooterText:{fontFamily:FONT.regular,color:C.muted,fontSize:11},
  perfDangerCard:{borderColor:'#f3d5d5',backgroundColor:'#fffafa'},
  dailySessionsPanel:{backgroundColor:'#fff',borderWidth:1,borderColor:'#dceae2',borderRadius:20,padding:15,marginTop:14,marginBottom:12,elevation:1},
  dailySessionsHeader:{flexDirection:'row-reverse',alignItems:'center',gap:8,marginBottom:12},
  dailySessionsTitle:{flex:1,fontFamily:FONT.bold,fontSize:15,color:C.ink,textAlign:'right'},
  dailySessionsCount:{fontFamily:FONT.bold,fontSize:11,color:C.brand,backgroundColor:'#e8f5ee',paddingHorizontal:10,paddingVertical:6,borderRadius:10},
  dailySessionsEmpty:{fontFamily:FONT.regular,color:C.muted,fontSize:12,textAlign:'center',paddingVertical:15},
  dailySessionCard:{borderRadius:14,borderWidth:1,borderColor:'#e8edf0',backgroundColor:'#fafcfd',padding:12,marginBottom:9},
  dailySessionHead:{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',marginBottom:12},
  dailySessionIndex:{fontFamily:FONT.bold,color:C.ink,fontSize:13},
  dailySessionState:{fontFamily:FONT.bold,color:C.brand,fontSize:11},
  dailySessionOpen:{color:'#b7791f'},
  dailySessionTimes:{flexDirection:'row-reverse',alignItems:'center',gap:10},
  dailySessionTimeBox:{flex:1,alignItems:'center',backgroundColor:'#fff',borderRadius:11,paddingVertical:11,paddingHorizontal:5},
  dailySessionTimeLabel:{fontFamily:FONT.regular,color:C.muted,fontSize:13},
  dailySessionTimeValue:{fontFamily:FONT.bold,color:C.ink,fontSize:20,marginTop:5},
  presenceHero:{flexDirection:'row-reverse',alignItems:'center',gap:10,backgroundColor:'#fff',borderWidth:1,borderColor:C.line,borderRadius:19,padding:14,marginBottom:14,elevation:1},
  presenceHeroIcon:{width:47,height:47,borderRadius:14,backgroundColor:'#e7f4ee',alignItems:'center',justifyContent:'center'},
  presenceHeroText:{flex:1,minWidth:0,alignItems:'flex-end'},
  presenceHeroTitle:{fontFamily:FONT.bold,fontSize:15,color:C.ink,textAlign:'right'},
  presenceHeroSub:{fontFamily:FONT.regular,fontSize:11,color:C.muted,textAlign:'right',lineHeight:18,marginTop:4},
  presenceBadge:{backgroundColor:'#e4f5ec',borderRadius:9,paddingVertical:7,paddingHorizontal:9},
  presenceBadgeIdle:{backgroundColor:'#eef1f6'},
  presenceBadgeText:{fontFamily:FONT.bold,fontSize:10,color:C.brand},
  sectionHeading:{flexDirection:'row-reverse',alignItems:'center',gap:7,marginBottom:9},
  sectionHeadingText:{fontFamily:FONT.bold,color:C.ink,fontSize:14,textAlign:'right'},
  lineTitleRow:{flexDirection:'row-reverse',alignItems:'center',gap:8,marginBottom:8},
  timerHeading:{flexDirection:'row-reverse',alignItems:'center',gap:7},
  actionArea:{backgroundColor:'#fff',borderWidth:1,borderColor:C.line,borderRadius:18,padding:13,marginTop:13},
  actionHeading:{flexDirection:'row-reverse',alignItems:'center',gap:8},
  actionTitle:{fontFamily:FONT.bold,color:C.ink,fontSize:14},
  actionHint:{fontFamily:FONT.regular,color:C.muted,fontSize:13,textAlign:'right',marginTop:7},
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.paper },  checkTabs: { flexDirection:'row-reverse',flexWrap:'wrap', backgroundColor:'#e5f3eb', borderBottomWidth:1, borderBottomColor:'#cfe6d8', paddingHorizontal:12, paddingTop:12, paddingBottom:11, gap:8 },
  checkTab: { flex:1, minHeight:48, borderRadius:16, alignItems:'center', justifyContent:'center', borderWidth:1, borderColor:'#d1e6da', backgroundColor:'#fff' },
  checkTabOn: { backgroundColor:'#075f51', borderColor:'#075f51',elevation:2 }, checkTabTxt:{fontFamily:FONT.bold,fontSize:12,color:C.ink}, checkTabTxtOn:{color:'#fff'},
  perfNav:{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',backgroundColor:'#fff',borderRadius:17,padding:11,borderWidth:1,borderColor:C.line},
  perfNavBtn:{paddingVertical:9,paddingHorizontal:10},perfNavTxt:{fontFamily:FONT.bold,fontSize:12,color:C.brand},perfDate:{fontFamily:FONT.bold,fontSize:13,color:C.ink},perfActions:{backgroundColor:'#fff',borderWidth:1,borderColor:C.line,borderRadius:14,padding:14,marginTop:10},perfActionTitle:{fontFamily:FONT.bold,fontSize:13,color:C.ink,textAlign:'right'},perfActionHint:{fontFamily:FONT.regular,fontSize:13,color:C.muted,textAlign:'right',marginTop:5,lineHeight:20},perfActionRow:{flexDirection:'row-reverse',gap:8,marginTop:10},perfActionLeave:{flex:1,backgroundColor:'#e7f3ee',borderWidth:1,borderColor:C.brand,borderRadius:12,paddingVertical:12,alignItems:'center'},perfActionManual:{flex:1,backgroundColor:'#eef4ff',borderWidth:1,borderColor:'#3b5bd6',borderRadius:12,paddingVertical:12,alignItems:'center'},perfActionIcon:{fontSize:17},perfActionLeaveTxt:{fontFamily:FONT.bold,fontSize:12,color:C.brand,marginTop:4},perfActionManualTxt:{fontFamily:FONT.bold,fontSize:12,color:'#3b5bd6',marginTop:4},
  perfTitleEmpty:{fontFamily:FONT.bold,fontSize:15,color:C.ink,textAlign:'center'},
  perfHero:{backgroundColor:C.brand,borderRadius:16,padding:16,marginTop:10},perfTitle:{fontFamily:FONT.bold,fontSize:19,color:'#fff',textAlign:'right'},perfShift:{fontFamily:FONT.regular,fontSize:12,color:'#dcefe9',marginTop:4,textAlign:'right'},
  perfGrid:{flexDirection:'row-reverse',flexWrap:'wrap',justifyContent:'space-between',marginTop:10},perfCard:{width:'48.5%',backgroundColor:'#fff',borderWidth:1,borderColor:C.line,borderRadius:14,padding:13,marginBottom:9},perfValue:{fontFamily:FONT.bold,fontSize:20,color:C.brand,textAlign:'left'},perfLabel:{fontFamily:FONT.bold,fontSize:13,color:C.ink,textAlign:'right',marginTop:5},perfCardWide:{backgroundColor:'#fff',borderWidth:1,borderColor:C.line,borderRadius:14,padding:14,marginTop:2},perfStatus:{fontFamily:FONT.bold,fontSize:14,color:C.brand,textAlign:'right',marginTop:6},perfHint:{fontFamily:FONT.regular,fontSize:13,color:C.muted,textAlign:'right',marginTop:4},
  shiftHero:{backgroundColor:C.brand,borderRadius:16,padding:16,marginBottom:10},shiftHeroTitle:{fontFamily:FONT.bold,fontSize:19,color:'#fff',textAlign:'right'},shiftHeroSub:{fontFamily:FONT.regular,fontSize:12,color:'#dcefe9',textAlign:'right',marginTop:4},
  shiftCard:{backgroundColor:'#fff',borderRadius:14,marginBottom:10,minHeight:90,borderWidth:1,borderColor:C.line,flexDirection:'row-reverse',alignItems:'center',padding:12,elevation:2,shadowColor:'#000',shadowOpacity:.08,shadowRadius:7,shadowOffset:{width:0,height:3}},shiftAccent:{width:9,height:'100%',minHeight:64,borderRadius:8,backgroundColor:'#b78be0',marginLeft:10},shiftDate:{fontFamily:FONT.bold,fontSize:15,color:C.ink,textAlign:'right'},shiftDateLight:{fontFamily:FONT.regular,fontSize:12,color:C.muted},shiftMeta:{fontFamily:FONT.regular,fontSize:13,color:C.muted,textAlign:'right',marginTop:6},shiftMinutes:{fontFamily:FONT.bold,fontSize:13,color:C.ink,minWidth:72,textAlign:'left'},

  label: { fontFamily: FONT.bold, fontSize: 14, color: C.ink, textAlign: 'right', marginTop: 8, marginBottom: 6 },
  muted: { fontFamily: FONT.regular, color: C.muted, fontSize: 13, textAlign: 'center' },
  hint: { fontFamily: FONT.regular, color: C.muted, fontSize: 13, textAlign: 'right', marginTop: 6 },
  autoLineBox: { padding: 14, borderRadius: 17, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, marginBottom: 10 },
  autoLineTitle: { fontFamily: FONT.bold, color: C.ink, fontSize: 15, textAlign: 'right', flexShrink:1 },
  lineChip: { paddingVertical: 7, paddingHorizontal: 16, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, marginLeft: 8 },
  lineChipOn: { backgroundColor: C.brand, borderColor: C.brand },
  lineChipTxt: { fontFamily: FONT.regular, color: C.ink, fontSize: 13 },
  lineChipTxtOn: { color: '#fff', fontFamily: FONT.bold },
  mapBox: { height: 330, position:'relative', borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: C.line, marginBottom: 14, backgroundColor: '#eaf1ef', elevation: 2 },
  mapFullScreen:{borderRadius:0,borderWidth:0,marginBottom:0,elevation:0},
  mapOverlayTop: { position:'absolute',top:12,left:12,right:12,zIndex:2,alignItems:'center',gap:8 },
  mapInfoColumn:{alignSelf:'stretch',marginLeft:60,alignItems:'center',gap:8},
  mapLineGlass:{maxWidth:'100%',minHeight:42,flexDirection:'row-reverse',alignItems:'center',gap:7,paddingHorizontal:14,backgroundColor:'rgba(255,255,255,.88)',borderWidth:1,borderColor:'rgba(255,255,255,.8)',borderRadius:15},
  mapLineGlassText:{fontFamily:FONT.bold,fontSize:13,color:C.ink,flexShrink:1},
  mapTimerGlass:{width:'100%',maxWidth:355,paddingHorizontal:15,paddingVertical:11,borderRadius:19,backgroundColor:'rgba(255,255,255,.84)',borderWidth:1,borderColor:'rgba(255,255,255,.94)',elevation:4,shadowColor:'#17352f',shadowOpacity:.13,shadowRadius:9},
  mapTimerHead:{flexDirection:'row-reverse',alignItems:'center',justifyContent:'center',gap:8},
  mapTimerTimeWrap:{flexDirection:'row-reverse',alignItems:'baseline',gap:10},
  mapTimerCaption:{fontFamily:FONT.bold,fontSize:13,color:C.slate},
  mapTimerValue:{fontFamily:FONT.bold,fontSize:23,color:C.brand,letterSpacing:.5},
  mapTimerDivider:{height:1,backgroundColor:'rgba(7,93,77,.14)',marginVertical:7},
  mapTimerDetails:{flexDirection:'row-reverse',alignItems:'center',justifyContent:'center',gap:7},
  mapTimerDuty:{fontFamily:FONT.bold,fontSize:12,color:C.ink,textAlign:'center',flexShrink:1},
  mapTimerSource:{fontFamily:FONT.regular,fontSize:9,color:C.muted,textAlign:'center',marginTop:5},
  mapGlassStatus: { maxWidth:'100%', minHeight:48, flexDirection:'row-reverse',alignItems:'center',justifyContent:'center',gap:8,paddingHorizontal:15,paddingVertical:9,backgroundColor:'rgba(255,255,255,0.94)',borderColor:'rgba(255,255,255,0.96)',borderWidth:1,borderRadius:17,elevation:4,shadowColor:'#17352f',shadowOpacity:0.16,shadowRadius:9 },
  mapStatusText: {flexShrink:1,fontFamily:FONT.bold,fontSize:12,color:C.ink,textAlign:'right',lineHeight:19},
  mapOverlayBottom: {position:'absolute',left:12,right:12,bottom:14,zIndex:2,gap:9},
  mapToolsRow:{flexDirection:'row-reverse',alignItems:'center',justifyContent:'center',gap:6},
  mapMethodGroup: {flexDirection:'row-reverse',alignItems:'center',gap:3,backgroundColor:'rgba(255,255,255,0.82)',padding:4,borderRadius:15,elevation:3},
  mapMethodButton: {minWidth:57,minHeight:48,paddingHorizontal:6,flexDirection:'column',alignItems:'center',justifyContent:'center',gap:1,borderRadius:11},
  mapMethodActive: {backgroundColor:C.brand},
  mapMethodLabel: {fontFamily:FONT.bold,fontSize:13,color:C.brand},
  mapToolButton:{minWidth:65,minHeight:55,paddingHorizontal:7,borderRadius:14,alignItems:'center',justifyContent:'center',gap:3,backgroundColor:'rgba(255,255,255,.86)',borderWidth:1,borderColor:'rgba(255,255,255,.9)',elevation:2},
  mapToolSelected:{backgroundColor:'rgba(221,246,234,.95)',borderColor:C.brand},
  mapToolLabel:{fontFamily:FONT.bold,fontSize:13,color:C.brand},
  mapSliderGlass:{backgroundColor:'rgba(255,255,255,.78)',borderWidth:1,borderColor:'rgba(255,255,255,.9)',borderRadius:23,paddingHorizontal:12,paddingTop:8,paddingBottom:2,elevation:3},
  mapSliderHeading:{flexDirection:'row-reverse',alignItems:'center',justifyContent:'center',gap:7},
  mapSliderTitle:{fontFamily:FONT.bold,fontSize:12,color:C.ink},
  mapElapsed:{fontFamily:FONT.bold,fontSize:12,color:C.brand,marginLeft:6},
  mapRefreshRow:{position:'absolute',bottom:174,left:0,gap:8},
  mapRefreshButton: {width:50,height:50,alignItems:'center',justifyContent:'center',borderRadius:15,backgroundColor:'rgba(255,255,255,0.95)',elevation:3},
  refreshPosBtn: { backgroundColor: '#e7f3ee', borderWidth: 1, borderColor: '#b6dccc', borderRadius: 14, paddingVertical: 12, alignItems: 'center',justifyContent:'center',flexDirection:'row-reverse',gap:8, marginBottom: 10 },
  refreshPosTxt: { color: C.brand, fontFamily: FONT.bold, fontSize: 13 },
  distRow: { padding: 13, borderRadius: 14, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, marginBottom: 12,flexDirection:'row-reverse',alignItems:'center',justifyContent:'center',gap:8 },
  distTxt: { fontFamily: FONT.regular, color: C.ink, fontSize: 14, textAlign: 'center' },
  timerBox: { alignItems: 'center', padding: 16, borderRadius: 18, backgroundColor: '#e7f3ee',borderWidth:1,borderColor:'#c9e6d8', marginBottom: 12 },
  reminderCard: { flexDirection:'row-reverse', alignItems:'center', backgroundColor:'#fff', borderWidth:1, borderColor:C.line, borderRadius:14, padding:14, marginBottom:12 },
  reminderTextWrap: { flex:1, minWidth:0 },
  reminderTitle: { fontFamily:FONT.bold, color:C.ink, fontSize:14, textAlign:'right' },
  reminderHint: { fontFamily:FONT.regular, color:C.muted, fontSize:13, lineHeight:20, textAlign:'right', marginTop:4 },
  reminderCheckbox: { width:28, height:28, borderRadius:8, borderWidth:2, borderColor:'#cfd8e3', backgroundColor:'#f8fafc', alignItems:'center', justifyContent:'center', marginRight:12 },
  reminderCheckboxOn: { backgroundColor:C.brand, borderColor:C.brand },
  reminderCheck: { color:'#fff', fontFamily:FONT.bold, fontSize:16 },
  timerLabel: { fontFamily: FONT.regular, color: C.brand2, fontSize: 13 },
  timerSub: { fontFamily: FONT.bold, fontSize: 13, textAlign: 'center' },
  timerHint: { fontFamily: FONT.regular, fontSize: 13, color: C.muted, textAlign: 'center', marginTop: 4 },
  warnText: { fontFamily: FONT.bold, color: C.danger, fontSize: 12, textAlign: 'center', marginTop: 4 },
  handoverBtn: { backgroundColor: '#fff7ed', borderWidth: 1, borderColor: '#f59e0b', borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 10 },
  handoverTxt: { fontFamily: FONT.bold, color: '#b45309', fontSize: 14 },
  qrBox: { backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, marginTop: 10 },
  qrTitle: { fontFamily: FONT.bold, color: C.ink, textAlign: 'center', marginBottom: 6 },
  qrCode: { fontFamily: FONT.bold, color: C.brand, textAlign: 'center', direction: 'ltr' },
  timer: { fontFamily: FONT.bold, color: C.brand, fontSize: 34, letterSpacing: 1, marginTop: 5 },
  methodRow: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  mChip: { paddingVertical: 7, paddingHorizontal: 14, borderRadius: 18, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line },
  mChipOn: { backgroundColor: C.ink, borderColor: C.ink },
  mChipTxt: { fontFamily: FONT.regular, color: C.ink, fontSize: 12.5 },
  mChipTxtOn: { color: '#fff', fontFamily: FONT.bold },
  readBtn: { backgroundColor: '#eef4ff', borderWidth: 1, borderColor: '#3b5bd6', borderRadius: 11, paddingVertical: 11, alignItems: 'center',justifyContent:'center',flexDirection:'row-reverse',gap:7, marginTop: 8 },
  readBtnTxt: { color: '#3b5bd6', fontFamily: FONT.bold, fontSize: 13 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 11, padding: 12, fontFamily: FONT.regular, fontSize: 14, textAlign: 'right', color: C.ink, marginTop: 4 },
  scanClose: { position: 'absolute', bottom: 30, alignSelf: 'center', backgroundColor: '#fff', paddingVertical: 12, paddingHorizontal: 30, borderRadius: 24 },
  scanCloseTxt: { fontFamily: FONT.bold, color: C.ink, fontSize: 14 },
});

const ss = StyleSheet.create({
  track: { height: 68, borderRadius: 34, borderWidth: 1.5, justifyContent: 'center', alignItems: 'center', marginTop: 18, marginBottom: 8, overflow: 'hidden', shadowColor: '#17352f', shadowOpacity: 0.10, shadowRadius: 10, elevation: 2 },
  trackTxt: { fontFamily: FONT.bold, fontSize: 15 },
  thumb: { position: 'absolute', right: 4, width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center' },
  thumbTxt: { color: '#fff', fontSize: 24, fontWeight: '700' },
});


const presenceStatus = {
  done: ['انجام‌شده', '#17634b', '#e6f5ed'],
  queued: ['انجام‌شده (در صف ارسال)', '#17634b', '#e6f5ed'],
  pending: ['در انتظار انجام', '#704500', '#fff1d5'],
  missed: ['انجام‌نشده', '#9b2929', '#fceaea'],
};

function CheckInPresenceTab(){
  const {user:owner}=useAuth();
  const [items,setItems]=useState([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState(false);
  const [refresh,setRefresh]=useState(0);
  useFocusEffect(useCallback(()=>{setRefresh(value=>value+1);},[]));
  useEffect(()=>{
    let active=true;
    setLoading(true);
    setError(false);
    (async()=>{
      const local=await localPresenceCompletions(Number(owner?.id||0));
      let schedule=null;
      try{schedule=JSON.parse(await AsyncStorage.getItem(PRESENCE_LOCAL_SCHEDULE_KEY)||'null')}catch{}
      const today=Date.now();
      const localItems=(Number(schedule?.user_id||0)===Number(owner?.id||0)?(schedule?.items||[]):[]).filter(item=>{
        const date=new Date(item.ts*1000);
        return item.ts*1000<=today && date.toLocaleDateString('en-CA',{timeZone:'Asia/Tehran'})===new Date(today).toLocaleDateString('en-CA',{timeZone:'Asia/Tehran'});
      }).map(item=>({id:item.request_id,request_id:item.request_id,random:true,sent_time:item.slot,status:local[item.request_id]?.status||(item.ts*1000>today?'pending':today<item.ts*1000+item.window_minutes*60000?'pending':'missed')}));
      let server=[];
      try{const data=await request('/my/presence-checks/today',{noStore:true,timeoutMs:7000});server=Array.isArray(data?.items)?data.items:[];}
      catch{if(!localItems.length&&active)setError(true);}
      const day=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Tehran'});
      if(active)setItems(mergePresenceRows(server,localItems,local,owner?.id,day).filter(item=>['done','queued','missed'].includes(item.status)));
    })().catch(()=>{if(active)setError(true)}).finally(()=>{if(active)setLoading(false)});
    return()=>{active=false;};
  },[refresh,owner?.id]);
  return <ScrollView contentContainerStyle={{padding:16,gap:12}}>
    <Text accessibilityRole="header" style={{fontFamily:FONT.bold,fontSize:20,color:C.ink,textAlign:'right'}}>صحت‌سنجی‌های امروز</Text>
    <TouchableOpacity accessibilityRole="button" accessibilityState={{disabled:loading}} disabled={loading}
      style={[s.checkTab,{flex:0,alignSelf:'flex-end',paddingHorizontal:16}]} onPress={()=>setRefresh(value=>value+1)}>
      <Text style={s.checkTabTxt}>به‌روزرسانی</Text>
    </TouchableOpacity>
    {loading||error||items.length===0 ? <Text accessibilityLiveRegion="polite" style={{fontFamily:FONT.regular,fontSize:14,color:C.ink,textAlign:'right'}}>
      {loading?'در حال دریافت درخواست‌ها…':error?'دریافت فهرست ناموفق بود. دوباره تلاش کنید.':'امروز درخواستی برای شما ارسال نشده است.'}
    </Text> : items.map(item=>{
      const [label,color,backgroundColor]=presenceStatus[item.status]??presenceStatus.pending;
      return <View key={item.id} style={{padding:14,borderRadius:16,borderWidth:1,borderColor:C.line,backgroundColor:'#fff',gap:8}}>
        <Text style={{fontFamily:FONT.bold,fontSize:18,color:C.ink,textAlign:'right'}}>{faNum(item.sent_time)}</Text>
        <Text style={{fontFamily:FONT.regular,fontSize:14,color:C.ink,textAlign:'right'}}>{item.immediate?'درخواست فوری':'درخواست عادی'}</Text>
        <Text style={{fontFamily:FONT.bold,fontSize:13,color,backgroundColor,borderRadius:10,alignSelf:'flex-end',paddingHorizontal:10,paddingVertical:5}}>{label}</Text>
      </View>;
    })}
  </ScrollView>;
}

function CheckInScreen(){
  const {width,fontScale}=useWindowDimensions();
  const tabColumns=width/Math.max(1,fontScale)<300?2:4;
  const tabWidth=(width-24-8*(tabColumns-1))/tabColumns;
  const [tab,setTab]=useState('checkin');
  const [viewportHeight,setViewportHeight]=useState(0);
  return <View style={{flex:1,backgroundColor:C.paper}}><View style={s.checkTabs}>{[['checkin','ثبت حضور'],['performance','کارکرد روزانه'],['shift','شیفت کاری'],['presence','صحت‌سنجی']].map(([k,l])=><TouchableOpacity key={k} accessibilityRole="tab" accessibilityLabel={l} accessibilityState={{ selected: tab===k }} style={[s.checkTab,{flex:undefined,width:tabWidth},tab===k&&s.checkTabOn]} onPress={()=>setTab(k)}><Text style={[s.checkTabTxt,{textAlign:'center'},tab===k&&s.checkTabTxtOn]}>{l}</Text></TouchableOpacity>)}</View><View style={{flex:1,minHeight:0}} onLayout={e=>{const height=Math.round(e.nativeEvent.layout.height);setViewportHeight(current=>current===height?current:height);}}>{tab==='checkin'?<CheckInCore viewportHeight={viewportHeight}/>:tab==='performance'?<CheckInPerformanceTab/>:tab==='shift'?<CheckInShiftTab/>:<CheckInPresenceTab/>}</View></View>;
}

export default CheckInScreen;
