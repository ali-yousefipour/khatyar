import React, { useEffect, useRef, useState } from 'react';
import { AppState, View, StyleSheet } from 'react-native';
import { Text } from './components/AppText';
import * as Network from 'expo-network';
import { pending, subscribeOfflineQueueChanges } from './offline';
import { flushQueuedRequests, getConnectionObservation, subscribeConnectionObservation } from './api';
import { connectivityState, mayAttemptNetwork } from './networkRecovery';
import { faNum } from './num';
import { useAuth } from './auth';
import { userQueueItems, isBackgroundQueueItem } from './queuePresentation';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { C, FONT } from './theme';

export default function OfflineBanner() {
  const { user } = useAuth();
  const [backgroundCount,setBackgroundCount]=useState(0);
  const showQueue = items => {setQueued(userQueueItems(items,user?.id).length);setBackgroundCount(items.filter(x=>Number(x.owner_user_id)===Number(user?.id)&&isBackgroundQueueItem(x)).length);};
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
      showQueue(items);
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
        const beforeItems = await pending();
        const before = beforeItems.length;
        if (!alive) return;
        if (revision === queueRevision) showQueue(beforeItems);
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
          const remaining = await pending();
          if (alive && revision === queueRevision) showQueue(remaining);
          refreshConnection();
        }
      } catch (_) {} finally { busy = false; }
    };
    tick();
    const id = setInterval(tick, 30000);
    const app = AppState.addEventListener('change', s => { if (s === 'active') tick(); });
    let network; try { network = Network.addNetworkStateListener(state => { net = state; refreshConnection(); tick(); }); } catch (_) {}
    return () => { alive = false; unsubscribeConnection(); unsubscribeQueue(); clearInterval(id); clearTimeout(syncTimer); app.remove(); network?.remove(); };
  }, [user?.id]);

  if (connection === 'online' && !syncing) return null;
  const suffix = queued > 0 ? `؛ ${faNum(queued)} مورد در صف ارسال است` : backgroundCount > 0 ? '؛ اطلاعات موقعیت جداگانه همگام می‌شود' : '';
  const message = connection === 'offline' ? 'اتصال شبکه قطع است'
    : connection === 'server' ? 'ارتباط با سرور موقتاً مختل است'
    : connection === 'uncertain' ? 'در حال بررسی ارتباط با سرور'
    : 'در حال همگام‌سازی…';
  return (
    <View style={[s.bar, connection === 'offline' ? s.off : s.sync]}>
      <MaterialCommunityIcons accessible={false} name={connection==='offline'?'wifi-off':'cloud-sync-outline'} size={20} color={connection==='offline'?'#fff':C.taxiInk}/><Text accessibilityLiveRegion="polite" style={[s.txt,{color:connection==='offline'?'#fff':C.taxiInk}]}>{message}{suffix}</Text>
    </View>
  );
}
const s = StyleSheet.create({
  bar: { padding: 8, flexDirection:'row-reverse', gap:8, alignItems: 'center' },
  off: { backgroundColor: C.danger },
  sync: { backgroundColor: C.taxi },
  txt: { color: '#fff', fontFamily: FONT.bold, fontSize: 13, flexShrink:1, textAlign:'right' },
});
