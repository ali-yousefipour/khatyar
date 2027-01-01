const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../src/wifiCheckin.js'), 'utf8')
  .replace(/export function /g, 'function ');
const screen = fs.readFileSync(require.resolve('../src/screens/CheckInScreen.js'), 'utf8');
const context = vm.createContext({});
vm.runInContext(source + '\nthis.api={normalizeBssid,isUsableBssid,matchAuthorizedWifi};', context);
const { normalizeBssid, isUsableBssid, matchAuthorizedWifi } = context.api;
const allowed = [{ line_id: 7, line_code: 'fixture', bssid: 'AA-BB-CC-DD-EE-FF' }];

assert.equal(normalizeBssid('aabb.ccdd.eeff'), 'aabbccddeeff');
assert.equal(isUsableBssid('02:00:00:00:00:00'), false);
assert.equal(matchAuthorizedWifi([{ BSSID: 'aa:bb:cc:dd:ee:ff', level: -62 }], '', allowed)?.line_id, 7,
  'a nearby authorized AP matches without associating to its Wi-Fi network');
assert.equal(matchAuthorizedWifi([], 'aa:bb:cc:dd:ee:ff', allowed)?.line_id, 7,
  'the associated BSSID remains a fallback when Android returns no scan rows');
assert.equal(matchAuthorizedWifi([{ BSSID: '11:22:33:44:55:66' }], '', allowed), null,
  'an unrelated nearby network cannot authorize attendance');
assert.equal(matchAuthorizedWifi([], '', allowed), null,
  'an empty scan and disconnected phone cannot authorize attendance');
assert.match(screen, /reScanAndLoadWifiList\(\)/, 'check-in requests a fresh nearby scan');
assert.doesNotMatch(screen, /WifiManager\.loadWifiList\(\)/,
  'check-in cannot authorize attendance from Android cached scan results');
console.log('Wi-Fi attendance: nearby scan works without association; stale and unrelated BSSIDs rejected');
