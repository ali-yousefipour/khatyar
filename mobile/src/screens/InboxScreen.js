import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { View, FlatList, StyleSheet, ScrollView, Alert, Switch, Linking, RefreshControl, Modal, KeyboardAvoidingView, Platform, useWindowDimensions } from 'react-native';
import { Text, TextInput, TouchableOpacity } from '../components/AppText';
import { request, imageSource, cachedValue, invalidateCachedValue } from '../api';
import { openDrawer } from '../drawerControl';
import {faNum} from '../num';
import { C, FONT } from '../theme';
import { fj, inJRange } from '../jdate';
import ImageViewer from '../components/ImageViewer';
import JDatePicker, { jLabel } from '../components/JDatePicker';
import ActivityIndicator from '../components/PulseLoadingIndicator';
import { refreshUnreadCounts } from '../unread';
import ReportPersonPickerModal from '../components/ReportPersonPickerModal';
import ReportTextModal from '../components/ReportTextModal';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { saveReportPdf } from '../reportPdf';
import { reportMedia } from '../reportMedia';
import ReportImageThumbnail from '../components/ReportImageThumbnail';

const ST = { sent: 'جدید', seen: 'دیده‌شده', answered: 'پاسخ‌داده‌شده', forwarded: 'ارجاع‌شده', rejected: 'رد شده' };
const PR = { normal: 'عادی', important: 'مهم', urgent: 'فوری' };
const ST_COLOR = { sent: '#cc7a14', seen: '#3b5bd6', answered: '#0d7a5f', forwarded: '#6a4fd6' };

