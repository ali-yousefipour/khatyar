const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const logDir = path.join(root, '.dev-logs');
let sequence = 0;
function run(command, args, label, options = {}) {
  fs.mkdirSync(logDir, { recursive: true });
  const log = path.join(
    logDir,
    `${process.pid}-${++sequence}-${label.replace(/[^\w.-]/g, '_')}.log`,
  );
  const fd = fs.openSync(log, 'w');
  let result;
  try {
    result = spawnSync(command, args, {
      cwd: root,
      timeout: 180000,
      ...options,
      stdio: ['ignore', fd, fd],
    });
  } finally {
    fs.closeSync(fd);
  }
  const ok = !result.error && result.status === 0;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label} (${path.relative(root, log)})`);
  if (!ok) {
    if (result.error) console.error(result.error.message);
    console.error(
      fs
        .readFileSync(log, 'utf8')
        .split(/\r?\n/)
        .slice(-12)
        .join('\n')
        .slice(-6000),
    );
    process.exitCode = 1;
  }
  return ok;
}
function git(args) {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  if (r.status !== 0) throw Error(r.stderr || 'Git failed');
  return r.stdout.split('\0').filter(Boolean);
}
function changed(base = process.env.KHATYAR_BASE) {
  // GitHub uses an all-zero before SHA on the first push of a new branch.
  if (base && /^0+$/.test(base))
    base = git(['merge-base', 'HEAD', 'origin/main'])[0].trim();
  // Only tracked changes: never execute or lint unrelated private untracked files.
  return [
    ...new Set([
      ...git([
        'diff',
        '--name-only',
        '-z',
        '--diff-filter=ACMR',
        ...(base ? [base, 'HEAD'] : ['HEAD']),
      ]),
      ...(base
        ? git(['diff', '--name-only', '-z', '--diff-filter=ACMR', 'HEAD'])
        : []),
      ...git(['diff', '--cached', '--name-only', '-z', '--diff-filter=ACMR']),
    ]),
  ].filter((p) => fs.existsSync(path.join(root, p)));
}
function php() {
  if (process.env.KHATYAR_PHP) return process.env.KHATYAR_PHP;
  const local = path.join(
    process.env.USERPROFILE || '',
    '.codex/tools/php-8.2.36/php.exe',
  );
  return process.platform === 'win32' && fs.existsSync(local) ? local : 'php';
}
function test(file) {
  return run(
    file.endsWith('.php') ? php() : process.execPath,
    [file],
    path.basename(file),
  );
}
module.exports = { root, run, git, changed, php, test };
