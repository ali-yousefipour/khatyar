import {useAuth} from '../auth';
import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { View, StyleSheet, ScrollView, FlatList, Alert, Modal, Linking } from 'react-native';
import { Text, TextInput, TouchableOpacity } from '../components/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { request, cachedValue, cachedReadSnapshot, imageSource } from '../api';
import {refreshSearchCache,readSearchCacheEntry,subscribeSearchCacheChanges} from '../linecache';
import { C, FONT } from '../theme';
import { faNum } from '../num';
import { jParts, inJRange, tehranGregorianParts } from '../jdate';
import JDatePicker, { jLabel } from '../components/JDatePicker';
import PlateSearch from '../components/PlateSearch';
import TaxiPlate, { parseTaxiPlate } from '../components/TaxiPlate';
import ActivityIndicator from '../components/PulseLoadingIndicator';
import DriverPhotoAvatar from '../components/DriverPhotoAvatar';
import {offlineSearch} from '../linecache';

async function openCachedDriver(nationalId,navigation,target='Driver',extra={}){
  const nid=String(nationalId||'').replace(/\D/g,'');
  if(nid.length!==10)return false;
  const driver=(await offlineSearch(nid)).find(row=>row.offline_type==='driver'&&String(row.national_id||'').replace(/\D/g,'')===nid);
  if(!driver)return false;
  if(target==='Notice')navigation.navigate('Notice',{driver,warnings:driver.warnings||[],...extra});
  else navigation.navigate('Driver',{driver,vehicle:driver.vehicle||{},warnings:driver.warnings||[],temp_lines:driver.temp_lines||[],offline:true});
  return true;
}
import CachedImage from '../components/CachedImage';

function useFetch(path) {
  const {user}=useAuth();
  const [state,setState]=useState({data:null,error:'',loading:true,stale:false});
  const [attempt,setAttempt]=useState(0);
  const busy=useRef(false), generation=useRef(0),identity=useRef('');
  const reportFlight=useRef(null);
  const scope=JSON.stringify([path,user?.id,user?.role_id,user?.level]);
  useEffect(()=>{
    const current=++generation.current;let active=true;busy.current=true;
    const same=identity.current===scope;identity.current=scope;
    setState(previous=>same?{...previous,error:'',loading:true,stale:previous.data!==null}:{data:null,error:'',loading:true,stale:false});
    const imported=path.startsWith('/my/expiring?')&&!!user?.id;
    const reportKey=imported?`cache:imported-report:v2:${user.id}:${user?.role_id||0}:${user?.level||0}:${encodeURIComponent(path)}`:null;
    const previousReportKey=imported?`cache:imported-report:v1:${user.id}:${encodeURIComponent(path)}`:null;
    const nowTehran=tehranGregorianParts(new Date());
    const reportDay=nowTehran?`${nowTehran.year}-${String(nowTehran.month).padStart(2,'0')}-${String(nowTehran.day).padStart(2,'0')}`:new Date().toISOString().slice(0,10);
    let reportRevision=null,reportScope=null,pendingReportMaster=null;
    const fetchImported=(master)=>{
      if(reportFlight.current?.generation===current){pendingReportMaster=master;return reportFlight.current.task;}
      const task=(async()=>{
      if(!active||generation.current!==current)return;
      setState(previous=>({...previous,error:'',loading:true,stale:previous.data!==null}));
      try{
        const data=await request(path,{forceNetwork:true,noStore:true,queueIfOffline:false});
        if(!Array.isArray(data))throw new Error('پاسخ فهرست معتبر نیست.');
        if(!active||generation.current!==current)return;
        const owner=Number(user.id),snapshot={schema:2,owner_id:owner,role_id:Number(user?.role_id)||0,level:Number(user?.level)||0,day:reportDay,revision:master?.revision||null,scope:master?.scope||null,savedAt:Date.now(),data};
        await AsyncStorage.setItem(reportKey,JSON.stringify(snapshot)).catch(()=>{});
        reportRevision=snapshot.revision;reportScope=snapshot.scope;
        if(active&&generation.current===current)setState({data,error:'',loading:false,stale:false});
      }catch(error){
        if([401,403].includes(Number(error?.status)))await AsyncStorage.removeItem(reportKey).catch(()=>{});
        if(active&&generation.current===current)setState(previous=>({...previous,data:[401,403].includes(Number(error?.status))?null:previous.data,error:'دریافت اطلاعات ناموفق بود. اتصال و دسترسی را بررسی کنید.',loading:false,stale:previous.data!==null}));
      }finally{if(generation.current===current)busy.current=false;}
      })();
      reportFlight.current={generation:current,task};
      task.finally(()=>{
        if(reportFlight.current?.generation===current&&reportFlight.current.task===task)reportFlight.current=null;
        const pending=pendingReportMaster;pendingReportMaster=null;
        if(pending&&active&&generation.current===current&&(pending.revision!==reportRevision||pending.scope!==reportScope))Promise.resolve().then(()=>fetchImported(pending));
      }).catch(()=>{});
      return task;
    };
    let unsubscribe=()=>{};
    if(imported)unsubscribe=subscribeSearchCacheChanges(change=>{
      if(!active||generation.current!==current||Number(change?.owner_id)!==Number(user.id))return;
      if(change?.verified===true&&change.revision===reportRevision&&change.scope===reportScope){
        setState(previous=>previous.data===null?previous:{...previous,error:'',loading:false,stale:false});
        return;
      }
      if(change.revision===reportRevision&&change.scope===reportScope)return;
      fetchImported(change).catch(()=>{});
    });
    (async()=>{
      if(imported){
        await AsyncStorage.removeItem(previousReportKey).catch(()=>{});
        let cached=null;
        try{cached=JSON.parse(await AsyncStorage.getItem(reportKey)||'null');}catch{}
        if(!active)return;
        if(cached?.schema===2&&Number(cached.owner_id)===Number(user.id)&&Number(cached.role_id||0)===(Number(user?.role_id)||0)&&Number(cached.level||0)===(Number(user?.level)||0)&&Array.isArray(cached.data)){
          reportRevision=cached.revision||null;reportScope=cached.scope||null;
          setState(previous=>({...previous,data:cached.data,error:'',loading:true,stale:false}));
        }
        await refreshSearchCache(false).catch(()=>{});
        if(!active)return;
        const master=await readSearchCacheEntry(user.id).catch(()=>null);
        const currentSnapshot=cached?.schema===2&&Number(cached.owner_id)===Number(user.id)&&Number(cached.role_id||0)===(Number(user?.role_id)||0)&&Number(cached.level||0)===(Number(user?.level)||0)&&Array.isArray(cached.data)
          &&cached.day===reportDay&&master?.versioned===true&&cached.revision===master.revision&&cached.scope===master.scope;
        if(currentSnapshot&&attempt===0){
          const checkedAt=Number(master.scopeCheckedAt),recentlyVerified=Number.isFinite(checkedAt)&&Date.now()>=checkedAt&&Date.now()-checkedAt<18*60*60*1000;
          setState({data:cached.data,error:'',loading:false,stale:!recentlyVerified});busy.current=false;return;
        }
        await fetchImported(master);
        return;
      }
      const snapshot=await cachedReadSnapshot(path);
      if(!active)return;
      if(snapshot&&Array.isArray(snapshot.data))setState(previous=>previous.data!==null?previous:{data:snapshot.data,error:'',loading:true,stale:true});
      try{
        const data=await request(path,path==='/my/lines'?{}:{forceNetwork:true});
        if(!Array.isArray(data))throw new Error('پاسخ فهرست معتبر نیست.');
        if(active)setState({data,error:'',loading:false,stale:false});
      }catch(error){if(active)setState(previous=>({...previous,data:[401,403].includes(Number(error?.status))?null:previous.data,error:'دریافت اطلاعات ناموفق بود. اتصال و دسترسی را بررسی کنید.',loading:false,stale:previous.data!==null}));}
      finally{if(generation.current===current)busy.current=false;}
    })();
    return()=>{active=false;unsubscribe();};
  },[path,user?.id,user?.role_id,user?.level,attempt]);
  const retry=useCallback(()=>{if(!busy.current){busy.current=true;setAttempt(value=>value+1);}},[]);
  return {...state,retry};
}
function ReportFeedback({states,full=false}) {
  const failed=states.some(state=>state.error), stale=states.some(state=>state.stale), loading=states.some(state=>state.loading);
  if(!failed&&!stale&&!full)return null;
  return <View style={{padding:16,gap:12,backgroundColor:C.soft}} accessibilityLiveRegion="polite">
    {loading&&<ActivityIndicator color={C.brand}/>}
    <Text style={{fontFamily:FONT.regular,color:C.ink,textAlign:'right',fontSize:14}}>{failed?'دریافت اطلاعات ناموفق بود؛ دادهٔ قبلی ممکن است قدیمی باشد.':stale?'اطلاعات ذخیره‌شده؛ در حال به‌روزرسانی…':'در حال دریافت اطلاعات…'}</Text>
    {failed&&<TouchableOpacity accessibilityRole="button" accessibilityState={{disabled:loading,busy:loading}} disabled={loading} onPress={()=>states.filter(state=>state.error).forEach(state=>state.retry())} style={{minHeight:48,justifyContent:'center',alignItems:'center',borderWidth:1,borderColor:C.brand,borderRadius:12}}><Text style={{fontFamily:FONT.bold,color:C.brand}}>تلاش دوباره</Text></TouchableOpacity>}
  </View>;
}
const Loading = () => <View style={s.center}><ActivityIndicator color={C.brand} /></View>;
const Empty = () => <Text style={s.empty}>موردی یافت نشد.</Text>;
const matchq = (obj, q) => { if (!q) return true; q = q.trim(); return Object.values(obj).some((v) => String(v || '').indexOf(q) >= 0); };
function SearchBar({ value, onChange, placeholder }) {
  return <TextInput style={s.search} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={C.muted} />;
}

