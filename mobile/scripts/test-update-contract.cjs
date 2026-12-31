'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const updateSource = fs.readFileSync(path.join(root, 'src/update.js'), 'utf8')
  .replace(/^import .*;\r?\n/gm, '')
  .replace(/export (async function|function)/g, '$1');
const nativeSource = fs.readFileSync(path.join(root, 'plugins/khatyar-updater-native/KhatyarUpdaterModule.java'), 'utf8');
const screenSource = fs.readFileSync(path.join(root, 'src/screens/UpdateScreen.js'), 'utf8');
const manualSource = fs.readFileSync(path.join(root, 'src/updater.js'), 'utf8');
const phpSource = fs.readFileSync(path.join(root, '../php/app/api/version.php'), 'utf8');
const appSource = fs.readFileSync(path.join(root, 'App.js'), 'utf8');

let payload = {};
let requestError = null;
const context = vm.createContext({
  Application: { nativeApplicationVersion: '1.5.14' },
  URL,
  request: async () => { if (requestError) throw requestError; return payload; },
});
vm.runInContext(updateSource + '\nthis.api = { validateUpdateUrl, currentVersion, checkVersion };', context);
const { validateUpdateUrl, checkVersion } = context.api;
const sha = 'a'.repeat(64);

assert.equal(validateUpdateUrl('https://khat-yar.ir/release/line-app.apk'), true);
assert.equal(validateUpdateUrl('https://94.184.25.243/release/line-app.apk'), false, 'IP literals are not a trusted TLS update origin');
assert.equal(validateUpdateUrl('https://94.184.25.243/release/line-app.apk', sha), false, 'A pinned hash must not re-enable direct IP origins');
assert.equal(validateUpdateUrl('https://app.yousefipour.ir/release/old.apk'), false, 'Old host is no longer a trusted APK origin');
assert.equal(validateUpdateUrl('https://app.yousefipour.ir/release/old.apk', sha), false, 'A pinned hash must not re-enable retired domains');
assert.equal(validateUpdateUrl('https://github.com/ali-yousefipour/khatyar/releases/latest/download/khatyar.apk'), true);
assert.equal(validateUpdateUrl('https://github.com/ali-yousefipour/khatyar-releases/releases/latest/download/khat-yar.apk'), true, 'Separate official release repository is trusted');
assert.equal(validateUpdateUrl('https://github.com/ali-yousefipour/khatyar-releases/releases/download/v2.0.3/khat-yar.apk'), true);
assert.equal(validateUpdateUrl('https://github.com/ali-yousefipour/unknown-releases/releases/latest/download/khat-yar.apk'), false);
assert.equal(validateUpdateUrl('https://github.com/ali-yousefipour/khatyar/releases/download/v1.5.15/khatyar-1.5.15.apk'), true);
assert.equal(validateUpdateUrl('https://cdn.example.org/khatyar.apk'), false);
assert.equal(validateUpdateUrl('https://cdn.example.org/khatyar.apk', sha), true);
assert.equal(validateUpdateUrl('http://app.yousefipour.ir/update.apk', sha), false);
assert.equal(validateUpdateUrl('https://evil.org@bad.example.org/update.apk'), false);

