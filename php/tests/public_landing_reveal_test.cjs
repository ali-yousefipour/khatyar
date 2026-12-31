const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '../app/landing.html'), 'utf8');
const revealRule = html.match(/\.reveal\{([^}]*)\}/)?.[1] || '';

assert.match(revealRule, /opacity:\s*1/, 'public content must remain visible without JavaScript');
assert.match(revealRule, /transform:\s*none/, 'public content must not start off-screen');
assert.doesNotMatch(revealRule, /opacity:\s*0/, 'the reveal animation must not hide content by default');

for (const route of ['/', '/features', '/about', '/faq', '/contact'])
  assert.ok(html.includes(`data-page="${route}"`), `missing public route ${route}`);

const build = JSON.parse(fs.readFileSync(path.join(__dirname, '../app/build-version.json'), 'utf8'));
const serviceWorker = fs.readFileSync(path.join(__dirname, '../app/sw.js'), 'utf8');
assert.ok(serviceWorker.includes(`const CACHE = '${build.cache}'`), 'service worker cache must match web build metadata');
assert.ok(serviceWorker.includes(`?sw=${build.build}`), 'offline shell must request the current web build');

const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)];
assert.ok(scripts.length, 'public route script is missing');
for (const [, script] of scripts) new vm.Script(script);

console.log('public landing fail-open CSS, five routes and inline script syntax passed');
