const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

const maintenance = read('src/MaintenanceGuard.js');
assert.match(maintenance, /setTimeout\(\(\) => controller\.abort\(\), 8000\)/,
  'maintenance status must have a bounded HTTP and body deadline');
assert.match(maintenance, /if \(!res\.ok\) throw/,
  'non-success maintenance responses must not replace the last known state');
assert.match(maintenance, /if \(inFlightRef\.current\) return false/,
  'poll, foreground and manual checks must not overlap');
assert.match(maintenance, /finally \{\s*clearTimeout\(timeout\)/,
  'maintenance timeout must be cleared after response body processing');

const device = read('src/device.js');
const deviceStart = device.indexOf('export async function getIpCountry()');
const deviceEnd = device.indexOf('\nexport async function runtimeSecurityCheck()', deviceStart);
const deviceProbe = device.slice(deviceStart, deviceEnd);
assert.ok(deviceProbe.indexOf('await res.text()') < deviceProbe.indexOf('finally { clearTimeout(tm); }'),
  'country lookup timeout must cover response body reads');
assert.match(deviceProbe, /if \(res\.ok\) \{\s*const txt = await res\.text\(\)/,
  'failed provider responses must not be interpreted as country values');

const setup = read('src/screens/SetupScreen.js');
const setupStart = setup.indexOf('async function testAndSave()');
const setupEnd = setup.indexOf('\n  return (', setupStart);
const setupProbe = setup.slice(setupStart, setupEnd);
assert.ok(setupProbe.indexOf('await r.json()') < setupProbe.indexOf('finally { clearTimeout(timer); }'),
  'server setup timeout must cover health response body reads');
assert.match(setupProbe, /if \(!d \|\| d\.ok !== true\)/,
  'server setup must reject malformed health responses');

console.log('PASS maintenance, server setup and country probes: full-response timeouts, response validation and overlap control');
