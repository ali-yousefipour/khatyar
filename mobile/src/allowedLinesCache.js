import AsyncStorage from '@react-native-async-storage/async-storage';
import { request } from './api';

const key = userId => `my-allowed-lines-v1:${userId}`;
const CACHE_TTL_MS = 30_000;
const refreshes = new Map();
const validTag=tag=>typeof tag==='string'&&/^"[a-f0-9]{64}"$/.test(tag);

async function readEntry(userId) {
  if (!userId) return null;
  try {
    const raw = await AsyncStorage.getItem(key(userId));
    if (!raw) return null;
    const value = JSON.parse(raw);
    // Keep reading caches written by builds before the timestamped format.
    if (Array.isArray(value)) return { rows: value, savedAt: 0 };
    if (Array.isArray(value?.rows)) return { rows: value.rows, savedAt: Number(value.savedAt) || 0, etag: validTag(value.etag)?value.etag:null };
  } catch (_) {}
  return null;
}

export async function readAllowedLines(userId) {
  const cached = await readEntry(userId);
  return cached?.rows ?? null;
}

export async function refreshAllowedLines(userId, { force = false } = {}) {
  const userKey = userId ? String(userId) : '';
  const cached = userKey ? await readEntry(userId) : null;
  if (!force && cached) {
    const age = cached.savedAt ? Date.now() - cached.savedAt : Infinity;
    if (age >= 0 && age < CACHE_TTL_MS) return cached.rows;
  }

  // Avoid duplicate API work when the screen mounts and refreshes concurrently.
  if (userKey && refreshes.has(userKey)) return refreshes.get(userKey);
  const pending = (async () => {
    const tag=cached?.etag;
    const response = await request('/my/lines', { noStore: true, forceNetwork:true, returnValidator:true, timeoutMs: 10000, queueIfOffline: false, headers:tag?{'If-None-Match':tag}:null });
    if(response?.notModified&&(!tag||response.etag!==tag))throw new Error('اعتبار کش خطوط تأیید نشد.');
    const result=response?.notModified?cached.rows:response.data;
    if (!Array.isArray(result)) throw new Error('پاسخ خطوط مجاز معتبر نیست.');
    if (userKey) await AsyncStorage.setItem(key(userId), JSON.stringify({ savedAt: Date.now(), rows: result, etag:validTag(response.etag)?response.etag:null })).catch(() => {});
    return result;
  })();
  if (!userKey) return pending;
  refreshes.set(userKey, pending);
  try { return await pending; }
  finally { if (refreshes.get(userKey) === pending) refreshes.delete(userKey); }
}
