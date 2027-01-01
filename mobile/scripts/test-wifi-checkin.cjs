const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../src/wifiCheckin.js'), 'utf8')
  .replace(/export function /g, 'function ');
const screen = fs.readFileSync(require.resolve('../src/screens/CheckInScreen.js'), 'utf8');
const context = vm.createContext({});
vm.runInContext(source + '\nthis.api={normalizeBssid,isUsableBssid,matchAuthorizedWifi,isWifiCheckinReady};', context);
const { normalizeBssid, isUsableBssid, matchAuthorizedWifi, isWifiCheckinReady } = context.api;
const allowed = [{ line_id: 7, line_code: 'fixture', bssid: 'AA-BB-CC-DD-EE-FF' }];

assert.equal(normalizeBssid('aabb.ccdd.eeff'), 'aabbccddeeff');
assert.equal(isUsableBssid('02:00:00:00:00:00'), false);
const matched = matchAuthorizedWifi([{ BSSID: 'aa:bb:cc:dd:ee:ff', level: -62 }], '', allowed);
assert.equal(matched?.line_id, 7,
  'a nearby authorized AP matches without associating to its Wi-Fi network');
assert.equal(isWifiCheckinReady(matched), true, 'only a matched usable BSSID and valid line unlocks the entry action');
assert.equal(isWifiCheckinReady(null), false, 'a pending or failed scan cannot unlock the entry action');
assert.equal(isWifiCheckinReady({ line_id: 0, bssid: 'aa:bb:cc:dd:ee:ff' }), false, 'a match without a valid line cannot unlock the entry action');
assert.equal(matchAuthorizedWifi([], 'aa:bb:cc:dd:ee:ff', allowed)?.line_id, 7,
  'the associated BSSID remains a fallback when Android returns no scan rows');
assert.equal(matchAuthorizedWifi([{ BSSID: '11:22:33:44:55:66' }], '', allowed), null,
  'an unrelated nearby network cannot authorize attendance');
assert.equal(matchAuthorizedWifi([], '', allowed), null,
  'an empty scan and disconnected phone cannot authorize attendance');
assert.match(screen, /reScanAndLoadWifiList\(\)/, 'check-in requests a fresh nearby scan');
assert.doesNotMatch(screen, /WifiManager\.loadWifiList\(\)/,
  'check-in cannot authorize attendance from Android cached scan results');
assert.match(screen, /if\(!open&&method==='wifi'&&!isWifiCheckinReady\(wifiMatch\)\)/,
  'sliding before the nearby scan matches must never reach the queue or submit path');
assert.match(screen, /disabled=\{busy\|\|\(!open&&method==='wifi'&&!isWifiCheckinReady\(wifiMatch\)\)\}/,
  'the entry slider remains disabled until Wi-Fi is recognized');
assert.match(screen, /if \(wifiScanPromiseRef\.current\) return wifiScanPromiseRef\.current/,
  'overlapping scan taps share one scan operation');
console.log('Wi-Fi attendance: nearby scan works without association; invalid or pending scan blocks entry; overlapping scans are single-flight');
