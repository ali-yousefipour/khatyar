'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { checkDeployment, requiredSteps, waitForDeployment } = require('./verify-backend-deployment.cjs');
const sha = 'a'.repeat(40), deployed = 'b'.repeat(40);
const run = { id: 1, run_attempt: 1, head_sha: deployed, head_branch: 'main', status: 'completed', conclusion: 'success' };
const good = () => ({
  latest: async () => ({ ...run }),
  compare: async () => 'ahead',
  jobs: async () => [{ conclusion: 'success', steps: requiredSteps.map(name => ({ name, conclusion: 'success' })) }],
  health: async () => ({ ok: true, db: true, site_version: '2.0.26' }),
});
const check = sources => checkDeployment(sources, sha, '2.0.26');
test('accepts successful verified descendant deployment', async () => assert.equal(await check(good()), null));
test('rejects health-only false positive during failed, queued or running deployment', async () => {
  for (const status of ['completed', 'queued', 'in_progress']) {
    const sources = good();
    sources.latest = async () => ({ ...run, status, conclusion: status === 'completed' ? 'failure' : null });
    sources.health = async () => assert.fail('must not probe health until deployment succeeds');
    assert.match(await check(sources), /not successful/);
  }
});
test('rejects skipped schema or smoke steps', async () => {
  for (const name of requiredSteps) {
    const sources = good();
    sources.jobs = async () => [{ conclusion: 'success', steps: requiredSteps.map(step => ({ name: step, conclusion: step === name ? 'skipped' : 'success' })) }];
    assert.match(await check(sources), /verification missing/);
  }
});
test('rejects stale or divergent deployed revision', async () => {
  for (const relation of ['behind', 'diverged']) {
    const sources = good(); sources.compare = async () => relation;
    assert.match(await check(sources), /required backend revision/);
  }
});
test('rejects wrong version or unhealthy database', async () => {
  const sources = good();
  for (const response of [{ ok: true, db: false, site_version: '2.0.26' }, { ok: true, db: true, site_version: '2.0.25' }]) {
    sources.health = async () => response;
    assert.match(await check(sources), /health\/version mismatch/);
  }
});
test('rejects a new deploy or rerun during health check', async () => {
  for (const changed of [{ id: 2 }, { run_attempt: 2 }, { status: 'in_progress', conclusion: null }]) {
    let calls = 0; const sources = good();
    sources.latest = async () => calls++ === 0 ? { ...run } : { ...run, ...changed };
    assert.match(await check(sources), /changed during verification/);
  }
});
test('missing deployment evidence fails closed', async () => {
  const sources = good(); sources.latest = async () => undefined;
  assert.match(await check(sources), /not successful/);
});

test('waits beyond the old 12 attempts, never publishes before verified deployment',async()=>{let probes=0,pauses=0;const sources=good();sources.latest=async()=>++probes<=15?{...run,status:'in_progress',conclusion:null}:{...run};await waitForDeployment(sources,sha,'2.0.26',{attempts:20,pause:async()=>{pauses++},log:()=>{}});assert.equal(pauses,15);});
test('bounded waiting still fails closed',async()=>{const sources=good();sources.latest=async()=>({...run,status:'in_progress',conclusion:null});await assert.rejects(waitForDeployment(sources,sha,'2.0.26',{attempts:3,pause:async()=>{},log:()=>{}}),/publication blocked/);});
