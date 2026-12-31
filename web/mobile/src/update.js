import * as Application from 'expo-application';
import { request } from './api';

const TRUSTED_UPDATE_HOSTS = new Set(['khat-yar.ir']);
const TRUSTED_GITHUB_RELEASE_HOST = 'github.com';
const TRUSTED_GITHUB_ASSET_HOST = 'release-assets.githubusercontent.com';

export function validateUpdateUrl(value, sha256 = '') {
  try {
    const u = new URL(String(value));
    const host = u.hostname.toLowerCase();
    if (u.protocol !== 'https:' || (u.port && u.port !== '443') || u.username || u.password) return false;
    const retiredHost = host === 'yousefipour.ir' || host.endsWith('.yousefipour.ir');
    const ipLiteral = /^(?:\\d{1,3}\\.){3}\\d{1,3}$/.test(host) || (host.startsWith('[') && host.endsWith(']'));
    if (retiredHost || ipLiteral) return false;
    if (TRUSTED_UPDATE_HOSTS.has(host) || host === TRUSTED_GITHUB_ASSET_HOST) return true;
    const pinned = /^[a-f0-9]{64}$/i.test(String(sha256 || '').trim());
    if (host === TRUSTED_GITHUB_RELEASE_HOST) {
      return /^\\/ali-yousefipour\\/(?:khatyar|khatyar-releases)\\/releases\\/(?:latest\\/download|download\\/v\\d+\\.\\d+\\.\\d+)\\/[^/]+\\.apk$/i.test(u.pathname) || pinned;
    }
    return pinned;
  } catch (_) {
    return false;
  }
}


// نسخهٔ فعلی نصب‌شدهٔ اپ (از app.config.js → version)
export function currentVersion() {
  return Application.nativeApplicationVersion || '0.0.0';
}

// مقایسهٔ نسخه‌های نیم‌ه‌ای (مثل 1.2.0)
function cmp(a, b) {
  const pa = String(a).split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b).split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d !== 0) return d > 0 ? 1 : -1;
  }
  return 0;
}

// بررسی نسخه با سرور. خروجی: { required, latest, url, current }
export async function checkVersion() {
  const current = currentVersion();
  try {
    const d = await request('/app/version', { auth: false, noStore: true });
    const latest = d.latest_version || current;
    const min = d.min_version || '0.0.0';
    const url = d.apk_url || '';
    const apkSha256 = d.apk_sha256 || d.sha256 || '';
    const validUrl = !url || validateUpdateUrl(url, apkSha256);
    // اگر نسخهٔ فعلی از حداقلِ مجاز پایین‌تر باشد، به‌روزرسانی اجباری است
    const required = cmp(current, min) < 0;
    const hasUpdate = cmp(latest, current) > 0;
    return { required, hasUpdate, latest, min, url: validUrl ? url : '', apkSha256: validUrl ? apkSha256 : '', invalidUrl: !!url && !validUrl, current };
  } catch (e) {
    // در صورت خطا/آفلاین، مانع ورود نمی‌شویم
    return { required: false, hasUpdate: false, latest: current, url: '', current };
  }
}
