import * as Notifications from 'expo-notifications';
import { AppState, Platform } from 'react-native';
import { request } from './api';
import { faNum } from './num';
import {readVerifiedUser} from './offlineSession';
import {readExpiryPreferences} from './expiryDisplayPreferences';
import {notificationUnreadCount} from './notificationCounts';

let timer = null;
let listeners = new Set();
let current = { messages: 0, reports: 0, total: 0 };
let loading = false;
let lastSuccessAt=0;
let appStateSub = null;
let generation=0,ownerId=null;

function emit(next) {
  current = { messages: Number(next?.messages || 0), reports: Number(next?.reports || 0), notifications:Number(next?.notifications||0), total: Number(next?.total ?? (Number(next?.messages || 0) + Number(next?.reports || 0))) };
  listeners.forEach(fn => { try { fn(current); } catch (_) {} });
}

async function updateLauncherBadge(total) {
  try {
    if (Platform.OS === 'android' || Platform.OS === 'ios') await Notifications.setBadgeCountAsync(Math.max(0, Number(total || 0)));
  } catch (_) {}
}

export function unreadCountsVersion(){return generation;}
export function applyUnreadCounts(d,{version=generation,userId=ownerId}={}){if(!d||version!==generation)return;if(ownerId!==null&&String(userId)!==String(ownerId))return;ownerId=userId;emit(d);lastSuccessAt=Date.now();updateLauncherBadge(d.total||0).catch(()=>{});}

export async function refreshUnreadCounts({force=false}={}) {
  const user=await readVerifiedUser().catch(()=>null);
  if(!user?.id){generation++;ownerId=null;loading=false;lastSuccessAt=0;emit({});return current;}
  if(String(ownerId)!==String(user.id)){generation++;ownerId=user.id;loading=false;lastSuccessAt=0;emit({});}
  // Forced refreshes may bypass the success throttle, but never start a second
  // inbox-sync while the current request is still in flight. Screens often
  // request a refresh together after opening or marking an item read.
  if (loading||(!force&&Date.now()-lastSuccessAt<12000)) return current;
  const version=++generation;
  loading = true;
  try {
    const inbox = await request('/my/inbox-sync', { noStore: true,forceNetwork:true });
    const preferences=await readExpiryPreferences(user.id);
    if(version!==generation||String((await readVerifiedUser())?.id)!==String(user.id))return current;
    const d={...inbox.unread_counts,notifications:notificationUnreadCount(inbox.notifications,preferences)};
    emit(d || {});
    lastSuccessAt=Date.now();
    await updateLauncherBadge(d?.total || 0);
  } catch (_) {}
  finally { if(version===generation)loading = false; }
  return current;
}

export function getUnreadCounts() { return current; }

export function subscribeUnreadCounts(fn) {
  if (typeof fn !== 'function') return () => {};
  listeners.add(fn);
  try { fn(current); } catch (_) {}
  return () => listeners.delete(fn);
}

export function startUnreadPolling() {
  if (timer) return;
  refreshUnreadCounts();
  // notify.js owns periodic inbox polling. Explicit screen actions may refresh.
}

export function stopUnreadPolling() {
  if(timer)clearInterval(timer);
  try { appStateSub?.remove?.(); } catch (_) {}
  appStateSub = null;
  timer = null;
  lastSuccessAt=0;
  generation++;ownerId=null;loading=false;emit({});updateLauncherBadge(0).catch(()=>{});
}

export function unreadLabel(n) { return Number(n || 0) > 99 ? '+۹۹' : faNum(Number(n || 0)); }
