import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';

const extra = Constants.expoConfig?.extra || {};
const BUILD_DEFAULT = extra.defaultApiBase || 'https://khat-yar.ir/api';
export const FEATURES = {
  ocr: extra.enableOcr !== false,
  bgTracking: extra.enableBgTracking !== false,
};

let _base = BUILD_DEFAULT;

// آدرس ذخیره‌شده (تنظیم‌شده توسط کاربر) اولویت دارد، سپس مقدار build
export async function loadApiBase() {
  _base = BUILD_DEFAULT;
  await SecureStore.deleteItemAsync('api_base').catch(() => {});
  return _base;
}
export async function setApiBase(url) {
  const candidate = String(url || '').replace(/\/$/, '');
  if (candidate !== BUILD_DEFAULT) throw new Error('نشانی سرور در این نسخه ثابت است.');
  _base = BUILD_DEFAULT;
}
export async function isServerConfigured() {
  const saved = await SecureStore.getItemAsync('api_base');
  return !!saved || !!BUILD_DEFAULT;
}
export const apiBase = () => _base;
