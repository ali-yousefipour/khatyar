import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Image from './CachedImage';
import { Text, TouchableOpacity } from './AppText';
import { imageSource } from '../api';
import { C, FONT } from '../theme';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function ReportImageThumbnail({ item, onPress, style }) {
  const [useOriginal, setUseOriginal] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt,setAttempt]=useState(0);
  useEffect(() => { setUseOriginal(false); setFailed(false); setAttempt(0); }, [item.uri, item.thumbnailUri]);
  const active = useOriginal ? item.uri : (item.thumbnailUri || item.uri);
  const onError = () => {
    if (!useOriginal && active !== item.uri) setUseOriginal(true);
    else setFailed(true);
  };
  return <TouchableOpacity accessibilityRole="button" accessibilityLabel={`نمایش کامل ${item.label || 'تصویر پیوست گزارش'}`}
    onPress={onPress} style={[styles.touch, style]}>
    {!failed ? <Image key={active+':'+attempt} source={imageSource(active)} forceMediaReload={attempt>0} onError={onError} resizeMode="cover" style={styles.image} />
      : <View style={styles.error}><MaterialCommunityIcons name="image-off-outline" size={26} color={C.muted}/><Text style={styles.errorText}>بارگذاری تصویر ممکن نشد</Text><Text style={styles.errorText}>لمس برای نمایش کامل و تلاش مجدد</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel="تلاش مجدد برای دریافت پیوست" onPress={event=>{event?.stopPropagation?.();setUseOriginal(true);setFailed(false);setAttempt(n=>n+1);}} style={styles.retry}><Text style={styles.errorText}>تلاش مجدد</Text></TouchableOpacity></View>}
  </TouchableOpacity>;
}
const styles = StyleSheet.create({
  touch: { overflow:'hidden',borderRadius:12,backgroundColor:'#edf2f5',minHeight:104 },
  image: { width:'100%',height:'100%' },
  error: { flex:1,alignItems:'center',justifyContent:'center',padding:12,gap:5 },
  errorText: { fontFamily:FONT.regular,color:C.muted,fontSize:12,textAlign:'center' },
  retry: {minHeight:36,justifyContent:'center',paddingHorizontal:8,borderWidth:1,borderColor:C.line,borderRadius:8},
});