// فیلتر مشترک لیست‌های انقضا: جستجوی کد ملی/متن + پلاک گرافیکی + فیلتر خط
function ExpiryFilters({ q, setQ, plateQ, setPlateQ, lineFilter, setLineFilter, lines, hideSearch = false }) {
  const [showPlate, setShowPlate] = useState(false);
  const [lineOpen, setLineOpen] = useState(false);
  const pickedLine = lines.find((l) => String(l.id) === String(lineFilter));
  return (
    <View>
      {!hideSearch && <SearchBar value={q} onChange={setQ} placeholder="جستجو بر اساس کد ملی، نام، مدل…" />}
      <View style={ef.row}>
        <TouchableOpacity style={[ef.toggle, showPlate && ef.toggleOn]} onPress={() => setShowPlate((v) => !v)}>
          <Text style={[ef.toggleTxt, showPlate && { color: '#fff' }]}><MaterialCommunityIcons accessible={false} name="car-search" size={18} color={showPlate?'#fff':C.brand}/> جستجوی پلاک</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[ef.toggle, lineFilter && ef.toggleOn]} onPress={() => setLineOpen(true)}>
          <Text style={[ef.toggleTxt, lineFilter && { color: '#fff' }]}>
            {pickedLine ? `خط ${faNum(pickedLine.code)}` : 'فیلتر خط'}
          </Text>
        </TouchableOpacity>
        {(lineFilter || plateQ) ? (
          <TouchableOpacity style={ef.clear} onPress={() => { setLineFilter(null); setPlateQ(''); }}>
            <Text style={ef.clearTxt}>پاک</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      {showPlate && <PlateSearch onSearch={(plate) => { setPlateQ(plate); }} onClear={() => setPlateQ('')} />}
      {!!plateQ && <Text style={ef.plateActive}>فیلتر پلاک فعال: {faNum(plateQ)}</Text>}

      <Modal visible={lineOpen} transparent animationType="slide" onRequestClose={() => setLineOpen(false)}>
        <View style={ef.modalWrap}>
          <View style={ef.modalCard}>
            <Text style={ef.modalTitle}>انتخاب خط</Text>
            <FlatList data={[{ id: null, code: 'همهٔ خطوط' }, ...lines]} keyExtractor={(it) => String(it.id)}
              style={{ maxHeight: 360 }}
              renderItem={({ item }) => (
                <TouchableOpacity style={ef.lineRow} onPress={() => { setLineFilter(item.id); setLineOpen(false); }}>
                  <Text style={ef.lineTxt}>{item.id ? `خط ${faNum(item.code)}` : item.code}{item.origin ? ` (${item.origin})` : ''}</Text>
                </TouchableOpacity>
              )} />
            <TouchableOpacity style={ef.modalClose} onPress={() => setLineOpen(false)}><Text style={ef.modalCloseTxt}>بستن</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const ef = StyleSheet.create({
  row: { flexDirection: 'row-reverse', gap: 8, marginTop: 8, flexWrap: 'wrap', alignItems: 'center' },
  toggle: { backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 14 },
  toggleOn: { backgroundColor: C.brand, borderColor: C.brand },
  toggleTxt: { fontFamily: FONT.bold, color: C.ink, fontSize: 12.5 },
  clear: { paddingVertical: 8, paddingHorizontal: 10 },
  clearTxt: { color: C.danger, fontFamily: FONT.bold, fontSize: 12.5 },
  plateActive: { fontFamily: FONT.regular, color: C.brand, fontSize: 12, textAlign: 'right', marginTop: 6 },
  modalWrap: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: C.paper, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, maxHeight: '75%' },
  modalTitle: { fontFamily: FONT.bold, color: C.ink, fontSize: 15, textAlign: 'right', marginBottom: 10 },
  lineRow: { backgroundColor: '#fff', borderColor: C.line, borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 7 },
  lineTxt: { fontFamily: FONT.bold, color: C.ink, fontSize: 13.5, textAlign: 'right' },
  modalClose: { backgroundColor: C.ink, borderRadius: 12, padding: 12, alignItems: 'center', marginTop: 6 },
  modalCloseTxt: { color: '#fff', fontFamily: FONT.bold },
});

// هوک مشترک برای بارگذاری خطوط کاربر
function useMyLines() { return useFetch('/my/lines'); }

// تطبیق پلاک: نرمال‌سازی ارقام و حذف جداکننده‌ها
function plateMatch(rowPlate, query) {
  if (!query) return true;
  const norm = (s) => String(s || '').replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[\s\-]/g, '');
  return norm(rowPlate).includes(norm(query).replace(/ت/g, 'ت'));
}
const PAGE = 10;
function expKey(s) { const p = jParts(s); if (!p) return 99999999; return p[0] * 10000 + p[1] * 100 + p[2]; }

function ActivityPerson({ title, person, busy }) {
  const tint = busy ? '#e9f7f0' : '#fff0f1';
  const ink = busy ? '#087755' : '#b63d50';
  return <View style={[ar.person,{backgroundColor:tint}]}>
    <View style={ar.personHeader}><MaterialCommunityIcons name={busy?'trending-up':'trending-down'} size={19} color={ink}/><Text style={[ar.personLabel,{color:ink}]}>{title}</Text></View>
    <Text style={ar.personName} numberOfLines={3}>{person?.name||'اطلاعات موجود نیست'}</Text>
    <View style={ar.countRow}><Text style={[ar.countNumber,{color:ink}]}>{faNum(Number(person?.n||0))}</Text><Text style={ar.countUnit}>حضور ثبت‌شده</Text></View>
  </View>;
}
export function ActivityReportScreen() {
  const resource = useFetch('/my/driver-activity');
  const rows=resource.data;
  if (rows === null) return <ReportFeedback full states={[resource]}/>;
  const items = Array.isArray(rows)?rows:[];
  return (
    <ScrollView persistentScrollbar={true} style={s.wrap} contentContainerStyle={ar.content}>
      <ReportFeedback states={[resource]}/>
      <View style={ar.hero}>
        <View style={ar.heroHeader}><MaterialCommunityIcons name="chart-timeline-variant" size={27} color="#fff"/><Text style={ar.heroTitle}>پرکارترین و کم‌کارترین هر خط</Text></View>
        <Text style={ar.heroSubtitle}>مقایسه تعداد حضور ثبت‌شده رانندگان در خطوط فعالیت</Text>
        <View style={ar.heroStat}><Text style={ar.heroNumber}>{faNum(items.length)}</Text><Text style={ar.heroStatText}>خط در گزارش</Text></View>
      </View>
      <View style={ar.listHeader}><Text style={ar.listTitle}>عملکرد خطوط</Text><Text style={ar.listHint}>بر اساس اطلاعات ثبت‌شده</Text></View>
      {items.length===0?<Empty/>:items.map((r,i)=>(
        <View key={String(r.line??i)} style={ar.card}>
          <View style={ar.cardHeader}>
            <View style={ar.lineBadge}><MaterialCommunityIcons name="bus" size={18} color={C.brand}/><Text style={ar.lineTitle}>خط {faNum(r.line??'—')}</Text></View>
            <Text style={ar.cardCaption}>مقایسه میزان حضور</Text>
          </View>
          <ActivityPerson title="پرکارترین" person={r.busiest} busy />
          <ActivityPerson title="کم‌کارترین" person={r.idlest} busy={false}/>
        </View>
      ))}
    </ScrollView>
  );
}
const ar=StyleSheet.create({
  content:{paddingHorizontal:16,paddingTop:18,paddingBottom:48},
  hero:{backgroundColor:'#075b4d',borderRadius:16,padding:16,marginBottom:20,elevation:3},
  heroHeader:{flexDirection:'row-reverse',alignItems:'center',gap:10},
  heroTitle:{fontFamily:FONT.bold,fontSize:19,color:'#fff',textAlign:'right',flex:1},
  heroSubtitle:{fontFamily:FONT.regular,fontSize:13,color:'#d8f3e8',textAlign:'right',lineHeight:22,marginTop:9},
  heroStat:{flexDirection:'row-reverse',alignItems:'center',gap:9,backgroundColor:'rgba(255,255,255,0.14)',borderWidth:1,borderColor:'rgba(255,255,255,0.18)',borderRadius:16,padding:14,marginTop:16},
  heroNumber:{fontFamily:FONT.bold,color:'#fff',fontSize:22},
  heroStatText:{fontFamily:FONT.regular,color:'#fff',fontSize:12},
  listHeader:{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center',marginBottom:12,flexWrap:'wrap',gap:8},
  listTitle:{fontFamily:FONT.bold,color:C.ink,fontSize:16},
  listHint:{fontFamily:FONT.regular,color:C.muted,fontSize:13},
  card:{backgroundColor:'#fff',borderWidth:1,borderColor:'#dce9e5',borderRadius:22,padding:17,marginBottom:14,elevation:2},
  cardHeader:{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:8,marginBottom:14},
  lineBadge:{flexDirection:'row-reverse',alignItems:'center',gap:8,backgroundColor:'#e8f5ee',borderRadius:12,paddingHorizontal:12,paddingVertical:9},
  lineTitle:{fontFamily:FONT.bold,color:C.brand,fontSize:15},
  cardCaption:{fontFamily:FONT.regular,color:C.muted,fontSize:13},
  person:{borderRadius:15,padding:14,marginBottom:9},
  personHeader:{flexDirection:'row-reverse',alignItems:'center',gap:7},
  personLabel:{fontFamily:FONT.bold,fontSize:13},
  personName:{fontFamily:FONT.bold,color:C.ink,fontSize:15,textAlign:'right',marginTop:9,lineHeight:25},
  countRow:{flexDirection:'row-reverse',alignItems:'baseline',gap:7,marginTop:7},
  countNumber:{fontFamily:FONT.bold,fontSize:23},
  countUnit:{fontFamily:FONT.regular,color:C.slate,fontSize:12},
});

function ExpiryHero({ title, description, total, filtered, icon }) {
  return <View style={op.hero}>
    <View style={{flexDirection:'row-reverse',alignItems:'center',gap:10}}>
      <MaterialCommunityIcons name={icon} size={26} color="#fff"/>
      <View style={{flex:1}}><Text style={op.heroTitle}>{title}</Text><Text style={op.heroDesc}>{description}</Text></View>
    </View>
    <View style={op.heroStats}>
      <View style={op.heroStat}><Text style={op.heroStatNum}>{faNum(total)}</Text><Text style={op.heroStatLabel}>کل موارد دریافتی</Text></View>
      <View style={op.heroStat}><Text style={op.heroStatNum}>{faNum(filtered)}</Text><Text style={op.heroStatLabel}>نتایج فیلترشده</Text></View>
    </View>
  </View>;
}
function ExpiryInfo({ label, value }) {
  return <View style={op.infoRow}><Text style={op.infoValue} numberOfLines={2}>{faNum(value ?? '—')}</Text><Text style={op.infoLabel}>{label}</Text></View>;
}
function ExpiryVehiclePlate({ plate }) {
  return <View style={op.platePanel}>
    <View style={op.platePanelHeading}><MaterialCommunityIcons name="car-outline" size={19} color={C.brand}/><Text style={op.platePanelTitle}>پلاک تاکسی</Text></View>
    {parseTaxiPlate(plate)
      ? <TaxiPlate plate={plate} compact />
      : <View style={op.plateFallback}><MaterialCommunityIcons name="alert-circle-outline" size={20} color={C.slate}/><Text style={op.plateFallbackText}>پلاک ثبت‌شده: {faNum(plate || 'نامشخص')}</Text></View>}
  </View>;
}
function ExpiryFilterDates({ from, to, setFrom, setTo, setPick }) {
  return <View><Text style={op.fieldLabel}>بازه تاریخ انقضا</Text>
    <View style={op.dateButtons}>
      <TouchableOpacity style={op.dateButton} onPress={()=>setPick('from')}><Text style={op.dateText}>{from?jLabel(from.jy,from.jm,from.jd):'از تاریخ'}</Text></TouchableOpacity>
      <TouchableOpacity style={op.dateButton} onPress={()=>setPick('to')}><Text style={op.dateText}>{to?jLabel(to.jy,to.jm,to.jd):'تا تاریخ'}</Text></TouchableOpacity>
    </View>
    {(from||to)?<TouchableOpacity style={op.resetButton} onPress={()=>{setFrom(null);setTo(null)}}><Text style={op.resetText}>پاک‌کردن بازه تاریخ</Text></TouchableOpacity>:null}
  </View>;
}
export function ExpInsuranceScreen({ navigation }) {
  const insurance = useFetch('/my/expiring?type=insurance&include_missing=1');
  const inspection = useFetch('/my/expiring?type=inspection&include_missing=1');
  const taxiLicense = useFetch('/my/expiring?type=taxi&include_missing=1');
  const operationLicense = useFetch('/my/expiring?type=oplic&include_missing=1');
  const ins=insurance.data,insp=inspection.data;
  const lineResource=useMyLines();
  const myLines=lineResource.data||[];
  const taxi=taxiLicense.data,operation=operationLicense.data;
  const [q, setQ] = useState(''); const [f, setF] = useState('all');
  const [plateQ, setPlateQ] = useState(''); const [lineFilter, setLineFilter] = useState(null);
  const [page, setPage] = useState(1);
  const [from, setFrom] = useState(null); const [to, setTo] = useState(null); const [pick, setPick] = useState(null);
  const [smsing, setSmsing] = useState(null);
  const openDriver = async (r) => {
    const nationalId=String(r.owner_national_id||r.national_id||'').trim();
    if(!nationalId){Alert.alert('پرونده تاکسیران','کد ملی تاکسیران به این رکورد پیوند نشده است.');return;}
    if(await openCachedDriver(nationalId,navigation))return;
    try{
      const result=await request('/search?national_id='+encodeURIComponent(nationalId),{noStore:true});
      if(result?.type!=='driver'||!result.driver)throw new Error('اطلاعات تاکسیران یافت نشد.');
      navigation.navigate('Driver',{driver:result.driver,vehicle:result.vehicle||{},warnings:Array.isArray(result.warnings)?result.warnings:[],temp_lines:Array.isArray(result.temp_lines)?result.temp_lines:[]});
    }catch(error){Alert.alert('دریافت پرونده ناموفق بود',error?.message||'اطلاعات تاکسیران دریافت نشد.');}
  };
  const openNotice = async (r) => {
    const nid = r.owner_national_id || r.national_id;
    if (!nid) { Alert.alert('توجه', 'کد ملی راننده موجود نیست.'); return; }
    if(await openCachedDriver(nid,navigation,'Notice',{preset:r._k}))return;
    try { const res = await request('/search?national_id=' + nid);
      if (res.type === 'driver') navigation.navigate('Notice', { driver: res.driver, warnings: res.warnings || [], preset: r._k });
    } catch (e) { Alert.alert('خطا', 'راننده یافت نشد.'); }
  };
  const sendSms = async (r) => {
    const key=String(r.plate||r.national_id||'')+r._type;
    setSmsing(key);
    try {
      if(r._type==='insurance'||r._type==='inspection')await request('/admin/expiry-sms', { method: 'POST', body: { plate: r.plate, kind:r._type } });
      else await request('/admin/license-sms', { method:'POST', body:{national_id:r.national_id,kind:r._type==='taxi'?'taxi':'oplic'} });
      Alert.alert('ارسال شد', `پیامک یادآوری ${r._k} برای راننده ارسال شد.`);
    } catch (e) { Alert.alert('خطا', e.message || 'ارسال ناموفق بود.'); }
    finally { setSmsing(null); }
  };
  const lineCode = useMemo(() => { const l = myLines.find((x) => String(x.id) === String(lineFilter)); return l ? String(l.code) : null; }, [lineFilter, myLines]);
  const list = useMemo(() => {
    if (ins === null || insp === null || taxi === null || operation === null) return null;
    let l = [];
    const records=[['insurance',ins,'بیمه'],['inspection',insp,'معاینه فنی'],['oplic',operation,'بهره‌برداری'],['taxi',taxi,'پروانه تاکسیرانی']];
    for(const [type,items,label] of records)if(f==='all'||f===type)l=l.concat(items.map(r=>({...r,_type:type,_k:label})));
    l = l.filter((r) => matchq({ plate:r.plate,model:r.model_name||r.model,line:r.line,k:r._k,nid:r.national_id||r.owner_national_id,name:[r.first_name,r.last_name,r.beneficiary].filter(Boolean).join(' ') },q));
    if (plateQ) l = l.filter((r) => plateMatch(r.plate, plateQ));
    if (lineCode) l = l.filter((r) => String(r.line) === lineCode);
    if (from || to) { const ff = from ? [from.jy, from.jm, from.jd] : null; const tt = to ? [to.jy, to.jm, to.jd] : null; l = l.filter((r) => inJRange(r.expire, ff, tt)); }
    l.sort((a, b) => expKey(a.expire) - expKey(b.expire));
    return l;
  }, [ins, insp, taxi, operation, q, f, from, to, plateQ, lineCode]);
  useEffect(() => { setPage(1); }, [q, f, from, to, plateQ, lineFilter]);
  if (list === null) return <ReportFeedback full states={[insurance,inspection,taxiLicense,operationLicense,lineResource]}/>;
  const shown = list.slice(0, page * PAGE);
  const total=(ins?.length||0)+(insp?.length||0)+(taxi?.length||0)+(operation?.length||0);
  const typeOptions=[['all','همهٔ موارد'],['insurance','بیمه'],['inspection','معاینه فنی'],['oplic','بهره‌برداری'],['taxi','پروانه تاکسیرانی']];
  const profileName=r=>[r.first_name,r.last_name].filter(Boolean).join(' ')||r.beneficiary||'';
  const validityTone=status=>status==='فاقد اعتبار'||status==='تاریخ نامعتبر'||status==='منقضی'
    ?{backgroundColor:'#fdebed',color:'#a52d38'}
    :status==='رو به انقضا'?{backgroundColor:'#fff2d8',color:'#8a5a00'}
    :{backgroundColor:'#e8f6ef',color:C.brand};
  const sendingKey=r=>String(r.plate||r.national_id||'')+r._type;
  return (
    <View style={s.wrap}>
      <FlatList contentContainerStyle={{ padding: 14 }} data={shown} keyExtractor={(_, i) => String(i)}
        onEndReached={() => { if (shown.length < list.length) setPage((p) => p + 1); }} onEndReachedThreshold={0.4}
        ListHeaderComponent={<>
          <ReportFeedback states={[insurance,inspection,taxiLicense,operationLicense,lineResource]}/>
          <ExpiryHero title="اعتبار تاکسیرانان و ناوگان" description="بیمه، معاینه فنی، بهره‌برداری و پروانه تاکسیرانی؛ شامل موارد فاقد تاریخ، منقضی و نزدیک به انقضا." total={total} filtered={list.length} icon="shield-car"/>
          <View style={op.filters}><Text style={op.filterTitle}>نوع اعتبار و فیلتر نتایج</Text>
            <View style={[s.frow,{flexWrap:'wrap',marginTop:10}]}>{typeOptions.map(([id,label])=><TouchableOpacity key={id} accessibilityRole="button" accessibilityState={{selected:f===id}} style={[s.fchip,f===id&&s.fchipOn]} onPress={()=>setF(id)}><Text style={[s.fchipTxt,f===id&&{color:'#fff'}]}>{label}</Text></TouchableOpacity>)}</View>
            <ExpiryFilters q={q} setQ={setQ} plateQ={plateQ} setPlateQ={setPlateQ} lineFilter={lineFilter} setLineFilter={setLineFilter} lines={myLines} />
            <ExpiryFilterDates from={from} to={to} setFrom={setFrom} setTo={setTo} setPick={setPick}/>
          </View>
          <View style={op.resultRow}><Text style={op.resultText}>{faNum(list.length)} نتیجه</Text><Text style={op.resultHint}>مرتب‌شده بر اساس نزدیک‌ترین تاریخ انقضا</Text></View>
        </>}
        ListEmptyComponent={<Empty />}
        ListFooterComponent={shown.length < list.length ? <Text style={s.more}>در حال بارگذاری بیشتر…</Text> : null}
        renderItem={({ item: r }) => (
          <View style={op.vehicleCard}>
            <View style={op.cardTop}>
              {r.first_name?<DriverPhotoAvatar driver={r} size={44}/>:<View style={op.cardHeading}><MaterialCommunityIcons name={r._type==='oplic'?'file-document-alert-outline':'shield-alert-outline'} size={20} color={C.brand}/><Text style={op.cardHeadingText}>{r._type==='oplic'?'اعتبار بهره‌برداری':'اعتبار خودرو'}</Text></View>}
              {profileName(r)?<TouchableOpacity accessibilityRole="button" disabled={!(r.national_id||r.owner_national_id)} onPress={()=>openDriver(r)}><Text style={op.plateTitle}>{profileName(r)}</Text></TouchableOpacity>:null}
              <View style={{flexDirection:'row-reverse',flexWrap:'wrap',gap:5}}><View style={op.statusTag}><Text style={op.statusText}>{r._k}</Text></View><View style={[op.statusTag,{backgroundColor:validityTone(r.validity_status).backgroundColor}]}><Text style={[op.statusText,{color:validityTone(r.validity_status).color}]}>{r.validity_status||'وضعیت نامشخص'}</Text></View></View>
            </View>
            {r.plate?<TouchableOpacity accessibilityRole="button" disabled={!(r.national_id||r.owner_national_id)} onPress={()=>openDriver(r)}><ExpiryVehiclePlate plate={r.plate}/></TouchableOpacity>:null}
            <View style={op.cardDivider}/>
            <ExpiryInfo label="تاکسیران / بهره‌بردار" value={profileName(r)||'نامشخص'}/>
            {r.model_name||r.model?<ExpiryInfo label="مدل خودرو" value={r.model_name||r.model}/>:null}
            <ExpiryInfo label="خط فعالیت" value={r.line?'خط '+faNum(r.line):'نامشخص'}/>
            <View style={op.expiryRow}><Text style={op.expiryValue}>{faNum(r.expire||'نامشخص')}</Text><Text style={op.expiryLabel}>تاریخ انقضای {r._k}</Text></View>
            <View style={op.actionRow}>
              <TouchableOpacity accessibilityRole="button" style={op.actionNotice} onPress={() => openNotice(r)}><MaterialCommunityIcons name="pencil-outline" size={18} color="#2746a6"/><Text style={op.actionNoticeText}>ثبت تذکر</Text></TouchableOpacity>
              {(r.national_id||r.owner_national_id)?<TouchableOpacity accessibilityRole="button" style={op.actionNotice} onPress={()=>openDriver(r)}><MaterialCommunityIcons name="account-details-outline" size={18} color="#2746a6"/><Text style={op.actionNoticeText}>پرونده تاکسیران</Text></TouchableOpacity>:null}
              <TouchableOpacity accessibilityRole="button" style={op.actionSms} disabled={smsing===sendingKey(r)||['فاقد اعتبار','تاریخ نامعتبر'].includes(r.validity_status)} onPress={() => sendSms(r)}><MaterialCommunityIcons name="message-text-outline" size={18} color={C.brand}/><Text style={op.actionSmsText}>{smsing===sendingKey(r)?'در حال ارسال…':['فاقد اعتبار','تاریخ نامعتبر'].includes(r.validity_status)?'تاریخ اعتبار ثبت نشده':'ارسال پیامک'}</Text></TouchableOpacity>
            </View>
          </View>
        )} />
      <JDatePicker visible={!!pick} onClose={() => setPick(null)} initial={null} onSelect={(d) => { const v = { jy: d.jy, jm: d.jm, jd: d.jd }; if (pick === 'from') setFrom(v); else setTo(v); }} />
    </View>
  );
}

export function ExpTaxiScreen({ navigation }) {
  const resource = useFetch('/my/expiring?type=taxi');
  const rows=resource.data;
  const lineResource=useMyLines();
  const myLines=lineResource.data||[];
  const [q, setQ] = useState('');
  const [plateQ, setPlateQ] = useState(''); const [lineFilter, setLineFilter] = useState(null);
  const [page, setPage] = useState(1);
  const [from, setFrom] = useState(null); const [to, setTo] = useState(null); const [pick, setPick] = useState(null);
  const [smsing, setSmsing] = useState(null);
  const notice = async (nid) => {
    if(await openCachedDriver(nid,navigation,'Notice'))return;
    try { const res = await request('/search?national_id=' + nid);
      if (res.type === 'driver') navigation.navigate('Notice', { driver: res.driver, warnings: res.warnings || [] });
    } catch (e) {}
  };
  const sendLicSms = async (r) => {
    setSmsing(r.national_id);
    try {
      await request('/admin/license-sms', { method: 'POST', body: { national_id: r.national_id, kind: 'taxi' } });
      Alert.alert('ارسال شد', 'پیامک پروانهٔ تاکسیرانی برای راننده ارسال شد.');
    } catch (e) { Alert.alert('خطا', e.message || 'ارسال ناموفق بود.'); }
    finally { setSmsing(null); }
  };
  const lineCode = useMemo(() => { const l = myLines.find((x) => String(x.id) === String(lineFilter)); return l ? String(l.code) : null; }, [lineFilter, myLines]);
  const list = useMemo(() => {
    if (rows === null) return null;
    let l = rows.filter((r) => matchq({ n: r.first_name, l: r.last_name, nid: r.national_id, line: r.line }, q));
    if (plateQ) l = l.filter((r) => plateMatch(r.plate, plateQ));
    if (lineCode) l = l.filter((r) => String(r.line) === lineCode);
    if (from || to) { const ff = from ? [from.jy, from.jm, from.jd] : null; const tt = to ? [to.jy, to.jm, to.jd] : null; l = l.filter((r) => inJRange(r.expire, ff, tt)); }
    l.sort((a, b) => expKey(a.expire) - expKey(b.expire));
    return l;
  }, [rows, q, from, to, plateQ, lineCode]);
  useEffect(() => { setPage(1); }, [q, from, to, plateQ, lineFilter]);
  if (list === null) return <ReportFeedback full states={[resource,lineResource]}/>;
  const shown = list.slice(0, page * PAGE);
  return (
    <View style={s.wrap}>
      <FlatList contentContainerStyle={{ padding: 14 }} data={shown} keyExtractor={(_, i) => String(i)}
        onEndReached={() => { if (shown.length < list.length) setPage((p) => p + 1); }} onEndReachedThreshold={0.4}
        ListHeaderComponent={<>
          <ReportFeedback states={[resource,lineResource]}/>
          <ExpiryHero title="افراد فاقد اعتبار" description="بررسی اعتبار پروانه تاکسیرانی و پیگیری رانندگان" total={rows?.length||0} filtered={list.length} icon="card-account-details-outline"/>
          <View style={op.filters}><Text style={op.filterTitle}>جستجو و پالایش افراد</Text>
            <ExpiryFilters q={q} setQ={setQ} plateQ={plateQ} setPlateQ={setPlateQ} lineFilter={lineFilter} setLineFilter={setLineFilter} lines={myLines} />
            <ExpiryFilterDates from={from} to={to} setFrom={setFrom} setTo={setTo} setPick={setPick}/>
          </View>
          <View style={op.resultRow}><Text style={op.resultText}>{faNum(list.length)} نفر</Text><Text style={op.resultHint}>بر اساس نزدیک‌ترین تاریخ انقضا</Text></View>
        </>}
        ListEmptyComponent={<Empty />}
        ListFooterComponent={shown.length < list.length ? <Text style={s.more}>در حال بارگذاری بیشتر…</Text> : null}
        renderItem={({ item: r }) => (
          <View style={op.vehicleCard}>
            <View style={op.cardTop}><DriverPhotoAvatar driver={r} size={46}/><Text style={op.plateTitle}>{r.first_name} {r.last_name}</Text><View style={op.statusTag}><Text style={op.statusText}>نیازمند بررسی اعتبار</Text></View></View>
            <View style={op.cardDivider}/>
            <ExpiryInfo label="کد ملی" value={r.national_id}/>
            <ExpiryInfo label="خط فعالیت" value={r.line?'خط '+faNum(r.line):'نامشخص'}/>
            <View style={op.expiryRow}><Text style={op.expiryValue}>{faNum(r.expire||'نامشخص')}</Text><Text style={op.expiryLabel}>تاریخ انقضای پروانه</Text></View>
            <View style={op.actionRow}>
              <TouchableOpacity style={op.actionNotice} onPress={() => notice(r.national_id)}><Text style={op.actionNoticeText}>✎ ثبت تذکر</Text></TouchableOpacity>
              <TouchableOpacity style={op.actionSms} disabled={smsing === r.national_id} onPress={() => sendLicSms(r)}><Text style={op.actionSmsText}>{smsing === r.national_id ? 'در حال ارسال…' : '✉ ارسال پیامک'}</Text></TouchableOpacity>
            </View>
          </View>
        )} />
      <JDatePicker visible={!!pick} onClose={() => setPick(null)} initial={null} onSelect={(d) => { const v = { jy: d.jy, jm: d.jm, jd: d.jd }; if (pick === 'from') setFrom(v); else setTo(v); }} />
    </View>
  );
}

function teamDialNumber(value) {
  const digits = String(value || '').replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[\s()\-]/g, '');
  return /^\+?[0-9]{10,15}$/.test(digits) ? digits : null;
}

async function callTeamMember(value) {
  const number = teamDialNumber(value);
  if (!number) return;
  try {
    await Linking.openURL('tel:' + number);
  } catch (_error) {
    Alert.alert('تماس امکان‌پذیر نیست', 'برنامه شماره‌گیر در این دستگاه در دسترس نیست.');
  }
}

export function TeamReportScreen() {
  const [team, setTeam] = useState(null);
  const [teamBusy, setTeamBusy] = useState(false);
  const [teamError, setTeamError] = useState('');
  const refreshTeam = async () => {
    setTeamBusy(true);
    try {
      const result = await request('/my/team');
      if (!result || typeof result !== 'object' || Array.isArray(result) || !result.groups) throw new Error('پاسخ زیرمجموعه‌ها معتبر نیست.');
      setTeam(result);setTeamError('');
    } catch(e) { setTeamError(e?.message || 'دریافت زیرمجموعه‌ها ناموفق بود.'); }
    finally { setTeamBusy(false); }
  };
  useEffect(() => { cachedValue('/my/team').then(saved => { if(saved?.groups) setTeam(saved); }).finally(refreshTeam); }, []);
  const d = team;
  const [linesModal, setLinesModal] = useState(null); // {name, lines}
  const [photoPreview, setPhotoPreview] = useState(null);
  const [filter, setFilter] = useState('all');
  const [regionFilter, setRegionFilter] = useState('all');
  const [query, setQuery] = useState('');
  if (d === null && teamBusy) return <Loading />;
  if (d === null) return <View style={s.center}><Text style={s.empty}>{teamError || 'اطلاعات زیرمجموعه در دسترس نیست.'}</Text><TouchableOpacity onPress={refreshTeam} style={tm.retry}><Text style={tm.retryText}>تلاش دوباره</Text></TouchableOpacity></View>;
  // Scope is determined by the server; local filters only narrow the authorized list.
  const normalizeSearch = (value) => String(value || '').replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/\s+/g, ' ').trim().toLocaleLowerCase();
  const members = Object.values(d.groups || {}).flat();
  const regions = [...new Map(members.map((m) => [String(m.zone_id ?? ''), {
    id: String(m.zone_id ?? ''), name: m.zone_name || 'بدون منطقه',
  }])).values()].sort((a, b) => a.name.localeCompare(b.name, 'fa'));
  const statusOf = (m) => m.attendance_status || (m.is_present ? 'present' : 'absent');
  const search = normalizeSearch(query);
  const visibleMembers = members.filter((m) =>
    (filter === 'all' || statusOf(m) === filter) &&
    (regionFilter === 'all' || String(m.zone_id ?? '') === regionFilter) &&
    (!search || [m.name, m.first_name, m.last_name, m.phone, m.zone_name, m.role_title, ...(m.lines || [])].some((v) => normalizeSearch(v).includes(search)))
  );
  const grouped = new Map();
  for (const member of visibleMembers) {
    const key = String(member.zone_id ?? '');
    if (!grouped.has(key)) grouped.set(key, { name: member.zone_name || 'بدون منطقه', members: [] });
    grouped.get(key).members.push(member);
  }
  const groups = [...grouped.entries()].sort((a, b) => a[1].name.localeCompare(b[1].name, 'fa'));
  for (const [, region] of groups) region.members.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'fa'));
  const statusMeta = {
    present: { label: 'حاضر در شیفت', icon: 'check-circle', color: '#087c58', bg: '#e4f7ee' },
    completed: { label: 'شیفت انجام‌شده', icon: 'check-all', color: '#3662a1', bg: '#e9f1ff' },
    absent: { label: 'فاقد حضور فعال', icon: 'clock-outline', color: '#a45428', bg: '#fff2e5' },
  };
  return (
    <ScrollView persistentScrollbar={true} style={s.wrap} contentContainerStyle={{ padding: 14, paddingBottom: 36 }}>
      <View style={tm.refreshRow}><TouchableOpacity accessibilityRole="button" disabled={teamBusy} onPress={refreshTeam} style={tm.refreshButton}><MaterialCommunityIcons name="refresh" size={18} color={C.brand}/><Text style={tm.refreshText}>{teamBusy?'در حال به‌روزرسانی…':'به‌روزرسانی'}</Text></TouchableOpacity>{teamError?<Text style={tm.refreshWarning}>نمایش آخرین اطلاعات ذخیره‌شده</Text>:null}</View>
      {(d.busiest || d.idlest) && (
        <View style={s.card}><Text style={s.title}>کارایی زیرمجموعه</Text>
          {d.busiest && <View style={s.row}><Text style={[s.k, { color: C.ok }]}>پرکارترین: {d.busiest.name}</Text><Text style={s.v}>{faNum(Number(d.busiest.total))}</Text></View>}
          {d.idlest && <View style={s.row}><Text style={[s.k, { color: C.danger }]}>کم‌کارترین: {d.idlest.name}</Text><Text style={s.v}>{faNum(Number(d.idlest.total))}</Text></View>}
        </View>
      )}
      <View style={tm.hero}>
        <View style={tm.heroHead}><MaterialCommunityIcons name="account-group-outline" size={26} color="#fff"/><View style={{ flex: 1 }}><Text style={tm.heroTitle}>زیرمجموعه من</Text><Text style={tm.heroCaption}>وضعیت تردد امروز نیروهای مناطق تحت مسئولیت</Text></View></View>
        <View style={tm.stats}>
          {[
            { key: 'all', label: 'کل نیروها', count: d.total, color: '#e4f7f1' },
            { key: 'present', label: 'حاضر در شیفت', count: d.present, color: '#b5f2ce' },
            { key: 'completed', label: 'شیفت انجام‌شده', count: d.completed, color: '#cde2ff' },
            { key: 'absent', label: 'فاقد حضور فعال', count: d.absent, color: '#ffe4bc' },
          ].map((it) => <TouchableOpacity key={it.key} onPress={() => setFilter(it.key)} style={[tm.stat, filter === it.key && tm.statSelected]}>
            <Text style={[tm.statCount, { color: it.color }]}>{faNum(Number(it.count || 0))}</Text>
            <Text style={tm.statLabel}>{it.label}</Text>
          </TouchableOpacity>)}
        </View>
      </View>
      <View style={tm.searchBox}><MaterialCommunityIcons name="magnify" size={21} color={C.muted}/><TextInput style={tm.searchInput} value={query} onChangeText={setQuery} placeholder="جستجوی لحظه‌ای نام و نام خانوادگی..." placeholderTextColor={C.muted}/>{!!query && <TouchableOpacity accessibilityRole="button" accessibilityLabel="پاک کردن جستجوی گزارش" hitSlop={10} onPress={() => setQuery('')}><MaterialCommunityIcons name="close-circle" size={20} color={C.muted}/></TouchableOpacity>}</View>
      <Text style={tm.regionFilterLabel}>فیلتر براساس منطقه</Text>
      <ScrollView horizontal persistentScrollbar={false} showsHorizontalScrollIndicator={false} style={tm.regionScroller} contentContainerStyle={tm.regionChips}>
        {[{ id: 'all', name: 'همه مناطق' }, ...regions].map((region) => (
          <TouchableOpacity key={region.id} accessibilityRole="button" accessibilityState={{ selected: regionFilter === region.id }}
            onPress={() => setRegionFilter(region.id)} style={[tm.regionChip, regionFilter === region.id && tm.regionChipSelected]}>
            <Text style={[tm.regionChipText, regionFilter === region.id && tm.regionChipTextSelected]}>{region.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <Text style={tm.resultsTitle}>{faNum(visibleMembers.length)} نیرو در {faNum(groups.length)} منطقه</Text>
      {groups.length === 0 ? <Empty /> : groups.map(([regionId, region]) => (
        <View key={regionId} style={tm.groupCard}>
          <View style={tm.groupHead}><View style={tm.groupIcon}><MaterialCommunityIcons name="map-marker-multiple-outline" size={19} color={C.brand}/></View><Text style={tm.groupTitle}>{region.name}</Text><Text style={tm.groupCount}>{faNum(region.members.length)} نفر</Text></View>
          {region.members.map((m) => (
            <View key={m.id} style={tm.memberRow}>
              <View style={tm.personHead}><TeamMemberAvatar name={m.name} photo={m.photo} onPress={(source) => setPhotoPreview({ name: m.name, source })}/><View style={{ flex: 1 }}><Text style={tm.memberName}>{m.name}</Text><Text style={tm.memberRole}>{[m.role_title, m.zone_name ? 'منطقه ' + m.zone_name : null].filter(Boolean).join(' · ')}</Text></View></View>
              <View style={tm.contactRow}>
                <View style={tm.contactInfo}><MaterialCommunityIcons name="cellphone" size={19} color={C.slate}/><Text style={tm.contactNumber}>{m.phone ? faNum(m.phone) : 'شماره همراه ثبت نشده'}</Text></View>
                {teamDialNumber(m.phone) ? <TouchableOpacity accessibilityRole="button" accessibilityLabel={`تماس با ${m.name}`} onPress={() => callTeamMember(m.phone)} style={tm.callButton} activeOpacity={0.75}>
                  <MaterialCommunityIcons name="phone-outline" size={19} color="#fff"/><Text style={tm.callButtonText}>تماس</Text>
                </TouchableOpacity> : null}
              </View>
              <View style={[tm.statusTag, { backgroundColor: statusMeta[statusOf(m)]?.bg || statusMeta.absent.bg }]}><MaterialCommunityIcons name={statusMeta[statusOf(m)]?.icon || 'clock-outline'} size={16} color={statusMeta[statusOf(m)]?.color || C.slate}/><Text style={[tm.statusText, { color: statusMeta[statusOf(m)]?.color || C.slate }]}>{statusMeta[statusOf(m)]?.label || 'فاقد حضور فعال'}</Text></View>
              {(m.attendance_sessions || []).length ? <View style={tm.sessions}>
                <Text style={tm.sessionsTitle}>ترددهای امروز · {faNum(m.attendance_sessions.length)} نوبت</Text>
                {m.attendance_sessions.map((a, index) => <View key={index} style={tm.sessionRow}>
                  <Text style={tm.sessionIndex}>نوبت {faNum(index + 1)}</Text>
                  <Text style={tm.sessionIn}>ورود {faNum(a.check_in_time || '—')}</Text>
                  <Text style={tm.sessionOut}>{a.check_out_time ? 'خروج ' + faNum(a.check_out_time) : 'خروج ثبت نشده'}</Text>
                </View>)}
              </View> : <Text style={tm.memberNoEntry}>امروز ورود ثبت نشده است</Text>}
              {!!m.line_count && <TouchableOpacity style={tm.linesButton} onPress={() => setLinesModal({ name: m.name, lines: m.lines || [] })}>
                <MaterialCommunityIcons name="map-marker-path" size={18} color={C.brand}/><Text style={tm.linesButtonTxt} numberOfLines={2}>خطوط: {(m.lines || []).slice(0, 4).map(faNum).join('، ')}{m.line_count > 4 ? ' و ...' : ''}</Text><Text style={tm.linesCount}>{faNum(m.line_count)} خط</Text><MaterialCommunityIcons name="chevron-left" size={19} color={C.brand}/>
              </TouchableOpacity>}
            </View>
          ))}
        </View>
      ))}

      <Modal visible={!!linesModal} transparent animationType="fade" onRequestClose={() => setLinesModal(null)}>
        <View style={tm.modalBg}>
          <View style={tm.modalBox}>
            <Text style={tm.modalTitle}>خطوط {linesModal?.name}</Text>
            <Text style={tm.modalSub}>{faNum(linesModal?.lines?.length || 0)} خط اختصاص‌یافته</Text>
            <ScrollView persistentScrollbar={true} style={{ maxHeight: 340, marginVertical: 10 }}>
              <View style={tm.chipWrap}>
                {(linesModal?.lines || []).map((l, i) => (
                  <View key={i} style={tm.lineChip}><Text style={tm.lineChipTxt}>خط {faNum(l)}</Text></View>
                ))}
              </View>
            </ScrollView>
            <TouchableOpacity style={tm.closeBtn} onPress={() => setLinesModal(null)}>
              <Text style={tm.closeTxt}>بستن</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <Modal visible={!!photoPreview} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setPhotoPreview(null)}>
        <View style={tm.photoPreviewBg}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="بستن تصویر" style={tm.photoPreviewClose} onPress={() => setPhotoPreview(null)}>
            <MaterialCommunityIcons name="close" size={27} color="#fff"/>
          </TouchableOpacity>
          {photoPreview?.source ? <CachedImage source={photoPreview.source} style={tm.photoPreviewImage} resizeMode="contain"/> : null}
          <Text style={tm.photoPreviewName}>{photoPreview?.name}</Text>
        </View>
      </Modal>
    </ScrollView>
  );
}

function TeamMemberAvatar({name,photo,onPress}) {
  const [failed,setFailed]=useState(false);
  useEffect(()=>setFailed(false),[photo]);
  let source=null;
  if(typeof photo==='string' && photo.trim()){
    const trimmed=photo.trim();
    const usable=trimmed.startsWith('data:') || trimmed.startsWith('/api/') || /^https?:\/\//i.test(trimmed)
      ? trimmed : /^(\/9j\/|iVBOR)/.test(trimmed) ? `data:image/${trimmed.startsWith('iVBOR')?'png':'jpeg'};base64,${trimmed}` : null;
    if(usable)source=imageSource(usable);
  }
  return <TouchableOpacity style={tm.avatar} accessibilityRole="button" accessibilityLabel={`نمایش تصویر ${name||'کاربر'}`} accessibilityState={{disabled: !source || failed}} disabled={!source || failed} onPress={() => onPress?.(source)} activeOpacity={0.75}>
    {source&&!failed?<CachedImage source={source} style={tm.avatarImage} resizeMode="cover" onError={()=>setFailed(true)}/>
      :<MaterialCommunityIcons name="account-outline" size={23} color={C.brand}/>}
  </TouchableOpacity>;
}

const tm = StyleSheet.create({
  retry:{backgroundColor:C.brand,padding:13,borderRadius:12,marginTop:12},
  retryText:{fontFamily:FONT.bold,color:'#fff'},
  refreshRow:{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',marginBottom:10},
  refreshButton:{flexDirection:'row-reverse',alignItems:'center',gap:6,backgroundColor:'#e7f3ee',borderRadius:12,padding:10},
  refreshText:{fontFamily:FONT.bold,color:C.brand,fontSize:12},
  refreshWarning:{fontFamily:FONT.regular,color:C.muted,fontSize:11},
  hero: { backgroundColor: '#075f51', borderRadius: 16, padding: 16, marginBottom: 15, elevation: 3 },
  heroHead: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12, marginBottom: 16 },
  heroTitle: { fontFamily: FONT.bold, color: '#fff', fontSize: 21, textAlign: 'right' },
  heroCaption: { fontFamily: FONT.regular, color: '#d7ebe5', fontSize: 13, textAlign: 'right', marginTop: 3 },
  stats: { flexDirection: 'row-reverse', gap: 6 },
  stat: { flex: 1, minWidth: 0, borderRadius: 15, backgroundColor: 'rgba(255,255,255,.12)', borderWidth: 1, borderColor: 'rgba(245,221,170,.2)', paddingVertical: 13, paddingHorizontal: 2, alignItems: 'center', gap: 5 },
  statSelected: { borderColor: '#f1d18c', backgroundColor: 'rgba(255,255,255,.25)' },
  statCount: { fontFamily: FONT.bold, fontSize: 22 },
  statLabel: { fontFamily: FONT.bold, fontSize: 13, color: '#fff', textAlign: 'center' },
  searchBox: { backgroundColor: '#fff', borderRadius: 17, borderWidth: 1, borderColor: '#dbe9e2', flexDirection: 'row-reverse', alignItems: 'center', gap: 9, paddingHorizontal: 13, marginBottom: 12, elevation: 1 },
  searchInput: { flex: 1, fontFamily: FONT.regular, color: C.ink, fontSize: 13, textAlign: 'right', paddingVertical: 12 },
  regionFilterLabel: { fontFamily: FONT.bold, fontSize: 13, color: C.ink, textAlign: 'right', marginBottom: 8 },
  regionScroller: { marginBottom: 10, flexGrow: 0 },
  regionChips: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, paddingVertical: 3 },
  regionChip: { minHeight: 48, justifyContent: 'center', borderRadius: 15, paddingHorizontal: 15, backgroundColor: '#fff', borderWidth: 1, borderColor: '#dbe9e2' },
  regionChipSelected: { backgroundColor: C.brand, borderColor: C.brand },
  regionChipText: { fontFamily: FONT.bold, fontSize: 12, color: C.ink },
  regionChipTextSelected: { color: '#fff' },
  resultsTitle: { fontFamily: FONT.bold, fontSize: 12, color: C.slate, marginBottom: 10, textAlign: 'right' },
  groupCard: { backgroundColor: '#fff', borderRadius: 20, borderWidth: 1, borderColor: '#deebe4', marginBottom: 14, overflow: 'hidden', elevation: 1 },
  groupHead: { flexDirection: 'row-reverse', alignItems: 'center', gap: 9, padding: 14, backgroundColor: '#e5f4ed' },
  groupIcon: { backgroundColor: '#dcefe8', borderRadius: 10, padding: 7 },
  groupTitle: { flex: 1, fontFamily: FONT.bold, fontSize: 14, color: C.ink, textAlign: 'right' },
  groupCount: { fontFamily: FONT.bold, fontSize: 11, color: C.brand },
  memberRow: { padding: 14, borderTopWidth: 1, borderTopColor: '#e5ece8' },
  personHead: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, marginBottom: 10 },
  contactRow: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  contactInfo: { flexDirection: 'row-reverse', alignItems: 'center', gap: 7, flex: 1, minWidth: 140 },
  contactNumber: { fontFamily: FONT.regular, color: C.ink, fontSize: 13, textAlign: 'right' },
  callButton: { minHeight: 48, minWidth: 94, paddingHorizontal: 14, borderRadius: 12, backgroundColor: C.brand, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 7 },
  callButtonText: { fontFamily: FONT.bold, color: '#fff', fontSize: 13 },
  avatar: { width: 46, height: 46, borderRadius: 14, backgroundColor: '#e9f4f0', alignItems: 'center', justifyContent: 'center', overflow:'hidden',borderWidth:1,borderColor:'#d7e8e1' },
  avatarImage: {width:'100%',height:'100%'},
  photoPreviewBg: {flex:1,backgroundColor:'rgba(3,10,16,.97)',alignItems:'center',justifyContent:'center',paddingHorizontal:12,paddingVertical:64},
  photoPreviewClose: {position:'absolute',top:44,right:20,width:48,height:48,borderRadius:24,backgroundColor:'rgba(255,255,255,.16)',alignItems:'center',justifyContent:'center',zIndex:2},
  photoPreviewImage: {width:'100%',height:'85%'},
  photoPreviewName: {fontFamily:FONT.bold,color:'#fff',fontSize:16,textAlign:'center',marginTop:12},
  avatarText: { fontFamily: FONT.bold, fontSize: 18, color: C.brand },
  memberName: { fontFamily: FONT.bold, color: C.ink, fontSize: 14, textAlign: 'right' },
  memberRole: { fontFamily: FONT.regular, color: C.muted, fontSize: 11.5, textAlign: 'right', marginTop: 3 },
  statusTag: { flexDirection: 'row-reverse', alignSelf: 'flex-start', alignItems: 'center', gap: 6, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 20, marginBottom: 9 },
  statusText: { fontFamily: FONT.bold, fontSize: 11.5 },
  sessions: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#edf0f5', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8 },
  sessionsTitle: { fontFamily: FONT.bold, color: C.slate, fontSize: 11, textAlign: 'right', marginBottom: 6 },
  sessionRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, paddingVertical: 5, flexWrap: 'wrap' },
  sessionIndex: { fontFamily: FONT.regular, fontSize: 10.5, color: C.muted, marginLeft: 'auto' },
  sessionIn: { fontFamily: FONT.bold, fontSize: 11.5, color: '#087c58' },
  sessionOut: { fontFamily: FONT.bold, fontSize: 11.5, color: '#3662a1' },
  memberNoEntry: { fontFamily: FONT.regular, color: C.muted, fontSize: 11.5, textAlign: 'right' },
  linesButton: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, backgroundColor: '#f0f7f4', borderRadius: 11, paddingHorizontal: 10, paddingVertical: 10, marginTop: 10 },
  linesButtonTxt: { flex: 1, fontFamily: FONT.regular, color: C.brand, fontSize: 11.5, textAlign: 'right' },
  linesCount: { fontFamily: FONT.bold, color: C.brand, fontSize: 10.5 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  modalBox: { backgroundColor: '#fff', borderRadius: 16, padding: 18, width: '100%', maxWidth: 380 },
  modalTitle: { fontFamily: FONT.bold, color: C.ink, fontSize: 16, textAlign: 'right' },
  modalSub: { fontFamily: FONT.regular, color: C.muted, fontSize: 12, textAlign: 'right', marginTop: 4 },
  chipWrap: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
  lineChip: { backgroundColor: '#eef7f3', borderRadius: 8, paddingVertical: 7, paddingHorizontal: 12, borderWidth: 1, borderColor: '#cfe8df' },
  lineChipTxt: { fontFamily: FONT.bold, color: C.brand, fontSize: 12.5 },
  closeBtn: { backgroundColor: C.brand, borderRadius: 10, paddingVertical: 11, alignItems: 'center' },
  closeTxt: { color: '#fff', fontFamily: FONT.bold, fontSize: 14 },
});

