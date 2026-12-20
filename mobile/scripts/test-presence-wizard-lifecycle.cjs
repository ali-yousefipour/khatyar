'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const src=file=>fs.readFileSync(path.join(__dirname,'../src',file),'utf8');
const gate=src('PresenceGate.js');
const wizard=src('PresenceCheckWizard.js');
const alarm=src('presenceAlarm.js');
const camera=src('cameraSession.js');
const notify=src('notify.js');
const selfie=src('PersonalPhotoCapture.js');
const rear=src('VehiclesPhotoCapture.js');
const native=fs.readFileSync(path.join(__dirname,'../plugins/khatyar-radio-native/PresenceAlarmService.java'),'utf8');
const patch=src('../plugins/withPresenceNotificationAlarm.js');

assert.match(gate,/startPresenceAlarm\(due\.deadlineMs\)/,'start repeats from active challenge deadline, not navigation');
assert.match(gate,/wizardReadyRef\.current=true;\s*stopPresenceAlarm\(\{dismissNotifications:true\}\)/,'only ready handshake ends native alarm');
assert.doesNotMatch(gate,/getCurrentRoute\?\.\(\)\?\.name==='PresenceCheckWizard'\)\{stopPresenceAlarm/,'navigation route alone cannot silence native alarm');
assert.match(gate,/deadlineMs:Number\(due\.deadlineMs\)\|\|presenceDeadline/,'reopen retains original deadline');
assert.match(gate,/if\(due&&alarmOn&&!wizardReadyRef\.current\)/,'navigation start cannot silence active alerts');
assert.match(gate,/if\(previousUserId>0\)\{\s*stopPresenceAlarm\(\{dismissNotifications:true\}\)/,
 'initial authentication hydration cannot silence notification-started native audio');
assert.match(gate,/suspendLocalRandomSchedule\(previousUserId\)/,'account switch must cancel earlier random alarms');
assert.match(gate,/clearFixedPresenceNotifications\(previousUserId\)/,'account switch must cancel earlier fixed alarms');
assert.match(wizard,/await stopPresenceAlarm\(\{dismissNotifications:true\}\);\s*closeWizard\(\)/,
 'explicit expiry completion must stop native playback');
assert.match(wizard,/if\(!isFocused\|\|readyReported\.current\)return/,'screen must be focused before announcing interactive readiness');
assert.match(wizard,/onLayout=\{acknowledgeVisible\}/,'render-ready signal follows actual layout');
assert.match(wizard,/emitPresenceWizardState\(requestId,'ready'\)/,'wizard emits ready handshake');
assert.doesNotMatch(wizard,/onPress=\{\(\)=>\{stopPresenceAlarm/,'pressing capture button must not mute an unopened wizard');
assert.match(wizard,/if\(!terminalRef\.current\)emitPresenceWizardState\(requestId,'hidden'\)/,'failed navigation or unmount triggers alert recovery');
assert.match(wizard,/onCapture=\{\(url,coords\)=>/,'captured photo still reaches existing submit pipeline');
assert.match(wizard,/queueIfOffline:true/,'offline queue behavior remains enabled');
assert.match(wizard,/timeFa=\(mm\+':'\+ss\)/,'absolute deadline shown with Persian-digit timer');
assert.match(selfie,/useState\(!systemCameraFirst\)/,'selfie mounts local CameraView in wizard');
assert.match(rear,/useState\(!systemCameraFirst\)/,'rear mounts local CameraView in wizard');
assert.match(selfie,/previewRetryRef\.current<2/,'selfie mount recovery retry count bounded');
assert.match(rear,/previewRetryRef\.current < 2/,'rear native preview recovery retry count bounded');
assert.match(camera,/if \(owner === token\.current\) return/,'camera owner does not poll after acquisition');
assert.match(camera,/waitForCameraRelease\(timeoutMs=4000\)/,'system camera waits for owner release, not an arbitrary delay');
assert.match(alarm,/generation !== currentGeneration/,'stale async player must not revive alert');
assert.match(notify,/bypassDnd:\s*false/,'presence alarm notification must honor Do Not Disturb');
assert.doesNotMatch(notify,/bypassDnd:\s*true/,'DND-bypass must never be enabled');
assert.match(notify,/if \(!isPresence\) playSound/,'presence notifications do not create a second foreground player');

assert.match(native,/handler\.postDelayed\(expiry/,'native foreground alarm stops when deadline expires');
assert.match(native,/USAGE_NOTIFICATION_EVENT/,'native sound honors notification interruption policy');
assert.match(patch,/putExtra\("presence_deadline", deadlineMs\)/,'notification carries deadline to native service');
console.log('PASS presence wizard lifecycle: immediate alert, readiness handshake, stable deadline, native expiry and inline camera');

assert.match(wizard,/onPress=\{startPresence\}/);
assert.doesNotMatch(wizard,/expo-local-authentication|authenticateAsync|احراز هویت|اثر انگشت/,'no biometric requirement in presence wizard');
assert.match(wizard,/startBusyRef\.current\|\|step!=='intro'/,'duplicate presses are ignored');
assert.match(rear,/onFix\?\.\(\{lat,lng,accuracy\}\)/,'GPS fix is retained before geocoding');
assert.match(wizard,/gps_accuracy_m:/,'accuracy accompanies the original submission');
const startSource=wizard.slice(wizard.indexOf(' function startPresence(){'),wizard.indexOf('\n useEffect(()=>{\n   getAppConfig'));
function runStart(overrides={}){
 const changes=[];
 const env={startBusyRef:{current:false},step:'intro',terminalRef:{current:false},
   isFocused:true,requestId:'rnd_1_1000000000',deadlineMs:1000,presenceRemainingMs:()=>1000,
   ownerUserId:1,user:{id:1},setError:value=>changes.push(['error',value]),setStep:value=>changes.push(['step',value]),...overrides};
 const start=new Function(...Object.keys(env),startSource+';return startPresence;')(...Object.values(env));
 start();start();
 return changes;
}
assert.deepEqual(runStart(),[['error',''],['step','selfie']]);
for(const overrides of [{step:'selfie'},{isFocused:false},{terminalRef:{current:true}},
 {presenceRemainingMs:()=>0},{ownerUserId:2},{startBusyRef:{current:true}}]){
 assert.deepEqual(runStart(overrides),[],'expired, stale, unauthorized or duplicate challenges cannot launch camera');
}
console.log('PASS direct presence start without biometric prompt; preserves focus, deadline, account and duplicate guards');
