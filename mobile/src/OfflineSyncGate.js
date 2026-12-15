import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { flushQueuedRequests } from './api';

const FLUSH_INTERVAL_MS = 60 * 1000;
const FLUSH_START_JITTER_MS = 15 * 1000;

export default function OfflineSyncGate() {
  const runningRef = useRef(false);
  const timerRef = useRef(null);
  const flushNow = async () => {
    if (runningRef.current) return;
    runningRef.current = true;
    try { await flushQueuedRequests(); } catch (_) {}
    finally { runningRef.current = false; }
  };

  useEffect(() => {
    const scheduleFlush = () => {
      if (timerRef.current) return;
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        flushNow();
      }, Math.floor(Math.random() * FLUSH_START_JITTER_MS));
    };
    scheduleFlush();
    const unsubscribe = NetInfo.addEventListener(state => {
      // The Android Internet probe may fail while the application API is reachable.
      if (state?.isConnected === true) scheduleFlush();
    });
    const appSub = AppState.addEventListener('change', state => {
      if (state === 'active') scheduleFlush();
    });
    const timer = setInterval(scheduleFlush, FLUSH_INTERVAL_MS);
    return () => {
      try { unsubscribe(); } catch (_) {}
      try { appSub.remove(); } catch (_) {}
      clearInterval(timer);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = null;
    };
  }, []);

  return null;
}
