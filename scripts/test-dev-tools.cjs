const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { selectTests } = require('./test-changed.cjs');
const { root, php, changed } = require('./dev-runner.cjs');
const full = selectTests([], true).selected;
const workflow = fs.readFileSync(
  path.join(root, '.github/workflows/development-tools.yml'),
  'utf8',
);
assert.match(workflow, /Select changed-file comparison base/);
assert.match(workflow, /git merge-base HEAD origin\/main/);
assert.match(workflow, /PUSH_BEFORE_SHA/);
assert.doesNotMatch(
  workflow,
  /KHATYAR_BASE:\s*\$\{\{\s*github\.event\.pull_request\.base\.sha\s*\|\|\s*github\.event\.before/,
  'feature pushes must not compare against an unrelated stale branch tip',
);
const quality = fs.readFileSync(
  path.join(root, 'scripts/check-quality.cjs'),
  'utf8',
);
assert.match(quality, /!p\.includes\('\/tools\/test_'\)/);
assert.doesNotThrow(
  () => changed('0'.repeat(40)),
  'First branch push must accept GitHub zero SHA',
);
assert(full.length > 10);
assert.equal(full.length, new Set(full).size);
for (const file of full) assert(fs.existsSync(path.join(root, file)), file);
assert.deepEqual(selectTests(['docs/notes.md']).selected, []);
assert.deepEqual(selectTests(['php/lib/routes.php']).selected, full);
assert(
  selectTests(['mobile/src/api.js']).selected.includes(
    'mobile/scripts/test-photo-upload.cjs',
  ),
);
assert(
  selectTests(['mobile/src/api.js']).selected.includes(
    'mobile/scripts/test-background-queue.cjs',
  ),
);
assert(
  selectTests(['mobile/src/offline.js']).selected.every(
    (p) => !p.includes('radio'),
  ),
);
assert(
  selectTests(['php/tests/custom_test.php']).selected.includes(
    'php/tests/custom_test.php',
  ),
);
// Ensure the installed linters actually detect defects, without altering repository source.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'khatyar-dev-check-'));
try {
  fs.writeFileSync(path.join(dir, 'invalid.php'), '<?php function broken( {');
  const result = spawnSync(php(), ['-l', path.join(dir, 'invalid.php')]);
  assert.equal(result.error, undefined, 'PHP CLI must be installed');
  assert.notEqual(result.status, 0, 'PHP lint must reject invalid syntax');
  const eslint = path.join(root, 'tools/dev/node_modules/eslint/bin/eslint.js');
  const lint = spawnSync(
    process.execPath,
    [
      eslint,
      '--config',
      'tools/dev/eslint.config.cjs',
      '--stdin',
      '--stdin-filename',
      'scripts/fixture.js',
    ],
    { cwd: root, input: 'function f() { return 1; throw new Error(); }' },
  );
  assert.equal(lint.status, 1, 'ESLint must reject unreachable code');
  const failure = spawnSync(
    process.execPath,
    [
      '-e',
      "require('./scripts/dev-runner.cjs').run(process.execPath, ['-e', 'process.exit(3)'], 'expected-failure')",
    ],
    { cwd: root },
  );
  assert.equal(failure.status, 1, 'Runner must propagate failures to CI');
} finally {
  for (const name of ['invalid.php']) fs.unlinkSync(path.join(dir, name));
  fs.rmdirSync(dir);
}
console.log(
  'PASS development tool selection, deduplication and real linter failure detection.',
);