export function InboxReportsScreen({ navigation }) {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('inbox');
  const [from, setFrom] = useState(null);
  const [to, setTo] = useState(null);
  const [pick, setPick] = useState(null);
  const [sender, setSender] = useState(null);
  const [statusF, setStatusF] = useState(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [archiveBusy, setArchiveBusy] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkPicker, setBulkPicker] = useState(false);
  const [bulkTargets, setBulkTargets] = useState([]);
  const [bulkTargetBusy, setBulkTargetBusy] = useState(false);
  const [actionOnly, setActionOnly] = useState(false);
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date');
  const [newestFirst, setNewestFirst] = useState(true);
  const [groupBy, setGroupBy] = useState('none');
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [senderPickerOpen, setSenderPickerOpen] = useState(false);
  const [senderFilterQuery, setSenderFilterQuery] = useState('');
  const [undoArchive, setUndoArchive] = useState(null);
  const [undoBusy, setUndoBusy] = useState(false);
  const loadSerial = useRef(0);
  const tabSnapshots = useRef({});

  const load = useCallback(async () => {
    const serial = ++loadSerial.current;
    setRefreshing(true);
    const url = tab === 'archived' ? '/my/inbox-reports/archived' : (tab === 'forwarded' ? '/my/forwarded-reports' : (tab === 'cc' ? '/my/cc-reports' : '/my/inbox-reports'));
    try {
      const result = await request(url,{forceNetwork:true,queueIfOffline:false});
      if (!Array.isArray(result)) throw new Error('پاسخ صندوق گزارش‌ها معتبر نیست.');
      if (serial === loadSerial.current) { tabSnapshots.current[tab]=result;setData(result); setError(''); }
    } catch (e) {
      if (serial === loadSerial.current) setError(e?.message || 'دریافت گزارش‌ها ناموفق بود.');
    } finally {
      if (serial === loadSerial.current) setRefreshing(false);
    }
  }, [tab]);
  useEffect(() => {
    let active=true;
    const url = tab === 'archived' ? '/my/inbox-reports/archived' : tab === 'forwarded' ? '/my/forwarded-reports' : tab === 'cc' ? '/my/cc-reports' : '/my/inbox-reports';
    setData(tabSnapshots.current[tab] || null);setError('');
    cachedValue(url).then(saved=>{if(active && Array.isArray(saved) && !tabSnapshots.current[tab]){tabSnapshots.current[tab]=saved;setData(saved);}}).finally(()=>{if(active)load();});
    return () => { active=false;loadSerial.current += 1; };
  }, [load,tab]);
  useEffect(() => { const un = navigation.addListener('focus', load); return un; }, [navigation, load]);

  const senders = useMemo(() => {
    if (!data) return [];
    const m = {};
    data.forEach((r) => { const n = `${r.first_name || ''} ${r.last_name || ''}`.trim(); if (n) m[r.sender_id] = n; });
    return Object.entries(m).map(([id, name]) => ({ id, name }));
  }, [data]);

  useEffect(() => { setSelectedIds([]); setActionOnly(false); }, [tab]);
  const rows = useMemo(() => {
    if (!data) return null;
    let r = data;
    if (from || to) { const f = from ? [from.jy, from.jm, from.jd] : null; const t = to ? [to.jy, to.jm, to.jd] : null; r = r.filter((x) => inJRange(x.created_at, f, t)); }
    if (sender) r = r.filter((x) => String(x.sender_id) === String(sender));
    if (statusF) r = r.filter((x) => x.status === statusF);
    if (priorityFilter !== 'all') r = r.filter((x) => (x.priority || 'normal') === priorityFilter);
    if (tab === 'inbox' && actionOnly) r = r.filter((x) => x.status !== 'answered' && x.last_action !== 'reply');
    if (query.trim()) { const q = query.trim().toLocaleLowerCase(); r = r.filter((x) => [x.subject,x.body,x.first_name,x.last_name,x.plate,x.cc_by_name].some((v) => String(v||'').toLocaleLowerCase().includes(q))); }
    return [...r].sort((a, b) => {
      if (groupBy !== 'none') {
        const groupLabel = x => groupBy === 'priority' ? (PR[x.priority] || 'عادی') : (ST[x.status] || 'نامشخص');
        const groupComparison = groupLabel(a).localeCompare(groupLabel(b), 'fa');
        if (groupComparison !== 0) return groupComparison;
      }
      let diff = 0;
      if (sortBy === 'subject') diff = String(a.subject || '').localeCompare(String(b.subject || ''), 'fa');
      else if (sortBy === 'priority') diff = ({urgent:3,important:2,normal:1}[a.priority]||0) - ({urgent:3,important:2,normal:1}[b.priority]||0);
      else diff = new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
      return newestFirst ? -diff : diff;
    });
  }, [data, from, to, sender, statusF, query, priorityFilter, actionOnly, tab, sortBy, newestFirst, groupBy]);
  const groupCounts = useMemo(() => (rows||[]).reduce((acc,r) => {
    if (groupBy==='none') return acc;
    const group=groupBy==='priority' ? (PR[r.priority] || 'عادی') : (ST[r.status] || 'نامشخص');
    acc[group]=(acc[group]||0)+1;
    return acc;
  }, {}), [rows, groupBy]);

  const visibleIds = useMemo(() => (rows || []).map(r => String(r.id)), [rows]);
  const chosenIds = selectedIds.filter(id => visibleIds.includes(id));
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every(id => chosenIds.includes(id));
  const toggleSelected = (id) => {
    const key = String(id);
    setSelectedIds(previous => previous.includes(key) ? previous.filter(v => v !== key) : [...previous, key]);
  };
  const chooseAllVisible = () => setSelectedIds(previous => allVisibleSelected
    ? previous.filter(id => !visibleIds.includes(id))
    : Array.from(new Set([...previous, ...visibleIds])));

  const runBulk = (operation, targetId = null) => {
    if (bulkBusy || !chosenIds.length) return;
    if (operation === 'forward' && (!targetId || tab !== 'inbox')) return;
    const count = chosenIds.length;
    const name = operation === 'forward' ? 'ارجاع' : operation === 'delete' ? 'حذف' : tab === 'archived' ? 'خروج از بایگانی' : 'بایگانی';
    const description = operation === 'delete'
      ? 'حذف برای فرستنده یا مدیر ممکن است به حذف کامل منجر شود. این عملیات برای سایر کاربران فقط گزارش را از فهرست خودشان حذف می‌کند.'
      : operation === 'forward' ? 'گزارش‌های انتخاب‌شده به کارتابل گیرنده منتقل می‌شوند.' : 'فقط وضعیت بایگانی حساب شما تغییر می‌کند.';
    Alert.alert(`${name} گروهی`, `${count.toLocaleString('fa-IR')} گزارش انتخاب شده است.\n${description}`, [
      { text: 'انصراف', style: 'cancel' },
      { text: 'تأیید', style: operation === 'delete' ? 'destructive' : 'default', onPress: async () => {
        setBulkPicker(false);
        setBulkBusy(true);
        const succeeded = [];
        const failed = [];
        for (const id of chosenIds) {
          try {
            if (operation === 'archive') {
              await request(`/my/inbox-reports/${id}/archive`, { method: 'POST', body: { archive: tab !== 'archived' }, queueIfOffline: false });
            } else if (operation === 'delete') {
              await request(`/reports/${id}`, { method: 'DELETE', queueIfOffline: false });
            } else {
              await request(`/reports/${id}/action`, { method: 'POST', body: { action: 'forward', to_user_id: Number(targetId) }, queueIfOffline: false });
            }
            succeeded.push(id);
          } catch (error) { failed.push({ id, reason: error?.message || 'خطای نامشخص' }); }
        }
        setSelectedIds(failed.map(item => item.id));
        if (operation === 'archive' && succeeded.length) setUndoArchive({ids:succeeded, archive:tab === 'archived', label:tab === 'archived'?'بازیابی':'بایگانی'});
        // Both inbox and archive snapshots can become stale after changes.
        tabSnapshots.current = {};
        try { await load(); } finally { setBulkBusy(false); }
        Alert.alert('نتیجه عملیات گروهی', `${succeeded.length.toLocaleString('fa-IR')} موفق، ${failed.length.toLocaleString('fa-IR')} ناموفق${failed.length ? `\nنمونه خطا (گزارش ${failed[0].id}): ${failed[0].reason}` : ''}`);
      }},
    ]);
  };

  const openBulkForward = async () => {
    if (bulkBusy || !chosenIds.length || tab !== 'inbox') return;
    setBulkTargetBusy(true);
    try {
      const targets = await request('/my/forward-targets', { queueIfOffline: false });
      if (!Array.isArray(targets)) throw new Error('فهرست گیرندگان معتبر نیست.');
      setBulkTargets(targets);
      setBulkPicker(true);
    } catch (error) { Alert.alert('خطا در دریافت گیرندگان', error?.message || 'تلاش مجدد کنید.'); }
    finally { setBulkTargetBusy(false); }
  };

  async function restoreArchive() {
    if (!undoArchive || undoBusy || bulkBusy || archiveBusy !== null) return;
    setUndoBusy(true);
    const failed = [];
    for (const id of undoArchive.ids) {
      try {
        await request(`/my/inbox-reports/${id}/archive`, {method:'POST',body:{archive:undoArchive.archive},queueIfOffline:false});
      } catch (e) { failed.push({id,message:e?.message||'خطا'}); }
    }
    tabSnapshots.current = {};
    setUndoArchive(failed.length ? {...undoArchive, ids:failed.map(x=>x.id)} : null);
    await load();
    setUndoBusy(false);
    Alert.alert('بازگردانی بایگانی', failed.length ? `${failed.length.toLocaleString('fa-IR')} مورد بازگردانده نشد؛ ${failed[0].message}` : 'تغییر بایگانی بازگردانده شد.');
  }

  async function toggleArchive(item) {
    if(archiveBusy !== null)return;
    setArchiveBusy(item.id);
    try {
      await request(`/my/inbox-reports/${item.id}/archive`, { method: 'POST', body: { archive: tab !== 'archived' }, queueIfOffline:false });
      const remaining=(tabSnapshots.current[tab] || data || []).filter(r=>String(r.id)!==String(item.id));
      tabSnapshots.current[tab]=remaining;setData(remaining);
      delete tabSnapshots.current[tab==='archived'?'inbox':'archived'];
      setUndoArchive({ids:[String(item.id)],archive:tab==='archived',label:tab==='archived'?'بازیابی':'بایگانی'});
      Alert.alert('ثبت شد', tab==='archived'?'گزارش از بایگانی خارج شد.':'گزارش به بایگانی منتقل شد.');
      load();
    } catch (e) { Alert.alert('عملیات انجام نشد', e?.message || 'لطفاً دوباره تلاش کنید.'); }
    finally { setArchiveBusy(null); }
  }

  if (!data && refreshing) return <View style={s.center}><ActivityIndicator color={C.brand} /></View>;

  return (
    <View style={s.wrap}>
      <View style={[s.pageHeader,s.premiumHeader]}><View style={s.headerTitleRow}><TouchableOpacity accessibilityRole="button" accessibilityLabel="باز کردن منوی خطیار" style={s.inboxMenu} onPress={openDrawer}><MaterialCommunityIcons name="menu" size={25} color="#fff"/></TouchableOpacity><Text accessibilityRole="header" style={[s.pageTitle,s.premiumTitle]}>{tab==='inbox'?'گزارش‌های دریافتی':tab==='forwarded'?'گزارش‌های ارجاع‌شده توسط من':tab==='cc'?'رونوشت‌های من':'بایگانی گزارش‌ها'}</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel="بازگشت" style={s.inboxMenu} onPress={()=>navigation.canGoBack()?navigation.goBack():navigation.navigate('Dashboard')}><MaterialCommunityIcons name="arrow-right" size={24} color="#fff"/></TouchableOpacity></View><View style={s.inboxSubtitleRow}><Text style={[s.pageSubtitle,s.premiumSub,{flex:1,marginTop:0}]}>{tab==='inbox'?'گزارش‌ها و موارد ارجاع‌شده به شما':tab==='forwarded'?'مواردی که به سایر کاربران ارجاع داده‌اید':tab==='cc'?'رونوشت گزارش‌های ارسال‌شده برای شما':'گزارش‌های بایگانی‌شده'}</Text>{tab==='inbox'&&<View style={s.unreadCount}><Text style={s.unreadCountText}>{(data||[]).filter(x=>x.status==='sent').length.toLocaleString('fa-IR')} جدید</Text></View>}</View></View>
      {!!error && <View style={{ margin: 12, padding: 14, backgroundColor: '#fff1f1', borderColor: '#f3b8c0', borderWidth: 1, borderRadius: 14 }}><Text style={{ fontFamily: FONT.regular, color: '#982b3d', textAlign: 'right', lineHeight: 22 }}>{error}</Text><TouchableOpacity accessibilityRole="button" onPress={load} style={{ alignSelf: 'flex-end', padding: 10, marginTop: 8 }}><Text style={{ fontFamily: FONT.bold, color: C.brand }}>تلاش مجدد</Text></TouchableOpacity></View>}
      <View style={s.tabs}>
        {[
          {id:'inbox',label:'دریافتی',icon:'inbox-arrow-down'},
          {id:'forwarded',label:'ارجاع‌های من',icon:'share-outline'},
          {id:'cc',label:'رونوشت‌های من',icon:'content-copy'},
          {id:'archived',label:'بایگانی',icon:'archive-outline'},
        ].map((t)=><TouchableOpacity key={t.id} accessibilityRole="tab" accessibilityState={{selected:tab===t.id}} style={[s.tab,tab===t.id&&s.tabOn]} onPress={()=>{setSelectedIds([]);setTab(t.id);setSender(null);setStatusF(null);setQuery('');setActionOnly(false);setAdvancedOpen(false);setSenderPickerOpen(false);setSenderFilterQuery('');}}>
          <MaterialCommunityIcons name={t.icon} size={19} color={tab===t.id?'#fff':C.brand}/><Text numberOfLines={2} style={[s.tabTxt,tab===t.id&&s.tabTxtOn]}>{t.label}</Text>
        </TouchableOpacity>)}
      </View>
      <View style={s.inboxTools}><View style={s.searchBox}><MaterialCommunityIcons name="magnify" size={21} color={C.muted}/><TextInput value={query} onChangeText={setQuery} placeholder="جستجو در عنوان، متن و نام فرستنده…" placeholderTextColor={C.muted} style={s.searchInput} returnKeyType="search"/>{query.length>0?<TouchableOpacity accessibilityLabel="پاک کردن جستجو" onPress={()=>setQuery('')}><MaterialCommunityIcons name="close-circle" size={20} color={C.muted}/></TouchableOpacity>:null}</View>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="فیلترهای پیشرفته" accessibilityState={{expanded:advancedOpen}} style={s.inboxFilterButton} onPress={()=>setAdvancedOpen(true)}><MaterialCommunityIcons name="filter-variant" size={23} color={C.brand}/><Text style={s.filterHeadingTitle}>فیلتر</Text>{(from||to||sender||statusF||priorityFilter!=='all'||actionOnly||sortBy!=='date'||groupBy!=='none'||!newestFirst)&&<View style={s.filterDot}/>}</TouchableOpacity></View>
      <Modal visible={advancedOpen} transparent animationType="slide" onRequestClose={()=>setAdvancedOpen(false)}><KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':'height'} style={s.filterBackdrop}><View style={s.filterSheet} accessibilityViewIsModal><View style={s.filterPanel}>
        <TouchableOpacity accessibilityRole="button" accessibilityState={{expanded:advancedOpen}} accessibilityLabel={advancedOpen?'بستن فیلترهای پیشرفته':'باز کردن فیلترهای پیشرفته'} onPress={()=>setAdvancedOpen(v=>!v)} style={s.filterHeading}>
          <View style={s.filterTitleGroup}><MaterialCommunityIcons name="filter-variant" size={21} color={C.brand}/><Text style={s.filterHeadingTitle}>فیلترهای پیشرفته</Text></View>
          <View style={s.filterHeadingEnd}>
            {!advancedOpen && (from||to||sender||statusF||priorityFilter!=='all'||actionOnly||sortBy!=='date'||groupBy!=='none') ? <Text style={s.filterActiveLabel}>فیلتر فعال</Text> : null}
            <MaterialCommunityIcons name={advancedOpen?'chevron-up':'chevron-down'} size={23} color={C.brand}/>
          </View>
        </TouchableOpacity>
        {advancedOpen && <View style={s.filterContent}><ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" style={{maxHeight:420}}>
          <Text style={s.filterHint}>بازه زمانی، فرستنده، وضعیت، اولویت و ترتیب نمایش را انتخاب کنید.</Text>
          <View style={s.filters}>
        <TouchableOpacity style={s.fBtn} onPress={() => setPick('from')}><Text style={s.fBtnTxt}>{from ? jLabel(from.jy, from.jm, from.jd) : 'از تاریخ'}</Text></TouchableOpacity>
        <TouchableOpacity style={s.fBtn} onPress={() => setPick('to')}><Text style={s.fBtnTxt}>{to ? jLabel(to.jy, to.jm, to.jd) : 'تا تاریخ'}</Text></TouchableOpacity>
        {(from || to || sender || statusF) ? <TouchableOpacity style={s.clr} onPress={() => { setFrom(null); setTo(null); setSender(null); setStatusF(null); }}><Text style={s.clrTxt}>پاک</Text></TouchableOpacity> : null}
      </View>
      {senders.length > 1 && <View style={s.senderFilterBox}>
        <TouchableOpacity accessibilityRole="button" accessibilityState={{expanded:senderPickerOpen}} style={s.senderFilterToggle} onPress={()=>{setSenderPickerOpen(v=>!v);setSenderFilterQuery('');}}>
          <MaterialCommunityIcons name="account-search-outline" size={19} color={C.brand}/>
          <Text style={s.senderFilterName} numberOfLines={1}>{sender ? (senders.find(x=>String(x.id)===String(sender))?.name||'فرستنده'):'همه فرستندگان'}</Text>
          <MaterialCommunityIcons name={senderPickerOpen?'chevron-up':'chevron-down'} size={20} color={C.brand}/>
        </TouchableOpacity>
        {senderPickerOpen && <View style={s.senderFilterChoices}>
          <TextInput value={senderFilterQuery} onChangeText={setSenderFilterQuery} placeholder="جستجوی نام فرستنده…" placeholderTextColor={C.muted} style={s.senderFilterInput}/>
          <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="always" style={{maxHeight:190}}>
            {[{id:null,name:'همه فرستندگان'},...senders.filter(sd=>sd.name.toLocaleLowerCase('fa-IR').includes(senderFilterQuery.trim().toLocaleLowerCase('fa-IR')))].map((sd,idx)=><TouchableOpacity accessibilityRole="button" key={sd.id??'all'} style={s.senderOption} onPress={()=>{setSender(sd.id);setSenderPickerOpen(false);setSenderFilterQuery('');setSelectedIds([]);}}><MaterialCommunityIcons name={String(sender)===String(sd.id)?'check-circle':'circle-outline'} size={17} color={C.brand}/><Text style={s.senderOptionText}>{sd.name}</Text></TouchableOpacity>)}
          </ScrollView>
        </View>}
      </View>}
      <ScrollView persistentScrollbar={true} horizontal showsHorizontalScrollIndicator={false} style={s.chipsScroll} contentContainerStyle={s.chipsRow}>
        <TouchableOpacity style={[s.chip, !statusF && s.chipOn]} onPress={() => setStatusF(null)}><Text style={[s.chipTxt, !statusF && { color: '#fff' }]}>همه وضعیت‌ها</Text></TouchableOpacity>
        {Object.entries(ST).map(([k, v]) => <TouchableOpacity key={k} style={[s.chip, statusF === k && s.chipOn]} onPress={() => setStatusF(k)}><Text style={[s.chipTxt, statusF === k && { color: '#fff' }]}>{v}</Text></TouchableOpacity>)}
      </ScrollView>
      <View style={s.advancedFilters}>
        {tab==='inbox' && <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{checked:actionOnly}} onPress={()=>{setActionOnly(v=>!v);setSelectedIds([]);}} style={[s.advancedChip,actionOnly&&s.advancedActive]}><MaterialCommunityIcons name="clipboard-alert-outline" size={17} color={actionOnly?'#fff':C.brand}/><Text style={[s.advancedText,actionOnly&&{color:'#fff'}]}>نیازمند اقدام من</Text></TouchableOpacity>}
        {['all','normal','important','urgent'].map(k=><TouchableOpacity key={k} onPress={()=>{setPriorityFilter(k);setSelectedIds([]);}} style={[s.advancedChip,priorityFilter===k&&s.advancedActive]}><Text style={[s.advancedText,priorityFilter===k&&{color:'#fff'}]}>{k==='all'?'همه اولویت‌ها':PR[k]}</Text></TouchableOpacity>)}
      </View>
      <View style={s.advancedFilters}>
        <Text style={s.advancedText}>مرتب‌سازی:</Text>
        {['date','subject','priority'].map(k=><TouchableOpacity key={k} onPress={()=>setSortBy(k)} style={[s.advancedChip,sortBy===k&&s.advancedActive]}><Text style={[s.advancedText,sortBy===k&&{color:'#fff'}]}>{k==='date'?'تاریخ':k==='subject'?'موضوع':'اولویت'}</Text></TouchableOpacity>)}
        <TouchableOpacity onPress={()=>setNewestFirst(v=>!v)} style={s.advancedChip}><MaterialCommunityIcons name={newestFirst?'sort-descending':'sort-ascending'} color={C.brand} size={18}/><Text style={s.advancedText}>{newestFirst?'نزولی':'صعودی'}</Text></TouchableOpacity>
      </View>
      <View style={s.advancedFilters}>
        <Text style={s.advancedText}>دسته‌بندی:</Text>
        {['none','status','priority'].map(k=><TouchableOpacity key={k} onPress={()=>setGroupBy(k)} style={[s.advancedChip,groupBy===k&&s.advancedActive]}><Text style={[s.advancedText,groupBy===k&&{color:'#fff'}]}>{k==='none'?'بدون گروه':k==='status'?'وضعیت':'اولویت'}</Text></TouchableOpacity>)}
        {groupBy!=='none'&&Object.entries(groupCounts).map(([name,n])=><Text key={name} style={s.advancedText}>{name}: {n.toLocaleString('fa-IR')}</Text>)}
      </View>
          </ScrollView><View style={s.filterFooter}>
            <TouchableOpacity accessibilityRole="button" onPress={()=>{setFrom(null);setTo(null);setSender(null);setStatusF(null);setPriorityFilter('all');setSortBy('date');setNewestFirst(true);setGroupBy('none');setActionOnly(false);setSelectedIds([]);}} style={s.filterReset}><MaterialCommunityIcons name="restore" size={18} color={C.brand}/><Text style={s.filterResetText}>پاک‌سازی فیلترها</Text></TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" onPress={()=>setAdvancedOpen(false)} style={s.filterApply}><MaterialCommunityIcons name="check" size={18} color="#fff"/><Text style={s.filterApplyText}>اعمال فیلترها</Text></TouchableOpacity>
          </View>
        </View>}
      </View></View></KeyboardAvoidingView>      <JDatePicker visible={!!pick} onClose={() => setPick(null)} initial={null}
        onSelect={(d) => { const v = { jy: d.jy, jm: d.jm, jd: d.jd }; if (pick === 'from') setFrom(v); else setTo(v); }} /></Modal>
      {undoArchive && <View style={s.undoBar}><Text style={s.undoText}>عملیات {undoArchive.label} برای {undoArchive.ids.length.toLocaleString('fa-IR')} گزارش انجام شد.</Text><TouchableOpacity disabled={undoBusy || bulkBusy} accessibilityRole="button" onPress={restoreArchive} style={s.undoButton}><MaterialCommunityIcons name="undo-variant" color="#fff" size={18}/><Text style={s.undoButtonText}>{undoBusy?'در حال بازگردانی…':'بازگرداندن'}</Text></TouchableOpacity><TouchableOpacity accessibilityLabel="بستن پیام" onPress={()=>setUndoArchive(null)}><MaterialCommunityIcons name="close" color={C.muted} size={19}/></TouchableOpacity></View>}
      <View style={s.listSummary}><Text style={s.listSummaryTitle}>{(rows || []).length.toLocaleString('fa-IR')} گزارش</Text><Text style={s.listSummaryHint}>فهرست گزارش‌ها · انتخاب چندتایی</Text></View>
      <View style={s.bulkHeader}>
        <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{ checked: allVisibleSelected }} disabled={bulkBusy || !visibleIds.length} onPress={chooseAllVisible} style={s.bulkSelect}>
          <MaterialCommunityIcons name={allVisibleSelected ? 'checkbox-marked' : 'checkbox-blank-outline'} color={C.brand} size={23}/>
          <Text style={s.bulkSelectText}>{allVisibleSelected ? 'لغو انتخاب همه' : 'انتخاب همه نتایج فیلترشده'}</Text>
        </TouchableOpacity>
        <Text style={s.bulkCount}>{chosenIds.length.toLocaleString('fa-IR')} انتخاب</Text>
      </View>
      {chosenIds.length > 0 && <View style={s.bulkActions}>
        {tab === 'inbox' && <TouchableOpacity disabled={bulkBusy || bulkTargetBusy} accessibilityRole="button" style={s.bulkAction} onPress={openBulkForward}><MaterialCommunityIcons name="share-outline" size={19} color={C.brand}/><Text style={s.bulkActionText}>{bulkTargetBusy ? 'دریافت کاربران…' : 'ارجاع گروهی'}</Text></TouchableOpacity>}
        {(tab === 'inbox' || tab === 'archived') && <TouchableOpacity disabled={bulkBusy} accessibilityRole="button" style={s.bulkAction} onPress={() => runBulk('archive')}><MaterialCommunityIcons name="archive-outline" size={19} color={C.brand}/><Text style={s.bulkActionText}>{tab === 'archived' ? 'بازیابی گروهی' : 'بایگانی گروهی'}</Text></TouchableOpacity>}
        <TouchableOpacity disabled={bulkBusy} accessibilityRole="button" style={[s.bulkAction, s.bulkDanger]} onPress={() => runBulk('delete')}><MaterialCommunityIcons name="delete-outline" size={19} color={C.danger}/><Text style={[s.bulkActionText, { color: C.danger }]}>حذف گروهی</Text></TouchableOpacity>
        <TouchableOpacity disabled={bulkBusy} accessibilityRole="button" onPress={() => setSelectedIds([])} style={s.bulkAction}><Text style={s.bulkActionText}>لغو انتخاب</Text></TouchableOpacity>
        {bulkBusy && <ActivityIndicator color={C.brand}/>}
      </View>}
      <FlatList keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }} data={rows || []} keyExtractor={(it) => String(it.id)} refreshing={refreshing} onRefresh={load}
        ListEmptyComponent={<View style={s.emptyCard}><MaterialCommunityIcons name={tab==='archived'?'archive-outline':'text-box-search-outline'} size={46} color={C.brand}/><Text style={s.empty}>{error?'دریافت گزارش‌ها ناموفق بود.':query||sender||statusF||from||to?'گزارشی مطابق فیلترهای انتخاب‌شده پیدا نشد.':tab==='archived'?'بایگانی خالی است.':tab==='forwarded'?'گزارشی ارجاع نکرده‌اید.':tab==='cc'?'رونوشتی برای شما ارسال نشده است.':'گزارش دریافتی ندارید.'}</Text></View>}
        renderItem={({ item, index }) => (
          <View>
            {groupBy !== 'none' && (index === 0 || (groupBy === 'priority' ? PR[(rows||[])[index-1]?.priority] : ST[(rows||[])[index-1]?.status]) !== (groupBy === 'priority' ? PR[item.priority] : ST[item.status])) && <View style={s.groupHeader}><Text style={s.groupText}>{groupBy === 'priority' ? (PR[item.priority] || 'عادی') : (ST[item.status] || 'نامشخص')}</Text></View>}
            <View style={[s.card,chosenIds.includes(String(item.id))&&s.bulkCardSelected]}>
            <TouchableOpacity accessibilityRole="checkbox" accessibilityLabel={`انتخاب گزارش ${item.id}`} accessibilityState={{checked:chosenIds.includes(String(item.id))}} disabled={bulkBusy} onPress={() => toggleSelected(item.id)} style={s.bulkCardCheck}>
              <MaterialCommunityIcons name={chosenIds.includes(String(item.id))?'checkbox-marked':'checkbox-blank-outline'} size={24} color={C.brand}/>
              
            </TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('ReportDetail', { id: item.id })}>
              <View style={s.rowB}><View style={{flex:1}}><Text style={s.title} numberOfLines={2}>{item.subject||'بدون عنوان'}</Text><Text style={s.reportId}>گزارش #{String(item.id)}</Text></View><View style={s.reportBadges}><Text style={[s.badge,{color:item.priority==='urgent'?'#b83229':item.priority==='important'?'#98600a':C.brand,backgroundColor:item.priority==='urgent'?'#fff1ef':item.priority==='important'?'#fff7e8':'#eaf6ef',borderColor:'transparent'}]}>{PR[item.priority]||'عادی'}</Text><Text style={[s.badge,{color:ST_COLOR[item.status]||C.muted,borderColor:'transparent',backgroundColor:item.status==='forwarded'?'#f1edff':item.status==='answered'?'#e7f7ef':item.status==='sent'?'#fff4e3':'#f0f3f9'}]}>{ST[item.status]||item.status||'جدید'}</Text></View></View>
              <View style={s.metaRow}><MaterialCommunityIcons name="account-outline" size={16} color={C.muted}/><Text style={s.meta} numberOfLines={2}>از {item.first_name} {item.last_name} · {fj(item.created_at)}{tab === 'forwarded' && item.forwarded_at ? ` · ارجاع: ${fj(item.forwarded_at)}` : ''}{tab === 'cc' ? ` · رونوشت از ${item.cc_by_name || '—'} · ${fj(item.cc_at)}` : ''}</Text></View>
              {item.current_owner_name ? <View style={s.ownerRow}><MaterialCommunityIcons name="account-check-outline" color={C.brand} size={16}/><Text style={s.ownerText}>مسئول جاری: {item.current_owner_name}</Text></View> : (tab==='inbox' ? <Text style={s.ownerText}>مسئول جاری: شما</Text> : null)}
              <Text style={s.snippet} numberOfLines={3}>{item.body}</Text>
              {(item.attachment_name || item.attachment_path || item.attachments_count > 0) ? <View style={{flexDirection:'row-reverse',alignItems:'center',gap:5}}><MaterialCommunityIcons name="paperclip" size={16} color={C.brand}/><Text style={s.hasAtt}>دارای پیوست {item.attachments_count ? `(${item.attachments_count})` : ''}</Text></View> : null}
              <View style={s.openHint}><Text style={s.openHintText}>مشاهده جزئیات</Text><MaterialCommunityIcons name="chevron-left" size={19} color={C.brand}/></View>
            </TouchableOpacity>
            {tab !== 'forwarded' && tab !== 'cc' ? <TouchableOpacity accessibilityRole="button" disabled={archiveBusy!==null} style={[s.archBtn,archiveBusy===item.id&&{opacity:.55}]} onPress={() => toggleArchive(item)}>
              <MaterialCommunityIcons name={tab==='archived'?'archive-arrow-up-outline':'archive-arrow-down-outline'} size={18} color={C.brand}/><Text style={s.archTxt}>{archiveBusy===item.id?'در حال ثبت…':tab === 'archived' ? 'خروج از بایگانی' : 'انتقال به بایگانی'}</Text>
            </TouchableOpacity> : null}
            </View>
          </View>
        )} />
      <ReportPersonPickerModal visible={bulkPicker} targets={bulkTargets} title={`ارجاع ${chosenIds.length.toLocaleString('fa-IR')} گزارش به`} onClose={() => setBulkPicker(false)} onSelect={(person) => { setBulkPicker(false); runBulk('forward', person.id); }}/>

    </View>
  );
}

