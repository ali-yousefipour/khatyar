import React, { useEffect, useRef, useState } from 'react';
import { AppState, View, Text, StyleSheet } from 'react-native';
import * as Network from 'expo-network';
import { pending, subscribeOfflineQueueChanges } from './offline';
import { flushQueuedRequests, getConnectionObservation, subscribeConnectionObservation } from './api';
import { connectivityState, mayAttemptNetwork } from './networkRecovery';
import { faNum } from './num';
import { C, FONT } from './theme';

export default function OfflineBanner() {
  const [connection, setConnection] = useState('online');
  const [queued, setQueued] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const lastAttempt = useRef(0);

  useEffect(() => {
    let alive = true, busy = false, syncTimer, net = null, queueRevision = 0;
    const refreshConnection = () => { if (alive) setConnection(connectivityState(net, getConnectionObservation())); };
    const unsubscribeConnection = subscribeConnectionObservation(refreshConnection);
    const unsubscribeQueue = subscribeOfflineQueueChanges(items => {
      if (!alive) return;
      queueRevision++;
      setQueued(items.length);
      refreshConnection();
    });
    const tick = async () => {
      if (!alive || busy || ['background','inactive'].includes(AppState.currentState)) return;
      busy = true;
      try {
        net = await Network.getNetworkStateAsync().catch(() => null);
        if (!alive) return;
        refreshConnection();
        const revision = queueRevision;
        const before = (await pending()).length;
        if (!alive) return;
        if (revision === queueRevision) setQueued(before);
        // A reachability hint is not a definitive failure to reach our API.
        // Replay is bounded centrally; a failed write keeps its original UUID.
        if (mayAttemptNetwork(net) && before > 0 && Date.now() - lastAttempt.current >= 60000) {
          lastAttempt.current = Date.now();
          syncTimer = setTimeout(() => { if (alive) setSyncing(true); }, 1500);
          try { await flushQueuedRequests(); } catch (_) {}
          finally { clearTimeout(syncTimer); if (alive) setSyncing(false); }
        }
        if (alive) {
          const revision = queueRevision;
          const count = (await pending()).length;
          if (alive && revision === queueRevision) setQueued(count);
          refreshConnection();
        }
      } catch (_) {} finally { busy = false; }
    };
    tick();
    const id = setInterval(tick, 30000);
    const app = AppState.addEventListener('change', s => { if (s === 'active') tick(); });
    let network; try { network = Network.addNetworkStateListener(state => { net = state; refreshConnection(); tick(); }); } catch (_) {}
    return () => { alive = false; unsubscribeConnection(); unsubscribeQueue(); clearInterval(id); clearTimeout(syncTimer); app.remove(); network?.remove(); };
  }, []);

  if (connection === 'online' && !syncing) return null;
  const suffix = queued > 0 ? `؛ ${faNum(queued)} مورد در صف ارسال است` : '';
  const message = connection === 'offline' ? 'اتصال شبکه قطع است'
    : connection === 'server' ? 'ارتباط با سرور موقتاً مختل است'
    : connection === 'uncertain' ? 'در حال بررسی ارتباط با سرور'
    : 'در حال همگام‌سازی…';
  return (
    <View style={[s.bar, connection === 'offline' ? s.off : s.sync]}>
      <Text accessibilityLiveRegion="polite" style={s.txt}>{message}{suffix}</Text>
    </View>
  );
}
const s = StyleSheet.create({
  bar: { padding: 6, alignItems: 'center' },
  off: { backgroundColor: C.danger },
  sync: { backgroundColor: C.taxi },
  txt: { color: '#fff', fontFamily: FONT.bold, fontSize: 12 },
});
