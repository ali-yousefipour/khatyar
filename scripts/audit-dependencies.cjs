const { run, php } = require('./dev-runner.cjs');
const fs = require('node:fs');
const path = require('node:path');
const { root } = require('./dev-runner.cjs');
// Invoke npm's JS entrypoint directly on Windows; avoid shell quoting and npm.cmd.
const npm =
  process.env.npm_execpath ||
  path.join(path.dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js');
for (const dir of ['tools/dev', 'mobile', 'backend']) {
  if (!fs.existsSync(path.join(root, dir, 'package-lock.json'))) {
    console.error(
      `UNVERIFIED ${dir}: no local package-lock.json; no lock generated in runtime packages.`,
    );
    process.exitCode = 1;
    continue;
  }
  run(
    process.execPath,
    [npm, 'audit', '--json', '--audit-level=high', '--prefix', dir],
    `audit-${dir.replace('/', '-')}`,
  );
}
const composer =
  process.env.KHATYAR_COMPOSER ||
  path.join(process.env.USERPROFILE || '', '.codex/tools/composer.phar');
if (fs.existsSync(composer))
  run(
    php(),
    [composer, 'audit', '--working-dir=tools/dev', '--format=json'],
    'audit-php-tools',
  );
else
  run(
    'composer',
    ['audit', '--working-dir=tools/dev', '--format=json'],
    'audit-php-tools',
  );