(async () => {
  payload = { latest_version: '1.5.15', min_version: '1.5.14',
    apk_url: 'https://khat-yar.ir/releases/new.apk', notes: 'تغییرات جدید' };
  let x = await checkVersion();
  assert.equal(x.hasUpdate, true);
  assert.equal(x.required, false);
  assert.equal(x.url, payload.apk_url);
  assert.equal(x.notes, payload.notes);
  payload.apk_url = 'https://github.com/ali-yousefipour/khatyar-releases/releases/latest/download/khat-yar.apk';
  x = await checkVersion();
  assert.equal(x.url, payload.apk_url, 'Configured release URL must remain available to forced update');
  payload.min_version = '1.5.15';
  x = await checkVersion();
  assert.equal(x.required, true);
  payload.apk_url = 'https://cdn.example.org/latest.apk';
  x = await checkVersion();
  assert.equal(x.url, '');
  assert.equal(x.invalidUrl, true);
  payload.apk_sha256 = sha;
  x = await checkVersion();
  assert.equal(x.url, payload.apk_url);
  requestError = new Error('offline');
  x = await checkVersion();
  assert.equal(x.failed, true);

  assert.match(nativeSource, /TRUSTED_UPDATE_HOSTS = \{\s*"khat-yar\.ir"\s*\}/,
    'the native updater must trust only the canonical HTTPS domain');
  assert.match(nativeSource, /boolean retiredHost = "yousefipour\\.ir"\\.equals\\(normalizedHost\\) \\|\\| normalizedHost\\.endsWith\\("\\.yousefipour\\.ir"\\)/, 'native updater must reject retired domains even with a pinned digest');
  assert.match(nativeSource, /boolean ipLiteral = normalizedHost\\.matches/, 'native updater must reject IP literal origins');
assert.match(nativeSource, /TRUSTED_GITHUB_RELEASE_HOST/);
  assert.match(nativeSource, /TRUSTED_GITHUB_ASSET_HOST/);
  assert.match(nativeSource, /validateUpdateUrl\(finalUrl, !expected\.isEmpty\(\)\)/);
  assert.match(nativeSource, /if\(hasPinnedHash\) return/);
  assert.match(nativeSource, /validateDownloadedApk\(part, name\)/, 'APK identity must be checked before installer');
  // WritableMap is a one-shot React Native bridge payload. Reusing the event
  // map as a Promise result causes the Android "Map already consumed" crash.
  assert.match(nativeSource, /emit\("khatyarUpdaterComplete",result\);[\s\S]*?WritableMap promiseResult=Arguments\.createMap\(\);[\s\S]*?promise\.resolve\(promiseResult\);/,
    'APK complete event and Promise must use separate writable maps (React Native bridge ownership)');
  assert.doesNotMatch(nativeSource, /emit\("khatyarUpdaterComplete",result\);\s*promise\.resolve\(result\);/,
    'Never reuse an emitted WritableMap');

  assert.match(nativeSource, /pkg\.versionName/, 'embedded APK version must match panel release');
  assert.match(nativeSource, /pkg\.packageName/, 'embedded APK package identity must match installed app');
  assert.match(screenSource, /downloadAndInstallUpdate\(info\)/);
  assert.match(screenSource, /khatyarUpdaterProgress/, 'Native progress events feed the update dialog');
  assert.match(screenSource, /<ActivityIndicator size="small" color=\{C\.brand\}/, 'Download spinner appears even before content length is known');
  assert.match(appSource, /setInterval\(poll,60000\)/, 'Forced policy is polled at a bounded interval while the app is open');
  assert.match(appSource, /Date\.now\(\)-lastPollAt<60000/, 'Foreground transitions cannot trigger repeated version checks');
  assert.match(appSource, /AppState\.addEventListener\('change',state=>\{if\(state==='active'\)poll\(\)\}\)/, 'Forced policy rechecks on foreground');
  assert.match(appSource, /if\(updateInfo\?\.required\)return/, 'Mandatory update replaces the application UI');
  assert.match(screenSource, /info\?\.notes/);
  assert.match(manualSource, /checkVersion\(\)/);
  assert.match(manualSource, /downloadAndInstallUpdate\(info\)/);
  assert.doesNotMatch(phpSource, /version_compare\(\$latest, '1\.5\.10'/);
  assert.doesNotMatch(phpSource, /strpos\(\$url, 'khatyar-1\.5\.7\.apk'/);
  console.log('PASS APK update contract: panel version/minimum, HTTPS link, GitHub CDN, SHA-256, notes, offline errors');
})().catch(error => { console.error(error); process.exitCode = 1; });
