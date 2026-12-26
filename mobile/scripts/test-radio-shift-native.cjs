const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const plugin=read('mobile/plugins/khatyar-radio-native/KhatyarRadioService.java');
const android=read('mobile/android/app/src/main/java/ir/mashhad/taxicontrol/radio/KhatyarRadioService.java');
const nativeModule=read('mobile/plugins/khatyar-radio-native/KhatyarRadioModule.java');
const context=read('mobile/src/radio/RadioContext.js');
const auth=read('mobile/src/auth.js');
const php=read('php/lib/RadioShiftGate.php');
const v2=read('php/app/radio-api-v2.php');
const legacy=read('php/app/radio-api.php');
for(const [name,source] of [['Expo native service',plugin],['checked-in Android service',android]]){
  for(const snippet of ['private volatile boolean accessDenied = true','revokeRadioAccess()','pendingAudioUrls.clear()','releasePlayer();','__RADIO_FORBIDDEN__','code == 403','radioAuthorized()','FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK','PowerManager.PARTIAL_WAKE_LOCK','acquireAudioFocus()','releaseAudioFocus()','START_STICKY','isAppInForeground()','registerNetworkCallback()','registerDefaultNetworkCallback(networkCallback)','unregisterNetworkCallback(networkCallback)','networkAvailable','default network lost; pausing native radio poll','native radio poll failed; retry scheduled','if (!networkCallbackRegistered) handler.postDelayed(this, offlineRetryDelay())','offlineRetryDelay(){backoff();','background token renewal succeeded; session guard accepted','radio audio received; enqueueing playback','radio audio playback started','radio audio playback failed']){
    // Check whitespace-insensitively; both native variants must fail closed.
    const normalized=s=>s.replace(/\s+/g,'');
    assert.ok(normalized(source).includes(normalized(snippet)),name+' is missing '+snippet);
  }
  assert.match(source,/if\s*\(!radioAuthorized\(\).*?getPrefs\(\)\.getLong\("channelId"/s, name+' PTT must be gated');
  assert.match(source,/if\s*\(!radioAuthorized\(\)\s*\|\|\s*player\s*!=\s*null\s*\|\|\s*pendingAudioUrls\.isEmpty\(\)\)/,name+' queue must be gated');
}
assert.ok(context.includes('powerOffLocal();setLoadError'),'React Native must stop polling and playback on shift denial');
assert.ok(context.includes("event?.source==='attendance_revoked'"),'Native revocation must switch off JS radio');
for(const source of [plugin,android])assert.ok(source.includes('handler.post(this::stopSelf)'),'Native polling must stop on revocation');
assert.match(php,/ORDER BY check_in DESC,id DESC LIMIT 1/,'Latest attendance wins');
assert.match(php,/empty\(\$row\['check_out'\]\)/,'Checked-out session must not qualify');
assert.ok(v2.includes('kh_radio_shift_require($u);'),'V2 must enforce radio shift');
assert.ok(v2.includes('?radio_audio_signed_user():au();'),'Signed audio must resolve scoped user before dispatch');
assert.ok(v2.includes("if($op==='audio'&&$method==='GET'){kh_radio_shift_require($u);"),'Signed audio must re-check shift');
assert.ok(v2.includes("s.device_type=? AND s.device_id=?"),'Signed audio must be bound to the issuing device session');
assert.ok(v2.includes("s.revoked_at IS NULL"),'Signed audio must reject revoked sessions');
assert.ok(v2.includes("$u['__radio_dt']=$dt;$u['__radio_device_id']=$deviceId;")||v2.includes("radio_audio_url($id,(int)$u['id'],$u)"),'Audio URL generation must carry authenticated device context');
assert.ok(legacy.includes("require __DIR__ . '/radio-api-v2.php'"),'Legacy endpoint must delegate to the secured API');
assert.doesNotMatch(legacy,/radio_user\(|radio_error\(|SELECT .*radio_channels/i,'Legacy endpoint must not retain a second authorization implementation');
for(const source of [plugin,android]){assert.ok(source.includes('POLL_MIN_MS = 30000L'),'Native poll policy must include POLL_MIN_MS = 30000L');}
for(const source of [plugin,android]){assert.ok(source.includes('DOZE_POLL_MS = 120000L'),'Native poll policy must include DOZE_POLL_MS = 120000L');}
for(const source of [plugin,android]){assert.ok(source.includes('POLL_TRIGGER_DEBOUNCE_MS = 5000L'),'Native poll policy must include POLL_TRIGGER_DEBOUNCE_MS = 5000L');}
for(const source of [plugin,android]){assert.ok(source.includes('requestImmediatePoll("network_available")'),'Native poll policy must include requestImmediatePoll("network_available")');}
for(const source of [plugin,android]){assert.ok(source.includes('PowerManager.ACTION_DEVICE_IDLE_MODE_CHANGED'),'Native poll policy must include PowerManager.ACTION_DEVICE_IDLE_MODE_CHANGED');}
for(const source of [plugin,android]){assert.ok(source.includes('Intent.ACTION_SCREEN_OFF'),'Native poll policy must reschedule at 120 seconds immediately on screen-off');}
for(const source of [plugin,android]){assert.ok(source.includes('expectedSession')&&source.includes('expectedUser')&&source.includes('expectedRefresh.equals(prefs.getString("refreshToken",""))'),'Native token rotation must reject stale session/account responses');}
for(const source of [plugin,android]){assert.ok(source.includes('refreshAccessToken()'),'Native service must renew expired access tokens without JavaScript');assert.ok(source.includes('/session/renew'),'Native service must use the canonical session renewal endpoint');assert.ok(source.includes('refreshToken'),'Native service must persist the rotated refresh token');}
for(const source of [plugin,android])assert.doesNotMatch(source,/putLong\("sessionStartedAt", serviceStartedAt\)\.putBoolean\("initialized", false\)/,'Service restart must preserve the unread radio cursor');
assert.ok(nativeModule.includes('putBoolean("initialized",false).putLong("sessionVersion"'),'Account/channel changes must still reset the native radio cursor');
assert.ok(plugin.includes('lastId = getPrefs().getLong("lastId", 0L);'),'Native service must restore the persisted unread radio cursor');
assert.ok(nativeModule.includes('getStoredTokens'),'Native module must expose rotated credentials to app startup');
assert.ok(context.includes('khatyarRadioTokenRefreshed'),'Native token rotation must update the React Native session');
assert.ok(auth.includes('restoreNativeRadioTokens()'),'App startup must recover a newer token rotated while JS was suspended');
assert.equal(plugin,android,'Native plugin and checked-in Android source must remain byte-identical');
assert.ok(plugin.includes('Math.random()*(max-min+1L)')&&plugin.includes('configMs("radio.poll_interval_min_sec",POLL_MIN_MS)')&&plugin.includes('configMs("radio.poll_interval_max_sec",POLL_MAX_MS)'),'Every poll schedule must use fresh jitter inside configured bounds');
assert.ok(plugin.includes('!pm.isInteractive()||(Build.VERSION.SDK_INT>=23&&pm.isDeviceIdleMode())'),'Polling must defer while screen-off or in Doze');
assert.ok(plugin.includes('Math.min(configMs("radio.poll_backoff_max_sec",POLL_BACKOFF_MAX_MS),configMs("radio.poll_interval_min_sec",POLL_MIN_MS)*(1L<<(failures-1)))'),'Poll failures must use configurable exponential backoff capped at five minutes by default');
console.log('PASS radio shift gate: native poll jitter, Doze deferral, event debounce, exponential backoff, session race guard and byte-identical mirrors');
