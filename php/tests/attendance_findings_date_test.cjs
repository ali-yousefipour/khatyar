const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('php/tools/panel_source.jsx', 'utf8');

function extractFunction(name) {
  const start = source.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `${name} helper exists`);
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let index = open; index < source.length; index += 1) {
    if (source[index] === '{') depth += 1;
    if (source[index] === '}') depth -= 1;
    if (depth === 0) return source.slice(start, index + 1);
  }
  throw new Error(`${name} helper is incomplete`);
}

const context = {};
vm.runInNewContext(
  [
    extractFunction('gregToJalali'),
    extractFunction('jalaliToGreg'),
    extractFunction('previousJalaliDay'),
    'globalThis.previousJalaliDayForTest = previousJalaliDay;',
  ].join('\n'),
  context,
);

assert.deepEqual(
  Array.from(context.previousJalaliDayForTest([1405, 9, 24])),
  [1405, 9, 23],
  'today converts to the previous day in the same Jalali month',
);
assert.deepEqual(
  Array.from(context.previousJalaliDayForTest([1405, 9, 1])),
  [1405, 8, 30],
  'the first day of a Jalali month rolls back to the prior month',
);

console.log('PASS attendance findings Jalali date defaults');
