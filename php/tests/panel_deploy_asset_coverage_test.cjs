'use strict';
// Prevent UI fixes from disappearing when deployment reconciles a rolling commit window.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const workflow = fs.readFileSync(path.join(root, '.github/workflows/deploy-php.yml'), 'utf8');
const html = fs.readFileSync(path.join(root, 'php/app/panel.html'), 'utf8');
const mustReconcile = [
  'app/panel.html',
  'app/assets/khatyar-login-razavi.webp',
  'app/assets/organizational-login.css',
  'app/assets/login-premium.js',
  'app/assets/panel.bundle.js',
  'app/assets/khatyar-emerald-system.css',
  'app/assets/panel-long-operation-progress.js',
  'app/assets/dashboard-no-charts.js',
  'app/assets/work-report-default-placement-ui.js',
  'app/assets/school-complaints-admin.js',
  'app/assets/school-complaints-admin.css',
  'app/assets/users-full-report-config.js',
  'app/assets/identity-banking-inputs.js',
  'app/assets/identity-banking-audit.js'
];
const start = workflow.indexOf('for rel in app/index.php');
const end = workflow.indexOf('; do', start);
assert.ok(start >= 0 && end > start, 'locate forced production reconciliation loop');
const forced = new Set(workflow.slice(start, end).trim().split(/\s+/));
for (const file of mustReconcile) {
  assert.ok(forced.has(file), file + ' must be shipped even beyond the rolling 10-commit range');
  assert.ok(fs.existsSync(path.join(root, 'php', file)), file + ' must exist in the deploy source');
}
for (const asset of [
  'assets/khatyar-emerald-system.css',
  'assets/panel-long-operation-progress.js',
  'assets/dashboard-no-charts.js',
  'assets/work-report-default-placement-ui.js',
  'assets/users-full-report-config.js',
  'assets/identity-banking-inputs.js',
  'assets/identity-banking-audit.js'
]) {
  assert.ok(html.includes(asset + '?v='), asset + ' must be referenced with a cache-busting version');
}
assert.ok(workflow.includes('node tests/panel_visual_design_system_test.cjs'),
  'deployment gate must check design system before upload');
assert.ok(workflow.includes('node tests/panel_shared_modal_focus_test.cjs'),
  'deployment gate must check modal keyboard behavior before upload');
const scene=fs.readFileSync(path.join(root,'php/app/assets/khatyar-login-razavi.webp'));
assert.equal(scene.toString('ascii',0,4),'RIFF');
assert.equal(scene.toString('ascii',8,12),'WEBP');
assert.ok(scene.length<250000,'optimized login image must remain below 250 KB');
const loginCss=fs.readFileSync(path.join(root,'php/app/assets/organizational-login.css'),'utf8');
assert.ok(loginCss.includes('khatyar-login-razavi.webp'));
assert.match(loginCss,/grid-row:2!important;align-self:end/);
assert.match(loginCss,/grid-row:3!important;align-self:start/);
assert.match(loginCss,/max-height:none!important;\s*overflow:visible/);
assert.match(html,/organizational-login\.css\?v=\d{8}\.razavi-fade\d+/);
assert.match(loginCss,/mask-image:linear-gradient\(to right,[^;]+transparent 100%\)/,'desktop artwork must blend into the shared background');
assert.match(loginCss,/mask-image:linear-gradient\(to bottom,[^;]+transparent 100%\)/,'mobile artwork must blend vertically');
assert.doesNotMatch(loginCss,/left:calc\(50% - 1px\)!important;width:2px!important/,'hard separator must not return');
console.log('PASS panel shared UI assets, versioned entrypoints, login image budget and deploy reconciliation');
