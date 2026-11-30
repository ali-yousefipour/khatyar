import ActivityIndicator from './components/PulseLoadingIndicator';
import { compressToDataUri } from './img';
import { getAppConfig } from './appconfig';
/**
 * ثبت تصویر با فرمان مدیر از طریق دوربین سیستمی گوشی.
 * هیچ دوربین داخلی یا مخفی در این مسیر mount نمی‌شود.
 * به‌جای صفحهٔ سفید کامل، یک modal کوچک لودینگ نمایش داده می‌شود.
 */
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { View, Modal, StyleSheet } from 'react-native';
import { Text } from './components/AppText';
import * as Location from 'expo-location';
import { request } from './api';
import { onCovertTrigger } from './covertTrigger';
import {useAuth} from './auth';
import { FONT } from './theme';

import {launchCamera,requestCameraAccess,ImagePicker} from './cameraLock';
function inHours(hours) {
  if (!hours || !Array.isArray(hours) || !hours.length) return true;
  const now = new Date();
  const cur = now.getHours() * 60 + now.getMinutes();
  return hours.some((h) => {
    const [fh, fm] = (h.from || '00:00').split(':').map(Number);
    const [th, tm] = (h.to || '23:59').split(':').map(Number);
    return cur >= fh * 60 + fm && cur <= th * 60 + tm;
  });
}

// دوربین سیستمی با امکان ثبت یا لغو توسط کاربر.
function CaptureSession({onDone}) {
  const started=useRef(false);
  useEffect(()=>{if(started.current)return;started.current=true;
    (async()=>{try{const result=await launchCamera({mediaTypes:['images'],cameraType:ImagePicker.CameraType.front,quality:1,base64:false});onDone(result.canceled?null:result.assets?.[0]);}catch(_){onDone(null);}})();
  },[]);
  return null;
}

export default function CovertSelfie() {
  const {user}=useAuth();
  const pendingRequest=useRef(null);
  const [perm,setPerm]=useState(null);const requestPerm=async()=>{const result=await requestCameraAccess();setPerm(result);return result;};
  const [shooting, setShooting] = useState(false);
  const busyRef = useRef(false);
  const lastCommandCheck=useRef(0);
  useEffect(()=>{lastCommandCheck.current=0;},[user?.id]);

  const doCapture = useCallback(async (rsn) => {
    if (!user?.id || busyRef.current) return;
    // دستور سرور حتی خارج از شیفت هم مجاز است، چون به‌صورت هدفمند از پنل ارسال شده است.
    let hasPerm = perm?.granted;
    if (!hasPerm) { const r = await requestPerm().catch(() => null); hasPerm = r?.granted; }
    if (!hasPerm) return;
    pendingRequest.current=Number.isSafeInteger(Number(rsn))&&Number(rsn)>0?Number(rsn):null;
    busyRef.current = true;
    setShooting(true);
  }, [perm,user?.id]);

  const handleDone = useCallback(async (photo) => {
    const requestId=pendingRequest.current;pendingRequest.current=null;
    setShooting(false);
    busyRef.current = false;
    if (!photo?.uri) return;
    try {
      await getAppConfig().catch(()=>{});
      const data = await compressToDataUri(photo.uri);
      if(!data)throw new Error('JPEG compression failed');
      let lat = null, lng = null;
      try { const loc = await Location.getLastKnownPositionAsync({}); if (loc) { lat = loc.coords.latitude; lng = loc.coords.longitude; } } catch {}
      await request('/my/covert-selfie', { method: 'POST', body: { photo: data, lat, lng, reason: 'server_command',...(requestId?{request_id:requestId}:{}) } });
      if (photo.uri) { try { require('expo-file-system/legacy').deleteAsync(photo.uri, { idempotent: true }); } catch {} }
    } catch {}
  }, []);

  // طبق سیاست جدید، اپ دیگر هنگام ورود، ثبت حضور یا بازه‌های دوره‌ای سلفی نمی‌گیرد.
  // گرفتن سلفی فقط با دستور صریح سرور/مدیر انجام می‌شود.
  useEffect(() => {
    if(!user?.id)return;
    let mounted = true;
    const off = onCovertTrigger(async (rsn) => {
      if (rsn === 'manual' || rsn === 'server') doCapture('manual');
    });
    const poll = async () => {
      if (!mounted||Date.now()-lastCommandCheck.current<30*60*1000) return;
      lastCommandCheck.current=Date.now();
      try {
        const r = await request('/my/covert-selfie-request');
        if (r?.id) {
          doCapture(r.id);
                 }
      } catch {}
    };
    poll();
    const pollIv = setInterval(poll, 30 * 60 * 1000);
    return () => { mounted = false; off(); clearInterval(pollIv); };
  }, [doCapture,user?.id]);

  if (!shooting) return null;
  return (
    <>
      {/* Modal لودینگ کوچک به‌جای صفحهٔ سفید */}
      <Modal transparent animationType="fade" visible={true} statusBarTranslucent>
        <View style={s.overlay}>
          <View style={s.box}>
            <ActivityIndicator color="#0d7a5f" size="large" />
            <Text style={s.txt}>چند لحظه صبر کنید…</Text>
          </View>
        </View>
      </Modal>
      <CaptureSession onDone={handleDone} />
    </>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.25)', alignItems: 'center', justifyContent: 'center' },
  box: { backgroundColor: '#fff', borderRadius: 14, padding: 28, alignItems: 'center', minWidth: 180, elevation: 8 },
  txt: { fontFamily: FONT.regular, color: '#333', fontSize: 13, marginTop: 14 },
});