export function ExpOplicScreen({ navigation }) {
  const resource = useFetch('/my/expiring?type=oplic');
  const rows=resource.data;
  const lineResource=useMyLines();
  const myLines=lineResource.data||[];
  const [q, setQ] = useState('');
  const [plateQ, setPlateQ] = useState(''); const [lineFilter, setLineFilter] = useState(null);
  const [page, setPage] = useState(1);
  const [advanced, setAdvanced] = useState(false);
  const [sort, setSort] = useState('nearest');
  const [from, setFrom] = useState(null); const [to, setTo] = useState(null); const [pick, setPick] = useState(null);
  const [smsing, setSmsing] = useState(null);
  const sendSms = async (r) => {
    const nid = r.owner_national_id || r.national_id;
    if (!nid) { Alert.alert('توجه', 'کد ملی راننده موجود نیست.'); return; }
    setSmsing(r.plate);
    try {
      await request('/admin/license-sms', { method: 'POST', body: { national_id: nid, kind: 'oplic' } });
      Alert.alert('ارسال شد', 'پیامک پروانهٔ بهره‌برداری برای راننده ارسال شد.');
    } catch (e) { Alert.alert('خطا', e.message || 'ارسال ناموفق بود.'); }
    finally { setSmsing(null); }
  };
  const openNotice = async (r) => {
    const nid = r.owner_national_id || r.national_id;
    if (!nid) { Alert.alert('توجه', 'کد ملی راننده موجود نیست.'); return; }
    if(await openCachedDriver(nid,navigation,'Notice',{preset:'پروانهٔ بهره‌برداری'}))return;
    try { const res = await request('/search?national_id=' + nid);
      if (res.type === 'driver') navigation.navigate('Notice', { driver: res.driver, warnings: res.warnings || [], preset: 'پروانهٔ بهره‌برداری' });
    } catch (e) { Alert.alert('خطا', 'راننده یافت نشد.'); }
  };
  const lineCode = useMemo(() => { const l = myLines.find((x) => String(x.id) === String(lineFilter)); return l ? String(l.code) : null; }, [lineFilter, myLines]);
  const list = useMemo(() => {
    if (rows === null) return null;
    let l = rows.filter((r) => matchq({ plate: r.plate, ben: r.beneficiary, model: r.model_name || r.model, line: r.line, nid: r.national_id || r.owner_national_id }, q));
    if (plateQ) l = l.filter((r) => plateMatch(r.plate, plateQ));
    if (lineCode) l = l.filter((r) => String(r.line) === lineCode);
    if (from || to) { const ff = from ? [from.jy, from.jm, from.jd] : null; const tt = to ? [to.jy, to.jm, to.jd] : null; l = l.filter((r) => inJRange(r.expire, ff, tt)); }
    l.sort((a, b) => sort === 'nearest' ? expKey(a.expire) - expKey(b.expire) : expKey(b.expire) - expKey(a.expire));
    return l;
  }, [rows, q, from, to, plateQ, lineCode, sort]);
  useEffect(() => { setPage(1); }, [q, from, to, plateQ, lineFilter, sort]);
  if (list === null) return <ReportFeedback full states={[resource,lineResource]}/>;
  const shown = list.slice(0, page * PAGE);
  const resetFilters = () => { setQ(''); setPlateQ(''); setLineFilter(null); setFrom(null); setTo(null); setSort('nearest'); };
  const activeFilters = !!(q || plateQ || lineFilter || from || to || sort !== 'nearest');
  return (
    <View style={s.wrap}>
      <FlatList contentContainerStyle={{ padding: 14 }} data={shown} keyExtractor={(_, i) => String(i)}
        onEndReached={() => { if (shown.length < list.length) setPage((p) => p + 1); }} onEndReachedThreshold={0.4}
        ListHeaderComponent={<>
          <ReportFeedback states={[resource,lineResource]}/>
          <View style={op.hero}>
            <Text style={op.heroTitle}>خودروهای فاقد بهره‌برداری</Text>
            <Text style={op.heroDesc}>بررسی اعتبار پروانه بهره‌برداری و پیگیری خودروها</Text>
            <View style={op.heroStats}>
              <View style={op.heroStat}><Text style={op.heroStatNum}>{faNum(rows.length)}</Text><Text style={op.heroStatLabel}>کل موارد دریافتی</Text></View>
              <View style={op.heroStat}><Text style={op.heroStatNum}>{faNum(list.length)}</Text><Text style={op.heroStatLabel}>نتایج فیلترشده</Text></View>
            </View>
          </View>
          <View style={op.filters}>
            <Text style={op.filterTitle}>جستجو و پالایش خودروها</Text>
            <SearchBar value={q} onChange={setQ} placeholder="نام بهره‌بردار، کد ملی، پلاک، مدل یا خط…" />
            <View style={op.filterActions}>
              <TouchableOpacity style={[op.filterButton, advanced && op.filterButtonOn]} onPress={() => setAdvanced(!advanced)} accessibilityRole="button">
                <Text style={[op.filterButtonText, advanced && { color: '#fff' }]}>☷ {advanced ? 'بستن فیلترها' : 'فیلترهای پیشرفته'}</Text>
              </TouchableOpacity>
              {activeFilters && <TouchableOpacity style={op.resetButton} onPress={resetFilters}><Text style={op.resetText}>پاک‌کردن فیلترها</Text></TouchableOpacity>}
            </View>
            {advanced && <>
              <ExpiryFilters q={q} setQ={setQ} plateQ={plateQ} setPlateQ={setPlateQ} lineFilter={lineFilter} setLineFilter={setLineFilter} lines={myLines} hideSearch />
              <Text style={op.fieldLabel}>بازه تاریخ انقضای پروانه</Text>
              <View style={op.dateButtons}>
                <TouchableOpacity style={op.dateButton} onPress={() => setPick('from')}><Text style={op.dateText}>{from ? jLabel(from.jy, from.jm, from.jd) : 'از تاریخ'}</Text></TouchableOpacity>
                <TouchableOpacity style={op.dateButton} onPress={() => setPick('to')}><Text style={op.dateText}>{to ? jLabel(to.jy, to.jm, to.jd) : 'تا تاریخ'}</Text></TouchableOpacity>
              </View>
              <Text style={op.fieldLabel}>مرتب‌سازی بر اساس تاریخ انقضا</Text>
              <View style={op.dateButtons}>
                <TouchableOpacity style={[op.sortButton, sort === 'nearest' && op.sortOn]} onPress={() => setSort('nearest')}><Text style={[op.sortText, sort === 'nearest' && op.sortTextOn]}>قدیمی‌ترین</Text></TouchableOpacity>
                <TouchableOpacity style={[op.sortButton, sort === 'latest' && op.sortOn]} onPress={() => setSort('latest')}><Text style={[op.sortText, sort === 'latest' && op.sortTextOn]}>جدیدترین</Text></TouchableOpacity>
              </View>
            </>}
          </View>
          <View style={op.resultRow}><Text style={op.resultText}>{faNum(list.length)} خودرو</Text><Text style={op.resultHint}>بر اساس تاریخ انقضا</Text></View>
        </>}
        ListEmptyComponent={<View style={op.emptyCard}><Text style={op.emptyTitle}>خودرویی یافت نشد</Text><Text style={op.emptySubtitle}>فیلترها را تغییر دهید یا جستجو را پاک کنید.</Text>{activeFilters && <TouchableOpacity onPress={resetFilters}><Text style={op.resetText}>نمایش همه موارد</Text></TouchableOpacity>}</View>}
        ListFooterComponent={shown.length < list.length ? <Text style={s.more}>در حال بارگذاری بیشتر…</Text> : null}
        renderItem={({ item: r }) => (
          <View style={op.vehicleCard}>
            <View style={op.cardTop}>
              <View style={op.statusTag}><Text style={op.statusText}>نیازمند بررسی اعتبار</Text></View>
              <View style={op.cardHeading}><MaterialCommunityIcons name="file-document-alert-outline" size={20} color={C.brand}/><Text style={op.cardHeadingText}>پروانه بهره‌برداری</Text></View>
            </View>
            <ExpiryVehiclePlate plate={r.plate}/>
            <View style={op.cardDivider} />
            <View style={op.infoRow}><Text style={op.infoValue}>{r.beneficiary || 'نامشخص'}</Text><Text style={op.infoLabel}>بهره‌بردار</Text></View>
            <View style={op.infoRow}><Text style={op.infoValue}>خط {faNum(r.line || '—')}</Text><Text style={op.infoLabel}>خط فعالیت</Text></View>
            {!!(r.model_name || r.model) && <View style={op.infoRow}><Text style={op.infoValue}>{r.model_name || r.model}</Text><Text style={op.infoLabel}>مدل خودرو</Text></View>}
            <View style={op.expiryRow}><Text style={op.expiryValue}>{faNum(r.expire || 'نامشخص')}</Text><Text style={op.expiryLabel}>تاریخ انقضای پروانه</Text></View>
            <View style={op.actionRow}>
              <TouchableOpacity style={op.actionNotice} onPress={() => openNotice(r)} accessibilityRole="button"><MaterialCommunityIcons name="pencil-outline" size={18} color="#2746a6"/><Text style={op.actionNoticeText}>ثبت تذکر</Text></TouchableOpacity>
              <TouchableOpacity style={op.actionSms} disabled={smsing === r.plate} onPress={() => Alert.alert('تأیید ارسال پیامک', 'پیامک یادآوری پروانه بهره‌برداری برای بهره‌بردار این خودرو ارسال شود؟', [{ text: 'انصراف', style: 'cancel' }, { text: 'ارسال', onPress: () => sendSms(r) }])} accessibilityRole="button"><MaterialCommunityIcons name="message-text-outline" size={18} color={C.brand}/><Text style={op.actionSmsText}>{smsing === r.plate ? 'در حال ارسال…' : 'ارسال پیامک'}</Text></TouchableOpacity>
            </View>
          </View>
        )} />
      <JDatePicker visible={!!pick} onClose={() => setPick(null)} initial={null} onSelect={(d) => { const v = { jy: d.jy, jm: d.jm, jd: d.jd }; if (pick === 'from') setFrom(v); else setTo(v); }} />
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.paper },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.paper },
  empty: { color: C.muted, fontFamily: FONT.regular, textAlign: 'center', marginVertical: 16 },
  section: { fontFamily: FONT.bold, color: C.ink, textAlign: 'right', marginTop: 14, marginBottom: 8 },
  card: { backgroundColor: '#fff', borderColor: C.line, borderWidth: 1, borderRadius: 13, padding: 13, marginBottom: 10 },
  dateRow: { flexDirection: 'row-reverse', gap: 8, marginTop: 10, alignItems: 'center' },
  dBtn: { backgroundColor: '#fff', borderColor: C.line, borderWidth: 1, borderRadius: 10, paddingVertical: 7, paddingHorizontal: 11 },
  dBtnTxt: { fontFamily: FONT.bold, color: C.ink, fontSize: 11.5 },
  clr: { color: C.danger, fontFamily: FONT.regular, fontSize: 11, paddingHorizontal: 6 },
  more: { textAlign: 'center', color: C.muted, fontFamily: FONT.regular, fontSize: 12, paddingVertical: 12 },
  title: { fontFamily: FONT.bold, color: C.ink, textAlign: 'right' },
  meta: { fontFamily: FONT.regular, color: C.muted, fontSize: 13, textAlign: 'right', marginTop: 3 },
  actRow: { flexDirection: 'row-reverse', gap: 8, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#f0f0f0' },
  actNotice: { backgroundColor: '#eef2ff', borderRadius: 9, paddingVertical: 8, paddingHorizontal: 14 },
  actNoticeTxt: { fontFamily: FONT.bold, color: '#2746a6', fontSize: 12 },
  actSms: { backgroundColor: '#eafaf1', borderRadius: 9, paddingVertical: 8, paddingHorizontal: 14 },
  actSmsTxt: { fontFamily: FONT.bold, color: '#0d7a5f', fontSize: 12 },
  row: { flexDirection: 'row-reverse', justifyContent: 'space-between', marginTop: 6 },
  k: { fontFamily: FONT.regular, fontSize: 13 },
  v: { fontFamily: FONT.bold, fontSize: 12, color: C.ink },
  noticeBtn: { marginTop: 8, alignSelf: 'flex-start', backgroundColor: '#eef1f7', borderRadius: 10, paddingVertical: 7, paddingHorizontal: 12 },
  noticeTxt: { fontFamily: FONT.bold, color: C.ink, fontSize: 12 },
  member: { fontFamily: FONT.regular, color: C.ink, fontSize: 13, paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: C.line, textAlign: 'right' },
  search: { backgroundColor: '#fff', borderColor: C.line, borderWidth: 1, borderRadius: 12, padding: 11, textAlign: 'right', fontFamily: FONT.regular, color: C.ink, marginBottom: 8 },
  frow: { flexDirection: 'row-reverse', gap: 6, marginBottom: 6 },
  fchip: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1, borderColor: C.line, backgroundColor: '#fff' },
  fchipOn: { backgroundColor: C.brand, borderColor: C.brand },
  fchipTxt: { fontFamily: FONT.bold, color: C.ink, fontSize: 12 },
});

