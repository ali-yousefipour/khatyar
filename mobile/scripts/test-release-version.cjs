const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const pkg = require(path.join(root, 'package.json'));
const lock = require(path.join(root, 'package-lock.json'));
const app = require(path.join(root, 'app.config.js'))({ config: {} });
const phpRoutes = fs.readFileSync(path.join(root, '../php/lib/routes.php'), 'utf8');
const phpHealth = fs.readFileSync(path.join(root, '../php/app/index.php'), 'utf8');
const version = pkg.version.split('.').map(Number);
const expectedAndroidCode = version[0] * 10000 + version[1] * 1000 + version[2] * 100;

assert.equal(lock.version, pkg.version, 'package-lock version must match package.json');
assert.equal(lock.packages?.['']?.version, pkg.version, 'root lock entry must match package.json');
assert.equal(app.version, pkg.version, 'Expo version must match package.json');
assert.ok(app.android.versionCode >= expectedAndroidCode, 'Android version code must not precede semantic version');
assert.ok(app.android.versionCode < expectedAndroidCode + 100, 'Android version code must remain within the semantic-version patch range');
assert.ok(phpRoutes.includes(`const SITE_VERSION = '${pkg.version}'`), 'PHP site version must match the release');
assert.ok(phpRoutes.includes(`const APP_VERSION = '${pkg.version}'`), 'PHP app version must match the release');
assert.ok(phpHealth.includes(`$siteV = '${pkg.version}'; $appV = '${pkg.version}'`), 'PHP health version must match the release');
assert.ok(phpHealth.includes(`'version' => '${pkg.version}'`), 'PHP health release notes must match the release');
assert.ok(phpHealth.includes(`v${pkg.version}-`), 'PHP health build identifier must match the release');
console.log(`PASS release version alignment: ${pkg.version} / ${app.android.versionCode}`);
