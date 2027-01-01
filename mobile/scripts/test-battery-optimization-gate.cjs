const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const gate = fs.readFileSync(path.join(__dirname, '../src/BatteryOptimization.js'), 'utf8');
const app = fs.readFileSync(path.join(__dirname, '../App.js'), 'utf8');
const background = fs.readFileSync(path.join(__dirname, '../src/backgroundQueue.js'), 'utf8');
const worker = fs.readFileSync(path.join(__dirname, '../src/offlineBootstrap.js'), 'utf8');

assert.match(gate, /Battery\.isBatteryOptimizationEnabledAsync\(\)/);
assert.match(gate, /if \(allowed\) return children/);
assert.match(gate, /REQUEST_IGNORE_BATTERY_OPTIMIZATIONS/);
assert.match(gate, /package:\$\{APP_PACKAGE\}/);
assert.match(gate, /AppState\.addEventListener\('change'/);
assert.doesNotMatch(gate, /بعداً|dismiss|setDismissed/);
assert.match(app, /return <BatteryOptimizationGate><GestureHandlerRootView/);
assert.match(app, /if\(!ready\)return <BatteryOptimizationGate>/);
assert.match(app, /if\(updateInfo\?\.required\)return <BatteryOptimizationGate>/);
assert.doesNotMatch(app, /stage>=4&&<ErrorBoundary><BatteryOptimizationGate/);
assert.match(background, /registerTaskAsync\(BACKGROUND_QUEUE_TASK/);
assert.match(background, /minimumInterval:15/);
assert.match(background, /runOfflineQueueSync\(\{allowBackground:true,headless:true\}\)/);
assert.match(worker, /maxStartWindowMs:headless\|\|AppState\.currentState!=='active'\?120000:0/);

console.log('PASS app use is gated on Android battery exemption; background queue remains OS scheduled and retry-safe');
