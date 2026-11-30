import * as FileSystem from 'expo-file-system/legacy';
import {VIEWED_MEDIA_DIR} from './mediaCache';
import {VISIBLE_MAP_DIR} from './mapCache';

// سیاست فایل‌های موقت محلی خطیار مستقل از تنظیمات سرور است و همیشه ۲۴ ساعت است.
// فقط FileSystem.cacheDirectory پاک می‌شود؛ صف آفلاین و فایل‌های در انتظار ارسال
// در documentDirectory قرار دارند و عمداً تحت این پاکسازی نیستند.
export const APP_CACHE_RETENTION_MS = 24 * 60 * 60 * 1000;

const safeDelete = async (uri) => {
  try {
    await FileSystem.deleteAsync(uri, { idempotent: true });
  } catch (_) {}
};

const cleanDirectory = async (uri, cutoff) => {
  let entries = [];
  try {
    entries = await FileSystem.readDirectoryAsync(uri);
  } catch (_) {
    return;
  }

  for (const name of entries) {
    // The viewed-media cache has its own bounded LRU and account cleanup.
    if(uri===FileSystem.cacheDirectory&&name===VIEWED_MEDIA_DIR)continue;
    const child = `${uri.replace(/\/$/, '')}/${name}`;
    let info;
    try {
      info = await FileSystem.getInfoAsync(child);
    } catch (_) {
      continue;
    }
    if (!info?.exists) continue;

    if (info.isDirectory) {
      const childCutoff=uri===FileSystem.cacheDirectory&&name===VISIBLE_MAP_DIR?Date.now()-30*24*60*60*1000:cutoff;
      await cleanDirectory(child, childCutoff);
      let children = [];
      try { children = await FileSystem.readDirectoryAsync(child); } catch (_) { children = ['_keep_']; }
      if (children.length === 0) await safeDelete(child);
      continue;
    }

    // expo-file-system/legacy معمولاً modificationTime را برحسب ثانیه برمی‌گرداند.
    // آن را به میلی‌ثانیه تبدیل می‌کنیم تا مقایسه با Date.now() صحیح باشد.
    let modified = Number(info.modificationTime || info.modificationTimeMs || 0);
    if (modified > 0 && modified < 100000000000) modified *= 1000;
    if (modified > 0 && modified < cutoff) await safeDelete(child);
  }
};

export async function purgeExpiredAppCache() {
  const root = FileSystem.cacheDirectory;
  if (!root) return;
  const cutoff = Date.now() - APP_CACHE_RETENTION_MS;
  await cleanDirectory(root, cutoff);
}

export function startAppCacheRetention() {
  let stopped = false;
  const run = () => {
    if (stopped) return;
    purgeExpiredAppCache().catch(() => {});
  };
  run();
  // پاکسازی زمان‌بندی‌شده دقیقاً هر ۲۴ ساعت؛ در شروع برنامه نیز یک‌بار اجرا می‌شود.
  const timer = setInterval(run, APP_CACHE_RETENTION_MS);
  return () => {
    stopped = true;
    clearInterval(timer);
  };
}
