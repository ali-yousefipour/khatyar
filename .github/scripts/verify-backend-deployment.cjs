'use strict';
const { execFileSync } = require('node:child_process');
const { setTimeout: sleep } = require('node:timers/promises');
const shaPattern = /^[a-f0-9]{40}$/;
const requiredSteps = [
  'Transfer and install changed files on VPS',
  'Verify production API health and version',
];

async function checkDeployment({ latest, compare, jobs, health }, requiredSha, version) {
  const run = await latest();
  if (!run || run.head_branch !== 'main' || run.status !== 'completed' ||
      run.conclusion !== 'success' || !shaPattern.test(run.head_sha || '') ||
      !Number.isSafeInteger(run.id) || !Number.isSafeInteger(run.run_attempt)) {
    return 'latest main deployment not successful';
  }
  const relation = await compare(requiredSha, run.head_sha);
  if (!['ahead', 'identical'].includes(relation)) return 'deployment does not contain required backend revision';
  const verified = (await jobs(run)).some(job =>
    job.conclusion === 'success' && requiredSteps.every(name =>
      job.steps?.some(step => step.name === name && step.conclusion === 'success')));
  if (!verified) return 'deployment schema or smoke verification missing';
  const response = await health();
  if (response?.ok !== true || response?.db !== true || response?.site_version !== version) {
    return 'production health/version mismatch';
  }
  // A newer run or rerun may have started while the public health was checked.
  const current = await latest();
  if (!current || current.id !== run.id || current.run_attempt !== run.run_attempt ||
      current.head_sha !== run.head_sha || current.status !== 'completed' ||
      current.conclusion !== 'success') return 'deployment changed during verification';
  return null;
}

// Public APK publication waits for the serialized VPS deployment and its
// production database/version health check; artifact upload alone is not release.
async function waitForDeployment(sources,requiredSha,version,{attempts=90,delayMs=30000,pause=sleep,log=console.log}={}){
  for(let attempt=1;attempt<=attempts;attempt++){
    let reason;
    try{reason=await checkDeployment(sources,requiredSha,version);}
    catch(error){reason=error instanceof Error?error.message:'verification unavailable';}
    if(reason===null)return;
    log('Release gate attempt '+attempt+': '+reason);
    if(attempt<attempts)await pause(delayMs);
  }
  throw new Error('Verified backend deployment unavailable; signed APK artifact retained, publication blocked.');
}
async function main() {
  const repo = process.env.GITHUB_REPOSITORY;
  const token = process.env.GH_TOKEN;
  const version = process.env.EXPECTED_VERSION;
  if (!repo || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo) || !token || !version) {
    throw new Error('release gate configuration missing');
  }
  // A mobile-only release commit need not have triggered a separate PHP deployment.
  // These paths mirror the production deployment workflow trigger.
  const requiredSha = execFileSync('git', ['log', '-1', '--format=%H', '--',
    'php/', '.github/workflows/deploy-php.yml', '.github/scripts/publish-local-vendor.sh',
    '.github/scripts/build-local-vendor.py', '.github/workflows/deploy-public-design.yml'],
    { encoding: 'utf8' }).trim();
  if (!shaPattern.test(requiredSha)) throw new Error('required backend revision unavailable');
  const api = async path => {
    const response = await fetch('https://api.github.com/repos/' + repo + path, {
      headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'Khatyar-Release-Gate' },
      redirect: 'error', signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error('GitHub deployment evidence HTTP ' + response.status);
    return response.json();
  };
  const sources = {
    latest: async () => (await api('/actions/workflows/deploy-vps.yml/runs?branch=main&per_page=1')).workflow_runs?.[0],
    compare: async (from, to) => from === to ? 'identical' : (await api('/compare/' + from + '...' + to)).status,
    jobs: async run => (await api('/actions/runs/' + run.id + '/attempts/' + run.run_attempt + '/jobs?per_page=100')).jobs || [],
    health: async () => {
      const response = await fetch('https://94.184.25.243/api/health?release_verify=' + encodeURIComponent(version), {
        headers: { 'Cache-Control': 'no-cache, no-store' }, cache: 'no-store',
        redirect: 'error', signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error('production health HTTP ' + response.status);
      return response.json();
    },
  };
  await waitForDeployment(sources,requiredSha,version);
  console.log('Successful main deployment, schema verification and matching production version confirmed.');
}

module.exports = { checkDeployment, requiredSteps, waitForDeployment };
if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1; });
