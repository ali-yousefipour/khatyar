import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, TouchableOpacity } from './AppText';
import Image from './CachedImage';
import { imageSource } from '../api';
import { C, FONT } from '../theme';
import { MaterialCommunityIcons } from '@expo/vector-icons';

// A failed Image load alone cannot distinguish a removed file from an offline device.
export function isRemovedMediaStatus(status) {
  return status === 404 || status === 410;
}

export default function HistoricalMediaImage({ uri, style, resizeMode = 'cover', onPress, accessibilityLabel }) {
  const [failed, setFailed] = useState(false);
  const [status, setStatus] = useState(0);
  const removed = isRemovedMediaStatus(status);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => { setFailed(false); setStatus(0); setAttempt(0); }, [uri]);
  const retry = () => { setFailed(false); setStatus(0); setAttempt(x => x + 1); };
  return <View style={[styles.frame, style]}>
    {!failed ? <TouchableOpacity disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel} onPress={onPress} style={styles.fill}>
      <Image key={`${uri}-${attempt}`} source={imageSource(uri)} resizeMode={resizeMode}
        forceMediaReload={attempt>0} onError={event => {setStatus(Number(event?.nativeEvent?.status)||0);setFailed(true);}} style={styles.fill} />
    </TouchableOpacity> : <View style={styles.fallback}>
      <MaterialCommunityIcons name={removed ? 'image-remove-outline' : 'image-off-outline'} size={30} color={C.muted} />
      <Text style={styles.message}>{removed ? 'فایل تصویر در سرور در دسترس نیست' : status===401?'نشست تصویر معتبر نیست':status===403?'دسترسی به تصویر مجاز نیست':status===415?'فرمت تصویر معتبر نیست':'بارگذاری تصویر ممکن نشد'}</Text>
      {!removed && <TouchableOpacity accessibilityRole="button" accessibilityLabel="تلاش دوباره برای دریافت تصویر"
        onPress={retry} style={styles.retry}><Text style={styles.retryText}>تلاش دوباره</Text></TouchableOpacity>}
    </View>}
  </View>;
}

const styles = StyleSheet.create({
  frame: { width: '100%', overflow: 'hidden', borderRadius: 12, backgroundColor: '#f3f6f7' },
  fill: { width: '100%', height: '100%' },
  fallback: { flex: 1, minHeight: 140, alignItems: 'center', justifyContent: 'center', padding: 16, gap: 8 },
  message: { color: C.muted, fontFamily: FONT.regular, fontSize: 13, lineHeight: 22, textAlign: 'center' },
  retry: { minHeight: 48, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 10, borderWidth: 1, borderColor: C.brand },
  retryText: { fontFamily: FONT.bold, color: C.brand, fontSize: 13 },
});