export function ReportDetailScreen({ route, navigation }) {
  const { id, mine } = route.params || {};
  const { width: screenWidth } = useWindowDimensions();
  const [r, setR] = useState(null);
  const [flow, setFlow] = useState([]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [confidentialForward, setConfidentialForward] = useState(false);
  const [targets, setTargets] = useState([]);
  const [showFwd, setShowFwd] = useState(false);
  const [fwdRole, setFwdRole] = useState(null);
  const [showCc, setShowCc] = useState(false);
  const [ccRole, setCcRole] = useState(null);
  const [qCc, setQCc] = useState('');
  const [q, setQ] = useState('');
  const [viewer, setViewer] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [editing, setEditing] = useState(false);
  const [eSubject, setESubject] = useState('');
  const [eBody, setEBody] = useState('');
  const [ePriority, setEPriority] = useState('normal');
  const [rejectReason, setRejectReason] = useState('');
  const [showPersonPicker, setShowPersonPicker] = useState(false);
  const [personPickerMode, setPersonPickerMode] = useState('forward');
  const [textModalMode, setTextModalMode] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [detailLoading, setDetailLoading] = useState(true);
  const [flowError,setFlowError]=useState('');
  const detailSequence=useRef(0);
  const load = useCallback(async () => {
    const seq=++detailSequence.current;
    setDetailLoading(true);setLoadError('');setFlowError('');
    try{
      const result=await request('/reports/' + id, {noStore:true});
      if(seq!==detailSequence.current)return;
      if(!result||typeof result!=='object'||Array.isArray(result))throw new Error('پاسخ گزارش معتبر نیست.');
      setR(result);
      Promise.resolve(refreshUnreadCounts()).catch(()=>{});
      if(result.history_hidden_for_sender){setFlow([]);return;}
      try{const rows=await request('/my/reports/' + id + '/flow',{noStore:true});if(seq===detailSequence.current){if(!Array.isArray(rows))throw new Error('پاسخ گردش کار معتبر نیست.');setFlow(rows);}}
      catch(e){if(seq===detailSequence.current){setFlow([]);setFlowError(e?.message||'دریافت گردش کار ناموفق بود.');}}
    }catch(e){if(seq===detailSequence.current){setLoadError(e?.message||'دریافت جزئیات گزارش ناموفق بود.');if([401,403,404].includes(Number(e?.status))){setR(null);setFlow([]);}}}
    finally{if(seq===detailSequence.current)setDetailLoading(false);}
  },[id]);
  useEffect(()=>{setR(null);setFlow([]);load();return()=>{detailSequence.current++;};},[load]);
  useEffect(() => { if (!mine) request('/my/forward-targets').then(setTargets).catch(() => setTargets([])); }, [mine]);
  // نکته: این useMemo باید پیش از هر return زودهنگام (early return) بیاید — چون قوانین
  // React (Rules of Hooks) ایجاب می‌کند تعداد و ترتیب Hook ها در هر رندر یکسان باشد. قبلاً
  // این خط بعد از «if (!r) return …» بود؛ یعنی در اولین رندر (پیش از رسیدن داده) اصلاً اجرا
  // نمی‌شد، ولی در رندرهای بعدی اجرا می‌شد — دقیقاً همان خطای «Rendered more hooks than
  // during the previous render» که در گزارش خطا دیده شد.
  const fwdRoles = useMemo(() => Array.from(new Set(targets.map((t) => t.role_title).filter(Boolean))), [targets]);
  const media = useMemo(() => reportMedia(r), [r]);
  if (!r) return <View style={s.center}>{detailLoading ? <ActivityIndicator color={C.brand} /> : <View style={{ margin: 20, padding: 20, alignItems: 'center' }}><Text style={{ fontFamily: FONT.regular, color: C.danger, textAlign: 'center', lineHeight: 24 }}>{loadError || 'جزئیات گزارش در دسترس نیست.'}</Text><TouchableOpacity accessibilityRole="button" onPress={load} style={{ marginTop: 16, padding: 12, backgroundColor: C.soft, borderRadius: 12 }}><Text style={{ fontFamily: FONT.bold, color: C.brand }}>تلاش مجدد</Text></TouchableOpacity></View>}</View>;

  const startEdit = () => { setESubject(r.subject || ''); setEBody(r.body || ''); setEPriority(r.priority || 'normal'); setEditing(true); };
  const exportReportPdf = async () => {
    if (pdfBusy) return;
    setPdfBusy(true);
    try { await saveReportPdf(id); }
    catch (e) { Alert.alert('خروجی PDF', e?.message || 'ساخت خروجی گزارش ناموفق بود.'); }
    finally { setPdfBusy(false); }
  };
  const saveEdit = async () => {
    if (!eSubject.trim() || !eBody.trim()) return Alert.alert('خطا', 'موضوع و متن الزامی است.');
    setBusy(true);
    try { await request('/reports/' + id, { method: 'PUT', body: { subject: eSubject, body: eBody, priority: ePriority } }); setEditing(false); load(); Alert.alert('انجام شد', 'گزارش ویرایش شد.'); }
    catch(e) { Alert.alert('خطا', e.message || 'ویرایش ناموفق بود.'); } finally { setBusy(false); }
  };
  const deleteReport = async () => {
    if (!rejectReason.trim()) return Alert.alert('علت حذف', 'دلیل حذف گزارش را وارد کنید.');
    try { await request('/reports/' + id, { method: 'DELETE', body: { reason: rejectReason } }); setTextModalMode(null); navigation.goBack(); }
    catch(e) { Alert.alert('خطا', e.message); }
  };
  const rejectReport = async () => {
    if (!rejectReason.trim()) return Alert.alert('علت رد', 'علت رد گزارش را وارد کنید.');
    try { await request('/reports/' + id + '/reject', { method: 'POST', body: { reason: rejectReason } }); setTextModalMode(null); Alert.alert('ثبت شد', 'گزارش رد شد و علت ثبت گردید.'); navigation.goBack(); }
    catch(e) { Alert.alert('خطا', e.message); }
  };

  const act = async (action, toUserId) => {
    if ((action === 'note' || action === 'reply') && !note.trim()) { Alert.alert('خطا', 'متن را وارد کنید'); return; }
    setBusy(true);
    try {
      const result=await request('/reports/' + id + '/action', {
        method: 'POST',
        body: { action, note, to_user_id: toUserId || null, confidential_history: action === 'forward' && confidentialForward ? 1 : 0 },
        queueIfOffline: false,
      });
      if (result?.queued || !result?.ok || (action === 'reply' && (!result?.routed || !result?.to_user_id)))
        throw new Error('سرور انتقال گزارش به کارتابل فرستنده را تأیید نکرد. دوباره تلاش کنید.');
      if(action==='reply'||action==='forward'){
        // A stale offline snapshot must not reinsert the handed-off report
        // when the inbox regains focus after returning from this screen.
        await Promise.allSettled([
          invalidateCachedValue('/my/inbox-reports'),
          invalidateCachedValue('/my/forwarded-reports'),
        ]);
      }
      setTextModalMode(null);
      setShowPersonPicker(false);
      if (action === 'reply') {
        Alert.alert(
          'پاسخ ارسال شد',
          'پاسخ به ارسال‌کننده گزارش ارسال شد و گزارش از گزارشات دریافتی شما خارج شد.',
          [{ text: 'باشه', onPress: () => navigation.goBack() }]
        );
      } else {
        Alert.alert('انجام شد', action === 'forward' ? 'گزارش ارجاع شد' : 'یادداشت ثبت شد');
        if (action === 'forward') navigation.goBack(); else { setNote(''); load(); }
      }
    } catch (e) { Alert.alert('خطا', e.message); } finally { setBusy(false); }
  };
  const fwdList = q.trim() ? targets.filter((t) => ((t.first_name || '') + ' ' + (t.last_name || '')).includes(q.trim())) : targets;
  const fwdByRole = fwdRole ? fwdList.filter((t) => t.role_title === fwdRole) : [];
  const ccList = qCc.trim() ? targets.filter((t) => ((t.first_name || '') + ' ' + (t.last_name || '')).includes(qCc.trim())) : targets;
  const ccByRole = ccRole ? ccList.filter((t) => t.role_title === ccRole) : [];
  const sendCc = async (toUserId) => {
    setBusy(true);
    try {
      await request('/reports/' + id + '/cc', { method: 'POST', body: { to_user_id: toUserId } });
      Alert.alert('انجام شد', 'رونوشت گزارش ارسال شد.');
    } catch (e) { Alert.alert('خطا', e.message); } finally { setBusy(false); setShowPersonPicker(false); setCcRole(null); setQCc(''); }
  };
  const actMeta = {
    create: { label: 'ثبت گزارش', color: C.brand, bg: C.soft, icon: '✚' },
    forward: { label: 'ارجاع', color: '#6a4fd6', bg: '#f0ecff', icon: '➡' },
    reply: { label: 'پاسخ', color: '#0d7a5f', bg: '#e7f3ee', icon: '↩' },
    note: { label: 'یادداشت', color: '#cc7a14', bg: '#fff3e6', icon: '✎' },
    seen: { label: 'مشاهده', color: '#3b5bd6', bg: '#eef2fb', icon: '👁' },
    reject: { label: 'رد گزارش', color: '#dc2626', bg: '#fff1f2', icon: '✕' },
    delete: { label: 'حذف', color: '#dc2626', bg: '#fff1f2', icon: '🗑' },
    edit: { label: 'ویرایش', color: '#0d7a5f', bg: '#e7f3ee', icon: '✎' },
    view: { label: 'مشاهده', color: '#3b5bd6', bg: '#eef2fb', icon: '👁' },
  };

  return (
    <ScrollView persistentScrollbar={true} style={s.wrap} keyboardShouldPersistTaps="handled" contentContainerStyle={s.detailContent} refreshControl={<RefreshControl refreshing={detailLoading} onRefresh={load} colors={[C.brand]} />}>
      {!!loadError&&<View style={s.detailNotice}><Text accessibilityRole="alert" style={s.detailNoticeText}>{loadError}</Text><TouchableOpacity accessibilityRole="button" onPress={load} style={s.detailRetry}><Text style={s.detailLink}>تلاش مجدد</Text></TouchableOpacity></View>}
      <View style={s.detailCard}>
        {editing ? (<>
          <Text style={s.label}>موضوع</Text>
          <TextInput style={s.input} value={eSubject} onChangeText={setESubject} placeholder="موضوع" placeholderTextColor={C.muted} />
          <Text style={s.label}>اولویت</Text>
          <View style={s.actRow}>{Object.entries(PR).map(([k, v]) => <TouchableOpacity key={k} style={[s.btnGhost, { flex: 1 }, ePriority === k && { backgroundColor: C.brand }]} onPress={() => setEPriority(k)}><Text style={[s.btnGhostTxt, ePriority === k && { color: '#fff' }]}>{v}</Text></TouchableOpacity>)}</View>
          <Text style={s.label}>متن</Text>
          <TextInput style={s.input} value={eBody} onChangeText={setEBody} multiline placeholder="متن گزارش" placeholderTextColor={C.muted} />
          <View style={s.actRow}><TouchableOpacity style={[s.btn, { flex: 1 }]} onPress={saveEdit} disabled={busy}><Text style={s.btnTxt}>ذخیره</Text></TouchableOpacity><TouchableOpacity style={[s.btnGhost, { flex: 1 }]} onPress={() => setEditing(false)}><Text style={s.btnGhostTxt}>انصراف</Text></TouchableOpacity></View>
        </>) : (<>
          <View style={s.detailBadgeRow}>
            <Text style={[s.detailBadge,{backgroundColor:r.priority==='urgent'?'#fff0ed':'#eaf6ef',color:r.priority==='urgent'?'#bd3d32':C.brand}]}>{PR[r.priority]||'عادی'}</Text>
            <Text style={[s.detailBadge,{backgroundColor:'#f0edff',color:'#6547b8'}]}>{ST[r.status]||'نامشخص'}</Text>
          </View>
          <Text accessibilityRole="header" style={s.detailReportTitle}>{r.subject||'گزارش بدون عنوان'}</Text>
          <Text style={s.detailNumber}>گزارش شماره: {faNum(id)}</Text>
          <View style={s.detailMetadata}><View style={s.detailMetaLine}><MaterialCommunityIcons name="account-outline" size={20} color={C.muted}/><Text style={s.detailMetaValue}>فرستنده: {r.first_name} {r.last_name}</Text></View><View style={s.detailMetaLine}><MaterialCommunityIcons name="clock-outline" size={20} color={C.muted}/><Text style={s.detailMetaValue}>{fj(r.created_at)}</Text></View><View style={s.detailMetaLine}><MaterialCommunityIcons name="account-check-outline" size={20} color={C.brand}/><Text style={[s.detailMetaValue,{color:C.brand}]}>مسئول جاری: {r.current_owner_name||'تعیین‌نشده'}</Text></View></View>
          <View style={s.detailSectionHead}><MaterialCommunityIcons name="text-box-outline" size={20} color={C.brand}/><Text style={s.detailSectionTitle}>متن گزارش</Text></View>
          <View style={s.detailTextPanel}><Text selectable style={s.detailBody}>{r.body||'متنی ثبت نشده است.'}</Text></View>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="دریافت PDF این گزارش با امضاها و یادداشت‌های گردش" disabled={pdfBusy} style={[s.btn,s.pdfButton,pdfBusy&&{opacity:.6}]} onPress={exportReportPdf}>
            <MaterialCommunityIcons name="file-pdf-box" color="#fff" size={21}/><Text style={s.btnTxt}>{pdfBusy?'در حال ساخت PDF…':'دریافت PDF گزارش با امضا و یادداشت‌ها'}</Text>
          </TouchableOpacity>
          {Number(r.confidential_history) === 1 ? <Text style={[s.hasAtt, { color: '#9a5b00', backgroundColor: '#fff8e8', padding: 8, borderRadius: 9 }]}>ارجاع محرمانه: سابقه و یادداشت‌های بعدی برای ارسال‌کننده مخفی است.</Text> : null}
          {r.can_edit ? <TouchableOpacity accessibilityRole="button" style={s.detailOutline} disabled={busy} onPress={startEdit}><MaterialCommunityIcons name="pencil-outline" color={C.brand} size={20}/><Text style={s.detailLink}>ویرایش گزارش</Text></TouchableOpacity> : null}
        </>)}
        {(() => {
          const gallery = media.images;
          const files = media.files;

          const openFile = async (url) => {
            if (!url) return Alert.alert('پیوست', 'نشانی پیوست در دسترس نیست.');
            try {
              const src = imageSource(url);
              await Linking.openURL(src?.uri || url);
            } catch (e) {
              Alert.alert('پیوست', 'باز کردن پیوست ممکن نشد. لطفاً دوباره تلاش کنید.');
            }
          };

          return (
            <>
              {gallery.length > 0 && (
                <View style={{ marginTop: 10 }}>
                  <View style={s.detailSectionHead}><MaterialCommunityIcons name="paperclip" color={C.brand} size={19}/><Text style={s.detailSectionTitle}>پیوست‌ها</Text></View>
                  <Text style={s.meta}>
                    {gallery.length > 1
                      ? `پیوست‌ها (${gallery.length} تصویر — برای نمایش کامل لمس کنید):`
                      : 'پیوست تصویر (برای نمایش کامل لمس کنید):'}
                  </Text>
                  <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8, marginTop: 6, width:'100%' }}>
                    {gallery.map((g, i) => (
                      <ReportImageThumbnail key={`${g.uri}-${i}`} item={g} onPress={()=>{setViewerIndex(i);setViewer(true);}}
                        style={gallery.length > 1 ? {width:104,height:104} : {width:'100%',height:Math.min(220,Math.max(160,screenWidth*.48))}} />
                    ))}
                  </View>
                </View>
              )}
              {files.length > 0 && (
                <View style={{ marginTop: 8 }}>
                  {files.map((a, i) => (
                    <TouchableOpacity key={a.id || `file-${i}`} style={s.fileBtn} onPress={() => openFile(a.uri)}>
                      <Text style={s.fileBtnTxt}>
                        📎 {a.label} {a.mimeType ? `· ${a.mimeType}` : ''} — باز کردن
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
              {gallery.length === 0 && files.length === 0 && r.attachment_name
                ? <Text style={s.meta}>پیوست: {r.attachment_name}</Text>
                : null}
            </>
          );
        })()}
        {r.rejected_at ? <Text style={[s.hasAtt, { color: C.danger }]}>رد شده: {r.reject_reason || '—'}</Text> : null}
      </View>

      {!mine && (<View style={s.detailCard}>
        <View style={[s.detailSectionHead,{marginTop:0}]}><MaterialCommunityIcons name="layers-outline" color={C.brand} size={21}/><Text style={s.detailSectionTitle}>عملیات گزارش</Text></View>
        <View style={s.detailActionGrid}>
          <TouchableOpacity accessibilityRole="button" style={[s.detailActionTile]} disabled={busy} onPress={() => { setNote(''); setTextModalMode('note'); }}><MaterialCommunityIcons name="comment-text-outline" color={C.brand} size={19}/><Text style={s.btnGhostTxt}>نوشتن یادداشت</Text></TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" style={s.detailActionTile} disabled={busy} onPress={() => { setNote(''); setTextModalMode('reply'); }}><MaterialCommunityIcons name="reply-outline" color={C.brand} size={19}/><Text style={s.btnGhostTxt}>نوشتن پاسخ</Text></TouchableOpacity>
        </View>
        <View style={{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',backgroundColor:'#fff8e8',borderWidth:1,borderColor:'#f0c36a',borderRadius:12,padding:10,marginTop:8}}><View style={{flex:1}}><Text style={{fontFamily:FONT.bold,color:C.ink,textAlign:'right'}}>ارجاع محرمانه</Text><Text style={{fontFamily:FONT.regular,color:C.muted,fontSize:11,textAlign:'right',marginTop:3}}>با فعال‌سازی توسط دریافت‌کننده، سوابق بعدی برای ارسال‌کننده اولیه مخفی می‌شود.</Text></View><Switch value={confidentialForward} onValueChange={setConfidentialForward}/></View>
        <TouchableOpacity style={s.btn} disabled={busy} onPress={() => act('forward')}><MaterialCommunityIcons name="sitemap-outline" color="#fff" size={19}/><Text style={s.btnTxt}>ارجاع به مسئول بالادستی</Text></TouchableOpacity>
        <TouchableOpacity style={[s.btn,s.detailSecondaryAction]} disabled={busy} onPress={() => { setPersonPickerMode('forward'); setShowPersonPicker(true); }}><MaterialCommunityIcons name="account-arrow-left-outline" color={C.brand} size={19}/><Text style={[s.btnTxt,{color:C.brand}]}>ارجاع به شخص دیگر</Text></TouchableOpacity>
        <TouchableOpacity style={[s.btn,s.detailCopyAction]} disabled={busy} onPress={() => { setPersonPickerMode('cc'); setShowPersonPicker(true); }}><MaterialCommunityIcons name="content-copy" color="#5738aa" size={19}/><Text style={[s.btnTxt,{color:'#5738aa'}]}>ارسال رونوشت به شخص دیگر</Text></TouchableOpacity>
      </View>)}

      <View style={s.detailCard}><View style={[s.detailSectionHead,{marginTop:0}]}><MaterialCommunityIcons name="history" color={C.brand} size={21}/><Text style={s.detailSectionTitle}>روند گردش کار</Text></View>
      {r.history_hidden_for_sender ? <Text style={[s.meta, { color: '#9a5b00' }]}>به‌دلیل فعال بودن «اختفای سابقه و ارجاع محرمانه»، سوابق و یادداشت‌های این گزارش برای شما قابل مشاهده نیست.</Text> : null}
      {!r.history_hidden_for_sender&&!!flowError&&<View style={s.detailNotice}><Text accessibilityRole="alert" style={s.detailNoticeText}>{flowError}</Text><TouchableOpacity accessibilityRole="button" onPress={load} style={s.detailRetry}><Text style={s.detailLink}>تلاش مجدد</Text></TouchableOpacity></View>}
      {!r.history_hidden_for_sender&&!flowError&&!detailLoading&&flow.length===0&&<Text style={s.detailMetaValue}>هنوز اقدامی روی این گزارش ثبت نشده است.</Text>}
      {!r.history_hidden_for_sender && flow.map((x, i) => {
        const m = actMeta[x.action] || { label: 'اقدام ثبت‌شده', color: C.muted, bg: '#f7f9fc', icon: '•' };
        const actor = `${x.af_fn || ''} ${x.af_ln || ''}`.trim() || '—';
        const target = `${x.tu_fn || ''} ${x.tu_ln || ''}`.trim();
        return (
          <View key={x.id??i} style={[s.flowCard,{borderRightColor:m.color}]}><View style={[s.flowDot,{backgroundColor:m.color}]}/>
            <View style={s.rowB}>
              <Text style={[s.flowAct, { color: m.color }]}>{m.icon} {m.label}</Text>
              <Text style={s.meta}>{fj(x.created_at)}</Text>
            </View>
            <Text style={s.flowWho}>
              <Text style={{ fontFamily: FONT.bold }}>{actor}</Text>
              {x.action === 'create' ? <Text> گزارش را ثبت کرد</Text> : null}
              {x.action === 'forward' && target ? <Text> گزارش را به <Text style={{ fontFamily: FONT.bold, color: m.color }}>{target}</Text> ارجاع داد</Text> : null}
              {x.action === 'reply' && target ? <Text> به <Text style={{ fontFamily: FONT.bold, color: m.color }}>{target}</Text> پاسخ داد</Text> : null}
              {x.action === 'note' ? <Text> یادداشتی ثبت کرد</Text> : null}
              {(x.action === 'seen' || x.action === 'view') ? <Text> گزارش را مشاهده کرد</Text> : null}
            </Text>
            {x.note ? <Text style={s.body}>{x.note}</Text> : null}
          </View>
        );
      })}
      </View>
      <View style={s.detailCard}>
        <Text style={s.detailSectionTitle}>عملیات حساس</Text>
        {!mine&&<TouchableOpacity accessibilityRole="button" style={[s.detailOutline,s.detailDangerOutline]} disabled={busy} onPress={()=>{setRejectReason('');setTextModalMode('reject');}}><MaterialCommunityIcons name="close-circle-outline" color={C.danger} size={20}/><Text style={s.detailDangerText}>رد گزارش بی‌مورد</Text></TouchableOpacity>}
        {(mine||!r.can_edit)&&<TouchableOpacity accessibilityRole="button" style={[s.detailOutline,s.detailDangerOutline]} disabled={busy} onPress={()=>{setRejectReason('');setTextModalMode('delete');}}><MaterialCommunityIcons name="delete-outline" color={C.danger} size={20}/><Text style={s.detailDangerText}>حذف گزارش</Text></TouchableOpacity>}
      </View>
      <ReportPersonPickerModal
        visible={showPersonPicker}
        title={personPickerMode === 'forward' ? 'انتخاب شخص برای ارجاع گزارش' : 'انتخاب شخص برای رونوشت'}
        targets={targets}
        selectedId={null}
        onClose={() => setShowPersonPicker(false)}
        onSelect={(person) => {
          if (personPickerMode === 'forward') { act('forward', person.id); }
          else { sendCc(person.id); }
        }}
      />
      <ReportTextModal
        visible={!!textModalMode}
        title={textModalMode === 'note' ? 'نوشتن یادداشت' : textModalMode === 'reply' ? 'نوشتن پاسخ' : textModalMode === 'reject' ? 'دلیل رد گزارش' : 'دلیل حذف گزارش'}
        value={textModalMode === 'note' || textModalMode === 'reply' ? note : rejectReason}
        onChangeText={textModalMode === 'note' || textModalMode === 'reply' ? setNote : setRejectReason}
        placeholder={textModalMode === 'note' ? 'یادداشت خود را وارد کنید…' : textModalMode === 'reply' ? 'پاسخ گزارش را وارد کنید…' : textModalMode === 'reject' ? 'دلیل رد گزارش را دقیق وارد کنید…' : 'دلیل حذف گزارش را وارد کنید…'}
        confirmText={textModalMode === 'note' ? 'ثبت یادداشت' : textModalMode === 'reply' ? 'ثبت پاسخ' : textModalMode === 'reject' ? 'رد گزارش' : 'حذف گزارش'}
        busy={busy}
        onClose={() => setTextModalMode(null)}
        onConfirm={() => {
          if (textModalMode === 'note') act('note');
          else if (textModalMode === 'reply') act('reply');
          else if (textModalMode === 'reject') rejectReport();
          else if (textModalMode === 'delete') deleteReport();
        }}
      />
      <ImageViewer
        visible={viewer}
        initialIndex={viewerIndex}
        images={media.images}
        onClose={() => setViewer(false)}
      />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  inboxSubtitleRow:{direction:'ltr',flexDirection:'row-reverse',alignItems:'center',gap:8,marginTop:5},
  inboxMenu:{width:48,height:48,borderRadius:13,backgroundColor:'rgba(255,255,255,.15)',alignItems:'center',justifyContent:'center'},
  inboxTools:{flexDirection:'row-reverse',gap:8,paddingHorizontal:14,marginBottom:8,alignItems:'center'},
  inboxFilterButton:{minHeight:48,borderRadius:13,borderWidth:1,borderColor:C.line,backgroundColor:'#fff',paddingHorizontal:10,flexDirection:'row-reverse',alignItems:'center',gap:5},
  filterDot:{width:8,height:8,borderRadius:4,backgroundColor:C.brand},
  filterBackdrop:{flex:1,backgroundColor:'rgba(0,0,0,.4)',justifyContent:'flex-end'},
  filterSheet:{backgroundColor:'#fff',borderTopLeftRadius:24,borderTopRightRadius:24,paddingTop:10,paddingBottom:12,maxHeight:'92%'},
  detailContent:{width:'100%',maxWidth:760,alignSelf:'center',padding:14,paddingBottom:30},
  detailCard:{backgroundColor:'#fff',borderWidth:1,borderColor:'#dbe9e1',borderRadius:18,padding:15,marginBottom:12},
  detailMetadata:{backgroundColor:'#f1f7f4',borderRadius:12,padding:12,gap:9},
  detailMetaLine:{direction:'ltr',flexDirection:'row-reverse',alignItems:'center',gap:8},
  detailMetaValue:{fontFamily:FONT.regular,fontSize:13,color:C.ink,textAlign:'right',flex:1},
  detailBody:{fontFamily:FONT.regular,color:C.ink,fontSize:15,textAlign:'right',writingDirection:'rtl',lineHeight:28},
  detailNotice:{backgroundColor:'#fff5e5',padding:12,borderRadius:12,marginBottom:10},detailNoticeText:{fontFamily:FONT.regular,color:'#8a4c11',textAlign:'right'},detailRetry:{minHeight:44,justifyContent:'center',alignSelf:'flex-end'},
  detailActionGrid:{direction:'ltr',flexDirection:'row-reverse',flexWrap:'wrap',gap:8},detailActionTile:{flexGrow:1,flexBasis:'43%',minHeight:52,backgroundColor:'#eef6f2',borderRadius:12,padding:10,alignItems:'center',justifyContent:'center',flexDirection:'row-reverse',gap:6},
  detailOutline:{minHeight:48,padding:10,marginTop:9,borderRadius:12,borderWidth:1,borderColor:C.line,flexDirection:'row-reverse',alignItems:'center',justifyContent:'center',gap:8},detailLink:{fontFamily:FONT.bold,color:C.brand,fontSize:13,textAlign:'right'},detailDangerOutline:{borderColor:'#f2d0d0',backgroundColor:'#fff7f7'},detailDangerText:{fontFamily:FONT.bold,color:C.danger,fontSize:13,textAlign:'right'},
  flowDot:{position:'absolute',right:-6,top:18,width:10,height:10,borderRadius:5},
  reportBadges:{alignItems:'flex-start',gap:5,maxWidth:106,flexShrink:1},

  detailBadgeRow:{direction:'ltr',flexDirection:'row-reverse',alignItems:'center',gap:8,marginBottom:12},
  detailBadge:{fontFamily:FONT.bold,fontSize:11,overflow:'hidden',borderRadius:12,paddingHorizontal:12,paddingVertical:7},
  detailReportTitle:{fontFamily:FONT.bold,color:C.ink,fontSize:18,textAlign:'right',lineHeight:30},
  detailNumber:{fontFamily:FONT.regular,fontSize:12,color:C.muted,textAlign:'right',marginTop:6,marginBottom:12},
  detailTextPanel:{backgroundColor:'#f8fbf9',borderRadius:14,paddingHorizontal:13,paddingVertical:13,marginTop:0,borderWidth:1,borderColor:'#e7efea'},

  senderFilterBox:{marginHorizontal:12,marginVertical:8,borderWidth:1,borderColor:'#d4e4dc',borderRadius:13,backgroundColor:'#f9fcfa'},
  senderFilterToggle:{flexDirection:'row-reverse',alignItems:'center',gap:8,paddingHorizontal:12,minHeight:47},
  senderFilterName:{flex:1,textAlign:'right',fontFamily:FONT.bold,fontSize:12,color:C.ink},
  senderFilterChoices:{paddingHorizontal:8,paddingBottom:9},
  senderFilterInput:{backgroundColor:'#fff',borderWidth:1,borderColor:C.line,borderRadius:10,minHeight:43,paddingHorizontal:12,color:C.ink,fontFamily:FONT.regular,textAlign:'right'},
  senderOption:{flexDirection:'row-reverse',alignItems:'center',gap:8,paddingHorizontal:11,minHeight:42,borderBottomWidth:1,borderBottomColor:'#edf2ef'},
  senderOptionText:{fontFamily:FONT.regular,color:C.ink,textAlign:'right',fontSize:12,flex:1},
  statusFilterWrap:{flexDirection:'row-reverse',flexWrap:'wrap',alignItems:'center',gap:7,paddingHorizontal:12,paddingVertical:9},

  detailSectionHead:{direction:'ltr',flexDirection:'row-reverse',gap:8,alignItems:'center',marginTop:17,marginBottom:10,paddingHorizontal:4},
  detailSectionTitle:{fontFamily:FONT.bold,fontSize:16,color:C.ink,textAlign:'right'},
  detailSecondaryAction:{backgroundColor:'#e7f5ef',borderWidth:1,borderColor:'#bcdfce',marginTop:8},
  detailCopyAction:{backgroundColor:'#f0eaff',borderWidth:1,borderColor:'#dcd0ff',marginTop:8},
  detailDestructiveAction:{backgroundColor:'#fff0f1',borderWidth:1,borderColor:'#f4c9cb',marginTop:8},

  filterPanel:{marginHorizontal:16,marginBottom:8,borderWidth:1,borderColor:'#dce8e2',backgroundColor:'#fff',borderRadius:20,overflow:'hidden',elevation:1},
  filterHeading:{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',paddingHorizontal:15,minHeight:54},
  filterTitleGroup:{flexDirection:'row-reverse',alignItems:'center',gap:8},
  filterHeadingTitle:{fontFamily:FONT.bold,color:C.ink,fontSize:14},
  filterHeadingEnd:{flexDirection:'row-reverse',alignItems:'center',gap:6},
  filterActiveLabel:{fontFamily:FONT.regular,color:C.brand,fontSize:13},
  filterContent:{paddingBottom:12,borderTopWidth:1,borderTopColor:'#edf2ef'},
  filterHint:{fontFamily:FONT.regular,textAlign:'right',color:C.muted,fontSize:13,paddingHorizontal:14,paddingTop:13,paddingBottom:5},
  filterFooter:{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center',gap:10,marginHorizontal:13,marginTop:12,paddingTop:12,borderTopWidth:1,borderTopColor:'#e6eeeb'},
  filterReset:{flexDirection:'row-reverse',alignItems:'center',gap:5,minHeight:43,paddingHorizontal:8},
  filterResetText:{fontFamily:FONT.bold,color:C.brand,fontSize:12},
  filterApply:{flexDirection:'row-reverse',alignItems:'center',gap:6,backgroundColor:C.brand,borderRadius:11,minHeight:44,paddingHorizontal:15},
  filterApplyText:{fontFamily:FONT.bold,color:'#fff',fontSize:12},

  groupHeader:{backgroundColor:'#edf2fa',borderRadius:10,padding:9,marginBottom:9},
  groupText:{fontFamily:FONT.bold,color:C.brand,textAlign:'right',fontSize:13},

  advancedFilters: {flexDirection:'row-reverse',flexWrap:'wrap',gap:7,alignItems:'center',paddingHorizontal:16,marginTop:9},
  advancedChip: {flexDirection:'row-reverse',alignItems:'center',gap:5,paddingVertical:8,paddingHorizontal:10,borderRadius:12,borderWidth:1,borderColor:C.line,backgroundColor:'#fff',minHeight:40},
  advancedActive: {backgroundColor:C.brand,borderColor:C.brand},
  advancedText: {fontFamily:FONT.bold,fontSize:12,color:C.ink},
  ownerRow: {flexDirection:'row-reverse',alignItems:'center',gap:5,marginTop:7},
  ownerText: {fontFamily:FONT.regular,fontSize:12,color:C.brand,textAlign:'right'},
  undoBar: {flexDirection:'row-reverse',alignItems:'center',gap:8,marginHorizontal:16,marginTop:10,borderWidth:1,borderColor:C.line,borderRadius:12,padding:10,backgroundColor:'#f3f8fe'},
  undoText: {fontFamily:FONT.regular,fontSize:12,color:C.ink,flex:1,textAlign:'right'},
  undoButton: {flexDirection:'row-reverse',gap:5,alignItems:'center',padding:8,backgroundColor:C.brand,borderRadius:9},
  undoButtonText: {fontFamily:FONT.bold,fontSize:12,color:'#fff'},

  bulkHeader: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 2 },
  bulkSelect: { flexDirection: 'row-reverse', alignItems: 'center', gap: 7, minHeight: 42 },
  bulkSelectText: { fontFamily: FONT.bold, color: C.ink, fontSize: 12 },
  bulkCount: { fontFamily: FONT.bold, color: C.brand, fontSize: 12 },
  bulkActions: { flexDirection: 'row-reverse', flexWrap: 'wrap', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingBottom: 12 },
  bulkAction: { borderRadius: 11, borderColor: C.line, borderWidth: 1, backgroundColor: '#fff', paddingHorizontal: 11, minHeight: 43, flexDirection: 'row-reverse', alignItems: 'center', gap: 5 },
  bulkActionText: { fontFamily: FONT.bold, color: C.brand, fontSize: 12 },
  bulkDanger: { borderColor: '#f3c2c2', backgroundColor: '#fff6f6' },
  bulkCardSelected: { borderColor: C.brand, borderWidth: 2, backgroundColor: '#f4f9ff' },
  bulkCardCheck: { flexDirection: 'row-reverse', alignSelf: 'flex-end', alignItems: 'center', gap: 5, minHeight: 40, paddingHorizontal: 7 },

  wrap: { flex: 1, backgroundColor: '#f3f8f6' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.paper },
  empty: { color: C.muted, fontFamily: FONT.regular, textAlign: 'center', marginTop: 30 },
  pageHeader:{paddingHorizontal:19,paddingTop:22,paddingBottom:20},pageTitle:{fontFamily:FONT.bold,color:C.ink,fontSize:20,textAlign:'right'},pageSubtitle:{fontFamily:FONT.regular,color:C.muted,fontSize:13,textAlign:'right',marginTop:6,lineHeight:21},searchBox:{flex:1,minWidth:0,backgroundColor:'#fff',borderWidth:1,borderColor:C.line,borderRadius:15,minHeight:49,flexDirection:'row-reverse',alignItems:'center',paddingHorizontal:13,gap:9},searchInput:{fontFamily:FONT.regular,color:C.ink,fontSize:13,flex:1,textAlign:'right',paddingVertical:9},listSummary:{paddingHorizontal:17,paddingVertical:11,flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center'},listSummaryTitle:{fontFamily:FONT.bold,color:C.ink,fontSize:14},listSummaryHint:{fontFamily:FONT.regular,color:C.muted,fontSize:13},emptyCard:{alignItems:'center',justifyContent:'center',backgroundColor:'#fff',borderRadius:20,borderWidth:1,borderColor:C.line,padding:28,marginTop:18},reportId:{fontFamily:FONT.regular,color:C.muted,fontSize:10,textAlign:'right',marginTop:5},metaRow:{flexDirection:'row-reverse',alignItems:'center',gap:5,marginTop:10},openHint:{flexDirection:'row-reverse',alignItems:'center',gap:3,marginTop:12},openHintText:{fontFamily:FONT.bold,color:C.brand,fontSize:13},
  premiumHeader:{backgroundColor:'#075f51',borderBottomLeftRadius:24,borderBottomRightRadius:24,marginBottom:10,paddingVertical:12,elevation:1},headerTitleRow:{direction:'ltr',flexDirection:'row-reverse',alignItems:'center',gap:9},premiumTitle:{fontFamily:FONT.bold,color:'#fff',fontSize:17,flex:1,textAlign:'right',writingDirection:'rtl'},premiumSub:{color:'#dfefe6'},unreadCount:{backgroundColor:'#f6dfae',paddingHorizontal:10,paddingVertical:6,borderRadius:12},unreadCountText:{fontFamily:FONT.bold,color:'#744e16',fontSize:11},
  detailHero:{backgroundColor:'#075f51',padding:19,borderRadius:22,marginBottom:13,elevation:2},detailHeroSub:{fontFamily:FONT.regular,color:'#e5f3ec',fontSize:12,marginTop:6,textAlign:'right'},
  tabs: { flexDirection: 'row-reverse', gap: 4, paddingHorizontal: 5, paddingVertical:5, marginHorizontal:14,marginTop:0,marginBottom:9,backgroundColor:'#fff',borderRadius:20,borderWidth:1,borderColor:'#dbe9e2',elevation:2 },
  tab: { flex: 1, minWidth:0, minHeight:54, backgroundColor: '#fff', borderRadius: 15, paddingVertical: 7, paddingHorizontal:3, alignItems: 'center', justifyContent:'center',gap:5 },
  tabOn: { backgroundColor: C.brand, borderColor: C.brand },
  tabTxt: { fontFamily: FONT.bold, color: C.ink, fontSize: 11, textAlign:'center',lineHeight:17 },
  tabTxtOn: { color: '#fff' },
  filters: { flexDirection: 'row-reverse', gap: 8, paddingHorizontal: 16, alignItems: 'center',flexWrap:'wrap' },
  fBtn: { backgroundColor: '#fff', borderColor: C.line, borderWidth: 1, borderRadius: 12, minHeight:39,justifyContent:'center',paddingVertical: 8, paddingHorizontal: 13 },
  fBtnTxt: { fontFamily: FONT.bold, color: C.ink, fontSize: 11.5 },
  clr: { paddingHorizontal: 8 }, clrTxt: { color: C.danger, fontFamily: FONT.regular, fontSize: 11 },
  chipsScroll: { flexGrow: 0, flexShrink: 0 },
  chipsRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8 },
  chip: { flexShrink: 0, backgroundColor: '#fff', borderColor: C.line, borderWidth: 1, borderRadius: 99, paddingVertical: 6, paddingHorizontal: 12, alignSelf: 'flex-start' },
  chipOn: { backgroundColor: C.brand, borderColor: C.brand },
  chipTxt: { fontFamily: FONT.regular, color: C.ink, fontSize: 11.5 },
  card: { backgroundColor: '#fff', borderColor: '#dbe9e1', borderWidth: 1, borderRadius: 23, padding: 18, marginBottom: 13, elevation: 2,shadowColor:'#16382f',shadowOpacity:0.05,shadowRadius:12 },
  rowB: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'flex-start',gap:10 },
  title: { fontFamily: FONT.bold, color: C.ink, textAlign: 'right', flex: 1 },
  badge: { fontFamily: FONT.bold, fontSize: 10, borderWidth: 1, borderRadius: 11, paddingHorizontal: 9, paddingVertical: 6,overflow:'hidden',flexShrink:0 },
  meta: { fontFamily: FONT.regular, color: C.muted, fontSize: 13, textAlign: 'right', flex:1,lineHeight:20 },
  snippet: { fontFamily: FONT.regular, color: C.ink, fontSize: 13, textAlign: 'right', marginTop: 12,lineHeight:23 },
  hasAtt: { fontFamily: FONT.regular, color: C.brand, fontSize: 11.5, textAlign: 'right', marginTop: 5 },
  body: { fontFamily: FONT.regular, color: C.ink, fontSize: 14, textAlign: 'right', marginTop: 8, lineHeight: 22 },
  label: { fontFamily: FONT.bold, color: C.ink, textAlign: 'right', marginTop: 14, marginBottom: 6 },
  input: { backgroundColor: '#fff', borderColor: C.line, borderWidth: 1, borderRadius: 12, padding: 11, textAlign: 'right', fontFamily: FONT.regular, color: C.ink, minHeight: 80, textAlignVertical: 'top' },
  actRow: { flexDirection: 'row-reverse', gap: 8, marginTop: 8 },
  btnGhost: { backgroundColor: '#edf3f5', borderRadius: 13, minHeight:48, paddingVertical: 12, flexDirection:'row-reverse',justifyContent:'center',alignItems: 'center',gap:7 },
  btnGhostTxt: { fontFamily: FONT.bold, color: C.ink, fontSize: 13 },
  btn: { backgroundColor: C.brand, borderRadius: 13, paddingVertical: 13,flexDirection:'row-reverse',alignItems: 'center',justifyContent:'center',gap:8, minHeight:50, marginTop: 8 },
  pdfButton: { flexDirection:'row-reverse',justifyContent:'center',gap:8,minHeight:48,paddingHorizontal:12 },
  btnTxt: { fontFamily: FONT.bold, color: '#fff', fontSize: 14 },
  archBtn: { marginTop: 10, alignSelf: 'flex-start', flexDirection:'row-reverse',alignItems:'center',gap:6,backgroundColor: '#eaf5ef', borderRadius: 11, minHeight: 48, paddingVertical: 9, paddingHorizontal: 14 },
  archTxt: { fontFamily: FONT.bold, color: C.slate, fontSize: 11.5 },
  flowCard: {backgroundColor:'#f8fbf9',borderColor:C.line,borderWidth:1,borderRadius:12,padding:13,marginBottom:9,marginRight:6,borderRightWidth:3},
  flowAct: { fontFamily: FONT.bold, fontSize: 13 },
  flowWho: { fontFamily: FONT.regular, color: C.ink, fontSize: 13, textAlign: 'right', marginTop: 6, lineHeight: 21 },
  fwdRow: { paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: C.line },
  fileBtn: { backgroundColor: '#eef2f8', borderWidth: 1, borderColor: C.line, borderRadius: 10, padding: 10, marginTop: 6 },
  fileBtnTxt: { fontFamily: FONT.bold, color: C.brand, fontSize: 12, textAlign: 'right' },
  fwdName: { fontFamily: FONT.bold, color: C.brand, fontSize: 13, textAlign: 'right' },
});
