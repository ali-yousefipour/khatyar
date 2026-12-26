import { AppRegistry, Platform } from 'react-native';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Notifications from 'expo-notifications';
import { sendLocationSample } from './location';
import { runGpsWorkWatchdog } from './gpsWorkWatchdog';
import {runInternetWorkWatchdog} from './internetWorkWatchdog';


export async function headlessLocationRun() {
  try {
    // نگهبان GPS کارکرد مستقل از منطق ارسال لوکیشن است؛
    // فقط هر ۳۰ دقیقه یک بار وضعیت GPS را بررسی می‌کند و هیچ موقعیت جدیدی ارسال نمی‌کند.
    await runGpsWorkWatchdog({source:'location_task_watchdog'});
    await runInternetWorkWatchdog({source:'headless_location_task'});
    await sendLocationSample();
  } catch (_) {}
}

AppRegistry.registerHeadlessTask('KhatyarHeadlessLocation', () => headlessLocationRun);

export async function prepareAndroidBackgroundRuntime() {
  if (Platform.OS !== 'android') return;
  try { await Notifications.requestPermissionsAsync(); } catch (_) {}
}

export async function openBatteryOptimizationSettings() {
  if (Platform.OS !== 'android') return false;
  try {
    await IntentLauncher.startActivityAsync('android.settings.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS', { data: 'package:ir.mashhad.taxicontrol' });
    return true;
  } catch (_) {
    try { await IntentLauncher.startActivityAsync('android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS'); return true; } catch (_) { return false; }
  }
}
