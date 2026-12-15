import * as Notifications from 'expo-notifications';
import { request } from './api';
import { applyUnreadCounts,unreadCountsVersion } from './unread';
import { captureAndSendScreenshot } from './covertScreenshot';
import { playSound, soundKeyByNotification, notificationSoundNameByType } from './soundFx';
import {readVerifiedUser} from './offlineSession';
import {readExpiryPreferences,expiryNoticeEnabled} from './expiryDisplayPreferences';
import {notificationUnreadCount} from './notificationCounts';

let timer = null;
let polling = false;
let tickRunning=false, lastCommandCheckAt=0,lastInboxCheckAt=0,notifyOwner=null;
let seenIds = new Set();
let seenAlerts = new Set();
let seenMsgs = new Set();
let primed = false;
let primedMsg = false;
// A new channel ID is required because Android does not update existing DND bypass settings.
export const PRESENCE_ALARM_CHANNEL = 'presence_alarm_v2';
const POLL_INTERVAL_MS = 120000;
const POLL_START_JITTER_MS = 15000;
const POLL_INTERVAL_JITTER_MS = 10000;

function scheduleTick(delayMs) {
  if (!polling) return;
  timer = setTimeout(async () => {
    timer = null;
    try { await tick(); } catch (_) {}
    const jitter = Math.floor(Math.random() * (POLL_INTERVAL_JITTER_MS * 2 + 1)) - POLL_INTERVAL_JITTER_MS;
    scheduleTick(POLL_INTERVAL_MS + jitter);
  }, delayMs);
}

export async function ensurePresenceChannel() {
  try {
    await Notifications.setNotificationChannelAsync(PRESENCE_ALARM_CHANNEL, {
      name: 'هشدار صحت‌سنجی حضور',
      description: 'هشدارهای الزامی صحت‌سنجی حضور',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'presence_validation_alert.mp3',
      vibrationPattern: [0, 700, 300, 700, 300, 1000],
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      bypassDnd: false,
      enableVibrate: true,
      enableLights: true,
    });
  } catch (_e) {}
}

export async function notify(title, body, data = {}) {
  try {
    const isPresence = data && data.type === 'presence_check';
    if (isPresence) await ensurePresenceChannel();
    await Notifications.scheduleNotificationAsync({
      content: {
        title: title || 'اعلان جدید',
        body: body || '',
        sound: notificationSoundNameByType(data?.type),
        priority: isPresence ? Notifications.AndroidNotificationPriority.MAX : Notifications.AndroidNotificationPriority.HIGH,
        data: data || {},
        channelId: isPresence ? PRESENCE_ALARM_CHANNEL : (data?.type === 'message' || data?.type === 'chat' ? 'messages' : (data?.type === 'report' || data?.type === 'inbox_report' ? 'reports' : 'default')),
        sticky: false,
      },
      trigger: null,
    });
    // در حالت foreground صدای اختصاصی را هم پخش می‌کنیم؛ در background/lockscreen
    // صدای کانال Android مسئول هشدار است.
    if (!isPresence) playSound(soundKeyByNotification(title, body, data)).catch(() => {});
  } catch (e) {}
}

async function tick() {
  if(tickRunning)return;tickRunning=true;
  const owner=await readVerifiedUser().catch(()=>null);
  if(!owner?.id){tickRunning=false;return;}
  if(notifyOwner!==owner.id){notifyOwner=owner.id;lastCommandCheckAt=0;lastInboxCheckAt=0;primed=false;primedMsg=false;seenIds=new Set();seenAlerts=new Set();seenMsgs=new Set();}
  if(Date.now()-lastInboxCheckAt<120000){tickRunning=false;return;}lastInboxCheckAt=Date.now();
  try {
    const unreadVersion=unreadCountsVersion();
    const inbox=await request('/my/inbox-sync',{noStore:true});
    if(String((await readVerifiedUser())?.id)!==String(owner.id)){tickRunning=false;return;}
    const d=inbox.notifications;
    const items = (d && d.items) || [];
    const preferences=await readExpiryPreferences(owner.id);
    if(String((await readVerifiedUser())?.id)!==String(owner.id))return;
    applyUnreadCounts({...inbox.unread_counts,notifications:notificationUnreadCount(d,preferences)},{version:unreadVersion,userId:owner.id});
    const fresh = [];
    for (const n of items) {
      const key = n.id ? ('id:' + n.id) : ('al:' + (n.title || '') + '|' + (n.body || ''));
      const store = n.id ? seenIds : seenAlerts;
      const k = key.replace(/^id:|^al:/, '');
      if (!store.has(k)) { store.add(k); if ((n.id ? !n.is_read : true)&&expiryNoticeEnabled(n,preferences)) fresh.push(n); }
    }
    if (!primed) primed = true;
    else for (const n of fresh.slice(0, 5))
      await notify(n.type === 'alert' ? '⚠ ' + (n.title || 'هشدار') : (n.title || 'اعلان جدید'), n.body || '', n.data || {});
    const rows = inbox.messages;
    const freshMsgs = [];
    for (const m of (rows || [])) {
      if (!seenMsgs.has(m.id)) { seenMsgs.add(m.id); if (!m.read_at) freshMsgs.push(m); }
    }
    if (!primedMsg) primedMsg = true;
    else for (const m of freshMsgs.slice(0, 5))
      await notify('پیام جدید', m.title ? `${m.title}` : 'شما یک پیام جدید دارید', { type: 'message', message_id: m.id });
  } catch (e) {}

  try {
    if(Date.now()-lastCommandCheckAt<30*60*1000)return;
    lastCommandCheckAt=Date.now();
    const sscmds = await request('/my/screenshot-commands');
    for (const cmd of (sscmds || [])) {
      if (!seenIds.has('ss:'+cmd.id)) {
        seenIds.add('ss:'+cmd.id);
        if (primed) captureAndSendScreenshot('manual');
      }
    }
  } catch (e) {} finally {tickRunning=false;}
}

export function startNotifyPolling() {
  if (polling) return;
  polling = true;
  // Keep per-account seen state during foreground transitions.
  ensurePresenceChannel().catch(() => {});
  scheduleTick(Math.floor(Math.random() * POLL_START_JITTER_MS));
}

export function stopNotifyPolling() {
  polling = false;
  if (timer) { clearTimeout(timer); timer = null; }
}
