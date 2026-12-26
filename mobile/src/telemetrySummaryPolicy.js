export const DEFAULT_ENABLED_TYPES=['app','vpn','gps','network','session'];

const SUMMARY_CATEGORIES={
  app_foreground_seconds:'app',app_background_seconds:'app',
  session_active_seconds:'session',session_idle_seconds:'session',
  vpn_on_seconds:'vpn',vpn_transitions:'vpn',
  gps_on_seconds:'gps',gps_transitions:'gps',
  network_online_seconds:'network',network_transitions:'network',wifi_seconds:'network',cellular_seconds:'network',
  network_3g_seconds:'network',network_4g_seconds:'network',network_5g_seconds:'network',
};

export function categoryForKind(kind){if(kind==='app_active')return 'app';if(kind==='session')return 'session';if(kind==='vpn')return 'vpn';if(kind==='gps')return 'gps';if(kind==='internet'||kind?.startsWith('network_'))return 'network';return null;}
export function enabledTypes(config){
  const value=config?.['telemetry.enabled_types'];
  if(value===undefined)return [...DEFAULT_ENABLED_TYPES];
  if(!Array.isArray(value)||!value.every(type=>DEFAULT_ENABLED_TYPES.includes(type)))return [];
  return DEFAULT_ENABLED_TYPES.filter(type=>value.includes(type));
}
export function kindEnabled(kind,types){const category=categoryForKind(kind);return category!==null&&types.includes(category);}

export function filterSummaryPayload(payload,types){
  const enabled=DEFAULT_ENABLED_TYPES.filter(type=>types.includes(type));
  const keepKind=kind=>kindEnabled(kind,enabled);
  const intervals=Array.isArray(payload?.intervals)?payload.intervals.filter(item=>item&&keepKind(item.kind)):[];
  const durations=payload?.durations_seconds&&typeof payload.durations_seconds==='object'?payload.durations_seconds:{};
  const transitions=payload?.transitions&&typeof payload.transitions==='object'?payload.transitions:{};
  const summary=payload?.summary&&typeof payload.summary==='object'?payload.summary:{};
  return {
    ...payload,
    enabled_types:enabled,
    intervals,
    durations_seconds:Object.fromEntries(Object.entries(durations).filter(([kind])=>keepKind(kind))),
    transitions:Object.fromEntries(Object.entries(transitions).filter(([kind])=>keepKind(kind))),
    summary:Object.fromEntries(Object.entries(SUMMARY_CATEGORIES).map(([field,type])=>[
      field,enabled.includes(type)&&Number.isSafeInteger(summary[field])&&summary[field]>=0?summary[field]:0,
    ])),
  };
}
