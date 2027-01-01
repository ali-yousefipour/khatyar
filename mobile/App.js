import React from 'react';
import { lazyScreen } from './src/lazyScreen';
import { afterUiReady } from './src/androidCompat';
import { Text, TouchableOpacity } from './src/components/AppText';
import DetailPageHeader from './src/components/DetailPageHeader';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { I18nManager, View, AppState, DeviceEventEmitter, KeyboardAvoidingView, Platform, Dimensions, StyleSheet, Modal, AccessibilityInfo, findNodeHandle } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as Font from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from './src/auth';
import { RadioProvider } from './src/radio/RadioContext';
import StartupPermissions from './src/StartupPermissions';
import FirstSetupScreen from './src/FirstSetupScreen';
import PeriodicRenewScreen from './src/PeriodicRenewScreen';
import { loadApiBase } from './src/config';
import { C, FONT } from './src/theme';
import OfflineBanner from './src/OfflineBanner';
import { FontScaleProvider } from './src/fontscale';
import { ThemeProvider } from './src/themeContext';
import ErrorBoundary from './src/ErrorBoundary';
import GpsGuard from './src/GpsGuard';
import MaintenanceGuard from './src/MaintenanceGuard';
import SecurityGuard from './src/SecurityGuard';
import BatteryOptimizationGate from './src/BatteryOptimization';
import ShiftTrackingGate from './src/ShiftTrackingGate';
import PermissionGuard from './src/PermissionGuard';
import ActivityIndicator from './src/components/PulseLoadingIndicator';
import StartupGate from './src/StartupGate';
import PresenceGate from './src/PresenceGate';
import PresenceCheckWizard from './src/PresenceCheckWizard';
import CovertSelfie from './src/CovertSelfie';
import CovertScreenshot from './src/covertScreenshot';
import UpdateScreen from './src/screens/UpdateScreen';
import { checkVersion } from './src/update';
import * as Network from 'expo-network';
import { request, flushQueuedRequests, loadMobileBootstrap } from './src/api';
import {applyBootstrapConfig} from './src/appconfig';
import {SUBSCRIPTION_STATUS_CACHE_MS,SUBSCRIPTION_OFFLINE_TTL_MS,isSubscriptionSnapshotUsable,normalizeSubscriptionStatus,subscriptionAllowsAccess,subscriptionSnapshotSavedAt} from './src/subscriptionGate';
import {refreshSearchCache,scheduleSearchCacheRefresh} from './src/linecache';
import LoginScreen from './src/screens/LoginScreen';
import DashboardScreen from './src/screens/DashboardScreen';
const CustomFieldsScreen=lazyScreen(() => require('./src/screens/CustomFieldsScreen').default);
const OutageScreen=lazyScreen(() => require('./src/screens/OutageScreen').default);
const SearchScreen=lazyScreen(() => require('./src/screens/SearchScreen').default);
const DriverScreen=lazyScreen(() => require('./src/screens/DriverScreen').default);
const DebtScreen=lazyScreen(() => require('./src/screens/DebtScreen').default);
const ChecklistScreen=lazyScreen(() => require('./src/screens/ChecklistScreen').default);
const NoticeScreen=lazyScreen(() => require('./src/screens/NoticeScreen').default);
const ReportsScreen=lazyScreen(() => require('./src/screens/ReportsScreen').default);
const SmsScreen=lazyScreen(() => require('./src/screens/SmsScreen').default);
const BotMessageScreen=lazyScreen(() => require('./src/screens/BotMessageScreen').default);
const RequestsScreen=lazyScreen(() => require('./src/screens/RequestsScreen').default);
const RequestInboxScreen=lazyScreen(() => require('./src/screens/RequestScreens').RequestInboxScreen);
const WorkSummaryScreen=lazyScreen(() => require('./src/screens/RequestScreens').WorkSummaryScreen);
const SalarySlipsScreen=lazyScreen(() => require('./src/screens/RequestScreens').SalarySlipsScreen);
const CheckInScreen=lazyScreen(() => require('./src/screens/CheckInScreen').default);
const FormsScreen=lazyScreen(() => require('./src/screens/FormsScreen').default);
const CulturalScreen=lazyScreen(() => require('./src/screens/CulturalScreen').default);
const WelfareScreen=lazyScreen(() => require('./src/screens/WelfareScreen').default);
const TempDriversScreen=lazyScreen(() => require('./src/screens/TempDriversScreen').default);
const NotificationsScreen=lazyScreen(() => require('./src/screens/NotificationsScreen').default);
const FieldAlertsScreen=lazyScreen(() => require('./src/screens/FieldAlertsScreen').default);
const OfficialPresenceScreen=lazyScreen(() => require('./src/screens/OfficialPresenceScreen').default);
const MessagesScreen=lazyScreen(() => require('./src/screens/MessagesScreen').default);
const PresentListScreen=lazyScreen(() => require('./src/screens/PresentListScreen').default);
const AttendanceScreen=lazyScreen(() => require('./src/screens/ListScreens').AttendanceScreen);
const PastNoticesScreen=lazyScreen(() => require('./src/screens/ListScreens').PastNoticesScreen);
const PastChecklistsScreen=lazyScreen(() => require('./src/screens/ListScreens').PastChecklistsScreen);
const DriverSmsScreen=lazyScreen(() => require('./src/screens/ListScreens').DriverSmsScreen);
const MySmsScreen=lazyScreen(() => require('./src/screens/ListScreens').MySmsScreen);
const VehicleScreen=lazyScreen(() => require('./src/screens/ListScreens').VehicleScreen);
const ActivityReportScreen=lazyScreen(() => require('./src/screens/ReportListsScreens').ActivityReportScreen);
const ExpInsuranceScreen=lazyScreen(() => require('./src/screens/ReportListsScreens').ExpInsuranceScreen);
const ExpTaxiScreen=lazyScreen(() => require('./src/screens/ReportListsScreens').ExpTaxiScreen);
const ExpOplicScreen=lazyScreen(() => require('./src/screens/ReportListsScreens').ExpOplicScreen);
const TeamReportScreen=lazyScreen(() => require('./src/screens/ReportListsScreens').TeamReportScreen);
const InboxReportsScreen=lazyScreen(() => require('./src/screens/InboxScreen').InboxReportsScreen);
const ReportDetailScreen=lazyScreen(() => require('./src/screens/InboxScreen').ReportDetailScreen);
const ChangePasswordScreen=lazyScreen(() => require('./src/screens/AccountScreens').ChangePasswordScreen);
const ProfileScreen=lazyScreen(() => require('./src/screens/AccountScreens').ProfileScreen);
const EditProfileScreen=lazyScreen(() => require('./src/screens/AccountScreens').EditProfileScreen);
const PersonnelVehicleAssetScreen=lazyScreen(() => require('./src/screens/PersonnelVehicleAssetScreen').default);
const PersonnelVehicleChecklistScreen=lazyScreen(() => require('./src/screens/PersonnelVehicleChecklistScreen').default);
const MapSettingsScreen=lazyScreen(() => require('./src/screens/MapSettingsScreen').default);
const ExpiryNotificationSettingsScreen=lazyScreen(() => require('./src/screens/ExpiryNotificationSettingsScreen').default);
const FieldAlertSettingsScreen=lazyScreen(() => require('./src/screens/FieldAlertSettingsScreen').default);
const ImportTimesScreen=lazyScreen(() => require('./src/screens/ImportTimesScreen').default);
import AppLock from './src/AppLock';
import ScreenCapturePolicy from './src/ScreenCapturePolicy';
const AppLockSettingsScreen=lazyScreen(() => require('./src/screens/AppLockSettingsScreen').default);
const CompanyRequestsDriverGateScreen=lazyScreen(() => require('./src/screens/CompanyRequestsDriverGateScreen').default);
const SubscriptionScreen=lazyScreen(() => require('./src/screens/SubscriptionScreen').default);
const CrashReportsScreen=lazyScreen(() => require('./src/screens/CrashReportsScreen').default);
const LineVisitProgramScreen=lazyScreen(() => require('./src/screens/LineVisitProgramScreen').default);
const MyDailyMissionScreen=lazyScreen(() => require('./src/screens/MyDailyMissionScreen').default);
const RoleDashboardScreen=lazyScreen(() => require('./src/screens/RoleDashboardScreen').default);
const LeaderboardScreen=lazyScreen(() => require('./src/screens/LeaderboardScreen').default);
const InventoryScreen=lazyScreen(() => require('./src/screens/InventoryScreen').default);
const LineLocationScreen=lazyScreen(() => require('./src/screens/LineLocationScreen').default);
const RadioScreen=lazyScreen(() => require('./src/screens/RadioScreen').default);
const HelpScreen=lazyScreen(() => require('./src/screens/HelpScreen').default);
const PrivacyPolicyScreen=lazyScreen(() => require('./src/screens/PrivacyPolicyScreen').default);
const AboutAppScreen=lazyScreen(() => require('./src/screens/AboutAppScreen').default);
const SchoolServiceScreen=lazyScreen(() => require('./src/screens/SchoolServiceScreen').default);
const SettingsScreen=lazyScreen(() => require('./src/screens/SettingsScreen').default);
const AppUpdateCheckScreen=lazyScreen(() => require('./src/screens/SettingsScreen').AppUpdateCheckScreen);
const ComplaintsScreen=lazyScreen(() => require('./src/screens/ComplaintsScreen').default);
const ComplaintDetailScreen=lazyScreen(() => require('./src/screens/ComplaintsScreen').ComplaintDetailScreen);
const StationCaptureScreen=lazyScreen(() => require('./src/screens/StationCaptureScreen').default);
const MyStationsScreen=lazyScreen(() => require('./src/screens/MyStationsScreen').default);
import DrawerMenuScreen from './src/DrawerMenuScreen';
import ScreenFlasher from './src/ScreenFlasher';
import TheftAlarmOverlay, { getTheftAlarmStatus } from './src/TheftAlarmOverlay';
const SendQueueScreen=lazyScreen(() => require('./src/screens/SendQueueScreen').default);
import { setDrawerControlRef, openDrawer as khOpenDrawer } from './src/drawerControl';
import { navigationRef } from './src/navigationRef';
import UnreadBadgeService from './src/UnreadBadgeService';
import { installGlobalCrashHandlers, setCurrentRoute, flushCrashReports } from './src/crashReporter';
import { startAppCacheRetention } from './src/cacheRetention';
import { loadSchoolServiceCache, readSchoolServiceCache } from './src/schoolServiceCache';
import { readAccessCache, refreshAccessCache } from './src/accessCache';
import { readAppItems, refreshAppItems } from './src/appItemPermissions';
const MyAllowedLinesScreen=lazyScreen(() => require('./src/screens/MyAllowedLinesScreen').default);
import { refreshAllowedLines } from './src/allowedLinesCache';
import {cacheProfilePhoto} from './src/profilePhotoCache';
import AppAlertHost from './src/components/AppAlertHost';
try { I18nManager.allowRTL(false); I18nManager.forceRTL(false); I18nManager.swapLeftAndRightInRTL(false); } catch (_) {}
installGlobalCrashHandlers();
SplashScreen.preventAutoHideAsync().catch(() => {});
const Stack=createNativeStackNavigator();
const SCREEN_W=Dimensions.get('window').width;
const SCREEN_H=Dimensions.get('window').height;
const DRAWER_WIDTH=Math.min(320,Math.max(260,Math.round(SCREEN_W*0.70)));
function openDrawer(){ khOpenDrawer(); }
// Use a React-rendered toolbar instead of the native title/menu layout. RootShell
// already reserves Android's status-bar inset; the toolbar must not add it again.
const stackOptions={header:({navigation,options,route})=><DetailPageHeader compact title={options.title||route.name} navigation={navigation} />,headerBackVisible:false};
function DeferredRuntimeServices(){const[stage,setStage]=React.useState(0);const{user}=useAuth();React.useEffect(()=>{let active=true;const timers=[1800,2300,2800,3300].map((d,i)=>setTimeout(()=>active&&setStage(x=>Math.max(x,i+1)),d));const sub=AppState.addEventListener('change',s=>{if(s==='active'&&stage===0)setTimeout(()=>active&&setStage(1),500)});return()=>{active=false;timers.forEach(clearTimeout);try{sub.remove()}catch(_){}}},[]);if(stage<1)return null;return <><ErrorBoundary><GpsGuard/></ErrorBoundary><ErrorBoundary><MaintenanceGuard/></ErrorBoundary>{stage>=3&&<ErrorBoundary><CovertSelfie/></ErrorBoundary>}{stage>=3&&<ErrorBoundary><CovertScreenshot/></ErrorBoundary>}{stage>=4&&<ErrorBoundary><ShiftTrackingGate/></ErrorBoundary>}</>}
function EditProfileWithVehicle({navigation}){const[access,setAccess]=React.useState(null);React.useEffect(()=>{request('/personnel-vehicle-assets.php?op=access',{noStore:true}).then(setAccess).catch(()=>setAccess(null))},[]);return <View style={{flex:1,backgroundColor:C.paper}}><EditProfileScreen navigation={navigation} vehicleAction={access?.allowed?<TouchableOpacity accessibilityRole="button" onPress={()=>navigation.navigate('PersonnelVehicleAsset')} style={{backgroundColor:C.taxi,borderRadius:14,minHeight:48,paddingHorizontal:12,marginBottom:12,justifyContent:'center',alignItems:'center'}}><Text style={{fontFamily:FONT.bold,color:C.taxiInk,fontSize:14}}>مشخصات خودرو یا موتورسیکلت</Text></TouchableOpacity>:null}/></View>}
const restrictedScreenCache = new Map();
function getRestrictedScreenComponent(routeName, ScreenComponent) {
  if (routeName === 'Dashboard' || routeName === 'AppUpdateCheck') return ScreenComponent;
  const existing = restrictedScreenCache.get(routeName);
  if (existing?.source === ScreenComponent) return existing.wrapper;
  const wrapper = (props) => <RestrictedScreen {...props} routeName={routeName} Component={ScreenComponent}/>;
  wrapper.displayName = `Restricted${routeName}`;
  restrictedScreenCache.set(routeName, {source: ScreenComponent, wrapper});
  return wrapper;
}
function RestrictedScreen({routeName,Component,...props}){
  const {user}=useAuth();
  const [access,setAccess]=React.useState(null);
  const scopeKey=[routeName,user?.id,user?.role_id,user?.level,user?.is_admin,user?.role_title].map(value=>String(value??'')).join(':');
  const [authorizedScope,setAuthorizedScope]=React.useState('');
  const [pending,setPending]=React.useState(true);
  const [failure,setFailure]=React.useState(false);
  const [attempt,setAttempt]=React.useState(0);
  React.useEffect(()=>{
    if(!user?.id||routeName==='Dashboard')return undefined;
    let active=true;
    setAccess(null);setAuthorizedScope('');setPending(true);setFailure(false);
    (async()=>{const cached=await readAppItems(user.id);if(!active)return;if(cached!==null){setAccess(cached);setAuthorizedScope(scopeKey);setPending(false);}try{const fresh=await refreshAppItems(user.id);if(active){setAccess(fresh);setAuthorizedScope(scopeKey);setPending(false);setFailure(false);}}catch(error){if(active&&(cached===null||[401,403].includes(Number(error?.status)))){setAccess([]);setAuthorizedScope(scopeKey);setFailure(true);setPending(false);}}})();
    return()=>{active=false};
  },[scopeKey,attempt]);
  if(routeName==='Dashboard')return <Component {...props}/>;
  if(pending||authorizedScope!==scopeKey)return <View style={{flex:1,backgroundColor:C.paper,justifyContent:'center',alignItems:'center',padding:24}}><ActivityIndicator size="large" color={C.brand}/><Text style={{fontFamily:FONT.regular,color:C.muted,marginTop:14,textAlign:'center'}}>در حال بررسی دسترسی این بخش…</Text></View>;
  const routePermitted=routeName==='ExpInsurance'
    ? ['ExpInsurance','ExpTaxi','ExpOplic'].some(item=>access?.includes(item))
    : access?.includes(routeName);
  if(!routePermitted)return <View style={{flex:1,backgroundColor:C.paper,alignItems:'center',justifyContent:'center',padding:24}}><Text style={{fontFamily:FONT.bold,color:C.ink,fontSize:17,textAlign:'center'}}>{failure?'بررسی دسترسی ممکن نشد.':'دسترسی به این بخش برای سمت شما فعال نیست.'}</Text><Text style={{fontFamily:FONT.regular,color:C.muted,fontSize:12,textAlign:'center',marginTop:8}}>{failure?'اتصال اینترنت را بررسی کنید و دوباره تلاش کنید.':'در صورت نیاز، مدیر سامانه می‌تواند دسترسی این آیتم را از تنظیمات سمت‌ها فعال کند.'}</Text>{['InboxReports','Help','PresenceCheckWizard'].includes(routeName)&&<TouchableOpacity accessibilityRole="button" accessibilityLabel="بازگشت به داشبورد" onPress={()=>props.navigation.navigate('Dashboard')} style={{minHeight:48,justifyContent:'center',paddingHorizontal:16,marginTop:12}}><Text style={{fontFamily:FONT.bold,color:C.brand}}>بازگشت به داشبورد</Text></TouchableOpacity>}{failure?<TouchableOpacity accessibilityRole="button" onPress={()=>setAttempt(x=>x+1)} style={{marginTop:20,minHeight:48,minWidth:150,borderRadius:12,backgroundColor:C.brand,alignItems:'center',justifyContent:'center'}}><Text style={{fontFamily:FONT.bold,color:'#fff'}}>تلاش دوباره</Text></TouchableOpacity>:null}</View>;
  return <Component {...props}/>;
}
function MainStack(){const{user,loading,refreshUser,offlineSession}=useAuth();const{sub,setSub,subLoading,subKnown,retry:retrySubStatus}=useSubscriptionStatusGate(user,offlineSession);React.useEffect(()=>{if(!user?.id||!subKnown||!subscriptionAllowsAccess(sub)||user.must_change_pw||user.must_setup||user.must_renew)return undefined;let alive=true;request('/my/checkin-config',{timeoutMs:10000}).then(async config=>{if(!alive)return;const entries=(config?.lines||[]).flatMap(l=>(l.idents||[]).filter(i=>String(i.kind||'').toLowerCase()==='wifi'&&String(i.value||'').trim()&&(!Array.isArray(l.checkin_methods)||!l.checkin_methods.length||l.checkin_methods.includes('wifi'))).map(i=>({line_id:Number(l.id),line_code:String(l.code||l.id),bssid:String(i.value||'').toLowerCase().replace(/[\s:-]/g,''),label:String(i.label||'')})));await AsyncStorage.setItem('wifi_authorized_bssids_v1',JSON.stringify({entries,cached_at:Date.now()}));}).catch(()=>{});return()=>{alive=false}},[user?.id,user?.must_change_pw,user?.must_setup,user?.must_renew,subKnown,sub?.enabled,sub?.active]);if(loading)return <ActivityIndicator fullScreen size={120} message="در حال دریافت اطلاعات کاربر…"/>;if(user&&!subKnown)return <SubscriptionStatusGateScreen loading={subLoading} onRetry={retrySubStatus}/>;if(user&&(user.must_change_pw||user.must_setup))return <FirstSetupScreen onDone={refreshUser}/>;if(user&&user.must_renew)return <PeriodicRenewScreen onDone={refreshUser}/>;if(user&&!subscriptionAllowsAccess(sub))return <SubscriptionScreen onActivated={setSub}/>;const screens=[['Dashboard',DashboardScreen,'داشبورد'],['SendQueue',SendQueueScreen,'صف ارسال'],['AppUpdateCheck',AppUpdateCheckScreen,'بررسی به‌روزرسانی برنامه'],['Search',SearchScreen,'جستجوی تاکسی و تاکسیران'],['Driver',DriverScreen,'اطلاعات راننده'],['Vehicle',VehicleScreen,'اطلاعات خودرو'],['Debt',DebtScreen,'بدهی آبونمان'],['Checklist',ChecklistScreen,'چک‌لیست خودرو'],['Notice',NoticeScreen,'ثبت تذکر'],['Reports',ReportsScreen,'ارسال گزارش'],['Sms',SmsScreen,'ارسال پیامک به رانندگان'],['BotMessages',BotMessageScreen,'ارسال پیام در ربات‌ها'],['Requests',RequestsScreen,'درخواست‌ها'],['RequestInbox',RequestInboxScreen,'کارتابل تأیید درخواست‌ها'],['WorkSummary',WorkSummaryScreen,'کارکرد من'],['SalarySlips',SalarySlipsScreen,'فیش‌های حقوقی من'],['CompanyRequests',CompanyRequestsDriverGateScreen,'ارسال برای شرکت'],['Subscription',SubscriptionScreen,'اشتراک گروهی و انفرادی'],['CheckIn',CheckInScreen,'ثبت حضور من'],['Forms',FormsScreen,'فرم‌ها'],['Cultural',CulturalScreen,'فعالیت‌های فرهنگی'],['Welfare',WelfareScreen,'رفاهیات'],['TempDrivers',TempDriversScreen,'رانندگان موقت'],['Notifications',NotificationsScreen,'اعلان‌ها'],['FieldAlerts',FieldAlertsScreen,'هشدارها'],['ActivityReport',ActivityReportScreen,'فعالیت رانندگان هر خط'],['ExpInsurance',ExpInsuranceScreen,'وضعیت بیمه و معاینه'],['ExpTaxi',ExpTaxiScreen,'افراد فاقد اعتبار'],['ExpOplic',ExpOplicScreen,'خودروهای فاقد بهره‌برداری'],['TeamReport',TeamReportScreen,'زیرمجموعه من'],['InboxReports',InboxReportsScreen,'گزارشات دریافتی'],['ReportDetail',ReportDetailScreen,'جزئیات گزارش'],['OfficialPresence',OfficialPresenceScreen,'ثبت حضور مسئولین در خط'],['Inventory',InventoryScreen,'اقلام تحویلی'],['Messages',MessagesScreen,'پیام‌ها'],['Attendance',AttendanceScreen,'گزارش حضور'],['PastNotices',PastNoticesScreen,'تذکرات قبلی'],['PastChecklists',PastChecklistsScreen,'چک‌لیست‌های قبلی'],['DriverSms',DriverSmsScreen,'پیامک‌های راننده'],['MySms',MySmsScreen,'پیامک‌های ارسالی من'],['CustomFields',CustomFieldsScreen,'اطلاعات تکمیلی'],['Outage',OutageScreen,'اعلام قطع سیستم نوبت‌دهی'],['MyAllowedLines',MyAllowedLinesScreen,'خطوط مجاز شما'],['Profile',ProfileScreen,'حساب کاربری'],['ChangePassword',ChangePasswordScreen,'تغییر رمز'],['EditProfile',EditProfileWithVehicle,'ویرایش اطلاعات من'],['PersonnelVehicleAsset',PersonnelVehicleAssetScreen,'مشخصات خودرو یا موتورسیکلت'],['PersonnelVehicleChecklist',PersonnelVehicleChecklistScreen,'چک‌لیست خودرویی و موتوری'],['MapSettings',MapSettingsScreen,'تنظیمات نقشه'],['ExpiryNotificationSettings',ExpiryNotificationSettingsScreen,'تنظیمات اعلان اعتبار'],['FieldAlertSettings',FieldAlertSettingsScreen,'تنظیمات هشدارهای میدانی'],['ImportTimes',ImportTimesScreen,'آخرین زمان‌های به‌روزرسانی'],['AppLockSettings',AppLockSettingsScreen,'قفل برنامه'],['CrashReports',CrashReportsScreen,'گزارش خطاهای برنامه'],['LineVisitProgram',LineVisitProgramScreen,'برنامه بازدید و پوشش خط'],['LineLocation',LineLocationScreen,'ثبت موقعیت و تصویر خطوط'],['MyDailyMission',MyDailyMissionScreen,'مأموریت روزانه من'],['RoleDashboard',RoleDashboardScreen,'داشبورد و امتیاز من'],['Leaderboard',LeaderboardScreen,'رتبه‌بندی و نشان‌ها'],['Radio',RadioScreen,'بی‌سیم خطیار'],['Help',HelpScreen,'راهنمای برنامه'],['Settings',SettingsScreen,'تنظیمات'],['PrivacyPolicy',PrivacyPolicyScreen,'سیاست حریم خصوصی'],['AboutApp',AboutAppScreen,'درباره برنامه'],['StationCapture',StationCaptureScreen,'ثبت موقعیت و تصویر خطوط'],['MyStations',MyStationsScreen,'ایستگاه‌های ثبت‌شده من'],['PresentList',PresentListScreen,'حاضرین در خط'],['SchoolService',SchoolServiceScreen,'سرویس مدارس'],['Complaints',ComplaintsScreen,'شکایات تاکسیرانان'],['ComplaintDetail',ComplaintDetailScreen,'جزئیات شکایت'],['PresenceCheckWizard',PresenceCheckWizard,'صحت‌سنجی حضور']];return <Stack.Navigator screenOptions={stackOptions}>{!user?<Stack.Screen name="Login" component={LoginScreen} options={{headerShown:false}}/>:screens.map(([name,component,title])=><Stack.Screen key={name} name={name} component={getRestrictedScreenComponent(name, component)} options={name==='Dashboard'||name==='PresenceCheckWizard'||name==='Help'||name==='InboxReports'?{headerShown:false}:{title}}/>)}</Stack.Navigator>}
function SubscriptionStatusGateScreen({loading,onRetry}){
  return <View style={{flex:1,backgroundColor:C.paper,alignItems:'center',justifyContent:'center',padding:28}}>
    <MaterialCommunityIcons name={loading?'shield-sync-outline':'shield-alert-outline'} size={54} color={C.brand}/>
    <Text style={{fontFamily:FONT.bold,color:C.ink,fontSize:18,textAlign:'center',marginTop:16}}>{loading?'در حال بررسی وضعیت دسترسی':'بررسی وضعیت اشتراک انجام نشد'}</Text>
    <Text style={{fontFamily:FONT.regular,color:C.muted,fontSize:13,textAlign:'center',lineHeight:22,marginTop:8}}>{loading?'برای ادامه، وضعیت دسترسی حساب باید تأیید شود.':'تا زمان تأیید وضعیت دسترسی، ورود به بخش‌های سامانه متوقف است. اتصال را بررسی و دوباره تلاش کنید.'}</Text>
    {!loading?<TouchableOpacity accessibilityRole="button" onPress={onRetry} style={{marginTop:20,minHeight:48,minWidth:160,borderRadius:12,backgroundColor:C.brand,alignItems:'center',justifyContent:'center',paddingHorizontal:18}}><Text style={{fontFamily:FONT.bold,color:'#fff'}}>تلاش دوباره</Text></TouchableOpacity>:null}
  </View>;
}
function useSubscriptionStatusGate(user,offlineSession){
  const uid=Number(user?.id)||null;
  const[sub,setSubState]=React.useState(null),[owner,setOwner]=React.useState(null),[known,setKnown]=React.useState(false),[loading,setLoading]=React.useState(false),[attempt,setAttempt]=React.useState(0);
  const cacheKey=uid?`subscription-status:${uid}`:null;
  const setSub=React.useCallback(value=>{
    if(!uid)return;
    const status=normalizeSubscriptionStatus(value);
    setSubState(status);setOwner(uid);setKnown(!!status);
    if(status)AsyncStorage.setItem(`subscription-status:${uid}`,JSON.stringify({subscription:status,savedAt:Date.now()})).catch(()=>{});
  },[uid]);
  React.useEffect(()=>{
    let alive=true,lastVerifiedAt=0,cached=null,hasKnownStatus=false,flight=null;
    if(!uid){setSubState(null);setOwner(null);setKnown(false);setLoading(false);return undefined;}
    setSubState(null);setOwner(null);setKnown(false);setLoading(true);
    const useSnapshot=snapshot=>{
      const status=normalizeSubscriptionStatus(snapshot?.subscription);
      hasKnownStatus=!!status;setSubState(status);setOwner(uid);setKnown(hasKnownStatus);setLoading(false);
    };
    const setUnknown=()=>{hasKnownStatus=false;setSubState(null);setOwner(uid);setKnown(false);setLoading(false);};
    const fetchStatus=showLoading=>{
      if(flight)return flight;
      if(showLoading&&alive)setLoading(true);
      const task=(async()=>{
        try{
          const result=await request('/subscription/status',{noStore:true,timeoutMs:8000});
          if(!alive)return;
          const status=normalizeSubscriptionStatus(result);
          if(!status)throw new Error('Subscription status is incomplete');
          lastVerifiedAt=Date.now();cached={subscription:status,savedAt:lastVerifiedAt};hasKnownStatus=true;
          setSubState(status);setOwner(uid);setKnown(true);
          await AsyncStorage.setItem(cacheKey,JSON.stringify(cached)).catch(()=>{});
        }catch(error){
          if(!alive)return;
          if(!cached)try{cached=JSON.parse(await AsyncStorage.getItem(cacheKey)||'null');}catch{}
          if(!alive)return;
          const status=Number(error?.status)||0;
          const transient=!status||status===408||status===429||(status>=500&&status<=599);
          // A transient API outage must not lock out a user with a recently
          // verified subscription. Explicit authorization/client errors still
          // use the shorter online cache window.
          const fallbackTtl=offlineSession||transient?SUBSCRIPTION_OFFLINE_TTL_MS:SUBSCRIPTION_STATUS_CACHE_MS;
          if(isSubscriptionSnapshotUsable(cached,Date.now(),fallbackTtl))useSnapshot(cached);else setUnknown();
        }finally{if(alive)setLoading(false);}
      })();
      const wrapped=task.finally(()=>{if(flight===wrapped)flight=null;});flight=wrapped;return wrapped;
    };
    (async()=>{
      try{cached=JSON.parse(await AsyncStorage.getItem(cacheKey)||'null');}catch{}
      if(!alive)return;
      if(offlineSession){if(isSubscriptionSnapshotUsable(cached,Date.now(),SUBSCRIPTION_OFFLINE_TTL_MS))useSnapshot(cached);else setUnknown();return;}
      if(isSubscriptionSnapshotUsable(cached,Date.now(),SUBSCRIPTION_STATUS_CACHE_MS)){lastVerifiedAt=subscriptionSnapshotSavedAt(cached);useSnapshot(cached);return;}
      await fetchStatus(true);
    })();
    const revalidate=()=>{if(alive&&!offlineSession&&lastVerifiedAt>0&&Date.now()-lastVerifiedAt>=SUBSCRIPTION_STATUS_CACHE_MS)fetchStatus(false).catch(()=>{});};
    const timer=setInterval(revalidate,60000),subscription=AppState.addEventListener('change',state=>{
      if(state!=='active'||offlineSession)return;
      if(lastVerifiedAt>0)revalidate();else if(!hasKnownStatus)fetchStatus(false).catch(()=>{});
    });
    return()=>{alive=false;clearInterval(timer);subscription.remove();};
  },[uid,offlineSession,cacheKey,attempt]);
  return{sub:owner===uid?sub:null,subLoading:loading,subKnown:!uid||owner===uid&&known,setSub,retry:()=>setAttempt(value=>value+1)};
}
function AppNavigator(){return <MainStack/>}
function RootShell({children}){
  const insets=useSafeAreaInsets();
  const android=Platform.OS==='android';
  // Android 15/16 draw app content behind system bars. Keep the entire navigator
  // below the real status-bar inset so the dashboard menu remains tappable.
  return <KeyboardAvoidingView behavior={android?'height':undefined} style={{flex:1,backgroundColor:android?'#073d35':C.paper}}>
    <View style={{flex:1,backgroundColor:C.paper,paddingTop:android?insets.top:0}}><OfflineBanner/>{children}</View>
    {android?<View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{height:Math.max(insets.bottom,18),backgroundColor:'#073d35'}}/>:null}
  </KeyboardAvoidingView>;
}
function SchoolServicePreloader(){
  const{user}=useAuth();
  React.useEffect(()=>{
    if(!user?.id)return;
    let alive=true,lastNetworkRefreshAt=0;
    const refresh=async()=>{
      try{
        const data=await loadMobileBootstrap(user.id);
        if(!alive)return;
        applyBootstrapConfig(data.app_config);
        refreshSearchCache(false).catch(()=>{});
        if(data.profile){await AsyncStorage.setItem('dashboard:profile:v1:'+user.id,JSON.stringify({savedAt:Date.now(),data:data.profile}));if(data.profile.photo)await cacheProfilePhoto(user.id,data.profile.photo);}
        if(Array.isArray(data.lines))await AsyncStorage.setItem('my-allowed-lines-v1:'+user.id,JSON.stringify(data.lines));
        // School master data is large: load it only for authorized users.
        if(data.school_access?.allowed){const cached=await readSchoolServiceCache();if(!cached||Date.now()-Number(cached.savedAt||0)>=30*60*1000)await loadSchoolServiceCache({refresh:true});}
      }catch(error){
        // Only an older server missing the endpoint warrants per-route fallback.
        // Capacity/network/auth failures must not fan out into five more requests.
        if(alive&&Number(error?.status)===404){
          for(const load of [()=>refreshAccessCache(),()=>request('/my/checkin-config'),()=>request('/my/shift-schedule'),()=>request('/my/app-config'),()=>refreshAllowedLines(user.id)]){
            if(!alive)break;
            try{await load();}catch(e){if([401,403,429,502,503,504].includes(Number(e?.status))||e?.capacityPaused)break;}
          }
        }
      }
    };
    refresh().catch(()=>{});
    let netSub=null,wasReachable=null,wasConnected=null;
    try{netSub=Network.addNetworkStateListener(s=>{const reachable=s?.isInternetReachable===true;if(!alive)return;const connected=s?.isConnected===true;if(connected&&wasConnected===false)scheduleSearchCacheRefresh().catch(()=>{});wasConnected=connected;const recovered=reachable&&wasReachable===false;wasReachable=reachable;if(recovered&&Date.now()-lastNetworkRefreshAt>=15*60*1000){lastNetworkRefreshAt=Date.now();refresh().catch(()=>{});}});}catch(_){}
    return()=>{alive=false;try{netSub?.remove()}catch(_){}};
  },[user?.id]);return null;
}
function CustomDrawerOverlay(){
  const {user}=useAuth();
  const [open,setOpen]=React.useState(false);
  const opener=React.useRef(null),openerRoute=React.useRef(null),appLocked=React.useRef(false),securityVisible=React.useRef(false),blockedGuards=React.useRef(new Set());
  const restoreFocus=React.useCallback(()=>{if(opener.current&&!appLocked.current&&!securityVisible.current&&!blockedGuards.current.size&&AppState.currentState==='active'&&openerRoute.current===navigationRef.getCurrentRoute()?.key)AccessibilityInfo.setAccessibilityFocus(opener.current);},[]);
  const close=React.useCallback(()=>{setOpen(false);requestAnimationFrame(restoreFocus);},[restoreFocus]);
  React.useLayoutEffect(()=>{setOpen(false);opener.current=null;},[user?.id,user?.role_id,user?.level,user?.must_setup,user?.must_change_pw,user?.must_renew]);
  const [flashing,setFlashing]=React.useState(false);
  const [alarmOpen,setAlarmOpen]=React.useState(false);
  const [alarmStatus,setAlarmStatus]=React.useState(null);
  securityVisible.current=flashing||alarmOpen;
  React.useEffect(()=>{if(flashing||alarmOpen)setOpen(false);},[flashing,alarmOpen]);
  React.useEffect(()=>{const lock=DeviceEventEmitter.addListener('khatyar.appLock.visibilityChanged',locked=>{appLocked.current=!!locked;if(locked)setOpen(false);});const app=AppState.addEventListener('change',state=>{if(state!=='active')setOpen(false);});const guard=DeviceEventEmitter.addListener('khatyar.presentation.guardChanged',event=>{if(event.visible){blockedGuards.current.add(event.guard);setOpen(false);}else blockedGuards.current.delete(event.guard);});return()=>{lock.remove();app.remove();guard.remove();};},[]);
  const stopFlasher=React.useCallback(()=>setFlashing(false),[]);
  React.useEffect(()=>{setDrawerControlRef({open:target=>{if(appLocked.current||securityVisible.current||blockedGuards.current.size)return;openerRoute.current=navigationRef.getCurrentRoute()?.key;opener.current=typeof target==='number'?target:target?findNodeHandle(target):null;setOpen(true)},close});return()=>setDrawerControlRef(null)},[]);
  React.useEffect(()=>{
    let mounted=true;
    const check=()=>getTheftAlarmStatus().then(s=>{if(mounted&&(s.armed||s.arming)){setAlarmStatus(s);setAlarmOpen(true)}}).catch(()=>{});
    check();
    const interval=setInterval(check,2500);
    return()=>{mounted=false;clearInterval(interval)};
  },[]);
  if(!open&&!flashing&&!alarmOpen)return null;
  const shimNav={navigate:(routeName,params)=>{try{if(routeName==='Main'&&params&&params.screen)navigationRef.navigate(params.screen);else navigationRef.navigate(routeName,params)}catch(e){}},dispatch:(action)=>{if(action&&action.type==='CLOSE_DRAWER')close()},addListener:()=>()=>{}};
  return <View style={{position:'absolute',left:0,top:0,right:0,bottom:0,zIndex:9999,elevation:9999}} pointerEvents="box-none">
    {open&&!flashing&&!alarmOpen&&!appLocked.current&&!blockedGuards.current.size&&<Modal transparent visible animationType="fade" statusBarTranslucent onRequestClose={close} onDismiss={restoreFocus}><View style={{flex:1}} accessibilityViewIsModal><TouchableOpacity accessible={false} activeOpacity={1} onPress={close} style={{position:'absolute',left:0,top:0,right:0,bottom:0,backgroundColor:'rgba(0,0,0,0.45)'}}/><View style={{position:'absolute',top:0,bottom:0,right:0,width:DRAWER_WIDTH,backgroundColor:C.paper,elevation:9999}}><DrawerMenuScreen navigation={shimNav} onStartFlasher={()=>{setOpen(false);setFlashing(true)}} onStartTheftAlarm={()=>{setOpen(false);setAlarmOpen(true)}}/></View></View></Modal>}
    {flashing&&<ScreenFlasher onClose={stopFlasher}/>}
    {alarmOpen&&<TheftAlarmOverlay initialStatus={alarmStatus} onClose={()=>{setAlarmOpen(false);setAlarmStatus(null)}}/>}
  </View>;
}
export default function App(){const[ready,setReady]=React.useState(false),[updateInfo,setUpdateInfo]=React.useState(null);React.useEffect(()=>{if(!ready)return;let stop;const cancel=afterUiReady(()=>{stop=startAppCacheRetention()},4000);return()=>{cancel();stop?.()}},[ready]);
const runVersionCheck=React.useCallback(async()=>{try{const info=await checkVersion();if(!info?.failed)setUpdateInfo(info)}catch(_){}},[]);React.useEffect(()=>{let active=true,pending=false,lastPollAt=0;const poll=async()=>{if(!active||AppState.currentState!=='active'||pending||Date.now()-lastPollAt<60000)return;pending=true;lastPollAt=Date.now();try{const info=await checkVersion();if(active&&!info?.failed)setUpdateInfo(info)}catch(_){}finally{pending=false}};const timer=setInterval(poll,60000);const sub=AppState.addEventListener('change',state=>{if(state==='active')poll()});return()=>{active=false;clearInterval(timer);sub.remove()}},[]);React.useEffect(()=>{let mounted=true;(async()=>{try{await Font.loadAsync({[FONT.regular]:require('./assets/fonts/Vazirmatn-Regular.ttf'),[FONT.bold]:require('./assets/fonts/Vazirmatn-Bold.ttf')})}catch(error){console.warn('Vazirmatn font loading failed',error)}try{await loadApiBase()}catch(_){}if(mounted){setReady(true);Font.loadAsync({[FONT.payrollHoma]:require('./assets/fonts/B Homa.ttf'),[FONT.payrollNazanin]:require('./assets/fonts/B NAZANIN.TTF')}).catch(error=>console.warn('Payroll font loading failed',error));}SplashScreen.hideAsync().catch(()=>{});runVersionCheck().catch(()=>{});flushCrashReports().catch(()=>{});try{require('./src/updater').checkForUpdate(false)}catch(_){} })();return()=>{mounted=false}},[runVersionCheck]);if(!ready)return <BatteryOptimizationGate><View style={{flex:1,backgroundColor:C.paper}}/></BatteryOptimizationGate>;if(updateInfo?.required)return <BatteryOptimizationGate><ErrorBoundary><StatusBar style="light"/><UpdateScreen info={updateInfo} onRecheck={runVersionCheck}/></ErrorBoundary></BatteryOptimizationGate>;return <BatteryOptimizationGate><GestureHandlerRootView style={{flex:1}}><SafeAreaProvider><ErrorBoundary><ThemeProvider><FontScaleProvider><StartupGate><StartupPermissions><AuthProvider><ScreenCapturePolicy/><AppAlertHost/><SchoolServicePreloader/><UnreadBadgeService/><RadioProvider><StatusBar style="dark"/><AppLock><SecurityGuard><PermissionGuard><RootShell><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><NavigationContainer ref={navigationRef} onReady={()=>setCurrentRoute(navigationRef.getCurrentRoute()?.name)} onStateChange={()=>{setCurrentRoute(navigationRef.getCurrentRoute()?.name);DeviceEventEmitter.emit('khatyar.appLock.activity');}}><AppNavigator/></NavigationContainer></KeyboardAvoidingView><ErrorBoundary><PresenceGate navigationRef={navigationRef}/></ErrorBoundary><DeferredRuntimeServices/></RootShell></PermissionGuard></SecurityGuard></AppLock></RadioProvider><CustomDrawerOverlay/></AuthProvider></StartupPermissions></StartupGate></FontScaleProvider></ThemeProvider></ErrorBoundary></SafeAreaProvider></GestureHandlerRootView></BatteryOptimizationGate>}
