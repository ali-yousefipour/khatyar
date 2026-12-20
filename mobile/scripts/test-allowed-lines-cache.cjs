const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const file = path.join(__dirname, '../src/allowedLinesCache.js');
const source = fs.readFileSync(file, 'utf8')
  .replace(/^import .*;\s*$/gm, '')
  .replace(/export async function /g, 'async function ');
const store = new Map();
const AsyncStorage = {
  async getItem(key) { return store.has(key) ? store.get(key) : null; },
  async setItem(key, value) { store.set(key, value); },
};
let calls = 0;
let response = [{ id: 1, code: 'A' }];
const tag='"'+'a'.repeat(64)+'"';
let unchanged=false, lastHeaders=null;
const api = new Function('AsyncStorage', 'request', `${source}\nreturn {readAllowedLines,refreshAllowedLines};`)(
  AsyncStorage,
  async (path,options) => { assert.equal(path, '/my/lines'); calls++; lastHeaders=options.headers; return unchanged?{notModified:true,etag:tag}:{data:response,etag:tag}; },
);

(async () => {
  assert.deepEqual(await api.refreshAllowedLines(11), response);
  assert.deepEqual(await api.refreshAllowedLines(11), response);
  assert.equal(calls, 1, 'fresh per-user line list should be reused');
  assert.deepEqual(await api.readAllowedLines(11), response);
  assert.equal(await api.readAllowedLines(12), null, 'cache must not cross users');

  unchanged=true;
  assert.deepEqual(await api.refreshAllowedLines(11,{force:true}),response);
  assert.equal(lastHeaders['If-None-Match'],tag);
  unchanged=false;
  response = [{ id: 2, code: 'B' }];
  await api.refreshAllowedLines(11, { force: true });
  assert.equal(calls, 3, 'forced refresh must reach the server');
  assert.deepEqual(await api.refreshAllowedLines(11), response);
  assert.equal(calls, 3, 'forced refresh should replace the cached snapshot');

  store.set('my-allowed-lines-v1:11', JSON.stringify([{ id: 99 }]));
  await api.refreshAllowedLines(11);
  assert.equal(calls, 4, 'legacy untimestamped cache must be refreshed');

  let release;
  let concurrentCalls = 0;
  const concurrentApi = new Function('AsyncStorage', 'request', `${source}\nreturn {refreshAllowedLines};`)(
    { async getItem() { return null; }, async setItem() {} },
    async () => { concurrentCalls++; return new Promise(resolve => { release = resolve; }); },
  );
  const first = concurrentApi.refreshAllowedLines(22, { force: true });
  await new Promise(resolve => setImmediate(resolve));
  const second = concurrentApi.refreshAllowedLines(22, { force: true });
  assert.equal(concurrentCalls, 1, 'same-user refreshes in flight should be coalesced');
  release({data:[{ id: 3 }],etag:tag});
  assert.deepEqual(await Promise.all([first, second]), [[{ id: 3 }], [{ id: 3 }]]);
  console.log('PASS allowed-lines cache: short TTL, force refresh, legacy refresh and user isolation');
})().catch(error => { console.error(error); process.exitCode = 1; });
