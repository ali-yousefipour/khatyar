#!/usr/bin/env node
'use strict';
// Static gate: actual runtime enforcement is verified separately by the
// authenticated production smoke on the deployed SHA.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const htaccess = read('php/app/.htaccess');
const perDirIni = read('php/app/.user.ini');
const smoke = read('.github/scripts/run-image-host-smoke.sh');
const probe = read('.github/scripts/image-host-probe.php');
const workflow = read('.github/workflows/image-host-smoke.yml');
for (const handler of ['LiteSpeed', 'mod_lsapi.c']) {
  const block = htaccess.match(new RegExp('<IfModule ' + handler.replace('.', '\\.') + '>([\\s\\S]*?)<\\/IfModule>'));
  assert.ok(block, 'handler-specific .htaccess section missing: ' + handler);
  for (const directive of ['max_execution_time', 'max_input_time']) {
    assert.match(block[1], new RegExp('^\\s*php_value\\s+' + directive + '\\s+180\\s*$', 'm'));
  }
}
for (const directive of ['max_execution_time', 'max_input_time']) {
  assert.match(perDirIni, new RegExp('^' + directive + '\\s*=\\s*180\\s*$', 'm'));
}
assert.ok(smoke.includes("'app/.htaccess'"), 'deployed handler config SHA missing from smoke');
assert.ok(probe.includes("'app/.htaccess'"), 'handler config omitted from probe');
assert.ok(smoke.includes('if value < 120:'), 'production runtime acceptance threshold missing');
assert.ok(workflow.includes('host_php_timeout_configuration_contract_test.cjs'), 'CI contract not invoked');
console.log('PASS PHP timeout configuration static gate; production runtime verification required separately');
