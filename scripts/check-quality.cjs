const { root, run, git, changed, php } = require('./dev-runner.cjs');
const path = require('node:path');
const fs = require('node:fs');
const files = process.argv.includes('--all')
  ? git(['ls-files', '-z'])
  : changed();
run('git', ['diff', '--check'], 'diff-whitespace');
run('git', ['diff', '--cached', '--check'], 'staged-whitespace');
const js = files.filter(
  (p) => /\.(js|jsx|cjs|mjs)$/.test(p) && !/\.bundle\./.test(p),
);
if (js.length)
  run(
    process.execPath,
    [
      path.join(root, 'tools/dev/node_modules/eslint/bin/eslint.js'),
      '--config',
      'tools/dev/eslint.config.cjs',
      ...js,
    ],
    'eslint',
  );
for (const file of files.filter((p) => p.endsWith('.php')))
  run(php(), ['-l', file], `php-lint-${path.basename(file)}`);
// Isolated executable fixtures intentionally redefine Db/Http and evaluate source.
// They are linted above and executed by test-changed, not production symbol analysis.
const phpFiles = files.filter(
  (p) =>
    p.endsWith('.php') &&
    !p.includes('/tests/') &&
    !p.includes('/tools/test_'),
);
if (phpFiles.length)
  run(
    php(),
    [
      'tools/dev/vendor/phpstan/phpstan/phpstan.phar',
      'analyse',
      '--configuration=tools/dev/phpstan.neon',
      '--no-progress',
      '--memory-limit=2G',
      '--error-format=table',
      '--',
      ...phpFiles,
    ],
    'phpstan',
    { timeout: 900000 },
  );
const skills = path.join(root, '.agents/skills');
for (const name of fs.readdirSync(skills)) {
  const source = fs
    .readFileSync(path.join(skills, name, 'SKILL.md'), 'utf8')
    .replace(/\r\n/g, '\n');
  if (
    !source.startsWith(`---\nname: ${name}\n`) ||
    !/^description: .+/m.test(source) ||
    /\[TODO/.test(source)
  ) {
    console.error(`FAIL skill metadata: ${name}`);
    process.exitCode = 1;
  }
}
console.log(
  `Checked ${files.length} tracked paths and ${fs.readdirSync(skills).length} skills.`,
);