const op = StyleSheet.create({
  hero: { backgroundColor: '#075b4d', borderRadius: 16, padding: 16, marginBottom: 17, elevation: 3 },
  heroTitle: { fontFamily: FONT.bold, color: '#fff', fontSize: 19, textAlign: 'right' },
  heroDesc: { fontFamily: FONT.regular, color: '#d8f1e8', fontSize: 12, textAlign: 'right', marginTop: 6 },
  heroStats: { flexDirection: 'row-reverse', gap: 10, marginTop: 16 },
  heroStat: { flex: 1, backgroundColor: 'rgba(255,255,255,0.13)', borderWidth:1,borderColor:'rgba(255,255,255,0.2)',padding: 14, borderRadius: 15 },
  heroStatNum: { color: '#fff', fontFamily: FONT.bold, fontSize: 20, textAlign: 'right' },
  heroStatLabel: { color: '#e0f4ee', fontFamily: FONT.regular, fontSize: 13, textAlign: 'right' },
  filters: { backgroundColor: '#fff', borderRadius: 21, borderWidth: 1, borderColor: '#dce9e5', padding: 16, marginBottom: 16, elevation:1 },
  filterTitle: { color: C.ink, fontFamily: FONT.bold, fontSize: 15, textAlign: 'right', marginBottom: 10 },
  filterActions: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  filterButton: { borderWidth: 1, borderColor: C.brand, borderRadius: 13, paddingHorizontal: 14, paddingVertical: 12, minHeight:44,justifyContent:'center' },
  filterButtonOn: { backgroundColor: C.brand },
  filterButtonText: { color: C.brand, fontFamily: FONT.bold, fontSize: 12 },
  resetButton: { paddingVertical: 10, paddingHorizontal: 5 },
  resetText: { color: C.danger, fontFamily: FONT.bold, fontSize: 12, textAlign: 'center' },
  fieldLabel: { color: C.slate, fontFamily: FONT.bold, fontSize: 13, textAlign: 'right', marginTop: 14, marginBottom: 7 },
  dateButtons: { flexDirection: 'row-reverse', gap: 9 },
  dateButton: { flex: 1, backgroundColor: '#f7f9fb', borderColor: C.line, borderWidth: 1, borderRadius: 11, paddingVertical: 12, alignItems: 'center' },
  dateText: { fontFamily: FONT.bold, color: C.ink, fontSize: 12 },
  sortButton: { flex: 1, borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  sortOn: { backgroundColor: C.brand, borderColor: C.brand },
  sortText: { color: C.ink, fontFamily: FONT.bold, fontSize: 12 },
  sortTextOn: { color: '#fff' },
  resultRow: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  resultText: { color: C.ink, fontFamily: FONT.bold, fontSize: 15 },
  resultHint: { color: C.muted, fontFamily: FONT.regular, fontSize: 13 },
  vehicleCard: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#dce9e5', borderRadius: 23, padding: 17, marginBottom: 15, elevation: 2 },
  cardTop: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  cardHeading: {flexDirection:'row-reverse',alignItems:'center',gap:7,flexShrink:1},
  cardHeadingText: {fontFamily:FONT.bold,color:C.ink,fontSize:13,textAlign:'right'},
  plateTitle: { color: C.ink, fontFamily: FONT.bold, fontSize: 16, textAlign: 'right' },
  platePanel: {backgroundColor:'#f1f8f5',borderColor:'#dce9e5',borderWidth:1,borderRadius:16,padding:13,marginTop:12},
  platePanelHeading: {flexDirection:'row-reverse',alignItems:'center',gap:6,marginBottom:9},
  platePanelTitle: {fontFamily:FONT.bold,color:C.brand,fontSize:12},
  plateFallback: {minHeight:62,borderRadius:10,backgroundColor:'#fff',borderWidth:1,borderColor:C.line,alignItems:'center',justifyContent:'center',flexDirection:'row-reverse',gap:8,paddingHorizontal:10},
  plateFallbackText: {fontFamily:FONT.bold,color:C.slate,fontSize:13,textAlign:'right',flexShrink:1},
  statusTag: { backgroundColor: '#fff3df', borderRadius: 9, paddingHorizontal: 9, paddingVertical: 5 },
  statusText: { color: '#9b5a12', fontFamily: FONT.bold, fontSize: 10 },
  cardDivider: { height: 1, backgroundColor: '#edf0f4', marginVertical: 12 },
  infoRow: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 },
  infoLabel: { color: C.muted, fontFamily: FONT.regular, fontSize: 13 },
  infoValue: { color: C.ink, fontFamily: FONT.bold, fontSize: 12, flexShrink: 1, textAlign: 'right' },
  expiryRow: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f6f8fa', borderRadius: 10, padding: 11, marginTop: 3 },
  expiryLabel: { color: C.slate, fontFamily: FONT.regular, fontSize: 13 },
  expiryValue: { color: C.danger, fontFamily: FONT.bold, fontSize: 13 },
  actionRow: { flexDirection: 'row-reverse', gap: 9, marginTop: 13 },
  actionNotice: { flex: 1, minHeight:48, alignItems: 'center',justifyContent:'center',flexDirection:'row-reverse',gap:7,paddingVertical: 12, borderRadius: 11, backgroundColor: '#eef2ff' },
  actionNoticeText: { color: '#2746a6', fontFamily: FONT.bold, fontSize: 12 },
  actionSms: { flex: 1, minHeight:48,alignItems:'center',justifyContent:'center',flexDirection:'row-reverse',gap:7,paddingVertical:12,borderRadius:11,backgroundColor:'#e5f5ee' },
  actionSmsText: { color: C.brand, fontFamily: FONT.bold, fontSize: 12 },
  emptyCard: { backgroundColor: '#fff', borderColor: C.line, borderWidth: 1, borderRadius: 16, padding: 24, alignItems: 'center' },
  emptyTitle: { color: C.ink, fontFamily: FONT.bold, fontSize: 15 },
  emptySubtitle: { color: C.muted, fontFamily: FONT.regular, fontSize: 13, textAlign: 'center', marginVertical: 10 },
});
