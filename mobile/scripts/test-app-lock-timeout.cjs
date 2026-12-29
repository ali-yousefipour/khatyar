'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const app=fs.readFileSync(path.join(__dirname,'../src/AppLock.js'),'utf8');
const settings=fs.readFileSync(path.join(__dirname,'../src/screens/AppLockSettingsScreen.js'),'utf8');
const declarations=[
  /export const LOCK_TIMEOUT_SECONDS=\[[^\n]+\];/,
  /export const LOCK_TIMEOUT_MIN_SECONDS=\d+;/,
  /export const LOCK_TIMEOUT_MAX_SECONDS=[^\n]+;/,
  /export function lockTimeoutSeconds\(cfg\)\{[^\n]+\}/,
  /export function customLockTimeoutSeconds\(value\)\{[^\n]+\}/,
  /export function shouldAutoLock\(lastActivityAt,now,timeoutSeconds\)\{[^\n]+\}/,
  /export function autoLockDelayMs\(lastActivityAt,now,timeoutSeconds\)\{[^\n]+\}/,
];
const source=declarations.map(pattern=>pattern.exec(app)?.[0]);
assert.ok(source.every(Boolean),'Lock duration policy and deadline helpers must remain readable and testable');
const ctx=vm.createContext({});
vm.runInContext(source.map(item=>item.replace('export ','')).join('\n')+
  '\nthis.get=lockTimeoutSeconds;this.custom=customLockTimeoutSeconds;this.should=shouldAutoLock;this.delay=autoLockDelayMs;',ctx);
for(const seconds of [10,20,30,60,120,360,90,900,3600,86400]){
  assert.equal(ctx.get({timeoutSeconds:seconds}),seconds,'Preset and custom durations must be preserved');
}
assert.equal(ctx.get({timeoutMin:15}),900,'Legacy minute settings must remain compatible');
for(const seconds of [9,86401,NaN])assert.equal(ctx.get({timeoutSeconds:seconds}),30,'Invalid or out-of-range values fall back safely');
for(const [minutes,seconds] of [[1,60],[15,900],[1440,86400]])assert.equal(ctx.custom(minutes),seconds,'Custom whole-minute durations convert to seconds');
for(const minutes of [0,1441,-1,1.5,''])assert.equal(ctx.custom(minutes),null,'Invalid custom durations are rejected');
assert.equal(ctx.should(1000,60999,60),false,'Do not lock before the idle deadline');
assert.equal(ctx.should(1000,61000,60),true,'Lock at the full idle deadline');
assert.equal(ctx.delay(1000,31000,60),30000,'Resume keeps the elapsed background idle time');
assert.equal(ctx.delay(1000,62000,60),0,'Expired background idle time locks immediately on resume');
assert.match(settings,/زمان دلخواه \(دقیقه\)/);
assert.match(settings,/زمان دلخواه قفل به دقیقه/);
assert.match(settings,/customLockTimeoutSeconds\(customMinutes\)/);
assert.match(settings,/timeoutSeconds:seconds/);
assert.match(settings,/بین ۱ تا ۱۴۴۰ دقیقه/);
assert.match(app,/autoLockTimer=useRef\(null\)/,'One replaceable timer must own auto lock scheduling');
assert.match(app,/autoLockTimer\.current=setTimeout\(/,'Auto lock must be scheduled once per deadline');
assert.match(app,/autoLockDelayMs\(lastInteraction\.current,Date\.now\(\),timeoutSeconds\)/,'A pending timer recalculates from the latest touch without per-touch polling');
assert.doesNotMatch(app.slice(app.indexOf('export default function AppLock'),app.indexOf('export function LockScreen')),/setInterval\(/,'Unlocked inactivity must not poll every second');
assert.match(app,/if\(cfgRef\.current\?\.enabled&&secretReadyRef\.current&&shouldAutoLock\(lastInteraction\.current,Date\.now\(\),lockTimeoutSeconds\(cfgRef\.current\)\)\)/,'Resume must include all idle time since the last touch');
assert.match(app,/else scheduleAutoLock\(\)/,'Resume below the deadline must keep the original deadline');
assert.match(app,/next\.timeoutSeconds=lockTimeoutSeconds\(next\)/,'Runtime updates must normalize duration');
assert.match(app,/configWrite=configWrite\.catch\(\(\)=>\{\}\)\.then\(async\(\)=>/,'Changes to lock timeout are serialized');
assert.match(settings,/await setLockConfig\(c\);setCfg\(c\)/,'UI confirms a lock change only after storage succeeds');
assert.match(app,/onTouchStart=\{recordActivity\}/,'Touch input resets inactivity');
assert.match(app,/onTouchMove=\{recordActivity\}/,'Touch gestures reset inactivity');
assert.match(app,/onStartShouldSetResponderCapture=/,'Nested screen taps reset inactivity');
assert.match(app,/onMoveShouldSetResponderCapture=/,'Drag gestures reset inactivity');
const activitySource=/const recordActivity=useCallback\(([^\n]+?),\[user\?\.id\]\)/.exec(app)?.[1];
assert.ok(activitySource,'App lock activity callback must be present');
let reports=[],stamp=1000;
const activityCtx=vm.createContext({lockedRef:{current:false},lastInteraction:{current:0},user:{id:7},noteSmartPresenceActivity:id=>reports.push(id),Date:{now:()=>stamp}});
vm.runInContext('this.activity='+activitySource+';',activityCtx);
activityCtx.activity();
assert.equal(activityCtx.lastInteraction.current,1000,'Unlocked interaction updates the idle deadline');
assert.deepEqual(reports,[7],'Unlocked interaction reports smart-presence activity');
activityCtx.lockedRef.current=true;stamp=2000;activityCtx.activity();
assert.equal(activityCtx.lastInteraction.current,1000,'Locked interaction does not reset inactivity');
assert.deepEqual(reports,[7],'Locked interaction does not reset smart-presence activity');
const root=fs.readFileSync(path.join(__dirname,'../App.js'),'utf8');
assert.match(root,/DeviceEventEmitter\.emit\('khatyar\.appLock\.activity'\)/,'Navigation reports activity to app lock');
assert.match(app,/DeviceEventEmitter\.addListener\('khatyar\.appLock\.activity',recordActivity\)/,'App lock listens to navigation activity');
console.log('PASS custom and preset timeout validation, inactivity deadlines, resume accounting, touch activity, and persisted configuration');
