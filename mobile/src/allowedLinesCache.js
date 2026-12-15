import AsyncStorage from '@react-native-async-storage/async-storage';
import { request } from './api';

const key = userId => `my-allowed-lines-v1:${userId}`;
const CACHE_TTL_MS = 30_000;
const refreshes = new Map();

async function readEntry(userId) {
  if (!userId) return null;
  try {
    const raw = await AsyncStorage.getItem(key(userId));
    if (!raw) return null;
    const value = JSON.parse(raw);
    // Keep reading caches written by builds before the timestamped format.
    if (Array.isArray(value)) return { rows: value, savedAt: 0 };
    if (Array.isArray(value?.rows)) return { rows: value.rows, savedAt: Number(value.savedAt) || 0 };
  } catch (_) {}
  return null;
}

export async function readAllowedLines(userId) {
  const cached = await readEntry(userId);
  return cached?.rows ?? null;
}

export async function refreshAllowedLines(userId, { force = false } = {}) {
  const userKey = userId ? String(userId) : '';
  if (!force && userKey) {
    const cached = await readEntry(userId);
    const age = cached?.savedAt ? Date.now() - cached.savedAt : Infinity;
    if (cached && age >= 0 && age < CACHE_TTL_MS) return cached.rows;
  }

  // Avoid duplicate API work when the screen mounts and refreshes concurrently.
  if (userKey && refreshes.has(userKey)) return refreshes.get(userKey);
  const pending = (async () => {
    const result = await request('/my/lines', { noStore: true, timeoutMs: 10000, queueIfOffline: false });
    if (!Array.isArray(result)) throw new Error('پاسخ خطوط مجاز معتبر نیست.');
    if (userKey) await AsyncStorage.setItem(key(userId), JSON.stringify({ savedAt: Date.now(), rows: result })).catch(() => {});
    return result;
  })();
  if (!userKey) return pending;
  refreshes.set(userKey, pending);
  try { return await pending; }
  finally { if (refreshes.get(userKey) === pending) refreshes.delete(userKey); }
}
