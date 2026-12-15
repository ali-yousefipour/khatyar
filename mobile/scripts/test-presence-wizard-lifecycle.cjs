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
assert.match(wizard,/if\(!isCurrent\(\)\)return;/,'late auth must not launch the camera');
assert.match(wizard,/startBusyRef\.current\|\|step!=='intro'/,'duplicate presses must not start another prompt');
assert.match(wizard,/if\(result==='authenticated'\)setStep\('selfie'\)/,'only successful phone biometric authentication opens the camera');
assert.doesNotMatch(wizard,/result==='authenticated'\|\|result==='unsupported'\|\|result==='not_enrolled'/,'unsupported or unenrolled fingerprint cannot bypass authentication');
assert.match(wizard,/هیچ روش احراز هویت زیست‌سنجی در گوشی ثبت نشده است/,'unenrolled local biometric explains how to recover');
assert.match(rear,/onFix\?\.\(\{lat,lng,\.\.\.locationMeta\}\)/,'GPS fix and diagnostic metadata are retained before geocoding');
assert.match(wizard,/gps_accuracy_m:/,'accuracy accompanies the original submission');
const authenticate=new Function(wizard.slice(wizard.indexOf('async function authenticatePresenceStart'),wizard.indexOf('export default function PresenceCheckWizard'))+';return authenticatePresenceStart;')();
(async()=>{
 let prompts=0;
 const A={AuthenticationType:{FINGERPRINT:1},hasHardwareAsync:async()=>true,supportedAuthenticationTypesAsync:async()=>[1],isEnrolledAsync:async()=>true,authenticateAsync:async options=>{prompts++;assert.equal(options.disableDeviceFallback,true);assert.equal(options.biometricsSecurityLevel,'strong');return {success:true};}};
 assert.equal(await authenticate({...A,hasHardwareAsync:async()=>false}),'unsupported');
 assert.equal(await authenticate({...A,supportedAuthenticationTypesAsync:async()=>[2]}),'unsupported');
 assert.equal(await authenticate({...A,isEnrolledAsync:async()=>false}),'not_enrolled');
 assert.equal(await authenticate(A,()=>false),'stale');
 assert.equal(prompts,0);
 assert.equal(await authenticate(A),'authenticated');
 assert.equal(prompts,1);
 for(const error of ['user_cancel','authentication_failed','lockout','system_cancel']){
   assert.equal(await authenticate({...A,authenticateAsync:async()=>({success:false,error})}),'retry');
 }
 console.log('PASS presence biometric start, unsupported devices, cancellation, lockout and stale challenge');
})().catch(e=>{console.error(e);process.exitCode=1;});
