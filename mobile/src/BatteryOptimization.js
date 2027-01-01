import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Battery from 'expo-battery';
import * as IntentLauncher from 'expo-intent-launcher';

const APP_PACKAGE = 'ir.mashhad.taxicontrol';

async function isOptimizationDisabled() {
  if (Platform.OS !== 'android') return true;
  return !(await Battery.isBatteryOptimizationEnabledAsync());
}

export default function BatteryOptimizationGate({ children }) {
  const [allowed, setAllowed] = useState(Platform.OS !== 'android');
  const [checking, setChecking] = useState(Platform.OS === 'android');
  const [opening, setOpening] = useState(false);

  const check = useCallback(async () => {
    if (Platform.OS !== 'android') return;
    setChecking(true);
    try { setAllowed(await isOptimizationDisabled()); }
    catch (_) { setAllowed(false); }
    finally { setChecking(false); }
  }, []);

  useEffect(() => {
    check();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') check();
    });
    return () => subscription.remove();
  }, [check]);

  const openSettings = useCallback(async () => {
    if (opening) return;
    setOpening(true);
    try {
      await IntentLauncher.startActivityAsync(
        'android.settings.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
        { data: `package:${APP_PACKAGE}` }
      );
    } catch (_) {
      try {
        await IntentLauncher.startActivityAsync(
          'android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS'
        );
      } catch (_) {
        try {
          await IntentLauncher.startActivityAsync(
            'android.settings.APPLICATION_DETAILS_SETTINGS',
            { data: `package:${APP_PACKAGE}` }
          );
        } catch (_) {}
      }
    } finally {
      setOpening(false);
      await check();
    }
  }, [check, opening]);

  if (allowed) return children;
  return (
    <View style={styles.root}>
      <Text style={styles.title}>برای استفاده از خطیار، بهینه‌سازی باتری را خاموش کنید</Text>
      <Text style={styles.body}>
        Android و بعضی گوشی‌ها هنگام خاموش بودن صفحه، اجرای پس‌زمینه و ارسال اطلاعات را محدود می‌کنند.
        از تنظیمات بازشده، محدودیت باتری خطیار را بردارید؛ سپس خطیار وضعیت را دوباره بررسی می‌کند.
      </Text>
      <Pressable
        accessibilityRole="button"
        disabled={checking || opening}
        onPress={openSettings}
        style={({ pressed }) => [styles.button, pressed && styles.pressed, (checking || opening) && styles.disabled]}
      >
        <Text style={styles.buttonText}>{opening ? 'در حال باز کردن تنظیمات…' : 'باز کردن تنظیمات باتری'}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" disabled={checking} onPress={check} style={styles.retry}>
        <Text style={styles.retryText}>{checking ? 'در حال بررسی…' : 'بررسی دوباره'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f5faf8', alignItems: 'center', justifyContent: 'center', padding: 28 },
  title: { color: '#073d35', fontSize: 19, fontWeight: '700', textAlign: 'center', lineHeight: 30 },
  body: { color: '#405550', fontSize: 14, textAlign: 'center', lineHeight: 25, marginTop: 18 },
  button: { minHeight: 50, minWidth: 220, marginTop: 26, paddingHorizontal: 20, borderRadius: 12, backgroundColor: '#0d7a5f', alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.78 },
  disabled: { opacity: 0.55 },
  buttonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  retry: { minHeight: 44, marginTop: 8, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  retryText: { color: '#0d7a5f', fontSize: 14, fontWeight: '600' },
});
