const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '..', 'src', 'readRequestDeduper.js'), 'utf8')
  .replace(/^export /gm, '');
const context = {Map, Promise, URLSearchParams, String};
vm.createContext(context);
vm.runInContext(source + '\nthis.dedupe={normalizeReadPath,createSingleFlight};', context);
const {normalizeReadPath, createSingleFlight} = context.dedupe;
assert.equal(normalizeReadPath('/items?z=2&a=1'), '/items?a=1&z=2');
assert.equal(normalizeReadPath('/items?a=1&a=2'), '/items?a=1&a=2');
assert.equal(normalizeReadPath('/items'), '/items');
(async () => {
  const singleFlight = createSingleFlight();
  let calls = 0;
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const pending = Array.from({length: 10}, () => singleFlight('same', async () => {
    calls += 1;
    await gate;
    return {ok: true};
  }));
  await Promise.resolve();
  assert.equal(calls, 1, 'ten equivalent GET consumers start one operation');
  release();
  const results = await Promise.all(pending);
  assert.ok(results.every(x => x === results[0]));
  assert.deepEqual(results[0], {ok: true});
  assert.equal(await singleFlight('different-owner', async () => ++calls), 2, 'distinct scopes do not merge');
  let failedCalls = 0;
  await assert.rejects(singleFlight('retry-after-failure', async () => { failedCalls += 1; throw Error('network'); }));
  assert.equal(await singleFlight('retry-after-failure', async () => { failedCalls += 1; return 'recovered'; }), 'recovered');
  assert.equal(failedCalls, 2, 'a failed operation is removed from the registry');
  console.log('PASS: canonical read paths, ten-way single flight, scope separation, and failed-flight cleanup');
})().catch(error => { console.error(error); process.exitCode = 1; });